# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (mercredi 30 décembre 2026, vidéo de midi : « Le quiz 2026 », quiz), 41,6 s, big beat 115,4 bpm.
  Tout est compté en noires (`B`=60/115,4) : écran géant de stade, fond noir à grille de points dorés (`#grid`), balayage (`#scan`),
  textes en points lumineux (classe `.led`, masque à points) qui apparaissent ligne par ligne (`wipe`) ; barre Q1–Q5 en haut (`#prog`).
  Accroche « 2026 » + « T'AS VRAIMENT SUIVI LE FOOT CETTE ANNÉE ? » (0-8) ; 5 questions (tableau `QS` : mois, question, 3 réponses,
  `g` = bonne réponse ou -1, fait, source ; débuts `Q0` = 8/18/28/38/48, 10 noires chacune) avec 7 points de compte à rebours (`#cd`),
  bonne réponse dorée à +5 et fait en dessous ; Q5 = match du soir sans réponse (« ??? » + tampon « RÉPONSE CE SOIR ») ;
  appli 58-68 : vrais écrans `fiche-pred.png` (Prédiction PronoClub de la fiche du match) et `carte.png` (carte de la liste des matchs,
  cadre `#fr` qui passe de 1 à N à 2) + ligne « Hier : … » ; appel « ?/4 TON SCORE EN COMMENTAIRE » 68-74 ; fin logo 74-80.
  Captures de la fiche du match : comme `captures.py`, puis cliquer « Fiche du match » dans la carte qui contient la cote du match.
  Logo `icon-512.png`, polices `anton.woff2`, `sora.woff2`. Musique : `musique-quiz2026.m4a` (faite par `musique-quiz2026.py`),
  à renommer `musique.m4a` à côté de la page et de `rendu.py`. Garder `render(t)`. Rendu ~12,6 Mo, ~1 min 35.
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
