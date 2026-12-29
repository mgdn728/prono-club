/* PronoClub — Blackjack et mini-jeux. Fichier 7/10 de l'appli (ancien app.js, découpé le 24/12/2026 : même ordre, scripts classiques qui partagent leurs variables). */
/* ---------- Blackjack (pièces uniquement) ---------- */
const BJ_MIN=50,BJ_MAX=10000,BJ_CHIPS=[100,500,1000,5000,10000];
let bjBusy=false,bjSeen=new Set(),bjReveal=false,bjCid=0,bjFx='',bjAC=null;
function bjS(){const t=today();let b=state.bj;if(!b||b.day!==t)b=state.bj={day:t,n:0,bet:(b&&b.bet)||100,cur:b?b.cur:null,w:0,l:0};return b}
function bjBet(){const b=bjS();return Math.max(BJ_MIN,Math.min(b.bet||100,BJ_MAX,Math.floor(state.coins/50)*50))}
function bjRand(n){try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}catch(e){return Math.floor(Math.random()*n)}}
function bjCard(){return{r:['A','2','3','4','5','6','7','8','9','10','J','Q','K'][bjRand(13)],s:'♠♥♦♣'[bjRand(4)],id:Date.now().toString(36)+(bjCid++)}}
function bjCount(h){let v=0,a=0;for(const c of h){if(c.r==='A'){v+=11;a++}else v+=['J','Q','K'].includes(c.r)?10:+c.r}while(v>21&&a){v-=10;a--}return[v,a>0]}
const bjVal=h=>bjCount(h)[0],bjSoft=h=>bjCount(h)[1],bjIsBJ=h=>h.length===2&&bjVal(h)===21;
const bjSndOn=()=>lsGet('pc_bjsnd')!=='0';
function bjSnd(k){if(!bjSndOn())return;try{
  bjAC=bjAC||new(window.AudioContext||window.webkitAudioContext)();const a=bjAC,t=a.currentTime;if(a.state==='suspended')a.resume();
  const tone=(f,d,st,type,v)=>{const o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t+st);g.gain.setValueAtTime(v||.08,t+st);g.gain.exponentialRampToValueAtTime(.0001,t+st+d);o.connect(g);g.connect(a.destination);o.start(t+st);o.stop(t+st+d+.02)};
  if(k==='card'){const n=a.createBufferSource(),buf=a.createBuffer(1,Math.floor(a.sampleRate*.07),a.sampleRate),ch=buf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*(1-i/ch.length);n.buffer=buf;const f=a.createBiquadFilter();f.type='highpass';f.frequency.value=2500;const g=a.createGain();g.gain.value=.22;n.connect(f);f.connect(g);g.connect(a.destination);n.start()}
  else if(k==='chip'){tone(1900,.05,0,'triangle',.07);tone(2600,.04,.03,'triangle',.05)}
  else if(k==='win')[523,659,784,1047].forEach((f,i)=>tone(f,.22,i*.09,'triangle',.09));
  else if(k==='bj')[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,.25,i*.08,'triangle',.09));
  else if(k==='lose'){tone(220,.25,0,'sawtooth',.045);tone(165,.35,.15,'sawtooth',.045)}
  else if(k==='push')tone(440,.15,0,'sine',.06);
  else if(k==='tick')tone(1500,.025,0,'square',.025);
}catch(e){}}
function renderBJ(){
  if(ui.bjView==='board')return renderBjBoard();
  if(state.bj&&state.bj.cur&&state.bj.cur.st==='dealer'&&!bjBusy)setTimeout(bjResume,50);
  const b=bjS(),c=b.cur,play=c&&c.st!=='done',dHide=c&&c.st==='play';
  const init=!!c&&c.p.length===2&&c.d.length===2&&c.p.concat(c.d).every(x=>!bjSeen.has(x.id));
  const rev=bjReveal;bjReveal=false;const fx=bjFx;bjFx='';
  const dv=c?(dHide?bjVal([c.d[0]]):bjVal(c.d)):'',pv=c?bjVal(c.p):'';
  const R=c&&c.st==='done'?({win:['Gagné !','+'+nf(c.bet*2)+' pièces','win'],bj:['Blackjack !','+'+nf(c.bet*2)+' pièces','win'],push:['Égalité','Mise rendue','push'],lose:[c.why==='bust'?'Dépassé !':'Perdu','−'+nf(c.bet)+' pièces','lose']})[c.res]:null;
  const hand=(h,isD)=>h.map((x,i)=>bjCardHtml(x,init?(isD?.22:0)+i*.44:0,isD&&dHide&&i===1,isD&&rev&&i===1&&!dHide)).join('');
  const ph='<div class="bj-ph"></div><div class="bj-ph"></div>';
  const lbl=(n,v,extra)=>'<div class="bj-lbl'+(init?' late':'')+'">'+n+(c?'<b>'+v+(extra||'')+'</b>':'')+'</div>';
  const won=R&&R[2]==='win';
  const chip=c&&(play||won||(fx&&R))?'<div class="bj-bet'+(fx==='lose'?' gone':'')+(won?' paid':'')+(init?' in':'')+'"><span class="stk"><i></i><i></i><i></i></span><b>'+(won?'+'+nf(c.bet*2):nf(c.bet))+'</b></div>':'';
  const table='<div class="bj-table'+(fx?' fx-'+(fx==='bj'?'win':fx):'')+'">'+
    '<div class="bj-shoe"><i></i><i></i><i></i></div>'+
    '<div class="bj-zone top">'+lbl('Croupier',dv,dHide?' + ?':'')+'<div class="bj-hand">'+(c?hand(c.d,true):ph)+'</div></div>'+
    '<div class="bj-mid">'+(R?'<div class="bj-res '+R[2]+(fx?' pop':'')+'"><b>'+R[0]+'</b><span>'+R[1]+'</span></div>':'<div class="bj-arc"><span>BLACKJACK · GAIN = MISE × 2</span><small>Le croupier tire jusqu\'à 16 et reste à 17</small></div>')+'</div>'+
    '<div class="bj-zone">'+'<div class="bj-hand">'+(c?hand(c.p,false):ph)+'</div>'+lbl('Vous',pv,c&&bjSoft(c.p)&&pv<21&&c.st==='play'?' <small>ou '+(pv-10)+'</small>':'')+'</div>'+
    chip+((fx==='win'||fx==='bj')?'<div class="bj-coins">'+'<i>🪙</i>'.repeat(fx==='bj'?14:9)+'</div>':'')+
  '</div>';
  let ctl;
  if(!session)ctl='<div class="bj-ctl"><p class="bj-note">Créez un compte gratuit pour jouer au blackjack avec vos pièces.</p><button class="bj-deal" data-auth="signup">Créer mon compte</button></div>';
  else if(play){const off=bjBusy||c.st!=='play';
    ctl='<div class="bj-ctl acts"><button class="bj-a hit" data-bj="hit"'+(off?' disabled':'')+'><i>＋</i>Tirer</button><button class="bj-a stand" data-bj="stand"'+(off?' disabled':'')+'><i>✋</i>Rester</button><button class="bj-a dbl" data-bj="double"'+(off||c.p.length!==2||state.coins<c.bet?' disabled':'')+'><i>×2</i>Doubler</button></div>'}
  else{const bet=bjBet(),ok=state.coins>=BJ_MIN;
    ctl='<div class="bj-ctl"><div class="bj-mise"><small>Votre mise</small><b>'+nf(bet)+'</b><small>pièces</small></div><div class="bj-chips">'+BJ_CHIPS.map(v=>'<button class="chip c'+v+(v===bet?' sel':'')+'" data-bjchip="'+v+'"'+(state.coins<v?' disabled':'')+'><span>'+(v>=1e6?(v/1e6)+'M':v>=1000?(v/1000)+'K':v)+'</span></button>').join('')+'</div>'+
    '<div class="bj-row"><button class="bj-mini" data-bjset="less">− 500</button><button class="bj-mini" data-bjset="more">+ 500</button><button class="bj-mini" data-bjset="half">½</button><button class="bj-mini" data-bjset="dbl">×2</button><button class="bj-mini" data-bjset="'+BJ_MAX+'">Max</button></div>'+
    gtkHtml()+'<button class="bj-deal" data-bj="deal"'+(ok?'':' disabled')+'>'+(c?'Rejouer':'Distribuer')+' · '+nf(bet)+' 🪙</button>'+(ok?'':'<p class="bj-note">Pas assez de pièces : revenez demain pour '+nf(DAILY)+' pièces.</p>')+'</div>'}
  if(bjFull)return {stage:table,ctl};
  return '<div class="bj-wrap"><div class="bj-top"><div class="bj-h"><b>🃏 Blackjack</b><small>Mise de '+BJ_MIN+' à '+nf(BJ_MAX)+' pièces · gagné = mise × 2</small></div><button class="bj-snd" data-bjsnd="1" title="Son">'+(bjSndOn()?'🔊':'🔇')+'</button></div>'+
    bjSeg()+'<div class="bj-info"><div><b>'+nf(state.coins)+'</b><small>pièces</small></div><div><b>'+(b.n||0)+'</b><small>parties aujourd\'hui</small></div><div><b><em class="g">'+(b.w||0)+'</em> – <em class="r">'+(b.l||0)+'</em></b><small>gagnées – perdues</small></div></div>'+
    table+ctl+'<p class="bj-rules">Blackjack (As + 10 ou figure) ou main plus forte que le croupier : vous récupérez <b>2 × votre mise</b>. Égalité : mise rendue. Au-delà de 21 : perdu. « Doubler » double la mise et donne une seule carte. Jeu gratuit, sans argent réel.</p></div>';
}
const BJ_BOARD_MIN=10;
async function loadBjBoard(){
  try{ui.bjBoard=await rpc('classement_blackjack',{})}catch(e){ui.bjBoard=isMissingFn(e)?'off':'err'}
  if(ui.tab==='bj'&&ui.bjView==='board')renderView();
}
function bjSeg(){return '<div class="seg mini bj-seg"><button data-bjview="play" class="'+(ui.bjView!=='board'?'on':'')+'">🃏 Jouer</button><button data-bjview="board" class="'+(ui.bjView==='board'?'on':'')+'">🏆 Classement</button></div>'}
function renderBjBoard(){
  const T=state.bjt||{n:0,w:0},b=ui.bjBoard,pct=T.n?Math.round(1000*T.w/T.n)/10:0;
  const me=session?'<div class="bj-me"><div><small>Votre taux de victoire</small><b>'+(T.n?String(pct).replace('.',',')+' %':'–')+'</b></div><div><small>Parties gagnées</small><b>'+nf(T.w||0)+' / '+nf(T.n||0)+'</b></div></div>'+(T.n<BJ_BOARD_MIN?'<p class="bj-note" style="margin:0 0 12px">Encore <b>'+(BJ_BOARD_MIN-T.n)+'</b> partie'+(BJ_BOARD_MIN-T.n>1?'s':'')+' pour entrer au classement.</p>':''):'';
  let list;
  if(b==null)list=skel('rows',6);
  else if(b==='off')list='<div class="empty">Le classement du blackjack arrive bientôt.</div>';
  else if(b==='err')list='<div class="empty">Impossible de charger le classement pour le moment.</div>';
  else if(!b.length)list='<div class="empty">Personne au classement pour l\'instant. Il faut au moins '+BJ_BOARD_MIN+' parties jouées.</div>';
  else list='<div class="board">'+b.map((r,i)=>{const moi=session&&r.pseudo.toLowerCase()===session.pseudo.toLowerCase();
    return '<div class="brow r'+(i+1)+(moi?' me':'')+'" data-prof="'+esc(r.pseudo)+'" role="button" tabindex="0"><span class="rk">'+(i<3?['🥇','🥈','🥉'][i]:i+1)+'</span><span class="who">'+pav(r.pseudo,r.deco)+'<span class="wn"><span class="nm">'+pname(r.pseudo,r.deco,moi?' <small>(vous)</small>':'')+'</span><small>'+nf(r.gagnees)+' gagnées sur '+nf(r.parties)+'</small></span></span><span class="val"><b>'+String(r.taux).replace('.',',')+' %</b><small>de victoires</small></span></div>'}).join('')+'</div>';
  return '<div class="bj-wrap"><div class="bj-top"><div class="bj-h"><b>🏆 Classement Blackjack</b><small>Classé par pourcentage de parties gagnées · '+BJ_BOARD_MIN+' parties minimum</small></div></div>'+bjSeg()+me+list+'</div>';
}
function bjRender(){if(ui.gmOpen&&gGame()==='bj')gmRender();renderHeader()}
function bjSettle(res,why){
  const b=bjS(),c=b.cur;if(!c||c.st==='done')return;
  c.st='done';c.res=res;c.why=why||'';
  const T=state.bjt=state.bjt||{n:0,w:0,l:0,p:0};T.n++;if(res==='win'||res==='bj')T.w++;else if(res==='push')T.p++;else T.l++;
  if(res==='win'||res==='bj'){c.tkb=c.tk?gtkBonus(c.bet*2,c.bet):0;state.coins+=c.bet*2+c.tkb;b.w=(b.w||0)+1;if(c.tkb)setTimeout(()=>toast('🎟️ Ticket : +'+nf(c.tkb)+' pièces en plus'),900)}
  else if(res==='push')state.coins+=c.bet;
  else b.l=(b.l||0)+1;
  b.bet=Math.min(Math.max(c.bet/(c.dbl?2:1),BJ_MIN),BJ_MAX);
  bjFx=res;bjSnd(res);if(res==='win'||res==='bj')winFx();track('game',{g:'bj',win:res==='win'||res==='bj'});if(res==='bj')unlockBadge('bj21');try{if(navigator.vibrate)navigator.vibrate(res==='lose'?[60,40,60]:res==='push'?20:[30,30,30,30,120])}catch(e){}
  save();bjBusy=false;bjRender();
}
function bjDealer(){
  if(!bjS().cur)return;bjBusy=true;
  const step=()=>{const cur=bjS().cur;if(!cur||cur.st!=='dealer')return;
    if(bjVal(cur.d)<17){cur.d.push(bjCard());save();bjRender();setTimeout(step,850);return}
    const p=bjVal(cur.p),d=bjVal(cur.d);
    setTimeout(()=>bjSettle(d>21||p>d?'win':p===d?'push':'lose'),500)};
  setTimeout(step,900);
}
function bjAction(a){
  const b=bjS();
  if(a==='deal'){
    if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer au blackjack.');return}
    if(bjBusy)return;
    const bet=bjBet();
    if(state.coins<bet){toast('Pas assez de pièces');return}
    state.coins-=bet;b.n=(b.n||0)+1;b.bet=bet;bjSeen=new Set();bjReveal=false;bjFx='';
    b.cur={tk:gtkUse(),bet,dbl:false,st:'play',p:[bjCard(),bjCard()],d:[bjCard(),bjCard()]};
    save();bjBusy=true;bjSnd('chip');bjRender();
    const w=document.querySelector('.bj-wrap');if(w&&w.scrollIntoView)try{w.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}
    setTimeout(()=>{bjBusy=false;const c=bjS().cur;if(!c)return;
      const pb=bjIsBJ(c.p),db=bjIsBJ(c.d);
      if(pb||db){bjBusy=true;c.st='dealer';bjReveal=true;bjRender();setTimeout(()=>bjSettle(pb&&db?'push':pb?'bj':'lose'),900);return}
      bjRender()},1500);
    return}
  const c=b.cur;if(!c||c.st!=='play'||bjBusy)return;
  const bust=()=>setTimeout(()=>{c.st='dealer';bjReveal=true;bjRender();setTimeout(()=>bjSettle('lose','bust'),700)},750);
  if(a==='hit'){c.p.push(bjCard());save();
    const v=bjVal(c.p);
    if(v>21){bjBusy=true;bjRender();bust();return}
    if(v===21){bjBusy=true;bjRender();setTimeout(()=>{bjBusy=false;bjAction('stand')},750);return}
    bjRender();return}
  if(a==='double'){if(c.p.length!==2||state.coins<c.bet)return;
    state.coins-=c.bet;c.bet*=2;c.dbl=true;c.p.push(bjCard());save();bjBusy=true;bjSnd('chip');bjRender();
    if(bjVal(c.p)>21)bust();else setTimeout(()=>{bjBusy=false;bjAction('stand')},850);return}
  if(a==='stand'){c.st='dealer';bjReveal=true;save();bjRender();bjDealer()}
}
/* ---------- Mini-jeux : roulette, machine à sous, plinko (pièces uniquement) ---------- */
const GAMES=[{id:'bj',ic:'🃏',n:'Blackjack',s:'Battez le croupier · gain ×2'},{id:'rl',ic:'🎡',n:'Roulette',s:'Couleur, douzaine ou numéro · jusqu\'à ×36'},{id:'sl',ic:'🎰',n:'Machine à sous',s:'3 symboles alignés · jusqu\'à ×150'},{id:'pl',ic:'🔻',n:'Plinko',s:'La bille rebondit · jusqu\'à ×16'},{id:'cr',ic:'🚀',n:'Crash du ballon',s:'Encaisse avant l\'explosion · sans limite'},{id:'tb',ic:'🥅',n:'Tirs au but',s:'12 zones, un vrai gardien · jusqu\'à ×55'},{id:'mn',ic:'💣',n:'Mines',s:'Évite les mines · jusqu\'à ×1 000+'},{id:'gt',ic:'🎟️',n:'Gratte-ticket',s:'3 symboles identiques · jusqu\'à ×50'},{id:'jp',ic:'👑',n:'Méga-jackpot',s:'Un jackpot commun à tous les joueurs'},{id:'hl',ic:'🃏',n:'Plus haut / plus bas',s:'Devine la carte suivante · encaisse quand tu veux'},{id:'tw',ic:'🗼',n:'La Tour',s:'Grimpe sans tomber · jusqu\'à ×24'},{id:'bn',ic:'🥤',n:'Bonneteau',s:'Trouve la balle · ×2,8'},{id:'ch',ic:'🏇',n:'Course de chevaux',s:'6 chevaux · jusqu\'à ×19'},{id:'rf',ic:'🎡',n:'Roue de la fortune',s:'Fais tourner · jusqu\'à ×20'},{id:'de',ic:'🎲',n:'Dés',s:'Choisis ton risque · jusqu\'à ×9,7'},{id:'pf',ic:'🪙',n:'Pile ou face',s:'Double ou encaisse'},{id:'kn',ic:'🎯',n:'Keno',s:'10 numéros sur 40 · gros gains'},{id:'bc',ic:'🎴',n:'Baccarat',s:'Joueur, Banquier ou Égalité'},{id:'po',ic:'♠️',n:'Poker',s:'En face à face contre un ami'}];
let gBusy=false,gFx=null;
function gGame(){if(!ui.game)ui.game=lsGet('pc_game')||'bj';if(!GAMES.some(g=>g.id===ui.game&&g.id!=='po'))ui.game='bj';return ui.game}
function gSt(g){state.gst=state.gst||{};return state.gst[g]=state.gst[g]||{n:0,w:0,best:0}}
function gCoins(){const c=$('#gmCoins');if(c)c.textContent=nf(state.coins);renderHeader()}
const GTK_PCT=.1,GTK_CAP=100000;
function gtkUse(){if(ui.gTk&&(state.inv.gboost||0)>0){state.inv.gboost--;ui.gTk=false;return 1}ui.gTk=false;return 0}
function gtkBonus(win,bet){return win>bet?Math.min(GTK_CAP,Math.floor(win*GTK_PCT)):0}
function gtkHtml(){if(!session)return '';const n=state.inv.gboost||0,dis=(gBusy||bjBusy)?' disabled':'';
  if(n>0)return '<button class="gtk'+(ui.gTk?' on':'')+'" data-gtk="1"'+dis+'><i>🎟️</i><span>'+(ui.gTk?'Ticket +10 % activé pour ce tour':'Utiliser un ticket +10 % pour ce tour')+'</span><b>'+(ui.gTk?'✓':'×'+n)+'</b></button>';
  return '<button class="gtk buy" data-buy="gboost"'+(state.coins<250000?' disabled':'')+dis+'><i>🎟️</i><span>Ticket +10 % sur le prochain gain</span><b>250 000 🪙</b></button>'}
