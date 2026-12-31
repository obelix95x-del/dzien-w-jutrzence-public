"""Original instrumentals. All waveforms, score, drums and effects synthesized from scratch.
No samples, artist references, recordings, internet, or protected music."""
from pathlib import Path
import math, wave, subprocess, re, json
import numpy as np
from scipy.signal import butter,sosfilt
ROOT=Path(__file__).parent
SR=44100
rng=np.random.default_rng(20261231)
TAU=2*np.pi
def hz(m):return 440*2**((m-69)/12)
def samples(seconds):return max(2,round(seconds*SR))
def sine(f,t,p=0):return np.sin(TAU*f*t+p)
def env(t,attack,decay,sustain,gate,release):
    rise=np.minimum(1,t/max(attack,1e-4))
    x=sustain+(1-sustain)*np.exp(-np.maximum(0,t-attack)/max(decay,1e-4))
    return rise*x*np.clip((gate+release-t)/release,0,1)**1.6
def filt(x,lo=None,hi=None):
    if lo and hi:wn=[lo,hi];typ='bandpass'
    else:wn=lo or hi;typ='highpass' if lo else 'lowpass'
    return sosfilt(butter(2,wn,fs=SR,btype=typ,output='sos'),x)
def drum(name):
    if name=='kick':
        t=np.arange(samples(.29))/SR;ph=TAU*(48*t+92*.028*(1-np.exp(-t/.028)))
        y=(np.sin(ph)+.12*np.sin(2*ph))*np.exp(-t/0.078)*np.minimum(1,t/.003)
        click=filt(rng.normal(0,1,len(t)),1400,8500)*np.exp(-t/.009)
        return (y+.12*click)*np.clip((.29-t)/.028,0,1)
    if name=='clap':
        t=np.arange(samples(.225))/SR;n=filt(rng.normal(0,1,len(t)),640,10000)
        a=sum(np.exp(-np.maximum(t-u,0)/.011)*(t>=u) for u in [0,.012,.026])
        tail=.43*np.exp(-np.maximum(t-.028,0)/.044)*(t>=.028)
        return .72*n*(a+tail)*np.minimum(1,t/.0015)*np.clip((.225-t)/.025,0,1)+.14*sine(172,t)*np.exp(-t/.045)*np.minimum(1,t/.002)
    if name in ('hat','open','shaker'):
        length={'hat':.075,'open':.185,'shaker':.105}[name];t=np.arange(samples(length))/SR
        n=filt(rng.normal(0,1,len(t)),5000,13500)
        metal=np.zeros_like(t)
        for f in (2310,3253,4077,5181,6677,8697):
            metal+=sine(f,t,rng.uniform(0,TAU))*.10
        x=(.85*n+.42*metal)*np.minimum(1,t/.0015)*np.exp(-t/(length*.27))*np.clip((length-t)/.015,0,1)
        return x
    if name=='rim':
        t=np.arange(samples(.14))/SR
        return (.45*sine(590,t)+.27*sine(1260,t)+.25*filt(rng.normal(0,1,len(t)),1600,7900))*np.exp(-t/.024)*np.minimum(1,t/.0013)
    if name=='tom':
        t=np.arange(samples(.20))/SR;ph=TAU*(100*t+75*.035*(1-np.exp(-t/.035)))
        return (np.sin(ph)+.14*np.sin(2*ph))*np.exp(-t/.058)*np.minimum(1,t/.002)
    if name=='crash':
        t=np.arange(samples(.85))/SR
        return filt(rng.normal(0,1,len(t)),1700,12300)*np.exp(-t/.21)*np.minimum(1,t/.016)*np.clip((.85-t)/.14,0,1)
    raise ValueError(name)
DRUMS={d:[drum(d) for _ in range(4)] for d in ['kick','clap','hat','open','shaker','rim','tom','crash']}
def osc(f,t,coeffs,phase=0,spread=0):
    y=np.zeros_like(t)
    for k,c in enumerate(coeffs,1):
        if k*f<SR*.45:
            y+=c*np.sin(TAU*(k*f*t)+phase*k)
    if spread:y=.8*y+.2*np.sin(TAU*f*(1+spread)*t+phase)
    return y
