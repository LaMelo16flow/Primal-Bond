// Primal Bond — the Thornwood: Sylvara's forest, north of Brinehollow (its own area, reached through the north gate)
import * as THREE from 'three';
import { toon, inked, envObj, seat, slopeTint, solidRadius, groundTexture, propColliders, groundFx } from './models.js';
import { height } from './world.js';
import { grassField, flowerField } from './world.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const TW_Z = -400;                 // the Thornwood's centre
export const inThornwood = z => z < -250 && z > -650;

export const TW_PLACES = {
  entrance: { x: 0, z: -350 },
  exit: { x: 0, z: -41 },                 // back on the coast, just inside the north gate
  camp: { x: 24, z: -382 },
  soldier: { x: 20, z: -378 },
  cage: { x: 28, z: -386 },
  corin: { x: -14, z: -372 },
  tavi: { x: -30, z: -414 },
  shrine: { x: 0, z: -452 },
  shards: [{ x: -38, z: -398 }, { x: 40, z: -420 }, { x: -10, z: -440 }],
};

export const streamX = z => -18 + Math.sin(z * 0.045) * 9 + Math.sin(z * 0.11) * 3;

export function thornHeight(x, z) {
  const lz = z - TW_Z;
  let h = 1.2 + Math.sin(x * 0.08) * Math.cos(lz * 0.07) * 1.1 + Math.sin(x * 0.17 + 2) * Math.sin(lz * 0.13) * 0.4;
  const r = Math.hypot(x, lz * 0.85);
  h += smooth(54, 68, r) * 0.7;                                                   // the forest runs on into the open country around it
  const flat = (cx, cz, r0, r1, to) => { h = THREE.MathUtils.lerp(h, to, 1 - smooth(r0, r1, Math.hypot(x - cx, z - cz))); };
  flat(TW_PLACES.shrine.x, TW_PLACES.shrine.z, 11, 16, 1.6);
  flat(TW_PLACES.camp.x, TW_PLACES.camp.z, 8, 13, 1.3);
  flat(0, -345, 5, 10, 1.2);
  // the roads in from the coast (south) and on to the Ashveil (north)
  if (Math.abs(lz) > 40) h = THREE.MathUtils.lerp(h, 1.2, (1 - smooth(10, 22, Math.abs(x))) * smooth(40, 56, Math.abs(lz)));
  if (Math.abs(x) > 40) h = THREE.MathUtils.lerp(h, 1.2, (1 - smooth(10, 22, Math.abs(lz))) * smooth(40, 56, Math.abs(x)));   // roads west and east
  return h;
}

