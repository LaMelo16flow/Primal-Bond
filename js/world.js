// Primal Bond — Brinehollow and the Drowned Coast
import * as THREE from 'three';
import { toon, inked, envObj, setGlowBoost, seat, slopeTint, solidRadius, groundTexture, propColliders, propShape, groundFx, LIGHTFX, CLOUD_GLSL } from './models.js';
import { thornHeight, buildThornwood, inThornwood, TW_PLACES } from './thornwood.js';
import { ashHeight, buildAshveil, inAshveil, inLava, AV_PLACES } from './ashveil.js';
export { inThornwood, TW_PLACES, inAshveil, AV_PLACES };

function smooth(a, b, x) { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

// The ground meshes are grids of triangles; height() reads those triangles, so feet, Kin and props sit exactly on
// what is drawn (the smooth formulas below only build the grids).
const GRIDS = [];
// grid: sx wide (centred on x = 0) and sz long (centred on cz), cells sx/segx by sz/segz, like a PlaneGeometry
function addGrid(cz, sx, sz, segx, segz, fn, cx = 0) {
  const nx = segx + 1, nz = segz + 1, stx = sx / segx, stz = sz / segz, h = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[i + nx * j] = fn(cx - sx / 2 + i * stx, cz - sz / 2 + j * stz);
  GRIDS.push({ cx, cz, sx, sz, segx, segz, nx, stx, stz, h });
}
function gridsReady() {
  if (GRIDS.length) return;
  addGrid(0, 170, 170, 140, 140, coastHeight); addGrid(-400, 160, 160, 100, 100, thornHeight); addGrid(-780, 160, 160, 110, 110, ashHeight);
  for (const R of ROADS) addGrid((R.z0 + R.z1) / 2, WILD_W, R.z0 - R.z1, WILD_W / 3, Math.round((R.z0 - R.z1) / 3), wildHeight);
  for (const G of REGIONS2) addGrid(G.cz, G.size, G.size, G.seg, G.seg, G.h, G.cx);
  for (const R of XROADS) addGrid(R.cz, Math.abs(R.x1 - R.x0), WILD_X, Math.round(Math.abs(R.x1 - R.x0) / 3), Math.round(WILD_X / 3), wildHeight, (R.x0 + R.x1) / 2);
}
function rawHeight(x, z) {
  for (const r of RECTS) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r.h(x, z);
  if (xroadAt(x, z) || (roadAt(z) && Math.abs(x) <= WILD_W / 2)) return wildHeight(x, z);
  return -7;   // open sea
}

// ---------- roads: walk from the coast to the Thornwood and on to the Ashveil, no loading ----------
// Each road is a valley between hills. Its ends blend into the region it joins, so there is no seam.
// The lands between the regions are open: walk off the road in any direction, over hills, round ponds, to the sea.
export const WILD_W = 240, WILD_X = 160;   // the wilds along the north road are 240 m wide; those east and west of the Thornwood 160 m
const RECTS = [   // the regions' own ground; the wilds melt into it over the last 18 m
  { x0: -85, x1: 85, z0: -85, z1: 85, h: (x, z) => coastHeight(x, z) }, { x0: -80, x1: 80, z0: -480, z1: -320, h: (x, z) => thornHeight(x, z) }, { x0: -80, x1: 80, z0: -860, z1: -700, h: (x, z) => ashHeight(x, z) },
  { x0: -385, x1: -215, z0: -485, z1: -315, h: (x, z) => highHeight(x, z) }, { x0: 215, x1: 385, z0: -485, z1: -315, h: (x, z) => lakeHeight(x, z) },
];
export const WILD_CAMPS = [{ x: 62, z: -170 }, { x: -78, z: -262 }, { x: 72, z: -575 }, { x: -140, z: -352 }, { x: 150, z: -446 }];
function pathDist(x, z) {   // metres to the nearest road
  let d = 1e9; for (const R of ROADS) if (z < R.z0 + 12 && z > R.z1 - 12) d = Math.min(d, Math.abs(x - roadCenter(R, Math.max(R.z1, Math.min(R.z0, z)))));
  for (const R of XROADS) if ((x - R.x0) * (x - R.x1) < 0) d = Math.min(d, Math.abs(z - xroadCenter(R, x)));
  return d;
}
function wildHeight(x, z) {
  const d = pathDist(x, z), far = smooth(5, 26, d);
  let h = 2.3 + Math.sin(x * 0.13 + z * 0.21) * Math.sin(z * 0.17) * 0.3
    + ((Math.sin(x * 0.034 + 1.7) * Math.cos(z * 0.029) + Math.sin(x * 0.055 - z * 0.043) * 0.55) * 3.1 + Math.abs(Math.sin(x * 0.085 + z * 0.06)) * 1.5 + 0.7) * far;
  for (const c of WILD_CAMPS) h = THREE.MathUtils.lerp(h, 2.6, 1 - smooth(6, 13, Math.hypot(x - c.x, z - c.z)));
  const inner = Math.max(WILD_W / 2 - Math.abs(x), Math.min(WILD_X / 2 - Math.abs(z + 400), 400 - Math.abs(x)));   // metres to the coast of the wilds
  h -= (1 - smooth(3, 22, inner)) * 9;
  for (const r of RECTS) { const nx = Math.max(r.x0 + 0.5, Math.min(r.x1 - 0.5, x)), nz = Math.max(r.z0 + 0.5, Math.min(r.z1 - 0.5, z)), e = Math.hypot(x - nx, z - nz); if (e < 18) h = THREE.MathUtils.lerp(r.h(nx, nz), h, smooth(0, 18, e)); }
  return h;
}

// ---------- open world: the Stonecrown Highlands (west of the Thornwood) and Mirrormere lake (east) ----------
const HI = { x: -300, z: -400 }, LK = { x: 300, z: -400 };
function highHeight(x, z) {
  const lx = x - HI.x, lz = z - HI.z, r = Math.hypot(lx, lz);
  let h = 3 + Math.sin(lx * 0.045) * Math.cos(lz * 0.05) * 4 + Math.abs(Math.sin(lx * 0.09 + lz * 0.07)) * 2.2
    + smooth(20, 45, Math.hypot(lx + 28, lz - 22)) * -3 + (1 - smooth(10, 22, Math.hypot(lx + 30, lz + 30))) * 5;   // a mesa
  h = THREE.MathUtils.lerp(h, 3.2, 1 - smooth(9, 15, Math.hypot(lx - 20, lz - 10)));                                     // camp clearing
  h -= smooth(62, 78, r) * 12 * (1 - smooth(10, 45, lx));   // open to the wilds in the east
  if (lx > 40) h = THREE.MathUtils.lerp(h, 3, (1 - smooth(10, 22, Math.abs(lz))) * smooth(40, 60, lx));                 // road east
  return h;
}
function lakeHeight(x, z) {
  const lx = x - LK.x, lz = z - LK.z, r = Math.hypot(lx, lz * 1.1);
  let h = 1.4 + Math.sin(lx * 0.07) * Math.cos(lz * 0.06) * 0.8 - (1 - smooth(22, 40, r)) * 4.2;                        // the lake bowl
  h += (1 - smooth(4, 9, Math.hypot(lx - 8, lz + 6))) * 4.3 + (1 - smooth(3, 7, Math.hypot(lx + 14, lz - 10))) * 3.6;    // two islands
  h -= smooth(64, 78, r) * 9 * (1 - smooth(10, 45, -lx));   // open to the wilds in the west
  if (lx < -40) h = THREE.MathUtils.lerp(h, 1.4, (1 - smooth(10, 22, Math.abs(lz))) * smooth(40, 60, -lx));            // road west
  return h;
}
export const REGIONS2 = [
  { id: 'high', cx: HI.x, cz: HI.z, size: 170, seg: 100, h: highHeight, colA: [0.42, 0.6, 0.3], colB: [0.5, 0.54, 0.4], tex: 'grass' },
  { id: 'lake', cx: LK.x, cz: LK.z, size: 170, seg: 100, h: lakeHeight, colA: [0.42, 0.64, 0.36], colB: [0.78, 0.72, 0.55], tex: 'grass' },
];
export function region2At(x, z) { for (const G of REGIONS2) if (Math.abs(x - G.cx) < G.size / 2 && Math.abs(z - G.cz) < G.size / 2) return G; return null; }
// roads running east-west from the Thornwood to the two new lands
export const XROADS = [
  { x0: -79.5, x1: -215.5, cz: -400, wig: 8, A: (x, z) => thornHeight(x, z), B: highHeight, trees: ['pine0', 'rock0', 'oak1', 'stone0', 'bush1'] },
  { x0: 79.5, x1: 215.5, cz: -400, wig: 8, A: (x, z) => thornHeight(x, z), B: lakeHeight, trees: ['oak0', 'bush0', 'palm0', 'shroom0', 'oak1'] },
];
export function xroadAt(x, z) { for (const R of XROADS) if (Math.abs(z - R.cz) < WILD_X / 2 && (x - R.x0) * (x - R.x1) < 0) return R; return null; }
export function xroadCenter(R, x) { const t = (x - R.x0) / (R.x1 - R.x0); return R.cz + Math.sin(t * Math.PI * 2) * R.wig; }
function xroadHeight(x, z) { return xroadAt(x, z) ? wildHeight(x, z) : null; }
function buildOpenWorld(scene, put, colliders, updaters) {
  const dirt = new THREE.Color().setRGB(0.7, 0.56, 0.4, THREE.SRGBColorSpace), c = new THREE.Color();
  for (const G of REGIONS2) {
    const gg = new THREE.PlaneGeometry(G.size, G.size, G.seg, G.seg).rotateX(-Math.PI / 2), pos = gg.attributes.position, cols = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + G.cx, z = pos.getZ(i) + G.cz, h = G.h(x, z); pos.setY(i, h);
      const k = Math.min(1, Math.max(0, (h - 1) / 7));
      c.setRGB(G.colA[0] + (G.colB[0] - G.colA[0]) * k, G.colA[1] + (G.colB[1] - G.colA[1]) * k, G.colA[2] + (G.colB[2] - G.colA[2]) * k, THREE.SRGBColorSpace);
      if (h < WATER_Y + 0.6) c.lerp(new THREE.Color('#dbcc9e'), 0.8);   // sandy shore
      // patches of lighter and darker ground, wildflower meadows and bare rock, so it isn't one flat colour
      const nz = Math.sin(x * 0.09 + Math.sin(z * 0.05) * 2) * Math.cos(z * 0.08 - x * 0.03);
      c.multiplyScalar(0.88 + nz * 0.16);
      if (nz > 0.55 && h > WATER_Y + 1) c.lerp(G.id === 'lake' ? new THREE.Color('#c98fb4') : new THREE.Color('#c9b45a'), (nz - 0.55) * 1.4);
      if (nz < -0.6) c.lerp(new THREE.Color('#8c857a'), (-nz - 0.6) * 1.6);
      cols.push(c.r, c.g, c.b);
    }
    gg.translate(G.cx, 0, G.cz); gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); gg.computeVertexNormals(); slopeTint(gg, '#8a7c6a');
    const m = new THREE.Mesh(gg, groundFx(new THREE.MeshToonMaterial({ vertexColors: true, map: groundTexture(G.tex, G.size), gradientMap: toon('#fff').gradientMap })));
    m.receiveShadow = true; scene.add(m);
    // the same living sea as the coast (shallow-to-deep colour, foam at the shore), around and inside each land
    const AREA = [G.cx - G.size / 2 - 10, G.cz - G.size / 2 - 10, G.size + 20, G.size + 20], DN = 128, dd = new Uint8Array(DN * DN * 4);
    for (let j = 0; j < DN; j++) for (let i = 0; i < DN; i++) {
      const x = AREA[0] + (i + 0.5) / DN * AREA[2], z = AREA[1] + (j + 0.5) / DN * AREA[3], kk = (j * DN + i) * 4;
      dd[kk] = dd[kk + 1] = dd[kk + 2] = Math.min(1, Math.max(0, (WATER_Y - G.h(x, z)) / 3.2)) * 255; dd[kk + 3] = 255;
    }
    const dt2 = new THREE.DataTexture(dd, DN, DN, THREE.RGBAFormat); dt2.magFilter = dt2.minFilter = THREE.LinearFilter; dt2.needsUpdate = true;
    const wmat = waterMaterial(dt2, AREA);
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(G.size + 120, G.size + 120, 60, 60), wmat);
    wm.rotation.x = -Math.PI / 2; wm.position.set(G.cx, WATER_Y, G.cz); scene.add(wm); WATERS.push(wm);
    updaters.push((dt, t) => (wmat.uniforms.time.value = t));
  }
  for (const R of XROADS) {
    const L = Math.abs(R.x1 - R.x0), cxm = (R.x0 + R.x1) / 2;
    scene.add(wildGround(cxm, R.cz, L, WILD_X, Math.round(L / 3), Math.round(WILD_X / 3), () => [0.43, 0.63, 0.3], 'grass'));
    let k = 11; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
    for (let x = Math.min(R.x0, R.x1) + 20; x < Math.max(R.x0, R.x1) - 20; x += 6.5) for (const side of [-1, 1]) {
      const name = R.trees[(rnd() * R.trees.length) | 0];
      if (rnd() < 0.75) put(name, x + (rnd() - 0.5) * 4, xroadCenter(R, x) + side * (11 + rnd() * 18), rnd() * 6.28, 0.8 + rnd() * 0.5, /rock|stone/.test(name) ? 1.2 : 0.5);
    }
  }
  buildWilds(scene, put, updaters);
  // scenery in the new lands (placed only on dry, fairly flat ground)
  const scatter = (G, names, n, seed, minH = WATER_Y + 0.8) => {
    let k = seed; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.28, r = 8 + rnd() * 60, x = G.cx + Math.cos(a) * r, z = G.cz + Math.sin(a) * r, name = names[(rnd() * names.length) | 0];
      if (G.h(x, z) < minH || Math.hypot(x - G.cx - 20, z - G.cz - 10) < 14 && G.id === 'high') continue;
      put(name, x, z, rnd() * 6.28, 0.8 + rnd() * 0.6, /rock|stone|pillar|arch|cwall/.test(name) ? 1.3 : 0.5);
    }
  };
  const [hi, lk] = REGIONS2;
  // grass and wildflowers along the roads and over the two lands, in patches so the camera only draws the ones in view
  const patch = (n, x0, x1, z0, z1, ok, cols, tall, flowers) => {
    const pick = () => { const x = x0 + Math.random() * (x1 - x0), z = z0 + Math.random() * (z1 - z0), h = height(x, z);
      return h > WATER_Y + 0.7 && Math.sin(x * 0.31 + z * 0.17) + Math.sin(z * 0.23 - x * 0.11) > -0.9 && ok(x, z) ? [x, h, z] : null; };
    const gt = grassField(scene, n, pick, cols, tall, true); updaters.push((dt, t) => gt(t));
    if (flowers) flowerField(scene, flowers, pick, ['#ffe070', '#ffffff', '#b08aff', '#ff9a5a']);
  };
  for (const [x0, x1, z0, z1] of [[-80, 0, -480, -400], [0, 80, -480, -400], [-80, 0, -400, -320], [0, 80, -400, -320]]) patch(5200, x0, x1, z0, z1, (x, z) => Math.hypot(x, (z + 400) * 0.85) > 50 && pathDist(x, z) > 3 && (Math.abs(x) > 4 || Math.abs(z + 400) < 60), ['#1f4a3a', '#6aaa7a'], 1.2, 0);   // the forest's outskirts
  const offPath = (x, z) => pathDist(x, z) > 2.6 + Math.random() * 1.4;
  for (let z = -86; z > -690; z -= 40) for (let x = -120; x < 120; x += 40) { if (z < -320 && z > -479 && Math.abs(x + 20) < 80) continue; const z1 = z - 40, k = (-86 - z) / 230;
    const ash = z < -590; patch(ash ? 900 : 4200, x, x + 40, z1, z, (a, b) => offPath(a, b) && !(b < -320 && b > -480 && Math.abs(a) < 80), ash ? ['#4a4238', '#8a7a52'] : k < 0.6 ? ['#4a8a3e', '#a8d06a'] : ['#2f6a3a', '#7ab070'], ash ? 0.8 : 1, ash ? 0 : k < 0.6 ? 34 : 12); }
  for (const sx of [-1, 1]) for (let x = 0; x < 3; x++) for (let z = 0; z < 4; z++) { const x0 = sx * (80 + x * 45), z0 = -480 + z * 40; patch(3900, Math.min(x0, x0 + sx * 45), Math.max(x0, x0 + sx * 45), z0, z0 + 40, offPath, ['#4a8a3e', '#a8d06a'], 1, 24); }
  for (const G of [hi, lk]) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const s = 34, x = G.cx - 68 + i * s, z = G.cz - 68 + j * s;
    patch(2600, x, x + s, z, z + s, () => true, G === hi ? ['#4a7a40', '#b0c070'] : ['#3f8a50', '#a0dc8a'], 1.1, G === hi ? 20 : 70); }
  scatter(hi, ['pine0', 'pine0', 'rock0', 'rock1', 'stone0', 'bush1', 'oak1'], 130, 17);
  scatter(hi, ['pillar0', 'arch', 'cwall', 'stone0'], 14, 29);                                   // ruins of an old Primal temple
  scatter(lk, ['oak0', 'oak1', 'bush0', 'bush1', 'shroom0', 'palm0', 'rock0'], 110, 41);
  scatter(hi, ['bush0', 'bush1', 'rock1', 'rock0', 'bush1'], 120, 53);                         // undergrowth and boulders
  scatter(lk, ['bush0', 'bush1', 'rock1', 'shroom0', 'stone0'], 110, 67);
  scatter(hi, ['pine0', 'pine0', 'pine0'], 60, 71);                                            // denser pine groves
  scatter(lk, ['fence', 'lamp', 'boat0'], 10, 83);                                              // signs of people by the lake
  put('tent', HI.x + 18, HI.z + 8, 2.2, 1, 1.6); put('brazier', HI.x + 22, HI.z + 12, 0, 1, 0.5);   // highland camp
  put('dock', LK.x - 20, LK.z + 26, 1.2, 1, 0); put('boat0', LK.x - 16, LK.z + 22, 0.6, 1, 0);       // lake jetty
  put('tent', LK.x + 26, LK.z - 30, -0.8, 1, 1.6); put('brazier', LK.x + 22, LK.z - 27, 0, 1, 0.5);  // lakeside camp
  put('pillar0', LK.x + 8, LK.z - 6, 0, 1.2, 1); put('stone0', LK.x - 14, LK.z + 10, 0, 1.1, 0.8);   // island shrines
}
export const CAMPS = [{ x: HI.x + 20, z: HI.z + 11 }, { x: LK.x + 24, z: LK.z - 28 }, { x: 14, z: -380 }, { x: 18, z: -730 }, ...WILD_CAMPS];
export const ROADS = [
  { z0: -84.5, z1: -320.5, wig: 9, colA: [0.43, 0.62, 0.3], colB: [0.3, 0.46, 0.24], A: (x, z) => coastHeight(x, z), B: (x, z) => thornHeight(x, z), trees: ['pine0', 'oak0', 'oak1', 'rock0', 'bush0', 'bush1'] },
  { z0: -479.5, z1: -700.5, wig: 7, colA: [0.3, 0.46, 0.24], colB: [0.36, 0.27, 0.24], A: (x, z) => thornHeight(x, z), B: (x, z) => ashHeight(x, z), trees: ['deadtree0', 'pine0', 'rock1', 'lavarock0', 'obsidian0', 'deadtree0'] },
];
export function roadAt(z) { for (const R of ROADS) if (z < R.z0 && z > R.z1) return R; return null; }
export function roadCenter(R, z) { const t = (R.z0 - z) / (R.z0 - R.z1); return Math.sin(t * Math.PI * 2) * R.wig; }
function roadHeight(x, z) { return roadAt(z) && Math.abs(x) <= WILD_W / 2 ? wildHeight(x, z) : null; }
// one piece of open country: grass, worn path, sandy shores, bare rock on the steeps
function wildGround(cx, cz, w, l, sx, sz, tint, tex) {
  const gg = new THREE.PlaneGeometry(w, l, sx, sz).rotateX(-Math.PI / 2), pos = gg.attributes.position, cols = [], c = new THREE.Color(), dirt = new THREE.Color().setRGB(0.7, 0.56, 0.4, THREE.SRGBColorSpace), sand = new THREE.Color('#dbcc9e'), dry = new THREE.Color('#b9a75a'), forest = new THREE.Color('#2f5a3a');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx, z = pos.getZ(i) + cz, h = wildHeight(x, z); pos.setY(i, h);
    c.setRGB(...tint(z), THREE.SRGBColorSpace); const nz = Math.sin(x * 0.09 + Math.sin(z * 0.05) * 2) * Math.cos(z * 0.08 - x * 0.03);
    c.multiplyScalar(0.92 + nz * 0.14); if (nz > 0.5 && tex === 'grass') c.lerp(dry, (nz - 0.5) * 0.4);
    { const e = Math.hypot(Math.max(0, Math.abs(x) - 80), Math.max(0, Math.abs(z + 400) - 80)); if (e < 34) c.lerp(forest, 1 - smooth(0, 34, e)); }   // the grass darkens toward the Thornwood
    c.multiplyScalar(1 + 0.6 * smooth(0, 26, Math.min(w / 2 - Math.abs(x - cx), l / 2 - Math.abs(z - cz))));   // sunnier in the open, same colour as the neighbour region at the border
    c.lerp(dirt, (1 - smooth(1.5, 3.5, pathDist(x, z))) * 0.75);
    c.lerp(sand, 0.85 * (1 - smooth(WATER_Y + 0.15, WATER_Y + 0.6, h)));
    cols.push(c.r, c.g, c.b);
  }
  gg.translate(cx, 0, cz); gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); gg.computeVertexNormals(); slopeTint(gg, '#7a6a58');
  const m = new THREE.Mesh(gg, groundFx(new THREE.MeshToonMaterial({ vertexColors: true, map: groundTexture(tex, w), gradientMap: toon('#fff').gradientMap }))); m.receiveShadow = true; return m;
}
function buildRoads(scene) {
  for (const R of ROADS) {
    const L = R.z0 - R.z1, mix = z => { const t = (R.z0 - z) / L; return [0, 1, 2].map(i => R.colA[i] + (R.colB[i] - R.colA[i]) * t); };
    scene.add(wildGround(0, (R.z0 + R.z1) / 2, WILD_W, L, WILD_W / 3, Math.round(L / 3), mix, R.trees[0] === 'deadtree0' ? 'ash' : 'grass'));
  }
}
// groves, boulders, ruins and camps in the open country (called with the same 'put' as the rest of the scenery)
function buildWilds(scene, put, updaters) {
  let k = 4177; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
  const ok = (x, z) => height(x, z) > WATER_Y + 0.8 && pathDist(x, z) > 7 && !WILD_CAMPS.some(c => Math.hypot(c.x - x, c.z - z) < 8);
  const grove = (x0, x1, z0, z1, n, sets) => { for (let i = 0; i < n; i++) { const gx = x0 + rnd() * (x1 - x0), gz = z0 + rnd() * (z1 - z0), S = sets[(rnd() * sets.length) | 0], m = 3 + (rnd() * 5 | 0);
    for (let j = 0; j < m; j++) { const a = rnd() * 6.28, r = 2 + rnd() * 9, x = gx + Math.cos(a) * r, z = gz + Math.sin(a) * r, name = S[(rnd() * S.length) | 0]; if (ok(x, z)) put(name, x, z, rnd() * 6.28, 0.8 + rnd() * 0.6, /rock|stone|obsid|lava/.test(name) ? 1.2 : 0.5); } } };
  const green = [['oak0', 'oak1', 'bush0'], ['pine0', 'pine0', 'rock0'], ['oak2', 'bush1', 'bush2'], ['rock0', 'rock1', 'bush0']], ash = [['deadtree0', 'rock1', 'deadtree0'], ['pine0', 'deadtree0', 'bush1'], ['lavarock0', 'obsidian0', 'rock0']];
  grove(-108, 108, -312, -92, 34, green); grove(-108, 108, -580, -488, 13, green); grove(-108, 108, -692, -580, 15, ash);
  grove(-208, -88, -472, -328, 15, [['pine0', 'pine0', 'rock1'], ['oak1', 'bush1', 'stone0']]); grove(88, 208, -472, -328, 15, [['oak0', 'bush0', 'shroom0'], ['palm0', 'bush1', 'rock0']]);
  // old ruins to find: rings of pillars with a broken arch
  for (const [x, z] of [[-72, -132], [88, -262], [-88, -540], [96, -640], [-168, -452], [172, -350]]) { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, px = x + Math.cos(a) * 6, pz = z + Math.sin(a) * 6; if (i !== 1 && height(px, pz) > WATER_Y + 0.6) put(i % 3 ? 'pillar' + (i % 3) : 'stone0', px, pz, rnd() * 6.28, 0.9 + rnd() * 0.3, 0.8); } if (height(x, z) > WATER_Y + 0.6) put('arch', x, z - 6.5, 0, 1, 0); }
  for (const c of WILD_CAMPS) { put('tent', c.x - 3, c.z - 3, 0.7, 1, 1.6); put('brazier', c.x + 1.5, c.z + 1, 0, 1, 0.5); }
  // one sea for all of the wilds, with the same shallows and foam as the coast
  const A = [-235, -704, 470, 620], DN = 256, dd = new Uint8Array(DN * DN * 4);
  for (let j = 0; j < DN; j++) for (let i = 0; i < DN; i++) { const q = (j * DN + i) * 4; dd[q] = dd[q + 1] = dd[q + 2] = Math.min(1, Math.max(0, (WATER_Y - height(A[0] + (i + 0.5) / DN * A[2], A[1] + (j + 0.5) / DN * A[3])) / 3.2)) * 255; dd[q + 3] = 255; }
  const tx = new THREE.DataTexture(dd, DN, DN, THREE.RGBAFormat); tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
  const wm = waterMaterial(tx, A); wm.depthWrite = false; const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 615, 60, 42), wm); sea.rotation.x = -Math.PI / 2; sea.position.set(0, WATER_Y - 0.03, -85 - 307.5); sea.renderOrder = -1; scene.add(sea); WATERS.push(sea);
  updaters.push((dt, t) => (wm.uniforms.time.value = t));
}
export const PADS = [], DECKS = [];   // DECKS: walkable dock tops over water
function addDeck(o) {   // the walkable top of a dock: measured by rays on its planks (median, so posts and rails don't count)
  const sh = propShape(o), c = Math.cos(sh.rot), sn = Math.sin(sh.rot), cx = o.position.x + sh.cx * c + sh.cz * sn, cz = o.position.z - sh.cx * sn + sh.cz * c, hx = sh.sx / 2 - 0.15, hz = sh.sz / 2 - 0.15;
  o.updateMatrixWorld(true); const ray = new THREE.Raycaster(), ys = [];
  for (let i = -3; i <= 3; i++) for (let j = -1; j <= 1; j++) { const lx = i / 3 * hx * 0.9, lz = j * hz * 0.5; ray.set(new THREE.Vector3(cx + lx * c + lz * sn, sh.top + 2, cz - lx * sn + lz * c), new THREE.Vector3(0, -1, 0)); const h = ray.intersectObject(o, true)[0]; if (h) ys.push(h.point.y); }
  ys.sort((a, b) => a - b); let y = ys.length ? ys[Math.floor(ys.length / 2)] : sh.top - 0.35;
  const minY = WATER_Y + 0.4; if (y < minY) { o.position.y += minY - y; y = minY; }   // a pier sunk under the water is raised to stand above it
  DECKS.push({ x: cx, z: cz, rot: sh.rot, hx, hz, y, obj: o });
}
export function height(x, z) {
  for (const p of PADS) if ((x - p.x) ** 2 + (z - p.z) ** 2 < p.r * p.r) return p.fn ? p.fn(x - p.x, z - p.z) : p.y;
  for (const d of DECKS) { const dx = x - d.x, dz = z - d.z, c = Math.cos(d.rot), s = Math.sin(d.rot), lx = dx * c - dz * s, lz = dx * s + dz * c; if (Math.abs(lx) < d.hx && Math.abs(lz) < d.hz) return d.y; }
  gridsReady();
  for (const g of GRIDS) {
    const lx = x - g.cx + g.sx / 2, lz = z - g.cz + g.sz / 2;
    if (lx < 0 || lz < 0 || lx >= g.sx || lz >= g.sz) continue;
    const fi = lx / g.stx, fj = lz / g.stz, i = Math.min(g.segx - 1, fi | 0), j = Math.min(g.segz - 1, fj | 0), fx = fi - i, fz = fj - j, n = g.nx, H = g.h;
    const a = H[i + n * j], b = H[i + n * (j + 1)], c = H[i + 1 + n * (j + 1)], d = H[i + 1 + n * j];
    return fx + fz <= 1 ? a + (d - a) * fx + (b - a) * fz : c + (b - c) * (1 - fx) + (d - c) * (1 - fz);
  }
  return rawHeight(x, z);
}
function coastHeight(x, z) {
  let h = Math.sin(x * 0.06) * Math.cos(z * 0.05) * 0.8 + Math.sin(x * 0.13 + 1.3) * Math.sin(z * 0.11) * 0.35 + 0.75
    + Math.sin(x * 0.31 + z * 0.2) * Math.sin(z * 0.27 - x * 0.1) * 0.22;   // small rolls so the grass is not flat
  if (z < -30) h += (-30 - z) * 0.12;                // northern cliffs
  if (z > 27) h -= (z - 27) * 0.1;                  // beach slopes down to the sea
  const r = Math.hypot(x, z * 0.9);
  if (z < 27 && r < 54) h = Math.max(h, -0.35 + 0.35 + (1 - smooth(40, 54, r)) * 0.1);   // no little sea puddles inland
  h -= smooth(58, 72, r) * 5;                        // island edge
  const v = Math.hypot(x, z);
  h = THREE.MathUtils.lerp(h, 0.7, 1 - smooth(10, 20, v)); // flat village square
  const lh = Math.hypot(x + 30, z - 22);
  h = THREE.MathUtils.lerp(h, 1.9, 1 - smooth(5, 9, lh));   // lighthouse knoll
  return h;
}
export const WATER_Y = -0.35;
const _cb = new THREE.Box3();
export function walkable(x, z) { return height(x, z) > WATER_Y + 0.15 && !inLava(x, z); }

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
  { species: 'solflare', x: 18, z: -372, r: 8, levels: [8, 10], max: 1, needsFlag: 'twOpen' },
  { species: 'magmaw', x: 8, z: -745, r: 7, levels: [12, 14], max: 2, needsFlag: 'avOpen' },
  { species: 'ashwisp', x: -8, z: -770, r: 10, levels: [12, 14], max: 2, needsFlag: 'avOpen' },
  { species: 'quartzback', x: 38, z: -790, r: 8, levels: [13, 15], max: 1, needsFlag: 'avOpen' },
  { species: 'geyserpup', x: -20, z: -795, r: 6, levels: [12, 14], max: 2, needsFlag: 'avOpen' },
  { species: 'thornling', x: -12, z: -825, r: 9, levels: [13, 15], max: 1, needsFlag: 'avOpen' },
  // Stonecrown Highlands (west) and Mirrormere (east): stronger Kin guard the far lands
  { species: 'quartzback', x: -320, z: -380, r: 12, levels: [15, 18], max: 2 },
  { species: 'vaelynx', x: -280, z: -430, r: 10, levels: [14, 17], max: 2 },
  { species: 'solflare', x: -330, z: -440, r: 9, levels: [15, 18], max: 1 },
  { species: 'umbrisk', x: -260, z: -370, r: 9, levels: [16, 19], max: 1 },
  { species: 'thalossk', x: 290, z: -360, r: 10, levels: [10, 13], max: 2 },
  { species: 'geyserpup', x: 330, z: -430, r: 9, levels: [11, 14], max: 2 },
  { species: 'gloamkit', x: 260, z: -420, r: 9, levels: [10, 13], max: 2 },
  // along the roads
  { species: 'fawnroot', x: 4, z: -200, r: 10, levels: [6, 8], max: 2 },
  { species: 'mossgrim', x: 0, z: -590, r: 10, levels: [10, 12], max: 2 },
  // out in the open country
  { species: 'vaelynx', x: -66, z: -150, r: 13, levels: [5, 7], max: 2 }, { species: 'fawnroot', x: 78, z: -128, r: 13, levels: [5, 7], max: 2 },
  { species: 'solflare', x: 74, z: -232, r: 12, levels: [7, 9], max: 1 }, { species: 'gloamkit', x: -70, z: -296, r: 12, levels: [8, 10], max: 2 },
  { species: 'mossgrim', x: 84, z: -300, r: 11, levels: [8, 10], max: 1 }, { species: 'quartzback', x: -148, z: -440, r: 13, levels: [12, 15], max: 1 },
  { species: 'vaelynx', x: -130, z: -360, r: 12, levels: [11, 14], max: 2 }, { species: 'geyserpup', x: 140, z: -362, r: 12, levels: [9, 12], max: 2 },
  { species: 'solflare', x: 160, z: -440, r: 12, levels: [10, 12], max: 1 }, { species: 'gloamkit', x: -84, z: -520, r: 12, levels: [10, 12], max: 2 },
  { species: 'thornling', x: 80, z: -612, r: 12, levels: [11, 13], max: 2 }, { species: 'magmaw', x: -76, z: -650, r: 12, levels: [12, 14], max: 2 },
];

