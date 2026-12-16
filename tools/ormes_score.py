"""Two original 120 bpm cues. No song, speech service or external samples.
Use the local CC0 ambiences described in town/SOURCES.md for the Foley stem.
"""
from pathlib import Path
from functools import lru_cache
import os
import subprocess
import numpy as np

SR = 48000
T = np.pi * 2
ROOT = Path(__file__).resolve().parent.parent
OUT = Path(os.environ.get('OUT', 'stills')).resolve()
FF = os.environ.get('FFMPEG', 'ffmpeg')

def hz(note):
    return 440 * 2 ** ((note - 69) / 12)

def time(length):
    return np.arange(round(length * SR), dtype=np.float32) / SR

def edge(t, attack, release):
    return np.minimum(1, t / attack) * np.minimum(1, (t[-1] - t) / release)

@lru_cache(None)
def sample(name):
    f = ROOT / ('town' if name in ('cup','kettle','sparrows','tyres','dining','spout','pour','tiles') else 'dayou') / 'audio' / name
    path = f.with_suffix('.wav' if name.startswith(('stone','wood')) else '.mp3')
    raw = subprocess.check_output([FF,'-v','error','-i',str(path),'-ar',str(SR),'-ac','2','-f','f32le','pipe:1'])
    return np.frombuffer(raw, '<f4').reshape(-1,2)

