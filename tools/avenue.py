"""Southern avenue fittings. Proportions of the clerestory in town/avenue.js.
Names are local place references. Street furniture design is original.
"""

IRON, GOLD, STONE, LETTER = 11, 0xe5c38c, 58, 13

def build(Part,mat):
    # A low, dark, bevelled plinth. Cast characters stand on separate pins.
    sites = [('bqname','土家八千'), ('bsname','伴山华府'), ('hdname','盛世华典'),
             ('yzname','酉州花园'), ('ygname','阳光佳苑')]
    for i,(key,text) in enumerate(sites):
        p=Part(key,(-26+i*7,-53,0))
        shade=(0x534137,0x465050,0x56352c,0x444140,0x58443c)[i]
        p.box(0,.0,.102,5.66,.967,.204,0x605d56,54,bevel=.072)
        p.box(0,.0,.253,5.42,.847,.128,0x8b8375,54,bevel=.028)
        p.box(0,.0,.364,5.16,.683,.094,0x3d3d36,IRON)
        p.box(0,.0,.997,5.387,.689,1.176,shade,STONE,bevel=.045)
        p.box(0,.0,1.604,5.457,.757,.055,0x756554,STONE,bevel=.013)
        for z in [.526,1.456]:
            p.box(0,.352,z,5.193,.019,.014,GOLD,IRON)
        for u in [-1,1]:
            x=u*2.383
            for j in range(4):
                # Small cast diamonds on both ends.
                k=.142-j*.034
                line=[(x-k,.974),(x,.974+k),(x+k,.974),(x,.974-k)]
                for a,b in zip(line,line[1:]+line[:1]):
                    dx=(a[0]-x)*.081
                    dz=(a[1]-.974)*.081
                    rx=(b[0]-x)*.081
                    rz=(b[1]-.974)*.081
                    p.face([(a[0],-.353,a[1]),(b[0],-.353,b[1]),
                        (b[0]+rx,-.354,b[1]+rz),(a[0]+dx,-.354,a[1]+dz)],mat(GOLD,IRON))
            for z in [.698,1.25]:
                p.box(x,.36,z,.017,.018,.186,GOLD,IRON)
            p.box(u*2.286,.271,.278,.424,.213,.059,0x665344,IRON,bevel=.012)
            p.box(u*2.286,.289,.311,.312,.071,.016,0xf8dbb2,5,.79)
        p.finish(text+' · 石座与铜嵌条')
        p.letters(text,'simkai.ttf',0,.346,.977,3.754,.738,GOLD,.301,.068)
    p=Part('yudutitle',(13,-54,0))
    for j,c in enumerate('渝都百货'):
        x=(j-1.5)*2.391
        p.box(x,-.034,0,1.937,.102,.077,0x662322,IRON)
        p.letters(c,'simhei.ttf',x,.021,.0,1.872,1.969,0xffead7,.729,.183)
    p.finish('渝都百货 · 外挑字架')
    # Low four-sided steel light boxes at entries. The cut-out roof and a
    # recessed lamp edge cast distinct silhouettes on the ground.
    p=Part('pavilionlit',(20,-53,0))
    p.box(0,0,.045,.522,.522,.09,0x62605a,54,bevel=.015)
    p.box(0,0,.502,.342,.342,.871,0x353a33,IRON,bevel=.013)
    p.box(0,0,.994,.418,.418,.113,0x796347,IRON,bevel=.018)
    p.box(0,0,1.247,.31,.31,.435,0xffebbf,5,1.45)
    for i in [-1,1]:
        for j in [-1,1]:
            p.box(i*.17,j*.17,1.249,.039,.039,.451,0x353a33,IRON)
    for z in [1.127,1.374,1.455]:
        p.box(0,0,z,.368,.368,.021,0x5d4c37,IRON,bevel=.014)
    p.box(0,0,1.486,.481,.481,.051,0x353a33,IRON,bevel=.015)
    p.box(0,0,1.548,.353,.353,.073,0x5d4c37,IRON,bevel=.018)
    p.finish('庭院灯 · 格栅、灯罩与石墩')

