-- PronoClub : « sonnerie » des appels par la base de données (plus fiable que le direct seul)
-- À lancer UNE fois dans Supabase > SQL Editor.

create table if not exists public.appels_signaux (
  id bigint generated always as identity primary key,
  de_id bigint not null references public.joueurs(id) on delete cascade,
  a_id bigint not null references public.joueurs(id) on delete cascade,
  data jsonb not null,
  cree_le timestamptz not null default now()
);
create index if not exists appels_signaux_a on public.appels_signaux (a_id, id);
alter table public.appels_signaux enable row level security;
revoke all on public.appels_signaux from anon, authenticated;

-- Envoyer un signal d'appel (sonnerie, réponse, fin…) à un ami
create or replace function public.appel_signal(p_token uuid, p_pseudo text, p_data jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare m public.joueurs; o public.joueurs; n integer;
begin
  m := public.ami_moi(p_token); o := public.ami_autre(p_pseudo);
  if public.est_bloque(m.id, o.id) then raise exception 'bloque'; end if;
  if not exists (select 1 from public.amis where statut = 'ok' and least(demandeur_id, receveur_id) = least(m.id, o.id) and greatest(demandeur_id, receveur_id) = greatest(m.id, o.id)) then
    raise exception 'pas_amis';
  end if;
  if octet_length(p_data::text) > 30000 then raise exception 'trop_long'; end if;
  select count(*) into n from public.appels_signaux where de_id = m.id and cree_le > now() - interval '1 minute';
  if n >= 30 then raise exception 'trop_vite'; end if;
  insert into public.appels_signaux (de_id, a_id, data) values (m.id, o.id, p_data);
  delete from public.appels_signaux where cree_le < now() - interval '2 minutes';
end $$;

-- Lire les signaux reçus depuis le dernier lu (seulement ceux de moins d'1 minute)
create or replace function public.appel_lire(p_token uuid, p_apres bigint default 0)
returns table (id bigint, de text, data jsonb) language plpgsql security definer set search_path = public as $$
declare m public.joueurs;
begin
  m := public.ami_moi(p_token);
  return query select s.id, j.pseudo, s.data from public.appels_signaux s join public.joueurs j on j.id = s.de_id
    where s.a_id = m.id and s.id > coalesce(p_apres, 0) and s.cree_le > now() - interval '1 minute' order by s.id limit 20;
end $$;

grant execute on function public.appel_signal(uuid, text, jsonb), public.appel_lire(uuid, bigint) to anon, authenticated;
select 'ok' as resultat;
