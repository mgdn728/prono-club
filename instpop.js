/* PronoClub — petite fenêtre « Installe l'appli »
   Sur un navigateur (pas l'appli installée), elle s'ouvre à chaque ouverture du site,
   connecté ou pas, et aussi quand on revient sur le site après 30 min ou plus. */
(function(){
  'use strict';
  const BOT=/bot|crawl|spider|Mediapartners|AdsBot|Lighthouse|HeadlessChrome|Google-InspectionTool/i.test(navigator.userAgent||'')||navigator.webdriver;
  const mobile=isIOS||isAndroid||inApp||(window.matchMedia&&matchMedia('(pointer:coarse)').matches);
  const REV=30*60e3;
  let el=null,shown=false,hiddenAt=0,timer=null,tries=0;
  const firstVisit=!lsGet('pc_v1');lsSet('pc_v1','1');let waitBet=null;

  // ouvert depuis l'appli installée : on le retient pour ne plus jamais afficher la fenêtre dans le navigateur
  if(standalone()){lsSet('pc_installed','1');return}

  const css=document.createElement('style');
  css.textContent='#instPop{position:fixed;inset:0;z-index:9990;display:flex;align-items:flex-end;justify-content:center;background:rgba(5,8,12,.55);backdrop-filter:blur(2px);animation:ipFade .25s ease}'+
    '#instPop .ip{position:relative;width:100%;max-width:460px;max-height:88vh;overflow-y:auto;background:var(--panel,#111827);color:var(--text,#fff);border:1px solid color-mix(in srgb,var(--acc,#34e3a4) 40%,var(--line,#243044));border-bottom:0;border-radius:24px 24px 0 0;padding:22px 20px calc(18px + env(safe-area-inset-bottom));box-shadow:0 -14px 40px rgba(0,0,0,.45);animation:ipUp .32s cubic-bezier(.2,.9,.3,1.1);text-align:center}'+
    '@media(min-width:700px){#instPop{align-items:center}#instPop .ip{border-radius:24px;border-bottom:1px solid color-mix(in srgb,var(--acc,#34e3a4) 40%,var(--line,#243044))}}'+
    '#instPop .ip-x{position:absolute;top:10px;right:12px;width:36px;height:36px;border:0;border-radius:50%;background:transparent;color:var(--muted,#94a3b8);font-size:26px;line-height:1;cursor:pointer}'+
    '#instPop .ip-ic{width:74px;height:74px;border-radius:18px;box-shadow:0 8px 24px rgba(0,0,0,.35);margin:2px auto 12px;display:block}'+
    '#instPop h3{font-size:21px;font-weight:900;margin:0 0 6px}'+
    '#instPop .ip-sub{color:var(--muted,#94a3b8);font-size:14.5px;line-height:1.45;margin:0 0 14px}'+
    '#instPop .ip-pts{display:grid;gap:7px;text-align:left;margin:0 auto 16px;max-width:330px;font-size:14.5px}'+
    '#instPop .ip-pts div{display:flex;gap:10px;align-items:center}#instPop .ip-pts i{font-style:normal;font-size:19px;width:24px;text-align:center}'+
    '#instPop .ip-go{width:100%;border:0;border-radius:16px;padding:16px;font-size:18px;font-weight:900;color:#111;background:linear-gradient(90deg,#ffd43b,#ffb703);box-shadow:0 8px 24px rgba(255,190,0,.3);cursor:pointer;animation:ibpulse 1.8s ease-in-out infinite}'+
    '#instPop .ip-help{display:none;margin-top:14px;background:#fff;color:#1b1030;border-radius:16px;padding:14px 16px;text-align:left;font-size:14.5px;line-height:1.45}'+
    '#instPop .ip-help.open{display:block}#instPop .ip-help h4{font-size:16px;margin:0 0 8px}#instPop .ip-help ol{padding-left:22px;display:grid;gap:6px;margin:0}#instPop .ip-help b{color:#e5126b}'+
    '#instPop .ip-help .cp{margin-top:12px;width:100%;border:0;border-radius:12px;padding:11px;font-weight:800;font-size:14.5px;background:#1b1030;color:#fff;cursor:pointer}'+
    '#instPop .ip-row{display:flex;gap:10px;margin-top:12px}#instPop .ip-row button{flex:1;border:1px solid var(--line,#243044);background:transparent;color:var(--muted,#94a3b8);border-radius:12px;padding:11px 8px;font-size:14px;font-weight:700;cursor:pointer}'+
    '@keyframes ipUp{from{transform:translateY(100%)}to{transform:none}}@keyframes ipFade{from{opacity:0}to{opacity:1}}';
  document.head.appendChild(css);

  function html(){
    return '<div class="ip" role="dialog" aria-modal="true" aria-label="Installer l\'appli PronoClub">'+
      '<button class="ip-x" data-ip="x" aria-label="Fermer">×</button>'+
      '<img class="ip-ic" src="icons/icon-192.png" alt="">'+
      '<h3>Installe l\'appli PronoClub</h3>'+
      '<p class="ip-sub">Gratuite, sans téléchargement sur un store : 10 secondes et c\'est fait.</p>'+
      '<div class="ip-pts"><div><i>⚡</i><span>Plus rapide, <b>en plein écran</b></span></div><div><i>🔔</i><span><b>Notifications</b> quand tes paris sont gagnés</span></div><div><i>📲</i><span>L\'icône PronoClub sur ton écran d\'accueil</span></div></div>'+
      '<button class="ip-go" data-ip="go">📲 Installer l\'appli</button>'+
      '<div class="ip-help" id="ipHelp"></div>'+
      '<div class="ip-row"><button data-ip="later">Plus tard</button><button data-ip="have">✅ Je l\'ai déjà</button></div>'+
    '</div>';
  }
  function close(){if(!el)return;el.remove();el=null}
  function open(){
    if(el||lsGet('pc_installed')==='1'||standalone())return;
    el=document.createElement('div');el.id='instPop';el.innerHTML=html();document.body.appendChild(el);
    shown=true;lsSet('pc_ip_t',String(Date.now()));try{sessionStorage.setItem('pc_ip','1')}catch(e){}
    el.addEventListener('click',onClick);
  }
  function onClick(e){
    if(e.target===el){close();return}
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.lcopy){copyText(location.origin+'/?app');return}
    const a=b.dataset.ip;
    if(a==='x'||a==='later'){close();return}
    if(a==='have'){lsSet('pc_installed','1');close();toast('👍 Ouvre PronoClub depuis l\'icône sur ton écran d\'accueil');return}
    if(a==='go'){
      if(deferredPrompt&&!inApp){const p=deferredPrompt;p.prompt();p.userChoice.then(r=>{deferredPrompt=null;if(r&&r.outcome==='accepted'){lsSet('pc_installed','1');close()}}).catch(()=>{});return}
      if(inApp&&isAndroid){location.href='intent://'+location.host+location.pathname+'?app#Intent;scheme=https;package=com.android.chrome;end';return}
      const h=el.querySelector('#ipHelp');h.innerHTML=landingHelp();h.classList.add('open');h.scrollIntoView({behavior:'smooth',block:'nearest'});
    }
  }
  // autre fenêtre déjà ouverte (série du jour, connexion, page d'installation…) : on attend qu'elle se ferme
  function busy(){return !!document.querySelector('.modal.open,#landing.open,.cm-sh.open,#pxp,#fre,#tuto')||document.visibilityState!=='visible'}
  async function installee(){
    if(lsGet('pc_installed')==='1')return true;
    try{if(navigator.getInstalledRelatedApps){const r=await navigator.getInstalledRelatedApps();if(r&&r.length){lsSet('pc_installed','1');return true}}}catch(e){}
    return false;
  }
  async function tryOpen(){
    clearTimeout(timer);
    if(el||BOT)return;
    if(await installee())return;
    // tout nouveau joueur, première visite et aucun pari : on le laisse découvrir, la fenêtre viendra après son 1er pari
    try{if(firstVisit&&!(state.bets||[]).length){if(!waitBet){waitBet=setInterval(()=>{if((state.bets||[]).length){clearInterval(waitBet);start(4000)}},3000)}return}}catch(e){}
    // ordinateur : seulement si le navigateur sait installer l'appli (Chrome, Edge)
    if(!mobile&&!deferredPrompt)return;
    // la grande page d'installation est déjà affichée : pas besoin de la petite fenêtre en plus
    if(document.querySelector('#landing.open'))return;
    if(busy()){if(++tries<90)timer=setTimeout(tryOpen,1500);return}
    open();
  }
  function start(delay){tries=0;clearTimeout(timer);timer=setTimeout(tryOpen,delay)}

  if(BOT)return;
  // à chaque ouverture du site (nouvelle visite), ou si la dernière fenêtre date d'au moins 30 min
  let vu=null;try{vu=sessionStorage.getItem('pc_ip')}catch(e){}
  const due=!vu||Date.now()-(+lsGet('pc_ip_t')||0)>=REV;
  if(due)start(2500);
  // retour sur le site après 30 min ou plus (onglet resté ouvert en arrière-plan)
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden'){hiddenAt=Date.now();return}
    if(hiddenAt&&Date.now()-hiddenAt>=REV&&Date.now()-(+lsGet('pc_ip_t')||0)>=REV)start(1200);
  });
  window.addEventListener('appinstalled',()=>{lsSet('pc_installed','1');close()});
  // Chrome ne propose l'installation que si l'appli n'est pas installée : si l'invitation arrive, l'appli a été supprimée
  window.addEventListener('beforeinstallprompt',()=>{if(lsGet('pc_installed')==='1')lsSet('pc_installed',null);
    // ordinateur : l'invitation arrive parfois après le chargement
    if(!mobile&&due&&!el&&!shown)start(800)});
})();
