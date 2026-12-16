"""Sky dome and three valley ridges at the selected street section."""
import gzip
from math import sin,cos,pi,tan
from mathutils import Vector
import numpy as np
import bpy
from bijin_materials import TOWN,node


def envelope(lib,old):
    mat=bpy.data.materials.new('天穹 · '+('阴天' if old else '晴天'))
    mat.use_nodes=True
    t=mat.node_tree
    t.nodes.clear()
    link=t.links.new
    out=node(t,'OutputMaterial',815,100)
    emit=node(t,'Emission',567,100)
    link(emit.outputs[0],out.inputs[0])
    image=node(t,'TexImage',-942,30,'半球环境')
    image.image=lib.load('sky-rain' if old else 'sky-day')
    split=node(t,'SeparateXYZ',-603,35)
    join=node(t,'CombineXYZ',343,35)
    link(image.outputs['Color'],split.inputs[0])
    # The source stores log2(1 + 3 * radiance) / 5 in non-colour data.
    for i,weight in enumerate((.809,.858,.943) if not old else (.47,.526,.579)):
        level=289-218*i
        scale=node(t,'Math',-413,level)
        scale.operation='MULTIPLY'
        scale.inputs[1].default_value=5
        link(split.outputs[i],scale.inputs[0])
        power=node(t,'Math',-166,level)
        power.operation='POWER'
        power.inputs[0].default_value=2
        link(scale.outputs[0],power.inputs[1])
        gain=node(t,'Math',54,level)
        gain.operation='MULTIPLY_ADD'
        gain.inputs[1].default_value=weight/3
        gain.inputs[2].default_value=-weight/3
        link(power.outputs[0],gain.inputs[0])
        link(gain.outputs[0],join.inputs[i])
    link(join.outputs[0],emit.inputs['Color'])
    return mat


def band(group,name,n,rings,fn,mat,axis=42):
    pts,uv,faces,grove=[],[],[],[]
    for j in range(rings+1):
        for i in range(n+1):
            angle=2*pi*(i/n-.5)
            r,h,u,v,*extra=fn(i,angle,j/rings)
            if extra:
                grove.append(extra)
            pts.append((axis+r*sin(angle),r*cos(angle),2.48+h))
            uv.append((u,v))
            if i<n and j<rings:
                a=len(pts)-1
                faces.append((a,a+1,a+n+2,a+n+1))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pts,[],faces)
    mesh.update()
    coords=mesh.uv_layers.new(name='Panorama')
    coords.data.foreach_set('uv',np.asarray(uv,dtype=np.float32)[np.asarray(faces).ravel()].ravel())
    if grove:
        secondary=mesh.uv_layers.new(name='Woodland')
        secondary.data.foreach_set('uv',np.asarray(grove,dtype=np.float32)[np.asarray(faces).ravel()].ravel())
        mesh.uv_layers['Panorama'].active_render=True
    mesh.materials.append(mat)
    ob=bpy.data.objects.new(name,mesh)
    group.objects.link(ob)
    ob.visible_shadow=False
    ob.visible_diffuse=False
    ob.visible_volume_scatter=False
    ob.display_type='WIRE'
    ob.hide_select=True


def crest(lib,curve,old,n):
    # Sample the same angular grid and two forest atlases as dayou/air.js.
    # Add just the crown-scale height variation at the mesh edge. The three
    # ridges are fixed at the bridge, unlike the eye-dependent web shader.
    def density(name):
        im=lib.load(name)
        w,h=im.size
        rgba=np.empty(w*h*4,dtype=np.float32)
        im.pixels.foreach_get(rgba)
        rgba=rgba.reshape((h,w,4))
        def sample(u,v,weight):
            x=np.clip((u*w).astype(int),0,w-1)
            y=np.clip((v*h).astype(int),0,h-1)
            return np.power(np.maximum(0,rgba[y,x,:3]),1/2.2)@weight
        return sample
    woods=density('upland')
    ridge=density('ridge')
    a=np.arange(n)*2*pi/n-pi
    q=np.arange(n)*768/n-.5
    i=np.floor(q).astype(int)
    t=(q-i)[:,None]
    theta=curve[i%768,:3]*(1-t)+curve[(i+1)%768,:3]*t
    fold=lambda x:1-np.abs(np.mod(x,2)-1)
    along=6*a/pi
    alt=theta[:,0]
    slope=woods(fold(along),fold(1.964*alt+.727),[.25,.66,.09])-.349
    leaves=woods(fold(along*4+.246),fold(.611+8.2*alt),[.25,.66,.09])-.349
    cliff=ridge(.5+.483*np.sin(a+.41),np.full(n,.331),[.21,.71,.08])-.291
    canopy=ridge(.5+.494*np.sin(a+.213),np.clip(.135+alt*.61,.012,.304),[.17,.65,.18])-.246
    theta[:,0]+=.024*cliff+.058*slope+.022*leaves
    theta[:,1]+=.031*canopy+.024*slope
    theta[:,2]+=.012*canopy+.008*leaves
    if old:
        shoulder=.296*np.exp(-(a+.538)**2*10.96)+.009*leaves+.014*slope
        theta[:,0]=np.maximum(theta[:,0],shoulder)
    return theta


