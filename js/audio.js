// Primal Bond — sounds and music. Recorded files (audio/, made with ElevenLabs) are used when they are loaded;
// until then, or if a file is missing, a simple sound is made live with the Web Audio API.
let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
let muted = false;
try { muted = localStorage.getItem('pb_muted') === '1'; } catch (e) {}

export function start() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : VOL.master; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 4; lim.ratio.value = 16; lim.attack.value = 0.002; lim.release.value = 0.15; const trim = ctx.createGain(); trim.gain.value = 0.85; master.connect(lim); lim.connect(trim); trim.connect(ctx.destination);   // many loud sounds at once never crackle
  musicBus = ctx.createGain(); musicBus.gain.value = 0.4 * VOL.music; musicBus.connect(master);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.8 * VOL.sfx; sfxBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  setInterval(schedule, 90);
  initRecorded(); loadSamples();
  if (pendingTrack) music(pendingTrack);
}
// ---------- recorded music (audio/*.mp3, made with ElevenLabs) ----------
// Plays over the music volume; the live synth music is only a fallback if the files can't load.
const REC = {}; let recOk = false, recBase = null;
function initRecorded() {
  for (const n of ['town', 'wild', 'battle', 'waves', 'boss', 'ash', 'cave']) {
    const a = new Audio('audio/' + n + '.mp3'); a.loop = true; a.preload = ['boss', 'ash', 'cave'].includes(n) ? 'none' : 'auto';
    const g = ctx.createGain(); g.gain.value = 0;
    try { ctx.createMediaElementSource(a).connect(g); g.connect(n === 'waves' ? sfxBus : musicBus); } catch { return; }
    a.addEventListener('canplaythrough', () => { recOk = true; }, { once: true });
    REC[n] = { a, g };
  }
}
function recMix() {
  if (!ctx || !REC.town) return;
  const want = inBattle ? (inBoss ? 'boss' : 'battle') : placeTrack || recBase;
  for (const [n, r] of Object.entries(REC)) {
    const on = n === 'waves' ? recBase === 'town' && !inBattle && !placeTrack : n === want;
    const vol = n === 'waves' ? 0.5 : n === 'battle' || n === 'boss' ? 1.1 : 1.3;
    r.g.gain.setTargetAtTime(on && !muted ? vol : 0, ctx.currentTime, 0.6);
    if (on && r.a.paused) r.a.play().catch(() => {});
    if (!on && !r.a.paused) setTimeout(() => { if (r.g.gain.value < 0.02) r.a.pause(); }, 3000);
  }
}
export const isMuted = () => muted;
// volumes 0..1, set from the Settings screen
const VOL = { master: 0.8, music: 0.8, sfx: 0.9 };
try { Object.assign(VOL, JSON.parse(localStorage.getItem('pb_vol') || '{}')); } catch (e) {}
export const getVolumes = () => ({ ...VOL });
export function setVolumes(v) {
  Object.assign(VOL, v); try { localStorage.setItem('pb_vol', JSON.stringify(VOL)); } catch (e) {}
  if (!ctx) return;
  master.gain.setTargetAtTime(muted ? 0 : VOL.master, ctx.currentTime, 0.05);
  musicBus.gain.setTargetAtTime(0.4 * VOL.music, ctx.currentTime, 0.05);
  sfxBus.gain.setTargetAtTime(0.8 * VOL.sfx, ctx.currentTime, 0.05);
}
// studio intro: a deep rising whoosh, then a heavy hit with a long ringing tail
export function introSting() {
  if (!ctx) return;
  noise(1.3, { vol: 0.5, freq: 120, sweep: 18, q: 0.8, type: 'lowpass' });
  noise(1.2, { vol: 0.18, freq: 300, sweep: 10, q: 2, at: 0.1 });
  const at = 1.25;
  tone(55, 1.6, { type: 'sine', vol: 0.9, at, slide: 0.5, attack: 0.004 });
  tone(110, 0.9, { type: 'triangle', vol: 0.35, at, slide: 0.6, attack: 0.004 });
  noise(0.35, { vol: 0.6, freq: 900, sweep: 0.2, q: 0.7, type: 'lowpass', at });
  [196, 293.7, 392].forEach((f, i) => tone(f, 2.4, { type: 'sine', vol: 0.07, at: at + 0.05 + i * 0.02, attack: 0.02 }));
}
export function setMuted(m) {
  muted = m; try { localStorage.setItem('pb_muted', m ? '1' : '0'); } catch (e) {}
  if (master) master.gain.setTargetAtTime(m ? 0 : VOL.master, ctx.currentTime, 0.05);
}

