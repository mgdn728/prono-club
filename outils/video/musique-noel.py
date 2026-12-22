# Musique originale « Le Tournoi de Noël » (22/12/2026, vidéo du soir) : trap de Noël à 140 bpm en si mineur
# (grelots en doubles croches, célesta, 808 qui glisse, clap en demi-temps, nappe de cordes), accords Si m | Sol | Ré | La.
# Moments forts calés sur page.html : claque sur « 31 décembre » (1,5 mesure), boules qui tombent (dings), montée avant les cadeaux,
# « pop » + étincelles à chaque cadeau ouvert (le 1er plus gros), coupure filtrée sur l'appli, retour sur le règlement, coup final sur le logo,
# accord final Ré majeur add9.
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;D=30.0;N=int(r*D);rng=np.random.default_rng(1222)
B=60/140;BAR=4*B;S2=3*BAR;S3=6*BAR;S4=10*BAR;S5=14*BAR
O=[S3+2*B,S3+5*B,S3+9*B];POP=S4+8*B;SLAM=1.5*BAR;LOGO=S5+4*B;FIN=S5+8*B
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def put(b,t,s,v=1.):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def cel(m,d=1.2):
    x=X(d);w=2*np.pi*f(m)*x
    return (np.sin(w)+.3*np.sin(2*w)*np.exp(-x*8)+.15*np.sin(4.02*w)*np.exp(-x*14))*np.exp(-x*3.5)*np.minimum(1,x*1500)
def glock(m,d=1.6):
    x=X(d);w=2*np.pi*f(m)*x
    return (np.sin(w)+.5*np.sin(2.76*w)*np.exp(-x*6)+.25*np.sin(5.4*w)*np.exp(-x*12))*np.exp(-x*2.2)*np.minimum(1,x*2000)
def bells(v=1):
    x=X(.14);s=sum(np.sin(2*np.pi*fr*x) for fr in (3100,4270,5600,7300))/4
    return (s*.5+flt(rng.standard_normal(len(x)),6000,'high'))*np.exp(-x*35)*v
def hat(v=1):x=X(.05);return flt(rng.standard_normal(len(x)),8000,'high')*np.exp(-x*90)*v
def clap():
    x=X(.3);n=flt(rng.standard_normal(len(x)),[900,5000],'band');e=np.exp(-x*18)
    for k in (0,.011,.022):e=e+np.exp(-np.maximum(0,x-k)*180)*(x>=k)*.6
    return n*e
def kick():x=X(.35);return np.sin(2*np.pi*(45*x+120*(1-np.exp(-x*30))/30))*np.exp(-x*9)
def b808(m,d,glide=None):
    x=X(d);fr=f(m)*np.ones_like(x)
    if glide is not None:fr=f(m)+(f(glide)-f(m))*np.clip((x-d*.6)/(d*.3),0,1)
    ph=2*np.pi*np.cumsum(fr)/r;s=np.tanh(1.6*np.sin(ph))
    return s*np.minimum(1,x*300)*np.minimum(1,(d-x)*40)*np.exp(-x*.6)
def pad(ms,d):
    x=X(d);s=0
    for m in ms:
        for det in (-.07,.07):ph=2*np.pi*f(m+det)*x;s=s+sum(np.sin(k*ph)/k for k in range(1,6))
    return flt(s/len(ms),1800,'low')*np.minimum(1,x*3)*np.minimum(1,(d-x)*4)
def crash():x=X(2.0);return flt(rng.standard_normal(len(x)),4000,'high')*np.exp(-x*2.3)
def riser(d):x=X(d);return flt(rng.standard_normal(len(x)),[1500,9000],'band')*(x/d)**2.5
def whoosh(d=.5):x=X(d);return flt(rng.standard_normal(len(x)),[500,5000],'band')*np.sin(np.pi*x/d)**2
def pop():x=X(.25);return np.sin(2*np.pi*(900*x-1400*x*x))*np.exp(-x*25)+flt(rng.standard_normal(len(x)),2000,'high')*np.exp(-x*60)*.5
def brass(ms,d=1.2):
    x=X(d);s=0
    for m in ms:ph=2*np.pi*f(m)*x*(1+.003*np.sin(2*np.pi*5*x));s=s+sum(np.sin(k*ph)/k for k in range(1,9))
    return flt(s/len(ms)*np.minimum(1,x*50)*np.exp(-x*2),3000,'low')
