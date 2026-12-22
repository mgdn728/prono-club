# Musique originale de la vidéo de midi du 22/12/2026 « Le dictionnaire du supporter de mauvaise foi ».
# Trio jazz swing à 144 bpm en fa majeur (contrebasse qui marche, ride, balais, piano en Charleston, vibraphone),
# « ba-dum-tss » sur chaque chute de définition, froissement de page à chaque tournage, stop-time + coup d'orchestre sur le tampon,
# accord final fa 6/9. Temps calés sur page.html (B=60/144, définitions toutes les 3 mesures à partir de 2 mesures).
# Sortie : mix.wav puis : ffmpeg -i mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 44100 -ac 2 -c:a aac -b:a 192k musique.m4a
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;D=38.4;N=int(r*D);rng=np.random.default_rng(22)
B=60/144;BAR=4*B;SW=2/3   # croche swing : 2/3 du temps
E0=2*BAR;ES=[E0+i*3*BAR for i in range(5)];PUN=5*B
T_STAMP=ES[4]+7*B;T_APP=E0+15*BAR;T_HL=T_APP+2*BAR-B;T_END=T_APP+3*BAR;T_LOGO=T_END+4*B;T_FIN=22*BAR
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def put(b,t,s,v=1.):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def bass(m,d=B*1.05):
    x=X(d);w=2*np.pi*f(m)*x*(1+.012*np.exp(-x*30))
    s=np.sin(w)+.45*np.sin(2*w)*np.exp(-x*6)+.15*np.sin(3*w)*np.exp(-x*12)
    return flt(s*np.exp(-x*3.2)*np.minimum(1,x*500)*np.minimum(1,(d-x)*60),1400,'low')
_mt=[1,1.48,1.93,2.71,3.37,4.12]
def ride(v=1):
    x=X(.9);s=sum(np.sin(2*np.pi*3150*k*x+k) for k in _mt)/6*np.exp(-x*5)
    s+=flt(rng.standard_normal(len(x)),6000,'high')*np.exp(-x*9)*.7
    return s*np.minimum(1,x*3000)*v
def chick():x=X(.06);return flt(rng.standard_normal(len(x)),5000,'high')*np.exp(-x*70)
def brush(d):x=X(d);return flt(rng.standard_normal(len(x)),[1500,6000],'band')*(np.sin(np.pi*x/d)**2)
def snare(v=1):x=X(.25);return (flt(rng.standard_normal(len(x)),[1200,7000],'band')*np.exp(-x*20)+.6*np.sin(2*np.pi*190*x)*np.exp(-x*25))*v
def rim():x=X(.12);return (np.sin(2*np.pi*1700*x)*.6+flt(rng.standard_normal(len(x)),3000,'high'))*np.exp(-x*45)
def kick():x=X(.3);return np.sin(2*np.pi*(50*x+90*(1-np.exp(-x*25))/25))*np.exp(-x*12)
def tom(m=45):x=X(.4);return np.sin(2*np.pi*(f(m)*x+40*(1-np.exp(-x*18))/18))*np.exp(-x*8)
def crash():x=X(2.2);return (flt(rng.standard_normal(len(x)),4500,'high')+.5*sum(np.sin(2*np.pi*2400*k*x) for k in _mt)/6)*np.exp(-x*2.2)*np.minimum(1,x*2000)
def piano(ms,d=.9,v=1):
    x=X(d);s=0
    for m in ms:
        fr=f(m)
        for h,a in((1,1),(2,.5),(3,.25),(4,.12),(5,.06)):s=s+a*np.sin(2*np.pi*fr*h*x*(1+.0004*h*h))*np.exp(-x*(2.5+h*1.4))
    return s/len(ms)*np.minimum(1,x*800)*np.minimum(1,(d-x)*40)*v
def vibe(m,d=1.3):
    x=X(d);w=2*np.pi*f(m)*x
    return (np.sin(w)+.25*np.sin(4*w)*np.exp(-x*12))*np.exp(-x*2.6)*(1+.35*np.sin(2*np.pi*5.8*x))*np.minimum(1,x*900)
def brass(ms,d=1.2):
    x=X(d);s=0
    for m in ms:
        ph=2*np.pi*f(m)*x*(1+.003*np.sin(2*np.pi*5*x));s=s+sum(np.sin(k*ph)/k for k in range(1,9))
    env=np.minimum(1,x*60)*np.exp(-x*2.2)
    return flt(s/len(ms)*env,2600,'low')
def swish(d=.36):
    x=X(d);env=np.sin(np.pi*x/d)**1.5
    return flt(rng.standard_normal(len(x)),[900,7000],'band')*env
