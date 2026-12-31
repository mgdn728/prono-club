/* PronoClub — Fiche complète d'un match (décembre 2026)
   Score et statut, compositions, statistiques, face-à-face, forme récente,
   comparaison, chronologie et pronostics des joueurs.
   Toutes les données viennent d'ESPN (ou des pronostics réels des joueurs) :
   si une donnée manque, la fiche le dit clairement, sans jamais inventer de chiffres. */
(function(){
'use strict';
const ESPN='https://site.api.espn.com/apis/site/v2/sports/';
const box=document.createElement('div');
box.className='fmv';box.id='fmView';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label','Fiche du match');
document.body.appendChild(box);

const F={open:false,id:null,m:null,j:null,err:null,at:0,busy:false,seq:0,tend:null,tab:'all',timer:null};
const E=s=>esc(s==null?'':s);
const num=v=>{const x=parseFloat(String(v==null?'':v).replace(',','.').replace('%',''));return isNaN(x)?null:x};
const dfr=t=>{const d=new Date(t);return isNaN(d)?'':d.toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:'numeric'})};
const NA=(txt)=>'<div class="fm-na"><i>ⓘ</i><span>'+txt+'</span></div>';

/* ---------- retrouver le match ---------- */
function findMatch(id){
  if(String(id).startsWith('L:'))return (typeof LV!=='undefined'&&LV[id])||null;
  for(const d in FIX){const m=(FIX[d]||[]).find(x=>x.id===id);if(m)return m}
  return null;
}
function espnRef(m){
  if(!m)return null;
  if(m.lv&&m.lv.lp&&m.lv.id)return {lp:m.lv.lp,ev:String(m.lv.id).split('-').pop()};
  if(m.lp&&m.e)return {lp:m.lp,ev:String(m.e).split('-').pop()};
  return null;
}
function liveRow(m){ // la ligne « direct » qui correspond à ce match, s'il est suivi en direct
  if(m.lv)return m.lv;
  if(!m.e||typeof LV==='undefined')return null;
  const x=LV['L:'+m.e];return x?x.lv:null;
}

/* ---------- chargement ESPN ---------- */
async function load(force){
  const m=F.m,ref=espnRef(m);if(!ref){F.j=null;F.err='noref';render();return}
  if(F.busy)return;if(!force&&F.j&&Date.now()-F.at<25000)return;
  F.busy=true;const seq=F.seq;
  try{
    const r=await fetch(ESPN+ref.lp+'/summary?event='+encodeURIComponent(ref.ev),{cache:'no-store'});
    if(!r.ok)throw new Error('http '+r.status);
    const j=await r.json();if(seq!==F.seq)return;
    F.j=j;F.err=null;F.at=Date.now();
  }catch(e){if(seq!==F.seq)return;if(!F.j)F.err='net'}
  F.busy=false;if(F.open&&seq===F.seq)render();
}
async function loadTend(){
  const seq=F.seq,id=F.id;
  try{const r=await rpc('tendances',{p_ids:[id]});if(seq!==F.seq)return;const T={};for(const x of r||[]){T[x.k]=T[x.k]||{};T[x.k][x.o]=x.n}F.tend=T}
  catch(e){if(seq!==F.seq)return;F.tend='err'}
  if(F.open)render();
}

/* ---------- lecture des données ESPN ---------- */
function comps(){const c=F.j&&F.j.header&&F.j.header.competitions&&F.j.header.competitions[0];return c||null}
function sides(){ // [domicile, extérieur] côté ESPN
  const c=comps();if(!c||!Array.isArray(c.competitors)||c.competitors.length<2)return null;
  const L=c.competitors,H=L.find(x=>x.homeAway==='home')||L[0],A=L.find(x=>x!==H)||L[1];return [H,A];
}
const tid=x=>String((x&&(x.team&&x.team.id||x.id))||'');
const tname=(x,i)=>i===0?F.m.home:F.m.away; // toujours les noms affichés sur PronoClub
const tlogo=x=>{const t=x&&x.team;if(!t)return '';return t.logo||(Array.isArray(t.logos)&&t.logos[0]&&t.logos[0].href)||''};

