# Musique originale « Dossiers secrets » (23/12/2026) : 96 bpm, fa dièse mineur, polar d'espionnage
# (pizz staccato, contrebasse, balais, horloge sur les indices, souffle de scanner, clics de machine à écrire,
#  coupure + tampon cuivré à chaque « IDENTIFIÉ », passage en ré majeur sur le score, accord final).
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;D=48.75;N=int(r*D);rng=np.random.default_rng(23)
B=60/96;S=B/4;BAR=4*B
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def flt(s,c,k,o=2):return sosfilt(butter(o,c,k,fs=r,output='sos'),s)
def kick():x=X(.35);return np.sin(2*np.pi*(45*x+90*(1-np.exp(-x*30))/30))*np.exp(-x*9)
def rim():x=X(.08);return (flt(rng.standard_normal(len(x)),[1500,6000],'band')*.6+np.sin(2*np.pi*1700*x)*.5)*np.exp(-x*60)
def brush(l=.09):x=X(l);return flt(rng.standard_normal(len(x)),[3000,11000],'band')*np.exp(-x*35)*np.minimum(1,x*300)
def tick(hi):x=X(.03);return np.sin(2*np.pi*(2400 if hi else 1800)*x)*np.exp(-x*220)
def pizz(m,d=.22):
    x=X(d);s=0
    for h,a in ((1,1),(2,.5),(3,.3),(4,.15)):s=s+a*np.sin(2*np.pi*f(m)*h*x)*np.exp(-x*(14+6*h))
    return s*np.minimum(1,x*800)
def dbass(m,d):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.3*np.sin(2*w)+.1*np.sin(3*w))*np.exp(-x*3.5)*np.minimum(1,x*300)*np.minimum(1,(d-x)*60)
def pad(ms,d):
    x=X(d);s=0
    for m in ms:
        for dt in (-.08,.08):s=s+np.sign(np.sin(2*np.pi*f(m)*(1+dt/100)*x))
    s=flt(s/len(ms),1400,'low')
    return s*np.minimum(1,x*3)*np.minimum(1,(d-x)*4)*.5
def lead(m,d,vib=1):
    x=X(d);fm=f(m)*(1+.006*np.sin(2*np.pi*5.2*x)*np.minimum(1,x*3)*vib)
    ph=2*np.pi*np.cumsum(fm)/r;s=np.sin(ph)+.5*np.sin(2*ph)+.25*np.sin(3*ph)+.12*np.sin(4*ph)
    return flt(s,2600,'low')*np.minimum(1,x*40)*np.minimum(1,(d-x)*20)*np.exp(-x*.6)
def boom():x=X(1.8);return np.sin(2*np.pi*(32*x+70*(1-np.exp(-x*12))/12))*np.exp(-x*2.2)+flt(rng.standard_normal(len(x)),400,'low')*np.exp(-x*6)*.6
def stab(ms,d=1.6):
    x=X(d);s=0
    for m in ms:
        ph=2*np.pi*f(m)*x;s=s+np.tanh(2*(np.sin(ph)+.6*np.sin(2*ph)+.3*np.sin(3*ph)))
    return flt(s/len(ms),3500,'low')*np.exp(-x*2.4)*np.minimum(1,x*500)
def swoosh(d=.55,up=True):
    x=X(d);n=rng.standard_normal(len(x));out=np.zeros(len(x));seg=int(.02*r)
    for i in range(0,len(x),seg):
        p=i/len(x);fc=600+5000*(p if up else 1-p)
        out[i:i+seg]=flt(n[max(0,i-2000):i+seg],[fc,fc*1.8],'band')[-len(n[i:i+seg]):]
    return out*np.sin(np.pi*np.linspace(0,1,len(x)))
