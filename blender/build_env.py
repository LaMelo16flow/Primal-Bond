# Build Primal Bond's environment pieces in Blender (painterly: smooth shapes, baked colour gradients).
# Run: python3 build_env.py <out_dir> [names...]
import sys, math, random
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, Matrix
import kinlib
from kinlib import reset, mat, empty, prim, place, export

def hexrgb(h): return [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]

def paint(o, base, top=None, light=1.25, dark=0.62, jitter=0.07, seed=1):
    """Bake a painterly colour into vertex colours: darker at the bottom, lighter at the top, slight noise."""
    rnd = random.Random(seed)
    me = o.data
    b, t = hexrgb(base), hexrgb(top or base)
    zs = [v.co.z for v in me.vertices]; z0, z1 = min(zs), max(zs); span = max(1e-4, z1 - z0)
    if 'Col' not in me.color_attributes: me.color_attributes.new('Col', 'BYTE_COLOR', 'CORNER')
    col = me.color_attributes['Col']
    vj = [rnd.uniform(-jitter, jitter) for _ in me.vertices]
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index; k = (me.vertices[vi].co.z - z0) / span
            m = dark + (light - dark) * k + vj[vi]
            c = [min(1, (b[i] * (1 - k) + t[i] * k) * m) for i in range(3)]
            lin = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
            col.data[li].color = (*lin, 1)
    if not o.data.materials: o.data.materials.append(mat('paint', '#ffffff'))
    return o

def blob(r, pos, parent, base, top, seed, squash=1.0, bumps=0.18, name='leaves'):
    o = prim('ico', (r,), pos, scale=(1, squash, 1), parent=parent, name=name)
    me = o.data
    rnd = random.Random(seed)
    # subdivide and push vertices for a soft, lumpy, painted canopy
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2, use_grid_fill=True)
    for v in bm.verts:
        n = v.co.normalized(); v.co = n * r * (1 + rnd.uniform(-bumps, bumps) * 0.5)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    paint(o, base, top, seed=seed)
    return o

def smooth(o, levels=1):
    m = o.modifiers.new('smooth', 'SUBSURF'); m.levels = levels
    for p in o.data.polygons: p.use_smooth = True
    return o

def prism(w, h, d, pos, parent, base, name='roof', overhang=0.25):
    bm = bmesh.new()
    W, D = w / 2 + overhang, d / 2 + overhang
    # blender coords: x, y(back), z(up)
    vs = [bm.verts.new(v) for v in [(-W, -D, 0), (W, -D, 0), (W, D, 0), (-W, D, 0), (-W, 0, h), (W, 0, h)]]
    for f in [(0, 1, 5, 4), (2, 3, 4, 5), (0, 4, 3), (1, 2, 5), (0, 3, 2, 1)]: bm.faces.new([vs[i] for i in f])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.parent = parent; place(o, pos)
    bv = o.modifiers.new('b', 'BEVEL'); bv.width = 0.06; bv.segments = 2
    return paint(o, base, light=1.15, dark=0.8)

GLOW = lambda c, k=4: mat('glow_' + c[1:], c, k)

# ---------------------------------------------------------------- vegetation
def oak(v=0):
    rnd = random.Random(10 + v); root = empty('env')
    leaf = [('#3f7a3a', '#9fd06a'), ('#4a8a3e', '#c8e07a'), ('#8a6a2a', '#f0c050')][v % 3]
    trunk = prim('cyl', (0.22, 0.36, 2.6, 10), (0, 1.3, 0), parent=root, name='trunk'); paint(trunk, '#4a3424', '#7a5a3c'); smooth(trunk)
    for i in range(3):
        a = i * 2.1 + rnd.random()
        br = prim('cyl', (0.06, 0.12, 1.3, 7), (math.cos(a) * 0.35, 2.4, math.sin(a) * 0.35), (math.sin(a) * 0.7, 0, -math.cos(a) * 0.7), parent=root, name='branch'); paint(br, '#4a3424', '#6a4a30')
    for i in range(7):
        a = i * 1.3 + rnd.random(); d = 0.4 + rnd.random() * 0.9
        blob(0.9 + rnd.random() * 0.5, (math.cos(a) * d, 3.2 + rnd.random() * 1.2, math.sin(a) * d), root, *leaf, seed=v * 20 + i, squash=0.85)

