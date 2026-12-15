// Primal Bond — Brinehollow and the Drowned Coast
import * as THREE from 'three';
import { toon, inked } from './models.js';
import { thornHeight, buildThornwood, inThornwood, TW_PLACES } from './thornwood.js';
export { inThornwood, TW_PLACES };

function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

export function height(x, z) {
  if (inThornwood(z)) return thornHeight(x, z);
  let h = Math.sin(x * 0.06) * Math.cos(z * 0.05) * 0.8 + Math.sin(x * 0.13 + 1.3) * Math.sin(z * 0.11) * 0.35 + 0.75;
  if (z < -30) h += (-30 - z) * 0.12;                // northern cliffs
  if (z > 27) h -= (z - 27) * 0.1;                  // beach slopes down to the sea
  const r = Math.hypot(x, z * 0.9);
  h -= smooth(58, 72, r) * 5;                        // island edge
  const v = Math.hypot(x, z);
  h = THREE.MathUtils.lerp(h, 0.7, 1 - smooth(10, 20, v)); // flat village square
  const lh = Math.hypot(x + 30, z - 22);
  h = THREE.MathUtils.lerp(h, 1.9, 1 - smooth(5, 9, lh));   // lighthouse knoll
  return h;
}
export const WATER_Y = -0.35;
export function walkable(x, z) { return height(x, z) > WATER_Y + 0.15; }

export const PLACES = {
  start: { x: -27, z: 18 },          // outside the lighthouse
  maren: { x: -26.5, z: 20.5 },
  beachHollow: { x: 6, z: 31 },
  odo: { x: 9, z: 24 },
  pip: { x: 4, z: -6 },
  scout: { x: 2, z: -38 },
  northGate: { x: 0, z: -44 },
  // Primal Shards hidden around the coast
  shards: [{ x: -40, z: 4 }, { x: 40, z: -10 }, { x: 24, z: 33 }, { x: -18, z: -30 }, { x: 18, z: -26 }, { x: -44, z: -16 }, { x: 0, z: 14 }, { x: -8, z: 33 }],
};

// Spawn zones for wild Kin
export const ZONES = [
  { species: 'vaelynx', x: 32, z: 4, r: 11, levels: [3, 5], max: 2 },
  { species: 'thalossk', x: 16, z: 31, r: 7, levels: [3, 5], max: 2, needsFlag: 'hollowDone' },
  { species: 'fawnroot', x: -38, z: -8, r: 9, levels: [4, 6], max: 2 },
  // the Thornwood
  { species: 'mossgrim', x: -26, z: -420, r: 10, levels: [8, 11], max: 2, needsFlag: 'twOpen' },
  { species: 'gloamkit', x: 26, z: -430, r: 10, levels: [8, 11], max: 2, needsFlag: 'twOpen' },
  { species: 'fawnroot', x: -20, z: -362, r: 8, levels: [7, 9], max: 1, needsFlag: 'twOpen' },
];

