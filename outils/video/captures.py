# Captures de la vraie appli PronoClub (servie en local, avec les vrais matchs et cotes des pages prono/ du dépôt).
# Usage : python3 captures.py DOSSIER SPORT JOUR ÉQUIPE_A ISSUE      ex. : python3 captures.py . basket 2026-12-16 "San Antonio Spurs" 2
# Donne a1.png (liste des matchs), a2.png (cote touchée), a3.png (coupon ouvert), 900x1755. ISSUE : 1, N ou 2.
# JOUR = aujourd’hui ou demain seulement (l’appli ne charge pas plus loin).
# Ne valide jamais de pari et ne crée jamais de compte. Vérifier les images (cotes = celles du site).
from datetime import datetime
from zoneinfo import ZoneInfo
import asyncio,json,re,html,glob,sys
from playwright.async_api import async_playwright
import os,subprocess
R=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'))+'/'
DOS,SPORT,JOUR,EQ,ISS=sys.argv[1:6]
def liste():
    d={};i=0
    for f in sorted(glob.glob(R+'prono/20*.html')):
        J=os.path.basename(f)[:10]
        if J<JOUR:continue
        t=re.sub(r'<[^>]+>','|',re.sub(r'(?s)<(script|style|head).*?</\1>','',open(f).read()));t=html.unescape(t)
        t=re.sub(r'[|\s]*\|[|\s]*','|',t)
        m=re.search(r'Pronostic ([^|]+) – ([^|]+)\|([^·|]+?) · ([^·|]+?) · \w+ (\d+)\S* \S+ à (\d\d)h(\d\d)',t)
        if not m:continue
        if not re.search(r'Probabilité\|(.*?)\|La proba',t):continue
        o=[float(x.replace(',','.')) for x in re.search(r'Probabilité\|(.*?)\|La proba',t).group(1).split('|') if re.fullmatch(r'\d+,\d\d',x)]
        q=re.search(r'fixée à (\d+),(\d)',t);fl='🇺🇸' if 'NBA' in m[4] else '🇪🇺';i+=1
        d.setdefault(J,[]).append(dict(id=f'v{i}',c=m[4],f=fl,h=m[1],a=m[2],t=f'{J}T{m[6]}:{m[7]}:00'+datetime.fromisoformat(f'{J}T{m[6]}:{m[7]}').replace(tzinfo=ZoneInfo('Europe/Paris')).strftime('%z')[:3]+':00',o=o,**({'tl':float(q[1]+'.'+q[2])} if q else {}),**({'sp':'basket'} if m[3]=='Basketball' else {'sp':'hockey'} if 'ockey' in m[3] else {'sp':'rugby'} if m[3]=='Rugby' else {'sp':'tennis'} if m[3]=='Tennis' else {})))
    return d
L=liste()
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8123','--directory',R],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch(args=['--no-sandbox'])
            c=await b.new_context(viewport={'width':400,'height':780},device_scale_factor=2.25,is_mobile=True,has_touch=True,locale='fr-FR',timezone_id='Europe/Paris')
            await c.add_init_script("try{localStorage.setItem('pc_noads',Date.now()+9e9)}catch(e){}")  # image sans publicité
            g=await c.new_page();g.set_default_timeout(8000)
            async def api(r):
                if 'fix_auto_liste' in r.request.url:await r.fulfill(json=L,headers={'access-control-allow-origin':'*'})
                else:await r.abort()
            await g.route('**/rest/v1/**',api);await g.route(re.compile(r'googlesyndication|bauval|fonts\.g'),lambda r:r.abort())
            await asyncio.sleep(1);await g.goto('http://localhost:8123/index.html');await g.wait_for_timeout(3500)
            x=next(m for m in L[JOUR] if EQ in (m['h'],m['a']));S=f'[data-sel="{JOUR}_{x["id"]}|win|{ISS}"]' if 'sp' in x else f'[data-sel^="{JOUR}_{x["id"]}|"]'
            await g.tap(f'[data-sport={SPORT}]');await g.wait_for_timeout(900);await g.screenshot(path=DOS+'/a1.png')
            if 'sp' in x:await g.locator(S).last.tap()
            else:await g.locator(S).nth({'1':0,'N':1,'2':2}[ISS]).tap()
            await g.wait_for_timeout(900);await g.screenshot(path=DOS+'/a2.png')
            await g.touchscreen.tap(200,687);await g.wait_for_timeout(900);await g.screenshot(path=DOS+'/a3.png')
            await b.close();print('ok',x)
    finally:srv.terminate()
asyncio.run(main())
