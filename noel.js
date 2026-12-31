/* PronoClub — Fêtes de fin d'année : calendrier de l'Avent, décor de Noël, tournoi de Noël,
   « Ton année 2026 », pronos spéciaux (long terme) */
(function(){
const NX={noel:null,noelT:0,sp:null,spT:0,sel:null};
const miss=e=>/function|PGRST2|schema cache/i.test((e&&e.message)||'');
const D=()=>{const k=today().split('-').map(Number);return{y:k[0],m:k[1],d:k[2],k:today()}};
const inRange=(a,b)=>{const t=today();return t>=a&&t<=b};
const DECOR=()=>inRange('2026-12-01','2027-01-06');
const AVENT_ON=()=>inRange('2026-12-01','2026-12-26');
const NOEL_ON=()=>inRange('2026-12-12','2027-01-06');
const ANNEE_ON=()=>inRange('2026-12-11','2027-01-31');

/* ================= 3. Décor + objets de Noël ================= */
const XITEMS=[
 {id:'nx_noel',sec:'🎄 Noël',ic:'🍭',name:'Pseudo Sucre d\'orge',desc:'Rayé rouge et blanc, comme un sucre d\'orge. Seulement pendant les fêtes.',cost:240000,kind:'name',cls:'nx-noel',xmas:true},
 {id:'fr_noel',sec:'🎄 Noël',ic:'🎄',name:'Avatar Guirlande',desc:'Une guirlande lumineuse qui clignote autour de ton avatar.',cost:360000,kind:'frame',cls:'fr-noel',xmas:true},
 {id:'t_noel',sec:'🎄 Noël',ic:'🎅',name:'Titre « Père Noël »',desc:'Ho ho ho ! Le titre des fêtes.',cost:300000,kind:'title',label:'Père Noël 🎅',xmas:true},
 {id:'t_lutin',sec:'🎄 Noël',ic:'🧝',name:'Titre « Lutin »',desc:'Le petit titre de saison, pas cher.',cost:90000,kind:'title',label:'Lutin 🧝',xmas:true},
 {id:'fr_etoile',sec:'Exclusif',ic:'⭐',name:'Avatar Étoile de Noël',desc:'Uniquement dans la case du 24 décembre du calendrier de l\'Avent.',cost:0,kind:'frame',cls:'fr-etoile',hidden:true},
 {id:'t_noel_champ',sec:'Exclusif',ic:'🏆',name:'Titre « Champion de Noël »',desc:'Pour le vainqueur du tournoi de Noël.',cost:0,kind:'title',label:'Champion de Noël 🎄',hidden:true}];
try{
  for(const it of XITEMS){if(it.xmas&&!it._x){it.cost*=150;it._x=1}if(it.xmas&&!DECOR())it.hidden=true;if(!SHOP.some(x=>x.id===it.id))SHOP.push(it)}
  ['nx-noel'].forEach(c=>NAMEFX.includes(c)||NAMEFX.push(c));['fr-noel','fr-etoile'].forEach(c=>FRAMES.includes(c)||FRAMES.push(c));
}catch(_){}
function snow(){
  if(!DECOR()||lsGet('pc_snow')==='0'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(document.getElementById('xSnow'))return;
  const c=document.createElement('canvas');c.id='xSnow';document.body.appendChild(c);
  const g=c.getContext('2d');let W,H,F=[],last=0,raf;
  const size=()=>{W=c.width=innerWidth;H=c.height=innerHeight;const n=Math.round(Math.min(60,W*H/22000));F=Array.from({length:n},()=>({x:Math.random()*W,y:Math.random()*H,r:1+Math.random()*2.4,s:.3+Math.random()*.9,w:Math.random()*6.28}))};
  size();addEventListener('resize',size);
  const step=t=>{raf=requestAnimationFrame(step);if(t-last<33)return;last=t;if(document.hidden)return;
    g.clearRect(0,0,W,H);g.fillStyle='rgba(255,255,255,.75)';g.beginPath();
    for(const f of F){f.y+=f.s;f.w+=.02;f.x+=Math.sin(f.w)*.4;if(f.y>H+4){f.y=-4;f.x=Math.random()*W}g.moveTo(f.x+f.r,f.y);g.arc(f.x,f.y,f.r,0,6.283)}
    g.fill()};
  raf=requestAnimationFrame(step);
  c._stop=()=>{cancelAnimationFrame(raf);c.remove()};
}
function decor(){if(!DECOR())return;document.documentElement.classList.add('xmas');snow()}
decor();

/* ================= 1. Calendrier de l'Avent ================= */
const AV=[null,
 {c:10000},{d:10},{inv:'spin'},{c:15000},{d:15},{inv:'boost'},{c:20000},{inv:'chestx'},{d:20},{c:25000},{inv:'boost'},{d:25},
 {c:30000},{inv:'spin'},{d:30},{c:40000},{inv:'shield'},{d:40},{c:50000},{inv:'chestx'},{d:50},{c:75000},{inv:'boost'},
 {c:250000,d:100,own:'fr_etoile'}];
const INVN={spin:'🎡 Tour de roue',boost:'🚀 Boost +10 %',boost25:'⚡ Super boost +10 %',chestx:'🧰 Coffre en plus',shield:'🛡️ Assurance'};
const rwTxt=r=>[r.c?'🪙 '+nf(r.c)+' pièces':'',r.d?'💎 '+r.d+' diamants':'',r.inv?INVN[r.inv]:'',r.own?'⭐ Avatar exclusif « Étoile de Noël »':''].filter(Boolean).join(' + ');
const avDone=()=>Array.isArray(state.avent2026)?state.avent2026:[];
const avMax=()=>{const x=D();return x.y===2026&&x.m===12?Math.min(24,x.d):0};
function aventCard(){
  if(!AVENT_ON())return'';
  const m=avMax(),n=[...Array(m)].map((_,i)=>i+1).filter(d=>!avDone().includes(d)).length;
  return '<button class="xc-card xc-av" data-avent="1"><span class="xc-t">🎄 Calendrier de l\'Avent</span><b>'+(n?n+' case'+(n>1?'s':'')+' à ouvrir !':'Reviens demain 🎁')+'</b><small>'+(m>=24?'Dernière case : un cadeau exclusif':'Un cadeau chaque jour jusqu\'au 24')+'</small></button>';
}
function openAvent(){
  if(!session){ui.authMode='signup';openAuth('Crée ton compte gratuit pour ouvrir le calendrier de l\'Avent.');return}
  const m=avMax(),done=avDone();
  const cells=[...Array(24)].map((_,i)=>{const d=i+1,o=done.includes(d),ok=d<=m&&!o;
    return '<button class="av-c'+(o?' o':ok?' ok':'')+(d===24?' big':'')+'" data-avd="'+d+'"'+(ok?'':' aria-disabled="true"')+'>'+(o?'<i>'+(AV[d].own?'⭐':AV[d].d&&!AV[d].c?'💎':AV[d].inv?'🎁':'🪙')+'</i>':'<b>'+d+'</b>')+'</button>'}).join('');
  popup('<div class="av-box"><div class="pop-ic big">🎄</div><h3>Calendrier de l\'Avent</h3><p class="cc-sub">Une case par jour jusqu\'au 24 décembre. Tu as oublié un jour ? Tu peux rattraper les cases passées jusqu\'au 26.</p><div class="av-grid">'+cells+'</div>'+
    '<p class="cc-note">'+(lsGet('pc_snow')==='0'?'<button class="av-snow" data-snow="1">❄️ Remettre la neige</button>':'<button class="av-snow" data-snow="0">❄️ Couper la neige</button>')+'</p><div class="pop-btns"><button class="pbtn" data-popclose="1">Fermer</button></div></div>');
}
function openDay(d){
  d=+d;const m=avMax();if(!session||d>m)return toast(d>m?'Patience ! Cette case s\'ouvre le '+d+' décembre 🎁':'');
  if(avDone().includes(d))return;
  const r=AV[d];if(!r)return;
  state.avent2026=avDone().concat(d);
  if(r.c)state.coins+=r.c;if(r.d)state.diamonds+=r.d;if(r.inv)state.inv[r.inv]=(state.inv[r.inv]||0)+1;
  if(r.own&&!state.owned.includes(r.own)){state.owned.push(r.own);const i=SHOP.find(x=>x.id===r.own);if(i)state.frame=i.cls}
  save();renderHeader();
  closePop();setTimeout(()=>{celebrate('🎁','Case du '+d+' décembre',rwTxt(r)+(d===24?'<br><br>Joyeux Noël ! 🎄':''));if(ui.tab==='matchs')renderView()},150);
}

/* ================= 4. Tournoi de Noël ================= */
async function loadNoel(force){
  if(!force&&NX.noel&&Date.now()-NX.noelT<120000)return;NX.noelT=Date.now();
  try{NX.noel=await rpc('classement_noel',{})}catch(e){NX.noel=miss(e)?{off:1}:NX.noel}
  if(document.querySelector('.tn-box'))drawNoel();
  // récompense du vainqueur : le titre exclusif
  try{const p=NX.noel&&NX.noel.paye;if(session&&Array.isArray(p)){const me=p.find(x=>x.pseudo.toLowerCase()===session.pseudo.toLowerCase());
    if(me&&me.rang===1&&!state.owned.includes('t_noel_champ')){state.owned.push('t_noel_champ');state.title='Champion de Noël 🎄';save();renderHeader();celebrate('🏆','Champion de Noël !','Tu as gagné le tournoi de Noël. Ton titre « Champion de Noël 🎄 » est à toi pour toujours.')}}}catch(_){}
}
function noelCard(){
  if(!NOEL_ON())return'';
  const t=today(),avant=t<'2026-12-20',fini=t>'2026-12-31';
  return '<button class="xc-card xc-tn" data-noel="1"><span class="xc-t">🏆 Tournoi de Noël</span><b>'+(avant?'Commence le 20 décembre':fini?'Résultats du tournoi':'En cours jusqu\'au 31 décembre')+'</b><small>🥇 3 000 000 pièces + 300 💎 et un titre exclusif</small></button>';
}
function openNoel(){popup('<div class="tn-box"></div>');drawNoel();loadNoel(true)}
function drawNoel(){
  const B=document.querySelector('.tn-box');if(!B)return;const N=NX.noel,t=today();
  let h='<div class="pop-ic big">🏆</div><h3>Tournoi de Noël</h3><p class="cc-sub">Du <b>20 au 31 décembre</b> : le classement compte le bénéfice de tes paris (gains moins mises) sur les paris joués pendant le tournoi. Au moins 5 paris terminés pour être récompensé.</p>'+
    '<div class="tn-lots"><div><b>🥇</b><span>3 000 000 🪙<br>+ 300 💎<br>+ titre « Champion de Noël »</span></div><div><b>🥈</b><span>1 500 000 🪙<br>+ 150 💎</span></div><div><b>🥉</b><span>750 000 🪙<br>+ 75 💎</span></div></div>';
  if(!N)h+='<div class="empty">Chargement…</div>';
  else if(N.off)h+='<div class="empty">Le tournoi arrive bientôt.</div>';
  else if(t<'2026-12-20')h+='<p class="cc-note">Le classement s\'affichera dès le 20 décembre. Prépare tes pronos ! 🎄</p>';
  else{const me=session&&session.pseudo.toLowerCase(),L=N.top||[];
    h+=L.length?'<div class="tn-list">'+L.slice(0,30).map((r,i)=>'<div class="tn-r'+(me&&r.pseudo.toLowerCase()===me?' me':'')+'"><span>'+(i<3?['🥇','🥈','🥉'][i]:i+1)+'</span><span class="tn-n" data-prof="'+esc(r.pseudo)+'">'+pname(r.pseudo,r.deco)+'</span><b class="'+(r.net>=0?'w':'l')+'">'+(r.net>=0?'+':'')+nf(r.net)+'</b></div>').join('')+'</div>':'<p class="cc-note">Personne n\'a encore de pari terminé pendant le tournoi.</p>';
    if(Array.isArray(N.paye))h+='<p class="cc-win">🎉 Tournoi terminé : les gagnants ont reçu leurs lots.</p>'}
  B.innerHTML=h+'<div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>';
}

/* ================= 6. Pronos spéciaux (long terme) ================= */
const SPO=['l1','pl','liga','sa','bl','ldc'];
async function loadSp(force){
  if(!force&&NX.sp&&Date.now()-NX.spT<60000)return;NX.spT=Date.now();
  try{const L=await rpc('speciaux_liste',{p_token:session?session.token:null})||[];NX.sp=L.sort((a,b)=>SPO.indexOf(a.id)-SPO.indexOf(b.id))}catch(e){NX.sp=miss(e)?'off':'err'}
  if(document.querySelector('.sp-box'))drawSp();
}
addEventListener('pc:bonus',()=>{if(document.querySelector('.sp-box'))loadSp(true);else NX.spT=0}); // cotes ×356 du Nouvel An (calculées par le serveur)
function spCard(){return '<button class="xc-card xc-sp" data-spec="1"><span class="xc-t">🔮 Pronos spéciaux</span><b>Qui sera champion ?</b><small>Ligue 1, Premier League, Liga, Serie A, Bundesliga, Ligue des champions</small></button>'}
function openSp(){NX.sel=null;popup('<div class="sp-box"></div>');drawSp();loadSp(true)}
function drawSp(){
  const B=document.querySelector('.sp-box');if(!B)return;const L=NX.sp,adm=typeof isAdmin==='function'&&isAdmin();
  let h='<div class="pop-ic big">🔮</div><h3>Pronos spéciaux</h3><p class="cc-sub">Parie dès maintenant sur les grands vainqueurs de la saison. La cote est bloquée au moment du pari, le résultat tombe en fin de saison. Jusqu\'à 100 000 pièces par question.</p>';
  if(L==null)h+='<div class="empty">Chargement…</div>';
  else if(L==='off')h+='<div class="empty">Bientôt disponible.</div>';
  else if(L==='err')h+='<div class="empty">Impossible de charger pour le moment.</div>';
  else h+=L.map(s=>{const mes=s.mes||[],lab=id=>{const o=(s.options||[]).find(x=>x.id===id);return o?o.label:id};
    const res=s.resultat?'<p class="sp-res">✅ Résultat : <b>'+esc(lab(s.resultat))+'</b></p>':'';
    const mine=mes.length?'<div class="sp-mes">'+mes.map(b=>'<span>'+esc(lab(b.option))+' · '+nf(b.mise)+' 🪙 × '+String(b.cote).replace('.',',')+(b.gain==null?' → <b>'+nf(Math.floor(b.mise*b.cote))+'</b> possibles':b.gain>0?' → 🎉 <b>+'+nf(b.gain)+'</b>':' → perdu')+'</span>').join('')+'</div>':'';
    const opts=(s.options||[]).map(o=>{const on=NX.sel&&NX.sel.s===s.id&&NX.sel.o===o.id;
      return '<button class="sp-o'+(on?' on':'')+(s.resultat===o.id?' win':'')+'" '+(s.ouvert?'data-spo="'+s.id+'|'+o.id+'"':'disabled')+'><span>'+esc(o.label)+'</span><b>'+String(o.cote).replace('.',',')+'</b></button>'}).join('');
    const sel=NX.sel&&NX.sel.s===s.id?'<div class="sp-bet"><span>Mise :</span>'+[1000,5000,10000,50000].map(v=>'<button data-spm="'+v+'"'+(NX.sel.m===v?' class="on"':'')+'>'+nf(v)+'</button>').join('')+'<button class="sp-go" data-spgo="1">Parier '+nf(NX.sel.m||1000)+' 🪙 → '+nf(Math.floor((NX.sel.m||1000)*((s.options.find(o=>o.id===NX.sel.o)||{}).cote||1)))+'</button></div>':'';
    const admin=adm&&!s.resultat?'<div class="sp-adm"><select data-spadm="'+s.id+'"><option value="">🛡️ Régler : choisir le gagnant…</option>'+(s.options||[]).map(o=>'<option value="'+o.id+'">'+esc(o.label)+'</option>').join('')+'</select></div>':'';
    return '<div class="sp-q"><div class="sp-h"><b>'+esc(s.titre)+'</b><small>'+(s.ouvert?'Paris ouverts jusqu\'au '+new Date(s.ferme_le).toLocaleDateString('fr-FR',{day:'numeric',month:'long'}):s.resultat?'Terminé':'Paris fermés, résultat en fin de saison')+' · '+nf(s.joueurs||0)+' joueur'+((s.joueurs||0)>1?'s':'')+'</small></div>'+res+'<div class="sp-opts">'+opts+'</div>'+sel+mine+admin+'</div>'}).join('');
  h+='<p class="cc-note">Cotes PronoClub calculées à partir du classement actuel. Jeu gratuit, sans argent réel.</p><div class="pop-btns"><button class="pbtn" data-popclose="1">Fermer</button></div>';
  const st=B.scrollTop;B.innerHTML=h;B.scrollTop=st;
}
async function spBet(btn){
  if(!session){closePop();ui.authMode='signup';openAuth('Crée ton compte gratuit pour jouer aux pronos spéciaux.');return}
  const S=NX.sel;if(!S)return;const m=S.m||1000;
  if(state.coins<m){toast('Pas assez de pièces');return}
  btn.disabled=true;state.coins-=m;save();renderHeader();
  try{const r=await rpc('speciaux_parier',{p_token:session.token,p_id:S.s,p_option:S.o,p_mise:m});
    if(r&&r.ok){toast('🔮 Pari enregistré à la cote '+String(r.cote).replace('.',','));NX.sel=null;loadSp(true)}
    else{state.coins+=m;save();renderHeader();toast(r&&r.raison==='max'?'Maximum 100 000 pièces par question (il te reste '+nf(Math.max(0,r.reste||0))+')':r&&r.raison==='ferme'?'Les paris sont fermés pour cette question':'Pari impossible')}
  }catch(e){state.coins+=m;save();renderHeader();toast('Pari impossible pour le moment, réessaie')}
  btn.disabled=false;
}
async function spAdmin(sel){
  const id=sel.dataset.spadm,o=sel.value;if(!o)return;
  const s=(NX.sp||[]).find(x=>x.id===id),lab=(s.options.find(x=>x.id===o)||{}).label;
  if(!confirm('Régler « '+s.titre+' » avec comme gagnant : '+lab+' ? Les gagnants seront payés. Impossible d\'annuler.')){sel.value='';return}
  try{const r=await rpc('speciaux_regler',{p_token:session.token,p_id:id,p_option:o});toast(r&&r.ok?'✅ Réglé : '+nf(r.gagnants)+' pari(s) gagnant(s) payé(s)':'Déjà réglé');loadSp(true)}catch(e){toast('Impossible : '+(e.message||''))}
}

/* ================= 2. Ton année 2026 ================= */
function anneeStats(){
  const bets=(state.bets||[]).filter(b=>(b.placedAt||0)>=Date.UTC(2026,0,1)-36e5);
  const done=bets.filter(b=>b.status==='won'||b.status==='lost'),W=done.filter(b=>b.status==='won');
  const st=state.stats||{},nb=(st.won||0)+(st.lost||0),taux=nb?Math.round((st.won||0)*100/nb):0;
  const team={},sport={},days={};
  for(const b of bets)for(const s of b.sels||[]){
    if(s.sp)sport[s.sp]=(sport[s.sp]||0)+1;
    const tm=(s.match||'').split(' – ');if(s.pick&&tm.includes(s.pick))team[s.pick]=(team[s.pick]||0)+1;}
  for(const b of W){const k=new Date(b.settledAt||b.placedAt).toLocaleDateString('fr-FR',{day:'numeric',month:'long'});days[k]=(days[k]||0)+1}
  const top=o=>Object.entries(o).sort((a,b)=>b[1]-a[1])[0];
  let run=0,best=0;for(const b of done.slice().sort((a,b)=>(a.settledAt||a.placedAt)-(b.settledAt||b.placedAt))){run=b.status==='won'?run+1:0;best=Math.max(best,run)}
  const big=W.slice().sort((a,b)=>(b.payout||0)-(a.payout||0))[0],odd=W.slice().sort((a,b)=>(+b.odds||0)-(+a.odds||0))[0];
  const combos=done.filter(b=>(b.sels||[]).length>1).length,avgOdd=done.length?done.reduce((t,b)=>t+(oBase(b)||0),0)/done.length:0;
  const tp=top(team),sp=top(sport),dy=top(days);
  let perso=['🎯','Le Régulier','Tu joues souvent, et tu ne lâches rien.'];
  if(taux>=60&&nb>=20)perso=['🎯','Le Sniper','Plus de 6 pronos sur 10 réussis : redoutable.'];
  else if(done.length>=10&&combos/done.length>=.4)perso=['🧩','Le Roi du combiné','Tu adores les gros combinés.'];
  else if(avgOdd>=3)perso=['🎲','L\'Audacieux','Les grosses cotes ne te font pas peur.'];
  else if(best>=5)perso=['🔥','L\'Inarrêtable','Des séries de victoires à couper le souffle.'];
  return{nb,taux,won:st.won||0,earned:st.earned||0,best,big,odd,team:tp&&tp[0],sport:sp&&SPORTS[sp[0]]?SPORTS[sp[0]].ic+' '+SPORTS[sp[0]].name:null,day:dy&&dy[0],dayN:dy&&dy[1],badges:(state.badges||[]).length,perso,coins:state.coins,lv:state.lv||1};
}
let REP=null;
async function openAnnee(){
  if(!session){ui.authMode='signup';openAuth('Crée ton compte gratuit pour voir ton année PronoClub.');return}
  const s=anneeStats();
  const card=(ic,v,l)=>'<div class="an-k"><i>'+ic+'</i><b>'+v+'</b><small>'+l+'</small></div>';
  popup('<div class="an-box"><div class="an-head"><small>PRONOCLUB</small><h3>Ton année <span>2026</span></h3><p>'+esc(session.pseudo)+'</p></div>'+
    '<div class="an-perso"><i>'+s.perso[0]+'</i><b>'+s.perso[1]+'</b><small>'+s.perso[2]+'</small></div>'+
    '<div class="an-grid">'+card('📊',nf(s.nb),'pronos joués')+card('✅',s.taux+' %','de réussite')+card('🔥',s.best,'victoires d\'affilée')+card('🏅',s.badges,'succès débloqués')+
    (s.big?card('💰',nf(s.big.payout),'plus gros gain'):'')+(s.odd?card('🎲','× '+fo(+s.odd.odds),'plus grosse cote gagnée'):'')+'</div>'+
    (s.team?'<p class="an-l">❤️ Ton équipe de l\'année : <b>'+esc(s.team)+'</b></p>':'')+(s.sport?'<p class="an-l">🏟️ Ton sport préféré : <b>'+s.sport+'</b></p>':'')+(s.day?'<p class="an-l">📅 Ton meilleur jour : <b>'+esc(s.day)+'</b> ('+s.dayN+' pari'+(s.dayN>1?'s':'')+' gagné'+(s.dayN>1?'s':'')+')</p>':'')+
    '<p class="an-l an-rep">🏅 Réputation : <b>…</b></p>'+
    '<div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Fermer</button><button class="pbtn" data-anshare="1">📤 Partager en story</button></div><p class="cc-note">Calculé à partir de ton historique de paris sur PronoClub.</p></div>');
  try{REP=await rpc('reputation_de',{p_pseudo:session.pseudo});const e=document.querySelector('.an-rep b');if(e&&REP)e.textContent=(REP.titre||'')+' · '+(REP.score||0)+'/100'}catch(_){const e=document.querySelector('.an-rep');if(e)e.remove()}
}
function rr(g,x,y,w,h,r){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath()}
async function shareAnnee(btn){
  btn.disabled=true;const s=anneeStats(),W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');
  const F=(w,px)=>w+' '+px+'px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif',GOLD='#E9C062';
  let gr=g.createRadialGradient(W*.8,H*.08,50,W*.8,H*.08,900);gr.addColorStop(0,'rgba(233,192,98,.35)');gr.addColorStop(1,'rgba(14,14,14,0)');
  g.fillStyle='#080808';g.fillRect(0,0,W,H);g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,255,255,.55)';for(let i=0;i<90;i++){g.beginPath();g.arc((i*197)%W,(i*331)%H,1+(i%3),0,6.28);g.fill()}
  g.textAlign='center';g.fillStyle=GOLD;g.font=F(800,40);g.fillText('PRONOCLUB',W/2,150);
  g.fillStyle='#F6F4EF';g.font=F(900,110);g.fillText('Ton année',W/2,290);g.fillStyle=GOLD;g.font=F(900,170);g.fillText('2026',W/2,460);
  g.fillStyle='#F6F4EF';g.font=F(700,52);g.fillText(session.pseudo,W/2,550);
  rr(g,90,600,W-180,230,40);g.fillStyle='rgba(233,192,98,.16)';g.fill();g.strokeStyle='rgba(233,192,98,.6)';g.lineWidth=4;g.stroke();
  g.font=F(400,90);g.fillText(s.perso[0],W/2,705);g.fillStyle=GOLD;g.font=F(900,58);g.fillText(s.perso[1],W/2,790);
  const K=[[nf(s.nb),'pronos joués'],[s.taux+' %','de réussite'],[String(s.best),'victoires d\'affilée'],[s.big?nf(s.big.payout):'–','plus gros gain'],[s.odd?'× '+fo(+s.odd.odds):'–','plus grosse cote'],[String(s.badges),'succès']];
  K.forEach((k,i)=>{const x=90+(i%2)*((W-180)/2+15),y=880+Math.floor(i/2)*230,w=(W-180)/2-15;rr(g,x,y,w,200,32);g.fillStyle='#141313';g.fill();g.strokeStyle='rgba(255,255,255,.1)';g.lineWidth=2;g.stroke();
    g.fillStyle='#F6F4EF';g.font=F(900,72);g.fillText(k[0],x+w/2,y+105);g.fillStyle='#8D8A84';g.font=F(600,34);g.fillText(k[1],x+w/2,y+160)});
  let y=1630;g.font=F(700,40);g.fillStyle='#F6F4EF';
  if(s.team){g.fillText('❤️ Équipe de l\'année : '+s.team,W/2,y);y+=60}
  if(REP&&REP.score!=null){g.fillText('🏅 Réputation : '+REP.score+'/100',W/2,y);y+=60}
  g.fillStyle=GOLD;rr(g,W/2-300,1780,600,96,48);g.fill();g.fillStyle='#080808';g.font=F(900,48);g.fillText('prono-club.fr',W/2,1844);
  const blob=await new Promise(r=>c.toBlob(r,'image/png'));const file=new File([blob],'mon-annee-pronoclub-2026.png',{type:'image/png'});
  try{
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text:'Mon année 2026 sur PronoClub 🎯 Et toi ? prono-club.fr'})}
    else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;document.body.appendChild(a);a.click();a.remove();toast('📥 Image téléchargée : publie-la en story !')}
  }catch(_){}
  btn.disabled=false;
}
function anneeCard(){if(!ANNEE_ON())return'';return '<button class="xc-card xc-an" data-annee="1"><span class="xc-t">🎁 Ton année 2026</span><b>Ton résumé PronoClub</b><small>Tes chiffres de l\'année, à partager en story</small></button>'}

