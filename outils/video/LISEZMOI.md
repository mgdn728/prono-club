# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (lundi 28 décembre 2026, vidéo de midi : « Le bulletin de PronoClub »), 33,75 s, boom-bap d'école 96 bpm :
  fond cahier à carreaux noir et or qui glisse (`#bg`) avec marge dorée ; accroche « PRONOCLUB A REÇU SON BULLETIN. » + « Et on te montre tout.
  Même les mauvaises notes. » ; carte « Bulletin de fin d'année » (`#carte`, entrée en 3D) avec 7 lignes (tableau `R` : matière, réussis,
  appréciation, note /20, instant) dont la note s'écrit à la plume (clip-path) ; coupure « … et la Ligue 1 ? » puis carte qui tremble et
  cercle doré tracé (`#rond`) ; « MOYENNE GÉNÉRALE » compteur 13,3/20 + tampon « CONSEIL DE CLASSE 67 % ≠ 100 % » ; « PROCHAIN CONTRÔLE :
  DEMAIN SOIR » avec 2 copies (match, prono, cote) ; téléphone avec vrais écrans `bulletin-liste.png` (liste des matchs, cadre `#hl` sur la cote)
  puis `bulletin-bilan.png` (page Bilan des pronos, cadre sur la ligne Ligue 1) ; question « Et toi, tu mérites quelle note ? » ; fin logo + prono-club.fr.
  Temps (s) : accroche 0-3,75, bulletin 3,75-15 (lignes toutes les 1,25 s, Ligue 1 à 12,5), moyenne 15-18,75, contrôle 18,75-23,75,
  appli 23,75-27,5, question 27,5-30, fin 30-33,75. Notes = réussis/total × 20 calculés depuis data/bilan.json (mêmes chiffres que bilan-pronostics.html).
  Logo `icon-512.png`, polices `anton.woff2`, `sora.woff2`, `crimson-i.ttf`, `crimson-sbi.ttf`. Musique : `musique-bulletin.m4a`
  (faite par `musique-bulletin.py`), à renommer `musique.m4a` à côté de la page et de `rendu.py`. Garder `render(t)`. Rendu ~8 Mo, ~1 min 45.
  Les captures d'écran de l'appli : le serveur Supabase n'est pas joignable depuis l'environnement cloud ; `captures.py` sert la liste
  des matchs à partir des pages prono/ (aujourd'hui ou demain). Au 28/12/2026, les pages de pronos et data/bilan.json sont de nouveau à jour.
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
