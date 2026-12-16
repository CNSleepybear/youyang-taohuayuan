"""Courtyard and roof details. Blender kit, Z up, local metres."""
from math import pi, sin, cos
from bijin_details import shapes

METAL, GLASS, STONE, ENAMEL = 11, 7, 12, 22


def thermal(unit, swatch):
    loft, tube = shapes(unit, swatch)
    steel, indigo, enamel = 0x9faaa9, 0x183948, 0xd9d9cb
    # Insulated cylinder, its end mouldings and a bent return pipe.
    loft([(x,.63,1.49,r,r) for x,r in [(-1.06,.21),(-1.02,.263),(-.94,.271),
        (.94,.271),(1.02,.263),(1.06,.21)]], enamel, METAL, n=12, axis=0)
    for k in (-1,1):
        loft([(k*x,.63,1.49,r,r) for x,r in [(.922,.272),(.977,.275),(1.045,.25),(1.079,.202)]],
             indigo, ENAMEL, n=12, axis=0)
        x = k*.849
        unit.box(x,-.628,.751,.054,.062,1.51,steel,METAL)
        tube([(x,-.71,.118),(x,.625,1.392)],.043,steel,5)
        tube([(x,-.735,.086),(x,.661,.086)],.039,steel,5)
        tube([(x,-.078,.136),(x,.622,.89)],.032,0x758482,4)
        for y in [-.681,.64]:
            unit.box(x,-y,.056,.241,.22,.111,0x726b5e,STONE)
    for i in range(17):
        x=(i-8)*.093
        tube([(x,-.689,.216),(x,.592,1.39)],.035,0x164867,ENAMEL,6)
    unit.box(0,.717,.201,1.862,.112,.121,indigo,METAL)
    unit.box(0,-.603,1.139,1.695,.059,.047,steel,METAL)
    tube([(1.04,.622,1.508),(1.168,.625,1.491),(1.231,.622,1.416),
          (1.239,.62,.089),(1.236,.723,.043),(1.246,1.289,.031)],.034,0x937454,7)
    unit.finish('天台 · 太阳能热水器、水箱与真空管')


def aerial(p, swatch):
    _, tube=shapes(p, swatch)
    steel=0x858683
    p.box(0,0,.077,.36,.33,.155,0x72685a,STONE)
    tube([(0,0,0),(0,0,3.311)],.036,steel,6)
    tube([(0,-.92,3.173),(0,.81,3.173)],.022,steel,5)
    for n in range(9):
        y=-.868+n*.201
        r=.31+n*.057
        tube([(-r,y,3.201),(r,y,3.201)],.013,0x898e8a,5)
    tube([(0,-.458,3.191),(.035,.017,2.5),(.034,.016,1.07),
          (.18,.07,.736),(.381,.089,.211),(.702,.143,.017)],.012,0x383c38,4)
    p.finish('旧楼 · 屋面天线')


def build(Part, swatch):
    thermal(Part('solar',(9,-16,0)), swatch)
    aerial(Part('antenna',(12,-16,0)), swatch)

