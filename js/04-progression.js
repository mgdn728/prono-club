/* PronoClub — Grille du jour, missions, niveaux et badges, coffre. Fichier 4/10 de l'appli (ancien app.js, découpé le 24/12/2026 : même ordre, scripts classiques qui partagent leurs variables). */
/* ---------- La Grille du jour (cagnotte) ---------- */
let GR=null,grBusy=false,grLast=0,grShown={};
const fmtKo=t=>new Date(t).toLocaleTimeString((window.PC_LOC||'fr-FR'),{hour:'2-digit',minute:'2-digit'});
async function grLoad(){if(grBusy)return;grBusy=true;
  try{GR=await rpc('grille_get',{p_token:session?session.token:null});grLast=Date.now();
    const a=GR&&GR.auj,h=GR&&GR.hier;
    if(session&&((a&&a.statut==='finie'&&a.moi&&a.moi.gain>0)||(h&&h.statut==='finie'&&h.moi&&h.moi.gain>0)))claimBonus();
    if(ui.grOpen&&a){ui.grOpen=0;openGrille()}}
  catch(e){if(isMissingFn(e))GR={off:1}}
  grBusy=false;if(ui.tab==='matchs'&&!document.querySelector('.gr-sheet'))renderView();else grSheetRefresh()}
setInterval(()=>{if(document.visibilityState==='visible'&&(ui.tab==='matchs'||document.querySelector('.gr-sheet'))&&Date.now()-grLast>60000)grLoad()},5000);
const grN=g=>(g&&g.matchs||[]).length;
function grRes(g,i){if(g.res&&g.res[i]!==undefined)return g.res[i];const x=g.matchs[i],m=findMatch(g.day+'_'+x.id);if(!m)return undefined;if(m.x)return null;if(m.s){const h=+m.s[0],a=+m.s[1];return h>a?'1':h<a?'2':'N'}return undefined}
function grScore(g){if(!g||!g.moi)return null;let ok=0,done=0;g.matchs.forEach((x,i)=>{const r=grRes(g,i);if(r===undefined)return;done++;if(r===null||g.moi.choix[i]===r)ok++});return{ok,done,n:grN(g)}}
function grCount(t){const s=Math.max(0,Math.floor((t-Date.now())/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+' h '+String(m).padStart(2,'0')+' min':m+' min '+String(s%60).padStart(2,'0')+' s'}
function grilleBanner(){
  if(!GR||GR.off)return '';const g=GR.auj,h=GR.hier;
  if(!g){if(!h||h.statut!=='finie')return '';const G=h.gagnants||{};
    return '<button class="gr-mini" data-grille="hier">🎰 <span><b>Grille d\'hier</b> · '+(G.w7?G.w7+' grille'+(G.w7>1?'s':'')+' parfaite'+(G.w7>1?'s':'')+' : '+nf(G.part7)+' 💎 chacun':'personne n\'a trouvé : la cagnotte grimpe !')+(h.moi?' · toi : '+h.moi.bons+'/'+G.n:'')+'</span><em>›</em></button>'}
  const n=grN(g),open=g.statut==='ouverte'&&Date.now()<g.limite,sc=grScore(g);
  let sub,btn,stat='';
  if(open){sub='Trouve les <b>'+n+' résultats</b> et remporte la cagnotte · gratuit';
    stat='<span class="gr-cd" data-grcd="'+g.limite+'">⏱️ Ferme dans '+grCount(g.limite)+'</span><span>👥 '+nf(g.joueurs)+' joueur'+(g.joueurs>1?'s':'')+'</span>';
    btn=g.moi?'<span class="gr-btn ok">✅ Ma grille est validée · Modifier</span>':'<span class="gr-btn">🎯 Remplir ma grille</span>'}
  else if(g.statut!=='finie'){sub=g.moi?(sc.done?'Ta grille : <b>'+sc.ok+' bon'+(sc.ok>1?'s':'')+' sur '+sc.done+' terminé'+(sc.done>1?'s':'')+'</b> ('+n+' matchs)':'Ta grille est validée · <b>les matchs n\'ont pas encore commencé ou sont en cours</b>'):'Grille fermée · '+nf(g.joueurs)+' joueurs en lice';
    stat='<span class="gr-dots">'+g.matchs.map((x,i)=>{const r=grRes(g,i);return '<i class="'+(r===undefined?'w':!g.moi?'d':r===null||g.moi.choix[i]===r?'y':'n')+'"></i>'}).join('')+'</span>';btn='<span class="gr-btn">👀 Suivre la grille</span>'}
  else{const G=g.gagnants||{};sub=G.w7?'<b>'+G.w7+' grille'+(G.w7>1?'s':'')+' parfaite'+(G.w7>1?'s':'')+'</b> : '+nf(G.part7)+' 💎 chacun !':'Personne n\'a trouvé : <b>la cagnotte grimpe demain</b> !';
    if(g.moi)stat='<span>Toi : <b>'+g.moi.bons+'/'+n+'</b>'+(g.moi.gain?' · +'+nf(g.moi.gain)+' 💎':'')+'</span>';btn='<span class="gr-btn">📋 Voir les résultats</span>'}
  return '<button class="gr-card" data-grille="auj"><div class="gr-shine"></div><div class="gr-top"><span class="gr-tag">🎰 LA GRILLE DU JOUR</span>'+(open?'<span class="gr-live">EN JEU</span>':'')+'</div>'+
    '<div class="gr-pot"><small>Cagnotte</small><b data-grpot="'+g.cagnotte+'">'+nf(g.cagnotte)+'</b><i>💎</i></div><p class="gr-sub">'+sub+'</p><div class="gr-stat">'+stat+'</div>'+btn+'</button>'}
function grPotAnim(){document.querySelectorAll('[data-grpot]').forEach(el=>{const v=+el.dataset.grpot,k='p'+v;if(grShown[k])return;grShown[k]=1;const t0=performance.now(),a=Math.round(v*.82);
  const f=n=>{const x=Math.min(1,(n-t0)/1600),e=1-Math.pow(1-x,3);el.textContent=nf(Math.round(a+(v-a)*e));if(x<1)requestAnimationFrame(f)};requestAnimationFrame(f)})}
setInterval(()=>{document.querySelectorAll('[data-grcd]').forEach(e=>{const t=+e.dataset.grcd;e.textContent=Date.now()<t?'⏱️ Ferme dans '+grCount(t):'⏱️ Grille fermée'})},1000);
function grSheet(which){
  const g=which==='hier'?GR.hier:GR.auj;if(!g)return '';
  const n=grN(g),open=which!=='hier'&&g.statut==='ouverte'&&Date.now()<g.limite,ch=open?(ui.gr&&ui.gr.length===n?ui.gr:(g.moi?g.moi.choix.split(''):Array(n).fill(''))):(g.moi?g.moi.choix.split(''):[]);
  if(open)ui.gr=ch;
  const tot=i=>g.stats&&g.stats[i]?g.stats[i][0]+g.stats[i][1]+g.stats[i][2]:0;
  const rows=g.matchs.map((x,i)=>{const H=frn(x.h)||x.h,A=frn(x.a)||x.a,r=open?undefined:grRes(g,i),me=ch[i]||'',T=tot(i),m=findMatch(g.day+'_'+x.id);
    const sc=m&&m.s?'<b class="gr-sc">'+m.s[0]+' - '+m.s[1]+'</b>':m&&m.x?'<b class="gr-sc">annulé</b>':'';
    const opt=(k,lb)=>{const pc=T?Math.round(g.stats[i]['1N2'.indexOf(k)]/T*100):null;const cls=(me===k?' on':'')+(r!==undefined&&r!==null&&r===k?' good':'')+(r!==undefined&&r!==null&&me===k&&r!==k?' bad':'');
      return '<button class="gr-o'+cls+'"'+(open?' data-grset="'+i+':'+k+'"':' disabled')+'><span>'+lb+'</span>'+(pc!=null?'<small>'+pc+' %</small>':'')+'</button>'};
    const mark=r===undefined?(open?'':'<em class="gr-m w">⏳</em>'):(!g.moi?'':r===null||me===r?'<em class="gr-m y">✅</em>':'<em class="gr-m n">❌</em>');
    return '<div class="gr-row"><div class="gr-mh"><span>'+(x.f||'')+' '+esc(frc(x.c)||x.c||'')+' · '+fmtKo(Date.parse(x.t))+'</span>'+sc+mark+'</div><div class="gr-tm"><b>'+esc(H)+'</b><i>–</i><b>'+esc(A)+'</b></div><div class="gr-os">'+opt('1','1 · '+esc(H))+opt('N','Nul')+opt('2','2 · '+esc(A))+'</div></div>'}).join('');
  const G=g.gagnants||{},sc=grScore(g);
  let head='<div class="gr-hd"><span class="gr-tag">🎰 '+(which==='hier'?'GRILLE D\'HIER':'LA GRILLE DU JOUR')+'</span><div class="gr-pot big"><small>Cagnotte</small><b>'+nf(g.cagnotte)+'</b><i>💎</i></div>';
  if(open)head+='<p>Choisis <b>1</b> (victoire à domicile), <b>N</b> (nul) ou <b>2</b> pour chaque match. Tout juste : <b>tu partages la cagnotte</b>. Une seule erreur : <b>150 000 💎</b> à partager. Modifiable jusqu\'au premier coup d\'envoi.</p><p class="gr-cd2" data-grcd="'+g.limite+'">⏱️ Ferme dans '+grCount(g.limite)+'</p>';
  else if(g.statut==='finie')head+='<p>'+(G.w7?'<b>'+G.w7+' grille'+(G.w7>1?'s':'')+' parfaite'+(G.w7>1?'s':'')+'</b> : '+nf(G.part7)+' 💎 chacun.':'<b>Personne</b> n\'a trouvé les '+n+' résultats : la cagnotte grimpe de 250 000 💎 !')+(G.w6?' '+G.w6+' joueur'+(G.w6>1?'s':'')+' à '+(n-1)+'/'+n+' : '+nf(G.part6)+' 💎 chacun.':'')+(g.moi?'<br>Toi : <b>'+g.moi.bons+'/'+n+'</b>'+(g.moi.gain?' · <b>+'+nf(g.moi.gain)+' 💎</b>':''):'')+'</p>';
  else head+='<p>La grille est fermée. '+(g.moi&&sc.done?'Ta grille : <b>'+sc.ok+' bon'+(sc.ok>1?'s':'')+' sur '+sc.done+' terminé'+(sc.done>1?'s':'')+'</b>. ':'')+'Les pourcentages montrent ce qu\'ont choisi les '+nf(g.joueurs)+' joueurs.</p>';
  head+='</div>';
  const filled=open?ch.filter(Boolean).length:0;
  const foot=open?'<div class="gr-ft"><button class="pbtn" id="grGo"'+(filled<n?' disabled':'')+'>'+(filled<n?'Encore '+(n-filled)+' match'+(n-filled>1?'s':'')+' à choisir':g.moi?'💾 Enregistrer ma grille':'🎯 Valider ma grille')+'</button><div class="gr-err" id="grErr"></div></div>':'';
  return '<div class="gr-sheet" data-which="'+which+'">'+head+'<div class="gr-rows">'+rows+'</div>'+foot+'<button class="pbtn ghost2" data-popclose="1" style="margin-top:8px">Fermer</button></div>'}
function openGrille(which){which=which||'auj';if(!GR||!GR[which])return;ui.grWhich=which;popup(grSheet(which));grLoad()}
function grSheetRefresh(){const el=document.querySelector('.gr-sheet');if(!el||!GR)return;const w=el.dataset.which,sc=el.querySelector('.gr-rows'),y=sc?sc.scrollTop:0;el.outerHTML=grSheet(w);const n=document.querySelector('.gr-rows');if(n)n.scrollTop=y}
async function grGo(btn){
  if(!session){closePop();ui.authMode='signup';openAuth();toast('Crée ton compte gratuit pour valider ta grille');return}
  const ch=(ui.gr||[]).join('');btn.disabled=true;btn.textContent='Envoi…';
  try{await rpc('grille_jouer',{p_token:session.token,p_choix:ch});const first=!(GR.auj&&GR.auj.moi);if(GR.auj)GR.auj.moi={choix:ch,bons:null,gain:0};if(first&&GR.auj)GR.auj.joueurs++;closePop();
    celebrate('🎰','Grille validée !','Tes '+ch.length+' pronos sont enregistrés. Rendez-vous après les matchs pour savoir si tu remportes <b>'+nf(GR.auj.cagnotte)+' 💎</b> ! Tu peux encore la modifier jusqu\'au premier coup d\'envoi.');renderView()}
  catch(e){const er=document.getElementById('grErr');if(er)er.textContent=e.code==='grille_fermee'?'Trop tard, la grille est fermée.':e.code==='session'?'Session expirée, reconnecte-toi.':'Envoi impossible, réessaie.';btn.disabled=false;btn.textContent='🎯 Valider ma grille'}}
function eventBanner(){const L=events();if(!L.length)return '';
  return L.map(e=>'<div class="ev-ban"><span class="ev-ic">'+(e.ic||'🎉')+'</span><span class="ev-t"><b>'+esc(e.nom)+'</b><span>'+esc(e.desc||'')+' · encore '+leftTxt(e.fin-Date.now())+'</span></span></div>').join('')}

/* ---- XP et niveaux ---- */
const XPV={bet:10,win:25,bigwin:25,game:3,gamewin:3,poker:40,chest:10,wheel:10,cal:15,gift:10,share:15,friend:20,duel:20,mission:50};
const lvNeed=L=>100+50*(L-1);
function lvInfo(xp){let L=1,x=Math.max(0,xp||0);while(x>=lvNeed(L)&&L<999){x-=lvNeed(L);L++}return{L,cur:x,need:lvNeed(L)}}
const lvRw=L=>L%5===0?{c:500,d:2000}:{c:300};
function addXp(n){if(!session||!n)return;const b=lvInfo(state.xp).L;state.xp=(state.xp||0)+Math.round(n*evVal('xp'));const a=lvInfo(state.xp).L;state.lv=a;
  if(a>b){const R={c:0,d:0};for(let L=b+1;L<=a;L++){const r=lvRw(L);R.c+=r.c||0;R.d+=r.d||0}giveRw(R);
    setTimeout(()=>{celebrate('⭐','Niveau '+a+' !','Bravo, tu passes au <b>niveau '+a+'</b>.<br>Récompense : <b>'+rwTxt(R)+'</b>');winFx('fx-gold')},400);checkBadges()}}

/* ---- Missions de la semaine ---- */
const MISS=[
 {id:'bet5',ic:'🎫',t:'Place 5 paris',ev:'bet',n:5,rw:{c:500}},
 {id:'win3',ic:'✅',t:'Gagne 3 paris',ev:'win',n:3,rw:{d:1000}},
 {id:'combi3',ic:'🧩',t:'Gagne un combiné de 3 matchs ou +',ev:'win',f:d=>d.n>=3,n:1,rw:{d:2000}},
 {id:'odds3',ic:'🎯',t:'Gagne un pari à cote 3,00 ou +',ev:'win',f:d=>d.odds>=3,n:1,rw:{d:1500}},
 {id:'games10',ic:'🎮',t:'Joue 10 parties aux mini-jeux',ev:'game',n:10,rw:{c:500}},
 {id:'rl5',ic:'🎡',t:'Joue 5 fois à la roulette',ev:'game',f:d=>d.g==='rl',n:5,rw:{c:300}},
 {id:'bj3',ic:'🃏',t:'Gagne 3 mains de blackjack',ev:'game',f:d=>d.g==='bj'&&d.win,n:3,rw:{c:600}},
 {id:'poker1',ic:'♠️',t:'Gagne une partie de poker contre un ami',ev:'poker',n:1,rw:{c:2000}},
 {id:'chest4',ic:'🧰',t:'Ouvre ton coffre 4 jours',ev:'chest',n:4,rw:{d:800}},
 {id:'share1',ic:'📤',t:'Partage un ticket ou ton lien d\'invitation',ev:'share',n:1,rw:{c:500}},
 {id:'gift1',ic:'🪙',t:'Envoie des pièces à un ami',ev:'gift',n:1,rw:{d:300}},
 {id:'basket1',ic:'🏀',t:'Gagne un pari basket',ev:'win',f:d=>(d.sp||[]).includes('basket'),n:1,rw:{d:800}},
 {id:'foot5',ic:'⚽',t:'Place 5 paris sur le foot',ev:'bet',f:d=>(d.sp||[]).includes('foot'),n:5,rw:{c:400}},
 {id:'wheel5',ic:'🎰',t:'Tourne la roue 5 jours',ev:'wheel',n:5,rw:{c:800}},
 {id:'duel1',ic:'⚔️',t:'Lance un duel contre un ami',ev:'duel',n:1,rw:{c:500}},
 {id:'cal5',ic:'📅',t:'Récupère 5 cadeaux du calendrier',ev:'cal',n:5,rw:{d:700}}];
function missWeek(){const w=weekId();if(!state.miss||state.miss.w!==w)state.miss={w,p:{},c:[]};return state.miss}
const missList=()=>shuffleBy(MISS,hstr(weekId()+'pc')).slice(0,5);
function missProgress(ev,d){if(!session)return;dmProgress(ev,d);const M=missWeek();for(const m of missList()){if(m.ev!==ev||M.c.includes(m.id))continue;if(m.f&&!m.f(d||{}))continue;
  const before=M.p[m.id]||0;if(before>=m.n)continue;M.p[m.id]=before+1;if(M.p[m.id]>=m.n)setTimeout(()=>toast('🎯 Mission réussie : '+m.t+' — récupère ta récompense !'),900)}}
function missReady(){const M=missWeek();return missList().filter(m=>(M.p[m.id]||0)>=m.n&&!M.c.includes(m.id)).length+dmReady()}
/* ---- Missions du jour (3 par jour, + bonus si les 3 sont faites) ---- */
const DMISS=[
 {id:'d_bet2',ic:'🎫',t:'Place 2 paris',ev:'bet',n:2,rw:{c:1500}},
 {id:'d_win1',ic:'✅',t:'Gagne 1 pari',ev:'win',n:1,rw:{d:300}},
 {id:'d_foot2',ic:'⚽',t:'Place 2 paris sur le foot',ev:'bet',f:d=>(d.sp||[]).includes('foot'),n:2,rw:{c:1500}},
 {id:'d_combi',ic:'🧩',t:'Place un combiné de 2 matchs ou +',ev:'bet',f:d=>d.n>=2,n:1,rw:{c:2000}},
 {id:'d_game3',ic:'🎮',t:'Joue 3 parties aux mini-jeux',ev:'game',n:3,rw:{c:1000}},
 {id:'d_wheel',ic:'🎰',t:'Tourne la roue',ev:'wheel',n:1,rw:{c:800}},
 {id:'d_chest',ic:'🧰',t:'Ouvre ton coffre',ev:'chest',n:1,rw:{d:200}},
 {id:'d_club1',ic:'🏟️',t:'Joue un match avec Mon Club',ev:'club',n:1,rw:{c:2000}},
 {id:'d_clubw',ic:'🏆',t:'Gagne un match avec Mon Club',ev:'club',f:d=>d.res==='V',n:1,rw:{d:400}},
 {id:'d_clubl',ic:'🎮',t:'Joue toi-même un match de Mon Club',ev:'club',f:d=>d.live,n:1,rw:{c:3000}},
 {id:'d_goal3',ic:'🥅',t:'Marque 3 buts avec Mon Club',ev:'club',f:d=>true,cnt:d=>d.goals||0,n:3,rw:{d:500}},
 {id:'d_pack',ic:'🎁',t:'Ouvre un pack de joueurs',ev:'pack',n:1,rw:{c:1500}},
 {id:'d_share',ic:'📤',t:'Partage un ticket ou ton lien d\'invitation',ev:'share',n:1,rw:{c:1000}}];
const DM_BONUS={c:5000,d:500};
function dmDay(){const d=today();if(!state.dmiss||state.dmiss.d!==d)state.dmiss={d,p:{},c:[],b:0};return state.dmiss}
function dmList(){const L=shuffleBy(DMISS,hstr(today()+'pcd')),out=[];let club=0;for(const m of L){const isC=m.ev==='club'||m.ev==='pack';if(isC&&club>=1)continue;if(isC)club++;out.push(m);if(out.length===3)break}return out}
function dmProgress(ev,d){const M=dmDay();for(const m of dmList()){if(m.ev!==ev||M.c.includes(m.id))continue;if(m.f&&!m.f(d||{}))continue;
  const before=M.p[m.id]||0;if(before>=m.n)continue;const inc=m.cnt?m.cnt(d||{}):1;if(inc<=0)continue;M.p[m.id]=Math.min(m.n,before+inc);if(M.p[m.id]>=m.n)setTimeout(()=>toast('☀️ Mission du jour réussie : '+m.t+' — récupère ta récompense !'),1100)}}
function dmReady(){if(!session)return 0;const M=dmDay();return dmList().filter(m=>(M.p[m.id]||0)>=m.n&&!M.c.includes(m.id)).length+(M.c.length>=3&&!M.b?1:0)}
function dmClaim(id){const M=dmDay();if(id==='bonus'){if(M.c.length<3||M.b)return;M.b=1;giveRw(DM_BONUS);addXp(XPV.mission);bjSnd('win');winFx('fx-gold');celebrate('🎉','Les 3 missions du jour sont faites !','<b>'+rwTxt(DM_BONUS)+'</b> récupérés. De nouvelles missions arrivent demain.');save();renderAll();return}
  const m=dmList().find(x=>x.id===id);if(!m||M.c.includes(id)||(M.p[id]||0)<m.n)return;
  M.c.push(id);giveRw(m.rw);addXp(Math.round(XPV.mission/2));bjSnd('win');winFx('fx-confetti');toast('🎁 '+rwTxt(m.rw)+' récupérés !');save();renderAll()}

function missClaim(id){const M=missWeek(),m=missList().find(x=>x.id===id);if(!m||M.c.includes(id)||(M.p[id]||0)<m.n)return;
  M.c.push(id);giveRw(m.rw);addXp(XPV.mission);bjSnd('win');winFx('fx-confetti');toast('🎁 '+rwTxt(m.rw)+' récupérés !');
  if(M.c.length===missList().length)unlockBadge('allmiss');save();renderAll()}

function dmHtml(){const M=dmDay(),L=dmList(),now=new Date(),mid=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
  return '<div class="pg-sec dm-sec"><div class="pg-h"><b>☀️ Missions du jour</b><span>Nouvelles missions dans '+leftTxt(mid-now)+'</span></div>'+L.map(m=>{const p=Math.min(M.p[m.id]||0,m.n),done=p>=m.n,got=M.c.includes(m.id);
     return '<div class="ms'+(got?' got':done?' done':'')+'"><i>'+m.ic+'</i><div><b>'+m.t+'</b><div class="inv-bar s"><i style="width:'+(100*p/m.n)+'%"></i></div><small>'+p+' / '+m.n+' · '+rwTxt(m.rw)+'</small></div>'+(got?'<em>✓</em>':done?'<button class="ms-b" data-dmission="'+m.id+'">Récupérer</button>':(m.ev==='club'||m.ev==='pack'?'<button class="ms-b alt" data-tab="club">Y aller</button>':''))+'</div>'}).join('')+
   '<div class="ms dm-bonus'+(M.b?' got':M.c.length>=3?' done':'')+'"><i>🎁</i><div><b>Bonus : fais les 3 missions</b><div class="inv-bar s"><i style="width:'+(100*Math.min(3,M.c.length)/3)+'%"></i></div><small>'+Math.min(3,M.c.length)+' / 3 récupérées · '+rwTxt(DM_BONUS)+'</small></div>'+(M.b?'<em>✓</em>':M.c.length>=3?'<button class="ms-b" data-dmission="bonus">Récupérer</button>':'')+'</div></div>'}
/* ---- Badges ---- */
const BADGES=[
 {id:'bet1',ic:'🎫',n:'Premier pari',d:'Placer son premier pari'},{id:'win1',ic:'✅',n:'Premier gain',d:'Gagner son premier pari'},
 {id:'combi',ic:'🧩',n:'Combiné gagné',d:'Gagner un combiné'},{id:'combi5',ic:'🧠',n:'Cerveau',d:'Gagner un combiné de 5 matchs ou +'},
 {id:'odds10',ic:'🎯',n:'Sniper',d:'Gagner un pari à cote 10 ou +'},{id:'win10',ic:'🔟',n:'Habitué',d:'Gagner 10 paris'},
 {id:'win50',ic:'💯',n:'Machine',d:'Gagner 50 paris'},{id:'streak7',ic:'🔥',n:'Accro',d:'Se connecter 7 jours de suite'},
 {id:'cal7',ic:'📅',n:'Fidèle',d:'Compléter le calendrier de 7 jours'},{id:'jackpot',ic:'👑',n:'Chanceux',d:'Toucher le jackpot du coffre'},
 {id:'wheelbig',ic:'🎰',n:'Gros lot',d:'Gagner 2 000 pièces à la roue'},{id:'poker',ic:'♠️',n:'Requin',d:'Gagner une partie de poker'},
 {id:'bj21',ic:'🃏',n:'Blackjack !',d:'Faire un blackjack'},{id:'slot',ic:'7️⃣',n:'Jackpot',d:'Aligner 3 symboles à la machine à sous'},
 {id:'duel',ic:'⚔️',n:'Duelliste',d:'Gagner un duel contre un ami'},{id:'friends3',ic:'🤝',n:'Ambassadeur',d:'Inviter 3 amis'},
 {id:'allmiss',ic:'🎯',n:'Perfectionniste',d:'Réussir toutes les missions d\'une semaine'},{id:'lv10',ic:'⭐',n:'Niveau 10',d:'Atteindre le niveau 10'},
 {id:'lv25',ic:'🌟',n:'Niveau 25',d:'Atteindre le niveau 25'},{id:'rich',ic:'💎',n:'Millionnaire',d:'Gagner 100 000 diamants au total'},
 {id:'podium',ic:'🏆',n:'Sur le podium',d:'Finir dans le top 3 de la semaine'}];
function unlockBadge(id){if(!session)return;state.badges=state.badges||[];if(state.badges.includes(id))return;const b=BADGES.find(x=>x.id===id);if(!b)return;
  state.badges.push(id);save();setTimeout(()=>toast('🏅 Badge débloqué : '+b.ic+' '+b.n),1400)}
function checkBadges(){if(!session)return;const s=state.stats||{};
  if(s.won>=10)unlockBadge('win10');if(s.won>=50)unlockBadge('win50');if((s.earned||0)>=100000)unlockBadge('rich');
  if(state.streak&&state.streak.n>=7)unlockBadge('streak7');if((ui.filleuls||0)>=3)unlockBadge('friends3');
  const L=lvInfo(state.xp).L;if(L>=10)unlockBadge('lv10');if(L>=25)unlockBadge('lv25')}

/* ---- Point d'entrée : chaque action du joueur ---- */
function track(ev,d){if(!session)return;d=d||{};
  const x={bet:XPV.bet,win:XPV.win+(d.odds>=3?XPV.bigwin:0),game:XPV.game+(d.win?XPV.gamewin:0),poker:XPV.poker,chest:XPV.chest,wheel:XPV.wheel,cal:XPV.cal,gift:XPV.gift,share:XPV.share,friend:XPV.friend,duel:XPV.duel}[ev]||0;
  missProgress(ev,d);
  if(ev==='bet')unlockBadge('bet1');
  if(ev==='win'){unlockBadge('win1');if(d.n>=2)unlockBadge('combi');if(d.n>=5)unlockBadge('combi5');if(d.odds>=10)unlockBadge('odds10')}
  if(ev==='poker')unlockBadge('poker');if(ev==='duelwin')unlockBadge('duel');
  if(ev==='share')state.shareDay=today();
  addXp(x);checkBadges();save()}
function scanBets(){if(!session)return;
  if(!state.xpInit){state.xpInit=1;state.xp=Math.max(state.xp||0,(state.bets||[]).length*XPV.bet+((state.stats&&state.stats.won)||0)*XPV.win);state.lv=lvInfo(state.xp).L;
    for(const b of state.bets){b.xa=1;if(b.status==='won')b.xw=1}save();return}
  if(!state.month||state.month.id!==monthId())state.month={id:monthId(),earned:0};
  for(const b of state.bets){const sp=[...new Set((b.sels||[]).map(s=>s.sp||((findMatch(s.matchId)||{}).sp)).filter(Boolean))];
    if(!b.xa){b.xa=1;track('bet',{sp,n:(b.sels||[]).length})}
    if(b.status==='won'&&!b.xw){b.xw=1;track('win',{sp,n:(b.sels||[]).length,odds:oBase(b),payout:b.payout})}}
  if(!ui.bdChk){ui.bdChk=1;checkBadges()}}

/* ---- Bonus du jour : coffre, calendrier, roue ---- */
const CAL=[{c:200},{c:300},{d:300},{c:500},{inv:'boost'},{d:800},{c:3000,d:2000,own:'fr_loyal'}];
function calNext(){const c=state.cal||{n:0,last:null};if(c.last===today())return{done:true,i:c.n};return{done:false,i:c.last===addDays(today(),-1)?(c.n%7)+1:1}}
const calReady=()=>!!session&&!calNext().done;
const WHEEL=[{t:'100',ic:'🪙',r:{c:100},w:20,col:'#ffcf3d'},{t:'250',ic:'🪙',r:{c:250},w:18,col:'#ff9f1a'},{t:'200',ic:'💎',r:{d:200},w:16,col:'#4fc3ff'},{t:'500',ic:'🪙',r:{c:500},w:12,col:'#ff5c8a'},
  {t:'Boost',ic:'🚀',r:{inv:'boost'},w:10,col:'#7a2cf5'},{t:'500',ic:'💎',r:{d:500},w:9,col:'#1f88e5'},{t:'Assur.',ic:'🛡️',r:{inv:'shield'},w:8,col:'#12a150'},{t:'2 000',ic:'💰',r:{c:2000},w:3,col:'#e0182d',big:true}];
function wheelBase(){const w=state.wheel||{};const used=w.day===today()?w.used||0:0;return Math.max(0,1+(state.shareDay===today()?1:0)-used)}
function wheelLeft(){if(!session)return 0;return wheelBase()+((state.inv&&state.inv.spin)||0)}
/* ---- barre Bonus / défis / événements ---- */
function hubItems(){const L=[],add=(id,ic,t,h,dot)=>{try{const x=h(false);if(x)L.push({id,ic,t,h,dot:!!(dot&&dot())})}catch(e){}};
  add('bonus','🎁','Bonus',()=>dailyRow(),()=>session&&(chestReady()||calReady()||wheelLeft()>0||missReady()>0));
  add('noel','🎄','Noël',()=>window.noelCards?noelCards():'',()=>window.aventN&&aventN()>0);
  add('pass','🎟️','Pass',()=>window.passCards?passCards():'',()=>window.passN&&passN()>0);
  add('defi','⚔️','Défi',()=>defiCard());
  add('concours','🎯','Score exact',()=>window.plusConcoursCard?plusConcoursCard():'');
  add('grille','🎰','Grille',()=>grilleBanner());
  L.push(...[]);try{const sv=survBanner(true);if(sv)L.push({id:'surv',ic:'💀',t:'Survivor',h:()=>survBanner(true),dot:/Choisis ton équipe/.test(sv)})}catch(e){}
  add('boost','🚀','Cote boostée',()=>boostCard());
  add('combo','🧩','Combiné',()=>comboCard());
  add('club','⚽','Club',()=>window.clubBanner?clubBanner():'');
  add('event','🎉','Événement',()=>eventBanner());
  add('amis','👥','Inviter',()=>invBanner());
  return L}
function hubBar(L,sel){if(!L.length)return'';const n=recupN();
  return '<div class="bxbar"><div class="bxbar-g">'+L.map(x=>'<button class="hb-i'+(x.id===sel?' sel':'')+'" data-hub="'+x.id+'"><span class="hb-c">'+x.ic+(x.dot?'<i></i>':'')+'</span><small>'+x.t+'</small></button>').join('')+'</div>'+
    (n&&session?'<button class="hb-all" data-recup="1">🎁 Tout récupérer <b>'+n+'</b></button>':'')+'</div>'}
function hubMini(L){if(!L.length)return'';const n=recupN(),T=[...L].sort((a,b)=>(b.dot?1:0)-(a.dot?1:0));
  // nombre d'icônes qui tiennent sur une ligne (icône 40 px + écart 8 px), sans couper le bouton Récupérer
  const vw=Math.min(innerWidth,(document.getElementById('view')||{}).clientWidth||innerWidth),btn=n&&session?(vw<380?84:136):0,room=vw-btn-(T.length>1?48:0);
  const max=Math.max(1,Math.min(T.length,Math.floor(room/48),6)),show=T.slice(0,max),rest=T.length-show.length;
  return '<div class="bxmini">'+show.map(x=>'<button class="bxm-i" data-hub="'+x.id+'" title="'+x.t+'" aria-label="'+x.t+'">'+x.ic+(x.dot?'<i></i>':'')+'</button>').join('')+
    (rest>0?'<button class="bxm-i bxm-more" data-hub="'+T[max].id+'" aria-label="Voir tous les bonus">+'+rest+'</button>':'')+
    (n&&session?'<button class="bxm-all" data-recup="1" aria-label="Tout récupérer">🎁 '+(vw<380?'':'Récupérer ')+'<b>'+n+'</b></button>':'')+'</div>'}
function recupN(){if(!session)return 0;let n=0;try{if(chestReady())n++;if(calReady())n++;n+=missReady();if(window.aventN)n+=aventN();if(window.passN)n+=passN()}catch(e){}return n}
function recupTout(){if(!session)return;const G=[];
  try{if(window.aventRecup)G.push(...aventRecup())}catch(e){}
  try{if(window.passRecup)G.push(...passRecup())}catch(e){}
  for(let k=0;k<10;k++)try{if(!chestReady())break;{const x=chestDraw(),i=CHEST.indexOf(x);if(state.chest&&state.chest.day===today())state.inv.chestx=Math.max(0,(state.inv.chestx||0)-1);state.chest={day:today(),i};
    const mul=evVal('chest');if(x.k==='coins')state.coins+=x.v*mul;else if(x.k==='dia')state.diamonds+=x.v*mul;else state.inv[x.v]=(state.inv[x.v]||0)+mul;track('chest');if(x.jp)unlockBadge('jackpot');G.push('🧰 Coffre : '+x.t+(mul>1?' ×2':''))}}catch(e){}
  try{if(calReady()){const N=calNext();if(!N.done){const r=CAL[N.i-1];state.cal={n:N.i,last:today()};giveRw(r);track('cal');if(N.i===7)unlockBadge('cal7');G.push('📅 Calendrier jour '+N.i+' : '+rwTxt(r))}}}catch(e){}
  try{const M=dmDay();dmList().forEach(m=>{if((M.p[m.id]||0)>=m.n&&!M.c.includes(m.id)){M.c.push(m.id);giveRw(m.rw);addXp(Math.round(XPV.mission/2));G.push('🎯 Mission : '+rwTxt(m.rw))}});
    if(M.c.length>=3&&!M.b){M.b=1;giveRw(DM_BONUS);addXp(XPV.mission);G.push('🎉 Bonus 3 missions : '+rwTxt(DM_BONUS))}}catch(e){}
  try{const W=missWeek();missList().forEach(m=>{if((W.p[m.id]||0)>=m.n&&!W.c.includes(m.id)){W.c.push(m.id);giveRw(m.rw);addXp(XPV.mission);G.push('🏅 Mission de la semaine : '+rwTxt(m.rw))}});if(W.c.length===missList().length)unlockBadge('allmiss')}catch(e){}
  save();renderAll();
  if(!G.length){toast('Tout est déjà récupéré ✓');return}
  bjSnd('win');winFx('fx-gold');
  celebrate('🎁','Tout est récupéré !','<div class="rc-l">'+G.map(x=>'<div>'+x+'</div>').join('')+'</div>'+(wheelLeft()>0?'<p>🎡 Il te reste <b>'+wheelLeft()+' tour'+(wheelLeft()>1?'s':'')+' de roue</b> à jouer !</p>':''))}
function dailyRow(){if(!session)return '';const c=chestReady(),k=calReady(),w=wheelLeft(),m=missReady();
  const it=(on,ic,t,a,s)=>'<button class="dr-b'+(on?' on':'')+'" '+a+'><span class="dr-ic">'+ic+(on?'<i></i>':'')+'</span><b>'+t+'</b><small>'+s+'</small></button>';
  return '<div class="drow"><div class="dr-h"><b>🎁 Bonus du jour</b>'+(c||k||w||m?'<span>'+[c,k,w>0,m>0].filter(Boolean).length+' à récupérer</span>':'<span>Tout est récupéré ✓</span>')+'</div><div class="dr-g">'+
    it(c,'🧰','Coffre','data-chest="1"',c?'À ouvrir':'Demain')+it(k,'📅','Calendrier','data-cal="1"',k?'Jour '+calNext().i+'/7':'Jour '+calNext().i+' ✓')+
    it(w>0,'🎡','Roue','data-wheel="1"',w>0?w+' tour'+(w>1?'s':''):'Demain')+it(m>0,'🎯','Missions','data-tab="prog"',m>0?m+' à récupérer':(session?dmDay().c.length+'/3 du jour':''))+'</div></div>'}
function openCal(){if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour récupérer vos cadeaux.');return}
  const V=$('#chestView'),N=calNext();V.classList.add('open');
  const cells=CAL.map((r,i)=>{const day=i+1,got=N.done?day<=N.i:day<N.i,cur=!N.done&&day===N.i;
    return '<div class="cal-c'+(got?' got':'')+(cur?' cur':'')+(day===7?' big':'')+'"><small>Jour '+day+'</small><i>'+(got?'✓':(r.own?'🎁':r.inv?(r.inv==='boost'?'🚀':'🛡️'):r.d&&!r.c?'💎':'🪙'))+'</i><b>'+rwTxt(r).replace(' + ','<br>+ ')+'</b></div>'}).join('');
  V.innerHTML='<div class="chv-in"><button class="chv-x" data-chestclose="1">×</button><h2>📅 Calendrier</h2><p class="chv-sub">Reviens chaque jour d\'affilée : le cadeau grossit, et le <b>7e jour</b> c\'est le gros lot avec le <b>Cadre Fidèle</b> exclusif ! Si tu rates un jour, tu recommences au jour 1.</p><div class="cal-g">'+cells+'</div>'+
    (N.done?'<p class="chv-sub">Reviens demain pour le jour '+((N.i%7)+1)+' (dans '+untilMidnight()+').</p><button class="bj-deal" data-chestclose="1">À demain !</button>':'<button class="bj-deal" data-calgo="1">Récupérer le jour '+N.i+'</button>')+'</div>'}
function calGo(){const N=calNext();if(N.done||!session)return;const r=CAL[N.i-1];state.cal={n:N.i,last:today()};giveRw(r);track('cal');if(N.i===7)unlockBadge('cal7');
  bjSnd(N.i===7?'bj':'win');winFx(N.i===7?'fx-gold':'fx-confetti');save();openCal();renderAll();
  toast('📅 Jour '+N.i+' : '+rwTxt(r)+' !');if(N.i===7)setTimeout(()=>celebrate('🎁','Semaine complète !','Tu as été là 7 jours de suite : <b>'+rwTxt(r)+'</b> !'),900)}
let wheelRot=0,wheelBusy=false;
function wheelSvg(){const n=WHEEL.length,a=360/n;let s='<svg viewBox="0 0 300 300" class="wh-svg"><circle cx="150" cy="150" r="148" fill="#2b1708"/>';
  WHEEL.forEach((x,i)=>{const t0=(i*a-a/2-90)*Math.PI/180,t1=(i*a+a/2-90)*Math.PI/180,R=140,p=(r,t)=>(150+r*Math.cos(t)).toFixed(1)+' '+(150+r*Math.sin(t)).toFixed(1);
    s+='<path d="M150 150 L'+p(R,t0)+' A'+R+' '+R+' 0 0 1 '+p(R,t1)+'Z" fill="'+x.col+'" stroke="#fff3c4" stroke-width="2"/>';
    s+='<g transform="rotate('+(i*a)+' 150 150)"><text x="150" y="44" text-anchor="middle" font-size="24">'+x.ic+'</text><text x="150" y="72" text-anchor="middle" font-size="15" font-weight="900" fill="#fff" font-family="system-ui" stroke="rgba(0,0,0,.35)" stroke-width="3" paint-order="stroke">'+x.t+'</text></g>'});
  for(let i=0;i<n;i++){const t=(i*a+a/2-90)*Math.PI/180;s+='<circle cx="'+(150+143*Math.cos(t)).toFixed(1)+'" cy="'+(150+143*Math.sin(t)).toFixed(1)+'" r="4" fill="#fff8d6"/>'}
  return s+'<circle cx="150" cy="150" r="26" fill="#ffd23f" stroke="#8a5a1a" stroke-width="4"/><text x="150" y="157" text-anchor="middle" font-size="18">⭐</text></svg>'}
function openWheel(){if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour tourner la roue.');return}
  const V=$('#chestView'),L=wheelLeft();V.classList.add('open');
  V.innerHTML='<div class="chv-in"><button class="chv-x" data-chestclose="1">×</button><h2>🎡 Roue de la fortune</h2><p class="chv-sub">1 tour gratuit par jour. <b>Partage un ticket ou ton lien</b> pour gagner un 2e tour !</p>'+
    '<div class="wh-box"><div class="wh-ptr"></div><div class="wh-wheel" id="whW" style="transform:rotate('+wheelRot+'deg)">'+wheelSvg()+'</div></div><div id="whRes"></div>'+
    (L>0?'<button class="bj-deal" id="whBtn" data-wheelgo="1">Tourner la roue ('+L+' tour'+(L>1?'s':'')+')</button>':
      (state.shareDay===today()?'<p class="chv-sub">Plus de tours aujourd\'hui. Reviens dans '+untilMidnight()+' !</p><button class="bj-deal" data-chestclose="1">À demain !</button>':'<button class="bj-deal" data-wheelshare="1">📤 Partager pour un tour bonus</button>'))+'</div>'}
function wheelGo(){if(wheelBusy||wheelLeft()<=0)return;wheelBusy=true;
  const T=WHEEL.reduce((a,x)=>a+x.w,0);let r=bjRand(T),i=0;for(;i<WHEEL.length;i++){if(r<WHEEL[i].w)break;r-=WHEEL[i].w}const x=WHEEL[i];
  const w=state.wheel&&state.wheel.day===today()?state.wheel:{day:today(),used:0};if(wheelBase()>0)w.used++;else state.inv.spin=Math.max(0,(state.inv.spin||0)-1);state.wheel=w;giveRw(x.r);track('wheel');if(x.big)unlockBadge('wheelbig');save();
  const a=360/WHEEL.length,target=((-i*a)%360+360)%360,cur=((wheelRot%360)+360)%360,from=wheelRot;wheelRot+=360*5+((target-cur+360)%360)+(bjRand(21)-10)*a/40;
  const el=$('#whW'),B=$('#whBtn');if(B){B.disabled=true;B.textContent='…'}
  if(el){el.style.transform='rotate('+from+'deg)';void el.offsetWidth;el.style.transition='transform 4.2s cubic-bezier(.12,.62,.1,1)';el.style.transform='rotate('+wheelRot+'deg)'}
  for(let k=0;k<22;k++)setTimeout(()=>bjSnd('tick'),Math.pow(k/22,2.2)*3900);
  setTimeout(()=>{wheelBusy=false;bjSnd(x.big?'bj':'win');winFx(x.big?'fx-gold':'fx-confetti');
    const R=$('#whRes');if(R)R.innerHTML='<div class="chv-rew'+(x.big?' jp':'')+'"><i>'+x.ic+'</i><b>'+rwTxt(x.r)+'</b><span>Ajouté à ton compte</span></div>';
    const L=wheelLeft(),Bt=$('#whBtn');if(Bt){Bt.disabled=false;if(L>0){Bt.textContent='Tourner encore ('+L+')'}else{Bt.textContent='Super !';Bt.removeAttribute('data-wheelgo');Bt.setAttribute('data-chestclose','1')}}
    renderAll()},4400)}

/* ---- Pari boosté du jour ---- */
function boostMatch(){const vis=visibleMatches().filter(m=>status(m)==='avenir'&&m.sp==='foot'&&dkey(new Date(m.ko))===today()&&m.o&&m.o.length===3);
  if(!vis.length)return null;const top=vis.sort((a,b)=>compRank(a)-compRank(b)||a.ko-b.ko).slice(0,4);const m=top[hstr(today())%top.length];
  const fav=m.o[0]<=m.o[2]?'1':'2',base=oddsOf(m,'1x2',fav);return{m,opt:fav,base,odds:Math.round(base*1.3*100)/100}}
function boostCard(){const B=boostMatch();if(!B)return '';const m=B.m,lbl=B.opt==='1'?m.home:m.away,on=ui.slip.some(s=>s.matchId===m.id&&s.bo);
  return '<div class="bo-card"><div class="bo-h"><b>🚀 Cote boostée du jour</b><span>'+m.flag+' '+esc(m.comp)+' · '+hhmm(m.ko)+'</span></div><div class="bo-m"><b>'+esc(m.home)+' – '+esc(m.away)+'</b><span>'+esc(lbl)+' gagne</span></div>'+
    '<button class="bo-b'+(on?' on':'')+'" data-boostbet="1"><s>'+fo(B.base)+'</s><b>'+foN(B.odds)+'</b><small>'+(on?'Dans le coupon ✓':'Mise max 10 000')+'</small></button></div>'}
function addBoost(){const B=boostMatch();if(!B)return;const i=ui.slip.findIndex(s=>s.matchId===B.m.id&&s.mk==='1x2');if(i>=0)ui.slip.splice(i,1);
  if(!ui.slip.some(s=>s.bo)){const s={matchId:B.m.id,mk:'1x2',opt:B.opt,bo:B.odds};ui.slip.push(s);ui.stakes[selKey(s)]=100}else{ui.slip=ui.slip.filter(s=>!s.bo)}
  renderSlip();renderView();if(ui.slip.some(s=>s.bo))$('#aside')&&$('#aside').classList.add('open')}

/* ---- Chat du match ---- */
const MC={key:null,title:'',msgs:[],last:0,timer:null,sending:false,cnt:{},cntAt:0};
const MC_ERR={trop_vite:'Doucement : attends quelques secondes entre deux messages.',trop_long:'Message trop long (200 caractères maximum).',vide:'Écris un message.',
  interdit:'Message bloqué : pas de liens, de réseaux sociaux (Snap, Insta…) ni de numéros de téléphone.',insulte:'Message bloqué : reste respectueux 🙏',session:ERR.session};
function mcKey(m){return dkey(new Date(m.ko))+'-'+hstr(String(m.home).toLowerCase()+'|'+String(m.away).toLowerCase()).toString(36)}
function mcBtn(m,full){const k=mcKey(m),n=MC.cnt[k]||0;if(!full&&!n)return '';
  return '<button class="mc-chat'+(full?'':' sm')+'" data-mchat="'+esc(k)+'" data-mct="'+esc(m.home+' – '+m.away)+'">💬 '+(full?'Chat du match':'')+(n?' <b>'+n+'</b>':'')+'</button>'}
async function mcCounts(){if(Date.now()-MC.cntAt<60e3)return;MC.cntAt=Date.now();
  try{const ids=[...new Set(visibleMatches().filter(m=>status(m)!=='annule'&&Math.abs(m.ko-Date.now())<36*3600e3).map(mcKey).concat(Object.values(LV||{}).map(mcKey)))].slice(0,150);if(!ids.length)return;
    const r=await rpc('chatm_comptes',{p_ids:ids});const old=JSON.stringify(MC.cnt);MC.cnt=r||{};if(old!==JSON.stringify(MC.cnt)&&(ui.tab==='matchs'||ui.tab==='live'))renderView()}catch(e){}}
function mcOpen(key,title){MC.key=key;MC.title=title;MC.msgs=[];MC.last=0;
  popup('<div class="mcx"><div class="mcx-h"><b>💬 '+esc(title)+'</b><small>Chat du match · tous les joueurs</small></div><div class="mcx-l" id="mcxL">'+skel('chat',4)+'</div>'+
    (session?'<form class="chat-form mcx-f" id="mcxF" autocomplete="off"><input id="mcxIn" maxlength="200" placeholder="Ton message…" enterkeyhint="send"><button type="submit" aria-label="Envoyer">➤</button></form><div class="err" id="mcxE"></div>'
      :'<div class="chat-login"><button class="btn" data-auth="login">Connecte-toi pour écrire</button></div>')+
    '<p class="chat-rules">Reste respectueux. Pas de liens, pas de réseaux sociaux, jamais d\'informations personnelles. ⚠️ = signaler un message.</p></div>');
  mcPoll()}
function mcHtml(){if(!MC.msgs.length)return '<div class="chat-empty">👋 Aucun message sur ce match.<br>Lance la discussion !</div>';const me=session&&session.pseudo.toLowerCase(),adm=isAdmin();
  return MC.msgs.map(m=>{const mine=m.pseudo.toLowerCase()===me;return '<div class="cm'+(mine?' me':'')+'"><div class="cb"><div class="cn">'+(mine?'Toi':'<span class="cm-pf" data-prof="'+esc(m.pseudo)+'" role="button" title="Voir le profil">'+esc(m.pseudo)+'</span>')+' <small>'+hhmm(m.ts)+'</small>'+
    (!mine&&session?' <button class="mcx-r" data-mcsig="'+m.id+'" title="Signaler">⚠️</button>':'')+(adm?' <button class="mcx-r" data-mcdel="'+m.id+'" title="Supprimer">🗑️</button>':'')+'</div><div class="ct">'+mention(m.texte)+'</div></div></div>'}).join('')}
function mcRender(){const L=document.getElementById('mcxL');if(!L)return false;const atB=L.scrollHeight-L.scrollTop-L.clientHeight<60||!L.dataset.r;L.innerHTML=mcHtml();L.dataset.r='1';if(atB)L.scrollTop=L.scrollHeight;return true}
async function mcPoll(){clearTimeout(MC.timer);if(!document.getElementById('mcxL')||!$('#popModal').classList.contains('open')){MC.key=null;return}
  try{const r=await rpc('chatm_lire',{p_match:MC.key,p_apres:MC.last});if(Array.isArray(r)&&r.length){MC.msgs=MC.msgs.concat(r).slice(-100);MC.last=r[r.length-1].id}mcRender()}
  catch(e){const L=document.getElementById('mcxL');if(L&&/function|404|PGRST/i.test(e.message||''))L.innerHTML='<div class="chat-empty">Le chat des matchs n\'est pas encore activé.</div>'}
  MC.timer=setTimeout(mcPoll,document.visibilityState==='visible'?4000:15000)}
document.addEventListener('submit',async e=>{if(e.target.id!=='mcxF')return;e.preventDefault();if(!session||MC.sending)return;
  const inp=$('#mcxIn'),t=inp.value.trim(),er=$('#mcxE');if(!t)return;MC.sending=true;er.textContent='';
  try{await rpc('chatm_envoyer',{p_token:session.token,p_match:MC.key,p_texte:t});inp.value='';MC.cnt[MC.key]=(MC.cnt[MC.key]||0)+1;await mcPoll()}
  catch(err){er.textContent=MC_ERR[err.code]||'Envoi impossible, réessaie.';if(err.code==='session')logout(ERR.session)}MC.sending=false;inp.focus()});
document.addEventListener('click',async e=>{const a=e.target.closest('[data-mchat],[data-mcsig],[data-mcdel]');if(!a)return;e.preventDefault();e.stopPropagation();
  if(a.dataset.mchat){mcOpen(a.dataset.mchat,a.dataset.mct||'Match');return}
  if(a.dataset.mcsig){try{await rpc('chatm_signaler',{p_token:session.token,p_id:+a.dataset.mcsig});toast('Merci, le message a été signalé')}catch(err){toast('Signalement impossible')}return}
  if(a.dataset.mcdel){try{await rpc('chatm_suppr',{p_token:session.token,p_id:+a.dataset.mcdel});MC.msgs=MC.msgs.filter(m=>m.id!==+a.dataset.mcdel);mcRender()}catch(err){toast('Suppression impossible')}}},true);

/* ---- Le Survivant ---- */
const SV={d:null,t:0,busy:false};
function fdate(d){return d.toLocaleDateString((window.PC_LOC||'fr-FR'),{weekday:'short',day:'numeric',month:'short'})}
const SV_ERR={commence:'Ce match a déjà commencé.',deja_prise:'Tu as déjà utilisé cette équipe cette semaine.',verrouille:'Ton match du jour a commencé : ton choix est bloqué.',
  elimine:'Tu es éliminé pour cette saison.',pas_inscrit:'Inscris-toi d\'abord.',trop_tard:'Les inscriptions sont fermées (lundi → mercredi).',fini:'La saison est terminée.',match:'Match introuvable.',pas_aujourdhui:'Tu ne peux choisir qu\'un match du jour.',session:ERR.session};
async function svLoad(force){if(SV.busy||(!force&&Date.now()-SV.t<60e3))return;SV.busy=true;
  try{SV.d=await rpc('surv_get',{p_token:session?session.token:null});SV.t=Date.now()}catch(e){SV.d=SV.d||{off:1}}SV.busy=false;
  if(ui.tab==='surv'||ui.tab==='matchs'||ui.tab==='bj')renderView()}
function svToday(){const d=SV.d;return d&&!d.off?(d.choix||[]).find(c=>c.jour===d.auj):null}
function survBanner(big){if(!SV.d){setTimeout(()=>svLoad(),0);return ''}const d=SV.d;if(d.off)return '';
  const me=d.moi,tc=svToday(),alive=me&&me.vivant&&d.statut==='ouvert';
  const st=d.statut!=='ouvert'?'Saison terminée · nouvelle saison lundi':!me?(d.peut_rejoindre?'Gratuit · inscriptions ouvertes jusqu\'à mercredi':'Inscriptions fermées · prochaine saison lundi'):!me.vivant?'💀 Éliminé · rejoue lundi':tc?'✅ Ton choix du jour : '+esc(frn(tc.equipe)):'⚠️ Choisis ton équipe du jour !';
  if(!big&&!(alive&&!tc)&&me)return '';
  return '<button class="sv-ban'+(alive&&!tc?' hot':'')+'" data-tab="surv"><i>🧟</i><span><b>Le Survivant</b><small>'+st+'</small></span><em>'+nf(d.cagnotte||0)+' 🪙<small>'+(d.vivants||0)+' en vie</small></em></button>'}
function svMatches(){const d=SV.d,now=Date.now();return FIX&&d?visibleMatches().filter(m=>m.sp==='foot'&&m.day===d.auj&&m.rh&&status(m)!=='annule').sort((a,b)=>compRank(a)-compRank(b)||a.ko-b.ko):[]}
function renderSurv(){if(!SV.d||Date.now()-SV.t>60e3)setTimeout(()=>svLoad(),0);const d=SV.d;
  let h='<div class="sv"><button class="back" data-tab="matchs">← Matchs</button>';
  if(!d)return h+skel('cards',2)+'</div>';
  if(d.off)return h+'<p class="sv-hint">Le Survivant n\'est pas encore activé (il faut lancer <b>supabase-survivant.sql</b> dans Supabase).</p></div>';
  const mon=new Date(d.saison+'T12:00:00');
  h+='<div class="sv-hero"><i>🧟</i><h2>Le Survivant</h2><p>Saison du lundi '+mon.getDate()+' '+['janv.','févr.','mars','avril','mai','juin','juil.','août','sept.','oct.','nov.','déc.'][mon.getMonth()]+'</p>'+
     '<div class="sv-st"><span><b>'+nf(d.cagnotte)+' 🪙</b><small>cagnotte</small></span><span><b>'+d.inscrits+'</b><small>inscrits</small></span><span><b>'+d.vivants+'</b><small>encore en vie</small></span></div></div>';
  const me=d.moi,tc=svToday(),used=new Set((d.choix||[]).filter(c=>c.jour!==d.auj).map(c=>c.equipe));
  if(d.statut!=='ouvert'){h+='<div class="sv-box">🏁 <b>Saison terminée !</b><br>Une nouvelle saison commence lundi. Inscriptions du lundi au mercredi.</div>'}
  else if(!session){h+='<div class="sv-box"><b>Crée ton compte gratuit pour jouer.</b><br><button class="pbtn" data-auth="signup" style="margin-top:10px">Créer mon compte</button></div>'}
  else if(!me){h+=d.peut_rejoindre?'<button class="sv-join" id="svJoin">🧟 Je participe (gratuit)</button>':'<div class="sv-box">Les inscriptions sont fermées pour cette saison (lundi → mercredi). Reviens <b>lundi</b> !</div>'}
  else if(!me.vivant){h+='<div class="sv-box ko">💀 <b>Éliminé</b>'+(me.elimine_le?' le '+fdate(new Date(me.elimine_le+'T12:00:00')):'')+(me.raison==='oubli'?' : pas de choix ce jour-là.':me.raison?' : '+esc(frn(me.raison))+' n\'a pas gagné.':'.')+'<br>Rendez-vous lundi pour une nouvelle saison.</div>'}
  else{const M=svMatches(),now=Date.now();const lock=tc&&new Date(tc.ko).getTime()<=now;
    h+='<div class="sv-sec"><b>🎯 Ton équipe du jour</b><small>'+(tc?(lock?'Match en cours ou terminé : ton choix est bloqué.':'Tu peux changer jusqu\'au coup d\'envoi.'):'Choisis UNE équipe qui va gagner aujourd\'hui. Nul ou défaite = éliminé.')+'</small></div>';
    if(tc&&tc.res==='x')h+='<div class="sv-box ko">💀 '+esc(frn(tc.equipe))+' n\'a pas gagné… Tu seras éliminé ce soir.</div>';
    if(!M.length)h+='<div class="sv-box">Pas de match de foot aujourd\'hui : tu es qualifié d\'office pour demain 🙂</div>';
    else h+='<div class="sv-list">'+M.map(m=>{const started=m.ko<=now,isM=tc&&tc.fid===m.id;
      const btn=(raw,name)=>{const me2=isM&&tc.equipe===raw,u=used.has(raw),dis=started||lock||u;
        return '<button class="sv-t'+(me2?' on':'')+(u?' used':'')+'" '+(dis?'disabled ':'')+'data-svpick="'+esc(m.id)+'" data-sveq="'+esc(raw)+'">'+esc(name)+(u?'<small>déjà utilisée</small>':'')+'</button>'};
      return '<div class="sv-m'+(started?' off':'')+'"><div class="sv-mh">'+m.flag+' '+esc(m.comp)+' · '+(started?'commencé':hhmm(m.ko))+'</div><div class="sv-mt">'+btn(m.rh,m.home)+'<span>vs</span>'+btn(m.ra,m.away)+'</div></div>'}).join('')+'</div>'}
  if(me&&(d.choix||[]).length)h+='<div class="sv-sec"><b>📜 Mon parcours</b></div><div class="sv-hist">'+(d.choix||[]).map(c=>'<div><span>'+fdate(new Date(c.jour+'T12:00:00'))+'</span><b>'+esc(frn(c.equipe))+'</b><small>contre '+esc(frn(c.adv))+'</small><em>'+(c.res==='v'?'✅':c.res==='x'?'❌':c.res==='a'?'↩️':'⏳')+'</em></div>').join('')+'</div>';
  h+='<div class="sv-sec"><b>🧟 Encore en vie</b></div><div class="sv-surv">'+((d.survivants||[]).map(x=>'<span>'+esc(x)+'</span>').join('')||'<small>Personne pour l\'instant</small>')+'</div>';
  if((d.derniers||[]).length)h+='<div class="sv-sec"><b>🏆 Derniers gagnants</b></div><div class="sv-surv">'+d.derniers.map(x=>'<span>'+esc(x.pseudo)+' · +'+nf(x.gain)+' 🪙</span>').join('')+'</div>';
  h+='<div class="sv-rules"><b>Les règles</b><ul><li>Inscription <b>gratuite</b>, du lundi au mercredi.</li><li>Chaque jour, choisis <b>une équipe de foot</b> qui va <b>gagner</b> son match. Nul ou défaite : éliminé.</li><li>Pas de choix un jour où il y a des matchs : éliminé.</li><li>Une équipe ne peut servir <b>qu\'une fois</b> par saison.</li><li>Dimanche soir (ou dès qu\'il ne reste qu\'un survivant), les survivants se partagent la <b>cagnotte</b> : 200 000 🪙 + 20 000 🪙 par inscrit.</li><li>Si tous les survivants tombent le même jour, ils gagnent tous ensemble.</li></ul></div>';
  return h+'</div>'}
document.addEventListener('click',async e=>{const j=e.target.closest('#svJoin'),pk=e.target.closest('[data-svpick]');if(!j&&!pk)return;e.preventDefault();if(!session||SV.busy)return;
  try{SV.busy=true;SV.d=j?await rpc('surv_rejoindre',{p_token:session.token}):await rpc('surv_choisir',{p_token:session.token,p_fid:pk.dataset.svpick,p_equipe:pk.dataset.sveq});SV.t=Date.now();
    if(j){winFx('fx-confetti');toast('🧟 Tu participes au Survivant ! Choisis ton équipe du jour.')}else{toast('✅ Choix enregistré : '+frn(pk.dataset.sveq));track('surv')}}
  catch(err){toast(SV_ERR[err.code]||'Impossible pour l\'instant, réessaie.');if(err.code==='session')logout(ERR.session)}
  SV.busy=false;renderView()});

/* ---- Combiné du jour ---- */
function comboPicks(){const B=boostMatch(),now=Date.now();
  const L=visibleMatches().filter(m=>status(m)==='avenir'&&m.ko>now+20*60e3&&m.ko<now+30*3600e3&&m.sp==='foot'&&Array.isArray(m.o)&&m.o.length===3&&(!B||m.id!==B.m.id))
    .map(m=>{const three=m.o.length===3,fi=three?(m.o[0]<=m.o[2]?0:2):(m.o[0]<=m.o[1]?0:1),opt=three?(fi===0?'1':'2'):(fi===0?'1':'2'),od=oddsOf(m,'1x2',opt);return{m,opt,od}})
    .filter(x=>x.od&&x.od>=1.22&&x.od<=1.9&&getOpt(x.m,'1x2',x.opt)).sort((a,b)=>compRank(a.m)-compRank(b.m)||a.m.ko-b.m.ko).slice(0,12);
  if(L.length<3)return null;const h=hstr(today()+'combo'),out=[],used=new Set();
  for(let i=0;out.length<3&&i<L.length*2;i++){const x=L[(h+i*7)%L.length];if(used.has(x.m.id))continue;used.add(x.m.id);out.push(x)}
  return out.length===3?out:null}
function comboCard(){const P=comboPicks();if(!P)return '';const tot=P.reduce((a,x)=>a*x.od,1),on=P.every(x=>inSlip(x.m.id,'1x2',x.opt));
  return '<div class="cb-card"><div class="cb-h"><b>🧩 Le combiné du jour</b><span>3 favoris choisis pour toi</span></div>'+
    P.map(x=>'<div class="cb-l"><span>'+x.m.flag+' '+esc(x.opt==='1'?x.m.home:x.m.away)+' gagne</span><small>'+esc(x.m.home)+' – '+esc(x.m.away)+' · '+hhmm(x.m.ko)+'</small><b>'+foN(x.od)+'</b></div>').join('')+
    '<button class="cb-b'+(on?' on':'')+'" data-combo="1">'+(on?'✓ Dans le coupon':'Ajouter au coupon')+' · cote <b>'+foN(Math.round(tot*100)/100)+'</b></button></div>'}
function addCombo(){const P=comboPicks();if(!P)return;const on=P.every(x=>inSlip(x.m.id,'1x2',x.opt));
  if(on){ui.slip=ui.slip.filter(s=>!P.some(x=>s.matchId===x.m.id&&s.mk==='1x2'&&s.opt===x.opt))}
  else for(const x of P){ui.slip=ui.slip.filter(s=>!(s.matchId===x.m.id&&s.mk==='1x2'));if(ui.slip.length>=12)break;const s={matchId:x.m.id,mk:'1x2',opt:x.opt};ui.slip.push(s);if(!(selKey(s) in ui.stakes))ui.stakes[selKey(s)]=100}
  if(!on){ui.mode='combi';if(!(+ui.combi>0))ui.combi=1000}renderSlip();renderView();if(!on){$('#aside')&&$('#aside').classList.add('open');toast('🧩 Combiné du jour ajouté : choisis ta mise')}}
document.addEventListener('click',e=>{if(e.target.closest('[data-combo]')){e.preventDefault();addCombo()}});
document.addEventListener('click',e=>{if(e.target.closest('[data-tutoopen]')){e.preventDefault();tutoOpen()}});

/* ---- Tutoriel du premier lancement ---- */
const TUTO=[['⚽','Bienvenue sur PronoClub','Parie <b>gratuitement</b> sur les vrais matchs. Tu reçois <b>20 000 pièces chaque jour</b>, et tu ne mises jamais d\'argent réel.'],
 ['🎫','Comment parier','Touche une <b>cote</b> pour l\'ajouter au coupon, choisis ta mise en pièces et valide. Si tu as raison, tu gagnes des <b>diamants 💎</b> pour la boutique.'],
 ['🏟️','Mon Club','Dans l\'onglet <b>Jeux</b> : crée ton club, ouvre des packs de <b>vrais joueurs</b> et joue toi-même les matchs avec le joystick. La <b>Coupe du week-end</b> t\'attend chaque samedi.'],
 ['🎯','Reviens chaque jour','<b>Missions du jour</b>, combiné du jour, Grille du jour, coffre, roue et série de connexion : plus tu viens, plus tu gagnes.'],
 ['👥','Avec tes potes','Invite tes amis (ils reçoivent des pièces en plus), affrontez-vous dans une <b>ligue</b> et discute pendant les matchs dans le <b>chat du match</b>.']];
function tutoOpen(){if(document.getElementById('tuto'))return;let i=0;const ov=document.createElement('div');ov.id='tuto';ov.className='tuto';
  const draw=()=>{const t=TUTO[i];ov.innerHTML='<div class="tuto-b"><button class="tuto-x" data-tu="skip">Passer</button><div class="tuto-ic">'+t[0]+'</div><h2>'+t[1]+'</h2><p>'+t[2]+'</p><div class="tuto-d">'+TUTO.map((_,k)=>'<i class="'+(k===i?'on':'')+'"></i>').join('')+'</div>'+
    '<div class="tuto-n">'+(i>0?'<button class="alt" data-tu="prev">‹ Retour</button>':'<span></span>')+'<button data-tu="'+(i<TUTO.length-1?'next':'end')+'">'+(i<TUTO.length-1?'Suivant ›':'C\'est parti ! 🚀')+'</button></div></div>'};
  draw();document.body.appendChild(ov);setTimeout(()=>ov.classList.add('in'),20);
  const end=()=>{lsSet('pc_tuto','1');ov.classList.remove('in');setTimeout(()=>ov.remove(),250)};
  ov.addEventListener('click',e=>{const b=e.target.closest('[data-tu]');if(!b)return;const a=b.dataset.tu;if(a==='next'){i++;draw()}else if(a==='prev'){i--;draw()}else end()});
  let x0=null;ov.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});ov.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)<50)return;if(dx<0&&i<TUTO.length-1){i++;draw()}else if(dx>0&&i>0){i--;draw()}},{passive:true})}

