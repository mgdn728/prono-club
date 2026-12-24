# Tests automatiques de PronoClub

Ils tournent tout seuls sur GitHub à chaque mise en ligne (onglet **Actions** du dépôt, « Tests automatiques »).
Une coche verte sur le commit = tout va bien ; une croix rouge = un test a échoué, et GitHub t'envoie un e-mail.

## Ce qui est testé

**Sans navigateur** (`test_statique.py`)
- syntaxe de chaque fichier JavaScript ;
- tous les fichiers chargés par la page existent ;
- même numéro de version dans `index.html` et dans le cache `sw.js` (sinon les téléphones gardent l'ancienne version) ;
- aucune clé secrète (Supabase, Stripe) dans le site.

**Dans un vrai navigateur** (`test_appli.py`), écran de téléphone, en français, avec un Supabase simulé
(programme de matchs réel décalé à la date du jour, joueurs fictifs) :
- l'accueil s'affiche sans erreur, avec l'onglet « Tout » et des matchs ;
- chaque onglet s'affiche sans erreur ;
- sans compte, « Valider le pari » ouvre la création de compte et garde le coupon ;
- avec un compte, un pari retire la mise et part au serveur ;
- Prono Express s'ouvre avec des cartes ;
- l'appli passe en anglais ;
- le message « Trop de tentatives » s'affiche en français et en anglais ;
- l'appli reprend les chiffres corrigés par le serveur et se recharge après une erreur « mise trop haute » ;
- le tableau de bord admin s'affiche, et refuse un compte qui n'est pas administrateur.

**NEXUS, l'IA de PronoClub** (`test_nexus.py` et `nexus.test.mjs`), avec de fausses réponses de Google, de Mistral et des sites Web :
- le moteur : outils sur les vrais matchs, arrêt, quota, panne d'un modèle, liens inventés retirés, textes piégés ignorés ;
- son accès au Web : recherche, lecture des pages, règles des sites respectées, adresses internes refusées ;
- la conversation dans le navigateur : réponse en direct, arrêter, refaire, coupure de réseau, historique, mémoire, Analyse Premium, anglais.
- `sql/nexus_socle.sql` crée une mini-base pour essayer `supabase-nexus.sql` sur un PostgreSQL local (jamais sur la vraie base).

**Base de données** (`sql/verifications.sql`) : à lancer à la main dans Supabase > SQL Editor.
Lecture seule, ne modifie rien. Chaque ligne doit avoir `ok = true` (contrôle anti-triche, droits d'accès, sécurité des fonctions).

## Lancer les tests sur un ordinateur

```
pip install -r tests/requirements.txt
python -m playwright install chromium
python -m pytest tests -v
```
