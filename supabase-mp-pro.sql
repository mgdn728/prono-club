-- PronoClub : messages privés façon messagerie (appui long sur un message)
-- Réactions emoji, supprimer son message, répondre en citant (la notification n'affiche pas le code de citation).
-- À exécuter une fois dans Supabase (SQL Editor > New query > coller > Run). Sans risque si on le relance.

create table if not exists public.mp_reactions (
  message_id bigint not null references public.messages_prives(id) on delete cascade,
  joueur_id bigint not null references public.joueurs(id) on delete cascade,
  emoji text not null,
  cree_le timestamptz not null default now(),
  primary key (message_id, joueur_id)
);
alter table public.mp_reactions enable row level security;
revoke all on public.mp_reactions from anon, authenticated;

-- Réactions + messages supprimés d'une conversation (pour les ids affichés)
create or replace function public.mp_extras(p_token uuid, p_pseudo text, p_ids bigint[])
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; o public.joueurs; rx json; del json;
begin
  m := public.ami_moi(p_token); o := public.ami_autre(p_pseudo);
  select coalesce(json_agg(json_build_object('m', t.message_id, 'e', t.emoji, 'n', t.n, 'moi', t.moi)), '[]'::json) into rx from (
    select r.message_id, r.emoji, count(*)::int as n, bool_or(r.joueur_id = m.id) as moi
      from public.mp_reactions r join public.messages_prives p on p.id = r.message_id
     where r.message_id = any(p_ids)
       and least(p.de_id, p.a_id) = least(m.id, o.id) and greatest(p.de_id, p.a_id) = greatest(m.id, o.id)
     group by r.message_id, r.emoji) t;
  select coalesce(json_agg(json_build_object('id', p.id, 'texte', p.texte)), '[]'::json) into del
    from public.messages_prives p
   where p.id = any(p_ids) and p.texte like '🚫%'
     and least(p.de_id, p.a_id) = least(m.id, o.id) and greatest(p.de_id, p.a_id) = greatest(m.id, o.id);
  return json_build_object('rx', rx, 'del', del);
end $$;

create or replace function public.mp_reagir(p_token uuid, p_id bigint, p_emoji text)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; x public.messages_prives; actuel text; autre text;
begin
  m := public.ami_moi(p_token);
  if p_emoji not in ('👍','👎','😂','🔥','❤️','😮','😢','👏','😍','🤣','😡','🙏','💯','⚽','🏆','🥳','😭','🤔','👀','🎯','💪','🤝','😅','🙌','✅','❌','💸','🍀','😎','🤞','🫡','😱') then raise exception 'emoji'; end if;
  select * into x from public.messages_prives where id = p_id;
  if not found or (x.de_id <> m.id and x.a_id <> m.id) then raise exception 'introuvable'; end if;
  select emoji into actuel from public.mp_reactions where message_id = p_id and joueur_id = m.id;
  if actuel = p_emoji then
    delete from public.mp_reactions where message_id = p_id and joueur_id = m.id;
  else
    insert into public.mp_reactions (message_id, joueur_id, emoji) values (p_id, m.id, p_emoji)
      on conflict (message_id, joueur_id) do update set emoji = excluded.emoji, cree_le = now();
  end if;
  select pseudo into autre from public.joueurs where id = case when x.de_id = m.id then x.a_id else x.de_id end;
  return public.mp_extras(p_token, autre, array[p_id]);
end $$;

-- Supprimer son propre message (texte ou photo)
create or replace function public.mp_supprimer(p_token uuid, p_id bigint)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; x public.messages_prives;
begin
  m := public.ami_moi(p_token);
  select * into x from public.messages_prives where id = p_id;
  if not found or x.de_id <> m.id then raise exception 'interdit'; end if;
  update public.messages_prives set texte = '🚫 Message supprimé', photo = null where id = p_id;
  delete from public.mp_reactions where message_id = p_id;
  return json_build_object('ok', true, 'texte', '🚫 Message supprimé');
end $$;

-- Envoi : identique, mais la notification n'affiche pas le code de citation « [re:123] »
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
  perform public.ami_notif(o.id, '💬 ' || m.pseudo, regexp_replace(p_texte, '^\[re:\d+\]\s*', ''), '?amis=' || m.pseudo);
  return json_build_object('id', r.id, 'moi', true, 'texte', r.texte, 'cree_le', r.cree_le, 'photo', null);
end $$;

grant execute on function public.mp_extras(uuid, text, bigint[]), public.mp_reagir(uuid, bigint, text), public.mp_supprimer(uuid, bigint),
  public.mp_envoyer(uuid, text, text) to anon, authenticated;
select 'ok' as resultat;
