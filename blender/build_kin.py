# Build every Primal Bond Kin in Blender and export one .glb per Kin.
# Run: python3 build_kin.py <out_dir> [names...]
import sys, math
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from kinlib import reset, mat, empty, prim, export

LIN = {'dawn': '#ffd76a', 'tide': '#3fd0d8', 'forge': '#ff7a2a', 'bloom': '#7be06a', 'storm': '#8fb8ff', 'grief': '#b07aff'}
def glow(lin, k=4.0): return mat('glow_' + lin, LIN[lin], k)

def mask(parent, w, h, pos, plate, lin, tilt=0.25):
    g = empty('mask', pos, parent)
    prim('disc', (w / 2, 6), (0, 0, 0), (0, 0, 0), (1, h / w, 1), mat('stone_' + plate[1:], plate), g, 'maskplate')
    prim('cyl', (w / 2, w / 2 * 0.8, 0.04, 6), (0, 0, -0.02), (math.pi / 2, 0, 0), (1, 1, h / w), mat('stone_' + plate[1:], plate), g, 'maskrim', bevel=0.006)
    for s in (-1, 1):
        prim('box', (w * 0.28, h * 0.1, 0.03), (s * w * 0.2, h * 0.06, 0.02), (0, 0, -tilt * s), m=glow(lin, 6), parent=g, name='eye')
    prim('box', (0.012, h * 0.3, 0.02), (0, -h * 0.2, 0.02), m=glow(lin, 4), parent=g, name='mark')
    return g

def orbit(parent, n, radius, y, m, size=0.06, stretch=1.8, name='orbit'):
    o = empty(name, (0, y, 0), parent)
    for i in range(n):
        a = i / n * math.tau
        prim('octa', (size,), (math.cos(a) * radius, math.sin(i * 1.7) * 0.06, math.sin(a) * radius), scale=(1, stretch, 1), m=m, parent=o, name='shard')
    return o

def legs4(root, coords, size, m, y=0.32, kind='box'):
    for i, (x, z) in enumerate(coords):
        hip = empty(f'leg_{i}', (x, y, z), root)
        if kind == 'box':
            prim('box', size, (0, -size[1] / 2, 0), m=m, parent=hip, name='legpart', bevel=0.015)
            prim('box', (size[0] * 1.15, 0.06, size[2] * 1.3), (0, -size[1] + 0.02, 0.02), m=m, parent=hip, name='paw', bevel=0.01)
        else:
            prim('cyl', (size[0], size[0] * 0.8, size[1], 6), (0, -size[1] / 2, 0), m=m, parent=hip, name='legpart', bevel=0.01)

# ---------------------------------------------------------------- Kin
def kharnling():
    root = empty('kin'); stone, plate, bone, g = mat('stone_34303a', '#34303a'), mat('stone_4a4450', '#4a4450'), '#e8dcc8', glow('forge')
    prim('ico', (0.32,), (0, 0.5, 0), scale=(0.95, 0.85, 1.45), m=stone, parent=root, name='body', rough=0.05, bevel=0.01)
    for i in range(4):
        prim('box', (0.36 - i * 0.04, 0.06, 0.18), (0, 0.76 - i * 0.025, 0.24 - i * 0.17), (0.25, 0, 0), m=plate, parent=root, name='plate', bevel=0.02)
    for s in (-1, 1):
        for k in range(3):  # molten cracks along the flanks
            prim('box', (0.02, 0.12, 0.025), (0.285 * s, 0.48 + (k % 2) * 0.05, 0.25 - k * 0.22), (0, 0, (0.6 if k % 2 else -0.5) * s), m=g, parent=root, name='crack')
        prim('box', (0.022, 0.025, 0.6), (0.29 * s, 0.5, 0), m=g, parent=root, name='seam')
    head = empty('head', (0, 0.72, 0.48), root)
    prim('box', (0.32, 0.26, 0.3), m=stone, parent=head, name='skull', bevel=0.03, rough=0.02)
    prim('box', (0.2, 0.14, 0.22), (0, -0.05, 0.2), m=plate, parent=head, name='snout', bevel=0.03)
    mask(head, 0.3, 0.2, (0, 0.04, 0.17), bone, 'forge')
    for s in (-1, 1):
        prim('cone', (0.07, 0.26, 4), (0.12 * s, 0.21, -0.06), (0, 0, -0.3 * s), m=stone, parent=head, name='ear', bevel=0.005)
        prim('cone', (0.03, 0.12, 4), (0.15 * s, -0.12, 0.22), (math.pi, 0, 0.2 * s), m=mat('stone_e8dcc8', bone), parent=head, name='fang')
    prim('box', (0.16, 0.02, 0.02), (0, -0.12, 0.31), m=g, parent=head, name='jaw')
    legs4(root, [(-0.17, 0.28), (0.17, 0.28), (-0.17, -0.3), (0.17, -0.3)], (0.1, 0.3, 0.12), plate)
    o = orbit(root, 6, 0.3, 0.95, g, 0.045); o.location.y -= 0.32  # mane of embers around the neck
    tail = empty('tail', (0, 0.6, -0.5), root)
    for i in range(3):
        prim('octa', (0.065 - i * 0.012,), (0, i * 0.1, -i * 0.1), scale=(1, 1.6, 1), m=g if i == 2 else plate, parent=tail, name='tailpart')

