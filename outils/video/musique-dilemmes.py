# Musique originale de la vidéo du 21/12/2026 (midi) « 5 choix impossibles » : UK garage 2-step, 134 bpm, do mineur
# (Cm9 – Fm9 – Ab(add9) – G7sus4), orgue house, sub-basse, pluck. Coups forts calés sur l'image :
# impact « IMPOSSIBLES », whoosh à chaque dilemme, pièce « OU » qui claque, tic-tac 1/2 pendant l'hésitation,
# break pendant l'appli (clic sur la cote, carillon du coupon), retour de la batterie sur la fin.
# Sortie : mix.wav puis ffmpeg loudnorm -> musique.m4a
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;rng=np.random.default_rng(21)
BAR=4*60/134;BT=BAR/4;S=BT/4
T0=2*BAR;DL=3*BAR;TA=T0+5*DL;TE=TA+3*BAR;D=round(TE+3*BAR,2)
N=int(r*(D+.5))
def f(m):return 440*2**((m-69)/12)
def put(b,t,s,v=1):
    i=int(t*r)
    if i<0:s=s[-i:];i=0
    n=min(len(s),len(b)-i)
    if n>0:b[i:i+n]+=v*s[:n]
def X(d):return np.arange(int(d*r))/r
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def kick():x=X(.35);return np.sin(2*np.pi*(45*x+130*(1-np.exp(-x*35))/35))*np.exp(-x*9)
def snare():x=X(.22);return .6*flt(rng.standard_normal(len(x)),[1500,8000],'band')*np.exp(-x*20)+.5*np.sin(2*np.pi*190*x)*np.exp(-x*30)
def hat(o=0):x=X(.12 if o else .04);return flt(rng.standard_normal(len(x)),8000,'high')*np.exp(-x*(25 if o else 90))
def rim():x=X(.06);return np.sin(2*np.pi*1700*x)*np.exp(-x*80)
def sub(m,d):x=X(d);return np.sin(2*np.pi*f(m)*x)*np.minimum(1,x*300)*np.minimum(1,(d-x)*60)
def organ(ms,d):
    x=X(d);s=0
    for m in ms:
        w=2*np.pi*f(m)*x;s=s+np.sin(w)+.5*np.sin(2*w)+.3*np.sin(3*w)+.15*np.sin(4*w)
    return s/len(ms)*np.minimum(1,x*300)*np.exp(-x*7)*np.minimum(1,(d-x)*80)
def pluck(m,d=.35):
    x=X(d);w=2*np.pi*f(m)*x
    return flt(np.sign(np.sin(w))*.5+np.sin(w),2500,'low')*np.exp(-x*12)*np.minimum(1,x*800)
def bell(m,d=1.2):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.4*np.sin(2.76*w)+.2*np.sin(5.4*w)*np.exp(-x*8))*np.exp(-x*3.5)
def whoosh(d=.5,up=True):
    x=X(d);n=rng.standard_normal(len(x));env=np.sin(np.pi*x/d)**2
    lo=flt(n,[600,3000] if up else [300,1500],'band');hi=flt(n,[3000,9000],'band')
    k=x/d if up else 1-x/d
    return (lo*(1-k)+hi*k)*env
def impact():
    x=X(1.6);return .9*np.sin(2*np.pi*(38*x+80*(1-np.exp(-x*12))/12))*np.exp(-x*2.6)+.35*flt(rng.standard_normal(len(x)),2000,'low')*np.exp(-x*6)
def coin():
    x=X(.9);return .7*np.sin(2*np.pi*(55*x+90*(1-np.exp(-x*30))/30))*np.exp(-x*8)+.35*(np.sin(2*np.pi*2093*x)+.6*np.sin(2*np.pi*3136*x))*np.exp(-x*5)
