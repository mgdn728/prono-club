/* PronoClub — Direct, Mes paris et Mes stats. Fichier 8/10 de l'appli (ancien app.js, découpé le 24/12/2026 : même ordre, scripts classiques qui partagent leurs variables). */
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
  return '<button class="odd'+(on?' on':'')+cl+'" data-sel="'+k+'"><span>'+esc(short||o.label)+'</span><b>'+(cl?(P.d==='up'?'<em>▲</em>':'<em>▼</em>'):'')+foN(v)+'</b></button>'}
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
    const tag=b.status==='pending'?'<span class="tag pending">En cours</span>':b.status==='cash'?'<span class="tag won">💸 Encaissé +'+nf(b.payout)+' '+(b.cashCur==='c'?'pièces':bcur(b))+'</span>':b.status==='won'?'<span class="tag won">Gagné +'+nf(b.payout)+' '+bcur(b)+'</span>':b.status==='void'?'<span class="tag pending">Annulé · mise rendue</span>':'<span class="tag lost">Perdu'+(b.refund?' · remboursé '+nf(b.refund)+' '+bcur(b):'')+'</span>';
    const lines=b.sels.map(x=>{const m=findMatch(x.matchId);let mark='',score='';
      if(m&&status(m)==='fini'){const o=getOpt(m,x.mk,x.opt),ok=o&&o.fn(m.s[0],m.s[1],m.s[2]);mark='<span class="mark '+(ok?'ok':'ko')+'">'+(ok?'✓':'✗')+'</span>';score=' · '+scoreTxt(m)}
      else if(m&&status(m)==='annule')score=' · '+m.x;
      else if(m&&status(m)==='live'){const l=selLive(x);score=l.sc?' · <span class="ml-lv">● '+esc(l.clk||'En direct')+' · '+l.sc[0]+'-'+l.sc[1]+'</span>':' · en cours';
        if(l.ok!=null)mark='<span class="ml-v '+(l.ok?'ml-ok':'ml-ko')+'">'+(l.ok?'Gagnant pour l\'instant':'Perdant pour l\'instant')+'</span>'}
      else score=' · '+hhmm(x.ko||(m&&m.ko));
      return '<div class="bl"><div><div><b>'+esc(x.pick)+'</b> <span style="color:var(--acc);font-weight:700">'+fo(oSel(x,b))+'</span></div><div class="s">'+esc(x.market)+'</div><div class="s">'+esc(x.match)+score+'</div></div>'+mark+'</div>'}).join('');
    const cv=b.status==='pending'?cashValue(b):null;
    return '<div class="bet '+(b.status==='cash'?'won':b.status)+'"><div class="bh"><b>'+b.type+(b.nx>1?' 🎆 ×'+b.nx:'')+(b.boost?' 🚀':'')+(b.shield?' 🛡️':'')+'</b>'+tag+'</div>'+lines+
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
  const exp=WL.reduce((s,b)=>s+(oBase(b)>1?1/oBase(b):0),0);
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
  const groups=(key,order)=>{const M=new Map();for(const b of WL){const k=key(b);if(!M.has(k))M.set(k,{n:0,w:0,e:0});const g=M.get(k);g.n++;if(b.status==='won')g.w++;g.e+=oBase(b)>1?1/oBase(b):0}
    const L=[...M.entries()].map(([k,g])=>({k,...g}));return order?L.sort((x,y)=>order.indexOf(x.k)-order.indexOf(y.k)):L.sort((x,y)=>y.n-x.n)};
  const tbl=(title,L)=>'<h4 class="st-h">'+title+'</h4><div class="st-tw"><table class="st-tb bs-tb"><tr><th></th><th>Paris</th><th>Réussite</th><th>Prévu</th></tr>'+
    L.map(g=>'<tr'+(g.n<BS_MIN?' class="few"':'')+'><td>'+esc(g.k)+'</td><td>'+g.n+'</td><td><span class="bs-bar"><i style="width:'+Math.round(g.w/g.n*100)+'%"></i></span>'+Math.round(g.w/g.n*100)+' %</td><td>'+Math.round(g.e/g.n*100)+' %</td></tr>').join('')+'</table></div>';
  const bySp=groups(bsSport),byMk=groups(b=>b.sels.length>1?'🧩 Combinés (plusieurs matchs)':bsCat(b.sels[0].mk)),byOd=groups(b=>bsOddsBand(oBase(b)||1),BS_BANDS);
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
  '<li>Chaque jour, vous recevez <b>'+nf(DAILY)+' pièces 🪙 en plus</b>. Les pièces se gardent d\'un jour à l\'autre : vous pouvez les économiser (les jours manqués sont rattrapés, 7 au maximum). Les pièces du jour s\'accumulent <b>jusqu\'à '+nf(DAILY_CAP)+' pièces</b> : au-dessus, vous n\'en recevez plus tant que vous ne redescendez pas sous ce plafond. Les pièces gagnées (jeux, bonus, cadeaux) ne sont pas plafonnées. <b>Vous ne perdez jamais vos pièces, même après une longue absence.</b></li>'+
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
