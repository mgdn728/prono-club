/* PronoClub — Assistant IA (interface + contexte du match) */
(function(){
const FN=SB_URL+'/functions/v1/assistant';
const AI={match:null,msgs:[],busy:false,rest:null,lim:null};
const SPN={foot:'Football',basket:'Basket',tennis:'Tennis',rugby:'Rugby',hand:'Handball',hockey:'Hockey',mma:'MMA'};
const pc=x=>Math.round(x*1000)/10+' %';

function probOf(m,o){
  if(!m.dist||!o.fn)return null;
  let s=0,t=0;
  try{for(const e of m.dist){t+=e[2];if(o.fn(e[0],e[1],e[3]))s+=e[2]}}catch(_){return null}
  return t>0?s/t:null;
}
function matchCtx(m){
  const L=[];
  const when=new Date(m.ko).toLocaleString('fr-FR',{timeZone:'Europe/Paris',weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
  const st=typeof status==='function'?status(m):'';
  L.push('=== MATCH SÉLECTIONNÉ ===');
  L.push('[Réel] '+(SPN[m.sp]||m.sp)+' · '+(m.comp||'')+' · '+m.home+' (domicile) contre '+m.away+' · '+when+' (heure de Paris)');
  L.push('[Réel] Statut : '+({avenir:'à venir',live:'en cours',fini:'terminé',annule:'annulé'}[st]||st)+(m.s?' · score : '+m.home+' '+m.s[0]+' - '+m.s[1]+' '+m.away:''));
  const x=m.stx;
  if(x){
    if(x.f&&(x.f[0]||x.f[1]))L.push('[Réel] Forme 5 derniers matchs (V/N/D, le plus récent en premier) : '+m.home+' '+(x.f[0]||'?')+' · '+m.away+' '+(x.f[1]||'?'));
    if(x.r&&(x.r[0]||x.r[1]))L.push('[Réel] Classement : '+m.home+' '+(x.r[0]?x.r[0]+'e':'?')+' · '+m.away+' '+(x.r[1]?x.r[1]+'e':'?'));
    if(x.h&&(x.h[0]+x.h[1]+x.h[2]))L.push('[Réel] Face-à-face ('+(x.h[0]+x.h[1]+x.h[2])+' derniers) : '+m.home+' '+x.h[0]+' V, '+x.h[1]+' N, '+x.h[2]+' D');
  }else L.push('[Info] Pas de forme / classement / face-à-face disponibles pour ce match.');
  if(m.dist&&(m.sp==='foot'||m.sp==='hockey')){
    let eh=0,ea=0,t=0;for(const e of m.dist){eh+=e[0]*e[2];ea+=e[1]*e[2];t+=e[2]}
    if(t)L.push('[Estimation] Buts attendus (modèle PronoClub) : '+m.home+' '+(eh/t).toFixed(2)+' · '+m.away+' '+(ea/t).toFixed(2));
    const top=m.dist.slice().sort((a,b)=>b[2]-a[2]).slice(0,6).map(e=>e[0]+'-'+e[1]+' ('+pc(e[2]/t)+')');
    L.push('[Estimation] Scores exacts les plus probables : '+top.join(', '));
  }
  L.push('--- Marchés disponibles sur PronoClub : [Réel] cote affichée · [Estimation] probabilité du modèle ---');
  let mks=[];try{mks=marketsOf(m)}catch(_){}
  for(const k of mks){
    let opts=[];try{opts=k.opts(m)}catch(_){}
    const parts=[];
    for(const o of opts){
      let v=null;try{v=oddsOf(m,k.key,o.id)}catch(_){}
      if(v==null)continue;
      const p=probOf(m,o);
      parts.push(o.label+' = cote '+(+v).toFixed(2)+(p!=null?' / '+pc(p):' / ~'+pc(Math.min(1,1/v))));
    }
    if(parts.length){let t='';try{t=mkTitle(k,m)}catch(_){t=k.key}L.push('• '+t+' : '+parts.join(' ; '))}
  }
  if(m.bt&&m.bt.length){
    L.push('• Buteurs (cote PronoClub / probabilité ~1/cote) : '+m.bt.slice(0,30).map(b=>b[0]+' ('+(b[1]==1?m.home:m.away)+') '+(+b[2]).toFixed(2)+' / ~'+pc(Math.min(1,1/b[2]))).join(' ; '));
  }
  return L.join('\n');
}
function listCtx(){
  let ms=[];try{ms=visibleMatches().filter(m=>!m.x)}catch(_){}
  ms=ms.sort((a,b)=>a.ko-b.ko).slice(0,40);
  if(!ms.length)return 'Aucun match au programme sur PronoClub aujourd\'hui et demain.';
  return '=== PROGRAMME PRONOCLUB (aujourd\'hui et demain) — [Réel] cotes 1/N/2 PronoClub ===\n'+ms.map(m=>{
    const h=new Date(m.ko).toLocaleString('fr-FR',{timeZone:'Europe/Paris',weekday:'short',hour:'2-digit',minute:'2-digit'});
    return '- '+h+' · '+(SPN[m.sp]||m.sp)+' · '+m.comp+' : '+m.home+' - '+m.away+(m.o?' · cotes '+m.o.map(v=>(+v).toFixed(2)).join(' / '):'')+(m.s?' · score '+m.s[0]+'-'+m.s[1]:'');
  }).join('\n')+'\n(L\'utilisateur peut ouvrir un match et appuyer sur « 🤖 Assistant » pour avoir toutes les statistiques et tous les marchés.)';
}

function el(){
  let b=document.getElementById('aiBox');if(b)return b;
  b=document.createElement('div');b.id='aiBox';
  b.innerHTML='<div class="ai-pan" role="dialog" aria-label="Assistant IA PronoClub"><div class="ai-hd"><b>🤖 Assistant IA PronoClub</b><span class="ai-rest"></span><button class="ai-x" aria-label="Fermer">✕</button></div><div class="ai-m"></div><div class="ai-log"></div><div class="ai-chips"></div><form class="ai-f"><input class="ai-in" maxlength="400" placeholder="Pose ta question…" autocomplete="off"><button class="ai-go" type="submit">➤</button></form><p class="ai-leg">📊 Données réelles · 🔮 Estimations · Jeu gratuit, sans argent réel</p></div>';
  document.body.appendChild(b);
  b.addEventListener('click',e=>{
    if(e.target===b||e.target.closest('.ai-x')){close();return}
    const c=e.target.closest('[data-q]');if(c){ask(c.dataset.q);return}
    if(e.target.closest('.ai-clr')){AI.match=null;AI.msgs=[];draw();return}
  });
  b.querySelector('.ai-f').addEventListener('submit',e=>{e.preventDefault();const i=b.querySelector('.ai-in');const q=i.value.trim();if(q){i.value='';ask(q)}});
  return b;
}
function chips(){
  const m=AI.match;
  if(m){const foot=m.sp==='foot';return[
    'Explique-moi les stats de ce match',
    'Compare '+m.home+' et '+m.away,
    foot?'Quel score exact ?':'Quel score / écart probable ?',
    foot?'Les deux équipes marquent ?':'Plus ou moins de points ?',
    ...(m.bt&&m.bt.length?['Quel buteur choisir ?']:[]),
    foot?'Plus ou moins de 2,5 buts ?':'Qui va gagner ?',
    'Quel est le pari le plus sûr ?','Fais-moi un combiné sur ce match']}
  return['Quels sont les matchs les plus sûrs aujourd\'hui ?','Explique-moi les « deux équipes marquent »','C\'est quoi une cote ?','Donne-moi un pronostic du jour'];
}
function md(s){
  return esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/^#{1,4}\s*(.+)$/gm,'<b>$1</b>').replace(/^\s*[-•*]\s+/gm,'• ').replace(/\n/g,'<br>');
}
function draw(){
  const b=el(),m=AI.match;
  b.querySelector('.ai-m').innerHTML=m?'<span>'+esc(m.home)+' – '+esc(m.away)+' <small>'+esc(m.comp||'')+'</small></span><button class="ai-clr">Tous les matchs</button>':'<span>Questions générales · programme du jour</span>';
  const log=b.querySelector('.ai-log');
  log.innerHTML=(AI.msgs.length?'':'<div class="ai-b a">Salut 👋 Je peux t\'expliquer les stats d\'un match, comparer deux équipes et te donner un avis sur tous les marchés (score exact, buteur, les deux équipes marquent…). Je sépare toujours les <b>📊 données réelles</b> des <b>🔮 estimations</b>.'+(m?'':'<br><br>Astuce : ouvre un match et appuie sur <b>🤖 Assistant</b> pour une analyse complète.')+'</div>')+
    AI.msgs.map(x=>'<div class="ai-b '+(x.role==='user'?'u':'a')+(x.err?' err':'')+'">'+(x.role==='user'?esc(String(x.content).startsWith('🔮 ANALYSE PREMIUM')?'🔮 Analyse Premium complète de ce match':x.content):md(x.content))+'</div>').join('')+(AI.busy?'<div class="ai-b a ai-dots"><i></i><i></i><i></i></div>':'');
  log.scrollTop=log.scrollHeight;
  b.querySelector('.ai-chips').innerHTML=AI.busy?'':chips().map(q=>'<button data-q="'+esc(q)+'">'+esc(q)+'</button>').join('');
  b.querySelector('.ai-rest').textContent=AI.rest!=null?AI.rest+' question'+(AI.rest>1?'s':'')+' restante'+(AI.rest>1?'s':''):'';
  b.querySelector('.ai-go').disabled=AI.busy;
}
async function ask(q){
  if(AI.busy)return;
  if(!session){close();if(typeof openAuth==='function'){ui.authMode='signup';openAuth('Crée ton compte gratuit pour utiliser l\'assistant IA.')}return}
  AI.msgs.push({role:'user',content:q});AI.busy=true;draw();
  let txt,err=false;
  try{
    const ctx=AI.match?matchCtx(AI.match):listCtx();
    // au bout de 2 minutes sans réponse, on arrête d'attendre
    const ac=new AbortController(),to=setTimeout(()=>ac.abort(),120000);
    let r;try{r=await fetch(FN,{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify({token:session.token,ctx,messages:AI.msgs.filter(x=>!x.err).map(x=>({role:x.role,content:x.content}))})})}
    catch(e){clearTimeout(to);throw e.name==='AbortError'?new Error('lent'):e}
    clearTimeout(to);
    const j=await r.json().catch(()=>({}));
    if(j.restant!=null)AI.rest=j.restant;
    if(!r.ok||j.error){txt=j.error||'L\'assistant est indisponible pour le moment.';err=true}else txt=j.text;
  }catch(e){txt=e&&e.message==='lent'?'⏳ L\'IA met trop de temps à répondre (elle est très demandée). Réessaie dans une minute.':'Connexion impossible. Vérifie ta connexion et réessaie.';err=true}
  AI.busy=false;AI.msgs.push({role:'assistant',content:txt,err});
  if(err&&AI.msgs.length>=2)AI.msgs[AI.msgs.length-2].err=true;
  draw();
}
async function loadRest(){
  if(!session)return;
  try{const r=await rpc('assistant_restant',{p_token:session.token});if(r&&r.restant!=null){AI.rest=r.restant;draw()}}catch(_){}
}
function open(id){if(!window.aiOk())return;
  const m=id?findMatch(id):null;
  if((m&&m!==AI.match)||(!m&&AI.match)){AI.match=m||null;AI.msgs=[]}
  draw();el().classList.add('open');document.body.classList.add('ai-on');
  if(AI.rest==null)loadRest();
  setTimeout(()=>{if(innerWidth>700)el().querySelector('.ai-in').focus()},60);
}
function close(){const b=document.getElementById('aiBox');if(b)b.classList.remove('open');document.body.classList.remove('ai-on')}
document.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
const fab=document.createElement('button');fab.className='ai-fab';fab.setAttribute('aria-label','Assistant IA PronoClub');fab.innerHTML='🤖<small>IA</small>';
document.body.appendChild(fab);
// IA réservée à l'admin (mgdn367) et aux abonnés
window.aiOk=()=>{try{return !!session&&(String(session.pseudo||'').toLowerCase()==='mgdn367'||(state.premiumUntil||0)>Date.now())}catch(e){return false}};
const fabShow=()=>{fab.style.display=aiOk()?'':'none'};fabShow();setInterval(fabShow,1500);
// Bulle déplaçable (la position revient en bas à droite à chaque ouverture de l'appli)
let drag=null,moved=false;
const clamp=(x,y)=>{const w=fab.offsetWidth,h=fab.offsetHeight;return[Math.max(6,Math.min(innerWidth-w-6,x)),Math.max(6,Math.min(innerHeight-h-6,y))]};
fab.addEventListener('pointerdown',e=>{const r=fab.getBoundingClientRect();drag={dx:e.clientX-r.left,dy:e.clientY-r.top,sx:e.clientX,sy:e.clientY};moved=false;try{fab.setPointerCapture(e.pointerId)}catch(_){}});
fab.addEventListener('pointermove',e=>{if(!drag)return;
  if(!moved&&Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<8)return;
  moved=true;fab.classList.add('drag');const[x,y]=clamp(e.clientX-drag.dx,e.clientY-drag.dy);
  fab.style.left=x+'px';fab.style.top=y+'px';fab.style.right='auto';fab.style.bottom='auto';e.preventDefault()});
const end=()=>{if(!drag)return;drag=null;fab.classList.remove('drag');if(moved)fab.dataset.moved='1'};
fab.addEventListener('pointerup',end);fab.addEventListener('pointercancel',end);
fab.addEventListener('click',e=>{e.stopPropagation();if(moved){moved=false;return}open('')});
addEventListener('resize',()=>{if(!fab.dataset.moved)return;const r=fab.getBoundingClientRect(),[x,y]=clamp(r.left,r.top);fab.style.left=x+'px';fab.style.top=y+'px'});
const DEEP="🔮 ANALYSE PREMIUM COMPLÈTE de ce match (réponse détaillée autorisée, jusqu'à 300 mots, sections courtes avec titres en gras) :\n1) Forme et stats réelles en bref\n2) Probabilités 1 / N / 2 en %\n3) Score exact le plus probable + 2 autres scores possibles\n4) Score à la mi-temps et résultat mi-temps/fin de match\n5) Les deux équipes marquent : oui/non avec %\n6) Plus/moins de 1,5 / 2,5 / 3,5 buts avec %\n7) Buteurs les plus probables (à vérifier)\n8) Corners et cartons (estimation)\n9) Le pari le plus sûr, le pari « value » et le pari audacieux, chacun avec la cote PronoClub si disponible et un indice de confiance sur 10.";
/* ===== Page plein écran « Analyse Premium » ===== */
const ANA={cache:{}};
const ANA_Q="Fais une analyse experte de ce match en 4 parties. Chaque partie commence par une ligne « ## Titre » :\n## Forme et contexte\n## Points clés (3 à 5 puces courtes)\n## Scénario probable (déroulé du match, score exact le plus probable, score à la mi-temps)\n## Verdict (le pari le plus sûr, le pari « value » et le pari audacieux, chacun avec un indice de confiance sur 10)\nMaximum 300 mots au total. Appuie-toi sur les données [Réel] et les probabilités fournies, sans inventer de statistiques.";
function anaP(m,k,opts){
  // probabilités : modèle de scores du match si dispo, sinon cotes du marché (marge retirée)
  let P=opts.map(o=>probOf(m,o));
  if(P.some(x=>x==null)){const inv=opts.map(o=>1/oddsOf(m,k.key,o.id)),t=inv.reduce((a,b)=>a+b,0);P=inv.map(x=>x/t)}
  return P;
}
function anaTxt(p,odd){
  const pc_=Math.round(p*100),gain=odd?fo(odd):'';
  if(pc_>=75)return 'Très probable : c\'est l\'issue la plus solide du marché. Gain faible (×'+gain+'), idéal pour sécuriser un combiné.';
  if(pc_>=55)return 'Plutôt probable : le scénario favori. Bon équilibre entre sécurité et gain (×'+gain+').';
  if(pc_>=40)return 'Serré : presque une chance sur deux. Gain intéressant (×'+gain+') pour un risque raisonnable.';
  if(pc_>=20)return 'Possible mais pas favori : pari audacieux, gain ×'+gain+' si ça passe.';
  return 'Peu probable : coup de poker. Gros gain (×'+gain+') mais à petite mise.';
}
function anaMarkets(m){
  const st=status(m),open_=st==='avenir';let h='';
  for(const k of marketsOf(m)){
    let opts=k.opts(m).filter(o=>oddsOf(m,k.key,o.id)!=null);if(!opts.length)continue;
    const P=anaP(m,k,opts);let rows=opts.map((o,i)=>({o,p:P[i],odd:oddsOf(m,k.key,o.id)})).sort((a,b)=>b.p-a.p);
    if(k.cs||rows.length>8)rows=rows.slice(0,6);
    h+='<section class="an-mk"><h4>'+esc(mkTitle(k,m))+'</h4>'+rows.map((r,i)=>{const v=r.odd*r.p;
      return '<div class="an-r'+(i===0?' top':'')+'"><div class="an-l"><b>'+esc(r.o.label)+'</b>'+(i===0?'<em class="an-t">✅ Notre prono</em>':'')+(v>1.04&&r.p>=.25?'<em class="an-t v">💎 Bonne cote</em>':'')+
        '<small>'+anaTxt(r.p,r.odd)+'</small></div><div class="an-p"><strong>'+Math.round(r.p*100)+' %</strong><span class="an-bar"><i style="width:'+Math.max(3,Math.round(r.p*100))+'%"></i></span>'+
        (open_?'<button class="an-add" data-sel="'+m.id+'|'+k.key+'|'+r.o.id+'">'+fo(r.odd)+' ＋</button>':'<span class="an-c">'+fo(r.odd)+'</span>')+'</div></div>'}).join('')+'</section>';
  }
  return h||'<p class="an-vide">Pas encore de cotes pour ce match.</p>';
}
function anaAI(m,html){
  const box=document.getElementById('anAI');if(!box)return;
  if(html!=null){box.innerHTML=html;return}
  box.innerHTML=[1,2,3,4].map(()=>'<div class="an-card sk"><i></i><i></i><i></i></div>').join('')+'<p class="an-wait">🔮 L\'IA analyse le match… (jusqu\'à une minute)</p>';
}
function anaRender(text){
  const parts=String(text).split(/^\s*#{1,3}\s*/m).map(x=>x.trim()).filter(Boolean);
  if(parts.length<2)return '<div class="an-card"><div>'+md(text)+'</div></div>';
  return parts.map(p=>{const i=p.indexOf('\n'),t=i<0?p:p.slice(0,i),b=i<0?'':p.slice(i+1);
    const ic=/forme|contexte/i.test(t)?'📈':/clé|cle/i.test(t)?'🔑':/scénario|scenario/i.test(t)?'🎬':/verdict/i.test(t)?'🏁':'🔮';
    return '<div class="an-card"><h3>'+ic+' '+esc(t.replace(/\*\*/g,''))+'</h3><div>'+md(b)+'</div></div>'}).join('');
}
async function anaLoad(m,force){
  if(ANA.cache[m.id]&&!force){anaAI(m,anaRender(ANA.cache[m.id]));return}
  anaAI(m);
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),120000);
  try{
    const r=await fetch(FN,{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify({token:session.token,ctx:matchCtx(m),messages:[{role:'user',content:ANA_Q}]})});
    const j=await r.json().catch(()=>({}));clearTimeout(to);
    if(j.restant!=null)AI.rest=j.restant;
    if(!r.ok||j.error||!j.text)throw new Error(j.error||'indispo');
    ANA.cache[m.id]=j.text;if(document.getElementById('anaPg')?.dataset.id===m.id)anaAI(m,anaRender(j.text));
  }catch(e){clearTimeout(to);
    anaAI(m,'<div class="an-card err"><p>'+(e.name==='AbortError'?'⏳ L\'IA met trop de temps à répondre (elle est très demandée).':'😕 '+esc(e.message==='indispo'?'L\'IA est indisponible pour le moment.':e.message))+'</p><button class="an-retry" data-anretry="'+m.id+'">Réessayer</button></div>')}
}
function anaOpen(id){
  const m=findMatch(id);if(!m)return;
  let pg=document.getElementById('anaPg');
  if(!pg){pg=document.createElement('div');pg.id='anaPg';document.body.appendChild(pg)}
  pg.dataset.id=m.id;
  const when=new Date(m.ko).toLocaleString('fr-FR',{timeZone:'Europe/Paris',weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
  const mk0=marketsOf(m)[0],o0=mk0.opts(m).filter(o=>oddsOf(m,mk0.key,o.id)!=null),P0=o0.length?anaP(m,mk0,o0):[];
  pg.innerHTML='<div class="an-top"><button class="an-back" data-anclose="1">‹ Retour</button><span>🔮 Analyse Premium</span></div>'+
    '<div class="an-in"><div class="an-hd"><small>'+(m.flag||'')+' '+esc(m.comp||'')+' · '+esc(when)+'</small><div class="an-tm"><span>'+avatar(m.home)+'<b>'+esc(m.home)+'</b></span><em>VS</em><span>'+avatar(m.away)+'<b>'+esc(m.away)+'</b></span></div>'+
    (P0.length?'<div class="an-pr">'+o0.map((o,i)=>'<div><span>'+esc(o.label)+'</span><strong>'+Math.round(P0[i]*100)+' %</strong></div>').join('')+'</div><div class="an-st">'+o0.map((o,i)=>'<i style="flex:'+P0[i]+'"></i>').join('')+'</div>':'')+'</div>'+
    '<h2>🧠 Analyse de l\'IA</h2><div id="anAI"></div>'+
    '<h2>📊 Nos pronostics, marché par marché</h2><p class="an-note">Pour chaque marché : la chance estimée de chaque issue, la cote et notre avis. Touche une cote pour l\'ajouter au coupon.</p>'+anaMarkets(m)+
    '<p class="an-note">Les pourcentages sont des estimations à partir des statistiques du match et des cotes : rien n\'est jamais sûr. Jeu gratuit, sans argent réel.</p></div>';
  pg.classList.add('open');document.documentElement.classList.add('an-on');pg.scrollTop=0;
  anaLoad(m,false);
}
function anaClose(){const pg=document.getElementById('anaPg');if(pg)pg.classList.remove('open');document.documentElement.classList.remove('an-on')}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-anclose]')){e.preventDefault();anaClose();return}
  const r=e.target.closest('[data-anretry]');if(r){e.preventDefault();const m=findMatch(r.dataset.anretry);if(m)anaLoad(m,true);return}
  const a=e.target.closest('.an-add');if(a){setTimeout(()=>{const id=document.getElementById('anaPg')?.dataset.id;const m=id&&findMatch(id);if(m){const y=document.getElementById('anaPg').scrollTop;document.querySelectorAll('#anaPg .an-add').forEach(b=>{const[i,k,o]=b.dataset.sel.split('|');b.classList.toggle('on',typeof inSlip==='function'&&inSlip(i,k,o))});document.getElementById('anaPg').scrollTop=y}},60)}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape')anaClose()});
const anSt=document.createElement('style');anSt.textContent=`
#anaPg{position:fixed;inset:0;z-index:9000;background:#070B16;overflow-y:auto;-webkit-overflow-scrolling:touch;display:none;color:#F5F7FF}
#anaPg.open{display:block}
html.an-on,html.an-on body{overflow:hidden}
.an-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:12px;padding:12px 16px;background:rgba(10,15,31,.94);backdrop-filter:blur(8px);border-bottom:1px solid #1A2340;font-weight:800}
.an-top span{color:#E9C46A}
.an-back{background:none;border:1px solid #2b3a5e;color:#34E3A4;border-radius:20px;padding:7px 14px;font:inherit;font-weight:700;cursor:pointer}
.an-in{max-width:820px;margin:0 auto;padding:16px 16px 60px}
.an-in h2{font-size:18px;margin:26px 0 10px}
.an-hd{background:linear-gradient(135deg,#2a2208,#0B1121 65%);border:1px solid rgba(255,213,79,.35);border-radius:18px;padding:16px}
.an-hd small{color:#8C97B5}
.an-tm{display:flex;align-items:center;justify-content:space-around;gap:10px;margin:14px 0;text-align:center}
.an-tm span{display:flex;flex-direction:column;align-items:center;gap:6px;flex:1;min-width:0}
.an-tm b{font-size:16px;overflow-wrap:anywhere}.an-tm em{font-style:normal;color:#8C97B5;font-weight:800}
.an-pr{display:flex;gap:8px}.an-pr div{flex:1;text-align:center;background:#0B1121;border:1px solid #1A2340;border-radius:12px;padding:8px 4px;min-width:0}
.an-pr span{display:block;font-size:12px;color:#8C97B5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.an-pr strong{font-size:20px;color:#34E3A4}
.an-st{display:flex;height:6px;border-radius:6px;overflow:hidden;margin-top:10px;gap:2px}.an-st i{background:#34E3A4}.an-st i:nth-child(2){background:#8C97B5}.an-st i:nth-child(3){background:#ff6b6b}
#anAI{display:grid;gap:10px}
.an-card{background:#0B1121;border:1px solid #1A2340;border-radius:16px;padding:14px 16px;line-height:1.5;font-size:14.5px}
.an-card h3{margin:0 0 6px;font-size:16px;color:#E9C46A}
.an-card.err{text-align:center}.an-retry{margin-top:8px;background:#34E3A4;color:#070B16;border:0;border-radius:12px;padding:10px 18px;font:inherit;font-weight:800;cursor:pointer}
.an-card.sk i{display:block;height:12px;border-radius:6px;margin:8px 0;background:linear-gradient(90deg,#131B31,#22305a,#131B31);background-size:200% 100%;animation:anSk 1.2s linear infinite}
.an-card.sk i:first-child{width:40%;height:16px}.an-card.sk i:last-child{width:70%}
@keyframes anSk{to{background-position:-200% 0}}
.an-wait{text-align:center;color:#8C97B5;font-size:13px;margin:2px 0}
.an-note{color:#8C97B5;font-size:13px}
.an-mk{background:#0B1121;border:1px solid #1A2340;border-radius:16px;padding:12px 14px;margin:10px 0}
.an-mk h4{margin:0 0 6px;font-size:15px}
.an-r{display:flex;gap:12px;align-items:center;padding:10px 0;border-top:1px solid #131B31}
.an-r:first-of-type{border-top:0}
.an-r.top .an-l b{color:#34E3A4}
.an-l{flex:1;min-width:0}.an-l b{font-size:14.5px}.an-l small{display:block;color:#8C97B5;font-size:12.5px;line-height:1.35;margin-top:3px}
.an-t{font-style:normal;font-size:11px;font-weight:800;background:rgba(52,227,164,.15);color:#34E3A4;border-radius:10px;padding:1px 7px;margin-left:6px;white-space:nowrap}
.an-t.v{background:rgba(255,213,79,.15);color:#E9C46A}
.an-p{flex:0 0 112px;display:flex;flex-direction:column;align-items:flex-end;gap:5px}
.an-p strong{font-size:18px}
.an-bar{width:100%;height:5px;background:#131B31;border-radius:5px;overflow:hidden}.an-bar i{display:block;height:100%;background:#34E3A4;border-radius:5px}
.an-add{background:#131B31;border:1px solid #2b3a5e;color:#fff;border-radius:10px;padding:6px 10px;font:inherit;font-weight:800;font-size:13px;cursor:pointer;min-height:34px}
.an-add.on{background:#34E3A4;color:#070B16;border-color:#34E3A4}
.an-c{color:#8C97B5;font-weight:700}
@media (max-width:420px){.an-p{flex-basis:92px}.an-tm b{font-size:14px}}
`;document.head.appendChild(anSt);
window.aiAnalyse=id=>{if(!window.aiOk())return;anaOpen(id)};
window.aiOpen=open;window.aiMatchCtx=matchCtx;
})();
