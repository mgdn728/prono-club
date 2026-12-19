# Musique originale « Le combiné de ton pote » (19/12/2026) : 132 bpm, sol mineur puis si bémol majeur.
# Riff pizzicato frimeur, ding à chaque match validé (notes qui montent), imprimante, montée + cœur qui bat,
# coup sec + trombone triste à la 90+4', basson comique pendant les excuses, groove lumineux pour PronoClub.
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;D=34.5;rng=np.random.default_rng(1219);N=int(r*D)
B=60/132;BAR=4*B;S=B/4
T=[0,2*BAR,7*BAR,9*BAR,12*BAR,14*BAR,16*BAR];LOSS=T[2]+BAR
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def env(x,a,d):return np.minimum(1,x/a)*np.exp(-x*d)
def kick(v=1):x=X(.35);return np.sin(2*np.pi*(45*x+130*(1-np.exp(-x*30))/30))*np.exp(-x*9)
def snare():x=X(.22);return .7*flt(rng.standard_normal(len(x)),[1500,7000],'band')*np.exp(-x*20)+.4*np.sin(2*np.pi*190*x)*np.exp(-x*30)
def hat(o=0):x=X(.15 if o else .04);return flt(rng.standard_normal(len(x)),8000,'high')*np.exp(-x*(25 if o else 90))
def pizz(m,d=.25):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.5*np.sin(2*w)+.25*np.sin(3*w))*env(x,.003,14)
def ding(m):x=X(.9);w=2*np.pi*f(m)*x;return (np.sin(w)+.45*np.sin(2.76*w)*np.exp(-x*8)+.2*np.sin(5.4*w)*np.exp(-x*14))*env(x,.002,4.5)
def bassoon(m,d):x=X(d);w=2*np.pi*f(m)*x;s=np.sign(np.sin(w))*.5+np.sin(w);return flt(s,1400,'low')*env(x,.015,5)*np.minimum(1,(d-x)*40)
def sub(m,d):x=X(d);w=2*np.pi*f(m)*x;return np.tanh(1.8*np.sin(w))*np.minimum(1,x*200)*np.minimum(1,(d-x)*40)
def pad(ms,d,br=2500):
    x=X(d);s=0
    for m in ms:
        for dt in(-.08,.08):s=s+np.sign(np.sin(2*np.pi*f(m+dt)*x))
    return flt(s/len(ms)/2,br,'low')*np.minimum(1,x/.3)*np.minimum(1,(d-x)/.3)
def bell(m):x=X(1.4);w=2*np.pi*f(m)*x;return (np.sin(w)+.3*np.sin(3*w)*np.exp(-x*6))*env(x,.002,2.6)
mus=np.zeros(N);dr=np.zeros(N);fx=np.zeros(N)
# --- 1. accroche : riff pizzicato frimeur, sol mineur
RIFF=[(0,55),(2,58),(4,62),(6,58),(8,65),(10,62),(12,58),(14,57)]
for bar in range(2):
    t=bar*BAR
    for s,m in RIFF:put(mus,t+s*S,pizz(m+(0 if bar==0 else 0)),.45)
    for b in range(4):put(dr,t+b*B,kick(),.7 if b%2==0 else .35)
    for b in (1,3):put(dr,t+b*B,snare(),.35)
put(mus,T[1]-2*S,pizz(67,.4),.5)
# --- 2. impression : groove, dings qui montent, imprimante
CH=[[55,58,62],[51,55,58],[53,57,60],[50,54,57]]   # Gm Eb F D
BS=[43,39,41,38]
for bar in range(5):
    t=T[1]+bar*BAR;c=CH[bar%4]
    put(mus,t,pad(c,BAR,1800+bar*500),.16+.03*bar)
    for s,n in((0,0),(3,0),(6,12),(8,0),(11,7),(14,0)):put(mus,t+s*S,sub(BS[bar%4]+n,1.8*S),.32)
    for b in range(4):put(dr,t+b*B,kick(),.8)
    for b in (1,3):put(dr,t+b*B,snare(),.45)
    for s in range(0,16,2):put(dr,t+s*S,hat(s%4==2),.12)
    for s,m in RIFF[::2]:put(mus,t+s*S*2,pizz(m+12,.18),.18)
SC=[67,69,70,72,74,75,77,79,81,82,84,86,87]
for i in range(13):
    tt=T[1]+.35+i*.66
    x=X(.5);put(fx,tt,flt(np.sign(np.sin(2*np.pi*55*x))*rng.uniform(.5,1,len(x)),[600,3000],'band')*(np.sin(2*np.pi*18*x)>0)*.6,.12)  # imprimante
    put(fx,tt+.42,ding(SC[i]),.32)
# --- 3. drame : plus de batterie, cœur qui bat de plus en plus vite, montée
put(mus,T[2],pad([55,58,62,63],LOSS-T[2]+.05,1200),.22)
x=X(LOSS-T[2]);rise=flt(rng.standard_normal(len(x)),[400,6000],'band')*(x/x[-1])**2;put(fx,T[2],rise,.35)
w=np.cumsum(2*np.pi*f(43+12*(x/x[-1])**1.5)/r);put(mus,T[2],np.sin(w)*np.minimum(1,x*3)*.8,.3)
t=T[2];per=.42
while t<LOSS-.1:
    put(dr,t,kick(),.75);put(dr,t+per*.28,kick(),.45);t+=per;per=max(.24,per*.93)
