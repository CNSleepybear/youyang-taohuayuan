"""Blender 4.0 .blend and Cycles still from the exact walk-in model.
Run after build_street.py. Optional -- <width> <samples> <camera index>.
"""
import math
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Vector

root=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(root/'youyang-taohuayuan'/'tools'))
from tea_room import WOOD,PLASTER,FLAGS,ENAMEL,BRASS,SILK,lights
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
width,samples,view=(list(map(int,args))+[1920,64,0][len(args):])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='西山沟 · 灯下'
scene.unit_settings.system='METRIC'
with bpy.data.libraries.load(str(root/'酉阳街景-建筑构件.blend'),link=False) as (src,dst):
    assert 'tea' in src.collections
    dst.collections=['tea']
room=dst.collections[0]
scene.collection.children.link(room)
room.name='01 · 酉州茶馆'
for obj in room.objects:
    obj.location=(0,0,0)
    if obj.data.materials[0]['shader']==13: continue
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.remove_doubles(bm,verts=bm.verts[:],dist=.00015)
    bm.normal_update()
    for face in bm.faces:
        if obj.data.materials[face.material_index]['shader'] in (ENAMEL,BRASS,SILK):
            face.smooth=True
    crease=bm.edges.layers.float.new('crease_edge')
    for edge in bm.edges:
        if edge.calc_face_angle(0)>.84:edge.smooth=False
        if not edge.smooth or not edge.is_manifold or not all(f.smooth for f in edge.link_faces):
            edge[crease]=1
    bm.to_mesh(obj.data)
    if hasattr(obj.data,'use_auto_smooth'):
        obj.data.use_auto_smooth=True
        obj.data.auto_smooth_angle=.84
    if obj.name.startswith(('四方桌','茶柜')):
        polish=obj.modifiers.new('瓷器与壶身','SUBSURF')
        polish.levels=1
        polish.render_levels=2
    bm.free()
    bevel=obj.modifiers.new('边缘高光','BEVEL')
    bevel.width=.002
    bevel.segments=2
    bevel.harden_normals=True
    bevel.limit_method='ANGLE'
    bevel.angle_limit=.66

def surface(mat):
    shader=mat['shader']
    col=list(mat.diffuse_color)
    mat.use_nodes=True
    tree=mat.node_tree
    node=tree.nodes.new
    link=tree.links.new
    bs=tree.nodes.get('Principled BSDF')
    bs.location=(440,20)
    tree.nodes.get('Material Output').location=(760,20)
    bs.inputs['Base Color'].default_value=col
    bs.inputs['Roughness'].default_value={WOOD:.396,ENAMEL:.203 if col[0]>.43 else .42,BRASS:.276,FLAGS:.39}.get(shader,.56)
    if shader in (BRASS,13):
        bs.inputs['Metallic'].default_value=.67
    if shader==SILK:
        bs.inputs['Emission Color'].default_value=col
        bs.inputs['Emission Strength'].default_value=1.26 if mat['strength']<2 else 6
        return
    if shader not in (WOOD,PLASTER,FLAGS,ENAMEL):return
    coord=node('ShaderNodeTexCoord')
    coord.location=(-1050,0)
    mapping=node('ShaderNodeVectorMath')
    mapping.operation='MULTIPLY'
    mapping.location=(-840,0)
    mapping.inputs[1].default_value=(1.44,13,23) if shader==WOOD else (1,1,1)
    link(coord.outputs['Object'],mapping.inputs[0])
    grain=node('ShaderNodeTexNoise')
    grain.location=(-596,0)
    grain.inputs['Scale'].default_value={WOOD:6.3,ENAMEL:518}.get(shader,13.1)
    grain.inputs['Detail'].default_value=5
    grain.inputs['Roughness'].default_value=.71
    grain.inputs['Distortion'].default_value=.28
    link(mapping.outputs[0],grain.inputs['Vector'])
    scale=node('ShaderNodeValToRGB')
    scale.location=(-309,135)
    ramp=scale.color_ramp.elements
    ramp[0].position,ramp[1].position=.28,.706
    for idx,ratio in enumerate((.41,1.43) if shader==WOOD else (.715,1.16)):
        ramp[idx].color=tuple(c*ratio for c in col[:3])+(1.,)
    link(grain.outputs[0],scale.inputs['Fac'])
    bump=node('ShaderNodeBump')
    bump.location=(146,-166)
    bump.inputs['Strength'].default_value=.31
    bump.inputs['Distance'].default_value={WOOD:.0021,ENAMEL:.00034}.get(shader,.0082)
    link(grain.outputs[0],bump.inputs['Height'])
    link(bump.outputs[0],bs.inputs['Normal'])
    if shader==ENAMEL:return
    if shader==FLAGS:
        brick=node('ShaderNodeTexBrick')
        brick.location=(-173,441)
        brick.offset=0
        link(coord.outputs['Object'],brick.inputs[0])
        for name,value in [('Scale',1),('Brick Width',.625),('Row Height',.472),('Mortar Size',.0039),('Mortar Smooth',.23)]:
            brick.inputs[name].default_value=value
        link(scale.outputs[0],brick.inputs['Color1'])
        link(scale.outputs[0],brick.inputs['Color2'])
        brick.inputs['Mortar'].default_value=(.054,.036,.026,1)
        link(brick.outputs[0],bs.inputs['Base Color'])
        joints=node('ShaderNodeBump')
        joints.location=(146,208)
        joints.inputs['Distance'].default_value=.008
        joints.invert=True
        link(brick.outputs['Fac'],joints.inputs['Height'])
        link(bump.outputs[0],joints.inputs['Normal'])
        link(joints.outputs[0],bs.inputs['Normal'])
    else:
        link(scale.outputs[0],bs.inputs['Base Color'])

