/* PronoClub — chat du salon façon messagerie pro :
   appui long (ou clic droit) sur un message → panneau du bas : réactions, Répondre, Copier, Mentionner, Profil, Supprimer, Signaler.
   Réponses citées, séparateurs de jours, double-tap = ❤️, bouton « nouveaux messages », emojis dans la barre d'écriture.
   Chargé après app.js (remplace chatListHtml et l'ouverture des réactions au simple clic). */
(function(){
  const CP={re:null,newN:0,lastCount:0};
  const QUICK=['👍','👎','🔥','😂','😮','❤️'];
  const MORE=['😢','👏','😍','🤣','😡','🙏','💯','⚽','🏆','🥳','😭','🤔','👀','🎯','💪','🤝','😅','🙌','✅','❌','💸','🍀','😎','🤞','🫡','😱'];
  const TYPE_E=['😂','🔥','⚽','🏆','💪','😎','🤣','😍','🙏','👏','💯','😱','🤞','🍀','💸','😭','🤔','👀','🥳','❤️'];
  const RE=/^\[re:(\d+)\]\s*/;
  const parse=t=>{t=String(t||'');const m=RE.exec(t);return m?{re:+m[1],txt:t.slice(m[0].length)}:{re:null,txt:t}};
  const find=id=>chat.msgs.find(m=>m.id==id);
  const meP=()=>session&&session.pseudo.toLowerCase();
  const dayLbl=t=>{const d=new Date(t),k=dkey(d),y=new Date();y.setDate(y.getDate()-1);
    if(k===today())return 'Aujourd\'hui';if(k===dkey(y))return 'Hier';
    const s=d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});return s.charAt(0).toUpperCase()+s.slice(1)};
  const short=(t,n)=>{t=parse(t).txt;return t.length>n?t.slice(0,n-1)+'…':t};

  /* ---------- liste des messages ---------- */
  window.chatListHtml=chatListHtml=function(){
    if(chat.state==='off')return '<div class="chat-empty">💬 Le chat n\'est pas encore activé.<br><small>Il faut ajouter la partie « chat » dans Supabase.</small></div>';
    if(chat.state==='loading'&&!chat.msgs.length)return skel('chat',6);
    if(!chat.msgs.length)return '<div class="chat-empty">👋 Aucun message pour l\'instant.<br>Lancez la discussion !</div>';
    const me=meP();let prev=null,pday=null;
    return chat.msgs.map(m=>{const day=dkey(new Date(m.cree_le));let sep='';if(day!==pday){sep='<div class="cm-day"><span>'+dayLbl(m.cree_le)+'</span></div>';pday=day;prev=null}
      const mine=m.pseudo.toLowerCase()===me,same=prev&&prev.pseudo===m.pseudo&&(new Date(m.cree_le)-new Date(prev.cree_le))<300000;prev=m;
      const P=parse(m.texte),del=/^🚫/.test(P.txt),o=P.re&&find(P.re);
      const q=P.re&&!del?'<div class="cm-q" data-cmq="'+P.re+'">'+(o?'<b>'+(o.pseudo.toLowerCase()===me?'Vous':esc(o.pseudo))+'</b><span>'+esc(short(o.texte,90))+'</span>':'<span>↩️ Réponse à un message plus ancien</span>')+'</div>':'';
      return sep+'<div class="cm'+(mine?' me':'')+(same?' same':'')+(del?' del':'')+'" data-cmid="'+m.id+'">'+
        (!mine&&!same?'<span class="cm-pf" data-prof="'+esc(m.pseudo)+'" role="button" title="Voir le profil">'+pav(m.pseudo,m.deco)+'</span>':'<span class="av-sp"></span>')+
        '<div class="cb">'+(!same?'<div class="cn">'+(mine?'Vous':'<span class="cm-pf" data-prof="'+esc(m.pseudo)+'" role="button" title="Voir le profil">'+pname(m.pseudo,m.deco)+'</span>')+' <small>'+hhmm(m.cree_le)+'</small></div>':'')+
        '<div class="ct">'+q+(del?'<i class="cm-delt">'+esc(P.txt)+'</i>':mention(P.txt))+'</div>'+(del?'':'<button class="cm-more" data-cmmore="'+m.id+'" aria-label="Options du message">⋯</button>')+'<div class="rx">'+rxHtml(m.id)+'</div></div></div>'}).join('')+
      (chat.state==='err'?'<div class="chat-empty small">Connexion perdue, nouvelle tentative…</div>':'')};

  /* nouveaux messages pendant qu'on lit plus haut → pastille « ↓ » */
  const _rcl=renderChatList;window.renderChatList=renderChatList=function(){
    const el=document.getElementById('chatList');const wasReady=el&&el.dataset.ready,atB=el?el.scrollHeight-el.scrollTop-el.clientHeight<80:true;
    const n=chat.msgs.length,added=wasReady?Math.max(0,n-CP.lastCount):0;CP.lastCount=n;
    _rcl();
    if(!el)return;if(added&&!atB)CP.newN+=added;if(atB)CP.newN=0;pill();bar();emojiBtn()};
  function pill(){const L=document.getElementById('chatList');if(!L)return;let p=document.getElementById('cmNew');
    if(!CP.newN){if(p)p.remove();return}
    if(!p){p=document.createElement('button');p.id='cmNew';p.className='cm-new';L.parentNode.insertBefore(p,L.nextSibling)}
    p.textContent='↓ '+CP.newN+' nouveau'+(CP.newN>1?'x':'')+' message'+(CP.newN>1?'s':'')}
  document.addEventListener('scroll',e=>{if(e.target&&e.target.id==='chatList'){const L=e.target;if(L.scrollHeight-L.scrollTop-L.clientHeight<60&&CP.newN){CP.newN=0;pill()}}},true);

  /* ---------- répondre : barre au-dessus du champ ---------- */
  function bar(){const f=document.getElementById('chatForm');if(!f)return;let b=document.getElementById('cmReBar');const o=CP.re&&find(CP.re);
    if(!o){CP.re=null;if(b){b.remove();setTimeout(()=>{try{chatFit()}catch(_){}},0)}const i=document.getElementById('chatIn');if(i)i.maxLength=300;return}
    if(!b){b=document.createElement('div');b.id='cmReBar';b.className='cm-rebar';f.insertBefore(b,f.firstChild);setTimeout(()=>{try{chatFit(true)}catch(_){}},0)}
    b.innerHTML='<i>↩️</i><div><b>Répondre à '+(o.pseudo.toLowerCase()===meP()?'vous-même':esc(o.pseudo))+'</b><span>'+esc(short(o.texte,70))+'</span></div><button type="button" data-cmrex="1" aria-label="Annuler la réponse">✕</button>';
    const i=document.getElementById('chatIn');if(i)i.maxLength=300-('[re:'+o.id+'] ').length}
  function reply(id){CP.re=+id;bar();const i=document.getElementById('chatIn');if(i){i.focus();try{chatFit(true)}catch(e){}}}
  /* le préfixe de réponse est ajouté juste avant l'envoi */
  document.addEventListener('submit',e=>{if(e.target.id!=='chatForm'||!CP.re)return;const i=document.getElementById('chatIn');if(!i||!i.value.trim())return;
    const pre='[re:'+CP.re+'] ',sent=CP.re;i.value=pre+i.value.trim();
    setTimeout(function chk(){if(chat.sending){setTimeout(chk,150);return}
      if(i.value.startsWith(pre)){i.value=i.value.slice(pre.length);CP.re=sent}else CP.re=null;bar()},60)},true);

  /* ---------- emojis dans la barre d'écriture ---------- */
  function emojiBtn(){const f=document.getElementById('chatForm');if(!f||f.querySelector('.cm-eb'))return;
    const b=document.createElement('button');b.type='button';b.className='cm-eb';b.dataset.cmeb='1';b.setAttribute('aria-label','Emojis');b.textContent='😊';f.insertBefore(b,f.firstChild)}
  function emojiTray(){let t=document.getElementById('cmTray');if(t){t.remove();try{chatFit()}catch(_){}return}const f=document.getElementById('chatForm');if(!f)return;
    t=document.createElement('div');t.id='cmTray';t.className='cm-tray';t.innerHTML=TYPE_E.map(e=>'<button type="button" data-cmins="'+e+'">'+e+'</button>').join('');f.insertBefore(t,f.firstChild);try{chatFit(true)}catch(_){}}
  function insertAt(txt){const i=document.getElementById('chatIn');if(!i)return;const s=i.selectionStart==null?i.value.length:i.selectionStart,e2=i.selectionEnd==null?s:i.selectionEnd;
    if((i.value.length-(e2-s)+txt.length)>i.maxLength)return;i.value=i.value.slice(0,s)+txt+i.value.slice(e2);const p=s+txt.length;try{i.setSelectionRange(p,p)}catch(_){}ui.chatDraft=i.value;i.focus()}

  /* ---------- appui long / clic droit → panneau du bas ---------- */
  rxOpen=function(){};window.rxOpen=rxOpen;               // plus d'ouverture au simple clic
  let lp=null,lastTap={id:0,t:0};
  document.addEventListener('pointerdown',e=>{const cb=e.target.closest&&e.target.closest('#chatList .cm:not(.del) .cb');if(!cb||e.button>0)return;
    if(e.target.closest('[data-prof],a,button,.cm-q'))return;const cm=cb.closest('.cm');
    lp={id:cm.dataset.cmid,x:e.clientX,y:e.clientY,el:cm,t:setTimeout(()=>{if(!lp)return;lp.fired=1;cm.classList.add('press');try{navigator.vibrate&&navigator.vibrate(18)}catch(_){}sheet(lp.id)},430)};
    cm.classList.add('hold')},{passive:true});
  const cancel=()=>{if(lp){clearTimeout(lp.t);lp.el.classList.remove('hold');lp=null}};
  document.addEventListener('pointermove',e=>{if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>9)cancel()},{passive:true});
  document.addEventListener('pointerup',e=>{if(!lp)return;const fired=lp.fired,id=lp.id;cancel();
    if(fired)return;const now=Date.now();if(lastTap.id===id&&now-lastTap.t<320){lastTap={id:0,t:0};heart(id)}else lastTap={id,t:now}});
  document.addEventListener('pointercancel',cancel);
  document.addEventListener('contextmenu',e=>{const cb=e.target.closest&&e.target.closest('#chatList .cm:not(.del) .cb');if(!cb)return;e.preventDefault();if(!lp||!lp.fired)sheet(cb.closest('.cm').dataset.cmid)});
  function heart(id){if(!session||chat.rxOff)return;const L=chat.rx[id]||[],mine=L.find(x=>x.moi);if(mine&&mine.e==='❤️')return;
    const cm=document.querySelector('[data-cmid="'+id+'"] .cb');if(cm){const h=document.createElement('i');h.className='cm-heart';h.textContent='❤️';cm.appendChild(h);setTimeout(()=>h.remove(),900)}
    rxToggle(id,'❤️')}

  function sheet(id){close(true);const m=find(id);if(!m)return;const mine=m.pseudo.toLowerCase()===meP(),P=parse(m.texte),adm=typeof isAdmin==='function'&&isAdmin();
    const my=(chat.rx[id]||[]).find(x=>x.moi);
    const ov=document.createElement('div');ov.id='cmSheet';ov.className='cm-sh';
    const act=(k,ic,l,cls)=>'<button class="cm-a'+(cls?' '+cls:'')+'" data-cma="'+k+'"><i>'+ic+'</i><span>'+l+'</span></button>';
    ov.innerHTML='<div class="cm-sh-bg" data-cma="x"></div><div class="cm-sh-p" role="dialog" aria-label="Options du message"><div class="cm-sh-h"></div>'+
      '<div class="cm-sh-m"><b>'+(mine?'Vous':esc(m.pseudo))+' · '+hhmm(m.cree_le)+'</b><span>'+esc(short(m.texte,140))+'</span></div>'+
      '<div class="cm-sh-rx">'+QUICK.map(e=>'<button class="'+(my&&my.e===e?'on':'')+'" data-cmr="'+e+'">'+e+'</button>').join('')+'<button class="pl" data-cma="more" aria-label="Plus d\'emojis">＋</button></div>'+
      '<div class="cm-sh-more" hidden>'+MORE.map(e=>'<button class="'+(my&&my.e===e?'on':'')+'" data-cmr="'+e+'">'+e+'</button>').join('')+'</div>'+
      '<div class="cm-sh-l">'+act('rep','↩️','Répondre')+act('copy','📋','Copier le texte')+(!mine?act('at','@','Mentionner '+esc(m.pseudo))+act('prof','👤','Voir le profil de '+esc(m.pseudo)):'')+
      (mine||adm?act('del','🗑️',mine?'Supprimer mon message':'Supprimer (modération)','bad'):'')+(!mine?act('sig','🚩','Signaler le message','bad'):'')+'</div></div>';
    ov.dataset.id=id;document.body.appendChild(ov);requestAnimationFrame(()=>ov.classList.add('on'))}
  function close(now){const s=document.getElementById('cmSheet');document.querySelectorAll('#chatList .cm.press').forEach(x=>x.classList.remove('press'));if(!s)return;
    if(now){s.remove();return}s.classList.remove('on');setTimeout(()=>s.remove(),220)}
  const RAIS=[['harcelement','😡 Insultes ou harcèlement'],['spam','💸 Spam ou arnaque'],['sexuel','🔞 Contenu choquant'],['perso','📵 Infos personnelles'],['autre','📝 Autre']];
  async function doAction(k,id){const m=find(id);if(!m)return;const P=parse(m.texte);
    if(k==='rep'){close();if(!session){ui.authMode='login';openAuth();return}reply(id)}
    else if(k==='copy'){close();try{await navigator.clipboard.writeText(P.txt);toast('Texte copié')}catch(e){toast('Copie impossible')}}
    else if(k==='at'){close();const i=document.getElementById('chatIn');if(i){const v=i.value;i.value=(v&&!/\s$/.test(v)?v+' ':v)+'@'+m.pseudo+' ';ui.chatDraft=i.value;i.focus()}}
    else if(k==='prof'){close();openProfil(m.pseudo)}
    else if(k==='del'){close();if(!window.confirm('Supprimer ce message ?'))return;
      try{const r=await rpc('chat_supprimer',{p_token:session.token,p_id:+id});m.texte=(r&&r.texte)||'🚫 Message supprimé';delete chat.rx[id];renderChatList();toast('Message supprimé')}
      catch(e){toast(/chat_supprimer|function/.test(e.message||'')?'La suppression n\'est pas encore activée.':'Suppression impossible')}}
    else if(k==='sig'){close();if(!session){ui.authMode='login';openAuth();return}
      popup('<div class="pop-ic">🚩</div><h3>Signaler ce message</h3><p>Pourquoi ? L\'équipe PronoClub va le vérifier. '+esc(m.pseudo)+' ne saura pas que c\'est toi.</p><div class="rsn">'+RAIS.map(r=>'<button class="pbtn ghost" data-cmsig="'+id+'|'+r[0]+'">'+r[1]+'</button>').join('')+'</div><button class="pbtn ghost2" data-popclose="1" style="width:100%;margin-top:8px">Annuler</button>')}}
  async function report(id,r){try{const x=await rpc('chat_signaler',{p_token:session.token,p_id:+id,p_raison:r});closePop();toast(x&&x.deja?'Tu as déjà signalé ce message.':'Merci, le message a été signalé.')}
    catch(e){toast(e.code==='trop_signalements'?'Trop de signalements aujourd\'hui.':/chat_signaler|function/.test(e.message||'')?'Les signalements du salon ne sont pas encore activés.':'Signalement impossible, réessayez.')}}

  document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
    const a=t.closest('[data-cma],[data-cmr],[data-cmmore],[data-cmq],[data-cmrex],[data-cmeb],[data-cmins],[data-cmsig],#cmNew');if(!a)return;
    e.stopPropagation();e.preventDefault();const S=document.getElementById('cmSheet'),id=S&&S.dataset.id;
    if(a.id==='cmNew'){const L=document.getElementById('chatList');if(L)L.scrollTo({top:L.scrollHeight,behavior:'smooth'});CP.newN=0;pill();return}
    if(a.dataset.cmmore){sheet(a.dataset.cmmore);return}
    if(a.dataset.cmrex){CP.re=null;bar();return}
    if(a.dataset.cmeb){emojiTray();return}
    if(a.dataset.cmins){insertAt(a.dataset.cmins);return}
    if(a.dataset.cmsig){const v=a.dataset.cmsig.split('|');report(v[0],v[1]);return}
    if(a.dataset.cmq){const el=document.querySelector('#chatList [data-cmid="'+a.dataset.cmq+'"]');if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}else toast('Ce message est trop ancien pour être affiché.');return}
    if(a.dataset.cmr){if(!id)return;close();rxToggle(id,a.dataset.cmr);return}
    const k=a.dataset.cma;if(k==='x'){close();return}
    if(k==='more'){const mo=S&&S.querySelector('.cm-sh-more');if(mo)mo.hidden=!mo.hidden;return}
    if(id)doAction(k,id)},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('cmSheet'))close()});

  /* ---------- suppressions faites par les autres (ou la modération) ---------- */
  async function modifs(){if(ui.tab!=='chat'||ui.social!=='chat'||document.visibilityState!=='visible'||!chat.msgs.length||CP.modOff)return;
    try{const r=await rpc('chat_modifs',{p_ids:chat.msgs.slice(-100).map(m=>m.id)});let ch=false;
      (r||[]).forEach(x=>{const m=find(x.id);if(m&&m.texte!==x.texte){m.texte=x.texte;delete chat.rx[x.id];ch=true}});if(ch)renderChatList()}
    catch(e){if(/function|404|PGRST/i.test(e.message||''))CP.modOff=true}}
  setInterval(modifs,9000);
})();
