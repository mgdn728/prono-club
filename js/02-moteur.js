/* PronoClub — Sports et marchés, modèle de cotes, matchs en direct, cash out, prédiction (aussi lu par le serveur). Fichier 2/10 de l'appli (ancien app.js, découpé le 24/12/2026 : même ordre, scripts classiques qui partagent leurs variables). */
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
    if(m.s){const o=getOpt(m,s.mk,s.opt);if(!(o&&o.fn(m.s[0],m.s[1],m.s[2])))return null;f*=s.nb||s.odds;continue}
    const c=curOddsSel(m,s);if(!c)return null;f*=(s.nb||s.odds)/c;pend++}
  if(!pend)return null;
  // le boost (et le ×356 du Nouvel An) ne compte pas dans l'encaissement : il ne paie que si le pari est gagné jusqu'au bout
  let v=b.stake*f*0.94;v=Math.min(v,b.stake*b.odds*0.97);
  return Math.max(1,Math.floor(v))}
// Le cash-out est toujours payé en pièces, même si le pari devait payer en diamants : sinon il servait à changer
// des pièces en diamants à bon prix (20 000 pièces misées → environ 16 000 💎, alors que la boutique demande 2 pièces pour 1 💎)
const CASH_CUR='pièces';
function cashBtn(b,v){return v!=null?'<button class="cashbtn" data-cash="'+b.id+'" data-v="'+v+'">💸 Encaisser <b>'+nf(v)+' '+CASH_CUR+'</b><em></em></button>':'<div class="cashbtn off" data-cashph="'+b.id+'">💸 Encaissement indisponible pour le moment</div>'}
// le montant du cash out bouge en direct, sans recharger la page
function cashTick(){
  if(ui.tab!=='paris'||document.visibilityState!=='visible')return;
  for(const b of state.bets){if(b.status!=='pending')continue;
    const el=document.querySelector('[data-cash="'+b.id+'"],[data-cashph="'+b.id+'"]');if(!el)continue;
    const v=cashValue(b);
    if(v==null){if(el.dataset.cash){el.outerHTML=cashBtn(b,null)}continue}
    if(el.dataset.cashph){el.outerHTML=cashBtn(b,v);continue}
    const old=+el.dataset.v;if(old===v)continue;
    el.dataset.v=v;el.querySelector('b').textContent=nf(v)+' '+CASH_CUR;
    const up=v>old;el.querySelector('em').textContent=up?' ▲':' ▼';el.classList.remove('up','dn');void el.offsetWidth;el.classList.add(up?'up':'dn');
    clearTimeout(el._t);el._t=setTimeout(()=>{el.classList.remove('up','dn');const e=el.querySelector('em');if(e)e.textContent=''},2500)}
  const pv=document.getElementById('cashPopV');
  if(pv){const b=state.bets.find(x=>x.id===pv.dataset.id),v=cashValue(b);pv.textContent=v==null?'⏸ suspendu':nf(v)+' '+CASH_CUR;const g=document.querySelector('[data-cashgo]');if(g)g.disabled=v==null}}
setInterval(cashTick,2000);
function openCash(id){const b=state.bets.find(x=>x.id===id),v=cashValue(b);if(v==null){toast('Encaissement indisponible pour le moment (match en pause ou cotes suspendues).');renderView();return}
  popup('<div class="pop-ic big">💸</div><h3>Encaisser ce pari ?</h3><p>Tu reçois <b id="cashPopV" data-id="'+b.id+'">'+nf(v)+' '+CASH_CUR+'</b> tout de suite et le pari s\'arrête là.'+(b.pay==='c'?'':'<br><small>Un encaissement est toujours payé en pièces.</small>')+'<br><small>Gain possible si tu attends la fin : '+nf(Math.round(b.stake*b.odds))+' '+bcur(b)+'</small></p><div class="pop-btns"><button class="pbtn" data-cashgo="'+b.id+'">💸 Encaisser maintenant</button><button class="pbtn ghost2" data-popclose="1">Je garde mon pari</button></div><p style="font-size:12px;opacity:.65;margin-top:8px">Le montant change avec le score et les cotes : il est recalculé au moment où tu valides.</p>')}
function doCash(id){const b=state.bets.find(x=>x.id===id),v=cashValue(b);closePop();
  if(v==null){toast('Trop tard : les cotes viennent de changer ou le match est en pause. Réessaie.');renderView();return}
  b.status='cash';b.payout=v;b.cashAt=Date.now();b.cashCur='c';state.coins+=v;
  save();renderAll();celebrate('💸','Pari encaissé !','<b>+'+nf(v)+' '+CASH_CUR+'</b> ajoutés. Bien joué !')}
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

