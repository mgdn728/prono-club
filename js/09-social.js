/* PronoClub — Chat, poker, amis et messages privés. Fichier 9/10 de l'appli (ancien app.js, découpé le 24/12/2026 : même ordre, scripts classiques qui partagent leurs variables). */
/* ---------- Chat ---------- */
const chat={msgs:[],last:0,timer:null,state:'loading',sending:false};
const CHAT_ERR={trop_vite:'Doucement : attendez quelques secondes entre deux messages.',trop_long:'Message trop long (300 caractères maximum).',vide:'Écrivez un message.',session:ERR.session};
function chatSeen(){return +(lsGet('pc_chat_seen')||0)}
function chatUnread(){const me=session&&session.pseudo.toLowerCase(),s=chatSeen();return chat.msgs.filter(m=>m.id>s&&m.pseudo.toLowerCase()!==me).length}
function markChatSeen(){if(chat.last)lsSet('pc_chat_seen',String(chat.last));updateChatBadge()}
function updateChatBadge(){const n=ui.tab==='chat'?0:chatUnread(),b=document.getElementById('bnChat');if(b){b.textContent=n>9?'9+':(n||'');b.style.display=n?'':'none'}
  document.querySelectorAll('#nav button[data-tab="chat"]').forEach(x=>x.textContent=n?'Social ('+n+')':'Social')}
async function chatPoll(){
  try{const r=await rpc('chat_lire',{p_apres:chat.last});chat.state='ok';
    if(Array.isArray(r)&&r.length){chat.msgs=chat.msgs.concat(r).slice(-200);chat.last=r[r.length-1].id;
      if(ui.tab==='chat'&&ui.social==='chat'){renderChatList();rxLoad();if(document.visibilityState==='visible')markChatSeen()}}
    else if(ui.tab==='chat'&&ui.social==='chat'&&!document.getElementById('chatList').dataset.ready)renderChatList();
  }catch(e){chat.state=/function|404|PGRST/i.test(e.message||'')?'off':'err';if(ui.tab==='chat'&&ui.social==='chat')renderChatList()}
  updateChatBadge();
}
function chatSchedule(){clearTimeout(chat.timer);const fast=ui.tab==='chat'&&document.visibilityState==='visible';chat.timer=setTimeout(async()=>{await chatPoll();chatSchedule()},fast?4000:45000)}
function chatSoon(){clearTimeout(chat.timer);chatPoll().then(chatSchedule)}
function chatTime(t){const d=new Date(t),k=dkey(d);return (k===today()?'':d.toLocaleDateString((window.PC_LOC||'fr-FR'),{day:'numeric',month:'short'})+' ')+hhmm(t)}
function chatListHtml(){
  if(chat.state==='off')return '<div class="chat-empty">💬 Le chat n\'est pas encore activé.<br><small>Il faut ajouter la partie « chat » dans Supabase.</small></div>';
  if(chat.state==='loading'&&!chat.msgs.length)return skel('chat',6);
  if(!chat.msgs.length)return '<div class="chat-empty">👋 Aucun message pour l\'instant.<br>Lancez la discussion !</div>';
  const me=session&&session.pseudo.toLowerCase();let prev=null;
  return chat.msgs.map(m=>{const mine=m.pseudo.toLowerCase()===me,same=prev&&prev.pseudo===m.pseudo&&(new Date(m.cree_le)-new Date(prev.cree_le))<300000;prev=m;
    return '<div class="cm'+(mine?' me':'')+(same?' same':'')+'" data-cmid="'+m.id+'">'+(!mine&&!same?'<span class="cm-pf" data-prof="'+esc(m.pseudo)+'" role="button" title="Voir le profil">'+pav(m.pseudo,m.deco)+'</span>':'<span class="av-sp"></span>')+'<div class="cb">'+(!same?'<div class="cn">'+(mine?'Vous':'<span class="cm-pf" data-prof="'+esc(m.pseudo)+'" role="button" title="Voir le profil">'+pname(m.pseudo,m.deco)+'</span>')+' <small>'+chatTime(m.cree_le)+'</small></div>':'')+'<div class="ct">'+mention(m.texte)+'</div><div class="rx">'+rxHtml(m.id)+'</div></div></div>'}).join('')+(chat.state==='err'?'<div class="chat-empty small">Connexion perdue, nouvelle tentative…</div>':'');
}
function renderChatList(){
  const el=document.getElementById('chatList');if(!el)return;
  const atBottom=el.scrollHeight-el.scrollTop-el.clientHeight<80||!el.dataset.ready;
  el.innerHTML=chatListHtml();el.dataset.ready='1';
  if(atBottom)el.scrollTop=el.scrollHeight;
}
function renderSocial(){
  const b=(k,l)=>'<button data-social="'+k+'" class="'+(ui.social===k?'on':'')+'">'+l+'</button>';
  const nA=amiCount();const seg='<div class="seg social">'+b('chat','💬 Chat')+b('fil','📣 Fil')+b('experts','⭐ Experts')+b('board','🏆 Classement')+b('amis','🤝 Amis<span class="sb" id="amiBadge"'+(nA?'':' style="display:none"')+'>'+(nA>9?'9+':nA)+'</span>')+b('ligues','👥 Ligues')+'</div>';
  const follow='<div class="follow"><b>📲 Suis-nous</b>'+
    '<a class="ig" href="https://www.instagram.com/pronoclub_" target="_blank" rel="noopener">📸 Instagram</a>'+
    '<a class="dc" href="https://discord.gg/A2NCTC9xw" target="_blank" rel="noopener">💬 Discord</a></div>';
  if(ui.social==='fil')return seg+renderFil();
  if(ui.social==='experts')return seg+(window.plusExperts?plusExperts():'');
  if(ui.social==='board')return seg+follow+renderBoard();
  if(ui.social==='ligues')return seg+follow+renderLigues();
  if(ui.social==='amis')return seg+follow+renderAmis();
  setTimeout(()=>{renderChatList();markChatSeen();chatFit(true)},0);
  return seg+(innerWidth>900?follow:'')+'<div class="chat"><div class="chat-h"><b>💬 Le salon PronoClub</b><span>Discutez des matchs avec tous les joueurs</span></div>'+
    '<div class="chat-list" id="chatList"></div>'+
    (session?'<form class="chat-form" id="chatForm" autocomplete="off"><input id="chatIn" maxlength="300" placeholder="Votre message…" value="'+esc(ui.chatDraft)+'" enterkeyhint="send"><button type="submit" aria-label="Envoyer">➤</button></form><div class="err" id="chatErr"></div>'
      :'<div class="chat-login"><button class="btn" data-auth="login">Connectez-vous pour écrire</button></div>')+
    '<p class="chat-rules">Restez respectueux. Ne partagez jamais d\'informations personnelles (adresse, téléphone, mot de passe).</p></div>';
}
document.addEventListener('submit',async e=>{
  if(e.target.id!=='chatForm')return;
  e.preventDefault();
  if(!session){ui.authMode='login';openAuth();return}
  const inp=$('#chatIn'),txt=inp.value.trim(),er=$('#chatErr');
  if(!txt||chat.sending)return;
  chat.sending=true;er.textContent='';
  try{const m=await rpc('chat_envoyer',{p_token:session.token,p_texte:txt});try{window.rtPing&&rtPing('pc-chat',{})}catch(_){}
    inp.value='';ui.chatDraft='';
    await chatPoll();if(m&&!chat.msgs.some(x=>x.id===m.id)){chat.msgs.push(m);chat.last=Math.max(chat.last,m.id)}
    const el=document.getElementById('chatList');if(el)el.dataset.ready='';renderChatList();markChatSeen();chatFit(true);
  }catch(err){er.textContent=CHAT_ERR[err.code]||(/function|404|PGRST/i.test(err.message||'')?'Le chat n\'est pas encore activé.':'Envoi impossible, réessayez.');if(err.code==='session')logout(ERR.session)}
  chat.sending=false;inp.focus();
});
document.addEventListener('input',e=>{if(e.target.id==='chatIn')ui.chatDraft=e.target.value});
/* ---- Mentions @pseudo dans le chat + recherche de joueurs ---- */
const PSQ={cache:{},t:0};
async function psSearch(q){q=(q||'').trim();if(!session||!q)return [];const k=q.toLowerCase();if(PSQ.cache[k])return PSQ.cache[k];
  try{const r=await rpc('joueurs_chercher',{p_token:session.token,p_q:q});PSQ.cache[k]=Array.isArray(r)?r:[];return PSQ.cache[k]}catch(e){return null}}
function psLocal(q){const s=new Set(),me=(session&&session.pseudo||'').toLowerCase(),add=p=>{if(p&&p.toLowerCase()!==me&&p.toLowerCase().startsWith(q.toLowerCase()))s.add(p)};
  (chat.msgs||[]).slice().reverse().forEach(m=>add(m.pseudo));(Array.isArray(ui.amis)?ui.amis:[]).forEach(a=>add(a.pseudo));
  [ui.boards&&ui.boards.week,ui.boards&&ui.boards.all,ui.board].forEach(B=>{if(Array.isArray(B))B.forEach(r=>add(r.pseudo))});return [...s].slice(0,8)}