export function buildThornwood(scene, colliders, updaters) {
  let seed = 41; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const H = thornHeight;

  // ground
  const size = 160, seg = 100;
  const gg = new THREE.PlaneGeometry(size, size, seg, seg); gg.rotateX(-Math.PI / 2);
  const pos = gg.attributes.position, cols = [];
  const moss = new THREE.Color('#3f6e3c'), moss2 = new THREE.Color('#2e5a3e'), violet = new THREE.Color('#4a3e66'), path = new THREE.Color('#6b5a44');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) + TW_Z;
    pos.setY(i, H(x, z));
    const c = moss.clone().lerp(moss2, (Math.sin(x * 0.2) * Math.cos(z * 0.23) + 1) * 0.5);
    c.lerp(violet, smooth(0.3, 1, Math.sin(x * 0.05 + z * 0.04)) * 0.45);
    if (Math.abs(x - Math.sin(z * 0.06) * 4) < 1.8 && z > -450) c.lerp(path, 0.7);
    cols.push(c.r, c.g, c.b);
  }
  gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); gg.computeVertexNormals(); slopeTint(gg, '#5a5048');
  const ground = new THREE.Mesh(gg, groundFx(new THREE.MeshToonMaterial({ vertexColors: true, map: groundTexture('moss', 160), gradientMap: toon('#fff').gradientMap })));
  ground.position.z = TW_Z; ground.receiveShadow = true; scene.add(ground);

  const put = (name, x, z, rot = 0, scale = 1, colR = 0) => { const o = envObj(name, x, H(x, z) - 0.1, z, rot, scale); if (!o) return null; seat(o, height); o.userData.static = true; scene.add(o); const cr = colR || (/bush|grass|flower/.test(name) ? 0 : 0.45);   // every solid prop blocks you, not just the big ones
    if (cr) { const cs = propColliders(name, o, solidRadius(name, o, cr * scale)), c = cs[0];
      if (/giant|oak|pine/.test(name)) { const b = new THREE.Box3().setFromObject(o); c.camR = 0.32 * Math.min(b.max.x - b.min.x, b.max.z - b.min.z); }
      colliders.push(...cs); } return o; };
  const clear = (x, z) => Math.hypot(x - TW_PLACES.shrine.x, z - TW_PLACES.shrine.z) < 16 || Math.hypot(x - TW_PLACES.camp.x, z - TW_PLACES.camp.z) < 12 || Math.abs(x - Math.sin(z * 0.06) * 4) < 4.5 || Math.hypot(x, z + 345) < 10 || Math.abs(streamX(z) - x) < 3;

  // giant ancient trees, bushes and glowing mushroom clusters (Blender pieces)
  for (let i = 0; i < 80; i++) {
    const a = rnd() * Math.PI * 2, r = 8 + rnd() * 52, x = Math.cos(a) * r, z = TW_Z + Math.sin(a) * r / 0.85;
    if (clear(x, z) || H(x, z) < 0) continue;
    put('giant' + (i % 2), x, z, rnd() * 6, 0.65 + rnd() * 0.5, 1.3);
    if (rnd() < 0.6) put('bush' + (i % 3), x + (rnd() - 0.5) * 5, z + (rnd() - 0.5) * 5, rnd() * 6, 1 + rnd() * 0.6);
  }
  for (let i = 0; i < 45; i++) { const x = (rnd() - 0.5) * 100, z = TW_Z + (rnd() - 0.5) * 110; if (H(x, z) < 0.3 || Math.abs(x - Math.sin(z * 0.06) * 4) < 2.5) continue; put('shroom' + (i % 3), x, z, rnd() * 6, 0.7 + rnd() * 0.8); }
  for (let i = 0; i < 14; i++) { const x = (rnd() - 0.5) * 90, z = TW_Z + (rnd() - 0.5) * 100; if (clear(x, z)) continue; put('rock' + (i % 2), x, z, rnd() * 6, 0.6 + rnd() * 0.8, 0.9); }

  // a stream winding through the forest, with a log bridge where the path crosses
  const pts = []; for (let z = -338; z >= -470; z -= 4) pts.push(new THREE.Vector3(streamX(z), 0, z));
  const curve = new THREE.CatmullRomCurve3(pts);
  const sg = new THREE.BufferGeometry(), sp = [], suv = [], sidx = [];
  const N = 90; for (let i = 0; i <= N; i++) {
    const p = curve.getPoint(i / N), tng = curve.getTangent(i / N), nx = -tng.z, nz = tng.x, w = 1.6;
    for (const s of [-1, 1]) { const x = p.x + nx * w * s, z = p.z + nz * w * s; sp.push(x, H(x, z) * 0 + H(p.x, p.z) - 0.12, z); suv.push(s < 0 ? 0 : 1, i / N * 30); }
    if (i < N) { const k = i * 2; sidx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(suv, 2)); sg.setIndex(sidx); sg.computeVertexNormals();
  const streamMat = new THREE.ShaderMaterial({ transparent: true, uniforms: { time: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float time; varying vec2 vUv; void main(){ float e = smoothstep(0.0,0.2,vUv.x)*smoothstep(1.0,0.8,vUv.x); float f = sin(vUv.y*6.0 - time*3.0 + sin(vUv.x*9.0))*0.5+0.5; vec3 c = mix(vec3(0.2,0.55,0.6), vec3(0.6,0.95,0.9), f*0.35 + (1.0-e)*0.6); gl_FragColor = vec4(c, 0.85*e + 0.1); }' });
  const stream = new THREE.Mesh(sg, streamMat); scene.add(stream);
  updaters.push((dt, t) => (streamMat.uniforms.time.value = t));
  // flatten the stream bed visually with dark stones along its banks
  for (let i = 0; i < 40; i++) { const p = curve.getPoint(rnd()), s = rnd() < 0.5 ? -1 : 1; const o = put('rock' + (i % 2), p.x + s * (1.8 + rnd()), p.z, rnd() * 6, 0.25 + rnd() * 0.25); }
  const bz = -396, bx = streamX(bz);
  const logM = toon('#6a4a30');
  for (let i = 0; i < 2; i++) { const log = inked(new THREE.CylinderGeometry(0.35, 0.35, 5, 10), logM); log.rotation.z = Math.PI / 2; log.position.set(bx, H(bx, bz) + 0.35, bz - 0.4 + i * 0.75); scene.add(log); }

  // shafts of light through the canopy
  // soft light: fades at the sides (where the tube turns away from you), at the ground and at the top, so no hard edges show
  const rayM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { o: { value: 0.1 } },
    vertexShader: 'varying vec3 vN, vP; varying float vY; void main(){ vY = uv.y; vN = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform float o; varying vec3 vN, vP; varying float vY; void main(){ float e = abs(dot(normalize(vN), normalize(vP))); float near = smoothstep(3.0, 10.0, length(vP)); gl_FragColor = vec4(vec3(1.0, 0.93, 0.72), o * e * e * near * smoothstep(0.0, 0.45, vY) * smoothstep(1.0, 0.7, vY)); }' });
  const rays = [];
  for (let i = 0; i < 16; i++) {
    const x = (rnd() - 0.5) * 80, z = TW_Z + (rnd() - 0.5) * 90;
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 2.6, 26, 10, 1, true), rayM); r.position.set(x, H(x, z) + 12, z); r.rotation.set(0.35, 0, 0.25); scene.add(r); rays.push(r);
  }
  updaters.push((dt, t) => (rayM.uniforms.o.value = 0.13 + Math.sin(t * 0.5) * 0.03));

  // forest grass: darker, taller, blue-green
  const pick = () => { const x = (Math.random() - 0.5) * 110, z = TW_Z + (Math.random() - 0.5) * 120, h = H(x, z); if (h < 0.3 || Math.hypot(x - TW_PLACES.shrine.x, z - TW_PLACES.shrine.z) < 13 || Math.hypot(x - TW_PLACES.camp.x, z - TW_PLACES.camp.z) < 9 || Math.abs(x - Math.sin(z * 0.06) * 4) < 1.6 || Math.abs(streamX(z) - x) < 2.2) return null; return [x, h, z]; };
  const gt = grassField(scene, 38000, pick, ['#1f4a3a', '#6aaa7a'], 1.3); updaters.push((dt, t) => gt(t));
  flowerField(scene, 900, pick, ['#7fe0ff', '#c08aff', '#b8ffcf']);

  // drifting light motes
  const motes = new THREE.Group(); motes.userData.dynamic = true; const moteM = new THREE.MeshBasicMaterial({ color: 0xb8ffcf });
  for (let i = 0; i < 50; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), moteM); m.userData.o = rnd() * 9; m.userData.x = (rnd() - 0.5) * 80; m.userData.z = TW_Z + (rnd() - 0.5) * 90; motes.add(m); }
  scene.add(motes);
  updaters.push((dt, t) => motes.children.forEach(m => m.position.set(m.userData.x + Math.sin(t * 0.3 + m.userData.o) * 3, H(m.userData.x, m.userData.z) + 1.5 + Math.sin(t + m.userData.o) * 0.8, m.userData.z + Math.cos(t * 0.2 + m.userData.o) * 3)));

  // the south arch back to the coast
  const ruinM = toon('#b8ac94'), runeM = toon('#9fff9a', 0x50e060, 1.2);
  const arch = new THREE.Group();
  for (const s of [-1, 1]) { const c = inked(new THREE.BoxGeometry(0.9, 6, 0.9), ruinM); c.position.set(2.4 * s, 3, 0); arch.add(c); colliders.push({ x: 2.4 * s, z: -338, r: 0.8 }); }
  const top = inked(new THREE.BoxGeometry(6.2, 0.8, 1.1), ruinM); top.position.y = 6.3; arch.add(top);
  const key = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), runeM); key.position.set(0, 6.3, 0.6); arch.add(key);
  arch.position.set(0, H(0, -338), -338); scene.add(arch);

  // Iron Covenant camp: tents, crates, banner and a cage
  const canvas = toon('#6c6f78'), steel = toon('#3a3d46'), red = toon('#a8323a');
  for (const [dx, dz, r] of [[-4, -3, 0.3], [4, -5, -0.5], [-2, 5, 2.4]]) {
    const x = TW_PLACES.camp.x + dx, z = TW_PLACES.camp.z + dz;
    const tent = inked(new THREE.ConeGeometry(2.2, 2.6, 4), canvas); tent.position.set(x, H(x, z) + 1.3, z); tent.rotation.y = r; scene.add(tent);
    colliders.push({ x, z, r: 1.8 });
  }
  for (let i = 0; i < 5; i++) { const x = TW_PLACES.camp.x + (rnd() - 0.5) * 10, z = TW_PLACES.camp.z + (rnd() - 0.5) * 10; const c = inked(new THREE.BoxGeometry(0.9, 0.9, 0.9), toon('#7a5a3a')); c.position.set(x, H(x, z) + 0.45, z); c.rotation.y = rnd() * 3; scene.add(c); colliders.push({ x, z, r: 0.7 }); }
  const pole = inked(new THREE.CylinderGeometry(0.08, 0.08, 5, 6), steel); pole.position.set(TW_PLACES.camp.x, H(TW_PLACES.camp.x, TW_PLACES.camp.z) + 2.5, TW_PLACES.camp.z); scene.add(pole);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2), new THREE.MeshToonMaterial({ color: '#a8323a', gradientMap: toon('#fff').gradientMap, side: THREE.DoubleSide }));
  banner.userData.dynamic = true;
  banner.position.set(TW_PLACES.camp.x + 0.75, pole.position.y + 1.2, TW_PLACES.camp.z); scene.add(banner);
  const sigil = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 6), toon('#d8d8e0')); sigil.position.copy(banner.position); sigil.position.z += 0.02; scene.add(sigil);
  updaters.push((dt, t) => { banner.rotation.y = Math.sin(t * 1.3) * 0.15; });
  colliders.push({ x: TW_PLACES.camp.x, z: TW_PLACES.camp.z, r: 0.4 });
  // the cage (a Chained Kin waits inside until freed)
  const cage = new THREE.Group(); cage.userData.dynamic = true;
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), steel); b.position.set(Math.cos(a) * 1.4, 1.2, Math.sin(a) * 1.4); cage.add(b); }
  const lid = inked(new THREE.CylinderGeometry(1.55, 1.55, 0.15, 10), steel); lid.position.y = 2.4; cage.add(lid);
  cage.position.set(TW_PLACES.cage.x, H(TW_PLACES.cage.x, TW_PLACES.cage.z), TW_PLACES.cage.z); scene.add(cage);

  // Sylvara's shrine: a ring of Blender standing stones around a mossy altar and a still pool
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2, x = TW_PLACES.shrine.x + Math.cos(a) * 12, z = TW_PLACES.shrine.z + Math.sin(a) * 12;
    put('stone' + (i % 2), x, z, -a + Math.PI / 2, 1, 0.9);
  }
  const stoneM = toon('#8f8a7a'), mossM = toon('#4f8a3a');
  const altar = inked(new THREE.CylinderGeometry(1.6, 2, 0.8, 12), stoneM); altar.position.set(TW_PLACES.shrine.x, H(TW_PLACES.shrine.x, TW_PLACES.shrine.z - 7) + 0.4, TW_PLACES.shrine.z - 7); scene.add(altar);
  const altarMoss = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.6, 0.2, 12), mossM); altarMoss.position.copy(altar.position); altarMoss.position.y += 0.45; scene.add(altarMoss);
  colliders.push({ x: TW_PLACES.shrine.x, z: TW_PLACES.shrine.z - 7, r: 1.9 });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshToonMaterial({ color: '#5ab8a8', emissive: new THREE.Color('#2a8a7a'), emissiveIntensity: 0.5, gradientMap: toon('#fff').gradientMap }));
  pool.rotation.x = -Math.PI / 2; pool.position.set(TW_PLACES.shrine.x + 6, H(TW_PLACES.shrine.x + 6, TW_PLACES.shrine.z + 4) + 0.05, TW_PLACES.shrine.z + 4); scene.add(pool);
  put('shroom2', TW_PLACES.shrine.x + 9, TW_PLACES.shrine.z + 6, 0, 1.3); put('shroom0', TW_PLACES.shrine.x - 8, TW_PLACES.shrine.z + 5, 0, 1.2);

  return { cagePos: cage.position };
}