def pine(v=0):
    root = empty('env')
    trunk = prim('cyl', (0.12, 0.22, 2.4, 8), (0, 1.2, 0), parent=root, name='trunk'); paint(trunk, '#3a2a1e', '#5a4230')
    for i in range(5):
        c = prim('cone', (1.5 - i * 0.26, 1.5, 10), (0, 1.6 + i * 0.78, 0), parent=root, name='needles'); smooth(c)
        paint(c, '#1f4a3a', '#5a9a6a', seed=v * 9 + i)

def palm(v=0):
    root = empty('env'); rnd = random.Random(30 + v)
    for i in range(7):
        s = prim('cyl', (0.15 - i * 0.008, 0.18 - i * 0.008, 0.62, 8), (i * 0.09, 0.3 + i * 0.58, 0), (0, 0, -0.1 - i * 0.02), parent=root, name='trunk')
        paint(s, '#6a4a30', '#a07a50', seed=i)
    for i in range(8):
        a = i / 8 * math.tau
        fr = prim('cone', (0.35, 2.6, 4), (0.6 + math.cos(a) * 1.0, 4.0, math.sin(a) * 1.0), (0, -a, -1.2), scale=(1, 1, 0.18), parent=root, name='frond')
        paint(fr, '#2f7a3a', '#8fd06a', seed=i)
    for i in range(3): prim('sphere', (0.12,), (0.6 + math.cos(i * 2) * 0.15, 3.8, math.sin(i * 2) * 0.15), m=mat('stone_6a4a2a', '#6a4a2a'), parent=root, name='coconut')

def giant(v=0):
    root = empty('env'); rnd = random.Random(50 + v)
    trunk = prim('cyl', (0.8, 1.4, 12, 12), (0, 6, 0), parent=root, name='trunk'); paint(trunk, '#3a2a20', '#6a5040'); smooth(trunk)
    for i in range(6):
        a = i / 6 * math.tau + rnd.random() * 0.4
        r = prim('cone', (0.55, 3.2, 8), (math.cos(a) * 1.4, 0.9, math.sin(a) * 1.4), (math.sin(a) * 1.0, 0, -math.cos(a) * 1.0), parent=root, name='root'); paint(r, '#3a2a20', '#5a4232'); smooth(r)
    for i in range(3):
        moss = blob(0.5, (math.cos(i * 2) * 0.9, 2 + i * 2.5, math.sin(i * 2) * 0.9), root, '#2f5a3a', '#5a9a5a', seed=i + 90, squash=0.5)
    cols = [('#1f4a4a', '#4a9a7a'), ('#3a2a5a', '#8a6ac0'), ('#2a5a3a', '#7ac07a')]
    for i in range(9):
        a = i * 1.1 + rnd.random(); d = 1 + rnd.random() * 2.2
        blob(2.2 + rnd.random() * 1.0, (math.cos(a) * d, 11.5 + rnd.random() * 3, math.sin(a) * d), root, *cols[(i + v) % 3], seed=i + v * 30, squash=0.75)

def bush(v=0):
    root = empty('env'); rnd = random.Random(70 + v)
    for i in range(4):
        a = i * 1.7; blob(0.5 + rnd.random() * 0.25, (math.cos(a) * 0.35, 0.4, math.sin(a) * 0.35), root, '#2f6a3a', '#8ac86a', seed=i + v * 7, squash=0.8)
    fc = ['#ff8ab0', '#ffe070', '#ffffff', '#b08aff'][v % 4]
    for i in range(7):
        a = rnd.random() * math.tau; prim('ico', (0.07,), (math.cos(a) * 0.55, 0.55 + rnd.random() * 0.35, math.sin(a) * 0.55), m=mat('stone_' + fc[1:], fc), parent=root, name='flower')

