/* Compte : mot de passe oublié, e-mail des anciens joueurs, réglage des e-mails */
(function(){
const FN=SB_URL+'/functions/v1/mails';
const RESET=new URLSearchParams(window.__q0||location.search).get('reset');
const okMail=e=>/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e);
const CASE='<label class="mail-ok"><input type="checkbox" id="cMail"> <span>J\'accepte de recevoir par e-mail les nouveautés, bonus et offres de PronoClub. Je peux me désabonner à tout moment.</span></label>';
const M_ERR={email_invalide:'Adresse e-mail invalide.',email_pris:'Cette adresse e-mail est déjà utilisée par un autre compte.',session:'Session expirée, reconnecte-toi.',lien_expire:'Ce lien a expiré ou a déjà servi. Refais une demande de mot de passe oublié.',mdp_court:'Le mot de passe doit faire au moins 6 caractères.'};
const fermer=()=>{try{popQ.length=0}catch(e){}closePop()};

// ---------- 1. Mot de passe oublié
const oa=window.openAuth;
window.openAuth=function(){
  const r=oa.apply(this,arguments);
  const f=document.getElementById('authForm');
  if(f&&ui.authMode!=='signup'&&!document.getElementById('mdpOubli')){
    const a=document.createElement('button');a.type='button';a.id='mdpOubli';a.className='mdp-oubli';a.textContent='Mot de passe oublié ?';
    const sub=document.getElementById('authSubmit');(sub&&sub.parentNode===f?f.insertBefore(a,sub):f.appendChild(a));
  }
  return r;
};
function oubli(){
  closeAuth();
  popup('<div class="pop-ic big">🔑</div><h3>Mot de passe oublié</h3><p>Entre l\'adresse e-mail de ton compte : nous t\'envoyons un lien pour choisir un nouveau mot de passe.</p>'+
   '<form id="oubliF" class="c-form"><input id="oubliE" type="email" placeholder="ton@email.fr" autocomplete="email" required><button class="pbtn" type="submit" id="oubliB">Recevoir le lien</button><div class="c-err" id="oubliErr"></div></form>'+
   '<p class="c-note">Tu n\'as pas ajouté d\'e-mail à ton compte ? Écris-nous à <a href="mailto:contact@prono-club.fr">contact@prono-club.fr</a> avec ton pseudo.</p>');
}
async function oubliEnvoyer(){
  const e=($('#oubliE').value||'').trim(),b=$('#oubliB'),er=$('#oubliErr');er.textContent='';
  if(!okMail(e)){er.textContent=M_ERR.email_invalide;return}
  b.disabled=true;b.textContent='Envoi…';
  try{const r=await fetch(FN,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reset:e})});if(!r.ok)throw 0;
    $('#popBox').innerHTML='<div class="pop-ic big">📬</div><h3>Regarde tes e-mails</h3><p>Si un compte PronoClub utilise <b>'+esc(e)+'</b>, tu vas recevoir un lien dans quelques minutes. Pense à regarder dans les <b>spams</b>.</p><p class="c-note">Le lien marche pendant 1 heure.</p><div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>';
  }catch(_){er.textContent='Envoi impossible pour le moment. Réessaie dans quelques minutes.';b.disabled=false;b.textContent='Recevoir le lien'}
}
function nouveauMdp(jeton){
  popup('<div class="pop-ic big">🔐</div><h3>Nouveau mot de passe</h3><p>Choisis ton nouveau mot de passe (6 caractères minimum).</p>'+
   '<form id="resetF" class="c-form" data-j="'+esc(jeton)+'"><input id="resetM" type="password" autocomplete="new-password" placeholder="Nouveau mot de passe" required minlength="6"><input id="resetM2" type="password" autocomplete="new-password" placeholder="Confirme le mot de passe" required minlength="6"><button class="pbtn" type="submit" id="resetB">Enregistrer</button><div class="c-err" id="resetErr"></div></form>');
}
async function resetEnvoyer(f){
  const m=$('#resetM').value,m2=$('#resetM2').value,b=$('#resetB'),er=$('#resetErr');er.textContent='';
  if(m.length<6){er.textContent=M_ERR.mdp_court;return}
  if(m!==m2){er.textContent='Les deux mots de passe ne sont pas pareils.';return}
  b.disabled=true;
  try{const res=await rpc('mdp_reinitialiser',{p_jeton:f.dataset.j,p_mdp:m});fermer();await startSession(res);toast('Mot de passe changé ✅ Tu es connecté.')}
  catch(e){er.textContent=M_ERR[e.code]||'Impossible pour le moment. Réessaie.';b.disabled=false}
}

