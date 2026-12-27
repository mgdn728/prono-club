-- PronoClub — classement de la semaine entre amis (27/12/2026)
-- Audit de rétention : le groupe d'amis du début avait 30 amitiés entre vrais joueurs, mais aucun classement
-- « moi contre mes amis » (seulement tout le site). Cette fonction alimente l'onglet « 👥 Amis » du classement
-- et la carte « Entre amis cette semaine » de l'accueil.
-- Migration appliquée : classement_amis_semaine (testée sur 3 vrais comptes, en lecture seule).
create or replace function public.classement_amis(p_token uuid)
 returns table(pseudo text, diamants integer, gagnes integer, hebdo integer, deco jsonb)
 language plpgsql
 stable security definer
 set search_path to 'public'
as $function$
#variable_conflict use_column
declare m public.joueurs; s text := public.semaine_actuelle();
begin
  m := public.ami_moi(p_token);
  return query
  select j.pseudo, j.diamants, j.gagnes,
         case when j.semaine = s then j.hebdo else 0 end,
         public.deco_classement(j)
    from public.joueurs j
   where j.id = m.id
      or (j.banni_le is null and j.id in (
           select case when a.demandeur_id = m.id then a.receveur_id else a.demandeur_id end
             from public.amis a
            where a.statut = 'ok' and (a.demandeur_id = m.id or a.receveur_id = m.id)))
   order by coalesce(j.admin, false), case when j.semaine = s then j.hebdo else 0 end desc, j.gagnes desc, j.cree_le asc
   limit 100;
end $function$;
revoke execute on function public.classement_amis(uuid) from public;
grant execute on function public.classement_amis(uuid) to anon, authenticated;
