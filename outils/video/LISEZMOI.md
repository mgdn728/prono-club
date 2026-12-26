# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (samedi 26 décembre 2026, vidéo du soir : quiz « Plus ou moins ? »), 47,8 s, tech-house 128 bpm :
  fond noir avec lignes dorées (canvas) qui filent vers le haut après un PLUS et vers le bas après un MOINS (`pos`), accroche
  « TU FAIS 5 SUR 5 ? » + « PLUS / OU / MOINS ? » qui claquent, puis jeu en cartes empilées (`Q` : nom, libellé, valeur, icône SVG
  maison `ICON`, petit fait) : carte de référence en haut, nouvelle carte en bas avec « Plus ou moins que X ? », boutons PLUS ▲ / MOINS ▼
  qui clignotent pendant le compte 3-2-1 (temps 2-3-4 de la 2e mesure), révélation sur le 1er temps (chiffre qui défile, jauge, étiquette,
  pastille de série `#dots`), badge ▲▼ qui tourne ; « ALORS, TA SÉRIE ? » ; vraie page du guide « Plus ou moins de buts »
  (`guide-plus-moins.png`, cadre doré sur le titre) dans un téléphone + vraie carte d'accueil `accueil-pieces.png` ; fin logo + prono-club.fr.
  Temps en mesures BAR=1,875 s : intro 0-2, Messi 2, questions à 3, 6, 9, 12, 15 (3 mesures chacune, révélation à +2), série 18-20,
  appli 20-23, fin 23-25,5, D=25,5 mesures. Logo `icon-512.png`, polices `anton.woff2`, `sora.woff2`. Musique : `musique-plusmoins.m4a`
  (faite par `musique-plusmoins.py`), à renommer `musique.m4a` à côté de la page et de `rendu.py`. Garder `render(t)`. Rendu ~8 Mo, ~4 min.
  Les captures d'écran de l'appli : le serveur Supabase n'est pas joignable depuis l'environnement cloud (liste des matchs vide),
  d'où les pages du site (guides) ou la carte d'accueil.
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
