# Musique originale de la vidéo du 24/12/2026 midi (« Le repas de Noël du fan de foot ») : valse de Noël 3/4 à 168 bpm,
# si bémol majeur puis mi bémol majeur sur l'appli. Boîte à musique, contrebasse pizz, cordes « oum-pa-pa », verre qui tinte
# à chaque invité, « ba-dum » de pizz sur la spécialité, coupure puis timbales + cuivres sur « ON VÉRIFIE ». Sortie mix.wav puis :
# ffmpeg -i mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 44100 -ac 2 -c:a aac -b:a 192k musique.m4a
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;rng=np.random.default_rng(24)
b=60/168;B=3*b
T0=3*B;SC=4*B;TW=T0+5*SC;AP=TW+2*B;CT=AP+4*B;FI=CT+3*B;D=FI+3*B
N=int((D+.5)*r)
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def put(buf,t,s,v=1):
    i=int(t*r);n=min(len(s),len(buf)-i)
    if n>0 and i>=0:buf[i:i+n]+=v*s[:n]
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def mbox(m,d=1.2):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.35*np.sin(2*w)*np.exp(-x*6)+.18*np.sin(5.4*w)*np.exp(-x*25))*np.exp(-x*3.2)*np.minimum(1,x*800)
def pizz(m,d=.6):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.5*np.sin(2*w)*np.exp(-x*12)+.25*np.sin(3*w)*np.exp(-x*20))*np.exp(-x*6)*np.minimum(1,x*500)
def saw(m,x,n=8):w=2*np.pi*f(m)*x;return sum(np.sin(k*w)/k for k in range(1,n))
def cord(ms,d=.26):
    x=X(d);s=sum(saw(m,x)*(1+.003*np.sin(2*np.pi*5*x)) for m in ms)/len(ms)
    return flt(s,2600,'low')*np.minimum(1,x*60)*np.exp(-x*7)
def cuivre(ms,d):
    x=X(d);s=sum(saw(m,x,12) for m in ms)/len(ms)
    return flt(s,1800,'low')*np.minimum(1,x*14)*np.minimum(1,(d-x)*6)
def verre():
    x=X(1.6);return sum(a*np.sin(2*np.pi*q*x)*np.exp(-x*k) for q,a,k in((2637,1,3),(4180,.55,4.5),(5930,.35,6),(7710,.2,8)))*np.minimum(1,x*3000)
def triangle():x=X(1.2);return (np.sin(2*np.pi*4700*x)+.5*np.sin(2*np.pi*7300*x))*np.exp(-x*3.5)
def whoosh(d=.55):x=X(d);e=np.sin(np.pi*x/d)**2;return flt(rng.standard_normal(len(x)),[700,4000],'band')*e
def timbale(m=41):x=X(1.4);return (np.sin(2*np.pi*(f(m)*x+8*(1-np.exp(-x*20))/20)))*np.exp(-x*2.6)+.3*flt(rng.standard_normal(len(x)),300,'low')*np.exp(-x*12)
def shaker():x=X(.08);return flt(rng.standard_normal(len(x)),6000,'high')*np.exp(-x*45)
# accords (basse, notes du milieu)
C={'Bb':(46,[58,62,65]),'Gm':(43,[55,58,62]),'Eb':(39,[55,58,63]),'F7':(41,[57,60,63]),'Cm':(48,[55,60,63]),
   'C7':(48,[55,58,64]),'F':(41,[57,60,65]),'Ab':(44,[56,60,63]),'Bb7':(46,[56,58,62]),'Fm':(41,[56,60,65])}