def voice(name,n,gate,variant=0):
    f=hz(n);release={'bass':.06,'funkbass':.055,'sub':.065,'lead':.105,'pluck':.19,'bell':.42,'keys':.19,'chop':.07,'pad':.25,'brass':.12,'arp':.105}[name]
    t=np.arange(samples(gate+release))/SR
    if name in ('bass','funkbass','sub'):
        if name=='sub':y=.88*sine(f,t)+.24*sine(2*f,t+.0001)+.07*sine(3*f,t);a=env(t,.005,.075,.78,gate,release)
        elif name=='funkbass':
            y=.85*sine(f,t)+.4*sine(f,t+.0002)+(.52*sine(2*f,t)+.24*sine(3*f,t)+.11*sine(5*f,t))*np.exp(-t/.08)
            y=np.tanh(y*.88);a=env(t,.004,.073,.53,gate,release)
        else:
            y=.73*sine(f,t)+(.44*sine(2*f,t)+.29*sine(3*f,t)+.16*sine(4*f,t))*np.exp(-t/.14)
            a=env(t,.006,.10,.65,gate,release)
    elif name=='lead':
        wobble=.035*np.sin(TAU*5.2*t)
        p=TAU*f*t+wobble
        y=np.sin(p)+.36*np.sin(2*p+.015)+.25*np.sin(3*p)*np.exp(-t/.15)+.09*np.sin(5*p)
        y=.75*y+.19*sine(f*1.003,t,.3)+.09*sine(f*.997,t,-.2);a=env(t,.014,.10,.65,gate,release)
    elif name=='pluck':
        y=.75*sine(f,t)+.4*sine(2*f,t)*np.exp(-t/.08)+.19*sine(3*f,t)*np.exp(-t/.045)
        y+=.13*np.sin(TAU*f*t+1.35*np.exp(-t/.1)*sine(2*f,t));a=env(t,.004,.09,.18,gate,release)
    elif name=='bell':
        y=.72*sine(f,t)+.26*sine(f*2.004,t)*np.exp(-t/.20)+.19*sine(f*3.017,t)*np.exp(-t/.09)+.10*sine(f*4.993,t)*np.exp(-t/.047)
        a=env(t,.003,.15,.13,gate,release)
    elif name=='keys':
        y=.72*np.sin(TAU*f*t+1.65*np.exp(-t/.115)*sine(f*2,t))+.24*sine(2*f,t)*np.exp(-t/.24)+.07*sine(f*3,t)
        a=env(t,.007,.16,.28,gate,release)
    elif name=='chop':
        y=.62*sine(f,t)+.4*sine(2*f,t)+.23*sine(3*f,t)+.13*sine(4*f,t)+.12*sine(5*f,t)*np.exp(-t/.035)
        y=np.tanh(y*1.1);a=env(t,.004,.065,.30,gate,release)
    elif name=='pad':
        y=.56*osc(f*.997,t,[1,.27,.12,.08,.04],variant*.12)+.54*osc(f*1.003,t,[1,.32,.16,.09,.08],.4)
        a=env(t,.10,.28,.8,gate,release)
    elif name=='brass':
        y=0
        for k in range(1,9):
            if k*f<SR*.45:y=y+np.sin(TAU*k*f*t+variant*.05)/k*np.exp(-t*(k-1)/1.1)
        y=np.tanh(y*.80);a=env(t,.007,.11,.44,gate,release)
    elif name=='arp':
        p=TAU*f*t
        y=.8*np.sin(p)+.37*np.sin(2*p+.4*np.sin(3*p))+.19*np.sin(3*p)*np.exp(-t/.05)
        a=env(t,.004,.075,.22,gate,release)
    else:raise ValueError(name)
    return (y*a).astype(np.float32)
