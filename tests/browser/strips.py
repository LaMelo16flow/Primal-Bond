# Film strips: every hero action from the side, 8 frames in order, on a plain ground with a height grid (lines every 0.5 m). Also foot-slide numbers.
import os, base64
page.set_default_timeout(120000); await page.wait_for_timeout(6000)
js = """async (names) => {
  const M = await import('./js/models.js'), T = __pb.THREE, W = 150, H = 202, N = 8;
  const cv = document.createElement('canvas'); cv.width = W * N; cv.height = H; const r = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); r.setClearColor('#dfe6ee'); r.autoClear = false;
  const out = {}, slide = {};
  const ACT = {
    idle: { dur: 4, sp: 0 }, walk: { cyc: 'walk', sp: 1.5 }, jog: { cyc: 'run', sp: 4.6 }, run: { cyc: 'run', sp: 7.6 },
    jump: { dur: 1.0, sp: 0, pre: o => { o.jy = 0.001; o.jv = 6.4; }, step: (o, dt) => __pb.jumpStep(o, dt) },
    roll: { dur: 0.46, sp: 0, step: (o, dt, t) => __pb.rollPose(o, t) },
    swim: { dur: 1.6, sp: 2.4, swim: 1.22 }, tread: { dur: 2, sp: 0, swim: 0.2 }, ride: { dur: 1, sp: 0, pose: 'sit' }, sit: { dur: 1.2, sp: 0, pose: 'sit' }, talk: { dur: 3, sp: 0, talk: 1 },
    wave: { dur: 1.4, sp: 0, gest: 'wave' }, cheer: { dur: 1.8, sp: 0, gest: 'cheer' }, hit: { dur: 0.9, sp: 0, act: 'hit_to_body' }, fall: { dur: 2.2, sp: 0, act: 'fall' }, cast: { dur: 1.2, sp: 0, act: 'cast_a_spell' }, throw: { dur: 1.6, sp: 0, act: 'pitch_baseball' },
    s1: { dur: 0.5, sp: 0, strike: { n: 0, t: 0, dur: 0.4 } }, s2: { dur: 0.5, sp: 0, strike: { n: 1, t: 0, dur: 0.4 } }, s3: { dur: 0.75, sp: 0, strike: { n: 2, t: 0, dur: 0.6 } }, charge: { dur: 0.5, sp: 0, strike: { n: 'charge', t: 0, power: 1 } },
  };
  for (const key of names) {
    const [who, k] = key.replace('+', '').split(':'), A = ACT[k], sc = new T.Scene(); sc.add(new T.HemisphereLight('#fff', '#889', 2.2)); const d = new T.DirectionalLight('#fff', 2); d.position.set(3, 5, 4); sc.add(d);
    for (let i = 0; i <= 4; i++) { const l = new T.Mesh(new T.BoxGeometry(6, i ? 0.006 : 0.03, 0.01), new T.MeshBasicMaterial({ color: i ? '#b8c2cf' : '#5a6472' })); l.position.set(0, i * 0.5, -0.8); sc.add(l); }
    const o = { obj: M.buildHuman({ tripo: who, gender: who.startsWith('g') ? 'girl' : 'boy' }) }; sc.add(o.obj); o.obj.rotation.y = key.endsWith('+') ? 0.6 : Math.PI / 2; const ud = o.obj.userData, cam = new T.OrthographicCamera(-1.15 + (A.swim > 1 ? 0.75 : 0), 1.15 + (A.swim > 1 ? 0.75 : 0), 2.75, -0.35, 0.1, 20); cam.position.set(0, 0, 6);
    for (let i = 0; i < 50; i++) ud.anim(1 / 30, A.sp);
    ud.pose = A.pose || null; ud.talking = !!A.talk; ud.swimLean = A.swim || 0; if (A.gest) ud.gesture(A.gest, 9); if (A.act) ud.act(A.act, 9); if (A.pre) A.pre(o); if (A.strike) ud.strike = { ...A.strike, w: 0 }; if (A.talk || A.swim) for (let i = 0; i < 40; i++) ud.anim(1 / 30, A.swim ? 0 : A.sp);
    const per = A.cyc ? ud.cycleTime(A.cyc) : A.dur, n = 64, dt = per / n; r.setViewport(0, 0, W * N, H); r.setScissorTest(false); r.clear(); let S = 0, C = 0, prev = null;
    const f = [o.obj.getObjectByName('L_ToeBase'), o.obj.getObjectByName('R_ToeBase')], v = new T.Vector3();
    for (let i = 0; i < n; i++) {
      if (A.step) A.step(o, dt, i * dt); ud.anim(dt, A.swim ? 0 : A.sp);
      if (A.swim) o.obj.position.y = 1.2 - 1.62 * Math.cos(A.swim) + 0.3;
      o.obj.updateMatrixWorld(true);
      if (A.cyc) { const P = f.map(b => b.getWorldPosition(v).clone()); if (prev) { const lo = P[0].y < P[1].y ? 0 : 1; if (P[lo].y < 0.09) { S += Math.abs((P[lo].x - prev[lo].x) / dt + A.sp); C++; } } prev = P; }
      if (i % (n / N) === 0) { const c = i / (n / N); r.setViewport(c * W, 0, W, H); r.setScissor(c * W, 0, W, H); r.setScissorTest(true); r.render(sc, cam); }
    }
    if (C) slide[key] = +(S / C).toFixed(2); out[key] = cv.toDataURL('image/png');
  }
  r.dispose(); return { out, slide };
}"""
names = os.environ.get('PB_ACTS', 'boy1:idle,boy1:walk,boy1:jog,boy1:run,boy1:jump,boy1:roll,boy1:swim,boy1:tread,boy1:sit,boy1:talk,boy1:wave,boy1:cheer,boy1:hit,boy1:cast,boy1:throw,maren:walk,voss:walk,girl1:jog').split(',')
res = await page.evaluate(js, names)
for k, u in res['out'].items(): open(OUT + '/strip_' + k.replace(':', '_') + '.png', 'wb').write(base64.b64decode(u.split(',')[1]))
print('foot slide m/s against the ground', res['slide'])
from PIL import Image, ImageDraw
ims = [(k, Image.open(OUT + '/strip_' + k.replace(':', '_') + '.png').convert('RGB')) for k in names]; w, h = ims[0][1].size
sheet = Image.new('RGB', (w, h * len(ims)))
for i, (k, m) in enumerate(ims): ImageDraw.Draw(m).text((4, 3), k, fill='#a00000'); sheet.paste(m, (0, i * h))
sheet.save(OUT + '/strips.png')
