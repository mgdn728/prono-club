# Musique originale de la vidéo du 24/12/2026 (soir) : « Boxing Day 1963 ». 116 bpm, sol majeur / mi mineur,
# beat anglais des années 60 (batterie sèche, basse au médiator, guitare twang avec trémolo, orgue), coup de cymbale + cuivres
# à chaque score, compteur qui cliquette, bande qui se rembobine, cuivres sur « RIEN N'EST ÉCRIT ».
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;B=60/116;BAR=4*B;D=21*BAR;N=int(r*(D+.5));rng=np.random.default_rng(1963)
def f(m):return 440*2**((m-69)/12)
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def X(d):return np.arange(int(d*r))/r
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def kick():x=X(.25);return np.sin(2*np.pi*(55*x+90*(1-np.exp(-x*35))/35))*np.exp(-x*14)
def snare():x=X(.22);return .7*flt(rng.standard_normal(len(x)),[1500,7000],'band')*np.exp(-x*18)+.4*np.sin(2*np.pi*190*x)*np.exp(-x*30)
def hat(o=0):x=X(.2 if o else .05);return flt(rng.standard_normal(len(x)),8000,'high')*np.exp(-x*(14 if o else 70))
def crash():x=X(2.2);return flt(rng.standard_normal(len(x)),5000,'high')*np.exp(-x*2.2)*np.minimum(1,x*300)
def tom(m):x=X(.35);return np.sin(2*np.pi*f(m)*x*(1+.3*np.exp(-x*20)))*np.exp(-x*9)
def bass(m,d):
    x=X(d);w=2*np.pi*f(m)*x;s=np.sin(w)+.5*np.sin(2*w)*np.exp(-x*6)+.25*np.sin(3*w)*np.exp(-x*10)
    return s*np.minimum(1,x*500)*np.exp(-x*2.5)*np.minimum(1,(d-x)*60)
def twang(m,d=.6):  # Karplus-Strong + trémolo
    n=int(d*r);p=int(r/f(m));buf=rng.uniform(-1,1,p);o=np.zeros(n)
    for i in range(n):o[i]=buf[i%p];buf[i%p]=.5*(buf[i%p]+buf[(i+1)%p])*.996
    x=X(d)[:n];return np.tanh(2*o)*(1-.35*(.5+.5*np.sin(2*np.pi*6.5*x)))
def organ(ms,d):
    x=X(d);s=0
    for m in ms:
        w=2*np.pi*f(m)*x*(1+.002*np.sin(2*np.pi*6*x));s=s+np.sin(w)+.5*np.sin(2*w)+.3*np.sin(4*w)+.2*np.sin(3*w)
    return s/len(ms)/2*np.minimum(1,x*80)*np.minimum(1,(d-x)*40)
def brass(ms,d):
    x=X(d);s=0
    for m in ms:
        for dt in (-.004,.004):
            ph=np.cumsum(np.full(len(x),f(m)*(1+dt)))/r;s=s+flt(np.sign(np.sin(2*np.pi*ph))*.6+np.sin(2*np.pi*ph),3200,'low')
    env=np.minimum(1,x*25)*(0.75+.25*np.exp(-x*6))*np.minimum(1,(d-x)*12)
    return s/len(ms)/2*env
def tick():x=X(.03);return flt(rng.standard_normal(len(x)),3000,'high')*np.exp(-x*200)
G=[(43,[55,59,62]),(40,[55,59,64]),(36,[55,60,64]),(38,[54,57,62])]           # Sol – Mim – Do – Ré
E=[(40,[55,59,64]),(36,[55,60,64]),(45,[57,60,64]),(47,[54,59,63])]           # Mim – Do – Lam – Si7
RIFFG=[[(0,74),(1.5,71),(2,74),(3,76)],[(0,74),(1.5,71),(2,67),(3,71)],[(0,72),(1.5,76),(2,79),(3,76)],[(0,74),(1,78),(2,81),(3,78)]]
RIFFE=[[(0,71),(1.5,67),(2,71),(3,74)],[(0,72),(1.5,67),(2,64),(3,67)],[(0,72),(1.5,69),(2,76),(3,72)],[(0,71),(1,75),(2,78),(3,75)]]
dr=np.zeros(N);ba=np.zeros(N);gt=np.zeros(N);og=np.zeros(N);fx=np.zeros(N)
def groove(b0,b1,prog,riff,full=True,drums=True,riffv=.32):
    for bar in range(b0,b1):
        t=bar*BAR;k=bar%4;root,ch=prog[k]
        if drums:
            for s in (0,2.5):put(dr,t+s*B,kick(),.9)
            for s in (1,3):put(dr,t+s*B,snare(),.55)
            for s in range(8):put(dr,t+s*B/2,hat(s==7),.18 if s%2==0 else .12)
        for s,n in ((0,0),(1,7),(2,12),(3,7)) if full else ((0,0),(2,7)):put(ba,t+s*B,bass(root+n,B*.95),.42)
        for s in ((.5,1.5,2.5,3.5) if full else (0,)):put(og,t+s*B,organ(ch,B*(.45 if full else 3.8)),.2)
        for s,m in riff[k]:put(gt,t+s*B,twang(m,.55),riffv)
