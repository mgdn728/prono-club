-- PronoClub : recherche de joueurs par pseudo (mentions @ dans le chat + recherche d'amis)
-- À lancer UNE fois dans Supabase > SQL Editor.
create or replace function public.joueurs_chercher(p_token uuid, p_q text)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; q text; r json;
begin
  m := public.ami_moi(p_token);
  q := replace(replace(replace(trim(coalesce(p_q, '')), '\', ''), '%', ''), '_', '\_');
  if length(q) < 1 then return '[]'::json; end if;
  select json_agg(x) into r from (
    select j.pseudo,
           case when a.statut = 'ok' then 'amis'
                when a.demandeur_id = m.id then 'envoyee'
                when a.receveur_id = m.id then 'recue'
                else 'aucun' end as ami
      from public.joueurs j
      left join public.amis a on least(a.demandeur_id, a.receveur_id) = least(j.id, m.id) and greatest(a.demandeur_id, a.receveur_id) = greatest(j.id, m.id)
     where j.id <> m.id and j.pseudo ilike q || '%' and not public.est_bloque(j.id, m.id)
     order by (lower(j.pseudo) = lower(trim(p_q))) desc, j.maj_le desc nulls last
     limit 8) x;
  return coalesce(r, '[]'::json);
end $$;
revoke all on function public.joueurs_chercher(uuid, text) from public;
grant execute on function public.joueurs_chercher(uuid, text) to anon, authenticated;
select 'ok' as resultat;
