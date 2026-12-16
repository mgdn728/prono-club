/* PronoClub — messages en direct (Supabase Realtime, canaux « broadcast »).
   Quand quelqu'un envoie un message, il fait « toc toc » sur un canal ;
   les autres joueurs connectés rechargent aussitôt le chat.
   Si la connexion en direct ne marche pas, la vérification automatique
   toutes les quelques secondes continue comme avant : rien ne casse. */
(function(){
  const URL_WS=SB_URL.replace(/^http/,'ws')+'/realtime/v1/websocket?apikey='+encodeURIComponent(SB_KEY)+'&vsn=1.0.0';
  let ws=null,ref=0,hb=null,retry=0,want=false,openT=0;
  const joined={},pend={},waiters={};
  const nr=()=>String(++ref);
  const send=o=>{try{if(ws&&ws.readyState===1){ws.send(JSON.stringify(o));return true}}catch(e){}return false};
  function myTopic(){return session&&session.pseudo?'pc-mp-'+String(session.pseudo).toLowerCase():null}
  function join(t){
    if(joined[t]==='ok'||joined[t]==='wait')return;
    const r=nr();joined[t]='wait';pend[r]=t;
    send({topic:'realtime:'+t,event:'phx_join',payload:{config:{broadcast:{ack:false,self:false},presence:{key:''},private:false}},ref:r});
  }
  function onMsg(ev){
    let m;try{m=JSON.parse(ev.data)}catch(e){return}
    if(m.event==='phx_reply'&&pend[m.ref]){const t=pend[m.ref];delete pend[m.ref];
      joined[t]=m.payload&&m.payload.status==='ok'?'ok':'ko';
      (waiters[t]||[]).splice(0).forEach(f=>f(joined[t]==='ok'));return}
    if(m.event==='phx_close'||m.event==='phx_error'){const t=String(m.topic||'').replace(/^realtime:/,'');delete joined[t];return}
    if(m.event!=='broadcast'||!m.payload)return;
    const t=String(m.topic||'').replace(/^realtime:/,''),p=m.payload.payload||{};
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
    ws.onopen=()=>{retry=0;for(const k in joined)delete joined[k];join('pc-chat');const me=myTopic();if(me)join(me);
      clearInterval(hb);hb=setInterval(()=>send({topic:'phoenix',event:'heartbeat',payload:{},ref:nr()}),25000)};
    ws.onmessage=onMsg;
    ws.onclose=()=>{clearInterval(hb);ws=null;for(const k in joined)delete joined[k];later()};
    ws.onerror=()=>{try{ws&&ws.close()}catch(e){}};
  }
  function later(){if(!want)return;retry=Math.min(retry+1,6);setTimeout(connect,Math.min(60000,1500*2**retry))}
  function start(){want=true;connect()}
  function stop(){want=false;clearInterval(hb);try{ws&&ws.close()}catch(e){}ws=null}
  /* toc toc : on rejoint le canal si besoin, puis on envoie */
  window.rtPing=function(t,payload){
    if(!ws||ws.readyState!==1)return;
    const go=ok=>{if(ok)send({topic:'realtime:'+t,event:'broadcast',payload:{type:'broadcast',event:'msg',payload:payload||{}},ref:nr()})};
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
})();
