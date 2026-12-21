# Musique originale de la vidéo du 21/12/2026 (soir) : « Le tableau du week-end » (volets d'affichage de gare).
# 122 bpm, mi bémol majeur / do mineur, afro-house chaleureuse : log drum, shaker, clave, nappes, kalimba,
# claquements de volets synchronisés sur l'image (tableau-temps.json exporté de la page : D, T1, R, TB, TA, TE, FLAPS), coupure + montée sur « ET NOUS ? »,
# gros accent sur « 3 SUR 3 ». Sortie : mix.wav puis
# ffmpeg -i mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 44100 -ac 2 -c:a aac -b:a 192k musique.m4a
import numpy as np,wave,json
from scipy.signal import butter,sosfilt
J=json.load(open('tableau-temps.json'))
r=44100;D=J['D'];rng=np.random.default_rng(21);N=int(r*(D+.5))
B=60/122;S=B/4;BAR=4*B
T1,R,TB,TA,TE=J['T1'],J['R'],J['TB'],J['TA'],J['TE']
def f(m):return 440*2**((m-69)/12)
def put(b,t,s,v=1):
    i=int(t*r)
    if i<0:s=s[-i:];i=0
    n=min(len(s),len(b)-i)
    if n>0:b[i:i+n]+=v*s[:n]
def X(d):return np.arange(int(d*r))/r
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def kick():x=X(.35);return np.sin(2*np.pi*(46*x+130*(1-np.exp(-x*30))/30))*np.exp(-x*9)
def shk():x=X(.06);return flt(rng.standard_normal(len(x)),[5000,12000],'band')*np.exp(-x*60)
def clave():x=X(.12);return (np.sin(2*np.pi*2500*x)+.5*np.sin(2*np.pi*3700*x))*np.exp(-x*45)
def rim():x=X(.08);return flt(rng.standard_normal(len(x)),[1500,4500],'band')*np.exp(-x*70)+.4*np.sin(2*np.pi*1700*x)*np.exp(-x*60)
def logd(m,d=.32):  # log drum : sinus avec glissando descendant
    x=X(d);fr=f(m)*(1+.5*np.exp(-x*40));return np.tanh(2*np.sin(2*np.pi*np.cumsum(fr)/r))*np.exp(-x*7)*np.minimum(1,x*500)
def kal(m,d=.6):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.3*np.sin(5.4*w)*np.exp(-x*25)+.2*np.sin(2*w))*np.exp(-x*6)*np.minimum(1,x*900)
def pad(ms,d):
    x=X(d);s=0
    for m in ms:
        for dt in (-.08,.08):s=s+np.sign(np.sin(2*np.pi*f(m+dt)*x))
    s=flt(s/len(ms),1600,'low');return s*np.minimum(1,x*3)*np.minimum(1,(d-x)*4)
def brass(ms,d):
    x=X(d);s=0
    for m in ms:
        w=2*np.pi*f(m)*x;s=s+sum(np.sin(k*w)/k**.8 for k in range(1,7))
    return flt(s/len(ms),3000,'low')*np.minimum(1,x*30)*np.exp(-x*1.6)
def clic():x=X(.018);return flt(rng.standard_normal(len(x)),[1800,7000],'band')*np.exp(-x*260)
# accords : Eb  Cm  Ab  Bb (mi bémol majeur)
CH=[([63,67,70,74],39),([60,63,67,70],36),([56,60,63,67],32),([58,62,65,69],34)]
MEL=[[(0,75),(3,79),(6,82),(10,79),(12,77)],[(0,75),(3,74),(6,72),(10,67),(14,70)],
     [(0,72),(3,75),(6,79),(8,77),(11,75)],[(0,74),(4,77),(6,74),(10,70),(12,72)]]
dr=np.zeros(N);ba=np.zeros(N);ha=np.zeros(N);mu=np.zeros(N);fx=np.zeros(N)
nb=int(D/BAR)+1
for bar in range(nb):
    t=bar*BAR;c,b=CH[bar%4]
    brk=TB-.05<=t<TB+3*BAR-.05 and t<TB+1.6*BAR   # coupure « ET NOUS ? » (environ 1,5 mesure)
    intro=t<T1-.01
    fin=t>=TE-.01
    for s in range(16):  # shaker
        if not brk:put(ha,t+s*S+(.012 if s%2 else 0),shk(),(.10 if s%4 else .16)*(.7 if intro else 1))
    if not brk and not fin:
        for s in (0,4,8,12):put(dr,t+s*S,kick(),.0 if intro and s in (4,12) else .9)
        for s in (3,6,10,12):put(dr,t+s*S,clave(),.10)
        for s in (4,12):put(dr,t+s*S,rim(),.30 if not intro else .15)
        for s,n,l in ((0,0,.3),(3,7,.2),(6,12,.25),(10,0,.3),(11,10,.2),(14,7,.2)):put(ba,t+s*S,logd(b+n-12+12,l),.30)
    put(mu,t,pad(c,BAR),.13 if not brk else .09)
    if not intro and not brk and not fin:
        for s,m in MEL[bar%4]:put(mu,t+s*S,kal(m),.20)
    if intro:
        for s,m in ((0,82),(6,79),(10,75)):put(mu,t+s*S,kal(m,.5),.14)
# fin : grand accord + kalimba
put(mu,TE,brass([63,67,70,75],3.5),.22);put(dr,TE,kick(),1)
for k,m in enumerate([75,79,82,87]):put(mu,TE+.6+k*S*2,kal(m,1.2),.22)
# impacts sur chaque score qui se fige
for t in R:
    x=X(.9);put(fx,t+.9,np.sin(2*np.pi*(40*x+60*(1-np.exp(-x*10))/10))*np.exp(-x*4),.7)
    put(fx,t+.9,flt(rng.standard_normal(int(.5*r)),[300,3000],'band')*np.exp(-X(.5)*9),.12)
# « ET NOUS ? » : montée (bruit filtré + roulement de rim) jusqu'au tampon 3 SUR 3
ts=TB+3.25
x=X(ts-TB-.6);nz=flt(rng.standard_normal(len(x)),[400,6000],'band')*(x/x[-1])**2;put(fx,TB+.6,nz,.18)
for k in range(12):put(dr,ts-1.2+k*.1,rim(),.08+.03*k)
put(fx,ts,brass([63,70,75,79],2.2),.32);put(dr,ts,kick(),1.1)
x=X(1.2);put(fx,ts,flt(rng.standard_normal(len(x)),5000,'high')*np.exp(-x*3),.22)
# trois « ding » pour les coches vertes du bilan
for k in range(3):put(fx,TB+1.1+k*.55+.85,kal(87+k*2,.4),.28)
# claquements des volets
for t0,n in J['FLAPS']:
    if t0<0:t0=0
    dur=.045*n+.35
    k=0
    while k/26<dur:put(fx,t0+k/26+rng.uniform(0,.008),clic(),.20*(1-.5*k/26/dur)+.05);k+=1
out=dr*.8+ba+ha+mu+fx
g=np.ones(N);i=int((D-1.6)*r);g[i:]=np.linspace(1,0,N-i);out*=g
L=np.tanh(1.05*out);L/=max(1,abs(L).max()/.89)
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
for k in range(0,int(D),4):print(k,round(20*np.log10(np.sqrt((L[k*r:(k+4)*r]**2).mean())+1e-9),1))
