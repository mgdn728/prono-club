-- PronoClub : signaler un message privé + menu « Signalements » de l'admin
-- À lancer UNE fois dans Supabase > SQL Editor (après supabase-mp-photos.sql).

alter table public.signalements add column if not exists extrait text;

-- Un joueur signale un message qu'il a REÇU
create or replace function public.mp_signaler(p_token uuid, p_id bigint, p_raison text)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; x public.messages_prives; n integer; a record; auteur text;
begin
  m := public.ami_moi(p_token);
  select * into x from public.messages_prives where id = p_id;
  if not found or x.a_id <> m.id then raise exception 'introuvable'; end if;
  select count(*) into n from public.signalements where de_id = m.id and cree_le > now() - interval '1 day';
  if n >= 20 then raise exception 'trop_signalements'; end if;
  if exists (select 1 from public.signalements where de_id = m.id and message_id = p_id) then return json_build_object('ok', true, 'deja', true); end if;
  insert into public.signalements (de_id, contre_id, message_id, raison, extrait)
  values (m.id, x.de_id, x.id, left(coalesce(nullif(btrim(p_raison), ''), 'autre'), 100), left(x.texte, 500));
  update public.messages_prives set signale = true where id = x.id;
  select pseudo into auteur from public.joueurs where id = x.de_id;
  for a in select id from public.joueurs where coalesce(admin, false) and id <> m.id loop
    perform public.ami_notif(a.id, '🚩 Message signalé', m.pseudo || ' a signalé un message de ' || coalesce(auteur, '?'), '?signalements');
  end loop;
  return json_build_object('ok', true);
end $$;

-- L'admin lit les signalements (les 100 derniers)
create or replace function public.admin_signalements(p_token uuid)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; r json;
begin
  m := public.ami_moi(p_token);
  if not coalesce(m.admin, false) then raise exception 'pas_admin'; end if;
  select coalesce(json_agg(x order by x.id desc), '[]'::json) into r from (
    select s.id, s.message_id, s.raison, coalesce(s.extrait, case when s.raison = 'photo' then '📷 Photo (déjà supprimée automatiquement)' end) as extrait, s.traite,
           (extract(epoch from s.cree_le) * 1000)::bigint as ts,
           d.pseudo as par, c.pseudo as contre,
           (select count(*) from public.signalements s2 where s2.contre_id = s.contre_id)::int as nb_contre,
           exists (select 1 from public.messages_prives p where p.id = s.message_id and p.texte not like '🚫%') as visible
      from public.signalements s
      left join public.joueurs d on d.id = s.de_id
      left join public.joueurs c on c.id = s.contre_id
      order by s.id desc limit 100) x;
  return r;
end $$;

-- L'admin traite : marquer comme réglé, et éventuellement effacer le message
create or replace function public.admin_signalement_traiter(p_token uuid, p_id bigint, p_effacer boolean)
returns void language plpgsql security definer set search_path = public as $$
declare m public.joueurs; s public.signalements;
begin
  m := public.ami_moi(p_token);
  if not coalesce(m.admin, false) then raise exception 'pas_admin'; end if;
  select * into s from public.signalements where id = p_id;
  if not found then return; end if;
  if p_effacer and s.message_id is not null then
    update public.messages_prives set texte = '🚫 Message supprimé par la modération', photo = null where id = s.message_id and photo is null;
  end if;
  update public.signalements set traite = true where id = p_id;
end $$;

grant execute on function public.mp_signaler(uuid, bigint, text), public.admin_signalements(uuid), public.admin_signalement_traiter(uuid, bigint, boolean) to anon, authenticated;
select 'ok' as resultat;
