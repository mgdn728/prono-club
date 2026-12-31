/* PronoClub — État du joueur et sauvegarde, coupon et paris, décorations, fenêtres, fil d'activité. Fichier 3/10 de l'appli (ancien app.js, découpé le 24/12/2026 : même ordre, scripts classiques qui partagent leurs variables). */
/* ---------- État & sauvegarde ---------- */
function fresh(){return{v:2,eco:ECO,updated:0,day:today(),coins:DAILY,diamonds:0,bets:[],inv:{boost:0,shield:0},owned:[],title:null,theme:null,nameFx:null,frame:null,stats:{won:0,lost:0,earned:0,best:0},streak:{n:0,last:null},week:{id:weekId(),earned:0},defis:[]}}
let state=fresh();
const ui={tab:'matchs',sport:'all',comp:'all',open:null,slip:[],mode:'simple',stakes:{},combi:100,boost:false,shield:false,betFilter:'pending',authMode:'login',board:null,boards:{week:null,all:null},boardMode:'rep',social:'chat',chatDraft:'',ligues:null,ligue:null,ligueBoard:null,filleuls:0};
const LS_SESSION='pronoclub_session';
let session=null,writing=false,pending=false,saveTimer=null,synced=false;
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
ui.pay=lsGet('pc_pay')==='c'?'c':'d';
// déménagement depuis l'ancienne adresse (mgdn728.github.io/pronoclub) : on garde le joueur connecté
(function(){try{const q=new URLSearchParams(location.search),m=q.get('mig');if(!m)return;
  const o=JSON.parse(decodeURIComponent(escape(atob(m.replace(/-/g,'+').replace(/_/g,'/')))));
  if(o&&o.s&&o.s.pseudo&&o.s.token&&!lsGet(LS_SESSION))lsSet(LS_SESSION,JSON.stringify(o.s));
  if(o&&o.p&&/^[A-Za-z0-9_.-]{3,20}$/.test(o.p)&&!lsGet('pc_parrain'))lsSet('pc_parrain',o.p);
  q.delete('mig');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}catch(e){}})();
try{session=JSON.parse(lsGet(LS_SESSION)||'null')}catch(e){}
(function(){try{const q=new URLSearchParams(location.search),p=q.get('p'),l=q.get('l');
  if(p&&/^[A-Za-z0-9_.-]{3,20}$/.test(p)&&!(session&&session.pseudo.toLowerCase()===p.toLowerCase()))lsSet('pc_parrain',p);
  if(l&&/^[A-Za-z0-9]{6}$/.test(l))lsSet('pc_ligue',l.toUpperCase());
  if(q.has('paris'))ui.tab='paris';
  if(q.has('grille')){ui.tab='matchs';ui.grOpen=1}
  const tb=q.get('tab');if(['surv','club','bj','matchs','live','paris','chat','boutique'].includes(tb))ui.tab=tb;
  if(q.has('chat')){ui.tab='chat';ui.social='chat'}
  if(q.has('amis')){ui.tab='chat';ui.social='amis';const ap=q.get('amis');if(ap)ui.mpStart=ap}
  if(q.has('ligues')){ui.tab='chat';ui.social='ligues'}
  if(q.has('duels')){ui.tab='chat';ui.social='amis'}
  if(q.has('fil')){ui.tab='chat';ui.social='fil'}
  if(q.has('jeux'))ui.tab='bj';
  if(q.has('classement')){ui.tab='chat';ui.social='board'}
  if(q.has('experts')){ui.tab='chat';ui.social='experts'}
  if(q.has('live'))ui.tab='live';
  if(q.has('notif'))setTimeout(()=>{try{sessionStorage.setItem('pc_land','1');landingClose()}catch(e){}if(session)openNotifs()},1500);
  window.__q0=location.search;if(location.search)history.replaceState(null,'',location.pathname)}catch(e){}})();
if(session){try{const s=lsGet('pronoclub_state_'+session.pseudo.toLowerCase());if(s)state=Object.assign(fresh(),JSON.parse(s))}catch(e){}}

/* --- Supabase : comptes, sauvegarde, classement --- */
async function rpc(fn,args){
  const r=await fetch(SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'apikey':SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(args||{})});
  const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(e){}
  if(!r.ok){const e=new Error((data&&data.message)||('Erreur '+r.status));e.code=data&&data.message;
    // compte suspendu (faux parrainage) : on ferme la session partout avec le bon message
    if(e.code==='banni'&&session)setTimeout(()=>{if(session)logout(ERR.banni)},0);
    throw e}
  return data;
}
const ERR={pseudo_invalide:'Pseudo : 3 à 20 caractères (lettres, chiffres, _ . -).',mdp_court:'Le mot de passe doit faire au moins 6 caractères.',pseudo_pris:'Ce pseudo est déjà pris.',identifiants:'Pseudo, e-mail ou mot de passe incorrect.',trop_de_tentatives:'Trop de tentatives : réessaie dans 15 minutes.',email_invalide:'Adresse e-mail invalide.',email_pris:'Cette adresse e-mail est déjà utilisée par un autre compte.',session:'Session expirée, reconnectez-vous.',banni:'Ce compte est suspendu. Si c\'est une erreur, écris-nous depuis la page Contact.',sans_bonus:'🎁 Compte créé ! Pas de bonus de parrainage : tu utilises la même connexion internet que ton parrain. Tu peux jouer normalement.'};
function save(){
  if(!session||!synced)return;
  state.updated=Date.now();
  if(session)lsSet('pronoclub_state_'+session.pseudo.toLowerCase(),JSON.stringify(state));
  clearTimeout(saveTimer);saveTimer=setTimeout(pushRemote,1200);
}
async function pushRemote(){
  if(!session)return;
  if(writing){pending=true;return}
  writing=true;
  try{const r=await rpc('sauver',{p_token:session.token,p_etat:state});
    // le serveur renvoie les gains corrigés quand une hausse n'était pas justifiée par des paris vérifiés
    if(r&&typeof r==='object'){if(typeof r.earned==='number'&&state.stats)state.stats.earned=r.earned;if(typeof r.week==='number'&&state.week)state.week.earned=r.week;if(typeof r.month==='number'&&state.month)state.month.earned=r.month}}
  catch(e){if(e.code==='session')logout(ERR.session);else if(e.code==='eco'||e.code==='mise_trop_haute'){writing=false;synced=false;refreshFromServer();return}}
  writing=false;
  if(pending){pending=false;pushRemote()}
}
async function startSession(res){
  session={token:res.token,pseudo:res.pseudo};
  // même connexion internet que le parrain : le compte est créé normalement, seulement sans bonus de parrainage
  if(res.parrainage_refuse)setTimeout(()=>toast(ERR.sans_bonus,7000),1500);
  lsSet(LS_SESSION,JSON.stringify(session));
  state=res.etat?Object.assign(fresh(),res.etat):fresh();
  synced=true;
  closeAuth();tick(true);loadFixtures();setTimeout(notifResync,3000);setTimeout(notifAsk,6000);
  toast('👋 Bienvenue '+session.pseudo+' !');
  afterLogin();
}
// Annonce unique de la nouvelle économie (joueurs dont le compte a été remis à zéro le 24 déc. 2026)
function ecoNews(){try{if(!session||!state.eco_reset)return;const k='pc_eco2_'+session.pseudo.toLowerCase();if(lsGet(k))return;lsSet(k,'1');
  popup('<div class="pop-ic big">🆕</div><h3>Nouvelle saison : tout le monde repart à égalité</h3>'+
   '<p style="text-align:left">🪙 <b>'+nf(DAILY)+' pièces pour tout le monde</b> et 0 💎 : les classements repartent de zéro.<br>'+
   '⚖️ <b>Mise maximum '+nf(BET_MAX)+' pièces par pari</b> et '+nf(BET_DAY)+' par jour sur les matchs : c\'est le meilleur pronostiqueur qui gagne, pas le plus riche.<br>'+
   '🛍️ <b>Boutique à petits prix</b> : bonus dès 3 000 💎, pseudo doré à 50 000 💎.<br>'+
   '🎒 Tes objets achetés sont gardés.</p>'+
   '<div class="pop-btns"><button class="pbtn" data-popclose="1">C\'est parti !</button></div>')}catch(e){}}
