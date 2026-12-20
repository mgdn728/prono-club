# Musique originale « Vrai ou faux ? 5 questions pièges » (20/12/2026, vidéo de 17 h) : 150 bpm, la mixolydien (A – G – D – A),
# chiptune de jeu télé (ondes carrées, arpèges 8-bit, batterie en bruit blanc). Batterie coupée pendant chaque chrono
# (3 bips qui montent), puis retour plein pot sur la carte retournée : jingle montant pour VRAI, glissando qui descend pour FAUX.
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;B=60/150;BAR=4*B;QS=2*BAR;QL=4*BAR;REV=2*BAR;E1=QS+5*QL;E2=E1+2*BAR;E3=E2+2*BAR;D=E3+2*BAR;N=int(D*r)
V=[1,0,1,0,1];rng=np.random.default_rng(2012)
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def sq(fr,x,duty=.5):ph=(np.cumsum(np.broadcast_to(fr,x.shape))/r)%1;return np.where(ph<duty,1.,-1.)
def env(x,a=.005,d=8,dur=None):e=np.minimum(1,x/a)*np.exp(-x*d);return e*(np.minimum(1,(dur-x)*60) if dur else 1)
def note(m,d,duty=.5,dec=4):x=X(d);return flt(sq(f(m),x,duty),5000,'low')*env(x,.004,dec,d)
def tri(m,d):x=X(d);ph=(f(m)*x)%1;return (4*abs(ph-.5)-1)*np.minimum(1,x*200)*np.minimum(1,(d-x)*60)
def kick():x=X(.25);return np.sin(2*np.pi*np.cumsum(55+200*np.exp(-x*30))/r)*np.exp(-x*12)
def snare():x=X(.2);return flt(rng.standard_normal(len(x)),[1500,9000],'band')*np.exp(-x*18)
def hat(d=.05):x=X(d);return flt(rng.standard_normal(len(x)),8000,'high')*np.exp(-x*60)
def blip(m):x=X(.18);return sq(f(m),x,.25)*env(x,.002,14)
def whoosh(d=.5):x=X(d);return flt(rng.standard_normal(len(x)),[600,7000],'band')*np.sin(np.pi*x/d)**2
CH=[[57,61,64],[55,59,62],[50,54,57],[57,61,64]]   # A G D A
BS=[45,43,38,45]
mus=np.zeros(N);dr=np.zeros(N);fx=np.zeros(N)
nb=int(D/BAR)+1
def tension(t):  # pendant le chrono : pas de batterie
    for i in range(5):
        s=QS+i*QL
        if s<=t<s+REV-.01:return True
    return False
for bar in range(nb):
    t0=bar*BAR;c=CH[bar%4]
    for k in range(8):  # basse triangle en croches
        t=t0+k*B/2
        if t>=D-BAR:break
        put(mus,t,tri(BS[bar%4]+(12 if k%2 else 0),B/2*.9),.32)
    if t0<QS:  # accroche : arpège seul
        for k in range(16):put(mus,t0+k*B/4,note(c[k%3]+12,B/4,.125,10),.09)
        continue
    if t0>=E3:break
    ten=tension(t0+.01)
    for k in range(16):  # arpège 8-bit
        put(mus,t0+k*B/4,note(c[[0,1,2,1][k%4]]+12+(12 if (k//4)%2 and not ten else 0),B/4,.125,10),.07 if ten else .1)
    if ten:
        for k in range(4):put(dr,t0+k*B,hat(.03),.12)
        continue
    for k in range(4):put(dr,t0+k*B,kick(),.7)
    for k in (1,3):put(dr,t0+k*B,snare(),.4)
    for k in range(8):put(dr,t0+k*B/2,hat(),.16 if k%2 else .1)
# accroche
for t,m in((0.05,69),(0.3,76)):
    put(fx,t,kick(),.8);put(fx,t,flt(rng.standard_normal(int(.4*r)),[200,4000],'band')*np.exp(-X(.4)*9),.35)
    for d in (0,4,7):put(mus,t,note(m+d,.45,.5,5),.12)
put(fx,.6,whoosh(.4),.4);put(fx,.8,whoosh(.4),.4);put(fx,1.5,blip(81),.25);put(fx,2.0,blip(85),.22)
# questions
for i in range(5):
    s=QS+i*QL
    put(fx,s-.35,whoosh(.55),.45)
    for k,(dt,m) in enumerate(((.5,72),(1.35,74),(2.2,76))):put(fx,s+dt,blip(m),.35);put(fx,s+dt,blip(m+12),.12)
    put(fx,s+REV-.4,flt(rng.standard_normal(int(.4*r)),[300,6000],'band')*(X(.4)/.4)**2,.3)  # montée
    rv=s+REV
    put(fx,rv-.15,whoosh(.4),.35);put(dr,rv,kick(),.9)
    if V[i]:
        for k,m in enumerate((69,73,76,81,85,88)):put(fx,rv+k*.06,note(m,.35,.25,6),.2)
        put(mus,rv+.4,note(93,.6,.5,4),.12)
    else:
        x=X(.7);put(fx,rv,flt(sq(f(64)*2**(-x*1.6),x,.5),3000,'low')*np.minimum(1,(.7-x)*20),.22)
        put(fx,rv,np.sin(2*np.pi*50*X(.4))*np.exp(-X(.4)*7),.5)
# fin 1 : compteur
for k in range(6):put(fx,E1+.2+k*.14,blip(69+2*k),.25)
put(fx,E1+1.1,flt(rng.standard_normal(int(.8*r)),5000,'high')*np.exp(-X(.8)*5),.3)
put(fx,E2+.2,whoosh(.5),.4);put(fx,E2+.9,whoosh(.5),.4)
# fin 3 : fanfare
put(dr,E3,kick(),.9)
for k,m in enumerate((57,61,64,69,73,76,81)):put(fx,E3+k*.05,note(m,1.6 if k>3 else .5,.5,1.5),.1)
for d in (69,73,76):put(mus,E3+.2,note(d,2.5,.25,.8),.07)
out=mus+dr+fx
g=np.ones(N);i0=int((D-1.6)*r);g[i0:]=np.linspace(1,0,N-i0);out*=g
L=np.tanh(1.2*out);L/=max(1,abs(L).max()/.89)
w=wave.open('mix.wav','wb');w.setparams((2,2,r,0,'NONE',''));w.writeframes((np.stack([L,L],1)*32767).astype('<i2').tobytes())
print('D',D)
