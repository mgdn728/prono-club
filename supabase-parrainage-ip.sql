-- PronoClub — faux parrainages repérés par la connexion internet (24/12/2026)
-- Demande du 24/12 : « si l'IP est la même et que la personne veut faire un faux parrainage, bannir le deuxième compte ».
-- RÈGLE ACTUELLE (27/12/2026, partie 4) : un ami sur la même connexion internet perd SEULEMENT le bonus de parrainage ;
-- son compte n'est plus suspendu. Les parties 1 à 3 décrivent la version précédente (socle, empreinte IP, connexions partagées).
--
-- Fonctionnement
--   * Chaque connexion, chargement et sauvegarde note une EMPREINTE de la connexion internet : sha256(sel secret + IP),
--     l'IP elle-même n'est jamais enregistrée. IPv6 : le bloc /64 (celui d'une box ou d'un téléphone). Effacée après 30 jours.
--     L'IP vient de l'en-tête cf-connecting-ip ajouté par Cloudflare devant Supabase (le téléphone ne peut pas le changer).
--   * Inscription avec un lien de parrainage depuis une connexion où le parrain a joué ces 7 derniers jours :
--     le compte est créé mais suspendu (sans bonus, sans lien de parrainage), réponse HTTP 403 « banni ».
--   * Validation du parrainage (3 paris) : si le filleul et le parrain ont utilisé la même connexion ces 7 derniers jours,
--     le filleul est suspendu, ses sessions sont fermées (nouveau jeton) et le parrain ne reçoit rien.
--   * Le parrain reçoit une notification « Parrainage refusé ». Les comptes admin et propriétaire ne sont jamais suspendus.
--   * Compte suspendu : connexion, connexion Google, mot de passe oublié, chargement et sauvegarde répondent « banni ».
--   * L'admin voit les comptes suspendus dans le tableau de bord et peut lever la suspension (admin_debannir) :
--     le compte revient et le parrainage reprend normalement (pas de nouvelle suspension pour la même IP).
--   * Connexion partagée par plus de 10 comptes en 7 jours (wifi d'un lycée, réseau mobile…) : ignorée, pas de suspension.
--   * Pas rétroactif : les connexions d'avant le 24/12/2026 ne sont pas connues.
--
-- Migrations appliquées : parrainage_ip_socle, parrainage_ip_retirer_diag (fonction de diagnostic temporaire supprimée),
-- parrainage_ip_faux_parrainages (partie 2), parrainage_ip_ignorer_ip_partagees (partie 3), menage_empreintes_ip_30_jours
-- (effacement chaque nuit, voir supabase-menage-donnees.sql). La migration a été appliquée dans un seul bloc avec un essai complet
-- sur des comptes de test annulés aussitôt (tests/sql/essai-parrainage-ip.sql) : si un résultat avait été faux, rien n'aurait été appliqué.

-- ===== Partie 1 : socle (migration parrainage_ip_socle) =====
alter table public.joueurs add column if not exists banni_le timestamptz, add column if not exists banni_raison text;
create table if not exists public.connexions_ip (
  joueur_id bigint not null references public.joueurs(id) on delete cascade,
  ip_hash text not null,
  vu_le timestamptz not null default now(),
  primary key (joueur_id, ip_hash)
);
create index if not exists ix_connexions_ip_hash on public.connexions_ip (ip_hash, vu_le desc);
alter table public.connexions_ip enable row level security;
revoke all on public.connexions_ip from anon, authenticated, public;
create table if not exists public.fraudes_parrainage (
  id bigint generated always as identity primary key,
  le timestamptz not null default now(),
  parrain_id bigint references public.joueurs(id) on delete set null,
  filleul_id bigint references public.joueurs(id) on delete set null,
  moment text not null,          -- 'inscription' ou 'validation'
  leve_le timestamptz            -- suspension levée par l'admin
);
create index if not exists ix_fraudes_parrainage_filleul on public.fraudes_parrainage (filleul_id);
create index if not exists ix_fraudes_parrainage_parrain on public.fraudes_parrainage (parrain_id);
alter table public.fraudes_parrainage enable row level security;
revoke all on public.fraudes_parrainage from anon, authenticated, public;
-- sel secret de l'empreinte (jamais affiché)
insert into public.config (k, v) select 'ip_sel', encode(extensions.gen_random_bytes(32), 'hex')
 where not exists (select 1 from public.config where k = 'ip_sel');

-- ===== Partie 2 : fonctions (migration parrainage_ip_faux_parrainages) =====

-- 1) jetons des comptes suspendus : pour afficher « compte suspendu » au lieu de « session expirée »
create table if not exists public.jetons_bannis (
  token uuid primary key,
  joueur_id bigint not null references public.joueurs(id) on delete cascade,
  le timestamptz not null default now()
);
create index if not exists ix_jetons_bannis_joueur on public.jetons_bannis (joueur_id);
alter table public.jetons_bannis enable row level security;
revoke all on public.jetons_bannis from anon, authenticated, public;

