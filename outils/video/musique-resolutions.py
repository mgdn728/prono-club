# Musique originale de la vidéo du 29/12/2026 midi « Tes résolutions de supporter 2027 » : ska 160 bpm en mi majeur
# (skank de guitare/orgue à contretemps, basse qui marche, cuivres ; page arrachée à chaque jour, tampon + cuivres sur
#  chaque « CRAQUÉE », pages en rafale sur « jamais », coupure sur « une seule tient », glissé sur Prono Express, accord final).
# Sortie mix.wav puis : ffmpeg -i mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 44100 -ac 2 -c:a aac -b:a 192k musique.m4a
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;D=36;rng=np.random.default_rng(29);N=r*D
def f(m):return 440*2**((m-69)/12)
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def X(d):return np.arange(int(d*r))/r
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
B=60/160;BAR=4*B;E8=B/2
def kick():x=X(.25);return np.sin(2*np.pi*(50*x+90*(1-np.exp(-x*35))/35))*np.exp(-x*14)
def snare():x=X(.18);return .7*flt(rng.standard_normal(len(x)),[1500,7000],'band')*np.exp(-x*30)+.4*np.sin(2*np.pi*190*x)*np.exp(-x*40)
def rim():x=X(.06);return flt(rng.standard_normal(len(x)),[2500,6000],'band')*np.exp(-x*90)+.5*np.sin(2*np.pi*820*x)*np.exp(-x*80)
def hat(o=0):x=X(.14 if o else .04);return flt(rng.standard_normal(len(x)),8000,'high')*np.exp(-x*(25 if o else 90))
def crash():x=X(1.6);return flt(rng.standard_normal(len(x)),5000,'high')*np.exp(-x*2.6)
def bass(m,d):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.25*np.sin(2*w))*np.exp(-x*3)*np.minimum(1,x*300)*np.minimum(1,(d-x)*60)
def skank(ms,d=.11):
    x=X(d);s=0
    for m in ms:
        w=2*np.pi*f(m)*x;s=s+np.sign(np.sin(w))*.3+np.sin(w)+.5*np.sin(2*w)
    return flt(s/len(ms),[400,4000],'band')*np.exp(-x*25)*np.minimum(1,x*600)
def orgue(ms,d):
    x=X(d);s=0
    for m in ms:
        w=2*np.pi*f(m)*x;s=s+np.sin(w)+.5*np.sin(2*w)+.3*np.sin(3*w)
    return s/len(ms)*np.minimum(1,x*200)*np.minimum(1,(d-x)*80)*(1+.15*np.sin(2*np.pi*6*x))
def cuivre(m,d,fall=0):
    x=X(d);fr=f(m)*(1+.006*np.sin(2*np.pi*5.5*x)*np.minimum(1,x*4))*(1-fall*np.clip((x-d*.45)/(d*.55),0,1)**2)
    ph=2*np.pi*np.cumsum(fr)/r;s=sum(np.sin(k*ph)/k*(.9**k) for k in range(1,9))
    env=np.minimum(1,x*60)*np.minimum(1,(d-x)*30)*(.75+.25*np.exp(-x*8))
    return flt(s,3500,'low')*env
def section(ms,d,fall=0):return sum(cuivre(m,d,fall) for m in ms)/len(ms)
CH=[([64,68,71],40),([61,64,68],37),([57,61,64],33),([59,63,66],35)]  # E C#m A B
MEL=[[(0,80,2),(2,78,1),(3,76,1),(4,78,2),(6,80,2)],[(0,81,2),(2,80,1),(3,78,1),(4,76,4)],
     [(0,73,1),(1,76,1),(2,81,2),(4,80,2),(6,78,2)],[(0,78,2),(2,75,2),(4,71,2),(6,75,1),(7,78,1)]]
