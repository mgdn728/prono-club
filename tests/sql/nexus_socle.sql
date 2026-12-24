-- Copie minimale des tables de PronoClub, uniquement pour tester supabase-nexus.sql hors de Supabase.
create table joueurs (id bigserial primary key, pseudo text, token uuid, etat jsonb, diamants int default 0, admin boolean, premium_jusqua timestamptz);
create table fix_auto (day text, data jsonb, maj timestamptz default now()); create table fix_res (fid text, s jsonb, src text, maj timestamptz default now());
create table live_ev (id text, sp text, lp text, lg text, h text, a text, t timestamptz, st text, det text, s jsonb, buts jsonb);
create table assistant_usage (joueur_id bigint not null, jour date not null default (now() at time zone 'Europe/Paris')::date, n int not null default 0, primary key (joueur_id, jour));
create function ami_moi(p_token uuid) returns joueurs language plpgsql as $$ declare j joueurs; begin select * into j from joueurs where token = p_token; if not found then raise exception 'session'; end if; return j; end $$;
create function assistant_lim(j joueurs) returns int language sql stable as $$ select case when coalesce(j.admin,false) or lower(j.pseudo)='mgdn367' then 1000 when j.premium_jusqua > now() then 30 else 0 end $$;
create function assistant_compter(p_token uuid) returns json language plpgsql as $$ declare j joueurs; d date := (now() at time zone 'Europe/Paris')::date; k int; lim int; begin j := ami_moi(p_token); lim := assistant_lim(j);
  insert into assistant_usage (joueur_id, jour, n) values (j.id, d, 1) on conflict (joueur_id, jour) do update set n = assistant_usage.n + 1 returning n into k;
  if k > lim then update assistant_usage set n = lim where joueur_id = j.id and jour = d; return json_build_object('ok', false, 'restant', 0, 'lim', lim); end if; return json_build_object('ok', true, 'restant', lim - k, 'lim', lim, 'pseudo', j.pseudo); end $$;
create function assistant_rendre(p_token uuid) returns void language plpgsql as $$ declare j joueurs; begin j := ami_moi(p_token); update assistant_usage set n = greatest(0, n - 1) where joueur_id = j.id; end $$;
insert into joueurs (pseudo, token, etat, diamants, admin, premium_jusqua) values
 ('Admin', '00000000-0000-0000-0000-0000000000a1', '{"coins":100,"stats":{"won":3,"lost":2,"best":4.5},"streak":{"n":7},"bets":[{"type":"Simple","status":"won","stake":100,"odds":2.1,"payout":210,"placedAt":1798100000000,"sels":[{"match":"PSG - OM","comp":"Ligue 1","market":"Résultat","pick":"PSG","odds":2.1}]}]}', 50, true, null),
 ('Abonne', '00000000-0000-0000-0000-0000000000b2', '{"coins":5}', 1, false, now() + interval '10 days'), ('Gratuit', '00000000-0000-0000-0000-0000000000c3', '{}', 0, false, null);
insert into fix_auto (day, data) select to_char(now() + interval '1 day', 'YYYY-MM-DD'), jsonb_build_array(
 jsonb_build_object('id','f1','e','foot-1','sp','foot','c','Ligue 1','h','Paris Saint-Germain','a','Marseille','t',to_char((now() + interval '1 day') at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS"Z"'),'o','[1.5,4.2,6.0]'::jsonb,'stx','{"f":["VVVNV","VDVVN"],"r":[1,3],"h":[3,1,1]}'::jsonb),
 jsonb_build_object('id','b1','e','basket-1','sp','basket','c','NBA','h','Boston Celtics','a','Miami Heat','t',to_char((now() + interval '1 day') at time zone 'utc','YYYY-MM-DD"T"HH24:MI:SS"Z"'),'o','[1.43,2.91]'::jsonb));
insert into live_ev values ('foot-9','foot','x','Premier League','Atlético Madrid','Sevilla', now() - interval '1 day','post','FT','[2,1]','[["Griezmann",1,0]]');
