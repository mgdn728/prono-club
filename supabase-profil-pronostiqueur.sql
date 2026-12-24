-- PronoClub — profil de pronostiqueur (24 décembre 2026)
-- Appliqué sur Supabase (migration « profil_pronostiqueur »). Fichier gardé comme documentation.
-- La fonction publique profil(pseudo) renvoie en plus « pro » : bilan des paris gagnés/perdus du joueur
-- (nombre, gagnés, gagnés prévus par les cotes, cote moyenne) et le détail par sport (les combinés de
-- plusieurs matchs sont regroupés à part). Tout vient de ses paris réels ; aucun pari en cours n'est montré en détail.
create or replace function public.profil(p_pseudo text)
returns json language plpgsql security definer set search_path to 'public' as $function$
declare j public.joueurs; e jsonb; auj date; der date; n int; v_pro json;
begin
  select * into j from public.joueurs where lower(pseudo) = lower(trim(p_pseudo));
  if not found then return null; end if;
  e := coalesce(j.etat, '{}'::jsonb);
  auj := (now() at time zone 'Europe/Paris')::date;
  der := nullif(e->'streak'->>'last', '')::date;
  n := coalesce((e->'streak'->>'n')::int, 0);
  if der is null or der < auj - 1 then n := 0; end if;  -- série cassée si pas venu hier ni aujourd'hui
  with b as (
    select x->>'status' as st,
           case when jsonb_typeof(x->'odds') = 'number' and (x->>'odds')::numeric > 1 then (x->>'odds')::numeric end as o,
           case when jsonb_typeof(x->'sels') = 'array' and jsonb_array_length(x->'sels') = 1 then coalesce(x->'sels'->0->>'sp', 'foot') else 'combi' end as sp
      from jsonb_array_elements(case when jsonb_typeof(e->'bets') = 'array' then e->'bets' else '[]'::jsonb end) x
     where x->>'status' in ('won', 'lost')
  ), s as (
    select sp, count(*) as nb, count(*) filter (where st = 'won') as ga, round(coalesce(sum(1 / o), 0), 2) as pe from b group by sp
  )
  select json_build_object(
           'n', (select count(*) from b), 'w', (select count(*) from b where st = 'won'),
           'e', (select round(coalesce(sum(1 / o), 0), 2) from b), 'cote', (select round(avg(o), 2) from b),
           'sports', (select coalesce(json_agg(json_build_object('sp', sp, 'n', nb, 'w', ga, 'e', pe) order by nb desc), '[]'::json) from s))
    into v_pro;
  return json_build_object(
    'pseudo', j.pseudo,
    'depuis', j.cree_le,
    'diamants', j.diamants,
    'hebdo', case when e->'week'->>'id' = to_char(now() at time zone 'Europe/Paris', 'IYYY-"W"IW')
                  then coalesce((e->'week'->>'earned')::numeric, 0) else 0 end,
    'gagnes', coalesce((e->'stats'->>'won')::int, 0),
    'perdus', coalesce((e->'stats'->>'lost')::int, 0),
    'en_cours', (select count(*) from jsonb_array_elements(coalesce(e->'bets', '[]'::jsonb)) b where b->>'status' = 'pending'),
    'total', coalesce((e->'stats'->>'won')::int, 0) + coalesce((e->'stats'->>'lost')::int, 0)
             + (select count(*) from jsonb_array_elements(coalesce(e->'bets', '[]'::jsonb)) b where b->>'status' in ('pending', 'void')),
    'meilleure_cote', nullif((e->'stats'->>'best')::numeric, 0),
    'serie', n,
    'gains', coalesce((e->'stats'->>'earned')::numeric, 0),
    'forme', (select coalesce(json_agg(x.st), '[]'::json) from (
                select b->>'status' as st
                  from jsonb_array_elements(coalesce(e->'bets', '[]'::jsonb)) with ordinality as t(b, i)
                 where b->>'status' in ('won', 'lost', 'void') order by i desc limit 10) x),
    'derniers', (select coalesce(json_agg(x.j), '[]'::json) from (
                select json_build_object(
                         'type', b->>'type', 'status', b->>'status', 'odds', b->'odds', 'stake', b->'stake', 'payout', b->'payout',
                         'pick', case when jsonb_array_length(coalesce(b->'sels', '[]'::jsonb)) = 1 then b->'sels'->0->>'pick' end,
                         'ko', case when jsonb_array_length(coalesce(b->'sels', '[]'::jsonb)) = 1 then b->'sels'->0->>'ko' end,
                         'match', case when jsonb_array_length(coalesce(b->'sels', '[]'::jsonb)) = 1
                                       then b->'sels'->0->>'match' else b->>'type' end) as j
                  from jsonb_array_elements(coalesce(e->'bets', '[]'::jsonb)) with ordinality as t(b, i)
                 where b->>'status' in ('pending', 'won', 'lost', 'void') order by i desc limit 8) x),
    'deco', json_build_object('t', e->>'title', 'c', e->>'nameFx', 'f', e->>'frame'),
    'pro', v_pro
  );
end $function$;
