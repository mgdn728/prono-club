-- PronoClub — essai complet des faux parrainages (même connexion internet), sur des comptes de test.
-- À lancer dans Supabase > SQL Editor > Run. Rien n'est gardé : les comptes de test sont annulés à la fin.
-- Réussite : « Success. No rows returned ». Échec : message « ECHEC : obtenu … / attendu … ».
-- Scénario : parrain sur la connexion A ; filleul 1 s'inscrit depuis A (suspendu) ; filleul 2 reste sur B (parrainage payé) ;
-- filleul 3 s'inscrit sur C puis joue depuis A (suspendu à 3 paris) ; levées de suspension par l'admin ; empreintes IPv4/IPv6 ; droits.
do $t$
declare r jsonb := '{}'; x json; s text; tp uuid; t2 uuid; t3 uuid; tadm uuid; idp bigint; id1 bigint; id2 bigint; id3 bigint;
        suf text := lpad((floor(random()*900000)+100000)::int::text, 6, '0'); bets jsonb; nowms bigint := (extract(epoch from now())*1000)::bigint;
        res text; attendu jsonb := '{"1_parrain_ip_notee": 1, "2_inscription_meme_ip": {"message": "banni", "code": "banni"}, "2_status": "403", "2_f1": {"banni": true, "raison": "parrainage_meme_ip", "parrain": null, "bonus": 0}, "2_fraude": "inscription", "3_connexion_bannie": "banni", "3_status": "403", "3b_mauvais_mdp": "identifiants", "4_f2": {"token": true, "parrain_ok": true, "bonus": 10000}, "5_f2_valide": true, "5_parrain_filleuls": 1, "6_f3": {"banni": true, "parrain": null, "parrain_ok": true, "jeton_change": true}, "6_parrain_filleuls": 1, "6_fraude": "validation", "7_sauver_ancien_jeton": "banni", "7_charger_ancien_jeton": "banni", "7_ami_moi_ancien_jeton": "banni", "7_jeton_inconnu": "session", "8_google_banni": "banni", "8_status": "403", "9_tableau_n7_ok": true, "9_tableau_bannis": 2, "9_tableau_parrain_ok": true, "10_debannir_non_admin": "pas_admin", "10_debannir_pas_banni": "pas_banni", "11_debannir_f3": "true", "11_f3": {"banni": false, "parrain": true, "parrain_ok": true}, "11_parrain_filleuls": 2, "11_leve": true, "12_f1": {"banni": false, "parrain": true, "parrain_ok": false, "bonus": 10000}, "13_connexion_apres_levee": true, "13_f1_valide": {"banni": false, "parrain_ok": true}, "13_parrain_filleuls": 3, "14_ipv6_meme_64": true, "14_empreinte_pas_en_clair": true, "14_ipv6_abrege": true, "14_ipv6_autre_64": true, "14_ipv4_voisine_differente": true, "14_ip_invalide_ignoree": true, "15_droits_anon": {"meme_ip": false, "parrainage_suspendre": false, "jeton_refuse": false, "ip_noter": false, "admin_debannir": true, "jetons_bannis_select": false}}'::jsonb;