-- 1 bis) empreinte de la connexion : l'IP lue par Cloudflare, jamais gardée en clair
create or replace function public.ip_empreinte()
 returns text
 language plpgsql
 stable security definer
 set search_path to 'public', 'extensions'
as $function$
declare h json; ip text; a inet; sel text;
begin
  begin h := nullif(current_setting('request.headers', true), '')::json; exception when others then return null; end;
  if h is null then return null; end if;
  ip := trim(coalesce(nullif(h->>'cf-connecting-ip', ''), nullif(h->>'x-real-ip', ''), split_part(coalesce(h->>'x-forwarded-for', ''), ',', 1)));
  begin a := ip::inet; exception when others then return null; end;
  if family(a) = 6 and host(a) ~ '^::ffff:[0-9]+\.' then a := split_part(host(a), ':', 4)::inet; end if;
  -- IPv6 : une box ou un téléphone reçoit tout un bloc /64, c'est ce bloc qui compte
  if family(a) = 6 then ip := host(network(set_masklen(a, 64))); else ip := host(a); end if;
  select v into sel from public.config where k = 'ip_sel';
  return encode(extensions.digest(coalesce(sel, '') || ip, 'sha256'), 'hex');
end $function$;
revoke execute on function public.ip_empreinte() from anon, authenticated, public;

-- 2) noter l'empreinte de la connexion : au plus une écriture toutes les 10 minutes par adresse
create or replace function public.ip_noter(p_jid bigint)
 returns text
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare e text := public.ip_empreinte();
begin
  if e is null or p_jid is null then return e; end if;
  insert into public.connexions_ip (joueur_id, ip_hash, vu_le) values (p_jid, e, now())
    on conflict (joueur_id, ip_hash) do update set vu_le = now()
    where public.connexions_ip.vu_le < now() - interval '10 minutes';
  if random() < 0.02 then delete from public.connexions_ip where vu_le < now() - interval '30 days'; end if;
  return e;
end $function$;
revoke execute on function public.ip_noter(bigint) from anon, authenticated, public;

-- 3) deux comptes ont-ils utilisé la même connexion internet ces 7 derniers jours ?
create or replace function public.meme_ip(p_a bigint, p_b bigint)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select exists (
    select 1 from public.connexions_ip a
      join public.connexions_ip b on b.ip_hash = a.ip_hash
     where a.joueur_id = p_a and b.joueur_id = p_b
       and a.vu_le > now() - interval '7 days' and b.vu_le > now() - interval '7 days')
$function$;
revoke execute on function public.meme_ip(bigint, bigint) from anon, authenticated, public;

-- 4) message à renvoyer quand le jeton n'existe plus : compte suspendu ou simple session expirée
create or replace function public.jeton_refuse(p_token uuid)
 returns text
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select case when exists (select 1 from public.jetons_bannis b join public.joueurs p on p.id = b.joueur_id
                            where b.token = p_token and p.banni_le is not null) then 'banni' else 'session' end
$function$;
revoke execute on function public.jeton_refuse(uuid) from anon, authenticated, public;

-- 5) suspendre le deuxième compte (jamais un compte admin ou propriétaire)
create or replace function public.parrainage_suspendre(p_filleul bigint, p_parrain bigint, p_moment text)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare f public.joueurs;
begin
  select * into f from public.joueurs where id = p_filleul;
  if f.id is null or coalesce(f.admin, false) or coalesce(f.proprio, false) then return false; end if;
  insert into public.jetons_bannis (token, joueur_id) values (f.token, f.id) on conflict do nothing;
  -- nouveau jeton : toutes les sessions ouvertes de ce compte s'arrêtent
  update public.joueurs set banni_le = now(), banni_raison = 'parrainage_meme_ip', token = gen_random_uuid(),
         parrain_id = null, parrain_ok = true
   where id = f.id;
  insert into public.fraudes_parrainage (parrain_id, filleul_id, moment) values (p_parrain, f.id, p_moment);
  if p_parrain is not null then
    perform public.notif_ajouter(p_parrain, 'social', '🚫 Parrainage refusé',
      f.pseudo || ' a été créé depuis la même connexion internet que toi : ce compte est suspendu et le parrainage ne rapporte rien.', '?');
  end if;
  return true;
