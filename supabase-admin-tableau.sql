-- PronoClub — tableau de bord administrateur et mesure fiable des joueurs actifs (24 décembre 2026)
-- Appliqué sur Supabase (migration « admin_tableau_et_actifs_fiables »). Fichier gardé comme documentation.
--
-- 1) Mesure des joueurs actifs : avant, toute modification d'un compte comptait comme une visite, y compris
--    le règlement automatique des paris par le serveur et la remise à zéro de l'économie (143 « actifs » le 24 déc.).
--    Désormais, seule une sauvegarde envoyée par l'appli du joueur (fonction sauver) compte.
-- 2) Correction du 24 décembre : les lignes créées par la remise à zéro sont retirées (copie gardée dans
--    actifs_jour_corrige_20261224). Restent les 5 joueurs qui ont vraiment joué ce jour-là
--    (sauvegarde depuis leur appli avant la remise à zéro, ou plus de 15 min après).
-- 3) admin_tableau : entonnoir, retours J1 et J7, cohortes par semaine, contrôle anti-triche, santé du serveur.
--    Lisible seulement avec un jeton administrateur. Le compte administrateur est exclu des chiffres.

create table if not exists public.actifs_jour_corrige_20261224 as
  select a.* from public.actifs_jour a where false;
alter table public.actifs_jour_corrige_20261224 enable row level security;
revoke all on public.actifs_jour_corrige_20261224 from anon, authenticated;

