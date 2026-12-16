"""Youzhou Bridge turning: lettering and fixtures in Blender metres, Z up."""
from math import sin,cos,pi,tau
from bijin_details import shapes,PAINT,GLASS,METAL,LIGHT

ivory,bronze,gunmetal=0xf3f0e5,0x725443,0x333338

def arched(p,word,h,r,width,height,color,power):
    # Rotate the solid glyphs individually. Their fronts stay flat and
    # stand proud of the radius followed by the spandrel and mounting rail.
    step=width/len(word)
    for i,ch in enumerate(word):
        p.letters(ch,'simhei.ttf',0,.012,h,step*.819,height,color,power,.107)
        mesh=p.collection.objects[-1].data
        a=pi/4+step*(i-(len(word)-1)/2)/r
        for v in mesh.vertices:
            x,y,z=v.co
            v.co=(x*cos(a)+(r-y)*sin(a),x*sin(a)-(r-y)*cos(a),z)
        mesh.update()

def lettering(Part,swatch):
    p=Part('jhlights',(113,-38,0))
    # Local origin coincides with the common drum axis. Balcony rim at 24m.
    arched(p,'佳惠生活广场',5.804,6.827,7.845,1.096,ivory,1.921)
    arched(p,'乡村基',9.242,6.744,3.283,.732,ivory,1.082)
    arched(p,'尚客优酒店',24.793,6.486,8.651,1.217,ivory,2.237)
    for i in range(12):
        a=pi*.5*(i+.5)/12
        x=6.361*sin(a)
        d=6.361*cos(a)
        p.box(x,d,24.538,.065,.06,1.69,gunmetal,METAL)
        for z in (24.442,25.146):
            # Continuous steel back rails
            left=pi*.5*i/12
            right=pi*.5*(i+1)/12
            _,tube=shapes(p,swatch)
            tube([(6.404*sin(phi),-6.404*cos(phi),z) for phi in (left,right)],.047,gunmetal,5)
    p.finish('佳惠转角 · 屋顶支架')
    p=Part('ccfront',(103,-44,0))
    for i in range(-3,4):
        p.box(i*1.296,.017,1.364,.047,.296,1.33,gunmetal,METAL)
    p.box(0,0,.84,9.32,.317,.087,gunmetal,METAL)
    p.box(0,.038,1.374,9.278,.218,.072,gunmetal,METAL)
    p.box(0,.032,.422,11.528,.316,.757,0x373647,METAL,bevel=.034)
    p.finish('城市便捷 · 门楣背架')
    p.letters('城市便捷酒店','simhei.ttf',0,.21,1.475,8.741,1.071,0x21ced3,.769,.146)
    p.letters('CITY COMFORT INN','arial.ttf',0,.198,.434,5.836,.376,ivory,.377,.046)
    p=Part('ccside',(86,-44,0))
    for i in range(8):
        p.box(0,0,.091+i*.164,12.425,.119,.064,0xc9c8c1,METAL)
    p.finish('城市便捷 · 三楼导向条')
    p.letters('城市便捷酒店','simhei.ttf',-.19,.074,.652,8.49,.894,0x32eac6,1.426,.094)
    p=Part('hualintel',(100,-47,0))
    p.box(0,.006,0,4.317,.428,1.332,0xc4c4c3,18,bevel=.042)
    p.box(0,.236,.638,4.378,.205,.072,0xa3a2a1,METAL)
    p.box(0,.236,-.639,4.378,.205,.071,0xa3a2a1,METAL)
    p.finish('华淞 · 银灰招牌底板')
    p.letters('华淞宾馆','simkai.ttf',0,.23,0,3.732,.79,0xa31e32,.301,.08)
    p=Part('yashenroof',(85,-51,0))
    for k in range(7):
        p.box((k-3)*2.081,0,1.354,.079,.119,2.655,gunmetal,METAL)
    for y in (.478,1.126,2.292):p.box(0,.027,y,13.914,.079,.074,gunmetal,METAL)
    p.finish('亚伸 · 楼顶字架')
    p.letters('亚伸广场','simhei.ttf',0,.132,1.822,12.38,1.941,0x204673,.252,.147)