// ---------- shared painterly pieces: sky, grass, water ----------
const SKY_VERT = 'varying vec3 vp; void main(){ vp = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }';
const SKY_FRAG = `
uniform float time; uniform float night; uniform float rain; uniform vec3 sunDir; uniform vec3 top; uniform vec3 mid; uniform vec3 low; varying vec3 vp;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=0.5; } return s; }
void main(){
  float y = vp.y;
  vec3 c = y > 0.12 ? mix(mid, top, smoothstep(0.12, 0.75, y)) : mix(low, mid, smoothstep(-0.05, 0.12, y));
  float sd = max(dot(normalize(vp), normalize(sunDir)), 0.0);
  c += vec3(1.0, 0.75, 0.45) * (pow(sd, 6.0) * 0.35 + pow(sd, 300.0) * 2.5);    // sun glow and disc
  if (y > 0.02) {                                                                // soft painted clouds
    vec2 uv = vp.xz / (y + 0.25) * 1.4 + vec2(time * 0.008, time * 0.003);
    float cl = smoothstep(0.5, 0.8, fbm(uv));
    vec3 cc = mix(vec3(1.0, 0.86, 0.74), vec3(1.0, 0.97, 0.92), smoothstep(0.55, 0.85, fbm(uv + 1.7)));
    cc = mix(cc, vec3(0.16, 0.18, 0.3), night * 0.85);
    c = mix(c, cc + vec3(1.0,0.7,0.4) * pow(sd, 4.0) * 0.3 * (1.0 - night), cl * 0.8 * smoothstep(0.02, 0.2, y));
  }
  // night: stars and a moon opposite the sun
  if (night > 0.01) {
    vec2 sp = vp.xz / (abs(vp.y) + 0.3) * 60.0;
    float st = step(0.985, h(floor(sp))) * smoothstep(0.0, 0.25, y) * (0.6 + 0.4 * sin(time * 2.0 + h(floor(sp)) * 40.0));
    c += vec3(0.9, 0.95, 1.0) * st * night * (1.0 - rain);
    float md = max(dot(normalize(vp), normalize(-sunDir * vec3(1.0, -1.0, 1.0))), 0.0);
    c += vec3(0.75, 0.85, 1.0) * (pow(md, 600.0) * 1.6 + pow(md, 30.0) * 0.12) * night;
  }
  c = mix(c, vec3(0.55, 0.58, 0.62) * (1.0 - night * 0.7), rain * 0.65);
  gl_FragColor = vec4(c, 1.0);
}`;

