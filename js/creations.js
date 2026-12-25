// The owner's own creations, added from My workplace without touching the code.
// models/workplace/places.json: where they can stand. models/workplace/list.json: what is in the game.
// kind: 'thing' (stands still, solid), 'friend' (walks about, peaceful), 'enemy' (a wild creature that fights; it cannot be bonded with).
import * as THREE from 'three';
import { loadCreation, buildKin } from './models.js';
import { height, walkable, resolveCollisions } from './world.js';

const DIR = 'models/workplace/', all = [];
let colliders = [];
const read = f => fetch(DIR + f, { cache: 'no-cache' }).then(r => (r.ok ? r.json() : null)).catch(() => null);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// a free spot near the place's centre; open ground first; each creation tries its own spiral, so they do not stand in each other
function spot(p, n, radius) {
  for (const open of [3, 1.5, 0.5]) for (let i = 0; i < 60; i++) { const a = (n * 7 + i) * 2.4, d = Math.min(p.r, 2 + radius + (n % 4) * 1.6 + i * 0.3), x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d;
    if (walkable(x, z) && colliders.every(c => Math.hypot(c.x - x, c.z - z) > (c.r || 0.5) + radius + open)) return { x, z }; }
  return walkable(p.x, p.z) ? { x: p.x, z: p.z } : null;
}

export async function initCreations(scene, cols) {
  colliders = cols;
  const [P, L] = await Promise.all([read('places.json'), read('list.json')]); if (!P || !Array.isArray(L?.items)) return;
  await Promise.all(L.items.slice(0, 40).map(async (e, n) => { try {
    const p = P.places.find(q => q.id === e.place); if (!p || !/^[\w-]+\.glb$/.test(e.file || '')) return;
    const id = 'wk_' + n, m = await loadCreation(id, DIR + e.file, clamp(+e.height || 1.5, 0.2, 12)); if (!m) return;
    const c = { e, p, id, m, r: Math.max(m.size.x, m.size.z) / 2, n, t: 0 };
    all[n] = c;
  } catch (err) { console.warn('creation', e?.name, err); } }));
  for (const c of all) { if (!c) continue; const s = spot(c.p, c.n, Math.min(3, c.r * 0.8)); if (!s) { c.off = true; continue; } c.home = s;   // one after another, so each sees the ones before it
    if (c.e.kind === 'enemy' && c.m.moves) continue;
    const o = c.obj = c.e.kind === 'friend' && c.m.moves ? buildKin(c.id) : c.m.scene; o.position.set(s.x, height(s.x, s.z), s.z); o.rotation.y = c.n * 2.1; scene.add(o); c.pos = o.position; c.yaw = o.rotation.y;
    if (c.e.kind !== 'friend') colliders.push({ x: s.x, z: s.z, r: clamp(c.r * 0.8, 0.3, 4) }); }
}

export function updateCreations(dt, G) {
  for (const c of all) { if (!c || c.off) continue;
    if (c.e.kind === 'enemy' && c.m.moves) {
      const d = Math.hypot(c.home.x - G.player.x, c.home.z - G.player.z), w = c.w && G.wilds.includes(c.w) ? c.w : null;
      if (c.w && !w) { c.w = null; c.t = 45; } c.t -= dt;   // beaten: it comes back later
      if (w && d > 80 && w.state === 'wander') { G.removeWild(w); c.w = null; c.t = 0; continue; }
      if (!w && c.t <= 0 && G.ready && d < 65 && d > 12) { const l = c.p.levels || [3, 5];
        c.w = G.spawnWild(c.p.base || 'vaelynx', Math.round(l[0] + Math.random() * (l[1] - l[0])), c.home.x, c.home.z, { look: c.id, displayName: c.e.name, creation: c.e, zone: { x: c.home.x, z: c.home.z, r: 6 } }); }
      continue;
    }
    const o = c.obj; if (!o) continue; const d = Math.hypot(o.position.x - G.player.x, o.position.z - G.player.z); o.visible = d < G.far + c.m.size.y * 6;
    if (c.e.kind !== 'friend' || !o.visible || !o.userData.anim) continue;
    c.t -= dt; let speed = 0;
    if (d < 3) { c.to = null; c.t = Math.max(c.t, 1); const y = Math.atan2(G.player.x - o.position.x, G.player.z - o.position.z); c.yaw += Math.atan2(Math.sin(y - c.yaw), Math.cos(y - c.yaw)) * Math.min(1, dt * 4); }   // looks at you
    else if (c.to) { const dx = c.to.x - o.position.x, dz = c.to.z - o.position.z, l = Math.hypot(dx, dz);
      if (l < 0.3 || c.t < -12) { c.to = null; c.t = 1.5 + Math.random() * 4; }
      else { speed = 1.5; const y = Math.atan2(dx, dz); c.yaw += Math.atan2(Math.sin(y - c.yaw), Math.cos(y - c.yaw)) * Math.min(1, dt * 5); const nx = o.position.x + dx / l * speed * dt, nz = o.position.z + dz / l * speed * dt; if (walkable(nx, nz)) { o.position.x = nx; o.position.z = nz; resolveCollisions(o.position, 0.4, colliders); } else c.to = null; } }
    else if (c.t <= 0) { const a = Math.random() * 6.28, q = Math.random() * 5; c.to = { x: c.home.x + Math.cos(a) * q, z: c.home.z + Math.sin(a) * q }; c.t = 0; }
    o.position.y = height(o.position.x, o.position.z); o.rotation.y = c.yaw; o.userData.anim(dt, speed, 0);
  }
}
export const creations = all;
