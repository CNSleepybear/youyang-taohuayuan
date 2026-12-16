"""South avenue studies. X is photo right, -Y faces the visitor, Z is up."""
from math import pi, sin, cos
from bijin_details import shapes, LIGHT, PAINT, GLASS, METAL

snow, black, steel, brass = 0xf3f0e5, 0x191f23, 0x939797, 0xb4853b
cream, bronze, coal, enamel = 0xffdfa3, 0x51402d, 0x292628, 0xddd9d3


def canopy(Part, swatch):
    p = Part('yujin', (79, -63, 0))
    _, tube = shapes(p, swatch)
    # Two levels of gilded reveals supported on a pair of charcoal piers.
    for k in (-1, 1):
        x = 2.738*k
        p.box(x, .293, 1.904, 1.477, 1.074, 3.808, 0x262323, 63, bevel=.052)
        p.box(k*3.457, .134, 1.973, .114, 1.534, 3.946, brass, METAL)
        p.box(x, .333, .126, 1.547, 1.126, .252, 0x262424, 63, bevel=.027)
        for i in range(5):
            u = x + k*(.127*i-.56)
            p.box(u, .857, 2.028, .048, .116, 3.558, bronze, METAL)
        p.box(k*2.28, .916, 2.848, .167, .211, .604, cream, LIGHT, .923, bevel=.021)
        for z in (2.527, 3.17):
            p.box(k*2.28, .916, z, .222, .236, .088, brass, METAL, bevel=.021)
        for j in (0, 1):
            u = k*(1.011+.994*j)
            p.box(u, .079, 1.342, .046, .106, 2.687, bronze, METAL)
    p.box(0, .108, 2.784, 4.09, .487, .317, coal, METAL)
    p.box(0, .371, 2.694, .224, .071, .077, black, METAL)
    p.box(0, .416, 2.688, .102, .025, .023, 0x9ce2c1, LIGHT, .726)
    p.box(0, .446, 3.251, 4.112, .924, .754, 0x181819, METAL, bevel=.013)
    p.box(0, .91, 3.241, 4.047, .044, .672, 0x771d19, 13, .141)
    p.box(0, .487, 3.781, 6.984, 1.647, .394, 0x191919, METAL, bevel=.083)
    p.box(0, 1.318, 3.728, 6.919, .087, .047, 0xffedc7, LIGHT, .993)
    p.box(0, .41, 5.257, 6.944, 1.027, 2.572, 0xabb6b3, 52, .103)
    for i in range(6):
        x = (i-2.5)*1.103
        w = .635 if i in (0,5) else .483
        p.box(x, .823, 5.241, w, .637, 2.672, brass, METAL, bevel=.049)
        for side in (-1,1):
            p.box(x+side*(w/2-.047), 1.162, 5.266, .041, .083, 2.647, 0xe3bf7d, METAL)
        p.box(x, 1.159, 6.264, w-.124, .063, .548, 0xd9ad54, 13, .133)
    p.box(0, .661, 6.598, 7.044, 1.245, .271, 0xe6a93e, 13, .23, bevel=.027)
    p.box(0, .511, 7.401, 6.987, 1.168, 1.469, 0x38393b, 63)
    for i in range(-4,5):
        p.box(i*.737, 1.096, 7.387, .017, .018, 1.313, black, METAL)
    p.box(0, .527, 8.18, 7.443, 1.782, .183, black, METAL, bevel=.073)
    p.box(0, 1.417, 8.152, 7.261, .049, .036, cream, LIGHT, .994)
    for i in range(9):
        p.box((i-4)*.744, 1.127, 8.066, .164, .166, .071, cream, LIGHT, 1.262)
    for x in (-3.12,3.12):
        tube([(x,.014,9.022),(x,-1.386,8.246)], .021, steel, 6)
    p.finish('深石门廊 · 鎏金分隔 · 入口灯槽')
    p.letters('御 锦 湾 酒 店', 'simkai.ttf', 0, 1.164, 7.399, 6.28, .885, snow, 1.034, .123, .007)
    p.letters('欢 迎 光 临', 'msyhbd.ttc', 0, .949, 3.243, 2.942, .399, 0xffd6ac, 1.781, .026)
    p = Part('yujintop', (79, -55, 0))
    p.box(0,-.141,1.231,10.744,.283,2.305,0x363e41,18)
    for i in range(11):
        x = (i-5)*1.053
        p.box(x, -.164, 1.174, .071, .395, 2.427, 0x606569, METAL)
        if i%2==0:
            _, pipe = shapes(p,swatch)
            pipe([(x,.292,0),(x,.292,2.112),(x,1.842,.0)],.048,steel)
    p.finish('天台广告板 · 背撑')
    p.letters('御 锦 湾 酒 店','simkai.ttf',0,.088,1.226,9.962,1.625,snow,1.27,.144,.005)


