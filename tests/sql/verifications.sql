-- PronoClub — vérifications de la base (lecture seule : ne modifie rien)
-- À lancer dans Supabase > SQL Editor > New query > Run. Chaque ligne doit avoir ok = true.

with c as (select (extract(epoch from '2026-12-22T18:45:00Z'::timestamptz) * 1000)::bigint t),
m as (select t, jsonb_build_object('matchId', '2026-12-22_f401885363', 'mk', '1x2') base from c),
paris as (select t, jsonb_build_array(
  jsonb_build_object('id','A','status','won','stake',1000,'payout',1430,'placedAt',t-3600000,'sels',jsonb_build_array(base||'{"opt":"1","odds":1.43}')),
  jsonb_build_object('id','B','status','won','stake',1000,'payout',6500,'placedAt',t-3600000,'sels',jsonb_build_array(base||'{"opt":"2","odds":6.5}')),
  jsonb_build_object('id','C','status','won','stake',1000,'payout',3000,'placedAt',t-3600000,'sels',jsonb_build_array(base||'{"opt":"1","odds":3.0}')),
  jsonb_build_object('id','D','status','won','stake',100,'payout',100000,'placedAt',t,'sels','[{"matchId":"L:foot-1","mk":"1x2","opt":"1","odds":2}]'::jsonb),
  jsonb_build_object('id','E','status','won','stake',1000,'payout',1430,'placedAt',t-3600000,'sels',jsonb_build_array(base||'{"opt":"1","odds":1.43}')),
  jsonb_build_object('id','F','status','won','stake',1000,'payout',1430,'placedAt',t+3600000,'sels',jsonb_build_array(base||'{"opt":"1","odds":1.43}')),
  jsonb_build_object('id','G','status','won','pay','c','stake',1000,'payout',999999,'placedAt',t,'sels','[{"matchId":"L:x","odds":999}]'::jsonb),
  jsonb_build_object('id','H','status','won','stake',20000,'payout',50000,'boost',1.25,'placedAt',t,'sels','[{"matchId":"L:foot-2","mk":"1x2","opt":"1","odds":2}]'::jsonb),
  jsonb_build_object('id','I','status','cash','stake',1000,'payout',2000,'placedAt',t,'sels','[{"matchId":"L:foot-3","mk":"1x2","opt":"1","odds":3}]'::jsonb),
  jsonb_build_object('id','J','status','won','stake',1000,'payout',1430,'placedAt',t-3600000,'sv',t+3600000,'sels',jsonb_build_array(base||'{"opt":"1","odds":1.43}'))
) nb from m),
g as (select (public.gains_justifies(
         jsonb_build_object('bets', (select jsonb_agg(jsonb_build_object('id', i, 'status', 'pending')) from unnest(array['A','B','C','D','F','G','H','I','J']) i)),
         jsonb_build_object('bets', nb))).* from paris),
refus as (select r->>'id' id, r->>'raison' raison from g, jsonb_array_elements(g.refus) r)
select 'gains acceptés = vrai gain + boost + encaissement' as verification, (select accepte::text from g) as obtenu, '53430' as attendu, (select accepte from g) = 53430 as ok
union all select 'mauvais résultat refusé', (select raison from refus where id='B'), 'resultat', (select raison from refus where id='B') = 'resultat'
union all select 'cote gonflée refusée', (select raison from refus where id='C'), 'cote_serveur', (select raison from refus where id='C') = 'cote_serveur'
union all select 'gain gonflé refusé', (select raison from refus where id='D'), 'gain', (select raison from refus where id='D') = 'gain'
union all select 'pari jamais vu refusé', (select raison from refus where id='E'), 'jamais_vu', (select raison from refus where id='E') = 'jamais_vu'
union all select 'pari après le coup d''envoi refusé', (select raison from refus where id='F'), 'apres_coup_envoi', (select raison from refus where id='F') = 'apres_coup_envoi'
union all select 'pari vu par le serveur après le coup d''envoi refusé', (select raison from refus where id='J'), 'vu_apres_coup_envoi', (select raison from refus where id='J') = 'vu_apres_coup_envoi'
union all select 'pari en pièces ignoré', coalesce((select raison from refus where id='G'), 'ignoré'), 'ignoré', not exists (select 1 from refus where id='G')
union all select 'fonctions internes fermées au public', coalesce((select string_agg(p, ', ') from unnest(array['surv_regler()','surv_rappel()','gains_justifies(jsonb,jsonb)','trg_actif_jour()','ip_empreinte()','ip_noter(bigint)','meme_ip(bigint,bigint)','jeton_refuse(uuid)','parrainage_suspendre(bigint,bigint,text)','ip_partagee(text)']) p where has_function_privilege('anon', ('public.' || p)::regprocedure, 'execute')), 'aucune'), 'aucune',
  not exists (select 1 from unnest(array['surv_regler()','surv_rappel()','gains_justifies(jsonb,jsonb)','trg_actif_jour()','ip_empreinte()','ip_noter(bigint)','meme_ip(bigint,bigint)','jeton_refuse(uuid)','parrainage_suspendre(bigint,bigint,text)','ip_partagee(text)']) p where has_function_privilege('anon', ('public.' || p)::regprocedure, 'execute'))
union all select 'appli : sauver et connexion ouvertes', has_function_privilege('anon', 'public.sauver(uuid,jsonb)'::regprocedure, 'execute')::text || ' / ' || has_function_privilege('anon', 'public.connexion2(text,text)'::regprocedure, 'execute')::text, 'true / true',
  has_function_privilege('anon', 'public.sauver(uuid,jsonb)'::regprocedure, 'execute') and has_function_privilege('anon', 'public.connexion2(text,text)'::regprocedure, 'execute')
union all select 'tables de contrôle sans accès public', coalesce((select string_agg(t, ', ') from unnest(array['tentatives_connexion','controle_gains','sauvegarde_eco_20261224','actifs_jour_corrige_20261224','connexions_ip','fraudes_parrainage','jetons_bannis']) t where has_table_privilege('anon', 'public.' || t, 'select')), 'aucune'), 'aucune',
  not exists (select 1 from unnest(array['tentatives_connexion','controle_gains','sauvegarde_eco_20261224','actifs_jour_corrige_20261224','connexions_ip','fraudes_parrainage','jetons_bannis']) t where has_table_privilege('anon', 'public.' || t, 'select'))
union all select 'IP jamais enregistrée en clair (empreintes de 64 caractères)', coalesce((select count(*)::text from public.connexions_ip where ip_hash !~ '^[0-9a-f]{64}$'), '0'), '0',
  not exists (select 1 from public.connexions_ip where ip_hash !~ '^[0-9a-f]{64}$')
union all select 'empreintes de plus de 30 jours effacées', (select count(*)::text from public.connexions_ip where vu_le < now() - interval '31 days'), '0',
  not exists (select 1 from public.connexions_ip where vu_le < now() - interval '31 days')
union all select 'aucun compte admin suspendu', (select count(*)::text from public.joueurs where banni_le is not null and (admin or proprio)), '0',
  not exists (select 1 from public.joueurs where banni_le is not null and (admin or proprio))
union all select 'aucune fonction sans search_path fixe', (select count(*)::text from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) x where x like 'search_path=%')), '0',
  not exists (select 1 from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prosecdef and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) x where x like 'search_path=%'));
