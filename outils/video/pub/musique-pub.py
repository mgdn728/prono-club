# Musique originale de la publicité PronoClub (19/12/2026) : épique et moderne, 90 bpm, ré mineur
# (ré m – si♭ – fa – do), taïkos, cordes en ostinato, cuivres « braam », chœur, impacts calés sur l'image.
import numpy as np,wave
from scipy.signal import butter,sosfilt
r=44100;B=2/3;D=30.0;N=int(r*(D+1.5));R=np.random.default_rng(1912)
f=lambda m:440*2**((m-69)/12)
X=lambda d:np.arange(int(d*r))/r
def flt(s,c,k,o=2):return sosfilt(butter(o,c,k,fs=r,output='sos'),s)
dry=np.zeros(N);wet=np.zeros(N)
def put(t,s,v=1,w=.25):
    i=int(t*r);n=min(len(s),N-i)
    if n>0 and i>=0:dry[i:i+n]+=v*s[:n];wet[i:i+n]+=v*w*s[:n]
def saw(m,d,cut,det=.1,n=3):
    x=X(d);s=0
    for k in range(n):c=det*(k-(n-1)/2);s=s+2*((f(m+c)*x+k*.31)%1)-1
    return flt(s/n,cut,'low')
def env(d,a,rl):x=X(d);return np.minimum(1,x/a)*np.minimum(1,np.maximum(0,(d-x))/rl)
def taiko(m=36,d=1.2):x=X(d);return np.tanh(2*np.sin(2*np.pi*(f(m)*x+70*(1-np.exp(-x*18))/18))*np.exp(-x*4.5))+.25*flt(R.standard_normal(len(x)),900,'low')*np.exp(-x*25)
def kick():x=X(.5);return np.tanh(1.5*np.sin(2*np.pi*(45*x+120*(1-np.exp(-x*28))/28))*np.exp(-x*6))
def snare():x=X(.4);return .7*flt(R.standard_normal(len(x)),[1200,9000],'band')*np.exp(-x*13)+.3*np.sin(2*np.pi*180*x)*np.exp(-x*20)
def hat():x=X(.06);return flt(R.standard_normal(len(x)),8500,'high')*np.exp(-x*70)
def impact(d=3.5):
    x=X(d);sub=np.sin(2*np.pi*(30*x+90*(1-np.exp(-x*9))/9))*np.exp(-x*1.4)
    n=flt(R.standard_normal(len(x)),[80,5000],'band')*np.exp(-x*5)
    return np.tanh(1.8*sub)+.5*n
def braam(ms,d):
    s=sum(saw(m,d,700,.15,4) for m in ms)/len(ms)
    x=X(d);s=flt(s*(1+.3*np.sin(2*np.pi*5*x)),[60,1400],'band')
    return np.tanh(2.2*s)*env(d,.05,.8)
def strings(ms,d):return sum(saw(m,d,2600,.12,3) for m in ms)/len(ms)*env(d,.25,.5)
def stacc(m,d=.16):return saw(m,d,3000,.08,3)*np.exp(-X(d)*12)*np.minimum(1,X(d)*300)
def choir(ms,d):
    s=0
    for m in ms:
        x=X(d);v=.004*np.sin(2*np.pi*5.2*x+m);ph=np.cumsum(f(m)*(1+v))/r;src=sum(np.sin(2*np.pi*k*ph)/k for k in range(1,14))
        s=s+flt(src,[500,900],'band',1)+.6*flt(src,[1000,1400],'band',1)
    return s/len(ms)*env(d,.6,.9)
def chime(m,d=2.5):x=X(d);return sum(a*np.sin(2*np.pi*f(m)*q*x)*np.exp(-x*k) for q,a,k in((1,.6,2),(2.76,.3,3.5),(5.4,.15,6),(8.9,.08,9)))
def whoosh(d=.7,up=True):
    x=X(d);n=R.standard_normal(len(x));out=np.zeros(len(x));seg=len(x)//14
    for k in range(14):
        c=(300+5000*(k/13)) if up else (5000-4700*(k/13));a=k*seg;b=len(x) if k==13 else (k+1)*seg
        out[a:b]=flt(n,[c*.6,c*1.4],'band')[a:b]
    return out*np.sin(np.pi*x/d)**2
def riser(d):
    x=X(d);u=x/d;n=flt(R.standard_normal(len(x)),[400,8000],'band')*u**2.5
    tone=np.sin(2*np.pi*np.cumsum(110*2**(u*3))/r)*u**2
    return n+.4*tone
CH=[(38,[62,65,69]),(34,[62,65,70]),(41,[60,65,69]),(36,[60,64,67])]  # ré m, si♭, fa, do
OST=[0,2,1,2,0,2,1,2, 0,2,1,2,1,2,0,2]
def bar(t,k,drums=1,ost=1,brass=0,ch=0,low=1):
    ro,tr=CH[k%4];L=4*B
    if low:put(t,saw(ro-12,L*.98,300,.05,2)*env(L*.98,.02,.2),.35*low,0)
    if ost:
        for i in range(16):put(t+i*B/4,stacc(tr[OST[i]]+12),.16*ost,.35)
    if brass:put(t,braam([ro,ro+7,ro+12],L*.95),.30*brass,.4)
    if ch:put(t,choir([m+12 for m in tr],L),.18*ch,.7)
    put(t,strings([m for m in tr],L),.10,.6)
    if drums:
        for j in range(4):
            tt=t+j*B;put(tt,kick(),.8*drums,0)
            if j in(1,3):put(tt,snare(),.45*drums,.3)
            for h in range(4):put(tt+h*B/4,hat(),(.10 if h%2 else .06)*drums,0)
        put(t,taiko(33),.7*drums,.3);put(t+2.5*B,taiko(38,.8),.45*drums,.3);put(t+3*B,taiko(36,.9),.5*drums,.3)