def solvyrm():
    root = empty('kin'); gold, pale, g = mat('stone_efd99a', '#efd99a'), mat('stone_fff4d6', '#fff4d6'), glow('dawn')
    for i in range(7):
        r = 0.2 - i * 0.018
        seg = empty(f'seg_{i}', (0, 0.22 + max(0, 3 - i) * 0.12, 0.3 - i * 0.2), root)
        prim('ico', (r,), m=pale if i % 2 else gold, parent=seg, name='segbody', bevel=0.01)
        prim('torus', (r * 0.85, 0.012), (0, 0, -0.08), (math.pi / 2, 0, 0), m=g, parent=seg, name='band')
        for s in (-1, 1):
            prim('octa', (0.03,), (r * 0.9 * s, r * 0.5, 0), scale=(1, 2, 1), m=g, parent=seg, name='fin')
    prim('octa', (0.06,), (0, 0.22, -1.1), (math.pi / 2, 0, 0), (1, 2.4, 1), m=g, parent=root, name='tip')
    head = empty('head', (0, 0.78, 0.48), root)
    prim('ico', (0.2,), m=gold, parent=head, name='skull', bevel=0.01)
    prim('cyl', (0.22, 0.22, 0.04, 16), (0, 0.02, 0.12), (math.pi / 2, 0, 0), m=mat('stone_f6c64a', '#f6c64a'), parent=head, name='sundisc', bevel=0.008)
    for i in range(10):
        a = i / 10 * math.tau
        prim('cone', (0.03, 0.13, 3), (math.cos(a) * 0.28, math.sin(a) * 0.28 + 0.02, 0.12), (0, 0, a - math.pi / 2), m=g, parent=head, name='ray')
    mask(head, 0.24, 0.17, (0, 0.0, 0.15), '#fff4d6', 'dawn', 0.1)
    prim('torus', (0.17, 0.018), (0, 0.33, -0.02), (math.pi / 2, 0, 0), m=g, parent=head, name='halo')

def umbrisk():
    root = empty('kin'); ash, pale, g = mat('stone_3b3442', '#3b3442'), mat('stone_cfc6d6', '#cfc6d6'), glow('grief')
    prim('octa', (0.16,), (0, 0.95, 0), (math.pi / 2.4, 0, 0), (1, 2.2, 1), m=ash, parent=root, name='body', bevel=0.01)
    for i in range(3):
        prim('torus', (0.09 - i * 0.015, 0.012), (0, 0.95 - i * 0.04, -0.1 - i * 0.09), (math.pi / 2.4, 0, 0), m=g, parent=root, name='band')
    head = empty('head', (0, 1.08, 0.26), root)
    prim('ico', (0.13,), m=ash, parent=head, name='skull', bevel=0.008)
    mask(head, 0.2, 0.18, (0, 0, 0.1), '#d8d0dc', 'grief', 0.45)
    for s in (-1, 1):
        ant = empty('antenna', (0.07 * s, 0.17, 0), head, (-0.3, 0, -0.35 * s))
        prim('cone', (0.02, 0.24, 3), (0, 0.12, 0), m=pale, parent=ant, name='stalk')
        for k in range(3):
            prim('cone', (0.012, 0.08, 3), (0.02 * s, 0.06 + k * 0.06, 0.01), (0, 0, -1.2 * s), m=pale, parent=ant, name='plume')
    wingM = mat('stone_2c2634', '#2c2634'); rim = mat('stone_150f1c', '#150f1c'); spot = mat('glow_spot', '#c08aff', 3)
    for s, side in ((-1, 'L'), (1, 'R')):
        for up, sz in ((1, 1.0), (-1, 0.65)):
            w = empty(f'wing_{side}{"u" if up > 0 else "d"}', (0.06 * s, 0.98 + up * 0.04, 0), root)
            w['side'] = s
            prim('disc', (0.38 * sz, 5), (0.3 * sz * s, 0.16 * up * sz, -0.05), (0, 0, up * 0.5 * s), m=wingM, parent=w, name='wingskin')
            prim('torus', (0.36 * sz, 0.012), (0.3 * sz * s, 0.16 * up * sz, -0.048), (math.pi / 2, 0, 0), m=rim, parent=w, name='wingrim')
            prim('torus', (0.07 * sz, 0.014), (0.32 * sz * s, 0.16 * up * sz, -0.04), (math.pi / 2, 0, 0), m=spot, parent=w, name='eyespot')
            prim('sphere', (0.03 * sz,), (0.32 * sz * s, 0.16 * up * sz, -0.04), scale=(1, 1, 0.3), m=spot, parent=w, name='eyedot')
    orbit(root, 6, 0.45, 0.8, mat('stone_6a6070', '#6a6070'), 0.025, 1)

