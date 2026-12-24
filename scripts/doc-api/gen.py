import json,re,sys,html,datetime
"""Génère la documentation de l'API de PronoClub : docs/api.json, docs/API.md et api.html.

1. Exporter les fonctions de la base (Supabase > SQL Editor) avec requete.sql et enregistrer le résultat
   (le tableau JSON) dans scripts/doc-api/fonctions_base.json.
2. Compléter desc.py si une fonction a été ajoutée (le script s'arrête et la nomme).
3. Lancer : python3 scripts/doc-api/gen.py
Les messages d'erreur viennent des tableaux *_ERR de l'appli ; « Utilisée par » vient des appels rpc('…') des fichiers .js.
"""
import pathlib,glob
ICI=pathlib.Path(__file__).resolve().parent; RACINE=ICI.parent.parent
sys.path.insert(0,str(ICI))
import desc
F={f['n']:f for f in json.load(open(ICI/'fonctions_base.json'))}
for n,a in [('google_connexion',''),('google_email','p_token uuid'),('google_inscription','p_pseudo text, p_parrain text DEFAULT NULL::text'),('google_relier','p_pseudo text, p_mdp text')]:
    F[n]={'n':n,'args':a,'ret':'json','errs':['google']+(['google_deja'] if n in('google_inscription','google_relier') else []),'auth':True}
def messages():
    out={}
    for p in sorted(glob.glob(str(RACINE/'*.js')))+sorted(glob.glob(str(RACINE/'js'/'*.js'))):
        t=open(p,encoding='utf-8',errors='ignore').read()
        for m in re.finditer(r"const ([A-Z_]*ERR[A-Z_]*)=\{",t):
            i=m.end();depth=1;j=i;q=None
            while j<len(t) and depth:
                c=t[j]
                if q:
                    if c=='\\': j+=1
                    elif c==q: q=None
                elif c in "'\"`": q=c
                elif c=='{': depth+=1
                elif c=='}': depth-=1
                j+=1
            for k,v in re.findall(r"([a-z_0-9]+):'((?:\\.|[^'\\])*)'",t[i:j-1]): out.setdefault(k,v.replace("\\'","'"))
    return out
def appels():
    out={}
    for p in sorted(glob.glob(str(RACINE/'*.js')))+sorted(glob.glob(str(RACINE/'js'/'*.js'))):
        t=open(p,encoding='utf-8',errors='ignore').read()
        for n in set(re.findall(r"rpc\(\s*['\"]([a-z_0-9]+)['\"]",t)): out.setdefault(n,[]).append(pathlib.Path(p).name)
    return out
MSG=messages(); MSG.update(desc.EXTRA_ERR)
APP=appels()
manque=sorted(set(F)-{n for _,d in desc.CATS for n in d})
if manque: sys.exit('Ajouter une description dans desc.py pour : '+', '.join(manque))
def args(s):
    out=[]
    for a in [x.strip() for x in s.split(',') if x.strip()]:
        m=re.match(r'(\w+)\s+(.+?)(?:\s+DEFAULT\s+(.+))?$',a)
        nm,tp,df=m.group(1),m.group(2),m.group(3)
        if df: df=re.sub(r"::[\w ]+$","",df).strip("'")
        out.append({'nom':nm,'type':tp,'defaut':df})
    return out
data=[]
for cat,d in desc.CATS:
    L=[]
    for n,txt in d.items():
        f=F[n];errs=sorted(set(f['errs'])|set(desc.ERR_EN_JSON.get(n,[])))
        L.append({'nom':n,'description':txt,'parametres':args(f['args']),'retour':f['ret'],'session':'p_token' in f['args'],
                  'google':bool(f.get('auth')),'erreurs':[{'code':e,'message':MSG.get(e,'')} for e in errs],'appelee_par':APP.get(n,[])})
    data.append({'rubrique':cat,'fonctions':L})
