/* Vérification de l'adresse e-mail par code à l'inscription */
(function(){
const FN=SB_URL+'/functions/v1/mails';
const V_ERR={code_faux:'Ce code n\'est pas le bon. Vérifie et réessaie.',code_expire:'Ce code a expiré : demande un nouveau code.',trop_essais:'Trop d\'essais : demande un nouveau code.',
  trop_vite:'Attends quelques secondes avant de redemander un code.',trop_envois:'Trop de codes envoyés aujourd\'hui. Réessaie demain ou écris à contact@prono-club.fr.',
  email_invalide:'Adresse e-mail invalide.',email_pris:'Cette adresse est déjà utilisée par un autre compte.',envoi:'L\'e-mail n\'a pas pu partir. Réessaie dans un instant.',session:'Session expirée, reconnecte-toi.'};
let tok=null,etat=null,email='',cd=0,cdT=null,envoye=0;
async function verifEtat(){
  if(!session||!session.token){tok=null;fermer();return}
  if(tok===session.token&&etat)return;tok=session.token;
  try{const r=await rpc('email_verif_etat',{p_token:session.token});etat=r;email=r.email||'';if(r.a_verifier)ouvrir()}
  catch(e){etat=null}}
function fermer(){const o=document.getElementById('evOv');if(o)o.remove();document.documentElement.classList.remove('ev-on')}
function masque(e){const m=/^(.)(.*)(@.*)$/.exec(e||'');return m?m[1]+'•'.repeat(Math.min(6,m[2].length))+m[3]:e}
function ouvrir(){
  if(document.getElementById('evOv'))return;
  const o=document.createElement('div');o.id='evOv';o.className='ev-ov';document.documentElement.classList.add('ev-on');
  o.innerHTML='<div class="ev-box" role="dialog" aria-modal="true" aria-labelledby="evT"><div class="ev-ic">✉️</div><h3 id="evT">Vérifie ton adresse e-mail</h3>'+
    '<p class="ev-p">Pour activer ton compte, entre le code à 6 chiffres envoyé à <b id="evMail">'+esc(masque(email))+'</b>.</p>'+
    '<form id="evF" class="ev-f" autocomplete="off"><input id="evCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" placeholder="••••••" aria-label="Code à 6 chiffres"><button class="pbtn" id="evOk" type="submit">Valider</button></form>'+
    '<div class="c-err" id="evErr"></div><div class="ev-links"><button type="button" id="evRe">Renvoyer le code</button><button type="button" id="evCh">Changer d\'adresse</button></div>'+
    '<form id="evChF" class="ev-ch" hidden><input id="evNew" type="email" placeholder="nouvelle@adresse.fr" autocomplete="email"><button class="pbtn" type="submit">Envoyer le code</button></form>'+
    '<p class="ev-n">Pense à regarder dans les <b>spams</b> ou « Promotions ». <button type="button" id="evOut">Se déconnecter</button></p></div>';
  document.body.appendChild(o);
  if(!envoye||Date.now()-envoye>10*60e3)envoyer();else majCd();
  setTimeout(()=>{const i=document.getElementById('evCode');if(i)i.focus()},300)}
function majCd(){const b=document.getElementById('evRe');if(!b)return;clearInterval(cdT);
  const t=()=>{const s=Math.ceil((cd-Date.now())/1000);if(s>0){b.disabled=true;b.textContent='Renvoyer le code ('+s+' s)'}else{b.disabled=false;b.textContent='Renvoyer le code';clearInterval(cdT)}};t();cdT=setInterval(t,1000)}
async function envoyer(nouv){
  const er=document.getElementById('evErr');if(er)er.textContent='';cd=Date.now()+45000;majCd();
  try{const r=await fetch(FN,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(nouv?{code:session.token,email:nouv}:{code:session.token})});const d=await r.json();
    if(d.ok){envoye=Date.now();if(d.email){email=d.email;const m=document.getElementById('evMail');if(m)m.textContent=masque(email)}toast('📨 Code envoyé à '+masque(email));return true}
    if(d.err==='deja_ok'){fini(true);return true}
    if(er)er.textContent=V_ERR[d.err]||'Impossible d\'envoyer le code pour le moment.';if(d.err!=='trop_vite'){cd=0;majCd()}return false}
  catch(e){if(er)er.textContent='Connexion impossible. Vérifie ton réseau.';cd=0;majCd();return false}}
async function valider(){
  const i=document.getElementById('evCode'),b=document.getElementById('evOk'),er=document.getElementById('evErr'),c=(i.value||'').replace(/\D/g,'');
  er.textContent='';if(c.length!==6){er.textContent='Le code fait 6 chiffres.';return}
  b.disabled=true;b.textContent='Vérification…';
  try{await rpc('email_verifier',{p_token:session.token,p_code:c});fini()}
  catch(e){er.textContent=V_ERR[e.code]||V_ERR[(e.message||'').match(/[a-z_]{4,20}/)?.[0]]||'Vérification impossible. Réessaie.';i.select()}
  b.disabled=false;b.textContent='Valider'}
function fini(silence){etat={a_verifier:false,email};fermer();if(!silence)celebrate('✅','Adresse vérifiée !','Ton compte est activé. Bon jeu sur PronoClub !')}
document.addEventListener('submit',e=>{
  if(e.target.id==='evF'){e.preventDefault();valider()}
  else if(e.target.id==='evChF'){e.preventDefault();const v=(document.getElementById('evNew').value||'').trim();if(!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v)){document.getElementById('evErr').textContent=V_ERR.email_invalide;return}
    envoyer(v).then(ok=>{if(ok){e.target.hidden=true;const c=document.getElementById('evCode');if(c){c.value='';c.focus()}}})}},true);
