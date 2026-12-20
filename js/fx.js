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
let TEX = null;
const STYLE = {
  forge: { core: '#ffb040', edge: '#ff4a10', smoke: '#3a2a2a', grav: 2.5, up: 2.2 },
  dawn:  { core: '#fff6c0', edge: '#ffc840', grav: 0, up: 0.6 },
  grief: { core: '#d8a8ff', edge: '#7a30e0', smoke: '#2a1a3a', grav: -0.6, up: 0.8, swirl: true },
  storm: { core: '#ffffff', edge: '#7ab8ff', grav: 0, up: 0.3, bolt: true },
  tide:  { core: '#c8fbff', edge: '#2fb8e0', grav: 9, up: 4.5 },
  bloom: { core: '#c8ff9a', edge: '#4ac04a', petal: '#ff9ac8', grav: 1.2, up: 1.6, leaf: true },
};

export function initFx(s) { scene = s; TEX = { soft: softTex(), leaf: leafTex() }; }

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
  emit(pos, '#ffffff', { n: 1, speed: 0, size: 1.2 * k, life: 0.12, up: 0 });                 // white flash
  emit(pos, S.core, { n: Math.round(10 * k), speed: 4 * k, size: 0.32, life: 0.45, grav: S.grav, up: S.up, swirl: !!S.swirl });
  emit(pos, S.edge, { n: Math.round(8 * k), speed: 3 * k, size: 0.45, life: 0.6, grav: S.grav * 0.5, up: S.up * 0.6, swirl: !!S.swirl });
  if (S.smoke) emit(pos, S.smoke, { n: 4, speed: 0.8, size: 0.7, life: 0.9, up: 1, additive: false, grow: 1.2 });
  if (S.leaf) { emit(pos, S.edge, { n: 6, speed: 3, size: 0.25, life: 0.9, grav: 2, up: 2, tex: 'leaf', additive: false, swirl: true }); emit(pos, S.petal, { n: 5, speed: 2.5, size: 0.2, life: 0.9, grav: 1.5, up: 2, tex: 'leaf', additive: false, swirl: true }); }
  if (S.bolt) for (let i = 0; i < (strong ? 4 : 2); i++) boltLine(pos.clone().add(new THREE.Vector3(0, 2.5, 0)), pos.clone().add(new THREE.Vector3((Math.random() - 0.5), 0, (Math.random() - 0.5))), S.edge);
}
// an area move or a boss slam
export function area(type, pos, radius) {
  const S = STYLE[type] || STYLE.bloom;
  const p = pos.clone(); p.y += 0.2;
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
export function slash(type, pos, dir) {
  const S = STYLE[type] || STYLE.bloom, base = Math.atan2(dir.x, dir.z);
  for (let i = 0; i < 14; i++) {
    const a = base - 1.1 + 2.2 * i / 13, r = 1.3, sp = sprite(i % 2 ? S.core : S.edge, 0.42, 'soft');
    sp.position.set(pos.x + Math.sin(a) * r, pos.y + 0.5 + Math.sin(i / 13 * Math.PI) * 0.5, pos.z + Math.cos(a) * r);
    parts.push({ sp, v: new THREE.Vector3(Math.sin(a) * 2.5, 0.3, Math.cos(a) * 2.5), life: 0.18 + i * 0.012, max: 0.3, grav: 0, size: 0.42, swirl: 0, grow: 0 });
  }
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
