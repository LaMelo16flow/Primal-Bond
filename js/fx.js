// Primal Bond — combat effects: glowing particles, each Lineage with its own look.
// Forge: embers and fire · Dawn: rays and golden rings · Grief: violet wisps and smoke
// Storm: lightning and white flashes · Tide: droplets and ripples · Bloom: leaves and petals
import * as THREE from 'three';

let scene = null;
const parts = [];          // live particles
const bolts = [];          // live lightning lines
const pool = [];

function softTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,.65)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function leafTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.ellipse(32, 32, 12, 28, 0.5, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// a four-pointed flash, drawn where a blow lands
function starTex() {
  const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.translate(48, 48);
  for (const [n, L, w] of [[4, 47, 5], [4, 26, 4]]) for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * 6.2832 + (L < 40 ? 0.785 : 0)); g.beginPath(); g.moveTo(0, -L); g.quadraticCurveTo(w * 0.4, -w, w * 1.6, 0); g.lineTo(-w * 1.6, 0); g.quadraticCurveTo(-w * 0.4, -w, 0, -L); g.fill(); g.restore(); }
  g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let TEX = null, cam = null;
// ---------- shapes that belong to a blow: a sweeping blade of light, a ribbon behind anything thrown, a scorch on the ground ----------
const shapes = [];
const VS = 'varying vec2 vUv; varying vec2 vP; void main(){ vUv = uv; vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
function shapeMat(frag, core, edge, add = true) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { k: { value: 0 }, A: { value: new THREE.Color(core) }, B: { value: new THREE.Color(edge) } }, vertexShader: VS, fragmentShader: 'varying vec2 vUv; varying vec2 vP; uniform float k; uniform vec3 A, B;\n' + frag + END });
}
// the blade sweeps from one side to the other: thick in the middle, sharp at both ends, and it trails off behind the leading edge
const BLADE = `void main(){ float a = atan(vP.y, vP.x) / 2.7, r = length(vP), head = k * 1.75; float behind = head - a; if (behind < 0.0 || a < 0.0) discard;
  float wide = 0.34 * sin(clamp(a, 0.0, 1.0) * 3.1416) * smoothstep(0.75, 0.0, behind), d = (1.0 - r) / max(wide, 0.001); if (d < 0.0 || d > 1.0) discard;
  float fade = smoothstep(0.8, 0.1, behind) * (1.0 - smoothstep(0.6, 1.0, k)); gl_FragColor = vec4(mix(A * 1.6, B, smoothstep(0.1, 0.7, d)) * fade * (1.0 - d * 0.6), 1.0);`;
const SCORCH = `float h(float n){ return fract(sin(n * 91.7) * 4375.5); } void main(){ float r = length(vP), a = atan(vP.y, vP.x) / 6.28318 + 0.5; float n = a * 22.0, i = floor(n), f = fract(n) - 0.5; float len = 0.45 + 0.5 * h(i), ray = (1.0 - smoothstep(0.0, 0.32 * (1.0 - r / len), abs(f + (h(i + 3.0) - 0.5) * 0.3))) * step(r, len) * smoothstep(0.08, 0.2, r);
  float ring = 1.0 - smoothstep(0.0, 0.05, abs(r - min(0.95, k * 5.0))); float fade = 1.0 - k; gl_FragColor = vec4((mix(A, B, smoothstep(0.0, 0.6, r + k * 0.6)) * ray * fade * fade + B * ring * max(0.0, 1.0 - k * 4.0)) * 1.2, 1.0);`;