/* ---------- 1. score et statut ---------- */
function statusInfo(){
  const m=F.m,c=comps(),lr=liveRow(m);
  if(c&&c.status&&c.status.type){
    const ty=c.status.type,det=String(ty.shortDetail||ty.detail||'');
    if(ty.state==='in')return {k:'live',txt:/HT|Half/i.test(det)?'Mi-temps':(String(c.status.displayClock||'')&&m.sp==='foot'?String(c.status.displayClock):det)||'En direct'};
    if(ty.state==='post'){if(/postpon|cancel|abandon|suspend/i.test(String(ty.name||'')+' '+det))return {k:'off',txt:/postpon/i.test(String(ty.name||'')+det)?'Reporté':'Annulé'};
      return {k:'done',txt:'Terminé'+(/AET|ET\b/i.test(det)?' (a.p.)':'')+(/Pen/i.test(det)?' (t.a.b.)':'')}}
    return {k:'pre',txt:'Coup d\'envoi '+new Date(m.ko).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})+' · '+hhmm(m.ko)};
  }
  if(lr){if(lr.st==='in')return {k:'live',txt:(typeof liveClock==='function'?liveClock(lr):'')||'En direct'};if(lr.st==='post')return {k:'done',txt:lr.fin?'Annulé':'Terminé'}}
  const st=status(m);
  if(st==='annule')return {k:'off',txt:'Annulé'};
  if(st==='fini')return {k:'done',txt:'Terminé'};
  if(st==='live')return {k:'live',txt:'En cours'};
  return {k:'pre',txt:'Coup d\'envoi '+new Date(m.ko).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'short'})+' · '+hhmm(m.ko)};
}
function scoreOf(){ // score réel connu, sinon null
  const S=sides(),c=comps();
  if(S&&c&&c.status&&c.status.type&&c.status.type.state!=='pre'){const a=num(S[0].score&&S[0].score.value!=null?S[0].score.value:S[0].score),b=num(S[1].score&&S[1].score.value!=null?S[1].score.value:S[1].score);if(a!=null&&b!=null)return [a,b]}
  const lr=liveRow(F.m);if(lr&&lr.st!=='pre'&&Array.isArray(lr.s))return lr.s;
  if(Array.isArray(F.m.s))return [F.m.s[0],F.m.s[1]];
  return null;
}
function headHtml(){
  const m=F.m,S=sides(),st=statusInfo(),sc=scoreOf();
  const team=(i)=>{const x=S&&S[i],lg=tlogo(x),n=x?tname(x,i):(i===0?m.home:m.away);
    return '<div class="fm-tm"><span class="fm-lg">'+avatar(n)+(lg?'<img src="'+E(lg)+'" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">':'')+'</span><b>'+E(n)+'</b></div>'};
  const mid=sc?'<div class="fm-sc'+(st.k==='live'?' live':'')+'"><b>'+sc[0]+'</b><i>–</i><b>'+sc[1]+'</b></div>':'<div class="fm-sc vs"><span>'+(st.k==='pre'?hhmm(m.ko):'–')+'</span></div>';
  const c=comps(),venue=F.j&&F.j.gameInfo&&F.j.gameInfo.venue&&F.j.gameInfo.venue.fullName;
  return '<div class="fm-head"><div class="fm-comp">'+E(m.flag||'')+' '+E(m.comp)+'</div>'+
    '<div class="fm-board">'+team(0)+mid+team(1)+'</div>'+
    '<div class="fm-st st-'+st.k+'">'+(st.k==='live'?'<i class="fm-dot"></i>':'')+E(st.txt)+'</div>'+
    (venue?'<div class="fm-venue">📍 '+E(venue)+'</div>':'')+'</div>';
}

/* ---------- 2. compositions ---------- */
function lineupsHtml(){
  if(['tennis','mma'].includes(F.m.sp))return NA('Pas de composition d\'équipe pour ce sport.');
  const R=F.j&&Array.isArray(F.j.rosters)?F.j.rosters:[];
  const ok=R.filter(r=>Array.isArray(r.roster)&&r.roster.length);
  if(!ok.length)return NA(F.j?'Compositions pas encore publiées. Elles arrivent en général environ 1 h avant le coup d\'envoi.':'Compositions indisponibles pour ce match.');
  const S=sides(),ord=S?[tid(S[0]),tid(S[1])]:[];
  const sorted=ok.slice().sort((a,b)=>(a.homeAway==='home'?0:1)-(b.homeAway==='home'?0:1)||ord.indexOf(tid(a))-ord.indexOf(tid(b)));
  const col=(r,i)=>{
    const P=r.roster,st=P.filter(p=>p.starter),bn=P.filter(p=>!p.starter);
    const li=p=>'<li><em>'+E(p.jersey||'')+'</em><span>'+E(p.athlete&&(p.athlete.displayName||p.athlete.shortName)||'?')+'</span>'+(p.position&&p.position.abbreviation?'<small>'+E(p.position.abbreviation)+'</small>':'')+(p.subbedIn?'<i title="Entré en jeu">↑</i>':'')+(p.subbedOut?'<i class="out" title="Remplacé">↓</i>':'')+'</li>';
    return '<div class="fm-lu"><h5>'+E(r.team&&r.team.displayName?frn(r.team.displayName):(i?F.m.away:F.m.home))+(r.formation?' <small>'+E(r.formation)+'</small>':'')+'</h5>'+
      (st.length?'<ul>'+st.map(li).join('')+'</ul>':'<p class="fm-mut">Titulaires non communiqués.</p>')+
      (bn.length?'<details><summary>Remplaçants ('+bn.length+')</summary><ul>'+bn.map(li).join('')+'</ul></details>':'')+'</div>'};
  return '<div class="fm-lus">'+sorted.slice(0,2).map(col).join('')+'</div>';
}

