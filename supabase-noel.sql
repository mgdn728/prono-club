-- PronoClub : Tournoi de Noël + Pronos spéciaux (long terme)
-- À lancer une fois dans Supabase > SQL Editor.

-- =========================================================
-- Tournoi de Noël : gains nets (gains - mises) des paris joués du 20 au 31 décembre
-- =========================================================
create table if not exists public.evenements_payes (code text primary key, paye_le timestamptz not null default now(), detail jsonb);
alter table public.evenements_payes enable row level security;
revoke all on public.evenements_payes from anon, authenticated;

create or replace function public.noel_gains(e jsonb) returns table (net bigint, nb int)
language sql stable set search_path = public as $$
  select coalesce(sum(case when b->>'status' = 'won' then coalesce((b->>'payout')::numeric, 0) else 0 end
                    - coalesce((b->>'stake')::numeric, 0)), 0)::bigint,
         count(*)::int
    from jsonb_array_elements(coalesce(e->'bets', '[]'::jsonb)) b
   where b->>'status' in ('won', 'lost')
     and (b->>'placedAt')::numeric >= extract(epoch from timestamptz '2026-12-20 00:00 Europe/Paris') * 1000
     and (b->>'placedAt')::numeric <  extract(epoch from timestamptz '2027-01-01 00:00 Europe/Paris') * 1000;
$$;

create or replace function public.noel_payer() returns void
language plpgsql security definer set search_path = public as $$
declare r record; i int := 0; lots int[] := array[3000000, 1500000, 750000]; dias int[] := array[300, 150, 75]; det jsonb := '[]'::jsonb;
begin
  if now() < timestamptz '2027-01-01 02:00 Europe/Paris' then return; end if;
  insert into public.evenements_payes (code) values ('noel2026') on conflict do nothing;
  if not found then return; end if;
  for r in select j.id, j.pseudo, g.net from public.joueurs j cross join lateral public.noel_gains(j.etat) g
            where g.nb >= 5 and g.net > 0 and not coalesce(j.admin, false) and lower(j.pseudo) <> 'mgdn367'
            order by g.net desc limit 3 loop
    i := i + 1;
    update public.joueurs set bonus = bonus + lots[i], bonus_dia = bonus_dia + dias[i] where id = r.id;
    det := det || jsonb_build_object('rang', i, 'pseudo', r.pseudo, 'net', r.net);
  end loop;
  update public.evenements_payes set detail = det where code = 'noel2026';
end $$;

create or replace function public.classement_noel()
returns json language plpgsql security definer set search_path = public as $$
begin
  perform public.noel_payer();
  return json_build_object(
    'debut', timestamptz '2026-12-20 00:00 Europe/Paris', 'fin', timestamptz '2027-01-01 00:00 Europe/Paris',
    'paye', (select detail from public.evenements_payes where code = 'noel2026'),
    'top', coalesce((select json_agg(t) from (
      select j.pseudo, g.net, g.nb, public.deco_classement(j) as deco
        from public.joueurs j cross join lateral public.noel_gains(j.etat) g
       where g.nb > 0 and not coalesce(j.admin, false) and lower(j.pseudo) <> 'mgdn367'
       order by g.net desc, g.nb desc limit 50) t), '[]'::json));
end $$;

-- =========================================================
-- Pronos spéciaux (long terme) : champions des grands championnats, vainqueur de la Ligue des champions
-- Les cotes sont fixées au moment du pari. Réglés par l'administrateur à la fin de la saison.
-- =========================================================
create table if not exists public.speciaux (
  id text primary key,
  titre text not null,
  options jsonb not null,           -- [{id, label, cote}]
  ferme_le timestamptz not null default timestamptz '2027-01-31 23:59 Europe/Paris',
  resultat text,
  regle_le timestamptz,
  cree_le timestamptz not null default now()
);
create table if not exists public.speciaux_paris (
  id bigserial primary key,
  special_id text not null references public.speciaux(id) on delete cascade,
  joueur_id bigint not null references public.joueurs(id) on delete cascade,
  option_id text not null,
  mise integer not null check (mise between 100 and 100000),
  cote numeric not null,
  gain integer,
  cree_le timestamptz not null default now()
);
create index if not exists speciaux_paris_j on public.speciaux_paris (joueur_id);
alter table public.speciaux enable row level security;
alter table public.speciaux_paris enable row level security;
revoke all on public.speciaux, public.speciaux_paris from anon, authenticated;

