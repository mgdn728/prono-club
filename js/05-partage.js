/* PronoClub — Notifications, image du coupon, story du ticket gagnant. Fichier 5/10 de l'appli (ancien app.js, découpé le 24/12/2026 : même ordre, scripts classiques qui partagent leurs variables). */
/* ---------- Notifications ---------- */
const NPREFS=[['surv','🧟','Le Survivant','Rappel pour choisir ton équipe, résultats, gains'],['paris','🏁','Résultats de mes paris','Quand tous les matchs d\'un pari sont terminés'],['retour','🎁','Cadeaux de retour','Des pièces offertes si tu n\'es pas venu depuis 24 h ou plus'],['defi','🎯','Défi du jour','Le nouveau défi, vers 11 h'],['serie','🔥','Série en danger','Le soir, si vous n\'êtes pas encore venu'],['social','👥','Amis et ligues','Parrainage réussi, ligues, @mentions dans le chat'],['equipes','❤️','Mes équipes','1 h avant leurs matchs, et le résultat à la fin'],['debut','⏰','Mes matchs commencent','15 min avant le début des matchs de tes paris'],['direct','⚽','Mes paris en direct','Quand un but rend ton pari gagnant ou le met en danger']];
const NPROPRIO=[['proprio_comptes','👤','Nouveaux joueurs','Chaque nouveau compte créé'],['proprio_chat','💬','Messages du chat','Tous les messages, pour surveiller le salon']];
const isStandalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
function notifSupport(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
function notifOn(){return session&&lsGet('pc_notif')===session.pseudo&&notifSupport()&&Notification.permission==='granted'}
function b64u(k){const p='='.repeat((4-k.length%4)%4),b=atob((k+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))}
const tmo=(p,ms,msg)=>Promise.race([p,new Promise((_,ko)=>setTimeout(()=>ko(new Error(msg||'delai')),ms))]);
async function swReg(){const r=await Promise.race([navigator.serviceWorker.ready,new Promise(x=>setTimeout(()=>x(null),6000))]);if(!r)throw new Error('sw');return r}
async function openNotifs(){
  closeAuth();
  if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour recevoir des notifications.');return}
  if(!notifSupport()){
    if(isIOS&&!isStandalone())popup('<div class="pop-ic big">📲</div><h3>D\'abord, installez l\'appli</h3><p>Sur iPhone, les notifications marchent seulement avec l\'appli installée :<br>1. Touchez <b>Partager</b> (le carré avec la flèche) en bas de Safari.<br>2. Choisissez <b>« Sur l\'écran d\'accueil »</b>.<br>3. Ouvrez PronoClub <b>depuis la nouvelle icône</b>, puis revenez ici.</p><div class="pop-btns"><button class="pbtn" data-popclose="1">Compris</button></div>');
    else popup('<div class="pop-ic big">🔕</div><h3>Pas disponible ici</h3><p>Ce navigateur ne permet pas les notifications. Essayez avec Chrome, Firefox ou Edge (ou Safari sur iPhone, avec l\'appli installée).</p><div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>');
    return}
  ui.notif={loading:true};renderNotifPop();
  let sub=null,st=null;
  try{const reg=await swReg();sub=await tmo(reg.pushManager.getSubscription(),5000)}catch(e){}
  try{st=await tmo(rpc('notif_etat',{p_token:session.token,p_endpoint:sub?sub.endpoint:''}),10000)}
  catch(e){ui.notif={off:true};renderNotifPop();return}
  // déjà autorisé sur le téléphone mais pas (ou plus) abonné : on l'abonne tout seul, sans rien redemander
  if(Notification.permission==='granted'&&!(sub&&st&&st.abonne)&&lsGet('pc_notif_off')!==session.pseudo){
    await notifResync(true);
    try{const reg=await swReg();sub=await tmo(reg.pushManager.getSubscription(),5000);st=await tmo(rpc('notif_etat',{p_token:session.token,p_endpoint:sub?sub.endpoint:''}),10000)}catch(e){}
  }
  const def={};NPREFS.forEach(x=>def[x[0]]=true);if(st&&st.proprio)NPROPRIO.forEach(x=>def[x[0]]=true);
  const on=!!(sub&&st&&st.abonne&&Notification.permission==='granted');
  if(on)lsSet('pc_notif',session.pseudo);else if(lsGet('pc_notif')===session.pseudo)lsSet('pc_notif',null);
  ui.notif={sub,on,proprio:!!(st&&st.proprio),prefs:Object.assign(def,(st&&st.prefs)||{})};
  renderNotifPop();
}
function renderNotifPop(){
  const N=ui.notif||{};let h='<div class="pop-ic big">🔔</div><h3>Notifications</h3>';
  if(N.loading)h+=skel('rows',3);
  else if(N.off)h+='<p>Les notifications ne sont pas encore activées sur le serveur. Il faut terminer la mise en place dans Supabase.</p><div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>';
  else{
    const row=x=>'<label class="nrow"><span class="ni">'+x[1]+'</span><span class="nt"><b>'+x[2]+'</b><small>'+x[3]+'</small></span><input type="checkbox" class="sw" data-npref="'+x[0]+'"'+(N.prefs[x[0]]?' checked':'')+'></label>';
    h+='<p>'+(N.on?'✅ Activées sur ce téléphone. Choisissez ce que vous voulez recevoir :':'Soyez prévenu même quand l\'appli est fermée. Choisissez ce que vous voulez recevoir :')+'</p>'+
      '<div class="nlist">'+NPREFS.map(row).join('')+'<p class="ncalm">🌙 Jamais la nuit (de 23 h à 8 h) et 10 notifications par jour au maximum.</p>'+(N.proprio?'<div class="nsec">👑 Propriétaire du site</div>'+NPROPRIO.map(row).join(''):'')+'</div>'+
      (Notification.permission==='denied'?'<p class="nwarn">Les notifications sont bloquées pour ce site. Autorisez-les dans les réglages du navigateur (le cadenas à côté de l\'adresse), puis réessayez.</p>':'')+
      '<div class="pop-btns">'+(N.on?'<button class="pbtn ghost2" id="notifOff">Désactiver sur ce téléphone</button><button class="pbtn" id="notifTest">Tester</button>':'<button class="pbtn" id="notifOnBtn">🔔 Activer les notifications</button>')+'</div>';
  }
  const M=$('#popModal');
  if(M.classList.contains('open')&&$('#popBox').querySelector('.nbox')){$('#popBox .nbox').innerHTML=h;return}
  popQ.length=0;M.classList.remove('open');popup('<div class="nbox">'+h+'</div>');
}
async function notifResync(force){
  // Réenregistre en silence ce téléphone sur le serveur s'il a la permission mais n'y est plus abonné
  try{
    if(!session||!notifSupport()||Notification.permission!=='granted')return;
    const reg=await swReg();let sub=await tmo(reg.pushManager.getSubscription(),5000);
    if(lsGet('pc_notif_off')===session.pseudo)return; // le joueur a coupé les notifications dans l'appli
    const key=await rpc('notif_cle',{});if(!key)return;
    const k=b64u(key);
    if(sub&&sub.options&&sub.options.applicationServerKey){const a=new Uint8Array(sub.options.applicationServerKey);if(a.length!==k.length||a.some((x,i)=>x!==k[i])){await sub.unsubscribe();sub=null}}
    if(!sub)sub=await tmo(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k}),20000);
    const st=await rpc('notif_etat',{p_token:session.token,p_endpoint:sub.endpoint});
    if(st&&st.abonne){lsSet('pc_notif',session.pseudo);return}
    let prefs=null;try{prefs=JSON.parse(lsGet('pc_nprefs')||'null')}catch(_){}
    if(!prefs){prefs={};NPREFS.forEach(x=>prefs[x[0]]=true)}
    await rpc('notif_abonner',{p_token:session.token,p_sub:sub.toJSON(),p_prefs:prefs});
    lsSet('pc_notif',session.pseudo);
  }catch(e){}
}
setTimeout(()=>{if(session)notifResync()},5000);
function notifAsk(){
  // Une seule fois par joueur et par téléphone : proposer d'activer les notifications
  try{
    if(!session||!notifSupport()||Notification.permission!=='default')return;
    if(!(state.bets||[]).length)return;
    const k='pc_nask1_'+session.pseudo.toLowerCase();if(lsGet(k))return;lsSet(k,'1');
    popup('<div class="pop-ic big">🔔</div><h3>Active les notifications</h3><p>Sois prévenu quand <b>tes paris sont gagnés</b>, quand le <b>défi du jour</b> est disponible et quand ton équipe joue, même appli fermée.</p><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Plus tard</button><button class="pbtn" id="notifAskBtn">🔔 Activer</button></div>');
  }catch(e){}
}
setTimeout(notifAsk,7000);
async function notifSave(){
  const N=ui.notif;if(!N||!N.sub)return;
  lsSet('pc_nprefs',JSON.stringify(N.prefs));
  try{await rpc('notif_abonner',{p_token:session.token,p_sub:N.sub.toJSON(),p_prefs:N.prefs})}catch(e){toast('Réglage non enregistré, réessayez')}
}
function notifHelp(titre){
  // Explique comment autoriser les notifications depuis les réglages, selon l'appareil
  const app=isStandalone(),and=/android/i.test(navigator.userAgent);
  const steps=isIOS?'1. Ouvre les <b>Réglages</b> de l\'iPhone.<br>2. Touche <b>Notifications</b>, puis <b>PronoClub</b>.<br>3. Active <b>Autoriser les notifications</b>.<br>4. Reviens dans l\'appli et touche à nouveau « Activer ».'
    :and&&app?'Sur certains téléphones, la demande ne peut pas s\'afficher dans l\'appli. Le plus simple : <b>active-les une fois depuis Chrome</b>, ça marchera ensuite aussi dans l\'appli.<br><br>1. Touche le bouton ci-dessous : PronoClub s\'ouvre dans Chrome.<br>2. Touche <b>« Activer »</b>, puis <b>Autoriser</b> (ou la petite cloche 🔔 en haut, à côté de l\'adresse).<br>3. Reviens dans l\'appli : c\'est activé.'
    :and?'1. Touche le <b>cadenas</b> (ou les réglages) à gauche de l\'adresse du site.<br>2. Touche <b>Autorisations</b> puis <b>Notifications</b> → <b>Autoriser</b>.<br>3. Recharge la page et touche à nouveau « Activer ».'
    :'1. Clique sur le <b>cadenas</b> (ou la cloche barrée 🔔) à gauche de l\'adresse du site.<br>2. Mets <b>Notifications</b> sur <b>Autoriser</b>.<br>3. Recharge la page et clique à nouveau sur « Activer ».';
  popQ.length=0;$('#popModal').classList.remove('open');
  const diag='Code : '+(typeof Notification!=='undefined'?Notification.permission:'?')+' · '+(app?'appli':'navigateur')+' · '+(isIOS?'iOS':and?'Android':'autre');
  popup('<div class="pop-ic big">🔔</div><h3>'+(titre||'Autorise les notifications')+'</h3><p style="text-align:left">'+steps+'</p><div class="pop-btns">'+(and&&app?'<button class="pbtn ghost2" data-popclose="1">Plus tard</button><a class="pbtn" href="intent://prono-club.fr/?notif#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fprono-club.fr%2F%3Fnotif;end">🌐 Ouvrir dans Chrome</a>':'<button class="pbtn" data-popclose="1">OK</button>')+'</div><p style="font-size:10.5px;opacity:.55;margin-top:10px">'+diag+'</p>');
}
async function notifActiver(){
  const btn=$('#notifOnBtn')||$('#notifAskBtn');if(btn){btn.disabled=true;btn.textContent='⏳ Activation…'}
  try{
    // Chrome peut afficher la demande en tout petit (icône de cloche dans la barre d'adresse) : on aide le joueur
    const hint=setTimeout(()=>toast(isStandalone()?'👆 Une fenêtre du téléphone doit s\'ouvrir : touche « Autoriser »':'👆 Autorise les notifications : regarde en haut de l\'écran ou touche la petite cloche 🔔 dans la barre d\'adresse'),5000);
    let perm;try{perm=await tmo(Notification.requestPermission(),25000,'perm')}finally{clearTimeout(hint)}
    if(perm!=='granted'){if(btn){btn.disabled=false;btn.textContent='🔔 Activer'}notifHelp(perm==='denied'?'Les notifications sont bloquées':'Autorise les notifications');return}
    const key=await tmo(rpc('notif_cle',{}),10000);
    if(!key){toast('Le serveur de notifications n\'est pas encore prêt. Réessayez dans 2 minutes.');renderNotifPop();return}
    const reg=await swReg();
    let sub=await tmo(reg.pushManager.getSubscription(),5000);
    if(!sub)sub=await tmo(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)}),20000,'push');
    ui.notif.sub=sub;
    lsSet('pc_nprefs',JSON.stringify(ui.notif.prefs));
    const r=await tmo(rpc('notif_abonner',{p_token:session.token,p_sub:sub.toJSON(),p_prefs:ui.notif.prefs}),15000);
    ui.notif.on=true;lsSet('pc_notif',session.pseudo);lsSet('pc_notif_off',null);
    if(r&&r.proprio&&!ui.notif.proprio){ui.notif.proprio=true;NPROPRIO.forEach(x=>ui.notif.prefs[x[0]]=true);notifSave()}
    renderNotifPop();renderView();
    reg.showNotification('🔔 Notifications activées',{body:'Vous serez prévenu des résultats de vos paris et des défis du jour.',icon:'icons/icon-192.png',badge:'icons/favicon.png'});
  }catch(e){const m=String(e&&e.message||'');
    if(m==='push'){popQ.length=0;$('#popModal').classList.remove('open')}
    if(m==='push')popup('<div class="pop-ic big">📡</div><h3>Le navigateur ne répond pas</h3><p>Le service de notifications de ce navigateur ne répond pas. Essaie avec <b>Google Chrome</b> (ou Safari sur iPhone, avec l\'appli installée). Sur Brave ou Opera, active d\'abord les « services Google pour la messagerie push » dans les réglages.</p><div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>');
    else if(m==='perm')notifHelp('La demande ne s\'est pas affichée');
    else toast(m==='sw'?'L\'appli n\'est pas encore prête, recharge la page et réessaie':'Activation impossible, réessaie dans un instant');
    if(ui.notif)ui.notif.loading=false;if(m!=='push'&&m!=='perm')renderNotifPop()}
}
async function notifDesactiver(){
  const N=ui.notif;
  try{if(N.sub){await rpc('notif_desabonner',{p_token:session.token,p_endpoint:N.sub.endpoint});await N.sub.unsubscribe()}}catch(e){}
  ui.notif.on=false;ui.notif.sub=null;lsSet('pc_notif',null);lsSet('pc_notif_off',session.pseudo);renderNotifPop();renderView();toast('🔕 Notifications désactivées');
}
async function notifUnlinkOnLogout(tok){
  try{if(!notifSupport()||!tok)return;const reg=await swReg();const sub=await reg.pushManager.getSubscription();
    if(sub)await rpc('notif_desabonner',{p_token:tok,p_endpoint:sub.endpoint})}catch(e){}
  lsSet('pc_notif',null);
}

