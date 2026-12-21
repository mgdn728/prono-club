/* PronoClub — 3 jeux de casino classiques avec les vraies proportions de gains :
   Dragon contre Tigre, Andar Bahar, Limbo. Chargé après poulet.js. */

/* ---------- Dragon contre Tigre ----------
   Une carte chacun, la plus haute gagne (As = 1, Roi = 13).
   Dragon ou Tigre : ×2 ; en cas d'égalité la moitié de la mise est rendue (règle des casinos) → 96,2 %.
   Égalité : ×12 → 92,3 %. */
const DT_B={D:['Dragon',2],T:['Tigre',2],E:['Égalité',12]};
MG.dtSel='D';MG.dtH=[];
function dtParts(){const L=MG.dtL,sel=MG.dtSel,busy=gBusy;
  const side=k=>{const c=L&&L[k==='D'?'d':'t'],w=L&&!busy&&L.res===k;
    return '<div class="dt-side dt-'+k+(w?' win':'')+(L&&!busy&&L.res!==k&&L.res!=='E'?' lose':'')+'"><div class="dt-em">'+(k==='D'?'🐉':'🐯')+'</div><div class="dt-nm">'+DT_B[k][0]+'</div><div class="dt-slot">'+
      (c?cardHtml(c,(busy?'deal" style="animation-delay:'+(k==='D'?.15:.95)+'s':'')):'<div class="hl-c back">?</div>')+'</div></div>'};
  const msg=L&&!busy?'<div class="dt-msg '+L.res+'">'+(L.res==='E'?'Égalité !':DT_B[L.res][0]+' gagne')+'</div>':'<div class="dt-msg">'+(busy?'…':'Qui aura la plus haute carte ?')+'</div>';
  const beads='<div class="dt-road">'+(MG.dtH.length?MG.dtH.map(r=>'<i class="'+r+'">'+(r==='E'?'=':r)+'</i>').join(''):'<span>Historique des coups</span>')+'</div>';
  const st='<div class="dt-w">'+beads+'<div class="dt-tab">'+side('D')+'<div class="dt-vs">VS</div>'+side('T')+'</div>'+msg+
    '<div class="ch-p dt-p">'+Object.keys(DT_B).map(k=>'<button class="'+(sel===k?'on':'')+' b'+k+'" data-dts="'+k+'"'+(busy?' disabled':'')+'><b>'+DT_B[k][0]+'</b><small>'+mgM(DT_B[k][1])+'</small></button>').join('')+'</div></div>';
  return {stage:st+gFxHtml('dt'),ctl:gBetCtl('dt','🃏 Distribuer')}}
function dtPlay(){const bet=mgPre();if(!bet)return;const d=rCard(),t=rCard(),res=d.v>t.v?'D':t.v>d.v?'T':'E',sel=MG.dtSel;
  const win=res===sel?bet*DT_B[sel][1]:(res==='E'&&sel!=='E'?bet*.5:0);MG.dtL={d,t,res};
  mgGo('dt',bet,win,1700,()=>{MG.dtH.unshift(res);MG.dtH=MG.dtH.slice(0,26)})}

/* ---------- Andar Bahar ----------
   Une carte « joker » est retournée, puis on distribue une carte à gauche (Andar), une à droite (Bahar)…
   jusqu'à ce qu'une carte ait la même valeur que le joker. Andar reçoit la 1re carte : 52 % de chances.
   Andar ×1,86 → 96,7 % ; Bahar ×2,02 → 97 %. */