/* ---------- 3. statistiques ---------- */
const SL={possessionPct:'Possession (%)',totalShots:'Tirs',shotsOnTarget:'Tirs cadrés',wonCorners:'Corners',foulsCommitted:'Fautes',yellowCards:'Cartons jaunes',redCards:'Cartons rouges',offsides:'Hors-jeu',saves:'Arrêts du gardien',totalPasses:'Passes',accuratePasses:'Passes réussies',passPct:'Précision des passes (%)',totalCrosses:'Centres',totalTackles:'Tacles',effectiveTackles:'Tacles réussis',interceptions:'Interceptions',blockedShots:'Tirs contrés',effectiveClearance:'Dégagements',totalLongBalls:'Longs ballons',
  fieldGoalPct:'Adresse aux tirs (%)',threePointFieldGoalPct:'Adresse à 3 points (%)',freeThrowPct:'Lancers francs (%)',totalRebounds:'Rebonds',offensiveRebounds:'Rebonds offensifs',defensiveRebounds:'Rebonds défensifs',assists:'Passes décisives',steals:'Interceptions',blocks:'Contres',turnovers:'Balles perdues',fouls:'Fautes',largestLead:'Plus grosse avance',pointsInPaint:'Points dans la raquette',fastBreakPoints:'Points en contre-attaque',
  shotsTotal:'Tirs',shots:'Tirs',hits:'Mises en échec',takeaways:'Récupérations',giveaways:'Pertes de palet',faceoffsWon:'Mises au jeu gagnées',faceoffPercent:'Mises au jeu gagnées (%)',powerPlayGoals:'Buts en supériorité',powerPlayOpportunities:'Supériorités numériques',penaltyMinutes:'Minutes de pénalité',
  totalYards:'Yards gagnés',firstDowns:'Premiers essais',turnoversTotal:'Pertes de balle',possessionTime:'Temps de possession',
  tries:'Essais',conversionGoals:'Transformations',penaltyGoals:'Pénalités réussies',metres:'Mètres parcourus',tackles:'Plaquages',missedTackles:'Plaquages manqués',lineoutsWon:'Touches gagnées',scrumsWon:'Mêlées gagnées',penaltiesConceded:'Pénalités concédées'};
function statsHtml2(){
  const st=statusInfo();
  const T=F.j&&F.j.boxscore&&Array.isArray(F.j.boxscore.teams)?F.j.boxscore.teams:[];
  if(T.length<2||!T.some(t=>Array.isArray(t.statistics)&&t.statistics.length))
    return NA(st.k==='pre'?'Les statistiques apparaîtront pendant le match.':'Statistiques indisponibles pour ce match.');
  const S=sides(),hid=S?tid(S[0]):'';
  const H=T.find(t=>tid(t)===hid)||T[0],A=T.find(t=>t!==H)||T[1];
  const map=t=>{const o={};for(const s of t.statistics||[])if(s&&s.name)o[s.name]=s;return o};
  const h=map(H),a=map(A);const rows=[];
  for(const k in SL){if(!h[k]||!a[k])continue;if(k==='shots'&&h.shotsTotal)continue;
    const vh=h[k].displayValue!=null?h[k].displayValue:h[k].value,va=a[k].displayValue!=null?a[k].displayValue:a[k].value;
    const nh=num(vh),na=num(va);if(nh==null&&na==null)continue;
    if(rows.length>=14)break;
    const tot=(nh||0)+(na||0),ph=tot?Math.round(100*(nh||0)/tot):50;
    const pct=/Pct|Percent|possession/i.test(k);
    const fmt=v=>E(String(v).replace('.',','))+(pct&&!/%/.test(String(v))?' %':'');
    rows.push('<div class="fm-srow"><div class="fm-sv"><b class="'+((nh||0)>(na||0)?'up':'')+'">'+fmt(vh)+'</b><span>'+SL[k].replace(' (%)','')+'</span><b class="'+((na||0)>(nh||0)?'up':'')+'">'+fmt(va)+'</b></div><div class="fm-sb"><i style="width:'+ph+'%"></i><i style="width:'+(100-ph)+'%"></i></div></div>');
  }
  if(!rows.length)return NA(st.k==='pre'?'Les statistiques apparaîtront pendant le match.':'Statistiques indisponibles pour ce match.');
  return '<div class="fm-leg"><span>'+E(F.m.home)+'</span><span>'+E(F.m.away)+'</span></div>'+rows.join('');
}

