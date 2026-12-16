"""Build or reopen the self-contained two-scene Blender 4 street assembly.

Run bijin-export.mjs with OUT, then use Blender in background with
--python-exit-code 1 -P tools/bijin_blend.py -- build
or open its result with this script and -- render 1600 48 1,2,3,H1.
"""
from pathlib import Path
import sys
import os
import json
import math
from math import sin, cos, tan, radians

import bpy
import numpy as np
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0,str(HERE))
from bijin_materials import Library, PROJECT
from bijin_sky import surroundings

ARGS = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else ['build']
ROOT = Path(os.environ.get('OUT','stills')).resolve()
SRC = ROOT / 'assembly'
DATA = json.loads((SRC/'scene.json').read_text('utf8'))
GATE = DATA.get('site')=='gate'
if GATE:
    import gate_blend as portal
FILENAME = '酉阳老城-古城南门-1215.blend' if GATE else '酉阳老城-碧津桥与河街-1215.blend'
DEST = Path(os.environ.get('BLEND_DEST', str(PROJECT.parent/FILENAME))).resolve()
MAIN = '01 古城南门' if GATE else '01 碧津桥与河街'
PAST = '02 碧津旧影 · 1983'
PLAZA = dict(drum='弧墙与南侧商铺', screen='黑屏与北侧商铺', passage='内街与连廊',
             towers='广场住宅', furniture='旗杆、路灯与隔离墩')
GALLERY = dict(eaves='檐口、雨槽与柱脚', bridgebase='廊柱与大梁', bridge0='下层回廊',
               bridge1='上层回廊', bridgecap='瓦顶与屋脊', lights='桥楼灯具', name='碧津桥题字')
FIXTURES = dict(tree='行道树',willow='垂柳',hedge='临河花池',stop='车站',signal='信号灯',light='路灯',
                bankLamp='沿河灯',bench='长凳',board='路牌',vendor='街边小摊')
LABELS = dict(ground=('05 道路与河道','铺地与岸线'),deck=('01 碧津桥','桥面与桥腹'),
              grate=('12 天桥与西岸','车位排水沟'),bankplants=('07 树木','两岸弧形花台与枝叶'),
              bank=('03 河街与小商品街','河岸院落与巷口'),historic=('03 河街与小商品街','白房与山墙'),
              extra=('05 道路与河道','横街与天桥'),horizon=('08 街区远景','远处楼群'),
              place=('04 临街建筑','街边旧屋'),landmark=('01 碧津桥','桥楼'))


def identity(meta,chunk):
    k,t = meta['kind'],meta['item']
    if GATE and k not in ('person','vehicle'):
        return portal.identity(k,t,chunk)
    if k=='distance':
        return '08 街区远景',f'远处街道 · {chunk*72+1690:+d}'
    if k=='overpass':
        return '12 天桥与西岸','碧津广场天桥 · '+t['id']
    if k in ('bay','treewell'):
        return '12 天桥与西岸',('车位线 ' if k=='bay' else '树池 ')+f"{t['id']:02d}"
    if k in ('person','vehicle'):
        return ('10 行人定格' if k=='person' else '11 车辆定格'),f"{t['id']+1:03} · {t['label']}"
    if k == 'gallery':
        return '01 碧津桥',GALLERY[t['id']]
    if k == 'plaza':
        return '02 碧津广场',PLAZA[t['id']]
    if k == 'row':
        return '03 河街与小商品街',f"H{t['i']+1:02} · 河街 {t['lo']:.2f} ~ {t['hi']:.2f}"
    if k == 'fixture':
        group = '07 树木' if t['kind'] in ('tree','willow','hedge') else '06 沿街设施'
        return group,f"{FIXTURES.get(t['kind'],t['kind'])} · {t['a']:.1f} / {t['s']+1690:+.1f}"
    if k == 'parcel':
        front = t.get('front',0)
        name = t.get('name') or ('东岸街屋' if front>42 else '西岸街屋')
        return '04 临街建筑',f"{name} · {front:.1f} / {t['s']+1690:+.1f}"
    group,name = LABELS[k]
    return group,name+f' · 街段 {chunk+26}'


