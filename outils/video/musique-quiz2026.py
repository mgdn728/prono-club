# Musique originale de la vidéo du 30/12/2026 midi « Le quiz 2026 » : big beat / breakbeat 115,4 bpm en sol mineur
# (Sol m – Mi b – Si b – Fa ; breakbeat, basse acide, stabs de synthé, bips LED du compte à rebours,
#  « whoosh » à chaque question, ding + stab + crash à chaque bonne réponse, extinction et coupure sur la question 5,
#  montée puis retour du rythme sur l'appli, stab sur l'appel, accord final).
# Sortie mix.wav puis : ffmpeg -i mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 44100 -ac 2 -c:a aac -b:a 192k musique.m4a
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;B=60/115.4;D=80*B+0.6;N=int(r*D);rng=np.random.default_rng(1230)
def f(m):return 440*2**((m-69)/12)
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def X(d):return np.arange(int(d*r))/r
def flt(s,c,k,o=2):return sosfilt(butter(o,c,k,fs=r,output='sos'),s)
def T(x):return x*B   # temps (en noires) -> secondes
def kick():x=X(.3);return np.tanh(1.6*np.sin(2*np.pi*(46*x+110*(1-np.exp(-x*30))/30))*np.exp(-x*10))
def snare():x=X(.25);return .8*flt(rng.standard_normal(len(x)),[1200,8000],'band')*np.exp(-x*18)+.5*np.sin(2*np.pi*200*x)*np.exp(-x*30)
def ghost():return .35*snare()[:int(.1*r)]
def hat(o=0):x=X(.2 if o else .05);return flt(rng.standard_normal(len(x)),7000,'high')*np.exp(-x*(18 if o else 80))
def crash():x=X(2.2);return flt(rng.standard_normal(len(x)),4500,'high')*np.exp(-x*2.2)
def saw(fr,x):ph=(fr*x)%1;return 2*ph-1
def acid(m,d,cut=900,res=.85,acc=0):
    x=X(d);s=saw(f(m),x)+.5*saw(f(m)*1.003,x)
    # filtre résonant (variable d'état) avec enveloppe
    env=cut*(1+(2.5+2*acc)*np.exp(-x*14));y=np.zeros_like(s);lo=bp=0.0;q=1-res
    for i in range(len(s)):
        fc=2*np.sin(np.pi*min(env[i],8000)/r);hi=s[i]-lo-q*bp;bp+=fc*hi;lo+=fc*bp;y[i]=lo
    return np.tanh(1.4*y)*np.minimum(1,x*400)*np.minimum(1,(d-x)*80)
def stab(ms,d=.22,c=3000):
    x=X(d);s=sum(saw(f(m)*(1+dt),x) for m in ms for dt in (-.004,.004))/(2*len(ms))
    return flt(s,c,'low')*np.exp(-x*9)*np.minimum(1,x*500)
def pad(ms,d):
    x=X(d);s=sum(saw(f(m)*(1+dt),x) for m in ms for dt in (-.006,0,.006))/(3*len(ms))
    return flt(s,1400,'low')*np.minimum(1,x*1.5)*np.minimum(1,(d-x)*3)
def bip(fr=1760,d=.07):x=X(d);return np.sign(np.sin(2*np.pi*fr*x))*np.exp(-x*30)*.5
def ding(m=91):x=X(1.2);return (np.sin(2*np.pi*f(m)*x)+.4*np.sin(2*np.pi*f(m)*2.76*x)*np.exp(-x*6))*np.exp(-x*3.5)
def whoosh(d=.55,up=True):
    x=X(d);n=rng.standard_normal(len(x));out=np.zeros_like(n);seg=int(.02*r)
    for i in range(0,len(n),seg):
        p=i/len(n);c=(300+5000*p) if up else (5300-5000*p)
        out[i:i+seg]=flt(n[max(0,i-2000):i+seg],[c*.7,c*1.3],'band')[-len(n[i:i+seg]):]
    return out*np.sin(np.pi*x/d)
def powerdown(d=1.0):
    x=X(d);fr=220*np.exp(-x*3);ph=2*np.pi*np.cumsum(fr)/r;return np.sign(np.sin(ph))*.4*np.exp(-x*1.5)*flt(np.ones(len(x)),40,'high',1)
def boom():x=X(1.5);return np.sin(2*np.pi*(38*x+60*(1-np.exp(-x*8))/8))*np.exp(-x*2.5)
def lead(m,d):
    x=X(d);s=np.sign(np.sin(2*np.pi*f(m)*x))*.5+np.sin(2*np.pi*f(m)*x)
    return flt(s,2500,'low')*np.exp(-x*5)*np.minimum(1,x*300)
CH=[([55,58,62],31),([51,55,58],27),([50,53,58],34),([53,57,60],29)]  # Sol m, Mi b, Si b (1er renv.), Fa
dr=np.zeros(N);ba=np.zeros(N);sy=np.zeros(N);fx=np.zeros(N);pd=np.zeros(N)
def drums(b0,b1,full=True,hats=True):
    for bt in range(b0,b1):
        t=T(bt);k=bt%4
        if full:
            if k==0:put(dr,t,kick(),.9)
            if k==2:put(dr,T(bt-.5),kick(),.7);put(dr,t+T(.5),kick(),.6)
            if k in(1,3):put(dr,t,snare(),.55)
            if k==3:put(dr,t+T(.75),ghost(),.5)
            if k==1:put(dr,t+T(.75),ghost(),.4)
        if hats:
            for h in range(2):put(dr,t+T(h*.5),hat(h==1 and k==3),.12 if h else .08)