/* ---------- 4. face-à-face ---------- */
function h2hHtml(){
  const G=F.j&&Array.isArray(F.j.headToHeadGames)?F.j.headToHeadGames[0]:null;
  const ev=G&&Array.isArray(G.events)?G.events.slice(0,6):[];
  if(!ev.length){
    const x=F.m.stx&&F.m.stx.h;
    if(x&&(x[0]+x[1]+x[2]))return summaryWDL(x,'Sur les '+(x[0]+x[1]+x[2])+' dernières confrontations')+'<p class="fm-mut">Le détail des matchs n\'est pas disponible.</p>';
    return NA(F.j?'Aucune confrontation récente trouvée entre ces deux équipes.':'Historique des confrontations indisponible.');
  }
  const S=sides(),hid=S?tid(S[0]):'',base=tid(G.team),baseName=G.team&&G.team.displayName?frn(G.team.displayName):'';
  let w=[0,0,0];
  const rows=ev.map(e=>{
    const opp=e.opponent&&e.opponent.displayName?frn(e.opponent.displayName):'?';
    const g=String(e.gameResult||'').toUpperCase(); // résultat vu par l'équipe « base »
    const baseIsHome=base===hid;
    if(g==='W')w[baseIsHome?0:2]++;else if(g==='L')w[baseIsHome?2:0]++;else if(g==='D'||g==='T')w[1]++;
    let hn,an,hs,as;
    if(e.homeTeamId!=null&&e.homeTeamScore!=null&&e.awayTeamScore!=null){
      const bh=String(e.homeTeamId)===base;hn=bh?baseName:opp;an=bh?opp:baseName;hs=e.homeTeamScore;as=e.awayTeamScore;
    }else{const away=e.atVs==='@';hn=away?opp:baseName;an=away?baseName:opp;const p=String(e.score||'').split('-');hs=p[0]!=null?p[0].trim():'';as=p[1]!=null?p[1].trim():''}
    const hw=num(hs)>num(as),aw=num(as)>num(hs);
    return '<div class="fm-h2"><small>'+E(dfr(e.gameDate))+(e.leagueName?' · '+E(e.leagueName):'')+'</small><div><span class="'+(hw?'w':'')+'">'+E(hn)+'</span><b>'+E(hs)+' – '+E(as)+'</b><span class="'+(aw?'w':'')+'">'+E(an)+'</span></div></div>';
  }).join('');
  return summaryWDL(w,'Sur les '+ev.length+' dernières confrontations')+rows;
}
function summaryWDL(w,cap){const t=w[0]+w[1]+w[2]||1;
  return '<div class="fm-wdl"><div class="fm-wdl-n"><span><b>'+w[0]+'</b>'+E(F.m.home)+'</span><span><b>'+w[1]+'</b>Nuls</span><span><b>'+w[2]+'</b>'+E(F.m.away)+'</span></div>'+
    '<div class="fm-wdl-b"><i style="width:'+(100*w[0]/t)+'%"></i><i style="width:'+(100*w[1]/t)+'%"></i><i style="width:'+(100*w[2]/t)+'%"></i></div><p class="fm-mut">'+cap+'</p></div>'}

/* ---------- 5. forme récente ---------- */
const RES={W:'V',D:'N',T:'N',L:'D'};
function formOf(i){
  const S=sides(),id=S?tid(S[i]):'';
  const G=F.j&&Array.isArray(F.j.lastFiveGames)?F.j.lastFiveGames.find(t=>tid(t)===id)||F.j.lastFiveGames[i]:null;
  if(G&&Array.isArray(G.events)&&G.events.length)return G.events.slice(0,5).map(e=>({r:RES[String(e.gameResult||'').toUpperCase()]||'',opp:e.opponent&&e.opponent.displayName?frn(e.opponent.displayName):'',sc:e.score||'',d:e.gameDate,at:e.atVs}));
  const f=F.m.stx&&F.m.stx.f&&F.m.stx.f[i];
  if(f)return String(f).split('').slice(0,5).map(r=>({r}));
  return null;
}
function formHtml(){
  const fs=[formOf(0),formOf(1)];
  if(!fs[0]&&!fs[1])return NA(['tennis','mma'].includes(F.m.sp)?'Forme récente indisponible pour ce sport.':'Forme récente indisponible pour ce match.');
  const col=(f,i)=>{const n=i?F.m.away:F.m.home;
    if(!f)return '<div class="fm-fo"><h5>'+E(n)+'</h5>'+NA('Indisponible')+'</div>';
    const pts=f.reduce((a,x)=>a+(x.r==='V'?3:x.r==='N'?1:0),0);
    return '<div class="fm-fo"><h5>'+E(n)+'</h5><div class="fm-chips">'+f.map(x=>'<i class="fm-r r-'+E(x.r||'x')+'">'+E(x.r||'?')+'</i>').join('')+'</div>'+
      (F.m.sp==='foot'&&f.every(x=>x.r)?'<p class="fm-mut">'+pts+' points pris sur '+(f.length*3)+'</p>':'')+
      (f.some(x=>x.opp)?'<ul class="fm-fl">'+f.map(x=>'<li><i class="fm-r r-'+E(x.r||'x')+'">'+E(x.r||'?')+'</i><span>'+(x.at==='@'?'à ':'vs ')+E(x.opp)+'</span><b>'+E(x.sc)+'</b><small>'+E(dfr(x.d))+'</small></li>').join('')+'</ul>':'')+'</div>'};
  return '<div class="fm-fos">'+col(fs[0],0)+col(fs[1],1)+'</div><p class="fm-mut">V victoire · N nul · D défaite, du plus récent au plus ancien.</p>';
}

