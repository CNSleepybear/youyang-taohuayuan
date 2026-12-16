"""Two original street vehicles in metres. Use with build_street.py.

Longitudinal sections are measured forwards (d). Open wheel housings, the
hood, the door skins and all window reveals share their boundary samples.
The export splits the two-sided glass from the opaque body at runtime.
"""
from math import cos, sin, sqrt, pi, tau

PAINT, TWO_TONE, GLASS, METAL, LIGHT = 22, 23, 48, 11, 5


def mix(a, b, f):
    return a + (b-a)*f


def steps(a, b, count):
    return [mix(a, b, i/count) for i in range(count+1)]


def pairs(v):
    return zip(v, v[1:])


def vehicle(Part, swatch, van, distant=False):
    key = ('van' if van else 'sedan')+('far' if distant else '')
    p = Part(key, (16 if van else 12, -15 if distant else -10, 0))
    # The axle centres are shared with town/cars.js. Leave a real gap for
    # suspension travel between the top of the tyre and the painted lip.
    L, w, r = (2.372, .946, .352) if van else (2.214, .893, .318)
    wheels = (-1.391, 1.467) if van else (-1.323, 1.393)
    opening = r + .052
    end = L - .117
    body = swatch(0xf6f6f6, PAINT)
    lower = swatch(0xf1f1f2, TWO_TONE)
    black = swatch(0x13191c, 0)
    felt = swatch(0x303035, 0)
    rubber = swatch(0x21272a, 0)
    chrome = swatch(0xc2c6c8, METAL)
    satin = swatch(0x70757a, METAL)
    # The street-level model uses real glass, while the distant LOD keeps
    # the pane outline and swaps the hidden cabin for an opaque reflection.
    glass = swatch(0x283e4a, GLASS, .51)
    smoke = swatch(0x172831, GLASS, .66)
    frontglass = swatch(0x355363, GLASS, .41)
    if distant:
        glass = swatch(0x263239,7,.064)
        smoke = swatch(0x182933,7,.031)
        frontglass = swatch(0x30404c,7,.086)
    lamp = swatch(0xe5edf4, LIGHT, 1.06)
    amber = swatch(0xf68e32, LIGHT, .37)
    brake = swatch(0xee2927, LIGHT, .93)
    tip = swatch(0xf2f3f6, LIGHT, 2.51)
    box = p.box

    def patch(a, b, c, d, m, flip=False):
        p.face([a, d, c, b] if flip else [a, b, c, d], m)

    def strip(one, two, material, flip=False):
        for (a, b), (d, c) in zip(pairs(one), pairs(two)):
            patch(a, b, c, d, material, flip)

    def curve(points, width, color, shader=0, n=5):
        # Small flexible trim follows the surface rather than penetrating it.
        if distant:
            return
        from mathutils import Vector
        pts = [Vector(a) for a in points]
        before = None
        for j, ctr in enumerate(pts):
            axis = (pts[min(j+1, len(pts)-1)] - pts[max(0, j-1)]).normalized()
            v = axis.cross(Vector((1,0,0)) if abs(axis.x)<.92 else Vector((0,0,1))).normalized()
            if j:
                v = (prior - axis*prior.dot(axis)).normalized()
            u = axis.cross(v)
            ring = [ctr+width*(cos(a)*v+sin(a)*u) for a in steps(0, tau, n)]
            if j:
                strip(before, ring, swatch(color, shader))
            before, prior = ring, v

    # Sections through the door swage, shoulder, sill and corner return.
    def waist(d):
        t = d/L
        if van:
            return 1.083-.037*t-.212*max(.0,t)**3
        return 1.002-.047*t-.247*max(0.,t)**2-.086*max(0.,-t)**3

    def shoulder(d):
        t = max(0., (abs(d)-end+.431)/.431)
        return w-.027*(d/L)**2-(.196 if van else .224)*(1-sqrt(max(0., 1-.978*t*t)))

    def lip(d):
        delta = min(abs(d-x) for x in wheels)
        return r+sqrt(max(.0, opening**2-delta**2)) if delta<=opening+.00001 else .164

    def section(d):
        top = waist(d)
        seam = top-.124
        if distant:
            return [.164,.202,.369,seam,top-.039,top]
        return [.164,.193,.232,.273,.331,mix(.331,seam,.21),mix(.331,seam,.62),
                seam-.042, seam-.009, seam, top-.063, top-.029, top]

    def cheek(d, z):
        part = (z-.164)/(waist(d)-.164)
        rise = max(0., 1-abs(waist(d)-z-.114)/.066)
        bulge = .017*sin(pi*part)+.007*rise-.067*(1-part)**6-.056*part**10
        radial = min(abs(d-k) for k in wheels)
        return shoulder(d)+bulge+.019*max(0.,1-abs(radial-.27)*2.27)

    def side(k, d, z, off=0.):
        return (k*(cheek(d,z)+off), -d, z)

    def tip_at(k, u, z, off=0.):
        # The bonnet is crowned across its width. Lift the last bumper
        # ring to the exact same section at the hood and tailgate.
        rise = max(0.,1.-(waist(k*end)-z)/.143)**2
        return (u*cheek(end*k,z), -k*(end+.117*(1.-u*u)+off), z+bulge(u)*rise)

    def bulge(u):
        return .047*(1-u*u)+.012*max(0.,1.-abs(abs(u)-.681)*8)

    def deck(u, d, extra=0.):
        z = waist(d)
        return (u*cheek(d, z),-d-extra,z+bulge(u))

    front, rear = (1.291,-2.047) if van else (.994,-1.692)
    all_d = set([-end,rear,-.8,-.3,.0,.24,.72,front,end])
    for k in [-1,1]:
        all_d.update(k*v for v in (end-.025,end-.059,end-.106,end-.192,end-.286,end-.431))
    n_arch=9 if distant else 18
    for center in wheels:
        all_d.update(center+opening*cos(v) for v in steps(0, pi, n_arch))
    ends = sorted(round(d,7) for d in all_d)
    skins = [rubber,satin,lower,lower,lower,lower,lower,lower,lower,body,body,body]
    if distant:
        skins = [rubber,lower,lower,body,body]
    for k in [-1,1]:
        for a,b in pairs(ends):
            # At each shoulder duplicate the end column down to the sill.
            # The discontinuity creates a true cutout rather than a disk.
            in_arch = lip((a+b)/2)>.165
            def sections(d):
                bottom = lip(d) if in_arch else .164
                return [side(k,d,max(bottom,z)) for z in section(d)]
            line_a, line_b = sections(a), sections(b)
            for j, mat in enumerate(skins):
                if line_a[j]==line_a[j+1] and line_b[j]==line_b[j+1]:
                    continue
                patch(line_a[j], line_b[j], line_b[j+1], line_a[j+1], mat, k>0)
        for center in wheels:
            if distant:
                p.face([(k*(w-.18), -center+opening*cos(u),r+opening*sin(u))
                        for u in steps(0,tau,16)[:-1]],black)
                continue
            def arch(radius, inset):
                def point(angle):
                    d = center+radius*cos(angle)
                    z = r+radius*sin(angle)
                    return side(k, d, z, inset)
                arc=[point(a) for a in steps(0, pi, 18)]
                return [side(k,center+radius,.164,inset),*arc,side(k,center-radius,.164,inset)]
            strip(arch(opening+.039,.003),arch(opening+.012,.011),lower,k>0)
            strip(arch(opening+.012,.011),arch(opening,.003),lower,k>0)
            strip(arch(opening,.003),arch(opening,-.026),rubber,k>0)
            strip(arch(opening,-.026),arch(opening,-.261),black,k>0)
            p.face([(k*(w-.246),-d,z) for d,z in
                    [(center+opening,.161),*[(center+opening*cos(a),r+opening*sin(a))
                    for a in steps(0,pi,18)],(center-opening,.161)]],black)
        for y,z in pairs(section(k*end)):
            u = steps(-1,1,18)
            mat = rubber if y<.18 else body if y>=waist(k*end)-.125 else lower
            strip([tip_at(k, x, y) for x in u],[tip_at(k, x, z) for x in u],mat,k<0)
    box(0,0,.179,1.294,2*L-.339,.043,0x1a2023,bevel=.101)
    # Panel gap follows the outer edge of the pressed hood.
    us = steps(-1,1,8 if distant else 18)
    for k in [-1,1]:
        ds = [d for d in ends if d>=front or d<=rear]
        ds = [d for d in ds if d*k>0]
        def top(d,u):
            t = max(0.,1.-(end-abs(d))/.439)
            return deck(u,d,k*.117*(1.-u*u)*t*t)
        for a,b in pairs(ds):
            strip([top(a,u) for u in us],[top(b,u) for u in us],body,True)
        if k>0:
            for sign in [-1,1]:
                curve([top(d,.818*sign) for d in ds],.0053,0x4d5152)
    p.finish('钣金与前后轮拱')

    # Glazing is its own skin. Side windows taper towards the rear but their
    # vertical B-pillar stays close to the door shut line at all heights.
    max_z = 1.833 if van else 1.464
    rfront,rback = (.663,-1.914) if van else (.201,-.884)

    def limits(t):
        return (mix(rear,rback,t)-.043*sin(pi*t),mix(front,rfront,t)+.034*sin(pi*t))

    def roof_z(f):
        return max_z-.068-(.028 if van else .048)*(2*f-1)**2

    def sidewin(k,d,t,inset=0.):
        d0,d1 = limits(t)
        q = (d-d0)/(d1-d0)
        z = mix(waist(d),roof_z(q),t)+.023*sin(pi*t)
        wide = mix(cheek(d,waist(d)),w*(.796 if van else .703),t)
        wide+=.043*sin(t*pi)
        return (k*(wide-inset), -d, z)

    def screen(k,t,u,out=0.):
        d = limits(t)[1 if k>0 else 0]
        edge = sidewin(1,d,t)
        bul = .078*(1-u*u)*sin(t*pi*.93)
        z = edge[2]+mix(bulge(u),.068*(1.-u*u),t)
        return (edge[0]*u,edge[1]-k*(bul+out),z)

    ts = [0,.044,.061,.109,.244,.457,.684,.823,.896,.924,.961,.989,1]
    for k in [-1,1]:
        def width(t):
            a,b = limits(t)
            centre = mix(.147,-.071,t) if van else mix(-.127,-.28,t)
            end_lip = a+(.142 if van else mix(.41,.174,t))
            return [a,end_lip-.03,end_lip,end_lip+.012,
                    mix(end_lip,centre,.305),mix(end_lip,centre,.666),
                    centre-.066,centre+.068,mix(centre,b,.367),
                    mix(centre,b,.671),b-.08,b-.053,b]
        for j,(t,v) in enumerate(pairs(ts)):
            inset=.0
            x,y = width(t),width(v)
            for i in range(len(x)-1):
                m = smoke if i<6 else glass
                if j<1 or j>=11 or i in (0,11):
                    m=body
                elif j in (1,10) or i==1:
                    m=chrome
                elif i in (2,6,10) or j in (2,9):
                    m=black
                elif (i==3 and j>=7) or (j==8 and i==9):
                    m=rubber
                patch(sidewin(k,x[i],t),sidewin(k,x[i+1],t),
                      sidewin(k,y[i+1],v),sidewin(k,y[i],v),m,k>0)
            for i,(u1,u2) in enumerate(pairs(us)):
                m=frontglass if k>0 else smoke
                if j==11 or i in (0,17):
                    m=body
                elif j in (0,1,10):
                    m=rubber
                elif j==9 or (i in (1,16) and j==8):
                    m=black
                patch(screen(k,t,u1),screen(k,t,u2),screen(k,v,u2),screen(k,v,u1),m,k<0)
        curve([screen(k,t,.885,.003) for t in ts[1:-2]],.011,0x252a2e)
        curve([screen(k,t,-.885,.003) for t in ts[1:-2]],.011,0x252a2e)
        # Flush handles, seals and behind-the-wheel door seams.
        mid=.147 if van else -.127
        for d,rake in [(front-.091,.011),(mid,-.026),(rear+(.681 if van else .552),.241)]:
            seam=[]
            for j in range(16):
                t=j/15
                z=.229+(waist(d)-.209)*t
                offset=d+rake*(1-t)**2
                if z>=lip(offset)-.02:
                    seam.append(side(k,offset,z,.005))
            if len(seam)>1:
                curve(seam,.0055,0x333941)
        for d in ([.272,-1.022] if van else [.018,-.994]):
            h=waist(d)-.148
            x=cheek(d,h)
            box(k*(x+.006),d,h,.023,.193,.041,0x1b2328,bevel=.008)
            box(k*(x+.024),d,h+.011,.046,.166,.029,0xd1d1cb,METAL,bevel=.019)
            box(k*(x+.048),d-.049,h+.011,.003,.005,.028,0x333739)
        if van:
            curve([side(k,d,waist(d)-.167,.009) for d in steps(-1.883,-.204,9)],.012,0x393f41)
    def crown(u,f):
        # At f = 0 and 1 the screen shares the end ring with the roof.
        d=mix(rback,rfront,f)
        bul=.078*(1-u*u)*sin(.93*pi)*(2*f-1)
        return (w*(.796 if van else .703)*u,-d-bul,roof_z(f)+.068*(1-u*u))
    for a,b in pairs(steps(0,1,4 if distant else 9)):
        strip([crown(u,a) for u in us],[crown(u,b) for u in us],body,True)
    for u in [-.911,.911]:
        curve([crown(u,f) for f in steps(0,1,11)],.007,0x495053)
    for u in [-.489,.326]:
        curve([screen(1,mix(.126,.199,j),u-.267+.457*j,.013) for j in steps(0,1,6)],.009,0x1b1e21)
        curve([screen(1,mix(.17,.235,j),u-.261+.625*j,.022) for j in steps(0,1,8)],.013,0x161b1e)
    # Driver's mirror and roof aerial and mounts.
    box(0, rfront-.048, max_z-.115,.231,.051,.061,0x212629,bevel=.017)
    box(0, rfront-.079, max_z-.115,.217,.013,.052,0x748189,7)
    box(0, rfront-.047, max_z-.063,.03,.024,.068,0x272c2f)
    if van:
        for k in [-1,1]:
            box(k*.654,-.527,max_z-.016,.054,2.08,.052,0x495155,METAL,bevel=.023)
            for d in [-1.476,.421]:
                box(k*.654,d,max_z-.069,.078,.148,.094,0x303837,bevel=.025)
    else:
        curve([(0,.701,1.41),(0,.731,1.491),(0,.801,1.534)],.016,0x232932)
    p.finish('顶棚 · 玻璃 · 饰条 · 雨刷')

    if distant:
        for k in [-1,1]:
            box(k*(w+.081),front-.213,waist(front-.213)+.073,.231,.149,.127,0xdfdfdf,PAINT)
            u=steps(-1,1,8)
            strip([tip_at(k,x,.397,.017) for x in u],[tip_at(k,x,.563,.017) for x in u],black,k<0)
            for side in [-1,1]:
                xs=[side*x for x in steps(.59,1,4)]
                z=.542 if k>0 else .679
                strip([tip_at(k,x,z,.024) for x in xs],[tip_at(k,x,z+.081,.024) for x in xs],
                      lamp if k>0 else brake,k*side<0)
        p.finish('远处车灯和后视镜')
        return
    # Interior surfaces and adjustable headrests are visible through all four
    # windows. The dashboard stays below the lower edge of the windscreen.
    hip = .327 if van else .035
    seat = .709 if van else .481
    dash = hip+.58
    box(0,-.138,.311,1.46,2.774,.098,0x242729)
    box(0,dash,.814 if van else .752,1.572,.56,.212,0x252a30,bevel=.12)
    box(0,dash,.931 if van else .867,1.56,.529,.031,0x373b3c,bevel=.13)
    for k in [-1,1]:
        box(.779*k,-.262,.597,.068,2.554,.592,0x292d31,bevel=.031)
        box(.736*k,.035,.681,.107,.643,.088,0x383e42,bevel=.038)
    for d in ([hip,hip-.808,hip-1.631] if van else [hip,hip-.771]):
        for k in [-1,1]:
            x=.403*k
            box(x,d+.103,seat-.045,.452,.489,.131,0x3a4043,bevel=.08)
            box(x,d-.115,seat+.241,.482,.168,.623,0x303437,bevel=.072)
            box(x,d-.017,seat+.256,.36,.047,.484,0x424549,bevel=.022)
            for o in [-.084,.084]:
                box(x+o,d-.137,seat+.582,.016,.018,.125,0xbdbdbb,METAL)
            box(x,d-.141,seat+.697,.267,.139,.201,0x33383d,bevel=.059)
            box(x,d-.067,seat+.696,.224,.025,.173,0x46474a,bevel=.009)
    steer = 1.086 if van else .901
    def rim(t):
        return (-.389+.178*cos(t), -hip-.311-.066*sin(t),steer+.161*sin(t))
    curve([rim(v) for v in steps(0,tau,24)],.019,0x202329)
    box(-.389,hip+.326,steer,.162,.082,.102,0x35393a,bevel=.026)
    box(-.389,hip+.317,steer,.33,.034,.057,0x24282a,bevel=.016)
    box(-.389,hip+.406,steer-.104,.086,.235,.142,0x2e3436,bevel=.034)
    box(-.389,dash-.193,steer-.011,.318,.149,.122,0x272a2c,bevel=.06)
    box(0,dash-.277,steer-.043,.236,.042,.142,0x202428,bevel=.019)
    box(0,dash-.301,steer-.043,.218,.012,.123,0x547c88,LIGHT,.291)
    p.finish('乘员舱与仪表')
    # Folded, two-piece wing mirrors. A highlight on the upper shell and
    # a smoked lens recessed in the black return.
    for k in [-1,1]:
        mx=k*(w+.094)
        d=front-.213
        h=waist(d)+.073
        curve([(k*(w-.115),-d-.083,h-.068),(k*(w+.026),-d,h-.026),(mx,-d,h)],.031,0x252d32,n=7)
        def mirror(t):
            return [(mx+.136*cos(u)*cos(t),-d+.008+.097*sin(u)*cos(t),h+.076*sin(t))
                    for u in steps(0,tau,13)]
        for a,b in pairs(steps(-pi/2,pi/2,8)):
            strip(mirror(a),mirror(b),body if a>=0 else black)
        def circle(radius,o):
            return [(mx+.115*cos(u)*radius,-d+.092+o+.028*abs(cos(u)),h+.052*sin(u)*radius)
                    for u in steps(0,tau,16)]
        strip(circle(1,.006),circle(.883,.007),rubber)
        p.face(circle(.883,.009),swatch(0x677e8b,7,.12))
        curve([(mx+.136*cos(u),-d+.008+.098*sin(u),h) for u in steps(pi,tau,9)],.006,0xe2e0d8,METAL)
    p.finish('外后视镜')

    # A grille, a low intake and curving lamps built to the bumper profile.
    # The upper light pipe and the two reflector bowls are separate parts.
    for k in [1,-1]:
        front_end=k>0
        a = .435 if front_end else .494
        if front_end:
            def grill(u,t,o):
                return tip_at(1,u*mix(.491,.642,t),.449+.172*t-.029*(1-u*u),o)
            for i in range(6):
                v=i/6
                strip([grill(u,v,.014) for u in us],[grill(u,v+1/6,.014) for u in us],black)
                curve([grill(u,v+.09,.021) for u in us],.007,0x6d7881 if i<5 else 0xcad0ca,METAL)
            for t in [0,1]:
                curve([grill(u,t,.027) for u in us],.009,0xacb4b3,METAL)
            for j in range(4):
                def vent(u,t):
                    return tip_at(1,u*(.711-.118*t),.218+t*.111,.013)
                strip([vent(u,j/4) for u in us],[vent(u,(j+1)/4) for u in us],rubber)
                curve([vent(u,j/4) for u in us],.006,0x586268)
        else:
            curve([tip_at(-1,u,.702-.047*(1-u*u),.018) for u in us],.013,0xb4b5b4,METAL)
            curve([tip_at(-1,u,.316-.041*(1-u*u),.011) for u in us],.007,0x343a3b)
            for j in [-1,1]:
                box(j*.398,-L+.021,.183,.124,.137,.066,0x787772,METAL,bevel=.028)
                box(j*.398,-L-.049,.182,.096,.009,.043,0x191d1e)
        # Front badge and trunk latch.
        p.disc(0,k*(L+.029),.565 if front_end else .731,.058,k*.019,0xced5d6,METAL,sides=24)
        p.disc(0,k*(L+.049),.565 if front_end else .731,.046,k*.006,0x23313c,METAL,sides=21)
        p.disc(0,k*(L+.056),.565 if front_end else .731,.023,k*.004,0xbac1be,METAL,sides=12)
        for sign in [-1,1]:
            def light(u,t,layer):
                # A continuous path around the corner: u=.6 lands on the
                # shared side ring; outside it the light runs along the wing.
                u0=min(1,u/.6)
                extra=max(0.,u-.6)/.4
                z=(.519 if front_end else .621)+.091*u+.031*extra+t*(.127-.079*extra)
                if u<=.6:
                    return tip_at(k,sign*mix(.593 if front_end else .458,1,u0),z,.008+layer)
                d=k*(end-.325*extra)
                x,y,z=side(sign,d,z,layer+.006)
                return x,y-.009*k*(1-extra),z
            def band(t,b,o,m,left=0,right=1):
                samples=[u for u in [left,.118,.28,.45,.6,.638,.692,.762,.837,.928,right] if (left<u<right) or u==left or u==right]
                samples=sorted(set(samples))
                strip([light(u,t,o) for u in samples],[light(u,b,o) for u in samples],m,k*sign<0)
            band(-.079,1.071,.001,black)
            band(.018,.899,.009,satin if front_end else swatch(0x72191c, 0))
            band(.163,.782,.014,black if front_end else brake,.074,.836)
            band(.753,.882,.02,tip if front_end else brake,.04,.984)
            band(.149,.313,.021,amber if front_end else swatch(0x8a1719, 0),.651,.935)
            if front_end:
                for j in [.243,.503]:
                    for rad,off,m in [(.131,.021,satin),(.105,.025,black),(.079,.029,chrome),(.057,.033,lamp),(.049,.037,swatch(0x728e9c,METAL)),(.022,.041,tip)]:
                        p.face([light(j+rad*cos(u),.422+rad*2.142*sin(u),off)
                                for u in steps(0,tau,13)[:-1]],m)
                def fog(x,t):
                    return tip_at(1,sign*(.66+x*.281),.259+.148*t+.036*x,.013)
                strip([fog(x,0) for x in steps(0,1,5)],[fog(x,1) for x in steps(0,1,5)],black,sign<0)
                curve([tip_at(1,sign*(.695+x*.212),.35+.036*x,.024) for x in steps(0,1,4)],.012,0xa7adab,METAL)
            else:
                band(.176,.552,.021,swatch(0xd1d6d2, 0),.11,.288)
                curve([tip_at(-1,sign*u,.319,.019) for u in steps(.66,.914,5)],.014,0x911910)
        # Plate support, leaving the letters for the local canvas atlas.
        box(0,k*(L+.029),a,.474,.052,.168,0x20282e,bevel=.015)
    p.finish('组合灯 · 进气格栅 · 饰件')