dr=np.zeros(N);sk=np.zeros(N);ba=np.zeros(N);ho=np.zeros(N);fx=np.zeros(N)
def groove(b0,b1,mel=False,drums=True,bassv=.42):
    for bar in range(b0,b1):
        t=bar*BAR;c,bn=CH[bar%4]
        if drums:
            for k in (0,2):put(dr,t+k*B,kick(),.8)
            for k in (1,3):put(dr,t+k*B,snare(),.45)
            for k in range(8):put(dr,t+k*E8,hat(k==7),.12 if k%2 else .07)
        for k in range(4):
            put(sk,t+k*B+E8,skank([m+12 for m in c]),.3);put(sk,t+k*B+E8,orgue(c,.12),.12)
        for k,n in enumerate((0,7,12,7)):put(ba,t+k*B,bass(bn+n,B*.9),bassv)
        if mel:
            for s,m,l in MEL[bar%4]:put(ho,t+s*E8,section([m,m-4 if m-4 in (76,73,71,68,64) else m-3],l*E8*.95),.3)
# intro : fanfare puis groove avec cuivres (0-3 s = mesures 0-1)
groove(0,2,mel=True)
put(fx,0,crash(),.5)
# résolutions 3-21 s (mesures 2-13) : groove sans mélodie, cuivres sur les tampons
groove(2,14,mel=False)
for t in (3.0,7.5,12.0,16.5):put(ho,t,section([76,80,83],.25),.22);put(fx,t,flt(rng.standard_normal(int(.25*r)),[2000,9000],'band')*np.exp(-X(.25)*14),.18)  # carte qui arrive
def page(t,v=.35):
    x=X(.22);s=flt(rng.standard_normal(len(x)),[1200,6000],'band')*np.sin(np.pi*x/.22)**2;put(fx,t,s,v)
for t in (9.0,9.375,13.5,13.875):page(t)
for k in range(28):page(18.0+k*(1.5/28),.18+.006*k)                     # pages en rafale (jusqu'au 31 déc.)
x=X(1.5);put(fx,18.0,flt(rng.standard_normal(len(x)),[800,8000],'band')*(x/1.5)**2,.25)  # montée
for t,fall in ((6.0,0),(10.5,0),(15.0,0),(19.5,.35)):                      # tampons « CRAQUÉE » / « JAMAIS »
    x=X(.3);put(fx,t,np.sin(2*np.pi*(45*x+80*(1-np.exp(-x*30))/30))*np.exp(-x*12),.9)
    put(fx,t,flt(rng.standard_normal(len(x)),1500,'low')*np.exp(-x*20),.4)
    put(ho,t,section([71,75,78,83],.55 if not fall else 1.2,fall),.42);put(dr,t,crash(),.35)
# coupure 21-22.5 : silence, puis cloche + reprise filtrée
for a,b_ in ((21.0,22.5),):
    i,j=int(a*r),int(b_*r)
    for z in (dr,sk,ba,ho):z[i:j]=0
x=X(1.4);put(fx,21.05,(np.sin(2*np.pi*f(88)*x)+.4*np.sin(2*np.pi*f(88)*2.76*x))*np.exp(-x*3),.3)
# 22.5-24 : reprise groove sans batterie (texte « commencer à prouver »)
groove(15,16,drums=False)
# appli + question 24-33 (mesures 16-21) : groove complet + mélodie
groove(16,22,mel=True)
put(fx,24.0,crash(),.45)
x=X(.5);put(fx,26.1,flt(rng.standard_normal(len(x)),[600,5000],'band')*np.sin(np.pi*x/.5)**2,.5)   # glissé de la carte
x=X(.4);put(fx,27.0,(np.sin(2*np.pi*f(88)*x)+np.sin(2*np.pi*f(95)*x)*(x>.08))*np.exp(-x*7),.25)     # ding coupon
# fin 33-36 : accord final mi majeur
put(ho,33.0,section([64,68,71,76,80],2.6),.5);put(sk,33.0,orgue([52,64,68,71],2.6),.25);put(ba,33.0,bass(40,2.4)*0+bass(40,2.4),.45)
put(dr,33.0,crash(),.5);put(dr,33.0,kick(),.9)
mix=dr+sk*1.0+ba+ho*1.1+fx
g=np.ones(N);g[int(34.6*r):]=np.linspace(1,0,N-int(34.6*r));mix*=g
L=np.tanh(1.05*mix*.7);L/=max(1,abs(L).max()/.89)
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
