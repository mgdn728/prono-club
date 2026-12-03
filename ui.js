/* PronoClub — transitions de pages et petites animations (décembre 2026) */
(function(){
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  var view=document.getElementById('view');
  if(!view||typeof window.renderView!=='function')return;

  /* Transition quand on change de page (onglet) ou de sous-onglet.
     Les rafraîchissements automatiques (scores en direct…) ne rejouent rien. */
  function key(){try{return [ui.tab,ui.tab==='chat'?ui.social:'',ui.tab==='bj'?ui.bjView:'',ui.tab==='paris'?ui.betFilter:''].join('|')}catch(e){return ''}}
  var last=key(),timer=null;
  function play(cls){
    if(reduce)return;
    view.classList.remove('pg-in','sub-in');
    void view.offsetWidth;
    view.classList.add(cls);
    clearTimeout(timer);
    timer=setTimeout(function(){view.classList.remove('pg-in','sub-in')},650);
  }
  var orig=window.renderView;
  window.renderView=function(){
    var r=orig.apply(this,arguments);
    var k=key();
    if(k!==last){
      var samePage=k.split('|')[0]===last.split('|')[0];
      last=k;
      play(samePage?'sub-in':'pg-in');
    }
    return r;
  };

  /* Petit rebond du solde quand les pièces ou les diamants changent */
  function watch(id){
    var el=document.getElementById(id);if(!el||!window.MutationObserver)return;
    var pill=el.closest('.pill'),prev=el.textContent;
    new MutationObserver(function(){
      if(el.textContent===prev)return;prev=el.textContent;
      if(reduce||!pill)return;
      pill.classList.remove('bump');void pill.offsetWidth;pill.classList.add('bump');
    }).observe(el,{childList:true,characterData:true,subtree:true});
  }
  watch('coins');watch('dias');
})();
