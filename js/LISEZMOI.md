# Code de l'appli (dossier js/)

L'ancien `app.js` (478 Ko, 4 148 lignes) est découpé en 10 fichiers, **dans le même ordre**, chargés par `index.html` :

| Fichier | Contenu |
|---|---|
| `01-base.js` | Outils, configuration (marchés, boutique, économie), formats |
| `02-moteur.js` | Sports et marchés, modèle de cotes, matchs en direct, cash out, prédiction |
| `03-etat.js` | État du joueur et sauvegarde, coupon et paris, décorations, fenêtres, fil d'activité |
| `04-progression.js` | Grille du jour, missions, niveaux et badges, coffre |
| `05-partage.js` | Notifications, image du coupon, story du ticket gagnant |
| `06-rendu.js` | Rendu des écrans, accueil, « Mes paris en cours » |
| `07-jeux.js` | Blackjack et mini-jeux |
| `08-direct.js` | Direct, Mes paris, Mes stats |
| `09-social.js` | Chat, poker, amis et messages privés |
| `10-evenements.js` | Clics et formulaires, écran de chargement, boucle principale |

## Règles

- Ce sont des scripts classiques (pas des modules) : leurs fonctions et variables de premier niveau sont partagées, comme avant.
- **L'ordre compte.** Le code exécuté au chargement (hors fonctions) ne doit pas appeler une fonction d'un fichier suivant. Un test le vérifie (`tests/test_statique.py`).
- Le serveur (fonction `notifier`) relit le moteur de l'appli dans ces fichiers, dans l'ordre où `index.html` les charge. Les repères `/* ---------- Sports et marchés`, `const MARKETS=`, `function pois(`, `function weekId(` et `function findMatch` doivent rester.
- Après une modification, augmenter le `?v=` du fichier dans `index.html` **et** dans `sw.js`, et le numéro du cache `pronoclub-vN` dans `sw.js`.
