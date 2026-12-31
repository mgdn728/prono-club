/* PronoClub — Outils, configuration (marchés, boutique, économie), formats. Fichier 1/10 de l'appli (ancien app.js, découpé le 24/12/2026 : même ordre, scripts classiques qui partagent leurs variables). */
/* PronoClub — code de l'appli (sorti de index.html pour être mis en cache) */
function toTop(){try{window.scrollTo({top:0});document.body.scrollTop=0;document.documentElement.scrollTop=0}catch(e){}}
/* Skeletons de chargement : cartes, lignes de classement, messages, texte */
function skel(kind,n){n=n||3;const L=(w,c)=>'<i class="sk sk-l '+(c||'')+' w'+w+'"></i>';let h='';
  for(let i=0;i<n;i++){const a=[80,60,70,50,90][i%5],b=[40,50,30,60,40][i%5];
    if(kind==='rows')h+='<div class="sk-row"><i class="sk sk-av"></i><div class="sk-col">'+L(a>70?60:a)+L(b)+'</div><i class="sk sk-v"></i></div>';
    else if(kind==='chat')h+='<i class="sk sk-b'+(i%3===1?' me':'')+'" style="width:'+[62,48,70,55][i%4]+'%"></i>';
    else if(kind==='lines')h+=L(a);
    else h+='<div class="sk-card">'+L(30)+L(a,'lg')+L(b,'lg')+'<div class="sk-odds"><i class="sk"></i><i class="sk"></i><i class="sk"></i></div></div>'}
  return '<div class="skw sk-'+(kind||'cards')+'" aria-busy="true"><span class="sr-only">Chargement…</span>'+h+'</div>'}
window.skel=skel;
/* ---------- Configuration ---------- */
const SB_URL='https://akxsucplmrdrbsmhdmvj.supabase.co';
const SB_KEY='sb_publishable_y0r-6RnFOCPZffZJSCxvQg_whwl47yx';
const DAILY=20000,DAILY_CAP=100000,ECO=2,BET_MAX=20000,BET_DAY=100000; // économie v2 (24 déc. 2026) : mise max par pari et par jour, pareil pour tout le monde
// rappel : // les pièces du jour s'accumulent jusqu'à 100 000 (les gains, eux, ne sont pas plafonnés)