def hit(bar,ch,v=1,d=.9):
    t=bar*BAR;put(fx,t,crash(),.32*v);put(fx,t,brass(ch,d),.42*v);put(dr,t,kick(),1)
# 0-2 : intro (projecteur, orgue, roulement, coup sur « 66 BUTS »)
x=X(.25);put(fx,0,flt(rng.standard_normal(len(x)),[1200,3500],'band')*np.exp(-x*30),.5)
for k in range(16):put(fx,k*B/4*1.0+0.02,tick(),.15)               # cliquetis du projecteur
put(og,0,organ([55,59,62],BAR*1.4),.22)
for bar,m in ((0,79),(.5,78),(.75,76)):put(gt,bar*BAR,twang(m,.8),.3)
for k,m in enumerate([45,45,43,43,41,41,38,38]):put(dr,BAR+k*B/2*.7,tom(m),.5)
hit(1.4,[67,71,74,79],1.2,1.0)
# 2-7 : groove + coups sur chaque score
groove(2,7,G,RIFFG)
for s in (2,3,4,5,5.75,6.5):
    hit(s,[67,71,74] if s!=6.5 else [69,72,76],.8,.45)
    for k in range(8):put(fx,s*BAR+.05+k*.07,tick(),.2)
# 7 : « 66 »
hit(7,[67,71,74,79],1.3,1.6);put(ba,7*BAR,bass(31,1.6),.5)
for s in (7.5,7.75):put(dr,s*BAR,snare(),.5)
# 8-9 : rembobinage (bande qui s'arrête puis tourne à l'envers)
x=X(.9);put(fx,8*BAR,flt(rng.standard_normal(len(x)),[300,3000],'band')*np.linspace(.2,1,len(x)),.35)
x=X(.9);sw=np.sin(2*np.pi*np.cumsum(np.linspace(1800,200,len(x)))/r)*.5;put(fx,8*BAR,sw*np.exp(-x*1.5),.25)
for k in range(24):put(fx,8*BAR+k*.035,tick(),.25)
put(og,8.45*BAR,organ([52,55,59],BAR*.55),.18)
for s,m in ((8.5,71),(8.75,67)):put(gt,s*BAR,twang(m,.5),.28)
for k in range(4):put(dr,8.75*BAR+k*B/4,snare(),.25+.1*k)
# 9-12 : retours en mi mineur
groove(9,12,E,RIFFE)
for s in (9,10,11):hit(s,[64,67,71],.85,.5)
# 12-13,6 : arrêt, puis cuivres sur « RIEN N'EST ÉCRIT »
put(fx,12*BAR,brass([59,62,66],.4),.35);put(dr,12*BAR,kick(),.9)
put(fx,12.1*BAR,brass([62,66,69],.35),.35)
hit(12.35,[55,59,62,67,71],1.4,2.4);put(ba,12.35*BAR,bass(31,2.4),.55)
# 13,6-16 : appli, groove léger
groove(14,16,G,RIFFG,full=False,drums=False,riffv=.22)
for bar in (14,15):
    for s in range(8):put(dr,bar*BAR+s*B/2,hat(0),.1)
put(fx,14.6*BAR,brass([67,71,74],.5),.3)
# 16-19 : appel, plein
groove(16,19,G,RIFFG)
hit(16,[67,71,74],.7,.4);hit(17.3,[67,71,74,79],1.0,.9)
# 19-21 : fin, accord tenu
hit(19,[55,59,62,67,71],1.1,3.0);put(ba,19*BAR,bass(31,3),.5);put(og,19*BAR,organ([55,59,62,67],3.6),.22)
put(gt,19.5*BAR,twang(79,1.2),.3)
mix=dr*.8+ba*.9+gt*.8+og*.9+fx*.9
g=np.ones(N);i=int((D-1.6)*r);g[i:]=np.linspace(1,0,N-i)**1.5;mix*=g
L=np.tanh(1.2*mix);L/=max(1,abs(L).max()/.9)
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
print('ok',D)
