/* PronoClub — nouveaux jeux (Golden Goal, Vidéo poker, Sic Bo, Dribble, Coup franc) + améliorations communes
   (gros gains, mises rapides, nouveau menu des jeux, sons). Chargé après app.js. */

/* ---------- sons supplémentaires ---------- */
function snd2(k){if(!bjSndOn())return;try{bjAC=bjAC||new(window.AudioContext||window.webkitAudioContext)();const a=bjAC,t=a.currentTime;if(a.state==='suspended')a.resume();
  const tone=(f,d,st,type,v,f2)=>{const o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t+st);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+st+d);g.gain.setValueAtTime(v||.08,t+st);g.gain.exponentialRampToValueAtTime(.0001,t+st+d);o.connect(g);g.connect(a.destination);o.start(t+st);o.stop(t+st+d+.02)};
  const noise=(d,st,ft,fq,v,q)=>{const n=a.createBufferSource(),buf=a.createBuffer(1,Math.max(1,Math.floor(a.sampleRate*d)),a.sampleRate),ch=buf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;n.buffer=buf;const f=a.createBiquadFilter();f.type=ft;f.frequency.value=fq;if(q)f.Q.value=q;const g=a.createGain();g.gain.setValueAtTime(.0001,t+st);g.gain.exponentialRampToValueAtTime(v,t+st+Math.min(.05,d/4));g.gain.exponentialRampToValueAtTime(.0001,t+st+d);n.connect(f);f.connect(g);g.connect(a.destination);n.start(t+st);n.stop(t+st+d+.02)};
  if(k==='reel'){tone(150,.1,0,'triangle',.13,70);noise(.06,0,'lowpass',900,.1)}
  else if(k==='scat'){[988,1319,1760].forEach((f,i)=>tone(f,.2,i*.06,'sine',.07))}
  else if(k==='antic'){tone(330,.9,0,'sawtooth',.025,660)}
  else if(k==='kick'){tone(170,.13,0,'sine',.26,45);noise(.05,0,'bandpass',1400,.16,1)}
  else if(k==='whistle'){tone(2350,.34,0,'square',.03);tone(2440,.34,0,'square',.018)}
  else if(k==='crowd'){noise(1.5,0,'bandpass',650,.1,.6);noise(1.3,.1,'bandpass',1500,.05,.8)}
  else if(k==='oh'){noise(.9,0,'lowpass',450,.09)}
  else if(k==='dice'){for(let i=0;i<8;i++)noise(.035,i*.055+Math.random()*.03,'highpass',1700,.12)}
  else if(k==='thud'){tone(95,.18,0,'sine',.22,48)}
  else if(k==='post'){tone(1250,.5,0,'sine',.09,1180);tone(1870,.35,0,'sine',.04)}
  else if(k==='big'){[523,659,784,1047,1319,1568,2093].forEach((f,i)=>{tone(f,.38,i*.07,'triangle',.08);tone(f*1.5,.25,i*.07+.03,'sine',.03)})}
  else if(k==='coin'){tone(2100+Math.random()*700,.06,0,'triangle',.035);tone(3200,.05,.03,'sine',.02)}
  else if(k==='swoosh'){noise(.28,0,'bandpass',950,.1,.7)}
  else if(k==='hold'){tone(1320,.05,0,'triangle',.06)}
}catch(e){}}
function jxVib(p){try{if(navigator.vibrate)navigator.vibrate(p)}catch(e){}}
const jxReduce=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){return false}};
const jxDpr=()=>Math.min(2,window.devicePixelRatio||1);
function jxFit(cv,W,H){const d=jxDpr();if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d);cv.style.width=W+'px';cv.style.height=H+'px'}const x=cv.getContext('2d');x.setTransform(d,0,0,d,0,0);return x}

/* ---------- gros gains : écran de célébration avec compteur et pluie de pièces ---------- */
function bigWin(p){
  if(!p||!ui.gmOpen||!(p.win>=p.bet*10))return;
  const x=p.win/p.bet,tier=x>=50?['MÉGA GAIN','m']:x>=25?['ÉNORME GAIN','e']:['GROS GAIN','g'],host=document.getElementById('gmView');if(!host)return;
  let el=document.getElementById('bwOv');if(el)el.remove();
  el=document.createElement('div');el.id='bwOv';el.className='bw bw-'+tier[1];
  el.innerHTML='<canvas></canvas><div class="bw-in"><div class="bw-ray"></div><div class="bw-t">'+tier[0]+'</div><div class="bw-n">0</div><div class="bw-x">×'+String(Math.floor(x*10)/10).replace('.',',')+' ta mise</div><small>Touchez pour continuer</small></div>';
  host.appendChild(el);snd2('big');jxVib([40,40,40,40,220]);
  const n=el.querySelector('.bw-n'),cv=el.querySelector('canvas'),t0=performance.now(),D=jxReduce()?300:2300,P=[];let raf=0,alive=true,lastC=0;
  const close=()=>{if(!alive)return;alive=false;cancelAnimationFrame(raf);el.classList.add('out');setTimeout(()=>el.remove(),380)};
  el.addEventListener('click',close);setTimeout(close,4600);
  const loop=now=>{if(!alive)return;const W=el.clientWidth,H=el.clientHeight,c=jxFit(cv,W,H),u=Math.min(1,(now-t0)/D),e=1-Math.pow(1-u,3);
    n.textContent='+'+nf(Math.floor(p.win*e));if(u<1&&now-lastC>90){lastC=now;snd2('coin')}
    if(!jxReduce()&&P.length<160&&now-t0<3000)for(let i=0;i<3;i++)P.push({x:W/2+(Math.random()-.5)*W*.2,y:H+10,vx:(Math.random()-.5)*W*.012,vy:-(H*.018+Math.random()*H*.014),r:7+Math.random()*7,a:Math.random()*6,va:.1+Math.random()*.25});
    c.clearRect(0,0,W,H);
    for(const q of P){q.vy+=H*.00045;q.x+=q.vx;q.y+=q.vy;q.a+=q.va;const sx=Math.abs(Math.cos(q.a));
      const g=c.createLinearGradient(q.x-q.r,q.y-q.r,q.x+q.r,q.y+q.r);g.addColorStop(0,'#fff3b8');g.addColorStop(.45,'#f2c14e');g.addColorStop(1,'#9a6a0c');
      c.fillStyle=g;c.beginPath();c.ellipse(q.x,q.y,Math.max(1.5,q.r*sx),q.r,0,0,7);c.fill();if(sx>.5){c.strokeStyle='rgba(122,82,18,.6)';c.lineWidth=1.2;c.beginPath();c.ellipse(q.x,q.y,q.r*sx*.68,q.r*.68,0,0,7);c.stroke()}}
    for(let i=P.length-1;i>=0;i--)if(P[i].y>H+40)P.splice(i,1);
    raf=requestAnimationFrame(loop)};
  raf=requestAnimationFrame(loop)}
(()=>{const f0=gFinish;gFinish=function(quiet){const p=f0.apply(this,arguments);try{if(p&&!quiet)setTimeout(()=>bigWin(p),250)}catch(e){}return p}})();

/* ---------- mises rapides (min, moitié, double, max) ---------- */
function gBetCtl(act,label){
  if(!session)return '<div class="gmv-bet"><button class="bj-deal" data-auth="signup">Créer mon compte pour jouer</button></div>';
  const bet=bjBet(),ok=state.coins>=BJ_MIN,dis=gBusy?' disabled':'';
  return '<div class="gmv-bet">'+gtkHtml()+'<div class="bj-chips">'+BJ_CHIPS.map(v=>'<button class="chip c'+v+(v===bet?' sel':'')+'" data-bjchip="'+v+'"'+(state.coins<v||gBusy?' disabled':'')+'><span>'+(v>=1e6?(v/1e6)+'M':v>=1000?(v/1000)+'K':v)+'</span></button>').join('')+'</div>'+
    '<div class="bq"><button data-bq="min"'+dis+'>Min</button><button data-bq="half"'+dis+'>½</button><span>Mise <b>'+nf(bet)+'</b> 🪙</span><button data-bq="dbl"'+dis+'>×2</button><button data-bq="max"'+dis+'>Max</button></div>'+
    (ok?'<button class="bj-deal" data-gplay="'+act+'"'+dis+'>'+(gBusy?'…':label+' · '+nf(bet)+' 🪙')+'</button>':'<p class="bj-note">Pas assez de pièces : revenez demain pour '+nf(DAILY)+' pièces.</p>')+'</div>'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-bq]');if(!b)return;e.stopPropagation();if(gBusy||MG.run)return;
  const s=bjS(),cur=bjBet(),k=b.dataset.bq,max=Math.min(BJ_MAX,Math.floor(state.coins/50)*50);
  s.bet=k==='min'?BJ_MIN:k==='half'?Math.max(BJ_MIN,Math.floor(cur/2/50)*50):k==='dbl'?Math.min(max,cur*2):max;s.bet=bjBet();bjSnd('chip');gRefresh()},true);

/* ---------- nouveau menu des jeux : catégories, vignettes illustrées, favoris ---------- */
const GXM={
  vs:{c:'slot',n:1,a:['#2a0f57','#d4a017'],i:['⚽','🏆','🥇'],t:'Tours gratuits'},sl:{c:'slot',a:['#5a0717','#f2b33d'],i:['🎰','7️⃣','🍒'],t:'×150'},jp:{c:'slot',a:['#3a0a24','#e9c46a'],i:['👑','💎','7️⃣'],t:'Jackpot'},
  bj:{c:'card',a:['#063b26','#1fbf75'],i:['🃏','♠️','♥️'],t:'×2'},bc:{c:'card',a:['#0b3a2a','#c9a24a'],i:['🎴','♦️','♣️'],t:'×9'},hl:{c:'card',a:['#10284a','#5aa2ff'],i:['🃏','⬆️','⬇️'],t:'Série'},vp:{c:'card',n:1,a:['#0d1d4a','#7b6cff'],i:['🂡','♠️','♦️'],t:'×250'},po:{c:'card',a:['#1d1d2b','#8b93a8'],i:['♠️','♥️','🤝'],t:'1 contre 1'},
  rl:{c:'table',a:['#0a4d32','#c8102e'],i:['🎡','🔴','⚫'],t:'×36'},sb:{c:'table',n:1,a:['#5c0b16','#f4c542'],i:['🎲','🎲','🎲'],t:'×68'},rf:{c:'table',a:['#241552','#ffcf3a'],i:['🎡','✨','💰'],t:'×20'},de:{c:'table',a:['#0b4f3a','#7ee0b5'],i:['🎲','📈','✨'],t:'×9,7'},pf:{c:'table',a:['#1d3557','#e9c46a'],i:['🪙','✨','🔁'],t:'×1,94'},
  tb:{c:'foot',a:['#0d5b2e','#9be15d'],i:['🥅','⚽','🧤'],t:'×55'},cf:{c:'foot',n:1,a:['#0b3d1f','#34e3a4'],i:['⚽','🧱','🥅'],t:'×5,3'},dr:{c:'foot',n:1,a:['#123a6b','#34e3a4'],i:['🏃','⚽','🛡️'],t:'×245'},cr:{c:'foot',a:['#0b1430','#ff8a3d'],i:['🚀','⚽','📈'],t:'Sans limite'},
  pl:{c:'inst',a:['#13234a','#ff5a6e'],i:['🔻','⚪','✨'],t:'×150'},mn:{c:'inst',a:['#1b2a44','#34e3a4'],i:['💣','💎','💥'],t:'×1 000+'},tw:{c:'inst',a:['#1b2440','#e9c46a'],i:['🗼','💎','💀'],t:'×24'},bn:{c:'inst',a:['#0a5537','#ff5a6e'],i:['🥤','🟡','👀'],t:'×2,8'},
  ch:{c:'inst',a:['#2a5e24','#f4d0a4'],i:['🏇','🏆','🏁'],t:'×19'},gt:{c:'inst',a:['#f08a24','#ffe27a'],i:['🎟️','✨','💎'],t:'×50'},kn:{c:'inst',a:['#2a1e4a','#ffc43d'],i:['🎯','🔵','🟡'],t:'×1 000'}};
const GX_CAT=[['all','Tous'],['new','Nouveautés'],['fav','Mes jeux'],['slot','Machines à sous'],['card','Cartes'],['table','Table'],['foot','Foot'],['inst','Instantanés']];
function gxTile(x,big){const m=GXM[x.id]||{a:['#1b2440','#34e3a4'],i:[x.ic,'✨','🎮']};
  return '<button class="gx-t'+(big?' big':'')+'" data-game="'+x.id+'"><div class="gx-cv" style="--ga:'+m.a[0]+';--gb:'+m.a[1]+'"><i class="gx-m">'+m.i[0]+'</i><i class="gx-s1">'+m.i[1]+'</i><i class="gx-s2">'+m.i[2]+'</i>'+
    (m.n?'<em class="gx-new">NOUVEAU</em>':'')+(m.t?'<em class="gx-tag">'+m.t+'</em>':'')+'</div><div class="gx-tx"><b>'+x.n+'</b><small>'+x.s+'</small></div></button>'}
