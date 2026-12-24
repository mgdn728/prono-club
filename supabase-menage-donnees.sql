-- PronoClub : effacement automatique des données temporaires (conforme à la politique de confidentialité)
-- À lancer UNE fois dans Supabase > SQL Editor.
select cron.unschedule('pronoclub-menage-donnees') where exists (select 1 from cron.job where jobname = 'pronoclub-menage-donnees');
select cron.schedule('pronoclub-menage-donnees', '17 3 * * *', $$
  delete from public.appels_signaux where cree_le < now() - interval '24 hours';
  delete from public.email_codes where expire < now() - interval '1 day';
  delete from public.signalements where cree_le < now() - interval '12 months';
  delete from public.connexions_ip where vu_le < now() - interval '30 days';  -- ajouté le 24/12/2026 (faux parrainages)
$$);
-- premier ménage tout de suite
delete from public.appels_signaux where cree_le < now() - interval '24 hours';
delete from public.email_codes where expire < now() - interval '1 day';
select 'ok' as resultat;
