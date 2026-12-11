-- PronoClub Premium (abonnement payé avec Stripe) — à lancer une fois dans Supabase > SQL Editor
alter table public.joueurs add column if not exists premium_jusqua timestamptz;

create table if not exists public.premium_paiements (
  session_id text primary key,
  joueur_id bigint not null,
  mois int not null,
  montant int not null,
  cree_le timestamptz not null default now()
);
alter table public.premium_paiements enable row level security;
revoke all on public.premium_paiements from anon, authenticated;

-- appelée uniquement par la fonction « stripe-webhook » après un paiement réussi
create or replace function public.premium_crediter(p_session text, p_joueur bigint, p_mois int, p_montant int) returns json
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  insert into public.premium_paiements (session_id, joueur_id, mois, montant) values (p_session, p_joueur, p_mois, p_montant)
    on conflict (session_id) do nothing;
  get diagnostics n = row_count;
  if n = 0 then return json_build_object('ok', true, 'deja', true); end if;
  update public.joueurs set
    premium_jusqua = greatest(coalesce(premium_jusqua, now()), now()) + make_interval(months => p_mois),
    bonus_dia = bonus_dia + 500 * p_mois
  where id = p_joueur;
  return json_build_object('ok', true);
end $$;
revoke all on function public.premium_crediter(text, bigint, int, int) from public, anon, authenticated;
grant execute on function public.premium_crediter(text, bigint, int, int) to service_role;

-- statut affiché dans l'appli
create or replace function public.premium_statut(p_token uuid) returns json
language plpgsql security definer set search_path = public as $$
declare j public.joueurs;
begin
  select * into j from public.joueurs where token = p_token;
  if j.id is null then return null; end if;
  return json_build_object('ref', j.id, 'jusqua', j.premium_jusqua);
end $$;
grant execute on function public.premium_statut(uuid) to anon, authenticated;

-- IA : admin illimité, abonnés 30 questions/jour, les autres 0
create or replace function public.assistant_lim(j public.joueurs) returns int
language sql stable as $$ select case when coalesce(j.admin,false) or lower(j.pseudo)='mgdn367' then 1000
  when j.premium_jusqua > now() then 30 else 0 end $$;

select 'ok' as resultat;
