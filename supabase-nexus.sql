-- NEXUS, l'IA de PronoClub : conversations, mémoire et données de jeu lues par l'assistant.
-- Tout passe par la fonction Supabase « nexus » (rôle service_role) : aucune table ni fonction n'est ouverte au public.

create table if not exists public.nexus_conversations (
  id uuid primary key default gen_random_uuid(),
  joueur_id bigint not null references public.joueurs(id) on delete cascade,
  titre text not null,
  match jsonb,                      -- { id, titre } si la conversation porte sur un match
  arret timestamptz,                -- demande d'interruption
  cree_le timestamptz not null default now(),
  maj_le timestamptz not null default now()
);
create index if not exists nexus_conv_joueur on public.nexus_conversations (joueur_id, maj_le desc);

create table if not exists public.nexus_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.nexus_conversations(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  texte text not null default '',
  meta jsonb not null default '{}'::jsonb,   -- étapes, sources, souvenirs utilisés, modèle
  statut text not null default 'fini' check (statut in ('fini', 'encours', 'arrete', 'erreur')),
  cree_le timestamptz not null default now()
);
create index if not exists nexus_msg_conv on public.nexus_messages (conversation_id, id);

create table if not exists public.nexus_souvenirs (
  id bigint generated always as identity primary key,
  joueur_id bigint not null references public.joueurs(id) on delete cascade,
  texte text not null check (length(texte) between 3 and 240),
  motif text not null default '',
  cree_le timestamptz not null default now()
);
create unique index if not exists nexus_souv_unique on public.nexus_souvenirs (joueur_id, lower(texte));

create table if not exists public.nexus_reglages (
  joueur_id bigint primary key references public.joueurs(id) on delete cascade,
  memoire boolean not null default true
);

-- Résultat du dernier contrôle de bon fonctionnement (aucune donnée de joueur)
create table if not exists public.nexus_sante (id int primary key default 1 check (id = 1), res jsonb, le timestamptz not null default now());

alter table public.nexus_conversations enable row level security;
alter table public.nexus_messages enable row level security;
alter table public.nexus_souvenirs enable row level security;
alter table public.nexus_reglages enable row level security;
alter table public.nexus_sante enable row level security;
revoke all on public.nexus_conversations, public.nexus_messages, public.nexus_souvenirs, public.nexus_reglages, public.nexus_sante from anon, authenticated;

create or replace function public.nexus_norm(t text) returns text language sql immutable set search_path = public as $$
  select translate(lower(coalesce(t, '')), 'àâäáãåéèêëíìîïóòôöõøúùûüçñÿ''-.', 'aaaaaaeeeeiiiioooooouuuucny   ')
$$;

-- Joueur + droit d'accès : l'administratrice et les abonnés seulement (même règle que assistant_lim)
create or replace function public.nexus_joueur(p_token uuid) returns public.joueurs
language plpgsql security definer set search_path = public as $$
declare j public.joueurs;
begin
  j := public.ami_moi(p_token);
  if public.assistant_lim(j) <= 0 then raise exception 'premium'; end if;
  return j;
end $$;