// ---------- 2. E-mail des anciens joueurs (+5 000 pièces)
const askKey=()=>'pc_mailask_'+String(session&&session.pseudo||'').toLowerCase();
async function demanderEmail(force){
  if(!session)return;
  // pas pendant les premières minutes d'un nouveau joueur : on lui demande quand il a déjà joué un peu
  if(!force&&(state.bets||[]).length<3)return;
  if(!force){const t=+lsGet(askKey())||0;if(Date.now()-t<3*864e5)return}
  let r;try{r=await rpc('mon_email',{p_token:session.token})}catch(e){return}
  if(!r||r.email){if(r&&r.email)lsSet(askKey(),String(Date.now()+3650*864e5));return}
  lsSet(askKey(),String(Date.now()));
  popup('<div class="pop-ic big">✉️</div><h3>Sécurise ton compte</h3><p>Ajoute ton adresse e-mail : tu pourras <b>récupérer ton compte</b> si tu oublies ton mot de passe, et te connecter avec ton e-mail.</p><p><b>🎁 +5 000 pièces offertes</b> en l\'ajoutant !</p>'+
   '<form id="addMailF" class="c-form"><input id="addMailE" type="email" placeholder="ton@email.fr" autocomplete="email" required>'+CASE+'<button class="pbtn" type="submit" id="addMailB">Ajouter mon e-mail</button><div class="c-err" id="addMailErr"></div></form><button class="c-later" data-popclose="1">Plus tard</button>');
}
async function ajouterEmail(){
  const e=($('#addMailE').value||'').trim(),mo=!!($('#cMail')&&$('#cMail').checked),b=$('#addMailB'),er=$('#addMailErr');er.textContent='';
  if(!okMail(e)){er.textContent=M_ERR.email_invalide;return}
  b.disabled=true;
  try{const r=await rpc('email_ajouter',{p_token:session.token,p_email:e,p_mail_ok:mo});lsSet(askKey(),String(Date.now()+3650*864e5));fermer();
    toast('E-mail ajouté ✅');if(r&&r.bonus>0&&typeof claimBonus==='function')setTimeout(claimBonus,400)}
  catch(err){er.textContent=M_ERR[err.code]||'Impossible pour le moment. Réessaie.';b.disabled=false}
}

// ---------- 3. Réglage des e-mails (profil)
window.mailsProfil=async function(){
  if(!session)return;
  let r;try{r=await rpc('mon_email',{p_token:session.token})}catch(e){toast('Impossible pour le moment.');return}
  if(!r||!r.email){demanderEmail(true);return}
  popup('<div class="pop-ic big">✉️</div><h3>E-mail et newsletter</h3><p>Ton e-mail : <b>'+esc(r.email)+'</b></p>'+
   '<label class="c-switch"><input type="checkbox" id="mailTog"'+(r.mail_ok?' checked':'')+'><span>Recevoir les nouveautés, bonus, récap du week-end et offres de PronoClub</span></label>'+
   '<p class="c-note">Les e-mails liés à ton compte (mot de passe oublié…) restent envoyés. Pour changer d\'adresse, écris à <a href="mailto:contact@prono-club.fr">contact@prono-club.fr</a>.</p><div class="pop-btns"><button class="pbtn" data-popclose="1">Fermer</button></div>');
};
async function basculer(cb){
  cb.disabled=true;
  try{await rpc('mail_consentement',{p_token:session.token,p_ok:cb.checked});toast(cb.checked?'Abonné aux e-mails ✅':'Tu ne recevras plus nos e-mails d\'actualité.')}
  catch(e){cb.checked=!cb.checked;toast('Impossible pour le moment.')}
  cb.disabled=false;
}

// ---------- événements
document.addEventListener('click',e=>{if(e.target.closest('#mdpOubli')){e.preventDefault();oubli()}});
document.addEventListener('change',e=>{if(e.target.id==='mailTog')basculer(e.target)});
document.addEventListener('submit',e=>{
  const id=e.target.id;if(!['oubliF','resetF','addMailF'].includes(id))return;e.preventDefault();
  if(id==='oubliF')oubliEnvoyer();else if(id==='resetF')resetEnvoyer(e.target);else ajouterEmail();
});
const st=document.createElement('style');st.textContent=`
.mdp-oubli{display:block;margin:8px 0 2px auto;background:none;border:0;color:#34E3A4;font:inherit;font-size:13px;cursor:pointer;padding:0}
#authBox .mdp-oubli{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;width:auto!important}
.c-form{display:flex;flex-direction:column;gap:10px;margin-top:10px;text-align:left}
.c-form input[type=email],.c-form input[type=password]{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid var(--line);background:#070B16;color:#fff;font:inherit}
.c-err{color:#ff6b6b;font-size:13px;min-height:1em}.c-note{font-size:12px;color:var(--muted)}.c-note a{color:#34E3A4}
.c-later{background:none;border:0;color:var(--muted);text-decoration:underline;font:inherit;cursor:pointer;margin-top:6px}
#popBox .mail-ok,.c-switch{display:flex;gap:8px;align-items:flex-start;font-size:13px;color:var(--muted);text-align:left;cursor:pointer;margin:8px 0}
#popBox .mail-ok input,.c-switch input{width:18px;height:18px;margin:2px 0 0;flex:none;accent-color:#34E3A4}`;
document.head.appendChild(st);

// ---------- démarrage
function demarrer(){
  const j=RESET;
  if(j&&/^[0-9a-f-]{36}$/i.test(j)){if(location.search.includes('reset='))history.replaceState(null,'',location.pathname);setTimeout(()=>nouveauMdp(j),600);return}
  let n=0;const t=setInterval(()=>{n++;if(session&&typeof synced!=='undefined'&&synced){clearInterval(t);setTimeout(()=>demanderEmail(false),6000)}else if(n>60)clearInterval(t)},1000);
}
if(document.readyState==='complete')demarrer();else addEventListener('load',demarrer);
})();