begin
  -- essai sur des comptes de test : tout ce bloc est annulé à la fin (aucune donnée de test ne reste)
  begin
  bets := jsonb_build_array(
    jsonb_build_object('id','b1','status','pending','stake',10,'placedAt',nowms,'sels','[]'::jsonb),
    jsonb_build_object('id','b2','status','pending','stake',10,'placedAt',nowms,'sels','[]'::jsonb),
    jsonb_build_object('id','b3','status','pending','stake',10,'placedAt',nowms,'sels','[]'::jsonb));
  -- parrain depuis la connexion A
  perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.5","x-forwarded-for":"203.0.113.5, 10.0.0.1"}', true);
  x := public.inscription('zzP'||suf, 'secret123', null); tp := (x->>'token')::uuid;
  select id into idp from public.joueurs where token = tp;
  r := r || jsonb_build_object('1_parrain_ip_notee', (select count(*) from public.connexions_ip where joueur_id = idp));
  -- filleul 1 : même connexion A dès l'inscription
  x := public.inscription('zzF1'||suf, 'secret123', 'zzP'||suf);
  select id into id1 from public.joueurs where lower(pseudo) = lower('zzF1'||suf);
  r := r || jsonb_build_object('2_inscription_meme_ip', x, '2_status', current_setting('response.status', true),
     '2_f1', (select jsonb_build_object('banni', banni_le is not null, 'raison', banni_raison, 'parrain', parrain_id, 'bonus', bonus) from public.joueurs where id = id1),
     '2_fraude', (select moment from public.fraudes_parrainage where filleul_id = id1));
  perform set_config('response.status', '200', true);
  x := public.connexion('zzF1'||suf, 'secret123');
  r := r || jsonb_build_object('3_connexion_bannie', x->>'message', '3_status', current_setting('response.status', true));
  x := public.connexion('zzF1'||suf, 'mauvais');
  r := r || jsonb_build_object('3b_mauvais_mdp', x->>'message');
  -- filleul 2 : autre connexion B, reste sur B → parrainage validé normalement
  perform set_config('request.headers', '{"cf-connecting-ip":"198.51.100.7"}', true);
  x := public.inscription('zzF2'||suf, 'secret123', 'zzP'||suf); t2 := (x->>'token')::uuid;
  select id into id2 from public.joueurs where token = t2;
  r := r || jsonb_build_object('4_f2', (select jsonb_build_object('token', t2 is not null, 'parrain_ok', parrain_id = idp, 'bonus', bonus) from public.joueurs where id = id2));
  perform public.sauver(t2, jsonb_build_object('bets', bets));
  r := r || jsonb_build_object('5_f2_valide', (select parrain_ok from public.joueurs where id = id2), '5_parrain_filleuls', (select filleuls from public.joueurs where id = idp));
  -- filleul 3 : s'inscrit sur C, puis joue depuis la connexion A du parrain → suspendu à la validation
  perform set_config('request.headers', '{"cf-connecting-ip":"192.0.2.9"}', true);
  x := public.inscription('zzF3'||suf, 'secret123', 'zzP'||suf); t3 := (x->>'token')::uuid;
  select id into id3 from public.joueurs where token = t3;
  perform set_config('request.headers', '{"x-forwarded-for":"203.0.113.5"}', true);
  perform public.charger(t3);
  perform public.sauver(t3, jsonb_build_object('bets', bets));
  r := r || jsonb_build_object('6_f3', (select jsonb_build_object('banni', banni_le is not null, 'parrain', parrain_id, 'parrain_ok', parrain_ok, 'jeton_change', token <> t3) from public.joueurs where id = id3),
     '6_parrain_filleuls', (select filleuls from public.joueurs where id = idp),
     '6_fraude', (select moment from public.fraudes_parrainage where filleul_id = id3));
  begin perform public.sauver(t3, jsonb_build_object('bets', bets)); s := 'accepté'; exception when others then s := sqlerrm; end;
  r := r || jsonb_build_object('7_sauver_ancien_jeton', s);
  begin perform public.charger(t3); s := 'accepté'; exception when others then s := sqlerrm; end;
  r := r || jsonb_build_object('7_charger_ancien_jeton', s);
  begin perform public.ami_moi(t3); s := 'accepté'; exception when others then s := sqlerrm; end;
  r := r || jsonb_build_object('7_ami_moi_ancien_jeton', s);
  begin perform public.charger(gen_random_uuid()); s := 'accepté'; exception when others then s := sqlerrm; end;
  r := r || jsonb_build_object('7_jeton_inconnu', s);
  -- Google : compte suspendu refusé
  update public.joueurs set auth_id = '00000000-0000-4000-8000-00000000abcd' where id = id3;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000abcd","role":"authenticated"}', true);
  perform set_config('response.status', '200', true);
  x := public.google_connexion();
  r := r || jsonb_build_object('8_google_banni', x->>'message', '8_status', current_setting('response.status', true));
  -- tableau de bord admin
  select token into tadm from public.joueurs where admin order by id limit 1;
  x := public.admin_tableau(tadm);
  r := r || jsonb_build_object('9_tableau_n7_ok', (x->'fraudes'->>'n7')::int >= 2, '9_tableau_bannis', (select count(*) from json_array_elements(x->'fraudes'->'bannis') b where b->>'pseudo' like 'zzF%'||suf),
     '9_tableau_parrain_ok', (select b->>'parrain' from json_array_elements(x->'fraudes'->'bannis') b where b->>'pseudo' = 'zzF3'||suf) = 'zzP'||suf);
  begin perform public.admin_debannir(t2, 'zzF3'||suf); s := 'accepté'; exception when others then s := sqlerrm; end;
  r := r || jsonb_build_object('10_debannir_non_admin', s);
  begin perform public.admin_debannir(tadm, 'zzF2'||suf); s := 'accepté'; exception when others then s := sqlerrm; end;
  r := r || jsonb_build_object('10_debannir_pas_banni', s);
  -- levée : F3 (validation) → parrain payé ; F1 (inscription) → lien et bonus rendus, validé après 3 paris malgré la même IP
  x := public.admin_debannir(tadm, 'zzF3'||suf);
  r := r || jsonb_build_object('11_debannir_f3', x->>'ok', '11_f3', (select jsonb_build_object('banni', banni_le is not null, 'parrain', parrain_id = idp, 'parrain_ok', parrain_ok) from public.joueurs where id = id3),
     '11_parrain_filleuls', (select filleuls from public.joueurs where id = idp), '11_leve', (select leve_le is not null from public.fraudes_parrainage where filleul_id = id3));
  perform public.admin_debannir(tadm, 'zzF1'||suf);
  r := r || jsonb_build_object('12_f1', (select jsonb_build_object('banni', banni_le is not null, 'parrain', parrain_id = idp, 'parrain_ok', parrain_ok, 'bonus', bonus) from public.joueurs where id = id1));
  perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.5"}', true);
  perform set_config('response.status', '200', true);
  x := public.connexion('zzF1'||suf, 'secret123');
  r := r || jsonb_build_object('13_connexion_apres_levee', x->>'token' is not null);
  perform public.sauver((x->>'token')::uuid, jsonb_build_object('bets', bets));
  r := r || jsonb_build_object('13_f1_valide', (select jsonb_build_object('banni', banni_le is not null, 'parrain_ok', parrain_ok) from public.joueurs where id = id1),
     '13_parrain_filleuls', (select filleuls from public.joueurs where id = idp));
  -- IPv6 : même /64 = même connexion
  perform set_config('request.headers', '{"cf-connecting-ip":"2a01:e0a:1f2:3a40:1111:2222:3333:4444"}', true);
  s := public.ip_empreinte();
  perform set_config('request.headers', '{"cf-connecting-ip":"2a01:e0a:1f2:3a40:aaaa:bbbb:cccc:dddd"}', true);
  r := r || jsonb_build_object('14_ipv6_meme_64', s = public.ip_empreinte(), '14_empreinte_pas_en_clair', s !~ '2a01');
  perform set_config('request.headers', '{"cf-connecting-ip":"2001:db8::1"}', true);
  s := public.ip_empreinte();
  perform set_config('request.headers', '{"cf-connecting-ip":"2001:db8:0:0:ffff::2"}', true);
  r := r || jsonb_build_object('14_ipv6_abrege', s = public.ip_empreinte());
  perform set_config('request.headers', '{"cf-connecting-ip":"2001:db8:0:1::2"}', true);
  r := r || jsonb_build_object('14_ipv6_autre_64', s <> public.ip_empreinte());
  perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.5"}', true);
  s := public.ip_empreinte();
  perform set_config('request.headers', '{"cf-connecting-ip":"203.0.113.6"}', true);
  r := r || jsonb_build_object('14_ipv4_voisine_differente', s <> public.ip_empreinte());
  perform set_config('request.headers', '{"cf-connecting-ip":"pas-une-ip"}', true);
  r := r || jsonb_build_object('14_ip_invalide_ignoree', public.ip_empreinte() is null);
  r := r || jsonb_build_object('15_droits_anon', jsonb_build_object(
     'meme_ip', has_function_privilege('anon', 'public.meme_ip(bigint,bigint)', 'execute'),
     'parrainage_suspendre', has_function_privilege('anon', 'public.parrainage_suspendre(bigint,bigint,text)', 'execute'),
     'jeton_refuse', has_function_privilege('anon', 'public.jeton_refuse(uuid)', 'execute'),
     'ip_noter', has_function_privilege('anon', 'public.ip_noter(bigint)', 'execute'),
     'admin_debannir', has_function_privilege('anon', 'public.admin_debannir(uuid,text)', 'execute'),
     'jetons_bannis_select', has_table_privilege('anon', 'public.jetons_bannis', 'select')));
    raise exception 'RESULTAT%', r;
  exception when others then res := sqlerrm;
  end;
  if res not like 'RESULTAT%' or substr(res, 9)::jsonb <> attendu then
    raise exception 'ECHEC : obtenu % / attendu %', res, attendu;
  end if;
end $t$;
