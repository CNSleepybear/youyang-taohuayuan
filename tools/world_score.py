"""An original 18-bar cue, synced to the Youyang international cut at 120 bpm."""
from ormes_score import Cue, OUT, T, SR, np, time, edge, hz

def overtone(c, t, root, vol, length, pan):
    # Soft hammered metal on the bridge and the last lanterns.
    u=time(length)
    a=np.zeros_like(u)
    for i, ratio in enumerate((1,2.012,2.996,4.143,5.88)):
        a+=np.sin(u*T*hz(root)*ratio)*np.exp(-u*(1.85+i*.58))/(1+i)
    c.put(t, a*edge(u,.003,.21),vol,pan,.55)

def roll(c, t, base, n, last):
    for j in range(n):
        c.drum(t+j*.125,last*(.23+.77*j/n),base+3*j,.32*(-1)**j)

def compose():
    c=Cue(36)
    # Wide, low drums for the gate. Leave space for the photographic cut.
    for t,n,v in [(0,71,.18),(.38,74,.12),(.75,78,.15),(1.52,76,.13),(2,74,.177),
                  (2.52,69,.14),(3,71,.21),(3.74,62,.091),(4.1,74,.105),(5.05,69,.11)]:
        c.strike(t,n,v,-.18 if n%2 else .24,2.2)
    c.strings(0,[47,54,59,62],4.18,.03,.16)
    c.bass(.02,35,1.97); c.bass(2,31,1.88)
    for t in [.75,1.53,2.77,3.28]: c.drum(t,.18,79,.21)
    roll(c,1.5,80,4,.18)
    c.place('spout',.05,1.79,.027,-.31)
    c.place('river',1.64,7.96,.037,.18)
    c.tick(4,.139,.14,'clap'); c.tick(4.08,.123,-.1)
    overtone(c,4,78,.081,2.25,.23)
    # The line render comes into focus on a rising sequence of wooden taps.
    for j in range(16):
        c.tick(5.35+j*.061,.042+.002*j,(j-8)*.072)
    for bar,key in enumerate('BGDAGB'+'EDA'+'GBDA'):
        t=6+bar*2
        if t in (20,22): continue
        big=t>=24
        c.chord(t,key,1.14 if big else .86,True)
        c.drum(t,.31,49)
        for off,n,l in [(.75,73,.161),(1,51,.236),(1.75,68,.18)]:
            c.drum(t+off,l,n,.15 if off==.75 else -.1)
        for off in [.5,1.5]:
            c.tick(t+off,.062 if big else .045,.02,'clap')
            if big:c.drum(t+off,.141,109,-.18)
        for j in range(8): c.tick(t+j*.25,.033 if j%2 else .013,(-1)**j*.44,'silk')
    for t in (0,2,6,8,10,12,16,19,22,24,26,28,30):
        c.drum(t,.333 if t!=22 else .187,44,large=True)
        if t:c.sweep(t,.69 if t in [6,8,12,19] else 1.05,.047)
    for t,n,d in [(6.03,71,.72),(6.83,74,.51),(7.49,76,.38),(8,78,1.07),(9.18,76,.47),
                  (9.77,74,.74),(10.65,69,.32),(11,71,.85),(12,66,.75),(13,69,1),(14,71,1.55)]:
        c.reed(t,n,d,.077,-.9)
    c.place('tyres',9.84,1.17,.031,-.32)
    c.place('sparrows',10,2.3,.031,.33)
    c.place('pour',11.65,1.9,.053,-.31)
    c.place('cup',12.95,.76,.081,.23,.032)
    c.place('dining',13.26,2.42,.044,.12)
    c.place('spout',15,1.19,.044,.05)
    for j,n in enumerate([64,66,71,74,76,78,83,86]):
        overtone(c,16+.25*j,n,.113,1.12,-.42+.12*j)
    roll(c,18.5,100,4,.196)
    for j in range(4):
        c.place('stone'+('L' if j%2 else 'R')+str(1+j%3),19.08+.45*j,.48,.076,(-1)**j*.27,.019)
    # Stop the beat in the cavern, return on the opening to the lake.
    c.place('river',18.86,6.83,.061,.02)
    c.strings(20,[47,54,59,62],4.84,.025,.91)
    c.strike(20.23,78,.139,.1,3.18)
    c.reed(21,71,1.49,.081,-.85)
    c.strings(22.11,[57,62,66,71],2.66,.022,.34)
    c.bass(22,35,1.91,.18)
    roll(c,23,64,8,.207)
    c.place('garden',23.66,2.93,.037,.32)
    c.place('river',25.78,2.8,.039,-.23)
    c.sweep(26.76,.51,.039);c.sweep(27.54,.63,.054)
    c.place('spout',28.21,1.9,.042,.2)
    c.place('river',29.95,6,.039,.17)
    for t,n,d in [(24,78,.61),(24.72,81,.29),(25,83,1.16),(26.26,81,.42),(26.79,78,.71),
                  (27.55,76,.4),(28,74,.72),(28.78,76,.57),(29.47,78,.41),
                  (30,81,1.03),(31.13,78,.51),(31.75,76,.22),(32,74,2.87)]:
        c.reed(t,n,d,.102,-1.46)
    for t,ns in [(24,[55,59,62,66]),(26,[54,59,62,66]),(28,[54,57,62]),(30,[52,57,61,64])]:
        c.strings(t-.12,ns,2.93,.026,.23)
        for j,n in enumerate([0,1,2,1,0,1,2,1]):
            c.strike(t+j*.25+.125,ns[n]+12,.058 if j%2 else .088,.6*(-1)**j,1.18)
    roll(c,29.5,72,4,.193)
    c.sustain(32,38,[50,54,57,62])
    overtone(c,33.04,81,.112,2.8,.35)
    c.strike(33.55,74,.134,-.26,2.1)
    c.export('world')

if __name__=='__main__':
    OUT.mkdir(parents=True,exist_ok=True)
    compose()