async function afterLogin(){
  setTimeout(ecoNews,1500);
  await claimBonus();claimGifts();pkPoll();grLoad();
  const lc=lsGet('pc_ligue');
  if(lc&&session){try{const r=await rpc('ligue_rejoindre',{p_token:session.token,p_code:lc});lsSet('pc_ligue',null);ui.ligues=null;
    popup('<div class="pop-ic big">👥</div><h3>Bienvenue dans la ligue</h3><p>Vous avez rejoint <b>'+esc(r.nom)+'</b>. Retrouvez son classement dans l\'onglet Social.</p><div class="pop-btns"><button class="pbtn" data-tab="chat" data-social="ligues" data-ligue="'+esc(r.code)+'">Voir la ligue</button></div>')}
    catch(e){if(e.code==='code_inconnu'||e.code==='ligue_pleine'||e.code==='trop_de_ligues'){lsSet('pc_ligue',null);toast(LG_ERR[e.code])}}}
}
async function claimBonus(){
  if(!session||!synced)return;
  try{const r=await rpc('bonus_recuperer',{p_token:session.token});if(!r)return;const f0=ui.filleuls;ui.filleuls=r.filleuls||0;checkParrain();if(f0!==ui.filleuls&&(ui.tab==='matchs'||ui.tab==='invite'))renderView();
    if(r.bonus>0||r.dia>0){state.coins+=r.bonus||0;state.diamonds+=r.dia||0;save();renderAll();
      celebrate('🎁',r.dia>0&&!(r.bonus>0)?'Récompense reçue !':'Bonus reçu !','<b>'+[r.bonus>0?'+'+nf(r.bonus)+' pièces':'',r.dia>0?'+'+nf(r.dia)+' 💎':''].filter(Boolean).join(' et ')+'</b> pour toi (cadeau de retour, parrainage, Grille du jour ou vente au marché). Bravo !')}}catch(e){}
}
async function refreshFromServer(){
  if(!session)return;
  try{const res=await rpc('charger',{p_token:session.token});
    if(res&&res.etat&&(!synced||(res.etat.updated||0)>(state.updated||0)))state=Object.assign(fresh(),res.etat);
    const first=!synced;synced=true;
    if(first&&!(res&&res.etat))save();
    tick(false);
    if(first)afterLogin();
  }catch(e){if(e.code==='session')logout(ERR.session)}
}
function logout(msg){
  session=null;synced=false;lsSet(LS_SESSION,null);state=fresh();ui.slip=[];ui.ligues=null;ui.ligue=null;ui.filleuls=0;ui.amis=null;
  try{if(mp.open)closeMp();if(profOpen)closeProfil();if(pk.open)pkClose();clearInterval(pk.watch);pk.watch=null;pk.sent=null;pk.invId=null}catch(e){}
  renderAll();openAuth(msg);
}
function weekPrizeBox(){
  const P=ui.podium,m=['🥇','🥈','🥉'];
  return '<div class="wprize"><b>🎁 Récompenses de fin de semaine</b><div class="wp-row">'+WEEK_PRIZE.map((v,i)=>'<span class="p'+(i+1)+'">'+m[i]+' '+nf(v)+' 🪙</span>').join('')+'</div><small>Versées automatiquement chaque lundi aux 3 premiers de la semaine.</small>'+
    (Array.isArray(P)&&P.length?'<div class="wp-last">Semaine dernière : '+P.map(x=>m[x.rang-1]+' <b data-prof="'+esc(x.pseudo)+'" role="button">'+esc(x.pseudo)+'</b>').join(' · ')+'</div>':'')+'</div>'}
async function loadPodium(){try{ui.podium=await rpc('podium_semaine',{})}catch(e){ui.podium=null}if(ui.tab==='chat'&&ui.social==='board'&&ui.boardMode==='week')renderView()}
let weekClaiming=false;
async function claimWeek(){
  if(!session||!synced||weekClaiming)return;weekClaiming=true;
  try{const r=await rpc('recompenses_recevoir',{p_token:session.token});
    if(Array.isArray(r)&&r.length){const tot=r.reduce((a,x)=>a+(x.montant||0),0);state.coins+=tot;unlockBadge('podium');save();clearTimeout(saveTimer);pushRemote();renderAll();
      celebrate('🏆','Récompense de la semaine',r.map(x=>'Vous avez fini <b>'+(x.rang===1?'1er':x.rang+'e')+'</b> du classement de la semaine : <b>+'+nf(x.montant)+' pièces</b> !').join('<br>'))}}
  catch(e){}
  weekClaiming=false;claimMore()}
// Classement de la semaine entre amis (le joueur + ses amis acceptés) ; met aussi à jour la carte de l'accueil
async function loadAmisBoard(){
  if(!session){ui.boards.amis=[];return}
  try{ui.boards.amis=await rpc('classement_amis',{p_token:session.token})||[]}catch(e){ui.boards.amis=isMissingFn(e)?'off':'err'}
  const el=document.getElementById('amisCard');if(el)el.innerHTML=amisCardIn();
}
async function loadBoard(){
  const mode=ui.boardMode;if(mode==='week'&&ui.podium===undefined){ui.podium=null;loadPodium()}
  if(mode==='rep'){try{ui.boards.rep=await rpc('classement_reputation',{})||[]}catch(e){ui.boards.rep=isMissingFn(e)?'off':'err'}if(ui.tab==='chat'&&ui.social==='board')renderView();return}
  if(mode==='amis'){await loadAmisBoard();if(ui.tab==='chat'&&ui.social==='board')renderView();return}
  if(mode==='season'){try{ui.boards.season=await rpc('classement_saison',{})||[]}catch(e){ui.boards.season=isMissingFn(e)?'off':'err'}if(ui.tab==='chat'&&ui.social==='board')renderView();return}
  try{ui.boards[mode]=await rpc('classement',{p_semaine:mode==='week'})}
  catch(e){try{const r=await rpc('classement',{});ui.boards.all=r;ui.boards.week='old'}catch(e2){ui.boards[mode]='err'}}
  if(ui.tab==='chat'&&ui.social==='board')renderView();
}

