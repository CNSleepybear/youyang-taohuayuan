"""Cycles interpretation of the live material IDs and UV atlas layers."""
from pathlib import Path
import bpy

PROJECT = Path(__file__).resolve().parents[1]
TOWN = PROJECT / 'town' / 'textures'
SCAN = TOWN / 'scans'
CAVE = PROJECT / 'dayou' / 'maps'
LAYERS = ['residential', 'balconies', 'shops', 'arcades', 'plaza', 'faces', 'coats', 'hejie',
          'branches', 'sundries', 'upland', 'blossom', 'reflections', 'district', 'neighbourhood',
          'home', 'small', 'local', 'store0', 'store1', 'store2', 'print', 'arcade', 'hair', 'tiles']
ATLAS = {1: 0, 2: 1, 3: 2, 14: 3, 33: 2, 34: 4, 38: 5, 39: 6, 40: 23, 41: 6, 42: 7, 50: 9, 51: 9,
         55: 10, 61: 13, 64: 14, 65: 14, 66: 15, 72: 18, 73: 19, 74: 20, 78: 21, 79: 22}
PAVING = ['沥青', '步道', '河水', '沿河巷道', '标线', '路沿', '盲道', '广场', '水泥']
LABEL = {
    0:'底漆', 1:'住宅窗列', 2:'阳台', 3:'橱窗', 4:'街牌', 5:'灯箱', 6:'枝叶', 7:'玻璃', 8:'墙面',
    9:'青瓦', 10:'木料', 11:'五金', 12:'石料', 13:'亮漆', 14:'内街店铺', 15:'石砖', 16:'面砖',
    17:'窗帘', 18:'饰墙', 19:'檐口', 20:'卷闸', 21:'栏杆', 22:'车漆', 23:'裙边', 24:'瓷面',
    25:'粉墙', 32:'外墙砖', 33:'展示间', 34:'商铺', 35:'砌石', 36:'朱漆木', 41:'成衣', 42:'河街木窗',
    38:'面部', 39:'衣衫', 40:'头发', 43:'石栏', 44:'铁皮', 45:'铜', 46:'烟色玻璃', 47:'信号', 48:'车窗',
    49:'树皮', 50:'杂货铺', 51:'店内',
    53:'入口玻璃', 54:'岸石', 55:'林缘', 56:'拉丝金属', 58:'青石', 61:'地方招牌', 62:'凹窗',
    63:'板石', 64:'门市', 65:'铺面', 66:'住户', 71:'抛光石', 72:'门头甲', 73:'门头乙', 74:'门头丙',
    75:'棚布', 76:'货架', 77:'壁柜', 78:'印刷品', 79:'商场内景', 80:'旗面', 81:'灯丝', 82:'桃花源匾',
    83:'城墙砂岩', 200:'透明橱窗'
}
# File stem, UV scale, multiplier for the linear scan. A colour layer
# retains the hand-painted tint of each piece even on repeated stock.
STONE = 'concrete_floor_02'
AGED = 'cracked_concrete_wall'
TILE = 'rectangular_facade_tiles'
FABRIC = 'rough_linen'
SURFACE = {
    8:('grey_plaster_03', .52, 2.2), 9:('tiles', 1, 2.86), 10:('wood', 1, 3.13),
    12:(STONE, .49, 2.85), 15:('large_sandstone_blocks', .24, 2.19),
    16:(TILE, .71, 1.71), 18:('grey_plaster_03', .59, 2.14),
    20:('grey_plaster_03', .48, 1.98), 21:('old_stone_wall_02', .91, 2.57),
    24:(TILE, .57, 1.83), 25:('grey_plaster_03', .69, 2.43),
    32:('rectangular_facade_tiles_02', .56, 2.23), 35:('old_stone_wall_02', .21, 3.19),
    36:('wood', .63, 4.78), 43:('large_sandstone_blocks', .27, 2.22),
    49:('bark_willow', .74, 3.6), 54:('old_stone_wall_02', .29, 2.47),
    58:(AGED, .46, 2.83), 63:(AGED, .51, 2.6), 71:('marble_rock_02', .49, 2.58),
    75:(FABRIC, .85, 2.14), 80:(FABRIC, .73, 2.22),
    83:('large_sandstone_blocks',1,2.46),
    100:('asphalt_02', .31, 4.46), 101:(STONE, .49, 2.74), 103:(STONE, .39, 2.76),
    105:(STONE, .49, 2.89), 106:(STONE, .49, 2.65), 107:(STONE, .58, 2.85), 108:(AGED, .51, 2.45)
}
METAL = {11, 20, 44, 45, 56}
GLAZED = {7, 46, 53, 62, 68, 200}


