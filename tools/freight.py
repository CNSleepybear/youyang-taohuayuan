"""Small cargo trike. Z-up, nose down -Y, steering fork is a separate object."""
from math import sin,cos,pi
from bijin_details import shapes, PAINT, GLASS, METAL, ENAMEL, BLACK, BLACK2, RUBBER, STEEL

paint, lip, reflector = 0xbc2c29, 0x772a24, 0xa51013


def build(Part,swatch):
    p=Part('freight',(-56,37,0))
    loft,tube=shapes(p,swatch)
    box=p.box
    def wheel(x,d,k):
        def lathe(section,color,shader,n=20):
            loft([(x+sign*s,-d,.267,r,r) for s,r in section],color,shader,n=n,axis=0)
        sign=k or 1
        lathe([(-.076,.178),(-.08,.212),(-.071,.242),(-.055,.262),(-.023,.267),
               (.024,.267),(.051,.262),(.07,.238),(.079,.202),(.076,.173)],RUBBER,PAINT,28)
        lathe([(-.087,.145),(-.079,.175),(-.067,.183),(.063,.183),(.081,.178),(.085,.158)],STEEL,METAL)
        for side in ([-1,1] if not k else [k]):
            sign=side
            lathe([(.084,.156),(.086,.152)],0x242628,METAL)
            lathe([(.085,.085),(.098,.081),(.104,.062)],0x7e8381,METAL)
            lathe([(.103,.044),(.117,.041)],0xbcbebe,METAL,8)
            for i in range(7):
                a=i*2*pi/7
                tube([(x+.091*side,-d+cos(a)*.065,.267+sin(a)*.065),
                      (x+.086*side,-d+cos(a)*.158,.267+sin(a)*.158)],.017,STEEL,5)
    wheel(0,1.024,0)
    for k in [-1,1]:
        wheel(k*.512,-.858,k)
        # The fork passes on either side of the front tyre.
        tube([(.112*k,-1.029,.248),(.116*k,-.986,.426),(.097*k,-.911,.743)],.03,STEEL,7)
        tube([(.092*k,-.921,.655),(.095*k,-.973,.463)],.044,BLACK2,7)
    for i in range(14):
        def arch(j,sign):
            a=-.34+j*.214
            return (sign*.113,-1.024-.319*cos(a),.266+.318*sin(a))
        p.face([arch(i,-1),arch(i,1),arch(i+1,1),arch(i+1,-1)],swatch(paint,ENAMEL))
        for k in (-1,1):
            a,b=[arch(j,k) for j in (i,i+1)]
            p.face([a,b,(b[0],b[1],b[2]-.033),(a[0],a[1],a[2]-.033)],swatch(lip,ENAMEL))
    loft([(-.591,.858,.267,.058,.058),(.58,.858,.267,.058,.058)],BLACK,METAL,n=8,axis=0)
    for k in (-1,1):
        box(k*.35,-.296,.418,.091,2.104,.11,BLACK2,METAL)
        box(k*.352,-.877,.349,.086,.817,.07,BLACK,METAL)
    box(0,-.421,.436,.422,.754,.279,BLACK2,METAL,bevel=.052)
    box(0,.393,.326,1.037,1.073,.063,0x373638,METAL,bevel=.055)
    for j in range(-3,4):box(j*.118,.643,.37,.042,.311,.041,BLACK)
    p.finish('货三轮 · 焊接车架、前叉、轮毂')

    # Removable side boards, stiffeners, hinge knuckles and tie-downs.
    box(0,-.759,.611,1.236,1.453,.098,paint,ENAMEL,bevel=.031)
    for k in (-1,1):
        box(.594*k,-.764,.844,.049,1.43,.391,paint,ENAMEL)
        for j in range(4):
            box(.625*k,-.764,.714+j*.078,.018,1.393,.026,0x8e2722,ENAMEL)
        for j in range(5):
            box(.639*k,-.764+.344*(j-2),.839,.027,.05,.408,paint,ENAMEL)
        box(.604*k,-.76,1.045,.075,1.488,.063,lip,ENAMEL)
        box(.597*k,-.76,1.076,.041,1.491,.016,0xd95f4c,METAL)
        for d in (-1.231,-.269):
            tube([(.635*k,-d-.09,.646),(.635*k,-d+.09,.646)],.029,STEEL,7)
            box(.644*k,d,.635,.015,.142,.047,0xeed3ba,PAINT)
        box(.465*k,-1.487,.56,.263,.053,.118,BLACK)
        for j,c in enumerate([0xe69330,reflector,0xecd6ae]):
            box((.563-j*.092)*k,-1.521,.568,.082,.044,.082,c,ENAMEL,bevel=.008)
        box(k*.505,-1.183,.315,.193,.023,.281,RUBBER)
        box(k*.572,-.081,1.287,.045,.046,1.257,paint,ENAMEL)
    for d in [-1.467,-.065]:box(0,d,.851,1.19,.042,.391,paint,ENAMEL)
    for j in range(4):box(0,-1.496,.717+j*.091,1.134,.019,.026,lip,METAL)
    for j in [-1,0,1]:
        box(j*.519,-1.521,.861,.047,.039,.386,paint,ENAMEL)
        box(j*.501,-1.524,.649,.186,.047,.037,STEEL,METAL)
    box(0,-1.498,1.042,1.236,.043,.057,paint,ENAMEL)
    for j in range(6):box(0,-.086,1.137+j*.148,1.153,.039,.034,lip,ENAMEL)
    for k in (-1,1):box(k*.197,-.088,1.462,.028,.036,.888,lip,ENAMEL)
    p.finish('货三轮 · 活动挡板、车尾灯、货斗')

    box(0,.171,.526,.911,.458,.334,paint,ENAMEL,bevel=.06)
    box(0,.18,.729,.911,.492,.103,0x332b29,PAINT,bevel=.072)
    box(0,.008,.908,.91,.122,.367,BLACK,PAINT,bevel=.055)
    # Curved cab skin. A single index runs through the swept front panel
    # and windscreen so weather seals remain continuous around the corners.
    def panel(k,u):
        depth,h,w,c=profile[k]
        return ((u-.5)*2*w,-depth+.116*(2*u-1)**2,h)
    profile=[(.852,.351,.526,paint),(1.051,.591,.521,paint),
             (1.099,.715,.538,paint),(1.114,.992,.545,paint),
             (1.108,1.048,.554,BLACK),(.838,1.714,.554,0x345562),
             (.822,1.746,.551,BLACK),(.796,1.824,.563,paint)]
    for i,(_,_,_,c) in enumerate(profile):
        if not i:continue
        for j in range(12):
            col=paint if j in [0,11] else BLACK if j in [1,10] and i==5 else c
            m=swatch(col,GLASS if col==0x345562 else ENAMEL if col==paint else PAINT)
            p.face([panel(i-1,j/12),panel(i-1,(j+1)/12),panel(i,(j+1)/12),panel(i,j/12)],m)
    # Closed lower apron behind the front wheel.
    for k in [-1,1]:
        for i in range(1,5):
            a=panel(i-1,(k+1)/2)
            b=panel(i,(k+1)/2)
            p.face([a,b,(k*.47,-.746,b[2]),(k*.47,-.746,a[2])],swatch(lip,ENAMEL))
        tube([(.501*k,-.746,.35),(.526*k,-.749,1.008),(.531*k,-.592,1.729),
              (.478*k,-.012,1.793),(.441*k,.012,.693)],.029,BLACK2,8)
        tube([(.452*k,-.974,1.06),(.606*k,-.964,1.148),(.668*k,-.964,1.237)],.014,STEEL,7)
        box(.681*k,.966,1.257,.126,.064,.173,BLACK2,METAL,bevel=.026)
        box(.681*k,.928,1.257,.111,.022,.157,0x94a6a4,GLASS,bevel=.006)
    box(0,.388,1.833,1.184,.955,.101,paint,ENAMEL,bevel=.126)
    box(0,.382,1.891,1.045,.793,.053,0xcf4b42,ENAMEL,bevel=.092)
    box(0,.384,1.799,1.209,.981,.029,lip,ENAMEL,bevel=.126)
    tube([(-.326,-.579,1.078),(-.224,-.701,1.093),(0,-.727,1.037),
          (.224,-.701,1.093),(.326,-.579,1.078)],.019,STEEL,7)
    tube([(0,-.727,1.037),(0,-.946,.653)],.042,BLACK,8)
    tube([(.191,-1.12,1.039),(-.116,-.998,1.358)],.012,BLACK,5)
    tube([(-.214,-1.079,1.167),(.016,-.916,1.532)],.016,BLACK,5)
    p.disc(0,1.095,.783,.142,.074,lip)
    p.disc(0,1.159,.783,.119,.017,0xbdb6a0)
    p.disc(0,1.177,.783,.103,.017,0xe3d7b1,GLASS)
    for k in (-1,1):
        p.disc(.418*k,1.005,.849,.057,.063,0xe08522,ENAMEL)
    box(0,1.133,.625,.267,.031,.051,0xd2cab0,METAL)
    p.finish('货三轮 · 红雨棚、车把、曲面前窗和后视镜')

