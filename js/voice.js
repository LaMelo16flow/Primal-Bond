// Primal Bond — read-aloud for players who can't read: every dialogue line, choice, goal and key message is spoken
// with the computer's built-in voices (free, works offline in the Windows app). Each speaker keeps their own voice.
const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
let on = true, vol = 1;
try { on = localStorage.getItem('pb_voice') !== '0'; } catch (e) {}
export const voiceOn = () => false;   // read-aloud removed (owner's choice); speak() does nothing
export function setVoice(v) { on = v; try { localStorage.setItem('pb_voice', v ? '1' : '0'); } catch (e) {} if (!v) stop(); }
export function setVoiceVolume(v) { vol = v; }

let voices = [];
const load = () => { voices = synth ? synth.getVoices().filter(v => /^en/i.test(v.lang)) : []; };
if (synth) { load(); synth.onvoiceschanged = load; }
const female = v => /female|zira|aria|jenny|samantha|susan|hazel|libby|sonia|emma|ava|karen|moira|fiona|victoria/i.test(v.name);
// pitch / speed per character, so people can tell who is talking without reading the name
const PROFILE = {
  maren: { f: 1, pitch: 0.9, rate: 0.88 }, pip: { f: 1, pitch: 1.5, rate: 1.05 }, tavi: { f: 1, pitch: 1.35, rate: 1 },
  odo: { f: 0, pitch: 0.8, rate: 0.9 }, scout: { f: 0, pitch: 0.95, rate: 1 }, soldier: { f: 1, pitch: 1, rate: 1 },
  corin: { f: 0, pitch: 1.1, rate: 1.05 }, voss: { f: 0, pitch: 0.6, rate: 0.85 }, bram: { f: 0, pitch: 0.75, rate: 0.95 },
  wren: { f: 1, pitch: 1.15, rate: 1 }, lune: { f: 1, pitch: 1.2, rate: 0.95 }, teo: { f: 0, pitch: 1.3, rate: 1.05 },
  narrator: { f: 0, pitch: 1, rate: 0.95 },
};
function pick(id) {
  const p = PROFILE[id] || { f: id && id.length % 2, pitch: 1 + ((id || '').length % 5 - 2) * 0.08, rate: 1 };
  const pool = voices.filter(v => !!female(v) === !!p.f); const list = pool.length ? pool : voices;
  return { v: list.length ? list[(id || '').length % list.length] : null, ...p };
}
export function stop() { if (synth) synth.cancel(); }
// speak(text, who): who is a character id; queue=true waits for what is already being said
export function speak(text, who = 'narrator', queue = false) {
  if (!voiceOn() || !text) return;
  if (!queue) synth.cancel();
  const clean = String(text).replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, '').replace(/\s+/g, ' ').trim(); if (!clean) return;
  const u = new SpeechSynthesisUtterance(clean), p = pick(who);
  if (p.v) u.voice = p.v; u.lang = 'en-US'; u.pitch = p.pitch; u.rate = p.rate; u.volume = vol;
  synth.speak(u);
}
