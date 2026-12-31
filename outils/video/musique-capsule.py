# Musique originale de la vidéo du 31/12/2026 midi « La capsule 2027 » : moombahton de Nouvel An, 108 bpm, si mineur -> ré majeur.
# Tic-tac d'horloge en intro, porte du coffre qui s'ouvre (boum + drop), dembow sur les fiches, « clonk » métallique quand une fiche
# entre dans le coffre, coupure + cloches 5-4-3-2-1 sur la fermeture, boum + feu d'artifice au scellé, groove filtré sur l'appli.
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;B=60/108;S=B/4;D=42.3;N=int(r*D);rng=np.random.default_rng(31)
def f(m):return 440*2**((m-69)/12)
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def X(d):return np.arange(int(d*r))/r
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def kick():x=X(.3);return np.sin(2*np.pi*(45*x+120*(1-np.exp(-x*30))/30))*np.exp(-x*10)
def snare():x=X(.18);return .7*flt(rng.standard_normal(len(x)),[1500,7000],'band')*np.exp(-x*20)+.4*np.sin(2*np.pi*190*x)*np.exp(-x*30)
def hat(o=0):x=X(.14 if o else .04);return flt(rng.standard_normal(len(x)),8000,'high')*np.exp(-x*(25 if o else 90))
def tick(h):x=X(.05);return np.sin(2*np.pi*(2400 if h else 1800)*x)*np.exp(-x*120)+.3*flt(rng.standard_normal(len(x)),5000,'high')*np.exp(-x*200)
def saw(m,x):return 2*((f(m)*x)%1)-1
def wob(m,d):  # basse qui « wobble » en croches
    x=X(d);s=sum(saw(m+o,x*(1+dt)) for o,dt in((0,0),(0,.004),(-12,0)))/3
    lfo=.5+.5*np.cos(2*np.pi*x/(B/2));s=flt(s,1800,'low')*(.4+.6*lfo)
    return np.tanh(2*s)*np.minimum(1,x*150)*np.minimum(1,(d-x)*60)
def brass(ms,d):
    x=X(d);s=sum(saw(m,x)+saw(m,x*1.003) for m in ms)/len(ms)/2
    env=np.minimum(1,x*60)*np.exp(-x*3.5);return flt(s,2600,'low')*env
def pad(ms,d):
    x=X(d);s=sum(np.sin(2*np.pi*f(m)*x)+.3*np.sin(2*np.pi*f(m)*2.003*x) for m in ms)/len(ms)
    return s*np.minimum(1,x*2)*np.minimum(1,(d-x)*3)
def box(m,d=.9):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.4*np.sin(2*w)*np.exp(-x*8)+.2*np.sin(5.4*w)*np.exp(-x*25))*np.exp(-x*4)*np.minimum(1,x*1500)
def bell(m,d=1.6):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.5*np.sin(2.76*w)*np.exp(-x*3)+.3*np.sin(5.4*w)*np.exp(-x*6))*np.exp(-x*2.2)*np.minimum(1,x*900)
def boom(d=1.8):x=X(d);return np.sin(2*np.pi*(32*x+70*(1-np.exp(-x*8))/8))*np.exp(-x*2.2)+.25*flt(rng.standard_normal(len(x)),400,'low')*np.exp(-x*4)
def clonk():x=X(.6);return (np.sin(2*np.pi*310*x)*np.exp(-x*14)+.6*np.sin(2*np.pi*847*x)*np.exp(-x*20)+.5*np.sin(2*np.pi*95*x)*np.exp(-x*9))+.4*flt(rng.standard_normal(len(x)),[200,2000],'band')*np.exp(-x*40)
def swish(d=.45):
    x=X(d);n=rng.standard_normal(len(x));out=np.zeros(len(x));k=len(x)//8
    for i in range(8):a=n[i*k:(i+1)*k];out[i*k:(i+1)*k]=flt(a,[500+i*500,1200+i*700],'band')
    return out*np.sin(np.pi*x/d)**2
def riser(d):x=X(d);return flt(rng.standard_normal(len(x)),[300,6000],'band')*(x/d)**2+.3*np.sin(2*np.pi*np.cumsum(np.linspace(200,1200,len(x)))/r)*(x/d)**2
def crack(d=1.5):
    x=X(d);s=np.zeros(len(x))
    for _ in range(90):i=rng.integers(0,len(x)-800);s[i:i+800]+=flt(rng.standard_normal(800),3000,'high')*np.exp(-np.arange(800)/80)*rng.uniform(.3,1)
    return s*np.exp(-x*1.2)
