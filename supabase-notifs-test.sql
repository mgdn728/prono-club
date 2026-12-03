-- Notifications : vrai test depuis le serveur + suivi des envois (à lancer une fois dans Supabase > SQL Editor)
alter table public.notifs add column if not exists resultat text;

create or replace function public.notif_test(p_token uuid) returns json
language plpgsql security definer set search_path = public as $$
declare j public.joueurs; n int;
begin
  select * into j from public.joueurs where token = p_token;
  if not found then raise exception 'session'; end if;
  select count(*) into n from public.abonnements where joueur_id = j.id;
  if n = 0 then return json_build_object('ok', false, 'raison', 'pas_abonne'); end if;
  if exists (select 1 from public.notifs where joueur_id = j.id and type = 'test' and cree_le > now() - interval '30 seconds') then
    return json_build_object('ok', false, 'raison', 'trop_vite');
  end if;
  insert into public.notifs (joueur_id, type, titre, texte, url)
  values (j.id, 'test', '⚽ PronoClub', 'Test réussi : les notifications du serveur arrivent bien sur ce téléphone !', '?');
  return json_build_object('ok', true, 'appareils', n);
end $$;
grant execute on function public.notif_test(uuid) to anon, authenticated;

-- Diagnostic : ce que le serveur a préparé et envoyé ces 3 derniers jours
select type, count(*) as preparees, count(envoye_le) as traitees,
       (select count(*) from public.abonnements) as telephones_abonnes
  from public.notifs where cree_le > now() - interval '3 days' group by type order by 2 desc;
