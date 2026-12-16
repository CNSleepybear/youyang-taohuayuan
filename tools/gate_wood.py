"""Youzhou gate. Open timber gallery, paired hip roofs, engraved parapet.
All parts are authored metres relative to the terrace of the stone gate.
"""
from math import sin, cos, pi
from bijin_details import shapes

TIMBER, ROOF, STONE, METAL, GLASS, PAINT = 36, 9, 12, 11, 37, 0
RED, VERMILION, DARK, LIGHT = 0x734126, 0x965930, 0x472c1e, 0xc68846
TILE, RIDGE, GREY = 0x494c4c, 0x62625c, 0xa29f91


def eaves(p, swatch, w, d, y, h, lift, point=False):
    loft, tube = shapes(p, swatch)
    # Four continuous sweeps meet on the hips. At the end of a hip the
    # purlins rise faster than the middle so the soffit remains visible.
    cap = 0 if point else w-.801*d
    surface = swatch(TILE,ROOF)
    soffit = swatch(DARK,TIMBER)
    for side in [-1,1]:
        for short in [False,True]:
            def pos(s,t,dz=0):
                u,v = (side,s) if short else (s,side)
                a,b = u*(w*(1-t)+cap*t), d*v*(1-t)
                rise = h*(.26*t+.74*t*t) + lift*abs(u*v)**4.3*(1-t)
                rise += .091*t*(u*u) if not point else 0
                return a,b,y+rise+dz
            n = max(10,int((d if short else w)*7.1))
            for j in range(n):
                a,b = 2*j/n-1,2*(j+1)/n-1
                for i in range(6):
                    t,k = i/6,(i+1)/6
                    outline = [(a,t),(b,t),(b,k),(a,k)]
                    p.face([pos(u,v) for u,v in outline],surface)
                    if i<3:
                        p.face([pos(u,v,-.116) for u,v in outline[::-1]],soffit)
                p.face([pos(a,0,-.142),pos(a,0),pos(b,0),pos(b,0,-.142)],soffit)
                # Ceramic cover tiles and a lip at the ends of the round ribs.
                t_end = .82 if short else 1
                tube([pos(a,t_end*t,.022) for t in [0,.24,.5,.75,1]],.046,0x565854,5,ROOF)
                if not short:
                    p.disc(a*w,-side*d,pos(a,0)[2]-.032,.074,.052*(-side),RIDGE,ROOF,sides=7)
                if not j%2:
                    tube([pos(a,t,-.155) for t in [0,.21,.44]],.072,0x7a4029,4,TIMBER)
            tube([pos(2*j/n-1,0,-.199) for j in range(n+1)],.09,RED,6,TIMBER)
            if short:
                continue
            for e in [-1,1]:
                hip=[pos(e,i/10,.081) for i in range(11)]
                x,z,v=hip[0]
                tube([(x+e*.28,z+.21*side,v+.53),(x+e*.18,z+.17*side,v+.242),
                      (x+e*.09,z+.09*side,v+.09)]+hip,.114,RIDGE,8)
                tube([(a,b,c-.13) for a,b,c in hip],.137,TILE,7)
                for step in [.076,.113,.15]:
                    a,b,c=pos(e,step,.109)
                    loft([(a,b,c,.078,.072),(a,b,c+.137,.043,.045),(a,b,c+.212,.018,.014)],RIDGE,ROOF,n=6)
    if point:
        z=y+h
        loft([(0,0,z+dz,r,r) for dz,r in [(-.18,.316),(.095,.23),(.13,.289),(.244,.14),
               (.41,.174),(.62,.131),(.8,.022)]],0x66655e,ROOF,n=12)
    else:
        p.box(0,0,y+h+.068,2*cap,.292,.386,RIDGE,ROOF)
        p.box(0,0,y+h+.283,2*cap+.21,.369,.096,TILE,ROOF)
        for k in [-1,1]:
            tube([(k*(cap+u),0,y+h+z) for u,z in [(-.49,.198),(-.12,.297),(.03,.416),(.12,.625),(.097,.749)]],.116,RIDGE,7)
    p.finish('青瓦 · 筒瓦瓦当 · 垂脊和翼角')


def post(p,loft,x,d,base,height,r):
    loft([(x,-d,base+z,r*k,r*k) for z,k in
          [(0,1.38),(.23,1.34),(.263,1.23),(.381,1.09)]],0x8d8d7f,STONE,n=12)
    loft([(x,-d,base+.38,r,r),(x,-d,base+height,.89*r,.89*r)],VERMILION,TIMBER,n=14)
    for k in [0,1]:
        z=base+.408+k*.151
        loft([(x,-d,z,r*1.034,r*1.034),(x,-d,z+.041,r*1.034,r*1.034)],DARK,METAL)
    # Layered dou, gong and transverse bearing blocks.
    for j in range(3):
        z=base+height-.717+.204*j
        length=(.89+j*.343)*r/.24
        p.box(x,d,z,r*2.32,r*2.32,.252,RED,TIMBER,bevel=.074)
        p.box(x,d,z+.048,length,.249,.129,0x84422e,TIMBER,bevel=.057)
        p.box(x,d,z+.103,.246,length,.128,0x71331f,TIMBER,bevel=.063)
        for sign in [-1,1]:
            u=sign*(length/2-.128)
            p.box(x+u,d,z+.133,.222,.263,.12,VERMILION,TIMBER,bevel=.042)
            p.box(x,d+u,z+.179,.24,.188,.127,RED,TIMBER,bevel=.031)