/* ---- Tendances : ce que les joueurs ont choisi ---- */
let tendAt=0,tendBusy=false;ui.tend={};
async function loadTend(){if(tendBusy||Date.now()-tendAt<180e3)return;tendBusy=true;tendAt=Date.now();
  try{const ids=visibleMatches().filter(m=>status(m)==='avenir').map(m=>m.id).slice(0,80);if(!ids.length){tendBusy=false;return}
    const r=await rpc('tendances',{p_ids:ids});const T={};for(const x of r||[]){const k=x.m+'|'+x.k;T[k]=T[k]||{};T[k][x.o]=x.n}ui.tend=T;if(ui.tab==='matchs')renderView()}catch(e){}
  tendBusy=false}
function tendPct(mid,mk,opt){const T=ui.tend[mid+'|'+mk];if(!T)return null;const tot=Object.values(T).reduce((a,b)=>a+b,0);if(tot<3)return null;return{p:Math.round(100*(T[opt]||0)/tot),tot}}
function tendBar(m){const k=marketsOf(m)[0];if(!k)return '';const T=ui.tend[m.id+'|'+k.key];if(!T)return '';const tot=Object.values(T).reduce((a,b)=>a+b,0);if(tot<3)return '';
  const o=k.opts(m),best=o.reduce((a,x)=>(T[x.id]||0)>(T[a.id]||0)?x:a,o[0]);
  return '<div class="td-bar"><span>👥 <b>'+Math.round(100*(T[best.id]||0)/tot)+' %</b> des joueurs ont pris <b>'+esc(best.label)+'</b> ('+tot+' joueurs)</span><div>'+o.map((x,i)=>'<i style="width:'+(100*(T[x.id]||0)/tot)+'%" class="c'+i+'"></i>').join('')+'</div></div>'}

