"""Editable south gate, square and animated Cycles lights for bijin_blend.py."""
import bpy
import numpy as np
from math import radians
from mathutils import Vector
from bijin_materials import node

HELP = """酉阳老城 · 古城南门     2026.12.15

以 Blender 4.0 制作。以门洞中心为平面原点，Y 沿街向广场，X 指向东侧。
切换时间轴 1 至 16 帧依次换机位。1 至 12 帧为日景，13 至 16 帧为蓝调。
小键盘 0 回到机位，F12 渲染。默认显示顶点底色，渲染模式可查看贴图与光照。
前后两次仰望和两次从广场回看采用相同方向，入夜的广场视点稍靠前。
木楼分层编辑，门前及门后砌石、三座券洞、石栏、24 盏檐灯与两家摊铺分件。
集合 10 存放 2.76 秒的行人定格。集合 12 包含南门网页灯位与广场补光。
灯光功率与材质为 Cycles 调整。蓝调通过关键帧切换，无需附加脚本或驱动器。
广场使用桃花源入口模型，外围街区简化。未包含洞内、实时雨水、蒸气或声音。
工程已内嵌贴图，不含实拍照片。门内街景、摊位、门楼进深与夜灯属艺术推演。
微小退化三角形和重复面已剔除。具体数量记录于场景自定义属性。
参考图和素材来源见项目 town/SOURCES.md。

"""


def identity(kind,item,i):
    if kind=='gate':
        name=item['id']
        if name.startswith('广场'):
            return '04 门内小街',name
        if name.startswith('檐灯') or name=='夜景灯具':
            return '03 檐灯与灯具',name
        if name.startswith(('正楼','西楼','东楼')):
            return '02 三座门楼',name
        return '01 门洞与城墙',name
    if kind=='square':
        return '05 桃花源入口广场',item['id']
    if kind=='parcel':
        return '06 临街建筑',f"{item.get('name') or '街屋'} · {item['front']:.1f} / {item['s']+173:+.1f}"
    if kind=='fixture':
        return '07 树木与街具',f"{item['kind']} · {item['a']:.1f} / {item['s']+173:+.1f}"
    label={'distance':'远景街道','place':'街侧房屋','ground':'街面与河岸','bank':'河畔',
           'historic':'沿岸街屋','extra':'支路','deck':'邮政桥','horizon':'背景建筑'}[kind]
    return '08 街区与远景',f"{label} · {i*72+173:+d}"


def weathering(xyz,tag,rgb):
    mask=(tag[:,0]==35)&(tag[:,1]>.5)
    x,y,z=xyz[mask].T
    # Moss at the foot of the masonry, runoff under the coping and two
    # narrow iron stains from the sign mounting points, in gate coordinates.
    damp=np.clip((2.56-z)*.64,0,1)+np.clip((z-8.52)*.39,0,1)
    rgb[mask]*=1-damp[:,None]*np.array((.23,.196,.25))
    stain=np.exp(-((np.abs(x)-1.946)/.062)**2)*np.clip(1-np.abs(z-8.29)/.62,0,1)
    rgb[mask]*=1-stain[:,None]*np.array((.092,.356,.502))


def switch(obj,attr,day,night):
    for frame,value in ((1,day),(12,day),(13,night)):
        setattr(obj,attr,value)
        obj.keyframe_insert(data_path=attr,frame=frame)
    setattr(obj,attr,day)


def socket(value,day,night):
    switch(value,'default_value',day,night)


def twilight(scene,lib):
    bg=next(n for n in scene.world.node_tree.nodes if n.type=='BACKGROUND')
    socket(bg.inputs[0],(.745,.849,1,1),(.159,.271,.528,1))
    socket(bg.inputs[1],1.07,.346)
    sun=next(o for o in scene.objects if o.type=='LIGHT' and o.data.type=='SUN')
    switch(sun.data,'energy',3.24,.028)
    mist=next(n for n in scene.node_tree.nodes if n.label=='河谷远雾')
    socket(mist.inputs[2],(.56,.676,.725,1),(.011,.037,.103,1))
    scene.world.mist_settings.start=38
    scene.world.mist_settings.depth=265
    tree=scene.objects['天空'].data.materials[0].node_tree
    change=node(tree,'MixRGB',-792,-329,'入夜')
    sky=next(n for n in tree.nodes if n.label=='半球环境')
    split=next(n for n in tree.nodes if n.type=='SEPXYZ')
    blue=node(tree,'TexImage',-1235,-281,'夜空')
    blue.image=lib.load('sky-blue')
    offset=node(tree,'VectorMath',-1484,-281,'夜空方位')
    offset.operation='ADD'
    offset.inputs[1].default_value=(.8422-.54238,0,0)
    vector=node(tree,'TexCoord',-1720,-281)
    tree.links.new(vector.outputs['UV'],offset.inputs[0])
    tree.links.new(offset.outputs[0],blue.inputs['Vector'])
    tree.links.new(sky.outputs[0],change.inputs[1])
    tree.links.new(blue.outputs[0],change.inputs[2])
    tree.links.new(change.outputs[0],split.inputs[0])
    socket(change.inputs[0],0,1)
    for i,night in enumerate((.021,.055,.157)):
        decode=next(n for n in tree.nodes if n.type=='COMBXYZ').inputs[i].links[0].from_node
        socket(decode.inputs[1],decode.inputs[1].default_value,night/3)
        socket(decode.inputs[2],decode.inputs[2].default_value,-night/3)
    for i in range(1,4):
        ridge=scene.objects['山谷轮廓 '+str(i)].data.materials[0]
        emit=next(n for n in ridge.node_tree.nodes if n.type=='EMISSION')
        socket(emit.inputs['Strength'],1,.066)
    for (k,layer),mat in lib.materials.items():
        tree=mat.node_tree
        bs=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
        strength=bs.inputs['Emission Strength']
        if strength.is_linked:
            incoming=strength.links[0].from_socket
            gain=node(tree,'Math',133,-157,'日夜发光')
            gain.operation='MULTIPLY'
            tree.links.new(incoming,gain.inputs[0])
            tree.links.new(gain.outputs[0],strength)
            day,night={81:(.15,4.6),5:(.34,2.36),4:(.26,1.19)}.get(k,(.69,1.16))
            socket(gain.inputs[1],day,night)
        elif strength.default_value>0:
            base=strength.default_value
            socket(strength,base,base*.125)