/* ---------- 6. comparaison ---------- */
function standRow(id){
  for(const g of (F.j&&F.j.standings&&F.j.standings.groups)||[]){
    const L=(g.standings&&g.standings.entries)||g.entries||[];
    const i=L.findIndex(x=>String(x.id||x.team&&x.team.id||x.teamId||'')===id||String(x.team&&x.team.id||'')===id);
    if(i>=0){const o={};for(const s of L[i].stats||[])o[s.name||s.type]=s.displayValue!=null?s.displayValue:s.value;if(o.rank==null)o.rank=i+1;return o}
  }
  return null;
}
function compareHtml(){
  const S=sides(),rows=[];
  const add=(lb,a,b,better)=>{if(a==null&&b==null)return;const na=num(a),nb=num(b);
    const wa=na!=null&&nb!=null&&(better==='low'?na<nb:na>nb),wb=na!=null&&nb!=null&&(better==='low'?nb<na:nb>na);
    rows.push('<div class="fm-cr"><b class="'+(wa?'up':'')+'">'+(a==null?'<em>–</em>':E(String(a).replace('.',',')))+'</b><span>'+lb+'</span><b class="'+(wb?'up':'')+'">'+(b==null?'<em>–</em>':E(String(b).replace('.',',')))+'</b></div>')};
  if(S){
    const s0=standRow(tid(S[0])),s1=standRow(tid(S[1]));
    if(s0||s1){
      add('Classement',s0&&s0.rank!=null?s0.rank+'e':null,s1&&s1.rank!=null?s1.rank+'e':null,'low');
      add('Points',s0&&s0.points,s1&&s1.points);
      add('Matchs joués',s0&&s0.gamesPlayed,s1&&s1.gamesPlayed,'none');
      add('Victoires',s0&&s0.wins,s1&&s1.wins);
      add('Nuls',s0&&s0.ties,s1&&s1.ties,'none');
      add('Défaites',s0&&s0.losses,s1&&s1.losses,'low');
      add('Buts marqués',s0&&s0.pointsFor,s1&&s1.pointsFor);
      add('Buts encaissés',s0&&s0.pointsAgainst,s1&&s1.pointsAgainst,'low');
    }else{
      const rec=x=>{const r=Array.isArray(x.record)?x.record[0]:x.records&&x.records[0];return r&&r.summary?r.summary:null};
      add('Bilan de la saison',rec(S[0]),rec(S[1]),'none');
    }
  }else if(F.m.stx&&F.m.stx.r&&(F.m.stx.r[0]||F.m.stx.r[1]))add('Classement',F.m.stx.r[0]?F.m.stx.r[0]+'e':null,F.m.stx.r[1]?F.m.stx.r[1]+'e':null,'low');
  const fs=[formOf(0),formOf(1)];
  if(fs[0]&&fs[1]&&F.m.sp==='foot'&&fs[0].length===fs[1].length&&fs[0].every(x=>x.r)&&fs[1].every(x=>x.r)){const p=f=>f.reduce((a,x)=>a+(x.r==='V'?3:x.r==='N'?1:0),0);add('Points sur les '+fs[0].length+' derniers matchs',p(fs[0]),p(fs[1]))}
  // probabilités tirées des cotes PronoClub (cotes réelles du match, marge retirée)
  let prob='';const o=F.m.o;
  if(Array.isArray(o)&&o.length>=2&&o.every(x=>x>1)){const inv=o.map(x=>1/x),s=inv.reduce((a,b)=>a+b,0),p=inv.map(x=>Math.round(100*x/s));
    const lab=o.length===3?[F.m.home,'Nul',F.m.away]:[F.m.home,F.m.away];
    prob='<h5 class="fm-sub">Chances selon les cotes</h5><div class="fm-prob">'+p.map((v,i)=>'<div><b>'+v+' %</b><span>'+E(lab[i])+'</span><small>cote '+foN(o[i])+'</small></div>').join('')+'</div><div class="fm-wdl-b">'+p.map(v=>'<i style="width:'+v+'%"></i>').join('')+'</div>';}
  if(!rows.length&&!prob)return NA('Données de comparaison indisponibles pour ce match.');
  return (rows.length?'<div class="fm-leg"><span>'+E(F.m.home)+'</span><span>'+E(F.m.away)+'</span></div>'+rows.join(''):NA('Classement et bilan indisponibles pour cette compétition.'))+prob;
}

