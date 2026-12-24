# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (jeudi 24 décembre 2026, vidéo du soir : actualité/records « Boxing Day 1963 »), 43,4 s, beat anglais années 60 à 116 bpm :
  style vieilles actualités de cinéma (faisceau de projecteur, grain sur canvas, scintillement, rayures, léger tremblement) ; accroche « 26 DÉCEMBRE 1963 »
  + « 10 MATCHS. 66 BUTS. », pellicule verticale (perforations) qui avance image par image : un score par image (`FR`), compteur de buts en bas,
  « 66 BUTS EN UNE JOURNÉE », rembobinage ◀◀ « DEUX JOURS PLUS TARD… », matchs retour avec l'ancien score barré (`RET`), « AU FOOT, RIEN N'EST ÉCRIT. »,
  vrai écran `bilan.png` (page bilan-pronostics.html, encadré 924 / 620 surligné) dans un téléphone doré, « 620 réussis / 304 ratés », appel
  « Combien de buts au total ? » sur les 7 matchs de Premier League du 26/12/2026, fin logo + prono-club.fr. Temps en mesures BAR=2,069 s :
  accroche 0-1,9, pellicule 2-7 (arrêts `STOP`), total 7, rembobinage 8, retours 9-12 (`RSTOP`), moralité 12, appli 13,6, appel 16, fin 19, D=21 mesures.
  Logo `icon-512.png`, polices `anton.woff2`, `sora.woff2`, `crimson-i.ttf`. Musique : `musique-boxing.m4a` (faite par `musique-boxing.py`),
  à renommer `musique.m4a` à côté de la page et de `rendu.py`. Garder `render(t)`. Le grain gonfle le fichier : réencoder
  (`-crf 24 -preset medium -maxrate 3.6M -bufsize 7M`) pour rester vers 20 Mo.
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