class Song:
    def __init__(self,bpm,bars=24):
        self.bpm=bpm;self.sec=60/bpm;self.bars=bars;self.N=round(self.sec*4*bars*SR)
        self.stems={n:np.zeros((self.N,2),np.float32) for n in ('drums','bass','chords','lead','spark')}
        self.events=0;self.beats=[]
    def add(self,stem,beat,x,vol=.5,pan=0):
        i=int(round(beat*self.sec*SR))%self.N;x=np.asarray(x,np.float32)
        # equal-power stereo pan
        g=np.array([math.cos((pan+1)*math.pi/4),math.sin((pan+1)*math.pi/4)],np.float32)
        y=x[:,None]*g[None,:]*vol
        n=min(self.N-i,len(y));self.stems[stem][i:i+n]+=y[:n]
        if n<len(y):self.stems[stem][:len(y)-n]+=y[n:]
        self.events+=1
    def d(self,b,name,vol,pan=0):
        x=DRUMS[name][int(rng.integers(0,4))];self.add('drums',b,x,vol,pan)
    def n(self,stem,b,n,length,sound,vol,pan=0):
        self.add(stem,b,voice(sound,n,length*self.sec,int(n)%5),vol,pan)
    def chord(self,b,notes,length,sound,vol,wide=.65):
        for j,n in enumerate(notes):
            self.n('chords',b,n,length,sound,vol/(len(notes)**.54),(-wide+2*wide*j/max(1,len(notes)-1)))
    def finish(self,name,title):
        N=self.N
        # Slight pumping synced exactly to the circular dance beat.
        beat=(np.arange(N)/SR/self.sec)%1
        duck=(.72+.28*(1-np.exp(-beat/.12))).astype(np.float32)
        self.stems['bass']*=duck[:,None];self.stems['chords']*=duck[:,None]
        # Stereo tempo-synced delays and short early reflections. Wrap tails into loop.
        for stem,g,offsets in [('lead',.15,[.375,.75,1.125]),('chords',.13,[.068,.111,.157]),('spark',.10,[.12,.375,.63])]:
            raw=self.stems[stem].copy()
            for j,d in enumerate(offsets):
                self.stems[stem]+=np.roll(raw[:,::-1] if j%2==0 else raw,int(d*self.sec*SR),axis=0)*(g*(.58**j))
        mix=(self.stems['drums']*.84+self.stems['bass']*.87+self.stems['chords']*.87+self.stems['lead']*.92+self.stems['spark'])
        # Mild saturation controls transients, preserving attack. Trim DC per circular buffer.
        mix-=np.mean(mix,axis=0);mix=np.tanh(mix*1.12)
        # Target useful game-mix level before encoding. Leave explicit true-peak headroom.
        rms=float(np.sqrt(np.mean(mix**2)))
        scale=min(.195/max(rms,1e-9),.80/max(float(np.max(np.abs(mix))),1e-8))
        mix*=scale
        peak=float(np.max(np.abs(mix)))
        pcm=np.int16(np.clip(mix*32767,-32767,32767));wav=ROOT/(name+'.wav');mp3=ROOT/(name+'.mp3')
        with wave.open(str(wav),'wb') as w:w.setparams((2,2,SR,N,'NONE','not compressed'));w.writeframes(pcm.tobytes())
        # -write_xing stores gapless encoder delay/padding metadata understood by modern decoders.
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(wav),'-c:a','libmp3lame','-q:a','3','-write_xing','1','-metadata','title='+title,'-metadata','artist=Dzien w Trojce (oryginalna muzyka gry)',str(mp3)],check=True)
        return {'file':str(mp3),'title':title,'bpm':self.bpm,'seconds':round(N/SR,4),'events':self.events,'mix_rms_dbfs':round(20*np.log10(float(np.sqrt(np.mean(mix**2)))),2),'mix_peak_dbfs':round(20*np.log10(peak),2),'bytes':mp3.stat().st_size,'seam_samples_delta':float(np.max(np.abs(mix[0]-mix[-1])))}
# Three original four-on-floor compositions with distinct harmonic/rhythmic material.
def house_drums(s,b,part,style):
    # no duplicated bars verbatim; change open hat rhythm and short turnaround fills
    for j in range(4):
        s.d(b+j,'kick',.84 if style!='electro' else .94)
        s.d(b+j+.50,'open',.19+(.04 if j==3 else 0),.32 if j%2 else -.32)
        s.d(b+j+.25,'hat',.07+(.025 if (j+part)%3==0 else 0),-.35)
        if part>=1:s.d(b+j+.75,'hat',.10,.37 if j%2==0 else -.28)
    for j in (1,3):s.d(b+j,'clap',.32,-.035 if j==1 else .05)
    if part>=1:s.d(b+2.75,'shaker',.15,.58)