function gStart(g,bet,win,extra){state.coins-=bet;state.gpend={g,bet,win,extra:extra||null,tk:gtkUse()};gSt(g).n++;save();gCoins()}
function gFinish(quiet){const p=state.gpend;if(!p)return null;state.gpend=null;
  if(p.tk){p.tkb=gtkBonus(p.win,p.bet);p.win+=p.tkb}
  if(p.win>0){state.coins+=p.win;const S=gSt(p.g);if(p.win>p.bet)S.w++;S.best=Math.max(S.best||0,p.win-p.bet)}
  save();gCoins();
  track('game',{g:p.g,win:p.win>p.bet});if(p.g==='sl'&&p.extra&&p.extra.res&&p.extra.res[0]===p.extra.res[1]&&p.extra.res[1]===p.extra.res[2])unlockBadge('slot');
  if(!quiet){const k=p.win>p.bet?'win':p.win===p.bet?'push':'lose';gFx={g:p.g,k,bet:p.bet,win:p.win,tkb:p.tkb||0,tk:p.tk};if(k==='win')winFx();bjSnd(k);try{if(navigator.vibrate)navigator.vibrate(k==='lose'?[60,40,60]:k==='push'?20:[30,30,30,30,120])}catch(e){}}
  return p}
setInterval(()=>{if(state&&state.gpend&&!gBusy)gFinish(true)},4000);
function gFxHtml(g){const f=gFx&&gFx.g===g?gFx:null;if(!f)return '';gFx=null;
  const t=f.k==='win'?['Gagné !','+'+nf(f.win)+' pièces','win']:f.k==='push'?['Remboursé','Mise rendue','push']:[f.win>0?'Presque…':'Perdu',f.win>0?'+'+nf(f.win)+' pièces':'−'+nf(f.bet)+' pièces','lose'];
  return '<div class="gm-res"><div class="bj-res '+t[2]+' pop"><b>'+t[0]+'</b><span>'+t[1]+'</span>'+(f.tkb?'<em class="gtk-fx">🎟️ dont +'+nf(f.tkb)+' grâce au ticket</em>':f.tk?'<em class="gtk-fx">🎟️ ticket utilisé</em>':'')+'</div>'+(f.k==='win'?'<div class="bj-coins gm-coins">'+'<i>🪙</i>'.repeat(f.win>=f.bet*5?14:9)+'</div>':'')+'</div>'}
function gBetCtl(act,label){
  if(!session)return '<div class="gmv-bet"><button class="bj-deal" data-auth="signup">Créer mon compte pour jouer</button></div>';
  const bet=bjBet(),ok=state.coins>=BJ_MIN;
  return '<div class="gmv-bet">'+gtkHtml()+'<div class="bj-chips">'+BJ_CHIPS.map(v=>'<button class="chip c'+v+(v===bet?' sel':'')+'" data-bjchip="'+v+'"'+(state.coins<v||gBusy?' disabled':'')+'><span>'+(v>=1e6?(v/1e6)+'M':v>=1000?(v/1000)+'K':v)+'</span></button>').join('')+'</div>'+
    (ok?'<button class="bj-deal" data-gplay="'+act+'"'+(gBusy?' disabled':'')+'>'+(gBusy?'…':label+' · '+nf(bet)+' 🪙')+'</button>':'<p class="bj-note">Pas assez de pièces : revenez demain pour '+nf(DAILY)+' pièces.</p>')+'</div>'}
function gRefresh(){if(ui.gmOpen)gmRender();else if(ui.tab==='bj'){renderView();renderHeader()}}

/* Accueil des jeux (onglet) */
function renderGames(){
  if(state.gpend&&!gBusy)gFinish(true);
  if(ui.bjView==='board')return '<div class="gm-wrap"><button class="back" data-bjview="play">← Mini-jeux</button></div>'+renderBjBoard();
  return (window.clubBanner?clubBanner():'')+survBanner(true)+'<div class="gm-wrap"><div class="gm-title"><b>🎮 Mini-jeux</b><span>🪙 '+nf(state.coins)+' pièces</span></div><div class="gm-list">'+
    GAMES.map(x=>'<button class="gm-c g-'+x.id+'" data-game="'+x.id+'"><i>'+x.ic+'</i><span><b>'+x.n+'</b><small>'+x.s+'</small></span><em>Jouer ›</em></button>').join('')+'</div>'+
    tournoiCard()+'<button class="gm-board" data-bjview="board">🏆 Classement du blackjack</button>'+
    '<p class="bj-rules">Les jeux se jouent avec vos pièces (mise de '+BJ_MIN+' à '+nf(BJ_MAX)+'). Jeux gratuits, sans argent réel.</p></div>'}

/* Jeu en plein écran */
function gmOpen(g){if(gBusy)return;ui.game=g;lsSet('pc_game',g);ui.bjView='play';ui.gmOpen=true;$('#gmView').classList.add('open');ovLock();ovPush('gm');bjSnd('chip');gmRender()}
function gmClose(){if(!ui.gmOpen)return;if(MG.run)mgCash(true);if(MG.run)mgEnd(MG.run.bet);if(MG.gt&&!MG.gt.done)gtAll();ui.gmOpen=false;$('#gmView').classList.remove('open');ovLock();if(state.gpend&&!gBusy)gFinish(true);renderView();renderHeader()}
const GM_HELP={
  bj:'Approchez-vous de 21 sans dépasser. Blackjack (As + 10 ou figure) ou main plus forte que le croupier : vous récupérez <b>2 × votre mise</b>. Égalité : mise rendue. « Doubler » double la mise et donne une seule carte. Le croupier tire jusqu\'à 16 et reste à 17.',
  rl:'Roulette européenne (0 à 36). Touchez une case du tapis pour choisir votre pari, puis lancez la bille. Rouge/Noir, Pair/Impair, 1-18/19-36 : <b>×2</b>. Douzaine ou colonne (2:1) : <b>×3</b>. Numéro exact : <b>×36</b>. Le 0 fait perdre tous les paris sauf « numéro 0 ».',
  sl:'Alignez 3 symboles identiques sur la ligne rouge :<br>7️⃣7️⃣7️⃣ ×150 · 💎💎💎 ×60 · ⭐⭐⭐ ×30 · 🔔🔔🔔 ×20<br>🍉🍉🍉 ×12 · 🍋🍋🍋 ×10 · 🍒🍒🍒 ×8<br>2 symboles identiques : ×1,4.',
  cr:'Le ballon monte et le multiplicateur grimpe : ×1,5… ×2… ×10… Il peut <b>éclater à tout moment</b>. Touchez <b>Encaisser</b> avant l\'explosion pour gagner votre mise × le multiplicateur. S\'il éclate avant, la mise est perdue. Si vous quittez le jeu pendant le vol, la mise est perdue.',
  tb:'Choisissez un coin (gauche, milieu ou droite) : le gardien plonge au hasard. But = votre gain grimpe (×1,44 puis ×2,16, ×3,24, ×4,86, ×7,29… jusqu\'à ×55,35 au 10e but). Arrêt = tout est perdu. Encaissez quand vous voulez.',
  mn:'Une grille de 25 cases cache des mines (1, 3, 5 ou 10, à vous de choisir). Chaque case sûre fait monter le gain. Encaissez quand vous voulez : une mine et tout est perdu. Plus il y a de mines, plus ça monte vite.',
  gt:'Grattez les 9 cases du ticket. 3 symboles identiques = gagné :<br>💎 ×50 · 7️⃣ ×20 · ⭐ ×10 · ⚽ ×5 · 🍀 ×2 · 🪙 ×1 (mise rendue).',
  de:'Choisis ta limite (moins de 10, 25, 50, 75 ou 90) puis lance le dé (0 à 100). S\'il fait moins que ta limite, tu gagnes. Plus la limite est basse, plus le gain est gros (jusqu\'à <b>×9,7</b>).',
  hl:'Une carte est retournée (As = 1, Roi = 13). Devine si la suivante sera <b>plus haute ou égale</b>, ou <b>plus basse ou égale</b>. Chaque bonne réponse multiplie ton gain. Une erreur et tout est perdu. Encaisse quand tu veux.',
  rf:'La roue a 50 cases : ×1,5, ×2, ×5 et une case <b>×20</b>. Les cases noires (×0) font perdre la mise.',
  pf:'Choisis pile ou face. Gagné : ton gain est multiplié par 1,94. Tu peux rejouer pour doubler encore, ou encaisser. Perdu : tout est perdu.',
  ch:'Choisis un cheval puis lance la course. S\'il gagne, tu reçois ta mise × sa cote. Les favoris gagnent plus souvent mais rapportent moins.',
  tw:'8 étages de 3 cases : à chaque étage, une case est piégée. Chaque étage réussi fait monter le gain (jusqu\'à <b>×24</b>). Encaisse quand tu veux, un piège et tout est perdu.',
  kn:'Choisis de 1 à 10 numéros sur 40. 10 boules sont tirées. Plus tu as de bons numéros, plus tu gagnes : le tableau sous la grille montre les gains.',
  jg:'Le curseur bouge sur la barre : touche « Jongler » quand il est dans la <b>zone verte</b>. Chaque jongle réussi multiplie ton gain par 1,5. Mais entre deux jongles, le multiplicateur <b>baisse vite</b> : s\'il tombe à 0, c\'est perdu. S\'il est passé sous ×1, le jongle suivant le remet à ×1 (et il reste stable à ×1 jusqu\'au prochain jongle). Raté = tout est perdu. Encaisse quand tu veux.',
  lf:'Le curseur bouge sur la barre : touche « Tirer » quand il est dans la <b>zone verte</b>. Chaque panier multiplie ton gain par 1,6. Mais entre deux tirs, le multiplicateur <b>baisse vite</b> : s\'il tombe à 0, c\'est perdu. S\'il est passé sous ×1, le panier suivant le remet à ×1 (et il reste stable à ×1 jusqu\'au prochain panier). Raté = tout est perdu. Encaisse quand tu veux.',
  bn:'La balle est cachée sous un des 3 gobelets, puis les gobelets sont mélangés. Touche le bon gobelet pour gagner <b>×2,9</b> ta mise (1 chance sur 3).',
  bc:'Parie sur la main qui sera la plus proche de 9 : <b>Joueur ×2</b>, <b>Banquier ×1,95</b> ou <b>Égalité ×9</b>. Les figures et les 10 valent 0. En cas d\'égalité, les paris Joueur et Banquier sont remboursés.',
  jp:'À chaque partie, 2 % de la mise de tous les joueurs vont dans le <b>Méga-jackpot</b>. 👑👑👑 fait gagner tout le jackpot ! Les autres combinaisons : 💎×40, 7️⃣×20, ⭐×10, ⚽×5, 🍀×3, 2 symboles pareils ×1,5.',
  pl:'La bille tombe au hasard à gauche ou à droite sur chaque clou. Les bords rapportent le plus (jusqu\'à <b>×16</b>), le milieu rapporte moins que la mise (×0,5).'};
function gmRender(){
  if(!ui.gmOpen)return;const g=gGame(),G=GAMES.find(x=>x.id===g);
  if(state.gpend&&!gBusy)gFinish(true);
  const P=g!=='bj'&&typeof window[g+'Parts']==='function'?window[g+'Parts']():bjParts();
  $('#gmBox').innerHTML='<div class="gmv-top"><button class="gmv-x" data-gmclose="1" aria-label="Retour">←</button><div class="gmv-t"><b>'+G.ic+' '+G.n+'</b></div><span class="gmv-c">🪙 <b id="gmCoins">'+nf(state.coins)+'</b></span><button class="gmv-i" data-gmhelp="'+g+'" aria-label="Règles">?</button><button class="gmv-i" data-bjsnd="1" aria-label="Son">'+(bjSndOn()?'🔊':'🔇')+'</button></div>'+
    '<div class="gmv-stage s-'+g+'">'+P.stage+'</div><div class="gmv-ctl">'+P.ctl+'</div>'}
function bjParts(){bjFull=true;let r;try{r=renderBJ()}finally{bjFull=false}return r}
let bjFull=false;