today=datetime.date.today().isoformat()
json.dump({'genere_le':today,'url':'https://akxsucplmrdrbsmhdmvj.supabase.co/rest/v1/rpc/','rubriques':data},open(RACINE/'docs'/'api.json','w'),ensure_ascii=False,indent=1)
KEY='sb_publishable_y0r-6RnFOCPZffZJSCxvQg_whwl47yx'
n_pub=sum(len(r['fonctions']) for r in data if not r['rubrique'].startswith('Fonctions internes'))
# ---------- Markdown ----------
md=[f"# API de PronoClub\n\nDocumentation générée le {today} à partir de la base de production : {n_pub} fonctions publiques, plus les fonctions internes de calcul.\nPage lisible : https://prono-club.fr/api.html\n",
"## Appeler une fonction\n",
"Chaque fonction s'appelle en `POST` sur `https://akxsucplmrdrbsmhdmvj.supabase.co/rest/v1/rpc/<nom>` avec un corps JSON qui reprend les noms des paramètres.\n",
"En-têtes : `apikey: "+KEY+"` (clé publique, la même que dans l'appli) et `Content-Type: application/json`.\n",
"- **Session** : les fonctions marquées « session » demandent `p_token`, le jeton renvoyé par `inscription`, `inscription_email`, `connexion` ou `connexion2`. Il ne se partage pas.\n- **Erreurs** : réponse HTTP 400 avec `{\"message\": \"code\"}`. Les codes possibles de chaque fonction sont listés avec leur sens. `session` veut dire jeton inconnu : il faut se reconnecter.\n- **Google** : les fonctions `google_*` demandent en plus la connexion Supabase Auth (en-tête `Authorization: Bearer <jeton Google>`).\n- **Limites** : connexion bloquée 15 minutes après 8 échecs ; anti-flood sur les messages ; mises plafonnées par le serveur.\n",
"Exemple :\n\n```\ncurl -X POST 'https://akxsucplmrdrbsmhdmvj.supabase.co/rest/v1/rpc/connexion2' \\\n  -H 'apikey: "+KEY+"' -H 'Content-Type: application/json' \\\n  -d '{\"p_login\":\"MonPseudo\",\"p_mdp\":\"monMotDePasse\"}'\n# → {\"token\":\"…\",\"pseudo\":\"MonPseudo\",\"etat\":{…}}\n```\n"]
for r in data:
    md.append(f"\n## {r['rubrique']}\n")
    interne=r['rubrique'].startswith('Fonctions internes')
    if interne:
        md.append("Ces fonctions servent aux calculs du serveur. Elles sont appelables mais n'ont pas d'usage pour une appli : "+', '.join('`'+f['nom']+'`' for f in r['fonctions'])+".\n");continue
    for f in r['fonctions']:
        p=', '.join(f"`{a['nom']}` ({a['type']}{', défaut '+a['defaut'] if a['defaut'] else ''})" for a in f['parametres']) or 'aucun'
        md.append(f"\n### `{f['nom']}`\n\n{f['description']}\n\n- Paramètres : {p}\n- Retour : `{f['retour']}`"+(" · session" if f['session'] else "")+(" · connexion Google" if f['google'] else "")+"\n")
        if f['erreurs']: md.append("- Erreurs : "+'; '.join(f"`{e['code']}` {e['message']}".strip() for e in f['erreurs'])+"\n")
        if f['appelee_par']: md.append("- Utilisée par : "+', '.join(f['appelee_par'])+"\n")
open(RACINE/'docs'/'API.md','w').write('\n'.join(md))
# ---------- Page HTML ----------
E=html.escape
cards=[]
nav=[]
for i,r in enumerate(data):
    rid=f"r{i}";nav.append(f'<a href="#{rid}">{E(r["rubrique"].split(" (")[0])}</a>')
    interne=r['rubrique'].startswith('Fonctions internes')
    body=''
    if interne:
        body='<p class="note">Calculs internes du serveur, sans usage pour une appli : '+', '.join('<code>'+E(f['nom'])+'</code>' for f in r['fonctions'])+'.</p>'
    else:
        for f in r['fonctions']:
            p=''.join(f'<li><code>{E(a["nom"])}</code> <span>{E(a["type"])}{" · défaut "+E(a["defaut"]) if a["defaut"] else ""}</span></li>' for a in f['parametres']) or '<li class="vide">aucun</li>'
            er=''.join(f'<li><code>{E(e["code"])}</code> {E(e["message"])}</li>' for e in f['erreurs'])
            tags=('<b class="t s">session</b>' if f['session'] else '' if f['google'] else '<b class="t p">publique</b>')+('<b class="t g">Google</b>' if f['google'] else '')
            body+=(f'<article class="fn" data-q="{E((f["nom"]+" "+f["description"]).lower())}"><h3 id="{E(f["nom"])}"><code>{E(f["nom"])}</code>{tags}</h3><p>{E(f["description"])}</p>'
                   f'<div class="g"><div><h4>Paramètres</h4><ul>{p}</ul></div><div><h4>Retour</h4><p><code>{E(f["retour"])}</code></p></div></div>'
                   +(f'<h4>Erreurs possibles</h4><ul class="er">{er}</ul>' if er else '')+'</article>')
    cards.append(f'<section id="{rid}"><h2>{E(r["rubrique"])}</h2>{body}</section>')
