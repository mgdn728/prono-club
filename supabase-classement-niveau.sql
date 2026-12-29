-- PronoClub — niveau, XP et réussite dans le classement de la semaine (29/12/2026)
-- La fonction garde les mêmes colonnes, le même ordre et les mêmes droits : les anciennes versions de l'appli
-- continuent de marcher. Deux clés s'ajoutent dans « deco » : « xp » (le niveau se calcule à partir d'elle, comme
-- dans l'appli) et « perdus » (paris perdus ; réussite = gagnes / (gagnes + perdus)). Lecture seule : aucune donnée modifiée.
-- Migration appliquée : classement_niveau_xp_reussite.
create or replace function public.classement(p_semaine boolean default false)
returns table (pseudo text, diamants integer, gagnes integer, hebdo integer, deco jsonb)
language sql security definer set search_path = public as $$
  select pseudo, diamants, gagnes, hebdo,
         deco || jsonb_strip_nulls(jsonb_build_object(
           'xp', case when jsonb_typeof(xp) = 'number' then least(1000000000, greatest(0, floor((xp #>> '{}')::numeric))) end,
           'perdus', case when jsonb_typeof(perdus) = 'number' then least(1000000000, greatest(0, floor((perdus #>> '{}')::numeric))) end))
  from (
    (select j.pseudo, j.diamants, j.gagnes,
            case when j.semaine = public.semaine_actuelle() then j.hebdo else 0 end as hebdo,
            public.deco_classement(j) as deco, j.etat->'xp' as xp, j.etat->'stats'->'lost' as perdus, 0 as a,
            case when p_semaine then j.hebdo else j.diamants end as sc, j.cree_le
       from public.joueurs j
      where not coalesce(j.admin, false)
        and (not p_semaine or (j.semaine = public.semaine_actuelle() and j.hebdo > 0))
      order by case when p_semaine then j.hebdo else j.diamants end desc, j.gagnes desc, j.cree_le asc
      limit 50)
    union all
    (select j.pseudo, j.diamants, j.gagnes,
            case when j.semaine = public.semaine_actuelle() then j.hebdo else 0 end,
            public.deco_classement(j), j.etat->'xp', j.etat->'stats'->'lost', 1, 0, j.cree_le
       from public.joueurs j
      where coalesce(j.admin, false)
        and (not p_semaine or (j.semaine = public.semaine_actuelle() and j.hebdo > 0)))
  ) t
  order by a, sc desc, gagnes desc, cree_le asc;
$$;
-- Revenir en arrière : relancer la partie 1) de supabase-admin-classement.sql (l'appli réaffiche alors « N paris gagnés »).