# Si m | Sol | Ré | La
CH=[([59,62,66],35),([59,62,67],31),([57,62,66],38),([57,61,64],33)]
MEL=[[(0,71),(1.5,74),(2,73),(3,71)],[(0,74),(1,76),(2.5,74),(3,71)],[(0,78),(1.5,76),(2,74),(3,73)],[(0,69),(1,71),(2,73),(3.5,76)]]
dr=np.zeros(N);bs=np.zeros(N);me=np.zeros(N);pd=np.zeros(N);fx=np.zeros(N)
nb=int(D/BAR)+1
for bar in range(nb):
    t=bar*BAR
    if t>=FIN:break
    ch,root=CH[bar%4]
    beat=bar>=3 and not (10<=bar<12)   # rythmique à partir des règles, coupée pendant l'appli (avant le règlement)
    if bar>=12:beat=True
    put(pd,t,pad([m-12 for m in ch]+[ch[0]],BAR+.3),.16)
    for k in range(16):  # grelots
        if bar>=1 or k%2==0:put(dr,t+k*B/4,bells(1 if k%4==0 else .55),.09 if beat else .06)
    if beat:
        put(dr,t,kick(),.6);put(dr,t+2.5*B,kick(),.45)
        put(dr,t+2*B,clap(),.3)
        for k in range(8):put(dr,t+k*B/2,hat(.8),.1)
        if bar%2:  # roulement de charleston
            for k in range(6):put(dr,t+3*B+k*B/6,hat(.6),.08)
        put(bs,t,b808(root,2.4*B,glide=root+(7 if bar%4==3 else 0)),.42);put(bs,t+2.5*B,b808(root,1.4*B),.3)
    for b,m in MEL[bar%4]:
        if bar>=1:put(me,t+b*B,cel(m),.22 if beat else .17)
# claque « 31 décembre »
put(dr,SLAM,kick(),.8);put(dr,SLAM,clap(),.4);put(dr,SLAM,crash(),.22);put(bs,SLAM,b808(35,1.2),.5)
put(fx,SLAM-.9,riser(.9),.12)
# boules qui tombent
for k,m in enumerate([83,86,90]):put(me,S2+(2+3*k)*B+.35,glock(m),.3)
put(fx,S3-2*BAR,riser(2*BAR),.13)
put(dr,S3,crash(),.25);put(dr,S3,kick(),.6)
# cadeaux : pop + étincelles
for i,o in enumerate(O):
    big=i==2
    put(fx,o,pop(),.35 if big else .25)
    for k,m in enumerate([83,86,90,95] if big else [78,83,86]):put(me,o+.05+k*.06,glock(m,1.2),.2)
    if big:put(fx,o,brass([59,62,66,71,74]),.4);put(dr,o,crash(),.28)
# appli : coupure, chuchotement, puis règlement
put(fx,S4-.3,whoosh(.6),.22)
put(fx,POP-.25,whoosh(.45),.22);put(dr,POP,crash(),.18)
for k,m in enumerate([86,90,93]):put(me,POP+k*.07,glock(m,1.0),.18)
# fin
put(dr,S5,crash(),.25);put(fx,S5-1.2,riser(1.2),.12)
put(fx,LOGO,brass([62,66,69,74],.9),.35);put(dr,LOGO,crash(),.15)
put(pd,FIN,pad([50,57,62,64,66],D-FIN),.3);put(bs,FIN,b808(38,2.5),.45);put(dr,FIN,crash(),.2);put(dr,FIN,kick(),.6)
for k,m in enumerate([86,85,81,78,76,74]):put(me,FIN+.1+k*.11,glock(m,2),.2)
for k in range(10):put(dr,FIN+k*B/2,bells(1-k/10),.08)
# filtre passe-bas pendant l'appli avant le règlement
lp=flt(dr+bs,600,'low');m=np.zeros(N);i0,i1=int(S4*r),int(POP*r);m[i0:i1]=1
DR=(dr+bs)*(1-m)+lp*m
L=DR*1.0+me*.9+pd+fx
L=np.tanh(1.1*L);L/=abs(L).max()/.9
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