// ---------- recorded sounds ----------
const SMP = {}, FILES = 'awaken bell bigshot bomb bond c_bloom c_dawn c_forge c_grief c_storm c_tide calm cast_line chest combo craft crit dodge drink fail gear goal hit hurt k_ashwisp k_bastion k_fawnroot k_geyserpup k_gloamkit k_kharnling k_magmaw k_mossgrim k_quartzback k_solflare k_solvyrm k_sylvara k_thalossk k_thornling k_umbrisk k_vaelynx land net quest roar shard slam step_ash step_grass step_sand step_water swing ui warn'.split(' ');
async function loadSamples() {
  const q = FILES.slice(), one = async () => { while (q.length) { const n = q.shift(); try { const f = await fetch('audio/sfx/' + n + '.mp3'); if (f.ok) SMP[n] = await ctx.decodeAudioData(await f.arrayBuffer()); } catch (e) { /* the live sound stays */ } } };
  await Promise.all([one(), one(), one()]);
}
function sample(n, vol = 0.5, rate = 1, at = 0) {
  if (!SMP[n]) return false;
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = SMP[n]; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g); g.connect(sfxBus); s.start(ctx.currentTime + at); return true;
}
// name: [volume, how much the pitch may change from one time to the next]
const MIX = { hit: [0.5, 0.14], crit: [0.6, 0.1], swing: [0.32, 0.12], bigshot: [0.55, 0.05], hurt: [0.6, 0.1], dodge: [0.5, 0.1], slam: [0.62, 0.08], bomb: [0.75, 0.08], net: [0.6, 0.05], warn: [0.42, 0.04], roar: [0.8, 0.05],
  ui: [0.35, 0.06], tap: [0.35, 0.06, 'ui'], near: [0.2, 0, 'ui'], bond: [0.42, 0], calm: [0.4, 0], shard: [0.36, 0.05], quest: [0.5, 0], goal: [0.4, 0], fail: [0.4, 0.03], combo: [0.38, 0.04], awaken: [0.75, 0],
  craft: [0.6, 0], drink: [0.6, 0.03], gear: [0.7, 0.04], land: [0.4, 0.1], cast_line: [0.6, 0.05], bell: [0.8, 0], chest: [0.65, 0] };
const STEP = { grass: 0.2, sand: 0.22, ash: 0.2, water: 0.32 }, CASTV = { forge: 0.5, dawn: 0.34, grief: 0.5, storm: 0.42, tide: 0.45, bloom: 0.5 };
const vary = v => 1 + (Math.random() - 0.5) * 2 * v;

// a Kin's own voice. far: metres from the hero; loud: 0 to 1
let lastCry = -9;
export function kin(species, far = 0, loud = 1, wait = 0) {
  if (!ctx || muted || ctx.currentTime - lastCry < 0.35) return; const big = species === 'kharnox', n = big ? 'roar' : 'k_' + species, v = 0.62 * loud / (1 + (far / 7) ** 2);
  if (v < 0.02 || !SMP[n]) return; lastCry = ctx.currentTime; sample(n, v, vary(0.07), wait);
}

// ---------- the place: its own music, and nature around you ----------
let placeTrack = null; const AMB = {};
export function place(track, nature) {   // nature: { forest: 0.4, rain: 0.6, ... }
  if (!ctx) return; if (track !== placeTrack) { placeTrack = track; recMix(); }
  for (const n of new Set([...Object.keys(AMB), ...Object.keys(nature)])) {
    const v = nature[n] || 0; let a = AMB[n];
    if (!a) { if (!v) continue; a = AMB[n] = { g: ctx.createGain(), s: null }; a.g.gain.value = 0; a.g.connect(sfxBus);
      fetch('audio/amb/' + n + '.mp3').then(f => f.arrayBuffer()).then(b => ctx.decodeAudioData(b)).then(b => { a.b = b; }).catch(() => {}); }
    if (a.b && v && !a.s) { a.s = ctx.createBufferSource(); a.s.buffer = a.b; a.s.loop = true; a.s.connect(a.g); a.s.start(); }
    if (a.v !== v) { a.v = v; a.g.gain.setTargetAtTime(v, ctx.currentTime, 1.2); a.quiet = ctx.currentTime + 8; }
    if (!v && a.s && ctx.currentTime > a.quiet) { a.s.stop(); a.s.disconnect(); a.s = null; }
  }
}
export const state = () => ({ loaded: Object.keys(SMP).length, of: FILES.length, placeTrack, playing: Object.entries(REC).filter(([, r]) => !r.a.paused).map(([n]) => n), nature: Object.entries(AMB).filter(([, a]) => a.s).map(([n, a]) => n + ' ' + a.v) });

