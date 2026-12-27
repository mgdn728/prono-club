# Musique originale de la vidéo du 27/12/2026 midi « Boxing Day 2026 : le tube à buts » (synthèse numpy/scipy).
# Nu-disco 126 bpm, fa dièse mineur puis la majeur au verdict. Une note de verre qui monte à chaque ballon qui tombe,
# cuivre court à chaque score, coupure sèche sur le 0-0 d'Ipswich, montée sur les 4 buts de Brighton, crash + cuivres sur « 14 BUTS ».
# Sortie : mix.wav puis ffmpeg loudnorm -> musique.m4a
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;BAR=240/126;BT=BAR/4;S=BT/4;D=19*BAR;N=int(D*r)+r;rng=np.random.default_rng(1227)
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def kick():x=X(.3);return np.sin(2*np.pi*(45*x+130*(1-np.exp(-x*30))/30))*np.exp(-x*10)
def snare():x=X(.22);return .6*flt(rng.standard_normal(len(x)),[1500,8000],'band')*np.exp(-x*20)+.5*np.sin(2*np.pi*190*x)*np.exp(-x*30)
def hat(o):x=X(.22 if o else .05);return flt(rng.standard_normal(len(x)),8000,'high')*np.exp(-x*(13 if o else 90))
def crash():x=X(2.2);return flt(rng.standard_normal(len(x)),5000,'high')*np.exp(-x*1.6)
def saw(fr,x):return 2*((fr*x)%1)-1
def bass(m,d):
    x=X(d);s=saw(f(m),x)+.5*np.sin(2*np.pi*f(m)*x);s=flt(s,900,'low')
    return s*np.minimum(1,x*300)*np.exp(-x*4)*np.minimum(1,(d-x)*60)
def stab(ch,d,cut=3000):
    x=X(d);s=sum(saw(f(m)*1.003,x)+saw(f(m)*.997,x) for m in ch)/len(ch)
    return flt(s,cut,'low')*np.minimum(1,x*200)*np.exp(-x*7)*np.minimum(1,(d-x)*50)
def pad(ch,d):
    x=X(d);s=sum(np.sin(2*np.pi*f(m)*x)+.3*np.sin(4*np.pi*f(m)*x) for m in ch)/len(ch)
    return s*np.minimum(1,x*3)*np.minimum(1,(d-x)*3)
def brass(ch,d):
    x=X(d);s=sum(saw(f(m)*(1+.003*np.sin(2*np.pi*5*x)),x) for m in ch)/len(ch)
    env=np.minimum(1,x*40)*(0.6+.4*np.exp(-x*6))*np.minimum(1,(d-x)*20)
    return flt(s,2600,'low')*env
def glass(m):
    x=X(.7);w=2*np.pi*f(m)*x
    return (np.sin(w)+.4*np.sin(2.76*w)*np.exp(-x*12)+.2*np.sin(5.4*w)*np.exp(-x*20))*np.exp(-x*5)*np.minimum(1,x*600)
def bwomp():
    x=X(1.0);fr=110*np.exp(-x*1.2);return np.tanh(2*np.sin(2*np.pi*np.cumsum(fr)/r))*np.exp(-x*2.5)
def riser(d):
    x=X(d);n=rng.standard_normal(len(x));out=np.zeros(len(x));k=2048
    for i in range(0,len(x),k):
        c=600+7000*(i/len(x))**2;out[i:i+k]=flt(n[i:i+k],c,'low')
    return out*(x/d)**2
