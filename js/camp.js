// Kin at work in a camp: which things each Lineage gathers, how fast, and what is waiting in the crate. No drawing here.
export const JOBS = { forge: ['ember', 'ore'], bloom: ['berry', 'herb'], tide: ['fish', 'fish'], storm: ['ore', 'thread'], dawn: ['berry', 'thread'], grief: ['herb', 'thread'] };
export const CREW_MAX = 3, CRATE_MAX = 24;
export const workSeconds = level => 70 / (1 + level * 0.03);   // one thing about every minute, faster with levels
export const workOf = (state, id) => { const W = state.work || (state.work = {}), w = W[id] || (W[id] = {}); if (!w.store || typeof w.store !== 'object') w.store = {}; return w; };
export const crewOf = (state, id) => state.party.filter(k => k.job === id);
export const crateCount = w => Object.values(w.store).reduce((a, n) => a + (n > 0 ? n : 0), 0);
// play time passes for every working Kin; calls made(k, item) for each thing that is ready
export function stepWork(state, dt, typeOf, made) {
  for (const k of state.party) {
    if (!k.job) continue; const w = workOf(state, k.job); if (crateCount(w) >= CRATE_MAX) continue;
    k.workT = (Number.isFinite(k.workT) ? k.workT : 0) + dt; const s = workSeconds(k.level); if (k.workT < s) continue;
    k.workT -= s; k.workN = ((k.workN || 0) + 1) % 1000; const L = JOBS[typeOf(k)] || ['berry', 'herb'], it = L[k.workN % 3 === 0 ? 1 : 0];
    w.store[it] = (w.store[it] || 0) + 1; made(k, it);
  }
}
