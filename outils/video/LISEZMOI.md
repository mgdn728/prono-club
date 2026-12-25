# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (vendredi 25 décembre 2026, vidéo de midi : débat « La coupe des frissons du foot »), 39,1 s, drum & bass 172 bpm :
  enseigne au néon doré sur mur noir texturé (canvas fixe), néons qui clignotent à l'allumage (`ne`), éliminés en court-circuit avec étincelles (`dead`, `SP`) ;
  accroche « C'EST QUOI LE PLUS BEAU FRISSON DU FOOT ? » + « 8 candidats. 1 seul gagnant. », tableau de 8 cases (`R1`) qui s'allument en cascade,
  quarts (`QW` gagnants, raison `QR` sous le tableau), demi-finales (`R2`, `SW`, `SR`), finale laissée au spectateur (`F1`/`F2` numérotés 1 et 2,
  « LA FINALE, C'EST TOI QUI LA JOUES. », « Réponds 1 ou 2 en commentaire »), vrai onglet Noël `noel-onglet-1225.png` dans un téléphone néon avec
  la carte « Pronos spéciaux » entourée, puis la vraie fenêtre `pronos-speciaux.png` (recadrée sans le « Impossible de charger »), fin logo + prono-club.fr.
  Temps en mesures BAR=1,395 s : accroche 0-2, tableau 2, quarts 4-12 (un duel par 2 mesures, éliminé à +0,75), demies 13-17, finale 18-21,
  appli 21-25, fin 25-28, D=28 mesures. Logo `icon-512.png`, polices `anton.woff2`, `sora.woff2`. Musique : `musique-neon.m4a` (faite par
  `musique-neon.py`), à renommer `musique.m4a` à côté de la page et de `rendu.py`. Garder `render(t)`. Rendu ~10 Mo sans réencodage
  (compter ~5 min : lancer avec un délai de 10 min).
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
