-- Export des fonctions publiques (à lancer dans Supabase > SQL Editor ; résultat à enregistrer dans fonctions_base.json)
select json_agg(json_build_object('n', p.proname, 'args', pg_get_function_arguments(p.oid), 'ret', pg_get_function_result(p.oid), 'def', p.prosecdef,
  'errs', (select coalesce(json_agg(distinct m[1]), '[]') from regexp_matches(p.prosrc, 'raise\s+exception\s+''([a-z_0-9]+)''', 'gi') m),
  'vol', p.provolatile, 'auth', not has_function_privilege('anon', p.oid, 'execute')) order by p.proname)
from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype
  and (has_function_privilege('anon', p.oid, 'execute') or has_function_privilege('authenticated', p.oid, 'execute'));
