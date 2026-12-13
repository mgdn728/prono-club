-- Mot de passe oublié + e-mail des anciens joueurs — à lancer une fois dans Supabase > SQL Editor
create table if not exists public.mdp_jetons (
  jeton uuid primary key default gen_random_uuid(),
  joueur_id bigint not null references public.joueurs(id) on delete cascade,
  cree_le timestamptz not null default now(),
  utilise boolean not null default false
);
alter table public.mdp_jetons enable row level security;
revoke all on public.mdp_jetons from anon, authenticated;

-- crée un lien de réinitialisation (appelée seulement par la fonction « mails »)
create or replace function public.mdp_demande(p_email text)
returns json language plpgsql security definer set search_path = public as $$
declare j public.joueurs; t uuid;
begin
  select * into j from public.joueurs where lower(email) = lower(trim(coalesce(p_email, '')));
  if j.id is null then return null; end if;
  if (select count(*) from public.mdp_jetons where joueur_id = j.id and cree_le > now() - interval '1 hour') >= 3 then return null; end if;
  insert into public.mdp_jetons (joueur_id) values (j.id) returning jeton into t;
  return json_build_object('jeton', t, 'pseudo', j.pseudo, 'email', j.email);
end $$;
revoke all on function public.mdp_demande(text) from public, anon, authenticated;
grant execute on function public.mdp_demande(text) to service_role;

-- nouveau mot de passe avec le lien reçu par e-mail
create or replace function public.mdp_reinitialiser(p_jeton uuid, p_mdp text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare jid bigint; j public.joueurs;
begin
  select joueur_id into jid from public.mdp_jetons where jeton = p_jeton and not utilise and cree_le > now() - interval '1 hour';
  if jid is null then raise exception 'lien_expire'; end if;
  if char_length(coalesce(p_mdp, '')) < 6 then raise exception 'mdp_court'; end if;
  update public.mdp_jetons set utilise = true where joueur_id = jid;
  update public.joueurs set hash = crypt(p_mdp, gen_salt('bf')), token = gen_random_uuid() where id = jid returning * into j;
  return json_build_object('token', j.token, 'pseudo', j.pseudo, 'etat', j.etat);
end $$;
grant execute on function public.mdp_reinitialiser(uuid, text) to anon, authenticated;

-- e-mail et accord du joueur connecté (pour le profil)
create or replace function public.mon_email(p_token uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare j public.joueurs;
begin
  select * into j from public.joueurs where token = p_token;
  if j.id is null then raise exception 'session'; end if;
  return json_build_object('email', j.email, 'mail_ok', j.mail_ok);
end $$;
grant execute on function public.mon_email(uuid) to anon, authenticated;

-- ajouter son e-mail (anciens comptes) : +5 000 pièces la première fois
create or replace function public.email_ajouter(p_token uuid, p_email text, p_mail_ok boolean default false)
returns json language plpgsql security definer set search_path = public as $$
declare j public.joueurs; e text := lower(trim(coalesce(p_email, '')));
begin
  select * into j from public.joueurs where token = p_token;
  if j.id is null then raise exception 'session'; end if;
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' or char_length(e) > 120 then raise exception 'email_invalide'; end if;
  if exists (select 1 from public.joueurs where lower(email) = e and id <> j.id) then raise exception 'email_pris'; end if;
  update public.joueurs set email = e,
    mail_ok = coalesce(p_mail_ok, false), mail_ok_le = case when p_mail_ok then now() end,
    mail_bienvenue_le = coalesce(mail_bienvenue_le, now()),
    bonus = bonus + case when j.email is null then 5000 else 0 end
  where id = j.id;
  return json_build_object('ok', true, 'bonus', case when j.email is null then 5000 else 0 end);
end $$;
grant execute on function public.email_ajouter(uuid, text, boolean) to anon, authenticated;

select 'ok' as resultat;
