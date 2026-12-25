// Primal Bond — the look of the caves: layered rock walls, columns, a paved ring and ruins, a waterfall or lava fall,
// crystal clusters, glowing plants, a shaft of light and drifting motes. Light on the rock is painted into the
// geometry (aGlow), so it costs nothing on PCs without a graphics card. All positions are local to the cave centre.
import * as THREE from 'three';
import { envObj, groundTexture, toon } from './models.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const lin = h => new THREE.Color(h).toArray();
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const sm = THREE.MathUtils.smoothstep;
const n3 = (x, y, z) => Math.sin(x * 1.1 + Math.sin(z * 0.8) * 1.3) * Math.cos(z * 0.9 + y * 0.5) * 0.5 + Math.sin(x * 2.3 + y * 1.7 - z * 1.9) * 0.3 + Math.sin(y * 3.1 + x * 3.7 + z * 2.9) * 0.2;

// the main obstacles, kept outside the 8 m square where the puzzle stone slides
const COLUMNS = [[12.6, 2.2, 1.25], [-12.4, 4.6, 1.4], [11.2, -8.6, 1.5], [-11.6, -7.4, 1.2], [10.2, 10.6, 1.3], [-9.6, 11.4, 1.1]];
const RUINS = [[5.5, 9.9, 1], [-5.2, 10.2, 0.62], [5.4, -11.6, 0.8], [-5.4, -11.6, 1.08]];
const FALL = [0, -15.2], POOL_R = 3.7;

const PAVE = `
        float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
        float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
        // paving: x = is stone, y = joint, z = shade of this slab
        vec3 paving(vec2 p){
          float r = length(p), worn = vn(p * 0.55 + 7.0) * 0.6 + vn(p * 1.9) * 0.4; vec2 id; float edge, on;
          if (r < 7.4) { float k = r / 1.2 + 0.02, ring = floor(k), n = max(5.0, floor(ring * 5.2)), a = (atan(p.y, p.x) / 6.28318 + 0.5) * n + ring * 0.37; id = vec2(ring, floor(a)); float w = 6.28318 * r / n; edge = min(min(fract(k), 1.0 - fract(k)) * 1.2, min(fract(a), 1.0 - fract(a)) * w); on = 1.0 - smoothstep(5.4, 7.4, r + worn * 1.6); }
          else { vec2 q = vec2(p.x / 1.35 + step(1.0, mod(p.y / 1.05, 2.0)) * 0.5, p.y / 1.05); id = floor(q) + 40.0; vec2 f = min(fract(q), 1.0 - fract(q)) * vec2(1.35, 1.05); edge = min(f.x, f.y); on = (1.0 - smoothstep(1.7, 2.9, abs(p.x) + worn * 1.3)) * (1.0 - smoothstep(15.6, 17.4, r)); }
          float gone = step(0.86, h2(id + 3.0)) * step(2.0, r); return vec3(on * (1.0 - gone), 1.0 - smoothstep(0.03, 0.1, edge + (worn - 0.5) * 0.06), h2(id));
        }
        // what the paving does to the ground: rgb is added, a multiplies the bare ground
        vec4 paveMix(vec2 p){ vec3 v = paving(p), st = uTile * (0.62 + v.z * 0.62) * (0.82 + 0.36 * vn(p * 5.0)); return vec4(st * (1.0 - v.y) * v.x, 1.0 - v.x + v.x * v.y * 0.45); }
        vec3 paveGlow(vec2 vCp, float uT){ vec3 pv = paving(vCp), totalEmissiveRadiance = vec3(0.0);
          { float r = length(vCp), a = atan(vCp.y, vCp.x), pulse = 0.65 + 0.35 * sin(uT * 1.1);   // a carved ring in the paving, still faintly alight
            float ring = 1.0 - smoothstep(0.02, 0.055, abs(r - 3.62)), ring2 = 1.0 - smoothstep(0.02, 0.05, abs(r - 4.78)), sg = fract(a / 6.28318 * 18.0) - 0.5, id = floor(a / 6.28318 * 18.0), q = r - 4.2;
            float k1 = h2(vec2(id, 1.0)), mark = 1.0 - smoothstep(0.025, 0.055, abs(abs(sg) * 1.45 + (k1 > 0.5 ? abs(q) : q * 0.5) - 0.26)); mark *= step(abs(q), 0.34) * step(0.2, k1);
            float lit = max(max(ring, ring2), mark) * smoothstep(0.25, 0.55, vn(vCp * 0.7 + 3.0)) * pv.x; totalEmissiveRadiance += uRune * lit * 0.75 * pulse;
            vec2 cq = vCp * 0.8 + 20.0 + 0.12 * vn(vCp * 3.0); float c0 = vn(cq), crack = abs(c0 - 0.5) / max(0.3, length(vec2(vn(cq + vec2(0.06, 0.0)) - c0, vn(cq + vec2(0.0, 0.06)) - c0)) * 16.0), where = smoothstep(0.52, 0.72, vn(vCp * 0.23 + 9.0)) * (1.0 - pv.x);   // a few glowing cracks, only in some places
            totalEmissiveRadiance += uVein * where * (0.9 * (1.0 - smoothstep(0.02, 0.05, crack)) + 0.14 * (1.0 - smoothstep(0.03, 0.16, crack))); }
          return totalEmissiveRadiance; }
`;

