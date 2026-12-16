"""Blender inserts for the road level of Bijin Plaza (metres, Z up)."""
from math import pi, tau, cos, sin
from mathutils import Vector

PAINT, LIGHT, GLASS, METAL, LETTER, ENAMEL = 0, 5, 7, 11, 13, 22
BLACK, BLACK2, RUBBER, STEEL = 0x232324, 0x393736, 0x171718, 0xa0a09a


def shapes(part, swatch):
    def loft(sections, color, shader=PAINT, strength=0, n=10, axis=2, close=True):
        # Sections are centre X,Y,Z and the two transverse radii.
        mat = swatch(color, shader, strength)
        last = None
        for x, y, z, a, b in sections:
            ring = []
            for i in range(n):
                f = tau*i/n
                u, v = a*cos(f), b*sin(f)
                delta = ((0,u,v), (v,0,u), (u,v,0))[axis]
                ring.append((x+delta[0],y+delta[1],z+delta[2]))
            if last is None:
                if close:
                    part.face(ring[::-1], mat)
            else:
                for i in range(n):
                    part.face([last[i-1], last[i], ring[i], ring[i-1]], mat)
            last = ring
        if close:
            part.face(last, mat)

    def tube(pts, r, color, n=6, shader=METAL):
        mat = swatch(color, shader)
        pts = list(map(Vector,pts))
        ref, last = Vector((1,0,0)), None
        for j, p in enumerate(pts):
            t = (pts[min(j+1,len(pts)-1)]-pts[max(j-1,0)]).normalized()
            if abs(ref.dot(t)) > .99:
                ref = Vector((0,1,0))
            v = t.cross(ref).normalized()
            ref = v.cross(t)
            ring = [p + r*(ref*cos(tau*i/n)+v*sin(tau*i/n)) for i in range(n)]
            if last:
                for i in range(n):
                    part.face([last[i-1],last[i],ring[i],ring[i-1]], mat)
            elif part.name=='riverkiosk':
                part.face(ring[::-1],mat)
            last = ring
        if last and part.name=='riverkiosk':
            part.face(last,mat)
    return loft, tube