def dance():
    s=Song(124)
    chords=[(47,[59,62,66,69]),(43,[55,59,62,69]),(50,[54,57,62,64]),(45,[57,61,64,69]),(40,[55,59,62,64]),(43,[55,59,62,66]),(47,[57,59,62,66]),(45,[57,62,64,69])]
    # New lead: short upward answer, syncopated rest, downward close.
    motifs=[
        [(0.5,74,.45),(1.25,76,.23),(1.75,78,.63),(3.0,73,.60)],
        [(0.25,71,.52),(1.25,74,.29),(2,76,.9),(3.5,74,.28)],
        [(0,78,.55),(0.85,76,.33),(1.5,74,.8),(2.75,69,.45),(3.5,73,.38)],
        [(0.5,76,.43),(1.25,73,.42),(2.25,71,.35),(2.75,73,.35),(3.25,69,.61)],
        [(0.25,71,.28),(0.75,76,.33),(1.5,79,.62),(3,74,.64)],
        [(0.5,74,.65),(1.5,78,.41),(2.5,81,.44),(3.25,78,.49)],
        [(0.25,76,.4),(1,74,.6),(2,73,.38),(2.65,71,.4),(3.4,74,.46)],
        [(0.25,73,.52),(1.25,76,.5),(2.5,69,.7)]]
    for bar in range(s.bars):
        b=bar*4;k=bar%8;part=bar//8;root,chord=chords[k]
        house_drums(s,b,part,'pop')
        if k==0:s.d(b,'crash',.14,.2)
        for j in (.5,1.5,2.5,3.5):
            n=root+(12 if j==3.5 and k in (0,3,7) else 0)
            s.n('bass',b+j,n,.34,'bass',.39)
        for j,l in ((.25,.42),(1.25,.46),(2.75,.48)):
            s.chord(b+j,[n+12 for n in chord],l,'pluck',.22,.72)
        s.chord(b,chord,3.65,'pad',(.13,.21,.17)[part],.55)
        if part==0 and k in (0,2,4,6):s.n('spark',b+3.0,chord[3]+12,.35,'bell',.1,.65)
        if part!=1 or k>=4:
            for j,n,l in motifs[k]:
                s.n('lead',b+j,n,l,'lead',.24 if part==2 else .21,.03)
                if part==2 and j<1:s.n('spark',b+j,n+12,min(.29,l),'bell',.10,.38)
        else:
            for j,n in zip([.0,.75,1.5,2.25,3.25],[chord[0],chord[2],chord[1],chord[3],chord[2]+12]):
                s.n('spark',b+j,n+12,.21,'bell',.15, -.4 if j%1 else .45)
        if k==7:
            for j,v in ((3.25,.16),(3.5,.20),(3.75,.23)):
                s.d(b+j,'tom',v,(j-3.5)*2)
    return s.finish('polnocny-blysk','Północny błysk')
def disco():
    s=Song(116)
    chords=[(45,[57,60,64,67,71]),(50,[54,57,60,64]),(43,[55,59,62,64,69]),(48,[55,59,60,64,67]),(41,[53,57,60,64,67]),(43,[55,59,62,65,69]),(45,[57,60,64,67,71]),(40,[56,59,62,64])]
    hooks=[[(.25,76,.32),(.75,79,.26),(1.5,81,.49),(2.75,72,.25),(3.25,74,.28)],
           [(0,78,.45),(1.25,74,.3),(2,76,.36),(3,69,.54)],
           [(0.25,71,.24),(.75,74,.32),(1.75,76,.43),(2.5,79,.55)],
           [(0,76,.45),(.75,72,.38),(1.5,71,.37),(2.5,67,.77)],
           [(0.35,69,.25),(.85,72,.29),(1.5,76,.33),(2.25,77,.61)],
           [(0.25,74,.42),(1.25,77,.36),(2,79,.3),(3.0,77,.6)],
           [(0.25,76,.4),(1,72,.32),(1.75,81,.54),(2.75,76,.4),(3.5,72,.31)],
           [(0.35,71,.45),(1.25,68,.4),(2.25,74,.35),(3.25,71,.4)]]
    for bar in range(24):
        b=bar*4;k=bar%8;part=bar//8;root,chord=chords[k]
        for j in range(4):
            s.d(b+j,'kick',.72)
            s.d(b+j+.5,'open',.175,.32)
            s.d(b+j+.25,'shaker',.09,-.46)
            s.d(b+j+.79,'hat',.075,.45)
        for j in (1,3):s.d(b+j,'clap',.29,-.06)
        if k%2:s.d(b+1.75,'rim',.19,-.32)
        s.d(b+3.5,'rim',.12,.37)
        # Funky step-and-octave movement, dynamically accented and slightly swung.
        fifth=root+7
        riff=[(0,root,.49,.43),(.79,root+12,.17,.24),(1.25,fifth,.32,.32),(1.79,root,.16,.29),(2.22,root+12,.36,.33),(2.79,root+7,.21,.28),(3.28,root,.24,.31),(3.79,chords[(k+1)%8][0],.17,.23)]
        for j,n,l,v in riff:s.n('bass',b+j,n,l,'funkbass',v)
        for j,l in ((.5,.22),(1.28,.19),(2.5,.22),(3.29,.19)):s.chord(b+j,chord,l,'chop',.27,.75)
        if part==1:s.chord(b,[n+12 for n in chord[:4]],3.5,'keys',.17,.59)
        s.chord(b,[chord[0],chord[2],chord[-1]],1.15,'keys',.16,.52)
        if part!=1 or k>=4:
            for j,n,l in hooks[k]:
                s.n('lead',b+j,n,l,'brass' if part==2 else 'keys',.20,.12)
        else:
            for j,n,l in hooks[(k+3)%8]:
                s.n('lead',b+j,n-12,l,'keys',.16,-.16)
        if k in (3,7):
            for j,n in zip((2.5,2.79,3.28,3.79),[chord[3]+12,chord[2]+12,chord[1]+12,chord[0]+12]):
                s.n('spark',b+j,n,.17,'bell',.095,-.47 if j>3 else .4)
    return s.finish('korytarz-disco','Korytarz disco')