def tick(hi):x=X(.08);return np.sin(2*np.pi*(1568 if hi else 1046)*x)*np.exp(-x*60)
CH=[([63,67,70,74],36),([56,60,63,67],41),([58,60,63,67],44),([60,62,65,67],43)]
MEL=[[(0,75),(3,74),(6,70),(10,72)],[(0,72),(3,75),(6,77),(11,75)],[(0,79),(3,77),(6,75),(10,74)],[(0,74),(4,72),(8,71),(12,74)]]
dr=np.zeros(N);ba=np.zeros(N);mu=np.zeros(N);fx=np.zeros(N)
nb=int(D/BAR)+1
for bar in range(nb):
    t=bar*BAR;c,b=CH[bar%4]
    intro=t<T0-.01;brk=TA-.01<=t<TE-.01
    if not intro and not brk:
        for s in (0,10):put(dr,t+s*S,kick(),.9)        # 2-step : grosse caisse 1 et « et » du 3
        if bar%2:put(dr,t+7*S,kick(),.55)
        for s in (4,12):put(dr,t+s*S,snare(),.5)
        for s in range(0,16,2):put(dr,t+s*S+(S*.33 if s%4==2 else 0),hat(s==6 or s==14),.18)   # charleston swingué
        for s in (3,9,15):put(dr,t+s*S,rim(),.12)
        for s,n,l in((0,0,3),(6,0,1.5),(10,12,1.5),(13,7,2.5)):put(ba,t+s*S,sub(b+n,l*S),.5)
        for s,m in MEL[bar%4]:put(mu,t+s*S+(S*.3 if s%2 else 0),pluck(m),.22)
    else:
        for s in range(2,16,4):put(dr,t+s*S,hat(),.10)
    for s in (0,3,6,10,13) if not intro else (0,6,10):
        put(mu,t+s*S,organ(c,1.4*S if not brk else 3*S),.26 if not intro else .17)
# intro filtrée + montée vers le drop
mu[:int(T0*r)]=flt(mu[:int(T0*r)],900,'low')*1.4
put(fx,T0-.9,whoosh(.9),.35)
put(fx,2*BT,impact(),.8)                          # IMPOSSIBLES
put(fx,5*BT,organ([60,63,67,70],.4),.3)           # tampon « interdit »
put(fx,T0,impact(),.6)
for i in range(5):
    t0=T0+i*DL
    if i:put(fx,t0-.35,whoosh(.55),.3)            # volet diagonal
    put(fx,t0+2*BT,coin(),.55)                    # pièce OU
    hz=0.
    while BAR+hz<DL-2*BT-1e-3:                     # tic-tac 1/2
        st=BT if hz<BAR-1e-3 else BT/2
        n=int(round(hz/st)) if hz<BAR-1e-3 else 4+int(round((hz-BAR)/st))
        put(fx,t0+BAR+hz,tick(n%2==0),.18);hz+=st
    put(fx,t0+2*BAR-BT,pluck(84,.3),.25)          # « Tu choisis quoi ? »
put(fx,TA-.35,whoosh(.55,False),.3)
put(fx,TA+BT,impact(),.45)                        # CE SOIR 21H
x=X(.05);put(fx,TA+1.75*BAR,np.sin(2*np.pi*1200*x)*np.exp(-x*90),.5)   # toucher la cote
for k,m in enumerate((79,84,88)):put(fx,TA+2*BAR+k*.08,bell(m),.22)   # coupon
put(fx,TE-.35,whoosh(.55),.3);put(fx,TE,impact(),.6)
put(fx,TE+3*BT,coin(),.35);put(fx,TE+7*BT,bell(91,1.5),.2)
put(mu,D-1.2,organ([48,55,63,67,70,74],2),.35)
out=dr*.9+ba*.8+mu+fx
g=np.ones(N);i=int((D-1.2)*r);g[i:]=np.linspace(1,0,N-i);out*=g
L=np.tanh(1.1*out*.8);L/=max(1,abs(L).max()/.89)
st=np.stack([L,L],1)
w=wave.open('mix.wav','wb');w.setparams((2,2,r,0,'NONE',''));w.writeframes((st*32767).astype('<i2').tobytes())
print('D',D)