/* Roulette européenne — cylindre réaliste en relief (canvas) : le cylindre tourne doucement, la bille est lancée en sens inverse, roule sur la piste, tape un losange et rebondit dans les cases */
const RL_ORDER=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RL_RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const RL_BETS={red:['Rouge',2,n=>RL_RED.has(n)],black:['Noir',2,n=>n>0&&!RL_RED.has(n)],even:['Pair',2,n=>n>0&&n%2===0],odd:['Impair',2,n=>n%2===1],low:['1-18',2,n=>n>=1&&n<=18],high:['19-36',2,n=>n>=19],d1:['1re douzaine',3,n=>n>=1&&n<=12],d2:['2e douzaine',3,n=>n>=13&&n<=24],d3:['3e douzaine',3,n=>n>=25],c1:['Colonne 1-34',3,n=>n>0&&n%3===1],c2:['Colonne 2-35',3,n=>n>0&&n%3===2],c3:['Colonne 3-36',3,n=>n>0&&n%3===0]};
let rlLast=null;
const rlCol=n=>n===0?'g':RL_RED.has(n)?'r':'b';
const RL_A=Math.PI*2/37,RL_SE=.68,RL_CE=.733,RL_BR=.029,RL_RAT=.43*(2.24*.68+.38*.733)+.06;
const RL={rho:Math.random()*6.28,w:.32,idle:.32,rel:RL_A*5,spin:null,raf:0,lastT:0,cv:null,W:0,dpr:1,bg:null,tex:null,roll:null};
const rlSm=k=>k<=0?0:k>=1?1:k*k*(3-2*k);
function rlGeo(W){const S=W*.43;return {W,H:Math.round(W*RL_RAT),S,CX:W/2,CY:W*.03+S*(1.12*RL_SE+.16*RL_CE+.02)}}
function rlP(G,r,t,y){return [G.CX+r*Math.cos(t)*G.S,G.CY+r*Math.sin(t)*G.S*RL_SE-y*G.S*RL_CE]}
function rlEll(x,G,r,y){x.beginPath();x.ellipse(G.CX,G.CY-y*G.S*RL_CE,r*G.S,r*G.S*RL_SE,0,0,Math.PI*2)}
function rlWood(x,G,r,y,a,b){const g=x.createLinearGradient(G.CX-r*G.S,0,G.CX+r*G.S,0);g.addColorStop(0,b);g.addColorStop(.32,a);g.addColorStop(.55,a);g.addColorStop(1,b);return g}
/* décor fixe : socle en bois, piste de la bille, losanges, fosse du cylindre */
function rlBuildBg(G,dpr){
  const c=document.createElement('canvas');c.width=Math.round(G.W*dpr);c.height=Math.round(G.H*dpr);const x=c.getContext('2d');x.scale(dpr,dpr);
  const S=G.S,Y=y=>G.CY-y*S*RL_CE;
  // ombre au sol
  x.save();x.translate(G.CX,Y(-.24)+S*.05);x.scale(1,RL_SE);const sh=x.createRadialGradient(0,0,S*.6,0,0,S*1.32);sh.addColorStop(0,'rgba(0,0,0,.62)');sh.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=sh;x.beginPath();x.arc(0,0,S*1.32,0,7);x.fill();x.restore();
  // flanc du socle (cylindre)
  const R=1.12,yt=.16,yb=-.22;
  x.beginPath();x.moveTo(G.CX-R*S,Y(yt));x.lineTo(G.CX-R*S,Y(yb));x.ellipse(G.CX,Y(yb),R*S,R*S*RL_SE,0,Math.PI,0,true);x.lineTo(G.CX+R*S,Y(yt));x.ellipse(G.CX,Y(yt),R*S,R*S*RL_SE,0,0,Math.PI,false);x.closePath();
  const side=x.createLinearGradient(G.CX-R*S,0,G.CX+R*S,0);side.addColorStop(0,'#1c0c04');side.addColorStop(.18,'#5a2a10');side.addColorStop(.38,'#7c3d17');side.addColorStop(.6,'#4a210c');side.addColorStop(1,'#140803');x.fillStyle=side;x.fill();
  // filet doré sur le flanc
  x.save();x.lineWidth=S*.012;x.strokeStyle='#caa14d';x.beginPath();x.ellipse(G.CX,Y(.06),R*S,R*S*RL_SE,0,0,Math.PI);x.stroke();x.lineWidth=S*.005;x.strokeStyle='rgba(255,230,160,.7)';x.beginPath();x.ellipse(G.CX,Y(-.14),R*S,R*S*RL_SE,0,0,Math.PI);x.stroke();x.restore();
  // dessus du socle : acajou verni
  rlEll(x,G,R,yt);x.fillStyle=rlWood(x,G,R,yt,'#8e4a1f','#3a1807');x.fill();
  x.save();rlEll(x,G,R,yt);x.clip();x.globalAlpha=.16;for(let k=0;k<46;k++){const rr=1.0+Math.random()*.12;x.strokeStyle=Math.random()<.5?'#2a1004':'#c27a3e';x.lineWidth=.6+Math.random()*1.2;rlEll(x,G,rr,yt);x.stroke()}x.restore();
  x.lineWidth=S*.008;x.strokeStyle='#d8b25e';rlEll(x,G,1.075,yt);x.stroke();
  // piste de la bille (cuvette vernie)
  rlEll(x,G,1.0,yt);x.fillStyle='#1a0a03';x.fill();
  rlEll(x,G,1.0,.12);const tr=x.createRadialGradient(G.CX,Y(.12),S*.5,G.CX,Y(.12),S*1.02);tr.addColorStop(0,'#2b1408');tr.addColorStop(.86,'#4c240e');tr.addColorStop(1,'#6b3717');x.save();x.translate(0,0);x.fillStyle=tr;x.fill();x.restore();
  x.save();rlEll(x,G,1.0,.12);x.clip();x.globalAlpha=.55;x.lineWidth=S*.03;x.strokeStyle='rgba(255,220,180,.18)';x.beginPath();x.ellipse(G.CX,Y(.12),.95*S,.95*S*RL_SE,0,Math.PI*1.05,Math.PI*1.55);x.stroke();x.restore();
  // marche vers le tablier
  rlEll(x,G,.86,.12);x.fillStyle='#120602';x.fill();
  rlEll(x,G,.86,.07);const ap=x.createRadialGradient(G.CX,Y(.07),S*.62,G.CX,Y(.07),S*.86);ap.addColorStop(0,'#1b0f08');ap.addColorStop(1,'#3a2214');x.fillStyle=ap;x.fill();
  x.lineWidth=S*.006;x.strokeStyle='rgba(216,178,94,.55)';rlEll(x,G,.86,.07);x.stroke();
  // losanges chromés (déflecteurs)
  for(let k=0;k<8;k++){const t=k*Math.PI/4+Math.PI/8,r=.78,lng=k%2?.075:.05,wd=k%2?.022:.034;
    const c0=rlP(G,r,t,.075),pa=rlP(G,r+lng,t,.07),pb=rlP(G,r-lng,t,.07),pc=rlP(G,Math.hypot(r,wd),t+Math.atan2(wd,r),.07),pd=rlP(G,Math.hypot(r,wd),t-Math.atan2(wd,r),.07);
    x.fillStyle='rgba(0,0,0,.45)';x.beginPath();x.moveTo(pa[0]+3,pa[1]+2);x.lineTo(pc[0]+3,pc[1]+2);x.lineTo(pb[0]+3,pb[1]+2);x.lineTo(pd[0]+3,pd[1]+2);x.closePath();x.fill();
    const lit=Math.sin(t)<0;x.fillStyle=lit?'#f4f6fa':'#9aa3b2';x.beginPath();x.moveTo(pa[0],pa[1]);x.lineTo(c0[0],c0[1]-S*.012);x.lineTo(pb[0],pb[1]);x.lineTo(pc[0],pc[1]);x.closePath();x.fill();
    x.fillStyle=lit?'#a7afbd':'#e6e9ef';x.beginPath();x.moveTo(pa[0],pa[1]);x.lineTo(c0[0],c0[1]-S*.012);x.lineTo(pb[0],pb[1]);x.lineTo(pd[0],pd[1]);x.closePath();x.fill()}
  // fosse du cylindre
  rlEll(x,G,.705,.07);x.fillStyle='#0a0503';x.fill();
  return c}