def rock(v=0):
    root = empty('env'); rnd = random.Random(80 + v)
    o = prim('ico', (1.0,), (0, 0.45, 0), scale=(1.2, 0.75, 1), parent=root, name='rock')
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2, use_grid_fill=True)
    for vv in bm.verts:
        n = vv.co.normalized(); vv.co = n * (1 + rnd.uniform(-0.14, 0.14))
        if vv.co.z < -0.3: vv.co.z = -0.3
    bm.to_mesh(o.data); bm.free()
    for p in o.data.polygons: p.use_smooth = True
    paint(o, '#7a7068', '#6a9a5a' if v % 2 == 0 else '#b8ac9a', light=1.2, dark=0.6, seed=v)

# ---------------------------------------------------------------- buildings
def cottage(v=0):
    root = empty('env')
    roofc = ['#b8483a', '#3a6aa8', '#4a8a5a'][v % 3]
    base = prim('box', (4.2, 0.6, 3.8), (0, 0.3, 0), parent=root, name='base', bevel=0.08); paint(base, '#6a6258', '#9a9080')
    floors = 2 if v == 1 else 1
    for f in range(floors):
        wall = prim('box', (4.0 - f * 0.2, 2.2, 3.6 - f * 0.2), (0, 1.7 + f * 2.2, 0), parent=root, name='wall', bevel=0.04); paint(wall, '#e8d8b8', '#fff4dc', light=1.05, dark=0.85)
        for x in (-1.95 + f * 0.1, 1.95 - f * 0.1):  # timber frame
            prim('box', (0.16, 2.2, 0.16), (x, 1.7 + f * 2.2, 1.82 - f * 0.1), m=mat('stone_5a3a24', '#5a3a24'), parent=root, name='beam')
        prim('box', (4.1 - f * 0.2, 0.16, 0.16), (0, 2.75 + f * 2.2, 1.82 - f * 0.1), m=mat('stone_5a3a24', '#5a3a24'), parent=root, name='beam')
        for s in (-1, 1):
            prim('box', (0.75, 0.75, 0.08), (1.1 * s, 1.85 + f * 2.2, 1.83 - f * 0.1), m=GLOW('#ffd88a', 2.5), parent=root, name='window')
            prim('box', (0.9, 0.08, 0.2), (1.1 * s, 1.45 + f * 2.2, 1.9 - f * 0.1), m=mat('stone_5a3a24', '#5a3a24'), parent=root, name='sill')
            for k in range(3): prim('ico', (0.09,), (1.1 * s - 0.25 + k * 0.25, 1.55 + f * 2.2, 1.95 - f * 0.1), m=mat('stone_ff8ab0', '#ff8ab0' if k % 2 else '#ffe070'), parent=root, name='flower')
    prim('box', (0.9, 1.6, 0.1), (0, 1.4, 1.85), m=mat('stone_6a4026', '#6a4026'), parent=root, name='door', bevel=0.03)
    prism(4.0 - (floors - 1) * 0.2, 1.9, 3.6, (0, 0.6 + floors * 2.2, 0), root, roofc)
    ch = prim('box', (0.5, 1.6, 0.5), (1.2, 0.6 + floors * 2.2 + 1.2, -0.6), parent=root, name='chimney', bevel=0.04); paint(ch, '#6a6258', '#9a9080')

