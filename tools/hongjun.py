"""Hongjun Square. A shallow stone relief built in local X, -Y, Z.
The 2024 front view informs the proportions of the podium and sign.
The landscape carved into it is an original scene, not a transcription.
"""
from math import sin, cos, tau, pi, exp, hypot

METAL, STONE, LED, ROSE, CAP = 11, 54, 5, 58, 43
IRON=0x5a514b
GREY=0xc0b6a9
RED=0xd8262b


def wall(p,mat):
    # Triangular braces and rear strips read from both the deck and the river.
    p.box(0,-.142,1.175,13.288,.474,2.350,0x938677,STONE,bevel=.027)
    for side in (-1,1):
        p.box(side*6.482,.047,1.156,.307,.224,2.317,0xbcb4a7,CAP,bevel=.011)
        for j in range(5):
            p.box(side*6.476,.162,.207+.447*j,.311,.034,.441,GREY,STONE)
    p.box(0,-.126,2.342,13.427,.642,.097,0x918b7e,STONE,bevel=.017)
    p.box(0,-.103,2.406,13.513,.707,.046,0xcdc4b9,STONE,bevel=.013)
    p.box(0,.101,.184,13.023,.154,.188,0xb5a998,CAP)
    for i in range(12):
        for j in range(4):
            p.box((i-5.5)*1.05,.117,.506+j*.501,1.043,.12,.496,
                  [0xc99086,0xcd9890,0xbd8a7e,0xd29789,0xbf8c85,0xc48980][(i*19+j*5)%6],ROSE)
    # Powder-coated steel, painted face with a dark return.
    for i,c in enumerate('红军广场'):
        x=(i-1.5)*1.393
        p.box(x,-.109,2.482,.443,.331,.054,0x6f6760,METAL)
        for side in (-1,1):
            a=x+.168*side
            p.box(a,.005,2.707,.036,.048,.48,0x78413c,METAL)
            pts=[(a,-.036,2.885),(a,.343,2.496),(a,.343,2.438),(a,-.036,2.821)]
            for j in [-1,1]:
                p.face([(v+.012*j,d,z) for v,d,z in pts],mat(0x703432,METAL))
        p.letters(c,'simkai.ttf',x,.019,2.774,.603,.592,RED,.51,.094,.017)
    for i in [-1,1]:
        for j in [0,1]:
            x=i*(2.76 if j else 6.06)
            p.box(x,.254,2.393,.138,.235,.039,IRON,METAL)
            p.box(x,.324,2.458,.059,.057,.145,IRON,METAL)
            p.box(x,.321,2.544,.202,.103,.184,0x797873,METAL,bevel=.013)
            p.box(x,.374,2.544,.174,.018,.149,0xffe9c8,LED,1.28)
            # Narrow recessed spot in the base.
            p.box(x,.244,.011,.223,.152,.02,IRON,METAL)
            p.box(x,.244,.023,.156,.103,.012,0xffe2b5,LED,1.21)
    p.finish('红军广场 · 花岗岩边框、嵌板、立体题字及背撑')


