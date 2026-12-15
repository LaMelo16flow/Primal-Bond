# Blender helpers for Primal Bond Kin. Coordinates are given the game's way (x right, y up, z forward)
# and converted to Blender's (x right, y back, z up). The glTF exporter turns them back for the game.
import bpy, bmesh, math
from mathutils import Matrix, Euler, Vector

C = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))  # game -> blender basis change

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

_mats = {}
SMOOTH = True   # painterly: round, subdivided bodies instead of hard facets
def mat(name, color, emit=0.0):
    key = name
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    lin = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4  # sRGB -> linear
    c = tuple(lin(int(color[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1,)
    b.inputs['Base Color'].default_value = c
    b.inputs['Roughness'].default_value = 0.8
    if emit:
        b.inputs['Emission Color'].default_value = c
        b.inputs['Emission Strength'].default_value = emit
    _mats[key] = m
    return m

def empty(name, pos=(0, 0, 0), parent=None, rot=(0, 0, 0)):
    o = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    place(o, pos, rot)
    return o

def place(o, pos, rot=(0, 0, 0), scale=None):
    o.location = Vector(pos) @ C.transposed() if False else C @ Vector(pos)
    R = Euler(rot, 'XYZ').to_matrix()
    o.rotation_mode = 'XYZ'
    o.rotation_euler = (C @ R @ C.transposed()).to_euler('XYZ')
    if scale is not None:
        sx, sy, sz = scale  # game axes -> blender axes
        o.scale = (sx, sz, sy)

def _new(name, bm):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    return o

def prim(kind, size, pos=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), m=None, parent=None, name='part', bevel=0.0, rough=0.0, smooth=False):
    """kind: box(w,h,d) | sphere(r) | ico(r) | octa(r) | cone(r,h,sides) | cyl(r1,r2,h,sides) | torus(R,r) | disc(r,sides) | ring(r1,r2,sides)"""
    bm = bmesh.new()
    if kind == 'box':
        bmesh.ops.create_cube(bm, size=1.0)
        bmesh.ops.scale(bm, vec=(size[0], size[2], size[1]), verts=bm.verts)
    elif kind == 'sphere':
        bmesh.ops.create_uvsphere(bm, u_segments=14, v_segments=10, radius=size[0])
    elif kind == 'ico':
        bmesh.ops.create_icosphere(bm, subdivisions=1, radius=size[0])
    elif kind == 'octa':
        r = size[0]
        vs = [bm.verts.new(v) for v in [(r, 0, 0), (-r, 0, 0), (0, r, 0), (0, -r, 0), (0, 0, r), (0, 0, -r)]]
        for a, b, c in [(0, 2, 4), (2, 1, 4), (1, 3, 4), (3, 0, 4), (2, 0, 5), (1, 2, 5), (3, 1, 5), (0, 3, 5)]:
            bm.faces.new((vs[a], vs[b], vs[c]))
    elif kind == 'cone':
        bmesh.ops.create_cone(bm, cap_ends=True, segments=size[2] if len(size) > 2 else 8, radius1=size[0], radius2=0, depth=size[1])
    elif kind == 'cyl':
        bmesh.ops.create_cone(bm, cap_ends=True, segments=size[3] if len(size) > 3 else 10, radius1=size[1], radius2=size[0], depth=size[2])
    elif kind == 'torus':
        R, r = size[0], size[1]; segs, rs = 28, 6
        rings = []
        for i in range(segs):
            a = i / segs * math.tau; ring = []
            for j in range(rs):
                b = j / rs * math.tau
                ring.append(bm.verts.new(((R + r * math.cos(b)) * math.cos(a), (R + r * math.cos(b)) * math.sin(a), r * math.sin(b))))
            rings.append(ring)
        for i in range(segs):
            for j in range(rs):
                a, b = rings[i], rings[(i + 1) % segs]
                bm.faces.new((a[j], b[j], b[(j + 1) % rs], a[(j + 1) % rs]))
    elif kind == 'disc':
        bmesh.ops.create_circle(bm, cap_ends=True, segments=size[1] if len(size) > 1 else 6, radius=size[0])
        bmesh.ops.rotate(bm, verts=bm.verts, matrix=Matrix.Rotation(math.pi / 2, 3, 'X'))  # face game +z
    bm.normal_update()
    o = _new(name, bm)
    o.parent = parent
    place(o, pos, rot, scale)
    if m: o.data.materials.append(m)
    if rough:
        mod = o.modifiers.new('sub', 'SUBSURF'); mod.levels = 1; mod.subdivision_type = 'SIMPLE'
        tex = bpy.data.textures.new('stone', 'VORONOI'); tex.noise_scale = 0.12
        d = o.modifiers.new('chisel', 'DISPLACE'); d.texture = tex; d.strength = rough * 0.5; d.mid_level = 0.5
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL'); b.width = bevel * 1.6; b.segments = 3; b.limit_method = 'ANGLE'
    if SMOOTH and kind in ('ico', 'sphere', 'cyl', 'torus') and not name.startswith(('eye', 'mark', 'shard', 'crystal', 'tip', 'fin', 'tuft', 'ray', 'bud')):
        s2 = o.modifiers.new('soft', 'SUBSURF'); s2.levels = 2 if kind == 'ico' else 1
        for p in o.data.polygons: p.use_smooth = True
    if smooth:
        s = o.modifiers.new('smooth', 'SUBSURF'); s.levels = 1
    return o

def export(path):
    # apply modifiers and write a .glb the game can load
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True,
                              export_materials='EXPORT', export_extras=False, use_selection=False)