/* ================= Accueil + clics ================= */
window.aventN=()=>{try{if(!AVENT_ON()||!session)return 0;const m=avMax();return [...Array(m)].map((_,i)=>i+1).filter(d=>!avDone().includes(d)).length}catch(_){return 0}};
window.aventRecup=()=>{const out=[];try{if(!AVENT_ON()||!session)return out;const m=avMax();for(let d=1;d<=m;d++){if(avDone().includes(d))continue;const r=AV[d];if(!r)continue;state.avent2026=avDone().concat(d);if(r.c)state.coins+=r.c;if(r.d)state.diamonds+=r.d;if(r.inv)state.inv[r.inv]=(state.inv[r.inv]||0)+1;if(r.own&&!state.owned.includes(r.own)){state.owned.push(r.own);const i=SHOP.find(x=>x.id===r.own);if(i)state.frame=i.cls}out.push('🎄 Avent, case '+d+' : '+rwTxt(r))}}catch(_){}return out};
window.noelCards=()=>{try{return aventCard()+anneeCard()+noelCard()+spCard()}catch(_){return''}};
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-avent],[data-avd],[data-snow],[data-noel],[data-spec],[data-spo],[data-spm],[data-spgo],[data-annee],[data-anshare]');if(!t)return;
  const d=t.dataset;e.preventDefault();e.stopPropagation();
  if(d.avent)return openAvent();
  if(d.avd)return openDay(d.avd);
  if(d.snow){lsSet('pc_snow',d.snow==='0'?'0':null);const c=document.getElementById('xSnow');if(c&&c._stop)c._stop();if(d.snow!=='0')snow();closePop();return toast(d.snow==='0'?'❄️ Neige coupée':'❄️ Neige remise')}
  if(d.noel)return openNoel();
  if(d.spec)return openSp();
  if(d.spo){const [s,o]=d.spo.split('|');NX.sel=NX.sel&&NX.sel.s===s&&NX.sel.o===o?null:{s,o,m:(NX.sel&&NX.sel.m)||1000};return drawSp()}
  if(d.spm){if(NX.sel)NX.sel.m=+d.spm;return drawSp()}
  if(d.spgo)return spBet(t);
  if(d.annee)return openAnnee();
  if(d.anshare)return shareAnnee(t);
},true);
document.addEventListener('change',e=>{const s=e.target.closest('[data-spadm]');if(s)spAdmin(s)});
if(NOEL_ON())setTimeout(()=>loadNoel(),4000);
setTimeout(()=>{if(ui.tab==='matchs')renderView()},300);
})();