def landscape(p,mat):
    def face(points,d,c,kind=ROSE):
        p.face([(x,-d,z) for x,z in points],mat(c,kind))
    def carved(points,d,h,c=0xc3897d):
        # Consistent front winding, then a darker cut edge.
        a=sum(x*v-y*u for (x,y),(u,v) in zip(points,points[1:]+points[:1]))
        pts=points if a>0 else points[::-1]
        face(pts,d+h,c)
        m=mat(0x996558,ROSE)
        for (x,y),(u,v) in zip(pts,pts[1:]+pts[:1]):
            p.face([(x,-d,y),(u,-d,v),(u,-d-h,v),(x,-d-h,y)],m)
    def line(a,b,w,d,c=0xdb9f89):
        dx,dz=b[0]-a[0],b[1]-a[1]
        l=w*.5/hypot(dx,dz)
        u=dz*l;v=-dx*l
        carved([(a[0]+u,a[1]+v),(b[0]+u,b[1]+v),(b[0]-u,b[1]-v),(a[0]-u,a[1]-v)],d,.012,c)
    # Two river banks, ridged mountain profiles and incised tributaries.
    for i in range(3):
        depth=.177+i*.015
        h=1.64-.32*i
        crest=[]
        for j in range(59):
            x=-6.273+j*12.544/58
            z=h+.207*sin(1.698*x+i*1.91)+.093*cos(x*3.16+i)+.081*sin(6.23*x)+.063*sin(18*x+i)
            crest.append((x,z))
        for j,(a,b) in enumerate(zip(crest,crest[1:])):
            x,z=a
            u,v=b
            face([(x,.314),(u,.314),b,a],depth+.014,[0xd0998c,0xc28d85,0xc48a7a][i])
            if j%2==0:
                face([(x,z),(x-.182 if x>-6.07 else x,z-.211),(u,v)],depth+.017,0xb67b71)
            line(a,b,.026 if i else .017,depth+.011)
        for k in range(12):
            x=-5.49+.938*k
            z=.339+i*.085+.044*cos(2*x)
            line((x-.544,z),(x+.458,z+.023),.016,.236,0xd49883)
    # A small covered gallery over the water, with intentionally open bays.
    for j in range(7):
        x=-.36+j*.21
        line((x,.779),(x,1.073),.043,.242)
    carved([(-.61,.721),(1.055,.721),(1.056,.787),(-.61,.787)],.236,.044)
    for x in [-.38,.718]:
        carved([(x,.402),(x+.127,.411),(x+.096,.756),(x+.023,.741)],.249,.024)
    for z,w in [(1.049,.792),(1.288,.613)]:
        carved([(.247-w,z+.103),(.272-w*.577,z+.144),(.27-w*.326,z+.221),
                (.27+w*.343,z+.221),(.27+w*.567,z+.143),(.294+w,z+.103),
                (.27+w*1.142,z+.173),(.27+w,z),(.27-w,z),(.27-w*1.142,z+.157)],.23,.066)
        line((.27-w,z+.074),(.27+w,z+.074),.019,.296)
    # A pine at the left, with shallow paired branch silhouettes.
    for x,h in [(-6.01,1.76),(-5.57,1.22),(5.948,1.59)]:
        line((x,.367),(x+.048,h+.376),.072,.234)
        for i in range(6):
            s=(-1)**i
            z=h+.273-.119*i
            w=.164+i*.038
            a=x+.04
            b=a+s*w
            if b<-6.26 or b>6.26:continue
            line((a,z-.15),(b-.09*s,z),.021,.247)
            carved([(a,z-.053),(a+s*w*.47,z+.016),(b,z+.027),
                    (b-.03*s,z-.027),(a+s*w*.69,z-.057)],.253,.016)
    # Folded cloth. Ruled strips give a changing grazing angle at close range.
    for j,x in enumerate([-4.17,-1.721,1.258,3.629]):
        y=2.148-.11*(j%2)
        line((x-.081,.641),(x,y+.012),.032,.263)
        for i in range(15):
            def uv(n,v):
                t=n/15
                return (x+1.367*t,-(.257+.025*sin(8.1*t+j)+.01*v),
                        y-.351*v-.125*t+.094*sin(t*5.4+j)-.046)
            p.face([uv(i,1),uv(i+1,1),uv(i+1,0),uv(i,0)],mat(0xc58b80,ROSE))
    p.finish('石刻 · 重山、酉城河、桥阁、松和旗面')
    # A procession in shallow relief. The stylised walkers carry baskets.
    # Extra depth on a profile's nose and leading shoulder catches side light.
    for j,x in enumerate([-4.853,-4.202,-3.464,-2.717,-2.146,-1.66,-1.069,1.641,2.223,2.991,3.701,4.439,5.246]):
        h=.729+.54*abs(sin(j*1.841))
        ox=.34+.046*(j%3)
        d=.321+.006*(j%2)
        sign=1 if x<0 else -1
        def pt(u,v):
            return x+u*h*sign,ox+v*h
        def panel(q,col,level=0,cut=.02):
            carved([pt(*p) for p in q],d+level,cut,col)
        light=0xd7a18d
        coat=[0xba8174,0xb67868,0xc58975,0xc6907e][j%4]
        panel([(-.073,.847),(.016,.845),(.076,.884),(.069,.921),(.099,.933),(.062,.961),
               (.046,1.021),(-.023,1.051),(-.072,.994),(-.061,.906)],light)
        panel([(-.091,.966),(-.095,1.047),(-.041,1.077),(.058,1.067),(.063,1.01),(.121,.985)],0xae7264,.017)
        panel([(-.133,.486),(-.095,.795),(-.059,.875),(.031,.871),(.12,.745),(.074,.642),(.137,.446)],coat)
        line(pt(-.103,.783),pt(.074,.556),.024,d+.021,light)
        line(pt(-.097,.562),pt(.083,.55),.029,d+.03,0xa36658)
        for side in [-1,1]:
            v=side*sin(j*2.044)
            hip=pt(side*.041,.479)
            knee=pt(.061+.096*v,.263)
            shoe=pt(.202*v-.043,.058+.085*max(0,v))
            line(hip,knee,.122*h,d+.016*side,coat)
            line(knee,shoe,.081*h,d+.014*side,coat)
            line((shoe[0]-.026,shoe[1]),(shoe[0]+.127*sign,shoe[1]-.013),.05,d+.022*side,0xaa6c59)
            arm=pt(side*.058,.784)
            elbow=pt(.048-.153*v,.653)
            hand=pt(.13-.171*v,.54+.03*side)
            line(arm,elbow,.083*h,d+.024,coat)
            line(elbow,hand,.066*h,d+.031,light)
            line((hand[0],hand[1]+.01),(hand[0]+.023,hand[1]-.063),.044,d+.042,light)
        if j%3==1:
            panel([(-.269,.819),(-.113,.839),(-.12,.526),(-.237,.537)],0xad7060)
            for k in range(4):
                line(pt(-.241,.571+.067*k),pt(-.121,.586+.067*k),.014,d+.021,light)
    # The thin horizontal joints remain visible across the entire frieze.
    for i in range(1,4):
        z=.255+i*.501
        face([(-6.297,z-.006),(6.297,z-.006),(6.297,z+.006),(-6.297,z+.006)],.410,0x8f554d)
    p.finish('石刻 · 两岸行旅人物与背篓')


