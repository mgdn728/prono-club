# Musique originale de la vidéo « Le bulletin de PronoClub » (28/12/2026, midi). 96 bpm, mi bémol mineur, boom-bap d'école :
# cloche d'école, piano feutré, glockenspiel, contrebasse synthé, batterie boom-bap swinguée, craie à chaque note,
# coupure + note qui dégringole sur la Ligue 1, tampon sur le conseil de classe, montée vers « prochain contrôle », demi-tempo sur l'appli,
# accord final en mi bémol majeur. Sortie mix.wav puis loudnorm -15 LUFS -> musique.m4a
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;D=33.75;rng=np.random.default_rng(28)
N=int(r*D)
def f(m):return 440*2**((m-69)/12)
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def X(d):return np.arange(int(d*r))/r
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
B=60/96;S=B/4;BAR=4*B
def kick():x=X(.4);return np.tanh(2*np.sin(2*np.pi*(45*x+130*(1-np.exp(-x*30))/30))*np.exp(-x*8))
def snare():
    x=X(.25);n=flt(rng.standard_normal(len(x)),[1500,7000],'band')*np.exp(-x*18)
    return .8*n+.5*np.sin(2*np.pi*190*x)*np.exp(-x*30)
def hat(o=0):x=X(.18 if o else .04);return flt(rng.standard_normal(len(x)),8000,'high')*np.exp(-x*(18 if o else 90))
def bass(m,d):
    x=X(d);w=2*np.pi*f(m)*x
    return (np.sin(w)+.25*np.sin(2*w))*np.exp(-x*1.6)*np.minimum(1,x*300)*np.minimum(1,(d-x)*30)
def piano(ms,d):
    x=X(d);s=0
    for m in ms:
        for det in (0,.0025):
            w=2*np.pi*f(m)*(1+det)*x;s=s+(np.sin(w)+.3*np.sin(2*w)*np.exp(-x*4)+.1*np.sin(3*w)*np.exp(-x*7))
    s=flt(s,2600,'low');return s/len(ms)/2*np.exp(-x*1.3)*np.minimum(1,x*250)*np.minimum(1,(d-x)*20)
def glock(m,d=.9):
    x=X(d);w=2*np.pi*f(m)*x
    return (np.sin(w)+.4*np.sin(2.76*w)*np.exp(-x*6)+.2*np.sin(5.4*w)*np.exp(-x*12))*np.exp(-x*4)*np.minimum(1,x*2000)
def craie(d=.22):
    x=X(d);n=flt(rng.standard_normal(len(x)),[2500,6000],'band')
    return n*(.5+.5*np.sin(2*np.pi*38*x)**2)*np.minimum(1,x*60)*np.minimum(1,(d-x)*60)
def cloche(d=1.8):
    x=X(d);s=0
    for k,a in ((1,1),(2.4,.5),(3.9,.3),(5.3,.15)):s=s+a*np.sin(2*np.pi*1180*k*x)
    return s*(.55+.45*np.sign(np.sin(2*np.pi*18*x)))*np.exp(-x*1.2)*np.minimum(1,(d-x)*8)
def tampon():
    x=X(.6);return np.tanh(3*np.sin(2*np.pi*(38*x+90*(1-np.exp(-x*20))/20))*np.exp(-x*7))+.6*flt(rng.standard_normal(len(x)),1200,'low')*np.exp(-x*25)
# accords (mi bémol mineur) : Mib m9, Do bémol maj7, La bémol m9, Si bémol 7
CH=[([58,61,65,66],39),([59,63,66,70],47),([58,59,63,66],44),([58,62,65,68],46)]
MEL=[[(0,70),(3,73),(6,75),(10,73),(12,70)],[(0,71),(4,70),(6,66),(10,68),(14,70)],
     [(0,68),(3,70),(6,71),(8,75),(12,73)],[(0,74),(4,72),(6,70),(10,68),(12,65)]]