def surroundings(scene,lib,group,old,station=-1690):
    axis=42 if station==-1690 else 0
    suffix=' · 旧影' if old else ''
    world=scene.world=bpy.data.worlds.new('天光'+suffix)
    world.mist_settings.start=54 if old else 39
    world.mist_settings.depth=220 if old else 292
    world.mist_settings.falloff='LINEAR'
    world.use_nodes=True
    bg=world.node_tree.nodes.get('Background') or next(n for n in world.node_tree.nodes if n.type=='BACKGROUND')
    bg.inputs[0].default_value=(.745,.849,1,1) if not old else (.88,.902,1,1)
    bg.inputs[1].default_value=1.07 if not old else 1.29
    data=bpy.data.lights.new('山城日光'+suffix,'SUN')
    data.energy=3.24 if not old else .66
    data.color=(1,.927,.798)
    data.angle=.084 if not old else .22
    sun=bpy.data.objects.new(data.name,data)
    sun.location=(81,-41,96)
    sun.rotation_euler=Vector((-.478,.300,-.823)).to_track_quat('-Z','Y').to_euler()
    group.objects.link(sun)

    def panel(name,xyz,toward,w,h,energy,colour):
        bulb=bpy.data.lights.new(name,'AREA')
        bulb.energy=energy
        bulb.color=colour
        bulb.shape='RECTANGLE'
        bulb.size=w
        bulb.size_y=h
        light=bpy.data.objects.new(name,bulb)
        light.location=xyz
        light.rotation_euler=Vector(toward).to_track_quat('-Z','Y').to_euler()
        group.objects.link(light)

    if not old and station==-1690:
        # The two rows of ceiling lights use the same mounting points as
        # bridgeLights(). Separate soft bounce sources stand in for light
        # from the pavement and shop windows below the deep overhangs.
        for sign in [-1,1]:
            for i in range(-2,3):
                z=sign*2.759
                panel('桥下顶灯',(42+i*4.437+.169*z,z,5.85),(0,0,-1),1.42,.51,73,(1,.882,.739))
            panel('河面补光',(42+sign*4,sign*18.5,6.21),(0,-sign,.359),18,10,1340,(.824,.901,1))
            panel('廊下反光',(42,sign*3.5,1.32),(0,-sign*.72,1),19,4,438,(1,.852,.757))
        panel('内街反光',(-39,0,1.11),(0,0,1),22,9,846,(1,.916,.849))
        panel('门厅补光',(-39,-4.6,4.47),(0,-.76,-1),18,3,595,(1,.907,.762))

    def dome(i,angle,t):
        alt=(t*1.095-.095)*pi/2
        return 3020*cos(alt),3020*sin(alt),(.1281 if old else .54238)+angle/(2*pi),max(.014,min(.999,alt*2/pi))
    band(group,'天空'+suffix,144,42,dome,envelope(lib,old),axis)

    raw=np.frombuffer(gzip.decompress((TOWN.parent/'valley.bin.gz').read_bytes()),np.uint8).reshape(5,64,768,4)
    fraction=max(0,min(63,63*(station+3410)/3265))
    i=min(62,int(fraction))
    curve=(raw[2,i]*(1-fraction+i)+raw[2,i+1]*(fraction-i))*.8/255
    detail=station==-1690
    n=6144 if detail else 768
    if detail:
        curve=crest(lib,curve,old,n)
    for layer,r in enumerate([692,1280,2130]):
        mat=bpy.data.materials.new('山脊 '+str(layer+1)+suffix)
        mat.use_nodes=True
        tree=mat.node_tree
        tree.nodes.clear()
        out=node(tree,'OutputMaterial',533,0)
        emit=node(tree,'Emission',260,0)
        tex=node(tree,'TexImage',-453,-44,'山林')
        tex.image=lib.load('ridge')
        tint=node(tree,'MixRGB',-66,0,'山间薄雾')
        tint.inputs[0].default_value=[.34,.21,.11][layer]
        tint.inputs[1].default_value=[(.24,.376,.423,1),(.464,.629,.713,1),(.657,.785,.965,1)][layer]
        tree.links.new(tex.outputs[0],tint.inputs[2])
        if detail:
            uv=node(tree,'UVMap',-988,-306,'林冠坐标')
            uv.uv_map='Woodland'
            trees=node(tree,'TexImage',-784,-306,'山林近层')
            trees.image=lib.load('upland')
            trees.extension='MIRROR'
            tree.links.new(uv.outputs[0],trees.inputs[0])
            shade=node(tree,'MixRGB',-397,-312,'林地层次')
            shade.inputs[0].default_value=.68
            tree.links.new(tex.outputs[0],shade.inputs[1])
            tree.links.new(trees.outputs[0],shade.inputs[2])
            tree.links.new(shade.outputs[0],tint.inputs[2])
            tint.inputs[0].default_value=[.66,.36,.16][layer]
            tint.inputs[1].default_value=[(.047,.186,.14,1),(.21,.398,.427,1),(.502,.664,.784,1)][layer]
        tree.links.new(tint.outputs[0],emit.inputs[0])
        tree.links.new(emit.outputs[0],out.inputs[0])
        def view(index,angle,t):
            height=tan(float(curve[index%n,layer]))*r
            y=(height+167)*t-167
            extra=(angle*6/pi,1.964*y/r+.727) if detail else ()
            return r,y,.5+.494*sin(angle+.213),max(.012,min(.304,.135+y*.61/r)),*extra
        band(group,'山谷轮廓 '+str(layer+1)+suffix,n,3,view,mat,axis)