/* --- Matchs : fichiers fixtures/AAAA-MM-JJ.json publiés avec le site --- */
async function loadFixtures(){
  const days=new Set([addDays(today(),-1),today(),addDays(today(),1),addDays(today(),2),addDays(today(),3)]);
  for(const b of state.bets)if(b.status==='pending')for(const s of b.sels)if(!String(s.matchId).startsWith('L:'))days.add(s.matchId.split('_')[0]);
  for(const d of state.defis||[])if(d.status==='pending')days.add(d.matchId.split('_')[0]);
  let changed=false;const v=Math.floor(Date.now()/60000);
  const DL=[...days].slice(0,10);let AUTO={},PROG={};
  await Promise.all([rpc('fix_res_liste',{p_days:DL}).then(r=>{AUTO=r||{}}).catch(()=>{}),rpc('fix_auto_liste',{p_days:DL}).then(r=>{PROG=r||{}}).catch(()=>{})]);
  await Promise.all([...days].map(async d=>{
    try{let arr=null;try{const r=await fetch('fixtures/'+d+'.json?v='+v,{cache:'no-store'});if(r.ok)arr=await r.json()}catch(e){}
      if(!Array.isArray(arr)||!arr.length)arr=Array.isArray(PROG[d])?PROG[d]:null; // pas de fichier : programme automatique (ESPN)
      if(Array.isArray(arr)){for(const x of arr){const a=AUTO[d+'_'+x.id];if(!Array.isArray(x.s)&&!x.x&&a){if(Array.isArray(a))x.s=a;else if(a.x)x.x=a.x}}build(d,arr);changed=true}}catch(e){}
  }));
  lastSync=Date.now();
  tick(changed);
  splashReady();
}

const streakBonus=n=>Math.min(Math.max(n,1),7)*100;
const STREAK_MS={3:{c:2000},7:{c:10000,d:1000},14:{c:25000,d:3000},30:{c:100000,d:10000},60:{c:250000,d:25000},100:{c:500000,d:50000}};
function streakDots(n){let h='<div class="sdots">';const f=n>7?7:n;for(let i=1;i<=7;i++)h+='<div class="'+(i<=f?'on':'')+'">J'+i+'<br>+'+i*100+'</div>';return h+'</div>'}
/* Diamants déjà dépensés en boutique (comptés dans le classement) : estimés une fois pour les anciens comptes */
const OLDCOST={nx_gold:1500,nx_neon:2500,nx_fire:3000,nx_rainbow:4000,fr_fire:1200,fr_ice:1200,fr_gold:3000,fr_crown:6000,t1:1000,t2:3000,t3:10000,t4:2000,t5:5000,th_gold:2500,th_purple:2500,th_red:2500};
function initSpent(){if(typeof state.spent!=='number'){state.spent=(state.owned||[]).reduce((a,id)=>a+(OLDCOST[id]||0),0);return true}return false}
// Écran « Bon retour » : ce qui s'est passé pendant l'absence, sans reproche ni pression
function bonRetour(nd,depuis,add){
  const R=(state.bets||[]).filter(b=>b&&b.settledAt>=depuis&&b.status!=='pending');
  const g=R.filter(b=>b.status==='won'||b.status==='cash'&&b.payout>b.stake).length,p=R.filter(b=>b.status==='lost').length;
  const par=R.length?'<p>Pendant ce temps, <b>'+R.length+' pari'+(R.length>1?'s':'')+'</b> '+(R.length>1?'ont':'a')+' été réglé'+(R.length>1?'s':'')+' : '+g+' gagné'+(g>1?'s':'')+', '+p+' perdu'+(p>1?'s':'')+'.</p>':'';
  popup('<div class="pop-ic big">👋</div><h3>Bon retour !</h3><p>Tu étais absent '+nd+' jours. Tes pièces t\'attendaient'+(add>0?' : <b>+'+nf(add)+'</b> pour les jours manqués':'')+', tu as <b>'+nf(state.coins)+' pièces</b>.</p>'+par+
    '<div class="pop-btns">'+(R.length?'<button class="pbtn ghost" data-tab="paris">Voir mes paris</button>':'')+(session?'<button class="pbtn" data-tab="chat" data-social="board" data-bmode="amis">Où j\'en suis face à mes amis</button>':'<button class="pbtn" data-popclose="1">C\'est parti</button>')+'</div>');
}
function daily(){
  let ch=initSpent();
  if(!state.week||state.week.id!==weekId()){state.week={id:weekId(),earned:0};ch=true}
  if(!state.streak)state.streak={n:0,last:null};
  if(!state.defis)state.defis=[];
  if(!state.d20&&(!session||synced)){state.d20=1;if(state.updated&&state.day===today())state.coins+=DAILY-1000;ch=true}
  if(state.day!==today()){
    // les pièces se gardent : +20 000 par nouveau jour (7 jours rattrapés au maximum)
    let nd=1;try{nd=Math.round((new Date(today()+'T12:00:00')-new Date(state.day+'T12:00:00'))/864e5)}catch(e){}
    nd=nd||1;
    if(nd>=5&&session&&!synced){/* on attend la sauvegarde du serveur avant de décider */}
    else{
    // Les pièces se gardent toujours, même après une longue absence (plus de remise à zéro depuis le 27/12/2026) :
    // revenir ne doit jamais faire perdre ce qu'on a gagné. Après 5 jours ou plus, un écran « Bon retour » résume l'absence.
    const absent=nd,depuis=new Date((state.day||today())+'T00:00:00').getTime();
    nd=Math.max(1,Math.min(7,nd));const c0=Number(state.coins)||0,full=DAILY*nd,add=Math.max(0,Math.min(full,DAILY_CAP-c0));
    state.day=today();state.coins=c0+add;
    if(state.bets.length>300)state.bets=state.bets.slice(-300);
    if(absent>=5)setTimeout(()=>bonRetour(absent,depuis,add),900);
    else if(add>0)toast('☀️ +'+nf(add)+' pièces'+(nd>1?' ('+nd+' jours)':'')+(add<full?' (plafond de '+nf(DAILY_CAP)+' atteint)':'')+' ! Tu as maintenant '+nf(state.coins)+' pièces');
    else toast('☀️ Tu as déjà '+nf(c0)+' pièces : les pièces du jour reprennent quand tu repasses sous '+nf(DAILY_CAP)+'.');
    ch=true;
    }
  }
  if((!session||synced)&&vipDaily())ch=true;
  if(session&&synced&&state.streak.last!==today()){
    const s=state.streak;s.n=s.last===addDays(today(),-1)?s.n+1:1;s.last=today();
    const bonus=streakBonus(s.n);state.coins+=bonus;ch=true;const ms=STREAK_MS[s.n];if(ms)giveRw(ms);
    const nx=Object.keys(STREAK_MS).map(Number).find(k=>k>s.n);
    if(s.n===1&&!ms)setTimeout(()=>toast('🔥 Série lancée : reviens demain pour +'+nf(streakBonus(2))+' pièces'),2500);else
    setTimeout(()=>celebrate('🔥','Série de '+s.n+' jour'+(s.n>1?'s':''),nf(DAILY)+' pièces du jour + <b>'+nf(bonus)+' pièces de bonus</b> !'+(ms?'<br>🏆 <b>Palier '+s.n+' jours : '+rwTxt(ms)+' en plus !</b>':'')+'<br>Revenez demain pour <b>+'+nf(streakBonus(s.n+1))+'</b>.'+(nx?'<br><small>Prochain palier : '+nx+' jours ('+rwTxt(STREAK_MS[nx])+')</small>':''),streakDots(s.n)),600);
  }
  return ch;
}
// un pari « vainqueur du set » est réglé dès que ce set est terminé (le set suivant a commencé)
// anti-triche : le flux du direct a du retard sur la télé. Un pari placé moins de 2 min avant qu'on voie un but est annulé (mise rendue)
const LATE_MS=120e3;
function lateEv(m,s){if(!s.lt||!m||!m.lv||LKIND[m.sp]!=='g')return false;const L=Array.isArray(m.lv.chgs)&&m.lv.chgs.length?m.lv.chgs:[m.lv.chg];
  return L.some(t=>{const v=typeof t==='number'?t:Date.parse(t);return v>s.lt&&v<=s.lt+LATE_MS})}