end $function$;
revoke execute on function public.parrainage_suspendre(bigint, bigint, text) from anon, authenticated, public;

-- 6) inscription : lien de parrainage utilisé depuis la connexion du parrain → compte créé mais suspendu
create or replace function public.inscription(p_pseudo text, p_mdp text, p_parrain text default null::text)
 returns json
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare j public.joueurs; par_id bigint; par_n integer; e text := public.ip_empreinte(); fraude boolean := false;
begin
  p_pseudo := trim(p_pseudo);
  if p_pseudo !~ '^[A-Za-z0-9_.-]{3,20}$' then raise exception 'pseudo_invalide'; end if;
  if char_length(coalesce(p_mdp,'')) < 6 then raise exception 'mdp_court'; end if;
  if exists (select 1 from public.joueurs where lower(pseudo) = lower(p_pseudo)) then raise exception 'pseudo_pris'; end if;
  if coalesce(trim(p_parrain), '') <> '' then
    select id, filleuls into par_id, par_n from public.joueurs where lower(pseudo) = lower(trim(p_parrain));
    if par_n >= 50 then par_id := null; end if;
    if par_id is not null and e is not null and exists (
         select 1 from public.connexions_ip where joueur_id = par_id and ip_hash = e and vu_le > now() - interval '7 days') then
      fraude := true;
    end if;
  end if;
  insert into public.joueurs (pseudo, hash, parrain_id, bonus)
    values (p_pseudo, crypt(p_mdp, gen_salt('bf', 10)), case when fraude then null else par_id end,
            case when par_id is null or fraude then 0 else 10000 end)
    returning * into j;
  perform public.ip_noter(j.id);
  if fraude and public.parrainage_suspendre(j.id, par_id, 'inscription') then
    -- le compte reste enregistré (suspendu) : la réponse est une erreur 403 sans jeton de session
    perform set_config('response.status', '403', true);
    return json_build_object('message', 'banni', 'code', 'banni');
  end if;
  return json_build_object('token', j.token, 'pseudo', j.pseudo, 'etat', j.etat);
end $function$;

-- 7) connexion : un compte suspendu ne peut plus se connecter (vérifié après le mot de passe)
create or replace function public.connexion(p_pseudo text, p_mdp text)
 returns json
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare j public.joueurs; k text := lower(trim(coalesce(p_pseudo, ''))); n int;
begin
  select count(*) into n from public.tentatives_connexion where cle = k and not ok and le > now() - interval '15 minutes';
  if n >= 8 then
    perform set_config('response.status', '429', true);
    return json_build_object('message', 'trop_de_tentatives', 'code', 'trop_de_tentatives');
  end if;
  select * into j from public.joueurs where lower(pseudo) = k;
  if not found or j.hash <> crypt(coalesce(p_mdp, ''), j.hash) then
    insert into public.tentatives_connexion (cle, ok) values (k, false);
    perform pg_sleep(0.5);
    perform set_config('response.status', '400', true);
    return json_build_object('message', 'identifiants', 'code', 'identifiants');
  end if;
  delete from public.tentatives_connexion where cle = k;
  if j.banni_le is not null then
    perform set_config('response.status', '403', true);
    return json_build_object('message', 'banni', 'code', 'banni');
  end if;
  -- mot de passe renforcé automatiquement (bcrypt coût 10) si l'ancien est plus faible
  if j.hash like '$2a$06$%' or j.hash like '$2a$08$%' then
    update public.joueurs set hash = crypt(p_mdp, gen_salt('bf', 10)) where id = j.id;
  end if;
  perform public.ip_noter(j.id);
  return json_build_object('token', j.token, 'pseudo', j.pseudo, 'etat', j.etat);
end $function$;

