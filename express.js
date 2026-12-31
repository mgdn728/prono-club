/* PronoClub — ⚡ Prono Express
   Les matchs défilent en cartes plein écran : on glisse la carte pour choisir
   (gauche = équipe à domicile, droite = équipe à l'extérieur, haut = nul, bas = passer).
   Chaque choix va dans le coupon habituel ; à la fin, on choisit la mise et on valide
   avec le coupon de l'appli (mêmes règles et mêmes vérifications que d'habitude). */
(function(){
  'use strict';
  const X={el:null,deck:[],i:0,hist:[],sp:'all',stake:100,mode:'combi',busy:false,drag:null,view:'deck',coach:false};
  const SPN={all:'Tout'};
  const vib=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};
  const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- les matchs du paquet ---------- */
  function pool(sp,all){
    let L=[];try{L=visibleMatches()}catch(e){}
    const t=today(),dayIx=m=>{const k=dkey(new Date(m.ko));return k===t?0:k===addDays(t,1)?1:k===addDays(t,2)?2:3};
    return L.filter(m=>m&&!m.L&&status(m)==='avenir'&&m.ko>Date.now()+60e3&&(sp==='all'||m.sp===sp)&&mainK(m))
      .sort((a,b)=>dayIx(a)-dayIx(b)||compRank(a)-compRank(b)||a.ko-b.ko).slice(0,150);
  }
  function mainK(m){try{const k=marketsOf(m)[0];if(!k)return null;const o=k.opts(m).filter(x=>oddsOf(m,k.key,x.id)!=null);return o.length>=2?{k,o}:null}catch(e){return null}}
  function picked(m){const K=mainK(m);if(!K)return null;const s=ui.slip.find(s=>s.matchId===m.id&&s.mk===K.k.key);return s?s.opt:null}
  function mySels(){return ui.slip.filter(s=>X.deck.some(m=>m.id===s.matchId))}

  /* ---------- petits morceaux d'affichage ---------- */
  function ini(n){const w=String(n).replace(/[^\p{L}\p{N} ]/gu,'').split(/\s+/).filter(Boolean);return (w.length>1?w[0][0]+w[w.length-1][0]:(w[0]||'?').slice(0,2)).toUpperCase()}
  function bigAv(n){let st='';try{st=tcStyle(n)}catch(_){}return '<span class="px-av" style="--h:'+hashH(n)+';'+st+'">'+esc(ini(n))+'</span>'}
  function when(m){const d=new Date(m.ko),k=dkey(d),t=today();return (k===t?"Aujourd'hui":k===addDays(t,1)?'Demain':d.toLocaleDateString((window.PC_LOC||'fr-FR'),{weekday:'long',day:'numeric',month:'long'}))+' · '+hhmm(m.ko)}
  function forme(f){return String(f||'').split('').slice(0,5).map(c=>'<i class="fm fm-'+c+'">'+c+'</i>').join('')}
  function lbl(m,o){if(o.id==='N')return 'Nul';if(o.id==='1')return m.home;if(o.id==='2')return m.away;return o.label||o.id}

  function cardHtml(m,pos){
    const K=mainK(m),three=K.o.some(o=>o.id==='N'),x=m.stx||{},cur=picked(m);
    const side=(n,i)=>'<div class="px-t">'+bigAv(n)+'<b>'+esc(n)+(isFav(n)?' <em>❤️</em>':'')+'</b>'+
      (x.r&&x.r[i]?'<small>'+(window.PC_LANG==='en'?'#'+x.r[i]+' in the table':x.r[i]+'<sup>e</sup> du classement')+'</small>':'')+(x.f&&x.f[i]?'<span class="px-fm">'+forme(x.f[i])+'</span>':'')+'</div>';
    let tend='';
    try{const P=K.o.map(o=>tendPct(m.id,K.k.key,o.id));if(P[0]){const best=K.o.map((o,i)=>[o,P[i]?P[i].p:0]).sort((a,b)=>b[1]-a[1])[0];
      tend='<div class="px-tend"><div class="px-tb">'+K.o.map((o,i)=>'<i style="flex:'+Math.max(1,P[i]?P[i].p:0)+'" class="t'+o.id+'"></i>').join('')+'</div><small>🔥 <b>'+best[1]+' %</b> des joueurs misent sur '+esc(lbl(m,best[0]))+' · '+P[0].tot+' paris</small></div>'}}catch(e){}
    const mine=state.bets.some(b=>b.status==='pending'&&b.sels.some(s=>s.matchId===m.id));
    let k1='',k2='';try{const A=teamCol(m.home),B=teamCol(m.away);if(A)k1=';--k1:'+(A[0]==='#FFFFFF'?A[1]:A[0]);if(B)k2=';--k2:'+(B[0]==='#FFFFFF'?B[1]:B[0])}catch(_){}
    return '<div class="px-card'+(pos?' p'+pos:'')+'" data-mid="'+esc(m.id)+'" style="--sc:'+SPORTS[m.sp].col+';--h1:'+hashH(m.home)+';--h2:'+hashH(m.away)+k1+k2+'">'+
      '<div class="px-glow"></div>'+
      '<div class="px-ch"><span>'+m.flag+' '+esc(m.comp)+'</span><span>'+esc(when(m))+'</span></div>'+
      (mine?'<div class="px-mine">Tu as déjà un pari sur ce match</div>':'')+
      '<div class="px-teams">'+side(m.home,0)+'<div class="px-vs">'+SPORTS[m.sp].ic+'<b>VS</b></div>'+side(m.away,1)+'</div>'+tend+
      '<div class="px-odds'+(three?'':' two')+'">'+K.o.map(o=>'<button class="px-o'+(cur===o.id?' on':'')+'" data-pxpick="'+o.id+'"><small>'+esc(o.id==='N'?'Match nul':lbl(m,o))+'</small><b>'+foN(oddsOf(m,K.k.key,o.id))+'</b></button>').join('')+'</div>'+
      '<div class="px-stamp s1">'+esc(lbl(m,K.o[0]))+'</div><div class="px-stamp s2">'+esc(lbl(m,K.o[K.o.length-1]))+'</div>'+(three?'<div class="px-stamp sN">Match nul</div>':'')+'<div class="px-stamp sX">Passer</div>'+
    '</div>';
  }

  /* ---------- écran ---------- */
  function sportsBar(){
    const all=pool('all',1),n={};for(const m of all)n[m.sp]=(n[m.sp]||0)+1;
    const ks=['all',...SPORT_ORDER.filter(k=>n[k])];
    return '<div class="px-sp">'+ks.map(k=>'<button class="'+(X.sp===k?'on':'')+'" data-pxsp="'+k+'">'+(k==='all'?'⚡ Tout':SPORTS[k].ic+' '+esc(SPORTS[k].name))+' <small>'+(k==='all'?all.length:n[k])+'</small></button>').join('')+'</div>';
  }
  function head(){
    const n=mySels().length,tot=X.deck.length;
    return '<div class="px-hd"><button class="px-x" data-pxclose="1" aria-label="Fermer">✕</button>'+
      '<div class="px-ti"><b>⚡ Prono Express</b><small>'+(X.view==='deck'&&tot?Math.min(X.i+1,tot)+' / '+tot:'Ton coupon')+'</small></div>'+
      '<button class="px-cp'+(n?' has':'')+'" data-pxsum="1" aria-label="Voir mon coupon">🧾<b>'+n+'</b></button></div>'+
      (X.view==='deck'?'<div class="px-pg"><i style="width:'+(tot?Math.round(100*X.i/tot):0)+'%"></i></div>'+sportsBar():'');
  }
  function deckHtml(){
    if(!X.deck.length)return '<div class="px-empty"><div>🏟️</div><b>Pas de match à venir ici pour le moment</b><p>Choisis un autre sport ou reviens un peu plus tard.</p></div>';
    if(X.i>=X.deck.length)return endHtml();
    const cards=[];for(let k=Math.min(X.deck.length-1,X.i+2);k>=X.i;k--)cards.push(cardHtml(X.deck[k],k-X.i));
    const m=X.deck[X.i],three=mainK(m).o.some(o=>o.id==='N');
    const coach=X.coach&&X.i===0?'<div class="px-coach"><div class="px-hand">👆</div><b>Glisse la carte vers l\'équipe qui va gagner</b><small>⬅ '+esc(m.home)+' · '+esc(m.away)+' ➡'+(three?' · ⬆ nul':'')+'<br>ou touche directement une cote</small></div>':'';
    return '<div class="px-stack">'+cards.join('')+coach+'</div>'+
      '<div class="px-help">⬅ '+esc(m.home)+' · '+esc(m.away)+' ➡'+(three?' · ⬆ Nul':'')+' · ⬇ Passer</div>'+
      '<div class="px-bar"><button class="px-b undo" data-pxundo="1" aria-label="Annuler le dernier choix"'+(X.hist.length?'':' disabled')+'>↩</button>'+
      '<button class="px-b skip" data-pxskip="1" aria-label="Passer ce match">Passer</button>'+
      '<button class="px-b go" data-pxsum="1">Mon coupon'+(mySels().length?' <b>'+mySels().length+'</b>':'')+'</button></div>';
  }
  function endHtml(){
    return mySels().length?sumHtml():'<div class="px-empty"><div>👀</div><b>Tu as vu tous les matchs</b><p>Tu n\'as rien choisi cette fois. Change de sport ou recommence.</p><button class="px-b go" data-pxagain="1">Recommencer</button></div>';
  }
  function calc(){
    const sels=mySels().map(s=>{const m=findMatch(s.matchId);return{s,m,odds:m?oddsOf(m,s.mk,s.opt):null}}).filter(x=>x.m&&x.odds);
    const nx=nxMul(),combi=X.mode==='combi'&&sels.length>=2,odds=Math.round(sels.reduce((a,x)=>a*x.odds,1)*nx*100)/100;
    const total=combi?X.stake:X.stake*sels.length,gain=combi?X.stake*odds:sels.reduce((a,x)=>a+X.stake*x.odds*nx,0);
    return{sels,combi,odds,total,gain}
  }
  function sumHtml(){
    const c=calc();
    if(!c.sels.length)return '<div class="px-empty"><div>🧾</div><b>Ton coupon est vide</b><p>Glisse des cartes pour ajouter des pronos.</p><button class="px-b go" data-pxback="1">Choisir des matchs</button></div>';
    const chips=[100,500,1000,5000,10000];
    const per=c.combi?1:c.sels.length;
    return '<div class="px-sum">'+
      '<div class="px-sh"><b>🧾 Ton coupon express</b><small>'+c.sels.length+' prono'+(c.sels.length>1?'s':'')+'</small></div>'+
      '<div class="px-list">'+c.sels.map(x=>'<div class="px-li"><div><b>'+esc(lbl(x.m,getOpt(x.m,x.s.mk,x.s.opt)||{id:x.s.opt}))+'</b><small>'+esc(x.m.home+' – '+x.m.away)+' · '+esc(when(x.m))+'</small></div><span>'+foN(x.odds)+'</span><button data-pxrm="'+esc(selKey(x.s))+'" aria-label="Retirer">✕</button></div>').join('')+'</div>'+
      (c.sels.length>=2?'<div class="px-mode"><button class="'+(c.combi?'on':'')+'" data-pxmode="combi">🧩 Combiné <small>cote '+fo(c.odds)+'</small></button><button class="'+(c.combi?'':'on')+'" data-pxmode="simple">📋 Paris simples <small>'+c.sels.length+' paris</small></button></div>':'')+
      '<div class="px-mi"><span>Mise'+(c.combi?'':' par pari')+'</span><div class="px-chips">'+chips.map(v=>'<button class="'+(X.stake===v?'on':'')+'" data-pxstake="'+v+'"'+(v*per>state.coins?' disabled':'')+'>'+(v>=1000?(v/1000)+' k':v)+'</button>').join('')+'</div></div>'+
      '<div class="px-tot"><div><small>Mise totale</small><b>'+nf(c.total)+' 🪙</b></div><div><small>Gain possible</small><b class="g">'+nf(c.gain)+' '+payCur()+'</b></div></div>'+
      '<div class="px-err" id="pxErr"></div>'+
      '<button class="px-val" data-pxvalid="1"'+(c.total>state.coins?' disabled':'')+'>'+(c.total>state.coins?'Pas assez de pièces ('+nf(state.coins)+' 🪙)':'✅ Valider mon coupon')+'</button>'+
      (X.i<X.deck.length?'<button class="px-more" data-pxback="1">Continuer à choisir ('+(X.deck.length-X.i)+' matchs restants)</button>':'<button class="px-more" data-pxagain="1">Revoir les matchs</button>')+
    '</div>';
  }
  function render(){
    if(!X.el)return;
    X.el.innerHTML='<div class="px-in">'+head()+'<div class="px-body">'+(X.view==='sum'?sumHtml():deckHtml())+'</div></div>';
    bindTop();
  }

  /* ---------- ouvrir / fermer ---------- */
  function open(sp,opt){
    if(X.el)return;X.coach=!!(opt&&opt.coach);
    X.sp=sp&&(sp==='all'||SPORTS[sp])?sp:'all';X.deck=pool(X.sp);X.i=0;X.hist=[];X.view='deck';
    // on reprend où on en était si des matchs du paquet sont déjà dans le coupon
    while(X.i<X.deck.length&&picked(X.deck[X.i]))X.i++;
    if(X.i>=X.deck.length)X.i=0;
    X.mode="combi";X.stake=100;
    X.el=document.createElement('div');X.el.id='pxp';X.el.className='pxp';X.el.setAttribute('role','dialog');X.el.setAttribute('aria-label','Prono Express');
    document.body.appendChild(X.el);document.documentElement.classList.add('px-lock');
    render();try{history.pushState({px:1},'')}catch(e){}
    try{if(typeof loadTend==='function')loadTend()}catch(e){}
  }
  function close(fromPop){
    if(!X.el)return;X.el.remove();X.el=null;document.documentElement.classList.remove('px-lock');
    if(!fromPop){try{if(history.state&&history.state.px)history.back()}catch(e){}}
    try{renderSlip();renderView()}catch(e){}
  }
  window.addEventListener('popstate',()=>{if(X.el)close(true)});
  window.pxOpen=open;
  window.addEventListener('pc:bonus',()=>{if(X.el)render()}); // les cotes changent à minuit et à 00h05

  /* ---------- choisir ---------- */
  function choose(opt){
    const m=X.deck[X.i];if(!m||X.busy)return;
    const wasCoach=X.coach;X.coach=false;coachOff();
    const K=mainK(m);const prev=picked(m);
    if(opt!=='skip'){
      if(!K.o.some(o=>o.id===opt))return;
      const others=ui.slip.filter(s=>!(s.matchId===m.id&&s.mk===K.k.key));
      if(others.length>=12){toast('12 pronos maximum dans un coupon : valide-le d\'abord');return}
      ui.slip=others;const s={matchId:m.id,mk:K.k.key,opt};ui.slip.push(s);ui.stakes[selKey(s)]=X.stake;
      vib(12);
    }
    X.hist.push({i:X.i,mid:m.id,mk:K.k.key,prev,opt});
    fly(opt,()=>{X.i++;try{renderSlip()}catch(e){}render();if(opt!=='skip'){pop();if(wasCoach||mySels().length===1)setTimeout(()=>toast('✅ Bien vu ! Ton prono est dans le coupon. Encore un ou deux ?'),150)}});
  }
  function undo(){
    const h=X.hist.pop();if(!h)return;
    ui.slip=ui.slip.filter(s=>!(s.matchId===h.mid&&s.mk===h.mk));
    if(h.prev){const s={matchId:h.mid,mk:h.mk,opt:h.prev};ui.slip.push(s)}
    X.i=h.i;X.view='deck';try{renderSlip()}catch(e){}render();
  }
  function coachOff(){const c=X.el&&X.el.querySelector('.px-coach');if(c){c.classList.add('off');setTimeout(()=>c.remove(),250)}}
  function pop(){const b=X.el&&X.el.querySelector('.px-cp');if(!b)return;b.classList.remove('bump');void b.offsetWidth;b.classList.add('bump')}
  function fly(opt,done){
    const c=X.el&&X.el.querySelector('.px-card:not(.p1):not(.p2)');
    if(!c||reduce){done();return}
    X.busy=true;
    const W=innerWidth,dir={'1':[-1.3*W,60,-22],'2':[1.3*W,60,22],'N':[0,-1.2*innerHeight,0],'skip':[0,1.1*innerHeight,0]}[opt]||[0,0,0];
    c.classList.add('fly','show-'+(opt==='skip'?'X':opt));
    c.style.transform='translate('+dir[0]+'px,'+dir[1]+'px) rotate('+dir[2]+'deg)';
    const nx=X.el.querySelector('.px-card.p1');if(nx)nx.classList.add('rise');
    setTimeout(()=>{X.busy=false;done()},300);
  }

  /* ---------- glisser la carte ---------- */
  function bindTop(){
    const c=X.el&&X.el.querySelector('.px-card:not(.p1):not(.p2)');if(!c)return;
    const m=X.deck[X.i],three=m&&mainK(m).o.some(o=>o.id==='N');
    c.addEventListener('pointerdown',e=>{
      if(e.target.closest('button')||X.busy)return;
      if(X.coach){X.coach=false;coachOff()}
      X.drag={x:e.clientX,y:e.clientY,dx:0,dy:0,t:Date.now(),id:e.pointerId};
      try{c.setPointerCapture(e.pointerId)}catch(_){}c.classList.add('drag');
    });
    c.addEventListener('pointermove',e=>{
      const d=X.drag;if(!d||d.id!==e.pointerId)return;
      d.dx=e.clientX-d.x;d.dy=e.clientY-d.y;
      c.style.transform='translate('+d.dx+'px,'+d.dy+'px) rotate('+(d.dx/16)+'deg)';
      const k=intent(d.dx,d.dy,three);
      c.dataset.int=k||'';
      const a=Math.min(1,Math.max(Math.abs(d.dx),Math.abs(d.dy))/110);
      c.style.setProperty('--sa',k?a:0);
    });
    const end=e=>{
      const d=X.drag;if(!d||d.id!==e.pointerId)return;X.drag=null;c.classList.remove('drag');
      const v=Math.max(Math.abs(d.dx),Math.abs(d.dy))/Math.max(1,Date.now()-d.t);
      const k=intent(d.dx,d.dy,three),far=Math.max(Math.abs(d.dx),Math.abs(d.dy))>(innerWidth<500?95:130)||v>.65&&Math.max(Math.abs(d.dx),Math.abs(d.dy))>40;
      if(k&&far){choose(k==='X'?'skip':k);return}
      c.style.transform='';c.style.setProperty('--sa',0);c.dataset.int='';
    };
    c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
  }
  function intent(dx,dy,three){
    if(Math.max(Math.abs(dx),Math.abs(dy))<22)return null;
    if(Math.abs(dx)>=Math.abs(dy))return dx<0?'1':'2';
    if(dy<0)return three?'N':null;
    return 'X';
  }

  /* ---------- valider ---------- */
  function validate(){
    const c=calc();if(!c.sels.length)return;
    if(c.combi){ui.mode='combi';ui.combi=X.stake}
    else{ui.mode='simple';for(const x of c.sels)ui.stakes[selKey(x.s)]=X.stake}
    // seuls les pronos express partent ; les autres sélections du coupon attendent
    const keep=ui.slip.filter(s=>!X.deck.some(m=>m.id===s.matchId));
    ui.slip=c.sels.map(x=>x.s);
    const r=slipCalc();
    if(r.err){ui.slip=ui.slip.concat(keep);const e=X.el.querySelector('#pxErr');if(e){e.textContent=r.err;e.classList.add('on')}return}
    close();
    try{placeBets()}catch(e){}
    if(keep.length){ui.slip=ui.slip.concat(keep);try{renderSlip()}catch(e){}}
  }

  /* ---------- clics ---------- */
  document.addEventListener('click',e=>{
    const t=e.target.closest('[data-pxopen]');
    if(t){e.preventDefault();e.stopPropagation();open(t.dataset.pxopen==='1'?((window.ui&&ui.sport)||'all'):t.dataset.pxopen);return}
    if(!X.el||!X.el.contains(e.target))return;
    const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.pxclose){close();return}
    if(d.pxpick){choose(d.pxpick);return}
    if(d.pxskip){choose('skip');return}
    if(d.pxundo){undo();return}
    if(d.pxsum){X.view='sum';render();return}
    if(d.pxback){X.view='deck';render();return}
    if(d.pxagain){X.deck=pool(X.sp);X.i=0;X.hist=[];X.view='deck';render();return}
    if(d.pxsp){X.sp=d.pxsp;X.deck=pool(X.sp);X.i=0;X.hist=[];while(X.i<X.deck.length&&picked(X.deck[X.i]))X.i++;if(X.i>=X.deck.length)X.i=0;render();return}
    if(d.pxrm){ui.slip=ui.slip.filter(s=>selKey(s)!==d.pxrm);try{renderSlip()}catch(_){}render();return}
    if(d.pxmode){X.mode=d.pxmode;render();return}
    if(d.pxstake){X.stake=+d.pxstake;render();return}
    if(d.pxvalid){validate();return}
  },true);
  document.addEventListener('keydown',e=>{
    if(!X.el||e.target.closest&&e.target.closest('input,textarea'))return;
    const k={ArrowLeft:'1',ArrowRight:'2',ArrowUp:'N',ArrowDown:'skip'}[e.key];
    if(e.key==='Escape'){close();return}
    if(X.view!=='deck'||X.i>=X.deck.length)return;
    if(e.key==='Backspace'){e.preventDefault();undo();return}
    if(k){e.preventDefault();const m=X.deck[X.i];if(k==='N'&&!mainK(m).o.some(o=>o.id==='N'))return;choose(k)}
  });

  /* ---------- bannière de l'accueil ---------- */
  window.pxHero=function(){
    const sp=(window.ui&&ui.sport)||'all',n=pool(sp,1).length;if(n<3)return '';
    const L=pool(sp).slice(0,3);
    return '<button class="px-hero" data-pxopen="1" aria-label="Ouvrir Prono Express">'+
      '<span class="px-hc">'+L.map((m,i)=>'<i style="--h:'+hashH(m.home)+';--k:'+i+'">'+esc(ini(m.home))+'</i>').join('')+'</span>'+
      '<span class="px-ht"><b>⚡ Prono Express <em>Nouveau</em></b><small>Glisse les matchs, ton coupon se remplit tout seul · '+n+' matchs</small></span>'+
      '<span class="px-hg">Jouer</span></button>';
  };
  const R0=window.renderMatches;
  if(typeof R0==='function'){
    window.renderMatches=renderMatches=function(){
      const h=R0.apply(this,arguments);
      try{const a=h.indexOf('<div class="sports">');if(a<0)return h;const b=h.indexOf('</div>',a);if(b<0)return h;
        const hero=pxHero();return hero?h.slice(0,b+6)+hero+h.slice(b+6):h}catch(e){return h}
    };
  }
  // lien direct : prono-club.fr/?express (ou ?express=foot)
  try{const q=new URLSearchParams(window.__q0||location.search);if(q.has('express')){const sp=q.get('express')||'all';
    let n=0;const t=setInterval(()=>{n++;if(pool('all').length||n>40){clearInterval(t);open(sp)}},500)}}catch(e){}
})();
