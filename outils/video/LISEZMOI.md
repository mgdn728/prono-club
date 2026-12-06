# Vidéo Instagram du jour (PronoClub)

- `modele.html` : dernière vidéo (pronos du dimanche soir 6 décembre 2026), style noir & or, 24 s, 5 scènes
  (accroche, bilan, match du jour, combiné, appel à l'action). La copier, changer les textes/données, garder `render(t)`.
- `rendu.py` : `python3 rendu.py page.html apercu 2.5 8 14 19` (images de contrôle) puis
  `python3 rendu.py page.html video sortie.mp4` (vidéo + `musique.m4a`).
- Données : uniquement celles du site (pronostics-du-jour.html, prono/*.html : cotes, forme, classement, « Notre pronostic »,
  section « Les résultats d'hier » pour le bilan). Ne rien inventer.
- Publication : copier la vidéo dans `videos/pronos-AAAA-MM-JJ.mp4`, pousser sur main, attendre le déploiement (~1-2 min),
  puis Buffer `create_post` (canal Instagram « pronoclub_ », type reel, shouldShareToFeed true, schedulingType automatic, mode shareNow)
  avec l'URL https://prono-club.fr/videos/pronos-AAAA-MM-JJ.mp4 — uniquement après le « oui » de l'utilisateur.
- Supprimer de `videos/` les fichiers de plus de 7 jours.