insert into public.speciaux (id, titre, options) values
('l1', '🇫🇷 Champion de Ligue 1 2026-2027', '[{"id": "1", "label": "Paris SG", "cote": 1.94}, {"id": "2", "label": "Marseille", "cote": 5.28}, {"id": "3", "label": "Paris FC", "cote": 5.28}, {"id": "4", "label": "Brest", "cote": 8.71}, {"id": "5", "label": "Nice", "cote": 23.67}, {"id": "6", "label": "Lille", "cote": 23.67}, {"id": "7", "label": "Lyon", "cote": 39.02}, {"id": "8", "label": "Lorient", "cote": 174.9}, {"id": "autre", "label": "Une autre équipe", "cote": 81.27}]'::jsonb),
('pl', '🏴󠁧󠁢󠁥󠁮󠁧󠁿 Champion de Premier League 2026-2027', '[{"id": "1", "label": "Arsenal", "cote": 2.24}, {"id": "2", "label": "Manchester City", "cote": 3.69}, {"id": "3", "label": "Liverpool", "cote": 6.09}, {"id": "4", "label": "Brighton", "cote": 10.04}, {"id": "5", "label": "Leeds United", "cote": 16.56}, {"id": "6", "label": "Brentford", "cote": 27.3}, {"id": "7", "label": "Chelsea", "cote": 45.01}, {"id": "8", "label": "Bournemouth", "cote": 74.2}, {"id": "autre", "label": "Une autre équipe", "cote": 43.68}]'::jsonb),
('liga', '🇪🇸 Champion de Liga 2026-2027', '[{"id": "1", "label": "Barcelona", "cote": 2.09}, {"id": "2", "label": "Real Madrid", "cote": 3.63}, {"id": "3", "label": "Atlético Madrid", "cote": 6.29}, {"id": "4", "label": "Real Betis", "cote": 10.9}, {"id": "5", "label": "Séville", "cote": 18.89}, {"id": "6", "label": "Real Sociedad", "cote": 32.75}, {"id": "7", "label": "Racing Santander", "cote": 56.76}, {"id": "8", "label": "Athletic Bilbao", "cote": 98.38}, {"id": "autre", "label": "Une autre équipe", "cote": 47.28}]'::jsonb),
('sa', '🇮🇹 Champion de Serie A 2026-2027', '[{"id": "1", "label": "Lazio", "cote": 2.39}, {"id": "2", "label": "AS Rome", "cote": 3.75}, {"id": "3", "label": "Inter Milan", "cote": 5.89}, {"id": "4", "label": "AC Milan", "cote": 9.23}, {"id": "5", "label": "Como", "cote": 14.48}, {"id": "6", "label": "Frosinone", "cote": 22.71}, {"id": "7", "label": "Juventus", "cote": 55.85}, {"id": "8", "label": "Bologna", "cote": 87.58}, {"id": "autre", "label": "Une autre équipe", "cote": 31.84}]'::jsonb),
('bl', '🇩🇪 Champion de Bundesliga 2026-2027', '[{"id": "1", "label": "Dortmund", "cote": 2.0}, {"id": "2", "label": "Bayern Munich", "cote": 3.47}, {"id": "3", "label": "Fribourg", "cote": 6.01}, {"id": "4", "label": "Leverkusen", "cote": 18.05}, {"id": "5", "label": "Leipzig", "cote": 18.05}, {"id": "6", "label": "Werder Brême", "cote": 31.28}, {"id": "7", "label": "Francfort", "cote": 54.22}, {"id": "8", "label": "FC Augsburg", "cote": 93.98}, {"id": "autre", "label": "Une autre équipe", "cote": 105.35}]'::jsonb),
('ldc', '🏆 Vainqueur de la Ligue des champions 2027', '[{"id": "1", "label": "Real Madrid", "cote": 4.45}, {"id": "2", "label": "Paris SG", "cote": 5.55}, {"id": "3", "label": "Como", "cote": 6.92}, {"id": "4", "label": "Barcelona", "cote": 8.62}, {"id": "5", "label": "Liverpool", "cote": 10.74}, {"id": "6", "label": "Real Betis", "cote": 13.38}, {"id": "7", "label": "Arsenal", "cote": 16.68}, {"id": "8", "label": "Manchester City", "cote": 20.78}, {"id": "9", "label": "Sporting Portugal", "cote": 25.89}, {"id": "10", "label": "Dortmund", "cote": 32.26}, {"id": "11", "label": "Aston Villa", "cote": 40.2}, {"id": "12", "label": "Inter Milan", "cote": 50.09}, {"id": "autre", "label": "Une autre équipe", "cote": 12.39}]'::jsonb)
on conflict (id) do nothing;