def lighthouse(v=0):
    root = empty('env')
    for i in range(6):
        c = '#f6f0e4' if i % 2 == 0 else '#c8463a'
        s = prim('cyl', (1.6 - i * 0.16, 1.75 - i * 0.16, 1.8, 20), (0, 0.9 + i * 1.8, 0), parent=root, name='tower'); paint(s, c, light=1.1, dark=0.82, seed=i)
    prim('cyl', (1.35, 1.35, 0.2, 20), (0, 10.9, 0), m=mat('stone_3a3a44', '#3a3a44'), parent=root, name='gallery', bevel=0.02)
    for i in range(16):
        a = i / 16 * math.tau; prim('cyl', (0.03, 0.03, 0.6, 5), (math.cos(a) * 1.3, 11.3, math.sin(a) * 1.3), m=mat('stone_3a3a44', '#3a3a44'), parent=root, name='rail')
    prim('torus', (1.3, 0.035), (0, 11.6, 0), (math.pi / 2, 0, 0), m=mat('stone_3a3a44', '#3a3a44'), parent=root, name='railtop')
    prim('cyl', (0.75, 0.75, 1.3, 12), (0, 11.65, 0), m=GLOW('#fff6c8', 6), parent=root, name='lamp')
    cap = prim('cone', (1.05, 1.1, 16), (0, 12.85, 0), parent=root, name='cap'); paint(cap, '#a8362e', '#d8564a'); smooth(cap)
    prim('box', (1.0, 1.8, 0.15), (0, 0.9, 1.72), m=mat('stone_6a4026', '#6a4026'), parent=root, name='door', bevel=0.03)

def ruin_pillar(v=0):
    root = empty('env'); h = [3.6, 2.4, 4.4][v % 3]
    b = prim('box', (1.2, 0.4, 1.2), (0, 0.2, 0), parent=root, name='base', bevel=0.06); paint(b, '#9a8e76', '#c8bca0')
    c = prim('cyl', (0.4, 0.46, h, 14), (0, 0.4 + h / 2, 0), parent=root, name='column', bevel=0.02); paint(c, '#b8ac90', '#e8dcc0', seed=v); smooth(c)
    for k in range(5): prim('box', (0.04, h * 0.8, 0.04), (math.cos(k * 1.25) * 0.44, 0.4 + h / 2, math.sin(k * 1.25) * 0.44), m=mat('stone_a89c80', '#a89c80'), parent=root, name='flute')
    prim('box', (0.06, h * 0.45, 0.03), (0, 0.4 + h * 0.5, 0.47), m=GLOW('#9fe8ff', 3), parent=root, name='rune')
    if v % 3 != 1:
        cap = prim('box', (1.1, 0.32, 1.1), (0, 0.56 + h, 0), parent=root, name='capital', bevel=0.06); paint(cap, '#9a8e76', '#c8bca0')
    for i in range(3): blob(0.25, (0.4 * math.cos(i * 2), 0.3 + i * 0.6, 0.4 * math.sin(i * 2)), root, '#3f6a3a', '#7aa85a', seed=i + v, squash=0.5, name='moss')

def ruin_arch(v=0):
    root = empty('env')
    for s in (-1, 1):
        c = prim('box', (0.9, 5.2, 0.9), (2.2 * s, 2.6, 0), parent=root, name='leg', bevel=0.08); paint(c, '#b8ac90', '#e8dcc0', seed=s + 3)
    for i in range(9):  # curved top made of blocks
        a = math.pi * i / 8; prim('box', (0.7, 0.5, 0.95), (math.cos(a) * 2.2, 5.2 + math.sin(a) * 1.2, 0), (0, 0, a - math.pi / 2), parent=root, name='voussoir', bevel=0.05)
    for o in [x for x in bpy.data.objects if x.name.startswith('voussoir')]: paint(o, '#a89c80', '#d8ccb0')
    prim('octa', (0.4,), (0, 6.4, 0.5), scale=(1, 1.5, 1), m=GLOW('#9fe8ff', 4), parent=root, name='keystone')
    for i in range(4): blob(0.3, (2.2 * (1 if i % 2 else -1), 1 + i, 0.45), root, '#3f6a3a', '#7aa85a', seed=i, squash=0.5, name='moss')

def fence(v=0):
    root = empty('env')
    for x in (-1.2, 0, 1.2):
        p = prim('box', (0.14, 1.1, 0.14), (x, 0.55, 0), parent=root, name='post', bevel=0.02); paint(p, '#6a4a30', '#9a7a50')
    for y in (0.45, 0.85):
        r = prim('box', (2.6, 0.1, 0.08), (0, y, 0), parent=root, name='rail', bevel=0.015); paint(r, '#7a5a3a', '#a8865a')

