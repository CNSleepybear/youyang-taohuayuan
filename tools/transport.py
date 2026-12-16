"""Road vehicles and street hardware, Blender +Y points towards the rear."""
from math import sin, cos, tau

STEEL, GLAZING, PAINT, LAMP = 11, 46, 22, 5
ivory, belt, tyre, glass, red = 0xe7e5df, 0x363d43, 0x1b1d21, 0x233846, 0xc22920


def ambulance(Part, swatch):
    p=Part('ambulance',(42,43,0))
    box=p.box
    def wheel(x,d,k):
        z=.359
        def point(j,r,x0):
            return (x+k*x0,-d+r*cos(j*tau/20),z+r*sin(j*tau/20))
        for i in range(20):
            for r0,r1,dx,dd,paint in [
                (.352,.352,-.18,-.017,tyre),(.352,.316,-.017,0,tyre),
                (.316,.219,0,.009,tyre),(.219,.192,.009,.032,0xcccfc9),
                (.192,.116,.032,.042,0x828c92 if i%2 else 0x454949),
                (.116,0,.042,.066,0xaaaaa5)]:
                v=[point(i,r0,dx),point(i+1,r0,dx),point(i+1,r1,dd)]
                if r1:
                    v.append(point(i,r1,dd))
                p.face(v if k>0 else v[::-1],swatch(paint,STEEL if r0<.22 else 0))
    def frame(h,f,w,r):
        pts=[(-w+.224,f),(w-.224,f),(w-.065,f-.063),(w,f-.21),
             (w,r+.151),(w-.075,r+.022),(w-.145,r)]
        pts+= [(-x,d) for x,d in pts[2:][::-1]]
        return [(x,-d,h) for x,d in pts]
    levels=[
        ((.195,2.53,.931,-2.46),belt),((.465,2.61,.978,-2.57),ivory),
        ((.771,2.58,.981,-2.564),ivory),((.897,2.427,.982,-2.556),red),
        ((1.096,1.916,.982,-2.544),ivory),((1.172,1.752,.976,-2.537),ivory),
        ((1.235,1.695,.969,-2.527),glass),((1.978,.992,.919,-2.443),ivory),
        ((2.039,.969,.914,-2.433),ivory),((2.289,.862,.867,-2.411),ivory),
        ((2.368,.763,.775,-2.324),ivory)]
    f=frame(*levels[0][0])
    for (next_shape,_),(_,col) in zip(levels[1:],levels):
        g=frame(*next_shape)
        for i in range(len(f)):
            use=col
            if col==glass and i not in (1,4,7,10):
                use=ivory
            p.face([f[i-1],f[i],g[i],g[i-1]],swatch(use,GLAZING if use==glass else PAINT))
        f=g
    p.face(f,swatch(ivory,PAINT))
    for k in [-1,1]:
        x=k*.989
        for d in [-1.709,1.623]:
            wheel(1.005*k,d,k)
        for d in [.207,-1.142]:
            box(k*.946,d,1.584,.054,.12,.88,ivory,PAINT)
            box(x,d,.719,.018,.019,.926,0x636871)
            box(x,d+.218,1.094,.047,.218,.048,belt)
        box(k*.971,-1.042,1.475,.035,2.51,.373,0xa8b8b7,STEEL)
        box(x,.979,1.367,.441,.066,.068,belt)
        box(k*1.14,1.081,1.478,.207,.179,.314,belt,0,bevel=.052)
        box(k*1.135,.99,1.478,.162,.032,.259,glass,GLAZING)
        box(k*.569,-2.501,1.627,.631,.045,.653,glass,GLAZING)
        box(k*.736,2.528,.655,.361,.219,.197,0x40474e,STEEL,bevel=.045)
        box(k*.739,2.627,.654,.317,.042,.147,0xfff1d5,LAMP,1.06,bevel=.02)
        box(k*.853,2.643,.649,.054,.04,.129,0xeb812c,LAMP,.48)
        box(k*.851,2.578,.419,.168,.045,.076,0xbec8c8,STEEL)
        box(k*.881,2.589,.316,.092,.063,.118,0x292f36,STEEL)

        box(k*.763,-2.486,.868,.225,.227,.514,red,LAMP,.473)
        box(k*.549,.406,2.553,.415,.274,.151,0x174784,GLAZING,bevel=.073)
        box(k*.484,-2.043,2.416,.292,.187,.174,0x354578,GLAZING)
    box(0,.406,2.474,1.604,.316,.088,belt,STEEL)
    box(0,.406,2.542,.737,.241,.149,ivory,STEEL)
    box(0,-1.347,2.388,1.119,.772,.147,0xbbbbb1,STEEL,bevel=.09)
    box(0,2.587,.639,1.017,.064,.251,belt,STEEL)
    for i in range(3):
        box(0,2.623,.573+.073*i,.976,.012,.023,0xa4aaac,STEEL)
    box(0,2.619,.403,.446,.037,.144,0x195089,STEEL)
    box(0,2.597,.29,1.593,.072,.082,0x232b32,STEEL)
    for k in [-1,1]:
        box(k*.372,1.725,1.237,.68,.038,.034,0x24272a,STEEL)
        box(k*.392,1.77,1.199,.048,.121,.078,0x24272a,STEEL)
    p.finish('院前接驳车 · 车身与轮毂')