function selDone(m,s){if(!m)return null;const st=status(m);if(st==='fini'||st==='annule')return 'end';
  if(m.L&&s.mk==='set'&&m.lv&&m.lv.st==='in'){const n=+String(s.opt).split('_')[0],ls=m.lv.ls||[];if(n&&ls.length>n)return 'early'}return null}
function settle(){
  let ch=false;
  for(const b of state.bets){
    if(b.status!=='pending')continue;
    const ms=b.sels.map(s=>findMatch(s.matchId));
    const dn=b.sels.map((s,i)=>selDone(ms[i],s));
    if(b.sels.some((s,i)=>lateEv(ms[i],s))){ // but marqué juste après le pari : pari annulé tout de suite, mise rendue
      b.sels.forEach((s,i)=>{if(lateEv(ms[i],s)){s.void=true;s.late=1}});b.status='void';b.payout=b.stake;if(b.pay==='c')state.coins+=b.stake;else state.diamonds+=b.stake;
      toast('↩️ Pari annulé : un but a été marqué au moment du pari. Mise rendue ('+nf(b.stake)+' '+bcur(b)+')');ch=true;continue}
    if(dn.some(x=>!x))continue;
    let won=true,odds=1,allVoid=true;
    b.sels.forEach((s,i)=>{const m=ms[i];
      if(dn[i]==='early'){allVoid=false;const o=getOpt(m,s.mk,s.opt);if(!(o&&o.fn(0,0,{ls:m.lv.ls})))won=false;else odds*=s.odds;return}
      if(status(m)==='annule'){s.void=true;return}
      if(lateEv(m,s)){s.void=true;s.late=1;return}
      allVoid=false;const o=getOpt(m,s.mk,s.opt);
      if(!(o&&o.fn(m.s[0],m.s[1],m.s[2])))won=false;else odds*=s.odds});
    if(b.nx>1&&b.sels.some(s=>s.nb&&s.void))odds*=b.nx; // combiné : le match qui portait le ×356 est annulé, le bonus reste dû
    if(b.boost)odds*=b.boost===true?1.1:Math.min(1.25,+b.boost||1);
    const PC=b.pay==='c';
    if(allVoid){b.status='void';b.payout=b.stake;if(PC)state.coins+=b.stake;else state.diamonds+=b.stake;toast(b.sels.some(s=>s.late)?'↩️ Pari annulé : un but a été marqué au moment du pari. Mise rendue ('+nf(b.stake)+' '+bcur(b)+')':'↩️ Match annulé : mise rendue ('+nf(b.stake)+' '+bcur(b)+')')}
    else if(won&&PC){
      b.odds=Math.round(odds*100)/100;b.status='won';b.payout=Math.round(b.stake*b.odds);state.coins+=b.payout;
      state.stats.won++;state.stats.best=Math.max(state.stats.best,b.odds);
      toast('🎉 Pari gagné ! +'+nf(b.payout)+' 🪙');setTimeout(()=>winFx(),300);
      if(session){if(!winOffer)setTimeout(offerShare,2500);winOffer=b.id}
    }
    else if(won){
      b.odds=Math.round(odds*100)/100;b.status='won';b.payout=Math.round(b.stake*b.odds*(b.evx>1&&b.evx<=2?b.evx:1));state.diamonds+=b.payout;
      if(!state.month||state.month.id!==monthId())state.month={id:monthId(),earned:0};state.month.earned+=b.payout;
      state.stats.won++;state.stats.earned+=b.payout;state.stats.best=Math.max(state.stats.best,b.odds);
      if(state.week)state.week.earned+=b.payout;
      toast('🎉 Pari gagné ! +'+nf(b.payout)+' 💎');setTimeout(()=>winFx(),300);
      if(session){if(!winOffer)setTimeout(offerShare,2500);winOffer=b.id}
    }else{
      b.status='lost';b.payout=0;state.stats.lost++;
      if(b.shield){const rf=Math.min(b.stake,100000);b.refund=rf;if(PC)state.coins+=rf;else state.diamonds+=rf;toast('🛡️ Pari perdu, mais assuré : +'+nf(rf)+' '+bcur(b))}
    }
    b.settledAt=Date.now();ch=true;
  }
  for(const d of state.defis||[]){
    if(d.status!=='pending')continue;
    const m=findMatch(d.matchId);if(!m)continue;const st=status(m);
    if(st==='annule'){d.status='void';ch=true}
    else if(st==='fini'){const o=getOpt(m,d.mk,d.opt);
      if(o&&o.fn(m.s[0],m.s[1],m.s[2])){d.status='won';state.diamonds+=DEFI_GAIN;if(state.week)state.week.earned+=DEFI_GAIN;if(state.month&&state.month.id===monthId())state.month.earned+=DEFI_GAIN;toast('🎯 Défi du jour réussi ! +'+DEFI_GAIN+' 💎')}
      else d.status='lost';ch=true}
  }
  return ch;
}

