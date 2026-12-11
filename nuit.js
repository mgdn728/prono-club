/* Transitions douces entre les pages (glissement selon l'onglet) */
(function(){
const ORDER=['matchs','live','paris','bj','chat','boutique','profil'];
let last=null;
function key(){return (window.ui&&ui.tab||'')+'|'+(ui&&ui.social||'')+'|'+(ui&&ui.sport||'')}
const V=document.getElementById('view');if(!V)return;
new MutationObserver(()=>{
  const k=key();if(k===last)return;
  const prev=last;last=k;if(prev===null)return;
  const a=ORDER.indexOf(prev.split('|')[0]),b=ORDER.indexOf(k.split('|')[0]);
  V.style.setProperty('--nv-dx',(b>=0&&a>=0&&b<a?-18:18)+'px');
  V.classList.remove('nv-in');void V.offsetWidth;V.classList.add('nv-in');
}).observe(V,{childList:true});
last=key();
})();