page=f'''<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>API de PronoClub</title><link rel="icon" href="icons/favicon.png">
<style>
:root{{--bg:#0b1020;--card:#121a30;--card2:#1a2440;--txt:#e8ecf6;--mut:#94a0bd;--acc:#2ee59d;--b:#25304f}}
*{{box-sizing:border-box}}body{{margin:0;background:var(--bg);color:var(--txt);font:15px/1.55 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}}
header{{padding:28px 18px 10px;max-width:980px;margin:auto}}h1{{margin:0 0 6px;font-size:28px}}header p{{color:var(--mut);margin:4px 0}}
main{{max-width:980px;margin:auto;padding:0 18px 60px}}nav{{display:flex;flex-wrap:wrap;gap:6px;margin:14px 0}}nav a{{color:var(--txt);text-decoration:none;background:var(--card2);border:1px solid var(--b);border-radius:99px;padding:5px 11px;font-size:13px}}
input{{width:100%;padding:12px 14px;border-radius:12px;border:1px solid var(--b);background:var(--card);color:var(--txt);font:inherit;margin:6px 0 16px}}
h2{{margin:28px 0 10px;font-size:20px}}.fn{{background:var(--card);border:1px solid var(--b);border-radius:16px;padding:14px 16px;margin:10px 0}}
.fn h3{{margin:0 0 4px;font-size:17px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}}.fn p{{margin:4px 0 8px}}h4{{margin:8px 0 4px;font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:var(--mut)}}
.g{{display:grid;grid-template-columns:2fr 1fr;gap:12px}}@media(max-width:640px){{.g{{grid-template-columns:1fr}}}}ul{{margin:0;padding-left:18px}}li span{{color:var(--mut)}}.vide{{color:var(--mut);list-style:none;margin-left:-18px}}
code{{background:var(--card2);border-radius:6px;padding:1px 6px;font:13px ui-monospace,SFMono-Regular,Menlo,monospace}}pre{{background:var(--card);border:1px solid var(--b);border-radius:12px;padding:12px;overflow:auto;font:13px ui-monospace,Menlo,monospace}}
.t{{font-size:11px;border-radius:99px;padding:2px 8px;font-weight:800}}.t.s{{background:rgba(255,159,28,.18);color:#ffb347}}.t.p{{background:rgba(46,229,157,.15);color:var(--acc)}}.t.g{{background:rgba(66,133,244,.2);color:#8ab4f8}}
.intro code{{word-break:break-all}}.er li{{margin:2px 0}}.note{{color:var(--mut)}}.intro{{background:var(--card);border:1px solid var(--b);border-radius:16px;padding:14px 16px}}.intro li{{margin:4px 0}}
</style></head><body>
<header><h1>API de PronoClub</h1><p>{n_pub} fonctions publiques, générées le {today} à partir de la base de production.</p><p><a href="./" style="color:var(--acc)">← Retour à PronoClub</a></p></header>
<main>
<div class="intro"><h4>Appeler une fonction</h4><ul>
<li><code>POST https://akxsucplmrdrbsmhdmvj.supabase.co/rest/v1/rpc/&lt;nom&gt;</code> avec un corps JSON qui reprend les noms des paramètres.</li>
<li>En-têtes : <code>apikey: {KEY}</code> (clé publique de l'appli) et <code>Content-Type: application/json</code>.</li>
<li><b>session</b> : demande <code>p_token</code>, le jeton renvoyé par <code>inscription</code>, <code>inscription_email</code>, <code>connexion</code> ou <code>connexion2</code>.</li>
<li>Erreur : HTTP 400 avec <code>{{"message": "code"}}</code> (codes listés sous chaque fonction). <code>session</code> = jeton inconnu, il faut se reconnecter.</li>
<li>Limites : connexion bloquée 15 minutes après 8 échecs, anti-flood sur les messages, mises plafonnées par le serveur.</li></ul>
<pre>curl -X POST 'https://akxsucplmrdrbsmhdmvj.supabase.co/rest/v1/rpc/fix_auto_liste' \\
  -H 'apikey: {KEY}' -H 'Content-Type: application/json' \\
  -d '{{"p_days":["2026-12-26"]}}'</pre></div>
<nav>{''.join(nav)}</nav>
<input id="q" type="search" placeholder="Chercher une fonction (ex. classement, chat, paris)…" autocomplete="off">
{''.join(cards)}
</main>
<script>
document.getElementById('q').addEventListener('input',e=>{{const v=e.target.value.trim().toLowerCase();document.querySelectorAll('.fn').forEach(a=>a.style.display=!v||a.dataset.q.includes(v)?'':'none');document.querySelectorAll('section').forEach(s=>{{const f=s.querySelectorAll('.fn');if(f.length)s.style.display=[...f].some(x=>x.style.display!=='none')?'':'none'}})}});
</script>
</body></html>
'''
open(RACINE/'api.html','w').write(page)
print('ok',n_pub,len(page))