/* ---------- 7. chronologie ---------- */
// Types d'événements ESPN → icône et libellé. Les repères de période (coup d'envoi, mi-temps, fin) ne concernent
// aucune équipe ; « Start Delay / End Delay » (pause fraîcheur, arrêt pour blessure ou vidéo) ne sont pas des coups d'envoi.
function evIcon(t){t=String(t||'').toLowerCase().replace(/[-_]/g,' ');
  if(/delay/.test(t))return ['',''];
  if(/disallow|annul|overturn|cancel/.test(t))return ['🚫','But refusé'];
  if(/own goal/.test(t))return ['⚽','But contre son camp'];
  if(/penalty.*(miss|saved)/.test(t))return ['❌','Penalty manqué'];
  if(/penalty/.test(t)&&/goal|scored/.test(t))return ['⚽','But sur penalty'];
  if(/goal/.test(t))return ['⚽','But'];
  if(/yellow.*red|second yellow/.test(t))return ['🟥','Deuxième carton jaune'];
  if(/yellow/.test(t))return ['🟨','Carton jaune'];
  if(/red/.test(t))return ['🟥','Carton rouge'];
  if(/substitution/.test(t))return ['🔁','Remplacement'];
  if(/var/.test(t))return ['📺','Vidéo (VAR)'];
  if(/kickoff|kick off/.test(t))return ['▶️','Coup d\'envoi','p'];
  if(/start.*(2nd|second)|second half/.test(t))return ['▶️','Reprise (2e mi-temps)','p'];
  if(/start.*(extra|overtime)/.test(t))return ['▶️','Début des prolongations','p'];
  if(/halftime|half time/.test(t))return ['⏸️','Mi-temps','p'];
  if(/shootout|penalties/.test(t))return ['🎯','Tirs au but','p'];
  if(/end.*(regular|match|game)|full time|^end$/.test(t))return ['🏁','Fin du match','p'];
  return ['',''];
}
function timelineHtml(){
  const st=statusInfo();
  const S=sides(),hid=S?tid(S[0]):'';
  let K=F.j&&Array.isArray(F.j.keyEvents)?F.j.keyEvents:[];
  const vus=new Set();
  let rows=K.map(k=>{const ic=evIcon(k.type&&(k.type.type||k.type.text));if(!ic[1])return null;
    const repere=ic[2]==='p';
    const who=repere?[]:(k.participants||[]).map(p=>p.athlete&&p.athlete.displayName).filter(Boolean);
    const side=repere||!k.team?-1:(tid(k.team)===hid?0:1);
    let txt=ic[1];if(who.length)txt+=' · '+(ic[1]==='Remplacement'&&who.length>1?who[0]+' ↔ '+who[1]:who.join(', '));
    const clk=k.clock&&k.clock.displayValue||'';
    // ESPN répète parfois un même repère (un par équipe, ou envoyé plusieurs fois) : on n'en garde qu'un
    const cle=repere?ic[1]:clk+'|'+txt+'|'+side;if(vus.has(cle))return null;vus.add(cle);
    return {clk:repere&&ic[1]==='Coup d\'envoi'?'':clk,ic:ic[0],txt,side,team:!repere&&k.team&&k.team.displayName?frn(k.team.displayName):'',but:ic[1].startsWith('But')&&ic[1]!=='But refusé',csc:ic[1]==='But contre son camp'}}).filter(Boolean);
  // Buts que le score ne compte pas : annulés après coup (souvent par la vidéo). On les affiche comme « But refusé ».
  const sc=scoreOf();
  if(sc&&rows.some(r=>r.but))for(const sd of [0,1]){
    const B=rows.filter(r=>r.but&&r.side===sd);let trop=B.length-(+sc[sd]||0);
    if(trop>0&&!rows.some(r=>r.csc))for(let n=B.length-1;n>=0&&trop>0;n--,trop--){const r=B[n];r.ic='🚫';r.txt=r.txt.replace(/^But( sur penalty)?/,'But refusé');r.but=false}
  }
  if(!rows.length&&F.j&&Array.isArray(F.j.scoringPlays))rows=F.j.scoringPlays.map(p=>({clk:(p.period&&p.period.number?'P'+p.period.number+' ':'')+(p.clock&&p.clock.displayValue||''),ic:'🎯',txt:'Point marqué'+(p.scoreValue?' (+'+p.scoreValue+')':'')+(p.awayScore!=null&&p.homeScore!=null?' · '+p.homeScore+'–'+p.awayScore:''),side:p.team?(tid(p.team)===hid?0:1):-1,team:p.team&&p.team.displayName?frn(p.team.displayName):''}));
  if(!rows.length&&Array.isArray((liveRow(F.m)||{}).buts)&&liveRow(F.m).buts.length)rows=liveRow(F.m).buts.map(b=>({clk:'',ic:'⚽',txt:(b[2]?'But contre son camp':'But')+(b[0]?' · '+b[0]:''),side:b[1]===1?0:1,team:''}));
  if(!rows.length)return NA(st.k==='pre'?'La chronologie démarrera au coup d\'envoi.':'Chronologie des événements indisponible pour ce match.');
  return '<ol class="fm-tl">'+rows.map(r=>'<li class="s'+r.side+'"><em>'+E(r.clk)+'</em><i>'+r.ic+'</i><span>'+E(r.txt)+(r.team?'<small>'+E(r.team)+'</small>':'')+'</span></li>').join('')+'</ol>';
}

