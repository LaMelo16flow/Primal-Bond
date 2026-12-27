// Primal Bond — keyboard and mouse input (controllers: gamepad.js)
export const input = {
  keys: new Set(),
  pressed: new Set(),     // actions pressed this frame
  camDX: 0, camDY: 0, zoom: 0,
  tap: null,             // a quick click or tap on the ground: {x, y} screen point (tap-to-move)
  holdAt: 0,             // when the left button went down and has stayed still (hold to charge)
  camManual: 0,          // seconds since the player last turned the camera by hand
  pad: { x: 0, y: 0, run: false }, // controller left stick (js/gamepad.js)
};

// rebindable keys (Settings → Controls). Each action can have one main key; the extras stay fixed.
export const DEFAULT_BINDS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', run: 'ShiftLeft',
  m1: 'Digit1', m2: 'Digit2', m3: 'Digit3', m4: 'Digit4', dodge: 'Space', jump: 'KeyC', act: 'KeyE', back: 'KeyQ', tether: 'KeyF', strike: 'KeyX', echo: 'KeyR', menu: 'Escape' };
export const BINDS = { ...DEFAULT_BINDS };
try { Object.assign(BINDS, JSON.parse(localStorage.getItem('pb_binds') || '{}')); } catch (e) {}
let ACTIONS = {};
function rebuild() {
  ACTIONS = { Numpad1: '1', Numpad2: '2', Numpad3: '3', Numpad4: '4', Enter: 'act', KeyH: 'q0', KeyG: 'q1', KeyJ: 'q2', KeyK: 'q3', KeyL: 'q4', KeyI: 'bag', KeyV: 'ride', KeyB: 'burst', KeyT: 'mark', KeyZ: 'sneak' };
  const map = { m1: '1', m2: '2', m3: '3', m4: '4', dodge: 'dodge', jump: 'jump', act: 'act', back: 'back', tether: 'tether', strike: 'strike', echo: 'echo', menu: 'menu' };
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
  addEventListener('keydown', e => {
    if (captureKey) { e.preventDefault(); const f = captureKey; captureKey = null; f(e.code); return; }
    if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
    if (!input.keys.has(e.code) && ACTIONS[e.code]) input.pressed.add(ACTIONS[e.code]);
    if (!input.keys.has(e.code) && [BINDS.up, BINDS.down, BINDS.left, BINDS.right, 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) input.pressed.add('moveTap');   // even a quick tap counts (e.g. to stand up)
    input.keys.add(e.code);
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', e => input.keys.delete(e.code));
  addEventListener('blur', () => { input.keys.clear(); input.holdAt = 0; });

  // mouse drag camera
  let dragging = false, lx = 0, ly = 0;
  let downAt = null;
  canvas.addEventListener('mousedown', e => { dragging = true; if (e.button === 0) input.holdAt = performance.now(); lx = e.clientX; ly = e.clientY; downAt = [e.clientX, e.clientY, performance.now()]; });
  addEventListener('mouseup', e => { dragging = false; input.holdAt = 0;
    if (downAt && e.target === canvas && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) < 6 && performance.now() - downAt[2] < 350) input.tap = { x: e.clientX, y: e.clientY };
    downAt = null; });
  addEventListener('mousemove', e => {
    if (!dragging) return;
    if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6 && performance.now() - downAt[2] < 320) input.holdAt = 0;
    input.camDX += e.clientX - lx; input.camDY += e.clientY - ly; lx = e.clientX; ly = e.clientY; input.camManual = 0;
  });
  canvas.addEventListener('wheel', e => { input.zoom += Math.sign(e.deltaY); }, { passive: true });
}

export function moveVector() {
  const k = input.keys;
  let x = 0, y = 0;
  if (k.has(BINDS.up) || k.has('ArrowUp')) y -= 1;
  if (k.has(BINDS.down) || k.has('ArrowDown')) y += 1;
  if (k.has(BINDS.left) || k.has('ArrowLeft')) x -= 1;
  if (k.has(BINDS.right) || k.has('ArrowRight')) x += 1;
  x += input.pad.x; y += input.pad.y;
  const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
  return { x, y, run: k.has(BINDS.run) || k.has('ShiftRight') || input.pad.run };
}

export function endFrame() { input.pressed.clear(); input.camDX = input.camDY = 0; input.zoom = 0; input.tap = null; }