dr=np.zeros(N);ba=np.zeros(N);hm=np.zeros(N);fx=np.zeros(N)
MIN=[([54,57,61,64],30),([50,54,57,61],26),([52,56,59,62],28),([49,52,56,59],25)]   # F#m9 D E C#m
MAJ=[([57,61,64,68],33),([54,57,61,64],30),([50,54,57,62],26),([52,56,59,64],28)]   # A F#m D E
def groove(b0,b1,prog,full=True,stabs=True):
    for bar in range(int(b0),int(np.ceil(b1))):
        t=bar*BAR;ch,root=prog[bar%4]
        for k in range(4):
            if bar+k/4<b0 or bar+k/4>=b1:continue
            put(dr,t+k*BT,kick(),.9)
            if k in(1,3):put(dr,t+k*BT,snare(),.42)
            put(dr,t+k*BT+BT/2,hat(1),.16 if full else .1)
            put(dr,t+k*BT+BT/4,hat(0),.07);put(dr,t+k*BT+3*BT/4,hat(0),.07)
            for s,o in((0,0),(2,12)):put(ba,t+k*BT+s*S,bass(root+o,S*1.8),.42)
        if stabs:
            for s in(6,14,22 if full else 99):
                if s<16 and bar+s/16>=b0 and bar+s/16<b1:put(hm,t+s*S,stab([m+12 for m in ch],S*1.6),.22)
        put(hm,max(t,b0*BAR),pad(ch,BAR*min(1,b1-bar)),.12)
# accroche et résultats (fa dièse mineur)
groove(0,4.25,MIN);groove(4.75,10.5,MIN)
put(fx,0,crash(),.3);put(hm,0,brass([54,61,66,69],.5),.35)
for k in range(4):put(dr,(1.75+k/16)*BAR,snare(),.25+.1*k)          # roulement avant « ET CETTE ANNÉE ? »
put(hm,1*BAR,brass([57,61,66],.35),.3)
# scores : cuivre court au moment où le score s'affiche
M=[(2,1,2,0),(3,1,0,2),(4,1.5,0,0),(5.5,1,1,0),(6.5,1,1,2),(7.5,1.5,1,1),(9,1.5,0,4)]
SC=[54,57,59,61,64,66,69,71,73,76,78,81,83,85,88]   # pentatonique qui monte
n=0
for s,d,x,y in M:
    tr=(s+.25)*BAR
    if x+y==0:
        put(fx,tr,bwomp(),.5)            # 0-0 : tout s'arrête
        for k in range(2):put(dr,(4.5+k*.125)*BAR,kick(),.6)
    else:put(hm,tr,brass([66,69,73],.22),.3)
    for i in range(x+y):put(fx,(s+.5+i*.25)*BAR,glass(SC[n]),.36);n+=1
put(fx,9*BAR,riser(1.5*BAR),.25)
# verdict : la majeur
put(fx,10.5*BAR,crash(),.4);put(hm,10.5*BAR,brass([57,64,69,73,76],1.2),.45)
groove(10.5,12.5,MAJ)
put(hm,11.5*BAR,brass([62,66,69,74],.4),.3)
# aujourd'hui : groove filtrée qui remonte
tmp=[dr.copy(),ba.copy(),hm.copy()]
dr[:]=0;ba[:]=0;hm[:]=0;groove(12.5,15,MAJ,full=False)
seg=slice(int(12.5*BAR*r),int(15*BAR*r))
for a in(dr,ba,hm):
    s=a[seg].copy();out=np.zeros(len(s));k=2048
    for i in range(0,len(s),k):c=500+9000*(i/len(s))**1.5;out[i:i+k]=flt(s[i:i+k],c,'low')
    a[seg]=out
for a,b in zip((dr,ba,hm),tmp):a+=b
put(fx,13.25*BAR,brass([61,64,69,73],.5),.32);put(fx,12.5*BAR,crash(),.2)
# appli puis fin
groove(15,17,MAJ)
put(fx,17*BAR,crash(),.35);put(hm,17*BAR,brass([45,57,64,69,73],2.5),.45);put(hm,17*BAR,pad([57,61,64,68,71],2*BAR),.25)
put(ba,17*BAR,bass(33,1.2),.5);put(dr,17*BAR,kick(),.9)
L=dr*.85+ba*.9+hm+fx
L=np.tanh(1.2*L);L=L[:int(D*r)]
g=np.ones(len(L));i0=int((D-1.5)*r);g[i0:]=np.linspace(1,0,len(L)-i0);L*=g
L/=abs(L).max()/.89
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes());w.close()
print('ok',len(L)/r)
