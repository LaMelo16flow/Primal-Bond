# Build Primal Bond's people in Blender: jointed anime-style bodies, hair styles and accessories.
# Materials are named by role (skin, outfit, trim, pants, shoes, hair, ...) so the game recolours them.
# Joints are empties (hips, torso, head, shoulder_L, elbow_L, hip_L, knee_L, ...) that the game animates.
# Run: python3 build_human.py <out_dir>
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import kinlib
from kinlib import reset, mat, empty, prim

def M(role, color='#ffffff', emit=0): return mat(role, color, emit)

def face(head, girl):
    """Big anime eyes, brows, nose, mouth and blush on the head joint."""
    for s in (-1, 1):
        e = empty('eye_' + ('L' if s < 0 else 'R'), (0.085 * s, -0.015, 0.175), head)
        prim('sphere', (0.058,), (0, 0, 0), scale=(0.78, 1.12, 0.32), m=M('eyewhite', '#ffffff'), parent=e, name='eyeball')
        prim('sphere', (0.045,), (0, -0.008, 0.012), scale=(0.78, 1.1, 0.3), m=M('iris', '#6a3a2a'), parent=e, name='iris')
        prim('sphere', (0.024,), (0, -0.01, 0.02), scale=(0.8, 1.1, 0.3), m=M('pupil', '#140c18'), parent=e, name='pupil')
        prim('sphere', (0.013,), (0.014 * s, 0.02, 0.026), m=M('shine', '#ffffff', 2), parent=e, name='shine')
        prim('box', (0.12, 0.016, 0.02), (0, 0.07, 0.0), (0, 0, -0.12 * s), m=M('lash', '#1a1018'), parent=e, name='lash')
        prim('box', (0.09, 0.014, 0.02), (0.005 * s, 0.115, 0.0), (0, 0, (0.1 if girl else 0.18) * s), m=M('hair', '#2a1d1a'), parent=e, name='brow')
        prim('sphere', (0.035,), (0.03 * s, -0.085, -0.004), scale=(1.4, 0.5, 0.25), m=M('blush', '#ff9aa8'), parent=e, name='blushpart')
    prim('sphere', (0.016,), (0, -0.07, 0.205), scale=(0.8, 0.7, 0.8), m=M('skin'), parent=head, name='nose')
    prim('box', (0.055, 0.012, 0.012), (0, -0.115, 0.19), m=M('mouth', '#8a3a3a'), parent=head, name='mouth')
    mo = prim('sphere', (0.03,), (0, -0.118, 0.188), scale=(1.2, 0.8, 0.4), m=M('mouthin', '#5a1a2a'), parent=head, name='mouthopen')
    for s in (-1, 1):
        prim('sphere', (0.04,), (0.2 * s, -0.01, 0), scale=(0.5, 1, 0.8), m=M('skin'), parent=head, name='ear')

