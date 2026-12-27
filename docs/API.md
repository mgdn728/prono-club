# API de PronoClub

Documentation générée le 2026-12-27 à partir de la base de production : 129 fonctions publiques, plus les fonctions internes de calcul.
Page lisible : https://prono-club.fr/api.html

## Appeler une fonction

Chaque fonction s'appelle en `POST` sur `https://akxsucplmrdrbsmhdmvj.supabase.co/rest/v1/rpc/<nom>` avec un corps JSON qui reprend les noms des paramètres.

En-têtes : `apikey: sb_publishable_y0r-6RnFOCPZffZJSCxvQg_whwl47yx` (clé publique, la même que dans l'appli) et `Content-Type: application/json`.

- **Session** : les fonctions marquées « session » demandent `p_token`, le jeton renvoyé par `inscription`, `inscription_email`, `connexion` ou `connexion2`. Il ne se partage pas.
- **Erreurs** : réponse HTTP 400 avec `{"message": "code"}`. Les codes possibles de chaque fonction sont listés avec leur sens. `session` veut dire jeton inconnu : il faut se reconnecter.
- **Google** : les fonctions `google_*` demandent en plus la connexion Supabase Auth (en-tête `Authorization: Bearer <jeton Google>`).
- **Limites** : connexion bloquée 15 minutes après 8 échecs ; anti-flood sur les messages ; mises plafonnées par le serveur.

Exemple :

```
curl -X POST 'https://akxsucplmrdrbsmhdmvj.supabase.co/rest/v1/rpc/connexion2' \
  -H 'apikey: sb_publishable_y0r-6RnFOCPZffZJSCxvQg_whwl47yx' -H 'Content-Type: application/json' \
  -d '{"p_login":"MonPseudo","p_mdp":"monMotDePasse"}'
# → {"token":"…","pseudo":"MonPseudo","etat":{…}}
```


## Compte et session


### `inscription`

Crée un compte (pseudo + mot de passe, parrain facultatif). Renvoie le jeton de session, le pseudo et l'état du joueur. Lien de parrainage utilisé depuis la connexion internet du parrain (vue dans les 7 derniers jours, et partagée par 10 comptes au plus) : le compte est créé mais suspendu, sans bonus, réponse HTTP 403 « banni ».

- Paramètres : `p_pseudo` (text), `p_mdp` (text), `p_parrain` (text, défaut NULL)
- Retour : `json`

- Erreurs : `banni` Compte suspendu : parrainé depuis la même connexion internet que son parrain (HTTP 403 à l'inscription et à la connexion). La session est fermée.; `mdp_court` Le mot de passe doit faire au moins 6 caractères.; `pseudo_invalide` Pseudo : 3 à 20 caractères (lettres, chiffres, _ . -).; `pseudo_pris` Ce pseudo est déjà pris.

- Utilisée par : 09-social.js


### `inscription_email`

Comme inscription, avec une adresse e-mail (et l'accord pour les e-mails PronoClub).

- Paramètres : `p_pseudo` (text), `p_mdp` (text), `p_email` (text), `p_mail_ok` (boolean, défaut false), `p_parrain` (text, défaut NULL)
- Retour : `json`

- Erreurs : `banni` Compte suspendu : parrainé depuis la même connexion internet que son parrain (HTTP 403 à l'inscription et à la connexion). La session est fermée.; `email_invalide` Adresse e-mail invalide.; `email_pris` Cette adresse e-mail est déjà utilisée par un autre compte.

- Utilisée par : 09-social.js


### `connexion`

Connexion par pseudo. Après 8 échecs en 15 minutes, le pseudo est bloqué 15 minutes (HTTP 429). Mauvais identifiants : HTTP 400.

- Paramètres : `p_pseudo` (text), `p_mdp` (text)
- Retour : `json`

- Erreurs : `banni` Compte suspendu : parrainé depuis la même connexion internet que son parrain (HTTP 403 à l'inscription et à la connexion). La session est fermée.; `identifiants` Pseudo, e-mail ou mot de passe incorrect (HTTP 400).; `trop_de_tentatives` Trop de tentatives : réessaie dans 15 minutes (HTTP 429).

- Utilisée par : 09-social.js


### `connexion2`

Connexion par pseudo ou par e-mail (utilisée par l'appli). Mêmes règles que connexion.

- Paramètres : `p_login` (text), `p_mdp` (text)
- Retour : `json`

- Erreurs : `banni` Compte suspendu : parrainé depuis la même connexion internet que son parrain (HTTP 403 à l'inscription et à la connexion). La session est fermée.; `identifiants` Pseudo, e-mail ou mot de passe incorrect (HTTP 400).; `trop_de_tentatives` Trop de tentatives : réessaie dans 15 minutes (HTTP 429).

- Utilisée par : 09-social.js


### `google_connexion`

Connexion avec Google (jeton Supabase Auth requis, rôle authenticated).

- Paramètres : aucun
- Retour : `json` · connexion Google

- Erreurs : `banni` Compte suspendu : parrainé depuis la même connexion internet que son parrain (HTTP 403 à l'inscription et à la connexion). La session est fermée.; `google` Compte Google non connecté ou introuvable.

- Utilisée par : google.js


### `google_inscription`

Crée un compte PronoClub relié au compte Google connecté.

- Paramètres : `p_pseudo` (text), `p_parrain` (text, défaut NULL)
- Retour : `json` · connexion Google

- Erreurs : `banni` Compte suspendu : parrainé depuis la même connexion internet que son parrain (HTTP 403 à l'inscription et à la connexion). La session est fermée.; `google` Compte Google non connecté ou introuvable.; `google_deja` Ce compte Google est déjà relié à un autre compte.

- Utilisée par : google.js


### `google_relier`

Relie un compte PronoClub existant (pseudo + mot de passe) au compte Google connecté.

- Paramètres : `p_pseudo` (text), `p_mdp` (text)
- Retour : `json` · connexion Google

- Erreurs : `banni` Compte suspendu : parrainé depuis la même connexion internet que son parrain (HTTP 403 à l'inscription et à la connexion). La session est fermée.; `google` Compte Google non connecté ou introuvable.; `google_deja` Ce compte Google est déjà relié à un autre compte.

- Utilisée par : google.js


### `google_email`

Récupère l'adresse e-mail Google du compte relié.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session · connexion Google

- Erreurs : `google` Compte Google non connecté ou introuvable.

- Utilisée par : google.js


### `charger`

Renvoie l'état complet du joueur (pièces, diamants, paris, inventaire…). Note l'empreinte de la connexion internet (contrôle des faux parrainages).

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `banni` Compte suspendu : parrainé depuis la même connexion internet que son parrain (HTTP 403 à l'inscription et à la connexion). La session est fermée.; `session` Session expirée, reconnecte-toi.

- Utilisée par : 03-etat.js


### `sauver`

Enregistre l'état du joueur. Le serveur vérifie les mises (20 000 par pari, 200 000 par jour), plafonne les soldes, n'accepte une hausse du score que si des paris vérifiés la justifient, et renvoie les chiffres corrigés le cas échéant (sinon null).

- Paramètres : `p_token` (uuid), `p_etat` (jsonb)
- Retour : `jsonb` · session

- Erreurs : `banni` Compte suspendu : parrainé depuis la même connexion internet que son parrain (HTTP 403 à l'inscription et à la connexion). La session est fermée.; `eco` Sauvegarde refusée : le téléphone a un état d'avant la nouvelle économie. L'appli recharge le compte.; `mise_trop_haute` Mise au-delà des limites (20 000 par pari, 200 000 par jour).; `session` Session expirée, reconnecte-toi.; `trop_gros` Sauvegarde trop volumineuse (400 Ko au maximum).

- Utilisée par : 03-etat.js, 09-social.js


### `mdp_reinitialiser`

Change le mot de passe à partir du lien reçu par e-mail (jeton à usage unique).

- Paramètres : `p_jeton` (uuid), `p_mdp` (text)
- Retour : `json`

- Erreurs : `banni` Compte suspendu : parrainé depuis la même connexion internet que son parrain (HTTP 403 à l'inscription et à la connexion). La session est fermée.; `lien_expire` Ce lien a expiré ou a déjà servi. Refais une demande de mot de passe oublié.; `mdp_court` Le mot de passe doit faire au moins 6 caractères.

- Utilisée par : compte.js


### `compte_supprimer`

Supprime définitivement le compte (mot de passe demandé).

- Paramètres : `p_token` (uuid), `p_mdp` (text)
- Retour : `json` · session

- Erreurs : `admin` Action réservée à l'administrateur, ou impossible sur son compte.; `mdp` Mot de passe incorrect.; `session` Session expirée, reconnecte-toi.

- Utilisée par : 09-social.js


### `email_ajouter`

Ajoute ou change l'adresse e-mail du compte.

- Paramètres : `p_token` (uuid), `p_email` (text), `p_mail_ok` (boolean, défaut false)
- Retour : `json` · session

- Erreurs : `email_invalide` Adresse e-mail invalide.; `email_pris` Cette adresse e-mail est déjà utilisée par un autre compte.; `session` Session expirée, reconnecte-toi.

- Utilisée par : compte.js


### `email_verifier`

Vérifie l'adresse e-mail avec le code reçu.

- Paramètres : `p_token` (uuid), `p_code` (text)
- Retour : `json` · session

- Erreurs : `code_expire` Ce code a expiré : demande un nouveau code.; `code_faux` Ce code n'est pas le bon. Vérifie et réessaie.; `session` Session expirée, reconnecte-toi.; `trop_essais` Trop d'essais : demande un nouveau code.

- Utilisée par : verif.js


### `email_verif_etat`

Indique si l'adresse e-mail est vérifiée.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : verif.js


### `mon_email`

Renvoie l'adresse e-mail du compte et ses réglages d'envoi.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : compte.js


### `mail_consentement`

Active ou coupe les e-mails PronoClub.

- Paramètres : `p_token` (uuid), `p_ok` (boolean)
- Retour : `json` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : compte.js, google.js


### `mail_desabo`

Désinscription des e-mails depuis le lien d'un e-mail (clé personnelle).

- Paramètres : `p_cle` (uuid)
- Retour : `json`


### `premium_statut`

Indique si le joueur a le Premium et jusqu'à quand.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Utilisée par : prem.js


## Matchs, direct et pronostics


### `fix_auto_liste`

Programme des matchs des jours demandés (10 jours au plus) : équipes, horaire, cotes, scores finaux.

- Paramètres : `p_days` (text[])
- Retour : `json`

- Utilisée par : 03-etat.js


### `fix_res_liste`

Résultats complémentaires des matchs des jours demandés.

- Paramètres : `p_days` (text[])
- Retour : `json`

- Utilisée par : 03-etat.js


### `live_liste`

Matchs en cours (scores, minute, cotes en direct) et heure du serveur.

- Paramètres : aucun
- Retour : `json`

- Utilisée par : 08-direct.js


### `live_res`

Scores en direct ou finaux de matchs précis (100 au plus).

- Paramètres : `p_ids` (text[])
- Retour : `json`

- Utilisée par : 08-direct.js


### `tendances`

Répartition des pronostics des joueurs sur les matchs demandés.

- Paramètres : `p_ids` (text[])
- Retour : `json`

- Utilisée par : match.js, 04-progression.js


### `pronos_experts`

Pronostics des meilleurs joueurs sur les matchs à venir.

- Paramètres : `p_token` (uuid, défaut NULL)
- Retour : `json` · session

- Utilisée par : plus.js


### `speciaux_liste`

Paris spéciaux ouverts (événements hors programme).

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Utilisée par : noel.js


### `speciaux_parier`

Parie sur un pari spécial (100 à 100 000 pièces par pari spécial). Renvoie {ok, raison : ferme / option / max}.

- Paramètres : `p_token` (uuid), `p_id` (text), `p_option` (text), `p_mise` (integer)
- Retour : `json` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : noel.js


### `speciaux_regler`

Règle un pari spécial (administrateur).

- Paramètres : `p_token` (uuid), `p_id` (text), `p_option` (text)
- Retour : `json` · session

- Erreurs : `admin` Action réservée à l'administrateur, ou impossible sur son compte.

- Utilisée par : noel.js


## Classements et profils


### `classement_amis`

Classement de la semaine entre amis : le joueur et ses amis acceptés, triés par diamants gagnés cette semaine (comptes suspendus exclus, compte admin en dernier).

- Paramètres : `p_token` (uuid)
- Retour : `TABLE(pseudo text, diamants integer, gagnes integer, hebdo integer, deco jsonb)` · session

- Utilisée par : 03-etat.js


### `classement`

Classement général (ou de la semaine avec p_semaine = true), par diamants gagnés.

- Paramètres : `p_semaine` (boolean, défaut false)
- Retour : `TABLE(pseudo text, diamants integer, gagnes integer, hebdo integer, deco jsonb)`

- Utilisée par : 03-etat.js


### `classement_saison`

Classement du mois.

- Paramètres : aucun
- Retour : `TABLE(pseudo text, mensuel integer, gagnes integer, deco jsonb)`

- Utilisée par : 03-etat.js


### `classement_reputation`

Classement par réputation de pronostiqueur.

- Paramètres : aucun
- Retour : `TABLE(pseudo text, rep jsonb, gagnes integer, diamants integer, deco jsonb)`

- Utilisée par : 03-etat.js


### `classement_blackjack`

Classement du blackjack.

- Paramètres : aucun
- Retour : `TABLE(pseudo text, parties integer, gagnees integer, taux numeric, deco jsonb)`

- Utilisée par : 07-jeux.js


### `classement_noel`

Classement de l'événement de Noël.

- Paramètres : aucun
- Retour : `json`

- Utilisée par : noel.js


### `podium_semaine`

Podium de la semaine en cours.

- Paramètres : aucun
- Retour : `json`

- Utilisée par : 03-etat.js


### `profil`

Profil public d'un joueur : bilan, forme, derniers paris, série, et « pro » (réussite, gagnés prévus par les cotes, détail par sport).

- Paramètres : `p_pseudo` (text)
- Retour : `json`

- Utilisée par : 09-social.js


### `reputation_de`

Réputation de pronostiqueur d'un joueur.

- Paramètres : `p_pseudo` (text)
- Retour : `jsonb`

- Utilisée par : noel.js, 09-social.js


### `pieces_de`

Pièces d'un joueur.

- Paramètres : `p_pseudo` (text)
- Retour : `integer`

- Utilisée par : 09-social.js


### `joueurs_chercher`

Recherche de joueurs par pseudo.

- Paramètres : `p_token` (uuid), `p_q` (text)
- Retour : `json` · session

- Utilisée par : 09-social.js


### `suivre`

Suit ou ne suit plus un joueur.

- Paramètres : `p_token` (uuid), `p_pseudo` (text), `p_on` (boolean)
- Retour : `json` · session

- Erreurs : `joueur` Joueur introuvable ou invalide.; `session` Session expirée, reconnecte-toi.

- Utilisée par : plus.js


### `activites_fil`

Fil d'activité de la communauté (paris, gains, réactions).

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : 03-etat.js


### `reagir`

Réaction (emoji) à une activité du fil.

- Paramètres : `p_token` (uuid), `p_act` (bigint), `p_emoji` (text)
- Retour : `json` · session

- Erreurs : `introuvable` Élément introuvable.

- Utilisée par : 03-etat.js


## Jeux et compétitions


### `surv_get`

État du Survivant : saison, joueurs encore en vie, choix du jour.

- Paramètres : `p_token` (uuid, défaut NULL)
- Retour : `json` · session

- Utilisée par : 04-progression.js


### `surv_rejoindre`

Rejoint la saison du Survivant.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `fini` La saison est terminée.; `trop_tard` Les inscriptions sont fermées (lundi → mercredi).

- Utilisée par : 04-progression.js


### `surv_choisir`

Choisit l'équipe du jour au Survivant (une équipe ne sert qu'une fois).

- Paramètres : `p_token` (uuid), `p_fid` (text), `p_equipe` (text)
- Retour : `json` · session

- Erreurs : `commence` Ce match a déjà commencé.; `deja_prise` Tu as déjà utilisé cette équipe cette semaine.; `elimine` Tu es éliminé pour cette saison.; `equipe` Équipe invalide pour ce match.; `match` Match introuvable.; `pas_aujourdhui` Tu ne peux choisir qu'un match du jour.; `pas_inscrit` Inscris-toi d'abord.; `verrouille` Ton match du jour a commencé : ton choix est bloqué.

- Utilisée par : 04-progression.js


### `surv_res`

Résultat d'un match du Survivant.

- Paramètres : `p_fid` (text)
- Retour : `jsonb`


### `surv_saison_cour`

Saison du Survivant en cours.

- Paramètres : aucun
- Retour : `surv_saison`


### `grille_get`

Grille du jour (pronostics sur plusieurs matchs) et la participation du joueur.

- Paramètres : `p_token` (uuid, défaut NULL)
- Retour : `json` · session

- Utilisée par : 04-progression.js


### `grille_jouer`

Envoie les choix de la grille du jour.

- Paramètres : `p_token` (uuid), `p_choix` (text)
- Retour : `json` · session

- Erreurs : `grille_fermee` La grille est fermée (un match a commencé).; `grille_incomplete` Il manque des choix dans la grille.; `pas_de_grille` Pas de grille aujourd'hui.; `session` Session expirée, reconnecte-toi.

- Utilisée par : 04-progression.js


### `concours_etat`

Concours du score exact d'un jour : match, participation, gagnants.

- Paramètres : `p_token` (uuid), `p_jour` (text), `p_match` (text, défaut NULL)
- Retour : `json` · session

- Utilisée par : plus.js


### `concours_jouer`

Pronostique le score exact du concours du jour.

- Paramètres : `p_token` (uuid), `p_jour` (text), `p_h` (integer), `p_a` (integer)
- Retour : `json` · session

- Erreurs : `concours` Concours fermé ou introuvable.; `score` Score invalide.; `session` Session expirée, reconnecte-toi.

- Utilisée par : plus.js


### `tournoi_classement`

Classement du tournoi d'un jour.

- Paramètres : `p_jour` (date, défaut NULL)
- Retour : `json`

- Utilisée par : 04-progression.js


### `tournoi_recevoir`

Récupère la récompense du tournoi.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session


### `jp_etat`

Montant du jackpot commun et dernier gagnant.

- Paramètres : aucun
- Retour : `json`

- Utilisée par : 07-jeux.js


### `jp_jouer`

Joue au jackpot (mise de 100 à 5 000 000, un coup toutes les 1,2 s).

- Paramètres : `p_token` (uuid), `p_mise` (bigint)
- Retour : `json` · session

- Utilisée par : 07-jeux.js


### `saison_recevoir`

Récupère la récompense de fin de mois.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session


### `recompenses_recevoir`

Récupère les récompenses en attente (classements, événements).

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : 03-etat.js


### `bonus_recuperer`

Récupère le bonus en attente (parrainage, cadeaux).

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : 03-etat.js


## Poker à deux


### `poker_inviter`

Invite un joueur à une partie de poker (mise de 50 à 100 000 pièces).

- Paramètres : `p_token` (uuid), `p_pseudo` (text), `p_mise` (integer)
- Retour : `json` · session

- Erreurs : `adv_occupe` Ce joueur est déjà en partie ou a un défi en attente.; `deja_en_jeu` Vous avez déjà un défi ou une partie en cours.; `mise_invalide` Mise entre 50 et 5 000 pièces.; `soi_meme` Impossible.

- Utilisée par : 09-social.js


### `poker_repondre`

Accepte ou refuse une invitation au poker.

- Paramètres : `p_token` (uuid), `p_id` (bigint), `p_ok` (boolean)
- Retour : `json` · session

- Erreurs : `plus_dispo` Ce duel n'est plus disponible.

- Utilisée par : 09-social.js


### `poker_etat`

État d'une partie (cartes visibles, mises, à qui de jouer).

- Paramètres : `p_token` (uuid), `p_id` (bigint), `p_seq` (integer, défaut -1)
- Retour : `json` · session

- Erreurs : `partie_inconnue` Partie introuvable.

- Utilisée par : 09-social.js


### `poker_action`

Joue un coup : parole, suivre, relancer, se coucher.

- Paramètres : `p_token` (uuid), `p_id` (bigint), `p_act` (text), `p_montant` (integer, défaut NULL)
- Retour : `json` · session

- Erreurs : `partie_inconnue` Partie introuvable.

- Utilisée par : 09-social.js


### `poker_moi`

Partie ou invitation en cours du joueur.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Utilisée par : 09-social.js


### `poker_quitter`

Quitte une partie (abandon).

- Paramètres : `p_token` (uuid), `p_id` (bigint)
- Retour : `void` · session

- Utilisée par : 09-social.js


### `poker_annuler`

Annule une invitation envoyée.

- Paramètres : `p_token` (uuid), `p_id` (bigint)
- Retour : `void` · session

- Utilisée par : 09-social.js


### `poker_encaisser`

Encaisse les gains des parties terminées.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Utilisée par : 09-social.js


## Amis, duels, ligues et cadeaux


### `ami_demander`

Envoie une demande d'ami.

- Paramètres : `p_token` (uuid), `p_pseudo` (text)
- Retour : `text` · session

- Erreurs : `soi_meme` Impossible.; `trop_amis` Vous avez déjà 200 amis.; `trop_demandes` Trop de demandes en attente (30 maximum).

- Utilisée par : 09-social.js


### `ami_repondre`

Accepte ou refuse une demande d'ami.

- Paramètres : `p_token` (uuid), `p_pseudo` (text), `p_ok` (boolean)
- Retour : `text` · session

- Erreurs : `pas_de_demande` Cette demande n'existe plus.

- Utilisée par : 09-social.js


### `ami_retirer`

Retire un ami.

- Paramètres : `p_token` (uuid), `p_pseudo` (text)
- Retour : `text` · session

- Utilisée par : 09-social.js


### `ami_etat`

Lien avec un joueur : ami, demande envoyée, reçue, aucun, bloqué.

- Paramètres : `p_token` (uuid), `p_pseudo` (text)
- Retour : `text` · session

- Utilisée par : 09-social.js


### `ami_bloquer`

Bloque un joueur (plus de messages, d'appels ni de demandes).

- Paramètres : `p_token` (uuid), `p_pseudo` (text)
- Retour : `text` · session

- Erreurs : `moi` Impossible avec son propre compte.

- Utilisée par : mpx.js


### `ami_debloquer`

Débloque un joueur.

- Paramètres : `p_token` (uuid), `p_pseudo` (text)
- Retour : `text` · session

- Utilisée par : mpx.js


### `mes_amis`

Liste des amis et des demandes.

- Paramètres : `p_token` (uuid)
- Retour : `TABLE(pseudo text, statut text, deco jsonb, diamants integer, non_lus integer, dernier timestamp with time zone)` · session

- Utilisée par : 09-social.js


### `mes_bloques`

Liste des joueurs bloqués.

- Paramètres : `p_token` (uuid)
- Retour : `TABLE(pseudo text)` · session

- Utilisée par : mpx.js


### `duel_proposer`

Propose un duel à un ami sur un match (chacun choisit un camp, le gagnant prend la mise).

- Paramètres : `p_token` (uuid), `p_pseudo` (text), `p_match` (text), `p_label` (text), `p_ko` (timestamp with time zone), `p_choix` (text), `p_choix_label` (text), `p_mise` (integer)
- Retour : `json` · session

- Erreurs : `choix_invalide` Choix invalide.; `match_commence` Le match commence bientôt : trop tard pour un duel.; `mise_invalide` Mise entre 50 et 5 000 pièces.; `pas_amis` Vous n'êtes plus amis.; `soi_meme` Impossible.; `trop_de_duels` 5 duels en attente maximum.

- Utilisée par : 04-progression.js


### `duel_repondre`

Accepte ou refuse un duel.

- Paramètres : `p_token` (uuid), `p_id` (bigint), `p_ok` (boolean)
- Retour : `json` · session

- Erreurs : `plus_dispo` Ce duel n'est plus disponible.

- Utilisée par : 04-progression.js


### `duel_annuler`

Annule un duel proposé.

- Paramètres : `p_token` (uuid), `p_id` (bigint)
- Retour : `void` · session

- Utilisée par : 10-evenements.js


### `duel_liste`

Duels en cours et terminés.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Utilisée par : 04-progression.js


### `duel_encaisser`

Encaisse les gains des duels terminés.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session


### `ligue_creer`

Crée une ligue privée (code d'invitation).

- Paramètres : `p_token` (uuid), `p_nom` (text)
- Retour : `json` · session

- Erreurs : `nom_invalide` Le nom doit faire entre 2 et 30 caractères.; `session` Session expirée, reconnecte-toi.; `trop_de_ligues` 10 ligues maximum par joueur.

- Utilisée par : 09-social.js


### `ligue_rejoindre`

Rejoint une ligue avec son code.

- Paramètres : `p_token` (uuid), `p_code` (text)
- Retour : `json` · session

- Erreurs : `code_inconnu` Aucune ligue avec ce code.; `ligue_pleine` Cette ligue est complète (50 joueurs).; `session` Session expirée, reconnecte-toi.; `trop_de_ligues` 10 ligues maximum par joueur.

- Utilisée par : 03-etat.js, 09-social.js


### `ligue_quitter`

Quitte une ligue.

- Paramètres : `p_token` (uuid), `p_code` (text)
- Retour : `void` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : 10-evenements.js


### `ligue_classement`

Classement d'une ligue (membres seulement).

- Paramètres : `p_token` (uuid), `p_code` (text)
- Retour : `TABLE(pseudo text, diamants integer, gagnes integer, hebdo integer, deco jsonb)` · session

- Erreurs : `pas_membre` Vous ne faites pas partie de cette ligue.; `session` Session expirée, reconnecte-toi.

- Utilisée par : 09-social.js


### `mes_ligues`

Ligues du joueur.

- Paramètres : `p_token` (uuid)
- Retour : `TABLE(code text, nom text, membres integer)` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : 09-social.js


### `pieces_envoyer`

Envoie des pièces à un ami (montant minimum et plafond par jour).

- Paramètres : `p_token` (uuid), `p_pseudo` (text), `p_montant` (integer)
- Retour : `json` · session

- Erreurs : `montant_min` 10 pièces minimum.; `pas_amis` Vous n'êtes plus amis.; `pas_assez` Pas assez de pièces.; `plafond` Limite atteinte : 5 000 pièces envoyées maximum par jour.; `resync` Rechargez l'appli puis réessayez.; `soi_meme` Impossible.

- Utilisée par : 09-social.js


### `pieces_recevoir`

Récupère les pièces reçues.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Utilisée par : 09-social.js


## Chat, messages privés et appels


### `chat_lire`

Messages du salon général (après un identifiant).

- Paramètres : `p_apres` (bigint, défaut 0)
- Retour : `TABLE(id bigint, pseudo text, texte text, cree_le timestamp with time zone, deco jsonb)`

- Utilisée par : 09-social.js


### `chat_envoyer`

Envoie un message dans le salon (anti-flood, longueur limitée).

- Paramètres : `p_token` (uuid), `p_texte` (text)
- Retour : `json` · session

- Erreurs : `session` Session expirée, reconnecte-toi.; `trop_long` Message trop long (200 caractères maximum).; `trop_vite` Attends quelques secondes avant de redemander un code.; `vide` Aucune photo choisie.

- Utilisée par : 09-social.js


### `chat_modifs`

Messages modifiés ou supprimés parmi ceux affichés.

- Paramètres : `p_ids` (bigint[])
- Retour : `json`

- Utilisée par : chatpro.js


### `chat_reagir`

Réaction (emoji) à un message du salon.

- Paramètres : `p_token` (uuid), `p_msg` (bigint), `p_emoji` (text)
- Retour : `json` · session

- Erreurs : `emoji` Réaction non autorisée.; `message` Message introuvable.; `session` Session expirée, reconnecte-toi.

- Utilisée par : 09-social.js


### `chat_reactions_lire`

Réactions des messages affichés.

- Paramètres : `p_token` (uuid), `p_ids` (bigint[])
- Retour : `json` · session

- Utilisée par : 09-social.js


### `chat_signaler`

Signale un message du salon.

- Paramètres : `p_token` (uuid), `p_id` (bigint), `p_raison` (text)
- Retour : `json` · session

- Erreurs : `introuvable` Élément introuvable.; `soi_meme` Impossible.; `trop_signalements` Trop de signalements aujourd'hui.

- Utilisée par : chatpro.js


### `chat_supprimer`

Supprime son message du salon (pas utilisée par l'appli actuelle).

- Paramètres : `p_token` (uuid), `p_id` (bigint)
- Retour : `json` · session

- Erreurs : `interdit` Message bloqué : pas de liens, de réseaux sociaux (Snap, Insta…) ni de numéros de téléphone.; `introuvable` Élément introuvable.


### `chatm_lire`

Messages du chat d'un match.

- Paramètres : `p_match` (text), `p_apres` (bigint, défaut 0)
- Retour : `json`

- Utilisée par : 04-progression.js


### `chatm_envoyer`

Envoie un message dans le chat d'un match (filtre d'insultes).

- Paramètres : `p_token` (uuid), `p_match` (text), `p_texte` (text)
- Retour : `json` · session

- Erreurs : `insulte` Message bloqué : reste respectueux 🙏; `interdit` Message bloqué : pas de liens, de réseaux sociaux (Snap, Insta…) ni de numéros de téléphone.; `match` Match introuvable.; `trop_long` Message trop long (200 caractères maximum).; `trop_vite` Attends quelques secondes avant de redemander un code.; `vide` Aucune photo choisie.

- Utilisée par : 04-progression.js


### `chatm_comptes`

Nombre de messages dans le chat de chaque match.

- Paramètres : `p_ids` (text[])
- Retour : `json`

- Utilisée par : 04-progression.js


### `chatm_signaler`

Signale un message du chat d'un match.

- Paramètres : `p_token` (uuid), `p_id` (bigint)
- Retour : `json` · session

- Utilisée par : 04-progression.js


### `chatm_suppr`

Supprime un message du chat d'un match (administrateur).

- Paramètres : `p_token` (uuid), `p_id` (bigint)
- Retour : `void` · session

- Erreurs : `pas_admin` Ce compte n'est pas administrateur.

- Utilisée par : 04-progression.js


### `mp_lire`

Messages privés avec un ami.

- Paramètres : `p_token` (uuid), `p_pseudo` (text), `p_apres` (bigint, défaut 0)
- Retour : `TABLE(id bigint, moi boolean, texte text, cree_le timestamp with time zone, photo boolean)` · session

- Erreurs : `pas_amis` Vous n'êtes plus amis.

- Utilisée par : 09-social.js


### `mp_envoyer`

Envoie un message privé à un ami.

- Paramètres : `p_token` (uuid), `p_pseudo` (text), `p_texte` (text)
- Retour : `json` · session

- Erreurs : `bloque` Un des deux joueurs a bloqué l'autre.; `pas_amis` Vous n'êtes plus amis.; `trop_long` Message trop long (200 caractères maximum).; `trop_vite` Attends quelques secondes avant de redemander un code.; `vide` Aucune photo choisie.

- Utilisée par : mpx.js, 09-social.js


### `mp_extras`

Photos et réactions des messages privés affichés.

- Paramètres : `p_token` (uuid), `p_pseudo` (text), `p_ids` (bigint[])
- Retour : `json` · session

- Utilisée par : chatpro.js


### `mp_reagir`

Réaction (emoji) à un message privé.

- Paramètres : `p_token` (uuid), `p_id` (bigint), `p_emoji` (text)
- Retour : `json` · session

- Erreurs : `emoji` Réaction non autorisée.; `introuvable` Élément introuvable.

- Utilisée par : chatpro.js


### `mp_signaler`

Signale un message privé.

- Paramètres : `p_token` (uuid), `p_id` (bigint), `p_raison` (text)
- Retour : `json` · session

- Erreurs : `introuvable` Élément introuvable.; `trop_signalements` Trop de signalements aujourd'hui.

- Utilisée par : mpx.js


### `mp_supprimer`

Supprime son message privé (pas utilisée par l'appli actuelle).

- Paramètres : `p_token` (uuid), `p_id` (bigint)
- Retour : `json` · session

- Erreurs : `interdit` Message bloqué : pas de liens, de réseaux sociaux (Snap, Insta…) ni de numéros de téléphone.


### `appel_signal`

Échange les signaux d'un appel entre amis (WebRTC).

- Paramètres : `p_token` (uuid), `p_pseudo` (text), `p_data` (jsonb)
- Retour : `void` · session

- Erreurs : `bloque` Un des deux joueurs a bloqué l'autre.; `pas_amis` Vous n'êtes plus amis.; `trop_long` Message trop long (200 caractères maximum).; `trop_vite` Attends quelques secondes avant de redemander un code.

- Utilisée par : mpx.js


### `appel_lire`

Signaux d'appel reçus.

- Paramètres : `p_token` (uuid), `p_apres` (bigint, défaut 0)
- Retour : `TABLE(id bigint, de text, data jsonb)` · session

- Utilisée par : mpx.js


## Club et marché


### `club_classement`

Classement des clubs.

- Paramètres : aucun
- Retour : `json`

- Utilisée par : club.js


### `club_adversaires`

Adversaires possibles pour un match de club, selon la note de l'équipe.

- Paramètres : `p_token` (uuid), `p_note` (integer)
- Retour : `json` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : club.js


### `marche_lister`

Joueurs de club en vente sur le marché.

- Paramètres : `p_token` (uuid, défaut NULL)
- Retour : `json` · session

- Utilisée par : club.js


### `marche_vendre`

Met un joueur de son club en vente.

- Paramètres : `p_token` (uuid), `p_joueur` (jsonb), `p_prix` (integer)
- Retour : `json` · session

- Erreurs : `joueur` Joueur introuvable ou invalide.; `prix` Prix invalide.; `trop` 50 joueurs maximum à la fois.

- Utilisée par : club.js


### `marche_acheter`

Achète un joueur sur le marché.

- Paramètres : `p_token` (uuid), `p_id` (bigint)
- Retour : `json` · session

- Erreurs : `toi` Impossible d'acheter son propre joueur.; `vendu` Déjà vendu.

- Utilisée par : club.js


### `marche_retirer`

Retire sa mise en vente.

- Paramètres : `p_token` (uuid), `p_id` (bigint)
- Retour : `json` · session

- Erreurs : `introuvable` Élément introuvable.; `vendu` Déjà vendu.

- Utilisée par : club.js


## Notifications


### `notif_cle`

Clé publique pour s'abonner aux notifications (Web Push).

- Paramètres : aucun
- Retour : `text`

- Utilisée par : 05-partage.js


### `notif_abonner`

Abonne ce téléphone aux notifications, avec les réglages choisis.

- Paramètres : `p_token` (uuid), `p_sub` (jsonb), `p_prefs` (jsonb)
- Retour : `json` · session

- Erreurs : `abonnement_invalide` Abonnement aux notifications invalide.; `session` Session expirée, reconnecte-toi.

- Utilisée par : 05-partage.js


### `notif_desabonner`

Désabonne ce téléphone.

- Paramètres : `p_token` (uuid), `p_endpoint` (text)
- Retour : `void` · session

- Utilisée par : 05-partage.js


### `notif_etat`

Indique si ce téléphone est abonné et ses réglages.

- Paramètres : `p_token` (uuid), `p_endpoint` (text)
- Retour : `json` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : 05-partage.js


### `notif_test`

Envoie une notification de test.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `session` Session expirée, reconnecte-toi.

- Utilisée par : 10-evenements.js


## Aide et contact


### `assistant_restant`

Questions restantes aujourd'hui pour l'assistant NEXUS.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Utilisée par : ai.js


### `bug_signaler`

Signale un bug (texte et informations sur l'appareil).

- Paramètres : `p_token` (uuid), `p_texte` (text), `p_info` (jsonb, défaut NULL)
- Retour : `json` · session

- Erreurs : `trop_court` Décris le problème en quelques mots.; `trop_de_bugs` Tu as déjà envoyé 10 signalements aujourd'hui. Merci !

- Utilisée par : 09-social.js


### `contact_envoyer`

Formulaire de contact du site.

- Paramètres : `p_nom` (text), `p_email` (text), `p_texte` (text)
- Retour : `json`

- Erreurs : `email` Adresse e-mail invalide.; `trop_court` Décris le problème en quelques mots.; `trop_de_messages` Trop de messages : réessaie plus tard.


## Administration (compte administrateur seulement)


### `admin_stats`

Statistiques : comptes, joueurs actifs, paris, sur 14 jours.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `pas_admin` Ce compte n'est pas administrateur.

- Utilisée par : 09-social.js


### `admin_tableau`

Tableau de bord : entonnoir des nouveaux, cohortes par semaine, contrôle anti-triche, faux parrainages et comptes suspendus, santé du serveur.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `pas_admin` Ce compte n'est pas administrateur.

- Utilisée par : 09-social.js


### `admin_debannir`

Lève la suspension d'un compte suspendu pour faux parrainage : le compte revient et le parrainage reprend (bonus de bienvenue rendu, ou récompense du parrain versée s'il avait déjà 3 paris).

- Paramètres : `p_token` (uuid), `p_pseudo` (text)
- Retour : `json` · session

- Erreurs : `joueur_inconnu` Ce joueur n'existe plus.; `pas_admin` Ce compte n'est pas administrateur.; `pas_banni` Ce compte n'est pas suspendu.

- Utilisée par : 09-social.js


### `admin_donner`

Donne des pièces ou des diamants à des joueurs (50 au plus).

- Paramètres : `p_token` (uuid), `p_pseudos` (text[]), `p_montant` (integer), `p_type` (text, défaut c)
- Retour : `json` · session

- Erreurs : `aucun` Écris au moins un pseudo.; `montant` Montant entre 1 et 10 000 000.; `pas_admin` Ce compte n'est pas administrateur.; `trop` 50 joueurs maximum à la fois.

- Utilisée par : 09-social.js


### `admin_chercher`

Recherche de joueurs pour l'administration.

- Paramètres : `p_token` (uuid), `p_q` (text)
- Retour : `json` · session

- Erreurs : `pas_admin` Ce compte n'est pas administrateur.

- Utilisée par : 09-social.js


### `admin_bugs`

Bugs signalés.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `pas_admin` Ce compte n'est pas administrateur.

- Utilisée par : 09-social.js


### `admin_bug_suppr`

Supprime un bug signalé.

- Paramètres : `p_token` (uuid), `p_id` (bigint)
- Retour : `void` · session

- Erreurs : `pas_admin` Ce compte n'est pas administrateur.

- Utilisée par : 09-social.js


### `admin_signalements`

Signalements à traiter.

- Paramètres : `p_token` (uuid)
- Retour : `json` · session

- Erreurs : `pas_admin` Ce compte n'est pas administrateur.

- Utilisée par : mpx.js


### `admin_signalement_traiter`

Traite un signalement (et efface le message si besoin).

- Paramètres : `p_token` (uuid), `p_id` (bigint), `p_effacer` (boolean)
- Retour : `void` · session

- Erreurs : `pas_admin` Ce compte n'est pas administrateur.

- Utilisée par : mpx.js


## Fonctions internes de calcul (utilisées par le serveur, pas à appeler)

Ces fonctions servent aux calculs du serveur. Elles sont appelables mais n'ont pas d'usage pour une appli : `act_objet`, `assistant_lim`, `deco_classement`, `deco_de`, `mois_actuel`, `pieces_calc`, `pk_eval5`, `pk_eval7`, `rep_calc`, `semaine_actuelle`, `surv_auj`, `surv_id`, `tournoi_jour`.