def lamp(v=0):
    root = empty('env')
    p = prim('cyl', (0.06, 0.1, 2.6, 8), (0, 1.3, 0), parent=root, name='post'); paint(p, '#2a2a34', '#4a4a58')
    prim('box', (0.6, 0.06, 0.06), (0.25, 2.55, 0), m=mat('stone_2a2a34', '#2a2a34'), parent=root, name='arm')
    prim('cyl', (0.16, 0.12, 0.32, 6), (0.5, 2.35, 0), m=GLOW('#ffd88a', 5), parent=root, name='lantern')
    prim('cone', (0.2, 0.16, 6), (0.5, 2.6, 0), m=mat('stone_2a2a34', '#2a2a34'), parent=root, name='hood')

def dock(v=0):
    root = empty('env')
    for i in range(10):
        pl = prim('box', (0.55, 0.12, 3.0), (-2.5 + i * 0.56, 0.6, 0), parent=root, name='plank', bevel=0.02); paint(pl, '#7a5a3a', '#a8865a', seed=i, jitter=0.12)
    for x in (-2.6, 2.6):
        for z in (-1.4, 1.4):
            po = prim('cyl', (0.12, 0.14, 2.2, 8), (x, -0.3, z), parent=root, name='pile'); paint(po, '#4a3424', '#6a4a30')

def boat(v=0):
    root = empty('env')
    hull = prim('sphere', (1.0,), (0, 0.35, 0), scale=(0.7, 0.35, 1.6), parent=root, name='hull'); paint(hull, '#6a4026', '#c8463a' if v % 2 == 0 else '#3a6aa8', light=1.1, dark=0.6)
    inner = prim('box', (1.0, 0.08, 2.4), (0, 0.55, 0), parent=root, name='deck', bevel=0.02); paint(inner, '#a8865a', '#c8a678')
    if v % 2 == 0:
        mast = prim('cyl', (0.05, 0.06, 2.4, 6), (0, 1.7, 0.3), parent=root, name='mast'); paint(mast, '#6a4a30')
        sail = prim('cone', (0.9, 1.8, 3), (0, 1.9, -0.1), scale=(1, 1, 0.05), parent=root, name='sail'); paint(sail, '#f0e6d0', '#fffaf0', light=1.05, dark=0.85)

def standing_stone(v=0):
    root = empty('env'); h = 4 + v
    o = prim('box', (1.2, h, 0.8), (0, h / 2, 0), parent=root, name='stone', bevel=0.15); paint(o, '#6a6a60', '#a8a490', seed=v); smooth(o)
    prim('box', (0.1, h * 0.35, 0.05), (0, h * 0.55, 0.42), m=GLOW('#9fff9a', 3), parent=root, name='rune')
    blob(0.35, (0.2, h - 0.2, 0), root, '#3f6a3a', '#7aa85a', seed=v, squash=0.4, name='moss')

def well(v=0):
    root = empty('env')
    w = prim('cyl', (1.0, 1.1, 0.9, 16), (0, 0.45, 0), parent=root, name='wall', bevel=0.04); paint(w, '#7a7068', '#a8a090')
    prim('cyl', (0.85, 0.85, 0.1, 16), (0, 0.6, 0), m=mat('stone_2a5a7a', '#2a5a7a'), parent=root, name='water')
    for s in (-1, 1):
        p = prim('box', (0.14, 1.9, 0.14), (0.9 * s, 1.35, 0), parent=root, name='post'); paint(p, '#5a3a24', '#7a5a3a')
    roof = prism(2.0, 0.7, 1.4, (0, 2.3, 0), root, '#b8483a', overhang=0.15)

