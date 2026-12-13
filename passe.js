/* PronoClub — Pass Saison (50 niveaux, piste gratuite + piste Premium en diamants) et Nouvel An 2027 */
(function(){
const inRange=(a,b)=>{const t=today();return t>=a&&t<=b};

/* ================= Objets exclusifs ================= */
const ITEMS=[
 {id:'fr_hiver',sec:'Exclusif',ic:'❄️',name:'Avatar Cristal d\'hiver',desc:'Niveau 50 du Pass Saison Hiver.',cost:0,kind:'frame',cls:'fr-hiver',hidden:true},
 {id:'t_hiver',sec:'Exclusif',ic:'❄️',name:'Titre « Légende de l\'hiver »',desc:'Niveau 50 du Pass Saison Hiver.',cost:0,kind:'title',label:'Légende de l\'hiver ❄️',hidden:true},
 {id:'nx_aurore',sec:'Exclusif',ic:'🌌',name:'Pseudo Aurore boréale',desc:'Niveau 25 du Pass Premium.',cost:0,kind:'name',cls:'nx-aurore',hidden:true},
 {id:'fr_aurore',sec:'Exclusif',ic:'🌠',name:'Avatar Aurore',desc:'Niveau 50 du Pass Premium.',cost:0,kind:'frame',cls:'fr-aurore',hidden:true},
 {id:'t_2027',sec:'Exclusif',ic:'🎆',name:'Titre « Promo 2027 »',desc:'Cadeau du Nouvel An 2027.',cost:0,kind:'title',label:'Promo 2027 🎆',hidden:true}];
try{for(const it of ITEMS)if(!SHOP.some(x=>x.id===it.id))SHOP.push(it);
  ['nx-aurore'].forEach(c=>NAMEFX.includes(c)||NAMEFX.push(c));['fr-hiver','fr-aurore'].forEach(c=>FRAMES.includes(c)||FRAMES.push(c))}catch(_){}
function own(id){if(state.owned.includes(id))return;state.owned.push(id);const i=SHOP.find(x=>x.id===id);if(i&&EQUIP[i.kind])state[EQUIP[i.kind]]=eqVal(i)}

/* ================= Pass Saison Hiver ================= */
const S={id:'hiver2026',nom:'Saison Hiver',debut:'2026-12-11',fin:'2027-01-31',xpLv:150,max:50,prix:1500};
const ON=()=>inRange(S.debut,S.fin);
const INV=['spin','boost','chestx','boost','shield'],INVN={spin:'🎡 Tour de roue',boost:'🚀 Boost +10 %',chestx:'🧰 Coffre en plus',boost25:'⚡ Super boost',shield:'🛡️ Assurance'};
function rwFree(l){
  if(l===50)return{own:['fr_hiver','t_hiver'],c:200000,t:'❄️ Avatar + titre exclusifs + 200 000 🪙'};
  if(l%10===0)return l%20===0?{d:40+l,t:'💎 '+(40+l)+' diamants'}:{c:20000*l/5,t:'🪙 '+nf(20000*l/5)+' pièces'};
  if(l%3===0){const k=INV[(l/3)%INV.length];return{inv:k,t:INVN[k]}}
  if(l%2===0)return{d:3+Math.floor(l/4),t:'💎 '+(3+Math.floor(l/4))+' diamants'};
  return{c:4000+l*400,t:'🪙 '+nf(4000+l*400)+' pièces'};
}
function rwPrem(l){
  if(l===50)return{own:['fr_aurore'],d:300,t:'🌠 Avatar Aurore + 300 💎'};
  if(l===25)return{own:['nx_aurore'],t:'🌌 Pseudo Aurore boréale'};
  if(l%5===0)return{c:30000+l*2000,d:20,t:'🪙 '+nf(30000+l*2000)+' + 💎 20'};
  if(l%2===0){const k=INV[l%INV.length];return{inv:k,n:2,t:'2 × '+INVN[k]}}
  return{c:8000+l*800,t:'🪙 '+nf(8000+l*800)+' pièces'};
}
function P(){if(!state.pass||state.pass.s!==S.id)state.pass={s:S.id,xp:0,cf:[],cp:[],prem:false};return state.pass}
const lvl=()=>Math.min(S.max,Math.floor(P().xp/S.xpLv));
// chaque XP gagnée dans l'appli fait aussi avancer le pass
try{const orig=window.addXp;if(typeof orig==='function'){window.addXp=function(n){const r=orig.apply(this,arguments);try{if(session&&n>0&&ON()){const p=P(),b=lvl();p.xp+=Math.round(n);const a=lvl();if(a>b)toast('🎟️ Pass Saison : niveau '+a+' atteint ! Récupère ta récompense')}}catch(_){}return r}}}catch(_){}
function give(r){if(r.c)state.coins+=r.c;if(r.d)state.diamonds+=r.d;if(r.inv)state.inv[r.inv]=(state.inv[r.inv]||0)+(r.n||1);(r.own||[]).forEach(own)}
function passCard(){
  if(!ON())return'';const p=P(),L=lvl(),pr=Math.round((p.xp%S.xpLv)*100/S.xpLv);
  let dispo=0;for(let l=1;l<=L;l++){if(!p.cf.includes(l))dispo++;if(p.prem&&!p.cp.includes(l))dispo++}
  return '<button class="xc-card xc-pass" data-pass="1"><span class="xc-t">🎟️ Pass Saison Hiver</span><b>Niveau '+L+' / '+S.max+(dispo?' · 🎁 '+dispo:'')+'</b><span class="ps-bar"><i style="width:'+(L>=S.max?100:pr)+'%"></i></span><small>'+(dispo?dispo+' récompense'+(dispo>1?'s':'')+' à récupérer':'Joue pour gagner de l\'XP et monter de niveau')+'</small></button>';
}
function openPass(){
  if(!session){ui.authMode='signup';openAuth('Crée ton compte gratuit pour jouer au Pass Saison.');return}
  popup('<div class="ps-box"></div>');drawPass();
  setTimeout(()=>{const c=document.querySelector('.ps-row.cur');if(c)c.scrollIntoView({block:'center'})},60);
}
function drawPass(){
  const B=document.querySelector('.ps-box');if(!B)return;const p=P(),L=lvl();
  const fin=new Date(S.fin+'T23:59:00+01:00'),j=Math.max(0,Math.ceil((fin-Date.now())/864e5));
  let h='<div class="pop-ic big">🎟️</div><h3>Pass Saison Hiver</h3><p class="cc-sub">Chaque action te donne de l\'XP (paris, victoires, jeux, coffre, missions…). Tous les '+S.xpLv+' XP, tu montes d\'un niveau et tu débloques une récompense. Fin dans '+j+' jour'+(j>1?'s':'')+'.</p>'+
    '<div class="ps-top"><b>Niveau '+L+'</b><span class="ps-bar"><i style="width:'+(L>=S.max?100:Math.round((p.xp%S.xpLv)*100/S.xpLv))+'%"></i></span><small>'+(L>=S.max?'Pass terminé 🏆':(p.xp%S.xpLv)+' / '+S.xpLv+' XP')+'</small></div>'+
    (p.prem?'<p class="ps-prem on">⭐ Pass Premium actif : tu reçois aussi la colonne Premium</p>':'<button class="ps-buy" data-passbuy="1">⭐ Débloquer le Pass Premium · '+nf(S.prix)+' 💎<small>Double les récompenses + pseudo Aurore boréale et avatar Aurore exclusifs</small></button>')+
    '<div class="ps-head"><span>Niv.</span><span>Gratuit</span><span>⭐ Premium</span></div><div class="ps-list">';
  for(let l=1;l<=S.max;l++){
    const f=rwFree(l),q=rwPrem(l),ok=l<=L;
    const cell=(r,done,can,k)=>'<button class="ps-c'+(done?' done':can?' can':'')+'" '+(can&&!done?'data-pcl="'+k+'|'+l+'"':'disabled')+'>'+(done?'✅ ':'')+r.t+'</button>';
    h+='<div class="ps-row'+(l===L+1||(l===L&&L===S.max)?' cur':'')+(ok?' ok':'')+(l%10===0?' big':'')+'"><span class="ps-l">'+l+'</span>'+cell(f,p.cf.includes(l),ok,'f')+cell(q,p.cp.includes(l),ok&&p.prem,'p')+'</div>';
  }
  B.innerHTML=h+'</div><div class="pop-btns"><button class="pbtn" data-popclose="1">Fermer</button></div>';
}
function claim(k,l){
  const p=P();l=+l;if(l>lvl())return;
  if(k==='f'){if(p.cf.includes(l))return;p.cf.push(l);give(rwFree(l))}
  else{if(!p.prem||p.cp.includes(l))return;p.cp.push(l);give(rwPrem(l))}
  save();renderHeader();const st=document.querySelector('.ps-box').scrollTop;drawPass();document.querySelector('.ps-box').scrollTop=st;
  toast('🎁 '+(k==='f'?rwFree(l):rwPrem(l)).t);
}
function buyPrem(){
  const p=P();if(p.prem)return;
  if(state.diamonds<S.prix){toast('Il te faut '+nf(S.prix)+' 💎 (tu en as '+nf(state.diamonds)+')');return}
  if(!confirm('Débloquer le Pass Premium pour '+nf(S.prix)+' diamants ?'))return;
  state.diamonds-=S.prix;p.prem=true;save();renderHeader();drawPass();toast('⭐ Pass Premium débloqué !');
}

/* ================= Nouvel An 2027 ================= */
const NY=new Date('2027-01-01T00:00:00+01:00').getTime();
const NY_ON=()=>inRange('2026-12-26','2027-01-07');
let nyTimer=null,nyFired=false;
function cd(ms){const s=Math.max(0,Math.floor(ms/1000)),j=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60),x=s%60;
  return j?j+' j '+h+' h '+String(m).padStart(2,'0')+' min':String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(x).padStart(2,'0')}
function nyCard(){
  if(!NY_ON())return'';const left=NY-Date.now();
  if(left>0)return '<button class="xc-card xc-ny" data-ny="1"><span class="xc-t">🎆 Nouvel An 2027</span><b class="ny-cd">'+cd(left)+'</b><small>À minuit : feu d\'artifice et un cadeau pour tout le monde 🎁</small></button>';
  const got=!!state.ny2027;
  return '<button class="xc-card xc-ny" data-ny="1"><span class="xc-t">🎆 Bonne année 2027 !</span><b>'+(got?'Cadeau récupéré ✅':'🎁 Ton cadeau t\'attend')+'</b><small>100 000 pièces, 50 💎 et le titre « Promo 2027 »</small></button>';
}
function tickNy(){
  const e=document.querySelector('.ny-cd');const left=NY-Date.now();
  if(e)e.textContent=cd(left);
  if(left<=0&&!nyFired&&left>-60000){nyFired=true;fireworks(9000);if(ui.tab==='matchs')renderView();setTimeout(openNy,1500)}
}
function openNy(){
  const left=NY-Date.now();
  if(left>0){popup('<div class="pop-ic big">🎆</div><h3>Nouvel An 2027</h3><p>Encore <b class="ny-cd">'+cd(left)+'</b></p><p class="cc-sub">Reviens à minuit : feu d\'artifice dans l\'appli et un cadeau pour tous les joueurs (100 000 pièces, 50 💎 et un titre exclusif).</p><div class="pop-btns"><button class="pbtn" data-popclose="1">J\'y serai !</button></div>');return}
  if(!session){ui.authMode='signup';openAuth('Crée ton compte gratuit pour récupérer ton cadeau du Nouvel An.');return}
  if(state.ny2027){celebrate('🎆','Bonne année 2027 !','Ton cadeau est déjà récupéré. Plein de bons pronos cette année !');return}
  state.ny2027=Date.now();state.coins+=100000;state.diamonds+=50;own('t_2027');save();renderHeader();fireworks(6000);
  celebrate('🎆','Bonne année 2027 !','Tu reçois <b>100 000 pièces</b>, <b>50 💎</b> et le titre <b>« Promo 2027 🎆 »</b>.');if(ui.tab==='matchs')renderView();
}
function fireworks(ms){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const c=document.createElement('canvas');c.className='ny-fw';document.body.appendChild(c);const g=c.getContext('2d');
  const W=c.width=innerWidth,H=c.height=innerHeight,P=[],end=Date.now()+ms;let last=0,raf;
  const COL=['#3DFF8F','#5B5BF7','#FFD23F','#FF3D71','#7C3AED','#0EA5A4','#ffffff'];
  const boom=()=>{const x=W*(.15+Math.random()*.7),y=H*(.12+Math.random()*.4),col=COL[Math.floor(Math.random()*COL.length)];
    for(let i=0;i<70;i++){const a=Math.random()*6.283,v=1.5+Math.random()*4.5;P.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:60+Math.random()*30,col})}};
  const step=t=>{raf=requestAnimationFrame(step);if(Date.now()<end&&t-last>420){last=t;boom()}
    g.globalCompositeOperation='destination-out';g.fillStyle='rgba(0,0,0,.22)';g.fillRect(0,0,W,H);g.globalCompositeOperation='lighter';
    for(let i=P.length-1;i>=0;i--){const p=P[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.05;p.vx*=.985;p.vy*=.985;p.l--;if(p.l<=0){P.splice(i,1);continue}
      g.globalAlpha=Math.min(1,p.l/40);g.fillStyle=p.col;g.fillRect(p.x,p.y,2.4,2.4)}g.globalAlpha=1;
    if(Date.now()>end&&!P.length){cancelAnimationFrame(raf);c.remove()}};
  raf=requestAnimationFrame(step);
}
if(NY_ON())nyTimer=setInterval(tickNy,1000);