def illuminate(scene,lib,report,group):
    scene.render.filepath='//发布素材/南门-'
    scene['朝向']='Y 轴穿过南门指向广场。X 轴向东。门洞在 (0, 0)'
    scene['说明']='1 至 12 帧为晴天，13 至 16 帧为蓝调。每帧切换一台相机。'
    twilight(scene,lib)
    for i,row in enumerate(report['lights']):
        x,y,z,r,g,b,reach,dx,dy,dz,cone,radius=row
        loc=(x-report['centre'],-z-report['station'],y)
        angled=cone>0
        region='檐下' if y>9.82 else '门内街' if loc[1]>7 else '券洞' if abs(loc[1])<4.32 else '墙面'
        name=f"灯 {i+1:03} · {region}"
        plaque=region=='墙面' and abs(loc[0])<.1
        wash=plaque or (region=='檐下' and angled and y<10.3)
        lamp=bpy.data.lights.new(name,'AREA' if wash else 'SPOT' if angled else 'POINT')
        ob=bpy.data.objects.new(name,lamp)
        group.objects.link(ob)
        ob.location=loc
        ob['网页灯位']=i
        if angled:
            if wash:
                lamp.shape='RECTANGLE'
                lamp.size=4.11 if plaque else 1.42
                lamp.size_y=.438 if plaque else .173
            else:
                lamp.spot_size=radians(min(158,max(74,153-cone*39)))
                lamp.spot_blend=.74
            ob.rotation_euler=Vector((dx,-dz,dy)).to_track_quat('-Z','Y').to_euler()
        lamp.use_custom_distance=True
        lamp.cutoff_distance=reach
        if not wash:
            lamp.shadow_soft_size=max(.038,min(radius*.47,.173))
        power=max(r,g,b)
        lamp.color=(r/power,g/power,b/power)
        factor=11 if plaque else 19 if wash else 32 if region=='券洞' else 25 if angled else 11
        switch(lamp,'energy',power*factor*(.138 if region=='券洞' else .038),power*factor)
    # Place pools of warm bounce beside the square's paired lanterns.
    # The plaque faces the street. Give it a wide soft wash from the south.
    for i,(x,s,y) in enumerate(report['courtLamps']):
        plaque=i==len(report['courtLamps'])-1
        lamp=bpy.data.lights.new(f'广场补光 {i+1:02}','AREA')
        ob=bpy.data.objects.new(lamp.name,lamp)
        group.objects.link(ob)
        ob.location=(x-report['centre'],s-report['station'],y)
        lamp.shape='RECTANGLE'
        lamp.size=5.34 if plaque else 2.72
        lamp.size_y=1.56
        lamp.color=(1,.421,.135)
        if plaque:
            ob.rotation_euler=Vector((0,1,.32)).to_track_quat('-Z','Y').to_euler()
        switch(lamp,'energy',0,540 if plaque else 224)
    scene.frame_set(1)


def verify(scene,source):
    assert scene.name=='01 古城南门'
    ids=[ob['source_id'] for ob in scene.objects if ob.get('source_kind')=='gate']
    assert len(set(ids))==60
    assert len([o for o in scene.objects if o.name.startswith('檐灯 · ')])==24
    assert len([o for o in scene.objects if o.get('source_kind')=='square'])==24
    assert len([o for o in scene.objects if o.get('source_kind')=='person'])>=25
    lamps=[o for o in scene.objects if '网页灯位' in o]
    assert len(lamps)==len(source['lights'])
    for ob in lamps:
        x,y,z=source['lights'][ob['网页灯位']][:3]
        p=Vector((x-source['centre'],-z-source['station'],y))
        assert (ob.location-p).length<.0001
    for i,shot in enumerate(source['shots'],1):
        scene.frame_set(i)
        assert scene.camera['WebGL']==shot['key']
        night=shot.get('weather')=='blue'
        assert night==(sum(l.data.energy for l in lamps)>2500)
        assert night==(next(o for o in scene.objects if o.type=='LIGHT' and o.data.type=='SUN').data.energy<.1)
    scene.frame_set(1)
    print('VERIFIED portal groups, 24 lanterns, 16 markers and',len(lamps),'lighting coordinates',flush=True)
