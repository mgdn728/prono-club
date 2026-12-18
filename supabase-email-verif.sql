-- PronoClub : code de vérification envoyé par e-mail à chaque inscription
-- À lancer UNE fois dans Supabase > SQL Editor.
-- email_verif : null = ancien compte ou Google (rien à faire), false = à vérifier, true = vérifié
alter table public.joueurs add column if not exists email_verif boolean;

create table if not exists public.email_codes (
  joueur_id bigint primary key references public.joueurs(id) on delete cascade,
  code_hash text not null,
  expire timestamptz not null,
  essais int not null default 0,
  envoye_le timestamptz not null default now(),
  jour date not null default (now() at time zone 'Europe/Paris')::date,
  envois int not null default 1
);
alter table public.email_codes enable row level security;
revoke all on public.email_codes from anon, authenticated;

-- les nouvelles inscriptions avec e-mail doivent être vérifiées
create or replace function public.inscription_email(p_pseudo text, p_mdp text, p_email text, p_mail_ok boolean default false, p_parrain text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare r json; e text := lower(trim(coalesce(p_email, '')));
begin
  if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' or char_length(e) > 120 then raise exception 'email_invalide'; end if;
  if exists (select 1 from public.joueurs where lower(email) = e) then raise exception 'email_pris'; end if;
  r := public.inscription(p_pseudo, p_mdp, p_parrain);
  update public.joueurs set email = e, email_verif = false, mail_ok = coalesce(p_mail_ok, false),
         mail_ok_le = case when p_mail_ok then now() end
   where token = (r->>'token')::uuid;
  return r;
end $$;

-- état pour l'appli
create or replace function public.email_verif_etat(p_token uuid)
returns json language plpgsql security definer set search_path = public as $$
declare j public.joueurs;
begin
  select * into j from public.joueurs where token = p_token;
  if not found then raise exception 'session'; end if;
  return json_build_object('a_verifier', j.email_verif is false, 'email', j.email);
end $$;

-- crée un code (appelé seulement par la fonction « mails », qui l'envoie par e-mail)
create or replace function public.email_code_creer(p_token uuid, p_email text default null)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare j public.joueurs; c public.email_codes; code text; e text := lower(trim(coalesce(p_email, '')));
  auj date := (now() at time zone 'Europe/Paris')::date;
begin
  select * into j from public.joueurs where token = p_token for update;
  if not found then raise exception 'session'; end if;
  if j.email_verif is distinct from false then raise exception 'deja_ok'; end if;
  select * into c from public.email_codes where joueur_id = j.id;
  if found and c.envoye_le > now() - interval '40 seconds' then raise exception 'trop_vite'; end if;
  if found and c.jour = auj and c.envois >= 8 then raise exception 'trop_envois'; end if;
  if e <> '' and e <> lower(coalesce(j.email, '')) then
    if e !~ '^[^@\s]+@[^@\s]+\.[^@\s]{2,}$' or char_length(e) > 120 then raise exception 'email_invalide'; end if;
    if exists (select 1 from public.joueurs where lower(email) = e and id <> j.id) then raise exception 'email_pris'; end if;
    update public.joueurs set email = e where id = j.id;
    j.email := e;
  end if;
  if j.email is null then raise exception 'email_invalide'; end if;
  code := lpad(((('x' || encode(gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 1000000)::text, 6, '0');
  insert into public.email_codes (joueur_id, code_hash, expire, essais, envoye_le, jour, envois)
       values (j.id, encode(digest(code || ':' || j.id, 'sha256'), 'hex'), now() + interval '15 minutes', 0, now(), auj, 1)
  on conflict (joueur_id) do update set code_hash = excluded.code_hash, expire = excluded.expire, essais = 0, envoye_le = now(),
       envois = case when public.email_codes.jour = auj then public.email_codes.envois + 1 else 1 end, jour = auj;
  return json_build_object('email', j.email, 'pseudo', j.pseudo, 'code', code);
end $$;
revoke all on function public.email_code_creer(uuid, text) from public, anon, authenticated;

-- vérifie le code tapé par le joueur
create or replace function public.email_verifier(p_token uuid, p_code text)
returns json language plpgsql security definer set search_path = public, extensions as $$
declare j public.joueurs; c public.email_codes;
begin
  select * into j from public.joueurs where token = p_token;
  if not found then raise exception 'session'; end if;
  if j.email_verif is distinct from false then return json_build_object('ok', true); end if;
  select * into c from public.email_codes where joueur_id = j.id for update;
  if not found or c.expire < now() then raise exception 'code_expire'; end if;
  if c.essais >= 5 then raise exception 'trop_essais'; end if;
  if c.code_hash <> encode(digest(regexp_replace(coalesce(p_code, ''), '\D', '', 'g') || ':' || j.id, 'sha256'), 'hex') then
    update public.email_codes set essais = essais + 1 where joueur_id = j.id;
    raise exception 'code_faux';
  end if;
  update public.joueurs set email_verif = true where id = j.id;
  delete from public.email_codes where joueur_id = j.id;
  return json_build_object('ok', true);
end $$;

grant execute on function public.inscription_email(text, text, text, boolean, text), public.email_verif_etat(uuid), public.email_verifier(uuid, text) to anon, authenticated;
select 'ok' as resultat;