// ---------- building blocks ----------
function tone(freq, dur, { type = 'sine', vol = 0.3, at = 0, slide = 0, bus = sfxBus, attack = 0.005, detune = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0); o.detune.value = detune;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(dur, { vol = 0.3, at = 0, freq = 1200, q = 1, type = 'bandpass', sweep = 0, bus = sfxBus } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t0); f.Q.value = q;
  if (sweep) f.frequency.exponentialRampToValueAtTime(freq * sweep, t0 + dur);
  g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(bus); s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
}

// ---------- sound effects ----------
const CAST = {
  forge: () => { noise(0.25, { freq: 500, sweep: 3, vol: 0.25 }); tone(110, 0.25, { type: 'sawtooth', vol: 0.12, slide: 1.5 }); },
  dawn: () => { tone(880, 0.3, { vol: 0.12 }); tone(1320, 0.35, { vol: 0.08, at: 0.05 }); },
  grief: () => { tone(330, 0.4, { type: 'triangle', vol: 0.12, detune: 20 }); tone(311, 0.4, { type: 'triangle', vol: 0.1, detune: -20 }); },
  storm: () => { tone(1400, 0.15, { type: 'square', vol: 0.07, slide: 0.3 }); noise(0.15, { freq: 3000, vol: 0.12 }); },
  tide: () => { tone(300, 0.2, { vol: 0.15, slide: 2.2 }); tone(500, 0.15, { vol: 0.1, at: 0.08, slide: 1.8 }); },
  bloom: () => { tone(523, 0.2, { type: 'triangle', vol: 0.14 }); tone(784, 0.25, { type: 'triangle', vol: 0.1, at: 0.06 }); },
};
const FX = {
  hit: () => { noise(0.08, { freq: 1800, vol: 0.3 }); tone(120, 0.12, { vol: 0.25, slide: 0.5 }); },
  crit: () => { noise(0.1, { freq: 2600, vol: 0.35 }); tone(180, 0.15, { vol: 0.3, slide: 0.4 }); tone(1200, 0.12, { type: 'square', vol: 0.05 }); },
  hurt: () => { tone(260, 0.2, { type: 'sawtooth', vol: 0.12, slide: 0.4 }); noise(0.1, { freq: 700, vol: 0.18 }); },
  dodge: () => noise(0.22, { freq: 600, sweep: 6, vol: 0.2, q: 3 }),
  slam: () => { tone(70, 0.4, { vol: 0.4, slide: 0.5 }); noise(0.35, { freq: 300, type: 'lowpass', vol: 0.35 }); },
  roar: () => { tone(90, 1.2, { type: 'sawtooth', vol: 0.18, slide: 0.6, attack: 0.1 }); noise(1.1, { freq: 400, sweep: 0.4, vol: 0.3, type: 'lowpass' }); },
  calm: () => [523, 659, 784].forEach((f, i) => tone(f, 0.6, { vol: 0.1, at: i * 0.08 })),
  bond: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5, { type: 'triangle', vol: 0.14, at: i * 0.09 })),
  fail: () => [392, 330, 262].forEach((f, i) => tone(f, 0.35, { type: 'triangle', vol: 0.12, at: i * 0.12 })),
  combo: () => [1047, 1319, 1568].forEach((f, i) => tone(f, 0.18, { type: 'square', vol: 0.05, at: i * 0.05 })),
  shard: () => [1568, 2093, 2637].forEach((f, i) => tone(f, 0.8, { vol: 0.08, at: i * 0.07 })),
  awaken: () => { tone(130, 2, { type: 'sawtooth', vol: 0.1, slide: 4, attack: 0.5 }); [523, 784, 1047, 1568].forEach((f, i) => tone(f, 1.2, { vol: 0.1, at: 1.2 + i * 0.1 })); },
  tap: () => tone(880, 0.12, { type: 'triangle', vol: 0.15 }),
  // sound cues that tell you what happened without reading
  goal: () => [659, 988].forEach((f, i) => tone(f, 0.35, { type: 'sine', vol: 0.16, at: i * 0.14 })),               // new goal
  quest: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.3, { type: 'triangle', vol: 0.15, at: i * 0.1 })),   // quest done
  warn: () => [0, 0.32].forEach(a => tone(196, 0.22, { type: 'sawtooth', vol: 0.12, at: a, slide: 0.8 })),         // danger
  near: () => tone(1175, 0.09, { type: 'sine', vol: 0.09 }),
  // footsteps: soft for grass, crunchy for sand and ash, a little splash in shallow water
  step: surf => surf === 'water' ? noise(0.12, { vol: 0.05, freq: 2400, q: 0.8 })
    : noise(0.07, { vol: surf === 'sand' || surf === 'ash' ? 0.06 : 0.035, freq: surf === 'sand' ? 3200 : surf === 'ash' ? 1800 : 900, q: 1.2 }),
  bird: () => [0, 0.09, 0.2].forEach((a, i) => tone(2600 + Math.random() * 900, 0.07, { type: 'sine', vol: 0.03, at: a, slide: i % 2 ? 0.8 : 1.25 })),                                                          // something to do here
  swing: () => noise(0.22, { freq: 600, sweep: 6, vol: 0.2, q: 3 }), bigshot: () => FX.goal(), bomb: () => FX.slam(), net: () => FX.bond(), craft: () => FX.quest(), drink: () => FX.bond(), gear: () => FX.tap(), land: () => FX.step('grass'), cast_line: () => FX.tap(), bell: () => FX.slam(), chest: () => FX.bond(),
  ui: () => tone(660, 0.06, { type: 'triangle', vol: 0.08 }),
};
let lastPlay = {};
export function play(name, lineage) {
  if (!ctx || muted) return;
  const now = ctx.currentTime; if (lastPlay[name] && now - lastPlay[name] < 0.04) return; lastPlay[name] = now;
  if (name === 'step' && sample('step_' + lineage, STEP[lineage] || 0.2, vary(0.12))) return;
  if (name === 'cast' && sample('c_' + lineage, CASTV[lineage] || 0.45, vary(0.08))) return;
  if (name === 'bird' && AMB.forest && AMB.forest.b) return;   // the recorded forest has real birds
  const M = MIX[name]; if (M && sample(M[2] || name, M[0], vary(M[1]))) return;
  if (name === 'cast') return (CAST[lineage] || CAST.bloom)();
  if (FX[name]) FX[name](lineage);
}