function mention(t){const me=(session&&session.pseudo||'').toLowerCase();
  return esc(t).replace(/(^|[\s(])@([A-Za-z0-9_.\-À-ÖØ-öø-ÿ]{2,24})/g,(a,pre,p)=>pre+'<b class="mention'+(p.toLowerCase()===me?' me':'')+'" data-prof="'+p+'" role="button">@'+p+'</b>')}
function acTok(inp){const v=inp.value,c=inp.selectionStart==null?v.length:inp.selectionStart,m=/(^|\s)@([^\s@]{0,24})$/.exec(v.slice(0,c));return m?{q:m[2],a:c-m[2].length-1,c}:null}
function acClose(){const b=document.getElementById('acBox');if(b)b.remove()}
function acShow(inp,list,tok){let b=document.getElementById('acBox');if(!list.length){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='acBox';b.className='ac-box'}const f=inp.closest('form')||inp.parentElement;if(b.parentElement!==f){f.style.position='relative';f.appendChild(b)}
  b.innerHTML=list.map((p,i)=>'<button type="button" class="ac-it'+(i?'':' on')+'" data-acp="'+esc(p)+'">'+pav(p)+'<span>'+esc(p).replace(new RegExp('^('+tok.q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','i'),'<b>$1</b>')+'</span></button>').join('');b._inp=inp}
async function acUpdate(inp){const tok=acTok(inp);if(!tok){acClose();return}
  const loc=psLocal(tok.q);acShow(inp,loc,tok);if(!tok.q)return;const id=++PSQ.t;await new Promise(r=>setTimeout(r,180));if(id!==PSQ.t)return;
  const r=await psSearch(tok.q);if(id!==PSQ.t||!r)return;const t2=acTok(inp);if(!t2||t2.q!==tok.q)return;
  const all=[...new Set(loc.concat(r.map(x=>x.pseudo)))].slice(0,8);acShow(inp,all,tok)}
function acPick(p){const b=document.getElementById('acBox'),inp=b&&b._inp;if(!inp)return;const tok=acTok(inp);if(!tok){acClose();return}
  const v=inp.value,nv=v.slice(0,tok.a)+'@'+p+' '+v.slice(tok.c);inp.value=nv;const pos=tok.a+p.length+2;try{inp.setSelectionRange(pos,pos)}catch(e){}
  if(inp.id==='chatIn')ui.chatDraft=nv;acClose();inp.focus()}
document.addEventListener('input',e=>{const t=e.target;if(t.id==='chatIn'||t.id==='mcxIn')acUpdate(t);if(t.id==='amiQ')amiSearch(t.value)});
document.addEventListener('keydown',e=>{const b=document.getElementById('acBox');if(!b||!b._inp||e.target!==b._inp)return;const it=[...b.querySelectorAll('.ac-it')],i=it.findIndex(x=>x.classList.contains('on'));
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const j=(i+(e.key==='ArrowDown'?1:-1)+it.length)%it.length;it.forEach((x,k)=>x.classList.toggle('on',k===j))}
  else if((e.key==='Enter'||e.key==='Tab')&&i>=0){e.preventDefault();e.stopPropagation();acPick(it[i].dataset.acp)}else if(e.key==='Escape')acClose()},true);
document.addEventListener('pointerdown',e=>{const it=e.target.closest&&e.target.closest('[data-acp]');if(it){e.preventDefault();acPick(it.dataset.acp);return}if(!e.target.closest||!e.target.closest('#acBox'))setTimeout(()=>{const b=document.getElementById('acBox');if(b&&document.activeElement!==b._inp)acClose()},0)});
document.addEventListener('submit',()=>acClose(),true);
/* ---- Réactions sur les messages du chat ---- */
const RX_E=['👍','😂','🔥','❤️','😮','😢'];chat.rx={};chat.rxOff=false;let rxT=0;
function rxHtml(id){const L=chat.rx[id]||[];return L.map(r=>'<button class="rx-c'+(r.moi?' moi':'')+'" data-rx="'+id+'|'+r.e+'">'+r.e+'<b>'+r.n+'</b></button>').join('')}
function rxPaint(ids){(ids||Object.keys(chat.rx)).forEach(id=>{const el=document.querySelector('[data-cmid="'+id+'"] .rx');if(el)el.innerHTML=rxHtml(id)})}
function rxSet(list,ids){ids.forEach(id=>{chat.rx[id]=[]});(list||[]).forEach(r=>{(chat.rx[r.m]=chat.rx[r.m]||[]).push({e:r.e,n:r.n,moi:!!r.moi})});rxPaint(ids.map(String))}
async function rxLoad(){if(chat.rxOff||!chat.msgs.length||document.visibilityState!=='visible')return;const ids=chat.msgs.slice(-60).map(m=>m.id);
  try{const r=await rpc('chat_reactions_lire',{p_token:session?session.token:null,p_ids:ids});rxSet(r,ids)}catch(e){if(/function|404|PGRST/i.test(e.message||''))chat.rxOff=true}}
async function rxToggle(id,e){if(!session){ui.authMode='signup';openAuth('Créez un compte pour réagir aux messages.');return}
  rxClose();const L=chat.rx[id]=chat.rx[id]||[],had=L.find(x=>x.moi);// affichage immédiat
  if(had){had.n--;had.moi=false}if(!had||had.e!==e){const x=L.find(y=>y.e===e);if(x){x.n++;x.moi=true}else L.push({e,n:1,moi:true})}
  chat.rx[id]=L.filter(x=>x.n>0);rxPaint([String(id)]);bjSnd&&bjSnd('tick');
  try{const r=await rpc('chat_reagir',{p_token:session.token,p_msg:+id,p_emoji:e});rxSet(r,[+id]);try{window.rtPing&&rtPing('pc-chat',{})}catch(_){}}
  catch(err){if(/function|404|PGRST/i.test(err.message||'')){chat.rxOff=true;toast('Les réactions ne sont pas encore activées.')}else toast('Impossible de réagir pour le moment.');rxLoad()}}
function rxClose(){const p=document.getElementById('rxPick');if(p)p.remove()}
function rxOpen(cm){rxClose();if(chat.rxOff){toast('Les réactions ne sont pas encore activées.');return}const id=cm.dataset.cmid,b=cm.querySelector('.cb');if(!b)return;
  const p=document.createElement('div');p.id='rxPick';p.className='rx-pick'+(cm.classList.contains('me')?' me':'');const mine=(chat.rx[id]||[]).find(x=>x.moi);
  p.innerHTML=RX_E.map(e=>'<button class="'+(mine&&mine.e===e?'on':'')+'" data-rxp="'+id+'|'+e+'">'+e+'</button>').join('');b.appendChild(p);try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}}
document.addEventListener('click',e=>{const t=e.target;
  const c=t.closest&&t.closest('[data-rx],[data-rxp]');if(c){e.stopPropagation();const v=(c.dataset.rx||c.dataset.rxp).split('|');rxToggle(v[0],v[1]);return}
  if(document.getElementById('rxPick')&&!(t.closest&&t.closest('#rxPick'))){rxClose();if(!(t.closest&&t.closest('#chatList .cm .cb')))return}
  const cb=t.closest&&t.closest('#chatList .cm .cb');if(cb&&!t.closest('[data-prof],a,button')){const cm=cb.closest('.cm');if(cm&&cm.dataset.cmid){if(document.getElementById('rxPick')&&document.getElementById('rxPick').parentElement===cb){rxClose();return}rxOpen(cm)}}},true);
setInterval(()=>{if(ui.tab==='chat'&&ui.social==='chat')rxLoad()},6000);
/* recherche d'amis par pseudo */
let amiQt=0;
async function amiSearch(q){const box=document.getElementById('amiRes');if(!box)return;q=(q||'').trim();ui.amiQ=q;if(!q){box.innerHTML='';return}
  const id=++amiQt;box.innerHTML='<div class="am-sr-i">Recherche…</div>';await new Promise(r=>setTimeout(r,220));if(id!==amiQt)return;
  const r=await psSearch(q);if(id!==amiQt)return;
  if(r==null){box.innerHTML='<div class="am-sr-i">La recherche n\'est pas encore activée.</div>';return}
  if(!r.length){box.innerHTML='<div class="am-sr-i">Aucun joueur trouvé pour « '+esc(q)+' ».</div>';return}
  box.innerHTML=r.map(x=>'<div class="am-sr"><span class="am-sr-p" data-prof="'+esc(x.pseudo)+'" role="button">'+pav(x.pseudo)+'<b>'+esc(x.pseudo)+'</b></span>'+
    (x.ami==='amis'?'<em>Ami ✓</em>':x.ami==='envoyee'?'<em>Demande envoyée</em>':x.ami==='recue'?'<button class="go" data-amiok="'+esc(x.pseudo)+'">Accepter</button>':'<button class="go" data-amiadd="'+esc(x.pseudo)+'">＋ Ajouter</button>')+'</div>').join('')}
function amiSearchHtml(){return '<div class="am-search"><input id="amiQ" type="search" placeholder="🔎 Chercher un joueur par pseudo…" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24" value="'+esc(ui.amiQ||'')+'"><div id="amiRes"></div></div>'}

/* Chat : tient dans l'écran (onglets visibles, même clavier ouvert) */
function chatFit(bottom){
  const L=document.getElementById('chatList');if(!L||ui.tab!=='chat'||ui.social!=='chat')return;
  socFs();if(document.documentElement.classList.contains('soc-fs')){L.style.height='';const atB0=L.scrollHeight-L.scrollTop-L.clientHeight<80;if(atB0||bottom)L.scrollTop=L.scrollHeight;return}
  if(innerWidth>900){L.style.height='';return}
  const vv=window.visualViewport,vh=vv?vv.height:innerHeight,kb=vv?innerHeight-vv.height>120:false;
  try{window.scrollTo(0,0);document.body.scrollTop=0;document.documentElement.scrollTop=0}catch(e){}
  const atB=L.scrollHeight-L.scrollTop-L.clientHeight<80;
  const f=document.getElementById('chatForm'),ce=document.getElementById('chatErr'),fh=(f?f.offsetHeight:70)+(ce&&ce.textContent?ce.offsetHeight:0),nav=document.querySelector('.bnav');
  const top=L.getBoundingClientRect().top,low=kb?6:((nav?nav.offsetHeight:70)+10);
  L.style.height=Math.max(120,Math.floor(vh-top-fh-low))+'px';
  if(atB||bottom)L.scrollTop=L.scrollHeight}
/* Social en plein écran sur téléphone : onglets toujours visibles, contenu qui défile dessous, chat collé au clavier */
function socFs(){const R=document.documentElement,on=typeof ui!=='undefined'&&ui.tab==='chat'&&innerWidth<=900;
  if(!on&&!R.classList.contains('soc-fs')&&!R.classList.contains('kb'))return;
  R.classList.toggle('soc-fs',on);R.classList.toggle('soc-chat',on&&ui.social==='chat');
  if(!on){R.classList.remove('kb');return}
  const vv=window.visualViewport,vh=vv?vv.height:innerHeight,kb=vv?innerHeight-vv.height>120:false,h=document.querySelector('header'),n=document.getElementById('bnav');
  R.classList.toggle('kb',kb);
  R.style.setProperty('--vvt',(vv?Math.max(0,vv.offsetTop):0)+'px');R.style.setProperty('--vvh',vh+'px');
  R.style.setProperty('--hh',(h?h.offsetHeight:60)+'px');R.style.setProperty('--bnh',(kb||!n?0:n.offsetHeight)+'px')}
function segFix(){const g=document.querySelector('#view .seg.social');if(!g)return;
  const o=g.querySelector('button.on'),k=ui.social,chg=window.__segK!==k;window.__segK=k;
  if(chg){const v=document.getElementById('view');v.classList.add('sub-new');clearTimeout(window.__subT);window.__subT=setTimeout(()=>v.classList.remove('sub-new'),260)}
  g.scrollLeft=window.__segL||0;
  if(o){const gr=g.getBoundingClientRect(),or=o.getBoundingClientRect(),vis=or.left>=gr.left+4&&or.right<=gr.right-4;
    if(!vis||chg){const t=Math.max(0,Math.min(g.scrollWidth-g.clientWidth,g.scrollLeft+(or.left-gr.left)-(gr.width-or.width)/2));
      if(Math.abs(t-g.scrollLeft)>4){window.__segL=t;if(chg&&vis)g.scrollTo({left:t,behavior:'smooth'});else g.scrollLeft=t}}}
  if(!g.dataset.sl){g.dataset.sl='1';g.addEventListener('scroll',()=>{if(!g.isConnected)return;window.__segL=g.scrollLeft},{passive:true})}}
(()=>{const o=renderView;renderView=function(){const r=o.apply(this,arguments);try{socFs();segFix()}catch(e){}return r}})();
(()=>{let t2;const g2=()=>{clearTimeout(t2);t2=setTimeout(socFs,40)};window.addEventListener('resize',g2);if(window.visualViewport){visualViewport.addEventListener('resize',g2);visualViewport.addEventListener('scroll',g2)}})();
(()=>{let t;const go=()=>{clearTimeout(t);t=setTimeout(()=>chatFit(),60)};
  window.addEventListener('resize',go);if(window.visualViewport){visualViewport.addEventListener('resize',go);visualViewport.addEventListener('scroll',go)}
  document.addEventListener('focusin',e=>{if(e.target.id==='chatIn'){setTimeout(()=>chatFit(true),250);setTimeout(()=>chatFit(true),600)}});
  document.addEventListener('focusout',e=>{if(e.target.id==='chatIn')setTimeout(()=>chatFit(),250)})})();

function openLigue(code){ui.ligue=code||null;ui.ligueBoard=null;if(code&&session)loadLigueBoard(code);if(ui.ligues==null)loadLigues()}
function confirmLeave(){try{return window.confirm('Quitter cette ligue ?')}catch(e){return true}}
document.addEventListener('submit',async e=>{
  const id=e.target.id;if(id!=='lgCreate'&&id!=='lgJoin')return;
  e.preventDefault();if(!session)return;
  const er=$('#lgErr'),btn=e.target.querySelector('button');er.textContent='';btn.disabled=true;
  try{
    if(id==='lgCreate'){const r=await rpc('ligue_creer',{p_token:session.token,p_nom:$('#lgName').value});ui.ligues=null;await loadLigues();openLigue(r.code);renderView();shareLigue(r.code,r.nom)}
    else{const r=await rpc('ligue_rejoindre',{p_token:session.token,p_code:$('#lgCode').value});ui.ligues=null;await loadLigues();openLigue(r.code);renderView();toast('👥 Bienvenue dans « '+r.nom+' » !')}
  }catch(err){er.textContent=LG_ERR[err.code]||(isMissingFn(err)?'Les ligues ne sont pas encore activées.':'Impossible pour le moment, réessayez.');btn.disabled=false}
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chatSoon()});

let profOpen=false,profSeq=0;
const mp={open:false,p:null,deco:null,msgs:[],last:0,timer:null,sending:false,seq:0};
function profHero(p,deco,tags){return '<div class="pf-hero"><div class="pf-bar"><button class="pf-back" data-ovback="1" aria-label="Retour">←</button><span>Profil</span><i style="width:44px"></i></div><div class="pf-ava">'+pav(p,deco)+'</div><h2 class="pf-name">'+pname(p,{c:deco&&deco.c})+'</h2><div class="pf-tags">'+(tags||'')+'</div></div>'}
function ovLock(){document.body.classList.toggle('pf-lock',profOpen||mp.open||!!ui.gmOpen||(typeof pk!=='undefined'&&pk.open))}
function ovPush(k){try{history.pushState({ov:k},'')}catch(e){}}
function ovBack(){if(history.state&&history.state.ov)history.back();else ovCloseTop()}
function ovCloseTop(){if(mp.open)closeMp();else if(profOpen)closeProfil();else if(ui.gmOpen)gmClose()}
function closeProfil(){if(!profOpen)return;profOpen=false;profSeq++;$('#profView').classList.remove('open');ovLock()}
function profRank(p){
  const lp=p.toLowerCase(),f=(b,k)=>{if(!Array.isArray(b))return 0;const rows=b.slice().sort((x,y)=>(y[k]||0)-(x[k]||0)||(y.diamants||0)-(x.diamants||0));return rows.findIndex(r=>r.pseudo.toLowerCase()===lp)+1};
  const a=f(ui.boards.all,'diamants'),w=f(ui.boards.week,'hebdo');
  return (a?'<span class="pf-rk">🏆 '+a+(a===1?'er':'e')+' au général</span>':'')+(w?'<span>📅 '+w+(w===1?'er':'e')+' cette semaine</span>':'');
}
async function openProfil(p){
  const V=$('#profView'),B=$('#profBox'),seq=++profSeq;
  B.innerHTML=profHero(p,null,'')+'<div class="pf-skel" style="margin-top:-44px;position:relative;z-index:2"></div><div class="pf-skel"></div><div class="pf-skel"></div>';
  if(!profOpen){profOpen=true;V.classList.add('open');ovLock();ovPush('prof')}
  ui.profP=p;ui.amiEtat=null;
  V.scrollTop=0;
  let r;
  const etatP=session&&p.toLowerCase()!==session.pseudo.toLowerCase()?rpc('ami_etat',{p_token:session.token,p_pseudo:p}).catch(e=>/function|PGRST2|schema cache/i.test(e.message||'')?'off':'err'):Promise.resolve(session?'moi':'invite');
  const repP=rpc('reputation_de',{p_pseudo:p}).catch(()=>null);
  try{r=await rpc('profil',{p_pseudo:p})}
  catch(e){if(seq!==profSeq)return;const off=/function|PGRST2|schema cache/i.test(e.message||'');
    B.innerHTML=profHero(p,null,'')+'<div class="pf-state"><b>'+(off?'🛠️':'📡')+'</b>'+(off?'Les profils ne sont pas encore disponibles.':'Impossible de charger ce profil pour le moment.<br>Vérifiez votre connexion et réessayez.')+'</div>'+pfMenu(p);return}
  if(seq!==profSeq)return;
  if(!r){B.innerHTML=profHero(p,null,'')+'<div class="pf-state"><b>👻</b>Ce joueur n\'existe plus.</div>';return}
  const g=r.gagnes||0,l=r.perdus||0,fin=g+l,taux=fin?Math.round(g*100/fin):0,n=r.serie||0;
  const me=session&&r.pseudo.toLowerCase()===session.pseudo.toLowerCase();
  const since=r.depuis?new Date(r.depuis).toLocaleDateString((window.PC_LOC||'fr-FR'),{month:'long',year:'numeric'}):'';
  const deco=r.deco||{};
  const tags=(deco.t?'<span>'+esc(deco.t)+'</span>':'')+(me?'<span>C\'est vous</span>':'')+profRank(r.pseudo)+(since?'<span>Membre depuis '+since+'</span>':'');
  const row=(v,lbl)=>'<div><b>'+v+'</b><small>'+lbl+'</small></div>';
  let coins=me?state.coins:null;if(!me){try{const c=await rpc('pieces_de',{p_pseudo:r.pseudo});if(typeof c==='number')coins=c}catch(e){}if(seq!==profSeq)return}
  const key='<div class="pf-key'+(coins!=null?' k4':'')+'">'+(coins!=null?'<div><i>🪙</i><b>'+nf(coins)+'</b><small>pièces aujourd\'hui</small></div>':'')+'<div><i>💎</i><b>'+nf(r.diamants||0)+'</b><small>diamants gagnés</small></div><div><i>🔥</i><b>'+n+'</b><small>jour'+(n>1?'s':'')+' de série</small></div><div><i>🎯</i><b>'+(fin?taux+' %':'–')+'</b><small>de réussite</small></div></div>';
  const bilan='<div class="pf-sec"><h4>Bilan des paris</h4>'+
    (fin?'<div class="pf-ratio"><i class="w" style="flex:'+g+'"></i><i class="l" style="flex:'+l+'"></i></div><div class="pf-leg"><span class="w">'+nf(g)+' gagné'+(g>1?'s':'')+'</span><span class="l">'+nf(l)+' perdu'+(l>1?'s':'')+'</span></div>':'<p class="pf-note" style="margin:0 0 12px">Aucun pari terminé pour l\'instant.</p>')+
    '<div class="pf-rows">'+row(nf(r.total||0),'paris joués')+row(nf(r.en_cours||0),'en cours')+row(r.meilleure_cote?fo(Number(r.meilleure_cote)):'–','meilleure cote gagnée')+row(nf(r.hebdo||0)+' 💎','gagnés cette semaine')+(r.gains!=null?row(nf(r.gains)+' 💎','gagnés au total'):'')+(r.gains!=null&&g?row(nf(r.gains/g)+' 💎','gain moyen par pari gagné'):'')+'</div></div>';
  const fm=Array.isArray(r.forme)?r.forme.slice(0,5):null; // 5 derniers : 10 cases ne tiennent pas sur un téléphone
  const forme=fm&&fm.length?'<div class="pf-sec"><h4>Forme récente</h4><div class="pf-form">'+fm.map(x=>x==='won'?'<span class="w" title="Gagné">G</span>':x==='lost'?'<span class="l" title="Perdu">P</span>':'<span class="v" title="Annulé">A</span>').join('')+'</div><p class="pf-note">Ses '+fm.length+' derniers paris terminés, du plus récent au plus ancien.</p></div>':'';
  const serie='<div class="pf-sec"><h4>Série de connexion</h4>'+streakDots(n)+'<p class="pf-note">'+(n?(n>=7?'Série au maximum : +700 pièces de bonus chaque jour.':'Connecté '+n+' jour'+(n>1?'s':'')+' de suite.'):'Pas de série en cours.')+'</p></div>';
  const dn=Array.isArray(r.derniers)?r.derniers:null;
  const dern=dn&&dn.length?'<div class="pf-sec"><h4>Derniers paris</h4><div class="pf-bets">'+dn.map(b=>{const st=b.status,cl=st==='won'?'w':st==='lost'?'l':st==='pending'?'p':'v';
    return '<div class="pf-bet"><b>'+esc(b.match||b.type||'Pari')+'</b><em class="'+cl+'">'+(st==='won'?'+'+nf(b.payout||0)+' '+bcur(b):st==='lost'?'Perdu':st==='pending'?'⏳ En attente':'Annulé')+'</em><small>'+[b.type&&b.type!==b.match?esc(b.type):'',b.odds?'cote '+fo(Number(b.odds)):'',b.stake?'mise '+nf(b.stake)+' 💎':'',st==='pending'&&b.stake&&b.odds?'gain possible '+nf(b.stake*b.odds)+' 💎':''].filter(Boolean).join(' · ')+'</small>'+(b.pick?'<span class="pk">Pronostic : '+esc(b.pick)+(st==='pending'&&b.ko&&+b.ko>Date.now()?' · '+new Date(+b.ko).toLocaleDateString((window.PC_LOC||'fr-FR'),{weekday:'short',day:'numeric',month:'short'})+' '+hhmm(+b.ko):'')+'</span>':'')+'</div>'}).join('')+'</div></div>':'';
  ui.amiEtat=await etatP;if(seq!==profSeq)return;
  const rpv=await repP;if(seq!==profSeq)return;
  B.innerHTML=profHero(r.pseudo,deco,tags)+key+repCard(rpv)+(window.plusProfil?plusProfil(r.pseudo,rpv,me):'')+(me?pfMine()+pfProg():lvBadgesHtml(deco&&deco.l,deco&&deco.g))+'<div id="pfAct">'+profActions()+'</div>'+bilan+pfPro(r.pro)+forme+serie+dern+pfMenu(r.pseudo);
}
window.addEventListener('popstate',()=>ovCloseTop());

/* ---------- Poker face à face (Texas Hold'em, le gagnant prend tout) ---------- */
const pk={open:false,id:null,v:null,seq:-1,timer:null,busy:false,raise:null,invId:null,sent:null,seen:new Set(),leftAt:0,left:0,ended:false,claiming:false,polling:false,watch:null};
const PK_ERR={session:ERR.session,soi_meme:'Impossible de se défier soi-même.',mise_invalide:'La mise doit être entre 50 et 100 000 pièces.',deja_en_jeu:'Vous avez déjà un défi ou une partie en cours.',adv_occupe:'Ce joueur est déjà en partie ou a un défi en attente.',pas_assez:'Vous n\'avez pas assez de pièces.',resync:'Rechargez l\'appli puis réessayez.',plus_dispo:'Ce défi n\'est plus disponible.',joueur_inconnu:'Ce joueur n\'existe plus.',pas_ton_tour:'Ce n\'est pas votre tour.',relance_min:'Relance trop petite.',action_invalide:'Action impossible.'};
const pkOff=e=>/function|PGRST2|schema cache/i.test(e&&e.message||'');
function pkErr(e){return PK_ERR[e&&e.code]||(pkOff(e)?'Le poker n\'est pas encore activé.':'Action impossible, réessayez.')}
const PK_RK='23456789TJQKA',PK_SU={s:'♠',h:'♥',d:'♦',c:'♣'};
const PK_ONE={14:'As',13:'Roi',12:'Dame',11:'Valet'},PK_MANY={14:'As',13:'Rois',12:'Dames',11:'Valets'};
const pkRv=c=>PK_RK.indexOf(c[0])+2,pkOne=v=>PK_ONE[v]||String(v),pkMany=v=>PK_MANY[v]||String(v);
function pkEval5(h){
  let r=h.map(pkRv).sort((a,b)=>b-a);const fl=h.every(c=>c[1]===h[0][1]);let st=false,hi=0;
  if(new Set(r).size===5){if(r[0]-r[4]===4){st=true;hi=r[0]}else if(r.join()==='14,5,4,3,2'){st=true;hi=5}}
  const cnt={};r.forEach(v=>cnt[v]=(cnt[v]||0)+1);
  const g=Object.keys(cnt).map(Number).sort((a,b)=>cnt[b]-cnt[a]||b-a),n=g.map(v=>cnt[v]);
  const cat=st&&fl?8:n[0]===4?7:n[0]===3&&n[1]===2?6:fl?5:st?4:n[0]===3?3:n[0]===2&&n[1]===2?2:n[0]===2?1:0;
  let s=cat;if(st)return{cat,g:[hi],s:s*759375+hi*50625};
  for(let i=0;i<5;i++)s=s*15+(g[i]||0);return{cat,g,s}}
function pkBest(cs){
  if(!cs||cs.length<2)return null;
  if(cs.length<5){const r=cs.map(pkRv).sort((a,b)=>b-a);return r[0]===r[1]?{cat:1,g:[r[0]]}:{cat:0,g:r}}
  let best=null;const n=cs.length;
  const rec=(i,h)=>{if(h.length===5){const e=pkEval5(h);if(!best||e.s>best.s)best=e;return}if(i>=n||h.length+n-i<5)return;rec(i+1,h.concat([cs[i]]));rec(i+1,h)};
  rec(0,[]);return best}
function pkName(e){if(!e)return '';const g=e.g;
  return e.cat===8?(g[0]===14?'Quinte flush royale':'Quinte flush '+pkHi(g[0]))
   :e.cat===7?'Carré '+(g[0]===14?'d\'As':'de '+pkMany(g[0])):e.cat===6?'Full aux '+pkMany(g[0])+' par les '+pkMany(g[1])
   :e.cat===5?'Couleur '+pkHi(g[0]):e.cat===4?'Quinte '+pkHi(g[0]):e.cat===3?'Brelan '+(g[0]===14?'d\'As':'de '+pkMany(g[0]))
   :e.cat===2?'Double paire '+pkMany(g[0])+' et '+pkMany(g[1]):e.cat===1?'Paire '+(g[0]===14?'d\'As':'de '+pkMany(g[0])):'Hauteur '+pkOne(g[0])}
function pkHi(v){return v===14?'à l\'As':v===12?'à la Dame':v===13?'au Roi':v===11?'au Valet':'au '+v}
const PK_CAT=['hauteur','paire','double paire','brelan','quinte','couleur','full','carré','quinte flush'];
function pkCard(c,cls){
  if(!c)return '<div class="pkc back '+(cls||'')+'"><span>P</span></div>';
  const fresh=!pk.seen.has(c);if(fresh)pk.seen.add(c);
  const red=c[1]==='h'||c[1]==='d',r=c[0]==='T'?'10':c[0],s=PK_SU[c[1]];
  return '<div class="pkc'+(red?' red':'')+(fresh?' in':'')+' '+(cls||'')+'"><b>'+r+'</b><i>'+s+'</i><em>'+s+'</em></div>'}
function pkChips(n){return '<span class="pk-bet"><u></u>'+nf(n)+'</span>'}
async function pkFlush(){clearTimeout(saveTimer);state.updated=Date.now();await rpc('sauver',{p_token:session.token,p_etat:state})}

/* Défier un joueur */
function pkInviteOpen(p){
  if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer au poker.');return}
  const c=state.coins,q=[100,250,500,1000].filter(v=>v<=c);
  popup('<div class="pop-ic big">🃏</div><h3>Défier '+esc(p)+' au poker</h3><p>Texas Hold\'em en face à face. Vous misez chacun la même somme et <b>le gagnant prend tout</b>.<br>Vous avez <b>'+nf(c)+' pièces</b>.</p>'+
    '<div class="gift-q">'+q.map(v=>'<button data-giftq="'+v+'">'+nf(v)+'</button>').join('')+(c>=50?'<button data-giftq="'+Math.min(c,100000)+'">Max</button>':'')+'</div>'+
    '<input id="giftN" class="gift-in" type="number" inputmode="numeric" min="50" step="50" placeholder="Mise de chaque joueur">'+
    '<div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="pkSend" data-to="'+esc(p)+'"'+(c<50?' disabled':'')+'>Envoyer le défi</button><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>'+
    '<p style="font-size:12px;margin-top:10px;color:var(--muted)">Mise minimum : 50 pièces. Si le joueur refuse ou ne répond pas en 2 minutes, votre mise vous est rendue.</p>')}
async function pkSendInvite(btn){
  if(pk.busy)return;const p=btn.dataset.to,er=$('#giftErr'),n=Math.floor(+($('#giftN')||{}).value||0);
  if(n<50){er.textContent='Choisissez au moins 50 pièces.';return}
  if(n>state.coins){er.textContent='Vous n\'avez que '+nf(state.coins)+' pièces.';return}
  pk.busy=true;btn.disabled=true;btn.textContent='Envoi…';er.textContent='';
  try{await pkFlush();const r=await rpc('poker_inviter',{p_token:session.token,p_pseudo:p,p_mise:n});
    state.coins=typeof r.pieces==='number'?r.pieces:Math.max(0,state.coins-n);save();renderAll();
    pk.sent={id:r.id,a:p,mise:n};closePop();if(profOpen)ovBack();pkWaitPop();pkWatch()}
  catch(e){if(e.code==='session'){closePop();logout(ERR.session)}else{er.textContent=pkErr(e);btn.disabled=false;btn.textContent='Envoyer le défi'}}
  pk.busy=false}
function pkWaitPop(){const s=pk.sent;if(!s)return;
  popup('<div id="pkWaitPop"><div class="pop-ic big">⏳</div><h3>Défi envoyé à '+esc(s.a)+'</h3><p>Mise : <b>'+nf(s.mise)+' pièces</b> chacun.<br>En attente de sa réponse (2 minutes maximum)…</p><div class="pk-wait"><i></i></div><div class="pop-btns"><button class="pbtn ghost2" id="pkCancel">Annuler le défi</button></div></div>')}
function pkWatch(){clearInterval(pk.watch);pk.watch=setInterval(pkPoll,2500)}
async function pkCancel(){const s=pk.sent;if(!s)return;try{await rpc('poker_annuler',{p_token:session.token,p_id:s.id})}catch(e){}pkPoll()}
async function pkPoll(){
  if(!session||!synced||pk.polling||pk.open)return;pk.polling=true;
  try{const r=await rpc('poker_moi',{p_token:session.token});
    if(r){
      if(r.partie){clearInterval(pk.watch);pk.watch=null;pk.sent=null;if($('#pkWaitPop')||$('#pkInvPop'))closePop();pkOpen(r.partie)}
      else{
        if(pk.sent&&!r.envoye){clearInterval(pk.watch);pk.watch=null;pk.sent=null;if($('#pkWaitPop'))closePop()}
        if(!pk.sent&&r.envoye){pk.sent=r.envoye;if(!pk.watch)pkWatch()}
        const inv=(r.recus||[])[0];
        if(inv&&pk.invId!==inv.id){pk.invId=inv.id;bjSnd('chip');
          popup('<div id="pkInvPop" data-id="'+inv.id+'"><div class="pop-ic big">🃏</div><h3>'+esc(inv.de)+' vous défie au poker</h3><p>Mise : <b>'+nf(inv.mise)+' pièces</b> chacun.<br>Le gagnant remporte <b>'+nf(inv.mise*2)+' pièces</b>.</p><div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="pkYes" data-id="'+inv.id+'" data-mise="'+inv.mise+'">Accepter</button><button class="pbtn ghost2" id="pkNo" data-id="'+inv.id+'">Refuser</button></div></div>')}
        if(!inv){const el=$('#pkInvPop');if(el){closePop();toast('Le défi a été annulé')}pk.invId=null}
        if(r.a_encaisser)pkClaim();
      }}}
  catch(e){}
  pk.polling=false}
async function pkAnswer(btn,ok){
  if(pk.busy)return;const id=+btn.dataset.id,er=$('#giftErr');
  if(ok&&+btn.dataset.mise>state.coins){er.textContent='Il vous faut '+nf(+btn.dataset.mise)+' pièces (vous en avez '+nf(state.coins)+').';return}
  pk.busy=true;btn.disabled=true;
  try{if(ok)await pkFlush();const r=await rpc('poker_repondre',{p_token:session.token,p_id:id,p_ok:ok});
    if(ok){if(typeof r.pieces==='number'){state.coins=r.pieces;save();renderAll()}closePop();pkOpen(id)}else closePop()}
  catch(e){if(e.code==='session'){closePop();logout(ERR.session)}else if(e.code==='plus_dispo'){closePop();toast(PK_ERR.plus_dispo)}else{er.textContent=pkErr(e);btn.disabled=false}}
  pk.busy=false}
async function pkClaim(quiet){
  if(!session||!synced||pk.claiming)return;pk.claiming=true;
  try{const r=await rpc('poker_encaisser',{p_token:session.token});
    if(Array.isArray(r)&&r.length){const tot=r.reduce((a,x)=>a+(x.gain||0),0);state.coins+=tot;save();clearTimeout(saveTimer);pushRemote();renderAll();
      if(!quiet)for(const x of r){
        if(x.statut==='refusee')toast('🃏 '+x.adv+' a refusé votre défi : mise rendue');
        else if(x.statut==='expiree')toast('🃏 '+x.adv+' n\'a pas répondu : mise rendue');
        else if(x.statut==='finie'&&!pk.open)celebrate('🏆','Poker gagné','Vous remportez <b>'+nf(x.gain)+' pièces</b> contre <b>'+esc(x.adv)+'</b>.')}}}
  catch(e){}
  pk.claiming=false}

/* Table de jeu */
function pkOpen(id){
  if(pk.open&&pk.id===id)return;
  pk.open=true;pk.id=id;pk.v=null;pk.seq=-1;pk.raise=null;pk.ended=false;pk.seen=new Set();
  $('#pkView').classList.add('open');ovLock();
  $('#pkBox').innerHTML='<div class="pk-load">🃏<br>Installation à la table…</div>';
  pkTick();clearInterval(pk.timer);pk.timer=setInterval(pkTick,1300)}
function pkClose(){pk.open=false;clearInterval(pk.timer);pk.timer=null;pk.id=null;pk.v=null;$('#pkView').classList.remove('open');ovLock();renderAll()}
let pkTicking=false;
async function pkTick(){
  if(!pk.open||pkTicking||pk.ended)return;pkTicking=true;const id=pk.id;
  try{const r=await rpc('poker_etat',{p_token:session.token,p_id:id,p_seq:pk.seq});
    if(pk.open&&pk.id===id&&r){
      if(r.pareil){pk.left=r.reste;pk.leftAt=Date.now()}
      else pkSet(r)}}
  catch(e){if(e.code==='session'){pkClose();logout(ERR.session)}else if(e.code==='partie_inconnue'){pkClose()}}
  pkTicking=false}
function pkSet(v){
  const old=pk.v;pk.v=v;pk.seq=v.seq;pk.left=v.reste;pk.leftAt=Date.now();
  if(!old||old.main!==v.main||old.phase!==v.phase||old.tour!==v.tour)pk.raise=null;
  if(old&&old.main===v.main&&(old.mise_adv!==v.mise_adv||old.pot!==v.pot))bjSnd('chip');
  if(v.tapis.some(c=>!pk.seen.has(c))||(!old||old.main!==v.main))bjSnd('card');
  if(v.res&&(!old||!old.res)){bjSnd(v.res.g==='moi'?'win':v.res.g==='adv'?'lose':'push');if(v.res.g==='moi')winFx()}
  if(v.statut==='finie'&&!pk.ended){pk.ended=true;if(v.gagnant==='moi')track('poker');clearInterval(pk.timer);pk.timer=null;pkClaim(true)}
  pkRender()}
function pkRender(){
  const v=pk.v;if(!v)return;const B=$('#pkBox');
  const fin=v.phase==='fin',my=v.tour==='moi'&&!fin&&v.statut==='en_cours',toCall=Math.max(0,v.mise_adv-v.mise_tour);
  const mine=pkBest((v.cartes||[]).concat(v.tapis||[])),advH=v.cartes_adv?pkBest(v.cartes_adv.concat(v.tapis||[])):null;
  const dealer='<span class="pk-d" title="Donneur">D</span>';
  let msg='';
  if(v.res){const r=v.res;
    msg=r.couche==='moi'?'Vous vous couchez. '+esc(v.adv)+' gagne '+nf(r.pot)+' 🪙':r.couche==='adv'?esc(v.adv)+' se couche. Vous gagnez '+nf(r.pot)+' 🪙'
      :r.g==='x'?'Égalité : le pot est partagé':r.g==='moi'?'Vous gagnez '+nf(r.pot)+' 🪙 avec '+pkName(mine):esc(v.adv)+' gagne '+nf(r.pot)+' 🪙 avec '+pkName(advH)}
  const board=[0,1,2,3,4].map(i=>v.tapis[i]?pkCard(v.tapis[i]):'<div class="pkc slot"></div>').join('');
  const seatAdv='<div class="pk-seat adv'+(v.tour==='adv'&&!fin?' turn':'')+(v.res&&v.res.g==='adv'?' win':'')+'">'+
    '<div class="pk-who">'+pav(v.adv,v.deco)+'<span><b>'+esc(v.adv)+'</b><small>🪙 '+nf(v.jetons_adv)+'</small></span>'+(v.bouton?'':dealer)+'</div>'+
    '<div class="pk-hand">'+(v.cartes_adv?v.cartes_adv.map(c=>pkCard(c)).join(''):pkCard(null)+pkCard(null))+'</div>'+
    (advH?'<div class="pk-label">'+pkName(advH)+'</div>':v.tour==='adv'&&!fin?'<div class="pk-think">réfléchit…</div>':'')+
    (v.mise_adv?pkChips(v.mise_adv):'')+'</div>';
  const seatMe='<div class="pk-seat me'+(my?' turn':'')+(v.res&&v.res.g==='moi'?' win':'')+'">'+
    (v.mise_tour?pkChips(v.mise_tour):'')+
    (mine?'<div class="pk-label big cat'+mine.cat+'">'+pkName(mine)+'</div>':'')+
    '<div class="pk-hand">'+(v.cartes||[]).map(c=>pkCard(c,'big')).join('')+'</div>'+
    '<div class="pk-who">'+pav(session.pseudo,myDeco())+'<span><b>Vous</b><small>🪙 '+nf(v.jetons)+'</small></span>'+(v.bouton?dealer:'')+'</div></div>';
  let act='';
  if(v.statut==='finie'){
    const w=v.gagnant==='moi';
    act='<div class="pk-end '+(w?'w':'l')+'"><b>'+(w?'🏆 Victoire !':'Défaite…')+'</b><span>'+(w?'Vous remportez <b>'+nf(v.mise*2)+' pièces</b>':esc(v.adv)+' remporte les '+nf(v.mise*2)+' pièces')+'</span><div><button class="pk-b call" data-pkclose="1">Fermer</button><button class="pk-b raise" data-pkrev="'+esc(v.adv)+'">Revanche</button></div></div>';
  }else if(fin){act='<div class="pk-info">Nouvelle main dans un instant…</div>'}
  else if(my){
    const maxTo=Math.min(v.mise_tour+v.jetons,v.mise_adv+v.jetons_adv),minTo=Math.min(v.mise_adv+v.relance,maxTo),canRaise=v.jetons>toCall&&v.jetons_adv>0&&maxTo>v.mise_adv;
    if(pk.raise!=null&&canRaise){
      const pot=v.pot+v.mise_tour+v.mise_adv,cl=x=>Math.max(minTo,Math.min(maxTo,Math.round(x)));
      const q=[['Min',minTo],['½ pot',cl(v.mise_adv+(pot+toCall)/2)],['Pot',cl(v.mise_adv+pot+toCall)],['Tapis',maxTo]];
      pk.raise=cl(pk.raise);
      act='<div class="pk-raise"><div class="pk-rq">'+q.map(x=>'<button data-pkr="'+x[1]+'">'+x[0]+'</button>').join('')+'</div>'+
        '<input type="range" id="pkSl" min="'+minTo+'" max="'+maxTo+'" step="1" value="'+pk.raise+'">'+
        '<div class="pk-row"><button class="pk-b fold" data-pkr="x">Retour</button><button class="pk-b raise" data-pk="raise" id="pkRaiseGo">'+(pk.raise>=maxTo?'Tapis ':(v.mise_adv?'Relancer à ':'Miser '))+nf(pk.raise)+'</button></div></div>';
    }else act='<div class="pk-row"><button class="pk-b fold" data-pk="fold">Se coucher</button>'+
      (toCall>0?'<button class="pk-b call" data-pk="call">'+(v.jetons<=toCall?'Tapis ':'Suivre ')+nf(Math.min(toCall,v.jetons))+'</button>':'<button class="pk-b call" data-pk="check">Parole</button>')+
      (canRaise?'<button class="pk-b raise" data-pkr="'+minTo+'">'+(v.mise_adv>0?'Relancer':'Miser')+'</button>':'')+'</div>';
  }else act='<div class="pk-info">⏳ '+esc(v.adv)+' joue…</div>';
  B.innerHTML='<div class="pk-top"><button data-pkquit="1">✕ Abandonner</button><span>Main '+v.main+' · Blinds '+nf(v.blind/2)+'/'+nf(v.blind)+'</span><span>Mise 🪙 '+nf(v.mise)+'</span></div>'+
    '<div class="pk-table"><div class="pk-felt">'+seatAdv+
    '<div class="pk-mid"><div class="pk-pot">Pot <b>'+nf(v.pot+v.mise_tour+v.mise_adv)+'</b> 🪙</div><div class="pk-board">'+board+'</div>'+(msg?'<div class="pk-msg">'+msg+'</div>':'')+'</div>'+
    seatMe+'</div></div>'+
    '<div class="pk-timer'+(my?' me':'')+'"'+(fin||v.statut==='finie'?' style="visibility:hidden"':'')+'><i id="pkBar"></i></div>'+
    '<div class="pk-actions">'+act+'</div>';
  pkBar()}
function pkBar(){const b=$('#pkBar');if(!b||!pk.open)return;const l=Math.max(0,pk.left-(Date.now()-pk.leftAt)/1000);b.style.width=(l/30*100)+'%';b.classList.toggle('low',l<8)}
setInterval(pkBar,250);
async function pkAct(a){
  if(pk.busy||!pk.v)return;pk.busy=true;
  try{const r=await rpc('poker_action',{p_token:session.token,p_id:pk.id,p_act:a,p_montant:a==='raise'?pk.raise:null});if(r&&pk.open)pkSet(r)}
  catch(e){if(e.code==='session'){pkClose();logout(ERR.session)}else{toast(pkErr(e));pkTick()}}
  pk.busy=false}
async function pkQuit(){
  if(!pk.v||pk.v.statut==='finie'){pkClose();return}
  try{if(!window.confirm('Abandonner la partie ? '+pk.v.adv+' remportera toutes les pièces.'))return}catch(e){}
  try{await rpc('poker_quitter',{p_token:session.token,p_id:pk.id})}catch(e){}
  pkTick()}
setInterval(()=>{if(session&&document.visibilityState==='visible'&&!pk.watch)pkPoll()},8000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){pkPoll();if(pk.open)pkTick()}});
document.addEventListener('input',e=>{if(e.target.id==='pkSl'){pk.raise=+e.target.value;const b=$('#pkRaiseGo'),v=pk.v;if(b&&v)b.textContent=(pk.raise>=+e.target.max?'Tapis ':(v.mise_adv?'Relancer à ':'Miser '))+nf(pk.raise)}});


/* ---------- Amis et messages privés ---------- */
const AMI_ERR={session:ERR.session,joueur_inconnu:'Ce joueur n\'existe plus.',soi_meme:'Vous ne pouvez pas vous ajouter vous-même.',trop_demandes:'Trop de demandes en attente (30 maximum).',trop_amis:'Vous avez déjà 200 amis.',pas_de_demande:'Cette demande n\'existe plus.',pas_amis:'Vous n\'êtes plus amis.',vide:'Écrivez un message.',trop_long:'Message trop long (500 caractères maximum).',trop_vite:'Doucement, une seconde entre deux messages.'};
const amiOff=e=>/function|PGRST2|schema cache/i.test(e&&e.message||'');
function amiErr(e){if(e&&e.code==='session'){logout(ERR.session);return}toast(AMI_ERR[e&&e.code]||(amiOff(e)?'Les amis ne sont pas encore activés.':'Action impossible, réessayez.'))}
function profActions(){const a=profActions0(),st=ui.amiEtat;
  return a+(session&&st&&st!=='moi'&&st!=='invite'?'<div class="pf-act"><button class="poker" data-pkinv="'+esc(ui.profP)+'">🃏 Défier au poker</button></div>':'')}
function profActions0(){
  const st=ui.amiEtat;if(st==='moi'||st==='off'||st==='err'||st==null)return '';
  if(st==='invite')return '<div class="pf-act"><button class="go" data-amiadd="1">＋ Ajouter en ami</button></div>';
  if(st==='aucun')return '<div class="pf-act"><button class="go" data-amiadd="1">＋ Ajouter en ami</button></div>';
  if(st==='envoyee')return '<div class="pf-act"><button class="wait" disabled>⏳ Demande envoyée</button><button class="no" data-amidel="1">Annuler</button></div>';
  if(st==='recue')return '<div class="pf-act"><button class="go" data-amiok="1">✅ Accepter la demande</button><button class="no" data-amino="1">Refuser</button></div>';
  return '<div class="pf-act"><button class="go" data-mpopen="'+esc(ui.profP)+'">💬 Message</button><button class="gift" data-gift="'+esc(ui.profP)+'">🪙 Envoyer pièces</button></div><div class="pf-act"><button class="no wide" data-amidel="1" title="Retirer des amis">Retirer des amis</button></div>';
}
function isMe(p){return !!(session&&p&&p.toLowerCase()===session.pseudo.toLowerCase())}
// Ma progression (son propre profil) : niveau et XP, badges obtenus et les plus proches (le détail est sur la page Progression)
function pfProg(){const I=lvInfo(state.xp),own=state.badges||[],s=state.stats||{},pct=x=>Math.max(0,Math.min(100,Math.round(x*100)));
  const P={bet1:[(state.bets||[]).length?1:0,1],win1:[s.won?1:0,1],win10:[s.won||0,10],win50:[s.won||0,50],streak7:[(state.streak&&state.streak.n)||0,7],lv10:[I.L,10],lv25:[I.L,25],rich:[s.earned||0,100000],friends3:[ui.filleuls||0,3]};
  const next=BADGES.filter(b=>!own.includes(b.id)).map(b=>({b,p:P[b.id],r:P[b.id]?Math.min(1,P[b.id][0]/P[b.id][1]):0})).sort((x,y)=>y.r-x.r).slice(0,4);
  const got=BADGES.filter(b=>own.includes(b.id));
  return '<div class="pf-sec pf-prog"><h4>🚀 Ma progression</h4>'+
    '<div class="pfg-lv"><div class="pfg-top"><b>⭐ Niveau '+I.L+'</b><small>'+nf(I.cur)+' / '+nf(I.need)+' XP</small></div><div class="pfg-bar"><i style="width:'+pct(I.cur/I.need)+'%"></i></div>'+
    '<p>Encore <b>'+nf(I.need-I.cur)+' XP</b> pour le niveau '+(I.L+1)+' · récompense : <b>'+rwTxt(lvRw(I.L+1))+'</b></p></div>'+
    '<div class="pfg-bh"><b>🏅 Badges</b><small>'+got.length+' / '+BADGES.length+'</small></div>'+
    (got.length?'<div class="pf-bd">'+got.map(b=>'<span title="'+esc(b.n+' : '+b.d)+'">'+b.ic+'</span>').join('')+'</div>':'')+
    (next.length?'<div class="pfg-next">'+next.map(x=>'<div><i>'+x.b.ic+'</i><span><b>'+esc(x.b.n)+'</b><small>'+esc(x.b.d)+(x.p&&x.p[1]>1?' · '+nf(Math.min(x.p[0],x.p[1]))+' / '+nf(x.p[1]):'')+'</small>'+(x.p&&x.p[1]>1?'<em class="pfg-bar s"><i style="width:'+pct(x.r)+'%"></i></em>':'')+'</span></div>').join('')+'</div>':'')+'<button class="pfg-go" data-pfprog="1">Missions, badges et XP ›</button></div>'}
// Profil de pronostiqueur (tous les profils) : calculé par le serveur à partir des paris terminés du joueur
function pfPro(P){if(!P||!P.n)return'';const pc=(a,b)=>b?Math.round(a/b*100)+' %':'–';
  const nm=k=>k==='combi'?'🧩 Combinés':(SPORTS[k]?SPORTS[k].ic+' '+SPORTS[k].name:esc(k));
  const S=Array.isArray(P.sports)?P.sports:[],d=P.w-(+P.e||0);
  const fl=P.n<5?'Encore trop peu de paris terminés pour juger son flair.':d>0.5?'Gagne plus souvent que ce que prévoyaient les cotes 👍':d<-0.5?'Gagne un peu moins souvent que ce que prévoyaient les cotes.':'Gagne à peu près aussi souvent que ce que prévoyaient les cotes.';
  const best=S.filter(x=>x.n>=5).map(x=>({...x,d:(x.w-(+x.e||0))/x.n})).sort((a,b)=>b.d-a.d)[0];
  return '<div class="pf-sec pf-pro"><h4>🧠 Profil de pronostiqueur</h4>'+
    '<div class="pp-k"><div><b>'+pc(P.w,P.n)+'</b><small>de réussite ('+P.w+' / '+P.n+')</small></div><div><b>'+nf(+P.e||0)+' → '+P.w+'</b><small>gagnés prévus par les cotes → gagnés</small></div><div><b>'+(P.cote?fo(Number(P.cote)):'–')+'</b><small>cote moyenne</small></div></div>'+
    '<p class="pf-note">'+fl+(best?' Spécialité : <b>'+nm(best.sp)+'</b> ('+pc(best.w,best.n)+' sur '+best.n+' paris).':'')+'</p>'+
    (S.length?'<div class="pp-s">'+S.map(x=>'<div class="'+(x.n<5?'few':'')+'"><span>'+nm(x.sp)+'</span><em class="pfg-bar s"><i style="width:'+Math.round(x.w/x.n*100)+'%"></i></em><b>'+pc(x.w,x.n)+'</b><small>'+x.n+' paris</small></div>').join('')+'</div>':'')+'</div>'}
function pfMine(){return '<div class="pf-mine"><div><i>🪙</i><b>'+nf(state.coins)+'</b><small>pièces aujourd\'hui</small></div><div><i>💎</i><b>'+nf(state.diamonds)+'</b><small>diamants à dépenser</small></div></div>'}
function pfMenu(p){if(!isMe(p))return '';
  const b=(k,ic,t,cl)=>'<button data-pfgo="'+k+'"'+(cl?' class="'+cl+'"':'')+'><i>'+ic+'</i><span>'+t+'</span><em>›</em></button>';
  return '<div class="pf-sec pf-menu"><h4>Mon compte</h4>'+b('boutique','🛍️','Boutique')+b('invite','🎁','Inviter des amis')+b('prog','🎯','Progression · missions · badges')+b('mails','✉️','E-mail et newsletter')+b('notifs','🔔','Notifications')+'<button data-lang="'+(window.PC_LANG==='en'?'fr':'en')+'"><i>🌍</i><span>'+(window.PC_LANG==='en'?'Langue : English → Français':'Langue : Français → English')+'</span><em>›</em></button>'+b('regles','📖','Règles du jeu')+b('tuto','🎓','Revoir le tutoriel')+b('bug','🐞','Signaler un bug')+b('guides','📚','Guides des paris')+b('legal','ℹ️','À propos · confidentialité · contact')+(isAdmin()?b('admin','🛡️','Admin · donner pièces et diamants')+b('stats','📊','Admin · statistiques')+b('bugs','🐞','Admin · bugs signalés')+b('signal','🚩','Admin · signalements'):'')+b('rtdiag','📡','Test du direct (appels)')+b('logout','🚪','Se déconnecter','out')+b('delacc','🗑️','Supprimer mon compte','out')+'</div>'}
function pfGo(k){ovBack();setTimeout(()=>{
  if(k==='logout'){notifUnlinkOnLogout(session&&session.token);ui.authMode='login';logout();return}
  if(k==='mails'){if(window.mailsProfil)mailsProfil();return}
  if(k==='notifs'){openNotifs();return}
  if(k==='tuto'){tutoOpen();return}
  if(k==='invite'){openInvite();return}
  if(k==='admin'){openAdmin();return}
  if(k==='bug'){openBug();return}
  if(k==='legal'){location.href='a-propos.html';return}
  if(k==='delacc'){openDelAcc();return}
  if(k==='guides'){location.href='guides.html';return}
  if(k==='bugs'){openBugs();return}
  if(k==='signal'){window.openSignalements&&openSignalements();return}
  if(k==='rtdiag'){window.rtDiag&&rtDiag();return}

  if(k==='stats'){openStats();return}
  ui.tab=k;renderHeader();renderView();toTop()},120)}
/* Signaler un bug */
const BUG_ERR={trop_court:'Décris le problème en quelques mots.',trop_de_bugs:'Tu as déjà envoyé 10 signalements aujourd\'hui. Merci !',session:ERR.session};
let bugBusy=false;
function openBug(){
  if(!session)return;
  popup('<div class="pop-ic big">🐞</div><h3>Signaler un bug</h3><p>Explique ce qui ne marche pas : sur quelle page, ce que tu as fait, ce qui s\'est passé. L\'équipe PronoClub le reçoit directement.</p>'+
    '<textarea id="bugT" class="bug-in" maxlength="1500" rows="5" placeholder="Ex : quand j\'ouvre la roulette, le bouton Lancer ne marche pas"></textarea>'+
    '<div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="bugGo">Envoyer</button><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>');
  setTimeout(()=>{const t=$('#bugT');if(t)t.focus()},50)}
function openDelAcc(){
  if(!session)return;
  popup('<div class="pop-ic big">🗑️</div><h3>Supprimer mon compte</h3><p>Ton compte <b>'+esc(session.pseudo)+'</b> sera <b>supprimé définitivement</b> : pièces, diamants, paris, objets, amis, messages et classements. <b>On ne pourra pas le récupérer.</b></p>'+
    '<input id="delPw" class="bug-in" type="password" autocomplete="current-password" placeholder="Ton mot de passe pour confirmer" style="min-height:0;height:48px">'+
    '<label style="display:flex;gap:8px;align-items:flex-start;text-align:left;font-size:14px;margin:10px 0"><input type="checkbox" id="delOk" style="margin-top:3px"> Je comprends que mon compte et toutes mes données seront supprimés pour toujours.</label>'+
    '<div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="delGo" style="background:#d1001f">Supprimer définitivement</button><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>')}
let delBusy=false;
async function delGo(btn){
  if(delBusy)return;const pw=(($('#delPw')||{}).value||''),ok=($('#delOk')||{}).checked,er=$('#giftErr');
  if(!pw){er.textContent='Écris ton mot de passe pour confirmer.';return}
  if(!ok){er.textContent='Coche la case pour confirmer.';return}
  delBusy=true;btn.disabled=true;btn.textContent='Suppression…';
  try{await rpc('compte_supprimer',{p_token:session.token,p_mdp:pw});closePop();
    try{localStorage.removeItem('pronoclub_state_'+session.pseudo.toLowerCase())}catch(e){}
    logout();setTimeout(()=>{try{closePop()}catch(e){}celebrate('👋','Compte supprimé','Ton compte et toutes tes données ont été supprimés. Tu peux toujours jouer sans compte ou en créer un nouveau.')},300)}
  catch(e){er.textContent=e.code==='mdp'?'Mot de passe incorrect.':e.code==='admin'?'Le compte administrateur ne peut pas être supprimé ici.':e.code==='session'?'Session expirée, reconnecte-toi.':/compte_supprimer|function/.test(e.message||'')?'La suppression n\'est pas encore activée.':'Suppression impossible, réessaie.';btn.disabled=false;btn.textContent='Supprimer définitivement'}
  delBusy=false}
async function bugGo(btn){
  if(bugBusy)return;const t=(($('#bugT')||{}).value||'').trim(),er=$('#giftErr');
  if(t.length<5){er.textContent=BUG_ERR.trop_court;return}
  bugBusy=true;btn.disabled=true;btn.textContent='Envoi…';
  const info={app:(document.querySelector('meta[name=pc-v]')||{}).content||'',page:ui.tab+(ui.social?'/'+ui.social:''),ua:navigator.userAgent.slice(0,200),w:innerWidth+'x'+innerHeight,coins:state.coins,dia:state.diamonds};
  try{await rpc('bug_signaler',{p_token:session.token,p_texte:t,p_info:info});closePop();celebrate('🙏','Merci !','Ton signalement a bien été envoyé. On s\'en occupe au plus vite.')}
  catch(e){if(e.code==='session'){closePop();logout(ERR.session)}else{er.textContent=BUG_ERR[e.code]||(/bug_signaler|function/.test(e.message||'')?'Le signalement n\'est pas encore activé.':'Envoi impossible, réessaie.');btn.disabled=false;btn.textContent='Envoyer'}}
  bugBusy=false}
async function openStats(){
  if(!session)return;
  popup('<div class="pop-ic big">📊</div><h3>Tableau de bord</h3><div id="stL" class="st-w">'+skel('rows',4)+'</div><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Fermer</button></div>');
  const [S,T,PR]=await Promise.all([rpc('admin_stats',{p_token:session.token}).catch(e=>({__err:e})),rpc('admin_tableau',{p_token:session.token}).catch(()=>null),rpc('admin_parrainages_refuses',{p_token:session.token}).catch(()=>null)]);
  if(T)T.refus=Array.isArray(PR)?PR:[];
  const L=$('#stL');if(!L)return;
  if(!S||S.__err){const e=S&&S.__err;L.innerHTML='<p>'+(e&&e.code==='pas_admin'?ADM_ERR.pas_admin:e&&/admin_stats|function/.test(e.message||'')?'Les statistiques ne sont pas encore activées dans Supabase.':'Impossible de charger.')+'</p>';return}
  const r=S,t=(ic,v,lb)=>'<div class="st-t"><i>'+ic+'</i><b>'+nf(v||0)+'</b><span>'+lb+'</span></div>';
  const D=r.days||[];
  const ch=(k,lb,col)=>{const mx=Math.max(1,...D.map(x=>x[k]||0));
    return '<div class="st-c"><h4>'+lb+' <small>(14 jours)</small></h4><div class="st-b">'+D.map(x=>{const v=x[k]||0,d=new Date(x.d+'T12:00:00');
      return '<div class="st-bi" title="'+d.getDate()+' '+MOIS[d.getMonth()]+' : '+v+'"><em>'+(v||'')+'</em><i style="height:'+Math.max(v?6:2,Math.round(v/mx*100))+'%;background:'+col+'"></i><small>'+d.getDate()+'</small></div>'}).join('')+'</div></div>'};
  const A=T&&T.actifs||{jour:r.act_today,semaine:r.act7,mois:r.act30};
  L.innerHTML=(T?statsPilotage(T):'')+
    '<h4 class="st-h">🟢 Joueurs actifs</h4><div class="st-g">'+t('🟢',A.jour,'actifs aujourd\'hui')+t('📅',A.semaine,'actifs sur 7 jours')+t('🗓️',A.mois,'actifs sur 30 jours')+
    t('👥',r.total,'comptes au total')+t('👤',r.new_today,'nouveaux comptes aujourd\'hui')+t('➕',r.new7,'nouveaux sur 7 jours')+
    t('🎟️',r.bets_today,'paris placés aujourd\'hui')+t('🎯',r.bets7,'paris sur 7 jours')+'</div>'+
    ch('actifs','🟢 Joueurs actifs par jour','linear-gradient(180deg,#2ecc71,#16a34a)')+ch('paris','🎟️ Paris placés par jour','linear-gradient(180deg,#ff4f8b,#e5126b)')+ch('nouveaux','👤 Nouveaux comptes par jour','linear-gradient(180deg,#8b5cf6,#6a2cf5)')+
    '<p class="st-n">Seuls les joueurs <b>avec un compte</b> sont comptés, sans le compte administrateur. Depuis le 24 décembre, un joueur compte comme actif seulement quand son appli enregistre une partie ; avant, le règlement automatique des paris par le serveur comptait aussi, donc les chiffres plus anciens sont un peu trop hauts.</p>'}
// Tableau de bord : entonnoir, cohortes, anti-triche, santé du serveur (fonction admin_tableau)
function statsPilotage(T){
  const pc=(a,b)=>b?Math.round(a/b*100)+' %':'—',E=T.entonnoir||{},H=T.sante||{},X=T.triche||{};
  const fr=(lb,v,base,sub)=>{const w=base?Math.max(4,Math.round(v/base*100)):0;
    return '<div class="st-fr"><div class="st-fl"><span>'+lb+'</span><b>'+nf(v||0)+(sub?' <small>'+sub+'</small>':'')+'</b></div><div class="st-fb"><i style="width:'+w+'%"></i></div></div>'};
  const z=n=>String(n).padStart(2,'0'),dd=s=>{const d=new Date(s+'T12:00:00');return z(d.getDate())+'/'+z(d.getMonth()+1)};
  const ago=s=>{if(!s)return 'jamais';const m=Math.round((Date.now()-Date.parse(s))/6e4);return m<60?'il y a '+m+' min':m<1440?'il y a '+Math.round(m/60)+' h':'il y a '+Math.round(m/1440)+' j'};
  const W=(T.semaines||[]).slice(0,6);
  let h='<h4 class="st-h">🎯 Entonnoir des nouveaux joueurs <small>(inscrits des 30 derniers jours)</small></h4><div class="st-f">'+
    fr('Inscrits',E.inscrits,E.inscrits)+
    fr('Ont placé au moins un pari',E.ont_parie,E.inscrits,pc(E.ont_parie,E.inscrits))+
    fr('Revenus un autre jour',E.j1,E.elig1,pc(E.j1,E.elig1)+' de '+nf(E.elig1||0))+
    fr('Revenus 7 jours ou plus après',E.j7,E.elig7,pc(E.j7,E.elig7)+' de '+nf(E.elig7||0))+'</div>';
  if(W.length)h+='<h4 class="st-h">📅 Par semaine d\'inscription</h4><div class="st-tw"><table class="st-tb"><tr><th>Semaine du</th><th>Inscrits</th><th>1er pari</th><th>Revenus</th><th>Après 7 j</th></tr>'+
    W.map(w=>'<tr><td>'+dd(w.lundi)+'</td><td>'+w.inscrits+'</td><td>'+pc(w.ont_parie,w.inscrits)+'</td><td>'+(w.elig1?pc(w.j1,w.elig1):'—')+'</td><td>'+(w.elig7?pc(w.j7,w.elig7):'—')+'</td></tr>').join('')+'</table></div>'+
    '<p class="st-n">Compare les semaines entre elles pour voir si un changement marche. « — » : trop tôt pour le savoir.</p>';
  const L=X.liste||[];
  h+='<h4 class="st-h">🛡️ Contrôle anti-triche <small>(7 jours)</small></h4><div class="st-g">'+
    '<div class="st-t"><i>🚩</i><b>'+nf(X.n7||0)+'</b><span>sauvegardes corrigées</span></div><div class="st-t"><i>✂️</i><b>'+nf(X.retire7||0)+'</b><span>💎 retirés du classement</span></div></div>'+
    (L.length?'<div class="st-tw"><table class="st-tb"><tr><th>Quand</th><th>Joueur</th><th>Demandé</th><th>Accepté</th><th>Raison</th></tr>'+L.map(x=>{const d=new Date(x.le);
      return '<tr><td>'+z(d.getDate())+'/'+z(d.getMonth()+1)+' '+hhmm(d.getTime())+'</td><td>'+esc(x.pseudo||'?')+'</td><td>'+nf(Math.round(x.demande||0))+'</td><td>'+nf(Math.round(x.accepte||0))+'</td><td>'+esc(TRI_R(x.raisons))+'</td></tr>'}).join('')+'</table></div>':'<p class="st-n">Aucune correction pour le moment.</p>');
  const F=T.fraudes;
  if(F){const B=T.refus||[];
    h+='<h4 class="st-h">🎁 Parrainages sans bonus <small>(même connexion internet)</small></h4><div class="st-g">'+
      '<div class="st-t"><i>🎁</i><b>'+nf(F.n7||0)+'</b><span>parrainages sans bonus sur 7 jours</span></div><div class="st-t"><i>⏳</i><b>'+nf(B.length)+'</b><span>à vérifier</span></div></div>'+
      (B.length?'<div class="st-tw"><table class="st-tb"><tr><th>Quand</th><th>Filleul</th><th>Parrain</th><th>Vu</th><th></th></tr>'+B.map(x=>{const d=new Date(x.le);
        return '<tr><td>'+z(d.getDate())+'/'+z(d.getMonth()+1)+' '+hhmm(d.getTime())+'</td><td>'+esc(x.filleul||'?')+'</td><td>'+esc(x.parrain||'?')+'</td><td>'+(x.moment==='validation'?'aux 3 paris':'à l\'inscription')+'</td><td><button type="button" class="st-deban" data-accorder="'+esc(x.filleul||'')+'">Accorder le bonus</button></td></tr>'}).join('')+'</table></div>':'<p class="st-n">Aucun parrainage à vérifier.</p>')+
      '<p class="st-n">Quand un filleul utilise la même connexion internet que son parrain (vue ces 7 derniers jours), son compte reste actif mais le parrainage ne donne aucun bonus. Une connexion utilisée par plus de 10 comptes (lycée, réseau mobile) est ignorée. Si ce sont de vrais amis (même famille, même wifi), « Accorder le bonus » rend le parrainage.</p>'}
  const ok=(b,txt)=>'<div class="st-s '+(b?'ok':'ko')+'"><i>'+(b?'✅':'⚠️')+'</i><span>'+txt+'</span></div>';
  const pm=H.programme_maj?(Date.now()-Date.parse(H.programme_maj))/36e5:99;
  h+='<h4 class="st-h">🩺 Santé du serveur</h4>'+
    ok(pm<3,'Programme des matchs mis à jour '+ago(H.programme_maj))+
    ok((H.matchs_aujourdhui||0)>0,nf(H.matchs_aujourdhui||0)+' matchs au programme aujourd\'hui')+
    ok(!H.paris_bloques,H.paris_bloques?nf(H.paris_bloques)+' paris encore en attente alors que le match est fini depuis plus de 6 h':'Aucun pari bloqué : les paris terminés sont bien réglés')+
    ok(!H.bugs_non_lus,H.bugs_non_lus?nf(H.bugs_non_lus)+' bug(s) signalé(s) non lu(s)':'Aucun bug non lu')+
    ok(!H.signalements,H.signalements?nf(H.signalements)+' signalement(s) à traiter':'Aucun signalement à traiter');
  return h}
// Accorder le bonus d'un parrainage refusé (2 appuis : « Accorder le bonus » puis « Confirmer »)
document.addEventListener('click',async e=>{const b=e.target.closest('[data-accorder]');if(!b||!session)return;e.preventDefault();
  if(!b.dataset.sur){b.dataset.sur='1';b.textContent='Confirmer';return}
  b.disabled=true;
  try{await rpc('admin_parrainage_accorder',{p_token:session.token,p_pseudo:b.dataset.accorder});toast('✅ Parrainage accordé pour '+b.dataset.accorder);const tr=b.closest('tr');if(tr)tr.remove()}
  catch(err){b.disabled=false;toast(err.code==='rien_a_accorder'?'Ce parrainage a déjà été traité.':err.code==='pas_admin'?ADM_ERR.pas_admin:'Impossible pour le moment, réessaie.')}});
const TRI_RS={gain:'gain trop élevé',cote:'cote impossible',cote_serveur:'cote plus haute que celle du match',resultat:'résultat faux',apres_coup_envoi:'pari après le coup d\'envoi',vu_apres_coup_envoi:'pari ajouté après le coup d\'envoi',jamais_vu:'pari jamais vu avant'};
function TRI_R(s){return s?String(s).split(', ').map(k=>TRI_RS[k]||k).join(', '):'score modifié sans pari'}
async function openBugs(){
  if(!session)return;
  popup('<div class="pop-ic big">🐞</div><h3>Bugs signalés</h3><div id="bugL" class="bug-l">'+skel('rows',3)+'</div><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Fermer</button></div>');
  let r;try{r=await rpc('admin_bugs',{p_token:session.token})}catch(e){const L=$('#bugL');if(L)L.innerHTML='<p>'+(/admin_bugs|function/.test(e.message||'')?'Les signalements ne sont pas encore activés dans Supabase.':'Impossible de charger.')+'</p>';return}
  const L=$('#bugL');if(!L)return;
  L.innerHTML=!r||!r.length?'<p>Aucun bug signalé pour le moment 🎉</p>':r.map(b=>{const d=new Date(b.ts);
    return '<div class="bug-i'+(b.lu?'':' new')+'" id="bug'+b.id+'"><div class="bug-h"><b>'+esc(b.pseudo||'?')+'</b><small>'+d.getDate()+' '+MOIS[d.getMonth()]+' · '+hhmm(b.ts)+(b.info&&b.info.page?' · '+esc(b.info.page):'')+'</small><button class="bug-x" data-bugdel="'+b.id+'" title="Supprimer (réglé)">✓ Réglé</button></div><p>'+esc(b.texte).replace(/\n/g,'<br>')+'</p></div>'}).join('')}
async function bugDel(id,btn){btn.disabled=true;try{await rpc('admin_bug_suppr',{p_token:session.token,p_id:+id});const el=$('#bug'+id);if(el)el.remove()}catch(e){btn.disabled=false;toast('Suppression impossible')}}
/* Admin : donner des pièces */
function isAdmin(){return !!session&&((state.owned||[]).includes('t_admin')||state.title==='Administrateur')}
const ADM_ERR={pas_admin:'Ce compte n\'est pas administrateur.',montant:'Montant entre 1 et 10 000 000.',aucun:'Écris au moins un pseudo.',trop:'50 joueurs maximum à la fois.'};
let admBusy=false,admT=null;
function admList(){const v=($('#admP')&&$('#admP').value)||'';return v.split(/[\s,;]+/).map(x=>x.trim()).filter(Boolean)}
function openAdmin(){
  if(!session)return;
  ui.admT=ui.admT==='d'?'d':'c';
  popup('<div class="pop-ic big">🛡️</div><h3>Faire un cadeau</h3><div class="seg adm-t"><button data-admt="c" class="'+(ui.admT==='c'?'on':'')+'">🪙 Pièces</button><button data-admt="d" class="'+(ui.admT==='d'?'on':'')+'">💎 Diamants</button></div><p>Écris un ou plusieurs pseudos (séparés par un espace ou une virgule). Les joueurs reçoivent le cadeau automatiquement, même si l\'appli est ouverte.</p>'+
    '<input id="admP" class="gift-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Pseudos, ex : mtt78 abd">'+
    '<div class="adm-sug" id="admSug"></div>'+
    '<div class="gift-q">'+[1000,5000,10000,25000,100000].map(v=>'<button data-giftq="'+v+'">'+(v>=1e6?(v/1e6)+'M':v>=1000?(v/1000)+'K':v)+'</button>').join('')+'</div>'+
    '<input id="giftN" class="gift-in" type="number" inputmode="numeric" min="1" placeholder="Nombre de '+(ui.admT==='d'?'diamants':'pièces')+'">'+
    '<div class="gift-err" id="giftErr"></div><div id="admRes"></div>'+
    '<div class="pop-btns"><button class="pbtn" id="admGo">Donner</button><button class="pbtn ghost2" data-popclose="1">Fermer</button></div>');
  const i=$('#admP');if(i){i.addEventListener('input',()=>{clearTimeout(admT);admT=setTimeout(admSuggest,250)});setTimeout(()=>i.focus(),50)}}
async function admSuggest(){const S=$('#admSug');if(!S)return;const L=admList(),q=(($('#admP').value||'').match(/[^\s,;]*$/)||[''])[0];
  if(!q){S.innerHTML='';return}
  try{const r=await rpc('admin_chercher',{p_token:session.token,p_q:q});
    S.innerHTML=(r||[]).filter(x=>!L.slice(0,-1).some(y=>y.toLowerCase()===x.pseudo.toLowerCase())).map(x=>'<button data-admadd="'+esc(x.pseudo)+'">'+esc(x.pseudo)+' <small>'+nf(x.pieces)+' 🪙</small></button>').join('')}
  catch(e){S.innerHTML=''}}
function admAdd(p){const i=$('#admP');if(!i)return;const L=admList();L.pop();L.push(p);i.value=L.join(' ')+' ';$('#admSug').innerHTML='';i.focus()}
async function admGo(btn){
  if(admBusy)return;const er=$('#giftErr'),R=$('#admRes'),L=admList(),n=Math.floor(+($('#giftN')&&$('#giftN').value)||0);
  er.textContent='';R.innerHTML='';
  if(!L.length){er.textContent=ADM_ERR.aucun;return}
  const dia=ui.admT==='d';if(n<1){er.textContent='Choisis le nombre de '+(dia?'diamants':'pièces')+'.';return}
  admBusy=true;btn.disabled=true;btn.textContent='Envoi…';
  try{const r=await rpc('admin_donner',{p_token:session.token,p_pseudos:L,p_montant:n,p_type:dia?'d':'c'});
    const ok=r.ok||[],ko=r.inconnus||[];
    R.innerHTML=(ok.length?'<p class="adm-ok">✅ <b>'+nf(n)+(dia?' diamants 💎':' pièces 🪙')+'</b> donné'+(dia?'s':'es')+' à : <b>'+ok.map(esc).join(', ')+'</b></p>':'')+(ko.length?'<p class="adm-ko">❌ Pseudo introuvable : <b>'+ko.map(esc).join(', ')+'</b></p>':'');
    if(ok.length){$('#admP').value='';bjSnd('win')}
    if(ok.some(x=>x.toLowerCase()===session.pseudo.toLowerCase()))setTimeout(claimGifts,400)}
  catch(e){if(e.code==='session'){closePop();logout(ERR.session)}else er.textContent=ADM_ERR[e.code]||(/admin_donner|function/.test(e.message||'')?'La page admin n\'est pas encore activée dans Supabase.':'Envoi impossible, réessaie.')}
  admBusy=false;btn.disabled=false;btn.textContent='Donner'}
/* Envoyer des pièces à un ami */
const GIFT_ERR={session:ERR.session,pas_amis:'Vous devez être amis pour envoyer des pièces.',montant_min:'10 pièces minimum.',pas_assez:'Vous n\'avez pas assez de pièces.',plafond:'Limite atteinte : 5 000 pièces envoyées maximum par jour.',resync:'Rechargez l\'appli puis réessayez.',soi_meme:'Impossible de s\'envoyer des pièces.',joueur_inconnu:'Ce joueur n\'existe plus.'};
let giftBusy=false;
function openGift(p){
  if(!session){ui.authMode='login';openAuth();return}
  const c=state.coins,q=[100,250,500,1000].filter(v=>v<=c);
  popup('<div class="pop-ic big">🪙</div><h3>Envoyer des pièces à '+esc(p)+'</h3><p>Vous avez <b>'+nf(c)+' pièces</b> aujourd\'hui. Les pièces envoyées sont retirées de votre compte.</p>'+
    '<div class="gift-q">'+q.map(v=>'<button data-giftq="'+v+'">'+nf(v)+'</button>').join('')+(c>=10?'<button data-giftq="'+c+'">Max</button>':'')+'</div>'+
    '<input id="giftN" class="gift-in" type="number" inputmode="numeric" min="10" step="10" max="'+c+'" placeholder="Nombre de pièces">'+
    '<div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="giftSend" data-to="'+esc(p)+'"'+(c<10?' disabled':'')+'>Envoyer</button><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>'+
    '<p style="font-size:12px;margin-top:10px;color:var(--muted)">10 pièces minimum</p>')}
async function sendGift(btn){
  if(giftBusy)return;const p=btn.dataset.to,inp=$('#giftN'),er=$('#giftErr'),n=Math.floor(+(inp&&inp.value)||0);
  if(n<10){er.textContent='Choisissez au moins 10 pièces.';return}
  if(n>state.coins){er.textContent='Vous n\'avez que '+nf(state.coins)+' pièces.';return}
  giftBusy=true;btn.disabled=true;btn.textContent='Envoi…';er.textContent='';
  try{clearTimeout(saveTimer);state.updated=Date.now();await rpc('sauver',{p_token:session.token,p_etat:state});
    const r=await rpc('pieces_envoyer',{p_token:session.token,p_pseudo:p,p_montant:n});
    state.coins=r&&typeof r.pieces==='number'?r.pieces:Math.max(0,state.coins-n);track('gift');save();renderAll();closePop();
    celebrate('🪙','Pièces envoyées','<b>'+nf(n)+' pièces</b> envoyées à <b>'+esc(p)+'</b>. Il les recevra dès qu\'il ouvrira l\'appli.')}
  catch(e){if(e.code==='session'){closePop();logout(ERR.session)}else{er.textContent=GIFT_ERR[e.code]||(amiOff(e)?'L\'envoi de pièces n\'est pas encore activé.':'Envoi impossible, réessayez.');btn.disabled=false;btn.textContent='Envoyer'}}
  giftBusy=false}
let giftClaiming=false;
async function claimGifts(){
  if(!session||!synced||giftClaiming)return;giftClaiming=true;
  try{const r=await rpc('pieces_recevoir',{p_token:session.token});
    if(Array.isArray(r)&&r.length){const tc=r.filter(x=>!x.dia).reduce((a,x)=>a+(x.montant||0),0),td=r.filter(x=>x.dia).reduce((a,x)=>a+(x.montant||0),0);
      state.coins+=tc;state.diamonds+=td;save();clearTimeout(saveTimer);pushRemote();renderAll();
      celebrate(td&&!tc?'💎':'🎁',td&&!tc?'Vous avez reçu des diamants':tc&&!td?'Vous avez reçu des pièces':'Vous avez reçu un cadeau',r.map(x=>'<b>'+esc(x.de)+'</b> vous a envoyé <b>'+nf(x.montant)+(x.dia?' diamants 💎':' pièces 🪙')+'</b>').join('<br>')+(tc?'<br><br>Les pièces sont ajoutées à vos pièces.':''))}}
  catch(e){}
  giftClaiming=false;claimWeek()}
async function amiAction(kind,pseudo,btn){
  if(!session){if(mp.open)closeMp();if(profOpen)closeProfil();ui.authMode='signup';openAuth('Créez un compte pour ajouter des amis.');return}
  if(kind==='del'){const ami=ui.amiEtat==='amis'||(ui.amis||[]).some(a=>a.pseudo.toLowerCase()===pseudo.toLowerCase()&&a.statut==='amis');
    if(ami){try{if(!window.confirm('Retirer '+pseudo+' de vos amis ? Vos messages ne seront plus accessibles.'))return}catch(e){}}}
  if(btn)btn.disabled=true;
  try{
    const r=kind==='add'?await rpc('ami_demander',{p_token:session.token,p_pseudo:pseudo}):
            kind==='del'?await rpc('ami_retirer',{p_token:session.token,p_pseudo:pseudo}):
            await rpc('ami_repondre',{p_token:session.token,p_pseudo:pseudo,p_ok:kind==='ok'});
    if(profOpen&&ui.profP&&ui.profP.toLowerCase()===pseudo.toLowerCase()){ui.amiEtat=r;const el=$('#pfAct');if(el)el.innerHTML=profActions()}
    if(r==='amis')track('friend');
    toast(r==='amis'?'🤝 Vous êtes maintenant amis avec '+pseudo+' !':r==='envoyee'?'📨 Demande envoyée à '+pseudo:kind==='no'?'Demande refusée':kind==='del'?'C\'est fait':'');
    await loadAmis();
    PSQ.cache={};if(ui.amiQ&&document.getElementById('amiRes'))amiSearch(ui.amiQ);
  }catch(e){amiErr(e);if(btn)btn.disabled=false}
}
async function loadAmis(){
  if(!session){ui.amis=null;updateAmiBadge();return}
  try{ui.amis=await rpc('mes_amis',{p_token:session.token})||[]}catch(e){if(e.code==='session'){logout(ERR.session);return}ui.amis=amiOff(e)?'off':(Array.isArray(ui.amis)?ui.amis:'err')}
  updateAmiBadge();
  if(ui.mpStart&&Array.isArray(ui.amis)){const w=ui.mpStart.toLowerCase();ui.mpStart=null;const a=ui.amis.find(x=>x.pseudo.toLowerCase()===w&&x.statut==='amis');if(a)openMp(a.pseudo)}
  if(ui.tab==='chat'&&ui.social==='amis'&&!document.querySelector('#view input:focus'))renderView();
}
function amiCount(){const A=ui.amis;if(!Array.isArray(A))return 0;return A.filter(a=>a.statut==='recue').length+A.reduce((n,a)=>n+(a.statut==='amis'?a.non_lus||0:0),0)}
function updateAmiBadge(){const n=amiCount(),b=document.getElementById('amiBadge');if(b){b.textContent=n>9?'9+':n;b.style.display=n?'':'none'}}
setInterval(()=>{if(session&&document.visibilityState==='visible'){if(!mp.open)loadAmis();claimGifts()}},30000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')claimGifts()});
function amiRow(a){
  const who='<button class="am-who" data-prof="'+esc(a.pseudo)+'">'+pav(a.pseudo,a.deco)+'<span><b>'+pname(a.pseudo,a.deco)+'</b><small>';
  if(a.statut==='recue')return '<div class="am-row">'+who+'veut être votre ami</small></span></button><button class="ok" data-amiok="'+esc(a.pseudo)+'">Accepter</button><button class="ko" data-amino="'+esc(a.pseudo)+'">Refuser</button></div>';
  if(a.statut==='envoyee')return '<div class="am-row">'+who+'demande envoyée</small></span></button><button class="ko" data-amidel="'+esc(a.pseudo)+'">Annuler</button></div>';
  return '<div class="am-row">'+who+nf(a.diamants||0)+' 💎'+(a.dernier?' · '+chatTime(a.dernier):'')+'</small></span></button><button class="msg" data-mpopen="'+esc(a.pseudo)+'">💬 Message'+(a.non_lus?'<span class="am-nl">'+(a.non_lus>9?'9+':a.non_lus)+'</span>':'')+'</button></div>';
}
function renderAmis(){
  const hero=pageHero('ph-league','🤝','Mes amis','Cherchez un joueur par son pseudo ou touchez un pseudo dans le classement, puis discutez en privé.');
  if(!session)return hero+'<div class="lg-forms"><p style="margin:0;color:var(--muted)">Connectez-vous pour ajouter des amis et discuter en privé.</p><button class="btn" data-auth="signup">Créer mon compte</button></div>';
  const A=ui.amis;
  if(A==null){loadAmis();return hero+skel('rows',5)}
  if(A==='off')return hero+'<div class="empty">Les amis ne sont pas encore activés.<br><small>Il faut ajouter la partie « amis » dans Supabase.</small></div>';
  if(A==='err')return hero+'<div class="empty">Impossible de charger vos amis pour le moment.</div>';
  const rec=A.filter(a=>a.statut==='recue'),ok=A.filter(a=>a.statut==='amis'),env=A.filter(a=>a.statut==='envoyee');
  let h=hero+amiSearchHtml();if(ui.amiQ)setTimeout(()=>amiSearch(ui.amiQ),0);
  if(rec.length)h+='<h3 class="day">Demandes reçues ('+rec.length+')</h3><div class="am-list">'+rec.map(amiRow).join('')+'</div>';
  h+='<h3 class="day">Amis ('+ok.length+')</h3>'+(ok.length?'<div class="am-list">'+ok.map(amiRow).join('')+'</div>':'<div class="am-hint">👋 Pas encore d\'amis.<br>Cherchez un pseudo juste au-dessus, ou allez dans le <b>Classement</b> et touchez un pseudo.<br><button class="btn" data-social="board" style="margin-top:12px">Voir le classement</button></div>');
  if(env.length)h+='<h3 class="day">Demandes envoyées</h3><div class="am-list">'+env.map(amiRow).join('')+'</div>';
  if(ui.duels===undefined){ui.duels=null;setTimeout(()=>loadDuels(),0)}
  return duelsHtml()+h;
}
function mpDay(t){const k=dkey(new Date(t));return k===today()?'Aujourd\'hui':k===addDays(today(),-1)?'Hier':new Date(t).toLocaleDateString((window.PC_LOC||'fr-FR'),{weekday:'long',day:'numeric',month:'long'})}
function mpListHtml(){
  if(mp.state==='loading'&&!mp.msgs.length)return skel('chat',5);
  if(mp.state==='pas_amis')return '<div class="mp-lock">🔒 Vous n\'êtes plus amis avec '+esc(mp.p)+'.<br>Les messages privés sont réservés aux amis.</div>';
  if(!mp.msgs.length)return '<div class="mp-lock">🔒 Conversation privée : seuls vous et '+esc(mp.p)+' la voyez.<br>Dites bonjour 👋</div>';
  let d=null;return mp.msgs.map(m=>{const k=dkey(new Date(m.cree_le)),sep=k!==d?'<div class="mp-day">'+mpDay(m.cree_le)+'</div>':'';d=k;
    return sep+'<div class="mp-m'+(m.moi?' me':'')+(m.photo?' ph':'')+'" data-mid="'+m.id+'"><div class="cb">'+(m.photo&&window.mpPhoto?mpPhoto(m):window.mpText?mpText(m):'<div class="ct">'+esc(m.texte)+'</div>')+'<small>'+hhmm(m.cree_le)+'</small></div></div>'}).join('')+(mp.state==='err'?'<div class="mp-day">Connexion perdue, nouvelle tentative…</div>':'');
}
function mpRender(stick){const el=$('#mpList');if(!el)return;const atB=stick||el.scrollHeight-el.scrollTop-el.clientHeight<80;el.innerHTML=mpListHtml();if(atB)el.scrollTop=el.scrollHeight}
async function mpPoll(){
  const seq=mp.seq;
  try{const r=await rpc('mp_lire',{p_token:session.token,p_pseudo:mp.p,p_apres:mp.last});if(seq!==mp.seq||!mp.open)return;
    mp.state='ok';if(Array.isArray(r)&&r.length){const ids=new Set(mp.msgs.map(x=>x.id));mp.msgs=mp.msgs.concat(r.filter(x=>!ids.has(x.id))).slice(-300);mp.last=r[r.length-1].id;mpRender()}else if(mp.first){mpRender(true)}
    mp.first=false;
  }catch(e){if(seq!==mp.seq)return;if(e.code==='session'){closeMp();logout(ERR.session);return}mp.state=e.code==='pas_amis'?'pas_amis':'err';mpRender()}
}
function mpSchedule(){clearTimeout(mp.timer);if(!mp.open)return;mp.timer=setTimeout(async()=>{await mpPoll();mpSchedule()},document.visibilityState==='visible'?3500:30000)}
function openMp(p){
  if(!session){ui.authMode='login';openAuth();return}
  const a=Array.isArray(ui.amis)?ui.amis.find(x=>x.pseudo.toLowerCase()===p.toLowerCase()):null;
  mp.seq++;mp.p=a?a.pseudo:p;mp.deco=a?a.deco:null;mp.msgs=[];mp.last=0;mp.state='loading';mp.first=true;
  const V=$('#mpView');
  V.innerHTML='<div class="mp-h"><button class="pf-back" data-ovback="1" aria-label="Retour">←</button><button class="mp-who" data-prof="'+esc(mp.p)+'">'+pav(mp.p,mp.deco)+'<span><b>'+pname(mp.p,mp.deco)+'</b><small>🔒 Conversation privée · voir le profil</small></span></button></div>'+
    '<div class="mp-list" id="mpList"></div><div class="mp-err" id="mpErr"></div><form class="mp-f" id="mpForm" autocomplete="off"><input id="mpIn" maxlength="500" placeholder="Message à '+esc(mp.p)+'…" enterkeyhint="send"><button type="submit" aria-label="Envoyer">➤</button></form>';
  if(!mp.open){mp.open=true;V.classList.add('open');ovLock();ovPush('mp')}
  mpRender(true);mpPoll().then(()=>{mpSchedule();loadAmis()});
}
function closeMp(){if(!mp.open)return;mp.open=false;mp.seq++;clearTimeout(mp.timer);$('#mpView').classList.remove('open');ovLock();loadAmis()}
document.addEventListener('visibilitychange',()=>{if(mp.open&&document.visibilityState==='visible'){mpPoll();mpSchedule()}});
document.addEventListener('submit',async e=>{
  if(e.target.id!=='mpForm')return;e.preventDefault();
  const inp=$('#mpIn'),txt=inp.value.trim(),er=$('#mpErr');if(!txt||mp.sending||!session)return;
  mp.sending=true;er.textContent='';
  try{const m=await rpc('mp_envoyer',{p_token:session.token,p_pseudo:mp.p,p_texte:txt});try{window.rtPing&&rtPing('pc-mp-'+String(mp.p).toLowerCase(),{from:session.pseudo})}catch(_){}inp.value='';
    if(m&&!mp.msgs.some(x=>x.id===m.id)){mp.msgs.push(m)}mpRender(true);mpPoll();
  }catch(err){if(err.code==='session'){closeMp();logout(ERR.session)}else{er.textContent=AMI_ERR[err.code]||'Envoi impossible, réessayez.';if(err.code==='pas_amis'){mp.state='pas_amis';mpRender()}}}
  mp.sending=false;inp.focus();
});

function boardSeg(season){if(ui.boardMode==='all')ui.boardMode=season?'rep':'week';const B=(k,l)=>'<button data-bmode="'+k+'" class="'+(ui.boardMode===k?'on':'')+'">'+l+'</button>';return '<div class="seg mini">'+(season?B('rep','🏅 Réputation'):'')+(season&&session?B('amis','👥 Amis'):'')+B('week','📅 Semaine')+(season?B('season','🗓️ Saison'):'')+'</div>'}
const REP_DIV={Bronze:'#CD8A4B',Argent:'#C3CAD6',Or:'#D9A441',Platine:'#6FD3CB',Diamant:'#8DB8FF'};
function repBadge(rp){return '<span class="rep-div" style="--dv:'+(REP_DIV[rp.division]||'#D9A441')+'">'+esc(rp.division||'')+'</span>'}
function repRows(b){
  if(b==null)return skel('rows',8);
  if(b==='err'||!Array.isArray(b))return '<div class="empty">Impossible de charger le classement pour le moment.</div>';
  if(!b.length)return '<div class="empty">Personne n\'a encore de pronostic terminé.</div>';
  return '<div class="board">'+b.map((r,i)=>{const rp=r.rep||{},A=r.deco&&r.deco.adm,me=session&&r.pseudo.toLowerCase()===session.pseudo.toLowerCase();
    return '<div class="brow r'+(A?'x':i+1)+(me?' me':'')+'" data-prof="'+esc(r.pseudo)+'" role="button" tabindex="0" title="Voir le profil"><span class="rk">'+(A?'🛡️':i<3?['🥇','🥈','🥉'][i]:i+1)+'</span><span class="who">'+pav(r.pseudo,r.deco)+'<span class="wn"><span class="nm">'+pname(r.pseudo,r.deco,me?' <small>(vous)</small>':'')+'</span><small>'+esc(rp.titre||'')+' · Niv. '+(rp.niveau||1)+' · '+repBadge(rp)+'</small></span></span><span class="val"><b class="rep-sc">'+(rp.score||0)+'<i>/100</i></b><small>'+String(rp.taux??0).replace('.',',')+' % · '+nf(rp.nb||0)+' pronos</small></span></div>'}).join('')+'</div>';
}
function repCard(rp){if(!rp||rp.nb==null)return '';
  const c=rp.c||{},bar=(k,l,w)=>'<div class="rep-bar"><span>'+l+' <i>'+w+'</i></span><em><i style="width:'+(c[k]||0)+'%"></i></em><b>'+(c[k]||0)+'</b></div>';
  return '<div class="rep-card" style="--dv:'+(REP_DIV[rp.division]||'#D9A441')+'"><div class="rep-top"><div><b class="rep-t">'+esc(rp.titre||'')+'</b><small>Niveau '+(rp.niveau||1)+' · Division '+esc(rp.division||'')+'</small></div><div class="rep-ring" style="--p:'+(rp.score||0)+'"><b>'+(rp.score||0)+'</b><small>/100</small></div></div>'+
    '<div class="rep-k"><div><b>'+String(rp.taux??0).replace('.',',')+' %</b><small>Réussite</small></div><div><b>'+nf(rp.nb||0)+'</b><small>Pronostics</small></div><div><b>'+(rp.score||0)+'/100</b><small>Réputation</small></div></div>'+
    '<details class="rep-det"><summary>Détail de la note</summary>'+bar('reussite','Réussite','30 %')+bar('difficulte','Difficulté','20 %')+bar('forme','Forme 30 jours','20 %')+bar('regularite','Régularité','15 %')+bar('volume','Nombre de pronos','15 %')+
    '<p class="pf-note">Cote moyenne des pronos réussis : '+String(rp.cote_moy||'–').replace('.',',')+(rp.n30?' · 30 derniers jours : '+rp.n30+' pronos, '+String(rp.taux30??0).replace('.',',')+' % réussis':' · Aucun prono terminé ces 30 derniers jours')+'</p></details></div>'}
const WEEK_PRIZE=[200000,100000,60000];
// Niveau, XP et réussite : seulement si le serveur les envoie (classement de la semaine), sinon l'ancien texte
function boardStats(r){const d=r.deco||{},g=r.gagnes||0,n=g+(d.perdus||0);
  return (d.xp!=null?'<small class="b-lv">Niv. '+lvInfo(d.xp).L+' · '+nf(d.xp)+' XP</small>':'')+
    '<small>'+(d.perdus!=null&&n?Math.round(g/n*100)+' % de réussite · '+nf(g)+(g>1?'\u00a0gagnés':'\u00a0gagné')+'\u00a0sur\u00a0'+nf(n):g+' paris gagnés')+'</small>'}
function boardRows(b,mode,emptyMsg,prizes){
  if(b==null)return skel('rows',8);
  if(b==='err')return '<div class="empty">Impossible de charger le classement pour le moment.</div>';
  const key=mode==='week'?'hebdo':mode==='season'?'mensuel':'diamants';
  const adm=r=>r.deco&&r.deco.adm?1:0;const rows=b.slice().sort((x,y)=>adm(x)-adm(y)||(y[key]||0)-(x[key]||0)||(y.diamants||0)-(x.diamants||0));
  if(!rows.length)return '<div class="empty">'+(emptyMsg||'Personne au classement pour l\'instant.')+'</div>';
  return '<div class="board">'+rows.map((r,i)=>{const me=session&&r.pseudo.toLowerCase()===session.pseudo.toLowerCase();
    const A=adm(r);return '<div class="brow r'+(A?'x':i+1)+(me?' me':'')+'" data-prof="'+esc(r.pseudo)+'" role="button" tabindex="0" title="Voir le profil"><span class="rk">'+(A?'🛡️':i<3?['🥇','🥈','🥉'][i]:i+1)+'</span><span class="who">'+pav(r.pseudo,r.deco)+'<span class="wn"><span class="nm">'+pname(r.pseudo,r.deco,me?' <small>(vous)</small>':'')+'</span>'+boardStats(r)+'</span></span><span class="val">'+(prizes&&i<3&&!adm(r)?'<em class="prize p'+(i+1)+'">+'+nf((Array.isArray(prizes)?prizes:WEEK_PRIZE)[i])+' 🪙</em>':'')+'<b>'+nf(r[key]||0)+' 💎</b><small>'+(mode==='week'?'cette semaine':mode==='season'?'ce mois':'au total')+'</small></span></div>'}).join('')+'</div>';
}
function renderBoard(){
  if(ui.boardMode==='all'){ui.boardMode='rep';if(ui.boards.rep==null)loadBoard()}
  let mode=ui.boardMode,b=ui.boards[mode];
  if(mode==='rep')return pageHero('ph-board','🏅','Réputation','Le vrai niveau des pronostiqueurs : pas les pièces, la qualité des pronos.')+boardSeg(true)+
    '<div class="rep-info"><b>Comment est calculée la réputation ?</b><span>Note sur 100, mise à jour automatiquement : réussite (30 %), difficulté des pronos réussis (20 %), forme des 30 derniers jours (20 %), régularité semaine après semaine (15 %) et nombre de pronostics (15 %).</span></div>'+
    (b==='off'?'<div class="empty">Le classement de réputation arrive bientôt.</div>':repRows(b));
  if(mode==='amis'){const n=Array.isArray(b)?b.length:0;
    return pageHero('ph-board','👥','Entre amis','Toi et tes amis, sur les diamants gagnés cette semaine. Remis à zéro chaque lundi.')+boardSeg(true)+
      (b==='off'?'<div class="empty">Le classement entre amis arrive bientôt.</div>':boardRows(b,'week','')+
       (Array.isArray(b)&&n<2?'<div class="am-vide"><p>Ajoute des amis pour vous comparer chaque semaine.</p><button class="pbtn" data-social="amis">🤝 Trouver des amis</button></div>':''))}
  if(mode==='week'&&b==='old'){mode='all';b=ui.boards.all}
  if(mode==='season'){const now=new Date(),end=new Date(now.getFullYear(),now.getMonth()+1,1);
    return pageHero('ph-board','🏆','Classement','Réputation, semaine ou saison du mois : à toi de grimper !')+boardSeg(true)+
      '<div class="wprize"><b>🗓️ '+saisonNom()+'</b><div class="wp-row">'+[400000,200000,100000].map((v,i)=>'<span>'+['🥇','🥈','🥉'][i]+' '+nf(v)+' 🪙</span>').join('')+'</div><small>Classement des diamants gagnés ce mois-ci. Fin dans '+leftTxt(end-now)+'. Le 1er gagne aussi le titre « Champion de saison ».</small></div>'+
      (b==='off'?'<div class="empty">Les saisons arrivent bientôt.</div>':boardRows(b,'season','Personne n\'a encore gagné de diamants ce mois-ci.',[400000,200000,100000]))}
  return pageHero('ph-board','🏆','Classement','Le classement de la semaine repart à zéro chaque lundi : tout le monde a sa chance !')+boardSeg(true)+
    (mode==='week'?weekPrizeBox():'')+
    boardRows(b,mode,mode==='week'?'Personne n\'a encore gagné de diamants cette semaine. À vous de jouer !':'',mode==='week');
}
const LG_ERR={nom_invalide:'Le nom doit faire entre 2 et 30 caractères.',trop_de_ligues:'10 ligues maximum par joueur.',code_inconnu:'Aucune ligue avec ce code.',ligue_pleine:'Cette ligue est complète (50 joueurs).',pas_membre:'Vous ne faites pas partie de cette ligue.',session:'Session expirée, reconnectez-vous.'};
const isMissingFn=e=>!LG_ERR[e.code]&&/function|PGRST2|schema cache/i.test(e.message||'');
async function loadLigues(){
  if(!session){ui.ligues=[];return}
  try{ui.ligues=await rpc('mes_ligues',{p_token:session.token})||[]}catch(e){ui.ligues=isMissingFn(e)?'off':'err'}
  if(ui.tab==='chat'&&ui.social==='ligues')renderView();
}
async function loadLigueBoard(code){
  ui.ligueBoard=null;
  try{ui.ligueBoard=await rpc('ligue_classement',{p_token:session.token,p_code:code})}catch(e){ui.ligueBoard='err';if(e.code==='pas_membre'){ui.ligue=null;loadLigues()}}
  if(ui.tab==='chat'&&ui.social==='ligues'&&ui.ligue===code)renderView();
}
function renderLigues(){
  const hero=pageHero('ph-league','👥','Ligues entre potes','Créez une ligue, envoyez le code à vos amis et affrontez-les dans votre propre classement.');
  if(!session)return hero+'<div class="lg-forms"><p style="margin:0;color:var(--muted)">Connectez-vous pour créer ou rejoindre une ligue.</p><button class="btn" data-auth="signup">Créer mon compte</button></div>';
  const L=ui.ligues;
  if(L==='off')return hero+'<div class="empty">Les ligues ne sont pas encore activées.<br><small>Il faut ajouter la partie « social » dans Supabase.</small></div>';
  if(ui.ligue){
    const lg=(Array.isArray(L)?L:[]).find(x=>x.code===ui.ligue)||{code:ui.ligue,nom:'Ma ligue',membres:0};
    return '<button class="back" data-ligue="">← Mes ligues</button><div class="phero ph-league" data-ic="🏆"><b>'+esc(lg.nom)+'</b><span>Code <b class="code">'+lg.code+'</b>'+(lg.membres?' · '+lg.membres+' membre'+(lg.membres>1?'s':''):'')+'</span><div class="pop-btns" style="margin-top:12px;justify-content:flex-start"><button class="pbtn light" data-ligue-share="'+lg.code+'" data-nom="'+esc(lg.nom)+'">📤 Inviter des amis</button></div></div>'+
      boardSeg()+boardRows(ui.ligueBoard,ui.boardMode==='season'||ui.boardMode==='rep'?'week':ui.boardMode,ui.boardMode==='week'?'Personne n\'a encore gagné de diamants cette semaine.':'')+
      '<button class="leave" data-ligue-leave="'+lg.code+'">Quitter la ligue</button>';
  }
  const list=L==null?skel('rows',4):L==='err'?'<div class="empty">Impossible de charger vos ligues.</div>':!L.length?'<div class="empty">Vous n\'êtes dans aucune ligue. Créez-en une et invitez vos amis !</div>':
    L.map(l=>'<button class="lgc" data-ligue="'+l.code+'"><span class="lgi" style="--h:'+hashH(l.nom)+'">👥</span><span><b>'+esc(l.nom)+'</b><small>'+l.membres+' membre'+(l.membres>1?'s':'')+' · code '+l.code+'</small></span><span class="arr">›</span></button>').join('');
  return hero+'<div class="lg-forms"><form id="lgCreate" class="lg-f" autocomplete="off"><input id="lgName" maxlength="30" placeholder="Nom de la ligue (ex. Les potes du foot)"><button type="submit">Créer</button></form>'+
    '<form id="lgJoin" class="lg-f" autocomplete="off"><input id="lgCode" maxlength="6" placeholder="Code reçu (6 caractères)" autocapitalize="characters"><button type="submit">Rejoindre</button></form><div class="err" id="lgErr"></div></div>'+
    '<h3 class="day">Mes ligues</h3>'+list;
}
function renderView(){
  if(state.inv&&(state.inv.boost25||0)>0){state.inv.boost=(state.inv.boost||0)+state.inv.boost25;state.inv.boost25=0;save()}
  if(ui.tab==='classement'){ui.tab='chat';ui.social='board'}
  setView(ui.tab==='matchs'?renderMatches():ui.tab==='paris'?renderBets():ui.tab==='boutique'?renderShop():ui.tab==='chat'?renderSocial():ui.tab==='live'?renderLive():ui.tab==='bj'?renderGames():ui.tab==='club'?(window.renderClub?renderClub():''):ui.tab==='surv'?renderSurv():ui.tab==='invite'?renderInvite():ui.tab==='prog'?renderProg():renderRules());
}
// Affichage de la page : si le contenu est identique et que personne n'a touché à la page depuis,
// on garde l'affichage tel quel (pas de clignotement, pas de calcul inutile sur téléphone).
let _vH=null,_vDirty=true,_vMO=null;
function _vReal(L){return L.some(r=>!(r.type==='attributes'&&r.target.id==='view'))}
function setView(h){const v=$('#view');if(!v)return;
  if(!_vMO&&window.MutationObserver){_vMO=new MutationObserver(L=>{if(_vReal(L))_vDirty=true});_vMO.observe(v,{childList:true,subtree:true,attributes:true,characterData:true})}
  if(_vMO&&_vReal(_vMO.takeRecords()))_vDirty=true;
  if(h===_vH&&!_vDirty)return;
  v.innerHTML=h;_vH=h;
  if(window.PC_TR&&window.PC_LANG==='en')PC_TR(v);
  if(_vMO)_vMO.takeRecords();_vDirty=false}

/* --- Installation de l'appli (PWA) --- */
let deferredPrompt=null;
const standalone=()=>(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;
  // Chrome ne propose l'installation que si l'appli n'est PAS installée : on oublie donc une ancienne installation (appli supprimée)
  if(lsGet('pc_installed')==='1'){lsSet('pc_installed',null);landingRender()}if(lsGet('pc_inst_hide')==='app')lsSet('pc_inst_hide',null);
  if(ui.tab==='matchs')renderView()});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;lsSet('pc_inst_hide','app');toast('📲 PronoClub est installé !');renderView()});