/* cylindre vu de dessus (il est ensuite tourné et écrasé en perspective) */
function rlBuildTex(px){
  const c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');x.translate(px/2,px/2);const K=px/2/.7;
  const sec=(r0,r1,a0,a1)=>{x.beginPath();x.arc(0,0,r1*K,a0,a1);x.arc(0,0,r0*K,a1,a0,true);x.closePath()};
  const base={r:['#c3132b','#7d0a19'],b:['#1d1f25','#0b0c10'],g:['#0f8f4e','#06502b']};
  RL_ORDER.forEach((n,i)=>{const a0=(i-.5)*RL_A,a1=(i+.5)*RL_A,C=base[rlCol(n)];
    sec(.575,.70,a0,a1);const g=x.createRadialGradient(0,0,.575*K,0,0,.7*K);g.addColorStop(0,C[0]);g.addColorStop(1,C[1]);x.fillStyle=g;x.fill();
    sec(.445,.575,a0,a1);const h=x.createRadialGradient(0,0,.445*K,0,0,.575*K);h.addColorStop(0,C[1]);h.addColorStop(.45,C[0]);h.addColorStop(1,C[1]);x.fillStyle=h;x.fill();
    x.save();x.rotate(i*RL_A);x.translate(.638*K,0);x.rotate(Math.PI/2);x.fillStyle='#fbf6e8';x.font='700 '+Math.round(.068*K)+'px Archivo,Inter,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(n),0,0);x.restore()});
  for(let i=0;i<37;i++){const a=(i+.5)*RL_A,ca=Math.cos(a),sa=Math.sin(a);
    x.strokeStyle='#d6b45f';x.lineWidth=K*.006;x.beginPath();x.moveTo(ca*.575*K,sa*.575*K);x.lineTo(ca*.70*K,sa*.70*K);x.stroke();
    x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=K*.014;x.beginPath();x.moveTo(ca*.447*K+2,sa*.447*K+2);x.lineTo(ca*.573*K+2,sa*.573*K+2);x.stroke();
    const fg=x.createLinearGradient(ca*.45*K,sa*.45*K,ca*.57*K,sa*.57*K);fg.addColorStop(0,'#8d96a6');fg.addColorStop(.5,'#ffffff');fg.addColorStop(1,'#9aa3b2');x.strokeStyle=fg;x.lineWidth=K*.012;x.beginPath();x.moveTo(ca*.447*K,sa*.447*K);x.lineTo(ca*.573*K,sa*.573*K);x.stroke()}
  const ring=(r,w,col)=>{x.strokeStyle=col;x.lineWidth=w*K;x.beginPath();x.arc(0,0,r*K,0,7);x.stroke()};
  ring(.695,.012,'#e3c06a');ring(.575,.008,'#d6b45f');ring(.447,.01,'#cfd5df');
  // cône central en marqueterie
  for(let k=0;k<16;k++){x.beginPath();x.moveTo(0,0);x.arc(0,0,.44*K,k*Math.PI/8,(k+1)*Math.PI/8);x.closePath();x.fillStyle=k%2?'#6b3412':'#8a4a1d';x.fill()}
  const cg=x.createRadialGradient(0,0,.06*K,0,0,.44*K);cg.addColorStop(0,'rgba(255,214,150,.28)');cg.addColorStop(.6,'rgba(0,0,0,0)');cg.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=cg;x.beginPath();x.arc(0,0,.44*K,0,7);x.fill();
  ring(.3,.006,'rgba(227,192,106,.75)');
  return c}
/* position de la bille : u de 0 à 1 sur toute la durée du lancer */
function rlBallAt(s,u){
  const P=1-Math.pow(1-u,2.4);let osc=0;
  if(u>.73){const v=u-.73,fade=u<.9?1:1-rlSm((u-.9)/.08);osc=s.A*Math.sin(v*s.f)*Math.exp(-v*9)*fade}
  const rel=s.b0+s.D*P+osc;let r,h=0;
  if(u<.035){const k=rlSm(u/.035);r=s.r0+(.95-s.r0)*k;h=Math.sin(Math.PI*k)*.12}
  else if(u<.55)r=.95+.004*Math.sin(u*90);
  else if(u<.665){const k=(u-.55)/.115;r=.95-.16*k*k;if(u>.628){const q=(u-.628)/.037;r+=.05*Math.sin(Math.PI*q);h=.07*Math.sin(Math.PI*q)}}
  else if(u<.73){const k=(u-.665)/.065;r=.79-.195*rlSm(k);h=.045*Math.sin(Math.PI*k)}
  else{const v=u-.73,dec=Math.exp(-v*14),end=u<.95?1:1-rlSm((u-.95)/.05);r=.505+.09*Math.abs(Math.cos(v*s.hf))*dec*end;h=.035*Math.abs(Math.sin(v*s.hf))*dec}
  return {rel,r,h}}
const rlSurf=r=>r>.86?.12:r>.705?.07:-.02;
function rlDraw(x,G,b){
  const S=G.S;x.clearRect(0,0,G.W,G.H);x.drawImage(RL.bg,0,0,G.W,G.H);
  // cylindre qui tourne
  x.save();x.translate(G.CX,G.CY+.02*S*RL_CE);x.scale(1,RL_SE);x.rotate(RL.rho);x.drawImage(RL.tex,-.7*S,-.7*S,1.4*S,1.4*S);x.restore();
  // reflet de lumière fixe sur le vernis
  x.save();rlEll(x,G,.7,-.02);x.clip();const gl=x.createRadialGradient(G.CX-.28*S,G.CY-.26*S,S*.02,G.CX-.28*S,G.CY-.26*S,S*.75);gl.addColorStop(0,'rgba(255,255,255,.2)');gl.addColorStop(.5,'rgba(255,255,255,.04)');gl.addColorStop(1,'rgba(0,0,0,.28)');x.fillStyle=gl;x.fillRect(0,0,G.W,G.H);x.restore();
  // tourelle et croisillon chromés
  const yA=.15,L=.2,arms=[0,1,2,3].map(k=>RL.rho+k*Math.PI/2+Math.PI/4).sort((a,b)=>Math.sin(a)-Math.sin(b));
  const c0=rlP(G,0,0,yA),base0=rlP(G,0,0,-.02);
  x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(base0[0]+S*.02,base0[1]+S*.01,S*.11,S*.11*RL_SE,0,0,7);x.fill();
  const tg=x.createLinearGradient(G.CX-S*.07,0,G.CX+S*.07,0);tg.addColorStop(0,'#7c6224');tg.addColorStop(.35,'#ffe7a3');tg.addColorStop(.7,'#c49a3f');tg.addColorStop(1,'#5d4517');
  x.fillStyle=tg;x.beginPath();x.moveTo(G.CX-S*.065,base0[1]);x.lineTo(G.CX-S*.03,c0[1]);x.lineTo(G.CX+S*.03,c0[1]);x.lineTo(G.CX+S*.065,base0[1]);x.ellipse(G.CX,base0[1],S*.065,S*.065*RL_SE,0,0,Math.PI);x.closePath();x.fill();
  const arm=t=>{const e=rlP(G,L,t,yA);const ag=x.createLinearGradient(c0[0],c0[1],e[0],e[1]);ag.addColorStop(0,'#fff3c9');ag.addColorStop(1,'#a77e2c');x.strokeStyle=ag;x.lineCap='round';x.lineWidth=S*.026;x.beginPath();x.moveTo(c0[0],c0[1]);x.lineTo(e[0],e[1]);x.stroke();
    const kg=x.createRadialGradient(e[0]-S*.01,e[1]-S*.012,S*.003,e[0],e[1],S*.032);kg.addColorStop(0,'#fffbe8');kg.addColorStop(.5,'#e2bd62');kg.addColorStop(1,'#6e521c');x.fillStyle=kg;x.beginPath();x.arc(e[0],e[1],S*.03,0,7);x.fill()};
  arms.filter(t=>Math.sin(t)<0).forEach(arm);
  const cap=x.createRadialGradient(c0[0]-S*.015,c0[1]-S*.03,S*.004,c0[0],c0[1]-S*.012,S*.05);cap.addColorStop(0,'#fffdf2');cap.addColorStop(.45,'#eac772');cap.addColorStop(1,'#6a4e19');x.fillStyle=cap;x.beginPath();x.arc(c0[0],c0[1]-S*.012,S*.045,0,7);x.fill();
  arms.filter(t=>Math.sin(t)>=0).forEach(arm);
  // bille
  const a=RL.rho+b.rel,ys=rlSurf(b.r),sp=rlP(G,b.r,a,ys),bp=rlP(G,b.r,a,ys+RL_BR*(b.r<.6?.55:1)+b.h),R=RL_BR*S;
  x.fillStyle='rgba(0,0,0,'+(.5-Math.min(.35,b.h*3))+')';x.beginPath();x.ellipse(sp[0]+R*.45,sp[1]+R*.2,R*(1.05+b.h*4),R*.62*(1+b.h*4),0,0,7);x.fill();
  const bg=x.createRadialGradient(bp[0]-R*.38,bp[1]-R*.42,R*.08,bp[0],bp[1],R*1.05);bg.addColorStop(0,'#ffffff');bg.addColorStop(.35,'#f1f2f5');bg.addColorStop(.8,'#b8bdc7');bg.addColorStop(1,'#6f7580');x.fillStyle=bg;x.beginPath();x.arc(bp[0],bp[1],R,0,7);x.fill()}
/* bruit de la bille qui roule */
function rlRollStart(){if(!bjSndOn()||RL.roll)return;try{bjAC=bjAC||new(window.AudioContext||window.webkitAudioContext)();const a=bjAC;if(a.state==='suspended')a.resume();
  const buf=a.createBuffer(1,a.sampleRate*2,a.sampleRate),ch=buf.getChannelData(0);let l=0;for(let i=0;i<ch.length;i++){l=l*.96+(Math.random()*2-1)*.04;ch[i]=l*6+(Math.random()*2-1)*.05}
  const n=a.createBufferSource();n.buffer=buf;n.loop=true;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=.8;const g=a.createGain();g.gain.value=0;n.connect(f);f.connect(g);g.connect(a.destination);n.start();RL.roll={n,g,f}}catch(e){}}
function rlRollSet(v,fr){if(!RL.roll)return;try{const t=bjAC.currentTime;RL.roll.g.gain.setTargetAtTime(v,t,.05);RL.roll.f.frequency.setTargetAtTime(fr,t,.1)}catch(e){}}
function rlRollStop(){if(!RL.roll)return;const r=RL.roll;RL.roll=null;try{r.g.gain.setTargetAtTime(0,bjAC.currentTime,.06);setTimeout(()=>{try{r.n.stop()}catch(e){}},400)}catch(e){}}
function rlFrame(){
  RL.raf=0;const cv=document.getElementById('rlCv');
  if(!cv||!ui.gmOpen){RL.lastT=0;rlRollStop();return}
  const now=performance.now(),dt=RL.lastT?Math.min(.05,(now-RL.lastT)/1000):0;RL.lastT=now;
  RL.w=RL.idle+(RL.w-RL.idle)*Math.exp(-dt/4.5);RL.rho+=RL.w*dt;
  let b;if(RL.spin){const s=RL.spin,u=Math.min(1,(now-s.t0)/1000/s.T);b=rlBallAt(s,u);
    if(u<.72)rlRollSet(.09*(1-u*.9),420+520*(1-u));else rlRollStop();
    if(u>=1){RL.rel=s.bf;RL.spin=null}}
  else b={rel:RL.rel,r:.505,h:0};
  const box=cv.parentElement,dpr=Math.min(2,window.devicePixelRatio||1),W=Math.max(200,Math.floor(Math.min(box.clientWidth,box.clientHeight/RL_RAT)));
  if(W!==RL.W||dpr!==RL.dpr||!RL.bg){RL.W=W;RL.dpr=dpr;const G=rlGeo(W);RL.bg=rlBuildBg(G,dpr);RL.tex=rlBuildTex(Math.round(1.4*G.S*dpr*1.15))}
  const G=rlGeo(W);if(cv.width!==Math.round(G.W*dpr)||cv.height!==Math.round(G.H*dpr)){cv.width=Math.round(G.W*dpr);cv.height=Math.round(G.H*dpr);cv.style.width=G.W+'px';cv.style.height=G.H+'px'}
  const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);rlDraw(x,G,b);
  RL.raf=requestAnimationFrame(rlFrame)}
function rlLoop(){if(!RL.raf){RL.lastT=0;RL.raf=requestAnimationFrame(rlFrame)}}
function rlSelInfo(){const sel=ui.rlSel||'red';return sel[0]==='n'?['N° '+sel.slice(1),36]:RL_BETS[sel]}
function rlHist(){try{const a=JSON.parse(lsGet('pc_rlh')||'[]');return Array.isArray(a)?a.slice(0,10):[]}catch(e){return []}}
function rlTable(sel){
  const dis=gBusy?' disabled':'',c=(k,lab,cls,st)=>'<button class="rt-c '+cls+(sel===k?' on':'')+'" data-rl="'+k+'" style="'+st+'"'+dis+'>'+lab+'</button>';
  let h=c('n0','0','g','grid-row:1/4;grid-column:1');
  for(let n=1;n<=36;n++){const col=Math.ceil(n/3)+1,row=3-((n-1)%3);h+=c('n'+n,n,rlCol(n),'grid-row:'+row+';grid-column:'+col)}
  ['c3','c2','c1'].forEach((k,i)=>h+=c(k,'2:1','o','grid-row:'+(i+1)+';grid-column:14'));
  ['d1','d2','d3'].forEach((k,i)=>h+=c(k,(i+1)+(i?'e':'re')+' 12','o','grid-row:4;grid-column:'+(2+i*4)+'/span 4'));
  [['low','1-18','o'],['even','Pair','o'],['red','<i class="rt-dm r"></i>','o'],['black','<i class="rt-dm b"></i>','o'],['odd','Impair','o'],['high','19-36','o']].forEach((x,i)=>h+=c(x[0],x[1],x[2],'grid-row:5;grid-column:'+(2+i*2)+'/span 2'));
  return '<div class="rt">'+h+'</div>'}
function rlParts(){
  const sel=ui.rlSel||'red',b=rlSelInfo(),L=rlLast,H=rlHist();
  const stage='<div class="rl3"><canvas id="rlCv" aria-label="Cylindre de roulette"></canvas>'+
    (H.length?'<div class="rl-hist">'+H.map((n,i)=>'<i class="'+rlCol(n)+(i?'':' new')+'">'+n+'</i>').join('')+'</div>':'')+
    (L?'<div class="rl-res '+rlCol(L.n)+'"><small>Résultat</small><b>'+L.n+'</b><span>'+(L.n===0?'Zéro':(RL_RED.has(L.n)?'Rouge':'Noir')+' · '+(L.n%2?'Impair':'Pair'))+'</span></div>':'')+'</div>'+gFxHtml('rl');
  const ctl=rlTable(sel)+'<div class="gmv-sel">Votre pari : <b>'+b[0]+'</b> · gain <b>×'+b[1]+'</b></div>'+gBetCtl('rl','Lancer la bille');
  setTimeout(rlLoop,0);return {stage,ctl}}
function rlNumPop(){let g='<button class="rl-n g" data-rl="n0">0</button>';for(let n=1;n<=36;n++)g+='<button class="rl-n '+rlCol(n)+'" data-rl="n'+n+'">'+n+'</button>';
  popup('<h3>Choisissez un numéro</h3><p>Gain ×36 si la bille tombe dessus.</p><div class="rl-grid">'+g+'</div><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>')}
function rlSpin(){
  if(gBusy)return;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return}
  const bet=bjBet();if(state.coins<bet){toast('Pas assez de pièces');return}
  const sel=ui.rlSel||'red',n=bjRand(37),mult=sel[0]==='n'?(+sel.slice(1)===n?36:0):(RL_BETS[sel][2](n)?RL_BETS[sel][1]:0);
  gStart('rl',bet,bet*mult,{n});gBusy=true;bjSnd('chip');rlLast=null;
  // le croupier relance le cylindre, puis lance la bille dans l'autre sens
  RL.w=2.5;const T=6.6,b0=RL.rel,bf=RL_ORDER.indexOf(n)*RL_A,m=(((bf-b0)%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
  RL.spin={t0:performance.now(),T,b0,bf,D:m-Math.PI*2*6,r0:.505,A:(Math.random()<.5?-1:1)*(.22+Math.random()*.2),f:70+Math.random()*16,hf:92+Math.random()*14};
  gRefresh();rlLoop();rlRollStart();
  const hits=[.646,.73];for(let k=1;k<8;k++)hits.push(.73+k*Math.PI/RL.spin.hf);
  hits.forEach((u,i)=>setTimeout(()=>{if(ui.gmOpen)bjSnd(i<3?'card':'tick')},u*T*1000));
  setTimeout(()=>{rlRollStop();rlLast={n};try{lsSet('pc_rlh',JSON.stringify([n].concat(rlHist()).slice(0,10)))}catch(e){}gBusy=false;gFinish();gRefresh()},T*1000+300)}

/* Machine à sous */
const SL_SYM=[['🍒',8],['🍋',7],['🍉',6],['🔔',5],['⭐',4],['💎',3],['7️⃣',2]],SL_TOT=35;
const SL_PAY={'7️⃣':150,'💎':60,'⭐':30,'🔔':20,'🍉':12,'🍋':10,'🍒':8},SL_TWO=1.4;
let slCur=null;
function slDraw(){let r=bjRand(SL_TOT);for(const[s,w]of SL_SYM){if(r<w)return s;r-=w}return '🍒'}

/* Plinko */
const PL_ROWS=12,PL_MULT=[16,6,3,1.5,1.2,0.7,0.5,0.7,1.2,1.5,3,6,16],PL_SP=6.8;
let plLast=null;
const plBinX=k=>50+(k-6)*PL_SP;

/* ---- Mini-jeux à encaisser : Crash, Tir au but, Mines + Gratte-ticket ---- */
const MG={run:null,mines:3,crHist:[],tbLast:null,gt:null,deX:50,rfRot:0,chSel:0,knSel:[],bcSel:'J'};
const mgM=x=>'×'+(Math.floor(x*100)/100).toFixed(2).replace('.',',');
function mgBegin(g,extra){if(gBusy)return null;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return null}
  const bet=bjBet();if(state.coins<bet||bet<BJ_MIN){toast('Pas assez de pièces');return null}
  gStart(g,bet,0,extra);gBusy=true;MG.run={g,bet,mult:1,...extra};bjSnd('chip');return MG.run}
function mgSetWin(v){if(state.gpend)state.gpend.win=Math.floor(v);save()}
function mgEnd(win){const r=MG.run;if(!r)return;MG.run=null;if(state.gpend)state.gpend.win=Math.floor(win);gBusy=false;gFinish();gRefresh()}
function mgCash(quiet){const r=MG.run;if(!r)return;if(r.lost){mgEnd(0);return}if(r.cash&&r.g!=='cr'){const v=r.cash();if(v==null)return;mgEnd(v);return}
  if(r.g==='cr'){if(r.crashed)return;const m=crNow();cancelAnimationFrame(r.raf);MG.crHist.unshift({m,ok:1,c:r.crash});MG.crHist=MG.crHist.slice(0,8);mgEnd(quiet?0:r.bet*m);return}
  if(r.g==='tb'){if(!r.n)return;mgEnd(r.bet*TB_M[r.n-1]);return}
  if(r.g==='mn'){if(!r.k)return;r.done=1;MG.mnLast=r;mgEnd(r.bet*mnMult(r.mines,r.k));return}}
function mgCashBtn(v,lbl){return '<button class="bj-deal mg-cash" data-mgcash="1">'+(lbl||'💰 Encaisser')+' · '+nf(Math.floor(v))+' 🪙</button>'}

/* Crash du ballon */
const crNow=()=>{const r=MG.run;if(!r||r.g!=='cr')return 1;return Math.max(1,Math.exp(.11*(performance.now()-r.t0)/1000))};

/* Tir au but express */
const TB_M=[1.44,2.16,3.24,4.86,7.29,10.93,16.4,24.6,36.9,55.35];
/* 12 zones : 4 colonnes × 3 lignes ; le gardien arrête 1 tir sur 3 (même chance partout) */
const TBX=[21,40.5,59.5,79],TBY=[25,41.5,58];
function tbPos(z){return {x:TBX[z%4],y:TBY[Math.floor(z/4)],c:z%4,r:Math.floor(z/4)}}
function tbGkStyle(z){const p=tbPos(z),rot=[[-62,-28,28,62],[-80,-40,40,80],[-95,-12,12,95]][p.r][p.c];
  const x=p.c===1||p.c===2?50+(p.x-50)*.85:p.x,y=p.r===0?(p.c===1||p.c===2?36:40):p.r===1?47:p.r===2&&(p.c===1||p.c===2)?56:58;
  return '--gx:'+x+'%;--gy:'+y+'%;--gr:'+rot+'deg;--gs:'+(p.r===2&&(p.c===1||p.c===2)?.92:1)}
function tbParts(){const r=MG.run&&MG.run.g==='tb'?MG.run:null,L=MG.tbLast;
  const n=r?r.n:0,can=r&&!r.busy&&n<10;
  let gk='',ball='',msg='';
  if(L){const b=tbPos(L.z);
    gk=' style="'+tbGkStyle(L.k)+'"';
    const rx=b.x<50?b.x-18:b.x+18;
    ball=' style="--bx:'+b.x+'%;--by:'+b.y+'%;--rx:'+rx+'%;--ry:'+(b.y+30)+'%"';
    msg='<div class="tb2-msg '+(L.ok?'ok':'ko')+'">'+(L.ok?'BUT !':'ARRÊT !')+'</div>'}
  const cells=Array.from({length:12},(_,z)=>'<button class="tb2-c'+(L&&L.z===z?' sel':'')+'" data-tbz="'+z+'" aria-label="Tirer zone '+(z+1)+'"'+(can?'':' disabled')+'><i></i></button>').join('');
  const keeper='<div class="tb2-gk'+(L?' dive':'')+(L&&L.done?' fin':'')+'"'+gk+'><svg viewBox="0 0 80 100" aria-hidden="true"><path d="M30 52 L27 82 L24 95" class="lg"/><path d="M50 52 L53 82 L56 95" class="lg"/><path d="M24 95h-6M56 95h6" class="sh"/><rect x="26" y="49" width="28" height="14" rx="4" class="st"/><path d="M27 26 Q40 20 53 26 L56 52 Q40 57 24 52 Z" class="jr"/><path d="M33 30 L40 44 L47 30" class="jl"/><text x="40" y="45" class="nb">1</text><path d="M28 29 L14 16 L8 6" class="ar"/><path d="M52 29 L66 16 L72 6" class="ar"/><circle cx="8" cy="5" r="5.2" class="gl"/><circle cx="72" cy="5" r="5.2" class="gl"/><circle cx="40" cy="14" r="8" class="hd"/><path d="M32 12 Q34 4 41 5 Q48 5 48.5 12 Q44 9 40 9.5 Q35 10 32 12Z" class="hr"/></svg></div>';
  const stage='<div class="tb2'+(L?(L.ok?' goal':' save'):'')+(L&&L.done?' fin':'')+'"><div class="tb2-sky"></div><div class="tb2-crowd"></div><div class="tb2-pitch"></div>'+
    '<div class="tb2-goal"><div class="tb2-net'+(L&&L.ok?' hit':'')+'"></div><div class="tb2-grid">'+cells+'</div></div>'+keeper+
    '<div class="tb2-spot"></div><div class="tb2-ball'+(L?' shot':'')+'"'+ball+'><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff" stroke="#1b2333" stroke-width="1"/><path d="M12 7.2l4.2 3-1.6 4.9H9.4l-1.6-4.9z" fill="#1b2333"/><path d="M12 1.5v5.7M22.2 9.2l-6 1M18.5 20.4l-3.9-5.3M5.5 20.4l3.9-5.3M1.8 9.2l6 1" stroke="#1b2333" stroke-width="1.1"/></svg></div>'+msg+'</div>';
  const ladder='<div class="tb-lad">'+TB_M.map((m,i)=>'<span class="'+(i<n?'ok':i===n&&r?'cur':'')+'">'+mgM(m)+'</span>').join('')+'</div>';
  const ctl=r?(n?mgCashBtn(r.bet*TB_M[n-1]):'<p class="bj-note">Touche une des 12 zones du but pour tirer !</p>'):gBetCtl('tb','🥅 Commencer');
  return {stage:ladder+stage+gFxHtml('tb'),ctl}}
function tbStart(){const r=mgBegin('tb',{n:0});if(!r)return;MG.tbLast=null;gRefresh()}
function tbShoot(z){const r=MG.run;if(!r||r.g!=='tb'||r.busy||r.n>=10)return;z=Math.max(0,Math.min(11,z|0));r.busy=1;
  const ok=bjRand(3)!==0;let k=z;
  if(ok){const p=tbPos(z);k=bjRand(3)*4+(p.c<2?3:0)}
  if(!ok)r.lost=1;MG.tbLast={z,k,ok};bjSnd('chip');gRefresh();
  setTimeout(()=>{if(MG.run!==r)return;r.busy=0;MG.tbLast.done=1;if(ok){r.n++;bjSnd('win');mgSetWin(r.bet*TB_M[r.n-1]);if(r.n>=10){mgEnd(r.bet*TB_M[9]);return}gRefresh()}else{bjSnd('lose');mgEnd(0)}},1250)}

/* Mines */
function mnMult(m,k){let x=1;for(let i=0;i<k;i++)x*=(25-i)/(25-m-i);return x*.97}
function mnParts(){const r=MG.run&&MG.run.g==='mn'?MG.run:null,L=r||MG.mnLast;
  const cells=Array.from({length:25},(_,i)=>{const op=L&&L.open&&L.open.includes(i),mine=L&&L.set&&L.set.includes(i),show=!r&&L&&L.done;
    return '<button class="mn-c'+(op?' ok':'')+(show&&mine?' mine':'')+(L&&L.boom===i?' boom':'')+'" data-mnc="'+i+'"'+(!r||op?' disabled':'')+'>'+(op?'💎':show&&mine?'💣':'')+'</button>'}).join('');
  const k=r?r.k:0,next=r?mnMult(r.mines,k+1):0;
  const top='<div class="mn-top">'+(r?'<span>💣 '+r.mines+' mine'+(r.mines>1?'s':'')+'</span><span>Prochaine case : <b>'+mgM(next)+'</b></span>':'<span>Nombre de mines :</span><div class="mn-n">'+[1,3,5,10].map(v=>'<button class="'+(MG.mines===v?'on':'')+'" data-mnn="'+v+'">'+v+'</button>').join('')+'</div>')+'</div>';
  return {stage:'<div class="mn-w">'+top+'<div class="mn-g">'+cells+'</div></div>'+gFxHtml('mn'),ctl:r?(k?mgCashBtn(r.bet*mnMult(r.mines,k),'💰 Encaisser '+mgM(mnMult(r.mines,k))):'<p class="bj-note">Touche une case !</p>'):gBetCtl('mn','💣 Jouer')}}
function mnStart(){const m=MG.mines,set=[];while(set.length<m){const x=bjRand(25);if(!set.includes(x))set.push(x)}const r=mgBegin('mn',{mines:m,set,open:[],k:0});if(!r)return;MG.mnLast=null;gRefresh()}
function mnPick(i){const r=MG.run;if(!r||r.g!=='mn'||r.open.includes(i))return;
  if(r.set.includes(i)){r.boom=i;r.done=1;MG.mnLast=r;bjSnd('lose');mgEnd(0);return}
  r.open.push(i);r.k++;bjSnd('tick');mgSetWin(r.bet*mnMult(r.mines,r.k));
  if(r.k>=25-r.mines){r.done=1;MG.mnLast=r;mgEnd(r.bet*mnMult(r.mines,r.k));return}gRefresh()}

/* Gratte-ticket */
const GT_SYM=[['💎',50,.0004],['7️⃣',20,.004],['⭐',10,.012],['⚽',5,.06],['🍀',2,.13],['🪙',1,.14]];
function gtMake(){let r=Math.random(),w=null;for(const x of GT_SYM){if(r<x[2]){w=x;break}r-=x[2]}
  const pool=[];GT_SYM.forEach(x=>{if(!w||x!==w){pool.push(x[0],x[0])}});
  for(let i=pool.length-1;i>0;i--){const j=bjRand(i+1);[pool[i],pool[j]]=[pool[j],pool[i]]}
  let cells=w?[w[0],w[0],w[0]].concat(pool.slice(0,6)):pool.slice(0,9);
  for(let i=cells.length-1;i>0;i--){const j=bjRand(i+1);[cells[i],cells[j]]=[cells[j],cells[i]]}
  return{cells,w}}
function gtStart(){if(gBusy)return;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return}
  const bet=bjBet();if(state.coins<bet){toast('Pas assez de pièces');return}const t=gtMake();
  gStart('gt',bet,t.w?Math.floor(bet*t.w[1]):0,{});gBusy=true;MG.gt={...t,rev:Array(9).fill(false),done:false};bjSnd('chip');gRefresh()}
function gtRev(i){const T=MG.gt;if(!T||T.done||T.rev[i])return;T.rev[i]=true;const el=document.querySelector('[data-gti="'+i+'"]');if(el)el.classList.add('rev');bjSnd('tick');if(T.rev.every(Boolean))gtDone()}
function gtAll(){const T=MG.gt;if(!T||T.done)return;T.rev.fill(true);gtDone()}
function gtDone(){const T=MG.gt;T.done=true;setTimeout(()=>{gBusy=false;gFinish();gRefresh()},450)}

/* ---- 12 mini-jeux de plus ---- */
function mgPre(){if(gBusy||MG.run)return 0;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return 0}const bet=bjBet();if(state.coins<bet||bet<BJ_MIN){toast('Pas assez de pièces');return 0}return bet}
function mgGo(g,bet,win,ms,after){gStart(g,bet,Math.floor(win),null);gBusy=true;bjSnd('chip');gRefresh();setTimeout(()=>{gBusy=false;if(after)after();gFinish();gRefresh()},ms)}
const mgF2=x=>Math.floor(x*100)/100;
const CARD_V=['A','2','3','4','5','6','7','8','9','10','V','D','R'],CARD_S=['♠','♥','♦','♣'];
const rCard=()=>({v:1+bjRand(13),s:bjRand(4)});

/* 1. Dés */
const deM=x=>mgF2(97/x);

/* 2. Plus haut / plus bas */
const hlP=(c,hi)=>hi?(14-c)/13:c/13;
const hlStep=(c,hi)=>mgF2(.97/hlP(c,hi));
function hlParts(){const r=MG.run&&MG.run.g==='hl'?MG.run:null,L=r||MG.hlL,c=L?L.card:null;
  const st='<div class="hl-w"><div class="hl-hist">'+(L?L.hist.slice(-7).map(x=>cardHtml(x,'sm')).join(''):'')+'</div>'+(c?cardHtml(c,'big'+(L.lost?' ko':'')):'<div class="hl-c big back">?</div>')+'<div class="hl-m">'+(r?'Gain actuel : <b>'+mgM(r.mult)+'</b> · '+r.n+' bonne'+(r.n>1?'s':'')+' réponse'+(r.n>1?'s':''):'')+'</div></div>';
  const ctl=r?'<div class="tb-z hl-b"><button data-hl="1">⬆️ Plus haut<small>ou égal · '+mgM(hlStep(c.v,1))+'</small></button><button data-hl="0">⬇️ Plus bas<small>ou égal · '+mgM(hlStep(c.v,0))+'</small></button></div>'+(r.n?mgCashBtn(r.bet*r.mult):'<p class="bj-note">La prochaine carte sera plus haute ou plus basse ?</p>'):gBetCtl('hl','🃏 Commencer');
  return {stage:st+gFxHtml('hl'),ctl}}
