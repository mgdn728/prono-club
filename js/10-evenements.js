/* PronoClub — Événements (clics, formulaires), écran de chargement, boucle principale. Fichier 10/10 de l'appli (ancien app.js, découpé le 24/12/2026 : même ordre, scripts classiques qui partagent leurs variables). */
/* ---------- Événements ---------- */
document.addEventListener('click',e=>{
  if(e.target.closest('[data-ovback]')){ovBack();return}
  const ab=e.target.closest('[data-amiadd],[data-amidel],[data-amiok],[data-amino]');
  if(ab){const d=ab.dataset,k=d.amiadd!=null?'add':d.amidel!=null?'del':d.amiok!=null?'ok':'no',v=d.amiadd||d.amidel||d.amiok||d.amino;amiAction(k,v&&v!=='1'?v:ui.profP,ab);return}
  const mo=e.target.closest('[data-mpopen]');if(mo){openMp(mo.dataset.mpopen);return}
  const pkb=e.target.closest('[data-pkinv],[data-pk],[data-pkr],[data-pkquit],[data-pkclose],[data-pkrev],#pkSend,#pkCancel,#pkYes,#pkNo');
  if(pkb){const d=pkb.dataset;
    if(d.pkinv){pkInviteOpen(d.pkinv)}else if(pkb.id==='pkSend'){pkSendInvite(pkb)}else if(pkb.id==='pkCancel'){pkCancel()}
    else if(pkb.id==='pkYes'){pkAnswer(pkb,true)}else if(pkb.id==='pkNo'){pkAnswer(pkb,false)}
    else if(d.pk){pkAct(d.pk)}else if(d.pkr){pk.raise=d.pkr==='x'?null:+d.pkr;pkRender()}
    else if(d.pkquit){pkQuit()}else if(d.pkclose){pkClose()}else if(d.pkrev){const w=d.pkrev;pkClose();pkInviteOpen(w)}
    return}
  const pg=e.target.closest('[data-pfgo]');if(pg){pfGo(pg.dataset.pfgo);return}
  if(e.target.closest('[data-pfprog]')){ovBack();setTimeout(()=>{ui.tab='prog';renderHeader();renderView();toTop()},80);return}
  const gf=e.target.closest('[data-gift]');if(gf){openGift(gf.dataset.gift);return}
  const gq=e.target.closest('[data-giftq]');if(gq){const i=$('#giftN');if(i){i.value=gq.dataset.giftq;document.querySelectorAll('[data-giftq]').forEach(x=>x.classList.toggle('on',x===gq))}return}
  if(e.target.closest('#giftSend')){sendGift(e.target.closest('#giftSend'));return}
  if(e.target.closest('#admGo')){admGo(e.target.closest('#admGo'));return}
  if(e.target.closest('#bugGo')){bugGo(e.target.closest('#bugGo'));return}
  if(e.target.closest('#delGo')){delGo(e.target.closest('#delGo'));return}
  if(e.target.closest('#grGo')){grGo(e.target.closest('#grGo'));return}
  const bd=e.target.closest('[data-bugdel]');if(bd){bugDel(bd.dataset.bugdel,bd);return}
  const aa=e.target.closest('[data-admadd]');if(aa){admAdd(aa.dataset.admadd);return}
  const at=e.target.closest('[data-admt]');if(at){ui.admT=at.dataset.admt;document.querySelectorAll('[data-admt]').forEach(x=>x.classList.toggle('on',x===at));const n=$('#giftN');if(n)n.placeholder='Nombre de '+(ui.admT==='d'?'diamants':'pièces');return}
  const pp=e.target.closest('.mp-who[data-prof]');if(pp){const same=profOpen&&ui.profP&&ui.profP.toLowerCase()===pp.dataset.prof.toLowerCase(),who=pp.dataset.prof;ovBack();if(!same)setTimeout(()=>openProfil(who),80);return}
  const pr=e.target.closest('[data-prof]');if(pr){openProfil(pr.dataset.prof);return}
  const t=e.target.closest('button,label');if(!t)return;
  const d=t.dataset;
  if(d.popclose!==undefined&&!d.tab){closePop();return}
  if(d.tab){if(session)closeAuth();closePop();ui.hub=0;ui.tab=d.tab;if(d.social)ui.social=d.social;if(d.bmode)ui.boardMode=d.bmode;if(d.ligue)openLigue(d.ligue);
    if(d.tab==='classement'){ui.tab='chat';ui.social='board'}
    if(ui.tab==='chat'){if(ui.social==='board')loadBoard();if(ui.social==='ligues'&&ui.ligues==null)loadLigues();chatSoon()}
    renderHeader();renderView();toTop();return}
  if(d.bj){bjAction(d.bj);return}
  if(d.bjsnd){lsSet('pc_bjsnd',bjSndOn()?'0':'1');bjSnd('chip');gRefresh();return}
  if(d.game){if(gBusy)return;if(d.game==='po'){ui.tab='chat';ui.social='amis';renderHeader();renderView();toTop();toast('Ouvrez le profil d\'un joueur et touchez « Défier au poker »');return}gmOpen(d.game);return}
  if(d.gmclose){ovBack();return}
  if(d.gmhelp){const G=GAMES.find(x=>x.id===d.gmhelp);popup('<div class="pop-ic big">'+G.ic+'</div><h3>'+G.n+' : les règles</h3><p>'+GM_HELP[d.gmhelp]+'</p><p style="font-size:12px;color:var(--muted)">Mise de '+BJ_MIN+' à '+nf(BJ_MAX)+' pièces. Jeu gratuit, sans argent réel.</p><div class="pop-btns"><button class="pbtn" data-popclose="1">Compris</button></div>');return}
  if(d.rlnum){if(!gBusy)rlNumPop();return}
  if(d.rl){if(gBusy)return;ui.rlSel=d.rl;bjSnd('chip');if(d.rl[0]==='n'&&$('#popModal').classList.contains('open'))closePop();gRefresh();return}
  if(d.gtk){if(gBusy||bjBusy)return;ui.gTk=!ui.gTk;bjSnd('chip');if(ui.gmOpen)gRefresh();else renderView();return}
  if(d.gplay){const g=d.gplay;if(g==='rl')rlSpin();else if(g==='sl')slSpin();else if(g==='pl')plDrop();else if(g==='cr')crStart();else if(g==='tb')tbStart();else if(g==='mn')mnStart();else if(g==='gt')gtStart();else if(MG_PLAY[g])MG_PLAY[g]();return}
  if(d.dex){if(gBusy)return;MG.deX=+d.dex;MG.deL=null;bjSnd('chip');gRefresh();return}
  if(d.hl){hlGuess(d.hl==='1');return}
  if(d.pf){pfPick(+d.pf);return}
  if(d.chs){if(gBusy)return;MG.chSel=+d.chs;bjSnd('chip');gRefresh();return}
  if(d.twc){twPick(+d.twc);return}
  if(d.knp){knPick(+d.knp);return}
  if(d.knx){knX(d.knx);return}
  if(d.mgtap){tmTap();return}
  if(d.bnc){bnPick(+d.bnc);return}
  if(d.bcs){if(gBusy)return;MG.bcSel=d.bcs;bjSnd('chip');gRefresh();return}
  if(d.mgcash){mgCash(false);return}
  if(d.tbz){tbShoot(+d.tbz);return}
  if(d.mnc){mnPick(+d.mnc);return}
  if(d.mnn){if(MG.run)return;MG.mines=+d.mnn;bjSnd('chip');gRefresh();return}
  if(d.gtall){gtAll();return}
  if(d.bjchip){const b=bjS();if(gBusy||(gGame()==='bj'&&b.cur&&b.cur.st!=='done'))return;b.bet=+d.bjchip;b.bet=bjBet();bjSnd('chip');gRefresh();return}
  if(d.bjview){ui.bjView=d.bjview;if(d.bjview==='board'){ui.bjBoard=null;loadBjBoard()}renderView();return}
  if(d.bjset){const b=bjS();if(gBusy||(gGame()==='bj'&&b.cur&&b.cur.st!=='done'))return;b.bet=d.bjset==='less'?Math.max(BJ_MIN,b.bet-500):d.bjset==='more'?Math.min(BJ_MAX,b.bet+500):d.bjset==='half'?Math.max(BJ_MIN,Math.round(b.bet/2/50)*50):d.bjset==='dbl'?Math.min(BJ_MAX,b.bet*2):+d.bjset;b.bet=bjBet();bjSnd('chip');gRefresh();return}
  if(d.copy){copyText(d.copy);return}
  if(d.sharetxt!==undefined){shareLink(d.sharetxt,d.shareurl);return}
  if(d.sharebet){shareBet(d.sharebet);return}
  if(d.sharego){shareGo();return}
  if(d.fxprev){winFx(d.fxprev);return}
  if(d.chest){openChest();return}
  if(d.cal){openCal();return}
  if(d.calgo){calGo();return}
  if(d.wheel){openWheel();return}
  if(d.wheelgo){wheelGo();return}
  if(d.wheelshare){closeChest();shareInvite();return}
  if(d.mission){missClaim(d.mission);return}
  if(d.dmission){dmClaim(d.dmission);return}
  if(d.boostbet){addBoost();return}
  if(d.duel){duelOpen(d.duel);return}
  if(d.duelami){duelSt.ami=d.duelami;document.querySelectorAll('[data-duelami]').forEach(x=>x.classList.toggle('on',x===t));return}
  if(d.duelchoix){duelSt.choix=d.duelchoix;document.querySelectorAll('[data-duelchoix]').forEach(x=>x.classList.toggle('on',x===t));return}
  if(t.id==='duelSend'){duelSend(t);return}
  if(d.duelok){duelAnswer(+d.duelok,true,+d.mise,t);return}
  if(d.duelno){duelAnswer(+d.duelno,false,0,t);return}
  if(d.duelcancel){(async()=>{try{await rpc('duel_annuler',{p_token:session.token,p_id:+d.duelcancel});toast('Duel annulé : mise rendue');claimMore()}catch(e){}})();return}
  if(d.react){const[i,em]=d.react.split('|');reactTo(+i,em,t);return}
  if(d.chestgo){chestGo();return}
  if(d.chestclose){closeChest();return}
  if(d.invite){openInvite();return}
  if(d.notifs){openNotifs();return}
  if(t.id==='notifOnBtn'){notifActiver();return}
  if(t.id==='notifOff'){notifDesactiver();return}
  if(t.id==='notifAskBtn'){const def={};NPREFS.forEach(x=>def[x[0]]=true);ui.notif={prefs:def};notifActiver();return}
  if(t.id==='notifTest'){t.disabled=true;rpc('notif_test',{p_token:session.token}).then(r=>{
    if(r&&r.ok)toast('📨 Test envoyé par le serveur : il arrive en moins d\'une minute. Tu peux fermer l\'appli pour vérifier.',6000);
    else if(r&&r.raison==='trop_vite')toast('Attends 30 secondes avant un nouveau test');
    else if(r&&r.raison==='pas_abonne'){toast('Ce téléphone n\'est plus abonné : réactive les notifications');ui.notif.on=false;renderNotifPop()}
    else toast('Test impossible pour le moment')
  }).catch(e=>{if(isMissingFn(e))swReg().then(r=>r.showNotification('⚽ PronoClub',{body:'Test réussi : les notifications marchent sur ce téléphone !',icon:'icons/icon-192.png',badge:'icons/favicon.png'})).catch(()=>toast('Test impossible'));else toast('Test impossible pour le moment')}).finally(()=>{t.disabled=false});return}
  if(d.streak){const n=session&&state.streak?state.streak.n:0;
    if(!session){ui.authMode='signup';openAuth('Créez un compte pour lancer votre série de connexion.');return}
    popup('<div class="pop-ic big">🔥</div><h3>Série de '+n+' jour'+(n>1?'s':'')+'</h3><p>Connectez-vous chaque jour pour gagner des pièces bonus : +100 le 1er jour, +200 le 2e… jusqu\'à <b>+700 par jour</b>. Un jour raté, et la série repart à zéro !</p>'+streakDots(n)+'<div class="pop-btns"><button class="pbtn" data-popclose="1">C\'est parti</button></div>');return}
  if(d.bmode){ui.boardMode=d.bmode;if(ui.social==='ligues'&&ui.ligue)renderView();else{if(ui.boards[d.bmode]==null)loadBoard();renderView()}return}
  if(d.ligueShare){shareLigue(d.ligueShare,d.nom||'Ma ligue');return}
  if(d.ligueLeave){if(!confirmLeave(d.ligueLeave))return;rpc('ligue_quitter',{p_token:session.token,p_code:d.ligueLeave}).then(()=>{toast('Vous avez quitté la ligue');ui.ligue=null;loadLigues()}).catch(()=>toast('Impossible pour le moment'));return}
  if(d.ligue!==undefined){openLigue(d.ligue);renderView();toTop();return}
  if(d.auth){closePop();ui.authMode=d.auth;openAuth();return}
  if(t.id==='userBtn'){if(session){openProfil(session.pseudo);return}ui.authMode='login';openAuth();return}
  if(t.id==='doLogout'){notifUnlinkOnLogout(session&&session.token);ui.authMode='login';logout();return}
  if(t.id==='closeAuth'){closeAuth();return}
  if(t.id==='installHide'){lsSet('pc_inst_hide','1');renderView();return}
  if(t.id==='installBtn'){
    if(deferredPrompt){deferredPrompt.prompt();deferredPrompt.userChoice.finally(()=>{deferredPrompt=null;renderView()})}
    else iosHelp();
    return}
  if(!session&&(d.buy||d.defi||t.id==='place')){ui.authMode='signup';$('#aside').classList.remove('open');openAuth(t.id==='place'?'Créez votre compte gratuit pour valider ce pari : votre coupon est gardé.':'Créez un compte gratuit (ou connectez-vous) pour jouer.');return}
  if(session&&!synced&&(d.sel||d.buy||d.equip||d.defi||t.id==='place')){toast('⏳ Chargement de votre compte…');refreshFromServer();return}
  if(d.defi){const[id,mk,opt]=d.defi.split('|'),m=findMatch(id);if(!m||status(m)!=='avenir'||defiToday())return;
    state.defis=(state.defis||[]).concat([{day:today(),matchId:id,mk,opt,status:'pending'}]).slice(-20);save();renderView();toast('🎯 Réponse enregistrée ! Résultat après le match.');return}
  if(d.sel){const[id,mk,opt]=d.sel.split('|');toggleSel(id,mk,opt);return}
  if(d.recup){recupTout();return}
  if(d.hub!==undefined){ui.hub=d.hub==='0'?0:d.hub;renderView();toTop();return}
  if(d.hs){const h=t.closest('.hsw').querySelector('.hs');h.scrollBy({left:+d.hs*Math.max(282,h.clientWidth-60),behavior:'smooth'});return}
  if(d.deep!==undefined){if(window.aiOk&&aiOk())aiAnalyse(d.deep);else if(window.premOffres)premOffres();return}
  if(d.ai!==undefined){if(window.aiOpen)aiOpen(d.ai);return}
  if(d.open){ui.open=ui.open===d.open?null:d.open;renderView();return}
  if(d.go){ui.tab='matchs';ui.sport=d.go;ui.comp='all';renderHeader();renderView();toTop();return}
  if(d.social){ui.social=d.social;if(d.social==='board')loadBoard();if(d.social==='ligues'){ui.ligue=null;loadLigues()}if(d.social==='amis')loadAmis();renderView();if(d.social==='chat')chatSoon();return}
  if(d.sport){ui.sport=d.sport;ui.open=null;ui.comp='all';renderView();return}
  if(d.comp){ui.comp=d.comp;renderView();return}
  if(d.bf){ui.betFilter=d.bf;renderView();return}
  if(d.bsper){ui.bsPer=d.bsper;renderView();return}
  if(d.cash){openCash(d.cash);return}
  if(d.cashgo){doCash(d.cashgo);return}
  if(d.fav){toggleFav(d.fav);return}
  if(d.grille){openGrille(d.grille);return}
  if(d.grset){const[i,k]=d.grset.split(':');ui.gr=ui.gr||[];ui.gr[+i]=ui.gr[+i]===k?'':k;grSheetRefresh();return}
  if(d.rm){ui.slip=ui.slip.filter(s=>selKey(s)!==d.rm);if(ui.slip.length<2&&ui.mode==='combi')ui.mode='simple';renderSlip();renderView();return}
  if(d.mode){ui.mode=d.mode;renderSlip();return}
  if(d.lsp){ui.lsp=d.lsp;renderView();return}
  if(d.pay){ui.pay=d.pay==='c'?'c':'d';lsSet('pc_pay',ui.pay);renderSlip();return}
  if(d.qs){const v=d.v==='max'?state.coins:+d.v;if(d.qs==='__combi')ui.combi=v;else ui.stakes[d.qs]=v;renderSlip();return}
  if(t.id==='place'){placeBets();return}
  if(t.id==='closeSlip'){$('#aside').classList.remove('open');return}
  if(t.id==='fab'||t.id==='bnSlip'){$('#aside').classList.add('open');return}
  if(d.buy){
    const i=SHOP.find(x=>x.id===d.buy);if(!i||i.hidden||(i.cur==='c'?state.coins:state.diamonds)<i.cost||(i.limited&&!limNow().includes(i.id))||(EQUIP[i.kind]&&state.owned.includes(i.id)))return;
    if(i.cur==='c')state.coins-=i.cost;else{state.diamonds-=i.cost;state.spent=(state.spent||0)+i.cost}
    if(i.kind==='coins'){state.coins+=i.val;toast('🪙 +'+nf(i.val)+' pièces ajoutées')}
    else if(i.kind==='inv'){state.inv[i.id]=(state.inv[i.id]||0)+1;toast(i.ic+' '+i.name+(i.id==='spin'?' : va sur la roue pour l\'utiliser':i.id==='chestx'?' : va sur le coffre pour l\'ouvrir':i.id==='gboost'?' : active-le dans un mini-jeu avant de jouer':' : disponible dans votre coupon'))}
    else if(i.kind==='vip'){buyVip()}
    else if(i.kind==='mystery'){save();openMystery();renderAll();return}
    else{state.owned.push(i.id);state[EQUIP[i.kind]]=eqVal(i);toast(i.ic+' '+i.name+' débloqué !');if(i.kind==='fx')winFx(i.cls)}
    save();renderAll();if(ui.gmOpen)gRefresh();return;
  }
  if(d.equip){
    const i=SHOP.find(x=>x.id===d.equip);
    const f=EQUIP[i.kind];state[f]=state[f]===eqVal(i)?null:eqVal(i);
    save();renderAll();return;
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(profOpen||mp.open)){ovBack();return}if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.prof)openProfil(e.target.dataset.prof)});
document.getElementById('popModal').addEventListener('click',e=>{if(e.target.id==='popModal')closePop()});
document.addEventListener('change',e=>{
  if(e.target.dataset&&e.target.dataset.npref&&ui.notif&&ui.notif.prefs){ui.notif.prefs[e.target.dataset.npref]=e.target.checked;if(ui.notif.on)notifSave();return}const d=e.target.dataset;if(d.ex){ui[d.ex]=e.target.checked;renderSlip()}});
document.addEventListener('input',e=>{
  const d=e.target.dataset;
  if(d.stake!==undefined){const v=e.target.value;if(d.stake==='__combi')ui.combi=v;else ui.stakes[d.stake]=v;refreshSlipNumbers()}
});

/* ---------- Écran de chargement ---------- */
function splashReady(){if(!window.hideSplash)return;if(!session||synced){window.hideSplash();return}const t=setInterval(()=>{if(!session||synced){clearInterval(t);window.hideSplash()}},200);setTimeout(()=>clearInterval(t),5000)}
/* ---------- Boucle ---------- */
function tick(force){
  const a=daily(),b=settle();
  if(a||b)save();
  try{scanBets()}catch(e){}
  renderHeader();
  const focused=(document.activeElement&&document.activeElement.matches('input'))||(ui.tab==='chat'&&ui.social==='chat');
  if(!focused){renderView();renderSlip()}
}
tick(true);
loadFixtures();loadEvents();
setInterval(()=>tick(false),20000);
setInterval(loadFixtures,3*60*1000);
setTimeout(grLoad,1500);
if(session)refreshFromServer();
chatSoon();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){loadFixtures();refreshFromServer()}});
