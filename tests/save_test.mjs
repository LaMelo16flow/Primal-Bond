// Save system tests. Run: node tests/save_test.mjs
import { setStore, validate, readSlot, writeSlot, deleteSlot, latestSlot, migrateOld, slotInfo } from '../js/save.js';
const mem = new Map();
setStore({ getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) });
const SPECIES = { kharnling: {}, solvyrm: {} };
const fresh = { time: 10, name: 'Ren', look: { gender: 'boy' }, party: [], active: 0, echo: -1, shards: 0, flags: {}, choices: {}, pos: { x: 0, z: 0 } };
const good = () => ({ ...fresh, name: 'Ava', party: [{ species: 'kharnling', level: 9, xp: 3, hp: 50, trust: 30, stage: 1, path: 'calm' }], shards: 2, flags: { license: true }, pos: { x: 5, z: -3 }, inv: { berry: 2 } });
let fails = 0; const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } else console.log('ok  ', m); };

ok(validate(null, SPECIES, fresh) === null, 'rejects null');
ok(validate({ party: [] }, SPECIES, fresh) === null, 'rejects a save with no Kin');
ok(validate({ party: [{ species: 'nope' }] }, SPECIES, fresh) === null, 'rejects unknown species only');
const v = validate({ party: [{ species: 'kharnling', level: 'x', hp: NaN, trust: 400, stage: 9 }], time: 99, pos: { x: 'a' }, active: 5, flags: 3 }, SPECIES, fresh);
ok(v && v.state.party[0].level === 5 && v.state.party[0].trust === 100 && v.state.party[0].stage === 2, 'repairs bad Kin numbers');
ok(v && v.state.time === 24 && v.state.pos.x === 0 && v.state.active === 0 && typeof v.state.flags === 'object', 'repairs bad state fields');
ok(v && v.fixed > 0, 'counts repairs');
ok(validate(good(), SPECIES, fresh).state.inv.berry === 2, 'keeps unknown extra fields (inventory)');

ok(readSlot(1, SPECIES, fresh).empty, 'empty slot');
ok(writeSlot(1, good()), 'writes slot 1');
let r = readSlot(1, SPECIES, fresh);
ok(r.state && r.state.name === 'Ava' && r.source === 'main', 'reads slot 1');
const s2 = good(); s2.name = 'Bo'; writeSlot(1, s2);
mem.set('pb_save_v3_1', '{broken');
r = readSlot(1, SPECIES, fresh);
ok(r.state && r.state.name === 'Ava' && r.source === 'backup', 'falls back to the backup when the save is damaged');
writeSlot(1, good()); // damaged main must not become the backup
ok(JSON.parse(mem.get('pb_save_v3_1_bak')).data.name === 'Ava', 'a damaged save never replaces the backup');
mem.set('pb_save_v3_2', 'x'); mem.set('pb_save_v3_2_bak', 'y');
ok(readSlot(2, SPECIES, fresh).corrupt, 'reports a slot with no usable save');
ok(slotInfo(2, SPECIES, fresh).corrupt, 'slot list shows it as damaged');
deleteSlot(2); ok(readSlot(2, SPECIES, fresh).empty, 'deletes a slot and its backup');

writeSlot(3, good()); const a = JSON.parse(mem.get('pb_save_v3_3')); a.savedAt = Date.now() + 1000; mem.set('pb_save_v3_3', JSON.stringify(a));
ok(latestSlot(SPECIES, fresh) === 3, 'finds the most recent slot');

mem.clear(); mem.set('pb_save_v2', JSON.stringify(good()));
ok(migrateOld(SPECIES, fresh) && readSlot(1, SPECIES, fresh).state.name === 'Ava', 'moves an old 0.29 save into slot 1');
ok(mem.has('pb_save_v2'), 'keeps the old save untouched');
deleteSlot(1); ok(!migrateOld(SPECIES, fresh), 'migrates only once');

console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0);
