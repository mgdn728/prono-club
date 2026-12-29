# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (mardi 29 décembre 2026, vidéo de midi : « Tes résolutions de supporter 2027 », humour), 36 s, ska 160 bpm :
  fond noir avec confettis dorés (`#conf`) et grand « 2027 » en filigrane (`#an`) ; éphéméride (`#cal`, page `#under` + 4 pages volantes
  `.fly` qui s'arrachent vers la gauche, tableaux `FT` = instants, `DT` = dates) ; accroche « TES RÉSOLUTIONS DE SUPPORTER 2027 » +
  « Elles tiendront pas une semaine. On vérifie. » ; 4 résolutions (tableau `R` : début, instant du tampon, texte, tampon, raison) écrites
  de gauche à droite, tampon doré « CRAQUÉE » / « JAMAIS COMMENCÉE » (`#tampon`) avec secousse ; coupure « UNE SEULE TIENT TOUTE L'ANNÉE. »
  + « Arrêter de parler. Commencer à prouver. » ; téléphone avec vrais écrans Prono Express (`express-carte.png`, `express-glisse.png`,
  `express-coupon.png`, cadre `#hl` sur la cote puis sur le compteur du coupon) ; question « Ta résolution qui tiendra pas 3 jours ? » ; fin logo.
  Temps (s) : accroche 0-3, résolutions 3 / 7,5 / 12 / 16,5 (tampons à 6 / 10,5 / 15 / 19,5), coupure 21-24, appli 24-30, question 30-33, fin 33-36.
  Captures Prono Express : ouvrir l'appli comme `captures.py`, puis `pxOpen('foot')` et glisser la carte à la souris (Playwright `mouse`).
  Logo `icon-512.png`, polices `anton.woff2`, `sora.woff2`, `crimson-i.ttf`, `crimson-sbi.ttf`. Musique : `musique-resolutions.m4a`
  (faite par `musique-resolutions.py`), à renommer `musique.m4a` à côté de la page et de `rendu.py`. Garder `render(t)`. Rendu ~7 Mo, ~1 min 50.
  Le serveur Supabase n'est pas joignable depuis l'environnement cloud ; `captures.py` sert la liste des matchs à partir des pages prono/.
- DEUX VIDÉOS PAR JOUR depuis le 20 décembre 2026 : une vers midi (tâche de 11h55) et une vers 17 h (tâche de 16h55).
- LOGO : toujours prendre le logo actuel du site (`icons/icon-512.png`, ballon vert sur fond bleu nuit), jamais une ancienne copie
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
