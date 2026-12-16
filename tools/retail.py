"""Small-batch trades for the street, drawn in metres, Z up.

Merchants use one continuous local coordinate system. In the kit, +Y goes
into the shop. Box and slab use the facade convention (+d towards the road).
"""
from math import cos,sin,tau
from random import Random
from bijin_details import shapes,METAL,STEEL,PAINT,BLACK2

wood=10
cloth=75
brushed=56
stain=0x935931
tan=0xbb804f
brass=0xa57126
ivory=0xe1cfac

def worktop(p,w=1.174,d=.611,h=.816,c=stain,trim=0x472f23):
    for k in (-1,1):
        for t in (-1,1):
            p.box(k*(w*.5-.077),t*(d*.5-.071),h*.48,.071,.081,h*.96,trim,wood)
        p.box(k*(w*.5-.077),0,.21,.047,d-.117,.077,trim,wood)
    p.box(0,0,.244,w-.124,d-.17,.046,c,wood)
    p.box(0,0,h-.124,w-.099,d-.083,.16,c,wood)
    p.box(0,0,h-.025,w,d,.05,c,wood,bevel=.012)
    return h

def rice(p,swatch):
    # Three bags with an uneven turned hem and grain peaked by the scoop.
    rng=Random(578)
    loft,tube=shapes(p,swatch)
    p.box(0,0,.055,1.446,.629,.097,0x64422c,wood)
    for i,(x,h,base,col) in enumerate([(-.469,.572,0xe1dacb,0x8a3832),
            (.003,.695,0xcac7b7,0x526577),(.479,.523,0xe0cbba,0x85382c)]):
        n=13
        last=[]
        # Cross-bag checks are bands in the original mesh.
        for j,(r,z,m,k) in enumerate([
                (.19,0,base,cloth),(.24,.142,base,cloth),(.22,.813,base,cloth),
                (.231,.844,col,cloth),(.236,.94,base,cloth),(.225,1.02,base,cloth),
                (.183,.969,base,cloth),(.184,.88,base,cloth),
                (.119,.964,(0xe4dcc4,0xe1b554,0xa07548)[i],12),(.007,1.013,(0xe4dcc4,0xe1b554,0xa07548)[i],12)]):
            rim=[]
            for a in range(n):
                phi=a*tau/n
                rad=r*(1+.048*sin(3*phi+i)+rng.uniform(-.028,.028))
                v=.108+z*h+.009*sin(5*phi+2*i)*z+.013*sin(3*phi-i)*z
                rim.append((x+rad*cos(phi)+.014*sin(z*7),rad*1.135*sin(phi),v))
            if last:
                for a in range(n):
                    p.face([last[a-1],last[a],rim[a],rim[a-1]],swatch(m,k))
            last=rim
    loft([(-.486,-.011,.685,.083,.132),(-.494,-.015,.748,.09,.139),
          (-.494,-.015,.748,.084,.133),(-.486,-.011,.704,.078,.127)],STEEL,brushed,n=10)
    tube([(-.421,-.02,.727),(-.34,-.044,.803),(-.236,-.053,.932)],.019,0x7a4d32,6,wood)
    for x in (-.462,0,.466):
        p.box(x,.309,.112,.153,.012,.074,ivory,PAINT)
        p.box(x,.318,.105,.071,.003,.026,0xa75043,PAINT)
    p.finish('粮油铺 · 开口粮袋与木柄米铲')

