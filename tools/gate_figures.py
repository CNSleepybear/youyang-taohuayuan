"""Unarmed bronze attendants for the south entrance. Blender local metres."""
from math import pi, cos, sin, tau
from bijin_details import shapes

BRONZE, STONE = 45, 12
body, dark, ridge, worn, green = 0x574e41, 0x342e28, 0x79694e, 0x94815e, 0x42554b


def sculpt(p, swatch, variant):
    loft, tube = shapes(p, swatch)
    # Cross sections are height, width radius, depth radius and forward offset.
    def form(profile, shade=body, x=0, d=0, n=16, closed=True):
        loft([(x,-d-(r[3] if len(r)>3 else 0),r[0],r[1],r[2]) for r in profile],
             shade,BRONZE,n=n,close=closed)

    def oval(x, d, z, w, front, h, shade=body, n=10):
        form([(z+sin(i*pi/8)*h,w*cos(i*pi/8),front*cos(i*pi/8))
              for i in [-3.95,-2,0,2,3.95]],shade,x,d,n)

    def emboss(points, radius, shade=ridge, n=6):
        tube([(x,-d,z) for x,d,z in points],radius,shade,n,BRONZE)

    # Pedestal and a pair of turned-up shoes. Feet are slightly staggered.
    p.box(0,0,.044,.753,.586,.088,0x514e46,STONE,bevel=.04)
    p.box(0,0,.091,.689,.546,.031,0x807665,BRONZE,bevel=.046)
    for side in [-1,1]:
        x,d=.127*side,.017*side+(.036 if variant and side==1 else 0)
        form([(.102,.084,.153,.061),(.135,.088,.158,.061),(.167,.085,.155,.065),
              (.193,.079,.137,.046),(.239,.065,.085)],dark,x,d,12)
        form([(.119,.087,.157,.061),(.134,.089,.158,.061)],ridge,x,d,12,False)
        form([(.172,.069,.09),(.257,.063,.07),(.384,.083,.078,-.013),
              (.546,.079,.082,.002),(.731,.092,.113,.014),(.917,.1,.116)],body,x,d,12)
        for z in [.226,.263,.402,.492]:
            form([(z,.083,.092),(z+.013,.082,.09)],ridge,x,d,10,False)
    # Wraparound coat with separated overlapping folds on the skirt.
    form([(.521,.279,.174),(.558,.282,.179),(.884,.239,.16),
          (1.128,.195,.149),(1.181,.196,.157),(1.281,.208,.142),
          (1.451,.253,.161),(1.523,.249,.152),(1.571,.193,.116),(1.603,.104,.096)],body,n=24)
    for i in range(23):
        angle=tau*i/23
        a=cos(angle)
        if abs(a)<.137 and sin(angle)>0: continue
        hem=.522+.033*cos(angle*3)+.011*sin(i*17)
        points=[(.286*a,.184*sin(angle),hem),(.267*a,.175*sin(angle),.737),
                (.244*a,.163*sin(angle),.915),(.203*a,.15*sin(angle),1.096)]
        emboss(points,.0124,green if i%3 else ridge,5)
    # The border is cast in relief around a folded front panel.
    for k in [-1,1]:
        pts=[(k*.157,.164,.591),(k*.147,.159,.796),(k*.115,.157,1.127)]
        emboss(pts,.0141)
        form([(1.432,.113,.108),(1.503,.133,.117),(1.565,.097,.09),
              (1.606,.024,.021)],body,k*.239,-.003,12)
    for j in range(7):
        z=.621+j*.066
        for i in range(-2,3):
            x=.05*i
            oval(x,.171-.033*abs(i)/2,z,.009,.009,.009,ridge,6)
    for z in [1.081,1.185]:
        form([(z,.221,.166),(z+.019,.22,.168)],ridge,n=20,closed=False)
    form([(1.084,.215,.164),(1.193,.218,.164)],dark,n=22,closed=False)
    for j in range(14):
        a=j*tau/14
        oval(.217*sin(a),.167*cos(a),1.14,.031,.019,.031,ridge,8)
    p.box(.001,.179,1.136,.161,.028,.102,worn,BRONZE,bevel=.011)
    p.box(.001,.201,1.136,.119,.019,.079,green,BRONZE,bevel=.009)
    p.disc(0,.212,1.137,.031,.009,ridge,BRONZE,sides=10)
    # Collar, staggered sleeve lengths, cuffs and knuckles.
    form([(1.529,.11,.103),(1.551,.129,.108),(1.593,.121,.106),
          (1.657,.085,.081),(1.715,.086,.072)],dark,n=16)
    for k in [-1,1]:
        emboss([(k*.088,.075,1.589),(k*.069,.137,1.52),(k*.023,.164,1.434),
                (-k*.087,.151,1.338)],.014)
        form([(1.451,.129,.122),(1.49,.137,.128),(1.524,.122,.112)],
             ridge,x=k*.249,n=12,closed=False)
        if k==(-1 if not variant else 1):
            elbow=(k*.328,.087,1.221)
            palm=(k*.158,.219,1.123 if not variant else 1.361)
        else:
            elbow=(k*.31,.025,1.258)
            palm=(k*.323,.099,.923)
        emboss([(k*.24,0,1.48),(k*.293,.025,1.361),elbow],.086,body,10)
        oval(*elbow,.093,.092,.089,body)
        lerp=lambda t:tuple(a+(b-a)*t for a,b in zip(elbow,palm))
        emboss([elbow,lerp(.79),lerp(.88)],.077,body,10)
        for t in [.14,.24,.711,.793]:
            emboss([lerp(t),lerp(t+.044)],.085,ridge,10)
        px,pd,pz=palm
        oval(px,pd,pz,.054,.054,.079,ridge,10)
        for j in range(4):
            oval(px+(j-1.5)*.022,pd+.029,pz-.036-.012*cos(j),.014,.021,.048,worn,7)
        oval(px-.043*k,pd+.042,pz+.012,.022,.024,.041,worn,7)
    p.finish('南门铜像 · 衣褶、双手与腰带')
    # Cast facial planes: jaw, zygoma, brow, ear helix, eyelids, philtrum.
    form([(1.613,.051,.071,.023),(1.642,.082,.103,.014),(1.694,.103,.113,.009),
          (1.748,.114,.119,.004),(1.789,.113,.114),(1.829,.116,.124),
          (1.879,.112,.115),(1.921,.084,.09),(1.962,.013,.021)],ridge,n=24)
    for k in [-1,1]:
        oval(k*.111,0,1.747,.027,.033,.047,ridge)
        oval(k*.118,.027,1.749,.012,.008,.027,dark)
        oval(k*.044,.091,1.735,.05,.019,.038,ridge,24)
        oval(k*.05,.105,1.769,.029,.006,.008,body)
        oval(k*.044,.106,1.767,.0084,.005,.007,dark)
        emboss([(k*.018,.118,1.771),(k*.041,.116,1.779),(k*.068,.102,1.775),
                (k*.083,.088,1.769)],.005,worn,6)
        emboss([(k*.016,.118,1.797),(k*.046,.113,1.805),(k*.073,.094,1.806),
                (k*.096,.073,1.798)],.011,dark,7)
        oval(k*.018,.128,1.721,.014,.017,.01,ridge)
    form([(1.711,.022,.017,.124),(1.729,.017,.025,.123),
          (1.766,.014,.016,.113),(1.799,.012,.012,.115)],worn,n=10)
    oval(0,.123,1.682,.039,.013,.009,body)
    oval(0,.12,1.674,.033,.014,.008,worn)
    if variant:
        for k in [-1,1]:
            emboss([(0,.121,1.703),(.028*k,.124,1.697),(.056*k,.115,1.683),
                    (.081*k,.087,1.676)],.009,body)
        form([(1.53,.018,.014,.112),(1.582,.051,.028,.104),(1.647,.057,.022,.109)],
             body,n=14)
    # Bound hair and a folded headcloth, in two different silhouettes.
    form([(1.819,.119,.125),(1.841,.141,.144),(1.912,.14,.144),(1.937,.124,.129),
          (1.971,.091,.094),(1.99,.012,.017)],dark,n=20)
    if variant:
        oval(0,-.016,2.006,.066,.071,.062,body)
        form([(1.961,.059,.067),(1.985,.052,.064)],worn,n=16,closed=False)
    else:
        form([(1.823,.134,.144),(1.847,.151,.151),
              (1.941,.125,.14),(1.967,.052,.065)],body,n=18)
        for k in [-1,1]:
            oval(k*.119,-.089,1.774,.023,.091,.123,body)
        form([(1.838,.156,.153),(1.856,.151,.149)],ridge,n=20,closed=False)
    for i in range(3):
        z=1.858+i*.023
        emboss([(.141*cos(t),.145*sin(t),z+.016*cos(t))
                for t in [pi*j/16 for j in range(17)]],.007,body if variant else ridge)
    p.finish('南门铜像 · 头面与包头')



