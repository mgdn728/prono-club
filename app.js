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
const fo=o=>window.PC_LANG==='en'?o.toFixed(2):o.toFixed(2).replace('.',',');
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

/* ---------- Sports et marchés ---------- */
/* Noms en français (programme automatique et matchs en direct) */
const FRN={"Bordeaux Begles":"Bordeaux-Bègles","Montpellier Herault":"Montpellier","Stade Francais":"Stade Français","Stade Francais Paris":"Stade Français","Clermont Auvergne":"Clermont","ASM Clermont Auvergne":"Clermont","Castres Olympique":"Castres","Section Paloise":"Pau","Aviron Bayonnais":"Bayonne","USA Perpignan":"Perpignan","Toulouse":"Stade Toulousain","RC Toulon":"Toulon","Racing 92":"Racing 92","Stade Rochelais":"La Rochelle","US Montauban":"Montauban","RC Vannes":"Vannes","Lyon OU":"Lyon OU","Afghanistan":"Afghanistan","Albania":"Albanie","Algeria":"Algérie","Andorra":"Andorre","Angola":"Angola","Argentina":"Argentine","Armenia":"Arménie","Australia":"Australie","Austria":"Autriche","Azerbaijan":"Azerbaïdjan","Bahrain":"Bahreïn","Bangladesh":"Bangladesh","Barbados":"Barbade","Belarus":"Biélorussie","Belgium":"Belgique","Belize":"Belize","Benin":"Bénin","Bolivia":"Bolivie","Bosnia-Herzegovina":"Bosnie-Herzégovine","Bosnia and Herzegovina":"Bosnie-Herzégovine","Botswana":"Botswana","Brazil":"Brésil","Bulgaria":"Bulgarie","Burkina Faso":"Burkina Faso","Burundi":"Burundi","Cambodia":"Cambodge","Cameroon":"Cameroun","Canada":"Canada","Cape Verde":"Cap-Vert","Cape Verde Islands":"Cap-Vert","Central African Republic":"Centrafrique","Chad":"Tchad","Chile":"Chili","China":"Chine","China PR":"Chine","Colombia":"Colombie","Comoros":"Comores","Congo":"Congo","Congo DR":"RD Congo","DR Congo":"RD Congo","Costa Rica":"Costa Rica","Croatia":"Croatie","Cuba":"Cuba","Curacao":"Curaçao","Curaçao":"Curaçao","Cyprus":"Chypre","Czechia":"Tchéquie","Czech Republic":"Tchéquie","Denmark":"Danemark","Djibouti":"Djibouti","Dominican Republic":"République dominicaine","Ecuador":"Équateur","Egypt":"Égypte","El Salvador":"Salvador","England":"Angleterre","Equatorial Guinea":"Guinée équatoriale","Eritrea":"Érythrée","Estonia":"Estonie","Eswatini":"Eswatini","Ethiopia":"Éthiopie","Faroe Islands":"Îles Féroé","Fiji":"Fidji","Finland":"Finlande","France":"France","Gabon":"Gabon","Gambia":"Gambie","Georgia":"Géorgie","Germany":"Allemagne","Ghana":"Ghana","Gibraltar":"Gibraltar","Greece":"Grèce","Guatemala":"Guatemala","Guinea":"Guinée","Guinea-Bissau":"Guinée-Bissau","Haiti":"Haïti","Honduras":"Honduras","Hong Kong":"Hong Kong","Hungary":"Hongrie","Iceland":"Islande","India":"Inde","Indonesia":"Indonésie","Iran":"Iran","Iraq":"Irak","Republic of Ireland":"Irlande","Ireland":"Irlande","Israel":"Israël","Italy":"Italie","Ivory Coast":"Côte d'Ivoire","Cote d'Ivoire":"Côte d'Ivoire","Jamaica":"Jamaïque","Japan":"Japon","Jordan":"Jordanie","Kazakhstan":"Kazakhstan","Kenya":"Kenya","Kosovo":"Kosovo","Kuwait":"Koweït","Kyrgyz Republic":"Kirghizistan","Kyrgyzstan":"Kirghizistan","Latvia":"Lettonie","Lebanon":"Liban","Lesotho":"Lesotho","Liberia":"Liberia","Libya":"Libye","Liechtenstein":"Liechtenstein","Lithuania":"Lituanie","Luxembourg":"Luxembourg","Madagascar":"Madagascar","Malawi":"Malawi","Malaysia":"Malaisie","Mali":"Mali","Malta":"Malte","Mauritania":"Mauritanie","Mauritius":"Maurice","Mexico":"Mexique","Moldova":"Moldavie","Mongolia":"Mongolie","Montenegro":"Monténégro","Morocco":"Maroc","Mozambique":"Mozambique","Namibia":"Namibie","Netherlands":"Pays-Bas","New Zealand":"Nouvelle-Zélande","Nicaragua":"Nicaragua","Niger":"Niger","Nigeria":"Nigeria","North Korea":"Corée du Nord","North Macedonia":"Macédoine du Nord","Northern Ireland":"Irlande du Nord","Norway":"Norvège","Oman":"Oman","Pakistan":"Pakistan","Palestine":"Palestine","Panama":"Panama","Paraguay":"Paraguay","Peru":"Pérou","Philippines":"Philippines","Poland":"Pologne","Portugal":"Portugal","Qatar":"Qatar","Romania":"Roumanie","Russia":"Russie","Rwanda":"Rwanda","San Marino":"Saint-Marin","Saudi Arabia":"Arabie saoudite","Scotland":"Écosse","Senegal":"Sénégal","Serbia":"Serbie","Sierra Leone":"Sierra Leone","Singapore":"Singapour","Slovakia":"Slovaquie","Slovenia":"Slovénie","Somalia":"Somalie","South Africa":"Afrique du Sud","South Korea":"Corée du Sud","Korea Republic":"Corée du Sud","South Sudan":"Soudan du Sud","Spain":"Espagne","Sudan":"Soudan","Suriname":"Suriname","Sweden":"Suède","Switzerland":"Suisse","Syria":"Syrie","Tahiti":"Tahiti","Tajikistan":"Tadjikistan","Tanzania":"Tanzanie","Thailand":"Thaïlande","Togo":"Togo","Trinidad and Tobago":"Trinité-et-Tobago","Tunisia":"Tunisie","Turkey":"Turquie","Türkiye":"Turquie","Turkmenistan":"Turkménistan","Uganda":"Ouganda","Ukraine":"Ukraine","United Arab Emirates":"Émirats arabes unis","United States":"États-Unis","USA":"États-Unis","Uruguay":"Uruguay","Uzbekistan":"Ouzbékistan","Venezuela":"Venezuela","Vietnam":"Vietnam","Wales":"Pays de Galles","Yemen":"Yémen","Zambia":"Zambie","Zimbabwe":"Zimbabwe","Cook Islands":"Îles Cook","Cayman Islands":"Îles Caïmans","St. Kitts and Nevis":"Saint-Christophe-et-Niévès","St. Lucia":"Sainte-Lucie","Sint Maarten":"Saint-Martin","Bonaire":"Bonaire","Dominica":"Dominique","New Caledonia":"Nouvelle-Calédonie","Paris Saint-Germain":"Paris SG","Olympique Marseille":"Marseille","Olympique Lyonnais":"Lyon","AS Monaco":"Monaco","Lille OSC":"Lille","LOSC Lille":"Lille","Stade Rennais":"Rennes","OGC Nice":"Nice","RC Lens":"Lens","Stade Brestois 29":"Brest","Stade de Reims":"Reims","RC Strasbourg Alsace":"Strasbourg","FC Nantes":"Nantes","Montpellier HSC":"Montpellier","Toulouse FC":"Toulouse","AJ Auxerre":"Auxerre","Angers SCO":"Angers","Le Havre AC":"Le Havre","AS Saint-Etienne":"Saint-Étienne","Saint-Etienne":"Saint-Étienne","FC Lorient":"Lorient","FC Metz":"Metz","Paris FC":"Paris FC","Atletico Madrid":"Atlético Madrid","Atlético Madrid":"Atlético Madrid","Sevilla":"Séville","Sevilla FC":"Séville","Athletic Club":"Athletic Bilbao","Real Sociedad":"Real Sociedad","Celta Vigo":"Celta Vigo","Deportivo Alavés":"Alavés","Alavés":"Alavés","Napoli":"Naples","AS Roma":"AS Rome","Roma":"AS Rome","Internazionale":"Inter Milan","Inter":"Inter Milan","AC Milan":"AC Milan","Fiorentina":"Fiorentina","Lazio":"Lazio","Atalanta":"Atalanta","Juventus":"Juventus","Genoa":"Gênes","Sampdoria":"Sampdoria","Bayern Munich":"Bayern Munich","Borussia Dortmund":"Dortmund","Bayer Leverkusen":"Leverkusen","RB Leipzig":"Leipzig","Borussia Monchengladbach":"Mönchengladbach","Borussia Mönchengladbach":"Mönchengladbach","Eintracht Frankfurt":"Francfort","VfB Stuttgart":"Stuttgart","1. FC Köln":"Cologne","FC Cologne":"Cologne","SC Freiburg":"Fribourg","VfL Wolfsburg":"Wolfsburg","Werder Bremen":"Werder Brême","TSG Hoffenheim":"Hoffenheim","1. FC Union Berlin":"Union Berlin","Mainz":"Mayence","FSV Mainz 05":"Mayence","Hamburg SV":"Hambourg","Sporting CP":"Sporting Portugal","FC Porto":"FC Porto","Benfica":"Benfica","PSV Eindhoven":"PSV Eindhoven","Ajax Amsterdam":"Ajax","Ajax":"Ajax","Feyenoord Rotterdam":"Feyenoord","Club Brugge":"FC Bruges","Galatasaray":"Galatasaray","Fenerbahce":"Fenerbahçe","Celtic":"Celtic","Rangers":"Rangers","Red Bull Salzburg":"Salzbourg","Dinamo Zagreb":"Dinamo Zagreb","Shakhtar Donetsk":"Chakhtar Donetsk","Olympiacos":"Olympiakos","Young Boys":"Young Boys","Slavia Prague":"Slavia Prague","Sparta Prague":"Sparta Prague","Brighton & Hove Albion":"Brighton","Wolverhampton Wanderers":"Wolverhampton","Tottenham Hotspur":"Tottenham","AFC Bournemouth":"Bournemouth","West Ham United":"West Ham","Newcastle United":"Newcastle","Nottingham Forest":"Nottingham Forest"};
const FRC={"Men's International Friendly":"Match amical","International Friendly":"Match amical","Women's International Friendly":"Match amical F.","AFCON Qualifying":"Qualif. CAN","Africa Cup of Nations Qualifying":"Qualif. CAN","UEFA Nations League":"Ligue des nations","Concacaf Nations League":"Ligue des nations Concacaf","EURO U-21 Qualifying":"Qualif. Euro Espoirs","Men's U-21 Friendly":"Amical Espoirs","FIFA World Cup Qualifying - UEFA":"Qualif. Coupe du monde","UEFA Champions League":"Ligue des champions","UEFA Europa League":"Ligue Europa","UEFA Conference League":"Ligue Conférence","UEFA Women's Champions League":"Ligue des champions F.","English Premier League":"Premier League","Spanish LaLiga":"Liga","LaLiga":"Liga","Italian Serie A":"Serie A","German Bundesliga":"Bundesliga","French Ligue 1":"Ligue 1","Ligue 1":"Ligue 1","EFL Trophy":"EFL Trophy","Copa Colombia":"Coupe de Colombie","SAFF Championship":"Championnat SAFF","Première Ligue":"Première Ligue (F)"};
function frn(x){if(!x)return x;x=String(x);if(FRN[x])return FRN[x];const m=x.match(/^(.*?) (U-?\d\d|U\d\d|Women|W)$/);if(m&&FRN[m[1]])return FRN[m[1]]+' '+m[2].replace('Women','F.').replace(/^W$/,'F.');return x}
function frc(x){return x&&FRC[x]||x}
const fr=x=>String(x).replace('.',',');
const ou=(key,title,l)=>({key,title,opts:()=>[{id:'plus',label:'Plus de '+fr(l),fn:(h,a)=>h+a>l},{id:'moins',label:'Moins de '+fr(l),fn:(h,a)=>h+a<l}]});
const HOCKEY_MARKETS=[
 {key:'1x2',title:'Résultat (temps réglementaire)',opts:m=>[{id:'1',label:m.home,fn:(h,a)=>h>a},{id:'N',label:'Match nul',fn:(h,a)=>h==a},{id:'2',label:m.away,fn:(h,a)=>h<a}]},
 MARKETS[1],
 ou('ou45','Nombre de buts : plus/moins de 4,5',4.5),ou('ou55','Nombre de buts : plus/moins de 5,5',5.5),ou('ou65','Nombre de buts : plus/moins de 6,5',6.5),
 {key:'btts',title:'Les deux équipes marquent',opts:()=>[{id:'oui',label:'Oui',fn:(h,a)=>h>0&&a>0},{id:'non',label:'Non',fn:(h,a)=>!(h>0&&a>0)}]},
 {key:'hcp',title:'Handicap -1,5',opts:m=>[{id:'1',label:m.home+' -1,5',fn:(h,a)=>h-a>1.5},{id:'2',label:m.away+' -1,5',fn:(h,a)=>a-h>1.5}]}
];
const WIN=title=>({key:'win',title,opts:m=>[{id:'1',label:m.home,fn:(h,a)=>h>a},{id:'2',label:m.away,fn:(h,a)=>a>h}]});
function setsMarkets(m){
  const n=m.bo===5?3:2,list=[];
  for(let w=0;w<n;w++){list.push({id:n+'-'+w,label:m.home+' '+n+'-'+w,fn:(h,a)=>h==n&&a==w})}
  for(let w=0;w<n;w++){list.push({id:w+'-'+n,label:m.away+' '+n+'-'+w,fn:(h,a)=>a==n&&h==w})}
  const lines=m.bo===5?[3.5,4.5]:[2.5];
  return [WIN('Vainqueur du match'),{key:'cs',title:'Score exact en sets',opts:()=>list},
    ...lines.map(l=>ou('ns'+String(l).replace('.',''),'Nombre de sets : plus/moins de '+fr(l),l)),
    {key:'set1',title:'Gagne au moins un set',opts:m=>[{id:'1',label:m.home,fn:(h)=>h>0},{id:'2',label:m.away,fn:(h,a)=>a>0}]}];
}
function basketMarkets(m){
  const tl=m.tl||200,hl=m.hl;
  return [WIN('Vainqueur (prolongations incluses)'),
    ...[tl-10,tl,tl+10].map(l=>ou('tp'+Math.round(l*10),'Total de points : plus/moins de '+fr(l),l)),
    {key:'hcp',title:'Handicap ('+m.home+' '+(hl>0?'+':'')+fr(hl)+')',opts:m=>[{id:'1',label:m.home+' '+(hl>0?'+':'')+fr(hl),fn:(h,a)=>h-a+hl>0},{id:'2',label:m.away+' '+(hl>0?'-':'+')+fr(Math.abs(hl)),fn:(h,a)=>h-a+hl<0}]},
    {key:'marg',title:'Écart de victoire',opts:m=>[
      {id:'1a',label:m.home+' de 1 à 5',fn:(h,a)=>h-a>0&&h-a<=5},{id:'1b',label:m.home+' de 6 à 10',fn:(h,a)=>h-a>5&&h-a<=10},{id:'1c',label:m.home+' de 11 ou +',fn:(h,a)=>h-a>10},
      {id:'2a',label:m.away+' de 1 à 5',fn:(h,a)=>a-h>0&&a-h<=5},{id:'2b',label:m.away+' de 6 à 10',fn:(h,a)=>a-h>5&&a-h<=10},{id:'2c',label:m.away+' de 11 ou +',fn:(h,a)=>a-h>10}]}];
}
function teamPointsMarkets(m,cfg){
  const tl=m.tl||cfg.tl,hl=m.hl,sg=x=>(x>0?'+':'')+fr(x);
  return [{key:'1x2',title:'Résultat du match',opts:m=>[{id:'1',label:m.home,fn:(h,a)=>h>a},{id:'N',label:'Match nul',fn:(h,a)=>h==a},{id:'2',label:m.away,fn:(h,a)=>h<a}]},
    MARKETS[1],
    ...[tl-cfg.step,tl,tl+cfg.step].map(l=>ou('tp'+Math.round(l*10),'Total de '+cfg.unit+' : plus/moins de '+fr(l),l)),
    {key:'hcp',title:'Handicap ('+m.home+' '+sg(hl)+')',opts:m=>[{id:'1',label:m.home+' '+sg(hl),fn:(h,a)=>h-a+hl>0},{id:'2',label:m.away+' '+sg(-hl),fn:(h,a)=>h-a+hl<0}]},
    {key:'marg',title:'Écart de victoire',opts:m=>{const b=cfg.bands,L=[];
      [[m.home,1],[m.away,-1]].forEach(([n,sgn],k)=>b.forEach((r,i)=>L.push({id:(k+1)+'abc'[i],label:n+' '+(r[1]?'de '+r[0]+' à '+r[1]:'de '+r[0]+' ou +'),fn:(h,a)=>{const d=(h-a)*sgn;return d>=r[0]&&(!r[1]||d<=r[1])}})));return L}}];
}
const RUGBY={tl:45,step:10,unit:'points',sd:14,bands:[[1,7],[8,14],[15]]};
// sans ligne des bookmakers, le serveur mettait 46 points : la moyenne réelle est de 53,7 (49 matchs du 24/11 au 24/12/2026).
// Les lignes proposées restent les mêmes (paris en cours inchangés) ; seules les cotes sont recalculées sur la vraie moyenne.
const RUGBY_MU=53.5;
const HAND={tl:58,step:4,unit:'buts',sd:5,bands:[[1,3],[4,6],[7]]};
function mmaMarkets(m){
  const M=[['KO','par KO/TKO'],['SUB','par soumission'],['DEC','aux points (décision)']];
  return [WIN('Vainqueur du combat'),
    {key:'meth',title:'Vainqueur et méthode',opts:m=>{const L=[];[[m.home,1],[m.away,2]].forEach(([n,k])=>M.forEach(([c,t])=>L.push({id:k+c,label:n+' '+t,fn:(h,a,w)=>(k===1?h>a:a>h)&&w===c})));return L}},
    {key:'dist',title:'Le combat va jusqu\'à la décision',opts:()=>[{id:'oui',label:'Oui',fn:(h,a,w)=>w==='DEC'},{id:'non',label:'Non',fn:(h,a,w)=>w!=='DEC'}]}];
}
function scoreTxt(m){
  if(!m.s)return'';
  if(m.sp==='mma'){const w={KO:'KO/TKO',SUB:'soumission',DEC:'décision'}[m.s[2]]||'';return 'victoire '+(m.s[0]>m.s[1]?m.home:m.away)+(w?' ('+w+')':'')}
  return m.s[0]+'-'+m.s[1];
}
const SPORTS={
  foot:{name:'Football',ic:'⚽',col:'#16a34a',three:true,markets:footMarkets},
  tennis:{name:'Tennis',ic:'🎾',col:'#9bb10a',three:false,markets:setsMarkets},
  basket:{name:'Basket',ic:'🏀',col:'#f0640f',three:false,markets:basketMarkets},
  hockey:{name:'Hockey',ic:'🏒',col:'#0ea5e9',three:true,markets:()=>HOCKEY_MARKETS},
  tt:{name:'Ping-pong',ic:'🏓',col:'#14b8a6',three:false,markets:setsMarkets},
  rugby:{name:'Rugby',ic:'🏉',col:'#b45309',three:true,markets:m=>teamPointsMarkets(m,RUGBY)},
  hand:{name:'Handball',ic:'🤾',col:'#8b5cf6',three:true,markets:m=>teamPointsMarkets(m,HAND)},
  mma:{name:'MMA',ic:'🥊',col:'#e11d48',three:false,markets:mmaMarkets},
  usf:{name:'Foot US',ic:'🏈',col:'#7c3f00',three:false,markets:()=>[]},
  base:{name:'Baseball',ic:'⚾',col:'#2563eb',three:false,markets:()=>[]},
  volley:{name:'Volley',ic:'🏐',col:'#eab308',three:false,markets:()=>[]},
  lax:{name:'Crosse',ic:'🥍',col:'#0d9488',three:false,markets:()=>[]},
  afl:{name:'Foot australien',ic:'🏉',col:'#be123c',three:false,markets:()=>[]},
  fhk:{name:'Hockey sur gazon',ic:'🏑',col:'#15803d',three:false,markets:()=>[]},
  wpolo:{name:'Water-polo',ic:'🤽',col:'#0284c7',three:false,markets:()=>[]}
};
const SPORT_ORDER=['foot','tennis','basket','rugby','hockey','hand','mma','tt'];
const SPIC={all:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>',foot:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.6l4.2 3-1.6 4.9H9.4l-1.6-4.9z"/><path d="M12 3v4.6M20.4 9.4l-4.2 1.2M16.9 19.4l-2.3-3.9M7.1 19.4l2.3-3.9M3.6 9.4l4.2 1.2"/></svg>',tennis:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M5.7 5.6c3.2 3.4 3.2 9.4 0 12.8M18.3 5.6c-3.2 3.4-3.2 9.4 0 12.8"/></svg>',basket:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3v18M5.6 5.7c2.9 3.1 2.9 9.5 0 12.6M18.4 5.7c-2.9 3.1-2.9 9.5 0 12.6"/></svg>',rugby:'<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="12" rx="10" ry="6" transform="rotate(-45 12 12)"/><path d="M8.6 15.4l6.8-6.8M10 12.6l1.4 1.4M11.4 11.2l1.4 1.4M12.8 9.8l1.4 1.4"/></svg>',hockey:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3l6.2 13.5c.3.6.9 1 1.6 1H20"/><path d="M13.2 16.5H20v3h-6.6a3 3 0 0 1-2.7-1.7L4 3"/><ellipse cx="6.5" cy="19.5" rx="3" ry="1.5"/></svg>',hand:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 3c2.6 2.8 2.6 6.2 0 9s-2.6 6.2 0 9M3.4 9.3c3.4.4 6.3 1.4 8.6 2.7M20.6 9.3c-3.4.4-6.3 1.4-8.6 2.7"/></svg>',mma:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 12V7a4 4 0 0 1 4-4h3a4 4 0 0 1 4 4v5a5 5 0 0 1-5 5h-2.5A3.5 3.5 0 0 1 7 13.5z"/><path d="M7 11.5h5.5M11 3.2v4M8.5 17v4h7v-4.3"/></svg>',tt:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.5"/><path d="M14.7 14.7l5 5"/><circle cx="18.6" cy="5.6" r="1.7"/></svg>'};

function marketsOf(m){if(!m._mk)m._mk=SPORTS[m.sp].markets(m);return m._mk}

/* ---------- Modèle de cotes : on part des cotes du vainqueur pour calculer les autres marchés ---------- */
const GRID=[];for(let i=1;i<=120;i++)GRID.push(i*0.05);
const PV=GRID.map(l=>{const v=[];for(let k=0;k<=14;k++)v.push(pois(k,l));return v});
const CV=PV.map(v=>{const c=[];let s=0;for(let k=0;k<=14;k++){c.push(s);s+=v[k]}return c});
function fitGoals(o){
  const inv=o.map(x=>1/x),s=inv[0]+inv[1]+inv[2],q=inv.map(x=>x/s);
  let best=1e9,bi=20,bj=20;
  for(let i=0;i<GRID.length;i++){const A=PV[i];
    for(let j=0;j<GRID.length;j++){const B=PV[j],C=CV[j];let p1=0,pn=0;
      for(let x=0;x<=14;x++){p1+=A[x]*C[x];pn+=A[x]*B[x]}
      const e=(p1-q[0])**2+(pn-q[1])**2+(1-p1-pn-q[2])**2;
      if(e<best){best=e;bi=i;bj=j}}}
  return[GRID[bi],GRID[bj]];
}
// Football avec la ligne de buts des bookmakers : total de buts attendu = 1,14 + 0,70 × ligne (ajusté sur 514 matchs réels
// du 23/11 au 24/12/2026 ; l'ancien calcul sans la ligne sous-estimait les buts : « plus de 2,5 » prévu 51 % pour 62 % réel)
const GOALS_A=1.14,GOALS_B=0.70;
function fitGoalsT(o,T){const inv=o.map(x=>1/x),s=inv[0]+inv[1]+inv[2],q=inv.map(x=>x/s);let best=1e9,bk=.5;
  for(let k=0.1;k<=0.9;k+=0.0025){const lh=T*k,la=T*(1-k);let p1=0,pn=0;
    for(let i=0;i<=14;i++){const pi=pois(i,lh);for(let j=0;j<=14;j++){const p=pi*pois(j,la);if(i>j)p1+=p;else if(i===j)pn+=p}}
    const e=(p1-q[0])**2+(pn-q[1])**2+(1-p1-pn-q[2])**2;if(e<best){best=e;bk=k}}
  return[T*bk,T*(1-bk)]}
function fitHockey(o,T){ // total de buts fixé (≈6 en NHL), on ajuste la répartition sur les cotes 1 et 2
  const t=1/o[0]/(1/o[0]+1/o[2]);let best=1e9,bk=.5;
  for(let k=0.15;k<=0.85;k+=0.005){const lh=T*k,la=T*(1-k);let p1=0,p2=0;
    for(let i=0;i<=14;i++)for(let j=0;j<=14;j++){const p=pois(i,lh)*pois(j,la);if(i>j)p1+=p;else if(j>i)p2+=p}
    const e=Math.abs(p1/(p1+p2)-t);if(e<best){best=e;bk=k}}
  return[T*bk,T*(1-bk)];
}
const p2way=o=>{const a=1/o[0],b=1/o[1];return a/(a+b)};
function setsDist(p,bo){
  const n=bo===5?3:2,C=(a,b)=>{let r=1;for(let i=1;i<=b;i++)r=r*(a-b+i)/i;return r};
  const win=q=>{let t=0;for(let w=0;w<n;w++)t+=C(n-1+w,w)*Math.pow(q,n)*Math.pow(1-q,w);return t};
  let lo=0.01,hi=0.99;for(let k=0;k<50;k++){const mid=(lo+hi)/2;if(win(mid)<p)lo=mid;else hi=mid}
  const q=(lo+hi)/2,d=[];
  for(let w=0;w<n;w++){d.push([n,w,C(n-1+w,w)*Math.pow(q,n)*Math.pow(1-q,w)]);d.push([w,n,C(n-1+w,w)*Math.pow(1-q,n)*Math.pow(q,w)])}
  return d;
}
function invPhi(p){ // approximation de la loi normale inverse
  const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239],b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155211218],c=[-0.007784894002430293,-0.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],dd=[0.007784695709041462,0.3224671290700398,2.445134137142996,3.754408661907416];
  const pl=0.02425;let q,r;
  if(p<pl){q=Math.sqrt(-2*Math.log(p));return(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((dd[0]*q+dd[1])*q+dd[2])*q+dd[3])*q+1)}
  if(p>1-pl){q=Math.sqrt(-2*Math.log(1-p));return-(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((dd[0]*q+dd[1])*q+dd[2])*q+dd[3])*q+1)}
  q=p-0.5;r=q*q;return(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1);
}
function pointsDist(p,tl){
  const sdM=12,sdT=16,mu=sdM*invPhi(Math.min(.995,Math.max(.005,p))),d=[];
  const g=(x,s)=>Math.exp(-x*x/(2*s*s));
  for(let D=-60.5;D<=60.5;D+=1){const wD=g(D-mu,sdM);if(wD<1e-6)continue;
    for(let T=-60;T<=60;T+=2){const wT=g(T,sdT);d.push([(tl+T+D)/2,(tl+T-D)/2,wD*wT])}}
  return{d,mu};
}
function points3Dist(o,tl,sdM){
  const p1=1/o[0],p2=1/o[2],mu=sdM*invPhi(Math.min(.995,Math.max(.005,p1/(p1+p2)))),sdT=Math.max(6,tl*0.22),d=[];
  const g=(x,s)=>Math.exp(-x*x/(2*s*s));
  for(let D=-Math.round(5*sdM);D<=Math.round(5*sdM);D++){const wD=g(D-mu,sdM);if(wD<1e-6)continue;
    for(let T=-Math.round(3*sdT);T<=Math.round(3*sdT);T+=2){d.push([(tl+T+D)/2,(tl+T-D)/2,wD*g(T,sdT)])}}
  return{d,mu};
}
function mmaDist(p){
  const f={KO:.4,SUB:.2,DEC:.4},d=[];
  for(const w in f){d.push([1,0,p*f[w],w]);d.push([0,1,(1-p)*f[w],w])}
  return d;
}
const FIX={};
let lastSync=null;
function build(day,arr){
  const old=FIX[day]||[];
  FIX[day]=arr.map(r=>{
    const sp=SPORTS[r.sp]?r.sp:'foot';
    const prev=old.find(m=>m.id===day+'_'+r.id);
    const m={id:day+'_'+r.id,day,sp,comp:frc(r.c)||SPORTS[sp].name,flag:r.f||SPORTS[sp].ic,home:frn(r.h),away:frn(r.a),rh:r.h,ra:r.a,ko:new Date(r.t).getTime(),o:r.o,bo:r.bo||3,tl:r.tl,bt:Array.isArray(r.bt)?r.bt:null,stx:r.stx||null,e:r.e||null,lp:r.lp||null,s:Array.isArray(r.s)?r.s:null,x:r.x||null,_o:{}};
    if(m.bt&&m.s&&!Array.isArray(m.s[2]))m.s=null; // buteurs pas encore connus : le match n'est pas réglé
    const same=prev&&prev.o.join()===r.o.join()&&prev.tl===r.tl&&prev.bo===m.bo;
    if(same){m.dist=prev.dist;m.hl=prev.hl}
    else if(sp==='foot'||sp==='hockey'){
      // hockey : la ligne compte les prolongations, les paris se règlent sur le temps réglementaire (≈0,3 but de moins, mesuré sur 185 matchs)
      const lam=sp==='hockey'?fitHockey(r.o,(r.tl||6)-0.3):r.tl?fitGoalsT(r.o,GOALS_A+GOALS_B*r.tl):fitGoals(r.o),d=[];for(let i=0;i<=14;i++)for(let j=0;j<=14;j++)d.push([i,j,pois(i,lam[0])*pois(j,lam[1])]);m.dist=d;
    }else if(sp==='basket'){const pd=pointsDist(p2way(r.o),r.tl||200);m.dist=pd.d;m.hl=-(Math.round(pd.mu)+(pd.mu>=0?0.5:-0.5))}
    else if(sp==='rugby'||sp==='hand'){const cfg=sp==='rugby'?RUGBY:HAND,pd=points3Dist(r.o,sp==='rugby'&&(!r.tl||r.tl===46)?RUGBY_MU:r.tl||cfg.tl,cfg.sd);m.dist=pd.d;m.hl=-(Math.round(pd.mu)+(pd.mu>=0?0.5:-0.5))}
    else if(sp==='mma')m.dist=mmaDist(p2way(r.o));
    else m.dist=setsDist(p2way(r.o),m.bo);
    if((sp==='basket'||sp==='rugby'||sp==='hand')&&m.hl==null)m.hl=-0.5;
    let t=0;for(const x of m.dist)t+=x[2];m.tot=t;
    return m;
  }).sort((a,b)=>a.ko-b.ko);
}
/* ---------- Paris en direct (scores ESPN, mis à jour toutes les 20 s) ---------- */
const LV={}; // matchs en direct (id → match)
let LIVE_OFF=0; // décalage entre l'horloge du serveur et celle du téléphone
const lnow=()=>Date.now()+LIVE_OFF;
const phi=x=>{const t=1/(1+0.2316419*Math.abs(x)),d=0.3989423*Math.exp(-x*x/2),p=d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return x>0?1-p:p};
const LKIND={foot:'g',hockey:'g',basket:'p',usf:'p',base:'p',afl:'p',lax:'p',fhk:'p',wpolo:'p',tennis:'s',volley:'s',mma:'x'};
// [nombre de périodes, minutes par période, total moyen, écart-type de l'écart final, pas des lignes]
const LSTRUCT={'basketball/nba':[4,12,226,12,5],'basketball/wnba':[4,10,163,10,4],'basketball/mens-college-basketball':[2,20,145,11,4],'basketball/womens-college-basketball':[4,10,135,11,4],
  'football/nfl':[4,15,44,13.5,3],'football/college-football':[4,15,52,15,3],'football/cfl':[4,15,50,13,3],'football/ufl':[4,15,42,13,3],
  'baseball/mlb':[9,0,8.5,3.6,1],'baseball/college-baseball':[9,0,11,4.5,1],'australian-football/afl':[4,20,165,28,6],
  'lacrosse/nll':[4,15,21,4,2],'lacrosse/pll':[4,12,22,4,2],'lacrosse/mens-college-lacrosse':[4,15,23,4,2],
  'field-hockey/womens-college-field-hockey':[4,15,4.5,2,1],'water-polo/mens-college-water-polo':[4,8,22,3,2]};
function lstruct(r){return LSTRUCT[r.lp]||(r.sp==='hockey'?[3,20,6]:r.sp==='foot'?[2,45,2.6]:[4,12,150,12,4])}
function lelapsed(r){
  if(r.st==='pre')return 0;if(r.st==='post')return 1;
  const det=String(r.det||''),per=+r.per||0;
  if(r.sp==='foot'){if(/HT|Half|Mi-temps/i.test(det))return .5;if(per>2)return .995;let mn=parseInt(String(r.clk||det),10);if(!isNaN(mn)&&r.maj)mn+=Math.min(2,Math.max(0,(lnow()-r.maj)/60000));return Math.min(.995,Math.max(0,(isNaN(mn)?(per>1?60:20):mn)/95))}
  const S=lstruct(r),n=S[0],L=S[1];
  if(/Half|HT/i.test(det)&&!/1st|2nd/i.test(det))return .5;
  if(/End of/i.test(det))return Math.min(.995,per/n);
  if(!L){const bot=/Bot|Mid|End/i.test(det)?.5:0;return Math.min(.995,Math.max(0,(Math.max(1,per)-1+bot+.25)/n))}
  if(per>n)return .995;
  const c=String(r.clk||'').split(':'),rem=c.length>1?(+c[0]||0)+(+c[1]||0)/60:L;
  return Math.min(.995,Math.max(0,((Math.max(1,per)-1)*L+(L-Math.min(L,rem)))/(n*L)));
}
const fmtL=x=>String(x).replace('.',',');
const sgn=x=>(x>0?'+':'')+fmtL(x);
// ---- options (le libellé et la règle se déduisent de l'identifiant : le pari se règle même si le score a changé)
function lparse(m,mk,id){
  const H=m.home,A=m.away,num=s=>parseFloat(s);
  switch(mk){
    case '1x2':return id==='1'?{id,label:H,fn:(h,a)=>h>a}:id==='N'?{id,label:'Match nul',fn:(h,a)=>h==a}:id==='2'?{id,label:A,fn:(h,a)=>h<a}:null;
    case 'dc':return id==='1N'?{id,label:H+' ou nul',fn:(h,a)=>h>=a}:id==='12'?{id,label:H+' ou '+A,fn:(h,a)=>h!=a}:id==='N2'?{id,label:'Nul ou '+A,fn:(h,a)=>h<=a}:null;
    case 'win':return id==='1'?{id,label:H,fn:(h,a,w)=>w&&w.win?w.win===1:h>a}:id==='2'?{id,label:A,fn:(h,a,w)=>w&&w.win?w.win===2:a>h}:null;
    case 'ou':case 'tp':{const L=num(id.slice(1));if(isNaN(L))return null;const u=m.sp==='foot'||m.sp==='hockey'?' buts':' pts';
      return id[0]==='p'?{id,label:'Plus de '+fmtL(L)+u,fn:(h,a)=>h+a>L}:id[0]==='m'?{id,label:'Moins de '+fmtL(L)+u,fn:(h,a)=>h+a<L}:null}
    case 'btts':return id==='oui'?{id,label:'Oui',fn:(h,a)=>h>0&&a>0}:id==='non'?{id,label:'Non',fn:(h,a)=>!(h>0&&a>0)}:null;
    case 'eh':case 'ea':{const k=+id.slice(1),T=mk==='eh'?H:A,side=mk==='eh'?0:1;if(isNaN(k))return null;
      return id[0]==='o'?{id,label:'Oui',fn:(h,a)=>[h,a][side]>k}:id[0]==='n'?{id,label:'Non',fn:(h,a)=>[h,a][side]<=k}:null}
    case 'cs':{const p=id.split('-').map(Number);if(p.length!==2||p.some(isNaN))return null;return{id,label:p[0]+' - '+p[1],fn:(h,a)=>h==p[0]&&a==p[1]}}
    case 'hcp':{const X=num(id.slice(1));if(isNaN(X))return null;return id[0]==='h'?{id,label:H+' '+sgn(X),fn:(h,a)=>h-a+X>0}:id[0]==='a'?{id,label:A+' '+sgn(-X),fn:(h,a)=>h-a+X<0}:null}
    case 'set':{const p=id.split('_').map(Number);if(p.length!==2||p.some(isNaN))return null;
      return{id,label:'Set '+p[0]+' : '+(p[1]===1?H:A),fn:(h,a,w)=>{const z=w&&w.ls&&w.ls[p[0]-1];return !!z&&(p[1]===1?z[0]>z[1]:z[1]>z[0])}}}
    case 'ns':{const n=+id.slice(1);if(!n)return null;return{id,label:n+' sets',fn:(h,a)=>h+a===n}}
  }
  return null;
}
const LMK={'1x2':'Résultat du match','dc':'Double chance','win':'Vainqueur','ou':'Nombre total de buts','tp':'Total de points','btts':'Les deux équipes marquent','cs':'Score exact','hcp':'Handicap','set':'Vainqueur du set en cours','ns':'Nombre de sets'};
function lmarkets(m){
  const k=LKIND[m.sp]||'x',r=m.lv,c=(r.s||[0,0]),h=c[0],a=c[1],L=[];
  const mk=(key,opts,title)=>L.push({key,title:title||LMK[key],live:1,opts:()=>opts.map(id=>lparse(m,key,id)).filter(Boolean),parse:(mm,id)=>lparse(mm,key,id)});
  if(k==='g'){
    if(m.sp==='foot'){mk('1x2',['1','N','2']);}else mk('win',['1','2'],'Vainqueur (prolongations incluses)');
    if(m.sp==='foot')mk('dc',['1N','12','N2']);
    const ls=[];for(let i=0;i<5;i++){const l=h+a+i+.5;ls.push('p'+l,'m'+l)}mk('ou',ls);
    if(m.sp==='foot'){mk('btts',['oui','non']);mk('eh',['o'+h,'n'+h],m.home+' marque encore');mk('ea',['o'+a,'n'+a],m.away+' marque encore');
      const cs=[];for(let i=0;i<4;i++)for(let j=0;j<4;j++)cs.push((h+i)+'-'+(a+j));mk('cs',cs)}
  }else if(k==='p'){
    const P=lpts(m);mk('win',['1','2'],'Vainqueur'+(m.sp==='base'?'':' (prolongations incluses)'));
    const x=Math.round(-P.pm)+(P.pm>0?-.5:.5);mk('hcp',['h'+x,'a'+x],'Handicap');
    const st=lstruct(r)[4]||4,pt=Math.round(P.pt)+.5,ls=[];for(const l of [pt-st,pt,pt+st])if(l>h+a)ls.push('p'+l,'m'+l);mk('tp',ls);
  }else if(k==='s'){
    mk('win',['1','2'],'Vainqueur du match');
    const cur=(r.ls||[]).length;mk('set',r.st==='in'&&cur?[cur+'_1',cur+'_2']:[],'Vainqueur du set '+(cur||1));
    const n=Math.ceil((r.bo||3)/2),ns=[];for(let t=n;t<=2*n-1;t++)ns.push('n'+t);mk('ns',ns);
  }
  return L;
}
// ---- modèles de probabilité
function lgoals(m){
  if(m._gd)return m._gd;const r=m.lv,o=r.o||{},c=r.s||[0,0],e=lelapsed(r),rem=(1-e)*(m.sp==='foot'?1.3:1.12);let lam;
  if(m.sp==='hockey')lam=(o.h&&o.a)?fitHockey([o.h,4,o.a],o.tot||6):[3.1,2.8];
  else lam=(o.h&&o.d&&o.a)?fitGoals([o.h,o.d,o.a]):(o.h&&o.a)?fitGoals([o.h,3.4,o.a]):[1.45,1.15];
  const d=[];for(let i=0;i<=10;i++)for(let j=0;j<=10;j++){const p=pois(i,lam[0]*rem)*pois(j,lam[1]*rem);if(p>1e-7)d.push([c[0]+i,c[1]+j,p])}
  return m._gd=d;
}
function lpts(m){
  if(m._pp)return m._pp;const r=m.lv,o=r.o||{},S=lstruct(r),c=r.s||[0,0],e=lelapsed(r),rem=Math.max(.002,1-e),sd=S[3]||12,T=o.tot||S[2]||150;
  let mu=o.spr!=null?-o.spr:(o.h&&o.a)?sd*invPhi(Math.min(.98,Math.max(.02,(1/o.h)/(1/o.h+1/o.a)))):(m.sp==='basket'?2.5:1.5);
  const P={mr:mu*rem,sr:sd*Math.sqrt(rem)+.35,tr:T*rem,st:sd*1.15*Math.sqrt(rem)+.35,d:c[0]-c[1],t:c[0]+c[1]};
  P.pm=P.d+P.mr;P.pt=P.t+P.tr;return m._pp=P;
}
function lsets(m){
  if(m._sd)return m._sd;const r=m.lv,ls=r.ls||[],n=Math.ceil((r.bo||3)/2),c=r.s||[0,0];
  let gd=0;for(let i=0;i<ls.length-(r.st==='in'?1:0);i++)gd+=ls[i][0]-ls[i][1];
  const q=Math.min(.78,Math.max(.22,.5+.06*(c[0]-c[1])+.012*gd)),cur=r.st==='in'&&ls.length?ls[ls.length-1]:null;
  let cp=q;if(cur){const d=cur[0]-cur[1],mx=Math.max(cur[0],cur[1]),k=m.sp==='volley'?.08*(1+mx/25):.35*(1+mx/6);cp=1/(1+Math.exp(-(d*k+(q-.5)*3)));cp=Math.min(.985,Math.max(.015,cp))}
  const out={};const rec=(A,B,p,first)=>{if(A>=n||B>=n){out[A+'-'+B]=(out[A+'-'+B]||0)+p;return}const w=first&&cur?cp:q;rec(A+1,B,p*w,false);rec(A,B+1,p*(1-w),false)};
  rec(c[0],c[1],1,true);return m._sd={out,cp,cur:ls.length};
}
function lprob(m,mk,id){
  const k=LKIND[m.sp]||'x',o=lparse(m,mk,id);if(!o||k==='x')return null;
  if(k==='g'){let p=0;for(const x of lgoals(m))if(o.fn(x[0],x[1]))p+=x[2];
    if(mk==='win'){let t=0;for(const x of lgoals(m))if(x[0]===x[1])t+=x[2];p+=t/2}return p}
  if(k==='p'){const P=lpts(m),num=parseFloat(id.slice(1));
    if(mk==='win')return id==='1'?phi((P.d+P.mr)/P.sr):1-phi((P.d+P.mr)/P.sr);
    if(mk==='hcp'){const z=phi((P.d+P.mr+num)/P.sr);return id[0]==='h'?z:1-z}
    if(mk==='tp'){const z=phi((P.t+P.tr-num)/P.st);return id[0]==='p'?z:1-z}return null}
  if(k==='s'){const D=lsets(m);
    if(mk==='set'){const p=id.split('_').map(Number);if(p[0]!==D.cur)return null;return p[1]===1?D.cp:1-D.cp}
    let p=0;for(const key in D.out){const[A,B]=key.split('-').map(Number);if(mk==='win'?(id==='1'?A>B:B>A):(A+B===+id.slice(1)))p+=D.out[key]}return p}
  return null;
}
// le match peut-il être parié maintenant ? (score frais, pas juste après un but, pas la toute fin)
function liveOpen(m){
  const r=m.lv;if(!r||LKIND[m.sp]==='x'||r.fin)return false;
  if(r.st==='pre')return m.ko>lnow();
  if(r.st!=='in')return false;
  if(lnow()-r.maj>75e3)return false;
  if(lnow()-r.chg<90e3)return false;
  return lelapsed(r)<.985;
}
function liveSusp(m){const r=m.lv;return r&&r.st==='in'&&(lnow()-r.chg<90e3||lnow()-r.maj>75e3)}
function liveOdds(m,mk,id){
  if(!liveOpen(m))return null;
  const key=mk+'|'+id;if(key in m._o)return m._o[key];
  const p=lprob(m,mk,id);
  const v=p==null||p<.02||p>.95?null:Math.min(100,Math.max(1.02,Math.floor(100/(p*1.07))/100));
  return m._o[key]=v;
}
function liveBuild(r){
  const sp=SPORTS[r.sp]?r.sp:'foot';
  const m={id:'L:'+r.id,L:1,lv:r,day:'live',sp,comp:frc(r.lg)||SPORTS[sp].name,flag:SPORTS[sp].ic,home:frn(r.h),away:frn(r.a),ko:+r.t||Date.parse(r.t)||0,o:null,bo:r.bo||3,s:null,x:null,_o:{}};
  if(r.fin)m.x='Match annulé ou reporté';
  else if(r.st==='post'){const c=r.s||[0,0];m.s=[c[0],c[1],{ls:r.ls||null,win:r.win||0}]}
  m._mk=lmarkets(m);
  return m;
}
function findMatch(id){if(id&&id.startsWith('L:'))return LV[id]||null;const d=id.split('_')[0];return(FIX[d]||[]).find(m=>m.id===id)}
function mkTitle(mk,m){return typeof mk.title==='function'?mk.title(m):mk.title}
function marketOf(m,mk){return marketsOf(m).find(k=>k.key===mk)||null}
function getOpt(m,mk,opt){if(mk==='mm')return mmOpt(m,opt);const K=marketOf(m,mk);if(!K)return null;if(K.parse)return K.parse(m,opt);return K.opts(m).find(o=>o.id===opt)||null}
function oddsOf(m,mk,opt){
  if(mk==='mm')return m.L?null:mmOdds(m,mmParts(opt));
  if(m.L)return liveOdds(m,mk,opt);
  if(mk==='1x2'){const i={'1':0,'N':1,'2':2}[opt];return m.o[i]}
  if(mk==='win'){return m.o[opt==='1'?0:1]}
  if(mk==='but'){const p=(m.bt||[]).find(x=>butId(x[0])===opt);return p?p[2]:null}
  const key=mk+'|'+opt;if(key in m._o)return m._o[key];
  const o=getOpt(m,mk,opt);if(!o)return null;
  let p=0;for(const x of m.dist)if(o.fn(x[0],x[1],x[3]))p+=x[2];
  p/=m.tot;
  const v=p<0.004?null:Math.min(250,Math.max(1.01,Math.floor(100/(p*1.065))/100));
  return m._o[key]=v;
}
/* ---------- Combiné même match ---------- */
function mmParts(opt){try{const p=JSON.parse(opt);return Array.isArray(p)?p:[]}catch(e){return[]}}
function mmOpt(m,opt){const P=mmParts(opt);if(P.length<2)return null;const S=P.map(([k,o])=>k==='mm'?null:getOpt(m,k,o));if(S.some(x=>!x))return null;
  return{id:opt,label:P.map(([k],i)=>mmLbl(m,k,S[i])).join(' + '),fn:(h,a,w)=>S.every(x=>x.fn(h,a,w))}}
function mmLbl(m,k,o){if(k==='1x2'||k==='win'||k==='but'||k==='dc')return o.label;const K=marketOf(m,k);return K?mkTitle(K,m).replace(/\s*\(.*\)$/,'')+' : '+o.label:o.label}
function mmOdds(m,P){
  if(m.L||!m.dist||!m.tot||P.length<2)return null;
  const base=[],but=[];for(const[k,o]of P){if(k==='but')but.push(o);else{const x=getOpt(m,k,o);if(!x)return null;base.push(x)}}
  let p=1;if(base.length){p=0;for(const x of m.dist)if(base.every(b=>b.fn(x[0],x[1],x[3])))p+=x[2];p/=m.tot}
  for(const o of but){const v=oddsOf(m,'but',o);if(!v)return null;p*=Math.min(.95,1.06/v)}
  if(p<0.002)return null;return Math.min(500,Math.max(1.05,Math.floor(100/(p*1.08))/100))}
/* ---------- Cash out ---------- */
function curOddsSel(m,s){
  if(s.mk==='mm')return m.L||status(m)!=='avenir'?null:mmOdds(m,mmParts(s.opt));
  if(m.L){if(!liveOpen(m)||liveSusp(m))return null;return liveOdds(m,s.mk,s.opt)}
  return status(m)==='avenir'?oddsOf(m,s.mk,s.opt):null}
function cashValue(b){
  if(!b||b.status!=='pending'||!Array.isArray(b.sels)||b.sels.some(s=>s.bo))return null;
  let f=1,pend=0;
  for(const s of b.sels){const m=findMatch(s.matchId);if(!m)return null;
    if(m.x)continue;
    if(m.s){const o=getOpt(m,s.mk,s.opt);if(!(o&&o.fn(m.s[0],m.s[1],m.s[2])))return null;f*=s.odds;continue}
    const c=curOddsSel(m,s);if(!c)return null;f*=s.odds/c;pend++}
  if(!pend)return null;
  // le boost ne compte pas dans l'encaissement : il ne paie que si le pari est gagné jusqu'au bout
  let v=b.stake*f*0.94;v=Math.min(v,b.stake*b.odds*0.97);
  return Math.max(1,Math.floor(v))}
function cashBtn(b,v){return v!=null?'<button class="cashbtn" data-cash="'+b.id+'" data-v="'+v+'">💸 Encaisser <b>'+nf(v)+' '+bcur(b)+'</b><em></em></button>':'<div class="cashbtn off" data-cashph="'+b.id+'">💸 Encaissement indisponible pour le moment</div>'}
// le montant du cash out bouge en direct, sans recharger la page
function cashTick(){
  if(ui.tab!=='paris'||document.visibilityState!=='visible')return;
  for(const b of state.bets){if(b.status!=='pending')continue;
    const el=document.querySelector('[data-cash="'+b.id+'"],[data-cashph="'+b.id+'"]');if(!el)continue;
    const v=cashValue(b);
    if(v==null){if(el.dataset.cash){el.outerHTML=cashBtn(b,null)}continue}
    if(el.dataset.cashph){el.outerHTML=cashBtn(b,v);continue}
    const old=+el.dataset.v;if(old===v)continue;
    el.dataset.v=v;el.querySelector('b').textContent=nf(v)+' '+bcur(b);
    const up=v>old;el.querySelector('em').textContent=up?' ▲':' ▼';el.classList.remove('up','dn');void el.offsetWidth;el.classList.add(up?'up':'dn');
    clearTimeout(el._t);el._t=setTimeout(()=>{el.classList.remove('up','dn');const e=el.querySelector('em');if(e)e.textContent=''},2500)}
  const pv=document.getElementById('cashPopV');
  if(pv){const b=state.bets.find(x=>x.id===pv.dataset.id),v=cashValue(b);pv.textContent=v==null?'⏸ suspendu':nf(v)+' '+bcur(b);const g=document.querySelector('[data-cashgo]');if(g)g.disabled=v==null}}
setInterval(cashTick,2000);
function openCash(id){const b=state.bets.find(x=>x.id===id),v=cashValue(b);if(v==null){toast('Encaissement indisponible pour le moment (match en pause ou cotes suspendues).');renderView();return}
  popup('<div class="pop-ic big">💸</div><h3>Encaisser ce pari ?</h3><p>Tu reçois <b id="cashPopV" data-id="'+b.id+'">'+nf(v)+' '+bcur(b)+'</b> tout de suite et le pari s\'arrête là.<br><small>Gain possible si tu attends la fin : '+nf(Math.round(b.stake*b.odds))+' '+bcur(b)+'</small></p><div class="pop-btns"><button class="pbtn" data-cashgo="'+b.id+'">💸 Encaisser maintenant</button><button class="pbtn ghost2" data-popclose="1">Je garde mon pari</button></div><p style="font-size:12px;opacity:.65;margin-top:8px">Le montant change avec le score et les cotes : il est recalculé au moment où tu valides.</p>')}
function doCash(id){const b=state.bets.find(x=>x.id===id),v=cashValue(b);closePop();
  if(v==null){toast('Trop tard : les cotes viennent de changer ou le match est en pause. Réessaie.');renderView();return}
  b.status='cash';b.payout=v;b.cashAt=Date.now();
  if(b.pay==='c')state.coins+=v;else{state.diamonds+=v;state.stats.earned=(state.stats.earned||0)+v;
    if(!state.month||state.month.id!==monthId())state.month={id:monthId(),earned:0};state.month.earned+=v;if(state.week)state.week.earned+=v}
  save();renderAll();celebrate('💸','Pari encaissé !','<b>+'+nf(v)+' '+bcur(b)+'</b> ajoutés. Bien joué !')}
/* ---------- Équipes favorites ---------- */
const isFav=n=>Array.isArray(state.favs)&&state.favs.includes(n);
function toggleFav(n){state.favs=Array.isArray(state.favs)?state.favs:[];const i=state.favs.indexOf(n);
  if(i>=0){state.favs.splice(i,1);toast('💔 '+n+' retiré de tes équipes')}else{if(state.favs.length>=20){toast('20 équipes maximum');return}state.favs.push(n);toast('❤️ '+n+' ajouté à tes équipes'+(notifOn()?' : notification avant ses matchs':''))}
  save();renderView()}
/* ---------- Prédiction PronoClub ---------- */
// Probabilités tirées des cotes (marge des bookmakers retirée) et du modèle de score qui calcule toutes les cotes de l'appli.
// Vérifié sur 947 matchs terminés (foot, basket, hockey, rugby) du 23/11 au 24/12/2026 : issues annoncées entre 50 et 60 %
// → arrivées 57 % du temps ; 60-70 % → 62 % ; 70-80 % → 72 % ; 80-90 % → 82 %. Ajouter la forme récente n'améliorait pas
// la précision sur ces matchs : elle reste affichée à part, sans entrer dans le calcul.
const PRED_TEST={n:947,bins:[[30,40,32],[40,50,45],[50,60,57],[60,70,62],[70,80,72],[80,90,82]]};
function predOf(m){
  if(!m||m.L||!Array.isArray(m.o)||m.o.length<2||m.o.some(x=>!(x>1)))return null;
  const inv=m.o.map(x=>1/x),s=inv.reduce((a,b)=>a+b,0),P={q:inv.map(x=>x/s)};
  if((m.sp==='foot'||m.sp==='hockey')&&Array.isArray(m.dist)&&m.dist.length){
    const L=m.sp==='foot'?2.5:5.5;let t=0,ov=0,bt=0,b=null;
    for(const x of m.dist){t+=x[2];if(x[0]+x[1]>L)ov+=x[2];if(x[0]>0&&x[1]>0)bt+=x[2];if(!b||x[2]>b[2])b=x}
    if(t>0){P.line=L;P.over=ov/t;P.btts=bt/t;P.score=b?[b[0],b[1]]:null}}
  if(m.sp==='basket'&&m.tl)P.total=m.tl;
  if(m.sp==='rugby')P.total=(!m.tl||m.tl===46)?RUGBY_MU:m.tl;
  return P}
function predHtml(m){const P=predOf(m);if(!P)return'';const q=P.q,pc=x=>Math.round(x*100)+' %',three=q.length===3;
  const names=three?[m.home,'Nul',m.away]:[m.home,m.away],cls=three?['h','n','a']:['h','a'],top=Math.max(...q),fav=q.indexOf(top);
  let h='<div class="pr"><div class="pr-bar">'+q.map((x,i)=>'<i class="pr-'+cls[i]+'" style="width:'+(x*100).toFixed(1)+'%"></i>').join('')+'</div>'+
    '<div class="pr-l'+(three?'':' two')+'">'+q.map((x,i)=>'<span class="'+(i===fav?'on':'')+'"><b>'+pc(x)+'</b><em>'+esc(names[i])+'</em></span>').join('')+'</div>';
  const k=[];
  if(P.over!=null)k.push(['⚽','Plus de '+fr(P.line)+' buts',pc(P.over)]);
  if(P.btts!=null)k.push(['🥅','Les deux équipes marquent',pc(P.btts)]);
  if(P.score)k.push(['🎯','Score le plus probable',P.score[0]+' - '+P.score[1]]);
  if(P.total)k.push(['📈','Total de points attendu','≈ '+Math.round(P.total)]);
  if(k.length)h+='<div class="pr-k">'+k.map(x=>'<div><i>'+x[0]+'</i><span>'+x[1]+'</span><b>'+x[2]+'</b></div>').join('')+'</div>';
  const B=PRED_TEST.bins.find(b=>top*100>=b[0]&&top*100<b[1]);
  h+='<p class="pr-n">Calculé à partir des cotes des bookmakers (leur marge retirée) et du modèle de score de PronoClub. '+
    (B?'Vérifié sur '+nf(PRED_TEST.n)+' matchs réels : ce qui était annoncé entre '+B[0]+' et '+B[1]+' % est arrivé '+B[2]+' % du temps.':'Vérifié sur '+nf(PRED_TEST.n)+' matchs réels.')+
    ' Une prédiction n\'est jamais une certitude.</p></div>';
  return h}
window.predHtml=predHtml;
function statsHtml(m){const x=m.stx;if(!x)return'';
  const fm=f=>String(f||'').split('').slice(0,5).map(c=>'<i class="fm fm-'+c+'">'+c+'</i>').join('')||'<small>–</small>';
  let h='<div class="pm-st"><h4>📊 Avant-match</h4>';
  if(x.f&&(x.f[0]||x.f[1]))h+='<div class="pm-r"><span>'+esc(m.home)+'</span><b>'+fm(x.f[0])+'</b></div><div class="pm-r"><span>'+esc(m.away)+'</span><b>'+fm(x.f[1])+'</b></div><p class="pm-n">Forme sur les 5 derniers matchs (V victoire · N nul · D défaite)</p>';
  if(x.r&&(x.r[0]||x.r[1]))h+='<div class="pm-r"><span>Classement</span><b>'+(x.r[0]?x.r[0]+'<sup>e</sup>':'–')+' · '+(x.r[1]?x.r[1]+'<sup>e</sup>':'–')+'</b></div>';
  if(x.h&&(x.h[0]+x.h[1]+x.h[2]))h+='<div class="pm-r"><span>Face-à-face ('+(x.h[0]+x.h[1]+x.h[2])+' derniers)</span><b>'+esc(m.home)+' '+x.h[0]+' V · '+x.h[1]+' N · '+x.h[2]+' D</b></div>';
  return h+'</div>'}
function status(m){
  if(m.x)return'annule';
  if(m.s)return'fini';
  if(Date.now()>=m.ko)return'live';
  return'avenir';
}

/* ---------- État & sauvegarde ---------- */
function fresh(){return{v:2,eco:ECO,updated:0,day:today(),coins:DAILY,diamonds:0,bets:[],inv:{boost:0,shield:0},owned:[],title:null,theme:null,nameFx:null,frame:null,stats:{won:0,lost:0,earned:0,best:0},streak:{n:0,last:null},week:{id:weekId(),earned:0},defis:[]}}
let state=fresh();
const ui={tab:'matchs',sport:'all',comp:'all',open:null,slip:[],mode:'simple',stakes:{},combi:100,boost:false,shield:false,betFilter:'pending',authMode:'login',board:null,boards:{week:null,all:null},boardMode:'rep',social:'chat',chatDraft:'',ligues:null,ligue:null,ligueBoard:null,filleuls:0};
const LS_SESSION='pronoclub_session';
let session=null,writing=false,pending=false,saveTimer=null,synced=false;
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const lsSet=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}};
ui.pay=lsGet('pc_pay')==='c'?'c':'d';
// déménagement depuis l'ancienne adresse (mgdn728.github.io/pronoclub) : on garde le joueur connecté
(function(){try{const q=new URLSearchParams(location.search),m=q.get('mig');if(!m)return;
  const o=JSON.parse(decodeURIComponent(escape(atob(m.replace(/-/g,'+').replace(/_/g,'/')))));
  if(o&&o.s&&o.s.pseudo&&o.s.token&&!lsGet(LS_SESSION))lsSet(LS_SESSION,JSON.stringify(o.s));
  if(o&&o.p&&/^[A-Za-z0-9_.-]{3,20}$/.test(o.p)&&!lsGet('pc_parrain'))lsSet('pc_parrain',o.p);
  q.delete('mig');history.replaceState(null,'',location.pathname+(q.toString()?'?'+q:'')+location.hash)}catch(e){}})();
try{session=JSON.parse(lsGet(LS_SESSION)||'null')}catch(e){}
(function(){try{const q=new URLSearchParams(location.search),p=q.get('p'),l=q.get('l');
  if(p&&/^[A-Za-z0-9_.-]{3,20}$/.test(p)&&!(session&&session.pseudo.toLowerCase()===p.toLowerCase()))lsSet('pc_parrain',p);
  if(l&&/^[A-Za-z0-9]{6}$/.test(l))lsSet('pc_ligue',l.toUpperCase());
  if(q.has('paris'))ui.tab='paris';
  if(q.has('grille')){ui.tab='matchs';ui.grOpen=1}
  const tb=q.get('tab');if(['surv','club','bj','matchs','live','paris','chat','boutique'].includes(tb))ui.tab=tb;
  if(q.has('chat')){ui.tab='chat';ui.social='chat'}
  if(q.has('amis')){ui.tab='chat';ui.social='amis';const ap=q.get('amis');if(ap)ui.mpStart=ap}
  if(q.has('ligues')){ui.tab='chat';ui.social='ligues'}
  if(q.has('duels')){ui.tab='chat';ui.social='amis'}
  if(q.has('fil')){ui.tab='chat';ui.social='fil'}
  if(q.has('jeux'))ui.tab='bj';
  if(q.has('classement')){ui.tab='chat';ui.social='board'}
  if(q.has('experts')){ui.tab='chat';ui.social='experts'}
  if(q.has('live'))ui.tab='live';
  if(q.has('notif'))setTimeout(()=>{try{sessionStorage.setItem('pc_land','1');landingClose()}catch(e){}if(session)openNotifs()},1500);
  window.__q0=location.search;if(location.search)history.replaceState(null,'',location.pathname)}catch(e){}})();
if(session){try{const s=lsGet('pronoclub_state_'+session.pseudo.toLowerCase());if(s)state=Object.assign(fresh(),JSON.parse(s))}catch(e){}}

/* --- Supabase : comptes, sauvegarde, classement --- */
async function rpc(fn,args){
  const r=await fetch(SB_URL+'/rest/v1/rpc/'+fn,{method:'POST',headers:{'apikey':SB_KEY,'Content-Type':'application/json'},body:JSON.stringify(args||{})});
  const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(e){}
  if(!r.ok){const e=new Error((data&&data.message)||('Erreur '+r.status));e.code=data&&data.message;throw e}
  return data;
}
const ERR={pseudo_invalide:'Pseudo : 3 à 20 caractères (lettres, chiffres, _ . -).',mdp_court:'Le mot de passe doit faire au moins 6 caractères.',pseudo_pris:'Ce pseudo est déjà pris.',identifiants:'Pseudo, e-mail ou mot de passe incorrect.',trop_de_tentatives:'Trop de tentatives : réessaie dans 15 minutes.',email_invalide:'Adresse e-mail invalide.',email_pris:'Cette adresse e-mail est déjà utilisée par un autre compte.',session:'Session expirée, reconnectez-vous.'};
function save(){
  if(!session||!synced)return;
  state.updated=Date.now();
  if(session)lsSet('pronoclub_state_'+session.pseudo.toLowerCase(),JSON.stringify(state));
  clearTimeout(saveTimer);saveTimer=setTimeout(pushRemote,1200);
}
async function pushRemote(){
  if(!session)return;
  if(writing){pending=true;return}
  writing=true;
  try{const r=await rpc('sauver',{p_token:session.token,p_etat:state});
    // le serveur renvoie les gains corrigés quand une hausse n'était pas justifiée par des paris vérifiés
    if(r&&typeof r==='object'){if(typeof r.earned==='number'&&state.stats)state.stats.earned=r.earned;if(typeof r.week==='number'&&state.week)state.week.earned=r.week;if(typeof r.month==='number'&&state.month)state.month.earned=r.month}}
  catch(e){if(e.code==='session')logout(ERR.session);else if(e.code==='eco'||e.code==='mise_trop_haute'){writing=false;synced=false;refreshFromServer();return}}
  writing=false;
  if(pending){pending=false;pushRemote()}
}
async function startSession(res){
  session={token:res.token,pseudo:res.pseudo};
  lsSet(LS_SESSION,JSON.stringify(session));
  state=res.etat?Object.assign(fresh(),res.etat):fresh();
  synced=true;
  closeAuth();tick(true);loadFixtures();setTimeout(notifResync,3000);setTimeout(notifAsk,6000);
  toast('👋 Bienvenue '+session.pseudo+' !');
  afterLogin();
}
// Annonce unique de la nouvelle économie (joueurs dont le compte a été remis à zéro le 24 déc. 2026)
function ecoNews(){try{if(!session||!state.eco_reset)return;const k='pc_eco2_'+session.pseudo.toLowerCase();if(lsGet(k))return;lsSet(k,'1');
  popup('<div class="pop-ic big">🆕</div><h3>Nouvelle saison : tout le monde repart à égalité</h3>'+
   '<p style="text-align:left">🪙 <b>'+nf(DAILY)+' pièces pour tout le monde</b> et 0 💎 : les classements repartent de zéro.<br>'+
   '⚖️ <b>Mise maximum '+nf(BET_MAX)+' pièces par pari</b> et '+nf(BET_DAY)+' par jour sur les matchs : c\'est le meilleur pronostiqueur qui gagne, pas le plus riche.<br>'+
   '🛍️ <b>Boutique à petits prix</b> : bonus dès 3 000 💎, pseudo doré à 50 000 💎.<br>'+
   '🎒 Tes objets achetés sont gardés.</p>'+
   '<div class="pop-btns"><button class="pbtn" data-popclose="1">C\'est parti !</button></div>')}catch(e){}}
async function afterLogin(){
  setTimeout(ecoNews,1500);
  await claimBonus();claimGifts();pkPoll();grLoad();
  const lc=lsGet('pc_ligue');
  if(lc&&session){try{const r=await rpc('ligue_rejoindre',{p_token:session.token,p_code:lc});lsSet('pc_ligue',null);ui.ligues=null;
    popup('<div class="pop-ic big">👥</div><h3>Bienvenue dans la ligue</h3><p>Vous avez rejoint <b>'+esc(r.nom)+'</b>. Retrouvez son classement dans l\'onglet Social.</p><div class="pop-btns"><button class="pbtn" data-tab="chat" data-social="ligues" data-ligue="'+esc(r.code)+'">Voir la ligue</button></div>')}
    catch(e){if(e.code==='code_inconnu'||e.code==='ligue_pleine'||e.code==='trop_de_ligues'){lsSet('pc_ligue',null);toast(LG_ERR[e.code])}}}
}
async function claimBonus(){
  if(!session||!synced)return;
  try{const r=await rpc('bonus_recuperer',{p_token:session.token});if(!r)return;const f0=ui.filleuls;ui.filleuls=r.filleuls||0;checkParrain();if(f0!==ui.filleuls&&(ui.tab==='matchs'||ui.tab==='invite'))renderView();
    if(r.bonus>0||r.dia>0){state.coins+=r.bonus||0;state.diamonds+=r.dia||0;save();renderAll();
      celebrate('🎁',r.dia>0&&!(r.bonus>0)?'Récompense reçue !':'Bonus reçu !','<b>'+[r.bonus>0?'+'+nf(r.bonus)+' pièces':'',r.dia>0?'+'+nf(r.dia)+' 💎':''].filter(Boolean).join(' et ')+'</b> pour toi (cadeau de retour, parrainage, Grille du jour ou vente au marché). Bravo !')}}catch(e){}
}
async function refreshFromServer(){
  if(!session)return;
  try{const res=await rpc('charger',{p_token:session.token});
    if(res&&res.etat&&(!synced||(res.etat.updated||0)>(state.updated||0)))state=Object.assign(fresh(),res.etat);
    const first=!synced;synced=true;
    if(first&&!(res&&res.etat))save();
    tick(false);
    if(first)afterLogin();
  }catch(e){if(e.code==='session')logout(ERR.session)}
}
function logout(msg){
  session=null;synced=false;lsSet(LS_SESSION,null);state=fresh();ui.slip=[];ui.ligues=null;ui.ligue=null;ui.filleuls=0;ui.amis=null;
  try{if(mp.open)closeMp();if(profOpen)closeProfil();if(pk.open)pkClose();clearInterval(pk.watch);pk.watch=null;pk.sent=null;pk.invId=null}catch(e){}
  renderAll();openAuth(msg);
}
function weekPrizeBox(){
  const P=ui.podium,m=['🥇','🥈','🥉'];
  return '<div class="wprize"><b>🎁 Récompenses de fin de semaine</b><div class="wp-row">'+WEEK_PRIZE.map((v,i)=>'<span class="p'+(i+1)+'">'+m[i]+' '+nf(v)+' 🪙</span>').join('')+'</div><small>Versées automatiquement chaque lundi aux 3 premiers de la semaine.</small>'+
    (Array.isArray(P)&&P.length?'<div class="wp-last">Semaine dernière : '+P.map(x=>m[x.rang-1]+' <b data-prof="'+esc(x.pseudo)+'" role="button">'+esc(x.pseudo)+'</b>').join(' · ')+'</div>':'')+'</div>'}
async function loadPodium(){try{ui.podium=await rpc('podium_semaine',{})}catch(e){ui.podium=null}if(ui.tab==='chat'&&ui.social==='board'&&ui.boardMode==='week')renderView()}
let weekClaiming=false;
async function claimWeek(){
  if(!session||!synced||weekClaiming)return;weekClaiming=true;
  try{const r=await rpc('recompenses_recevoir',{p_token:session.token});
    if(Array.isArray(r)&&r.length){const tot=r.reduce((a,x)=>a+(x.montant||0),0);state.coins+=tot;unlockBadge('podium');save();clearTimeout(saveTimer);pushRemote();renderAll();
      celebrate('🏆','Récompense de la semaine',r.map(x=>'Vous avez fini <b>'+(x.rang===1?'1er':x.rang+'e')+'</b> du classement de la semaine : <b>+'+nf(x.montant)+' pièces</b> !').join('<br>'))}}
  catch(e){}
  weekClaiming=false;claimMore()}
async function loadBoard(){
  const mode=ui.boardMode;if(mode==='week'&&ui.podium===undefined){ui.podium=null;loadPodium()}
  if(mode==='rep'){try{ui.boards.rep=await rpc('classement_reputation',{})||[]}catch(e){ui.boards.rep=isMissingFn(e)?'off':'err'}if(ui.tab==='chat'&&ui.social==='board')renderView();return}
  if(mode==='season'){try{ui.boards.season=await rpc('classement_saison',{})||[]}catch(e){ui.boards.season=isMissingFn(e)?'off':'err'}if(ui.tab==='chat'&&ui.social==='board')renderView();return}
  try{ui.boards[mode]=await rpc('classement',{p_semaine:mode==='week'})}
  catch(e){try{const r=await rpc('classement',{});ui.boards.all=r;ui.boards.week='old'}catch(e2){ui.boards[mode]='err'}}
  if(ui.tab==='chat'&&ui.social==='board')renderView();
}

/* --- Matchs : fichiers fixtures/AAAA-MM-JJ.json publiés avec le site --- */
async function loadFixtures(){
  const days=new Set([addDays(today(),-1),today(),addDays(today(),1),addDays(today(),2),addDays(today(),3)]);
  for(const b of state.bets)if(b.status==='pending')for(const s of b.sels)if(!String(s.matchId).startsWith('L:'))days.add(s.matchId.split('_')[0]);
  for(const d of state.defis||[])if(d.status==='pending')days.add(d.matchId.split('_')[0]);
  let changed=false;const v=Math.floor(Date.now()/60000);
  const DL=[...days].slice(0,10);let AUTO={},PROG={};
  await Promise.all([rpc('fix_res_liste',{p_days:DL}).then(r=>{AUTO=r||{}}).catch(()=>{}),rpc('fix_auto_liste',{p_days:DL}).then(r=>{PROG=r||{}}).catch(()=>{})]);
  await Promise.all([...days].map(async d=>{
    try{let arr=null;try{const r=await fetch('fixtures/'+d+'.json?v='+v,{cache:'no-store'});if(r.ok)arr=await r.json()}catch(e){}
      if(!Array.isArray(arr)||!arr.length)arr=Array.isArray(PROG[d])?PROG[d]:null; // pas de fichier : programme automatique (ESPN)
      if(Array.isArray(arr)){for(const x of arr){const a=AUTO[d+'_'+x.id];if(!Array.isArray(x.s)&&!x.x&&a){if(Array.isArray(a))x.s=a;else if(a.x)x.x=a.x}}build(d,arr);changed=true}}catch(e){}
  }));
  lastSync=Date.now();
  tick(changed);
  splashReady();
}

const streakBonus=n=>Math.min(Math.max(n,1),7)*100;
const STREAK_MS={3:{c:2000},7:{c:10000,d:1000},14:{c:25000,d:3000},30:{c:100000,d:10000},60:{c:250000,d:25000},100:{c:500000,d:50000}};
function streakDots(n){let h='<div class="sdots">';const f=n>7?7:n;for(let i=1;i<=7;i++)h+='<div class="'+(i<=f?'on':'')+'">J'+i+'<br>+'+i*100+'</div>';return h+'</div>'}
/* Diamants déjà dépensés en boutique (comptés dans le classement) : estimés une fois pour les anciens comptes */
const OLDCOST={nx_gold:1500,nx_neon:2500,nx_fire:3000,nx_rainbow:4000,fr_fire:1200,fr_ice:1200,fr_gold:3000,fr_crown:6000,t1:1000,t2:3000,t3:10000,t4:2000,t5:5000,th_gold:2500,th_purple:2500,th_red:2500};
function initSpent(){if(typeof state.spent!=='number'){state.spent=(state.owned||[]).reduce((a,id)=>a+(OLDCOST[id]||0),0);return true}return false}
function daily(){
  let ch=initSpent();
  if(!state.week||state.week.id!==weekId()){state.week={id:weekId(),earned:0};ch=true}
  if(!state.streak)state.streak={n:0,last:null};
  if(!state.defis)state.defis=[];
  if(!state.d20&&(!session||synced)){state.d20=1;if(state.updated&&state.day===today())state.coins+=DAILY-1000;ch=true}
  if(state.day!==today()){
    // les pièces se gardent : +20 000 par nouveau jour (7 jours rattrapés au maximum)
    let nd=1;try{nd=Math.round((new Date(today()+'T12:00:00')-new Date(state.day+'T12:00:00'))/864e5)}catch(e){}
    nd=nd||1;
    if(nd>=5&&session&&!synced){/* on attend la sauvegarde du serveur avant de décider */}
    else if(nd>=5){
      // absent 5 jours ou plus : le solde de pièces repart de zéro, puis +20 000 du jour
      const lost=Number(state.coins)||0;state.day=today();state.coins=DAILY;
      if(state.bets.length>300)state.bets=state.bets.slice(-300);
      setTimeout(()=>popup('<div class="pop-ic big">⏳</div><h3>Tu étais absent '+nd+' jours</h3><p>Après 5 jours sans venir, les pièces repartent de zéro'+(lost>0?' (tu avais '+nf(lost)+' pièces)':'')+'.</p><p>Voici tes <b>'+nf(DAILY)+' pièces</b> du jour. Reviens chaque jour pour ne plus rien perdre ! 🔥</p><div class="pop-btns"><button class="pbtn" data-popclose="1">C\'est parti</button></div>'),900);
      ch=true;
    }else{
    nd=Math.max(1,Math.min(7,nd));const c0=Number(state.coins)||0,full=DAILY*nd,add=Math.max(0,Math.min(full,DAILY_CAP-c0));
    state.day=today();state.coins=c0+add;
    if(state.bets.length>300)state.bets=state.bets.slice(-300);
    if(add>0)toast('☀️ +'+nf(add)+' pièces'+(nd>1?' ('+nd+' jours)':'')+(add<full?' (plafond de '+nf(DAILY_CAP)+' atteint)':'')+' ! Tu as maintenant '+nf(state.coins)+' pièces');
    else toast('☀️ Tu as déjà '+nf(c0)+' pièces : les pièces du jour reprennent quand tu repasses sous '+nf(DAILY_CAP)+'.');
    ch=true;
    }
  }
  if((!session||synced)&&vipDaily())ch=true;
  if(session&&synced&&state.streak.last!==today()){
    const s=state.streak;s.n=s.last===addDays(today(),-1)?s.n+1:1;s.last=today();
    const bonus=streakBonus(s.n);state.coins+=bonus;ch=true;const ms=STREAK_MS[s.n];if(ms)giveRw(ms);
    const nx=Object.keys(STREAK_MS).map(Number).find(k=>k>s.n);
    if(s.n===1&&!ms)setTimeout(()=>toast('🔥 Série lancée : reviens demain pour +'+nf(streakBonus(2))+' pièces'),2500);else
    setTimeout(()=>celebrate('🔥','Série de '+s.n+' jour'+(s.n>1?'s':''),nf(DAILY)+' pièces du jour + <b>'+nf(bonus)+' pièces de bonus</b> !'+(ms?'<br>🏆 <b>Palier '+s.n+' jours : '+rwTxt(ms)+' en plus !</b>':'')+'<br>Revenez demain pour <b>+'+nf(streakBonus(s.n+1))+'</b>.'+(nx?'<br><small>Prochain palier : '+nx+' jours ('+rwTxt(STREAK_MS[nx])+')</small>':''),streakDots(s.n)),600);
  }
  return ch;
}
// un pari « vainqueur du set » est réglé dès que ce set est terminé (le set suivant a commencé)
// anti-triche : le flux du direct a du retard sur la télé. Un pari placé moins de 2 min avant qu'on voie un but est annulé (mise rendue)
const LATE_MS=120e3;
function lateEv(m,s){if(!s.lt||!m||!m.lv||LKIND[m.sp]!=='g')return false;const L=Array.isArray(m.lv.chgs)&&m.lv.chgs.length?m.lv.chgs:[m.lv.chg];
  return L.some(t=>{const v=typeof t==='number'?t:Date.parse(t);return v>s.lt&&v<=s.lt+LATE_MS})}
function selDone(m,s){if(!m)return null;const st=status(m);if(st==='fini'||st==='annule')return 'end';
  if(m.L&&s.mk==='set'&&m.lv&&m.lv.st==='in'){const n=+String(s.opt).split('_')[0],ls=m.lv.ls||[];if(n&&ls.length>n)return 'early'}return null}
function settle(){
  let ch=false;
  for(const b of state.bets){
    if(b.status!=='pending')continue;
    const ms=b.sels.map(s=>findMatch(s.matchId));
    const dn=b.sels.map((s,i)=>selDone(ms[i],s));
    if(b.sels.some((s,i)=>lateEv(ms[i],s))){ // but marqué juste après le pari : pari annulé tout de suite, mise rendue
      b.sels.forEach((s,i)=>{if(lateEv(ms[i],s)){s.void=true;s.late=1}});b.status='void';b.payout=b.stake;if(b.pay==='c')state.coins+=b.stake;else state.diamonds+=b.stake;
      toast('↩️ Pari annulé : un but a été marqué au moment du pari. Mise rendue ('+nf(b.stake)+' '+bcur(b)+')');ch=true;continue}
    if(dn.some(x=>!x))continue;
    let won=true,odds=1,allVoid=true;
    b.sels.forEach((s,i)=>{const m=ms[i];
      if(dn[i]==='early'){allVoid=false;const o=getOpt(m,s.mk,s.opt);if(!(o&&o.fn(0,0,{ls:m.lv.ls})))won=false;else odds*=s.odds;return}
      if(status(m)==='annule'){s.void=true;return}
      if(lateEv(m,s)){s.void=true;s.late=1;return}
      allVoid=false;const o=getOpt(m,s.mk,s.opt);
      if(!(o&&o.fn(m.s[0],m.s[1],m.s[2])))won=false;else odds*=s.odds});
    if(b.boost)odds*=b.boost===true?1.1:Math.min(1.25,+b.boost||1);
    const PC=b.pay==='c';
    if(allVoid){b.status='void';b.payout=b.stake;if(PC)state.coins+=b.stake;else state.diamonds+=b.stake;toast(b.sels.some(s=>s.late)?'↩️ Pari annulé : un but a été marqué au moment du pari. Mise rendue ('+nf(b.stake)+' '+bcur(b)+')':'↩️ Match annulé : mise rendue ('+nf(b.stake)+' '+bcur(b)+')')}
    else if(won&&PC){
      b.odds=Math.round(odds*100)/100;b.status='won';b.payout=Math.round(b.stake*b.odds);state.coins+=b.payout;
      state.stats.won++;state.stats.best=Math.max(state.stats.best,b.odds);
      toast('🎉 Pari gagné ! +'+nf(b.payout)+' 🪙');setTimeout(()=>winFx(),300);
      if(session){if(!winOffer)setTimeout(offerShare,2500);winOffer=b.id}
    }
    else if(won){
      b.odds=Math.round(odds*100)/100;b.status='won';b.payout=Math.round(b.stake*b.odds*(b.evx>1&&b.evx<=2?b.evx:1));state.diamonds+=b.payout;
      if(!state.month||state.month.id!==monthId())state.month={id:monthId(),earned:0};state.month.earned+=b.payout;
      state.stats.won++;state.stats.earned+=b.payout;state.stats.best=Math.max(state.stats.best,b.odds);
      if(state.week)state.week.earned+=b.payout;
      toast('🎉 Pari gagné ! +'+nf(b.payout)+' 💎');setTimeout(()=>winFx(),300);
      if(session){if(!winOffer)setTimeout(offerShare,2500);winOffer=b.id}
    }else{
      b.status='lost';b.payout=0;state.stats.lost++;
      if(b.shield){const rf=Math.min(b.stake,100000);b.refund=rf;if(PC)state.coins+=rf;else state.diamonds+=rf;toast('🛡️ Pari perdu, mais assuré : +'+nf(rf)+' '+bcur(b))}
    }
    b.settledAt=Date.now();ch=true;
  }
  for(const d of state.defis||[]){
    if(d.status!=='pending')continue;
    const m=findMatch(d.matchId);if(!m)continue;const st=status(m);
    if(st==='annule'){d.status='void';ch=true}
    else if(st==='fini'){const o=getOpt(m,d.mk,d.opt);
      if(o&&o.fn(m.s[0],m.s[1],m.s[2])){d.status='won';state.diamonds+=DEFI_GAIN;if(state.week)state.week.earned+=DEFI_GAIN;if(state.month&&state.month.id===monthId())state.month.earned+=DEFI_GAIN;toast('🎯 Défi du jour réussi ! +'+DEFI_GAIN+' 💎')}
      else d.status='lost';ch=true}
  }
  return ch;
}

/* ---------- Coupon ---------- */
const bcur=b=>b&&b.pay==='c'?'🪙':'💎';
function payCur(){return ui.pay==='c'?'🪙':'💎'}
const selKey=s=>s.matchId+'|'+s.mk+'|'+s.opt;
function inSlip(id,mk,opt){return ui.slip.some(s=>s.matchId===id&&s.mk===mk&&s.opt===opt)}
function toggleSel(id,mk,opt){
  const i=ui.slip.findIndex(s=>s.matchId===id&&s.mk===mk&&s.opt===opt);
  if(i>=0)ui.slip.splice(i,1);
  else{
    if(ui.slip.length>=12){toast('12 sélections maximum');return}
    const s={matchId:id,mk,opt};ui.slip.push(s);
    if(!(selKey(s) in ui.stakes))ui.stakes[selKey(s)]=100;
  }
  renderSlip();renderView();
}
function stakedToday(){const t=today();let n=0;for(const b of state.bets||[])if(b&&b.status!=='void'&&b.placedAt&&dkey(new Date(b.placedAt))===t)n+=+b.stake||0;return n}
function slipCalc(){
  ui.slip=ui.slip.filter(s=>{const m=findMatch(s.matchId);return !m||!!getOpt(m,s.mk,s.opt)});
  const sels=ui.slip.map(s=>{const m=findMatch(s.matchId);return{...s,m,odds:m?(s.bo||oddsOf(m,s.mk,s.opt)):1,open:m&&(m.L?liveOpen(m):status(m)==='avenir')}}).filter(s=>s.m&&s.odds);
  const single=(ui.mode==='simple'&&sels.length===1)||(ui.mode==='combi'&&sels.length>=2);
  const b25On=ui.boost25&&single&&(state.inv.boost25||0)>0, boostOn=!b25On&&ui.boost&&single&&state.inv.boost>0, shieldOn=ui.shield&&single&&state.inv.shield>0, bm=b25On?1.1:boostOn?1.1:1;
  let total=0,gain=0,err='',combiOdds=1;const groups=[];
  if(ui.mode==='simple'){
    for(const s of sels){const st=Math.max(0,Math.floor(+ui.stakes[selKey(s)]||0));total+=st;gain+=st*s.odds*bm}
  }else{
    for(const s of sels){let g=groups.find(x=>x.id===s.matchId);if(!g){g={id:s.matchId,m:s.m,list:[]};groups.push(g)}g.list.push(s)}
    for(const g of groups){if(g.list.length>1){g.mm=true;g.odds=mmOdds(g.m,g.list.map(s=>[s.mk,s.opt]))}else g.odds=g.list[0].odds;combiOdds*=g.odds||1}
    combiOdds=Math.round(combiOdds*bm*100)/100;
    total=Math.max(0,Math.floor(+ui.combi||0));gain=total*combiOdds;
    if(sels.length<2)err='Un combiné demande au moins 2 sélections.';
    else if(groups.some(g=>g.mm&&g.m.L))err='Le combiné même match n\'est pas possible sur un match en direct.';
    else if(groups.some(g=>g.mm&&g.list.some(s=>s.bo)))err='La cote boostée ne peut pas entrer dans un combiné même match.';
    else if(groups.some(g=>g.mm&&!g.odds))err='Ces paris sur le même match ne peuvent pas gagner ensemble.';
  }
  if(!err&&sels.some(s=>s.m.L&&s.m.lv.st!=='post'&&(!s.open||s.odds==null)))err='⏸ Paris en direct suspendus quelques instants, réessaie dans quelques secondes.';
  if(!err&&sels.some(s=>!s.open||s.odds==null))err='Un des matchs a commencé ou ce pari n\'est plus disponible : retirez-le du coupon.';
  if(!err&&total>state.coins)err='Pas assez de pièces (il vous reste '+nf(state.coins)+').';
  if(!err&&(ui.mode==='simple'?sels.some(s=>Math.floor(+ui.stakes[selKey(s)]||0)>BET_MAX):total>BET_MAX))err='Mise maximum : '+nf(BET_MAX)+' pièces par pari.';
  if(!err&&total>0){const left=BET_DAY-stakedToday();if(total>left)err=left>0?'Limite du jour : '+nf(BET_DAY)+' pièces misées sur les matchs. Il te reste '+nf(left)+' pièces à miser aujourd\'hui.':'Tu as atteint la limite du jour ('+nf(BET_DAY)+' pièces misées sur les matchs). Reviens demain !'}
  if(!err&&sels.some(s=>s.bo)&&(ui.mode==='simple'?sels.some(s=>s.bo&&Math.floor(+ui.stakes[selKey(s)]||0)>10000):total>10000))err='Cote boostée : mise maximum 10 000 pièces.';
  if(!err&&sels.some(s=>s.bo)&&state.boostDay===today())err='Tu as déjà joué la cote boostée aujourd\'hui.';
  if(!err&&sels.length&&(ui.mode==='simple'?sels.some(s=>!(Math.floor(+ui.stakes[selKey(s)]||0)>0)):!(total>0)))err='Indiquez une mise pour chaque pari.';
  return{sels,single,boostOn,b25On,bm,shieldOn,total,gain,err,combiOdds,groups};
}
// paris en direct : validation après quelques secondes, on revérifie le score (comme les vrais bookmakers)
let lvWait=false;
function placeBets(){
  const c=slipCalc();if(c.err||!c.sels.length||lvWait)return;
  const lv=c.sels.filter(s=>s.m.L&&s.m.lv&&s.m.lv.st==='in');if(!lv.length)return placeBetsNow();
  const sc0=lv.map(s=>JSON.stringify(s.m.lv.s)+'|'+s.m.lv.chg),ids=lv.map(s=>s.m.id);lvWait=true;let n=6;
  popup('<div class="pop-ic big">⏳</div><h3>Validation du pari en direct…</h3><p>On vérifie qu\'il ne s\'est rien passé dans le match.</p><div class="lvw-n" id="lvwN">'+n+'</div>');
  const tk=setInterval(()=>{n--;const e=document.getElementById('lvwN');if(e)e.textContent=Math.max(0,n)},1000);
  setTimeout(async()=>{liveLast=0;await liveLoad();clearInterval(tk);lvWait=false;
    const c2=slipCalc(),bad=c2.err||ids.some((id,i)=>{const m=LV[id];return !m||!m.lv||JSON.stringify(m.lv.s)+'|'+m.lv.chg!==sc0[i]||!liveOpen(m)});
    try{popQ.length=0}catch(e){}closePop();
    if(bad){toast('⚠️ Il s\'est passé quelque chose dans le match : pari refusé, aucune pièce retirée.');renderAll();return}
    placeBetsNow()},6000)}
function placeBetsNow(){
  const c=slipCalc();if(c.err||!c.sels.length)return;
  const snap=s=>({matchId:s.matchId,mk:s.mk,opt:s.opt,odds:s.odds,sp:s.m.sp,bo:s.bo?1:undefined,match:s.m.home+' – '+s.m.away,market:mkTitle(marketOf(s.m,s.mk),s.m),pick:getOpt(s.m,s.mk,s.opt).label,comp:s.m.flag+' '+s.m.comp,ko:s.m.ko,live:s.m.L?(s.m.lv.s||[0,0]).join('-')+' · '+liveClock(s.m.lv):undefined,lt:s.m.L&&s.m.lv.st==='in'?lnow():undefined});
  const ex=evVal('dia'),PC=ui.pay==='c',base={placedAt:Date.now(),status:'pending',boost:c.b25On?1.1:c.boostOn,shield:c.shieldOn,evx:ex>1&&!PC?ex:undefined,pay:PC?'c':undefined};
  if(c.sels.some(s=>s.bo))state.boostDay=today();
  if(ui.mode==='simple'){
    for(const s of c.sels){const st=Math.floor(+ui.stakes[selKey(s)]);state.bets.push({...base,id:uid(),type:'Simple',sels:[snap(s)],stake:st,odds:Math.round(s.odds*c.bm*100)/100})}
  }else{
    const snapMM=g=>({matchId:g.id,mk:'mm',opt:JSON.stringify(g.list.map(s=>[s.mk,s.opt])),odds:g.odds,sp:g.m.sp,match:g.m.home+' – '+g.m.away,market:'🧩 Combiné même match',pick:g.list.map(s=>mmLbl(s.m,s.mk,getOpt(s.m,s.mk,s.opt))).join(' + '),comp:g.m.flag+' '+g.m.comp,ko:g.m.ko});
    const legs=c.groups.map(g=>g.mm?snapMM(g):snap(g.list[0]));
    state.bets.push({...base,id:uid(),type:legs.length===1?'Combiné même match':'Combiné ('+legs.length+')',sels:legs,stake:Math.floor(+ui.combi),odds:c.combiOdds});
  }
  state.coins-=c.total;
  if(c.boostOn)state.inv.boost--;
  if(c.b25On)state.inv.boost25--;
  if(c.shieldOn)state.inv.shield--;
  ui.slip=[];ui.boost=false;ui.boost25=false;ui.shield=false;
  save();
  $('#aside').classList.remove('open');
  renderAll();
  const last=state.bets[state.bets.length-1];
  popup('<div class="pop-ic big">✅</div><h3>Pari validé !</h3><p><b>'+nf(c.total)+' pièces</b> misées · gain possible <b style="color:#1f7bff">'+nf(c.gain)+' '+payCur()+'</b></p><div class="pop-btns"><button class="pbtn" data-sharebet="'+last.id+'">📤 Partager mon coupon</button><button class="pbtn ghost2" data-popclose="1">Continuer</button></div>'+(notifSupport()&&!notifOn()?'<button class="later" data-notifs="1">🔔 Me prévenir quand le résultat tombe</button>':''));
  // juste après un pari : le meilleur moment pour proposer les notifications (au plus une fois tous les 3 jours, 5 fois maximum)
  try{if(session&&notifSupport()&&Notification.permission==='default'){const k='pc_nbet_'+session.pseudo.toLowerCase(),v=JSON.parse(lsGet(k)||'{"t":0,"n":0}');
    if(v.n<5&&Date.now()-v.t>3*864e5){lsSet(k,JSON.stringify({t:Date.now(),n:v.n+1}));
      popup('<div class="pop-ic big">🔔</div><h3>Sois prévenu du résultat</h3><p>Active les notifications : on te prévient <b>dès que ton pari est gagné</b> et 15 min avant le début de tes matchs, même appli fermée.</p><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Plus tard</button><button class="pbtn" id="notifAskBtn">🔔 Activer</button></div>')}}}catch(e){}
}

/* ---------- Joueurs : décorations ---------- */
const NAMEFX=['nx-holo','nx-goldx','nx-cash','nx-myst','nx-gold','nx-neon','nx-fire','nx-rainbow','nx-admin','nx-galaxy','nx-ice','nx-lava'],FRAMES=['fr-dragon','fr-void','fr-vault','fr-myst','fr-fire','fr-ice','fr-gold','fr-crown','fr-admin','fr-rgb','fr-pulse','fr-comet','fr-flame','fr-galaxy','fr-diamond','fr-love','fr-amb','fr-loyal'];
/* Pass VIP et boîte mystère */
const VIP_BONUS=10000;
function vipOn(){return !!(state.vip&&state.vip.until&&state.vip.until>=today())}
function frDay(d){const x=new Date(d+'T12:00:00');return x.getDate()+' '+MOIS[x.getMonth()]}
function buyVip(){const st=vipOn()?addDays(state.vip.until,1):today();state.vip={until:addDays(st,6),last:(state.vip&&state.vip.last)||null};
  if(state.vip.last!==today()){state.vip.last=today();state.coins+=VIP_BONUS}
  celebrate('👑','Pass VIP activé !','Tu reçois <b>+'+nf(VIP_BONUS)+' pièces</b> chaque jour jusqu\'au <b>'+frDay(state.vip.until)+'</b>, en plus de tes '+nf(DAILY)+' pièces. Celles d\'aujourd\'hui sont déjà ajoutées !')}
function vipDaily(){if(!vipOn()||state.vip.last===today())return false;state.vip.last=today();state.coins+=VIP_BONUS;setTimeout(()=>toast('👑 VIP : +'+nf(VIP_BONUS)+' pièces aujourd\'hui'),1500);return true}
function openMystery(){
  const owned=id=>state.owned.includes(id);
  // objets possibles : seulement les objets « classiques » de la boutique (jamais l'Ultra Premium, la Collection Pièces ni l'édition limitée)
  const cos=SHOP.filter(x=>EQUIP[x.kind]&&x.cost>0&&!x.hidden&&!x.limited&&!x.prem&&!owned(x.id)),my=SHOP.filter(x=>x.myst&&!owned(x.id));
  // sur 1000 : pièces 520 · diamants 465 · objet de la boutique 10 (1 %) · objet exclusif 5 (0,5 %)
  const T=[[520,'c'],[465,'d'],[10,'o'],[5,'m']];let r=bjRand(1000),k='c';for(const[w,t]of T){if(r<w){k=t;break}r-=w}
  if(k==='o'&&!cos.length)k='d';if(k==='m'&&!my.length)k='d';
  let ic,t,sub;
  if(k==='c'){const v=[20000,50000,150000][bjRand(10)<6?0:bjRand(10)<8?1:2];state.coins+=v;ic='🪙';t='+'+nf(v)+' pièces';sub='Ajoutées à tes pièces'}
  else if(k==='d'){const v=[5000,12000,40000][bjRand(10)<6?0:bjRand(10)<8?1:2];state.diamonds+=v;ic='💎';t='+'+nf(v)+' diamants';sub='Ajoutés à tes diamants'}
  else{const L=k==='o'?cos:my,x=L[bjRand(L.length)];state.owned.push(x.id);state[EQUIP[x.kind]]=eqVal(x);ic=x.ic;t=x.name;sub=k==='m'?'🔮 Objet exclusif (0,5 % de chances), introuvable dans la boutique !':'Incroyable, 1 % de chances ! Valeur '+nf(x.cost)+' 💎 · déjà activé'}
  save();
  popup('<div class="myst"><div class="myst-box" id="mystBox">🎁</div><div class="myst-res" id="mystRes"><div class="pop-ic big">'+ic+'</div><h3>'+t+'</h3><p>'+sub+'</p></div></div><div class="pop-btns"><button class="pbtn" data-popclose="1">Super !</button></div>');
  bjSnd('chip');setTimeout(()=>{const B=$('#mystBox'),R=$('#mystRes');if(B)B.classList.add('open');if(R)R.classList.add('on');bjSnd(k==='m'?'bj':'win');winFx(k==='m'?'fx-gold':'fx-confetti')},1100)}
/* Objets limités : 3 objets différents chaque semaine */
function limNow(){const w=weekId();let h=0;for(const ch of w)h=(h*31+ch.charCodeAt(0))>>>0;const pool=SHOP.filter(i=>i.limited).map(i=>i.id);
  for(let i=pool.length-1;i>0;i--){h=(h*1103515245+12345)>>>0;const j=h%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]]}return pool.slice(0,3)}
function limLeft(){const d=new Date(),n=new Date(d.getFullYear(),d.getMonth(),d.getDate()+((8-(d.getDay()||7))%7||7));const ms=n-d,j=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);return j?j+' j '+h+' h':h?h+' h '+m+' min':m+' min'}
/* Effets de victoire */
function winFx(force){const k=force||state.winFx;if(!k)return;
  const E={'fx-money':['💸','💵','💶'],'fx-fire':['🔥','🔥','💥'],'fx-diamond':['💎','💎','✨'],'fx-trophy':['🏆','🥇','⭐'],'fx-gold':['👑','🥇','🪙','✨'],'fx-fireworks':['🎆','🎇','✨','💥'],'fx-jackpot':['🎰','🪙','💰','7️⃣']}[k];
  const L=document.createElement('div');L.className='winfx';let h='';
  for(let i=0;i<(k==='fx-confetti'?70:34);i++){const x=Math.random()*100,d=Math.random()*.9,t=1.8+Math.random()*1.4,r=Math.round(Math.random()*720-360);
    h+=k==='fx-confetti'?'<i class="cf" style="left:'+x+'%;background:'+['#ffd23f','#ff2d55','#34E3A4','#4fc3ff','#b06cff','#ff9f1a'][i%6]+';animation-delay:'+d+'s;animation-duration:'+t+'s;--r:'+r+'deg"></i>'
     :'<i style="left:'+x+'%;font-size:'+(22+Math.random()*22)+'px;animation-delay:'+d+'s;animation-duration:'+t+'s;--r:'+r+'deg">'+E[i%E.length]+'</i>'}
  if(k==='fx-fire'||k==='fx-gold'||k==='fx-fireworks'||k==='fx-jackpot')h+='<b class="'+k+'-glow"></b>';
  L.innerHTML=h;document.body.appendChild(L);setTimeout(()=>L.remove(),4200)}
function myDeco(){return{t:state.title||undefined,c:state.nameFx||undefined,f:state.frame||undefined,l:state.lv||undefined,v:vipOn()?1:undefined}}
function pav(p,d){d=d||{};return FRAMES.includes(d.f)?'<span class="frm '+d.f+'">'+avatar(p)+'</span>':avatar(p)}
function pname(p,d,extra){d=d||{};return '<span class="pn'+(NAMEFX.includes(d.c)?' '+d.c:'')+'">'+esc(p)+'</span>'+(d.v?'<span class="vipc" title="VIP">👑</span>':'')+(extra||'')+(d.t?' <span class="ptitle'+(d.t==='Administrateur'?' adm':'')+'">'+(d.t==='Administrateur'?'🛡️ ':'')+esc(d.t)+'</span>':'')}
function compRank(m){const i=TOP.findIndex(t=>m.comp===t||m.comp.startsWith(t+' '));return i<0?99:i}

/* ---------- Fenêtres (popups) ---------- */
const popQ=[];
function popup(html){
  const M=$('#popModal');
  if(M.classList.contains('open')){popQ.push(html);return}
  $('#popBox').innerHTML='<button class="pop-x" data-popclose="1" aria-label="Fermer">×</button>'+html;M.classList.add('open');
}
function closePop(){$('#popModal').classList.remove('open');if(popQ.length)setTimeout(()=>popup(popQ.shift()),180)}
function celebrate(ic,title,text,extra){popup('<div class="pop-ic big">'+ic+'</div><h3>'+title+'</h3><p>'+text+'</p>'+(extra||'')+'<div class="pop-btns"><button class="pbtn" data-popclose="1">Super !</button></div>')}
const SITE=()=>location.origin+location.pathname;
function copyText(t){
  const ok=()=>toast('📋 Lien copié !');
  if(navigator.clipboard&&window.isSecureContext)navigator.clipboard.writeText(t).then(ok,()=>fallback());else fallback();
  function fallback(){const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){toast('Copiez le lien à la main')}a.remove()}
}
async function shareLink(text,url){
  if(navigator.share){try{await navigator.share({title:'PronoClub',text,url});track('share');return}catch(e){if(e&&e.name==='AbortError')return}}
  copyText(url);track('share');
}
function sharePopup(ic,title,desc,text,url){
  popup('<div class="pop-ic big">'+ic+'</div><h3>'+title+'</h3><p>'+desc+'</p><div class="linkbox">'+esc(url)+'</div><div class="pop-btns">'+
    '<a class="pbtn wa" href="https://wa.me/?text='+encodeURIComponent(text+' '+url)+'" target="_blank" rel="noopener">WhatsApp</a>'+
    '<button class="pbtn" data-sharetxt="'+esc(text)+'" data-shareurl="'+esc(url)+'">📤 Partager</button>'+
    '<button class="pbtn ghost2" data-copy="'+esc(url)+'">📋 Copier</button></div>');
}
const INV_GOAL=3,INV_GOAL2=10,INV_GOAL3=25;
function inviteUrl(){return SITE()+'?p='+encodeURIComponent(session?session.pseudo:'')}
function openInvite(){ui.tab='invite';closePop();renderHeader();renderView();toTop();if(session)claimBonus().then(()=>{if(ui.tab==='invite')renderView()})}
function shareInvite(){
  if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour obtenir votre lien d\'invitation.');return}
  sharePopup('🎁','Invite tes potes','Ton ami reçoit <b>'+nf(PARRAIN_BONUS)+' pièces</b> en s\'inscrivant avec ton lien. Toi, tu gagnes <b>'+nf(PARRAIN_C)+' pièces + '+nf(PARRAIN_D)+' 💎</b> dès qu\'il a placé ses 3 premiers paris.',
    'Viens parier gratuitement avec moi sur PronoClub ⚽🏀🎾 20 000 pièces par jour, et '+nf(PARRAIN_BONUS)+' pièces offertes avec mon lien !',inviteUrl())}
function checkParrain(){
  if(!session)return;const n=ui.filleuls||0;let ch=false;
  if(n>=INV_GOAL&&!state.owned.includes('fr_amb')){state.owned.push('fr_amb');state.frame='fr-amb';ch=true;
    setTimeout(()=>{celebrate('🤝','Cadre Ambassadeur débloqué !','Tu as invité <b>'+INV_GOAL+' amis</b> : ton cadre exclusif est activé. Personne ne peut l\'acheter, il faut le mériter !','<div style="display:flex;justify-content:center;margin:6px 0 12px">'+pav(session.pseudo,{f:'fr-amb'})+'</div>');winFx('fx-gold')},600)}
  if(n>=INV_GOAL2&&!state.owned.includes('t_amb')){state.owned.push('t_amb');state.title='Ambassadeur';ch=true;
    setTimeout(()=>celebrate('👑','Titre « Ambassadeur » débloqué !','<b>'+INV_GOAL2+' amis</b> invités : le titre « Ambassadeur » s\'affiche maintenant à côté de ton pseudo.'),1200)}
  if(n>=INV_GOAL3&&!state.owned.includes('t_amb3')){state.owned.push('t_amb3');state.title='Légende du club';ch=true;
    setTimeout(()=>{celebrate('🏆','Titre « Légende du club » débloqué !','<b>'+INV_GOAL3+' amis actifs</b> grâce à toi : tu es une légende. Ce titre est le plus rare de PronoClub.');winFx('fx-gold')},1800)}
  if(ch){save();renderAll()}}
/* ---------- Fil d'activité des amis ---------- */
async function loadFil(){
  if(!session){ui.fil=[];return}
  try{ui.fil=await rpc('activites_fil',{p_token:session.token})||[]}catch(e){ui.fil=isMissingFn(e)?'off':'err'}
  ui.filAt=Date.now();if(ui.tab==='chat'&&ui.social==='fil')renderView()}
function agoTxt(t){const m=Math.max(0,Math.round((Date.now()-t)/6e4));return m<1?'à l\'instant':m<60?'il y a '+m+' min':m<1440?'il y a '+Math.floor(m/60)+' h':'il y a '+Math.floor(m/1440)+' j'}
function filItem(a){
  const d=a.data||{},who='<b class="fl-who" data-prof="'+esc(a.pseudo)+'" role="button">'+(a.moi?'Vous':esc(a.pseudo))+'</b>';let ic='📣',txt='',act='';
  if(a.type==='pari'){const combi=(d.n||1)>1;ic=Number(d.cote)>=5?'🔥':'✅';
    txt=who+' '+(a.moi?'avez':'a')+' gagné '+(combi?'un <b>combiné de '+d.n+' matchs</b>':'son pari <b>« '+esc(d.choix||'')+' »</b>')+' à <b class="fl-odds">'+fo(Number(d.cote)||1)+'</b>'+(d.gain?' <span class="fl-gain">+'+nf(d.gain)+' 💎</span>':'')+(!combi&&d.match?'<small>'+esc(d.match)+'</small>':'')}
  else if(a.type==='poker'){ic='♠️';txt=who+' '+(a.moi?'avez':'a')+' battu <b class="fl-who" data-prof="'+esc(d.adv||'')+'" role="button">'+esc(d.adv||'?')+'</b> au poker <span class="fl-gain">+'+nf(d.gain||0)+' 🪙</span>';
    if(!a.moi)act='<button class="fl-act" data-pkinv="'+esc(a.pseudo)+'">♠️ Le défier</button>'}
  else if(a.type==='objet'){ic='🛍️';txt=who+' '+(a.moi?'avez':'a')+' débloqué <b>'+esc(d.nom||'un objet rare')+'</b>';if(!a.moi)act='<button class="fl-act" data-tab="boutique">🛍️ Boutique</button>'}
  else if(a.type==='jackpot'){ic='👑';txt=who+' '+(a.moi?'avez':'a')+' touché le <b>JACKPOT</b> du coffre du jour <span class="fl-gain">+5 000 🪙</span>';if(!a.moi&&chestReady())act='<button class="fl-act" data-chest="1">🧰 Mon coffre</button>'}
  else if(a.type==='duel'){ic='⚔️';txt=who+' '+(a.moi?'avez':'a')+' gagné un duel contre <b class="fl-who" data-prof="'+esc(d.adv||'')+'" role="button">'+esc(d.adv||'?')+'</b> <span class="fl-gain">+'+nf(d.gain||0)+' 🪙</span>'+(d.match?'<small>'+esc(d.match)+'</small>':'')}
  else if(a.type==='saison'){ic='🗓️';txt=who+' '+(a.moi?'avez':'a')+' fini <b>'+(d.rang===1?'1er':d.rang+'e')+' de la '+saisonNom(d.mois)+'</b> <span class="fl-gain">+'+nf(d.gain||0)+' 🪙</span>'}
  else if(a.type==='podium'){ic=['🥇','🥈','🥉'][(d.rang||1)-1]||'🏆';txt=who+' '+(a.moi?'avez':'a')+' fini <b>'+(d.rang===1?'1er':d.rang+'e')+' du classement de la semaine</b> <span class="fl-gain">+'+nf(d.gain||0)+' 🪙</span>'}
  else return '';
  const R=a.r||{},rx=a.r!==undefined?'<div class="fl-rx">'+['🔥','👏','😂'].map(e=>'<button class="'+(a.mr===e?'on':'')+'" data-react="'+a.id+'|'+e+'">'+e+(R[e]?' <b>'+R[e]+'</b>':'')+'</button>').join('')+'</div>':'';
  return '<div class="fl-it'+(a.moi?' me':'')+'"><span class="fl-av" data-prof="'+esc(a.pseudo)+'" role="button">'+pav(a.pseudo,a.deco)+'<i>'+ic+'</i></span><div class="fl-tx"><p>'+txt+'</p><span class="fl-t">'+agoTxt(a.ts)+'</span>'+rx+'</div>'+act+'</div>'}
async function reactTo(id,em,btn){if(!session)return;const a=(Array.isArray(ui.fil)?ui.fil:[]).find(x=>x.id===id);if(!a)return;
  const R=a.r=a.r||{};if(a.mr)R[a.mr]=Math.max(0,(R[a.mr]||1)-1);if(a.mr===em)a.mr=null;else{a.mr=em;R[em]=(R[em]||0)+1}bjSnd('chip');renderView();
  try{const r=await rpc('reagir',{p_token:session.token,p_act:id,p_emoji:em});if(r&&r.r)a.r=r.r;renderView()}catch(e){}}
function renderFil(){
  if(!session)return pageHero('ph-league','📣','Fil d\'activité','Les exploits de tes amis en direct.')+'<div class="empty">Connectez-vous pour voir l\'activité de vos amis.<br><button class="btn" data-auth="signup" style="margin-top:10px">Créer mon compte</button></div>';
  if(ui.fil==null||Date.now()-(ui.filAt||0)>60000){if(ui.fil==null)ui.fil=undefined;setTimeout(loadFil,0)}
  const F=ui.fil,hero='<div class="fl-head"><b>📣 Fil d\'activité</b><span>Ce que font tes amis : paris gagnés, poker, objets rares…</span></div>';
  if(F===undefined||F===null)return hero+skel('rows',4);
  if(F==='off')return hero+'<div class="empty">Le fil d\'activité arrive bientôt.</div>';
  if(F==='err')return hero+'<div class="empty">Impossible de charger le fil pour le moment.</div>';
  const items=F.map(filItem).join('');
  const noFriends=!F.some(a=>!a.moi);
  return hero+(items?'<div class="fl-list">'+items+'</div>':'<div class="empty">Rien pour l\'instant cette semaine.</div>')+
    (noFriends?'<div class="fl-cta"><b>Ajoute des amis pour voir leur activité ici</b><span>Touchez un joueur dans le classement puis « Ajouter en ami », ou invitez vos potes.</span><div class="pop-btns"><button class="pbtn" data-social="amis">🤝 Mes amis</button><button class="pbtn ghost2" data-invite="1">🎁 Inviter</button></div></div>':'')}
/* ====================================================================
   Progression : XP, niveaux, missions de la semaine, badges, calendrier,
   roue de la fortune, événements, pari boosté, tendances, duels, saisons
   ==================================================================== */
const monthId=()=>today().slice(0,7);
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const saisonNom=id=>'Saison de '+MOIS[(+String(id||monthId()).slice(5,7))-1];
function hstr(s){let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h}
function shuffleBy(arr,seed){const a=arr.slice();let h=seed>>>0;for(let i=a.length-1;i>0;i--){h=(h*1103515245+12345)>>>0;const j=h%(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function giveRw(r){if(!r)return;if(r.c)state.coins+=r.c;if(r.d)state.diamonds+=r.d;if(r.inv)state.inv[r.inv]=(state.inv[r.inv]||0)+1;
  if(r.own&&!state.owned.includes(r.own)){state.owned.push(r.own);const i=SHOP.find(x=>x.id===r.own);if(i&&EQUIP[i.kind])state[EQUIP[i.kind]]=eqVal(i)}}
function rwTxt(r){const p=[];if(r.c)p.push(nf(r.c)+' 🪙');if(r.d)p.push(nf(r.d)+' 💎');if(r.inv)p.push(r.inv==='boost'?'🚀 1 Boost':'🛡️ 1 Assurance');if(r.own){const i=SHOP.find(x=>x.id===r.own);if(i)p.push(i.ic+' '+i.name)}return p.join(' + ')}

/* ---- Événements spéciaux ---- */
let EVX=[];
async function loadEvents(){try{const r=await fetch('events.json?t='+Math.floor(Date.now()/6e5));if(r.ok){const a=await r.json();if(Array.isArray(a))EVX=a}}catch(e){}}
function events(){
  const d=new Date(),wd=d.getDay(),h=d.getHours(),L=[];
  if(wd===6||wd===0||(wd===5&&h>=18)){const e=new Date(d.getFullYear(),d.getMonth(),d.getDate()+(wd===5?2:wd===6?1:0),23,59,59);
    L.push({id:'we',ic:'⚡',nom:'Week-end double XP',desc:'XP ×2 et coffre du jour doublé',xp:2,chest:2,fin:+e})}
  if(wd===3&&h>=18)L.push({id:'wed',ic:'💎',nom:'Soirée diamants',desc:'+20 % de diamants sur les paris placés ce soir',dia:1.2,fin:+new Date(d.getFullYear(),d.getMonth(),d.getDate(),23,59,59)});
  for(const e of EVX){const a=Date.parse(e.debut),b=Date.parse(e.fin);if(a<=Date.now()&&Date.now()<b)L.push({...e,fin:b})}
  return L}
const evVal=k=>events().reduce((m,e)=>Math.max(m,Number(e[k])||1),1);
function leftTxt(ms){ms=Math.max(0,ms);const j=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);return j?j+' j '+h+' h':h?h+' h '+m+' min':m+' min'}

/* ---------- La Grille du jour (cagnotte) ---------- */
let GR=null,grBusy=false,grLast=0,grShown={};
const fmtKo=t=>new Date(t).toLocaleTimeString((window.PC_LOC||'fr-FR'),{hour:'2-digit',minute:'2-digit'});
async function grLoad(){if(grBusy)return;grBusy=true;
  try{GR=await rpc('grille_get',{p_token:session?session.token:null});grLast=Date.now();
    const a=GR&&GR.auj,h=GR&&GR.hier;
    if(session&&((a&&a.statut==='finie'&&a.moi&&a.moi.gain>0)||(h&&h.statut==='finie'&&h.moi&&h.moi.gain>0)))claimBonus();
    if(ui.grOpen&&a){ui.grOpen=0;openGrille()}}
  catch(e){if(isMissingFn(e))GR={off:1}}
  grBusy=false;if(ui.tab==='matchs'&&!document.querySelector('.gr-sheet'))renderView();else grSheetRefresh()}
setInterval(()=>{if(document.visibilityState==='visible'&&(ui.tab==='matchs'||document.querySelector('.gr-sheet'))&&Date.now()-grLast>60000)grLoad()},5000);
const grN=g=>(g&&g.matchs||[]).length;
function grRes(g,i){if(g.res&&g.res[i]!==undefined)return g.res[i];const x=g.matchs[i],m=findMatch(g.day+'_'+x.id);if(!m)return undefined;if(m.x)return null;if(m.s){const h=+m.s[0],a=+m.s[1];return h>a?'1':h<a?'2':'N'}return undefined}
function grScore(g){if(!g||!g.moi)return null;let ok=0,done=0;g.matchs.forEach((x,i)=>{const r=grRes(g,i);if(r===undefined)return;done++;if(r===null||g.moi.choix[i]===r)ok++});return{ok,done,n:grN(g)}}
function grCount(t){const s=Math.max(0,Math.floor((t-Date.now())/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+' h '+String(m).padStart(2,'0')+' min':m+' min '+String(s%60).padStart(2,'0')+' s'}
function grilleBanner(){
  if(!GR||GR.off)return '';const g=GR.auj,h=GR.hier;
  if(!g){if(!h||h.statut!=='finie')return '';const G=h.gagnants||{};
    return '<button class="gr-mini" data-grille="hier">🎰 <span><b>Grille d\'hier</b> · '+(G.w7?G.w7+' grille'+(G.w7>1?'s':'')+' parfaite'+(G.w7>1?'s':'')+' : '+nf(G.part7)+' 💎 chacun':'personne n\'a trouvé : la cagnotte grimpe !')+(h.moi?' · toi : '+h.moi.bons+'/'+G.n:'')+'</span><em>›</em></button>'}
  const n=grN(g),open=g.statut==='ouverte'&&Date.now()<g.limite,sc=grScore(g);
  let sub,btn,stat='';
  if(open){sub='Trouve les <b>'+n+' résultats</b> et remporte la cagnotte · gratuit';
    stat='<span class="gr-cd" data-grcd="'+g.limite+'">⏱️ Ferme dans '+grCount(g.limite)+'</span><span>👥 '+nf(g.joueurs)+' joueur'+(g.joueurs>1?'s':'')+'</span>';
    btn=g.moi?'<span class="gr-btn ok">✅ Ma grille est validée · Modifier</span>':'<span class="gr-btn">🎯 Remplir ma grille</span>'}
  else if(g.statut!=='finie'){sub=g.moi?(sc.done?'Ta grille : <b>'+sc.ok+' bon'+(sc.ok>1?'s':'')+' sur '+sc.done+' terminé'+(sc.done>1?'s':'')+'</b> ('+n+' matchs)':'Ta grille est validée · <b>les matchs n\'ont pas encore commencé ou sont en cours</b>'):'Grille fermée · '+nf(g.joueurs)+' joueurs en lice';
    stat='<span class="gr-dots">'+g.matchs.map((x,i)=>{const r=grRes(g,i);return '<i class="'+(r===undefined?'w':!g.moi?'d':r===null||g.moi.choix[i]===r?'y':'n')+'"></i>'}).join('')+'</span>';btn='<span class="gr-btn">👀 Suivre la grille</span>'}
  else{const G=g.gagnants||{};sub=G.w7?'<b>'+G.w7+' grille'+(G.w7>1?'s':'')+' parfaite'+(G.w7>1?'s':'')+'</b> : '+nf(G.part7)+' 💎 chacun !':'Personne n\'a trouvé : <b>la cagnotte grimpe demain</b> !';
    if(g.moi)stat='<span>Toi : <b>'+g.moi.bons+'/'+n+'</b>'+(g.moi.gain?' · +'+nf(g.moi.gain)+' 💎':'')+'</span>';btn='<span class="gr-btn">📋 Voir les résultats</span>'}
  return '<button class="gr-card" data-grille="auj"><div class="gr-shine"></div><div class="gr-top"><span class="gr-tag">🎰 LA GRILLE DU JOUR</span>'+(open?'<span class="gr-live">EN JEU</span>':'')+'</div>'+
    '<div class="gr-pot"><small>Cagnotte</small><b data-grpot="'+g.cagnotte+'">'+nf(g.cagnotte)+'</b><i>💎</i></div><p class="gr-sub">'+sub+'</p><div class="gr-stat">'+stat+'</div>'+btn+'</button>'}
function grPotAnim(){document.querySelectorAll('[data-grpot]').forEach(el=>{const v=+el.dataset.grpot,k='p'+v;if(grShown[k])return;grShown[k]=1;const t0=performance.now(),a=Math.round(v*.82);
  const f=n=>{const x=Math.min(1,(n-t0)/1600),e=1-Math.pow(1-x,3);el.textContent=nf(Math.round(a+(v-a)*e));if(x<1)requestAnimationFrame(f)};requestAnimationFrame(f)})}
setInterval(()=>{document.querySelectorAll('[data-grcd]').forEach(e=>{const t=+e.dataset.grcd;e.textContent=Date.now()<t?'⏱️ Ferme dans '+grCount(t):'⏱️ Grille fermée'})},1000);
function grSheet(which){
  const g=which==='hier'?GR.hier:GR.auj;if(!g)return '';
  const n=grN(g),open=which!=='hier'&&g.statut==='ouverte'&&Date.now()<g.limite,ch=open?(ui.gr&&ui.gr.length===n?ui.gr:(g.moi?g.moi.choix.split(''):Array(n).fill(''))):(g.moi?g.moi.choix.split(''):[]);
  if(open)ui.gr=ch;
  const tot=i=>g.stats&&g.stats[i]?g.stats[i][0]+g.stats[i][1]+g.stats[i][2]:0;
  const rows=g.matchs.map((x,i)=>{const H=frn(x.h)||x.h,A=frn(x.a)||x.a,r=open?undefined:grRes(g,i),me=ch[i]||'',T=tot(i),m=findMatch(g.day+'_'+x.id);
    const sc=m&&m.s?'<b class="gr-sc">'+m.s[0]+' - '+m.s[1]+'</b>':m&&m.x?'<b class="gr-sc">annulé</b>':'';
    const opt=(k,lb)=>{const pc=T?Math.round(g.stats[i]['1N2'.indexOf(k)]/T*100):null;const cls=(me===k?' on':'')+(r!==undefined&&r!==null&&r===k?' good':'')+(r!==undefined&&r!==null&&me===k&&r!==k?' bad':'');
      return '<button class="gr-o'+cls+'"'+(open?' data-grset="'+i+':'+k+'"':' disabled')+'><span>'+lb+'</span>'+(pc!=null?'<small>'+pc+' %</small>':'')+'</button>'};
    const mark=r===undefined?(open?'':'<em class="gr-m w">⏳</em>'):(!g.moi?'':r===null||me===r?'<em class="gr-m y">✅</em>':'<em class="gr-m n">❌</em>');
    return '<div class="gr-row"><div class="gr-mh"><span>'+(x.f||'')+' '+esc(frc(x.c)||x.c||'')+' · '+fmtKo(Date.parse(x.t))+'</span>'+sc+mark+'</div><div class="gr-tm"><b>'+esc(H)+'</b><i>–</i><b>'+esc(A)+'</b></div><div class="gr-os">'+opt('1','1 · '+esc(H))+opt('N','Nul')+opt('2','2 · '+esc(A))+'</div></div>'}).join('');
  const G=g.gagnants||{},sc=grScore(g);
  let head='<div class="gr-hd"><span class="gr-tag">🎰 '+(which==='hier'?'GRILLE D\'HIER':'LA GRILLE DU JOUR')+'</span><div class="gr-pot big"><small>Cagnotte</small><b>'+nf(g.cagnotte)+'</b><i>💎</i></div>';
  if(open)head+='<p>Choisis <b>1</b> (victoire à domicile), <b>N</b> (nul) ou <b>2</b> pour chaque match. Tout juste : <b>tu partages la cagnotte</b>. Une seule erreur : <b>150 000 💎</b> à partager. Modifiable jusqu\'au premier coup d\'envoi.</p><p class="gr-cd2" data-grcd="'+g.limite+'">⏱️ Ferme dans '+grCount(g.limite)+'</p>';
  else if(g.statut==='finie')head+='<p>'+(G.w7?'<b>'+G.w7+' grille'+(G.w7>1?'s':'')+' parfaite'+(G.w7>1?'s':'')+'</b> : '+nf(G.part7)+' 💎 chacun.':'<b>Personne</b> n\'a trouvé les '+n+' résultats : la cagnotte grimpe de 250 000 💎 !')+(G.w6?' '+G.w6+' joueur'+(G.w6>1?'s':'')+' à '+(n-1)+'/'+n+' : '+nf(G.part6)+' 💎 chacun.':'')+(g.moi?'<br>Toi : <b>'+g.moi.bons+'/'+n+'</b>'+(g.moi.gain?' · <b>+'+nf(g.moi.gain)+' 💎</b>':''):'')+'</p>';
  else head+='<p>La grille est fermée. '+(g.moi&&sc.done?'Ta grille : <b>'+sc.ok+' bon'+(sc.ok>1?'s':'')+' sur '+sc.done+' terminé'+(sc.done>1?'s':'')+'</b>. ':'')+'Les pourcentages montrent ce qu\'ont choisi les '+nf(g.joueurs)+' joueurs.</p>';
  head+='</div>';
  const filled=open?ch.filter(Boolean).length:0;
  const foot=open?'<div class="gr-ft"><button class="pbtn" id="grGo"'+(filled<n?' disabled':'')+'>'+(filled<n?'Encore '+(n-filled)+' match'+(n-filled>1?'s':'')+' à choisir':g.moi?'💾 Enregistrer ma grille':'🎯 Valider ma grille')+'</button><div class="gr-err" id="grErr"></div></div>':'';
  return '<div class="gr-sheet" data-which="'+which+'">'+head+'<div class="gr-rows">'+rows+'</div>'+foot+'<button class="pbtn ghost2" data-popclose="1" style="margin-top:8px">Fermer</button></div>'}
function openGrille(which){which=which||'auj';if(!GR||!GR[which])return;ui.grWhich=which;popup(grSheet(which));grLoad()}
function grSheetRefresh(){const el=document.querySelector('.gr-sheet');if(!el||!GR)return;const w=el.dataset.which,sc=el.querySelector('.gr-rows'),y=sc?sc.scrollTop:0;el.outerHTML=grSheet(w);const n=document.querySelector('.gr-rows');if(n)n.scrollTop=y}
async function grGo(btn){
  if(!session){closePop();ui.authMode='signup';openAuth();toast('Crée ton compte gratuit pour valider ta grille');return}
  const ch=(ui.gr||[]).join('');btn.disabled=true;btn.textContent='Envoi…';
  try{await rpc('grille_jouer',{p_token:session.token,p_choix:ch});const first=!(GR.auj&&GR.auj.moi);if(GR.auj)GR.auj.moi={choix:ch,bons:null,gain:0};if(first&&GR.auj)GR.auj.joueurs++;closePop();
    celebrate('🎰','Grille validée !','Tes '+ch.length+' pronos sont enregistrés. Rendez-vous après les matchs pour savoir si tu remportes <b>'+nf(GR.auj.cagnotte)+' 💎</b> ! Tu peux encore la modifier jusqu\'au premier coup d\'envoi.');renderView()}
  catch(e){const er=document.getElementById('grErr');if(er)er.textContent=e.code==='grille_fermee'?'Trop tard, la grille est fermée.':e.code==='session'?'Session expirée, reconnecte-toi.':'Envoi impossible, réessaie.';btn.disabled=false;btn.textContent='🎯 Valider ma grille'}}
function eventBanner(){const L=events();if(!L.length)return '';
  return L.map(e=>'<div class="ev-ban"><span class="ev-ic">'+(e.ic||'🎉')+'</span><span class="ev-t"><b>'+esc(e.nom)+'</b><span>'+esc(e.desc||'')+' · encore '+leftTxt(e.fin-Date.now())+'</span></span></div>').join('')}

/* ---- XP et niveaux ---- */
const XPV={bet:10,win:25,bigwin:25,game:3,gamewin:3,poker:40,chest:10,wheel:10,cal:15,gift:10,share:15,friend:20,duel:20,mission:50};
const lvNeed=L=>100+50*(L-1);
function lvInfo(xp){let L=1,x=Math.max(0,xp||0);while(x>=lvNeed(L)&&L<999){x-=lvNeed(L);L++}return{L,cur:x,need:lvNeed(L)}}
const lvRw=L=>L%5===0?{c:500,d:2000}:{c:300};
function addXp(n){if(!session||!n)return;const b=lvInfo(state.xp).L;state.xp=(state.xp||0)+Math.round(n*evVal('xp'));const a=lvInfo(state.xp).L;state.lv=a;
  if(a>b){const R={c:0,d:0};for(let L=b+1;L<=a;L++){const r=lvRw(L);R.c+=r.c||0;R.d+=r.d||0}giveRw(R);
    setTimeout(()=>{celebrate('⭐','Niveau '+a+' !','Bravo, tu passes au <b>niveau '+a+'</b>.<br>Récompense : <b>'+rwTxt(R)+'</b>');winFx('fx-gold')},400);checkBadges()}}

/* ---- Missions de la semaine ---- */
const MISS=[
 {id:'bet5',ic:'🎫',t:'Place 5 paris',ev:'bet',n:5,rw:{c:500}},
 {id:'win3',ic:'✅',t:'Gagne 3 paris',ev:'win',n:3,rw:{d:1000}},
 {id:'combi3',ic:'🧩',t:'Gagne un combiné de 3 matchs ou +',ev:'win',f:d=>d.n>=3,n:1,rw:{d:2000}},
 {id:'odds3',ic:'🎯',t:'Gagne un pari à cote 3,00 ou +',ev:'win',f:d=>d.odds>=3,n:1,rw:{d:1500}},
 {id:'games10',ic:'🎮',t:'Joue 10 parties aux mini-jeux',ev:'game',n:10,rw:{c:500}},
 {id:'rl5',ic:'🎡',t:'Joue 5 fois à la roulette',ev:'game',f:d=>d.g==='rl',n:5,rw:{c:300}},
 {id:'bj3',ic:'🃏',t:'Gagne 3 mains de blackjack',ev:'game',f:d=>d.g==='bj'&&d.win,n:3,rw:{c:600}},
 {id:'poker1',ic:'♠️',t:'Gagne une partie de poker contre un ami',ev:'poker',n:1,rw:{c:2000}},
 {id:'chest4',ic:'🧰',t:'Ouvre ton coffre 4 jours',ev:'chest',n:4,rw:{d:800}},
 {id:'share1',ic:'📤',t:'Partage un ticket ou ton lien d\'invitation',ev:'share',n:1,rw:{c:500}},
 {id:'gift1',ic:'🪙',t:'Envoie des pièces à un ami',ev:'gift',n:1,rw:{d:300}},
 {id:'basket1',ic:'🏀',t:'Gagne un pari basket',ev:'win',f:d=>(d.sp||[]).includes('basket'),n:1,rw:{d:800}},
 {id:'foot5',ic:'⚽',t:'Place 5 paris sur le foot',ev:'bet',f:d=>(d.sp||[]).includes('foot'),n:5,rw:{c:400}},
 {id:'wheel5',ic:'🎰',t:'Tourne la roue 5 jours',ev:'wheel',n:5,rw:{c:800}},
 {id:'duel1',ic:'⚔️',t:'Lance un duel contre un ami',ev:'duel',n:1,rw:{c:500}},
 {id:'cal5',ic:'📅',t:'Récupère 5 cadeaux du calendrier',ev:'cal',n:5,rw:{d:700}}];
function missWeek(){const w=weekId();if(!state.miss||state.miss.w!==w)state.miss={w,p:{},c:[]};return state.miss}
const missList=()=>shuffleBy(MISS,hstr(weekId()+'pc')).slice(0,5);
function missProgress(ev,d){if(!session)return;dmProgress(ev,d);const M=missWeek();for(const m of missList()){if(m.ev!==ev||M.c.includes(m.id))continue;if(m.f&&!m.f(d||{}))continue;
  const before=M.p[m.id]||0;if(before>=m.n)continue;M.p[m.id]=before+1;if(M.p[m.id]>=m.n)setTimeout(()=>toast('🎯 Mission réussie : '+m.t+' — récupère ta récompense !'),900)}}
function missReady(){const M=missWeek();return missList().filter(m=>(M.p[m.id]||0)>=m.n&&!M.c.includes(m.id)).length+dmReady()}
/* ---- Missions du jour (3 par jour, + bonus si les 3 sont faites) ---- */
const DMISS=[
 {id:'d_bet2',ic:'🎫',t:'Place 2 paris',ev:'bet',n:2,rw:{c:1500}},
 {id:'d_win1',ic:'✅',t:'Gagne 1 pari',ev:'win',n:1,rw:{d:300}},
 {id:'d_foot2',ic:'⚽',t:'Place 2 paris sur le foot',ev:'bet',f:d=>(d.sp||[]).includes('foot'),n:2,rw:{c:1500}},
 {id:'d_combi',ic:'🧩',t:'Place un combiné de 2 matchs ou +',ev:'bet',f:d=>d.n>=2,n:1,rw:{c:2000}},
 {id:'d_game3',ic:'🎮',t:'Joue 3 parties aux mini-jeux',ev:'game',n:3,rw:{c:1000}},
 {id:'d_wheel',ic:'🎰',t:'Tourne la roue',ev:'wheel',n:1,rw:{c:800}},
 {id:'d_chest',ic:'🧰',t:'Ouvre ton coffre',ev:'chest',n:1,rw:{d:200}},
 {id:'d_club1',ic:'🏟️',t:'Joue un match avec Mon Club',ev:'club',n:1,rw:{c:2000}},
 {id:'d_clubw',ic:'🏆',t:'Gagne un match avec Mon Club',ev:'club',f:d=>d.res==='V',n:1,rw:{d:400}},
 {id:'d_clubl',ic:'🎮',t:'Joue toi-même un match de Mon Club',ev:'club',f:d=>d.live,n:1,rw:{c:3000}},
 {id:'d_goal3',ic:'🥅',t:'Marque 3 buts avec Mon Club',ev:'club',f:d=>true,cnt:d=>d.goals||0,n:3,rw:{d:500}},
 {id:'d_pack',ic:'🎁',t:'Ouvre un pack de joueurs',ev:'pack',n:1,rw:{c:1500}},
 {id:'d_share',ic:'📤',t:'Partage un ticket ou ton lien d\'invitation',ev:'share',n:1,rw:{c:1000}}];
const DM_BONUS={c:5000,d:500};
function dmDay(){const d=today();if(!state.dmiss||state.dmiss.d!==d)state.dmiss={d,p:{},c:[],b:0};return state.dmiss}
function dmList(){const L=shuffleBy(DMISS,hstr(today()+'pcd')),out=[];let club=0;for(const m of L){const isC=m.ev==='club'||m.ev==='pack';if(isC&&club>=1)continue;if(isC)club++;out.push(m);if(out.length===3)break}return out}
function dmProgress(ev,d){const M=dmDay();for(const m of dmList()){if(m.ev!==ev||M.c.includes(m.id))continue;if(m.f&&!m.f(d||{}))continue;
  const before=M.p[m.id]||0;if(before>=m.n)continue;const inc=m.cnt?m.cnt(d||{}):1;if(inc<=0)continue;M.p[m.id]=Math.min(m.n,before+inc);if(M.p[m.id]>=m.n)setTimeout(()=>toast('☀️ Mission du jour réussie : '+m.t+' — récupère ta récompense !'),1100)}}
function dmReady(){if(!session)return 0;const M=dmDay();return dmList().filter(m=>(M.p[m.id]||0)>=m.n&&!M.c.includes(m.id)).length+(M.c.length>=3&&!M.b?1:0)}
function dmClaim(id){const M=dmDay();if(id==='bonus'){if(M.c.length<3||M.b)return;M.b=1;giveRw(DM_BONUS);addXp(XPV.mission);bjSnd('win');winFx('fx-gold');celebrate('🎉','Les 3 missions du jour sont faites !','<b>'+rwTxt(DM_BONUS)+'</b> récupérés. De nouvelles missions arrivent demain.');save();renderAll();return}
  const m=dmList().find(x=>x.id===id);if(!m||M.c.includes(id)||(M.p[id]||0)<m.n)return;
  M.c.push(id);giveRw(m.rw);addXp(Math.round(XPV.mission/2));bjSnd('win');winFx('fx-confetti');toast('🎁 '+rwTxt(m.rw)+' récupérés !');save();renderAll()}

function missClaim(id){const M=missWeek(),m=missList().find(x=>x.id===id);if(!m||M.c.includes(id)||(M.p[id]||0)<m.n)return;
  M.c.push(id);giveRw(m.rw);addXp(XPV.mission);bjSnd('win');winFx('fx-confetti');toast('🎁 '+rwTxt(m.rw)+' récupérés !');
  if(M.c.length===missList().length)unlockBadge('allmiss');save();renderAll()}

function dmHtml(){const M=dmDay(),L=dmList(),now=new Date(),mid=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1);
  return '<div class="pg-sec dm-sec"><div class="pg-h"><b>☀️ Missions du jour</b><span>Nouvelles missions dans '+leftTxt(mid-now)+'</span></div>'+L.map(m=>{const p=Math.min(M.p[m.id]||0,m.n),done=p>=m.n,got=M.c.includes(m.id);
     return '<div class="ms'+(got?' got':done?' done':'')+'"><i>'+m.ic+'</i><div><b>'+m.t+'</b><div class="inv-bar s"><i style="width:'+(100*p/m.n)+'%"></i></div><small>'+p+' / '+m.n+' · '+rwTxt(m.rw)+'</small></div>'+(got?'<em>✓</em>':done?'<button class="ms-b" data-dmission="'+m.id+'">Récupérer</button>':(m.ev==='club'||m.ev==='pack'?'<button class="ms-b alt" data-tab="club">Y aller</button>':''))+'</div>'}).join('')+
   '<div class="ms dm-bonus'+(M.b?' got':M.c.length>=3?' done':'')+'"><i>🎁</i><div><b>Bonus : fais les 3 missions</b><div class="inv-bar s"><i style="width:'+(100*Math.min(3,M.c.length)/3)+'%"></i></div><small>'+Math.min(3,M.c.length)+' / 3 récupérées · '+rwTxt(DM_BONUS)+'</small></div>'+(M.b?'<em>✓</em>':M.c.length>=3?'<button class="ms-b" data-dmission="bonus">Récupérer</button>':'')+'</div></div>'}
/* ---- Badges ---- */
const BADGES=[
 {id:'bet1',ic:'🎫',n:'Premier pari',d:'Placer son premier pari'},{id:'win1',ic:'✅',n:'Premier gain',d:'Gagner son premier pari'},
 {id:'combi',ic:'🧩',n:'Combiné gagné',d:'Gagner un combiné'},{id:'combi5',ic:'🧠',n:'Cerveau',d:'Gagner un combiné de 5 matchs ou +'},
 {id:'odds10',ic:'🎯',n:'Sniper',d:'Gagner un pari à cote 10 ou +'},{id:'win10',ic:'🔟',n:'Habitué',d:'Gagner 10 paris'},
 {id:'win50',ic:'💯',n:'Machine',d:'Gagner 50 paris'},{id:'streak7',ic:'🔥',n:'Accro',d:'Se connecter 7 jours de suite'},
 {id:'cal7',ic:'📅',n:'Fidèle',d:'Compléter le calendrier de 7 jours'},{id:'jackpot',ic:'👑',n:'Chanceux',d:'Toucher le jackpot du coffre'},
 {id:'wheelbig',ic:'🎰',n:'Gros lot',d:'Gagner 2 000 pièces à la roue'},{id:'poker',ic:'♠️',n:'Requin',d:'Gagner une partie de poker'},
 {id:'bj21',ic:'🃏',n:'Blackjack !',d:'Faire un blackjack'},{id:'slot',ic:'7️⃣',n:'Jackpot',d:'Aligner 3 symboles à la machine à sous'},
 {id:'duel',ic:'⚔️',n:'Duelliste',d:'Gagner un duel contre un ami'},{id:'friends3',ic:'🤝',n:'Ambassadeur',d:'Inviter 3 amis'},
 {id:'allmiss',ic:'🎯',n:'Perfectionniste',d:'Réussir toutes les missions d\'une semaine'},{id:'lv10',ic:'⭐',n:'Niveau 10',d:'Atteindre le niveau 10'},
 {id:'lv25',ic:'🌟',n:'Niveau 25',d:'Atteindre le niveau 25'},{id:'rich',ic:'💎',n:'Millionnaire',d:'Gagner 100 000 diamants au total'},
 {id:'podium',ic:'🏆',n:'Sur le podium',d:'Finir dans le top 3 de la semaine'}];
function unlockBadge(id){if(!session)return;state.badges=state.badges||[];if(state.badges.includes(id))return;const b=BADGES.find(x=>x.id===id);if(!b)return;
  state.badges.push(id);save();setTimeout(()=>toast('🏅 Badge débloqué : '+b.ic+' '+b.n),1400)}
function checkBadges(){if(!session)return;const s=state.stats||{};
  if(s.won>=10)unlockBadge('win10');if(s.won>=50)unlockBadge('win50');if((s.earned||0)>=100000)unlockBadge('rich');
  if(state.streak&&state.streak.n>=7)unlockBadge('streak7');if((ui.filleuls||0)>=3)unlockBadge('friends3');
  const L=lvInfo(state.xp).L;if(L>=10)unlockBadge('lv10');if(L>=25)unlockBadge('lv25')}

/* ---- Point d'entrée : chaque action du joueur ---- */
function track(ev,d){if(!session)return;d=d||{};
  const x={bet:XPV.bet,win:XPV.win+(d.odds>=3?XPV.bigwin:0),game:XPV.game+(d.win?XPV.gamewin:0),poker:XPV.poker,chest:XPV.chest,wheel:XPV.wheel,cal:XPV.cal,gift:XPV.gift,share:XPV.share,friend:XPV.friend,duel:XPV.duel}[ev]||0;
  missProgress(ev,d);
  if(ev==='bet')unlockBadge('bet1');
  if(ev==='win'){unlockBadge('win1');if(d.n>=2)unlockBadge('combi');if(d.n>=5)unlockBadge('combi5');if(d.odds>=10)unlockBadge('odds10')}
  if(ev==='poker')unlockBadge('poker');if(ev==='duelwin')unlockBadge('duel');
  if(ev==='share')state.shareDay=today();
  addXp(x);checkBadges();save()}
function scanBets(){if(!session)return;
  if(!state.xpInit){state.xpInit=1;state.xp=Math.max(state.xp||0,(state.bets||[]).length*XPV.bet+((state.stats&&state.stats.won)||0)*XPV.win);state.lv=lvInfo(state.xp).L;
    for(const b of state.bets){b.xa=1;if(b.status==='won')b.xw=1}save();return}
  if(!state.month||state.month.id!==monthId())state.month={id:monthId(),earned:0};
  for(const b of state.bets){const sp=[...new Set((b.sels||[]).map(s=>s.sp||((findMatch(s.matchId)||{}).sp)).filter(Boolean))];
    if(!b.xa){b.xa=1;track('bet',{sp,n:(b.sels||[]).length})}
    if(b.status==='won'&&!b.xw){b.xw=1;track('win',{sp,n:(b.sels||[]).length,odds:b.odds,payout:b.payout})}}
  if(!ui.bdChk){ui.bdChk=1;checkBadges()}}

/* ---- Bonus du jour : coffre, calendrier, roue ---- */
const CAL=[{c:200},{c:300},{d:300},{c:500},{inv:'boost'},{d:800},{c:3000,d:2000,own:'fr_loyal'}];
function calNext(){const c=state.cal||{n:0,last:null};if(c.last===today())return{done:true,i:c.n};return{done:false,i:c.last===addDays(today(),-1)?(c.n%7)+1:1}}
const calReady=()=>!!session&&!calNext().done;
const WHEEL=[{t:'100',ic:'🪙',r:{c:100},w:20,col:'#ffcf3d'},{t:'250',ic:'🪙',r:{c:250},w:18,col:'#ff9f1a'},{t:'200',ic:'💎',r:{d:200},w:16,col:'#4fc3ff'},{t:'500',ic:'🪙',r:{c:500},w:12,col:'#ff5c8a'},
  {t:'Boost',ic:'🚀',r:{inv:'boost'},w:10,col:'#7a2cf5'},{t:'500',ic:'💎',r:{d:500},w:9,col:'#1f88e5'},{t:'Assur.',ic:'🛡️',r:{inv:'shield'},w:8,col:'#12a150'},{t:'2 000',ic:'💰',r:{c:2000},w:3,col:'#e0182d',big:true}];
function wheelBase(){const w=state.wheel||{};const used=w.day===today()?w.used||0:0;return Math.max(0,1+(state.shareDay===today()?1:0)-used)}
function wheelLeft(){if(!session)return 0;return wheelBase()+((state.inv&&state.inv.spin)||0)}
/* ---- barre Bonus / défis / événements ---- */
function hubItems(){const L=[],add=(id,ic,t,h,dot)=>{try{const x=h(false);if(x)L.push({id,ic,t,h,dot:!!(dot&&dot())})}catch(e){}};
  add('bonus','🎁','Bonus',()=>dailyRow(),()=>session&&(chestReady()||calReady()||wheelLeft()>0||missReady()>0));
  add('noel','🎄','Noël',()=>window.noelCards?noelCards():'',()=>window.aventN&&aventN()>0);
  add('pass','🎟️','Pass',()=>window.passCards?passCards():'',()=>window.passN&&passN()>0);
  add('defi','⚔️','Défi',()=>defiCard());
  add('concours','🎯','Score exact',()=>window.plusConcoursCard?plusConcoursCard():'');
  add('grille','🎰','Grille',()=>grilleBanner());
  L.push(...[]);try{const sv=survBanner(true);if(sv)L.push({id:'surv',ic:'💀',t:'Survivor',h:()=>survBanner(true),dot:/Choisis ton équipe/.test(sv)})}catch(e){}
  add('boost','🚀','Cote boostée',()=>boostCard());
  add('combo','🧩','Combiné',()=>comboCard());
  add('club','⚽','Club',()=>window.clubBanner?clubBanner():'');
  add('event','🎉','Événement',()=>eventBanner());
  add('amis','👥','Inviter',()=>invBanner());
  return L}
function hubBar(L,sel){if(!L.length)return'';const n=recupN();
  return '<div class="bxbar"><div class="bxbar-g">'+L.map(x=>'<button class="hb-i'+(x.id===sel?' sel':'')+'" data-hub="'+x.id+'"><span class="hb-c">'+x.ic+(x.dot?'<i></i>':'')+'</span><small>'+x.t+'</small></button>').join('')+'</div>'+
    (n&&session?'<button class="hb-all" data-recup="1">🎁 Tout récupérer <b>'+n+'</b></button>':'')+'</div>'}
function hubMini(L){if(!L.length)return'';const n=recupN(),T=[...L].sort((a,b)=>(b.dot?1:0)-(a.dot?1:0));
  // nombre d'icônes qui tiennent sur une ligne (icône 40 px + écart 8 px), sans couper le bouton Récupérer
  const vw=Math.min(innerWidth,(document.getElementById('view')||{}).clientWidth||innerWidth),btn=n&&session?(vw<380?84:136):0,room=vw-btn-(T.length>1?48:0);
  const max=Math.max(1,Math.min(T.length,Math.floor(room/48),6)),show=T.slice(0,max),rest=T.length-show.length;
  return '<div class="bxmini">'+show.map(x=>'<button class="bxm-i" data-hub="'+x.id+'" title="'+x.t+'" aria-label="'+x.t+'">'+x.ic+(x.dot?'<i></i>':'')+'</button>').join('')+
    (rest>0?'<button class="bxm-i bxm-more" data-hub="'+T[max].id+'" aria-label="Voir tous les bonus">+'+rest+'</button>':'')+
    (n&&session?'<button class="bxm-all" data-recup="1" aria-label="Tout récupérer">🎁 '+(vw<380?'':'Récupérer ')+'<b>'+n+'</b></button>':'')+'</div>'}
function recupN(){if(!session)return 0;let n=0;try{if(chestReady())n++;if(calReady())n++;n+=missReady();if(window.aventN)n+=aventN();if(window.passN)n+=passN()}catch(e){}return n}
function recupTout(){if(!session)return;const G=[];
  try{if(window.aventRecup)G.push(...aventRecup())}catch(e){}
  try{if(window.passRecup)G.push(...passRecup())}catch(e){}
  for(let k=0;k<10;k++)try{if(!chestReady())break;{const x=chestDraw(),i=CHEST.indexOf(x);if(state.chest&&state.chest.day===today())state.inv.chestx=Math.max(0,(state.inv.chestx||0)-1);state.chest={day:today(),i};
    const mul=evVal('chest');if(x.k==='coins')state.coins+=x.v*mul;else if(x.k==='dia')state.diamonds+=x.v*mul;else state.inv[x.v]=(state.inv[x.v]||0)+mul;track('chest');if(x.jp)unlockBadge('jackpot');G.push('🧰 Coffre : '+x.t+(mul>1?' ×2':''))}}catch(e){}
  try{if(calReady()){const N=calNext();if(!N.done){const r=CAL[N.i-1];state.cal={n:N.i,last:today()};giveRw(r);track('cal');if(N.i===7)unlockBadge('cal7');G.push('📅 Calendrier jour '+N.i+' : '+rwTxt(r))}}}catch(e){}
  try{const M=dmDay();dmList().forEach(m=>{if((M.p[m.id]||0)>=m.n&&!M.c.includes(m.id)){M.c.push(m.id);giveRw(m.rw);addXp(Math.round(XPV.mission/2));G.push('🎯 Mission : '+rwTxt(m.rw))}});
    if(M.c.length>=3&&!M.b){M.b=1;giveRw(DM_BONUS);addXp(XPV.mission);G.push('🎉 Bonus 3 missions : '+rwTxt(DM_BONUS))}}catch(e){}
  try{const W=missWeek();missList().forEach(m=>{if((W.p[m.id]||0)>=m.n&&!W.c.includes(m.id)){W.c.push(m.id);giveRw(m.rw);addXp(XPV.mission);G.push('🏅 Mission de la semaine : '+rwTxt(m.rw))}});if(W.c.length===missList().length)unlockBadge('allmiss')}catch(e){}
  save();renderAll();
  if(!G.length){toast('Tout est déjà récupéré ✓');return}
  bjSnd('win');winFx('fx-gold');
  celebrate('🎁','Tout est récupéré !','<div class="rc-l">'+G.map(x=>'<div>'+x+'</div>').join('')+'</div>'+(wheelLeft()>0?'<p>🎡 Il te reste <b>'+wheelLeft()+' tour'+(wheelLeft()>1?'s':'')+' de roue</b> à jouer !</p>':''))}
function dailyRow(){if(!session)return '';const c=chestReady(),k=calReady(),w=wheelLeft(),m=missReady();
  const it=(on,ic,t,a,s)=>'<button class="dr-b'+(on?' on':'')+'" '+a+'><span class="dr-ic">'+ic+(on?'<i></i>':'')+'</span><b>'+t+'</b><small>'+s+'</small></button>';
  return '<div class="drow"><div class="dr-h"><b>🎁 Bonus du jour</b>'+(c||k||w||m?'<span>'+[c,k,w>0,m>0].filter(Boolean).length+' à récupérer</span>':'<span>Tout est récupéré ✓</span>')+'</div><div class="dr-g">'+
    it(c,'🧰','Coffre','data-chest="1"',c?'À ouvrir':'Demain')+it(k,'📅','Calendrier','data-cal="1"',k?'Jour '+calNext().i+'/7':'Jour '+calNext().i+' ✓')+
    it(w>0,'🎡','Roue','data-wheel="1"',w>0?w+' tour'+(w>1?'s':''):'Demain')+it(m>0,'🎯','Missions','data-tab="prog"',m>0?m+' à récupérer':(session?dmDay().c.length+'/3 du jour':''))+'</div></div>'}
function openCal(){if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour récupérer vos cadeaux.');return}
  const V=$('#chestView'),N=calNext();V.classList.add('open');
  const cells=CAL.map((r,i)=>{const day=i+1,got=N.done?day<=N.i:day<N.i,cur=!N.done&&day===N.i;
    return '<div class="cal-c'+(got?' got':'')+(cur?' cur':'')+(day===7?' big':'')+'"><small>Jour '+day+'</small><i>'+(got?'✓':(r.own?'🎁':r.inv?(r.inv==='boost'?'🚀':'🛡️'):r.d&&!r.c?'💎':'🪙'))+'</i><b>'+rwTxt(r).replace(' + ','<br>+ ')+'</b></div>'}).join('');
  V.innerHTML='<div class="chv-in"><button class="chv-x" data-chestclose="1">×</button><h2>📅 Calendrier</h2><p class="chv-sub">Reviens chaque jour d\'affilée : le cadeau grossit, et le <b>7e jour</b> c\'est le gros lot avec le <b>Cadre Fidèle</b> exclusif ! Si tu rates un jour, tu recommences au jour 1.</p><div class="cal-g">'+cells+'</div>'+
    (N.done?'<p class="chv-sub">Reviens demain pour le jour '+((N.i%7)+1)+' (dans '+untilMidnight()+').</p><button class="bj-deal" data-chestclose="1">À demain !</button>':'<button class="bj-deal" data-calgo="1">Récupérer le jour '+N.i+'</button>')+'</div>'}
function calGo(){const N=calNext();if(N.done||!session)return;const r=CAL[N.i-1];state.cal={n:N.i,last:today()};giveRw(r);track('cal');if(N.i===7)unlockBadge('cal7');
  bjSnd(N.i===7?'bj':'win');winFx(N.i===7?'fx-gold':'fx-confetti');save();openCal();renderAll();
  toast('📅 Jour '+N.i+' : '+rwTxt(r)+' !');if(N.i===7)setTimeout(()=>celebrate('🎁','Semaine complète !','Tu as été là 7 jours de suite : <b>'+rwTxt(r)+'</b> !'),900)}
let wheelRot=0,wheelBusy=false;
function wheelSvg(){const n=WHEEL.length,a=360/n;let s='<svg viewBox="0 0 300 300" class="wh-svg"><circle cx="150" cy="150" r="148" fill="#2b1708"/>';
  WHEEL.forEach((x,i)=>{const t0=(i*a-a/2-90)*Math.PI/180,t1=(i*a+a/2-90)*Math.PI/180,R=140,p=(r,t)=>(150+r*Math.cos(t)).toFixed(1)+' '+(150+r*Math.sin(t)).toFixed(1);
    s+='<path d="M150 150 L'+p(R,t0)+' A'+R+' '+R+' 0 0 1 '+p(R,t1)+'Z" fill="'+x.col+'" stroke="#fff3c4" stroke-width="2"/>';
    s+='<g transform="rotate('+(i*a)+' 150 150)"><text x="150" y="44" text-anchor="middle" font-size="24">'+x.ic+'</text><text x="150" y="72" text-anchor="middle" font-size="15" font-weight="900" fill="#fff" font-family="system-ui" stroke="rgba(0,0,0,.35)" stroke-width="3" paint-order="stroke">'+x.t+'</text></g>'});
  for(let i=0;i<n;i++){const t=(i*a+a/2-90)*Math.PI/180;s+='<circle cx="'+(150+143*Math.cos(t)).toFixed(1)+'" cy="'+(150+143*Math.sin(t)).toFixed(1)+'" r="4" fill="#fff8d6"/>'}
  return s+'<circle cx="150" cy="150" r="26" fill="#ffd23f" stroke="#8a5a1a" stroke-width="4"/><text x="150" y="157" text-anchor="middle" font-size="18">⭐</text></svg>'}
function openWheel(){if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour tourner la roue.');return}
  const V=$('#chestView'),L=wheelLeft();V.classList.add('open');
  V.innerHTML='<div class="chv-in"><button class="chv-x" data-chestclose="1">×</button><h2>🎡 Roue de la fortune</h2><p class="chv-sub">1 tour gratuit par jour. <b>Partage un ticket ou ton lien</b> pour gagner un 2e tour !</p>'+
    '<div class="wh-box"><div class="wh-ptr"></div><div class="wh-wheel" id="whW" style="transform:rotate('+wheelRot+'deg)">'+wheelSvg()+'</div></div><div id="whRes"></div>'+
    (L>0?'<button class="bj-deal" id="whBtn" data-wheelgo="1">Tourner la roue ('+L+' tour'+(L>1?'s':'')+')</button>':
      (state.shareDay===today()?'<p class="chv-sub">Plus de tours aujourd\'hui. Reviens dans '+untilMidnight()+' !</p><button class="bj-deal" data-chestclose="1">À demain !</button>':'<button class="bj-deal" data-wheelshare="1">📤 Partager pour un tour bonus</button>'))+'</div>'}
function wheelGo(){if(wheelBusy||wheelLeft()<=0)return;wheelBusy=true;
  const T=WHEEL.reduce((a,x)=>a+x.w,0);let r=bjRand(T),i=0;for(;i<WHEEL.length;i++){if(r<WHEEL[i].w)break;r-=WHEEL[i].w}const x=WHEEL[i];
  const w=state.wheel&&state.wheel.day===today()?state.wheel:{day:today(),used:0};if(wheelBase()>0)w.used++;else state.inv.spin=Math.max(0,(state.inv.spin||0)-1);state.wheel=w;giveRw(x.r);track('wheel');if(x.big)unlockBadge('wheelbig');save();
  const a=360/WHEEL.length,target=((-i*a)%360+360)%360,cur=((wheelRot%360)+360)%360,from=wheelRot;wheelRot+=360*5+((target-cur+360)%360)+(bjRand(21)-10)*a/40;
  const el=$('#whW'),B=$('#whBtn');if(B){B.disabled=true;B.textContent='…'}
  if(el){el.style.transform='rotate('+from+'deg)';void el.offsetWidth;el.style.transition='transform 4.2s cubic-bezier(.12,.62,.1,1)';el.style.transform='rotate('+wheelRot+'deg)'}
  for(let k=0;k<22;k++)setTimeout(()=>bjSnd('tick'),Math.pow(k/22,2.2)*3900);
  setTimeout(()=>{wheelBusy=false;bjSnd(x.big?'bj':'win');winFx(x.big?'fx-gold':'fx-confetti');
    const R=$('#whRes');if(R)R.innerHTML='<div class="chv-rew'+(x.big?' jp':'')+'"><i>'+x.ic+'</i><b>'+rwTxt(x.r)+'</b><span>Ajouté à ton compte</span></div>';
    const L=wheelLeft(),Bt=$('#whBtn');if(Bt){Bt.disabled=false;if(L>0){Bt.textContent='Tourner encore ('+L+')'}else{Bt.textContent='Super !';Bt.removeAttribute('data-wheelgo');Bt.setAttribute('data-chestclose','1')}}
    renderAll()},4400)}

/* ---- Pari boosté du jour ---- */
function boostMatch(){const vis=visibleMatches().filter(m=>status(m)==='avenir'&&m.sp==='foot'&&dkey(new Date(m.ko))===today()&&m.o&&m.o.length===3);
  if(!vis.length)return null;const top=vis.sort((a,b)=>compRank(a)-compRank(b)||a.ko-b.ko).slice(0,4);const m=top[hstr(today())%top.length];
  const fav=m.o[0]<=m.o[2]?'1':'2',base=oddsOf(m,'1x2',fav);return{m,opt:fav,base,odds:Math.round(base*1.3*100)/100}}
function boostCard(){const B=boostMatch();if(!B)return '';const m=B.m,lbl=B.opt==='1'?m.home:m.away,on=ui.slip.some(s=>s.matchId===m.id&&s.bo);
  return '<div class="bo-card"><div class="bo-h"><b>🚀 Cote boostée du jour</b><span>'+m.flag+' '+esc(m.comp)+' · '+hhmm(m.ko)+'</span></div><div class="bo-m"><b>'+esc(m.home)+' – '+esc(m.away)+'</b><span>'+esc(lbl)+' gagne</span></div>'+
    '<button class="bo-b'+(on?' on':'')+'" data-boostbet="1"><s>'+fo(B.base)+'</s><b>'+fo(B.odds)+'</b><small>'+(on?'Dans le coupon ✓':'Mise max 10 000')+'</small></button></div>'}
function addBoost(){const B=boostMatch();if(!B)return;const i=ui.slip.findIndex(s=>s.matchId===B.m.id&&s.mk==='1x2');if(i>=0)ui.slip.splice(i,1);
  if(!ui.slip.some(s=>s.bo)){const s={matchId:B.m.id,mk:'1x2',opt:B.opt,bo:B.odds};ui.slip.push(s);ui.stakes[selKey(s)]=100}else{ui.slip=ui.slip.filter(s=>!s.bo)}
  renderSlip();renderView();if(ui.slip.some(s=>s.bo))$('#aside')&&$('#aside').classList.add('open')}

/* ---- Chat du match ---- */
const MC={key:null,title:'',msgs:[],last:0,timer:null,sending:false,cnt:{},cntAt:0};
const MC_ERR={trop_vite:'Doucement : attends quelques secondes entre deux messages.',trop_long:'Message trop long (200 caractères maximum).',vide:'Écris un message.',
  interdit:'Message bloqué : pas de liens, de réseaux sociaux (Snap, Insta…) ni de numéros de téléphone.',insulte:'Message bloqué : reste respectueux 🙏',session:ERR.session};
function mcKey(m){return dkey(new Date(m.ko))+'-'+hstr(String(m.home).toLowerCase()+'|'+String(m.away).toLowerCase()).toString(36)}
function mcBtn(m,full){const k=mcKey(m),n=MC.cnt[k]||0;if(!full&&!n)return '';
  return '<button class="mc-chat'+(full?'':' sm')+'" data-mchat="'+esc(k)+'" data-mct="'+esc(m.home+' – '+m.away)+'">💬 '+(full?'Chat du match':'')+(n?' <b>'+n+'</b>':'')+'</button>'}
async function mcCounts(){if(Date.now()-MC.cntAt<60e3)return;MC.cntAt=Date.now();
  try{const ids=[...new Set(visibleMatches().filter(m=>status(m)!=='annule'&&Math.abs(m.ko-Date.now())<36*3600e3).map(mcKey).concat(Object.values(LV||{}).map(mcKey)))].slice(0,150);if(!ids.length)return;
    const r=await rpc('chatm_comptes',{p_ids:ids});const old=JSON.stringify(MC.cnt);MC.cnt=r||{};if(old!==JSON.stringify(MC.cnt)&&(ui.tab==='matchs'||ui.tab==='live'))renderView()}catch(e){}}
function mcOpen(key,title){MC.key=key;MC.title=title;MC.msgs=[];MC.last=0;
  popup('<div class="mcx"><div class="mcx-h"><b>💬 '+esc(title)+'</b><small>Chat du match · tous les joueurs</small></div><div class="mcx-l" id="mcxL">'+skel('chat',4)+'</div>'+
    (session?'<form class="chat-form mcx-f" id="mcxF" autocomplete="off"><input id="mcxIn" maxlength="200" placeholder="Ton message…" enterkeyhint="send"><button type="submit" aria-label="Envoyer">➤</button></form><div class="err" id="mcxE"></div>'
      :'<div class="chat-login"><button class="btn" data-auth="login">Connecte-toi pour écrire</button></div>')+
    '<p class="chat-rules">Reste respectueux. Pas de liens, pas de réseaux sociaux, jamais d\'informations personnelles. ⚠️ = signaler un message.</p></div>');
  mcPoll()}
function mcHtml(){if(!MC.msgs.length)return '<div class="chat-empty">👋 Aucun message sur ce match.<br>Lance la discussion !</div>';const me=session&&session.pseudo.toLowerCase(),adm=isAdmin();
  return MC.msgs.map(m=>{const mine=m.pseudo.toLowerCase()===me;return '<div class="cm'+(mine?' me':'')+'"><div class="cb"><div class="cn">'+(mine?'Toi':'<span class="cm-pf" data-prof="'+esc(m.pseudo)+'" role="button" title="Voir le profil">'+esc(m.pseudo)+'</span>')+' <small>'+hhmm(m.ts)+'</small>'+
    (!mine&&session?' <button class="mcx-r" data-mcsig="'+m.id+'" title="Signaler">⚠️</button>':'')+(adm?' <button class="mcx-r" data-mcdel="'+m.id+'" title="Supprimer">🗑️</button>':'')+'</div><div class="ct">'+mention(m.texte)+'</div></div></div>'}).join('')}
function mcRender(){const L=document.getElementById('mcxL');if(!L)return false;const atB=L.scrollHeight-L.scrollTop-L.clientHeight<60||!L.dataset.r;L.innerHTML=mcHtml();L.dataset.r='1';if(atB)L.scrollTop=L.scrollHeight;return true}
async function mcPoll(){clearTimeout(MC.timer);if(!document.getElementById('mcxL')||!$('#popModal').classList.contains('open')){MC.key=null;return}
  try{const r=await rpc('chatm_lire',{p_match:MC.key,p_apres:MC.last});if(Array.isArray(r)&&r.length){MC.msgs=MC.msgs.concat(r).slice(-100);MC.last=r[r.length-1].id}mcRender()}
  catch(e){const L=document.getElementById('mcxL');if(L&&/function|404|PGRST/i.test(e.message||''))L.innerHTML='<div class="chat-empty">Le chat des matchs n\'est pas encore activé.</div>'}
  MC.timer=setTimeout(mcPoll,document.visibilityState==='visible'?4000:15000)}
document.addEventListener('submit',async e=>{if(e.target.id!=='mcxF')return;e.preventDefault();if(!session||MC.sending)return;
  const inp=$('#mcxIn'),t=inp.value.trim(),er=$('#mcxE');if(!t)return;MC.sending=true;er.textContent='';
  try{await rpc('chatm_envoyer',{p_token:session.token,p_match:MC.key,p_texte:t});inp.value='';MC.cnt[MC.key]=(MC.cnt[MC.key]||0)+1;await mcPoll()}
  catch(err){er.textContent=MC_ERR[err.code]||'Envoi impossible, réessaie.';if(err.code==='session')logout(ERR.session)}MC.sending=false;inp.focus()});
document.addEventListener('click',async e=>{const a=e.target.closest('[data-mchat],[data-mcsig],[data-mcdel]');if(!a)return;e.preventDefault();e.stopPropagation();
  if(a.dataset.mchat){mcOpen(a.dataset.mchat,a.dataset.mct||'Match');return}
  if(a.dataset.mcsig){try{await rpc('chatm_signaler',{p_token:session.token,p_id:+a.dataset.mcsig});toast('Merci, le message a été signalé')}catch(err){toast('Signalement impossible')}return}
  if(a.dataset.mcdel){try{await rpc('chatm_suppr',{p_token:session.token,p_id:+a.dataset.mcdel});MC.msgs=MC.msgs.filter(m=>m.id!==+a.dataset.mcdel);mcRender()}catch(err){toast('Suppression impossible')}}},true);

/* ---- Le Survivant ---- */
const SV={d:null,t:0,busy:false};
function fdate(d){return d.toLocaleDateString((window.PC_LOC||'fr-FR'),{weekday:'short',day:'numeric',month:'short'})}
const SV_ERR={commence:'Ce match a déjà commencé.',deja_prise:'Tu as déjà utilisé cette équipe cette semaine.',verrouille:'Ton match du jour a commencé : ton choix est bloqué.',
  elimine:'Tu es éliminé pour cette saison.',pas_inscrit:'Inscris-toi d\'abord.',trop_tard:'Les inscriptions sont fermées (lundi → mercredi).',fini:'La saison est terminée.',match:'Match introuvable.',pas_aujourdhui:'Tu ne peux choisir qu\'un match du jour.',session:ERR.session};
async function svLoad(force){if(SV.busy||(!force&&Date.now()-SV.t<60e3))return;SV.busy=true;
  try{SV.d=await rpc('surv_get',{p_token:session?session.token:null});SV.t=Date.now()}catch(e){SV.d=SV.d||{off:1}}SV.busy=false;
  if(ui.tab==='surv'||ui.tab==='matchs'||ui.tab==='bj')renderView()}
function svToday(){const d=SV.d;return d&&!d.off?(d.choix||[]).find(c=>c.jour===d.auj):null}
function survBanner(big){if(!SV.d){setTimeout(()=>svLoad(),0);return ''}const d=SV.d;if(d.off)return '';
  const me=d.moi,tc=svToday(),alive=me&&me.vivant&&d.statut==='ouvert';
  const st=d.statut!=='ouvert'?'Saison terminée · nouvelle saison lundi':!me?(d.peut_rejoindre?'Gratuit · inscriptions ouvertes jusqu\'à mercredi':'Inscriptions fermées · prochaine saison lundi'):!me.vivant?'💀 Éliminé · rejoue lundi':tc?'✅ Ton choix du jour : '+esc(frn(tc.equipe)):'⚠️ Choisis ton équipe du jour !';
  if(!big&&!(alive&&!tc)&&me)return '';
  return '<button class="sv-ban'+(alive&&!tc?' hot':'')+'" data-tab="surv"><i>🧟</i><span><b>Le Survivant</b><small>'+st+'</small></span><em>'+nf(d.cagnotte||0)+' 🪙<small>'+(d.vivants||0)+' en vie</small></em></button>'}
function svMatches(){const d=SV.d,now=Date.now();return FIX&&d?visibleMatches().filter(m=>m.sp==='foot'&&m.day===d.auj&&m.rh&&status(m)!=='annule').sort((a,b)=>compRank(a)-compRank(b)||a.ko-b.ko):[]}
function renderSurv(){if(!SV.d||Date.now()-SV.t>60e3)setTimeout(()=>svLoad(),0);const d=SV.d;
  let h='<div class="sv"><button class="back" data-tab="matchs">← Matchs</button>';
  if(!d)return h+skel('cards',2)+'</div>';
  if(d.off)return h+'<p class="sv-hint">Le Survivant n\'est pas encore activé (il faut lancer <b>supabase-survivant.sql</b> dans Supabase).</p></div>';
  const mon=new Date(d.saison+'T12:00:00');
  h+='<div class="sv-hero"><i>🧟</i><h2>Le Survivant</h2><p>Saison du lundi '+mon.getDate()+' '+['janv.','févr.','mars','avril','mai','juin','juil.','août','sept.','oct.','nov.','déc.'][mon.getMonth()]+'</p>'+
     '<div class="sv-st"><span><b>'+nf(d.cagnotte)+' 🪙</b><small>cagnotte</small></span><span><b>'+d.inscrits+'</b><small>inscrits</small></span><span><b>'+d.vivants+'</b><small>encore en vie</small></span></div></div>';
  const me=d.moi,tc=svToday(),used=new Set((d.choix||[]).filter(c=>c.jour!==d.auj).map(c=>c.equipe));
  if(d.statut!=='ouvert'){h+='<div class="sv-box">🏁 <b>Saison terminée !</b><br>Une nouvelle saison commence lundi. Inscriptions du lundi au mercredi.</div>'}
  else if(!session){h+='<div class="sv-box"><b>Crée ton compte gratuit pour jouer.</b><br><button class="pbtn" data-auth="signup" style="margin-top:10px">Créer mon compte</button></div>'}
  else if(!me){h+=d.peut_rejoindre?'<button class="sv-join" id="svJoin">🧟 Je participe (gratuit)</button>':'<div class="sv-box">Les inscriptions sont fermées pour cette saison (lundi → mercredi). Reviens <b>lundi</b> !</div>'}
  else if(!me.vivant){h+='<div class="sv-box ko">💀 <b>Éliminé</b>'+(me.elimine_le?' le '+fdate(new Date(me.elimine_le+'T12:00:00')):'')+(me.raison==='oubli'?' : pas de choix ce jour-là.':me.raison?' : '+esc(frn(me.raison))+' n\'a pas gagné.':'.')+'<br>Rendez-vous lundi pour une nouvelle saison.</div>'}
  else{const M=svMatches(),now=Date.now();const lock=tc&&new Date(tc.ko).getTime()<=now;
    h+='<div class="sv-sec"><b>🎯 Ton équipe du jour</b><small>'+(tc?(lock?'Match en cours ou terminé : ton choix est bloqué.':'Tu peux changer jusqu\'au coup d\'envoi.'):'Choisis UNE équipe qui va gagner aujourd\'hui. Nul ou défaite = éliminé.')+'</small></div>';
    if(tc&&tc.res==='x')h+='<div class="sv-box ko">💀 '+esc(frn(tc.equipe))+' n\'a pas gagné… Tu seras éliminé ce soir.</div>';
    if(!M.length)h+='<div class="sv-box">Pas de match de foot aujourd\'hui : tu es qualifié d\'office pour demain 🙂</div>';
    else h+='<div class="sv-list">'+M.map(m=>{const started=m.ko<=now,isM=tc&&tc.fid===m.id;
      const btn=(raw,name)=>{const me2=isM&&tc.equipe===raw,u=used.has(raw),dis=started||lock||u;
        return '<button class="sv-t'+(me2?' on':'')+(u?' used':'')+'" '+(dis?'disabled ':'')+'data-svpick="'+esc(m.id)+'" data-sveq="'+esc(raw)+'">'+esc(name)+(u?'<small>déjà utilisée</small>':'')+'</button>'};
      return '<div class="sv-m'+(started?' off':'')+'"><div class="sv-mh">'+m.flag+' '+esc(m.comp)+' · '+(started?'commencé':hhmm(m.ko))+'</div><div class="sv-mt">'+btn(m.rh,m.home)+'<span>vs</span>'+btn(m.ra,m.away)+'</div></div>'}).join('')+'</div>'}
  if(me&&(d.choix||[]).length)h+='<div class="sv-sec"><b>📜 Mon parcours</b></div><div class="sv-hist">'+(d.choix||[]).map(c=>'<div><span>'+fdate(new Date(c.jour+'T12:00:00'))+'</span><b>'+esc(frn(c.equipe))+'</b><small>contre '+esc(frn(c.adv))+'</small><em>'+(c.res==='v'?'✅':c.res==='x'?'❌':c.res==='a'?'↩️':'⏳')+'</em></div>').join('')+'</div>';
  h+='<div class="sv-sec"><b>🧟 Encore en vie</b></div><div class="sv-surv">'+((d.survivants||[]).map(x=>'<span>'+esc(x)+'</span>').join('')||'<small>Personne pour l\'instant</small>')+'</div>';
  if((d.derniers||[]).length)h+='<div class="sv-sec"><b>🏆 Derniers gagnants</b></div><div class="sv-surv">'+d.derniers.map(x=>'<span>'+esc(x.pseudo)+' · +'+nf(x.gain)+' 🪙</span>').join('')+'</div>';
  h+='<div class="sv-rules"><b>Les règles</b><ul><li>Inscription <b>gratuite</b>, du lundi au mercredi.</li><li>Chaque jour, choisis <b>une équipe de foot</b> qui va <b>gagner</b> son match. Nul ou défaite : éliminé.</li><li>Pas de choix un jour où il y a des matchs : éliminé.</li><li>Une équipe ne peut servir <b>qu\'une fois</b> par saison.</li><li>Dimanche soir (ou dès qu\'il ne reste qu\'un survivant), les survivants se partagent la <b>cagnotte</b> : 200 000 🪙 + 20 000 🪙 par inscrit.</li><li>Si tous les survivants tombent le même jour, ils gagnent tous ensemble.</li></ul></div>';
  return h+'</div>'}
document.addEventListener('click',async e=>{const j=e.target.closest('#svJoin'),pk=e.target.closest('[data-svpick]');if(!j&&!pk)return;e.preventDefault();if(!session||SV.busy)return;
  try{SV.busy=true;SV.d=j?await rpc('surv_rejoindre',{p_token:session.token}):await rpc('surv_choisir',{p_token:session.token,p_fid:pk.dataset.svpick,p_equipe:pk.dataset.sveq});SV.t=Date.now();
    if(j){winFx('fx-confetti');toast('🧟 Tu participes au Survivant ! Choisis ton équipe du jour.')}else{toast('✅ Choix enregistré : '+frn(pk.dataset.sveq));track('surv')}}
  catch(err){toast(SV_ERR[err.code]||'Impossible pour l\'instant, réessaie.');if(err.code==='session')logout(ERR.session)}
  SV.busy=false;renderView()});

/* ---- Combiné du jour ---- */
function comboPicks(){const B=boostMatch(),now=Date.now();
  const L=visibleMatches().filter(m=>status(m)==='avenir'&&m.ko>now+20*60e3&&m.ko<now+30*3600e3&&m.sp==='foot'&&Array.isArray(m.o)&&m.o.length===3&&(!B||m.id!==B.m.id))
    .map(m=>{const three=m.o.length===3,fi=three?(m.o[0]<=m.o[2]?0:2):(m.o[0]<=m.o[1]?0:1),opt=three?(fi===0?'1':'2'):(fi===0?'1':'2'),od=oddsOf(m,'1x2',opt);return{m,opt,od}})
    .filter(x=>x.od&&x.od>=1.22&&x.od<=1.9&&getOpt(x.m,'1x2',x.opt)).sort((a,b)=>compRank(a.m)-compRank(b.m)||a.m.ko-b.m.ko).slice(0,12);
  if(L.length<3)return null;const h=hstr(today()+'combo'),out=[],used=new Set();
  for(let i=0;out.length<3&&i<L.length*2;i++){const x=L[(h+i*7)%L.length];if(used.has(x.m.id))continue;used.add(x.m.id);out.push(x)}
  return out.length===3?out:null}
function comboCard(){const P=comboPicks();if(!P)return '';const tot=P.reduce((a,x)=>a*x.od,1),on=P.every(x=>inSlip(x.m.id,'1x2',x.opt));
  return '<div class="cb-card"><div class="cb-h"><b>🧩 Le combiné du jour</b><span>3 favoris choisis pour toi</span></div>'+
    P.map(x=>'<div class="cb-l"><span>'+x.m.flag+' '+esc(x.opt==='1'?x.m.home:x.m.away)+' gagne</span><small>'+esc(x.m.home)+' – '+esc(x.m.away)+' · '+hhmm(x.m.ko)+'</small><b>'+fo(x.od)+'</b></div>').join('')+
    '<button class="cb-b'+(on?' on':'')+'" data-combo="1">'+(on?'✓ Dans le coupon':'Ajouter au coupon')+' · cote <b>'+fo(Math.round(tot*100)/100)+'</b></button></div>'}
function addCombo(){const P=comboPicks();if(!P)return;const on=P.every(x=>inSlip(x.m.id,'1x2',x.opt));
  if(on){ui.slip=ui.slip.filter(s=>!P.some(x=>s.matchId===x.m.id&&s.mk==='1x2'&&s.opt===x.opt))}
  else for(const x of P){ui.slip=ui.slip.filter(s=>!(s.matchId===x.m.id&&s.mk==='1x2'));if(ui.slip.length>=12)break;const s={matchId:x.m.id,mk:'1x2',opt:x.opt};ui.slip.push(s);if(!(selKey(s) in ui.stakes))ui.stakes[selKey(s)]=100}
  if(!on){ui.mode='combi';if(!(+ui.combi>0))ui.combi=1000}renderSlip();renderView();if(!on){$('#aside')&&$('#aside').classList.add('open');toast('🧩 Combiné du jour ajouté : choisis ta mise')}}
document.addEventListener('click',e=>{if(e.target.closest('[data-combo]')){e.preventDefault();addCombo()}});
document.addEventListener('click',e=>{if(e.target.closest('[data-tutoopen]')){e.preventDefault();tutoOpen()}});

/* ---- Tutoriel du premier lancement ---- */
const TUTO=[['⚽','Bienvenue sur PronoClub','Parie <b>gratuitement</b> sur les vrais matchs. Tu reçois <b>20 000 pièces chaque jour</b>, et tu ne mises jamais d\'argent réel.'],
 ['🎫','Comment parier','Touche une <b>cote</b> pour l\'ajouter au coupon, choisis ta mise en pièces et valide. Si tu as raison, tu gagnes des <b>diamants 💎</b> pour la boutique.'],
 ['🏟️','Mon Club','Dans l\'onglet <b>Jeux</b> : crée ton club, ouvre des packs de <b>vrais joueurs</b> et joue toi-même les matchs avec le joystick. La <b>Coupe du week-end</b> t\'attend chaque samedi.'],
 ['🎯','Reviens chaque jour','<b>Missions du jour</b>, combiné du jour, Grille du jour, coffre, roue et série de connexion : plus tu viens, plus tu gagnes.'],
 ['👥','Avec tes potes','Invite tes amis (ils reçoivent des pièces en plus), affrontez-vous dans une <b>ligue</b> et discute pendant les matchs dans le <b>chat du match</b>.']];
function tutoOpen(){if(document.getElementById('tuto'))return;let i=0;const ov=document.createElement('div');ov.id='tuto';ov.className='tuto';
  const draw=()=>{const t=TUTO[i];ov.innerHTML='<div class="tuto-b"><button class="tuto-x" data-tu="skip">Passer</button><div class="tuto-ic">'+t[0]+'</div><h2>'+t[1]+'</h2><p>'+t[2]+'</p><div class="tuto-d">'+TUTO.map((_,k)=>'<i class="'+(k===i?'on':'')+'"></i>').join('')+'</div>'+
    '<div class="tuto-n">'+(i>0?'<button class="alt" data-tu="prev">‹ Retour</button>':'<span></span>')+'<button data-tu="'+(i<TUTO.length-1?'next':'end')+'">'+(i<TUTO.length-1?'Suivant ›':'C\'est parti ! 🚀')+'</button></div></div>'};
  draw();document.body.appendChild(ov);setTimeout(()=>ov.classList.add('in'),20);
  const end=()=>{lsSet('pc_tuto','1');ov.classList.remove('in');setTimeout(()=>ov.remove(),250)};
  ov.addEventListener('click',e=>{const b=e.target.closest('[data-tu]');if(!b)return;const a=b.dataset.tu;if(a==='next'){i++;draw()}else if(a==='prev'){i--;draw()}else end()});
  let x0=null;ov.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});ov.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)<50)return;if(dx<0&&i<TUTO.length-1){i++;draw()}else if(dx>0&&i>0){i--;draw()}},{passive:true})}

/* ---- Tendances : ce que les joueurs ont choisi ---- */
let tendAt=0,tendBusy=false;ui.tend={};
async function loadTend(){if(tendBusy||Date.now()-tendAt<180e3)return;tendBusy=true;tendAt=Date.now();
  try{const ids=visibleMatches().filter(m=>status(m)==='avenir').map(m=>m.id).slice(0,80);if(!ids.length){tendBusy=false;return}
    const r=await rpc('tendances',{p_ids:ids});const T={};for(const x of r||[]){const k=x.m+'|'+x.k;T[k]=T[k]||{};T[k][x.o]=x.n}ui.tend=T;if(ui.tab==='matchs')renderView()}catch(e){}
  tendBusy=false}
function tendPct(mid,mk,opt){const T=ui.tend[mid+'|'+mk];if(!T)return null;const tot=Object.values(T).reduce((a,b)=>a+b,0);if(tot<3)return null;return{p:Math.round(100*(T[opt]||0)/tot),tot}}
function tendBar(m){const k=marketsOf(m)[0];if(!k)return '';const T=ui.tend[m.id+'|'+k.key];if(!T)return '';const tot=Object.values(T).reduce((a,b)=>a+b,0);if(tot<3)return '';
  const o=k.opts(m),best=o.reduce((a,x)=>(T[x.id]||0)>(T[a.id]||0)?x:a,o[0]);
  return '<div class="td-bar"><span>👥 <b>'+Math.round(100*(T[best.id]||0)/tot)+' %</b> des joueurs ont pris <b>'+esc(best.label)+'</b> ('+tot+' joueurs)</span><div>'+o.map((x,i)=>'<i style="width:'+(100*(T[x.id]||0)/tot)+'%" class="c'+i+'"></i>').join('')+'</div></div>'}

/* ---- Duels sur un match ---- */
const DUEL_ERR={pas_amis:'Vous devez être amis.',mise_invalide:'Mise entre 50 et 5 000 pièces.',match_commence:'Le match commence bientôt : trop tard pour un duel.',trop_de_duels:'5 duels en attente maximum.',pas_assez:'Pas assez de pièces.',resync:'Rechargez l\'appli puis réessayez.',plus_dispo:'Ce duel n\'est plus disponible.',soi_meme:'Impossible.'};
let duelSt={m:null,ami:null,choix:null};
function duelOpen(mid){if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour défier vos amis.');return}
  const m=findMatch(mid);if(!m||status(m)!=='avenir')return;duelSt={m:mid,ami:duelSt.m===mid?duelSt.ami:null,choix:duelSt.m===mid?duelSt.choix:null};
  if(!Array.isArray(ui.amis)){loadAmis().then(()=>duelOpen(mid));return}
  const amis=ui.amis.filter(a=>a.statut==='amis'),three=SPORTS[m.sp].three,k=marketsOf(m)[0],opts=k.opts(m);
  if(!amis.length){popup('<div class="pop-ic big">⚔️</div><h3>Pas encore d\'amis</h3><p>Ajoute des amis pour les défier sur un match.</p><div class="pop-btns"><button class="pbtn" data-social="amis" data-tab="chat">🤝 Mes amis</button></div>');return}
  const c=state.coins,q=[100,250,500,1000].filter(v=>v<=c);
  popup('<div class="pop-ic big">⚔️</div><h3>Duel : '+esc(m.home)+' – '+esc(m.away)+'</h3><p>Choisis ton pronostic : ton ami gagne si le résultat est différent. <b>Le gagnant prend les deux mises.</b></p>'+
    '<div class="du-l">1. Ton ami</div><div class="du-f">'+amis.map(a=>'<button class="du-a'+(duelSt.ami===a.pseudo?' on':'')+'" data-duelami="'+esc(a.pseudo)+'">'+pav(a.pseudo,a.deco)+'<span>'+esc(a.pseudo)+'</span></button>').join('')+'</div>'+
    '<div class="du-l">2. Ton pronostic</div><div class="du-c">'+opts.filter(o=>three||o.id!=='N').map(o=>'<button class="du-o'+(duelSt.choix===o.id?' on':'')+'" data-duelchoix="'+o.id+'">'+esc(o.label)+'</button>').join('')+'</div>'+
    '<div class="du-l">3. La mise de chacun</div><div class="gift-q">'+q.map(v=>'<button data-giftq="'+v+'">'+nf(v)+'</button>').join('')+'</div><input id="giftN" class="gift-in" type="number" inputmode="numeric" min="50" max="5000" placeholder="Mise (50 à 5 000)">'+
    '<div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="duelSend">⚔️ Envoyer le défi</button><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>')}
async function duelSend(btn){const m=findMatch(duelSt.m),er=$('#giftErr'),n=Math.floor(+($('#giftN')||{}).value||0);
  if(!m)return;if(!duelSt.ami){er.textContent='Choisis un ami.';return}if(!duelSt.choix){er.textContent='Choisis ton pronostic.';return}
  if(n<50||n>5000){er.textContent='Mise entre 50 et 5 000 pièces.';return}if(n>state.coins){er.textContent='Tu n\'as que '+nf(state.coins)+' pièces.';return}
  const o=marketsOf(m)[0].opts(m).find(x=>x.id===duelSt.choix);btn.disabled=true;btn.textContent='Envoi…';
  try{await pkFlush();const r=await rpc('duel_proposer',{p_token:session.token,p_pseudo:duelSt.ami,p_match:m.id,p_label:m.home+' – '+m.away,p_ko:new Date(m.ko).toISOString(),p_choix:duelSt.choix,p_choix_label:o?o.label:duelSt.choix,p_mise:n});
    if(r&&typeof r.pieces==='number')state.coins=r.pieces;track('duel');save();renderAll();closePop();celebrate('⚔️','Défi envoyé !','<b>'+esc(duelSt.ami)+'</b> doit accepter avant le coup d\'envoi. Sinon ta mise t\'est rendue.');ui.duels=null}
  catch(e){er.textContent=DUEL_ERR[e.code]||(isMissingFn(e)?'Les duels ne sont pas encore activés.':'Envoi impossible, réessayez.');btn.disabled=false;btn.textContent='⚔️ Envoyer le défi'}}
let duelSeen=new Set(),duelBusy=false;
async function loadDuels(pop){if(!session||!synced||duelBusy)return;duelBusy=true;
  try{ui.duels=await rpc('duel_liste',{p_token:session.token})||[];
    if(pop){const inv=ui.duels.find(d=>!d.moi_a&&d.statut==='invite'&&!duelSeen.has(d.id));if(inv){duelSeen.add(inv.id);
      popup('<div class="pop-ic big">⚔️</div><h3>'+esc(inv.adv)+' te défie !</h3><p><b>'+esc(inv.label)+'</b><br>'+esc(inv.adv)+' a pris <b>'+esc(inv.choix_label)+'</b>. Tu gagnes si c\'est un autre résultat.<br>Mise : <b>'+nf(inv.mise)+' pièces</b> chacun · le gagnant remporte <b>'+nf(inv.mise*2)+'</b>.</p><div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" data-duelok="'+inv.id+'" data-mise="'+inv.mise+'">Accepter</button><button class="pbtn ghost2" data-duelno="'+inv.id+'">Refuser</button></div>')}}
    if(ui.tab==='chat'&&ui.social==='amis'&&!document.querySelector('#view input:focus'))renderView()}
  catch(e){if(isMissingFn(e))ui.duels='off'}
  duelBusy=false}
async function duelAnswer(id,ok,mise,btn){const er=$('#giftErr');if(ok&&mise>state.coins){if(er)er.textContent='Il te faut '+nf(mise)+' pièces.';return}
  if(btn)btn.disabled=true;try{if(ok)await pkFlush();const r=await rpc('duel_repondre',{p_token:session.token,p_id:id,p_ok:ok});if(r&&typeof r.pieces==='number'){state.coins=r.pieces;save();renderAll()}closePop();toast(ok?'⚔️ Duel accepté !':'Duel refusé');loadDuels()}
  catch(e){if(er)er.textContent=DUEL_ERR[e.code]||'Impossible, réessayez.';if(btn)btn.disabled=false}}
function duelsHtml(){const D=ui.duels;if(D==='off'||!Array.isArray(D)||!D.length)return '';
  const st=d=>d.statut==='invite'?(d.moi_a?'<button class="fl-act" data-duelcancel="'+d.id+'">Annuler</button>':'<button class="fl-act ok" data-duelok="'+d.id+'" data-mise="'+d.mise+'">Accepter</button><button class="fl-act" data-duelno="'+d.id+'">Refuser</button>')
    :d.statut==='accepte'?'<span class="du-s">⏳ En cours</span>':d.statut==='gagne_a'?(d.moi_a?'<span class="du-s w">🏆 Gagné</span>':'<span class="du-s l">Perdu</span>'):d.statut==='gagne_b'?(d.moi_a?'<span class="du-s l">Perdu</span>':'<span class="du-s w">🏆 Gagné</span>'):'<span class="du-s">'+({refuse:'Refusé',annule:'Annulé',expire:'Expiré',rembourse:'Remboursé'}[d.statut]||'')+'</span>';
  return '<h3 class="day">⚔️ Duels</h3><div class="am-list du-list">'+D.map(d=>'<div class="du-r"><div><b>'+esc(d.label)+'</b><small>vs '+esc(d.adv)+' · '+nf(d.mise)+' 🪙 · '+(d.moi_a?'tu as pris':esc(d.adv)+' a pris')+' « '+esc(d.choix_label)+' »'+(d.score?' · '+esc(d.score):'')+'</small></div>'+st(d)+'</div>').join('')+'</div>'}

/* ---- Récompenses serveur : duels, saisons, tournoi ---- */
let moreBusy=false;
async function claimMore(){if(!session||!synced||moreBusy)return;moreBusy=true;
  const go=async(fn,cb)=>{try{const r=await rpc(fn,{p_token:session.token});if(Array.isArray(r)&&r.length)cb(r)}catch(e){}};
  await go('duel_encaisser',r=>{let t=0;for(const x of r){t+=x.gain||0;if(/gagne/.test(x.statut)){track('duelwin');celebrate('⚔️','Duel gagné !','Tu as battu <b>'+esc(x.adv)+'</b> : <b>+'+nf(x.gain)+' pièces</b> !')}}state.coins+=t;save();renderAll()});
  await go('saison_recevoir',r=>{let t=0;for(const x of r){t+=x.montant||0;if(x.rang===1&&!state.owned.includes('t_saison')){state.owned.push('t_saison');state.title='Champion de saison'}
    celebrate('🏆',saisonNom(x.mois)+' terminée !','Tu finis <b>'+(x.rang===1?'1er':x.rang+'e')+'</b> : <b>+'+nf(x.montant)+' pièces</b>'+(x.rang===1?' et le titre « Champion de saison » !':' !'))}state.coins+=t;save();renderAll()});
  await go('tournoi_recevoir',r=>{let t=0;for(const x of r){t+=x.montant||0;celebrate('♠️','Tournoi du dimanche','Tu finis <b>'+(x.rang===1?'1er':x.rang+'e')+'</b> : <b>+'+nf(x.montant)+' pièces</b> !')}state.coins+=t;save();renderAll()});
  loadDuels(true);moreBusy=false}

/* ---- Tournoi poker du dimanche (carte dans les jeux) ---- */
let tourAt=0;
async function loadTournoi(){if(Date.now()-tourAt<60e3)return;tourAt=Date.now();try{ui.tournoi=await rpc('tournoi_classement',{})||[]}catch(e){ui.tournoi=isMissingFn(e)?'off':null}if(ui.tab==='bj'&&!ui.gmOpen)renderView()}
function tournoiCard(){if(ui.tournoi===undefined){ui.tournoi=null;setTimeout(loadTournoi,0)}
  const T=ui.tournoi;if(T==='off')return '';const d=new Date(),sun=d.getDay()===0;const nx=new Date(d.getFullYear(),d.getMonth(),d.getDate()+((7-d.getDay())%7));
  const rows=Array.isArray(T)&&T.length?'<div class="to-l">'+T.slice(0,5).map((r,i)=>'<div class="to-r" data-prof="'+esc(r.pseudo)+'"><span>'+(i<3?['🥇','🥈','🥉'][i]:i+1)+'</span>'+pav(r.pseudo,r.deco)+'<b>'+esc(r.pseudo)+'</b><em>'+r.v+' victoire'+(r.v>1?'s':'')+'</em></div>').join('')+'</div>':'';
  return '<div class="to-card"><div class="to-h"><b>♠️ Tournoi poker du dimanche</b><span>'+(sun?'🔴 En cours · fin dans '+leftTxt(new Date(d.getFullYear(),d.getMonth(),d.getDate(),23,59,59)-d):'Prochain : dimanche '+nx.getDate()+' '+MOIS[nx.getMonth()])+'</span></div>'+
    '<p>Le dimanche, chaque partie de poker gagnée contre un ami compte. Les 3 joueurs avec le plus de victoires gagnent <b>200 000</b>, <b>100 000</b> et <b>60 000 pièces</b>.</p>'+rows+
    '<button class="pbtn" data-game="po">♠️ Défier un ami au poker</button></div>'}

/* ---- Page Progression ---- */
function renderProg(){
  if(!session)return pageHero('ph-league','🎯','Progression','Niveaux, missions et badges.')+'<div class="empty">Connectez-vous pour gagner de l\'XP et des badges.<br><button class="btn" data-auth="signup" style="margin-top:10px">Créer mon compte</button></div>';
  const I=lvInfo(state.xp),M=missWeek(),L=missList(),bd=state.badges||[];
  const now=new Date(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()+((8-(now.getDay()||7))%7||7));
  return '<div class="pg-lv"><div class="pg-lvn"><small>Niveau</small><b>'+I.L+'</b></div><div class="pg-lvb"><div class="pg-lvt"><b>'+pname(session.pseudo,myDeco())+'</b><span>'+nf(I.cur)+' / '+nf(I.need)+' XP</span></div><div class="inv-bar"><i style="width:'+(100*I.cur/I.need)+'%"></i></div><small>Niveau '+(I.L+1)+' : '+rwTxt(lvRw(I.L+1))+(evVal('xp')>1?' · ⚡ XP ×2 en ce moment':'')+'</small></div></div>'+
   dmHtml()+'<div class="pg-sec"><div class="pg-h"><b>🎯 Missions de la semaine</b><span>Nouvelles missions dans '+leftTxt(mon-now)+'</span></div>'+L.map(m=>{const p=Math.min(M.p[m.id]||0,m.n),done=p>=m.n,got=M.c.includes(m.id);
     return '<div class="ms'+(got?' got':done?' done':'')+'"><i>'+m.ic+'</i><div><b>'+m.t+'</b><div class="inv-bar s"><i style="width:'+(100*p/m.n)+'%"></i></div><small>'+p+' / '+m.n+' · '+rwTxt(m.rw)+' + '+XPV.mission+' XP</small></div>'+(got?'<em>✓</em>':done?'<button class="ms-b" data-mission="'+m.id+'">Récupérer</button>':'')+'</div>'}).join('')+'</div>'+
   '<div class="pg-sec"><div class="pg-h"><b>🏅 Badges</b><span>'+bd.length+' / '+BADGES.length+'</span></div><div class="bd-g">'+BADGES.map(b=>'<div class="bd'+(bd.includes(b.id)?' on':'')+'" title="'+esc(b.d)+'"><i>'+b.ic+'</i><b>'+b.n+'</b><small>'+b.d+'</small></div>').join('')+'</div></div>'+
   '<div class="pg-sec"><div class="pg-h"><b>⚡ Comment gagner de l\'XP</b></div><p class="pg-p">Pari placé +10 · pari gagné +25 (+25 si cote ≥ 3) · partie de mini-jeu +3 (+3 si gagnée) · poker gagné +40 · coffre, roue +10 · calendrier +15 · duel +20 · ami +20 · partage +15 · mission +50.<br>Le week-end, l\'XP est doublée !</p></div>'}
function lvBadgesHtml(lv,g){const B=(g||[]).map(id=>BADGES.find(b=>b.id===id)).filter(Boolean);if(!lv&&!B.length)return '';
  return '<div class="pf-sec pf-lb">'+(lv?'<div class="pf-lvc">⭐ Niveau <b>'+lv+'</b></div>':'')+(B.length?'<div class="pf-bd">'+B.map(b=>'<span title="'+esc(b.n+' : '+b.d)+'">'+b.ic+'</span>').join('')+'</div><small>'+B.length+' badge'+(B.length>1?'s':'')+'</small>':'')+'</div>'}

/* ---------- Coffre du jour ---------- */
const CHEST=[{w:20,k:'coins',v:4000,ic:'🪙',t:'4 000 pièces'},{w:15,k:'coins',v:6000,ic:'🪙',t:'6 000 pièces'},{w:10,k:'coins',v:10000,ic:'💰',t:'10 000 pièces'},
  {w:15,k:'dia',v:200,ic:'💎',t:'200 diamants'},{w:10,k:'dia',v:500,ic:'💎',t:'500 diamants'},{w:12,k:'inv',v:'boost',ic:'🚀',t:'1 Boost de cote +10 %'},
  {w:8,k:'inv',v:'shield',ic:'🛡️',t:'1 Assurance'},{w:6,k:'coins',v:20000,ic:'💰',t:'20 000 pièces'},{w:3,k:'dia',v:1500,ic:'💎',t:'1 500 diamants'},{w:1,k:'coins',v:100000,ic:'👑',t:'JACKPOT : 100 000 pièces',jp:true}];
const chestReady=()=>!!session&&(!state.chest||state.chest.day!==today()||((state.inv&&state.inv.chestx)||0)>0);
function chestDraw(){const T=CHEST.reduce((a,x)=>a+x.w,0);let r=bjRand(T);for(const x of CHEST){if(r<x.w)return x;r-=x.w}return CHEST[0]}
function chestHtml(){return '<button class="chest" id="chest" data-chestgo="1" aria-label="Ouvrir le coffre"><span class="ch-rays"></span><span class="ch-lid"><i></i></span><span class="ch-body"><i></i><b></b></span></button>'}
function openChest(){
  if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour ouvrir votre coffre du jour.');return}
  const V=$('#chestView');V.classList.add('open');
  if(!chestReady()){const c=state.chest||{},x=CHEST[c.i]||null;
    V.innerHTML='<div class="chv-in"><button class="chv-x" data-chestclose="1">×</button><h2>Coffre du jour</h2><div class="chest open done">'+'<div class="ch-rays"></div><div class="ch-lid"><i></i></div><div class="ch-body"><i></i><b></b></div></div>'+
      (x?'<p class="chv-got">Aujourd\'hui : <b>'+x.ic+' '+x.t+'</b></p>':'')+'<p class="chv-sub">Ton prochain coffre arrive dans <b>'+untilMidnight()+'</b>.</p><button class="bj-deal" data-chestclose="1">À demain !</button></div>';return}
  V.innerHTML='<div class="chv-in"><button class="chv-x" data-chestclose="1">×</button><h2>Coffre du jour</h2><p class="chv-sub">Pièces, diamants, boost… ou le jackpot ! Touche le coffre pour l\'ouvrir.</p>'+chestHtml()+'<div id="chestRes"></div><button class="bj-deal" id="chestBtn" data-chestgo="1">Ouvrir le coffre</button></div>'}
let chestBusy=false;
function chestGo(){
  if(chestBusy||!chestReady())return;chestBusy=true;
  const x=chestDraw(),i=CHEST.indexOf(x);
  if(state.chest&&state.chest.day===today())state.inv.chestx=Math.max(0,(state.inv.chestx||0)-1);
  state.chest={day:today(),i};
  const mul=evVal('chest');if(x.k==='coins')state.coins+=x.v*mul;else if(x.k==='dia')state.diamonds+=x.v*mul;else state.inv[x.v]=(state.inv[x.v]||0)+mul;
  track('chest');if(x.jp)unlockBadge('jackpot');
  save();
  const C=$('#chest'),B=$('#chestBtn');if(B){B.disabled=true;B.textContent='…'}
  if(C)C.classList.add('shake');bjSnd('chip');for(let k=0;k<6;k++)setTimeout(()=>bjSnd('tick'),k*150);
  setTimeout(()=>{if(C){C.classList.remove('shake');C.classList.add('open')}bjSnd(x.jp?'bj':'win');winFx(x.jp?'fx-gold':'fx-confetti');
    const R=$('#chestRes');if(R)R.innerHTML='<div class="chv-rew'+(x.jp?' jp':'')+'"><i>'+x.ic+'</i><b>'+x.t+(evVal('chest')>1?' ×2 ⚡':'')+'</b><span>'+(x.k==='coins'?'Ajoutées à tes pièces':x.k==='dia'?'Ajoutés à tes diamants':'Disponible dans ton coupon')+'</span></div>';
    if(B){B.disabled=false;B.textContent='Super !';B.removeAttribute('data-chestgo');B.setAttribute('data-chestclose','1')}
    chestBusy=false;renderAll()},1000)}
function closeChest(){if(chestBusy)return;$('#chestView').classList.remove('open');renderAll()}
function chestBanner(){if(!chestReady())return '';return '<button class="ch-ban" data-chest="1"><span class="ch-ic">🧰</span><span class="ib-t"><b>Ton coffre du jour est prêt !</b><span>Pièces, diamants, boost ou jackpot…</span></span><em>Ouvrir</em></button>'}
function invBanner(){if(!session||(ui.filleuls||0)>=INV_GOAL)return '';const n=ui.filleuls||0;
  return '<button class="inv-ban" data-invite="1"><span class="ib-ava">'+pav(session.pseudo,{f:'fr-amb'})+'</span><span class="ib-t"><b>Invite '+INV_GOAL+' amis, gagne un cadre exclusif</b><span class="ib-bar"><i style="width:'+(n/INV_GOAL*100)+'%"></i></span></span><em>'+n+'/'+INV_GOAL+'</em></button>'}
function renderInvite(){
  const n=session?(ui.filleuls||0):0,done=n>=INV_GOAL,me=session?session.pseudo:'Toi';
  const slots=[0,1,2].map(i=>'<div class="inv-slot'+(i<n?' on':'')+'">'+(i<n?'✓':'<span>'+(i+1)+'</span>')+'</div>').join('<i class="inv-link'+(n>0?' on':'')+'"></i>');
  const pct=Math.min(100,n/INV_GOAL*100),pct2=Math.min(100,n/INV_GOAL2*100);
  const link=session?inviteUrl():'';
  return '<div class="inv">'+
   '<div class="inv-hero"><div class="inv-ava">'+pav(me,{f:'fr-amb'})+'</div><h2>Invite '+INV_GOAL+' amis,<br>gagne un cadre exclusif</h2><p>Le <b>Cadre Ambassadeur</b> ne s\'achète pas : seuls ceux qui font grandir le club l\'ont.</p></div>'+
   '<div class="inv-card"><div class="inv-count"><b>'+Math.min(n,INV_GOAL)+'</b><span>/ '+INV_GOAL+' amis actifs</span></div>'+
     '<div class="inv-slots">'+slots+'</div><div class="inv-bar"><i style="width:'+pct+'%"></i></div>'+
     '<p class="inv-st">'+(done?'🎉 Cadre Ambassadeur débloqué ! Il est dans ton profil.':n===INV_GOAL-1?'Plus qu\'<b>1 ami</b> pour débloquer ton cadre !':'Encore <b>'+(INV_GOAL-n)+' amis</b> pour débloquer ton cadre.')+'</p></div>'+
   (session?'<div class="inv-share"><div class="linkbox">'+esc(link)+'</div><div class="inv-btns"><button class="pbtn" data-sharetxt="'+esc('Viens parier gratuitement avec moi sur PronoClub ⚽🏀🎾 20 000 pièces par jour, et '+nf(PARRAIN_BONUS)+' pièces offertes avec mon lien !')+'" data-shareurl="'+esc(link)+'">📤 Partager mon lien</button><a class="pbtn wa" href="https://wa.me/?text='+encodeURIComponent('Viens parier gratuitement avec moi sur PronoClub ⚽ '+nf(PARRAIN_BONUS)+' pièces offertes avec mon lien : '+link)+'" target="_blank" rel="noopener">WhatsApp</a><button class="pbtn ghost2" data-copy="'+esc(link)+'">📋 Copier</button></div></div>'
     :'<div class="inv-share"><button class="pbtn" data-auth="signup">Créer mon compte pour inviter</button></div>')+
   '<div class="inv-rew"><h3>Tes récompenses</h3>'+
     '<div class="inv-r'+(n>=1?' ok':'')+'"><i>🪙</i><div><b>Chaque ami actif</b><span>+'+nf(PARRAIN_C)+' pièces et +'+nf(PARRAIN_D)+' 💎 pour toi dès ses 3 premiers paris · +'+nf(PARRAIN_BONUS)+' pièces pour lui dès l\'inscription</span></div><em>'+(n>=1?'✓ '+n:'')+'</em></div>'+
     '<div class="inv-r'+(n>=INV_GOAL?' ok':'')+'"><i>'+pav(me,{f:'fr-amb'})+'</i><div><b>'+INV_GOAL+' amis : Cadre Ambassadeur</b><span>Cadre animé exclusif, visible par tous</span></div><em>'+(n>=INV_GOAL?'✓':Math.min(n,INV_GOAL)+'/'+INV_GOAL)+'</em></div>'+
     '<div class="inv-r'+(n>=INV_GOAL2?' ok':'')+'"><i>👑</i><div><b>'+INV_GOAL2+' amis : Titre « Ambassadeur »</b><span>Affiché à côté de ton pseudo</span><div class="inv-bar s"><i style="width:'+pct2+'%"></i></div></div><em>'+(n>=INV_GOAL2?'✓':n+'/'+INV_GOAL2)+'</em></div>'+
     '<div class="inv-r'+(n>=INV_GOAL3?' ok':'')+'"><i>🏆</i><div><b>'+INV_GOAL3+' amis : Titre « Légende du club »</b><span>Le titre le plus rare du jeu</span><div class="inv-bar s"><i style="width:'+Math.min(100,n/INV_GOAL3*100)+'%"></i></div></div><em>'+(n>=INV_GOAL3?'✓':n+'/'+INV_GOAL3)+'</em></div></div>'+
   '<div class="inv-how"><h3>Comment ça marche ?</h3><ol><li>Partage ton lien à tes amis (WhatsApp, Snap, Insta…).</li><li>Ils créent leur compte gratuit en ouvrant ton lien.</li><li>Dès qu\'un ami a placé ses <b>3 premiers paris</b>, il compte comme ami actif : le compteur avance et tes récompenses arrivent automatiquement.</li></ol></div>'+
  '</div>'}
function shareLigue(code,nom){
  const url=SITE()+'?l='+code+(session?'&p='+encodeURIComponent(session.pseudo):'');
  sharePopup('👥','Inviter dans « '+esc(nom)+' »','Vos amis rejoignent la ligue en ouvrant ce lien (ou avec le code <b>'+code+'</b> dans l\'onglet Social → Ligues).',
    'Rejoins ma ligue « '+nom+' » sur PronoClub et viens me battre ! Code : '+code,url);
}

/* ---------- Notifications ---------- */
const NPREFS=[['surv','🧟','Le Survivant','Rappel pour choisir ton équipe, résultats, gains'],['paris','🏁','Résultats de mes paris','Quand tous les matchs d\'un pari sont terminés'],['retour','🎁','Cadeaux de retour','Des pièces offertes si tu n\'es pas venu depuis 24 h ou plus'],['defi','🎯','Défi du jour','Le nouveau défi, vers 11 h'],['serie','🔥','Série en danger','Le soir, si vous n\'êtes pas encore venu'],['social','👥','Amis et ligues','Parrainage réussi, ligues, @mentions dans le chat'],['equipes','❤️','Mes équipes','1 h avant leurs matchs, et le résultat à la fin'],['debut','⏰','Mes matchs commencent','15 min avant le début des matchs de tes paris'],['direct','⚽','Mes paris en direct','Quand un but rend ton pari gagnant ou le met en danger']];
const NPROPRIO=[['proprio_comptes','👤','Nouveaux joueurs','Chaque nouveau compte créé'],['proprio_chat','💬','Messages du chat','Tous les messages, pour surveiller le salon']];
const isStandalone=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}};
function notifSupport(){return 'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window}
function notifOn(){return session&&lsGet('pc_notif')===session.pseudo&&notifSupport()&&Notification.permission==='granted'}
function b64u(k){const p='='.repeat((4-k.length%4)%4),b=atob((k+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(b,c=>c.charCodeAt(0))}
const tmo=(p,ms,msg)=>Promise.race([p,new Promise((_,ko)=>setTimeout(()=>ko(new Error(msg||'delai')),ms))]);
async function swReg(){const r=await Promise.race([navigator.serviceWorker.ready,new Promise(x=>setTimeout(()=>x(null),6000))]);if(!r)throw new Error('sw');return r}
async function openNotifs(){
  closeAuth();
  if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour recevoir des notifications.');return}
  if(!notifSupport()){
    if(isIOS&&!isStandalone())popup('<div class="pop-ic big">📲</div><h3>D\'abord, installez l\'appli</h3><p>Sur iPhone, les notifications marchent seulement avec l\'appli installée :<br>1. Touchez <b>Partager</b> (le carré avec la flèche) en bas de Safari.<br>2. Choisissez <b>« Sur l\'écran d\'accueil »</b>.<br>3. Ouvrez PronoClub <b>depuis la nouvelle icône</b>, puis revenez ici.</p><div class="pop-btns"><button class="pbtn" data-popclose="1">Compris</button></div>');
    else popup('<div class="pop-ic big">🔕</div><h3>Pas disponible ici</h3><p>Ce navigateur ne permet pas les notifications. Essayez avec Chrome, Firefox ou Edge (ou Safari sur iPhone, avec l\'appli installée).</p><div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>');
    return}
  ui.notif={loading:true};renderNotifPop();
  let sub=null,st=null;
  try{const reg=await swReg();sub=await tmo(reg.pushManager.getSubscription(),5000)}catch(e){}
  try{st=await tmo(rpc('notif_etat',{p_token:session.token,p_endpoint:sub?sub.endpoint:''}),10000)}
  catch(e){ui.notif={off:true};renderNotifPop();return}
  // déjà autorisé sur le téléphone mais pas (ou plus) abonné : on l'abonne tout seul, sans rien redemander
  if(Notification.permission==='granted'&&!(sub&&st&&st.abonne)&&lsGet('pc_notif_off')!==session.pseudo){
    await notifResync(true);
    try{const reg=await swReg();sub=await tmo(reg.pushManager.getSubscription(),5000);st=await tmo(rpc('notif_etat',{p_token:session.token,p_endpoint:sub?sub.endpoint:''}),10000)}catch(e){}
  }
  const def={};NPREFS.forEach(x=>def[x[0]]=true);if(st&&st.proprio)NPROPRIO.forEach(x=>def[x[0]]=true);
  const on=!!(sub&&st&&st.abonne&&Notification.permission==='granted');
  if(on)lsSet('pc_notif',session.pseudo);else if(lsGet('pc_notif')===session.pseudo)lsSet('pc_notif',null);
  ui.notif={sub,on,proprio:!!(st&&st.proprio),prefs:Object.assign(def,(st&&st.prefs)||{})};
  renderNotifPop();
}
function renderNotifPop(){
  const N=ui.notif||{};let h='<div class="pop-ic big">🔔</div><h3>Notifications</h3>';
  if(N.loading)h+=skel('rows',3);
  else if(N.off)h+='<p>Les notifications ne sont pas encore activées sur le serveur. Il faut terminer la mise en place dans Supabase.</p><div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>';
  else{
    const row=x=>'<label class="nrow"><span class="ni">'+x[1]+'</span><span class="nt"><b>'+x[2]+'</b><small>'+x[3]+'</small></span><input type="checkbox" class="sw" data-npref="'+x[0]+'"'+(N.prefs[x[0]]?' checked':'')+'></label>';
    h+='<p>'+(N.on?'✅ Activées sur ce téléphone. Choisissez ce que vous voulez recevoir :':'Soyez prévenu même quand l\'appli est fermée. Choisissez ce que vous voulez recevoir :')+'</p>'+
      '<div class="nlist">'+NPREFS.map(row).join('')+'<p class="ncalm">🌙 Jamais la nuit (de 23 h à 8 h) et 10 notifications par jour au maximum.</p>'+(N.proprio?'<div class="nsec">👑 Propriétaire du site</div>'+NPROPRIO.map(row).join(''):'')+'</div>'+
      (Notification.permission==='denied'?'<p class="nwarn">Les notifications sont bloquées pour ce site. Autorisez-les dans les réglages du navigateur (le cadenas à côté de l\'adresse), puis réessayez.</p>':'')+
      '<div class="pop-btns">'+(N.on?'<button class="pbtn ghost2" id="notifOff">Désactiver sur ce téléphone</button><button class="pbtn" id="notifTest">Tester</button>':'<button class="pbtn" id="notifOnBtn">🔔 Activer les notifications</button>')+'</div>';
  }
  const M=$('#popModal');
  if(M.classList.contains('open')&&$('#popBox').querySelector('.nbox')){$('#popBox .nbox').innerHTML=h;return}
  popQ.length=0;M.classList.remove('open');popup('<div class="nbox">'+h+'</div>');
}
async function notifResync(force){
  // Réenregistre en silence ce téléphone sur le serveur s'il a la permission mais n'y est plus abonné
  try{
    if(!session||!notifSupport()||Notification.permission!=='granted')return;
    const reg=await swReg();let sub=await tmo(reg.pushManager.getSubscription(),5000);
    if(lsGet('pc_notif_off')===session.pseudo)return; // le joueur a coupé les notifications dans l'appli
    const key=await rpc('notif_cle',{});if(!key)return;
    const k=b64u(key);
    if(sub&&sub.options&&sub.options.applicationServerKey){const a=new Uint8Array(sub.options.applicationServerKey);if(a.length!==k.length||a.some((x,i)=>x!==k[i])){await sub.unsubscribe();sub=null}}
    if(!sub)sub=await tmo(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k}),20000);
    const st=await rpc('notif_etat',{p_token:session.token,p_endpoint:sub.endpoint});
    if(st&&st.abonne){lsSet('pc_notif',session.pseudo);return}
    let prefs=null;try{prefs=JSON.parse(lsGet('pc_nprefs')||'null')}catch(_){}
    if(!prefs){prefs={};NPREFS.forEach(x=>prefs[x[0]]=true)}
    await rpc('notif_abonner',{p_token:session.token,p_sub:sub.toJSON(),p_prefs:prefs});
    lsSet('pc_notif',session.pseudo);
  }catch(e){}
}
setTimeout(()=>{if(session)notifResync()},5000);
function notifAsk(){
  // Une seule fois par joueur et par téléphone : proposer d'activer les notifications
  try{
    if(!session||!notifSupport()||Notification.permission!=='default')return;
    if(!(state.bets||[]).length)return;
    const k='pc_nask1_'+session.pseudo.toLowerCase();if(lsGet(k))return;lsSet(k,'1');
    popup('<div class="pop-ic big">🔔</div><h3>Active les notifications</h3><p>Sois prévenu quand <b>tes paris sont gagnés</b>, quand le <b>défi du jour</b> est disponible et quand ton équipe joue, même appli fermée.</p><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Plus tard</button><button class="pbtn" id="notifAskBtn">🔔 Activer</button></div>');
  }catch(e){}
}
setTimeout(notifAsk,7000);
async function notifSave(){
  const N=ui.notif;if(!N||!N.sub)return;
  lsSet('pc_nprefs',JSON.stringify(N.prefs));
  try{await rpc('notif_abonner',{p_token:session.token,p_sub:N.sub.toJSON(),p_prefs:N.prefs})}catch(e){toast('Réglage non enregistré, réessayez')}
}
function notifHelp(titre){
  // Explique comment autoriser les notifications depuis les réglages, selon l'appareil
  const app=isStandalone(),and=/android/i.test(navigator.userAgent);
  const steps=isIOS?'1. Ouvre les <b>Réglages</b> de l\'iPhone.<br>2. Touche <b>Notifications</b>, puis <b>PronoClub</b>.<br>3. Active <b>Autoriser les notifications</b>.<br>4. Reviens dans l\'appli et touche à nouveau « Activer ».'
    :and&&app?'Sur certains téléphones, la demande ne peut pas s\'afficher dans l\'appli. Le plus simple : <b>active-les une fois depuis Chrome</b>, ça marchera ensuite aussi dans l\'appli.<br><br>1. Touche le bouton ci-dessous : PronoClub s\'ouvre dans Chrome.<br>2. Touche <b>« Activer »</b>, puis <b>Autoriser</b> (ou la petite cloche 🔔 en haut, à côté de l\'adresse).<br>3. Reviens dans l\'appli : c\'est activé.'
    :and?'1. Touche le <b>cadenas</b> (ou les réglages) à gauche de l\'adresse du site.<br>2. Touche <b>Autorisations</b> puis <b>Notifications</b> → <b>Autoriser</b>.<br>3. Recharge la page et touche à nouveau « Activer ».'
    :'1. Clique sur le <b>cadenas</b> (ou la cloche barrée 🔔) à gauche de l\'adresse du site.<br>2. Mets <b>Notifications</b> sur <b>Autoriser</b>.<br>3. Recharge la page et clique à nouveau sur « Activer ».';
  popQ.length=0;$('#popModal').classList.remove('open');
  const diag='Code : '+(typeof Notification!=='undefined'?Notification.permission:'?')+' · '+(app?'appli':'navigateur')+' · '+(isIOS?'iOS':and?'Android':'autre');
  popup('<div class="pop-ic big">🔔</div><h3>'+(titre||'Autorise les notifications')+'</h3><p style="text-align:left">'+steps+'</p><div class="pop-btns">'+(and&&app?'<button class="pbtn ghost2" data-popclose="1">Plus tard</button><a class="pbtn" href="intent://prono-club.fr/?notif#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fprono-club.fr%2F%3Fnotif;end">🌐 Ouvrir dans Chrome</a>':'<button class="pbtn" data-popclose="1">OK</button>')+'</div><p style="font-size:10.5px;opacity:.55;margin-top:10px">'+diag+'</p>');
}
async function notifActiver(){
  const btn=$('#notifOnBtn')||$('#notifAskBtn');if(btn){btn.disabled=true;btn.textContent='⏳ Activation…'}
  try{
    // Chrome peut afficher la demande en tout petit (icône de cloche dans la barre d'adresse) : on aide le joueur
    const hint=setTimeout(()=>toast(isStandalone()?'👆 Une fenêtre du téléphone doit s\'ouvrir : touche « Autoriser »':'👆 Autorise les notifications : regarde en haut de l\'écran ou touche la petite cloche 🔔 dans la barre d\'adresse'),5000);
    let perm;try{perm=await tmo(Notification.requestPermission(),25000,'perm')}finally{clearTimeout(hint)}
    if(perm!=='granted'){if(btn){btn.disabled=false;btn.textContent='🔔 Activer'}notifHelp(perm==='denied'?'Les notifications sont bloquées':'Autorise les notifications');return}
    const key=await tmo(rpc('notif_cle',{}),10000);
    if(!key){toast('Le serveur de notifications n\'est pas encore prêt. Réessayez dans 2 minutes.');renderNotifPop();return}
    const reg=await swReg();
    let sub=await tmo(reg.pushManager.getSubscription(),5000);
    if(!sub)sub=await tmo(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(key)}),20000,'push');
    ui.notif.sub=sub;
    lsSet('pc_nprefs',JSON.stringify(ui.notif.prefs));
    const r=await tmo(rpc('notif_abonner',{p_token:session.token,p_sub:sub.toJSON(),p_prefs:ui.notif.prefs}),15000);
    ui.notif.on=true;lsSet('pc_notif',session.pseudo);lsSet('pc_notif_off',null);
    if(r&&r.proprio&&!ui.notif.proprio){ui.notif.proprio=true;NPROPRIO.forEach(x=>ui.notif.prefs[x[0]]=true);notifSave()}
    renderNotifPop();renderView();
    reg.showNotification('🔔 Notifications activées',{body:'Vous serez prévenu des résultats de vos paris et des défis du jour.',icon:'icons/icon-192.png',badge:'icons/favicon.png'});
  }catch(e){const m=String(e&&e.message||'');
    if(m==='push'){popQ.length=0;$('#popModal').classList.remove('open')}
    if(m==='push')popup('<div class="pop-ic big">📡</div><h3>Le navigateur ne répond pas</h3><p>Le service de notifications de ce navigateur ne répond pas. Essaie avec <b>Google Chrome</b> (ou Safari sur iPhone, avec l\'appli installée). Sur Brave ou Opera, active d\'abord les « services Google pour la messagerie push » dans les réglages.</p><div class="pop-btns"><button class="pbtn" data-popclose="1">OK</button></div>');
    else if(m==='perm')notifHelp('La demande ne s\'est pas affichée');
    else toast(m==='sw'?'L\'appli n\'est pas encore prête, recharge la page et réessaie':'Activation impossible, réessaie dans un instant');
    if(ui.notif)ui.notif.loading=false;if(m!=='push'&&m!=='perm')renderNotifPop()}
}
async function notifDesactiver(){
  const N=ui.notif;
  try{if(N.sub){await rpc('notif_desabonner',{p_token:session.token,p_endpoint:N.sub.endpoint});await N.sub.unsubscribe()}}catch(e){}
  ui.notif.on=false;ui.notif.sub=null;lsSet('pc_notif',null);lsSet('pc_notif_off',session.pseudo);renderNotifPop();renderView();toast('🔕 Notifications désactivées');
}
async function notifUnlinkOnLogout(tok){
  try{if(!notifSupport()||!tok)return;const reg=await swReg();const sub=await reg.pushManager.getSubscription();
    if(sub)await rpc('notif_desabonner',{p_token:tok,p_endpoint:sub.endpoint})}catch(e){}
  lsSet('pc_notif',null);
}

/* ---------- Image du coupon à partager ---------- */
function rr(x,X,Y,W,H,R){x.beginPath();x.moveTo(X+R,Y);x.arcTo(X+W,Y,X+W,Y+H,R);x.arcTo(X+W,Y+H,X,Y+H,R);x.arcTo(X,Y+H,X,Y,R);x.arcTo(X,Y,X+W,Y,R);x.closePath()}
function fitT(x,t,w){t=String(t);if(x.measureText(t).width<=w)return t;while(t.length>1&&x.measureText(t+'…').width>w)t=t.slice(0,-1);return t+'…'}
function betImage(b){
  const W=1080,sels=b.sels.slice(0,6),rowH=132,cardH=60+sels.length*rowH+(b.sels.length>6?50:0)+170,H=Math.max(1350,360+cardH+260);
  const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#ff1f3d');g.addColorStop(.5,'#d4148f');g.addColorStop(1,'#4a1fd0');x.fillStyle=g;x.fillRect(0,0,W,H);
  x.globalAlpha=.13;x.fillStyle='#fff';x.beginPath();x.arc(W-90,150,260,0,7);x.fill();x.beginPath();x.arc(60,H-140,240,0,7);x.fill();x.globalAlpha=1;
  const F='Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  x.fillStyle='#fff';x.font='800 60px '+F;x.textBaseline='alphabetic';x.fillText('⚽ PronoClub',70,125);
  const won=b.status==='won',title=won?'PARI GAGNÉ ✅':b.status==='lost'?'MON PARI':'MON PARI 🔥';
  x.font='900 96px '+F;x.fillText(title,70,255);
  x.globalAlpha=.88;x.font='600 38px '+F;x.fillText(fitT(x,b.type+(session?' · par '+session.pseudo:''),W-140),72,315);x.globalAlpha=1;
  const cy=360+Math.max(0,(H-(360+cardH+260))/2);x.fillStyle='#fff';rr(x,50,cy,W-100,cardH,40);x.fill();
  let y=cy+40;
  sels.forEach((s,i)=>{
    if(i){x.fillStyle='#eceef4';x.fillRect(90,y-10,W-180,3)}
    x.fillStyle='#7a8396';x.font='600 30px '+F;x.fillText(fitT(x,s.match,W-200),90,y+38);
    x.fillStyle='#111827';x.font='800 40px '+F;x.fillText(fitT(x,s.pick,W-380),90,y+92);
    x.fillStyle='#e0182d';x.font='900 44px '+F;x.textAlign='right';x.fillText(fo(s.odds),W-90,y+92);x.textAlign='left';
    y+=rowH;
  });
  if(b.sels.length>6){x.fillStyle='#7a8396';x.font='600 30px '+F;x.fillText('+ '+(b.sels.length-6)+' autres sélections',90,y+20);y+=50}
  const by=cy+cardH-170;x.fillStyle='#f4f5fa';rr(x,80,by,W-160,130,28);x.fill();
  const col=(lbl,val,cx,color)=>{x.textAlign='center';x.fillStyle='#7a8396';x.font='700 28px '+F;x.fillText(lbl,cx,by+50);x.fillStyle=color;x.font='900 42px '+F;x.fillText(val,cx,by+102);x.textAlign='left'};
  col('Mise',nf(b.stake)+' 🪙',W*0.22,'#111827');col('Cote',fo(b.odds),W*0.5,'#e0182d');col(won?'Gagné':'Gain possible',nf(won?b.payout:b.stake*b.odds)+' '+bcur(b),W*0.78,'#1f6fe0');
  x.fillStyle='#fff';x.textAlign='center';x.font='800 44px '+F;x.fillText('Parie gratuitement avec moi 👇',W/2,H-150);
  x.font='700 36px '+F;x.globalAlpha=.92;x.fillText(SITE().replace(/^https?:\/\//,'').replace(/\/$/,''),W/2,H-90);x.globalAlpha=1;x.textAlign='left';
  return new Promise(r=>c.toBlob(r,'image/png'));
}
/* ---------- Story « ticket gagnant » (1080×1920) ---------- */
function loadImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
async function storyImage(b){
  const W=1080,H=1920,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  const F='Inter, system-ui, -apple-system, "Segoe UI", sans-serif';
  const g=x.createLinearGradient(0,0,W*.4,H);g.addColorStop(0,'#2a0a5e');g.addColorStop(.45,'#7a1fd0');g.addColorStop(1,'#ff1f5a');x.fillStyle=g;x.fillRect(0,0,W,H);
  const glow=(cx,cy,r,col)=>{const rg=x.createRadialGradient(cx,cy,0,cx,cy,r);rg.addColorStop(0,col);rg.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=rg;x.fillRect(cx-r,cy-r,2*r,2*r)};
  glow(900,260,520,'rgba(255,200,60,.35)');glow(120,1650,560,'rgba(255,60,140,.35)');
  const cols=['#ffd23f','#34E3A4','#4fc3ff','#ff5c8a','#ffffff'];
  for(let i=0;i<60;i++){const cx=i%2?40+(i*37)%170:870+(i*53)%180;x.save();x.translate(cx,(i*577)%1500+40);x.rotate(i);x.fillStyle=cols[i%5];x.globalAlpha=.75;x.fillRect(-9,-4,18+(i%4)*4,8);x.restore()}
  x.globalAlpha=1;
  const ic=await loadImg('icons/icon-192.png');
  if(ic){x.save();rr(x,70,90,96,96,24);x.clip();x.drawImage(ic,70,90,96,96);x.restore()}
  x.fillStyle='#fff';x.font='900 64px '+F;x.textBaseline='alphabetic';x.fillText('PronoClub',186,160);
  // tampon
  x.save();x.translate(W/2,400);x.rotate(-.06);
  x.fillStyle='#ffd23f';rr(x,-400,-110,800,200,40);x.fill();x.strokeStyle='#fff';x.lineWidth=8;rr(x,-388,-98,776,176,32);x.stroke();
  x.fillStyle='#2b1700';x.textAlign='center';x.font='900 84px '+F;x.fillText('TICKET GAGNANT',0,28);x.restore();
  x.textAlign='center';x.fillStyle='#fff';
  x.font='900 150px '+F;x.fillText('+'+nf(b.payout)+' '+bcur(b),W/2,690);
  x.globalAlpha=.9;x.font='700 46px '+F;x.fillText(b.type+' · cote ×'+fo(b.odds)+' · mise '+nf(b.stake)+' 🪙',W/2,770);x.globalAlpha=1;
  // carte des sélections
  const sels=b.sels.slice(0,6),rowH=150,more=b.sels.length>6?60:0,cardH=50+sels.length*rowH+more,cy=850;
  x.fillStyle='rgba(255,255,255,.97)';rr(x,60,cy,W-120,cardH,44);x.fill();
  let y=cy+30;x.textAlign='left';
  sels.forEach((s,i)=>{const m=findMatch(s.matchId);
    if(i){x.fillStyle='#eceef4';x.fillRect(100,y,W-200,3)}
    x.fillStyle='#12a150';x.beginPath();x.arc(140,y+75,34,0,7);x.fill();x.fillStyle='#fff';x.font='900 40px '+F;x.textAlign='center';x.fillText(s.void?'–':'✓',140,y+89);x.textAlign='left';
    x.fillStyle='#7a8396';x.font='600 32px '+F;x.fillText(fitT(x,s.match+(m&&m.s&&!s.void?' · '+m.s[0]+'-'+m.s[1]:''),W-330),200,y+60);
    x.fillStyle='#111827';x.font='800 44px '+F;x.fillText(fitT(x,s.pick,W-470),200,y+115);
    x.fillStyle='#e0182d';x.font='900 48px '+F;x.textAlign='right';x.fillText(fo(s.odds),W-100,y+115);x.textAlign='left';
    y+=rowH});
  if(more){x.fillStyle='#7a8396';x.font='700 32px '+F;x.fillText('+ '+(b.sels.length-6)+' autres sélections gagnées ✓',100,y+40)}
  // bas
  x.textAlign='center';x.fillStyle='#fff';
  const by=Math.max(cy+cardH+80,1500);
  x.font='900 60px '+F;x.fillText('À toi de jouer 👇',W/2,by);
  x.globalAlpha=.92;x.font='600 40px '+F;x.fillText('Paris sportifs 100 % gratuits entre potes',W/2,by+66);x.globalAlpha=1;
  const site=SITE().replace(/^https?:\/\//,'').replace(/index\.html$/,'').replace(/\/$/,'');
  x.font='800 42px '+F;const tw=Math.min(W-140,x.measureText(site).width+90);
  x.fillStyle='#fff';rr(x,(W-tw)/2,by+110,tw,96,48);x.fill();x.fillStyle='#7a1fd0';x.fillText(site,W/2,by+173);
  x.fillStyle='#fff';x.font='700 38px '+F;x.fillText((session?'Code ami : '+session.pseudo+' · ':'')+'@pronoclub_',W/2,by+275);
  x.textAlign='left';
  return new Promise(r=>c.toBlob(r,'image/png'));
}

async function shareBet(id){
  const b=state.bets.find(x=>x.id===id);if(!b)return;
  closePop();
  const won=b.status==='won',blob=won?await storyImage(b):await betImage(b);if(!blob){toast('Image impossible à créer');return}
  const url=SITE()+(session?'?p='+encodeURIComponent(session.pseudo):''),txt=(won?'Ticket gagnant sur PronoClub ✅ +'+nf(b.payout)+' '+bcur(b)+' ':'Mon pari sur PronoClub 🔥 ')+'Viens jouer gratuitement :';
  const file=new File([blob],won?'pronoclub-ticket-gagnant.png':'pronoclub-pari.png',{type:'image/png'});
  const canFile=!!(navigator.canShare&&navigator.canShare({files:[file]}));
  shareFile={file,txt,url};
  const u=URL.createObjectURL(blob);
  popup('<h3>'+(won?'📸 Ton ticket gagnant':'📤 Ton coupon')+'</h3><img class="prev'+(won?' story':'')+'" src="'+u+'" alt="Ticket">'+
    (won?'<p style="font-size:13px;margin:0 0 10px">Pour la story : touche <b>Partager</b>, choisis <b>Instagram</b> ou <b>TikTok</b>, puis <b>Story</b>. Tes amis verront le lien de l\'appli.</p>':'')+
    '<div class="pop-btns">'+(canFile?'<button class="pbtn" data-sharego="1">📲 Partager</button>':'')+'<a class="pbtn'+(canFile?' ghost2':'')+'" href="'+u+'" download="'+file.name+'">⬇️ Enregistrer l\'image</a><a class="pbtn wa" href="https://wa.me/?text='+encodeURIComponent(txt+' '+url)+'" target="_blank" rel="noopener">WhatsApp</a></div>');
}
let shareFile=null;
async function shareGo(){const f=shareFile;if(!f)return;try{await navigator.share({files:[f.file],text:f.txt+' '+f.url});track('share')}catch(e){if(!(e&&e.name==='AbortError'))toast('Partage impossible : enregistrez l\'image')}}
let winOffer=null;
function offerShare(){const b=state.bets.find(x=>x.id===winOffer);winOffer=null;if(!b)return;
  popup('<div class="pop-ic big">🎉</div><h3>Pari gagné !</h3><p>Tu remportes <b style="color:#1f7bff">+'+nf(b.payout)+' '+bcur(b)+'</b> avec une cote de <b>'+fo(b.odds)+'</b>.</p><p style="font-size:13px">Montre-le à tes potes en story Insta ou TikTok 👇</p><div class="pop-btns"><button class="pbtn" data-sharebet="'+b.id+'">📸 Partager mon ticket</button><button class="pbtn ghost2" data-popclose="1">Plus tard</button></div>')}

/* ---------- Rendu ---------- */
function renderHeader(){
  {const sm=innerWidth<=600,cp=v=>{v=Math.floor(v||0);if(sm?v<100000:v<1e7)return nf(v);const u=v>=1e9?[1e9,' Md']:v>=1e6?[1e6,' M']:[1e3,' k'];const x=v/u[0];return (x>=100?Math.floor(x):Math.floor(x*10)/10).toString().replace('.',',')+u[1]};
   $('#coins').textContent=cp(state.coins);$('#dias').textContent=cp(state.diamonds);$('#coins').parentNode.title=nf(state.coins)+' pièces';$('#dias').parentNode.title=nf(state.diamonds)+' diamants'}
  $('#titleChip').innerHTML=state.title?'<span class="title-chip">'+esc(state.title)+'</span>':'';
  document.body.className=state.theme||'';
  $('#userBtn').innerHTML=session?pav(session.pseudo,myDeco())+(state.lv?'<i class="lvb">'+state.lv+'</i>':'')+'<span class="un">'+esc(session.pseudo)+'</span>':'👤 <span class="un">Connexion</span>';
  const sp=$('#streakPill');if(sp){const n=session&&state.streak?state.streak.n:0;sp.style.display=n?'':'none';sp.innerHTML='🔥 <b>'+n+'</b>'}
  const n=state.bets.filter(b=>b.status==='pending').length;
  document.querySelectorAll('.bnav button[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===ui.tab));
  document.querySelectorAll('.shopbtn').forEach(b=>b.classList.toggle('on',ui.tab==='boutique'));
  const nl=Object.values(LV).filter(m=>m.lv.st==='in').length||liveMatches().filter(m=>status(m)==='live'&&Date.now()<m.ko+(m.sp==='foot'?150:m.sp==='basket'?170:200)*60e3).length,bl=document.getElementById('bnLive');if(bl){bl.textContent=nl||'';bl.style.display=nl?'':'none'}
  document.querySelectorAll('#nav button[data-tab="live"]').forEach(b=>b.textContent=nl?'Live ('+nl+')':'Live');
  const bb=document.getElementById('bnBets');if(bb){bb.textContent=n||'';bb.style.display=n?'':'none'}
  document.querySelectorAll('#nav button').forEach(b=>{
    b.classList.toggle('on',b.dataset.tab===ui.tab);
    if(b.dataset.tab==='paris')b.innerHTML='Mes paris'+(n?'<span class="badge">'+n+'</span>':'');
  });
}
function untilMidnight(){const n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1);const mins=Math.ceil((m-n)/60000);return Math.floor(mins/60)+' h '+String(mins%60).padStart(2,'0')}

function oddBtn(m,mk,o,closed,res,short){
  const v=oddsOf(m,mk,o.id);
  if(v==null)return'';
  const on=inSlip(m.id,mk,o.id),won=res&&o.fn(res[0],res[1],res[2]);
  return '<button class="odd'+(on?' on':'')+(won?' wonopt':'')+'" data-sel="'+m.id+'|'+mk+'|'+o.id+'" '+(closed?'disabled':'')+'><span>'+esc(short||o.label)+'</span><b>'+fo(v)+'</b></button>';
}
function whenHtml(m){
  const st=status(m),late=st==='live'&&Date.now()>m.ko+(m.sp==='foot'?150:m.sp==='basket'?170:200)*60e3;
  if(st==='live')return late?'<span class="st done">Résultat bientôt</span>':'<span class="st live">● En direct</span>';
  if(st==='fini')return'<span class="st done">Terminé</span>';
  if(st==='annule')return'<span class="st done">'+esc(m.x)+'</span>';
  const d=new Date(m.ko),tk=today(),k=dkey(d);
  const lbl=k===tk?"Aujourd'hui":k===addDays(tk,1)?'Demain':_WL.format(d);
  return '<span class="st">'+lbl+' · '+hhmm(m.ko)+'</span>';
}
function hashH(t){let h=0;for(const c of t)h=(h*31+c.charCodeAt(0))%360;return h}
/* Couleurs réelles des clubs (couleur principale + liseré), pour des pastilles d'équipes reconnaissables */
const TEAMC_SRC='Atlanta Hawks:E03A3E,26282A|Boston Celtics:007A33,BA9653|Brooklyn Nets:111111,FFFFFF|Charlotte Hornets:1D1160,00788C|Chicago Bulls:CE1141,111111|Cleveland Cavaliers:860038,FDBB30|Dallas Mavericks:00538C,B8C4CA|Denver Nuggets:0E2240,FEC524|Detroit Pistons:C8102E,1D42BA|Golden State Warriors:1D428A,FFC72C|Houston Rockets:CE1141,111111|Indiana Pacers:002D62,FDBB30|LA Clippers:C8102E,1D428A|Los Angeles Lakers:552583,FDB927|Memphis Grizzlies:5D76A9,12173F|Miami Heat:98002E,F9A01B|Milwaukee Bucks:00471B,EEE1C6|Minnesota Timberwolves:0C2340,78BE20|New Orleans Pelicans:0C2340,C8102E|New York Knicks:006BB6,F58426|Oklahoma City Thunder:007AC1,EF3B24|Orlando Magic:0077C0,111111|Philadelphia 76ers:006BB6,ED174C|Phoenix Suns:1D1160,E56020|Portland Trail Blazers:E03A3E,111111|Sacramento Kings:5A2D81,63727A|San Antonio Spurs:C4CED4,111111|Toronto Raptors:CE1141,111111|Washington Wizards:002B5C,E31837|Anaheim Ducks:F47A38,111111|Boston Bruins:FFB81C,111111|Buffalo Sabres:003087,FFB81C|Calgary Flames:C8102E,F1BE48|Carolina Hurricanes:CE1126,111111|Chicago Blackhawks:CF0A2C,111111|Colorado Avalanche:6F263D,236192|Columbus Blue Jackets:002654,CE1126|Dallas Stars:006847,8F8F8C|Detroit Red Wings:CE1126,FFFFFF|Edmonton Oilers:041E42,FF4C00|Florida Panthers:C8102E,041E42|Los Angeles Kings:111111,A2AAAD|Minnesota Wild:154734,A6192E|Montreal Canadiens:AF1E2D,192168|Nashville Predators:FFB81C,041E42|New Jersey Devils:CE1126,111111|New York Islanders:00539B,F47D30|New York Rangers:0038A8,CE1126|Ottawa Senators:C52032,111111|Philadelphia Flyers:F74902,111111|Pittsburgh Penguins:111111,FCB514|San Jose Sharks:006D75,111111|Seattle Kraken:001628,99D9D9|St. Louis Blues:002F87,FCB514|Tampa Bay Lightning:002868,FFFFFF|Toronto Maple Leafs:00205B,FFFFFF|Utah Mammoth:111111,6CACE4|Vancouver Canucks:00205B,00843D|Vegas Golden Knights:B4975A,333F42|Washington Capitals:041E42,C8102E|Winnipeg Jets:041E42,004C97|Arsenal:EF0107,FFFFFF|Aston Villa:670E36,95BFE5|AFC Bournemouth:DA291C,111111|Brentford:E30613,FFFFFF|Brighton & Hove Albion:0057B8,FFFFFF|Burnley:6C1D45,99D6EA|Chelsea:034694,FFFFFF|Crystal Palace:1B458F,C4122E|Everton:003399,FFFFFF|Fulham:FFFFFF,111111|Ipswich Town:0044A9,FFFFFF|Leeds United:FFFFFF,1D428A|Leicester City:003090,FDBE11|Liverpool:C8102E,FFFFFF|Manchester City:6CABDD,1C2C5B|Manchester United:DA291C,111111|Newcastle United:241F20,FFFFFF|Nottingham Forest:DD0000,FFFFFF|Southampton:D71920,FFFFFF|Sunderland:EB172B,FFFFFF|Tottenham Hotspur:132257,FFFFFF|West Ham United:7A263A,1BB1E7|Wolverhampton Wanderers:FDB913,231F20|Sheffield United:EE2737,FFFFFF|West Bromwich Albion:122F67,FFFFFF|Norwich City:FFF200,00A650|Middlesbrough:E11B22,FFFFFF|Coventry City:59CBE8,FFFFFF|Watford:FBEE23,ED2127|Stoke City:E03A3E,FFFFFF|Swansea City:FFFFFF,111111|Hull City:F5A12D,111111|Queens Park Rangers:005CAB,FFFFFF|Millwall:001D5E,FFFFFF|Derby County:FFFFFF,111111|Blackburn Rovers:009EE0,FFFFFF|Bristol City:E21B23,FFFFFF|Birmingham City:1D3B8E,FFFFFF|Preston North End:FFFFFF,002F6C|Portsmouth:001489,FFFFFF|Wrexham:C8102E,FFFFFF|Charlton Athletic:D4021D,FFFFFF|Cardiff City:0070B5,FFFFFF|Celtic:018749,FFFFFF|Rangers:1B458F,FFFFFF|Aberdeen:C8102E,FFFFFF|Heart of Midlothian:A6192E,FFFFFF|Hibernian:005A2B,FFFFFF|Real Madrid:FFFFFF,FEBE10|Barcelona:A50044,004D98|Atlético Madrid:CB3524,272E61|Athletic Club:EE2523,FFFFFF|Real Sociedad:0067B1,FFFFFF|Real Betis:00954C,FFFFFF|Sevilla:FFFFFF,D81E05|Valencia:FFFFFF,111111|Villarreal:FFE667,005187|Celta Vigo:8AC3EE,FFFFFF|Osasuna:D91A21,0A346F|Getafe:005999,FFFFFF|Girona:CD2534,FFFFFF|Rayo Vallecano:FFFFFF,E53027|Espanyol:007FC8,FFFFFF|Alavés:0761AF,FFFFFF|Elche:05642C,FFFFFF|Las Palmas:FFE400,0055A5|Málaga:00A0E3,FFFFFF|Real Zaragoza:FFFFFF,0055A4|Sporting Gijón:E30613,FFFFFF|Granada:C8102E,FFFFFF|Cádiz:FFE500,0047AB|Almería:EE1119,FFFFFF|Racing Santander:00A650,FFFFFF|Deportivo:1B3F8C,FFFFFF|Juventus:111111,FFFFFF|Internazionale:010E80,111111|AC Milan:FB090B,111111|Napoli:12A0D7,FFFFFF|AS Roma:8E1F2F,F0BC42|Lazio:87D8F7,FFFFFF|Atalanta:1E71B8,111111|Fiorentina:482E92,FFFFFF|Bologna:1A2F48,A21C26|Torino:8A1E03,FFFFFF|Genoa:C8102E,002F6C|Udinese:111111,FFFFFF|Cagliari:A6192E,002F6C|Lecce:FFDD00,DA291C|Como:1D59A3,FFFFFF|Sassuolo:00A752,111111|Venezia:111111,F37021|Monza:E2001A,FFFFFF|Palermo:F7B5CD,111111|Frosinone:FFDD00,0055A4|Bayern Munich:DC052D,0066B2|Borussia Dortmund:FDE100,111111|Bayer Leverkusen:E32221,111111|RB Leipzig:DD0741,0C2043|Eintracht Frankfurt:E1000F,111111|VfB Stuttgart:FFFFFF,E32219|SC Freiburg:111111,E2001A|TSG Hoffenheim:1961B5,FFFFFF|Werder Bremen:1D9053,FFFFFF|Borussia Mönchengladbach:111111,00A651|FC Augsburg:BA3733,46714D|Mainz:C3141E,FFFFFF|1. FC Union Berlin:EB1923,FFFFFF|VfL Bochum:005CA9,FFFFFF|FC Cologne:ED1C24,FFFFFF|Hamburg SV:0A3F86,FFFFFF|Hertha Berlin:005CA9,FFFFFF|Schalke 04:004D9D,FFFFFF|SV Darmstadt 98:004E9F,FFFFFF|Kaiserslautern:E2001A,FFFFFF|Paris Saint-Germain:004170,DA291C|Marseille:2FAEE0,FFFFFF|AS Monaco:E7192D,FFFFFF|Lille:E01E13,0E2D59|Lens:FFD100,E30613|Stade Rennais:E13327,111111|Nice:C8102E,111111|Strasbourg:009FE3,FFFFFF|Nantes:FCD405,00843D|Toulouse:5E2B85,FFFFFF|Stade de Reims:E30613,FFFFFF|Brest:E30613,FFFFFF|Montpellier:00205B,F47920|Le Havre AC:6BB4E4,1B2A4A|AJ Auxerre:0066B3,FFFFFF|Angers:111111,FFFFFF|Saint-Étienne:009245,FFFFFF|Lorient:F58025,111111|Metz:8C1D40,FFFFFF|Paris FC:0C2340,FFFFFF|Troyes:0055A4,FFFFFF|Guingamp:E30613,111111|Red Star FC 93:00A651,FFFFFF|Stade Laval:F58025,111111|Sochaux:FFD100,0055A4|Benfica:E83030,FFFFFF|FC Porto:003A8C,FFFFFF|Sporting CP:008057,FFFFFF|Braga:E31B23,FFFFFF|Vitória de Guimaraes:FFFFFF,111111|Rio Ave:00A651,FFFFFF|Gil Vicente:E30613,FFFFFF|Estoril:FFD100,0055A4|Santa Clara:E30613,FFFFFF|Ajax Amsterdam:D2122E,FFFFFF|PSV Eindhoven:ED1C24,FFFFFF|Feyenoord Rotterdam:E30613,FFFFFF|AZ Alkmaar:DB0021,FFFFFF|FC Twente:E2001A,FFFFFF|FC Utrecht:ED1C24,FFFFFF|Club Brugge:0076BE,111111|Anderlecht:4F2683,FFFFFF|Racing Genk:00529F,FFFFFF|KAA Gent:00539B,FFFFFF|Standard Liege:E30613,FFFFFF|Union St.-Gilloise:FFD100,003B7A|Antwerp:E30613,FFFFFF|Royal Charleroi SC:111111,FFFFFF|Galatasaray:A90432,FDB912|Fenerbahce:002D72,FFED00|Besiktas:111111,FFFFFF|Trabzonspor:7A1B3A,4FA3DC|Olympiacos:E30613,FFFFFF|Panathinaikos:007A33,FFFFFF|AEK Athens:FFD100,111111|Red Star Belgrade:E30613,FFFFFF|Dinamo Zagreb:0055A4,FFFFFF|Shakhtar Donetsk:F37021,111111|Slavia Prague:E30613,FFFFFF|Sparta Prague:8B1538,FFFFFF|RB Salzburg:DD0741,FFFFFF|Bodo/Glimt:FFE600,111111|F.C. København:FFFFFF,0055A4|Ferencvaros:00A651,FFFFFF|Boca Juniors:103F79,F3B229|Flamengo:C8102E,111111|Palmeiras:006437,FFFFFF|Corinthians:111111,FFFFFF|São Paulo:E30613,111111|Santos:FFFFFF,111111|Fluminense:7A1E3B,00613C|Grêmio:0D80BF,111111|Internacional:E30613,FFFFFF|Botafogo:111111,FFFFFF|Vasco da Gama:111111,FFFFFF|Cruzeiro:0055A4,FFFFFF|Atlético-MG:111111,FFFFFF|LAFC:111111,C39E6D|Stade Toulousain:E30613,111111|Racing 92:6CACE4,FFFFFF|Toulon:E30613,111111|La Rochelle:FFD100,111111|Bordeaux Begles:7B1E3C,FFFFFF|Clermont Auvergne:FFD100,003B7A|Stade Francais Paris:E5007E,003DA5|Castres Olympique:0055A4,FFFFFF|Leinster:0055A4,FFFFFF|Munster:C8102E,FFFFFF|Saracens:111111,E30613|Leicester Tigers:00573F,C8102E|Northampton Saints:111111,00A651';
let TC=null;
function tcNorm(n){return String(n).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'')}
function teamCol(n){if(!TC){TC={};for(const x of TEAMC_SRC.split('|')){const i=x.indexOf(':'),k=x.slice(0,i),v=x.slice(i+1).split(',').map(c=>'#'+c);TC[tcNorm(k)]=v;try{const f=frn(k);if(f&&f!==k)TC[tcNorm(f)]=v}catch(e){}}}return TC[tcNorm(n)]||null}
function tcStyle(n){const c=teamCol(n);if(!c)return '';const h=c[0],L=(.299*parseInt(h.slice(1,3),16)+.587*parseInt(h.slice(3,5),16)+.114*parseInt(h.slice(5,7),16))/255;
  return 'background:radial-gradient(closest-side,'+c[0]+' 72%,'+c[1]+' 76%);color:'+(L>.62?'#141414':'#fff')+';'}
function avatar(n){const w=n.replace(/[^\p{L}\p{N} ]/gu,'').split(/\s+/).filter(Boolean);const ini=(w.length>1?w[0][0]+w[w.length-1][0]:(w[0]||'?').slice(0,2)).toUpperCase();return '<span class="av" style="--h:'+hashH(n)+';'+tcStyle(n)+'">'+esc(ini)+'</span>'}
function matchCard(m){
  const st=status(m),closed=st!=='avenir',res=st==='fini'?m.s:null,three=SPORTS[m.sp].three;
  const mks=marketsOf(m),first=mks[0];
  const quick=first.opts(m).map(o=>oddBtn(m,first.key,o,closed,res,three?o.id:(o.id==='1'?'1':'2'))).join('');
  const nb=m._nb!=null&&!m.L?m._nb:(m._nb=mks.slice(1).reduce((n,k)=>n+k.opts(m).filter(o=>oddsOf(m,k.key,o.id)!=null).length,0));
  const sc=(i)=>res?(m.sp==='mma'?(res[i]>res[1-i]?'<b class="sc win">✓ '+({KO:'KO',SUB:'Soum.',DEC:'Déc.'}[res[2]]||'')+'</b>':''):'<b class="sc'+(res[i]>res[1-i]?' win':'')+'">'+res[i]+'</b>'):'';
  const myBets=state.bets.some(b=>b.status==='pending'&&b.sels.some(s=>s.matchId===m.id));
  let html='<article class="mc'+(ui.open===m.id?' open':'')+'" style="--sc:'+SPORTS[m.sp].col+'">'+
    '<div class="mc-h"><span class="mc-w">'+whenHtml(m)+'</span><span class="mc-c">'+m.flag+' '+esc(m.comp)+'</span>'+(myBets?'<span class="mc-b">Pari en cours</span>':'')+(st!=='annule'&&ui.open!==m.id?mcBtn(m,false):'')+'</div>'+
    '<button class="mc-t" data-open="'+m.id+'"><span>'+avatar(m.home)+'<i>'+esc(m.home)+(isFav(m.home)?' <em class="fv">❤️</em>':'')+'</i>'+sc(0)+'</span><span>'+avatar(m.away)+'<i>'+esc(m.away)+(isFav(m.away)?' <em class="fv">❤️</em>':'')+'</i>'+sc(1)+'</span></button>'+
    '<div class="mc-o'+(three?'':' two')+'">'+quick+'</div>'+(st==='avenir'?tendBar(m):'')+
    '<div class="mc-act">'+'<button class="mc-fi" data-fiche="'+m.id+'">Fiche du match ›</button>'+'<button class="mc-m" data-open="'+m.id+'">'+(ui.open===m.id?'Masquer les paris ▲':'+'+nb+' paris ▼')+'</button></div>';
  if(ui.open===m.id){
    // les extras en petits boutons (une ou deux lignes), puis tous les paris, puis la forme des équipes
    const L=innerWidth<420?11:16,sh=n=>esc(n.length>L+1?n.slice(0,L)+'…':n);
    let tl='<button class="tl ai" data-deep="'+m.id+'">🔮 Analyse IA'+(window.aiOk&&aiOk()?'':' 👑')+'</button>';
    if(window.aiOk&&aiOk())tl+='<button class="tl ai" data-ai="'+m.id+'">💬 NEXUS</button>';
    if(st!=='annule'&&st!=='fini')tl+=mcBtn(m,true).replace('class="mc-chat','class="tl mc-chat').replace('Chat du match','Chat');
    if(st==='avenir'&&session)tl+='<button class="tl du" data-duel="'+m.id+'" title="Défier un ami sur ce match">⚔️ Défier</button>';
    // une pastille par équipe : ❤️ suivre + 📋 fiche
    const fiche=window.plusTeamBtns&&m.sp!=='mma';
    tl+=[m.home,m.away].map(n=>'<span class="tl tm'+(isFav(n)?' on':'')+'"><button data-fav="'+esc(n)+'" title="Suivre '+esc(n)+'" aria-label="Suivre '+esc(n)+'">'+(isFav(n)?'❤️':'🤍')+' '+sh(n)+'</button>'+(fiche?'<button data-team="'+esc(n)+'" title="Fiche '+esc(n)+'" aria-label="Fiche '+esc(n)+'">📋</button>':'')+'</span>').join('');
    html+='<div class="mc-tools">'+tl+'</div>';
    // les paris
    html+='<div class="markets">'+mks.slice(1).map(k=>{const btns=k.opts(m).map(o=>oddBtn(m,k.key,o,closed,res)).join('');return btns?'<div class="mk"><h4>'+esc(mkTitle(k,m))+'</h4><div class="opts'+(k.cs?' cs':'')+'">'+btns+'</div></div>':''}).join('')+'</div>';
    if(st==='avenir')html+='<p class="mm-tip">🧩 Plusieurs paris de ce match dans le coupon + <b>Combiné</b> = un <b>combiné même match</b>.</p>';
    {const ph=predHtml(m);if(ph)html+='<div class="pm-st"><h4>🔮 Prédiction PronoClub</h4>'+ph+'</div>'}
    html+=statsHtml(m);
  }
  return html+'</article>';
}
function visibleMatches(){
  const t=today(),days=[t,addDays(t,1),addDays(t,2),addDays(t,3)]; // aujourd'hui + les 3 jours suivants
  let all=[];for(const d of days)all=all.concat(FIX[d]||[]);
  // on cache les matchs terminés depuis plus de 12 h
  return all.filter(m=>!(m.s&&Date.now()>m.ko+12*3600e3));
}
const TOP=['Ligue des champions','Ligue 1','Premier League','Liga','Serie A','Bundesliga','Ligue des nations','Championnat des nations','NBA','EuroLeague','ATP Finals','NHL','UFC','Coupe de France','Match amical'];
function featured(vis){
  const rank=compRank;
  const up=vis.filter(m=>status(m)==='avenir').sort((a,b)=>rank(a)-rank(b)||a.ko-b.ko);
  const pick=[],seen=new Set();
  for(const m of up){if(pick.length>=6)break;if(seen.has(m.sp+m.comp)&&pick.length<4)continue;seen.add(m.sp+m.comp);pick.push(m)}
  if(!pick.length)return'';
  return '<div class="feat-h"><b>À la une</b><span>Les grosses affiches, tous sports</span></div><div class="feat">'+pick.map(m=>{
    const k=marketsOf(m)[0],three=SPORTS[m.sp].three;
    return '<div class="fc" style="--sc:'+SPORTS[m.sp].col+'"><div class="fc-h"><span>'+SPORTS[m.sp].ic+' '+esc(m.comp)+'</span><span>'+whenHtml(m).replace(/<[^>]+>/g,'')+'</span></div>'+
      '<div class="fc-t">'+avatar(m.home)+'<b>'+esc(m.home)+'</b></div><div class="fc-t">'+avatar(m.away)+'<b>'+esc(m.away)+'</b></div>'+
      '<div class="fc-o'+(three?'':' two')+'">'+k.opts(m).map(o=>oddBtn(m,k.key,o,false,null,three?o.id:o.id)).join('')+'</div></div>'}).join('')+'</div>';
}
function renderMatches(){
  if(session)setTimeout(loadTend,0);setTimeout(mcCounts,0);
  const vis=visibleMatches();
  const count=sp=>vis.filter(m=>m.sp===sp&&status(m)==='avenir').length;
  if(ui.sport!=='all'&&!SPORTS[ui.sport])ui.sport='all';
  const ALL=ui.sport==='all';
  const all=ALL?vis.slice():vis.filter(m=>m.sp===ui.sport);
  const comps=[...new Set(all.map(m=>m.comp))];
  if(ui.comp!=='all'&&!comps.includes(ui.comp))ui.comp='all';
  const order={avenir:0,live:1,fini:2,annule:3};
  const list=(ui.comp==='all'?all:all.filter(m=>m.comp===ui.comp)).slice().sort((a,b)=>order[status(a)]-order[status(b)]||a.ko-b.ko);
  const flag=c=>all.find(m=>m.comp===c).flag;
  const nAll=vis.filter(m=>status(m)==='avenir').length;
  const tabs='<div class="sports"><button class="'+(ALL?'on':'')+'" style="--sc:var(--acc)" data-sport="all"><span class="si">'+SPIC.all+'</span><span class="sn">Tout</span>'+(nAll?'<small>'+nAll+'</small>':'')+'</button>'+SPORT_ORDER.map(k=>{const n=count(k);return '<button class="'+(ui.sport===k?'on':'')+'" style="--sc:'+SPORTS[k].col+'" data-sport="'+k+'"><span class="si">'+(SPIC[k]||SPORTS[k].ic)+'</span><span class="sn">'+SPORTS[k].name+'</span>'+(n?'<small>'+n+'</small>':'')+'</button>'}).join('')+'</div>';
  const chip=(c,lbl)=>'<button class="chip'+(ui.comp===c?' on':'')+'" data-comp="'+esc(c)+'">'+lbl+'</button>';
  const comp=comps.length>1?'<div class="comps">'+chip('all','Toutes')+comps.map(c=>chip(c,flag(c)+' '+esc(c))).join('')+'</div>':'';
  // regroupe par jour puis par compétition
  let body='';
  if(!list.length&&lastSync===null){
    body=skel('cards',4);
  }else if(!list.length){
    body='<div class="empty"><div style="font-size:34px">'+(ALL?'🏟️':SPORTS[ui.sport].ic)+'</div>'+(ALL?'Pas de match':'Pas de match de '+SPORTS[ui.sport].name.toLowerCase())+' à parier pour le moment.<br>Les prochains matchs seront ajoutés lors de la prochaine mise à jour.</div>';
  }else{
    const sections=[];
    for(const m of list){
      const k=status(m)==='avenir'?dkey(new Date(m.ko)):'zz';
      let sec=sections.find(x=>x.k===k);if(!sec){sec={k,items:[]};sections.push(sec)}
      sec.items.push(m);
    }
    sections.sort((a,b)=>a.k<b.k?-1:1);
    const t=today();
    body=sections.map(sec=>{
      const title=sec.k==='zz'?'En cours et terminés':sec.k===t?"Aujourd'hui":sec.k===addDays(t,1)?'Demain':new Date(sec.k+'T12:00').toLocaleDateString((window.PC_LOC||'fr-FR'),{weekday:'long',day:'numeric',month:'long'});
      return '<h3 class="day">'+title+'</h3>'+sec.items.map(matchCard).join('');
    }).join('');
  }
  const favs=Array.isArray(state.favs)&&state.favs.length?vis.filter(m=>(isFav(m.home)||isFav(m.away))&&status(m)!=='annule'&&!(m.s&&Date.now()>m.ko+3*3600e3)).sort((a,b)=>a.ko-b.ko).slice(0,6):[];
  const favH=favs.length?'<h3 class="day fav-h">❤️ Mes équipes</h3>'+favs.map(matchCard).join(''):'';
  setTimeout(grPotAnim,30);
  queueMicrotask(sportsKeep);
  const HB=hubItems();
  if(ui.hub){const it=HB.find(x=>x.id===ui.hub)||HB[0];if(!it){ui.hub=0}else{ui.hub=it.id;
    return '<div class="hub-top"><button class="hub-back" data-hub="0">‹ Retour aux matchs</button></div>'+hubBar(HB,it.id)+'<div class="hub-one">'+it.h(true)+'</div>'}}
  return installBanner()+guestBanner()+myLive()+hubMini(HB)+favH+tabs+
   (ui.comp==='all'&&(ALL||ui.sport==='foot')?featured(vis):'')+
   comp+body+
   '<p class="reset-note" style="margin-top:14px">Matchs réels · résultats mis à jour plusieurs fois par jour'+(lastSync?' (dernière vérification '+hhmm(lastSync)+')':'')+'.</p>';
}
/* ---------- Mes paris en direct (accueil) ---------- */
// où en est une sélection : score en direct (match en direct, ou match du programme suivi par son identifiant ESPN) et verdict provisoire
function selOk(m,x,h,a,ex){if(!m||x.mk==='mm')return null;try{const o=getOpt(m,x.mk,x.opt);if(!o||typeof o.fn!=='function')return null;
  if(ex===undefined&&o.fn.length>2)return null; // marché qui a besoin d'autre chose que le score (buteurs, mi-temps…) : pas de verdict provisoire
  return !!o.fn(h,a,ex)}catch(e){return null}}
function selLive(x){const m=findMatch(x.matchId);if(!m)return{st:'?'};const st=status(m);
  if(st==='annule')return{st,m};
  if(st==='fini')return{st,m,sc:[m.s[0],m.s[1]],ok:selOk(m,x,m.s[0],m.s[1],m.s[2])};
  const lm=m.L?m:(m.e?LV['L:'+m.e]:null),r=lm&&lm.lv;
  if(r&&r.st==='in'){const c=r.s||[0,0],h=+c[0]||0,a=+c[1]||0;return{st:'live',m,sc:[h,a],clk:liveClock(r),ok:selOk(m,x,h,a)}}
  if(r&&r.st==='post'){const c=r.s||[0,0];return{st:'attente',m,sc:[+c[0]||0,+c[1]||0]}}
  return{st:st==='live'?'live':'avenir',m}}
function mlRows(){return (state.bets||[]).filter(b=>b.status==='pending').map(b=>{const L=b.sels.map(selLive);
  return{b,L,live:L.some(l=>l.st==='live'),sc:L.some(l=>l.st==='live'&&l.sc),ko:Math.min(...b.sels.map(x=>x.ko||(findMatch(x.matchId)||{}).ko||Infinity))}}).sort((p,q)=>(q.live-p.live)||(q.sc-p.sc)||(p.ko-q.ko))}
function myLive(){const R=mlRows();if(!R.length)return '';const nL=R.filter(r=>r.live).length;
  return '<section class="ml" id="myLive"><div class="ml-h"><b>'+(nL?'<i class="ml-dot"></i>':'🎟️')+' Mes paris en cours</b><span>'+(nL?nL+' en direct · ':'')+R.length+' au total</span><button data-tab="paris">Tout voir ›</button></div>'+
    '<div class="ml-r">'+R.slice(0,12).map(mlCard).join('')+'</div></section>'}
function mlCard(r){const b=r.b,i=Math.max(0,r.L.findIndex(l=>l.st==='live')),x=b.sels[i],l=r.L[i],multi=b.sels.length>1;
  const T=String(x.match||'').split(' – '),sc=l.sc?'<b class="ml-sc">'+l.sc[0]+' – '+l.sc[1]+'</b>':'<span class="ml-vs">–</span>';
  const fin=r.L.filter(z=>z.st==='fini'||z.st==='attente'),lv=r.L.filter(z=>z.st==='live');
  let v,c;
  if(r.L.some(z=>z.ok===false&&(z.st==='live'||z.st==='fini'))){v='Perdant pour l\'instant';c='ml-ko'}
  else if(lv.length&&[...lv,...fin].every(z=>z.ok===true)){v='Gagnant pour l\'instant';c='ml-ok'}
  else if(lv.length){v=lv.some(z=>z.sc)?'En direct':'Match en cours';c='ml-lv'}
  else if(fin.length&&fin.length===r.L.length){v='Match terminé · validation du résultat';c='ml-lv'}
  else{const k=r.ko,d=new Date(k);v=(isFinite(k)?(d.toDateString()===new Date().toDateString()?'Début à ':d.getDate()+'/'+(d.getMonth()+1)+' · ')+hhmm(k):'À venir');c='ml-up'}
  const top=l.st==='live'?'<span class="ml-clk">● '+esc(l.clk||'En direct')+'</span>':esc(x.comp||'');
  return '<button class="ml-c '+c+'" data-tab="paris"><div class="ml-t">'+top+(multi?'<em>'+esc(b.type)+'</em>':'')+'</div>'+
    '<div class="ml-m"><span>'+esc(T[0]||'')+'</span>'+sc+'<span>'+esc(T[1]||'')+'</span></div>'+
    '<div class="ml-p">'+esc(x.pick||'')+' <b>'+fo(x.odds)+'</b></div>'+
    '<div class="ml-f"><span class="ml-v '+c+'">'+v+'</span><span>Gain possible <b>'+nf(Math.round(b.stake*b.odds))+' '+bcur(b)+'</b></span></div></button>'}
function myLiveRefresh(){const el=document.getElementById('myLive');if(!el)return;const h=myLive(),sx=(el.querySelector('.ml-r')||{}).scrollLeft||0;
  if(!h){el.remove();return}const t=document.createElement('div');t.innerHTML=h;const n=t.firstChild;if(n.outerHTML===el.outerHTML)return;el.replaceWith(n);const r=n.querySelector('.ml-r');if(r)r.scrollLeft=sx}
let sportsX=0;
document.addEventListener('scroll',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('sports'))sportsX=t.scrollLeft},true);
function sportsKeep(){if(!sportsX)return;const s=document.querySelector('#view .sports');if(s&&Math.abs(s.scrollLeft-sportsX)>1)s.scrollLeft=sportsX}
function guestBanner(){
  if(session)return'';const par=lsGet('pc_parrain');
  return '<div class="guest gw"><div><b>🎁 '+nf(DAILY)+' pièces offertes, sans argent réel</b><span>Touche une cote pour faire ton premier prono'+(par?' · <b>'+nf(PARRAIN_BONUS)+' pièces en plus</b> offertes par '+esc(par):'')+'.</span></div><div class="gw-b"><button data-auth="signup">Créer mon compte</button><button class="gw-h" data-tutoopen="1">❓ Comment ça marche</button></div></div>';
}
/* ---------- Blackjack (pièces uniquement) ---------- */
const BJ_MIN=50,BJ_MAX=10000,BJ_CHIPS=[100,500,1000,5000,10000];
let bjBusy=false,bjSeen=new Set(),bjReveal=false,bjCid=0,bjFx='',bjAC=null;
function bjS(){const t=today();let b=state.bj;if(!b||b.day!==t)b=state.bj={day:t,n:0,bet:(b&&b.bet)||100,cur:b?b.cur:null,w:0,l:0};return b}
function bjBet(){const b=bjS();return Math.max(BJ_MIN,Math.min(b.bet||100,BJ_MAX,Math.floor(state.coins/50)*50))}
function bjRand(n){try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}catch(e){return Math.floor(Math.random()*n)}}
function bjCard(){return{r:['A','2','3','4','5','6','7','8','9','10','J','Q','K'][bjRand(13)],s:'♠♥♦♣'[bjRand(4)],id:Date.now().toString(36)+(bjCid++)}}
function bjCount(h){let v=0,a=0;for(const c of h){if(c.r==='A'){v+=11;a++}else v+=['J','Q','K'].includes(c.r)?10:+c.r}while(v>21&&a){v-=10;a--}return[v,a>0]}
const bjVal=h=>bjCount(h)[0],bjSoft=h=>bjCount(h)[1],bjIsBJ=h=>h.length===2&&bjVal(h)===21;
const bjSndOn=()=>lsGet('pc_bjsnd')!=='0';
function bjSnd(k){if(!bjSndOn())return;try{
  bjAC=bjAC||new(window.AudioContext||window.webkitAudioContext)();const a=bjAC,t=a.currentTime;if(a.state==='suspended')a.resume();
  const tone=(f,d,st,type,v)=>{const o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t+st);g.gain.setValueAtTime(v||.08,t+st);g.gain.exponentialRampToValueAtTime(.0001,t+st+d);o.connect(g);g.connect(a.destination);o.start(t+st);o.stop(t+st+d+.02)};
  if(k==='card'){const n=a.createBufferSource(),buf=a.createBuffer(1,Math.floor(a.sampleRate*.07),a.sampleRate),ch=buf.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=(Math.random()*2-1)*(1-i/ch.length);n.buffer=buf;const f=a.createBiquadFilter();f.type='highpass';f.frequency.value=2500;const g=a.createGain();g.gain.value=.22;n.connect(f);f.connect(g);g.connect(a.destination);n.start()}
  else if(k==='chip'){tone(1900,.05,0,'triangle',.07);tone(2600,.04,.03,'triangle',.05)}
  else if(k==='win')[523,659,784,1047].forEach((f,i)=>tone(f,.22,i*.09,'triangle',.09));
  else if(k==='bj')[523,659,784,1047,1319,1568].forEach((f,i)=>tone(f,.25,i*.08,'triangle',.09));
  else if(k==='lose'){tone(220,.25,0,'sawtooth',.045);tone(165,.35,.15,'sawtooth',.045)}
  else if(k==='push')tone(440,.15,0,'sine',.06);
  else if(k==='tick')tone(1500,.025,0,'square',.025);
}catch(e){}}
function renderBJ(){
  if(ui.bjView==='board')return renderBjBoard();
  if(state.bj&&state.bj.cur&&state.bj.cur.st==='dealer'&&!bjBusy)setTimeout(bjResume,50);
  const b=bjS(),c=b.cur,play=c&&c.st!=='done',dHide=c&&c.st==='play';
  const init=!!c&&c.p.length===2&&c.d.length===2&&c.p.concat(c.d).every(x=>!bjSeen.has(x.id));
  const rev=bjReveal;bjReveal=false;const fx=bjFx;bjFx='';
  const dv=c?(dHide?bjVal([c.d[0]]):bjVal(c.d)):'',pv=c?bjVal(c.p):'';
  const R=c&&c.st==='done'?({win:['Gagné !','+'+nf(c.bet*2)+' pièces','win'],bj:['Blackjack !','+'+nf(c.bet*2)+' pièces','win'],push:['Égalité','Mise rendue','push'],lose:[c.why==='bust'?'Dépassé !':'Perdu','−'+nf(c.bet)+' pièces','lose']})[c.res]:null;
  const hand=(h,isD)=>h.map((x,i)=>bjCardHtml(x,init?(isD?.22:0)+i*.44:0,isD&&dHide&&i===1,isD&&rev&&i===1&&!dHide)).join('');
  const ph='<div class="bj-ph"></div><div class="bj-ph"></div>';
  const lbl=(n,v,extra)=>'<div class="bj-lbl'+(init?' late':'')+'">'+n+(c?'<b>'+v+(extra||'')+'</b>':'')+'</div>';
  const won=R&&R[2]==='win';
  const chip=c&&(play||won||(fx&&R))?'<div class="bj-bet'+(fx==='lose'?' gone':'')+(won?' paid':'')+(init?' in':'')+'"><span class="stk"><i></i><i></i><i></i></span><b>'+(won?'+'+nf(c.bet*2):nf(c.bet))+'</b></div>':'';
  const table='<div class="bj-table'+(fx?' fx-'+(fx==='bj'?'win':fx):'')+'">'+
    '<div class="bj-shoe"><i></i><i></i><i></i></div>'+
    '<div class="bj-zone top">'+lbl('Croupier',dv,dHide?' + ?':'')+'<div class="bj-hand">'+(c?hand(c.d,true):ph)+'</div></div>'+
    '<div class="bj-mid">'+(R?'<div class="bj-res '+R[2]+(fx?' pop':'')+'"><b>'+R[0]+'</b><span>'+R[1]+'</span></div>':'<div class="bj-arc"><span>BLACKJACK · GAIN = MISE × 2</span><small>Le croupier tire jusqu\'à 16 et reste à 17</small></div>')+'</div>'+
    '<div class="bj-zone">'+'<div class="bj-hand">'+(c?hand(c.p,false):ph)+'</div>'+lbl('Vous',pv,c&&bjSoft(c.p)&&pv<21&&c.st==='play'?' <small>ou '+(pv-10)+'</small>':'')+'</div>'+
    chip+((fx==='win'||fx==='bj')?'<div class="bj-coins">'+'<i>🪙</i>'.repeat(fx==='bj'?14:9)+'</div>':'')+
  '</div>';
  let ctl;
  if(!session)ctl='<div class="bj-ctl"><p class="bj-note">Créez un compte gratuit pour jouer au blackjack avec vos pièces.</p><button class="bj-deal" data-auth="signup">Créer mon compte</button></div>';
  else if(play){const off=bjBusy||c.st!=='play';
    ctl='<div class="bj-ctl acts"><button class="bj-a hit" data-bj="hit"'+(off?' disabled':'')+'><i>＋</i>Tirer</button><button class="bj-a stand" data-bj="stand"'+(off?' disabled':'')+'><i>✋</i>Rester</button><button class="bj-a dbl" data-bj="double"'+(off||c.p.length!==2||state.coins<c.bet?' disabled':'')+'><i>×2</i>Doubler</button></div>'}
  else{const bet=bjBet(),ok=state.coins>=BJ_MIN;
    ctl='<div class="bj-ctl"><div class="bj-mise"><small>Votre mise</small><b>'+nf(bet)+'</b><small>pièces</small></div><div class="bj-chips">'+BJ_CHIPS.map(v=>'<button class="chip c'+v+(v===bet?' sel':'')+'" data-bjchip="'+v+'"'+(state.coins<v?' disabled':'')+'><span>'+(v>=1e6?(v/1e6)+'M':v>=1000?(v/1000)+'K':v)+'</span></button>').join('')+'</div>'+
    '<div class="bj-row"><button class="bj-mini" data-bjset="less">− 500</button><button class="bj-mini" data-bjset="more">+ 500</button><button class="bj-mini" data-bjset="half">½</button><button class="bj-mini" data-bjset="dbl">×2</button><button class="bj-mini" data-bjset="'+BJ_MAX+'">Max</button></div>'+
    gtkHtml()+'<button class="bj-deal" data-bj="deal"'+(ok?'':' disabled')+'>'+(c?'Rejouer':'Distribuer')+' · '+nf(bet)+' 🪙</button>'+(ok?'':'<p class="bj-note">Pas assez de pièces : revenez demain pour '+nf(DAILY)+' pièces.</p>')+'</div>'}
  if(bjFull)return {stage:table,ctl};
  return '<div class="bj-wrap"><div class="bj-top"><div class="bj-h"><b>🃏 Blackjack</b><small>Mise de '+BJ_MIN+' à '+nf(BJ_MAX)+' pièces · gagné = mise × 2</small></div><button class="bj-snd" data-bjsnd="1" title="Son">'+(bjSndOn()?'🔊':'🔇')+'</button></div>'+
    bjSeg()+'<div class="bj-info"><div><b>'+nf(state.coins)+'</b><small>pièces</small></div><div><b>'+(b.n||0)+'</b><small>parties aujourd\'hui</small></div><div><b><em class="g">'+(b.w||0)+'</em> – <em class="r">'+(b.l||0)+'</em></b><small>gagnées – perdues</small></div></div>'+
    table+ctl+'<p class="bj-rules">Blackjack (As + 10 ou figure) ou main plus forte que le croupier : vous récupérez <b>2 × votre mise</b>. Égalité : mise rendue. Au-delà de 21 : perdu. « Doubler » double la mise et donne une seule carte. Jeu gratuit, sans argent réel.</p></div>';
}
const BJ_BOARD_MIN=10;
async function loadBjBoard(){
  try{ui.bjBoard=await rpc('classement_blackjack',{})}catch(e){ui.bjBoard=isMissingFn(e)?'off':'err'}
  if(ui.tab==='bj'&&ui.bjView==='board')renderView();
}
function bjSeg(){return '<div class="seg mini bj-seg"><button data-bjview="play" class="'+(ui.bjView!=='board'?'on':'')+'">🃏 Jouer</button><button data-bjview="board" class="'+(ui.bjView==='board'?'on':'')+'">🏆 Classement</button></div>'}
function renderBjBoard(){
  const T=state.bjt||{n:0,w:0},b=ui.bjBoard,pct=T.n?Math.round(1000*T.w/T.n)/10:0;
  const me=session?'<div class="bj-me"><div><small>Votre taux de victoire</small><b>'+(T.n?String(pct).replace('.',',')+' %':'–')+'</b></div><div><small>Parties gagnées</small><b>'+nf(T.w||0)+' / '+nf(T.n||0)+'</b></div></div>'+(T.n<BJ_BOARD_MIN?'<p class="bj-note" style="margin:0 0 12px">Encore <b>'+(BJ_BOARD_MIN-T.n)+'</b> partie'+(BJ_BOARD_MIN-T.n>1?'s':'')+' pour entrer au classement.</p>':''):'';
  let list;
  if(b==null)list=skel('rows',6);
  else if(b==='off')list='<div class="empty">Le classement du blackjack arrive bientôt.</div>';
  else if(b==='err')list='<div class="empty">Impossible de charger le classement pour le moment.</div>';
  else if(!b.length)list='<div class="empty">Personne au classement pour l\'instant. Il faut au moins '+BJ_BOARD_MIN+' parties jouées.</div>';
  else list='<div class="board">'+b.map((r,i)=>{const moi=session&&r.pseudo.toLowerCase()===session.pseudo.toLowerCase();
    return '<div class="brow r'+(i+1)+(moi?' me':'')+'" data-prof="'+esc(r.pseudo)+'" role="button" tabindex="0"><span class="rk">'+(i<3?['🥇','🥈','🥉'][i]:i+1)+'</span><span class="who">'+pav(r.pseudo,r.deco)+'<span class="wn"><span class="nm">'+pname(r.pseudo,r.deco,moi?' <small>(vous)</small>':'')+'</span><small>'+nf(r.gagnees)+' gagnées sur '+nf(r.parties)+'</small></span></span><span class="val"><b>'+String(r.taux).replace('.',',')+' %</b><small>de victoires</small></span></div>'}).join('')+'</div>';
  return '<div class="bj-wrap"><div class="bj-top"><div class="bj-h"><b>🏆 Classement Blackjack</b><small>Classé par pourcentage de parties gagnées · '+BJ_BOARD_MIN+' parties minimum</small></div></div>'+bjSeg()+me+list+'</div>';
}
function bjRender(){if(ui.gmOpen&&gGame()==='bj')gmRender();renderHeader()}
function bjSettle(res,why){
  const b=bjS(),c=b.cur;if(!c||c.st==='done')return;
  c.st='done';c.res=res;c.why=why||'';
  const T=state.bjt=state.bjt||{n:0,w:0,l:0,p:0};T.n++;if(res==='win'||res==='bj')T.w++;else if(res==='push')T.p++;else T.l++;
  if(res==='win'||res==='bj'){c.tkb=c.tk?gtkBonus(c.bet*2,c.bet):0;state.coins+=c.bet*2+c.tkb;b.w=(b.w||0)+1;if(c.tkb)setTimeout(()=>toast('🎟️ Ticket : +'+nf(c.tkb)+' pièces en plus'),900)}
  else if(res==='push')state.coins+=c.bet;
  else b.l=(b.l||0)+1;
  b.bet=Math.min(Math.max(c.bet/(c.dbl?2:1),BJ_MIN),BJ_MAX);
  bjFx=res;bjSnd(res);if(res==='win'||res==='bj')winFx();track('game',{g:'bj',win:res==='win'||res==='bj'});if(res==='bj')unlockBadge('bj21');try{if(navigator.vibrate)navigator.vibrate(res==='lose'?[60,40,60]:res==='push'?20:[30,30,30,30,120])}catch(e){}
  save();bjBusy=false;bjRender();
}
function bjDealer(){
  if(!bjS().cur)return;bjBusy=true;
  const step=()=>{const cur=bjS().cur;if(!cur||cur.st!=='dealer')return;
    if(bjVal(cur.d)<17){cur.d.push(bjCard());save();bjRender();setTimeout(step,850);return}
    const p=bjVal(cur.p),d=bjVal(cur.d);
    setTimeout(()=>bjSettle(d>21||p>d?'win':p===d?'push':'lose'),500)};
  setTimeout(step,900);
}
function bjAction(a){
  const b=bjS();
  if(a==='deal'){
    if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer au blackjack.');return}
    if(bjBusy)return;
    const bet=bjBet();
    if(state.coins<bet){toast('Pas assez de pièces');return}
    state.coins-=bet;b.n=(b.n||0)+1;b.bet=bet;bjSeen=new Set();bjReveal=false;bjFx='';
    b.cur={tk:gtkUse(),bet,dbl:false,st:'play',p:[bjCard(),bjCard()],d:[bjCard(),bjCard()]};
    save();bjBusy=true;bjSnd('chip');bjRender();
    const w=document.querySelector('.bj-wrap');if(w&&w.scrollIntoView)try{w.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}
    setTimeout(()=>{bjBusy=false;const c=bjS().cur;if(!c)return;
      const pb=bjIsBJ(c.p),db=bjIsBJ(c.d);
      if(pb||db){bjBusy=true;c.st='dealer';bjReveal=true;bjRender();setTimeout(()=>bjSettle(pb&&db?'push':pb?'bj':'lose'),900);return}
      bjRender()},1500);
    return}
  const c=b.cur;if(!c||c.st!=='play'||bjBusy)return;
  const bust=()=>setTimeout(()=>{c.st='dealer';bjReveal=true;bjRender();setTimeout(()=>bjSettle('lose','bust'),700)},750);
  if(a==='hit'){c.p.push(bjCard());save();
    const v=bjVal(c.p);
    if(v>21){bjBusy=true;bjRender();bust();return}
    if(v===21){bjBusy=true;bjRender();setTimeout(()=>{bjBusy=false;bjAction('stand')},750);return}
    bjRender();return}
  if(a==='double'){if(c.p.length!==2||state.coins<c.bet)return;
    state.coins-=c.bet;c.bet*=2;c.dbl=true;c.p.push(bjCard());save();bjBusy=true;bjSnd('chip');bjRender();
    if(bjVal(c.p)>21)bust();else setTimeout(()=>{bjBusy=false;bjAction('stand')},850);return}
  if(a==='stand'){c.st='dealer';bjReveal=true;save();bjRender();bjDealer()}
}
/* ---------- Mini-jeux : roulette, machine à sous, plinko (pièces uniquement) ---------- */
const GAMES=[{id:'bj',ic:'🃏',n:'Blackjack',s:'Battez le croupier · gain ×2'},{id:'rl',ic:'🎡',n:'Roulette',s:'Couleur, douzaine ou numéro · jusqu\'à ×36'},{id:'sl',ic:'🎰',n:'Machine à sous',s:'3 symboles alignés · jusqu\'à ×150'},{id:'pl',ic:'🔻',n:'Plinko',s:'La bille rebondit · jusqu\'à ×16'},{id:'cr',ic:'🚀',n:'Crash du ballon',s:'Encaisse avant l\'explosion · sans limite'},{id:'tb',ic:'🥅',n:'Tirs au but',s:'12 zones, un vrai gardien · jusqu\'à ×55'},{id:'mn',ic:'💣',n:'Mines',s:'Évite les mines · jusqu\'à ×1 000+'},{id:'gt',ic:'🎟️',n:'Gratte-ticket',s:'3 symboles identiques · jusqu\'à ×50'},{id:'jp',ic:'👑',n:'Méga-jackpot',s:'Un jackpot commun à tous les joueurs'},{id:'hl',ic:'🃏',n:'Plus haut / plus bas',s:'Devine la carte suivante · encaisse quand tu veux'},{id:'tw',ic:'🗼',n:'La Tour',s:'Grimpe sans tomber · jusqu\'à ×24'},{id:'bn',ic:'🥤',n:'Bonneteau',s:'Trouve la balle · ×2,8'},{id:'ch',ic:'🏇',n:'Course de chevaux',s:'6 chevaux · jusqu\'à ×19'},{id:'rf',ic:'🎡',n:'Roue de la fortune',s:'Fais tourner · jusqu\'à ×20'},{id:'de',ic:'🎲',n:'Dés',s:'Choisis ton risque · jusqu\'à ×9,7'},{id:'pf',ic:'🪙',n:'Pile ou face',s:'Double ou encaisse'},{id:'kn',ic:'🎯',n:'Keno',s:'10 numéros sur 40 · gros gains'},{id:'bc',ic:'🎴',n:'Baccarat',s:'Joueur, Banquier ou Égalité'},{id:'po',ic:'♠️',n:'Poker',s:'En face à face contre un ami'}];
let gBusy=false,gFx=null;
function gGame(){if(!ui.game)ui.game=lsGet('pc_game')||'bj';if(!GAMES.some(g=>g.id===ui.game&&g.id!=='po'))ui.game='bj';return ui.game}
function gSt(g){state.gst=state.gst||{};return state.gst[g]=state.gst[g]||{n:0,w:0,best:0}}
function gCoins(){const c=$('#gmCoins');if(c)c.textContent=nf(state.coins);renderHeader()}
const GTK_PCT=.1,GTK_CAP=100000;
function gtkUse(){if(ui.gTk&&(state.inv.gboost||0)>0){state.inv.gboost--;ui.gTk=false;return 1}ui.gTk=false;return 0}
function gtkBonus(win,bet){return win>bet?Math.min(GTK_CAP,Math.floor(win*GTK_PCT)):0}
function gtkHtml(){if(!session)return '';const n=state.inv.gboost||0,dis=(gBusy||bjBusy)?' disabled':'';
  if(n>0)return '<button class="gtk'+(ui.gTk?' on':'')+'" data-gtk="1"'+dis+'><i>🎟️</i><span>'+(ui.gTk?'Ticket +10 % activé pour ce tour':'Utiliser un ticket +10 % pour ce tour')+'</span><b>'+(ui.gTk?'✓':'×'+n)+'</b></button>';
  return '<button class="gtk buy" data-buy="gboost"'+(state.coins<250000?' disabled':'')+dis+'><i>🎟️</i><span>Ticket +10 % sur le prochain gain</span><b>250 000 🪙</b></button>'}
function gStart(g,bet,win,extra){state.coins-=bet;state.gpend={g,bet,win,extra:extra||null,tk:gtkUse()};gSt(g).n++;save();gCoins()}
function gFinish(quiet){const p=state.gpend;if(!p)return null;state.gpend=null;
  if(p.tk){p.tkb=gtkBonus(p.win,p.bet);p.win+=p.tkb}
  if(p.win>0){state.coins+=p.win;const S=gSt(p.g);if(p.win>p.bet)S.w++;S.best=Math.max(S.best||0,p.win-p.bet)}
  save();gCoins();
  track('game',{g:p.g,win:p.win>p.bet});if(p.g==='sl'&&p.extra&&p.extra.res&&p.extra.res[0]===p.extra.res[1]&&p.extra.res[1]===p.extra.res[2])unlockBadge('slot');
  if(!quiet){const k=p.win>p.bet?'win':p.win===p.bet?'push':'lose';gFx={g:p.g,k,bet:p.bet,win:p.win,tkb:p.tkb||0,tk:p.tk};if(k==='win')winFx();bjSnd(k);try{if(navigator.vibrate)navigator.vibrate(k==='lose'?[60,40,60]:k==='push'?20:[30,30,30,30,120])}catch(e){}}
  return p}
setInterval(()=>{if(state&&state.gpend&&!gBusy)gFinish(true)},4000);
function gFxHtml(g){const f=gFx&&gFx.g===g?gFx:null;if(!f)return '';gFx=null;
  const t=f.k==='win'?['Gagné !','+'+nf(f.win)+' pièces','win']:f.k==='push'?['Remboursé','Mise rendue','push']:[f.win>0?'Presque…':'Perdu',f.win>0?'+'+nf(f.win)+' pièces':'−'+nf(f.bet)+' pièces','lose'];
  return '<div class="gm-res"><div class="bj-res '+t[2]+' pop"><b>'+t[0]+'</b><span>'+t[1]+'</span>'+(f.tkb?'<em class="gtk-fx">🎟️ dont +'+nf(f.tkb)+' grâce au ticket</em>':f.tk?'<em class="gtk-fx">🎟️ ticket utilisé</em>':'')+'</div>'+(f.k==='win'?'<div class="bj-coins gm-coins">'+'<i>🪙</i>'.repeat(f.win>=f.bet*5?14:9)+'</div>':'')+'</div>'}
function gBetCtl(act,label){
  if(!session)return '<div class="gmv-bet"><button class="bj-deal" data-auth="signup">Créer mon compte pour jouer</button></div>';
  const bet=bjBet(),ok=state.coins>=BJ_MIN;
  return '<div class="gmv-bet">'+gtkHtml()+'<div class="bj-chips">'+BJ_CHIPS.map(v=>'<button class="chip c'+v+(v===bet?' sel':'')+'" data-bjchip="'+v+'"'+(state.coins<v||gBusy?' disabled':'')+'><span>'+(v>=1e6?(v/1e6)+'M':v>=1000?(v/1000)+'K':v)+'</span></button>').join('')+'</div>'+
    (ok?'<button class="bj-deal" data-gplay="'+act+'"'+(gBusy?' disabled':'')+'>'+(gBusy?'…':label+' · '+nf(bet)+' 🪙')+'</button>':'<p class="bj-note">Pas assez de pièces : revenez demain pour '+nf(DAILY)+' pièces.</p>')+'</div>'}
function gRefresh(){if(ui.gmOpen)gmRender();else if(ui.tab==='bj'){renderView();renderHeader()}}

/* Accueil des jeux (onglet) */
function renderGames(){
  if(state.gpend&&!gBusy)gFinish(true);
  if(ui.bjView==='board')return '<div class="gm-wrap"><button class="back" data-bjview="play">← Mini-jeux</button></div>'+renderBjBoard();
  return (window.clubBanner?clubBanner():'')+survBanner(true)+'<div class="gm-wrap"><div class="gm-title"><b>🎮 Mini-jeux</b><span>🪙 '+nf(state.coins)+' pièces</span></div><div class="gm-list">'+
    GAMES.map(x=>'<button class="gm-c g-'+x.id+'" data-game="'+x.id+'"><i>'+x.ic+'</i><span><b>'+x.n+'</b><small>'+x.s+'</small></span><em>Jouer ›</em></button>').join('')+'</div>'+
    tournoiCard()+'<button class="gm-board" data-bjview="board">🏆 Classement du blackjack</button>'+
    '<p class="bj-rules">Les jeux se jouent avec vos pièces (mise de '+BJ_MIN+' à '+nf(BJ_MAX)+'). Jeux gratuits, sans argent réel.</p></div>'}

/* Jeu en plein écran */
function gmOpen(g){if(gBusy)return;ui.game=g;lsSet('pc_game',g);ui.bjView='play';ui.gmOpen=true;$('#gmView').classList.add('open');ovLock();ovPush('gm');bjSnd('chip');gmRender()}
function gmClose(){if(!ui.gmOpen)return;if(MG.run)mgCash(true);if(MG.run)mgEnd(MG.run.bet);if(MG.gt&&!MG.gt.done)gtAll();ui.gmOpen=false;$('#gmView').classList.remove('open');ovLock();if(state.gpend&&!gBusy)gFinish(true);renderView();renderHeader()}
const GM_HELP={
  bj:'Approchez-vous de 21 sans dépasser. Blackjack (As + 10 ou figure) ou main plus forte que le croupier : vous récupérez <b>2 × votre mise</b>. Égalité : mise rendue. « Doubler » double la mise et donne une seule carte. Le croupier tire jusqu\'à 16 et reste à 17.',
  rl:'Roulette européenne (0 à 36). Touchez une case du tapis pour choisir votre pari, puis lancez la bille. Rouge/Noir, Pair/Impair, 1-18/19-36 : <b>×2</b>. Douzaine ou colonne (2:1) : <b>×3</b>. Numéro exact : <b>×36</b>. Le 0 fait perdre tous les paris sauf « numéro 0 ».',
  sl:'Alignez 3 symboles identiques sur la ligne rouge :<br>7️⃣7️⃣7️⃣ ×150 · 💎💎💎 ×60 · ⭐⭐⭐ ×30 · 🔔🔔🔔 ×20<br>🍉🍉🍉 ×12 · 🍋🍋🍋 ×10 · 🍒🍒🍒 ×8<br>2 symboles identiques : ×1,4.',
  cr:'Le ballon monte et le multiplicateur grimpe : ×1,5… ×2… ×10… Il peut <b>éclater à tout moment</b>. Touchez <b>Encaisser</b> avant l\'explosion pour gagner votre mise × le multiplicateur. S\'il éclate avant, la mise est perdue. Si vous quittez le jeu pendant le vol, la mise est perdue.',
  tb:'Choisissez un coin (gauche, milieu ou droite) : le gardien plonge au hasard. But = votre gain grimpe (×1,44 puis ×2,16, ×3,24, ×4,86, ×7,29… jusqu\'à ×55,35 au 10e but). Arrêt = tout est perdu. Encaissez quand vous voulez.',
  mn:'Une grille de 25 cases cache des mines (1, 3, 5 ou 10, à vous de choisir). Chaque case sûre fait monter le gain. Encaissez quand vous voulez : une mine et tout est perdu. Plus il y a de mines, plus ça monte vite.',
  gt:'Grattez les 9 cases du ticket. 3 symboles identiques = gagné :<br>💎 ×50 · 7️⃣ ×20 · ⭐ ×10 · ⚽ ×5 · 🍀 ×2 · 🪙 ×1 (mise rendue).',
  de:'Choisis ta limite (moins de 10, 25, 50, 75 ou 90) puis lance le dé (0 à 100). S\'il fait moins que ta limite, tu gagnes. Plus la limite est basse, plus le gain est gros (jusqu\'à <b>×9,7</b>).',
  hl:'Une carte est retournée (As = 1, Roi = 13). Devine si la suivante sera <b>plus haute ou égale</b>, ou <b>plus basse ou égale</b>. Chaque bonne réponse multiplie ton gain. Une erreur et tout est perdu. Encaisse quand tu veux.',
  rf:'La roue a 50 cases : ×1,5, ×2, ×5 et une case <b>×20</b>. Les cases noires (×0) font perdre la mise.',
  pf:'Choisis pile ou face. Gagné : ton gain est multiplié par 1,94. Tu peux rejouer pour doubler encore, ou encaisser. Perdu : tout est perdu.',
  ch:'Choisis un cheval puis lance la course. S\'il gagne, tu reçois ta mise × sa cote. Les favoris gagnent plus souvent mais rapportent moins.',
  tw:'8 étages de 3 cases : à chaque étage, une case est piégée. Chaque étage réussi fait monter le gain (jusqu\'à <b>×24</b>). Encaisse quand tu veux, un piège et tout est perdu.',
  kn:'Choisis de 1 à 10 numéros sur 40. 10 boules sont tirées. Plus tu as de bons numéros, plus tu gagnes : le tableau sous la grille montre les gains.',
  jg:'Le curseur bouge sur la barre : touche « Jongler » quand il est dans la <b>zone verte</b>. Chaque jongle réussi multiplie ton gain par 1,5. Mais entre deux jongles, le multiplicateur <b>baisse vite</b> : s\'il tombe à 0, c\'est perdu. S\'il est passé sous ×1, le jongle suivant le remet à ×1 (et il reste stable à ×1 jusqu\'au prochain jongle). Raté = tout est perdu. Encaisse quand tu veux.',
  lf:'Le curseur bouge sur la barre : touche « Tirer » quand il est dans la <b>zone verte</b>. Chaque panier multiplie ton gain par 1,6. Mais entre deux tirs, le multiplicateur <b>baisse vite</b> : s\'il tombe à 0, c\'est perdu. S\'il est passé sous ×1, le panier suivant le remet à ×1 (et il reste stable à ×1 jusqu\'au prochain panier). Raté = tout est perdu. Encaisse quand tu veux.',
  bn:'La balle est cachée sous un des 3 gobelets, puis les gobelets sont mélangés. Touche le bon gobelet pour gagner <b>×2,9</b> ta mise (1 chance sur 3).',
  bc:'Parie sur la main qui sera la plus proche de 9 : <b>Joueur ×2</b>, <b>Banquier ×1,95</b> ou <b>Égalité ×9</b>. Les figures et les 10 valent 0. En cas d\'égalité, les paris Joueur et Banquier sont remboursés.',
  jp:'À chaque partie, 2 % de la mise de tous les joueurs vont dans le <b>Méga-jackpot</b>. 👑👑👑 fait gagner tout le jackpot ! Les autres combinaisons : 💎×40, 7️⃣×20, ⭐×10, ⚽×5, 🍀×3, 2 symboles pareils ×1,5.',
  pl:'La bille tombe au hasard à gauche ou à droite sur chaque clou. Les bords rapportent le plus (jusqu\'à <b>×16</b>), le milieu rapporte moins que la mise (×0,5).'};
function gmRender(){
  if(!ui.gmOpen)return;const g=gGame(),G=GAMES.find(x=>x.id===g);
  if(state.gpend&&!gBusy)gFinish(true);
  const P=g!=='bj'&&typeof window[g+'Parts']==='function'?window[g+'Parts']():bjParts();
  $('#gmBox').innerHTML='<div class="gmv-top"><button class="gmv-x" data-gmclose="1" aria-label="Retour">←</button><div class="gmv-t"><b>'+G.ic+' '+G.n+'</b></div><span class="gmv-c">🪙 <b id="gmCoins">'+nf(state.coins)+'</b></span><button class="gmv-i" data-gmhelp="'+g+'" aria-label="Règles">?</button><button class="gmv-i" data-bjsnd="1" aria-label="Son">'+(bjSndOn()?'🔊':'🔇')+'</button></div>'+
    '<div class="gmv-stage s-'+g+'">'+P.stage+'</div><div class="gmv-ctl">'+P.ctl+'</div>'}
function bjParts(){bjFull=true;let r;try{r=renderBJ()}finally{bjFull=false}return r}
let bjFull=false;

/* Roulette européenne — cylindre réaliste en relief (canvas) : le cylindre tourne doucement, la bille est lancée en sens inverse, roule sur la piste, tape un losange et rebondit dans les cases */
const RL_ORDER=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
const RL_RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const RL_BETS={red:['Rouge',2,n=>RL_RED.has(n)],black:['Noir',2,n=>n>0&&!RL_RED.has(n)],even:['Pair',2,n=>n>0&&n%2===0],odd:['Impair',2,n=>n%2===1],low:['1-18',2,n=>n>=1&&n<=18],high:['19-36',2,n=>n>=19],d1:['1re douzaine',3,n=>n>=1&&n<=12],d2:['2e douzaine',3,n=>n>=13&&n<=24],d3:['3e douzaine',3,n=>n>=25],c1:['Colonne 1-34',3,n=>n>0&&n%3===1],c2:['Colonne 2-35',3,n=>n>0&&n%3===2],c3:['Colonne 3-36',3,n=>n>0&&n%3===0]};
let rlLast=null;
const rlCol=n=>n===0?'g':RL_RED.has(n)?'r':'b';
const RL_A=Math.PI*2/37,RL_SE=.68,RL_CE=.733,RL_BR=.029,RL_RAT=.43*(2.24*.68+.38*.733)+.06;
const RL={rho:Math.random()*6.28,w:.32,idle:.32,rel:RL_A*5,spin:null,raf:0,lastT:0,cv:null,W:0,dpr:1,bg:null,tex:null,roll:null};
const rlSm=k=>k<=0?0:k>=1?1:k*k*(3-2*k);
function rlGeo(W){const S=W*.43;return {W,H:Math.round(W*RL_RAT),S,CX:W/2,CY:W*.03+S*(1.12*RL_SE+.16*RL_CE+.02)}}
function rlP(G,r,t,y){return [G.CX+r*Math.cos(t)*G.S,G.CY+r*Math.sin(t)*G.S*RL_SE-y*G.S*RL_CE]}
function rlEll(x,G,r,y){x.beginPath();x.ellipse(G.CX,G.CY-y*G.S*RL_CE,r*G.S,r*G.S*RL_SE,0,0,Math.PI*2)}
function rlWood(x,G,r,y,a,b){const g=x.createLinearGradient(G.CX-r*G.S,0,G.CX+r*G.S,0);g.addColorStop(0,b);g.addColorStop(.32,a);g.addColorStop(.55,a);g.addColorStop(1,b);return g}
/* décor fixe : socle en bois, piste de la bille, losanges, fosse du cylindre */
function rlBuildBg(G,dpr){
  const c=document.createElement('canvas');c.width=Math.round(G.W*dpr);c.height=Math.round(G.H*dpr);const x=c.getContext('2d');x.scale(dpr,dpr);
  const S=G.S,Y=y=>G.CY-y*S*RL_CE;
  // ombre au sol
  x.save();x.translate(G.CX,Y(-.24)+S*.05);x.scale(1,RL_SE);const sh=x.createRadialGradient(0,0,S*.6,0,0,S*1.32);sh.addColorStop(0,'rgba(0,0,0,.62)');sh.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=sh;x.beginPath();x.arc(0,0,S*1.32,0,7);x.fill();x.restore();
  // flanc du socle (cylindre)
  const R=1.12,yt=.16,yb=-.22;
  x.beginPath();x.moveTo(G.CX-R*S,Y(yt));x.lineTo(G.CX-R*S,Y(yb));x.ellipse(G.CX,Y(yb),R*S,R*S*RL_SE,0,Math.PI,0,true);x.lineTo(G.CX+R*S,Y(yt));x.ellipse(G.CX,Y(yt),R*S,R*S*RL_SE,0,0,Math.PI,false);x.closePath();
  const side=x.createLinearGradient(G.CX-R*S,0,G.CX+R*S,0);side.addColorStop(0,'#1c0c04');side.addColorStop(.18,'#5a2a10');side.addColorStop(.38,'#7c3d17');side.addColorStop(.6,'#4a210c');side.addColorStop(1,'#140803');x.fillStyle=side;x.fill();
  // filet doré sur le flanc
  x.save();x.lineWidth=S*.012;x.strokeStyle='#caa14d';x.beginPath();x.ellipse(G.CX,Y(.06),R*S,R*S*RL_SE,0,0,Math.PI);x.stroke();x.lineWidth=S*.005;x.strokeStyle='rgba(255,230,160,.7)';x.beginPath();x.ellipse(G.CX,Y(-.14),R*S,R*S*RL_SE,0,0,Math.PI);x.stroke();x.restore();
  // dessus du socle : acajou verni
  rlEll(x,G,R,yt);x.fillStyle=rlWood(x,G,R,yt,'#8e4a1f','#3a1807');x.fill();
  x.save();rlEll(x,G,R,yt);x.clip();x.globalAlpha=.16;for(let k=0;k<46;k++){const rr=1.0+Math.random()*.12;x.strokeStyle=Math.random()<.5?'#2a1004':'#c27a3e';x.lineWidth=.6+Math.random()*1.2;rlEll(x,G,rr,yt);x.stroke()}x.restore();
  x.lineWidth=S*.008;x.strokeStyle='#d8b25e';rlEll(x,G,1.075,yt);x.stroke();
  // piste de la bille (cuvette vernie)
  rlEll(x,G,1.0,yt);x.fillStyle='#1a0a03';x.fill();
  rlEll(x,G,1.0,.12);const tr=x.createRadialGradient(G.CX,Y(.12),S*.5,G.CX,Y(.12),S*1.02);tr.addColorStop(0,'#2b1408');tr.addColorStop(.86,'#4c240e');tr.addColorStop(1,'#6b3717');x.save();x.translate(0,0);x.fillStyle=tr;x.fill();x.restore();
  x.save();rlEll(x,G,1.0,.12);x.clip();x.globalAlpha=.55;x.lineWidth=S*.03;x.strokeStyle='rgba(255,220,180,.18)';x.beginPath();x.ellipse(G.CX,Y(.12),.95*S,.95*S*RL_SE,0,Math.PI*1.05,Math.PI*1.55);x.stroke();x.restore();
  // marche vers le tablier
  rlEll(x,G,.86,.12);x.fillStyle='#120602';x.fill();
  rlEll(x,G,.86,.07);const ap=x.createRadialGradient(G.CX,Y(.07),S*.62,G.CX,Y(.07),S*.86);ap.addColorStop(0,'#1b0f08');ap.addColorStop(1,'#3a2214');x.fillStyle=ap;x.fill();
  x.lineWidth=S*.006;x.strokeStyle='rgba(216,178,94,.55)';rlEll(x,G,.86,.07);x.stroke();
  // losanges chromés (déflecteurs)
  for(let k=0;k<8;k++){const t=k*Math.PI/4+Math.PI/8,r=.78,lng=k%2?.075:.05,wd=k%2?.022:.034;
    const c0=rlP(G,r,t,.075),pa=rlP(G,r+lng,t,.07),pb=rlP(G,r-lng,t,.07),pc=rlP(G,Math.hypot(r,wd),t+Math.atan2(wd,r),.07),pd=rlP(G,Math.hypot(r,wd),t-Math.atan2(wd,r),.07);
    x.fillStyle='rgba(0,0,0,.45)';x.beginPath();x.moveTo(pa[0]+3,pa[1]+2);x.lineTo(pc[0]+3,pc[1]+2);x.lineTo(pb[0]+3,pb[1]+2);x.lineTo(pd[0]+3,pd[1]+2);x.closePath();x.fill();
    const lit=Math.sin(t)<0;x.fillStyle=lit?'#f4f6fa':'#9aa3b2';x.beginPath();x.moveTo(pa[0],pa[1]);x.lineTo(c0[0],c0[1]-S*.012);x.lineTo(pb[0],pb[1]);x.lineTo(pc[0],pc[1]);x.closePath();x.fill();
    x.fillStyle=lit?'#a7afbd':'#e6e9ef';x.beginPath();x.moveTo(pa[0],pa[1]);x.lineTo(c0[0],c0[1]-S*.012);x.lineTo(pb[0],pb[1]);x.lineTo(pd[0],pd[1]);x.closePath();x.fill()}
  // fosse du cylindre
  rlEll(x,G,.705,.07);x.fillStyle='#0a0503';x.fill();
  return c}
/* cylindre vu de dessus (il est ensuite tourné et écrasé en perspective) */
function rlBuildTex(px){
  const c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');x.translate(px/2,px/2);const K=px/2/.7;
  const sec=(r0,r1,a0,a1)=>{x.beginPath();x.arc(0,0,r1*K,a0,a1);x.arc(0,0,r0*K,a1,a0,true);x.closePath()};
  const base={r:['#c3132b','#7d0a19'],b:['#1d1f25','#0b0c10'],g:['#0f8f4e','#06502b']};
  RL_ORDER.forEach((n,i)=>{const a0=(i-.5)*RL_A,a1=(i+.5)*RL_A,C=base[rlCol(n)];
    sec(.575,.70,a0,a1);const g=x.createRadialGradient(0,0,.575*K,0,0,.7*K);g.addColorStop(0,C[0]);g.addColorStop(1,C[1]);x.fillStyle=g;x.fill();
    sec(.445,.575,a0,a1);const h=x.createRadialGradient(0,0,.445*K,0,0,.575*K);h.addColorStop(0,C[1]);h.addColorStop(.45,C[0]);h.addColorStop(1,C[1]);x.fillStyle=h;x.fill();
    x.save();x.rotate(i*RL_A);x.translate(.638*K,0);x.rotate(Math.PI/2);x.fillStyle='#fbf6e8';x.font='700 '+Math.round(.068*K)+'px Sora,Inter,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(n),0,0);x.restore()});
  for(let i=0;i<37;i++){const a=(i+.5)*RL_A,ca=Math.cos(a),sa=Math.sin(a);
    x.strokeStyle='#d6b45f';x.lineWidth=K*.006;x.beginPath();x.moveTo(ca*.575*K,sa*.575*K);x.lineTo(ca*.70*K,sa*.70*K);x.stroke();
    x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=K*.014;x.beginPath();x.moveTo(ca*.447*K+2,sa*.447*K+2);x.lineTo(ca*.573*K+2,sa*.573*K+2);x.stroke();
    const fg=x.createLinearGradient(ca*.45*K,sa*.45*K,ca*.57*K,sa*.57*K);fg.addColorStop(0,'#8d96a6');fg.addColorStop(.5,'#ffffff');fg.addColorStop(1,'#9aa3b2');x.strokeStyle=fg;x.lineWidth=K*.012;x.beginPath();x.moveTo(ca*.447*K,sa*.447*K);x.lineTo(ca*.573*K,sa*.573*K);x.stroke()}
  const ring=(r,w,col)=>{x.strokeStyle=col;x.lineWidth=w*K;x.beginPath();x.arc(0,0,r*K,0,7);x.stroke()};
  ring(.695,.012,'#e3c06a');ring(.575,.008,'#d6b45f');ring(.447,.01,'#cfd5df');
  // cône central en marqueterie
  for(let k=0;k<16;k++){x.beginPath();x.moveTo(0,0);x.arc(0,0,.44*K,k*Math.PI/8,(k+1)*Math.PI/8);x.closePath();x.fillStyle=k%2?'#6b3412':'#8a4a1d';x.fill()}
  const cg=x.createRadialGradient(0,0,.06*K,0,0,.44*K);cg.addColorStop(0,'rgba(255,214,150,.28)');cg.addColorStop(.6,'rgba(0,0,0,0)');cg.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=cg;x.beginPath();x.arc(0,0,.44*K,0,7);x.fill();
  ring(.3,.006,'rgba(227,192,106,.75)');
  return c}
/* position de la bille : u de 0 à 1 sur toute la durée du lancer */
function rlBallAt(s,u){
  const P=1-Math.pow(1-u,2.4);let osc=0;
  if(u>.73){const v=u-.73,fade=u<.9?1:1-rlSm((u-.9)/.08);osc=s.A*Math.sin(v*s.f)*Math.exp(-v*9)*fade}
  const rel=s.b0+s.D*P+osc;let r,h=0;
  if(u<.035){const k=rlSm(u/.035);r=s.r0+(.95-s.r0)*k;h=Math.sin(Math.PI*k)*.12}
  else if(u<.55)r=.95+.004*Math.sin(u*90);
  else if(u<.665){const k=(u-.55)/.115;r=.95-.16*k*k;if(u>.628){const q=(u-.628)/.037;r+=.05*Math.sin(Math.PI*q);h=.07*Math.sin(Math.PI*q)}}
  else if(u<.73){const k=(u-.665)/.065;r=.79-.195*rlSm(k);h=.045*Math.sin(Math.PI*k)}
  else{const v=u-.73,dec=Math.exp(-v*14),end=u<.95?1:1-rlSm((u-.95)/.05);r=.505+.09*Math.abs(Math.cos(v*s.hf))*dec*end;h=.035*Math.abs(Math.sin(v*s.hf))*dec}
  return {rel,r,h}}
const rlSurf=r=>r>.86?.12:r>.705?.07:-.02;
function rlDraw(x,G,b){
  const S=G.S;x.clearRect(0,0,G.W,G.H);x.drawImage(RL.bg,0,0,G.W,G.H);
  // cylindre qui tourne
  x.save();x.translate(G.CX,G.CY+.02*S*RL_CE);x.scale(1,RL_SE);x.rotate(RL.rho);x.drawImage(RL.tex,-.7*S,-.7*S,1.4*S,1.4*S);x.restore();
  // reflet de lumière fixe sur le vernis
  x.save();rlEll(x,G,.7,-.02);x.clip();const gl=x.createRadialGradient(G.CX-.28*S,G.CY-.26*S,S*.02,G.CX-.28*S,G.CY-.26*S,S*.75);gl.addColorStop(0,'rgba(255,255,255,.2)');gl.addColorStop(.5,'rgba(255,255,255,.04)');gl.addColorStop(1,'rgba(0,0,0,.28)');x.fillStyle=gl;x.fillRect(0,0,G.W,G.H);x.restore();
  // tourelle et croisillon chromés
  const yA=.15,L=.2,arms=[0,1,2,3].map(k=>RL.rho+k*Math.PI/2+Math.PI/4).sort((a,b)=>Math.sin(a)-Math.sin(b));
  const c0=rlP(G,0,0,yA),base0=rlP(G,0,0,-.02);
  x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(base0[0]+S*.02,base0[1]+S*.01,S*.11,S*.11*RL_SE,0,0,7);x.fill();
  const tg=x.createLinearGradient(G.CX-S*.07,0,G.CX+S*.07,0);tg.addColorStop(0,'#7c6224');tg.addColorStop(.35,'#ffe7a3');tg.addColorStop(.7,'#c49a3f');tg.addColorStop(1,'#5d4517');
  x.fillStyle=tg;x.beginPath();x.moveTo(G.CX-S*.065,base0[1]);x.lineTo(G.CX-S*.03,c0[1]);x.lineTo(G.CX+S*.03,c0[1]);x.lineTo(G.CX+S*.065,base0[1]);x.ellipse(G.CX,base0[1],S*.065,S*.065*RL_SE,0,0,Math.PI);x.closePath();x.fill();
  const arm=t=>{const e=rlP(G,L,t,yA);const ag=x.createLinearGradient(c0[0],c0[1],e[0],e[1]);ag.addColorStop(0,'#fff3c9');ag.addColorStop(1,'#a77e2c');x.strokeStyle=ag;x.lineCap='round';x.lineWidth=S*.026;x.beginPath();x.moveTo(c0[0],c0[1]);x.lineTo(e[0],e[1]);x.stroke();
    const kg=x.createRadialGradient(e[0]-S*.01,e[1]-S*.012,S*.003,e[0],e[1],S*.032);kg.addColorStop(0,'#fffbe8');kg.addColorStop(.5,'#e2bd62');kg.addColorStop(1,'#6e521c');x.fillStyle=kg;x.beginPath();x.arc(e[0],e[1],S*.03,0,7);x.fill()};
  arms.filter(t=>Math.sin(t)<0).forEach(arm);
  const cap=x.createRadialGradient(c0[0]-S*.015,c0[1]-S*.03,S*.004,c0[0],c0[1]-S*.012,S*.05);cap.addColorStop(0,'#fffdf2');cap.addColorStop(.45,'#eac772');cap.addColorStop(1,'#6a4e19');x.fillStyle=cap;x.beginPath();x.arc(c0[0],c0[1]-S*.012,S*.045,0,7);x.fill();
  arms.filter(t=>Math.sin(t)>=0).forEach(arm);
  // bille
  const a=RL.rho+b.rel,ys=rlSurf(b.r),sp=rlP(G,b.r,a,ys),bp=rlP(G,b.r,a,ys+RL_BR*(b.r<.6?.55:1)+b.h),R=RL_BR*S;
  x.fillStyle='rgba(0,0,0,'+(.5-Math.min(.35,b.h*3))+')';x.beginPath();x.ellipse(sp[0]+R*.45,sp[1]+R*.2,R*(1.05+b.h*4),R*.62*(1+b.h*4),0,0,7);x.fill();
  const bg=x.createRadialGradient(bp[0]-R*.38,bp[1]-R*.42,R*.08,bp[0],bp[1],R*1.05);bg.addColorStop(0,'#ffffff');bg.addColorStop(.35,'#f1f2f5');bg.addColorStop(.8,'#b8bdc7');bg.addColorStop(1,'#6f7580');x.fillStyle=bg;x.beginPath();x.arc(bp[0],bp[1],R,0,7);x.fill()}
/* bruit de la bille qui roule */
function rlRollStart(){if(!bjSndOn()||RL.roll)return;try{bjAC=bjAC||new(window.AudioContext||window.webkitAudioContext)();const a=bjAC;if(a.state==='suspended')a.resume();
  const buf=a.createBuffer(1,a.sampleRate*2,a.sampleRate),ch=buf.getChannelData(0);let l=0;for(let i=0;i<ch.length;i++){l=l*.96+(Math.random()*2-1)*.04;ch[i]=l*6+(Math.random()*2-1)*.05}
  const n=a.createBufferSource();n.buffer=buf;n.loop=true;const f=a.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=.8;const g=a.createGain();g.gain.value=0;n.connect(f);f.connect(g);g.connect(a.destination);n.start();RL.roll={n,g,f}}catch(e){}}
function rlRollSet(v,fr){if(!RL.roll)return;try{const t=bjAC.currentTime;RL.roll.g.gain.setTargetAtTime(v,t,.05);RL.roll.f.frequency.setTargetAtTime(fr,t,.1)}catch(e){}}
function rlRollStop(){if(!RL.roll)return;const r=RL.roll;RL.roll=null;try{r.g.gain.setTargetAtTime(0,bjAC.currentTime,.06);setTimeout(()=>{try{r.n.stop()}catch(e){}},400)}catch(e){}}
function rlFrame(){
  RL.raf=0;const cv=document.getElementById('rlCv');
  if(!cv||!ui.gmOpen){RL.lastT=0;rlRollStop();return}
  const now=performance.now(),dt=RL.lastT?Math.min(.05,(now-RL.lastT)/1000):0;RL.lastT=now;
  RL.w=RL.idle+(RL.w-RL.idle)*Math.exp(-dt/4.5);RL.rho+=RL.w*dt;
  let b;if(RL.spin){const s=RL.spin,u=Math.min(1,(now-s.t0)/1000/s.T);b=rlBallAt(s,u);
    if(u<.72)rlRollSet(.09*(1-u*.9),420+520*(1-u));else rlRollStop();
    if(u>=1){RL.rel=s.bf;RL.spin=null}}
  else b={rel:RL.rel,r:.505,h:0};
  const box=cv.parentElement,dpr=Math.min(2,window.devicePixelRatio||1),W=Math.max(200,Math.floor(Math.min(box.clientWidth,box.clientHeight/RL_RAT)));
  if(W!==RL.W||dpr!==RL.dpr||!RL.bg){RL.W=W;RL.dpr=dpr;const G=rlGeo(W);RL.bg=rlBuildBg(G,dpr);RL.tex=rlBuildTex(Math.round(1.4*G.S*dpr*1.15))}
  const G=rlGeo(W);if(cv.width!==Math.round(G.W*dpr)||cv.height!==Math.round(G.H*dpr)){cv.width=Math.round(G.W*dpr);cv.height=Math.round(G.H*dpr);cv.style.width=G.W+'px';cv.style.height=G.H+'px'}
  const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);rlDraw(x,G,b);
  RL.raf=requestAnimationFrame(rlFrame)}
function rlLoop(){if(!RL.raf){RL.lastT=0;RL.raf=requestAnimationFrame(rlFrame)}}
function rlSelInfo(){const sel=ui.rlSel||'red';return sel[0]==='n'?['N° '+sel.slice(1),36]:RL_BETS[sel]}
function rlHist(){try{const a=JSON.parse(lsGet('pc_rlh')||'[]');return Array.isArray(a)?a.slice(0,10):[]}catch(e){return []}}
function rlTable(sel){
  const dis=gBusy?' disabled':'',c=(k,lab,cls,st)=>'<button class="rt-c '+cls+(sel===k?' on':'')+'" data-rl="'+k+'" style="'+st+'"'+dis+'>'+lab+'</button>';
  let h=c('n0','0','g','grid-row:1/4;grid-column:1');
  for(let n=1;n<=36;n++){const col=Math.ceil(n/3)+1,row=3-((n-1)%3);h+=c('n'+n,n,rlCol(n),'grid-row:'+row+';grid-column:'+col)}
  ['c3','c2','c1'].forEach((k,i)=>h+=c(k,'2:1','o','grid-row:'+(i+1)+';grid-column:14'));
  ['d1','d2','d3'].forEach((k,i)=>h+=c(k,(i+1)+(i?'e':'re')+' 12','o','grid-row:4;grid-column:'+(2+i*4)+'/span 4'));
  [['low','1-18','o'],['even','Pair','o'],['red','<i class="rt-dm r"></i>','o'],['black','<i class="rt-dm b"></i>','o'],['odd','Impair','o'],['high','19-36','o']].forEach((x,i)=>h+=c(x[0],x[1],x[2],'grid-row:5;grid-column:'+(2+i*2)+'/span 2'));
  return '<div class="rt">'+h+'</div>'}
function rlParts(){
  const sel=ui.rlSel||'red',b=rlSelInfo(),L=rlLast,H=rlHist();
  const stage='<div class="rl3"><canvas id="rlCv" aria-label="Cylindre de roulette"></canvas>'+
    (H.length?'<div class="rl-hist">'+H.map((n,i)=>'<i class="'+rlCol(n)+(i?'':' new')+'">'+n+'</i>').join('')+'</div>':'')+
    (L?'<div class="rl-res '+rlCol(L.n)+'"><small>Résultat</small><b>'+L.n+'</b><span>'+(L.n===0?'Zéro':(RL_RED.has(L.n)?'Rouge':'Noir')+' · '+(L.n%2?'Impair':'Pair'))+'</span></div>':'')+'</div>'+gFxHtml('rl');
  const ctl=rlTable(sel)+'<div class="gmv-sel">Votre pari : <b>'+b[0]+'</b> · gain <b>×'+b[1]+'</b></div>'+gBetCtl('rl','Lancer la bille');
  setTimeout(rlLoop,0);return {stage,ctl}}
function rlNumPop(){let g='<button class="rl-n g" data-rl="n0">0</button>';for(let n=1;n<=36;n++)g+='<button class="rl-n '+rlCol(n)+'" data-rl="n'+n+'">'+n+'</button>';
  popup('<h3>Choisissez un numéro</h3><p>Gain ×36 si la bille tombe dessus.</p><div class="rl-grid">'+g+'</div><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>')}
function rlSpin(){
  if(gBusy)return;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return}
  const bet=bjBet();if(state.coins<bet){toast('Pas assez de pièces');return}
  const sel=ui.rlSel||'red',n=bjRand(37),mult=sel[0]==='n'?(+sel.slice(1)===n?36:0):(RL_BETS[sel][2](n)?RL_BETS[sel][1]:0);
  gStart('rl',bet,bet*mult,{n});gBusy=true;bjSnd('chip');rlLast=null;
  // le croupier relance le cylindre, puis lance la bille dans l'autre sens
  RL.w=2.5;const T=6.6,b0=RL.rel,bf=RL_ORDER.indexOf(n)*RL_A,m=(((bf-b0)%(Math.PI*2))+Math.PI*2)%(Math.PI*2);
  RL.spin={t0:performance.now(),T,b0,bf,D:m-Math.PI*2*6,r0:.505,A:(Math.random()<.5?-1:1)*(.22+Math.random()*.2),f:70+Math.random()*16,hf:92+Math.random()*14};
  gRefresh();rlLoop();rlRollStart();
  const hits=[.646,.73];for(let k=1;k<8;k++)hits.push(.73+k*Math.PI/RL.spin.hf);
  hits.forEach((u,i)=>setTimeout(()=>{if(ui.gmOpen)bjSnd(i<3?'card':'tick')},u*T*1000));
  setTimeout(()=>{rlRollStop();rlLast={n};try{lsSet('pc_rlh',JSON.stringify([n].concat(rlHist()).slice(0,10)))}catch(e){}gBusy=false;gFinish();gRefresh()},T*1000+300)}

/* Machine à sous */
const SL_SYM=[['🍒',8],['🍋',7],['🍉',6],['🔔',5],['⭐',4],['💎',3],['7️⃣',2]],SL_TOT=35;
const SL_PAY={'7️⃣':150,'💎':60,'⭐':30,'🔔':20,'🍉':12,'🍋':10,'🍒':8},SL_TWO=1.4;
let slCur=null;
function slDraw(){let r=bjRand(SL_TOT);for(const[s,w]of SL_SYM){if(r<w)return s;r-=w}return '🍒'}

/* Plinko */
const PL_ROWS=12,PL_MULT=[16,6,3,1.5,1.2,0.7,0.5,0.7,1.2,1.5,3,6,16],PL_SP=6.8;
let plLast=null;
const plBinX=k=>50+(k-6)*PL_SP;

/* ---- Mini-jeux à encaisser : Crash, Tir au but, Mines + Gratte-ticket ---- */
const MG={run:null,mines:3,crHist:[],tbLast:null,gt:null,deX:50,rfRot:0,chSel:0,knSel:[],bcSel:'J'};
const mgM=x=>'×'+(Math.floor(x*100)/100).toFixed(2).replace('.',',');
function mgBegin(g,extra){if(gBusy)return null;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return null}
  const bet=bjBet();if(state.coins<bet||bet<BJ_MIN){toast('Pas assez de pièces');return null}
  gStart(g,bet,0,extra);gBusy=true;MG.run={g,bet,mult:1,...extra};bjSnd('chip');return MG.run}
function mgSetWin(v){if(state.gpend)state.gpend.win=Math.floor(v);save()}
function mgEnd(win){const r=MG.run;if(!r)return;MG.run=null;if(state.gpend)state.gpend.win=Math.floor(win);gBusy=false;gFinish();gRefresh()}
function mgCash(quiet){const r=MG.run;if(!r)return;if(r.lost){mgEnd(0);return}if(r.cash&&r.g!=='cr'){const v=r.cash();if(v==null)return;mgEnd(v);return}
  if(r.g==='cr'){if(r.crashed)return;const m=crNow();cancelAnimationFrame(r.raf);MG.crHist.unshift({m,ok:1,c:r.crash});MG.crHist=MG.crHist.slice(0,8);mgEnd(quiet?0:r.bet*m);return}
  if(r.g==='tb'){if(!r.n)return;mgEnd(r.bet*TB_M[r.n-1]);return}
  if(r.g==='mn'){if(!r.k)return;r.done=1;MG.mnLast=r;mgEnd(r.bet*mnMult(r.mines,r.k));return}}
function mgCashBtn(v,lbl){return '<button class="bj-deal mg-cash" data-mgcash="1">'+(lbl||'💰 Encaisser')+' · '+nf(Math.floor(v))+' 🪙</button>'}

/* Crash du ballon */
const crNow=()=>{const r=MG.run;if(!r||r.g!=='cr')return 1;return Math.max(1,Math.exp(.11*(performance.now()-r.t0)/1000))};

/* Tir au but express */
const TB_M=[1.44,2.16,3.24,4.86,7.29,10.93,16.4,24.6,36.9,55.35];
/* 12 zones : 4 colonnes × 3 lignes ; le gardien arrête 1 tir sur 3 (même chance partout) */
const TBX=[21,40.5,59.5,79],TBY=[25,41.5,58];
function tbPos(z){return {x:TBX[z%4],y:TBY[Math.floor(z/4)],c:z%4,r:Math.floor(z/4)}}
function tbGkStyle(z){const p=tbPos(z),rot=[[-62,-28,28,62],[-80,-40,40,80],[-95,-12,12,95]][p.r][p.c];
  const x=p.c===1||p.c===2?50+(p.x-50)*.85:p.x,y=p.r===0?(p.c===1||p.c===2?36:40):p.r===1?47:p.r===2&&(p.c===1||p.c===2)?56:58;
  return '--gx:'+x+'%;--gy:'+y+'%;--gr:'+rot+'deg;--gs:'+(p.r===2&&(p.c===1||p.c===2)?.92:1)}
function tbParts(){const r=MG.run&&MG.run.g==='tb'?MG.run:null,L=MG.tbLast;
  const n=r?r.n:0,can=r&&!r.busy&&n<10;
  let gk='',ball='',msg='';
  if(L){const b=tbPos(L.z);
    gk=' style="'+tbGkStyle(L.k)+'"';
    const rx=b.x<50?b.x-18:b.x+18;
    ball=' style="--bx:'+b.x+'%;--by:'+b.y+'%;--rx:'+rx+'%;--ry:'+(b.y+30)+'%"';
    msg='<div class="tb2-msg '+(L.ok?'ok':'ko')+'">'+(L.ok?'BUT !':'ARRÊT !')+'</div>'}
  const cells=Array.from({length:12},(_,z)=>'<button class="tb2-c'+(L&&L.z===z?' sel':'')+'" data-tbz="'+z+'" aria-label="Tirer zone '+(z+1)+'"'+(can?'':' disabled')+'><i></i></button>').join('');
  const keeper='<div class="tb2-gk'+(L?' dive':'')+(L&&L.done?' fin':'')+'"'+gk+'><svg viewBox="0 0 80 100" aria-hidden="true"><path d="M30 52 L27 82 L24 95" class="lg"/><path d="M50 52 L53 82 L56 95" class="lg"/><path d="M24 95h-6M56 95h6" class="sh"/><rect x="26" y="49" width="28" height="14" rx="4" class="st"/><path d="M27 26 Q40 20 53 26 L56 52 Q40 57 24 52 Z" class="jr"/><path d="M33 30 L40 44 L47 30" class="jl"/><text x="40" y="45" class="nb">1</text><path d="M28 29 L14 16 L8 6" class="ar"/><path d="M52 29 L66 16 L72 6" class="ar"/><circle cx="8" cy="5" r="5.2" class="gl"/><circle cx="72" cy="5" r="5.2" class="gl"/><circle cx="40" cy="14" r="8" class="hd"/><path d="M32 12 Q34 4 41 5 Q48 5 48.5 12 Q44 9 40 9.5 Q35 10 32 12Z" class="hr"/></svg></div>';
  const stage='<div class="tb2'+(L?(L.ok?' goal':' save'):'')+(L&&L.done?' fin':'')+'"><div class="tb2-sky"></div><div class="tb2-crowd"></div><div class="tb2-pitch"></div>'+
    '<div class="tb2-goal"><div class="tb2-net'+(L&&L.ok?' hit':'')+'"></div><div class="tb2-grid">'+cells+'</div></div>'+keeper+
    '<div class="tb2-spot"></div><div class="tb2-ball'+(L?' shot':'')+'"'+ball+'><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#fff" stroke="#1b2333" stroke-width="1"/><path d="M12 7.2l4.2 3-1.6 4.9H9.4l-1.6-4.9z" fill="#1b2333"/><path d="M12 1.5v5.7M22.2 9.2l-6 1M18.5 20.4l-3.9-5.3M5.5 20.4l3.9-5.3M1.8 9.2l6 1" stroke="#1b2333" stroke-width="1.1"/></svg></div>'+msg+'</div>';
  const ladder='<div class="tb-lad">'+TB_M.map((m,i)=>'<span class="'+(i<n?'ok':i===n&&r?'cur':'')+'">'+mgM(m)+'</span>').join('')+'</div>';
  const ctl=r?(n?mgCashBtn(r.bet*TB_M[n-1]):'<p class="bj-note">Touche une des 12 zones du but pour tirer !</p>'):gBetCtl('tb','🥅 Commencer');
  return {stage:ladder+stage+gFxHtml('tb'),ctl}}
function tbStart(){const r=mgBegin('tb',{n:0});if(!r)return;MG.tbLast=null;gRefresh()}
function tbShoot(z){const r=MG.run;if(!r||r.g!=='tb'||r.busy||r.n>=10)return;z=Math.max(0,Math.min(11,z|0));r.busy=1;
  const ok=bjRand(3)!==0;let k=z;
  if(ok){const p=tbPos(z);k=bjRand(3)*4+(p.c<2?3:0)}
  if(!ok)r.lost=1;MG.tbLast={z,k,ok};bjSnd('chip');gRefresh();
  setTimeout(()=>{if(MG.run!==r)return;r.busy=0;MG.tbLast.done=1;if(ok){r.n++;bjSnd('win');mgSetWin(r.bet*TB_M[r.n-1]);if(r.n>=10){mgEnd(r.bet*TB_M[9]);return}gRefresh()}else{bjSnd('lose');mgEnd(0)}},1250)}

/* Mines */
function mnMult(m,k){let x=1;for(let i=0;i<k;i++)x*=(25-i)/(25-m-i);return x*.97}
function mnParts(){const r=MG.run&&MG.run.g==='mn'?MG.run:null,L=r||MG.mnLast;
  const cells=Array.from({length:25},(_,i)=>{const op=L&&L.open&&L.open.includes(i),mine=L&&L.set&&L.set.includes(i),show=!r&&L&&L.done;
    return '<button class="mn-c'+(op?' ok':'')+(show&&mine?' mine':'')+(L&&L.boom===i?' boom':'')+'" data-mnc="'+i+'"'+(!r||op?' disabled':'')+'>'+(op?'💎':show&&mine?'💣':'')+'</button>'}).join('');
  const k=r?r.k:0,next=r?mnMult(r.mines,k+1):0;
  const top='<div class="mn-top">'+(r?'<span>💣 '+r.mines+' mine'+(r.mines>1?'s':'')+'</span><span>Prochaine case : <b>'+mgM(next)+'</b></span>':'<span>Nombre de mines :</span><div class="mn-n">'+[1,3,5,10].map(v=>'<button class="'+(MG.mines===v?'on':'')+'" data-mnn="'+v+'">'+v+'</button>').join('')+'</div>')+'</div>';
  return {stage:'<div class="mn-w">'+top+'<div class="mn-g">'+cells+'</div></div>'+gFxHtml('mn'),ctl:r?(k?mgCashBtn(r.bet*mnMult(r.mines,k),'💰 Encaisser '+mgM(mnMult(r.mines,k))):'<p class="bj-note">Touche une case !</p>'):gBetCtl('mn','💣 Jouer')}}
function mnStart(){const m=MG.mines,set=[];while(set.length<m){const x=bjRand(25);if(!set.includes(x))set.push(x)}const r=mgBegin('mn',{mines:m,set,open:[],k:0});if(!r)return;MG.mnLast=null;gRefresh()}
function mnPick(i){const r=MG.run;if(!r||r.g!=='mn'||r.open.includes(i))return;
  if(r.set.includes(i)){r.boom=i;r.done=1;MG.mnLast=r;bjSnd('lose');mgEnd(0);return}
  r.open.push(i);r.k++;bjSnd('tick');mgSetWin(r.bet*mnMult(r.mines,r.k));
  if(r.k>=25-r.mines){r.done=1;MG.mnLast=r;mgEnd(r.bet*mnMult(r.mines,r.k));return}gRefresh()}

/* Gratte-ticket */
const GT_SYM=[['💎',50,.0004],['7️⃣',20,.004],['⭐',10,.012],['⚽',5,.06],['🍀',2,.13],['🪙',1,.14]];
function gtMake(){let r=Math.random(),w=null;for(const x of GT_SYM){if(r<x[2]){w=x;break}r-=x[2]}
  const pool=[];GT_SYM.forEach(x=>{if(!w||x!==w){pool.push(x[0],x[0])}});
  for(let i=pool.length-1;i>0;i--){const j=bjRand(i+1);[pool[i],pool[j]]=[pool[j],pool[i]]}
  let cells=w?[w[0],w[0],w[0]].concat(pool.slice(0,6)):pool.slice(0,9);
  for(let i=cells.length-1;i>0;i--){const j=bjRand(i+1);[cells[i],cells[j]]=[cells[j],cells[i]]}
  return{cells,w}}
function gtStart(){if(gBusy)return;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return}
  const bet=bjBet();if(state.coins<bet){toast('Pas assez de pièces');return}const t=gtMake();
  gStart('gt',bet,t.w?Math.floor(bet*t.w[1]):0,{});gBusy=true;MG.gt={...t,rev:Array(9).fill(false),done:false};bjSnd('chip');gRefresh()}
function gtRev(i){const T=MG.gt;if(!T||T.done||T.rev[i])return;T.rev[i]=true;const el=document.querySelector('[data-gti="'+i+'"]');if(el)el.classList.add('rev');bjSnd('tick');if(T.rev.every(Boolean))gtDone()}
function gtAll(){const T=MG.gt;if(!T||T.done)return;T.rev.fill(true);gtDone()}
function gtDone(){const T=MG.gt;T.done=true;setTimeout(()=>{gBusy=false;gFinish();gRefresh()},450)}

/* ---- 12 mini-jeux de plus ---- */
function mgPre(){if(gBusy||MG.run)return 0;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return 0}const bet=bjBet();if(state.coins<bet||bet<BJ_MIN){toast('Pas assez de pièces');return 0}return bet}
function mgGo(g,bet,win,ms,after){gStart(g,bet,Math.floor(win),null);gBusy=true;bjSnd('chip');gRefresh();setTimeout(()=>{gBusy=false;if(after)after();gFinish();gRefresh()},ms)}
const mgF2=x=>Math.floor(x*100)/100;
const CARD_V=['A','2','3','4','5','6','7','8','9','10','V','D','R'],CARD_S=['♠','♥','♦','♣'];
const rCard=()=>({v:1+bjRand(13),s:bjRand(4)});

/* 1. Dés */
const deM=x=>mgF2(97/x);

/* 2. Plus haut / plus bas */
const hlP=(c,hi)=>hi?(14-c)/13:c/13;
const hlStep=(c,hi)=>mgF2(.97/hlP(c,hi));
function hlParts(){const r=MG.run&&MG.run.g==='hl'?MG.run:null,L=r||MG.hlL,c=L?L.card:null;
  const st='<div class="hl-w"><div class="hl-hist">'+(L?L.hist.slice(-7).map(x=>cardHtml(x,'sm')).join(''):'')+'</div>'+(c?cardHtml(c,'big'+(L.lost?' ko':'')):'<div class="hl-c big back">?</div>')+'<div class="hl-m">'+(r?'Gain actuel : <b>'+mgM(r.mult)+'</b> · '+r.n+' bonne'+(r.n>1?'s':'')+' réponse'+(r.n>1?'s':''):'')+'</div></div>';
  const ctl=r?'<div class="tb-z hl-b"><button data-hl="1">⬆️ Plus haut<small>ou égal · '+mgM(hlStep(c.v,1))+'</small></button><button data-hl="0">⬇️ Plus bas<small>ou égal · '+mgM(hlStep(c.v,0))+'</small></button></div>'+(r.n?mgCashBtn(r.bet*r.mult):'<p class="bj-note">La prochaine carte sera plus haute ou plus basse ?</p>'):gBetCtl('hl','🃏 Commencer');
  return {stage:st+gFxHtml('hl'),ctl}}
function hlPlay(){const r=mgBegin('hl',{card:rCard(),n:0,mult:1,hist:[]});if(!r)return;r.cash=()=>r.n?r.bet*r.mult:null;MG.hlL=null;gRefresh()}
function hlGuess(hi){const r=MG.run;if(!r||r.g!=='hl')return;const c=r.card,nx=rCard(),ok=hi?nx.v>=c.v:nx.v<=c.v;r.hist.push(c);r.card=nx;
  if(ok){r.mult=mgF2(r.mult*hlStep(c.v,hi));r.n++;bjSnd('card');mgSetWin(r.bet*r.mult);if(r.n>=25){mgEnd(r.bet*r.mult);return}gRefresh()}
  else{r.lost=1;MG.hlL=r;bjSnd('lose');mgEnd(0)}}

/* 3. Roue de la fortune */
const RF_SEG=(()=>{const nz=[20,1.5,2,1.5,1.5,5,1.5,2,1.5,1.5,1.5,2,1.5,1.5,1.5,1.5,1.5],a=Array(50).fill(0);nz.forEach((v,i)=>a[Math.round(i*50/17)]=v);return a})();
const RF_COL={0:'#1f2937',1.5:'#2563eb',2:'#16a34a',5:'#9333ea',20:'#f59e0b'};

/* 4. Pile ou face */
const PF_M=1.94;

/* Machine à sous — vrais rouleaux cylindriques en 3D */
const S3N=16,S3A=360/S3N;let s3=null,s3Pull=0;
function s3Init(){if(!s3)s3={f:[0,1,2].map(()=>Array.from({length:S3N},()=>slDraw())),i:[0,0,0],a:[0,0,0],win:0}}
function slParts(){s3Init();
  const reels=[0,1,2].map(r=>'<div class="s3-reel"><div class="s3-cyl" id="s3c'+r+'" style="transform:rotateX('+s3.a[r]+'deg)">'+s3.f[r].map((s,k)=>'<div class="s3-f" style="transform:rotateX('+(k*S3A)+'deg) translateZ(var(--s3r))"><span>'+s+'</span></div>').join('')+'</div><i class="s3-shade"></i></div>').join('');
  const bulbs=Array.from({length:12},(_,i)=>'<i style="animation-delay:'+(i%2?.35:0)+'s"></i>').join('');
  const stage='<div class="s3-m'+(s3.win&&!gBusy?' win':'')+(gBusy?' run':'')+'"><div class="s3-top"><div class="s3-bulbs">'+bulbs+'</div><b>JACKPOT</b><span>7️⃣ 7️⃣ 7️⃣ · ×150</span></div>'+
    '<div class="s3-win">'+reels+'<i class="s3-line"></i><i class="s3-glass"></i></div><div class="s3-pay">7️⃣×150 · 💎×60 · ⭐×30 · 🔔×20 · 🍉×12 · 🍋×10 · 🍒×8 · 2 pareils ×1,4</div>'+
    '<div class="s3-lever'+(s3Pull?' pull':'')+'"><i></i><b></b></div></div>'+gFxHtml('sl');
  return {stage,ctl:gBetCtl('sl','Lancer')}}
function slSpin(){
  if(gBusy)return;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return}
  const bet=bjBet();if(state.coins<bet){toast('Pas assez de pièces');return}
  const res=[slDraw(),slDraw(),slDraw()],[a,b,c]=res;
  const m=a===b&&b===c?SL_PAY[a]:(a===b||b===c||a===c)?SL_TWO:0;
  gStart('sl',bet,Math.floor(bet*m),{res});gBusy=true;bjSnd('chip');s3Init();s3.win=0;
  const off=[0,1,2].map(r=>{const o=5+bjRand(7),t=(s3.i[r]+o)%S3N;s3.f[r][t]=res[r];return o});
  s3Pull=1;gRefresh();
  requestAnimationFrame(()=>requestAnimationFrame(()=>[0,1,2].forEach(r=>{
    const na=s3.a[r]-360*(2+r)-off[r]*S3A,d=1.45+r*.5,el=$('#s3c'+r);
    if(el){el.style.transition='transform '+d+'s cubic-bezier(.32,.08,.18,1.03)';el.style.transform='rotateX('+na+'deg)'}
    s3.a[r]=na;s3.i[r]=(s3.i[r]+off[r])%S3N;setTimeout(()=>bjSnd('card'),d*1000)})));
  setTimeout(()=>{s3Pull=0;const lv=document.querySelector('.s3-lever');if(lv)lv.classList.remove('pull')},520);
  for(let k=0;k<22;k++)setTimeout(()=>bjSnd('tick'),180+k*85);
  setTimeout(()=>{s3.win=m>=SL_TWO&&m>1.4?1:0;gBusy=false;gFinish();gRefresh()},2650)}

/* Dés — dé en relief qui roule sur le tapis */
function deCube(v,ok){const f=k=>'<div class="d3-f d3-'+k+'">'+(k===0?(v==null?'🎲':v.toFixed(2).replace('.',',')):(bjRand(10000)/100).toFixed(2).replace('.',','))+'</div>';
  return '<div class="d3-scene"><div class="d3-sh" id="d3S"></div><div class="d3-cube '+(ok==null?'':ok?'ok':'ko')+'" id="d3C">'+[0,1,2,3,4,5].map(f).join('')+'</div></div>'}
function deParts(){const L=MG.deL,x=MG.deX,pend=MG.deP;
  const v=pend!=null?pend:L?L.v:null;
  const st='<div class="de-w d3-w">'+deCube(v,pend!=null?null:L?L.ok:null)+'<div class="de-bar"><i style="width:'+x+'%"></i>'+(L&&pend==null?'<b style="left:'+L.v+'%"></b>':'')+'</div>'+
    '<div class="de-lbl">Gagné si le dé (0 à 100) fait <b>moins de '+x+'</b><br>Gain <b>'+mgM(deM(x))+'</b> · chance '+x+' %</div><div class="mn-n de-o">'+[10,25,50,75,90].map(v=>'<button class="'+(x===v?'on':'')+'" data-dex="'+v+'"'+(gBusy?' disabled':'')+'>&lt; '+v+'</button>').join('')+'</div></div>';
  return {stage:st+gFxHtml('de'),ctl:gBetCtl('de','🎲 Lancer le dé')}}
function dePlay(){const bet=mgPre();if(!bet)return;const x=MG.deX,v=bjRand(10000)/100,ok=v<x;MG.deL=null;MG.deP=v;
  mgGo('de',bet,ok?bet*deM(x):0,1650,()=>{MG.deP=null;MG.deL={v,ok}});
  requestAnimationFrame(()=>{const c=$('#d3C'),s=$('#d3S');if(!c||!c.animate)return;
    const rx=720+90*bjRand(3),ry=540+90*bjRand(3);
    c.animate([{transform:'translate3d(-130px,-70px,0) rotateX('+rx+'deg) rotateY('+ry+'deg) rotateZ(40deg)'},{transform:'translate3d(-60px,0,0) rotateX('+(rx*.45)+'deg) rotateY('+(ry*.45)+'deg) rotateZ(18deg)',offset:.35},{transform:'translate3d(-20px,-26px,0) rotateX('+(rx*.18)+'deg) rotateY('+(ry*.15)+'deg) rotateZ(6deg)',offset:.58},{transform:'translate3d(6px,0,0) rotateX(20deg) rotateY(-12deg)',offset:.8},{transform:'translate3d(0,-6px,0) rotateX(-6deg) rotateY(4deg)',offset:.9},{transform:'none'}],{duration:1500,easing:'cubic-bezier(.2,.6,.3,1)'});
    if(s)s.animate([{transform:'translateX(-130px) scale(.55)',opacity:.25},{transform:'translateX(-60px) scale(1)',opacity:.6,offset:.35},{transform:'translateX(-20px) scale(.8)',opacity:.4,offset:.58},{transform:'none',opacity:.6}],{duration:1500,easing:'cubic-bezier(.2,.6,.3,1)'});
    [520,870,1180,1330].forEach((t,i)=>setTimeout(()=>bjSnd(i<2?'card':'tick'),t))})}

/* Roue de la fortune — vraie roue verticale avec clous, ampoules et languette */
const RFX={raf:0,ang:null,spin:null,flap:0,lastSeg:null,W:0,dpr:1,bg:null};
function rfFrame(){RFX.raf=0;const cv=document.getElementById('rfCv');if(!cv||!ui.gmOpen)return;
  const now=performance.now(),n=RF_SEG.length,a=360/n;if(RFX.ang==null)RFX.ang=MG.rfRot||0;
  if(RFX.spin){const s=RFX.spin,u=Math.min(1,(now-s.t0)/s.T);const e=1-Math.pow(1-u,3.2);RFX.ang=s.a0+(s.a1-s.a0)*e;if(u>=1)RFX.spin=null}
  const seg=Math.floor((RFX.ang+a/2)/a);if(RFX.lastSeg!=null&&seg!==RFX.lastSeg&&RFX.spin){RFX.flap=1;bjSnd('tick')}RFX.lastSeg=seg;RFX.flap*=.82;
  const box=cv.parentElement,dpr=Math.min(2,window.devicePixelRatio||1),W=Math.max(220,Math.floor(Math.min(box.clientWidth,box.clientHeight/1.12,460)));
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(W*1.12*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(W*1.12*dpr);cv.style.width=W+'px';cv.style.height=Math.round(W*1.12)+'px'}
  if(W!==RFX.W||dpr!==RFX.dpr||!RFX.bg){RFX.W=W;RFX.dpr=dpr;RFX.bg=rfBuild(W,dpr)}
  const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);rfDraw(x,W,now);RFX.raf=requestAnimationFrame(rfFrame)}
function rfLoop(){if(!RFX.raf)RFX.raf=requestAnimationFrame(rfFrame)}
function rfBuild(W,dpr){/* disque de la roue (tourné ensuite) */
  const R=W*.42,px=Math.round(2*R*dpr),c=document.createElement('canvas');c.width=c.height=px;const x=c.getContext('2d');x.translate(px/2,px/2);x.scale(dpr,dpr);
  const n=RF_SEG.length,a=Math.PI*2/n,COL={0:['#2b3140','#141821'],1.5:['#2f6bff','#1638a8'],2:['#1fbf5f','#0c6b33'],5:['#a24dff','#5a1ea8'],20:['#ffcf3a','#c27c05']};
  RF_SEG.forEach((v,i)=>{const t0=i*a-a/2-Math.PI/2,t1=t0+a,C=COL[v];x.beginPath();x.moveTo(0,0);x.arc(0,0,R*.93,t0,t1);x.closePath();const g=x.createRadialGradient(0,0,R*.2,0,0,R*.93);g.addColorStop(0,C[1]);g.addColorStop(.55,C[0]);g.addColorStop(1,C[1]);x.fillStyle=g;x.fill();x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=1;x.stroke();
    if(v){x.save();x.rotate(i*a);x.fillStyle=v===20?'#3a2400':'#fff';x.font='800 '+Math.round(R*(v>=5?.085:.068))+'px Sora,Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.shadowColor='rgba(0,0,0,.4)';x.shadowBlur=2;x.fillText('×'+String(v).replace('.',','),0,-R*.78);x.restore()}});
  // jante
  x.lineWidth=R*.075;const rg=x.createLinearGradient(-R,-R,R,R);rg.addColorStop(0,'#fff1b8');rg.addColorStop(.3,'#d9a93c');rg.addColorStop(.6,'#8a6315');rg.addColorStop(1,'#f5d77a');x.strokeStyle=rg;x.beginPath();x.arc(0,0,R*.965,0,7);x.stroke();
  // clous
  for(let i=0;i<n;i++){const t=i*a+a/2-Math.PI/2,cx=Math.cos(t)*R*.895,cy=Math.sin(t)*R*.895;x.fillStyle='rgba(0,0,0,.45)';x.beginPath();x.arc(cx+1.2,cy+1.6,R*.022,0,7);x.fill();
    const pg=x.createRadialGradient(cx-R*.007,cy-R*.008,R*.002,cx,cy,R*.022);pg.addColorStop(0,'#ffffff');pg.addColorStop(.5,'#cfd6e2');pg.addColorStop(1,'#5f6878');x.fillStyle=pg;x.beginPath();x.arc(cx,cy,R*.02,0,7);x.fill()}
  // moyeu
  const hg=x.createRadialGradient(-R*.05,-R*.06,R*.01,0,0,R*.2);hg.addColorStop(0,'#fff8d8');hg.addColorStop(.45,'#e3b64b');hg.addColorStop(1,'#6b4a0e');x.fillStyle=hg;x.beginPath();x.arc(0,0,R*.17,0,7);x.fill();
  x.fillStyle='#1a1205';x.font='800 '+Math.round(R*.09)+'px Sora,Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('PC',0,R*.005);
  return c}
function rfDraw(x,W,now){const H=W*1.12,R=W*.42,cx=W/2,cy=R+W*.075;x.clearRect(0,0,W,H);
  // pied
  const sg=x.createLinearGradient(cx-W*.06,0,cx+W*.06,0);sg.addColorStop(0,'#3a2a10');sg.addColorStop(.4,'#e8c46a');sg.addColorStop(1,'#4a3410');x.fillStyle=sg;x.beginPath();x.moveTo(cx-W*.035,cy);x.lineTo(cx-W*.09,H-W*.05);x.lineTo(cx+W*.09,H-W*.05);x.lineTo(cx+W*.035,cy);x.fill();
  x.fillStyle='rgba(0,0,0,.45)';x.beginPath();x.ellipse(cx,H-W*.035,W*.26,W*.03,0,0,7);x.fill();
  x.fillStyle='#2a1d08';x.beginPath();x.ellipse(cx,H-W*.05,W*.17,W*.03,0,0,7);x.fill();
  // épaisseur de la roue
  x.fillStyle='#3d2a07';x.beginPath();x.arc(cx+R*.025,cy+R*.04,R*1.0,0,7);x.fill();
  // ampoules autour
  const nb=24;for(let i=0;i<nb;i++){const t=i/nb*Math.PI*2,bx=cx+Math.cos(t)*R*1.0,by=cy+Math.sin(t)*R*1.0,on=(Math.floor(now/(RFX.spin?120:420))+i)%2===0;
    x.fillStyle='#24190a';x.beginPath();x.arc(bx,by,R*.034,0,7);x.fill();
    const bg=x.createRadialGradient(bx,by,0,bx,by,R*(on?.06:.03));bg.addColorStop(0,on?'#fffbe0':'#8a7a55');bg.addColorStop(.4,on?'rgba(255,214,90,.95)':'#5b4f36');bg.addColorStop(1,'rgba(255,200,60,0)');x.fillStyle=bg;x.beginPath();x.arc(bx,by,R*(on?.06:.03),0,7);x.fill()}
  // disque
  x.save();x.translate(cx,cy);x.rotate(RFX.ang*Math.PI/180);x.drawImage(RFX.bg,-R,-R,2*R,2*R);x.restore();
  // reflet fixe
  const gl=x.createRadialGradient(cx-R*.35,cy-R*.45,R*.05,cx-R*.2,cy-R*.3,R*1.05);gl.addColorStop(0,'rgba(255,255,255,.22)');gl.addColorStop(.45,'rgba(255,255,255,.03)');gl.addColorStop(1,'rgba(0,0,0,.22)');x.fillStyle=gl;x.beginPath();x.arc(cx,cy,R*.93,0,7);x.fill();
  // languette (rebondit sur les clous)
  const fl=RFX.flap*-.5*(RFX.spin?1:0);x.save();x.translate(cx,cy-R*1.06);x.rotate(fl);
  x.fillStyle='rgba(0,0,0,.4)';x.beginPath();x.moveTo(-R*.05+3,4);x.lineTo(R*.05+3,4);x.lineTo(3,R*.2+4);x.closePath();x.fill();
  const lg=x.createLinearGradient(-R*.05,0,R*.05,0);lg.addColorStop(0,'#b01226');lg.addColorStop(.5,'#ff4d61');lg.addColorStop(1,'#7a0a18');x.fillStyle=lg;x.beginPath();x.moveTo(-R*.055,0);x.lineTo(R*.055,0);x.lineTo(0,R*.2);x.closePath();x.fill();
  const kg=x.createRadialGradient(-R*.012,-R*.012,1,0,0,R*.05);kg.addColorStop(0,'#fff6d0');kg.addColorStop(1,'#8a6315');x.fillStyle=kg;x.beginPath();x.arc(0,0,R*.045,0,7);x.fill();x.restore()}
function rfParts(){const L=MG.rfL;setTimeout(rfLoop,0);
  return {stage:'<div class="rf3"><canvas id="rfCv" aria-label="Roue de la fortune"></canvas></div>'+(L!=null&&!gBusy?'<div class="rf-res">'+(L?'×'+String(L).replace('.',','):'×0')+'</div>':'')+gFxHtml('rf'),ctl:gBetCtl('rf','🎡 Tourner la roue')}}
function rfPlay(){const bet=mgPre();if(!bet)return;const n=RF_SEG.length,a=360/n,k=bjRand(n),v=RF_SEG[k];
  if(RFX.ang==null)RFX.ang=MG.rfRot||0;const a0=RFX.ang,base=a0-(((a0%360)+360)%360)+360*6,to=base+((360-k*a)%360)+(Math.random()-.5)*a*.6;MG.rfL=null;
  RFX.spin={t0:performance.now(),T:4800,a0,a1:to};mgGo('rf',bet,bet*v,5000,()=>{MG.rfRot=to;MG.rfL=v});rfLoop()}

/* Pile ou face — vraie pièce qui tourne en l'air */
function pfCoin(){const ang=MG.pfAng||0,layers=Array.from({length:9},(_,i)=>'<i style="transform:translateZ('+(i-4)+'px)"></i>').join('');
  return '<div class="c3-scene"><div class="c3-sh" id="c3S"></div><div class="c3-toss" id="c3T"><div class="c3" id="c3C" style="transform:rotateX('+ang+'deg)">'+layers+
    '<div class="c3-f c3-face"><div><small>PRONOCLUB</small><b>♛</b><em>FACE</em></div></div><div class="c3-f c3-pile"><div><small>PRONOCLUB</small><b>1</b><em>PILE</em></div></div></div></div></div>'}
function pfParts(){const r=MG.run&&MG.run.g==='pf'?MG.run:null,L=MG.pfL;
  const msg=L&&!L.spin?'<div class="tb-msg '+(L.ok?'ok':'ko')+'">'+(L.res?'FACE':'PILE')+(L.ok?' · Gagné !':' · Perdu')+'</div>':'';
  const st='<div class="pf-w">'+pfCoin()+msg+(r?'<div class="hl-m">Série : <b>'+r.n+'</b> · gain '+mgM(Math.pow(PF_M,r.n))+'</div>':'')+'</div>';
  const ctl=r?'<div class="tb-z hl-b"><button data-pf="0"'+(r.busy?' disabled':'')+'>🪙 Pile<small>'+mgM(Math.pow(PF_M,r.n+1))+'</small></button><button data-pf="1"'+(r.busy?' disabled':'')+'>🪙 Face<small>'+mgM(Math.pow(PF_M,r.n+1))+'</small></button></div>'+(r.n?mgCashBtn(r.bet*Math.pow(PF_M,r.n)):'<p class="bj-note">Pile ou face ?</p>'):gBetCtl('pf','🪙 Commencer');
  return {stage:st+gFxHtml('pf'),ctl}}
function pfPlay(){const r=mgBegin('pf',{n:0});if(!r)return;r.cash=()=>r.n?r.bet*Math.pow(PF_M,r.n):null;MG.pfL=null;gRefresh()}
function pfPick(s){const r=MG.run;if(!r||r.g!=='pf'||r.busy)return;const res=bjRand(2),ok=res===s;r.busy=1;if(!ok)r.lost=1;
  const a0=MG.pfAng||0,want=res?0:180,a1=a0+360*6+(((want-a0)%360)+360)%360;MG.pfL={res,ok,spin:1};bjSnd('chip');gRefresh();
  requestAnimationFrame(()=>{const c=$('#c3C'),t=$('#c3T'),sh=$('#c3S');MG.pfAng=a1;if(!c||!c.animate){if(c)c.style.transform='rotateX('+a1+'deg)';return}
    c.animate([{transform:'rotateX('+a0+'deg)'},{transform:'rotateX('+a1+'deg)'}],{duration:1350,easing:'cubic-bezier(.25,.55,.35,1)',fill:'forwards'});
    t.animate([{transform:'translateY(0) scale(1)'},{transform:'translateY(-150px) scale(1.12)',offset:.45},{transform:'translateY(0) scale(1)',offset:.86},{transform:'translateY(-14px)',offset:.93},{transform:'translateY(0)'}],{duration:1350,easing:'ease-in-out'});
    if(sh)sh.animate([{transform:'scale(1)',opacity:.55},{transform:'scale(.45)',opacity:.18,offset:.45},{transform:'scale(1)',opacity:.55,offset:.86},{transform:'scale(1)',opacity:.55}],{duration:1350,easing:'ease-in-out'});
    setTimeout(()=>bjSnd('card'),1170);setTimeout(()=>bjSnd('tick'),1290)});
  setTimeout(()=>{if(MG.run!==r)return;r.busy=0;MG.pfL.spin=0;if(ok){r.n++;bjSnd('win');mgSetWin(r.bet*Math.pow(PF_M,r.n));if(r.n>=12){mgEnd(r.bet*Math.pow(PF_M,r.n));return}gRefresh()}else{bjSnd('lose');mgEnd(0)}},1450)}

/* 5. Course de chevaux */
const CH=[['Éclair',.32,'#ef4444'],['Tonnerre',.24,'#3b82f6'],['Mistral',.17,'#22c55e'],['Comète',.13,'#eab308'],['Tornade',.09,'#a855f7'],['Fantôme',.05,'#94a3b8']];
const chM=i=>Math.floor(.95/CH[i][1]*10)/10;

/* Cartes à jouer réalistes (index dans les coins, vrais emplacements des symboles, figures encadrées) */
const PC_PIPS={1:[[50,50,0,1]],2:[[50,18],[50,82,1]],3:[[50,18],[50,50],[50,82,1]],4:[[28,18],[72,18],[28,82,1],[72,82,1]],5:[[28,18],[72,18],[50,50],[28,82,1],[72,82,1]],
  6:[[28,18],[72,18],[28,50],[72,50],[28,82,1],[72,82,1]],7:[[28,18],[72,18],[50,34],[28,50],[72,50],[28,82,1],[72,82,1]],8:[[28,18],[72,18],[50,34],[28,50],[72,50],[50,66,1],[28,82,1],[72,82,1]],
  9:[[28,18],[72,18],[28,39],[72,39],[50,50],[28,61,1],[72,61,1],[28,82,1],[72,82,1]],10:[[28,18],[72,18],[50,29],[28,39],[72,39],[28,61,1],[72,61,1],[50,71,1],[28,82,1],[72,82,1]]};
const PC_FIG={J:'♞',V:'♞',Q:'♛',D:'♛',K:'♚',R:'♚'};
function pcFace(r,s){const n=r==='A'?1:+r,fig=PC_FIG[r];
  let mid;if(fig)mid='<div class="pc-fig"><b>'+r+'</b><i>'+fig+'</i><em>'+s+'</em></div>';
  else mid='<div class="pc-pips'+(n===1?' ace':'')+'">'+PC_PIPS[n].map(p=>'<i style="left:'+p[0]+'%;top:'+p[1]+'%'+(p[2]?';transform:translate(-50%,-50%) rotate(180deg)':'')+'">'+s+'</i>').join('')+'</div>';
  return '<div class="pc-face"><span class="pc-i tl"><b>'+r+'</b><i>'+s+'</i></span>'+mid+'<span class="pc-i br"><b>'+r+'</b><i>'+s+'</i></span></div>'}
function bjCardHtml(c,delay,hidden,flip){
  const fresh=!bjSeen.has(c.id);if(fresh){bjSeen.add(c.id);setTimeout(()=>bjSnd('card'),delay*1000)}
  const red=c.s==='♥'||c.s==='♦';
  return '<div class="card pc'+(red?' red':'')+(hidden?' back':'')+(fresh?' deal':'')+(fresh&&!hidden?' flipin':'')+(flip?' reveal':'')+'" style="--d:'+(fresh?delay.toFixed(2):0)+'s"><div class="in"><div class="cf">'+pcFace(c.r,c.s)+'</div><div class="cb"><span>PC</span></div></div></div>'}
function cardHtml(c,cls){const s=CARD_S[c.s];return '<div class="hl-c pc '+(c.s===1||c.s===2?'red ':'')+(cls||'')+'">'+pcFace(CARD_V[c.v-1],s)+'</div>'}

/* Plinko — vraie chute avec gravité et rebonds sur les clous */
const PLX={raf:0,run:null,hits:{},bin:null,W:0};
function plGeo(W){const H=Math.round(W*1.08),SP=W*.068,top=H*.07,rs=H*.062;return {W,H,SP,top,rs,rb:SP*.21,rp:SP*.12,binY:top+PL_ROWS*rs+H*.02,binH:H*.075}}
function plPegX(G,r,j){return G.W/2+(j-(r+2)/2)*G.SP}
function plFrame(){PLX.raf=0;const cv=document.getElementById('plCv');if(!cv||!ui.gmOpen)return;
  const box=cv.parentElement,dpr=Math.min(2,window.devicePixelRatio||1),W=Math.max(220,Math.floor(Math.min(box.clientWidth,box.clientHeight/1.08,460))),G=plGeo(W);
  if(cv.width!==Math.round(G.W*dpr)||cv.height!==Math.round(G.H*dpr)){cv.width=Math.round(G.W*dpr);cv.height=Math.round(G.H*dpr);cv.style.width=G.W+'px';cv.style.height=G.H+'px'}
  const x=cv.getContext('2d'),now=performance.now();x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,G.W,G.H);
  // planche
  const bg=x.createLinearGradient(0,0,0,G.H);bg.addColorStop(0,'#13234a');bg.addColorStop(1,'#070d1f');x.fillStyle=bg;x.beginPath();x.roundRect?x.roundRect(0,0,G.W,G.H,22):x.rect(0,0,G.W,G.H);x.fill();
  const sp=x.createRadialGradient(G.W/2,0,10,G.W/2,0,G.H*.9);sp.addColorStop(0,'rgba(110,150,255,.28)');sp.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=sp;x.fillRect(0,0,G.W,G.H);
  // clous
  for(let r=0;r<PL_ROWS;r++)for(let j=0;j<r+3;j++){const px=plPegX(G,r,j),py=G.top+r*G.rs,h=PLX.hits[r+'_'+j],glow=h?Math.max(0,1-(now-h)/350):0;
    if(glow){const gg=x.createRadialGradient(px,py,0,px,py,G.SP*.5);gg.addColorStop(0,'rgba(140,200,255,'+(.8*glow)+')');gg.addColorStop(1,'rgba(140,200,255,0)');x.fillStyle=gg;x.beginPath();x.arc(px,py,G.SP*.5,0,7);x.fill()}
    x.fillStyle='rgba(0,0,0,.5)';x.beginPath();x.arc(px+1.5,py+2,G.rp,0,7);x.fill();
    const pg=x.createRadialGradient(px-G.rp*.4,py-G.rp*.4,.5,px,py,G.rp*1.1);pg.addColorStop(0,'#ffffff');pg.addColorStop(.5,'#c9d3e6');pg.addColorStop(1,'#56627a');x.fillStyle=pg;x.beginPath();x.arc(px,py,G.rp,0,7);x.fill()}
  // cases du bas
  PL_MULT.forEach((m,k)=>{const cx=G.W/2+(k-6)*G.SP,w=G.SP*.9,hit=PLX.bin&&PLX.bin.k===k?Math.max(0,1-(now-PLX.bin.t)/900):0,y=G.binY+hit*4;
    const c=m>=6?['#ff5a6e','#a3122a']:m>=1.5?['#ffb547','#b36a05']:m>=1?['#ffe066','#b38f0a']:['#8b95a8','#4a5263'];
    if(hit){x.fillStyle='rgba(255,220,120,'+(.5*hit)+')';x.beginPath();x.arc(cx,y+G.binH/2,G.SP*.9,0,7);x.fill()}
    const g=x.createLinearGradient(0,y,0,y+G.binH);g.addColorStop(0,c[0]);g.addColorStop(1,c[1]);x.fillStyle=g;x.beginPath();x.roundRect?x.roundRect(cx-w/2,y,w,G.binH,5):x.rect(cx-w/2,y,w,G.binH);x.fill();
    x.fillStyle='rgba(255,255,255,.35)';x.fillRect(cx-w/2+2,y+2,w-4,2);
    x.fillStyle='#1b1300';x.font='800 '+Math.max(8,Math.round(G.SP*.27))+'px Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(String(m).replace('.',','),cx,y+G.binH/2+1)});
  // bille
  let b=null;if(PLX.run){const s=PLX.run,t=(now-s.t0)/1000;let acc=0,seg=null;for(const q of s.seg){if(t<acc+q.T){seg=q;break}acc+=q.T}
    if(!seg){b={x:s.end[0],y:s.end[1]};if(!s.done){s.done=1;s.cb()}}
    else{const u=t-acc;b={x:seg.x0+(seg.x1-seg.x0)*(u/seg.T),y:seg.y0-seg.v*u+seg.g*u*u/2};if(seg.peg&&!seg.hit){seg.hit=1;PLX.hits[seg.peg]=now;bjSnd('tick')}}}
  else if(plLast!=null)b={x:G.W/2+(plLast-6)*G.SP,y:G.binY-G.rb*.2};
  if(b){x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.ellipse(b.x+2,b.y+3,G.rb,G.rb*.7,0,0,7);x.fill();
    const bb=x.createRadialGradient(b.x-G.rb*.4,b.y-G.rb*.45,.5,b.x,b.y,G.rb*1.1);bb.addColorStop(0,'#fff6f0');bb.addColorStop(.35,'#ff7a8a');bb.addColorStop(1,'#9c0f22');x.fillStyle=bb;x.beginPath();x.arc(b.x,b.y,G.rb,0,7);x.fill()}
  if(PLX.run||PLX.bin&&now-PLX.bin.t<1000||Object.values(PLX.hits).some(h=>now-h<400))PLX.raf=requestAnimationFrame(plFrame);else PLX.raf=0}
function plLoop(){if(!PLX.raf)PLX.raf=requestAnimationFrame(plFrame)}
function plParts(){setTimeout(plLoop,0);return {stage:'<div class="pl3"><canvas id="plCv" aria-label="Plinko"></canvas></div>'+gFxHtml('pl'),ctl:gBetCtl('pl','Lâcher la bille')}}
function plDrop(){
  if(gBusy)return;if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer.');return}
  const bet=bjBet();if(state.coins<bet){toast('Pas assez de pièces');return}
  const path=[];let k=0;for(let r=0;r<PL_ROWS;r++){const d=bjRand(2);path.push(d);k+=d}
  gStart('pl',bet,Math.floor(bet*PL_MULT[k]),{k});gBusy=true;plLast=null;PLX.bin=null;bjSnd('chip');gRefresh();
  const cv=document.getElementById("plCv"),W=cv?parseFloat(cv.style.width)||360:360,G=plGeo(W),g=G.H*7;
  // points de contact : sur le clou, un peu du côté où la bille va partir
  const C=[];let j=1;for(let r=0;r<PL_ROWS;r++){const side=path[r]?1:-1;C.push({x:plPegX(G,r,j)+side*G.rb*(.25+Math.random()*.25),y:G.top+r*G.rs-(G.rp+G.rb)*.92,peg:r+'_'+j});j+=path[r]}
  const end=[G.W/2+(k-6)*G.SP,G.binY-G.rb*.2],seg=[];
  const hop=(a,b,h,peg)=>{const dy=b.y-a.y,v=Math.sqrt(2*g*h),T=(v+Math.sqrt(v*v+2*g*dy))/g;seg.push({x0:a.x,y0:a.y,x1:b.x,y1:b.y,v,g,T,peg})};
  hop({x:G.W/2+(Math.random()-.5)*G.rb,y:-G.rb},C[0],0,null);
  for(let r=0;r<PL_ROWS-1;r++)hop(C[r],C[r+1],G.rs*(.22+Math.random()*.12),C[r].peg);
  hop(C[PL_ROWS-1],{x:end[0],y:end[1]},G.rs*.25,C[PL_ROWS-1].peg);
  const last=seg[seg.length-1];seg.push({x0:end[0],y0:end[1],x1:end[0],y1:end[1],v:Math.sqrt(2*g*G.rs*.08),g,T:2*Math.sqrt(2*g*G.rs*.08)/g,peg:null});
  PLX.hits={};PLX.run={t0:performance.now(),seg,end,cb:()=>{PLX.run=null;PLX.bin={k,t:performance.now()};bjSnd('card');plLast=k;gBusy=false;gFinish();gRefresh()}};plLoop();
  setTimeout(()=>{if(PLX.run&&!PLX.run.done){PLX.run.done=1;PLX.run.cb()}},12000)}

/* Bonneteau — vrais gobelets sur un tapis, mélangés en profondeur */
function bnParts(){const r=MG.run&&MG.run.g==='bn'?MG.run:null,L=r||MG.bnL,pos=L?L.pos:[0,1,2],ph=r?r.ph:L?'end':'idle';
  const cups=[0,1,2].map(c=>'<button class="bn-cup bn3'+(ph==='end'?' up':'')+(L&&L.pick===c?' pk':'')+'" id="bnC'+c+'" data-bnc="'+c+'" style="left:'+(pos[c]*33.3+16.6)+'%"><i class="bn3-sh"></i>'+(ph==='end'&&L&&L.ball===c?'<i class="bn3-ball"></i>':'')+'<div class="bn3-cup"><i></i></div></button>').join('');
  const msg=ph==='pick'?'Où est la balle ?':ph==='shuffle'?'Ça mélange…':ph==='show'?'La balle est cachée sous un des 3 gobelets…':'';
  return {stage:'<div class="bn-w"><div class="bn-t bn3-t">'+cups+'</div><div class="hl-m">'+msg+'</div></div>'+gFxHtml('bn'),ctl:r?'<p class="bj-note">'+(ph==='pick'?'Touche un gobelet · gain '+mgM(BN_M):'…')+'</p>':gBetCtl('bn','🥤 Jouer')}}
function bnPlay(){const r=mgBegin('bn',{pos:[0,1,2],ph:'show'});if(!r)return;r.cash=()=>null;MG.bnL=null;gRefresh();
  let i=0;const N=11;const sw=()=>{if(MG.run!==r)return;if(i>=N){r.ph='pick';gRefresh();return}
    const a=bjRand(3),b=(a+1+bjRand(2))%3,ca=r.pos.indexOf(a),cb=r.pos.indexOf(b);r.pos[ca]=b;r.pos[cb]=a;const d=Math.max(.17,.32-i*.014);
    [ca,cb].forEach((c,k)=>{const e=$('#bnC'+c);if(!e)return;e.style.transition='left '+d+'s cubic-bezier(.45,0,.55,1),transform '+d+'s ease-in-out';e.style.left=(r.pos[c]*33.3+16.6)+'%';e.style.zIndex=k?1:3;e.style.transform='translateX(-50%) translateY('+(k?-10:8)+'px) scale('+(k?.88:1.1)+')';setTimeout(()=>{e.style.transform='translateX(-50%)'},d*500)});
    bjSnd('tick');i++;setTimeout(sw,d*1000+20)};
  setTimeout(()=>{if(MG.run!==r)return;r.ph='shuffle';gRefresh();setTimeout(sw,380)},700)}

/* Course de chevaux — piste en gazon, foule, poussière et galop */
function chParts(){const L=MG.chL,sel=MG.chSel,run=gBusy&&MG.chRun;
  const lanes=CH.map((h,i)=>'<div class="ch-l ch3-l'+(L&&!gBusy&&L.w===i?' win':'')+'" style="--hc:'+h[2]+'"><span class="ch-n">'+(i+1)+'</span><div class="ch-t"><b class="ch-h ch3-h'+(run?' run':'')+'" id="chH'+i+'" style="left:'+(L?L.end[i]:2)+'%;animation-delay:-'+(i*.13)+'s"><em>🏇</em><s></s></b></div></div>').join('');
  const picks='<div class="ch-p">'+CH.map((h,i)=>'<button class="'+(sel===i?'on':'')+'" data-chs="'+i+'" style="--hc:'+h[2]+'"'+(gBusy?' disabled':'')+'><b>'+(i+1)+'. '+h[0]+'</b><small>'+mgM(chM(i))+'</small></button>').join('')+'</div>';
  return {stage:'<div class="ch-w"><div class="ch3-stand'+(run?' run':'')+'"></div><div class="ch-race ch3-race'+(run?' run':'')+'">'+lanes+'<i class="ch-fin"></i></div>'+(L&&!gBusy?'<div class="hl-m">🏆 Vainqueur : <b>'+CH[L.w][0]+'</b></div>':'')+picks+'</div>'+gFxHtml('ch'),ctl:gBetCtl('ch','🏇 Lancer la course')}}
function chPlay(){const bet=mgPre();if(!bet)return;const sel=MG.chSel;let r=Math.random(),w=CH.length-1;for(let i=0;i<CH.length;i++){if(r<CH[i][1]){w=i;break}r-=CH[i][1]}
  const fin=CH.map((_,i)=>i===w?100:72+Math.random()*24),ph=CH.map(()=>Math.random()*6),end=fin.map(f=>2+f*.86);
  MG.chL=null;MG.chRun=1;mgGo('ch',bet,w===sel?bet*chM(sel):0,5000,()=>{MG.chRun=0;MG.chL={w,end}});
  const t0=performance.now(),D=4600;let gl=0;const step=()=>{const t=Math.min(1,(performance.now()-t0)/D);
    CH.forEach((_,i)=>{const e=$('#chH'+i);if(!e)return;const p=fin[i]*(t*t*(3-2*t))+Math.sin(t*9+ph[i])*7*(1-t)*t;e.style.left=(2+Math.max(0,p)*.86)+'%'});
    if(t-gl>.045&&t<.97){gl=t;bjSnd('tick')}
    if(t<1)requestAnimationFrame(step)};requestAnimationFrame(step)}

/* Gratte-ticket — vraie couche argentée à gratter avec le doigt */
function gtParts(){const T=MG.gt;
  const grid=T?'<div class="gt-t gt3" id="gtT"><div class="gt-h">🎟️ PRONO-TICKET <small>N° '+(1e5+bjRand(9e5))+'</small></div><div class="gt-g">'+T.cells.map((c,i)=>'<div class="gt-c'+(T.rev[i]?' rev':'')+(T.done&&T.w&&c===T.w[0]?' win':'')+'" data-gti="'+i+'"><span>'+c+'</span>'+(T.rev[i]?'':'<canvas class="gt-sc" data-gts="'+i+'"></canvas>')+'</div>').join('')+'</div><div class="gt-foot">3 symboles identiques = gagné · 💎×50 7️⃣×20 ⭐×10 ⚽×5 🍀×2 🪙×1</div></div>'
    :'<div class="gt-t gt3 idle"><div class="gt-h">🎟️ PRONO-TICKET</div><p>3 symboles identiques = gagné<br>💎 ×50 · 7️⃣ ×20 · ⭐ ×10 · ⚽ ×5 · 🍀 ×2 · 🪙 ×1</p></div>';
  if(T&&!T.done)setTimeout(gtInit,0);
  return {stage:grid+gFxHtml('gt'),ctl:T&&!T.done?'<button class="bj-deal" data-gtall="1">✨ Tout gratter</button><p class="bj-note">Gratte la couche argentée avec le doigt (ou la souris)</p>':gBetCtl('gt','🎟️ Acheter un ticket')}}
function gtInit(){document.querySelectorAll('canvas.gt-sc').forEach(cv=>{if(cv.dataset.ok)return;cv.dataset.ok=1;const r=cv.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.max(10,Math.round(r.width*dpr));cv.height=Math.max(10,Math.round(r.height*dpr));const x=cv.getContext('2d'),W=cv.width,H=cv.height;
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#9aa1ad');g.addColorStop(.35,'#e9ecf1');g.addColorStop(.55,'#b9bfc9');g.addColorStop(1,'#eef0f4');x.fillStyle=g;x.fillRect(0,0,W,H);
  for(let k=0;k<W*H/30;k++){x.fillStyle='rgba('+(Math.random()<.5?'255,255,255':'60,66,80')+','+(Math.random()*.18)+')';x.fillRect(Math.random()*W,Math.random()*H,1.5*dpr,1.5*dpr)}
  x.fillStyle='rgba(70,76,90,.55)';x.font='800 '+Math.round(H*.13)+'px Sora,Inter,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('GRATTEZ',W/2,H/2);
  x.globalCompositeOperation='destination-out';x.lineCap='round';x.lineJoin='round';x.lineWidth=Math.max(14,W*.2);cv._n=0})}
function gtScratch(cv,px,py,from){const x=cv.getContext('2d'),r=cv.getBoundingClientRect(),k=cv.width/r.width,X=(px-r.left)*k,Y=(py-r.top)*k;
  x.beginPath();if(from){x.moveTo(from[0],from[1]);x.lineTo(X,Y)}else{x.arc(X,Y,x.lineWidth/2,0,7);x.fill();x.moveTo(X,Y)}x.stroke();
  if(++cv._n%5===0){if(cv._n%10===0)bjSnd('tick');const d=x.getImageData(0,0,cv.width,cv.height).data;let c=0,t=0;for(let i=3;i<d.length;i+=32){t++;if(d[i]<40)c++}if(c/t>.5)gtRev(+cv.dataset.gts)}
  return [X,Y]}
let gtCur=null;
document.addEventListener('pointerdown',e=>{const cv=e.target.closest&&e.target.closest('canvas.gt-sc');if(!cv)return;e.preventDefault();gtCur={cv,p:gtScratch(cv,e.clientX,e.clientY)}});
document.addEventListener('pointermove',e=>{if(!gtCur)return;const el=document.elementFromPoint(e.clientX,e.clientY),cv=el&&el.closest&&el.closest('canvas.gt-sc');
  if(!cv){gtCur.p=null;return}if(cv!==gtCur.cv)gtCur={cv,p:null};gtCur.p=gtScratch(cv,e.clientX,e.clientY,gtCur.p)},{passive:true});
document.addEventListener('pointerup',()=>{gtCur=null});document.addEventListener('pointercancel',()=>{gtCur=null});

/* Crash du ballon — courbe lumineuse, ciel qui défile, explosion */
let crCvL=null;
function crPaint(r,boomT){const cv=document.getElementById('crCv');if(!cv)return;const box=cv.parentElement,dpr=Math.min(2,window.devicePixelRatio||1),W=box.clientWidth,H=box.clientHeight;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}
  const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);const P=r?r.P:[],last=P.length?P[P.length-1]:[0,1],T=Math.max(6,last[0]*1.15),M=Math.max(2,last[1]*1.2);
  const alt=Math.min(1,Math.log(last[1])/Math.log(50));const bg=x.createLinearGradient(0,0,0,H);bg.addColorStop(0,'rgb('+Math.round(10+20*(1-alt))+','+Math.round(18+40*(1-alt))+','+Math.round(60+60*(1-alt))+')');bg.addColorStop(1,'rgb('+Math.round(20+40*(1-alt))+','+Math.round(40+60*(1-alt))+','+Math.round(90+40*(1-alt))+')');x.fillStyle=bg;x.fillRect(0,0,W,H);
  // étoiles et nuages qui défilent
  const off=last[0]*26;x.fillStyle='rgba(255,255,255,'+(.25+.6*alt)+')';for(let i=0;i<40;i++){const sx=((i*97.3-off*.4)%W+W)%W,sy=(i*53.7)%(H*.8);x.fillRect(sx,sy,1.4,1.4)}
  for(let i=0;i<5;i++){const cx=((i*W/4.2-off)%(W*1.3)+W*1.3)%(W*1.3)-W*.15,cy=H*(.25+.13*i)+alt*H*.4;x.fillStyle='rgba(255,255,255,'+(.1*(1-alt))+')';x.beginPath();x.ellipse(cx,cy,W*.12,H*.04,0,0,7);x.ellipse(cx+W*.05,cy-H*.025,W*.07,H*.04,0,0,7);x.fill()}
  // grille
  const L=36,B=H-24,X=t=>L+(W-L-12)*(t/T),Y=m=>B-(B-16)*((m-1)/(M-1));
  x.strokeStyle='rgba(255,255,255,.08)';x.lineWidth=1;x.fillStyle='rgba(255,255,255,.45)';x.font='600 10px Inter,sans-serif';x.textAlign='right';x.textBaseline='middle';
  const stp=M>20?10:M>8?2:M>4?1:.5;for(let m=1;m<=M;m+=stp){const y=Y(m);x.beginPath();x.moveTo(L,y);x.lineTo(W-8,y);x.stroke();x.fillText('×'+String(m).replace('.',','),L-5,y)}
  if(P.length>1){x.beginPath();x.moveTo(X(P[0][0]),Y(P[0][1]));for(const p of P)x.lineTo(X(p[0]),Y(p[1]));
    const fg=x.createLinearGradient(0,B,0,0);fg.addColorStop(0,'rgba(52,227,164,0)');fg.addColorStop(1,boomT!=null?'rgba(255,77,97,.35)':'rgba(52,227,164,.35)');x.save();x.lineTo(X(last[0]),B);x.lineTo(X(P[0][0]),B);x.closePath();x.fillStyle=fg;x.fill();x.restore();
    x.beginPath();x.moveTo(X(P[0][0]),Y(P[0][1]));for(const p of P)x.lineTo(X(p[0]),Y(p[1]));x.strokeStyle=boomT!=null?'#ff4d61':'#34e3a4';x.lineWidth=3.5;x.shadowColor=x.strokeStyle;x.shadowBlur=14;x.stroke();x.shadowBlur=0}
  const bx=X(last[0]),by=Y(last[1]);
  if(boomT==null){if(r&&!r.crashed){for(let i=0;i<10;i++){x.fillStyle='rgba(255,'+(140+i*10)+',60,'+(.5-i*.045)+')';x.beginPath();x.arc(bx-i*4,by+i*2.2,6-i*.45,0,7);x.fill()}}
    x.save();x.translate(bx,by);x.rotate(last[0]*4);x.font='26px serif';x.textAlign='center';x.textBaseline='middle';x.fillText('⚽',0,0);x.restore()}
  else{const k=Math.min(1,boomT/700);for(let i=0;i<26;i++){const a=i/26*Math.PI*2,d=k*(30+(i%5)*12);x.fillStyle='rgba(255,'+(120+(i%4)*30)+',60,'+(1-k)+')';x.beginPath();x.arc(bx+Math.cos(a)*d,by+Math.sin(a)*d,4*(1-k)+1,0,7);x.fill()}
    const fl=x.createRadialGradient(bx,by,0,bx,by,50*(1-k*.5));fl.addColorStop(0,'rgba(255,240,200,'+(1-k)+')');fl.addColorStop(1,'rgba(255,120,60,0)');x.fillStyle=fl;x.beginPath();x.arc(bx,by,50,0,7);x.fill()}}
function crParts(){const r=MG.run&&MG.run.g==='cr'?MG.run:null,last=MG.crHist[0];
  const hist='<div class="cr-hist">'+MG.crHist.map(x=>'<span class="'+(x.c>=2?'hi':'')+'">'+mgM(x.c)+'</span>').join('')+'</div>';
  const st='<div class="cr-box cr3" id="crBox"><canvas id="crCv"></canvas><div class="cr-m" id="crM">'+(r?mgM(crNow()):last?(last.ok?mgM(last.m):'💥 '+mgM(last.c)):'×1,00')+'</div>'+
    (!r&&last?'<div class="cr-sub">'+(last.ok?'Encaissé ! Le ballon a éclaté à '+mgM(last.c):'Le ballon a éclaté…')+'</div>':'')+'</div>';
  setTimeout(()=>crPaint(r||crCvL,r||!crCvL||crCvL.ok?null:700),0);
  return {stage:hist+st+gFxHtml('cr'),ctl:r?mgCashBtn(r.bet*crNow()):gBetCtl('cr','🚀 Lancer le ballon')}}
function crStart(){const r0=Math.random(),crash=Math.max(1,Math.floor(.97/(1-r0)*100)/100);
  const r=mgBegin('cr',{crash:Math.min(crash,1000)});if(!r)return;r.t0=performance.now();r.P=[[0,1]];crCvL=null;gRefresh();
  const loop=()=>{if(MG.run!==r){if(!r.crashed){crCvL={P:r.P,ok:1}}return}const m=crNow(),t=(performance.now()-r.t0)/1000;
    if(m>=r.crash){r.crashed=1;r.lost=1;r.P.push([t,r.crash]);crCvL={P:r.P,ok:0};MG.crHist.unshift({m:r.crash,ok:0,c:r.crash});MG.crHist=MG.crHist.slice(0,8);bjSnd('lose');
      const t1=performance.now(),bl=()=>{const d=performance.now()-t1;crPaint(r,d);if(d<700)requestAnimationFrame(bl)};requestAnimationFrame(bl);setTimeout(()=>{if(MG.run===r)mgEnd(0)},750);return}
    const el=$('#crM');if(el)el.textContent=mgM(m);const cb=document.querySelector('.mg-cash');if(cb)cb.textContent='💰 Encaisser · '+nf(Math.floor(r.bet*m))+' 🪙';
    r.P.push([t,m]);if(r.P.length>600)r.P.splice(1,1);crPaint(r);r.raf=requestAnimationFrame(loop)};
  r.raf=requestAnimationFrame(loop)}

/* 6. La Tour */
const TW_N=8,twM=k=>mgF2(.97*Math.pow(1.5,k));
function twParts(){const r=MG.run&&MG.run.g==='tw'?MG.run:null,L=r||MG.twL;
  let rows='';for(let f=TW_N-1;f>=0;f--){const cur=r&&r.k===f,done=L&&f<L.k,show=L&&!r;
    rows+='<div class="tw-r'+(cur?' cur':'')+'"><span>'+mgM(twM(f+1))+'</span>'+[0,1,2].map(c=>{const trap=L&&L.traps[f]===c,pick=L&&L.picks[f]===c;
      return '<button class="tw-c'+(pick&&!trap?' ok':'')+(show&&trap?' trap':'')+(pick&&trap?' boom':'')+'" data-twc="'+c+'"'+(cur?'':' disabled')+'>'+(pick&&!trap?'💎':(show&&trap)||(pick&&trap)?'💀':'')+'</button>'}).join('')+'</div>'}
  return {stage:'<div class="tw-w">'+rows+'</div>'+gFxHtml('tw'),ctl:r?(r.k?mgCashBtn(r.bet*twM(r.k)):'<p class="bj-note">Choisis une case par étage. Une seule est piégée !</p>'):gBetCtl('tw','🗼 Monter la tour')}}
function twPlay(){const traps=Array.from({length:TW_N},()=>bjRand(3));const r=mgBegin('tw',{traps,picks:[],k:0});if(!r)return;r.cash=()=>r.k?r.bet*twM(r.k):null;MG.twL=null;gRefresh()}
function twPick(c){const r=MG.run;if(!r||r.g!=='tw')return;r.picks[r.k]=c;
  if(r.traps[r.k]===c){r.lost=1;MG.twL=r;bjSnd('lose');mgEnd(0);return}
  r.k++;bjSnd('tick');mgSetWin(r.bet*twM(r.k));if(r.k>=TW_N){MG.twL=r;mgEnd(r.bet*twM(r.k));return}gRefresh()}

/* 7. Keno */
const knC=(n,k)=>{if(k<0||k>n)return 0;let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r};
const KN_PAY=(()=>{const T={};for(let n=1;n<=10;n++){const thr=n<=2?n:n===3?2:Math.ceil(n/2),raw=h=>h<thr?0:Math.pow(3.2,h-thr);
  let ev=0;for(let h=0;h<=n;h++)ev+=knC(n,h)*knC(40-n,10-h)/knC(40,10)*raw(h);const s=.95/ev;T[n]=Array.from({length:n+1},(_,h)=>Math.min(5000,mgF2(raw(h)*s)))}return T})();
function knParts(){const sel=MG.knSel,L=MG.knL,n=sel.length;
  const cells=Array.from({length:40},(_,i)=>{const on=sel.includes(i),dr=L&&!gBusy&&L.draw.includes(i);return '<button class="kn-c'+(on?' on':'')+(dr?' dr':'')+(on&&dr?' hit':'')+'" data-knp="'+i+'" id="knC'+i+'"'+(gBusy?' disabled':'')+'>'+(i+1)+'</button>'}).join('');
  const pay=n?'<div class="kn-pay">'+KN_PAY[n].map((m,h)=>m>0?'<span class="'+(L&&!gBusy&&L.hits===h&&L.n===n?'on':'')+'">'+h+' ✓ '+mgM(m)+'</span>':'').join('')+'</div>':'<div class="kn-pay"><span>Choisis 1 à 10 numéros</span></div>';
  return {stage:'<div class="kn-w"><div class="mn-top"><span>'+n+'/10 choisis'+(L&&!gBusy?' · <b>'+L.hits+' bon'+(L.hits>1?'s':'')+'</b>':'')+'</span><div class="mn-n"><button data-knx="r"'+(gBusy?' disabled':'')+'>🎲 Hasard</button><button data-knx="c"'+(gBusy?' disabled':'')+'>Effacer</button></div></div><div class="kn-g">'+cells+'</div>'+pay+'</div>'+gFxHtml('kn'),
    ctl:n?gBetCtl('kn','🎯 Tirer 10 boules'):'<p class="bj-note">Touche des numéros dans la grille.</p>'}}
function knPick(i){if(gBusy)return;const s=MG.knSel,j=s.indexOf(i);if(j>=0)s.splice(j,1);else if(s.length<10)s.push(i);else{toast('10 numéros maximum');return}MG.knL=null;bjSnd('tick');gRefresh()}
function knX(k){if(gBusy)return;if(k==='c')MG.knSel=[];else{const s=[];while(s.length<(MG.knSel.length||5)){const x=bjRand(40);if(!s.includes(x))s.push(x)}MG.knSel=s}MG.knL=null;bjSnd('chip');gRefresh()}
function knPlay(){const sel=MG.knSel.slice(),n=sel.length;if(!n)return;const bet=mgPre();if(!bet)return;const draw=[];while(draw.length<10){const x=bjRand(40);if(!draw.includes(x))draw.push(x)}
  const hits=draw.filter(x=>sel.includes(x)).length;MG.knL=null;mgGo('kn',bet,bet*KN_PAY[n][hits],1900,()=>{MG.knL={draw,hits,n}});
  draw.forEach((x,i)=>setTimeout(()=>{const e=$('#knC'+x);if(e){e.classList.add('dr');if(sel.includes(x))e.classList.add('hit')}bjSnd(sel.includes(x)?'card':'tick')},150+i*160))}

/* 8. Jongles + 12. Lancer franc (jeu de timing) */
const TM={jg:{step:1.5,max:15},lf:{step:1.6,max:12}};
function tmZone(n){const w=Math.max(7,30-n*2);return {w,c:w/2+3+Math.random()*(94-w)}}
function tmInfo(r){return r.frozen?'stable à ×1':'en baisse ↓'}
function tmParts(g){const r=MG.run&&MG.run.g===g?MG.run:null,L=MG.tmL&&MG.tmL.g===g?MG.tmL:null,Z=r?r.z:{w:30,c:50};
  const scene=g==='jg'?'<div class="jg-s"><div class="jg-ball'+(L&&L.ok?' up':'')+(L&&!L.ok?' fall':'')+'" id="tmB">⚽</div><div class="jg-p">🧍</div></div>'
    :'<div class="lf-s"><div class="lf-board"><div class="lf-hoop"></div></div><div class="lf-ball'+(L&&L.ok?' in':'')+(L&&!L.ok?' miss':'')+'" id="tmB">🏀</div></div>';
  const bar='<div class="tm-bar"><i class="z" style="left:'+(Z.c-Z.w/2)+'%;width:'+Z.w+'%"></i><b id="tmK" style="left:'+(r?r.pos:50)+'%"></b></div>';
  const st='<div class="tm-w">'+scene+(r?'<div class="tm-m'+(r.m<1?' low':'')+'" id="tmM">'+mgM(r.m)+'</div><div class="hl-m">'+(g==='jg'?'Jongles':'Paniers')+' : <b>'+r.n+'</b> · <span id="tmI">'+tmInfo(r)+'</span></div>':L&&!L.ok?'<div class="tb-msg ko">'+(L.zero?'TOMBÉ À 0 !':'RATÉ !')+'</div>':'')+bar+'</div>';
  const ctl=r?'<button class="bj-deal tm-tap" data-mgtap="1">'+(g==='jg'?'🦶 Jongler !':'🏀 Tirer !')+'</button>'+(r.n?mgCashBtn(r.bet*r.m):'<p class="bj-note">Touche quand le curseur est dans la zone verte</p>'):gBetCtl(g,g==='jg'?'⚽ Commencer':'🏀 Commencer');
  return {stage:st+gFxHtml(g),ctl}}
function jgParts(){return tmParts('jg')}function lfParts(){return tmParts('lf')}
function tmPlay(g){const r=mgBegin(g,{n:0,pos:0,dir:1,z:tmZone(0),m:1,frozen:true,ws:0});if(!r)return;r.cash=()=>r.n?r.bet*r.m:null;MG.tmL=null;r.lt=performance.now();gRefresh();
  const loop=now=>{if(MG.run!==r)return;const dt=Math.min(.05,(now-r.lt)/1000);r.lt=now;const sp=55+r.n*11;r.pos+=r.dir*sp*dt;if(r.pos>100){r.pos=200-r.pos;r.dir=-1}if(r.pos<0){r.pos=-r.pos;r.dir=1}
    const k=$('#tmK');if(k)k.style.left=r.pos+'%';
    if(!r.frozen){r.m=r.m*Math.exp(-.25*dt)-.12*dt;
      if(r.m<=0){r.m=0;r.lost=1;MG.tmL={g,ok:false,zero:true};bjSnd('lose');mgEnd(0);return}
      const e=$('#tmM');if(e){e.textContent=mgM(r.m);e.classList.toggle('low',r.m<1)}const cb=document.querySelector('.mg-cash');if(cb&&r.n)cb.textContent='💰 Encaisser · '+nf(Math.floor(r.bet*r.m))+' 🪙';
      r.ws+=dt;if(r.ws>.5){r.ws=0;if(state.gpend)state.gpend.win=Math.floor(r.bet*r.m)}}
    requestAnimationFrame(loop)};requestAnimationFrame(loop)}
function jgPlay(){tmPlay('jg')}function lfPlay(){tmPlay('lf')}
function tmTap(){const r=MG.run;if(!r||!TM[r.g])return;const g=r.g,ok=Math.abs(r.pos-r.z.c)<=r.z.w/2;MG.tmL={g,ok};
  if(!ok){r.lost=1;bjSnd('lose');mgEnd(0);return}
  r.n++;r.z=tmZone(r.n);bjSnd('win');
  if(r.m<1){r.m=1;r.frozen=true}else{r.m=mgF2(r.m*TM[g].step);r.frozen=false}
  mgSetWin(r.bet*r.m);if(r.n>=TM[g].max){mgEnd(r.bet*r.m);return}gRefresh()}

/* 9. Bonneteau */
const BN_M=2.9;
function bnPick(c){const r=MG.run;if(!r||r.g!=='bn'||r.ph!=='pick')return;const ok=bjRand(3)===0;r.ball=ok?c:[0,1,2].filter(x=>x!==c)[bjRand(2)];r.pick=c;MG.bnL=r;bjSnd(ok?'win':'lose');mgEnd(ok?r.bet*BN_M:0)}

/* 10. Baccarat */
const BC_B={J:['Joueur',2],B:['Banquier',1.95],E:['Égalité',9]};
const bcV=c=>c.v>=10?0:c.v;const bcPt=h=>h.reduce((s,c)=>s+bcV(c),0)%10;
function bcDeal(){const p=[rCard(),rCard()],b=[rCard(),rCard()];let pp=bcPt(p),bp=bcPt(b);
  if(pp<8&&bp<8){let p3=null;if(pp<=5){p3=rCard();p.push(p3)}
    const v=p3?bcV(p3):null,bp2=bcPt(b);
    const draw=p3==null?bp2<=5:bp2<=2||(bp2===3&&v!==8)||(bp2===4&&v>=2&&v<=7)||(bp2===5&&v>=4&&v<=7)||(bp2===6&&(v===6||v===7));
    if(draw)b.push(rCard())}
  pp=bcPt(p);bp=bcPt(b);return{p,b,pp,bp,res:pp>bp?'J':bp>pp?'B':'E'}}
function bcParts(){const L=gBusy?null:MG.bcL,sel=MG.bcSel;
  const hand=(t,h,pt,w)=>'<div class="bc-h'+(w?' win':'')+'"><div class="bc-t">'+t+(h?' · <b>'+pt+'</b>':'')+'</div><div class="bc-cs">'+(h?h.map((c,i)=>cardHtml(c,'md deal" style="animation-delay:'+(i*.15)+'s')).join(''):'<div class="hl-c md back">?</div><div class="hl-c md back">?</div>')+'</div></div>';
  const st='<div class="bc-w">'+hand('Joueur',L&&L.p,L&&L.pp,L&&L.res==='J')+hand('Banquier',L&&L.b,L&&L.bp,L&&L.res==='B')+(L?'<div class="hl-m">'+(L.res==='E'?'Égalité !':BC_B[L.res][0]+' gagne')+'</div>':'')+
    '<div class="ch-p bc-p">'+Object.keys(BC_B).map(k=>'<button class="'+(sel===k?'on':'')+'" data-bcs="'+k+'"'+(gBusy?' disabled':'')+'><b>'+BC_B[k][0]+'</b><small>'+mgM(BC_B[k][1])+'</small></button>').join('')+'</div></div>';
  return {stage:st+gFxHtml('bc'),ctl:gBetCtl('bc','🃏 Distribuer')}}
function bcPlay(){const bet=mgPre();if(!bet)return;const d=bcDeal(),sel=MG.bcSel;const win=d.res===sel?bet*BC_B[sel][1]:d.res==='E'?bet:0;MG.bcL=d;mgGo('bc',bet,win,900)}

/* 11. Méga-jackpot */
const JP_SYM=['👑','💎','7️⃣','⭐','⚽','🍀'],JP_W=[[40,.002,'💎'],[20,.005,'7️⃣'],[10,.012,'⭐'],[5,.03,'⚽'],[3,.06,'🍀']];
async function jpLoad(){if(MG.jpT&&Date.now()-MG.jpT<20000)return;MG.jpT=Date.now();try{const d=await rpc('jp_etat',{});if(d){MG.jp=d;if(ui.gmOpen&&gGame()==='jp'&&!gBusy)gRefresh()}}catch(e){MG.jp=MG.jp||{err:1}}}
function jpParts(){jpLoad();const J=MG.jp,L=MG.jpL;
  const pot=J&&J.pot!=null?'<div class="jp-pot"><small>MÉGA-JACKPOT</small><b>'+nf(J.pot)+' 🪙</b>'+(J.gagnant?'<span>Dernier gagnant : '+esc(J.gagnant)+'</span>':'<span>Pas encore gagné : à toi de jouer !</span>')+'</div>':'<div class="jp-pot"><small>MÉGA-JACKPOT</small><b>…</b></div>';
  const reels='<div class="jp-r">'+[0,1,2].map(i=>'<div class="jp-c" id="jpR'+i+'">'+(L?L.r[i]:'👑')+'</div>').join('')+'</div>';
  return {stage:'<div class="jp-w'+(gBusy?' run':'')+'">'+pot+reels+(L&&L.jp?'<div class="tb-msg ok">👑 JACKPOT ! 👑</div>':'')+'<p class="jp-i">👑👑👑 = le jackpot · 💎×40 · 7️⃣×20 · ⭐×10 · ⚽×5 · 🍀×3 · 2 pareils ×1,5</p></div>'+gFxHtml('jp'),ctl:gBetCtl('jp','👑 Lancer')}}
function jpOut(){let r=Math.random();for(const x of JP_W){if(r<x[1])return{m:x[0],r:[x[2],x[2],x[2]]};r-=x[1]}
  if(r<.2){const a=JP_SYM[1+bjRand(5)];let b;do{b=JP_SYM[bjRand(6)]}while(b===a);const arr=[a,a,b];for(let i=2;i>0;i--){const j=bjRand(i+1);[arr[i],arr[j]]=[arr[j],arr[i]]}return{m:1.5,r:arr}}
  const s=JP_SYM.slice();for(let i=s.length-1;i>0;i--){const j=bjRand(i+1);[s[i],s[j]]=[s[j],s[i]]}return{m:0,r:s.slice(0,3)}}
async function jpPlay(){const bet=mgPre();if(!bet)return;const o=jpOut();gStart('jp',bet,Math.floor(bet*o.m),null);gBusy=true;MG.jpL=null;bjSnd('chip');gRefresh();
  const spin=setInterval(()=>{[0,1,2].forEach(i=>{const e=$('#jpR'+i);if(e&&!e.dataset.stop)e.textContent=JP_SYM[bjRand(6)]})},70);
  let jp=0;try{const d=await Promise.race([rpc('jp_jouer',{p_token:session.token,p_mise:bet}),new Promise(r=>setTimeout(()=>r(null),3500))]);if(d){MG.jp=d;if(d.gain>0){jp=d.gain;o.r=['👑','👑','👑'];if(state.gpend)state.gpend.win+=jp}}}catch(e){}
  [0,1,2].forEach(i=>setTimeout(()=>{const e=$('#jpR'+i);if(e){e.dataset.stop=1;e.textContent=o.r[i];e.classList.add('stop')}bjSnd('card')},400+i*350));
  setTimeout(()=>{clearInterval(spin);MG.jpL={r:o.r,jp};gBusy=false;gFinish();gRefresh();if(jp)popup('<div class="pop-ic big">👑</div><h3>MÉGA-JACKPOT !</h3><p>Tu remportes <b>'+nf(jp)+' pièces</b> !</p><div class="pop-btns"><button class="pbtn" data-popclose="1">Super !</button></div>')},1600)}

const MG_PLAY={de:dePlay,hl:hlPlay,rf:rfPlay,pf:pfPlay,ch:chPlay,tw:twPlay,kn:knPlay,jg:jgPlay,bn:bnPlay,bc:bcPlay,jp:jpPlay,lf:lfPlay};

function bjResume(){const c=state.bj&&state.bj.cur;if(!c)return;c.d.concat(c.p).forEach(x=>bjSeen.add(x.id));if(c.st==='dealer'&&!bjBusy)bjDealer()}

function dashHtml(){
  const n=session&&state.streak?state.streak.n:0;
  return '<div class="dash">'+
   '<div class="tile t-coin"><div class="ti">🪙</div><b>'+nf(state.coins)+' pièces</b><span>'+(state.coins>=DAILY_CAP?'Pièces du jour en pause (plafond '+nf(DAILY_CAP)+')':nf(Math.min(DAILY,DAILY_CAP-state.coins))+' de plus dans '+untilMidnight())+'</span></div>'+
   '<button class="tile t-bell" data-notifs="1"><div class="ti">🔔</div><b>Notifications</b><span>'+(notifOn()?'Activées ✓':'Résultats, défis, série…')+'</span></button>'+
   '<button class="tile t-fire" data-streak="1"><div class="ti">🔥</div><b>Série : '+n+' jour'+(n>1?'s':'')+'</b><span>'+(session?'Demain : +'+nf(streakBonus(n+1))+' pièces':'Bonus chaque jour')+'</span></button>'+
   '<button class="tile t-gift" data-invite="1"><div class="ti">🎁</div><b>Invite 3 amis</b><span>'+(session&&(ui.filleuls||0)>=INV_GOAL?'Cadre exclusif débloqué ✓':'Cadre exclusif · '+Math.min(ui.filleuls||0,INV_GOAL)+'/'+INV_GOAL)+'</span></button>'+
   '<button class="tile t-league" data-tab="chat" data-social="ligues"><div class="ti">👥</div><b>Ligues entre potes</b><span>Ton classement privé</span></button>'+
   '<button class="tile t-trophy" data-tab="chat" data-social="board"><div class="ti">🏆</div><b>Top de la semaine</b><span>Remis à zéro le lundi</span></button>'+
  '</div>';
}
function defiToday(){return (state.defis||[]).find(d=>d.day===today())}
function defiMatch(){
  const d=defiToday();if(d){const m=findMatch(d.matchId);if(m)return m}
  const list=(FIX[today()]||[]).filter(m=>status(m)==='avenir');
  if(!list.length)return null;
  return list.slice().sort((a,b)=>compRank(a)-compRank(b)||a.ko-b.ko)[0];
}
function defiCard(){
  const m=defiMatch();if(!m)return'';
  const d=defiToday(),k=marketsOf(m)[0],st=status(m),opts=k.opts(m);
  let foot='';
  if(d){const lbl=(getOpt(m,d.mk,d.opt)||{}).label||'';
    foot=d.status==='won'?'<div class="dres ok">✅ Bien joué ! +'+DEFI_GAIN+' 💎 gagnés</div>':d.status==='lost'?'<div class="dres">❌ Raté cette fois. Nouveau défi demain !</div>':d.status==='void'?'<div class="dres">Match annulé.</div>':'<div class="dres">Votre choix : <b>'+esc(d.opt==='N'?'Match nul':lbl)+'</b> · réponse après le match</div>'}
  const btns=opts.map(o=>'<button class="dbtn'+(d&&d.opt===o.id?' on':'')+'" data-defi="'+m.id+'|'+k.key+'|'+o.id+'" '+(d||st!=='avenir'?'disabled':'')+'>'+esc(o.id==='N'?'Nul':o.label)+'</button>').join('');
  return '<div class="defi"><div class="defi-h"><span class="defi-tag">🎯 Défi du jour</span><span>Gratuit · <b>+'+DEFI_GAIN+' 💎</b> si vous avez bon</span></div>'+
    '<div class="defi-q">Qui gagne <b>'+esc(m.home)+' – '+esc(m.away)+'</b> ?</div><div class="defi-s">'+SPORTS[m.sp].ic+' '+esc(m.comp)+' · '+whenHtml(m).replace(/<[^>]+>/g,'')+'</div>'+
    '<div class="defi-o'+(opts.length===3?'':' two')+'">'+btns+'</div>'+foot+'</div>';
}
function pageHero(cls,ic,title,sub){return '<div class="phero '+cls+'" data-ic="'+ic+'"><b>'+title+'</b><span>'+sub+'</span></div>'}
function liveMatches(){
  const t=today();let all=[];
  for(const d of [addDays(t,-1),t,addDays(t,1)])all=all.concat(FIX[d]||[]);
  return all;
}
/* ---------- Direct : chargement des scores ESPN ---------- */
let liveBusy=false,liveLast=0,liveErr=false;
// matchs à suivre en direct : paris en direct, coupon, et matchs du programme commencés sur lesquels le joueur a un pari en cours
const liveNeed=()=>{const n=new Set(),now=Date.now();for(const b of state.bets)if(b.status==='pending')for(const x of b.sels){const id=String(x.matchId);
    if(id.startsWith('L:')){n.add(id);continue}
    const m=findMatch(id);if(m&&m.e&&!m.s&&!m.x&&now>=m.ko&&now<m.ko+6*3600e3)n.add('L:'+m.e)}
  for(const x of ui.slip)if(String(x.matchId).startsWith('L:'))n.add(x.matchId);return n};
async function liveLoad(){
  if(liveBusy)return;liveBusy=true;
  try{const r=await rpc('live_liste',{});if(r&&r.now)LIVE_OFF=r.now-Date.now();
    const seen=new Set();for(const row of (r&&r.ev)||[]){const m=liveBuild(row);LV[m.id]=m;seen.add(m.id)}
    const need=liveNeed();for(const id in LV)if(!seen.has(id)&&!need.has(id))delete LV[id];
    const miss=[...need].filter(id=>!seen.has(id)).map(id=>id.slice(2));
    if(miss.length){const rr=await rpc('live_res',{p_ids:miss.slice(0,100)});for(const row of rr||[]){const m=liveBuild(row);LV[m.id]=m}}
    liveErr=false}
  catch(e){liveErr=isMissingFn(e)?'off':true}
  liveLast=Date.now();liveBusy=false;
  if(settle())save();
  const focused=document.activeElement&&document.activeElement.matches('input,textarea');
  renderHeader();cashTick();if(!focused){if(ui.tab==='live'||ui.tab==='paris')renderView();else if(ui.tab==='matchs')myLiveRefresh();if(ui.slip.some(x=>String(x.matchId).startsWith('L:')))renderSlip()}
}
setInterval(()=>{if(document.visibilityState!=='visible')return;const t=ui.tab==='live'||(ui.tab==='paris'&&liveNeed().size>0)||ui.slip.some(x=>String(x.matchId).startsWith('L:'))?4000:liveNeed().size>0?5000:60000;if(Date.now()-liveLast>=t)liveLoad()},2000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&(ui.tab==='live'||liveNeed().size))liveLoad()});
setInterval(()=>{const e=document.getElementById('lvUpd');if(e&&liveLast)e.textContent='Mis à jour il y a '+Math.max(0,Math.round((Date.now()-liveLast)/1000))+' s'},1000);
const LCLK=[[/Halftime|HT$/i,'Mi-temps'],[/End of (\d)\w* Quarter/i,'Fin QT $1'],[/End of (\d)\w* Period/i,'Fin P$1'],[/End of (\d)\w* Half/i,'Fin MT $1'],[/(\d)\w* Quarter/i,'QT $1'],[/(\d)\w* Period/i,'P$1'],[/(\d)\w* Half/i,'MT $1'],[/(\d)\w* Set/i,'Set $1'],[/OT/,'Prol.'],[/Top (\d+)\w*/i,'Haut $1e'],[/Bot (\d+)\w*/i,'Bas $1e'],[/Mid (\d+)\w*/i,'Mi-$1e'],[/End (\d+)\w*/i,'Fin $1e'],[/Final/i,'Terminé'],[/Delayed/i,'Retardé']];
function liveClock(r){if(r.sp==='foot'){if(/HT|Half/i.test(r.det||''))return 'Mi-temps';return r.clk&&r.clk!=="0'"?r.clk:(r.det||'')}let t=String(r.det||'');for(const[a,b]of LCLK)t=t.replace(a,b);return t}
function liveScore(m,i){const r=m.lv,c=r.s||[0,0],cur=(r.sp==='tennis'||r.sp==='volley')&&r.st==='in'&&r.ls&&r.ls.length?r.ls[r.ls.length-1]:null;
  const pts=cur&&r.sp==='tennis'&&cur[5]!=null&&cur[6]!=null?String(cur[5+i]):null; // points du jeu en cours (Sofascore)
  const tb=pts==null&&cur&&r.sp==='tennis'&&cur[2+i]!=null&&cur[0]>=6&&cur[1]>=6?cur[2+i]:null; // points du tie-break
  return '<b class="sc'+(c[i]>c[1-i]?' win':'')+'">'+c[i]+(cur?'<small class="lv-g">'+cur[i]+'</small>':'')+(pts!=null?'<small class="lv-tb" title="Points du jeu en cours">'+esc(pts)+'</small>':tb!=null?'<small class="lv-tb" title="Points du tie-break">'+tb+'</small>':'')+'</b>'}
function liveSrv(m,i){const r=m.lv;if(r.sp!=='tennis'||r.st!=='in'||!r.ls||!r.ls.length)return '';const e=r.ls[r.ls.length-1];return e&&e[4]===i+1?'<span class="lv-srv" title="Au service">🎾</span>':''}
const LPREV={};
function liveBtn(m,mk,o,short){const v=oddsOf(m,mk,o.id),on=inSlip(m.id,mk,o.id),k=m.id+'|'+mk+'|'+o.id;
  if(v==null)return short?'<button class="odd lock" disabled><span>'+esc(short)+'</span><b>🔒</b></button>':'';
  const pv=LPREV[k];let cl='';if(pv&&pv.v!==v){pv.d=v>pv.v?'up':'dn';pv.t=Date.now();pv.v=v}else if(!pv)LPREV[k]={v,d:'',t:0};
  const P=LPREV[k];if(P.d&&Date.now()-P.t<6000)cl=' mv-'+P.d;
  return '<button class="odd'+(on?' on':'')+cl+'" data-sel="'+k+'"><span>'+esc(short||o.label)+'</span><b>'+(cl?(P.d==='up'?'<em>▲</em>':'<em>▼</em>'):'')+fo(v)+'</b></button>'}
function liveCard(m){
  const r=m.lv,open=liveOpen(m),susp=liveSusp(m),mks=m._mk,first=mks[0];
  const st=r.st==='in'?'<span class="st live">● '+esc(liveClock(r)||'En direct')+'</span>':r.st==='pre'?'<span class="st">Dans '+Math.max(1,Math.round((m.ko-lnow())/60000))+' min</span>':'<span class="st done">'+(r.fin?'Annulé':'Terminé')+'</span>';
  const pend=state.bets.filter(b=>b.status==='pending'&&b.sels.some(x=>x.matchId===m.id)).length;
  let h='<article class="mc lvm'+(ui.open===m.id?' open':'')+'" style="--sc:'+SPORTS[m.sp].col+'"><div class="mc-h"><span class="mc-w">'+st+'</span><span class="mc-c">'+SPORTS[m.sp].ic+' '+esc(m.comp)+'</span>'+(pend?'<span class="mc-b">Pari en cours</span>':'')+(r.st!=='post'?mcBtn(m,true):'')+'</div>'+
    '<button class="mc-t" data-open="'+m.id+'"><span>'+avatar(m.home)+liveSrv(m,0)+'<i>'+esc(m.home)+'</i>'+(r.st==='pre'?'':liveScore(m,0))+'</span><span>'+avatar(m.away)+liveSrv(m,1)+'<i>'+esc(m.away)+'</i>'+(r.st==='pre'?'':liveScore(m,1))+'</span></button>';
  if(r.st==='post')return h+'<div class="mc-act">'+'<button class="mc-fi" data-fiche="'+m.id+'">Fiche du match ›</button>'+'</div></article>';
  if(!first)return h+'<div class="mc-act">'+'<button class="mc-fi" data-fiche="'+m.id+'">Fiche du match ›</button>'+'</div><p class="lv-note">Score en direct uniquement (pas de paris sur ce sport)</p></article>';
  const three=first.key==='1x2',ops=first.opts(m);
  h+='<div class="mc-o'+(three?'':' two')+'">'+ops.map(o=>liveBtn(m,first.key,o,three?o.id:(o.id==='1'?'1':'2'))).join('')+'</div>';
  if(susp)h+='<div class="lv-susp">⏸ Paris suspendus quelques secondes (action en cours)</div>';
  const nb=m._nb!=null&&!m.L?m._nb:(m._nb=mks.slice(1).reduce((n,k)=>n+k.opts(m).filter(o=>oddsOf(m,k.key,o.id)!=null).length,0));
  h+='<div class="mc-act">'+'<button class="mc-fi" data-fiche="'+m.id+'">Fiche du match ›</button>'+(open&&nb?'<button class="mc-m" data-open="'+m.id+'">'+(ui.open===m.id?'Masquer les paris ▲':'+'+nb+' paris en direct ▼')+'</button>':'')+'</div>';
  if(open&&ui.open===m.id)h+='<div class="markets">'+mks.slice(1).map(k=>{const btns=k.opts(m).map(o=>liveBtn(m,k.key,o)).join('');return btns?'<div class="mk"><h4>'+esc(mkTitle(k,m))+'</h4><div class="opts'+(k.key==='cs'?' cs':'')+'">'+btns+'</div></div>':''}).join('')+'</div>';
  return h+'</article>';
}
function renderLive(){setTimeout(mcCounts,0);
  const all=Object.values(LV),inn=all.filter(m=>m.lv.st==='in'),soon=all.filter(m=>m.lv.st==='pre'&&m.ko>lnow()-5*60e3).sort((a,b)=>a.ko-b.ko),fin=all.filter(m=>m.lv.st==='post').sort((a,b)=>b.lv.maj-a.lv.maj);
  const ORD=['foot','tennis','basket','hockey','usf','base','volley','afl','lax','rugby','hand','fhk','wpolo','mma'],rk=k=>{const i=ORD.indexOf(k);return i<0?99:i};
  const sps=[...new Set(inn.map(m=>m.sp))].sort((a,b)=>rk(a)-rk(b));if(ui.lsp&&ui.lsp!=='all'&&!sps.includes(ui.lsp))ui.lsp='all';
  const sel=ui.lsp||'all',list=inn.filter(m=>sel==='all'||m.sp===sel).sort((a,b)=>rk(a.sp)-rk(b.sp)||String(a.comp).localeCompare(b.comp)||a.ko-b.ko);
  const chips='<div class="sports lv-sp"><button class="'+(sel==='all'?'on':'')+'" style="--sc:#e0182d" data-lsp="all">Tous <small>'+inn.length+'</small></button>'+sps.map(k=>'<button class="'+(sel===k?'on':'')+'" style="--sc:'+SPORTS[k].col+'" data-lsp="'+k+'">'+SPORTS[k].ic+' '+SPORTS[k].name+' <small>'+inn.filter(m=>m.sp===k).length+'</small></button>').join('')+'</div>';
  let lastLg='',body='';for(const m of list){const lg=SPORTS[m.sp].ic+' '+m.comp;if(lg!==lastLg){body+='<h4 class="lv-lg">'+esc(lg)+'</h4>';lastLg=lg}body+=liveCard(m)}
  const other=liveMatches().filter(m=>status(m)==='live'&&Date.now()<m.ko+(m.sp==='foot'?150:m.sp==='basket'?170:200)*60e3);
  const done=liveMatches().filter(m=>status(m)==='fini'&&Date.now()-m.ko<20*3600e3).sort((a,b)=>b.ko-a.ko).slice(0,15);
  const mini=m=>'<div class="lv-mini"><span>'+SPORTS[m.sp].ic+' '+esc(m.home)+' – '+esc(m.away)+'</span><small>'+(m.s?esc(scoreTxt(m)):'en cours')+'</small></div>';
  const warn=liveErr==='off'?'<div class="empty">Le direct sera disponible très bientôt.</div>':liveErr&&!all.length?'<div class="empty">Impossible de charger le direct pour le moment.</div>':'';
  return pageHero('ph-live','📡','Live','Paris en direct sur tous les sports : les cotes bougent avec le score. Scores en direct fournis par ESPN, mis à jour toutes les 20 secondes.')+warn+
    '<h3 class="day">🔴 En direct'+(inn.length?' <small class="cnt">'+inn.length+'</small>':'')+'</h3>'+(inn.length?'<div class="lv-upd"><i></i><span id="lvUpd">Mis à jour il y a '+Math.max(0,Math.round((Date.now()-liveLast)/1000))+' s</span> · actualisation automatique</div>':'')+(inn.length?chips+body:liveLast?'<div class="empty small">Aucun match en direct pour le moment.</div>':skel('cards',2))+
    (soon.length?'<h3 class="day">⏱️ Ça commence bientôt <small class="cnt">'+soon.length+'</small></h3>'+soon.slice(0,20).map(liveCard).join(''):'')+
    (other.length?'<h3 class="day">Autres matchs du jour en cours</h3><div class="lv-minis">'+other.map(mini).join('')+'</div>':'')+
    (fin.length?'<h3 class="day">✅ Terminés</h3>'+fin.slice(0,20).map(liveCard).join(''):'')+
    (done.length?'<h3 class="day">Résultats récents</h3><div class="lv-minis">'+done.map(mini).join('')+'</div>':'')+
    '<p class="lv-src">Scores en direct : ESPN · points du tennis : Sofascore. Les paris en direct sont suspendus quelques secondes après chaque but ou point important.</p>';
}
function renderLiveOld(){
  const all=liveMatches();
  const lim=m=>m.ko+(m.sp==='foot'?150:m.sp==='basket'?170:200)*60e3;
  const live=all.filter(m=>status(m)==='live'&&Date.now()<lim(m)).sort((a,b)=>a.ko-b.ko);
  const wait=all.filter(m=>status(m)==='live'&&Date.now()>=lim(m)).sort((a,b)=>b.ko-a.ko);
  const done=all.filter(m=>status(m)==='fini'&&Date.now()-m.ko<20*3600e3).sort((a,b)=>b.ko-a.ko);
  const soon=all.filter(m=>status(m)==='avenir'&&m.ko-Date.now()<2*3600e3).sort((a,b)=>a.ko-b.ko);
  const myBets=m=>state.bets.filter(b=>b.status==='pending'&&b.sels.some(s=>s.matchId===m.id));
  const ago=m=>{const mn=Math.max(0,Math.round((Date.now()-m.ko)/60000));return mn<60?mn+' min':Math.floor(mn/60)+' h '+String(mn%60).padStart(2,'0')};
  const q=m=>'https://www.google.com/search?q='+encodeURIComponent(m.home+' '+m.away+' score');
  const card=(m,kind)=>{
    const bets=myBets(m),late=kind==='live'&&Date.now()>m.ko+(m.sp==='foot'?150:m.sp==='basket'?170:200)*60e3;
    const st=kind==='live'?(late?'<span class="st done">Terminé · résultat bientôt</span>':'<span class="st live">● En direct</span><span class="lv-t">commencé il y a '+ago(m)+'</span>'):kind==='done'?'<span class="st done">Terminé</span>':'<span class="st">Dans '+Math.max(1,Math.round((m.ko-Date.now())/60000))+' min</span>';
    const res=kind==='done'?m.s:null,sc=i=>res&&m.sp!=='mma'?'<b class="sc'+(res[i]>res[1-i]?' win':'')+'">'+res[i]+'</b>':'';
    let h='<article class="mc lv" style="--sc:'+SPORTS[m.sp].col+'"><div class="mc-h">'+st+'<span class="mc-c">'+SPORTS[m.sp].ic+' '+esc(m.comp)+'</span></div>'+
      '<div class="mc-t"><span>'+avatar(m.home)+'<i>'+esc(m.home)+'</i>'+sc(0)+'</span><span>'+avatar(m.away)+'<i>'+esc(m.away)+'</i>'+sc(1)+'</span></div>';
    if(kind==='done'&&m.sp==='mma')h+='<p class="lv-r">'+esc(scoreTxt(m))+'</p>';
    if(bets.length)h+='<div class="lv-b">🎟️ <b>'+bets.length+' pari'+(bets.length>1?'s':'')+' en cours</b> · mise '+nf(bets.reduce((a,b)=>a+b.stake,0))+' 🪙 · gain possible '+nf(bets.reduce((a,b)=>a+b.stake*b.odds,0))+' 💎</div>';
    if(kind==='live')h+='<a class="lv-l" href="'+q(m)+'" target="_blank" rel="noopener">Voir le score en direct ↗</a>';
    if(kind==='soon')h+='<button class="lv-l" data-go="'+m.sp+'">Parier avant le coup d\'envoi →</button>';
    return h+'</article>';
  };
  const sec=(title,list,kind,empty)=>'<h3 class="day">'+title+(list.length?' <small class="cnt">'+list.length+'</small>':'')+'</h3>'+(list.length?list.map(m=>card(m,kind)).join(''):'<div class="empty small">'+empty+'</div>');
  return pageHero('ph-live','📡','Live','Les matchs en cours et vos paris en attente. Les paris sont fermés une fois le match commencé, et réglés dès que le résultat officiel est publié.')+
    sec('En direct',live,'live','Aucun match en cours pour le moment.')+
    sec('Bientôt',soon,'soon','Aucun match dans les 2 prochaines heures.')+
    (wait.length?sec('En attente du résultat',wait,'live',''):'')+
    sec('Résultats récents',done,'done','Pas encore de résultats.');
}
function renderBets(){
  const s=state.stats,tot=s.won+s.lost;
  const list=state.bets.filter(b=>ui.betFilter==='pending'?b.status==='pending':b.status!=='pending').slice().reverse();
  const card=b=>{
    const tag=b.status==='pending'?'<span class="tag pending">En cours</span>':b.status==='cash'?'<span class="tag won">💸 Encaissé +'+nf(b.payout)+' '+bcur(b)+'</span>':b.status==='won'?'<span class="tag won">Gagné +'+nf(b.payout)+' '+bcur(b)+'</span>':b.status==='void'?'<span class="tag pending">Annulé · mise rendue</span>':'<span class="tag lost">Perdu'+(b.refund?' · remboursé '+nf(b.refund)+' '+bcur(b):'')+'</span>';
    const lines=b.sels.map(x=>{const m=findMatch(x.matchId);let mark='',score='';
      if(m&&status(m)==='fini'){const o=getOpt(m,x.mk,x.opt),ok=o&&o.fn(m.s[0],m.s[1],m.s[2]);mark='<span class="mark '+(ok?'ok':'ko')+'">'+(ok?'✓':'✗')+'</span>';score=' · '+scoreTxt(m)}
      else if(m&&status(m)==='annule')score=' · '+m.x;
      else if(m&&status(m)==='live'){const l=selLive(x);score=l.sc?' · <span class="ml-lv">● '+esc(l.clk||'En direct')+' · '+l.sc[0]+'-'+l.sc[1]+'</span>':' · en cours';
        if(l.ok!=null)mark='<span class="ml-v '+(l.ok?'ml-ok':'ml-ko')+'">'+(l.ok?'Gagnant pour l\'instant':'Perdant pour l\'instant')+'</span>'}
      else score=' · '+hhmm(x.ko||(m&&m.ko));
      return '<div class="bl"><div><div><b>'+esc(x.pick)+'</b> <span style="color:var(--acc);font-weight:700">'+fo(x.odds)+'</span></div><div class="s">'+esc(x.market)+'</div><div class="s">'+esc(x.match)+score+'</div></div>'+mark+'</div>'}).join('');
    const cv=b.status==='pending'?cashValue(b):null;
    return '<div class="bet '+(b.status==='cash'?'won':b.status)+'"><div class="bh"><b>'+b.type+(b.boost?' 🚀':'')+(b.shield?' 🛡️':'')+'</b>'+tag+'</div>'+lines+
      '<div class="bf"><span>Mise <b>'+nf(b.stake)+' 🪙</b></span><span>Cote <b>'+fo(b.odds)+'</b></span><span>Gain possible <b>'+nf(b.stake*b.odds)+' '+bcur(b)+'</b></span></div>'+
      (b.status==='pending'&&!b.sels.some(x=>x.bo)?cashBtn(b,cv):'')+
      (b.status==='won'?'<button class="sharebtn win" data-sharebet="'+b.id+'">📸 Partager mon ticket gagnant</button>':b.status!=='void'?'<button class="sharebtn" data-sharebet="'+b.id+'">📤 Partager ce pari</button>':'')+'</div>'};
  return pageHero('ph-bets','🧾','Mes paris','Réglés automatiquement dès que le résultat réel du match est publié. Partagez vos plus beaux coupons !')+
   '<div class="stats"><div class="stat"><small>Paris gagnés</small><b>'+s.won+' / '+tot+'</b></div><div class="stat"><small>Réussite</small><b>'+(tot?Math.round(s.won/tot*100):0)+' %</b></div><div class="stat"><small>Diamants gagnés</small><b style="color:var(--dia)">'+nf(s.earned)+'</b></div><div class="stat"><small>Plus grosse cote gagnée</small><b>'+(s.best?fo(s.best):'–')+'</b></div></div>'+
   '<div class="toolbar"><div class="seg"><button data-bf="pending" class="'+(ui.betFilter==='pending'?'on':'')+'">En cours</button><button data-bf="done" class="'+(ui.betFilter==='done'?'on':'')+'">Terminés</button><button data-bf="stats" class="'+(ui.betFilter==='stats'?'on':'')+'">📈 Mes stats</button></div></div>'+
   (ui.betFilter==='stats'?betStatsHtml():list.length?list.map(card).join(''):'<div class="empty">'+(ui.betFilter==='pending'?'Aucun pari en cours. Choisissez une cote dans l\'onglet Matchs !':'Aucun pari terminé pour l\'instant.')+'</div>');
}
/* ---------- Mes statistiques (onglet Mes paris) ---------- */
// Tout est calculé à partir des paris réglés du joueur (state.bets) : rien d'estimé, rien d'inventé.
const BS_MIN=5; // nombre minimum de paris réglés pour tirer une conclusion sur une catégorie
function bsCat(mk){mk=String(mk||'');if(mk==='1x2'||mk==='win')return'Résultat / vainqueur';if(mk==='dc')return'Double chance';if(/^(ou|tp|tot|ns)/.test(mk))return'Plus / moins';
  if(mk==='btts')return'Les deux équipes marquent';if(/^(hcp|marg)/.test(mk))return'Handicap / écart';if(mk==='cs')return'Score exact';if(mk==='but')return'Buteur';if(mk==='mm')return'Combiné même match';return'Autres paris'}
function bsSport(b){const S=[...new Set(b.sels.map(x=>x.sp||'foot'))];if(S.length>1)return'🧩 Plusieurs sports';const k=S[0],sp=SPORTS[k];return sp?sp.ic+' '+sp.name:k}
function bsOddsBand(o){return o<1.5?'Moins de 1,50':o<2?'1,50 à 2,00':o<3?'2,00 à 3,00':o<5?'3,00 à 5,00':'5,00 et plus'}
const BS_BANDS=['Moins de 1,50','1,50 à 2,00','2,00 à 3,00','3,00 à 5,00','5,00 et plus'];
function betStatsHtml(){
  const per=ui.bsPer==='30'?'30':'all',t0=per==='30'?Date.now()-30*864e5:0;
  const B=(state.bets||[]).filter(b=>b&&Array.isArray(b.sels)&&b.sels.length&&(b.placedAt||0)>=t0&&['won','lost','cash'].includes(b.status));
  const seg='<div class="toolbar"><div class="seg"><button data-bsper="all" class="'+(per==='all'?'on':'')+'">Depuis le début</button><button data-bsper="30" class="'+(per==='30'?'on':'')+'">30 derniers jours</button></div></div>';
  if(!B.length)return seg+'<div class="empty">Aucun pari terminé '+(per==='30'?'sur les 30 derniers jours':'pour l\'instant')+'. Tes statistiques apparaîtront dès ton premier pari réglé.</div>';
  const WL=B.filter(b=>b.status!=='cash'),won=WL.filter(b=>b.status==='won').length,rate=WL.length?won/WL.length:0;
  const exp=WL.reduce((s,b)=>s+(b.odds>1?1/b.odds:0),0);
  const cur={c:{st:0,pay:0},d:{st:0,pay:0}};for(const b of B){const k=b.pay==='c'?'c':'d';cur[k].st+=b.stake||0;cur[k].pay+=(b.status==='lost'?0:(b.payout||0))}
  const net=k=>cur[k].pay-cur[k].st,sg=v=>(v>0?'+':'')+nf(v);
  const T=(ic,v,lb)=>'<div class="st-t"><i>'+ic+'</i><b>'+v+'</b><span>'+lb+'</span></div>';
  // série, forme, plus gros gain
  const ord=B.slice().sort((x,y)=>(x.settledAt||x.placedAt||0)-(y.settledAt||y.placedAt||0));let run=0,best=0;for(const b of ord){if(b.status==='won'){run++;best=Math.max(best,run)}else if(b.status==='lost')run=0}
  const top=B.filter(b=>b.status!=='lost').map(b=>({b,g:(b.payout||0)-(b.stake||0)})).sort((x,y)=>y.g-x.g)[0];
  const form=ord.filter(b=>b.status!=='cash').slice(-10).map(b=>'<i class="fm fm-'+(b.status==='won'?'V':'D')+'">'+(b.status==='won'?'V':'D')+'</i>').join('');
  let h=seg+'<div class="st-g">'+T('🎯',Math.round(rate*100)+' %','de réussite ('+won+' gagnés sur '+WL.length+')')+T('📊',nf(exp)+' → '+won,'gagnés prévus par les cotes → gagnés pour de vrai')+
    (cur.d.st?T('💎',sg(net('d')),'bilan en diamants ('+(cur.d.st?Math.round(net('d')/cur.d.st*100):0)+' % de la mise)'):'')+(cur.c.st?T('🪙',sg(net('c')),'bilan en pièces ('+(cur.c.st?Math.round(net('c')/cur.c.st*100):0)+' % de la mise)'):'')+
    T('🔥',best,'meilleure série de paris gagnés')+(top&&top.g>0?T('🏆','+'+nf(top.g),'plus gros gain ('+bcur(top.b)+', cote '+fo(top.b.odds)+')'):'')+'</div>';
  if(form)h+='<div class="bs-form"><span>10 derniers paris</span><b>'+form+'</b></div>';
  h+='<p class="st-n">'+(won>exp+0.5?'Tu gagnes plus souvent que ce que prévoyaient les cotes : bon flair !':won<exp-0.5?'Tu gagnes un peu moins souvent que ce que prévoyaient les cotes. Regarde ci-dessous où tu réussis le mieux.':'Tu gagnes à peu près aussi souvent que ce que prévoyaient les cotes.')+'</p>';
  // tableaux par catégorie
  const groups=(key,order)=>{const M=new Map();for(const b of WL){const k=key(b);if(!M.has(k))M.set(k,{n:0,w:0,e:0});const g=M.get(k);g.n++;if(b.status==='won')g.w++;g.e+=b.odds>1?1/b.odds:0}
    const L=[...M.entries()].map(([k,g])=>({k,...g}));return order?L.sort((x,y)=>order.indexOf(x.k)-order.indexOf(y.k)):L.sort((x,y)=>y.n-x.n)};
  const tbl=(title,L)=>'<h4 class="st-h">'+title+'</h4><div class="st-tw"><table class="st-tb bs-tb"><tr><th></th><th>Paris</th><th>Réussite</th><th>Prévu</th></tr>'+
    L.map(g=>'<tr'+(g.n<BS_MIN?' class="few"':'')+'><td>'+esc(g.k)+'</td><td>'+g.n+'</td><td><span class="bs-bar"><i style="width:'+Math.round(g.w/g.n*100)+'%"></i></span>'+Math.round(g.w/g.n*100)+' %</td><td>'+Math.round(g.e/g.n*100)+' %</td></tr>').join('')+'</table></div>';
  const bySp=groups(bsSport),byMk=groups(b=>b.sels.length>1?'🧩 Combinés (plusieurs matchs)':bsCat(b.sels[0].mk)),byOd=groups(b=>bsOddsBand(b.odds||1),BS_BANDS);
  // point fort / à travailler : seulement avec assez de paris
  const all=[...bySp,...byMk].filter(g=>g.n>=BS_MIN).map(g=>({...g,d:g.w/g.n-g.e/g.n})).sort((x,y)=>y.d-x.d);
  if(all.length>=2){const hi=all[0],lo=all[all.length-1];
    h+='<div class="bs-ins"><div class="ok"><i>💪</i><span>Ton point fort : <b>'+esc(hi.k)+'</b> · '+Math.round(hi.w/hi.n*100)+' % de réussite sur '+hi.n+' paris (les cotes prévoyaient '+Math.round(hi.e/hi.n*100)+' %)</span></div>'+
      (lo.d<0?'<div class="ko"><i>🧐</i><span>À travailler : <b>'+esc(lo.k)+'</b> · '+Math.round(lo.w/lo.n*100)+' % de réussite sur '+lo.n+' paris (les cotes prévoyaient '+Math.round(lo.e/lo.n*100)+' %)</span></div>':'')+'</div>'}
  else h+='<p class="st-n">Encore quelques paris et on pourra te dire où tu es le meilleur (il faut au moins '+BS_MIN+' paris réglés dans une catégorie).</p>';
  h+=tbl('Par sport',bySp)+tbl('Par type de pari',byMk)+tbl('Par cote',byOd);
  h+='<p class="st-n">« Prévu » : la réussite que les cotes annonçaient pour ces paris. Les lignes en gris ont moins de '+BS_MIN+' paris : trop peu pour conclure. Les paris encaissés comptent dans le bilan, pas dans la réussite ; les paris annulés ne comptent pas.</p>';
  return h}
const EQUIP={title:'title',theme:'theme',name:'nameFx',frame:'frame',fx:'winFx'};
const eqVal=i=>i.kind==='title'?i.label:i.cls;
function renderShop(){
  const LIM=limNow(),VIS=SHOP.filter(i=>(!i.hidden&&(!i.limited||LIM.includes(i.id)))||state.owned.includes(i.id)).sort((a,b)=>(b.limited?1:0)-(a.limited?1:0)||(b.sec==='Avantages'?1:0)-(a.sec==='Avantages'?1:0)||(b.prem?1:0)-(a.prem?1:0));
  const secs=[...new Set(VIS.map(i=>i.sec))];
  const SECCOL={'Avantages':'linear-gradient(135deg,#00b86b,#00a3ff)','Bonus':'linear-gradient(135deg,#ffb800,#ff7a1a)','Pseudo en couleur':'linear-gradient(135deg,#ff3d9a,#8a3dff)',"Cadres d'avatar":'linear-gradient(135deg,#1f7bff,#00c2a8)','Titres':'linear-gradient(135deg,#8a3dff,#3b1fa8)','Thèmes':'linear-gradient(135deg,#ff1f3d,#ff7a1a)','Exclusif':'linear-gradient(135deg,#111,#c8102e 55%,#ffcf33)','Avatars animés':'linear-gradient(135deg,#00c2ff,#7a2cf5,#ff2d9a)','Effets de victoire':'linear-gradient(135deg,#ffb800,#ff2d55)','💠 Collection Ultra Premium':'linear-gradient(135deg,#0b0b14,#3a1d6e 40%,#00c2ff 75%,#ffd23f)','🪙 Collection Pièces':'linear-gradient(135deg,#1a1200,#b8860b 50%,#ffe066)','⏳ Édition limitée':'linear-gradient(135deg,#111827,#7a2cf5 60%,#ffd23f)'};
  const me=session?session.pseudo:'Vous';
  const icon=i=>i.kind==='fx'?'<div class="ic">'+i.ic+'</div>':i.kind==='name'?'<div class="ic prev"><span class="pn '+i.cls+'">'+esc(me)+'</span></div>':i.kind==='frame'?'<div class="ic prev">'+pav(me,{f:i.cls})+'</div>':'<div class="ic">'+i.ic+'</div>';
  const item=i=>{
    let btn,own='',st='';
    if(EQUIP[i.kind]){
      const owned=state.owned.includes(i.id),active=state[EQUIP[i.kind]]===eqVal(i);
      if(owned){st=active?' is-on':' is-own';own='<span class="own">'+(active?'✓ Utilisé':'✓ Acheté')+'</span>';btn='<button class="'+(active?'eq-off':'eq-on')+'" data-equip="'+i.id+'">'+(active?'Retirer':(i.kind==='title'?'Afficher':'Activer'))+'</button>'}
      else btn='<button class="buy" data-buy="'+i.id+'" '+((i.cur==='c'?state.coins:state.diamonds)<i.cost?'disabled':'')+'>'+(i.cur==='c'?'Acheter':'Échanger')+'</button>';
    }else{
      if(i.kind==='inv')own='<span class="own">'+(state.inv[i.id]?'En stock : '+state.inv[i.id]:'')+'</span>';
      if(i.kind==='vip'&&vipOn())own='<span class="own">✓ Actif jusqu\'au '+frDay(state.vip.until)+'</span>';
      btn='<button class="buy" data-buy="'+i.id+'" '+(state.diamonds<i.cost?'disabled':'')+'>'+(i.kind==='mystery'?'Ouvrir':i.kind==='vip'&&vipOn()?'Prolonger':'Échanger')+'</button>';
    }
    if(i.limited&&!LIM.includes(i.id)&&!state.owned.includes(i.id))btn='<button disabled>Plus en vente</button>';
    return '<div class="item'+st+(i.limited?' limited':'')+(i.prem?' prem':'')+'" style="--ig:'+(SECCOL[i.sec]||'var(--grad-main)')+'">'+(st?'<span class="own-b">'+(st===' is-on'?'✓ UTILISÉ':'✓ ACHETÉ')+'</span>':i.limited?'<span class="lim-b">LIMITÉ</span>':i.prem?'<span class="lim-b prem-b">'+(i.cur==='c'?'PIÈCES':'PREMIUM')+'</span>':'')+icon(i)+'<h3>'+i.name+'</h3><p>'+i.desc+'</p><div class="cost">'+nf(i.cost)+' '+(i.cur==='c'?'🪙':'💎')+'</div>'+own+(i.kind==='fx'?'<button class="fxprev" data-fxprev="'+i.cls+'">▶ Voir l\'effet</button>':'')+btn+'</div>'};
  const prof=session?'<div class="prof">'+pav(session.pseudo,myDeco())+'<div><div class="prof-n">'+pname(session.pseudo,myDeco())+'</div><small>Comme les autres joueurs vous voient dans le chat et les classements</small></div></div>':'';
  return pageHero('ph-shop','🎁','Boutique','Échangez vos diamants contre des bonus et des récompenses à montrer à tout le monde.')+
    '<div class="wallet"><span>Vos diamants</span><b>'+nf(state.diamonds)+' 💎</b></div><div class="wallet w2"><span>Vos pièces <small>(pour la Collection Pièces)</small></span><b>'+nf(state.coins)+' 🪙</b></div>'+prof+
    (STRIPE_DON?'<div class="don"><div class="don-ic">❤️</div><div class="don-t"><b>Soutenir PronoClub</b><span>Le site est gratuit et le restera. Si vous l\'aimez, vous pouvez aider à le faire grandir avec le montant de votre choix. Un don ne donne ni pièces ni diamants.</span></div><a class="pbtn" href="'+STRIPE_DON+'" target="_blank" rel="noopener">Je soutiens ❤️</a></div>':'')+
    secs.map(s=>'<div class="sec" style="--ig:'+(SECCOL[s]||'var(--grad-main)')+'">'+s+(s==='⏳ Édition limitée'?' <span class="lim-t">Plus que '+limLeft()+' · nouveaux objets chaque lundi</span>':'')+'</div><div class="shop">'+VIS.filter(i=>i.sec===s).map(item).join('')+'</div>').join('');
}
function renderRules(){
  return '<div class="rules"><a class="guide-cta" href="guides.html">📚 <b>Nouveau : les guides</b> · cotes, types de paris, paris en direct, conseils <em>›</em></a><h3>Comment ça marche ?</h3><ul>'+
  '<li>Chaque jour, vous recevez <b>'+nf(DAILY)+' pièces 🪙 en plus</b>. Les pièces se gardent d\'un jour à l\'autre : vous pouvez les économiser (si vous ratez 2 à 4 jours, ils sont rattrapés). Les pièces du jour s\'accumulent <b>jusqu\'à '+nf(DAILY_CAP)+' pièces</b> : au-dessus, vous n\'en recevez plus tant que vous ne redescendez pas sous ce plafond. Les pièces gagnées (jeux, bonus, cadeaux) ne sont pas plafonnées. ⚠️ <b>Après 5 jours ou plus sans venir, votre solde de pièces repart de zéro</b> (vous recevez seulement les pièces du jour).</li>'+
  '<li>Les matchs proposés sont les <b>vrais matchs</b> du jour et du lendemain. Choisissez un match, un marché (résultat, les deux équipes marquent, nombre de buts, score exact…) et une cote.</li>'+
  '<li>Si votre pari est gagnant, vous recevez <b>mise × cote</b> en <b>diamants 💎</b>. Exemple : 500 pièces à 1,50 = <b>750 💎</b>.</li>'+
  '<li><b>⚽ Mon Club</b> : crée ton club (onglet Jeux ou carte de l\'accueil), ouvre des packs de joueurs, entraîne-les et affronte les clubs des autres joueurs dans des matchs animés que tu peux jouer toi-même (téléphone sur le côté, joystick + Passe / Lob / Tir / Tacle, +25 % de pièces). Victoire 3 pts, nul 1 pt ; en cas d\'égalité à 90\' en match joué ou regardé : tirs au but (gagnés 2 pts, perdus 1 pt) : 30 pts pour monter de division, jusqu\'à la Ligue des Légendes. 5 matchs d\'énergie, +1 toutes les 20 min. Un pack gratuit chaque jour. Dans la <b>Boutique</b> du club : de l\'énergie et des joueurs à acheter avec tes pièces (plus le joueur est fort, plus il est cher).</li><li>🏆 <b>Coupe du week-end</b> (Mon Club) : chaque samedi et dimanche, 4 matchs à élimination directe sans énergie. Le vainqueur gagne 100 000 pièces, 10 000 💎 et un pack Légende.</li><li>💱 <b>Marché des transferts</b> : vends tes remplaçants aux autres joueurs (tu reçois 95 % du prix) ou achète les leurs.</li><li>🧟 <b>Le Survivant</b> (onglet Jeux) : inscription gratuite du lundi au mercredi, puis chaque jour tu choisis une équipe de foot qui doit gagner (une équipe ne sert qu\'une fois). Nul, défaite ou oubli : éliminé. Les survivants se partagent la cagnotte.</li><li>🧩 <b>Combiné du jour</b> : 3 favoris choisis chaque jour, à ajouter au coupon en un clic.</li><li>💬 <b>Chat du match</b> : discute d\'un match avec tous les joueurs. Les liens, les réseaux sociaux et les numéros sont bloqués ; ⚠️ pour signaler un message.</li>'+
  '<li><b>🎰 La Grille du jour</b> : chaque matin, 5 à 7 gros matchs à pronostiquer gratuitement (1, N ou 2). Grille parfaite : la cagnotte est partagée entre les gagnants. Personne ? Elle grimpe de 250 000 💎 le lendemain. Une seule erreur : 150 000 💎 à partager (20 000 💎 maximum chacun). Modifiable jusqu\'au premier coup d\'envoi. Un match annulé compte comme juste pour tout le monde.</li>'+
  '<li><b>Cash out</b> : dans « Mes paris », le bouton 💸 <b>Encaisser</b> te permet d\'arrêter un pari en cours et de récupérer tout de suite un montant qui dépend des cotes du moment (avant le match, ou en direct quand les paris sont ouverts).</li>'+
  '<li><b>Combiné même match</b> 🧩 : ajoute plusieurs paris d\'un même match au coupon et choisis « Combiné ». La cote tient compte du lien entre les paris (par exemple une victoire et beaucoup de buts). Pas disponible en direct.</li>'+
  '<li><b>Mes équipes</b> ❤️ : ouvre un match et touche « Suivre » pour retrouver les matchs de tes équipes en haut du programme et être prévenu 1 h avant.</li>'+
  '<li><b>Paris en direct</b> : dans l\'onglet Live, tu peux parier pendant les matchs (foot, tennis, basket, hockey, foot US, baseball, volley…). Les cotes changent avec le score et le temps de jeu, et les paris sont suspendus quelques secondes après chaque but. <b>Les scores en direct sont fournis par ESPN, et les points des jeux de tennis par Sofascore.</b></li>'+
  '<li>Dans le coupon, tu peux choisir d\'être payé en <b>pièces 🪙</b> au lieu des diamants : elles s\'ajoutent à tes pièces (mais ne comptent pas pour le classement).</li>'+
  '<li>Les diamants ne se parient pas : ils s\'échangent dans la <b>Boutique</b> contre des bonus (pièces en plus, boost de cote, assurance) ou des récompenses (titres, thèmes).</li>'+
  '<li><b>Simple</b> : un pari par sélection. <b>Combiné</b> : plusieurs matchs dans un seul pari, les cotes se multiplient, mais tout doit être gagnant.</li>'+
  '<li>On ne peut plus parier sur un match une fois qu\'il a commencé. Les paris sont réglés dès que le résultat réel est publié (plusieurs mises à jour par jour). Football : temps réglementaire (90 minutes, sans prolongation ni tirs au but). Hockey : temps réglementaire (60 minutes). Basket : prolongations incluses. Tennis et ping-pong : résultat final du match. Rugby et handball : temps réglementaire. MMA : résultat officiel du combat (un match nul ou « no contest » est remboursé, comme un match annulé).</li>'+
  '<li>Si un match est reporté ou annulé, la sélection est annulée et la mise vous est rendue.</li></ul>'+
  '<h3>Les bonus</h3><ul>'+
  '<li><b>Série de connexion 🔥</b> : chaque jour de suite où vous ouvrez l\'appli, des pièces en plus (+100 le 1er jour, +200 le 2e… jusqu\'à +700). Un jour raté et la série repart à zéro.</li>'+
  '<li><b>Défi du jour 🎯</b> : un pronostic gratuit par jour sur la grosse affiche. Bonne réponse = <b>+'+DEFI_GAIN+' 💎</b>.</li>'+
  '<li><b>Parrainage 🎁</b> : invitez vos amis avec votre lien. Votre ami reçoit <b>'+nf(PARRAIN_BONUS)+' pièces</b> à l\'inscription, et vous gagnez <b>'+nf(PARRAIN_C)+' pièces + '+nf(PARRAIN_D)+' 💎</b> dès qu\'il a placé ses 3 premiers paris (50 amis maximum).</li>'+
  '<li><b>Ligues 👥</b> : créez une ligue, partagez le code et affrontez vos amis dans votre propre classement. Le classement de la semaine repart à zéro chaque lundi.</li></ul>'+
  '<h3>Notifications 🔔</h3><ul><li>Touchez la tuile <b>🔔 Notifications</b> (ou votre avatar en haut) pour être prévenu même appli fermée : résultat de vos paris, défi du jour, série en danger, amis et ligues. Vous choisissez ce que vous recevez.</li><li>Sur iPhone, il faut d\'abord installer l\'appli sur l\'écran d\'accueil.</li></ul>'+
  '<h3>Installer l\'appli sur son téléphone</h3><ul>'+
  '<li><b>Android</b> : ouvrez le site dans Chrome, menu ⋮ puis « Installer l\'application » (ou « Ajouter à l\'écran d\'accueil »).</li>'+
  '<li><b>iPhone / iPad</b> : ouvrez le site dans Safari, bouton Partager (carré avec une flèche) puis « Sur l\'écran d\'accueil ».</li></ul>'+
  '<h3>Les cotes</h3><p style="margin:0">Les cotes du vainqueur (1N2) sont relevées ou estimées d\'après le marché au moment de la mise à jour : elles sont proches de celles de Betclic ou Winamax, sans être exactement les leurs. Les cotes des autres marchés sont calculées à partir de ces cotes.</p>'+
  '<p class="disc">Jeu gratuit, sans argent réel. Les pièces et les diamants n\'ont aucune valeur et ne peuvent être ni achetés ni convertis en argent. Si les jeux d\'argent vous posent problème : Joueurs Info Service, 09 74 75 13 13 (appel non surtaxé).</p><p class="legal-l"><a href="pronostics-du-jour.html">Pronos du jour</a> · <a href="guides.html">Guides</a> · <a href="a-propos.html">À propos</a> · <a href="confidentialite.html">Confidentialité</a> · <a href="mentions-legales.html">Mentions légales</a> · <a href="conditions-utilisation.html">Conditions d\'utilisation</a> · <a href="contact.html">Contact</a></p></div>';
}
/* ---------- Chat ---------- */
const chat={msgs:[],last:0,timer:null,state:'loading',sending:false};
const CHAT_ERR={trop_vite:'Doucement : attendez quelques secondes entre deux messages.',trop_long:'Message trop long (300 caractères maximum).',vide:'Écrivez un message.',session:ERR.session};
function chatSeen(){return +(lsGet('pc_chat_seen')||0)}
function chatUnread(){const me=session&&session.pseudo.toLowerCase(),s=chatSeen();return chat.msgs.filter(m=>m.id>s&&m.pseudo.toLowerCase()!==me).length}
function markChatSeen(){if(chat.last)lsSet('pc_chat_seen',String(chat.last));updateChatBadge()}
function updateChatBadge(){const n=ui.tab==='chat'?0:chatUnread(),b=document.getElementById('bnChat');if(b){b.textContent=n>9?'9+':(n||'');b.style.display=n?'':'none'}
  document.querySelectorAll('#nav button[data-tab="chat"]').forEach(x=>x.textContent=n?'Social ('+n+')':'Social')}
async function chatPoll(){
  try{const r=await rpc('chat_lire',{p_apres:chat.last});chat.state='ok';
    if(Array.isArray(r)&&r.length){chat.msgs=chat.msgs.concat(r).slice(-200);chat.last=r[r.length-1].id;
      if(ui.tab==='chat'&&ui.social==='chat'){renderChatList();rxLoad();if(document.visibilityState==='visible')markChatSeen()}}
    else if(ui.tab==='chat'&&ui.social==='chat'&&!document.getElementById('chatList').dataset.ready)renderChatList();
  }catch(e){chat.state=/function|404|PGRST/i.test(e.message||'')?'off':'err';if(ui.tab==='chat'&&ui.social==='chat')renderChatList()}
  updateChatBadge();
}
function chatSchedule(){clearTimeout(chat.timer);const fast=ui.tab==='chat'&&document.visibilityState==='visible';chat.timer=setTimeout(async()=>{await chatPoll();chatSchedule()},fast?4000:45000)}
function chatSoon(){clearTimeout(chat.timer);chatPoll().then(chatSchedule)}
function chatTime(t){const d=new Date(t),k=dkey(d);return (k===today()?'':d.toLocaleDateString((window.PC_LOC||'fr-FR'),{day:'numeric',month:'short'})+' ')+hhmm(t)}
function chatListHtml(){
  if(chat.state==='off')return '<div class="chat-empty">💬 Le chat n\'est pas encore activé.<br><small>Il faut ajouter la partie « chat » dans Supabase.</small></div>';
  if(chat.state==='loading'&&!chat.msgs.length)return skel('chat',6);
  if(!chat.msgs.length)return '<div class="chat-empty">👋 Aucun message pour l\'instant.<br>Lancez la discussion !</div>';
  const me=session&&session.pseudo.toLowerCase();let prev=null;
  return chat.msgs.map(m=>{const mine=m.pseudo.toLowerCase()===me,same=prev&&prev.pseudo===m.pseudo&&(new Date(m.cree_le)-new Date(prev.cree_le))<300000;prev=m;
    return '<div class="cm'+(mine?' me':'')+(same?' same':'')+'" data-cmid="'+m.id+'">'+(!mine&&!same?'<span class="cm-pf" data-prof="'+esc(m.pseudo)+'" role="button" title="Voir le profil">'+pav(m.pseudo,m.deco)+'</span>':'<span class="av-sp"></span>')+'<div class="cb">'+(!same?'<div class="cn">'+(mine?'Vous':'<span class="cm-pf" data-prof="'+esc(m.pseudo)+'" role="button" title="Voir le profil">'+pname(m.pseudo,m.deco)+'</span>')+' <small>'+chatTime(m.cree_le)+'</small></div>':'')+'<div class="ct">'+mention(m.texte)+'</div><div class="rx">'+rxHtml(m.id)+'</div></div></div>'}).join('')+(chat.state==='err'?'<div class="chat-empty small">Connexion perdue, nouvelle tentative…</div>':'');
}
function renderChatList(){
  const el=document.getElementById('chatList');if(!el)return;
  const atBottom=el.scrollHeight-el.scrollTop-el.clientHeight<80||!el.dataset.ready;
  el.innerHTML=chatListHtml();el.dataset.ready='1';
  if(atBottom)el.scrollTop=el.scrollHeight;
}
function renderSocial(){
  const b=(k,l)=>'<button data-social="'+k+'" class="'+(ui.social===k?'on':'')+'">'+l+'</button>';
  const nA=amiCount();const seg='<div class="seg social">'+b('chat','💬 Chat')+b('fil','📣 Fil')+b('experts','⭐ Experts')+b('board','🏆 Classement')+b('amis','🤝 Amis<span class="sb" id="amiBadge"'+(nA?'':' style="display:none"')+'>'+(nA>9?'9+':nA)+'</span>')+b('ligues','👥 Ligues')+'</div>';
  const follow='<div class="follow"><b>📲 Suis-nous</b>'+
    '<a class="ig" href="https://www.instagram.com/pronoclub_" target="_blank" rel="noopener">📸 Instagram</a>'+
    '<a class="dc" href="https://discord.gg/A2NCTC9xw" target="_blank" rel="noopener">💬 Discord</a></div>';
  if(ui.social==='fil')return seg+renderFil();
  if(ui.social==='experts')return seg+(window.plusExperts?plusExperts():'');
  if(ui.social==='board')return seg+follow+renderBoard();
  if(ui.social==='ligues')return seg+follow+renderLigues();
  if(ui.social==='amis')return seg+follow+renderAmis();
  setTimeout(()=>{renderChatList();markChatSeen();chatFit(true)},0);
  return seg+(innerWidth>900?follow:'')+'<div class="chat"><div class="chat-h"><b>💬 Le salon PronoClub</b><span>Discutez des matchs avec tous les joueurs</span></div>'+
    '<div class="chat-list" id="chatList"></div>'+
    (session?'<form class="chat-form" id="chatForm" autocomplete="off"><input id="chatIn" maxlength="300" placeholder="Votre message…" value="'+esc(ui.chatDraft)+'" enterkeyhint="send"><button type="submit" aria-label="Envoyer">➤</button></form><div class="err" id="chatErr"></div>'
      :'<div class="chat-login"><button class="btn" data-auth="login">Connectez-vous pour écrire</button></div>')+
    '<p class="chat-rules">Restez respectueux. Ne partagez jamais d\'informations personnelles (adresse, téléphone, mot de passe).</p></div>';
}
document.addEventListener('submit',async e=>{
  if(e.target.id!=='chatForm')return;
  e.preventDefault();
  if(!session){ui.authMode='login';openAuth();return}
  const inp=$('#chatIn'),txt=inp.value.trim(),er=$('#chatErr');
  if(!txt||chat.sending)return;
  chat.sending=true;er.textContent='';
  try{const m=await rpc('chat_envoyer',{p_token:session.token,p_texte:txt});try{window.rtPing&&rtPing('pc-chat',{})}catch(_){}
    inp.value='';ui.chatDraft='';
    await chatPoll();if(m&&!chat.msgs.some(x=>x.id===m.id)){chat.msgs.push(m);chat.last=Math.max(chat.last,m.id)}
    const el=document.getElementById('chatList');if(el)el.dataset.ready='';renderChatList();markChatSeen();chatFit(true);
  }catch(err){er.textContent=CHAT_ERR[err.code]||(/function|404|PGRST/i.test(err.message||'')?'Le chat n\'est pas encore activé.':'Envoi impossible, réessayez.');if(err.code==='session')logout(ERR.session)}
  chat.sending=false;inp.focus();
});
document.addEventListener('input',e=>{if(e.target.id==='chatIn')ui.chatDraft=e.target.value});
/* ---- Mentions @pseudo dans le chat + recherche de joueurs ---- */
const PSQ={cache:{},t:0};
async function psSearch(q){q=(q||'').trim();if(!session||!q)return [];const k=q.toLowerCase();if(PSQ.cache[k])return PSQ.cache[k];
  try{const r=await rpc('joueurs_chercher',{p_token:session.token,p_q:q});PSQ.cache[k]=Array.isArray(r)?r:[];return PSQ.cache[k]}catch(e){return null}}
function psLocal(q){const s=new Set(),me=(session&&session.pseudo||'').toLowerCase(),add=p=>{if(p&&p.toLowerCase()!==me&&p.toLowerCase().startsWith(q.toLowerCase()))s.add(p)};
  (chat.msgs||[]).slice().reverse().forEach(m=>add(m.pseudo));(Array.isArray(ui.amis)?ui.amis:[]).forEach(a=>add(a.pseudo));
  [ui.boards&&ui.boards.week,ui.boards&&ui.boards.all,ui.board].forEach(B=>{if(Array.isArray(B))B.forEach(r=>add(r.pseudo))});return [...s].slice(0,8)}
function mention(t){const me=(session&&session.pseudo||'').toLowerCase();
  return esc(t).replace(/(^|[\s(])@([A-Za-z0-9_.\-À-ÖØ-öø-ÿ]{2,24})/g,(a,pre,p)=>pre+'<b class="mention'+(p.toLowerCase()===me?' me':'')+'" data-prof="'+p+'" role="button">@'+p+'</b>')}
function acTok(inp){const v=inp.value,c=inp.selectionStart==null?v.length:inp.selectionStart,m=/(^|\s)@([^\s@]{0,24})$/.exec(v.slice(0,c));return m?{q:m[2],a:c-m[2].length-1,c}:null}
function acClose(){const b=document.getElementById('acBox');if(b)b.remove()}
function acShow(inp,list,tok){let b=document.getElementById('acBox');if(!list.length){if(b)b.remove();return}
  if(!b){b=document.createElement('div');b.id='acBox';b.className='ac-box'}const f=inp.closest('form')||inp.parentElement;if(b.parentElement!==f){f.style.position='relative';f.appendChild(b)}
  b.innerHTML=list.map((p,i)=>'<button type="button" class="ac-it'+(i?'':' on')+'" data-acp="'+esc(p)+'">'+pav(p)+'<span>'+esc(p).replace(new RegExp('^('+tok.q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','i'),'<b>$1</b>')+'</span></button>').join('');b._inp=inp}
async function acUpdate(inp){const tok=acTok(inp);if(!tok){acClose();return}
  const loc=psLocal(tok.q);acShow(inp,loc,tok);if(!tok.q)return;const id=++PSQ.t;await new Promise(r=>setTimeout(r,180));if(id!==PSQ.t)return;
  const r=await psSearch(tok.q);if(id!==PSQ.t||!r)return;const t2=acTok(inp);if(!t2||t2.q!==tok.q)return;
  const all=[...new Set(loc.concat(r.map(x=>x.pseudo)))].slice(0,8);acShow(inp,all,tok)}
function acPick(p){const b=document.getElementById('acBox'),inp=b&&b._inp;if(!inp)return;const tok=acTok(inp);if(!tok){acClose();return}
  const v=inp.value,nv=v.slice(0,tok.a)+'@'+p+' '+v.slice(tok.c);inp.value=nv;const pos=tok.a+p.length+2;try{inp.setSelectionRange(pos,pos)}catch(e){}
  if(inp.id==='chatIn')ui.chatDraft=nv;acClose();inp.focus()}
document.addEventListener('input',e=>{const t=e.target;if(t.id==='chatIn'||t.id==='mcxIn')acUpdate(t);if(t.id==='amiQ')amiSearch(t.value)});
document.addEventListener('keydown',e=>{const b=document.getElementById('acBox');if(!b||!b._inp||e.target!==b._inp)return;const it=[...b.querySelectorAll('.ac-it')],i=it.findIndex(x=>x.classList.contains('on'));
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const j=(i+(e.key==='ArrowDown'?1:-1)+it.length)%it.length;it.forEach((x,k)=>x.classList.toggle('on',k===j))}
  else if((e.key==='Enter'||e.key==='Tab')&&i>=0){e.preventDefault();e.stopPropagation();acPick(it[i].dataset.acp)}else if(e.key==='Escape')acClose()},true);
document.addEventListener('pointerdown',e=>{const it=e.target.closest&&e.target.closest('[data-acp]');if(it){e.preventDefault();acPick(it.dataset.acp);return}if(!e.target.closest||!e.target.closest('#acBox'))setTimeout(()=>{const b=document.getElementById('acBox');if(b&&document.activeElement!==b._inp)acClose()},0)});
document.addEventListener('submit',()=>acClose(),true);
/* ---- Réactions sur les messages du chat ---- */
const RX_E=['👍','😂','🔥','❤️','😮','😢'];chat.rx={};chat.rxOff=false;let rxT=0;
function rxHtml(id){const L=chat.rx[id]||[];return L.map(r=>'<button class="rx-c'+(r.moi?' moi':'')+'" data-rx="'+id+'|'+r.e+'">'+r.e+'<b>'+r.n+'</b></button>').join('')}
function rxPaint(ids){(ids||Object.keys(chat.rx)).forEach(id=>{const el=document.querySelector('[data-cmid="'+id+'"] .rx');if(el)el.innerHTML=rxHtml(id)})}
function rxSet(list,ids){ids.forEach(id=>{chat.rx[id]=[]});(list||[]).forEach(r=>{(chat.rx[r.m]=chat.rx[r.m]||[]).push({e:r.e,n:r.n,moi:!!r.moi})});rxPaint(ids.map(String))}
async function rxLoad(){if(chat.rxOff||!chat.msgs.length||document.visibilityState!=='visible')return;const ids=chat.msgs.slice(-60).map(m=>m.id);
  try{const r=await rpc('chat_reactions_lire',{p_token:session?session.token:null,p_ids:ids});rxSet(r,ids)}catch(e){if(/function|404|PGRST/i.test(e.message||''))chat.rxOff=true}}
async function rxToggle(id,e){if(!session){ui.authMode='signup';openAuth('Créez un compte pour réagir aux messages.');return}
  rxClose();const L=chat.rx[id]=chat.rx[id]||[],had=L.find(x=>x.moi);// affichage immédiat
  if(had){had.n--;had.moi=false}if(!had||had.e!==e){const x=L.find(y=>y.e===e);if(x){x.n++;x.moi=true}else L.push({e,n:1,moi:true})}
  chat.rx[id]=L.filter(x=>x.n>0);rxPaint([String(id)]);bjSnd&&bjSnd('tick');
  try{const r=await rpc('chat_reagir',{p_token:session.token,p_msg:+id,p_emoji:e});rxSet(r,[+id]);try{window.rtPing&&rtPing('pc-chat',{})}catch(_){}}
  catch(err){if(/function|404|PGRST/i.test(err.message||'')){chat.rxOff=true;toast('Les réactions ne sont pas encore activées.')}else toast('Impossible de réagir pour le moment.');rxLoad()}}
function rxClose(){const p=document.getElementById('rxPick');if(p)p.remove()}
function rxOpen(cm){rxClose();if(chat.rxOff){toast('Les réactions ne sont pas encore activées.');return}const id=cm.dataset.cmid,b=cm.querySelector('.cb');if(!b)return;
  const p=document.createElement('div');p.id='rxPick';p.className='rx-pick'+(cm.classList.contains('me')?' me':'');const mine=(chat.rx[id]||[]).find(x=>x.moi);
  p.innerHTML=RX_E.map(e=>'<button class="'+(mine&&mine.e===e?'on':'')+'" data-rxp="'+id+'|'+e+'">'+e+'</button>').join('');b.appendChild(p);try{navigator.vibrate&&navigator.vibrate(15)}catch(_){}}
document.addEventListener('click',e=>{const t=e.target;
  const c=t.closest&&t.closest('[data-rx],[data-rxp]');if(c){e.stopPropagation();const v=(c.dataset.rx||c.dataset.rxp).split('|');rxToggle(v[0],v[1]);return}
  if(document.getElementById('rxPick')&&!(t.closest&&t.closest('#rxPick'))){rxClose();if(!(t.closest&&t.closest('#chatList .cm .cb')))return}
  const cb=t.closest&&t.closest('#chatList .cm .cb');if(cb&&!t.closest('[data-prof],a,button')){const cm=cb.closest('.cm');if(cm&&cm.dataset.cmid){if(document.getElementById('rxPick')&&document.getElementById('rxPick').parentElement===cb){rxClose();return}rxOpen(cm)}}},true);
setInterval(()=>{if(ui.tab==='chat'&&ui.social==='chat')rxLoad()},6000);
/* recherche d'amis par pseudo */
let amiQt=0;
async function amiSearch(q){const box=document.getElementById('amiRes');if(!box)return;q=(q||'').trim();ui.amiQ=q;if(!q){box.innerHTML='';return}
  const id=++amiQt;box.innerHTML='<div class="am-sr-i">Recherche…</div>';await new Promise(r=>setTimeout(r,220));if(id!==amiQt)return;
  const r=await psSearch(q);if(id!==amiQt)return;
  if(r==null){box.innerHTML='<div class="am-sr-i">La recherche n\'est pas encore activée.</div>';return}
  if(!r.length){box.innerHTML='<div class="am-sr-i">Aucun joueur trouvé pour « '+esc(q)+' ».</div>';return}
  box.innerHTML=r.map(x=>'<div class="am-sr"><span class="am-sr-p" data-prof="'+esc(x.pseudo)+'" role="button">'+pav(x.pseudo)+'<b>'+esc(x.pseudo)+'</b></span>'+
    (x.ami==='amis'?'<em>Ami ✓</em>':x.ami==='envoyee'?'<em>Demande envoyée</em>':x.ami==='recue'?'<button class="go" data-amiok="'+esc(x.pseudo)+'">Accepter</button>':'<button class="go" data-amiadd="'+esc(x.pseudo)+'">＋ Ajouter</button>')+'</div>').join('')}
function amiSearchHtml(){return '<div class="am-search"><input id="amiQ" type="search" placeholder="🔎 Chercher un joueur par pseudo…" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="24" value="'+esc(ui.amiQ||'')+'"><div id="amiRes"></div></div>'}

/* Chat : tient dans l'écran (onglets visibles, même clavier ouvert) */
function chatFit(bottom){
  const L=document.getElementById('chatList');if(!L||ui.tab!=='chat'||ui.social!=='chat')return;
  socFs();if(document.documentElement.classList.contains('soc-fs')){L.style.height='';const atB0=L.scrollHeight-L.scrollTop-L.clientHeight<80;if(atB0||bottom)L.scrollTop=L.scrollHeight;return}
  if(innerWidth>900){L.style.height='';return}
  const vv=window.visualViewport,vh=vv?vv.height:innerHeight,kb=vv?innerHeight-vv.height>120:false;
  try{window.scrollTo(0,0);document.body.scrollTop=0;document.documentElement.scrollTop=0}catch(e){}
  const atB=L.scrollHeight-L.scrollTop-L.clientHeight<80;
  const f=document.getElementById('chatForm'),ce=document.getElementById('chatErr'),fh=(f?f.offsetHeight:70)+(ce&&ce.textContent?ce.offsetHeight:0),nav=document.querySelector('.bnav');
  const top=L.getBoundingClientRect().top,low=kb?6:((nav?nav.offsetHeight:70)+10);
  L.style.height=Math.max(120,Math.floor(vh-top-fh-low))+'px';
  if(atB||bottom)L.scrollTop=L.scrollHeight}
/* Social en plein écran sur téléphone : onglets toujours visibles, contenu qui défile dessous, chat collé au clavier */
function socFs(){const R=document.documentElement,on=typeof ui!=='undefined'&&ui.tab==='chat'&&innerWidth<=900;
  if(!on&&!R.classList.contains('soc-fs')&&!R.classList.contains('kb'))return;
  R.classList.toggle('soc-fs',on);R.classList.toggle('soc-chat',on&&ui.social==='chat');
  if(!on){R.classList.remove('kb');return}
  const vv=window.visualViewport,vh=vv?vv.height:innerHeight,kb=vv?innerHeight-vv.height>120:false,h=document.querySelector('header'),n=document.getElementById('bnav');
  R.classList.toggle('kb',kb);
  R.style.setProperty('--vvt',(vv?Math.max(0,vv.offsetTop):0)+'px');R.style.setProperty('--vvh',vh+'px');
  R.style.setProperty('--hh',(h?h.offsetHeight:60)+'px');R.style.setProperty('--bnh',(kb||!n?0:n.offsetHeight)+'px')}
function segFix(){const g=document.querySelector('#view .seg.social');if(!g)return;
  const o=g.querySelector('button.on'),k=ui.social,chg=window.__segK!==k;window.__segK=k;
  if(chg){const v=document.getElementById('view');v.classList.add('sub-new');clearTimeout(window.__subT);window.__subT=setTimeout(()=>v.classList.remove('sub-new'),260)}
  g.scrollLeft=window.__segL||0;
  if(o){const gr=g.getBoundingClientRect(),or=o.getBoundingClientRect(),vis=or.left>=gr.left+4&&or.right<=gr.right-4;
    if(!vis||chg){const t=Math.max(0,Math.min(g.scrollWidth-g.clientWidth,g.scrollLeft+(or.left-gr.left)-(gr.width-or.width)/2));
      if(Math.abs(t-g.scrollLeft)>4){window.__segL=t;if(chg&&vis)g.scrollTo({left:t,behavior:'smooth'});else g.scrollLeft=t}}}
  if(!g.dataset.sl){g.dataset.sl='1';g.addEventListener('scroll',()=>{if(!g.isConnected)return;window.__segL=g.scrollLeft},{passive:true})}}
(()=>{const o=renderView;renderView=function(){const r=o.apply(this,arguments);try{socFs();segFix()}catch(e){}return r}})();
(()=>{let t2;const g2=()=>{clearTimeout(t2);t2=setTimeout(socFs,40)};window.addEventListener('resize',g2);if(window.visualViewport){visualViewport.addEventListener('resize',g2);visualViewport.addEventListener('scroll',g2)}})();
(()=>{let t;const go=()=>{clearTimeout(t);t=setTimeout(()=>chatFit(),60)};
  window.addEventListener('resize',go);if(window.visualViewport){visualViewport.addEventListener('resize',go);visualViewport.addEventListener('scroll',go)}
  document.addEventListener('focusin',e=>{if(e.target.id==='chatIn'){setTimeout(()=>chatFit(true),250);setTimeout(()=>chatFit(true),600)}});
  document.addEventListener('focusout',e=>{if(e.target.id==='chatIn')setTimeout(()=>chatFit(),250)})})();

function openLigue(code){ui.ligue=code||null;ui.ligueBoard=null;if(code&&session)loadLigueBoard(code);if(ui.ligues==null)loadLigues()}
function confirmLeave(){try{return window.confirm('Quitter cette ligue ?')}catch(e){return true}}
document.addEventListener('submit',async e=>{
  const id=e.target.id;if(id!=='lgCreate'&&id!=='lgJoin')return;
  e.preventDefault();if(!session)return;
  const er=$('#lgErr'),btn=e.target.querySelector('button');er.textContent='';btn.disabled=true;
  try{
    if(id==='lgCreate'){const r=await rpc('ligue_creer',{p_token:session.token,p_nom:$('#lgName').value});ui.ligues=null;await loadLigues();openLigue(r.code);renderView();shareLigue(r.code,r.nom)}
    else{const r=await rpc('ligue_rejoindre',{p_token:session.token,p_code:$('#lgCode').value});ui.ligues=null;await loadLigues();openLigue(r.code);renderView();toast('👥 Bienvenue dans « '+r.nom+' » !')}
  }catch(err){er.textContent=LG_ERR[err.code]||(isMissingFn(err)?'Les ligues ne sont pas encore activées.':'Impossible pour le moment, réessayez.');btn.disabled=false}
});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')chatSoon()});

let profOpen=false,profSeq=0;
const mp={open:false,p:null,deco:null,msgs:[],last:0,timer:null,sending:false,seq:0};
function profHero(p,deco,tags){return '<div class="pf-hero"><div class="pf-bar"><button class="pf-back" data-ovback="1" aria-label="Retour">←</button><span>Profil</span><i style="width:44px"></i></div><div class="pf-ava">'+pav(p,deco)+'</div><h2 class="pf-name">'+pname(p,{c:deco&&deco.c})+'</h2><div class="pf-tags">'+(tags||'')+'</div></div>'}
function ovLock(){document.body.classList.toggle('pf-lock',profOpen||mp.open||!!ui.gmOpen||(typeof pk!=='undefined'&&pk.open))}
function ovPush(k){try{history.pushState({ov:k},'')}catch(e){}}
function ovBack(){if(history.state&&history.state.ov)history.back();else ovCloseTop()}
function ovCloseTop(){if(mp.open)closeMp();else if(profOpen)closeProfil();else if(ui.gmOpen)gmClose()}
function closeProfil(){if(!profOpen)return;profOpen=false;profSeq++;$('#profView').classList.remove('open');ovLock()}
function profRank(p){
  const lp=p.toLowerCase(),f=(b,k)=>{if(!Array.isArray(b))return 0;const rows=b.slice().sort((x,y)=>(y[k]||0)-(x[k]||0)||(y.diamants||0)-(x.diamants||0));return rows.findIndex(r=>r.pseudo.toLowerCase()===lp)+1};
  const a=f(ui.boards.all,'diamants'),w=f(ui.boards.week,'hebdo');
  return (a?'<span class="pf-rk">🏆 '+a+(a===1?'er':'e')+' au général</span>':'')+(w?'<span>📅 '+w+(w===1?'er':'e')+' cette semaine</span>':'');
}
async function openProfil(p){
  const V=$('#profView'),B=$('#profBox'),seq=++profSeq;
  B.innerHTML=profHero(p,null,'')+'<div class="pf-skel" style="margin-top:-44px;position:relative;z-index:2"></div><div class="pf-skel"></div><div class="pf-skel"></div>';
  if(!profOpen){profOpen=true;V.classList.add('open');ovLock();ovPush('prof')}
  ui.profP=p;ui.amiEtat=null;
  V.scrollTop=0;
  let r;
  const etatP=session&&p.toLowerCase()!==session.pseudo.toLowerCase()?rpc('ami_etat',{p_token:session.token,p_pseudo:p}).catch(e=>/function|PGRST2|schema cache/i.test(e.message||'')?'off':'err'):Promise.resolve(session?'moi':'invite');
  const repP=rpc('reputation_de',{p_pseudo:p}).catch(()=>null);
  try{r=await rpc('profil',{p_pseudo:p})}
  catch(e){if(seq!==profSeq)return;const off=/function|PGRST2|schema cache/i.test(e.message||'');
    B.innerHTML=profHero(p,null,'')+'<div class="pf-state"><b>'+(off?'🛠️':'📡')+'</b>'+(off?'Les profils ne sont pas encore disponibles.':'Impossible de charger ce profil pour le moment.<br>Vérifiez votre connexion et réessayez.')+'</div>'+pfMenu(p);return}
  if(seq!==profSeq)return;
  if(!r){B.innerHTML=profHero(p,null,'')+'<div class="pf-state"><b>👻</b>Ce joueur n\'existe plus.</div>';return}
  const g=r.gagnes||0,l=r.perdus||0,fin=g+l,taux=fin?Math.round(g*100/fin):0,n=r.serie||0;
  const me=session&&r.pseudo.toLowerCase()===session.pseudo.toLowerCase();
  const since=r.depuis?new Date(r.depuis).toLocaleDateString((window.PC_LOC||'fr-FR'),{month:'long',year:'numeric'}):'';
  const deco=r.deco||{};
  const tags=(deco.t?'<span>'+esc(deco.t)+'</span>':'')+(me?'<span>C\'est vous</span>':'')+profRank(r.pseudo)+(since?'<span>Membre depuis '+since+'</span>':'');
  const row=(v,lbl)=>'<div><b>'+v+'</b><small>'+lbl+'</small></div>';
  let coins=me?state.coins:null;if(!me){try{const c=await rpc('pieces_de',{p_pseudo:r.pseudo});if(typeof c==='number')coins=c}catch(e){}if(seq!==profSeq)return}
  const key='<div class="pf-key'+(coins!=null?' k4':'')+'">'+(coins!=null?'<div><i>🪙</i><b>'+nf(coins)+'</b><small>pièces aujourd\'hui</small></div>':'')+'<div><i>💎</i><b>'+nf(r.diamants||0)+'</b><small>diamants gagnés</small></div><div><i>🔥</i><b>'+n+'</b><small>jour'+(n>1?'s':'')+' de série</small></div><div><i>🎯</i><b>'+(fin?taux+' %':'–')+'</b><small>de réussite</small></div></div>';
  const bilan='<div class="pf-sec"><h4>Bilan des paris</h4>'+
    (fin?'<div class="pf-ratio"><i class="w" style="flex:'+g+'"></i><i class="l" style="flex:'+l+'"></i></div><div class="pf-leg"><span class="w">'+nf(g)+' gagné'+(g>1?'s':'')+'</span><span class="l">'+nf(l)+' perdu'+(l>1?'s':'')+'</span></div>':'<p class="pf-note" style="margin:0 0 12px">Aucun pari terminé pour l\'instant.</p>')+
    '<div class="pf-rows">'+row(nf(r.total||0),'paris joués')+row(nf(r.en_cours||0),'en cours')+row(r.meilleure_cote?fo(Number(r.meilleure_cote)):'–','meilleure cote gagnée')+row(nf(r.hebdo||0)+' 💎','gagnés cette semaine')+(r.gains!=null?row(nf(r.gains)+' 💎','gagnés au total'):'')+(r.gains!=null&&g?row(nf(r.gains/g)+' 💎','gain moyen par pari gagné'):'')+'</div></div>';
  const fm=Array.isArray(r.forme)?r.forme:null;
  const forme=fm&&fm.length?'<div class="pf-sec"><h4>Forme récente</h4><div class="pf-form">'+fm.map(x=>x==='won'?'<span class="w" title="Gagné">G</span>':x==='lost'?'<span class="l" title="Perdu">P</span>':'<span class="v" title="Annulé">A</span>').join('')+'</div><p class="pf-note">Ses '+fm.length+' derniers paris terminés, du plus récent au plus ancien.</p></div>':'';
  const serie='<div class="pf-sec"><h4>Série de connexion</h4>'+streakDots(n)+'<p class="pf-note">'+(n?(n>=7?'Série au maximum : +700 pièces de bonus chaque jour.':'Connecté '+n+' jour'+(n>1?'s':'')+' de suite.'):'Pas de série en cours.')+'</p></div>';
  const dn=Array.isArray(r.derniers)?r.derniers:null;
  const dern=dn&&dn.length?'<div class="pf-sec"><h4>Derniers paris</h4><div class="pf-bets">'+dn.map(b=>{const st=b.status,cl=st==='won'?'w':st==='lost'?'l':st==='pending'?'p':'v';
    return '<div class="pf-bet"><b>'+esc(b.match||b.type||'Pari')+'</b><em class="'+cl+'">'+(st==='won'?'+'+nf(b.payout||0)+' '+bcur(b):st==='lost'?'Perdu':st==='pending'?'⏳ En attente':'Annulé')+'</em><small>'+[b.type&&b.type!==b.match?esc(b.type):'',b.odds?'cote '+fo(Number(b.odds)):'',b.stake?'mise '+nf(b.stake)+' 💎':'',st==='pending'&&b.stake&&b.odds?'gain possible '+nf(b.stake*b.odds)+' 💎':''].filter(Boolean).join(' · ')+'</small>'+(b.pick?'<span class="pk">Pronostic : '+esc(b.pick)+(st==='pending'&&b.ko&&+b.ko>Date.now()?' · '+new Date(+b.ko).toLocaleDateString((window.PC_LOC||'fr-FR'),{weekday:'short',day:'numeric',month:'short'})+' '+hhmm(+b.ko):'')+'</span>':'')+'</div>'}).join('')+'</div></div>':'';
  ui.amiEtat=await etatP;if(seq!==profSeq)return;
  const rpv=await repP;if(seq!==profSeq)return;
  B.innerHTML=profHero(r.pseudo,deco,tags)+key+repCard(rpv)+(window.plusProfil?plusProfil(r.pseudo,rpv,me):'')+(me?pfMine()+pfProg():lvBadgesHtml(deco&&deco.l,deco&&deco.g))+'<div id="pfAct">'+profActions()+'</div>'+bilan+pfPro(r.pro)+forme+serie+dern+pfMenu(r.pseudo);
}
window.addEventListener('popstate',()=>ovCloseTop());

/* ---------- Poker face à face (Texas Hold'em, le gagnant prend tout) ---------- */
const pk={open:false,id:null,v:null,seq:-1,timer:null,busy:false,raise:null,invId:null,sent:null,seen:new Set(),leftAt:0,left:0,ended:false,claiming:false,polling:false,watch:null};
const PK_ERR={session:ERR.session,soi_meme:'Impossible de se défier soi-même.',mise_invalide:'La mise doit être entre 50 et 100 000 pièces.',deja_en_jeu:'Vous avez déjà un défi ou une partie en cours.',adv_occupe:'Ce joueur est déjà en partie ou a un défi en attente.',pas_assez:'Vous n\'avez pas assez de pièces.',resync:'Rechargez l\'appli puis réessayez.',plus_dispo:'Ce défi n\'est plus disponible.',joueur_inconnu:'Ce joueur n\'existe plus.',pas_ton_tour:'Ce n\'est pas votre tour.',relance_min:'Relance trop petite.',action_invalide:'Action impossible.'};
const pkOff=e=>/function|PGRST2|schema cache/i.test(e&&e.message||'');
function pkErr(e){return PK_ERR[e&&e.code]||(pkOff(e)?'Le poker n\'est pas encore activé.':'Action impossible, réessayez.')}
const PK_RK='23456789TJQKA',PK_SU={s:'♠',h:'♥',d:'♦',c:'♣'};
const PK_ONE={14:'As',13:'Roi',12:'Dame',11:'Valet'},PK_MANY={14:'As',13:'Rois',12:'Dames',11:'Valets'};
const pkRv=c=>PK_RK.indexOf(c[0])+2,pkOne=v=>PK_ONE[v]||String(v),pkMany=v=>PK_MANY[v]||String(v);
function pkEval5(h){
  let r=h.map(pkRv).sort((a,b)=>b-a);const fl=h.every(c=>c[1]===h[0][1]);let st=false,hi=0;
  if(new Set(r).size===5){if(r[0]-r[4]===4){st=true;hi=r[0]}else if(r.join()==='14,5,4,3,2'){st=true;hi=5}}
  const cnt={};r.forEach(v=>cnt[v]=(cnt[v]||0)+1);
  const g=Object.keys(cnt).map(Number).sort((a,b)=>cnt[b]-cnt[a]||b-a),n=g.map(v=>cnt[v]);
  const cat=st&&fl?8:n[0]===4?7:n[0]===3&&n[1]===2?6:fl?5:st?4:n[0]===3?3:n[0]===2&&n[1]===2?2:n[0]===2?1:0;
  let s=cat;if(st)return{cat,g:[hi],s:s*759375+hi*50625};
  for(let i=0;i<5;i++)s=s*15+(g[i]||0);return{cat,g,s}}
function pkBest(cs){
  if(!cs||cs.length<2)return null;
  if(cs.length<5){const r=cs.map(pkRv).sort((a,b)=>b-a);return r[0]===r[1]?{cat:1,g:[r[0]]}:{cat:0,g:r}}
  let best=null;const n=cs.length;
  const rec=(i,h)=>{if(h.length===5){const e=pkEval5(h);if(!best||e.s>best.s)best=e;return}if(i>=n||h.length+n-i<5)return;rec(i+1,h.concat([cs[i]]));rec(i+1,h)};
  rec(0,[]);return best}
function pkName(e){if(!e)return '';const g=e.g;
  return e.cat===8?(g[0]===14?'Quinte flush royale':'Quinte flush '+pkHi(g[0]))
   :e.cat===7?'Carré '+(g[0]===14?'d\'As':'de '+pkMany(g[0])):e.cat===6?'Full aux '+pkMany(g[0])+' par les '+pkMany(g[1])
   :e.cat===5?'Couleur '+pkHi(g[0]):e.cat===4?'Quinte '+pkHi(g[0]):e.cat===3?'Brelan '+(g[0]===14?'d\'As':'de '+pkMany(g[0]))
   :e.cat===2?'Double paire '+pkMany(g[0])+' et '+pkMany(g[1]):e.cat===1?'Paire '+(g[0]===14?'d\'As':'de '+pkMany(g[0])):'Hauteur '+pkOne(g[0])}
function pkHi(v){return v===14?'à l\'As':v===12?'à la Dame':v===13?'au Roi':v===11?'au Valet':'au '+v}
const PK_CAT=['hauteur','paire','double paire','brelan','quinte','couleur','full','carré','quinte flush'];
function pkCard(c,cls){
  if(!c)return '<div class="pkc back '+(cls||'')+'"><span>P</span></div>';
  const fresh=!pk.seen.has(c);if(fresh)pk.seen.add(c);
  const red=c[1]==='h'||c[1]==='d',r=c[0]==='T'?'10':c[0],s=PK_SU[c[1]];
  return '<div class="pkc'+(red?' red':'')+(fresh?' in':'')+' '+(cls||'')+'"><b>'+r+'</b><i>'+s+'</i><em>'+s+'</em></div>'}
function pkChips(n){return '<span class="pk-bet"><u></u>'+nf(n)+'</span>'}
async function pkFlush(){clearTimeout(saveTimer);state.updated=Date.now();await rpc('sauver',{p_token:session.token,p_etat:state})}

/* Défier un joueur */
function pkInviteOpen(p){
  if(!session){ui.authMode='signup';openAuth('Créez un compte gratuit pour jouer au poker.');return}
  const c=state.coins,q=[100,250,500,1000].filter(v=>v<=c);
  popup('<div class="pop-ic big">🃏</div><h3>Défier '+esc(p)+' au poker</h3><p>Texas Hold\'em en face à face. Vous misez chacun la même somme et <b>le gagnant prend tout</b>.<br>Vous avez <b>'+nf(c)+' pièces</b>.</p>'+
    '<div class="gift-q">'+q.map(v=>'<button data-giftq="'+v+'">'+nf(v)+'</button>').join('')+(c>=50?'<button data-giftq="'+Math.min(c,100000)+'">Max</button>':'')+'</div>'+
    '<input id="giftN" class="gift-in" type="number" inputmode="numeric" min="50" step="50" placeholder="Mise de chaque joueur">'+
    '<div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="pkSend" data-to="'+esc(p)+'"'+(c<50?' disabled':'')+'>Envoyer le défi</button><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>'+
    '<p style="font-size:12px;margin-top:10px;color:var(--muted)">Mise minimum : 50 pièces. Si le joueur refuse ou ne répond pas en 2 minutes, votre mise vous est rendue.</p>')}
async function pkSendInvite(btn){
  if(pk.busy)return;const p=btn.dataset.to,er=$('#giftErr'),n=Math.floor(+($('#giftN')||{}).value||0);
  if(n<50){er.textContent='Choisissez au moins 50 pièces.';return}
  if(n>state.coins){er.textContent='Vous n\'avez que '+nf(state.coins)+' pièces.';return}
  pk.busy=true;btn.disabled=true;btn.textContent='Envoi…';er.textContent='';
  try{await pkFlush();const r=await rpc('poker_inviter',{p_token:session.token,p_pseudo:p,p_mise:n});
    state.coins=typeof r.pieces==='number'?r.pieces:Math.max(0,state.coins-n);save();renderAll();
    pk.sent={id:r.id,a:p,mise:n};closePop();if(profOpen)ovBack();pkWaitPop();pkWatch()}
  catch(e){if(e.code==='session'){closePop();logout(ERR.session)}else{er.textContent=pkErr(e);btn.disabled=false;btn.textContent='Envoyer le défi'}}
  pk.busy=false}
function pkWaitPop(){const s=pk.sent;if(!s)return;
  popup('<div id="pkWaitPop"><div class="pop-ic big">⏳</div><h3>Défi envoyé à '+esc(s.a)+'</h3><p>Mise : <b>'+nf(s.mise)+' pièces</b> chacun.<br>En attente de sa réponse (2 minutes maximum)…</p><div class="pk-wait"><i></i></div><div class="pop-btns"><button class="pbtn ghost2" id="pkCancel">Annuler le défi</button></div></div>')}
function pkWatch(){clearInterval(pk.watch);pk.watch=setInterval(pkPoll,2500)}
async function pkCancel(){const s=pk.sent;if(!s)return;try{await rpc('poker_annuler',{p_token:session.token,p_id:s.id})}catch(e){}pkPoll()}
async function pkPoll(){
  if(!session||!synced||pk.polling||pk.open)return;pk.polling=true;
  try{const r=await rpc('poker_moi',{p_token:session.token});
    if(r){
      if(r.partie){clearInterval(pk.watch);pk.watch=null;pk.sent=null;if($('#pkWaitPop')||$('#pkInvPop'))closePop();pkOpen(r.partie)}
      else{
        if(pk.sent&&!r.envoye){clearInterval(pk.watch);pk.watch=null;pk.sent=null;if($('#pkWaitPop'))closePop()}
        if(!pk.sent&&r.envoye){pk.sent=r.envoye;if(!pk.watch)pkWatch()}
        const inv=(r.recus||[])[0];
        if(inv&&pk.invId!==inv.id){pk.invId=inv.id;bjSnd('chip');
          popup('<div id="pkInvPop" data-id="'+inv.id+'"><div class="pop-ic big">🃏</div><h3>'+esc(inv.de)+' vous défie au poker</h3><p>Mise : <b>'+nf(inv.mise)+' pièces</b> chacun.<br>Le gagnant remporte <b>'+nf(inv.mise*2)+' pièces</b>.</p><div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="pkYes" data-id="'+inv.id+'" data-mise="'+inv.mise+'">Accepter</button><button class="pbtn ghost2" id="pkNo" data-id="'+inv.id+'">Refuser</button></div></div>')}
        if(!inv){const el=$('#pkInvPop');if(el){closePop();toast('Le défi a été annulé')}pk.invId=null}
        if(r.a_encaisser)pkClaim();
      }}}
  catch(e){}
  pk.polling=false}
async function pkAnswer(btn,ok){
  if(pk.busy)return;const id=+btn.dataset.id,er=$('#giftErr');
  if(ok&&+btn.dataset.mise>state.coins){er.textContent='Il vous faut '+nf(+btn.dataset.mise)+' pièces (vous en avez '+nf(state.coins)+').';return}
  pk.busy=true;btn.disabled=true;
  try{if(ok)await pkFlush();const r=await rpc('poker_repondre',{p_token:session.token,p_id:id,p_ok:ok});
    if(ok){if(typeof r.pieces==='number'){state.coins=r.pieces;save();renderAll()}closePop();pkOpen(id)}else closePop()}
  catch(e){if(e.code==='session'){closePop();logout(ERR.session)}else if(e.code==='plus_dispo'){closePop();toast(PK_ERR.plus_dispo)}else{er.textContent=pkErr(e);btn.disabled=false}}
  pk.busy=false}
async function pkClaim(quiet){
  if(!session||!synced||pk.claiming)return;pk.claiming=true;
  try{const r=await rpc('poker_encaisser',{p_token:session.token});
    if(Array.isArray(r)&&r.length){const tot=r.reduce((a,x)=>a+(x.gain||0),0);state.coins+=tot;save();clearTimeout(saveTimer);pushRemote();renderAll();
      if(!quiet)for(const x of r){
        if(x.statut==='refusee')toast('🃏 '+x.adv+' a refusé votre défi : mise rendue');
        else if(x.statut==='expiree')toast('🃏 '+x.adv+' n\'a pas répondu : mise rendue');
        else if(x.statut==='finie'&&!pk.open)celebrate('🏆','Poker gagné','Vous remportez <b>'+nf(x.gain)+' pièces</b> contre <b>'+esc(x.adv)+'</b>.')}}}
  catch(e){}
  pk.claiming=false}

/* Table de jeu */
function pkOpen(id){
  if(pk.open&&pk.id===id)return;
  pk.open=true;pk.id=id;pk.v=null;pk.seq=-1;pk.raise=null;pk.ended=false;pk.seen=new Set();
  $('#pkView').classList.add('open');ovLock();
  $('#pkBox').innerHTML='<div class="pk-load">🃏<br>Installation à la table…</div>';
  pkTick();clearInterval(pk.timer);pk.timer=setInterval(pkTick,1300)}
function pkClose(){pk.open=false;clearInterval(pk.timer);pk.timer=null;pk.id=null;pk.v=null;$('#pkView').classList.remove('open');ovLock();renderAll()}
let pkTicking=false;
async function pkTick(){
  if(!pk.open||pkTicking||pk.ended)return;pkTicking=true;const id=pk.id;
  try{const r=await rpc('poker_etat',{p_token:session.token,p_id:id,p_seq:pk.seq});
    if(pk.open&&pk.id===id&&r){
      if(r.pareil){pk.left=r.reste;pk.leftAt=Date.now()}
      else pkSet(r)}}
  catch(e){if(e.code==='session'){pkClose();logout(ERR.session)}else if(e.code==='partie_inconnue'){pkClose()}}
  pkTicking=false}
function pkSet(v){
  const old=pk.v;pk.v=v;pk.seq=v.seq;pk.left=v.reste;pk.leftAt=Date.now();
  if(!old||old.main!==v.main||old.phase!==v.phase||old.tour!==v.tour)pk.raise=null;
  if(old&&old.main===v.main&&(old.mise_adv!==v.mise_adv||old.pot!==v.pot))bjSnd('chip');
  if(v.tapis.some(c=>!pk.seen.has(c))||(!old||old.main!==v.main))bjSnd('card');
  if(v.res&&(!old||!old.res)){bjSnd(v.res.g==='moi'?'win':v.res.g==='adv'?'lose':'push');if(v.res.g==='moi')winFx()}
  if(v.statut==='finie'&&!pk.ended){pk.ended=true;if(v.gagnant==='moi')track('poker');clearInterval(pk.timer);pk.timer=null;pkClaim(true)}
  pkRender()}
function pkRender(){
  const v=pk.v;if(!v)return;const B=$('#pkBox');
  const fin=v.phase==='fin',my=v.tour==='moi'&&!fin&&v.statut==='en_cours',toCall=Math.max(0,v.mise_adv-v.mise_tour);
  const mine=pkBest((v.cartes||[]).concat(v.tapis||[])),advH=v.cartes_adv?pkBest(v.cartes_adv.concat(v.tapis||[])):null;
  const dealer='<span class="pk-d" title="Donneur">D</span>';
  let msg='';
  if(v.res){const r=v.res;
    msg=r.couche==='moi'?'Vous vous couchez. '+esc(v.adv)+' gagne '+nf(r.pot)+' 🪙':r.couche==='adv'?esc(v.adv)+' se couche. Vous gagnez '+nf(r.pot)+' 🪙'
      :r.g==='x'?'Égalité : le pot est partagé':r.g==='moi'?'Vous gagnez '+nf(r.pot)+' 🪙 avec '+pkName(mine):esc(v.adv)+' gagne '+nf(r.pot)+' 🪙 avec '+pkName(advH)}
  const board=[0,1,2,3,4].map(i=>v.tapis[i]?pkCard(v.tapis[i]):'<div class="pkc slot"></div>').join('');
  const seatAdv='<div class="pk-seat adv'+(v.tour==='adv'&&!fin?' turn':'')+(v.res&&v.res.g==='adv'?' win':'')+'">'+
    '<div class="pk-who">'+pav(v.adv,v.deco)+'<span><b>'+esc(v.adv)+'</b><small>🪙 '+nf(v.jetons_adv)+'</small></span>'+(v.bouton?'':dealer)+'</div>'+
    '<div class="pk-hand">'+(v.cartes_adv?v.cartes_adv.map(c=>pkCard(c)).join(''):pkCard(null)+pkCard(null))+'</div>'+
    (advH?'<div class="pk-label">'+pkName(advH)+'</div>':v.tour==='adv'&&!fin?'<div class="pk-think">réfléchit…</div>':'')+
    (v.mise_adv?pkChips(v.mise_adv):'')+'</div>';
  const seatMe='<div class="pk-seat me'+(my?' turn':'')+(v.res&&v.res.g==='moi'?' win':'')+'">'+
    (v.mise_tour?pkChips(v.mise_tour):'')+
    (mine?'<div class="pk-label big cat'+mine.cat+'">'+pkName(mine)+'</div>':'')+
    '<div class="pk-hand">'+(v.cartes||[]).map(c=>pkCard(c,'big')).join('')+'</div>'+
    '<div class="pk-who">'+pav(session.pseudo,myDeco())+'<span><b>Vous</b><small>🪙 '+nf(v.jetons)+'</small></span>'+(v.bouton?dealer:'')+'</div></div>';
  let act='';
  if(v.statut==='finie'){
    const w=v.gagnant==='moi';
    act='<div class="pk-end '+(w?'w':'l')+'"><b>'+(w?'🏆 Victoire !':'Défaite…')+'</b><span>'+(w?'Vous remportez <b>'+nf(v.mise*2)+' pièces</b>':esc(v.adv)+' remporte les '+nf(v.mise*2)+' pièces')+'</span><div><button class="pk-b call" data-pkclose="1">Fermer</button><button class="pk-b raise" data-pkrev="'+esc(v.adv)+'">Revanche</button></div></div>';
  }else if(fin){act='<div class="pk-info">Nouvelle main dans un instant…</div>'}
  else if(my){
    const maxTo=Math.min(v.mise_tour+v.jetons,v.mise_adv+v.jetons_adv),minTo=Math.min(v.mise_adv+v.relance,maxTo),canRaise=v.jetons>toCall&&v.jetons_adv>0&&maxTo>v.mise_adv;
    if(pk.raise!=null&&canRaise){
      const pot=v.pot+v.mise_tour+v.mise_adv,cl=x=>Math.max(minTo,Math.min(maxTo,Math.round(x)));
      const q=[['Min',minTo],['½ pot',cl(v.mise_adv+(pot+toCall)/2)],['Pot',cl(v.mise_adv+pot+toCall)],['Tapis',maxTo]];
      pk.raise=cl(pk.raise);
      act='<div class="pk-raise"><div class="pk-rq">'+q.map(x=>'<button data-pkr="'+x[1]+'">'+x[0]+'</button>').join('')+'</div>'+
        '<input type="range" id="pkSl" min="'+minTo+'" max="'+maxTo+'" step="1" value="'+pk.raise+'">'+
        '<div class="pk-row"><button class="pk-b fold" data-pkr="x">Retour</button><button class="pk-b raise" data-pk="raise" id="pkRaiseGo">'+(pk.raise>=maxTo?'Tapis ':(v.mise_adv?'Relancer à ':'Miser '))+nf(pk.raise)+'</button></div></div>';
    }else act='<div class="pk-row"><button class="pk-b fold" data-pk="fold">Se coucher</button>'+
      (toCall>0?'<button class="pk-b call" data-pk="call">'+(v.jetons<=toCall?'Tapis ':'Suivre ')+nf(Math.min(toCall,v.jetons))+'</button>':'<button class="pk-b call" data-pk="check">Parole</button>')+
      (canRaise?'<button class="pk-b raise" data-pkr="'+minTo+'">'+(v.mise_adv>0?'Relancer':'Miser')+'</button>':'')+'</div>';
  }else act='<div class="pk-info">⏳ '+esc(v.adv)+' joue…</div>';
  B.innerHTML='<div class="pk-top"><button data-pkquit="1">✕ Abandonner</button><span>Main '+v.main+' · Blinds '+nf(v.blind/2)+'/'+nf(v.blind)+'</span><span>Mise 🪙 '+nf(v.mise)+'</span></div>'+
    '<div class="pk-table"><div class="pk-felt">'+seatAdv+
    '<div class="pk-mid"><div class="pk-pot">Pot <b>'+nf(v.pot+v.mise_tour+v.mise_adv)+'</b> 🪙</div><div class="pk-board">'+board+'</div>'+(msg?'<div class="pk-msg">'+msg+'</div>':'')+'</div>'+
    seatMe+'</div></div>'+
    '<div class="pk-timer'+(my?' me':'')+'"'+(fin||v.statut==='finie'?' style="visibility:hidden"':'')+'><i id="pkBar"></i></div>'+
    '<div class="pk-actions">'+act+'</div>';
  pkBar()}
function pkBar(){const b=$('#pkBar');if(!b||!pk.open)return;const l=Math.max(0,pk.left-(Date.now()-pk.leftAt)/1000);b.style.width=(l/30*100)+'%';b.classList.toggle('low',l<8)}
setInterval(pkBar,250);
async function pkAct(a){
  if(pk.busy||!pk.v)return;pk.busy=true;
  try{const r=await rpc('poker_action',{p_token:session.token,p_id:pk.id,p_act:a,p_montant:a==='raise'?pk.raise:null});if(r&&pk.open)pkSet(r)}
  catch(e){if(e.code==='session'){pkClose();logout(ERR.session)}else{toast(pkErr(e));pkTick()}}
  pk.busy=false}
async function pkQuit(){
  if(!pk.v||pk.v.statut==='finie'){pkClose();return}
  try{if(!window.confirm('Abandonner la partie ? '+pk.v.adv+' remportera toutes les pièces.'))return}catch(e){}
  try{await rpc('poker_quitter',{p_token:session.token,p_id:pk.id})}catch(e){}
  pkTick()}
setInterval(()=>{if(session&&document.visibilityState==='visible'&&!pk.watch)pkPoll()},8000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){pkPoll();if(pk.open)pkTick()}});
document.addEventListener('input',e=>{if(e.target.id==='pkSl'){pk.raise=+e.target.value;const b=$('#pkRaiseGo'),v=pk.v;if(b&&v)b.textContent=(pk.raise>=+e.target.max?'Tapis ':(v.mise_adv?'Relancer à ':'Miser '))+nf(pk.raise)}});


/* ---------- Amis et messages privés ---------- */
const AMI_ERR={session:ERR.session,joueur_inconnu:'Ce joueur n\'existe plus.',soi_meme:'Vous ne pouvez pas vous ajouter vous-même.',trop_demandes:'Trop de demandes en attente (30 maximum).',trop_amis:'Vous avez déjà 200 amis.',pas_de_demande:'Cette demande n\'existe plus.',pas_amis:'Vous n\'êtes plus amis.',vide:'Écrivez un message.',trop_long:'Message trop long (500 caractères maximum).',trop_vite:'Doucement, une seconde entre deux messages.'};
const amiOff=e=>/function|PGRST2|schema cache/i.test(e&&e.message||'');
function amiErr(e){if(e&&e.code==='session'){logout(ERR.session);return}toast(AMI_ERR[e&&e.code]||(amiOff(e)?'Les amis ne sont pas encore activés.':'Action impossible, réessayez.'))}
function profActions(){const a=profActions0(),st=ui.amiEtat;
  return a+(session&&st&&st!=='moi'&&st!=='invite'?'<div class="pf-act"><button class="poker" data-pkinv="'+esc(ui.profP)+'">🃏 Défier au poker</button></div>':'')}
function profActions0(){
  const st=ui.amiEtat;if(st==='moi'||st==='off'||st==='err'||st==null)return '';
  if(st==='invite')return '<div class="pf-act"><button class="go" data-amiadd="1">＋ Ajouter en ami</button></div>';
  if(st==='aucun')return '<div class="pf-act"><button class="go" data-amiadd="1">＋ Ajouter en ami</button></div>';
  if(st==='envoyee')return '<div class="pf-act"><button class="wait" disabled>⏳ Demande envoyée</button><button class="no" data-amidel="1">Annuler</button></div>';
  if(st==='recue')return '<div class="pf-act"><button class="go" data-amiok="1">✅ Accepter la demande</button><button class="no" data-amino="1">Refuser</button></div>';
  return '<div class="pf-act"><button class="go" data-mpopen="'+esc(ui.profP)+'">💬 Message</button><button class="gift" data-gift="'+esc(ui.profP)+'">🪙 Envoyer pièces</button></div><div class="pf-act"><button class="no wide" data-amidel="1" title="Retirer des amis">Retirer des amis</button></div>';
}
function isMe(p){return !!(session&&p&&p.toLowerCase()===session.pseudo.toLowerCase())}
// Ma progression (son propre profil) : niveau et XP, badges obtenus et les plus proches (le détail est sur la page Progression)
function pfProg(){const I=lvInfo(state.xp),own=state.badges||[],s=state.stats||{},pct=x=>Math.max(0,Math.min(100,Math.round(x*100)));
  const P={bet1:[(state.bets||[]).length?1:0,1],win1:[s.won?1:0,1],win10:[s.won||0,10],win50:[s.won||0,50],streak7:[(state.streak&&state.streak.n)||0,7],lv10:[I.L,10],lv25:[I.L,25],rich:[s.earned||0,100000],friends3:[ui.filleuls||0,3]};
  const next=BADGES.filter(b=>!own.includes(b.id)).map(b=>({b,p:P[b.id],r:P[b.id]?Math.min(1,P[b.id][0]/P[b.id][1]):0})).sort((x,y)=>y.r-x.r).slice(0,4);
  const got=BADGES.filter(b=>own.includes(b.id));
  return '<div class="pf-sec pf-prog"><h4>🚀 Ma progression</h4>'+
    '<div class="pfg-lv"><div class="pfg-top"><b>⭐ Niveau '+I.L+'</b><small>'+nf(I.cur)+' / '+nf(I.need)+' XP</small></div><div class="pfg-bar"><i style="width:'+pct(I.cur/I.need)+'%"></i></div>'+
    '<p>Encore <b>'+nf(I.need-I.cur)+' XP</b> pour le niveau '+(I.L+1)+' · récompense : <b>'+rwTxt(lvRw(I.L+1))+'</b></p></div>'+
    '<div class="pfg-bh"><b>🏅 Badges</b><small>'+got.length+' / '+BADGES.length+'</small></div>'+
    (got.length?'<div class="pf-bd">'+got.map(b=>'<span title="'+esc(b.n+' : '+b.d)+'">'+b.ic+'</span>').join('')+'</div>':'')+
    (next.length?'<div class="pfg-next">'+next.map(x=>'<div><i>'+x.b.ic+'</i><span><b>'+esc(x.b.n)+'</b><small>'+esc(x.b.d)+(x.p&&x.p[1]>1?' · '+nf(Math.min(x.p[0],x.p[1]))+' / '+nf(x.p[1]):'')+'</small>'+(x.p&&x.p[1]>1?'<em class="pfg-bar s"><i style="width:'+pct(x.r)+'%"></i></em>':'')+'</span></div>').join('')+'</div>':'')+'<button class="pfg-go" data-pfprog="1">Missions, badges et XP ›</button></div>'}
// Profil de pronostiqueur (tous les profils) : calculé par le serveur à partir des paris terminés du joueur
function pfPro(P){if(!P||!P.n)return'';const pc=(a,b)=>b?Math.round(a/b*100)+' %':'–';
  const nm=k=>k==='combi'?'🧩 Combinés':(SPORTS[k]?SPORTS[k].ic+' '+SPORTS[k].name:esc(k));
  const S=Array.isArray(P.sports)?P.sports:[],d=P.w-(+P.e||0);
  const fl=P.n<5?'Encore trop peu de paris terminés pour juger son flair.':d>0.5?'Gagne plus souvent que ce que prévoyaient les cotes 👍':d<-0.5?'Gagne un peu moins souvent que ce que prévoyaient les cotes.':'Gagne à peu près aussi souvent que ce que prévoyaient les cotes.';
  const best=S.filter(x=>x.n>=5).map(x=>({...x,d:(x.w-(+x.e||0))/x.n})).sort((a,b)=>b.d-a.d)[0];
  return '<div class="pf-sec pf-pro"><h4>🧠 Profil de pronostiqueur</h4>'+
    '<div class="pp-k"><div><b>'+pc(P.w,P.n)+'</b><small>de réussite ('+P.w+' / '+P.n+')</small></div><div><b>'+nf(+P.e||0)+' → '+P.w+'</b><small>gagnés prévus par les cotes → gagnés</small></div><div><b>'+(P.cote?fo(Number(P.cote)):'–')+'</b><small>cote moyenne</small></div></div>'+
    '<p class="pf-note">'+fl+(best?' Spécialité : <b>'+nm(best.sp)+'</b> ('+pc(best.w,best.n)+' sur '+best.n+' paris).':'')+'</p>'+
    (S.length?'<div class="pp-s">'+S.map(x=>'<div class="'+(x.n<5?'few':'')+'"><span>'+nm(x.sp)+'</span><em class="pfg-bar s"><i style="width:'+Math.round(x.w/x.n*100)+'%"></i></em><b>'+pc(x.w,x.n)+'</b><small>'+x.n+' paris</small></div>').join('')+'</div>':'')+'</div>'}
function pfMine(){return '<div class="pf-mine"><div><i>🪙</i><b>'+nf(state.coins)+'</b><small>pièces aujourd\'hui</small></div><div><i>💎</i><b>'+nf(state.diamonds)+'</b><small>diamants à dépenser</small></div></div>'}
function pfMenu(p){if(!isMe(p))return '';
  const b=(k,ic,t,cl)=>'<button data-pfgo="'+k+'"'+(cl?' class="'+cl+'"':'')+'><i>'+ic+'</i><span>'+t+'</span><em>›</em></button>';
  return '<div class="pf-sec pf-menu"><h4>Mon compte</h4>'+b('boutique','🛍️','Boutique')+b('invite','🎁','Inviter des amis')+b('prog','🎯','Progression · missions · badges')+b('mails','✉️','E-mail et newsletter')+b('notifs','🔔','Notifications')+'<button data-lang="'+(window.PC_LANG==='en'?'fr':'en')+'"><i>🌍</i><span>'+(window.PC_LANG==='en'?'Langue : English → Français':'Langue : Français → English')+'</span><em>›</em></button>'+b('regles','📖','Règles du jeu')+b('tuto','🎓','Revoir le tutoriel')+b('bug','🐞','Signaler un bug')+b('guides','📚','Guides des paris')+b('legal','ℹ️','À propos · confidentialité · contact')+(isAdmin()?b('admin','🛡️','Admin · donner pièces et diamants')+b('stats','📊','Admin · statistiques')+b('bugs','🐞','Admin · bugs signalés')+b('signal','🚩','Admin · signalements'):'')+b('rtdiag','📡','Test du direct (appels)')+b('logout','🚪','Se déconnecter','out')+b('delacc','🗑️','Supprimer mon compte','out')+'</div>'}
function pfGo(k){ovBack();setTimeout(()=>{
  if(k==='logout'){notifUnlinkOnLogout(session&&session.token);ui.authMode='login';logout();return}
  if(k==='mails'){if(window.mailsProfil)mailsProfil();return}
  if(k==='notifs'){openNotifs();return}
  if(k==='tuto'){tutoOpen();return}
  if(k==='invite'){openInvite();return}
  if(k==='admin'){openAdmin();return}
  if(k==='bug'){openBug();return}
  if(k==='legal'){location.href='a-propos.html';return}
  if(k==='delacc'){openDelAcc();return}
  if(k==='guides'){location.href='guides.html';return}
  if(k==='bugs'){openBugs();return}
  if(k==='signal'){window.openSignalements&&openSignalements();return}
  if(k==='rtdiag'){window.rtDiag&&rtDiag();return}

  if(k==='stats'){openStats();return}
  ui.tab=k;renderHeader();renderView();toTop()},120)}
/* Signaler un bug */
const BUG_ERR={trop_court:'Décris le problème en quelques mots.',trop_de_bugs:'Tu as déjà envoyé 10 signalements aujourd\'hui. Merci !',session:ERR.session};
let bugBusy=false;
function openBug(){
  if(!session)return;
  popup('<div class="pop-ic big">🐞</div><h3>Signaler un bug</h3><p>Explique ce qui ne marche pas : sur quelle page, ce que tu as fait, ce qui s\'est passé. L\'équipe PronoClub le reçoit directement.</p>'+
    '<textarea id="bugT" class="bug-in" maxlength="1500" rows="5" placeholder="Ex : quand j\'ouvre la roulette, le bouton Lancer ne marche pas"></textarea>'+
    '<div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="bugGo">Envoyer</button><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>');
  setTimeout(()=>{const t=$('#bugT');if(t)t.focus()},50)}
function openDelAcc(){
  if(!session)return;
  popup('<div class="pop-ic big">🗑️</div><h3>Supprimer mon compte</h3><p>Ton compte <b>'+esc(session.pseudo)+'</b> sera <b>supprimé définitivement</b> : pièces, diamants, paris, objets, amis, messages et classements. <b>On ne pourra pas le récupérer.</b></p>'+
    '<input id="delPw" class="bug-in" type="password" autocomplete="current-password" placeholder="Ton mot de passe pour confirmer" style="min-height:0;height:48px">'+
    '<label style="display:flex;gap:8px;align-items:flex-start;text-align:left;font-size:14px;margin:10px 0"><input type="checkbox" id="delOk" style="margin-top:3px"> Je comprends que mon compte et toutes mes données seront supprimés pour toujours.</label>'+
    '<div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="delGo" style="background:#d1001f">Supprimer définitivement</button><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>')}
let delBusy=false;
async function delGo(btn){
  if(delBusy)return;const pw=(($('#delPw')||{}).value||''),ok=($('#delOk')||{}).checked,er=$('#giftErr');
  if(!pw){er.textContent='Écris ton mot de passe pour confirmer.';return}
  if(!ok){er.textContent='Coche la case pour confirmer.';return}
  delBusy=true;btn.disabled=true;btn.textContent='Suppression…';
  try{await rpc('compte_supprimer',{p_token:session.token,p_mdp:pw});closePop();
    try{localStorage.removeItem('pronoclub_state_'+session.pseudo.toLowerCase())}catch(e){}
    logout();setTimeout(()=>{try{closePop()}catch(e){}celebrate('👋','Compte supprimé','Ton compte et toutes tes données ont été supprimés. Tu peux toujours jouer sans compte ou en créer un nouveau.')},300)}
  catch(e){er.textContent=e.code==='mdp'?'Mot de passe incorrect.':e.code==='admin'?'Le compte administrateur ne peut pas être supprimé ici.':e.code==='session'?'Session expirée, reconnecte-toi.':/compte_supprimer|function/.test(e.message||'')?'La suppression n\'est pas encore activée.':'Suppression impossible, réessaie.';btn.disabled=false;btn.textContent='Supprimer définitivement'}
  delBusy=false}
async function bugGo(btn){
  if(bugBusy)return;const t=(($('#bugT')||{}).value||'').trim(),er=$('#giftErr');
  if(t.length<5){er.textContent=BUG_ERR.trop_court;return}
  bugBusy=true;btn.disabled=true;btn.textContent='Envoi…';
  const info={app:(document.querySelector('meta[name=pc-v]')||{}).content||'',page:ui.tab+(ui.social?'/'+ui.social:''),ua:navigator.userAgent.slice(0,200),w:innerWidth+'x'+innerHeight,coins:state.coins,dia:state.diamonds};
  try{await rpc('bug_signaler',{p_token:session.token,p_texte:t,p_info:info});closePop();celebrate('🙏','Merci !','Ton signalement a bien été envoyé. On s\'en occupe au plus vite.')}
  catch(e){if(e.code==='session'){closePop();logout(ERR.session)}else{er.textContent=BUG_ERR[e.code]||(/bug_signaler|function/.test(e.message||'')?'Le signalement n\'est pas encore activé.':'Envoi impossible, réessaie.');btn.disabled=false;btn.textContent='Envoyer'}}
  bugBusy=false}
async function openStats(){
  if(!session)return;
  popup('<div class="pop-ic big">📊</div><h3>Tableau de bord</h3><div id="stL" class="st-w">'+skel('rows',4)+'</div><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Fermer</button></div>');
  const [S,T]=await Promise.all([rpc('admin_stats',{p_token:session.token}).catch(e=>({__err:e})),rpc('admin_tableau',{p_token:session.token}).catch(()=>null)]);
  const L=$('#stL');if(!L)return;
  if(!S||S.__err){const e=S&&S.__err;L.innerHTML='<p>'+(e&&e.code==='pas_admin'?ADM_ERR.pas_admin:e&&/admin_stats|function/.test(e.message||'')?'Les statistiques ne sont pas encore activées dans Supabase.':'Impossible de charger.')+'</p>';return}
  const r=S,t=(ic,v,lb)=>'<div class="st-t"><i>'+ic+'</i><b>'+nf(v||0)+'</b><span>'+lb+'</span></div>';
  const D=r.days||[];
  const ch=(k,lb,col)=>{const mx=Math.max(1,...D.map(x=>x[k]||0));
    return '<div class="st-c"><h4>'+lb+' <small>(14 jours)</small></h4><div class="st-b">'+D.map(x=>{const v=x[k]||0,d=new Date(x.d+'T12:00:00');
      return '<div class="st-bi" title="'+d.getDate()+' '+MOIS[d.getMonth()]+' : '+v+'"><em>'+(v||'')+'</em><i style="height:'+Math.max(v?6:2,Math.round(v/mx*100))+'%;background:'+col+'"></i><small>'+d.getDate()+'</small></div>'}).join('')+'</div></div>'};
  const A=T&&T.actifs||{jour:r.act_today,semaine:r.act7,mois:r.act30};
  L.innerHTML=(T?statsPilotage(T):'')+
    '<h4 class="st-h">🟢 Joueurs actifs</h4><div class="st-g">'+t('🟢',A.jour,'actifs aujourd\'hui')+t('📅',A.semaine,'actifs sur 7 jours')+t('🗓️',A.mois,'actifs sur 30 jours')+
    t('👥',r.total,'comptes au total')+t('👤',r.new_today,'nouveaux comptes aujourd\'hui')+t('➕',r.new7,'nouveaux sur 7 jours')+
    t('🎟️',r.bets_today,'paris placés aujourd\'hui')+t('🎯',r.bets7,'paris sur 7 jours')+'</div>'+
    ch('actifs','🟢 Joueurs actifs par jour','linear-gradient(180deg,#2ecc71,#16a34a)')+ch('paris','🎟️ Paris placés par jour','linear-gradient(180deg,#ff4f8b,#e5126b)')+ch('nouveaux','👤 Nouveaux comptes par jour','linear-gradient(180deg,#8b5cf6,#6a2cf5)')+
    '<p class="st-n">Seuls les joueurs <b>avec un compte</b> sont comptés, sans le compte administrateur. Depuis le 24 décembre, un joueur compte comme actif seulement quand son appli enregistre une partie ; avant, le règlement automatique des paris par le serveur comptait aussi, donc les chiffres plus anciens sont un peu trop hauts.</p>'}
// Tableau de bord : entonnoir, cohortes, anti-triche, santé du serveur (fonction admin_tableau)
function statsPilotage(T){
  const pc=(a,b)=>b?Math.round(a/b*100)+' %':'—',E=T.entonnoir||{},H=T.sante||{},X=T.triche||{};
  const fr=(lb,v,base,sub)=>{const w=base?Math.max(4,Math.round(v/base*100)):0;
    return '<div class="st-fr"><div class="st-fl"><span>'+lb+'</span><b>'+nf(v||0)+(sub?' <small>'+sub+'</small>':'')+'</b></div><div class="st-fb"><i style="width:'+w+'%"></i></div></div>'};
  const z=n=>String(n).padStart(2,'0'),dd=s=>{const d=new Date(s+'T12:00:00');return z(d.getDate())+'/'+z(d.getMonth()+1)};
  const ago=s=>{if(!s)return 'jamais';const m=Math.round((Date.now()-Date.parse(s))/6e4);return m<60?'il y a '+m+' min':m<1440?'il y a '+Math.round(m/60)+' h':'il y a '+Math.round(m/1440)+' j'};
  const W=(T.semaines||[]).slice(0,6);
  let h='<h4 class="st-h">🎯 Entonnoir des nouveaux joueurs <small>(inscrits des 30 derniers jours)</small></h4><div class="st-f">'+
    fr('Inscrits',E.inscrits,E.inscrits)+
    fr('Ont placé au moins un pari',E.ont_parie,E.inscrits,pc(E.ont_parie,E.inscrits))+
    fr('Revenus un autre jour',E.j1,E.elig1,pc(E.j1,E.elig1)+' de '+nf(E.elig1||0))+
    fr('Revenus 7 jours ou plus après',E.j7,E.elig7,pc(E.j7,E.elig7)+' de '+nf(E.elig7||0))+'</div>';
  if(W.length)h+='<h4 class="st-h">📅 Par semaine d\'inscription</h4><div class="st-tw"><table class="st-tb"><tr><th>Semaine du</th><th>Inscrits</th><th>1er pari</th><th>Revenus</th><th>Après 7 j</th></tr>'+
    W.map(w=>'<tr><td>'+dd(w.lundi)+'</td><td>'+w.inscrits+'</td><td>'+pc(w.ont_parie,w.inscrits)+'</td><td>'+(w.elig1?pc(w.j1,w.elig1):'—')+'</td><td>'+(w.elig7?pc(w.j7,w.elig7):'—')+'</td></tr>').join('')+'</table></div>'+
    '<p class="st-n">Compare les semaines entre elles pour voir si un changement marche. « — » : trop tôt pour le savoir.</p>';
  const L=X.liste||[];
  h+='<h4 class="st-h">🛡️ Contrôle anti-triche <small>(7 jours)</small></h4><div class="st-g">'+
    '<div class="st-t"><i>🚩</i><b>'+nf(X.n7||0)+'</b><span>sauvegardes corrigées</span></div><div class="st-t"><i>✂️</i><b>'+nf(X.retire7||0)+'</b><span>💎 retirés du classement</span></div></div>'+
    (L.length?'<div class="st-tw"><table class="st-tb"><tr><th>Quand</th><th>Joueur</th><th>Demandé</th><th>Accepté</th><th>Raison</th></tr>'+L.map(x=>{const d=new Date(x.le);
      return '<tr><td>'+z(d.getDate())+'/'+z(d.getMonth()+1)+' '+hhmm(d.getTime())+'</td><td>'+esc(x.pseudo||'?')+'</td><td>'+nf(Math.round(x.demande||0))+'</td><td>'+nf(Math.round(x.accepte||0))+'</td><td>'+esc(TRI_R(x.raisons))+'</td></tr>'}).join('')+'</table></div>':'<p class="st-n">Aucune correction pour le moment.</p>');
  const ok=(b,txt)=>'<div class="st-s '+(b?'ok':'ko')+'"><i>'+(b?'✅':'⚠️')+'</i><span>'+txt+'</span></div>';
  const pm=H.programme_maj?(Date.now()-Date.parse(H.programme_maj))/36e5:99;
  h+='<h4 class="st-h">🩺 Santé du serveur</h4>'+
    ok(pm<3,'Programme des matchs mis à jour '+ago(H.programme_maj))+
    ok((H.matchs_aujourdhui||0)>0,nf(H.matchs_aujourdhui||0)+' matchs au programme aujourd\'hui')+
    ok(!H.paris_bloques,H.paris_bloques?nf(H.paris_bloques)+' paris encore en attente alors que le match est fini depuis plus de 6 h':'Aucun pari bloqué : les paris terminés sont bien réglés')+
    ok(!H.bugs_non_lus,H.bugs_non_lus?nf(H.bugs_non_lus)+' bug(s) signalé(s) non lu(s)':'Aucun bug non lu')+
    ok(!H.signalements,H.signalements?nf(H.signalements)+' signalement(s) à traiter':'Aucun signalement à traiter');
  return h}
const TRI_RS={gain:'gain trop élevé',cote:'cote impossible',cote_serveur:'cote plus haute que celle du match',resultat:'résultat faux',apres_coup_envoi:'pari après le coup d\'envoi',vu_apres_coup_envoi:'pari ajouté après le coup d\'envoi',jamais_vu:'pari jamais vu avant'};
function TRI_R(s){return s?String(s).split(', ').map(k=>TRI_RS[k]||k).join(', '):'score modifié sans pari'}
async function openBugs(){
  if(!session)return;
  popup('<div class="pop-ic big">🐞</div><h3>Bugs signalés</h3><div id="bugL" class="bug-l">'+skel('rows',3)+'</div><div class="pop-btns"><button class="pbtn ghost2" data-popclose="1">Fermer</button></div>');
  let r;try{r=await rpc('admin_bugs',{p_token:session.token})}catch(e){const L=$('#bugL');if(L)L.innerHTML='<p>'+(/admin_bugs|function/.test(e.message||'')?'Les signalements ne sont pas encore activés dans Supabase.':'Impossible de charger.')+'</p>';return}
  const L=$('#bugL');if(!L)return;
  L.innerHTML=!r||!r.length?'<p>Aucun bug signalé pour le moment 🎉</p>':r.map(b=>{const d=new Date(b.ts);
    return '<div class="bug-i'+(b.lu?'':' new')+'" id="bug'+b.id+'"><div class="bug-h"><b>'+esc(b.pseudo||'?')+'</b><small>'+d.getDate()+' '+MOIS[d.getMonth()]+' · '+hhmm(b.ts)+(b.info&&b.info.page?' · '+esc(b.info.page):'')+'</small><button class="bug-x" data-bugdel="'+b.id+'" title="Supprimer (réglé)">✓ Réglé</button></div><p>'+esc(b.texte).replace(/\n/g,'<br>')+'</p></div>'}).join('')}
async function bugDel(id,btn){btn.disabled=true;try{await rpc('admin_bug_suppr',{p_token:session.token,p_id:+id});const el=$('#bug'+id);if(el)el.remove()}catch(e){btn.disabled=false;toast('Suppression impossible')}}
/* Admin : donner des pièces */
function isAdmin(){return !!session&&((state.owned||[]).includes('t_admin')||state.title==='Administrateur')}
const ADM_ERR={pas_admin:'Ce compte n\'est pas administrateur.',montant:'Montant entre 1 et 10 000 000.',aucun:'Écris au moins un pseudo.',trop:'50 joueurs maximum à la fois.'};
let admBusy=false,admT=null;
function admList(){const v=($('#admP')&&$('#admP').value)||'';return v.split(/[\s,;]+/).map(x=>x.trim()).filter(Boolean)}
function openAdmin(){
  if(!session)return;
  ui.admT=ui.admT==='d'?'d':'c';
  popup('<div class="pop-ic big">🛡️</div><h3>Faire un cadeau</h3><div class="seg adm-t"><button data-admt="c" class="'+(ui.admT==='c'?'on':'')+'">🪙 Pièces</button><button data-admt="d" class="'+(ui.admT==='d'?'on':'')+'">💎 Diamants</button></div><p>Écris un ou plusieurs pseudos (séparés par un espace ou une virgule). Les joueurs reçoivent le cadeau automatiquement, même si l\'appli est ouverte.</p>'+
    '<input id="admP" class="gift-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Pseudos, ex : mtt78 abd">'+
    '<div class="adm-sug" id="admSug"></div>'+
    '<div class="gift-q">'+[1000,5000,10000,25000,100000].map(v=>'<button data-giftq="'+v+'">'+(v>=1e6?(v/1e6)+'M':v>=1000?(v/1000)+'K':v)+'</button>').join('')+'</div>'+
    '<input id="giftN" class="gift-in" type="number" inputmode="numeric" min="1" placeholder="Nombre de '+(ui.admT==='d'?'diamants':'pièces')+'">'+
    '<div class="gift-err" id="giftErr"></div><div id="admRes"></div>'+
    '<div class="pop-btns"><button class="pbtn" id="admGo">Donner</button><button class="pbtn ghost2" data-popclose="1">Fermer</button></div>');
  const i=$('#admP');if(i){i.addEventListener('input',()=>{clearTimeout(admT);admT=setTimeout(admSuggest,250)});setTimeout(()=>i.focus(),50)}}
async function admSuggest(){const S=$('#admSug');if(!S)return;const L=admList(),q=(($('#admP').value||'').match(/[^\s,;]*$/)||[''])[0];
  if(!q){S.innerHTML='';return}
  try{const r=await rpc('admin_chercher',{p_token:session.token,p_q:q});
    S.innerHTML=(r||[]).filter(x=>!L.slice(0,-1).some(y=>y.toLowerCase()===x.pseudo.toLowerCase())).map(x=>'<button data-admadd="'+esc(x.pseudo)+'">'+esc(x.pseudo)+' <small>'+nf(x.pieces)+' 🪙</small></button>').join('')}
  catch(e){S.innerHTML=''}}
function admAdd(p){const i=$('#admP');if(!i)return;const L=admList();L.pop();L.push(p);i.value=L.join(' ')+' ';$('#admSug').innerHTML='';i.focus()}
async function admGo(btn){
  if(admBusy)return;const er=$('#giftErr'),R=$('#admRes'),L=admList(),n=Math.floor(+($('#giftN')&&$('#giftN').value)||0);
  er.textContent='';R.innerHTML='';
  if(!L.length){er.textContent=ADM_ERR.aucun;return}
  const dia=ui.admT==='d';if(n<1){er.textContent='Choisis le nombre de '+(dia?'diamants':'pièces')+'.';return}
  admBusy=true;btn.disabled=true;btn.textContent='Envoi…';
  try{const r=await rpc('admin_donner',{p_token:session.token,p_pseudos:L,p_montant:n,p_type:dia?'d':'c'});
    const ok=r.ok||[],ko=r.inconnus||[];
    R.innerHTML=(ok.length?'<p class="adm-ok">✅ <b>'+nf(n)+(dia?' diamants 💎':' pièces 🪙')+'</b> donné'+(dia?'s':'es')+' à : <b>'+ok.map(esc).join(', ')+'</b></p>':'')+(ko.length?'<p class="adm-ko">❌ Pseudo introuvable : <b>'+ko.map(esc).join(', ')+'</b></p>':'');
    if(ok.length){$('#admP').value='';bjSnd('win')}
    if(ok.some(x=>x.toLowerCase()===session.pseudo.toLowerCase()))setTimeout(claimGifts,400)}
  catch(e){if(e.code==='session'){closePop();logout(ERR.session)}else er.textContent=ADM_ERR[e.code]||(/admin_donner|function/.test(e.message||'')?'La page admin n\'est pas encore activée dans Supabase.':'Envoi impossible, réessaie.')}
  admBusy=false;btn.disabled=false;btn.textContent='Donner'}
/* Envoyer des pièces à un ami */
const GIFT_ERR={session:ERR.session,pas_amis:'Vous devez être amis pour envoyer des pièces.',montant_min:'10 pièces minimum.',pas_assez:'Vous n\'avez pas assez de pièces.',plafond:'Limite atteinte : 5 000 pièces envoyées maximum par jour.',resync:'Rechargez l\'appli puis réessayez.',soi_meme:'Impossible de s\'envoyer des pièces.',joueur_inconnu:'Ce joueur n\'existe plus.'};
let giftBusy=false;
function openGift(p){
  if(!session){ui.authMode='login';openAuth();return}
  const c=state.coins,q=[100,250,500,1000].filter(v=>v<=c);
  popup('<div class="pop-ic big">🪙</div><h3>Envoyer des pièces à '+esc(p)+'</h3><p>Vous avez <b>'+nf(c)+' pièces</b> aujourd\'hui. Les pièces envoyées sont retirées de votre compte.</p>'+
    '<div class="gift-q">'+q.map(v=>'<button data-giftq="'+v+'">'+nf(v)+'</button>').join('')+(c>=10?'<button data-giftq="'+c+'">Max</button>':'')+'</div>'+
    '<input id="giftN" class="gift-in" type="number" inputmode="numeric" min="10" step="10" max="'+c+'" placeholder="Nombre de pièces">'+
    '<div class="gift-err" id="giftErr"></div><div class="pop-btns"><button class="pbtn" id="giftSend" data-to="'+esc(p)+'"'+(c<10?' disabled':'')+'>Envoyer</button><button class="pbtn ghost2" data-popclose="1">Annuler</button></div>'+
    '<p style="font-size:12px;margin-top:10px;color:var(--muted)">10 pièces minimum</p>')}
async function sendGift(btn){
  if(giftBusy)return;const p=btn.dataset.to,inp=$('#giftN'),er=$('#giftErr'),n=Math.floor(+(inp&&inp.value)||0);
  if(n<10){er.textContent='Choisissez au moins 10 pièces.';return}
  if(n>state.coins){er.textContent='Vous n\'avez que '+nf(state.coins)+' pièces.';return}
  giftBusy=true;btn.disabled=true;btn.textContent='Envoi…';er.textContent='';
  try{clearTimeout(saveTimer);state.updated=Date.now();await rpc('sauver',{p_token:session.token,p_etat:state});
    const r=await rpc('pieces_envoyer',{p_token:session.token,p_pseudo:p,p_montant:n});
    state.coins=r&&typeof r.pieces==='number'?r.pieces:Math.max(0,state.coins-n);track('gift');save();renderAll();closePop();
    celebrate('🪙','Pièces envoyées','<b>'+nf(n)+' pièces</b> envoyées à <b>'+esc(p)+'</b>. Il les recevra dès qu\'il ouvrira l\'appli.')}
  catch(e){if(e.code==='session'){closePop();logout(ERR.session)}else{er.textContent=GIFT_ERR[e.code]||(amiOff(e)?'L\'envoi de pièces n\'est pas encore activé.':'Envoi impossible, réessayez.');btn.disabled=false;btn.textContent='Envoyer'}}
  giftBusy=false}
let giftClaiming=false;
async function claimGifts(){
  if(!session||!synced||giftClaiming)return;giftClaiming=true;
  try{const r=await rpc('pieces_recevoir',{p_token:session.token});
    if(Array.isArray(r)&&r.length){const tc=r.filter(x=>!x.dia).reduce((a,x)=>a+(x.montant||0),0),td=r.filter(x=>x.dia).reduce((a,x)=>a+(x.montant||0),0);
      state.coins+=tc;state.diamonds+=td;save();clearTimeout(saveTimer);pushRemote();renderAll();
      celebrate(td&&!tc?'💎':'🎁',td&&!tc?'Vous avez reçu des diamants':tc&&!td?'Vous avez reçu des pièces':'Vous avez reçu un cadeau',r.map(x=>'<b>'+esc(x.de)+'</b> vous a envoyé <b>'+nf(x.montant)+(x.dia?' diamants 💎':' pièces 🪙')+'</b>').join('<br>')+(tc?'<br><br>Les pièces sont ajoutées à vos pièces.':''))}}
  catch(e){}
  giftClaiming=false;claimWeek()}
async function amiAction(kind,pseudo,btn){
  if(!session){if(mp.open)closeMp();if(profOpen)closeProfil();ui.authMode='signup';openAuth('Créez un compte pour ajouter des amis.');return}
  if(kind==='del'){const ami=ui.amiEtat==='amis'||(ui.amis||[]).some(a=>a.pseudo.toLowerCase()===pseudo.toLowerCase()&&a.statut==='amis');
    if(ami){try{if(!window.confirm('Retirer '+pseudo+' de vos amis ? Vos messages ne seront plus accessibles.'))return}catch(e){}}}
  if(btn)btn.disabled=true;
  try{
    const r=kind==='add'?await rpc('ami_demander',{p_token:session.token,p_pseudo:pseudo}):
            kind==='del'?await rpc('ami_retirer',{p_token:session.token,p_pseudo:pseudo}):
            await rpc('ami_repondre',{p_token:session.token,p_pseudo:pseudo,p_ok:kind==='ok'});
    if(profOpen&&ui.profP&&ui.profP.toLowerCase()===pseudo.toLowerCase()){ui.amiEtat=r;const el=$('#pfAct');if(el)el.innerHTML=profActions()}
    if(r==='amis')track('friend');
    toast(r==='amis'?'🤝 Vous êtes maintenant amis avec '+pseudo+' !':r==='envoyee'?'📨 Demande envoyée à '+pseudo:kind==='no'?'Demande refusée':kind==='del'?'C\'est fait':'');
    await loadAmis();
    PSQ.cache={};if(ui.amiQ&&document.getElementById('amiRes'))amiSearch(ui.amiQ);
  }catch(e){amiErr(e);if(btn)btn.disabled=false}
}
async function loadAmis(){
  if(!session){ui.amis=null;updateAmiBadge();return}
  try{ui.amis=await rpc('mes_amis',{p_token:session.token})||[]}catch(e){if(e.code==='session'){logout(ERR.session);return}ui.amis=amiOff(e)?'off':(Array.isArray(ui.amis)?ui.amis:'err')}
  updateAmiBadge();
  if(ui.mpStart&&Array.isArray(ui.amis)){const w=ui.mpStart.toLowerCase();ui.mpStart=null;const a=ui.amis.find(x=>x.pseudo.toLowerCase()===w&&x.statut==='amis');if(a)openMp(a.pseudo)}
  if(ui.tab==='chat'&&ui.social==='amis'&&!document.querySelector('#view input:focus'))renderView();
}
function amiCount(){const A=ui.amis;if(!Array.isArray(A))return 0;return A.filter(a=>a.statut==='recue').length+A.reduce((n,a)=>n+(a.statut==='amis'?a.non_lus||0:0),0)}
function updateAmiBadge(){const n=amiCount(),b=document.getElementById('amiBadge');if(b){b.textContent=n>9?'9+':n;b.style.display=n?'':'none'}}
setInterval(()=>{if(session&&document.visibilityState==='visible'){if(!mp.open)loadAmis();claimGifts()}},30000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')claimGifts()});
function amiRow(a){
  const who='<button class="am-who" data-prof="'+esc(a.pseudo)+'">'+pav(a.pseudo,a.deco)+'<span><b>'+pname(a.pseudo,a.deco)+'</b><small>';
  if(a.statut==='recue')return '<div class="am-row">'+who+'veut être votre ami</small></span></button><button class="ok" data-amiok="'+esc(a.pseudo)+'">Accepter</button><button class="ko" data-amino="'+esc(a.pseudo)+'">Refuser</button></div>';
  if(a.statut==='envoyee')return '<div class="am-row">'+who+'demande envoyée</small></span></button><button class="ko" data-amidel="'+esc(a.pseudo)+'">Annuler</button></div>';
  return '<div class="am-row">'+who+nf(a.diamants||0)+' 💎'+(a.dernier?' · '+chatTime(a.dernier):'')+'</small></span></button><button class="msg" data-mpopen="'+esc(a.pseudo)+'">💬 Message'+(a.non_lus?'<span class="am-nl">'+(a.non_lus>9?'9+':a.non_lus)+'</span>':'')+'</button></div>';
}
function renderAmis(){
  const hero=pageHero('ph-league','🤝','Mes amis','Cherchez un joueur par son pseudo ou touchez un pseudo dans le classement, puis discutez en privé.');
  if(!session)return hero+'<div class="lg-forms"><p style="margin:0;color:var(--muted)">Connectez-vous pour ajouter des amis et discuter en privé.</p><button class="btn" data-auth="signup">Créer mon compte</button></div>';
  const A=ui.amis;
  if(A==null){loadAmis();return hero+skel('rows',5)}
  if(A==='off')return hero+'<div class="empty">Les amis ne sont pas encore activés.<br><small>Il faut ajouter la partie « amis » dans Supabase.</small></div>';
  if(A==='err')return hero+'<div class="empty">Impossible de charger vos amis pour le moment.</div>';
  const rec=A.filter(a=>a.statut==='recue'),ok=A.filter(a=>a.statut==='amis'),env=A.filter(a=>a.statut==='envoyee');
  let h=hero+amiSearchHtml();if(ui.amiQ)setTimeout(()=>amiSearch(ui.amiQ),0);
  if(rec.length)h+='<h3 class="day">Demandes reçues ('+rec.length+')</h3><div class="am-list">'+rec.map(amiRow).join('')+'</div>';
  h+='<h3 class="day">Amis ('+ok.length+')</h3>'+(ok.length?'<div class="am-list">'+ok.map(amiRow).join('')+'</div>':'<div class="am-hint">👋 Pas encore d\'amis.<br>Cherchez un pseudo juste au-dessus, ou allez dans le <b>Classement</b> et touchez un pseudo.<br><button class="btn" data-social="board" style="margin-top:12px">Voir le classement</button></div>');
  if(env.length)h+='<h3 class="day">Demandes envoyées</h3><div class="am-list">'+env.map(amiRow).join('')+'</div>';
  if(ui.duels===undefined){ui.duels=null;setTimeout(()=>loadDuels(),0)}
  return duelsHtml()+h;
}
function mpDay(t){const k=dkey(new Date(t));return k===today()?'Aujourd\'hui':k===addDays(today(),-1)?'Hier':new Date(t).toLocaleDateString((window.PC_LOC||'fr-FR'),{weekday:'long',day:'numeric',month:'long'})}
function mpListHtml(){
  if(mp.state==='loading'&&!mp.msgs.length)return skel('chat',5);
  if(mp.state==='pas_amis')return '<div class="mp-lock">🔒 Vous n\'êtes plus amis avec '+esc(mp.p)+'.<br>Les messages privés sont réservés aux amis.</div>';
  if(!mp.msgs.length)return '<div class="mp-lock">🔒 Conversation privée : seuls vous et '+esc(mp.p)+' la voyez.<br>Dites bonjour 👋</div>';
  let d=null;return mp.msgs.map(m=>{const k=dkey(new Date(m.cree_le)),sep=k!==d?'<div class="mp-day">'+mpDay(m.cree_le)+'</div>':'';d=k;
    return sep+'<div class="mp-m'+(m.moi?' me':'')+(m.photo?' ph':'')+'" data-mid="'+m.id+'"><div class="cb">'+(m.photo&&window.mpPhoto?mpPhoto(m):window.mpText?mpText(m):'<div class="ct">'+esc(m.texte)+'</div>')+'<small>'+hhmm(m.cree_le)+'</small></div></div>'}).join('')+(mp.state==='err'?'<div class="mp-day">Connexion perdue, nouvelle tentative…</div>':'');
}
function mpRender(stick){const el=$('#mpList');if(!el)return;const atB=stick||el.scrollHeight-el.scrollTop-el.clientHeight<80;el.innerHTML=mpListHtml();if(atB)el.scrollTop=el.scrollHeight}
async function mpPoll(){
  const seq=mp.seq;
  try{const r=await rpc('mp_lire',{p_token:session.token,p_pseudo:mp.p,p_apres:mp.last});if(seq!==mp.seq||!mp.open)return;
    mp.state='ok';if(Array.isArray(r)&&r.length){const ids=new Set(mp.msgs.map(x=>x.id));mp.msgs=mp.msgs.concat(r.filter(x=>!ids.has(x.id))).slice(-300);mp.last=r[r.length-1].id;mpRender()}else if(mp.first){mpRender(true)}
    mp.first=false;
  }catch(e){if(seq!==mp.seq)return;if(e.code==='session'){closeMp();logout(ERR.session);return}mp.state=e.code==='pas_amis'?'pas_amis':'err';mpRender()}
}
function mpSchedule(){clearTimeout(mp.timer);if(!mp.open)return;mp.timer=setTimeout(async()=>{await mpPoll();mpSchedule()},document.visibilityState==='visible'?3500:30000)}
function openMp(p){
  if(!session){ui.authMode='login';openAuth();return}
  const a=Array.isArray(ui.amis)?ui.amis.find(x=>x.pseudo.toLowerCase()===p.toLowerCase()):null;
  mp.seq++;mp.p=a?a.pseudo:p;mp.deco=a?a.deco:null;mp.msgs=[];mp.last=0;mp.state='loading';mp.first=true;
  const V=$('#mpView');
  V.innerHTML='<div class="mp-h"><button class="pf-back" data-ovback="1" aria-label="Retour">←</button><button class="mp-who" data-prof="'+esc(mp.p)+'">'+pav(mp.p,mp.deco)+'<span><b>'+pname(mp.p,mp.deco)+'</b><small>🔒 Conversation privée · voir le profil</small></span></button></div>'+
    '<div class="mp-list" id="mpList"></div><div class="mp-err" id="mpErr"></div><form class="mp-f" id="mpForm" autocomplete="off"><input id="mpIn" maxlength="500" placeholder="Message à '+esc(mp.p)+'…" enterkeyhint="send"><button type="submit" aria-label="Envoyer">➤</button></form>';
  if(!mp.open){mp.open=true;V.classList.add('open');ovLock();ovPush('mp')}
  mpRender(true);mpPoll().then(()=>{mpSchedule();loadAmis()});
}
function closeMp(){if(!mp.open)return;mp.open=false;mp.seq++;clearTimeout(mp.timer);$('#mpView').classList.remove('open');ovLock();loadAmis()}
document.addEventListener('visibilitychange',()=>{if(mp.open&&document.visibilityState==='visible'){mpPoll();mpSchedule()}});
document.addEventListener('submit',async e=>{
  if(e.target.id!=='mpForm')return;e.preventDefault();
  const inp=$('#mpIn'),txt=inp.value.trim(),er=$('#mpErr');if(!txt||mp.sending||!session)return;
  mp.sending=true;er.textContent='';
  try{const m=await rpc('mp_envoyer',{p_token:session.token,p_pseudo:mp.p,p_texte:txt});try{window.rtPing&&rtPing('pc-mp-'+String(mp.p).toLowerCase(),{from:session.pseudo})}catch(_){}inp.value='';
    if(m&&!mp.msgs.some(x=>x.id===m.id)){mp.msgs.push(m)}mpRender(true);mpPoll();
  }catch(err){if(err.code==='session'){closeMp();logout(ERR.session)}else{er.textContent=AMI_ERR[err.code]||'Envoi impossible, réessayez.';if(err.code==='pas_amis'){mp.state='pas_amis';mpRender()}}}
  mp.sending=false;inp.focus();
});

function boardSeg(season){if(ui.boardMode==='all')ui.boardMode=season?'rep':'week';const B=(k,l)=>'<button data-bmode="'+k+'" class="'+(ui.boardMode===k?'on':'')+'">'+l+'</button>';return '<div class="seg mini">'+(season?B('rep','🏅 Réputation'):'')+B('week','📅 Semaine')+(season?B('season','🗓️ Saison'):'')+'</div>'}
const REP_DIV={Bronze:'#CD8A4B',Argent:'#C3CAD6',Or:'#D9A441',Platine:'#6FD3CB',Diamant:'#8DB8FF'};
function repBadge(rp){return '<span class="rep-div" style="--dv:'+(REP_DIV[rp.division]||'#D9A441')+'">'+esc(rp.division||'')+'</span>'}
function repRows(b){
  if(b==null)return skel('rows',8);
  if(b==='err'||!Array.isArray(b))return '<div class="empty">Impossible de charger le classement pour le moment.</div>';
  if(!b.length)return '<div class="empty">Personne n\'a encore de pronostic terminé.</div>';
  return '<div class="board">'+b.map((r,i)=>{const rp=r.rep||{},A=r.deco&&r.deco.adm,me=session&&r.pseudo.toLowerCase()===session.pseudo.toLowerCase();
    return '<div class="brow r'+(A?'x':i+1)+(me?' me':'')+'" data-prof="'+esc(r.pseudo)+'" role="button" tabindex="0" title="Voir le profil"><span class="rk">'+(A?'🛡️':i<3?['🥇','🥈','🥉'][i]:i+1)+'</span><span class="who">'+pav(r.pseudo,r.deco)+'<span class="wn"><span class="nm">'+pname(r.pseudo,r.deco,me?' <small>(vous)</small>':'')+'</span><small>'+esc(rp.titre||'')+' · Niv. '+(rp.niveau||1)+' · '+repBadge(rp)+'</small></span></span><span class="val"><b class="rep-sc">'+(rp.score||0)+'<i>/100</i></b><small>'+String(rp.taux??0).replace('.',',')+' % · '+nf(rp.nb||0)+' pronos</small></span></div>'}).join('')+'</div>';
}
function repCard(rp){if(!rp||rp.nb==null)return '';
  const c=rp.c||{},bar=(k,l,w)=>'<div class="rep-bar"><span>'+l+' <i>'+w+'</i></span><em><i style="width:'+(c[k]||0)+'%"></i></em><b>'+(c[k]||0)+'</b></div>';
  return '<div class="rep-card" style="--dv:'+(REP_DIV[rp.division]||'#D9A441')+'"><div class="rep-top"><div><b class="rep-t">'+esc(rp.titre||'')+'</b><small>Niveau '+(rp.niveau||1)+' · Division '+esc(rp.division||'')+'</small></div><div class="rep-ring" style="--p:'+(rp.score||0)+'"><b>'+(rp.score||0)+'</b><small>/100</small></div></div>'+
    '<div class="rep-k"><div><b>'+String(rp.taux??0).replace('.',',')+' %</b><small>Réussite</small></div><div><b>'+nf(rp.nb||0)+'</b><small>Pronostics</small></div><div><b>'+(rp.score||0)+'/100</b><small>Réputation</small></div></div>'+
    '<details class="rep-det"><summary>Détail de la note</summary>'+bar('reussite','Réussite','30 %')+bar('difficulte','Difficulté','20 %')+bar('forme','Forme 30 jours','20 %')+bar('regularite','Régularité','15 %')+bar('volume','Nombre de pronos','15 %')+
    '<p class="pf-note">Cote moyenne des pronos réussis : '+String(rp.cote_moy||'–').replace('.',',')+(rp.n30?' · 30 derniers jours : '+rp.n30+' pronos, '+String(rp.taux30??0).replace('.',',')+' % réussis':' · Aucun prono terminé ces 30 derniers jours')+'</p></details></div>'}
const WEEK_PRIZE=[200000,100000,60000];
function boardRows(b,mode,emptyMsg,prizes){
  if(b==null)return skel('rows',8);
  if(b==='err')return '<div class="empty">Impossible de charger le classement pour le moment.</div>';
  const key=mode==='week'?'hebdo':mode==='season'?'mensuel':'diamants';
  const adm=r=>r.deco&&r.deco.adm?1:0;const rows=b.slice().sort((x,y)=>adm(x)-adm(y)||(y[key]||0)-(x[key]||0)||(y.diamants||0)-(x.diamants||0));
  if(!rows.length)return '<div class="empty">'+(emptyMsg||'Personne au classement pour l\'instant.')+'</div>';
  return '<div class="board">'+rows.map((r,i)=>{const me=session&&r.pseudo.toLowerCase()===session.pseudo.toLowerCase();
    const A=adm(r);return '<div class="brow r'+(A?'x':i+1)+(me?' me':'')+'" data-prof="'+esc(r.pseudo)+'" role="button" tabindex="0" title="Voir le profil"><span class="rk">'+(A?'🛡️':i<3?['🥇','🥈','🥉'][i]:i+1)+'</span><span class="who">'+pav(r.pseudo,r.deco)+'<span class="wn"><span class="nm">'+pname(r.pseudo,r.deco,me?' <small>(vous)</small>':'')+'</span><small>'+r.gagnes+' paris gagnés</small></span></span><span class="val">'+(prizes&&i<3&&!adm(r)?'<em class="prize p'+(i+1)+'">+'+nf((Array.isArray(prizes)?prizes:WEEK_PRIZE)[i])+' 🪙</em>':'')+'<b>'+nf(r[key]||0)+' 💎</b><small>'+(mode==='week'?'cette semaine':mode==='season'?'ce mois':'au total')+'</small></span></div>'}).join('')+'</div>';
}
function renderBoard(){
  if(ui.boardMode==='all'){ui.boardMode='rep';if(ui.boards.rep==null)loadBoard()}
  let mode=ui.boardMode,b=ui.boards[mode];
  if(mode==='rep')return pageHero('ph-board','🏅','Réputation','Le vrai niveau des pronostiqueurs : pas les pièces, la qualité des pronos.')+boardSeg(true)+
    '<div class="rep-info"><b>Comment est calculée la réputation ?</b><span>Note sur 100, mise à jour automatiquement : réussite (30 %), difficulté des pronos réussis (20 %), forme des 30 derniers jours (20 %), régularité semaine après semaine (15 %) et nombre de pronostics (15 %).</span></div>'+
    (b==='off'?'<div class="empty">Le classement de réputation arrive bientôt.</div>':repRows(b));
  if(mode==='week'&&b==='old'){mode='all';b=ui.boards.all}
  if(mode==='season'){const now=new Date(),end=new Date(now.getFullYear(),now.getMonth()+1,1);
    return pageHero('ph-board','🏆','Classement','Réputation, semaine ou saison du mois : à toi de grimper !')+boardSeg(true)+
      '<div class="wprize"><b>🗓️ '+saisonNom()+'</b><div class="wp-row">'+[400000,200000,100000].map((v,i)=>'<span>'+['🥇','🥈','🥉'][i]+' '+nf(v)+' 🪙</span>').join('')+'</div><small>Classement des diamants gagnés ce mois-ci. Fin dans '+leftTxt(end-now)+'. Le 1er gagne aussi le titre « Champion de saison ».</small></div>'+
      (b==='off'?'<div class="empty">Les saisons arrivent bientôt.</div>':boardRows(b,'season','Personne n\'a encore gagné de diamants ce mois-ci.',[400000,200000,100000]))}
  return pageHero('ph-board','🏆','Classement','Le classement de la semaine repart à zéro chaque lundi : tout le monde a sa chance !')+boardSeg(true)+
    (mode==='week'?weekPrizeBox():'')+
    boardRows(b,mode,mode==='week'?'Personne n\'a encore gagné de diamants cette semaine. À vous de jouer !':'',mode==='week');
}
const LG_ERR={nom_invalide:'Le nom doit faire entre 2 et 30 caractères.',trop_de_ligues:'10 ligues maximum par joueur.',code_inconnu:'Aucune ligue avec ce code.',ligue_pleine:'Cette ligue est complète (50 joueurs).',pas_membre:'Vous ne faites pas partie de cette ligue.',session:'Session expirée, reconnectez-vous.'};
const isMissingFn=e=>!LG_ERR[e.code]&&/function|PGRST2|schema cache/i.test(e.message||'');
async function loadLigues(){
  if(!session){ui.ligues=[];return}
  try{ui.ligues=await rpc('mes_ligues',{p_token:session.token})||[]}catch(e){ui.ligues=isMissingFn(e)?'off':'err'}
  if(ui.tab==='chat'&&ui.social==='ligues')renderView();
}
async function loadLigueBoard(code){
  ui.ligueBoard=null;
  try{ui.ligueBoard=await rpc('ligue_classement',{p_token:session.token,p_code:code})}catch(e){ui.ligueBoard='err';if(e.code==='pas_membre'){ui.ligue=null;loadLigues()}}
  if(ui.tab==='chat'&&ui.social==='ligues'&&ui.ligue===code)renderView();
}
function renderLigues(){
  const hero=pageHero('ph-league','👥','Ligues entre potes','Créez une ligue, envoyez le code à vos amis et affrontez-les dans votre propre classement.');
  if(!session)return hero+'<div class="lg-forms"><p style="margin:0;color:var(--muted)">Connectez-vous pour créer ou rejoindre une ligue.</p><button class="btn" data-auth="signup">Créer mon compte</button></div>';
  const L=ui.ligues;
  if(L==='off')return hero+'<div class="empty">Les ligues ne sont pas encore activées.<br><small>Il faut ajouter la partie « social » dans Supabase.</small></div>';
  if(ui.ligue){
    const lg=(Array.isArray(L)?L:[]).find(x=>x.code===ui.ligue)||{code:ui.ligue,nom:'Ma ligue',membres:0};
    return '<button class="back" data-ligue="">← Mes ligues</button><div class="phero ph-league" data-ic="🏆"><b>'+esc(lg.nom)+'</b><span>Code <b class="code">'+lg.code+'</b>'+(lg.membres?' · '+lg.membres+' membre'+(lg.membres>1?'s':''):'')+'</span><div class="pop-btns" style="margin-top:12px;justify-content:flex-start"><button class="pbtn light" data-ligue-share="'+lg.code+'" data-nom="'+esc(lg.nom)+'">📤 Inviter des amis</button></div></div>'+
      boardSeg()+boardRows(ui.ligueBoard,ui.boardMode==='season'||ui.boardMode==='rep'?'week':ui.boardMode,ui.boardMode==='week'?'Personne n\'a encore gagné de diamants cette semaine.':'')+
      '<button class="leave" data-ligue-leave="'+lg.code+'">Quitter la ligue</button>';
  }
  const list=L==null?skel('rows',4):L==='err'?'<div class="empty">Impossible de charger vos ligues.</div>':!L.length?'<div class="empty">Vous n\'êtes dans aucune ligue. Créez-en une et invitez vos amis !</div>':
    L.map(l=>'<button class="lgc" data-ligue="'+l.code+'"><span class="lgi" style="--h:'+hashH(l.nom)+'">👥</span><span><b>'+esc(l.nom)+'</b><small>'+l.membres+' membre'+(l.membres>1?'s':'')+' · code '+l.code+'</small></span><span class="arr">›</span></button>').join('');
  return hero+'<div class="lg-forms"><form id="lgCreate" class="lg-f" autocomplete="off"><input id="lgName" maxlength="30" placeholder="Nom de la ligue (ex. Les potes du foot)"><button type="submit">Créer</button></form>'+
    '<form id="lgJoin" class="lg-f" autocomplete="off"><input id="lgCode" maxlength="6" placeholder="Code reçu (6 caractères)" autocapitalize="characters"><button type="submit">Rejoindre</button></form><div class="err" id="lgErr"></div></div>'+
    '<h3 class="day">Mes ligues</h3>'+list;
}
function renderView(){
  if(state.inv&&(state.inv.boost25||0)>0){state.inv.boost=(state.inv.boost||0)+state.inv.boost25;state.inv.boost25=0;save()}
  if(ui.tab==='classement'){ui.tab='chat';ui.social='board'}
  setView(ui.tab==='matchs'?renderMatches():ui.tab==='paris'?renderBets():ui.tab==='boutique'?renderShop():ui.tab==='chat'?renderSocial():ui.tab==='live'?renderLive():ui.tab==='bj'?renderGames():ui.tab==='club'?(window.renderClub?renderClub():''):ui.tab==='surv'?renderSurv():ui.tab==='invite'?renderInvite():ui.tab==='prog'?renderProg():renderRules());
}
// Affichage de la page : si le contenu est identique et que personne n'a touché à la page depuis,
// on garde l'affichage tel quel (pas de clignotement, pas de calcul inutile sur téléphone).
let _vH=null,_vDirty=true,_vMO=null;
function _vReal(L){return L.some(r=>!(r.type==='attributes'&&r.target.id==='view'))}
function setView(h){const v=$('#view');if(!v)return;
  if(!_vMO&&window.MutationObserver){_vMO=new MutationObserver(L=>{if(_vReal(L))_vDirty=true});_vMO.observe(v,{childList:true,subtree:true,attributes:true,characterData:true})}
  if(_vMO&&_vReal(_vMO.takeRecords()))_vDirty=true;
  if(h===_vH&&!_vDirty)return;
  v.innerHTML=h;_vH=h;
  if(window.PC_TR&&window.PC_LANG==='en')PC_TR(v);
  if(_vMO)_vMO.takeRecords();_vDirty=false}

/* --- Installation de l'appli (PWA) --- */
let deferredPrompt=null;
const standalone=()=>(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;
  // Chrome ne propose l'installation que si l'appli n'est PAS installée : on oublie donc une ancienne installation (appli supprimée)
  if(lsGet('pc_installed')==='1'){lsSet('pc_installed',null);landingRender()}if(lsGet('pc_inst_hide')==='app')lsSet('pc_inst_hide',null);
  if(ui.tab==='matchs')renderView()});
window.addEventListener('appinstalled',()=>{deferredPrompt=null;lsSet('pc_inst_hide','app');toast('📲 PronoClub est installé !');renderView()});
function installBanner(){
  if(standalone()||lsGet('pc_inst_hide'))return'';
  if(!deferredPrompt&&!isIOS)return'';
  return '<div class="install"><img src="icons/icon-192.png" alt=""><div><b>Installez l\'appli PronoClub</b><br><span style="color:var(--muted)">Une icône sur votre écran d\'accueil, en plein écran.</span></div><button class="go" id="installBtn">Installer</button><button class="no" id="installHide" aria-label="Masquer">×</button></div>';
}
function iosHelp(){
  $('#authBox').innerHTML='<div class="brand"><i>⚽</i>Prono<span>Club</span></div><p class="lead">Pour installer l\'appli sur iPhone :</p><ol class="ios-steps"><li>Ouvrez ce site dans <b>Safari</b>.</li><li>Touchez le bouton <b>Partager</b> (le carré avec une flèche vers le haut).</li><li>Choisissez <b>« Sur l\'écran d\'accueil »</b>, puis <b>Ajouter</b>.</li></ol><div class="menu"><button id="closeAuth">J\'ai compris</button></div>';
  $('#authModal').classList.add('open');
}
if('serviceWorker' in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));


/* --- Page d'installation (s'ouvre quand on arrive depuis un lien) --- */
const UA=navigator.userAgent||'';
const isAndroid=/android/i.test(UA);
const inApp=/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Snapchat|Twitter|Line\//i.test(UA);
const appName=/Instagram/i.test(UA)?'Instagram':/TikTok|musical_ly|Bytedance/i.test(UA)?'TikTok':/Snapchat/i.test(UA)?'Snapchat':/FBAN|FBAV|FB_IAB/i.test(UA)?'Facebook':'cette appli';
function landingHelp(){
  const url=location.href.split('#')[0];
  if(inApp&&isAndroid)return '<h4>📲 Encore une étape</h4><p>'+appName+' ne permet pas d\'installer d\'appli. Ouvrez PronoClub dans <b>Chrome</b> :</p><ol><li>Touchez <b>⋮</b> en haut à droite.</li><li>Choisissez <b>« Ouvrir dans le navigateur »</b> (ou « Ouvrir dans Chrome »).</li><li>Dans Chrome, touchez à nouveau <b>Installer l\'appli</b>.</li></ol><button class="cp" data-lcopy="1">📋 Copier le lien</button>';
  if(inApp)return '<h4>📲 Encore une étape</h4><p>'+appName+' ne permet pas d\'installer d\'appli. Ouvrez PronoClub dans <b>Safari</b> :</p><ol><li>Touchez <b>⋯</b> en haut à droite.</li><li>Choisissez <b>« Ouvrir dans le navigateur externe »</b> (ou « Ouvrir dans Safari »).</li><li>Dans Safari, touchez à nouveau <b>Installer l\'appli</b>.</li></ol><button class="cp" data-lcopy="1">📋 Copier le lien (à coller dans Safari)</button>';
  if(isIOS)return '<h4>📲 Installer sur iPhone (10 secondes)</h4><ol><li>Touchez le bouton <b>Partager</b> <span style="display:inline-block;border:2px solid #e5126b;border-radius:5px;padding:0 5px;font-weight:900;color:#e5126b">↑</span> en bas de Safari (ou en haut, à côté de l\'adresse).</li><li>Faites défiler et choisissez <b>« Sur l\'écran d\'accueil »</b>.</li><li>Touchez <b>Ajouter</b> : l\'icône PronoClub apparaît sur votre téléphone 🎉</li></ol>';
  if(isAndroid)return '<h4>📲 Installer sur Android</h4><ol><li>Touchez le menu <b>⋮</b> en haut à droite de Chrome.</li><li>Choisissez <b>« Installer l\'application »</b> (ou « Ajouter à l\'écran d\'accueil »).</li><li>Confirmez avec <b>Installer</b> 🎉</li></ol>';
  return '<h4>💻 Sur ordinateur</h4><p>Cliquez sur l\'icône <b>Installer</b> à droite de la barre d\'adresse (Chrome ou Edge). Ou ouvrez ce lien sur votre téléphone :</p><button class="cp" data-lcopy="1">📋 Copier le lien</button>';
}
function landingRender(){
  const el=$('#landing');if(!el)return;
  const done=lsGet('pc_installed')==='1';
  el.innerHTML='<div class="lw"><img class="lg" src="icons/icon-192.png" alt=""><h1>Prono<span>Club</span></h1><p class="tg">Les paris sportifs <b>100 % gratuits</b><br>sur les vrais matchs du jour.</p>'+
   '<div class="ft"><div><i>🪙</i><span><b>20 000 pièces offertes</b> chaque jour, sans payer</span></div><div><i>⚽</i><span>Foot, NBA, tennis, NHL… et <b>tous les sports en direct</b></span></div><div><i>💎</i><span>Gagnez des <b>diamants</b> et défiez vos potes en ligue</span></div></div>'+
   (done?'<button class="ib" id="lInstall">✅ Appli installée</button><p class="ok">Ouvrez PronoClub depuis l\'icône sur votre écran d\'accueil.</p>':'<button class="ib" id="lInstall">📲 Installer l\'appli</button>')+
   '<div class="hp" id="lHelp"></div><button class="sk" id="lSkip">Continuer sur le site →</button><p class="legal-l"><a href="pronostics-du-jour.html">Pronos du jour</a> · <a href="guides.html">Guides</a> · <a href="a-propos.html">À propos</a> · <a href="confidentialite.html">Confidentialité</a> · <a href="mentions-legales.html">Mentions légales</a> · <a href="contact.html">Contact</a></p></div>';
}
function landingOpen(){const el=$('#landing');if(!el)return;landingRender();el.classList.add('open')}
function landingClose(){const el=$('#landing');if(el)el.classList.remove('open');try{sessionStorage.setItem('pc_land','1')}catch(e){}}
(function(){
  const el=document.createElement('div');el.id='landing';document.body.appendChild(el);
  let seen=null;try{seen=sessionStorage.getItem('pc_land')}catch(e){}
  // nombre de visites (une par session de navigation)
  let nv=+lsGet('pc_nv')||0;if(!seen){nv++;lsSet('pc_nv',String(nv))}
  // lien de la bio Instagram (prono-club.fr/?app) ou ouverture depuis Instagram/TikTok : la fenêtre d'installation s'ouvre tout de suite
  const q0=new URLSearchParams(window.__q0||location.search),force=q0.has('app')||q0.has('installer')||q0.get('utm_source')==='instagram',fromSocial=inApp&&!seen;
  if(!standalone()&&lsGet('pc_installed')!=='1'&&(force||fromSocial)){lsSet('pc_land_vu','1');landingOpen()}
  else if(!standalone()&&!seen&&nv>=3&&!lsGet('pc_land_vu')&&lsGet('pc_installed')!=='1'){lsSet('pc_land_vu','1');landingOpen()}
  el.addEventListener('click',e=>{
    const t=e.target.closest('button');if(!t)return;
    if(t.id==='lSkip'){landingClose();return}
    if(t.dataset.lcopy){copyText(location.origin+location.pathname+'?app');return}
    if(t.id==='lInstall'){
      if(lsGet('pc_installed')==='1'){landingClose();return}
      if(deferredPrompt&&!inApp){deferredPrompt.prompt();deferredPrompt.userChoice.then(r=>{deferredPrompt=null;if(r&&r.outcome==='accepted'){lsSet('pc_installed','1');landingRender()}}).catch(()=>{});return}
      if(inApp&&isAndroid){location.href='intent://'+location.host+location.pathname+'?app#Intent;scheme=https;package=com.android.chrome;end'}
      const h=$('#lHelp');h.innerHTML=landingHelp();h.classList.add('open');h.scrollIntoView({behavior:'smooth',block:'center'});return}
  });
})();
window.addEventListener('appinstalled',()=>{lsSet('pc_installed','1');landingRender()});

/* --- Écran de connexion --- */
function openAuth(msg){
  const m=ui.authMode;
  const brand='<div class="brand"><i>⚽</i>Prono<span>Club</span></div>';
  if(session&&m==='menu'){
    $('#authBox').innerHTML=brand+'<p class="lead">Connecté en tant que <b style="color:var(--text)">'+esc(session.pseudo)+'</b></p><div class="menu"><button data-notifs="1">🔔 Notifications</button><button data-tab="regles">📖 Règles du jeu</button><button id="doLogout">Se déconnecter</button><button id="closeAuth">Fermer</button></div>';
  }else{
    const par=lsGet('pc_parrain');
    $('#authBox').innerHTML=brand+'<p class="lead">Paris sportifs gratuits sur les vrais matchs.<br>20 000 pièces offertes chaque jour !</p>'+
    (par&&m==='signup'?'<div class="parr">🎁 Invité par <b>'+esc(par)+'</b> : +'+nf(PARRAIN_BONUS)+' pièces offertes à l\'inscription</div>':'')+
    '<div class="seg"><button data-auth="login" class="'+(m==='login'?'on':'')+'">Se connecter</button><button data-auth="signup" class="'+(m==='signup'?'on':'')+'">Créer un compte</button></div>'+
    '<form id="authForm" autocomplete="on">'+
    (m==='signup'?'<label for="fEmail">Adresse e-mail</label><input id="fEmail" name="email" type="email" autocomplete="email" maxlength="120" required>':'')+
    '<label for="fPseudo">'+(m==='signup'?'Pseudo':'Pseudo ou adresse e-mail')+'</label><input id="fPseudo" name="username" autocomplete="username" maxlength="'+(m==='signup'?20:120)+'" required>'+
    (m==='signup'?'<div class="hint">3 à 20 caractères : lettres, chiffres, _ . -</div>':'')+
    '<label for="fMdp">Mot de passe</label><input id="fMdp" name="password" type="password" autocomplete="'+(m==='signup'?'new-password':'current-password')+'" required>'+
    (m==='signup'?'<div class="hint">Au moins 6 caractères.</div><label class="mail-ok"><input type="checkbox" id="fMail"> <span>J\'accepte de recevoir par e-mail les nouveautés, bonus et offres de PronoClub. Je peux me désabonner à tout moment.</span></label><div class="hint">En créant un compte, tu acceptes les <a href="conditions-utilisation.html" target="_blank">conditions d\'utilisation</a> et la <a href="confidentialite.html" target="_blank">politique de confidentialité</a>.</div>':'')+
    '<button class="btn" type="submit" id="authSubmit">'+(m==='signup'?'Créer mon compte':'Se connecter')+'</button><div class="err" id="authErr">'+(msg?esc(msg):'')+'</div></form>'+
    '<button class="later" id="closeAuth">Continuer sans compte</button>';
  }
  $('#authModal').classList.add('open');
  const f=$('#fPseudo');if(f)setTimeout(()=>f.focus(),50);
}
function closeAuth(){$('#authModal').classList.remove('open')}
document.addEventListener('submit',async e=>{
  if(e.target.id!=='authForm')return;
  e.preventDefault();
  const p=$('#fPseudo').value.trim(),w=$('#fMdp').value,btn=$('#authSubmit'),er=$('#authErr');
  btn.disabled=true;er.textContent='';
  try{let res;
    if(ui.authMode==='signup'){
      const par=lsGet('pc_parrain');
      const em=($('#fEmail').value||'').trim(),mo=!!$('#fMail').checked,nf2=e1=>!ERR[e1.code]&&/function|PGRST2|schema cache/i.test(e1.message||'');
      try{const a={p_pseudo:p,p_mdp:w,p_email:em,p_mail_ok:mo};if(par)a.p_parrain=par;res=await rpc('inscription_email',a)}
      catch(e0){if(!nf2(e0))throw e0;
        try{res=await rpc('inscription',par?{p_pseudo:p,p_mdp:w,p_parrain:par}:{p_pseudo:p,p_mdp:w})}
        catch(e1){if(par&&nf2(e1))res=await rpc('inscription',{p_pseudo:p,p_mdp:w});else throw e1}}
      lsSet('pc_parrain',null);
    }else{try{res=await rpc('connexion2',{p_login:p,p_mdp:w})}catch(e2){if(!ERR[e2.code]&&/function|PGRST2|schema cache/i.test(e2.message||''))res=await rpc('connexion',{p_pseudo:p,p_mdp:w});else throw e2}}
    await startSession(res)}
  catch(err){er.textContent=ERR[err.code]||'Connexion impossible. Vérifiez votre réseau et réessayez.'}
  btn.disabled=false;
});
function renderSlip(){
  const c=slipCalc();
  $('#slipCount').textContent=c.sels.length?'('+c.sels.length+')':'';
  const fab=$('#fab');fab.classList.toggle('hide',!c.sels.length);document.body.classList.toggle('slip-on',!!c.sels.length);
  const bn=document.getElementById('bnSlipN');if(bn){bn.textContent=c.sels.length||'';bn.style.display=c.sels.length?'':'none'}
  fab.innerHTML='<span>🧾 Coupon · '+c.sels.length+'</span><span>Gain possible '+nf(c.gain)+' '+payCur()+'</span>';
  if(!c.sels.length){
    $('#slipBody').innerHTML='<div class="empty">Votre coupon est vide.<br>Cliquez sur une cote pour l\'ajouter.<br><br>Il vous reste <b style="color:var(--coin)">'+nf(state.coins)+' 🪙</b> à parier aujourd\'hui.</div>';
    $('#slipFoot').innerHTML='';return;
  }
  const qs=k=>'<div class="quickstake">'+[50,100,250,500].map(n=>'<button data-qs="'+k+'" data-v="'+n+'">'+n+'</button>').join('')+'<button data-qs="'+k+'" data-v="max">Max</button></div>';
  let body='';
  if(c.sels.length>1||ui.mode==='combi')body+='<div class="seg" style="margin-bottom:10px"><button data-mode="simple" class="'+(ui.mode==='simple'?'on':'')+'" style="flex:1">Simple</button><button data-mode="combi" class="'+(ui.mode==='combi'?'on':'')+'" style="flex:1">Combiné</button></div>';
  body+=c.sels.map(s=>{const k=selKey(s),o=getOpt(s.m,s.mk,s.opt);
    return '<div class="sel"><div class="top"><div><div class="pick">'+esc(o.label)+'</div><div class="sub">'+esc(mkTitle(marketOf(s.m,s.mk),s.m))+'</div><div class="sub">'+esc(s.m.home+' – '+s.m.away)+(s.open?'':' · <span style="color:var(--bad)">commencé</span>')+'</div></div><div style="display:flex;align-items:flex-start"><span class="o">'+fo(s.odds)+'</span><button class="rm" data-rm="'+k+'" aria-label="Retirer">×</button></div></div>'+
    (ui.mode==='simple'?'<div class="stake"><input type="number" min="1" step="1" inputmode="numeric" data-stake="'+k+'" value="'+(ui.stakes[k]??'')+'" aria-label="Mise"><span class="g" data-g="'+k+'">→ '+nf((Math.floor(+ui.stakes[k]||0))*s.odds*c.bm)+' '+payCur()+'</span></div>'+qs(k):'')+'</div>'}).join('');
  if(ui.mode==='combi')body+=c.groups.filter(g=>g.mm).map(g=>'<div class="mm-row"><span>🧩 Combiné même match<small>'+esc(g.m.home+' – '+g.m.away)+' · '+g.list.length+' paris</small></span><b>'+(g.odds?fo(g.odds):'✗')+'</b></div>').join('');
  else if(c.sels.length>1&&new Set(c.sels.map(s=>s.matchId)).size<c.sels.length)body+='<div class="mm-hint">🧩 Astuce : passe en <b>Combiné</b> pour créer un <b>combiné même match</b> avec une seule grosse cote.</div>';
  if(ui.mode==='combi')body+='<div class="sel"><div class="row"><span>Cote totale</span><span class="v" style="color:var(--acc)">'+fo(c.combiOdds)+'</span></div><div class="stake"><input type="number" min="1" step="1" inputmode="numeric" data-stake="__combi" value="'+ui.combi+'" aria-label="Mise du combiné"></div>'+qs('__combi')+'</div>';
  $('#slipBody').innerHTML=body;
  $('#slipFoot').innerHTML=slipFootHtml(c);
}
function slipFootHtml(c){
  const ex=(id,icon,label,on,n)=>{const dis=!c.single||n<=0;return '<label class="'+(dis?'off':'')+'"><input type="checkbox" data-ex="'+id+'" '+(on&&!dis?'checked':'')+' '+(dis?'disabled':'')+'>'+icon+' '+label+' <span style="margin-left:auto;color:var(--muted)">×'+n+'</span></label>'};
  let extras='';
  if(state.inv.boost>0||state.inv.shield>0||(state.inv.boost25||0)>0)extras='<div class="extras">'+('')+(state.inv.boost>0?ex('boost','🚀','Boost +10 %',ui.boost,state.inv.boost):'')+(state.inv.shield>0?ex('shield','🛡️','Assurance',ui.shield,state.inv.shield):'')+(!c.single?'<span style="font-size:12px;color:var(--muted)">Bonus utilisables sur un seul pari (1 simple ou 1 combiné).</span>':'')+'</div>';
  const pay='<div class="paych"><span>Si je gagne, je veux :</span><div class="seg"><button data-pay="d" class="'+(ui.pay!=='c'?'on':'')+'">💎 Des diamants</button><button data-pay="c" class="'+(ui.pay==='c'?'on':'')+'">🪙 Des pièces</button></div><small>'+(ui.pay==='c'?'Les pièces gagnées s\'ajoutent à tes pièces pour rejouer. Elles ne comptent pas pour le classement.':'Les diamants comptent pour le classement et servent dans la boutique.')+'</small></div>';
  return extras+pay+'<div class="row"><span>Mise totale</span><span class="v" style="color:var(--coin)">'+nf(c.total)+' 🪙</span></div>'+
   '<div class="row big"><span>Gain possible</span><span class="v">'+nf(c.gain)+' '+payCur()+'</span></div>'+
   '<button class="btn" id="place" '+(c.err?'disabled':'')+'>Valider le pari</button><div class="err">'+(c.err||'')+'</div>';
}
function refreshSlipNumbers(){
  const c=slipCalc();
  if(ui.mode==='simple')for(const s of c.sels){const k=selKey(s),el=document.querySelector('[data-g="'+k+'"]');if(el)el.textContent='→ '+nf((Math.floor(+ui.stakes[k]||0))*s.odds*c.bm)+' '+payCur()}
  $('#slipFoot').innerHTML=slipFootHtml(c);
  $('#fab').innerHTML='<span>🧾 Coupon · '+c.sels.length+'</span><span>Gain possible '+nf(c.gain)+' 💎</span>';
}
function renderAll(){renderHeader();renderView();renderSlip()}

let tt;
function toast(msg){const t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),2800)}

/* ---------- Événements ---------- */
document.addEventListener('click',e=>{
  if(e.target.closest('[data-ovback]')){ovBack();return}
  const ab=e.target.closest('[data-amiadd],[data-amidel],[data-amiok],[data-amino]');
  if(ab){const d=ab.dataset,k=d.amiadd!=null?'add':d.amidel!=null?'del':d.amiok!=null?'ok':'no',v=d.amiadd||d.amidel||d.amiok||d.amino;amiAction(k,v&&v!=='1'?v:ui.profP,ab);return}
  const mo=e.target.closest('[data-mpopen]');if(mo){openMp(mo.dataset.mpopen);return}
  const pkb=e.target.closest('[data-pkinv],[data-pk],[data-pkr],[data-pkquit],[data-pkclose],[data-pkrev],#pkSend,#pkCancel,#pkYes,#pkNo');
  if(pkb){const d=pkb.dataset;
    if(d.pkinv){pkInviteOpen(d.pkinv)}else if(pkb.id==='pkSend'){pkSendInvite(pkb)}else if(pkb.id==='pkCancel'){pkCancel()}
    else if(pkb.id==='pkYes'){pkAnswer(pkb,true)}else if(pkb.id==='pkNo'){pkAnswer(pkb,false)}
    else if(d.pk){pkAct(d.pk)}else if(d.pkr){pk.raise=d.pkr==='x'?null:+d.pkr;pkRender()}
    else if(d.pkquit){pkQuit()}else if(d.pkclose){pkClose()}else if(d.pkrev){const w=d.pkrev;pkClose();pkInviteOpen(w)}
    return}
  const pg=e.target.closest('[data-pfgo]');if(pg){pfGo(pg.dataset.pfgo);return}
  if(e.target.closest('[data-pfprog]')){ovBack();setTimeout(()=>{ui.tab='prog';renderHeader();renderView();toTop()},80);return}
  const gf=e.target.closest('[data-gift]');if(gf){openGift(gf.dataset.gift);return}
  const gq=e.target.closest('[data-giftq]');if(gq){const i=$('#giftN');if(i){i.value=gq.dataset.giftq;document.querySelectorAll('[data-giftq]').forEach(x=>x.classList.toggle('on',x===gq))}return}
  if(e.target.closest('#giftSend')){sendGift(e.target.closest('#giftSend'));return}
  if(e.target.closest('#admGo')){admGo(e.target.closest('#admGo'));return}
  if(e.target.closest('#bugGo')){bugGo(e.target.closest('#bugGo'));return}
  if(e.target.closest('#delGo')){delGo(e.target.closest('#delGo'));return}
  if(e.target.closest('#grGo')){grGo(e.target.closest('#grGo'));return}
  const bd=e.target.closest('[data-bugdel]');if(bd){bugDel(bd.dataset.bugdel,bd);return}
  const aa=e.target.closest('[data-admadd]');if(aa){admAdd(aa.dataset.admadd);return}
  const at=e.target.closest('[data-admt]');if(at){ui.admT=at.dataset.admt;document.querySelectorAll('[data-admt]').forEach(x=>x.classList.toggle('on',x===at));const n=$('#giftN');if(n)n.placeholder='Nombre de '+(ui.admT==='d'?'diamants':'pièces');return}
  const pp=e.target.closest('.mp-who[data-prof]');if(pp){const same=profOpen&&ui.profP&&ui.profP.toLowerCase()===pp.dataset.prof.toLowerCase(),who=pp.dataset.prof;ovBack();if(!same)setTimeout(()=>openProfil(who),80);return}
  const pr=e.target.closest('[data-prof]');if(pr){openProfil(pr.dataset.prof);return}
  const t=e.target.closest('button,label');if(!t)return;
  const d=t.dataset;
  if(d.popclose!==undefined&&!d.tab){closePop();return}
  if(d.tab){if(session)closeAuth();closePop();ui.hub=0;ui.tab=d.tab;if(d.social)ui.social=d.social;if(d.ligue)openLigue(d.ligue);
    if(d.tab==='classement'){ui.tab='chat';ui.social='board'}
    if(ui.tab==='chat'){if(ui.social==='board')loadBoard();if(ui.social==='ligues'&&ui.ligues==null)loadLigues();chatSoon()}
    renderHeader();renderView();toTop();return}
  if(d.bj){bjAction(d.bj);return}
  if(d.bjsnd){lsSet('pc_bjsnd',bjSndOn()?'0':'1');bjSnd('chip');gRefresh();return}
  if(d.game){if(gBusy)return;if(d.game==='po'){ui.tab='chat';ui.social='amis';renderHeader();renderView();toTop();toast('Ouvrez le profil d\'un joueur et touchez « Défier au poker »');return}gmOpen(d.game);return}
  if(d.gmclose){ovBack();return}
  if(d.gmhelp){const G=GAMES.find(x=>x.id===d.gmhelp);popup('<div class="pop-ic big">'+G.ic+'</div><h3>'+G.n+' : les règles</h3><p>'+GM_HELP[d.gmhelp]+'</p><p style="font-size:12px;color:var(--muted)">Mise de '+BJ_MIN+' à '+nf(BJ_MAX)+' pièces. Jeu gratuit, sans argent réel.</p><div class="pop-btns"><button class="pbtn" data-popclose="1">Compris</button></div>');return}
  if(d.rlnum){if(!gBusy)rlNumPop();return}
  if(d.rl){if(gBusy)return;ui.rlSel=d.rl;bjSnd('chip');if(d.rl[0]==='n'&&$('#popModal').classList.contains('open'))closePop();gRefresh();return}
  if(d.gtk){if(gBusy||bjBusy)return;ui.gTk=!ui.gTk;bjSnd('chip');if(ui.gmOpen)gRefresh();else renderView();return}
  if(d.gplay){const g=d.gplay;if(g==='rl')rlSpin();else if(g==='sl')slSpin();else if(g==='pl')plDrop();else if(g==='cr')crStart();else if(g==='tb')tbStart();else if(g==='mn')mnStart();else if(g==='gt')gtStart();else if(MG_PLAY[g])MG_PLAY[g]();return}
  if(d.dex){if(gBusy)return;MG.deX=+d.dex;MG.deL=null;bjSnd('chip');gRefresh();return}
  if(d.hl){hlGuess(d.hl==='1');return}
  if(d.pf){pfPick(+d.pf);return}
  if(d.chs){if(gBusy)return;MG.chSel=+d.chs;bjSnd('chip');gRefresh();return}
  if(d.twc){twPick(+d.twc);return}
  if(d.knp){knPick(+d.knp);return}
  if(d.knx){knX(d.knx);return}
  if(d.mgtap){tmTap();return}
  if(d.bnc){bnPick(+d.bnc);return}
  if(d.bcs){if(gBusy)return;MG.bcSel=d.bcs;bjSnd('chip');gRefresh();return}
  if(d.mgcash){mgCash(false);return}
  if(d.tbz){tbShoot(+d.tbz);return}
  if(d.mnc){mnPick(+d.mnc);return}
  if(d.mnn){if(MG.run)return;MG.mines=+d.mnn;bjSnd('chip');gRefresh();return}
  if(d.gtall){gtAll();return}
  if(d.bjchip){const b=bjS();if(gBusy||(gGame()==='bj'&&b.cur&&b.cur.st!=='done'))return;b.bet=+d.bjchip;b.bet=bjBet();bjSnd('chip');gRefresh();return}
  if(d.bjview){ui.bjView=d.bjview;if(d.bjview==='board'){ui.bjBoard=null;loadBjBoard()}renderView();return}
  if(d.bjset){const b=bjS();if(gBusy||(gGame()==='bj'&&b.cur&&b.cur.st!=='done'))return;b.bet=d.bjset==='less'?Math.max(BJ_MIN,b.bet-500):d.bjset==='more'?Math.min(BJ_MAX,b.bet+500):d.bjset==='half'?Math.max(BJ_MIN,Math.round(b.bet/2/50)*50):d.bjset==='dbl'?Math.min(BJ_MAX,b.bet*2):+d.bjset;b.bet=bjBet();bjSnd('chip');gRefresh();return}
  if(d.copy){copyText(d.copy);return}
  if(d.sharetxt!==undefined){shareLink(d.sharetxt,d.shareurl);return}
  if(d.sharebet){shareBet(d.sharebet);return}
  if(d.sharego){shareGo();return}
  if(d.fxprev){winFx(d.fxprev);return}
  if(d.chest){openChest();return}
  if(d.cal){openCal();return}
  if(d.calgo){calGo();return}
  if(d.wheel){openWheel();return}
  if(d.wheelgo){wheelGo();return}
  if(d.wheelshare){closeChest();shareInvite();return}
  if(d.mission){missClaim(d.mission);return}
  if(d.dmission){dmClaim(d.dmission);return}
  if(d.boostbet){addBoost();return}
  if(d.duel){duelOpen(d.duel);return}
  if(d.duelami){duelSt.ami=d.duelami;document.querySelectorAll('[data-duelami]').forEach(x=>x.classList.toggle('on',x===t));return}
  if(d.duelchoix){duelSt.choix=d.duelchoix;document.querySelectorAll('[data-duelchoix]').forEach(x=>x.classList.toggle('on',x===t));return}
  if(t.id==='duelSend'){duelSend(t);return}
  if(d.duelok){duelAnswer(+d.duelok,true,+d.mise,t);return}
  if(d.duelno){duelAnswer(+d.duelno,false,0,t);return}
  if(d.duelcancel){(async()=>{try{await rpc('duel_annuler',{p_token:session.token,p_id:+d.duelcancel});toast('Duel annulé : mise rendue');claimMore()}catch(e){}})();return}
  if(d.react){const[i,em]=d.react.split('|');reactTo(+i,em,t);return}
  if(d.chestgo){chestGo();return}
  if(d.chestclose){closeChest();return}
  if(d.invite){openInvite();return}
  if(d.notifs){openNotifs();return}
  if(t.id==='notifOnBtn'){notifActiver();return}
  if(t.id==='notifOff'){notifDesactiver();return}
  if(t.id==='notifAskBtn'){const def={};NPREFS.forEach(x=>def[x[0]]=true);ui.notif={prefs:def};notifActiver();return}
  if(t.id==='notifTest'){t.disabled=true;rpc('notif_test',{p_token:session.token}).then(r=>{
    if(r&&r.ok)toast('📨 Test envoyé par le serveur : il arrive en moins d\'une minute. Tu peux fermer l\'appli pour vérifier.',6000);
    else if(r&&r.raison==='trop_vite')toast('Attends 30 secondes avant un nouveau test');
    else if(r&&r.raison==='pas_abonne'){toast('Ce téléphone n\'est plus abonné : réactive les notifications');ui.notif.on=false;renderNotifPop()}
    else toast('Test impossible pour le moment')
  }).catch(e=>{if(isMissingFn(e))swReg().then(r=>r.showNotification('⚽ PronoClub',{body:'Test réussi : les notifications marchent sur ce téléphone !',icon:'icons/icon-192.png',badge:'icons/favicon.png'})).catch(()=>toast('Test impossible'));else toast('Test impossible pour le moment')}).finally(()=>{t.disabled=false});return}
  if(d.streak){const n=session&&state.streak?state.streak.n:0;
    if(!session){ui.authMode='signup';openAuth('Créez un compte pour lancer votre série de connexion.');return}
    popup('<div class="pop-ic big">🔥</div><h3>Série de '+n+' jour'+(n>1?'s':'')+'</h3><p>Connectez-vous chaque jour pour gagner des pièces bonus : +100 le 1er jour, +200 le 2e… jusqu\'à <b>+700 par jour</b>. Un jour raté, et la série repart à zéro !</p>'+streakDots(n)+'<div class="pop-btns"><button class="pbtn" data-popclose="1">C\'est parti</button></div>');return}
  if(d.bmode){ui.boardMode=d.bmode;if(ui.social==='ligues'&&ui.ligue)renderView();else{if(ui.boards[d.bmode]==null)loadBoard();renderView()}return}
  if(d.ligueShare){shareLigue(d.ligueShare,d.nom||'Ma ligue');return}
  if(d.ligueLeave){if(!confirmLeave(d.ligueLeave))return;rpc('ligue_quitter',{p_token:session.token,p_code:d.ligueLeave}).then(()=>{toast('Vous avez quitté la ligue');ui.ligue=null;loadLigues()}).catch(()=>toast('Impossible pour le moment'));return}
  if(d.ligue!==undefined){openLigue(d.ligue);renderView();toTop();return}
  if(d.auth){closePop();ui.authMode=d.auth;openAuth();return}
  if(t.id==='userBtn'){if(session){openProfil(session.pseudo);return}ui.authMode='login';openAuth();return}
  if(t.id==='doLogout'){notifUnlinkOnLogout(session&&session.token);ui.authMode='login';logout();return}
  if(t.id==='closeAuth'){closeAuth();return}
  if(t.id==='installHide'){lsSet('pc_inst_hide','1');renderView();return}
  if(t.id==='installBtn'){
    if(deferredPrompt){deferredPrompt.prompt();deferredPrompt.userChoice.finally(()=>{deferredPrompt=null;renderView()})}
    else iosHelp();
    return}
  if(!session&&(d.buy||d.defi||t.id==='place')){ui.authMode='signup';$('#aside').classList.remove('open');openAuth(t.id==='place'?'Créez votre compte gratuit pour valider ce pari : votre coupon est gardé.':'Créez un compte gratuit (ou connectez-vous) pour jouer.');return}
  if(session&&!synced&&(d.sel||d.buy||d.equip||d.defi||t.id==='place')){toast('⏳ Chargement de votre compte…');refreshFromServer();return}
  if(d.defi){const[id,mk,opt]=d.defi.split('|'),m=findMatch(id);if(!m||status(m)!=='avenir'||defiToday())return;
    state.defis=(state.defis||[]).concat([{day:today(),matchId:id,mk,opt,status:'pending'}]).slice(-20);save();renderView();toast('🎯 Réponse enregistrée ! Résultat après le match.');return}
  if(d.sel){const[id,mk,opt]=d.sel.split('|');toggleSel(id,mk,opt);return}
  if(d.recup){recupTout();return}
  if(d.hub!==undefined){ui.hub=d.hub==='0'?0:d.hub;renderView();toTop();return}
  if(d.hs){const h=t.closest('.hsw').querySelector('.hs');h.scrollBy({left:+d.hs*Math.max(282,h.clientWidth-60),behavior:'smooth'});return}
  if(d.deep!==undefined){if(window.aiOk&&aiOk())aiAnalyse(d.deep);else if(window.premOffres)premOffres();return}
  if(d.ai!==undefined){if(window.aiOpen)aiOpen(d.ai);return}
  if(d.open){ui.open=ui.open===d.open?null:d.open;renderView();return}
  if(d.go){ui.tab='matchs';ui.sport=d.go;ui.comp='all';renderHeader();renderView();toTop();return}
  if(d.social){ui.social=d.social;if(d.social==='board')loadBoard();if(d.social==='ligues'){ui.ligue=null;loadLigues()}if(d.social==='amis')loadAmis();renderView();if(d.social==='chat')chatSoon();return}
  if(d.sport){ui.sport=d.sport;ui.open=null;ui.comp='all';renderView();return}
  if(d.comp){ui.comp=d.comp;renderView();return}
  if(d.bf){ui.betFilter=d.bf;renderView();return}
  if(d.bsper){ui.bsPer=d.bsper;renderView();return}
  if(d.cash){openCash(d.cash);return}
  if(d.cashgo){doCash(d.cashgo);return}
  if(d.fav){toggleFav(d.fav);return}
  if(d.grille){openGrille(d.grille);return}
  if(d.grset){const[i,k]=d.grset.split(':');ui.gr=ui.gr||[];ui.gr[+i]=ui.gr[+i]===k?'':k;grSheetRefresh();return}
  if(d.rm){ui.slip=ui.slip.filter(s=>selKey(s)!==d.rm);if(ui.slip.length<2&&ui.mode==='combi')ui.mode='simple';renderSlip();renderView();return}
  if(d.mode){ui.mode=d.mode;renderSlip();return}
  if(d.lsp){ui.lsp=d.lsp;renderView();return}
  if(d.pay){ui.pay=d.pay==='c'?'c':'d';lsSet('pc_pay',ui.pay);renderSlip();return}
  if(d.qs){const v=d.v==='max'?state.coins:+d.v;if(d.qs==='__combi')ui.combi=v;else ui.stakes[d.qs]=v;renderSlip();return}
  if(t.id==='place'){placeBets();return}
  if(t.id==='closeSlip'){$('#aside').classList.remove('open');return}
  if(t.id==='fab'||t.id==='bnSlip'){$('#aside').classList.add('open');return}
  if(d.buy){
    const i=SHOP.find(x=>x.id===d.buy);if(!i||i.hidden||(i.cur==='c'?state.coins:state.diamonds)<i.cost||(i.limited&&!limNow().includes(i.id))||(EQUIP[i.kind]&&state.owned.includes(i.id)))return;
    if(i.cur==='c')state.coins-=i.cost;else{state.diamonds-=i.cost;state.spent=(state.spent||0)+i.cost}
    if(i.kind==='coins'){state.coins+=i.val;toast('🪙 +'+nf(i.val)+' pièces ajoutées')}
    else if(i.kind==='inv'){state.inv[i.id]=(state.inv[i.id]||0)+1;toast(i.ic+' '+i.name+(i.id==='spin'?' : va sur la roue pour l\'utiliser':i.id==='chestx'?' : va sur le coffre pour l\'ouvrir':i.id==='gboost'?' : active-le dans un mini-jeu avant de jouer':' : disponible dans votre coupon'))}
    else if(i.kind==='vip'){buyVip()}
    else if(i.kind==='mystery'){save();openMystery();renderAll();return}
    else{state.owned.push(i.id);state[EQUIP[i.kind]]=eqVal(i);toast(i.ic+' '+i.name+' débloqué !');if(i.kind==='fx')winFx(i.cls)}
    save();renderAll();if(ui.gmOpen)gRefresh();return;
  }
  if(d.equip){
    const i=SHOP.find(x=>x.id===d.equip);
    const f=EQUIP[i.kind];state[f]=state[f]===eqVal(i)?null:eqVal(i);
    save();renderAll();return;
  }
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(profOpen||mp.open)){ovBack();return}if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.prof)openProfil(e.target.dataset.prof)});
document.getElementById('popModal').addEventListener('click',e=>{if(e.target.id==='popModal')closePop()});
document.addEventListener('change',e=>{
  if(e.target.dataset&&e.target.dataset.npref&&ui.notif&&ui.notif.prefs){ui.notif.prefs[e.target.dataset.npref]=e.target.checked;if(ui.notif.on)notifSave();return}const d=e.target.dataset;if(d.ex){ui[d.ex]=e.target.checked;renderSlip()}});
document.addEventListener('input',e=>{
  const d=e.target.dataset;
  if(d.stake!==undefined){const v=e.target.value;if(d.stake==='__combi')ui.combi=v;else ui.stakes[d.stake]=v;refreshSlipNumbers()}
});

/* ---------- Écran de chargement ---------- */
function splashReady(){if(!window.hideSplash)return;if(!session||synced){window.hideSplash();return}const t=setInterval(()=>{if(!session||synced){clearInterval(t);window.hideSplash()}},200);setTimeout(()=>clearInterval(t),5000)}
/* ---------- Boucle ---------- */
function tick(force){
  const a=daily(),b=settle();
  if(a||b)save();
  try{scanBets()}catch(e){}
  renderHeader();
  const focused=(document.activeElement&&document.activeElement.matches('input'))||(ui.tab==='chat'&&ui.social==='chat');
  if(!focused){renderView();renderSlip()}
}
tick(true);
loadFixtures();loadEvents();
setInterval(()=>tick(false),20000);
setInterval(loadFixtures,3*60*1000);
setTimeout(grLoad,1500);
if(session)refreshFromServer();
chatSoon();
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){loadFixtures();refreshFromServer()}});