function renderGames(){
  if(state.gpend&&!gBusy)gFinish(true);
  if(ui.bjView==='board')return '<div class="gm-wrap"><button class="back" data-bjview="play">← Mini-jeux</button></div>'+renderBjBoard();
  const cat=ui.gcat||'all',st=state.gst||{},fav=GAMES.filter(x=>st[x.id]&&st[x.id].n>0).sort((a,b)=>st[b.id].n-st[a.id].n);
  let L=GAMES;if(cat==='new')L=GAMES.filter(x=>GXM[x.id]&&GXM[x.id].n);else if(cat==='fav')L=fav;else if(cat!=='all')L=GAMES.filter(x=>GXM[x.id]&&GXM[x.id].c===cat);
  const HZ=window.GX_HERO&&GAMES.some(x=>x.id===window.GX_HERO.id)?window.GX_HERO:{id:'vs',cls:'',art:['⚽','🏆','🥇','⚽'],n:'Golden Goal',s:'Machine à sous 5 rouleaux · 10 lignes · tours gratuits ×2 · jusqu\'à ×5 000'};
  const hero='<button class="gx-hero '+(HZ.cls||'')+'" data-game="'+HZ.id+'"><div class="gx-hero-art">'+HZ.art.map(e=>'<i>'+e+'</i>').join('')+'</div><div class="gx-hero-tx"><em>NOUVEAU</em><b>'+HZ.n+'</b><span>'+HZ.s+'</span><u>Jouer maintenant ›</u></div></button>';
  return (window.clubBanner?clubBanner():'')+survBanner(true)+'<div class="gm-wrap gx"><div class="gm-title"><b>🎰 Casino PronoClub</b><span>🪙 '+nf(state.coins)+' pièces</span></div>'+hero+
    '<div class="gx-cats" role="tablist">'+GX_CAT.filter(c=>c[0]!=='fav'||fav.length).map(c=>'<button class="'+(c[0]===cat?'on':'')+'" data-gcat="'+c[0]+'">'+c[1]+(c[0]==='new'?' <i>'+GAMES.filter(x=>GXM[x.id]&&GXM[x.id].n).length+'</i>':'')+'</button>').join('')+'</div>'+
    (cat==='all'&&fav.length?'<div class="gx-h">⭐ Tes jeux préférés</div><div class="gx-row">'+fav.slice(0,6).map(x=>gxTile(x)).join('')+'</div><div class="gx-h">Tous les jeux · '+GAMES.length+'</div>':'')+
    '<div class="gx-grid">'+(L.length?L.map(x=>gxTile(x)).join(''):'<p class="bj-note">Aucun jeu ici pour le moment.</p>')+'</div>'+
    tournoiCard()+'<button class="gm-board" data-bjview="board">🏆 Classement du blackjack</button>'+
    '<p class="bj-rules">Les jeux se jouent avec vos pièces (mise de '+BJ_MIN+' à '+nf(BJ_MAX)+'). Jeux gratuits, sans argent réel. En moyenne, chaque jeu redistribue entre 92 et 99 % des mises.</p></div>'}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-gcat]');if(!b)return;e.stopPropagation();ui.gcat=b.dataset.gcat;bjSnd('chip');renderView()},true);

/* ---------- enregistrement des nouveaux jeux ---------- */
function jxAdd(after,g){const i=GAMES.findIndex(x=>x.id===after);GAMES.splice(i<0?GAMES.length:i+1,0,g)}
/* ===== Golden Goal : logique (partagée avec la simulation) ===== */
const VS_SYM=['T','J','Q','K','A','F','G','B','M','W','S'];
const VS_PAY={T:[0,0,0,10,30,100],J:[0,0,0,12,40,120],Q:[0,0,0,15,50,150],K:[0,0,0,20,60,200],A:[0,0,0,20,75,250],F:[0,0,0,30,120,400],G:[0,0,0,40,150,600],B:[0,0,0,60,250,1000],M:[0,0,0,80,400,2000],W:[0,0,0,100,600,4000]};
const VS_SCAT=[0,0,0,2,10,50],VS_FS=8,VS_FSX=2,VS_FSMAX=40,VS_CAP=5000;
const VS_LINES=[[1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],[0,0,1,2,2],[2,2,1,0,0],[1,0,0,0,1],[1,2,2,2,1],[1,0,1,2,1]];
const VS_CNT=[
 {T:5,J:5,Q:5,K:4,A:4,F:3,G:3,B:2,M:2,W:0,S:1},
 {T:5,J:5,Q:5,K:4,A:4,F:3,G:3,B:2,M:2,W:2,S:1},
 {T:5,J:5,Q:5,K:4,A:4,F:3,G:3,B:2,M:2,W:2,S:1},
 {T:5,J:5,Q:5,K:4,A:4,F:3,G:3,B:2,M:2,W:2,S:1},
 {T:5,J:5,Q:5,K:4,A:4,F:3,G:3,B:2,M:2,W:0,S:1}];
function vsStrips(){let seed=20261220;const rnd=()=>{seed=(seed*1103515245+12345)%2147483648;return seed/2147483648};
  return VS_CNT.map(c=>{let a=[];for(const k in c)for(let i=0;i<c[k];i++)a.push(k);
    for(let tries=0;tries<500;tries++){for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
      const n=a.length;let ok=true;for(let i=0;i<n&&ok;i++){if(a[i]==='S'||a[i]==='W'){for(let d=1;d<=2;d++){const b=a[(i+d)%n];if((a[i]==='S'&&b==='S')||(a[i]==='W'&&b==='W'))ok=false}}}if(ok)break}
    return a})}
const VS_STRIPS=vsStrips();
/* une grille : g[reel][row], row 0 = haut */
function vsGrid(rand){return VS_STRIPS.map(st=>{const n=st.length,p=rand(n);return [st[(p+n-1)%n],st[p],st[(p+1)%n]].concat([p])})}
function vsEval(g,lineBet,mult){const wins=[];let tot=0;
  VS_LINES.forEach((L,li)=>{const c=L.map((row,r)=>g[r][row]);let wl=0;while(wl<5&&c[wl]==='W')wl++;
    let sym=c.find(x=>x!=='W'),n=0,pay=0,best=null;
    if(wl>=3){pay=VS_PAY.W[wl];best={sym:'W',n:wl}}
    if(sym&&sym!=='S'){while(n<5&&(c[n]===sym||c[n]==='W'))n++;const p=VS_PAY[sym][n]||0;if(p>pay){pay=p;best={sym,n}}}
    if(pay>0){const w=pay*lineBet*mult;tot+=w;wins.push({li,sym:best.sym,n:best.n,w})}});
  let sc=0;const scPos=[];g.forEach((col,r)=>{for(let row=0;row<3;row++)if(col[row]==='S'){sc++;scPos.push([r,row])}});
  const scw=(VS_SCAT[Math.min(5,sc)]||0)*lineBet*10*mult;if(scw>0){tot+=scw;wins.push({li:-1,sym:'S',n:sc,w:scw,pos:scPos})}
  return {tot,wins,sc}}
/* un tour complet : tour de base + tours gratuits éventuels */
function vsPlay(bet,rand){const lb=bet/10,base=vsGrid(rand),be=vsEval(base,lb,1),out={base,be,fs:[],total:be.tot};
  if(be.sc>=3){let left=VS_FS,done=0;while(left>0&&done<VS_FSMAX){left--;done++;const g=vsGrid(rand),e=vsEval(g,lb,VS_FSX);out.fs.push({g,e});out.total+=e.tot;if(e.sc>=3)left=Math.min(left+VS_FS,VS_FSMAX-done)}}
  out.total=Math.min(Math.floor(out.total),bet*VS_CAP);return out}
/* ---------- Golden Goal : affichage ---------- */
const VSN=16,VSA=360/VSN,VS_ICON={T:'10',J:'J',Q:'Q',K:'K',A:'A',F:'🚩',G:'🧤',B:'👟',M:'🥇',W:'⚽',S:'🏆'},VS_NAME={T:'10',J:'J',Q:'Q',K:'K',A:'A',F:'Drapeau de corner',G:'Gants',B:'Crampons',M:'Médaille d\'or',W:'Ballon (Wild)',S:'Trophée'};
const VSX={f:null,i:[0,0,0,0,0],a:[0,0,0,0,0],busy:0,win:0,info:'',fs:null,hit:null,lineT:0,lines:[]};
function vsInit(){if(VSX.f)return;VSX.f=VS_STRIPS.map(st=>{const p=bjRand(st.length);return Array.from({length:VSN},(_,k)=>st[(p+k)%st.length])})}
function vsSym(s){return 'TJQKA'.includes(s)?'<b class="vsl vsl-'+s+'">'+VS_ICON[s]+'</b>':'<span class="vsi">'+VS_ICON[s]+'</span>'+(s==='W'?'<em class="vs-tag">WILD</em>':s==='S'?'<em class="vs-tag sc">BONUS</em>':'')}
function vsFaceIdx(r,row){return (VSX.i[r]+(row===0?1:row===1?0:VSN-1))%VSN}
function vsParts(){vsInit();const F=VSX.fs;
  const reels=[0,1,2,3,4].map(r=>'<div class="vs-reel" id="vsR'+r+'"><div class="vs-cyl" id="vsC'+r+'" style="transform:rotateX('+VSX.a[r]+'deg)">'+VSX.f[r].map((s,k)=>'<div class="vs-f vs-'+s+'" data-k="'+k+'" style="transform:rotateX('+(k*VSA)+'deg) translateZ(var(--vsr))">'+vsSym(s)+'</div>').join('')+'</div><i class="vs-shade"></i></div>').join('');
  const stage='<div class="vs-m'+(F?' fs':'')+'"><div class="vs-top"><div class="vs-logo"><b>GOLDEN</b><i>⚽</i><b>GOAL</b></div><div class="vs-sub">'+(F?'🏆 TOURS GRATUITS · <b id="vsFsN">'+F.left+'</b> restants · gains ×2':'10 lignes · 🏆🏆🏆 = 8 tours gratuits ×2 · gain max ×5 000')+'</div></div>'+
    '<div class="vs-win" id="vsWin">'+reels+'<svg class="vs-lines" id="vsLines" viewBox="0 0 500 300" preserveAspectRatio="none"></svg><i class="vs-glass"></i><div class="vs-ban" id="vsBan"></div></div>'+
    '<div class="vs-meter"><div><small>MISE</small><b>'+nf(bjBet())+'</b></div><div class="vs-gain"><small>GAIN</small><b id="vsGain">'+nf(VSX.win)+'</b></div><div><small>LIGNE</small><b>'+nf(bjBet()/10)+'</b></div></div><div class="vs-info" id="vsInfo">'+(VSX.info||'Aligne 3 symboles ou plus depuis la gauche')+'</div></div>'+gFxHtml('vs');
  setTimeout(()=>{vsSize();if(!VSX.busy&&VSX.hit)vsHighlight(VSX.hit,true)},0);
  return {stage,ctl:gBetCtl('vs',VSX.busy?'…':'Lancer')}}