/* ---- Duels sur un match ---- */
const DUEL_ERR={pas_amis:'Vous devez être amis.',mise_invalide:'Mise entre 50 et 5 000 pièces.',match_commence:'Le match commence bientôt : trop tard pour un duel.',trop_de_duels:'5 duels en attente maximum.',pas_assez:'Pas assez de pièces.',resync:'Rechargez l\'appli puis réessayez.',plus_dispo:'Ce duel n\'est plus disponible.',soi_meme:'Impossible.'};
let duelSt={m:null,ami:null,choix:null};
function duelOpen(mid){if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour défier vos amis.');return}
  const m=findMatch(mid);if(!m||status(m)!=='avenir')return;duelSt={m:mid,ami:duelSt.m===mid?duelSt.ami:null,choix:duelSt.m===mid?duelSt.choix:null};
  if(!Array.isArray(ui.amis)){loadAmis().then(()=>duelOpen(mid));return}
  const amis=ui.amis.filter(a=>a.statut==='amis'),three=SPORTS[m.sp].three,k=marketsOf(m)[0],opts=k.opts(m);
  if(!amis.length){popup('<div class="pop-ic big">⚔️</div><h3>Pas encore d\'amis</h3><p>Ajoute des amis pour les défier sur un match.</p><div class="pop-btns"><button class="pbtn" data-social="amis" data-tab="chat">🤝 Mes amis</button></div>');return}
  const c=state.coins,q=[100,250,500,1000].filter(v=>v<=c);
  popup('<div class="pop-ic big">⚔️</div><h3>Duel : '+esc(m.home)+' – '+esc(m.away)+'</h3><p>Choisis ton pronostic : ton ami gagne si le résultat est différent. <b>Le gagnant prend les deux mises.</b></p>'+
    '<div class="du-l">1. Ton ami</div><div class="du-f">'+amis.map(a=>'<button class="du-a'+(duelSt.ami===a.pseudo?' on':'')+'" data-duelami="'+esc(a.pseudo)+'">'+pav(a.pseudo,a.deco)+'<span>'+esc(a.pseudo)+'</span></button>').join('')+'</div>'+
    '<div class="du-l">2. Ton pronostic</div><div class="du-c">'+opts.filter(o=>three||o.id!=='N').map(o=>'<button class="du-o'+(duelSt.choix===o.id?' on':'')+'" data-duelchoix="'+o.id+'">'+esc(o.label)+'</button>').join('')+'</div>'+
    '<div class="du-l">3. La mise de chacun</div><div class="gift-q">'+q.map(v=>'<button data-giftq="'+v+'">'+nf(v)+'</button>').join('')+'</div><input id="giftN" class="gift-in" type="number" inputmode="numeric" min="50" max="5000" placeholder="Mise (50 à 5 000)">'+
    '<div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="duelSend">⚔️ Envoyer le défi</button><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>')}
