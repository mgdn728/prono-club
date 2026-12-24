# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (jeudi 24 décembre 2026, vidéo de midi : humour « Ce soir, à table… », le repas de Noël du fan de foot), 37,5 s, valse 3/4 à 168 bpm :
  nappe noire vue du dessus, chemin de table doré, bougies qui vacillent, brins de sapin ; accroche « CE SOIR, À TABLE » + « il y aura forcément… » + « Lequel est dans ta famille ? »,
  5 invités (tonton, mamie, cousin, beau-frère, toi) : la caméra glisse d'une assiette à l'autre, nom en Anton doré, phrase « servie » dans l'assiette (Crimson italique
  `crimson-sbi.ttf`), étiquette « SPÉCIALITÉ » ; bascule « Bref. Chacun a raison. / Sauf que cette année… / ON VÉRIFIE. » (éclair doré), vrais écrans de l'appli
  `l1.png` (Social → Ligues entre potes, sans compte) et `h1.png` (accueil : 20 000 pièces offertes) dans un téléphone avec cadre doré, « TA FAMILLE, C'EST LE N° COMBIEN ? »
  + ronds 1-5, « Envoie ça au groupe de la famille », fin logo + prono-club.fr. Textes dans `INV` (en haut du script). Temps en mesures B=1,071 s : accroche 0-3B,
  invité k à 3B+4Bk (nom +0, phrase +B, spécialité +2B), bascule 23B, appli 25B, appel 29B, fin 32B, D=35B.
  Logo `icon-512.png`, polices `anton.woff2`, `sora.woff2`, `crimson-sbi.ttf`. Musique : `musique-reveillon.m4a` (faite par `musique-reveillon.py`),
  à renommer `musique.m4a` à côté de la page et de `rendu.py`. Garder `render(t)`.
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