export function buildWorld(scene) {
  const colliders = [];
  const updaters = [];

  scene.background = new THREE.Color('#f4b98a');
  scene.fog = new THREE.Fog('#f4c896', 55, 170);

  // sky dome with sunset gradient
  const skyGeo = new THREE.SphereGeometry(300, 24, 12);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec3 vp; void main(){ float h = vp.y; vec3 top = vec3(0.22,0.32,0.62); vec3 mid = vec3(0.98,0.74,0.46); vec3 low = vec3(1.0,0.9,0.66); vec3 c = h>0.15 ? mix(mid, top, smoothstep(0.15,0.7,h)) : mix(low, mid, smoothstep(-0.05,0.15,h)); gl_FragColor = vec4(c,1.0); }',
  });
  const sky = new THREE.Mesh(skyGeo, skyMat); scene.add(sky);

  // lights
  scene.add(new THREE.HemisphereLight(0xffe6d0, 0x4a3a6a, 1.4));
  const sun = new THREE.DirectionalLight(0xffd2a0, 2.2);
  sun.position.set(-30, 40, 30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 120;
  sun.shadow.bias = -0.0015;
  scene.add(sun); scene.add(sun.target);
  const rim = new THREE.DirectionalLight(0x9fc8ff, 0.7); rim.position.set(30, 20, -40); scene.add(rim); // cool back light outlines shapes

  // ground
  const size = 170, seg = 110;
  const gg = new THREE.PlaneGeometry(size, size, seg, seg);
  gg.rotateX(-Math.PI / 2);
  const pos = gg.attributes.position;
  const colors = [];
  const sand = new THREE.Color('#f3d9a2'), grass = new THREE.Color('#7cc35a'), grass2 = new THREE.Color('#5aa84a'), cliff = new THREE.Color('#a98e72'), dirt = new THREE.Color('#c9a36e');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const h = height(x, z);
    pos.setY(i, h);
    let c = grass.clone().lerp(grass2, (Math.sin(x * 0.3) * Math.cos(z * 0.27) + 1) * 0.3);
    if (h < 0.75 || z > 28) c = sand.clone().lerp(c, smooth(0.0, 0.6, h) * (z > 28 ? 0.15 : 1));
    if (z < -32) c.lerp(cliff, smooth(-32, -40, z));
    // dirt paths: village to beach, to lighthouse, to north
    const dPath = Math.min(Math.abs(x - 3) + Math.max(0, -z - 45) + Math.max(0, z - 30), Math.abs(z - x * -0.7) * 0.8 + (x > 0 || x < -28 ? 99 : 0), Math.abs(x) + (z > -8 || z < -46 ? 99 : 0));
    if (dPath < 1.6 && z < 28) c.lerp(dirt, 0.7);
    colors.push(c.r, c.g, c.b);
  }
  gg.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon('#fff').gradientMap }));
  ground.receiveShadow = true;
  scene.add(ground);

  // sea
  const waterMat = new THREE.MeshToonMaterial({ color: '#3fa0d8', transparent: true, opacity: 0.88, gradientMap: toon('#fff').gradientMap });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 1, 1), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.y = WATER_Y; scene.add(water);
  // foam ring at the shoreline
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 });
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), foamMat);
  foam.rotation.x = -Math.PI / 2; foam.position.y = WATER_Y - 0.05; scene.add(foam);
  updaters.push((dt, t) => { water.position.y = WATER_Y + Math.sin(t * 0.8) * 0.05; foamMat.opacity = 0.35 + Math.sin(t * 0.8) * 0.15; });

  const ground_y = (x, z) => height(x, z);

  // trees
  const trunkM = toon('#7a5236'), leafA = toon('#3f9a4a'), leafB = toon('#5cb84f'), leafC = toon('#2f7d44');
  function tree(x, z, kind, s = 1) {
    const g = new THREE.Group();
    const tr = inked(new THREE.CylinderGeometry(0.18, 0.25, 1.6, 6), trunkM); tr.position.y = 0.8; g.add(tr);
    if (kind === 0) {
      for (let i = 0; i < 3; i++) { const c = inked(new THREE.ConeGeometry(1.3 - i * 0.3, 1.5, 7), i % 2 ? leafA : leafC); c.position.y = 1.9 + i * 0.8; g.add(c); }
    } else {
      const b = inked(new THREE.IcosahedronGeometry(1.3, 0), leafB); b.position.y = 2.4; g.add(b);
      const b2 = inked(new THREE.IcosahedronGeometry(0.9, 0), leafA); b2.position.set(0.6, 2.0, 0.3); g.add(b2);
    }
    g.position.set(x, ground_y(x, z) - 0.1, z); g.scale.setScalar(s); g.rotation.y = Math.random() * 6;
    scene.add(g); colliders.push({ x, z, r: 0.6 * s });
  }
  function palm(x, z) {
    const g = new THREE.Group();
    for (let i = 0; i < 5; i++) { const seg = inked(new THREE.CylinderGeometry(0.16, 0.2, 0.7, 6), trunkM); seg.position.set(i * 0.12, 0.35 + i * 0.65, 0); seg.rotation.z = -0.12; g.add(seg); }
    for (let i = 0; i < 6; i++) {
      const leaf = inked(new THREE.BoxGeometry(2.2, 0.05, 0.45), leafB); const a = (i / 6) * Math.PI * 2;
      leaf.position.set(0.6 + Math.cos(a) * 0.9, 3.4, Math.sin(a) * 0.9); leaf.rotation.set(0, -a, -0.35); g.add(leaf);
    }
    g.position.set(x, ground_y(x, z) - 0.1, z); scene.add(g); colliders.push({ x, z, r: 0.4 });
  }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2, r = 22 + rnd() * 34;
    const x = Math.cos(a) * r, z = Math.sin(a) * r * 1.0;
    if (z > 26 || height(x, z) < 0.6) continue;
    if (Math.hypot(x - 32, z - 4) < 9 || Math.hypot(x + 38, z + 8) < 7 || Math.hypot(x + 30, z - 22) < 9) continue;
    if (Math.abs(x) < 3 && z < -8) continue; // north path
    tree(x, z, rnd() < 0.55 ? 0 : 1, 0.8 + rnd() * 0.6);
  }
  [[-14, 26], [18, 27], [26, 24], [-6, 29], [30, 20]].forEach(([x, z]) => palm(x, z));

  // rocks
  const rockM = toon('#9a8f86');
  function rock(x, z, s) {
    const r = inked(new THREE.DodecahedronGeometry(s, 0), rockM);
    r.position.set(x, ground_y(x, z) + s * 0.4, z); r.rotation.set(rnd() * 3, rnd() * 3, 0); r.scale.y = 0.7;
    scene.add(r); colliders.push({ x, z, r: s * 0.9 });
  }
  for (let i = 0; i < 10; i++) rock(-38 + rnd() * 10 - 5, -8 + rnd() * 12 - 6, 0.5 + rnd() * 0.9);
  for (let i = 0; i < 8; i++) rock(rnd() * 60 - 30, 30 + rnd() * 8, 0.4 + rnd() * 0.6);
  // boulders blocking the north path (opens in v0.2)
  const gateRocks = [];
  for (let i = -3; i <= 3; i++) { rock(i * 1.6, -45 + Math.abs(i) * 0.3, 1.3); gateRocks.push({ mesh: scene.children[scene.children.length - 1], col: colliders[colliders.length - 1] }); }

  // houses
  const wallM = toon('#f6ead2'), roofs = [toon('#d1493f'), toon('#3d6fc4'), toon('#3f9a6a'), toon('#c98a2a')], doorM = toon('#6a4026'), winM = toon('#ffe08a', 0xffb040, 0.8);
  function house(x, z, rot, i) {
    const g = new THREE.Group();
    const w = inked(new THREE.BoxGeometry(4, 2.6, 3.6), wallM); w.position.y = 1.3; g.add(w);
    const roof = inked(new THREE.ConeGeometry(3.4, 1.8, 4), roofs[i % 4]); roof.position.y = 3.5; roof.rotation.y = Math.PI / 4; roof.scale.z = 0.95; g.add(roof);
    const d = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.1), doorM); d.position.set(0, 0.8, 1.82); g.add(d);
    for (const s of [-1, 1]) { const wn = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.1), winM); wn.position.set(1.25 * s, 1.6, 1.82); g.add(wn); }
    const ch = inked(new THREE.BoxGeometry(0.5, 1.2, 0.5), toon('#9a8f86')); ch.position.set(1.1, 4, -0.6); g.add(ch);
    g.position.set(x, ground_y(x, z), z); g.rotation.y = rot; scene.add(g);
    colliders.push({ x, z, r: 2.7 });
  }
  [[-9, -8, 0.3], [9, -9, -0.3], [-13, 4, 1.3], [13, 3, -1.3], [-6, 11, 2.6], [8, 12, -2.7]].forEach((h, i) => house(h[0], h[1], h[2], i));

  // village well + bell
  const well = inked(new THREE.CylinderGeometry(1, 1.1, 0.9, 12), toon('#9a8f86')); well.position.set(0, ground_y(0, 0) + 0.45, 0); scene.add(well);
  colliders.push({ x: 0, z: 0, r: 1.3 });
  const bellPost = new THREE.Group();
  for (const s of [-1, 1]) { const p = inked(new THREE.CylinderGeometry(0.1, 0.1, 3, 6), trunkM); p.position.set(0.8 * s, 1.5, 0); bellPost.add(p); }
  const beam = inked(new THREE.BoxGeometry(1.9, 0.2, 0.2), trunkM); beam.position.y = 3; bellPost.add(beam);
  const bell = inked(new THREE.CylinderGeometry(0.2, 0.45, 0.6, 10), toon('#d9a441')); bell.position.y = 2.55; bellPost.add(bell);
  bellPost.position.set(5, ground_y(5, 5), 5); scene.add(bellPost); colliders.push({ x: 5, z: 5, r: 0.9 });

  // lighthouse
  const lh = new THREE.Group();
  const stripes = [toon('#f6f2ea'), toon('#d1493f')];
  for (let i = 0; i < 5; i++) { const s = inked(new THREE.CylinderGeometry(1.7 - i * 0.18, 1.85 - i * 0.18, 2, 14), stripes[i % 2]); s.position.y = 1 + i * 2; lh.add(s); }
  const deck = inked(new THREE.CylinderGeometry(1.4, 1.4, 0.25, 14), toon('#3a3a44')); deck.position.y = 10.1; lh.add(deck);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 1.2, 10), toon('#fff6c8', 0xffd860, 1.5)); lamp.position.y = 10.8; lh.add(lamp);
  const cap = inked(new THREE.ConeGeometry(1.1, 1, 10), toon('#d1493f')); cap.position.y = 11.9; lh.add(cap);
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.18, depthWrite: false });
  const beamC = new THREE.Mesh(new THREE.ConeGeometry(3, 26, 16, 1, true), beamM);
  beamC.rotation.z = Math.PI / 2; beamC.position.x = 13; const beamPivot = new THREE.Group(); beamPivot.position.y = 10.8; beamPivot.add(beamC); lh.add(beamPivot);
  const lhDoor = new THREE.Mesh(new THREE.BoxGeometry(1, 1.7, 0.1), doorM); lhDoor.position.set(0, 0.85, 1.83); lh.add(lhDoor);
  lh.position.set(-30, ground_y(-30, 22) - 0.1, 22); lh.rotation.y = 0.5; scene.add(lh);
  colliders.push({ x: -30, z: 22, r: 2.2 });
  updaters.push(dt => { beamPivot.rotation.y += dt * 0.6; });

  // tall grass in spawn zones (instanced = cheap)
  const bladeGeo = new THREE.ConeGeometry(0.12, 0.9, 3); bladeGeo.translate(0, 0.45, 0);
  const bladeM = toon('#3f8f3a');
  for (const zn of ZONES) {
    if (zn.species === 'thalossk') continue;
    const n = 380;
    const im = new THREE.InstancedMesh(bladeGeo, zn.species === 'fawnroot' ? toon('#2f7a6a') : bladeM, n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * zn.r;
      const x = zn.x + Math.cos(a) * r, z = zn.z + Math.sin(a) * r;
      e.set((rnd() - 0.5) * 0.4, rnd() * 6, (rnd() - 0.5) * 0.4); q.setFromEuler(e);
      const s = 0.7 + rnd() * 0.7;
      m.compose(new THREE.Vector3(x, height(x, z) - 0.05, z), q, new THREE.Vector3(s, s, s));
      im.setMatrixAt(i, m);
    }
    scene.add(im);
  }

  // drifting light motes in the cove
  const motes = new THREE.Group(); const moteM = new THREE.MeshBasicMaterial({ color: 0xfff3a0 });
  for (let i = 0; i < 25; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), moteM); m.userData.o = rnd() * 6; motes.add(m); }
  scene.add(motes);
  updaters.push((dt, t) => motes.children.forEach((m, i) => m.position.set(-38 + Math.sin(t * 0.3 + m.userData.o * 3) * 8, height(-38, -8) + 1 + Math.sin(t + m.userData.o) * 0.6, -8 + Math.cos(t * 0.25 + m.userData.o * 2) * 8)));


  // ---------- epic fantasy: ruins, a fallen Primal, floating crystals ----------
  const ruinM = toon('#d8ccb4'), ruinDark = toon('#a89a80'), runeM = toon('#9fe8ff', 0x5fd0ff, 1.2);
  function pillar(x, z, h, broken) {
    const g = new THREE.Group();
    const base = inked(new THREE.BoxGeometry(1.1, 0.35, 1.1), ruinDark); base.position.y = 0.17; g.add(base);
    const col = inked(new THREE.CylinderGeometry(0.38, 0.42, h, 8), ruinM); col.position.y = 0.35 + h / 2; g.add(col);
    const rune = new THREE.Mesh(new THREE.BoxGeometry(0.06, h * 0.5, 0.02), runeM); rune.position.set(0, 0.35 + h * 0.45, 0.41); g.add(rune);
    if (!broken) { const cap = inked(new THREE.BoxGeometry(1, 0.3, 1), ruinDark); cap.position.y = 0.35 + h + 0.15; g.add(cap); }
    else { const chunk = inked(new THREE.DodecahedronGeometry(0.45, 0), ruinM); chunk.position.set(0.9, 0.3, 0.4); g.add(chunk); }
    g.position.set(x, height(x, z) - 0.05, z); g.rotation.y = rnd() * 6; if (broken) g.rotation.z = (rnd() - 0.5) * 0.15;
    scene.add(g); colliders.push({ x, z, r: 0.7 });
  }
  function arch(x, z, rot) {
    const g = new THREE.Group();
    for (const s of [-1, 1]) { const c = inked(new THREE.BoxGeometry(0.8, 5, 0.8), ruinM); c.position.set(2 * s, 2.5, 0); g.add(c); }
    const top = inked(new THREE.BoxGeometry(5.4, 0.7, 1), ruinDark); top.position.y = 5.3; g.add(top);
    const key = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 0), runeM); key.position.y = 5.3; key.position.z = 0.55; g.add(key);
    g.position.set(x, height(x, z) - 0.1, z); g.rotation.y = rot; scene.add(g);
    colliders.push({ x: x + Math.cos(rot) * 2, z: z - Math.sin(rot) * 2, r: 0.7 }, { x: x - Math.cos(rot) * 2, z: z + Math.sin(rot) * 2, r: 0.7 });
  }
  arch(0, -36, 0);                 // the gate of the north path
  arch(-34, -4, 1.2);              // the cove ruins
  arch(30, 14, -0.6);              // meadow ruins
  [[-36, -12, 3, 1], [-30, 2, 4, 0], [-42, 0, 2.2, 1], [26, 10, 3.5, 0], [36, 16, 2.5, 1], [-6, -34, 4, 0], [6, -34, 4, 0], [-20, 20, 2, 1], [14, -16, 3, 1]].forEach(([x, z, h, b]) => pillar(x, z, h, b));

  // A fallen Primal: giant bones rising from the sea, east of the island
  const bone = toon('#efe6d2'), boneDark = toon('#c9bda2');
  const fallen = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const rib = inked(new THREE.TorusGeometry(9 - Math.abs(i - 3) * 0.9, 0.7, 6, 18, Math.PI * 0.9), i % 2 ? bone : boneDark);
    rib.position.set(0, -1, i * 5 - 15); rib.rotation.z = 0.08; fallen.add(rib);
  }
  const spine = inked(new THREE.CylinderGeometry(0.9, 0.9, 40, 8), boneDark); spine.rotation.x = Math.PI / 2; spine.position.set(0, 7.5, 0); fallen.add(spine);
  const skull = inked(new THREE.DodecahedronGeometry(5, 0), bone); skull.position.set(0, 4, 24); skull.scale.set(1, 0.8, 1.4); fallen.add(skull);
  for (const sd of [-1, 1]) { const horn = inked(new THREE.ConeGeometry(1.4, 14, 6), boneDark); horn.position.set(4 * sd, 12, 22); horn.rotation.set(-0.5, 0, -0.5 * sd); fallen.add(horn); }
  const eyeGlow = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), toon('#9fe8ff', 0x5fd0ff, 2)); eyeGlow.position.set(0, 4.5, 31); fallen.add(eyeGlow);
  fallen.position.set(110, WATER_Y, 5); fallen.rotation.y = -0.5; scene.add(fallen);

  // Floating crystal islands in the sky
  const skyCrystals = [];
  const crysM = toon('#cfe9ff', 0x7fc8ff, 0.8), rockM2 = toon('#8f8276');
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const r = inked(new THREE.DodecahedronGeometry(2 + rnd() * 2, 0), rockM2); r.scale.y = 0.6; g.add(r);
    const tip = inked(new THREE.ConeGeometry(1.5, 4, 5), rockM2); tip.rotation.x = Math.PI; tip.position.y = -2.6; g.add(tip);
    for (let k = 0; k < 3; k++) { const c = inked(new THREE.OctahedronGeometry(0.6 + rnd() * 0.6, 0), crysM); c.scale.y = 2.2; c.position.set((rnd() - 0.5) * 2.5, 1.8, (rnd() - 0.5) * 2.5); g.add(c); }
    const a = (i / 9) * Math.PI * 2, d = 75 + rnd() * 40;
    g.position.set(Math.cos(a) * d, 28 + rnd() * 22, Math.sin(a) * d); g.userData.base = g.position.y; g.userData.o = rnd() * 6;
    scene.add(g); skyCrystals.push(g);
  }
  updaters.push((dt, t) => skyCrystals.forEach(g => { g.position.y = g.userData.base + Math.sin(t * 0.3 + g.userData.o) * 1.2; g.rotation.y += dt * 0.03; }));

  const tw = buildThornwood(scene, colliders, updaters);
  const coastFog = { color: new THREE.Color('#f4c896'), near: 55, far: 170 }, twFog = { color: new THREE.Color('#3e5a58'), near: 18, far: 85 };
  return {
    colliders, sun, tw,
    openGate() { gateRocks.forEach(g => { scene.remove(g.mesh); const i = colliders.indexOf(g.col); if (i >= 0) colliders.splice(i, 1); }); gateRocks.length = 0; },
    update(dt, t, focus) {
      updaters.forEach(u => u(dt, t));
      sky.position.set(focus.x, 0, focus.z);
      const f = inThornwood(focus.z) ? twFog : coastFog, k = Math.min(1, dt * 2);
      scene.fog.color.lerp(f.color, k); scene.fog.near += (f.near - scene.fog.near) * k; scene.fog.far += (f.far - scene.fog.far) * k;
      sun.position.set(focus.x - 30, 40, focus.z + 30);
      sun.target.position.set(focus.x, 0, focus.z);
    },
  };
}

export function resolveCollisions(p, radius, colliders) {
  for (const c of colliders) {
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), min = c.r + radius;
    if (d < min && d > 0.0001) { p.x = c.x + (dx / d) * min; p.z = c.z + (dz / d) * min; }
  }
}
