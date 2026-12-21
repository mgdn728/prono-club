-- PronoClub : chat amélioré (appui long sur un message)
-- Plus d'emojis pour réagir, signaler un message du salon, supprimer son message (ou n'importe lequel pour l'admin).
-- À exécuter une fois dans Supabase (SQL Editor > New query > coller > Run). Sans risque si on le relance.

-- 1) Réactions : plus d'emojis autorisés
create or replace function public.chat_reagir(p_token uuid, p_msg bigint, p_emoji text)
returns json language plpgsql security definer set search_path = public as $$
declare j public.joueurs; actuel text;
begin
  select * into j from public.joueurs where token = p_token;
  if not found then raise exception 'session'; end if;
  if p_emoji not in ('👍','👎','😂','🔥','❤️','😮','😢','👏','😍','🤣','😡','🙏','💯','⚽','🏆','🥳','😭','🤔','👀','🎯','💪','🤝','😅','🙌','✅','❌','💸','🍀','😎','🤞','🫡','😱') then raise exception 'emoji'; end if;
  if not exists (select 1 from public.messages where id = p_msg) then raise exception 'message'; end if;
  select emoji into actuel from public.chat_reactions where message_id = p_msg and joueur_id = j.id;
  if actuel = p_emoji then
    delete from public.chat_reactions where message_id = p_msg and joueur_id = j.id;
  else
    insert into public.chat_reactions (message_id, joueur_id, emoji) values (p_msg, j.id, p_emoji)
      on conflict (message_id, joueur_id) do update set emoji = excluded.emoji, cree_le = now();
  end if;
  return public.chat_reactions_lire(p_token, array[p_msg]);
end $$;

-- 2) Les signalements savent d'où vient le message (messages privés ou salon)
alter table public.signalements add column if not exists extrait text;
alter table public.signalements add column if not exists source text not null default 'mp';

create or replace function public.chat_signaler(p_token uuid, p_id bigint, p_raison text)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; x public.messages; n integer; a record;
begin
  m := public.ami_moi(p_token);
  select * into x from public.messages where id = p_id;
  if not found then raise exception 'introuvable'; end if;
  if x.joueur_id = m.id then raise exception 'soi_meme'; end if;
  select count(*) into n from public.signalements where de_id = m.id and cree_le > now() - interval '1 day';
  if n >= 20 then raise exception 'trop_signalements'; end if;
  if exists (select 1 from public.signalements where de_id = m.id and message_id = p_id and source = 'chat') then return json_build_object('ok', true, 'deja', true); end if;
  insert into public.signalements (de_id, contre_id, message_id, raison, extrait, source)
  values (m.id, x.joueur_id, x.id, left(coalesce(nullif(btrim(p_raison), ''), 'autre'), 100), left(x.texte, 500), 'chat');
  for a in select id from public.joueurs where coalesce(admin, false) and id <> m.id loop
    perform public.ami_notif(a.id, '🚩 Message du salon signalé', m.pseudo || ' a signalé un message de ' || coalesce(x.pseudo, '?'), '?signalements');
  end loop;
  return json_build_object('ok', true);
end $$;

-- 3) Supprimer un message : l'auteur, ou l'admin pour n'importe quel message
create or replace function public.chat_supprimer(p_token uuid, p_id bigint)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; x public.messages; t text;
begin
  m := public.ami_moi(p_token);
  select * into x from public.messages where id = p_id;
  if not found then raise exception 'introuvable'; end if;
  if x.joueur_id <> m.id and not coalesce(m.admin, false) then raise exception 'interdit'; end if;
  t := case when x.joueur_id = m.id then '🚫 Message supprimé' else '🚫 Message supprimé par la modération' end;
  update public.messages set texte = t where id = p_id;
  delete from public.chat_reactions where message_id = p_id;
  return json_build_object('ok', true, 'texte', t);
end $$;

-- 4) Les autres joueurs voient les suppressions sans recharger
create or replace function public.chat_modifs(p_ids bigint[])
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', id, 'texte', texte)), '[]'::json)
  from public.messages where id = any(p_ids) and texte like '🚫%';
$$;

-- 5) Panneau admin des signalements : messages privés + salon
create or replace function public.admin_signalements(p_token uuid)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; r json;
begin
  m := public.ami_moi(p_token);
  if not coalesce(m.admin, false) then raise exception 'pas_admin'; end if;
  select coalesce(json_agg(x order by x.id desc), '[]'::json) into r from (
    select s.id, s.message_id, s.raison, s.source, coalesce(s.extrait, case when s.raison = 'photo' then '📷 Photo (déjà supprimée automatiquement)' end) as extrait, s.traite,
           (extract(epoch from s.cree_le) * 1000)::bigint as ts,
           d.pseudo as par, c.pseudo as contre,
           (select count(*) from public.signalements s2 where s2.contre_id = s.contre_id)::int as nb_contre,
           case when s.source = 'chat' then exists (select 1 from public.messages g where g.id = s.message_id and g.texte not like '🚫%')
                else exists (select 1 from public.messages_prives p where p.id = s.message_id and p.texte not like '🚫%') end as visible
      from public.signalements s
      left join public.joueurs d on d.id = s.de_id
      left join public.joueurs c on c.id = s.contre_id
      order by s.id desc limit 100) x;
  return r;
end $$;

create or replace function public.admin_signalement_traiter(p_token uuid, p_id bigint, p_effacer boolean)
returns void language plpgsql security definer set search_path = public as $$
declare m public.joueurs; s public.signalements;
begin
  m := public.ami_moi(p_token);
  if not coalesce(m.admin, false) then raise exception 'pas_admin'; end if;
  select * into s from public.signalements where id = p_id;
  if not found then return; end if;
  if p_effacer and s.message_id is not null then
    if s.source = 'chat' then
      update public.messages set texte = '🚫 Message supprimé par la modération' where id = s.message_id;
      delete from public.chat_reactions where message_id = s.message_id;
    else
      update public.messages_prives set texte = '🚫 Message supprimé par la modération', photo = null where id = s.message_id and photo is null;
    end if;
  end if;
  update public.signalements set traite = true where id = p_id;
end $$;

grant execute on function public.chat_reagir(uuid, bigint, text), public.chat_signaler(uuid, bigint, text), public.chat_supprimer(uuid, bigint),
  public.chat_modifs(bigint[]), public.admin_signalements(uuid), public.admin_signalement_traiter(uuid, bigint, boolean) to anon, authenticated;
select 'ok' as resultat;