def gates(p,swatch):
    # A set of paired supermarket exit lanes, tubular swing arms and
    # illuminated card terminals. They flank the clear central passage.
    _,tube=shapes(p,swatch)
    for k in (-1,1):
        x=k*.567
        p.box(x,0,.446,.116,1.041,.874,0xa79985,56,bevel=.05)
        p.box(x,0,.082,.128,1.053,.163,0x34302f,PAINT,bevel=.039)
        p.box(x,0,.921,.14,1.061,.103,0x424444,56,bevel=.057)
        p.box(x,.376,.984,.11,.177,.03,0x161716,GLASS,.058,bevel=.02)
        p.box(x,.458,.996,.074,.015,.009,0x7eedbd,LIGHT,1.068)
        p.box(x,.532,.728,.066,.008,.059,0x5ae796,LIGHT,1.08)
        tube([(x-k*.062,.033,.232),(x-k*.481,.033,.232),(x-k*.506,.033,.257),(x-k*.506,.033,.69),
              (x-k*.476,.033,.725),(x-k*.062,.033,.725)],.019,0xb8b3ad,7,56)
        p.box(x-k*.291,-.03,.603,.421,.037,.136,0xb73024,METAL)
    p.finish('佳惠 · 出口闸和读卡台')

def basket(p,swatch):
    # Nested baskets. Each handle has its own pivot on the lip.
    _,tube=shapes(p,swatch)
    p.box(0,0,.112,.541,.427,.088,0x373939,METAL,bevel=.043)
    for k in (-1,1):
        for l in (-1,1):
            p.disc(.212*k,.177*l,.053,.052,.027,0x211e1d,PAINT,sides=7)
    for i in range(8):
        h=.153+i*.057
        p.box(0,0,h+.035,.471,.334,.073,0xbf3220 if i%2 else 0x9e2c17,PAINT,bevel=.027)
        p.box(0,0,h+.071,.511,.371,.027,0xd74729,PAINT,bevel=.034)
    p.box(0,0,.639,.508,.383,.137,0xcb3423,PAINT,bevel=.044)
    p.box(0,0,.71,.537,.391,.027,0xe35632,PAINT,bevel=.022)
    p.box(0,0,.727,.501,.341,.009,0x6a2116,PAINT,bevel=.036)
    for k in (-1,1):
        for i in range(-5,6):
            p.box(i*.037,k*.193,.654,.019,.003,.064,0x6a2719,PAINT)
        tube([(-.236,0,.727),(-.231,k*.159,.736),(-.2,k*.182,.738),
              (.195,k*.182,.738),(.231,k*.159,.738),(.236,0,.727)],.013,0x363431,6)
    p.finish('佳惠 · 红购物篮车')

def vase(p,swatch):
    loft,tube=shapes(p,swatch)
    trim=0xe5dfd4
    loft([(0,0,z,r,r) for z,r in [(0,.184),(.039,.219),(.073,.224),(.098,.154),
          (.216,.156),(.37,.195),(.56,.213),(.578,.247),(.606,.249),(.621,.223),(.603,.197)]],trim,18,n=16)
    loft([(0,0,.59,.208,.208),(0,0,.611,.203,.203)],0x493226,12,n=14)
    for j in range(14):
        t=tau*j/14
        tube([(.149*cos(t),.149*sin(t),.17),(.183*cos(t+.049),.183*sin(t+.049),.337),
              (.209*cos(t+.089),.209*sin(t+.089),.533)],.009,0xcac1b1,4,18)
    for i in range(4):
        t=tau*i/4
        tube([(0,0,.601),(.077*cos(t),.077*sin(t),.782),(.146*cos(t),.146*sin(t),1.061)],.021,0x74543d,5,10)
    p.finish('酒店门前 · 白瓷小花盆')

def build(Part,swatch):
    lettering(Part,swatch)
    gates(Part('storegate',(126,-39,0)),swatch)
    basket(Part('baskets',(127,-39,0)),swatch)
    vase(Part('whitepot',(128,-39,0)),swatch)

