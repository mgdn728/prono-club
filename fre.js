/* PronoClub — première visite
   1) Un écran d'accueil unique pour les nouveaux visiteurs, avec un seul gros bouton :
      « Faire mon premier prono » → Prono Express avec la démonstration du geste.
   2) Après le premier pari d'un visiteur sans compte : proposition de créer son compte.
   3) Quand il crée son compte, ses paris de visiteur sont gardés (avant, ils disparaissaient). */
(function(){
  'use strict';
  const BOT=/bot|crawl|spider|Mediapartners|AdsBot|Lighthouse|Google-InspectionTool/i.test(navigator.userAgent||'')||navigator.webdriver;

  /* ---------- 3) garder les paris du visiteur quand il crée son compte ---------- */
  const S0=window.startSession;
  if(typeof S0==='function'){
    window.startSession=startSession=async function(res){
      let g=null;
      try{if(!session&&state&&Array.isArray(state.bets)){
        const lim=Date.now()-48*3600e3;
        const B=state.bets.filter(b=>b&&b.status==='pending'&&b.placedAt>lim&&Array.isArray(b.sels)&&b.sels.length&&b.sels.length<=12&&
          b.stake>0&&b.stake<=DAILY&&b.odds>1&&oBase(b)<=5000&&b.sels.every(s=>s&&s.odds>1&&(s.nb||s.odds)<=60&&s.matchId));
        let tot=0;const keep=[];for(const b of B){if(tot+b.stake>DAILY)break;tot+=b.stake;keep.push(JSON.parse(JSON.stringify(b)))}
        if(keep.length)g={bets:keep,tot};
      }}catch(e){g=null}
      const r=await S0.apply(this,arguments);
      try{if(g&&session&&Array.isArray(state.bets)&&!state.bets.some(b=>b.status==='pending')){
        const ids=new Set(state.bets.map(b=>b.id));
        for(const b of g.bets)if(!ids.has(b.id))state.bets.push(b);
        state.coins=Math.max(0,(state.coins||0)-g.tot);
        save();renderAll();
        setTimeout(()=>toast('🎫 Ton prono de visiteur est bien dans ton compte'),900);
      }}catch(e){}
      // compte tout neuf, aucun pari : on l'emmène directement faire son premier prono
      try{if(!g&&session&&!(state.bets||[]).length&&!lsGet('pc_fb2_'+session.pseudo.toLowerCase())){lsSet('pc_fb2_'+session.pseudo.toLowerCase(),'1');
        let n=0;const w=setInterval(()=>{n++;if(n>40){clearInterval(w);return}if(document.querySelector('#popModal.open,#authModal.open,#pxp'))return;let ok=false;try{ok=visibleMatches().some(m=>status(m)==='avenir')}catch(_){}if(!ok)return;clearInterval(w);
          let sp='all';try{if(visibleMatches().some(m=>m.sp==='foot'&&status(m)==='avenir'))sp='foot'}catch(_){}if(window.pxOpen)pxOpen(sp,{coach:true})},500)}}catch(e){}
      return r;
    };
  }

  /* ---------- 2) après le premier pari sans compte ---------- */
  const P0=window.placeBetsNow;
  if(typeof P0==='function'){
    window.placeBetsNow=placeBetsNow=function(){
      const n0=(state.bets||[]).length;
      const r=P0.apply(this,arguments);
      try{if(!session&&state.bets.length>n0&&!lsGet('pc_fb')){
        lsSet('pc_fb','1');
        popup('<div class="pop-ic big">🎉</div><h3>Ton premier prono est lancé !</h3>'+
          '<p>Crée ton compte gratuit pour <b>garder ce pari</b>, être prévenu du résultat et recevoir <b>'+nf(DAILY)+' pièces chaque jour</b>.</p>'+
          '<p style="font-size:13px;margin-top:-4px">Ça prend 30 secondes. Jamais d\'argent réel.</p>'+
          '<div class="pop-btns"><button class="pbtn" data-auth="signup">Créer mon compte</button><button class="pbtn ghost2" data-popclose="1">Plus tard</button></div>');
      }}catch(e){}
      return r;
    };
  }

  /* ---------- 1) écran de bienvenue ---------- */
  function nMatchs(){try{return visibleMatches().filter(m=>status(m)==='avenir').length}catch(e){return 0}}
  function html(){
    const n=nMatchs();
    return '<div class="fre-in">'+
      '<div class="fre-bg"><i></i><i></i><i></i></div>'+
      '<img class="fre-logo" src="icons/icon-192.png" alt="">'+
      '<h1>PronoClub</h1>'+
      '<p class="fre-tag">Les pronos entre potes,<br>sur les vrais matchs.</p>'+
      '<div class="fre-pts">'+
        '<div><i>🎁</i><span><b>'+nf(DAILY)+' pièces offertes</b> chaque jour</span></div>'+
        '<div><i>⚽</i><span>Foot, basket, tennis, rugby… <b>les vrais matchs</b></span></div>'+
        '<div><i>🚫</i><span><b>100 % gratuit</b>, jamais d\'argent réel</span></div>'+
      '</div>'+
      '<button class="fre-go" data-fre="go">🎯 Faire mon premier prono</button>'+
      '<small class="fre-n" id="freN">'+(n?n+' matchs à parier en ce moment':'Les matchs arrivent…')+'</small>'+
      '<div class="fre-alt"><button data-fre="login">J\'ai déjà un compte</button><button data-fre="skip">Voir l\'appli</button></div>'+
      '<button class="fre-lang" data-lang="'+(window.PC_LANG==='en'?'fr':'en')+'">'+(window.PC_LANG==='en'?'🇫🇷 Version française':'🇬🇧 English version')+'</button>'+
    '</div>';
  }
  let el=null;
  function close(){if(!el)return;el.classList.add('out');const e=el;el=null;setTimeout(()=>e.remove(),260);document.documentElement.classList.remove('px-lock')}
  function open(){
    if(el)return;
    lsSet('pc_fre','1');
    el=document.createElement('div');el.id='fre';el.className='fre';el.setAttribute('role','dialog');el.setAttribute('aria-label','Bienvenue sur PronoClub');
    el.innerHTML=html();document.body.appendChild(el);document.documentElement.classList.add('px-lock');
    // met à jour le nombre de matchs quand ils arrivent
    let k=0;const t=setInterval(()=>{k++;const s=document.getElementById('freN');if(!s||k>20){clearInterval(t);return}const n=nMatchs();if(n){s.textContent=n+' matchs à parier en ce moment';clearInterval(t)}},500);
    el.addEventListener('click',e=>{const b=e.target.closest('[data-fre]');if(!b)return;const a=b.dataset.fre;
      if(a==='go'){close();let n=0;const w=setInterval(()=>{n++;if(nMatchs()||n>16){clearInterval(w);if(window.pxOpen){let sp='all';try{if(visibleMatches().some(m=>m.sp==='foot'&&status(m)==='avenir'))sp='foot'}catch(_){}pxOpen(sp,{coach:true})}}},250);return}
      if(a==='login'){close();try{ui.authMode='login';openAuth()}catch(_){}return}
      close();
    });
  }
  window.freOpen=open;
  function should(){
    if(BOT)return false;
    try{if(session||lsGet('pc_fre')||(state.bets&&state.bets.length))return false}catch(e){return false}
    const q=new URLSearchParams(window.__q0||location.search);
    if(['express','reset','ligue','notif','app','installer','p','parrain','m','match'].some(k=>q.has(k)))return false;
    return true;
  }
  function start(){
    if(!should())return;
    let n=0;const t=setInterval(()=>{n++;
      if(session){clearInterval(t);return}
      // on attend que la page d'installation, la connexion ou une fenêtre se ferme
      if(document.querySelector('#landing.open,#authModal.open,#popModal.open,#pxp,#tuto')){if(n>120)clearInterval(t);return}
      clearInterval(t);open()},400);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>setTimeout(start,350));else setTimeout(start,350);
})();