const MARKETS=[
 {key:'1x2',title:'Résultat du match',opts:m=>[{id:'1',label:m.home,fn:(h,a)=>h>a},{id:'N',label:'Match nul',fn:(h,a)=>h==a},{id:'2',label:m.away,fn:(h,a)=>h<a}]},
 {key:'dc',title:'Double chance',opts:m=>[{id:'1N',label:m.home+' ou nul',fn:(h,a)=>h>=a},{id:'12',label:m.home+' ou '+m.away,fn:(h,a)=>h!=a},{id:'N2',label:'Nul ou '+m.away,fn:(h,a)=>h<=a}]},
 {key:'btts',title:'Les deux équipes marquent',opts:()=>[{id:'oui',label:'Oui',fn:(h,a)=>h>0&&a>0},{id:'non',label:'Non',fn:(h,a)=>!(h>0&&a>0)}]},
 ...[0.5,1.5,2.5,3.5,4.5].map(l=>({key:'ou'+String(l).replace('.',''),title:'Nombre de buts : plus/moins de '+String(l).replace('.',','),opts:()=>[{id:'plus',label:'Plus de '+String(l).replace('.',','),fn:(h,a)=>h+a>l},{id:'moins',label:'Moins de '+String(l).replace('.',','),fn:(h,a)=>h+a<l}]})),
 {key:'ehome',title:m=>m.home+' marque',opts:()=>[{id:'oui',label:'Oui',fn:(h)=>h>0},{id:'non',label:'Non',fn:(h)=>h==0}]},
 {key:'eaway',title:m=>m.away+' marque',opts:()=>[{id:'oui',label:'Oui',fn:(h,a)=>a>0},{id:'non',label:'Non',fn:(h,a)=>a==0}]},
 {key:'v_btts',title:'Résultat + les deux équipes marquent',opts:m=>[{id:'1',label:m.home+' & Oui',fn:(h,a)=>h>a&&a>0},{id:'N',label:'Nul & Oui',fn:(h,a)=>h==a&&h>0},{id:'2',label:m.away+' & Oui',fn:(h,a)=>a>h&&h>0}]},
 {key:'tot',title:'Nombre exact de buts',opts:()=>[0,1,2,3,4].map(n=>({id:String(n),label:n+' but'+(n>1?'s':''),fn:(h,a)=>h+a==n})).concat([{id:'5+',label:'5 buts ou +',fn:(h,a)=>h+a>=5}])},
 {key:'marg',title:'Écart de buts',opts:m=>[{id:'1+3',label:m.home+' de 3 buts ou +',fn:(h,a)=>h-a>=3},{id:'1+2',label:m.home+' de 2 buts',fn:(h,a)=>h-a==2},{id:'1+1',label:m.home+' d\'un but',fn:(h,a)=>h-a==1},{id:'N',label:'Match nul',fn:(h,a)=>h==a},{id:'2+1',label:m.away+' d\'un but',fn:(h,a)=>a-h==1},{id:'2+2',label:m.away+' de 2 buts',fn:(h,a)=>a-h==2},{id:'2+3',label:m.away+' de 3 buts ou +',fn:(h,a)=>a-h>=3}]},
 {key:'hcp',title:'Handicap -1,5 (gagner de 2 buts ou +)',opts:m=>[{id:'1',label:m.home+' -1,5',fn:(h,a)=>h-a>=2},{id:'2',label:m.away+' -1,5',fn:(h,a)=>a-h>=2}]},
 {key:'cln',title:'Gagner sans encaisser de but',opts:m=>[{id:'1',label:m.home,fn:(h,a)=>h>a&&a==0},{id:'2',label:m.away,fn:(h,a)=>a>h&&h==0}]},
 {key:'oe',title:'Nombre de buts pair ou impair',opts:()=>[{id:'p',label:'Pair (0, 2, 4…)',fn:(h,a)=>(h+a)%2==0},{id:'i',label:'Impair (1, 3, 5…)',fn:(h,a)=>(h+a)%2==1}]},
 {key:'cs',title:'Score exact',cs:true,opts:()=>{const o=[];for(let i=0;i<=3;i++)for(let j=0;j<=3;j++)o.push({id:i+'-'+j,label:i+' - '+j,fn:(h,a)=>h==i&&a==j});o.push({id:'autre',label:'Autre',fn:(h,a)=>h>3||a>3});return o}}
];
/* Buteurs : liste « bt » du fichier du jour [nom, 1 ou 2 (équipe), cote]. Résultat : 3e élément de « s » = liste des buteurs (sans les c.s.c.) */
const butId=n=>'b_'+String(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const BUT_MK={key:'but',title:'Buteur (marque au moins 1 but)',opts:m=>(m.bt||[]).map(p=>({id:butId(p[0]),label:p[0]+' · '+(p[1]===2?m.away:m.home),fn:(h,a,w)=>Array.isArray(w)&&w.some(x=>butId(x)===butId(p[0]))}))};
const footMarkets=m=>m.bt&&m.bt.length?[MARKETS[0],BUT_MK,...MARKETS.slice(1)]:MARKETS;

const DEFI_GAIN=300,PARRAIN_BONUS=10000,PARRAIN_C=25000,PARRAIN_D=5000;
const STRIPE_DON='https://buy.stripe.com/cNi7sKeCH6Kf56N5NI3ZK01'; // lien de paiement Stripe (montant libre) pour le bouton « Soutenir PronoClub »
const SHOP=[
 {id:'c250',sec:'Bonus',ic:'🪙',name:'+5 000 pièces',desc:'Ajoutées tout de suite à vos pièces.',cost:3000,kind:'coins',val:5000},
 {id:'c1000',sec:'Bonus',ic:'💰',name:'+20 000 pièces',desc:'Doublez votre budget du jour.',cost:10500,kind:'coins',val:20000},
 {id:'mystery',sec:'Avantages',ic:'🎁',name:'Boîte mystère',desc:'Surtout des pièces ou des diamants. Très rarement un objet de la boutique, et exceptionnellement un des 3 objets introuvables ailleurs. Chances : pièces 52 % · diamants 46,5 % · objet de la boutique 1 % · objet exclusif 0,5 %.',cost:25000,kind:'mystery'},
 {id:'vip',sec:'Avantages',ic:'👑',name:'Pass VIP 7 jours',desc:'+10 000 pièces chaque jour pendant 7 jours, en plus de tes 20 000. Une couronne 👑 à côté de ton pseudo.',cost:60000,kind:'vip'},
 {id:'boost25',sec:'Avantages',ic:'⚡',name:'Super boost +10 %',desc:'À utiliser sur un pari : sa cote est multipliée par 1,10.',cost:6000,kind:'inv'},
 {id:'spin',sec:'Avantages',ic:'🎡',name:'Tour de roue en plus',desc:'Un tour de roue de la fortune en plus, quand tu veux.',cost:4500,kind:'inv'},
 {id:'chestx',sec:'Avantages',ic:'🧰',name:'Coffre en plus',desc:'Ouvre un 2e coffre du jour (jackpot de 100 000 pièces possible).',cost:7500,kind:'inv'},
 {id:'boost',sec:'Bonus',ic:'🚀',name:'Boost de cote +10 %',desc:'À utiliser sur un pari : sa cote est multipliée par 1,10.',cost:4500,kind:'inv'},
 {id:'shield',sec:'Bonus',ic:'🛡️',name:'Assurance',desc:'Si le pari assuré est perdu, la mise vous est rendue (jusqu\'à 100 000).',cost:7000,kind:'inv'},
 {id:'nx_gold',sec:'Pseudo en couleur',ic:'✨',name:'Pseudo doré',desc:'Votre pseudo brille en or dans le chat et les classements.',cost:50000,kind:'name',cls:'nx-gold'},
 {id:'nx_neon',sec:'Pseudo en couleur',ic:'💡',name:'Pseudo néon',desc:'Un pseudo bleu électrique qui se voit de loin.',cost:100000,kind:'name',cls:'nx-neon'},
 {id:'nx_fire',sec:'Pseudo en couleur',ic:'🔥',name:'Pseudo de feu',desc:'Un dégradé rouge, orange et jaune.',cost:250000,kind:'name',cls:'nx-fire'},
 {id:'nx_rainbow',sec:'Pseudo en couleur',ic:'🌈',name:'Pseudo arc-en-ciel',desc:'Toutes les couleurs, animées.',cost:500000,kind:'name',cls:'nx-rainbow'},
 {id:'fr_fire',sec:'Cadres d\'avatar',ic:'🟠',name:'Cadre Feu',desc:'Un cercle de flammes autour de votre avatar.',cost:120000,kind:'frame',cls:'fr-fire'},
 {id:'fr_ice',sec:'Cadres d\'avatar',ic:'🔵',name:'Cadre Glace',desc:'Un cadre bleu glacier.',cost:200000,kind:'frame',cls:'fr-ice'},
 {id:'fr_gold',sec:'Cadres d\'avatar',ic:'🟡',name:'Cadre Or',desc:'Le cadre des champions.',cost:300000,kind:'frame',cls:'fr-gold'},
 {id:'fr_crown',sec:'Cadres d\'avatar',ic:'👑',name:'Cadre Couronne',desc:'Cadre doré qui brille, avec une couronne.',cost:500000,kind:'frame',cls:'fr-crown'},
 {id:'t1',sec:'Titres',ic:'🥉',name:'Titre « Pronostiqueur »',desc:'Affiché à côté de votre pseudo dans le chat et les classements.',cost:50000,kind:'title',label:'Pronostiqueur'},
 {id:'t2',sec:'Titres',ic:'🥈',name:'Titre « Expert »',desc:'Pour ceux qui lisent le jeu.',cost:150000,kind:'title',label:'Expert'},
 {id:'t3',sec:'Titres',ic:'🥇',name:'Titre « Légende »',desc:'Le titre ultime du club.',cost:1000000,kind:'title',label:'Légende'},
 {id:'t4',sec:'Titres',ic:'🎯',name:'Titre « Sniper »',desc:'Pour les pronostics qui font mouche.',cost:150000,kind:'title',label:'Sniper'},
 {id:'t5',sec:'Titres',ic:'👑',name:'Titre « Roi du combiné »',desc:'Les gros combinés, c\'est vous.',cost:500000,kind:'title',label:'Roi du combiné'},
 {id:'th_gold',sec:'Thèmes',ic:'🟡',name:'Thème Or',desc:'Change la couleur du site.',cost:100000,kind:'theme',cls:'theme-gold'},
 {id:'th_purple',sec:'Thèmes',ic:'🟣',name:'Thème Violet',desc:'Change la couleur du site.',cost:100000,kind:'theme',cls:'theme-purple'},
 {id:'th_red',sec:'Thèmes',ic:'🔴',name:'Thème Rouge',desc:'Change la couleur du site.',cost:100000,kind:'theme',cls:'theme-red'},
 {id:'fr_rgb',sec:'Avatars animés',ic:'🌈',name:'Avatar RGB',desc:'Un anneau arc-en-ciel qui tourne sans arrêt autour de votre avatar.',cost:150000,kind:'frame',cls:'fr-rgb'},
 {id:'fr_pulse',sec:'Avatars animés',ic:'💠',name:'Avatar Néon',desc:'Un néon bleu et rose qui pulse comme en boîte de nuit.',cost:200000,kind:'frame',cls:'fr-pulse'},
 {id:'fr_comet',sec:'Avatars animés',ic:'☄️',name:'Avatar Comète',desc:'Une comète lumineuse tourne autour de votre avatar.',cost:300000,kind:'frame',cls:'fr-comet'},
 {id:'fr_flame',sec:'Avatars animés',ic:'🔥',name:'Avatar Brasier',desc:'Des flammes vivantes qui tournent et scintillent.',cost:400000,kind:'frame',cls:'fr-flame'},
 {id:'fr_galaxy',sec:'Avatars animés',ic:'🌌',name:'Avatar Galaxie',desc:'Une galaxie qui tourne, avec une étoile qui brille.',cost:600000,kind:'frame',cls:'fr-galaxy'},
 {id:'fx_confetti',sec:'Effets de victoire',ic:'🎊',name:'Confettis',desc:'Une pluie de confettis à chaque pari ou partie gagnée.',cost:30000,kind:'fx',cls:'fx-confetti'},
 {id:'fx_money',sec:'Effets de victoire',ic:'💸',name:'Pluie de billets',desc:'Les billets tombent du ciel quand vous gagnez.',cost:80000,kind:'fx',cls:'fx-money'},
 {id:'fx_fire',sec:'Effets de victoire',ic:'🔥',name:'En feu',desc:'Votre écran s\'enflamme à chaque victoire.',cost:100000,kind:'fx',cls:'fx-fire'},
 {id:'fx_diamond',sec:'Effets de victoire',ic:'💎',name:'Pluie de diamants',desc:'Des diamants partout quand vous gagnez.',cost:150000,kind:'fx',cls:'fx-diamond'},
 {id:'fx_trophy',sec:'Effets de victoire',ic:'🏆',name:'Trophées',desc:'Une avalanche de trophées pour fêter vos victoires.',cost:250000,kind:'fx',cls:'fx-trophy'},
 {id:'px_holo',sec:'💠 Collection Ultra Premium',ic:'💠',name:'Pseudo Holographique',desc:'Un pseudo qui change de couleur comme un hologramme, avec un reflet qui passe.',cost:1500000,kind:'name',cls:'nx-holo',prem:true},
 {id:'px_goldx',sec:'💠 Collection Ultra Premium',ic:'🏅',name:'Pseudo Or massif',desc:'De l\'or véritable qui brille, avec un éclat lumineux.',cost:800000,kind:'name',cls:'nx-goldx',prem:true},
 {id:'pf_dragon',sec:'💠 Collection Ultra Premium',ic:'🐉',name:'Avatar Dragon',desc:'Un anneau de feu et d\'or qui tourne, gardé par un dragon.',cost:1200000,kind:'frame',cls:'fr-dragon',prem:true},
 {id:'pf_void',sec:'💠 Collection Ultra Premium',ic:'🕳️',name:'Avatar Trou noir',desc:'Un tourbillon noir et violet qui aspire la lumière.',cost:2000000,kind:'frame',cls:'fr-void',prem:true},
 {id:'pt_emp',sec:'💠 Collection Ultra Premium',ic:'🏛️',name:'Titre « Empereur »',desc:'Pour ceux qui règnent sur le club.',cost:1000000,kind:'title',label:'Empereur 🏛️',prem:true},
 {id:'pt_untouch',sec:'💠 Collection Ultra Premium',ic:'🔱',name:'Titre « Intouchable »',desc:'Le titre le plus cher de la boutique en diamants.',cost:2500000,kind:'title',label:'Intouchable 🔱',prem:true},
 {id:'pfx_fw',sec:'💠 Collection Ultra Premium',ic:'🎆',name:'Feu d\'artifice',desc:'Un vrai feu d\'artifice sur ton écran à chaque victoire.',cost:1000000,kind:'fx',cls:'fx-fireworks',prem:true},
 {id:'pth_luxe',sec:'💠 Collection Ultra Premium',ic:'🖤',name:'Thème Noir & Or',desc:'Tout le site en noir et or, façon carte black.',cost:750000,kind:'theme',cls:'theme-luxe',prem:true},
 {id:'cx_cash',sec:'🪙 Collection Pièces',ic:'💵',name:'Pseudo Billet vert',desc:'Un pseudo couleur dollar qui brille. Uniquement avec des pièces.',cost:5000000,cur:'c',kind:'name',cls:'nx-cash',prem:true},
 {id:'cf_vault',sec:'🪙 Collection Pièces',ic:'🔐',name:'Avatar Coffre-fort',desc:'Un cadre en acier et or, avec un cadenas. Uniquement avec des pièces.',cost:7500000,cur:'c',kind:'frame',cls:'fr-vault',prem:true},
 {id:'ct_bill',sec:'🪙 Collection Pièces',ic:'🤑',name:'Titre « Milliardaire »',desc:'Pour ceux qui ont économisé une vraie fortune.',cost:10000000,cur:'c',kind:'title',label:'Milliardaire 🤑',prem:true},
 {id:'cfx_jack',sec:'🪙 Collection Pièces',ic:'🎰',name:'Jackpot',desc:'Une pluie de pièces et de machines à sous à chaque victoire.',cost:15000000,cur:'c',kind:'fx',cls:'fx-jackpot',prem:true},
 {id:'ct_boss',sec:'🪙 Collection Pièces',ic:'🕴️',name:'Titre « Le Patron »',desc:'Le titre le plus rare du club : 25 millions de pièces.',cost:25000000,cur:'c',kind:'title',label:'Le Patron 🕴️',prem:true},
 {id:'lx_galaxy',sec:'⏳ Édition limitée',ic:'🌌',name:'Pseudo Galaxie',desc:'Un pseudo violet et bleu qui scintille. Disponible une seule semaine.',cost:300000,kind:'name',cls:'nx-galaxy',limited:true},
 {id:'lx_ice',sec:'⏳ Édition limitée',ic:'❄️',name:'Pseudo Givré',desc:'Un pseudo blanc et bleu qui brille comme la glace.',cost:200000,kind:'name',cls:'nx-ice',limited:true},
 {id:'lx_lava',sec:'⏳ Édition limitée',ic:'🌋',name:'Pseudo Lave',desc:'Un pseudo rouge et orange qui coule comme de la lave.',cost:250000,kind:'name',cls:'nx-lava',limited:true},
 {id:'lf_diamond',sec:'⏳ Édition limitée',ic:'💎',name:'Avatar Diamant',desc:'Un cadre de diamant animé qui étincelle.',cost:450000,kind:'frame',cls:'fr-diamond',limited:true},
 {id:'lf_love',sec:'⏳ Édition limitée',ic:'💖',name:'Avatar Cœur',desc:'Un cadre rose qui bat comme un cœur.',cost:200000,kind:'frame',cls:'fr-love',limited:true},
 {id:'lt_goat',sec:'⏳ Édition limitée',ic:'🐐',name:'Titre « GOAT »',desc:'Le plus grand de tous les temps, rien que ça.',cost:400000,kind:'title',label:'GOAT 🐐',limited:true},
 {id:'lt_ballon',sec:'⏳ Édition limitée',ic:'⚽',name:'Titre « Ballon d\'or »',desc:'Le titre des plus grands pronostiqueurs.',cost:600000,kind:'title',label:'Ballon d\'or',limited:true},
 {id:'lt_lucky',sec:'⏳ Édition limitée',ic:'🍀',name:'Titre « Chanceux »',desc:'Pour ceux à qui tout réussit.',cost:150000,kind:'title',label:'Chanceux 🍀',limited:true},
 {id:'lfx_gold',sec:'⏳ Édition limitée',ic:'👑',name:'Pluie d\'or',desc:'Couronnes et médailles d\'or à chaque victoire.',cost:350000,kind:'fx',cls:'fx-gold',limited:true},
 {id:'nx_myst',sec:'Exclusif',ic:'🔮',name:'Pseudo Mystère',desc:'Uniquement dans la boîte mystère.',cost:0,kind:'name',cls:'nx-myst',hidden:true,myst:true},
 {id:'fr_myst',sec:'Exclusif',ic:'🔮',name:'Cadre Mystère',desc:'Uniquement dans la boîte mystère.',cost:0,kind:'frame',cls:'fr-myst',hidden:true,myst:true},
 {id:'t_myst',sec:'Exclusif',ic:'🔮',name:'Titre « Mystère »',desc:'Uniquement dans la boîte mystère.',cost:0,kind:'title',label:'Mystère',hidden:true,myst:true},
 {id:'fr_amb',sec:'Exclusif',ic:'🤝',name:'Cadre Ambassadeur',desc:'Réservé à ceux qui ont invité 3 amis. Impossible à acheter.',cost:0,kind:'frame',cls:'fr-amb',hidden:true},
 {id:'t_amb',sec:'Exclusif',ic:'🤝',name:'Titre « Ambassadeur »',desc:'Réservé à ceux qui ont invité 10 amis.',cost:0,kind:'title',label:'Ambassadeur',hidden:true},
 {id:'t_amb3',sec:'Exclusif',ic:'🏆',name:'Titre « Légende du club »',desc:'Réservé à ceux qui ont fait venir 25 amis actifs.',cost:0,kind:'title',label:'Légende du club',hidden:true},
 {id:'fr_loyal',sec:'Exclusif',ic:'📅',name:'Cadre Fidèle',desc:'Réservé à ceux qui complètent le calendrier de 7 jours.',cost:0,kind:'frame',cls:'fr-loyal',hidden:true},
 {id:'t_saison',sec:'Exclusif',ic:'🗓️',name:'Titre « Champion de saison »',desc:'Réservé au 1er d\'une saison.',cost:0,kind:'title',label:'Champion de saison',hidden:true},
 {id:'nx_admin',sec:'Exclusif',ic:'🛡️',name:'Pseudo Administrateur',desc:'Réservé à l\'administrateur du club.',cost:0,kind:'name',cls:'nx-admin',hidden:true},
 {id:'fr_admin',sec:'Exclusif',ic:'🛡️',name:'Cadre Administrateur',desc:'Réservé à l\'administrateur du club.',cost:0,kind:'frame',cls:'fr-admin',hidden:true},
 {id:'t_admin',sec:'Exclusif',ic:'🛡️',name:'Titre « Administrateur »',desc:'Réservé à l\'administrateur du club.',cost:0,kind:'title',label:'Administrateur',hidden:true}
];
// Économie v2 : prix de base, sans les hausses successives. Un joueur actif gagne environ 20 000 💎 par jour en moyenne.
{const k25=SHOP.findIndex(i=>i.id==='boost25');if(k25>=0)SHOP.splice(k25,1);const bn=SHOP.find(i=>i.id==='boost');if(bn)bn.sec='Avantages';
 // collection en pièces : réachetable avec des pièces gagnées (les soldes sont plafonnés à 2 000 000)
 const pc={cx_cash:400000,cf_vault:600000,ct_bill:1000000,cfx_jack:1500000,ct_boss:2000000};SHOP.forEach(i=>{if(pc[i.id])i.cost=pc[i.id]});
 const ib=SHOP.findIndex(i=>i.id==='boost');SHOP.splice(ib+1,0,{id:'gboost',sec:'Avantages',ic:'🎟️',name:'Ticket jeux +10 %',desc:'Dans un mini-jeu, active-le avant un tour : si tu gagnes, ton gain est augmenté de 10 %. Un ticket = un tour.',cost:25000,cur:'c',kind:'inv'})}

/* ---------- Outils ---------- */
const $=s=>document.querySelector(s);
const _NF=new Intl.NumberFormat((window.PC_LOC||'fr-FR'));const nf=n=>_NF.format(Math.round(n));
const _NF2=new Intl.NumberFormat((window.PC_LOC||'fr-FR'),{minimumFractionDigits:2,maximumFractionDigits:2});
const fo=o=>o>=1000?_NF2.format(o):window.PC_LANG==='en'?o.toFixed(2):o.toFixed(2).replace('.',',');
/* ---------- Bonus du Nouvel An : toutes les cotes ×356, le 1er janvier 2027 de 00h00 à 00h05 (heure de Paris) ----------
   Le multiplicateur est compté UNE fois par pari (jamais une fois par match d'un combiné). Il est porté par la cote de la
   première sélection (cote normale gardée dans « nb ») : le règlement de l'appli et celui du serveur (notifier) paient
   donc le bonus sans règle à part. Le serveur vérifie l'heure du pari : supabase-nouvel-an.sql. Panneau : bonus.js. */
const NX_X=356,NX_DEB=Date.UTC(2026,11,31,23,0,0),NX_FIN=NX_DEB+5*60e3,NX_MAXG=2e9;
let NX_OFF=null; // écart avec l'heure du serveur (réglé par bonus.js)
const nxNow=()=>Date.now()+(NX_OFF!=null?NX_OFF:typeof LIVE_OFF==='number'?LIVE_OFF:0);
const nxMul=()=>{const t=nxNow();return t>=NX_DEB&&t<NX_FIN?NX_X:1};
const foN=o=>{const v=Math.round(o*nxMul()*100)/100;return v>=1000?nf(Math.floor(v)):fo(v)}; // au-delà de 1 000 : sans décimales, pour tenir dans les boutons
// cote d'un pari sans le bonus (badges, missions, statistiques) ; cote à afficher pour une sélection
const oBase=b=>b&&b.nx>1?b.odds/b.nx:b?+b.odds:0;
const oSel=(s,b)=>+(s.nb&&!(b&&b.sels&&b.sels.length===1)?s.nb:s.odds);
function nxPose(b){const s=b.sels[0];s.nb=s.odds;s.odds=Math.round(s.odds*NX_X*100)/100;b.nx=NX_X;b.placedAt=Math.round(nxNow());return b}
function dkey(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function addDays(k,n){const[y,m,d]=k.split('-').map(Number);return dkey(new Date(y,m-1,d+n))}
const today=()=>dkey(new Date());
function pois(k,l){let p=Math.exp(-l);for(let i=1;i<=k;i++)p*=l/i;return p}
function weekId(d){d=d||new Date();const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));const w0=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-w0);const y=t.getUTCFullYear();const w=Math.ceil(((t-Date.UTC(y,0,1))/864e5+1)/7);return y+'-W'+String(w).padStart(2,'0')}
function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,7)}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
const _HM=new Intl.DateTimeFormat((window.PC_LOC||'fr-FR'),{hour:'2-digit',minute:'2-digit'}),_WL=new Intl.DateTimeFormat((window.PC_LOC||'fr-FR'),{weekday:'long'}),_WS=new Intl.DateTimeFormat((window.PC_LOC||'fr-FR'),{weekday:'short'});
const hhmm=t=>_HM.format(new Date(t));
function dayLabel(t,day){const k=dkey(new Date(t));if(k===day)return hhmm(t);return(k===addDays(day,1)?'Nuit ':_WS.format(new Date(t))+' ')+hhmm(t)}