def collection(scene,groups,name):
    if name not in groups:
        prefix = '旧 / ' if scene.name == PAST else ''
        groups[name] = bpy.data.collections.new(prefix+name)
        scene.collection.children.link(groups[name])
    return groups[name]


def geometry(label,co,indices,uv,tint,glow,types,lib):
    mesh = bpy.data.meshes.new(label)
    n,m = len(co),len(indices)
    mesh.vertices.add(n)
    mesh.vertices.foreach_set('co',np.ascontiguousarray(co,dtype=np.float32).ravel())
    mesh.loops.add(m*3)
    mesh.loops.foreach_set('vertex_index',np.ascontiguousarray(indices,dtype=np.int32).ravel())
    mesh.polygons.add(m)
    mesh.polygons.foreach_set('loop_start',np.arange(0,m*3,3,dtype=np.int32))
    mesh.polygons.foreach_set('use_smooth',np.ones(m,dtype=np.bool_))
    codes,ids = np.unique(types,return_inverse=True)
    for code in codes:
        mesh.materials.append(lib.get(int(code)//256,int(code)%256-1))
    mesh.polygons.foreach_set('material_index',ids.astype(np.int32).ravel())
    mesh.update(calc_edges=True)
    tex = mesh.uv_layers.new(name='StreetUV',do_init=False)
    tex.data.foreach_set('uv',np.ascontiguousarray(uv[indices.ravel()],np.float32).ravel())
    ink = mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
    ink.data.foreach_set('color',np.ascontiguousarray(tint,np.float32).ravel())
    if np.any(glow):
        gain = mesh.attributes.new(name='Glow',type='FLOAT',domain='POINT')
        gain.data.foreach_set('value',np.ascontiguousarray(glow,dtype=np.float32))
    if mesh.validate(verbose=False,clean_customdata=False):
        raise ValueError('Unexpected mesh repair '+label)
    mesh.update()
    return mesh


def usable_faces(points,indices):
    # Some bevel caps and pinched pole ends collapse to a single edge when
    # the kit is quantised to 2 mm. A repeated triangle (also in reverse
    # order) is a duplicate face in Blender's mesh data structure.
    p,q,r=points[indices[:,0]],points[indices[:,1]],points[indices[:,2]]
    cross=np.cross(q-p,r-p)
    area=np.einsum('ij,ij->i',cross,cross)>1.e-16
    key=np.sort(indices.astype(np.int64),axis=1)
    base=len(points)
    assert base<2**21
    _,first=np.unique((key[:,0]*base+key[:,1])*base+key[:,2],return_index=True)
    mask=np.zeros(len(indices),dtype=np.bool_)
    mask[first]=True
    return area&mask


def material_codes(kind,uv,colours,tag):
    k = np.round(tag[:,0]).astype(np.int32)
    extra = tag[:,1]
    glow = np.zeros(len(k),np.float32)
    layer = np.full(len(k),-1,dtype=np.int32)
    if kind == 1:
        k += 100
        if not GATE:
            layer[(k==103)|(k==107)]=1
        if k.max()>108:
            raise ValueError('Unknown pavement index')
    elif kind == 2:
        k[:] = 200
    else:
        # Match the coordinate remaps in town/light.js. Window parallax is
        # approximated by a straight-on view of the corresponding atlas cell.
        mask = k==66
        cell = np.floor(extra[mask]+.0001)
        uv[mask]=(np.clip(uv[mask],.019,.981)+np.column_stack((cell%3,3-cell//3)))/(3,4)
        mask = k==41
        cell = np.round(extra[mask])
        uv[mask]=(np.clip(uv[mask],.026,.974)+np.column_stack((cell%3,2-cell//3)))/3
        mask = k==6
        layer[mask]=np.select([extra[mask]>8.5,extra[mask]>.5],[2,1],default=0)
        if GATE:
            k[(k==35)&(extra>.5)]=83
        mask = (k==76)|(k==77)
        layer[mask]=np.floor(extra[mask])
        glow[mask]=(extra[mask]%1)*1.65
        for keys,strength in [([3,14,33,34,50,51,64,65,78,79],.88),([4,61,72,73,74],.73),
                              ([5],1.47),([13],.4),([81],.16)]:
            mask=np.isin(k,keys)
            glow[mask]=np.maximum(0,extra[mask])*strength
        colours[k==5]*=.83
        colours[k==77]*=.81
        colours[k==36]*=(1.28,1.116,1.047)
        colours[k==21]*=(.867,.938,.979)
    return k*256+layer+1,glow


def import_group(scene,lib,report,part,groups):
    path = SRC/part['file']
    n,m,kind = part['n'],part['m'],part['kind']
    with path.open('rb') as f:
        xyz=np.fromfile(f,'<f4',3*n).reshape((n,3))
        uv=np.fromfile(f,'<f4',2*n).reshape((n,2))
        rgb=np.fromfile(f,'<f4',3*n).reshape((n,3))
        tag=np.fromfile(f,'<f4',3*n).reshape((n,3))
        tri=np.fromfile(f,'<u4',3*m).reshape((m,3))
        assert not f.read(1)
    assert tri.max()<n and np.isfinite(xyz).all()
    co=np.column_stack((xyz[:,0]-report['centre'],-xyz[:,2]-report['station'],xyz[:,1]))
    if GATE and kind==1:
        # The live court shaders sample absolute ground coordinates. A
        # single UV square here would stretch over an entire 85 m strip.
        court=tag[:,0]==7
        uv[court]=co[court,:2]*.534
        if part['i']==1:
            rgb[court]*=.78
    elif kind==1:
        # Plan coordinates are continuous across district and object cuts.
        # Match the offset courses in the street shader, including the
        # change of direction between a sidewalk and a broad square.
        x,s=tag[:,2],-xyz[:,2]
        track,court=tag[:,0]==3,tag[:,0]==7
        axis=np.abs(x-np.where(x>42,84,0))
        uv[track,0]=s[track]
        uv[track,1]=axis[track]
        uv[court,0]=x[court]+8.5
        uv[court,1]=s[court]
    codes,glow=material_codes(kind,uv,rgb,tag)
    if kind==0:
        if GATE:
            portal.weathering(co,tag,rgb)
        # The waterline and the cut-stone revetment use vertical world
        # coordinates. Keep the lower band darker, with a green cast.
        stone=tag[:,0]==21
        high=np.clip((co[stone,2]+1.18)/-1.65,0,1)[:,None]
        rgb[stone]*=1-high*np.array([.516,.328,.384],np.float32)
    tint=np.ones((n,4),dtype=np.float32)
    tint[:,:3]=np.maximum(0,rgb)**2
    total=0
    for meta in part['ranges']:
        group,name=identity(meta,part['i'])
        label=('旧 / ' if part['old'] else '')+name+['',' · 铺地',' · 玻璃'][kind]
        indices=tri[meta['first']:meta['last']]
        total+=len(indices)
        keep=usable_faces(co,indices)
        scene['排除面数']+=len(indices)-int(keep.sum())
        indices=indices[keep]
        if not len(indices):
            continue
        # All source data is indexed. Retain shared vertices, double-sided
        # cards and UV seams. Only unreferenced vertices are discarded.
        ids,local=np.unique(indices.ravel(),return_inverse=True)
        local=local.reshape((-1,3)).astype(np.int32)
        pts=co[ids]
        origin=(pts.max(0)+pts.min(0))*.5
        origin[2]=pts[:,2].min()
        types=codes[indices[:,0]]
        mesh=geometry(label,pts-origin,local,uv[ids],tint[ids],glow[ids],types,lib)
        obj=bpy.data.objects.new(label,mesh)
        collection(scene,groups,group).objects.link(obj)
        obj.location=origin
        obj['source_id']=f"{part['i']}/{meta['object']}"
        obj['source_kind']=meta['kind']
        if meta['kind'] in ('person','vehicle'):
            obj['定格秒数']=2.76
        elif part['i']<0:
            obj['街段']=part['i']+(6 if GATE else 26)
        if meta['kind']=='row':
            obj['位置说明']='由桥往北排列，编号仅用于街景复核'
            obj['编号']=f"H{meta['item']['i']+1:02}"
            obj['场景层数']=int(meta['item']['stories'])
            obj['场景面宽']=round(meta['item']['hi']-meta['item']['lo']-.027,3)
            if not part['old']:
                obj['复核入口']='?house='+obj['编号']
        if meta['kind']=='parcel':
            obj['相对位置']=float(meta['item']['s']-report['station'])
        if kind==2:
            obj.visible_shadow=False
        if kind==0:
            groups[('root',part['i'],meta['object'])]=obj
        else:
            owner=groups.get(('root',part['i'],meta['object']))
            if owner:
                # Both meshes use axes parallel to the scene frame.
                obj.parent=owner
                obj.location=Vector(origin)-owner.location
    assert total==m
    print(part['file'],total,'triangles',len(part['ranges']),'objects',flush=True)


def add_cameras(scene,report,group,old):
    views=[p for p in report['shots'] if bool(p.get('past'))==old]
    for i,p in enumerate(views,1):
        name=('G' if GATE else 'H' if old else 'C')+f"{i:02} · {p['name']}"
        data=bpy.data.cameras.new(name)
        cam=bpy.data.objects.new(name,data)
        group.objects.link(cam)
        cam.location=(p['x']-report['centre'],p['s']-report['station'],p['y'])
        pitch,yaw=p['pitch'],p['yaw']
        direction=Vector((sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),sin(pitch)))
        cam.rotation_euler=direction.to_track_quat('-Z','Y').to_euler()
        data.sensor_fit='VERTICAL'
        data.sensor_height=24
        data.lens=12/tan(radians(p['fov'])*.5)
        data.clip_start=.19
        data.clip_end=5000
        data.display_size=.52
        data.passepartout_alpha=.94
        cam['WebGL']=p['key']
        cam['垂直视场角']=p['fov']
        scene.timeline_markers.new(name,frame=i).camera=cam
        if i==1:
            scene.camera=cam
    scene.frame_start=1
    scene.frame_end=len(views)
    scene.frame_set(1)


def setup_scene(scene,old):
    scene.render.engine='CYCLES'
    scene.cycles.samples=96
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=7
    scene.cycles.diffuse_bounces=4
    scene.cycles.glossy_bounces=3
    scene.cycles.transparent_max_bounces=16
    scene.cycles.sample_clamp_indirect=6
    scene.cycles.adaptive_threshold=.016
    scene.render.resolution_x=1920
    scene.render.resolution_y=1080
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=.36
    scene.render.filepath='//发布素材/碧津-'+('旧影' if old else '现景')+'-'
    scene.unit_settings.system='METRIC'
    scene['单位说明']='场景米，比例取自画面估计，未作实地测绘'
    scene['排除面数']=0
    scene['朝向']='Y 轴沿河向北，X 轴向东。桥中心在 (42, 0)'
    scene['说明']='画面校对用静态建筑。切换时间轴帧可换机位。'
    scene.use_nodes=True
    scene.view_layers[0].use_pass_mist=True
    tree=scene.node_tree
    tree.nodes.clear()
    src=tree.nodes.new('CompositorNodeRLayers')
    src.scene=scene
    src.location=(-896,0)
    mist=tree.nodes.new('CompositorNodeMath')
    mist.operation='MULTIPLY'
    mist.inputs[1].default_value=.57 if old else .58
    mist.location=(-671,-183)
    tree.links.new(src.outputs['Mist'],mist.inputs[0])
    air=tree.nodes.new('CompositorNodeMixRGB')
    air.location=(-412,0)
    air.label='河谷远雾'
    tree.links.new(mist.outputs[0],air.inputs[0])
    tree.links.new(src.outputs['Image'],air.inputs[1])
    air.inputs[2].default_value=(1.51,1.56,1.62,1) if old else (.69,.826,.915,1)
    output=air.outputs[0]
    if old:
        grey=tree.nodes.new('CompositorNodeRGBToBW')
        grey.location=(-120,0)
        tree.links.new(output,grey.inputs[0])
        output=grey.outputs[0]
    final=tree.nodes.new('CompositorNodeComposite')
    final.location=(120,0)
    tree.links.new(output,final.inputs[0])


def build():
    report=DATA
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    lib=Library(SRC)
    now=bpy.context.scene
    now.name=MAIN
    for old in ([False] if GATE else [False,True]):
        scene=bpy.data.scenes.new(PAST) if old else now
        bpy.context.window.scene=scene
        setup_scene(scene,old)
        groups={}
        for part in report['groups']:
            if part['old']==old:
                import_group(scene,lib,report,part,groups)
        add_cameras(scene,report,collection(scene,groups,'00 同机位相机'),old)
        surroundings(scene,lib,collection(scene,groups,'09 日光与山谷'),old,report['station'])
        if GATE:
            portal.illuminate(scene,lib,report,collection(scene,groups,'12 南门灯光'))
        count=sum(p['m'] for p in report['groups'] if p['old']==old)
        scene['源三角面数']=count
        print(scene.name,'excluded',scene['排除面数'],'of',count,'source faces',flush=True)
    bpy.context.window.scene=now
    now.frame_set(1)
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.shading.color_type='VERTEX'
            space.shading.light='STUDIO'
            space.shading.show_cavity=True
            space.shading.cavity_type='WORLD'
            space.region_3d.view_perspective='CAMERA'
            space.region_3d.view_camera_zoom=13
            space.overlay.show_overlays=False
            space.clip_start=.05
            space.clip_end=5000
    info=bpy.data.texts.new('00 · 使用说明')
    info.write(portal.HELP if GATE else '酉阳老城 · 碧津桥、碧津广场与河街     2026.12.15\n\n'
               '使用 Blender 4.0 打开。现景与 1983 旧影在窗口顶端的场景列表中切换。\n'
               '时间轴每一帧绑定一台相机。按小键盘 0 回到相机视角，F12 渲染当前帧。\n'
               '为便于编辑，默认显示顶点底色。看完整材质请使用渲染视图或 Cycles。\n'
               '沿河 H01 至 H13 由桥往北编号，供逐段校对。该编号不对应真实地址。\n'
               '现景 C13 至 C17 为天桥望河五站。集合 12 可分选天桥、梯段、车位线和树池。\n'
               '导入时按物体剔除重面和零面积三角形。场景自定义属性中记录了面数。\n'
               '街区按前端静态网格组装，贴图已打包，使用独立的日光和 Cycles 材质。\n'
               '人物与车辆为示意定格，可在集合 10 与 11 中隐藏。未导入动态雨水和网页后处理。\n'
               '旧影仅供局部建筑比较。远景采用简化街区，旗面和街景角色停留于 2.76 秒。\n'
               '参考照片未嵌入，地形和街屋有推演。详细来源见所在项目的 town/SOURCES.md。\n\n')
    for scene in bpy.data.scenes:
        info.write('\n'+scene.name+'\n')
        for marker in sorted(scene.timeline_markers,key=lambda m:m.frame):
            info.write(f"  {marker.frame:2d}   {marker.name}   {marker.camera['WebGL']}\n")
    assert all(im.packed_file for im in lib.images.values())
    print('PACKED',len(lib.images),'images',len(lib.materials),'surface materials',flush=True)
    DEST.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(DEST),compress=True)


def verify():
    assert bpy.data.filepath and len(bpy.data.scenes)==(1 if GATE else 2)
    source=DATA
    cameras={item['key']:item for item in source['shots']}
    for scene in bpy.data.scenes:
        bpy.context.window.scene=scene
        scene.frame_set(1)
        graph=bpy.context.evaluated_depsgraph_get()
        assert len(scene.timeline_markers)==(16 if GATE else 3 if scene.name==PAST else 17)
        for marker in scene.timeline_markers:
            camera=marker.camera.evaluated_get(graph)
            view=cameras[camera['WebGL']]
            yaw,pitch=view['yaw'],view['pitch']
            origin=Vector((view['x']-source['centre'],view['s']-source['station'],view['y']))
            forward=Vector((sin(yaw)*cos(pitch),cos(yaw)*cos(pitch),sin(pitch)))
            right=Vector((cos(yaw),-sin(yaw),0))
            up=right.cross(forward)
            reach=tan(radians(view['fov'])*.5)
            assert (camera.location-origin).length<1e-4
            for a,b in ((0,0),(.44,-.36),(-.5,.5)):
                target=origin+12*(forward+2*reach*(a*16/9*right+b*up))
                u,v,z=world_to_camera_view(scene,camera,target)
                assert z>0 and abs(u-.5-a)<.00005 and abs(v-.5-b)<.00005,(camera.name,u,v)
        lots=set()
        total=0
        for ob in scene.objects:
            if ob.get('编号'):
                lots.add(ob['编号'])
            if ob.type=='MESH' and 'source_id' in ob:
                mesh=ob.data
                assert mesh.uv_layers and mesh.color_attributes['Tint'] and mesh.materials
                assert len(mesh.polygons) and len(mesh.vertices)
                total+=len(mesh.polygons)
        if GATE:
            portal.verify(scene,source)
        else:
            assert len(lots)==13
            for kind,count in (('overpass',10),('bay',14),('treewell',7)):
                actual=sum(ob.get('source_kind')==kind for ob in scene.objects)
                assert actual==(0 if scene.name==PAST else count),(kind,actual)
        assert total+scene['排除面数']==scene['源三角面数']
        print('VERIFIED',scene.name,len(lots),'river lots',total,'triangles',len(scene.objects),'objects',flush=True)
    images=[im for im in bpy.data.images if im.source=='FILE']
    assert len(images)>20 and all(im.packed_file and im.size[0]>0 for im in images)
    print('VERIFIED',len(images),'packed images',flush=True)


def render():
    width,samples,keys=int(ARGS[1]),int(ARGS[2]),ARGS[3].split(',')
    prefs=bpy.context.preferences.addons['cycles'].preferences
    gpu=False
    for kind in ('OPTIX','CUDA'):
        try:
            prefs.compute_device_type=kind
            prefs.refresh_devices()
            if any(d.type==kind for d in prefs.devices):
                for dev in prefs.devices:
                    dev.use=dev.type==kind
                gpu=True
                print('Backend',kind,flush=True)
                break
        except (TypeError,RuntimeError):
            continue
    folder=Path(os.environ.get('CYCLES_DIR',str(ROOT/'cycles'))).resolve()
    folder.mkdir(parents=True,exist_ok=True)
    for key in keys:
        old=key.startswith('H')
        scene=bpy.data.scenes[PAST if old else MAIN]
        bpy.context.window.scene=scene
        frame=int(key.lstrip('CGH'))
        scene.frame_set(frame)
        scene.camera=next(m.camera for m in scene.timeline_markers if m.frame==frame)
        scene.cycles.device='GPU' if gpu else 'CPU'
        scene.render.resolution_x=width
        scene.render.resolution_y=round(width*9/16)
        scene.cycles.samples=samples
        prefix='酉阳老城-南门-' if GATE else '酉阳老城-碧津-'
        scene.render.filepath=str(folder/(prefix+'Cycles-'+scene.camera.name.split(' ')[0]+'-1215.png'))
        bpy.ops.render.render(scene=scene.name,write_still=True)
        assert Path(scene.render.filepath).is_file()
        print('RENDERED',scene.camera.name,flush=True)


if ARGS[0]=='build':
    build()
else:
    verify()
    if ARGS[0]=='render':
        render()