def vaelynx():
    root = empty('kin'); slate, dark, g = mat('stone_5a6272', '#5a6272'), mat('stone_3c4250', '#3c4250'), glow('storm')
    prim('ico', (0.3,), (0, 0.5, 0), scale=(0.85, 0.8, 1.5), m=slate, parent=root, name='body', rough=0.04, bevel=0.01)
    for s in (-1, 1):
        for k, (y, z, r) in enumerate([(0.55, 0.15, 0.7), (0.5, -0.05, -0.6), (0.53, -0.25, 0.5)]):  # lightning seams
            prim('box', (0.022, 0.2, 0.022), (0.25 * s, y, z), (0, 0, r * s), m=g, parent=root, name='bolt')
    head = empty('head', (0, 0.74, 0.44), root)
    prim('ico', (0.17,), m=slate, parent=head, name='skull', bevel=0.01, rough=0.015)
    mask(head, 0.24, 0.18, (0, 0, 0.13), '#2c3240', 'storm', 0.4)
    for s in (-1, 1):
        prim('cone', (0.06, 0.28, 3), (0.1 * s, 0.21, -0.02), (0, 0, -0.2 * s), m=dark, parent=head, name='ear')
        prim('octa', (0.025,), (0.12 * s, 0.38, -0.02), scale=(1, 2, 1), m=g, parent=head, name='tuft')
        prim('cone', (0.035, 0.16, 3), (0.17 * s, -0.06, -0.02), (0, 0, -1.6 * s), m=dark, parent=head, name='cheek')
    legs4(root, [(-0.15, 0.28), (0.15, 0.28), (-0.15, -0.3), (0.15, -0.3)], (0.055, 0.3), dark, kind='cyl')
    orbit(root, 4, 0.48, 0.7, mat('glow_feather', '#cfe0ff', 1.5), 0.05, 3)
    tail = empty('tail', (0, 0.6, -0.48), root)
    prim('cyl', (0.05, 0.035, 0.36, 6), (0, 0.1, -0.12), (-0.9, 0, 0), m=slate, parent=tail, name='tailbody')
    prim('octa', (0.05,), (0, 0.18, -0.26), scale=(1, 2, 1), m=g, parent=tail, name='tailtip')

def thalossk():
    root = empty('kin'); coral, stone, shellC, g = mat('stone_d9776a', '#d9776a'), mat('stone_d8d0c0', '#d8d0c0'), mat('stone_b85a58', '#b85a58'), glow('tide')
    prim('ico', (0.38,), (0, 0.5, -0.08), scale=(1.1, 0.8, 1), m=shellC, parent=root, name='shell', rough=0.06, bevel=0.01)
    prim('cyl', (0.07, 0.085, 0.38, 6), (0.1, 0.92, -0.1), (0, 0, 0.15), m=stone, parent=root, name='pillar', bevel=0.01, rough=0.01)
    prim('box', (0.2, 0.06, 0.2), (0.14, 1.12, -0.1), (0, 0, 0.3), m=stone, parent=root, name='capital', bevel=0.01)
    prim('cyl', (0.05, 0.06, 0.2, 6), (-0.16, 0.78, 0.02), (0.3, 0, -0.5), m=stone, parent=root, name='brokenpillar', bevel=0.01)
    for i in range(5):
        prim('octa', (0.05,), (math.cos(i * 1.3) * 0.32, 0.66, math.sin(i * 1.3) * 0.26 - 0.08), scale=(1, 1.7, 1), m=g, parent=root, name='crystal')
    prim('box', (0.5, 0.02, 0.02), (0, 0.42, 0.22), m=g, parent=root, name='seam')
    head = empty('head', (0, 0.36, 0.3), root)
    prim('box', (0.3, 0.14, 0.12), m=coral, parent=head, name='face', bevel=0.02)
    for s in (-1, 1):
        prim('cyl', (0.02, 0.02, 0.18, 5), (0.1 * s, 0.14, 0), m=coral, parent=head, name='stalk')
        prim('sphere', (0.035,), (0.1 * s, 0.24, 0), m=glow('tide', 6), parent=head, name='eye')
    for i, s in enumerate((-1, 1)):
        claw = empty(f'leg_{i}', (0.3 * s, 0.3, 0.32), root)
        prim('ico', (0.13 if s > 0 else 0.1,), (0, 0, 0.05), m=coral, parent=claw, name='claw', bevel=0.01)
        prim('cone', (0.05, 0.18, 4), (0.03 * s, 0.07, 0.17), (1.3, 0, 0), m=coral, parent=claw, name='pincer')
        prim('cone', (0.04, 0.14, 4), (0.03 * s, -0.04, 0.15), (1.8, 0, 0), m=coral, parent=claw, name='pincer2')
        for k in range(3):
            prim('box', (0.26, 0.04, 0.04), (0.34 * s, 0.14, -0.02 - k * 0.15), (0, 0, 0.6 * s), m=shellC, parent=root, name='walkleg', bevel=0.008)

