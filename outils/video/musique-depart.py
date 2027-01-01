# Musique originale de la vidéo du 01/01/2027 (midi) : « Ligne de départ » (saison de janvier).
# 124 bpm, sol dièse mineur (sol# m – mi – si – fa#), hymne de stade façon fanfare de batterie (caisse claire de défilé, toms, stomp, cuivres synthé).
# Calée sur l'image en mesures (BAR = 4 temps) : 0-4 accroche (cuivres à chaque texte), 4-8 couloirs (cloche à chaque couloir),
# 10 « À vos marques » (coupure, cœur), 11 « Prêts » (roulement + montée), 12 « PARTEZ » (coup de pistolet + crash + tout le groupe),
# 16 deuxième écran (break), 19-22 appel (demi-tempo), 22-24 fin (accord de si majeur).
# Sortie mix.wav puis : ffmpeg -i mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 44100 -ac 2 -c:a aac -b:a 192k musique.m4a
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;B=60/124;S=B/4;BAR=4*B;D=24*BAR;N=int(D*r)+r;rng=np.random.default_rng(2027)
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0:b[i:i+n]+=v*s[:n]
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def nz(d):return rng.standard_normal(int(d*r))
def kick():x=X(.45);return np.tanh(2*np.sin(2*np.pi*(44*x+140*(1-np.exp(-x*30))/30))*np.exp(-x*7))
def stomp():x=X(.3);return .8*kick()[:len(x)]+.5*flt(nz(.3),[150,900],'band')*np.exp(-x*18)
def clap():
    x=X(.25);s=np.zeros(len(x))
    for d in (0,.008,.017):put(s,d,flt(nz(.25),[1000,6000],'band')*np.exp(-X(.25)*30),1)
    return s
def snare(v=1):x=X(.18);return (flt(nz(.18),[1800,9000],'band')*np.exp(-x*32)+.5*np.sin(2*np.pi*210*x)*np.exp(-x*40))*v
def tom(m):x=X(.4);return np.sin(2*np.pi*(f(m)*x+30*(1-np.exp(-x*12))/12))*np.exp(-x*9)
def hat():x=X(.05);return flt(nz(.05),8000,'high')*np.exp(-x*90)
def crash(d=2.5):x=X(d);return flt(nz(d),5000,'high')*np.exp(-x*1.8)
def saw(m,x):
    s=0
    for k in range(1,14):s=s+np.sin(2*np.pi*f(m)*k*x)/k
    return s
def bass(m,d):x=X(d);return flt(np.tanh(1.5*saw(m,x)),900,'low')*np.minimum(1,x*300)*np.minimum(1,(d-x)*60)
def brass(ms,d,cut=2500):
    x=X(d);s=sum(saw(m,x*1.002)+saw(m,x*.998) for m in ms)/len(ms)
    env=np.minimum(1,x*60)*np.exp(-x*2.5)*np.minimum(1,(d-x)*30)
    return flt(s*env,cut,'low')
def pad(ms,d):
    x=X(d);s=sum(np.sin(2*np.pi*f(m)*x)+.3*np.sin(2*np.pi*f(m)*2.003*x) for m in ms)/len(ms)
    return s*np.minimum(1,x*3)*np.minimum(1,(d-x)*3)
def bell(m):
    x=X(1.6);w=2*np.pi*f(m)*x;return np.sin(w+2.2*np.exp(-x*3)*np.sin(3.5*w))*np.exp(-x*3.2)
def lead(m,d):
    x=X(d);w=2*np.pi*f(m)*x*(1+.004*np.sin(2*np.pi*5.5*x)*np.minimum(1,x*4))
    return flt(np.tanh(2*np.sin(w))+.3*np.sin(2*w),4000,'low')*np.minimum(1,x*200)*np.exp(-x*1.5)*np.minimum(1,(d-x)*40)
def pistol():x=X(1.8);return np.tanh(4*flt(nz(1.8),[300,7000],'band')*(np.exp(-x*45)+.18*np.exp(-x*3)))
def heart():x=X(.3);return np.sin(2*np.pi*(38*x+40*(1-np.exp(-x*20))/20))*np.exp(-x*12)
def riser(d):
    x=X(d);s=nz(d);out=np.zeros(len(x));n=10;L=len(x)//n
    for k in range(n):
        a=k*L;b=len(x) if k==n-1 else (k+1)*L;out[a:b]=flt(s,[300+k*500,900+k*900],'band')[a:b]
    return out*(x/d)**2
CH=[([68,71,75],44),([64,68,71],40),([66,71,75],47),([66,70,73],42)]
MEL=[[(0,80),(3,83),(6,87),(8,85),(10,83),(12,80)],[(0,83),(3,80),(6,78),(8,80),(12,75)],
     [(0,78),(2,80),(4,83),(7,87),(10,85),(12,83)],[(0,85),(3,82),(6,78),(10,82),(12,85),(14,87)]]