def scooter(p, swatch):
    loft, tube = shapes(p, swatch)
    # Wheels and alloy rims with a continuous rounded contact patch.
    for y in [-.594, .595]:
        for section, col, shader in [
            ([(.141,-.042),(.179,-.061),(.219,-.032),(.222,.018),(.194,.055),
              (.148,.046),(.141,-.042)],RUBBER,PAINT),
            ([(.143,-.038),(.151,-.036),(.153,.036),(.143,.038),(.13,.023),
              (.13,-.023),(.143,-.038)],0x999893,METAL),
        ]:
            loft([(x,y,.222,r,r) for r,x in section], col, shader, n=24, axis=0, close=False)
        loft([(-.079,y,.222,.072,.072),(.079,y,.222,.072,.072)], BLACK2, METAL, axis=0)
        for k in range(6):
            f = k*pi/3
            tube([(0,y,.222), (0,y+.148*cos(f),.222+.148*sin(f))], .013, STEEL, 5)
        for x in [-.09,.09]:
            tube([(x,y,.221),(x,-.396 if y < 0 else .372,.684)],.026,BLACK2)
        # Powder-coated fenders follow the tyres. Ends are left open.
        # A pressed-steel mudguard with a crown across the wheel.
        for j in range(4):
            a,b = -1.36+.68*j,-.68+.68*j
            def arch(u,t):
                rad = .245+.018*cos(u)
                return (.082*sin(u),y-rad*cos(t),.222+rad*sin(t))
            for i in range(13):
                f=.127+i*.184
                p.face([arch(a,f),arch(b,f),arch(b,f+.184),arch(a,f+.184)],swatch(BLACK2,ENAMEL))
        tube([(.081,y-.081,.271),(.107,y,.223),(.09,y+.086,.243)],.013,STEEL,5)
        loft([(-.096,y,.222,.037,.037),(-.111,y,.222,.028,.028)],STEEL,METAL,n=8,axis=0)
    p.finish('轮胎 · 六辐轮毂 · 前叉')
    p.box(0,-.008,.202,.388,1,.081,BLACK2,PAINT,bevel=.054)
    p.box(0,.054,.254,.348,.703,.039,0x242425,PAINT,bevel=.047)
    tube([(-.11,.083,.216),(-.218,.15,.023),(-.254,.245,.015)],.015,BLACK)
    for side in [-1,1]:
        tube([(side*.197,-.37,.283),(side*.197,-.261,.214),(side*.197,.264,.214)],.011,0x8e8374)
        for i in range(3):
            tube([(side*(.166-.027*i),-.158,.278),(side*(.166-.027*i),.206,.278)],.005,0x47443f,4)
    tint = 0xd4d7cf
    def shell(section,col=tint,k=ENAMEL):
        loft([(0,y,z,w,r) for z,y,w,r in section],col,k,n=20)
    shell([(.228,-.342,.154,.084),(.309,-.383,.206,.118),(.42,-.448,.225,.131),
           (.571,-.514,.245,.152),(.714,-.538,.246,.145),(.782,-.531,.241,.137),
           (.836,-.5,.21,.11),(.866,-.486,.181,.093),(.879,-.465,.081,.061)])
    shell([(.272,-.224,.147,.037),(.47,-.314,.212,.041),(.721,-.389,.209,.047),
           (.818,-.392,.184,.042),(.836,-.398,.113,.027)],BLACK2,PAINT)
    shell([(.243,.337,.174,.196),(.328,.365,.203,.258),(.476,.42,.232,.356),
           (.571,.448,.251,.415),(.645,.478,.245,.443),(.689,.462,.223,.39)])
    shell([(.677,.45,.223,.41),(.697,.451,.233,.432),(.721,.452,.238,.441),
           (.746,.434,.229,.422),(.781,.468,.209,.381),(.795,.486,.165,.307),
           (.801,.511,.093,.236)],BLACK,PAINT)
    shell([(.616,.861,.155,.033),(.671,.893,.197,.047),(.693,.881,.171,.032)],0x8b1711,GLASS)
    shell([(.598,.854,.155,.033),(.617,.884,.173,.038)],0x625950,METAL)
    p.box(0,-.866,.488,.232,.033,.145,0x3d7c75,METAL,bevel=.012)
    for k in [-1,1]:
        p.box(.078*k,-.887,.537,.017,.009,.011,0xabab9e,METAL)
    tube([(0,-.5,.78),(0,-.446,.999)],.045,BLACK)
    shell([(.907,-.487,.109,.081),(.921,-.49,.161,.099),(.962,-.493,.198,.124),
           (1.01,-.505,.221,.134),(1.054,-.498,.199,.134),(1.079,-.48,.147,.116),
           (1.087,-.459,.092,.087)])
    # Stepped chromed ring, seal, reflector and a shallow convex lens.
    def headlamp(profiles,col,k):
        loft([(0,y,1.004,a,b) for y,a,b in profiles],col,k,n=24,axis=1)
    headlamp([(-.614,.073,.119),(-.637,.084,.138),(-.653,.081,.132)],0x383635,PAINT)
    headlamp([(-.649,.078,.132),(-.658,.081,.131),(-.666,.066,.117)],0xa6a19a,METAL)
    headlamp([(-.665,.067,.117),(-.672,.058,.098),(-.681,.029,.058),(-.682,.009,.026)],0x859598,GLASS)
    for j in range(5):
        z=.966+.017*j
        tube([(-.08,-.673,z),(0,-.683,z),(.08,-.673,z)],.0023,0xc4c7bc,3)
    shell([(1.049,-.394,.099,.071),(1.083,-.411,.085,.066)],0x292a2b,METAL)
    shell([(1.084,-.403,.078,.052),(1.09,-.406,.07,.051)],0x45656a,GLASS)
    for k in [-1,1]:
        tube([(k*.1,-.49,1.006),(k*.244,-.423,.997),(k*.378,-.391,.995)],.017,STEEL)
        tube([(k*.251,-.422,.997),(k*.382,-.391,.995)],.024,BLACK)
        tube([(k*.211,-.486,1.001),(k*.252,-.511,.982),(k*.383,-.484,.97)],.009,STEEL,5)
        tube([(k*.251,-.418,1.003),(k*.26,-.417,1.003)],.03,0x686966)
        tube([(k*.225,-.475,.981),(k*.183,-.491,.914),(k*.11,-.421,.829)],.006,BLACK,4)
        tube([(k*.19,-.535,.846),(k*.232,-.553,.775),(k*.24,-.564,.718),
              (k*.218,-.578,.619),(k*.114,-.623,.559),(k*.043,-.65,.562)],.009,STEEL,5)
        tube([(k*.09,-.671,.705),(k*.171,-.649,.718),(k*.208,-.624,.769)],.017,0x2c3030,7)
        tube([(k*.098,-.686,.706),(k*.18,-.664,.729)],.009,0xea9527,6)
        tube([(k*.068,-.679,.641),(0,-.698,.623)],.008,STEEL,5)
        tube([(k*.22,-.451,1.016),(k*.244,-.465,1.18),(k*.302,-.476,1.239)],.009,STEEL,4)
        loft([(k*.304,-.493,1.241,.048,.078),(k*.304,-.456,1.241,.043,.069)],BLACK2,METAL,axis=1,n=16)
        loft([(k*.304,-.456,1.241,.041,.067),(k*.304,-.451,1.241,.039,.064)],0x94a0a0,GLASS,axis=1,n=16)
        tube([(k*.171,.705,.741),(k*.223,.845,.768),(k*.211,.893,.779)],.011,STEEL,5)
        tube([(k*.16,.71,.738),(k*.192,.887,.808),(0,.929,.814)],.016,STEEL,5)
        tube([(k*.237,.487,.537),(k*.235,.367,.539),(k*.194,.221,.517)],.013,0x756d59,4)
    p.finish('电动车 · 脚撑 · 漆壳 · 后视镜')