document.addEventListener('input',e=>{if(e.target.id==='evCode'){e.target.value=e.target.value.replace(/\D/g,'').slice(0,6);if(e.target.value.length===6)valider()}});
document.addEventListener('click',e=>{const t=e.target;if(!t.closest||!t.closest('#evOv'))return;
  if(t.id==='evRe')envoyer();else if(t.id==='evCh'){const f=document.getElementById('evChF');f.hidden=!f.hidden;if(!f.hidden)document.getElementById('evNew').focus()}
  else if(t.id==='evOut'){fermer();etat=null;tok=null;try{logout()}catch(_){}}},true);
setInterval(verifEtat,2000);setTimeout(verifEtat,700);
const st=document.createElement('style');st.textContent=`
.ev-ov{position:fixed;inset:0;z-index:9000;display:grid;place-items:center;padding:18px;background:rgba(7,6,6,.86);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
.ev-box{width:100%;max-width:380px;padding:24px 20px 18px;border-radius:22px;background:linear-gradient(180deg,#181818,#101010);border:1px solid rgba(255,255,255,.08);box-shadow:0 30px 80px rgba(0,0,0,.6);text-align:center;color:#fff}
.ev-ic{font-size:42px;line-height:1;margin-bottom:8px}.ev-box h3{margin:0 0 8px;font:800 20px/1.25 Archivo,Inter,sans-serif}
.ev-p{margin:0 0 14px;color:var(--muted,#A7A5A1);font-size:14px;line-height:1.5}.ev-p b{color:#fff;word-break:break-all}
.ev-f{display:flex;flex-direction:column;gap:10px}
#evCode{width:100%;box-sizing:border-box;padding:14px;border-radius:14px;border:1px solid rgba(255,255,255,.14);background:#080808;color:#fff;font:800 28px/1 Archivo,Inter,monospace;letter-spacing:12px;text-align:center;outline:none}
#evCode:focus{border-color:#E9C062;box-shadow:0 0 0 3px rgba(233,192,98,.2)}
.ev-links{display:flex;justify-content:center;gap:16px;margin:6px 0 4px}.ev-links button,.ev-n button{border:0;background:none;color:#E9C062;font:600 13px/1.3 Inter,sans-serif;cursor:pointer;padding:4px}
.ev-links button:disabled{color:var(--muted,#A7A5A1);cursor:default}
.ev-ch{display:flex;flex-direction:column;gap:8px;margin:8px 0}.ev-ch[hidden]{display:none}.ev-ch input{padding:12px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:#080808;color:#fff;font:inherit}
.ev-n{margin:12px 0 0;font-size:12px;color:var(--muted,#A7A5A1)}.ev-n b{color:#fff}.ev-n button{font-size:12px;color:#A7A5A1;text-decoration:underline}
html.ev-on body{overflow:hidden}`;
document.head.appendChild(st);
})();