// Grass blades: one instanced mesh, swaying in the wind in the vertex shader
export const GRASS = [];   // every grass/flower field, so the quality setting can thin them out
let DENSE = 1;   // more blades on PCs with a graphics card
export function grassField(scene, count, pick, colors, tall = 1, cull = false) {
  const g = new THREE.BufferGeometry();
  const w = 0.042, hgt = 0.44 * tall;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * 0.6, hgt * 0.5, 0, w * 0.6, hgt * 0.5, 0, 0, hgt, 0], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0.3, 0, 1, 0.3, 0, 1, 0.3, 0, 1, 0.3, 0, 1, 0.3], 3));
  const lo = new THREE.Color(colors[0]), hi = new THREE.Color(colors[1]);
  g.setAttribute('color', new THREE.Float32BufferAttribute([...lo.toArray(), ...lo.toArray(), ...lo.clone().lerp(hi, 0.5).toArray(), ...lo.clone().lerp(hi, 0.5).toArray(), ...hi.toArray()], 3));
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  const mat = new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, gradientMap: toon('#fff').gradientMap });
  const uniforms = { time: { value: 0 } };
  mat.onBeforeCompile = sh => {
    sh.uniforms.time = uniforms.time;
    Object.assign(sh.uniforms, { uT: LIGHTFX.uT, uCloud: LIGHTFX.uCloud, uFeet: LIGHTFX.uFeet });
    sh.vertexShader = 'uniform float time; uniform vec3 uFeet[8];\n' + CLOUD_GLSL + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = instanceMatrix * vec4(0.0,0.0,0.0,1.0);
      vColor.rgb *= cloudShade((modelMatrix * wp).xz) * (0.88 + 0.24 * cfH(wp.xz));   // cloud shadows, and no two blades quite the same green
      float sway = sin(time * 1.6 + wp.x * 0.35 + wp.z * 0.25) * 0.5 + sin(time * 3.1 + wp.x * 0.9) * 0.15;
      vec2 gp = (modelMatrix * wp).xz, push = vec2(0.0); float flatK = 0.0;
      for (int i = 0; i < 8; i++) { vec2 dv = gp - uFeet[i].xy; float dd = length(dv) / uFeet[i].z, fk = 1.0 - smoothstep(0.5, 1.5, dd); flatK = max(flatK, fk); push += dv / max(length(dv), 0.05) * fk; }
      float hy = transformed.y; transformed.y *= 1.0 - flatK * 0.72; transformed.xz += push * hy * 0.5;
      transformed.x += sway * transformed.y * 0.35; transformed.z += sway * transformed.y * 0.2;`);
  };
  count = Math.round(count * DENSE); const im = new THREE.InstancedMesh(g, mat, count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3();
  let n = 0, tries = 0;
  while (n < count && tries < count * 6) {
    tries++;
    const r = pick(); if (!r) continue;
    e.set((Math.random() - 0.5) * 0.3, Math.random() * Math.PI, (Math.random() - 0.5) * 0.3); q.setFromEuler(e);
    const s = 0.55 + Math.random() * 0.7; sc.set(s, s * (0.6 + Math.random() * 0.8), s);
    p.set(r[0], r[1] - 0.03, r[2]); m.compose(p, q, sc); im.setMatrixAt(n++, m);
  }
  im.count = n; im.receiveShadow = true; im.frustumCulled = cull; if (cull) im.computeBoundingSphere();
  scene.add(im); GRASS.push({ im, full: n });
  return t => (uniforms.time.value = t);
}

// Flowers: small instanced heads in a few colours
// a small flower: a thin stem, a leaf and five petals round a yellow heart (about 30 cm)
function flowerGeo(hex) {
  const P = [], C = [], col = new THREE.Color(hex), pale = col.clone().lerp(new THREE.Color('#ffffff'), 0.35), stem = new THREE.Color('#4a8a3e'), heart = new THREE.Color('#ffd24a');
  const tri = (p, c) => { P.push(...p.flat()); c.forEach(k => C.push(k.r, k.g, k.b)); }, H = 0.3, R = 0.075;
  tri([[-0.008, 0, 0], [0.008, 0, 0], [0, H, 0]], [stem, stem, stem]); tri([[0, 0.05, 0], [0.07, 0.13, 0.02], [0.02, 0.12, 0]], [stem, stem, stem]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, w = 0.5, p = (r, t, y) => [Math.cos(t) * r, H + y, Math.sin(t) * r]; tri([p(0.012, a, 0), p(R, a + w, 0.022), p(R * 1.15, a, 0.03)], [col, pale, pale]); tri([p(0.012, a, 0), p(R * 1.15, a, 0.03), p(R, a - w, 0.022)], [col, pale, pale]); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, q = a + 1.257; tri([[0, H + 0.025, 0], [Math.cos(q) * 0.022, H + 0.012, Math.sin(q) * 0.022], [Math.cos(a) * 0.022, H + 0.012, Math.sin(a) * 0.022]], [heart, heart, heart]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); return g;
}
export function flowerField(scene, count, pick, palette) {
  palette.forEach(c => {
    const im = new THREE.InstancedMesh(flowerGeo(c), new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: new THREE.Color(c), emissiveIntensity: 0.12, gradientMap: toon('#fff').gradientMap }), Math.ceil(count / palette.length));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), p = new THREE.Vector3(); let n = 0, tries = 0;
    while (n < im.count && tries < im.count * 8) { tries++; const r = pick(); if (!r) continue; e.set((Math.random() - 0.5) * 0.5, Math.random() * 6.28, (Math.random() - 0.5) * 0.5); sc.setScalar(0.8 + Math.random() * 0.7); m.compose(p.set(r[0], r[1] - 0.02, r[2]), q.setFromEuler(e), sc); im.setMatrixAt(n++, m); }
    im.count = n; im.computeBoundingSphere(); scene.add(im); GRASS.push({ im, full: n });
  });
  return [];
}

function waterMaterial(depthTex, area) {
  return new THREE.ShaderMaterial({
    transparent: true, fog: true,
    uniforms: Object.assign(THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 }, depth: { value: depthTex }, area: { value: new THREE.Vector4(...area) } }]), { uMirror: LIGHTFX.uMirror, uDay: LIGHTFX.uDay, tMirror: LIGHTFX.tMirror, uRes: LIGHTFX.uRes, uSun: LIGHTFX.sunDir, uSunC: LIGHTFX.uSunC }),
    vertexShader: `uniform float time; varying vec2 wuv; varying vec3 wpos; #include <fog_pars_vertex>
      void main(){ vec3 p = position; vec4 w = modelMatrix * vec4(p,1.0);
        w.y += sin(w.x*0.25 + time*1.2)*0.05 + cos(w.z*0.3 + time*0.9)*0.05; wpos = w.xyz;
        vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition; #include <fog_vertex> }`.replace(/#include <fog_pars_vertex>/, '\n#include <fog_pars_vertex>\n').replace(/#include <fog_vertex>/, '\n#include <fog_vertex>\n'),
    fragmentShader: `uniform float uMirror, uDay; uniform sampler2D tMirror; uniform vec2 uRes; uniform vec3 uSun, uSunC; uniform float time; uniform sampler2D depth; uniform vec4 area; varying vec3 wpos; #include <fog_pars_fragment>
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){
        vec2 uv = (wpos.xz - area.xy) / area.zw;
        float d = (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) ? 1.0 : texture2D(depth, uv).r;
        vec3 shallow = vec3(0.36, 0.86, 0.82), deep = vec3(0.10, 0.36, 0.62);
        vec3 c = mix(shallow, deep, smoothstep(0.0, 0.55, d));
        float ripple = n(wpos.xz * 0.6 + vec2(time * 0.25, time * 0.18)) * n(wpos.xz * 1.3 - vec2(time * 0.2, 0.0));
        c += vec3(1.0, 0.95, 0.85) * smoothstep(0.42, 0.6, ripple) * 0.25;                     // sparkles
        if (uMirror > 0.5) {   // Ultra: the sky, trees and hills mirrored in moving water, and the sun glittering on it
          float cd = distance(cameraPosition, wpos), wv = 1.0 / (1.0 + cd * 0.02); vec2 g = vec2(0.0); vec2 q = wpos.xz;
          g += vec2(n(q * 1.1 + time * 0.5) - n(q * 1.1 + vec2(0.35, 0.0) + time * 0.5), n(q * 1.1 + time * 0.5) - n(q * 1.1 + vec2(0.0, 0.35) + time * 0.5)) * 1.1;
          g += vec2(n(q * 3.1 - time * 0.7) - n(q * 3.1 + vec2(0.3, 0.0) - time * 0.7), n(q * 3.1 - time * 0.7) - n(q * 3.1 + vec2(0.0, 0.3) - time * 0.7)) * 0.5;
          vec3 N = normalize(vec3(g.x * wv, 1.0, g.y * wv)), V = normalize(cameraPosition - wpos);
          vec3 refl = texture2D(tMirror, clamp(vec2(gl_FragCoord.x / uRes.x, 1.0 - gl_FragCoord.y / uRes.y) + N.xz * 0.055 * wv, 0.002, 0.998)).rgb;
          float fr = 0.06 + 0.74 * pow(1.0 - max(dot(N, V), 0.0), 3.0);
          c = mix(c, refl / mix(vec3(0.3, 0.36, 0.5), vec3(1.0), uDay), fr * smoothstep(0.0, 0.05, d));
          c += uSunC * pow(max(dot(N, normalize(V + uSun)), 0.0), 260.0) * 2.2;
        }
        float shore = 1.0 - smoothstep(0.0, 0.08, d);
        float foam = shore * smoothstep(0.35, 0.65, sin(d * 90.0 - time * 2.2) * 0.5 + 0.5 + n(wpos.xz * 2.0) * 0.4);
        c = mix(c, vec3(1.0), clamp(foam + shore * 0.35, 0.0, 1.0));
        gl_FragColor = vec4(c * mix(vec3(0.12, 0.17, 0.32), vec3(1.0), uDay), mix(0.72, 0.92, smoothstep(0.0, 0.4, d)));   // dark blue at night
        #include <fog_fragment>
      }`.replace(/#include <fog_pars_fragment>/, '\n#include <fog_pars_fragment>\n').replace(/#include <fog_fragment>/, '\n#include <fog_fragment>\n'),
  });
}