def key():x=X(.04);return flt(rng.standard_normal(len(x)),[1800,7000],'band')*np.exp(-x*120)+np.sin(2*np.pi*240*x)*np.exp(-x*90)*.4
def bell(m,d=2.5):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.4*np.sin(2.76*w)*np.exp(-x*3)+.2*np.sin(5.4*w)*np.exp(-x*6))*np.exp(-x*1.6)
dr=np.zeros(N);ba=np.zeros(N);mu=np.zeros(N);fx=np.zeros(N)
# accords : fa# m – ré – si m – do# 7 ; score : ré – la – si m – do#
CH=[([54,57,61],42),([50,54,57],38),([47,50,54],35),([49,53,56,59],37)]
CH2=[([50,54,57,61],38),([45,49,52,56],33),([47,50,54,57],35),([49,53,56,59],37)]
OST=[0,0,3,2,0,7,5,3]  # motif pizz en croches (demi-tons au-dessus de la fondamentale)
MOT=[(0,78),(1.5,81),(2,80),(3,76),(5,78),(6,73)]  # motif de trompette (en temps)
def bar_at(t0,ch,drums=True,stop_last_beat=False,ostin=True,clock=False):
    c,b=ch
    if ostin:
        for i,o in enumerate(OST):put(mu,t0+i*2*S,pizz(b+24+o),.28)
    for s,n,l in ((0,0,1.5),(6,7,.5),(8,0,1.5),(14,-2,.5)):
        if stop_last_beat and s>=12:continue
        put(ba,t0+s*S,dbass(b+12+n if n>=0 else b+12+n,l*B*.95),.42)
    put(mu,t0,pad(c,BAR),.16)
    if drums:
        for k in range(4):
            if stop_last_beat and k==3:break
            if k in (0,2):put(dr,t0+k*B,kick(),.7)
            if k in (1,3):put(dr,t0+k*B,rim(),.32)
            for h in range(4):put(dr,t0+k*B+h*S+(.018 if h%2 else 0),brush(),.10 if h%2 else .16)
    if clock:
        for k in range(4 if not stop_last_beat else 3):put(fx,t0+k*B,tick(k%2==0),.35)
# 0-5 : accroche
put(fx,0,boom(),.9);put(mu,0,stab([42,54,57,61]),.5);put(fx,.31,boom(),.6);put(mu,.31,stab([45,54,57,61]),.4)
bar_at(0,CH[0],drums=False);bar_at(BAR,CH[3],drums=True)
for j in range(3):put(fx,2.5+j*B,key(),.5);put(fx,2.5+j*B+.07,key(),.35)
put(fx,4.4,swoosh(.6,True),.35)
# dossiers : 5-35
for k in range(3):
    T=5+10*k
    for i in range(4):
        ch=CH[i];stop=(i==2)
        bar_at(T+i*BAR,ch,drums=(i!=3),stop_last_beat=stop,clock=(i<3))
    # motif de trompette sur la 2e mesure
    for tt,m in MOT:put(mu,T+BAR+tt*B,lead(m-(0 if k!=2 else 0),B*1.2),.16)
    for j in range(3):
        put(fx,T+j*2.5+.05,swoosh(.55,True),.3)
        for q in range(14):put(fx,T+j*2.5+.12+q*.045+rng.uniform(0,.012),key(),.22)
    # tension avant le tampon : montée
    x=X(.62);put(fx,T+7.5-.62,flt(rng.standard_normal(len(x)),2500,'high')*np.linspace(0,1,len(x))**2,.25)
    # tampon IDENTIFIÉ
    put(fx,T+7.5,boom(),1.0);put(mu,T+7.5,stab([54,58,61,66]),.55)   # fa# MAJEUR : identifié !
    put(mu,T+7.5,bell(78),.18);put(mu,T+7.9,bell(85),.12)
    put(fx,T+9.55,swoosh(.45,False),.3)
# 35-40 : score, ré majeur, groove plein
put(fx,35,boom(),.8);put(mu,35,stab([50,57,62,66]),.45)
for i in range(2):bar_at(35+i*BAR,CH2[i])
for j in range(3):put(mu,36.25+j*B,bell(74+[0,4,7][j],1.2),.2)
for tt,m in ((0,81),(1,78),(1.5,76),(2,78),(3,73)):put(mu,37.5+tt*B,lead(m,B*1.1),.15)
# 40-45 : appli
for i in range(2):bar_at(40+i*BAR,CH2[2+i])
for q in range(16):put(mu,40+q*S*2,pizz([66,69,73,78][q%4],.3),.16)
put(fx,40.55,swoosh(.5,True),.3);put(fx,42.45,swoosh(.5,True),.3)
# 45 : fin
put(fx,45,boom(),.9);put(mu,45,stab([42,54,57,61,68],3.5),.5);put(mu,45,pad([54,57,61,64],3.7),.3)
put(ba,45,dbass(30,3.5),.5)
for j,m in enumerate([73,76,80,85]):put(mu,45.3+j*.31,bell(m,2.2),.18)
out=dr+ba+mu+fx
g=np.ones(N);g[int(47.4*r):]=np.linspace(1,0,N-int(47.4*r));out*=g
L=np.tanh(1.1*out*.75);L/=max(1,abs(L).max()/.89)
st=np.stack([L,L],1)
w=wave.open('mix.wav','wb');w.setparams((2,2,r,0,'NONE',''));w.writeframes((st*32767).astype('<i2').tobytes())
for k in range(0,49,5):print(k,round(20*np.log10(np.sqrt((L[k*r:(k+5)*r]**2).mean())+1e-9),1))
