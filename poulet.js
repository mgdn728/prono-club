/* PronoClub — Cot-Cot Express : fais traverser le poulet entre les voitures.
   Vraie perspective 3D dessinée sur canvas : route, voitures en volumes éclairés, barrières, plaques, poulet animé.
   Chargé après jeux2.js (utilise jxFit, jxVib, GXM, jxAdd, GM_HELP, MG_PLAY). */

/* ---------- réglages et calculs ---------- */
const CK_LV=[['Facile',.92,20],['Moyen',.84,18],['Difficile',.72,16],['Extrême',.58,13]];
const ckMult=(lv,k)=>k<=0?1:Math.floor(.97/Math.pow(CK_LV[lv][1],k)*100)/100;
const ckFmt=m=>'×'+(m>=100?nf(Math.floor(m)):m>=10?m.toFixed(1).replace('.',','):m.toFixed(2).replace('.',','));
const CK_W=2.3,CK_ZB=-3.3,CK_HOP=.42,CK_SP=-34,CK_CAM={y:9.5,z:9.5,a:.73};
const CKX={lv:1,raf:0,t:0,last:0,camX:null,init:0,cars:[],bars:{},lanes:{},feath:[],dust:[],conf:[],skids:[],pend:null,runRef:null,shake:-9,pop:null,deadLane:0,
  ch:{x:-1.75,lane:0,st:'idle',t0:0,from:0,to:0}};
try{const v=localStorage.getItem('pc_cklv');if(v!=null&&v!==''&&+v>=0&&+v<CK_LV.length)CKX.lv=+v|0}catch(e){}
const ckRun=()=>MG.run&&MG.run.g==='ck'?MG.run:null;
const ckN=()=>{const r=ckRun();return CK_LV[r?r.lv:CKX.lv][2]};
const ckLX=j=>(j-.5)*CK_W,CK_X0=-1.75,ckXN=N=>N*CK_W+1.75;
const ckBounce=k=>{const n=7.5625,d=2.75;if(k<1/d)return n*k*k;if(k<2/d)return n*(k-=1.5/d)*k+.75;if(k<2.5/d)return n*(k-=2.25/d)*k+.9375;return n*(k-=2.625/d)*k+.984375};

/* ---------- sons ---------- */
function ckSnd(k){if(!bjSndOn())return;try{bjAC=bjAC||new(window.AudioContext||window.webkitAudioContext)();const a=bjAC,t=a.currentTime;if(a.state==='suspended')a.resume();
  const tone=(f,d,st,type,v,f2)=>{const o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t+st);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+st+d);g.gain.setValueAtTime(v||.08,t+st);g.gain.exponentialRampToValueAtTime(.0001,t+st+d);o.connect(g);g.connect(a.destination);o.start(t+st);o.stop(t+st+d+.02)};
  const noise=(d,st,type,fq,v,q)=>{const n=a.createBufferSource(),b=a.createBuffer(1,Math.max(1,Math.floor(a.sampleRate*d)),a.sampleRate),ch=b.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()*2-1;n.buffer=b;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=fq;if(q)fl.Q.value=q;const g=a.createGain();g.gain.setValueAtTime(v||.1,t+st);g.gain.exponentialRampToValueAtTime(.0001,t+st+d);n.connect(fl);fl.connect(g);g.connect(a.destination);n.start(t+st);n.stop(t+st+d+.02)};
  if(k==='cluck'){tone(760,.06,0,'square',.022,500);tone(860,.08,.08,'square',.02,540)}
  else if(k==='jump'){tone(380,.17,0,'sine',.09,900)}
  else if(k==='land'){tone(150,.1,0,'sine',.12,70);noise(.06,0,'lowpass',700,.05)}
  else if(k==='pop'){tone(240,.13,0,'triangle',.13,110);noise(.06,0,'bandpass',2000,.09,2)}
  else if(k==='screech'){noise(.6,0,'bandpass',2700,.07,10);tone(1900,.55,0,'sawtooth',.01,1250)}
  else if(k==='honk'){tone(415,.24,0,'square',.035);tone(523,.24,0,'square',.026);tone(415,.16,.3,'square',.035);tone(523,.16,.3,'square',.026)}
  else if(k==='splat'){tone(160,.26,0,'sine',.24,45);noise(.32,0,'lowpass',1000,.2)}
  else if(k==='zoom'){noise(.5,0,'bandpass',500,.14,.7);tone(180,.45,0,'sawtooth',.02,90)}
  else if(k==='win'){[523,659,784,1047,1319].forEach((f,i)=>tone(f,.24,i*.08,'triangle',.08))}
}catch(e){}}

/* ---------- dessin 3D : volumes éclairés ---------- */
const CK_LD=(()=>{const v=[-.35,.9,.45],n=Math.hypot(v[0],v[1],v[2]);return [v[0]/n,v[1]/n,v[2]/n]})();
const CK_F=[[4,7,6,5],[3,2,6,7],[0,4,5,1],[0,3,7,4],[1,5,6,2]]; /* dessus, avant (z+), arrière, gauche (x-), droite (x+) */
const ckRGB=h=>{const n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255]};
const ckEm=a=>{a.e=1;return a};
function ckSolid(c,P,cam,V,col,fc){let cx=0,cy=0,cz=0;for(const v of V){cx+=v[0];cy+=v[1];cz+=v[2]}cx/=8;cy/=8;cz/=8;
  const S=V.map(v=>P(v[0],v[1],v[2]));
  for(let i=0;i<5;i++){const F=CK_F[i],a=V[F[0]],b=V[F[1]],d=V[F[2]];
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2];
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const nl=Math.hypot(nx,ny,nz);if(nl<1e-6)continue;
    const mx=(a[0]+d[0])/2,my=(a[1]+d[1])/2,mz=(a[2]+d[2])/2;
    if(nx*(mx-cx)+ny*(my-cy)+nz*(mz-cz)<0){nx=-nx;ny=-ny;nz=-nz}
    if(nx*(cam.x-mx)+ny*(cam.y-my)+nz*(cam.z-mz)<=0)continue;
    const base=fc&&fc[i]||col,l=base.e?1:.5+.5*Math.max(0,(nx*CK_LD[0]+ny*CK_LD[1]+nz*CK_LD[2])/nl);
    const fs='rgb('+Math.min(255,base[0]*l|0)+','+Math.min(255,base[1]*l|0)+','+Math.min(255,base[2]*l|0)+')';
    c.beginPath();for(let k=0;k<4;k++){const s=S[F[k]];k?c.lineTo(s[0],s[1]):c.moveTo(s[0],s[1])}c.closePath();c.fillStyle=fs;c.fill();c.strokeStyle=fs;c.lineWidth=.6;c.stroke()}}
