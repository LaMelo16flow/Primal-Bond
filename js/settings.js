import { voiceOn, setVoice } from './voice.js';
// Primal Bond — Settings screen (Graphics, Sound, Controls, Language). Saved in localStorage.
import { t, getLang } from './i18n.js';
import { BINDS, setBind, resetBinds, setCapture } from './input.js';
import * as SFX from './audio.js';

export const SETTINGS = { sens: 1, invertY: false, showFps: false, renderScale: 1, shake: true, textSize: 1, contrast: false, autoMoves: true };
try { Object.assign(SETTINGS, JSON.parse(localStorage.getItem('pb_settings') || '{}')); } catch (e) {}
const saveS = () => { try { localStorage.setItem('pb_settings', JSON.stringify(SETTINGS)); } catch (e) {} };
// Text size and high contrast act on the page itself, so they apply at once and on load.
export function applyDisplay() {
  if (![1, 1.2, 1.4].includes(SETTINGS.textSize)) SETTINGS.textSize = 1;
  document.documentElement.style.setProperty('--ts', SETTINGS.textSize);
  document.body.classList.toggle('hc', !!SETTINGS.contrast);
}
applyDisplay();

let hooks = {}, tab = 'graphics', el = null;
const KEY_ACTIONS = ['up', 'down', 'left', 'right', 'run', 'm1', 'm2', 'm3', 'm4', 'dodge', 'jump', 'act', 'back', 'strike', 'tether', 'echo', 'menu'];
export const keyName = c => c.replace(/^Key/, '').replace(/^Digit/, '').replace('Left', ' L').replace('Right', ' R').replace('Arrow', '↑→↓←'.includes(c) ? '' : 'Arrow ');

export function initSettings(h) {
  hooks = h;
  el = document.createElement('div'); el.id = 'settings'; el.className = 'screen hidden';
  document.body.appendChild(el);
}
export function openSettings() { render(); el.classList.remove('hidden'); }
export function closeSettings() { setCapture(null); el.classList.add('hidden'); if (hooks.onClose) hooks.onClose(); }
export const settingsOpen = () => el && !el.classList.contains('hidden');

function slider(id, label, val, min, max, step, fmt) {
  return `<div class="srow"><label>${label}</label><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><span class="sval" id="${id}-v">${fmt(val)}</span></div>`;
}
function toggle(id, label, on) { return `<div class="srow"><label>${label}</label><button class="stog${on ? ' on' : ''}" id="${id}">${t(on ? 'on' : 'off')}</button></div>`; }
function choice(id, label, opts, cur) {
  return `<div class="srow"><label>${label}</label><div class="schoice" id="${id}">${opts.map(([v, n]) => `<button data-v="${v}" class="${v === cur ? 'on' : ''}">${n}</button>`).join('')}</div></div>`;
}

