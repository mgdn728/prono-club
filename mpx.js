/* PronoClub — messages privés : photos, appels (voix et vidéo), blocage, signalement.
   Tout est réservé aux amis acceptés. Les appels passent en direct d'un appareil à l'autre
   (WebRTC) : rien n'est enregistré. La « sonnerie » passe par les canaux en direct (rt.js). */
(function(){
  const FN=SB_URL+'/functions/v1/mp-media';
  const X={urls:{},asked:{}};window.mpx=X;
  const ERRP={pas_amis:'Vous n\'êtes plus amis.',trop_lourd:'Photo trop lourde.',format:'Format non accepté (JPEG ou WebP).',trop_photos:'Limite atteinte : 20 photos par jour.',session:ERR.session,vide:'Aucune photo choisie.'};
  try{AMI_ERR.bloque='Impossible : l\'un de vous a bloqué l\'autre.'}catch(e){}

  /* ---------- TEXTE : traces d'appel + signaler ---------- */
  const CALLRX=/^(📞|🎥) Appel/;
  window.mpText=function(m){
    const t=String(m.texte||'');
    if(CALLRX.test(t)){const rate=/sans réponse|refusé|manqué|échoué/.test(t),vid=t[0]!=='📞'&&/🎥/.test(t.slice(0,2));
      return '<div class="ct mp-call'+(rate?' rate':'')+'"><i>'+(vid?'<svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>')+'</i><span>'+esc(t.replace(/^(📞|🎥)\s*/,''))+'</span></div>'}
    return '<div class="ct">'+esc(t)+'</div>'+(!m.moi&&!/^🚫/.test(t)?'<button class="mp-rep2" data-mprep2="'+m.id+'">🚩 Signaler ce message</button>':'');
  };
  const RAISONS=[['harcelement','😡 Insultes ou harcèlement'],['sexuel','🔞 Contenu sexuel ou choquant'],['arnaque','💸 Arnaque ou spam'],['danger','⚠️ Il me met mal à l\'aise / danger'],['autre','📝 Autre']];
  function signalerMsg(id){
    popup('<div class="pop-ic">🚩</div><h3>Signaler ce message</h3><p>Pourquoi ? L\'équipe PronoClub va le vérifier. La personne ne saura pas que c\'est toi.</p><div class="rsn">'+RAISONS.map(r=>'<button class="pbtn ghost" data-mprsn="'+id+'|'+r[0]+'">'+r[1]+'</button>').join('')+'</div><p style="font-size:12px;margin-top:10px">Si tu te sens en danger, parles-en tout de suite à un adulte de confiance, ou appelle le <b>3018</b> (gratuit et anonyme).</p><button class="pbtn" data-popclose="1" style="width:100%;margin-top:8px">Annuler</button>');
  }
  async function envoyerSignal(id,raison){
    try{await rpc('mp_signaler',{p_token:session.token,p_id:+id,p_raison:raison});closePop();toast('Merci, le message a été signalé.');const m=mp.msgs.find(x=>x.id==id);if(m)m.signale=true;
      const el=document.querySelector('.mp-m[data-mid="'+id+'"]');if(el)el.classList.remove('sel')}
    catch(e){toast(e.code==='trop_signalements'?'Trop de signalements aujourd\'hui.':/mp_signaler|function/.test(e.message||'')?'Les signalements ne sont pas encore activés.':'Signalement impossible, réessayez.')}
  }
  /* ---------- ADMIN : menu des signalements ---------- */
  window.openSignalements=async function(){
    popup('<div class="pop-ic big">🚩</div><h3>Signalements</h3><div id="sigL" class="bug-l">'+skel('rows',3)+'</div><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Fermer</button></div>');
    let r;try{r=await rpc('admin_signalements',{p_token:session.token})}catch(e){const L=$('#sigL');if(L)L.innerHTML='<p>'+(/admin_signalements|function/.test(e.message||'')?'Les signalements ne sont pas encore activés dans Supabase.':'Impossible de charger.')+'</p>';return}
    const L=$('#sigL');if(!L)return;const R=Object.fromEntries(RAISONS.map(x=>[x[0],x[1]]));R.photo='📷 Photo';Object.assign(R,{spam:'💸 Spam ou arnaque',perso:'📵 Infos personnelles'});
    L.innerHTML=!r||!r.length?'<p>Aucun signalement pour le moment 👍</p>':r.map(s=>{const d=new Date(s.ts);
      return '<div class="bug-i'+(s.traite?'':' new')+'" id="sig'+s.id+'"><div class="bug-h"><b>'+esc(s.par||'?')+' → '+esc(s.contre||'?')+'</b><small>'+(s.source==='chat'?'💬 Salon · ':'')+d.getDate()+' '+MOIS[d.getMonth()]+' · '+hhmm(s.ts)+' · '+esc(R[s.raison]||s.raison||'')+(s.nb_contre>1?' · <b style="color:var(--bad)">'+s.nb_contre+' signalements contre lui</b>':'')+'</small></div>'+
        '<p>'+esc(s.extrait||'')+'</p><div class="sig-b">'+(s.traite?'<small>✓ Traité</small>':(s.visible?'<button class="bug-x" data-sigdo="'+s.id+'|1">🗑️ Effacer le message</button>':'')+'<button class="bug-x" data-sigdo="'+s.id+'|0">✓ Traité</button>')+'<button class="bug-x" data-prof="'+esc(s.contre||'')+'">Voir son profil</button></div></div>'}).join('');
  };
  async function traiter(id,eff,btn){btn.disabled=true;try{await rpc('admin_signalement_traiter',{p_token:session.token,p_id:+id,p_effacer:!!+eff});const el=$('#sig'+id);if(el){el.classList.remove('new');const b=el.querySelector('.sig-b');if(b)b.innerHTML='<small>✓ Traité'+(+eff?' · message effacé':'')+'</small>'}}catch(e){btn.disabled=false;toast('Action impossible')}}

  /* ---------- PHOTOS ---------- */
  window.mpPhoto=function(m){
    const u=X.urls[m.id];
    const img=u?'<img src="'+esc(u)+'" alt="Photo" loading="lazy" data-mpzoom="'+m.id+'">':'<span class="mp-phl">📷 Chargement…</span>';
    return '<div class="mp-ph">'+img+'</div>'+(!m.moi&&u?'<button class="mp-rep" data-mprep="'+m.id+'">🚩 Signaler</button>':'');
  };
  async function urls(){
    if(!mp.open||!session)return;
    const ids=mp.msgs.filter(m=>m.photo&&!X.urls[m.id]&&!X.asked[m.id]).map(m=>m.id).slice(-60);
    if(!ids.length)return;ids.forEach(i=>X.asked[i]=1);
    try{const r=await fetch(FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify({action:'urls',token:session.token,pseudo:mp.p,ids})});
      const j=await r.json();if(j&&j.urls){Object.assign(X.urls,j.urls);mpRender()}}catch(e){ids.forEach(i=>delete X.asked[i])}
  }
  const _render=mpRender;window.mpRender=mpRender=function(s){_render(s);setTimeout(urls,0)};
  // réduire la photo dans le navigateur avant l'envoi (max 1600 px, JPEG)
  function reduire(file){return new Promise((ok,ko)=>{
    const u=URL.createObjectURL(file),im=new Image();
    im.onload=()=>{const k=Math.min(1,1600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);
      c.toBlob(b=>b?ok(b):ko(new Error('format')),'image/jpeg',.82)};
    im.onerror=()=>{URL.revokeObjectURL(u);ko(new Error('format'))};im.src=u})}
  async function envoyerPhoto(file){
    const er=$('#mpErr');if(er)er.textContent='';
    if(!file||!/^image\//.test(file.type)){if(er)er.textContent='Choisis une photo.';return}
    const btn=$('#mpCam');if(btn){btn.disabled=true;btn.classList.add('wait')}
    try{let b=await reduire(file);if(b.size>2*1024*1024)throw new Error('trop_lourd');
      const fd=new FormData();fd.append('token',session.token);fd.append('pseudo',mp.p);fd.append('photo',b,'photo.jpg');
      const r=await fetch(FN,{method:'POST',headers:{apikey:SB_KEY},body:fd}),j=await r.json().catch(()=>({}));
      if(!r.ok||j.error)throw new Error(j.error||'erreur');
      if(j.url)X.urls[j.id]=j.url;if(!mp.msgs.some(x=>x.id===j.id))mp.msgs.push(j);mpRender(true);
      try{window.rtPing&&rtPing('pc-mp-'+String(mp.p).toLowerCase(),{from:session.pseudo})}catch(_){}
    }catch(e){const c=e.message;if(c==='session'){closeMp();logout(ERR.session);return}if(er)er.textContent=ERRP[c]||(c==='bloque'?AMI_ERR.bloque:'Envoi de la photo impossible, réessayez.')}
    if(btn){btn.disabled=false;btn.classList.remove('wait')}
  }

  /* ---------- en-tête de conversation : appels + menu ---------- */
  const _open=openMp;window.openMp=openMp=function(p){
    _open(p);if(!mp.open)return;
    const h=document.querySelector('#mpView .mp-h');
    if(h&&!h.querySelector('.mp-act'))h.insertAdjacentHTML('beforeend','<div class="mp-act"><button data-call="audio" aria-label="Appel vocal" title="Appel vocal"><svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg></button><button data-call="video" aria-label="Appel vidéo" title="Appel vidéo"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3z"/></svg></button><button data-mpmenu="1" aria-label="Options" title="Options"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="19" r="1.6"/></svg></button></div>');
    const f=$('#mpForm');
    if(f&&!$('#mpCam'))f.insertAdjacentHTML('afterbegin','<button type="button" class="mp-cam" id="mpCam" aria-label="Envoyer une photo"><svg viewBox="0 0 24 24"><path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg></button><input type="file" id="mpFile" accept="image/*" hidden>');
  };

  function menu(){
    const p=mp.p;
    popup('<div class="pop-ic">⚙️</div><h3>'+esc(p)+'</h3><p>Ces options ne concernent que cette conversation.</p>'+
      '<button class="pbtn ghost" data-mpblock="'+esc(p)+'" style="width:100%;margin-top:6px">🚫 Bloquer '+esc(p)+'</button>'+
      '<p style="font-size:12px;margin-top:10px">Bloquer retire '+esc(p)+' de vos amis : il ne pourra plus vous écrire, vous envoyer de photo ni vous appeler.</p>'+
      '<button class="pbtn" data-popclose="1" style="width:100%;margin-top:8px">Fermer</button>');
  }
  async function bloquer(p){
    if(!confirmer('Bloquer '+p+' ?'))return;
    try{await rpc('ami_bloquer',{p_token:session.token,p_pseudo:p});closePop();closeMp();toast('🚫 '+p+' est bloqué.');ui.amis=null;loadAmis();X.bloques=null}
    catch(e){toast(e.code==='session'?ERR.session:'Blocage impossible, réessayez.')}
  }
  function confirmer(t){try{return window.confirm(t)}catch(e){return true}}
  async function signaler(id){
    if(!confirmer('Signaler cette photo ? Elle sera supprimée tout de suite et l\'équipe PronoClub sera prévenue.'))return;
    try{const r=await fetch(FN,{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify({action:'signaler',token:session.token,id:+id})});
      if(!r.ok)throw 0;delete X.urls[id];const m=mp.msgs.find(x=>x.id==id);if(m){m.photo=false;m.texte='🚫 Photo signalée et supprimée'}mpRender();toast('Merci, la photo a été supprimée.')}
    catch(e){toast('Signalement impossible, réessayez.')}
  }
  function zoom(id){const u=X.urls[id];if(!u)return;
    const d=document.createElement('div');d.className='mp-zoom';d.innerHTML='<img src="'+esc(u)+'" alt="Photo"><button aria-label="Fermer">✕</button>';
    d.addEventListener('click',()=>d.remove());document.body.appendChild(d)}

  /* ---------- liste des joueurs bloqués (onglet Amis) ---------- */
  async function chargerBloques(){try{X.bloques=await rpc('mes_bloques',{p_token:session.token})||[]}catch(e){X.bloques=[]}if(ui.tab==='chat'&&ui.social==='amis')renderView()}
  const _amis=renderAmis;window.renderAmis=renderAmis=function(){
    let h=_amis();if(!session||!Array.isArray(ui.amis))return h;
    if(X.bloques==null){X.bloques=[];setTimeout(chargerBloques,0);return h}
    if(X.bloques.length)h+='<h3 class="day">Joueurs bloqués ('+X.bloques.length+')</h3><div class="am-list">'+X.bloques.map(b=>'<div class="am-row"><span class="am-who">'+pav(b.pseudo,null)+'<span><b>'+esc(b.pseudo)+'</b><small>bloqué</small></span></span><button class="ko" data-mpunblock="'+esc(b.pseudo)+'">Débloquer</button></div>').join('')+'</div>';
    return h};

  document.addEventListener('click',async e=>{
    const t=e.target.closest('[data-call],[data-mpmenu],[data-mpblock],[data-mprep],[data-mpzoom],#mpCam,[data-mpunblock],[data-callact],[data-mprep2],[data-mprsn],[data-sigdo]');
    if(!t){const cb=e.target.closest('#mpList .mp-m:not(.me) .cb');if(cb){const m=cb.parentNode,on=!m.classList.contains('sel');document.querySelectorAll('#mpList .mp-m.sel').forEach(z=>z.classList.remove('sel'));if(on)m.classList.add('sel')}return}
    if(t.dataset.mprep2){signalerMsg(t.dataset.mprep2);return}
    if(t.dataset.mprsn){const [i,r]=t.dataset.mprsn.split('|');envoyerSignal(i,r);return}
    if(t.dataset.sigdo){const [i,f]=t.dataset.sigdo.split('|');traiter(i,f,t);return}
    if(t.id==='mpCam'){$('#mpFile').click();return}
    if(t.dataset.call){C.appeler(mp.p,t.dataset.call==='video');return}
    if(t.dataset.mpmenu){menu();return}
    if(t.dataset.mpblock){bloquer(t.dataset.mpblock);return}
    if(t.dataset.mprep){signaler(t.dataset.mprep);return}
    if(t.dataset.mpzoom){zoom(t.dataset.mpzoom);return}
    if(t.dataset.mpunblock){try{await rpc('ami_debloquer',{p_token:session.token,p_pseudo:t.dataset.mpunblock});toast('Débloqué.');X.bloques=null;renderView()}catch(_){toast('Action impossible.')}return}
    if(t.dataset.callact)C.action(t.dataset.callact);
  });
  document.addEventListener('change',e=>{if(e.target.id==='mpFile'){const f=e.target.files&&e.target.files[0];e.target.value='';if(f)envoyerPhoto(f)}});

  /* ---------- APPELS (WebRTC) ---------- */
  const ICE=[{urls:['stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302']}];
  // serveurs relais (Cloudflare) pour la 4G/5G, demandés à la fonction « turn » ; sinon STUN seul
  let iceCache=null,iceT=0;
  async function iceServers(){
    if(iceCache&&Date.now()-iceT<12*3600e3)return iceCache;
    try{const r=await fetch(SB_URL+'/functions/v1/turn',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify({token:session.token})});
      const j=await r.json();if(r.ok&&Array.isArray(j.iceServers)&&j.iceServers.length){iceCache=j.iceServers.concat(ICE);iceT=Date.now();return iceCache}}catch(e){}
    return ICE}
  const C={st:null};window.pcCall=C;
  const topic=p=>'pc-mp-'+String(p).toLowerCase();
  // les signaux passent par la base (fiable) ET par le direct (plus rapide quand il marche)
  function sig(to,o){const p=Object.assign({from:session.pseudo,call:1},o);
    try{rtPing&&rtPing(topic(to),p)}catch(e){}
    const L=t=>{try{window.rtLog&&rtLog(t)}catch(_){}};
    rpc('appel_signal',{p_token:session.token,p_pseudo:to,p_data:p}).then(()=>{L('base : '+o.k+' envoyé à '+to);if(o.k==='pre')sonnerAmi(to,o.cid,o.video);if(o.k==='fin'||o.k==='refus')notifStop(to,o.cid)}).catch(e=>{L('base : ERREUR envoi '+o.k+' → '+(e.code||e.message||'?'));if(o.k==='offre'&&C.st&&/appel_signal|function/.test(e.message||''))etat('Appels pas encore activés')})}
  // notification qui sonne sur le téléphone de l'ami (même appli fermée)
  async function turnFn(body){try{const r=await fetch(SB_URL+'/functions/v1/turn',{method:'POST',headers:{'Content-Type':'application/json',apikey:SB_KEY},body:JSON.stringify(Object.assign({token:session.token},body))});return await r.json()}catch(e){return null}}
  function sonnerAmi(to,cid,video){let n=0;const go=async()=>{const s=C.st;if(!s||s.cid!==cid||s.debut)return;const r=await turnFn({action:'sonner',pseudo:to,cid,video:!!video});try{rtLog('notification d\'appel : '+(r&&r.n!=null?r.n+' appareil(s)':(r&&r.error)||'?'))}catch(_){}if(++n<8)setTimeout(go,6000)};go()}
  function notifStop(to,cid){turnFn({action:'stop',pseudo:to,cid})}
  // relève des signaux reçus (toutes les 2,5 s, 1 s pendant un appel)
  let sigApres=0,sigInit=false,sigT=null;const vus=new Set();
  let voulu=null;try{const q=new URLSearchParams(window.__q0||location.search);if(q.get('appel'))voulu={cid:q.get('appel'),de:q.get('de')||'',ok:q.get('ok')==='1'}}catch(e){}
  async function releve(){clearTimeout(sigT);
    if(session&&document.visibilityState==='visible'){
      try{const L=await rpc('appel_lire',{p_token:session.token,p_apres:sigApres})||[];
        if(!sigInit)try{window.rtLog&&rtLog('base : relève active')}catch(_){}
        for(const r of L){sigApres=Math.max(sigApres,r.id);if(!sigInit&&!(voulu&&r.data&&r.data.cid===voulu.cid))continue;const d=r.data||{};d.from=r.de;try{window.rtLog&&rtLog('base : reçu '+d.k+' de '+r.de)}catch(_){}window.callSignal(d)}
        sigInit=true}catch(e){try{window.rtLog&&rtLog('base : ERREUR relève → '+(e.code||e.message||'?'))}catch(_){}if(/appel_lire|function/.test(e.message||'')){sigT=setTimeout(releve,60000);return}}}
    sigT=setTimeout(releve,C.st?1000:2500)}
  setTimeout(releve,voulu?800:3000);
  function estAmi(p){const A=Array.isArray(ui.amis)?ui.amis:[];return A.some(a=>a.statut==='amis'&&a.pseudo.toLowerCase()===String(p).toLowerCase())}
  let ringT=null,ac=null;
  function sonner(on,sortant){clearInterval(ringT);try{navigator.vibrate&&navigator.vibrate(0)}catch(e){}
    if(!on)return;
    const bip=()=>{try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=sortant?425:660;g.gain.value=.0001;o.connect(g).connect(ac.destination);const n=ac.currentTime;g.gain.exponentialRampToValueAtTime(.12,n+.03);g.gain.exponentialRampToValueAtTime(.0001,n+(sortant?1:.7));o.start(n);o.stop(n+1.05)}catch(e){}
      if(!sortant)try{navigator.vibrate&&navigator.vibrate([400,200,400])}catch(e){}};
    bip();ringT=setInterval(bip,sortant?3000:1600)}
  function vue(){let v=document.getElementById('callView');if(!v){v=document.createElement('div');v.id='callView';v.className='callv';document.body.appendChild(v)}return v}
  function ecran(etat,texte){const s=C.st;if(!s)return;const v=vue();v.classList.add('open');v.classList.toggle('vid',!!s.video);
    const bts=etat==='entrant'?'<button class="c-ko" data-callact="refuser" aria-label="Refuser">✕</button><button class="c-ok" data-callact="accepter" aria-label="Accepter">'+(s.video?'🎥':'📞')+'</button>'
      :'<button class="c-ic'+(s.muet?' on':'')+'" data-callact="muet" aria-label="Micro">'+(s.muet?'🔇':'🎙️')+'</button>'+(s.video?'<button class="c-ic'+(s.camOff?' on':'')+'" data-callact="cam" aria-label="Caméra">'+(s.camOff?'🚫':'📷')+'</button>':'')+'<button class="c-ko" data-callact="raccrocher" aria-label="Raccrocher">✕</button>';
    v.innerHTML='<video id="cRem" autoplay playsinline></video><video id="cLoc" autoplay playsinline muted></video>'+
      '<div class="c-top">'+pav(s.p,null)+'<b>'+esc(s.p)+'</b><span id="cEtat">'+esc(texte||'')+'</span></div><div class="c-bar">'+bts+'</div>';
    const r=$('#cRem'),l=$('#cLoc');if(s.remote&&r)r.srcObject=s.remote;if(s.local&&l&&s.video)l.srcObject=s.local}
  function etat(t){const e=$('#cEtat');if(e)e.textContent=t}
  function duree(ms){const d=Math.max(1,Math.round(ms/1000)),h=Math.floor(d/3600),m=Math.floor(d%3600/60),s=d%60;return h?h+' h '+String(m).padStart(2,'0')+' min':m?m+' min '+String(s).padStart(2,'0')+' s':s+' s'}
  async function trace(s,issue){if(!s.sortant||s.trace)return;s.trace=1;
    const t=(s.video?'🎥 Appel vidéo':'📞 Appel vocal')+(s.debut?' · '+duree(Date.now()-s.debut):issue==='refus'?' refusé':' sans réponse');
    try{const m=await rpc('mp_envoyer',{p_token:session.token,p_pseudo:s.p,p_texte:t});try{rtPing&&rtPing(topic(s.p),{from:session.pseudo})}catch(_){}
      if(mp.open&&mp.p&&mp.p.toLowerCase()===s.p.toLowerCase()&&m&&!mp.msgs.some(x=>x.id===m.id)){mp.msgs.push(m);mpRender(true)}}catch(e){}}
  function fin(msg,envoyer){const s=C.st;if(!s)return;if(s.sortant&&!s.debut&&!envoyer)notifStop(s.p,s.cid);C.st=null;sonner(false);clearTimeout(s.to);clearInterval(s.chrono);
    trace(s,msg==='Appel refusé'?'refus':'');
    if(envoyer)sig(s.p,{k:'fin',cid:s.cid});
    try{s.pc&&s.pc.close()}catch(e){}try{s.local&&s.local.getTracks().forEach(t=>t.stop())}catch(e){}
    const v=document.getElementById('callView');if(v){etat(msg||'Appel terminé');setTimeout(()=>{if(!C.st)v.classList.remove('open')},msg?1600:300)}}
  async function media(video){return navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true},video:video?{facingMode:'user',width:{ideal:640},height:{ideal:480}}:false})}
  function collecte(pc){return new Promise(ok=>{if(pc.iceGatheringState==='complete')return ok();const t=setTimeout(ok,2000);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);ok()}})})}
  function propre(L){return (Array.isArray(L)?L:[]).map(x=>{const u=(Array.isArray(x.urls)?x.urls:[x.urls||x.url]).map(v=>{if(typeof v!=='string')return null;const m=v.trim().match(/^(stuns?|turns?):(?:\/\/)?([^?\s]+)(\?[^\s]*)?$/);if(!m)return null;const parts=m[2].split(':'),h=parts[0].replace(/^(turns?|stuns?):/,''),pt=parts.slice(1).filter(x=>/^\d+$/.test(x)).pop();return h?m[1]+':'+h+(pt?':'+pt:'')+(m[3]||''):null}).filter(Boolean);if(!u.length)return null;const o={urls:u};if(x.username)o.username=String(x.username);if(x.credential)o.credential=String(x.credential);return o}).filter(Boolean)}
  function creerPC(ice){const L=propre(ice);try{return new RTCPeerConnection({iceServers:L.length?L:ICE})}catch(e){try{rtLog('relais refusé ('+e.message+'), appel sans relais')}catch(_){}return new RTCPeerConnection({iceServers:ICE})}}
  function nouveauPC(s,ice){const pc=creerPC(ice||ICE);s.pc=pc;s.remote=new MediaStream();
    pc.ontrack=e=>{e.streams[0]?e.streams[0].getTracks().forEach(t=>s.remote.addTrack(t)):s.remote.addTrack(e.track);const r=$('#cRem');if(r&&r.srcObject!==s.remote)r.srcObject=s.remote};
    s.types=new Set();pc.onicecandidate=e=>{if(e.candidate&&e.candidate.type)s.types.add(e.candidate.type)};
    pc.onconnectionstatechange=()=>{const c=pc.connectionState;if(c==='connected'&&!s.debut){s.debut=Date.now();if(s.sortant)notifStop(s.p,s.cid);sonner(false);clearTimeout(s.to);s.chrono=setInterval(()=>{const d=Math.floor((Date.now()-s.debut)/1000);etat(String(Math.floor(d/60)).padStart(2,'0')+':'+String(d%60).padStart(2,'0'))},1000)}
      if(c==='failed'){console.warn('appel: échec, candidats locaux',[...(s.types||[])]);fin('Connexion impossible avec ce réseau',true)}if(c==='disconnected')etat('Connexion instable…')};
    s.local.getTracks().forEach(t=>pc.addTrack(t,s.local));return pc}
  C.appeler=async function(p,video){
    if(C.st){toast('Un appel est déjà en cours.');return}
    if(!estAmi(p)){toast('Les appels sont réservés à vos amis.');return}
    if(!window.RTCPeerConnection||!navigator.mediaDevices){toast('Votre navigateur ne permet pas les appels.');return}
    const s=C.st={p,video,cid:Math.random().toString(36).slice(2),sortant:true,pend:[]};
    sig(p,{k:'pre',cid:s.cid,video:!!video});
    ecran('sortant','Accès au '+(video?'micro et à la caméra':'micro')+'…');
    try{s.local=await media(video)}catch(e){C.st=null;vue().classList.remove('open');toast(video?'Autorisez le micro et la caméra pour appeler.':'Autorisez le micro pour appeler.');return}
    if(C.st!==s){s.local.getTracks().forEach(t=>t.stop());return}
    ecran('sortant','Appel en cours…');sonner(true,true);
    try{
      const ice=await iceServers();try{rtLog('relais : '+(ice.length>ICE.length?'oui':'non'))}catch(_){}
      const pc=nouveauPC(s,ice);const off=await pc.createOffer();await pc.setLocalDescription(off);await collecte(pc);if(C.st!==s)return;
      sig(p,{k:'offre',cid:s.cid,video:!!video,sdp:pc.localDescription.sdp});
    }catch(e){try{rtLog('ERREUR appel : '+(e&&e.message||e))}catch(_){}fin('Appel impossible',false);return}
    s.to=setTimeout(()=>{if(C.st!==s||s.debut)return;fin('Pas de réponse',true)},45000);
  };
  C.action=async function(a){const s=C.st;if(!s)return;
    if(a==='raccrocher'){fin('Appel terminé',true);return}
    if(a==='refuser'){sig(s.p,{k:'refus',cid:s.cid});fin('Appel refusé',false);return}
    if(a==='muet'){s.muet=!s.muet;s.local&&s.local.getAudioTracks().forEach(t=>t.enabled=!s.muet);ecran('en',$('#cEtat')?$('#cEtat').textContent:'');return}
    if(a==='cam'){s.camOff=!s.camOff;s.local&&s.local.getVideoTracks().forEach(t=>t.enabled=!s.camOff);ecran('en',$('#cEtat')?$('#cEtat').textContent:'');return}
    if(a==='accepter'){sonner(false);ecran('en','Connexion…');
      try{s.local=await media(s.video)}catch(e){sig(s.p,{k:'refus',cid:s.cid});fin(s.video?'Micro ou caméra refusés':'Micro refusé',false);return}
      if(C.st!==s){s.local.getTracks().forEach(t=>t.stop());return}
      let pc;try{pc=nouveauPC(s,await iceServers());await pc.setRemoteDescription({type:'offer',sdp:s.offre})}catch(e){try{rtLog('ERREUR réponse : '+(e&&e.message||e))}catch(_){}sig(s.p,{k:'refus',cid:s.cid});fin('Appel impossible',false);return}
      for(const c of s.pend.splice(0))try{await pc.addIceCandidate(c)}catch(e){}
      const ans=await pc.createAnswer();await pc.setLocalDescription(ans);await collecte(pc);if(C.st!==s)return;sig(s.p,{k:'reponse',cid:s.cid,sdp:pc.localDescription.sdp});ecran('en','Connexion…');
      const l=$('#cLoc');if(l&&s.video)l.srcObject=s.local}
  };
  // signaux reçus (appelé par rt.js)
  window.callSignal=async function(p){
    const from=String(p.from||''),k=p.k,cle=p.cid+'|'+k+'|'+(p.sdp?p.sdp.length:0);if(vus.has(cle))return;vus.add(cle);if(vus.size>200)vus.clear();
    if(k==='offre'){
      if(!session||!estAmi(from)){if(session&&!Array.isArray(ui.amis)){try{await loadAmis()}catch(e){}}if(!estAmi(from)){try{rtLog('appel ignoré : '+from+' pas dans mes amis')}catch(_){}return}}
      if(C.st){sig(from,{k:'occupe',cid:p.cid});return}
      if(typeof p.sdp!=='string'||p.sdp.length>20000)return;
      const s=C.st={p:from,video:!!p.video,cid:p.cid,sortant:false,offre:p.sdp,pend:[]};
      const a=Array.isArray(ui.amis)&&ui.amis.find(x=>x.pseudo.toLowerCase()===from.toLowerCase());if(a)s.p=a.pseudo;
      ecran('entrant',(s.video?'Appel vidéo':'Appel vocal')+' entrant…');sonner(true,false);
      if(voulu&&voulu.cid===p.cid){const ok=voulu.ok;voulu=null;if(ok)setTimeout(()=>{if(C.st===s&&!s.pc)C.action('accepter')},300)}
      s.to=setTimeout(()=>{if(C.st===s&&!s.pc)fin('Appel manqué',false)},45000);return}
    const s=C.st;if(!s||p.cid!==s.cid||from.toLowerCase()!==s.p.toLowerCase())return;
    if(k==='reponse'&&s.sortant&&s.pc){sonner(false);etat('Connexion…');try{await s.pc.setRemoteDescription({type:'answer',sdp:p.sdp});for(const c of s.pend.splice(0))try{await s.pc.addIceCandidate(c)}catch(e){}}catch(e){fin('Connexion impossible',true)}return}
    if(k==='ice'&&p.cand){if(s.pc&&s.pc.remoteDescription)try{await s.pc.addIceCandidate(p.cand)}catch(e){}else s.pend.push(p.cand);return}
    if(k==='refus'){fin('Appel refusé',false);return}
    if(k==='occupe'){fin(from+' est déjà en appel',false);return}
    if(k==='fin'){fin(s.debut?'Appel terminé':'Appel manqué',false)}
  };
  window.addEventListener('pagehide',()=>{if(C.st)fin('',true)});
})();