def mushrooms(v=0):
    root = empty('env'); rnd = random.Random(v)
    col = ['#7fe0ff', '#c08aff', '#9fff9a'][v % 3]
    for i in range(5):
        a = rnd.random() * math.tau; d = rnd.random() * 0.5; s = 0.5 + rnd.random() * 0.8
        st = prim('cyl', (0.05 * s, 0.08 * s, 0.6 * s, 8), (math.cos(a) * d, 0.3 * s, math.sin(a) * d), parent=root, name='stem'); paint(st, '#d8d0c0', '#f4ece0')
        prim('sphere', (0.25 * s,), (math.cos(a) * d, 0.6 * s, math.sin(a) * d), scale=(1, 0.55, 1), m=GLOW(col, 2.5), parent=root, name='cap')

# ---------------------------------------------------------------- Ashveil Wastes
def obsidian(v=0):
    root = empty('env'); rnd = random.Random(200 + v)
    for i in range(4):
        h = 2 + rnd.random() * 4; a = rnd.random() * math.tau
        o = prim('cone', (0.5 + rnd.random() * 0.4, h, 5), (math.cos(a) * 0.6, h / 2, math.sin(a) * 0.6), (rnd.uniform(-0.2, 0.2), rnd.random(), rnd.uniform(-0.2, 0.2)), parent=root, name='spire')
        paint(o, '#1a1620', '#5a4a70', light=1.4, dark=0.7, seed=i)
    prim('box', (0.05, 1.2, 0.05), (0.3, 1.0, 0.45), m=GLOW('#ff6a20', 4), parent=root, name='vein')

def lavarock(v=0):
    root = empty('env'); rnd = random.Random(220 + v)
    o = prim('ico', (1.0,), (0, 0.4, 0), scale=(1.3, 0.6, 1.1), parent=root, name='rock')
    bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=2, use_grid_fill=True)
    for vv in bm.verts:
        n = vv.co.normalized(); vv.co = n * (1 + rnd.uniform(-0.18, 0.18))
        if vv.co.z < -0.25: vv.co.z = -0.25
    bm.to_mesh(o.data); bm.free()
    paint(o, '#2a2426', '#5a4a44', light=1.3, dark=0.6, seed=v)
    for k in range(3): prim('box', (0.05, 0.05, 0.6 + rnd.random() * 0.4), (rnd.uniform(-0.5, 0.5), 0.75, rnd.uniform(-0.4, 0.4)), (0, rnd.random() * 3, 0), m=GLOW('#ff6a20', 4), parent=root, name='crack')

def deadtree(v=0):
    root = empty('env'); rnd = random.Random(240 + v)
    t = prim('cyl', (0.12, 0.26, 3.2, 8), (0, 1.6, 0), (0, 0, rnd.uniform(-0.1, 0.1)), parent=root, name='trunk'); paint(t, '#1e1a1a', '#4a3e3a')
    for i in range(5):
        a = rnd.random() * math.tau; b = prim('cyl', (0.03, 0.07, 1.4, 6), (math.cos(a) * 0.35, 2.4 + i * 0.25, math.sin(a) * 0.35), (math.sin(a) * 0.9, 0, -math.cos(a) * 0.9), parent=root, name='branch'); paint(b, '#1e1a1a', '#3a302c')

def anvil(v=0):  # ruins of Kharnox's great forge
    root = empty('env')
    b = prim('box', (2.4, 1.0, 1.4), (0, 0.5, 0), parent=root, name='base', bevel=0.1); paint(b, '#3a3434', '#6a5e58')
    t = prim('box', (3.6, 0.6, 1.2), (0.3, 1.3, 0), parent=root, name='top', bevel=0.08); paint(t, '#2e2a2c', '#5a504c')
    prim('cone', (0.6, 1.4, 4), (2.3, 1.3, 0), (0, 0, -math.pi / 2), scale=(1, 1, 0.8), parent=root, name='horn')
    for o in [x for x in bpy.data.objects if x.name.startswith('horn')]: paint(o, '#2e2a2c', '#5a504c')
    prim('box', (2.8, 0.05, 0.05), (0.3, 1.62, 0.5), m=GLOW('#ff8a30', 3), parent=root, name='rune')

