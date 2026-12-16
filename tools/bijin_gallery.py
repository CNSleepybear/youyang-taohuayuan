"""Open two-storey gallery over 碧津桥. Coordinates centred on the deck.

Bay widths, timber sections and the reverse elevation are estimates. Projected
storey heights and setbacks follow the 2022 winter and municipal aerial views.
"""
from math import sin, cos, pi
from bijin_details import shapes
from gate_wood import eaves
WOOD,CAST,IRON,STONE,GLASS,LIGHT,TILE=36,12,11,21,7,5,16
RED=0x813e2c
DARK=0x562c21
GOLD=0xac8c54
OLD=0xaaa494
GREY=0x737572


def column(p,loft,x,d,z,h,r):
    foot=[(0,1.49),(.16,1.45),(.18,1.35),(.27,1.35),(.31,1.17),(.377,1.08)]
    loft([(x,-d,z+u,r*k,r*k) for u,k in foot],OLD,CAST,n=16)
    loft([(x,-d,z+.36,r,r),(x,-d,z+h,r*.923,r*.923)],RED,WOOD,n=18)
    for v in [.407,h-.744,h-.33]:
        k=r*(1.07 if v<1 else 1.012)
        loft([(x,-d,z+v,k,k),(x,-d,z+v+.052,k,k)],DARK,IRON,n=16)
    for j in range(3):
        level=z+h-.524+.159*j
        p.box(x,d,level,.614+.387*j,.346,.158,RED,WOOD,bevel=.046)
        p.box(x,d,level+.076,.302,.678+.196*j,.133,DARK,WOOD,bevel=.035)


def deck(p,swatch):
    loft,tube=shapes(p,swatch)
    for side in [-1,1]:
        depth=side*5.974
        for x in [-11.049,-6.737,-2.268,2.268,6.737,11.049]:
            column(p,loft,x,depth,0,5.619,.258)
        p.box(0,depth,5.215,22.941,.444,.49,RED,WOOD)
        p.box(0,depth,5.101,22.946,.461,.067,GOLD,IRON)
        p.box(0,side*6.316,5.609,23.862,.215,.292,0x615649,WOOD)
        p.box(side*11.18,0,5.226,.526,12.81,.472,RED,WOOD)
        p.box(side*11.701,0,5.31,.21,13.37,.37,DARK,WOOD)
        # Narrow diagonal knee braces beneath the binding beam.
        for n in range(5):
            for j in [-1,1]:
                x=4.434*(n-2)+j*2.217
                tube([(x-j*.195,-depth,4.565),(x-j*.693,-depth,4.927),
                      (x-j*1.044,-depth,5.041)],.093,RED,4,WOOD)
        p.box(0,side*6.331,4.877,3.622,.224,.918,0x322b24,WOOD,bevel=.08)
        for h in [4.449,5.295]:
            p.box(0,side*6.45,h,3.589,.045,.044,GOLD,IRON)
        for x in [-1.751,1.751]:
            p.box(x,side*6.45,4.883,.058,.045,.849,GOLD,IRON)
    for i in range(6):
        x=(i-2.5)*4.437
        p.box(x,0,5.356,.348,12.457,.549,DARK,WOOD)
    # Cross beams, ceiling boards, slender service conduit and flush light boxes.
    for i in range(25):
        p.box(0,(i-12)*.496,5.518,23.31,.489,.119,0x68432e if i%3 else 0x734b33,WOOD)
    for j in [-1,1]:
        p.box(0,j*4.457,5.022,22.285,.067,.105,0x443733,IRON)
        for i in range(5):
            x=(i-2)*4.437
            p.box(x,j*2.759,5.392,.644,1.484,.15,0x3a3d3b,IRON,bevel=.028)
            p.box(x,j*2.759,5.307,.542,1.38,.039,0xffe6b6,LIGHT,2.7,bevel=.03)
            for k in [-1,1]:
                p.box(x+.211*k,j*2.759,5.277,.03,1.37,.035,0xbdb6a9,IRON)
    p.box(0,0,5.793,23.67,13.719,.477,0x9b907e,CAST)
    p.finish('碧津桥下层 · 抱柱石和梁架')