async function duelSend(btn){const m=findMatch(duelSt.m),er=$('#giftErr'),n=Math.floor(+($('#giftN')||{}).value||0);
  if(!m)return;if(!duelSt.ami){er.textContent='Choisis un ami.';return}if(!duelSt.choix){er.textContent='Choisis ton pronostic.';return}
  if(n<50||n>5000){er.textContent='Mise entre 50 et 5 000 pièces.';return}if(n>state.coins){er.textContent='Tu n\'as que '+nf(state.coins)+' pièces.';return}
  const o=marketsOf(m)[0].opts(m).find(x=>x.id===duelSt.choix);btn.disabled=true;btn.textContent='Envoi…';
  try{await pkFlush();const r=await rpc('duel_proposer',{p_token:session.token,p_pseudo:duelSt.ami,p_match:m.id,p_label:m.home+' – '+m.away,p_ko:new Date(m.ko).toISOString(),p_choix:duelSt.choix,p_choix_label:o?o.label:duelSt.choix,p_mise:n});
    if(r&&typeof r.pieces==='number')state.coins=r.pieces;track('duel');save();renderAll();closePop();celebrate('⚔️','Défi envoyé !','<b>'+esc(duelSt.ami)+'</b> doit accepter avant le coup d\'envoi. Sinon ta mise t\'est rendue.');ui.duels=null}
  catch(e){er.textContent=DUEL_ERR[e.code]||(isMissingFn(e)?'Les duels ne sont pas encore activés.':'Envoi impossible, réessayez.');btn.disabled=false;btn.textContent='⚔️ Envoyer le défi'}}
