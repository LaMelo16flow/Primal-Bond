// Primal Bond — save slots, checks, backups and old-save migration.
// Every slot keeps its last good save as a backup. A damaged save is repaired when it can be,
// otherwise the backup is used. No game code here, so tests can run it in Node.

export const SLOTS = 3;
export const SAVE_VERSION = 3;
const OLD_KEY = 'pb_save_v2';
const key = i => 'pb_save_v3_' + i;
const bak = i => 'pb_save_v3_' + i + '_bak';

let store = null; // localStorage, or a stand-in during tests
export function setStore(s) { store = s; }
function st() { if (store) return store; try { return globalThis.localStorage || null; } catch (e) { return null; } }
function get(k) { try { return st() ? st().getItem(k) : null; } catch (e) { return null; } }
function put(k, v) { try { st().setItem(k, v); return true; } catch (e) { return false; } }
function del(k) { try { st().removeItem(k); } catch (e) {} }

const num = (v, d, lo = -Infinity, hi = Infinity) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);
const obj = v => v && typeof v === 'object' && !Array.isArray(v);

// Checks a saved game and repairs what it can. Returns { state, fixed } or null when it cannot be used.
// species: the Kin species table; fresh: a new default state.
export function validate(s, species, fresh) {
  if (!obj(s) || !Array.isArray(s.party)) return null;
  let fixed = 0;
  const party = [];
  for (const k of s.party) {
    if (!obj(k) || !species[k.species]) { fixed++; continue; }
    const c = { ...k };
    c.level = Math.round(num(k.level, 5, 1, 100)); c.xp = num(k.xp, 0, 0); c.hp = num(k.hp, 1, 0);
    c.trust = num(k.trust, 10, 0, 100); c.stage = Math.round(num(k.stage, 0, 0, 2));
    if (c.path !== null && c.path !== 'calm' && c.path !== 'fury') c.path = null;
    for (const f of ['level', 'xp', 'hp', 'trust', 'stage']) if (c[f] !== k[f]) fixed++;
    if (k.size !== undefined) c.size = num(k.size, 1, 0.5, 3);
    party.push(c);
  }
  if (!party.length) return null; // no partner: nothing to continue
  const out = { ...fresh, ...s, party };
  out.time = num(s.time, fresh.time, 0, 24);
  out.name = typeof s.name === 'string' && s.name.trim() ? s.name.slice(0, 20) : fresh.name;
  out.active = Math.round(num(s.active, 0, 0, party.length - 1));
  out.echo = Math.round(num(s.echo, -1, -1, party.length - 1)); if (out.echo === out.active) out.echo = -1;
  out.shards = Math.round(num(s.shards, 0, 0));
  for (const f of ['flags', 'choices', 'look']) if (!obj(s[f])) { out[f] = fresh[f]; fixed++; }
  if (!obj(s.pos) || !Number.isFinite(s.pos.x) || !Number.isFinite(s.pos.z)) { out.pos = fresh.pos; fixed++; }
  for (const f of ['time', 'active', 'echo', 'shards']) if (out[f] !== s[f] && s[f] !== undefined) fixed++;
  return { state: out, fixed };
}

function parse(raw) {
  if (!raw) return null;
  try { const p = JSON.parse(raw); return obj(p) && obj(p.data) ? p : null; } catch (e) { return null; }
}

// Reads a slot. Returns { state, savedAt, source: 'main' | 'backup', fixed } or { empty } or { corrupt }.
export function readSlot(i, species, fresh) {
  const main = get(key(i)), back = get(bak(i));
  if (!main && !back) return { empty: true };
  for (const [raw, source] of [[main, 'main'], [back, 'backup']]) {
    const p = parse(raw); if (!p) continue;
    const v = validate(p.data, species, fresh); if (!v) continue;
    return { state: v.state, savedAt: num(p.savedAt, 0), source, fixed: v.fixed };
  }
  return { corrupt: true };
}

// Writes a slot. The previous save becomes the backup only if it is still readable.
export function writeSlot(i, state) {
  const prev = get(key(i));
  if (parse(prev)) put(bak(i), prev);
  const raw = JSON.stringify({ v: SAVE_VERSION, savedAt: Date.now(), data: state });
  if (!put(key(i), raw)) return false;
  return get(key(i)) === raw; // read back to be sure it was stored
}

export function deleteSlot(i) { del(key(i)); del(bak(i)); }

// Short summary for the slot list.
export function slotInfo(i, species, fresh) {
  const r = readSlot(i, species, fresh);
  if (!r.state) return { slot: i, empty: !!r.empty, corrupt: !!r.corrupt };
  const k = r.state.party[r.state.active] || r.state.party[0];
  return { slot: i, name: r.state.name, species: k.species, level: k.level, party: r.state.party.length, savedAt: r.savedAt, source: r.source };
}

export function latestSlot(species, fresh) {
  let best = 0, at = -1;
  for (let i = 1; i <= SLOTS; i++) { const r = readSlot(i, species, fresh); if (r.state && r.savedAt > at) { at = r.savedAt; best = i; } }
  return best; // 0: no usable save
}

// Moves a save from version 0.29 and older into slot 1, once. The old save is kept untouched.
export function migrateOld(species, fresh) {
  const raw = get(OLD_KEY); if (!raw) return false;
  if (get(key(1)) || get('pb_migrated_v2')) return false;
  let s = null; try { s = JSON.parse(raw); } catch (e) {}
  const v = validate(s, species, fresh);
  put('pb_migrated_v2', '1');
  if (!v) return false;
  return put(key(1), JSON.stringify({ v: SAVE_VERSION, savedAt: Date.now(), data: v.state }));
}
