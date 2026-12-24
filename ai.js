/* PronoClub — NEXUS, l'IA du club (conversation, contexte du match, page « Analyse Premium »).
   Le moteur est dans supabase/functions/nexus. */
(function(){
const FN=SB_URL+'/functions/v1/nexus';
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
  }).join('\n')+'\n(L\'utilisateur peut ouvrir un match et appuyer sur « NEXUS » pour avoir toutes les statistiques et tous les marchés.)';
}

/* ===== NEXUS : la conversation ===== */
const LOGO='<svg class="nx-l" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19V5l14 14V5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="5" cy="5" r="2.1"/><circle cx="19" cy="19" r="2.1"/></svg>';
const IC={
  liste:'<path d="M12 7v5l3 2"/><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1L3.5 8.3"/><path d="M3.5 3.8v4.5H8"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',
  mem:'<path d="M6 4h12v16l-6-4-6 4z"/>',retour:'<path d="M14.5 5.5L8 12l6.5 6.5"/>',
  env:'<path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/>',stop:'<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>',
  copie:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  refaire:'<path d="M20 12a8 8 0 1 1-2.6-5.9L20 8.5"/><path d="M20 4v4.5h-4.5"/>',
  poub:'<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7"/>'};
const ic=n=>'<svg class="nx-i" viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>';
const conv=match=>({id:null,match:match||null,titreMatch:match?match.home+' – '+match.away:'',msgs:[],busy:false,etapes:[],ctl:null});
const AI={c:conv(null),vue:'chat',liste:null,souv:null,rest:null,jeton:null,err:''};

/* Appel simple : une demande, une réponse. */
async function appel(corps,delai){
  const ac=new AbortController(),to=setTimeout(()=>ac.abort(),delai||20000);
  try{
    const r=await fetch(FN,{method:'POST',signal:ac.signal,headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify({token:session.token,...corps})});
    const j=await r.json().catch(()=>({}));
    if(!r.ok||j.error)throw Object.assign(new Error(j.error||'NEXUS est indisponible pour le moment.'),{code:j.code||'serveur',dit:true});
    return j;
  }finally{clearTimeout(to)}
}
const dire=e=>e&&e.dit?e.message:'Connexion impossible. Vérifie ta connexion et réessaie.';

/* Réponse en direct : une ligne JSON par événement. Le serveur envoie un signe de vie toutes les 2 secondes. */
async function direct(corps,ctl,recu){
  let to;const vie=()=>{clearTimeout(to);to=setTimeout(()=>ctl.abort(),30000)};vie();
  try{
    const r=await fetch(FN,{method:'POST',signal:ctl.signal,headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify({token:session.token,...corps})});
    if(!r.ok||!String(r.headers.get('content-type')).includes('ndjson')){
      const j=await r.json().catch(()=>({}));if(j.restant!=null)AI.rest=j.restant;
      throw Object.assign(new Error(j.error||'NEXUS est indisponible pour le moment.'),{code:j.code||'serveur',dit:true});
    }
    const lect=r.body.getReader(),dec=new TextDecoder();let buf='';
    for(;;){
      const{done,value}=await lect.read();if(done)break;vie();buf+=dec.decode(value,{stream:true});
      let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i);buf=buf.slice(i+1);if(l.trim()){let e=null;try{e=JSON.parse(l)}catch(_){}if(e)recu(e)}}
    }
  }finally{clearTimeout(to)}
}