/* ---------- Coupon ---------- */
const bcur=b=>b&&b.pay==='c'?'🪙':'💎';
function payCur(){return ui.pay==='c'?'🪙':'💎'}
const selKey=s=>s.matchId+'|'+s.mk+'|'+s.opt;
function inSlip(id,mk,opt){return ui.slip.some(s=>s.matchId===id&&s.mk===mk&&s.opt===opt)}
function toggleSel(id,mk,opt){
  const i=ui.slip.findIndex(s=>s.matchId===id&&s.mk===mk&&s.opt===opt);
  if(i>=0)ui.slip.splice(i,1);
  else{
    if(ui.slip.length>=12){toast('12 sélections maximum');return}
    const s={matchId:id,mk,opt};ui.slip.push(s);
    if(!(selKey(s) in ui.stakes))ui.stakes[selKey(s)]=100;
  }
  renderSlip();renderView();
}
// Mises du jour : un pari encaissé (cash-out) ne compte que pour ce qu'il a réellement coûté (mise − montant encaissé)
function stakedToday(){const t=today();let n=0;for(const b of state.bets||[])if(b&&b.status!=='void'&&b.placedAt&&dkey(new Date(b.placedAt))===t)n+=b.status==='cash'?Math.max(0,(+b.stake||0)-(+b.payout||0)):(+b.stake||0);return n}
function slipCalc(){
  ui.slip=ui.slip.filter(s=>{const m=findMatch(s.matchId);return !m||!!getOpt(m,s.mk,s.opt)});
  const sels=ui.slip.map(s=>{const m=findMatch(s.matchId);return{...s,m,odds:m?(s.bo||oddsOf(m,s.mk,s.opt)):1,open:m&&(m.L?liveOpen(m):status(m)==='avenir')}}).filter(s=>s.m&&s.odds);
  const single=(ui.mode==='simple'&&sels.length===1)||(ui.mode==='combi'&&sels.length>=2);
  const b25On=ui.boost25&&single&&(state.inv.boost25||0)>0, boostOn=!b25On&&ui.boost&&single&&state.inv.boost>0, shieldOn=ui.shield&&single&&state.inv.shield>0, nx=nxMul(), bm=(b25On?1.1:boostOn?1.1:1)*nx;
  let total=0,gain=0,err='',combiOdds=1;const groups=[];
  if(ui.mode==='simple'){
    for(const s of sels){const st=Math.max(0,Math.floor(+ui.stakes[selKey(s)]||0));total+=st;gain+=st*s.odds*bm}
  }else{
    for(const s of sels){let g=groups.find(x=>x.id===s.matchId);if(!g){g={id:s.matchId,m:s.m,list:[]};groups.push(g)}g.list.push(s)}
    for(const g of groups){if(g.list.length>1){g.mm=true;g.odds=mmOdds(g.m,g.list.map(s=>[s.mk,s.opt]))}else g.odds=g.list[0].odds;combiOdds*=g.odds||1}
    combiOdds=Math.round(combiOdds*bm*100)/100;
    total=Math.max(0,Math.floor(+ui.combi||0));gain=total*combiOdds;
    if(sels.length<2)err='Un combiné demande au moins 2 sélections.';
    else if(groups.some(g=>g.mm&&g.m.L))err='Le combiné même match n\'est pas possible sur un match en direct.';
    else if(groups.some(g=>g.mm&&g.list.some(s=>s.bo)))err='La cote boostée ne peut pas entrer dans un combiné même match.';
    else if(groups.some(g=>g.mm&&!g.odds))err='Ces paris sur le même match ne peuvent pas gagner ensemble.';
  }
  if(!err&&sels.some(s=>s.m.L&&s.m.lv.st!=='post'&&(!s.open||s.odds==null)))err='⏸ Paris en direct suspendus quelques instants, réessaie dans quelques secondes.';
  if(!err&&sels.some(s=>!s.open||s.odds==null))err='Un des matchs a commencé ou ce pari n\'est plus disponible : retirez-le du coupon.';
  if(!err&&total>state.coins)err='Pas assez de pièces (il vous reste '+nf(state.coins)+').';
  if(!err&&(ui.mode==='simple'?sels.some(s=>Math.floor(+ui.stakes[selKey(s)]||0)>BET_MAX):total>BET_MAX))err='Mise maximum : '+nf(BET_MAX)+' pièces par pari.';
  if(!err&&total>0){const left=BET_DAY-stakedToday();if(total>left)err=left>0?'Limite du jour : '+nf(BET_DAY)+' pièces misées sur les matchs. Il te reste '+nf(left)+' pièces à miser aujourd\'hui.':'Tu as atteint la limite du jour ('+nf(BET_DAY)+' pièces misées sur les matchs). Reviens demain !'}
  if(!err&&sels.some(s=>s.bo)&&(ui.mode==='simple'?sels.some(s=>s.bo&&Math.floor(+ui.stakes[selKey(s)]||0)>10000):total>10000))err='Cote boostée : mise maximum 10 000 pièces.';
  if(!err&&sels.some(s=>s.bo)&&state.boostDay===today())err='Tu as déjà joué la cote boostée aujourd\'hui.';
  if(!err&&nx>1&&gain>NX_MAXG)err='Gain maximum : '+nf(NX_MAXG)+' par coupon. Baisse un peu ta mise.';
  if(!err&&sels.length&&(ui.mode==='simple'?sels.some(s=>!(Math.floor(+ui.stakes[selKey(s)]||0)>0)):!(total>0)))err='Indiquez une mise pour chaque pari.';
  return{sels,single,boostOn,b25On,bm,nx,shieldOn,total,gain,err,combiOdds,groups};
}
// paris en direct : validation après quelques secondes, on revérifie le score (comme les vrais bookmakers)
let lvWait=false;
function placeBets(){
  const c=slipCalc();if(c.err||!c.sels.length||lvWait)return;
  const lv=c.sels.filter(s=>s.m.L&&s.m.lv&&s.m.lv.st==='in');if(!lv.length)return placeBetsNow();
  const sc0=lv.map(s=>JSON.stringify(s.m.lv.s)+'|'+s.m.lv.chg),ids=lv.map(s=>s.m.id);nx0=nxMul();lvWait=true;let n=6;
  popup('<div class="pop-ic big">⏳</div><h3>Validation du pari en direct…</h3><p>On vérifie qu\'il ne s\'est rien passé dans le match.</p><div class="lvw-n" id="lvwN">'+n+'</div>');
  const tk=setInterval(()=>{n--;const e=document.getElementById('lvwN');if(e)e.textContent=Math.max(0,n)},1000);
  setTimeout(async()=>{liveLast=0;await liveLoad();clearInterval(tk);lvWait=false;
    const c2=slipCalc(),bad=c2.err||ids.some((id,i)=>{const m=LV[id];return !m||!m.lv||JSON.stringify(m.lv.s)+'|'+m.lv.chg!==sc0[i]||!liveOpen(m)});
    try{popQ.length=0}catch(e){}closePop();
    if(bad){toast('⚠️ Il s\'est passé quelque chose dans le match : pari refusé, aucune pièce retirée.');renderAll();return}
    if(nxMul()<nx0){toast('⏱ Le bonus ×356 s\'est terminé pendant la vérification : pari non placé, aucune pièce retirée.');renderAll();return}
    placeBetsNow()},6000)}
function placeBetsNow(){
  const c=slipCalc();if(c.err||!c.sels.length)return;
  const snap=s=>({matchId:s.matchId,mk:s.mk,opt:s.opt,odds:s.odds,sp:s.m.sp,bo:s.bo?1:undefined,match:s.m.home+' – '+s.m.away,market:mkTitle(marketOf(s.m,s.mk),s.m),pick:getOpt(s.m,s.mk,s.opt).label,comp:s.m.flag+' '+s.m.comp,ko:s.m.ko,live:s.m.L?(s.m.lv.s||[0,0]).join('-')+' · '+liveClock(s.m.lv):undefined,lt:s.m.L&&s.m.lv.st==='in'?lnow():undefined});
  const ex=evVal('dia'),PC=ui.pay==='c',base={placedAt:Date.now(),status:'pending',boost:c.b25On?1.1:c.boostOn,shield:c.shieldOn,evx:ex>1&&!PC?ex:undefined,pay:PC?'c':undefined};
  const n0=state.bets.length;
  if(c.sels.some(s=>s.bo))state.boostDay=today();
  if(ui.mode==='simple'){
    for(const s of c.sels){const st=Math.floor(+ui.stakes[selKey(s)]);state.bets.push({...base,id:uid(),type:'Simple',sels:[snap(s)],stake:st,odds:Math.round(s.odds*c.bm*100)/100})}
  }else{
    const snapMM=g=>({matchId:g.id,mk:'mm',opt:JSON.stringify(g.list.map(s=>[s.mk,s.opt])),odds:g.odds,sp:g.m.sp,match:g.m.home+' – '+g.m.away,market:'🧩 Combiné même match',pick:g.list.map(s=>mmLbl(s.m,s.mk,getOpt(s.m,s.mk,s.opt))).join(' + '),comp:g.m.flag+' '+g.m.comp,ko:g.m.ko});
    const legs=c.groups.map(g=>g.mm?snapMM(g):snap(g.list[0]));
    state.bets.push({...base,id:uid(),type:legs.length===1?'Combiné même match':'Combiné ('+legs.length+')',sels:legs,stake:Math.floor(+ui.combi),odds:c.combiOdds});
  }
  if(c.nx>1)state.bets.slice(n0).forEach(nxPose);
  state.coins-=c.total;
  if(c.boostOn)state.inv.boost--;
  if(c.b25On)state.inv.boost25--;
  if(c.shieldOn)state.inv.shield--;
  ui.slip=[];ui.boost=false;ui.boost25=false;ui.shield=false;
  save();
  $('#aside').classList.remove('open');
  renderAll();
  const last=state.bets[state.bets.length-1];
  popup('<div class="pop-ic big">✅</div><h3>Pari validé !</h3><p><b>'+nf(c.total)+' pièces</b> misées · gain possible <b style="color:var(--acc)">'+nf(c.gain)+' '+payCur()+'</b></p><div class="pop-btns"><button class="pbtn" data-sharebet="'+last.id+'">📤 Partager mon coupon</button><button class="pbtn ghost2" data-popclose="1">Continuer</button></div>'+(notifSupport()&&!notifOn()?'<button class="later" data-notifs="1">🔔 Me prévenir quand le résultat tombe</button>':''));
  // juste après un pari : le meilleur moment pour proposer les notifications (au plus une fois tous les 3 jours, 5 fois maximum)
  try{if(session&&notifSupport()&&Notification.permission==='default'){const k='pc_nbet_'+session.pseudo.toLowerCase(),v=JSON.parse(lsGet(k)||'{"t":0,"n":0}');
    if(v.n<5&&Date.now()-v.t>3*864e5){lsSet(k,JSON.stringify({t:Date.now(),n:v.n+1}));
      popup('<div class="pop-ic big">🔔</div><h3>Sois prévenu du résultat</h3><p>Active les notifications : on te prévient <b>dès que ton pari est gagné</b> et 15 min avant le début de tes matchs, même appli fermée.</p><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Plus tard</button><button class="pbtn" id="notifAskBtn">🔔 Activer</button></div>')}}}catch(e){}
}