function vsSize(){const st=document.querySelector('.gmv-stage.s-vs'),m=document.querySelector('.vs-m');if(!st||!m)return;const h=Math.floor(Math.max(44,Math.min((st.clientHeight-150)/3,(Math.min(st.clientWidth,520)-30)/5,96)));m.style.setProperty('--vsh',h+'px')}
function vsSetFace(r,k,s){VSX.f[r][k]=s;const el=document.querySelector('#vsC'+r+' [data-k="'+k+'"]');if(el){el.className='vs-f vs-'+s;el.innerHTML=vsSym(s)}}
/* fait tourner les 5 rouleaux jusqu'à la grille g, puis appelle cb */
function vsRoll(g,cb,fast){
  vsClear();const sc=[];g.forEach((c,r)=>sc[r]=c.slice(0,3).includes('S'));let T=0,acc=0;
  for(let r=0;r<5;r++){
    const off=5+bjRand(6),t=(VSX.i[r]+off)%VSN,vis=new Set([(VSX.i[r]+1)%VSN,VSX.i[r],(VSX.i[r]+VSN-1)%VSN]),st=VS_STRIPS[r];
    for(let k=0;k<VSN;k++)if(!vis.has(k))vsSetFace(r,k,st[bjRand(st.length)]);
    vsSetFace(r,(t+1)%VSN,g[r][0]);vsSetFace(r,t,g[r][1]);vsSetFace(r,(t+VSN-1)%VSN,g[r][2]);
    const before=sc.slice(0,r).filter(Boolean).length,antic=before>=2&&r>=2;
    let d=(fast?.5:.95)+r*(fast?.12:.24);if(antic){acc+=1.1;}d+=acc;
    const na=VSX.a[r]-360*((fast?1:2)+r+(antic?2:0))-off*VSA,el=document.getElementById('vsC'+r),rl=document.getElementById('vsR'+r);
    VSX.a[r]=na;VSX.i[r]=t;
    if(el){el.style.transition='none';void el.offsetWidth;el.style.transition='transform '+d+'s cubic-bezier(.22,.08,.18,1.035)';el.style.transform='rotateX('+na+'deg)'}
    if(antic&&rl){setTimeout(()=>{rl.classList.add('antic');snd2('antic')},Math.max(0,(d-1.1)*1000))}
    setTimeout(()=>{if(rl)rl.classList.remove('antic');snd2('reel');if(sc[r])snd2('scat')},d*1000-60);T=Math.max(T,d)}
  for(let k=0;k<Math.floor(T*10);k++)setTimeout(()=>bjSnd('tick'),120+k*95);
  setTimeout(cb,T*1000+80)}
function vsClear(){clearInterval(VSX.lineT);VSX.hit=null;document.querySelectorAll('.vs-f.hit').forEach(e=>e.classList.remove('hit'));const s=document.getElementById('vsLines');if(s)s.innerHTML=''}
const VS_LC=['#ffd166','#34e3a4','#ff5a6e','#6cb6ff','#c77dff','#ff9f43','#2ee6d6','#ff6bcb','#b8f35a','#ffffff'];
function vsHighlight(e,quiet){
  const cells=new Set();e.wins.forEach(w=>{if(w.li<0)w.pos.forEach(p=>cells.add(p[0]+'_'+p[1]));else for(let r=0;r<w.n;r++)cells.add(r+'_'+VS_LINES[w.li][r])});
  cells.forEach(c=>{const[r,row]=c.split('_').map(Number),el=document.querySelector('#vsC'+r+' [data-k="'+vsFaceIdx(r,row)+'"]');if(el)el.classList.add('hit')});
  const svg=document.getElementById('vsLines'),L=e.wins.filter(w=>w.li>=0);if(!svg||!L.length)return;let i=0;
  const draw=()=>{const w=L[i%L.length],pts=VS_LINES[w.li].map((row,r)=>(50+r*100)+','+(50+row*100)).join(' '),c=VS_LC[w.li];
    svg.innerHTML='<polyline points="'+pts+'" fill="none" stroke="'+c+'" stroke-width="7" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>'+VS_LINES[w.li].slice(0,w.n).map((row,r)=>'<rect x="'+(r*100+6)+'" y="'+(row*100+6)+'" width="88" height="88" rx="12" fill="none" stroke="'+c+'" stroke-width="5"/>').join('');
    const inf=document.getElementById('vsInfo');if(inf&&L.length)inf.innerHTML='Ligne '+(w.li+1)+' · '+w.n+'× '+(VS_ICON[w.sym])+' · <b>+'+nf(Math.floor(w.w))+'</b>';i++};
  draw();if(L.length>1)VSX.lineT=setInterval(draw,1100)}
function vsCount(from,to,ms){const el=document.getElementById('vsGain');if(!el)return;const t0=performance.now();const f=n=>{const u=Math.min(1,(n-t0)/ms);el.textContent=nf(Math.floor(from+(to-from)*u));if(u<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
function vsBanner(html,ms){const b=document.getElementById('vsBan');if(!b)return;b.innerHTML=html;b.classList.add('on');setTimeout(()=>b.classList.remove('on'),ms)}
function vsSpin(){
  if(gBusy)return;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return}
  const bet=bjBet();if(state.coins<bet||bet<BJ_MIN){toast('Pas assez de pièces');return}
  vsInit();const out=vsPlay(bet,n=>bjRand(n));
  gStart('vs',bet,out.total,{fs:out.fs.length});gBusy=true;VSX.busy=1;VSX.win=0;VSX.info='Bonne chance !';VSX.fs=null;bjSnd('chip');gRefresh();
  let shown=0;const showWins=(e,next,fs)=>{if(e.tot>0){const to=shown+e.tot;vsCount(shown,to,Math.min(1400,500+e.tot/bet*120));shown=to;VSX.win=Math.min(to,out.total);VSX.hit=e;vsHighlight(e);snd2(e.tot>=bet*5?'big':'scat');jxVib(e.tot>=bet*5?[30,30,90]:25);
      if(!e.wins.some(w=>w.li>=0)){const inf=document.getElementById('vsInfo');if(inf)inf.innerHTML='🏆 '+e.sc+' trophées · <b>+'+nf(Math.floor(e.tot))+'</b>'}}
    else{const inf=document.getElementById('vsInfo');if(inf)inf.textContent=fs?'Pas de gain sur ce tour':'Pas de gain cette fois'}
    setTimeout(next,e.tot>0?(fs?1150:900):(fs?350:200))};
  const end=()=>{VSX.busy=0;VSX.fs=null;VSX.info=out.total>0?'Gain total : '+nf(out.total)+' pièces':'Retente ta chance !';VSX.win=out.total;gBusy=false;gFinish();gRefresh()};
  vsRoll(out.base,()=>showWins(out.be,()=>{
    if(!out.fs.length)return end();
    let left=VS_FS,k=0;VSX.fs={left};const fsN=()=>{const e=document.getElementById('vsFsN');if(e)e.textContent=left};
    const m=document.querySelector('.vs-m');if(m)m.classList.add('fs');const sub=document.querySelector('.vs-sub');if(sub)sub.innerHTML='🏆 TOURS GRATUITS · <b id="vsFsN">'+left+'</b> restants · gains ×2';
    vsBanner('<b>🏆 '+VS_FS+' TOURS GRATUITS</b><span>Tous les gains sont doublés</span>',1800);snd2('big');jxVib([60,40,60]);
    const step=()=>{if(k>=out.fs.length){vsBanner('<b>TOTAL DES TOURS GRATUITS</b><span>+'+nf(out.total-Math.floor(out.be.tot))+' pièces</span>',2200);setTimeout(end,2300);return}
      const s=out.fs[k++];left--;VSX.fs.left=left;fsN();
      vsRoll(s.g,()=>showWins(s.e,()=>{if(s.e.sc>=3){left=Math.min(left+VS_FS,VS_FSMAX-k);VSX.fs.left=left;fsN();vsBanner('<b>+'+VS_FS+' TOURS GRATUITS !</b>',1500);snd2('big');setTimeout(step,1600)}else step()},true),true)};
    setTimeout(step,1900)}))}
jxAdd('rl',{id:'vs',ic:'⚽',n:'Golden Goal',s:'5 rouleaux · tours gratuits ×2 · jusqu\'à ×5 000'});
GM_HELP.vs='<b>Golden Goal</b> : machine à sous 5 rouleaux, 3 rangées, <b>10 lignes</b>. Ta mise est répartie sur les 10 lignes (mise par ligne = mise ÷ 10). Une ligne gagne avec 3, 4 ou 5 symboles identiques <b>en partant du rouleau de gauche</b>.<br>'+
  '<table class="vs-pt"><tr><th></th><th>×3</th><th>×4</th><th>×5</th></tr>'+['W','M','B','G','F','A','K','Q','J','T'].map(s=>'<tr><td>'+(('TJQKA').includes(s)?'<b class="vsl vsl-'+s+'">'+VS_ICON[s]+'</b>':VS_ICON[s])+'</td><td>'+VS_PAY[s][3]+'</td><td>'+VS_PAY[s][4]+'</td><td>'+VS_PAY[s][5]+'</td></tr>').join('')+'</table>'+
  '<small>Gains en × la mise par ligne.</small><br>⚽ <b>Wild</b> (rouleaux 2, 3 et 4) remplace tous les symboles sauf le trophée.<br>🏆 <b>Trophée</b> : 3, 4 ou 5 n\'importe où = ×2, ×10 ou ×50 ta mise <b>et 8 tours gratuits</b> où tous les gains sont doublés (3 trophées pendant les tours gratuits = +8 tours). Gain maximum : ×5 000 la mise. Redistribution moyenne : environ 96 %.';
MG_PLAY.vs=vsSpin;

/* ---------- Vidéo poker (Jacks or Better 8/5) ---------- */
const VP_PAY=[['Quinte flush royale',250],['Quinte flush',50],['Carré',25],['Full',8],['Couleur',5],['Suite',4],['Brelan',3],['Deux paires',2],['Paire de valets ou mieux',1]];
const VPX={hand:null,hold:[0,0,0,0,0],deck:null,ph:'idle',res:-1,fresh:[],win:0};
const vpLbl=v=>CARD_V[v-1];
function vpRank(h){const vs=h.map(c=>c.v),cnt={};vs.forEach(v=>cnt[v]=(cnt[v]||0)+1);const c=Object.values(cnt).sort((a,b)=>b-a),fl=h.every(x=>x.s===h[0].s);
  const u=[...new Set(vs)].sort((a,b)=>a-b),hiA=u.length===5&&u.join()==='1,10,11,12,13',st=u.length===5&&(u[4]-u[0]===4||hiA);
  if(fl&&st)return hiA?0:1;if(c[0]===4)return 2;if(c[0]===3&&c[1]===2)return 3;if(fl)return 4;if(st)return 5;if(c[0]===3)return 6;if(c[0]===2&&c[1]===2)return 7;
  if(c[0]===2){const p=+Object.keys(cnt).find(k=>cnt[k]===2);if(p===1||p>=11)return 8}return -1}
/* cartes qui font la main gagnante (pour les mettre en valeur) */
function vpWinCards(h,k){if(k<0)return [];if(k<=1||(k>=3&&k<=5))return [0,1,2,3,4];const cnt={};h.forEach(c=>cnt[c.v]=(cnt[c.v]||0)+1);
  return h.map((c,i)=>cnt[c.v]>=2?i:-1).filter(i=>i>=0)}
/* conseil simplifié */
function vpAdvice(h){const k=vpRank(h),idx=[0,1,2,3,4];if(k>=0&&k<=5)return idx;const cnt={};h.forEach(c=>cnt[c.v]=(cnt[c.v]||0)+1);
  const hi=v=>v===1||v>=11,bySuit=[0,1,2,3].map(s=>idx.filter(i=>h[i].s===s));
  const roy=bySuit.map(L=>L.filter(i=>[1,10,11,12,13].includes(h[i].v))).find(L=>L.length===4);if(roy)return roy;
  if(k===6||k===7||k===8)return idx.filter(i=>cnt[h[i].v]>=2);
  const f4=bySuit.find(L=>L.length===4);if(f4)return f4;
  const pr=idx.filter(i=>cnt[h[i].v]===2);if(pr.length)return pr;
  const u=[...new Set(h.map(c=>c.v))].sort((a,b)=>a-b);for(let lo=1;lo<=10;lo++){const need=[0,1,2,3,4].map(d=>lo+d===14?1:lo+d);const have=need.filter(v=>u.includes(v));if(have.length===4&&lo>1&&lo<10){const L=[];have.forEach(v=>L.push(idx.find(i=>h[i].v===v)));return L}}
  const hs=idx.filter(i=>hi(h[i].v));if(hs.length>=2){for(const L of bySuit){const x=L.filter(i=>hi(h[i].v));if(x.length>=2)return x.slice(0,2)}return hs.slice(0,2)}
  return hs.slice(0,1)}
function vpCard(c,i,held,fr,win){const red=c.s===1||c.s===2,s=CARD_S[c.s];
  return '<button class="vp-c'+(held?' held':'')+(win?' win':'')+'" data-vph="'+i+'"'+(VPX.ph==='deal'?'':' tabindex="-1"')+'><div class="vp-in'+(fr?' flip':'')+'" style="--d:'+(fr?(fr-1)*.09:0)+'s"><div class="vp-fr hl-c pc '+(red?'red':'')+'">'+pcFace(vpLbl(c.v),s)+'</div><div class="vp-bk"><span>PC</span></div></div><em>TENUE</em></button>'}
function vpParts(){const r=MG.run&&MG.run.g==='vp'?MG.run:null,h=VPX.hand,k=VPX.ph==='done'?VPX.res:h&&VPX.ph==='deal'?vpRank(h):-1;
  const pt='<div class="vp-pt">'+VP_PAY.map((p,i)=>'<div class="'+(i===k?'on':'')+'"><span>'+p[0]+'</span><b>×'+p[1]+'</b></div>').join('')+'</div>';
  const wc=VPX.ph==='done'?vpWinCards(h,VPX.res):[];
  const cards='<div class="vp-cards">'+(h?h.map((c,i)=>vpCard(c,i,VPX.hold[i],VPX.fresh.includes(i)?VPX.fresh.indexOf(i)+1:0,wc.includes(i))).join(''):[0,1,2,3,4].map(i=>'<div class="vp-c ghost"><div class="vp-in"><div class="vp-bk"><span>PC</span></div></div></div>').join(''))+'</div>';
  const msg=VPX.ph==='deal'?'<div class="vp-msg">Touche les cartes à <b>garder</b>, puis tire</div>':VPX.ph==='done'?'<div class="vp-msg '+(VPX.res>=0?'ok':'')+'">'+(VPX.res>=0?VP_PAY[VPX.res][0]+' · <b>+'+nf(VPX.win)+'</b>':'Pas de main gagnante')+'</div>':'<div class="vp-msg">Paire de valets ou mieux pour gagner</div>';
  VPX.fresh=[];
  const ctl=r?'<div class="vp-act"><button class="bj-deal ghost2" data-vpadv="1">💡 Conseil</button><button class="bj-deal" data-vpdraw="1">🂠 Tirer</button></div>':gBetCtl('vp','Distribuer');
  const bet=r?r.bet:bjBet(),gain=VPX.ph==='done'?VPX.win:(r&&k>=0?bet*VP_PAY[k][1]:0);
  const meter='<div class="vp-meter"><div><small>Mise</small><b>'+nf(bet)+'</b></div><div class="'+(gain?'on':'')+'"><small>'+(VPX.ph==='deal'?'Main actuelle':'Gain')+'</small><b>'+nf(gain)+'</b></div></div>';
  return {stage:'<div class="vp-w"><div class="vp-ttl"><b>JACKS OR BETTER</b><span>Vidéo poker</span></div>'+pt+cards+msg+meter+'</div>'+gFxHtml('vp'),ctl}}
function vpPlay(){const r=mgBegin('vp',{});if(!r)return;
  const d=[];for(let s=0;s<4;s++)for(let v=1;v<=13;v++)d.push({v,s});for(let i=d.length-1;i>0;i--){const j=bjRand(i+1);[d[i],d[j]]=[d[j],d[i]]}
  VPX.deck=d;VPX.hand=d.splice(0,5);VPX.hold=[0,0,0,0,0];VPX.ph='deal';VPX.res=-1;VPX.win=0;VPX.fresh=[0,1,2,3,4];
  r.cash=()=>{const k=vpRank(VPX.hand);return k>=0?r.bet*VP_PAY[k][1]:0};
  [0,1,2,3,4].forEach(i=>setTimeout(()=>bjSnd('card'),i*90));gRefresh()}
function vpDraw(){const r=MG.run;if(!r||r.g!=='vp'||VPX.ph!=='deal')return;VPX.fresh=[];
  VPX.hand=VPX.hand.map((c,i)=>{if(VPX.hold[i])return c;VPX.fresh.push(i);return VPX.deck.shift()});
  VPX.ph='done';VPX.res=vpRank(VPX.hand);VPX.win=VPX.res>=0?r.bet*VP_PAY[VPX.res][1]:0;
  VPX.fresh.forEach((i,n)=>setTimeout(()=>bjSnd('card'),n*90));r.busy=1;gRefresh();
  setTimeout(()=>{if(MG.run===r)mgEnd(VPX.win)},700+VPX.fresh.length*90)}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-vph],[data-vpdraw],[data-vpadv]');if(!t)return;e.stopPropagation();
  if(t.dataset.vpdraw){vpDraw();return}
  if(VPX.ph!=='deal'||!MG.run||MG.run.g!=='vp')return;
  if(t.dataset.vpadv){const a=vpAdvice(VPX.hand);VPX.hold=[0,1,2,3,4].map(i=>a.includes(i)?1:0);snd2('hold');gRefresh();return}
  const i=+t.dataset.vph;VPX.hold[i]=VPX.hold[i]?0:1;snd2('hold');t.classList.toggle('held',!!VPX.hold[i])},true);