function shape(geo, mat, life) { const m = new THREE.Mesh(geo, mat); scene.add(m); shapes.push({ m, life, max: life }); return m; }
// yaw is the way the blow faces; it sweeps from right to left, or from left to right with flip = -1
export function blade(pos, yaw, tilt, radius, core, edge, life = 0.26, flip = 1) {
  const m = shape(new THREE.CircleGeometry(1, 40, 0, 2.75), shapeMat(BLADE, core, edge), life);
  m.position.copy(pos); m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2 + tilt, yaw + Math.PI, 0); m.scale.set(radius, radius * 1.0, radius); m.rotation.z = 0.2;
  if (flip < 0) { m.rotation.set(Math.PI / 2 + tilt, yaw + Math.PI, 0); m.rotation.z = -2.95; }
  return m;
}
export function scorch(pos, radius, core, edge) { const m = shape(new THREE.CircleGeometry(1, 32), shapeMat(SCORCH, core, edge), 0.9); m.position.set(pos.x, pos.y + 0.1, pos.z); m.rotation.x = -Math.PI / 2; m.scale.setScalar(radius); return m; }
const ribbons = [];
export function ribbon(core, edge, width = 0.3, N = 12) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); const u = new Float32Array(N * 4), ix = [];
  for (let i = 0; i < N; i++) { u.set([i / (N - 1), 0, i / (N - 1), 1], i * 4); if (i < N - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, shapeMat('void main(){ float e = 1.0 - abs(vUv.y * 2.0 - 1.0); gl_FragColor = vec4(mix(B, A * 1.4, e * e * (1.0 - vUv.x)) * smoothstep(0.0, 0.5, e) * (1.0 - vUv.x) * (1.0 - k), 1.0);', core, edge)); m.frustumCulled = false; m.visible = false; scene.add(m);
  const R = { m, pts: [], N, width, done: false, k: 0, push(p) { R.pts.unshift(p.clone()); if (R.pts.length > N) R.pts.pop(); } }; ribbons.push(R); return R;
}
const _d = new THREE.Vector3(), _c = new THREE.Vector3(), _s = new THREE.Vector3();
function updateShapes(dt) {
  for (let i = shapes.length - 1; i >= 0; i--) { const s = shapes[i]; s.life -= dt; s.m.material.uniforms.k.value = 1 - Math.max(0, s.life / s.max); if (s.life <= 0) { scene.remove(s.m); s.m.geometry.dispose(); s.m.material.dispose(); shapes.splice(i, 1); } }
  for (let i = ribbons.length - 1; i >= 0; i--) { const R = ribbons[i], P = R.pts;
    if (R.done) { R.k += dt * 6; R.m.material.uniforms.k.value = Math.min(1, R.k); if (P.length > 2) P.pop(); if (R.k >= 1) { scene.remove(R.m); R.m.geometry.dispose(); R.m.material.dispose(); ribbons.splice(i, 1); continue; } }
    if (P.length < 2 || !cam) continue; R.m.visible = true; const a = R.m.geometry.attributes.position;
    for (let j = 0; j < R.N; j++) { const q = Math.min(j, P.length - 1), p = P[q], n = P[Math.min(q + 1, P.length - 1)], b = P[Math.max(0, q - 1)]; _d.subVectors(b, n); _c.subVectors(cam.position, p); _s.crossVectors(_d, _c).normalize().multiplyScalar(R.width * 0.5 * (1 - j / R.N)); a.setXYZ(j * 2, p.x + _s.x, p.y + _s.y, p.z + _s.z); a.setXYZ(j * 2 + 1, p.x - _s.x, p.y - _s.y, p.z - _s.z); }
    a.needsUpdate = true; }
}
export const lookOf = type => STYLE[type] || STYLE.bloom;
const STYLE = {
  forge: { core: '#ffb040', edge: '#ff4a10', smoke: '#3a2a2a', grav: 2.5, up: 2.2 },
  dawn:  { core: '#fff6c0', edge: '#ffc840', grav: 0, up: 0.6 },
  grief: { core: '#d8a8ff', edge: '#7a30e0', smoke: '#2a1a3a', grav: -0.6, up: 0.8, swirl: true },
  storm: { core: '#ffffff', edge: '#7ab8ff', grav: 0, up: 0.3, bolt: true },
  tide:  { core: '#c8fbff', edge: '#2fb8e0', grav: 9, up: 4.5 },
  tether: { core: '#fffbe0', edge: '#ffc24a', grav: 0, up: 0.8, claws: 1 },   // the hero's own light
  bloom: { core: '#c8ff9a', edge: '#4ac04a', petal: '#ff9ac8', grav: 1.2, up: 1.6, leaf: true },
};

export function initFx(s, camera) { scene = s; cam = camera; TEX = { soft: softTex(), leaf: leafTex(), star: starTex() }; }