def fawnroot():
    root = empty('kin'); bark, light, g = mat('stone_6b4a32', '#6b4a32'), mat('stone_a6805a', '#a6805a'), glow('bloom')
    prim('ico', (0.27,), (0, 0.62, 0), scale=(0.8, 0.8, 1.35), m=bark, parent=root, name='body', rough=0.05, bevel=0.01)
    for i in range(5):
        prim('octa', (0.05,), (0.08 if i % 2 else -0.08, 0.86, 0.22 - i * 0.12), scale=(1, 2, 1), m=g, parent=root, name='crystal')
    for i in range(6):  # moss and leaf tufts
        prim('ico', (0.06,), (math.cos(i) * 0.2, 0.66 + math.sin(i * 2) * 0.05, math.sin(i) * 0.3), scale=(1, 0.5, 1), m=mat('stone_4f8a3a', '#4f8a3a'), parent=root, name='moss')
    head = empty('head', (0, 0.92, 0.36), root)
    prim('ico', (0.15,), m=bark, parent=head, name='skull', bevel=0.008, rough=0.01)
    mask(head, 0.2, 0.17, (0, 0, 0.12), '#cdb48c', 'bloom', 0.15)
    for s in (-1, 1):
        prim('cone', (0.05, 0.18, 3), (0.14 * s, 0.06, -0.04), (0, 0, -1.1 * s), m=light, parent=head, name='ear')
        ant = empty('antler', (0.06 * s, 0.16, -0.02), head)
        prim('cone', (0.025, 0.24, 4), (0, 0.11, 0), (0, 0, -0.3 * s), m=g, parent=ant, name='beam')
        prim('cone', (0.02, 0.13, 4), (0.06 * s, 0.15, 0), (0, 0, -0.9 * s), m=g, parent=ant, name='tine')
        prim('cone', (0.016, 0.1, 4), (0.02 * s, 0.22, 0.02), (0.4, 0, -0.2 * s), m=g, parent=ant, name='tine2')
    legs4(root, [(-0.12, 0.22), (0.12, 0.22), (-0.12, -0.24), (0.12, -0.24)], (0.03, 0.42), light, y=0.45, kind='cyl')
    tail = empty('tail', (0, 0.72, -0.38), root)
    prim('cone', (0.06, 0.16, 4), (0, 0, 0), (-2, 0, 0), m=g, parent=tail, name='leaf')


def mossgrim():  # moss-stone bear cub
    root = empty('kin'); stone, moss, g = mat('stone_6e6a5e', '#6e6a5e'), mat('stone_4f8a3a', '#4f8a3a'), glow('bloom')
    prim('ico', (0.38,), (0, 0.55, 0), scale=(1.05, 0.9, 1.25), m=stone, parent=root, name='body', rough=0.06, bevel=0.01)
    for i in range(7):  # moss cape over the back
        prim('ico', (0.12,), (math.cos(i * 0.9) * 0.22, 0.86 - (i % 3) * 0.04, 0.2 - i * 0.08), scale=(1.2, 0.45, 1.2), m=moss, parent=root, name='moss')
    for i in range(3):
        prim('octa', (0.05,), (-0.12 + i * 0.12, 0.98, -0.05 - i * 0.1), scale=(1, 2.2, 1), m=g, parent=root, name='sprout')
    head = empty('head', (0, 0.78, 0.46), root)
    prim('ico', (0.2,), m=stone, parent=head, name='skull', bevel=0.01, rough=0.02)
    prim('box', (0.16, 0.12, 0.14), (0, -0.06, 0.16), m=mat('stone_8a8270', '#8a8270'), parent=head, name='muzzle', bevel=0.03)
    mask(head, 0.22, 0.16, (0, 0.05, 0.17), '#cfc4a8', 'bloom', 0.3)
    for s in (-1, 1):
        prim('ico', (0.06,), (0.15 * s, 0.17, -0.02), m=moss, parent=head, name='ear')
    legs4(root, [(-0.22, 0.26), (0.22, 0.26), (-0.22, -0.28), (0.22, -0.28)], (0.14, 0.3, 0.16), stone)