-- Début d'une réponse : vérifie, compte la question, enregistre le message, renvoie ce qu'il faut au moteur.
-- p_mode : 'envoi' (nouvelle question) ou 'refaire' (nouvelle réponse à la dernière question)
create or replace function public.nexus_debut(p_token uuid, p_conv uuid, p_texte text, p_match jsonb, p_mode text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare j public.joueurs; c public.nexus_conversations; q json; v_rep bigint; v_q bigint; mem boolean;
begin
  j := public.nexus_joueur(p_token);
  if p_conv is not null then
    select * into c from public.nexus_conversations where id = p_conv and joueur_id = j.id for update;
    if not found then raise exception 'introuvable'; end if;
    if exists (select 1 from public.nexus_messages where conversation_id = c.id and statut = 'encours' and cree_le > now() - interval '3 minutes') then raise exception 'occupe'; end if;
  elsif p_mode = 'refaire' then raise exception 'introuvable';
  end if;
  if p_mode = 'envoi' and length(trim(coalesce(p_texte, ''))) = 0 then raise exception 'vide'; end if;

  q := public.assistant_compter(p_token);
  if not (q->>'ok')::boolean then return jsonb_build_object('ok', false, 'lim', q->'lim'); end if;

  if c.id is null then
    insert into public.nexus_conversations (joueur_id, titre, match)
      values (j.id, left(regexp_replace(trim(p_texte), '\s+', ' ', 'g'), 70), p_match) returning * into c;
    -- Ménage : 90 jours sans activité, et 60 conversations au plus par joueur
    delete from public.nexus_conversations where maj_le < now() - interval '90 days';
    delete from public.nexus_conversations where joueur_id = j.id and id in
      (select id from public.nexus_conversations where joueur_id = j.id order by maj_le desc offset 60);
  end if;
  if p_mode = 'refaire' then
    select id into v_q from public.nexus_messages where conversation_id = c.id and role = 'user' order by id desc limit 1;
    if v_q is null then raise exception 'introuvable'; end if;
    delete from public.nexus_messages where conversation_id = c.id and id > v_q;
  else
    insert into public.nexus_messages (conversation_id, role, texte) values (c.id, 'user', left(trim(p_texte), 2000));
  end if;
  insert into public.nexus_messages (conversation_id, role, statut) values (c.id, 'assistant', 'encours') returning id into v_rep;
  update public.nexus_conversations set maj_le = now(), arret = null where id = c.id;
  mem := coalesce((select memoire from public.nexus_reglages where joueur_id = j.id), true);

  return jsonb_build_object('ok', true, 'joueur', j.id, 'pseudo', j.pseudo, 'admin', coalesce(j.admin, false) or lower(j.pseudo) = 'mgdn367',
    'restant', q->'restant', 'conv', c.id, 'titre', c.titre, 'rep', v_rep, 'memoire', mem,
    'souvenirs', case when mem then coalesce((select jsonb_agg(s.texte order by s.id) from public.nexus_souvenirs s where s.joueur_id = j.id), '[]'::jsonb) else '[]'::jsonb end,
    'historique', (select coalesce(jsonb_agg(jsonb_build_object('role', m.role, 'texte', m.texte) order by m.id), '[]'::jsonb)
      from (select * from public.nexus_messages where conversation_id = c.id and id < v_rep and statut in ('fini', 'arrete') and texte <> '' order by id desc limit 16) m));
end $$;

create or replace function public.nexus_ecrire(p_rep bigint, p_texte text, p_meta jsonb, p_statut text) returns boolean
language plpgsql security definer set search_path = public as $$
declare stop boolean;
begin
  update public.nexus_messages set texte = left(coalesce(p_texte, ''), 20000), meta = coalesce(p_meta, meta), statut = p_statut
   where id = p_rep and statut = 'encours';   -- un enregistrement intermédiaire en retard n'efface pas la fin
  select c.arret is not null into stop from public.nexus_messages m join public.nexus_conversations c on c.id = m.conversation_id where m.id = p_rep;
  return coalesce(stop, true);   -- vrai : il faut s'arrêter (demandé, ou conversation supprimée)
end $$;

create or replace function public.nexus_gerer(p_token uuid, p_action text, p_conv uuid, p_id bigint, p_val boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare j public.joueurs; c public.nexus_conversations;
begin
  j := public.nexus_joueur(p_token);
  if p_action = 'liste' then
    return jsonb_build_object('conversations', coalesce((select jsonb_agg(jsonb_build_object('id', x.id, 'titre', x.titre, 'match', x.match, 'maj', x.maj_le) order by x.maj_le desc)
      from public.nexus_conversations x where x.joueur_id = j.id), '[]'::jsonb));
  elsif p_action = 'ouvrir' then
    select * into c from public.nexus_conversations where id = p_conv and joueur_id = j.id;
    if not found then raise exception 'introuvable'; end if;
    return jsonb_build_object('id', c.id, 'titre', c.titre, 'match', c.match, 'messages', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'role', m.role, 'texte', m.texte, 'meta', m.meta,
      'statut', case when m.statut = 'encours' and m.cree_le < now() - interval '3 minutes' then 'arrete' else m.statut end) order by m.id) from public.nexus_messages m where m.conversation_id = c.id), '[]'::jsonb));
  elsif p_action = 'supprimer' then
    delete from public.nexus_conversations where joueur_id = j.id and (p_conv is null or id = p_conv);
  elsif p_action = 'arreter' then
    update public.nexus_conversations set arret = now() where id = p_conv and joueur_id = j.id;
  elsif p_action = 'souvenirs' then
    return jsonb_build_object('actif', coalesce((select memoire from public.nexus_reglages where joueur_id = j.id), true),
      'souvenirs', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'texte', s.texte, 'motif', s.motif, 'le', s.cree_le) order by s.id desc) from public.nexus_souvenirs s where s.joueur_id = j.id), '[]'::jsonb));
  elsif p_action = 'oublier' then
    delete from public.nexus_souvenirs where joueur_id = j.id and (p_id is null or id = p_id);
  elsif p_action = 'memoire' then
    insert into public.nexus_reglages (joueur_id, memoire) values (j.id, coalesce(p_val, true)) on conflict (joueur_id) do update set memoire = excluded.memoire;
  else raise exception 'action';
  end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.nexus_retenir(p_joueur bigint, p_texte text, p_motif text) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not coalesce((select memoire from public.nexus_reglages where joueur_id = p_joueur), true) then return 'mémoire coupée par le joueur'; end if;
  if (select count(*) from public.nexus_souvenirs where joueur_id = p_joueur) >= 40 then return 'mémoire pleine (40 souvenirs)'; end if;
  insert into public.nexus_souvenirs (joueur_id, texte, motif) values (p_joueur, left(trim(p_texte), 240), left(trim(coalesce(p_motif, '')), 200)) on conflict do nothing;
  return case when found then 'retenu' else 'déjà connu' end;
