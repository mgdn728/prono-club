# PronoClub — à lire avant de modifier le code

## ⚠️ Le code de l'appli n'est plus dans `app.js` (depuis le 24/12/2026)

`app.js` a été découpé en 10 fichiers dans `js/`, chargés dans l'ordre par `index.html` :
`01-base`, `02-moteur`, `03-etat`, `04-progression`, `05-partage`, `06-rendu`, `07-jeux`, `08-direct`, `09-social`, `10-evenements`.
Détail de chaque fichier et règles : `js/LISEZMOI.md`.

- Ne pas recréer `app.js` : il ne serait plus chargé (un test le refuse).
- Une modification qui touchait `app.js` se fait dans le fichier `js/` correspondant. Exemple : le bouton « 💬 NEXUS » de la fiche des matchs est dans `js/06-rendu.js` (`aiOk`).
- Après une modification : augmenter le `?v=` du fichier dans `index.html` **et** `sw.js`, et le cache `pronoclub-vN` de `sw.js`.
- Lancer les tests : `python -m pytest tests` (ils tournent aussi sur GitHub à chaque mise en ligne).

## Autres repères

- Base Supabase : les fichiers `supabase-*.sql` gardent la trace des changements ; documentation de l'API : `docs/API.md` (à regénérer avec `scripts/doc-api/gen.py`).
- La fonction serveur `notifier` relit le moteur de l'appli dans les fichiers `js/` que charge `index.html`.
- Audit et journal des changements : document « PronoClub — Audit, architecture et plan de transformation ».
