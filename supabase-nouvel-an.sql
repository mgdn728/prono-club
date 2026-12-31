-- PronoClub — Bonus du Nouvel An : toutes les cotes ×356, le 01/01/2027 de 00h00 à 00h05 (heure de Paris).
-- Appli : js/01-base.js (nxMul, nxPose), bonus.js. Hors de ces 5 minutes, rien ne change.
-- Le bonus n'est payé dans les classements que si le SERVEUR a vu le pari (sv) entre 00h00 et 00h30 et que l'heure du pari est
-- dans les 5 minutes : 25 minutes de marge pour une sauvegarde en retard ou un visiteur qui crée son compte juste après.
-- Les fonctions existantes sont modifiées par remplacement ; si un passage attendu manque, tout est annulé.

create or replace function public.nx_mult() returns numeric language sql stable set search_path to 'public' as $$
  select case when now() >= timestamptz '2027-01-01 00:00:00+01' and now() < timestamptz '2027-01-01 00:05:00+01' then 356 else 1 end::numeric $$;

-- Pari « bonus » valable ? (nx = 356, une seule cote multipliée et égale à la cote normale × 356, bonnes heures)
create or replace function public.nx_valide(b jsonb) returns boolean language sql immutable set search_path to 'public' as $$
  select coalesce(b->>'nx' = '356' and jsonb_typeof(b->'sv') = 'number' and jsonb_typeof(b->'placedAt') = 'number'
     and (b->>'sv')::numeric between 1798758000000 and 1798758000000 + 1800000
     and (b->>'placedAt')::numeric between 1798758000000 - 2000 and 1798758000000 + 302000
     and (select count(*) = 1 and bool_and(jsonb_typeof(s->'nb') = 'number' and jsonb_typeof(s->'odds') = 'number'
                 and abs((s->>'odds')::numeric - (s->>'nb')::numeric * 356) <= 0.02)
            from jsonb_array_elements(case when jsonb_typeof(b->'sels') = 'array' then b->'sels' else '[]' end) s where s ? 'nb'), false) $$;

revoke all on function public.nx_mult(), public.nx_valide(jsonb) from public, anon, authenticated;

create or replace function pg_temp.remplace(fn text, paires text[]) returns void language plpgsql as $$
declare d text; i int; n int;
begin
  select replace(pg_get_functiondef(p.oid), chr(13), '') into strict d from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = fn;
  for i in 1 .. array_length(paires, 1) loop
    n := (length(d) - length(replace(d, paires[i][1], ''))) / length(paires[i][1]);
    if n <> 1 then raise exception 'passage trouvé % fois dans % : %', n, fn, paires[i][1]; end if;
    d := replace(d, paires[i][1], paires[i][2]);
  end loop;
  execute d;
end $$;

do $do$ begin
  -- contrôle des gains : on vérifie la cote normale (nb), puis on autorise ×356 une seule fois et seulement si le pari est gagné
  perform pg_temp.remplace('gains_justifies', array[
    [$a$'true' then continue; end if;$a$,
     $a$'true' then if s ? 'nb' and b->>'status' = 'won' and public.nx_valide(b) then v_bon := 356; end if; continue; end if;$a$],
    [$a$      if o is null or o < 1 or o > 1000 then$a$,
     $a$      if s ? 'nb' then
        if not public.nx_valide(b) then v_ok := false; v_why := 'bonus'; exit; end if;
        o := (s->>'nb')::numeric; v_bon := case when b->>'status' = 'won' then 356 else 1 end;
      end if;
      if o is null or o < 1 or o > 1000 then$a$],
    [$a$v_max numeric; v_new boolean;$a$, $a$v_max numeric; v_new boolean; v_bon numeric := 1;$a$],
    [$a$v_ok := true; v_why := null; v_prod := 1;$a$, $a$v_ok := true; v_why := null; v_prod := 1; v_bon := 1;$a$],
    [$a$20000) * v_prod * 1.25$a$, $a$20000) * v_prod * v_bon * 1.25$a$]]);
  -- sans plafond, un gain énorme dépasserait la taille de la colonne et bloquerait la sauvegarde du joueur
  perform pg_temp.remplace('score_mois', array[
    [$a$new.mensuel := coalesce((new.etat->'month'->>'earned')::numeric, 0)::int;$a$,
     $a$new.mensuel := least(greatest(coalesce((new.etat->'month'->>'earned')::numeric, 0), 0), 2000000000)::int;$a$]]);
  -- réputation et statistiques du profil : la difficulté se mesure sur la cote normale
  perform pg_temp.remplace('rep_calc', array[
    [$a$coalesce(sum((b->>'odds')::numeric) filter$a$, $a$coalesce(sum((b->>'odds')::numeric / case when b->>'nx' = '356' then 356 else 1 end) filter$a$]]);
  perform pg_temp.remplace('profil', array[
    [$a$then (x->>'odds')::numeric end as o,$a$, $a$then greatest((x->>'odds')::numeric / case when x->>'nx' = '356' then 356 else 1 end, 1.01) end as o,$a$]]);
  -- pronos spéciaux (champions) : la cote est fixée par le serveur au moment du pari
  perform pg_temp.remplace('speciaux_liste', array[
    [$a$'options', s.options,$a$,
     $a$'options', case when public.nx_mult() = 1 then s.options else (select jsonb_agg(x || jsonb_build_object('cote', (x->>'cote')::numeric * public.nx_mult()) order by k)
                                    from jsonb_array_elements(s.options) with ordinality t(x, k)) end,$a$]]);
  perform pg_temp.remplace('speciaux_parier', array[
    [$a$p_option, p_mise, (o->>'cote')::numeric)$a$, $a$p_option, p_mise, (o->>'cote')::numeric * public.nx_mult())$a$],
    [$a$'cote', (o->>'cote')::numeric)$a$, $a$'cote', (o->>'cote')::numeric * public.nx_mult())$a$]]);
  perform pg_temp.remplace('speciaux_regler', array[
    [$a$floor(mise * cote)::int$a$, $a$least(floor(mise * cote), 1000000000)::int$a$],
    [$a$set bonus = x.bonus + t.g$a$, $a$set bonus = least(x.bonus::numeric + t.g, 2000000000)::int$a$]]);
end $do$;
