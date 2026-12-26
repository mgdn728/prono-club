# Musique originale de la vidéo du 26/12/2026 soir « Plus ou moins ? » (synthèse numpy/scipy).
# Tech-house de jeu télé à 128 bpm, la mineur (Lam9 – Famaj7 – Rém9 – Mi7), basse roulante sur les contretemps,
# accords « stab » filtrés, pluck en gamme pentatonique ; à chaque question : groove qui s'amincit, tic de compte à rebours
# sur les temps 2-3-4, puis révélation sur le premier temps (impact + glissement qui MONTE pour « plus », qui DESCEND pour « moins »,
# ding de série) ; coupure sur « Alors, ta série ? », groove allégé sur l'appli, accord final en do majeur. Sortie mix.wav puis :
# ffmpeg -i mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 44100 -ac 2 -c:a aac -b:a 192k musique.m4a
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;B=60/128;BAR=4*B;S=B/4;D=25.5*BAR;N=int(D*r)+r;rng=np.random.default_rng(1226)
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def flt(s,c,k,o=2):return sosfilt(butter(o,c,k,fs=r,output='sos'),s)
def kick():x=X(.32);return np.tanh(1.6*np.sin(2*np.pi*(46*x+160*(1-np.exp(-x*30))/30)))*np.exp(-x*9)
def clap():
    x=X(.25);n=flt(rng.standard_normal(len(x)),[900,6000],'band');e=np.zeros(len(x))
    for d in(0,.011,.022):e+=np.exp(-np.clip(x-d,0,None)*60)*(x>=d)
    return n*(e*.5+np.exp(-x*14)*.6)
def hat(o=False):x=X(.18 if o else .05);return flt(rng.standard_normal(len(x)),9000,'high')*np.exp(-x*(16 if o else 80))
def shaker():x=X(.07);return flt(rng.standard_normal(len(x)),[5000,11000],'band')*np.sin(np.pi*x/.07)**2
def bass(m,d=S*1.6):
    x=X(d);w=2*np.pi*f(m)*x;s=np.sin(w+1.8*np.exp(-x*18)*np.sin(2*w))
    return np.tanh(1.5*s)*np.minimum(1,x*300)*np.exp(-x*6)
def stab(ms,d=.22,cut=2500):
    x=X(d);s=0
    for m in ms:
        for k in(-.005,.005):s=s+((2*((f(m)*(1+k)*x)%1)-1))
    return flt(s/len(ms),cut,'low',2)*np.exp(-x*12)*np.minimum(1,x*400)
def pad(ms,d):
    x=X(d);s=0
    for m in ms:
        for k in(-.003,.003):s=s+np.sin(2*np.pi*f(m)*(1+k)*x)+.25*np.sin(6*np.pi*f(m)*(1+k)*x)
    return flt(s/len(ms),1800,'low')*np.minimum(1,x/.5)*np.minimum(1,(d-x)/.4)
def pluck(m,d=.35):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.5*np.sin(2*w)*np.exp(-x*20)+.2*np.sin(3*w)*np.exp(-x*30))*np.exp(-x*9)*np.minimum(1,x*800)
def tick():x=X(.09);return (np.sin(2*np.pi*1900*x)+.4*np.sin(2*np.pi*3800*x))*np.exp(-x*60)
def ding(m):x=X(1.1);w=2*np.pi*f(m)*x;return (np.sin(w)+.35*np.sin(2.4*w)*np.exp(-x*6)+.2*np.sin(4.1*w)*np.exp(-x*9))*np.exp(-x*3.2)
def impact():x=X(1.4);return np.sin(2*np.pi*(36*x+110*(1-np.exp(-x*12))/12))*np.exp(-x*2.8)+.4*flt(rng.standard_normal(len(x)),2500,'low')*np.exp(-x*7)
def sweep(up,d=.6):  # glissement qui monte (plus) ou descend (moins)
    x=X(d);fr=300*np.exp((np.log(2400/300))*(x/d if up else 1-x/d));ph=2*np.pi*np.cumsum(fr)/r
    s=np.sin(ph)+.4*np.sin(2*ph);n=flt(rng.standard_normal(len(x)),[1500,8000],'band')*.25
    return (s*.6+n)*np.sin(np.pi*x/d)**1.5
