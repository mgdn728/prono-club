-- PronoClub : duels, poker et recherche admin compatibles avec les très gros soldes (plus de 2,1 milliards de pièces)
-- À lancer UNE fois dans Supabase > SQL Editor.

create or replace function public.duel_debiter(p_id bigint, p_montant integer) returns integer
language plpgsql security definer set search_path = public as $$
declare m public.joueurs; auj text; solde bigint;
begin
  select * into m from public.joueurs where id = p_id for update;
  auj := to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD');
  if coalesce(m.etat->>'day', '') <> auj then raise exception 'resync'; end if;
  solde := coalesce((m.etat->>'coins')::numeric, 0)::bigint;
  if p_montant > solde then raise exception 'pas_assez'; end if;
  update public.joueurs set etat = jsonb_set(jsonb_set(m.etat, '{coins}', to_jsonb(solde - p_montant)), '{updated}',
         to_jsonb((extract(epoch from now()) * 1000)::bigint)), maj_le = now() where id = p_id;
  return least(solde - p_montant, 2147483647)::integer;
end $$;
revoke all on function public.duel_debiter(bigint, integer) from public, anon, authenticated;

create or replace function public.pk_debiter(p_id bigint, p_montant integer) returns integer
language plpgsql security definer set search_path = public as $$
declare m public.joueurs; auj text; solde bigint;
begin
  select * into m from public.joueurs where id = p_id for update;
  auj := to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD');
  if coalesce(m.etat->>'day', '') <> auj then raise exception 'resync'; end if;
  solde := coalesce((m.etat->>'coins')::numeric, 0)::bigint;
  if p_montant > solde then raise exception 'pas_assez'; end if;
  update public.joueurs
     set etat = jsonb_set(jsonb_set(m.etat, '{coins}', to_jsonb(solde - p_montant)), '{updated}',
                          to_jsonb((extract(epoch from now()) * 1000)::bigint)), maj_le = now()
   where id = p_id;
  return least(solde - p_montant, 2147483647)::integer;
end $$;
revoke all on function public.pk_debiter(bigint, integer) from public, anon, authenticated;

create or replace function public.admin_chercher(p_token uuid, p_q text)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; r json;
begin
  m := public.ami_moi(p_token);
  if not coalesce(m.admin, false) then raise exception 'pas_admin'; end if;
  select json_agg(x) into r from (
    select pseudo,
           case when etat->>'day' = to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD')
                then coalesce((etat->>'coins')::numeric, 0)::bigint else 20000 end as pieces
      from public.joueurs
     where pseudo ilike replace(replace(coalesce(p_q, ''), '%', ''), '_', '\_') || '%'
     order by maj_le desc nulls last
     limit 8) x;
  return coalesce(r, '[]'::json);
end $$;
grant execute on function public.admin_chercher(uuid, text) to anon, authenticated;

select 'ok' as resultat;
