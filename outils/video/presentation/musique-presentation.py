# Musique originale de la vidéo de présentation PronoClub (22/12/2026) : phonk « montage foot » à 130 bpm en do dièse mineur
# (cloche 808 qui joue la mélodie en doubles croches, 808 saturée qui glisse, kick sec, clap sur 2 et 4, charleston en triolets,
# nappe sombre). Calée sur page.html (B=60/130) : coups secs sur chaque mot de l'accroche (0, 2, 4, 6, 7 temps), impact + montée sur le logo (8 temps),
# groove de 12 à 30 temps avec un « whoosh » à chaque fonction (toutes les 3 temps), arrêt « frein » et roulement sur « Et le plus fou ? » (30 temps),
# 2e drop + pièce qui sonne sur « 0 € » (32 temps), coup sur le logo (44 temps), coup final (46 temps).
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;B=60/130;D=50*B;N=int(r*D);rng=np.random.default_rng(1306)
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def flt(s,c,k,o=2):return sosfilt(butter(o,c,k,fs=r,output='sos'),s)
def put(b,t,s,v=1.):
    i=int(round(t*r));n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def sq(ph):return np.sign(np.sin(ph))
def cowbell(m,d=.28):
    x=X(d);fr=f(m);s=sq(2*np.pi*fr*x)+.8*sq(2*np.pi*fr*1.48*x)
    s=flt(s,[fr*.9,min(fr*6,15000)],'band')
    return s*(np.exp(-x*14)*.8+.2*np.exp(-x*4))*np.minimum(1,x*3000)
def b808(m,d,glide=None,drive=2.6):
    x=X(d);fr=f(m)*np.ones_like(x)
    if glide is not None:fr=fr+(f(glide)-f(m))*np.clip((x-d*.55)/(d*.35),0,1)
    fr=fr*(1+.9*np.exp(-x*40))
    ph=2*np.pi*np.cumsum(fr)/r;s=np.tanh(drive*np.sin(ph))
    return flt(s,2500,'low')*np.minimum(1,x*400)*np.minimum(1,(d-x)*30)*np.exp(-x*.5)
def kick():x=X(.32);return np.tanh(2.2*np.sin(2*np.pi*(48*x+160*(1-np.exp(-x*35))/35)))*np.exp(-x*10)
def clap():
    x=X(.35);n=flt(rng.standard_normal(len(x)),[1000,6000],'band');e=np.exp(-x*14)*.8
    for k in (0,.009,.019,.028):e=e+np.exp(-np.maximum(0,x-k)*200)*(x>=k)*.7
    return n*e
def snare():x=X(.25);return (flt(rng.standard_normal(len(x)),[1500,8000],'band')*np.exp(-x*22)+.7*np.sin(2*np.pi*185*x)*np.exp(-x*28))
def hat(d=.045):x=X(d);return flt(rng.standard_normal(len(x)),9000,'high')*np.exp(-x*110)
def ohat():x=X(.3);return flt(rng.standard_normal(len(x)),8000,'high')*np.exp(-x*9)
def crash(d=2.2):x=X(d);return flt(rng.standard_normal(len(x)),4000,'high')*np.exp(-x*2.1)
def boom(d=2.5):
    x=X(d);s=np.sin(2*np.pi*(32*x+90*(1-np.exp(-x*12))/12))*np.exp(-x*1.6)
    return np.tanh(1.8*s)+flt(rng.standard_normal(len(x)),300,'low')*np.exp(-x*5)*.6
def revcym(d):x=X(d);return (flt(rng.standard_normal(len(x)),[3000,12000],'band')*(x/d)**3)
def riser(d):
    x=X(d);fr=200+2600*(x/d)**2;ph=2*np.pi*np.cumsum(fr)/r
    return (np.sin(ph)*.3+flt(rng.standard_normal(len(x)),[800,9000],'band')*.7)*(x/d)**2
def whoosh(d=.45):x=X(d);return flt(rng.standard_normal(len(x)),[400,6000],'band')*np.sin(np.pi*x/d)**2
def bell(m,d=2.2):
    x=X(d);w=2*np.pi*f(m)*x
    return (np.sin(w)+.6*np.sin(2.76*w)*np.exp(-x*3)+.4*np.sin(5.4*w)*np.exp(-x*6)+.25*np.sin(8.9*w)*np.exp(-x*9))*np.exp(-x*1.6)*np.minimum(1,x*3000)
def pad(ms,d):
    x=X(d);s=0
    for m in ms:
        for det in (-.08,0,.08):ph=2*np.pi*f(m+det)*x;s=s+sum(np.sin(k*ph)/k for k in range(1,7))
    return flt(s/len(ms),1100,'low')*np.minimum(1,x*2)*np.minimum(1,(d-x)*3)
