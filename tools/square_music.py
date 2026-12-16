"""Original 96 bpm exercise cue for the suitcase speaker in Hongjun Square.
Procedural membrane, woodblock, struck brass, a plucked string and a breathy
lead. No recordings, quoted tunes or third-party instruments are used.
"""
import argparse
from pathlib import Path
import subprocess
import numpy as np

RATE = 32000
beat = 60/96
dt = 1/RATE
n = int(beat*RATE*32)
bus = np.zeros(n)
r = np.random.default_rng(52152)
tau = np.pi*2


def place(t, y):
    j = int(round(t*beat*RATE))
    ix = (np.arange(len(y))+j) % n
    bus[ix] += y


def pitched(at, f, length, amp, reed=False):
    seconds = length*beat
    t = np.arange(0,seconds+.41,dt)
    v = np.maximum(0,t-seconds)
    loose = r.uniform(.9987,1.0013)
    vibrato = .031*np.sin(t*tau*5.12)*np.minimum(1,t*3.1)
    if reed:
        phase = tau*f*loose*(t-.0014*(1-np.exp(-t*51)))+vibrato
        x = np.sin(phase)+.31*np.sin(phase*2+.41)+.123*np.sin(phase*3+.54)+.044*np.sin(phase*5)
        attack = .034+.017*r.random()
        env = (1.-np.exp(-t/attack))*(.74+.26*np.exp(-t*7.))
        air = np.convolve(r.normal(0,1,len(t)), [1,2,1], 'same')
        x = x+.016*air+.033*np.exp(-t*25)*air
        env *= 1+.042*np.sin(t*tau*5.43+1.2)
    else:
        x = np.zeros_like(t)
        for i in [1,2,3,4,5,7,9]:
            p = tau*(f*loose*i+.011*i**3)*t
            x += np.sin(p+.19*i)*np.exp(-t*(3.8+1.71*i))/i**.944
        env = 1-np.exp(-t*471)
        x += .09*np.exp(-t*229)*r.normal(0,1,len(t))
    place(at,amp*env*x*np.exp(-v*22))


def drum(at,amp,pitch=1.):
    t=np.arange(0,.507,dt)
    x=np.zeros_like(t)
    for f,ratio,decay in [(109,1,14),(168,.63,19),(227,.21,26),(391,.27,29),(548,.12,32)]:
        phase=tau*f*pitch*(t+.009*(1-np.exp(-t*64)))
        x+=ratio*np.sin(phase)*np.exp(-t*decay)
    x+=.29*np.exp(-t*198)*r.normal(0,1,len(t))
    place(at,x*amp*(1-np.exp(-t*1250)))


def ring(at,amp,wood=False):
    t=np.arange(0,.273 if wood else 2.62,dt)
    partials=([1,1.64,2.814,4.109,5.97] if wood else
              [1,1.056,1.49,1.672,1.705,2.337,2.481,3.41,4.693,5.14,6.01,7.41,8.94])
    x=np.zeros_like(t)
    for i,h in enumerate(partials):
        freq=h*(804 if wood else 288)*r.uniform(.995,1.005)
        decay=46+7*i if wood else 2.36+.47*i
        x+=np.sin(tau*freq*(t+.0027*np.exp(-15*t))+i*.15)*np.exp(-t*decay)/h**.76
    x+=r.normal(0,.13,len(t))*np.exp(-t*(184 if wood else 30))
    place(at,x*amp*(1-np.exp(-t*(1807 if wood else 391))))


for j in range(32):
    drum(j,[.78,.28,.49,.31][j%4],1 if not j%2 else 1.17)
    if j%4==0:ring(j+.014,.149)
    if j%2:ring(j-.006,.173,True)
    if j%4 in [0,2,3]:ring(j+.514+r.normal(0,.005),.104,True)
    if j%8==7:
        drum(j+.484,.236,1.31)
        drum(j+.741,.202,1.42)
        ring(j+.773,.146,True)
    if j%2==0:
        f=[.5,.75,.5,.75,.561231,.66742,.5,.75][(j//2)%8]*293.665
        pitched(j+.013,f,.97,.401)
        pitched(j+.506,f*2,.53,.216)
        pitched(j+1.326,f*1.5,.46,.158)


# Three answering phrases and a short space for the drum pickup.
for bar,notes in enumerate([
    [(0,0,.67),(.75,2,.22),(1,4,1.33),(2.52,7,.441),(3,4,.83)],
    [(0,2,1.41),(1.55,0,.27),(2,-3,.4),(2.48,0,1.3)],
    [(0,4,.47),(.5,7,.357),(1,9,.913),(2.24,7,.26),(2.502,9,.312),(3,12,.812)],
    [(0,9,.707),(.743,7,.284),(1,4,.847),(2,2,1.37)],
    [(0,0,.62),(.68,4,.282),(1,2,.812),(2,0,.429),(2.5,-3,.374),(3,-5,.748)],
    [(0,0,1.368),(1.51,2,.345),(2,4,.557),(2.753,7,.853)],
    [(0,9,.309),(.365,7,.439),(1,4,1.219),(2.38,2,.511),(3,0,.368),(3.524,2,.324)],
    [(0,0,1.776)]
]):
    for at,key,l in notes:
        f=293.665*2**(key/12)
        pitched(4*bar+at+r.normal(0,.008),f,l,.26 if bar in [0,1,4] else .228,True)
        if at%1==0:pitched(4*bar+at+.018,f,l,.216)


def main():
    p=argparse.ArgumentParser()
    p.add_argument('ffmpeg')
    args=p.parse_args()
    out=Path(__file__).resolve().parents[1]/'town'/'audio'/'morning.mp3'
    # A small loudspeaker rolls off sharply at either end.
    hz=np.maximum(.001,np.fft.rfftfreq(n,1/RATE))
    shape=1/np.sqrt((1+(118/hz)**6)*(1+(hz/5900)**8))
    shape*=1+.34*np.exp(-((hz-593)/318)**2)
    y=np.fft.irfft(np.fft.rfft(bus)*shape,n)
    y+=.133*np.roll(y,1726)+.097*np.roll(y,2303)+.071*np.roll(y,3571)
    y=np.tanh(y*1.24)
    y*=.114/np.sqrt(np.mean(y*y))
    assert np.all(np.isfinite(y)) and np.abs(y).max()<.98
    print(len(y)/RATE,'seconds, peak',np.abs(y).max())
    cmd=[args.ffmpeg,'-nostdin','-y','-v','error','-f','f32le','-ar',str(RATE),'-ac','1',
         '-i','pipe:0','-c:a','libmp3lame','-b:a','96k','-map_metadata','-1',str(out)]
    subprocess.run(cmd,input=y.astype('<f4').tobytes(),check=True)


if __name__=='__main__':
    main()