for m in list(bpy.data.materials):
    if 'shader' in m:surface(m)
rig=bpy.data.collections.new('02 · 灯光与相机')
scene.collection.children.link(rig)

def place(data,loc,aim=None):
    ob=bpy.data.objects.new(data.name,data)
    rig.objects.link(ob)
    ob.location=loc
    if aim:
        ob.rotation_euler=(Vector(aim)-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    return ob

for i,(x,y,z) in enumerate(lights):
    light=bpy.data.lights.new('竹灯 %d'%(i+1),'POINT')
    light.energy=[29,15,27,19,48][i]
    light.shadow_soft_size=.114
    light.color=(1,.655,.383)
    place(light,(x,y,z-.105))
sky=bpy.data.lights.new('门前天光','AREA')
sky.energy=282
sky.shape='RECTANGLE'
sky.size,sky.size_y=4.96,2.75
sky.color=(.584,.766,1)
place(sky,(0,-1.96,2.31),(0,3.65,1.1))
scene.world=bpy.data.worlds.new('暮色')
scene.world.color=(.107,.142,.198)

views=[
    ('01 · 进门',(-.279,.439,1.441),(.12,4.94,1.379),22,5.6,3.66),
    ('02 · 盖碗',(-.843,.839,1.247),(-1.684,1.741,.956),56,5.6,1.176),
    ('03 · 门槛',(-.58,-1.329,1.499),(.386,3.63,1.522),25,4.6,3.1),
    ('04 · 靠窗',(.728,.517,1.236),(-1.03,3.44,1.46),25,3.8,2.35),
]
cameras=[]
for i,(label,loc,aim,lens,aperture,focus) in enumerate(views):
    camera=bpy.data.cameras.new(label)
    camera.lens=lens
    camera.dof.use_dof=True
    camera.dof.aperture_fstop=aperture
    camera.dof.focus_distance=focus
    camera.dof.aperture_blades=7
    ob=place(camera,loc,aim)
    scene.timeline_markers.new(label,frame=i+1).camera=ob
    cameras.append(ob)
scene.frame_end=len(cameras)
scene.frame_set(view+1)
scene.camera=cameras[view]
scene.render.engine='CYCLES'
scene.cycles.samples=samples
scene.cycles.use_denoising=True
scene.cycles.max_bounces=7
scene.cycles.diffuse_bounces=4
scene.cycles.adaptive_threshold=.012
scene.render.resolution_x=width
scene.render.resolution_y=round(width*.625)
scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.view_settings.exposure=.18
scene.render.image_settings.file_format='PNG'
for area in bpy.context.screen.areas:
    if area.type=='VIEW_3D':
        space=area.spaces.active
        space.shading.color_type='MATERIAL'
        space.region_3d.view_perspective='CAMERA'
        space.region_3d.view_camera_zoom=13
        space.overlay.show_overlays=False
scene.render.filepath='//发布素材/酉州茶馆-'
if not args:
    bpy.ops.wm.save_as_mainfile(filepath=str(root/'酉州茶馆-灯下.blend'),compress=True)
# Keep the saved scene portable. Use GPU for this invocation if available.
prefs=bpy.context.preferences.addons['cycles'].preferences
for kind in ['OPTIX','CUDA']:
    try:
        prefs.compute_device_type=kind
        prefs.get_devices()
        if any(device.type==kind for device in prefs.devices):
            for device in prefs.devices:device.use=device.type==kind
            scene.cycles.device='GPU'
            break
    except (TypeError,RuntimeError):
        pass
out=root/('tools/youyang-study/checks' if args else '发布素材')
out.mkdir(parents=True,exist_ok=True)
for index in ([view] if args else range(len(cameras))):
    scene.frame_set(index+1)
    scene.render.filepath=str(out/f'酉州茶馆-Cycles-{index+1}.png')
    bpy.ops.render.render(write_still=True)
