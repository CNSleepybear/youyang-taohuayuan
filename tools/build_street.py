"""Blender 4.0+ | blender -b -t 6 --factory-startup -P tools/build_street.py
Local metres, X right, -Y towards the street, Z up. See town/MODELS.md.
"""
import gzip
import math
import os
import struct
import sys
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
# Optional staging area for comparing every packed part before updating a
# running viewer. With no environment override, keep the usual destinations.
OUTPUT = Path(os.environ['YOUYANG_KIT_OUT']).resolve() / ROOT.name if os.environ.get('YOUYANG_KIT_OUT') else ROOT
(OUTPUT/'town').mkdir(parents=True,exist_ok=True)
sys.path.insert(0, str(ROOT / 'tools'))
import tea_room
import bijin_details
import bijin_goods
import bijin_gallery
import gate_wood
import household
import gate_figures
import transport
import luggage
import coach
import garden
import veranda
import freight
import inn
import motorcars
import street_trade
import retail
import trading_corner
import market_trade
import yapu_spring
import avenue
import hongjun
import liscal
import river_kiosk
import river_fittings
FONTS = Path(os.environ.get('YOUYANG_FONTS', 'C:/Windows/Fonts'))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
bpy.context.preferences.filepaths.save_version = 0
# IDs shared with town/mesh.js. Linear shading and wet highlights run in WebGL.
PAINT, LAMP, GLASS, STEEL, STUCCO, LETTER, TILE, CURTAIN, CLADDING = 0, 5, 7, 11, 12, 13, 16, 17, 18
pearl, trim, zinc, dark, chalk = 0xe1e0d7, 0xc6cbc9, 0x929895, 0x313a3a, 0xf3f0e5
models = {}
materials = {}


def swatch(color, shader, strength=0):
    key = color, shader, strength
    if key not in materials:
        mat = bpy.data.materials.new(f'{shader:02} / {color:06X} / {strength:.2f}')
        mat.diffuse_color = [((color >> i & 255) / 255)**2 for i in (16, 8, 0)] + [1]
        mat['shader'], mat['strength'] = shader, strength
        materials[key] = mat
    return materials[key]