SCALE={'Bb':[0,2,3,5,7,9,10],'Eb':[0,2,3,5,7,8,10]}
def tons(nom):return [m+12 for m in C[nom][1]]+[m+24 for m in C[nom][1]]
mus=np.zeros(N);bas=np.zeros(N);cor=np.zeros(N);fx=np.zeros(N);per=np.zeros(N)
def mesure(t,nom,mel=True,plein=False,doux=False):
    bm,ms=C[nom]
    put(bas,t,pizz(bm),.55)
    if plein:put(bas,t+2*b,pizz(bm+7,.4),.3)
    for k in (1,2):put(cor,t+k*b,cord(ms),.32 if not doux else .18)
    if plein:
        for k in (1,2):put(per,t+k*b,shaker(),.12)
        put(per,t,shaker(),.08)
    if mel:
        tt=tons(nom);tt=[m for m in tt if 70<=m<=86]
        a=tt[rng.integers(len(tt))];c=tt[rng.integers(len(tt))]
        put(mus,t,mbox(a),.42);put(mus,t+1.5*b,mbox(a+(2 if a+2 in tt else -1),.6),.25);put(mus,t+2*b,mbox(c),.33)
# accroche : 3 mesures
for k,nom in enumerate(['Bb','Eb','F7']):mesure(k*B,nom)
put(fx,0,verre(),.5)
# 5 invités de 4 mesures
PROG=[['Bb','Gm','Eb','F7'],['Bb','Gm','Cm','F7'],['Eb','Cm','F','Bb'],['Gm','Eb','Cm','F7'],['Gm','Eb','C7','F']]
for k in range(5):
    a=T0+k*SC
    for j,nom in enumerate(PROG[k]):mesure(a+j*B,nom,plein=(k>=2))
    put(fx,a-.5,whoosh(),.1)
    put(fx,a,verre(),.55)                               # verre qui tinte : nom de l'invité
    for i,m in enumerate([82,86,89,94]):put(mus,a+B+i*.045,mbox(m,.8),.16)   # petite cascade : la phrase est servie
    put(bas,a+2*B,pizz(41,.4),.75);put(bas,a+2*B+b,pizz(34,.7),.85)  # « ba-dum » sur la spécialité
    put(fx,a+2*B+b,triangle(),.25)
# bascule : coupure, boîte à musique seule, puis timbales + cuivres sur « ON VÉRIFIE. »
put(mus,TW,mbox(77,1.2),.35);put(mus,TW+b,mbox(74,1.2),.3);put(mus,TW+2*b,mbox(70,1.4),.3)
put(cor,TW+B*.66,cord([57,60,63],.9),.18)
V=TW+B*1.33
put(per,V,timbale(39),.9);put(per,V+.12,timbale(39),.5)
put(cor,V,cuivre([51,58,63,67],1.0),.5)
put(fx,V,verre(),.35)
# appli : valse pleine en mi bémol majeur, cuivres
for j,nom in enumerate(['Eb','Cm','Ab','Bb7']):
    mesure(AP+j*B,nom,plein=True)
    put(cor,AP+j*B,cuivre([m-12 for m in C[nom][1]],B*.95),.16)
put(fx,AP+2.3*B,whoosh(.5),.18)                     # glissé vers le 2e écran
# appel à l'action : notes qui montent sur 1..5
for j,nom in enumerate(['Eb','Fm','Bb7']):mesure(CT+j*B,nom,mel=False,plein=True)
for i,m in enumerate([75,77,79,80,82]):put(mus,CT+.35+i*b,mbox(m,.9),.45)
put(fx,CT+1.9*B,verre(),.4)
# fin : cadence et accord tenu
mesure(FI,'Eb',mel=False,doux=True)
put(per,FI,timbale(39),.5)
put(cor,FI,cuivre([51,55,58,63],2.9),.33)
for i,m in enumerate([75,79,82,87]):put(mus,FI+i*.08,mbox(m,2.5),.3)
put(fx,FI+.3,triangle(),.2)
mix=mus*1.0+bas*.9+cor*.9+fx*.8+per*.9
L=np.tanh(1.2*mix);L/=max(1e-9,abs(L).max()/.89);L=L[:int(D*r)]
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
print('D',D)