const AB_B={A:['Andar',1.86],B:['Bahar',2.02]};
MG.abSel='A';MG.abH=[];
const abCard=(c,cls,st)=>'<div class="ab-k'+(c.s===1||c.s===2?' red':'')+(cls?' '+cls:'')+'"'+(st?' style="'+st+'"':'')+'><b>'+CARD_V[c.v-1]+'</b><i>'+CARD_S[c.s]+'</i></div>';
function abParts(){const L=MG.abL,sel=MG.abSel,busy=gBusy;
  const row=k=>{let cs='';if(L){const mine=L.seq.map((c,i)=>[c,i]).filter(x=>(x[1]%2===0)===(k==='A')),show=mine.slice(-12),hid=mine.length-show.length;
      cs=(hid>0?'<em class="ab-more">+'+hid+'</em>':'')+show.map(([c,i])=>abCard(c,(i===L.seq.length-1?'hit':'')+(busy?' deal':''),busy?'animation-delay:'+(.55+i*L.dd).toFixed(2)+'s':'')).join('')}
    const w=L&&!busy&&L.res===k;
    return '<div class="ab-row ab-'+k+(w?' win':'')+'"><div class="ab-lb"><b>'+AB_B[k][0]+'</b><small>'+mgM(AB_B[k][1])+'</small></div><div class="ab-pile">'+(cs||'<span>—</span>')+'</div></div>'};
  const jk=L?cardHtml(L.j,'ab-j'+(busy?' deal':'')):'<div class="hl-c back ab-j">?</div>';
  const msg=L&&!busy?'<div class="dt-msg '+L.res+'">'+AB_B[L.res][0]+' gagne · '+L.seq.length+' carte'+(L.seq.length>1?'s':'')+'</div>':'<div class="dt-msg">'+(busy?'Distribution…':'Où tombera la carte du joker ?')+'</div>';
  const beads='<div class="dt-road">'+(MG.abH.length?MG.abH.map(r=>'<i class="'+r+'">'+r+'</i>').join(''):'<span>Historique des coups</span>')+'</div>';
  const st='<div class="ab-w">'+beads+row('A')+'<div class="ab-mid"><span>Joker</span>'+jk+'</div>'+row('B')+msg+
    '<div class="ch-p ab-p">'+Object.keys(AB_B).map(k=>'<button class="'+(sel===k?'on':'')+'" data-abs="'+k+'"'+(busy?' disabled':'')+'><b>'+AB_B[k][0]+'</b><small>'+mgM(AB_B[k][1])+' · '+(k==='A'?52:48)+' %</small></button>').join('')+'</div></div>';
  return {stage:st+gFxHtml('ab'),ctl:gBetCtl('ab','🃏 Distribuer')}}
function abPlay(){const bet=mgPre();if(!bet)return;const j=rCard(),seq=[];for(;;){const c=rCard();seq.push(c);if(c.v===j.v||seq.length>=300)break}
  const res=seq.length%2?'A':'B',sel=MG.abSel,n=seq.length,T=Math.min(4.2,.7+n*.22),dd=(T-.7)/n;
  MG.abL={j,seq,res,dd};mgGo('ab',bet,res===sel?bet*AB_B[sel][1]:0,Math.round((.55+T)*1000)+250,()=>{MG.abH.unshift(res);MG.abH=MG.abH.slice(0,26)})}

/* ---------- Limbo ----------
   Choisis un multiplicateur cible. Un multiplicateur est tiré : s'il atteint ta cible, tu gagnes mise × cible.
   Chance de gagner = 97 % ÷ cible → redistribution 97 % quel que soit le choix. */
const LB_CH=[1.5,2,3,5,10,50,100];
MG.lbT=2;MG.lbH=[];
const lbFmt=x=>'×'+(x>=1000?nf(Math.floor(x)):x.toFixed(2).replace('.',','));
function lbParts(){const L=MG.lbL,busy=gBusy,t=MG.lbT,ch=Math.min(97,97/t);
  const res=L&&!busy?(L.ok?'ok':'ko'):'';
  const st='<div class="lb-w"><div class="dt-road">'+(MG.lbH.length?MG.lbH.map(h=>'<i class="'+(h.ok?'D':'T')+' lb">'+lbFmt(h.r)+'</i>').join(''):'<span>Derniers tirages</span>')+'</div>'+
    '<div class="lb-sky '+res+'"><div class="lb-stars"></div><div class="lb-rk" id="lbR">🚀</div><div class="lb-num" id="lbN">'+(L&&!busy?lbFmt(L.r):'×1,00')+'</div>'+
    '<div class="lb-tg">Objectif <b>'+lbFmt(t)+'</b></div></div>'+
    '<div class="lb-info"><div><small>Chance de gagner</small><b>'+ch.toFixed(ch<1?3:2).replace('.',',')+' %</b></div><div><small>Gain si réussi</small><b>'+nf(Math.floor(bjBet()*t))+' 🪙</b></div></div></div>';
  const ctl='<div class="lb-ch">'+LB_CH.map(v=>'<button class="'+(v===t?'on':'')+'" data-lbt="'+v+'"'+(busy?' disabled':'')+'>'+lbFmt(v).replace(',00','')+'</button>').join('')+
    '<label class="lb-in">Autre <input id="lbIn" type="number" inputmode="decimal" min="1.01" max="10000" step="0.01" value="'+t+'"'+(busy?' disabled':'')+'></label></div>'+gBetCtl('lb','🚀 Lancer');
  return {stage:st+gFxHtml('lb'),ctl}}