function render() {
  const g = hooks.getGraphics(), V = SFX.getVolumes(), pct = v => Math.round(v * 100) + '%';
  let body = '';
  if (tab === 'graphics') {
    body = choice('s-q', t('set_quality'), [['auto', t('q_auto')], ['min', t('q_min')], ['low', t('q_low')], ['medium', t('q_med')], ['high', t('q_high')], ['ultra', t('q_ultra')]], g.mode) +
      `<p class="snote">${g.mode === 'auto' ? t('set_autoNote', { q: t('q_' + ({ medium: 'med' }[g.level] || g.level)) }) : ''}</p>` +
      `<p class="snote">${g.gpu ? t('set_gpu', { n: g.gpu }) : t('set_noGpu')}</p>` +
      slider('s-res', t('set_res'), SETTINGS.renderScale, 0.5, 1, 0.05, pct) +
      toggle('s-fps', t('set_fps'), SETTINGS.showFps) +
      toggle('s-shake', t('set_shake'), SETTINGS.shake) +
      (hooks.canFullscreen() ? toggle('s-full', t('set_full'), !!document.fullscreenElement) : '');
  } else if (tab === 'sound') {
    body = slider('s-master', t('set_master'), V.master, 0, 1, 0.05, pct) + slider('s-music', t('set_music'), V.music, 0, 1, 0.05, pct) +
      slider('s-sfx', t('set_sfx'), V.sfx, 0, 1, 0.05, pct) + toggle('s-mute', t('set_mute'), SFX.isMuted());
  } else if (tab === 'controls') {
    body = toggle('s-auto', t('set_auto'), SETTINGS.autoMoves) + `<p class="snote">${t('set_autoNote')}</p>` + slider('s-sens', t('set_sens'), SETTINGS.sens, 0.3, 2.5, 0.1, v => v.toFixed(1) + '×') + toggle('s-inv', t('set_invert'), SETTINGS.invertY) +
      `<h3>${t('set_keys')}</h3><div class="skeys">` + KEY_ACTIONS.map(a => `<div class="srow key"><label>${t('act_' + a)}</label><button class="skey" data-a="${a}">${keyName(BINDS[a])}</button></div>`).join('') +
      `</div><button class="sreset" id="s-reset">${t('set_resetKeys')}</button><p class="snote">${t('set_pad')}</p>`;
  } else if (tab === 'display') {
    body = choice('s-text', t('set_text'), [['1', t('ts_normal')], ['1.2', t('ts_large')], ['1.4', t('ts_xl')]], String(SETTINGS.textSize)) +
      toggle('s-hc', t('set_contrast'), SETTINGS.contrast);
  } else {
    body = choice('s-lang', t('set_lang'), [['en', 'English'], ['fr', 'Français']], getLang());
  }
  el.innerHTML = `<div class="spanel"><h2>${t('settings')}</h2>
    <div class="stabs">${['graphics', 'display', 'sound', 'controls', 'language'].map(k => `<button data-t="${k}" class="${k === tab ? 'on' : ''}">${t('tab_' + k)}</button>`).join('')}</div>
    <div class="sbody">${body}</div><button class="big" id="s-close">${t('back')}</button></div>`;
  const $ = id => el.querySelector('#' + id);
  el.querySelectorAll('.stabs button').forEach(b => (b.onclick = () => { tab = b.dataset.t; render(); }));
  $('s-close').onclick = closeSettings;
  const onRange = (id, fn) => { const r = $(id); if (!r) return; r.oninput = () => { const v = +r.value; fn(v); $(id + '-v').textContent = id === 's-sens' ? v.toFixed(1) + '×' : Math.round(v * 100) + '%'; }; };
  if (tab === 'display') {
    el.querySelectorAll('#s-text button').forEach(b => (b.onclick = () => { SETTINGS.textSize = +b.dataset.v; saveS(); applyDisplay(); render(); }));
    $('s-hc').onclick = () => { SETTINGS.contrast = !SETTINGS.contrast; saveS(); applyDisplay(); render(); };
  }
  if (tab === 'controls') $('s-auto').onclick = () => { SETTINGS.autoMoves = !SETTINGS.autoMoves; saveS(); document.body.classList.toggle('automoves', SETTINGS.autoMoves); render(); };
  if (tab === 'graphics') {
    el.querySelectorAll('#s-q button').forEach(b => (b.onclick = () => { hooks.setGraphics(b.dataset.v); render(); }));
    onRange('s-res', v => { SETTINGS.renderScale = v; saveS(); hooks.applyGraphics(); });
    $('s-fps').onclick = () => { SETTINGS.showFps = !SETTINGS.showFps; saveS(); hooks.applyGraphics(); render(); };
    $('s-shake').onclick = () => { SETTINGS.shake = !SETTINGS.shake; saveS(); render(); };
    if ($('s-full')) $('s-full').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}).finally(() => setTimeout(render, 200)); };
  } else if (tab === 'sound') {
    onRange('s-master', v => SFX.setVolumes({ master: v })); onRange('s-music', v => SFX.setVolumes({ music: v }));
    onRange('s-sfx', v => { SFX.setVolumes({ sfx: v }); SFX.play('ui'); });
    $('s-mute').onclick = () => { SFX.setMuted(!SFX.isMuted()); render(); };
  } else if (tab === 'controls') {
    onRange('s-sens', v => { SETTINGS.sens = v; saveS(); });
    $('s-inv').onclick = () => { SETTINGS.invertY = !SETTINGS.invertY; saveS(); render(); };
    el.querySelectorAll('.skey').forEach(b => (b.onclick = () => {
      b.textContent = t('set_pressKey'); b.classList.add('wait');
      setCapture(code => { if (code !== 'Escape' || b.dataset.a === 'menu') setBind(b.dataset.a, code); render(); });
    }));
    $('s-reset').onclick = () => { resetBinds(); render(); };
  } else {
    el.querySelectorAll('#s-lang button').forEach(b => (b.onclick = () => { hooks.setLang(b.dataset.v); render(); }));
  }
}