-- 8) connexion avec Google
create or replace function public.google_connexion()
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare j public.joueurs; u uuid := auth.uid();
begin
  if u is null then raise exception 'google'; end if;
  select * into j from public.joueurs where auth_id = u;
  if j.id is null then return json_build_object('nouveau', true); end if;
  if j.banni_le is not null then
    perform set_config('response.status', '403', true);
    return json_build_object('message', 'banni', 'code', 'banni');
  end if;
  perform public.ip_noter(j.id);
  return json_build_object('token', j.token, 'pseudo', j.pseudo, 'etat', j.etat);
end $function$;

-- 9) chargement de la partie
create or replace function public.charger(p_token uuid)
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare j public.joueurs;
begin
  select * into j from public.joueurs where token = p_token;
  if not found then raise exception '%', public.jeton_refuse(p_token); end if;
  if j.banni_le is not null then raise exception 'banni'; end if;
  perform public.ip_noter(j.id);
  return json_build_object('pseudo', j.pseudo, 'etat', j.etat);
end $function$;

-- 10) joueur de la session (utilisé par les fonctions sociales et admin)
create or replace function public.ami_moi(p_token uuid)
 returns joueurs
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare j public.joueurs;
begin
  select * into j from public.joueurs where token = p_token;
  if not found then raise exception '%', public.jeton_refuse(p_token); end if;
  if j.banni_le is not null then raise exception 'banni'; end if;
  return j;
end $function$;

-- 11) validation du parrainage (3 paris) : même connexion internet que le parrain → filleul suspendu, rien n'est versé
create or replace function public.trg_filleul_actif()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if new.parrain_id is not null and not new.parrain_ok
     and jsonb_typeof(new.etat->'bets') = 'array' and jsonb_array_length(new.etat->'bets') >= 3 then
    -- une suspension levée par l'admin vaut accord : le parrainage est alors validé normalement
    if public.meme_ip(new.id, new.parrain_id)
       and not exists (select 1 from public.fraudes_parrainage where filleul_id = new.id and leve_le is not null)
       and public.parrainage_suspendre(new.id, new.parrain_id, 'validation') then
      return null;
    end if;
    update public.joueurs set parrain_ok = true where id = new.id;
    update public.joueurs set filleuls = filleuls + 1, bonus = bonus + 25000, bonus_dia = bonus_dia + 5000 where id = new.parrain_id;
    perform public.notif_ajouter(new.parrain_id, 'social', '🎁 Parrainage validé !',
      new.pseudo || ' a placé ses 3 premiers paris : +25 000 pièces et +5 000 💎 pour toi. Ouvre PronoClub pour les récupérer.', '?');
  end if;
  return null;
end $function$;

-- 12) lever une suspension (admin) : le compte revient et le parrainage reprend normalement
create or replace function public.admin_debannir(p_token uuid, p_pseudo text)
 returns json
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare m public.joueurs; f public.joueurs; fr public.fraudes_parrainage; par public.joueurs;
begin
  m := public.ami_moi(p_token);
  if not coalesce(m.admin, false) then raise exception 'pas_admin'; end if;
  select * into f from public.joueurs where lower(pseudo) = lower(trim(coalesce(p_pseudo, '')));
  if f.id is null then raise exception 'joueur_inconnu'; end if;
  if f.banni_le is null then raise exception 'pas_banni'; end if;
  select * into fr from public.fraudes_parrainage where filleul_id = f.id and leve_le is null order by le desc limit 1;
  update public.fraudes_parrainage set leve_le = now() where filleul_id = f.id and leve_le is null;
  delete from public.jetons_bannis where joueur_id = f.id;
  update public.joueurs set banni_le = null, banni_raison = null where id = f.id;
  select * into par from public.joueurs where id = fr.parrain_id;
  if par.id is not null and par.filleuls < 50 then
    if fr.moment = 'inscription' then
      -- bonus de bienvenue rendu ; le parrain sera récompensé après les 3 premiers paris
      update public.joueurs set parrain_id = par.id, parrain_ok = false, bonus = bonus + 10000 where id = f.id;
    else
      update public.joueurs set parrain_id = par.id, parrain_ok = true where id = f.id;
      update public.joueurs set filleuls = filleuls + 1, bonus = bonus + 25000, bonus_dia = bonus_dia + 5000 where id = par.id;
      perform public.notif_ajouter(par.id, 'social', '🎁 Parrainage validé !',
        f.pseudo || ' a placé ses 3 premiers paris : +25 000 pièces et +5 000 💎 pour toi. Ouvre PronoClub pour les récupérer.', '?');
    end if;
  end if;
  return json_build_object('ok', true, 'pseudo', f.pseudo);
