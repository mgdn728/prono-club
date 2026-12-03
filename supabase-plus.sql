-- PronoClub : experts à suivre, concours du score exact, succès, rang entre amis
-- À lancer une fois dans Supabase > SQL Editor (APRÈS supabase-reputation.sql).

-- =========================================================
-- 1. Suivre les meilleurs pronostiqueurs
-- =========================================================
create table if not exists public.suivis (
  joueur_id bigint not null references public.joueurs(id) on delete cascade,
  suivi_id bigint not null references public.joueurs(id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (joueur_id, suivi_id),
  check (joueur_id <> suivi_id)
);
create index if not exists suivis_suivi_idx on public.suivis (suivi_id);
alter table public.suivis enable row level security;
revoke all on public.suivis from anon, authenticated;

create or replace function public.suivre(p_token uuid, p_pseudo text, p_on boolean)
returns json language plpgsql security definer set search_path = public as $$
declare j public.joueurs; c public.joueurs; n int;
begin
  select * into j from public.joueurs where token = p_token;
  if not found then raise exception 'session'; end if;
  select * into c from public.joueurs where lower(pseudo) = lower(trim(p_pseudo));
  if not found or c.id = j.id then raise exception 'joueur'; end if;
  if p_on then
    select count(*) into n from public.suivis where joueur_id = j.id;
    if n >= 30 then return json_build_object('ok', false, 'raison', 'max'); end if;
    insert into public.suivis (joueur_id, suivi_id) values (j.id, c.id) on conflict do nothing;
  else
    delete from public.suivis where joueur_id = j.id and suivi_id = c.id;
  end if;
  return json_build_object('ok', true, 'suivi', p_on,
    'abonnes', (select count(*) from public.suivis where suivi_id = c.id));
end $$;

-- paris en cours (matchs pas encore commencés) d'un joueur, version publique et légère
create or replace function public.paris_publics(e jsonb) returns jsonb
language sql stable set search_path = public as $$
  select coalesce(jsonb_agg(x order by (x->>'placedAt')::numeric desc), '[]'::jsonb) from (
    select jsonb_build_object(
      'type', b->>'type', 'odds', b->'odds', 'placedAt', b->'placedAt',
      'sels', (select jsonb_agg(jsonb_build_object('matchId', s->'matchId', 'mk', s->'mk', 'opt', s->'opt', 'odds', s->'odds', 'sp', s->'sp',
                                                    'match', s->'match', 'market', s->'market', 'pick', s->'pick', 'comp', s->'comp', 'ko', s->'ko'))
               from jsonb_array_elements(b->'sels') s)) as x
      from jsonb_array_elements(coalesce(e->'bets', '[]'::jsonb)) b
     where b->>'status' = 'pending' and jsonb_typeof(b->'sels') = 'array'
       and not exists (select 1 from jsonb_array_elements(b->'sels') s
                        where coalesce((s->>'ko')::numeric, 0) < extract(epoch from now()) * 1000)
     order by (b->>'placedAt')::numeric desc limit 6) z;
$$;

-- experts : top réputation + joueurs suivis, avec leurs pronos à venir
create or replace function public.pronos_experts(p_token uuid default null)
returns json language plpgsql stable security definer set search_path = public as $$
declare me bigint;
begin
  if p_token is not null then select id into me from public.joueurs where token = p_token; end if;
  return coalesce((select json_agg(row_to_json(t) order by t.suivi desc, (t.rep->>'score')::numeric desc) from (
    select j.pseudo, r.rep, public.deco_classement(j) as deco,
           public.paris_publics(j.etat) as paris,
           (me is not null and exists (select 1 from public.suivis s where s.joueur_id = me and s.suivi_id = j.id)) as suivi,
           (select count(*) from public.suivis s where s.suivi_id = j.id) as abonnes
      from public.joueurs j
      cross join lateral (select public.rep_calc(coalesce(j.etat, '{}'::jsonb)) as rep) r
     where not coalesce(j.admin, false) and lower(j.pseudo) <> 'mgdn367'
       and (j.id in (select suivi_id from public.suivis where joueur_id = me)
            or j.id in (select x.id from public.joueurs x
                         where not coalesce(x.admin, false) and lower(x.pseudo) <> 'mgdn367'
                           and coalesce((x.etat->'stats'->>'won')::int, 0) + coalesce((x.etat->'stats'->>'lost')::int, 0) >= 10
                         order by (public.rep_calc(coalesce(x.etat, '{}'::jsonb))->>'score')::numeric desc limit 12))
  ) t), '[]'::json);
end $$;

-- =========================================================
-- 2. Concours du jour : deviner le score exact
-- =========================================================
create table if not exists public.concours (
  jour text primary key,
  match_id text not null,
  ko timestamptz not null,
  home text, away text, comp text,
  pot integer not null default 50000,
  res jsonb,
  regle boolean not null default false,
  gagnants integer not null default 0,
  cree_le timestamptz not null default now()
);
create table if not exists public.concours_pronos (
  jour text not null references public.concours(jour) on delete cascade,
  joueur_id bigint not null references public.joueurs(id) on delete cascade,
  h smallint not null, a smallint not null,
  gain integer not null default 0,
  cree_le timestamptz not null default now(),
  primary key (jour, joueur_id)
);
alter table public.concours enable row level security;
alter table public.concours_pronos enable row level security;
revoke all on public.concours, public.concours_pronos from anon, authenticated;

-- le match du concours est fixé par le premier joueur qui ouvre le concours du jour
-- (il doit exister dans le programme automatique et ne pas avoir commencé)
create or replace function public.concours_fixer(p_jour text, p_match text) returns void
language plpgsql security definer set search_path = public as $$
declare x jsonb; ko timestamptz; rep int;
begin
  if exists (select 1 from public.concours where jour = p_jour) then return; end if;
  select m into x from public.fix_auto f, jsonb_array_elements(f.data) m
   where f.day = p_jour and p_jour || '_' || (m->>'id') = p_match limit 1;
  if x is null then return; end if;
  ko := (x->>'t')::timestamptz;
  if ko < now() + interval '5 minutes' then return; end if;
  -- cagnotte reportée si personne n'a trouvé la veille
  select c.pot into rep from public.concours c
   where c.jour = (select max(jour) from public.concours where jour < p_jour) and c.regle and c.gagnants = 0 and jsonb_typeof(c.res) = 'array';
  insert into public.concours (jour, match_id, ko, home, away, comp, pot)
  values (p_jour, p_match, ko, x->>'h', x->>'a', x->>'c', least(1000000, 50000 + coalesce(rep, 0)))
  on conflict (jour) do nothing;
end $$;

create or replace function public.concours_regler(p_jour text) returns void
language plpgsql security definer set search_path = public as $$
declare c public.concours; s jsonb; nw int; np int; part int; tot int;
begin
  select * into c from public.concours where jour = p_jour for update;
  if not found or c.regle or c.ko > now() then return; end if;
  select r.s into s from public.fix_res r where r.fid = c.match_id;
  if s is null or jsonb_typeof(s) <> 'array' then
    select m->'s' into s from public.fix_auto f, jsonb_array_elements(f.data) m
     where f.day = c.jour and c.jour || '_' || (m->>'id') = c.match_id limit 1;
  end if;
  if s is null and c.ko < now() - interval '2 days' then -- match annulé ou sans résultat : on clôt sans gagnant
    update public.concours set regle = true, res = '"annule"'::jsonb where jour = c.jour; return;
  end if;
  if s is null or jsonb_typeof(s) <> 'array' then return; end if;
  select count(*) into np from public.concours_pronos where jour = c.jour;
  select count(*) into nw from public.concours_pronos p join public.joueurs j on j.id = p.joueur_id
   where p.jour = c.jour and p.h = (s->>0)::int and p.a = (s->>1)::int and not coalesce(j.admin, false) and lower(j.pseudo) <> 'mgdn367';
  tot := c.pot + 2000 * np;
  if nw > 0 then
    part := tot / nw;
    update public.concours_pronos p set gain = part from public.joueurs j
     where j.id = p.joueur_id and p.jour = c.jour and p.h = (s->>0)::int and p.a = (s->>1)::int and not coalesce(j.admin, false) and lower(j.pseudo) <> 'mgdn367';
    update public.joueurs j set bonus = bonus + part from public.concours_pronos p
     where j.id = p.joueur_id and p.jour = c.jour and p.gain > 0;
  end if;
  update public.concours set regle = true, res = s, gagnants = nw, pot = tot where jour = c.jour;
end $$;

create or replace function public.concours_regler_tout() returns void
language plpgsql security definer set search_path = public as $$
declare d text;
begin
  for d in select jour from public.concours where not regle and ko < now() order by jour loop
    perform public.concours_regler(d);
  end loop;
end $$;

create or replace function public.concours_etat(p_token uuid, p_jour text, p_match text default null)
returns json language plpgsql security definer set search_path = public as $$
declare c public.concours; me bigint; mp record; ferme boolean;
begin
  if p_match is not null then perform public.concours_fixer(p_jour, p_match); end if;
  perform public.concours_regler(p_jour);
  select * into c from public.concours where jour = p_jour;
  if not found then return json_build_object('ok', false); end if;
  if p_token is not null then select id into me from public.joueurs where token = p_token; end if;
  select h, a, gain into mp from public.concours_pronos where jour = p_jour and joueur_id = me;
  ferme := c.ko <= now();
  return json_build_object('ok', true, 'jour', c.jour, 'match_id', c.match_id, 'ko', c.ko, 'home', c.home, 'away', c.away, 'comp', c.comp,
    'pot', c.pot + case when c.regle then 0 else 2000 * (select count(*) from public.concours_pronos where jour = p_jour) end,
    'res', c.res, 'regle', c.regle, 'gagnants', c.gagnants, 'ferme', ferme,
    'participants', (select count(*) from public.concours_pronos where jour = p_jour),
    'moi', case when mp is null then null else json_build_object('h', mp.h, 'a', mp.a, 'gain', mp.gain) end,
    -- scores les plus joués (visibles seulement une fois le match commencé)
    'top', case when ferme then (select coalesce(json_agg(z), '[]'::json) from (select h || '-' || a as s, count(*) as n from public.concours_pronos where jour = p_jour group by h, a order by count(*) desc limit 6) z) else null end,
    'vainqueurs', case when c.regle and c.gagnants > 0 then (select json_agg(j.pseudo) from public.concours_pronos p join public.joueurs j on j.id = p.joueur_id where p.jour = p_jour and p.gain > 0) else null end);
end $$;

create or replace function public.concours_jouer(p_token uuid, p_jour text, p_h int, p_a int)
returns json language plpgsql security definer set search_path = public as $$
declare j public.joueurs; c public.concours;
begin
  select * into j from public.joueurs where token = p_token;
  if not found then raise exception 'session'; end if;
  select * into c from public.concours where jour = p_jour;
  if not found then raise exception 'concours'; end if;
  if c.ko <= now() then return json_build_object('ok', false, 'raison', 'ferme'); end if;
  if p_h < 0 or p_a < 0 or p_h > 15 or p_a > 15 then raise exception 'score'; end if;
  insert into public.concours_pronos (jour, joueur_id, h, a) values (p_jour, j.id, p_h, p_a)
  on conflict (jour, joueur_id) do update set h = excluded.h, a = excluded.a, cree_le = now();
  return public.concours_etat(p_token, p_jour);
end $$;

-- =========================================================
-- 3. Succès : la réputation renvoie aussi les badges débloqués
-- =========================================================
create or replace function public.reputation_de(p_pseudo text) returns jsonb
language sql stable security definer set search_path = public as $$
  select public.rep_calc(coalesce(j.etat, '{}'::jsonb))
         || jsonb_build_object('admin', coalesce(j.admin, false), 'badges', coalesce(j.etat->'badges', '[]'::jsonb),
                               'abonnes', (select count(*) from public.suivis s where s.suivi_id = j.id))
    from public.joueurs j where lower(j.pseudo) = lower(trim(p_pseudo));
$$;

-- =========================================================
-- 4. Notifications : rang entre amis (pour « ton ami t'a dépassé »)
-- =========================================================
alter table public.joueurs add column if not exists rang_amis integer;

create or replace function public.amis_rangs() returns table (joueur_id bigint, rang int, ancien int, devant text)
language sql stable security definer set search_path = public as $$
  with a as (
    select demandeur_id as moi, receveur_id as ami from public.amis where statut = 'ok'
    union select receveur_id, demandeur_id from public.amis where statut = 'ok'
  ), g as (
    select a.moi, j.id, j.pseudo, case when j.semaine = m.semaine then j.hebdo else 0 end as pts
      from a join public.joueurs j on j.id = a.ami join public.joueurs m on m.id = a.moi
    union all
    select m.id, m.id, m.pseudo, m.hebdo from public.joueurs m where m.id in (select moi from a)
  ), r as (
    select moi, id, pseudo, pts, rank() over (partition by moi order by pts desc) as rk from g
  )
  select r.moi, r.rk::int, j.rang_amis,
         (select x.pseudo from r x where x.moi = r.moi and x.id <> r.moi and x.rk = r.rk - 1 order by x.pts limit 1)
    from r join public.joueurs j on j.id = r.moi where r.id = r.moi;
$$;
revoke all on function public.amis_rangs() from public, anon, authenticated;

grant execute on function public.suivre(uuid, text, boolean), public.pronos_experts(uuid), public.concours_etat(uuid, text, text),
  public.concours_jouer(uuid, text, int, int), public.reputation_de(text) to anon, authenticated;
revoke all on function public.concours_fixer(text, text), public.concours_regler(text), public.concours_regler_tout(), public.paris_publics(jsonb) from public, anon, authenticated;
grant execute on function public.concours_regler_tout() to service_role;

select 'ok' as resultat;