/* ---------- 8. pronostics des joueurs ---------- */
function prosHtml(){
  const m=F.m;
  if(F.tend==null)return skel('lines',3);
  if(F.tend==='err')return NA('Pronostics des joueurs indisponibles pour le moment.');
  let mks=[];try{mks=marketsOf(m)||[]}catch(e){}
  const k=mks[0];const T=k&&F.tend[k.key];
  const tot=T?Object.values(T).reduce((a,b)=>a+b,0):0;
  if(!k||!tot)return NA('Aucun joueur n\'a encore parié sur ce match.')+(status(m)==='avenir'?'<button class="pbtn fm-bet" data-fmbet="1">Être le premier à parier</button>':'');
  const opts=k.opts(m);
  let h='<p class="fm-mut">'+tot+' pari'+(tot>1?'s':'')+' placé'+(tot>1?'s':'')+' par les joueurs de PronoClub sur « '+E(mkTitle(k,m))+' »'+(tot<5?' (encore peu de paris)':'')+'</p>';
  h+=opts.map(o=>{const n=T[o.id]||0,p=Math.round(100*n/tot);return '<div class="fm-pr"><div><span>'+E(o.label)+'</span><b>'+p+' %</b></div><div class="fm-bar"><i style="width:'+p+'%"></i></div><small>'+n+' joueur'+(n>1?'s':'')+'</small></div>'}).join('');
  const others=mks.slice(1).filter(x=>F.tend[x.key]).length;
  if(others)h+='<p class="fm-mut">Les joueurs ont aussi parié sur '+others+' autre'+(others>1?'s':'')+' type'+(others>1?'s':'')+' de pari pour ce match.</p>';
  if(status(m)==='avenir')h+='<button class="pbtn fm-bet" data-fmbet="1">Parier sur ce match</button>';
  return h;
}

/* ---------- affichage ---------- */
const SECS=[['all','Tout'],['pred','Prédiction'],['live','Direct'],['lu','Compos'],['st','Stats'],['h2h','Face-à-face'],['form','Forme'],['cmp','Comparaison'],['pros','Pronos']];
function sec(id,ic,title,body){return '<section class="fm-sec" id="fm-'+id+'"><h4><i>'+ic+'</i>'+title+'</h4>'+body+'</section>'}
function render(){
  if(!F.open)return;
  const m=F.m;
  if(!m){box.innerHTML='<div class="fm-top"><button class="fm-back" data-fmclose="1" aria-label="Retour">←</button><span>Fiche du match</span><i></i></div><div class="fm-body">'+NA('Ce match n\'est plus disponible.')+'</div>';return}
  const loading=!F.j&&!F.err&&espnRef(m);
  const keepY=box.scrollTop;
  let body;
  if(loading)body=skel('cards',3);
  else{
    const t=F.tab,show=k=>t==='all'||t===k;
    body=(F.err==='net'?NA('Impossible de joindre le service de données (ESPN). Les informations détaillées sont indisponibles pour le moment.'):F.err==='noref'?NA('Ce match n\'est pas relié au service de données : seules les informations PronoClub sont affichées.'):'')+
      (show('live')?sec('tl','⏱️','Chronologie',timelineHtml()):'')+
      (show('pred')&&typeof window.predHtml==='function'?sec('pred','🔮','Prédiction PronoClub',window.predHtml(m)||NA('Pas de cotes pour ce match : pas de prédiction.')):'')+
      (show('lu')?sec('lu','👕','Compositions',lineupsHtml()):'')+
      (show('st')?sec('st','📊','Statistiques du match',statsHtml2()):'')+
      (show('h2h')?sec('h2h','⚔️','Face-à-face',h2hHtml()):'')+
      (show('form')?sec('form','📈','Forme récente',formHtml()):'')+
      (show('cmp')?sec('cmp','⚖️','Comparaison des équipes',compareHtml()):'')+
      (show('pros')?sec('pros','👥','Pronostics des joueurs',prosHtml()):'');
  }
  const src=F.j?'<p class="fm-src">Données : ESPN · mises à jour '+(F.at?'à '+hhmm(F.at):'')+'. Pronostics : joueurs PronoClub. Une information absente n\'est jamais remplacée par une estimation.</p>':'';
  box.innerHTML='<div class="fm-top"><button class="fm-back" data-fmclose="1" aria-label="Retour">←</button><span>Fiche du match</span><button class="fm-sh" data-fmshare="1" aria-label="Partager">↗</button></div>'+
    headHtml()+'<nav class="fm-tabs">'+SECS.map(s=>'<button class="'+(F.tab===s[0]?'on':'')+'" data-fmtab="'+s[0]+'">'+s[1]+'</button>').join('')+'</nav>'+
    '<div class="fm-body">'+body+src+'</div>';
  box.scrollTop=keepY;
}