def lamp(p, swatch):
    loft,tube = shapes(p,swatch)
    dark = 0x2a3134
    loft([(0,0,z,r,r) for z,r in [(0,.219),(.13,.214),(.19,.184),(.71,.143),(.94,.094),
                                  (1,.11),(1.109,.076),(4.04,.068),(4.2,.121),(4.32,.072)]],dark,METAL)
    for k in range(4):
        a = pi*k*.5
        x,y = cos(a),sin(a)
        tube([(x*u,y*u,z) for u,z in [(0,3.85),(.231,3.88),(.426,4.02),(.518,4.209),(.544,4.461)]],.034,dark)
    for x,y,z in [(.544,0,4.43),(-.544,0,4.43),(0,.544,4.43),(0,-.544,4.43),(0,0,4.82)]:
        if z > 4.8:
            tube([(0,0,4.2),(0,0,z)],.042,dark)
        loft([(x,y,z+h,r,r) for h,r in [(-.09,.04),(.031,.087),(.14,.114),(.167,.129)]],dark,METAL)
        loft([(x,y,z+h,r,r) for h,r in [(.166,.102),(.445,.139),(.554,.095),(.591,.027)]],0xffd494,LIGHT,1.43)
        loft([(x,y,z+h,r,r) for h,r in [(.478,.146),(.529,.118),(.601,.042),(.654,.02)]],0x8c7254,METAL)
    p.finish('碧津广场 · 五头庭院灯')


def build(Part,swatch):
    scooter(Part('moped', (16,-17,0)),swatch)
    lamp(Part('bijinlamp', (20,-17,0)),swatch)
    title = Part('tailor', (29,-17,0))
    for i,zh in enumerate('老裁缝家纺'):
        u = (i-2)*2.047
        title.box(u,-.042,0,.066,.145,1.54,0x868079,METAL)
        title.letters(zh,'simhei.ttf',u,.044,0,1.34,1.4,0xa52424,.27,.138)
    for index,(name,caption,color) in enumerate([
            ('huisheng','汇升广场',0xe9b764),('yashen','亚伸广场',0xf1cf92),
            ('jiahui','佳惠超市',0xfff8ec)]):
        board=Part(name,(29,-21-index*4,1.7))
        for i,letter in enumerate(caption):
            x=(i-1.5)*3.176
            board.box(x,-.031,0,.132,.19,2.19,0x777068,METAL)
            board.letters(letter,'simhei.ttf' if index==2 else 'simkai.ttf',
                          x,.077,0,2.089,1.994,color,.32,.182)