def smoked(p,swatch):
    rng=Random(17305)
    loft,tube=shapes(p,swatch)
    for k in (-1,1):
        x=k*.739
        p.box(x,0,.036,.101,.522,.065,0x3e3833,METAL)
        p.box(x,0,.975,.05,.048,1.913,0x65584a,brushed)
        p.box(x,0,1.921,.103,.09,.083,tan,wood)
    tube([(-.804,0,1.928),(.804,0,1.928)],.031,0xb17e44,8,wood)
    p.box(0,0,.516,1.455,.457,.07,0x6a4330,wood)
    p.box(0,0,.577,1.438,.437,.069,0x765847,wood)
    # Streaks of rind, fat and lean are laid over each warped side of pork.
    for i in range(4):
        x=i*.178-.593
        length=rng.uniform(.638,.859)
        z=1.841-length
        pts=[(x-.063,0,1.751),(x,-.025,1.958),(x+.046,-.01,1.734)]
        tube(pts,.009,0xbb935a,4,wood)
        last=None
        for j,(u,r) in enumerate([(0,.337),(.089,.921),(.45,.807),(.67,1.063),(.96,.546),(1,.163)]):
            off=x+.029*sin(i+3*u)+.012*sin(9*u)
            depth=.024*sin(7*u-i)
            ring=[(off+dx*r,depth+dy*r,z+u*length) for dx,dy in
                  [(-.079,.008),(-.067,-.023),(-.053,-.041),(-.027,-.048),(.061,-.026),(.074,.028),(.043,.049),(-.069,.04)]]
            if last:
                for a,m in enumerate([0x642d16,0x843e1c,0xa05421,0xd49254,0x732f1e,0x4a251c,0x663524,0x7c4022]):
                    p.face([last[a-1],last[a],ring[a],ring[a-1]],swatch(m,12))
            last=ring
    for i in range(4):
        x=.167+i*.144
        tube([(x-.041,0,1.823),(x,0,1.954),(x+.052,0,1.811)],.01,0xcead81,4,wood)
        n=4 if i!=1 else 3
        for k in (-1,1):
            strand=[]
            for j in range(n*4+1):
                z=1.858-.051*j
                a=x+k*(.034+.006*sin(j*.209+i))
                r=(.008,.029,.033,.031)[j%4]
                strand.append((a,.032*cos(i+j*.25),z,r,r*1.086))
            loft(strand[::-1],rng.choice([0x824332,0x79291c,0xa34529,0x633527]),12,n=5)
    p.finish('腊味店 · 吊挂的烟熏腊肉与香肠')

def steamers(p,swatch):
    loft,tube=shapes(p,swatch)
    h=worktop(p,c=0x665440)
    p.box(0,0,h+.027,1.155,.602,.056,STEEL,brushed,bevel=.015)
    for k,n in ((-1,2),(1,4)):
        x=.281*k
        for j in range(n):
            z=h+.054+j*.126
            loft([(x,0,z,.244,.244),(x,0,z+.121,.244,.244)],0xc58b4c,wood,n=14)
            loft([(x,0,z+.041,.246,.246),(x,0,z+.054,.246,.246)],0x93603d,wood,n=14,close=False)
            p.box(x,.24,z+.083,.066,.027,.025,0x81542f,wood)
        z=h+.045+n*.126
        if k==1:
            loft([(x,0,z,.257,.257),(x,0,z+.055,.256,.256),(x,0,z+.112,.083,.083)],tan,wood,n=14)
            tube([(x-.056,0,z+.109),(x-.041,0,z+.156),(x+.041,0,z+.156),(x+.056,0,z+.109)],.014,stain,5,wood)
        else:
            for j in range(7):
                phi=tau*j/6
                a=x+(.153*cos(phi) if j!=6 else 0)
                b=.153*sin(phi) if j!=6 else 0
                loft([(a,b,z,.059,.059),(a,b,z+.041,.074,.074),(a+.003,b,z+.086,.043,.043),
                      (a-.006,b,z+.1,.012,.014)],0xefe2c1,PAINT,n=7)
            loft([(x,0,z-.01,.246,.246),(x,0,z+.061,.246,.246),
                  (x,0,z+.061,.233,.233),(x,0,z-.01,.233,.233)],0xd69f61,wood,n=14,close=False)
    p.finish('早点铺 · 揭开竹屉的包子')