end $$;

-- Matchs réels de PronoClub : programme, cotes 1/N/2, forme, classement, score, buteurs
create or replace function public.nexus_matchs(p_equipe text, p_jour date, p_sport text, p_lim int) returns jsonb
language sql stable security definer set search_path = public as $$
  with prog as (
    select distinct on (m->>'id') m->>'id' as id, m->>'e' as ev, m->>'sp' as sp, m->>'c' as comp, m->>'h' as h, m->>'a' as a, (m->>'t')::timestamptz as t, m->'o' as o, m->'stx' as stx, m->'s' as s0, m->'bt' as bt
      from public.fix_auto f, jsonb_array_elements(case when jsonb_typeof(f.data) = 'array' then f.data else '[]'::jsonb end) m
     where m->>'t' is not null and (p_jour is null or f.day between (p_jour - 1)::text and (p_jour + 1)::text)
  ), tout as (
    select p.sp, p.comp, p.h, p.a, p.t, p.o, p.stx, coalesce(l.s, r.s, p.s0) as s, l.st, l.det, l.buts, true as au_programme from prog p
      left join public.live_ev l on l.id = p.ev left join public.fix_res r on r.fid = p.id
    union all
    select l.sp, l.lg, l.h, l.a, l.t, null, null, l.s, l.st, l.det, l.buts, false from public.live_ev l
      where l.st = 'post' and not exists (select 1 from prog p where p.ev = l.id)
  ), mots as (
    select array(select w from unnest(string_to_array(public.nexus_norm(p_equipe), ' ')) w where length(w) >= 3 and w not in ('club', 'real', 'saint', 'city', 'united', 'sporting', 'olympique', 'the')) as k, trim(public.nexus_norm(p_equipe)) as n
  ), f as (
    select x.*, case when p_equipe is null then 0 when public.nexus_norm(x.h || ' ' || x.a) like '%' || mots.n || '%' then 0 else 1 end as loin
      from tout x, mots
     where (p_jour is null or (x.t at time zone 'Europe/Paris')::date = p_jour) and (p_sport is null or x.sp = p_sport)
       and (p_equipe is null or public.nexus_norm(x.h || ' ' || x.a) like '%' || mots.n || '%'
            or exists (select 1 from unnest(mots.k) w where public.nexus_norm(x.h || ' ' || x.a) like '%' || w || '%'))
       and (p_jour is not null or p_equipe is not null or x.t > now() - interval '3 hours')
  ), best as (select * from f where loin = (select min(loin) from f)
     order by case when p_equipe is null then not au_programme end, abs(extract(epoch from t - now())) limit least(greatest(coalesce(p_lim, 12), 1), 40))
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('sport', sp, 'competition', comp, 'domicile', h, 'exterieur', a,
    'heure_paris', to_char(t at time zone 'Europe/Paris', 'YYYY-MM-DD HH24:MI'), 'statut', case when st = 'in' then 'en cours (' || coalesce(det, '') || ')' when st = 'post' or (s is not null and t < now() - interval '3 hours') then 'terminé' when t < now() - interval '4 hours' then 'commencé ou terminé, score inconnu' when t < now() then 'en cours ou vient de commencer' else 'à venir' end,
    'score', s, 'buteurs', case when jsonb_typeof(buts) = 'array' and jsonb_array_length(buts) > 0 then buts end, 'cotes_1N2_ou_12', o,
    'forme_recent_en_premier', stx->'f', 'classement', stx->'r', 'face_a_face_VND_domicile', case when stx->'h' <> '[0, 0, 0]'::jsonb then stx->'h' end, 'pariable_sur_pronoclub', case when au_programme and t > now() then true end)) order by t), '[]'::jsonb) from best