export function dressCave(g, { R, y, fire, floor, solid, lite = null }) {
  const C = fire ? { deep: lin('#1d1a20'), mid: lin('#4a444c'), top: lin('#93756a'), dust: lin('#5d5355'), tile: lin('#94867e'), glow: lin('#ff6a1e'), glow2: lin('#ffb347'), moss: lin('#5c3a30') }
                 : { deep: lin('#16242f'), mid: lin('#3f5a63'), top: lin('#8a9a88'), dust: lin('#5c6e66'), tile: lin('#8d9488'), glow: lin('#3fd4ff'), glow2: lin('#a77bff'), moss: lin('#3f8a4c') };
  let seed = fire ? 77 : 31; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), rr = (a, b) => a + rnd() * (b - a);
  const T = { value: 0 }, glows = [];   // glows: [x, y, z, colour, reach]
  const block = (x, z, r) => solid(x, z, r);

  // ---- where things stand ----
  const clusters = []; for (const [a, big] of [[0.35, 1], [1.02, 0.7], [2.2, 0.8], [2.85, 1.1], [3.65, 0.75], [4.05, 1], [5.35, 1.1], [5.95, 0.7]]) clusters.push([Math.cos(a) * (R - 1.9), Math.sin(a) * (R - 1.9), big]);
  clusters.forEach(([x, z, b], i) => glows.push([x, floor(x, z) + 1, z, i % 2 ? C.glow2 : C.glow, 4.2 + b * 1.6]));
  glows.push([FALL[0], y + 1, FALL[1] + 1, C.glow, fire ? 8.5 : 6.5]);
  glows.push([0, y, -4, lin(fire ? '#ffb070' : '#cfe9ff'), 4.6]);   // where the light shaft lands
  glows.push([0, y + 1.5, R - 3, lin(fire ? '#ffd9a8' : '#dff3c8'), 4.5]);
  const glowAt = (x, h, z) => { const o = [0, 0, 0]; for (const [gx, gy, gz, c, r] of glows) { const d = Math.hypot(x - gx, (h - gy) * 0.8, z - gz), k = d < r ? (1 - d / r) ** 2 * 0.42 : 0; o[0] += c[0] * k; o[1] += c[1] * k; o[2] += c[2] * k; } return o; };

  // ---- rock material: painted colour + painted light ----
  // weak PCs: the paving is drawn once into two pictures instead of being worked out for every pixel of every frame
  const W = 2 * R + 14, tint = { uTile: { value: new THREE.Color(...C.tile) }, uVein: { value: new THREE.Color(...(fire ? C.glow : C.glow2)) }, uRune: { value: new THREE.Color(...C.glow) } };
  const baked = lite && [0, 1].map(k => { const rt = new THREE.WebGLRenderTarget(1024, 1024, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    const q = new FullScreenQuad(new THREE.ShaderMaterial({ depthTest: false, uniforms: tint, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform vec3 uTile, uVein, uRune;\n' + PAVE + `void main(){ vec2 p = (vUv - 0.5) * ${W.toFixed(1)}; gl_FragColor = ${k ? 'vec4(paveGlow(p, 0.6), 1.0)' : 'paveMix(p)'}; }` }));
    const was = lite.getRenderTarget(), tone = lite.toneMapping; lite.toneMapping = THREE.NoToneMapping; lite.setRenderTarget(rt); q.render(lite); lite.setRenderTarget(was); lite.toneMapping = tone; q.material.dispose(); q.dispose(); return { value: rt.texture }; });
  const BAKED = `uniform sampler2D tPave, tPGlow;\n#define FLOOR_MIX texture2D(tPave, vCp / ${W.toFixed(1)} + 0.5, -1.0)\n#define FLOOR_GLOW texture2D(tPGlow, vCp / ${W.toFixed(1)} + 0.5, -2.0).rgb * 1.25\n`;
  // weak PCs also get simple light: worked out per corner instead of per pixel
  const flat = (m, inst) => { const was = m.onBeforeCompile; m.onBeforeCompile = (sh, q) => { if (was) was(sh, q);
    sh.vertexShader = 'varying float vL;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vec3 nL = normalize(${inst ? 'mat3(instanceMatrix) * ' : ''}normal); vL = ${inst ? '0.6 + 0.32 * nL.y + 0.2 * nL.z' : '0.3 + 0.2 * nL.y + 0.1 * nL.z'};`);
    sh.fragmentShader = 'varying float vL;\n' + sh.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= vL;' + (inst ? '' : ' reflectedLight.indirectDiffuse += vGl * (0.35 + diffuseColor.rgb * 2.2);') + (m.userData.tiles ? ' reflectedLight.indirectDiffuse += FLOOR_GLOW;' : '')); }; return m; };
  const rockM = (metres, tiles) => {
    const m = lite ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshToonMaterial({ vertexColors: true, map: groundTexture('ash', metres), gradientMap: toon('#fff').gradientMap }); m.userData.tiles = tiles;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, tint, { uT: T }); if (baked) Object.assign(sh.uniforms, { tPave: baked[0], tPGlow: baked[1] });
      sh.vertexShader = 'attribute vec3 aGlow; varying vec3 vGl; varying vec2 vCp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGl = aGlow; vCp = position.xz;');
      sh.fragmentShader = 'varying vec3 vGl; varying vec2 vCp; uniform float uT; uniform vec3 uTile, uVein, uRune;\n' + (tiles ? (baked ? BAKED : PAVE + '#define FLOOR_MIX paveMix(vCp)\n#define FLOOR_GLOW paveGlow(vCp, uT)\n') : '') + sh.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>' + (tiles ? `
          { vec4 pm = FLOOR_MIX; diffuseColor.rgb = diffuseColor.rgb * pm.a + pm.rgb; }` : ''))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vGl * (0.35 + diffuseColor.rgb * 2.2);' + (tiles ? `
          totalEmissiveRadiance += FLOOR_GLOW;` : ''));
    };
    m.customProgramCacheKey = () => 'cave' + (tiles ? 1 : 0) + (lite ? 'b' : ''); return lite ? flat(m) : m;
  };
  const paint = (geo, colour) => { const p = geo.attributes.position, c = [], e = []; for (let k = 0; k < p.count; k++) { const x = p.getX(k), h = p.getY(k), z = p.getZ(k); c.push(...colour(x, h, z)); e.push(...glowAt(x, h, z)); } geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); geo.setAttribute('aGlow', new THREE.Float32BufferAttribute(e, 3)); geo.computeVertexNormals(); return geo; };
  const strata = (x, h, z) => { const b = 0.5 + 0.5 * Math.sin(h * 2.6 + n3(x * 0.3, 0, z * 0.3) * 2.2), k = n3(x * 0.6, h * 0.6, z * 0.6); let c = mix(C.deep, C.mid, 0.25 + b * 0.75); c = mix(c, C.top, Math.max(0, b - 0.72) * 2.2 * (0.6 + k * 0.4)); c = mix(c, C.moss, sm(k, 0.25, 0.6) * (fire ? 0.35 : 0.55) * (1 - sm(h, 3, 9))); const d = 1 - sm(h, 6, 14) * 0.55; return c.map(v => v * d); };

  // ---- floor: sand and bare rock, darker by the walls ----
  const fg = new THREE.PlaneGeometry(W, W, lite ? 40 : 90, lite ? 40 : 90); fg.rotateX(-Math.PI / 2); { const p = fg.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k), pd = Math.hypot(x - FALL[0], z - FALL[1]); p.setY(k, floor(x, z) - (1 - sm(pd, POOL_R - 1.2, POOL_R + 0.3)) * 0.9); } }
  g.add(new THREE.Mesh(paint(fg, (x, h, z) => { const n = n3(x * 0.8, 0, z * 0.8), r = Math.hypot(x, z); let c = mix(C.mid, C.dust, 0.5 + n * 0.5); c = mix(c, C.moss, sm(n3(x * 0.35 + 4, 1, z * 0.35), 0.2, 0.55) * 0.7); c = mix(c, C.deep, sm(r, R - 4, R + 1) * 0.6); return c; }), rockM(W, true)));

  // ---- walls and roof: stepped rock layers that lean in, no smooth dome ----
  { const NA = lite ? 60 : 110, NR = lite ? 16 : 26, H = 14.5, pos = [], idx = [];
    for (let j = 0; j <= NR; j++) for (let i = 0; i <= NA; i++) {
      const a = (i % NA) / NA * Math.PI * 2, t = j / NR, h = H * Math.sin(t * Math.PI / 2), ca = Math.cos(a), sa = Math.sin(a), bay = n3(ca * 2.4, 0, sa * 2.4) * 1.5;
      const step = ((h * 0.55 + n3(ca * 3, h * 0.1, sa * 3) * 0.6) % 1 + 1) % 1; let r = (R + 2.6 + bay) * Math.pow(Math.max(0, 1 - Math.pow(t, 3.2)), 0.5) - step * 0.95 * (1 - t) + n3(ca * 7, h * 0.9, sa * 7) * 0.45;
      if (j === NR) r = 0; pos.push(ca * Math.max(0, r), y - 1.2 + h + (t > 0.6 ? n3(ca * r * 0.6, 3, sa * r * 0.6) * 0.8 : 0), sa * Math.max(0, r)); }
    for (let j = 0; j < NR; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wg.setAttribute('uv', new THREE.Float32BufferAttribute(pos.flatMap((v, k) => k % 3 ? [] : [Math.atan2(pos[k + 2], v) / 6.283 * 2, pos[k + 1] / 40]), 2)); wg.setIndex(idx);
    const m = rockM(60, false); m.side = THREE.DoubleSide; g.add(new THREE.Mesh(paint(wg, strata), m)); }

  // ---- columns grown from floor to roof, and stone teeth hanging between them ----
  const parts = [];
  const spike = (x, z, h0, h1, r0, r1, waist, seg = 11, rows = 12) => { if (lite) { seg = Math.max(5, seg >> 1); rows = Math.max(4, rows >> 1); } const q = new THREE.CylinderGeometry(1, 1, 1, seg, rows, true), p = q.attributes.position; for (let k = 0; k < p.count; k++) { const t = p.getY(k) + 0.5, a = Math.atan2(p.getZ(k), p.getX(k)), h = h0 + (h1 - h0) * t; const r = (waist ? r0 * (0.52 + 0.9 * Math.pow(Math.abs(t - 0.45) * 1.8, 2.2)) : r0 + (r1 - r0) * Math.pow(t, 0.8)) * (1 + 0.16 * Math.sin(h * 3.2 + x) + n3(Math.cos(a) * 2 + x, h * 0.7, Math.sin(a) * 2 + z) * 0.22); p.setXYZ(k, x + Math.cos(a) * r, h, z + Math.sin(a) * r); } parts.push(q); };
  for (const [x, z, r] of COLUMNS) { spike(x, z, floor(x, z) - 0.4, y + 12.6, r * 1.25, 0, true, 14, 20); block(x, z, r * 1.12); for (let k = 0; k < 3; k++) { const a = rr(0, 6.28), d = r * 1.5; spike(x + Math.cos(a) * d, z + Math.sin(a) * d, floor(x, z) - 0.3, y + rr(0.8, 2.4), 0.42, 0.04, false, 8, 6); } }
  for (let k = 0; k < 46; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (R - 0.5), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.hypot(x, z + 4) < 3.4) continue; const top = y + 13.6 * Math.sqrt(Math.max(0.1, 1 - (r / (R + 3)) ** 4)); spike(x, z, top, top - rr(1.2, r > 8 ? 5.2 : 3), rr(0.35, 0.85), 0.03, false, 8, 7); }
  g.add(new THREE.Mesh(paint(mergeGeometries(parts), strata), Object.assign(rockM(24, false), { side: THREE.DoubleSide })));

  // ---- sculpted rocks, ruins and mushrooms (one draw call for each kind) ----
  const lots = {}; const put = (name, x, h, z, ry, s, tx = 0, tz = 0) => { if (fire && name === 'shroom0') return false; const o = envObj(name, x, h, z, ry, s); if (!o) return false; o.rotation.x = tx; o.rotation.z = tz; o.updateMatrixWorld(true); o.traverse(c => { if (c.isMesh) { const k = c.geometry.uuid + c.material.uuid; (lots[k] || (lots[k] = { c, m: [] })).m.push(c.matrixWorld.clone()); } }); return true; };
  const wallRocks = fire ? ['lavarock0', 'rock0', 'obsidian0', 'rock0'] : ['rock0', 'rock0', 'stone0', 'rock0'];
  const skip = (x, z) => Math.abs(x) < 3.6 && z > 0 || Math.hypot(x - FALL[0], z - FALL[1]) < 4.4;
  for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283 + rr(-0.06, 0.06), n = wallRocks[k % 4], tall = n === 'stone0' || n === 'obsidian0', s = tall ? rr(1.1, 1.6) : rr(1.7, 2.9), r = R - 1.1 + (tall ? 1 : 1.12) * s, x = Math.cos(a) * r, z = Math.sin(a) * r; if (skip(x, z)) continue; put(n, x, y - 0.3 - s * 0.12, z, rr(0, 6.28), s, rr(-0.1, 0.1), rr(-0.1, 0.1));
    if (k % 2) { const b = a + 0.13; put(fire && k % 4 === 1 ? 'lavarock0' : 'rock0', Math.cos(b) * (R + 2.7), y + rr(3.2, 6.5), Math.sin(b) * (R + 2.7), rr(0, 6.28), rr(1.5, 2.3)); }   // a second row, set into the wall
    if (!tall) put('shroom0', x, y - 0.4 + s * 1.85, z, rr(0, 6), rr(1, 1.7)); }
  for (const [x, z, h] of RUINS) { put('pillar0', x, floor(x, z) - 0.15, z, rr(0, 6), h, 0, h < 1 ? 0.06 : 0); block(x, z, 1.15 * h); }
  put('pillar0', -8.7, floor(-8.7, 8.6) + 0.55, 8.6, 0.6, 0.72, 0, 1.5); block(-9.4, 8.6, 0.95); block(-10.9, 8.6, 0.9);          // one has fallen
  put('stone0', 7.9, floor(7.9, -12.6) - 0.2, -12.6, 0.4, 1.25, 0, -0.07); block(7.9, -12.6, 1.05); put('stone0', -8.1, floor(-8.1, -12.4) - 0.2, -12.4, 2.4, 1.05, 0, 0.09); block(-8.1, -12.4, 0.95);
  for (let k = 0; k < 15; k++) { const a = k / 15 * 6.283, x = FALL[0] + Math.cos(a) * (POOL_R + 0.25), z = FALL[1] + Math.sin(a) * (POOL_R + 0.25); if (Math.hypot(x, z) < R + 1) put(fire ? 'lavarock0' : 'rock0', x, floor(x, z) - 0.25, z, rr(0, 6), rr(0.32, 0.55)); }
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) put(fire ? 'lavarock0' : 'rock0', s * (3.1 + k * 0.25), y + 1.2 + k * 2.9, -R - 0.4 + k * 0.2, rr(0, 6), 1.5);   // rocks framing the fall
  block(FALL[0], FALL[1], POOL_R + 0.45);
  for (const [x, z, r] of COLUMNS) for (let k = 0; k < 4; k++) { const a = rr(0, 6.28), d = r * 1.35; put('shroom0', x + Math.cos(a) * d, floor(x, z) + rr(-0.05, 0.05), z + Math.sin(a) * d, rr(0, 6), rr(0.6, 1.5)); }
  const peb = []; for (let k = 0; k < 60; k++) { const a = rnd() * 6.283, r = rr(7.6, R - 1.6), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 2.2 && z > 0) continue; const s = rr(0.06, 0.24); if (lite) { const q = new THREE.IcosahedronGeometry(s * 1.15, 0); q.scale(1, 0.75, 1).rotateY(rr(0, 6)).translate(x, floor(x, z) + s * 0.4, z); peb.push(q); } else put('rock0', x, floor(x, z) - 0.05, z, rr(0, 6), s); }   // loose stones
  if (peb.length) g.add(new THREE.Mesh(mergeGeometries(peb), new THREE.MeshToonMaterial({ color: fire ? '#6b6066' : '#6d7c80', gradientMap: toon('#fff').gradientMap })));
  const dim = new Map();
  for (const { c, m } of Object.values(lots)) { if (!dim.has(c.material)) { const M = c.material, q = lite && !M.emissiveMap ? flat(new THREE.MeshBasicMaterial({ map: M.map, color: M.color }), true) : M.clone(); if (lite && !M.emissiveMap) q.customProgramCacheKey = () => 'caverock'; else { q.onBeforeCompile = M.onBeforeCompile; q.customProgramCacheKey = M.customProgramCacheKey; } dim.set(M, q); } const im = new THREE.InstancedMesh(lite ? coarse(c.geometry) : c.geometry, dim.get(c.material), m.length); m.forEach((x, i) => im.setMatrixAt(i, x)); g.add(im); }

  // ---- crystals: six-sided points, dark at the root and bright at the tip ----
  const cry = []; const L = new THREE.Vector3(0.4, 0.75, 0.5).normalize();
  const crystal = (x, h, z, s, len, lean, dir, c) => { const body = new THREE.CylinderGeometry(0.86, 1, 0.78, 6, 1, true).translate(0, 0.39, 0), tip = new THREE.ConeGeometry(0.86, 0.22, 6, 1, true).translate(0, 0.89, 0), q = mergeGeometries([body.toNonIndexed(), tip.toNonIndexed()]);
    q.scale(s, len, s).rotateY(rr(0, 1)).rotateZ(lean).rotateY(dir).translate(x, h, z); q.computeVertexNormals(); const p = q.attributes.position, n = q.attributes.normal, o = []; for (let k = 0; k < p.count; k++) { const t = Math.min(1, Math.hypot(p.getX(k) - x, p.getY(k) - h, p.getZ(k) - z) / len), f = 0.62 + 0.55 * Math.max(0, n.getX(k) * L.x + n.getY(k) * L.y + n.getZ(k) * L.z); let v = mix(c.map(w => w * 0.12), c, t * t * 0.9 + 0.1); v = mix(v, [1, 1, 1], Math.max(0, t - 0.72) * 1.3); o.push(...v.map(w => w * f)); } q.setAttribute('color', new THREE.Float32BufferAttribute(o, 3)); cry.push(q); };
  clusters.forEach(([x, z, b], i) => { const c = i % 2 ? C.glow2 : C.glow, h = floor(x, z) - 0.2; crystal(x, h, z, 0.36 * b, 3.3 * b, 0.1, rr(0, 6), c); for (let k = 0; k < 7; k++) { const d = k / 7 * 6.283 + rr(-0.3, 0.3), q = rr(0.25, 0.6); crystal(x + Math.cos(d) * q, h, z - Math.sin(d) * q, rr(0.12, 0.26) * b, rr(0.9, 2.1) * b, -rr(0.3, 0.75), d, c); } block(x, z, 0.85); });
  for (let k = 0; k < 9; k++) { const a = rr(0, 6.28), r = R - rr(0.4, 2), x = Math.cos(a) * r, z = Math.sin(a) * r, h = y + rr(8, 10.5); for (let j = 0; j < 4; j++) crystal(x + rr(-0.4, 0.4), h, z + rr(-0.4, 0.4), rr(0.12, 0.28), rr(0.8, 2), Math.PI + rr(-0.5, 0.5), rr(0, 6), k % 2 ? C.glow2 : C.glow); }   // on the roof too
  const cm = new THREE.Mesh(mergeGeometries(cry), new THREE.MeshBasicMaterial({ vertexColors: true })); g.add(cm);

  // ---- waterfall or lava fall, and its pool ----
  const VS = 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  const NOISE = 'float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }';
  const liquid = fire ? { a: '#b81e04', b: '#ff6a14', c: '#ffe08a', sp: 0.35 } : { a: '#14688c', b: '#3fb4d8', c: '#e6fbff', sp: 1.7 };
  const U = () => ({ uT: T, A: { value: new THREE.Color(liquid.a) }, B: { value: new THREE.Color(liquid.b) }, Cc: { value: new THREE.Color(liquid.c) }, uS: { value: liquid.sp } });
  const fall = new THREE.PlaneGeometry(4.6, 10.5, 12, 14); { const p = fall.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), h = p.getY(k) / 10.5 + 0.5; p.setZ(k, -Math.pow(h, 5) * 2.4 + Math.cos(x * 0.8) * 0.35); p.setX(k, x * (1.12 - h * 0.3)); } }
  const fm = new THREE.Mesh(fall, new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: U(), vertexShader: VS, fragmentShader: `varying vec2 vUv; varying vec3 vP; uniform float uT, uS; uniform vec3 A, B, Cc; ${NOISE}
    void main(){ float x = vUv.x * 4.6, y = vUv.y * 10.5; float s = vn(vec2(x * 3.2, y * 0.42 + uT * uS)) * 0.6 + vn(vec2(x * 8.0, y * 0.9 + uT * uS * 1.6)) * 0.4; float k = floor(s * 5.0 + 0.3) / 5.0; vec3 c = mix(A, B, smoothstep(0.15, 0.55, k)); c = mix(c, Cc, smoothstep(0.62, 0.8, k)); c = mix(c, Cc, (1.0 - smoothstep(0.0, 0.16, vUv.y + (s - 0.5) * 0.12)) * 0.8);
      float e = min(vUv.x, 1.0 - vUv.x) + (vn(vec2(x * 2.0, y * 0.5 + uT * uS)) - 0.5) * 0.14; gl_FragColor = vec4(c, smoothstep(0.02, 0.07, e)); 
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` }));
  fm.position.set(FALL[0], y + 5.1, FALL[1] - 1.7); g.add(fm);
  const pool = new THREE.Mesh(new THREE.CircleGeometry(POOL_R + 0.2, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: U(), vertexShader: VS, fragmentShader: `varying vec3 vP; uniform float uT, uS; uniform vec3 A, B, Cc; ${NOISE}
    void main(){ vec2 p = vP.xz; float d = length(p - vec2(0.0, -1.5)), n = vn(p * 1.6 + vec2(uT * 0.2, uT * uS * 0.25)) * 0.6 + vn(p * 4.0 - uT * 0.25 * uS) * 0.4; float rip = sin(d * 5.0 - uT * uS * 2.4 + n * 3.0); vec3 c = mix(A, B, smoothstep(0.35, 0.65, n)); c = mix(c, Cc, smoothstep(0.75, 0.95, rip * (1.0 - d / 5.5)) * 0.6 + (1.0 - smoothstep(0.7, 1.7, d + n)) * 0.9); c = mix(c, Cc, smoothstep(${(POOL_R - 0.35).toFixed(2)}, ${POOL_R.toFixed(2)}, length(p) + (n - 0.5) * 0.4) * 0.55); gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); pool.position.set(FALL[0], floor(FALL[0], FALL[1] + 2) + 0.02, FALL[1]); g.add(pool);

  // ---- a shaft of light from a gap in the roof onto the middle of the paving ----
  const beam = new THREE.CylinderGeometry(1.3, 3.1, 13.2, 28, 1, true), sc = new THREE.Color(fire ? '#ff9a50' : '#cfe9ff');
  const bm = new THREE.Mesh(beam, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, uniforms: { uT: T, uC: { value: sc } }, vertexShader: 'varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec3 n = normalize(normalMatrix * normal); vec4 v = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(n, normalize(-v.xyz))); gl_Position = projectionMatrix * v; }',
    fragmentShader: 'varying vec2 vUv; varying float vF; uniform float uT; uniform vec3 uC; void main(){ float s = 0.75 + 0.25 * sin(vUv.x * 44.0 + uT * 0.25) * sin(vUv.x * 19.0 - uT * 0.17); gl_FragColor = vec4(uC * smoothstep(0.0, 0.9, vF) * s * (0.11 + 0.3 * vUv.y * vUv.y), 1.0); }' })); bm.position.set(0, y + 6.5, -4); g.add(bm);
  const gap = new THREE.Mesh(new THREE.CircleGeometry(1.35, 18).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: sc, fog: false })); gap.position.set(0, y + 12.6, -4); g.add(gap);

  // ---- glow-worm threads (water cave) ----
  if (!fire) { const th = [], bu = []; for (let k = 0; k < 70; k++) { const a = rnd() * 6.283, r = rr(6.5, R - 1), x = Math.cos(a) * r, z = Math.sin(a) * r, top = y + 12.4 * Math.sqrt(Math.max(0.15, 1 - (r / (R + 3)) ** 4)), len = rr(1.5, 5); th.push(x, top, z, x, top - len, z); for (let j = 0; j < 4; j++) bu.push(x, top - len * (1 - j * 0.2), z); }
    const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(th, 3)); g.add(new THREE.LineSegments(tg, new THREE.LineBasicMaterial({ color: '#2b6f7c', transparent: true, opacity: 0.6 })));
    const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(bu, 3)); g.add(new THREE.Points(bg, new THREE.PointsMaterial({ color: '#8ff5ff', size: 0.13, map: dot(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }))); }

  // ---- drifting motes: spores in the water cave, embers in the fire cave ----
  { const q = [], s = []; for (let k = 0; k < 150; k++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * (R - 1); q.push(Math.cos(a) * r, rnd() * 8, Math.sin(a) * r); s.push(rnd()); } const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); mg.setAttribute('aS', new THREE.Float32BufferAttribute(s, 1));
    const mm = new THREE.Points(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: T, uC: { value: new THREE.Color(fire ? '#ff8a3a' : '#a8f0e0') } }, vertexShader: `attribute float aS; uniform float uT; varying float vA; void main(){ vec3 p = position; p.y = mod(p.y + uT * (${fire ? '0.5 + aS * 0.6' : '0.08 + aS * 0.12'}), 8.0); p.x += sin(uT * 0.4 + aS * 40.0) * 0.6; p.z += cos(uT * 0.33 + aS * 70.0) * 0.6; vA = (0.35 + 0.65 * abs(sin(uT * (0.6 + aS) + aS * 30.0))) * smoothstep(0.0, 0.8, p.y) * (1.0 - smoothstep(6.0, 8.0, p.y)); vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; gl_PointSize = clamp((26.0 + aS * 34.0) / -v.z, 1.5, 14.0); }`,
      fragmentShader: 'varying float vA; uniform vec3 uC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(uC * vA * pow(max(0.0, 1.0 - d), 1.6), 1.0); }' })); mm.position.y = y; mm.frustumCulled = false; g.add(mm); }

  // ---- daylight in the way out ----
  const door = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color(fire ? '#ffd9a8' : '#dff3c8') } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vUv; uniform vec3 uC; void main(){ vec2 p = (vUv - vec2(0.5, 0.36)) * vec2(1.0, 0.9); float d = length(p) * 2.0; gl_FragColor = vec4(uC * (1.25 - d * 0.75), 1.0); }' })); door.position.set(0, floor(0, R - 1.2) + 2.5, R - 0.9); g.add(door);

  // two or three real lights, so people and Kin are lit by what is around them
  const gl = v => new THREE.Color(...v).lerp(new THREE.Color('#fff0dc'), fire ? 0.72 : 0.3);
  for (const [x, z, h, c, p] of [[0, -11, 3.5, gl(C.glow), 26], [9.5, 6, 4, gl(C.glow2), 16], [-9.5, 5, 4, gl(C.glow), 14]].slice(0, lite ? 1 : 3)) { const l = new THREE.PointLight(c, p, 20, 1.5); l.position.set(x, y + h, z); g.add(l); }
  return dt => { T.value += dt; };
}
// a lighter copy of a sculpted rock: nearby corners are joined and the triangles that vanish are dropped
const _co = new Map();
function coarse(g, N = 7) {
  if (_co.has(g)) return _co.get(g); g.computeBoundingBox(); const b = g.boundingBox, p = g.attributes.position, sz = b.getSize(new THREE.Vector3()), st = Math.max(sz.x, sz.y, sz.z) / N, id = [], sum = new Map(), v = new THREE.Vector3();
  for (let k = 0; k < p.count; k++) { v.fromBufferAttribute(p, k); const q = [v.x - b.min.x, v.y - b.min.y, v.z - b.min.z].map(t => Math.round(t / st)).join(); id.push(q); const e = sum.get(q) || sum.set(q, [0, 0, 0, 0]).get(q); e[0] += v.x; e[1] += v.y; e[2] += v.z; e[3]++; }
  const pos = new Float32Array(p.count * 3); for (let k = 0; k < p.count; k++) { const e = sum.get(id[k]); for (let j = 0; j < 3; j++) pos[k * 3 + j] = e[j] / e[3]; }
  const ix = g.index ? g.index.array : [...Array(p.count).keys()], out = []; for (let k = 0; k < ix.length; k += 3) { const a = ix[k], c = ix[k + 1], d = ix[k + 2]; if (id[a] !== id[c] && id[c] !== id[d] && id[a] !== id[d]) out.push(a, c, d); }
  const o = new THREE.BufferGeometry(); for (const n of Object.keys(g.attributes)) o.setAttribute(n, g.attributes[n]); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setIndex(out); _co.set(g, o); return o;
}
let _dot = null;
function dot() { if (_dot) return _dot; const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'), q = x.createRadialGradient(16, 16, 0, 16, 16, 16); q.addColorStop(0, '#fff'); q.addColorStop(0.35, 'rgba(255,255,255,.7)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 32, 32); return (_dot = new THREE.CanvasTexture(c)); }
