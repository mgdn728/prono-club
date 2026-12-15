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
window.aiAnalyse=id=>{if(!window.aiOk())return;open(id);setTimeout(()=>ask(DEEP),80)};
window.aiOpen=open;window.aiMatchCtx=matchCtx;
})();