$$;

-- La partie du joueur qui pose la question, et d'elle seule
create or replace function public.nexus_ma_partie(p_joueur bigint) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('pseudo', j.pseudo, 'pieces', j.etat->'coins', 'diamants', j.diamants, 'paris_gagnes', coalesce((j.etat->'stats'->>'won')::int, 0), 'paris_perdus', coalesce((j.etat->'stats'->>'lost')::int, 0),
    'meilleure_cote_gagnee', nullif((j.etat->'stats'->>'best')::numeric, 0), 'serie_de_jours', j.etat->'streak'->'n', 'premium_jusqu_au', j.premium_jusqua,
    'derniers_paris', coalesce((select jsonb_agg(x.p) from (select jsonb_build_object('type', b->>'type', 'statut', case b->>'status' when 'pending' then 'en attente' when 'won' then 'gagné' when 'lost' then 'perdu' when 'void' then 'remboursé' else b->>'status' end,
        'mise', b->'stake', 'cote', b->'odds', 'gain', b->'payout', 'place_le', to_char(to_timestamp((b->>'placedAt')::numeric / 1000) at time zone 'Europe/Paris', 'YYYY-MM-DD HH24:MI'),
        'selections', (select jsonb_agg(jsonb_build_object('match', s->>'match', 'competition', s->>'comp', 'pari', s->>'market', 'choix', s->>'pick', 'cote', s->'odds')) from jsonb_array_elements(case when jsonb_typeof(b->'sels') = 'array' then b->'sels' else '[]'::jsonb end) s)) p
      from jsonb_array_elements(case when jsonb_typeof(j.etat->'bets') = 'array' then j.etat->'bets' else '[]'::jsonb end) b order by (b->>'placedAt')::numeric desc nulls last limit 15) x), '[]'::jsonb))
  from public.joueurs j where j.id = p_joueur
$$;

create or replace function public.nexus_sante_lire() returns jsonb language sql stable security definer set search_path = public as $$
  select res || jsonb_build_object('verifie_le', le, 'frais', le > now() - interval '15 minutes', 'recent', le > now() - interval '6 hours') from public.nexus_sante where id = 1 $$;
create or replace function public.nexus_sante_ecrire(p_res jsonb) returns void language sql security definer set search_path = public as $$
  insert into public.nexus_sante (id, res, le) values (1, p_res, now()) on conflict (id) do update set res = excluded.res, le = excluded.le $$;

do $$ declare f text; begin
  foreach f in array array['nexus_norm(text)', 'nexus_joueur(uuid)', 'nexus_debut(uuid,uuid,text,jsonb,text)', 'nexus_ecrire(bigint,text,jsonb,text)', 'nexus_gerer(uuid,text,uuid,bigint,boolean)', 'nexus_retenir(bigint,text,text)',
    'nexus_matchs(text,date,text,int)', 'nexus_ma_partie(bigint)', 'nexus_sante_lire()', 'nexus_sante_ecrire(jsonb)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
    execute format('grant execute on function public.%s to service_role', f);
  end loop;
end $$;