class Cue:
    def __init__(self, seconds):
        self.duration = seconds
        self.bus = np.zeros((SR*seconds, 2), np.float32)
        self.send = np.zeros_like(self.bus)
        self.foley = np.zeros_like(self.bus)
        self.rng = np.random.default_rng(611+seconds)

    def put(self, at, a, level, pan=0, wet=.21, fx=False):
        i = int(round(at * SR))
        if i < 0:
            a = a[-i:]
            i = 0
        n = min(len(self.bus)-i,len(a))
        if n <= 0: return
        a = a[:n]
        s = a[:,None] if a.ndim==1 else a
        sig = s * level * np.sqrt(np.array([1-pan,1+pan], np.float32))
        target = self.foley if fx else self.bus
        target[i:i+n] += sig
        self.send[i:i+n] += sig * wet

    def place(self, name, at, duration, rms, pan=0, fade=.4, start=0):
        a = sample(name)[int(start*SR):int((start+duration)*SR)].copy()
        if len(a) < 10: raise ValueError(name)
        t = time(len(a) / SR)
        env = edge(t, min(fade,duration*.19), min(fade,duration*.26))
        self.put(at, a*env[:,None], rms/(np.mean(a*a)**.5+1e-6), pan, .08, True)

    def band(self, size, lo, hi):
        # Smoothed band edges keep the short brush and wood attacks natural.
        n = self.rng.standard_normal(size).astype('f')
        f = np.fft.rfftfreq(size,1/SR).astype('f')
        w = (1-np.exp(-(f/lo)**2))*np.exp(-(f/hi)**2)
        a = np.fft.irfft(np.fft.rfft(n)*w, n=size)
        return a/(np.std(a)+1e-6)

    def strike(self, at, note, level=.1, pan=0, length=1.8, soft=False):
        t = time(length)
        f = hz(note)
        base = T*f*(t+.00021*(1-np.exp(-56*t)))
        # Paired slightly detuned strings, bridge inharmonicity and pick noise.
        a = np.zeros_like(t)
        for j,amp in enumerate([1,.4,.25,.13,.16,.06,.049,.032,.023,.016],1):
            b = base*j*(1+j*j*.000047)
            d = np.exp(-(1.79+j*(1.25 if soft else .49))*t)
            a += amp*d*(.61*np.sin(b+.09*j)+.39*np.sin(b*1.0024+.2*j))
        a += self.band(len(t),1450,5400)*.104*np.exp(-155*t)
        self.put(at, a*edge(t,.009 if soft else .0018,.17), level, pan,.38)

    def strings(self, at, notes, leng, level, attack=.41):
        t = time(leng)
        for k,p in enumerate(notes):
            f = hz(p)
            for side in (-1,1):
                u = self.rng.uniform(0,T)
                phase = T*f*t*(1+side*.0024) +.133*np.sin(T*4.71*t+u)+u
                vib = .84+.12*np.sin(t*3.36+u)+.04*np.sin(6*t+u)
                a = (np.sin(phase)+.26*np.sin(2*phase)+.137*np.sin(phase*3)+.066*np.sin(phase*5))
                self.put(at+.028*k,a*edge(t,attack,.784)*vib,level,side*.62,.31)

    def reed(self, at, note, leng, level=.083, bend=-.6):
        t = time(leng+.23)
        v = np.clip((t-.1)*4,0,1)
        f = hz(note)
        freq = f*2**((bend*np.exp(-25*t)+v*.093*np.sin(T*5.26*t))/12)
        p = T * np.cumsum(freq, dtype=np.float64)/SR
        a = np.sin(p)+.195*np.sin(2*p+.12)+.102*np.sin(3*p)+.046*np.sin(4*p+.61)
        air = self.band(len(t),1450,4620)*(.033+.095*np.exp(-14*t))
        a = (a+air)*(.9+.093*np.sin(T*t*4.92)) * edge(t,.083,.265)
        self.put(at,a,level,.09,.52)

    def bass(self, at, note, leng, lvl=.174):
        t = time(leng)
        p = T*hz(note)*t
        a = np.sin(p)+.25*np.sin(2*p)+.12*np.sin(3*p)+.041*np.sin(5*p)
        a *= edge(t,.017,.14)*(.59+.41*np.exp(-3.71*t))
        self.put(at,a,lvl,0,.03)

    def drum(self, at, lvl, tone=52, pan=0, large=False):
        t = time(1.28 if large else .61)
        p = T*(tone*t+2.38*(1-np.exp(-39*t))+.58*(1-np.exp(-8*t)))
        a = (np.sin(p)+.32*np.sin(1.51*p)+.17*np.sin(2.03*p))*np.exp((-4.53 if large else -9.65)*t)
        a += .168*self.band(len(t),330,1920)*np.exp(-68*t)
        self.put(at,np.tanh(a*1.55)*edge(t,.001,.13),lvl,pan,.21 if large else .058)

    def tick(self, at, lvl, pan, kind='wood'):
        t = time(.37)
        if kind=='wood':
            a = (.5*np.sin(1062*T*t)+.29*np.sin(1450*T*t)+.51*self.band(len(t),964,3211))*np.exp(-48*t)
        elif kind=='silk':
            a = self.band(len(t),7582,10920)*np.exp(-43*t)
        else:
            a = self.band(len(t),1140,7132)*np.exp(-19*t)+2.1*np.sin(217*T*t)*np.exp(-29*t)
            for delay in (354,829,1108): a[delay:] += .211*a[:-delay]
        self.put(at, a*edge(t,.0018,.04),lvl,pan,.19)

    def sweep(self, at, length=.85, lvl=.045):
        t = time(length+.53)
        a = self.band(len(t),380,1900)*.55+self.band(len(t),3300,7500)*.16
        env = np.where(t<length,(t/length)**2.4,np.exp(-10*(t-length)))
        self.put(at-length,a*env,lvl,.13,.48)

    def chord(self, at, key, intensity, fast=False):
        root,chord = chords[key]
        self.strings(at-.14,chord,2.76,.021*intensity)
        self.bass(at,root,.88 if fast else 1.87,.17*intensity)
        if fast:
            self.bass(at+1,root+12,.44,.097*intensity)
            self.bass(at+1.5,root,.42,.151*intensity)
        pattern=[0,2,1,3,2,1,3,2] if fast else [0,1,2,3]
        for j,i in enumerate(pattern):
            self.strike(at+j*(.25 if fast else .5)+self.rng.uniform(-.006,.006),chord[i]+12,
                intensity*(.071 if not j%2 else .041),-.36+.18*i,1.61,True)

    def sustain(self, t, sub, notes):
        self.drum(t,.35,43,large=True)
        self.bass(t,sub,self.duration-t-.14,.149)
        self.strings(t-.15,notes,self.duration-t,.035)
        for j,q in enumerate(notes+[notes[-1]+12]): self.strike(t+.062*j,q+12,.118,-.32+.15*j,3.51)

    def export(self, name):
        # Early stereo reflections with gradually darker repeats.
        room = self.send.copy()
        for i,delay in enumerate([.071,.103,.157,.233,.376,.451,.564,.735,.897,1.124,1.479,1.795]):
            d = int(delay*SR)
            room[1:]=.47*room[1:]+.53*room[:-1]
            self.bus[d:] += room[:-d,::-1 if i%2 else 1]*(.43*np.exp(-delay*1.47))
        signal = self.bus+self.foley*(.65 if name=="city" else .57)
        signal *= edge(time(self.duration),.027,.987)[:,None]
        mix = np.tanh(signal*1.52)
        mix *= .825 / np.max(np.abs(mix))
        assert np.isfinite(mix).all()
        result = OUT / (name+'-master.wav')
        subprocess.run([FF,'-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0',
           '-af','highpass=f=30,alimiter=limit=0.845:attack=5:release=90:level=0:latency=1',
           '-c:a','pcm_s24le',str(result)],input=mix.astype('<f4').tobytes(),check=True)
        print(name,result,20*np.log10(np.mean(mix*mix)**.5),'dB RMS',flush=True)