def press(p,swatch):
    loft,tube=shapes(p,swatch)
    h=worktop(p,1.457,.657,.713)
    # Slotted wooden rails and a low tray of bean curd cut into portions.
    p.box(-.256,0,h+.032,.879,.584,.064,0xd5c5a2,cloth)
    for k in (-1,1):
        p.box(-.251,.286*k,h+.064,.92,.044,.138,0x9a6d40,wood)
        p.box(-.251+.419*k,0,h+.077,.043,.632,.127,0xb68b55,wood)
    for i in range(5):
        for j in range(3):
            if i==4 and j<2:continue
            p.box(-.556+i*.152,.166*(j-1),h+.117,.147,.16,.111,0xf1deac,PAINT,bevel=.008)
    for x in (.242,.628):
        p.box(x,0,h+.351,.051,.143,.701,0x744127,wood)
    for j in range(4):
        p.box(.437,0,h+.067+j*.105,.368,.528,.097,0xb58551,wood)
    p.box(.435,0,h+.616,.542,.153,.114,0x865238,wood)
    loft([(.435,0,h+.415,.029,.029),(.435,0,h+.729,.029,.029)],0x5d5145,METAL,n=7)
    tube([(.224,0,h+.713),(.632,0,h+.713)],.013,STEEL)
    p.finish('豆腐坊 · 榨架与刚切的豆腐')

def bouquets(p,swatch):
    rng=Random(9477)
    loft,tube=shapes(p,swatch)
    for i,(x,y,h,m) in enumerate([(-.326,.106,.611,0x3b4541),(.067,-.104,.462,0x616a6c),(.428,.119,.586,0x3c4649)]):
        loft([(x,y,0,.131,.131),(x,y,h-.038,.203,.203),(x,y,h,.217,.217),
              (x,y,h,.189,.189),(x,y,h-.046,.18,.18)],m,METAL,n=10)
        loft([(x,y,h-.116,.192,.192),(x,y,h-.044,.205,.205)],0xd1bda2,PAINT,n=10,close=False)
        for j in range(8):
            phi=tau*j/7+i*.42
            u,v=cos(phi),sin(phi)
            r=rng.uniform(.183,.264) if j<7 else 0
            height=h+rng.uniform(.362,.549)+(.177 if j==7 else 0)
            a,b=x+u*r,y+v*r
            axis=(x+u*r*.4,y+v*r*.4,h-.046)
            tube([axis,(a,b,height)],.007,0x436221,3,PAINT)
            for k in (-1,1):
                t=phi+1.061*k
                dx=cos(t)*.144
                dy=sin(t)*.144
                z=(height-h)*(.181 if k==-1 else .354)+h
                f=.417+.583*(z-h)/(height-h)
                mx,my=x+u*r*f,y+v*r*f
                p.face([(mx,my,z),(mx+.43*dx-.261*dy,my+.43*dy+.261*dx,z+.119),
                        (mx+dx,my+dy,z+.207),(mx+.43*dx+.261*dy,my+.43*dy-.261*dx,z+.117)],
                       swatch(0x455b29 if k==1 else 0x7e9137,PAINT))
            red=[0xa51e34,0xda4a56,0xa0274a]
            cream=[0xffd9d4,0xf1e3ad,0xffb3b2]
            yellow=[0xe6a52f,0xef9f19,0xffc72e]
            tone=rng.choice((red,cream,yellow)[i])
            for n in range(7):
                f0=tau*n/7
                c,s=cos(f0),sin(f0)
                z=height+.042+.038*s
                p.face([(a,b,height-.037),(a+.088*c+.029*s,b+.066*s-.036*c,z),
                        (a+.096*c-.034*s,b+.064*s+.039*c,z+.009)],swatch(tone,PAINT))
            loft([(a,b,height-.026,.033,.03),(a,b-.018,height+.052,.024,.026)],
                 0x683e27 if i==2 else 0xedbd69,PAINT,n=5)
    p.finish('花艺 · 鲜切花与镀锌水桶')

