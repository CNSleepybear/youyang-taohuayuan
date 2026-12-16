"""Lamp inspired by the paired scrolls and twin fittings beside the Youcheng.
Original measurements in metres, inferred from the relative height of a storey.
"""
from math import sin, cos, pi
from bijin_details import shapes

STEEL, GLOW, STONE = 11, 5, 43


def build(Part, swatch):
    p=Part('scrolllamp',(34,-34,0))
    loft,tube=shapes(p,swatch)
    grey,pale,blue,brass=0x676f78,0xbfc9ca,0x355371,0xab956d
    def spindle(shape,color,mat=STEEL,n=12,z=0):
        loft([(0,0,z+t,r,r) for t,r in shape],color,mat,n=n)
    spindle([(0,.198),(.124,.19),(.174,.133),(.916,.115),(1.12,.084),
             (5.361,.072),(5.516,.103),(5.551,.069)],grey)
    for z,r in [(.122,.178),(.887,.143),(1.067,.105),(5.347,.1)]:
        spindle([(-.044,r),(.013,r+.016),(.067,r)],blue,z=z)
        spindle([(.02,r+.018),(.037,r+.018)],brass,z=z)
    p.box(0,0,.031,.439,.423,.062,0x706b61,STONE,bevel=.036)
    for u in (-.161,.161):
        for v in (-.161,.161):
            loft([(u,v,.051,.025,.025),(u,v,.099,.024,.024)],grey,STEEL,n=6)
    p.box(0,.111,.496,.114,.015,.38,0x474d52,STEEL,bevel=.006)
    p.finish('河灯 · 变径钢杆与铸底')
    for side in (-1,1):
        # The swan neck carries the inner LED. The outer scroll returns on
        # itself to brace the hood without a visible horizontal crossbar.
        path=[(.042,5.43),(.066,5.612),(.117,5.806),(.192,6.038),
              (.313,6.226),(.477,6.363),(.647,6.435),(.792,6.456),
              (.898,6.414),(.983,6.324),(.991,6.211),(.968,6.105),(.86,6.011),
              (.709,5.963),(.557,5.964),(.464,6.037),(.466,6.161),(.529,6.193)]
        tube([(side*x,0,h) for x,h in path],.039,blue,7)
        tube([(side*(x+.011),-.021,h-.036) for x,h in path[1:13]],.014,grey,5)
        tube([(side*x,0,h) for x,h in [(.018,5.309),(.123,5.641),(.328,5.914),(.621,6.067),(.773,6.077)]],.042,pale,7)
        tube([(side*.581,0,6.442),(side*.59,0,6.209)],.027,grey,7)
        loft([(side*.594,0,z,r,r*.715) for z,r in [(6.2,.081),(6.242,.187),(6.276,.197),(6.346,.144),(6.378,.047)]],blue,STEEL,n=12)
        loft([(side*.594,0,z,r,r*.712) for z,r in [(6.149,.046),(6.169,.099),(6.207,.164),(6.246,.16)]],0xffedca,GLOW,1.95,n=12)
    spindle([(5.542,.068),(5.927,.031),(5.982,.02)],pale)
    p.finish('河灯 · 双瓣金属卷草与下照灯罩')