jxAdd('bc',{id:'vp',ic:'🂡',n:'Vidéo poker',s:'Jacks or Better · jusqu\'à ×250'});
GM_HELP.vp='<b>Vidéo poker (Jacks or Better)</b> : tu reçois 5 cartes. Touche celles que tu veux <b>garder</b>, puis « Tirer » : les autres sont remplacées. Ta main finale est payée :<br>'+VP_PAY.map(p=>p[0]+' : <b>×'+p[1]+'</b>').join('<br>')+'<br>Le bouton 💡 <b>Conseil</b> te propose les cartes à garder. Redistribution moyenne avec une bonne stratégie : environ 96 %.';
MG_PLAY.vp=vpPlay;

/* ---------- Sic Bo : 3 dés sous une cloche ---------- */
const SB_TOT={4:68,5:34,6:20,7:13.5,8:9.5,9:8,10:7.5,11:7.5,12:8,13:9.5,14:13.5,15:20,16:34,17:68};
const SBX={sel:'small',d:[2,4,5],last:null,hist:[],roll:0};
function sbPay(sel,d){const s=d[0]+d[1]+d[2],tr=d[0]===d[1]&&d[1]===d[2];
  if(sel==='small')return !tr&&s<=10?2:0;if(sel==='big')return !tr&&s>=11?2:0;if(sel==='even')return !tr&&s%2===0?2:0;if(sel==='odd')return !tr&&s%2===1?2:0;
  if(sel==='any3')return tr?34:0;if(sel[0]==='n'){const n=+sel.slice(1),c=d.filter(x=>x===n).length;return [0,2,3,12][c]}
  if(sel[0]==='t'){const t=+sel.slice(1);return s===t?SB_TOT[t]:0}return 0}
function sbLabel(sel){return {small:'Petit (4 à 10)',big:'Grand (11 à 17)',even:'Pair',odd:'Impair',any3:'Triple'}[sel]||(sel[0]==='n'?'Le '+sel.slice(1)+' sort':'Total '+sel.slice(1))}
const SB_PIPS={1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
const sbFace=(v,cls)=>'<div class="sbf '+(cls||'')+(v===1||v===4?' red':'')+'">'+[0,1,2,3,4,5,6,7,8].map(p=>'<i'+(SB_PIPS[v].includes(p)?' class="p"':'')+'></i>').join('')+'</div>';
const SB_ROT={1:[0,0],6:[0,180],2:[0,-90],5:[0,90],3:[-90,0],4:[90,0]};
function sbDie(i,v,z){const r=SB_ROT[v];return '<div class="sbd" id="sbD'+i+'" style="transform:rotateZ('+z+'deg) rotateX('+r[0]+'deg) rotateY('+r[1]+'deg)">'+
  sbFace(1,'f1')+sbFace(6,'f6')+sbFace(2,'f2')+sbFace(5,'f5')+sbFace(3,'f3')+sbFace(4,'f4')+'</div>'}
function sbParts(){const d=SBX.d,L=SBX.last,sel=SBX.sel,dis=gBusy?' disabled':'',win=L&&!SBX.roll?(k=>sbPay(k,L)>0):null;
  const cell=(k,html,cls,st)=>'<button class="sb-c '+(cls||'')+(sel===k?' on':'')+(win&&win(k)?' hit':'')+'" data-sbsel="'+k+'"'+(st?' style="'+st+'"':'')+dis+'>'+html+'</button>';
  const sum=d[0]+d[1]+d[2],tr=d[0]===d[1]&&d[1]===d[2];
  const st='<div class="sb-w"><div class="sb-hist">'+SBX.hist.slice(0,10).map((h,i)=>'<span class="'+(i?'':'new')+'">'+h.reduce((a,b)=>a+b,0)+'</span>').join('')+'</div>'+
    '<div class="sb-bowl'+(SBX.roll?' roll':'')+'"><div class="sb-plate"></div><div class="sb-dice">'+[0,1,2].map(i=>sbDie(i,d[i],[-14,9,-4][i])).join('')+'</div><div class="sb-dome" id="sbDome"></div></div>'+
    (L&&!SBX.roll?'<div class="sb-res"><b>'+sum+'</b><span>'+(tr?'TRIPLE':sum<=10?'PETIT':'GRAND')+' · '+(sum%2?'IMPAIR':'PAIR')+'</span></div>':'<div class="sb-res idle"><span>Choisis ton pari sur la table</span></div>')+'</div>'+gFxHtml('sb');
  let tb='<div class="sb-t">'+cell('even','PAIR<small>×2</small>','o')+cell('small','PETIT<small>4 à 10 · ×2</small>','big2')+cell('any3','TRIPLE<small>×34</small>','tri')+cell('big','GRAND<small>11 à 17 · ×2</small>','big2')+cell('odd','IMPAIR<small>×2</small>','o')+'</div><div class="sb-tot">';
  for(let t=4;t<=17;t++)tb+=cell('t'+t,'<b>'+t+'</b><small>×'+String(SB_TOT[t]).replace('.',',')+'</small>','tt');
  tb+='</div><div class="sb-num">'+[1,2,3,4,5,6].map(n=>cell('n'+n,sbFace(n,'mini')+'<small>×2 ×3 ×12</small>','nn')).join('')+'</div>';
  const ctl='<div class="sb-table">'+tb+'</div><div class="gmv-sel">Ton pari : <b>'+sbLabel(sel)+'</b>'+(sel[0]==='n'?' · ×2 (1 dé), ×3 (2 dés), ×12 (3 dés)':' · gain <b>×'+String(sbPay(sel,sel==='any3'?[1,1,1]:sel[0]==='t'?[1,1,+sel.slice(1)-2]:sel==='small'||sel==='even'?[1,2,3]:[4,5,6])||0).replace('.',',')+'</b>')+'</div>'+gBetCtl('sb','🎲 Lancer les dés');
  return {stage:st,ctl}}
function sbPlay(){const bet=mgPre();if(!bet)return;const d=[bjRand(6)+1,bjRand(6)+1,bjRand(6)+1],m=sbPay(SBX.sel,d);
  SBX.d=d;SBX.roll=1;SBX.last=null;
  mgGo('sb',bet,bet*m,2700,()=>{SBX.roll=0;SBX.last=d;SBX.hist.unshift(d);SBX.hist=SBX.hist.slice(0,12)});
  snd2('dice');setTimeout(()=>snd2('dice'),600);
  requestAnimationFrame(()=>{[0,1,2].forEach(i=>{const el=document.getElementById('sbD'+i);if(!el||!el.animate)return;const r=SB_ROT[d[i]],z=[-14,9,-4][i];
    const f=(x,y,zz,tx,ty)=>({transform:'translate3d('+tx+'px,'+ty+'px,0) rotateZ('+zz+'deg) rotateX('+x+'deg) rotateY('+y+'deg)'});
    el.animate([f(r[0]-1080-90*i,r[1]+720+60*i,z+200,(i-1)*-18,-30),f(r[0]-700,r[1]+520,z+120,(i-1)*14,-6),f(r[0]-360,r[1]+260,z+60,(i-1)*-10,-22),f(r[0]-90,r[1]+60,z+10,(i-1)*4,0),f(r[0]+12,r[1]-8,z-3,0,-4),f(r[0],r[1],z,0,0)],{duration:1900,easing:'cubic-bezier(.2,.55,.25,1)'})});
    setTimeout(()=>snd2('thud'),1650)})}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-sbsel]');if(!t)return;e.stopPropagation();if(gBusy)return;SBX.sel=t.dataset.sbsel;bjSnd('chip');gRefresh()},true);
jxAdd('rl',{id:'sb',ic:'🎲',n:'Sic Bo',s:'3 dés · petit, grand, total · jusqu\'à ×68'});
GM_HELP.sb='<b>Sic Bo</b> : 3 dés sont lancés sous la cloche. Choisis ton pari sur la table :<br><b>Petit</b> (total 4 à 10) ou <b>Grand</b> (11 à 17) : ×2 · <b>Pair</b> / <b>Impair</b> : ×2 (un triple fait perdre ces 4 paris)<br><b>Triple</b> (3 dés identiques) : ×34<br><b>Un chiffre</b> : ×2 s\'il sort sur 1 dé, ×3 sur 2 dés, ×12 sur les 3<br><b>Total exact</b> : de ×7,5 (10 ou 11) à ×68 (4 ou 17).<br>Redistribution moyenne : 92 à 97 % selon le pari.';
MG_PLAY.sb=sbPlay;