let duelSeen=new Set(),duelBusy=false;
async function loadDuels(pop){if(!session||!synced||duelBusy)return;duelBusy=true;
  try{ui.duels=await rpc('duel_liste',{p_token:session.token})||[];
    if(pop){const inv=ui.duels.find(d=>!d.moi_a&&d.statut==='invite'&&!duelSeen.has(d.id));if(inv){duelSeen.add(inv.id);
      popup('<div class="pop-ic big">⚔️</div><h3>'+esc(inv.adv)+' te défie !</h3><p><b>'+esc(inv.label)+'</b><br>'+esc(inv.adv)+' a pris <b>'+esc(inv.choix_label)+'</b>. Tu gagnes si c\'est un autre résultat.<br>Mise : <b>'+nf(inv.mise)+' pièces</b> chacun · le gagnant remporte <b>'+nf(inv.mise*2)+'</b>.</p><div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" data-duelok="'+inv.id+'" data-mise="'+inv.mise+'">Accepter</button><button class="pbtn ghost2" data-duelno="'+inv.id+'">Refuser</button></div>')}}
    if(ui.tab==='chat'&&ui.social==='amis'&&!document.querySelector('#view input:focus'))renderView()}
  catch(e){if(isMissingFn(e))ui.duels='off'}
  duelBusy=false}
