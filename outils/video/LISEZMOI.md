# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (jeudi 31 décembre 2026, vidéo de midi : « La capsule 2027 », débats et interactions), 42,3 s, moombahton 108 bpm.
  Tout est compté en temps (`B`=60/108, `b(k)`) : coffre-fort doré gravé (`#vault` : porte à graduations `.tk`, boulons, roue `#wheel`, fente `#slot`,
  lumière `#beam`), poussière d'or (`.p`) qui devient feu d'artifice au scellé. Accroche « DANS 365 JOURS, ON SAURA QUI AVAIT RAISON » (0-8) ;
  titre « LA CAPSULE 2027 » + tampon « INTERDIT DE MODIFIER » (8-16) ; 5 fiches (tableau `QS`, débuts `C0(k)` = 16 + 6k temps) qui montent,
  « TA RÉPONSE : ??? » qui s'écrit, puis la fiche file dans la fente (pastilles `#dots`) ; fermeture avec compte à rebours 5-4-3-2-1 (`#num`, 46-52) ;
  tampon `#seal` « SCELLÉ · OUVERTURE 31.12.2027 » (52-55) ; appli 55-62 : vrais écrans `noel-capsule.png` (onglet Noël, cadre sur Pronos spéciaux)
  et `leeds-everton.png` (liste des matchs de demain, cadre sur les cotes) ; appel « TES 5 RÉPONSES EN COMMENTAIRE » (62-70) ; fin logo (70+).
  Les textes dorés (`.gold`) ont un petit `padding-top` sinon les accents des majuscules sont coupés. Captures : comme `captures.py`, puis
  bouton 🎄 (`data-hub="noel"`) pour l'onglet Noël. Logo `icon-512.png` (copie de `icons/icon-512.png`), polices `anton.woff2`, `sora.woff2`,
  `crimson-i.ttf`. Musique : `musique-capsule.m4a` (faite par `musique-capsule.py`), à renommer `musique.m4a` à côté de la page et de `rendu.py`.
  Garder `render(t)`. Rendu ~21 Mo, ~2 min.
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
