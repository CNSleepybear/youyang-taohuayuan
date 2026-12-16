"""Entrance, lintel and fretwork of the hotel on Zhonglingshan Avenue.

Coordinates measured by relative proportion in the public front photograph.
Origin is the centre of the landing. Positive 'd' projects towards the road.
"""
from math import hypot
from bijin_details import shapes, METAL, GLASS, LIGHT, RUBBER, PAINT

brass,copper=0xc8ac77,0x826843
wine,gold,dark=0x441f1f,0xd6bd8b,0x272529

def build(Part,swatch):
    p=Part('liscal',(45,-17,0))
    _,tube=shapes(p,swatch)
    def box(x,d,z,w,a,h,color=brass,shader=METAL,strength=0,bevel=0):
        p.box(x,d,z,w,a,h,color,shader,strength,bevel=bevel)
    def band(x,z,u,v,d,w=.14):
        dx,dz=u-x,v-z
        t=.5*w/hypot(dx,dz)
        # Keep the thin return face slightly darker than the polished bevel.
        outline=[(x-dz*t,z+dx*t),(x+dz*t,z-dx*t),(u+dz*t,v-dx*t),(u-dz*t,v+dx*t)]
        faces=[[(a,-depth,h) for a,h in outline] for depth in (d-.087,d)]
        p.face(faces[0][::-1],swatch(copper,METAL))
        p.face(faces[1],swatch(brass,13,.14))
        for i in range(4):
            p.face([faces[0][i-1],faces[0][i],faces[1][i],faces[1][i-1]],swatch(copper,METAL))
    # Opaque side returns, side lights and a recessed pair of bronze doors.
    box(0,-.58,2.248,7.32,.15,4.499,0x293632,53,.07)
    for side in [-1,1]:
        x=side*3.592
        box(x,.132,4.966,.181,1.754,9.932,copper)
        box(x,1.038,4.966,.217,.148,9.932,brass)
        box(x,-.229,1.918,.274,1.889,3.836,brass)
        box(2.657*side,.35,2.151,1.612,1.24,4.26,0x3a4740,53,.12)
        for k in range(2):
            u=(.451+.907*k)*side
            box(u,-.247,1.55,.897,.033,3.096,0x312721,53,.083)
            for j in [-1,1]:
                box(u+j*.439,-.197,1.56,.079,.131,3.123,copper)
                box(u+j*.413,-.121,1.57,.032,.041,3.07,gold)
            for z,h in [(.081,.162),(.911,.036),(2.974,.21)]:
                box(u,-.151,z,.86,.086,h,brass)
            u+=side*(.33 if k==0 else -.33)
            tube([(u,.091,.626),(u,-.061,.626),(u,-.061,2.123),(u,.091,2.123)],.027,gold,8)
        box(2.681*side,.98,1.77,1.673,.103,3.542,0x505a52,53,.41)
        band(side*1.853,0,side*3.497,3.63,1.067)
        band(side*3.484,.03,side*1.824,3.63,1.089)
        box(1.828*side,.491,1.944,.184,1.271,3.887,brass)
        box(side*2.771,.478,.107,1.702,1.306,.214,dark,METAL)
    box(0,.476,3.436,3.624,1.113,.738,copper)
    box(0,1.062,3.458,3.471,.093,.571,0x544333,METAL)
    # Tall glazed bay, with the clipped diamond pattern in front of the glass.
    box(0,1.011,7.17,7.183,.071,5.167,0x5e7677,53,.53)
    for k in range(-4,5):
        box(k*.785,1.059,7.192,.028,.053,5.172,0x70787a)
    for z in (4.585,7.206,9.882):
        box(0,1.096,z,7.289,.11,.085,brass)
    clip=3.543
    for sign in [-1,1]:
        for v in [2.247,5.256,8.265,11.274]:
            left=max(-clip,4.67-v)
            right=min(clip,9.815-v)
            if right-left>.01:
                band(left*sign,v+left,right*sign,v+right,1.168+sign*.016,.169)
    for side in [-1,1]:
        box(side*3.602,1.126,7.179,.185,.215,5.364,brass)
    box(0,1.12,9.955,7.458,.256,.176,gold)
    # Projecting bronze canopy, three shadow gaps, soffit and recessed spots.
    box(0,1.368,4.316,7.681,3.683,.321,wine)
    box(0,1.368,4.564,7.852,3.785,.18,0x633137)
    box(0,1.368,4.701,7.949,3.818,.118,dark)
    box(0,1.368,4.148,7.662,3.602,.07,0x91704e)
    for k in range(-4,5):
        box(.794*k,1.371,4.108,.013,3.412,.017,dark)
        for d in [1.517,2.71]:
            box(.794*k,d,4.094,.139,.138,.032,dark)
            box(.794*k,d,4.071,.095,.095,.02,0xffdb97,LIGHT,2.074,bevel=.029)
    for side in [-1,1]:
        box(1.336*side,2.483,4.089,1.204,1.073,.054,copper)
        for n in range(11):
            box(1.336*side,2.052+n*.086,4.053,1.151,.051,.034,dark)
    box(0,3.214,3.971,7.472,.129,.528,0x922026,PAINT)
    box(0,1.766,.013,3.679,1.321,.026,0x693930,PAINT)
    p.finish('钟灵山大道 · 门斗、菱格和铜门')
    # Back-lit lettering on steel channels, raised off the curtain wall.
    for z in [11.109,11.799,12.277]:
        box(0,-.255,z,8.117,.117,.065,dark)
    for k in range(-5,6):
        box(k*.773,-.425,11.707,.056,.429,1.535,dark)
    p.finish('酒店 · 字架')
    p.letters('久龍·利斯卡尔酒店','simhei.ttf',0,-.169,12.024,8.112,.871,0xffefd5,1.24,.132)
    p.letters('JiuLong Carl Ellis Hotel','timesbd.ttf',0,-.165,11.161,8.11,.523,0xf4e7d3,1.046,.113)