# do# m | la | mi | si
CH=[([49,52,56],37),([45,49,52],33),([44,47,52],40),([47,51,54],35)]
# cloche : 16 pas par mesure (None = silence)
RIFF=[[73,None,73,None,76,None,73,None,80,None,78,None,76,None,73,71],
      [69,None,69,None,73,None,69,None,76,None,74,None,73,None,69,68],
      [68,None,68,None,71,None,68,None,76,None,75,None,71,None,68,66],
      [71,None,71,None,75,None,71,None,78,None,76,None,75,None,73,75]]
dr=np.zeros(N);bs=np.zeros(N);cb=np.zeros(N);pd=np.zeros(N);fx=np.zeros(N)
S=B/4
def groove(b0,b1,big=False):
    for beat in range(b0,b1):
        t=beat*B;bar=beat//4;q=beat%4;ch,root=CH[bar%4]
        if q in (0,):put(dr,t,kick(),.9);put(dr,t+2.5*B if False else t+1.5*B,kick(),.6)
        if q==2:put(dr,t+.75*B,kick(),.55)
        if q in (1,3):put(dr,t,clap(),.5);put(dr,t,snare(),.25)
        for k in range(2):put(dr,t+k*B/2,hat(),.16)
        if q==3 and bar%2==1:
            for k in range(6):put(dr,t+k*B/6,hat(.03),.12)
        if q==1:put(dr,t+.5*B,ohat(),.07)
        if q==0:put(bs,t,b808(root,1.9*B,glide=(root+12 if bar%2 else None)),.55);put(bs,t+2*B,b808(root,1.4*B),.45)
        if q==3 and bar%4==3:put(bs,t+.5*B,b808(root+5,.5*B,glide=root+12),.4)
        for k in range(4):
            m=RIFF[bar%4][q*4+k]
            if m is not None:put(cb,t+k*S,cowbell(m),.30 if not big else .34);
            if big and m is not None:put(cb,t+k*S,cowbell(m+12,.18),.10)
# accroche : coups secs sur les mots
for b,v in ((0,1),(2,.8),(4,.9),(6,.85),(7,1)):
    t=b*B;put(dr,t,kick(),.9*v);put(bs,t,b808(37 if b<6 else 40,1.2*B if b<7 else .9*B),.6*v);put(dr,t,clap(),.35*v);put(fx,t,crash(1.0),.08*v)
    if b<7:put(fx,t+B*1.1,revcym(B*.85 if b!=6 else B*.0+.0001),.10)
put(pd,0,pad([37,44,49,52],8*B),.22)
for b in range(0,8):
    for k in range(4):
        m=RIFF[0][(b%4)*4+k]
        if m is not None:put(cb,b*B+k*S,flt(cowbell(m),1200,'low'),.16)
put(fx,7*B-.5*B,revcym(.5*B),.18)
# logo
put(fx,8*B,boom(),.55);put(fx,8*B,crash(),.22);put(bs,8*B,b808(37,3*B),.6);put(pd,8*B,pad([49,52,56,61],4*B),.3)
for k,m in enumerate([73,80,85,88]):put(cb,8*B+.35+k*.09,bell(m,1.6),.12)
put(fx,10*B,riser(2*B),.25);put(fx,11*B,revcym(B),.2)
# groove 1
put(fx,12*B,crash(),.25);put(fx,12*B,boom(1.2),.3)
groove(12,30)
for b in (15,18,21,24,27):put(fx,b*B-.28,whoosh(),.35)
# frein + roulement
x=X(1.2);fr=f(37)*np.maximum(.15,1-x/1.0);ph=2*np.pi*np.cumsum(fr)/r;put(bs,30*B,np.tanh(2.5*np.sin(ph))*np.exp(-x*1.5)*.9,.5)
put(dr,30*B,kick(),.9);put(dr,31*B,kick(),.7)
n=16
for k in range(n):put(dr,30*B+k*2*B/n,snare(),.10+.25*k/n)
put(fx,30*B,riser(2*B),.3)
# drop 2 : 0 €
put(fx,32*B,boom(),.6);put(fx,32*B,crash(),.3)
for k,m in enumerate([85,92,97]):put(cb,32*B+.12+k*.07,bell(m,1.8),.16)
groove(32,46,big=True)
put(fx,36*B-.2,whoosh(.4),.25);put(fx,40*B-.25,whoosh(.5),.3);put(fx,40*B,crash(),.2)
put(fx,44*B,boom(1.5),.4);put(fx,44*B,crash(),.18)
for k,m in enumerate([80,85,88,92]):put(cb,44*B+.1+k*.08,bell(m,1.4),.1)
# coup final
put(fx,46*B,boom(3),.6);put(fx,46*B,crash(3),.25);put(bs,46*B,b808(37,3.5*B,glide=25),.6);put(pd,46*B,pad([37,44,49,52,56],4*B),.3)
for k in range(6):put(cb,46*B+k*B/2,cowbell(73+(0 if k%2 else 7)),.25*(.7**k))
L=dr*.9+bs*.8+cb*.9+pd+fx
L=flt(L,25,'high')
L=np.tanh(1.2*L);L/=abs(L).max()/.92
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
print('ok',D)