// ---------- music ----------
// Each track is a loop of chords; a pad plays the chord, an arpeggio plucks its notes, and in battle drums join in.
const N = n => 440 * Math.pow(2, (n - 69) / 12);
const TRACKS = {
  coast:  { bpm: 84, chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]], arp: 'triangle', pad: 'sine' },
  forest: { bpm: 72, chords: [[50, 57, 62, 65], [46, 53, 58, 62], [48, 55, 60, 63], [45, 52, 57, 60]], arp: 'sine', pad: 'triangle' },
};
let track = null, pendingTrack = null, step = 0, nextTime = 0, inBattle = false, inBoss = false;
export function music(name) {
  pendingTrack = name;
  if (!ctx) return;
  recBase = name === 'coast' || name === 'title' || name === 'town' ? 'town' : name ? 'wild' : null;
  track = REC.town ? null : TRACKS[name] || null; step = 0; nextTime = ctx.currentTime + 0.1;
  recMix();
}
export function battle(b, boss) { if (b !== inBattle || (b && boss !== inBoss)) { inBattle = b; inBoss = boss; recMix(); } }
function schedule() {
  if (!ctx || !track || muted) return;
  const spb = 60 / track.bpm / 2;                       // eighth notes
  while (nextTime < ctx.currentTime + 0.3) {
    const at = nextTime - ctx.currentTime, bar = Math.floor(step / 8) % track.chords.length, chord = track.chords[bar], s8 = step % 8;
    if (s8 === 0) chord.forEach((n, i) => tone(N(n - 12), spb * 8, { type: track.pad, vol: 0.05, at, attack: 0.4, bus: musicBus, detune: i * 4 }));
    const arpNote = chord[[0, 2, 1, 3, 2, 1, 3, 2][s8]] + (s8 % 4 === 3 ? 12 : 0);
    if (!inBattle || s8 % 2 === 0) tone(N(arpNote), spb * 1.6, { type: track.arp, vol: inBattle ? 0.05 : 0.07, at, bus: musicBus });
    if (inBattle) {
      if (s8 === 0 || s8 === 4 || (inBoss && s8 === 6)) { tone(55, 0.25, { vol: 0.35, slide: 0.5, at, bus: musicBus }); }
      if (s8 === 2 || s8 === 6) noise(0.12, { freq: 1800, vol: 0.12, at, bus: musicBus });
      noise(0.04, { freq: 7000, vol: inBoss ? 0.06 : 0.04, at, type: 'highpass', bus: musicBus });
      if (s8 % 2 === 0) tone(N(chord[0] - 24), spb * 0.9, { type: 'sawtooth', vol: inBoss ? 0.08 : 0.05, at, bus: musicBus });
    }
    nextTime += inBattle ? spb * (inBoss ? 0.7 : 0.8) : spb;
    step++;
  }
}