function open(id,push){
  const m=findMatch(id);
  F.open=true;F.id=id;F.m=m;F.j=null;F.err=null;F.at=0;F.tend=null;F.tab='all';F.seq++;
  box.classList.add('open');document.body.classList.add('pf-lock');
  if(push!==false){try{history.pushState({ov:'fiche',fiche:id},'')}catch(e){}}
  render();box.scrollTop=0;
  if(m){load(true);loadTend()}
  clearInterval(F.timer);
  F.timer=setInterval(()=>{if(!F.open||document.visibilityState!=='visible')return;
    const k=statusInfo().k;if(k==='live'||(k==='pre'&&F.m&&F.m.ko-Date.now()<90*60e3)){F.m=findMatch(F.id)||F.m;load(false)}},30000);
}
function close(){if(!F.open)return;F.open=false;F.seq++;clearInterval(F.timer);box.classList.remove('open');
  try{if(typeof ovLock==='function')ovLock();else document.body.classList.remove('pf-lock')}catch(e){document.body.classList.remove('pf-lock')}}
window.openFiche=open;window.closeFiche=close;window.ficheOpen=()=>F.open;

// le bouton « retour » du téléphone ferme la fiche en premier
if(typeof window.ovCloseTop==='function'){const o=window.ovCloseTop;window.ovCloseTop=function(){if(F.open){close();return}return o.apply(this,arguments)}}
if(typeof window.ovLock==='function'){const o=window.ovLock;window.ovLock=function(){o.apply(this,arguments);if(F.open)document.body.classList.add('pf-lock')}}

document.addEventListener('click',e=>{
  const f=e.target.closest('[data-fiche]');
  if(f){e.preventDefault();e.stopPropagation();open(f.dataset.fiche);return}
  if(!F.open||!box.contains(e.target))return;
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.fmclose){if(history.state&&history.state.ov==='fiche')history.back();else close();return}
  if(t.dataset.fmtab){F.tab=t.dataset.fmtab;render();box.scrollTop=0;return}
  if(t.dataset.fmbet){const id=F.id,m=F.m;if(history.state&&history.state.ov==='fiche')history.back();else close();
    setTimeout(()=>{ui.tab=m&&m.L?'live':'matchs';if(m&&!m.L){ui.sport=m.sp;ui.comp='all'}ui.open=id;renderView();if(typeof renderHeader==='function')renderHeader();
      const el=[...document.querySelectorAll('[data-open]')].find(x=>x.dataset.open===id);if(el)el.scrollIntoView({behavior:'smooth',block:'start'})},60);return}
  if(t.dataset.fmshare){const url=location.origin+location.pathname+'?match='+encodeURIComponent(F.id);const m=F.m;
    if(navigator.share)navigator.share({title:m?m.home+' – '+m.away:'PronoClub',url}).catch(()=>{});else if(typeof copyText==='function')copyText(url);return}
},true);

// lien direct : prono-club.fr/?match=ID
try{const q=new URLSearchParams(location.search).get('match');if(q){let n=0;const w=setInterval(()=>{n++;if(findMatch(q)||n>40){clearInterval(w);open(q)}},300)}}catch(e){}

// rafraîchit l'en-tête quand le direct change (score, minute)
setInterval(()=>{if(F.open&&F.m&&statusInfo().k==='live'){const m=findMatch(F.id);if(m)F.m=m;render()}},10000);
})();
