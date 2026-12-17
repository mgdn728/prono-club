-- PronoClub : correctif « dons de l'admin non reçus »
-- Le correctif des très gros soldes avait remplacé la réception des cadeaux par une ancienne version :
-- les dons de l'admin (envoyés par « PronoClub ») étaient marqués comme reçus mais jamais ajoutés.
-- Ce fichier remet la bonne version (dons admin + diamants + très gros montants)
-- et renvoie les dons admin d'aujourd'hui qui ont été perdus.
-- À lancer UNE fois dans Supabase > SQL Editor.

create or replace function public.pieces_recevoir(p_token uuid)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; r json;
begin
  m := public.ami_moi(p_token);
  with c as (
    update public.cadeaux_pieces set recu = true where a_id = m.id and not recu returning de_id, montant, type
  )
  select json_agg(json_build_object('de', coalesce(j.pseudo, 'PronoClub'), 'montant', t.total, 'dia', t.type = 'd')) into r
    from (select de_id, type, sum(montant)::bigint as total from c group by de_id, type) t
    left join public.joueurs j on j.id = t.de_id;
  return coalesce(r, '[]'::json);
end $$;
grant execute on function public.pieces_recevoir(uuid) to anon, authenticated;

-- Renvoie les dons de l'admin d'aujourd'hui qui ont été « avalés »
update public.cadeaux_pieces set recu = false
 where de_id is null and recu
   and (cree_le at time zone 'Europe/Paris')::date = (now() at time zone 'Europe/Paris')::date;

select 'ok' as resultat;
