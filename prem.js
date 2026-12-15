/* PronoClub Premium : abonnement payé avec Stripe (liens de paiement) */
(function(){
// Colle ici les 4 liens de paiement Stripe (https://buy.stripe.com/...)
const LIENS={1:'https://buy.stripe.com/5kQfZg8ej2tZfLr4JE3ZK03',3:'https://buy.stripe.com/8x23cu7af0lRdDjb823ZK04',6:'https://buy.stripe.com/bJe3cucuzecH6aR1xs3ZK05',12:'https://buy.stripe.com/cNi6oGdyDb0v1UB4JE3ZK06'};
const OFFRES=[{m:1,p:'3,99 €',pm:'3,99 €/mois'},{m:3,p:'10,99 €',pm:'3,66 €/mois',e:'-8 %'},{m:6,p:'19,99 €',pm:'3,33 €/mois',e:'-17 %'},{m:12,p:'35,99 €',pm:'3,00 €/mois',e:'-25 %'}];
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
  const it=o=>'<div class="prem-o" role="button" tabindex="0" data-prem-sel="'+o.m+'">'+
    '<b>'+o.m+' mois</b>'+(o.e?'<em>'+o.e+'</em>':'')+'<span>'+o.p+'</span><small>'+o.pm+(o.m>1?' · payé en une fois':'')+'</small></div>';
  popup('<div class="pop-ic big">👑</div><h3>PronoClub Premium</h3><ul class="prem-l"><li>🪙 <b>50 000 pièces offertes chaque jour</b></li><li>💎 <b>20 000 diamants offerts chaque jour</b></li><li>🚫 <b>Zéro publicité</b> sur tout le site</li><li>🔮 Analyse IA poussée de chaque match : score exact, mi-temps, buteurs, les deux marquent, +/− buts, corners, cartons, indice de confiance</li><li>🤖 Assistant IA inclus (30 questions par jour)</li><li>👑 Titre exclusif « Premium »</li></ul><div class="prem-val">Chaque mois : <b>1 500 000 🪙</b> + <b>600 000 💎</b> offerts</div>'+
    '<div class="prem-os">'+OFFRES.map(it).join('')+'</div><a class="prem-pay" id="premPay" target="_blank" rel="noopener" hidden></a><p class="prem-n">Paiement sécurisé par carte avec Stripe. Pas de renouvellement automatique : tu paies une seule fois pour la durée choisie. Les pièces et les paris restent virtuels. Un souci de paiement ? <a href="mailto:contact@prono-club.fr">contact@prono-club.fr</a></p>');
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
.prem-card{margin:0 0 16px;padding:16px;border-radius:16px;border:1px solid rgba(255,206,80,.55);background:linear-gradient(135deg,#2a2208,#0B1121 70%)}
.prem-h{font-weight:800;font-size:18px;color:#E9C46A;margin-bottom:4px}.prem-card p{margin:0 0 12px;color:var(--muted)}.prem-card p b{color:#fff}
.prem-go{width:100%;padding:12px;border:0;border-radius:12px;background:linear-gradient(135deg,#E9C46A,#FFB300);color:#1a1300;font-weight:800;font:inherit;font-weight:800;cursor:pointer}
.prem-l{list-style:none;padding:0;margin:0 0 12px;text-align:left}.prem-l li{padding:4px 0}
.prem-os{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.prem-o{position:relative;display:flex;flex-direction:column;gap:2px;padding:12px 8px;border-radius:12px;border:1px solid var(--line);background:#0B1121;color:#fff;text-decoration:none;cursor:pointer}
.prem-o.sel{border-color:#E9C46A;box-shadow:0 0 0 2px #E9C46A inset;background:#1d1a0c}
.prem-pay{display:block;margin-top:12px;padding:14px;border-radius:12px;background:#34E3A4;color:#070B16;font-weight:800;text-align:center;text-decoration:none;font-size:16px;cursor:pointer}
.prem-pay[hidden]{display:none}
.prem-o span{font-size:20px;font-weight:800;color:#E9C46A}.prem-o small{color:var(--muted);font-size:11px}
.prem-o em{position:absolute;top:6px;right:6px;font-style:normal;font-size:11px;font-weight:800;background:#34E3A4;color:#070B16;border-radius:10px;padding:1px 6px}
.prem-val{margin:0 0 12px;padding:8px;border-radius:10px;background:rgba(52,227,164,.12);color:#34E3A4;font-size:13px}.prem-val b{color:#fff}
.prem-n{font-size:11px;color:var(--muted);margin-top:10px}`;
document.head.appendChild(st);
let fait=0;const go=()=>{if(session&&!fait){fait=1;charger()}else if(!session)fait=0};
setInterval(go,2000);setTimeout(go,800);
addEventListener('visibilitychange',()=>{if(!document.hidden&&session)charger()});
setInterval(()=>{if(session&&actif()&&state.premJour!==today())quotidien()},60000);
})();
