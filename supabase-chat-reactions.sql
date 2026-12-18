-- PronoClub : réactions sur les messages du chat (👍 😂 🔥 ❤️ 😮 😢)
-- À lancer UNE fois dans Supabase > SQL Editor.
create table if not exists public.chat_reactions (
  message_id bigint not null references public.messages(id) on delete cascade,
  joueur_id bigint not null references public.joueurs(id) on delete cascade,
  emoji text not null,
  cree_le timestamptz not null default now(),
  primary key (message_id, joueur_id)
);
create index if not exists chat_reactions_msg_idx on public.chat_reactions (message_id);
alter table public.chat_reactions enable row level security;
revoke all on public.chat_reactions from anon, authenticated;

-- Ajoute, change ou retire (même emoji = retirer) sa réaction
create or replace function public.chat_reagir(p_token uuid, p_msg bigint, p_emoji text)
returns json language plpgsql security definer set search_path = public as $$
declare j public.joueurs; actuel text;
begin
  select * into j from public.joueurs where token = p_token;
  if not found then raise exception 'session'; end if;
  if p_emoji not in ('👍','😂','🔥','❤️','😮','😢') then raise exception 'emoji'; end if;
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

-- Réactions d'une liste de messages : [{m, e, n, moi}]
create or replace function public.chat_reactions_lire(p_token uuid, p_ids bigint[])
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(x), '[]'::json) from (
    select r.message_id as m, r.emoji as e, count(*)::int as n,
           bool_or(r.joueur_id = (select id from public.joueurs where token = p_token)) as moi
      from public.chat_reactions r
     where r.message_id = any(coalesce(p_ids[1:80], '{}'::bigint[]))
     group by r.message_id, r.emoji
     order by r.message_id, count(*) desc) x;
$$;
grant execute on function public.chat_reagir(uuid, bigint, text), public.chat_reactions_lire(uuid, bigint[]) to anon, authenticated;
select 'ok' as resultat;
