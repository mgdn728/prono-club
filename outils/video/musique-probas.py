# Musique originale « 69 % ≠ 100 % » (20/12/2026, vidéo de midi) : 86 bpm, ré majeur, lo-fi du dimanche.
# Rhodes, craquements de vinyle, beat boom-bap swingué, basse ronde ; une note de marimba qui monte à chaque boule dorée,
# un « toc » sourd sur chaque croix rouge, une montée sous les barres d'Atalanta – Napoli, un souffle à chaque volet doré.
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;B=60/86;BAR=4*B;D=12*BAR;N=int(D*r);rng=np.random.default_rng(1220)
T=[0,2*BAR,4*BAR,6*BAR,8*BAR,9.5*BAR,D]
def f(m):return 440*2**((m-69)/12)
def X(d):return np.arange(int(d*r))/r
def put(b,t,s,v=1):
    i=int(t*r);n=min(len(s),len(b)-i)
    if n>0 and i>=0:b[i:i+n]+=v*s[:n]
def flt(s,c,k):return sosfilt(butter(2,c,k,fs=r,output='sos'),s)
def kick():x=X(.4);return np.sin(2*np.pi*(50*x+90*(1-np.exp(-x*25))/25))*np.exp(-x*8)
def snare():x=X(.3);return flt(rng.standard_normal(len(x)),[1200,6000],'band')*np.exp(-x*14)*.8+.3*np.sin(2*np.pi*180*x)*np.exp(-x*25)
def hat():x=X(.06);return flt(rng.standard_normal(len(x)),7000,'high')*np.exp(-x*70)
def rhodes(ms,d):
    x=X(d);s=0
    for m in ms:w=2*np.pi*f(m)*x;s=s+(np.sin(w+.6*np.exp(-x*3)*np.sin(w))+.15*np.sin(2*w))*(1+.15*np.sin(2*np.pi*4.5*x))
    return s/len(ms)*np.minimum(1,x*60)*np.exp(-x*.9)*np.minimum(1,(d-x)*8)
def bass(m,d):x=X(d);w=2*np.pi*f(m)*x;return (np.sin(w)+.2*np.sin(2*w))*np.minimum(1,x*100)*np.exp(-x*1.2)*np.minimum(1,(d-x)*30)
def mar(m):x=X(.7);w=2*np.pi*f(m)*x;return (np.sin(w)+.4*np.sin(4*w)*np.exp(-x*25))*np.exp(-x*7)*np.minimum(1,x*900)
def toc():x=X(.25);return np.sin(2*np.pi*(90*x))*np.exp(-x*22)+.4*flt(rng.standard_normal(len(x)),600,'low')*np.exp(-x*30)
CH=[[62,66,69,73],[59,62,66,69],[55,59,62,66],[57,61,64,66]]  # Dmaj7 Bm7 Gmaj7 A6
BS=[38,35,43,45]
mus=np.zeros(N);dr=np.zeros(N);fx=np.zeros(N)
sw=B/2*0.16
nb=int(D/BAR)+1
for bar in range(nb):
    t=bar*BAR;c=CH[bar%4]
    put(mus,t,rhodes(c,2*B),.32);put(mus,t+2.5*B,rhodes(c[1:],1.4*B),.22)
    put(mus,t,bass(BS[bar%4],1.6*B),.38);put(mus,t+1.75*B,bass(BS[bar%4]+7,.6*B),.25);put(mus,t+2.5*B,bass(BS[bar%4],1.3*B),.32)
    if bar==0:continue  # l'accroche commence sans batterie, juste le Rhodes
    for s in (0,2.5*B+sw):put(dr,t+s,kick(),.75)
    put(dr,t+1.5*B+sw,kick(),.35)
    for s in (B,3*B):put(dr,t+s,snare(),.42)
    for k in range(8):put(dr,t+k*B/2+(sw if k%2 else 0),hat(),.13 if k%2 else .08)
# accents de l'accroche
x=X(1.8);put(fx,0,np.sin(2*np.pi*f(50)*x)*np.exp(-x*2),.5);put(mus,0,rhodes([74,78,81],2.5),.3)
put(fx,1.1,kick(),.6);put(mus,1.1,mar(86),.35)
# boules
SC=[74,76,78,79,81,83,85]
for T0 in (T[1],T[2]):
    for i in range(10):
        st=T0+.9+i*.16+(i>=7)*.25
        if i<7:put(fx,st,mar(SC[i]),.3)
        else:put(fx,st,toc(),.45)
    for k in range(6):put(fx,T0+.35+k*.13,hat(),.25)   # compteur qui monte
# barres Atalanta - Napoli
x=X(2.0);put(fx,T[3]+.9,flt(rng.standard_normal(len(x)),[500,4000],'band')*(x/2)**2,.25)
for d,m in((0,74),(.25,69),(.5,73)):put(fx,T[3]+1.8+d,mar(m),.3)
put(fx,T[3]+2.9,rhodes([66,69,74],1.5),.25)
# volets dorés
for t in T[1:6]:
    x=X(.8);put(fx,t-.4,flt(rng.standard_normal(len(x)),[800,8000],'band')*np.sin(np.pi*x/.8)**2,.35)
# fin
put(mus,T[5]+2.2,rhodes([62,66,69,74,78],4),.35);put(fx,T[5]+2.2,mar(86),.3)
# vinyle
cr=np.zeros(N);idx=rng.integers(0,N,int(D*25));cr[idx]=rng.uniform(-1,1,len(idx));cr=flt(cr,[1000,8000],'band')
out=mus+dr*.9+fx+cr*.35+flt(rng.standard_normal(N),3000,'low')*.006
g=np.ones(N);g[int((D-2)*r):]=np.linspace(1,0,N-int((D-2)*r));out*=g
L=np.tanh(1.1*out*.8);L/=max(1,abs(L).max()/.89)
w=wave.open('mix.wav','wb');w.setparams((2,2,r,0,'NONE',''));w.writeframes((np.stack([L,L],1)*32767).astype('<i2').tobytes())