chords={
 'B':(35,[47,54,59,62]),'G':(31,[50,55,59,62]),'D':(38,[50,54,57,64]),
 'A':(33,[45,52,57,62]),'E':(40,[47,52,55,62]),'F':(42,[49,54,57,64])
}

def city():
    c = Cue(64)
    for i,key in enumerate('DAGD'+'BGDA'+'GEBA'+'BGDA'+'DEGA'+'BGDA'+'GBDA'+'EG'):
        t = i*2
        if t<4:
            c.strings(t,[50,57,62,64],3.3,.018)
            continue
        energy = .78 if t<12 else .58 if 12<=t<18 or 24<=t<26 else 1.13 if 40<=t<52 else .83
        c.chord(t,key,energy,40<=t<52)
        if 4<=t<12 or 18<=t<24 or 26<=t<32 or 36<=t<52:
            c.drum(t,.23*energy)
            c.drum(t+1.255,.142*energy,74,.13)
            c.tick(t+.5,.071*energy,-.15)
            c.tick(t+1.5,.049*energy,.21)
            for j in range(4): c.tick(t+.25+.5*j,.019*energy,(-1)**j*.43,'silk')
        if 40<=t<52:
            c.drum(t+1,.222,54)
            c.tick(t+1,.034,.09,'clap')
    for t,n in [(0,62),(.5,69),(.88,71),(1.5,74),(2.25,69),(3.01,66),(12.11,71),(12.45,69),(13,66),(14.25,62),(16.54,69),(24.16,71),(25.05,66),(26,74),(32,74),(32.75,76),(33.07,78),(34.58,74),(35.1,71),(36.16,69),(52.02,66),(53.1,69),(54,71),(55.5,76),(56.24,74),(57.53,69)]:
        c.strike(t,n,.12,-.12,2.59)
    for t,n,d in [(3.95,74,1.28),(5.39,76,.48),(6,78,.58),(6.71,76,.24),(7,74,1.12),(8.5,71,.72),(9.39,69,.48),(10,66,1.31),
                  (17.94,74,.76),(18.81,76,.19),(19,78,1.22),(20.44,81,.48),(21,78,.93),(22,76,.41),(22.5,74,1.17),
                  (26.28,78,.52),(27,76,.38),(27.5,74,.55),(28.08,71,1.15),(29.49,69,.53),(30.17,74,1.28),
                  (37.81,71,.89),(39,74,.78),(40,76,1.01),(41.21,78,.73),(42,81,1.43),(43.51,78,.44),(44,76,.78),(45,74,.82),
                  (46,71,.73),(46.92,74,1),(48,78,1.22),(49.38,76,.52),(50,74,1.71),(59.04,69,.84),(60,74,2.46)]:
        c.reed(t,n,d,.081 if t<40 else .105)
    for t in (0,4,12,18,24,26,35,41,48,52,56,59):
        if t: c.sweep(t,1.18,.038)
        c.drum(t,.213 if t not in (26,48,59) else .36,46,large=True)
    c.sustain(60,38,[50,57,64,66])
    for name,t,d,rms,pan in [
      ('river',0,4.8,.035,-.17),('sparrows',.24,4.12,.025,.32),('traffic',3.81,4.58,.03,.19),('market',7.45,4.8,.032,-.18),
      ('dining',11.86,5.78,.031,.06),('pour',14.21,2.47,.031,.22),('cup',16.49,.97,.038,-.14),
      ('market',17.43,5.3,.036,.16),('kettle',19.6,2.21,.02,.2),('tyres',21.67,2.63,.022,-.4),('river',23.58,8.76,.026,.17),
      ('spout',31.9,3.39,.027,-.13),('river',34.49,6.31,.038,-.12),('sparrows',36.03,4.94,.015,.24),
      ('tyres',44.02,3.26,.027,-.28),('spout',46.23,4.09,.023,.33),('river',51.64,8.68,.037,-.04),('garden',58.27,5.7,.036,.14)]:
        c.place(name,t,d,rms,pan,.056 if name=='cup' else .39)
    c.export('city')