with t0 as (select extract(epoch from (date_trunc('day', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris')) * 1000 m),
reels as (
  select j.id from public.joueurs j, t0
   where (j.etat->>'updated') ~ '^\d+(\.\d+)?$' and (j.etat->>'eco_reset') ~ '^\d+(\.\d+)?$'
     and (j.etat->>'updated')::numeric > (j.etat->>'eco_reset')::numeric + 900000
  union
  select s.id from public.sauvegarde_eco_20261224 s, t0
   where (s.etat->>'updated') ~ '^\d+(\.\d+)?$' and (s.etat->>'updated')::numeric >= t0.m
), suppr as (
  delete from public.actifs_jour a
   where a.day = date '2026-12-24' and a.joueur_id not in (select id from reels)
  returning a.*
)
insert into public.actifs_jour_corrige_20261224 select * from suppr;

create or replace function public.trg_actif_jour()
returns trigger language plpgsql security definer set search_path = public as $function$
begin
  -- seule une sauvegarde faite par l'appli du joueur compte (pas le serveur, pas la maintenance)
  if coalesce(current_setting('pronoclub.sauver', true), '') = '1' then
    insert into public.actifs_jour (day, joueur_id) values ((now() at time zone 'Europe/Paris')::date, new.id)
    on conflict do nothing;
  end if;
  return null;
end $function$;
revoke execute on function public.trg_actif_jour() from anon, authenticated, public;

create or replace function public.sauver(p_token uuid, p_etat jsonb)
returns jsonb language plpgsql security definer set search_path = public as $function$
declare s text := public.semaine_actuelle(); v_id bigint; v_old jsonb; e jsonb := p_etat; v_debut numeric; v_max numeric; v_tot numeric;
        g record; v_n numeric; v_o numeric; v_lim numeric; v_cut boolean := false; v_dem numeric;
        v_map jsonb; v_now numeric := round(extract(epoch from now()) * 1000);
begin
  if octet_length(p_etat::text) > 400000 then raise exception 'trop_gros'; end if;
  select id, etat into v_id, v_old from public.joueurs where token = p_token;
  if not found then raise exception 'session'; end if;
  -- un téléphone resté sur l'ancien état (avant la nouvelle économie) ne peut plus l'écraser
  if coalesce((e->>'eco')::int, 0) < coalesce((v_old->>'eco')::int, 0) then raise exception 'eco'; end if;
  -- mises sur les matchs : 20 000 maximum par pari, 100 000 par jour (marge pour les fuseaux horaires)
  v_debut := greatest(extract(epoch from (date_trunc('day', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris')) * 1000,
                      coalesce((v_old->>'eco_reset')::numeric, 0));
  select coalesce(max((b->>'stake')::numeric), 0), coalesce(sum((b->>'stake')::numeric), 0) into v_max, v_tot
    from jsonb_array_elements(case when jsonb_typeof(e->'bets') = 'array' then e->'bets' else '[]'::jsonb end) b
   where coalesce((b->>'placedAt')::numeric, 0) >= v_debut and coalesce(b->>'status', '') <> 'void';
  if v_max > 20000 or v_tot > 200000 then raise exception 'mise_trop_haute'; end if;
  -- chaque pari reçoit l'heure où le serveur l'a vu pour la première fois (sv) ; la valeur envoyée par le téléphone est ignorée
  if jsonb_typeof(e->'bets') = 'array' then
    select coalesce(jsonb_object_agg(y->>'id', coalesce(y->'sv', 'null'::jsonb)), '{}') into v_map
      from jsonb_array_elements(case when jsonb_typeof(v_old->'bets') = 'array' then v_old->'bets' else '[]'::jsonb end) y
     where jsonb_typeof(y) = 'object' and y ? 'id';
    e := jsonb_set(e, '{bets}', (select coalesce(jsonb_agg(case
            when jsonb_typeof(x) <> 'object' then x
            when v_map ? coalesce(x->>'id', '') then case when jsonb_typeof(v_map->(x->>'id')) = 'number' then (x - 'sv') || jsonb_build_object('sv', v_map->(x->>'id')) else x - 'sv' end
            else (x - 'sv') || jsonb_build_object('sv', v_now) end order by ord), '[]'::jsonb)
          from jsonb_array_elements(e->'bets') with ordinality t(x, ord)));
  end if;
  -- gains en diamants (classement) : seule une hausse justifiée par des paris vérifiés est acceptée
  g := public.gains_justifies(v_old, e);
  if jsonb_typeof(e->'stats') = 'object' then
    v_n := coalesce(case when jsonb_typeof(e->'stats'->'earned') = 'number' then (e->'stats'->>'earned')::numeric end, 0);
    v_o := coalesce(case when jsonb_typeof(v_old->'stats'->'earned') = 'number' then (v_old->'stats'->>'earned')::numeric end, 0);
    v_dem := v_n - v_o;
    if v_n - v_o > g.accepte then e := jsonb_set(e, '{stats,earned}', to_jsonb(v_o + g.accepte)); v_cut := true; end if;
  end if;
  v_lim := g.accepte + 300 * g.defis;
  if jsonb_typeof(e->'week') = 'object' then
    v_n := coalesce(case when jsonb_typeof(e->'week'->'earned') = 'number' then (e->'week'->>'earned')::numeric end, 0);
    v_o := case when v_old->'week'->>'id' = e->'week'->>'id' and jsonb_typeof(v_old->'week'->'earned') = 'number' then (v_old->'week'->>'earned')::numeric else 0 end;
    if v_n - v_o > v_lim then e := jsonb_set(e, '{week,earned}', to_jsonb(v_o + v_lim)); v_cut := true; end if;
  end if;
  if jsonb_typeof(e->'month') = 'object' then
    v_n := coalesce(case when jsonb_typeof(e->'month'->'earned') = 'number' then (e->'month'->>'earned')::numeric end, 0);
    v_o := case when v_old->'month'->>'id' = e->'month'->>'id' and jsonb_typeof(v_old->'month'->'earned') = 'number' then (v_old->'month'->>'earned')::numeric else 0 end;
    if v_n - v_o > v_lim then e := jsonb_set(e, '{month,earned}', to_jsonb(v_o + v_lim)); v_cut := true; end if;
  end if;
  if v_cut or jsonb_array_length(g.refus) > 0 then
    insert into public.controle_gains (joueur_id, demande, accepte, refus) values (v_id, coalesce(v_dem, 0), g.accepte, g.refus);
  end if;
  -- soldes plafonnés : plus de soldes impossibles
  e := jsonb_set(e, '{coins}', to_jsonb(least(greatest(coalesce((e->>'coins')::numeric, 0), 0), 2000000)));
  e := jsonb_set(e, '{diamonds}', to_jsonb(least(greatest(coalesce((e->>'diamonds')::numeric, 0), 0), 50000000)));
  -- cette mise à jour vient du joueur lui-même : elle compte comme une journée active (voir trg_actif_jour)
  perform set_config('pronoclub.sauver', '1', true);
  update public.joueurs
     set etat = e,
         gagnes = least(coalesce((e->'stats'->>'won')::numeric, 0), 2000000000)::int,
         hebdo = case when e->'week'->>'id' = s then least(greatest(coalesce((e->'week'->>'earned')::numeric, 0), 0), 2000000000)::int else 0 end,
         semaine = s,
         maj_le = now()
   where id = v_id;
  -- le téléphone reçoit les valeurs corrigées pour afficher les mêmes chiffres que le classement
  if v_cut then return jsonb_build_object('earned', e->'stats'->'earned', 'week', e->'week'->'earned', 'month', e->'month'->'earned'); end if;
  return null;
end $function$;
grant execute on function public.sauver(uuid, jsonb) to anon, authenticated, service_role;

create or replace function public.admin_tableau(p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare m public.joueurs; auj date := (now() at time zone 'Europe/Paris')::date; r json;
        v_now bigint := (extract(epoch from now()) * 1000)::bigint;
begin
  m := public.ami_moi(p_token);
  if not coalesce(m.admin, false) then raise exception 'pas_admin'; end if;
  with j as (
    select id, (cree_le at time zone 'Europe/Paris')::date as jour,
           coalesce(jsonb_array_length(case when jsonb_typeof(etat->'bets') = 'array' then etat->'bets' end), 0) as nb_paris
      from public.joueurs where not coalesce(admin, false)
  ), c as (
    select j.*,
           exists (select 1 from public.actifs_jour a where a.joueur_id = j.id and a.day >= j.jour + 1) as j1,
           exists (select 1 from public.actifs_jour a where a.joueur_id = j.id and a.day >= j.jour + 7) as j7
      from j where j.jour > auj - 30
  ), sem as (
    select date_trunc('week', jour)::date as lundi, count(*) as inscrits,
           count(*) filter (where nb_paris > 0) as ont_parie,
           count(*) filter (where jour <= auj - 1) as elig1, count(*) filter (where jour <= auj - 1 and j1) as j1,
           count(*) filter (where jour <= auj - 7) as elig7, count(*) filter (where jour <= auj - 7 and j7) as j7
      from c group by 1
  ), attente as (
    select count(*) as n from public.joueurs p, jsonb_array_elements(case when jsonb_typeof(p.etat->'bets') = 'array' then p.etat->'bets' else '[]'::jsonb end) b
     where b->>'status' = 'pending' and jsonb_typeof(b->'sels') = 'array' and jsonb_array_length(b->'sels') > 0
       and not exists (select 1 from jsonb_array_elements(b->'sels') s
                        where not (coalesce(s->>'ko', '') ~ '^\d+$') or (s->>'ko')::bigint > v_now - 6 * 3600000)
  )
  select json_build_object(
    'maintenant', now(),
    'actifs', json_build_object(
      'jour', (select count(distinct joueur_id) from public.actifs_jour a join public.joueurs p on p.id = a.joueur_id and not coalesce(p.admin, false) where a.day = auj),
      'semaine', (select count(distinct joueur_id) from public.actifs_jour a join public.joueurs p on p.id = a.joueur_id and not coalesce(p.admin, false) where a.day > auj - 7),
      'mois', (select count(distinct joueur_id) from public.actifs_jour a join public.joueurs p on p.id = a.joueur_id and not coalesce(p.admin, false) where a.day > auj - 30)),
    'entonnoir', json_build_object(
      'inscrits', (select count(*) from c),
      'ont_parie', (select count(*) from c where nb_paris > 0),
      'elig1', (select count(*) from c where jour <= auj - 1), 'j1', (select count(*) from c where jour <= auj - 1 and j1),
      'elig7', (select count(*) from c where jour <= auj - 7), 'j7', (select count(*) from c where jour <= auj - 7 and j7)),
    'semaines', (select coalesce(json_agg(row_to_json(sem) order by lundi desc), '[]') from sem),
    'triche', json_build_object(
      'n7', (select count(*) from public.controle_gains where le > now() - interval '7 days'),
      'retire7', (select coalesce(sum(greatest(demande - accepte, 0)), 0) from public.controle_gains where le > now() - interval '7 days'),
      'liste', (select coalesce(json_agg(x order by x.le desc), '[]') from (
                  select g.le, p.pseudo, g.demande, g.accepte,
                         (select string_agg(distinct e->>'raison', ', ') from jsonb_array_elements(g.refus) e) as raisons
                    from public.controle_gains g left join public.joueurs p on p.id = g.joueur_id
                   order by g.le desc limit 15) x)),
    'sante', json_build_object(
      'programme_maj', (select max(maj) from public.fix_auto),
      'matchs_aujourdhui', (select coalesce(jsonb_array_length(data), 0) from public.fix_auto where day = to_char(auj, 'YYYY-MM-DD')),
      'paris_bloques', (select n from attente),
      'bugs_non_lus', (select count(*) from public.bugs where not coalesce(lu, false)),
      'signalements', (select count(*) from public.signalements where not coalesce(traite, false)))
  ) into r;
  return r;
end $$;
revoke execute on function public.admin_tableau(uuid) from public;
grant execute on function public.admin_tableau(uuid) to anon, authenticated;
-- (anon peut l'appeler comme toutes les fonctions de l'appli, mais seul un jeton administrateur obtient une réponse)
