"""Small shops around the footbridge and the narrow riverside market."""
from random import Random
from math import sin,cos,tau
from bijin_details import shapes, PAINT, METAL, GLASS, RUBBER, STEEL, BLACK2

white,blue,red=0xd3cdc1,0x255694,0xb33744

def ice(p,swatch):
    # Real footprint and a double sliding cover, with a rear compressor grille.
    for k in (-1,1):
        for l in (-1,1):
            p.disc(.496*k,.233*l,.055,.055,.043,RUBBER,PAINT,sides=9)
            p.box(.496*k,.233*l,.097,.069,.044,.054,STEEL,METAL)
    p.box(0,0,.436,1.156,.653,.7,0xdedbd6,METAL,bevel=.048)
    p.box(0,0,.124,1.161,.663,.049,0x817b74,METAL,bevel=.044)
    p.box(0,0,.773,1.195,.687,.092,blue,METAL,bevel=.052)
    p.box(0,0,.819,1.104,.594,.029,BLACK2,PAINT,bevel=.044)
    for side in (-1,1):
        h=.836+side*.009
        p.box(.27*side,0,h,.557,.582,.024,0xcdc9bd,METAL,bevel=.017)
        p.box(.27*side,0,h+.014,.52,.538,.012,0x6a8384,GLASS,.033,bevel=.012)
        p.box(.41*side,.083,h+.032,.039,.178,.026,0xe0e0dd,METAL,bevel=.017)
        p.box(.574*side,0,.561,.015,.549,.353,red,PAINT)
        p.box(.574*side,0,.25,.014,.46,.179,0x646565,METAL)
        for n in range(5):
            p.box(.583*side,0,.165+.036*n,.008,.463,.017,0xa49e9c,METAL)
    p.box(0,.326,.458,1.069,.006,.539,red,PAINT)
    p.finish('校门外 · 双推盖冰柜')

def shelves(p,swatch):
    rng=Random(8991)
    for x in (-.447,.447):
        p.box(x,0,.809,.036,.059,1.606,blue,METAL)
        p.box(x,-.18,.802,.031,.049,1.597,STEEL,METAL)
        p.box(x,.012,.046,.069,.481,.052,RUBBER,PAINT)
    p.box(0,-.178,.86,.909,.027,1.563,0xaeb4ad,METAL)
    hues=[0xecd060,0xb9302a,0x1c647c,0x538597,0xee6f58,0x71987c,0xf1e1bd,0x9b656f]
    for j in range(5):
        z=.117+j*.295
        p.box(0,.031,z,.943,.43,.027,0xb0b4b2,METAL)
        p.box(0,.232,z,.937,.033,.057,blue,METAL)
        for k in range(4):
            x=(k-1.5)*.225
            w=rng.uniform(.149,.212)
            h=rng.uniform(.179,.253)
            col=rng.choice(hues)
            if j==0:
                for t in range(4):
                    p.box(x,.112,z+.041+t*.051,w,.229,.048,rng.choice(hues),PAINT)
            else:
                p.box(x,-.005,z+.015+h*.5,w,.186,h,col,PAINT)
                p.box(x,.09,z+.015+h*.5,w-.009,.007,h-.019,white,PAINT)
                p.box(x,.1,z+.015+h*.5,w,.013,h,col,PAINT)
                p.box(x,.109,z+.019+h*.766,w*.73,.007,.034,0xe6dfcb,PAINT)
                p.box(x,.109,z+.021+h*.474,w*.33,.009,.065,rng.choice(hues),PAINT)
            p.box(x,.251,z,.09,.005,.032,0xe6dacd,PAINT)
    p.box(0,-.116,1.638,.954,.128,.152,blue,METAL,bevel=.032)
    p.finish('文具店 · 课本与作业本陈列架')

def build(Part,swatch):
    ice(Part('icechest',(28,-17,0)),swatch)
    shelves(Part('bookstand',(30,-17,0)),swatch)