end $function$;
revoke execute on function public.admin_debannir(uuid, text) from public;
grant execute on function public.admin_debannir(uuid, text) to anon, authenticated;

-- 13) sauvegarde : compte suspendu refusé, empreinte de connexion notée
CREATE OR REPLACE FUNCTION public.sauver(p_token uuid, p_etat jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare s text := public.semaine_actuelle(); v_id bigint; v_old jsonb; e jsonb := p_etat; v_debut numeric; v_max numeric; v_tot numeric;
        g record; v_n numeric; v_o numeric; v_lim numeric; v_cut boolean := false; v_dem numeric;
        v_map jsonb; v_now numeric := round(extract(epoch from now()) * 1000); v_ban timestamptz;
begin
  if octet_length(p_etat::text) > 400000 then raise exception 'trop_gros'; end if;
  select id, etat, banni_le into v_id, v_old, v_ban from public.joueurs where token = p_token;
  if not found then raise exception '%', public.jeton_refuse(p_token); end if;
  if v_ban is not null then raise exception 'banni'; end if;
  -- empreinte de la connexion internet (contrôle des faux parrainages)
  perform public.ip_noter(v_id);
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

-- 14) mot de passe oublié : pas de nouveau jeton pour un compte suspendu
CREATE OR REPLACE FUNCTION public.mdp_reinitialiser(p_jeton uuid, p_mdp text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare jid bigint; j public.joueurs;
begin
  select joueur_id into jid from public.mdp_jetons where jeton = p_jeton and not utilise and cree_le > now() - interval '1 hour';
  if jid is null then raise exception 'lien_expire'; end if;
  if exists (select 1 from public.joueurs where id = jid and banni_le is not null) then raise exception 'banni'; end if;
  if char_length(coalesce(p_mdp, '')) < 6 then raise exception 'mdp_court'; end if;
  update public.mdp_jetons set utilise = true where joueur_id = jid;
  update public.joueurs set hash = crypt(p_mdp, gen_salt('bf', 10)), token = gen_random_uuid() where id = jid returning * into j;
  return json_build_object('token', j.token, 'pseudo', j.pseudo, 'etat', j.etat);
end $function$;

-- 15) tableau de bord admin : faux parrainages et comptes suspendus
CREATE OR REPLACE FUNCTION public.admin_tableau(p_token uuid)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    'fraudes', json_build_object(
      'n7', (select count(*) from public.fraudes_parrainage where le > now() - interval '7 days'),
      'bannis', (select coalesce(json_agg(x order by x.le desc), '[]') from (
                  select p.pseudo, p.banni_le as le, p.banni_raison as raison,
                         (select q.pseudo from public.fraudes_parrainage f join public.joueurs q on q.id = f.parrain_id
                           where f.filleul_id = p.id order by f.le desc limit 1) as parrain,
                         (select f.moment from public.fraudes_parrainage f where f.filleul_id = p.id order by f.le desc limit 1) as moment
                    from public.joueurs p where p.banni_le is not null
                   order by p.banni_le desc limit 30) x)),
    'sante', json_build_object(
      'programme_maj', (select max(maj) from public.fix_auto),
      'matchs_aujourdhui', (select coalesce(jsonb_array_length(data), 0) from public.fix_auto where day = to_char(auj, 'YYYY-MM-DD')),
      'paris_bloques', (select n from attente),
      'bugs_non_lus', (select count(*) from public.bugs where not coalesce(lu, false)),
      'signalements', (select count(*) from public.signalements where not coalesce(traite, false)))
  ) into r;
  return r;
end $function$;

-- ===== Partie 3 : connexions partagées ignorées (migration parrainage_ip_ignorer_ip_partagees) =====
-- Une connexion vue sur plus de 10 comptes en 7 jours n'est plus une preuve (wifi d'un lycée, réseau mobile partagé…).
create or replace function public.ip_partagee(p_hash text)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select (select count(distinct joueur_id) from public.connexions_ip where ip_hash = p_hash and vu_le > now() - interval '7 days') > 10
$function$;
revoke execute on function public.ip_partagee(text) from anon, authenticated, public;

create or replace function public.meme_ip(p_a bigint, p_b bigint)
 returns boolean
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  select exists (
    select 1 from public.connexions_ip a
      join public.connexions_ip b on b.ip_hash = a.ip_hash
     where a.joueur_id = p_a and b.joueur_id = p_b
       and a.vu_le > now() - interval '7 days' and b.vu_le > now() - interval '7 days'
       and not public.ip_partagee(a.ip_hash))