function ckBox(c,P,cam,x0,y0,z0,x1,y1,z1,col,fc){ckSolid(c,P,cam,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]],col,fc)}
/* volume au dessus rétréci : pare-brise et lunette inclinés */
function ckCab(c,P,cam,x0,x1,y0,y1,z0,z1,ix,iz0,iz1,col,fc){ckSolid(c,P,cam,[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1],[x0+ix,y1,z0+iz0],[x1-ix,y1,z0+iz0],[x1-ix,y1,z1-iz1],[x0+ix,y1,z1-iz1]],col,fc)}

/* ---------- voitures ---------- */
const CK_TYPES=[{t:'sedan',len:3.5,w:1.62,p:.38},{t:'taxi',len:3.5,w:1.62,p:.13},{t:'sport',len:3.7,w:1.74,p:.16},{t:'van',len:4.1,w:1.76,p:.18},{t:'truck',len:5.6,w:1.9,p:.15}];
const CK_PAL=['#e63946','#1d6fe0','#2a9d8f','#eef1f4','#2b2d42','#f77f00','#7b2cbf','#0f9d58','#b8c0cc','#9b1d2e','#3a86ff','#ffbe0b'].map(ckRGB);
const CK_TYRE=[24,26,32],CK_GLASS=[40,62,90],CK_DARK=[46,49,58],CK_PLATE=[240,240,232],CK_HEAD=ckEm([255,247,214]);
function ckSpawn(j,o){o=o||{};let T0=o.type?CK_TYPES.find(x=>x.t===o.type):null;
  if(!T0){let r=Math.random();for(const x of CK_TYPES){if(r<x.p){T0=x;break}r-=x.p}T0=T0||CK_TYPES[0]}
  const pick=()=>CK_PAL[(Math.random()*CK_PAL.length)|0];
  const car={lane:j,x:ckLX(j),z:o.z!=null?o.z:CK_SP,v:o.v||17+Math.random()*7,len:T0.len,w:T0.w,t:T0.t,rgb:T0.t==='taxi'?[255,196,0]:pick(),rgb2:Math.random()<.55?[236,238,242]:pick(),stopAt:o.stopAt,killer:!!o.killer,jolt:null};
  car.v0=car.v;CKX.cars.push(car);return car}
function ckShine(c,P,x0,x1,y0,y1,z1,ix,iz1){const L=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],BL=P(x0,y0,z1),BR=P(x1,y0,z1),TR=P(x1-ix,y1,z1-iz1),TL=P(x0+ix,y1,z1-iz1);
  const p1=L(BL,BR,.18),p2=L(BL,BR,.34),p3=L(TL,TR,.5),p4=L(TL,TR,.34);c.beginPath();c.moveTo(p1[0],p1[1]);c.lineTo(p2[0],p2[1]);c.lineTo(p3[0],p3[1]);c.lineTo(p4[0],p4[1]);c.closePath();c.fillStyle='rgba(255,255,255,.2)';c.fill()}
function ckCar(c,P,cam,o,T){const x=o.x,z=o.z,L=o.len,hw=o.w/2,col=o.rgb,y=o.jolt!=null?Math.sin((T-o.jolt)*26)*.05*Math.exp(-(T-o.jolt)*5):0;
  for(const wz of[z-.85,z-L+.9])for(const sd of[-1,1]){const wx=x+sd*(hw-.2);ckBox(c,P,cam,wx-.16,0,wz-.36,wx+.16,.6,wz+.36,CK_TYRE)}
  let yl=.56;
  if(o.t==='truck'){
    ckBox(c,P,cam,x-hw-.04,.36+y,z-L,x+hw+.04,2.45+y,z-2.05,o.rgb2);
    ckBox(c,P,cam,x-hw,.3+y,z-1.95,x+hw,1.05+y,z,col);
    ckCab(c,P,cam,x-hw,x+hw,1.05+y,1.78+y,z-1.95,z,.06,0,.3,col,[col,CK_GLASS,col,CK_GLASS,CK_GLASS]);ckShine(c,P,x-hw,x+hw,1.05+y,1.78+y,z,.06,.3);yl=.64}
  else if(o.t==='van'){
    ckBox(c,P,cam,x-hw,.28+y,z-L,x+hw,.95+y,z,col);
    ckCab(c,P,cam,x-hw+.05,x+hw-.05,.95+y,1.72+y,z-L+.1,z-.3,.05,0,.6,col,[col,CK_GLASS]);ckShine(c,P,x-hw+.05,x+hw-.05,.95+y,1.72+y,z-.3,.05,.6);yl=.6}
  else{const sp=o.t==='sport',yb=sp?.2:.26,yt=sp?.62:.84,hc=sp?.36:.5;
    ckBox(c,P,cam,x-hw,yb+y,z-L,x+hw,yt+y,z,col);
    ckCab(c,P,cam,x-hw+.1,x+hw-.1,yt+y,yt+hc+y,z-L*(sp?.72:.78),z-L*(sp?.3:.27),.09,.3,.45,CK_GLASS,[col]);ckShine(c,P,x-hw+.1,x+hw-.1,yt+y,yt+hc+y,z-L*(sp?.3:.27),.09,.45);
    if(o.t==='taxi')ckBox(c,P,cam,x-.3,yt+hc+y,z-L*.58,x+.3,yt+hc+.2+y,z-L*.48,[255,236,140]);
    yl=sp?.42:.56}
  const yb2=(o.t==='truck'?.3:.24)+y;
  ckBox(c,P,cam,x-hw+.02,yb2-.06,z-.02,x+hw-.02,yb2+.18,z+.1,CK_DARK);
  ckBox(c,P,cam,x-.27,yb2,z+.1,x+.27,yb2+.13,z+.13,CK_PLATE);
  for(const sd of[-1,1]){const lx=x+sd*(hw-.33);ckBox(c,P,cam,lx-.18,yl+y,z-.02,lx+.18,yl+.13+y,z+.05,CK_HEAD)}}

/* ---------- barrière qui tombe pour protéger le poulet ---------- */
function ckBarrier(c,P,cam,x,b,T){let y=(1-ckBounce(Math.min(1,(T-b.t0)/.55)))*4.2;if(b.up!=null)y=Math.min(9,(T-b.up)*16);
  const x0=x-1.02,x1=x+1.02,z0=CK_ZB-.2,z1=CK_ZB+.2,y0=y+.14,y1=y+.62;
  for(const sd of[-1,1])ckBox(c,P,cam,x+sd*.72-.09,y,z0-.14,x+sd*.72+.09,y0,z1+.14,CK_DARK);
  ckBox(c,P,cam,x0,y0,z0,x1,y1,z1,[244,244,246]);
  const poly=(pts,fs)=>{c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fillStyle=fs;c.fill()};
  for(let i=0;i<6;i+=2){const a=x0+i*(x1-x0)/6,e=x0+(i+1)*(x1-x0)/6;
    poly([P(a,y0,z1+.004),P(e,y0,z1+.004),P(e,y1,z1+.004),P(a,y1,z1+.004)],'rgb(178,30,42)');
    poly([P(a,y1+.004,z1),P(e,y1+.004,z1),P(e,y1+.004,z0),P(a,y1+.004,z0)],'rgb(214,40,52)')}
  const q=P(x,y1+.1,CK_ZB),on=Math.sin(T*8)>0,rr=Math.max(2,.12*q[2]);c.fillStyle=on?'#ffb703':'#8a5d00';c.beginPath();c.arc(q[0],q[1],rr,0,7);c.fill();
  if(on){const g=c.createRadialGradient(q[0],q[1],0,q[0],q[1],rr*5);g.addColorStop(0,'rgba(255,183,3,.5)');g.addColorStop(1,'rgba(255,183,3,0)');c.fillStyle=g;c.beginPath();c.arc(q[0],q[1],rr*5,0,7);c.fill()}}

