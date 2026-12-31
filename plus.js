/* PronoClub — experts à suivre, concours du score exact, succès, statistiques, fiche équipe */
(function(){
const PX={exp:null,expT:0,conc:null,concT:0,busy:false};
const miss=e=>/function|PGRST2|schema cache/i.test((e&&e.message)||'');
const tok=()=>session?session.token:null;

/* ================= 1. Experts : suivre et copier ================= */
async function loadExperts(force){
  if(PX.busy||(!force&&PX.exp&&Date.now()-PX.expT<60000))return;
  PX.busy=true;
  try{PX.exp=await rpc('pronos_experts',{p_token:tok()})||[]}catch(e){PX.exp=miss(e)?'off':'err'}
  PX.busy=false;PX.expT=Date.now();
  if(ui.tab==='chat'&&ui.social==='experts')renderView();
}
function betHtml(p,b,i){
  const sels=(b.sels||[]).map(s=>'<div class="xp-sel"><span><b>'+esc(s.pick||'')+'</b><small>'+esc(s.match||'')+' · '+esc(s.market||'')+'</small></span><em>'+(s.odds?fo(oSel(s,b)):'')+'</em></div>').join('');
  const ok=(b.sels||[]).some(s=>s.mk!=='mm');
  return '<div class="xp-bet"><div class="xp-bh"><span>'+esc(b.type||'Pari')+'</span><b>× '+(b.odds?fo(+b.odds):'–')+'</b></div>'+sels+
    (ok?'<button class="xp-copy" data-copie="'+esc(p)+'|'+i+'">📋 Copier ce prono</button>':'')+'</div>';
}
function plusExperts(){
  if(PX.exp==null||Date.now()-PX.expT>60000)loadExperts();
  const L=PX.exp;
  let h='<div class="xp-hero"><b>⭐ Les experts</b><span>Les meilleurs pronostiqueurs selon la réputation, et ceux que tu suis. Copie leurs pronos en 1 clic.</span></div>';
  if(L==null)return h+'<div class="empty">Chargement des experts…</div>';
  if(L==='off')return h+'<div class="empty">Les experts arrivent bientôt.</div>';
  if(L==='err'||!Array.isArray(L))return h+'<div class="empty">Impossible de charger les experts pour le moment.</div>';
  if(!L.length)return h+'<div class="empty">Pas encore assez de pronos terminés pour désigner des experts.</div>';
  const me=session&&session.pseudo.toLowerCase();
  return h+L.map(x=>{const rp=x.rep||{},self=me&&x.pseudo.toLowerCase()===me;
    return '<div class="xp-card'+(x.suivi?' on':'')+'"><div class="xp-top"><span class="xp-who" data-prof="'+esc(x.pseudo)+'" role="button">'+pav(x.pseudo,x.deco)+'<span><span class="nm">'+pname(x.pseudo,x.deco)+'</span><small>'+esc(rp.titre||'')+' · '+(typeof repBadge==='function'?repBadge(rp):esc(rp.division||''))+'</small></span></span>'+
      '<span class="xp-sc"><b>'+(rp.score||0)+'<i>/100</i></b><small>'+String(rp.taux??0).replace('.',',')+' % · '+nf(x.abonnes||0)+' abonné'+((x.abonnes||0)>1?'s':'')+'</small></span></div>'+
      (self?'':'<button class="xp-follow'+(x.suivi?' on':'')+'" data-suivre="'+esc(x.pseudo)+'" data-on="'+(x.suivi?0:1)+'">'+(x.suivi?'✓ Suivi':'⭐ Suivre')+'</button>')+
      ((x.paris||[]).length?'<div class="xp-bets">'+x.paris.map((b,i)=>betHtml(x.pseudo,b,i)).join('')+'</div>':'<p class="xp-none">Aucun prono en attente pour le moment.</p>')+'</div>'}).join('');
}
async function suivre(p,on,btn){
  if(!session){ui.authMode='signup';openAuth('Crée ton compte gratuit pour suivre les experts.');return}
  if(btn)btn.disabled=true;
  try{const r=await rpc('suivre',{p_token:session.token,p_pseudo:p,p_on:!!on});
    if(r&&r.ok===false&&r.raison==='max')toast('Tu suis déjà 30 joueurs (maximum)');
    else{toast(on?'⭐ Tu suis '+p:'Tu ne suis plus '+p);if(on)unlockBadge('suit1')}
    if(Array.isArray(PX.exp)){const x=PX.exp.find(z=>z.pseudo===p);if(x&&r&&r.ok){x.suivi=!!on;x.abonnes=r.abonnes}}
    PX.expT=0;
    if(ui.tab==='chat'&&ui.social==='experts')renderView();
    const fb=document.querySelector('.pf-follow');if(fb&&fb.dataset.suivre===p){fb.dataset.on=on?0:1;fb.textContent=on?'✓ Suivi':'⭐ Suivre ses pronos';fb.classList.toggle('on',!!on)}
  }catch(e){toast(miss(e)?'Bientôt disponible':'Impossible pour le moment, réessaie')}
  if(btn)btn.disabled=false;
}
function copier(p,i){
  const x=Array.isArray(PX.exp)&&PX.exp.find(z=>z.pseudo===p);const b=x&&x.paris&&x.paris[+i];if(!b)return;
  let n=0,ko=0;
  for(const s of b.sels||[]){
    if(s.mk==='mm'){ko++;continue}
    const m=findMatch(s.matchId);
    if(!m||status(m)!=='avenir'){ko++;continue}
    let o=null;try{o=getOpt(m,s.mk,s.opt)}catch(_){}
    if(!o){ko++;continue}
    if(ui.slip.some(z=>z.matchId===s.matchId&&z.mk===s.mk&&z.opt===s.opt))continue;
    if(ui.slip.length>=12)break;
    const z={matchId:s.matchId,mk:s.mk,opt:s.opt};ui.slip.push(z);if(!(selKey(z) in ui.stakes))ui.stakes[selKey(z)]=100;n++;
  }
  if(!n){toast(ko?'Ce prono n\'est plus disponible (match commencé ou absent du programme)':'Déjà dans ton coupon');return}
  if((b.sels||[]).length>1){ui.mode='combi';if(!(+ui.combi>0))ui.combi=1000}
  unlockBadge('copie1');
  renderSlip();renderView();const A=$('#aside');if(A)A.classList.add('open');
  toast('📋 '+n+' sélection'+(n>1?'s':'')+' de '+p+' ajoutée'+(n>1?'s':'')+' au coupon'+(ko?' ('+ko+' indisponible'+(ko>1?'s':'')+')':''));
}

/* ================= 2. Concours du jour : score exact ================= */
async function loadConc(force){
  if(!force&&PX.conc&&Date.now()-PX.concT<120000)return;
  PX.concT=Date.now();
  let m=null;try{m=defiMatch()}catch(_){}
  try{const r=await rpc('concours_etat',{p_token:tok(),p_jour:today(),p_match:m&&status(m)==='avenir'?m.id:null});PX.conc=r&&r.ok?r:{none:1}}
  catch(e){PX.conc=miss(e)?{off:1}:PX.conc||{none:1}}
  if(ui.tab==='matchs')renderView();
  if(document.querySelector('.cc-box'))drawConc();
}
function hhmm(t){return new Date(t).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'})}
function plusConcoursCard(){
  if(!PX.conc)loadConc();
  const c=PX.conc;if(!c||c.off||c.none)return '';
  const st=c.regle?(c.moi&&c.moi.gain>0?'🎉 Tu as gagné '+nf(c.moi.gain)+' pièces !':'Résultat : '+(Array.isArray(c.res)?c.res.join('-'):'match annulé')):c.ferme?'⏳ Pronos fermés, match en cours':c.moi?'Ton prono : <b>'+c.moi.h+'-'+c.moi.a+'</b> · modifiable jusqu\'à '+hhmm(c.ko):'Avant '+hhmm(c.ko)+' · '+nf(c.participants)+' joueur'+(c.participants>1?'s':'');
  return '<button class="cc-card" data-conc="1"><span class="cc-t">🎯 Concours du jour · Score exact</span><b>'+esc(c.home)+' – '+esc(c.away)+'</b><span class="cc-pot">🪙 '+nf(c.pot)+' à partager</span><small>'+st+'</small></button>';
}
let CCH=1,CCA=0;
function openConc(){
  const c=PX.conc;if(!c||c.off||c.none)return;
  if(c.moi){CCH=c.moi.h;CCA=c.moi.a}else{CCH=1;CCA=0}
  popup('<div class="cc-box"></div>');drawConc();loadConc(true);
}
function drawConc(){
  const B=document.querySelector('.cc-box');const c=PX.conc;if(!B||!c||!c.jour)return;
  let h='<div class="pop-ic big">🎯</div><h3>Concours du jour</h3><p class="cc-sub">Trouve le <b>score exact</b> de '+esc(c.home)+' – '+esc(c.away)+' ('+esc(c.comp||'')+', '+hhmm(c.ko)+').<br>Les gagnants se partagent <b>'+nf(c.pot)+' pièces</b>. S\'il n\'y a aucun gagnant, la cagnotte est reportée au lendemain.</p>';
  if(!c.ferme){
    const n=(k,v)=>'<div class="cc-n"><button data-ccs="'+k+'-">−</button><b>'+v+'</b><button data-ccs="'+k+'+">+</button></div>';
    h+='<div class="cc-pick"><div><small>'+esc(c.home)+'</small>'+n('h',CCH)+'</div><i>–</i><div><small>'+esc(c.away)+'</small>'+n('a',CCA)+'</div></div>'+
      '<div class="pop-btns"><button class="pbtn" data-ccgo="1">'+(c.moi?'✏️ Modifier mon prono':'✅ Valider mon prono')+'</button></div>'+
      '<p class="cc-note">'+nf(c.participants)+' participant'+(c.participants>1?'s':'')+' · chaque participant ajoute 2 000 pièces à la cagnotte. Gratuit, une seule participation par jour.</p>';
  }else{
    h+='<div class="cc-res">'+(Array.isArray(c.res)?'<span>Score final</span><b>'+c.res[0]+' – '+c.res[1]+'</b>':c.regle?'<b>Match annulé</b>':'<span>Match en cours</span><b>⏳</b>')+'</div>';
    if(c.moi)h+='<p>Ton prono : <b>'+c.moi.h+'-'+c.moi.a+'</b>'+(c.regle?(c.moi.gain>0?' · 🎉 <b>+'+nf(c.moi.gain)+' pièces</b> (elles arrivent sur ton compte dans quelques instants)':' · raté cette fois'):'')+'</p>';
    if(c.vainqueurs&&c.vainqueurs.length)h+='<p class="cc-win">🏆 '+c.vainqueurs.map(esc).join(', ')+'</p>';
    else if(c.regle&&Array.isArray(c.res))h+='<p class="cc-win">Personne n\'a trouvé : la cagnotte est reportée à demain !</p>';
    if(c.top&&c.top.length)h+='<div class="cc-top"><small>Scores les plus joués</small>'+c.top.map(t=>'<span>'+esc(t.s)+' <i>×'+t.n+'</i></span>').join('')+'</div>';
    h+='<div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>';
  }
  B.innerHTML=h;
}
async function jouerConc(btn){
  if(!session){closePop();ui.authMode='signup';openAuth('Crée ton compte gratuit pour jouer au concours.');return}
  const c=PX.conc;if(!c||!c.jour)return;btn.disabled=true;
  try{const r=await rpc('concours_jouer',{p_token:session.token,p_jour:c.jour,p_h:CCH,p_a:CCA});
    if(r&&r.ok){PX.conc=r;toast('✅ Prono enregistré : '+CCH+'-'+CCA);drawConc();if(ui.tab==='matchs')renderView()}
    else if(r&&r.raison==='ferme'){toast('Trop tard, le match a commencé');loadConc(true)}
  }catch(e){toast('Impossible pour le moment, réessaie')}
  btn.disabled=false;
}

/* ================= 3. Succès (badges) ================= */
const NEWB=[
 {id:'win100',ic:'🏅',n:'Centurion',d:'Gagner 100 paris'},{id:'win500',ic:'🏆',n:'Légende',d:'Gagner 500 paris'},
 {id:'n1000',ic:'📚',n:'Encyclopédie',d:'Terminer 1 000 pronos'},{id:'row5',ic:'🔥',n:'En feu',d:'Gagner 5 paris d\'affilée'},
 {id:'row10',ic:'⚡',n:'Intouchable',d:'Gagner 10 paris d\'affilée'},{id:'odds5',ic:'🎲',n:'Audacieux',d:'Gagner un pari à cote 5 ou +'},
 {id:'sports3',ic:'🌍',n:'Multisport',d:'Gagner un pari dans 3 sports différents'},{id:'streak30',ic:'🗓️',n:'Inséparable',d:'Se connecter 30 jours de suite'},
 {id:'bigwin',ic:'💰',n:'Gros coup',d:'Gagner 100 000 en un seul pari'},{id:'conc1',ic:'🎯',n:'Devin',d:'Gagner le concours du score exact'},
 {id:'suit1',ic:'⭐',n:'Fan',d:'Suivre un expert'},{id:'copie1',ic:'📋',n:'Copieur',d:'Copier le prono d\'un expert'},
 {id:'rep80',ic:'👑',n:'Élite',d:'Atteindre 80/100 de réputation'}];
try{for(const b of NEWB)if(!BADGES.some(x=>x.id===b.id))BADGES.push(b)}catch(_){}
function checkBadges(){
  if(!session||!state||!Array.isArray(state.bets))return;
  const st=state.stats||{},w=st.won||0,l=st.lost||0;
  if(w>=100)unlockBadge('win100');if(w>=500)unlockBadge('win500');if(w+l>=1000)unlockBadge('n1000');
  const done=state.bets.filter(b=>b.status==='won'||b.status==='lost').sort((a,b)=>(a.settledAt||a.placedAt||0)-(b.settledAt||b.placedAt||0));
  let run=0,best=0;for(const b of done){run=b.status==='won'?run+1:0;best=Math.max(best,run)}
  if(best>=5)unlockBadge('row5');if(best>=10)unlockBadge('row10');
  const won=done.filter(b=>b.status==='won');
  if(won.some(b=>oBase(b)>=5))unlockBadge('odds5');
  if(won.some(b=>(b.payout||0)>=100000))unlockBadge('bigwin');
  const sp=new Set();won.forEach(b=>(b.sels||[]).forEach(s=>s.sp&&sp.add(s.sp)));if(sp.size>=3)unlockBadge('sports3');
  if(state.streak&&state.streak.n>=30)unlockBadge('streak30');
  if(PX.conc&&PX.conc.moi&&PX.conc.moi.gain>0)unlockBadge('conc1');
}
setInterval(checkBadges,20000);setTimeout(checkBadges,6000);
function openSucces(){
  const g=new Set(state.badges||[]);
  const rows=BADGES.map(b=>'<div class="sc-b'+(g.has(b.id)?' on':'')+'"><i>'+(g.has(b.id)?b.ic:'🔒')+'</i><span><b>'+esc(b.n)+'</b><small>'+esc(b.d)+'</small></span></div>').join('');
  popup('<div class="pop-ic big">🏅</div><h3>Mes succès</h3><p>'+g.size+' / '+BADGES.length+' débloqués</p><div class="sc-list">'+rows+'</div><div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>');
}

/* ================= 7. Mes statistiques ================= */
const MKN={'1x2':'Résultat du match',dc:'Double chance',btts:'Les 2 équipes marquent',cs:'Score exact',bt:'Buteur',but:'Buteur',hcp:'Handicap',ehome:'Buts d\'une équipe',eaway:'Buts d\'une équipe',v_btts:'Victoire + les 2 marquent',tot:'Total',marg:'Écart',cln:'Clean sheet',oe:'Pair / impair',mm:'Combiné même match'};
const mkName=s=>/^ou\d/.test(s.mk)?'Plus / moins de buts':MKN[s.mk]||String(s.market||s.mk||'Autre').replace(/\s*\(.*\)$/,'');
function openStats(){
  const all=(state.bets||[]).filter(b=>b.status==='won'||b.status==='lost').sort((a,b)=>(a.settledAt||a.placedAt||0)-(b.settledAt||b.placedAt||0));
  if(!all.length){popup('<div class="pop-ic big">📊</div><h3>Mes statistiques</h3><p>Pas encore de pari terminé. Reviens après tes premiers résultats !</p><div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>');return}
  const W=all.filter(b=>b.status==='won'),mise=all.reduce((t,b)=>t+(b.stake||0),0),gain=W.reduce((t,b)=>t+(b.payout||0),0);
  // courbe du bilan (gains - mises) pari après pari
  let cum=0;const pts=all.map(b=>cum+=(b.status==='won'?(b.payout||0):0)-(b.stake||0));
  const mn=Math.min(0,...pts),mx=Math.max(0,...pts),Wd=300,H=110,X=i=>(pts.length<2?Wd:i*Wd/(pts.length-1)),Y=v=>H-6-(v-mn)/((mx-mn)||1)*(H-12);
  const line=pts.map((v,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)).join(' ');
  const last=pts[pts.length-1],col=last>=0?'#2BD67B':'#FF5A5F';
  const svg='<svg viewBox="0 0 300 110" class="st-svg" preserveAspectRatio="none"><line x1="0" x2="300" y1="'+Y(0).toFixed(1)+'" y2="'+Y(0).toFixed(1)+'" stroke="rgba(255,255,255,.18)" stroke-dasharray="4 4"/><path d="'+line+' L'+X(pts.length-1).toFixed(1)+' '+Y(0).toFixed(1)+' L0 '+Y(0).toFixed(1)+'Z" fill="'+col+'22"/><path d="'+line+'" fill="none" stroke="'+col+'" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg>';
  const grp=(keyf)=>{const M=new Map();for(const b of all){for(const k of keyf(b)){const g=M.get(k)||{n:0,w:0,m:0,g:0};g.n++;if(b.status==='won'){g.w++;g.g+=b.payout||0}g.m+=b.stake||0;M.set(k,g)}}return [...M.entries()].sort((a,b)=>b[1].n-a[1].n)};
  const tbl=(t,rows)=>'<div class="st-sec"><h4>'+t+'</h4>'+rows.slice(0,8).map(([k,g])=>'<div class="st-row"><span>'+esc(k)+'</span><em>'+g.n+'</em><b class="'+(g.w/g.n>=.5?'w':'l')+'">'+Math.round(g.w*100/g.n)+' %</b><i class="'+(g.g>=g.m?'w':'l')+'">'+(g.g>=g.m?'+':'')+nf(g.g-g.m)+'</i></div>').join('')+'</div>';
  const spN=k=>(SPORTS[k]?SPORTS[k].ic+' '+SPORTS[k].name:k||'Autre');
  const best=W.slice().sort((a,b)=>(b.payout||0)-(a.payout||0))[0],bo=W.slice().sort((a,b)=>(+b.odds||0)-(+a.odds||0))[0];
  const h='<div class="pop-ic big">📊</div><h3>Mes statistiques</h3><p class="cc-sub">Sur tes '+nf(all.length)+' derniers paris terminés</p>'+
    '<div class="st-k"><div><b>'+Math.round(W.length*100/all.length)+' %</b><small>réussite</small></div><div><b>'+nf(all.length)+'</b><small>paris</small></div><div><b class="'+(last>=0?'w':'l')+'">'+(last>=0?'+':'')+nf(last)+'</b><small>bilan</small></div></div>'+
    '<div class="st-sec"><h4>Évolution du bilan</h4>'+svg+'<small class="st-leg">Gains moins mises, pari après pari</small></div>'+
    '<div class="st-head"><span></span><em>paris</em><b>réussite</b><i>bilan</i></div>'+
    tbl('Par sport',grp(b=>[...new Set((b.sels||[]).map(s=>spN(s.sp)))]))+
    tbl('Par type de pari',grp(b=>(b.sels||[]).length>1?['Combinés']:(b.sels||[]).map(mkName)))+
    tbl('Par compétition',grp(b=>[...new Set((b.sels||[]).map(s=>String(s.comp||'Autre').replace(/^\S+\s/,'')))]))+
    '<div class="st-sec"><h4>Records</h4>'+(best?'<p>💰 Plus gros gain : <b>'+nf(best.payout)+'</b> ('+esc((best.sels&&best.sels[0]&&best.sels[0].match)||best.type||'')+')</p>':'')+(bo?'<p>🎯 Plus grosse cote gagnée : <b>'+fo(+bo.odds)+'</b></p>':'')+'<p>💸 Total misé : <b>'+nf(mise)+'</b> · total gagné : <b>'+nf(gain)+'</b></p></div>'+
    '<div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>';
  popup('<div class="st-box">'+h+'</div>');
}

/* ================= 8. Fiche équipe ================= */
function allMatches(){const L=[];try{for(const d of Object.keys(FIX))for(const m of FIX[d]||[])L.push(m)}catch(_){}return L}
function openTeam(name){
  const L=allMatches().filter(m=>m.home===name||m.away===name);
  if(!L.length){toast('Pas d\'informations sur cette équipe');return}
  const last=L.filter(m=>Array.isArray(m.s)).sort((a,b)=>b.ko-a.ko).slice(0,6);
  const next=L.filter(m=>!m.s&&!m.x&&status(m)!=='fini').sort((a,b)=>a.ko-b.ko).slice(0,5);
  const ref=L.slice().sort((a,b)=>b.ko-a.ko).find(m=>m.stx)||L[0];
  const side=ref.home===name?0:1,x=ref.stx||{};
  const form=x.f&&x.f[side]?String(x.f[side]).split('').filter(c=>/[VND]/.test(c)):[];
  const rk=x.r&&x.r[side];
  const sp=SPORTS[ref.sp]||{};
  const res=m=>{const me=m.home===name?0:1,a=m.s[me],b=m.s[1-me],r=a>b?'V':a<b?'D':'N';return '<div class="tm-row"><i class="tm-'+r+'">'+r+'</i><span>'+(me?'@ ':'')+esc(me?m.home:m.away)+'<small>'+esc(m.comp||'')+' · '+new Date(m.ko).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})+'</small></span><b>'+m.s[0]+'-'+m.s[1]+'</b></div>'};
  const nx=m=>{const me=m.home===name?0:1,od=Array.isArray(m.o)?m.o[me===0?0:m.o.length-1]:null;return '<button class="tm-row tm-nx" data-tmgo="'+esc(m.id)+'"><i>📅</i><span>'+(me?'@ ':'')+esc(me?m.home:m.away)+'<small>'+esc(m.comp||'')+' · '+new Date(m.ko).toLocaleString('fr-FR',{weekday:'short',day:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Europe/Paris'})+'</small></span><b>'+(od?'× '+foN(+od):'')+'</b></button>'};
  popup('<div class="tm-box"><div class="pop-ic big">'+(sp.ic||'🏟️')+'</div><h3>'+esc(name)+'</h3><p class="cc-sub">'+esc(sp.name||'')+(ref.comp?' · '+esc(ref.comp):'')+(rk?' · '+rk+(rk===1?'er':'e')+' du classement':'')+'</p>'+
    (form.length?'<div class="st-sec"><h4>Forme (5 derniers matchs)</h4><div class="tm-form">'+form.map(c=>'<i class="tm-'+c+'">'+c+'</i>').join('')+'</div><small class="st-leg">V = victoire · N = nul · D = défaite (le plus récent en premier)</small></div>':'')+
    (last.length?'<div class="st-sec"><h4>Derniers résultats sur PronoClub</h4>'+last.map(res).join('')+'</div>':'')+
    (next.length?'<div class="st-sec"><h4>Prochains matchs</h4>'+next.map(nx).join('')+'</div>':'<p class="cc-note">Pas de match à venir dans le programme pour le moment.</p>')+
    '<div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div></div>');
}
function teamBtns(m){
  if(!m||!m.home||!m.away||m.sp==='mma')return '';
  return '<div class="tm-btns"><button data-team="'+esc(m.home)+'">📋 Fiche '+esc(m.home)+'</button><button data-team="'+esc(m.away)+'">📋 Fiche '+esc(m.away)+'</button></div>';
}

/* ================= Profil : suivre, succès, statistiques ================= */
function plusProfil(p,rpv,me){
  let h='';
  if(me)h+='<div class="pf-plus"><button data-mstats="1">📊 Mes statistiques</button><button data-msucces="1">🏅 Mes succès</button></div>';
  else if(session){const s=Array.isArray(PX.exp)&&PX.exp.find(z=>z.pseudo===p);const on=!!(s&&s.suivi);
    h+='<div class="pf-plus"><button class="pf-follow'+(on?' on':'')+'" data-suivre="'+esc(p)+'" data-on="'+(on?0:1)+'">'+(on?'✓ Suivi':'⭐ Suivre ses pronos')+'</button>'+(rpv&&rpv.abonnes?'<span>'+nf(rpv.abonnes)+' abonné'+(rpv.abonnes>1?'s':'')+'</span>':'')+'</div>'}
  if(!me&&session&&!Array.isArray(PX.exp))loadExperts(true).then(()=>{const x=Array.isArray(PX.exp)&&PX.exp.find(z=>z.pseudo===p),fb=document.querySelector('.pf-follow');if(x&&x.suivi&&fb&&fb.dataset.suivre===p){fb.dataset.on=0;fb.textContent='✓ Suivi';fb.classList.add('on')}});
  if(me&&rpv&&(+rpv.score||0)>=80)unlockBadge('rep80');
  return h;
}

/* ================= Clics ================= */
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-suivre],[data-copie],[data-conc],[data-ccs],[data-ccgo],[data-mstats],[data-msucces],[data-team],[data-tmgo]');if(!t)return;
  const d=t.dataset;e.preventDefault();e.stopPropagation();
  if(d.suivre)return suivre(d.suivre,d.on==='1',t);
  if(d.copie){const k=d.copie.lastIndexOf('|');return copier(d.copie.slice(0,k),d.copie.slice(k+1))}
  if(d.conc)return openConc();
  if(d.ccs){const k=d.ccs[0],up=d.ccs[1]==='+';if(k==='h')CCH=Math.max(0,Math.min(15,CCH+(up?1:-1)));else CCA=Math.max(0,Math.min(15,CCA+(up?1:-1)));return drawConc()}
  if(d.ccgo)return jouerConc(t);
  if(d.mstats)return openStats();
  if(d.msucces)return openSucces();
  if(d.team){closePop();return setTimeout(()=>openTeam(d.team),200)}
  if(d.tmgo){closePop();const m=findMatch(d.tmgo);if(m){ui.tab='matchs';ui.sport=m.sp;ui.open=m.id;renderAll();setTimeout(()=>{const el=document.querySelector('[data-open="'+m.id+'"]');if(el)el.scrollIntoView({block:'center'})},150)}return}
},true);

window.plusExperts=plusExperts;window.plusConcoursCard=plusConcoursCard;window.plusProfil=plusProfil;window.plusTeamBtns=teamBtns;
window.plusLoadExperts=loadExperts;
setTimeout(()=>{loadConc();if(ui.tab==='matchs')renderView()},2500);
setInterval(()=>{if(document.visibilityState==='visible')loadConc(true)},180000);
})();