const WATERS = [];
export function buildWorld(scene, dense = 1) {
  DENSE = dense;
  const colliders = [];
  const updaters = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const put = (name, x, z, rot = 0, scale = 1, colR = 0, yOff = 0) => {
    const o = envObj(name, x, height(x, z) + yOff, z, rot, scale); if (!o) return null; seat(o, height, yOff);
    o.userData.static = true; scene.add(o); const cr = colR || (/bush|grass|flower/.test(name) ? 0 : 0.45);   // every solid prop blocks you, not just the big ones
    if (name === 'dock') { addDeck(o); return o; }   // you walk on docks, they don't block you
    if (cr) { const cs = propColliders(name, o, solidRadius(name, o, cr * scale)), c = cs[0];
      if (/giant|oak|pine|palm|deadtree/.test(name)) { _cb.setFromObject(o); c.camR = 0.32 * Math.min(_cb.max.x - _cb.min.x, _cb.max.z - _cb.min.z); }   // the camera keeps out of the crown and roots
      colliders.push(...cs); } return o;
  };

  scene.background = new THREE.Color('#9fd2ff');
  scene.fog = new THREE.Fog('#cfe8fb', 50, 190);

  // painted sky with sun and clouds (follows the player)
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { time: { value: 0 }, night: { value: 0 }, rain: { value: 0 }, sunDir: { value: new THREE.Vector3(-0.5, 0.35, 0.6) }, top: { value: new THREE.Color('#5a78c8') }, mid: { value: new THREE.Color('#f8c890') }, low: { value: new THREE.Color('#ffe2b8') } },
    vertexShader: SKY_VERT, fragmentShader: SKY_FRAG });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), skyMat); scene.add(sky);
  skyMat.depthTest = false; sky.renderOrder = -1000; sky.frustumCulled = false;   // always drawn first, behind everything

  // light: warm low sun, sky fill, cool rim
  const hemi = new THREE.HemisphereLight(0xffe8d0, 0x5a4a70, 1.05); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd0a0, 2.6);
  sun.position.set(-30, 40, 30); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera; sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 140;
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
  scene.add(sun); scene.add(sun.target);
  const rim = new THREE.DirectionalLight(0xa8c8ff, 0.8); rim.position.set(30, 20, -40); scene.add(rim);

  // ground with painterly colour patches
  const size = 170, seg = 140;
  const gg = new THREE.PlaneGeometry(size, size, seg, seg); gg.rotateX(-Math.PI / 2);
  const pos = gg.attributes.position, colors = [];
  const sand = new THREE.Color('#f2d8a4'), sandWet = new THREE.Color('#d8b886'), grass = new THREE.Color('#78b85a'), grass2 = new THREE.Color('#9ccc64'), grass3 = new THREE.Color('#5a9a50'), cliff = new THREE.Color('#a8927a'), dirt = new THREE.Color('#c8a070'), plaza = new THREE.Color('#c8bca8');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), hh = coastHeight(x, z);
    pos.setY(i, hh);
    const n1 = Math.sin(x * 0.21 + Math.cos(z * 0.13) * 2) * Math.cos(z * 0.17 + Math.sin(x * 0.09) * 2);
    let c = grass.clone().lerp(n1 > 0 ? grass2 : grass3, Math.abs(n1) * 0.6);
    const beach = smooth(0.95, 0.35, hh) * (z > 18 || hh < 0.6 ? 1 : 0.5);
    c.lerp(sand, beach); if (hh < 0.1) c.lerp(sandWet, smooth(0.1, -0.3, hh));
    if (z < -32) c.lerp(cliff, smooth(-32, -42, z) * 0.7);
    if (onPath(x, z)) c.lerp(dirt, 0.75);
    if (Math.hypot(x, z) < 8.5) c.lerp(plaza, 0.55);
    colors.push(c.r, c.g, c.b);
  }
  gg.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3)); gg.computeVertexNormals(); slopeTint(gg, '#9a8268');
  const ground = new THREE.Mesh(gg, groundFx(new THREE.MeshToonMaterial({ vertexColors: true, map: groundTexture('grass', 170), gradientMap: toon('#fff').gradientMap })));
  ground.receiveShadow = true; scene.add(ground);

  // sea with shallow-to-deep colour, sparkles and moving foam at the shore
  const AREA = [-95, -95, 190, 190], DN = 192, dd = new Uint8Array(DN * DN * 4);
  for (let j = 0; j < DN; j++) for (let i = 0; i < DN; i++) {
    const x = AREA[0] + (i + 0.5) / DN * AREA[2], z = AREA[1] + (j + 0.5) / DN * AREA[3];
    const d = Math.min(1, Math.max(0, (WATER_Y - height(x, z)) / 3.2)); const k = (j * DN + i) * 4;
    dd[k] = dd[k + 1] = dd[k + 2] = d * 255; dd[k + 3] = 255;
  }
  const depthTex = new THREE.DataTexture(dd, DN, DN, THREE.RGBAFormat); depthTex.magFilter = depthTex.minFilter = THREE.LinearFilter; depthTex.needsUpdate = true;
  const waterMat = waterMaterial(depthTex, AREA);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 435, 140, 80), waterMat);
  water.rotation.x = -Math.PI / 2; water.position.set(0, WATER_Y, 132.5); scene.add(water); WATERS.push(water);
  updaters.push((dt, t) => (waterMat.uniforms.time.value = t));

  // ---------- village: plaza, well, cottages, lamps, fences ----------
  put('well', 0, 0, 0.3, 1, 1.4);
  const houses = [[-10, -9, 0.75], [10, -10, -0.75], [-14, 3, 1.57], [14, 2, -1.57], [-8, 12, 2.5], [9, 12.5, -2.5]];
  houses.forEach(([x, z, r], i) => put('cottage' + (i % 3), x, z, r, 1, 2.9));
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.2; put('lamp', Math.cos(a) * 8.6, Math.sin(a) * 8.6, -a, 1, 0.25); }
  // bell post
  const trunkM = toon('#6a4a30');
  const bellPost = new THREE.Group();
  for (const s of [-1, 1]) { const p = inked(new THREE.CylinderGeometry(0.1, 0.12, 3, 8), trunkM); p.position.set(0.8 * s, 1.5, 0); bellPost.add(p); }
  const beam = inked(new THREE.BoxGeometry(1.9, 0.2, 0.2), trunkM); beam.position.y = 3; bellPost.add(beam);
  const bell = inked(new THREE.CylinderGeometry(0.2, 0.45, 0.6, 14), toon('#d9a441', 0x6a4a10, 0.3)); bell.position.y = 2.55; bellPost.add(bell);
  bellPost.position.set(5, height(5, 5), 5); scene.add(bellPost); colliders.push({ x: 5, z: 5, r: 0.9 });
  // fences around gardens
  [[-19, -6, 0.3], [-21, 8, 1.6], [19, -6, -0.3], [21, 8, 1.6], [-3, 18, 0], [3, -17, 0]].forEach(([x, z, r]) => put('fence', x, z, r, 1, 0.6));
  // stone path tiles along the roads
  const tileGeo = new THREE.CylinderGeometry(0.55, 0.6, 0.12, 7), tileM = toon('#a89a84');
  const tiles = new THREE.InstancedMesh(tileGeo, tileM, 900); let nt = 0; const tm = new THREE.Matrix4(), tq = new THREE.Quaternion();
  for (let x = -60; x < 60; x += 1.05) for (let z = -48; z < 32; z += 1.05) {
    if (nt >= 900 || !onPath(x, z) || Math.hypot(x, z) < 8.5 || rnd() < 0.35) continue;
    const jx = x + (rnd() - 0.5) * 0.4, jz = z + (rnd() - 0.5) * 0.4;
    tq.setFromEuler(new THREE.Euler(0, rnd() * 3, 0)); tm.compose(new THREE.Vector3(jx, height(jx, jz) + 0.02, jz), tq, new THREE.Vector3(1, 1, 1)); tiles.setMatrixAt(nt++, tm);
  }
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; for (const r of [3.5, 6.2]) { if (nt >= 900) break; tq.setFromEuler(new THREE.Euler(0, rnd() * 3, 0)); tm.compose(new THREE.Vector3(Math.cos(a) * r, height(0, 0) + 0.02, Math.sin(a) * r), tq, new THREE.Vector3(1.1, 1, 1.1)); tiles.setMatrixAt(nt++, tm); } }
  tiles.count = nt; tiles.receiveShadow = true;   // stone plates removed: the dirt paths are painted into the ground instead

  // ---------- lighthouse knoll ----------
  put('lighthouse', -30, 22, 0.5, 1, 2.2, -0.1);
  const lampGlow = new THREE.PointLight(0xffd080, 2, 30); lampGlow.position.set(-30, height(-30, 22) + 17.4, 22); scene.add(lampGlow);
  const beamM = new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending });
  const beamC = new THREE.Mesh(new THREE.ConeGeometry(3, 26, 16, 1, true), beamM); beamC.rotation.z = Math.PI / 2; beamC.position.x = 13;
  const beamPivot = new THREE.Group(); beamPivot.userData.dynamic = true; beamPivot.position.set(-30, height(-30, 22) + 11.6, 22); beamPivot.add(beamC); scene.add(beamPivot);
  updaters.push(dt => (beamPivot.rotation.y += dt * 0.6));
  put('bush1', -26, 25, 0, 1.1); put('bush0', -34, 19, 0, 1); put('fence', -24, 26, 0.5);

  // ---------- beach: dock, boats, palms, rocks ----------
  put('dock', 12, 36.5, Math.PI / 2, 1.3, 0, -0.1);
  const pierEnd = put('dock', 12, 43, Math.PI / 2, 1.3, 0, 0);
  if (pierEnd) pierEnd.position.y = WATER_Y + 0.15;
  const boats = [put('boat0', 18, 44, 0.3, 1.2), put('boat1', 7, 45, -0.4, 1.1), put('boat0', 24, 49, 1.2, 1.4)].filter(Boolean);
  boats.forEach(b => { if (b) b.userData.dynamic = true; });
  boats.forEach(b => { b.position.y = WATER_Y - 0.15; b.userData.o = rnd() * 6; });
  updaters.push((dt, t) => boats.forEach(b => { b.position.y = WATER_Y - 0.15 + Math.sin(t * 1.1 + b.userData.o) * 0.08; b.rotation.z = Math.sin(t * 0.9 + b.userData.o) * 0.05; }));
  [[-14, 27], [20, 27], [27, 24], [-6, 29], [31, 20], [-20, 26], [36, 14]].forEach(([x, z], i) => put('palm0', x, z, rnd() * 6, 0.85 + rnd() * 0.35, 0.4));
  for (let i = 0; i < 9; i++) { const x = rnd() * 60 - 30, z = 30 + rnd() * 7; if (Math.abs(x - 12) < 4) continue; put('rock' + (i % 2), x, z, rnd() * 6, 0.4 + rnd() * 0.6, 0.8); }

  // ---------- woods around the island ----------
  for (let i = 0; i < 130; i++) {
    const a = rnd() * Math.PI * 2, r = 20 + rnd() * 38;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (z > 22 || height(x, z) < 0.65 || onPath(x, z, 3.2)) continue;
    if (Math.hypot(x - 32, z - 4) < 10 || Math.hypot(x + 38, z + 8) < 8 || Math.hypot(x + 30, z - 22) < 10 || houses.some(h => Math.hypot(x - h[0], z - h[1]) < 5)) continue;
    const kind = z < -20 ? (rnd() < 0.7 ? 'pine0' : 'oak0') : ['oak0', 'oak1', 'oak2', 'pine0'][Math.floor(rnd() * 4)];
    put(kind, x, z, rnd() * 6, 0.8 + rnd() * 0.5, 0.6);
    if (rnd() < 0.5) put('bush' + Math.floor(rnd() * 3), x + (rnd() - 0.5) * 4, z + (rnd() - 0.5) * 4, rnd() * 6, 0.8 + rnd() * 0.5);
  }
  for (let i = 0; i < 14; i++) { const x = -38 + (rnd() - 0.5) * 16, z = -8 + (rnd() - 0.5) * 16; put('rock' + (i % 2), x, z, rnd() * 6, 0.5 + rnd() * 0.8, 0.9); }

  // ---------- ruins: north gate arch, meadow and cove ruins ----------
  put('arch', 0, -36, 0, 1, 0);
  colliders.push({ x: 2.2, z: -36, r: 0.7 }, { x: -2.2, z: -36, r: 0.7 });
  put('arch', -34, -4, 1.2, 0.9); colliders.push({ x: -34 + Math.cos(1.2) * 2, z: -4 - Math.sin(1.2) * 2, r: 0.7 }, { x: -34 - Math.cos(1.2) * 2, z: -4 + Math.sin(1.2) * 2, r: 0.7 });
  put('arch', 30, 14, -0.6, 0.9); colliders.push({ x: 30 + Math.cos(-0.6) * 2, z: 14 - Math.sin(-0.6) * 2, r: 0.7 }, { x: 30 - Math.cos(-0.6) * 2, z: 14 + Math.sin(-0.6) * 2, r: 0.7 });
  [[-36, -12, 0], [-30, 2, 2], [-42, 0, 1], [26, 10, 0], [36, 16, 1], [-6, -34, 2], [6, -34, 2], [-20, 20, 1], [14, -16, 0], [40, -2, 1]].forEach(([x, z, v]) => put('pillar' + v, x, z, rnd() * 6, 1, 0.7));
  // boulders blocking the north path until two bonds are made
  const gateRocks = [];
  for (let i = -3; i <= 3; i++) { const x = i * 1.6, z = -45 + Math.abs(i) * 0.3; const from = colliders.length, o = put('rock' + (i & 1), x, z, rnd() * 6, 1.4); if (o) { o.userData.static = false; o.userData.dynamic = true; } colliders.push({ x, z, r: 1.2 }); gateRocks.push({ mesh: o, cols: colliders.slice(from) }); }

  // ---------- grass and flowers ----------
  const grassPick = () => {
    const x = (Math.random() - 0.5) * 120, z = (Math.random() - 0.5) * 120, hh = height(x, z);
    if (hh < 0.75 || z > 26 || onPath(x, z, 1.4) || Math.hypot(x, z) < 9.5 || Math.hypot(x + 30, z - 22) < 3) return null;
    for (const c of colliders) if (Math.hypot(x - c.x, z - c.z) < c.r * 0.8) return null;
    return [x, hh, z];
  };
  const grassT = grassField(scene, 60000, grassPick, ['#4a8a3e', '#b8e07a']);
  updaters.push((dt, t) => grassT(t));
  // the meadow gets taller, denser grass and lots of flowers
  const meadowPick = () => { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 12, x = 32 + Math.cos(a) * r, z = 4 + Math.sin(a) * r; const hh = height(x, z); return hh > 0.7 ? [x, hh, z] : null; };
  const meadowT = grassField(scene, 14000, meadowPick, ['#5a9a3e', '#e8f08a'], 1.6); updaters.push((dt, t) => meadowT(t));
  flowerField(scene, 2600, () => (Math.random() < 0.45 ? meadowPick() : grassPick()), ['#ff8ab0', '#ffe070', '#ffffff', '#b08aff', '#ff9a5a']);

  // floating crystal islands and a fallen Primal in the sea (epic backdrop)
  const crysM = toon('#cfe9ff', 0x7fc8ff, 0.8), rockM2 = toon('#8f8276');
  const skyCrystals = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(2 + rnd() * 2, 1), rockM2); r.scale.y = 0.6; g.add(r);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4, 7), rockM2); tip.rotation.x = Math.PI; tip.position.y = -2.6; g.add(tip);
    for (let k = 0; k < 3; k++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.6 + rnd() * 0.6, 0), crysM); c.scale.y = 2.2; c.position.set((rnd() - 0.5) * 2.5, 1.8, (rnd() - 0.5) * 2.5); g.add(c); }
    const bushTop = envObj('bush' + (i % 3), 0, 1.1, 0, 0, 1.6); if (bushTop) g.add(bushTop);
    const a = (i / 9) * Math.PI * 2, d = 80 + rnd() * 40;
    g.position.set(Math.cos(a) * d, 30 + rnd() * 22, Math.sin(a) * d); g.userData.base = g.position.y; g.userData.o = rnd() * 6;
    g.userData.dynamic = true; scene.add(g); skyCrystals.push(g);
  }
  updaters.push((dt, t) => skyCrystals.forEach(g => { g.position.y = g.userData.base + Math.sin(t * 0.3 + g.userData.o) * 1.2; g.rotation.y += dt * 0.03; }));
  const bone = toon('#efe6d2'), boneDark = toon('#c9bda2');
  const fallen = new THREE.Group();
  for (let i = 0; i < 7; i++) { const rib = new THREE.Mesh(new THREE.TorusGeometry(9 - Math.abs(i - 3) * 0.9, 0.7, 10, 24, Math.PI * 0.9), i % 2 ? bone : boneDark); rib.position.set(0, -1, i * 5 - 15); rib.rotation.z = 0.08; fallen.add(rib); }
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 40, 10), boneDark); spine.rotation.x = Math.PI / 2; spine.position.set(0, 7.5, 0); fallen.add(spine);
  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(5, 1), bone); skull.position.set(0, 4, 24); skull.scale.set(1, 0.8, 1.4); fallen.add(skull);
  for (const sd of [-1, 1]) { const horn = new THREE.Mesh(new THREE.ConeGeometry(1.4, 14, 10), boneDark); horn.position.set(4 * sd, 12, 22); horn.rotation.set(-0.5, 0, -0.5 * sd); fallen.add(horn); }
  const eyeGlow = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), toon('#9fe8ff', 0x5fd0ff, 2)); eyeGlow.position.set(0, 4.5, 31); fallen.add(eyeGlow);
  fallen.position.set(110, WATER_Y, 5); fallen.rotation.y = -0.5; scene.add(fallen);

  // the Thornwood (its own area north of the gate)
  buildRoads(scene);
  buildOpenWorld(scene, put, colliders, updaters);
  // trees, rocks and bushes along the roads (kept off the path)
  ROADS.forEach((R, ri) => {
    let k = ri * 7 + 3; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
    for (let z = R.z0 - 20; z > R.z1 + 20; z -= 6.5) for (const side of [-1, 1]) {
      const d = 11 + rnd() * 18, x = roadCenter(R, z) + side * d, name = R.trees[(rnd() * R.trees.length) | 0];
      if (rnd() < 0.78) put(name, x, z + (rnd() - 0.5) * 4, rnd() * 6.28, 0.8 + rnd() * 0.5, /rock|obsidian/.test(name) ? 1.2 : 0.5);
    }
  });
  const tw = buildThornwood(scene, colliders, updaters);
  const av = buildAshveil(scene, colliders, updaters);

  // ---------- fireflies (night) and rain ----------
  const ffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); const r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,220,1)'); r.addColorStop(1, 'rgba(255,255,200,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const ffMat = new THREE.SpriteMaterial({ map: ffTex, color: 0xd8ff8a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 });
  const flies = [];
  for (let i = 0; i < 90; i++) { const f = new THREE.Sprite(ffMat); f.scale.setScalar(0.16); f.userData = { o: Math.random() * 9, r: 3 + Math.random() * 10 }; scene.add(f); flies.push(f); }
  const RAIN_N = 2200, rainGeo = new THREE.BufferGeometry(), rainPos = new Float32Array(RAIN_N * 6);
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xc8dcf0, transparent: true, opacity: 0 });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat); rainLines.frustumCulled = false; scene.add(rainLines);
  const drops = Array.from({ length: RAIN_N }, () => ({ x: (Math.random() - 0.5) * 50, y: Math.random() * 22, z: (Math.random() - 0.5) * 50 }));
  let rain = 0, rainGoal = 0, weatherT = 60 + Math.random() * 120;
  const daySky = [new THREE.Color('#2f6fe0'), new THREE.Color('#9fd2ff'), new THREE.Color('#b4d8f2')];   // clear bold-toon blue
  const sunsetSky = [new THREE.Color('#4a4a98'), new THREE.Color('#ffa86a'), new THREE.Color('#ffd8a0')];
  const nightSky = [new THREE.Color('#060a1c'), new THREE.Color('#18224a'), new THREE.Color('#2a3260')];
  const tmpC = [new THREE.Color(), new THREE.Color(), new THREE.Color()];
  const sunCol = new THREE.Color(), fogCol = new THREE.Color();

  const coastFog = { color: new THREE.Color('#cfe8fb'), near: 50, far: 190 }, twFog = { color: new THREE.Color('#4a6a62'), near: 14, far: 90 };
  const avFog = { color: new THREE.Color('#5a3a30'), near: 16, far: 85 }, avSky = [new THREE.Color('#2a1a1e'), new THREE.Color('#8a4a30'), new THREE.Color('#c87a4a')];
  const coastSky = [new THREE.Color('#5a78c8'), new THREE.Color('#f8c890'), new THREE.Color('#ffe2b8')], twSky = [new THREE.Color('#2a4a5a'), new THREE.Color('#6a9a88'), new THREE.Color('#9ac0a0')];
  return {
    colliders, sun, tw,
    setQuality(q) {
      const k = { min: 0, low: 0.15, medium: 0.45, high: 0.75, ultra: 1 }[q] ?? 1;
      GRASS.forEach(g => { g.im.count = Math.floor(g.full * k); g.im.visible = g.im.count > 0; });
      sun.castShadow = q !== 'low' && q !== 'min';
      const big = q === 'high' || q === 'ultra', size = q === 'ultra' ? 4096 : big ? 2048 : 1024;
      const sr = q === 'ultra' ? 64 : big ? 40 : 28; sun.shadow.camera.left = sun.shadow.camera.bottom = -sr; sun.shadow.camera.right = sun.shadow.camera.top = sr; sun.shadow.camera.updateProjectionMatrix();
      if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
      coastFog.far = q === 'min' ? 58 : q === 'low' ? 115 : q === 'medium' ? 160 : q === 'ultra' ? 400 : 220; coastFog.near = q === 'ultra' ? 90 : 50; twFog.far = q === 'min' ? 50 : q === 'low' ? 65 : q === 'ultra' ? 160 : 100; avFog.far = q === 'min' ? 58 : q === 'ultra' ? 170 : 95;
    },
    // the sky dome must sit inside the camera's view distance (on Minimum it is short), or it disappears
    get waters() { return WATERS; }, get sun() { return sun; }, get hemi() { return hemi; },
    setSkyCenter(p) { sky.position.copy(p); },   // around the camera, so no side of it is ever cut off
    setSkyRadius(r) { sky.scale.setScalar(r / 300); },
    openGate() { gateRocks.forEach(g => { if (g.mesh) scene.remove(g.mesh); for (const c of g.cols) { const i = colliders.indexOf(c); if (i >= 0) colliders.splice(i, 1); } }); gateRocks.length = 0; },
    get raining() { return rain > 0.3; },
    setRain(v) { rain = rainGoal = v; weatherT = 200; },
    // hour: 0..24. Drives the sun, sky colours, light, stars, glowing windows, fireflies and rain.
    update(dt, t, focus, hour = 16, cam = null) {
      updaters.forEach(u => u(dt, t)); LIGHTFX.uT.value = t;
      skyMat.uniforms.time.value = t;
      const ang = (hour - 6) / 12 * Math.PI, sy = Math.sin(ang);                        // sun height: 0 at 6h/18h, 1 at noon
      const sunDir = new THREE.Vector3(Math.cos(ang) * 0.8, Math.max(-0.4, sy), 0.45).normalize();
      const night = 1 - smooth(-0.18, 0.12, sy), dusk = smooth(0.45, 0.05, Math.abs(sy)) * (1 - night * 0.6);
      // weather: rain comes and goes
      weatherT -= dt; if (weatherT <= 0) { rainGoal = rainGoal > 0 ? 0 : (Math.random() < 0.35 ? 1 : 0); weatherT = 90 + Math.random() * 150; }
      rain += (rainGoal - rain) * Math.min(1, dt * 0.25);
      av.update(dt, t, focus);
      const inAv = inAshveil(focus.z), inTw = inThornwood(focus.z) && !inAv, f = inAv ? avFog : inTw ? twFog : coastFog, k = Math.min(1, dt * 2);
      for (let i = 0; i < 3; i++) {
        tmpC[i].copy(daySky[i]).lerp(sunsetSky[i], dusk).lerp(nightSky[i], night);
        if (inTw) tmpC[i].lerp(twSky[i], 0.6 * (1 - night * 0.5));
        if (inAv) tmpC[i].lerp(avSky[i], 0.75 * (1 - night * 0.4));
        skyMat.uniforms[['top', 'mid', 'low'][i]].value.lerp(tmpC[i], k);
      }
      skyMat.uniforms.sunDir.value.copy(sunDir); skyMat.uniforms.night.value = night; skyMat.uniforms.rain.value = rain;
      fogCol.copy(tmpC[1]).lerp(tmpC[2], 0.5); if (inTw || inAv) fogCol.lerp(f.color, 0.55); fogCol.lerp(new THREE.Color('#8a949c'), rain * 0.5 * (1 - night * 0.6));
      scene.fog.color.lerp(fogCol, k);
      const far = f.far * (1 - rain * 0.35); scene.fog.near += (f.near * (1 - rain * 0.4) - scene.fog.near) * k; scene.fog.far += (far - scene.fog.far) * k;
      // lights: warm sun by day, orange at dusk, pale blue moonlight at night
      sunCol.set('#ffe6c8').lerp(new THREE.Color('#ff9a50'), dusk).lerp(new THREE.Color('#8aa0d8'), night);
      sun.color.copy(sunCol); sun.intensity = (2.6 * (1 - night) + 0.62 * night) * (1 - rain * 0.55);
      hemi.intensity = (1.05 - night * 0.5 + (inAv ? 0.6 : 0)) * (1 - rain * 0.2);   // night and the Ashveil stay readable
      hemi.color.set('#ffe8d0').lerp(new THREE.Color('#7088cc'), night); if (inAv) hemi.color.lerp(new THREE.Color('#ffa070'), 0.4);
      const lightDir = night > 0.5 ? sunDir.clone().multiply(new THREE.Vector3(-1, -1, 1)) : sunDir;   // the moon casts the shadows at night
      sun.position.set(focus.x + lightDir.x * 60, Math.max(8, lightDir.y * 60), focus.z + lightDir.z * 60);
      sun.target.position.set(focus.x, 0, focus.z);
      if (sun.castShadow) {   // move the shadow picture in whole pixels, so shadow edges stay still while you walk
        const px = (sun.shadow.camera.right * 2) / sun.shadow.mapSize.x, R = new THREE.Vector3(-lightDir.z, 0, lightDir.x).normalize(), D = lightDir.clone(), U = new THREE.Vector3().crossVectors(D, R).normalize(), T = sun.target.position;
        const a = T.dot(R), b = T.dot(U), da = Math.round(a / px) * px - a, db = Math.round(b / px) * px - b; T.addScaledVector(R, da).addScaledVector(U, db); sun.position.addScaledVector(R, da).addScaledVector(U, db);
      }
      setGlowBoost(1 + night * 1.6);
      LIGHTFX.uCloud.value = 0.3 * (1 - night) * (1 - rain * 0.7) * (inAv ? 0.5 : inTw ? 0.7 : 1);
      LIGHTFX.uRim.value.copy(sunCol).multiplyScalar(1 - rain * 0.5); LIGHTFX.sunDir.value.copy(lightDir); LIGHTFX.uDay.value = (1 - night) * (1 - rain * 0.3); LIGHTFX.uSunC.value.copy(sunCol).multiplyScalar(1 - rain * 0.8); LIGHTFX.uSunV.value.copy(lightDir); if (cam) LIGHTFX.uSunV.value.transformDirection(cam.matrixWorldInverse);
      // fireflies near the player at night
      ffMat.opacity = night * (1 - rain) * 0.75;
      flies.forEach(fl => { const u = fl.userData; fl.position.set(focus.x + Math.cos(t * 0.2 + u.o) * u.r, height(focus.x, focus.z) + 0.6 + Math.sin(t * 0.9 + u.o * 2) * 0.6 + (u.o % 1.5), focus.z + Math.sin(t * 0.17 + u.o * 1.3) * u.r); });
      // rain streaks around the camera
      rainMat.opacity = rain * 0.55;
      if (rain > 0.02) {
        for (let i = 0; i < RAIN_N; i++) {
          const d = drops[i]; d.y -= dt * 24; if (d.y < -2) { d.y = 20; d.x = (Math.random() - 0.5) * 50; d.z = (Math.random() - 0.5) * 50; }
          const x = focus.x + d.x, z = focus.z + d.z, y = height(focus.x, focus.z) + d.y;
          rainPos.set([x, y, z, x - 0.08, y + 0.7, z - 0.05], i * 6);
        }
        rainGeo.attributes.position.needsUpdate = true;
      }
    },
  };
}