/* ---------- plaques avec le multiplicateur, posées sur chaque voie ---------- */
function ckPlate(c,P,x,j,st,T,lv){const o=P(x,0,0),ex=P(x+1,0,0),ez=P(x,0,1),u=P(x,.12,0)[1]-o[1];
  const A=ex[0]-o[0],B=ex[1]-o[1],C=ez[0]-o[0],D=ez[1]-o[1],R=.86*(st==='next'?1+.05*Math.sin(T*6):1);
  const k={fut:['#1f242e','#4a5262','#2f3542','#dfe5ef'],next:['#7a4d00','#ffe08a','#f4a300','#2a1700'],ok:['#0b5a3d','#5ff0b9','#14a874','#04170f'],ko:['#16191f','#3b414e','#262b35','#ff7a8a']}[st];
  c.save();c.transform(A,B,C,D,o[0],o[1]);c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(.08,.1,R+.05,R+.05,0,0,7);c.fill();c.fillStyle=k[0];c.beginPath();c.ellipse(0,0,R,R,0,0,7);c.fill();c.restore();
  c.save();c.transform(A,B,C,D,o[0],o[1]+u);
  if(st==='next'){c.shadowColor='rgba(255,209,102,.95)';c.shadowBlur=18}
  const g=c.createRadialGradient(-.3,-.35,.1,0,0,R);g.addColorStop(0,k[1]);g.addColorStop(1,k[2]);c.fillStyle=g;c.beginPath();c.ellipse(0,0,R,R,0,0,7);c.fill();c.shadowBlur=0;
  c.strokeStyle='rgba(255,255,255,.3)';c.lineWidth=.05;c.beginPath();c.ellipse(0,0,R*.8,R*.8,0,0,7);c.stroke();
  if(st==='fut'){c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=.04;for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(-R*.75,i*.2);c.lineTo(R*.75,i*.2);c.stroke()}}
  c.scale(.01,.01);c.fillStyle=k[3];c.font='900 44px Inter,sans-serif';c.textAlign='center';c.textBaseline='middle';
  const s=ckFmt(ckMult(lv,j)),w=c.measureText(s).width;if(w>138)c.font='900 '+Math.floor(44*138/w)+'px Inter,sans-serif';
  if(st!=='fut'){c.lineWidth=6;c.strokeStyle=st==='next'?'rgba(255,240,200,.7)':'rgba(0,0,0,.25)';c.strokeText(s,0,4)}
  c.fillText(s,0,4);c.restore()}