def bassline(b0,b1,cut=900,v=.32):
    pat=[(0,0,.5,1),(.75,0,.25,0),(1,12,.5,0),(1.5,0,.5,1),(2.5,10,.25,0),(2.75,0,.5,1),(3.5,7,.5,0)]
    for bar in range(b0//4,(b1+3)//4):
        c,bn=CH[bar%4]
        for o,n,d,a in pat:
            bt=bar*4+o
            if b0<=bt<b1:put(ba,T(bt),acid(bn+n,T(d)*.95,cut,acc=a),v)
def stabs(b0,b1,v=.22):
    for bt in range(b0,b1):
        if bt%4 in(0,):c=CH[(bt//4)%4][0];put(sy,T(bt),stab([m+12 for m in c]),v);put(sy,T(bt+1.5),stab([m+12 for m in c]),v*.7)
# --- accroche 0-8 : boum, groove filtré qui monte
put(fx,0,boom(),.9);put(fx,0,crash(),.35);put(sy,0,stab([67,70,74,79],.6,2500),.35)
drums(0,8,full=False);bassline(0,8,cut=350,v=.26)
for bt in range(4,8):put(dr,T(bt),kick(),.65)
put(fx,T(6),whoosh(T(2)),.25)
# --- questions 1 à 4 (8-48)
Q0=[8,18,28,38,48]
for i,q in enumerate(Q0):
    put(fx,T(q)-.25,whoosh(.5),.3)
    put(fx,T(q),crash(),.25 if i else .4)
    if i<4:
        drums(q,q+1);bassline(q,q+1)
        drums(q+1,q+5,full=False);bassline(q+1,q+5,cut=420,v=.24)     # compte à rebours : on resserre
        for j in range(7):put(fx,T(q+1.5+.5*j),bip(1760 if j<6 else 2350),.22)
        # bonne réponse : ding + stab + crash, puis groove complet
        put(fx,T(q+5),ding(91+(i%2)*2),.4);put(fx,T(q+5),crash(),.3)
        c=CH[i%4][0];put(sy,T(q+5),stab([m+12 for m in c]+[c[0]+24],.5,4500),.4)
        drums(q+5,q+10);bassline(q+5,q+10);stabs(q+6,q+10)
        mel=[(0,79,.5),(.5,82,.5),(1,86,1),(2,84,.5),(2.5,82,.5),(3,79,1)] if i%2==0 else [(0,77,.5),(.5,79,.5),(1,82,1),(2,81,.5),(2.5,77,.5),(3,74,1)]
        for o,m,d in mel:put(sy,T(q+6+o),lead(m,T(d)),.13)
    else:
        # question 5 : compte à rebours puis extinction, plus de rythme
        drums(q,q+1);bassline(q,q+1)
        drums(q+1,q+5,full=False);bassline(q+1,q+5,cut=420,v=.24)
        for j in range(7):put(fx,T(q+1.5+.5*j),bip(1760),.22)
        put(fx,T(q+5),powerdown(1.2),.35);put(fx,T(q+5),boom(),.5)
        put(pd,T(q+5.5),pad([55,58,62,65],T(4.5)),.3)
        for j in range(6):put(fx,T(q+6.2+.5*j),bip(880,.05),.08)   # « bruit » de l'écran qui hésite
        put(fx,T(56),whoosh(T(2)),.35)
        for j in range(8):put(dr,T(56+.25*j),snare()[:int(.12*r)],.15+.05*j)
# --- appli 58-68 : retour du rythme
put(fx,T(58),crash(),.4);put(fx,T(58),boom(),.5)
drums(58,68);bassline(58,68,cut=1100);stabs(58,68,.18)
for j in range(5):put(fx,T(61+2*j),bip(1320,.06),.12)   # le cadre qui change de cote
# --- appel 68-74
put(sy,T(68),stab([67,70,74,79],.7,4000),.4);put(fx,T(68),crash(),.35)
drums(68,74,full=False);bassline(68,74,cut=600,v=.26)
for j in range(4):put(dr,T(68+j),kick(),.6)
# --- fin 74-80 : accord final
put(fx,T(74),boom(),.7);put(fx,T(74),crash(),.4);put(pd,T(74),pad([55,62,67,70,74],T(6)),.45)
put(sy,T(74),stab([67,70,74,79,86],1.2,3500),.45);put(fx,T(74),ding(86),.35)
mix=dr*.9+ba*.8+sy+fx+pd
mix=flt(mix,30,'high')
L=mix+.15*np.roll(sy+pd,int(.012*r));R=mix+.15*np.roll(sy+pd,int(.017*r))
st=np.stack([L,R],1);st/=np.abs(st).max()*1.05
fade=np.ones(N);n=int(1.2*r);fade[-n:]=np.linspace(1,0,n);st*=fade[:,None]
with wave.open('mix.wav','wb') as w:
    w.setnchannels(2);w.setsampwidth(2);w.setframerate(r);w.writeframes((st*32767).astype('<i2').tobytes())
print('ok',D)