function installBanner(){
  if(standalone()||lsGet('pc_inst_hide'))return'';
  if(!deferredPrompt&&!isIOS)return'';
  return '<div class="install"><img src="icons/icon-192.png" alt=""><div><b>Installez l\'appli PronoClub</b><br><span style="color:var(--muted)">Une icône sur votre écran d\'accueil, en plein écran.</span></div><button class="go" id="installBtn">Installer</button><button class="no" id="installHide" aria-label="Masquer">×</button></div>';
}
function iosHelp(){
  $('#authBox').innerHTML='<div class="brand"><i>⚽</i>Prono<span>Club</span></div><p class="lead">Pour installer l\'appli sur iPhone :</p><ol class="ios-steps"><li>Ouvrez ce site dans <b>Safari</b>.</li><li>Touchez le bouton <b>Partager</b> (le carré avec une flèche vers le haut).</li><li>Choisissez <b>« Sur l\'écran d\'accueil »</b>, puis <b>Ajouter</b>.</li></ol><div class="menu"><button id="closeAuth">J\'ai compris</button></div>';
  $('#authModal').classList.add('open');
}
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));


/* --- Page d'installation (s'ouvre quand on arrive depuis un lien) --- */
const UA=navigator.userAgent||'';
const isAndroid=/android/i.test(UA);
const inApp=/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Snapchat|Twitter|Line\//i.test(UA);
const appName=/Instagram/i.test(UA)?'Instagram':/TikTok|musical_ly|Bytedance/i.test(UA)?'TikTok':/Snapchat/i.test(UA)?'Snapchat':/FBAN|FBAV|FB_IAB/i.test(UA)?'Facebook':'cette appli';
function landingHelp(){
  const url=location.href.split('#')[0];
  if(inApp&&isAndroid)return '<h4>📲 Encore une étape</h4><p>'+appName+' ne permet pas d\'installer d\'appli. Ouvrez PronoClub dans <b>Chrome</b> :</p><ol><li>Touchez <b>⋮</b> en haut à droite.</li><li>Choisissez <b>« Ouvrir dans le navigateur »</b> (ou « Ouvrir dans Chrome »).</li><li>Dans Chrome, touchez à nouveau <b>Installer l\'appli</b>.</li></ol><button class="cp" data-lcopy="1">📋 Copier le lien</button>';
  if(inApp)return '<h4>📲 Encore une étape</h4><p>'+appName+' ne permet pas d\'installer d\'appli. Ouvrez PronoClub dans <b>Safari</b> :</p><ol><li>Touchez <b>⋯</b> en haut à droite.</li><li>Choisissez <b>« Ouvrir dans le navigateur externe »</b> (ou « Ouvrir dans Safari »).</li><li>Dans Safari, touchez à nouveau <b>Installer l\'appli</b>.</li></ol><button class="cp" data-lcopy="1">📋 Copier le lien (à coller dans Safari)</button>';
  if(isIOS)return '<h4>📲 Installer sur iPhone (10 secondes)</h4><ol><li>Touchez le bouton <b>Partager</b> <span style="display:inline-block;border:2px solid #e5126b;border-radius:5px;padding:0 5px;font-weight:900;color:#e5126b">↑</span> en bas de Safari (ou en haut, à côté de l\'adresse).</li><li>Faites défiler et choisissez <b>« Sur l\'écran d\'accueil »</b>.</li><li>Touchez <b>Ajouter</b> : l\'icône PronoClub apparaît sur votre téléphone 🎉</li></ol>';
  if(isAndroid)return '<h4>📲 Installer sur Android</h4><ol><li>Touchez le menu <b>⋮</b> en haut à droite de Chrome.</li><li>Choisissez <b>« Installer l\'application »</b> (ou « Ajouter à l\'écran d\'accueil »).</li><li>Confirmez avec <b>Installer</b> 🎉</li></ol>';
  return '<h4>💻 Sur ordinateur</h4><p>Cliquez sur l\'icône <b>Installer</b> à droite de la barre d\'adresse (Chrome ou Edge). Ou ouvrez ce lien sur votre téléphone :</p><button class="cp" data-lcopy="1">📋 Copier le lien</button>';
}
function landingRender(){
  const el=$('#landing');if(!el)return;
  const done=lsGet('pc_installed')==='1';
  el.innerHTML='<div class="lw"><img class="lg" src="icons/icon-192.png" alt=""><h1>Prono<span>Club</span></h1><p class="tg">Les paris sportifs <b>100 % gratuits</b><br>sur les vrais matchs du jour.</p>'+
   '<div class="ft"><div><i>🪙</i><span><b>20 000 pièces offertes</b> chaque jour, sans payer</span></div><div><i>⚽</i><span>Foot, NBA, tennis, NHL… et <b>tous les sports en direct</b></span></div><div><i>💎</i><span>Gagnez des <b>diamants</b> et défiez vos potes en ligue</span></div></div>'+
   (done?'<button class="ib" id="lInstall">✅ Appli installée</button><p class="ok">Ouvrez PronoClub depuis l\'icône sur votre écran d\'accueil.</p>':'<button class="ib" id="lInstall">📲 Installer l\'appli</button>')+
   '<div class="hp" id="lHelp"></div><button class="sk" id="lSkip">Continuer sur le site →</button><p class="legal-l"><a href="pronostics-du-jour.html">Pronos du jour</a> · <a href="guides.html">Guides</a> · <a href="a-propos.html">À propos</a> · <a href="confidentialite.html">Confidentialité</a> · <a href="mentions-legales.html">Mentions légales</a> · <a href="contact.html">Contact</a></p></div>';
}
function landingOpen(){const el=$('#landing');if(!el)return;landingRender();el.classList.add('open')}
function landingClose(){const el=$('#landing');if(el)el.classList.remove('open');try{sessionStorage.setItem('pc_land','1')}catch(e){}}
(function(){
  const el=document.createElement('div');el.id='landing';document.body.appendChild(el);
  let seen=null;try{seen=sessionStorage.getItem('pc_land')}catch(e){}
  // nombre de visites (une par session de navigation)
  let nv=+lsGet('pc_nv')||0;if(!seen){nv++;lsSet('pc_nv',String(nv))}
  // lien de la bio Instagram (prono-club.fr/?app) ou ouverture depuis Instagram/TikTok : la fenêtre d'installation s'ouvre tout de suite
  const q0=new URLSearchParams(window.__q0||location.search),force=q0.has('app')||q0.has('installer')||q0.get('utm_source')==='instagram',fromSocial=inApp&&!seen;
  if(!standalone()&&lsGet('pc_installed')!=='1'&&(force||fromSocial)){lsSet('pc_land_vu','1');landingOpen()}
  else if(!standalone()&&!seen&&nv>=3&&!lsGet('pc_land_vu')&&lsGet('pc_installed')!=='1'){lsSet('pc_land_vu','1');landingOpen()}
  el.addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;
    if(t.id==='lSkip'){landingClose();return}
    if(t.dataset.lcopy){copyText(location.origin+location.pathname+'?app');return}
    if(t.id==='lInstall'){
      if(lsGet('pc_installed')==='1'){landingClose();return}
      if(deferredPrompt&&!inApp){deferredPrompt.prompt();deferredPrompt.userChoice.then(r=>{deferredPrompt=null;if(r&&r.outcome==='accepted'){lsSet('pc_installed','1');landingRender()}}).catch(()=>{});return}
      if(inApp&&isAndroid){location.href='intent://'+location.host+location.pathname+'?app#Intent;scheme=https;package=com.android.chrome;end'}
      const h=$('#lHelp');h.innerHTML=landingHelp();h.classList.add('open');h.scrollIntoView({behavior:'smooth',block:'center'});return}
  });
})();
window.addEventListener('appinstalled',()=>{lsSet('pc_installed','1');landingRender()});