async function duelAnswer(id,ok,mise,btn){const er=$('#giftErr');if(ok&&mise>state.coins){if(er)er.textContent='Il te faut '+nf(mise)+' pièces.';return}
  if(btn)btn.disabled=true;try{if(ok)await pkFlush();const r=await rpc('duel_repondre',{p_token:session.token,p_id:id,p_ok:ok});if(r&&typeof r.pieces==='number'){state.coins=r.pieces;save();renderAll()}closePop();toast(ok?'⚔️ Duel accepté !':'Duel refusé');loadDuels()}
  catch(e){if(er)er.textContent=DUEL_ERR[e.code]||'Impossible, réessayez.';if(btn)btn.disabled=false}}
function duelsHtml(){const D=ui.duels;if(D==='off'||!Array.isArray(D)||!D.length)return '';
  const st=d=>d.statut==='invite'?(d.moi_a?'<button class="fl-act" data-duelcancel="'+d.id+'">Annuler</button>':'<button class="fl-act ok" data-duelok="'+d.id+'" data-mise="'+d.mise+'">Accepter</button><button class="fl-act" data-duelno="'+d.id+'">Refuser</button>')
    :d.statut==='accepte'?'<span class="du-s">⏳ En cours</span>':d.statut==='gagne_a'?(d.moi_a?'<span class="du-s w">🏆 Gagné</span>':'<span class="du-s l">Perdu</span>'):d.statut==='gagne_b'?(d.moi_a?'<span class="du-s l">Perdu</span>':'<span class="du-s w">🏆 Gagné</span>'):'<span class="du-s">'+({refuse:'Refusé',annule:'Annulé',expire:'Expiré',rembourse:'Remboursé'}[d.statut]||'')+'</span>';
  return '<h3 class="day">⚔️ Duels</h3><div class="am-list du-list">'+D.map(d=>'<div class="du-r"><div><b>'+esc(d.label)+'</b><small>vs '+esc(d.adv)+' · '+nf(d.mise)+' 🪙 · '+(d.moi_a?'tu as pris':esc(d.adv)+' a pris')+' « '+esc(d.choix_label)+' »'+(d.score?' · '+esc(d.score):'')+'</small></div>'+st(d)+'</div>').join('')+'</div>'}