def balcony(p,swatch,w,d,z,n):
    loft,tube=shapes(p,swatch)
    for side in [-1,1]:
        for cross in [False,True]:
            long=(d,w)[cross]
            short=(w,d)[cross]
            count=n if cross else 5
            def beam(x,u,y,length,depth,h,c,k=CAST):
                if cross:
                    p.box(x,(short+u)*side,z+y,length,depth,h,c,k)
                else:
                    p.box((short+u)*side,x,z+y,depth,length,h,c,k)
            # A solid low curb under the open rail.
            beam(0,0,.174,2*long+.35,.32,.35,OLD)
            beam(0,0,.343,2*long+.352,.39,.078,0xc0bba9)
            beam(0,0,.958,2*long+.172,.159,.145,0xa59076)
            beam(0,0,.496,2*long+.21,.104,.096,0x837466)
            for i in range(count+1):
                x=long*(2*i/count-1)
                if not cross and (i==0 or i==count):
                    continue
                beam(x,0,.563,.166,.169,1.083,0xafa591)
                beam(x,0,1.092,.236,.247,.109,OLD)
            for i in range(2*count):
                gap=long/count
                xc=-long+(i+.5)*gap
                beam(xc-.5*gap,0,.719,.092,.104,.402,GREY)
                for k in range(1,5):
                    beam(xc+(k/5-.5)*gap,0,.708,.046,.059,.439,0x79553e,WOOD)
            # Exposed painted concrete at the floor edge, a black drip groove.
            beam(0,.011,-.143,2*long+.196,.314,.235,0xa79b82)
            beam(0,.021,-.297,2*long+.233,.376,.082,0x4b4034,WOOD)
            beam(0,.033,.011,2*long+.43,.504,.129,0xc1c3ba)
    p.finish('廊桥 · 望柱和侧廊压顶')


def upper(p,swatch,w,d,z,floor):
    loft,tube=shapes(p,swatch)
    h=3.473 if floor==0 else 3.231
    for side in [-1,1]:
        for cross in [True,False]:
            half,depth=(w,d) if cross else (d,w)
            n=7 if cross else 4
            span=2*half/n
            def plank(u,v,y,a,b,c,col,k,strength=0):
                if cross:
                    p.box(u,side*(depth+v),z+y,a,b,c,col,k,strength)
                else:
                    p.box(side*(depth+v),u,z+y,b,a,c,col,k,strength)
            for i in range(n+1):
                u=half*(2*i/n-1)
                if cross or 0<i<n:
                    plank(u,0,h*.5,.196,.22,h,RED,WOOD)
                    for j in range(2):
                        plank(u,0,h-.63+j*.17,.364+j*.292,.328,.144,DARK,WOOD)
                if i>=n:continue
                x=u+.5*span
                # Recessed actual window plane, two depths of frames.
                plank(x,-1.044,.623,span,.178,1.241,0xb5a080,CAST)
                plank(x,-1.046,h-.42,span,.178,.867,0x614231,WOOD)
                plank(x,-1.041,1.927,span,.115,1.58,[0x493b34,0x283539,0x4c5757][(i+floor)%3],GLASS,.035)
                plank(x,-.888,1.221,span,.136,.124,0x69432c,WOOD)
                for l in range(5):
                    plank(u+span*l/5,-.907,1.934,.069,.116,1.513,0x432b21,WOOD)
                if i%2==floor:
                    plank(x,-.869,2.24,span,.093,.058,0x422f23,WOOD)
            plank(0,0,h-.231,half*2,.338,.394,DARK,WOOD)
            plank(0,.03,h-.159,half*2,.33,.08,0xbc9262,IRON)
    p.box(0,0,z+h-.014,2*w+.89,2*d+.72,.284,0x785138,WOOD)
    p.finish('碧津桥 · 退台窗扇与檐柱')


def build(Part,swatch):
    lower=Part('bridgebase',(0,-40,0))
    deck(lower,swatch)
    for index in range(2):
        p=Part('bridge'+str(index),(0,-40,0))
        w,d,z=(11.382,6.564,6.09) if not index else (9.836,5.533,9.974)
        balcony(p,swatch,w,d,z,8)
        upper(p,swatch,w-.52,d-.59,z,index)
        if index==0:
            p.box(0,0,9.776,21.24,12.087,.45,0x8e8273,CAST)
            p.box(0,0,9.889,21.681,12.323,.09,0xc3c3b5,CAST)
            p.finish('二层挑檐 · 石灰收边')
    roof=Part('bridgecap',(0,-40,0))
    eaves(roof,swatch,10.976,6.48,13.48,1.207,.291)
    name=Part('bridgename',(0,-46.48,4.858))
    for k,char in enumerate('碧津桥'):
        name.letters(char,'simkai.ttf',(k-1)*.935,0,0,.701,.706,0xd4b889,.31,.053)

