# Film strips of the Kin from the side: PB_KIN=species,species PB_ACTS=idle,walk,run,melee,dash,proj,area,hit. 8 frames in order. Prints how far planted feet slide.
import os, base64
page.set_default_timeout(200000); await page.wait_for_timeout(9000)
js = """async ([kins, acts]) => {
  const M = await import('./js/models.js'), T = __pb.THREE, W = 170, H = 170, N = 8, cv = document.createElement('canvas'); cv.width = W * N; cv.height = H * acts.length;
  const r = new T.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true }); r.setClearColor('#dfe6ee'); r.autoClear = false; const out = {}, facts = {};
  for (const k of kins) { r.setScissorTest(false); r.setViewport(0, 0, cv.width, cv.height); r.clear();
    acts.forEach((act, row) => { const sc = new T.Scene(); sc.add(new T.HemisphereLight('#fff', '#889', 2.2)); const d = new T.DirectionalLight('#fff', 2); d.position.set(3, 5, 4); sc.add(d);
      const o = M.buildKin(k); sc.add(o); const b = new T.Box3().setFromObject(o), s = b.getSize(new T.Vector3()), R = Math.max(s.x, s.y, s.z) * 0.95; o.rotation.y = Math.PI / 2 - 0.35;
      const g = new T.Mesh(new T.BoxGeometry(R * 4, 0.01, 0.01), new T.MeshBasicMaterial({ color: '#5a6472' })); g.position.z = -R; sc.add(g);
      const cam = new T.OrthographicCamera(-R, R, R * 1.55, -R * 0.45, 0.1, 50); cam.position.set(0, 1, 12); cam.lookAt(0, 1, 0); cam.position.y = 0; cam.lookAt(0, 0, 0); const sp = { walk: 1.6, run: 6.5 }[act] || 0, dur = { idle: 5, walk: 1.2, run: 0.8, hit: 0.6 }[act] || 0.8, pre = { melee: 0.25, dash: 0.2, proj: 0.25, area: 0.42 }[act] || 0.25;
      for (let i = 0; i < 45; i++) o.userData.anim(1 / 30, sp, 0); if (act === 'hit') o.userData.recoil = 0.22;
      const n = 48, dt = dur / n; let P = null; o.traverse(c => { if (c.userData.parts && !P) P = c.userData.parts; }); if (P && P.M) facts[k] = { stride: +P.M.stride.toFixed(2), run: +P.M.runStride.toFixed(2), hit: +P.M.hit.toFixed(2), scale: +o.scale.x.toFixed(2) };
      for (let i = 0; i < n; i++) { const t = i * dt; if (/melee|dash|proj|area/.test(act)) o.userData.atk = { kind: act, side: 1, p: t < pre ? t / pre - 1 : Math.min(1, (t - pre) / (dur - pre)) }; o.userData.anim(dt, sp, 0); o.updateMatrixWorld(true);
        if (i % 6 === 0) { const c = i / 6; r.setViewport(c * W, H * (acts.length - 1 - row), W, H); r.setScissor(c * W, H * (acts.length - 1 - row), W, H); r.setScissorTest(true); r.clearDepth(); r.render(sc, cam); } } });
    out[k] = cv.toDataURL('image/jpeg', 0.9); }
  r.dispose(); return { out, facts };
}"""
res = await page.evaluate(js, [os.environ.get('PB_KIN', 'kharnling,vaelynx,gloamkit,solvyrm').split(','), os.environ.get('PB_ACTS', 'idle,walk,run,melee,dash,proj,area,hit').split(',')])
for k, u in res['out'].items(): open(OUT + '/kin_' + k + '.jpg', 'wb').write(base64.b64decode(u.split(',')[1]))
print(res['facts'])
