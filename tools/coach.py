"""Ten metre interurban coach, +d towards the windscreen, +x to the entry."""
import math
from math import sin, cos, pi

ink, rubber, chrome = 0x243139, 0x181c1f, 0xbec6c6
shell, silver, white = 0xe6e9df, 0x95a2a3, 0xf7f5e9
frame, lamp, coat, stripe = 11, 5, 22, 23
axles = (-2.984, 2.692)


def build(Part, swatch):
    p = Part('coach', (57, 59, 0))
    box = p.box

    def panel(points, color, mat=0):
        p.face([(x, -d, y) for x, d, y in points], swatch(color, mat))

    def corners(z, w, front, back, r):
        pts = []
        for k in range(4):
            h = w-r if k in (0, 3) else r-w
            d = front-r if k > 1 else back+r
            for j in range(5):
                t = (.5*k+j/8)*pi
                pts.append((h+r*cos(t), d-r*sin(t), z))
        return pts

    def fairing(rings):
        last = None
        for z, w, f, a, r, color, mat in rings:
            pts = corners(z, w, f, a, r)
            if last:
                for i in range(len(pts)):
                    panel([last[i-1], last[i], pts[i], pts[i-1]], color, mat)
            else:
                panel(pts[::-1], rubber)
            last = pts
        panel(pts, color, mat)

    fairing([
        (2.904, 1.241, 5.05, -5.13, .361, rubber, frame),
        (3.002, 1.248, 5.033, -5.125, .34, ink, frame),
        (3.063, 1.245, 5.012, -5.11, .339, silver, frame),
        (3.198, 1.216, 4.953, -5.062, .338, shell, coat),
        (3.261, 1.168, 4.837, -5.004, .324, shell, coat),
        (3.312, 1.016, 4.737, -4.928, .284, shell, coat)
    ])
    box(0, -.631, 3.414, 1.894, 4.766, .201, 0xb7bcb9, frame, bevel=.174)
    for d in (-2.05, -.591, .866):
        p.slab([(.537*cos(i*pi/16), d-.537*sin(i*pi/16)) for i in range(32)],
               3.51, 3.52, ink, frame)
        for i in range(-6, 7):
            box(0, d+i*.078, 3.528, 2*math.sqrt(.554**2-(i*.078)**2), .026, .018, silver, frame)
    box(0, 3.298, 3.373, 1.293, 1.062, .133, silver, frame, bevel=.087)
    box(0, 3.298, 3.449, 1.166, .929, .032, shell, frame, bevel=.064)
    p.finish('客运 · 车顶曲面和冷凝器')

    # Through openings in the skirt for both wheel housings, raised rakes
    # above the engine, and a separate boarding well towards the front.
    box(0, -.316, .664, 1.71, 9.242, .56, ink, 0, bevel=.116)
    box(0, -.58, 1.152, 2.398, 8.955, .167, 0x35373a, 0)
    for k in (-1, 1):
        end = 3.883 if k == 1 else 4.828
        box(1.202*k, (end-4.919)/2, 1.325, .097, end+4.919, .484, shell, coat)
        box(1.246*k, (end-4.919)/2, 1.561, .043, end+4.919, .115, rubber, frame)
        box(1.246*k, -.543, 1.11, .048, 8.481, .084, silver, frame)
        for a, b in [(-4.933, -3.602), (-2.366, 2.074), (3.31, end)]:
            box(1.187*k, .5*(a+b), .689, .118, b-a, .81, shell, coat)
            box(1.241*k, .5*(a+b), .38, .023, b-a, .187, white, stripe)
            box(1.249*k, .5*(a+b), .273, .024, b-a, .044, rubber, frame)
        for d in axles:
            # Arches pass above the rubber at full compression.
            for i in range(18):
                a, b = pi*i/18, pi*(i+1)/18
                for r0, r1, col, mat in [(.503, .538, rubber, 0), (.538, .584, silver, frame),
                                             (.584, .618, shell, coat)]:
                    panel([(1.242*k, d+r*cos(t), .473+r*sin(t))
                           for r,t in [(r0,a), (r0,b), (r1,b), (r1,a)]], col, mat)
                panel([(1.24*k, d+.618*cos(a), .473+.618*sin(a)),
                       (1.24*k, d+.618*cos(b), .473+.618*sin(b)),
                       (1.24*k, d+.618*cos(b), 1.1), (1.24*k, d+.618*cos(a), 1.1)], shell, coat)
                panel([(x*k, d+.503*cos(t), .473+.503*sin(t))
                       for x,t in [(1.25,a), (1.25,b), (.836,b), (.836,a)]], rubber)
            for sign in (-1,1):
                box(k*1.14,d+sign*.555,.385,.208,.12,.229,rubber)
        for i in range(4):
            d = -1.811 + 1.109*i
            box(1.253*k,d,.771,.026,1.092,.569,shell,coat)
            box(1.269*k,d,.91,.019,.202,.078,ink,frame,bevel=.007)
            box(1.281*k,d,.926,.009,.162,.028,silver,frame)
            box(1.266*k,d-.549,.779,.008,.012,.611,ink)
        box(1.247*k, -4.271, .774, .052, 1.149, .542, ink, frame)
        for j in range(10):
            box(1.281*k,-4.271,.532+.054*j,.032,1.149,.022,silver,frame)
        for j in range(5):
            d=-3.86+j*1.73
            box(k*1.267,d,1.232,.033,.146,.05,0xf29121,lamp,.74)
        # Overlapping arcs in the two-tone livery line up over the luggage bays.
        def paint(d, h):
            return (k*(1.285+.004*h), d, 1.309+.085*math.sin(1.041*d)+.178*h)
        for j in range(31):
            d=-4.89+j*.28
            panel([paint(d,0),paint(d+.28,0),paint(d+.28,1),paint(d,1)],white,stripe)
    p.finish('客运 · 行李舱与前后轮眉')

    # A wraparound header and a tilted windscreen. The glazing is a shared
    # transparent pass so that entering the lamp cone also lights the cabin.
    fairing([
        (.26, 1.158, 5.049, 4.814, .11, ink, frame),
        (.309, 1.207, 5.102, 4.77, .155, rubber, frame),
        (.451, 1.248, 5.185, 4.686, .219, shell, coat),
        (.689, 1.263, 5.231, 4.672, .267, shell, coat),
        (.791, 1.252, 5.228, 4.67, .272, white, stripe),
        (.992, 1.24, 5.206, 4.684, .271, shell, coat),
        (1.212, 1.237, 5.169, 4.677, .281, shell, coat),
        (1.293, 1.235, 5.17, 4.671, .281, ink, frame)
    ])
    box(0,4.804,2.857,2.354,.496,.379,ink,frame,bevel=.172)
    box(0,5.046,2.807,1.821,.082,.298,rubber)
    box(0,5.24,.486,1.141,.071,.294,rubber,frame,bevel=.03)
    for j in range(4):
        box(0,5.283,.391+.068*j,1.107,.026,.018,0x536064,frame)
    for j in range(3):
        box(0,5.242,.85+.062*j,1.399,.029,.026,chrome,frame)
    p.disc(0,5.256,.93,.114,.033,chrome)
    p.disc(0,5.295,.93,.086,.012,ink)
    for k in (-1,1):
        a=k*.911
        box(a,5.125,.707,.488,.245,.514,ink,frame,bevel=.085)
        for i in (-1,1):
            p.disc(a+.104*i,5.231,.673,.106,.022,chrome)
            p.disc(a+.104*i,5.257,.673,.078,.011,0xd4e2e7,lamp,.421)
            p.disc(a+.104*i,5.269,.673,.037,.011,0x688697,frame)
        box(a,5.254,.857,.398,.019,.058,0xee9a42,lamp,.616)
        box(a,5.255,.914,.388,.019,.034,white,lamp,.671)
        box(k*1.169,4.877,1.964,.175,.231,1.517,ink,frame,bevel=.069)
        box(k*1.213,4.705,2.063,.098,.25,1.797,shell,coat)
        box(k*1.119,2.676,2.253,.117,.124,1.633,ink)
        # Large coach mirrors hang from arms above the doors.
        box(k*1.302,4.621,2.902,.389,.188,.164,shell,coat,bevel=.056)
        box(k*1.44,4.933,2.901,.151,.689,.115,ink,frame,bevel=.062)
        box(k*1.449,5.255,2.612,.254,.177,.624,ink,frame,bevel=.081)
        box(k*1.449,5.321,2.65,.247,.12,.546,shell,coat,bevel=.057)
        for y,h in [(2.414,.137),(2.693,.365)]:
            box(k*1.449,5.169,y,.196,.029,h,0x95adc2,46,bevel=.011)
    p.finish('客运 · 前围和双层镜')

    # Rear engine cover, louvres, recessed red lamps, a shallow boot lip.
    fairing([
        (.26, 1.164, -4.764, -5.081, .147, rubber, 0),
        (.421, 1.224, -4.728, -5.17, .19, shell, coat),
        (.563, 1.246, -4.721, -5.206, .196, white, stripe),
        (1.632, 1.244, -4.661, -5.193, .233, shell, coat),
        (1.768, 1.232, -4.729, -5.183, .219, ink, frame)
    ])
    box(0,-4.932,2.831,2.382,.433,.318,shell,coat,bevel=.131)
    box(0,-5.186,1.002,1.672,.059,.72,rubber)
    for i in range(9):
        box(0,-5.219,.688+.074*i,1.656,.031,.036,silver,frame)
    box(0,-5.219,.481,.629,.066,.188,ink)
    box(0,-5.158,2.934,.723,.057,.072,0xa41018,lamp,.21)
    for k in (-1,1):
        box(k*1.023,-5.136,1.227,.264,.202,1.204,ink,frame,bevel=.061)
        box(k*1.138,-4.946,2.271,.231,.283,1.381,shell,coat,bevel=.046)
        for i in range(5):
            box(k*1.023,-5.237,.756+.213*i,.192,.034,.189,
                [0xbd2516,0xe8e6db,0xef963d,0xb41f29,0xa81413][i],lamp,.242,bevel=.014)
    p.finish('客运 · 后围与检修百叶')
    cabin(p, swatch)