function hlPlay(){const r=mgBegin('hl',{card:rCard(),n:0,mult:1,hist:[]});if(!r)return;r.cash=()=>r.n?r.bet*r.mult:null;MG.hlL=null;gRefresh()}
function hlGuess(hi){const r=MG.run;if(!r||r.g!=='hl')return;const c=r.card,nx=rCard(),ok=hi?nx.v>=c.v:nx.v<=c.v;r.hist.push(c);r.card=nx;
  if(ok){r.mult=mgF2(r.mult*hlStep(c.v,hi));r.n++;bjSnd('card');mgSetWin(r.bet*r.mult);if(r.n>=25){mgEnd(r.bet*r.mult);return}gRefresh()}
  else{r.lost=1;MG.hlL=r;bjSnd('lose');mgEnd(0)}}

/* 3. Roue de la fortune */
const RF_SEG=(()=>{const nz=[20,1.5,2,1.5,1.5,5,1.5,2,1.5,1.5,1.5,2,1.5,1.5,1.5,1.5,1.5],a=Array(50).fill(0);nz.forEach((v,i)=>a[Math.round(i*50/17)]=v);return a})();
const RF_COL={0:'#1f2937',1.5:'#2563eb',2:'#16a34a',5:'#9333ea',20:'#f59e0b'};

/* 4. Pile ou face */
const PF_M=1.94;

/* Machine à sous — vrais rouleaux cylindriques en 3D */
const S3N=16,S3A=360/S3N;let s3=null,s3Pull=0;
function s3Init(){if(!s3)s3={f:[0,1,2].map(()=>Array.from({length:S3N},()=>slDraw())),i:[0,0,0],a:[0,0,0],win:0}}
function slParts(){s3Init();
  const reels=[0,1,2].map(r=>'<div class="s3-reel"><div class="s3-cyl" id="s3c'+r+'" style="transform:rotateX('+s3.a[r]+'deg)">'+s3.f[r].map((s,k)=>'<div class="s3-f" style="transform:rotateX('+(k*S3A)+'deg) translateZ(var(--s3r))"><span>'+s+'</span></div>').join('')+'</div><i class="s3-shade"></i></div>').join('');
  const bulbs=Array.from({length:12},(_,i)=>'<i style="animation-delay:'+(i%2?.35:0)+'s"></i>').join('');
  const stage='<div class="s3-m'+(s3.win&&!gBusy?' win':'')+(gBusy?' run':'')+'"><div class="s3-top"><div class="s3-bulbs">'+bulbs+'</div><b>JACKPOT</b><span>7️⃣ 7️⃣ 7️⃣ · ×150</span></div>'+
    '<div class="s3-win">'+reels+'<i class="s3-line"></i><i class="s3-glass"></i></div><div class="s3-pay">7️⃣×150 · 💎×60 · ⭐×30 · 🔔×20 · 🍉×12 · 🍋×10 · 🍒×8 · 2 pareils ×1,4</div>'+
    '<div class="s3-lever'+(s3Pull?' pull':'')+'"><i></i><b></b></div></div>'+gFxHtml('sl');
  return {stage,ctl:gBetCtl('sl','Lancer')}}
function slSpin(){
  if(gBusy)return;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return}
  const bet=bjBet();if(state.coins<bet){toast('Pas assez de pièces');return}
  const res=[slDraw(),slDraw(),slDraw()],[a,b,c]=res;
  const m=a===b&&b===c?SL_PAY[a]:(a===b||b===c||a===c)?SL_TWO:0;
  gStart('sl',bet,Math.floor(bet*m),{res});gBusy=true;bjSnd('chip');s3Init();s3.win=0;
  const off=[0,1,2].map(r=>{const o=5+bjRand(7),t=(s3.i[r]+o)%S3N;s3.f[r][t]=res[r];return o});
  s3Pull=1;gRefresh();
  requestAnimationFrame(()=>requestAnimationFrame(()=>[0,1,2].forEach(r=>{
    const na=s3.a[r]-360*(2+r)-off[r]*S3A,d=1.45+r*.5,el=$('#s3c'+r);
    if(el){el.style.transition='transform '+d+'s cubic-bezier(.32,.08,.18,1.03)';el.style.transform='rotateX('+na+'deg)'}
    s3.a[r]=na;s3.i[r]=(s3.i[r]+off[r])%S3N;setTimeout(()=>bjSnd('card'),d*1000)})));
  setTimeout(()=>{s3Pull=0;const lv=document.querySelector('.s3-lever');if(lv)lv.classList.remove('pull')},520);
  for(let k=0;k<22;k++)setTimeout(()=>bjSnd('tick'),180+k*85);
  setTimeout(()=>{s3.win=m>=SL_TWO&&m>1.4?1:0;gBusy=false;gFinish();gRefresh()},2650)}

/* Dés — dé en relief qui roule sur le tapis */
function deCube(v,ok){const f=k=>'<div class="d3-f d3-'+k+'">'+(k===0?(v==null?'🎲':v.toFixed(2).replace('.',',')):(bjRand(10000)/100).toFixed(2).replace('.',','))+'</div>';
  return '<div class="d3-scene"><div class="d3-sh" id="d3S"></div><div class="d3-cube '+(ok==null?'':ok?'ok':'ko')+'" id="d3C">'+[0,1,2,3,4,5].map(f).join('')+'</div></div>'}
function deParts(){const L=MG.deL,x=MG.deX,pend=MG.deP;
  const v=pend!=null?pend:L?L.v:null;
  const st='<div class="de-w d3-w">'+deCube(v,pend!=null?null:L?L.ok:null)+'<div class="de-bar"><i style="width:'+x+'%"></i>'+(L&&pend==null?'<b style="left:'+L.v+'%"></b>':'')+'</div>'+
    '<div class="de-lbl">Gagné si le dé (0 à 100) fait <b>moins de '+x+'</b><br>Gain <b>'+mgM(deM(x))+'</b> · chance '+x+' %</div><div class="mn-n de-o">'+[10,25,50,75,90].map(v=>'<button class="'+(x===v?'on':'')+'" data-dex="'+v+'"'+(gBusy?' disabled':'')+'>&lt; '+v+'</button>').join('')+'</div></div>';
  return {stage:st+gFxHtml('de'),ctl:gBetCtl('de','🎲 Lancer le dé')}}
function dePlay(){const bet=mgPre();if(!bet)return;const x=MG.deX,v=bjRand(10000)/100,ok=v<x;MG.deL=null;MG.deP=v;
  mgGo('de',bet,ok?bet*deM(x):0,1650,()=>{MG.deP=null;MG.deL={v,ok}});
  requestAnimationFrame(()=>{const c=$('#d3C'),s=$('#d3S');if(!c||!c.animate)return;
    const rx=720+90*bjRand(3),ry=540+90*bjRand(3);
    c.animate([{transform:'translate3d(-130px,-70px,0) rotateX('+rx+'deg) rotateY('+ry+'deg) rotateZ(40deg)'},{transform:'translate3d(-60px,0,0) rotateX('+(rx*.45)+'deg) rotateY('+(ry*.45)+'deg) rotateZ(18deg)',offset:.35},{transform:'translate3d(-20px,-26px,0) rotateX('+(rx*.18)+'deg) rotateY('+(ry*.15)+'deg) rotateZ(6deg)',offset:.58},{transform:'translate3d(6px,0,0) rotateX(20deg) rotateY(-12deg)',offset:.8},{transform:'translate3d(0,-6px,0) rotateX(-6deg) rotateY(4deg)',offset:.9},{transform:'none'}],{duration:1500,easing:'cubic-bezier(.2,.6,.3,1)'});
    if(s)s.animate([{transform:'translateX(-130px) scale(.55)',opacity:.25},{transform:'translateX(-60px) scale(1)',opacity:.6,offset:.35},{transform:'translateX(-20px) scale(.8)',opacity:.4,offset:.58},{transform:'none',opacity:.6}],{duration:1500,easing:'cubic-bezier(.2,.6,.3,1)'});
    [520,870,1180,1330].forEach((t,i)=>setTimeout(()=>bjSnd(i<2?'card':'tick'),t))})}

/* Roue de la fortune — vraie roue verticale avec clous, ampoules et languette */
const RFX={raf:0,ang:null,spin:null,flap:0,lastSeg:null,W:0,dpr:1,bg:null};
function rfFrame(){RFX.raf=0;const cv=document.getElementById('rfCv');if(!cv||!ui.gmOpen)return;
  const now=performance.now(),n=RF_SEG.length,a=360/n;if(RFX.ang==null)RFX.ang=MG.rfRot||0;
  if(RFX.spin){const s=RFX.spin,u=Math.min(1,(now-s.t0)/s.T);const e=1-Math.pow(1-u,3.2);RFX.ang=s.a0+(s.a1-s.a0)*e;if(u>=1)RFX.spin=null}
  const seg=Math.floor((RFX.ang+a/2)/a);if(RFX.lastSeg!=null&&seg!==RFX.lastSeg&&RFX.spin){RFX.flap=1;bjSnd('tick')}RFX.lastSeg=seg;RFX.flap*=.82;
  const box=cv.parentElement,dpr=Math.min(2,window.devicePixelRatio||1),W=Math.max(220,Math.floor(Math.min(box.clientWidth,box.clientHeight/1.12,460)));
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(W*1.12*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(W*1.12*dpr);cv.style.width=W+'px';cv.style.height=Math.round(W*1.12)+'px'}
  if(W!==RFX.W||dpr!==RFX.dpr||!RFX.bg){RFX.W=W;RFX.dpr=dpr;RFX.bg=rfBuild(W,dpr)}
  const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);rfDraw(x,W,now);RFX.raf=requestAnimationFrame(rfFrame)}
