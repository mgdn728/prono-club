/* PronoClub — messagerie façon pro, pour le salon ET les messages privés :
   appui long (ou clic droit) sur un message → panneau du bas : réactions, Répondre, Copier, Mentionner, Profil, Photo, Supprimer, Signaler.
   Réponses citées, double-tap = ❤️, emojis dans la barre d'écriture, séparateurs de jours, pastille « nouveaux messages ».
   Chargé après app.js et mpx.js. */
(function(){
  const QUICK=['👍','👎','🔥','😂','😮','❤️'];
  const MORE=['😢','👏','😍','🤣','😡','🙏','💯','⚽','🏆','🥳','😭','🤔','👀','🎯','💪','🤝','😅','🙌','✅','❌','💸','🍀','😎','🤞','🫡','😱'];
  const TYPE_E=['😂','🔥','⚽','🏆','💪','😎','🤣','😍','🙏','👏','💯','😱','🤞','🍀','💸','😭','🤔','👀','🥳','❤️'];
  const RE=/^\[re:(\d+)\]\s*/;
  const parse=t=>{t=String(t||'');const m=RE.exec(t);return m?{re:+m[1],txt:t.slice(m[0].length)}:{re:null,txt:t}};
  const meP=()=>session&&session.pseudo.toLowerCase();
  const short=(t,n)=>{t=parse(t).txt;return t.length>n?t.slice(0,n-1)+'…':t};
  const dayLbl=t=>{const d=new Date(t),k=dkey(d),y=new Date();y.setDate(y.getDate()-1);
    if(k===today())return 'Aujourd\'hui';if(k===dkey(y))return 'Hier';
    const s=d.toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'});return s.charAt(0).toUpperCase()+s.slice(1)};
  const MPX={rx:{},off:false};

  /* les deux messageries, décrites de la même façon */
  const C={
    chat:{list:'chatList',item:'.cm',key:'cmid',form:'chatForm',input:'chatIn',max:300,re:null,
      find:id=>chat.msgs.find(m=>m.id==id),who:m=>m.pseudo,mine:m=>m.pseudo.toLowerCase()===meP(),
      rx:id=>chat.rx[id]||[],react:(id,e)=>rxToggle(id,e),render:()=>renderChatList(),fit:b=>{try{chatFit(b)}catch(_){}}},
    mp:{list:'mpList',item:'.mp-m',key:'mid',form:'mpForm',input:'mpIn',max:500,re:null,
      find:id=>mp.msgs.find(m=>m.id==id),who:m=>m.moi?session.pseudo:mp.p,mine:m=>!!m.moi,
      rx:id=>MPX.rx[id]||[],react:(id,e)=>mpReact(id,e),render:()=>mpRender(),fit:()=>{}}};
  const ctxOf=el=>el&&el.closest('#mpList')?'mp':'chat';

  function quote(X,re){const o=X.find(re),me=meP();
    return '<div class="cm-q" data-cmq="'+re+'">'+(o?'<b>'+(X.who(o).toLowerCase()===me?'Vous':esc(X.who(o)))+'</b><span>'+(o.photo?'📷 Photo':esc(short(o.texte,90)))+'</span>':'<span>↩️ Réponse à un message plus ancien</span>')+'</div>'}

  /* ---------- salon : liste des messages ---------- */
  window.chatListHtml=chatListHtml=function(){
    if(chat.state==='off')return '<div class="chat-empty">💬 Le chat n\'est pas encore activé.<br><small>Il faut ajouter la partie « chat » dans Supabase.</small></div>';
    if(chat.state==='loading'&&!chat.msgs.length)return skel('chat',6);
    if(!chat.msgs.length)return '<div class="chat-empty">👋 Aucun message pour l\'instant.<br>Lancez la discussion !</div>';
    const me=meP();let prev=null,pday=null;
    return chat.msgs.map(m=>{const day=dkey(new Date(m.cree_le));let sep='';if(day!==pday){sep='<div class="cm-day"><span>'+dayLbl(m.cree_le)+'</span></div>';pday=day;prev=null}
      const mine=m.pseudo.toLowerCase()===me,same=prev&&prev.pseudo===m.pseudo&&(new Date(m.cree_le)-new Date(prev.cree_le))<300000;prev=m;
      const P=parse(m.texte),del=/^🚫/.test(P.txt);
      return sep+'<div class="cm'+(mine?' me':'')+(same?' same':'')+(del?' del':'')+'" data-cmid="'+m.id+'">'+
        (!mine&&!same?'<span class="cm-pf" data-prof="'+esc(m.pseudo)+'" role="button" title="Voir le profil">'+pav(m.pseudo,m.deco)+'</span>':'<span class="av-sp"></span>')+
        '<div class="cb">'+(!same?'<div class="cn">'+(mine?'Vous':'<span class="cm-pf" data-prof="'+esc(m.pseudo)+'" role="button" title="Voir le profil">'+pname(m.pseudo,m.deco)+'</span>')+' <small>'+hhmm(m.cree_le)+'</small></div>':'')+
        '<div class="ct">'+(P.re&&!del?quote(C.chat,P.re):'')+(del?'<i class="cm-delt">'+esc(P.txt)+'</i>':mention(P.txt))+'</div>'+(del?'':'<button class="cm-more" data-cmmore="'+m.id+'" aria-label="Options du message">⋯</button>')+'<div class="rx">'+rxHtml(m.id)+'</div></div></div>'}).join('')+
      (chat.state==='err'?'<div class="chat-empty small">Connexion perdue, nouvelle tentative…</div>':'')};

  /* nouveaux messages pendant qu'on lit plus haut → pastille « ↓ » */
  const NEW={n:0,count:0};
  const _rcl=renderChatList;window.renderChatList=renderChatList=function(){
    const el=document.getElementById('chatList');const wasReady=el&&el.dataset.ready,atB=el?el.scrollHeight-el.scrollTop-el.clientHeight<80:true;
    const n=chat.msgs.length,added=wasReady?Math.max(0,n-NEW.count):0;NEW.count=n;
    _rcl();if(!el)return;if(added&&!atB)NEW.n+=added;if(atB)NEW.n=0;pill();bar('chat');emojiBtn('chat')};
  function pill(){const L=document.getElementById('chatList');if(!L)return;let p=document.getElementById('cmNew');
    if(!NEW.n){if(p)p.remove();return}
    if(!p){p=document.createElement('button');p.id='cmNew';p.className='cm-new';L.parentNode.insertBefore(p,L.nextSibling)}
    p.textContent='↓ '+NEW.n+' nouveau'+(NEW.n>1?'x':'')+' message'+(NEW.n>1?'s':'')}
  document.addEventListener('scroll',e=>{if(e.target&&e.target.id==='chatList'){const L=e.target;if(L.scrollHeight-L.scrollTop-L.clientHeight<60&&NEW.n){NEW.n=0;pill()}}},true);

  /* ---------- messages privés : texte, photo, réactions (sans bouton « Signaler » visible) ---------- */
  const _mpText=window.mpText,_mpPhoto=window.mpPhoto;
  const mpRxHtml=id=>(MPX.rx[id]||[]).map(r=>'<button class="rx-c'+(r.moi?' moi':'')+'" data-mprx="'+id+'|'+r.e+'">'+r.e+(r.n>1?'<b>'+r.n+'</b>':'')+'</button>').join('');
  window.mpText=function(m){const P=parse(m.texte),del=/^🚫/.test(P.txt);
    let h=_mpText?_mpText(Object.assign({},m,{texte:P.txt})):'<div class="ct">'+esc(P.txt)+'</div>';
    h=h.replace(/<button class="mp-rep2"[^>]*>[\s\S]*?<\/button>/,'');
    if(del)h='<div class="ct"><i class="cm-delt">'+esc(P.txt)+'</i></div>';
    else if(P.re)h=h.replace('<div class="ct">','<div class="ct">'+quote(C.mp,P.re));
    return h+'<div class="rx">'+mpRxHtml(m.id)+'</div>'};
  window.mpPhoto=function(m){let h=_mpPhoto?_mpPhoto(m):'';h=h.replace(/<button class="mp-rep"[^>]*>[\s\S]*?<\/button>/,'');return h+'<div class="rx">'+mpRxHtml(m.id)+'</div>'};
  const _mpRender=mpRender;window.mpRender=mpRender=function(s){_mpRender(s);bar('mp');emojiBtn('mp')};
  async function mpExtras(){if(!mp.open||!session||MPX.off||document.visibilityState!=='visible'||!mp.msgs.length)return;
    const ids=mp.msgs.slice(-80).map(m=>m.id);
    try{const r=await rpc('mp_extras',{p_token:session.token,p_pseudo:mp.p,p_ids:ids});if(!mp.open)return;mpApply(r,ids)}
    catch(e){if(/function|404|PGRST/i.test(e.message||''))MPX.off=true}}
  function mpApply(r,ids){if(!r)return;let full=false;ids.forEach(id=>{MPX.rx[id]=[]});(r.rx||[]).forEach(x=>{(MPX.rx[x.m]=MPX.rx[x.m]||[]).push({e:x.e,n:x.n,moi:!!x.moi})});
    (r.del||[]).forEach(x=>{const m=mp.msgs.find(y=>y.id==x.id);if(m&&m.texte!==x.texte){m.texte=x.texte;m.photo=false;full=true}});
    if(full){mpRender();return}ids.forEach(id=>{const el=document.querySelector('#mpList [data-mid="'+id+'"] .rx');if(el)el.innerHTML=mpRxHtml(id)})}
  async function mpReact(id,e){if(!session)return;if(MPX.off){toast('Les réactions ne sont pas encore activées.');return}
    const L=MPX.rx[id]=MPX.rx[id]||[],had=L.find(x=>x.moi);if(had){had.n--;had.moi=false}if(!had||had.e!==e){const x=L.find(y=>y.e===e);if(x){x.n++;x.moi=true}else L.push({e,n:1,moi:true})}
    MPX.rx[id]=L.filter(x=>x.n>0);const el=document.querySelector('#mpList [data-mid="'+id+'"] .rx');if(el)el.innerHTML=mpRxHtml(id);try{bjSnd&&bjSnd('tick')}catch(_){}
    try{const r=await rpc('mp_reagir',{p_token:session.token,p_id:+id,p_emoji:e});mpApply(r,[+id]);try{window.rtPing&&rtPing('pc-mp-'+String(mp.p).toLowerCase(),{from:session.pseudo})}catch(_){}}
    catch(err){if(/function|404|PGRST/i.test(err.message||'')){MPX.off=true;toast('Les réactions ne sont pas encore activées.')}else toast('Impossible de réagir pour le moment.');mpExtras()}}
  setInterval(mpExtras,5000);

  /* ---------- répondre : barre au-dessus du champ ---------- */
  function bar(k){const X=C[k],f=document.getElementById(X.form);if(!f)return;let b=f.querySelector('.cm-rebar');const o=X.re&&X.find(X.re);
    const i=document.getElementById(X.input);
    if(!o){X.re=null;if(b){b.remove();X.fit()}if(i)i.maxLength=X.max;return}
    if(!b){b=document.createElement('div');b.className='cm-rebar';f.insertBefore(b,f.firstChild);setTimeout(()=>X.fit(true),0)}
    b.innerHTML='<i>↩️</i><div><b>Répondre à '+(X.who(o).toLowerCase()===meP()?'vous-même':esc(X.who(o)))+'</b><span>'+(o.photo?'📷 Photo':esc(short(o.texte,70)))+'</span></div><button type="button" data-cmrex="'+k+'" aria-label="Annuler la réponse">✕</button>';
    if(i)i.maxLength=X.max-('[re:'+o.id+'] ').length}
  function reply(k,id){const X=C[k];X.re=+id;bar(k);const i=document.getElementById(X.input);if(i){i.focus();X.fit(true)}}
  /* le code de citation est ajouté juste avant l'envoi */
  document.addEventListener('submit',e=>{const k=e.target.id==='chatForm'?'chat':e.target.id==='mpForm'?'mp':null;if(!k)return;const X=C[k];if(!X.re)return;
    const i=document.getElementById(X.input);if(!i||!i.value.trim())return;const pre='[re:'+X.re+'] ',sent=X.re,S=k==='chat'?chat:mp;i.value=pre+i.value.trim();
    setTimeout(function chk(){if(S.sending){setTimeout(chk,150);return}if(i.value.startsWith(pre)){i.value=i.value.slice(pre.length);X.re=sent}else X.re=null;bar(k)},60)},true);

  /* ---------- emojis dans la barre d'écriture ---------- */
  function emojiBtn(k){const f=document.getElementById(C[k].form);if(!f||f.querySelector('.cm-eb'))return;
    const b=document.createElement('button');b.type='button';b.className='cm-eb';b.dataset.cmeb=k;b.setAttribute('aria-label','Emojis');b.textContent='😊';
    const i=document.getElementById(C[k].input);f.insertBefore(b,i||f.firstChild)}
  function emojiTray(k){const f=document.getElementById(C[k].form);if(!f)return;let t=f.querySelector('.cm-tray');if(t){t.remove();C[k].fit();return}
    t=document.createElement('div');t.className='cm-tray';t.innerHTML=TYPE_E.map(e=>'<button type="button" data-cmins="'+k+'|'+e+'">'+e+'</button>').join('');f.insertBefore(t,f.firstChild);C[k].fit(true)}
  function insertAt(k,txt){const i=document.getElementById(C[k].input);if(!i)return;const s=i.selectionStart==null?i.value.length:i.selectionStart,e2=i.selectionEnd==null?s:i.selectionEnd;
    if((i.value.length-(e2-s)+txt.length)>i.maxLength)return;i.value=i.value.slice(0,s)+txt+i.value.slice(e2);const p=s+txt.length;try{i.setSelectionRange(p,p)}catch(_){}if(k==='chat')ui.chatDraft=i.value;i.focus()}

  /* ---------- appui long / clic droit → panneau du bas ---------- */
  rxOpen=function(){};window.rxOpen=rxOpen;               // salon : plus d'ouverture au simple clic
  const SEL='#chatList .cm:not(.del) .cb, #mpList .mp-m .cb';
  let lp=null,lastTap={id:0,t:0};
  const itemOf=cb=>{const k=ctxOf(cb),X=C[k],it=cb.closest(X.item);return it?{k,id:it.dataset[X.key],it}:null};
  const isDel=(k,id)=>/^🚫/.test(parse((C[k].find(id)||{}).texte).txt);
  document.addEventListener('pointerdown',e=>{const cb=e.target.closest&&e.target.closest(SEL);if(!cb||e.button>0)return;
    if(e.target.closest('[data-prof],a,button,.cm-q'))return;const o=itemOf(cb);if(!o||!o.id||isDel(o.k,o.id))return;
    lp={k:o.k,id:o.id,x:e.clientX,y:e.clientY,el:o.it,t:setTimeout(()=>{if(!lp)return;lp.fired=1;o.it.classList.add('press');try{navigator.vibrate&&navigator.vibrate(18)}catch(_){}sheet(lp.k,lp.id)},430)};
    o.it.classList.add('hold')},{passive:true});
  const cancel=()=>{if(lp){clearTimeout(lp.t);lp.el.classList.remove('hold');lp=null}};
  document.addEventListener('pointermove',e=>{if(lp&&Math.hypot(e.clientX-lp.x,e.clientY-lp.y)>9)cancel()},{passive:true});
  document.addEventListener('pointerup',e=>{if(!lp)return;const fired=lp.fired,id=lp.id,k=lp.k;cancel();
    if(fired||(e.target.closest&&e.target.closest('.mp-ph img')))return;const now=Date.now();if(lastTap.id===k+id&&now-lastTap.t<320){lastTap={id:0,t:0};heart(k,id)}else lastTap={id:k+id,t:now}});
  document.addEventListener('pointercancel',cancel);
  /* un appui long sur une photo ne doit pas l'ouvrir en grand */
  document.addEventListener('click',e=>{if(document.getElementById('cmSheet')&&e.target.closest&&e.target.closest('[data-mpzoom]')){e.stopPropagation();e.preventDefault()}},true);
  document.addEventListener('contextmenu',e=>{const cb=e.target.closest&&e.target.closest(SEL);if(!cb)return;e.preventDefault();const o=itemOf(cb);if(o&&!isDel(o.k,o.id)&&(!lp||!lp.fired))sheet(o.k,o.id)});
  function heart(k,id){if(!session||isDel(k,id))return;const X=C[k],mine=X.rx(id).find(x=>x.moi);if(mine&&mine.e==='❤️')return;
    const cb=document.querySelector('#'+X.list+' [data-'+X.key+'="'+id+'"] .cb');if(cb){const h=document.createElement('i');h.className='cm-heart';h.textContent='❤️';cb.appendChild(h);setTimeout(()=>h.remove(),900)}
    X.react(id,'❤️')}

  function sheet(k,id){close(true);const X=C[k],m=X.find(id);if(!m)return;const mine=X.mine(m),who=X.who(m),adm=k==='chat'&&typeof isAdmin==='function'&&isAdmin();
    const my=X.rx(id).find(x=>x.moi),txt=parse(m.texte).txt,call=/^(📞|🎥) Appel/.test(txt);
    const act=(a,ic,l,cls)=>'<button class="cm-a'+(cls?' '+cls:'')+'" data-cma="'+a+'"><i>'+ic+'</i><span>'+l+'</span></button>';
    const ov=document.createElement('div');ov.id='cmSheet';ov.className='cm-sh';ov.dataset.k=k;ov.dataset.id=id;
    ov.innerHTML='<div class="cm-sh-bg" data-cma="x"></div><div class="cm-sh-p" role="dialog" aria-label="Options du message"><div class="cm-sh-h"></div>'+
      '<div class="cm-sh-m"><b>'+(mine?'Vous':esc(who))+' · '+hhmm(m.cree_le)+'</b><span>'+(m.photo?'📷 Photo':esc(short(m.texte,140)))+'</span></div>'+
      '<div class="cm-sh-rx">'+QUICK.map(e=>'<button class="'+(my&&my.e===e?'on':'')+'" data-cmr="'+e+'">'+e+'</button>').join('')+'<button class="pl" data-cma="more" aria-label="Plus d\'emojis">＋</button></div>'+
      '<div class="cm-sh-more" hidden>'+MORE.map(e=>'<button class="'+(my&&my.e===e?'on':'')+'" data-cmr="'+e+'">'+e+'</button>').join('')+'</div>'+
      '<div class="cm-sh-l">'+act('rep','↩️','Répondre')+(m.photo?act('zoom','🔍','Voir la photo en grand'):(!call?act('copy','📋','Copier le texte'):''))+
      (k==='chat'&&!mine?act('at','@','Mentionner '+esc(who))+act('prof','👤','Voir le profil de '+esc(who)):'')+
      (mine||adm?act('del','🗑️',mine?(m.photo?'Supprimer ma photo':'Supprimer mon message'):'Supprimer (modération)','bad'):'')+(!mine?act('sig','🚩',m.photo?'Signaler la photo':'Signaler le message','bad'):'')+'</div></div>';
    document.body.appendChild(ov);requestAnimationFrame(()=>ov.classList.add('on'))}
  function close(now){const s=document.getElementById('cmSheet');document.querySelectorAll('.cm.press,.mp-m.press').forEach(x=>x.classList.remove('press'));if(!s)return;
    if(now){s.remove();return}s.classList.remove('on');setTimeout(()=>s.remove(),220)}
  const RAIS=[['harcelement','😡 Insultes ou harcèlement'],['spam','💸 Spam ou arnaque'],['sexuel','🔞 Contenu choquant'],['perso','📵 Infos personnelles'],['autre','📝 Autre']];
  const fire=(attr,v)=>{const b=document.createElement('button');b.style.display='none';b.dataset[attr]=v;document.body.appendChild(b);b.click();b.remove()};
  async function doAction(k,a,id){const X=C[k],m=X.find(id);if(!m)return;const txt=parse(m.texte).txt;close();
    if(a==='rep'){if(!session){ui.authMode='login';openAuth();return}reply(k,id)}
    else if(a==='copy'){try{await navigator.clipboard.writeText(txt);toast('Texte copié')}catch(e){toast('Copie impossible')}}
    else if(a==='zoom'){setTimeout(()=>fire('mpzoom',id),240)}
    else if(a==='at'){const i=document.getElementById('chatIn');if(i){const v=i.value;i.value=(v&&!/\s$/.test(v)?v+' ':v)+'@'+m.pseudo+' ';ui.chatDraft=i.value;i.focus()}}
    else if(a==='prof'){openProfil(m.pseudo)}
    else if(a==='del'){if(!window.confirm(m.photo?'Supprimer cette photo ?':'Supprimer ce message ?'))return;
      try{const r=await rpc(k==='chat'?'chat_supprimer':'mp_supprimer',{p_token:session.token,p_id:+id});m.texte=(r&&r.texte)||'🚫 Message supprimé';
        if(k==='chat')delete chat.rx[id];else{m.photo=false;delete MPX.rx[id]}X.render();toast('Message supprimé')}
      catch(e){toast(/supprimer|function/.test(e.message||'')?'La suppression n\'est pas encore activée.':'Suppression impossible')}}
    else if(a==='sig'){if(!session){ui.authMode='login';openAuth();return}
      if(k==='mp'){setTimeout(()=>fire(m.photo?'mprep':'mprep2',id),240);return}
      popup('<div class="pop-ic">🚩</div><h3>Signaler ce message</h3><p>Pourquoi ? L\'équipe PronoClub va le vérifier. '+esc(m.pseudo)+' ne saura pas que c\'est toi.</p><div class="rsn">'+RAIS.map(r=>'<button class="pbtn ghost" data-cmsig="'+id+'|'+r[0]+'">'+r[1]+'</button>').join('')+'</div><button class="pbtn ghost2" data-popclose="1" style="width:100%;margin-top:8px">Annuler</button>')}}
  async function report(id,r){try{const x=await rpc('chat_signaler',{p_token:session.token,p_id:+id,p_raison:r});closePop();toast(x&&x.deja?'Tu as déjà signalé ce message.':'Merci, le message a été signalé.')}
    catch(e){toast(e.code==='trop_signalements'?'Trop de signalements aujourd\'hui.':/chat_signaler|function/.test(e.message||'')?'Les signalements du salon ne sont pas encore activés.':'Signalement impossible, réessayez.')}}

  document.addEventListener('click',e=>{const t=e.target;if(!t.closest)return;
    const a=t.closest('[data-cma],[data-cmr],[data-cmmore],[data-cmq],[data-cmrex],[data-cmeb],[data-cmins],[data-cmsig],[data-mprx],#cmNew');if(!a)return;
    e.stopPropagation();e.preventDefault();const S=document.getElementById('cmSheet'),k=S&&S.dataset.k,id=S&&S.dataset.id;
    if(a.id==='cmNew'){const L=document.getElementById('chatList');if(L)L.scrollTo({top:L.scrollHeight,behavior:'smooth'});NEW.n=0;pill();return}
    if(a.dataset.cmmore){sheet('chat',a.dataset.cmmore);return}
    if(a.dataset.mprx){const v=a.dataset.mprx.split('|');mpReact(v[0],v[1]);return}
    if(a.dataset.cmrex){const X=C[a.dataset.cmrex];X.re=null;bar(a.dataset.cmrex);return}
    if(a.dataset.cmeb){emojiTray(a.dataset.cmeb);return}
    if(a.dataset.cmins){const v=a.dataset.cmins.split('|');insertAt(v[0],v[1]);return}
    if(a.dataset.cmsig){const v=a.dataset.cmsig.split('|');report(v[0],v[1]);return}
    if(a.dataset.cmq){const ctx=ctxOf(a),X=C[ctx],el=document.querySelector('#'+X.list+' [data-'+X.key+'="'+a.dataset.cmq+'"]');
      if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')}else toast('Ce message est trop ancien pour être affiché.');return}
    if(a.dataset.cmr){if(!id)return;close();C[k].react(id,a.dataset.cmr);return}
    const act=a.dataset.cma;if(act==='x'){close();return}
    if(act==='more'){const mo=S&&S.querySelector('.cm-sh-more');if(mo)mo.hidden=!mo.hidden;return}
    if(id)doAction(k,act,id)},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('cmSheet')){e.stopPropagation();close()}},true);

  /* ---------- salon : suppressions faites par les autres (ou la modération) ---------- */
  async function modifs(){if(ui.tab!=='chat'||ui.social!=='chat'||document.visibilityState!=='visible'||!chat.msgs.length||MPX.modOff)return;
    try{const r=await rpc('chat_modifs',{p_ids:chat.msgs.slice(-100).map(m=>m.id)});let ch=false;
      (r||[]).forEach(x=>{const m=C.chat.find(x.id);if(m&&m.texte!==x.texte){m.texte=x.texte;delete chat.rx[x.id];ch=true}});if(ch)renderChatList()}
    catch(e){if(/function|404|PGRST/i.test(e.message||''))MPX.modOff=true}}
  setInterval(modifs,9000);
})();
