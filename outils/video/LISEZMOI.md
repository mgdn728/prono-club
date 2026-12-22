# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (mardi 22 décembre 2026, vidéo de midi : humour « Le dictionnaire du supporter de mauvaise foi »), 38,4 s à 144 bpm :
  livre noir et or (couverture dorée qui s'ouvre, pages tournées en 3D, onglets-lettres dorés), 4 définitions drôles (tableau `ENT` :
  mot, phonétique, définition tapée puis chute surlignée en or à +5 temps), 5e définition « PRONOSTIC » + tampon « CONTRAIRE : MAUVAISE FOI »,
  vrai coupon de l'appli en planche « Fig. 1 » (`coupon-sporting.png`, cadre doré sur « Les diamants comptent pour le classement »),
  fin « Identifie ton pote le plus de mauvaise foi » + ta définition en commentaire, logo + prono-club.fr.
  Logo `icon-512.png`, polices `anton.woff2`, `sora.woff2`, `crimson.ttf`, `crimson-i.ttf`, `crimson-sbi.ttf` (Crimson Text, définitions).
  Musique : `musique-dico.m4a` (faite par `musique-dico.py`, temps recalculés depuis B, E0, ES de la page),
  à renommer `musique.m4a` à côté de la page et de `rendu.py`. Garder `render(t)`.
- DEUX VIDÉOS PAR JOUR depuis le 20 décembre 2026 : une vers midi (tâche de 11h55) et une vers 17 h (tâche de 16h55).
- LOGO : toujours prendre le logo actuel du site (`icons/icon-512.png`, ballon vert sur fond bleu nuit), jamais une ancienne copie
  (remarque de l'utilisateur du 18 décembre 2026 : l'ancien logo vert et blanc était apparu dans la vidéo).
- `modele-classique.html` : ancien format noir & or en 5 scènes (accroche, bilan, match du jour, combiné, appel à l'action), avec `musique.m4a`.
- PAS de voix off (décision du 9 décembre 2026 : la voix de synthèse faisait fuir les spectateurs). Musique seule :
  le texte à l'écran doit se suffire à lui-même. Régler la ligne `const D=..., S=[...]` pour ~30 s (5-6,5 s par scène).
  `voix.py` et `voix/` restent dans le dépôt mais ne servent plus ; ne pas laisser de `voix.wav` à côté de la page.
- `rendu.py` : `python3 rendu.py page.html apercu 2.5 8 14 19` (images de contrôle) puis
  `python3 rendu.py page.html video sortie.mp4` (vidéo + `musique.m4a`).
- Données : uniquement celles du site (pronostics-du-jour.html, prono/*.html : cotes, forme, classement, « Notre pronostic »,
  section « Les résultats d'hier » pour le bilan). Ne rien inventer.
- Publication : copier la vidéo dans `videos/pronos-AAAA-MM-JJ.mp4`, pousser sur main, attendre le déploiement (~1-2 min),
  puis Buffer `create_post` (canal Instagram « pronoclub_ », type reel, shouldShareToFeed true, schedulingType automatic, mode shareNow)
  avec l'URL https://prono-club.fr/videos/pronos-AAAA-MM-JJ.mp4 — uniquement après le « oui » de l'utilisateur.
- Supprimer de `videos/` les fichiers de plus de 7 jours.
- FORMATS À ALTERNER (demande de l'utilisateur du 15 décembre 2026 : les vidéos se ressemblaient trop) : voir `historique.md`,
  jamais deux fois le même de suite, et une musique originale différente à chaque vidéo (`musique-exemple.py`).
- `captures.py` : captures de la vraie appli pour l'aperçu de fin. Ne pas montrer les mini-jeux de casino.
