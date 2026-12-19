-- PronoClub : direct plus rapide + anti-triche (historique des buts pour annuler les paris placés après un but)
-- À lancer UNE fois dans Supabase > SQL Editor, APRÈS avoir redéployé la fonction « notifier ».
alter table public.live_ev add column if not exists chgs jsonb;

create or replace function public.live_liste()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'now', (extract(epoch from now()) * 1000)::bigint,
    'ev', coalesce((select json_agg(json_build_object(
        'id', id, 'sp', sp, 'lp', lp, 'lg', lg, 'h', h, 'a', a, 't', (extract(epoch from t) * 1000)::bigint,
        'st', st, 'per', per, 'clk', clk, 'det', det, 's', s, 'ls', ls, 'win', win, 'bo', bo, 'o', o, 'fin', fin,
        'chg', (extract(epoch from chg) * 1000)::bigint, 'chgs', chgs, 'maj', (extract(epoch from maj) * 1000)::bigint) order by t)
      from public.live_ev
      where (st = 'in' and maj > now() - interval '15 minutes')
         or (st = 'pre' and t between now() - interval '20 minutes' and now() + interval '45 minutes')
         or (st = 'post' and maj > now() - interval '3 hours')), '[]'::json));
$$;

create or replace function public.live_res(p_ids text[])
returns json language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object(
      'id', id, 'sp', sp, 'lp', lp, 'lg', lg, 'h', h, 'a', a, 't', (extract(epoch from t) * 1000)::bigint,
      'st', st, 'per', per, 'clk', clk, 'det', det, 's', s, 'ls', ls, 'win', win, 'bo', bo, 'o', o, 'fin', fin,
      'chg', (extract(epoch from chg) * 1000)::bigint, 'chgs', chgs, 'maj', (extract(epoch from maj) * 1000)::bigint)), '[]'::json)
  from public.live_ev where id = any(p_ids[1:100]);
$$;
grant execute on function public.live_liste(), public.live_res(text[]) to anon, authenticated;

-- l'appel dure maintenant ~12 s (2 mises à jour) : on laisse plus de temps
select cron.unschedule('pronoclub-live') where exists (select 1 from cron.job where jobname = 'pronoclub-live');
select cron.schedule('pronoclub-live', '20 seconds', $$
  select net.http_post(
    url := 'https://akxsucplmrdrbsmhdmvj.supabase.co/functions/v1/notifier',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron', (select v from public.config where k = 'cron_secret')),
    body := '{"live":1}'::jsonb,
    timeout_milliseconds := 30000
  );
$$);
select 'ok' as resultat;