def breakfast(p,swatch,dry):
    loft,tube=shapes(p,swatch)
    h=worktop(p,1.571,.692,.797,0x73452e)+.045
    p.box(0,0,h-.025,1.592,.712,.05,STEEL,brushed)
    x=-.351
    if dry:
        # Flat green bean batter and a T rake laid alongside.
        loft([(x,0,h,.271,.271),(x,0,h+.169,.329,.329),
              (x,0,h+.191,.331,.331),(x,0,h+.191,.313,.313),(x,0,h+.166,.312,.312)],BLACK2,METAL,n=16)
        loft([(x,0,h+.165,.296,.296),(x,0,h+.171,.296,.296)],0xc0aa73,12,n=16)
        tube([(x-.104,.201,h+.222),(x+.319,-.327,h+.232)],.014,stain,6,wood)
        tube([(x-.196,.106,h+.207),(x+.019,.274,h+.208)],.022,tan,6,wood)
        for j in range(5):
            cx=.348+.014*cos(j*4)
            y=.003+.008*sin(j)
            a=h+j*.0242+.007
            loft([(cx,y,a,.233,.231),(cx,y,a+.019,.232,.229)],0xb09a67 if j%2==0 else 0xc4b174,12,n=13)
        p.finish('烙粉铺 · 平鏊、刮板和绿豆皮')
    else:
        # Pan, ladle and oil tea bowls. The front of the bowl is lower
        # than the lip of the wok so the colour of the tea reads from the road.
        loft([(x,0,h,.202,.202),(x,0,h+.107,.206,.206),(x,0,h+.262,.326,.326),
              (x,0,h+.274,.327,.327),(x,0,h+.274,.31,.31),(x,0,h+.129,.209,.209)],0x40342e,brushed,n=16)
        loft([(x,0,h+.193,.256,.256),(x,0,h+.207,.264,.264)],0x8a5a2a,PAINT,n=13)
        tube([(x+.113,0,h+.189),(x+.248,.174,h+.326),(x+.461,.271,h+.583)],.016,STEEL,6)
        tube([(x+.394,.241,h+.503),(x+.509,.29,h+.64)],.023,stain,7,wood)
        for k in (-1,1):
            a=x+k*.311
            tube([(a,-.067,h+.252),(a+k*.048,-.058,h+.322),(a+k*.048,.058,h+.322),(a,.074,h+.252)],.015,BLACK2,5)
        for j in range(3):
            for i in range(2):
                cx=.201+j*.223
                y=.239*i-.143
                loft([(cx,y,h,.046,.046),(cx,y,h+.028,.051,.051),(cx,y,h+.092,.099,.099),
                      (cx,y,h+.097,.098,.098),(cx,y,h+.093,.091,.091)],0xe9dcca,PAINT,n=8)
                loft([(cx,y,h+.08,.092,.092),(cx,y,h+.087,.097,.097)],0x30517d,PAINT,n=8,close=False)
                loft([(cx,y,h+.093,.094,.094),(cx,y,h+.094,.093,.093)],0xb99043,PAINT,n=8)
        p.finish('油茶铺 · 双耳茶锅和蓝边瓷碗')

def pole(p,swatch):
    loft,tube=shapes(p,swatch)
    red,blue,white=0xcd2834,0x275697,0xe9eadb
    for k in (0.,.841):
        p.box(0,-.115,k+.108,.047,.228,.043,STEEL,METAL)
        loft([(0,0,k+y,u,u) for y,u in [(0,.05),(.047,.104),(.101,.115),(.146,.096)]],STEEL,brushed,n=11)
    # A separate helical sleeve so the stripes stay continuous at the seam.
    n=12
    for step in range(8):
        a=tau*step/8
        phi=tau*(step+1)/8
        c=(red,white,blue,white)[step%4]
        def pos(u,t):
            return (.097*cos(u+tau*t/n),.097*sin(u+tau*t/n),.146+t/n*.698)
        for j in range(n):
            p.face([pos(a,j),pos(phi,j),pos(phi,j+1),pos(a,j+1)],swatch(c,13,.168))
    p.finish('理发店 · 三色条纹灯')

def build(Part,swatch):
    for i,(slug,maker) in enumerate([('ricebags',rice),('smokehouse',smoked),('steamers',steamers),
            ('beancurd',press),('bouquets',bouquets),('beanplate',lambda p,s:breakfast(p,s,True)),
            ('oiltea',lambda p,s:breakfast(p,s,False)),('barber',pole)]):
        maker(Part(slug,(27+2*i,-23,0)),swatch)