/* ---------- le poulet (dessiné face à la droite, en volume) ---------- */
function ckChicken(c,sx,sy,s,o){s*=1.22;c.save();c.translate(sx,sy);const sq=o.sq||0;c.scale(s*(1+sq*.55),-s*(1-sq));if(o.rot)c.rotate(-o.rot);
  const ol='rgba(70,55,40,.35)';c.lineJoin='round';c.lineCap='round';
  c.strokeStyle='#e58a12';c.lineWidth=.09;
  for(const lx of[-.13,.13]){c.beginPath();if(o.legs){c.moveTo(lx,.52);c.lineTo(lx+.14,.38);c.lineTo(lx+.02,.3)}else{c.moveTo(lx,.52);c.lineTo(lx+.05,.27);c.lineTo(lx,.05)}c.stroke();
    if(!o.legs){c.lineWidth=.07;c.beginPath();c.moveTo(lx-.09,.04);c.lineTo(lx+.21,.04);c.moveTo(lx,.04);c.lineTo(lx+.15,.13);c.stroke();c.lineWidth=.09}}
  [[1.0,.95],[.55,1.0],[.15,.9]].forEach(([a,l])=>{c.save();c.translate(-.5,1.02);c.rotate(a);const g=c.createLinearGradient(0,0,.32*l,0);g.addColorStop(0,'#e6ddcf');g.addColorStop(1,'#ffffff');c.fillStyle=g;c.beginPath();c.ellipse(.17*l,0,.25*l,.1,0,0,7);c.fill();c.strokeStyle=ol;c.lineWidth=.025;c.stroke();c.restore()});
  let g=c.createRadialGradient(-.2,1.2,.05,0,.92,.8);g.addColorStop(0,'#ffffff');g.addColorStop(.6,'#f2ede4');g.addColorStop(1,'#c7b9a4');
  c.fillStyle=g;c.beginPath();c.ellipse(0,.92,.64,.55,0,0,7);c.fill();c.strokeStyle=ol;c.lineWidth=.03;c.stroke();
  c.save();c.translate(.08,1.02);c.rotate(o.wing||0);g=c.createLinearGradient(0,.1,0,-.3);g.addColorStop(0,'#fbf8f2');g.addColorStop(1,'#d6cab7');c.fillStyle=g;c.beginPath();c.ellipse(-.2,-.08,.36,.22,-.2,0,7);c.fill();c.stroke();
  c.strokeStyle='rgba(120,100,80,.3)';c.lineWidth=.022;c.beginPath();c.moveTo(-.42,-.1);c.quadraticCurveTo(-.2,-.2,0,-.12);c.moveTo(-.4,-.02);c.quadraticCurveTo(-.2,-.1,.02,-.04);c.stroke();c.restore();
  g=c.createRadialGradient(.36,1.62,.04,.46,1.5,.42);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#dbd0c0');c.fillStyle=g;c.beginPath();c.arc(.46,1.5,.35,0,7);c.fill();c.strokeStyle=ol;c.lineWidth=.03;c.stroke();
  c.fillStyle='#e0313f';[[.32,1.83,.1],[.45,1.89,.12],[.58,1.83,.1]].forEach(([x,y,r])=>{c.beginPath();c.arc(x,y,r,0,7);c.fill()});
  c.beginPath();c.ellipse(.74,1.28,.07,.11,0,0,7);c.fill();
  c.fillStyle='#f7a21b';c.beginPath();c.moveTo(.76,1.57);c.lineTo(1.05,1.48);c.lineTo(.76,1.4);c.closePath();c.fill();
  c.fillStyle='#d77f0c';c.beginPath();c.moveTo(.76,1.48);c.lineTo(1.03,1.47);c.lineTo(.76,1.4);c.closePath();c.fill();
  c.fillStyle='rgba(255,120,130,.35)';c.beginPath();c.ellipse(.52,1.4,.09,.05,0,0,7);c.fill();
  if(o.blink){c.strokeStyle='#26221d';c.lineWidth=.04;c.beginPath();c.moveTo(.52,1.59);c.lineTo(.68,1.59);c.stroke()}
  else{const er=o.scared?.135:.1;c.fillStyle='#fff';c.beginPath();c.arc(.6,1.59,er,0,7);c.fill();c.strokeStyle=ol;c.lineWidth=.02;c.stroke();
    c.fillStyle='#17161a';c.beginPath();c.arc(o.scared?.6:.63,1.59,o.scared?.045:.065,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(.65,1.62,.022,0,7);c.fill();
    if(o.scared){c.strokeStyle='#26221d';c.lineWidth=.035;c.beginPath();c.moveTo(.46,1.8);c.lineTo(.72,1.77);c.stroke()}}
  c.restore()}
function ckDrawChicken(c,P,T){const ch=CKX.ch,t=T-ch.t0;let x=ch.x,y=0,sq=0,rot=0,wing=-.15,legs=0,blink=false,scared=false,dx=0;
  if(ch.st==='idle'){sq=Math.sin(T*3.1)*.022;blink=(T%3.3)<.12;wing=-.15+Math.sin(T*3.1)*.04}
  else if(ch.st==='wait'){sq=.15*Math.min(1,t/.1);wing=-.05}
  else if(ch.st==='hop'){const k=Math.min(1,t/CK_HOP),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;x=ch.from+(ch.to-ch.from)*e;y=Math.sin(Math.PI*k)*1.25;sq=-.16*Math.sin(Math.PI*k);rot=(.5-k)*.4;wing=-.3+Math.sin(T*40)*.75;legs=1}
  else if(ch.st==='land'){sq=.22*Math.max(0,1-t/.18)}
  else if(ch.st==='scared'){scared=true;dx=Math.sin(T*70)*.035;wing=.5+Math.sin(T*34)*.35;sq=-.05}
  else if(ch.st==='cash'||ch.st==='win'){const k=t*2.4;y=Math.abs(Math.sin(k*Math.PI))*.7*Math.max(.3,1-t/3);wing=-.3+Math.sin(T*30)*.8;legs=y>.08?1:0}
  const p=P(x+dx,y,0);ckChicken(c,p[0],p[1],p[2],{sq,rot,wing,legs,blink,scared});
  if(scared){const q=P(x+.4,3.25,0),s=q[2];c.save();c.globalAlpha=Math.min(1,t*8);c.fillStyle='#fff';c.beginPath();c.ellipse(q[0],q[1],.36*s,.4*s,0,0,7);c.fill();
    c.beginPath();c.moveTo(q[0]-.12*s,q[1]+.33*s);c.lineTo(q[0]-.3*s,q[1]+.6*s);c.lineTo(q[0]+.06*s,q[1]+.36*s);c.fill();
    c.fillStyle='#e0313f';c.font='900 '+Math.round(.6*s)+'px Archivo,Inter,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('!',q[0],q[1]+.03*s);c.restore()}}
/* poulet aplati sur la route (dessiné à plat dans le plan du sol) */
function ckFlat(c,P,x){const o=P(x,0,0),ex=P(x+1,0,0),ez=P(x,0,1);c.save();c.transform(ex[0]-o[0],ex[1]-o[1],ez[0]-o[0],ez[1]-o[1],o[0],o[1]);
  c.fillStyle='rgba(0,0,0,.22)';c.beginPath();c.ellipse(.05,.08,1.05,.68,0,0,7);c.fill();
  c.strokeStyle='#e58a12';c.lineWidth=.09;c.lineCap='round';c.beginPath();c.moveTo(-.7,-.25);c.lineTo(-1.15,-.5);c.moveTo(-.72,.25);c.lineTo(-1.18,.48);c.stroke();
  const g=c.createRadialGradient(-.2,-.2,.1,0,0,1);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#d9cfbf');c.fillStyle=g;c.beginPath();c.ellipse(0,0,.95,.58,0,0,7);c.fill();
  c.fillStyle='#e0313f';[[.72,-.3,.13],[.88,-.12,.14],[.92,.1,.12]].forEach(([a,b,r])=>{c.beginPath();c.arc(a,b,r,0,7);c.fill()});
  c.fillStyle='#f7a21b';c.beginPath();c.moveTo(.9,-.14);c.lineTo(1.3,0);c.lineTo(.9,.14);c.closePath();c.fill();
  c.strokeStyle='#26221d';c.lineWidth=.06;[[.62,-.18],[.62,.18]].forEach(([a,b])=>{c.beginPath();c.moveTo(a-.08,b-.08);c.lineTo(a+.08,b+.08);c.moveTo(a+.08,b-.08);c.lineTo(a-.08,b+.08);c.stroke()});
  c.restore()}
function ckFeather(c,P,f){const p=P(f.x,f.y,f.z),s=p[2]*f.s;c.save();c.translate(p[0],p[1]);c.rotate(f.r);c.fillStyle='#fbf8f2';c.beginPath();c.ellipse(0,0,.17*s,.06*s,0,0,7);c.fill();
  c.strokeStyle='rgba(150,130,110,.6)';c.lineWidth=Math.max(.5,.012*s);c.beginPath();c.moveTo(-.17*s,0);c.lineTo(.17*s,0);c.stroke();c.restore()}
function ckDust(x,z,n){for(let i=0;i<n;i++)CKX.dust.push({x,z,a:Math.random()*6.28,t0:CKX.t,d:.4+Math.random()*.5})}

/* ---------- décor : lampadaires, poulailler, œuf d'or ---------- */
function ckLamp(c,P,cam,x,z,sd){const g=[72,78,90];ckBox(c,P,cam,x-.07,0,z-.07,x+.07,3.3,z+.07,g);ckBox(c,P,cam,Math.min(x,x+sd*.95),3.18,z-.05,Math.max(x,x+sd*.95),3.28,z+.05,g);
  const lx=x+sd*.85;ckBox(c,P,cam,lx-.22,3.04,z-.13,lx+.22,3.2,z+.13,[58,62,72],[[58,62,72],[58,62,72]])}
function ckCoop(c,P,cam){ckBox(c,P,cam,-9,0,-18,-6.2,1.7,-15,[196,64,52]);
  ckSolid(c,P,cam,[[-9.25,1.7,-18.25],[-5.95,1.7,-18.25],[-5.95,1.7,-14.75],[-9.25,1.7,-14.75],[-7.6,2.7,-18.25],[-7.6,2.7,-18.25],[-7.6,2.7,-14.75],[-7.6,2.7,-14.75]],[86,58,44]);
  ckBox(c,P,cam,-7.95,0,-15,-7.25,1,-14.96,[70,36,24])}
function ckEgg(c,P,x,z,T){const o=P(x,0,z),ex=P(x+1,0,z),ez=P(x,0,z+1);c.save();c.transform(ex[0]-o[0],ex[1]-o[1],ez[0]-o[0],ez[1]-o[1],o[0],o[1]);
  c.fillStyle='#7a5230';c.beginPath();c.ellipse(0,0,.95,.85,0,0,7);c.fill();c.strokeStyle='#c99a5b';c.lineWidth=.05;for(let i=0;i<14;i++){const a=i*.45;c.beginPath();c.moveTo(Math.cos(a)*.4,Math.sin(a)*.35);c.lineTo(Math.cos(a+.6)*.92,Math.sin(a+.6)*.8);c.stroke()}c.restore();
  const q=P(x,.62,z),e=q[2],g=c.createRadialGradient(q[0]-.15*e,q[1]-.25*e,.05*e,q[0],q[1],.62*e);g.addColorStop(0,'#fff6c8');g.addColorStop(.45,'#ffd166');g.addColorStop(1,'#a86a00');
  c.fillStyle=g;c.beginPath();c.ellipse(q[0],q[1],.42*e,.56*e,0,0,7);c.fill();
  for(let i=0;i<3;i++){const a=T*1.4+i*2.1,sx=q[0]+Math.cos(a)*.78*e,sy=q[1]+Math.sin(a)*.55*e,sz=(.07+.04*Math.sin(T*5+i))*e;c.fillStyle='#fff8d6';c.beginPath();
    for(let k=0;k<8;k++){const r=k%2?sz*.3:sz,b=k*Math.PI/4;c.lineTo(sx+Math.cos(b)*r,sy+Math.sin(b)*r)}c.closePath();c.fill()}}
function ckFlag(c,P,cam,x,z,T){ckBox(c,P,cam,x-.06,0,z-.06,x+.06,3,z+.06,[230,232,236]);const p=P(x,3,z),s=p[2];
  for(let i=0;i<5;i++)for(let k=0;k<3;k++){const w=Math.sin(T*5-i*.8)*.08*s;c.fillStyle=(i+k)%2?'#111':'#fff';c.fillRect(p[0]+i*.24*s,p[1]+k*.22*s+w,.25*s,.23*s)}}

/* ---------- logique : trafic, saut, barrière, accident ---------- */
function ckClearLane(j){CKX.cars=CKX.cars.filter(c=>!(c.lane===j&&!c.killer&&c.stopAt==null&&c.z<-27));
  for(const c of CKX.cars)if(c.lane===j&&!c.killer&&c.stopAt==null){c.v=Math.max(c.v,30);c.v0=Math.max(c.v0||0,30)}}
function ckReset(){const T=CKX.t;for(const j in CKX.bars){const b=CKX.bars[j];if(b.up==null)b.up=T}
  for(const c of CKX.cars)if(c.stopAt!=null){c.stopAt=null;c.v0=Math.max(c.v0||0,18)}
  CKX.skids=[];CKX.feath=[];CKX.conf=[];CKX.deadLane=0;CKX.pend=null;CKX.pop=null;
  const ch=CKX.ch;if(ch.lane!==0||ch.st!=='idle')ckDust(CK_X0,0,8);ch.x=CK_X0;ch.lane=0;ch.st='idle';ch.t0=T;ckClearLane(1)}
function ckHit(T){const q=CKX.pend,ch=CKX.ch;if(!q||q.ph==='dead')return;q.ph='dead';q.th=T;ch.st='dead';ch.t0=T;ch.x=ckLX(q.j);ch.lane=q.j;CKX.deadLane=q.j;CKX.shake=T;q.r.lost=1;
  for(let i=0;i<26;i++)CKX.feath.push({x:ch.x+(Math.random()-.5)*.4,y:.5+Math.random()*.8,z:(Math.random()-.5)*.4,vx:(Math.random()-.5)*5,vy:2+Math.random()*5,vz:(Math.random()-.2)*4,r:Math.random()*6,vr:(Math.random()-.5)*14,s:.7+Math.random()*.6});
  ckSnd('splat');setTimeout(()=>ckSnd('honk'),140);jxVib([90,40,140])}
function ckUpdate(dt){CKX.t+=dt;const T=CKX.t,ch=CKX.ch,N=ckN();
  if(!CKX.init){CKX.init=1;for(let j=2;j<=N;j++)if(Math.random()<.55)ckSpawn(j,{z:-24+Math.random()*28})}
  if(CKX.pend&&CKX.pend.r!==ckRun())CKX.pend=null;
  const q=CKX.pend;
  if(q){
    if(q.ph==='wait'&&T>=q.tHop){q.ph='hop';ch.st='hop';ch.t0=T;ch.from=ch.x;ch.to=ckLX(q.j);ckSnd('jump')}
    if(q.ph==='hop'&&T>=ch.t0+CK_HOP){q.ph='land';ch.st=q.ok?'land':'scared';ch.t0=T;ch.x=ch.to;ch.lane=q.j;ckDust(ch.x,0,6);ckSnd('land')}
    if(q.ph==='land'&&q.ok&&T>=ch.t0+.2){q.ph='bar';CKX.bars[q.j]={t0:T};ckSnd('pop');ckDust(ckLX(q.j),CK_ZB,8);
      if(Math.random()<.8)ckSpawn(q.j,{v:22+Math.random()*5,stopAt:CK_ZB-.36});
      q.r.k=q.j;CKX.pop={t:T,txt:ckFmt(ckMult(q.r.lv,q.j))};
      if(q.j>=N){q.ph='fin1';q.tf=T+.3}else{CKX.pend=null;ch.st='idle';ch.t0=T;ckClearLane(q.j+1);gRefresh()}}
    if(q.ph==='fin1'&&T>=q.tf){q.ph='fin2';ch.st='hop';ch.t0=T;ch.from=ch.x;ch.to=ckXN(N);ckSnd('jump')}
    if(q.ph==='fin2'&&T>=ch.t0+CK_HOP){q.ph='fin3';ch.st='win';ch.t0=T;ch.x=ch.to;ch.lane=N+1;q.tf=T+1.8;ckSnd('win');ckConfetti()}
    if(q.ph==='fin3'&&T>=q.tf){CKX.pend=null;mgEnd(q.r.bet*ckMult(q.r.lv,N))}
    if(q.ph==='dead'&&T>=q.th+1.2){CKX.pend=null;mgEnd(0)}}
  else if(ch.st==='land'||ch.st==='wait'||ch.st==='hop'||ch.st==='scared'){ch.st='idle';ch.t0=T}
  if(ch.st==='cash'&&T-ch.t0>2.6){ch.st='idle';ch.t0=T}
  /* voitures : freinage devant la barrière, accident */
  for(const car of CKX.cars){
    if(car.stopAt!=null){const d=car.stopAt-car.z;if(d<=.003){if(car.v>0){car.v=0;car.z=car.stopAt;car.jolt=T;if(Math.random()<.5)ckSnd('honk')}}
      else{const vm=Math.sqrt(2*30*d);if(car.v>vm){if(car.brk==null){car.brk=T;car.sk={x:car.x,w:car.w,z0:car.z,z1:car.z};CKX.skids.push(car.sk);ckSnd('screech')}car.v=vm}}}
    else if(car.v<car.v0)car.v=Math.min(car.v0,car.v+10*dt);
    car.z=car.stopAt!=null?Math.min(car.stopAt,car.z+car.v*dt):car.z+car.v*dt;if(car.sk)car.sk.z1=car.z;
    if(car.killer&&!car.hit&&car.z>=-.5){car.hit=1;ckHit(T)}}
  CKX.cars=CKX.cars.filter(c=>c.z-c.len<11);
  for(const j in CKX.bars){const b=CKX.bars[j];if(b.up!=null&&T-b.up>.7)delete CKX.bars[j]}
  /* trafic sur les voies devant le poulet (jamais sur la voie qu'il va choisir) */
  const kk=Math.max(ch.lane,q?q.j:0);
  for(let j=Math.max(1,kk+2);j<=N;j++){if(CKX.camX!=null&&Math.abs(ckLX(j)-CKX.camX)>16)continue;
    const L=CKX.lanes[j]||(CKX.lanes[j]={nx:T+Math.random()*1.4});
    if(T>=L.nx){let last=null;for(const c of CKX.cars)if(c.lane===j&&(!last||c.z<last.z))last=c;
      if(!last||last.z-last.len>CK_SP+3){const v=17+Math.random()*7;ckSpawn(j,{v:last&&last.z<9?Math.min(v,last.v):v})}
      L.nx=T+1+Math.random()*2.6}}
  for(const f of CKX.feath)if(f.y>.02){f.vy=Math.max(-1.6,f.vy-6*dt);f.vx*=1-1.6*dt;f.vz*=1-1.6*dt;f.x+=f.vx*dt;f.y=Math.max(.02,f.y+f.vy*dt);f.z+=f.vz*dt;f.r+=f.vr*dt}
  CKX.dust=CKX.dust.filter(d=>T-d.t0<.6)}
function ckConfetti(){for(let i=0;i<90;i++)CKX.conf.push({x:Math.random(),y:-.05-Math.random()*.3,vx:(Math.random()-.5)*.25,vy:.25+Math.random()*.35,r:Math.random()*6,c:['#ffd166','#34e3a4','#ff5a6e','#6cb6ff','#ffffff'][i%5]})}

/* ---------- rendu d'une image ---------- */
function ckDraw(cv,dt){const box=cv.parentElement,W=Math.max(260,box.clientWidth),H=Math.max(220,box.clientHeight),c=jxFit(cv,W,H),T=CKX.t;
  const r=ckRun(),N=ckN(),lv=r?r.lv:CKX.lv,ch=CKX.ch,RW=N*CK_W;
  const tgx=ch.x+2;if(CKX.camX==null)CKX.camX=tgx;CKX.camX+=(tgx-CKX.camX)*Math.min(1,dt*3.2);
  const ca=Math.cos(CK_CAM.a),sa=Math.sin(CK_CAM.a),cam={x:CKX.camX,y:CK_CAM.y,z:CK_CAM.z},f=Math.min(W*1.5,560,H*1.2);
  const oy=f*((-cam.y*ca+(26+cam.z)*sa)/(cam.y*sa+(26+cam.z)*ca));
  const P=(x,y,z)=>{const dx=x-cam.x,dy=y-cam.y,dz=z-cam.z,yc=dy*ca-dz*sa;let zc=-dy*sa-dz*ca;if(zc<.3)zc=.3;return [W/2+f*dx/zc,oy-f*yc/zc,f/zc]};
  const depth=(x,y,z)=>-(y-cam.y)*sa-(z-cam.z)*ca,vis=x=>Math.abs(x-cam.x)<14;
  c.save();if(T-CKX.shake<.5){const k=Math.exp(-(T-CKX.shake)*7)*7;c.translate((Math.random()-.5)*k,(Math.random()-.5)*k)}
  const gq=(x0,z0,x1,z1,fs)=>{const a=P(x0,0,z0),b=P(x1,0,z0),d=P(x1,0,z1),e=P(x0,0,z1);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.lineTo(d[0],d[1]);c.lineTo(e[0],e[1]);c.closePath();c.fillStyle=fs;c.fill()};
  const gEll=(x,z,rx,rz,a)=>{const o=P(x,0,z),ex=P(x+1,0,z),ez=P(x,0,z+1);c.save();c.transform(ex[0]-o[0],ex[1]-o[1],ez[0]-o[0],ez[1]-o[1],o[0],o[1]);c.scale(rx,rz);
    const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(.65,'rgba(0,0,0,'+a*.55+')');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,7);c.fill();c.restore()};
  /* sol : herbe, trottoirs, route */
  c.fillStyle='#3c7a37';c.fillRect(-10,-10,W+20,H+20);
  const Z0=-48,Z1=8;
  for(let z=Z0;z<Z1;z+=4)gq(-30,z,0,z+2,'rgba(255,255,255,.035)');
  for(let z=Z0;z<Z1;z+=4)gq(RW,z,RW+30,z+2,'rgba(255,255,255,.035)');
  gq(-4,Z0,0,Z1,'#9aa3b0');gq(RW,Z0,RW+4,Z1,'#9aa3b0');
  for(let z=Z0;z<Z1;z+=1.6){if(vis(-2))gq(-4,z,0,z+.06,'rgba(60,66,78,.28)');if(vis(RW+2))gq(RW,z,RW+4,z+.06,'rgba(60,66,78,.28)')}
  const rg=c.createLinearGradient(0,Math.max(0,P(0,0,-26)[1]),0,H);rg.addColorStop(0,'#272d38');rg.addColorStop(1,'#3e4554');gq(0,Z0,RW,Z1,rg);
  for(let j=1;j<=N;j++){const lx=ckLX(j);if(!vis(lx))continue;gq(lx-.8,Z0,lx-.42,Z1,'rgba(0,0,0,.08)');gq(lx+.42,Z0,lx+.8,Z1,'rgba(0,0,0,.08)')}
  for(let b=1;b<N;b++){const bx=b*CK_W;if(!vis(bx))continue;for(let z=-47;z<Z1;z+=3.3)gq(bx-.07,z,bx+.07,z+1.8,'rgba(236,240,245,.88)')}
  if(vis(0))gq(.12,Z0,.27,Z1,'#eef1f5');if(vis(RW))gq(RW-.27,Z0,RW-.12,Z1,'#eef1f5');
  if(vis(RW+.7))for(let z=-30;z<Z1;z+=.7)for(let i=0;i<2;i++)if(((z/.7|0)+i)%2)gq(RW+.35+i*.35,z,RW+.7+i*.35,z+.7,'#1c1f26');
  for(const s of CKX.skids){for(const sd of[-1,1]){const x=s.x+sd*(s.w/2-.2);if(s.z1-s.z0>.05)gq(x-.11,s.z0-.85,x+.11,s.z1-.85,'rgba(12,12,14,.45)')}}
  if(vis(0))ckBox(c,P,cam,-.26,0,Z0,0,.17,Z1,[178,185,196]);if(vis(RW))ckBox(c,P,cam,RW,0,Z0,RW+.26,.17,Z1,[178,185,196]);
  /* plaques */
  const kd=r?r.k:Math.min(N,ch.lane);
  for(let j=1;j<=N;j++){const lx=ckLX(j);if(!vis(lx))continue;ckPlate(c,P,lx,j,CKX.deadLane===j?'ko':j<=kd?'ok':j===kd+1&&ch.st!=='win'?'next':'fut',T,lv)}
  if(ch.st==='dead')ckFlat(c,P,ch.x);
  /* ombres */
  for(const car of CKX.cars)if(vis(car.x))gEll(car.x,car.z-car.len/2,car.w/2+.35,car.len/2+.35,.42);
  if(ch.st!=='dead'){let hx=ch.x,hy=0;if(ch.st==='hop'){const k=Math.min(1,(T-ch.t0)/CK_HOP),e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;hx=ch.from+(ch.to-ch.from)*e;hy=Math.sin(Math.PI*k)*1.25}gEll(hx,0,.75-hy*.17,.6-hy*.14,.35)}
  /* objets triés du plus loin au plus proche */
  const objs=[];
  for(const car of CKX.cars)if(vis(car.x))objs.push([depth(car.x,.7,car.z-car.len/2),()=>ckCar(c,P,cam,car,T)]);
  for(const j in CKX.bars){const b=CKX.bars[j],x=ckLX(+j);if(vis(x))objs.push([depth(x,.3,CK_ZB),()=>ckBarrier(c,P,cam,x,b,T)])}
  if(ch.st!=='dead')objs.push([depth(ch.x,.8,0),()=>ckDrawChicken(c,P,T)]);
  for(const ft of CKX.feath)objs.push([depth(ft.x,ft.y,ft.z),()=>ckFeather(c,P,ft)]);
  if(vis(-1))for(const z of[-34,-18])objs.push([depth(-.7,1.6,z),()=>ckLamp(c,P,cam,-.7,z,1)]);
  if(vis(RW+1))for(const z of[-34,-18])objs.push([depth(RW+.7,1.6,z),()=>ckLamp(c,P,cam,RW+.7,z,-1)]);
  if(vis(-7))objs.push([depth(-7.6,1,-16.5),()=>ckCoop(c,P,cam)]);
  if(vis(-4.4))for(let z=-40;z<8;z+=1.6)objs.push([depth(-4.4,.5,z),()=>{ckBox(c,P,cam,-4.48,0,z-.08,-4.32,.92,z+.08,[150,104,62]);ckBox(c,P,cam,-4.46,.56,z-.8,-4.34,.66,z+.8,[176,124,74])}]);
  if(vis(RW+2)){objs.push([depth(RW+2.1,.6,-1.6),()=>ckEgg(c,P,RW+2.1,-1.6,T)]);objs.push([depth(RW+.75,1.5,-3.3),()=>ckFlag(c,P,cam,RW+.75,-3.3,T)])}
  objs.sort((a,b)=>b[0]-a[0]);for(const o of objs)o[1]();
  for(const d of CKX.dust){const k=(T-d.t0)/.6,p=P(d.x+Math.cos(d.a)*d.d*k,.15+k*.35,d.z+Math.sin(d.a)*d.d*k*.6);c.fillStyle='rgba(226,220,208,'+(.5*(1-k))+')';c.beginPath();c.arc(p[0],p[1],(.14+.22*k)*p[2],0,7);c.fill()}
  c.restore();
  /* brume au loin + vignette */
  const fy=Math.max(12,P(cam.x,0,-15)[1]),fg=c.createLinearGradient(0,0,0,fy);fg.addColorStop(0,'rgba(14,20,32,.92)');fg.addColorStop(1,'rgba(14,20,32,0)');c.fillStyle=fg;c.fillRect(0,0,W,fy);
  const vg=c.createRadialGradient(W/2,H*.55,Math.min(W,H)*.35,W/2,H*.55,Math.max(W,H)*.8);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.32)');c.fillStyle=vg;c.fillRect(0,0,W,H);
  /* textes */
  if(CKX.pop&&T-CKX.pop.t<1.1&&ch.st!=='dead'){const k=(T-CKX.pop.t)/1.1,p=P(ch.x,2.4+k*.9,0);c.globalAlpha=1-k*k;c.font='900 '+Math.round(Math.max(16,.55*p[2]))+'px Archivo,Inter,sans-serif';c.textAlign='center';c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.55)';c.strokeText(CKX.pop.txt,p[0],p[1]);c.fillStyle='#ffd166';c.fillText(CKX.pop.txt,p[0],p[1]);c.globalAlpha=1}
  if(ch.st==='win'){const a=Math.min(1,(T-ch.t0)*3);c.globalAlpha=a;c.font='900 '+Math.round(Math.min(W*.11,60))+'px Archivo,Inter,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=6;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText('ARRIVÉE !',W/2,H*.3);c.fillStyle='#ffd166';c.fillText('ARRIVÉE !',W/2,H*.3);c.globalAlpha=1}
  if(ch.st==='dead'&&T-ch.t0<1.6){const a=Math.min(1,(T-ch.t0)*4)*Math.min(1,(1.6-(T-ch.t0))*3);c.fillStyle='rgba(216,31,54,'+(.18*a)+')';c.fillRect(0,0,W,H);c.globalAlpha=a;c.font='900 '+Math.round(Math.min(W*.1,54))+'px Archivo,Inter,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=6;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText('ÉCRASÉ !',W/2,H*.3);c.fillStyle='#ff5a6e';c.fillText('ÉCRASÉ !',W/2,H*.3);c.globalAlpha=1}
  for(const p of CKX.conf){p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=dt*6;c.fillStyle=p.c;c.save();c.translate(p.x*W,p.y*H);c.rotate(p.r);c.fillRect(-4,-2,8,4);c.restore()}CKX.conf=CKX.conf.filter(p=>p.y<1.1)}
function ckFrame(ms){CKX.raf=0;const cv=document.getElementById('ckCv');if(!cv||!ui.gmOpen){CKX.last=0;return}
  const now=ms/1000,dt=CKX.last?Math.min(.05,Math.max(0,now-CKX.last)):0;CKX.last=now;
  try{ckUpdate(dt);ckDraw(cv,dt)}catch(e){console.error(e)}
  CKX.raf=requestAnimationFrame(ckFrame)}
function ckLoop(){if(!CKX.raf){CKX.last=0;CKX.raf=requestAnimationFrame(ckFrame)}}

/* ---------- partie ---------- */
function ckPlay(){const r=mgBegin('ck',{lv:CKX.lv,k:0});if(!r)return;ckReset();CKX.runRef=r;
  r.cash=()=>{const q=CKX.pend;if(q&&q.r===r)return q.ok?r.bet*ckMult(r.lv,q.j):0;return r.k?r.bet*ckMult(r.lv,r.k):null};
  gRefresh()}
function ckGo(){const r=ckRun();if(!r||CKX.pend||r.lost)return;const L=CK_LV[r.lv],N=L[2],j=r.k+1;if(j>N)return;
  const ok=bjRand(100000)<L[1]*100000,T=CKX.t;
  let w=0;for(const c of CKX.cars)if(c.lane===j&&c.v>0&&!c.killer){const back=c.z-c.len;if(back<1.4)w=Math.max(w,(1.4-back)/c.v-(.1+CK_HOP*.45))}
  const q={r,j,ok,ph:'wait',tHop:T+Math.max(0,w)+.1};CKX.pend=q;CKX.ch.st='wait';CKX.ch.t0=T;
  if(ok)mgSetWin(r.bet*ckMult(r.lv,j));   /* le résultat est enregistré tout de suite */
  else{mgSetWin(0);const tHit=q.tHop+CK_HOP+.55,v=29+Math.random()*5;ckSpawn(j,{z:-.5-v*(tHit-T),v,killer:1,type:Math.random()<.5?'sport':'sedan'});setTimeout(()=>ckSnd('zoom'),Math.max(0,(tHit-T-.55)*1000))}
  ckSnd('cluck');gRefresh()}
function ckParts(){const r=ckRun();
  if(!r&&CKX.pend)CKX.pend=null;
  if(!r&&CKX.runRef){const q=CKX.runRef;CKX.runRef=null;const ch=CKX.ch;
    if(!q.lost&&q.k>0&&ch.st!=='win'&&ch.st!=='dead'){ch.st='cash';ch.t0=CKX.t;CKX.pop={t:CKX.t,txt:'+'+nf(Math.floor(q.bet*ckMult(q.lv,q.k)))};ckSnd('win')}}
  setTimeout(ckLoop,0);
  const lv=r?r.lv:CKX.lv,L=CK_LV[lv],N=L[2],k=r?r.k:0,busy=!!CKX.pend;
  const hud='<div class="ck-hud"><span>'+L[0]+' · '+(r?'voie <b>'+k+'</b> / '+N:N+' voies')+'</span><span class="ck-m">'+ckFmt(r?ckMult(lv,k):1)+'</span></div>';
  const stage='<div class="ck3"><canvas id="ckCv" aria-label="Cot-Cot Express"></canvas>'+hud+'</div>'+gFxHtml('ck');
  let ctl;
  if(r){const nx=ckMult(lv,k+1);
    ctl='<div class="dr-act"><button class="bj-deal dr-go ck-go" data-ckgo="1"'+(busy?' disabled':'')+'>🐔 Avancer <small>→ '+ckFmt(nx)+' · '+nf(Math.floor(r.bet*nx))+' 🪙</small></button>'+
      (k?mgCashBtn(r.bet*ckMult(lv,k)).replace('data-mgcash="1"','data-mgcash="1"'+(busy?' disabled':'')):'<p class="bj-note">Avance d\'une voie pour pouvoir encaisser</p>')+'</div>'}
  else ctl='<div class="dr-lv">'+CK_LV.map((x,i)=>'<button class="'+(i===CKX.lv?'on':'')+'" data-cklv="'+i+'"'+(gBusy?' disabled':'')+'><b>'+x[0]+'</b><small>'+x[2]+' voies · max '+ckFmt(ckMult(i,x[2]))+'</small></button>').join('')+'</div>'+gBetCtl('ck','🐔 Jouer');
  return {stage,ctl}}
document.addEventListener('click',e=>{const t=e.target.closest&&e.target.closest('[data-cklv],[data-ckgo]');if(!t)return;e.stopPropagation();
  if(t.dataset.ckgo){ckGo();return}if(gBusy||MG.run)return;CKX.lv=+t.dataset.cklv;try{localStorage.setItem('pc_cklv',String(CKX.lv))}catch(_){}ckReset();bjSnd('chip');gRefresh()},true);
document.addEventListener('keydown',e=>{if(ui.gmOpen&&ui.game==='ck'&&e.key==='ArrowRight'&&ckRun()){e.preventDefault();ckGo()}});

/* ---------- enregistrement dans le casino ---------- */
jxAdd('vs',{id:'ck',ic:'🐔',n:'Cot-Cot Express',s:'Fais traverser le poulet · encaisse quand tu veux · jusqu\'à ×1 154'});
GXM.ck={c:'inst',n:1,a:['#1c2a3a','#ffb703'],i:['🐔','🚗','💰'],t:'×1 154'};
window.GX_HERO={id:'ck',cls:'ck',art:['🐔','🚗','🪙','🚕'],n:'Cot-Cot Express',s:'Fais traverser le poulet entre les voitures · 4 niveaux · jusqu\'à ×1 154'};
GM_HELP.ck='<b>Cot-Cot Express</b> : aide le poulet à traverser la route !<br>Choisis la difficulté et ta mise, puis touche <b>Avancer</b> : le poulet saute sur la voie suivante. Si aucune voiture n\'arrive, une barrière tombe pour le protéger et ton gain grimpe (le multiplicateur est écrit sur chaque plaque). Tu peux <b>encaisser</b> quand tu veux. Si une voiture arrive… la mise est perdue ! Traverse toute la route pour gagner le maximum.<br><br>'+
  CK_LV.map((L,i)=>'<b>'+L[0]+'</b> : '+L[2]+' voies, '+Math.round(L[1]*100)+' % de chances de passer chaque voie, jusqu\'à '+ckFmt(ckMult(i,L[2]))).join('<br>')+
  '<br><br>Redistribution moyenne : 97 %. Sur ordinateur, la flèche → fait aussi avancer. Si tu quittes le jeu pendant une partie, le gain déjà gagné est encaissé.';
MG_PLAY.ck=ckPlay;
try{if(typeof ui!=='undefined'&&ui.tab==='bj'&&!ui.gmOpen)renderView()}catch(e){}
