-- E-mail obligatoire à l'inscription + accord pour recevoir des e-mails — à lancer une fois dans Supabase > SQL Editor
alter table public.joueurs add column if not exists email text;
alter table public.joueurs add column if not exists mail_ok boolean not null default false;
alter table public.joueurs add column if not exists mail_ok_le timestamptz;
create unique index if not exists joueurs_email_uniq on public.joueurs (lower(email)) where email is not null;

-- inscription avec e-mail
create or replace function public.inscription_email(p_pseudo text, p_mdp text, p_email text, p_mail_ok boolean default false, p_parrain text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare r json; e text := lower(trim(coalesce(p_email, '')));
begin
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' or char_length(e) > 120 then raise exception 'email_invalide'; end if;
  if exists (select 1 from public.joueurs where lower(email) = e) then raise exception 'email_pris'; end if;
  r := public.inscription(p_pseudo, p_mdp, p_parrain);
  update public.joueurs set email = e, mail_ok = coalesce(p_mail_ok, false),
         mail_ok_le = case when p_mail_ok then now() end
   where token = (r->>'token')::uuid;
  return r;
end $$;

-- connexion avec le pseudo OU l'adresse e-mail
create or replace function public.connexion2(p_login text, p_mdp text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare ps text := trim(coalesce(p_login, ''));
begin
  if position('@' in ps) > 0 then
    select pseudo into ps from public.joueurs where lower(email) = lower(ps);
    if ps is null then perform pg_sleep(0.5); raise exception 'identifiants'; end if;
  end if;
  return public.connexion(ps, p_mdp);
end $$;

-- changer son accord pour les e-mails (inscription Google, réglages…)
create or replace function public.mail_consentement(p_token uuid, p_ok boolean)
returns json language plpgsql security definer set search_path = public as $$
begin
  update public.joueurs set mail_ok = coalesce(p_ok, false), mail_ok_le = case when p_ok then now() end where token = p_token;
  if not found then raise exception 'session'; end if;
  return json_build_object('ok', true);
end $$;

-- inscription Google : on garde aussi l'e-mail du compte Google
create or replace function public.google_email(p_token uuid)
returns json language plpgsql security definer set search_path = public as $$
declare u uuid := auth.uid(); e text;
begin
  if u is null then raise exception 'google'; end if;
  select lower(email) into e from auth.users where id = u;
  update public.joueurs set email = coalesce(email, e) where token = p_token and auth_id = u
    and not exists (select 1 from public.joueurs x where lower(x.email) = e and x.token <> p_token);
  return json_build_object('ok', true);
end $$;

grant execute on function public.inscription_email(text, text, text, boolean, text) to anon, authenticated;
grant execute on function public.connexion2(text, text) to anon, authenticated;
grant execute on function public.mail_consentement(uuid, boolean) to anon, authenticated;
revoke all on function public.google_email(uuid) from public, anon;
grant execute on function public.google_email(uuid) to authenticated;

select 'ok' as resultat;
