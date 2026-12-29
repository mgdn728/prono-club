# PronoClub — à lire avant de modifier le code

## ⚠️ Le code de l'appli n'est plus dans `app.js` (depuis le 24/12/2026)

`app.js` a été découpé en 10 fichiers dans `js/`, chargés dans l'ordre par `index.html` :
`01-base`, `02-moteur`, `03-etat`, `04-progression`, `05-partage`, `06-rendu`, `07-jeux`, `08-direct`, `09-social`, `10-evenements`.
Détail de chaque fichier et règles : `js/LISEZMOI.md`.

- Ne pas recréer `app.js` : il ne serait plus chargé (un test le refuse).
- Une modification qui touchait `app.js` se fait dans le fichier `js/` correspondant. Exemple : le bouton « 💬 NEXUS » de la fiche des matchs est dans `js/06-rendu.js` (`aiOk`).
- Après une modification : augmenter le `?v=` du fichier dans `index.html` **et** `sw.js`, et le cache `pronoclub-vN` de `sw.js`.
- Lancer les tests : `python -m pytest tests` (ils tournent aussi sur GitHub à chaque mise en ligne).

## PronoClub 4.0 : l'habillage noir et or (décembre 2026)

- `v4.css` et `v4.js` se chargent **en dernier** : navigation (barre latérale, menu du téléphone), accueil 3D, tableau de bord, mouvement. `v4.js` ne contient aucune règle du jeu : il lit l'état et l'affiche.
- Les couleurs sont des variables dans `lux.css` (`--acc`, `--bg`, `--card`, `--m1` à `--m5` pour le métal). Ne pas remettre de bleu nuit ni de vert dans les styles.
- Dans `#view`, animer avec `element.animate()` et jamais avec des styles posés à la main : sinon `setView` croit que la page a changé et la redessine toutes les 20 secondes (un test le vérifie).
- Sur téléphone, c'est `<body>` qui défile, pas la fenêtre : utiliser `defil()` et `aller()` de `v4.js`.
- Ballon 3D : source et fabrication dans `scripts/ballon3d/`. Il n'est téléchargé que si l'appareil le supporte ; sinon `img/ballon.webp`.
- Tout nouveau texte affiché doit avoir sa traduction dans `i18n.js`.

## Autres repères

- Base Supabase : les fichiers `supabase-*.sql` gardent la trace des changements ; documentation de l'API : `docs/API.md` (à regénérer avec `scripts/doc-api/gen.py`).
- La fonction serveur `notifier` relit le moteur de l'appli dans les fichiers `js/` que charge `index.html`.
- Audit et journal des changements : document « PronoClub — Audit, architecture et plan de transformation ».
