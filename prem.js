/* PronoClub Premium : abonnement payé avec Stripe (liens de paiement) */
(function(){
// Colle ici les 4 liens de paiement Stripe (https://buy.stripe.com/...)
const LIENS={1:'https://buy.stripe.com/5kQfZg8ej2tZfLr4JE3ZK03',3:'https://buy.stripe.com/8x23cu7af0lRdDjb823ZK04',6:'https://buy.stripe.com/bJe3cucuzecH6aR1xs3ZK05',12:'https://buy.stripe.com/cNi6oGdyDb0v1UB4JE3ZK06'};
const OFFRES=[{m:1,p:'3,99 €',pm:'3,99 €/mois'},{m:3,p:'10,99 €',pm:'3,66 €/mois',e:'-8 %'},{m:6,p:'19,99 €',pm:'3,33 €/mois',e:'-17 %'},{m:12,p:'35,99 €',pm:'3,00 €/mois',e:'-25 %',best:1}];
let ref=null;
if(!SHOP.find(i=>i.id==='t_premium'))SHOP.push({id:'t_premium',sec:'Exclusif',ic:'👑',name:'Titre « Premium »',desc:'Réservé aux abonnés PronoClub Premium.',cost:0,kind:'title',label:'Premium 👑',hidden:true});
const actif=()=>(state.premiumUntil||0)>Date.now();
function appliquer(){
  const own=state.owned||(state.owned=[]);
  if(actif()){if(!own.includes('t_premium'))own.push('t_premium')}
  else{const k=own.indexOf('t_premium');if(k>=0){own.splice(k,1);if(state.title==='Premium 👑')state.title=null}}
}
async function charger(){
  if(!session)return;
  try{const r=await rpc('premium_statut',{p_token:session.token});if(!r)return;ref=r.ref;
    const avant=actif();state.premiumUntil=r.jusqua?Date.parse(r.jusqua):0;appliquer();save();
    try{if(actif())localStorage.setItem('pc_noads',String(state.premiumUntil));else localStorage.removeItem('pc_noads')}catch(e){}
    if(!avant&&actif())document.querySelectorAll('.at-slot').forEach(e=>e.remove());
    if(!avant&&actif()&&new URLSearchParams(window.__q0||location.search).has('premium'))
      celebrate('👑','Bienvenue dans Premium !','Ton abonnement est actif jusqu\'au '+new Date(state.premiumUntil).toLocaleDateString('fr-FR')+'.');
    quotidien();
    if(ui.tab==='boutique')renderView();
  }catch(e){}
}
window.premOk=actif;
function quotidien(){
  if(!session||!actif()||state.premJour===today())return;
  state.premJour=today();state.coins+=50000;state.diamonds+=20000;save();renderHeader();
  celebrate('👑','Cadeau Premium du jour','+50 000 🪙 et +20 000 💎 ajoutés à ton compte. Reviens demain !');
}
function carte(){
  const a=actif();
  return '<div class="prem-card"><div class="prem-h"><i class="prem-crown" aria-hidden="true"></i><span>PronoClub <b>Premium</b></span>'+(a?'<em class="prem-st">Actif</em>':'')+'</div>'+
   (a?'<p><b>Ton abonnement est actif</b> jusqu\'au '+new Date(state.premiumUntil).toLocaleDateString('fr-FR')+'.</p>':'<ul class="prem-pts"><li><i>🪙</i><span><b>50 000 pièces</b>chaque jour</span></li><li><i>💎</i><span><b>20 000 diamants</b>chaque jour</span></li><li><i>🚫</i><span><b>Zéro pub</b>sur tout le site</span></li><li><i>🔮</i><span><b>Analyse IA</b>score exact, buteurs…</span></li></ul>')+
   '<button class="prem-go" data-prem="1">'+(a?'Prolonger':'Voir les offres <small>dès 3,00 €/mois</small>')+'</button></div>';
}
window.premOffres=()=>offres();
function offres(){
  if(!session){toast('Connecte-toi d\'abord.');return}
  const it=o=>'<div class="prem-o'+(o.best?' best':'')+'" role="button" tabindex="0" data-prem-sel="'+o.m+'">'+
    (o.best?'<i class="pm2-best">Meilleur prix</i>':'')+'<b>'+o.m+' mois</b>'+(o.e?'<em>'+o.e+'</em>':'')+'<span>'+o.p+'</span><small>'+o.pm+(o.m>1?' · payé en une fois':'')+'</small></div>';
  const row=(l,f,p)=>'<tr><td>'+l+'</td><td>'+f+'</td><td>'+p+'</td></tr>';
  popup('<div class="pm2"><div class="pm2-hero"><i class="prem-crown" aria-hidden="true"></i><h3>PronoClub <b>Premium</b></h3><p>Plus de pièces, plus de diamants, des analyses complètes et <b>zéro pub</b>.</p></div>'+
    '<div class="pm2-val"><div><b>+50 000 🪙</b><small>chaque jour</small></div><div><b>+20 000 💎</b><small>chaque jour</small></div><div><b>0</b><small>publicité</small></div></div>'+
    '<table class="pm2-t"><thead><tr><th></th><th>Gratuit</th><th>👑 Premium</th></tr></thead><tbody>'+
      row('Pièces par jour','20 000','<b>70 000</b>')+row('Diamants offerts','—','<b>20 000 / jour</b>')+row('Publicités','Possibles','<b>Aucune</b>')+
      row('Analyse des matchs','Pronostic simple','<b>Complète</b>')+row('NEXUS, l\'IA du club','—','<b>30 questions / jour</b>')+row('Titre « Premium »','—','<b>✓</b>')+'</tbody></table>'+
    '<div class="pm2-ex"><div class="pm2-ex-h">🔮 Ce que contient l\'analyse complète <span>exemple</span></div>'+
      '<div class="pm2-ex-g"><div><small>Score exact probable</small><b>2 – 1</b></div><div><small>Mi-temps</small><b>1 – 0</b></div><div><small>Les deux marquent</small><b>Oui · 61 %</b></div><div><small>Plus de 2,5 buts</small><b>58 %</b></div><div><small>Corners</small><b>9 – 11</b></div><div><small>Indice de confiance</small><b>★★★★☆</b></div></div>'+
      '<p>Chaque match a aussi ses buteurs probables et les cartons attendus. Les chiffres ci-dessus sont un exemple.</p></div>'+
    '<div class="pm2-month">Sur un mois : <b>1 500 000 🪙</b> + <b>600 000 💎</b> offerts</div>'+
    '<h4 class="pm2-st">Choisis ta durée</h4><div class="prem-os">'+OFFRES.map(it).join('')+'</div><a class="prem-pay" id="premPay" target="_blank" rel="noopener" hidden></a>'+
    '<p class="pm2-cheap">Avec 12 mois, ça revient à <b>moins de 0,10 € par jour</b>.</p>'+
    '<div class="pm2-faq"><details><summary>Est-ce que ça se renouvelle tout seul ?</summary><p>Non. Tu paies une seule fois pour la durée choisie, sans abonnement caché. Rien n\'est prélevé ensuite.</p></details>'+
      '<details><summary>Quand est-ce que je reçois mes avantages ?</summary><p>Dès que le paiement est validé, en général en moins d\'une minute. Tes pièces et diamants du jour arrivent tout de suite, puis chaque jour à ta connexion.</p></details>'+
      '<details><summary>Est-ce que je peux gagner de l\'argent ?</summary><p>Non. Les pièces, les diamants et les paris restent virtuels. Premium sert à mieux jouer et à profiter du site sans pub.</p></details>'+
      '<details><summary>Le paiement est-il sécurisé ?</summary><p>Oui, il se fait par carte sur Stripe, un des services de paiement les plus utilisés au monde. PronoClub ne voit jamais ta carte.</p></details></div>'+
    '<p class="prem-n">Un souci de paiement ? <a href="mailto:contact@prono-club.fr">contact@prono-club.fr</a></p></div>');
  setTimeout(()=>{const d=document.querySelector('.prem-o[data-prem-sel="12"]');if(d)d.click()},50);
}
document.addEventListener('click',e=>{
  const o=e.target.closest('[data-prem-sel]');
  if(o){e.preventDefault();e.stopPropagation();const m=+o.dataset.premSel,off=OFFRES.find(x=>x.m===m);
    document.querySelectorAll('.prem-o.sel').forEach(x=>x.classList.remove('sel'));o.classList.add('sel');
    const b=document.getElementById('premPay');if(b){b.hidden=false;b.textContent='Payer '+off.p+' · '+m+' mois';
      if(LIENS[m]&&ref)b.href=LIENS[m]+'?client_reference_id='+ref;else{b.removeAttribute('href');b.dataset.premOff='1'}}
    return}
  const t=e.target.closest('[data-prem],[data-prem-off]');if(!t)return;
  if(t.dataset.premOff){e.preventDefault();toast('Le paiement arrive très bientôt !');return}
  e.preventDefault();e.stopPropagation();offres();
},true);
const rs=window.renderShop;
window.renderShop=function(){return carte()+rs.apply(this,arguments)};
const st=document.createElement('style');st.textContent=`
.prem-card{margin:0 0 16px;padding:16px;border-radius:16px;border:1px solid rgba(255,206,80,.55);background:linear-gradient(135deg,#2a2208,#10100F 70%)}
.prem-h{font-weight:800;font-size:18px;color:#E9C46A;margin-bottom:4px}.prem-card p{margin:0 0 12px;color:var(--muted)}.prem-card p b{color:#fff}
.prem-go{width:100%;padding:12px;border:0;border-radius:12px;background:linear-gradient(135deg,#E9C46A,#FFB300);color:#1a1300;font-weight:800;font:inherit;font-weight:800;cursor:pointer}
.prem-l{list-style:none;padding:0;margin:0 0 12px;text-align:left}.prem-l li{padding:4px 0}
.prem-os{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.prem-o{position:relative;display:flex;flex-direction:column;gap:2px;padding:12px 8px;border-radius:12px;border:1px solid var(--line);background:#10100F;color:#fff;text-decoration:none;cursor:pointer}
.prem-o.sel{border-color:#E9C46A;box-shadow:0 0 0 2px #E9C46A inset;background:#1d1a0c}
.prem-pay{display:block;margin-top:12px;padding:14px;border-radius:12px;background:#E9C062;color:#080808;font-weight:800;text-align:center;text-decoration:none;font-size:16px;cursor:pointer}
.prem-pay[hidden]{display:none}
.prem-o span{font-size:20px;font-weight:800;color:#E9C46A}.prem-o small{color:var(--muted);font-size:11px}
.prem-o em{position:absolute;top:6px;right:6px;font-style:normal;font-size:11px;font-weight:800;background:#E9C062;color:#080808;border-radius:10px;padding:1px 6px}
.prem-val{margin:0 0 12px;padding:8px;border-radius:10px;background:rgba(233,192,98,.12);color:#E9C062;font-size:13px}.prem-val b{color:#fff}
.prem-n{font-size:11px;color:var(--muted);margin-top:10px}
.pm2{text-align:left}
.pm2-hero{text-align:center;margin:-4px 0 12px}.pm2-hero .prem-crown{display:inline-block;width:46px;height:46px}
.pm2-hero h3{margin:6px 0 4px;font:800 22px/1.2 Archivo,Inter,sans-serif}.pm2-hero h3 b{color:#E9C46A}.pm2-hero p{margin:0;color:var(--muted);font-size:14px}.pm2-hero p b{color:#fff}
.pm2-val{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:0 0 12px}.pm2-val div{text-align:center;padding:10px 4px;border-radius:12px;background:linear-gradient(160deg,rgba(233,196,106,.16),rgba(233,196,106,.04));border:1px solid rgba(233,196,106,.35)}
.pm2-val b{display:block;font:800 15px/1.2 Archivo,Inter,sans-serif;color:#fff}.pm2-val small{color:var(--muted);font-size:11px}
.pm2-t{width:100%;border-collapse:collapse;margin:0 0 12px;font-size:13px}.pm2-t th{font-size:11.5px;color:var(--muted);font-weight:700;padding:6px 4px;text-align:center}.pm2-t th:last-child{color:#E9C46A}
.pm2-t td{padding:7px 4px;border-top:1px solid var(--line);text-align:center;color:var(--muted)}.pm2-t td:first-child{text-align:left;color:#fff;font-weight:600}.pm2-t td:last-child{background:rgba(233,196,106,.07)}.pm2-t td b{color:#E9C46A}
.pm2-ex{margin:0 0 12px;padding:12px;border-radius:14px;background:#10100F;border:1px solid var(--line)}.pm2-ex-h{font-weight:800;font-size:13.5px;margin-bottom:8px;display:flex;justify-content:space-between;align-items:center}.pm2-ex-h span{font-size:10px;font-weight:700;color:var(--muted);border:1px solid var(--line);border-radius:8px;padding:2px 6px;text-transform:uppercase;letter-spacing:.06em}
.pm2-ex-g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.pm2-ex-g div{padding:8px 6px;border-radius:10px;background:rgba(255,255,255,.04);text-align:center}.pm2-ex-g small{display:block;font-size:10px;color:var(--muted)}.pm2-ex-g b{font-size:13.5px;color:#E9C062}
.pm2-ex p{margin:8px 0 0;font-size:11.5px;color:var(--muted)}
.pm2-month{margin:0 0 12px;padding:9px;border-radius:10px;background:rgba(233,192,98,.12);color:#E9C062;font-size:13px;text-align:center}.pm2-month b{color:#fff}
.pm2-st{margin:4px 0 8px;font-size:14px}
.prem-o.best{border-color:rgba(233,196,106,.7)}.pm2-best{position:absolute;top:-9px;left:8px;font-style:normal;font-size:10px;font-weight:800;background:#E9C46A;color:#1a1300;border-radius:8px;padding:2px 7px}
.pm2-cheap{margin:8px 0 10px;text-align:center;font-size:12.5px;color:var(--muted)}.pm2-cheap b{color:#fff}
.pm2-faq details{border-top:1px solid var(--line);padding:9px 2px}.pm2-faq summary{cursor:pointer;font-weight:700;font-size:13.5px}.pm2-faq p{margin:6px 0 0;font-size:12.5px;color:var(--muted)}`;
document.head.appendChild(st);
let fait=0;const go=()=>{if(session&&!fait){fait=1;charger()}else if(!session)fait=0};
setInterval(go,2000);setTimeout(go,800);
addEventListener('visibilitychange',()=>{if(!document.hidden&&session)charger()});
setInterval(()=>{if(session&&actif()&&state.premJour!==today())quotidien()},60000);
})();
