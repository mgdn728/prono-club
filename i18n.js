/* PronoClub — langue de l'appli (français / anglais)
   Chargé tout en haut de la page. En anglais, les textes sont traduits au moment où ils s'affichent :
   un dictionnaire de phrases exactes + quelques modèles pour les textes avec des nombres ou des noms.
   Un texte qui n'est pas encore dans le dictionnaire reste en français (on traduit écran par écran). */
(function(){
  'use strict';
  function pick(){
    try{const s=localStorage.getItem('pc_lang');if(s==='fr'||s==='en')return s}catch(e){}
    try{const q=new URLSearchParams(location.search).get('lang');if(q==='en'||q==='fr')return q}catch(e){}
    const L=(navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||'fr']).map(x=>String(x).toLowerCase());
    if(L.some(x=>x.startsWith('fr')))return 'fr';
    // téléphone réglé dans une autre langue mais en France (ou pays francophone) : on reste en français
    let tz='';try{tz=Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){}
    if(/^Europe\/(Paris|Brussels|Luxembourg|Monaco)|^Africa\/(Algiers|Casablanca|Tunis|Dakar|Abidjan)|^America\/(Montreal|Toronto)|^Indian\/Reunion|^America\/(Martinique|Guadeloupe|Cayenne)|^Pacific\/(Noumea|Tahiti)/.test(tz))return 'fr';
    return 'en';
  }
  const LANG=pick();
  window.PC_LANG=LANG;window.PC_LOC=LANG==='en'?'en-GB':'fr-FR';
  window.pcSetLang=function(l){try{localStorage.setItem('pc_lang',l)}catch(e){}location.reload()};
  document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-lang]');if(!a)return;e.preventDefault();e.stopPropagation();pcSetLang(a.dataset.lang)},true);
  if(LANG!=='en')return;
  document.documentElement.lang='en';

  const N=s=>s.replace(/[\u00a0\u202f]/g,' ').replace(/\s+/g,' ').trim();
  /* ---------- phrases exactes ---------- */
  const D={
  // barre du haut, menu du bas, onglets
  // bonus du Nouvel An (bonus.js)
  'BONUS DU NOUVEL AN':'NEW YEAR BONUS','Toutes les cotes':'All odds','De 00h00 à 00h05, heure de Paris':'From 12:00 to 12:05 am, Paris time','Le bonus commence dans':'The bonus starts in','C\'est parti ! Fin du bonus dans':'Go! The bonus ends in',
  'Prépare ton coupon maintenant et valide-le après minuit : seuls les paris validés pendant ces 5 minutes ont le bonus.':'Prepare your slip now and place it after midnight: only bets placed during these 5 minutes get the bonus.',
  'Valide ton coupon avant la fin du minuteur : après, les cotes redeviennent normales.':'Place your slip before the timer ends: after that, odds go back to normal.',
  'Préparer mon coupon':'Prepare my slip','Parier maintenant':'Bet now','Jeu gratuit, sans argent réel.':'Free game, no real money.','Cotes ×356 dans':'Odds ×356 in','Cotes ×356 : encore':'Odds ×356: left','BONNE ANNÉE 2027':'HAPPY NEW YEAR 2027','Toutes les cotes sont ×356':'All odds are ×356',
  'Bonus du Nouvel An':'New Year bonus','⏱ Le bonus ×356 est terminé : les cotes sont revenues à la normale.':'⏱ The ×356 bonus is over: odds are back to normal.','⏱ Le bonus ×356 s\'est terminé pendant la vérification : pari non placé, aucune pièce retirée.':'⏱ The ×356 bonus ended during the check: bet not placed, no coins taken.',
  '🎆 Cotes ×356 appliquées':'🎆 ×356 odds applied','🎆 Attends minuit pour valider':'🎆 Wait until midnight to place it','De 00h00 à 00h05, toutes les cotes sont ×356. Avant, la cote est normale.':'From 12:00 to 12:05 am, all odds are ×356. Before that, odds are normal.',
  'Attention : le solde de pièces est limité à 2 000 000.':'Note: the coin balance is limited to 2,000,000.','Attention : le solde de diamants est limité à 50 000 000.':'Note: the diamond balance is limited to 50,000,000.','Gain maximum : 2 000 000 000 par coupon. Baisse un peu ta mise.':'Maximum win: 2,000,000,000 per slip. Lower your stake a little.',
  'Matchs':'Matches','Live':'Live','Mes paris':'My bets','Coupon':'Slip','Boutique':'Shop','Jeux':'Games','Social':'Social',
  'Bonus':'Bonus','Noël':'Christmas','Pass':'Pass','Défi':'Challenge','Survivor':'Survivor','Club':'Club','Score exact':'Exact score','Grille':'Grid','Cote boostée':'Boosted odds','Combiné':'Accumulator','Événement':'Event','Inviter':'Invite',
  'Tout récupérer':'Collect all','Voir tous les bonus':'See all bonuses','Coffre du jour':'Daily chest','Mon compte':'My account','Messages privés':'Private messages','Mini-jeu':'Mini-game','Table de poker':'Poker table','Profil du joueur':'Player profile','Fermer':'Close','Notifications':'Notifications',
  'Série de jours de connexion':'Login streak','Diamants : ouvrir la boutique':'Diamonds: open the shop',
  // NEXUS, l'IA de PronoClub
  "NEXUS, l'IA de PronoClub":"NEXUS, the PronoClub AI","Parler à NEXUS, l'IA de PronoClub":"Talk to NEXUS, the PronoClub AI","NEXUS, l'IA du club":"NEXUS, the club's AI","💬 NEXUS":"💬 NEXUS","Conversations":"Conversations","Mémoire":"Memory","Nouvelle conversation":"New conversation","Demande à NEXUS…":"Ask NEXUS…","Ta question":"Your question","Envoyer":"Send","Arrêter la réponse":"Stop the answer","Retour":"Back","‹ Retour":"‹ Back","Les pronostics sont des estimations. Jeu gratuit, sans argent réel.":"Predictions are estimates. Free game, no real money.","Tous les matchs":"All matches","On regarde ce match ?":"Shall we look at this match?","Que veux-tu savoir ?":"What would you like to know?","Je connais les cotes, la forme des équipes et tous les paris proposés sur cette affiche.":"I know the odds, the teams' form and every bet available on this match.","Je consulte les vrais matchs, tes paris et le Web avant de répondre. Je sépare toujours les faits de mes estimations.":"I check real matches, your bets and the web before answering. I always separate facts from my estimates.","Explique-moi les stats de ce match":"Explain this match's stats","Quel score exact ?":"What exact score?","Quel score / écart probable ?":"What likely score or margin?","Les deux équipes marquent ?":"Will both teams score?","Plus ou moins de points ?":"Over or under on points?","Quel buteur choisir ?":"Which goalscorer should I pick?","Quel est le pari le plus sûr ?":"What is the safest bet?","Fais-moi un combiné sur ce match":"Build me an accumulator on this match","Quels sont les matchs les plus sûrs aujourd'hui ?":"Which matches are the safest today?","Analyse mes derniers paris":"Analyse my latest bets","Donne-moi un pronostic du jour":"Give me a prediction for today","C'est quoi une cote ?":"What are odds?","Ce que NEXUS a consulté":"What NEXUS checked","Consulte les matchs":"Checking the matches","Regarde tes paris":"Looking at your bets","Calcule le combiné":"Working out the accumulator","Cherche sur le Web":"Searching the web","Lit une page":"Reading a page","Retient une préférence":"Remembering a preference","La réponse n'a pas pu être terminée.":"The answer could not be completed.","Réponse arrêtée":"Answer stopped","Réponse de NEXUS terminée":"NEXUS has finished answering","Sources":"Sources","Copier":"Copy","Refaire":"Redo","Réessayer":"Try again","Réponse copiée":"Answer copied","Copie impossible sur ce téléphone.":"Copying isn't possible on this phone.","Hier":"Yesterday","Ce que NEXUS retient de moi":"What NEXUS remembers about me","Supprimer cette conversation":"Delete this conversation","Une conversation sans nouveau message est effacée au bout de 90 jours.":"A conversation with no new message is deleted after 90 days.","Supprimer toutes les conversations":"Delete all conversations","Aucune conversation":"No conversations","Tes échanges avec NEXUS apparaîtront ici.":"Your chats with NEXUS will appear here.","NEXUS retient tes préférences sportives pour mieux te répondre.":"NEXUS remembers your sports preferences to give you better answers.","Oublier":"Forget","Tout oublier":"Forget everything","Rien pour le moment":"Nothing yet","Dis par exemple à NEXUS quelle équipe tu suis : il s'en souviendra.":"For example, tell NEXUS which team you follow: it will remember.","Connexion impossible. Vérifie ta connexion et réessaie.":"Unable to connect. Check your connection and try again.","NEXUS est indisponible pour le moment.":"NEXUS is unavailable right now.","NEXUS est très demandé en ce moment. Réessaie dans quelques secondes : ta question n'a pas été décomptée.":"NEXUS is very busy right now. Try again in a few seconds: your question was not counted.","NEXUS est déjà en train de répondre dans cette conversation.":"NEXUS is already answering in this conversation.","Connecte-toi pour parler à NEXUS.":"Log in to talk to NEXUS.","Crée ton compte gratuit pour parler à NEXUS.":"Create your free account to talk to NEXUS.","Cette conversation n'existe plus.":"This conversation no longer exists.","🧠 L'analyse de NEXUS":"🧠 NEXUS analysis","🔮 NEXUS analyse le match… (jusqu'à une minute)":"🔮 NEXUS is analysing the match… (up to a minute)",
  // PronoClub 4.0 : navigation, accueil, tableau de bord
  'cette semaine':'this week','ce mois':'this month','Classements':'Leaderboards','NEXUS IA':'NEXUS AI','Mon Club':'My Club','Progression':'Progress','Premium':'Premium','Mon Premium':'My Premium','Menu':'Menu','Le Survivant':'The Survivor','Amis':'Friends','Ligues':'Leagues','Inviter des amis':'Invite friends','Autres pages':'More pages','PronoClub, accueil':'PronoClub, home','Mon profil':'My profile','Fermer le menu':'Close menu','Ouvrir le menu':'Open menu',
  "Les vrais matchs. Tes pronos. Jamais d'argent réel.":'Real matches. Your picks. Never real money.','Voir les matchs':'See the matches','Créer mon compte gratuit':'Create my free account',
  "L'analyste sportif des membres Premium":'The sports analyst for Premium members','Ton analyste sportif, prêt à répondre':'Your sports analyst, ready to answer',
  'Bonsoir':'Good evening','Bonjour':'Hello','Membre Premium':'Premium member','Aucun prono terminé':'No settled pick yet','Forme':'Form',"Tes 10 derniers pronos s'afficheront ici":'Your last 10 picks will show here','Meilleure cote':'Best odds','Derniers pronos':'Latest picks','Tout voir':'See all','Perdu':'Lost','Rendu':'Refunded',
  'Ton historique commence ici. Choisis une cote, ou laisse Prono Express te présenter les matchs un par un.':'Your history starts here. Tap some odds, or let Prono Express show you the matches one by one.','Lancer Prono Express':'Start Prono Express',
  'Événements':'Events','Tous les bonus':'All bonuses','Voir':'Open','Calendrier de Noël':'Christmas calendar','Une case à ouvrir':'One box to open','Pass de saison':'Season pass','Un palier à récupérer':'One tier to collect','Choisis ton équipe':'Pick your team','Trouve le score du jour':"Guess today's score",'Un match, une cote en plus':'One match, better odds','Combiné du jour':'Accumulator of the day','Trois favoris en un geste':'Three favourites in one tap','Défi du jour':'Daily challenge','Raté cette fois, reviens demain':'Missed this time, come back tomorrow','Réponse après le match':'Answer after the match','La Grille du jour':'Grid of the day','Pronostique les gros matchs':'Predict the big matches',
  'À suivre':'Up next','Bonus à récupérer':'Bonuses to collect','Coffre, calendrier, missions':'Chest, calendar, missions','Missions réussies':'Missions completed','Récompense à prendre':'Reward to collect',"Demandes d'amis":'Friend requests','En attente de ta réponse':'Waiting for your answer','Pronos en cours':'Active picks','Prono en cours':'Active pick','Réglés dès le résultat officiel':'Settled once the result is official','Nouveaux messages':'New messages','Dans le salon du club':'In the club lounge','Alertes coupées':'Alerts are off','Être prévenu des résultats':'Get notified of results',"Tout est à jour. Rien ne t'attend pour le moment.":'All caught up. Nothing is waiting for you.',
  'Prono gagné':'Winning pick','Prono perdu':'Losing pick','Le détail est dans Mes paris':'Details are in My bets','Validé':'Placed','Depuis ta dernière visite':'Since your last visit',
  // accueil
  'Tout':'All','Football':'Football','Basket':'Basketball','Tennis':'Tennis','Hockey':'Hockey','Rugby':'Rugby','Handball':'Handball','Ping-pong':'Table tennis','MMA':'MMA','Volley':'Volleyball','Toutes':'All',
  'À la une':'Top picks','Les grosses affiches, tous sports':'The biggest games, all sports',"Aujourd'hui":'Today','Demain':'Tomorrow','Fiche du match ›':'Match page ›','Fiche du match':'Match page','Masquer les paris ▲':'Hide bets ▲','Pari en cours':'Bet placed','● En direct':'● Live','Terminé':'Finished','Résultat bientôt':'Result soon',
  'Défier un ami sur ce match':'Challenge a friend on this match','⚔️ Défier':'⚔️ Challenge','💬 Chat':'💬 Chat','🔮 Analyse IA 👑':'🔮 AI analysis 👑','📊 Avant-match':'📊 Pre-match',
  'Forme sur les 5 derniers matchs (V victoire · N nul · D défaite)':'Form over the last 5 games (V win · N draw · D loss)','Classement':'Standings',
  '🎁 20 000 pièces offertes, sans argent réel':'🎁 20,000 free coins, no real money','Touche une cote pour faire ton premier prono.':'Tap the odds to make your first pick.','Créer mon compte':'Create my account','❓ Comment ça marche':'❓ How it works',
  'Nouveau':'New','Jouer':'Play','Ouvrir Prono Express':'Open Prono Express',
  // marchés
  'Résultat du match':'Match result','Double chance':'Double chance','Les deux équipes marquent':'Both teams to score','Oui':'Yes','Non':'No','Match nul':'Draw','Nul':'Draw',
  'Nombre exact de buts':'Exact number of goals','Nombre de buts pair ou impair':'Odd or even number of goals','Pair (0, 2, 4…)':'Even (0, 2, 4…)','Impair (1, 3, 5…)':'Odd (1, 3, 5…)',
  'Gagner sans encaisser de but':'Win to nil','Écart de buts':'Winning margin','Écart de victoire':'Winning margin','Résultat + les deux équipes marquent':'Result + both teams to score',
  'Handicap -1,5 (gagner de 2 buts ou +)':'Handicap -1.5 (win by 2+ goals)','Vainqueur (prolongations incluses)':'Winner (incl. overtime)','Vainqueur':'Winner','Autre':'Other',
  '🧩 Plusieurs paris de ce match dans le coupon +':'🧩 Several bets on this match in the slip +','combiné même match':'same-game parlay','🧩 Combiné même match':'🧩 Same-game parlay',
  // coupon
  'Votre coupon est vide.':'Your slip is empty.',"Cliquez sur une cote pour l'ajouter.":'Tap the odds to add a pick.','Il vous reste':'You have','à parier aujourd\'hui.':'left to bet today.',
  'Simple':'Single','Mise':'Stake','Mise totale':'Total stake','Gain possible':'Potential win','Mes paris en cours':'My active bets','🚀 Ma progression':'🚀 My progress','Missions, badges et XP ›':'Missions, badges and XP ›','🧠 Profil de pronostiqueur':'🧠 Tipster profile','🏅 Badges':'🏅 Badges','cote moyenne':'average odds','Placer un pari':'Place a bet','Gagner un pari':'Win a bet','Gagner à cote 3 ou plus':'Win at odds of 3 or more','Réussir une mission':'Complete a mission','Gagner un duel':'Win a duel','Ouvrir le coffre du jour':'Open the daily chest','gagnés prévus par les cotes → gagnés':'wins expected from the odds → wins','🧩 Combinés':'🧩 Combos','Encore trop peu de paris terminés pour juger son flair.':'Too few finished bets yet to judge their instinct.','Gagne plus souvent que ce que prévoyaient les cotes 👍':'Wins more often than the odds predicted 👍','Gagne un peu moins souvent que ce que prévoyaient les cotes.':'Wins a little less often than the odds predicted.','Gagne à peu près aussi souvent que ce que prévoyaient les cotes.':'Wins about as often as the odds predicted.','Mes paris en direct':'My live bets','Quand un but rend ton pari gagnant ou le met en danger':'When a goal puts your bet in a winning position or in danger','🌙 Jamais la nuit (de 23 h à 8 h) et 10 notifications par jour au maximum.':'🌙 Never at night (11 pm to 8 am) and at most 10 notifications a day.','📈 Mes stats':'📈 My stats','Depuis le début':'All time','30 derniers jours':'Last 30 days','Par sport':'By sport','Par type de pari':'By bet type','Par cote':'By odds','Paris':'Bets','Réussite':'Win rate','Prévu':'Expected','10 derniers paris':'Last 10 bets','meilleure série de paris gagnés':'best winning streak','gagnés prévus par les cotes → gagnés pour de vrai':'wins expected from the odds → actual wins','Résultat / vainqueur':'Result / winner','Double chance':'Double chance','Plus / moins':'Over / under','Handicap / écart':'Handicap / margin','Score exact':'Correct score','Buteur':'Goalscorer','Combiné même match':'Same-match combo','Autres paris':'Other bets','🧩 Combinés (plusieurs matchs)':'🧩 Combos (several matches)','🧩 Plusieurs sports':'🧩 Several sports','Moins de 1,50':'Under 1.50','1,50 à 2,00':'1.50 to 2.00','2,00 à 3,00':'2.00 to 3.00','3,00 à 5,00':'3.00 to 5.00','5,00 et plus':'5.00 and above','Tu gagnes plus souvent que ce que prévoyaient les cotes : bon flair !':'You win more often than the odds predicted: good instinct!','Tu gagnes un peu moins souvent que ce que prévoyaient les cotes. Regarde ci-dessous où tu réussis le mieux.':'You win a little less often than the odds predicted. See below where you do best.','Tu gagnes à peu près aussi souvent que ce que prévoyaient les cotes.':'You win about as often as the odds predicted.','Prédiction PronoClub':'PronoClub prediction','Prédiction':'Prediction','Score le plus probable':'Most likely score','Total de points attendu':'Expected total points','Pas de cotes pour ce match : pas de prédiction.':'No odds for this match: no prediction.','En direct':'Live','Match en cours':'In progress','Tout voir ›':'See all ›','Gagnant pour l\'instant':'Winning so far','Perdant pour l\'instant':'Losing so far','Match terminé · validation du résultat':'Full time · confirming the result','À venir':'Upcoming','Valider le pari':'Place bet','Si je gagne, je veux :':'If I win, I want:','💎 Des diamants':'💎 Diamonds','🪙 Des pièces':'🪙 Coins',
  'Les diamants comptent pour le classement et servent dans la boutique.':'Diamonds count for the leaderboard and can be spent in the shop.',
  "Les pièces gagnées s'ajoutent à tes pièces pour rejouer. Elles ne comptent pas pour le classement.":'Coins you win are added to your coins to play again. They do not count for the leaderboard.',
  'Bonus utilisables sur un seul pari (1 simple ou 1 combiné).':'Bonuses can only be used on one bet (1 single or 1 accumulator).','🚀 Boost +10 %':'🚀 Boost +10%','🛡️ Assurance':'🛡️ Insurance','Max':'Max',
  'Un combiné demande au moins 2 sélections.':'An accumulator needs at least 2 picks.','Indiquez une mise pour chaque pari.':'Enter a stake for each bet.',
  "Un des matchs a commencé ou ce pari n'est plus disponible : retirez-le du coupon.":'One of the matches has started or this bet is no longer available: remove it from the slip.',
  '⏸ Paris en direct suspendus quelques instants, réessaie dans quelques secondes.':'⏸ Live betting suspended for a moment, try again in a few seconds.',
  "Tu as déjà joué la cote boostée aujourd'hui.":'You have already played the boosted odds today.','Cote boostée : mise maximum 10 000 pièces.':'Boosted odds: maximum stake 10,000 coins.',
  '12 sélections maximum':'12 picks maximum',
  // pari validé
  'Pari validé !':'Bet placed!','📤 Partager mon coupon':'📤 Share my slip','🔔 Me prévenir quand le résultat tombe':'🔔 Notify me when the result is in','Super !':'Great!','Plus tard':'Later','OK':'OK',
  'Ton premier prono est lancé !':'Your first pick is in!','Crée ton compte gratuit pour':'Create your free account to','garder ce pari':'keep this bet',', être prévenu du résultat et recevoir':', get notified of the result and receive','pièces chaque jour':'coins every day',
  "Ça prend 30 secondes. Jamais d'argent réel.":'It takes 30 seconds. Never any real money.',
  // Prono Express
  '⚡ Prono Express':'⚡ Prono Express','Prono Express':'Prono Express','⚡ Tout':'⚡ All','Passer':'Skip','Mon coupon':'My slip','Ton coupon':'Your slip','Voir mon coupon':'See my slip','Annuler le dernier choix':'Undo last pick','Passer ce match':'Skip this match','Retirer':'Remove',
  "Glisse la carte vers l'équipe qui va gagner":'Swipe the card towards the team that will win','ou touche directement une cote':'or just tap the odds',
  '✅ Bien vu ! Ton prono est dans le coupon. Encore un ou deux ?':'✅ Nice! Your pick is in the slip. One or two more?',
  '🧾 Ton coupon express':'🧾 Your express slip','🧩 Combiné':'🧩 Accumulator','📋 Paris simples':'📋 Single bets','Mise par pari':'Stake per bet','✅ Valider mon coupon':'✅ Place my slip','Revoir les matchs':'See the matches again',
  'Tu as déjà un pari sur ce match':'You already have a bet on this match','Pas de match à venir ici pour le moment':'No upcoming match here for now','Choisis un autre sport ou reviens un peu plus tard.':'Pick another sport or come back a bit later.',
  'Tu as vu tous les matchs':'You have seen every match',"Tu n'as rien choisi cette fois. Change de sport ou recommence.":"You didn't pick anything this time. Change sport or start again.",'Recommencer':'Start again',
  'Ton coupon est vide':'Your slip is empty','Glisse des cartes pour ajouter des pronos.':'Swipe cards to add picks.','Choisir des matchs':'Pick matches',
  "12 pronos maximum dans un coupon : valide-le d'abord":'12 picks maximum in a slip: place it first',
  // première visite
  'Les pronos entre potes,':'Sports predictions with friends,','sur les vrais matchs.':'on real matches.','pièces offertes':'free coins','chaque jour':'every day','Foot, basket, tennis, rugby…':'Football, basketball, tennis, rugby…','les vrais matchs':'real matches',
  '100 % gratuit':'100% free',", jamais d'argent réel":', never any real money','🎯 Faire mon premier prono':'🎯 Make my first pick',"J'ai déjà un compte":'I already have an account',"Voir l'appli":'See the app','Les matchs arrivent…':'Matches are loading…','Bienvenue sur PronoClub':'Welcome to PronoClub',
  // compte
  'Connexion':'Log in','Créer un compte':'Create an account','Se connecter':'Log in','Pseudo':'Username','Pseudo ou adresse e-mail':'Username or email','Mot de passe':'Password','Mot de passe oublié ?':'Forgot password?','Adresse e-mail':'Email address',
  'Au moins 6 caractères.':'At least 6 characters.','3 à 20 caractères : lettres, chiffres, _ . -':'3 to 20 characters: letters, numbers, _ . -','Continuer':'Continue','Continuer avec Google':'Continue with Google','Continuer sans compte':'Continue without an account','ou':'or',
  "J'accepte de recevoir par e-mail les nouveautés, bonus et offres de PronoClub. Je peux me désabonner à tout moment.":'I agree to receive PronoClub news, bonuses and offers by email. I can unsubscribe at any time.',
  'En créant un compte, tu acceptes les':'By creating an account, you accept the',"conditions d'utilisation":'terms of use','et la':'and the','politique de confidentialité':'privacy policy',
  'Pseudo : 3 à 20 caractères (lettres, chiffres, _ . -).':'Username: 3 to 20 characters (letters, numbers, _ . -).','Le mot de passe doit faire au moins 6 caractères.':'The password must be at least 6 characters long.','Ce pseudo est déjà pris.':'This username is already taken.',
  'Trop de tentatives : réessaie dans 15 minutes.':'Too many attempts: try again in 15 minutes.','Bon retour !':'Welcome back!','Voir mes paris':'See my bets','Où j\'en suis face à mes amis':'How I rank among my friends','👥 Amis':'👥 Friends','Entre amis':'Among friends','Entre amis cette semaine':'Among friends this week','Toi et tes amis, sur les diamants gagnés cette semaine. Remis à zéro chaque lundi.':'You and your friends, by diamonds won this week. Reset every Monday.','Ajoute des amis pour vous comparer chaque semaine.':'Add friends to compare with each other every week.','🤝 Trouver des amis':'🤝 Find friends','Personne n\'a encore gagné de diamants cette semaine : le premier pari gagnant prend la tête.':'Nobody has won diamonds yet this week: the first winning bet takes the lead.','Ce compte est suspendu. Si c\'est une erreur, écris-nous depuis la page Contact.':'This account is suspended. If this is a mistake, write to us from the Contact page.','🎁 Compte créé ! Pas de bonus de parrainage : tu utilises la même connexion internet que ton parrain. Tu peux jouer normalement.':'🎁 Account created! No referral bonus: you are on the same internet connection as your referrer. You can play normally.','Pseudo, e-mail ou mot de passe incorrect.':'Wrong username, email or password.','Adresse e-mail invalide.':'Invalid email address.','Cette adresse e-mail est déjà utilisée par un autre compte.':'This email address is already used by another account.','Session expirée, reconnectez-vous.':'Session expired, please log in again.',
  'Connexion impossible. Vérifiez votre réseau et réessayez.':'Unable to connect. Check your network and try again.',
  // installation
  "Installe l'appli PronoClub":'Install the PronoClub app',"Installer l'appli PronoClub":'Install the PronoClub app',"Gratuite, sans téléchargement sur un store : 10 secondes et c'est fait.":"Free, no app store download: it takes 10 seconds.",
  'Plus rapide,':'Faster,','en plein écran':'full screen','quand tes paris sont gagnés':'when your bets win',"L'icône PronoClub sur ton écran d'accueil":'The PronoClub icon on your home screen',"📲 Installer l'appli":'📲 Install the app',"✅ Je l'ai déjà":'✅ I already have it',
  "👍 Ouvre PronoClub depuis l'icône sur ton écran d'accueil":'👍 Open PronoClub from the icon on your home screen','📲 Installer sur Android':'📲 Install on Android','Touchez le menu':'Tap the menu','en haut à droite de Chrome.':'at the top right of Chrome.',
  'Choisissez':'Choose',"« Installer l'application »":'“Install app”',"(ou « Ajouter à l'écran d'accueil »).":'(or “Add to Home screen”).','Confirmez avec':'Confirm with','Installer':'Install','💻 Sur ordinateur':'💻 On a computer','📋 Copier le lien':'📋 Copy the link',
  '📲 Installer sur iPhone (10 secondes)':'📲 Install on iPhone (10 seconds)','📲 Encore une étape':'📲 One more step',
  // série, bonus
  'Série de 1 jour':'1-day streak',
  // pied de page court
  'Guides':'Guides','Lexique':'Glossary','À propos':'About','Pronos du jour':"Today's picks",'Meilleurs pronostiqueurs du mois':'Best tipsters of the month','Pronostic Ligue 1':'Ligue 1 predictions','Pronostic Ligue des champions':'Champions League predictions','Bilan de nos pronos':'Our picks record','Analyser un match':'Analysing a match','Règles':'Rules',
  'Paris sportifs gratuits sur les vrais matchs.':'Free sports betting on real matches.',
  'Revenez demain pour':'Come back tomorrow for',
  'Nouvelle saison : tout le monde repart à égalité':'New season: everyone starts level',"C'est parti !":"Let's go!",'misées · gain possible':'staked · potential win','pièces':'coins','diamants':'diamonds','En cours et terminés':'In progress and finished','🏀 Basket':'🏀 Basketball',
  'Prochain palier':'Next tier','Palier':'Tier','pièces virtuelles':'virtual coins',
  };
  const DN={};for(const k in D)DN[N(k)]=D[k];
  /* ---------- modèles (textes avec nombres ou noms) ---------- */
  const dec=x=>x.replace(/(\d),(\d)/g,'$1.$2');
  const P=[
    [/^En direct · (.+)$/,'Live · $1'],[/^Dans (\d.*)$/,'In $1'],[/^Niveau (\d+)$/,'Level $1'],[/^Mon profil, niveau (\d+)$/,'My profile, level $1'],[/^Récupérer (\d+) bonus$/,(m,a)=>'Collect '+a+(a==='1'?' bonus':' bonuses')],[/^Série : (\d+) jours?$/,(m,a)=>'Streak: '+a+(a==='1'?' day':' days')],
    [/^\+([\d ,.]+) pièces dans (.+)$/,'+$1 coins in $2'],[/^Plafond de ([\d ,.]+) pièces atteint$/,'$1 coin limit reached'],[/^(\d[\d ,.]*) gagnés? sur (?:les )?(\d[\d ,.]*)( derniers)?(?: pronos)?$/,(m,a,b,c)=>a+' won out of '+(c?'the last ':'')+b],[/^([\d ,.]+) diamants gagnés$/,'$1 diamonds won'],
    [/^En cours · (.+)$/,(m,a)=>'Active · '+(a==='Match nul'?'Draw':a)],[/^Encore (\d.*)$/,'$1 left'],[/^([\d ,.]+) diamants en jeu$/,'$1 diamonds up for grabs'],[/^Gagné, \+([\d ,.]+) diamants$/,'Won, +$1 diamonds'],[/^Gratuit, ([\d ,.]+) diamants si tu as bon$/,'Free, $1 diamonds if you are right'],
    [/^(\d+) pronos (gagnés|perdus)$/,(m,a,b)=>a+(b==='gagnés'?' winning picks':' losing picks')],[/^(\d+) perdus? en même temps$/,'$1 lost at the same time'],[/^(\d+) paris simples$/,'$1 single bets'],
    [/^\+(\d+) paris ▼$/,'+$1 bets ▼'],
    [/^([\d ,.]+) matchs à parier en ce moment$/,'$1 matches to bet on right now'],
    [/^Glisse les matchs, ton coupon se remplit tout seul · (\d+) matchs$/,'Swipe through the matches, your slip fills itself · $1 matches'],
    [/^Continuer à choisir \((\d+) matchs restants\)$/,'Keep picking ($1 matches left)'],
    [/^Aujourd'hui · (.+)$/,'Today · $1'],[/^Demain · (.+)$/,'Tomorrow · $1'],
    [/^Gain possible (.+)$/,'Potential win $1'],[/^(\d+) en direct · (\d+) au total$/,'$1 live · $2 in total'],[/^(\d+) au total$/,'$1 in total'],[/^Début à (.+)$/,'Starts at $1'],[/^⭐ Niveau (\d+)$/,'⭐ Level $1'],[/^Niv\. (\d+) · (.+) XP$/,'Lv. $1 · $2 XP'],[/^(\d+) % de réussite · (.+)\sgagnés?\ssur\s(.+)$/,'$1% win rate · $2\u00a0won\u00a0out\u00a0of\u00a0$3'],[/^(\d+) paris$/,'$1 bets'],[/^de réussite \((\d+) \/ (\d+)\)$/,'win rate ($1 / $2)'],[/^de réussite \((\d+) gagnés sur (\d+)\)$/,'win rate ($1 won out of $2)'],[/^bilan en diamants \((.+) % de la mise\)$/,'diamond balance ($1% of stakes)'],[/^bilan en pièces \((.+) % de la mise\)$/,'coin balance ($1% of stakes)'],[/^plus gros gain \((.+), cote (.+)\)$/,'biggest win ($1, odds $2)'],[/^Plus de ([\d,]+) buts$/,(m,a)=>'Over '+a.replace(',','.')+' goals'],[/^Calculé à partir des cotes des bookmakers \(leur marge retirée\) et du modèle de score de PronoClub\. Vérifié sur ([\d  ,.]+) matchs réels : ce qui était annoncé entre (\d+) et (\d+) % est arrivé (\d+) % du temps\. Une prédiction n'est jamais une certitude\.$/,(m,n,a,b,c)=>'Based on bookmaker odds (their margin removed) and the PronoClub score model. Checked on '+n.trim()+' real matches: what was given between '+a+' and '+b+'% happened '+c+'% of the time. A prediction is never a certainty.'],[/^● Mi-temps$/,'● Half-time'],[/^● En direct$/,'● Live'],[/^cote (.+)$/,(m,a)=>'odds '+dec(a)],
    [/^🧾 Coupon · (\d+)$/,'🧾 Slip · $1'],[/^Live \((\d+)\)$/,'Live ($1)'],[/^Social \((\d+)\)$/,'Social ($1)'],
    [/^Série de (\d+) jours$/,'$1-day streak'],[/^(\d+) pronos?$/,(m,a)=>a+(a==='1'?' pick':' picks')],[/^(\d+) paris$/,'$1 bets'],
    [/^(\d+) matchs$/,'$1 matches'],
    [/^(\d+) questions? restantes?$/,(m,a)=>a+(a==='1'?' question left':' questions left')],[/^Compare (.+) et (.+)$/,'Compare $1 and $2'],[/^Tu as utilisé tes (\d+) questions du jour\. Reviens demain !$/,'You have used your $1 questions for today. Come back tomorrow!'],
    [/^Nombre de buts : plus\/moins de (.+)$/,(m,a)=>'Total goals: over/under '+dec(a)],[/^Total de points : plus\/moins de (.+)$/,(m,a)=>'Total points: over/under '+dec(a)],
    [/^Total de buts : plus\/moins de (.+)$/,(m,a)=>'Total goals: over/under '+dec(a)],[/^Total de jeux : plus\/moins de (.+)$/,(m,a)=>'Total games: over/under '+dec(a)],
    [/^Plus de (.+)$/,(m,a)=>'Over '+dec(a)],[/^Moins de (.+)$/,(m,a)=>'Under '+dec(a)],[/^Handicap \((.+)\)$/,(m,a)=>'Handicap ('+dec(a)+')'],
    [/^Nul & Oui$/,'Draw & Yes'],[/^(.+) & Oui$/,'$1 & Yes'],[/^(.+) & Non$/,'$1 & No'],
    [/^(.+) ou nul$/,'$1 or draw'],[/^Nul ou (.+)$/,'Draw or $1'],
    [/^(.+) d'un but$/,'$1 by 1 goal'],[/^(.+) de 3 buts ou \+$/,'$1 by 3+ goals'],[/^(.+) de (\d+) buts$/,'$1 by $2 goals'],
    [/^(.+) de (\d+) à (\d+)$/,'$1 by $2 to $3'],[/^(.+) de (\d+) ou \+$/,'$1 by $2+'],[/^(.+) marque$/,'$1 to score'],
    [/^0 but$/,'0 goals'],[/^1 but$/,'1 goal'],[/^(\d) buts$/,'$1 goals'],[/^(\d) buts ou \+$/,'$1+ goals'],
    [/^Prochain palier : (\d+) jours \((.+)\)$/,'Next tier: $1 days ($2)'],
    [/^Matchs réels · résultats mis à jour plusieurs fois par jour \(dernière vérification (.+)\)\.$/,'Real matches · results updated several times a day (last check $1).'],
    [/^Fiche (.+)$/,'$1 page'],[/^Suivre (.+)$/,'Follow $1'],
    [/^([\d ,.]+) pièces$/,'$1 coins'],[/^([\d ,.]+) diamants$/,'$1 diamonds'],[/^([\d ,.]+) pièces de bonus$/,'$1 bonus coins'],
    [/^([\d ,.]+) pièces offertes chaque jour !$/,'$1 free coins every day!'],[/^([\d ,.]+) pièces chaque jour$/,'$1 coins every day'],[/^([\d ,.]+) pièces offertes$/,'$1 free coins'],
    [/^([\d ,.]+) pièces du jour \+$/,"$1 coins today +"],
    [/^Pas assez de pièces \(il vous reste (.+)\)\.$/,'Not enough coins (you have $1 left).'],[/^Pas assez de pièces \((.+)\)$/,'Not enough coins ($1)'],
    [/^⬅ (.+) · (.+) ➡ · ⬆ Nul · ⬇ Passer$/,'⬅ $1 · $2 ➡ · ⬆ Draw · ⬇ Skip'],[/^⬅ (.+) · (.+) ➡ · ⬇ Passer$/,'⬅ $1 · $2 ➡ · ⬇ Skip'],[/^⬅ (.+) · (.+) ➡ · ⬆ nul$/,'⬅ $1 · $2 ➡ · ⬆ draw'],
    [/^🔥 (.+) des joueurs misent sur (.+) · (\d+) paris$/,'🔥 $1 of players back $2 · $3 bets'],[/^des joueurs misent sur (.+) · (\d+) paris$/,'of players back $1 · $2 bets'],
    [/^(\d+)e du classement$/,'#$1 in the table'],[/^du classement$/,'in the table'],
    [/^👋 Bienvenue (.+) !$/,'👋 Welcome $1!'],
    [/^Mise maximum : ([\d ,.]+) pièces par pari\.$/,'Maximum stake: $1 coins per bet.'],[/^Limite du jour : ([\d ,.]+) pièces misées sur les matchs\. Il te reste ([\d ,.]+) pièces à miser aujourd'hui\.$/,"Daily limit: $1 coins staked on matches. You can still stake $2 coins today."],[/^Tu as atteint la limite du jour \(([\d ,.]+) pièces misées sur les matchs\)\. Reviens demain !$/,'You have reached the daily limit ($1 coins staked on matches). Come back tomorrow!'],
    [/^🎁 ([\d ,.]+) pièces offertes, sans argent réel$/,'🎁 $1 free coins, no real money'],[/^(.*)\(Écosse\)$/,'$1(Scotland)'],[/^(.+) ([+-]\d+),(\d)$/,'$1 $2.$3'],
    [/^([A-Z0-9][^·.]{0,34}) ou ([A-Z0-9][^·.]{0,34})$/,'$1 or $2'],
  ];
  function tr(raw){
    const k=N(raw);if(!k||!/[A-Za-zÀ-ÿ]/.test(k))return null;
    let v=DN[k];
    if(v==null){for(const [re,rp] of P){if(re.test(k)){v=k.replace(re,rp);break}}}
    if(v==null||v===k)return null;
    const m=raw.match(/^(\s*)[\s\S]*?(\s*)$/);return (m?m[1]:'')+v+(m?m[2]:'');
  }
  const ATTR=['placeholder','title','aria-label'];
  function trEl(el){for(const a of ATTR){const v=el.getAttribute&&el.getAttribute(a);if(v){const t=tr(v);if(t!=null)el.setAttribute(a,t)}}}
  function walk(root){
    if(!root)return;
    if(root.nodeType===3){const t=tr(root.nodeValue);if(t!=null)root.nodeValue=t;return}
    if(root.nodeType!==1)return;
    const tag=root.tagName;if(tag==='SCRIPT'||tag==='STYLE'||tag==='TEXTAREA')return;
    if(root.id==='footEn')return;
    trEl(root);
    const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT,{acceptNode:n=>n.nodeType===1&&(n.tagName==='SCRIPT'||n.tagName==='STYLE'||n.tagName==='TEXTAREA'||n.isContentEditable)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT});
    let n;while(n=w.nextNode()){if(n.nodeType===3){const t=tr(n.nodeValue);if(t!=null)n.nodeValue=t}else trEl(n)}
  }
  window.PC_TR=walk;
  /* ---------- pied de page (texte long) : version anglaise complète ---------- */
  const FOOT='<section class="hab" id="footEn"><h1>PronoClub: free sports predictions, no real money</h1>'+
   '<p class="hab-lead">PronoClub is a <b>100% free</b> sports prediction game. You bet on today\'s real matches (football, basketball, hockey, tennis…) with <b>virtual coins</b> you get for free every day. You never stake or win real money: the goal is to have fun, get better at reading matches and compete with your friends.</p>'+
   '<div class="hab-g"><div><h2>How does it work?</h2><p>Every day you get 20,000 coins (they pile up to 100,000 if you don\'t use them). Pick one or more matches, choose your prediction (win, draw, number of goals…) and place your slip. The odds come from real markets: the less likely a result, the more it pays. When the match is over, the result is checked automatically and your winnings are added to your balance.</p></div>'+
   '<div><h2>Coins, diamonds and leaderboards</h2><p>If your prediction is right, you get your stake multiplied by the odds in <b>diamonds</b> (500 coins at 1.50 = 750 diamonds). Diamonds unlock themes, effects and badges in the shop. The best players appear in the monthly leaderboard, and every player has a reputation score based on real results.</p></div>'+
   '<div><h2>Play with friends</h2><p>Add your friends, create a private league, send challenges and compare your results. The Social tab brings together the chat, the picks feed, the leaderboards and the experts, the best-rated players of the moment.</p></div>'+
   '<div><h2>A game, not gambling</h2><p>Coins have no cash value and cannot be exchanged for money. The optional Premium subscription gives some every day: 50,000 coins and 20,000 diamonds. PronoClub does not promote any real-money betting site. Our <a href="guide-jeu-responsable.html">responsible gaming</a> page (in French) explains the risks of gambling.</p></div></div>'+
   '<h2>Frequently asked questions</h2><div class="hab-faq"><p><b>Do I have to pay?</b> No. The game is completely free. An optional Premium subscription removes ads, gives detailed analyses and extra coins and diamonds every day for the shop. The betting limit (20,000 coins per bet, 100,000 per day) is the same for everyone, and leaderboards only count diamonds won with predictions.</p>'+
   '<p><b>Do I need to install an app?</b> No. PronoClub works in the browser, on phones and computers. You can also add it to your home screen to open it like an app.</p>'+
   '<p><b>Where do the matches and scores come from?</b> Fixtures and live scores are updated automatically several times a day from public sports sources.</p>'+
   '<p><b>How can I contact you?</b> Through the <a href="contact.html">contact form</a> or at contact@prono-club.fr.</p></div></section>'+
   '<p><b>PronoClub</b>: free sports predictions on real matches, no real money. · <a href="#" data-lang="fr">🇫🇷 Version française</a></p>';
  function foot(){const f=document.querySelector('footer.sitefoot');if(f&&!f.dataset.en){f.dataset.en='1';f.innerHTML=FOOT}}
  /* ---------- traduction au fil de l'affichage ---------- */
  const mo=new MutationObserver(L=>{for(const r of L){
    if(r.type==='characterData'){const t=tr(r.target.nodeValue);if(t!=null)r.target.nodeValue=t}
    else if(r.type==='attributes'){trEl(r.target)}
    else for(const n of r.addedNodes){if(n.nodeType===1&&n.matches&&n.matches('footer.sitefoot'))foot();walk(n)}
  }});
  mo.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR});
  document.addEventListener('DOMContentLoaded',()=>{foot();walk(document.body);try{document.title=document.title.replace('paris sportifs gratuits','free sports betting').replace('pronostics','predictions')}catch(e){}});
})();
