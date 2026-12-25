// Primal Bond — keyboard, mouse and touch input
export const input = {
  keys: new Set(),
  pressed: new Set(),     // actions pressed this frame
  move: { x: 0, y: 0 },   // joystick
  camDX: 0, camDY: 0, zoom: 0,
  tap: null,             // a quick click or tap on the ground: {x, y} screen point (tap-to-move)
  camManual: 0,          // seconds since the player last turned the camera by hand
  touch: false,
  pad: { x: 0, y: 0, run: false }, // controller left stick (js/gamepad.js)
};

// rebindable keys (Settings → Controls). Each action can have one main key; the extras stay fixed.
export const DEFAULT_BINDS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', run: 'ShiftLeft',
  m1: 'Digit1', m2: 'Digit2', m3: 'Digit3', m4: 'Digit4', dodge: 'Space', jump: 'KeyC', act: 'KeyE', back: 'KeyQ', tether: 'KeyF', echo: 'KeyR', menu: 'Escape' };
export const BINDS = { ...DEFAULT_BINDS };
try { Object.assign(BINDS, JSON.parse(localStorage.getItem('pb_binds') || '{}')); } catch (e) {}
let ACTIONS = {};
function rebuild() {
  ACTIONS = { Numpad1: '1', Numpad2: '2', Numpad3: '3', Numpad4: '4', Enter: 'act', KeyH: 'berry', KeyG: 'potion', KeyV: 'ride', KeyB: 'burst', KeyJ: 'fish', KeyK: 'treat' };
  const map = { m1: '1', m2: '2', m3: '3', m4: '4', dodge: 'dodge', jump: 'jump', act: 'act', back: 'back', tether: 'tether', echo: 'echo', menu: 'menu' };
  for (const [a, v] of Object.entries(map)) ACTIONS[BINDS[a]] = v;
  if (BINDS.menu !== 'Escape') ACTIONS.Escape = 'menu';
}
rebuild();
export function setBind(action, code) { for (const a in BINDS) if (a !== action && BINDS[a] === code) BINDS[a] = BINDS[action];   // two actions never share a key: they swap
  BINDS[action] = code; try { localStorage.setItem('pb_binds', JSON.stringify(BINDS)); } catch (e) {} rebuild(); }
export function resetBinds() { Object.assign(BINDS, DEFAULT_BINDS); try { localStorage.removeItem('pb_binds'); } catch (e) {} rebuild(); }
export let captureKey = null;   // set by the settings screen while waiting for a key
export function setCapture(fn) { captureKey = fn; }

export function initInput(canvas) {
  input.touch = ('ontouchstart' in window) || matchMedia('(pointer: coarse)').matches;
  if (input.touch) document.body.classList.add('touch');

  addEventListener('keydown', e => {
    if (captureKey) { e.preventDefault(); const f = captureKey; captureKey = null; f(e.code); return; }
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (!input.keys.has(e.code) && ACTIONS[e.code]) input.pressed.add(ACTIONS[e.code]);
    if (!input.keys.has(e.code) && [BINDS.up, BINDS.down, BINDS.left, BINDS.right, 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) input.pressed.add('moveTap');   // even a quick tap counts (e.g. to stand up)
    input.keys.add(e.code);
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', e => input.keys.delete(e.code));
  addEventListener('blur', () => input.keys.clear());

  // mouse drag camera
  let dragging = false, lx = 0, ly = 0;
  let downAt = null;
  canvas.addEventListener('mousedown', e => { dragging = true; lx = e.clientX; ly = e.clientY; downAt = [e.clientX, e.clientY, performance.now()]; });
  addEventListener('mouseup', e => { dragging = false;
    if (downAt && e.target === canvas && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6 && performance.now() - downAt[2] < 350) input.tap = { x: e.clientX, y: e.clientY };
    downAt = null; });
  addEventListener('mousemove', e => {
    if (!dragging) return;
    input.camDX += e.clientX - lx; input.camDY += e.clientY - ly; lx = e.clientX; ly = e.clientY; input.camManual = 0;
  });
  canvas.addEventListener('wheel', e => { input.zoom += Math.sign(e.deltaY); }, { passive: true });

  // touch: drag on canvas = camera
  const camTouches = new Map();
  const tapStart = new Map();
  canvas.addEventListener('touchstart', e => { for (const t of e.changedTouches) { camTouches.set(t.identifier, [t.clientX, t.clientY]); tapStart.set(t.identifier, [t.clientX, t.clientY, performance.now()]); } }, { passive: true });
  canvas.addEventListener('touchmove', e => {
    for (const t of e.changedTouches) {
      const p = camTouches.get(t.identifier); if (!p) continue;
      input.camManual = 0; input.camDX += (t.clientX - p[0]) * 1.2; input.camDY += (t.clientY - p[1]) * 1.2; camTouches.set(t.identifier, [t.clientX, t.clientY]);
    }
  }, { passive: true });
  canvas.addEventListener('touchend', e => { for (const t of e.changedTouches) { const s0 = tapStart.get(t.identifier);
    if (s0 && Math.hypot(t.clientX - s0[0], t.clientY - s0[1]) < 12 && performance.now() - s0[2] < 300) input.tap = { x: t.clientX, y: t.clientY };
    tapStart.delete(t.identifier); camTouches.delete(t.identifier); } });

  // virtual joystick
  const stick = document.getElementById('stick'), knob = document.getElementById('knob');
  let sid = null;
  const setKnob = (x, y) => { knob.style.left = 40 + x * 40 + 'px'; knob.style.top = 40 + y * 40 + 'px'; };
  const stickMove = t => {
    const r = stick.getBoundingClientRect();
    let x = (t.clientX - (r.left + r.width / 2)) / 45, y = (t.clientY - (r.top + r.height / 2)) / 45;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    input.move.x = x; input.move.y = y; setKnob(x, y);
  };
  stick.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; sid = t.identifier; stickMove(t); }, { passive: false });
  stick.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === sid) stickMove(t); }, { passive: false });
  const end = e => { for (const t of e.changedTouches) if (t.identifier === sid) { sid = null; input.move.x = input.move.y = 0; setKnob(0, 0); } };
  stick.addEventListener('touchend', end); stick.addEventListener('touchcancel', end);

  document.querySelectorAll('#tbuttons button').forEach(b => {
    b.addEventListener('touchstart', e => { e.preventDefault(); input.pressed.add(b.dataset.k); }, { passive: false });
    b.addEventListener('mousedown', e => { e.preventDefault(); input.pressed.add(b.dataset.k); });
  });
}

export function moveVector() {
  const k = input.keys;
  let x = 0, y = 0;
  if (k.has(BINDS.up) || k.has('ArrowUp')) y -= 1;
  if (k.has(BINDS.down) || k.has('ArrowDown')) y += 1;
  if (k.has(BINDS.left) || k.has('ArrowLeft')) x -= 1;
  if (k.has(BINDS.right) || k.has('ArrowRight')) x += 1;
  x += input.move.x + input.pad.x; y += input.move.y + input.pad.y;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  return { x, y, run: k.has(BINDS.run) || k.has('ShiftRight') || input.pad.run };
}

export function endFrame() { input.pressed.clear(); input.camDX = input.camDY = 0; input.zoom = 0; input.tap = null; }
