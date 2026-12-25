# Musique originale de la vidéo du 25/12/2026 midi « La coupe des frissons » (synthèse numpy/scipy).
# Drum & bass « liquid » à 172 bpm, si bémol mineur (Si♭m – Sol♭ – Ré♭ – La♭), basse « reese », nappes, piano électrique ;
# bourdonnement de néon à chaque allumage, court-circuit électrique à chaque éliminé, coupure (breakdown) sur la finale,
# demi-tempo sur l'appli, accord final en ré bémol majeur. Sortie mix.wav puis :
# ffmpeg -i mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 44100 -ac 2 -c:a aac -b:a 192k musique.m4a
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;B=60/172;BAR=4*B;S=B/4;D=28*BAR;N=int(D*r)+r;rng=np.random.default_rng(1225)
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def flt(s,c,k,o=2):return sosfilt(butter(o,c,k,fs=r,output='sos'),s)
def kick():x=X(.28);return np.sin(2*np.pi*(50*x+130*(1-np.exp(-x*35))/35))*np.exp(-x*12)
def snare():x=X(.22);n=flt(rng.standard_normal(len(x)),[1500,9000],'band');return (n*np.exp(-x*20)+.5*np.sin(2*np.pi*190*x)*np.exp(-x*30))
def ghost():x=X(.08);return flt(rng.standard_normal(len(x)),[2000,8000],'band')*np.exp(-x*50)
def hat(o=0):x=X(.12 if o else .04);return flt(rng.standard_normal(len(x)),8000,'high')*np.exp(-x*(25 if o else 90))
def reese(m,d):
    x=X(d);s=sum(np.sign(np.sin(2*np.pi*f(m)*x*(1+k)))*.33 for k in(-.006,0,.007))
    s=flt(s,600,'low',3)+.8*np.sin(2*np.pi*f(m)*x);return np.tanh(1.3*s)*np.minimum(1,x*80)*np.minimum(1,(d-x)*30)
def sub(m,d):x=X(d);return np.sin(2*np.pi*f(m)*x)*np.minimum(1,x*60)*np.exp(-x*1.2)*np.minimum(1,(d-x)*30)
def pad(ms,d):
    x=X(d);s=0
    for m in ms:
        for k in(-.004,.004):s=s+np.sin(2*np.pi*f(m)*(1+k)*x)+.3*np.sin(4*np.pi*f(m)*(1+k)*x)
    return flt(s/len(ms),2200,'low')*np.minimum(1,x/.4)*np.minimum(1,(d-x)/.3)
def rhodes(m,d=.6):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w+1.2*np.exp(-x*6)*np.sin(w)))*np.exp(-x*4)*np.minimum(1,x*500)
def chime(m):x=X(.9);w=2*np.pi*f(m)*x;return (np.sin(w)+.4*np.sin(2.76*w)*np.exp(-x*8))*np.exp(-x*5)
def buzz(d=.3):  # néon qui s'allume
    x=X(d);s=np.sign(np.sin(2*np.pi*100*x))*.5+np.sin(2*np.pi*200*x)*.5;g=(rng.random(int(d*60))>.35).repeat(int(r/60)+1)[:len(x)]
    return flt(s,3000,'low')*g*np.exp(-x*5)
def zap():  # court-circuit
    x=X(.45);n=rng.standard_normal(len(x));cr=(rng.random(len(x))>.985)*rng.standard_normal(len(x))*4
    return flt(n*.6+cr,[1200,9000],'band')*np.exp(-x*7)+.5*np.sign(np.sin(2*np.pi*(120-80*x)*x))*np.exp(-x*9)
