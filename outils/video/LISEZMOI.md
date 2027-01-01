# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (vendredi 1er janvier 2027, vidéo de midi : « Ligne de départ », promotion intelligente : la Saison de janvier), 46,5 s, hymne de stade 124 bpm.
  Tout est compté en mesures (`B`=60/124, `BAR`=4 temps, `T(mesure, double-croche)`, 24 mesures). Accroche « LE N°1 ET TOI » + 2 pièces dorées « 0 » (`.coin`),
  « MÊME SCORE. », « 1ER JANVIER = NOUVELLE SAISON » (mesures 0-4) ; piste d'athlétisme en 3D (`#track`, `rotateX(24deg)`) à 4 couloirs (`.lane`, couloir `.me` = TOI)
  qui apparaissent un par un avec pion `.tok` et compteur `.cnt` à 0 (4-8), « TOUT LE MONDE À ZÉRO » (8-10) ; « À VOS MARQUES… » (10), « PRÊTS… » (11),
  « PARTEZ ! » + flash, pions et traits de vitesse `.spd` (12) ; vrais écrans `saison-janvier.png` (Classement > Saison de janvier, cadre sur les lots) (13-16)
  et `liste-leeds-everton.png` (liste des matchs, cadre sur les cotes) (16-19) ; appel « IDENTIFIE LE POTE QUE TU VAS DÉPASSER EN JANVIER » + pion TOI qui double
  TON POTE (19-22) ; fin logo (22+). Petit logo `#wm` en haut à gauche de 4 à 22. Captures : comme `captures.py`, puis dans la page
  `ui.tab='chat';ui.social='board';ui.boardMode='season';renderView()` pour l'écran Saison, et `scrollIntoView` sur la carte du match pour la liste.
  Logo `icon-512.png` (copie de `icons/icon-512.png`), polices `anton.woff2`, `sora.woff2`. Musique : `musique-depart.m4a` (faite par `musique-depart.py`),
  à renommer `musique.m4a` à côté de la page et de `rendu.py`. Garder `render(t)`. Rendu ~5 Mo, ~3 min.
  Le serveur Supabase n'est pas joignable depuis l'environnement cloud ; `captures.py` sert la liste des matchs à partir des pages prono/.
- DEUX VIDÉOS PAR JOUR depuis le 20 décembre 2026 : une vers midi (tâche de 11h55) et une vers 17 h (tâche de 16h55).
- LOGO : toujours prendre le logo actuel du site (`icons/icon-512.png`, ballon doré sur fond noir au 31/12/2026), jamais une ancienne copie
  (remarque de l'utilisateur du 18 décembre 2026 : l'ancien logo vert et blanc était apparu dans la vidéo).
- `presentation/` : vidéo de présentation de PronoClub du 22 décembre 2026 (23 s, phonk 130 bpm, style montage foot) : accroche
  « Tout le monde a un avis sur le foot. Ici, tu le prouves. », logo, 6 fonctions sur vrais écrans en cartes 3D (pièces, matchs, fiche,
  défis, tournois, bilan public), « Et le plus fou ? » puis pièce « 0 € misé. Jamais. », fin « Envoie ça à ton groupe de foot » + prono-club.fr.
  Page `page.html`, musique `musique-presentation.m4a` (faite par `musique-presentation.py`), à renommer `musique.m4a` à côté de `rendu.py`.
  Rendu lourd (grain) : réencoder ensuite (`-crf 21 -preset medium -maxrate 14M`) pour rester vers 18 Mo.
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