/* ---- Récompenses serveur : duels, saisons, tournoi ---- */
let moreBusy=false;
async function claimMore(){if(!session||!synced||moreBusy)return;moreBusy=true;
  const go=async(fn,cb)=>{try{const r=await rpc(fn,{p_token:session.token});if(Array.isArray(r)&&r.length)cb(r)}catch(e){}};
  await go('duel_encaisser',r=>{let t=0;for(const x of r){t+=x.gain||0;if(/gagne/.test(x.statut)){track('duelwin');celebrate('⚔️','Duel gagné !','Tu as battu <b>'+esc(x.adv)+'</b> : <b>+'+nf(x.gain)+' pièces</b> !')}}state.coins+=t;save();renderAll()});
  await go('saison_recevoir',r=>{let t=0;for(const x of r){t+=x.montant||0;if(x.rang===1&&!state.owned.includes('t_saison')){state.owned.push('t_saison');state.title='Champion de saison'}
    celebrate('🏆',saisonNom(x.mois)+' terminée !','Tu finis <b>'+(x.rang===1?'1er':x.rang+'e')+'</b> : <b>+'+nf(x.montant)+' pièces</b>'+(x.rang===1?' et le titre « Champion de saison » !':' !'))}state.coins+=t;save();renderAll()});
  await go('tournoi_recevoir',r=>{let t=0;for(const x of r){t+=x.montant||0;celebrate('♠️','Tournoi du dimanche','Tu finis <b>'+(x.rang===1?'1er':x.rang+'e')+'</b> : <b>+'+nf(x.montant)+' pièces</b> !')}state.coins+=t;save();renderAll()});
  loadDuels(true);moreBusy=false}

/* ---- Tournoi poker du dimanche (carte dans les jeux) ---- */
let tourAt=0;
async function loadTournoi(){if(Date.now()-tourAt<60e3)return;tourAt=Date.now();try{ui.tournoi=await rpc('tournoi_classement',{})||[]}catch(e){ui.tournoi=isMissingFn(e)?'off':null}if(ui.tab==='bj'&&!ui.gmOpen)renderView()}
function tournoiCard(){if(ui.tournoi===undefined){ui.tournoi=null;setTimeout(loadTournoi,0)}
  const T=ui.tournoi;if(T==='off')return '';const d=new Date(),sun=d.getDay()===0;const nx=new Date(d.getFullYear(),d.getMonth(),d.getDate()+((7-d.getDay())%7));
  const rows=Array.isArray(T)&&T.length?'<div class="to-l">'+T.slice(0,5).map((r,i)=>'<div class="to-r" data-prof="'+esc(r.pseudo)+'"><span>'+(i<3?['🥇','🥈','🥉'][i]:i+1)+'</span>'+pav(r.pseudo,r.deco)+'<b>'+esc(r.pseudo)+'</b><em>'+r.v+' victoire'+(r.v>1?'s':'')+'</em></div>').join('')+'</div>':'';
  return '<div class="to-card"><div class="to-h"><b>♠️ Tournoi poker du dimanche</b><span>'+(sun?'🔴 En cours · fin dans '+leftTxt(new Date(d.getFullYear(),d.getMonth(),d.getDate(),23,59,59)-d):'Prochain : dimanche '+nx.getDate()+' '+MOIS[nx.getMonth()])+'</span></div>'+
    '<p>Le dimanche, chaque partie de poker gagnée contre un ami compte. Les 3 joueurs avec le plus de victoires gagnent <b>200 000</b>, <b>100 000</b> et <b>60 000 pièces</b>.</p>'+rows+
    '<button class="pbtn" data-game="po">♠️ Défier un ami au poker</button></div>'}

/* ---- Page Progression ---- */
function renderProg(){
  if(!session)return pageHero('ph-league','🎯','Progression','Niveaux, missions et badges.')+'<div class="empty">Connectez-vous pour gagner de l\'XP et des badges.<br><button class="btn" data-auth="signup" style="margin-top:10px">Créer mon compte</button></div>';
  const I=lvInfo(state.xp),M=missWeek(),L=missList(),bd=state.badges||[];
  const now=new Date(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()+((8-(now.getDay()||7))%7||7));
  return '<div class="pg-lv"><div class="pg-lvn"><small>Niveau</small><b>'+I.L+'</b></div><div class="pg-lvb"><div class="pg-lvt"><b>'+pname(session.pseudo,myDeco())+'</b><span>'+nf(I.cur)+' / '+nf(I.need)+' XP</span></div><div class="inv-bar"><i style="width:'+(100*I.cur/I.need)+'%"></i></div><small>Niveau '+(I.L+1)+' : '+rwTxt(lvRw(I.L+1))+(evVal('xp')>1?' · ⚡ XP ×2 en ce moment':'')+'</small></div></div>'+
   dmHtml()+'<div class="pg-sec"><div class="pg-h"><b>🎯 Missions de la semaine</b><span>Nouvelles missions dans '+leftTxt(mon-now)+'</span></div>'+L.map(m=>{const p=Math.min(M.p[m.id]||0,m.n),done=p>=m.n,got=M.c.includes(m.id);
     return '<div class="ms'+(got?' got':done?' done':'')+'"><i>'+m.ic+'</i><div><b>'+m.t+'</b><div class="inv-bar s"><i style="width:'+(100*p/m.n)+'%"></i></div><small>'+p+' / '+m.n+' · '+rwTxt(m.rw)+' + '+XPV.mission+' XP</small></div>'+(got?'<em>✓</em>':done?'<button class="ms-b" data-mission="'+m.id+'">Récupérer</button>':'')+'</div>'}).join('')+'</div>'+
   '<div class="pg-sec"><div class="pg-h"><b>🏅 Badges</b><span>'+bd.length+' / '+BADGES.length+'</span></div><div class="bd-g">'+BADGES.map(b=>'<div class="bd'+(bd.includes(b.id)?' on':'')+'" title="'+esc(b.d)+'"><i>'+b.ic+'</i><b>'+b.n+'</b><small>'+b.d+'</small></div>').join('')+'</div></div>'+
   '<div class="pg-sec"><div class="pg-h"><b>⚡ Comment gagner de l\'XP</b></div><p class="pg-p">Pari placé +10 · pari gagné +25 (+25 si cote ≥ 3) · partie de mini-jeu +3 (+3 si gagnée) · poker gagné +40 · coffre, roue +10 · calendrier +15 · duel +20 · ami +20 · partage +15 · mission +50.<br>Le week-end, l\'XP est doublée !</p></div>'}