dr=np.zeros(N);ba=np.zeros(N);mu=np.zeros(N);fx=np.zeros(N)
def sw(s):return s*S+(S*.18 if s%2 else 0)   # swing des doubles croches
def mesure(bar,t,kit=True,demi=False,mel=True,plein=True):
    c,b=CH[bar%4]
    if kit:
        ks=(0,10) if demi else (0,7,10)
        for s in ks:put(dr,t+sw(s),kick(),.9)
        for s in ((8,) if demi else (4,12)):put(dr,t+sw(s),snare(),.6)
        for s in range(0,16,2):put(dr,t+sw(s),hat(s==6),.12 if s%4 else .18)
        if plein:
            for s in range(1,16,4):put(dr,t+sw(s),hat(),.06)
    for s,n,l in ((0,0,5),(6,0,2),(10,7,3),(14,12,2)):put(ba,t+sw(s),bass(b+n-12 if n==12 else b+n,l*S),.5)
    put(mu,t,piano(c,7*S),.32);put(mu,t+sw(10),piano(c,5*S),.24)
    if mel:
        for s,m in MEL[bar%4]:put(mu,t+sw(s),glock(m),.2)
# 0-3,75 : cloche d'école + accroche (piano seul puis batterie à 1,875)
put(fx,0,cloche(),.33)
put(mu,0,piano(CH[0][0],4*B),.36);put(ba,0,bass(39,4*B),.5)
for k in range(4):put(dr,1.25+k*S*2,snare(),.15+.12*k)
mesure(1,1.875,mel=False)  # entrée de la batterie à « Et on te montre tout »
# 3,75-11,9 : le bulletin (une note toutes les 1,25 s, craie + ding)
bar=0;t=3.75
while t<11.8:
    mesure(bar,t);bar+=1;t+=BAR
for i,tt in enumerate((4.4,5.65,6.9,8.15,9.4,10.65)):
    put(fx,tt,craie(),.22);put(fx,tt+.25,glock([82,80,78,77,75,73][i],.6),.16)
# 11,9 : coupure « ... et la Ligue 1 ? », 12,5 : la note tombe (glock qui dégringole + basse qui chute)
g=np.ones(N);a,b2=int(11.9*r),int(12.5*r);g[a:b2]=0;dr*=g;ba*=g;mu[a:b2]*=np.linspace(1,.15,b2-a)
for k,m in enumerate((75,72,69,66,63)):put(fx,11.95+k*.1,glock(m,.5),.18)
x=X(1.2);put(fx,12.5,np.sin(2*np.pi*(f(39)*x-12*x*x))*np.exp(-x*2.2)*np.minimum(1,x*200),.55)
put(fx,12.5,tampon(),.45);put(fx,12.9,craie(.5),.25)
mesure(0,12.5,mel=False,plein=False);mesure(1,12.5+BAR,mel=False,plein=False)
# 15 : moyenne générale ; 16,9 : tampon du conseil de classe
mesure(2,15);mesure(3,15+BAR)
put(fx,15,cloche(.8),.12);put(fx,16.9,tampon(),.7);put(mu,16.9,piano([58,61,66,70],1.6),.3)
# 18,4-18,75 : montée vers « prochain contrôle »
x=X(.35);put(fx,18.4,flt(rng.standard_normal(len(x)),3000,'high')*np.linspace(0,1,len(x))**2,.25)
for k in range(2):mesure(k,18.75+k*BAR,plein=True)
put(fx,19.35,glock(82,.8),.25);put(fx,21.25,glock(82,.8),.25)
# 23,75-27,5 : appli en demi-tempo
for k in range(2):mesure(2+k,23.75+k*BAR,demi=True,mel=False)
put(fx,25.6,craie(.3),.2)
# 27,5 : question finale, 30 : accord final en mi bémol majeur
mesure(0,27.5)
put(mu,30,piano([55,58,63,67,70],3.7),.5);put(ba,30,bass(39,3.7),.55);put(dr,30,kick(),.9)
for k,m in enumerate((70,75,79,82)):put(fx,30+k*.15,glock(m,1.6),.16)
out=dr*.8+ba+mu+fx
gg=np.ones(N);gg[int(32.2*r):]=np.linspace(1,0,N-int(32.2*r));out*=gg
L=np.tanh(1.05*out);L/=max(1,abs(L).max()/.89)
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
for k in range(0,34,3):print(k,round(20*np.log10(np.sqrt((L[k*r:(k+3)*r]**2).mean())+1e-9),1))