// roads between the village, lighthouse, beach, meadow, cove and north gate
export function onPath(x, z, w = 1.6) {
  const seg = (ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); return Math.hypot(x - (ax + dx * t), z - (az + dz * t)); };
  const d = Math.min(seg(0, -8, 0, -46), seg(-6, 5, -27, 19), seg(3, 8, 10, 31), seg(8, 0, 26, 3), seg(-8, -2, -33, -6));
  return d < w;
}

// colliders are looked up through a coarse grid (8 m cells) instead of checking all of them for every walker
const CG = 8; let gridFor = null, gridLen = -1, grid = new Map();
function cell(x, z) { return (Math.floor(x / CG) + 1000) * 4000 + Math.floor(z / CG) + 1000; }
function buildGrid(cols) {
  grid = new Map(); gridFor = cols; gridLen = cols.length;
  for (const c of cols) {
    const r = c.r + 1;
    for (let x = Math.floor((c.x - r) / CG); x <= Math.floor((c.x + r) / CG); x++)
      for (let z = Math.floor((c.z - r) / CG); z <= Math.floor((c.z + r) / CG); z++) {
        const k = (x + 1000) * 4000 + z + 1000; let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(c);
      }
  }
}
export function nearColliders(x, z, cols) { if (cols.length < 32) return cols; if (cols !== gridFor || cols.length !== gridLen) buildGrid(cols); return grid.get(cell(x, z)) || []; }
// up: how high above the ground the body is (a jump or a glide clears low rocks and fences)
export function resolveCollisions(p, radius, colliders, up = 0) {
  for (const c of nearColliders(p.x, p.z, colliders)) {
    if (up > 0.05 && up >= (c.top ?? 7) - 0.15) continue;
    const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), min = c.r + radius;
    if (d < min && d > 0.0001) { p.x = c.x + (dx / d) * min; p.z = c.z + (dz / d) * min; }
  }
}
