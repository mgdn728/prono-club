-- Connexion avec Google — à lancer une fois dans Supabase > SQL Editor
alter table public.joueurs add column if not exists auth_id uuid unique;

-- connexion : renvoie le compte relié à ce compte Google, ou {nouveau:true}
create or replace function public.google_connexion() returns json
language plpgsql security definer set search_path = public as $$
declare j public.joueurs; u uuid := auth.uid();
begin
  if u is null then raise exception 'google'; end if;
  select * into j from public.joueurs where auth_id = u;
  if j.id is null then return json_build_object('nouveau', true); end if;
  return json_build_object('token', j.token, 'pseudo', j.pseudo, 'etat', j.etat);
end $$;

-- création d'un compte PronoClub relié à Google (mot de passe aléatoire, jamais utilisé)
create or replace function public.google_inscription(p_pseudo text, p_parrain text default null) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := auth.uid(); r json;
begin
  if u is null then raise exception 'google'; end if;
  if exists (select 1 from public.joueurs where auth_id = u) then raise exception 'google_deja'; end if;
  r := public.inscription(p_pseudo, encode(gen_random_bytes(18), 'base64'), p_parrain);
  update public.joueurs set auth_id = u where token = (r->>'token')::uuid;
  return r;
end $$;

-- relier un compte existant (pseudo + mot de passe) à Google
create or replace function public.google_relier(p_pseudo text, p_mdp text) returns json
language plpgsql security definer set search_path = public, extensions as $$
declare u uuid := auth.uid(); r json;
begin
  if u is null then raise exception 'google'; end if;
  if exists (select 1 from public.joueurs where auth_id = u) then raise exception 'google_deja'; end if;
  r := public.connexion(p_pseudo, p_mdp);
  update public.joueurs set auth_id = u where token = (r->>'token')::uuid and auth_id is null;
  return r;
end $$;

revoke all on function public.google_connexion() from public, anon;
revoke all on function public.google_inscription(text, text) from public, anon;
revoke all on function public.google_relier(text, text) from public, anon;
grant execute on function public.google_connexion() to authenticated;
grant execute on function public.google_inscription(text, text) to authenticated;
grant execute on function public.google_relier(text, text) to authenticated;

select 'ok' as resultat;