def electro():
    s=Song(132)
    chords=[(48,[60,63,67,72]),(44,[56,60,63,67]),(41,[53,56,60,67]),(46,[58,62,65,70]),(48,[60,63,65,72]),(43,[55,58,62,65]),(44,[56,60,63,68]),(46,[58,62,65,72])]
    hooks=[
        [(0,72,.5),(0.75,75,.38),(1.5,79,.65),(2.75,77,.42),(3.3,75,.35)],
        [(.25,72,.39),(1,68,.31),(1.5,72,.36),(2.5,75,.58),(3.5,77,.26)],
        [(0,77,.58),(1,80,.38),(1.75,72,.45),(2.75,75,.45),(3.3,72,.32)],
        [(.25,74,.44),(1,70,.36),(1.75,77,.62),(3.0,74,.58)],
        [(0,84,.42),(.75,79,.41),(1.5,75,.72),(2.9,77,.37),(3.5,79,.29)],
        [(0.25,74,.43),(1,77,.36),(1.75,79,.55),(2.9,74,.55)],
        [(.25,75,.41),(1.25,80,.47),(2.25,77,.37),(3.0,75,.6)],
        [(.25,74,.46),(1,77,.45),(1.75,72,.59),(2.75,70,.30),(3.5,74,.29)]]
    for bar in range(24):
        b=bar*4;k=bar%8;part=bar//8;root,ch=chords[k]
        house_drums(s,b,part,'electro')
        if k==0:s.d(b,'crash',.17,.28)
        for j in range(8):
            # bass alternates between an offset sustained step and a brief octave pickup
            beat=b+j*.5+.15;n=root+(12 if j in (3,7) and k%2==0 else 0)
            s.n('bass',beat,n,.28,'sub' if part!=1 else 'bass',.36)
        for j in range(8):
            n=ch[[0,2,1,3,2,3,1,2][j]]+12+(12 if (j==5 and k%2 and part==2) else 0)
            s.n('spark',b+j*.5+.25,n,.20,'arp',.092 if part==0 else .13, -.36 if j%2 else .36)
        s.chord(b,ch,3.7,'pad',.19 if part==0 else .24,.70)
        if part!=1 or k>=4:
            for j,n,l in hooks[k]:
                s.n('lead',b+j,n,l,'lead',.24,.03)
                if part==2:s.n('lead',b+j,n-12,l,'pluck',.105,-.30)
        else:
            for j,n in zip([0,.5,1.0,1.75,2.25,3.25],[ch[0]+24,ch[2]+12,ch[1]+12,ch[3]+12,ch[2]+12,ch[0]+24]):
                s.n('lead',b+j,n,.22,'bell',.19,-.24 if j<2 else .25)
        if k==7:
            for j,v in ((3.0,.11),(3.25,.15),(3.5,.19),(3.75,.26)):s.d(b+j,'tom',v,-.30+(j-3)*.65)
            s.d(b+3.88,'shaker',.18,.32)
    return s.finish('trojka-odlicza','Trójka odlicza')
meta=[dance(),disco(),electro()]
(ROOT/'tracks.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False))
print(json.dumps(meta,indent=2,ensure_ascii=False))
