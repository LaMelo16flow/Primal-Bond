// Primal Bond — the Thornwood: Sylvara's forest, north of Brinehollow (its own area, reached through the north gate)
import * as THREE from 'three';
import { toon, inked } from './models.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const TW_Z = -400;                 // the Thornwood's centre
export const inThornwood = z => z < -250;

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

export function thornHeight(x, z) {
  const lz = z - TW_Z;
  let h = 1.2 + Math.sin(x * 0.08) * Math.cos(lz * 0.07) * 1.1 + Math.sin(x * 0.17 + 2) * Math.sin(lz * 0.13) * 0.4;
  const r = Math.hypot(x, lz * 0.85);
  h -= smooth(54, 68, r) * 9;                                                     // the forest ends in a drop
  const flat = (cx, cz, r0, r1, to) => { h = THREE.MathUtils.lerp(h, to, 1 - smooth(r0, r1, Math.hypot(x - cx, z - cz))); };
  flat(TW_PLACES.shrine.x, TW_PLACES.shrine.z, 11, 16, 1.6);
  flat(TW_PLACES.camp.x, TW_PLACES.camp.z, 8, 13, 1.3);
  flat(0, -345, 5, 10, 1.2);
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
  gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); gg.computeVertexNormals();
  const ground = new THREE.Mesh(gg, new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toon('#fff').gradientMap }));
  ground.position.z = TW_Z; ground.receiveShadow = true; scene.add(ground);

  // giant ancient trees
  const bark = toon('#4a3828'), barkL = toon('#5e4632'), leafA = toon('#2f6a4e'), leafB = toon('#47805a'), leafV = toon('#5a4a80');
  function giant(x, z, s) {
    const g = new THREE.Group();
    const tr = inked(new THREE.CylinderGeometry(0.7 * s, 1.3 * s, 11 * s, 8), bark); tr.position.y = 5.5 * s; g.add(tr);
    for (let i = 0; i < 4; i++) { const root = inked(new THREE.ConeGeometry(0.5 * s, 3 * s, 5), barkL); const a = i * 1.57 + rnd(); root.position.set(Math.cos(a) * 1.2 * s, 0.6 * s, Math.sin(a) * 1.2 * s); root.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); g.add(root); }
    for (let i = 0; i < 4; i++) { const c = inked(new THREE.IcosahedronGeometry((2.6 - i * 0.3) * s, 0), [leafA, leafB, leafV][i % 3]); c.position.set((rnd() - 0.5) * 3 * s, (10 + i * 1.4) * s, (rnd() - 0.5) * 3 * s); g.add(c); }
    g.position.set(x, H(x, z) - 0.2, z); g.rotation.y = rnd() * 6; scene.add(g);
    colliders.push({ x, z, r: 1.2 * s });
  }
  const clear = (x, z) => Math.hypot(x - TW_PLACES.shrine.x, z - TW_PLACES.shrine.z) < 16 || Math.hypot(x - TW_PLACES.camp.x, z - TW_PLACES.camp.z) < 12 || Math.abs(x - Math.sin(z * 0.06) * 4) < 4 || Math.hypot(x, z + 345) < 9;
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2, r = 8 + rnd() * 50, x = Math.cos(a) * r, z = TW_Z + Math.sin(a) * r / 0.85;
    if (clear(x, z) || H(x, z) < 0) continue;
    giant(x, z, 0.7 + rnd() * 0.6);
  }

  // glowing mushrooms and hanging light motes
  const shroomCap = [toon('#7fe0ff', 0x40c8ff, 0.9), toon('#c08aff', 0x9050ff, 0.9), toon('#9fff9a', 0x50e060, 0.8)], stem = toon('#e8e0d0');
  for (let i = 0; i < 60; i++) {
    const x = (rnd() - 0.5) * 100, z = TW_Z + (rnd() - 0.5) * 110; if (H(x, z) < 0.3) continue;
    const g = new THREE.Group(); const s = 0.4 + rnd() * 0.9;
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * s, 0.09 * s, 0.5 * s, 6), stem); st.position.y = 0.25 * s; g.add(st);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.25 * s, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), shroomCap[i % 3]); cap.position.y = 0.5 * s; g.add(cap);
    g.position.set(x, H(x, z), z); scene.add(g);
  }
  const motes = new THREE.Group(); const moteM = new THREE.MeshBasicMaterial({ color: 0xb8ffcf });
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 5, 4), moteM); m.userData.o = rnd() * 9; m.userData.x = (rnd() - 0.5) * 80; m.userData.z = TW_Z + (rnd() - 0.5) * 90; motes.add(m); }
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
  banner.position.set(TW_PLACES.camp.x + 0.75, pole.position.y + 1.2, TW_PLACES.camp.z); scene.add(banner);
  const sigil = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 6, 6), toon('#d8d8e0')); sigil.position.copy(banner.position); sigil.position.z += 0.02; scene.add(sigil);
  updaters.push((dt, t) => { banner.rotation.y = Math.sin(t * 1.3) * 0.15; });
  colliders.push({ x: TW_PLACES.camp.x, z: TW_PLACES.camp.z, r: 0.4 });
  // the cage (a Chained Kin waits inside until freed)
  const cage = new THREE.Group();
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 5), steel); b.position.set(Math.cos(a) * 1.4, 1.2, Math.sin(a) * 1.4); cage.add(b); }
  const lid = inked(new THREE.CylinderGeometry(1.55, 1.55, 0.15, 10), steel); lid.position.y = 2.4; cage.add(lid);
  cage.position.set(TW_PLACES.cage.x, H(TW_PLACES.cage.x, TW_PLACES.cage.z), TW_PLACES.cage.z); scene.add(cage);

  // Sylvara's shrine: a ring of standing stones around a mossy altar
  const stoneM = toon('#8f8a7a'), mossM = toon('#4f8a3a');
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2, x = TW_PLACES.shrine.x + Math.cos(a) * 12, z = TW_PLACES.shrine.z + Math.sin(a) * 12;
    const st = inked(new THREE.BoxGeometry(1.2, 4 + rnd() * 2, 0.8), stoneM); st.position.set(x, H(x, z) + 2.2, z); st.rotation.y = -a; st.rotation.z = (rnd() - 0.5) * 0.15; scene.add(st);
    const rn = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.6, 0.05), runeM); rn.position.set(x - Math.cos(a) * 0.42, H(x, z) + 2.4, z - Math.sin(a) * 0.42); rn.rotation.y = -a + Math.PI / 2; scene.add(rn);
    colliders.push({ x, z, r: 0.9 });
  }
  const altar = inked(new THREE.CylinderGeometry(1.6, 2, 0.8, 8), stoneM); altar.position.set(TW_PLACES.shrine.x, H(TW_PLACES.shrine.x, TW_PLACES.shrine.z - 7) + 0.4, TW_PLACES.shrine.z - 7); scene.add(altar);
  const altarMoss = inked(new THREE.CylinderGeometry(1.4, 1.6, 0.2, 8), mossM); altarMoss.position.copy(altar.position); altarMoss.position.y += 0.45; scene.add(altarMoss);
  colliders.push({ x: TW_PLACES.shrine.x, z: TW_PLACES.shrine.z - 7, r: 1.9 });

  return { cagePos: cage.position };
}