def gloamkit():  # mourning fox-cat
    root = empty('kin'); fur, dark, g = mat('stone_4a4458', '#4a4458'), mat('stone_2a2634', '#2a2634'), glow('grief')
    prim('ico', (0.25,), (0, 0.52, 0), scale=(0.8, 0.8, 1.45), m=fur, parent=root, name='body', bevel=0.01, rough=0.02)
    for i in range(4):  # smoke veil
        prim('octa', (0.09,), (0, 0.72 - i * 0.02, 0.15 - i * 0.14), scale=(2.2, 0.5, 1.2), m=mat('stone_6a6080', '#6a6080'), parent=root, name='veil')
    head = empty('head', (0, 0.74, 0.4), root)
    prim('ico', (0.16,), m=fur, parent=head, name='skull', bevel=0.008)
    mask(head, 0.2, 0.2, (0, 0, 0.12), '#e4dce8', 'grief', 0.5)
    for s in (-1, 1):
        prim('cone', (0.06, 0.24, 3), (0.1 * s, 0.2, -0.02), (0, 0, -0.25 * s), m=dark, parent=head, name='ear')
        prim('sphere', (0.025,), (0.1 * s, 0.33, -0.02), m=g, parent=head, name='eartip')
    legs4(root, [(-0.12, 0.24), (0.12, 0.24), (-0.12, -0.26), (0.12, -0.26)], (0.04, 0.32), dark, kind='cyl')
    tail = empty('tail', (0, 0.6, -0.4), root)
    for i in range(4):
        prim('ico', (0.08 - i * 0.012,), (0, 0.05 + i * 0.1, -0.08 - i * 0.06), m=fur if i < 3 else g, parent=tail, name='tailpart')
    for k in range(3):
        prim('sphere', (0.04,), (math.cos(k * 2.1) * 0.35, 0.9, math.sin(k * 2.1) * 0.35), m=g, parent=root, name='wisp')

def sylvara():  # the Verdant Stag, boss (about 3x a Kin)
    root = empty('kin'); bark, light, moss, g = mat('stone_5a4230', '#5a4230'), mat('stone_9a7a54', '#9a7a54'), mat('stone_3f7a3a', '#3f7a3a'), glow('bloom', 5)
    prim('ico', (0.5,), (0, 1.35, 0), scale=(0.85, 0.9, 1.6), m=bark, parent=root, name='body', rough=0.08, bevel=0.01)
    for i in range(9):
        prim('ico', (0.16,), (math.cos(i * 1.3) * 0.32, 1.72 - (i % 2) * 0.06, 0.55 - i * 0.14), scale=(1.2, 0.5, 1.2), m=moss, parent=root, name='moss')
    for i in range(6):
        prim('octa', (0.07,), ((i % 2 - 0.5) * 0.3, 1.82, 0.4 - i * 0.18), scale=(1, 2.4, 1), m=g, parent=root, name='crystal')
    neck = empty('neck', (0, 1.6, 0.65), root, (-0.5, 0, 0))
    prim('cyl', (0.16, 0.22, 0.7, 7), (0, 0.3, 0), m=bark, parent=neck, name='neckpart', rough=0.03)
    head = empty('head', (0, 2.2, 1.0), root)
    prim('ico', (0.24,), scale=(0.9, 0.9, 1.3), m=bark, parent=head, name='skull', bevel=0.01, rough=0.02)
    mask(head, 0.34, 0.3, (0, 0.04, 0.27), '#e8dcc0', 'bloom', 0.2)
    for s in (-1, 1):
        prim('cone', (0.08, 0.3, 3), (0.24 * s, 0.1, -0.05), (0, 0, -1.2 * s), m=light, parent=head, name='ear')
        ant = empty('antler', (0.12 * s, 0.22, -0.05), head)
        # a forest grows from its antlers: branching beams tipped with leaves
        prim('cone', (0.05, 1.1, 5), (0.15 * s, 0.5, 0), (0, 0, -0.35 * s), m=light, parent=ant, name='beam')
        for k, (x, y, r) in enumerate([(0.32, 0.55, -1.0), (0.22, 0.85, -0.6), (0.4, 0.95, -1.2), (0.3, 1.1, -0.2)]):
            prim('cone', (0.03, 0.45, 5), (x * s, y, 0.02 * k), (0, 0, r * s), m=light, parent=ant, name='tine')
            prim('ico', (0.13,), ((x + 0.15) * s, y + 0.2, 0.02 * k), scale=(1, 0.7, 1), m=moss if k % 2 else mat('stone_5a9a4a', '#5a9a4a'), parent=ant, name='leaves')
            prim('octa', (0.04,), ((x + 0.2) * s, y + 0.3, 0.02 * k), scale=(1, 2, 1), m=g, parent=ant, name='bud')
    legs4(root, [(-0.3, 0.55), (0.3, 0.55), (-0.3, -0.6), (0.3, -0.6)], (0.07, 1.05), light, y=1.05, kind='cyl')
    tail = empty('tail', (0, 1.45, -0.8), root)
    prim('cone', (0.1, 0.3, 5), (0, 0, 0), (-2.2, 0, 0), m=g, parent=tail, name='leaf')
    orbit(root, 8, 1.2, 1.4, g, 0.06, 2.4)