def desk(Part, swatch):
    p = Part('yufoyer', (93, -65, 0))
    loft,tube = shapes(p,swatch)
    # The public entrance picture shows a silver counter, two lines of
    # round reliefs and yellow ceiling baffles. Layout behind is inferred.
    for x in (-2.163,2.163):
        for y in (2.19, 4.936):
            for bottom, top, r, c in [(0,.136,.413,coal),(.133,3.721,.406,0xafafaa),
                                      (1.224,1.818,.408,0xe3af33),(3.663,3.797,.49,enamel)]:
                loft([(x,y,bottom,r,r),(x,y,top,r,r)],c,METAL,n=28)
            for z in (.271,1.217,1.821,3.663):
                loft([(x,y,z,.409,.409),(x,y,z+.012,.409,.409)],coal,METAL,n=28,close=False)
            for k in (-1,1):
                p.box(x,-y+k*.406,1.832,.015,.009,3.66,coal,METAL)
    for i in range(9):
        x = (i-4)*.374
        for y in [1.637,5.291]:
            tube([(x,y,3.533),(x,y,4.224)],.006,steel,4)
        for y in [2.41,4.239]:
            p.box(x,-y,3.413,.028,1.786,.278,0xeabb36,13,.31)
        p.box(x,-3.336,3.292,.038,3.642,.029,0xf8c949,LIGHT,1.283)
    for k in (-1,1):
        p.box(2.657*k,-4.611,3.856,2.1,9.422,.204,0xefe9d2,PAINT)
        p.box(1.611*k,-4.441,3.927,.098,8.831,.116,0xffeea8,LIGHT,1.878)
        for y in [1.41,3.599,5.836,7.563]:
            loft([(3.076*k,y,3.742,.065,.065),(3.076*k,y,3.76,.074,.074)],cream,LIGHT,2.1,n=12)
    p.box(0,-7.558,3.851,3.294,3.328,.214,0xefe9d2,PAINT)
    p.box(0,-.44,3.851,3.294,1.308,.214,0xefe9d2,PAINT)
    for x in (-1.972,0,1.972):
        loft([(x,8.419,3.721,.076,.076),(x,8.419,3.786,.082,.082)],cream,LIGHT,2.65,n=12)
    p.box(.237,-7.457,.527,4.396,.852,1.046,0xeeeddf,18,bevel=.082)
    p.box(.237,-7.379,.147,4.317,.794,.286,coal,18,bevel=.047)
    p.box(.237,-7.038,.303,4.291,.04,.03,cream,LIGHT,.876)
    p.box(.237,-7.396,1.064,4.517,1.085,.076,0xc8c3b8,71,bevel=.042)
    for j in range(3):
        p.box(.237,-7.011,.872-.048*j,4.134,.018,.008,steel,METAL)
    for x in (-1.03,1.035):
        p.box(x,-7.583,1.128,.318,.24,.051,black,METAL,bevel=.031)
        p.box(x,-7.577,1.244,.061,.082,.223,black,METAL)
        p.box(x,-7.532,1.406,.537,.103,.321,coal,METAL,bevel=.02)
        p.box(x,-7.468,1.41,.244,.028,.039,steel,METAL)
        p.box(x,-7.604,1.412,.49,.017,.287,0x658095,13,.319)
        tube([(x,7.51,1.362),(x-.149,7.482,1.132),(x-.149,7.731,1.121)],.009,black,5)
    # Desk bell, turned brass finial and a corrugated document holder.
    for z,w,r,c in [(1.101,.083,.082,coal),(1.125,.076,.055,brass),
                     (1.157,.057,.019,brass),(1.172,.008,.007,coal),(1.183,.021,.019,brass)]:
        loft([(.068,7.12,z,w,w),(.068,7.12,z+.023,r,r)],c,METAL,n=18)
    p.box(-1.572,-7.253,1.251,.216,.199,.288,black,METAL)
    for n in range(7):
        p.box(-1.573,-7.19-n*.022,1.336,.185,.012,.214+.012*(n%3),[cream,0xabc6bf,0xa95237][n%3],PAINT)
    for j in range(2):
        for i in range(7):
            x,z = (i-3)*.616, 1.572+j*.681
            p.disc(x,-9.027,z,.262,.062,bronze,METAL,sides=24)
            p.disc(x,-8.969,z,.25,.03,0x292a2b,71,sides=24)
            t=(j*3+i)*.836
            n=[4,5,7,8][(i+j)%4]
            for k in range(n):
                a=t+k*2*pi/n
                u,v=.089*cos(a),.089*sin(a)
                pts=[(x+u,8.932,z+v),(x+.48*u-.47*v,8.921,z+.48*v+.47*u),(x-u,8.931,z-v)]
                tube(pts,.009,brass,5)
    for k in (-1,1):
        x=k*2.75
        p.box(x,-8.311,1.85,.97,1.56,3.7,0x9c9692,18)
        p.box(x,-7.41,2.22,.963,.137,.522,0x2b2828,18)
    p.box(-3.236,-4.316,.313,.882,2.515,.493,0x34445b,18,bevel=.091)
    p.box(-3.555,-4.284,.681,.261,2.616,.68,0x465469,18,bevel=.057)
    for i in (-1,0,1):
        p.box(-3.144,-4.333+i*.729,.536,.694,.712,.179,0x424d5d,18,bevel=.089)
    for y in (3.11,5.58):
        p.box(-3.217,-y,.485,.836,.157,.621,0x3b4861,18,bevel=.061)
    p.finish('御锦湾前台 · 前厅吊片 · 银灰柱 · 两排墙饰')


