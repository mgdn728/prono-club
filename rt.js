/* PronoClub — messages en direct (Supabase Realtime, canaux « broadcast »).
   Quand quelqu'un envoie un message, il fait « toc toc » sur un canal ;
   les autres joueurs connectés rechargent aussitôt le chat.
   Si la connexion en direct ne marche pas, la vérification automatique
   toutes les quelques secondes continue comme avant : rien ne casse. */
(function(){
  const URL_WS=SB_URL.replace(/^http/,'ws')+'/realtime/v1/websocket?apikey='+encodeURIComponent(SB_KEY)+'&vsn=1.0.0';
  let ws=null,ref=0,hb=null,retry=0,want=false,openT=0;
  const joined={},pend={},waiters={},jref={};
  const LOG=window.__rtLog=[];const log=t=>{LOG.push(new Date().toLocaleTimeString('fr-FR')+' '+t);if(LOG.length>40)LOG.shift()};
  const nr=()=>String(++ref);
  const send=o=>{try{if(ws&&ws.readyState===1){ws.send(JSON.stringify(o));return true}}catch(e){}return false};
  function myTopic(){return session&&session.pseudo?'pc-mp-'+String(session.pseudo).toLowerCase():null}
  function join(t){
    if(joined[t]==='ok'||joined[t]==='wait')return;
    const r=nr();joined[t]='wait';pend[r]=t;jref[t]=r;
    send({topic:'realtime:'+t,join_ref:r,event:'phx_join',payload:{config:{broadcast:{ack:false,self:false},presence:{key:''},private:false}},ref:r});
  }
  function onMsg(ev){
    let m;try{m=JSON.parse(ev.data)}catch(e){return}
    if(m.event==='phx_reply'&&!pend[m.ref]&&m.payload&&m.payload.status&&m.payload.status!=='ok'){log('erreur '+String(m.topic||'')+' '+JSON.stringify(m.payload).slice(0,160))}
    if(m.event==='phx_reply'&&pend[m.ref]){const t=pend[m.ref];delete pend[m.ref];log('canal '+t+' : '+(m.payload&&m.payload.status)+(m.payload&&m.payload.status!=='ok'?' '+JSON.stringify(m.payload.response||{}).slice(0,160):''));
      joined[t]=m.payload&&m.payload.status==='ok'?'ok':'ko';
      (waiters[t]||[]).splice(0).forEach(f=>f(joined[t]==='ok'));return}
    if(m.event==='phx_close'||m.event==='phx_error'||m.event==='system'){log(m.event+' '+String(m.topic||'')+' '+JSON.stringify(m.payload||{}).slice(0,160));if(m.event==='system')return;const t=String(m.topic||'').replace(/^realtime:/,'');delete joined[t];return}
    if(m.event!=='broadcast'||!m.payload)return;
    const t=String(m.topic||'').replace(/^realtime:/,''),p=m.payload.payload||{};log('reçu sur '+t+(p.call?' (appel '+p.k+')':''));
    try{
      if(t==='pc-chat'){
        if(typeof chatSoon==='function'&&ui.tab==='chat')chatSoon();
        else if(typeof chatPoll==='function')chatPoll();
      }else if(t===myTopic()){
        if(p.call){if(typeof window.callSignal==='function')window.callSignal(p);return}
        const from=String(p.from||'').toLowerCase();
        if(typeof mp!=='undefined'&&mp.open&&mp.p&&mp.p.toLowerCase()===from&&typeof mpPoll==='function')mpPoll();
        else if(typeof loadAmis==='function')loadAmis();
      }
    }catch(e){}
  }
  function connect(){
    if(!want||ws)return;
    try{ws=new WebSocket(URL_WS)}catch(e){ws=null;later();return}
    openT=Date.now();
    ws.onopen=()=>{log('connecté');retry=0;for(const k in joined)delete joined[k];join('pc-chat');const me=myTopic();if(me)join(me);
      clearInterval(hb);hb=setInterval(()=>send({topic:'phoenix',event:'heartbeat',payload:{},ref:nr()}),25000)};
    ws.onmessage=onMsg;
    ws.onclose=e=>{log('fermé (code '+(e&&e.code)+(e&&e.reason?' '+e.reason:'')+')');clearInterval(hb);ws=null;for(const k in joined)delete joined[k];later()};
    ws.onerror=()=>{try{ws&&ws.close()}catch(e){}};
  }
  function later(){if(!want)return;retry=Math.min(retry+1,6);setTimeout(connect,Math.min(60000,1500*2**retry))}
  function start(){want=true;connect()}
  function stop(){want=false;clearInterval(hb);try{ws&&ws.close()}catch(e){}ws=null}
  /* toc toc : on rejoint le canal si besoin, puis on envoie */
  window.rtLog=log;
  window.rtEtat=()=>({ws:ws?['connexion','connecté','fermeture','fermé'][ws.readyState]:'aucun',moi:myTopic(),canaux:Object.assign({},joined),log:LOG.slice()});
  window.rtDiag=function(){const e=rtEtat();
    popup('<div class="pop-ic">📡</div><h3>Test du direct</h3><p><b>Connexion :</b> '+esc(e.ws)+'<br><b>Mon canal :</b> '+esc(e.moi||'-')+'<br><b>Canaux :</b> '+esc(JSON.stringify(e.canaux))+'</p><pre style="text-align:left;white-space:pre-wrap;font-size:11px;max-height:260px;overflow:auto;background:var(--bg2);padding:10px;border-radius:10px">'+esc(e.log.join(String.fromCharCode(10))||'(vide)')+'</pre><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Fermer</button></div>')};
  window.rtPing=function(t,payload){
    if(!ws||ws.readyState!==1){log('envoi impossible : pas connecté');return}
    const go=ok=>{log('envoi vers '+t+(ok?'':' refusé'));if(ok)send({topic:'realtime:'+t,join_ref:jref[t],event:'broadcast',payload:{type:'broadcast',event:'msg',payload:payload||{}},ref:nr()})};
    if(joined[t]==='ok')return go(true);
    (waiters[t]=waiters[t]||[]).push(go);join(t);
  };
  // se connecter quand l'onglet est visible, se déconnecter s'il est caché longtemps
  let hideT=null;
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible'){clearTimeout(hideT);start()}
    else{clearTimeout(hideT);hideT=setTimeout(stop,5*60*1000)}
  });
  // rejoindre son canal privé dès qu'on est connecté à son compte
  setInterval(()=>{const me=myTopic();if(ws&&ws.readyState===1&&me&&!joined[me])join(me)},5000);
  if('WebSocket' in window)start();
  try{if(/(^|[?&])direct\b/.test(window.__q0||location.search))setTimeout(()=>window.rtDiag(),4000)}catch(e){}
})();
