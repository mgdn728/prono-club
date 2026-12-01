-- Assistant IA PronoClub : compteur de questions par joueur et par jour (à lancer une fois dans Supabase > SQL Editor)
create table if not exists public.assistant_usage (
  joueur_id bigint not null,
  jour date not null default (now() at time zone 'Europe/Paris')::date,
  n int not null default 0,
  primary key (joueur_id, jour)
);
alter table public.assistant_usage enable row level security;
revoke all on public.assistant_usage from anon, authenticated;

create or replace function public.assistant_lim(j public.joueurs) returns int
language sql immutable as $$ select case when coalesce(j.admin,false) or lower(j.pseudo)='mgdn367' then 1000 else 15 end $$;

-- appelée par la fonction « assistant » avant chaque question
create or replace function public.assistant_compter(p_token uuid) returns json
language plpgsql security definer set search_path = public as $$
declare j public.joueurs; d date := (now() at time zone 'Europe/Paris')::date; k int; lim int;
begin
  j := public.ami_moi(p_token); lim := public.assistant_lim(j);
  insert into public.assistant_usage (joueur_id, jour, n) values (j.id, d, 1)
    on conflict (joueur_id, jour) do update set n = assistant_usage.n + 1 returning n into k;
  if k > lim then
    update public.assistant_usage set n = lim where joueur_id = j.id and jour = d;
    return json_build_object('ok', false, 'restant', 0, 'lim', lim);
  end if;
  return json_build_object('ok', true, 'restant', lim - k, 'lim', lim, 'pseudo', j.pseudo);
end $$;

-- rend la question si l'IA n'a pas pu répondre
create or replace function public.assistant_rendre(p_token uuid) returns void
language plpgsql security definer set search_path = public as $$
declare j public.joueurs;
begin
  j := public.ami_moi(p_token);
  update public.assistant_usage set n = greatest(0, n - 1) where joueur_id = j.id and jour = (now() at time zone 'Europe/Paris')::date;
end $$;

-- pour afficher « il te reste X questions »
create or replace function public.assistant_restant(p_token uuid) returns json
language plpgsql security definer set search_path = public as $$
declare j public.joueurs; k int; lim int;
begin
  j := public.ami_moi(p_token); lim := public.assistant_lim(j);
  select n into k from public.assistant_usage where joueur_id = j.id and jour = (now() at time zone 'Europe/Paris')::date;
  return json_build_object('restant', lim - coalesce(k, 0), 'lim', lim);
end $$;

revoke all on function public.assistant_compter(uuid), public.assistant_rendre(uuid) from public, anon, authenticated;
grant execute on function public.assistant_compter(uuid), public.assistant_rendre(uuid) to service_role;
grant execute on function public.assistant_restant(uuid) to anon, authenticated;

select 'ok' as resultat;