def shingle(Part,swatch):
    p = Part('huasong', (96,-53,0))
    _,tube = shapes(p,swatch)
    for k in (-1,1):
        p.box(0,k*.055,0,.913,.12,1.946,0xf0e6db,18,bevel=.031)
        for x in (-.431,.431):
            p.box(x,k*.122,0,.027,.023,1.939,0xae3944,METAL)
        for z in (-.93,.93):
            p.box(0,k*.131,z,.87,.02,.031,0xaa2938,METAL)
    for z in (-.691,.691):
        p.box(.661,0,z,.493,.091,.093,steel,METAL)
        p.box(.924,0,z,.042,.19,.364,steel,METAL)
    p.finish('南站北边小巷 · 宾馆垂招')
    for i,ch in enumerate('华淞宾馆'):
        for reverse in (False,True):
            p.letters(ch,'simhei.ttf',.041 if reverse else -.041,.136,(1.5-i)*.423,.558,.38,0x972537,.16,.024)
            if reverse:
                mesh = p.collection.objects[-1].data
                for v in mesh.vertices:
                    v.co.x, v.co.y = -v.co.x, -v.co.y
                mesh.update()


def build(Part,swatch):
    canopy(Part,swatch)
    desk(Part,swatch)
    shingle(Part,swatch)