def ai():
    c = Cue(50)
    for i,key in enumerate('BBGA'+'BFGD'+'EGBB'+'GDAB'+'EA'+'BGDA'+'GE'):
        t = i*2
        if t==34: continue
        fast = 6<=t<20 or 24<=t<32 or t>=36
        c.chord(t,key,.88 if t<36 else 1.23,fast)
        c.drum(t,.308,49)
        if fast:
            for k in [.5,1.5]:c.tick(t+k,.047,.06,'clap')
            for j in range(8): c.tick(t+j*.25,.022 if j%2 else .012,(-1)**j*.35,'silk')
            for k in [1,1.75]:c.drum(t+k,.19 if k==1 else .129,58)
        else:
            c.tick(t+.5,.086,.14)
            c.drum(t+1.25,.14,78)
            c.tick(t+1.5,.094,-.26)
    # A higher ostinato and paired floor drums answer the on-screen reveal.
    for i,key in enumerate('BGDAGE'):
        t = 36+2*i
        root,notes = chords[key]
        for j in range(8):
            m = [0,2,1,3,2,1,3,2][j]
            c.strike(t+.125+j*.25,notes[m]+12,.055 if j%2 else .094,(-1)**j*.48,.56)
        c.drum(t+.755,.164,76,-.18)
        c.drum(t+1.5,.212,63,.18)
        c.strings(t, [notes[1]+12,notes[3]+12], 2.43,.024,.174)
    for j in range(8):
        c.drum(35+j*.125,.047+.02*j,88+j*6, .12*(-1)**j)
    for t in (0,3,6,12,16,20,24,28,32,36,38,40,43,46):
        c.drum(t,.36,43,large=True)
        if t:c.sweep(t,.66 if t<34 else 1.08,.054)
    for j in range(28):
        c.tick(6+.042*j,.079-.001*j,(j%7-3)*.15)
    for j in range(26):c.tick(20+j*.052,.067,(j-13)/18)
    for j,n in enumerate([78,76,74,71,69]):
        c.strike(25.11+j*.38,n,.179,-.35+.14*j,1.17)
        c.drum(25.11+j*.38,.135,110-j*9)
    for j in range(7):
        c.place('stone'+('L' if j%2 else 'R')+str(1+j%3),32.04+j*.491,.55,.044,(-1)**j*.22,.017)
    for t,n in [(0,71),(.37,74),(.74,76),(1.46,69),(2,71),(3.05,78),(3.75,76),(4.03,74),(5.28,69),(8,78),(8.25,76),(9,74),(9.75,71),(10,74),(11.43,78),(12,81),(13,78),(13.5,74),(14.25,76),(15.18,74),(16,71),(16.5,69),(17,74),(18,76),(19.22,78),(28.19,66),(29.48,71),(30.49,74),(31.23,78)]:
        c.strike(t,n,.126,-.06,1.9)
    for t,n,d in [(35.94,78,.84),(36.98,81,.61),(37.71,83,.98),(38.99,81,.51),(39.5,78,.41),(40,81,1.31),(41.49,78,.48),(42,76,.88),(43,74,1.4),(44.62,71,.38),(45,69,.96),(46,74,2.94)]:
        c.reed(t,n,d,.105,-1.19)
    c.place('river',0,5.9,.035,-.13)
    c.place('river',31.53,6.37,.047,.14)
    c.place('dining',37.96,2.06,.038,-.03)
    c.place('spout',40.03,2.92,.026,-.14)
    c.place('river',42.9,7.1,.036,.17)
    c.sustain(48,38,[50,54,57,62])
    c.export('ai')

if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    ai()
    city()

