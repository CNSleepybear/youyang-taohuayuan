"""Octagonal shelter above the water steps, based on the 2025 Liyu river view.
Blender metres. The model opens on the four axes. The timber seats occupy
the four diagonal bays. The two roofs have independent wing curves.
"""
from math import pi, sin, cos
from bijin_details import shapes

WOOD, STONE, TILE, METAL = 36, 43, 9, 11
BROWN, DARK, SUN, SLATE = 0x794124, 0x4a2b21, 0x9a5a34, 0x42464a


def build(Part, swatch):
    p = Part('riverkiosk', (26, -34, 0))
    loft, tube = shapes(p, swatch)

    def tube2(a, b, r, col=BROWN, shader=WOOD, n=6):
        tube([a, b], r, col, n, shader)

    def point(i, radius, z, t=0):
        f = (i+.5)*pi/4
        return (radius*cos(f)-t*sin(f), radius*sin(f)+t*cos(f), z)

    def across(i, d, w, z, r, col=BROWN):
        tube2(point(i, d, z, -w), point(i, d, z, w), r, col)

    for i in range(8):
        x, y, _ = point(i, 1.808, 0)
        for arr, col, shader in [
            ([(0, .194), (.16, .194), (.184, .165), (.198, .168), (.241, .135)], 0x97938a, STONE),
            ([(.226,.119), (2.847,.104)], BROWN, WOOD),
            ([(.248, .126), (.306, .126)], DARK, METAL),
            ([(2.23, .139), (2.32,.157), (2.393,.116)], SUN, WOOD)
        ]:
            loft([(x, y, z, r, r) for z, r in arr], col, shader, n=12)
        # Brackets, layered head beams and lattice spandrels.
        for j in range(3):
            z = 2.366+j*.124
            a, b = point(i,1.808,z), point(i+1,1.808,z)
            if j < 2:
                for k in (i,i+1):
                    tube2(point(k,1.541, z+.076), point(k,2.12+j*.13,z+.12),.071,DARK)
            tube2(a, b, .091 if j!=1 else .067, [DARK,SUN,BROWN][j])
        for j in range(10):
            t=(j-5)*.116
            for k in (-1,1):
                u,v=t+(k<0)*.116,t+(k>0)*.116
                tube2(point(i+.5, 1.67, 2.184, u),point(i+.5,1.67,2.36,v),.022,SUN)
        across(i+.5, 1.67, .618, 2.16, .048, DARK)
        # A backless bench in each of the corner bays.
        if i%2==0:
            for j in range(4):
                across(i+.5, 1.397+j*.11, .662, .427, .068, SUN)
            for k in (-1,1):
                tube2(point(i+.5,1.541,.076,k*.49),point(i+.5,1.541,.372,k*.49),.059)
                tube2(point(i+.5,1.285,.357,k*.49),point(i+.5,1.83,.357,k*.49),.052,DARK)
            across(i+.5,1.703,.671,.812,.056,DARK)
            for j in range(-3,4):
                tube2(point(i+.5,1.684,.421,j*.16),point(i+.5,1.709,.821,j*.16),.026)
        # Octagonal clerestory, recessed lattice and upper brackets.
        a,b=point(i,.98,2.86),point(i+1,.98,2.86)
        p.face([a,b,point(i+1,.98,3.99),point(i,.98,3.99)],swatch(DARK,WOOD))
        tube2(point(i,1.019,3.06),point(i,1.019,4.108),.088,SUN)
        for z in [3.21,3.253,3.79,3.877]:
            tube2(point(i,1.056,z),point(i+1,1.056,z),.048,BROWN)
        for j in range(-3,4):
            tube2(point(i+.5,.938,3.21,j*.09),point(i+.5,.938,3.78,j*.09),.017,0x6c4231)
    # The inside of the roof is visible from the bench. An octagonal
    # ceiling closes the lantern and the horizontal purlins meet its ring.
    for ring, z, color in [(1.08, 2.942, 0x542c20),(.967, 2.916, 0x76442c),(.49, 2.898, 0x643a28)]:
        p.face([point(j,ring,z) for j in range(7,-1,-1)],swatch(color,WOOD))
        for j in range(8):
            tube2(point(j,ring,z),point(j+1,ring,z),.034,DARK)
    for j in range(8):
        tube2(point(j,.041,2.872),point(j,1.078,2.896),.026,SUN)
    p.finish('八角亭 · 柱础与花格 · 角座')

    # The lower corners in the river view are flatter than the pointed
    # upper tier. Keep the post circle, seats and openings fixed.
    for tier, (r0, r1, z, h, curl, tip) in enumerate([
            (3.346, .894, 2.751, .779, .206, .151),
            (2.426, .045, 3.947, 1.215, .364, .317)]):
        for i in range(8):
            def at(u,v,lift=0):
                r=(1-v)*r0+v*r1
                x,y,_=point(i,r,0)
                a,b,_=point(i+1,r,0)
                height=z+h*(v*.28+v*v*.72)+curl*abs(2*u-1)**3.4*(1-v)**1.36
                return x+(a-x)*u,y+(b-y)*u,height+lift

            count=13 if not tier else 10
            for j in range(count):
                u,w=j/count,(j+1)/count
                for k in range(5):
                    a,b=k/5,(k+1)/5
                    p.face([at(u,a),at(w,a),at(w,b),at(u,b)],swatch(SLATE,TILE))
                    if k<3:
                        p.face([at(u,a,-.078),at(u,b,-.078),at(w,b,-.078),at(w,a,-.078)],swatch(DARK,WOOD))
                # Fine channels and the shadow line under the tile nose.
                tube([at(u,q,.019) for q in [0,.17,.38,.61,.823,.984]],.038,0x595954,5,TILE)
                if not j%2:
                    tube([at(u,q,-.103) for q in [0,.26,.45]],.048,0x713b23,5,WOOD)
                tube2(at(u,-.009,.019),at(u,.006,.019),.047,0x767069,TILE,n=7)
            for dz,ink,shader in [(-.035,SLATE,TILE),(-.143,BROWN,WOOD)]:
                tube([at(j/count,0,dz) for j in range(count+1)],.061,ink,6,shader)
            hip=[point(i,r0+.186,z+curl+tip),point(i,r0+.118,z+curl+tip*.56)]
            hip.extend(at(0,j/9,.081) for j in range(10))
            tube(hip,.076,0x5c5e5b,8,TILE)
            tube([point(i,r0+.019,z+curl-.08),at(0,.28,-.086),at(0,.58,-.06)],.102,DARK,7,WOOD)
        p.finish('灰瓦 · 下挑檐' if not tier else '灰瓦 · 攒尖与翘角')
    loft([(0,0,5.14+dz,r,r) for dz,r in [(-.047,.156),(.06,.122),(.12,.169),(.18,.081),
           (.26,.097),(.343,.074),(.495,.061),(.539,.093),(.603,.091),(.661,.021)]],0x454844,TILE,n=12)
    p.finish('收顶 · 灰陶')