function sprite(color, size, tex = 'soft', additive = true) {
  let sp = pool.find(p => !p.visible && p.userData.tex === tex && p.userData.add === additive);
  if (!sp) {
    sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX[tex], transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
    sp.userData.tex = tex; sp.userData.add = additive; pool.push(sp); scene.add(sp);
  }
  sp.visible = true; sp.material.color.set(color); sp.material.opacity = 1; sp.material.rotation = Math.random() * 6; sp.scale.setScalar(size);
  return sp;
}
function emit(pos, color, { n = 10, speed = 3, size = 0.35, life = 0.6, grav = 0, up = 1, spread = 1, tex = 'soft', additive = true, swirl = false, grow = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    const sp = sprite(color, size * (0.6 + Math.random() * 0.8), tex, additive);
    sp.position.copy(pos);
    const a = Math.random() * Math.PI * 2, e = (Math.random() - 0.3) * spread;
    const v = new THREE.Vector3(Math.cos(a) * speed * Math.random(), up * (0.5 + Math.random()) + e, Math.sin(a) * speed * Math.random());
    parts.push({ sp, v, life, max: life, grav, size: sp.scale.x, swirl: swirl ? (Math.random() - 0.5) * 8 : 0, grow, a0: a });
  }
}
function boltLine(a, b, color, life = 0.18) {
  const pts = [a.clone()]; const n = 7;
  for (let i = 1; i < n; i++) { const p = a.clone().lerp(b, i / n); p.x += (Math.random() - 0.5) * 0.6; p.y += (Math.random() - 0.5) * 0.6; p.z += (Math.random() - 0.5) * 0.6; pts.push(p); }
  pts.push(b.clone());
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color, transparent: true, blending: THREE.AdditiveBlending }));
  scene.add(line); bolts.push({ line, life, max: life });
}
function ringBurst(pos, color, radius, n = 18, size = 0.3, life = 0.5) {
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, sp = sprite(color, size); sp.position.copy(pos);
    parts.push({ sp, v: new THREE.Vector3(Math.cos(a) * radius / life, 0.2, Math.sin(a) * radius / life), life, max: life, grav: 0, size, swirl: 0, grow: 0 });
  }
}

// a Kin starts a move: a quick charge-up glow
export function cast(type, pos) {
  const S = STYLE[type] || STYLE.bloom;
  emit(pos, S.core, { n: 8, speed: 1.2, size: 0.3, life: 0.35, up: 1.2, swirl: !!S.swirl });
  if (S.bolt) for (let i = 0; i < 2; i++) boltLine(pos.clone().add(new THREE.Vector3(0, 1.4, 0)), pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.5, 0, (Math.random() - 0.5) * 1.5)), S.edge);
}
// a hit lands
export function impact(type, pos, strong = false) {
  const S = STYLE[type] || STYLE.bloom, k = strong ? 1.6 : 1;
  emit(pos, '#ffffff', { n: 1, speed: 0, size: 2.1 * k, life: 0.14, up: 0, tex: 'star' });     // a star flash where it lands
  emit(pos, S.edge, { n: 1, speed: 0, size: 1.5 * k, life: 0.16, up: 0 });
  emit(pos, S.core, { n: Math.round(10 * k), speed: 4 * k, size: 0.32, life: 0.45, grav: S.grav, up: S.up, swirl: !!S.swirl });
  emit(pos, S.edge, { n: Math.round(8 * k), speed: 3 * k, size: 0.45, life: 0.6, grav: S.grav * 0.5, up: S.up * 0.6, swirl: !!S.swirl });
  if (S.smoke) emit(pos, S.smoke, { n: 4, speed: 0.8, size: 0.7, life: 0.9, up: 1, additive: false, grow: 1.2 });
  if (S.leaf) { emit(pos, S.edge, { n: 6, speed: 3, size: 0.25, life: 0.9, grav: 2, up: 2, tex: 'leaf', additive: false, swirl: true }); emit(pos, S.petal, { n: 5, speed: 2.5, size: 0.2, life: 0.9, grav: 1.5, up: 2, tex: 'leaf', additive: false, swirl: true }); }
  if (S.bolt) for (let i = 0; i < (strong ? 4 : 2); i++) boltLine(pos.clone().add(new THREE.Vector3(0, 2.5, 0)), pos.clone().add(new THREE.Vector3((Math.random() - 0.5), 0, (Math.random() - 0.5))), S.edge);
}
// an area move or a boss slam
export function area(type, pos, radius) {
  const S = STYLE[type] || STYLE.bloom;
  const p = pos.clone(); p.y += 0.2; scorch(pos, radius, S.core, S.edge);
  ringBurst(p, S.edge, radius, 24, 0.45, 0.5);
  ringBurst(p, S.core, radius * 0.7, 16, 0.3, 0.45);
  emit(p, S.core, { n: 18, speed: radius * 1.2, size: 0.35, life: 0.7, grav: S.grav, up: S.up * 1.3, swirl: !!S.swirl });
  if (S.smoke) emit(p, S.smoke, { n: 8, speed: radius, size: 0.9, life: 1.1, up: 0.6, additive: false, grow: 1.5 });
  if (S.leaf) emit(p, S.petal, { n: 14, speed: radius, size: 0.22, life: 1.2, grav: 1, up: 2.5, tex: 'leaf', additive: false, swirl: true });
  if (S.bolt) for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, r = Math.random() * radius; boltLine(p.clone().add(new THREE.Vector3(Math.cos(a) * r, 5, Math.sin(a) * r)), p.clone().add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)), S.edge, 0.25); }
}
// sparkles trailing behind a projectile
export function trail(type, pos) {
  const S = STYLE[type] || STYLE.bloom;
  emit(pos, Math.random() < 0.5 ? S.core : S.edge, { n: 2, speed: 0.4, size: 0.28, life: 0.35, up: 0.2, grav: S.grav * 0.3, tex: S.leaf && Math.random() < 0.4 ? 'leaf' : 'soft', additive: !S.leaf, swirl: !!S.swirl });
}
// big golden burst for the Tether Strike and Awakening
export function burst(pos, color = '#ffd36e', big = 1) {
  emit(pos, '#ffffff', { n: 1, speed: 0, size: 3 * big, life: 0.2, up: 0 });
  ringBurst(pos, color, 6 * big, 36, 0.5, 0.7);
  emit(pos, color, { n: 40, speed: 7 * big, size: 0.4, life: 0.9, up: 3 });
}

