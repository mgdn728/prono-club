# Musique originale du 18/12/2026 : « zapping du samedi soir », synthwave-funk, 112,5 bpm, fa mineur
# (fa m – ré♭ – la♭ – mi♭), basse synthé, arpège en dents de scie, bruits de zapping calés sur les changements de chaîne.
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;B=60/112.5;D=61*B;N=int(r*(D+.2));R=np.random.default_rng(1218);Q=B/4
f=lambda m:440*2**((m-69)/12)
X=lambda d:np.arange(int(d*r))/r
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
dry=np.zeros(N);wet=np.zeros(N)
def put(t,s,v=1,w=.2):
    i=int(t*r);n=min(len(s),N-i)
    if n>0 and i>=0:dry[i:i+n]+=v*s[:n];wet[i:i+n]+=v*w*s[:n]
def kick():x=X(.4);return np.sin(2*np.pi*(48*x+110*(1-np.exp(-x*30))/30))*np.exp(-x*7)
def snare():x=X(.3);return .6*flt(R.standard_normal(len(x)),[1500,8000],'band')*np.exp(-x*16)+.4*np.sin(2*np.pi*190*x)*np.exp(-x*25)
def hat(o=0):x=X(.25 if o else .05);return flt(R.standard_normal(len(x)),8000,'high')*np.exp(-x*(12 if o else 80))
def saw(m,d,cut=2500,det=.08):
    x=X(d);s=0
    for c in(-det,0,det):ph=(f(m+c)*x)%1;s=s+2*ph-1
    return flt(s/3,cut,'low')
def pluck(m,d=.22):x=X(d);return saw(m,d,3200)*np.exp(-x*14)*np.minimum(1,x*400)
def bass(m,d):x=X(d);return np.tanh(1.8*flt(saw(m,d,900,.03),400,'low')*2)*np.minimum(1,x*200)*np.minimum(1,(d-x)*60)
def pad(ms,d):x=X(d);s=sum(saw(m,d,1400,.12) for m in ms)/len(ms);return s*np.minimum(1,x*3)*np.minimum(1,(d-x)*4)
def boom():x=X(1.6);return np.tanh(1.6*np.sin(2*np.pi*(36*x+80*(1-np.exp(-x*14))/14))*np.exp(-x*2.4))
def zap():   # changement de chaîne : grésillement + chute de hauteur
    x=X(.35);n=flt(R.standard_normal(len(x)),[300,7000],'band')*np.exp(-x*9)
    return n+.5*np.sign(np.sin(2*np.pi*np.cumsum(1800*np.exp(-x*12)+60)/r))*np.exp(-x*10)
def click():x=X(.03);return flt(R.standard_normal(len(x)),3000,'high')*np.exp(-x*200)
def blip(m):x=X(.12);return np.sin(2*np.pi*f(m)*x)*np.exp(-x*25)
def coin():x=X(.7);return (np.sin(2*np.pi*1975*x)*(x<.07)+np.sin(2*np.pi*2637*x)*(x>=.07))*np.exp(-x*5)
CH=[(41,[65,68,72]),(37,[65,68,73]),(44,[63,68,72]),(39,[63,67,70])]   # fa m, ré♭, la♭, mi♭ (1 mesure chacun)
ARP=[0,1,2,1,2,0,2,1]
BL=[(0,0,.75),(.75,0,.25),(1.5,12,.5),(2.5,0,.5),(3,7,.25),(3.5,10,.5)]   # motif de basse (en temps)
MEL=[[(0,77,1.5),(1.5,75,.5),(2,72,1),(3,75,1)],[(0,73,1),(1,72,.5),(1.5,70,1.5),(3,68,1)],
     [(0,72,1.5),(1.5,75,.5),(2,80,1),(3,79,1)],[(0,75,2),(2,72,.5),(2.5,70,.5),(3,67,1)]]