def lattice(p,tube,x,d,bottom,width,height):
    p.box(x,d,bottom+height*.5,width,.061,height,0x342e23,GLASS,.112)
    side = 1 if d>0 else -1
    for j in range(2):
        y=d+side*(.048+j*.028)
        for k in [-1,1]:
            p.box(x+k*(width/2-.078-.07*j),y,bottom+height/2,.069,.113,height-.128*j,RED,TIMBER)
            p.box(x,y,bottom+height/2+k*(height/2-.052-j*.08),width-.131*j,.104,.071,0xb47139,TIMBER)
    w = width-.38
    n = max(2,round(w/.373))
    a=w/n/2
    for i in range(n):
        cx = x-w/2+(i+.5)*2*a
        for j in range(4):
            cy = bottom+.22+(height-.44)*(j+.5)/4
            b = (height-.44)/8
            tube([(cx+dx,-d-side*.129,cy+dz) for dx,dz in [(-a,0),(0,b),(a,0),(0,-b),(-a,0)]],.026,LIGHT,4,TIMBER)


def hall(p,swatch,side_tower=False):
    loft,tube=shapes(p,swatch)
    w=2.14 if side_tower else 5.83
    d=2.143 if side_tower else 2.598
    height=2.97 if side_tower else 3.47
    count=1 if side_tower else 4
    for k in [-1,1]:
        for j in range(count+1):
            x=w*(j*2/count-1)
            post(p,loft,x,k*d,0,height,.208 if side_tower else .264)
            if not side_tower:
                for t in [-1,1]:
                    if (t<0 and j==0) or (t>0 and j==count):
                        continue
                    tube([(x+t*u,-k*(d+.05),height+z) for u,z in
                          [(.103,-.968),(.34,-.764),(.56,-.653),(.794,-.49),(.98,-.36)]],.079,RED,6,TIMBER)
                    for z,du in [(-.584,.695),(-.49,1.12),(-.823,.388)]:
                        p.box(x+t*du*.54,k*d,height+z,du,.116,.079,LIGHT,TIMBER)
        p.box(0,k*d,height-.237,w*2+.542,.514,.378,RED,TIMBER)
        p.box(0,k*(d+.04),height-.469,w*2+.301,.322,.102,0x602819,TIMBER)
        p.box(k*w,0,height-.254,.454,d*2+.46,.348,VERMILION,TIMBER)
        p.box(k*w,0,height-.492,.308,d*2+.35,.087,DARK,TIMBER)
    p.box(0,0,height-.046,2*w+.34,2*d+.288,.208,0x643627,TIMBER)
    for i in range(-count*2,count*2+1):
        p.box(i*(w-.24)/(2*count),0,height-.179,.149,d*2,.191,RED,TIMBER)
    p.finish('明间 · 额枋雀替 · 柱础')
    if side_tower:
        p.box(0,0,4.464,2.559,2.55,1.275,RED,TIMBER)
        for k in [-1,1]:
            p.box(0,k*1.291,4.465,2.131,.109,.743,DARK,TIMBER)
            for j in range(11):
                p.box((j-5)*.192,k*1.351,4.472,.054,.063,.709,0xa1663b,TIMBER)
            p.box(k*1.292,0,4.461,.142,2.137,.753,DARK,TIMBER)
            p.box(0,k*1.335,4.956,3.21,.31,.16,VERMILION,TIMBER)
            p.box(k*1.333,0,4.956,.31,3.21,.16,RED,TIMBER)
    else:
        p.box(0,0,5.526,10.33,5.238,2.773,0x83422a,TIMBER)
        for k in [-1,1]:
            for j in range(5):
                lattice(p,tube,(j-2)*1.948,k*2.671,4.51,1.764,1.782)
            for j in range(6):
                x=(j-2.5)*1.948
                p.box(x,k*2.752,5.52,.185,.293,2.441,VERMILION,TIMBER)
                p.box(x,k*2.85,6.41,.566,.548,.184,RED,TIMBER)
                p.box(x,k*2.89,6.565,.821,.656,.14,DARK,TIMBER)
            for j in range(-5,6):
                p.box(k*5.201,j*.426,5.423,.127,.064,1.78,0x612a20,TIMBER)
            p.box(0,k*2.811,6.688,11.201,.532,.224,RED,TIMBER)
            p.box(k*5.23,0,6.688,.518,5.81,.231,DARK,TIMBER)
    p.finish('二层 · 菱格花窗和板壁')