$function$;
revoke execute on function public.meme_ip(bigint, bigint) from anon, authenticated, public;

-- inscription : même corps que la partie 2, avec en plus « and not public.ip_partagee(e) » dans le contrôle du parrain :
--    if par_id is not null and e is not null and exists (
--         select 1 from public.connexions_ip where joueur_id = par_id and ip_hash = e and vu_le > now() - interval '7 days')
--       and not public.ip_partagee(e) then
--      fraude := true;
--    end if;

-- ===== Partie 4 : plus de suspension, seulement pas de bonus (migration parrainage_meme_ip_sans_suspension, 27/12/2026) =====
-- Inscription depuis la connexion du parrain : compte créé normalement, sans lien ni bonus de parrainage (réponse parrainage_refuse = true).
-- Validation (3 paris) depuis la même connexion : parrainage clos sans récompense, le filleul garde son compte et sa session.
-- L'admin voit ces parrainages dans le tableau de bord et peut « Accorder le bonus » (admin_parrainage_accorder).
-- Fonctions retirées : parrainage_suspendre, admin_debannir. Les contrôles « compte suspendu » restent pour une suspension décidée à la main.
-- Appliquée dans un seul bloc avec un essai complet sur des comptes de test annulés (tests/sql/essai-parrainage-ip.sql).
revoke execute on function public.parrainage_refuser(bigint, bigint, text) from anon, authenticated, public;
drop function if exists public.parrainage_suspendre(bigint, bigint, text);
drop function if exists public.admin_debannir(uuid, text);