function lvBadgesHtml(lv,g){const B=(g||[]).map(id=>BADGES.find(b=>b.id===id)).filter(Boolean);if(!lv&&!B.length)return '';
  return '<div class="pf-sec pf-lb">'+(lv?'<div class="pf-lvc">⭐ Niveau <b>'+lv+'</b></div>':'')+(B.length?'<div class="pf-bd">'+B.map(b=>'<span title="'+esc(b.n+' : '+b.d)+'">'+b.ic+'</span>').join('')+'</div><small>'+B.length+' badge'+(B.length>1?'s':'')+'</small>':'')+'</div>'}

/* ---------- Coffre du jour ---------- */
const CHEST=[{w:20,k:'coins',v:4000,ic:'🪙',t:'4 000 pièces'},{w:15,k:'coins',v:6000,ic:'🪙',t:'6 000 pièces'},{w:10,k:'coins',v:10000,ic:'💰',t:'10 000 pièces'},
  {w:15,k:'dia',v:200,ic:'💎',t:'200 diamants'},{w:10,k:'dia',v:500,ic:'💎',t:'500 diamants'},{w:12,k:'inv',v:'boost',ic:'🚀',t:'1 Boost de cote +10 %'},
  {w:8,k:'inv',v:'shield',ic:'🛡️',t:'1 Assurance'},{w:6,k:'coins',v:20000,ic:'💰',t:'20 000 pièces'},{w:3,k:'dia',v:1500,ic:'💎',t:'1 500 diamants'},{w:1,k:'coins',v:100000,ic:'👑',t:'JACKPOT : 100 000 pièces',jp:true}];
const chestReady=()=>!!session&&(!state.chest||state.chest.day!==today()||((state.inv&&state.inv.chestx)||0)>0);
function chestDraw(){const T=CHEST.reduce((a,x)=>a+x.w,0);let r=bjRand(T);for(const x of CHEST){if(r<x.w)return x;r-=x.w}return CHEST[0]}
function chestHtml(){return '<button class="chest" id="chest" data-chestgo="1" aria-label="Ouvrir le coffre"><span class="ch-rays"></span><span class="ch-lid"><i></i></span><span class="ch-body"><i></i><b></b></span></button>'}
function openChest(){
  if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour ouvrir votre coffre du jour.');return}
  const V=$('#chestView');V.classList.add('open');
  if(!chestReady()){const c=state.chest||{},x=CHEST[c.i]||null;
    V.innerHTML='<div class="chv-in"><button class="chv-x" data-chestclose="1">×</button><h2>Coffre du jour</h2><div class="chest open done">'+'<div class="ch-rays"></div><div class="ch-lid"><i></i></div><div class="ch-body"><i></i><b></b></div></div>'+
      (x?'<p class="chv-got">Aujourd\'hui : <b>'+x.ic+' '+x.t+'</b></p>':'')+'<p class="chv-sub">Ton prochain coffre arrive dans <b>'+untilMidnight()+'</b>.</p><button class="bj-deal" data-chestclose="1">À demain !</button></div>';return}
  V.innerHTML='<div class="chv-in"><button class="chv-x" data-chestclose="1">×</button><h2>Coffre du jour</h2><p class="chv-sub">Pièces, diamants, boost… ou le jackpot ! Touche le coffre pour l\'ouvrir.</p>'+chestHtml()+'<div id="chestRes"></div><button class="bj-deal" id="chestBtn" data-chestgo="1">Ouvrir le coffre</button></div>'}
let chestBusy=false;
function chestGo(){
  if(chestBusy||!chestReady())return;chestBusy=true;
  const x=chestDraw(),i=CHEST.indexOf(x);
  if(state.chest&&state.chest.day===today())state.inv.chestx=Math.max(0,(state.inv.chestx||0)-1);
  state.chest={day:today(),i};
  const mul=evVal('chest');if(x.k==='coins')state.coins+=x.v*mul;else if(x.k==='dia')state.diamonds+=x.v*mul;else state.inv[x.v]=(state.inv[x.v]||0)+mul;
  track('chest');if(x.jp)unlockBadge('jackpot');
  save();
  const C=$('#chest'),B=$('#chestBtn');if(B){B.disabled=true;B.textContent='…'}
  if(C)C.classList.add('shake');bjSnd('chip');for(let k=0;k<6;k++)setTimeout(()=>bjSnd('tick'),k*150);
  setTimeout(()=>{if(C){C.classList.remove('shake');C.classList.add('open')}bjSnd(x.jp?'bj':'win');winFx(x.jp?'fx-gold':'fx-confetti');
    const R=$('#chestRes');if(R)R.innerHTML='<div class="chv-rew'+(x.jp?' jp':'')+'"><i>'+x.ic+'</i><b>'+x.t+(evVal('chest')>1?' ×2 ⚡':'')+'</b><span>'+(x.k==='coins'?'Ajoutées à tes pièces':x.k==='dia'?'Ajoutés à tes diamants':'Disponible dans ton coupon')+'</span></div>';
    if(B){B.disabled=false;B.textContent='Super !';B.removeAttribute('data-chestgo');B.setAttribute('data-chestclose','1')}
    chestBusy=false;renderAll()},1000)}
function closeChest(){if(chestBusy)return;$('#chestView').classList.remove('open');renderAll()}
function chestBanner(){if(!chestReady())return '';return '<button class="ch-ban" data-chest="1"><span class="ch-ic">🧰</span><span class="ib-t"><b>Ton coffre du jour est prêt !</b><span>Pièces, diamants, boost ou jackpot…</span></span><em>Ouvrir</em></button>'}
function invBanner(){if(!session||(ui.filleuls||0)>=INV_GOAL)return '';const n=ui.filleuls||0;
  return '<button class="inv-ban" data-invite="1"><span class="ib-ava">'+pav(session.pseudo,{f:'fr-amb'})+'</span><span class="ib-t"><b>Invite '+INV_GOAL+' amis, gagne un cadre exclusif</b><span class="ib-bar"><i style="width:'+(n/INV_GOAL*100)+'%"></i></span></span><em>'+n+'/'+INV_GOAL+'</em></button>'}
function renderInvite(){
  const n=session?(ui.filleuls||0):0,done=n>=INV_GOAL,me=session?session.pseudo:'Toi';
  const slots=[0,1,2].map(i=>'<div class="inv-slot'+(i<n?' on':'')+'">'+(i<n?'✓':'<span>'+(i+1)+'</span>')+'</div>').join('<i class="inv-link'+(n>0?' on':'')+'"></i>');
  const pct=Math.min(100,n/INV_GOAL*100),pct2=Math.min(100,n/INV_GOAL2*100);
  const link=session?inviteUrl():'';
  return '<div class="inv">'+
   '<div class="inv-hero"><div class="inv-ava">'+pav(me,{f:'fr-amb'})+'</div><h2>Invite '+INV_GOAL+' amis,<br>gagne un cadre exclusif</h2><p>Le <b>Cadre Ambassadeur</b> ne s\'achète pas : seuls ceux qui font grandir le club l\'ont.</p></div>'+
   '<div class="inv-card"><div class="inv-count"><b>'+Math.min(n,INV_GOAL)+'</b><span>/ '+INV_GOAL+' amis actifs</span></div>'+
     '<div class="inv-slots">'+slots+'</div><div class="inv-bar"><i style="width:'+pct+'%"></i></div>'+
     '<p class="inv-st">'+(done?'🎉 Cadre Ambassadeur débloqué ! Il est dans ton profil.':n===INV_GOAL-1?'Plus qu\'<b>1 ami</b> pour débloquer ton cadre !':'Encore <b>'+(INV_GOAL-n)+' amis</b> pour débloquer ton cadre.')+'</p></div>'+
   (session?'<div class="inv-share"><div class="linkbox">'+esc(link)+'</div><div class="inv-btns"><button class="pbtn" data-sharetxt="'+esc('Je parie que tu fais moins de bons pronos que moi 😏 Viens me battre sur PronoClub, c\'est gratuit et sans argent. Tu as '+nf(PARRAIN_BONUS)+' pièces en plus avec mon lien :')+'" data-shareurl="'+esc(link)+'">📤 Partager mon lien</button><a class="pbtn wa" href="https://wa.me/?text='+encodeURIComponent('Je parie que tu fais moins de bons pronos que moi 😏 Viens me battre sur PronoClub, c\'est gratuit et sans argent. Tu as '+nf(PARRAIN_BONUS)+' pièces en plus avec mon lien : '+link)+'" target="_blank" rel="noopener">WhatsApp</a><button class="pbtn ghost2" data-copy="'+esc(link)+'">📋 Copier</button></div></div>'
     :'<div class="inv-share"><button class="pbtn" data-auth="signup">Créer mon compte pour inviter</button></div>')+
   '<div class="inv-rew"><h3>Tes récompenses</h3>'+
     '<div class="inv-r'+(n>=1?' ok':'')+'"><i>🪙</i><div><b>Chaque ami actif</b><span>+'+nf(PARRAIN_C)+' pièces et +'+nf(PARRAIN_D)+' 💎 pour toi dès ses 3 premiers paris · +'+nf(PARRAIN_BONUS)+' pièces pour lui dès l\'inscription</span></div><em>'+(n>=1?'✓ '+n:'')+'</em></div>'+
     '<div class="inv-r'+(n>=INV_GOAL?' ok':'')+'"><i>'+pav(me,{f:'fr-amb'})+'</i><div><b>'+INV_GOAL+' amis : Cadre Ambassadeur</b><span>Cadre animé exclusif, visible par tous</span></div><em>'+(n>=INV_GOAL?'✓':Math.min(n,INV_GOAL)+'/'+INV_GOAL)+'</em></div>'+
     '<div class="inv-r'+(n>=INV_GOAL2?' ok':'')+'"><i>👑</i><div><b>'+INV_GOAL2+' amis : Titre « Ambassadeur »</b><span>Affiché à côté de ton pseudo</span><div class="inv-bar s"><i style="width:'+pct2+'%"></i></div></div><em>'+(n>=INV_GOAL2?'✓':n+'/'+INV_GOAL2)+'</em></div>'+
     '<div class="inv-r'+(n>=INV_GOAL3?' ok':'')+'"><i>🏆</i><div><b>'+INV_GOAL3+' amis : Titre « Légende du club »</b><span>Le titre le plus rare du jeu</span><div class="inv-bar s"><i style="width:'+Math.min(100,n/INV_GOAL3*100)+'%"></i></div></div><em>'+(n>=INV_GOAL3?'✓':n+'/'+INV_GOAL3)+'</em></div></div>'+
   '<div class="inv-how"><h3>Comment ça marche ?</h3><ol><li>Partage ton lien à tes amis (WhatsApp, Snap, Insta…).</li><li>Ils créent leur compte gratuit en ouvrant ton lien.</li><li>Dès qu\'un ami a placé ses <b>3 premiers paris</b>, il compte comme ami actif : le compteur avance et tes récompenses arrivent automatiquement.</li></ol></div>'+
  '</div>'}
function shareLigue(code,nom){
  const url=SITE()+'?l='+code+(session?'&p='+encodeURIComponent(session.pseudo):'');
  sharePopup('👥','Inviter dans « '+esc(nom)+' »','Vos amis rejoignent la ligue en ouvrant ce lien (ou avec le code <b>'+code+'</b> dans l\'onglet Social → Ligues).',
    'Rejoins ma ligue « '+nom+' » sur PronoClub et viens me battre ! Code : '+code,url);
}