def body(kind):
    girl = kind == 'girl'
    root = empty('human')
    hips = empty('hips', (0, 0.94, 0), root)
    prim('sphere', (0.16 if girl else 0.155,), (0, 0, 0), scale=(1.25 if girl else 1.15, 0.7, 0.9), m=M('pants', '#2f3550'), parent=hips, name='pelvis')
    torso = empty('torso', (0, 0.06, 0), hips)
    # chest and waist: rounded tunic
    prim('cyl', (0.17 if girl else 0.2, 0.15 if girl else 0.17, 0.36, 14), (0, 0.24, 0), scale=(1, 1, 0.72), m=M('outfit', '#e8573c'), parent=torso, name='chest')
    prim('sphere', (0.18 if girl else 0.205,), (0, 0.42, 0), scale=(1, 0.45, 0.72), m=M('outfit'), parent=torso, name='shoulders')
    prim('cyl', (0.155, 0.165, 0.08, 14), (0, 0.04, 0), scale=(1, 1, 0.75), m=M('belt', '#3a2430'), parent=torso, name='beltband')
    prim('box', (0.06, 0.05, 0.02), (0, 0.04, 0.125), m=M('metal', '#d8b04a'), parent=torso, name='buckle')
    prim('cyl', (0.075, 0.1, 0.06, 12), (0, 0.5, 0), m=M('trim', '#f2efe6'), parent=torso, name='collar')
    prim('box', (0.03, 0.26, 0.02), (0.06, 0.25, 0.128), m=M('trim'), parent=torso, name='placket')
    if girl:   # flared tunic skirt
        prim('cyl', (0.17, 0.3, 0.34, 16), (0, -0.12, 0), scale=(1, 1, 0.85), m=M('outfit'), parent=torso, name='skirt')
    else:
        prim('cyl', (0.17, 0.2, 0.12, 14), (0, -0.04, 0), scale=(1, 1, 0.8), m=M('outfit'), parent=torso, name='jackethem')
    neck = empty('neck', (0, 0.5, 0), torso)
    prim('cyl', (0.05, 0.055, 0.1, 10), (0, 0.04, 0), m=M('skin', '#f1c09a'), parent=neck, name='neckpart')
    head = empty('head', (0, 0.25, 0.01), neck)
    prim('sphere', (0.215,), (0, 0, 0), scale=(0.98, 1.04, 0.95), m=M('skin'), parent=head, name='skull')
    prim('sphere', (0.17,), (0, -0.07, 0.03), scale=(0.95, 0.85, 0.9), m=M('skin'), parent=head, name='cheeks')
    face(head, girl)
    for side, s in (('L', -1), ('R', 1)):
        sh = empty('shoulder_' + side, ((0.17 if girl else 0.2) * s, 0.43, 0), torso)
        prim('sphere', (0.07,), (0, 0, 0), m=M('outfit'), parent=sh, name='deltoid')
        prim('cyl', (0.062, 0.054, 0.26, 12), (0, -0.14, 0), m=M('outfit'), parent=sh, name='upperarm')
        el = empty('elbow_' + side, (0, -0.28, 0), sh)
        prim('sphere', (0.056,), (0, 0, 0), m=M('outfit'), parent=el, name='elbowcap')
        prim('cyl', (0.05, 0.042, 0.24, 10), (0, -0.12, 0), m=M('skin'), parent=el, name='forearm')
        prim('torus', (0.05, 0.014), (0, -0.02, 0), (0, 0, 0), m=M('trim'), parent=el, name='cuff')
        prim('sphere', (0.055,), (0, -0.27, 0.005), scale=(0.85, 1.1, 0.65), m=M('skin'), parent=el, name='hand')
        hp = empty('hip_' + side, (0.095 * s, -0.04, 0), hips)
        prim('sphere', (0.1,), (0, 0, 0), m=M('pants'), parent=hp, name='hipball')
        prim('cyl', (0.095, 0.072, 0.42, 12), (0, -0.21, 0), m=M('pants'), parent=hp, name='thigh')
        kn = empty('knee_' + side, (0, -0.42, 0), hp)
        prim('sphere', (0.074,), (0, 0, 0), m=M('pants'), parent=kn, name='kneecap')
        prim('cyl', (0.07, 0.056, 0.4, 12), (0, -0.2, 0), m=M('pants'), parent=kn, name='shin')
        prim('cyl', (0.065, 0.06, 0.16, 10), (0, -0.33, 0), m=M('shoes', '#5a3420'), parent=kn, name='boot')
        prim('sphere', (0.07,), (0, -0.42, 0.05), scale=(0.85, 0.55, 1.45), m=M('shoes'), parent=kn, name='foot')
        prim('torus', (0.064, 0.012), (0, -0.25, 0), (0, 0, 0), m=M('trim'), parent=kn, name='boottop')

def hair(style):
    root = empty('hairroot')
    H = M('hair', '#2a1d1a')
    prim('sphere', (0.232,), (0, 0.035, -0.015), scale=(1, 0.98, 1), m=H, parent=root, name='cap')   # covers the top and back of the skull
    for i in range(7):   # anime bangs over the forehead
        x = (i - 3) * 0.055
        prim('cone', (0.045, 0.17, 6), (x, 0.1 - abs(i - 3) * 0.012, 0.19 - abs(i - 3) * 0.02), (math.pi - 0.45, 0, x * 1.8), m=H, parent=root, name='bang')
    for s in (-1, 1):
        prim('cone', (0.05, 0.22, 6), (0.2 * s, -0.04, 0.06), (math.pi - 0.15, 0, 0.15 * s), m=H, parent=root, name='sidelock')
        prim('cone', (0.045, 0.18, 6), (0.16 * s, 0.0, 0.13), (math.pi - 0.3, 0, 0.35 * s), m=H, parent=root, name='sidelock2')
    for i in range(5):   # layered back of the head
        a = (i - 2) * 0.45
        prim('cone', (0.08, 0.24, 6), (math.sin(a) * 0.17, -0.06, -0.15 - math.cos(a) * 0.03), (math.pi - 0.5, a * 0.5, 0), m=H, parent=root, name='layer')
    prim('cone', (0.025, 0.16, 5), (0.02, 0.28, 0.02), (-0.6, 0, -0.5), m=H, parent=root, name='ahoge')
    if style == 'long':
        prim('sphere', (0.2,), (0, -0.22, -0.13), scale=(1.15, 1.6, 0.55), m=H, parent=root, name='back')
        for s in (-1, 1): prim('cone', (0.06, 0.4, 6), (0.18 * s, -0.25, 0.0), (math.pi, 0, 0.08 * s), m=H, parent=root, name='strand')
    elif style == 'spiky':
        for i in range(9):
            a = i / 9 * math.tau
            prim('cone', (0.07, 0.26, 5), (math.cos(a) * 0.13, 0.2, math.sin(a) * 0.13 - 0.04), (math.sin(a) * 1.0, 0, -math.cos(a) * 1.0), m=H, parent=root, name='spike')
    elif style == 'bun':
        prim('sphere', (0.11,), (0, 0.14, -0.25), m=H, parent=root, name='bun')
        prim('torus', (0.07, 0.015), (0, 0.12, -0.2), (0.6, 0, 0), m=M('metal', '#d8b04a'), parent=root, name='pin')
    else:   # short: soft layered back
        prim('sphere', (0.21,), (0, -0.05, -0.08), scale=(1.05, 0.85, 0.9), m=H, parent=root, name='back')