def lamp(p,mat):
    iron=0x8f8f86
    def ring(prof,c,material=METAL,k=24,glow=0):
        for (r,z),(a,v) in zip(prof,prof[1:]):
            for i in range(k):
                def pt(n,w,h):
                    return w*cos(tau*n/k),w*sin(tau*n/k),h
                p.face([pt(i,r,z),pt(i+1,r,z),pt(i+1,a,v),pt(i,a,v)],mat(c,material,glow))
    ring([(.443,0),(.431,.48),(.302,.56),(.241,.82),(.196,1.73),(.159,13.669),(.212,13.762)],iron,METAL,16)
    ring([(.181,13.37),(.501,13.686),(1.454,14.179),(1.526,14.386)],0x888c8a)
    ring([(1.522,14.373),(1.527,14.468),(1.32,14.503),(.12,14.692),(.0,14.7)],0xb1ada0)
    for k in range(16):
        a=tau*k/16
        q=cos(a);v=sin(a)
        p.face([(.78*q,.78*v,13.731),(1.268*q,1.268*v,13.985),
                (1.268*q-v*.21,1.268*v+q*.21,13.985),(.78*q-v*.16,.78*v+q*.16,13.731)],mat(0xffedcb,LED,.891))
    p.finish('广场灯 · 伞形灯盘与锥形杆')


def build(Part,mat):
    wall(Part('redwall',(-29,-66,0)),mat)
    landscape(Part('frieze',(-29,-66,0)),mat)
    lamp(Part('squarelamp',(-19,-66,0)),mat)

