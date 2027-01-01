-- PronoClub — contrôle serveur des gains en diamants (24 décembre 2026)
-- Étape 1 appliquée sur Supabase (migrations « controle_gains_table_et_fonction » et « controle_serveur_gains_sauver »).
-- Étape 2 (heure de première vue « sv » posée par le serveur + sauver qui renvoie les chiffres corrigés) :
-- appliquée le 24 décembre après accord du propriétaire (migration « controle_gains_etape2_sv_et_corrections »),
-- puis vérifiée sur un vrai compte dans une transaction annulée.
--
-- Pourquoi : le classement (colonne diamants) = etat.stats.earned, et cette valeur venait du téléphone.
-- N'importe qui pouvait la modifier. Désormais, à chaque sauvegarde, le serveur n'accepte une hausse de
-- stats.earned (et des gains de la semaine / du mois) que si elle correspond à des paris en diamants
-- passés à « gagné » ou « encaissé » dans cette sauvegarde, et qui passent tous ces contrôles :
--   - gain ≤ mise × cotes × 1,25 (boost maximum) × multiplicateur d'événement (2 maximum), + 2 % de marge d'arrondi
--   - chaque cote entre 1 et 1 000
--   - match du programme (fix_auto) : pari placé avant le coup d'envoi (2 min de marge)
--   - pari jamais vu par le serveur alors que le match a commencé depuis plus de 10 min : refusé
--   - marchés « Résultat du match » / « Vainqueur » : cote ≤ 1,25 × la cote du serveur,
--     et si le score final est connu, le choix doit correspondre au score
-- Ce qui ne passe pas est simplement retiré du score (pas d'erreur, la sauvegarde continue),
-- et noté dans la table controle_gains pour l'administrateur.
-- Les paris en pièces ne comptent pas dans le classement et ne sont pas concernés.
-- Limite connue : les autres marchés (buteurs, plus/moins, etc.) ne sont vérifiés que par le plafond de gain.

create table if not exists public.controle_gains (
  id bigint generated always as identity primary key,
  joueur_id bigint references public.joueurs(id) on delete cascade,
  le timestamptz not null default now(),
  demande numeric not null,
  accepte numeric not null,
  refus jsonb not null default '[]'
);
create index if not exists ix_controle_gains_joueur on public.controle_gains (joueur_id, le desc);
alter table public.controle_gains enable row level security;
revoke all on public.controle_gains from anon, authenticated;

create or replace function public.gains_justifies(p_old jsonb, p_new jsonb, out accepte numeric, out refus jsonb, out defis int)
language plpgsql stable security definer set search_path = public as $$
declare
  v_st jsonb; b jsonb; s jsonb; m jsonb; v_ok boolean; v_why text; v_prod numeric; o numeric; v_t numeric;
  v_now numeric := extract(epoch from now()) * 1000; v_mid text; v_idx int; v_res text; v_pay numeric; v_max numeric; v_new boolean;
begin
  accepte := 0; refus := '[]'; defis := 0;
  select coalesce(jsonb_object_agg(x->>'id', coalesce(x->>'status', '')), '{}') into v_st
    from jsonb_array_elements(case when jsonb_typeof(p_old->'bets') = 'array' then p_old->'bets' else '[]' end) x where x ? 'id';
  for b in select x from jsonb_array_elements(case when jsonb_typeof(p_new->'bets') = 'array' then p_new->'bets' else '[]' end) x
            where coalesce(x->>'pay', '') <> 'c' and x->>'status' in ('won', 'cash')
              and coalesce(v_st->>(x->>'id'), '') not in ('won', 'cash') loop
    v_ok := true; v_why := null; v_prod := 1; v_new := not (v_st ? coalesce(b->>'id', ''));
    for s in select y from jsonb_array_elements(case when jsonb_typeof(b->'sels') = 'array' then b->'sels' else '[]' end) y loop
      if coalesce(s->>'void', '') = 'true' then continue; end if;
      o := case when jsonb_typeof(s->'odds') = 'number' then (s->>'odds')::numeric end;
      if o is null or o < 1 or o > 1000 then v_ok := false; v_why := 'cote'; exit; end if;
      v_prod := v_prod * o;
      v_mid := coalesce(s->>'matchId', '');
      if v_mid ~ '^\d{4}-\d{2}-\d{2}_' then
        select x into m from public.fix_auto f, jsonb_array_elements(f.data) x
         where f.day = split_part(v_mid, '_', 1) and x->>'id' = split_part(v_mid, '_', 2) limit 1;
        if m is not null and m->>'t' is not null then
          v_t := extract(epoch from (m->>'t')::timestamptz) * 1000;
          if coalesce((b->>'placedAt')::numeric, 0) > v_t + 120000 then v_ok := false; v_why := 'apres_coup_envoi'; exit; end if;
          -- sv = moment où le serveur a vu ce pari pour la première fois (posé par sauver, pas par le téléphone)
          if jsonb_typeof(b->'sv') = 'number' and (b->>'sv')::numeric > v_t + 600000 then v_ok := false; v_why := 'vu_apres_coup_envoi'; exit; end if;
          if v_new and v_now > v_t + 600000 then v_ok := false; v_why := 'jamais_vu'; exit; end if;
          if coalesce(s->>'mk', '') in ('1x2', 'win') and s->>'opt' in ('1', 'N', '2') and jsonb_typeof(m->'o') = 'array' then
            v_idx := case s->>'opt' when '1' then 0 when 'N' then 1 else jsonb_array_length(m->'o') - 1 end;
            if jsonb_typeof(m->'o'->v_idx) = 'number' and o > (m->'o'->>v_idx)::numeric * 1.25 + 0.05 then v_ok := false; v_why := 'cote_serveur'; exit; end if;
            if b->>'status' = 'won' and m->>'x' is null and jsonb_typeof(m->'s') = 'array'
               and jsonb_typeof(m->'s'->0) = 'number' and jsonb_typeof(m->'s'->1) = 'number' then
              v_res := case when (m->'s'->>0)::numeric > (m->'s'->>1)::numeric then '1' when (m->'s'->>0)::numeric = (m->'s'->>1)::numeric then 'N' else '2' end;
              if v_res <> s->>'opt' then v_ok := false; v_why := 'resultat'; exit; end if;
            end if;
          end if;
        end if;
      end if;
    end loop;
    v_pay := case when jsonb_typeof(b->'payout') = 'number' then (b->>'payout')::numeric end;
    v_max := least(coalesce((b->>'stake')::numeric, 0), 20000) * v_prod * 1.25
             * least(greatest(coalesce(case when jsonb_typeof(b->'evx') = 'number' then (b->>'evx')::numeric end, 1), 1), 2)
             + least(coalesce((b->>'stake')::numeric, 0), 20000) * 0.02 + 2; -- marge pour les arrondis de cote
    if v_ok and (v_pay is null or v_pay < 0 or v_pay > v_max) then v_ok := false; v_why := 'gain'; end if;
    if v_ok then accepte := accepte + v_pay;
    else refus := refus || jsonb_build_object('id', b->>'id', 'raison', v_why, 'gain', v_pay); end if;
  end loop;
  -- défis du jour gagnés dans cette sauvegarde (+300 sur la semaine et le mois, pas sur le total)
  select count(*) into defis from jsonb_array_elements(case when jsonb_typeof(p_new->'defis') = 'array' then p_new->'defis' else '[]' end) d
   where d->>'status' = 'won' and not exists (
     select 1 from jsonb_array_elements(case when jsonb_typeof(p_old->'defis') = 'array' then p_old->'defis' else '[]' end) d0
      where d0->>'day' = d->>'day' and d0->>'status' = 'won');
end $$;
revoke execute on function public.gains_justifies(jsonb, jsonb) from anon, authenticated, public;


drop function if exists public.sauver(uuid, jsonb);
create function public.sauver(p_token uuid, p_etat jsonb)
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

-- 31/12/2026 — migration limite_mise_jour_cashout : dans sauver, la limite de mises du jour compte un pari encaissé
-- (status = 'cash') pour max(0, mise − montant encaissé) au lieu de la mise entière :
--   coalesce(sum(case when b->>'status' = 'cash' then greatest((b->>'stake')::numeric - coalesce((b->>'payout')::numeric, 0), 0)
--                     else (b->>'stake')::numeric end), 0)
-- Même règle dans l'appli (stakedToday, js/03-etat.js). Essai sur un compte de test annulé : 112 000 avec cash-out accepté,
-- 220 000 sans cash-out toujours refusé.

-- 01/01/2027 — migration cashout_paye_en_pieces : un cash-out est toujours payé en pièces (appli : doCash, js/02-moteur.js).
-- Dans gains_justifies, seuls les paris « won » payés en diamants justifient une hausse des diamants gagnés :
--   where coalesce(x->>'pay', '') <> 'c' and x->>'status' = 'won'      (avant : status in ('won', 'cash'))
-- Raison : encaisser avant le match 20 000 pièces misées rapportait environ 16 000 💎, alors que la boutique vend 1 💎 pour 2 pièces.
