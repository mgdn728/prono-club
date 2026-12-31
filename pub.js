/* Publicités Adsterra (31/12/2026) : seulement en bas des guides et des bilans, jamais dans le jeu ni dans le chat,
   jamais pour les abonnés Premium. Formats choisis : bannière « native » et bannière 320×50 (pas de popunder ni de Social Bar). */
(function () {
  var zone = document.getElementById('pubBas');
  if (!zone) return;
  try { // abonné Premium (état enregistré par l'appli sur cet appareil) : aucune pub
    var s = JSON.parse(localStorage.getItem('pronoclub_session') || 'null');
    var e = s && s.pseudo ? JSON.parse(localStorage.getItem('pronoclub_state_' + String(s.pseudo).toLowerCase()) || 'null') : null;
    if (e && (+e.premiumUntil || 0) > Date.now()) return;
  } catch (err) { /* stockage indisponible : on continue */ }
  zone.innerHTML = '<p class="pub-tit">Publicité</p><div id="container-793edd432db0f34d02c6a1aff119cede"></div><div class="pub-ban"></div>';
  var n = document.createElement('script');
  n.async = true; n.setAttribute('data-cfasync', 'false');
  n.src = 'https://bauval.org/21/793edd432db0f34d02c6a1aff119cede';
  zone.appendChild(n);
  window.atOptions = { key: '085abd3f4a642253b9ea71467f8ffd7a', format: 'iframe', height: 50, width: 320, params: {} };
  var b = document.createElement('script');
  b.setAttribute('data-cfasync', 'false');
  b.src = 'https://bauval.org/22/085abd3f4a642253b9ea71467f8ffd7a';
  zone.querySelector('.pub-ban').appendChild(b);
})();