for k in range(10):put(fx,T[2]+.3+k*(LOSS-T[2]-.3)/10,hat(),.35)   # minutes qui défilent
# --- coup sec à la 90+4' + trombone triste
x=X(2.2);put(dr,LOSS,np.sin(2*np.pi*(32*x+90*(1-np.exp(-x*12))/12))*np.exp(-x*2.2),1.0)
put(dr,LOSS,flt(rng.standard_normal(len(X(1.2))),3000,'low')*np.exp(-X(1.2)*4),.5)
put(mus,LOSS,pad([49,55,58,61],.9,4000),.45)
for k,(m,d) in enumerate(((55,.32),(54,.32),(53,.32),(52,.9))):
    x=X(d);vib=.25*np.sin(2*np.pi*5.5*x)*(x>.25) if d>.5 else 0
    w=np.cumsum(2*np.pi*f(m+vib)/r);s=np.tanh(2.2*(np.sin(w)+.6*np.sin(2*w)+.3*np.sin(3*w)))
    wah=flt(s,900,'low')*np.minimum(1,x/.03)*np.minimum(1,(d-x)/.06)
    put(mus,LOSS+.35+k*.34,wah,.42)
# --- 4. excuses : basson comique + pizz
WALK=[43,46,50,46, 41,45,48,45, 39,43,46,43]
for bar in range(3):
    t=T[3]+bar*BAR
    for b in range(4):put(mus,t+b*B,bassoon(WALK[bar*4+b]+12,B*.6),.36)
    for b in (1,3):put(mus,t+b*B,pizz([62,63,62][bar]+12,.15),.2);put(dr,t+b*B,hat(1),.12)
    for b in (0,2):put(dr,t+b*B,kick(),.4)
for tt in (T[3]+.35,T[3]+1.82,T[3]+3.64):   # « boing » à chaque excuse
    x=X(.4);put(fx,tt,np.sin(2*np.pi*np.cumsum(220+160*np.sin(2*np.pi*9*x)*np.exp(-x*6))/r)*np.exp(-x*7),.35)
# --- 5-6. PronoClub : groove lumineux en si bémol majeur
x=X(.9);put(fx,T[4]-.45,flt(rng.standard_normal(len(x)),[800,9000],'band')*np.sin(np.pi*x/.9)**2,.5)   # balayage doré
CH2=[[58,62,65,69],[55,58,62,65],[51,55,58,62],[53,57,60,65]]   # Bbmaj7 Gm7 Ebmaj7 F
BS2=[46,43,39,41];MEL=[[0,77],[3,74],[6,77],[8,79],[12,81]],[[0,79],[3,77],[6,74],[10,70]],[[0,74],[3,75],[6,79],[8,82],[12,79]],[[0,81],[4,79],[8,77],[12,72]]
for bar in range(4):
    t=T[4]+bar*BAR;c=CH2[bar]
    put(mus,t,pad(c,BAR,3200),.2)
    for s,n in((0,0),(3,0),(6,12),(10,7),(13,0)):put(mus,t+s*S,sub(BS2[bar]+n,2*S),.3)
    for s in (0,6,10):put(dr,t+s*S,kick(),.8)
    for s in (4,12):put(dr,t+s*S,snare(),.45)
    for s in range(0,16,2):put(dr,t+s*S+(.015 if s%4 else 0),hat(s==14),.13)
    for s,m in MEL[bar]:put(mus,t+s*S,bell(m),.24)
for tt,m in((T[4]+1.7,82),(T[4]+1.95,86),(T[5]+1.7,89)):put(fx,tt,ding(m),.28)   # cote du combiné / « jamais ton argent »
# --- 7. fin
put(dr,T[6],kick(),1);put(mus,T[6],pad([46,58,62,65,70],4.5,2600),.35)
for tt,m in((T[6],70),(T[6]+.4,74),(T[6]+1.5,77),(T[6]+1.5,82)):put(mus,tt,bell(m),.3)
for s,m in((0,58),(2,62),(4,65),(6,70),(8,74),(10,77)):put(mus,T[6]+1.5+s*S*2,pizz(m,.3),.22)
put(dr,T[6]+1.5,kick(),.7);put(dr,T[6]+1.5,snare(),.4)
out=mus+dr*.9+fx
g=np.ones(N);g[int((D-2.2)*r):]=np.linspace(1,0,N-int((D-2.2)*r));out*=g
L=np.tanh(1.15*out*.8);L/=max(1,abs(L).max()/.89)
st=np.stack([L,L],1)
w=wave.open('mix.wav','wb');w.setparams((2,2,r,0,'NONE',''));w.writeframes((st*32767).astype('<i2').tobytes())
for k in range(0,34,3):print(k,round(20*np.log10(np.sqrt((L[k*r:(k+3)*r]**2).mean())+1e-9),1))
