// Primal Bond — path finding on a walk grid (A*), shared by tap-to-move, the partner Kin, wild Kin and the quest trail.
// Cells are 1.2 m. A cell is blocked by water, lava, the closed north gate or a collider (house, tree, rock).
import { walkable, nearColliders } from './world.js';

const CS = 1.2;
let COLS = [], EXTRA = () => true;
export function setPathWorld(colliders, allowed) { COLS = colliders; EXTRA = allowed || (() => true); }

export function freeAt(x, z, pad = 0.45) {
  if (!walkable(x, z) || !EXTRA(x, z)) return false;
  for (const c of nearColliders(x, z, COLS)) { const r = c.r + pad; if ((c.x - x) ** 2 + (c.z - z) ** 2 < r * r) return false; }
  return true;
}
// straight walk possible between two points?
export function clearLine(ax, az, bx, bz, pad = 0.45) {
  const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / 0.6));
  for (let i = 1; i <= n; i++) { const f = i / n; if (!freeAt(ax + (bx - ax) * f, az + (bz - az) * f, pad)) return false; }
  return true;
}

// Returns waypoints [{x,z}, …] ending at (or next to) the goal, or null. Search stays within `reach` metres.
export function findPath(sx, sz, tx, tz, reach = 70, pad = 0.45) {
  // far goals: aim at the furthest point toward them inside the search box
  const dd = Math.hypot(tx - sx, tz - sz);
  if (dd > reach) { tx = sx + (tx - sx) / dd * reach; tz = sz + (tz - sz) / dd * reach; }
  if (clearLine(sx, sz, tx, tz, pad)) return [{ x: tx, z: tz }];
  const m = 12, x0 = Math.min(sx, tx) - m, z0 = Math.min(sz, tz) - m;
  const W = Math.ceil((Math.abs(tx - sx) + 2 * m) / CS) + 1, Hh = Math.ceil((Math.abs(tz - sz) + 2 * m) / CS) + 1, N = W * Hh;
  const cx = x => x0 + (x + 0.5) * CS, cz = z => z0 + (z + 0.5) * CS;
  const ci = (x, z) => Math.floor((z - z0) / CS) * W + Math.floor((x - x0) / CS);
  const blocked = new Int8Array(N).fill(-1);   // -1 unknown, 0 free, 1 blocked (checked lazily)
  const isFree = i => { if (blocked[i] < 0) blocked[i] = freeAt(cx(i % W), cz((i / W) | 0), pad) ? 0 : 1; return blocked[i] === 0; };
  const s = ci(sx, sz); let goal = ci(tx, tz);
  // goal inside an obstacle: use the nearest free cell around it
  if (!isFree(goal)) { let best = -1, bd = 1e9; const gx = goal % W, gz = (goal / W) | 0;
    for (let r = 1; r < 5 && best < 0; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const x = gx + dx, z = gz + dz; if (x < 0 || z < 0 || x >= W || z >= Hh) continue; const i = z * W + x;
      if (isFree(i) && dx * dx + dz * dz < bd) { bd = dx * dx + dz * dz; best = i; } }
    if (best < 0) return null; goal = best; }
  const g = new Float32Array(N).fill(Infinity), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const open = [s]; g[s] = 0; const gx = goal % W, gz = (goal / W) | 0;
  const hf = i => { const dx = Math.abs(i % W - gx), dz = Math.abs(((i / W) | 0) - gz); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
  const f = new Float32Array(N).fill(Infinity); f[s] = hf(s);
  let steps = 0, found = false;
  while (open.length && steps++ < 9000) {
    let bi = 0; for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[bi]]) bi = k;
    const cur = open[bi]; open[bi] = open[open.length - 1]; open.pop();
    if (cur === goal) { found = true; break; }
    if (closed[cur]) continue; closed[cur] = 1;
    const x = cur % W, z = (cur / W) | 0;
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dz) continue; const nx = x + dx, nz = z + dz; if (nx < 0 || nz < 0 || nx >= W || nz >= Hh) continue;
      const ni = nz * W + nx; if (closed[ni] || !isFree(ni)) continue;
      if (dx && dz && (!isFree(z * W + nx) || !isFree(nz * W + x))) continue;   // no corner cutting
      const ng = g[cur] + (dx && dz ? 1.414 : 1);
      if (ng < g[ni]) { g[ni] = ng; f[ni] = ng + hf(ni); from[ni] = cur; open.push(ni); }
    }
  }
  if (!found) return null;
  const pts = []; for (let i = goal; i >= 0 && i !== s; i = from[i]) pts.push({ x: cx(i % W), z: cz((i / W) | 0) });
  pts.reverse(); if (goal === ci(tx, tz)) pts[pts.length - 1] = { x: tx, z: tz };
  // pull the string: skip waypoints that can be reached in a straight line
  const out = []; let ax = sx, az = sz, k = 0;
  while (k < pts.length) { let j = pts.length - 1; while (j > k && !clearLine(ax, az, pts[j].x, pts[j].z, pad)) j--; out.push(pts[j]); ax = pts[j].x; az = pts[j].z; k = j + 1; }
  return out;
}

// Steering for anything that walks toward a goal: straight when the way is clear, otherwise along a path
// that is recomputed now and then. `nav` is a small object kept by the walker.
export function steer(nav, px, pz, tx, tz, dt) {
  nav.t = (nav.t || 0) - dt;
  if (!nav.path || nav.t <= 0 || Math.hypot((nav.gx ?? 1e9) - tx, (nav.gz ?? 1e9) - tz) > 2.5) {
    nav.t = 0.7 + Math.random() * 0.3; nav.gx = tx; nav.gz = tz;
    nav.path = clearLine(px, pz, tx, tz, 0.4) ? null : findPath(px, pz, tx, tz, 45, 0.4);
  }
  if (nav.path) { while (nav.path.length > 1 && Math.hypot(nav.path[0].x - px, nav.path[0].z - pz) < 0.7) nav.path.shift(); const p = nav.path[0]; if (p) return p; }
  return { x: tx, z: tz };
}