def transit(Part, swatch):
    """Short urban low-floor single decker. Doors are separate moving meshes."""
    p=Part('citybus',(45,59,0))
    box=p.box
    dark,gloss,trim,al,rail=0x182127,0x364041,0x747971,0xabb3b0,0xf3ad3a
    rubber=0x1e1e1d
    sky=0xf1f4f4
    def hull(length,width,h,thickness,material):
        c,m=material
        box(0,0,h,width,length,thickness,c,m,bevel=.221)

    # Wheels, doors and glazing actually cut the body rather than sitting
    # on a solid box. Independent nose and tail have different cross-sections.
    hull(9.051,2.183,.406,.247,(rubber,0))
    hull(8.891,2.32,.592,.102,(0x656866,STEEL))
    hull(9.335,2.429,2.756,.307,(sky,PAINT))
    hull(9.383,2.465,2.62,.11,(dark,STEEL))
    hull(9.407,2.381,2.933,.098,(0xbcbdb7,STEEL))
    hull(9.254,2.347,3.003,.065,(0xd3d4cd,STEEL))
    box(0,-.531,3.122,1.83,3.9,.214,0xb4b8af,STEEL,bevel=.151)
    for d in [-1.658,-.572,.521]:
        for i in range(17):
            box(0,d+(i-8)*.048,3.238,1.437,.024,.029,trim,STEEL)
        box(0,d,3.253,.038,.871,.044,trim,STEEL)
    for d in [-3.1,2.522]:
        box(0,d,3.073,1.411,1.089,.121,ivory,STEEL,bevel=.121)
    for k in [-1,1]:
        # Cast end caps and upright rounded corners
        for d0 in [-4.457,4.457]:
            sign=1 if d0>0 else -1
            box(1.051*k,d0,1.961,.329,.31,1.798,dark,STEEL,bevel=.131)
            box(1.012*k,d0,1.421,.398,.273,.471,dark,STEEL)
            box(1.122*k,d0,1.967,.241,.213,1.801,sky,PAINT,bevel=.095)
            box(.924*k,sign*4.608,1.972,.119,.122,1.64,dark,STEEL,bevel=.051)
        # Modular side wall and side-rub strips
        gaps=[(-4.412,-1.807),(-.638,3.153),(4.242,4.452)] if k>0 else [(-4.412,4.452)]
        for u,v in gaps:
            x=k*1.178
            use=abs(u-v)
            z=(u+v)/2
            for h,t,c,m in [(.537,.557,sky,PAINT),(.988,.449,ivory,STEEL),
                              (1.286,.173,sky,PAINT),(1.394,.056,dark,STEEL)]:
                box(x,z,h,.122,use,t,c,m)
            box(1.253*k,z,.688,.043,use,.046,0xdaddd5,STEEL)
            box(1.248*k,z,.29,.036,use,.104,dark,STEEL)
            box(1.241*k,z,1.133,.024,use,.059,sky,PAINT)
            box(1.201*k,z,2.163,.047,use,.052,dark,STEEL)
        for d in [-4.418,-3.243,-1.833,-.612,.624,1.836,3.143,4.269]:
            box(1.188*k,d,1.99,.109,.085,1.166,dark,STEEL)
            box(1.258*k,d,.711,.027,.013,.698,0x4e5151)
            box(.998*k,d,2.551,.297,.037,.089,trim,STEEL)
        for d in [-3.433,.874,2.886]:
            box(1.255*k,d,1.229,.027,.133,.073,0xc98634,LAMP,.74)
        for d in [-2.911,2.388]:
            p.face([(x*k,-d-y,z) for x,y,z in [(1.251,-.534,.258),(1.251,.534,.258),
                (1.253,.534,.54),(1.253,.398,.771),(1.253,.243,.919),
                (1.253,-.243,.919),(1.253,-.398,.771),(1.253,-.534,.54)]],swatch(rubber,0))
            for j in range(18):
                a,b=j*tau/36,(j+1)*tau/36
                pts=[(1.274*k,-d-r*cos(t),.443+r*sin(t)) for t,r in [(a,.506),(a,.552),(b,.552),(b,.506)]]
                p.face(pts,swatch(0x3d474c,STEEL))
        box(1.257*k,-3.914,.912,.051,.734,.576,0x414945,STEEL)
        for j in range(8):
            box(1.292*k,-3.914,.668+j*.067,.038,.751,.027,trim,STEEL)
    p.finish('公交 · 四角车架和裙板')
    # Driver's face, console, headlights, splayed corner mirrors.
    box(0,4.344,.653,2.47,.782,.838,sky,PAINT,bevel=.226)
    box(0,4.414,1.032,2.482,.628,.25,ivory,STEEL,bevel=.184)
    box(0,4.549,1.197,2.279,.284,.134,dark,STEEL,bevel=.091)
    box(0,4.441,2.583,2.329,.466,.537,dark,STEEL,bevel=.124)
    box(0,4.428,2.893,2.294,.508,.106,sky,PAINT,bevel=.123)
    box(0,4.693,.304,1.694,.129,.087,rubber,STEEL,bevel=.055)
    box(0,4.746,.57,.93,.045,.31,dark,STEEL)
    for i in range(5):
        box(0,4.782,.438+i*.055,.944,.043,.013,trim,STEEL)
    for i in range(3):
        box(0,4.755,.841+i*.054,1.426,.023,.024,al,STEEL)
    p.disc(0,4.785,.918,.091,.014,al)
    p.disc(0,4.806,.918,.067,.014,dark)
    for k in [-1,1]:
        x=.898*k
        box(x,4.666,.744,.422,.205,.35,dark,STEEL,bevel=.076)
        for j in [-1,1]:
            p.disc(x+j*.088,4.764,.742,.083,.021,al)
            p.disc(x+j*.088,4.788,.742,.064,.018,0xffeac5,LAMP,2.68 if j==k else 1.26)
        box(x,4.777,.863,.329,.023,.039,0xf49529,LAMP,1.22)
        box(x,4.729,.461,.286,.069,.066,ivory,LAMP,1.11)
        box(1.181*k,4.199,2.55,.268,.132,.146,sky,PAINT,bevel=.05)
        box(1.329*k,4.404,2.55,.118,.441,.097,dark,STEEL)
        box(1.411*k,4.578,2.295,.213,.151,.544,dark,STEEL,bevel=.059)
        box(1.411*k,4.5,2.295,.181,.023,.467,0x768892,GLAZING)
    box(-.422,4.039,1.19,1.53,.662,.314,0x393e41,STEEL,bevel=.14)
    box(-.623,3.54,.898,.474,.444,.63,0x252e33)
    box(-.627,3.321,1.392,.474,.143,.836,0x263035)
    box(.406,3.09,1.17,.283,.311,1.11,0x544f48,STEEL,bevel=.061)
    box(.406,3.09,1.74,.299,.324,.146,rail,STEEL,bevel=.061)
    box(.406,3.09,1.82,.241,.282,.078,dark)
    p.finish('公交 · 前脸和驾驶室')
    box(0,-4.266,.848,2.479,.882,1.199,sky,PAINT,bevel=.199)
    box(0,-4.328,1.397,2.456,.713,.272,ivory,STEEL,bevel=.189)
    box(0,-4.483,2.579,2.218,.398,.53,dark,STEEL,bevel=.116)
    box(0,-4.41,2.886,2.333,.541,.103,sky,PAINT,bevel=.137)
    box(0,-4.72,.848,1.55,.074,.582,dark,STEEL)
    for i in range(7):
        box(0,-4.769,.623+i*.076,1.533,.041,.034,trim,STEEL)
    box(0,-4.659,.316,2.024,.172,.147,rubber,STEEL)
    for k in [-1,1]:
        box(k*.998,-4.651,.886,.284,.204,.961,dark,STEEL,bevel=.061)
        for j in range(4):
            box(k*.998,-4.759,.566+j*.214,.208,.02,.163,
                [red,ivory,red,0xe99437][j],LAMP,[1.8,.24,.82,.76][j])
        box(.591*k,-4.412,3.042,.547,.112,.052,red,LAMP,.833)
    p.finish('公交 · 后围和尾灯')
    for d in [-1.219,3.699]:
        for j in range(2):
            box(1.011-j*.267,d,.363+j*.122,.3,1.151,.146,0x4f5354,STEEL)
            box(1.143-j*.267,d,.435+j*.122,.069,1.116,.023,rail,STEEL)
        for k in [-1,1]:
            box(.994,d+.552*k,1.57,.055,.055,1.976,rail,STEEL)
    for k in [-1,1]:
        for d in [-3.82,-3.049,-2.284,-1.471,-.651,.14,.931,1.711,2.454]:
            if k>0 and abs(d+1.21)<.921:
                continue
            for du in [.444,.882]:
                x=k*du
                box(x,d-.171,1.391,.389,.118,.737,0x2f6683,STEEL,bevel=.044)
                box(x,d,1.062,.394,.468,.145,0x435966,STEEL,bevel=.034)
                box(x,d,.803,.151,.344,.36,0x373a38,STEEL)
                box(x,d-.157,1.761,.286,.067,.056,rail,STEEL)
        for d in [-3.169,-1.93,.294,1.891,3.07]:
            box(k*.251,d,1.578,.039,.039,1.982,rail,STEEL)
        box(k*.337,-.586,2.302,.046,7.177,.048,rail,STEEL)
        box(k*.633,-.276,2.578,.084,7.9,.046,0xfff6e8,LAMP,.94)
    p.finish('公交 · 客席、台阶和内扶杆')


