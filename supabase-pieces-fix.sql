-- PronoClub : correctif « envoyer des pièces » pour les très gros soldes (plus de 2,1 milliards)
-- Avant : le solde était lu comme un petit nombre entier, ce qui plantait au-delà de 2 147 483 647 pièces.
-- À lancer UNE fois dans Supabase > SQL Editor.

create or replace function public.pieces_envoyer(p_token uuid, p_pseudo text, p_montant integer)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; o public.joueurs; auj text; solde bigint; deja bigint; plafond constant bigint := 2000000000;
begin
  m := public.ami_moi(p_token); o := public.ami_autre(p_pseudo);
  if m.id = o.id then raise exception 'soi_meme'; end if;
  if not exists (select 1 from public.amis where statut = 'ok'
      and least(demandeur_id, receveur_id) = least(m.id, o.id)
      and greatest(demandeur_id, receveur_id) = greatest(m.id, o.id)) then
    raise exception 'pas_amis';
  end if;
  if p_montant is null or p_montant < 10 then raise exception 'montant_min'; end if;

  select * into m from public.joueurs where id = m.id for update;
  auj := to_char((now() at time zone 'Europe/Paris')::date, 'YYYY-MM-DD');
  if coalesce(m.etat->>'day', '') <> auj then raise exception 'resync'; end if;
  solde := coalesce((m.etat->>'coins')::numeric, 0)::bigint;
  if p_montant > solde then raise exception 'pas_assez'; end if;

  select coalesce(sum(montant), 0) into deja from public.cadeaux_pieces
   where de_id = m.id and (cree_le at time zone 'Europe/Paris')::date = (now() at time zone 'Europe/Paris')::date;
  if deja + p_montant > plafond then raise exception 'plafond'; end if;

  update public.joueurs
     set etat = jsonb_set(jsonb_set(m.etat, '{coins}', to_jsonb(solde - p_montant)), '{updated}',
                          to_jsonb((extract(epoch from now()) * 1000)::bigint)),
         maj_le = now()
   where id = m.id;
  insert into public.cadeaux_pieces (de_id, a_id, montant) values (m.id, o.id, p_montant);
  perform public.ami_notif(o.id, '🪙 ' || m.pseudo || ' vous envoie ' || p_montant || ' pièces',
                           'Ouvrez PronoClub pour les recevoir.', '?amis');
  return json_build_object('pieces', solde - p_montant, 'reste', plafond - deja - p_montant);
end $$;


create or replace function public.pieces_recevoir(p_token uuid)
returns json language plpgsql security definer set search_path = public as $$
declare m public.joueurs; r json;
begin
  m := public.ami_moi(p_token);
  with c as (
    update public.cadeaux_pieces set recu = true where a_id = m.id and not recu returning de_id, montant
  )
  select json_agg(json_build_object('de', j.pseudo, 'montant', t.total)) into r
    from (select de_id, sum(montant)::bigint as total from c group by de_id) t
    join public.joueurs j on j.id = t.de_id;
  return coalesce(r, '[]'::json);
end $$;

select 'ok' as resultat;