def cast(part,swatch):
    # Melt the assembled forms together as one bronze positive per section.
    # Fuse coincident vertices and close the tubes before computing the SDF.
    import bpy
    import bmesh
    for section,obj in enumerate(list(part.collection.objects)):
        bpy.ops.object.select_all(action='DESELECT')
        bpy.context.view_layer.objects.active=obj
        obj.select_set(True)
        mesh=obj.data
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=0.00001)
        outer=[e for e in bm.edges if e.is_boundary]
        if outer:
            bmesh.ops.holes_fill(bm,edges=outer,sides=0)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        mesh.remesh_voxel_size=.0034 if section else .0066
        mesh.use_remesh_preserve_volume=True
        bpy.ops.object.voxel_remesh()
        soft=obj.modifiers.new('翻模 · 过渡','SMOOTH')
        soft.iterations=6 if section else 3
        soft.factor=.72
        bpy.ops.object.modifier_apply(modifier=soft.name)
        simplify=obj.modifiers.new('网页精简','DECIMATE')
        simplify.ratio=min(1,(8050 if section else 12700)/max(1,len(obj.data.polygons)*2))
        simplify.use_collapse_triangulate=True
        bpy.ops.object.modifier_apply(modifier=simplify.name)
        obj.data.materials.clear()
        obj.data.materials.append(swatch(0x71614c,BRONZE))
        for face in obj.data.polygons:
            face.material_index=0
            face.use_smooth=True
        obj.select_set(False)

def build(Part, swatch):
    for i in range(2):
        part=Part('bronze'+str(i),(-12.063-i*.941,-53.193,.928))
        sculpt(part,swatch,i)
        cast(part,swatch)


