/* PronoClub 4.0 — navigation, accueil, tableau de bord et mouvement (décembre 2026)
   Ce fichier ne contient AUCUNE règle du jeu : il lit l'état de l'appli (state, ui, LV, FIX…) et l'affiche.
   Il se branche après les fonctions d'origine (renderHeader, renderView, settle, placeBetsNow) et les appelle toujours.
   Animations : GSAP + ScrollTrigger (vendor/) et l'API Web Animations. Le ballon 3D (Three.js) n'est téléchargé
   que si l'appareil le supporte ; sinon une image fixe prend sa place. Tout s'arrête avec « réduire les animations ». */
(function(){
'use strict';
const D=document,H=D.documentElement,$id=x=>D.getElementById(x),V=$id('view');
if(!V||typeof window.renderView!=='function'||typeof window.renderHeader!=='function')return;
const VER='?v=1',RM=matchMedia('(prefers-reduced-motion: reduce)'),calme=()=>RM.matches;
const souris=matchMedia('(hover:hover) and (pointer:fine)').matches,large=()=>innerWidth>=901;
const sur=(f,d)=>{try{return f()}catch(e){return d}};
const ic=k=>'<span class="v4-ic" style="--ic:var(--ic-'+k+')"></span>';
// sur téléphone c'est <body> qui défile (app.css), sur ordinateur c'est la fenêtre
const corps=()=>getComputedStyle(H).overflowY==='hidden'&&!H.classList.contains('px-lock');
const defil=()=>Math.max(scrollY,D.body.scrollTop);
const aller=y=>(corps()?D.body:window).scrollTo({top:y,behavior:calme()?'auto':'smooth'});
const XP='cubic-bezier(.16,1,.3,1)';
// après une décoration de la page, on dit à setView() que le contenu n'a pas « vraiment » changé (sinon il redessine tout)
const propre=()=>{try{if(_vMO)_vMO.takeRecords();_vDirty=false}catch(e){}};

/* ---------- Que peut faire l'appareil ? 0 : image fixe · 1 : téléphone · 2 : ordinateur ---------- */
let _niv=null;
function niveau(){
  if(_niv!=null)return _niv;
  return _niv=sur(()=>{
    const f=lsGet('pc_v4_3d');if(f==='0')return 0;if(f==='1')return souris?2:1;
    if(calme())return 0;
    const c=navigator.connection||{};if(c.saveData||/2g/.test(c.effectiveType||''))return 0;
    if((navigator.deviceMemory||8)<3||(navigator.hardwareConcurrency||8)<4)return 0;
    const g=D.createElement('canvas').getContext('webgl2');if(!g)return 0;
    const x=g.getExtension('WEBGL_debug_renderer_info'),r=x?String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)):'',k=g.getExtension('WEBGL_lose_context');if(k)k.loseContext();
    return /swiftshader|llvmpipe|software|basic render/i.test(r)?0:souris?2:1},0);
}
const charge=src=>new Promise((ok,ko)=>{const s=D.createElement('script');s.src=src+VER;s.onload=ok;s.onerror=ko;D.head.appendChild(s)});
const gsapPret=calme()?Promise.resolve(null):charge('vendor/gsap.min.js').then(()=>charge('vendor/ScrollTrigger.min.js')).then(()=>{gsap.registerPlugin(ScrollTrigger);gsap.defaults({ease:'expo.out'});return window.gsap}).catch(()=>null);

/* ---------- Navigation ---------- */
const NOM={matchs:'Matchs',live:'Live',paris:'Mes paris',boutique:'Boutique',bj:'Jeux',chat:'Social',regles:'Règles',board:'Classements',club:'Mon Club',prog:'Progression',surv:'Le Survivant',invite:'Inviter des amis'};
const page=()=>ui.tab==='chat'&&ui.social==='board'?'board':ui.tab;
const pt=D.createElement('i');pt.className='v4-pt';pt.setAttribute('aria-hidden','true');$id('bnav').prepend(pt);
function nav(){
  const p=page();H.dataset.tab=ui.tab;
  if(ui.tab==='chat')H.dataset.soc=ui.social||'chat';else delete H.dataset.soc;
  H.classList.toggle('v4-hub',ui.tab==='matchs'&&!!ui.hub);H.classList.toggle('v4-s0',!ui.slip.length);
  const so=D.querySelector('#nav button[data-tab="chat"]');if(so&&p==='board')so.classList.remove('on');
  D.querySelectorAll('#nav2 button').forEach(b=>b.classList.toggle('on',b.dataset.nv===p));
  D.querySelectorAll('.side-n button').forEach(b=>{if(b.classList.contains('on'))b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});
  const on=D.querySelector('.side-n button.on'),I=$id('sideI');
  if(on&&on.offsetParent){I.style.setProperty('--iy',on.offsetTop+'px');I.style.setProperty('--io',1)}else I.style.setProperty('--io',0);
  const k={matchs:0,live:1,paris:2,bj:3,club:3,surv:3,chat:4,board:4}[p];pt.style.setProperty('--bi',k==null?5:k);
  $id('v4Ou').textContent=NOM[p]||'';
  const tt={bj:'Jeux',prog:'Progression',regles:'Règles',surv:'Le Survivant'}[ui.tab]||'',Tt=$id('v4T');if(Tt._t!==tt){Tt._t=tt;Tt.innerHTML=tt?'<div class="phero"><b>'+tt+'</b></div>':''}
  const S=$id('sideP');if(S){const h=mini();if(S._h!==h){S._h=h;S.innerHTML=h;barres(S)}}
}
// petite fiche du joueur (barre latérale et menu)
function mini(){
  if(!session)return '<button class="v4-btn petit sp-in" data-auth="signup" aria-label="Créer mon compte">'+ic('compte')+(large()&&innerWidth<1240?'':'<span>Créer mon compte</span>')+'</button>';
  const I=lvInfo(state.xp);
  return '<button class="sp-c" data-prof="'+esc(session.pseudo)+'" aria-label="Mon profil">'+pav(session.pseudo,myDeco())+'<div><b>'+esc(session.pseudo)+'</b><small>Niveau '+I.L+'</small><span class="xpb"><i data-v="'+(I.cur/I.need).toFixed(3)+'"></i></span></div></button>';
}
const barres=R=>requestAnimationFrame(()=>requestAnimationFrame(()=>R.querySelectorAll('[data-v]').forEach(e=>e.style.setProperty('--v',e.dataset.v))));