function rfLoop(){if(!RFX.raf)RFX.raf=requestAnimationFrame(rfFrame)}
function rfBuild(W,dpr){/* disque de la roue (tourné ensuite) */
  const R=W*.42,px=Math.round(2*R*dpr),c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');x.translate(px/2,px/2);x.scale(dpr,dpr);
  const n=RF_SEG.length,a=Math.PI*2/n,COL={0:['#2b3140','#141821'],1.5:['#2f6bff','#1638a8'],2:['#1fbf5f','#0c6b33'],5:['#a24dff','#5a1ea8'],20:['#ffcf3a','#c27c05']};
  RF_SEG.forEach((v,i)=>{const t0=i*a-a/2-Math.PI/2,t1=t0+a,C=COL[v];x.beginPath();x.moveTo(0,0);x.arc(0,0,R*.93,t0,t1);x.closePath();const g=x.createRadialGradient(0,0,R*.2,0,0,R*.93);g.addColorStop(0,C[1]);g.addColorStop(.55,C[0]);g.addColorStop(1,C[1]);x.fillStyle=g;x.fill();x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=1;x.stroke();
    if(v){x.save();x.rotate(i*a);x.fillStyle=v===20?'#3a2400':'#fff';x.font='800 '+Math.round(R*(v>=5?.085:.068))+'px Archivo,Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=2;x.fillText('×'+String(v).replace('.',','),0,-R*.78);x.restore()}});
  // jante
  x.lineWidth=R*.075;const rg=x.createLinearGradient(-R,-R,R,R);rg.addColorStop(0,'#fff1b8');rg.addColorStop(.3,'#d9a93c');rg.addColorStop(.6,'#8a6315');rg.addColorStop(1,'#f5d77a');x.strokeStyle=rg;x.beginPath();x.arc(0,0,R*.965,0,7);x.stroke();
  // clous
  for(let i=0;i<n;i++){const t=i*a+a/2-Math.PI/2,cx=Math.cos(t)*R*.895,cy=Math.sin(t)*R*.895;x.fillStyle='rgba(0,0,0,.45)';x.beginPath();x.arc(cx+1.2,cy+1.6,R*.022,0,7);x.fill();
    const pg=x.createRadialGradient(cx-R*.007,cy-R*.008,R*.002,cx,cy,R*.022);pg.addColorStop(0,'#ffffff');pg.addColorStop(.5,'#cfd6e2');pg.addColorStop(1,'#5f6878');x.fillStyle=pg;x.beginPath();x.arc(cx,cy,R*.02,0,7);x.fill()}
  // moyeu
  const hg=x.createRadialGradient(-R*.05,-R*.06,R*.01,0,0,R*.2);hg.addColorStop(0,'#fff8d8');hg.addColorStop(.45,'#e3b64b');hg.addColorStop(1,'#6b4a0e');x.fillStyle=hg;x.beginPath();x.arc(0,0,R*.17,0,7);x.fill();
  x.fillStyle='#1a1205';x.font='800 '+Math.round(R*.09)+'px Archivo,Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('PC',0,R*.005);
  return c}
function rfDraw(x,W,now){const H=W*1.12,R=W*.42,cx=W/2,cy=R+W*.075;x.clearRect(0,0,W,H);
  // pied
  const sg=x.createLinearGradient(cx-W*.06,0,cx+W*.06,0);sg.addColorStop(0,'#3a2a10');sg.addColorStop(.4,'#e8c46a');sg.addColorStop(1,'#4a3410');x.fillStyle=sg;x.beginPath();x.moveTo(cx-W*.035,cy);x.lineTo(cx-W*.09,H-W*.05);x.lineTo(cx+W*.09,H-W*.05);x.lineTo(cx+W*.035,cy);x.fill();
  x.fillStyle='rgba(0,0,0,.45)';x.beginPath();x.ellipse(cx,H-W*.035,W*.26,W*.03,0,0,7);x.fill();
  x.fillStyle='#2a1d08';x.beginPath();x.ellipse(cx,H-W*.05,W*.17,W*.03,0,0,7);x.fill();
  // épaisseur de la roue
  x.fillStyle='#3d2a07';x.beginPath();x.arc(cx+R*.025,cy+R*.04,R*1.0,0,7);x.fill();
  // ampoules autour
  const nb=24;for(let i=0;i<nb;i++){const t=i/nb*Math.PI*2,bx=cx+Math.cos(t)*R*1.0,by=cy+Math.sin(t)*R*1.0,on=(Math.floor(now/(RFX.spin?120:420))+i)%2===0;
    x.fillStyle='#24190a';x.beginPath();x.arc(bx,by,R*.034,0,7);x.fill();
    const bg=x.createRadialGradient(bx,by,0,bx,by,R*(on?.06:.03));bg.addColorStop(0,on?'#fffbe0':'#8a7a55');bg.addColorStop(.4,on?'rgba(255,214,90,.95)':'#5b4f36');bg.addColorStop(1,'rgba(255,200,60,0)');x.fillStyle=bg;x.beginPath();x.arc(bx,by,R*(on?.06:.03),0,7);x.fill()}
  // disque
  x.save();x.translate(cx,cy);x.rotate(RFX.ang*Math.PI/180);x.drawImage(RFX.bg,-R,-R,2*R,2*R);x.restore();
  // reflet fixe
  const gl=x.createRadialGradient(cx-R*.35,cy-R*.45,R*.05,cx-R*.2,cy-R*.3,R*1.05);gl.addColorStop(0,'rgba(255,255,255,.22)');gl.addColorStop(.45,'rgba(255,255,255,.03)');gl.addColorStop(1,'rgba(0,0,0,.22)');x.fillStyle=gl;x.beginPath();x.arc(cx,cy,R*.93,0,7);x.fill();
  // languette (rebondit sur les clous)
  const fl=RFX.flap*-.5*(RFX.spin?1:0);x.save();x.translate(cx,cy-R*1.06);x.rotate(fl);
  x.fillStyle='rgba(0,0,0,.4)';x.beginPath();x.moveTo(-R*.05+3,4);x.lineTo(R*.05+3,4);x.lineTo(3,R*.2+4);x.closePath();x.fill();
  const lg=x.createLinearGradient(-R*.05,0,R*.05,0);lg.addColorStop(0,'#b01226');lg.addColorStop(.5,'#ff4d61');lg.addColorStop(1,'#7a0a18');x.fillStyle=lg;x.beginPath();x.moveTo(-R*.055,0);x.lineTo(R*.055,0);x.lineTo(0,R*.2);x.closePath();x.fill();
  const kg=x.createRadialGradient(-R*.012,-R*.012,1,0,0,R*.05);kg.addColorStop(0,'#fff6d0');kg.addColorStop(1,'#8a6315');x.fillStyle=kg;x.beginPath();x.arc(0,0,R*.045,0,7);x.fill();x.restore()}
function rfParts(){const L=MG.rfL;setTimeout(rfLoop,0);
  return {stage:'<div class="rf3"><canvas id="rfCv" aria-label="Roue de la fortune"></canvas></div>'+(L!=null&&!gBusy?'<div class="rf-res">'+(L?'×'+String(L).replace('.',','):'×0')+'</div>':'')+gFxHtml('rf'),ctl:gBetCtl('rf','🎡 Tourner la roue')}}
function rfPlay(){const bet=mgPre();if(!bet)return;const n=RF_SEG.length,a=360/n,k=bjRand(n),v=RF_SEG[k];
  if(RFX.ang==null)RFX.ang=MG.rfRot||0;const a0=RFX.ang,base=a0-(((a0%360)+360)%360)+360*6,to=base+((360-k*a)%360)+(Math.random()-.5)*a*.6;MG.rfL=null;
  RFX.spin={t0:performance.now(),T:4800,a0,a1:to};mgGo('rf',bet,bet*v,5000,()=>{MG.rfRot=to;MG.rfL=v});rfLoop()}

/* Pile ou face — vraie pièce qui tourne en l'air */
function pfCoin(){const ang=MG.pfAng||0,layers=Array.from({length:9},(_,i)=>'<i style="transform:translateZ('+(i-4)+'px)"></i>').join('');
  return '<div class="c3-scene"><div class="c3-sh" id="c3S"></div><div class="c3-toss" id="c3T"><div class="c3" id="c3C" style="transform:rotateX('+ang+'deg)">'+layers+
    '<div class="c3-f c3-face"><div><small>PRONOCLUB</small><b>♛</b><em>FACE</em></div></div><div class="c3-f c3-pile"><div><small>PRONOCLUB</small><b>1</b><em>PILE</em></div></div></div></div></div>'}
function pfParts(){const r=MG.run&&MG.run.g==='pf'?MG.run:null,L=MG.pfL;
  const msg=L&&!L.spin?'<div class="tb-msg '+(L.ok?'ok':'ko')+'">'+(L.res?'FACE':'PILE')+(L.ok?' · Gagné !':' · Perdu')+'</div>':'';
  const st='<div class="pf-w">'+pfCoin()+msg+(r?'<div class="hl-m">Série : <b>'+r.n+'</b> · gain '+mgM(Math.pow(PF_M,r.n))+'</div>':'')+'</div>';
  const ctl=r?'<div class="tb-z hl-b"><button data-pf="0"'+(r.busy?' disabled':'')+'>🪙 Pile<small>'+mgM(Math.pow(PF_M,r.n+1))+'</small></button><button data-pf="1"'+(r.busy?' disabled':'')+'>🪙 Face<small>'+mgM(Math.pow(PF_M,r.n+1))+'</small></button></div>'+(r.n?mgCashBtn(r.bet*Math.pow(PF_M,r.n)):'<p class="bj-note">Pile ou face ?</p>'):gBetCtl('pf','🪙 Commencer');
  return {stage:st+gFxHtml('pf'),ctl}}
function pfPlay(){const r=mgBegin('pf',{n:0});if(!r)return;r.cash=()=>r.n?r.bet*Math.pow(PF_M,r.n):null;MG.pfL=null;gRefresh()}
function pfPick(s){const r=MG.run;if(!r||r.g!=='pf'||r.busy)return;const res=bjRand(2),ok=res===s;r.busy=1;if(!ok)r.lost=1;
  const a0=MG.pfAng||0,want=res?0:180,a1=a0+360*6+(((want-a0)%360)+360)%360;MG.pfL={res,ok,spin:1};bjSnd('chip');gRefresh();
  requestAnimationFrame(()=>{const c=$('#c3C'),t=$('#c3T'),sh=$('#c3S');MG.pfAng=a1;if(!c||!c.animate){if(c)c.style.transform='rotateX('+a1+'deg)';return}
    c.animate([{transform:'rotateX('+a0+'deg)'},{transform:'rotateX('+a1+'deg)'}],{duration:1350,easing:'cubic-bezier(.25,.55,.35,1)',fill:'forwards'});
    t.animate([{transform:'translateY(0) scale(1)'},{transform:'translateY(-150px) scale(1.12)',offset:.45},{transform:'translateY(0) scale(1)',offset:.86},{transform:'translateY(-14px)',offset:.93},{transform:'translateY(0)'}],{duration:1350,easing:'ease-in-out'});
    if(sh)sh.animate([{transform:'scale(1)',opacity:.55},{transform:'scale(.45)',opacity:.18,offset:.45},{transform:'scale(1)',opacity:.55,offset:.86},{transform:'scale(1)',opacity:.55}],{duration:1350,easing:'ease-in-out'});
    setTimeout(()=>bjSnd('card'),1170);setTimeout(()=>bjSnd('tick'),1290)});
  setTimeout(()=>{if(MG.run!==r)return;r.busy=0;MG.pfL.spin=0;if(ok){r.n++;bjSnd('win');mgSetWin(r.bet*Math.pow(PF_M,r.n));if(r.n>=12){mgEnd(r.bet*Math.pow(PF_M,r.n));return}gRefresh()}else{bjSnd('lose');mgEnd(0)}},1450)}

/* 5. Course de chevaux */
const CH=[['Éclair',.32,'#ef4444'],['Tonnerre',.24,'#3b82f6'],['Mistral',.17,'#22c55e'],['Comète',.13,'#eab308'],['Tornade',.09,'#a855f7'],['Fantôme',.05,'#94a3b8']];
const chM=i=>Math.floor(.95/CH[i][1]*10)/10;

/* Cartes à jouer réalistes (index dans les coins, vrais emplacements des symboles, figures encadrées) */
const PC_PIPS={1:[[50,50,0,1]],2:[[50,18],[50,82,1]],3:[[50,18],[50,50],[50,82,1]],4:[[28,18],[72,18],[28,82,1],[72,82,1]],5:[[28,18],[72,18],[50,50],[28,82,1],[72,82,1]],
  6:[[28,18],[72,18],[28,50],[72,50],[28,82,1],[72,82,1]],7:[[28,18],[72,18],[50,34],[28,50],[72,50],[28,82,1],[72,82,1]],8:[[28,18],[72,18],[50,34],[28,50],[72,50],[50,66,1],[28,82,1],[72,82,1]],
  9:[[28,18],[72,18],[28,39],[72,39],[50,50],[28,61,1],[72,61,1],[28,82,1],[72,82,1]],10:[[28,18],[72,18],[50,29],[28,39],[72,39],[28,61,1],[72,61,1],[50,71,1],[28,82,1],[72,82,1]]};
const PC_FIG={J:'♞',V:'♞',Q:'♛',D:'♛',K:'♚',R:'♚'};
function pcFace(r,s){const n=r==='A'?1:+r,fig=PC_FIG[r];
  let mid;if(fig)mid='<div class="pc-fig"><b>'+r+'</b><i>'+fig+'</i><em>'+s+'</em></div>';
  else mid='<div class="pc-pips'+(n===1?' ace':'')+'">'+PC_PIPS[n].map(p=>'<i style="left:'+p[0]+'%;top:'+p[1]+'%'+(p[2]?';transform:translate(-50%,-50%) rotate(180deg)':'')+'">'+s+'</i>').join('')+'</div>';
  return '<div class="pc-face"><span class="pc-i tl"><b>'+r+'</b><i>'+s+'</i></span>'+mid+'<span class="pc-i br"><b>'+r+'</b><i>'+s+'</i></span></div>'}
function bjCardHtml(c,delay,hidden,flip){
  const fresh=!bjSeen.has(c.id);if(fresh){bjSeen.add(c.id);setTimeout(()=>bjSnd('card'),delay*1000)}
  const red=c.s==='♥'||c.s==='♦';
  return '<div class="card pc'+(red?' red':'')+(hidden?' back':'')+(fresh?' deal':'')+(fresh&&!hidden?' flipin':'')+(flip?' reveal':'')+'" style="--d:'+(fresh?delay.toFixed(2):0)+'s"><div class="in"><div class="cf">'+pcFace(c.r,c.s)+'</div><div class="cb"><span>PC</span></div></div></div>'}
function cardHtml(c,cls){const s=CARD_S[c.s];return '<div class="hl-c pc '+(c.s===1||c.s===2?'red ':'')+(cls||'')+'">'+pcFace(CARD_V[c.v-1],s)+'</div>'}

/* Plinko — vraie chute avec gravité et rebonds sur les clous */
const PLX={raf:0,run:null,hits:{},bin:null,W:0};
function plGeo(W){const H=Math.round(W*1.08),SP=W*.068,top=H*.07,rs=H*.062;return {W,H,SP,top,rs,rb:SP*.21,rp:SP*.12,binY:top+PL_ROWS*rs+H*.02,binH:H*.075}}
function plPegX(G,r,j){return G.W/2+(j-(r+2)/2)*G.SP}
function plFrame(){PLX.raf=0;const cv=document.getElementById('plCv');if(!cv||!ui.gmOpen)return;
  const box=cv.parentElement,dpr=Math.min(2,window.devicePixelRatio||1),W=Math.max(220,Math.floor(Math.min(box.clientWidth,box.clientHeight/1.08,460))),G=plGeo(W);
  if(cv.width!==Math.round(G.W*dpr)||cv.height!==Math.round(G.H*dpr)){cv.width=Math.round(G.W*dpr);cv.height=Math.round(G.H*dpr);cv.style.width=G.W+'px';cv.style.height=G.H+'px'}
  const x=cv.getContext('2d'),now=performance.now();x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,G.W,G.H);
  // planche
  const bg=x.createLinearGradient(0,0,0,G.H);bg.addColorStop(0,'#13234a');bg.addColorStop(1,'#070d1f');x.fillStyle=bg;x.beginPath();x.roundRect?x.roundRect(0,0,G.W,G.H,22):x.rect(0,0,G.W,G.H);x.fill();
  const sp=x.createRadialGradient(G.W/2,0,10,G.W/2,0,G.H*.9);sp.addColorStop(0,'rgba(110,150,255,.28)');sp.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=sp;x.fillRect(0,0,G.W,G.H);
  // clous
  for(let r=0;r<PL_ROWS;r++)for(let j=0;j<r+3;j++){const px=plPegX(G,r,j),py=G.top+r*G.rs,h=PLX.hits[r+'_'+j],glow=h?Math.max(0,1-(now-h)/350):0;
    if(glow){const gg=x.createRadialGradient(px,py,0,px,py,G.SP*.5);gg.addColorStop(0,'rgba(140,200,255,'+(.8*glow)+')');gg.addColorStop(1,'rgba(140,200,255,0)');x.fillStyle=gg;x.beginPath();x.arc(px,py,G.SP*.5,0,7);x.fill()}
    x.fillStyle='rgba(0,0,0,.5)';x.beginPath();x.arc(px+1.5,py+2,G.rp,0,7);x.fill();
    const pg=x.createRadialGradient(px-G.rp*.4,py-G.rp*.4,.5,px,py,G.rp*1.1);pg.addColorStop(0,'#ffffff');pg.addColorStop(.5,'#c9d3e6');pg.addColorStop(1,'#56627a');x.fillStyle=pg;x.beginPath();x.arc(px,py,G.rp,0,7);x.fill()}
  // cases du bas
  PL_MULT.forEach((m,k)=>{const cx=G.W/2+(k-6)*G.SP,w=G.SP*.9,hit=PLX.bin&&PLX.bin.k===k?Math.max(0,1-(now-PLX.bin.t)/900):0,y=G.binY+hit*4;
    const c=m>=6?['#ff5a6e','#a3122a']:m>=1.5?['#ffb547','#b36a05']:m>=1?['#ffe066','#b38f0a']:['#8b95a8','#4a5263'];
    if(hit){x.fillStyle='rgba(255,220,120,'+(.5*hit)+')';x.beginPath();x.arc(cx,y+G.binH/2,G.SP*.9,0,7);x.fill()}
    const g=x.createLinearGradient(0,y,0,y+G.binH);g.addColorStop(0,c[0]);g.addColorStop(1,c[1]);x.fillStyle=g;x.beginPath();x.roundRect?x.roundRect(cx-w/2,y,w,G.binH,5):x.rect(cx-w/2,y,w,G.binH);x.fill();
    x.fillStyle='rgba(255,255,255,.35)';x.fillRect(cx-w/2+2,y+2,w-4,2);
    x.fillStyle='#1b1300';x.font='800 '+Math.max(8,Math.round(G.SP*.27))+'px Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(m).replace('.',','),cx,y+G.binH/2+1)});
  // bille
  let b=null;if(PLX.run){const s=PLX.run,t=(now-s.t0)/1000;let acc=0,seg=null;for(const q of s.seg){if(t<acc+q.T){seg=q;break}acc+=q.T}
    if(!seg){b={x:s.end[0],y:s.end[1]};if(!s.done){s.done=1;s.cb()}}
    else{const u=t-acc;b={x:seg.x0+(seg.x1-seg.x0)*(u/seg.T),y:seg.y0-seg.v*u+seg.g*u*u/2};if(seg.peg&&!seg.hit){seg.hit=1;PLX.hits[seg.peg]=now;bjSnd('tick')}}}
  else if(plLast!=null)b={x:G.W/2+(plLast-6)*G.SP,y:G.binY-G.rb*.2};
  if(b){x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(b.x+2,b.y+3,G.rb,G.rb*.7,0,0,7);x.fill();
    const bb=x.createRadialGradient(b.x-G.rb*.4,b.y-G.rb*.45,.5,b.x,b.y,G.rb*1.1);bb.addColorStop(0,'#fff6f0');bb.addColorStop(.35,'#ff7a8a');bb.addColorStop(1,'#9c0f22');x.fillStyle=bb;x.beginPath();x.arc(b.x,b.y,G.rb,0,7);x.fill()}
  if(PLX.run||PLX.bin&&now-PLX.bin.t<1000||Object.values(PLX.hits).some(h=>now-h<400))PLX.raf=requestAnimationFrame(plFrame);else PLX.raf=0}
function plLoop(){if(!PLX.raf)PLX.raf=requestAnimationFrame(plFrame)}
function plParts(){setTimeout(plLoop,0);return {stage:'<div class="pl3"><canvas id="plCv" aria-label="Plinko"></canvas></div>'+gFxHtml('pl'),ctl:gBetCtl('pl','Lâcher la bille')}}
function plDrop(){
  if(gBusy)return;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return}
  const bet=bjBet();if(state.coins<bet){toast('Pas assez de pièces');return}
  const path=[];let k=0;for(let r=0;r<PL_ROWS;r++){const d=bjRand(2);path.push(d);k+=d}
  gStart('pl',bet,Math.floor(bet*PL_MULT[k]),{k});gBusy=true;plLast=null;PLX.bin=null;bjSnd('chip');gRefresh();
  const cv=document.getElementById("plCv"),W=cv?parseFloat(cv.style.width)||360:360,G=plGeo(W),g=G.H*7;
  // points de contact : sur le clou, un peu du côté où la bille va partir
  const C=[];let j=1;for(let r=0;r<PL_ROWS;r++){const side=path[r]?1:-1;C.push({x:plPegX(G,r,j)+side*G.rb*(.25+Math.random()*.25),y:G.top+r*G.rs-(G.rp+G.rb)*.92,peg:r+'_'+j});j+=path[r]}
  const end=[G.W/2+(k-6)*G.SP,G.binY-G.rb*.2],seg=[];
  const hop=(a,b,h,peg)=>{const dy=b.y-a.y,v=Math.sqrt(2*g*h),T=(v+Math.sqrt(v*v+2*g*dy))/g;seg.push({x0:a.x,y0:a.y,x1:b.x,y1:b.y,v,g,T,peg})};
  hop({x:G.W/2+(Math.random()-.5)*G.rb,y:-G.rb},C[0],0,null);
  for(let r=0;r<PL_ROWS-1;r++)hop(C[r],C[r+1],G.rs*(.22+Math.random()*.12),C[r].peg);
  hop(C[PL_ROWS-1],{x:end[0],y:end[1]},G.rs*.25,C[PL_ROWS-1].peg);
  const last=seg[seg.length-1];seg.push({x0:end[0],y0:end[1],x1:end[0],y1:end[1],v:Math.sqrt(2*g*G.rs*.08),g,T:2*Math.sqrt(2*g*G.rs*.08)/g,peg:null});
  PLX.hits={};PLX.run={t0:performance.now(),seg,end,cb:()=>{PLX.run=null;PLX.bin={k,t:performance.now()};bjSnd('card');plLast=k;gBusy=false;gFinish();gRefresh()}};plLoop();
  setTimeout(()=>{if(PLX.run&&!PLX.run.done){PLX.run.done=1;PLX.run.cb()}},12000)}

/* Bonneteau — vrais gobelets sur un tapis, mélangés en profondeur */
function bnParts(){const r=MG.run&&MG.run.g==='bn'?MG.run:null,L=r||MG.bnL,pos=L?L.pos:[0,1,2],ph=r?r.ph:L?'end':'idle';
  const cups=[0,1,2].map(c=>'<button class="bn-cup bn3'+(ph==='end'?' up':'')+(L&&L.pick===c?' pk':'')+'" id="bnC'+c+'" data-bnc="'+c+'" style="left:'+(pos[c]*33.3+16.6)+'%"><i class="bn3-sh"></i>'+(ph==='end'&&L&&L.ball===c?'<i class="bn3-ball"></i>':'')+'<div class="bn3-cup"><i></i></div></button>').join('');
  const msg=ph==='pick'?'Où est la balle ?':ph==='shuffle'?'Ça mélange…':ph==='show'?'La balle est cachée sous un des 3 gobelets…':'';
  return {stage:'<div class="bn-w"><div class="bn-t bn3-t">'+cups+'</div><div class="hl-m">'+msg+'</div></div>'+gFxHtml('bn'),ctl:r?'<p class="bj-note">'+(ph==='pick'?'Touche un gobelet · gain '+mgM(BN_M):'…')+'</p>':gBetCtl('bn','🥤 Jouer')}}
function bnPlay(){const r=mgBegin('bn',{pos:[0,1,2],ph:'show'});if(!r)return;r.cash=()=>null;MG.bnL=null;gRefresh();
  let i=0;const N=11;const sw=()=>{if(MG.run!==r)return;if(i>=N){r.ph='pick';gRefresh();return}
    const a=bjRand(3),b=(a+1+bjRand(2))%3,ca=r.pos.indexOf(a),cb=r.pos.indexOf(b);r.pos[ca]=b;r.pos[cb]=a;const d=Math.max(.17,.32-i*.014);
    [ca,cb].forEach((c,k)=>{const e=$('#bnC'+c);if(!e)return;e.style.transition='left '+d+'s cubic-bezier(.45,0,.55,1),transform '+d+'s ease-in-out';e.style.left=(r.pos[c]*33.3+16.6)+'%';e.style.zIndex=k?1:3;e.style.transform='translateX(-50%) translateY('+(k?-10:8)+'px) scale('+(k?.88:1.1)+')';setTimeout(()=>{e.style.transform='translateX(-50%)'},d*500)});
    bjSnd('tick');i++;setTimeout(sw,d*1000+20)};
  setTimeout(()=>{if(MG.run!==r)return;r.ph='shuffle';gRefresh();setTimeout(sw,380)},700)}

/* Course de chevaux — piste en gazon, foule, poussière et galop */
function chParts(){const L=MG.chL,sel=MG.chSel,run=gBusy&&MG.chRun;
  const lanes=CH.map((h,i)=>'<div class="ch-l ch3-l'+(L&&!gBusy&&L.w===i?' win':'')+'" style="--hc:'+h[2]+'"><span class="ch-n">'+(i+1)+'</span><div class="ch-t"><b class="ch-h ch3-h'+(run?' run':'')+'" id="chH'+i+'" style="left:'+(L?L.end[i]:2)+'%;animation-delay:-'+(i*.13)+'s"><em>🏇</em><s></s></b></div></div>').join('');
  const picks='<div class="ch-p">'+CH.map((h,i)=>'<button class="'+(sel===i?'on':'')+'" data-chs="'+i+'" style="--hc:'+h[2]+'"'+(gBusy?' disabled':'')+'><b>'+(i+1)+'. '+h[0]+'</b><small>'+mgM(chM(i))+'</small></button>').join('')+'</div>';
  return {stage:'<div class="ch-w"><div class="ch3-stand'+(run?' run':'')+'"></div><div class="ch-race ch3-race'+(run?' run':'')+'">'+lanes+'<i class="ch-fin"></i></div>'+(L&&!gBusy?'<div class="hl-m">🏆 Vainqueur : <b>'+CH[L.w][0]+'</b></div>':'')+picks+'</div>'+gFxHtml('ch'),ctl:gBetCtl('ch','🏇 Lancer la course')}}
function chPlay(){const bet=mgPre();if(!bet)return;const sel=MG.chSel;let r=Math.random(),w=CH.length-1;for(let i=0;i<CH.length;i++){if(r<CH[i][1]){w=i;break}r-=CH[i][1]}
  const fin=CH.map((_,i)=>i===w?100:72+Math.random()*24),ph=CH.map(()=>Math.random()*6),end=fin.map(f=>2+f*.86);
  MG.chL=null;MG.chRun=1;mgGo('ch',bet,w===sel?bet*chM(sel):0,5000,()=>{MG.chRun=0;MG.chL={w,end}});
  const t0=performance.now(),D=4600;let gl=0;const step=()=>{const t=Math.min(1,(performance.now()-t0)/D);
    CH.forEach((_,i)=>{const e=$('#chH'+i);if(!e)return;const p=fin[i]*(t*t*(3-2*t))+Math.sin(t*9+ph[i])*7*(1-t)*t;e.style.left=(2+Math.max(0,p)*.86)+'%'});
    if(t-gl>.045&&t<.97){gl=t;bjSnd('tick')}
    if(t<1)requestAnimationFrame(step)};requestAnimationFrame(step)}

/* Gratte-ticket — vraie couche argentée à gratter avec le doigt */
function gtParts(){const T=MG.gt;
  const grid=T?'<div class="gt-t gt3" id="gtT"><div class="gt-h">🎟️ PRONO-TICKET <small>N° '+(1e5+bjRand(9e5))+'</small></div><div class="gt-g">'+T.cells.map((c,i)=>'<div class="gt-c'+(T.rev[i]?' rev':'')+(T.done&&T.w&&c===T.w[0]?' win':'')+'" data-gti="'+i+'"><span>'+c+'</span>'+(T.rev[i]?'':'<canvas class="gt-sc" data-gts="'+i+'"></canvas>')+'</div>').join('')+'</div><div class="gt-foot">3 symboles identiques = gagné · 💎×50 7️⃣×20 ⭐×10 ⚽×5 🍀×2 🪙×1</div></div>'
    :'<div class="gt-t gt3 idle"><div class="gt-h">🎟️ PRONO-TICKET</div><p>3 symboles identiques = gagné<br>💎 ×50 · 7️⃣ ×20 · ⭐ ×10 · ⚽ ×5 · 🍀 ×2 · 🪙 ×1</p></div>';
  if(T&&!T.done)setTimeout(gtInit,0);
  return {stage:grid+gFxHtml('gt'),ctl:T&&!T.done?'<button class="bj-deal" data-gtall="1">✨ Tout gratter</button><p class="bj-note">Gratte la couche argentée avec le doigt (ou la souris)</p>':gBetCtl('gt','🎟️ Acheter un ticket')}}
function gtInit(){document.querySelectorAll('canvas.gt-sc').forEach(cv=>{if(cv.dataset.ok)return;cv.dataset.ok=1;const r=cv.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.max(10,Math.round(r.width*dpr));cv.height=Math.max(10,Math.round(r.height*dpr));const x=cv.getContext('2d'),W=cv.width,H=cv.height;
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#9aa1ad');g.addColorStop(.35,'#e9ecf1');g.addColorStop(.55,'#b9bfc9');g.addColorStop(1,'#eef0f4');x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let k=0;k<W*H/30;k++){x.fillStyle='rgba('+(Math.random()<.5?'255,255,255':'60,66,80')+','+(Math.random()*.18)+')';x.fillRect(Math.random()*W,Math.random()*H,1.5*dpr,1.5*dpr)}
  x.fillStyle='rgba(70,76,90,.55)';x.font='800 '+Math.round(H*.13)+'px Archivo,Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('GRATTEZ',W/2,H/2);
  x.globalCompositeOperation='destination-out';x.lineCap='round';x.lineJoin='round';x.lineWidth=Math.max(14,W*.2);cv._n=0})}
function gtScratch(cv,px,py,from){const x=cv.getContext('2d'),r=cv.getBoundingClientRect(),k=cv.width/r.width,X=(px-r.left)*k,Y=(py-r.top)*k;
  x.beginPath();if(from){x.moveTo(from[0],from[1]);x.lineTo(X,Y)}else{x.arc(X,Y,x.lineWidth/2,0,7);x.fill();x.moveTo(X,Y)}x.stroke();
  if(++cv._n%5===0){if(cv._n%10===0)bjSnd('tick');const d=x.getImageData(0,0,cv.width,cv.height).data;let c=0,t=0;for(let i=3;i<d.length;i+=32){t++;if(d[i]<40)c++}if(c/t>.5)gtRev(+cv.dataset.gts)}
  return [X,Y]}
let gtCur=null;
document.addEventListener('pointerdown',e=>{const cv=e.target.closest&&e.target.closest('canvas.gt-sc');if(!cv)return;e.preventDefault();gtCur={cv,p:gtScratch(cv,e.clientX,e.clientY)}});
document.addEventListener('pointermove',e=>{if(!gtCur)return;const el=document.elementFromPoint(e.clientX,e.clientY),cv=el&&el.closest&&el.closest('canvas.gt-sc');
  if(!cv){gtCur.p=null;return}if(cv!==gtCur.cv)gtCur={cv,p:null};gtCur.p=gtScratch(cv,e.clientX,e.clientY,gtCur.p)},{passive:true});
document.addEventListener('pointerup',()=>{gtCur=null});document.addEventListener('pointercancel',()=>{gtCur=null});

/* Crash du ballon — courbe lumineuse, ciel qui défile, explosion */
let crCvL=null;
function crPaint(r,boomT){const cv=document.getElementById('crCv');if(!cv)return;const box=cv.parentElement,dpr=Math.min(2,window.devicePixelRatio||1),W=box.clientWidth,H=box.clientHeight;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);const P=r?r.P:[],last=P.length?P[P.length-1]:[0,1],T=Math.max(6,last[0]*1.15),M=Math.max(2,last[1]*1.2);
  const alt=Math.min(1,Math.log(last[1])/Math.log(50));const bg=x.createLinearGradient(0,0,0,H);bg.addColorStop(0,'rgb('+Math.round(10+20*(1-alt))+','+Math.round(18+40*(1-alt))+','+Math.round(60+60*(1-alt))+')');bg.addColorStop(1,'rgb('+Math.round(20+40*(1-alt))+','+Math.round(40+60*(1-alt))+','+Math.round(90+40*(1-alt))+')');x.fillStyle=bg;x.fillRect(0,0,W,H);
  // étoiles et nuages qui défilent
  const off=last[0]*26;x.fillStyle='rgba(255,255,255,'+(.25+.6*alt)+')';for(let i=0;i<40;i++){const sx=((i*97.3-off*.4)%W+W)%W,sy=(i*53.7)%(H*.8);x.fillRect(sx,sy,1.4,1.4)}
  for(let i=0;i<5;i++){const cx=((i*W/4.2-off)%(W*1.3)+W*1.3)%(W*1.3)-W*.15,cy=H*(.25+.13*i)+alt*H*.4;x.fillStyle='rgba(255,255,255,'+(.1*(1-alt))+')';x.beginPath();x.ellipse(cx,cy,W*.12,H*.04,0,0,7);x.ellipse(cx+W*.05,cy-H*.025,W*.07,H*.04,0,0,7);x.fill()}
  // grille
  const L=36,B=H-24,X=t=>L+(W-L-12)*(t/T),Y=m=>B-(B-16)*((m-1)/(M-1));
  x.strokeStyle='rgba(255,255,255,.08)';x.lineWidth=1;x.fillStyle='rgba(255,255,255,.45)';x.font='600 10px Inter,sans-serif';x.textAlign='right';x.textBaseline='middle';
  const stp=M>20?10:M>8?2:M>4?1:.5;for(let m=1;m<=M;m+=stp){const y=Y(m);x.beginPath();x.moveTo(L,y);x.lineTo(W-8,y);x.stroke();x.fillText('×'+String(m).replace('.',','),L-5,y)}
  if(P.length>1){x.beginPath();x.moveTo(X(P[0][0]),Y(P[0][1]));for(const p of P)x.lineTo(X(p[0]),Y(p[1]));
    const fg=x.createLinearGradient(0,B,0,0);fg.addColorStop(0,'rgba(52,227,164,0)');fg.addColorStop(1,boomT!=null?'rgba(255,77,97,.35)':'rgba(52,227,164,.35)');x.save();x.lineTo(X(last[0]),B);x.lineTo(X(P[0][0]),B);x.closePath();x.fillStyle=fg;x.fill();x.restore();
    x.beginPath();x.moveTo(X(P[0][0]),Y(P[0][1]));for(const p of P)x.lineTo(X(p[0]),Y(p[1]));x.strokeStyle=boomT!=null?'#ff4d61':'#34e3a4';x.lineWidth=3.5;x.shadowColor=x.strokeStyle;x.shadowBlur=14;x.stroke();x.shadowBlur=0}
  const bx=X(last[0]),by=Y(last[1]);
  if(boomT==null){if(r&&!r.crashed){for(let i=0;i<10;i++){x.fillStyle='rgba(255,'+(140+i*10)+',60,'+(.5-i*.045)+')';x.beginPath();x.arc(bx-i*4,by+i*2.2,6-i*.45,0,7);x.fill()}}
    x.save();x.translate(bx,by);x.rotate(last[0]*4);x.font='26px serif';x.textAlign='center';x.textBaseline='middle';x.fillText('⚽',0,0);x.restore()}
  else{const k=Math.min(1,boomT/700);for(let i=0;i<26;i++){const a=i/26*Math.PI*2,d=k*(30+(i%5)*12);x.fillStyle='rgba(255,'+(120+(i%4)*30)+',60,'+(1-k)+')';x.beginPath();x.arc(bx+Math.cos(a)*d,by+Math.sin(a)*d,4*(1-k)+1,0,7);x.fill()}
    const fl=x.createRadialGradient(bx,by,0,bx,by,50*(1-k*.5));fl.addColorStop(0,'rgba(255,240,200,'+(1-k)+')');fl.addColorStop(1,'rgba(255,120,60,0)');x.fillStyle=fl;x.beginPath();x.arc(bx,by,50,0,7);x.fill()}}
function crParts(){const r=MG.run&&MG.run.g==='cr'?MG.run:null,last=MG.crHist[0];
  const hist='<div class="cr-hist">'+MG.crHist.map(x=>'<span class="'+(x.c>=2?'hi':'')+'">'+mgM(x.c)+'</span>').join('')+'</div>';
  const st='<div class="cr-box cr3" id="crBox"><canvas id="crCv"></canvas><div class="cr-m" id="crM">'+(r?mgM(crNow()):last?(last.ok?mgM(last.m):'💥 '+mgM(last.c)):'×1,00')+'</div>'+
    (!r&&last?'<div class="cr-sub">'+(last.ok?'Encaissé ! Le ballon a éclaté à '+mgM(last.c):'Le ballon a éclaté…')+'</div>':'')+'</div>';
  setTimeout(()=>crPaint(r||crCvL,r||!crCvL||crCvL.ok?null:700),0);
  return {stage:hist+st+gFxHtml('cr'),ctl:r?mgCashBtn(r.bet*crNow()):gBetCtl('cr','🚀 Lancer le ballon')}}
function crStart(){const r0=Math.random(),crash=Math.max(1,Math.floor(.97/(1-r0)*100)/100);
  const r=mgBegin('cr',{crash:Math.min(crash,1000)});if(!r)return;r.t0=performance.now();r.P=[[0,1]];crCvL=null;gRefresh();
  const loop=()=>{if(MG.run!==r){if(!r.crashed){crCvL={P:r.P,ok:1}}return}const m=crNow(),t=(performance.now()-r.t0)/1000;
    if(m>=r.crash){r.crashed=1;r.lost=1;r.P.push([t,r.crash]);crCvL={P:r.P,ok:0};MG.crHist.unshift({m:r.crash,ok:0,c:r.crash});MG.crHist=MG.crHist.slice(0,8);bjSnd('lose');
      const t1=performance.now(),bl=()=>{const d=performance.now()-t1;crPaint(r,d);if(d<700)requestAnimationFrame(bl)};requestAnimationFrame(bl);setTimeout(()=>{if(MG.run===r)mgEnd(0)},750);return}
    const el=$('#crM');if(el)el.textContent=mgM(m);const cb=document.querySelector('.mg-cash');if(cb)cb.textContent='💰 Encaisser · '+nf(Math.floor(r.bet*m))+' 🪙';
    r.P.push([t,m]);if(r.P.length>600)r.P.splice(1,1);crPaint(r);r.raf=requestAnimationFrame(loop)};
  r.raf=requestAnimationFrame(loop)}

/* 6. La Tour */
const TW_N=8,twM=k=>mgF2(.97*Math.pow(1.5,k));
function twParts(){const r=MG.run&&MG.run.g==='tw'?MG.run:null,L=r||MG.twL;
  let rows='';for(let f=TW_N-1;f>=0;f--){const cur=r&&r.k===f,done=L&&f<L.k,show=L&&!r;
    rows+='<div class="tw-r'+(cur?' cur':'')+'"><span>'+mgM(twM(f+1))+'</span>'+[0,1,2].map(c=>{const trap=L&&L.traps[f]===c,pick=L&&L.picks[f]===c;
      return '<button class="tw-c'+(pick&&!trap?' ok':'')+(show&&trap?' trap':'')+(pick&&trap?' boom':'')+'" data-twc="'+c+'"'+(cur?'':' disabled')+'>'+(pick&&!trap?'💎':(show&&trap)||(pick&&trap)?'💀':'')+'</button>'}).join('')+'</div>'}
  return {stage:'<div class="tw-w">'+rows+'</div>'+gFxHtml('tw'),ctl:r?(r.k?mgCashBtn(r.bet*twM(r.k)):'<p class="bj-note">Choisis une case par étage. Une seule est piégée !</p>'):gBetCtl('tw','🗼 Monter la tour')}}
function twPlay(){const traps=Array.from({length:TW_N},()=>bjRand(3));const r=mgBegin('tw',{traps,picks:[],k:0});if(!r)return;r.cash=()=>r.k?r.bet*twM(r.k):null;MG.twL=null;gRefresh()}
function twPick(c){const r=MG.run;if(!r||r.g!=='tw')return;r.picks[r.k]=c;
  if(r.traps[r.k]===c){r.lost=1;MG.twL=r;bjSnd('lose');mgEnd(0);return}
  r.k++;bjSnd('tick');mgSetWin(r.bet*twM(r.k));if(r.k>=TW_N){MG.twL=r;mgEnd(r.bet*twM(r.k));return}gRefresh()}

/* 7. Keno */
const knC=(n,k)=>{if(k<0||k>n)return 0;let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r};
const KN_PAY=(()=>{const T={};for(let n=1;n<=10;n++){const thr=n<=2?n:n===3?2:Math.ceil(n/2),raw=h=>h<thr?0:Math.pow(3.2,h-thr);
  let ev=0;for(let h=0;h<=n;h++)ev+=knC(n,h)*knC(40-n,10-h)/knC(40,10)*raw(h);const s=.95/ev;T[n]=Array.from({length:n+1},(_,h)=>Math.min(5000,mgF2(raw(h)*s)))}return T})();
function knParts(){const sel=MG.knSel,L=MG.knL,n=sel.length;
  const cells=Array.from({length:40},(_,i)=>{const on=sel.includes(i),dr=L&&!gBusy&&L.draw.includes(i);return '<button class="kn-c'+(on?' on':'')+(dr?' dr':'')+(on&&dr?' hit':'')+'" data-knp="'+i+'" id="knC'+i+'"'+(gBusy?' disabled':'')+'>'+(i+1)+'</button>'}).join('');
  const pay=n?'<div class="kn-pay">'+KN_PAY[n].map((m,h)=>m>0?'<span class="'+(L&&!gBusy&&L.hits===h&&L.n===n?'on':'')+'">'+h+' ✓ '+mgM(m)+'</span>':'').join('')+'</div>':'<div class="kn-pay"><span>Choisis 1 à 10 numéros</span></div>';
  return {stage:'<div class="kn-w"><div class="mn-top"><span>'+n+'/10 choisis'+(L&&!gBusy?' · <b>'+L.hits+' bon'+(L.hits>1?'s':'')+'</b>':'')+'</span><div class="mn-n"><button data-knx="r"'+(gBusy?' disabled':'')+'>🎲 Hasard</button><button data-knx="c"'+(gBusy?' disabled':'')+'>Effacer</button></div></div><div class="kn-g">'+cells+'</div>'+pay+'</div>'+gFxHtml('kn'),
    ctl:n?gBetCtl('kn','🎯 Tirer 10 boules'):'<p class="bj-note">Touche des numéros dans la grille.</p>'}}
function knPick(i){if(gBusy)return;const s=MG.knSel,j=s.indexOf(i);if(j>=0)s.splice(j,1);else if(s.length<10)s.push(i);else{toast('10 numéros maximum');return}MG.knL=null;bjSnd('tick');gRefresh()}
function knX(k){if(gBusy)return;if(k==='c')MG.knSel=[];else{const s=[];while(s.length<(MG.knSel.length||5)){const x=bjRand(40);if(!s.includes(x))s.push(x)}MG.knSel=s}MG.knL=null;bjSnd('chip');gRefresh()}
function knPlay(){const sel=MG.knSel.slice(),n=sel.length;if(!n)return;const bet=mgPre();if(!bet)return;const draw=[];while(draw.length<10){const x=bjRand(40);if(!draw.includes(x))draw.push(x)}
  const hits=draw.filter(x=>sel.includes(x)).length;MG.knL=null;mgGo('kn',bet,bet*KN_PAY[n][hits],1900,()=>{MG.knL={draw,hits,n}});
  draw.forEach((x,i)=>setTimeout(()=>{const e=$('#knC'+x);if(e){e.classList.add('dr');if(sel.includes(x))e.classList.add('hit')}bjSnd(sel.includes(x)?'card':'tick')},150+i*160))}

/* 8. Jongles + 12. Lancer franc (jeu de timing) */
const TM={jg:{step:1.5,max:15},lf:{step:1.6,max:12}};
function tmZone(n){const w=Math.max(7,30-n*2);return {w,c:w/2+3+Math.random()*(94-w)}}
function tmInfo(r){return r.frozen?'stable à ×1':'en baisse ↓'}
function tmParts(g){const r=MG.run&&MG.run.g===g?MG.run:null,L=MG.tmL&&MG.tmL.g===g?MG.tmL:null,Z=r?r.z:{w:30,c:50};
  const scene=g==='jg'?'<div class="jg-s"><div class="jg-ball'+(L&&L.ok?' up':'')+(L&&!L.ok?' fall':'')+'" id="tmB">⚽</div><div class="jg-p">🧍</div></div>'
    :'<div class="lf-s"><div class="lf-board"><div class="lf-hoop"></div></div><div class="lf-ball'+(L&&L.ok?' in':'')+(L&&!L.ok?' miss':'')+'" id="tmB">🏀</div></div>';
  const bar='<div class="tm-bar"><i class="z" style="left:'+(Z.c-Z.w/2)+'%;width:'+Z.w+'%"></i><b id="tmK" style="left:'+(r?r.pos:50)+'%"></b></div>';
  const st='<div class="tm-w">'+scene+(r?'<div class="tm-m'+(r.m<1?' low':'')+'" id="tmM">'+mgM(r.m)+'</div><div class="hl-m">'+(g==='jg'?'Jongles':'Paniers')+' : <b>'+r.n+'</b> · <span id="tmI">'+tmInfo(r)+'</span></div>':L&&!L.ok?'<div class="tb-msg ko">'+(L.zero?'TOMBÉ À 0 !':'RATÉ !')+'</div>':'')+bar+'</div>';
  const ctl=r?'<button class="bj-deal tm-tap" data-mgtap="1">'+(g==='jg'?'🦶 Jongler !':'🏀 Tirer !')+'</button>'+(r.n?mgCashBtn(r.bet*r.m):'<p class="bj-note">Touche quand le curseur est dans la zone verte</p>'):gBetCtl(g,g==='jg'?'⚽ Commencer':'🏀 Commencer');
  return {stage:st+gFxHtml(g),ctl}}
function jgParts(){return tmParts('jg')}function lfParts(){return tmParts('lf')}
function tmPlay(g){const r=mgBegin(g,{n:0,pos:0,dir:1,z:tmZone(0),m:1,frozen:true,ws:0});if(!r)return;r.cash=()=>r.n?r.bet*r.m:null;MG.tmL=null;r.lt=performance.now();gRefresh();
  const loop=now=>{if(MG.run!==r)return;const dt=Math.min(.05,(now-r.lt)/1000);r.lt=now;const sp=55+r.n*11;r.pos+=r.dir*sp*dt;if(r.pos>100){r.pos=200-r.pos;r.dir=-1}if(r.pos<0){r.pos=-r.pos;r.dir=1}
    const k=$('#tmK');if(k)k.style.left=r.pos+'%';
    if(!r.frozen){r.m=r.m*Math.exp(-.25*dt)-.12*dt;
      if(r.m<=0){r.m=0;r.lost=1;MG.tmL={g,ok:false,zero:true};bjSnd('lose');mgEnd(0);return}
      const e=$('#tmM');if(e){e.textContent=mgM(r.m);e.classList.toggle('low',r.m<1)}const cb=document.querySelector('.mg-cash');if(cb&&r.n)cb.textContent='💰 Encaisser · '+nf(Math.floor(r.bet*r.m))+' 🪙';
      r.ws+=dt;if(r.ws>.5){r.ws=0;if(state.gpend)state.gpend.win=Math.floor(r.bet*r.m)}}
    requestAnimationFrame(loop)};requestAnimationFrame(loop)}
function jgPlay(){tmPlay('jg')}function lfPlay(){tmPlay('lf')}
function tmTap(){const r=MG.run;if(!r||!TM[r.g])return;const g=r.g,ok=Math.abs(r.pos-r.z.c)<=r.z.w/2;MG.tmL={g,ok};
  if(!ok){r.lost=1;bjSnd('lose');mgEnd(0);return}
  r.n++;r.z=tmZone(r.n);bjSnd('win');
  if(r.m<1){r.m=1;r.frozen=true}else{r.m=mgF2(r.m*TM[g].step);r.frozen=false}
  mgSetWin(r.bet*r.m);if(r.n>=TM[g].max){mgEnd(r.bet*r.m);return}gRefresh()}

/* 9. Bonneteau */
const BN_M=2.9;
function bnPick(c){const r=MG.run;if(!r||r.g!=='bn'||r.ph!=='pick')return;const ok=bjRand(3)===0;r.ball=ok?c:[0,1,2].filter(x=>x!==c)[bjRand(2)];r.pick=c;MG.bnL=r;bjSnd(ok?'win':'lose');mgEnd(ok?r.bet*BN_M:0)}

/* 10. Baccarat */
const BC_B={J:['Joueur',2],B:['Banquier',1.95],E:['Égalité',9]};
const bcV=c=>c.v>=10?0:c.v;const bcPt=h=>h.reduce((s,c)=>s+bcV(c),0)%10;
function bcDeal(){const p=[rCard(),rCard()],b=[rCard(),rCard()];let pp=bcPt(p),bp=bcPt(b);
  if(pp<8&&bp<8){let p3=null;if(pp<=5){p3=rCard();p.push(p3)}
    const v=p3?bcV(p3):null,bp2=bcPt(b);
    const draw=p3==null?bp2<=5:bp2<=2||(bp2===3&&v!==8)||(bp2===4&&v>=2&&v<=7)||(bp2===5&&v>=4&&v<=7)||(bp2===6&&(v===6||v===7));
    if(draw)b.push(rCard())}
  pp=bcPt(p);bp=bcPt(b);return{p,b,pp,bp,res:pp>bp?'J':bp>pp?'B':'E'}}
function bcParts(){const L=gBusy?null:MG.bcL,sel=MG.bcSel;
  const hand=(t,h,pt,w)=>'<div class="bc-h'+(w?' win':'')+'"><div class="bc-t">'+t+(h?' · <b>'+pt+'</b>':'')+'</div><div class="bc-cs">'+(h?h.map((c,i)=>cardHtml(c,'md deal" style="animation-delay:'+(i*.15)+'s')).join(''):'<div class="hl-c md back">?</div><div class="hl-c md back">?</div>')+'</div></div>';
  const st='<div class="bc-w">'+hand('Joueur',L&&L.p,L&&L.pp,L&&L.res==='J')+hand('Banquier',L&&L.b,L&&L.bp,L&&L.res==='B')+(L?'<div class="hl-m">'+(L.res==='E'?'Égalité !':BC_B[L.res][0]+' gagne')+'</div>':'')+
    '<div class="ch-p bc-p">'+Object.keys(BC_B).map(k=>'<button class="'+(sel===k?'on':'')+'" data-bcs="'+k+'"'+(gBusy?' disabled':'')+'><b>'+BC_B[k][0]+'</b><small>'+mgM(BC_B[k][1])+'</small></button>').join('')+'</div></div>';
  return {stage:st+gFxHtml('bc'),ctl:gBetCtl('bc','🃏 Distribuer')}}
function bcPlay(){const bet=mgPre();if(!bet)return;const d=bcDeal(),sel=MG.bcSel;const win=d.res===sel?bet*BC_B[sel][1]:d.res==='E'?bet:0;MG.bcL=d;mgGo('bc',bet,win,900)}

/* 11. Méga-jackpot */
const JP_SYM=['👑','💎','7️⃣','⭐','⚽','🍀'],JP_W=[[40,.002,'💎'],[20,.005,'7️⃣'],[10,.012,'⭐'],[5,.03,'⚽'],[3,.06,'🍀']];
async function jpLoad(){if(MG.jpT&&Date.now()-MG.jpT<20000)return;MG.jpT=Date.now();try{const d=await rpc('jp_etat',{});if(d){MG.jp=d;if(ui.gmOpen&&gGame()==='jp'&&!gBusy)gRefresh()}}catch(e){MG.jp=MG.jp||{err:1}}}
function jpParts(){jpLoad();const J=MG.jp,L=MG.jpL;
  const pot=J&&J.pot!=null?'<div class="jp-pot"><small>MÉGA-JACKPOT</small><b>'+nf(J.pot)+' 🪙</b>'+(J.gagnant?'<span>Dernier gagnant : '+esc(J.gagnant)+'</span>':'<span>Pas encore gagné : à toi de jouer !</span>')+'</div>':'<div class="jp-pot"><small>MÉGA-JACKPOT</small><b>…</b></div>';
  const reels='<div class="jp-r">'+[0,1,2].map(i=>'<div class="jp-c" id="jpR'+i+'">'+(L?L.r[i]:'👑')+'</div>').join('')+'</div>';
  return {stage:'<div class="jp-w'+(gBusy?' run':'')+'">'+pot+reels+(L&&L.jp?'<div class="tb-msg ok">👑 JACKPOT ! 👑</div>':'')+'<p class="jp-i">👑👑👑 = le jackpot · 💎×40 · 7️⃣×20 · ⭐×10 · ⚽×5 · 🍀×3 · 2 pareils ×1,5</p></div>'+gFxHtml('jp'),ctl:gBetCtl('jp','👑 Lancer')}}
function jpOut(){let r=Math.random();for(const x of JP_W){if(r<x[1])return{m:x[0],r:[x[2],x[2],x[2]]};r-=x[1]}
  if(r<.2){const a=JP_SYM[1+bjRand(5)];let b;do{b=JP_SYM[bjRand(6)]}while(b===a);const arr=[a,a,b];for(let i=2;i>0;i--){const j=bjRand(i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}return{m:1.5,r:arr}}
  const s=JP_SYM.slice();for(let i=s.length-1;i>0;i--){const j=bjRand(i+1);[s[i],s[j]]=[s[j],s[i]]}return{m:0,r:s.slice(0,3)}}
async function jpPlay(){const bet=mgPre();if(!bet)return;const o=jpOut();gStart('jp',bet,Math.floor(bet*o.m),null);gBusy=true;MG.jpL=null;bjSnd('chip');gRefresh();
  const spin=setInterval(()=>{[0,1,2].forEach(i=>{const e=$('#jpR'+i);if(e&&!e.dataset.stop)e.textContent=JP_SYM[bjRand(6)]})},70);
  let jp=0;try{const d=await Promise.race([rpc('jp_jouer',{p_token:session.token,p_mise:bet}),new Promise(r=>setTimeout(()=>r(null),3500))]);if(d){MG.jp=d;if(d.gain>0){jp=d.gain;o.r=['👑','👑','👑'];if(state.gpend)state.gpend.win+=jp}}}catch(e){}
  [0,1,2].forEach(i=>setTimeout(()=>{const e=$('#jpR'+i);if(e){e.dataset.stop=1;e.textContent=o.r[i];e.classList.add('stop')}bjSnd('card')},400+i*350));
  setTimeout(()=>{clearInterval(spin);MG.jpL={r:o.r,jp};gBusy=false;gFinish();gRefresh();if(jp)popup('<div class="pop-ic big">👑</div><h3>MÉGA-JACKPOT !</h3><p>Tu remportes <b>'+nf(jp)+' pièces</b> !</p><div class="pop-btns"><button class="pbtn" data-popclose="1">Super !</button></div>')},1600)}

const MG_PLAY={de:dePlay,hl:hlPlay,rf:rfPlay,pf:pfPlay,ch:chPlay,tw:twPlay,kn:knPlay,jg:jgPlay,bn:bnPlay,bc:bcPlay,jp:jpPlay,lf:lfPlay};

function bjResume(){const c=state.bj&&state.bj.cur;if(!c)return;c.d.concat(c.p).forEach(x=>bjSeen.add(x.id));if(c.st==='dealer'&&!bjBusy)bjDealer()}

function dashHtml(){
  const n=session&&state.streak?state.streak.n:0;
  return '<div class="dash">'+
   '<div class="tile t-coin"><div class="ti">🪙</div><b>'+nf(state.coins)+' pièces</b><span>'+(state.coins>=DAILY_CAP?'Pièces du jour en pause (plafond '+nf(DAILY_CAP)+')':nf(Math.min(DAILY,DAILY_CAP-state.coins))+' de plus dans '+untilMidnight())+'</span></div>'+
   '<button class="tile t-bell" data-notifs="1"><div class="ti">🔔</div><b>Notifications</b><span>'+(notifOn()?'Activées ✓':'Résultats, défis, série…')+'</span></button>'+
   '<button class="tile t-fire" data-streak="1"><div class="ti">🔥</div><b>Série : '+n+' jour'+(n>1?'s':'')+'</b><span>'+(session?'Demain : +'+nf(streakBonus(n+1))+' pièces':'Bonus chaque jour')+'</span></button>'+
   '<button class="tile t-gift" data-invite="1"><div class="ti">🎁</div><b>Invite 3 amis</b><span>'+(session&&(ui.filleuls||0)>=INV_GOAL?'Cadre exclusif débloqué ✓':'Cadre exclusif · '+Math.min(ui.filleuls||0,INV_GOAL)+'/'+INV_GOAL)+'</span></button>'+
   '<button class="tile t-league" data-tab="chat" data-social="ligues"><div class="ti">👥</div><b>Ligues entre potes</b><span>Ton classement privé</span></button>'+
   '<button class="tile t-trophy" data-tab="chat" data-social="board"><div class="ti">🏆</div><b>Top de la semaine</b><span>Remis à zéro le lundi</span></button>'+
  '</div>';
}
function defiToday(){return (state.defis||[]).find(d=>d.day===today())}
function defiMatch(){
  const d=defiToday();if(d){const m=findMatch(d.matchId);if(m)return m}
  const list=(FIX[today()]||[]).filter(m=>status(m)==='avenir');
  if(!list.length)return null;
  return list.slice().sort((a,b)=>compRank(a)-compRank(b)||a.ko-b.ko)[0];
}
function defiCard(){
  const m=defiMatch();if(!m)return'';
  const d=defiToday(),k=marketsOf(m)[0],st=status(m),opts=k.opts(m);
  let foot='';
  if(d){const lbl=(getOpt(m,d.mk,d.opt)||{}).label||'';
    foot=d.status==='won'?'<div class="dres ok">✅ Bien joué ! +'+DEFI_GAIN+' 💎 gagnés</div>':d.status==='lost'?'<div class="dres">❌ Raté cette fois. Nouveau défi demain !</div>':d.status==='void'?'<div class="dres">Match annulé.</div>':'<div class="dres">Votre choix : <b>'+esc(d.opt==='N'?'Match nul':lbl)+'</b> · réponse après le match</div>'}
  const btns=opts.map(o=>'<button class="dbtn'+(d&&d.opt===o.id?' on':'')+'" data-defi="'+m.id+'|'+k.key+'|'+o.id+'" '+(d||st!=='avenir'?'disabled':'')+'>'+esc(o.id==='N'?'Nul':o.label)+'</button>').join('');
  return '<div class="defi"><div class="defi-h"><span class="defi-tag">🎯 Défi du jour</span><span>Gratuit · <b>+'+DEFI_GAIN+' 💎</b> si vous avez bon</span></div>'+
    '<div class="defi-q">Qui gagne <b>'+esc(m.home)+' – '+esc(m.away)+'</b> ?</div><div class="defi-s">'+SPORTS[m.sp].ic+' '+esc(m.comp)+' · '+whenHtml(m).replace(/<[^>]+>/g,'')+'</div>'+
    '<div class="defi-o'+(opts.length===3?'':' two')+'">'+btns+'</div>'+foot+'</div>';
}
function pageHero(cls,ic,title,sub){return '<div class="phero '+cls+'" data-ic="'+ic+'"><b>'+title+'</b><span>'+sub+'</span></div>'}
function liveMatches(){
  const t=today();let all=[];
  for(const d of [addDays(t,-1),t,addDays(t,1)])all=all.concat(FIX[d]||[]);
  return all;
}