/* Mise en forme : tout est d'abord neutralisé (esc), puis on n'ajoute que gras, titres, listes et liens https. */
function md(s,enDirect){
  const ligne=t=>t.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,(x,a,u)=>enDirect?a:'<a href="'+u+'" target="_blank" rel="noopener noreferrer nofollow">'+a+'</a>')
    .replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,;:!?]|$)/g,'$1<i>$2</i>').replace(/`([^`]+)`/g,'<code>$1</code>');
  let h='',l='';const fin=()=>{if(l){h+='</'+l+'>';l=''}};
  for(const brut of esc(s).split('\n')){
    const t=brut.trim();let m;
    if(!t){fin();continue}
    if((m=t.match(/^#{1,4}\s+(.+)$/))){fin();h+='<h4>'+ligne(m[1])+'</h4>';continue}
    if((m=t.match(/^[-•*]\s+(.+)$/))){if(l!=='ul'){fin();h+='<ul>';l='ul'}h+='<li>'+ligne(m[1])+'</li>';continue}
    if((m=t.match(/^(\d{1,2})[.)]\s+(.+)$/))){if(l!=='ol'){fin();h+='<ol start="'+m[1]+'">';l='ol'}h+='<li>'+ligne(m[2])+'</li>';continue}
    fin();h+='<p>'+ligne(t)+'</p>';
  }
  fin();return h;
}

function el(){
  let b=document.getElementById('aiBox');if(b)return b;
  b=document.createElement('div');b.id='aiBox';
  b.innerHTML='<div class="ai-pan nx" role="dialog" aria-modal="true" aria-label="NEXUS, l\'IA de PronoClub">'+
    '<div class="ai-hd"><button class="nx-b nx-ret" data-nx="chat" aria-label="Retour" hidden>'+ic('retour')+'</button><span class="nx-n">'+LOGO+'<b>NEXUS</b></span><span class="ai-rest"></span>'+
    '<button class="nx-b" data-nx="liste" aria-label="Conversations">'+ic('liste')+'</button><button class="nx-b" data-nx="neuf" aria-label="Nouvelle conversation">'+ic('plus')+'</button><button class="nx-b ai-x" aria-label="Fermer">'+ic('x')+'</button></div>'+
    '<div class="ai-m"></div><div class="ai-log"></div><div class="ai-chips"></div>'+
    '<form class="ai-f"><textarea class="ai-in" rows="1" maxlength="2000" placeholder="Demande à NEXUS…" aria-label="Ta question"></textarea><button class="ai-go" type="submit"></button></form>'+
    '<p class="ai-leg">Les pronostics sont des estimations. Jeu gratuit, sans argent réel.</p><p class="nx-dit" aria-live="polite"></p></div>';
  document.body.appendChild(b);
  const inp=b.querySelector('.ai-in'),haut=()=>{inp.style.height='auto';inp.style.height=Math.min(120,inp.scrollHeight+2)+'px'};
  b.addEventListener('click',e=>{
    if(e.target===b||e.target.closest('.ai-x')){close();return}
    const c=e.target.closest('[data-q]');if(c){ask(c.textContent);return}
    const a=e.target.closest('[data-nx]');if(a)agir(a.dataset.nx,a.dataset.id,a);
  });
  inp.addEventListener('input',haut);
  // Entrée envoie sur ordinateur ; sur téléphone, elle va à la ligne et le bouton envoie
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();b.querySelector('.ai-f').requestSubmit()}});
  b.querySelector('.ai-f').addEventListener('submit',e=>{e.preventDefault();if(AI.c.busy){arreter();return}const q=inp.value.trim();if(q){inp.value='';haut();ask(q)}});
  return b;
}
function chips(){
  const m=AI.c.match;
  if(m){const foot=m.sp==='foot';return[
    'Explique-moi les stats de ce match',
    'Compare '+m.home+' et '+m.away,
    foot?'Quel score exact ?':'Quel score / écart probable ?',
    foot?'Les deux équipes marquent ?':'Plus ou moins de points ?',
    ...(m.bt&&m.bt.length?['Quel buteur choisir ?']:[]),
    'Quel est le pari le plus sûr ?','Fais-moi un combiné sur ce match']}
  return['Quels sont les matchs les plus sûrs aujourd\'hui ?','Analyse mes derniers paris','Donne-moi un pronostic du jour','C\'est quoi une cote ?'];
}

/* ---------- Affichage ---------- */
const detail=e=>e.detail?'<small>'+esc(e.detail)+'</small>':'';
const domaine=s=>{try{const h=new URL(s.url).hostname.replace(/^www\./,'');return /vertexaisearch|google\./.test(h)?s.titre:h}catch(_){return s.titre}};
/* Pages consultées + recherches Google associées (Google demande de les afficher ; bac à sable, sans script). */
function web(sources,suggestions){
  const so=(sources||[]).filter(s=>/^https?:\/\//.test(s.url));
  return (so.length?'<div class="nx-so"><span>Sources</span>'+so.map(s=>'<a href="'+esc(s.url)+'" target="_blank" rel="noopener noreferrer nofollow">'+esc(domaine(s))+'</a>').join('')+'</div>':'')+
    (suggestions?'<iframe class="nx-su" title="Recherches Google associées" sandbox="allow-popups allow-popups-to-escape-sandbox" srcdoc="'+esc('<meta name="color-scheme" content="dark"><base target="_blank"><style>body{margin:0;background:transparent}</style>'+suggestions)+'"></iframe>':'');
}
function bulle(x,dernier){
  if(x.role==='user')return '<div class="ai-b u">'+esc(x.texte).replace(/\n/g,'<br>')+'</div>';
  const mt=x.meta||{},et=mt.etapes||[],err=x.statut==='erreur';
  let h='<div class="nx-r">';
  if(et.length)h+='<details class="nx-et"><summary><span>Ce que NEXUS a consulté</span></summary>'+et.map(e=>'<div class="'+(e.ok===false?'ko':'')+'"><span>'+esc(e.libelle)+'</span>'+detail(e)+'</div>').join('')+'</details>';
  if(err)h+='<div class="ai-b a err">'+esc(x.erreur||'La réponse n\'a pas pu être terminée.')+'</div>';
  else if(x.texte)h+='<div class="ai-b a">'+md(x.texte)+'</div>';
  if(x.statut==='arrete')h+='<p class="nx-ar">Réponse arrêtée</p>';
  h+=web(mt.sources,x.suggestions);
  if(!x.quota)h+='<div class="nx-ac">'+(x.texte&&!err?'<button data-nx="copier" data-id="'+x.cle+'">'+ic('copie')+'<span>Copier</span></button>':'')+(dernier?'<button data-nx="refaire">'+ic('refaire')+'<span>'+(err?'Réessayer':'Refaire')+'</span></button>':'')+'</div>';
  return h+'</div>';
}
function vif(c){
  // ce que NEXUS est en train de faire, puis le texte au fur et à mesure
  return '<div class="nx-r nx-vif" aria-busy="true">'+c.etapes.map((e,i)=>'<div class="nx-pas'+(i===c.etapes.length-1&&!c.texte?' on':'')+'"><span>'+esc(e.libelle)+'</span>'+detail(e)+'</div>').join('')+
    (c.texte?'<div class="ai-b a">'+md(c.texte,true)+'</div>':'<div class="ai-dots"><i></i><i></i><i></i></div>')+'</div>';
}
const bas=log=>log.scrollHeight-log.scrollTop-log.clientHeight<70;
let img=0;
function maj(c){ // pendant la réponse, on ne redessine que la dernière bulle, au plus une fois par image
  if(c!==AI.c||AI.vue!=='chat'||img)return;
  img=requestAnimationFrame(()=>{img=0;if(c!==AI.c||!c.busy)return;const log=el().querySelector('.ai-log'),v=log.querySelector('.nx-vif');if(!v)return;const suit=bas(log);v.outerHTML=vif(c);if(suit)log.scrollTop=log.scrollHeight});
}
function draw(garde){
  const b=el(),c=AI.c,chat=AI.vue==='chat',q=s=>b.querySelector(s);
  q('.nx-ret').hidden=chat;q('.ai-f').hidden=q('.ai-leg').hidden=!chat;
  q('.nx-n b').textContent=chat?'NEXUS':AI.vue==='liste'?'Conversations':'Mémoire';
  q('[data-nx="liste"]').hidden=!chat;q('[data-nx="neuf"]').hidden=AI.vue==='memoire';
  q('.ai-rest').textContent=chat&&AI.rest!=null?AI.rest+' question'+(AI.rest>1?'s':'')+' restante'+(AI.rest>1?'s':''):'';
  const go=q('.ai-go');go.innerHTML=ic(c.busy?'stop':'env');go.disabled=!!(c.busy&&c.stop);go.setAttribute('aria-label',c.busy?'Arrêter la réponse':'Envoyer');
  const log=q('.ai-log'),haut=log.scrollTop,mt=q('.ai-m'),ch=q('.ai-chips');
  mt.hidden=!chat||!c.titreMatch;ch.hidden=!chat||c.busy||(c.msgs.length>0&&!c.match);
  if(!chat){log.innerHTML=AI.vue==='liste'?vueListe():vueMemoire();log.scrollTop=garde?haut:0;return}
  if(c.titreMatch)mt.innerHTML='<span>'+esc(c.titreMatch)+(c.match&&c.match.comp?' <small>'+esc(c.match.comp)+'</small>':'')+'</span><button class="ai-clr" data-nx="neuf">Tous les matchs</button>';
  c.msgs.forEach((x,i)=>x.cle=i);
  log.innerHTML=(c.msgs.length?'':'<div class="nx-acc">'+LOGO+'<h3>'+(c.titreMatch?'On regarde ce match ?':'Que veux-tu savoir ?')+'</h3><p>'+(c.titreMatch?'Je connais les cotes, la forme des équipes et tous les paris proposés sur cette affiche.':'Je consulte les vrais matchs et tes paris avant de répondre. Je sépare toujours les faits de mes estimations.')+'</p></div>')+
    c.msgs.map((x,i)=>bulle(x,!c.busy&&i===c.msgs.length-1&&x.role==='assistant')).join('')+(c.busy?vif(c):'');
  log.scrollTop=garde?haut:log.scrollHeight;
  if(!ch.hidden)ch.innerHTML=chips().map(t=>'<button data-q>'+esc(t)+'</button>').join('');
}
const quand=t=>{const d=new Date(t),j=Math.floor((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5),L=window.PC_LOC||'fr-FR';return j<=0?d.toLocaleTimeString(L,{hour:'2-digit',minute:'2-digit'}):j===1?'Hier':d.toLocaleDateString(L,{day:'numeric',month:'short'})};
const vide=(t,p)=>'<div class="nx-acc"><h3>'+t+'</h3><p>'+p+'</p></div>';
const attente='<div class="ai-dots nx-att"><i></i><i></i><i></i></div>';
const probleme=v=>'<div class="nx-acc"><p>'+esc(AI.err)+'</p><button class="nx-pl" data-nx="'+v+'">Réessayer</button></div>';
function vueListe(){
  const lien='<button class="nx-mem" data-nx="memoire">'+ic('mem')+'<span>Ce que NEXUS retient de moi</span></button>';
  if(AI.err)return probleme('liste');if(!AI.liste)return attente;
  return lien+(AI.liste.length?AI.liste.map(x=>'<div class="nx-li"><button data-nx="ouvrir" data-id="'+esc(x.id)+'"><b>'+esc(x.titre)+'</b><small>'+esc([quand(x.maj),x.match&&x.match.titre].filter(Boolean).join(', '))+'</small></button><button class="nx-b" data-nx="supprimer" data-id="'+esc(x.id)+'" aria-label="Supprimer cette conversation">'+ic('poub')+'</button></div>').join('')+
    '<p class="nx-note">Une conversation sans nouveau message est effacée au bout de 90 jours.</p><button class="nx-tout" data-nx="toutsup">Supprimer toutes les conversations</button>':vide('Aucune conversation','Tes échanges avec NEXUS apparaîtront ici.'));
}
function vueMemoire(){
  if(AI.err)return probleme('memoire');if(!AI.souv)return attente;
  const s=AI.souv;
  return '<button class="nx-sw" role="switch" aria-checked="'+s.actif+'" data-nx="bascule"><span><b>Mémoire</b><small>NEXUS retient tes préférences sportives pour mieux te répondre.</small></span><i></i></button>'+
    (s.souvenirs.length?s.souvenirs.map(x=>'<div class="nx-li"><div><b>'+esc(x.texte)+'</b>'+(x.motif?'<small>'+esc(x.motif)+'</small>':'')+'</div><button class="nx-b" data-nx="oublier" data-id="'+esc(x.id)+'" aria-label="Oublier">'+ic('poub')+'</button></div>').join('')+'<button class="nx-tout" data-nx="toutoublier">Tout oublier</button>':
      vide('Rien pour le moment','Dis par exemple à NEXUS quelle équipe tu suis : il s\'en souviendra.'));
}

/* ---------- Actions ---------- */
const sur=t=>{try{return window.confirm(t)}catch(_){return true}};
function neuf(match){AI.c=conv(match);AI.vue='chat';AI.err='';draw()}
async function voir(vue){
  AI.vue=vue;AI.err='';if(vue==='liste')AI.liste=null;else AI.souv=null;draw();
  try{const j=await appel({action:vue==='liste'?'liste':'souvenirs'});if(vue==='liste')AI.liste=j.conversations||[];else AI.souv=j}catch(e){AI.err=dire(e)}
  if(AI.vue===vue)draw();
}
async function agir(a,id,bt){
  try{
    if(a==='chat'){if(AI.vue==='memoire'){voir('liste');return}AI.vue='chat';draw()}
    else if(a==='neuf')neuf(null);
    else if(a==='liste'||a==='memoire')voir(a);
    else if(a==='ouvrir')await charger(id);
    else if(a==='copier'){await navigator.clipboard.writeText(AI.c.msgs[+id].texte.replace(/\*\*/g,''));toast('Réponse copiée')}
    else if(a==='refaire')refaire();
    else if(a==='supprimer'){if(!sur('Supprimer cette conversation ?'))return;await appel({action:'supprimer',conv:id});AI.liste=AI.liste.filter(x=>x.id!==id);if(AI.c.id===id)AI.c=conv(null);draw(true)}
    else if(a==='toutsup'){if(!sur('Supprimer toutes tes conversations avec NEXUS ?'))return;await appel({action:'supprimer'});AI.liste=[];AI.c=conv(null);draw()}
    else if(a==='oublier'){await appel({action:'oublier',id:+id});AI.souv.souvenirs=AI.souv.souvenirs.filter(x=>String(x.id)!==id);draw(true)}
    else if(a==='toutoublier'){if(!sur('Effacer tout ce que NEXUS a retenu ?'))return;await appel({action:'oublier'});AI.souv.souvenirs=[];draw()}
    else if(a==='bascule'){const v=!AI.souv.actif;bt.disabled=true;await appel({action:'memoire',val:v});AI.souv.actif=v;draw(true)}
  }catch(e){if(bt)bt.disabled=false;toast(a==='copier'?'Copie impossible sur ce téléphone.':dire(e))}
}
const recuJ=j=>(j.messages||[]).map(m=>({id:m.id,role:m.role,texte:m.texte,meta:m.meta,statut:m.statut}));
async function charger(id){
  if(AI.c.id===id){AI.vue='chat';draw();return}
  const j=await appel({action:'ouvrir',conv:id}),m=j.match&&j.match.id&&typeof findMatch==='function'?findMatch(j.match.id):null,c=conv(m||null);
  c.id=j.id;c.titreMatch=j.match?j.match.titre:'';c.msgs=recuJ(j);AI.c=c;AI.vue='chat';
  if(c.msgs.length&&c.msgs[c.msgs.length-1].statut==='encours'){c.msgs.pop();c.busy=true;draw();rattraper(c)}else draw();
}
/* La connexion a coupé : la réponse continue sur le serveur, on va la rechercher. */
async function rattraper(c){
  for(let i=0;i<40;i++){
    await new Promise(r=>setTimeout(r,i?3500:1200));
    if(!session||AI.jeton!==session.token)return;
    let j;try{j=await appel({action:'ouvrir',conv:c.id})}catch(e){if(e.dit)break;continue}
    const l=recuJ(j),d=l[l.length-1];
    if(d&&d.role==='assistant'){if(d.statut!=='encours'){c.msgs=l;finir(c);return}if(d.texte.length>(c.texte||'').length){c.texte=d.texte;maj(c)}}
  }
  c.msgs.push({role:'assistant',texte:c.texte||'',statut:c.texte?'arrete':'erreur',erreur:'Connexion impossible. Vérifie ta connexion et réessaie.',meta:{}});finir(c);
}
function finir(c){c.busy=false;c.texte='';c.etapes=[];c.ctl=null;if(c===AI.c){if(AI.vue==='chat'){const log=el().querySelector('.ai-log'),suit=bas(log);draw(!suit);el().querySelector('.nx-dit').textContent='Réponse de NEXUS terminée'}}}
async function lancer(c,corps){
  c.busy=true;c.texte='';c.etapes=[];c.stop=false;c.ctl=new AbortController();if(c===AI.c){AI.vue='chat';draw()}
  let fini=false,recue=false;
  try{
    await direct({...corps,ctx:c.match?matchCtx(c.match):listCtx()},c.ctl,e=>{
      if(e.t==='debut'){recue=true;c.id=e.conv;AI.rest=e.restant;if(c.stop)arreter(c)}
      else if(e.t==='etape'){c.etapes.push(e);maj(c)}
      else if(e.t==='texte'){c.texte+=e.d;maj(c)}
      else if(e.t==='fin'){fini=true;if(e.restant!=null)AI.rest=e.restant;c.msgs.push(e.message)}
    });
    if(!fini)throw new Error('coupe');
    finir(c);
  }catch(e){
    if(fini){finir(c);return}
    if(e&&e.code==='session'){finir(c);close();if(typeof openAuth==='function'){ui.authMode='login';openAuth(e.message)}return}
    if(!e.dit&&recue){rattraper(c);return}
    c.msgs.push({role:'assistant',texte:'',statut:'erreur',erreur:dire(e),quota:e.code==='quota'||e.code==='premium',meta:{}});finir(c);
  }
}
function ask(q){
  const c=AI.c;if(c.busy)return;
  if(!session){close();if(typeof openAuth==='function'){ui.authMode='signup';openAuth('Crée ton compte gratuit pour parler à NEXUS.')}return}
  c.msgs.push({role:'user',texte:q,statut:'fini'});
  lancer(c,{action:'parler',conv:c.id,texte:q,match:c.match?{id:c.match.id,titre:c.titreMatch}:null});
}
function refaire(){
  const c=AI.c;if(c.busy||!c.msgs.length)return;
  const d=c.msgs[c.msgs.length-1];if(d.role==='assistant')c.msgs.pop();
  // Sans numéro, la question n'est jamais arrivée au serveur : on la renvoie telle quelle.
  if(c.id&&d.id)lancer(c,{action:'refaire',conv:c.id});
  else{const u=c.msgs[c.msgs.length-1];if(u)lancer(c,{action:'parler',conv:c.id,texte:u.texte,match:c.match?{id:c.match.id,titre:c.titreMatch}:null})}
}
function arreter(c){
  c=c&&c.msgs?c:AI.c;if(!c.busy)return;c.stop=true;if(c===AI.c)el().querySelector('.ai-go').disabled=true;
  if(c.id)appel({action:'arreter',conv:c.id}).catch(()=>{});
}
async function loadRest(){
  if(!session)return;
  try{const r=await rpc('assistant_restant',{p_token:session.token});if(r&&r.restant!=null){AI.rest=r.restant;draw(true)}}catch(_){}
}
let avant=null;
function open(id){if(!window.aiOk())return;
  // autre compte sur le même appareil : on repart de zéro
  if(AI.jeton!==session.token){AI.jeton=session.token;AI.c=conv(null);AI.liste=AI.souv=AI.rest=null}
  const m=id?findMatch(id):null;AI.vue='chat';AI.err='';
  // un autre match : nouvelle conversation ; la bulle, elle, rouvre la conversation en cours
  if(m?(!AI.c.match||AI.c.match.id!==m.id):(!AI.c.msgs.length&&!AI.c.busy&&!!AI.c.titreMatch))AI.c=conv(m);
  avant=document.activeElement;draw();el().classList.add('open');document.body.classList.add('ai-on');
  if(AI.rest==null)loadRest();
  setTimeout(()=>{if(innerWidth>700)el().querySelector('.ai-in').focus()},60);
}
function close(){const b=document.getElementById('aiBox');if(!b||!b.classList.contains('open'))return;b.classList.remove('open');document.body.classList.remove('ai-on');if(avant&&avant.focus&&document.contains(avant))avant.focus({preventScroll:true})}
document.addEventListener('keydown',e=>{
  const b=document.getElementById('aiBox');if(!b||!b.classList.contains('open'))return;
  if(e.key==='Escape'){close();return}
  if(e.key==='Tab'){const f=[...b.querySelectorAll('button,textarea,a[href],summary')].filter(x=>x.offsetParent&&!x.disabled);if(!f.length)return;const p=f[0],d=f[f.length-1];
    if(e.shiftKey&&document.activeElement===p){e.preventDefault();d.focus()}else if(!e.shiftKey&&document.activeElement===d){e.preventDefault();p.focus()}}
});
const fab=document.createElement('button');fab.className='ai-fab';fab.setAttribute('aria-label','Parler à NEXUS, l\'IA de PronoClub');fab.innerHTML=LOGO+'<small>NEXUS</small>';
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
  box.innerHTML=[1,2,3,4].map(()=>'<div class="an-card sk"><i></i><i></i><i></i></div>').join('')+'<p class="an-wait">🔮 NEXUS analyse le match… (jusqu\'à une minute)</p>';
}
function anaRender(j){
  const text=j.text,pied=web(j.sources,j.suggestions);
  const parts=String(text).split(/^\s*#{1,3}\s*/m).map(x=>x.trim()).filter(Boolean);
  if(parts.length<2)return '<div class="an-card"><div>'+md(text)+'</div></div>'+pied;
  return parts.map(p=>{const i=p.indexOf('\n'),t=i<0?p:p.slice(0,i),b=i<0?'':p.slice(i+1);
    const ic=/forme|contexte/i.test(t)?'📈':/clé|cle/i.test(t)?'🔑':/scénario|scenario/i.test(t)?'🎬':/verdict/i.test(t)?'🏁':'🔮';
    return '<div class="an-card"><h3>'+ic+' '+esc(t.replace(/\*\*/g,''))+'</h3><div>'+md(b)+'</div></div>'}).join('')+pied;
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
    ANA.cache[m.id]=j;if(document.getElementById('anaPg')?.dataset.id===m.id)anaAI(m,anaRender(j));
  }catch(e){clearTimeout(to);
    anaAI(m,'<div class="an-card err"><p>'+(e.name==='AbortError'?'⏳ NEXUS met trop de temps à répondre (il est très demandé).':'😕 '+esc(e.message==='indispo'?'NEXUS est indisponible pour le moment.':e.message))+'</p><button class="an-retry" data-anretry="'+m.id+'">Réessayer</button></div>')}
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
    '<h2>🧠 L\'analyse de NEXUS</h2><div id="anAI"></div>'+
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

/* NEXUS : conversation */
.ai-pan.nx{width:100%;max-width:620px;height:min(90dvh,820px)}
.nx [hidden]{display:none!important}
.nx .ai-hd{gap:2px;padding:10px 8px 10px 14px;border-bottom:1px solid var(--hair)}
.nx-n{display:flex;align-items:center;gap:9px;flex:1;min-width:0;color:var(--acc)}
.nx .nx-n b{flex:none;color:var(--text);font-size:16px;font-weight:800;letter-spacing:.02em}
.nx-l{width:24px;height:24px;fill:currentColor;flex:none}
.nx-i{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;display:block}
.nx .ai-rest{margin-right:4px;white-space:nowrap}
.nx-b{width:40px;height:40px;flex:none;display:grid;place-items:center;background:none;border:0;border-radius:12px;color:var(--text2);cursor:pointer;padding:0}
.nx-b:hover{background:var(--card3);color:var(--text)}
.nx button:focus-visible,.nx a:focus-visible,.nx summary:focus-visible,.nx textarea:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.nx .ai-log{padding:16px 14px;gap:14px;overscroll-behavior:contain}
.nx-r{display:flex;flex-direction:column;align-items:flex-start;gap:7px;max-width:100%}
html body .nx .nx-r .ai-b.a{background:none!important;border:0!important;border-radius:0!important;padding:0;max-width:100%;font-size:15px;line-height:1.55;color:var(--text)}
html body .nx .nx-r .ai-b.a.err{color:#ffb3b5;background:rgba(229,72,77,.1)!important;border-radius:14px!important;padding:10px 12px}
.nx .ai-b.u{font-size:15px}
.nx .ai-b.a>*,.an-card>div>*{margin:0 0 9px}.nx .ai-b.a>:last-child,.an-card>div>:last-child{margin-bottom:0}
.nx .ai-b.a h4,.an-card>div h4{font-size:15px;font-weight:800;margin-top:4px}
.nx .ai-b.a ul,.nx .ai-b.a ol,.an-card ul,.an-card ol{padding-left:20px}.nx .ai-b.a li+li,.an-card li+li{margin-top:5px}
.nx .ai-b.a li::marker{color:var(--acc)}
.nx .ai-b.a b{color:var(--text)}.nx .ai-b.a a,.an-card a{color:var(--acc);text-underline-offset:3px}
.nx .ai-b code{background:var(--card3);border-radius:6px;padding:1px 5px;font-size:.92em}
.nx .ai-dots{padding:6px 0}.nx-att{justify-content:center;padding:40px 0!important}
.nx .ai-dots i{background:var(--acc)}
.nx-pas,.nx-et div{display:flex;flex-wrap:wrap;gap:2px 8px;font-size:13px;color:var(--muted);line-height:1.4}
.nx-pas small,.nx-et small{font-size:13px;color:var(--muted);opacity:.85;overflow-wrap:anywhere}
.nx-pas::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--acc);opacity:.5;margin-top:6px}
.nx-pas.on{color:var(--text2)}.nx-pas.on::before{opacity:1;animation:aid 1s infinite}
.nx-et{font-size:13px;color:var(--muted)}.nx-et summary{cursor:pointer;padding:4px 0;border-radius:6px}.nx-et div{padding:3px 0 3px 14px}.nx-et .ko{text-decoration:line-through}
.nx-ar{margin:0;font-size:13px;color:var(--muted)}
.nx-so{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:12.5px;color:var(--muted)}
.nx-so a{color:var(--text2);background:var(--card2);border-radius:8px;padding:5px 9px;text-decoration:none;max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nx-so a:hover{color:var(--acc)}
.nx-su{width:100%;height:58px;border:0;border-radius:12px;background:none;color-scheme:dark}
.nx-ac{display:flex;gap:4px;margin-left:-8px}
.nx-ac button{display:flex;align-items:center;gap:6px;background:none;border:0;color:var(--muted);font:inherit;font-size:13px;min-height:36px;padding:0 8px;border-radius:10px;cursor:pointer}.nx-ac button:hover{color:var(--text);background:var(--card3)}.nx-ac .nx-i{width:16px;height:16px}
.nx-acc{margin:auto;text-align:center;max-width:330px;padding:14px 0;color:var(--text2)}
.nx-acc .nx-l{width:46px;height:46px;color:var(--acc)}.nx-acc h3{margin:12px 0 6px;font-size:20px;font-weight:800;color:var(--text)}.nx-acc p{margin:0;font-size:14.5px;line-height:1.5}
.nx .ai-chips{padding:4px 14px 8px;gap:8px}.nx .ai-chips button{min-height:38px;padding:0 14px;font-size:13.5px}
.nx .ai-f{align-items:flex-end;padding:8px 12px 4px}
.nx .ai-in{resize:none;font:inherit;font-size:16px;line-height:1.35;min-height:46px;max-height:120px;border-radius:14px;border-color:var(--hair3);background:var(--bg);color:var(--text)}
.nx .ai-in::placeholder{color:var(--muted)}
.nx .ai-go{width:46px;height:46px;min-height:46px;padding:0;display:grid;place-items:center;flex:none}.nx .ai-go .nx-i{stroke-width:2.6}
.nx-dit{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);margin:0}
.nx-li{display:flex;align-items:center;gap:4px;border-bottom:1px solid var(--hair);margin:-7px 0}
.nx-li>:first-child{flex:1;min-width:0;text-align:left;background:none;border:0;color:var(--text);font:inherit;padding:13px 4px;border-radius:10px}.nx-li>button:first-child{cursor:pointer}
.nx-li b{display:block;font-size:15px;font-weight:650;line-height:1.35;overflow-wrap:anywhere}.nx-li button b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.nx-li small{display:block;font-size:13px;color:var(--muted);margin-top:2px}
.nx-mem,.nx-sw{display:flex;align-items:center;gap:12px;width:100%;text-align:left;background:var(--card2);border:0;border-radius:16px;color:var(--text);font:inherit;font-weight:700;font-size:15px;padding:14px;cursor:pointer}.nx-mem .nx-i{color:var(--acc)}
.nx-sw span{flex:1}.nx-sw b,.nx-sw small{display:block}.nx-sw small{font-weight:500;font-size:13px;color:var(--muted);margin-top:3px;line-height:1.4}
.nx-sw>i{width:46px;height:28px;border-radius:99px;background:var(--line2);position:relative;flex:none;transition:background .18s}.nx-sw>i::after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .18s}
.nx-sw[aria-checked="true"]>i{background:var(--acc2)}.nx-sw[aria-checked="true"]>i::after{transform:translateX(18px)}
.nx-note{margin:4px 0 0;font-size:13px;color:var(--muted);line-height:1.45}
.nx-tout{align-self:flex-start;background:none;border:0;color:#ff9aa0;font:inherit;font-size:14px;font-weight:650;min-height:44px;padding:0 4px;cursor:pointer}
.nx-pl{margin-top:12px;background:var(--grad-acc);color:var(--acc-ink);border:0;border-radius:12px;min-height:44px;padding:0 18px;font:inherit;font-weight:800;cursor:pointer}
.ai-fab{color:var(--acc)}.ai-fab .nx-l{width:25px;height:25px}
@media (max-width:699px){html body .ai-pan.nx{height:94dvh;border-radius:22px 22px 0 0!important}}
@media (prefers-reduced-motion:reduce){.nx *,.nx *::before{animation:none!important;transition:none!important}}
`;document.head.appendChild(anSt);
window.aiAnalyse=id=>{if(!window.aiOk())return;anaOpen(id)};
window.aiOpen=open;window.aiMatchCtx=matchCtx;
})();