# --- 0-4 : le stade
put(0,impact(4),.55,.5);put(0,choir([50,57,62],4),.22,.8);put(0,braam([38,45,50],1.8),.35,.5)
put(.35,chime(74),.25,.8)
for k in range(4):put(k*B*1.5,taiko(31,1.4),.35,.5)
put(2.0,braam([34,41,46],1.9),.38,.5);put(2.0,taiko(33),.6,.4);put(2.0,chime(77),.2,.8)
put(2.67,riser(1.33),.35,.3)
for k in range(8):put(3.33+k*B/8,snare(),.1+.05*k,.2)
# --- 4-8 : le logo
put(4.0,impact(4),1.0,.5);put(4.0,braam([38,45,50,57],2.6),.45,.5);put(4.0,choir([62,65,69,74],4),.25,.8)
for m,dt in((86,0),(81,.12),(78,.24),(74,.36)):put(4.45+dt,chime(m,2),.22,.9)
put(5.0,taiko(36),.6,.4);put(5.0,whoosh(.5,False),.2,.3)
put(6.0,taiko(33),.7,.4);put(6.0,braam([41,48,53],1.3),.32,.5)
for i in range(8):put(5.33+i*B/4,stacc(62+[0,3,7,3][i%4]),.12,.4)
for i in range(16):put(6.67+i*B/8,stacc(74 if i%2 else 69),.06+.006*i,.4)
put(6.67,riser(1.33),.35,.3)
for k in range(4):put(7.33+k*B/4,taiko(40+k,.5),.4+.1*k,.3)
# --- 8-18,67 : les fonctionnalités (4 mesures, une par bloc)
for k in range(4):
    t=8+k*4*B;bar(t,k,drums=1,ost=1,brass=1,ch=.6)
    put(t,impact(2.2),.55 if k==0 else .35,.5)
    if k:put(t-.35,whoosh(.6),.35,.3)
put(8.0,chime(74),.2,.8)
# --- 18,67-24 : l'utilisateur (demi-temps, un coup par phrase)
for k in range(2):
    t=18.67+k*4*B;bar(t,k,drums=0,ost=.8,brass=0,ch=1,low=1)
for n in range(4):put(18.67+n*2*B,taiko(31,1.5),.85,.4);put(18.67+n*2*B,braam([[38,45],[34,41],[41,48],[36,43]][n],1.2),.25,.5);put(18.67+n*2*B+B,taiko(38,.6),.3,.3)
for i in range(32):put(18.67+i*B/4,hat(),.05,0)
put(23.0,riser(1.0),.45,.3)
for k in range(6):put(23.33+k*B/6,snare(),.12+.06*k,.2)
# --- 24-30 : l'appel à l'action
put(24.0,impact(4),1.0,.5);put(24.0,braam([38,45,50,57],2.0),.5,.5);put(24.0,choir([62,65,69,74],6),.3,.8)
bar(24.0,0,drums=.8,ost=1,brass=0,ch=0,low=1)
put(26.0,taiko(33),.8,.4);put(26.0,braam([34,41,46,53],1.0),.38,.5)
put(26.9,impact(3.1),.9,.5);put(26.9,braam([41,48,53,57],3),.45,.5);put(26.9,choir([65,69,72,77],3.1),.3,.8)
for m,dt in((81,0),(86,.15),(89,.3)):put(26.9+dt,chime(m,2.5),.25,.9)
put(27.5,taiko(36),.5,.4);put(28.2,taiko(33,2),.5,.5)
# réverbe de salle
L=int(2.2*r);out=[]
for s in(5,6):
    ir=np.random.default_rng(s).standard_normal(L)*np.exp(-np.arange(L)/r*2.8);ir=flt(ir,6000,'low');ir/=np.sqrt((ir**2).sum())
    n=N+L;w=np.fft.irfft(np.fft.rfft(wet,n)*np.fft.rfft(ir,n),n)[:N];out.append(dry+.9*w)
o=np.stack(out,1)[:int(D*r)];g=np.ones(len(o));g[int(28.6*r):]=np.linspace(1,0,len(o)-int(28.6*r))**1.5;o*=g[:,None]
o=np.tanh(o*.85);o/=abs(o).max()/.89
w=wave.open('mix.wav','wb');w.setparams((2,2,r,0,'NONE',''));w.writeframes((o*32767).astype('<i2').tobytes())
for a,b in((0,4),(4,8),(8,18.67),(18.67,24),(24,30)):print(a,b,round(20*np.log10(np.sqrt((o[int(a*r):int(b*r)]**2).mean())),1))