/* menu du téléphone : toutes les pages qui ne tiennent pas dans la barre du bas */
let avant=null;
function menu(on){
  const M=$id('v4Menu'),B=$id('bnMenu');if(on===M.classList.contains('open'))return;
  if(on){
    const T=(k,t,a,n)=>'<button '+a+' style="--k:'+(kk++)+'">'+ic(k)+'<span>'+t+'</span>'+(n?'<em>'+n+'</em>':'')+'</button>';let kk=0;
    const mi=sur(()=>missReady(),0),pr=sur(()=>premOk(),false),nx=sur(()=>aiOk(),false);
    $id('v4MenuIn').innerHTML='<div class="vm-p"></div><div class="vm-t">'+mini()+'<button class="vm-x" data-v4="ferme" aria-label="Fermer le menu">×</button></div><div class="vm-g">'+
      '<button class="vm-w" data-v4="nexus" style="--k:'+(kk++)+'">'+ic('nexus')+'<span>NEXUS IA<small>'+(nx?'Ton analyste sportif, prêt à répondre':'L\'analyste sportif des membres Premium')+'</small></span></button>'+
      T('board','Classements','data-tab="chat" data-social="board"')+T('boutique','Boutique','data-tab="boutique"')+T('prog','Progression','data-tab="prog"',mi)+
      T('club','Mon Club','data-tab="club"')+T('surv','Le Survivant','data-tab="surv"')+T('express','Prono Express','data-pxopen="1"')+
      T('amis','Amis','data-tab="chat" data-social="amis"')+T('chat','Ligues','data-tab="chat" data-social="ligues"')+T('cadeau','Inviter','data-invite="1"')+
      T('premium',pr?'Mon Premium':'Premium','data-v4="premium"')+T('cloche','Notifications','data-notifs="1"')+T('regles','Règles','data-tab="regles"')+'</div>';
    barres(M);avant=D.activeElement;M.classList.add('open');H.classList.add('px-lock');B.setAttribute('aria-expanded','true');
    setTimeout(()=>{const x=M.querySelector('.vm-x');if(x)x.focus({preventScroll:true})},80);
  }else{M.classList.remove('open');H.classList.remove('px-lock');B.setAttribute('aria-expanded','false');if(avant&&avant.focus&&D.contains(avant))avant.focus({preventScroll:true})}
}
D.addEventListener('keydown',e=>{const M=$id('v4Menu');
  if(M.classList.contains('open')){if(e.key==='Escape'){menu(false);return}
    if(e.key==='Tab'){const L=[...M.querySelectorAll('button')],a=L[0],z=L[L.length-1];if(e.shiftKey&&D.activeElement===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&D.activeElement===z){e.preventDefault();a.focus()}}}
  if((e.key==='Enter'||e.key===' ')&&e.target.classList&&e.target.classList.contains('side-b')){e.preventDefault();e.target.click()}});
// balayer vers le bas pour fermer
{let y0=null;const M=$id('v4MenuIn');M.addEventListener('touchstart',e=>{y0=M.scrollTop<=0?e.touches[0].clientY:null},{passive:true});
 M.addEventListener('touchend',e=>{if(y0!=null&&e.changedTouches[0].clientY-y0>70)menu(false);y0=null},{passive:true})}