def cabin(p, swatch):
    box=p.box
    for k in (-1,1):
        for j in range(8):
            d=-4.829+j*1.176
            box(1.207*k,d,2.249,.089,.078,1.379,ink,frame)
            if not j:
                continue
            # Pleated curtains with a narrow gathered band.
            for i in range(-3,4):
                x=k*(1.132-.015*(i%2))
                for z,h,f in [(1.808,.442,.025),(2.131,.237,.018),(2.557,.713,.031)]:
                    box(x,d+i*f,z,.031,f+.006,h,0x678698 if i%2 else 0x476275)
            box(1.12*k,d,2.089,.083,.171,.046,0xe5cfaf)
        box(.824*k,-.716,2.824,.438,8.131,.212,0x767d7e,frame)
        box(.756*k,-.761,2.721,.059,7.944,.029,0xffe6c1,lamp,.484)
        box(1.194*k,-.711,2.929,.158,8.127,.141,ink)
        for j in range(10):
            d=-4.527+.748*j
            for x in (.464,.927):
                v=k*x
                box(v,d,1.453,.407,.467,.142,0x304566,bevel=.064)
                box(v,d-.196,1.791,.412,.135,.786,0x244369,bevel=.049)
                box(v,d-.194,2.164,.378,.154,.216,0xe4e0d9,bevel=.062)
                box(v,d-.273,1.771,.264,.031,.243,0x46576f)
        box(1.187*k,3.911,2.178,.135,.113,1.528,ink,frame)
    # Driver's console, raised seat and three non-slip entry treads.
    box(-.622,4.166,.978,1.22,1.748,.173,ink)
    box(-.434,4.676,1.26,1.453,.464,.312,0x313539,bevel=.069)
    box(-.598,3.741,1.079,.46,.46,.692,0x39393b)
    box(-.598,3.49,1.681,.483,.164,.952,0x3c3934,bevel=.043)
    box(.211,4.716,1.126,.486,.282,.686,ink)
    box(.624,3.246,1.093,1.151,.113,.847,shell,frame)
    for j in range(3):
        box(1.091-j*.262,4.283,.277+.211*j,.281,.855,.162,0x4c5456)
        box(1.184-j*.262,4.283,.366+.211*j,.062,.846,.028,0xddab32)
    for d in [3.883,4.267,4.697]:
        box(1.228,d,1.524,.072,.053,2.481,ink,frame)
    for y in [.334,1.121,2.814]:
        box(1.219,4.281,y,.056,.869,.066,ink,frame)
    for d in (3.931,4.628):
        box(1.123,d,1.687,.052,.058,1.498,0xe09e37,frame)
    p.finish('客运 · 高靠背座席、束帘和踏板')