def brazier(v=0):
    root = empty('env')
    p = prim('cyl', (0.1, 0.14, 1.4, 8), (0, 0.7, 0), parent=root, name='post'); paint(p, '#2a2a30', '#4a4a54')
    bowl = prim('cyl', (0.45, 0.25, 0.3, 12), (0, 1.5, 0), parent=root, name='bowl'); paint(bowl, '#3a3a44', '#6a6a74')
    prim('cone', (0.3, 0.7, 7), (0, 1.95, 0), m=GLOW('#ffa040', 6), parent=root, name='fire')

def wall(v=0):  # Covenant palisade wall with iron spikes
    root = empty('env')
    for i in range(7):
        x = -2.4 + i * 0.8; po = prim('cyl', (0.17, 0.2, 3.2, 8), (x, 1.6, 0), parent=root, name='log'); paint(po, '#3a2e26', '#6a5a4a', seed=i)
        prim('cone', (0.18, 0.5, 8), (x, 3.45, 0), m=mat('stone_55596b', '#55596b'), parent=root, name='spike')
    for y in (1.0, 2.4): prim('box', (5.8, 0.14, 0.1), (0, y, 0.22), m=mat('stone_33363e', '#33363e'), parent=root, name='band')
    prim('box', (1.0, 1.4, 0.04), (0, 2.0, 0.26), m=mat('stone_a8323a', '#a8323a'), parent=root, name='banner')

def tent(v=0):
    root = empty('env')
    t = prim('cone', (2.2, 2.4, 6), (0, 1.2, 0), parent=root, name='tent'); paint(t, '#5a5e68', '#8a8e98', light=1.1, dark=0.75)
    prim('cyl', (0.05, 0.05, 3, 6), (0, 1.5, 0), m=mat('stone_3a2e26', '#3a2e26'), parent=root, name='pole')
    prim('box', (0.5, 0.35, 0.02), (0, 2.8, 0.05), m=mat('stone_a8323a', '#a8323a'), parent=root, name='flag')

ALL = {
    'oak0': lambda: oak(0), 'oak1': lambda: oak(1), 'oak2': lambda: oak(2), 'pine0': lambda: pine(0), 'palm0': lambda: palm(0),
    'giant0': lambda: giant(0), 'giant1': lambda: giant(1), 'bush0': lambda: bush(0), 'bush1': lambda: bush(1), 'bush2': lambda: bush(2),
    'rock0': lambda: rock(0), 'rock1': lambda: rock(1), 'cottage0': lambda: cottage(0), 'cottage1': lambda: cottage(1), 'cottage2': lambda: cottage(2),
    'lighthouse': lighthouse, 'pillar0': lambda: ruin_pillar(0), 'pillar1': lambda: ruin_pillar(1), 'pillar2': lambda: ruin_pillar(2),
    'arch': ruin_arch, 'fence': fence, 'lamp': lamp, 'dock': dock, 'boat0': lambda: boat(0), 'boat1': lambda: boat(1),
    'stone0': lambda: standing_stone(0), 'stone1': lambda: standing_stone(1), 'well': well,
    'obsidian0': lambda: obsidian(0), 'obsidian1': lambda: obsidian(1), 'lavarock0': lambda: lavarock(0), 'lavarock1': lambda: lavarock(1),
    'deadtree0': lambda: deadtree(0), 'deadtree1': lambda: deadtree(1), 'anvil': anvil, 'brazier': brazier, 'cwall': wall, 'tent': tent,
    'shroom0': lambda: mushrooms(0), 'shroom1': lambda: mushrooms(1), 'shroom2': lambda: mushrooms(2),
}

def export_env(path):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True,
                              export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=True)

if __name__ == '__main__':
    out = sys.argv[1]; names = sys.argv[2:] or list(ALL)
    for n in names:
        reset(); kinlib._mats.clear()
        ALL[n]()
        export_env(f'{out}/{n}.glb')
        print('built', n, flush=True)