const versMatchs=()=>{aller(V.getBoundingClientRect().top+defil()-(large()?72:62))};
D.addEventListener('click',e=>{
  if(e.target.id==='v4Menu'){menu(false);return}
  const b=e.target.closest&&e.target.closest('[data-v4]');
  if(!b){if(e.target.closest&&e.target.closest('#v4Menu button'))menu(false);return}
  const a=b.dataset.v4;
  if(a==='menu')return menu(!$id('v4Menu').classList.contains('open'));
  menu(false);
  if(a==='matchs')versMatchs();
  else if(a==='nexus'){if(sur(()=>aiOk(),false))aiOpen('');else if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit : NEXUS est ensuite inclus dans Premium.')}else if(window.premOffres)premOffres()}
  else if(a==='premium'&&window.premOffres)premOffres();
});
// déjà sur les matchs : un nouvel appui sur « Matchs » descend jusqu'à la liste
D.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#bnav [data-tab="matchs"],#nav [data-tab="matchs"]');if(b&&ui.tab==='matchs'&&!ui.hub){e.stopPropagation();e.preventDefault();if(V.getBoundingClientRect().top>140)versMatchs();else aller(0)}},true);

/* ---------- Nombres qui défilent ---------- */
const VAL={};
function compte(el,fin,key){
  const f=el.dataset.f==='o'?x=>fo(x):x=>nf(x),dep=key&&key in VAL?VAL[key]:0;if(key)VAL[key]=fin;
  if(calme()||dep===fin||D.hidden){el.textContent=f(fin);return}
  const t0=performance.now(),dur=dep?900:1300;cancelAnimationFrame(el._r);
  (function pas(t){const k=Math.min(1,(t-t0)/dur),e=1-Math.pow(1-k,4);el.textContent=f(dep+(fin-dep)*e);if(k<1&&el.isConnected)el._r=requestAnimationFrame(pas);else el.textContent=f(fin)})(t0);
}
const nombres=R=>R.querySelectorAll('[data-n]').forEach(e=>compte(e,+e.dataset.n,e.dataset.k));

/* ---------- Tableau de bord (chiffres du joueur uniquement) ---------- */
const N=(k,v,f)=>'<b data-k="'+k+'" data-n="'+(+v||0)+'"'+(f?' data-f="'+f+'"':'')+'>'+(f==='o'?fo(+v||0):nf(+v||0))+'</b>';
const EVT={noel:['Calendrier de Noël','Une case à ouvrir'],pass:['Pass de saison','Un palier à récupérer'],surv:['Le Survivant','Choisis ton équipe'],concours:['Score exact','Trouve le score du jour'],boost:['Cote boostée','Un match, une cote en plus'],combo:['Combiné du jour','Trois favoris en un geste'],event:['Événement','']};
const MOD={
  id(){const I=lvInfo(state.xp),h=new Date().getHours(),n=recupN(),s=(state.streak||{}).n||0;
    return '<button class="d4-rg" data-prof="'+esc(session.pseudo)+'" aria-label="Mon profil, niveau '+I.L+'"><svg viewBox="0 0 92 92" aria-hidden="true"><circle cx="46" cy="46" r="42"/><circle cx="46" cy="46" r="42" data-v="'+(I.cur/I.need).toFixed(3)+'"/></svg>'+pav(session.pseudo,myDeco())+'<em>'+I.L+'</em></button>'+
      '<div class="d4-hi"><small>'+(h<5||h>=18?'Bonsoir':'Bonjour')+'</small><b>'+esc(session.pseudo)+'</b><span><i style="font-style:normal">Niveau '+I.L+'</i><i style="font-style:normal">'+nf(I.cur)+' / '+nf(I.need)+' XP</i></span><i class="xpb"><i data-v="'+(I.cur/I.need).toFixed(3)+'"></i></i></div>'+
      '<div class="d4-cta">'+(n?'<button class="v4-btn petit" data-recup="1">Récupérer '+n+' bonus</button>':'')+'<button class="v4-btn petit vide" data-streak="1">Série : '+s+' jour'+(s>1?'s':'')+'</button></div>'},
  carte(){const I=lvInfo(state.xp),pr=sur(()=>premOk(),false),add=Math.min(DAILY,DAILY_CAP-state.coins);
    return '<div class="ca-h"><b>PRONO<span>CLUB</span></b><em>'+(pr?'Membre Premium':'Niveau '+I.L)+'</em></div>'+
      '<div class="ca-c">'+N('coins',state.coins)+'<small>pièces</small></div>'+
      '<div class="ca-b"><p><b>'+esc(session.pseudo)+'</b>'+(add>0?'+'+nf(add)+' pièces dans '+untilMidnight():'Plafond de '+nf(DAILY_CAP)+' pièces atteint')+'</p><button class="ca-d" data-tab="boutique" aria-label="Diamants : ouvrir la boutique">'+N('dias',state.diamonds)+' diamants</button></div>'},
  st(){const s=state.stats||{},t=(s.won||0)+(s.lost||0),L=state.bets.filter(b=>b.status==='won'||b.status==='lost').sort((a,b)=>(a.settledAt||0)-(b.settledAt||0)).slice(-10),g=L.filter(b=>b.status==='won').length;
    let f='';for(let i=0;i<10;i++){const b=L[i];f+='<i class="'+(b?b.status==='won'?'g':'':'v')+'"></i>'}
    return '<div><small>Réussite</small><b><span data-k="taux" data-n="'+(t?Math.round(s.won/t*100):0)+'">'+(t?Math.round(s.won/t*100):0)+'</span> %</b><small>'+(t?nf(s.won)+' gagné'+(s.won>1?'s':'')+' sur '+nf(t):'Aucun prono terminé')+'</small></div>'+
      '<div><small>Forme</small><div class="d4-f" role="img" aria-label="'+g+' gagnés sur les '+L.length+' derniers pronos">'+f+'</div><small>'+(L.length?g+' gagné'+(g>1?'s':'')+' sur les '+L.length+' derniers':'Tes 10 derniers pronos s\'afficheront ici')+'</small></div>'+
      '<div><small>Meilleure cote</small>'+(s.best?N('best',s.best,'o'):'<b>–</b>')+'<small>'+nf(s.earned||0)+' diamants gagnés</small></div>'},
  bets(){const L=state.bets.slice(-4).reverse();
    return '<h2>Derniers pronos<button data-tab="paris">Tout voir</button></h2>'+(L.length?'<div class="d4-l">'+L.map(b=>{const x=b.sels[0]||{},n=b.sels.length,S=b.status,sp=SPORTS[x.sp];
      const v=S==='won'||S==='cash'?'<em class="g">+'+nf(b.payout)+' '+bcur(b)+'</em>':S==='lost'?'<em class="p">Perdu</em>':S==='void'?'<em>Rendu</em>':'<em>'+fo(b.odds)+'</em>';
      return '<button data-tab="paris"><i>'+(sp?sp.ic:'🎟️')+'</i><span><b>'+esc(x.match||'')+(n>1?' +'+(n-1):'')+'</b><small>'+(S==='pending'?'En cours · ':'')+esc(n>1?b.type:(x.pick||''))+'</small></span>'+v+'</button>'}).join('')+'</div>'
      :'<p class="d4-v">Ton historique commence ici. Choisis une cote, ou laisse Prono Express te présenter les matchs un par un.<br><button class="v4-btn petit" data-pxopen="1">Lancer Prono Express</button></p>')},
  ev(){const E=sur(()=>events(),[]),R=[];
    for(const x of sur(()=>hubItems(),[])){let t,s,e='';
      if(x.id==='event'&&E.length){t=E[0].nom;s='Encore '+leftTxt(E[0].fin-Date.now())}
      else if(x.id==='defi'){const d=defiToday();t='Défi du jour';s=d?d.status==='won'?'Gagné, +'+nf(DEFI_GAIN)+' diamants':d.status==='lost'?'Raté cette fois, reviens demain':'Réponse après le match':'Gratuit, '+nf(DEFI_GAIN)+' diamants si tu as bon';if(!d)e=1}
      else if(x.id==='grille'){t='La Grille du jour';s=GR&&GR.auj&&GR.auj.cagnotte?nf(GR.auj.cagnotte)+' diamants en jeu':'Pronostique les gros matchs';if(GR&&GR.auj&&!GR.auj.moi)e=1}
      else if(EVT[x.id]){t=EVT[x.id][0];s=x.dot?EVT[x.id][1]:'Voir';e=x.dot}
      else continue;
      R.push({p:e?1:0,h:'<button data-hub="'+x.id+'"><i>'+x.ic+'</i><span><b>'+esc(t)+'</b><small>'+esc(s)+'</small></span>'+(e?'<em class="pt" title="À faire"></em>':'')+'</button>'})}
    R.sort((a,b)=>b.p-a.p);
    return '<h2>Événements<button data-hub="bonus">Tous les bonus</button></h2><div class="d4-l">'+R.slice(0,4).map(x=>x.h).join('')+'</div>'},
  nt(){const L=[],A=(i,t,s,a,n)=>L.push('<button '+a+'><i>'+ic(i)+'</i><span><b>'+t+'</b><small>'+s+'</small></span>'+(n?'<em class="n">'+n+'</em>':'')+'</button>');
    const m=sur(()=>missReady(),0),c=sur(()=>chatUnread(),0),p=state.bets.filter(b=>b.status==='pending').length,n=recupN(),dm=sur(()=>(ui.amis&&ui.amis.recues||[]).length,0);
    if(n)A('cadeau','Bonus à récupérer','Coffre, calendrier, missions','data-recup="1"',n);
    if(m)A('prog','Missions réussies','Récompense à prendre','data-tab="prog"',m);
    if(dm)A('amis','Demandes d\'amis','En attente de ta réponse','data-tab="chat" data-social="amis"',dm);
    if(p)A('paris',p>1?'Pronos en cours':'Prono en cours','Réglés dès le résultat officiel','data-tab="paris"',p);
    if(c)A('chat','Nouveaux messages','Dans le salon du club','data-tab="chat" data-social="chat"',c>99?'99+':c);
    if(sur(()=>notifSupport()&&!notifOn(),false))A('cloche','Alertes coupées','Être prévenu des résultats','data-notifs="1"');
    return '<h2>À suivre</h2>'+(L.length?'<div class="d4-l">'+L.slice(0,4).join('')+'</div>':'<p class="d4-v">Tout est à jour. Rien ne t\'attend pour le moment.</p>')}
};
const CL={id:'d4 d4-id',carte:'d4 d4-carte',st:'d4 d4-st',bets:'d4 d4-bets',ev:'d4 d4-ev',nt:'d4 d4-nt'};
function dash(){
  const B=$id('dash4');H.classList.toggle('v4-d',!!session);
  if(!session){if(B.firstChild)B.textContent='';return}
  if(ui.tab!=='matchs')return;
  if(!B.firstChild)B.innerHTML='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="v4Or" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF1C9"/><stop offset=".5" stop-color="#E9C062"/><stop offset="1" stop-color="#A8762A"/></linearGradient></defs></svg>'+Object.keys(CL).map(k=>'<div class="'+CL[k]+'" data-m="'+k+'"></div>').join('');
  for(const k in MOD){const el=B.querySelector('[data-m="'+k+'"]');let h='';try{h=MOD[k]()}catch(e){continue}
    if(el._h===h)continue;const neuf=!el._h;el._h=h;el.innerHTML=h;nombres(el);
    if(neuf)barres(el);else el.querySelectorAll('[data-v]').forEach(x=>x.style.setProperty('--v',x.dataset.v))}
  B.querySelector('.d4-carte').classList.toggle('or',sur(()=>premOk(),false));
}

/* ---------- Hero ---------- */
const hero=$id('v4Hero'),heroB=$id('heroB');let bal=null,_hm='',_hc='';
const J=lsGet('pc_v4_j')===today();if(J)hero.classList.add('court');lsSet('pc_v4_j',today());
hero.querySelectorAll('.v4h-mot>span').forEach(s=>{const t=s.textContent;s.innerHTML=[...t].map(c=>'<i>'+c+'</i>').join('');s.style.background='none'});
{const st=D.createElement('style');st.textContent='.v4h-mot:not(.trait)>span i{background:linear-gradient(176deg,#fff 26%,#BEBAB2 52%,#57534C 86%);-webkit-background-clip:text;background-clip:text;color:transparent}.v4h-mot:not(.trait)>span.or i{background:var(--grad-metal);background-size:260% 100%;background-position:var(--sh,30%) 0;-webkit-background-clip:text;background-clip:text}.v4h-mot.trait i{background:none}';D.head.appendChild(st)}
function affiche(){
  const L=Object.values(LV).filter(m=>m.lv.st==='in'&&TOP.includes(m.comp)).sort((a,b)=>compRank(a)-compRank(b));
  if(L.length)return L[0];
  return visibleMatches().filter(m=>status(m)==='avenir').sort((a,b)=>compRank(a)-compRank(b)||a.ko-b.ko)[0];
}
function heroMaj(){
  if(ui.tab!=='matchs')return;
  const c=session?'<button class="v4-btn" data-v4="matchs">Voir les matchs</button><button class="v4-btn vide" data-pxopen="1">Prono Express</button>'
    :'<button class="v4-btn" data-auth="signup">Créer mon compte gratuit</button><button class="v4-btn vide" data-v4="matchs">Voir les matchs</button>';
  if(c!==_hc){_hc=c;$id('heroC').innerHTML=c}
  if(!large())return;
  const m=sur(affiche,null);let h='';
  if(m){const lv=m.lv&&m.lv.st==='in',s=lv?m.lv.s||[0,0]:null,E=(n,i)=>'<span>'+avatar(n)+'<i>'+esc(n)+'</i></span>'+(s?'<em>'+s[i]+'</em>':'<em></em>');
    h='<button class="hm-c" data-fiche="'+esc(m.id)+'"><small><span>'+esc(m.comp)+'</span>'+(lv?'<b class="lv">En direct · '+esc(liveClock(m.lv)||'')+'</b>':'<b>Dans '+leftTxt(m.ko-Date.now())+'</b>')+'</small><div class="hm-e">'+E(m.home,0)+E(m.away,1)+'</div></button>'}
  if(h!==_hm){_hm=h;$id('heroM').innerHTML=h}
}
const vu=()=>ui.tab==='matchs'&&!D.hidden&&defil()<hero.offsetHeight;
function lecture(){if(bal)vu()?bal.joue():bal.arret()}
async function ballon(){
  const n=niveau();if(!n||bal)return;
  try{
    const m=await import('./vendor/ballon.js'+VER),c=D.createElement('canvas');heroB.appendChild(c);
    bal=m.monter(c,{particules:n===2?110:34,dpr:n===2?1.75:1.5,seg:n===2?96:64,trop(){heroB.classList.remove('gl');lsSet('pc_v4_3d','0')}});
    bal.pose(.32,.5,.12);
    new IntersectionObserver(lecture).observe(hero);D.addEventListener('visibilitychange',lecture);
    if(window.ResizeObserver)new ResizeObserver(()=>bal.taille()).observe(heroB);
    lecture();return bal;
  }catch(e){bal=null}
}
if(souris)addEventListener('pointermove',e=>{if(bal&&vu())bal.vise(e.clientX/innerWidth*2-1,e.clientY/innerHeight*2-1)},{passive:true});
// attraper le ballon à la souris pour le faire tourner
if(souris){let x=null;heroB.addEventListener('pointerdown',e=>{if(!bal)return;x=e.clientX;heroB.setPointerCapture(e.pointerId);heroB.style.cursor='grabbing'});
  heroB.addEventListener('pointermove',e=>{if(x==null)return;bal.elan((e.clientX-x)*.045);x=e.clientX});
  for(const t of['pointerup','pointercancel'])heroB.addEventListener(t,()=>{x=null;heroB.style.cursor=''});}

/* entrée en scène : lettre par lettre, la caméra s'approche, la lumière balaie le métal */
let joue0=false;
async function intro(){
  if(joue0)return;joue0=true;
  // le ballon 3D a 1,4 s pour arriver ; au-delà, l'entrée se joue avec l'image et il la remplace en fondu dès qu'il est prêt
  const B=ballon(),[g,b]=await Promise.all([gsapPret,Promise.race([B,new Promise(r=>setTimeout(r,1400))])]);
  if(b)heroB.classList.add('net','gl');else B.then(x=>{if(x)requestAnimationFrame(()=>heroB.classList.add('gl'))});
  if(!g||calme())return;
  if(ui.tab==='matchs'&&defil()<200&&!J){
    const T=g.timeline(),L=hero.querySelectorAll('.v4h-mot:not(.trait) i'),M=hero.querySelectorAll('.v4h-mot.trait i');
    T.from(L,{yPercent:115,rotationX:-80,opacity:0,transformOrigin:'50% 100%',transformPerspective:700,duration:1.25,stagger:.05,clearProps:'all'},0)
     .from(M,{opacity:0,duration:1,stagger:.04,ease:'none',clearProps:'opacity'},.75)
     .fromTo(hero,{'--sh':'120%'},{'--sh':'30%',duration:2.2},.15)
     .from('.v4h-t>*,.v4h-m',{y:26,opacity:0,duration:1,stagger:.09,clearProps:'all'},.7);
    if(b){const E=b.etat;E.light=0;T.fromTo(E,{z:9.5,spin:-2.6,env:-2.4,part:0},{z:5.2,spin:0,env:0,part:1,duration:2.3},0).to(E,{light:1,duration:1.3,ease:'power2.out'},.1).fromTo(E,{glow:1.6},{glow:0,duration:2,ease:'power2.out'},.3)}
    else T.from(heroB,{scale:1.35,opacity:0,rotation:-24,duration:1.7,clearProps:'all'},0);
  }
  // au défilement : le titre et le ballon s'éloignent à des vitesses différentes
  const S=g.timeline({defaults:{ease:'none'},scrollTrigger:{trigger:hero,scroller:corps()?D.body:undefined,start:'top top',end:'bottom top',scrub:.5}});
  S.to(hero.querySelector('.v4h-mot:not(.trait)'),{y:()=>-hero.offsetHeight*.05,scale:.96,transformOrigin:'0 0'},0).to(hero.querySelector('.v4h-mot.trait'),{y:()=>-hero.offsetHeight*.17,opacity:.2,scale:.96,transformOrigin:'0 0'},0)
   .to(heroB,{y:()=>hero.offsetHeight*.2,scale:1.1},0).to('.v4h-t',{y:-40,opacity:.1},0);
  if(b)S.to(b.etat,{x:0,env:1.3,vit:3.2},0);
}

/* ---------- Mouvement : pages, cartes, titres ---------- */
const CARTES='.mc,.fc,.bet,.stat,.brow,.item,.ml-c,.px-hero,.gx-hero,.gx-t,.gm-c,.rep-info,.wprize,.lv-mini,.ms,.bd,.phero span,.card,.toolbar,.sports';
const anim=(e,k,o)=>e.animate(k,Object.assign({duration:700,easing:XP,fill:'backwards'},o));
let io=null;
function entree(){
  if(calme()||!V.animate)return;
  if(io)io.disconnect();let n=0;const H0=innerHeight,L=[...V.querySelectorAll(CARTES)].slice(0,120);
  const jouer=(e,i)=>anim(e,[{opacity:0,transform:'translateY(26px)'},{opacity:1,transform:'none'}],{delay:Math.min(i,9)*45,duration:750});
  io=new IntersectionObserver(R=>{let i=0;for(const r of R)if(r.isIntersecting){io.unobserve(r.target);if(r.target.isConnected)jouer(r.target,i++)}});
  for(const e of L){const t=e.getBoundingClientRect().top;if(t<H0)jouer(e,n++);else io.observe(e)}
  const T=D.querySelector('#v4T .phero>b')||V.querySelector('.phero>b');if(T&&!T.firstElementChild)lettres(T);
}
function lettres(T){
  if(window.PC_TR)PC_TR(T);
  const t=T.textContent;if(t.length>26)return;
  T.setAttribute('aria-label',t);T.innerHTML=t.split(/(\s+)/).map(m=>/^\s*$/.test(m)?m:'<span class="mt">'+[...m].map(c=>'<i>'+esc(c)+'</i>').join('')+'</span>').join('');propre();
  const L=[...T.querySelectorAll('i')];let a=null;L.forEach((e,i)=>{a=anim(e,[{opacity:0,transform:'translateY(.7em) rotateX(-75deg)'},{opacity:1,transform:'none'}],{delay:i*32,duration:950})});
  if(a)a.finished.then(()=>{if(T.isConnected){T.textContent=t;propre()}}).catch(()=>{});
}
// classement : les lignes glissent vers leur nouvelle place, avec les places gagnées ou perdues depuis le dernier jour
let posB=null;
function classement(){
  const B=V.querySelector('.board');if(!B){posB=null;return}
  const L=[...B.querySelectorAll('.brow[data-prof]')],k=ui.boardMode||'x';
  if(posB&&posB.k===k&&!calme())for(const e of L){const y=posB.y[e.dataset.prof];if(y!=null&&Math.abs(y-e.offsetTop)>4)anim(e,[{transform:'translateY('+(y-e.offsetTop)+'px)'},{transform:'none'}],{duration:900})}
  posB={k,y:{}};for(const e of L)posB.y[e.dataset.prof]=e.offsetTop;
  if(B.dataset.v4||!L.length)return;B.dataset.v4=1;
  const R={};for(const e of L){const m=/\br(\d+)\b/.exec(e.className);if(m)R[e.dataset.prof]=+m[1]}
  let S=sur(()=>JSON.parse(lsGet('pc_rg_'+k)||'null'),null);
  if(!S||S.d!==today()){S={d:today(),r:R,p:S?S.r:null};lsSet('pc_rg_'+k,JSON.stringify(S))}
  if(S.p)for(const e of L){const a=S.p[e.dataset.prof],b=R[e.dataset.prof];if(!a||!b||a===b)continue;const x=D.createElement('em');x.className='rg-d '+(b<a?'up':'dn');x.textContent=(b<a?'▲':'▼')+Math.abs(a-b);x.title='Depuis ta dernière visite';const rk=e.querySelector('.rk');if(rk)rk.appendChild(x)}
  propre();
}

/* ---------- Direct : le score change, la carte réagit (uniquement sur un vrai changement de score) ---------- */
const SC={};
const BUT=new Set(['foot','hockey','hand','fhk','wpolo']);
function scores(){
  const C=[];for(const id in LV){const m=LV[id],s=(m.lv&&m.lv.s||[0,0]).join('-'),p=SC[id];if(p!=null&&p!==s&&m.lv.st==='in')C.push([m,p.split('-').map(Number),m.lv.s]);SC[id]=s}
  if(C.length)requestAnimationFrame(()=>C.slice(0,4).forEach(x=>scoreFx(...x)));
}
function scoreFx(m,a,b){
  if(calme()||D.hidden)return;
  const i=+b[0]>a[0]?0:+b[1]>a[1]?1:-1;if(i<0)return;
  let el=null;for(const e of V.querySelectorAll('[data-open],[data-fiche]'))if(e.dataset.open===m.id||e.dataset.fiche===m.id){el=e.closest('.mc')||e;break}
  if(!el)return;const r=el.getBoundingClientRect(),n=el.querySelectorAll('.mc-t .sc')[i];
  if(n)n.animate([{transform:'translateY(-70%) scale(1.5)',opacity:0},{transform:'none',opacity:1}],{duration:700,easing:XP});
  if(r.bottom<0||r.top>innerHeight)return;
  if(BUT.has(m.sp)){const d=D.createElement('div');d.className='v4-but';d.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px;height:'+Math.min(r.height,150)+'px';
    d.innerHTML='<span>BUT !</span><small>'+esc(i?m.away:m.home)+'<br>'+b[0]+' – '+b[1]+'</small>';D.body.appendChild(d);
    d.animate([{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0 0 0)',offset:.16},{clipPath:'inset(0 0 0 0)',offset:.84},{clipPath:'inset(0 0 0 100%)'}],{duration:2300,easing:'cubic-bezier(.7,0,.2,1)'}).onfinish=()=>d.remove()}
}

/* ---------- Pronostics : validation, gain, perte ---------- */
// des pièces dorées volent d'un point à l'autre
function pieces(de,vers,n){
  if(calme()||!de||!vers||D.hidden)return;const a=de.getBoundingClientRect(),b=vers.getBoundingClientRect();if(!b.width||!a.width)return;
  const x0=a.left+a.width/2,y0=a.top+a.height/2,x1=b.left+14,y1=b.top+b.height/2;
  for(let i=0;i<n;i++){const p=D.createElement('i');p.className='v4-pc';D.body.appendChild(p);const mx=x0+(x1-x0)*.4+(Math.random()-.5)*240,my=Math.min(y0,y1)+Math.random()*120-20;
    p.animate([{transform:'translate('+x0+'px,'+y0+'px) scale(.3) rotateY(0)',opacity:0},{transform:'translate('+mx+'px,'+my+'px) scale(1.1) rotateY(540deg)',opacity:1,offset:.45},{transform:'translate('+x1+'px,'+y1+'px) scale(.5) rotateY(1080deg)',opacity:.9}],{duration:950+Math.random()*350,delay:i*45,easing:'cubic-bezier(.45,.05,.3,1)',fill:'both'}).onfinish=()=>p.remove()}
}
// un ticket pour tout ce qui vient d'être validé (un combiné, ou plusieurs paris simples)
const ticket=B=>{const b=B[0],un=B.length===1,L=un?b.sels||[]:B.map(x=>x.sels[0]),mise=B.reduce((a,x)=>a+x.stake,0),gain=B.reduce((a,x)=>a+x.stake*x.odds,0);
  return '<div class="tk"><div class="tk-h"><b>PRONO<span>CLUB</span></b><small>'+esc(un?b.type:B.length+' paris simples')+'</small></div>'+L.slice(0,3).map(x=>'<div class="tk-l"><span><b>'+esc(x.pick)+'</b><small>'+esc(x.match)+'</small></span><em>'+fo(x.odds)+'</em></div>').join('')+(L.length>3?'<p>et '+(L.length-3)+' autre'+(L.length>4?'s':'')+'</p>':'')+
  '<div class="tk-f"><span>Mise<b>'+nf(mise)+'</b></span>'+(un?'<span>Cote<b>'+fo(b.odds)+'</b></span>':'')+'<span>Gain possible<b>'+nf(gain)+'</b></span></div><i class="tk-t">Validé</i></div>'};
const P0=window.placeBetsNow;
if(typeof P0==='function')window.placeBetsNow=placeBetsNow=function(){
  const n=state.bets.length,r=P0.apply(this,arguments);
  sur(()=>{if(state.bets.length<=n)return;const b=state.bets.slice(n),B=$id('popBox'),i=B&&B.querySelector('.pop-ic');
    if(i&&/valid|confirm|placed/i.test((B.querySelector('h3')||{}).textContent||'')){const w=D.createElement('div');w.innerHTML=ticket(b);i.replaceWith(w.firstChild);pieces($id('coins'),B.querySelector('.tk'),9)}});
  return r};
const S0=window.settle;
if(typeof S0==='function')window.settle=settle=function(){
  const av=new Set(state.bets.filter(b=>b.status==='pending').map(b=>b.id)),dit=window.toast;let r;
  // la carte de résultat remplace l'ancien message « Pari gagné » : on n'annonce pas deux fois le même gain
  window.toast=toast=function(m){if(!/^🎉 Pari gagné/.test(String(m)))return dit.apply(this,arguments)};
  try{r=S0.apply(this,arguments)}finally{window.toast=toast=dit}
  if(av.size)sur(()=>{const F=state.bets.filter(b=>av.has(b.id)&&(b.status==='won'||b.status==='lost'));if(F.length)setTimeout(()=>resultat(F),500)});
  return r};
let resT=0;
function resultat(F){
  const g=F.filter(b=>b.status==='won'),p=F.filter(b=>b.status==='lost');let o=$id('v4Res');if(o)o.remove();
  o=D.createElement('div');o.id='v4Res';o.className='v4-res '+(g.length?'g':'p');o.setAttribute('role','status');
  const d=g.length?g:p,b=d[0],x=b.sels[0]||{},m=sur(()=>findMatch(x.matchId),null),sc=m&&m.s?' · '+esc(scoreTxt(m)):'',tot=g.reduce((a,z)=>a+(z.payout||0),0),mm=g.every(z=>bcur(z)===bcur(g[0]));
  o.innerHTML='<span class="rs-i">'+(g.length?'<img src="img/ballon.webp" alt="" width="54" height="54">':ic('paris'))+'</span><span class="rs-t"><b>'+(g.length?(g.length>1?g.length+' pronos gagnés':'Prono gagné'):(p.length>1?p.length+' pronos perdus':'Prono perdu'))+'</b><small>'+(g.length&&p.length?p.length+' perdu'+(p.length>1?'s':'')+' en même temps':d.length>1?'Le détail est dans Mes paris':esc(x.match||'')+sc)+'</small></span>'+
    (g.length&&mm?'<em>+'+nf(tot)+' '+bcur(g[0])+'</em>':'<button data-tab="paris">Voir</button>');
  D.body.appendChild(o);if(g.length)pieces(o,$id(bcur(g[0])==='🪙'?'coins':'dias'),12);
  clearTimeout(resT);resT=setTimeout(()=>{o.classList.add('out');setTimeout(()=>o.remove(),500)},g.length?5200:4600);
  o.addEventListener('click',()=>{o.classList.add('out');setTimeout(()=>o.remove(),400)});
}

/* ---------- Souris : cartes en relief, boutons aimantés, curseur, lumière ---------- */
if(souris&&!calme()){
  const TILT='.d4-carte,.fc,.item,.hm-c,.gx-t,.pfpr,.brow.r1,.brow.r2,.brow.r3',AIM='.v4-btn,.vm-x,.side-b,.gx-hero button,.ai-go';
  let T=null,A=null;
  const lache=(e,p)=>{if(!e)return;const a=e.animate({transform:p?'perspective(900px) rotateX(0) rotateY(0)':'translate(0,0)'},{duration:600,easing:XP,fill:'forwards'});a.onfinish=()=>e.getAnimations().forEach(x=>{if(!(x instanceof CSSAnimation)&&!(x instanceof CSSTransition))x.cancel()})};
  const cur=D.createElement('div'),lum=D.createElement('div');cur.id='v4Cur';lum.id='v4Lum';D.body.append(lum,cur);
  let x=innerWidth/2,y=innerHeight/2,cx=x,cy=y,lx=x,ly=y,raf=0;
  const boucle=()=>{cx+=(x-cx)*.24;cy+=(y-cy)*.24;lx+=(x-lx)*.07;ly+=(y-ly)*.07;cur.style.transform='translate('+cx.toFixed(1)+'px,'+cy.toFixed(1)+'px)';lum.style.transform='translate('+lx.toFixed(1)+'px,'+ly.toFixed(1)+'px)';
    raf=Math.abs(x-lx)+Math.abs(y-ly)>.6?requestAnimationFrame(boucle):0};
  addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;x=e.clientX;y=e.clientY;if(!raf)raf=requestAnimationFrame(boucle);
    const c=e.target.closest?e.target:null;if(!c)return;cur.className='on'+(c.closest('button,a,[role=button],[data-prof],summary,label')?' act':c.closest('input,textarea')?' txt':'');
    const t=c.closest(TILT);if(T&&T!==t){lache(T,1);T=null}
    if(t){T=t;const r=t.getBoundingClientRect(),k=r.width>420?5:9,a=((e.clientX-r.left)/r.width-.5)*k,b=((e.clientY-r.top)/r.height-.5)*-k;t.animate({transform:'perspective(900px) rotateX('+b.toFixed(2)+'deg) rotateY('+a.toFixed(2)+'deg)'},{duration:320,easing:'ease-out',fill:'forwards'})}
    const m=c.closest(AIM);if(A&&A!==m){lache(A);A=null}
    if(m){A=m;const r=m.getBoundingClientRect();m.animate({transform:'translate('+((e.clientX-r.left-r.width/2)*.2).toFixed(1)+'px,'+((e.clientY-r.top-r.height/2)*.3).toFixed(1)+'px)'},{duration:260,easing:'ease-out',fill:'forwards'})}
  },{passive:true});
  D.addEventListener('pointerleave',()=>{cur.className='';lache(T,1);lache(A);T=A=null});
  addEventListener('pointerdown',()=>cur.classList.add('bas'));addEventListener('pointerup',()=>cur.classList.remove('bas'));
}

/* ---------- Branchements ---------- */
let cle='';
const clef=()=>[ui.tab,ui.tab==='chat'?ui.social+(ui.social==='board'?ui.boardMode:''):'',ui.tab==='paris'?ui.betFilter:'',ui.tab==='bj'?ui.bjView||'':'',ui.tab==='matchs'?(ui.hub||'')+ui.sport+ui.comp:''].join('|');
const H0=window.renderHeader;
window.renderHeader=renderHeader=function(){const r=H0.apply(this,arguments);sur(nav);sur(dash);sur(heroMaj);sur(scores);return r};
const R0=window.renderView;
window.renderView=renderView=function(){
  const r=R0.apply(this,arguments),k=clef(),neuf=k!==cle;cle=k;
  sur(nav);sur(dash);sur(heroMaj);sur(classement);
  if(neuf){sur(entree);lecture();if(window.ScrollTrigger)setTimeout(()=>ScrollTrigger.refresh(),60)}
  return r};
let _sT=0;
D.addEventListener('scroll',e=>{if((e.target!==D&&e.target!==D.body)||_sT)return;_sT=requestAnimationFrame(()=>{_sT=0;const y=defil();H.classList.toggle('v4-sc',y>40);$id('v4Ou').classList.toggle('on',y>(ui.tab==='matchs'?hero.offsetHeight-60:150));lecture()})},{passive:true,capture:true});
addEventListener('resize',()=>{sur(nav);sur(heroMaj)});
setInterval(()=>{if(!D.hidden&&ui.tab==='matchs'){sur(dash);sur(heroMaj)}},30000);
renderHeader();sur(()=>{cle=clef();classement()});
if(D.fonts&&D.fonts.ready)D.fonts.ready.then(()=>sur(nav));
if(window.__sp0)intro();else{addEventListener('pc:pret',intro,{once:true});setTimeout(intro,4500)}
window.PCv4={menu,niveau,resultat,scoreFx,get ballon(){return bal}};
})();