def parapet(p,swatch):
    loft,tube=shapes(p,swatch)
    pale=0xbdb9ab
    p.box(0,0,.172,2.715,.389,.314,GREY,STONE,bevel=.029)
    p.box(0,0,.724,2.612,.131,.784,0xa6a394,STONE)
    for k in [-1,1]:
        for z in [.324,1.074]:
            p.box(0,k*.09,z,2.607,.114,.093,pale,STONE,bevel=.021)
        for sign in [-1,1]:
            p.box(sign*1.221,k*.09,.691,.091,.118,.798,pale,STONE)
        # Raised scrolling cloud and leaf ornament, carved front and back.
        for sign in [-1,1]:
            for u,z,d in [(.18,.744,1),(.645,.658,-1),(.98,.77,1)]:
                tube([(sign*(u+.173*cos(t)*r),k*.099,z+d*.154*sin(t)*r)
                      for i in range(16) for t,r in [(i*.588+pi*.7,.18+.053*i)]],.039,0xc0bfb2,6,STONE)
            # Low relief and a broken scroll, on the solid stone ground.
            for i in range(3):
                tube([(sign*u,k*(.098+i*.009),z-i*.061) for u,z in
                      [(0,.655),(.17,.619),(.365,.76),(.49,.79),(.566,.924),(.805,.942),(.904,.814),(1.148,.803)]],
                     .031,pale,5,STONE)
            tube([(sign*u,k*.107,z) for u,z in [(.283,.497),(.614,.453),(.845,.483),(1.161,.721)]],.044,pale,5,STONE)
    p.box(0,0,1.165,2.755,.309,.157,pale,STONE,bevel=.042)
    x=-1.35
    p.box(x,0,.737,.262,.391,1.397,GREY,STONE,bevel=.032)
    for z in [.276,1.284]:
        p.box(x,0,z,.317,.409,.109,pale,STONE,bevel=.047)
    loft([(x,0,z,r,r) for z,r in [(1.303,.141),(1.409,.179),(1.585,.151),(1.644,.081)]],pale,STONE,n=8)
    p.finish('石栏板 · 透雕云纹')


def build(Part,swatch):
    centre = (-16,-48,9.84)
    hall(Part('youzhou',centre),swatch)
    hall(Part('flank',(-7.78,-48,9.84)),swatch,True)
    for name,w,d,h,rise,lift,point in [
        ('hallroof',8.183,4.778,3.53,2.45,1.121,False),
        ('crown',6.618,4.01,6.802,2.198,.806,False),
        ('wingroof',3.403,3.371,3.068,1.614,.674,True),
        ('wingcap',2.778,2.694,5.027,1.416,.684,True)]:
        origin=centre if not point else (-7.78,-48,9.84)
        eaves(Part(name,origin),swatch,w,d,h,rise,lift,point)
    # The lower floor is an open colonnade. Lengthen the clear shaft below
    # the bearing blocks without scaling corbels, window tracery or tiles.
    import bpy
    for name in ['youzhou','flank','hallroof','crown','wingroof','wingcap']:
        rise=.97 if name in ('flank','wingroof','wingcap') else .78
        for obj in bpy.data.collections[name].objects:
            for v in obj.data.vertices:
                v.co.z+=rise*min(1,max(0,(v.co.z-.72)/1.34))
                # Calibrate the two storeys to the measured ratios of the
                # three bays. Retain sufficient depth to cover the passage.
                v.co.x*=.65
                v.co.y*=.945
                v.co.z*=.746
            obj.data.update()
    parapet(Part('cloudrail',(-16,-52.32,9.84)),swatch)
    board=Part('youzhouword',(-16,-52.46,8.854))
    # On the exterior the inscription is read from the right.
    # Horizontal boards, narrow seams, iron pins and fixing straps.
    board.box(0,.028,0,5.162,.122,1.162,0x4e281e,TIMBER,bevel=.019)
    for j,col in enumerate([0x6e3727,0x7f4830,0x874e37,0x78412d]):
        board.box(0,.119,(j-1.5)*.289,5.152,.09,.286,col,TIMBER,bevel=.009)
    for i in [-1,1]:
        board.box(0,.165,i*.563,5.11,.026,.022,0x663925,TIMBER)
        board.box(2.548*i,.172,0,.022,.025,1.149,0x562c1e,TIMBER)
        for j in [-1,0,1]:
            board.disc(i*2.438,.161,j*.465,.021,.023,0x614729,METAL,sides=8)
        board.box(i*1.95,.058,.607,.061,.103,.216,0x5c4732,METAL)
    board.finish('匾额 · 红木')
    for i,letter in enumerate('州酉'):
        board.letters(letter,'simkai.ttf',(i-.5)*1.758,.165,.017,1.066,.898,0xc99b55,.064,.039,.004)
    plate=Part('nanmen',(-16,-51.48,6.791))
    plate.box(0,0,0,1.158,.098,.456,0x372e28,PAINT)
    plate.finish('黑地金字悬牌')
    plate.letters('南 门','simkai.ttf',0,.052,0,.868,.361,0xe6b357,.39,.019)