/* ---------- Image du coupon à partager ---------- */
function rr(x,X,Y,W,H,R){x.beginPath();x.moveTo(X+R,Y);x.arcTo(X+W,Y,X+W,Y+H,R);x.arcTo(X+W,Y+H,X,Y+H,R);x.arcTo(X,Y+H,X,Y,R);x.arcTo(X,Y,X+W,Y,R);x.closePath()}
function fitT(x,t,w){t=String(t);if(x.measureText(t).width<=w)return t;while(t.length>1&&x.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'}
function betImage(b){
  const W=1080,sels=b.sels.slice(0,6),rowH=132,cardH=60+sels.length*rowH+(b.sels.length>6?50:0)+170,H=Math.max(1350,360+cardH+260);
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#3A2E16');g.addColorStop(.42,'#14110C');g.addColorStop(1,'#080808');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.globalAlpha=.1;x.fillStyle='#E9C062';x.beginPath();x.arc(W-90,150,260,0,7);x.fill();x.beginPath();x.arc(60,H-140,240,0,7);x.fill();x.globalAlpha=1;
  const F='Archivo, Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  x.fillStyle='#fff';x.font='800 60px '+F;x.textBaseline='alphabetic';x.fillText('PRONO',70,125);{const w=x.measureText('PRONO').width;x.fillStyle='#E9C062';x.fillText('CLUB',70+w,125);x.fillStyle='#fff'};
  const won=b.status==='won',title=won?'PARI GAGNÉ ✅':b.status==='lost'?'MON PARI':'MON PARI 🔥';
  x.font='900 96px '+F;x.fillText(title,70,255);
  x.globalAlpha=.88;x.font='600 38px '+F;x.fillText(fitT(x,b.type+(session?' · par '+session.pseudo:''),W-140),72,315);x.globalAlpha=1;
  const cy=360+Math.max(0,(H-(360+cardH+260))/2);x.fillStyle='#1A1815';rr(x,50,cy,W-100,cardH,40);x.fill();x.strokeStyle='rgba(233,192,98,.5)';x.lineWidth=3;x.stroke();
  let y=cy+40;
  sels.forEach((s,i)=>{
    if(i){x.fillStyle='#2C2924';x.fillRect(90,y-10,W-180,3)}
    x.fillStyle='#A6A198';x.font='600 30px '+F;x.fillText(fitT(x,s.match,W-200),90,y+38);
    x.fillStyle='#ffffff';x.font='800 40px '+F;x.fillText(fitT(x,s.pick,W-380),90,y+92);
    x.fillStyle='#E9C062';x.font='900 44px '+F;x.textAlign='right';x.fillText(fo(oSel(s,b)),W-90,y+92);x.textAlign='left';
    y+=rowH;
  });
  if(b.sels.length>6){x.fillStyle='#A6A198';x.font='600 30px '+F;x.fillText('+ '+(b.sels.length-6)+' autres sélections',90,y+20);y+=50}
  const by=cy+cardH-170;x.fillStyle='#26221B';rr(x,80,by,W-160,130,28);x.fill();
  const col=(lbl,val,cx,color)=>{x.textAlign='center';x.fillStyle='#A6A198';x.font='700 28px '+F;x.fillText(lbl,cx,by+50);x.fillStyle=color;x.font='900 42px '+F;x.fillText(val,cx,by+102);x.textAlign='left'};
  col('Mise',nf(b.stake)+' 🪙',W*0.22,'#ffffff');col('Cote',fo(b.odds),W*0.5,'#E9C062');col(won?'Gagné':'Gain possible',nf(won?b.payout:b.stake*b.odds)+' '+bcur(b),W*0.78,'#F5D88C');
  x.fillStyle='#fff';x.textAlign='center';x.font='800 44px '+F;x.fillText('Parie gratuitement avec moi 👇',W/2,H-150);
  x.font='700 36px '+F;x.globalAlpha=.92;x.fillText(SITE().replace(/^https?:\/\//,'').replace(/\/$/,''),W/2,H-90);x.globalAlpha=1;x.textAlign='left';
  return new Promise(r=>c.toBlob(r,'image/png'));
}
/* ---------- Story « ticket gagnant » (1080×1920) ---------- */
function loadImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
async function storyImage(b){
  const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const F='Archivo, Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  const g=x.createLinearGradient(0,0,W*.4,H);g.addColorStop(0,'#0B0A08');g.addColorStop(.45,'#2B2110');g.addColorStop(1,'#080808');x.fillStyle=g;x.fillRect(0,0,W,H);
  const glow=(cx,cy,r,col)=>{const rg=x.createRadialGradient(cx,cy,0,cx,cy,r);rg.addColorStop(0,col);rg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=rg;x.fillRect(cx-r,cy-r,2*r,2*r)};
  glow(900,260,520,'rgba(255,200,60,.35)');glow(120,1650,560,'rgba(233,192,98,.28)');
  const cols=['#F5D88C','#E9C062','#B8862F','#FFF4D2','#ffffff'];
  for(let i=0;i<60;i++){const cx=i%2?40+(i*37)%170:870+(i*53)%180;x.save();x.translate(cx,(i*577)%1500+40);x.rotate(i);x.fillStyle=cols[i%5];x.globalAlpha=.75;x.fillRect(-9,-4,18+(i%4)*4,8);x.restore()}
  x.globalAlpha=1;
  const ic=await loadImg('icons/icon-192.png');
  if(ic){x.save();rr(x,70,90,96,96,24);x.clip();x.drawImage(ic,70,90,96,96);x.restore()}
  x.fillStyle='#fff';x.font='900 64px '+F;x.textBaseline='alphabetic';x.fillText('PRONO',186,160);{const w=x.measureText('PRONO').width;x.fillStyle='#E9C062';x.fillText('CLUB',186+w,160)}
  // tampon
  x.save();x.translate(W/2,400);x.rotate(-.06);
  {const m=x.createLinearGradient(-400,0,400,0);m.addColorStop(0,'#C8963A');m.addColorStop(.35,'#FFF4D2');m.addColorStop(.6,'#E9C062');m.addColorStop(1,'#A8762A');x.fillStyle=m}rr(x,-400,-110,800,200,40);x.fill();x.strokeStyle='#2b1700';x.lineWidth=5;rr(x,-388,-98,776,176,32);x.stroke();
  x.fillStyle='#2b1700';x.textAlign='center';x.font='900 72px '+F;x.fillText('TICKET GAGNANT',0,25);x.restore();
  x.textAlign='center';x.fillStyle='#fff';
  x.font='900 150px '+F;x.fillText('+'+nf(b.payout)+' '+bcur(b),W/2,690);
  x.globalAlpha=.9;x.font='700 46px '+F;x.fillText(b.type+' · cote ×'+fo(b.odds)+' · mise '+nf(b.stake)+' 🪙',W/2,770);x.globalAlpha=1;
  // carte des sélections
  const sels=b.sels.slice(0,6),rowH=150,more=b.sels.length>6?60:0,cardH=50+sels.length*rowH+more,cy=850;
  x.fillStyle='rgba(20,18,15,.94)';rr(x,60,cy,W-120,cardH,44);x.fill();x.strokeStyle='rgba(233,192,98,.55)';x.lineWidth=3;x.stroke();
  let y=cy+30;x.textAlign='left';
  sels.forEach((s,i)=>{const m=findMatch(s.matchId);
    if(i){x.fillStyle='#2C2924';x.fillRect(100,y,W-200,3)}
    x.fillStyle='#E9C062';x.beginPath();x.arc(140,y+75,34,0,7);x.fill();x.fillStyle='#191004';x.font='900 40px '+F;x.textAlign='center';x.fillText(s.void?'–':'✓',140,y+89);x.textAlign='left';
    x.fillStyle='#A6A198';x.font='600 32px '+F;x.fillText(fitT(x,s.match+(m&&m.s&&!s.void?' · '+m.s[0]+'-'+m.s[1]:''),W-330),200,y+60);
    x.fillStyle='#ffffff';x.font='800 44px '+F;x.fillText(fitT(x,s.pick,W-470),200,y+115);
    x.fillStyle='#E9C062';x.font='900 48px '+F;x.textAlign='right';x.fillText(fo(oSel(s,b)),W-100,y+115);x.textAlign='left';
    y+=rowH});
  if(more){x.fillStyle='#A6A198';x.font='700 32px '+F;x.fillText('+ '+(b.sels.length-6)+' autres sélections gagnées ✓',100,y+40)}
  // bas
  x.textAlign='center';x.fillStyle='#fff';
  const by=Math.max(cy+cardH+80,1500);
  x.font='900 60px '+F;x.fillText('À toi de jouer 👇',W/2,by);
  x.globalAlpha=.92;x.font='600 40px '+F;x.fillText('Paris sportifs 100 % gratuits entre potes',W/2,by+66);x.globalAlpha=1;
  const site=SITE().replace(/^https?:\/\//,'').replace(/index\.html$/,'').replace(/\/$/,'');
  x.font='800 42px '+F;const tw=Math.min(W-140,x.measureText(site).width+90);
  x.fillStyle='#E9C062';rr(x,(W-tw)/2,by+110,tw,96,48);x.fill();x.fillStyle='#191004';x.fillText(site,W/2,by+173);
  x.fillStyle='#fff';x.font='700 38px '+F;x.fillText((session?'Code ami : '+session.pseudo+' · ':'')+'@pronoclub_',W/2,by+275);
  x.textAlign='left';
  return new Promise(r=>c.toBlob(r,'image/png'));
}

async function shareBet(id){
  const b=state.bets.find(x=>x.id===id);if(!b)return;
  closePop();
  const won=b.status==='won',blob=won?await storyImage(b):await betImage(b);if(!blob){toast('Image impossible à créer');return}
  const url=SITE()+(session?'?p='+encodeURIComponent(session.pseudo):''),txt=(won?'Ticket gagnant sur PronoClub ✅ +'+nf(b.payout)+' '+bcur(b)+' ':'Mon pari sur PronoClub 🔥 ')+'Viens jouer gratuitement :';
  const file=new File([blob],won?'pronoclub-ticket-gagnant.png':'pronoclub-pari.png',{type:'image/png'});
  const canFile=!!(navigator.canShare&&navigator.canShare({files:[file]}));
  shareFile={file,txt,url};
  const u=URL.createObjectURL(blob);
  popup('<h3>'+(won?'📸 Ton ticket gagnant':'📤 Ton coupon')+'</h3><img class="prev'+(won?' story':'')+'" src="'+u+'" alt="Ticket">'+
    (won?'<p style="font-size:13px;margin:0 0 10px">Pour la story : touche <b>Partager</b>, choisis <b>Instagram</b> ou <b>TikTok</b>, puis <b>Story</b>. Tes amis verront le lien de l\'appli.</p>':'')+
    '<div class="pop-btns">'+(canFile?'<button class="pbtn" data-sharego="1">📲 Partager</button>':'')+'<a class="pbtn'+(canFile?' ghost2':'')+'" href="'+u+'" download="'+file.name+'">⬇️ Enregistrer l\'image</a><a class="pbtn wa" href="https://wa.me/?text='+encodeURIComponent(txt+' '+url)+'" target="_blank" rel="noopener">WhatsApp</a></div>');
}
let shareFile=null;
async function shareGo(){const f=shareFile;if(!f)return;try{await navigator.share({files:[f.file],text:f.txt+' '+f.url});track('share')}catch(e){if(!(e&&e.name==='AbortError'))toast('Partage impossible : enregistrez l\'image')}}
let winOffer=null;
function offerShare(){const b=state.bets.find(x=>x.id===winOffer);winOffer=null;if(!b)return;
  popup('<div class="pop-ic big">🎉</div><h3>Pari gagné !</h3><p>Tu remportes <b style="color:#1f7bff">+'+nf(b.payout)+' '+bcur(b)+'</b> avec une cote de <b>'+fo(b.odds)+'</b>.</p><p style="font-size:13px">Montre-le à tes potes en story Insta ou TikTok 👇</p><div class="pop-btns"><button class="pbtn" data-sharebet="'+b.id+'">📸 Partager mon ticket</button><button class="pbtn ghost2" data-popclose="1">Plus tard</button></div>')}