function lbPlay(){const bet=mgPre();if(!bet)return;const t=MG.lbT,u=(bjRand(1e6)*1e6+bjRand(1e6))/1e12,r=Math.min(1e6,Math.max(1,Math.floor(.97/(1-u)*100)/100)),ok=r>=t;
  MG.lbL={r,t,ok};mgGo('lb',bet,ok?bet*t:0,1450,()=>{MG.lbH.unshift({r,ok});MG.lbH=MG.lbH.slice(0,14)});
  setTimeout(()=>{const n=document.getElementById('lbN'),rk=document.getElementById('lbR');if(!n)return;const t0=performance.now(),D=1050,lr=Math.log(r);
    const f=now=>{const k=Math.min(1,(now-t0)/D),e=1-Math.pow(1-k,3),v=Math.exp(lr*e);const el=document.getElementById('lbN');if(!el)return;el.textContent=lbFmt(Math.floor(v*100)/100);
      el.classList.toggle('pass',v>=t);const R=document.getElementById('lbR');if(R)R.style.transform='translate(-50%,'+(-Math.min(1,Math.log(v)/Math.log(Math.max(t*1.6,3)))*120)+'%) rotate('+(-8+e*8)+'deg)';
      if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)},30)}
function lbSetT(v){v=Math.round(Math.min(10000,Math.max(1.01,+v||2))*100)/100;MG.lbT=v}

/* ---------- clics ---------- */
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-dts],[data-abs],[data-lbt]');if(!t||gBusy)return;e.stopPropagation();
  if(t.dataset.dts)MG.dtSel=t.dataset.dts;else if(t.dataset.abs)MG.abSel=t.dataset.abs;else lbSetT(t.dataset.lbt);bjSnd('chip');gRefresh()},true);
document.addEventListener('change',e=>{if(e.target&&e.target.id==='lbIn'&&!gBusy){lbSetT(e.target.value);gRefresh()}});

/* ---------- enregistrement ---------- */
jxAdd('bc',{id:'dt',ic:'🐉',n:'Dragon contre Tigre',s:'Une carte chacun · la plus haute gagne · ×2 ou ×12'});
jxAdd('dt',{id:'ab',ic:'🃏',n:'Andar Bahar',s:'Où tombera la carte du joker ? · ×1,86 ou ×2,02'});
jxAdd('cr',{id:'lb',ic:'🚀',n:'Limbo',s:'Choisis ta cible · de ×1,01 à ×10 000'});
Object.assign(GXM,{dt:{c:'card',n:1,a:['#3a0b12','#e63946'],i:['🐉','🃏','🐯'],t:'×12'},ab:{c:'card',n:1,a:['#2b0a3d','#c77dff'],i:['🃏','⬅️','➡️'],t:'×2,02'},lb:{c:'inst',n:1,a:['#071a3a','#4cc9f0'],i:['🚀','✨','🎯'],t:'×10 000'}});
GM_HELP.dt='Une carte pour le <b>Dragon</b>, une pour le <b>Tigre</b> : la plus haute gagne (As = 1, Roi = 13, la couleur ne compte pas).<br>Dragon ou Tigre : <b>×2</b>. En cas d\'égalité, la moitié de ta mise t\'est rendue.<br>Égalité : <b>×12</b>.<br><br>Redistribution moyenne : 96,2 % (Dragon, Tigre), 92,3 % (Égalité).';
GM_HELP.ab='Une carte <b>joker</b> est retournée. Ensuite, une carte est posée à gauche (<b>Andar</b>), une à droite (<b>Bahar</b>), et ainsi de suite jusqu\'à ce qu\'une carte ait la même valeur que le joker. Le côté où elle tombe gagne.<br>Andar reçoit la première carte : 52 % de chances, gain <b>×1,86</b>.<br>Bahar : 48 % de chances, gain <b>×2,02</b>.<br><br>Redistribution moyenne : 96,7 à 97 %.';
GM_HELP.lb='Choisis un <b>multiplicateur cible</b> (de ×1,01 à ×10 000), puis lance. Un multiplicateur est tiré au hasard : s\'il atteint ta cible, tu gagnes ta mise × la cible.<br>Plus la cible est haute, plus c\'est rare : chance de gagner = 97 % ÷ cible (×2 → 48,5 %, ×10 → 9,7 %).<br><br>Redistribution moyenne : 97 %.';
MG_PLAY.dt=dtPlay;MG_PLAY.ab=abPlay;MG_PLAY.lb=lbPlay;
try{if(typeof ui!=='undefined'&&ui.tab==='bj'&&!ui.gmOpen)renderView()}catch(e){}