def accessory(name):
    root = empty('acc')
    if name == 'pack':
        prim('box', (0.3, 0.36, 0.16), (0, 0.24, -0.2), m=M('pack', '#7a5236'), parent=root, name='bag', bevel=0.03)
        prim('box', (0.32, 0.08, 0.18), (0, 0.44, -0.2), m=M('packtrim', '#5a3a22'), parent=root, name='flap', bevel=0.02)
        prim('cyl', (0.07, 0.07, 0.3, 10), (0, 0.48, -0.25), (0, 0, math.pi / 2), m=M('bedroll', '#3a6a8a'), parent=root, name='bedroll')
        prim('sphere', (0.05,), (0.18, 0.14, -0.2), m=M('lamp', '#fff2b0', 4), parent=root, name='lamp')
        for s in (-1, 1): prim('box', (0.035, 0.42, 0.02), (0.1 * s, 0.26, 0.135), m=M('packtrim'), parent=root, name='strap')
    elif name == 'cape':
        prim('cyl', (0.21, 0.32, 0.8, 16, ), (0, 0.06, -0.06), scale=(1, 1, 0.55), m=M('cape', '#2c3e8a'), parent=root, name='capebody')
        prim('box', (0.48, 0.05, 0.05), (0, 0.47, -0.12), m=M('metal', '#d8b04a'), parent=root, name='clasp')
    elif name == 'scarf':
        prim('torus', (0.13, 0.05), (0, 0.5, 0), (0, 0, 0), m=M('scarf', '#9b50ff'), parent=root, name='wrap')
        prim('box', (0.08, 0.32, 0.04), (0.09, 0.32, -0.13), (0, 0, 0.2), m=M('scarf'), parent=root, name='tail', bevel=0.015)
    elif name == 'shawl':
        prim('cyl', (0.12, 0.3, 0.3, 16), (0, 0.38, 0), scale=(1, 1, 0.8), m=M('shawl', '#6d4fa0'), parent=root, name='shawlbody')
    elif name == 'armor':
        prim('box', (0.44, 0.36, 0.32), (0, 0.28, 0), m=M('armor', '#55596b'), parent=root, name='breastplate', bevel=0.04)
        for s in (-1, 1): prim('sphere', (0.12,), (0.24 * s, 0.44, 0), scale=(1, 0.6, 1), m=M('armor'), parent=root, name='pauldron')
        prim('box', (0.1, 0.1, 0.02), (0, 0.3, 0.165), m=M('sigil', '#a8323a'), parent=root, name='sigil')
    elif name == 'helmet':
        prim('sphere', (0.25,), (0, 0.04, -0.01), scale=(1, 0.95, 1), m=M('armor', '#55596b'), parent=root, name='helm')
        prim('box', (0.34, 0.07, 0.08), (0, 0.0, 0.21), m=M('visor', '#ff3b3b', 4), parent=root, name='visor')
        prim('cone', (0.03, 0.14, 6), (0, 0.27, 0), m=M('sigil', '#a8323a'), parent=root, name='crest')
    elif name == 'glasses':
        for s in (-1, 1): prim('torus', (0.05, 0.008), (0.085 * s, -0.015, 0.2), (math.pi / 2, 0, 0), m=M('metal', '#c9a64a'), parent=root, name='lens')
        prim('box', (0.06, 0.008, 0.008), (0, -0.01, 0.2), m=M('metal'), parent=root, name='bridge')

def export(path):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_apply=True, export_yup=True, export_materials='EXPORT', export_vertex_color='ACTIVE', export_all_vertex_colors=True)

if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    jobs = [('body_boy', lambda: body('boy')), ('body_girl', lambda: body('girl'))]
    jobs += [('hair_' + s, (lambda s=s: hair(s))) for s in ('short', 'long', 'spiky', 'bun')]
    jobs += [('acc_' + a, (lambda a=a: accessory(a))) for a in ('pack', 'cape', 'scarf', 'shawl', 'armor', 'helmet', 'glasses')]
    for name, fn in jobs:
        reset(); kinlib._mats.clear(); fn(); kinlib.paint_all(0.5, shade_only=True); export(f'{out}/{name}.glb'); print('built', name, flush=True)
