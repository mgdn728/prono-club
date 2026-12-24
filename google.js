/* Connexion / inscription avec Google (Supabase Auth, sans librairie) */
(function(){
const GSVG='<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
let jwt=null;
async function grpc(fn,args){
  const r=await fetch(SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'apikey':SB_KEY,'Authorization':'Bearer '+jwt,'Content-Type':'application/json'},body:JSON.stringify(args||{})});
  const t=await r.text();let d=null;try{d=t?JSON.parse(t):null}catch(e){}
  if(!r.ok){const e=new Error((d&&d.message)||('Erreur '+r.status));e.code=d&&d.message;throw e}
  return d;
}
function partir(){
  try{sessionStorage.setItem('pc_gmode',ui.authMode||'login')}catch(e){}
  location.href=SB_URL+'/auth/v1/authorize?provider=google&redirect_to='+encodeURIComponent(location.origin+'/');
}
// bouton sur l'écran de connexion / inscription
const oa=window.openAuth;
window.openAuth=function(){
  const r=oa.apply(this,arguments);
  const f=document.getElementById('authForm');
  if(f&&!document.getElementById('gBtn')){
    const d=document.createElement('div');d.className='g-wrap';
    d.innerHTML='<button type="button" id="gBtn" class="g-btn">'+GSVG+'<span>Continuer avec Google</span></button><div class="g-or"><span>ou</span></div>';
    f.parentNode.insertBefore(d,f);
  }
  return r;
};
document.addEventListener('click',e=>{if(e.target.closest('#gBtn')){e.preventDefault();partir()}});
// formulaire « choisis ton pseudo » / « relier mon compte »
function choix(msg){
  const par=lsGet('pc_parrain');
  $('#authBox').innerHTML='<div class="brand"><i>⚽</i>Prono<span>Club</span></div><p class="lead">Connecté avec Google ✅<br>Choisis ton pseudo pour terminer.</p>'+
   '<form id="gForm"><label for="gPseudo">Pseudo</label><input id="gPseudo" maxlength="20" required autocomplete="off"><div class="hint">3 à 20 caractères : lettres, chiffres, _ . -</div>'+
   '<label class="mail-ok"><input type="checkbox" id="gMail"> <span>J\'accepte de recevoir par e-mail les nouveautés, bonus et offres de PronoClub. Je peux me désabonner à tout moment.</span></label><div class="hint">En créant un compte, tu acceptes les <a href="conditions-utilisation.html" target="_blank">conditions d\'utilisation</a> et la <a href="confidentialite.html" target="_blank">politique de confidentialité</a>.</div>'+
   '<button class="btn" type="submit" id="gSub">Créer mon compte</button><div class="err" id="gErr">'+(msg?esc(msg):'')+'</div></form>'+
   '<details class="g-rel"><summary>J\'ai déjà un compte PronoClub</summary><form id="gLink"><label for="gLp">Pseudo</label><input id="gLp" required autocomplete="username"><label for="gLm">Mot de passe</label><input id="gLm" type="password" required autocomplete="current-password"><button class="btn" type="submit" id="gLs">Relier à Google</button><div class="hint">Ensuite, tu pourras te connecter avec Google.</div><div class="err" id="gLe"></div></form></details>'+
   '<button class="later" id="closeAuth">Annuler</button>';
  $('#authModal').classList.add('open');
  if(par)$('#gPseudo').setAttribute('data-par',par);
}
document.addEventListener('submit',async e=>{
  const id=e.target.id;if(id!=='gForm'&&id!=='gLink')return;
  e.preventDefault();
  const link=id==='gLink',btn=$(link?'#gLs':'#gSub'),er=$(link?'#gLe':'#gErr');btn.disabled=true;er.textContent='';
  try{
    let res;
    if(link)res=await grpc('google_relier',{p_pseudo:$('#gLp').value.trim(),p_mdp:$('#gLm').value});
    else{const par=lsGet('pc_parrain'),mo=!!$('#gMail').checked;res=await grpc('google_inscription',par?{p_pseudo:$('#gPseudo').value.trim(),p_parrain:par}:{p_pseudo:$('#gPseudo').value.trim()});lsSet('pc_parrain',null);
      try{await grpc('google_email',{p_token:res.token})}catch(e){}
      if(mo)try{await rpc('mail_consentement',{p_token:res.token,p_ok:true})}catch(e){}}
    jwt=null;closeAuth();await startSession(res);
  }catch(err){er.textContent=err.code==='google'?'La connexion Google a expiré : recommence.':(ERR[err.code]||'Impossible pour le moment. Réessaie.')}
  btn.disabled=false;
});
// retour de Google
async function retour(){
  const h=new URLSearchParams(location.hash.slice(1)),q=new URLSearchParams(window.__q0||location.search);
  const errG=h.get('error_description')||q.get('error_description');
  if(!h.get('access_token')&&!errG)return;
  history.replaceState(null,'',location.pathname+location.search.replace(/[?&](error|error_code|error_description)=[^&]*/g,''));
  if(errG){toast('Connexion Google annulée.');return}
  jwt=h.get('access_token');
  try{
    const res=await grpc('google_connexion');
    if(res&&res.token){jwt=null;closeAuth();await startSession(res);toast('Connecté avec Google ✅')}
    else choix();
  }catch(e){if(e.code==='banni')openAuth(ERR.banni);else toast('Connexion Google impossible pour le moment.')}
}
const st=document.createElement('style');st.textContent=`
.g-btn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:12px;border-radius:12px;border:1px solid #dadce0;background:#fff;color:#1f1f1f;font:inherit;font-weight:700;cursor:pointer}
.g-or{display:flex;align-items:center;gap:10px;margin:14px 0 4px;color:var(--muted);font-size:12px}.g-or::before,.g-or::after{content:"";flex:1;height:1px;background:var(--line)}
.g-wrap{margin:6px 0 4px}.g-rel{margin-top:14px}.g-rel summary{cursor:pointer;color:#34E3A4;font-size:14px}
#authBox .g-btn{background:#fff!important;color:#1f1f1f!important;border:1px solid #dadce0!important;box-shadow:none!important;background-image:none!important}
#authBox .g-btn span{color:#1f1f1f!important}
#authBox .g-wrap,#authBox .g-or,#authBox .g-rel,#authBox .g-rel summary{background:none!important;border:0!important;box-shadow:none!important;padding:0!important}
#authBox .g-or{padding:0!important;margin:14px 0 4px!important}`;
document.head.appendChild(st);
if(document.readyState==='complete')retour();else addEventListener('load',()=>setTimeout(retour,300));
})();
