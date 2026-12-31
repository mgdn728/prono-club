/* PronoClub — Bonus du Nouvel An 2027 : panneau d'entrée, minuteur et retour à la normale.
   Les règles (heures, ×356, cote des paris) sont dans js/01-base.js (nxMul, nxPose) et supabase-nouvel-an.sql.
   Hors de la soirée du 31/12/2026, ce fichier ne fait rien. Il pourra être supprimé ensuite avec bonus.css. */
(function(){
  if(typeof nxNow!=='function'||nxNow()>=NX_FIN+24*36e5)return; // marge : un téléphone mal réglé attend l'heure du serveur
  const D=document,deux=n=>String(n).padStart(2,'0');
  const phase=()=>{const t=nxNow();return t<NX_DEB?0:t<NX_FIN?1:2};
  const reste=()=>{const s=Math.max(0,Math.ceil(((phase()?NX_FIN:NX_DEB)-nxNow())/1000)),h=Math.floor(s/3600);return (h?h+':':'')+deux(Math.floor(s%3600/60))+':'+deux(s%60)};
  let ph=phase(),bar=null,pan=null;

  /* ---------- heure du serveur : tout le monde démarre à la même seconde, même si le téléphone est mal réglé ---------- */
  async function heure(){
    try{const a=Date.now(),r=await rpc('live_liste',{}),b=Date.now();if(r&&r.now>1e12&&b-a<4000)NX_OFF=Math.round(r.now-(a+b)/2)}catch(e){}
    pas()}

  /* ---------- barre du haut ---------- */
  function barre(){
    const h=D.querySelector('header');if(!h)return;
    if(!bar){bar=D.createElement('button');bar.type='button';bar.className='nya-bar';bar.setAttribute('aria-label','Bonus du Nouvel An');bar.addEventListener('click',()=>panneau(true));h.appendChild(bar)}
    bar.classList.toggle('on',ph===1);
    bar.innerHTML='<span>'+(ph?'Cotes ×356 : encore':'Cotes ×356 dans')+'</span> <b data-nxt>'+reste()+'</b>'}

  /* ---------- panneau à l'entrée ---------- */
  const vu=()=>'pc_nx_'+ph;
  function corps(){
    return '<div class="nya-c"><button class="nya-x" data-nxf="1" aria-label="Fermer">×</button><p class="nya-k">BONUS DU NOUVEL AN</p>'+
      '<p class="nya-t">Toutes les cotes</p><p class="nya-m" aria-label="fois 356">×356</p><p class="nya-h">De 00h00 à 00h05, heure de Paris</p>'+
      '<div class="nya-d"><small>'+(ph?'C\'est parti ! Fin du bonus dans':'Le bonus commence dans')+'</small><b data-nxt role="timer">'+reste()+'</b></div>'+
      '<p class="nya-p">'+(ph?'Valide ton coupon avant la fin du minuteur : après, les cotes redeviennent normales.':'Prépare ton coupon maintenant et valide-le après minuit : seuls les paris validés pendant ces 5 minutes ont le bonus.')+'</p>'+
      '<button class="nya-go" data-nxf="2">'+(ph?'Parier maintenant':'Préparer mon coupon')+'</button><p class="nya-l">Jeu gratuit, sans argent réel.</p></div>'}
  function panneau(force){
    if(pan||ph>1)return;
    try{if(!force&&sessionStorage.getItem(vu()))return}catch(e){}
    pan=D.createElement('div');pan.className='nya-pan'+(ph?' on':'');pan.setAttribute('role','dialog');pan.setAttribute('aria-modal','true');pan.setAttribute('aria-label','Bonus du Nouvel An');
    pan.innerHTML=corps();D.body.appendChild(pan);
    pan.addEventListener('click',e=>{const b=e.target.closest('[data-nxf]');if(!b&&e.target!==pan)return;fermer();
      if(b&&b.dataset.nxf==='2')try{closePop();ui.tab='matchs';renderAll();const v=D.querySelector('#heroC [data-v4="matchs"]');if(v)v.click();else D.getElementById('view').scrollIntoView({block:'start'})}catch(_){}});
    try{pan.querySelector('.nya-go').focus({preventScroll:true})}catch(e){}}
  function fermer(){if(!pan)return;try{sessionStorage.setItem(vu(),'1')}catch(e){}pan.remove();pan=null}
  D.addEventListener('keydown',e=>{if(e.key==='Escape'&&pan){e.stopPropagation();fermer()}},true);

  /* ---------- minuit pile, puis 00h05 pile ---------- */
  function eclair(){const f=D.createElement('div');f.className='nya-fx';f.setAttribute('role','status');f.innerHTML='<b>BONNE ANNÉE 2027</b><span>×356</span><small>Toutes les cotes sont ×356</small>';D.body.appendChild(f);setTimeout(()=>f.remove(),2600)}
  function bascule(){
    const a=D.activeElement,k=a&&a.dataset?a.dataset.stake:undefined;
    try{tick(false);renderAll()}catch(e){}
    if(k!==undefined){const i=[...D.querySelectorAll('[data-stake]')].find(x=>x.dataset.stake===k);if(i)i.focus({preventScroll:true})}
    dispatchEvent(new Event('pc:bonus'))}
  function pas(){
    const p=phase();D.documentElement.classList.toggle('nya-on',p===1);
    if(p!==ph){const de=ph;ph=p;bascule();
      if(p===1){barre();if(pan){pan.classList.add('on');pan.innerHTML=corps()}else eclair()}
      else if(p===2){fermer();if(bar){bar.remove();bar=null}if(de===1)try{toast('⏱ Le bonus ×356 est terminé : les cotes sont revenues à la normale.',6000)}catch(e){}}
      else{barre();panneau()}}
    if(ph<2){const t=reste();D.querySelectorAll('[data-nxt]').forEach(e=>{if(e.textContent!==t)e.textContent=t})}}
  // un réveil réglé pile sur la prochaine seconde (et sur le changement de phase)
  (function boucle(){pas();if(ph>1&&nxNow()>NX_FIN+36e5)return;setTimeout(boucle,ph>1?5000:Math.max(20,1000-((nxNow()%1000)+1000)%1000+5))})();
  if(ph<2)barre();
  heure();setTimeout(heure,8000);
  const av=NX_DEB-nxNow()-45e3;if(av>0)setTimeout(heure,av+Math.random()*20e3); // dernière mise à l'heure juste avant minuit
  D.addEventListener('visibilitychange',()=>{if(D.visibilityState==='visible'){pas();if(ph<2)heure()}});
  if(window.__sp0||!D.getElementById('splash'))panneau();else{addEventListener('pc:pret',()=>panneau(),{once:true});setTimeout(()=>panneau(),5000)}
})();