# progression (4 mesures) : F6 | D7 | Gm7 | C7
CH=[([57,62,65,69],41,[41,45,48,50]),([57,60,62,66],38,[38,42,45,44]),([58,62,65,70],43,[43,46,50,49]),([58,62,64,67],36,[36,40,43,40])]
MEL=[[(0,72),(1+SW,74),(2,77),(3,76)],[(0,74),(1,72),(2+SW,69),(3+SW,66)],[(0,67),(1+SW,70),(2,74),(3,72)],[(0,70),(1,69),(2,67),(3+SW,64)]]
MEL2=[[(0,77),(1,76),(1+SW,77),(2+SW,81)],[(0,78),(2,74),(3,72)],[(0,74),(1+SW,77),(2+SW,82)],[(0,79),(1,76),(2,72),(3,70)]]
bs=np.zeros(N);dr=np.zeros(N);pn=np.zeros(N);vb=np.zeros(N);fx=np.zeros(N)
nb=int(D/BAR)+1
for bar in range(nb):
    t=bar*BAR;ch,root,walk=CH[bar%4]
    stop=14<=bar<16          # stop-time pendant « PRONOSTIC »
    if bar>=22:break
    # batterie
    for b in range(4):
        put(dr,t+b*B,ride(.9 if b%2==0 else .7),.11 if not stop else .06)
        if b%2==1:
            put(dr,t+(b+SW)*B,ride(.6),.08 if not stop else .04);put(dr,t+b*B,chick(),.22)
        if not stop:put(dr,t+b*B,brush(B),.035)
    if not stop:
        put(dr,t,kick(),.18);put(dr,t+(2+SW)*B,snare(.5),.08)
        for b in range(4):put(bs,t+b*B,bass(walk[b]),.5)
        put(pn,t+0*B,piano(ch,.5),.32);put(pn,t+(1+SW)*B,piano(ch,1.0),.36)
        if bar%2:put(pn,t+(3+SW)*B,piano([m+(1 if bar%4==1 else 0) for m in ch],.4),.2)
        mel=MEL2 if bar>=17 else MEL
        if bar>=2:
            for b,m in mel[bar%4]:put(vb,t+b*B,vibe(m),.26 if bar>=17 else .2)
    else:  # coups sur le 1 et le « et » du 2
        for b in (0,1+SW):put(pn,t+b*B,piano(ch,.35),.42);put(bs,t+b*B,bass(root,.3),.55);put(dr,t+b*B,snare(.7),.12)
# intro : accord « ta-da » + petite montée du vibraphone sur la couverture
put(pn,0,piano([53,57,62,65,69,72],1.6),.6);put(dr,0,crash(),.14);put(dr,0,kick(),.3)
for k,m in enumerate([65,69,72,74,77]):put(vb,1.95+k*B/2*1.0,vibe(m,.8),.22)
put(fx,2.95,swish(.42),.22)  # couverture qui s'ouvre
# ba-dum-tss sur chaque chute + froissement de page à chaque tournage
for i,e in enumerate(ES):
    p=e+PUN
    if i<4:
        put(dr,p-.28,tom(43),.32);put(dr,p-.14,snare(1),.22);put(dr,p-.14,kick(),.3);put(dr,p,crash(),.2);put(dr,p,rim(),.12)
    if i>0:put(fx,e-.36,swish(),.2)
# PRONOSTIC : roulement qui monte puis coup d'orchestre sur le tampon
n=int((T_STAMP-(ES[4]+PUN))/(B/4))
for k in range(n):put(dr,ES[4]+PUN+k*B/4,snare(.3+.7*k/n),.05+.1*k/n)
put(fx,T_STAMP,brass([53,57,60,65,69,72]),.55);put(dr,T_STAMP,crash(),.3);put(dr,T_STAMP,kick(),.55);put(dr,T_STAMP,tom(38),.4)
# appli : scintillement sur le cadre doré
for k,m in enumerate([84,88,91]):put(vb,T_HL+k*.07,vibe(m,.7),.2)
put(fx,T_APP-.35,swish(.45),.18)
# fin : coup sur le logo puis accord final fa 6/9
put(fx,T_LOGO,brass([65,69,72,77],.8),.3);put(dr,T_LOGO,crash(),.15)
put(pn,T_FIN,piano([41,53,57,62,67,69,74],3.0),.65);put(bs,T_FIN,bass(29,2.5),.6);put(dr,T_FIN,crash(),.2)
for k,m in enumerate([81,79,77,74,72,69]):put(vb,T_FIN+.15+k*.09,vibe(m,1.5),.18)
L=dr*1.15+bs*.4+pn*1.4+vb*.8+fx
L=np.tanh(1.05*L);L/=max(1,abs(L).max()/.9)
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
for k in range(0,38,4):print(k,round(20*np.log10(np.sqrt((L[k*r:(k+4)*r]**2).mean())+1e-9),1))