def impact():x=X(1.6);return np.sin(2*np.pi*(38*x+90*(1-np.exp(-x*10))/10))*np.exp(-x*2.5)+.5*flt(rng.standard_normal(len(x)),3000,'low')*np.exp(-x*6)
def riser(d):x=X(d);n=rng.standard_normal(len(x));return flt(n,[800,9000],'band')*(x/d)**2
def whoosh(d=.5):x=X(d);return flt(rng.standard_normal(len(x)),[1000,6000],'band')*np.sin(np.pi*x/d)**2
CH=[([58,61,65,70],34),([54,58,61,66],30),([61,65,68,73],37),([56,60,63,68],32)]
MEL=[[70,73,77,75],[73,70,66,68],[73,77,80,77],[75,72,68,72]]
dr=np.zeros(N);ba=np.zeros(N);mu=np.zeros(N);fx=np.zeros(N)
def beat(b0,b1,full=True,half=False):
    for bar in range(b0,b1):
        t=bar*BAR
        if half:
            put(dr,t,kick(),.9);put(dr,t+8*S,snare(),.6)
            for s in range(0,16,4):put(dr,t+s*S,hat(),.12)
            continue
        for s in (0,10):put(dr,t+s*S,kick(),.9)
        for s in (4,12):put(dr,t+s*S,snare(),.65)
        for s in (7,14):put(dr,t+s*S,ghost(),.18)
        for s in range(0,16,2):put(dr,t+s*S,hat(s==6),.13 if s%4 else .08)
        if full:
            for s in(1,3,9,11,15):put(dr,t+s*S,hat(),.07)
for bar in range(28):
    t=bar*BAR;c,root=CH[bar%4]
    if bar>=25:c,root=[61,65,68,72,77],37
    if bar<2:put(mu,t,pad(c,BAR+.05),.2)
    elif bar<17 or 21<=bar<25:
        put(mu,t,pad(c,BAR+.05),.16)
        put(ba,t,reese(root,6*S),.32);put(ba,t+10*S,reese(root,5*S),.28)
        for k,m in enumerate(MEL[bar%4]):put(mu,t+k*4*S+(2*S if k%2 else 0),rhodes(m),.11)
    elif 18<=bar<21:  # finale : coupure, sous-basse en battement de cœur
        put(mu,t,pad(c,BAR+.05),.26)
        for s in (0,3):put(ba,t+s*S*2,sub(root+12,.35),.5)
    elif bar>=25:
        put(mu,t,pad(c,BAR+.05),.26)
        if bar==25:
            for k,m in enumerate([77,80,84,89]):put(mu,t+k*2*S,chime(m),.2)
beat(2,12);beat(13,17);beat(21,25,half=True)
for s in range(0,16,2):put(dr,12*BAR+s*S,snare(),.2+.03*s)                 # roulement avant les demies
for s in range(0,16):put(dr,17*BAR+s*S,ghost(),.15+.02*s)
put(dr,0,kick(),.0);put(fx,0,riser(2*BAR),.35)
# intro : charleston filtré qui monte
for s in range(0,32,2):put(dr,s*S,hat(),.03+.003*s)
# néons qui s'allument
for t in(0,.06,.04,.2):put(fx,t,buzz(.25),.10)
for i in range(8):put(fx,(2+i*.22)*BAR,buzz(.3),.13);put(fx,(2+i*.22)*BAR,chime(70+[0,3,7,10,12,15,19,22][i]),.08)
put(fx,12.9*BAR,buzz(.25),.13);put(fx,17.9*BAR,buzz(.25),.13);put(fx,2*BAR,impact(),.55)
for d0 in (4,6,8,10,13,15):
    put(fx,(d0-.12)*BAR,whoosh(.4),.12)
    put(fx,(d0+.75)*BAR,zap(),.42);put(fx,(d0+.75)*BAR,impact(),.25)
    put(fx,(d0+.78)*BAR,chime(82),.12)
put(fx,12.2*BAR,riser(.75*BAR),.25);put(fx,17.2*BAR,riser(.75*BAR),.25)
put(fx,18*BAR,impact(),.55);put(fx,19*BAR,impact(),.6);put(fx,19.75*BAR,chime(77),.18)
put(fx,21*BAR,buzz(.3),.12);put(fx,22.4*BAR,chime(82),.16);put(fx,23.1*BAR,whoosh(.5),.18)
put(fx,25*BAR,impact(),.7);put(fx,25.2*BAR,buzz(.35),.13)
out=dr+ba+mu+fx
g=np.ones(N);i0=int((D-1.6)*r);g[i0:]=np.clip(1-np.arange(N-i0)/(1.6*r),0,1);out*=g
L=np.tanh(1.2*out*.8);L/=max(1,abs(L).max()/.89);L=L[:int(D*r)+r//2]
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
for k in range(0,40,4):print(k,round(20*np.log10(np.sqrt((L[k*r:(k+4)*r]**2).mean())+1e-9),1))