create or replace function public.speciaux_liste(p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare me bigint;
begin
  if p_token is not null then select id into me from public.joueurs where token = p_token; end if;
  return coalesce((select json_agg(json_build_object(
      'id', s.id, 'titre', s.titre, 'options', s.options, 'ferme_le', s.ferme_le, 'ouvert', s.ferme_le > now() and s.resultat is null,
      'resultat', s.resultat,
      'joueurs', (select count(distinct joueur_id) from public.speciaux_paris p where p.special_id = s.id),
      'populaire', (select option_id from public.speciaux_paris p where p.special_id = s.id group by option_id order by count(*) desc limit 1),
      'mes', (select coalesce(json_agg(json_build_object('option', p.option_id, 'mise', p.mise, 'cote', p.cote, 'gain', p.gain) order by p.id), '[]'::json)
                from public.speciaux_paris p where p.special_id = s.id and p.joueur_id = me)
    ) order by s.cree_le, s.id) from public.speciaux s), '[]'::json);
end $$;

create or replace function public.speciaux_parier(p_token uuid, p_id text, p_option text, p_mise int)
returns json language plpgsql security definer set search_path = public as $$
declare j public.joueurs; s public.speciaux; o jsonb; deja int;
begin
  select * into j from public.joueurs where token = p_token;
  if not found then raise exception 'session'; end if;
  select * into s from public.speciaux where id = p_id;
  if not found or s.resultat is not null or s.ferme_le <= now() then return json_build_object('ok', false, 'raison', 'ferme'); end if;
  select x into o from jsonb_array_elements(s.options) x where x->>'id' = p_option;
  if o is null then return json_build_object('ok', false, 'raison', 'option'); end if;
  select coalesce(sum(mise), 0) into deja from public.speciaux_paris where special_id = p_id and joueur_id = j.id;
  if p_mise < 100 or deja + p_mise > 100000 then return json_build_object('ok', false, 'raison', 'max', 'reste', 100000 - deja); end if;
  insert into public.speciaux_paris (special_id, joueur_id, option_id, mise, cote) values (p_id, j.id, p_option, p_mise, (o->>'cote')::numeric);
  return json_build_object('ok', true, 'cote', (o->>'cote')::numeric);
end $$;

-- réservé à l'administrateur : désigne le gagnant et paie (en pièces, via le bonus)
create or replace function public.speciaux_regler(p_token uuid, p_id text, p_option text)
returns json language plpgsql security definer set search_path = public as $$
declare j public.joueurs; s public.speciaux; n int;
begin
  select * into j from public.joueurs where token = p_token;
  if not found or not (coalesce(j.admin, false) or lower(j.pseudo) = 'mgdn367') then raise exception 'admin'; end if;
  select * into s from public.speciaux where id = p_id for update;
  if not found or s.resultat is not null then return json_build_object('ok', false); end if;
  update public.speciaux set resultat = p_option, regle_le = now() where id = p_id;
  update public.speciaux_paris set gain = case when option_id = p_option then floor(mise * cote)::int else 0 end where special_id = p_id;
  update public.joueurs x set bonus = x.bonus + t.g
    from (select joueur_id, sum(gain) g from public.speciaux_paris where special_id = p_id and gain > 0 group by joueur_id) t
   where x.id = t.joueur_id and not coalesce(x.admin, false) and lower(x.pseudo) <> 'mgdn367';
  select count(*) into n from public.speciaux_paris where special_id = p_id and gain > 0;
  return json_build_object('ok', true, 'gagnants', n);
end $$;

revoke all on function public.noel_gains(jsonb), public.noel_payer() from public, anon, authenticated;
grant execute on function public.classement_noel(), public.speciaux_liste(uuid), public.speciaux_parier(uuid, text, text, int), public.speciaux_regler(uuid, text, text) to anon, authenticated;

select 'ok' as resultat;
