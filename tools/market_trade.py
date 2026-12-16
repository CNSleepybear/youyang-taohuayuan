"""Shopfronts on the embankment. In metres, drawn from the pavement.
Horizontal axes of the turned profiles are Blender X and Y (+Y into shop).
"""
from math import cos, sin, pi, tau, sqrt
from random import Random
from bijin_details import shapes, PAINT, METAL, BLACK, RUBBER, STEEL

WOOD, ENAMEL, BRUSHED = 10, 13, 56
ivory, rim, steel, tin, black = 0xe8e6da, 0x2a4864, 0xa7adab, 0xc2c5bc, 0x242723
brown, bamboo, cream = 0x7f3923, 0xc79458, 0xf1e3b8

def lathe(loft):
    def turn(x,y,z,profile,col,style=PAINT,n=16):
        loft([(x,y,z+h,r,r) for h,r in profile],col,style,n=n,close=False)
    return turn

def bowl(turn,x,y,z,n=20):
    turn(x,y,z,[(0,.056),(.012,.056),(.02,.074),(.057,.106),(.092,.114),
         (.096,.112),(.094,.106),(.062,.1),(.028,.059),(.026,.001)],ivory,ENAMEL,n)
    turn(x,y,z,[(.078,.112),(.081,.114),(.086,.114)],rim,ENAMEL,n)
    turn(x,y,z,[(.091,.115),(.095,.115),(.097,.108),(.095,.104)],rim,ENAMEL,n)

def ribbons(p,mat,x,y,z,rng,served=False):
    # Folded, roughly two-finger-wide pieces of griddled rice and mung bean
    # batter. Wet folds buckle at the edges and settle under the next piece.
    for j in range(11 if served else 14):
        a=tau*rng.random()
        l=(.121 if served else .299)*rng.uniform(.68,1)
        w=rng.uniform(.024,.039)
        h=j*.0038 if served else j*.005
        ox=x+(.025 if served else .052)*sin(j*2.391)
        oy=y+(.024 if served else .061)*cos(j*2.391)
        shade=rng.choice([0xd8c283,0xdac789,0xb49b5b] if served else
                         [0xc5b579,0xb4aa75,0xccbd86,0xc8bb87])
        last=None
        for k in range(10):
            t=k/9
            u=(t-.5)*l
            v=w*(.281*sin(9.51*t+j*1.433)+.08*sin(j*2.3-t*7))
            ring=[]
            for m in (-.5,0,.5):
                b=v+w*m
                height=z+h*sin(pi*t)**.53+.004*(sin(t*17-j*.154)+m*m*1.18)
                ring.append((ox+u*cos(a)-b*sin(a), oy+u*sin(a)+b*cos(a),height))
            if last:
                for f in (0,1):
                    p.face([last[f],ring[f],ring[f+1],last[f+1]],mat(shade,PAINT))
            last=ring

def meal(p,mat):
    """Two diners share vinegar, chilli, a chopstick holder and a tissue box."""
    loft,tube=shapes(p,mat)
    turn=lathe(loft)
    rng=Random(552)
    for j in (-1,1):
        x,y=j*.214,-j*.17
        bowl(turn,x,y,0,24)
        turn(x,y,.076,[(0,.104),(.002,.001)],0xad4c17,ENAMEL,24)
        ribbons(p,mat,x,y,.08,rng,True)
        for i in range(32):
            a=tau*rng.random()
            r=.08*sqrt(rng.random())
            u,v=x+r*cos(a),y+r*sin(a)
            col=rng.choice([0x578135,0x78a445,0x9ca34e,0x873015,0xbd2731,0xac6328])
            h=.094+rng.uniform(.004,.012)+.019*(1-r/.08)
            p.box(u,-v,h,.013,.016,.012,col)
    for x in (-.387,.387):
        turn(x,0,0,[(0,.033),(.053,.04),(.101,.028),(.122,.014),(.16,.013),(.16,.001)],0x4b2613,ENAMEL,13)
        turn(x,0,0,[(.056,.041),(.093,.032)],0xcd9336,PAINT,13)
        turn(x,0,0,[(.14,.016),(.178,.015),(.178,.005)],0x9d1e1a,ENAMEL,13)
    turn(.479,0,0,[(0,.051),(.129,.061),(.133,.054),(.025,.042)],0x8c3219,ENAMEL)
    for i in range(18):
        a=tau*i/17
        t=rng.random()*.027+.008
        tube([(.479+t*cos(a),t*sin(a),.058),(.479+1.65*t*cos(a),1.65*t*sin(a),.278+rng.random()*.014)],.004,0xc89347,5,WOOD)
    turn(-.511,0,0,[(0,.05),(.075,.067),(.083,.068),(.088,.06),(.076,.057)],0xeee7d4,ENAMEL)
    turn(-.511,0,.077,[(0,.058),(.001,.001)],0x991e0f,ENAMEL)
    tube([(-.508,0,.073),(-.557,.113,.137)],.006,STEEL,6)
    p.box(-.014,-.055,.048,.157,.125,.096,0xd84729,ENAMEL,bevel=.019)
    p.box(-.014,-.055,.049,.159,.126,.082,0xe9d8b1,PAINT,bevel=.018)
    p.box(-.014,-.055,.097,.093,.023,.003,0x8d2d1c,ENAMEL,bevel=.008)
    p.face([(-.055,.049,.097),(.028,.058,.097),(.05,.021,.125),(-.036,.019,.163)],mat(ivory,PAINT))
    p.finish('蓝边汤碗 · 葱花 / 油辣子 / 筷笼')