/* ---------- Footballeurs dessinés (vue de côté) : utilisés par Dribble ---------- */
function jxGuy(c,x,y,s,o){
  const dir=o.dir||1,ph=o.ph,pose=o.pose||'stand';c.save();
  c.fillStyle='rgba(0,0,0,.32)';c.beginPath();c.ellipse(x,y+1,(pose==='down'||pose==='slide'?30:15)*s,3.6*s,0,0,7);c.fill();
  c.translate(x,y);c.scale(dir*s,s);if(o.rot)c.rotate(o.rot);if(o.dy)c.translate(0,o.dy);
  const run=pose==='run'&&ph!=null,sw=run?Math.sin(ph):0,lean=run?.16:pose==='reach'?.35:0;
  const leg=(a,kn,back)=>{const hx=0,hy=-30,kx=hx+Math.sin(a)*15,ky=hy+Math.cos(a)*15,b=a-kn,fx=kx+Math.sin(b)*15,fy=ky+Math.cos(b)*15;
    c.lineCap='round';c.strokeStyle=back?o.sock2||'#c9ccd3':o.sock||'#ffffff';c.lineWidth=5.2;c.beginPath();c.moveTo(kx,ky);c.lineTo(fx,fy);c.stroke();
    c.strokeStyle=back?o.skin2||'#b9835a':o.skin||'#d9a074';c.lineWidth=6.2;c.beginPath();c.moveTo(hx,hy);c.lineTo(kx,ky);c.stroke();
    c.save();c.translate(fx,fy);c.rotate(b*.5);c.fillStyle=o.boot||'#111';c.beginPath();c.roundRect?c.roundRect(-2.5,-2.4,9.5,4.6,2.2):c.rect(-2.5,-2.4,9.5,4.6);c.fill();c.fillStyle=o.bootc||'#34e3a4';c.fillRect(1,1.2,5,1.2);c.restore()};
  let A1,K1,A2,K2;
  if(run){A1=sw*.75;K1=Math.max(0,Math.sin(ph+1.3))*1.15;A2=-sw*.75;K2=Math.max(0,Math.sin(ph+1.3+Math.PI))*1.15}
  else if(pose==='slide'){A1=1.45;K1=.1;A2=.9;K2=.9}
  else if(pose==='down'){A1=.25;K1=.2;A2=-.1;K2=.4}
  else if(pose==='kick'){A1=1.15;K1=-.2;A2=-.15;K2=.35}
  else if(pose==='reach'){A1=.55;K1=.25;A2=-.35;K2=.15}
  else{const b=o.bob||0;A1=.07+b;K1=.08;A2=-.07;K2=.08}
  leg(A2,K2,true);
  c.save();c.translate(0,-30);c.rotate(lean);c.translate(0,30);
  // bras arrière
  const arm=(a,back)=>{c.lineCap='round';c.strokeStyle=back?o.skin2||'#b9835a':o.skin||'#d9a074';c.lineWidth=4.4;const sx=0,sy=-51,ex=sx+Math.sin(a)*11,ey=sy+Math.cos(a)*11,hx=ex+Math.sin(a-.6)*9,hy=ey+Math.cos(a-.6)*9;
    c.beginPath();c.moveTo(sx,sy);c.lineTo(ex,ey);c.lineTo(hx,hy);c.stroke();c.strokeStyle=back?o.shirt2||o.shirt:o.shirt;c.lineWidth=5.6;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+Math.sin(a)*6,sy+Math.cos(a)*6);c.stroke()};
  const aS=run?-sw*.9:pose==='slide'?-1.9:pose==='reach'?1.3:pose==='kick'?-1.1:pose==='celebrate'?-2.7:.12;
  arm(-aS*.9+(pose==='celebrate'?-2.6:0),true);
  // short
  c.fillStyle=o.shorts||'#0b1430';c.beginPath();c.roundRect?c.roundRect(-7.5,-37,15,12,3):c.rect(-7.5,-37,15,12);c.fill();
  // maillot
  const g=c.createLinearGradient(-8,0,8,0);g.addColorStop(0,o.shirtD||o.shirt);g.addColorStop(.5,o.shirt);g.addColorStop(1,o.shirtD||o.shirt);
  c.fillStyle=g;c.beginPath();c.roundRect?c.roundRect(-8.5,-57,17,23,5):c.rect(-8.5,-57,17,23);c.fill();
  c.fillStyle=o.shirt2||'rgba(0,0,0,.2)';c.fillRect(-2,-57,4,23);
  if(o.num){c.fillStyle=o.numc||'#fff';c.font='800 9px Inter,sans-serif';c.textAlign='center';c.fillText(o.num,0,-41)}
  // tête
  c.fillStyle=o.skin||'#d9a074';c.fillRect(-2,-61,4,5);c.beginPath();c.arc(1.5,-65,6.6,0,7);c.fill();
  c.fillStyle=o.hair||'#2b1a10';c.beginPath();c.arc(1,-66.5,6.8,Math.PI*.95,Math.PI*2.05);c.fill();c.fillRect(-5.8,-67,3.2,5.5);
  c.fillStyle='#1a1a1a';c.beginPath();c.arc(5.4,-65,.95,0,7);c.fill();
  arm(aS,false);
  c.restore();
  leg(A1,K1,false);
  c.restore()}
function jxBall(c,x,y,r,a){c.save();c.translate(x,y);c.fillStyle='rgba(0,0,0,.28)';c.beginPath();c.ellipse(r*.2,r*.95,r*1.05,r*.32,0,0,7);c.fill();
  const g=c.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r*1.05);g.addColorStop(0,'#ffffff');g.addColorStop(.7,'#e9edf2');g.addColorStop(1,'#9aa3b2');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,7);c.fill();
  c.rotate(a);c.fillStyle='#16181d';const pent=(px,py,pr)=>{c.beginPath();for(let i=0;i<5;i++){const t=i/5*Math.PI*2-Math.PI/2;c.lineTo(px+Math.cos(t)*pr,py+Math.sin(t)*pr)}c.closePath();c.fill()};
  pent(0,0,r*.36);[0,1,2,3,4].forEach(i=>{const t=i/5*Math.PI*2-Math.PI/2;c.save();c.beginPath();c.arc(0,0,r,0,7);c.clip();pent(Math.cos(t)*r*.92,Math.sin(t)*r*.92,r*.3);c.restore()});c.restore()}

/* ---------- Dribble : passe les défenseurs un par un, encaisse quand tu veux ---------- */
const DR_LV=[['Facile',.92,15],['Moyen',.8,12],['Difficile',.68,10],['Extrême',.5,8]];
const drMult=(lv,k)=>k<=0?1:Math.floor(.96/Math.pow(DR_LV[lv][1],k)*100)/100;
const DRX={lv:1,raf:0,anim:null,k:0,turned:{},crowd:null,cw:0,done:null,pop:null,fx:[]};
const DR_P={shirt:'#34e3a4',shirtD:'#1a9c70',shirt2:'#0b1430',shorts:'#ffffff',sock:'#0b1430',sock2:'#0a1022',hair:'#1b120b',skin:'#c98b5e',skin2:'#a9714a',boot:'#111',bootc:'#ffd166',num:'10',numc:'#0b1430'};
const DR_D={shirt:'#d81f36',shirtD:'#9a0f22',shirt2:'#ffffff',shorts:'#111522',sock:'#d81f36',sock2:'#9a0f22',hair:'#3a2a1c',skin:'#e0b08a',skin2:'#c08f6b',boot:'#fff',bootc:'#d81f36'};
function drStand(g,k){return g.x0+k*g.gap}
function drDef(g,j){return g.x0+j*g.gap-g.gap*.48}
function jxStands(w,h){w=Math.max(40,Math.round(w));h=Math.max(12,Math.round(h));const c=document.createElement('canvas'),d=jxDpr();c.width=w*d;c.height=h*d;const x=c.getContext('2d');x.scale(d,d);
  const bg=x.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#03050d');bg.addColorStop(1,'#18203d');x.fillStyle=bg;x.fillRect(0,0,w,h);
  const cols=['#e63946','#f1faee','#a8dadc','#ffd166','#34e3a4','#457b9d','#ff9f1c','#cdb4db','#ffffff','#2a9d8f','#e76f51','#8ecae6'];
  const tier=(y0,y1,s0,s1,al)=>{let y=y0+s0*1.2;while(y<y1-s0*.6){const f=(y-y0)/Math.max(1,y1-y0),sz=s0+(s1-s0)*f,st=sz*2.25;
      x.fillStyle='rgba(0,0,0,.28)';x.fillRect(0,y+sz*1.15,w,Math.max(1,sz*.55));
      for(let i=-1;i<w/st+1;i++){const px=i*st+Math.random()*sz*.9,py=y+Math.random()*sz*.5,col=cols[(Math.random()*cols.length)|0];x.globalAlpha=al*(.55+.45*Math.random());
        x.fillStyle=col;x.beginPath();x.arc(px,py,sz*.5,0,7);x.fill();x.fillRect(px-sz*.62,py+sz*.35,sz*1.24,sz*.85);
        if(Math.random()<.05){x.fillRect(px-sz*.75,py-sz*1.5,sz*.3,sz*1.3)}}
      x.globalAlpha=1;y+=st*.92}};
  if(h<110){tier(0,h,1.5,2.6,1)}
  else{const roof=Math.min(30,h*.1),mz=h*.44,mh=Math.max(8,Math.min(16,h*.045));
    x.fillStyle='#02030a';x.fillRect(0,0,w,roof);x.fillStyle='rgba(255,255,255,.06)';x.fillRect(0,roof-2,w,2);
    tier(roof,mz,1.1,1.9,.78);
    const lg=x.createLinearGradient(0,mz,0,mz+mh);lg.addColorStop(0,'#070a16');lg.addColorStop(1,'#0d1226');x.fillStyle=lg;x.fillRect(0,mz,w,mh);
    x.fillStyle='rgba(52,227,164,.85)';x.fillRect(0,mz+mh*.42,w,Math.max(1,mh*.16));x.fillStyle='rgba(52,227,164,.18)';x.fillRect(0,mz+mh*.2,w,mh*.6);
    tier(mz+mh,h,1.9,3.3,1);
    for(let i=0;i<4;i++){const lx=w*(.12+i*.26),ly=roof*.5,g=x.createRadialGradient(lx,ly,1,lx,ly,Math.min(90,h*.35));g.addColorStop(0,'rgba(255,255,240,.55)');g.addColorStop(.25,'rgba(255,255,230,.14)');g.addColorStop(1,'rgba(255,255,230,0)');
      x.fillStyle=g;x.fillRect(lx-100,0,200,Math.min(100,h*.4));x.fillStyle='#fffdf0';for(let k=-2;k<=2;k++){x.fillRect(lx+k*5-1.8,ly-2.2,3.6,4.4)}}}
  return {c,w,h}}
