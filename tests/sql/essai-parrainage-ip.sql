-- PronoClub — essai complet des parrainages sur la même connexion internet, sur des comptes de test.
-- Règle (27/12/2026) : un filleul sur la même connexion que son parrain garde son compte, il perd seulement le bonus.
-- À lancer dans Supabase > SQL Editor > Run. Rien n'est gardé : les comptes de test sont annulés à la fin.
-- Réussite : « Success. No rows returned ». Échec : message « ECHEC : obtenu … / attendu … ».
-- Scénario : parrain sur la connexion A ; filleul 1 s'inscrit depuis A (sans bonus) ; filleul 2 reste sur B (parrainage payé) ;
-- filleul 3 s'inscrit sur C puis joue depuis A (pas de récompense aux 3 paris) ; l'admin accorde ensuite les deux bonus.
do $t$
declare r jsonb := '{}'; x json; s text; tp uuid; t1 uuid; t2 uuid; t3 uuid; tadm uuid; idp bigint; id1 bigint; id2 bigint; id3 bigint;
        suf text := lpad((floor(random()*900000)+100000)::int::text, 6, '0'); bets jsonb; nowms bigint := (extract(epoch from now())*1000)::bigint;
        res text; attendu jsonb := '{"1_ip_parrain":1,"2_f1":{"token":true,"refus":"true","pas_403":true,"banni":false,"parrain":null,"bonus":0},"2_fraude":"inscription","3_connexion_f1":true,"4_f2":{"refus":"false","parrain":true,"bonus":10000},"5_f2_valide":true,"5_filleuls":1,"6_f3":{"banni":false,"parrain":true,"parrain_ok":true,"meme_jeton":true},"6_filleuls":1,"6_fraude":"validation","7_sauver_f3":"accepte","8_liste":2,"9_non_admin":"pas_admin","9_rien":"rien_a_accorder","10_f3":"true","10_filleuls":2,"10_leve":true,"11_f1":{"parrain":true,"parrain_ok":false,"bonus":10000},"12_f1_valide":true,"12_filleuls":3}'::jsonb;
begin
  begin
    bets := jsonb_build_array(
      jsonb_build_object('id','b1','status','pending','stake',10,'placedAt',nowms,'sels','[]'::jsonb),
      jsonb_build_object('id','b2','status','pending','stake',10,'placedAt',nowms,'sels','[]'::jsonb),
      jsonb_build_object('id','b3','status','pending','stake',10,'placedAt',nowms,'sels','[]'::jsonb));
    perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.5"}', true);
    x := public.inscription('zzP'||suf, 'secret123', null); tp := (x->>'token')::uuid;
    select id into idp from public.joueurs where token = tp;
    r := r || jsonb_build_object('1_ip_parrain', (select count(*) from public.connexions_ip where joueur_id = idp));
    x := public.inscription('zzF1'||suf, 'secret123', 'zzP'||suf); t1 := (x->>'token')::uuid;
    select id into id1 from public.joueurs where lower(pseudo) = lower('zzF1'||suf);
    r := r || jsonb_build_object('2_f1', (select jsonb_build_object('token', t1 is not null and token = t1, 'refus', x->>'parrainage_refuse',
        'pas_403', coalesce(current_setting('response.status', true), '') <> '403', 'banni', banni_le is not null, 'parrain', parrain_id, 'bonus', bonus) from public.joueurs where id = id1),
      '2_fraude', (select moment from public.fraudes_parrainage where filleul_id = id1));
    x := public.connexion('zzF1'||suf, 'secret123');
    r := r || jsonb_build_object('3_connexion_f1', x->>'token' is not null);
    perform set_config('request.headers', '{"cf-connecting-ip":"198.51.100.7"}', true);
    x := public.inscription('zzF2'||suf, 'secret123', 'zzP'||suf); t2 := (x->>'token')::uuid;
    select id into id2 from public.joueurs where token = t2;
    r := r || jsonb_build_object('4_f2', (select jsonb_build_object('refus', x->>'parrainage_refuse', 'parrain', parrain_id = idp, 'bonus', bonus) from public.joueurs where id = id2));
    perform public.sauver(t2, jsonb_build_object('bets', bets));
    r := r || jsonb_build_object('5_f2_valide', (select parrain_ok from public.joueurs where id = id2), '5_filleuls', (select filleuls from public.joueurs where id = idp));
    perform set_config('request.headers', '{"cf-connecting-ip":"192.0.2.9"}', true);
    x := public.inscription('zzF3'||suf, 'secret123', 'zzP'||suf); t3 := (x->>'token')::uuid;
    select id into id3 from public.joueurs where token = t3;
    perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.5"}', true);
    perform public.charger(t3);
    perform public.sauver(t3, jsonb_build_object('bets', bets));
    r := r || jsonb_build_object('6_f3', (select jsonb_build_object('banni', banni_le is not null, 'parrain', parrain_id = idp, 'parrain_ok', parrain_ok, 'meme_jeton', token = t3) from public.joueurs where id = id3),
       '6_filleuls', (select filleuls from public.joueurs where id = idp), '6_fraude', (select moment from public.fraudes_parrainage where filleul_id = id3));
    begin perform public.sauver(t3, jsonb_build_object('bets', bets)); s := 'accepte'; exception when others then s := sqlerrm; end;
    r := r || jsonb_build_object('7_sauver_f3', s);
    select token into tadm from public.joueurs where admin order by id limit 1;
    x := public.admin_parrainages_refuses(tadm);
    r := r || jsonb_build_object('8_liste', (select count(*) from json_array_elements(x) e where e->>'filleul' like 'zzF%'||suf and e->>'parrain' = 'zzP'||suf));
    begin perform public.admin_parrainage_accorder(t2, 'zzF3'||suf); s := 'accepte'; exception when others then s := sqlerrm; end;
    r := r || jsonb_build_object('9_non_admin', s);
    begin perform public.admin_parrainage_accorder(tadm, 'zzF2'||suf); s := 'accepte'; exception when others then s := sqlerrm; end;
    r := r || jsonb_build_object('9_rien', s);
    x := public.admin_parrainage_accorder(tadm, 'zzF3'||suf);
    r := r || jsonb_build_object('10_f3', x->>'ok', '10_filleuls', (select filleuls from public.joueurs where id = idp), '10_leve', (select leve_le is not null from public.fraudes_parrainage where filleul_id = id3));
    perform public.admin_parrainage_accorder(tadm, 'zzF1'||suf);
    r := r || jsonb_build_object('11_f1', (select jsonb_build_object('parrain', parrain_id = idp, 'parrain_ok', parrain_ok, 'bonus', bonus) from public.joueurs where id = id1));
    perform public.sauver(t1, jsonb_build_object('bets', bets));
    r := r || jsonb_build_object('12_f1_valide', (select parrain_ok from public.joueurs where id = id1), '12_filleuls', (select filleuls from public.joueurs where id = idp));
    raise exception 'RESULTAT%', r;
  exception when others then res := sqlerrm;
  end;
  if res not like 'RESULTAT%' or substr(res, 9)::jsonb <> attendu then
    raise exception 'ECHEC : obtenu % / attendu %', res, attendu;
  end if;
end $t$;
