/* PronoClub — Rendu des écrans, accueil et « Mes paris en cours ». Fichier 6/10 de l'appli (ancien app.js, découpé le 24/12/2026 : même ordre, scripts classiques qui partagent leurs variables). */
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
  return '<button class="odd'+(on?' on':'')+(won?' wonopt':'')+'" data-sel="'+m.id+'|'+mk+'|'+o.id+'" '+(closed?'disabled':'')+'><span>'+esc(short||o.label)+'</span><b>'+foN(v)+'</b></button>';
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
  return installBanner()+guestBanner()+myLive()+amisCard()+hubMini(HB)+favH+tabs+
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
// Carte « Entre amis cette semaine » : sa place parmi ses amis (seulement avec au moins un ami)
function amisCard(){if(!session)return '';if(ui.boards.amis===undefined){ui.boards.amis=null;loadAmisBoard()}return '<div id="amisCard">'+amisCardIn()+'</div>'}
function amisCardIn(){
  const b=ui.boards.amis;if(!session||!Array.isArray(b))return '';
  const me=session.pseudo.toLowerCase(),L=b.filter(r=>!(r.deco&&r.deco.adm)),i=L.findIndex(r=>r.pseudo.toLowerCase()===me);
  if(i<0||L.length<2)return '';
  const v=r=>r.hebdo||0,moi=L[i],zero=L.every(r=>!v(r));let t,txt;
  if(zero){t='Entre amis cette semaine';txt='Personne n\'a encore gagné de diamants cette semaine : le premier pari gagnant prend la tête.'}
  else{t='Entre amis cette semaine : '+(i+1)+(i?'e':'er')+' sur '+L.length;
    if(i===0)txt='Tu mènes devant <b>'+esc(L[1].pseudo)+'</b>'+(v(moi)>v(L[1])?' (+'+nf(v(moi)-v(L[1]))+' 💎)':'')+'.';
    else txt=v(L[i-1])>v(moi)?'À <b>'+nf(v(L[i-1])-v(moi))+' 💎</b> de <b>'+esc(L[i-1].pseudo)+'</b>.':'À égalité avec <b>'+esc(L[i-1].pseudo)+'</b>.'}
  return '<button class="am-card" data-tab="chat" data-social="board" data-bmode="amis"><span class="am-ic">👥</span><span class="am-tx"><b>'+t+'</b><small>'+txt+'</small></span><span class="arr">›</span></button>';
}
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
    '<div class="ml-p">'+esc(x.pick||'')+' <b>'+fo(oSel(x,b))+'</b></div>'+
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