function drGeo(W,H,N){const u=Math.min(H*.75,W*.85,440)/250,G=H-34*u-Math.max(0,(H-250*u)*.5),x0=70*u,gap=150*u;return {W,H,u,G,x0,gap,N,gx:x0+N*gap+120*u}}
function drFrame(now){DRX.raf=0;const cv=document.getElementById('drCv');if(!cv||!ui.gmOpen)return;
  const box=cv.parentElement,W=Math.max(260,box.clientWidth),H=Math.max(200,box.clientHeight),c=jxFit(cv,W,H);
  const r=MG.run&&MG.run.g==='dr'?MG.run:null,lv=r?r.lv:DRX.lv,N=DR_LV[lv][2],g=drGeo(W,H,N),u=g.u;
  const by=g.G-115*u,bh=20*u,byr=Math.round(by);if(!DRX.crowd||DRX.cw!==W||DRX.chh!==byr){DRX.crowd=jxStands(W*1.2,byr);DRX.cw=W;DRX.chh=byr}
  const A=DRX.anim,t=A?Math.min(1,(now-A.t0)/A.dur):1,ease=v=>v<.5?2*v*v:1-Math.pow(-2*v+2,2)/2;
  const k=r?r.k:DRX.done?DRX.done.k:0;
  // position du joueur
  let px=drStand(g,A?A.from:k),pose='stand',py=0,rot=0,ph=now/90,ballX=null,ballY=null,ballA=now/120,defPose={},defX={},defRot={};
  if(A&&A.type==='ok'){const e=ease(t);px=A.fromX+(A.toX-A.fromX)*e;pose='run';ph=now/62;py=t>.32&&t<.62?-Math.sin((t-.32)/.3*Math.PI)*7*u:0;
    const j=A.j;if(t>.25&&t<.6)defPose[j]='reach';if(t>=.6)DRX.turned[j]=1;ballX=px+11*u+Math.sin(now/70)*2*u;ballY=g.G-4.6*u-Math.abs(Math.sin(now/90))*2.2*u;ballA=now/50}
  else if(A&&A.type==='ko'){const j=A.j,dx=drDef(g,j);const e=Math.min(1,t/.42);px=A.fromX+((dx-34*u)-A.fromX)*ease(e);pose=t<.42?'run':'down';ph=now/62;
    if(t>=.3){defPose[j]='slide';defX[j]=dx-Math.min(1,(t-.3)/.2)*30*u;defRot[j]=-1.15}
    if(t>=.42){rot=Math.min(1.45,(t-.42)/.28*1.45);px+=Math.min(1,(t-.42)/.3)*16*u;py=0}
    const bt=Math.max(0,t-.4);ballX=(t<.4?px+11*u:dx-20*u+bt*150*u);ballY=g.G-4.6*u-(t<.4?0:Math.sin(Math.min(1,bt*2.2)*Math.PI)*34*u*(1-bt));ballA=now/40}
  else if(A&&A.type==='goal'){const e=ease(Math.min(1,t/.38));px=A.fromX+((g.gx-95*u)-A.fromX)*e;pose=t<.36?'run':t<.5?'kick':'celebrate';ph=now/62;
    const bt=Math.max(0,(t-.4)/.3),bx0=g.gx-82*u;if(t<.4){ballX=px+11*u;ballY=g.G-4.6*u}else{ballX=bx0+(g.gx+28*u-bx0)*Math.min(1,bt);ballY=g.G-4.6*u-Math.sin(Math.min(1,bt)*Math.PI*.8)*40*u}ballA=now/30}
  else if(DRX.done&&!DRX.done.ok){const j=DRX.done.j,dx=drDef(g,j);px=dx-34*u+16*u;pose='down';rot=1.45;defPose[j]='slide';defX[j]=dx-30*u;defRot[j]=-1.15;ballX=dx+40*u;ballY=g.G-4.6*u}
  else if(DRX.done&&DRX.done.goal){px=g.gx-95*u;pose='celebrate';ballX=g.gx+30*u;ballY=g.G-4.6*u}
  else{pose='stand';ballX=px+11*u;ballY=g.G-4.6*u;ballA=0}
  let cam=Math.max(0,Math.min(px-W*.32,g.gx+70*u-W));DRX.cam=DRX.cam==null?cam:DRX.cam+(cam-DRX.cam)*.18;cam=DRX.cam;
  // décor
  const cr=DRX.crowd,off=-(cam*.3)%cr.w;c.drawImage(cr.c,off,0,cr.w,cr.h);c.drawImage(cr.c,off+cr.w,0,cr.w,cr.h);
  const lg=c.createRadialGradient(W*.15,0,10,W*.15,0,by*1.1);lg.addColorStop(0,'rgba(255,255,230,.22)');lg.addColorStop(1,'rgba(255,255,230,0)');c.fillStyle=lg;c.fillRect(0,0,W,by);
  const bo=-(cam*.6)%(260*u);c.fillStyle='#05070f';c.fillRect(0,by,W,bh);
  c.font='800 '+Math.round(bh*.55)+'px Archivo,Inter,sans-serif';c.textBaseline='middle';
  for(let i=-1;i<W/(260*u)+2;i++){const x=bo+i*260*u;c.fillStyle=i%2?'#34e3a4':'#ffd166';c.fillText(i%2?'PRONOCLUB':'⚽ JOUE GRATUIT',x+12*u,by+bh/2)}
  const pitchTop=by+bh;const pg=c.createLinearGradient(0,pitchTop,0,H);pg.addColorStop(0,'#1f6b2e');pg.addColorStop(1,'#2f8f3c');c.fillStyle=pg;c.fillRect(0,pitchTop,W,H-pitchTop);
  const sw=70*u,so=-(cam)%(sw*2);c.fillStyle='rgba(255,255,255,.05)';for(let x=so;x<W;x+=sw*2)c.fillRect(x,pitchTop,sw,H-pitchTop);
  c.fillStyle='rgba(255,255,255,.75)';c.fillRect(0,pitchTop+6*u,W,1.6*u);
  // but
  const GX=g.gx-cam;if(GX<W+80*u){c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=1;for(let i=0;i<9;i++){c.beginPath();c.moveTo(GX+i*5*u,g.G-48*u+i*1.5*u);c.lineTo(GX+i*5*u,g.G);c.stroke()}for(let j=0;j<8;j++){c.beginPath();c.moveTo(GX,g.G-48*u+j*6*u);c.lineTo(GX+44*u,g.G-36*u+j*4.5*u);c.stroke()}
    c.fillStyle='#fff';c.fillRect(GX-2*u,g.G-50*u,3.5*u,50*u);c.fillRect(GX-2*u,g.G-50*u,46*u,3*u)}
  // défenseurs + étiquettes
  for(let j=1;j<=N;j++){const dx=(defX[j]!=null?defX[j]:drDef(g,j))-cam;if(dx<-60*u||dx>W+60*u)continue;
    const passed=j<=k&&!(DRX.done&&!DRX.done.ok&&DRX.done.j===j),turned=DRX.turned[j];
    jxGuy(c,dx,g.G,u,{...DR_D,dir:turned?1:-1,pose:defPose[j]||'stand',rot:defRot[j]||0,bob:Math.sin(now/400+j)*.03,num:String(2+j)});
    const m=drMult(lv,j),tx=drDef(g,j)-cam,ty=g.G-92*u,next=r&&j===k+1&&!A,lbl='×'+m.toFixed(2).replace('.',',');
    c.font='800 '+Math.round(11*u)+'px Inter,sans-serif';const tw=c.measureText(lbl).width+14*u;
    c.fillStyle=passed?'rgba(52,227,164,.92)':next?'rgba(255,209,102,.95)':'rgba(10,15,31,.72)';c.beginPath();c.roundRect?c.roundRect(tx-tw/2,ty-10*u,tw,20*u,10*u):c.rect(tx-tw/2,ty-10*u,tw,20*u);c.fill();
    if(next){c.strokeStyle='rgba(255,209,102,'+(.5+.5*Math.sin(now/180))+')';c.lineWidth=2;c.stroke()}
    c.fillStyle=passed||next?'#0b1430':'#e9edf5';c.textAlign='center';c.fillText((passed?'✓ ':'')+lbl,tx,ty+.5*u);c.textAlign='left'}
  // joueur et ballon
  const P=px-cam;if(ballX!=null&&(pose==='down'||(A&&A.type==='goal'&&t>.4)))jxBall(c,ballX-cam,ballY,4.8*u,ballA);
  jxGuy(c,P,g.G+py,u,{...DR_P,dir:1,pose,ph,rot,bob:Math.sin(now/350)*.04});
  if(ballX!=null&&!(pose==='down'||(A&&A.type==='goal'&&t>.4)))jxBall(c,ballX-cam,ballY,4.8*u,ballA);
  if(GX<W+80*u){c.fillStyle='#fff';c.fillRect(GX+42*u,g.G-38*u,3*u,38*u)}
  // textes et effets
  if(DRX.pop&&now-DRX.pop.t<900){const q=(now-DRX.pop.t)/900;c.globalAlpha=1-q;c.fillStyle='#ffd166';c.font='900 '+Math.round(18*u)+'px Archivo,Inter,sans-serif';c.textAlign='center';c.fillText(DRX.pop.txt,P,g.G-110*u-q*30*u);c.textAlign='left';c.globalAlpha=1}
  const ov=(txt,col,a)=>{c.globalAlpha=a;c.fillStyle=col;c.font='900 '+Math.round(40*u)+'px Archivo,Inter,sans-serif';c.textAlign='center';c.lineWidth=6*u;c.strokeStyle='rgba(0,0,0,.55)';c.strokeText(txt,W/2,by-22*u);c.fillText(txt,W/2,by-22*u);c.textAlign='left';c.globalAlpha=1};
  if((A&&A.type==='ko'&&t>.5)||(DRX.done&&!DRX.done.ok)){const a=A?Math.min(1,(t-.5)/.2):1;c.fillStyle='rgba(216,31,54,'+(.22*a)+')';c.fillRect(0,0,W,H);ov('TACLÉ !','#ff4d61',a)}
  if((A&&A.type==='goal'&&t>.62)||(DRX.done&&DRX.done.goal)){const a=A?Math.min(1,(t-.62)/.15):1;ov('BUT !','#ffd166',a);
    if(DRX.fx.length<120&&A)for(let i=0;i<4;i++)DRX.fx.push({x:W/2+(Math.random()-.5)*W*.6,y:-10,vy:2+Math.random()*3,vx:(Math.random()-.5)*2,c:['#ffd166','#34e3a4','#ff5a6e','#6cb6ff'][i%4],r:Math.random()*6})}
  for(const f of DRX.fx){f.x+=f.vx;f.y+=f.vy;f.r+=.1;c.fillStyle=f.c;c.save();c.translate(f.x,f.y);c.rotate(f.r);c.fillRect(-3*u,-1.5*u,6*u,3*u);c.restore()}DRX.fx=DRX.fx.filter(f=>f.y<H+10);
  if(A&&t>=1){const done=A.cb;DRX.anim=null;if(done)done()}
  DRX.raf=requestAnimationFrame(drFrame)}
function drLoop(){if(!DRX.raf)DRX.raf=requestAnimationFrame(drFrame)}
function drParts(){const r=MG.run&&MG.run.g==='dr'?MG.run:null,lv=r?r.lv:DRX.lv,N=DR_LV[lv][2],busy=!!DRX.anim;setTimeout(drLoop,0);
  const stage='<div class="dr3"><canvas id="drCv" aria-label="Dribble"></canvas><div class="dr-hud"><span>'+DR_LV[lv][0]+'</span><b>'+(r?r.k:0)+' / '+N+'</b><span>défenseurs passés</span></div></div>'+gFxHtml('dr');
  let ctl;
  if(r){const nx=drMult(lv,r.k+1);ctl='<div class="dr-act"><button class="bj-deal dr-go" data-drgo="1"'+(busy?' disabled':'')+'>⚽ Dribbler <small>→ '+mgM(nx)+' · '+nf(Math.floor(r.bet*nx))+' 🪙</small></button>'+
      (r.k?mgCashBtn(r.bet*drMult(lv,r.k)).replace('data-mgcash="1"','data-mgcash="1"'+(busy?' disabled':'')):'<p class="bj-note">Dribble le premier défenseur pour pouvoir encaisser</p>')+'</div>'}
  else ctl='<div class="dr-lv">'+DR_LV.map((L,i)=>'<button class="'+(i===DRX.lv?'on':'')+'" data-drlv="'+i+'"'+(gBusy?' disabled':'')+'><b>'+L[0]+'</b><small>'+Math.round(L[1]*100)+' % · max '+mgM(drMult(i,L[2]))+'</small></button>').join('')+'</div>'+gBetCtl('dr','⚽ Commencer');
  return {stage,ctl}}
function drPlay(){const r=mgBegin('dr',{lv:DRX.lv,k:0});if(!r)return;DRX.turned={};DRX.done=null;DRX.anim=null;DRX.fx=[];DRX.cam=null;
  r.cash=()=>r.k?r.bet*drMult(r.lv,r.k):null;gRefresh()}
function drStep(){const r=MG.run;if(!r||r.g!=='dr'||DRX.anim||r.lost)return;const L=DR_LV[r.lv],N=L[2],ok=bjRand(100000)<L[1]*100000,g0=r.k;
  const cv=document.getElementById('drCv'),H=cv?parseFloat(cv.style.height)||260:260,W=cv?parseFloat(cv.style.width)||360:360,g=drGeo(W,H,N);
  snd2('swoosh');
  if(ok){r.k++;mgSetWin(r.bet*drMult(r.lv,r.k));
    DRX.anim={type:'ok',j:g0+1,from:g0,fromX:drStand(g,g0),toX:drStand(g,g0+1),t0:performance.now(),dur:820,cb:()=>{DRX.pop={t:performance.now(),txt:mgM(drMult(r.lv,r.k))};snd2('crowd');jxVib(20);
      if(r.k>=N){DRX.anim={type:'goal',fromX:drStand(g,N),t0:performance.now(),dur:1900,cb:()=>{DRX.done={k:N,ok:1,goal:1};mgEnd(r.bet*drMult(r.lv,N))}};setTimeout(()=>snd2('kick'),700);setTimeout(()=>{snd2('crowd');snd2('big')},1000);gRefresh()}
      else gRefresh()}};
    setTimeout(()=>bjSnd('tick'),300)}
  else{r.lost=1;mgSetWin(0);DRX.anim={type:'ko',j:g0+1,fromX:drStand(g,g0),t0:performance.now(),dur:1350,cb:()=>{DRX.done={k:g0,j:g0+1,ok:0};mgEnd(0)}};
    setTimeout(()=>{snd2('thud');snd2('whistle');jxVib([80,40,80])},520);setTimeout(()=>snd2('oh'),700)}
  gRefresh()}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-drlv],[data-drgo]');if(!t)return;e.stopPropagation();
  if(t.dataset.drgo){drStep();return}if(gBusy||MG.run)return;DRX.lv=+t.dataset.drlv;DRX.done=null;DRX.turned={};DRX.cam=null;bjSnd('chip');gRefresh()},true);
