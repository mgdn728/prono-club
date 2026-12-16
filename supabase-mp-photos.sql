-- PronoClub : photos dans les messages privés + blocage + signalement
-- À lancer UNE fois dans Supabase > SQL Editor (après supabase-amis.sql).

-- 1) Photos : chemin du fichier dans le stockage privé « mp-photos »
alter table public.messages_prives add column if not exists photo text;
alter table public.messages_prives add column if not exists signale boolean not null default false;

-- 2) Blocages : un joueur bloqué ne peut plus être ami, écrire, envoyer de photo ni appeler
create table if not exists public.blocages (
  bloqueur_id bigint not null references public.joueurs(id) on delete cascade,
  bloque_id bigint not null references public.joueurs(id) on delete cascade,
  cree_le timestamptz not null default now(),
  primary key (bloqueur_id, bloque_id)
);
alter table public.blocages enable row level security;
revoke all on public.blocages from anon, authenticated;

-- 3) Signalements (photos ou messages)
create table if not exists public.signalements (
  id bigint generated always as identity primary key,
  de_id bigint references public.joueurs(id) on delete set null,
  contre_id bigint references public.joueurs(id) on delete set null,
  message_id bigint,
  raison text,
  cree_le timestamptz not null default now(),
  traite boolean not null default false
);
alter table public.signalements enable row level security;
revoke all on public.signalements from anon, authenticated;

-- Bloqué dans un sens ou dans l'autre ?
create or replace function public.est_bloque(a bigint, b bigint) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocages where (bloqueur_id = a and bloque_id = b) or (bloqueur_id = b and bloque_id = a));
$$;
revoke all on function public.est_bloque(bigint, bigint) from public, anon, authenticated;

-- Impossible de (re)devenir amis si l'un a bloqué l'autre
create or replace function public.amis_pas_si_bloque() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if public.est_bloque(new.demandeur_id, new.receveur_id) then raise exception 'bloque'; end if;
  return new;
end $$;
drop trigger if exists amis_pas_si_bloque on public.amis;
create trigger amis_pas_si_bloque before insert on public.amis for each row execute function public.amis_pas_si_bloque();

-- Bloquer : supprime aussi l'amitié
create or replace function public.ami_bloquer(p_token uuid, p_pseudo text)
returns text language plpgsql security definer set search_path = public as $$
declare m public.joueurs; o public.joueurs;
begin
  m := public.ami_moi(p_token); o := public.ami_autre(p_pseudo);
  if m.id = o.id then raise exception 'moi'; end if;
  insert into public.blocages (bloqueur_id, bloque_id) values (m.id, o.id) on conflict do nothing;
  delete from public.amis where least(demandeur_id, receveur_id) = least(m.id, o.id) and greatest(demandeur_id, receveur_id) = greatest(m.id, o.id);
  return 'bloque';
end $$;

create or replace function public.ami_debloquer(p_token uuid, p_pseudo text)
returns text language plpgsql security definer set search_path = public as $$
declare m public.joueurs; o public.joueurs;
begin
  m := public.ami_moi(p_token); o := public.ami_autre(p_pseudo);
  delete from public.blocages where bloqueur_id = m.id and bloque_id = o.id;
  return 'ok';
end $$;

create or replace function public.mes_bloques(p_token uuid)
returns table (pseudo text) language plpgsql security definer set search_path = public as $$
declare m public.joueurs;
begin
  m := public.ami_moi(p_token);
  return query select o.pseudo from public.blocages b join public.joueurs o on o.id = b.bloque_id where b.bloqueur_id = m.id order by b.cree_le desc;
end $$;

-- Messages texte : refusés si bloqué (même fonction qu'avant + ce contrôle)
create or replace function public.mp_envoyer(p_token uuid, p_pseudo text, p_texte text)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; o public.joueurs; r public.messages_prives; dernier timestamptz;
begin
  m := public.ami_moi(p_token); o := public.ami_autre(p_pseudo);
  if public.est_bloque(m.id, o.id) then raise exception 'bloque'; end if;
  if not exists (select 1 from public.amis where statut = 'ok' and least(demandeur_id, receveur_id) = least(m.id, o.id) and greatest(demandeur_id, receveur_id) = greatest(m.id, o.id)) then
    raise exception 'pas_amis';
  end if;
  p_texte := btrim(regexp_replace(coalesce(p_texte, ''), '\s+', ' ', 'g'));
  if char_length(p_texte) = 0 then raise exception 'vide'; end if;
  if char_length(p_texte) > 500 then raise exception 'trop_long'; end if;
  select max(cree_le) into dernier from public.messages_prives where de_id = m.id;
  if dernier is not null and dernier > now() - interval '1 second' then raise exception 'trop_vite'; end if;
  insert into public.messages_prives (de_id, a_id, texte) values (m.id, o.id, p_texte) returning * into r;
  perform public.ami_notif(o.id, '💬 ' || m.pseudo, p_texte, '?amis=' || m.pseudo);
  return json_build_object('id', r.id, 'moi', true, 'texte', r.texte, 'cree_le', r.cree_le, 'photo', null);
end $$;

-- Lecture : renvoie aussi la colonne photo (il faut recréer la fonction car le résultat change)
drop function if exists public.mp_lire(uuid, text, bigint);
create function public.mp_lire(p_token uuid, p_pseudo text, p_apres bigint default 0)
returns table (id bigint, moi boolean, texte text, cree_le timestamptz, photo boolean)
language plpgsql security definer set search_path = public as $$
declare m public.joueurs; o public.joueurs;
begin
  m := public.ami_moi(p_token); o := public.ami_autre(p_pseudo);
  if not exists (select 1 from public.amis where statut = 'ok' and least(demandeur_id, receveur_id) = least(m.id, o.id) and greatest(demandeur_id, receveur_id) = greatest(m.id, o.id)) then
    raise exception 'pas_amis';
  end if;
  update public.messages_prives set lu = true where de_id = o.id and a_id = m.id and not lu;
  return query
    select t.id, t.moi, t.texte, t.cree_le, t.photo from (
      select p.id, p.de_id = m.id as moi, p.texte, p.cree_le, (p.photo is not null) as photo from public.messages_prives p
      where least(p.de_id, p.a_id) = least(m.id, o.id) and greatest(p.de_id, p.a_id) = greatest(m.id, o.id)
        and p.id > coalesce(p_apres, 0)
      order by p.id desc limit 100
    ) t order by t.id asc;
end $$;

grant execute on function public.ami_bloquer(uuid, text), public.ami_debloquer(uuid, text), public.mes_bloques(uuid),
  public.mp_envoyer(uuid, text, text), public.mp_lire(uuid, text, bigint) to anon, authenticated;