// a curved swipe in front of a melee attacker
let swing = 1;
export function slash(type, pos, dir) {
  const S = STYLE[type] || STYLE.bloom, yaw = Math.atan2(dir.x, dir.z), p = pos.clone().addScaledVector(dir, 0.35); swing *= -1;
  const claws = type === 'storm' || type === 'bloom' || type === 'grief' ? 3 : 1;   // clawed Kin leave three thin cuts, the others one broad one
  for (let i = 0; i < claws; i++) { const q = p.clone(); q.y += 0.75 + (claws > 1 ? (i - 1) * 0.28 : 0); blade(q, yaw, 0.25 + (claws > 1 ? 0.12 * (i - 1) : 0), claws > 1 ? 1.75 : 1.95, S.core, S.edge, 0.24 + i * 0.03, swing); }
  emit(p.clone().setY(p.y + 0.7).addScaledVector(dir, 0.9), S.core, { n: 6, speed: 3, size: 0.24, life: 0.3, up: 1, grav: S.grav });
}
// ghost streak along a dash
export function streak(type, pos) {
  const S = STYLE[type] || STYLE.bloom;
  emit(pos, S.edge, { n: 3, speed: 0.3, size: 0.6, life: 0.3, up: 0.1 });
  emit(pos, '#d8c8b0', { n: 1, speed: 1, size: 0.6, life: 0.5, up: 0.4, additive: false, grow: 1 });   // dust
}
// column of rising light for a heal
export function rise(pos, color = '#8fffcf') {
  for (let i = 0; i < 16; i++) { const a = Math.random() * 6.28, r = 0.4 + Math.random() * 0.6, sp = sprite(color, 0.3, 'soft');
    sp.position.set(pos.x + Math.cos(a) * r, pos.y + Math.random() * 0.5, pos.z + Math.sin(a) * r);
    parts.push({ sp, v: new THREE.Vector3(0, 2.5 + Math.random() * 2, 0), life: 0.9, max: 0.9, grav: 0, size: 0.3, swirl: 1, grow: 0 }); }
}

export function update(dt) {
  updateShapes(dt);
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt;
    if (p.life <= 0) { p.sp.visible = false; parts.splice(i, 1); continue; }
    p.v.y -= p.grav * dt;
    if (p.swirl) { const c = Math.cos(p.swirl * dt), s = Math.sin(p.swirl * dt), x = p.v.x; p.v.x = x * c - p.v.z * s; p.v.z = x * s + p.v.z * c; }
    p.sp.position.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - dt * 1.5);
    const k = p.life / p.max;
    p.sp.material.opacity = Math.min(1, k * 1.6);
    p.sp.scale.setScalar(p.size * (p.grow ? 1 + (1 - k) * p.grow : 0.4 + k * 0.6));
    p.sp.material.rotation += dt * 2;
  }
  for (let i = bolts.length - 1; i >= 0; i--) {
    const b = bolts[i]; b.life -= dt; b.line.material.opacity = Math.max(0, b.life / b.max) * (Math.random() < 0.3 ? 0.3 : 1);
    if (b.life <= 0) { scene.remove(b.line); b.line.geometry.dispose(); bolts.splice(i, 1); }
  }
}