def node(tree, kind, x, y, title=''):
    n = tree.nodes.new('ShaderNode' + kind)
    n.location = (x, y)
    n.label = title
    return n


class Library:
    def __init__(self, staging):
        self.folder = staging
        self.images = {}
        self.materials = {}

    def load(self, key):
        if key not in self.images:
            paths = [self.folder/(key+'.png'), TOWN/(key+'.webp'), SCAN/(key+'.webp'), CAVE/(key+'.webp')]
            filename = next((f for f in paths if f.exists()), None)
            if not filename:
                raise FileNotFoundError(key)
            image = bpy.data.images.load(str(filename), check_existing=True)
            if not image.size[0]:
                raise ValueError('Unreadable texture '+str(filename))
            if key.startswith('sky-'):
                image.colorspace_settings.name = 'Non-Color'
            image.pack()
            image.filepath = '//贴图/'+filename.name
            self.images[key] = image
        return self.images[key]

    def get(self, kind, layer):
        if (kind,layer) not in self.materials:
            self.materials[kind,layer] = self.build(kind,layer)
        return self.materials[kind,layer]

    def build(self, k, layer):
        floor = 100 <= k < 109
        label = PAVING[k-100] if floor else LABEL.get(k,'构件')
        material = bpy.data.materials.new(f'{k:03} · {label}'+(f' / {layer}' if layer >= 0 else ''))
        material.use_nodes = True
        t = material.node_tree
        link = t.links.new
        t.nodes.clear()
        out = node(t,'OutputMaterial',720,60)
        bs = node(t,'BsdfPrincipled',365,55,label)
        link(bs.outputs[0],out.inputs['Surface'])
        is_glass = k in GLAZED
        rough = .22 if is_glass else .31 if k in METAL else .47 if k in {9,13,22,24,36,71} else .71
        bs.inputs['Roughness'].default_value = rough
        if k in METAL:
            bs.inputs['Metallic'].default_value = .48
        if k in (48,200):
            bs.inputs['Base Color'].default_value = (.29,.46,.54,1)
            bs.inputs['Roughness'].default_value = .12
            bs.inputs['Alpha'].default_value = .23 if k==48 else .15
            material.blend_method = 'BLEND'
            material.diffuse_color = (.3,.48,.58,.15)
            return material
        if k == 102:
            bs.inputs['Base Color'].default_value = (.022,.102,.085,1)
            bs.inputs['Roughness'].default_value = .056
            bs.inputs['IOR'].default_value = 1.333
            bs.inputs['Coat Weight'].default_value = .41
            bs.inputs['Coat Roughness'].default_value = .11
            material.diffuse_color = (.064,.298,.239,1)
            uv = node(t,'TexCoord',-845,-85)
            scale = node(t,'VectorMath',-636,-85)
            scale.operation = 'MULTIPLY'
            scale.inputs[1].default_value = (1.84,.53,.74)
            link(uv.outputs['Object'],scale.inputs[0])
            noise = node(t,'TexNoise',-405,-85,'河面细波')
            noise.inputs['Scale'].default_value = 3.65
            noise.inputs['Detail'].default_value = 3.36
            link(scale.outputs[0],noise.inputs['Vector'])
            bump = node(t,'Bump',28,-206)
            bump.inputs['Strength'].default_value = .18
            bump.inputs['Distance'].default_value = .034
            link(noise.outputs[0],bump.inputs['Height'])
            link(bump.outputs[0],bs.inputs['Normal'])
            return material
        ink = node(t,'VertexColor',-728,281,'原构件涂色')
        ink.layer_name = 'Tint'
        colour = ink.outputs['Color']
        tex = None
        mult = 1
        tex_id = None
        if k == 4:
            tex_id = 'signs'
        elif k == 82:
            tex_id = 'plaque'
        elif k == 6:
            tex_id = 'foliage' if layer == 0 else 'branches' if layer == 1 else 'blossom'
            mult = 1.34 if layer else 1.08
        elif k in {76,77}:
            tex_id = LAYERS[layer]
        elif k in ATLAS:
            tex_id = LAYERS[ATLAS[k]]
            mult = 1.24 if k in (1,2) else .39 if k == 66 else 1
        elif k in SURFACE:
            tex_id,_,mult = SURFACE[k]
        if tex_id:
            tex = node(t,'TexImage',-754,-17,tex_id)
            tex.image = self.load(tex_id)
            if k in SURFACE:
                coord = node(t,'TexCoord',-1230,-70)
                scale = node(t,'VectorMath',-1020,-70)
                scale.operation = 'SCALE'
                scale.inputs['Scale'].default_value = SURFACE[k][1]
                link(coord.outputs['UV'],scale.inputs[0])
                link(scale.outputs[0],tex.inputs['Vector'])
            combine = node(t,'MixRGB',-385,180,'面层与底色')
            combine.blend_type = 'MULTIPLY'
            combine.inputs[0].default_value = .86 if k==21 else .67 if k in SURFACE else 1
            link(colour,combine.inputs[1])
            if mult != 1:
                gain = node(t,'VectorMath',-405,-48)
                gain.operation = 'SCALE'
                gain.inputs['Scale'].default_value = mult
                link(tex.outputs[0],gain.inputs[0])
                link(gain.outputs[0],combine.inputs[2])
            else:
                link(tex.outputs[0],combine.inputs[2])
            colour = combine.outputs[0]
        if k in SURFACE:
            bump = node(t,'Bump',40,-255,'表面起伏')
            bump.inputs['Strength'].default_value = .28 if floor else .15
            bump.inputs['Distance'].default_value = .027 if floor or k in {35,49,54} else .011
            link(tex.outputs[0],bump.inputs['Height'])
            link(bump.outputs[0],bs.inputs['Normal'])
        if k in (103,107) and layer==1:
            court=k==107
            slabs=node(t,'TexBrick',-685,-496,'错缝石板')
            slabs.offset=.5
            slabs.offset_frequency=2
            slabs.squash=1
            slabs.inputs['Color1'].default_value=(1.35,1.345,1.31,1)
            slabs.inputs['Color2'].default_value=(.649,.668,.687,1)
            slabs.inputs['Mortar'].default_value=(.38,.392,.385,1)
            slabs.inputs['Mortar Size'].default_value=.0058 if court else .0043
            slabs.inputs['Mortar Smooth'].default_value=.82
            slabs.inputs['Scale'].default_value=1
            slabs.inputs['Brick Width'].default_value=1.142 if court else .75
            slabs.inputs['Row Height'].default_value=.549 if court else .5
            link(coord.outputs['UV'],slabs.inputs['Vector'])
            stone=node(t,'MixRGB',81,362,'铺地色差')
            stone.blend_type='MULTIPLY'
            stone.inputs[0].default_value=.842
            link(colour,stone.inputs[1])
            link(slabs.outputs['Color'],stone.inputs[2])
            colour=stone.outputs[0]
            joint=node(t,'Bump',315,-441,'石缝')
            joint.invert=True
            joint.inputs['Strength'].default_value=.38
            joint.inputs['Distance'].default_value=.0045
            link(slabs.outputs['Fac'],joint.inputs['Height'])
            link(bump.outputs[0],joint.inputs['Normal'])
            link(joint.outputs[0],bs.inputs['Normal'])
        if k == 6:
            thresh = node(t,'Math',-155,-160,'叶片剪影')
            thresh.operation = 'GREATER_THAN'
            thresh.inputs[1].default_value = [.42,.357,.31][layer]
            link(tex.outputs['Alpha'],thresh.inputs[0])
            link(thresh.outputs[0],bs.inputs['Alpha'])
            material.blend_method = 'CLIP'
            material.diffuse_color = (.12,.29,.046,1)
        if k in {1,2,3,7,13,22,42,50,62,64,66,76,77}:
            bs.inputs['Coat Weight'].default_value = .52 if is_glass else .19
            bs.inputs['Coat Roughness'].default_value = .14 if is_glass else .22
        link(colour,bs.inputs['Base Color'])
        if k in {3,4,5,13,14,33,34,50,51,61,64,65,72,73,74,76,77,78,79,81}:
            attr = node(t,'Attribute',-106,-63,'发光强度')
            attr.attribute_name = 'Glow'
            link(colour,bs.inputs['Emission Color'])
            link(attr.outputs['Fac'],bs.inputs['Emission Strength'])
        elif k in {6,10,21,36,38,41,42,66,80}:
            link(colour,bs.inputs['Emission Color'])
            bs.inputs['Emission Strength'].default_value = {6:.22,10:.115,21:.078,36:.347,38:.154}.get(k,.16)
        return material