jxAdd('tb',{id:'dr',ic:'🏃',n:'Dribble',s:'Passe les défenseurs · encaisse quand tu veux · jusqu\'à ×245'});
GM_HELP.dr='<b>Dribble</b> : choisis la difficulté et ta mise, puis touche <b>Dribbler</b> pour passer le défenseur suivant. Chaque défenseur passé fait monter ton gain (le multiplicateur est écrit au-dessus de chaque défenseur). Tu peux <b>encaisser</b> à tout moment. Si tu te fais tacler, la mise est perdue. Passe tous les défenseurs pour marquer et gagner le maximum.<br>'+DR_LV.map((L,i)=>'<b>'+L[0]+'</b> : '+Math.round(L[1]*100)+' % de réussite par dribble, '+L[2]+' défenseurs, max '+mgM(drMult(i,L[2]))).join('<br>')+'<br>Redistribution moyenne : 96 %. Si tu quittes le jeu pendant une partie, le gain en cours est encaissé.';
MG_PLAY.dr=drPlay;

/* ---------- Coup franc (vue derrière le tireur, en perspective) ---------- */
const CF_Z={lg:['Lucarne gauche',.28,3.4,-3.25,2.12],ld:['Lucarne droite',.28,3.4,3.25,2.12],mur:['Par-dessus le mur',.42,2.28,-1.35,1.95],sous:['Sous le mur',.18,5.3,-.9,.14],gk:['Côté gardien',.55,1.74,2.3,.85]};
const CFX={sel:'lg',raf:0,anim:null,last:null,crowd:null,cw:0};
function cfGeo(W,H){const Wv=Math.min(W,H/1.12),F=3*Wv,hy=H-1.06*Wv;return {W,H,F,hy,Wv,P:(x,y,z)=>{const d=z+15;return [W/2+(x-.4)*F/d,hy+(4.5-y)*F/d,F/d]}}}
/* trajectoire du ballon selon la zone et le résultat */
function cfPath(sel,ok,fail){const Z=CF_Z[sel];let tx=Z[3],ty=Z[4],bend=0,arc=0,stopZ=24,after=null;
  if(sel==='lg'){bend=2.3;arc=5}else if(sel==='ld'){bend=-1.1;arc=5}else if(sel==='mur'){bend=.4;arc=6.6}else if(sel==='sous'){bend=0;arc=0}else{bend=-.6;arc=2.2}
  if(!ok){if(fail==='barre'){ty=2.44;tx=Math.sign(tx)*3.0;after='barre'}else if(fail==='cote'){tx=Math.sign(tx)*4.5;ty=Math.min(2.9,ty+.5);after='cote'}else if(fail==='mur'){stopZ=9.1;after='mur'}else if(fail==='arret'){after='arret'}}
  return {tx,ty,bend,arc,stopZ,after,low:sel==='sous'}}
function cfBallAt(p,u){const z=u*24;let x=p.tx*u+p.bend*Math.sin(Math.PI*u),y;
  if(p.low)y=.11+(p.ty-.11)*u+.1*Math.abs(Math.sin(u*Math.PI*3))*(1-u);else y=.11+(p.ty-.11)*u+p.arc*u*(1-u);return [x,y,z]}
function cfFront(c,x,y,h,o){/* joueur vu de face ou de dos, pieds en (x,y), hauteur h px */
  const s=h/100;c.save();c.translate(x,y);if(o.rot)c.rotate(o.rot);c.scale(s,s);
  c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(0,0,22,4,0,0,7);c.fill();
  const leg=(dx)=>{c.fillStyle=o.sock||'#fff';c.beginPath();c.roundRect?c.roundRect(dx-4.5,-34,9,30,4):c.rect(dx-4.5,-34,9,30);c.fill();c.fillStyle=o.skin||'#d9a074';c.fillRect(dx-4,-48,8,15);c.fillStyle='#111';c.beginPath();c.ellipse(dx,-3,6,3.5,0,0,7);c.fill()};
  const sp=o.spread||0;leg(-7-sp);leg(7+sp);
  c.fillStyle=o.shorts||'#111';c.beginPath();c.roundRect?c.roundRect(-14,-58,28,14,4):c.rect(-14,-58,28,14);c.fill();
  const g=c.createLinearGradient(-16,0,16,0);g.addColorStop(0,o.shirtD||o.shirt);g.addColorStop(.5,o.shirt);g.addColorStop(1,o.shirtD||o.shirt);c.fillStyle=g;
  c.beginPath();c.moveTo(-15,-58);c.lineTo(-17,-86);c.lineTo(17,-86);c.lineTo(15,-58);c.closePath();c.fill();
  const arm=(sd)=>{c.save();c.translate(sd*16,-84);c.rotate(sd*(o.arms!=null?o.arms:.18));c.fillStyle=o.shirt;c.beginPath();c.roundRect?c.roundRect(-4.5,0,9,12,3):c.rect(-4.5,0,9,12);c.fill();c.fillStyle=o.skin||'#d9a074';c.fillRect(-3.5,11,7,15);
    c.fillStyle=o.glove||o.skin||'#d9a074';c.beginPath();c.arc(0,28,o.glove?5.5:4,0,7);c.fill();c.restore()};
  arm(-1);arm(1);
  if(o.back&&o.num){c.fillStyle=o.numc||'#fff';c.font='800 15px Inter,sans-serif';c.textAlign='center';c.fillText(o.num,0,-66)}
  c.fillStyle=o.skin||'#d9a074';c.fillRect(-3.5,-92,7,7);c.beginPath();c.arc(0,-99,9.5,0,7);c.fill();
  c.fillStyle=o.hair||'#2b1a10';c.beginPath();if(o.back){c.arc(0,-100,9.8,Math.PI*.9,Math.PI*2.1);c.fill();c.fillRect(-9,-100,18,5)}else{c.arc(0,-101,9.8,Math.PI*1.05,Math.PI*1.95);c.fill();
    c.fillStyle='#1a1a1a';c.beginPath();c.arc(-3.3,-99,1.2,0,7);c.arc(3.3,-99,1.2,0,7);c.fill()}
  c.restore()}
function cfFrame(now){CFX.raf=0;const cv=document.getElementById('cfCv');if(!cv||!ui.gmOpen)return;
  const box=cv.parentElement,W=Math.max(260,box.clientWidth),H=Math.max(220,box.clientHeight),c=jxFit(cv,W,H),G=cfGeo(W,H),P=G.P,Wv=G.Wv;
  const A=CFX.anim,t=A?(now-A.t0)/1000:9,last=CFX.last,sel=A?A.sel:CFX.sel;
  // tribunes et panneaux
  const gl=P(0,0,30)[1],bt=P(0,.9,30)[1],btr=Math.round(bt)+1;
  if(!CFX.crowd||CFX.cw!==W||CFX.ch!==btr){CFX.crowd=jxStands(W,btr);CFX.cw=W;CFX.ch=btr}
  c.drawImage(CFX.crowd.c,0,0,CFX.crowd.w,CFX.crowd.h);
  const fl=c.createRadialGradient(W*.5,0,10,W*.5,0,gl*1.2);fl.addColorStop(0,'rgba(255,255,235,.16)');fl.addColorStop(1,'rgba(255,255,235,0)');c.fillStyle=fl;c.fillRect(0,0,W,gl);
c.fillStyle='#05070f';c.fillRect(0,bt,W,gl-bt);c.fillStyle='#34e3a4';c.font='800 '+Math.max(8,Math.round((gl-bt)*.72))+'px Archivo,Inter,sans-serif';c.textBaseline='middle';
  for(let i=0;i<6;i++){c.fillStyle=i%2?'#ffd166':'#34e3a4';c.fillText(i%2?'⚽ PRONOCLUB':'PRONOCLUB',i*W/3.2-((now/40)%(W/3.2)),(bt+gl)/2)}
  // pelouse en bandes
  for(let z=30,i=0;z>-6;z-=2.5,i++){const a=P(0,0,z)[1],b=P(0,0,Math.max(-5.9,z-2.5))[1];c.fillStyle=i%2?'#2b8a3a':'#277f35';c.fillRect(0,a,W,b-a+1)}
  const vg=c.createLinearGradient(0,gl,0,H);vg.addColorStop(0,'rgba(0,0,0,.25)');vg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=vg;c.fillRect(0,gl,W,H-gl);
  const line=(pts)=>{c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=1.6;c.beginPath();pts.forEach((p,i)=>{const q=P(p[0],0,p[1]);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])});c.stroke()};
  line([[-30,24],[30,24]]);line([[-20.16,24],[-20.16,7.5],[20.16,7.5],[20.16,24]]);line([[-9.16,24],[-9.16,18.5],[9.16,18.5],[9.16,24]]);
  {const q=P(0,0,13);c.fillStyle='#fff';c.beginPath();c.ellipse(q[0],q[1],.16*q[2],.06*q[2],0,0,7);c.fill()}
  {const q=P(0,0,0);c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(q[0],q[1],.3*q[2],.1*q[2],0,0,7);c.fill()}
  // but : filet puis montants
  const g1=P(-3.66,0,24),g2=P(3.66,2.44,24),b1=P(-3.66,0,26.2),b2=P(3.66,1.9,26.2);
  c.strokeStyle='rgba(255,255,255,.28)';c.lineWidth=.8;
  const ripple=A&&A.ok&&t>A.hit?Math.max(0,1-(t-A.hit)/.8):0,rx=A?A.path.tx:0;
  for(let i=0;i<=24;i++){const x=-3.66+i*7.32/24,f=P(x,2.44,24),bk=P(x,1.9,26.2+ripple*.9*Math.exp(-Math.pow((x-rx)/1.2,2))),bb=P(x,0,26.2);c.beginPath();c.moveTo(f[0],f[1]);c.lineTo(bk[0],bk[1]);c.lineTo(bb[0],bb[1]);c.stroke()}
  for(let j=0;j<=8;j++){const y=j*1.9/8,l=P(-3.66,y,26.2),r=P(3.66,y,26.2);c.beginPath();c.moveTo(l[0],l[1]);c.lineTo(r[0],r[1]);c.stroke()}
  // gardien
  let kx=0,kd=0,kr=0,kup=0,ka=.18;const path=A&&A.path;
  if(A&&t>.45){const dirn=A.kdir,u=Math.min(1,(t-.55)/.45);if(u>0){kx=dirn*u*(A.ok?1.7:Math.abs(path.tx)*.92);kr=dirn*u*1.15;kup=Math.sin(Math.min(1,u)*Math.PI*.6)*.5;ka=-2.6}}
  else if(!A&&last&&last.after==='arret'){kx=last.kdir*Math.abs(last.tx)*.92;kr=last.kdir*1.15;ka=-2.6;kup=.2}
  else if(!A&&last&&last.ok){kx=last.kdir*1.7;kr=last.kdir*1.3;ka=-2.6}
  else kx=Math.sin(now/600)*.25;
  {const q=P(kx,kup,23.7),h=1.92*q[2];cfFront(c,q[0],q[1],h,{shirt:'#ffb703',shirtD:'#d98c00',shorts:'#111',sock:'#ffb703',glove:'#f1faee',rot:kr,arms:ka,spread:2})}
  c.strokeStyle='#fff';c.lineWidth=Math.max(2,.12*P(0,0,24)[2]);c.lineCap='round';c.beginPath();c.moveTo(g1[0],g1[1]);c.lineTo(g1[0],g2[1]);c.lineTo(g2[0],g2[1]);c.lineTo(g2[0],g1[1]);c.stroke();
  // ballon : position
  let bx=0,by=.11,bz=0,shot=A&&t>=.5,u=0;
  if(A&&shot){u=Math.min(1,(t-.5)/1.05);const pz=path.stopZ/24;
    if(u<=pz){[bx,by,bz]=cfBallAt(path,u)}
    else{[bx,by,bz]=cfBallAt(path,pz);const v=u-pz;
      if(path.after==='mur'){bz=9.1-v*14;by=Math.max(.11,by+v*3-v*v*9);bx+=v*2}
      else if(path.after==='barre'){bz=24-v*20;by=2.44+v*4-v*v*12;if(by<.11)by=.11}
      else if(path.after==='arret'){bz=23.6-v*10;by=Math.max(.11,by+v*2-v*v*8);bx+=Math.sign(bx||1)*v*3}
      else if(path.after==='cote'){bz=24+v*6}
      else{bz=Math.min(26,24+v*8);by=Math.max(.11,by-v*2)}}}
  else if(!A&&last){[bx,by,bz]=last.rest}
  // mur de défenseurs (saute si le ballon passe dessous ou dessus)
  const jump=A&&A.wallJump&&t>.55&&t<1.15?Math.sin((t-.55)/.6*Math.PI)*.45:0;
  const behindWall=bz>9.15;
  const drawBall=()=>{const q=P(bx,by,bz),s=P(bx,0,bz),r=Math.max(4.5,.26*q[2]);c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(s[0],s[1],r*1.1,r*.35,0,0,7);c.fill();
    if(shot&&u<1&&A&&A.trail){A.trail.push([q[0],q[1]]);if(A.trail.length>14)A.trail.shift();c.strokeStyle='rgba(255,255,255,.35)';c.lineWidth=r*.9;c.lineCap='round';c.beginPath();A.trail.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke()}
    jxBall(c,q[0],q[1],r,now/(shot&&u<1?40:400))};
  if(behindWall)drawBall();
  [-2.35,-1.55,-.75,.05].forEach((x,i)=>{const q=P(x,jump,9.15),h=1.85*q[2];cfFront(c,q[0],q[1],h,{back:1,num:String([4,5,6,8][i]),shirt:'#d81f36',shirtD:'#9a0f22',shorts:'#111522',sock:'#d81f36',hair:['#2b1a10','#111','#6b4a2a','#1b120b'][i],arms:-.35})});
  if(!behindWall)drawBall();
  // tireur
  {const run=A?Math.min(1,t/.5):(last?1:0),sx=-1.25+run*.8,q=P(sx,0,-1.6+run*1.25),h=1.85*q[2];cfFront(c,q[0],q[1],h,{back:1,num:'10',shirt:'#34e3a4',shirtD:'#1a9c70',shorts:'#fff',sock:'#0b1430',numc:'#0b1430',rot:A&&t>.42&&t<.7?-.12:0,arms:A&&t<.55?-.6:.25})}
  // cible choisie
  if(!A&&!last){const Z=CF_Z[sel],q=P(Z[3],Z[4],24),pr=6+2*Math.sin(now/200);c.strokeStyle='rgba(255,209,102,.95)';c.lineWidth=2;c.beginPath();c.arc(q[0],q[1],pr,0,7);c.moveTo(q[0]-pr-4,q[1]);c.lineTo(q[0]+pr+4,q[1]);c.moveTo(q[0],q[1]-pr-4);c.lineTo(q[0],q[1]+pr+4);c.stroke()}
  // texte du résultat
  const res=A&&t>A.hit+.05?A:(!A&&last?last:null);
  if(res){const af=res.path?res.path.after:res.after,txt=res.ok?'BUT !':{barre:'SUR LA BARRE !',cote:'À CÔTÉ !',mur:'DANS LE MUR !',arret:'ARRÊTÉ !'}[af]||'RATÉ !',a=A?Math.min(1,(t-A.hit)/.2):1;
    const fs=Math.round(Math.min(W*.09,Wv*.1)),ty=Math.max(fs*.95,G.hy+.03*Wv),bd=c.createLinearGradient(0,ty-fs,0,ty+fs);bd.addColorStop(0,'rgba(5,8,20,0)');bd.addColorStop(.5,'rgba(5,8,20,.5)');bd.addColorStop(1,'rgba(5,8,20,0)');
    c.globalAlpha=a;c.fillStyle=bd;c.fillRect(0,ty-fs,W,fs*2);c.font='900 '+fs+'px Archivo,Inter,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=5;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(txt,W/2,ty);c.fillStyle=res.ok?'#ffd166':'#ff5a6e';c.fillText(txt,W/2,ty);c.textAlign='left';c.globalAlpha=1}
  if(A&&t>=2.4){CFX.last={ok:A.ok,after:A.path.after,kdir:A.kdir,tx:A.path.tx,rest:[bx,by,bz]};CFX.anim=null}
  CFX.raf=requestAnimationFrame(cfFrame)}
