"""Domestic details along the avenue. One metre per Blender unit.
Each stack can be enclosed by the owner independently of the masonry.
"""
from math import sin, cos, pi
from bijin_details import shapes

steel, tile, stone, wall = 11, 16, 12, 8
bone, sill, rail, frame = 0xf4f2e9, 0xa6a49a, 0x606e70, 0x4c6664


def edge(a, d, r, segments=6):
    # Tiled return, tangent to the straight part of the balcony.
    right = [(a-r+r*sin(i*pi*.5/segments), d-r+r*cos(i*pi*.5/segments))
             for i in range(segments+1)]
    return [(-x, y) for x, y in reversed(right)] + right


def build(Part, swatch):
    p=Part("sunporch",(-54,24,0))
    # Designed for the shop row outside 民族小学. The sill is low, the
    # thick tiled spandrel above it belongs to the slab on the next floor.
    for a,d,r,z,h,color,m in [
        (2.157,.731,.347,.0,.186,sill,stone),
        (2.147,.719,.348,.186,.733,bone,tile),
        (2.161,.744,.345,.733,.788,0xbbc1b8,stone),
        (2.148,.721,.345,2.601,2.994,bone,tile)]:
        p.slab(edge(a,d,r)+[(a,-.043),(-a,-.043)],z,h,color,m)
    for k in (-1,1):
        p.box(k*2.073,.113,1.677,.129,.317,1.87,bone,tile,bevel=.019)
        p.box(k*2.119,.234,1.69,.067,.047,1.839,rail,steel)
    p.finish("民族小学街面 · 白瓷砖转角挑台")

    # A light welded grille with the same radius, built separately so it
    # can be omitted in open bays. The foot of each upright meets the cap.
    p=Part("porchwire",(-54,24,0))
    a,d,r=2.093,.657,.318
    for q in range(-12,13):
        x=q*.146
        p.box(x,d,1.689,.018,.023,1.821,rail,steel)
    for sign in [-1,1]:
        for i in range(1,5):
            t=i*pi/8
            p.box(sign*(a-r+r*sin(t)),d-r+r*cos(t),1.689,.022,.025,1.821,rail,steel)
        p.box(sign*a,.151,1.689,.022,.025,1.821,rail,steel)
    for z,w in [(.811,.041),(1.054,.028),(1.877,.022),(2.314,.021),(2.559,.036)]:
        path=edge(a,d+.018,r,4)
        p.box(0,d+.018,z,(a-r)*2,.028,w,rail,steel)
        for j in range(1,len(path)):
            if j==5: continue
            x,y=path[j-1]
            u,v=path[j]
            p.face([(x,-y,z-w/2),(u,-v,z-w/2),(u,-v,z+w/2),(x,-y,z+w/2)],swatch(rail,steel))
        for k in (-1,1):
            p.box(k*a,.187,z,.027,.366,w,rail,steel)
    p.finish("不锈钢外网 · 弧形转角")

    p=Part("glasslane",(-54,18,0))
    # Replacement aluminium sliding windows. A thin turquoise gasket
    # sits between two slightly offset leaves, with independent handles.
    for x in (-2.023,2.023):
        p.box(x,.493,1.693,.048,.326,1.825,0x829698,steel)
    for h in [.822,2.232,2.553]:
        p.box(0,.634,h,3.98,.085,.074,0xb2bfc0,steel)
        p.box(0,.684,h-.03,3.982,.014,.014,frame,steel)
    for i in range(-3,4):
        x=i*.65
        p.box(x,.638,1.691,.059,.102,1.833,0x92a4a6,steel)
        p.box(x+.026,.693,1.691,.01,.017,1.731,frame)
        if abs(i)==2:p.box(x,.729,1.625,.033,.091,.211,frame,steel)
    p.finish("铝合金推拉窗及胶条")

    # Layered scalloped tiles on the shallow drip edge above the two shops.
    p=Part("dripline",(-54,30,0))
    p.box(0,.447,.059,4.969,1.036,.144,0x412b28,10)
    p.box(0,.932,.006,4.982,.133,.156,0x5b372f,10)
    for j in range(-16,17):
        x=j*.15
        m=swatch([0x514a42,0x5e5246,0x443d38,0x585047][j%4],steel)
        for k in range(6):
            def at(d,n):
                t=pi*n/6
                return (x+.076*cos(t),-d,.285-.159*d+.065*sin(t))
            p.face([at(.042,k),at(.042,k+1),at(1.062,k+1),at(1.062,k)],m)
        p.disc(x,1.061,.11,.066,.035,0x8b7461,stone,sides=10)
        p.disc(x,1.098,.11,.035,.012,0x4e4540,stone,sides=8)
    p.finish("檐廊 · 旧陶瓦和滴水")

    p=Part("schoolpost",(-57,11,0))
    p.box(0,0,2.318,1.338,1.32,4.636,0xe8e6da,stone,bevel=.067)
    p.box(0,.658,2.356,.994,.047,4.39,0xf4efe2,stone)
    p.box(0,0,.084,1.422,1.392,.172,0x857968,stone,bevel=.042)
    p.box(0,0,4.671,1.458,1.437,.125,0xc9bfae,stone,bevel=.048)
    p.box(0,0,4.767,1.278,1.304,.087,0xd5cfc4,stone)
    p.finish("校门口 · 浅色石柱")
    for j,ch in enumerate("酉阳自治县民族小学"):
        p.letters(ch,"simkai.ttf",0,.686,4.202-j*.407,.331,.334,0x523d2d,.054,.029,.004)

    p=Part("shadepipe",(-59,27,0))
    # Service box at the gable, conduit elbows and two anchored cable loops.
    _,tube=shapes(p,swatch)
    p.box(0,.107,.407,.447,.241,.653,0xbcb6a3,steel,bevel=.016)
    p.box(0,.228,.391,.411,.063,.603,0x9e9e90,steel)
    p.box(.174,.27,.395,.018,.04,.059,0x373d40,steel)
    p.box(-.028,.27,.5,.256,.026,.121,0xe1d9c5,stone)
    for i in range(4):p.box(-.03,.275,.153+.034*i,.29,.032,.015,frame,steel)
    for k in (-1,1):
        def point(d,t,z):
            return (k*(.175+.196*cos(t)),d,z+.196*sin(t))
        pts=[(k*.14,.154,.135), (k*.14,.154,-.095),
             (k*.371,.173,-.127), (k*.372,.164,.186)]
        pts.extend(point(.16,j*pi/6,.186) for j in range(16))
        pts.append((.61*k,.199,.324))
        tube(pts,.014,0x24272b,5,steel)
    p.finish("墙面接线箱和余缆")