def magmaw():  # lava salamander
    root = empty('kin'); rock, crust, g = mat('stone_2e2a2c', '#2e2a2c'), mat('stone_5a3a30', '#5a3a30'), glow('forge', 5)
    for i in range(5):
        seg = empty(f'seg_{i}', (0, 0.32, 0.35 - i * 0.2), root)
        prim('ico', (0.2 - i * 0.025,), scale=(1.1, 0.75, 1.1), m=rock, parent=seg, name='segbody', rough=0.03)
        prim('box', (0.16 - i * 0.02, 0.02, 0.04), (0, 0.14 - i * 0.01, 0), m=g, parent=seg, name='crack')
        for s in (-1, 1): prim('octa', (0.04,), (0.14 * s, 0.1, 0), scale=(1, 1.6, 1), m=crust, parent=seg, name='plate')
    head = empty('head', (0, 0.36, 0.6), root)
    prim('ico', (0.17,), scale=(1.1, 0.8, 1.3), m=rock, parent=head, name='skull', rough=0.02)
    mask(head, 0.24, 0.14, (0, 0.03, 0.18), '#d8c8b0', 'forge', 0.35)
    prim('box', (0.2, 0.02, 0.02), (0, -0.07, 0.2), m=g, parent=head, name='maw')
    legs4(root, [(-0.2, 0.3), (0.2, 0.3), (-0.2, -0.25), (0.2, -0.25)], (0.06, 0.22, 0.07), crust, y=0.22)
    tail = empty('tail', (0, 0.28, -0.6), root)
    for i in range(3): prim('cone', (0.08 - i * 0.02, 0.2, 6), (0, 0, -i * 0.16), (-math.pi / 2, 0, 0), m=g if i == 2 else rock, parent=tail, name='tailpart')

def ashwisp():  # ash ghost bird
    root = empty('kin'); ash, pale, g = mat('stone_6a6470', '#6a6470'), mat('stone_d8d2da', '#d8d2da'), glow('grief')
    prim('ico', (0.18,), (0, 1.0, 0), scale=(0.85, 0.9, 1.3), m=ash, parent=root, name='body')
    head = empty('head', (0, 1.16, 0.22), root)
    prim('ico', (0.12,), m=ash, parent=head, name='skull')
    mask(head, 0.17, 0.15, (0, 0, 0.09), '#e8e2ea', 'grief', 0.4)
    prim('cone', (0.03, 0.12, 4), (0, -0.04, 0.16), (math.pi / 2, 0, 0), m=pale, parent=head, name='beak')
    for side, s in (('L', -1), ('R', 1)):
        w = empty(f'wing_{side}', (0.12 * s, 1.02, 0), root)
        for k in range(4): prim('cone', (0.06, 0.42 - k * 0.06, 4), (0.2 * s + k * 0.07 * s, 0, -k * 0.06), (0, 0, -1.3 * s), scale=(1, 1, 0.3), m=ash if k % 2 else pale, parent=w, name='feather')
    for k in range(5): prim('sphere', (0.05,), (math.sin(k) * 0.1, 0.8 - k * 0.09, -0.2 - k * 0.05), m=g, parent=root, name='embertrail')

