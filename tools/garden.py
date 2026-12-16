"""Street furniture, in metres. Local X runs across a machine, -Y towards the user."""
import math
from math import sin, cos, pi

steel, grain, wood = 11, 12, 10
dark, blue, yellow, bright = 0x272E36, 0x1B57A6, 0xE8BD36, 0xF1F0DB


def build(Part, swatch):
    def round_post(p,x,d,profile,color,m=steel,n=14):
        mat=swatch(color,m)
        last=None
        for h,r in profile:
            ring=[(x+r*cos(2*pi*i/n),-d+r*sin(2*pi*i/n),h) for i in range(n)]
            if last is not None:
                for i in range(n):
                    p.face([last[i-1],last[i],ring[i],ring[i-1]],mat)
            else:
                p.face(ring[::-1],mat)
            last=ring
        p.face(ring,mat)

    def tube(p,points,radius,color,n=9):
        # Transport a radial frame along the bent pipe. These elbows are
        # authored in a single plane and meet the adjoining tubes tangentially.
        from mathutils import Vector
        pts=[Vector((x,-d,h)) for x,d,h in points]
        mat=swatch(color,steel)
        last=None
        axis=Vector((0,0,1)) if points[0][2]==points[-1][2] else Vector((0,1,0))
        for i,v in enumerate(pts):
            tangent=(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)]).normalized()
            across=axis.cross(tangent).normalized()
            axis=tangent.cross(across)
            ring=[v+radius*(across*cos(j*2*pi/n)+axis*sin(j*2*pi/n)) for j in range(n)]
            if last:
                for j in range(n):
                    p.face([last[j-1],last[j],ring[j],ring[j-1]],mat)
            last=ring

    def foot(p,x,d,h,c=blue):
        round_post(p,x,d,[(0,.139),(.02,.139),(.053,.101),(.07,.082),(.093,.077),(h,.077)],c)
        for k in range(4):
            t=pi*k*.5+.785
            round_post(p,x+.106*cos(t),d-.106*sin(t),[(.017,.014),(.031,.014)],dark,n=6)
        round_post(p,x,d,[(h-.024,.081),(h,.081),(h+.042,.065),(h+.067,.034),(h+.072,.013)],bright)
        for y in (.124,h-.08):
            round_post(p,x,d,[(y,.08),(y+.022,.08)],yellow)

    p=Part('twister',(-47,13,0))
    foot(p,0,0,1.306)
    # The circular support and the two side grips are at chest height.
    round_post(p,0,0,[(1.156,.093),(1.236,.093)],blue)
    pts=[(.37*cos(i*pi/16),.37*sin(i*pi/16),1.202) for i in range(33)]
    tube(p,pts,.028,blue,10)
    for i in range(3):
        a=2*pi*i/3
        x,d=sin(a),cos(a)
        tube(p,[(x*.08,d*.08,1.199),(x*.369,d*.369,1.199)],.025,blue)
        tube(p,[(x*.079,d*.079,.056),(x*.716,d*.716,.056)],.054,0x434E5D)
        round_post(p,x*.761,d*.761,[(0,.139),(.06,.14),(.093,.107),(.121,.116)],blue)
        round_post(p,x*.761,d*.761,[(.102,.146),(.117,.197),(.134,.198),(.145,.181)],yellow,n=24)
        for j in (-1,1):
            u=x*.761+.078*j*d
            v=d*.761-.078*j*x
            for m in range(5):
                t=(m-2)*.044
                round_post(p,u+x*t,v+d*t,[(.144,.018),(.151,.017)],0xd19924,n=6)
    p.box(0,.077,.93,.093,.014,.201,bright,steel,bevel=.006)
    for i in range(6):
        p.box(0,.087,.975-.018*i,.068,.008,.007,dark)
    p.finish('健身 · 三人转腰器')

    p=Part('armwheels',(-50,17,0))
    foot(p,0,0,1.872)
    for k in (-1,1):
        x=.429*k
        p.box(k*.218,-.014,1.414,.49,.11,.132,blue,steel,bevel=.044)
        p.disc(x,-.079,1.414,.104,.184,bright)
        for i in range(6):
            h=.041*cos(i*pi/3)
            p.disc(x+.041*sin(i*pi/3),.108,1.414+h,.01,.012,dark,sides=6)
        # Four spokes and a thick rim with moulded bumps for the hands.
        for j in range(36):
            a=j*pi/18
            b=a+pi/18
            def rim(t,o):
                return (x+sin(t)*(.314+.026*cos(o)),-.17-.026*sin(o),1.414+cos(t)*(.314+.026*cos(o)))
            for u in range(8):
                p.face([rim(t,w*pi/4) for w,t in [(u,a),(u+1,a),(u+1,b),(u,b)]],swatch(blue,steel))
            if j%3==0:
                p.disc(x+.314*sin(a),.19,1.414+.314*cos(a),.018,.013,yellow,sides=8)
        p.disc(x,.108,1.414,.073,.106,yellow)
        p.disc(x,.211,1.414,.042,.023,0x777F81)
        p.box(x,.165,1.414,.587,.039,.039,yellow,steel,bevel=.012)
        p.box(x,.165,1.414,.039,.039,.587,yellow,steel,bevel=.012)
    p.finish('健身 · 双轮肩关节训练器')

    p=Part('gametable',(-52,11,0))
    # Granite pedestal, polished edge, stamped steel cup ledge and four stools.
    stone=0x898980
    round_post(p,0,0,[(0,.311),(.072,.311),(.101,.268),(.147,.191),(.594,.151),(.656,.338)],stone,grain,18)
    p.box(0,0,.682,.996,1.02,.082,stone,grain,bevel=.061)
    p.box(0,0,.733,1.034,1.053,.034,0xb6b6ab,grain,bevel=.054)
    for i in range(4):
        x,d=.763*cos(i*pi/2),.763*sin(i*pi/2)
        round_post(p,x,d,[(0,.193),(.051,.19),(.096,.116),(.306,.121),(.353,.168)],stone,grain)
        round_post(p,x,d,[(.347,.188),(.376,.2),(.43,.2),(.442,.19)],0xbbb6a6,grain,18)
    p.finish('棋亭 · 石凳和棋盘桌')

    p=Part('trellis',(-47,27,0))
    # Open timber lattice. Posts stand on dressed stone, chamfered tenons
    # and paired short diagonal braces give the shelter a readable silhouette.
    color=0x694232
    for k in (-1,1):
        x=k*2.183
        for d in (-5.099,0,5.099):
            for y,w,h,c,m in ((.084,.581,.168,stone,grain),(.312,.464,.288,0xc8c2ad,grain),
                              (.474,.515,.096,stone,grain),(1.764,.311,2.559,color,wood),
                              (2.921,.44,.22,color,wood),(3.032,.57,.143,0x4c3225,wood)):
                p.box(x,d,y,w,w,h,c,m,bevel=.029)
            for n in (-1,1):
                p.box(x+.167*n,d,.583,.023,.343,.125,dark,steel)
                p.disc(x+.11*n,d+.151,2.713,.033,.021,dark,sides=8)
            # Slotted corbels step towards the long beam.
            p.box(x,d,2.779,.231,.978,.152,color,wood,bevel=.04)
            p.box(x,d,2.879,.237,1.436,.107,color,wood,bevel=.04)
        p.box(x,0,3.168,.321,11.783,.256,0x4e3326,wood,bevel=.039)
        p.box(x,0,3.319,.356,11.942,.086,0x80553d,wood,bevel=.027)
    for j in range(-11,12):
        d=j*.517
        p.box(0,d,3.424,5.862,.169,.23,color,wood,bevel=.044)
        for k in (-1,1):
            p.box(k*2.834,d,3.513,.439,.178,.073,0x805743,wood,bevel=.03)
    for i in range(-7,8):
        p.box(i*.363,0,3.574,.079,11.953,.096,0x625146,wood)
    p.finish('棋亭 · 花架、石础与搭接梁')

