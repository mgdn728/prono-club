# Musique originale de la vidéo du 15/12/2026 (synthèse numpy/scipy). EXEMPLE : à chaque vidéo, en faire une AUTRE
# (tempo B, accords CH, mélodie MEL, rythme, instruments, moments forts calés sur l'image). Sortie : mix.wav, puis :
# ffmpeg -i mix.wav -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 44100 -ac 2 -c:a aac -b:a 192k musique.m4a
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;D=32;rng=np.random.default_rng(7)
N=r*D
def f(m):return 440*2**((m-69)/12)
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0:b[i:i+n]+=v*s[:n]
def X(d):return np.arange(int(d*r))/r
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def kick():x=X(.32);return np.sin(2*np.pi*(48*x+110*(1-np.exp(-x*28))/28))*np.exp(-x*11)
def clap():x=X(.2);return flt(rng.standard_normal(len(x)),[900,5000],'band')*np.exp(-x*24)
def hat(o=0):x=X(.16 if o else .05);return flt(rng.standard_normal(len(x)),7500,'high')*np.exp(-x*(22 if o else 80))
def bass(m,d):x=X(d);w=2*np.pi*f(m)*x;return np.tanh(1.6*(np.sin(w)+.35*np.sin(2*w)))*np.minimum(1,x*200)*np.minimum(1,(d-x)*40)
def mar(m,d=.5):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.35*np.sin(3.93*w)*np.exp(-x*30))*np.exp(-x*9)*np.minimum(1,x*900)
def ep(ms,d):
    x=X(d);s=0
    for m in ms:w=2*np.pi*f(m)*x;s=s+np.sin(w+.9*np.exp(-x*5)*np.sin(w*2))
    return s/len(ms)*np.minimum(1,x*150)*np.exp(-x*2.2)*np.minimum(1,(d-x)*30)
B=60/104;S=B/4
CH=[([57,60,64,67],33),([62,65,69,72],38),([55,59,62,65],31),([60,64,67,71],36)]
MEL=[[0,76],[3,79],[6,76],[8,72],[11,74],[14,72]],[[0,77],[3,81],[6,77],[10,74],[12,76]],[[0,74],[3,77],[6,74],[8,71],[11,72],[14,74]],[[0,76],[4,79],[7,84],[10,83],[12,79]]
def morceau(d,plein):
    dr=np.zeros(int(d*r));mu=np.zeros(int(d*r));ba=np.zeros(int(d*r))
    for bar in range(int(d/(4*B))+1):
        t=bar*4*B;c,b=CH[bar%4]
        for s in (0,6,10):put(dr,t+s*S,kick(),.85)
        for s in (4,12):put(dr,t+s*S,clap(),.55)
        for s in range(0,16,2):put(dr,t+s*S+(.02 if s%4 else 0),hat(s==14),.16 if s%4 else .1)
        for s,n,l in((0,0,2.5),(3,0,1.5),(6,12,1.5),(10,7,2),(13,0,2)):put(ba,t+s*S,bass(b+n,l*S),.34)
        for s in (2,7,10):put(mu,t+s*S,ep(c,3*S),.34)
        for s,m in MEL[bar%4]:put(mu,t+s*S,mar(m),.3 if plein else .2)
    return dr+ba+mu
out=np.zeros(N)
a=morceau(4.6,False)
# "bande qui s'arrête" juste avant le score
n=int(.4*r);i0=len(a)-n;pos=i0+np.cumsum(np.linspace(1,0,n));a[i0:]=np.interp(pos,np.arange(len(a)),a)*np.linspace(1,.2,n)
put(out,0,a)
x=X(1.3);put(out,4.62,np.sin(2*np.pi*(42*x+60*(1-np.exp(-x*14))/14))*np.exp(-x*3.2),.95)
for t,m in((7.9,64),(8.25,63),(8.6,62)):put(out,t,mar(m,.6),.3)     # trois notes gênées
x=X(1.1);put(out,8.95,flt(np.sign(np.sin(2*np.pi*(f(49)*x+.6*np.sin(2*np.pi*5.5*x)/5.5))),900,'low')*np.exp(-x*2)*np.minimum(1,x*40),.22)
for k in range(4):put(out,10.8+k*.1,clap(),.12+.1*k)                # relance
b=morceau(D-11.2,True);put(out,11.2,b)
for t,n in((23.9,76),(25.15,79),(27.6,84)):put(out,t,mar(n,.4),.5)
g=np.ones(N);g[int(30.4*r):]=np.linspace(1,0,N-int(30.4*r));out*=g
p=np.zeros(N)
def pop(t,f0,f1,v):
    x=X(.13);put(p,t,np.sin(2*np.pi*np.cumsum(np.linspace(f0,f1,len(x)))/r)*np.exp(-x*32)*np.minimum(1,x*400),v)
for t in [.9,3.2,6.1,9.2,11.7,13.2,15.9,17.5,19]:pop(t,520,880,.45)   # messages reçus
for t in [2.2,7.3]:pop(t,800,500,.4)                                   # messages envoyés
L=np.tanh(1.1*(out*.62+p*.7));L/=max(1,abs(L).max()/.89)
w=wave.open('mix.wav','wb');w.setparams((1,2,r,0,'NONE',''));w.writeframes((L*32767).astype('<i2').tobytes())
for k in range(0,32,4):print(k,round(20*np.log10(np.sqrt((L[k*r:(k+4)*r]**2).mean())+1e-9),1))
