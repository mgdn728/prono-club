/* Publicités Adsterra (bannières uniquement, enfermées dans un cadre). Pour tout enlever : supprimer les lignes marquées <!--AT--> et ce fichier. */
(function(){
if(window.__atOn)return;window.__atOn=1;
// 16/12/2026 : TOUTES les pubs Adsterra sont coupées à la demande du propriétaire (zones invisibles, redirections vers des sites pour adultes).
return;
// abonnés Premium : aucune publicité
try{if(+localStorage.getItem('pc_noads')>Date.now())return}catch(e){}
const B={d:{k:'f0de5674685082a4f25baba5635dfc6a',w:728,h:90},m:{k:'085abd3f4a642253b9ea71467f8ffd7a',w:320,h:50}};
const NAT='793edd432db0f34d02c6a1aff119cede',SB='b8a2134e8377113f369107b13a07466f',H='https://bauval.org/';
function banner(el){
  const c=innerWidth>=760?B.d:B.m;
  const f=document.createElement('iframe');
  f.width=c.w;f.height=c.h;f.title='Publicité';f.setAttribute('scrolling','no');f.loading='lazy';
  // bac à sable : la pub reste enfermée dans son cadre (pas de zone invisible, pas de redirection de la page)
  f.setAttribute('sandbox','allow-scripts allow-popups allow-popups-to-escape-sandbox');
  f.style.cssText='border:0;display:block;margin:0 auto;max-width:100%;overflow:hidden';
  f.srcdoc='<!doctype html><html><head><base target="_blank"></head><body style="margin:0;overflow:hidden"><script>atOptions={key:"'+c.k+'",format:"iframe",height:'+c.h+',width:'+c.w+',params:{}}<\/script><script src="'+H+'22/'+c.k+'"><\/script></body></html>';
  el.appendChild(f);el.classList.add('at-on');
}
function native(el){
  const d=document.createElement('div');d.id='container-'+NAT;el.appendChild(d);el.classList.add('at-on');
  const s=document.createElement('script');s.async=true;s.setAttribute('data-cfasync','false');s.src=H+'21/'+NAT;document.body.appendChild(s);
}
function go(){
  document.querySelectorAll('[data-at="b"]').forEach(banner);
  // Pub native SUPPRIMÉE (16/12/2026) : son script tournait dans la page et posait une zone invisible au milieu du chat.
  // Social bar SUPPRIMÉE (15/12/2026) : elle posait des zones invisibles qui volaient les clics (ex. case du chat) et menait vers des sites pour adultes.
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
