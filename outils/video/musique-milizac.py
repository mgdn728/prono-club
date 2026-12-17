# Musique originale du 17/12/2026 : gigue celte 6/8 (noire pointée = 120), la dorien ; enclume, bombarde, harpe, toms.
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;D=37.5;N=int(r*D);R=np.random.default_rng(17);E=.5/3
f=lambda m:440*2**((m-69)/12)
X=lambda d:np.arange(int(d*r))/r
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
dry=np.zeros(N);wet=np.zeros(N)
def put(t,s,v=1,w=.25):
    i=int(t*r);n=min(len(s),N-i)
    if n>0:dry[i:i+n]+=v*s[:n];wet[i:i+n]+=v*w*s[:n]
def tom(m=43,d=.45):x=X(d);return np.sin(2*np.pi*(f(m)*x+45*(1-np.exp(-x*25))/25))*np.exp(-x*9)+.12*flt(R.standard_normal(len(x)),1800,'low')*np.exp(-x*45)
def boom():x=X(1.8);return np.tanh(1.5*np.sin(2*np.pi*(38*x+90*(1-np.exp(-x*16))/16))*np.exp(-x*2.6))
def clap():x=X(.2);return flt(R.standard_normal(len(x)),[1000,5200],'band')*(np.exp(-x*26)+.5*np.exp(-abs(x-.016)*300))
def shk():x=X(.05);return flt(R.standard_normal(len(x)),7000,'high')*np.exp(-x*75)
def anvil():
    x=X(.9);return sum(a*np.sin(2*np.pi*q*x)*np.exp(-x*k) for q,a,k in((1180,.5,7),(2730,.4,9),(4390,.3,14),(6120,.2,20)))+.5*flt(R.standard_normal(len(x)),2500,'high')*np.exp(-x*90)
def harp(m,d=1.1):x=X(d);return sum(np.sin(2*np.pi*f(m)*k*(1+.0004*k*k)*x)*np.exp(-x*(3+2.2*k))/k**1.3 for k in range(1,7))*np.minimum(1,x*900)
def bomb(m,d):   # bombarde : anche, vibrato qui arrive, petite appoggiature
    x=X(d);v=.006*np.sin(2*np.pi*5.6*x)*np.minimum(1,x*4);ph=2*np.pi*np.cumsum(f(m)*(1+v)*(1-.03*np.exp(-x*60)))/r
    s=sum(a*np.sin(k*ph) for k,a in((1,.5),(2,.8),(3,.9),(4,.6),(5,.45),(6,.25),(7,.15)))
    return np.tanh(s*.6)*np.minimum(1,x*90)*np.minimum(1,(d-x)*45)
def drone(ms,d):
    x=X(d);s=0
    for m in ms:
        for c in(-.05,.05):s=s+sum(np.sin(2*np.pi*f(m+c)*k*x+k)/k for k in range(1,9))
    return flt(s/len(ms)/2,900,'low')*np.minimum(1,x*3)*np.minimum(1,(d-x)*6)
def bass(m,d):x=X(d);w=2*np.pi*f(m)*x;return np.tanh(1.5*(np.sin(w)+.4*np.sin(2*w)))*np.minimum(1,x*150)*np.minimum(1,(d-x)*30)
CH=[(45,[57,60,64]),(43,[55,59,62]),(41,[57,60,65]),(43,[55,59,62])]   # la m, sol, fa, sol (2 temps chacun)
MEL=[[(0,69,2),(2,71,1),(3,72,1),(4,71,1),(5,69,1)],[(0,67,2),(2,69,1),(3,71,2),(5,74,1)],[(0,76,1),(1,74,1),(2,72,1),(3,69,2),(5,72,1)],[(0,71,1),(1,72,1),(2,71,1),(3,67,3)],
     [(0,69,2),(2,71,1),(3,72,1),(4,74,1),(5,76,1)],[(0,79,2),(2,76,1),(3,74,2),(5,71,1)],[(0,72,1),(1,74,1),(2,76,1),(3,77,1),(4,76,1),(5,72,1)],[(0,74,2),(2,71,1),(3,69,3)]]
def gigue(a,b,mel=0,dr=1,hp=1):
    n=int(round(b-a))
    for k in range(n):
        t=a+k;ro,tr=CH[k%4]
        put(t,bass(ro-12,.42),.34*dr,0);put(t+3*E,bass(ro-12+(7 if k%2 else 0),.3),.26*dr,0)
        if hp:
            for j,i in enumerate((0,1,2,1,2,0)):put(t+j*E,harp(tr[i]+12),.2*hp*(1.2 if j%3==0 else .8),.5)
        if dr:
            put(t,tom(38),.7*dr);put(t+3*E,clap(),.42*dr);put(t+3*E,tom(45),.3*dr)
            for j in(2,5):put(t+j*E,tom(50,.25),.22*dr)
            for j in range(6):put(t+j*E,shk(),.1*dr)
        if mel:
            for s,m,l in MEL[k%8]:put(t+s*E,bomb(m,l*E*.96),.15*mel,.5)
