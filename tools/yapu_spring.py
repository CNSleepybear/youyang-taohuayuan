"""Limestone panels and lettering of the Yapu spring.
Reference + limits in town/SOURCES.md. Front is negative Y in Blender.
"""
from math import tau, cos, sin, atan2, hypot
import bpy
import bmesh
from bijin_details import shapes

STONE, ROCK = 58, 54
marble, cut, trough = 0xe3dfd9, 0xbfb9b1, 0x686258
dark, wet = 0x575248,0x464238

def joined(obj):
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00005)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(obj.data)
    bm.free()
    obj.data.update()

def etch(p,mat,label,style,x,front,z,w,h,depth):
    # Use Blender's solid letters as a tool. Preserve the stone skin on the
    # edges of each recess and paint only the recessed floor dark red.
    obj=p.collection.objects[-1]
    joined(obj)
    p.letters(label,style,x,front-depth,z,w,h,0x833226,0,depth+.026,offset=.0118 if len(label)==3 else .009)
    tool=p.collection.objects[-1]
    joined(tool)
    mod=obj.modifiers.new('凹刻 · '+label,'BOOLEAN')
    mod.operation,mod.solver,mod.object='DIFFERENCE','EXACT',tool
    mod.use_self=True
    mod.use_hole_tolerant=True
    bpy.context.view_layer.update()
    new=bpy.data.meshes.new_from_object(obj.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    new.materials.clear()
    new.materials.append(obj.data.materials[0])
    new.materials.append(mat(0x8e3023,13,.237))
    new.materials.append(mat(0x59301d,STONE))
    for f in new.polygons:
        f.material_index=0
        if abs(f.center.y+front-depth)<.0008 and f.normal.y<-.75:
            f.material_index=1
        elif -front+.0001<f.center.y<-front+depth-.0001:
            f.material_index=2
    n=sum(1 for f in new.polygons if f.material_index==1)
    print('Inscription',label,len(new.polygons),'faces',n,'in recess',flush=True)
    if n<5:
        raise RuntimeError('Failed stone inscription '+label)
    obj.modifiers.clear()
    obj.data=new
    bpy.data.objects.remove(tool,do_unlink=True)
    obj.name=label+' · 阴刻'

def stele(p,mat):
    p.box(0,0,.276,2.303,.666,.489,0x7d7968,STONE,bevel=.043)
    p.finish('泉碑 · 勒脚')
    p.box(0,0,1.0525,2.211,.493,1.382,0xc9ae91,STONE,bevel=.018)
    p.finish('泉名')
    etch(p,mat,'雅浦泉','simkai.ttf',0,.2465,1.123,1.944,.591,.039)
    # The small lower inscription on the large slab is partly obscured in
    # the photograph. Do not guess at a date.
    p.box(.021,.033,2.044,1.238,.348,.604,0xb4b1ae,STONE,bevel=.013)
    p.finish('保护点')
    etch(p,mat,'雅浦泉水源保护点','simkai.ttf',.021,.207,2.104,.985,.164,.016)
    # Upper block shows a small water-authority signature on the right.
    p.letters('水务局','simkai.ttf',.363,.208,1.864,.163,.066,0x774e3c,0,.008)

def relief(p,mat,front):
    # Draw the ridges of the carved stone as low, tapered convex sweeps
    # across the dark stippled recess. Heights are in real metres.
    lift=.056
    def ribbon(pts,width=.019,col=marble,depth=.034,grain=.0):
        last=None
        for i,(x,z) in enumerate(pts):
            t=i/(len(pts)-1)
            a,b=pts[max(0,i-1)],pts[min(len(pts)-1,i+1)]
            dx,dz=b[0]-a[0],b[1]-a[1]
            k=max(.000001,hypot(dx,dz))
            r=width*(.07+.93*sin(t*tau*.5)**.61)
            row=[]
            for f in range(5):
                angle=tau*f/8
                row.append((x+dz/k*r*cos(angle),-front-grain-depth*sin(angle)*(.31+.69*sin(t*tau*.5)),
                            z+lift-dx/k*r*cos(angle)))
            if last:
                for j in range(4):
                    p.face([last[j],row[j],row[j+1],last[j+1]],mat(col if j in (1,2) else cut,STONE))
            last=row
    def leaf(center,angle,dist,w,curl=0,col=marble,depth=.037):
        x,z=center
        pts=[]
        for j in range(9):
            t=j/8
            q=curl*t*(1-t)*4
            pts.append((x+dist*t*cos(angle)-q*sin(angle),z+dist*t*sin(angle)+q*cos(angle)))
        ribbon(pts,w,col,depth)
    def curl(x,z,sign=1,reach=.087):
        pts=[]
        for j in range(32):
            t=j/31
            a=t*tau*1.36
            r=reach*(1.-t*.883)
            pts.append((x+sin(a)*r,z+sign*cos(a)*r))
        ribbon(pts,.011,marble,.039)
    # Left: a round cross-hatched seed head, petals and two mirrored scrolls.
    x,z=-.723,.492
    for i in range(14):
        a=tau*i/14
        leaf((x+.069*cos(a),z+.067*sin(a)),a,.133,.044,.014,0xc3b6a3,.048)
    p.disc(x,front,z+lift,.101,.052,cut,STONE,sides=28)
    p.disc(x,front+.052,z+lift,.085,.008,0xb5a693,STONE,sides=28)
    for i in range(-4,5):
        for k in (-1,1):
            h=.015*i
            d=(.00472-h*h)**.5
            ribbon([(x+h+d*j/3,z+k*(h-d*j/3)) for j in range(-3,4)],.005,marble,.007,.058)
    for k in (-1,1):
        for h in (-1,1):
            for j in range(3):
                pts=[]
                for n in range(15):
                    t=n/14
                    pts.append((x+k*(.1+.463*t),z+h*(.019+j*.032+.082*t+
                                .046*sin(t*4.94+.38+j*.188)*sin(t*tau/2))))
                ribbon(pts,.029-j*.004,marble,.043)
            curl(x+.444*k,z+.134*h,-h,.068)
            # The broad leaves fold back below the double scroll. The
            # paired grooves meet at the outer ends of the stone panel.
            for j in range(2):
                ribbon([(x+k*(.151+.298*t/12),z+h*(.022+.032*j+.097*sin(t/12*tau/2)))
                        for t in range(13)],.031,0xc6bcac,.046)
            leaf((x+k*.134,z+h*.111),atan2(.061*h,.247*k),.251,.031,-.021*k,cut,.051)
        leaf((x+k*.158,z),atan2(-.013,.392*k),.4,.025,.023*k,cut,.039)
    p.finish('井栏西板 · 缠枝花与卷云')
    # Right: pheasant motif. Swept outer feathers and the scrolling tail
    # have separate ridges. No bitmap is pasted on the stone.
    for j in range(7):
        leaf((.653,.438+.004*j),.074+.042*j,.61-.021*j,.034,.038+.013*j,0xb0a491,.049)
    for i in range(6):
        leaf((.478+.034*i,.414),2.016-.211*i,.29-.013*i,.043,.034,marble,.057)
    for j in range(3):
        leaf((.554,.427+j*.016),2.661+j*.112,.219,.036,.047,0xb3a694,.049)
    for j in range(4):
        for k in range(4):
            x=.56+.034*j+.039*k
            z=.432+.035*k-.011*j
            leaf((x,z),.6,.071,.022,-.008,0xb6a98f,.062)
    for k in range(4):
        leaf((.626,.419+k*.017),3.309+k*.033,.449,.026,-.036,marble,.046)
    for j in range(3):
        leaf((.68,.442-.019*j),-.256-.033*j,.461,.038,.058+.007*j,cut,.051)
    curl(1.204,.381,1,.097)
    curl(1.04,.394,-1,.088)
    p.finish('井栏东板 · 叠羽与草叶')
    # Uprights have their own carved panels, including the return edges.
    front+=.031
    lift=.039
    for x in (-1.448,0,1.448):
        for j in range(5):
            h=.342+j*.109
            k=1 if j%2==0 else -1
            leaf((x-.042*k,h),atan2(.163,.086*k),.186,.021,.019*k,marble,.023)
            curl(x+.021*k,h+.159,1,.041)
        ribbon([(x-.057,.319),(x-.066,.38),(x-.066,.912),(x-.048,.95),
                (x,.986),(x+.048,.95),(x+.066,.912),(x+.066,.38),(x+.057,.319)],.008,cut,.013)
        leaf((x-.018,.372),1.474,.308,.011,-.054,0xc6bba6,.026)
    p.finish('井栏望柱 · 兰草浅浮雕')

def enclosure(p,mat):
    loft,_=shapes(p,mat)
    for k in (-1,1):
        # The centre is hollow. The water plane and ripple rings are drawn
        # separately by the viewer, below the lip of the curb.
        p.box(0,k*1.494,.078,3.35,.328,.161,wet,STONE,bevel=.017)
        p.box(k*1.494,0,.078,.328,2.67,.161,wet,STONE,bevel=.009)
        p.box(0,k*1.494,.186,3.391,.396,.059,trough,STONE,bevel=.013)
        p.box(k*1.494,0,.186,.396,2.593,.059,trough,STONE,bevel=.013)
        p.box(k*1.448,0,.303,.149,2.845,.18,cut,STONE)
        p.box(k*1.448,0,1.010,.151,2.86,.139,marble,STONE,bevel=.005)
        p.box(0,k*1.448,1.010,2.881,.151,.139,marble,STONE,bevel=.005)
        p.box(0,-1.448,.513,2.82,.156,.596,cut,STONE)
        for j in range(2):
            p.box(k*1.445,(j-.5)*1.448,.517,.096,1.377,.608,0xbdb8a8,STONE)
        x=k*.724
        p.box(x,1.447,.519,1.337,.121,.609,0xb2a795,STONE)
        p.box(x,1.506,.52,1.22,.026,.497,0x8a8071,STONE,bevel=.006)
        for u in (-1,1):
            p.box(x,1.486,.523+u*.273,1.35,.153,.066,marble,STONE,bevel=.009)
            p.box(x,1.512,.523+u*.243,1.226,.096,.019,cut,STONE,bevel=.006)
            p.box(x+u*.629,1.469,.524,.066,.175,.553,marble,STONE,bevel=.006)
            for j in (-1,1):
                p.disc(x+u*.579,1.516,.523+j*.214,.059,.027,marble,STONE,sides=14)
    for x in (-1.448,0,1.448):
        for y in (-1.448,0,1.448):
            if x==0 and y==0: continue
            p.box(x,y,.656,.2,.202,.873,0xeceae8,STONE,bevel=.012)
            p.box(x,y,.255,.211,.212,.087,marble,STONE,bevel=.012)
            p.box(x,y,1.085,.208,.21,.037,marble,STONE,bevel=.011)
            loft([(x,-y,h+.051,r,r) for h,r in [(1.047,.072),(1.073,.107),(1.128,.118),(1.152,.12),
                  (1.195,.114),(1.22,.106),(1.244,.09),(1.267,.043),(1.27,.02)]],0xe6e1da,STONE,n=19)
    p.finish('石砌井台 · 栏板 / 望柱 / 莲苞柱头')

def build(Part,mat):
    p=Part('spring',(-19,-43,0))
    enclosure(p,mat)
    stele(p,mat)
    relief(Part('springart',p.origin),mat,1.518)