function cfLoop(){if(!CFX.raf)CFX.raf=requestAnimationFrame(cfFrame)}
function cfParts(){setTimeout(cfLoop,0);const Z=CF_Z[CFX.sel];
  const stage='<div class="cf3"><canvas id="cfCv" aria-label="Coup franc"></canvas></div>'+gFxHtml('cf');
  const ctl='<div class="cf-z">'+Object.keys(CF_Z).map(k=>'<button class="'+(k===CFX.sel?'on':'')+'" data-cfz="'+k+'"'+(gBusy?' disabled':'')+'><b>'+CF_Z[k][0]+'</b><small>'+Math.round(CF_Z[k][1]*100)+' % · '+mgM(CF_Z[k][2])+'</small></button>').join('')+'</div>'+
    '<div class="gmv-sel">Tir : <b>'+Z[0]+'</b> · gain <b>'+mgM(Z[2])+'</b></div>'+gBetCtl('cf','⚽ Tirer le coup franc');
  return {stage,ctl}}
function cfPlay(){const bet=mgPre();if(!bet)return;const sel=CFX.sel,Z=CF_Z[sel],ok=bjRand(100000)<Z[1]*100000;
  const fails={lg:['barre','arret','cote'],ld:['barre','arret','cote'],mur:['mur','arret','barre'],sous:['mur','mur','arret'],gk:['arret','arret','cote']}[sel],fail=ok?null:fails[bjRand(fails.length)];
  const path=cfPath(sel,ok,fail),sgn=Math.sign(path.tx)||1,kdir=ok?(bjRand(3)?-sgn:sgn*.35):sgn;
  CFX.last=null;CFX.anim={t0:performance.now(),sel,ok,path,kdir,trail:[],hit:.5+1.05*(path.stopZ/24),wallJump:sel==='sous'?ok:(sel==='mur'?true:bjRand(2)===1)};
  mgGo('cf',bet,ok?bet*Z[2]:0,2600,()=>{});
  setTimeout(()=>snd2('kick'),480);const hitMs=(CFX.anim.hit)*1000;
  setTimeout(()=>{if(ok){snd2('crowd');jxVib([30,30,90])}else if(path.after==='barre')snd2('post');else if(path.after==='mur'||path.after==='arret')snd2('thud');if(!ok)setTimeout(()=>snd2('oh'),150)},hitMs);cfLoop()}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-cfz]');if(!t)return;e.stopPropagation();if(gBusy)return;CFX.sel=t.dataset.cfz;CFX.last=null;bjSnd('chip');gRefresh()},true);
jxAdd('tb',{id:'cf',ic:'⚽',n:'Coup franc',s:'Choisis ton tir · contourne le mur · jusqu\'à ×5,3'});
GM_HELP.cf='<b>Coup franc</b> : choisis où tirer, puis frappe. Plus le tir est difficile, plus il rapporte :<br>'+Object.values(CF_Z).map(z=>'<b>'+z[0]+'</b> : '+Math.round(z[1]*100)+' % de réussite, gain '+mgM(z[2])).join('<br>')+'<br>Le ballon peut finir dans le mur, sur la barre, à côté ou dans les gants du gardien. Redistribution moyenne : environ 95 %.';
MG_PLAY.cf=cfPlay;

/* ---------- Améliorations des jeux existants ---------- */
/* Crash : encaissement automatique (comme les vrais jeux crash) + écran plus grand */
const CR_AUTO=[0,1.5,2,3,5,10];
MG.crAuto=(()=>{try{const v=+localStorage.getItem('pc_crauto');return CR_AUTO.includes(v)?v:0}catch(e){return 0}})();
const _crParts=crParts;crParts=function(){const o=_crParts(),r=MG.run&&MG.run.g==='cr'?MG.run:null;
  if(!r)o.ctl='<div class="cr-auto"><span>🤖 Encaisser à</span>'+CR_AUTO.map(v=>'<button class="'+(MG.crAuto===v?'on':'')+'" data-crauto="'+v+'"'+(gBusy?' disabled':'')+'>'+(v?'×'+String(v).replace('.',','):'Non')+'</button>').join('')+'</div>'+o.ctl;
  else if(MG.crAuto)o.ctl='<p class="bj-note cr-autoon">🤖 Encaissement auto à <b>'+mgM(MG.crAuto)+'</b></p>'+o.ctl;
  return o};
const _crStart=crStart;crStart=function(){const a=MG.crAuto||0;
  if(a){let mine=null;const w=()=>{const r=MG.run;if(!mine){if(r&&r.g==='cr'&&!r.crashed)mine=r;else return}
      if(MG.run!==mine||mine.crashed)return;
      if(a<mine.crash&&crNow()>=a){cancelAnimationFrame(mine.raf);mine.P.push([(performance.now()-mine.t0)/1000,a]);crCvL={P:mine.P,ok:1};
        MG.crHist.unshift({m:a,ok:1,c:mine.crash});MG.crHist=MG.crHist.slice(0,8);mgEnd(mine.bet*a);return}
      requestAnimationFrame(w)};
    requestAnimationFrame(w)}/* enregistré avant la boucle du jeu : passe toujours en premier */
  return _crStart.apply(this,arguments)};
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-crauto]');if(!t)return;e.stopPropagation();if(gBusy||MG.run)return;
  MG.crAuto=+t.dataset.crauto;try{localStorage.setItem('pc_crauto',String(MG.crAuto))}catch(_){}bjSnd('chip');gRefresh()},true);
GM_HELP.cr+='<br><br><b>Encaissement auto</b> : choisis un multiplicateur avant de lancer (par exemple ×2). Dès qu\'il est atteint, tes gains sont encaissés tout seuls, même si tu ne touches à rien.';
/* Encaisser : jamais au-delà du point d'explosion (clic entre deux images) ; Plus haut/plus bas garde la dernière carte affichée */
const _mgCash=mgCash;mgCash=function(q){const r=MG.run;
  if(r&&r.g==='cr'&&!q&&!r.crashed&&crNow()>=r.crash)return;
  if(r&&r.g==='hl'&&!q)MG.hlL=r;
  return _mgCash.apply(this,arguments)};

/* Plinko : 3 niveaux de risque (redistribution 96,6 à 97,4 %) */
const PL_RISK={f:['Faible',[8,3,1.4,1.3,1.1,1,.5,1,1.1,1.3,1.4,3,8]],m:['Moyen',[16,6,3,1.5,1.2,.7,.5,.7,1.2,1.5,3,6,16]],e:['Élevé',[150,22,8,2,.7,.2,.2,.2,.7,2,8,22,150]]};
function plSetRisk(k){if(!PL_RISK[k])k='m';MG.plRisk=k;PL_MULT.splice(0,PL_MULT.length,...PL_RISK[k][1])}
plSetRisk((()=>{try{return localStorage.getItem('pc_plrisk')||'m'}catch(e){return 'm'}})());
const _plParts=plParts;plParts=function(){const o=_plParts();
  o.ctl='<div class="pl-risk"><span>Risque</span>'+Object.keys(PL_RISK).map(k=>'<button class="'+(MG.plRisk===k?'on ':'')+'r-'+k+'" data-plrisk="'+k+'"'+(gBusy?' disabled':'')+'><b>'+PL_RISK[k][0]+'</b><small>max ×'+PL_RISK[k][1][0]+'</small></button>').join('')+'</div>'+o.ctl;return o};
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-plrisk]');if(!t)return;e.stopPropagation();if(gBusy)return;
  plSetRisk(t.dataset.plrisk);try{localStorage.setItem('pc_plrisk',MG.plRisk)}catch(_){}bjSnd('chip');gRefresh()},true);
GM_HELP.pl='La bille tombe au hasard à gauche ou à droite sur chaque clou, puis finit dans une case du bas. Les bords rapportent le plus, le milieu rapporte moins que la mise.<br><br>Choisis ton <b>niveau de risque</b> :<br><b>Faible</b> : gains réguliers, jusqu\'à ×8.<br><b>Moyen</b> : jusqu\'à ×16.<br><b>Élevé</b> : le milieu rapporte très peu (×0,2), mais les bords rapportent jusqu\'à <b>×150</b>.<br>Redistribution moyenne : environ 97 %.';

/* si l'onglet Jeux est déjà affiché au chargement, on redessine avec le nouveau menu */
try{if(typeof ui!=='undefined'&&ui.tab==='bj'&&!ui.gmOpen)renderView()}catch(e){}