# 0-3 : l'enclume du lundi, puis le choc du samedi
for t in(0,.5,1):put(t,anvil(),.5,.6);put(t,tom(45),.5)
put(1.5,boom(),1,.4);put(1.5,bomb(69,1.3),.13,.7);put(1.5,bomb(64,1.3),.1,.7);put(1.5,drone([45,52],1.5),.2)
# 3-9.5 : les métiers (cartes à 3.5 4.5 5.5 6.5 7 7.5)
gigue(3,9,mel=0,dr=.85)
for i,t in enumerate((3.5,4.5,5.5,6.5,7,7.5)):put(t,anvil(),.16,.6);put(t,harp([69,72,74,76,79,81][i]),.5,.6)
put(8,bomb(76,E*3),.14,.6);put(8.5,bomb(74,E*3),.14,.6);put(9,bomb(69,.5),.14,.6)
# 9.5-15 : budget : une pièce… puis 1 500
x=X(.9);coin=(np.sin(2*np.pi*1975*x)*(x<.07)+np.sin(2*np.pi*2637*x)*(x>=.07))*np.exp(-x*5);put(9.7,coin,.3,.8)
for k in range(8):put(9.5+k*.5,tom(38),.25)
t=11.2
while t<13.4:
    u=(t-11.2)/2.2;put(t,np.sin(2*np.pi*(1500+1700*R.random())*X(.05))*np.exp(-X(.05)*70),.1+.1*u,.4);t+=.09*(1-u)+.012
x=X(2.2);put(11.2,flt(R.standard_normal(len(x)),[400,6000],'band')*(x/2.2)**2.5,.28);put(11.2,np.sin(2*np.pi*np.cumsum(110*2**(x/2.2*2))/r)*(x/2.2)**2,.16)
put(13.5,boom(),1,.4);put(13.5,drone([45,52,57],1.5),.25)
# 15-18.5 : une chance sur un million : presque rien
put(15,drone([45,52],3.4),.16,.5)
for k,m in enumerate((69,72,71,67,64)):put(15.1+k*.55,harp(m,1.6),.42,.9)
for k in(0,1,2):put(15+k,tom(33,.6),.5);put(15.22+k,tom(33,.5),.3)
for k in range(3):put(18+k*E,tom(45+2*k),.35+.15*k)
# 18.5-25 : "sauf que" : la bombarde entre
put(18.5,boom(),1,.4);put(18.5,clap(),.6,.6)
gigue(19,25,mel=1);put(19,drone([45,52,57],6),.13)
for t in(19.5,22.3):put(t,boom(),.5)
# 25-29 : pieds et mains de tribune
for k in range(4):
    put(25+k,tom(36),.95);put(25.25+k,tom(36),.6);put(25.5+k,clap(),.8,.7);put(25+k,bass([33,33,29,31][k],.8),.3)
for s,m in((0,69),(1,72),(2,76),(3,74)):put(25+s,bomb(m,.8),.13,.8)
# 29-33.5 : l'appli
gigue(29,33,mel=0,dr=.8);put(30.6,coin,.3,.6);put(31.5,coin,.3,.6)
for k in range(3):put(33+k*E,tom(45+2*k),.4+.15*k)
# 33.5-37.5 : final
put(33.5,boom(),.8);gigue(33.5,36.5,mel=1.05);put(33.5,drone([45,52,57],3.2),.14)
put(36.5,boom(),1,.4)
for m in(57,64,69,76):put(36.5,bomb(m,.75),.08,.9);put(36.5,harp(m),.3,.9)
# salle
L=int(1.5*r);out=[]
for s in(1,2):
    ir=np.random.default_rng(s).standard_normal(L)*np.exp(-np.arange(L)/r*4.2);ir=flt(ir,5000,'low');ir/=np.sqrt((ir**2).sum())
    n=N+L;w=np.fft.irfft(np.fft.rfft(wet,n)*np.fft.rfft(ir,n),n)[:N];out.append(dry+.8*w)
o=np.stack(out,1);o=np.tanh(o*.9);o/=abs(o).max()/.89
w=wave.open('mix.wav','wb');w.setparams((2,2,r,0,'NONE',''));w.writeframes((o*32767).astype('<i2').tobytes())
for a,b in((0,3),(3,9),(9.5,13.4),(13.5,15),(15,18.5),(18.5,25),(25,29),(29,33),(33.5,37)):print(a,round(20*np.log10(np.sqrt((o[int(a*r):int(b*r)]**2).mean())),1))
