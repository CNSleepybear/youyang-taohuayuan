"""One walk-in tea room. Metres from the centre of the sill, Blender +Y inside.
The wall, table and light coordinates also define the baked irradiance atlas.
"""
import math
from pathlib import Path
import gzip

from mathutils import Vector
from mathutils.bvhtree import BVHTree

WOOD, PLASTER, FLAGS, ENAMEL, BRASS, SILK = range(26,32)
oak, dark, cane, gold = 0x855132, 0x45291c, 0xc08a55, 0xb67a33
blue, ivory = 0x315d77, 0xe6e5d3
lights = [(x,y,2.31) for x in (-1.49,1.49) for y in (1.36,3.78)] + [(0,5.17,2.52)]


def build(p, swatch):
    def box(x,y,z,w,d,h,col,kind=WOOD,bevel=0):
        p.box(x,-y,z,w,d,h,col,kind,bevel=bevel)

    def ring(x,y,z,r,n):
        return [(x+r*math.cos(i*math.tau/n),y+r*math.sin(i*math.tau/n),z) for i in range(n)]

    def lathe(x,y,z,profile,col,kind=ENAMEL,n=12,strength=0):
        mat=swatch(col,kind,strength)
        a=None
        for h,r in profile:
            b=ring(x,y,z+h,r,n)
            if a:
                for j in range(n):
                    if not r:
                        p.face([a[j-1],a[j],b[j]],mat)
                    else:
                        p.face([a[j-1],a[j],b[j],b[j-1]],mat)
            a=b

    def frame(x,y,z,w,h,t,d,col):
        for k in [-1,1]:
            box(x+k*(w-t)*.5,y,z,t,d,h,col)
            box(x,y,z+k*(h-t)*.5,w-2*t,d,t,col)

    # The open doors stack against real jambs. A continuous opening at centre
    # is 1.80 m wide. The lintel and fascia sit below the first-floor balcony.
    box(0,3.35,-.08,5.31,6.98,.16,0x9d9583,FLAGS)
    box(0,3.35,3.17,5.31,6.98,.14,0x553426)
    box(0,6.79,1.55,5.31,.18,3.1,0xc3a17a,PLASTER)
    for k in [-1,1]:
        box(k*2.58,3.35,1.55,.15,6.7,3.1,0xd5b88b,PLASTER)
        box(k*2.48,3.35,.474,.052,6.69,.948,oak)
        for h in [.09,.93]:
            box(k*2.437,3.35,h,.052,6.69,.102,dark)
        for j in range(13):
            box(k*2.444,.25+j*.507,.5,.036,.045,.8,0x623c23)
        for y in [.04,2.56,4.96,6.56]:
            box(k*2.41,y,1.55,.19,.205,3.1,0x684027,bevel=.021)
            box(k*2.41,y,.125,.236,.26,.25,0x78716a,ENAMEL,bevel=.027)
        for u in [.956,2.44]:
            box(k*u,-.026,1.54,.133,.212,3.08,0x63341e,bevel=.014)
            box(k*u,-.026,.109,.16,.24,.218,0x80766a,ENAMEL)
        x=k*1.696
        box(x,0,.361,1.36,.096,.686,oak)
        frame(x,-.059,.369,1.254,.555,.059,.041,dark)
        for h in [.705,2.18,2.62]:
            box(x,0,h,1.407,.158,.098,0x59321e)
        for j in range(-3,4):
            box(x+j*.185,0,1.72,.033,.065,.94,oak)
        for h in [1.27,1.394,1.973,2.102]:
            box(x,0,h,1.392,.057,.032,oak)
        for j in range(-2,3):
            frame(x+j*.246,-.033,2.408,.207,.291,.027,.057,cane)
        # A pair of folded door leaves with mortised panels, brass pulls.
        for j in range(2):
            u=k*(1.018+j*.112)
            box(u,.461,.507,.081,.805,.957,oak)
            for y in [.079,.85]:
                box(u,y,1.081,.085,.07,2.162,dark)
            for h in [1.015,2.117]:
                box(u,.461,h,.076,.792,.096,oak)
            for i in range(5):
                box(u,.19+i*.13,1.565,.035,.028,1.06,cane)
            box(u-k*.054,.803,.91,.036,.035,.221,gold,BRASS)
    for j in range(6):
        box(0,.242+1.223*j,3.041,5.1,.128,.176,0x472e1f)
    for h in [2.241,2.62]:
        box(0,0,h,1.82,.167,.1,0x613921)
    for i in range(-4,5):
        box(i*.19,0,2.43,.036,.083,.296,cane)
    box(0,-.058,2.867,5.31,.33,.397,0x58311e)
    box(0,-.15,3.571,5.3,.42,1.06,0x40251b)
    frame(0,-.393,3.578,5.13,.912,.046,.072,0xb48b57)
    for k in [-1,1]:
        frame(k*2.239,-.388,3.56,.323,.323,.042,.046,gold)
        frame(k*2.239,-.39,3.56,.173,.173,.033,.052,cane)
    p.finish('门楼 · 折扇、支摘窗与木裙墙')
    p.letters('酉 州 茶 馆','simkai.ttf',0,.393,3.583,3.811,.597,0xffdc8c,.89,.072)

    # Side-wall bamboo sieves, framed vertical calligraphy on the rear wall.
    for k in [-1,1]:
        for j,(y,z,r) in enumerate([(1.04,1.84,.404),(1.824,2.136,.32),(4.33,2.011,.446),(3.631,1.74,.224)]):
            x=k*2.405
            pts=ring(y,z,x,r,20)
            p.face([(c,a,b) for a,b,c in pts],swatch([cane,oak,0xaf743d,0x8f5029][j],WOOD))
            for i,(a,b,c) in enumerate(pts):
                d,e,f=pts[i-1]
                p.face([(x,a,b),(x,d,e),(x-.054*k,d,e),(x-.054*k,a,b)],swatch(oak,WOOD))
            for i in range(-5,6):
                a=i*r*.17
                span=math.sqrt(r*r-a*a)*2
                box(x-.008*k,y+a,z,.016,.012,span,0x98562a)
                box(x-.012*k,y,z+a,.016,span,.012,0xba8246)
        box(k*1.861,6.603,1.734,.489,.053,1.971,0xc5a574,ENAMEL)
        frame(k*1.861,6.57,1.734,.524,2.003,.055,.049,dark)
    p.finish('竹筛 · 花格与挂轴')
    for k,chars in [(-1,'一盏清茶'),(1,'满城山色')]:
        for j,c in enumerate(chars):
            p.letters(c,'simkai.ttf',k*1.861,-6.56,2.35-.411*j,.278,.072 if c=='一' else .291,0x3c2e25,.04,.013)

    # Tea caddies, porcelain, a cashier's counter with inset doors and drawers.
    box(0,6.613,1.41,2.912,.074,2.728,0x512f1a)
    for j in range(5):
        box((j-2)*.72,6.367,1.403,.067,.505,2.743,oak)
    for j in range(6):
        box(0,6.37,.412+j*.463,2.947,.531,.062,0x9c6032)
    for j in range(3):
        for i in range(12):
            x=(i//3-1.5)*.72+(i%3-1)*.205
            z=1.37+j*.463
            if (i,j) in [(0,1),(5,2),(10,0)]:continue
            col=[0x21423c,0x803723,0xb1a68f,0x562a1c,0x35454d][(i//3+j)%5]
            lathe(x,6.31,z,[(0,.062),(.056,.087),(.217,.092),(.26,.06),(.28,.06)],col,n=8)
            lathe(x,6.31,z,[(.28,.076),(.313,.076),(.313,0)],gold,BRASS,n=8)
            box(x,6.215,z+.138,.076,.009,.124,0xd3af78,ENAMEL)
            for n in range(3):
                box(x,6.209,z+.105+.032*n,.019,.004,.022,0x5a3120,WOOD)
    for j in range(4):
        x=(j-1.5)*.72
        for i in range(3+(j%2)*2):
            box(x+.033*math.sin(i),6.298,.938+i*.062,.463,.298,.057,0x8d4d25+i*0x070607)
            box(x+.033*math.sin(i),6.143,.938+i*.062,.137,.014,.058,0xcfae77,ENAMEL)
    box(0,5.113,.498,4.23,.654,.996,oak)
    box(0,5.113,1.013,4.33,.755,.089,0x9e6844,bevel=.034)
    for j in range(6):
        x=(j-2.5)*.692
        frame(x,4.762,.46,.591,.716,.051,.052,0x552f1c)
        box(x,4.751,.909,.562,.052,.13,0x714023)
        box(x,4.703,.915,.079,.042,.026,gold,BRASS)
    for x in [-1.33,-1.06,1.59]:
        lathe(x,5.056,1.064,[(0,.102),(.349,.102),(.403,.067),(.46,.069),(.46,0)],
              0xac3321 if x<0 else 0x447267)
        lathe(x,5.056,1.062,[(.344,.108),(.384,.092),(.384,.04)],gold,BRASS)
        box(x+.14,5.056,1.287,.036,.05,.227,0x413020,ENAMEL)
        for h in [1.187,1.394]:
            box(x+.119,5.056,h,.084,.05,.036,0x413020,ENAMEL)
    for i in range(4):
        box(.84+.006*i,5.037,1.076+.034*i,.354,.264,.033,0xbc9e78,ENAMEL)
        box(.84+.006*i,5.037,1.093+.034*i,.362,.271,.008,0x343936,WOOD)
    for x in [-.48,-.255,.03]:
        lathe(x,5.015,1.061,[(0,.048),(.026,.068),(.112,.071),(.115,.059),(.094,.05),(.094,0)],ivory)
        lathe(x,5.015,1.061,[(.087,.071),(.096,.071)],blue)
    p.finish('茶柜 · 瓷罐与保温瓶')

    for k in [-1,1]:
        for j in range(2):
            x,y=k*1.553,1.612+j*2.064
            for i in range(4):
                box(x+(i-1.5)*.263,y,.757,.259,.83,.068,0xa76d45-i*0x050303)
            for i in [-1,1]:
                box(x,y+i*.33,.645,.904,.044,.144,oak)
                for u in [-1,1]:
                    box(x+u*.415,y+i*.331,.36,.077,.079,.72,oak)
                a=y+i*(.675+.053*math.sin(4*j+k+i))
                box(x,a,.426,.904,.286,.082,0x9c6139,bevel=.026)
                box(x,a,.211,.731,.058,.07,dark)
                for u in [-1,1]:
                    box(x+u*.334,a,.191,.083,.189,.382,oak)
            if j and k==1:continue
            x+=.064*k*(-1 if j else 1)
            y-=.071*k
            box(x,y,.81,.697,.427,.038,0x5c331c)
            for i in range(13):
                box(x+(i-6)*.05,y,.829,.045,.39,.006,0x80512e)
            for i in [-1,1]:
                u=x+.198*i
                v=y-.045+i*.026
                lathe(u,v,.833,[(0,.041),(.009,.042),(.016,.071),(.028,.097),(.032,.096),
                      (.023,.052),(.025,.037),(.044,.037),(.067,.059),(.096,.071),
                      (.118,.081),(.124,.088),(.127,.088),(.126,.082),(.079,.057),(.074,0)],ivory,n=20)
                for h,r,dh in [(.122,.087,.003),(.105,.076,.004),(.097,.072,.002),(.029,.097,.003)]:
                    lathe(u,v,.833,[(h,r+.001),(h+dh,r+.003)],blue,n=20)
                lathe(u,v,.833,[(.118,.077),(.128,.074),(.138,.056),(.147,.019),
                      (.159,.024),(.164,.028),(.165,.017),(.151,.012),(.151,0)],ivory,n=20)
                lathe(u,v,.833,[(.134,.065),(.137,.061)],blue,n=20)
            side=k if j else -k
            clay=0x833f21 if k==1 else 0x603322
            lathe(x,y+.05,.833,[(0,.059),(.009,.059),(.024,.078),(.058,.097),(.08,.099),
                  (.107,.095),(.142,.07),(.15,.061),(.158,.061),(.159,.054),
                  (.162,.065),(.171,.054),(.177,.019),(.194,.026),(.206,.017),(.208,0)],clay,n=24)
            # Taper the spout and loop handle in the plane of the vessel.
            def sweep(profile):
                last=None
                for i,(u,h,r) in enumerate(profile):
                    a,b,_=profile[max(0,i-1)]
                    c,d,_=profile[min(len(profile)-1,i+1)]
                    angle=math.atan2(d-b,c-a)
                    section=[(x+side*(u-r*math.sin(angle)*math.sin(t)),y+.05+r*math.cos(t),
                              .831+h+r*math.cos(angle)*math.sin(t)) for t in [math.pi*n/4 for n in range(8)]]
                    if last:
                        for n in range(8):
                            p.face([last[n-1],last[n],section[n],section[n-1]],swatch(clay,ENAMEL))
                    last=section
            sweep([(.06,.078,.036),(.104,.101,.027),(.129,.152,.016),(.156,.174,.012)])
            sweep([(-.058,.047,.012),(-.112,.045,.012),(-.134,.071,.012),
                   (-.135,.112,.012),(-.109,.139,.012),(-.066,.136,.012)])
    p.finish('四方桌 · 条凳、盖碗、托盘与紫砂壶')

    for i,(x,y,z) in enumerate(lights):
        lathe(x,y,z,[(.27,.012),(3.12-z,.012)],dark,BRASS,6)
        lathe(x,y,z,[(-.069,.048),(.054,.094),(.187,.042)],0xffc678,SILK,12,4.5)
        profile=[(.011,.277),(.155,.233),(.289,.094),(.314,.056)]
        lathe(x,y,z,profile,0xffab50,SILK,24,1.53)
        for h,r in profile:
            lathe(x,y,z,[(h-.014,r+.003),(h+.014,r+.003)],oak,WOOD,24)
        for j in range(16):
            a=j*math.pi/8
            def rib(h,r,b):
                return x+(r+.004)*math.cos(a+b), y+(r+.004)*math.sin(a+b), z+h
            for left,right in zip(profile,profile[1:]):
                p.face([rib(*left,-.023),rib(*left,.023),rib(*right,.023),rib(*right,-.023)],swatch(0x653116,WOOD))
    p.finish('竹编吊灯 · 藤骨、灯罩与灯芯')


def irradiance(part, root):
    """Three 320 x 320 slices, in linear light. Sample the real furniture BVH
    for the floor and both side walls. Each byte stores incident lamp energy.
    """
    verts,faces=[],[]
    for obj in part.collection.objects:
        mesh=obj.data
        if mesh.materials[0]['shader']==13 or obj.name.startswith(('竹编吊灯','竹筛')):
            continue
        start=len(verts)
        verts.extend(v.co.copy() for v in mesh.vertices)
        faces.extend([start+i for i in f.vertices] for f in mesh.polygons)
    tree=BVHTree.FromPolygons(verts,faces)
    lamps=[Vector(c) for c in lights]
    size=320
    result=bytearray()
    for face in range(3):
        normal=Vector([(0,0,1),(1,0,0),(-1,0,0)][face])
        for j in range(size):
            y=(j+.5)*7/size-.2
            for i in range(size):
                u=(i+.5)/size
                pos=Vector((5.4*u-2.7,y,.008) if not face else ((-1 if face==1 else 1)*2.495,y,3.2*u))
                energy=0
                for lamp in lamps:
                    ray=lamp-pos
                    d2=ray.length_squared
                    if d2>22 or ray.dot(normal)<0: continue
                    d=math.sqrt(d2)
                    if tree.ray_cast(pos,ray,d)[0] is None:
                        cone=max(.0,ray.z/d)
                        energy+=ray.dot(normal)/d*(.54+1.48*cone)/(1+.66*d2)
                result.append(min(255,round(energy*204)))
    (Path(root)/'town'/'tea-light.bin.gz').write_bytes(gzip.compress(result,mtime=0))