def breakfast(p,mat):
    rng=Random(5796)
    loft,tube=shapes(p,mat)
    turn=lathe(loft)
    # Mixed stainless and enamel cabinet, opened edge facing the cook.
    for x in (-1.53,-.459,.557,1.53):
        for y in (-.429,.429):
            turn(x,y,0,[(0,.04),(.07,.032),(.79,.032)],steel,METAL,8)
            turn(x,y,0,[(0,.042),(.043,.042)],black,PAINT,8)
    p.box(0,0,.469,3.151,.94,.657,0x696c68,METAL,bevel=.03)
    p.box(0,0,.861,3.23,1.015,.143,steel,METAL,bevel=.041)
    p.box(0,0,.941,3.25,1.041,.032,tin,METAL,bevel=.043)
    for i in range(4):
        x=(i-1.5)*.778
        p.box(x,.471,.466,.756,.042,.658,0x9a9f98,METAL,bevel=.011)
        p.box(x,.496,.69,.227,.02,.044,0x535853,METAL,bevel=.009)
        p.box(x,.515,.706,.269,.032,.013,tin,METAL)
        if i==0 or i==3:
            for j in range(6):
                p.box(x,.495,.233+j*.044,.457,.01,.021,0x414742,METAL)
        p.disc(x,.519,.857,.048,.014,0x323431,METAL)
        p.disc(x,.532,.857,.035,.023,black,PAINT)
        p.box(x,.558,.872,.008,.008,.027,ivory)
    # Carbon steel griddle, wide rim and a nearly finished sheet of batter.
    x=-1.065
    turn(x,0,.956,[(0,.476),(.016,.486),(.073,.465),(.094,.482),(.119,.495),
        (.124,.49),(.084,.436),(.078,.393),(.075,.001)],black,METAL,40)
    turn(x,0,.956,[(.118,.498),(.125,.499),(.129,.487)],0x726452,METAL,40)
    for k in (-1,1):
        tube([(x+.396*k,-.184*k,1.061),(x+.464*k,-.115*k,1.167),(x+.464*k,.112*k,1.167),
              (x+.396*k,.18*k,1.055)],.012,RUBBER,7)
    turn(x,0,1.033,[(0,.001),(.006,.38),(.009,.433)],0xe6d292,PAINT,40)
    for i in range(12):
        r=.016+i*.036
        turn(x,0,1.033,[(.004+.005*i/12,r),(.008+.005*i/12,r+.019),(.006+.005*i/12,r+.029)],
             rng.choice([0xceb67a,0xe2ce8e,0xdcca84]),PAINT,32)
    turn(-.326,.204,.957,[(0,.094),(.04,.122),(.234,.145),(.245,.145),(.245,.132),(.221,.128)],steel,METAL)
    turn(-.326,.204,1.169,[(0,.131),(.004,.001)],cream,PAINT)
    tube([(-.324,.22,1.165),(-.29,.371,1.334)],.014,brown,7,WOOD)
    p.box(-.102,.182,.985,.776,.544,.058,0xcfa16a,WOOD,bevel=.034)
    for j in range(2):
        ribbons(p,mat,-.237+.281*j,-.19,1.021,rng)
    # Stock pot, loop handles, lid on the second hob.
    x,y=1.197,.051
    turn(x,y,.957,[(0,.32),(.044,.345),(.111,.333),(.132,.316)],0x484946,METAL,28)
    turn(x,y,1.044,[(0,.226),(.061,.276),(.421,.284),(.437,.29),(.444,.282)],steel,METAL,32)
    turn(x,y,1.48,[(0,.299),(.039,.301),(.097,.139),(.114,.001)],tin,METAL,32)
    turn(x,y,1.59,[(0,.029),(.033,.047),(.063,.044),(.067,.001)],black,METAL)
    for k in (-1,1):
        tube([(x+.271*k,y-.101,1.37),(x+.353*k,y-.092,1.427),(x+.353*k,y+.096,1.427),
              (x+.271*k,y+.092,1.37)],.014,steel,7)
    for x,y,n in [(.433,-.241,8),(.633,.05,5),(.325,.159,6)]:
        for i in range(n):
            bowl(turn,x+.004*sin(2*i),y,.957+i*.043,18)
    for k in (-1,1):
        x=.605+k*.181
        turn(x,.366,.96,[(0,.076),(.168,.091),(.179,.096),(.179,.087),(.144,.083)],ivory,ENAMEL)
        turn(x,.366,1.108,[(0,.084),(.007,.001)],0x8c2916 if k==1 else 0x738440)
        tube([(x,.36,1.104),(x+.034,.457,1.246)],.007,tin)
    p.finish('烙粉摊 · 饼铛 / 粉皮 / 汤锅 / 碗摞')
    for obj in p.collection.objects:
        for slot in obj.material_slots:
            m=slot.material
            if m['shader']==METAL:
                slot.material=mat(int(m.name.split(' / ')[1],16),BRUSHED)
        obj.data.update()