/* ---------- Joueurs : décorations ---------- */
const NAMEFX=['nx-holo','nx-goldx','nx-cash','nx-myst','nx-gold','nx-neon','nx-fire','nx-rainbow','nx-admin','nx-galaxy','nx-ice','nx-lava'],FRAMES=['fr-dragon','fr-void','fr-vault','fr-myst','fr-fire','fr-ice','fr-gold','fr-crown','fr-admin','fr-rgb','fr-pulse','fr-comet','fr-flame','fr-galaxy','fr-diamond','fr-love','fr-amb','fr-loyal'];
/* Pass VIP et boîte mystère */
const VIP_BONUS=10000;
function vipOn(){return !!(state.vip&&state.vip.until&&state.vip.until>=today())}
function frDay(d){const x=new Date(d+'T12:00:00');return x.getDate()+' '+MOIS[x.getMonth()]}
function buyVip(){const st=vipOn()?addDays(state.vip.until,1):today();state.vip={until:addDays(st,6),last:(state.vip&&state.vip.last)||null};
  if(state.vip.last!==today()){state.vip.last=today();state.coins+=VIP_BONUS}
  celebrate('👑','Pass VIP activé !','Tu reçois <b>+'+nf(VIP_BONUS)+' pièces</b> chaque jour jusqu\'au <b>'+frDay(state.vip.until)+'</b>, en plus de tes '+nf(DAILY)+' pièces. Celles d\'aujourd\'hui sont déjà ajoutées !')}
function vipDaily(){if(!vipOn()||state.vip.last===today())return false;state.vip.last=today();state.coins+=VIP_BONUS;setTimeout(()=>toast('👑 VIP : +'+nf(VIP_BONUS)+' pièces aujourd\'hui'),1500);return true}
function openMystery(){
  const owned=id=>state.owned.includes(id);
  // objets possibles : seulement les objets « classiques » de la boutique (jamais l'Ultra Premium, la Collection Pièces ni l'édition limitée)
  const cos=SHOP.filter(x=>EQUIP[x.kind]&&x.cost>0&&!x.hidden&&!x.limited&&!x.prem&&!owned(x.id)),my=SHOP.filter(x=>x.myst&&!owned(x.id));
  // sur 1000 : pièces 520 · diamants 465 · objet de la boutique 10 (1 %) · objet exclusif 5 (0,5 %)
  const T=[[520,'c'],[465,'d'],[10,'o'],[5,'m']];let r=bjRand(1000),k='c';for(const[w,t]of T){if(r<w){k=t;break}r-=w}
  if(k==='o'&&!cos.length)k='d';if(k==='m'&&!my.length)k='d';
  let ic,t,sub;
  if(k==='c'){const v=[20000,50000,150000][bjRand(10)<6?0:bjRand(10)<8?1:2];state.coins+=v;ic='🪙';t='+'+nf(v)+' pièces';sub='Ajoutées à tes pièces'}
  else if(k==='d'){const v=[5000,12000,40000][bjRand(10)<6?0:bjRand(10)<8?1:2];state.diamonds+=v;ic='💎';t='+'+nf(v)+' diamants';sub='Ajoutés à tes diamants'}
  else{const L=k==='o'?cos:my,x=L[bjRand(L.length)];state.owned.push(x.id);state[EQUIP[x.kind]]=eqVal(x);ic=x.ic;t=x.name;sub=k==='m'?'🔮 Objet exclusif (0,5 % de chances), introuvable dans la boutique !':'Incroyable, 1 % de chances ! Valeur '+nf(x.cost)+' 💎 · déjà activé'}
  save();
  popup('<div class="myst"><div class="myst-box" id="mystBox">🎁</div><div class="myst-res" id="mystRes"><div class="pop-ic big">'+ic+'</div><h3>'+t+'</h3><p>'+sub+'</p></div></div><div class="pop-btns"><button class="pbtn" data-popclose="1">Super !</button></div>');
  bjSnd('chip');setTimeout(()=>{const B=$('#mystBox'),R=$('#mystRes');if(B)B.classList.add('open');if(R)R.classList.add('on');bjSnd(k==='m'?'bj':'win');winFx(k==='m'?'fx-gold':'fx-confetti')},1100)}
/* Objets limités : 3 objets différents chaque semaine */
function limNow(){const w=weekId();let h=0;for(const ch of w)h=(h*31+ch.charCodeAt(0))>>>0;const pool=SHOP.filter(i=>i.limited).map(i=>i.id);
  for(let i=pool.length-1;i>0;i--){h=(h*1103515245+12345)>>>0;const j=h%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]]}return pool.slice(0,3)}
function limLeft(){const d=new Date(),n=new Date(d.getFullYear(),d.getMonth(),d.getDate()+((8-(d.getDay()||7))%7||7));const ms=n-d,j=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);return j?j+' j '+h+' h':h?h+' h '+m+' min':m+' min'}
/* Effets de victoire */
function winFx(force){const k=force||state.winFx;if(!k)return;
  const E={'fx-money':['💸','💵','💶'],'fx-fire':['🔥','🔥','💥'],'fx-diamond':['💎','💎','✨'],'fx-trophy':['🏆','🥇','⭐'],'fx-gold':['👑','🥇','🪙','✨'],'fx-fireworks':['🎆','🎇','✨','💥'],'fx-jackpot':['🎰','🪙','💰','7️⃣']}[k];
  const L=document.createElement('div');L.className='winfx';let h='';
  for(let i=0;i<(k==='fx-confetti'?70:34);i++){const x=Math.random()*100,d=Math.random()*.9,t=1.8+Math.random()*1.4,r=Math.round(Math.random()*720-360);
    h+=k==='fx-confetti'?'<i class="cf" style="left:'+x+'%;background:'+['#ffd23f','#ff2d55','#34E3A4','#4fc3ff','#b06cff','#ff9f1a'][i%6]+';animation-delay:'+d+'s;animation-duration:'+t+'s;--r:'+r+'deg"></i>'
     :'<i style="left:'+x+'%;font-size:'+(22+Math.random()*22)+'px;animation-delay:'+d+'s;animation-duration:'+t+'s;--r:'+r+'deg">'+E[i%E.length]+'</i>'}
  if(k==='fx-fire'||k==='fx-gold'||k==='fx-fireworks'||k==='fx-jackpot')h+='<b class="'+k+'-glow"></b>';
  L.innerHTML=h;document.body.appendChild(L);setTimeout(()=>L.remove(),4200)}