dr=np.zeros(N);ba=np.zeros(N);mu=np.zeros(N);fx=np.zeros(N)
T=lambda bar,st=0:bar*BAR+st*S
# 0-4 : accroche
for t,c in ((T(0),0),(T(0,8),0),(T(1),1),(T(2),2)):put(mu,t,brass(CH[c][0]+[CH[c][0][0]-12],1.2),.5);put(dr,t,kick(),.9)
put(fx,T(0,8),crash(1.5),.25)
for bar in range(0,4):
    put(ba,T(bar),bass(CH[bar%4][1]-12,BAR),.35)
    if bar>=1:
        for st in (0,8):put(dr,T(bar,st),stomp(),.7)
        for st in (4,12):put(dr,T(bar,st),clap(),.45)
put(fx,T(3),riser(BAR),.35)
for k in range(8):put(dr,T(3,8+k),snare(.25+.08*k),.6)
# 4-10 : groove de fanfare
def groove(bar,plein=False,demi=False):
    c,b=CH[bar%4]
    if demi:
        put(dr,T(bar),kick(),.9);put(dr,T(bar,8),clap(),.55)
        for st in range(0,16,4):put(dr,T(bar,st+2),hat(),.18)
        put(ba,T(bar),bass(b-12,BAR*.9),.33);put(mu,T(bar),pad(c,BAR),.22);return
    for st in (0,6,8,14 if plein else 11):put(dr,T(bar,st),kick() if st in(0,8) else stomp(),.85 if st in(0,8) else .5)
    for st in (4,12):put(dr,T(bar,st),clap(),.5)
    acc={2,5,7,10,13,15}
    for st in range(16):put(dr,T(bar,st),snare(1 if st in acc else .35),.32)
    if bar%2==1:put(dr,T(bar,14),tom(50),.5);put(dr,T(bar,15),tom(45),.5)
    for st in range(0,16,2):put(ba,T(bar,st),bass(b-12+(12 if st in(6,14) else 0),S*1.8),.33)
    for st in (0,10):put(mu,T(bar,st),brass(c,S*(5 if st==0 else 4),1800 if not plein else 3200),.3 if not plein else .36)
    put(mu,T(bar),pad(c,BAR),.12)
    if plein:
        for st,m in MEL[bar%4]:put(mu,T(bar,st),lead(m,S*3),.2)
        for st in range(0,16,2):put(dr,T(bar,st+1),hat(),.15)
for bar in range(4,10):groove(bar)
for k,m in enumerate((80,83,85,87)):put(fx,T(4+k),bell(m),.32)        # un couloir par mesure
put(fx,T(8),crash(2),.22);put(mu,T(8),brass([68,71,75,80],1.5),.35)   # « tout le monde repart de zéro »
# 10 : À vos marques (coupure) ; 11 : Prêts (roulement + montée)
put(mu,T(10),brass([56,63,68],1.6,1200),.5);put(dr,T(10),kick(),1)
for st in (0,4,8,12):put(dr,T(10,st+2),heart(),.7);put(dr,T(10,st+3),heart(),.45)
put(ba,T(10),bass(44-12,BAR*2),.22)
for k in range(28):put(dr,T(11)+k*BAR*.88/28,snare(.15+.85*k/28),.45)
put(fx,T(11),riser(BAR*.9),.5);put(mu,T(11),brass([68,71,75],1.9,900),.25)
# 12 : PARTEZ
put(fx,T(12),pistol(),.9);put(fx,T(12),crash(3),.4)
for bar in range(12,19):groove(bar,plein=True)
put(fx,T(16),crash(2),.25)
for k in range(4):put(dr,T(15,12+k),tom(52-3*k),.6)
for k in range(4):put(dr,T(18,12+k),snare(.5+.15*k),.6)
for bar in range(19,22):groove(bar,demi=True)
for st,m in ((0,80),(6,83),(10,87)):put(mu,T(19,st),bell(m),.16)
for st,m in ((0,85),(8,83)):put(mu,T(21,st),bell(m),.16)
# 22-24 : fin en si majeur
put(fx,T(22),crash(3),.3);put(dr,T(22),kick(),1)
put(mu,T(22),brass([59,63,66,71,75],3.5,2400),.5);put(mu,T(22),pad([63,66,71,75],2*BAR),.3);put(ba,T(22),bass(35,2*BAR*.9),.35)
put(fx,T(22,4),bell(83),.3);put(fx,T(23),bell(87),.22)
out=dr*.9+ba+mu+fx*.9
out=out[:int(D*r)];g=np.ones(len(out));i=int((D-1.5)*r);g[i:]=np.linspace(1,0,len(out)-i);out*=g
L=np.tanh(1.2*out*.6);L/=abs(L).max()/.89
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
print('D',D)