def baskets(p,mat):
    loft,tube=shapes(p,mat)
    turn=lathe(loft)
    rng=Random(441)
    # Two shallow open baskets and one tall rice basket, plaited rim.
    for j in (-1,0,1):
        x=.553*j
        z=.074 if j else .012
        top=.422 if j else .691
        turn(x,0,z,[(0,.184),(.032,.189),(top*.723,.214),(top,.241),
                   (top+.009,.223),(top-.067,.202)],bamboo,WOOD,18)
        for i in range(8):
            h=top*(.052+.124*i)
            r=.19+.052*h/top
            turn(x,0,z+h,[(0,r),(.016,r)],0xaf7641 if i%2 else 0xe1ab6f,WOOD,18)
        for i in range(18):
            a=tau*i/18
            tube([(x+.19*cos(a),.19*sin(a),z+.01),
                  (x+.239*cos(a),.239*sin(a),z+top)],.007,0xb2793f,4,WOOD)
        turn(x,0,z+top,[(0,.249),(.023,.249),(.031,.232),(.025,.212),(.004,.209)],0xd1a064,WOOD,24)
        col=[0xb01d18,0xe7d0a3,0x8e6936][j+1]
        turn(x,0,z+top,[(-.017,.226),(.045,.145),(.066,.001)],col,PAINT)
        for i in range(64):
            a=2.398*i
            r=.199*sqrt(i/64)
            u=x+cos(a)*r
            v=sin(a)*r
            h=z+top+.064-.056*(r/.2)**2+rng.uniform(-.02,.006)
            if j<0:
                d=.029*sin(i*1.111)
                loft([(u-d,v,h+.041,.004,.007),(u,v,h+.019,.014,.013),
                      (u+d*.8,v-.043,h-.015,.008,.007),(u+d,v-.049,h-.028,.002,.002)],
                      rng.choice([0xcb2a0e,0x8a1a0b,0xad220f,0xda4313]),n=5,close=False)
            elif j==0:
                p.box(u,-v,h,rng.uniform(.01,.024),.021,.011,rng.choice([0xf3e7bb,cream,0xe4c898]))
            else:
                loft([(u,v,h-.034,.016,.016),(u,v,h,.029,.032),(u,v,h+.022,.016,.017),
                      (u,v,h+.03,.004,.004)],rng.choice([0x552b12,0x6e3419,0x8e5331]),n=6)
    p.box(0,0,.039,1.673,.505,.078,0x744b29,WOOD,bevel=.022)
    p.finish('竹篓 · 干辣椒 / 花田米 / 山货')

def hardware(p,mat):
    loft,tube=shapes(p,mat)
    turn=lathe(loft)
    for i in range(2):
        x=i*.482-.241
        for j in range(5-i):
            z=.078*j
            col=[0xbe3832,0x85b9ad,0xebe0bb,0xeeb559,0x4785ad][(i*2+j)%5]
            turn(x,0,z,[(0,.147),(.023,.162),(.327,.197),(.353,.207),(.373,.205),
                 (.375,.19),(.369,.181),(.041,.143),(.038,.001)],col,ENAMEL,16)
            tube([(x+.202*cos(t*pi/11),.181*sin(t*pi/11),z+.296-.114*sin(t*pi/11))
                  for t in range(12)],.006,steel,5)
            turn(x,0,z,[(.307,.198),(.321,.198)],ivory,PAINT,16)
    for i in range(3):
        x=.32*i-.34
        for k in (-1,1):
            tube([(x,.236,.016),(x+k*.083,.265,1.33+i*.145)],.014,0x927143,7,WOOD)
    # A loose coil hanging on the iron rail.
    tube([(-.67,.239,.024),(-.67,.239,1.858),(.67,.239,1.858),(.67,.239,.024)],.022,STEEL,6)
    for j in (-1,1):
        for k in range(5):
            r=.212+k*.019
            tube([(.524*j+r*cos(a),.111+.044*sin(2*a+k),1.63+r*sin(a)*.92)
                  for a in [i*tau/18 for i in range(19)]],.014,0x374a36 if j<0 else 0x973726,5,PAINT)
        tube([(.524*j,.233,1.848),(.524*j,.019,1.848),(.524*j,.019,1.938)],.011,black,6)
    p.finish('日杂 · 塑料桶 / 木柄 / 软管')

def build(Part,mat):
    breakfast(Part('griddle',(-33,-43,0)),mat)
    meal(Part('bowls',(-29,-43,0)),mat)
    baskets(Part('wicker',(-26,-43,0)),mat)
    hardware(Part('pails',(-24,-43,0)),mat)