/* ================= Accueil + clics ================= */
window.passN=()=>{try{if(!ON()||!session)return 0;const q=P(),L=lvl();let n=0;for(let l=1;l<=L;l++){if(!q.cf.includes(l))n++;if(q.prem&&!q.cp.includes(l))n++}return n}catch(_){return 0}};
window.passRecup=()=>{const out=[];try{if(!ON()||!session)return out;const q=P(),L=lvl();for(let l=1;l<=L;l++){if(!q.cf.includes(l)){q.cf.push(l);const r=rwFree(l);give(r);out.push('🎟️ Pass niv. '+l+' : '+r.t)}if(q.prem&&!q.cp.includes(l)){q.cp.push(l);const r=rwPrem(l);give(r);out.push('⭐ Pass Premium niv. '+l+' : '+r.t)}}}catch(_){}return out};
window.passCards=()=>{try{return nyCard()+passCard()}catch(_){return''}};
document.addEventListener('click',e=>{
  const t=e.target.closest('[data-pass],[data-pcl],[data-passbuy],[data-ny]');if(!t)return;
  const d=t.dataset;e.preventDefault();e.stopPropagation();
  if(d.pass)return openPass();
  if(d.pcl){const [k,l]=d.pcl.split('|');return claim(k,l)}
  if(d.passbuy)return buyPrem();
  if(d.ny)return openNy();
},true);
setTimeout(()=>{if(ui.tab==='matchs')renderView()},400);
})();
