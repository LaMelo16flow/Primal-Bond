// Primal Bond — game controller (standard layout, Gamepad API).
// In play the buttons act like their keyboard keys, so every keyboard feature works with a controller too.
// When a menu or the title screen has buttons on screen, the D-pad or left stick moves between them, A presses, B goes back.
import { input, BINDS } from './input.js';

export const PAD = { connected: false, uiFocus: null };
const DEAD = 0.22;
let prev = [], navHold = 0, lastNav = '';
// button index -> key code (read each time so rebinding keys also changes the controller)
const keyFor = i => ({
  0: 'Enter', 1: BINDS.dodge, 2: BINDS.m1, 3: BINDS.m2, 4: BINDS.m3, 5: BINDS.m4,
  6: BINDS.back, 7: BINDS.tether, 8: 'KeyV', 9: BINDS.menu, 10: BINDS.jump, 11: BINDS.echo,
  12: 'KeyH', 13: 'KeyG', 14: 'KeyB', 15: 'KeyJ',
})[i];
const key = (type, code) => dispatchEvent(new KeyboardEvent(type, { code, key: code === 'Enter' ? 'Enter' : code === 'Escape' ? 'Escape' : '', bubbles: true }));

// buttons the player can reach on screen outside the play HUD
function uiButtons() {
  return [...document.querySelectorAll('button, input[type=range], .schoice button')].filter(b => {
    if (b.disabled || b.closest('#hud, #touch, #skipcut, .hidden')) return false;
    const r = b.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false;
    const s = getComputedStyle(b); return s.visibility !== 'hidden' && s.display !== 'none' && b.offsetParent !== null;
  });
}
function focusBtn(b) {
  if (PAD.uiFocus && PAD.uiFocus !== b) PAD.uiFocus.classList.remove('padfocus');
  PAD.uiFocus = b; if (!b) return;
  b.classList.add('padfocus'); try { b.focus({ preventScroll: false }); } catch (e) {}
}
// nearest button in a direction from the focused one
function moveFocus(list, dx, dy) {
  const cur = list.includes(PAD.uiFocus) ? PAD.uiFocus : null;
  if (!cur) return focusBtn(list[0]);
  const c = cur.getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2;
  let best = null, bs = Infinity;
  for (const b of list) {
    if (b === cur) continue;
    const r = b.getBoundingClientRect(), x = r.left + r.width / 2 - cx, y = r.top + r.height / 2 - cy;
    const along = x * dx + y * dy; if (along <= 4) continue;
    const side = Math.abs(x * dy - y * dx), s = along + side * 2.5;
    if (s < bs) { bs = s; best = b; }
  }
  if (best) focusBtn(best);
}

export function pollPad(dt) {
  let pads = []; try { pads = navigator.getGamepads ? navigator.getGamepads() : []; } catch (e) {}
  const p = [...pads].find(g => g && g.connected);
  input.pad = { x: 0, y: 0, run: false };
  PAD.connected = !!p; if (!p) { prev = []; return; }
  const ax = i => { const v = p.axes[i] || 0; return Math.abs(v) < DEAD ? 0 : v; };
  const down = p.buttons.map(b => !!(b && (b.pressed || b.value > 0.5)));
  const hit = i => down[i] && !prev[i];
  const list = uiButtons();
  if (list.length) {
    // menu mode
    if (!list.includes(PAD.uiFocus)) focusBtn(list[0]); // a new screen: start on its first button
    let dx = (down[15] ? 1 : 0) - (down[14] ? 1 : 0), dy = (down[13] ? 1 : 0) - (down[12] ? 1 : 0);
    if (!dx && !dy) { const sx = ax(0), sy = ax(1); if (Math.abs(sx) > 0.6 || Math.abs(sy) > 0.6) { if (Math.abs(sx) > Math.abs(sy)) dx = Math.sign(sx); else dy = Math.sign(sy); } }
    const dir = dx + ',' + dy;
    if (dx || dy) {
      navHold -= dt;
      if (dir !== lastNav || navHold <= 0) {
        const f = PAD.uiFocus;
        if (f && f.type === 'range' && dx) { f.value = +f.value + dx * (+f.step || 0.05); f.dispatchEvent(new Event('input', { bubbles: true })); }
        else moveFocus(list, dx, dy);
        navHold = dir === lastNav ? 0.12 : 0.35;
      }
    } else navHold = 0;
    lastNav = dx || dy ? dir : '';
    if (hit(0)) { if (PAD.uiFocus) PAD.uiFocus.click(); else { focusBtn(list[0]); } }
    // B: the screen's own Back button if it has one, else Escape; Start: Escape (closes the pause menu)
    const back = list.find(b => /(^|-)(back|close)$/.test(b.id));
    if (hit(1) && back) back.click();
    else if (hit(1) || hit(9)) { key('keydown', 'Escape'); key('keyup', 'Escape'); }
  } else {
    if (PAD.uiFocus) focusBtn(null);
    // play mode: sticks and keys
    const mx = ax(0), my = ax(1);
    input.pad = { x: mx, y: my, run: Math.hypot(mx, my) > 0.92 };
    const rx = ax(2), ry = ax(3);
    if (rx || ry) { input.camDX += rx * 320 * dt; input.camDY += ry * 200 * dt; input.camManual = 0; }
    for (let i = 0; i < down.length; i++) {
      const k = keyFor(i); if (!k) continue;
      if (down[i] && !prev[i]) key('keydown', k);
      else if (!down[i] && prev[i]) key('keyup', k);
    }
  }
  prev = down;
}
addEventListener('gamepadconnected', () => { PAD.connected = true; });