def whistle(d=1.1):x=X(d);return np.sin(2*np.pi*np.cumsum(np.linspace(900,2600,len(x)))/r)*np.minimum(1,x*20)*np.minimum(1,(d-x)*30)*.5
Bm=([59,62,66],47);G=([55,59,62],43);Dm=([57,62,66],50);A=([57,61,64],45)
PRO1=[Bm,G,Dm,A];PRO2=[Dm,A,Bm,G]
MEL=[[(0,74),(3,73),(6,71),(10,69),(12,71)],[(0,71),(3,74),(6,78),(10,76)],[(0,78),(2,76),(6,74),(10,73),(12,74)],[(0,73),(3,76),(6,73),(8,71),(12,69)]]
dr=np.zeros(N);ba=np.zeros(N);mu=np.zeros(N);fx=np.zeros(N)
def bar(t,ch,plein=1,mel=None,demi=0):
    c,b=ch
    for s in ((0,8) if demi else (0,4,8,12)):put(dr,t+s*S,kick(),.9)
    if not demi:
        for s in (3,6,11,14):put(dr,t+s*S,snare(),.42)
        for s in range(0,16,2):put(dr,t+s*S,hat(s in(6,14)),.12)
    else:put(dr,t+12*S,snare(),.45)
    for s in (0,6,8,14):put(ba,t+s*S,wob(b-12+(12 if s==14 else 0),2*S if s!=8 else 4*S),.3)
    put(mu,t,pad(c,4*B),.14)
    if plein:
        for s in (3,11):put(mu,t+s*S,brass([m+12 for m in c],1.2*S),.2)
    if mel is not None:
        for s,m in MEL[mel]:put(mu,t+s*S,box(m),.22)
b=lambda k:k*B
# intro 0-8 temps : horloge + boîte à musique + nappe
for k in range(8):put(fx,b(k),tick(k%2==0),.35)
put(mu,0,pad(Bm[0],4*B),.18);put(mu,b(4),pad(G[0],4*B),.18)
for i,(s,m) in enumerate([(0,74),(2,73),(3,71),(4,78),(6,76),(7,74)]):put(mu,b(s),box(m,1.2),.25)
put(fx,b(5),riser(3*B),.3)
put(fx,b(8)-.05,boom(),.75);put(fx,b(8),bell(83,2),.25)
# titre 8-16 : groove en demi
for k,ch in enumerate([Bm,G]):bar(b(8+4*k),ch,plein=0,demi=1,mel=k)
# fiches 16-46 : dembow complet
t=b(16);i=0
while t<b(46)-.01:bar(t,PRO1[i%4],mel=i%4);t+=4*B;i+=1
for k in range(5):
    put(fx,b(16+6*k)-.15,swish(),.35)
    put(fx,b(16+6*k+5),clonk(),.5)
# fermeture 46-52 : coupure, cloches 5-4-3-2-1
put(mu,b(46),pad(A[0],6*B),.22);put(fx,b(46),riser(6*B),.25)
for j,m in enumerate([71,73,74,76,78]):put(fx,b(47+j),bell(m),.33);put(fx,b(47+j),tick(1),.3)
put(fx,b(52)-.05,boom(2.2),.85);put(fx,b(52),crack(2),.35);put(fx,b(51.2),whistle(),.25);put(fx,b(53),crack(1.6),.25)
put(mu,b(52),brass([62,66,69,74],3*B),.35);put(mu,b(52),bell(86,2.5),.2)
# appli 52-62 : groove en demi, ré majeur
t=b(52);i=0
while t<b(62)-.01:bar(t,PRO2[i%4],plein=0,demi=1);t+=4*B;i+=1
put(fx,b(56)-.15,swish(),.3)
# appel 62-70 : groove plein
put(fx,b(62)-.1,swish(),.3);t=b(62);i=0
while t<b(70)-.01:bar(t,PRO2[i%4],mel=(2,0)[i%2]);t+=4*B;i+=1
put(mu,b(62),brass([66,69,74],2*S),.3)
# fin 70 : accord final
put(fx,b(70),boom(2),.5);put(mu,b(70),pad([62,66,69,74],6*B),.3);put(mu,b(70),brass([62,66,69],2*B),.3);put(mu,b(70),bell(78,3),.25);put(fx,b(70),crack(2),.15)
out=dr*.8+ba*.9+mu+fx
g=np.ones(N);i0=int((D-1.5)*r);g[i0:]=np.linspace(1,0,N-i0);out*=g
out=np.tanh(1.2*out);out/=abs(out).max()/.89
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((out*32767).astype('<i2').tobytes());w.close()
