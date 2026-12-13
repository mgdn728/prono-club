-- E-mails automatiques (bienvenue, récap de la semaine, relance) — à lancer une fois dans Supabase > SQL Editor
alter table public.joueurs add column if not exists mail_cle uuid not null default gen_random_uuid();
alter table public.joueurs add column if not exists mail_bienvenue_le timestamptz;
alter table public.joueurs add column if not exists mail_recap_le date;
alter table public.joueurs add column if not exists mail_relance_le timestamptz;
-- les comptes déjà existants ne reçoivent pas l'e-mail de bienvenue
update public.joueurs set mail_bienvenue_le = now() where mail_bienvenue_le is null and cree_le < now() - interval '1 day';

-- liste des e-mails à envoyer (appelée seulement par la fonction « mails »)
create or replace function public.mails_a_envoyer(p_type text, p_max int default 100)
returns table (id bigint, pseudo text, email text, cle uuid, premium boolean)
language sql stable security definer set search_path = public as $$
  select j.id, j.pseudo, j.email, j.mail_cle, coalesce(j.premium_jusqua > now(), false)
    from public.joueurs j
   where j.email is not null and (
     (p_type = 'bienvenue' and j.mail_bienvenue_le is null and j.cree_le > now() - interval '3 days')
     or (p_type = 'recap' and j.mail_ok and (j.mail_recap_le is null or j.mail_recap_le < (now() at time zone 'Europe/Paris')::date))
     or (p_type = 'relance' and j.mail_ok and j.maj_le < now() - interval '4 days' and j.maj_le > now() - interval '60 days'
         and (j.mail_relance_le is null or j.mail_relance_le < j.maj_le)
         and (j.mail_recap_le is null or j.mail_recap_le < (now() at time zone 'Europe/Paris')::date)))
   order by j.id limit p_max
$$;

create or replace function public.mails_marquer(p_type text, p_ids bigint[])
returns void language sql security definer set search_path = public as $$
  update public.joueurs set
    mail_bienvenue_le = case when p_type = 'bienvenue' then now() else mail_bienvenue_le end,
    mail_recap_le = case when p_type = 'recap' then (now() at time zone 'Europe/Paris')::date else mail_recap_le end,
    mail_relance_le = case when p_type = 'relance' then now() else mail_relance_le end
  where id = any(p_ids)
$$;

revoke all on function public.mails_a_envoyer(text, int) from public, anon, authenticated;
revoke all on function public.mails_marquer(text, bigint[]) from public, anon, authenticated;
grant execute on function public.mails_a_envoyer(text, int) to service_role;
grant execute on function public.mails_marquer(text, bigint[]) to service_role;

-- désabonnement (lien dans chaque e-mail)
create or replace function public.mail_desabo(p_cle uuid)
returns json language plpgsql security definer set search_path = public as $$
begin
  update public.joueurs set mail_ok = false, mail_ok_le = null where mail_cle = p_cle;
  return json_build_object('ok', found);
end $$;
grant execute on function public.mail_desabo(uuid) to anon, authenticated;

select 'ok' as resultat;