def riser(d):x=X(d);n=rng.standard_normal(len(x));return flt(n,[600,8000],'band')*(x/d)**2.2
def whoosh(d=.45):x=X(d);return flt(rng.standard_normal(len(x)),[900,5000],'band')*np.sin(np.pi*x/d)**2
CH=[([57,60,64,67,71],45),([53,57,60,64],41),([50,53,57,60,64],38),([52,56,59,62],40)]   # Lam9 Famaj7 Rém9 Mi7
LEAD=[[69,72,76,74,72],[69,72,74,72,67],[74,72,69,67,69],[71,68,64,68,71]]
dr=np.zeros(N);ba=np.zeros(N);mu=np.zeros(N);fx=np.zeros(N)
def groove(bar,lvl=1.0,thin=False,cut=2500):
    t=bar*BAR;c,root=CH[bar%4]
    for b in range(4):put(dr,t+b*B,kick(),.85*lvl)
    if not thin:
        for b in(1,3):put(dr,t+b*B,clap(),.42*lvl)
        for b in range(4):put(dr,t+b*B+2*S,hat(b==3),.16*lvl)
        for s in range(16):put(dr,t+s*S,shaker(),(.05 if s%2 else .025)*lvl)
        for s in(2,6,10,14):put(ba,t+s*S,bass(root),.36*lvl)
        for s in(3,11):put(ba,t+s*S,bass(root+12,S),.18*lvl)
        for s in(3,8.5 if bar%2 else 6,14):put(mu,t+s*S,stab(c,cut=cut),.13*lvl)
    else:
        for b in range(4):put(dr,t+b*B+2*S,hat(),.08)
for bar in range(26):
    t=bar*BAR;c,root=CH[bar%4]
    if bar<2:   # intro : pad + impacts sur PLUS / MOINS, groove filtré qui arrive
        put(mu,t,pad(c,BAR+.05),.18)
        if bar==1:
            for s in range(0,16,2):put(dr,t+s*S,hat(),.03+.006*s)
    elif bar<18:
        k=(bar-3)%3 if bar>=3 else 2
        if k==1:   # mesure du compte à rebours : groove aminci
            groove(bar,.9,thin=True);put(mu,t,pad(c,BAR+.05),.14)
            put(ba,t,bass(root,BAR*.9),.0)
            for s in range(0,16,4):put(ba,t+s*S,bass(root,S*2),.3)
        else:
            groove(bar,1.0,cut=1800 if k==0 else 3200)
            if k==2:   # mesure de la révélation : pluck
                for j,m in enumerate(LEAD[bar%4]):put(mu,t+[0,3,6,10,12][j]*S,pluck(m),.12)
    elif bar<20:   # « Alors, ta série ? » : coupure
        put(mu,t,pad(c,BAR+.05),.25)
        for s in(0,6,8,14):put(mu,t+s*S,pluck(LEAD[bar%4][s%5]+12,.5),.06)
    elif bar<23:   # appli : groove allégé
        groove(bar,.75,cut=1500);put(mu,t,pad(c,BAR+.05),.1)
    else:   # fin : do majeur
        if bar==23:
            put(mu,t,pad([48,55,60,64,67,72],2.4*BAR),.3);put(ba,t,bass(36,.8),.5)
            for j,m in enumerate([72,76,79,84]):put(mu,t+j*2*S,ding(m),.12)
# effets
put(fx,0,impact(),.7);put(fx,0,stab([57,60,64,69],.4,3500),.3)
put(fx,.45,impact(),.6);put(fx,.45,stab([52,56,59,64],.4,3500),.3)
put(fx,1.1,whoosh(.4),.12);put(fx,1*BAR,riser(BAR),.3)
put(fx,2*BAR,impact(),.55);put(fx,2*BAR,ding(81),.13)
UP=[False,True,True,True,False]
for q in range(5):
    a=(3+3*q)*BAR
    put(fx,a-.05,whoosh(.5),.16)
    for b in(1,2,3):put(fx,a+BAR+b*B,tick(),.22)
    put(fx,a+BAR+.5*BAR,riser(.5*BAR),.18)
    r_=a+2*BAR
    put(fx,r_,impact(),.6);put(fx,r_,sweep(UP[q]),.22);put(fx,r_+.25,ding(84 if UP[q] else 79),.14)
put(fx,18*BAR,impact(),.6);put(fx,18*BAR,stab([57,60,64,69,72],.6,3000),.25)
put(fx,19.6*BAR,riser(.4*BAR),.2);put(fx,20*BAR,whoosh(.5),.15);put(fx,20*BAR+1.1,ding(88),.1)
put(fx,20*BAR+3.2,ding(84),.12);put(fx,20*BAR+3.2,whoosh(.4),.12)
put(fx,23*BAR,impact(),.7)
out=dr+ba+mu+fx
g=np.ones(N);i0=int((D-1.6)*r);g[i0:]=np.clip(1-np.arange(N-i0)/(1.6*r),0,1);out*=g
L=np.tanh(1.2*out*.8);L/=max(1,abs(L).max()/.89);L=L[:int(D*r)+r//2]
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
for k in range(0,50,4):print(k,round(20*np.log10(np.sqrt((L[k*r:(k+4)*r]**2).mean())+1e-9),1))
