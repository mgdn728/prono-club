-- Indice de réputation PronoClub (à lancer une fois dans Supabase > SQL Editor)
-- Calculé automatiquement à partir des paris : réussite, nombre de pronos, difficulté, régularité, forme sur 30 jours.

create or replace function public.rep_calc(e jsonb) returns jsonb
language plpgsql stable set search_path = public as $$
declare
  w int := coalesce((e->'stats'->>'won')::int, 0);
  l int := coalesce((e->'stats'->>'lost')::int, 0);
  n int := w + l;
  now_ms numeric := extract(epoch from now()) * 1000;
  ns int; nw int; sum_wo numeric; avg_wo numeric;
  n30 int; w30 int;
  wk_n int; wk_sd numeric;
  t numeric; d numeric; v numeric; r numeric; f numeric; sc numeric; niv int;
  tx numeric;
begin
  -- paris terminés gardés dans l'historique (300 derniers)
  select count(*), count(*) filter (where b->>'status' = 'won'),
         coalesce(sum((b->>'odds')::numeric) filter (where b->>'status' = 'won'), 0),
         count(*) filter (where coalesce((b->>'placedAt')::numeric, 0) >= now_ms - 30*86400000::numeric),
         count(*) filter (where b->>'status' = 'won' and coalesce((b->>'placedAt')::numeric, 0) >= now_ms - 30*86400000::numeric)
    into ns, nw, sum_wo, n30, w30
    from jsonb_array_elements(coalesce(e->'bets', '[]'::jsonb)) b
   where b->>'status' in ('won', 'lost') and jsonb_typeof(b->'odds') = 'number';

  -- régularité : taux de réussite semaine par semaine (12 dernières semaines, au moins 3 paris)
  select count(*), coalesce(stddev_pop(rate), 0) into wk_n, wk_sd from (
    select avg(case when b->>'status' = 'won' then 1.0 else 0.0 end) as rate
      from jsonb_array_elements(coalesce(e->'bets', '[]'::jsonb)) b
     where b->>'status' in ('won', 'lost') and (b->>'placedAt') is not null
       and (b->>'placedAt')::numeric >= now_ms - 84*86400000::numeric
     group by floor((b->>'placedAt')::numeric / (7*86400000::numeric))
    having count(*) >= 3) s;

  tx := case when n > 0 then w::numeric / n else 0 end;
  -- 1) réussite (lissée pour ne pas favoriser 2 paris sur 2)
  t := greatest(0, least(1, ((w + 4.5) / (n + 10) - 0.30) / 0.45)) * 100;
  -- 2) difficulté : cote moyenne des pronos réussis
  avg_wo := case when nw > 0 then sum_wo / nw else 1 end;
  d := greatest(0, least(1, (avg_wo - 1.2) / 1.8)) * 100 * least(1, nw / 10.0);
  -- 3) nombre de pronostics
  v := least(1, ln(1 + n) / ln(1001)) * 100;
  -- 4) régularité
  r := case when wk_n >= 2 then greatest(0, least(1, 1 - wk_sd / 0.25)) * 70 + least(wk_n, 8) / 8.0 * 30
            else 15 * wk_n end;
  -- 5) performance sur 30 jours
  f := greatest(0, least(1, ((w30 + 4.5) / (n30 + 10) - 0.30) / 0.45)) * 60 * least(1, n30 / 10.0) + least(1, n30 / 40.0) * 40;

  sc := 0.30 * t + 0.20 * d + 0.15 * v + 0.15 * r + 0.20 * f;
  if n < 10 then sc := sc * (0.5 + 0.05 * n); end if;
  if n = 0 then sc := 0; end if;
  sc := round(greatest(0, least(100, sc)));
  niv := least(99, 1 + floor(sqrt(n)) + floor(sc / 8));

  return jsonb_build_object(
    'score', sc, 'niveau', niv,
    'taux', round(tx * 100, 1), 'nb', n,
    'division', case when sc >= 75 then 'Diamant' when sc >= 50 then 'Platine' when sc >= 35 then 'Or' when sc >= 20 then 'Argent' else 'Bronze' end,
    'titre', case when n = 0 then 'Nouveau pronostiqueur' when sc >= 80 then 'Pronostiqueur Élite' when sc >= 65 then 'Pronostiqueur expert'
                  when sc >= 50 then 'Pronostiqueur confirmé' when sc >= 35 then 'Pronostiqueur' when sc >= 20 then 'Pronostiqueur amateur' else 'Débutant' end,
    'c', jsonb_build_object('reussite', round(t), 'difficulte', round(d), 'volume', round(v), 'regularite', round(r), 'forme', round(f)),
    'cote_moy', round(avg_wo, 2), 'n30', n30, 'taux30', case when n30 > 0 then round(w30 * 100.0 / n30, 1) else null end
  );
end $$;

-- réputation d'un joueur (profil)
create or replace function public.reputation_de(p_pseudo text) returns jsonb
language sql stable security definer set search_path = public as $$
  select public.rep_calc(coalesce(j.etat, '{}'::jsonb)) || jsonb_build_object('admin', coalesce(j.admin, false))
    from public.joueurs j where lower(j.pseudo) = lower(trim(p_pseudo));
$$;

-- classement par réputation (l'admin est toujours en dernier)
create or replace function public.classement_reputation()
returns table (pseudo text, rep jsonb, gagnes integer, diamants integer, deco jsonb)
language sql stable security definer set search_path = public as $$
  with r as (
    select j.pseudo, public.rep_calc(coalesce(j.etat, '{}'::jsonb)) as rep, j.gagnes, j.diamants,
           public.deco_classement(j) as deco, coalesce(j.admin, false) as adm, j.cree_le
      from public.joueurs j
     where coalesce((j.etat->'stats'->>'won')::int, 0) + coalesce((j.etat->'stats'->>'lost')::int, 0) > 0
  )
  select pseudo, rep, gagnes, diamants, deco from (
    (select *, 0 as a from r where not adm order by (rep->>'score')::numeric desc, (rep->>'nb')::int desc, cree_le asc limit 50)
    union all
    (select *, 1 as a from r where adm)
  ) t
  order by a, (rep->>'score')::numeric desc, (rep->>'nb')::int desc, cree_le asc;
$$;

grant execute on function public.reputation_de(text), public.classement_reputation() to anon, authenticated;

select pseudo, rep->>'score' as reputation, rep->>'titre' as titre from public.classement_reputation() limit 5;