def groove(a,b,dr=1,bs=1,ar=1,mel=0,pd=0):
    k=0;t=a
    while t<b-1e-6:
        bar=int(round(t/(4*B)))%4;ro,tr=CH[bar];e=min(b,t+4*B)
        for j in range(4):
            tt=t+j*B
            if tt>=b:break
            if dr:
                put(tt,kick(),.9*dr,0)
                if j in(1,3):put(tt,snare(),.5*dr,.35)
                for h in range(4):put(tt+h*Q,hat(h==2),(.12 if h%2 else .07)*dr,0)
                if j==2:put(tt+2*Q,kick(),.5*dr,0)
        if bs:
            for s,o,l in BL:
                if t+s*B<b:put(t+s*B,bass(ro+o-12,l*B*.95),.32*bs,0)
        if ar:
            for i in range(16):
                if t+i*Q<b:put(t+i*Q,pluck(tr[ARP[i%8]]+(12 if i%8>=4 else 0)),.11*ar,.5)
        if pd:put(t,pad(tr,min(4*B,b-t)),.14*pd,.6)
        if mel:
            for s,m,l in MEL[bar]:
                if t+s*B<b:put(t+s*B,saw(m,l*B*.9,2200,.1)*np.minimum(1,X(l*B*.9)*80)*np.exp(-X(l*B*.9)*1.2),.12*mel,.6)
        t+=4*B
T=lambda n:n*B
# 0-6 temps : la télé s'allume, tic d'horloge, puis « 1 seule télé » (temps 4)
put(.05,click(),.5);put(.12,zap(),.25);put(.15,boom(),.7,.3);put(0.1,pad([65,68,72],T(4)),.12,.6)
for k in range(4):put(T(k),blip(84),.18,.4);put(T(k),hat(),.15)
put(T(4),boom(),1,.4);put(T(4),snare(),.6,.6);put(T(4),pad([53,60,65,68],T(2)),.2,.6)
for k in range(4):put(T(5)+k*Q,snare(),.15+.12*k,.2)
# chaîne 1, 2, 3 : une couche de plus à chaque chaîne
groove(T(6),T(14),dr=1,bs=1,ar=0)
groove(T(14),T(22),dr=1,bs=1,ar=1)
groove(T(22),T(30),dr=1,bs=1,ar=1,pd=1)
for n in(6,14,22,30,35):put(T(n)-.05,zap(),.32,.3);put(T(n)-.05,click(),.6)
# 20h45 : on coupe la batterie, filtre et basse seule, puis montée
groove(T(30),T(34),dr=0,bs=1,ar=.5,pd=1)
x=X(T(1));put(T(34),flt(R.standard_normal(len(x)),[500,7000],'band')*(x/T(1))**2,.3)
for k in range(4):put(T(34)+k*Q,kick(),.3+.15*k,0)
# débat : refrain complet + bips de télécommande sur chaque temps
put(T(35),boom(),1,.4);groove(T(35),T(45),dr=1,bs=1,ar=1,mel=1,pd=.6)
for n in range(37,45):put(T(n),blip([77,80,84][(n-37)%3]),.12,.3)
# appli : plus léger, pièce au toucher (2,0 s) et coupon (2,9 s)
groove(T(45),T(54),dr=.7,bs=1,ar=.8,pd=.5)
put(T(45)+2.0,click(),.7);put(T(45)+2.0,coin(),.3,.6);put(T(45)+2.9,coin(),.25,.6)
# fin
put(T(54),boom(),1,.4);groove(T(54),T(58),dr=.8,bs=1,ar=1,mel=1)
put(T(58),boom(),.9,.4);put(T(58),pad([53,60,65,68,72],T(3)),.22,.7)
for m in(65,68,72,77):put(T(58),pluck(m,1.2),.2,.8)
# réverbe simple
L=int(1.4*r);out=[]
for s in(3,4):
    ir=np.random.default_rng(s).standard_normal(L)*np.exp(-np.arange(L)/r*4.5);ir=flt(ir,4500,'low');ir/=np.sqrt((ir**2).sum())
    n=N+L;w=np.fft.irfft(np.fft.rfft(wet,n)*np.fft.rfft(ir,n),n)[:N];out.append(dry+.7*w)
o=np.stack(out,1);o=np.tanh(o*.9);o/=abs(o).max()/.89
w=wave.open('mix.wav','wb');w.setparams((2,2,r,0,'NONE',''));w.writeframes((o*32767).astype('<i2').tobytes())
for a,b in((0,6),(6,14),(14,22),(22,30),(30,35),(35,45),(45,54),(54,61)):print(a,b,round(20*np.log10(np.sqrt((o[int(T(a)*r):int(T(b)*r)]**2).mean())),1))