CREATE OR REPLACE FUNCTION public.parrainage_refuser(p_filleul bigint, p_parrain bigint, p_moment text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare f public.joueurs;
begin
  select * into f from public.joueurs where id = p_filleul;
  if f.id is null then return; end if;
  -- aux 3 paris : le parrainage est clos sans récompense ; le compte du filleul reste actif
  if p_moment = 'validation' then update public.joueurs set parrain_ok = true where id = f.id; end if;
  insert into public.fraudes_parrainage (parrain_id, filleul_id, moment) values (p_parrain, f.id, p_moment);
  if p_parrain is not null then
    perform public.notif_ajouter(p_parrain, 'social', '🎁 Parrainage sans bonus',
      f.pseudo || ' utilise la même connexion internet que toi : ce parrainage ne donne pas de bonus. Vous pouvez quand même jouer ensemble !', '?');
  end if;
end $function$
;

CREATE OR REPLACE FUNCTION public.inscription(p_pseudo text, p_mdp text, p_parrain text DEFAULT NULL::text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare j public.joueurs; par_id bigint; par_n integer; e text := public.ip_empreinte(); fraude boolean := false;
begin
  p_pseudo := trim(p_pseudo);
  if p_pseudo !~ '^[A-Za-z0-9_.-]{3,20}$' then raise exception 'pseudo_invalide'; end if;
  if char_length(coalesce(p_mdp,'')) < 6 then raise exception 'mdp_court'; end if;
  if exists (select 1 from public.joueurs where lower(pseudo) = lower(p_pseudo)) then raise exception 'pseudo_pris'; end if;
  if coalesce(trim(p_parrain), '') <> '' then
    select id, filleuls into par_id, par_n from public.joueurs where lower(pseudo) = lower(trim(p_parrain));
    if par_n >= 50 then par_id := null; end if;
    -- même connexion internet que le parrain ces 7 derniers jours (sauf connexion partagée par plus de 10 comptes)
    if par_id is not null and e is not null and exists (
         select 1 from public.connexions_ip where joueur_id = par_id and ip_hash = e and vu_le > now() - interval '7 days')
       and not public.ip_partagee(e) then
      fraude := true;
    end if;
  end if;
  insert into public.joueurs (pseudo, hash, parrain_id, bonus)
    values (p_pseudo, crypt(p_mdp, gen_salt('bf', 10)), case when fraude then null else par_id end,
            case when par_id is null or fraude then 0 else 10000 end)
    returning * into j;
  perform public.ip_noter(j.id);
  -- même connexion que le parrain : le compte est créé normalement, seulement sans bonus de parrainage
  if fraude then perform public.parrainage_refuser(j.id, par_id, 'inscription'); end if;
  return json_build_object('token', j.token, 'pseudo', j.pseudo, 'etat', j.etat, 'parrainage_refuse', fraude);
end $function$
;

CREATE OR REPLACE FUNCTION public.trg_filleul_actif()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if new.parrain_id is not null and not new.parrain_ok
     and jsonb_typeof(new.etat->'bets') = 'array' and jsonb_array_length(new.etat->'bets') >= 3 then
    -- même connexion internet que le parrain : pas de récompense (sauf si l'admin a accordé ce parrainage)
    if public.meme_ip(new.id, new.parrain_id)
       and not exists (select 1 from public.fraudes_parrainage where filleul_id = new.id and leve_le is not null) then
      perform public.parrainage_refuser(new.id, new.parrain_id, 'validation');
      return null;
    end if;
    update public.joueurs set parrain_ok = true where id = new.id;
    update public.joueurs set filleuls = filleuls + 1, bonus = bonus + 25000, bonus_dia = bonus_dia + 5000 where id = new.parrain_id;
    perform public.notif_ajouter(new.parrain_id, 'social', '🎁 Parrainage validé !',
      new.pseudo || ' a placé ses 3 premiers paris : +25 000 pièces et +5 000 💎 pour toi. Ouvre PronoClub pour les récupérer.', '?');
  end if;
  return null;
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_parrainages_refuses(p_token uuid)
 RETURNS json
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m public.joueurs;
begin
  m := public.ami_moi(p_token);
  if not coalesce(m.admin, false) then raise exception 'pas_admin'; end if;
  return (select coalesce(json_agg(x order by x.le desc), '[]') from (
    select f.le, f.moment, (select pseudo from public.joueurs where id = f.filleul_id) as filleul,
           (select pseudo from public.joueurs where id = f.parrain_id) as parrain
      from public.fraudes_parrainage f
     where f.leve_le is null and f.filleul_id is not null
     order by f.le desc limit 30) x);
end $function$
;

CREATE OR REPLACE FUNCTION public.admin_parrainage_accorder(p_token uuid, p_pseudo text)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare m public.joueurs; f public.joueurs; fr public.fraudes_parrainage; par public.joueurs;
begin
  m := public.ami_moi(p_token);
  if not coalesce(m.admin, false) then raise exception 'pas_admin'; end if;
  select * into f from public.joueurs where lower(pseudo) = lower(trim(coalesce(p_pseudo, '')));
  if f.id is null then raise exception 'joueur_inconnu'; end if;
  select * into fr from public.fraudes_parrainage where filleul_id = f.id and leve_le is null order by le desc limit 1;
  if fr.id is null then raise exception 'rien_a_accorder'; end if;
  update public.fraudes_parrainage set leve_le = now() where filleul_id = f.id and leve_le is null;
  -- compte suspendu par l'ancienne règle : il est rendu aussi
  if f.banni_le is not null then
    delete from public.jetons_bannis where joueur_id = f.id;
    update public.joueurs set banni_le = null, banni_raison = null where id = f.id;
  end if;
  select * into par from public.joueurs where id = fr.parrain_id;
  if par.id is not null and par.filleuls < 50 then
    if fr.moment = 'inscription' then
      -- bonus de bienvenue rendu ; le parrain sera récompensé après les 3 premiers paris
      update public.joueurs set parrain_id = par.id, parrain_ok = false, bonus = bonus + 10000 where id = f.id;
    else
      update public.joueurs set parrain_id = par.id, parrain_ok = true where id = f.id;
      update public.joueurs set filleuls = filleuls + 1, bonus = bonus + 25000, bonus_dia = bonus_dia + 5000 where id = par.id;
      perform public.notif_ajouter(par.id, 'social', '🎁 Parrainage validé !',
        f.pseudo || ' a placé ses 3 premiers paris : +25 000 pièces et +5 000 💎 pour toi. Ouvre PronoClub pour les récupérer.', '?');
    end if;
  end if;
  return json_build_object('ok', true, 'pseudo', f.pseudo);
end $function$
;

revoke execute on function public.admin_parrainages_refuses(uuid) from public;
grant execute on function public.admin_parrainages_refuses(uuid) to anon, authenticated;
revoke execute on function public.admin_parrainage_accorder(uuid, text) from public;
grant execute on function public.admin_parrainage_accorder(uuid, text) to anon, authenticated;