function myDeco(){return{t:state.title||undefined,c:state.nameFx||undefined,f:state.frame||undefined,l:state.lv||undefined,v:vipOn()?1:undefined}}
function pav(p,d){d=d||{};return FRAMES.includes(d.f)?'<span class="frm '+d.f+'">'+avatar(p)+'</span>':avatar(p)}
function pname(p,d,extra){d=d||{};return '<span class="pn'+(NAMEFX.includes(d.c)?' '+d.c:'')+'">'+esc(p)+'</span>'+(d.v?'<span class="vipc" title="VIP">👑</span>':'')+(extra||'')+(d.t?' <span class="ptitle'+(d.t==='Administrateur'?' adm':'')+'">'+(d.t==='Administrateur'?'🛡️ ':'')+esc(d.t)+'</span>':'')}
function compRank(m){const i=TOP.findIndex(t=>m.comp===t||m.comp.startsWith(t+' '));return i<0?99:i}

/* ---------- Fenêtres (popups) ---------- */
const popQ=[];
function popup(html){
  const M=$('#popModal');
  if(M.classList.contains('open')){popQ.push(html);return}
  $('#popBox').innerHTML='<button class="pop-x" data-popclose="1" aria-label="Fermer">×</button>'+html;M.classList.add('open');
}
function closePop(){$('#popModal').classList.remove('open');if(popQ.length)setTimeout(()=>popup(popQ.shift()),180)}
function celebrate(ic,title,text,extra){popup('<div class="pop-ic big">'+ic+'</div><h3>'+title+'</h3><p>'+text+'</p>'+(extra||'')+'<div class="pop-btns"><button class="pbtn" data-popclose="1">Super !</button></div>')}
const SITE=()=>location.origin+location.pathname;
function copyText(t){
  const ok=()=>toast('📋 Lien copié !');
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(ok,()=>fallback());else fallback();
  function fallback(){const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){toast('Copiez le lien à la main')}a.remove()}
}
async function shareLink(text,url){
  if(navigator.share){try{await navigator.share({title:'PronoClub',text:String(text||'').trimEnd()+' '+url});track('share');return}catch(e){if(e&&e.name==='AbortError')return}}
  copyText(url);track('share');
}
function sharePopup(ic,title,desc,text,url){
  popup('<div class="pop-ic big">'+ic+'</div><h3>'+title+'</h3><p>'+desc+'</p><div class="linkbox">'+esc(url)+'</div><div class="pop-btns">'+
    '<a class="pbtn wa" href="https://wa.me/?text='+encodeURIComponent(text+' '+url)+'" target="_blank" rel="noopener">WhatsApp</a>'+
    '<button class="pbtn" data-sharetxt="'+esc(text)+'" data-shareurl="'+esc(url)+'">📤 Partager</button>'+
    '<button class="pbtn ghost2" data-copy="'+esc(url)+'">📋 Copier</button></div>');
}
const INV_GOAL=3,INV_GOAL2=10,INV_GOAL3=25;
function inviteUrl(){return SITE()+'?p='+encodeURIComponent(session?session.pseudo:'')}
function openInvite(){ui.tab='invite';closePop();renderHeader();renderView();toTop();if(session)claimBonus().then(()=>{if(ui.tab==='invite')renderView()})}
function shareInvite(){
  if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour obtenir votre lien d\'invitation.');return}
  sharePopup('🎁','Invite tes potes','Ton ami reçoit <b>'+nf(PARRAIN_BONUS)+' pièces</b> en s\'inscrivant avec ton lien. Toi, tu gagnes <b>'+nf(PARRAIN_C)+' pièces + '+nf(PARRAIN_D)+' 💎</b> dès qu\'il a placé ses 3 premiers paris.',
    'Je parie que tu fais moins de bons pronos que moi 😏 Viens me battre sur PronoClub, c\'est gratuit et sans argent. Tu as '+nf(PARRAIN_BONUS)+' pièces en plus avec mon lien :',inviteUrl())}
function checkParrain(){
  if(!session)return;const n=ui.filleuls||0;let ch=false;
  if(n>=INV_GOAL&&!state.owned.includes('fr_amb')){state.owned.push('fr_amb');state.frame='fr-amb';ch=true;
    setTimeout(()=>{celebrate('🤝','Cadre Ambassadeur débloqué !','Tu as invité <b>'+INV_GOAL+' amis</b> : ton cadre exclusif est activé. Personne ne peut l\'acheter, il faut le mériter !','<div style="display:flex;justify-content:center;margin:6px 0 12px">'+pav(session.pseudo,{f:'fr-amb'})+'</div>');winFx('fx-gold')},600)}
  if(n>=INV_GOAL2&&!state.owned.includes('t_amb')){state.owned.push('t_amb');state.title='Ambassadeur';ch=true;
    setTimeout(()=>celebrate('👑','Titre « Ambassadeur » débloqué !','<b>'+INV_GOAL2+' amis</b> invités : le titre « Ambassadeur » s\'affiche maintenant à côté de ton pseudo.'),1200)}
  if(n>=INV_GOAL3&&!state.owned.includes('t_amb3')){state.owned.push('t_amb3');state.title='Légende du club';ch=true;
    setTimeout(()=>{celebrate('🏆','Titre « Légende du club » débloqué !','<b>'+INV_GOAL3+' amis actifs</b> grâce à toi : tu es une légende. Ce titre est le plus rare de PronoClub.');winFx('fx-gold')},1800)}
  if(ch){save();renderAll()}}
/* ---------- Fil d'activité des amis ---------- */
async function loadFil(){
  if(!session){ui.fil=[];return}
  try{ui.fil=await rpc('activites_fil',{p_token:session.token})||[]}catch(e){ui.fil=isMissingFn(e)?'off':'err'}
  ui.filAt=Date.now();if(ui.tab==='chat'&&ui.social==='fil')renderView()}