/* --- Écran de connexion --- */
function openAuth(msg){
  const m=ui.authMode;
  const brand='<div class="brand"><i>⚽</i>Prono<span>Club</span></div>';
  if(session&&m==='menu'){
    $('#authBox').innerHTML=brand+'<p class="lead">Connecté en tant que <b style="color:var(--text)">'+esc(session.pseudo)+'</b></p><div class="menu"><button data-notifs="1">🔔 Notifications</button><button data-tab="regles">📖 Règles du jeu</button><button id="doLogout">Se déconnecter</button><button id="closeAuth">Fermer</button></div>';
  }else{
    const par=lsGet('pc_parrain');
    $('#authBox').innerHTML=brand+'<p class="lead">Paris sportifs gratuits sur les vrais matchs.<br>20 000 pièces offertes chaque jour !</p>'+
    (par&&m==='signup'?'<div class="parr">🎁 Invité par <b>'+esc(par)+'</b> : +'+nf(PARRAIN_BONUS)+' pièces offertes à l\'inscription</div>':'')+
    '<div class="seg"><button data-auth="login" class="'+(m==='login'?'on':'')+'">Se connecter</button><button data-auth="signup" class="'+(m==='signup'?'on':'')+'">Créer un compte</button></div>'+
    '<form id="authForm" autocomplete="on">'+
    (m==='signup'?'<label for="fEmail">Adresse e-mail</label><input id="fEmail" name="email" type="email" autocomplete="email" maxlength="120" required>':'')+
    '<label for="fPseudo">'+(m==='signup'?'Pseudo':'Pseudo ou adresse e-mail')+'</label><input id="fPseudo" name="username" autocomplete="username" maxlength="'+(m==='signup'?20:120)+'" required>'+
    (m==='signup'?'<div class="hint">3 à 20 caractères : lettres, chiffres, _ . -</div>':'')+
    '<label for="fMdp">Mot de passe</label><input id="fMdp" name="password" type="password" autocomplete="'+(m==='signup'?'new-password':'current-password')+'" required>'+
    (m==='signup'?'<div class="hint">Au moins 6 caractères.</div><label class="mail-ok"><input type="checkbox" id="fMail"> <span>J\'accepte de recevoir par e-mail les nouveautés, bonus et offres de PronoClub. Je peux me désabonner à tout moment.</span></label><div class="hint">En créant un compte, tu acceptes les <a href="conditions-utilisation.html" target="_blank">conditions d\'utilisation</a> et la <a href="confidentialite.html" target="_blank">politique de confidentialité</a>.</div>':'')+
    '<button class="btn" type="submit" id="authSubmit">'+(m==='signup'?'Créer mon compte':'Se connecter')+'</button><div class="err" id="authErr">'+(msg?esc(msg):'')+'</div></form>'+
    '<button class="later" id="closeAuth">Continuer sans compte</button>';
  }
  $('#authModal').classList.add('open');
  const f=$('#fPseudo');if(f)setTimeout(()=>f.focus(),50);
}
function closeAuth(){$('#authModal').classList.remove('open')}
document.addEventListener('submit',async e=>{
  if(e.target.id!=='authForm')return;
  e.preventDefault();
  const p=$('#fPseudo').value.trim(),w=$('#fMdp').value,btn=$('#authSubmit'),er=$('#authErr');
  btn.disabled=true;er.textContent='';
  try{let res;
    if(ui.authMode==='signup'){
      const par=lsGet('pc_parrain');
      const em=($('#fEmail').value||'').trim(),mo=!!$('#fMail').checked,nf2=e1=>!ERR[e1.code]&&/function|PGRST2|schema cache/i.test(e1.message||'');
      try{const a={p_pseudo:p,p_mdp:w,p_email:em,p_mail_ok:mo};if(par)a.p_parrain=par;res=await rpc('inscription_email',a)}
      catch(e0){if(!nf2(e0))throw e0;
        try{res=await rpc('inscription',par?{p_pseudo:p,p_mdp:w,p_parrain:par}:{p_pseudo:p,p_mdp:w})}
        catch(e1){if(par&&nf2(e1))res=await rpc('inscription',{p_pseudo:p,p_mdp:w});else throw e1}}
      lsSet('pc_parrain',null);
    }else{try{res=await rpc('connexion2',{p_login:p,p_mdp:w})}catch(e2){if(!ERR[e2.code]&&/function|PGRST2|schema cache/i.test(e2.message||''))res=await rpc('connexion',{p_pseudo:p,p_mdp:w});else throw e2}}
    await startSession(res)}
  catch(err){er.textContent=ERR[err.code]||'Connexion impossible. Vérifiez votre réseau et réessayez.'}
  btn.disabled=false;
});
function renderSlip(){
  const c=slipCalc();
  $('#slipCount').textContent=c.sels.length?'('+c.sels.length+')':'';
  const fab=$('#fab');fab.classList.toggle('hide',!c.sels.length);document.body.classList.toggle('slip-on',!!c.sels.length);
  const bn=document.getElementById('bnSlipN');if(bn){bn.textContent=c.sels.length||'';bn.style.display=c.sels.length?'':'none'}
  fab.innerHTML='<span>🧾 Coupon · '+c.sels.length+'</span><span>Gain possible '+nf(c.gain)+' '+payCur()+'</span>';
  if(!c.sels.length){
    $('#slipBody').innerHTML='<div class="empty">Votre coupon est vide.<br>Cliquez sur une cote pour l\'ajouter.<br><br>Il vous reste <b style="color:var(--coin)">'+nf(state.coins)+' 🪙</b> à parier aujourd\'hui.</div>';
    $('#slipFoot').innerHTML='';return;
  }
  const qs=k=>'<div class="quickstake">'+[50,100,250,500].map(n=>'<button data-qs="'+k+'" data-v="'+n+'">'+n+'</button>').join('')+'<button data-qs="'+k+'" data-v="max">Max</button></div>';
  let body='';
  if(c.sels.length>1||ui.mode==='combi')body+='<div class="seg" style="margin-bottom:10px"><button data-mode="simple" class="'+(ui.mode==='simple'?'on':'')+'" style="flex:1">Simple</button><button data-mode="combi" class="'+(ui.mode==='combi'?'on':'')+'" style="flex:1">Combiné</button></div>';
  body+=c.sels.map(s=>{const k=selKey(s),o=getOpt(s.m,s.mk,s.opt);
    return '<div class="sel"><div class="top"><div><div class="pick">'+esc(o.label)+'</div><div class="sub">'+esc(mkTitle(marketOf(s.m,s.mk),s.m))+'</div><div class="sub">'+esc(s.m.home+' – '+s.m.away)+(s.open?'':' · <span style="color:var(--bad)">commencé</span>')+'</div></div><div style="display:flex;align-items:flex-start"><span class="o">'+foN(s.odds)+'</span><button class="rm" data-rm="'+k+'" aria-label="Retirer">×</button></div></div>'+
    (ui.mode==='simple'?'<div class="stake"><input type="number" min="1" step="1" inputmode="numeric" data-stake="'+k+'" value="'+(ui.stakes[k]??'')+'" aria-label="Mise"><span class="g" data-g="'+k+'">→ '+nf((Math.floor(+ui.stakes[k]||0))*s.odds*c.bm)+' '+payCur()+'</span></div>'+qs(k):'')+'</div>'}).join('');
  if(ui.mode==='combi')body+=c.groups.filter(g=>g.mm).map(g=>'<div class="mm-row"><span>🧩 Combiné même match<small>'+esc(g.m.home+' – '+g.m.away)+' · '+g.list.length+' paris</small></span><b>'+(g.odds?foN(g.odds):'✗')+'</b></div>').join('');
  else if(c.sels.length>1&&new Set(c.sels.map(s=>s.matchId)).size<c.sels.length)body+='<div class="mm-hint">🧩 Astuce : passe en <b>Combiné</b> pour créer un <b>combiné même match</b> avec une seule grosse cote.</div>';
  if(ui.mode==='combi')body+='<div class="sel"><div class="row"><span>Cote totale</span><span class="v" style="color:var(--acc)">'+fo(c.combiOdds)+'</span></div><div class="stake"><input type="number" min="1" step="1" inputmode="numeric" data-stake="__combi" value="'+ui.combi+'" aria-label="Mise du combiné"></div>'+qs('__combi')+'</div>';
  $('#slipBody').innerHTML=body;
  $('#slipFoot').innerHTML=slipFootHtml(c);
}
function slipFootHtml(c){
  const ex=(id,icon,label,on,n)=>{const dis=!c.single||n<=0;return '<label class="'+(dis?'off':'')+'"><input type="checkbox" data-ex="'+id+'" '+(on&&!dis?'checked':'')+' '+(dis?'disabled':'')+'>'+icon+' '+label+' <span style="margin-left:auto;color:var(--muted)">×'+n+'</span></label>'};
  let extras='';
  if(state.inv.boost>0||state.inv.shield>0||(state.inv.boost25||0)>0)extras='<div class="extras">'+('')+(state.inv.boost>0?ex('boost','🚀','Boost +10 %',ui.boost,state.inv.boost):'')+(state.inv.shield>0?ex('shield','🛡️','Assurance',ui.shield,state.inv.shield):'')+(!c.single?'<span style="font-size:12px;color:var(--muted)">Bonus utilisables sur un seul pari (1 simple ou 1 combiné).</span>':'')+'</div>';
  const pay='<div class="paych"><span>Si je gagne, je veux :</span><div class="seg"><button data-pay="d" class="'+(ui.pay!=='c'?'on':'')+'">💎 Des diamants</button><button data-pay="c" class="'+(ui.pay==='c'?'on':'')+'">🪙 Des pièces</button></div><small>'+(ui.pay==='c'?'Les pièces gagnées s\'ajoutent à tes pièces pour rejouer. Elles ne comptent pas pour le classement.':'Les diamants comptent pour le classement et servent dans la boutique.')+'</small></div>';
  // bonus du Nouvel An : rappel avant minuit, plafond du solde pendant les 5 minutes
  const cap=ui.pay==='c'?2e6:5e7,av=NX_DEB-nxNow();
  const nx=c.nx>1?'<div class="nya-note on"><b>🎆 Cotes ×356 appliquées</b>'+(c.gain>cap?'<small>'+(ui.pay==='c'?'Attention : le solde de pièces est limité à 2 000 000.':'Attention : le solde de diamants est limité à 50 000 000.')+'</small>':'')+'</div>':
    av>0&&av<12*3600e3&&c.sels.length?'<div class="nya-note"><b>🎆 Attends minuit pour valider</b><small>De 00h00 à 00h05, toutes les cotes sont ×356. Avant, la cote est normale.</small></div>':'';
  return nx+extras+pay+'<div class="row"><span>Mise totale</span><span class="v" style="color:var(--coin)">'+nf(c.total)+' 🪙</span></div>'+
   '<div class="row big"><span>Gain possible</span><span class="v">'+nf(c.gain)+' '+payCur()+'</span></div>'+
   '<button class="btn" id="place" '+(c.err?'disabled':'')+'>Valider le pari</button><div class="err">'+(c.err||'')+'</div>';
}
function refreshSlipNumbers(){
  const c=slipCalc();
  if(ui.mode==='simple')for(const s of c.sels){const k=selKey(s),el=document.querySelector('[data-g="'+k+'"]');if(el)el.textContent='→ '+nf((Math.floor(+ui.stakes[k]||0))*s.odds*c.bm)+' '+payCur()}
  $('#slipFoot').innerHTML=slipFootHtml(c);
  $('#fab').innerHTML='<span>🧾 Coupon · '+c.sels.length+'</span><span>Gain possible '+nf(c.gain)+' 💎</span>';
}
function renderAll(){renderHeader();renderView();renderSlip()}

let tt;
function toast(msg,ms){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),ms||2800)}