class Part:
    def __init__(self, name, origin):
        if name in models or len(name.encode('ascii'))>12:
            raise ValueError(f'Duplicate or overlong street kit key {name!r}')
        self.name = name
        self.origin = origin
        self.vertices, self.faces, self.styles = [], [], []
        self.collection = bpy.data.collections.new(name)
        scene.collection.children.link(self.collection)
        models[name] = self

    def face(self, points, mat):
        start = len(self.vertices)
        self.vertices.extend(points)
        self.faces.append(list(range(start, len(self.vertices))))
        self.styles.append(mat)

    def slab(self, outline, bottom, top, color, shader=PAINT, strength=0):
        mat = swatch(color, shader, strength)
        points = [[(x, -d, z) for x, d in outline] for z in (bottom, top)]
        self.face(points[0][::-1], mat)
        self.face(points[1], mat)
        for i in range(len(outline)):
            self.face([points[0][i-1], points[0][i], points[1][i], points[1][i-1]], mat)

    def box(self, x, d, z, w, depth, h, *style, bevel=0):
        a, b, c, e = x-w/2, x+w/2, d-depth/2, d+depth/2
        profile = [(a,e), (b,e), (b,c), (a,c)]
        if bevel:
            t = bevel
            profile = [(a+t,e), (b-t,e), (b,e-t), (b,c+t),
                       (b-t,c), (a+t,c), (a,c+t), (a,e-t)]
        self.slab(profile, z-h/2, z+h/2, *style)

    def disc(self, x, d, z, r, depth, color, shader=STEEL, strength=0, sides=16):
        points = [(x+math.cos(i*math.tau/sides)*r, z+math.sin(i*math.tau/sides)*r)
                  for i in range(sides)]
        self.face([(u,-d-depth,v) for u,v in points], swatch(color,shader,strength))
        for i,(u,v) in enumerate(points):
            a,b = points[i-1]
            self.face([(a,-d,b),(u,-d,v),(u,-d-depth,v),(a,-d-depth,b)], swatch(color,shader,strength))

    def link(self, mesh, name):
        obj = bpy.data.objects.new(name, mesh)
        self.collection.objects.link(obj)
        obj.location = self.origin
        return obj

    def finish(self, title):
        mesh = bpy.data.meshes.new(title)
        mesh.from_pydata(self.vertices, [], self.faces)
        indices = {}
        for poly, mat in zip(mesh.polygons, self.styles):
            if mat not in indices:
                indices[mat] = len(indices)
                mesh.materials.append(mat)
            poly.material_index = indices[mat]
        mesh.update()
        self.link(mesh, title)
        self.vertices, self.faces, self.styles = [], [], []

    def letters(self, label, font, x, d, z, width, height, color, strength=.45, thickness=.105, offset=.009):
        # Convert the evaluated text to a mesh. No font is embedded in either file.
        curve = bpy.data.curves.new(label, 'FONT')
        builtin = curve.font
        curve.font = bpy.data.fonts.load(str(FONTS / font), check_existing=True)
        curve.body, curve.extrude, curve.resolution_u = label, .035, 2
        if font == 'simkai.ttf':
            curve.offset = offset
        temp = self.link(curve, label)
        bpy.context.view_layer.update()
        mesh = bpy.data.meshes.new_from_object(temp.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        curve.font = builtin
        bpy.data.objects.remove(temp, do_unlink=True)
        bpy.data.curves.remove(curve)
        bounds = [(min(axis), max(axis)) for axis in zip(*(v.co for v in mesh.vertices))]
        for v in mesh.vertices:
            u, h, t = [(k-lo)/(hi-lo) for k,(lo,hi) in zip(v.co, bounds)]
            v.co = (x+(u-.5)*width, -d-thickness*t, z+(h-.5)*height)
        mesh.update()
        mesh.materials.append(swatch(color, LETTER, strength))
        mesh.materials.append(swatch(0x562628 if color != chalk else zinc, STEEL))
        for poly in mesh.polygons:
            poly.material_index = int(poly.normal.y > -.9)
        self.link(mesh, label)


def station(south):
    p = Part('south' if south else 'north', (-26 if south else 26, 2, 0))
    box = p.box
    w = 41.14 if south else 43.5
    # Suspended canopy, edge trim, expansion joints and a row of recessed downlights.
    box(0, 2.32, 5.17, w, 4.72, .5, 0x696f6c, STEEL, bevel=.16)
    for i in range(-8,9):
        dx = i*w/17
        for j in range(3):
            box(dx, .78+j*1.54, 4.918, w/17-.024, 1.521, .036, trim, STEEL)
        if not i%2:
            for r, z, col, k in [(.31,4.87,zinc,STEEL),(.253,4.831,0xffedcb,LAMP)]:
                p.slab([(dx+r*math.cos(j*math.pi/8), 3.37-r*math.sin(j*math.pi/8))
                        for j in range(16)], z, z+.044, col, k, 1.64)
    for sign in [-1,1]:
        size = w/2-8.64
        x = sign*(8.64+size/2)
        box(x,4.334,6.38,size,.43,2.09,0x323e45,STEEL)
        for i in range(8):
            box(x,4.565,5.516+.269*i,size,.365,.08,0xd6d9d5,STEEL)
        for i in range(4):
            box(x+size*(i/4-.38),4.51,6.4,.066,.32,2.12,zinc,STEEL)
    p.finish('挑檐 · 百叶与筒灯')
    box(0,4.42,7.08,17.29,.68,4.32,0x606561,STEEL)
    for i in range(7):
        for j in range(4):
            box((i-3)*2.42,4.79,5.46+1.045*j,2.397,.1,1.026,
                0xdce2de if south else 0xd5d3c9,CLADDING)
    for k in [-1,1]:
        box(k*8.58,4.765,7.12,.26,.76,4.45,trim,STEEL)
    box(0,4.75,9.31,17.46,.84,.24,chalk,STEEL)
    if south:
        box(0,4.353,10.56,17.37,.42,2.57,0x216194,STEEL)
        for i in range(-38,39):
            box(i*.223,4.581,10.58,.032,.066,2.38,0x4385af,STEEL)
        box(0,4.43,11.87,17.56,.58,.15,zinc,STEEL)
        p.letters('酉 阳 县 汽 车 南 站','simhei.ttf',0,4.63,10.64,15.62,1.56,chalk,.28)
    p.finish('铝塑板分缝 · 招牌骨架')
    p.letters('酉 阳 汽 车 南 站' if south else '酉 阳 汽 车 北 站',
              'simkai.ttf',0,4.854,7.91,15.12,1.61,0xc6333a,.32,.16)
    p.letters('YouyangSouthbusStation' if south else 'YouyangNorthBusStation',
              'timesbd.ttf',0,4.855,6.24,15.35,.79,0xb5262b,.32,.114)
    # Framed glazed entrance. Back wall in the viewer uses the waiting hall texture.
    for i in range(-11,12):
        x = i*1.775
        box(x,.397,2.87,.101,.247,3.94,0x415a63,STEEL)
        if abs(i) in [1,5,7]:
            for k in [-1,1]:
                box(x+k*.17,.561,2.06,.041,.058,.74,trim,STEEL)
    for z in [1.07, 3.43, 4.67]:
        box(0,.384,z,39.13,.177,.096,0x6d8083,STEEL)
    for x in [-15,-7.5,7.5,15]:
        box(x,3.87,2.92,.51,.52,4.04,trim,CLADDING,bevel=.086)
        for z in [1.04,1.37,4.74]:
            box(x,3.87,z,.556,.57,.16,zinc,STEEL,bevel=.097)
    p.finish('候车厅 · 立柱与门扇')


def hospital():
    p = Part('clinic',(0,60,0))
    box = p.box
    # Central inpatient slab, seven recessed vertical bays, a glazed stair spine.
    box(0,-33.4,23.4,37.48,13.35,46.8,trim,STUCCO)
    for i in range(-3,4):
        x = i*4.97
        box(x,-26.531,24.51,4.95,.45,40.75,0x465967,CURTAIN,.22)
        for j in range(-2,3):
            box(x+j*.964,-26.24,24.5,.059,.159,40.76,zinc,STEEL)
    for i in range(-3,5):
        box((i-.5)*4.97,-26.22,24.59,.427,1.03,42.7,chalk,CLADDING)
    for i in range(13):
        z = 4.46+i*3.25
        for k in [-1,1]:
            box(k*9.951,-26.1,z,14.77,1.27,.96,pearl,CLADDING)
            box(k*9.951,-25.405,z-.31,14.84,.178,.146,chalk,STEEL)
        box(0,-26.102,z,5,.281,.089,zinc,STEEL)
    box(0,-26.11,45.24,35.44,1.44,.43,chalk,CLADDING)
    box(0,-26.13,40.94,35.01,1.8,.61,chalk,CLADDING)
    for i in range(-5,6):
        box(i*1.96,-26.7,49.07,.093,.093,5.65,0x545f64,STEEL)
    for z in (47.14,49.72,51.34):
        box(0,-26.6,z,19.82,.094,.091,0x52595a,STEEL)
    p.finish('住院部 · 竖向窗带与屋顶支架')
    p.letters('重 医 大 附 一 院','simhei.ttf',0,-26.49,50.8,19.69,2.27,0xd7372d,.77)
    p.letters('酉 阳 医 院','simhei.ttf',0,-26.49,48.12,14.43,2.19,0xd7372d,.77)
    # Shift the inpatient block, including its lettering and the supports,
    # behind the planted court. The side wings end just short of this face.
    for obj in p.collection.objects:
        for vertex in obj.data.vertices:
            vertex.co.y += 10.55
        obj.data.update()
    for k in [-1,1]:
        x = k*28.65
        height = 41.5 if k<0 else 39.86
        box(x,-18.7,height/2,18.11,32.71,height,0xc6cace,CLADDING)
        box(x,-2.04,height/2,15.34,3.16,height,pearl,CLADDING)
        width = 11.37 if k<0 else 9.25
        box(x,-.35,height/2,width,1.43,height-.51,0x3b4959 if k<0 else 0x607484,CURTAIN if k>0 else 46,.16)
        for j in range(-5,6):
            box(x+width*j/10,.431,height/2,.065,.119,height-.48,0x70828d,STEEL)
        for j in range(1,20):
            box(x,.419,j*height/20,width,.095,.061,0x7f8a90,STEEL)
        for side in [-1,1]:
            u = x+side*(width*.5+.409)
            box(u,-.328,height/2,.735,1.73,height+.74,chalk,CLADDING)
            if k>0:
                box(u+side*1.117,-.28,height/2,1.14,1.09,height-.42,0x1a2931,CURTAIN)
                box(u+side*1.84,-.05,height/2,.312,1.45,height-.59,pearl,STEEL)
        if k<0:
            box(x,.214,height-1.039,14.36,.73,2.82,pearl,CLADDING)
        for j in range(11):
            z = 3.8+j*(height-4.34)/11
            box(x-k*9.113,-18.55,z+1.1,.22,31.33,2.19,0x3d4a51 if k<0 else 0x23313a,46,.07)
            box(x-k*9.35,-18.5,z-.32,1.12,31.72,.86,pearl if k<0 else chalk,CLADDING)
            box(x-k*9.38,-18.5,z+2.24,.756,31.72,.156,zinc,STEEL)
        for j in range(17):
            box(x-k*9.274,-3.83-j*1.84,height/2,.98 if k<0 else .29, .627 if k<0 else .078,height,pearl if k<0 else zinc,CLADDING)
        if k>0:
            # Dark continuous wrap-around glazing and white spandrels on
            # the north return, visible from the ambulance drop-off.
            for j in range(11):
                z = 4.31+j*(height-4.34)/11
                box(x+7.68,-1.189,z+.524,2.36,1.97,2.61,0x334556,46,.084)
                box(x+7.68,-.957,z-.895,2.42,2.78,.48,pearl,CLADDING)
            for j in [-1,1]:
                box(x+j*6.91,-.45,height/2,.32,2.2,height-.07,pearl,CLADDING)
        for j in range(-4,5):
            box(x+1.234*j,.076,height+1.061,.069,.081,2.28,zinc,STEEL)
        box(x,.149,height+1,11.7,.113,.063,zinc,STEEL)
        p.finish('外科楼' if k<0 else '门急诊楼')
        p.letters('外 科 楼' if k<0 else '门 急 诊 楼','simhei.ttf',
                  x,.23,height+1.43,10.93,1.98,0xe23e33,.81)
    for i in range(-10,11):
        box(i*2.12,1.07,5.12,.107,3.98,.29,trim,STEEL)
        box(i*2.12,1.07,5.213,2.05,3.92,.057,0x556967,CURTAIN)
    for d in [-.64,2.879]:
        box(0,d,5.072,44.37,.19,.31,pearl,STEEL)
    for k in [-1,1]:
        for j in range(5):
            box(k*(3.31+j*4.41),1.41,2.84,.291,.368,4.17,pearl,STEEL)
        box(k*12.1,1.334,4.857,12.45,.57,.071,0xe4f1e8,LAMP,1.19)
    # Two walk-through sheltered entrances and a clear axial walkway.
    for k in [-1,1]:
        box(k*12.1,2.954,4.539,12.47,.325,.94,pearl,CLADDING)
        for i in range(3):
            d = -.96+i*1.92
            box(k*12.1,d,5.14,17.67,.102,.098,zinc,STEEL)
        for u in [4.54,19.66]:
            x=k*u
            box(x,-.37,1.229,.568,6.71,.669,0xaca598,STUCCO,bevel=.073)
            box(x,-.37,1.892,.494,6.55,.813,0x465733,STUCCO,bevel=.147)
        for x in [3.31,20.95]:
            box(k*x,1.41,1.29,.403,.477,.768,0xc2c4b6,CLADDING)
            box(k*x,1.4,6.05,.176,.188,1.8,pearl,STEEL)
            box(k*(x-1.42),1.46,6.844,3.165,.258,.191,trim,STEEL)
    p.finish('门急诊入口雨篷和绿篱')
    for k in [-1,1]:
        p.letters('急 诊 部' if k<0 else '门 诊 部','simhei.ttf',
                  12.1*k,3.127,4.575,4.65,.886,0xb21719,.31,.085)
    box(6.8,11.223,1.948,6.52,.429,1.27,pearl,CLADDING,bevel=.054)
    p.finish('人民医院街边铭牌')
    p.letters('酉阳人民医院','simkai.ttf',6.8,11.445,2.017,5.18,.811,0x961b19,.19,.041)

def domestic():
    # Balconies have a custom rounded return and a recessed opening. At runtime
    # the opening is filled with one particular flat's sliding window and curtains.
    for i, name in enumerate(['bay','loggia']):
        p = Part(name, (-8+5*i,-10,0))
        box = p.box
        depth = .91 if i else .71
        outline = [(-1.57,depth),(1.57,depth),(1.73,depth-.16),(1.73,-.035),(-1.73,-.035),(-1.73,depth-.16)]
        p.slab(outline,0,.17,zinc,STUCCO)
        p.slab(outline,.17,.7 if i else .96,pearl if not i else 0xcda990,TILE)
        p.slab(outline,2.84,3.02,pearl,TILE)
        box(0,depth+.016,.69 if i else .942,3.17,.079,.081,trim,STEEL)
        for k in [-1,1]:
            box(k*1.61,depth*.39,1.815 if i else 1.9,.204,depth*.86,2.28 if i else 1.89,
                0xc4b6a7 if i else pearl,TILE)
            if not i:
                box(k*1.444,depth-.017,1.91,.079,.096,1.91,0x434e50,STEEL)
        if i:
            for j in range(-6,7):
                box(j*.25,depth,.987,.026,.034,.57,0x4d5552,STEEL)
            box(0,depth,1.253,3.14,.07,.066,0x768488,STEEL)
        else:
            box(0,depth-.016,2.414,2.9,.087,.055,0x3f4d52,STEEL)
            for k in (-1,1):
                box(k*.51,depth-.016,1.899,.053,.083,1.927,0x51605f,STEEL)
        p.finish('敞廊' if i else '封窗阳台')
    p = Part('ac',(3,-10,0))
    p.box(0,.245,.36,.921,.412,.621,0xd8d3c5,CLADDING,bevel=.047)
    p.disc(-.121,.451,.369,.27,.027,0x404445)
    p.disc(-.121,.479,.369,.094,.007,0x797d78)
    for j in range(-4,5):
        p.box(-.121,.496,.369+j*.055,2*math.sqrt(.266**2-(j*.055)**2),.019,.012,0xa5a69e,STEEL)
    p.box(.317,.459,.565,.16,.012,.059,0x497e81)
    for k in [-1,1]:
        p.box(k*.312,.225,.028,.047,.481,.056,zinc,STEEL)
    p.finish('托架与冷凝器')
    # Slatted fruit trays and stacked plastic crates, kept within the shop reveal.
    p = Part('produce',(6,-10,0))
    for j in [-1,0,1]:
        x = j*.553
        for i in range(3):
            p.box(x,.0,.125+.236*i,.532,.415,.217,0x336253 if i<2 else 0xab7d48,bevel=.025)
            p.box(x,.0,.216+.236*i,.551,.423,.04,0x678561 if i<2 else 0xc99b60)
            p.box(x,.214,.151+.236*i,.163,.014,.045,0x313629)
        for a in range(4):
            for b in range(3):
                cx,cy = x+(a-1.5)*.12,(b-1)*.12
                r = .061
                col = swatch([0xbd4331,0xe89428,0x91a048][j+1], PAINT)
                pts = [(cx+r*math.cos(t*math.pi/3),cy+r*math.sin(t*math.pi/3),.76) for t in range(6)]
                for t in range(6):
                    p.face([pts[t-1],pts[t],(cx,cy,.825)],col)
                    p.face([pts[t],pts[t-1],(cx,cy,.682)],col)
    p.finish('沿街菜摊')
    p = Part('stove',(9,-10,0))
    p.box(0,0,.424,1.068,.543,.804,0x858987,STEEL,bevel=.023)
    p.box(0,0,.852,1.109,.568,.073,trim,STEEL)
    for k in [-1,1]:
        x = k*.265
        for r,z,h,c in [(.2,.874,.312,zinc),(.217,1.185,.043,trim),(.05,1.23,.045,dark)]:
            p.slab([(x+r*math.cos(j*math.pi/6),-r*math.sin(j*math.pi/6)) for j in range(12)],z,z+h,c,STEEL)
        p.box(x,.273,.44,.484,.027,.688,0x94a19e,STEEL)
        p.box(x,.294,.677,.163,.041,.027,dark,STEEL)
    p.finish('早点铺汤锅')


def bake(part):
    # Bake short-range occlusion at face corners, with split normals for sharp
    # architectural edges. Skip thin lettering, keep its front/return colours.
    objects = part.collection.objects
    walls = [o for o in objects if not o.data.materials[0]['shader'] == LETTER]
    points, polys = [], []
    for o in walls:
        start = len(points)
        polys.extend([[start+i for i in face.vertices] for face in o.data.polygons])
        points.extend([v.co.copy() for v in o.data.vertices])
    tree = BVHTree.FromPolygons(points, polys)
    directions = [Vector((math.cos(k*2.4)*math.sqrt(1-y*y),math.sin(k*2.4)*math.sqrt(1-y*y),y))
                  for k in range(24) for y in [(k+.5)/12-1]]
    verts, indices, lookup = [], [], {}
    for o in objects:
        mesh = o.data
        mesh.calc_loop_triangles()
        letters = o not in walls
        for face in mesh.loop_triangles:
            normal = face.normal
            if face.area < .00000001 or (letters and normal.y > .99):
                continue
            # Quantisation can collapse very fine font triangles into a
            # line. Do not send normals of such faces to the HDR bloom pass.
            if part.name in ('spring','springart','frieze') or letters:
                aa,bb,cc=(Vector(tuple(round(a*500) for a in mesh.vertices[i].co)) for i in face.vertices)
                if (bb-aa).cross(cc-aa).length_squared<.5:
                    continue
            mat = mesh.materials[face.material_index]
            key = (mat,tuple(round(a*100) for a in normal))
            for index in face.vertices:
                pos = mesh.vertices[index].co
                quant = tuple(round(a*500) for a in pos)
                ref = (quant,key)
                # Share rings on turned porcelain. The viewer calculates its
                # smooth normals from shared indices. Keep the rim and foot flat.
                if (part.name=='tea' and mat['shader']==tea_room.ENAMEL
                        and 1.18<pos.y<4.1 and .823<pos.z<1.05):
                    ref = (quant,mat,1 if normal.z>.84 else -1 if normal.z<-.84 else 0)
                if part.name in ('griddle','bowls','pails') and mat['shader'] in (13,56) and pos.z>.105:
                    # Smooth tangent rings, split lids, dented pan rims and flat cabinet edges.
                    axis=2 if abs(normal.z)>.59 else 1 if abs(normal.z)>.28 else 0
                    if part.name!='griddle' or pos.z>.973:
                        ref = (quant,mat,axis if normal.z>0 else -axis)
                if part.name in ('sedan','van','sedanfar','vanfar') and mat['shader'] in (22,23,48):
                    ref = (quant,mat,mesh.name)
                if ((part.name=='ricebags' and mat['shader'] in (75,12,56))
                        or (part.name=='smokehouse' and mat['shader']==12)
                        or (part.name=='steamers' and mat['shader']==0)
                        or (part.name=='barber' and mat['shader']==13)):
                    ref = (quant,mat,1 if normal.z>.86 else -1 if normal.z<-.86 else 0)
                if part.name in ('moped','scrolllamp','riverkiosk','bijinlamp','raincoat','washer','clothes','bronze0','bronze1') and not letters:
                    # Share adjacent vertices on enamel fairings, tyres and
                    # shaped fabrics. Preserve split edges on flat end caps.
                    flat = len(mesh.polygons[face.polygon_index].vertices)>6
                    ref = (quant,mat,tuple(round(x) for x in normal) if flat else False)
                if ref not in lookup:
                    ao = 1.
                    if not letters and mat['shader'] not in (LAMP,GLASS,CURTAIN,48):
                        origin = pos+normal*.007
                        for ray in directions:
                            cos = normal.dot(ray)
                            if cos <= 0:
                                continue
                            d = tree.ray_cast(origin, ray, 1.26)[3]
                            if d is not None:
                                ao -= .071*cos*(1-d/1.26)
                    if part.name.startswith(('sedan','van')) and mat['shader'] in (22,23):
                        ao = .854+.146*ao
                    rgb = [round(max(.52,ao)*math.sqrt(v)*255) for v in mat.diffuse_color[:3]]
                    lookup[ref] = len(verts)
                    verts.append(struct.pack('<3h5Bx',*quant,mat['shader'],round(mat['strength']*50),*rgb))
                indices.append(lookup[ref])
    assert len(verts) < 65536, (part.name, len(verts))
    print(part.name, len(verts), 'vertices,',len(indices)//3,'triangles')
    return (struct.pack('<12sII',part.name.encode(),len(verts),len(indices))+
            b''.join(verts)+struct.pack(f'<{len(indices)}H',*indices))


station(True)
station(False)
hospital()
transport.ambulance(Part,swatch)
transport.transit(Part,swatch)
luggage.build(Part,swatch)
coach.build(Part,swatch)
garden.build(Part,swatch)
veranda.build(Part,swatch)
freight.build(Part,swatch)
inn.build(Part,swatch)
domestic()
tea_room.build(Part('tea', (0,-21,0)), swatch)
tea_room.irradiance(models['tea'], OUTPUT)
motorcars.vehicle(Part, swatch, False)
motorcars.vehicle(Part, swatch, True)
for minivan in (False,True):
    motorcars.vehicle(Part,swatch,minivan,distant=True)
bijin_details.build(Part,swatch)
bijin_goods.build(Part,swatch)
street_trade.build(Part,swatch)
retail.build(Part,swatch)
trading_corner.build(Part,swatch)
market_trade.build(Part,swatch)
yapu_spring.build(Part,swatch)
avenue.build(Part,swatch)
hongjun.build(Part,swatch)
liscal.build(Part,swatch)
river_kiosk.build(Part,swatch)
river_fittings.build(Part,swatch)
bijin_gallery.build(Part,swatch)
gate_wood.build(Part,swatch)
household.build(Part,swatch)
gate_figures.build(Part,swatch)
for font in list(bpy.data.fonts):
    if font.filepath.lower().endswith('.ttf') and not bpy.data.user_map(subset=[font])[font]:
        # Evaluated text copies in Blender 4.0 can retain a stale user count.
        # All authored objects are meshes. No text data should reference a font.
        font.user_clear()
        bpy.data.fonts.remove(font)
scene.unit_settings.system = 'METRIC'
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        view = area.spaces.active
        view.shading.color_type = 'MATERIAL'
        view.shading.show_cavity = True
        view.clip_end = 1000
        view.region_3d.view_distance = 86
        view.region_3d.view_location = (0, 26, 12)
        view.region_3d.view_rotation = (0.835,0.545,0.042,0.065)
packed = gzip.compress(b'YY01'+b''.join(bake(p) for p in models.values()),mtime=0)
(OUTPUT/'town'/'street.bin.gz').write_bytes(packed)
print('Street kit:', len(packed), 'bytes')
bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT.parent/'酉阳街景-建筑构件.blend'),compress=True, relative_remap=False)