def quartzback():  # crystal lightning beetle
    root = empty('kin'); shell, dark, g = mat('stone_4a5878', '#4a5878'), mat('stone_2a3040', '#2a3040'), glow('storm', 5)
    prim('ico', (0.32,), (0, 0.42, -0.05), scale=(1.0, 0.65, 1.25), m=shell, parent=root, name='shell')
    for i in range(6):
        prim('octa', (0.07,), ((i % 2 - 0.5) * 0.22, 0.66, 0.2 - i * 0.1), scale=(1, 2.6, 1), m=mat('glow_quartz', '#bfe0ff', 2), parent=root, name='crystal')
    prim('box', (0.02, 0.02, 0.6), (0, 0.6, -0.05), m=g, parent=root, name='seam')
    head = empty('head', (0, 0.36, 0.38), root)
    prim('ico', (0.14,), scale=(1.2, 0.8, 1), m=dark, parent=head, name='skull')
    mask(head, 0.2, 0.12, (0, 0.02, 0.11), '#c8d4e8', 'storm', 0.3)
    for s in (-1, 1): prim('cone', (0.02, 0.26, 4), (0.08 * s, 0.12, 0.08), (-0.6, 0, -0.4 * s), m=g, parent=head, name='antenna')
    for i, s in enumerate((-1, 1, -1, 1)):
        hip = empty(f'leg_{i}', (0.22 * s, 0.32, 0.18 - (i // 2) * 0.32), root)
        prim('cyl', (0.03, 0.025, 0.3, 6), (0.1 * s, -0.12, 0), (0, 0, 0.8 * s), m=dark, parent=hip, name='legpart')

def geyserpup():  # steam otter of the hot springs
    root = empty('kin'); fur, belly, g = mat('stone_6a8aa0', '#6a8aa0'), mat('stone_dfe8ee', '#dfe8ee'), glow('tide')
    prim('ico', (0.26,), (0, 0.42, 0), scale=(0.85, 0.85, 1.4), m=fur, parent=root, name='body')
    prim('ico', (0.2,), (0, 0.38, 0.12), scale=(0.75, 0.7, 1.1), m=belly, parent=root, name='belly')
    head = empty('head', (0, 0.66, 0.36), root)
    prim('ico', (0.16,), m=fur, parent=head, name='skull')
    mask(head, 0.2, 0.15, (0, 0, 0.12), '#eef4f6', 'tide', 0.15)
    for s in (-1, 1): prim('sphere', (0.04,), (0.12 * s, 0.12, 0), m=fur, parent=head, name='ear')
    legs4(root, [(-0.14, 0.24), (0.14, 0.24), (-0.14, -0.24), (0.14, -0.24)], (0.045, 0.2), fur, y=0.22, kind='cyl')
    tail = empty('tail', (0, 0.36, -0.45), root)
    prim('cone', (0.08, 0.36, 6), (0, 0, -0.12), (-math.pi / 2 - 0.3, 0, 0), m=fur, parent=tail, name='tailpart')
    orbit(root, 5, 0.35, 0.95, mat('glow_steam', '#e8f6ff', 1.2), 0.05, 1)

def solflare():  # sun beetle that stores daylight
    root = empty('kin'); gold, dark, g = mat('stone_d8a84a', '#d8a84a'), mat('stone_5a4020', '#5a4020'), glow('dawn', 5)
    prim('ico', (0.22,), (0, 0.95, 0), scale=(0.9, 0.8, 1.2), m=gold, parent=root, name='body')
    prim('sphere', (0.15,), (0, 0.9, -0.24), m=g, parent=root, name='lamp')
    head = empty('head', (0, 1.0, 0.24), root)
    prim('ico', (0.11,), m=dark, parent=head, name='skull')
    mask(head, 0.16, 0.12, (0, 0, 0.09), '#fff2c8', 'dawn', 0.2)
    for side, s in (('L', -1), ('R', 1)):
        w = empty(f'wing_{side}', (0.1 * s, 1.08, -0.02), root)
        prim('disc', (0.24, 8), (0.2 * s, 0.04, 0), (0, 0, 0.3 * s), scale=(1, 0.55, 1), m=mat('glow_wing', '#fff6d8', 1.0), parent=w, name='wingskin')
    orbit(root, 6, 0.4, 0.95, g, 0.03, 1)

def thornling():  # cactus-like survivor of the ash
    root = empty('kin'); green, dark, g = mat('stone_4a7a4a', '#4a7a4a'), mat('stone_2e4a30', '#2e4a30'), glow('bloom')
    prim('cyl', (0.17, 0.2, 0.55, 10), (0, 0.4, 0), m=green, parent=root, name='body')
    for i in range(12):
        a = i * 1.1; prim('cone', (0.02, 0.1, 4), (math.cos(a) * 0.19, 0.25 + (i % 4) * 0.12, math.sin(a) * 0.19), (math.sin(a) * 1.4, 0, -math.cos(a) * 1.4), m=mat('stone_e8e0c0', '#e8e0c0'), parent=root, name='spine')
    head = empty('head', (0, 0.78, 0.05), root)
    prim('ico', (0.15,), m=green, parent=head, name='skull')
    mask(head, 0.18, 0.14, (0, 0, 0.12), '#d8e8c8', 'bloom', 0.25)
    prim('sphere', (0.07,), (0, 0.16, 0), m=mat('stone_ff7ab0', '#ff7ab0'), parent=head, name='flower')
    for i, s in enumerate((-1, 1)):
        arm = empty(f'leg_{i}', (0.2 * s, 0.5, 0), root)
        prim('cyl', (0.06, 0.07, 0.24, 8), (0.1 * s, 0.08, 0), (0, 0, -0.9 * s), m=green, parent=arm, name='arm')
    legs4(root, [(-0.1, 0.05), (0.1, 0.05)], (0.05, 0.16), dark, y=0.16, kind='cyl')

def bastion():  # Voss's iron tortoise, Chained
    root = empty('kin'); iron, dark, g = mat('stone_5a5e6a', '#5a5e6a'), mat('stone_33363e', '#33363e'), glow('forge', 2)
    prim('ico', (0.75,), (0, 0.85, 0), scale=(1.1, 0.65, 1.3), m=iron, parent=root, name='shell', rough=0.04)
    for i in range(7):
        a = i / 7 * math.tau; prim('box', (0.3, 0.12, 0.3), (math.cos(a) * 0.5, 1.15, math.sin(a) * 0.6), (0, -a, 0), m=dark, parent=root, name='plate', bevel=0.03)
    prim('torus', (0.36, 0.06), (0, 0.85, 0.9), (math.pi / 2, 0, 0), m=mat('stone_2a2a30', '#2a2a30'), parent=root, name='chaincollar')
    head = empty('head', (0, 0.7, 1.05), root)
    prim('ico', (0.28,), scale=(1, 0.8, 1.2), m=iron, parent=head, name='skull')
    mask(head, 0.36, 0.2, (0, 0.04, 0.3), '#8a8e98', 'forge', 0.1)
    legs4(root, [(-0.6, 0.6), (0.6, 0.6), (-0.6, -0.6), (0.6, -0.6)], (0.25, 0.5, 0.3), dark, y=0.5)

def kharnox():  # the Ember Titan, boss
    root = empty('kin'); basalt, crust, g = mat('stone_2a2428', '#2a2428'), mat('stone_4a3a34', '#4a3a34'), glow('forge', 6)
    prim('ico', (0.9,), (0, 2.0, 0), scale=(1.1, 1.0, 0.8), m=basalt, parent=root, name='torso', rough=0.1)
    for i in range(8):
        a = i * 0.8; prim('box', (0.05, 0.5, 0.05), (math.cos(a) * 0.85, 2.0 + math.sin(i) * 0.4, math.sin(a) * 0.6), (0, 0, a), m=g, parent=root, name='crack')
    prim('sphere', (0.35,), (0, 2.1, 0.62), m=g, parent=root, name='core')
    head = empty('head', (0, 3.15, 0.2), root)
    prim('ico', (0.45,), scale=(1, 0.9, 1), m=basalt, parent=head, name='skull', rough=0.05)
    mask(head, 0.6, 0.4, (0, 0.05, 0.4), '#c8b8a0', 'forge', 0.3)
    for s in (-1, 1): prim('cone', (0.14, 0.9, 6), (0.38 * s, 0.45, -0.05), (0, 0, -0.5 * s), m=crust, parent=head, name='horn')
    for i, s in enumerate((-1, 1)):
        sh = empty(f'leg_{i}', (1.05 * s, 2.5, 0), root)
        prim('ico', (0.38,), (0.1 * s, -0.1, 0), m=crust, parent=sh, name='shoulder', rough=0.05)
        prim('cyl', (0.26, 0.32, 1.2, 8), (0.15 * s, -0.8, 0.1), m=basalt, parent=sh, name='arm', rough=0.05)
        prim('ico', (0.42,), (0.2 * s, -1.5, 0.15), m=crust, parent=sh, name='fist', rough=0.05)
        prim('box', (0.04, 0.6, 0.04), (0.2 * s, -0.8, 0.3), m=g, parent=sh, name='armcrack')
    for i, s in enumerate((-1, 1)):
        hp = empty(f'leg_{i + 2}', (0.45 * s, 1.2, 0), root)
        prim('cyl', (0.3, 0.35, 1.1, 8), (0, -0.55, 0), m=basalt, parent=hp, name='thigh', rough=0.05)
    orbit(root, 10, 1.6, 2.4, g, 0.08, 1.8)

ALL = {'kharnling': kharnling, 'solvyrm': solvyrm, 'umbrisk': umbrisk, 'vaelynx': vaelynx, 'thalossk': thalossk, 'fawnroot': fawnroot, 'mossgrim': mossgrim, 'gloamkit': gloamkit, 'sylvara': sylvara, 'magmaw': magmaw, 'ashwisp': ashwisp, 'quartzback': quartzback, 'geyserpup': geyserpup, 'solflare': solflare, 'thornling': thornling, 'bastion': bastion, 'kharnox': kharnox}
if __name__ == '__main__':
    out = sys.argv[1]; names = sys.argv[2:] or list(ALL)
    for n in names:
        reset()
        import kinlib; kinlib._mats.clear()
        ALL[n]()
        kinlib.paint_all()
        export(f'{out}/{n}.glb')
        print('built', n, flush=True)
