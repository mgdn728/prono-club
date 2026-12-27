# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (dimanche 27 décembre 2026, vidéo de midi : « Boxing Day 2026 : le tube à buts »), 36,2 s, nu-disco 126 bpm :
  fond noir avec grand ballon doré en filigrane qui tourne et faisceaux de projecteurs (canvas), tube de verre à droite (`#tube`) avec
  trait « EN 1963 : 66 BUTS » qui pulse en haut et compteur « EN 2026 » en bas ; accroche « BOXING DAY 2026 » + « ET CETTE ANNÉE ? »,
  puis 7 résultats (`M` : début et durée en mesures, équipes, score, note facultative) en grande carte « ? – ? » qui se révèle,
  ballons dorés (`.ball`) qui tombent un par temps (`DROPS`), carte qui tremble sur un 0-0, scores qui s'empilent en liste en haut à gauche ;
  verdict « 14 BUTS. », « 52 de moins qu'en 1963 », « ET TOI, T'AVAIS DIT COMBIEN ? » ; « AUJOURD'HUI » (3 lignes heure + match) et
  « COMBIEN DE BUTS AU TOTAL ? » ; vrai écran onglet Noël `noel-onglet-1225.png` dans un téléphone avec cadre doré sur la carte
  Tournoi de Noël (`#hl`, image large de 584 px dans le téléphone) ; fin logo + prono-club.fr.
  Temps en mesures BAR=240/126 s : accroche 0-2, résultats 2-10,5, verdict 10,5-12,5, aujourd'hui 12,5-15, appli 15-17, fin 17-19, D=19 mesures.
  Logo `icon-512.png`, polices `anton.woff2`, `sora.woff2`. Musique : `musique-tube.m4a` (faite par `musique-tube.py`), à renommer
  `musique.m4a` à côté de la page et de `rendu.py`. Garder `render(t)`. Rendu ~7,7 Mo, ~1 min 30.
  Les captures d'écran de l'appli : le serveur Supabase n'est pas joignable depuis l'environnement cloud (liste des matchs vide),
  d'où les vrais écrans déjà enregistrés ou les pages du site. Au 27/12/2026, les pages de pronos et data/bilan.json étaient
  bloquées au 20/12 : ne pas montrer de pronos ou de cotes périmés.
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