function agoTxt(t){const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?'à l\'instant':m<60?'il y a '+m+' min':m<1440?'il y a '+Math.floor(m/60)+' h':'il y a '+Math.floor(m/1440)+' j'}
function filItem(a){
  const d=a.data||{},who='<b class="fl-who" data-prof="'+esc(a.pseudo)+'" role="button">'+(a.moi?'Vous':esc(a.pseudo))+'</b>';let ic='📣',txt='',act='';
  if(a.type==='pari'){const combi=(d.n||1)>1;ic=Number(d.cote)>=5?'🔥':'✅';
    txt=who+' '+(a.moi?'avez':'a')+' gagné '+(combi?'un <b>combiné de '+d.n+' matchs</b>':'son pari <b>« '+esc(d.choix||'')+' »</b>')+' à <b class="fl-odds">'+fo(Number(d.cote)||1)+'</b>'+(d.gain?' <span class="fl-gain">+'+nf(d.gain)+' 💎</span>':'')+(!combi&&d.match?'<small>'+esc(d.match)+'</small>':'')}
  else if(a.type==='poker'){ic='♠️';txt=who+' '+(a.moi?'avez':'a')+' battu <b class="fl-who" data-prof="'+esc(d.adv||'')+'" role="button">'+esc(d.adv||'?')+'</b> au poker <span class="fl-gain">+'+nf(d.gain||0)+' 🪙</span>';
    if(!a.moi)act='<button class="fl-act" data-pkinv="'+esc(a.pseudo)+'">♠️ Le défier</button>'}
  else if(a.type==='objet'){ic='🛍️';txt=who+' '+(a.moi?'avez':'a')+' débloqué <b>'+esc(d.nom||'un objet rare')+'</b>';if(!a.moi)act='<button class="fl-act" data-tab="boutique">🛍️ Boutique</button>'}
  else if(a.type==='jackpot'){ic='👑';txt=who+' '+(a.moi?'avez':'a')+' touché le <b>JACKPOT</b> du coffre du jour <span class="fl-gain">+5 000 🪙</span>';if(!a.moi&&chestReady())act='<button class="fl-act" data-chest="1">🧰 Mon coffre</button>'}
  else if(a.type==='duel'){ic='⚔️';txt=who+' '+(a.moi?'avez':'a')+' gagné un duel contre <b class="fl-who" data-prof="'+esc(d.adv||'')+'" role="button">'+esc(d.adv||'?')+'</b> <span class="fl-gain">+'+nf(d.gain||0)+' 🪙</span>'+(d.match?'<small>'+esc(d.match)+'</small>':'')}
  else if(a.type==='saison'){ic='🗓️';txt=who+' '+(a.moi?'avez':'a')+' fini <b>'+(d.rang===1?'1er':d.rang+'e')+' de la '+saisonNom(d.mois)+'</b> <span class="fl-gain">+'+nf(d.gain||0)+' 🪙</span>'}
  else if(a.type==='podium'){ic=['🥇','🥈','🥉'][(d.rang||1)-1]||'🏆';txt=who+' '+(a.moi?'avez':'a')+' fini <b>'+(d.rang===1?'1er':d.rang+'e')+' du classement de la semaine</b> <span class="fl-gain">+'+nf(d.gain||0)+' 🪙</span>'}
  else return '';
  const R=a.r||{},rx=a.r!==undefined?'<div class="fl-rx">'+['🔥','👏','😂'].map(e=>'<button class="'+(a.mr===e?'on':'')+'" data-react="'+a.id+'|'+e+'">'+e+(R[e]?' <b>'+R[e]+'</b>':'')+'</button>').join('')+'</div>':'';
  return '<div class="fl-it'+(a.moi?' me':'')+'"><span class="fl-av" data-prof="'+esc(a.pseudo)+'" role="button">'+pav(a.pseudo,a.deco)+'<i>'+ic+'</i></span><div class="fl-tx"><p>'+txt+'</p><span class="fl-t">'+agoTxt(a.ts)+'</span>'+rx+'</div>'+act+'</div>'}
async function reactTo(id,em,btn){if(!session)return;const a=(Array.isArray(ui.fil)?ui.fil:[]).find(x=>x.id===id);if(!a)return;
  const R=a.r=a.r||{};if(a.mr)R[a.mr]=Math.max(0,(R[a.mr]||1)-1);if(a.mr===em)a.mr=null;else{a.mr=em;R[em]=(R[em]||0)+1}bjSnd('chip');renderView();
  try{const r=await rpc('reagir',{p_token:session.token,p_act:id,p_emoji:em});if(r&&r.r)a.r=r.r;renderView()}catch(e){}}
function renderFil(){
  if(!session)return pageHero('ph-league','📣','Fil d\'activité','Les exploits de tes amis en direct.')+'<div class="empty">Connectez-vous pour voir l\'activité de vos amis.<br><button class="btn" data-auth="signup" style="margin-top:10px">Créer mon compte</button></div>';
  if(ui.fil==null||Date.now()-(ui.filAt||0)>60000){if(ui.fil==null)ui.fil=undefined;setTimeout(loadFil,0)}
  const F=ui.fil,hero='<div class="fl-head"><b>📣 Fil d\'activité</b><span>Ce que font tes amis : paris gagnés, poker, objets rares…</span></div>';
  if(F===undefined||F===null)return hero+skel('rows',4);
  if(F==='off')return hero+'<div class="empty">Le fil d\'activité arrive bientôt.</div>';
  if(F==='err'||!Array.isArray(F))return hero+'<div class="empty">Impossible de charger le fil pour le moment.</div>'; // réponse inattendue : message clair au lieu d'une erreur
  const items=F.map(filItem).join('');
  const noFriends=!F.some(a=>!a.moi);
  return hero+(items?'<div class="fl-list">'+items+'</div>':'<div class="empty">Rien pour l\'instant cette semaine.</div>')+
    (noFriends?'<div class="fl-cta"><b>Ajoute des amis pour voir leur activité ici</b><span>Touchez un joueur dans le classement puis « Ajouter en ami », ou invitez vos potes.</span><div class="pop-btns"><button class="pbtn" data-social="amis">🤝 Mes amis</button><button class="pbtn ghost2" data-invite="1">🎁 Inviter</button></div></div>':'')}
/* ====================================================================
   Progression : XP, niveaux, missions de la semaine, badges, calendrier,
   roue de la fortune, événements, pari boosté, tendances, duels, saisons
   ==================================================================== */
const monthId=()=>today().slice(0,7);
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const saisonNom=id=>'Saison de '+MOIS[(+String(id||monthId()).slice(5,7))-1];
function hstr(s){let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h}
function shuffleBy(arr,seed){const a=arr.slice();let h=seed>>>0;for(let i=a.length-1;i>0;i--){h=(h*1103515245+12345)>>>0;const j=h%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function giveRw(r){if(!r)return;if(r.c)state.coins+=r.c;if(r.d)state.diamonds+=r.d;if(r.inv)state.inv[r.inv]=(state.inv[r.inv]||0)+1;
  if(r.own&&!state.owned.includes(r.own)){state.owned.push(r.own);const i=SHOP.find(x=>x.id===r.own);if(i&&EQUIP[i.kind])state[EQUIP[i.kind]]=eqVal(i)}}
function rwTxt(r){const p=[];if(r.c)p.push(nf(r.c)+' 🪙');if(r.d)p.push(nf(r.d)+' 💎');if(r.inv)p.push(r.inv==='boost'?'🚀 1 Boost':'🛡️ 1 Assurance');if(r.own){const i=SHOP.find(x=>x.id===r.own);if(i)p.push(i.ic+' '+i.name)}return p.join(' + ')}

/* ---- Événements spéciaux ---- */
let EVX=[];
async function loadEvents(){try{const r=await fetch('events.json?t='+Math.floor(Date.now()/6e5));if(r.ok){const a=await r.json();if(Array.isArray(a))EVX=a}}catch(e){}}
function events(){
  const d=new Date(),wd=d.getDay(),h=d.getHours(),L=[];
  if(wd===6||wd===0||(wd===5&&h>=18)){const e=new Date(d.getFullYear(),d.getMonth(),d.getDate()+(wd===5?2:wd===6?1:0),23,59,59);
    L.push({id:'we',ic:'⚡',nom:'Week-end double XP',desc:'XP ×2 et coffre du jour doublé',xp:2,chest:2,fin:+e})}
  if(wd===3&&h>=18)L.push({id:'wed',ic:'💎',nom:'Soirée diamants',desc:'+20 % de diamants sur les paris placés ce soir',dia:1.2,fin:+new Date(d.getFullYear(),d.getMonth(),d.getDate(),23,59,59)});
  for(const e of EVX){const a=Date.parse(e.debut),b=Date.parse(e.fin);if(a<=Date.now()&&Date.now()<b)L.push({...e,fin:b})}
  return L}
const evVal=k=>events().reduce((m,e)=>Math.max(m,Number(e[k])||1),1);
function leftTxt(ms){ms=Math.max(0,ms);const j=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);return j?j+' j '+h+' h':h?h+' h '+m+' min':m+' min'}

