import { icon, esc } from './icons.js';
import { itemPic, QUICK_KEYS } from './items.js';
// Primal Bond — dialogue, toasts, HUD, Resonance minigame
import { t } from './i18n.js';
import { SPECIES, MOVES, TYPES, kinStats, xpToNext, kinName as kn, kinMoves } from './data.js';
import { getLang } from './i18n.js';

const $ = id => document.getElementById(id);
let busy = false;
export const isBusy = () => busy;

// ---------- dialogue ----------
import { speak, stop as stopVoice } from './voice.js';
let sayWho = 'narrator';
export function setSpeakerId(id) { sayWho = id || 'narrator'; }
let skipping = false;
export function setSkip(v) { skipping = v; if (v && sayFinish) sayFinish(); }
let sayFinish = null;
// what the scene needs to know: who is speaking, whether words are appearing now, whether the player is choosing
export const talkState = { who: null, typing: false, choosing: false };
export function say(speaker, lines, choices = null) {
  if (skipping && !choices) return Promise.resolve(-1);   // skipped cutscene: lines without a choice pass straight by
  return new Promise(resolve => {
    busy = true;
    const box = $('dialogue'), sp = box.querySelector('.speaker'), tx = box.querySelector('.text'), ch = box.querySelector('.choices'), nx = box.querySelector('.next');
    box.classList.remove('hidden');
    sp.textContent = speaker; sp.style.display = speaker ? '' : 'none'; box.classList.toggle('narr', !speaker);
    talkState.who = speaker || null; talkState.choosing = false;
    let i = 0, typing = null, full = '';
    const showLine = () => {
      full = lines[i]; tx.textContent = ''; ch.innerHTML = ''; nx.style.display = '';
      speak(full, sayWho);
      if (i === lines.length - 1 && choices) choices.forEach(c => speak(c, 'narrator', true));   // choices are read out too
      let n = 0, last = performance.now(), due = 0; clearInterval(typing); talkState.typing = true;   // by the clock, so slow devices type as fast; short breaths at commas and full stops
      typing = setInterval(() => { const now = performance.now(); due += now - last; last = now;
        while (due > 0 && n < full.length) { const c = full[n++]; due -= 9; if (n < full.length - 1 && full[n] === ' ') due -= /[.!?…]/.test(c) ? 200 : /[,;:—]/.test(c) ? 80 : 0; } tx.textContent = full.slice(0, n); if (n >= full.length) { clearInterval(typing); typing = null; talkState.typing = false; maybeChoices(); } }, 18);
    };
    const maybeChoices = () => {
      if (i === lines.length - 1 && choices) {
        nx.style.display = 'none'; talkState.choosing = true;
        choices.forEach((c, k) => {
          const b = document.createElement('button'); b.textContent = c;
          b.onclick = e => { e.stopPropagation(); finish(k); };
          ch.appendChild(b);
        });
      }
    };
    const advance = () => {
      if (typing) { clearInterval(typing); typing = null; talkState.typing = false; tx.textContent = full; maybeChoices(); return; }
      if (i === lines.length - 1 && choices) return;
      i++;
      if (i >= lines.length) finish(-1); else showLine();
    };
    const onKey = e => {
      if (['Space', 'KeyE', 'Enter'].includes(e.code)) { e.preventDefault(); advance(); }
      if (choices && i === lines.length - 1 && !typing) { const k = parseInt(e.key) - 1; if (k >= 0 && k < choices.length) finish(k); }
    };
    const onClick = () => advance();
    function finish(k) {
      talkState.typing = talkState.choosing = false; talkState.who = null; sayFinish = null; stopVoice(); sayWho = 'narrator';
      clearInterval(typing);
      removeEventListener('keydown', onKey, true); box.removeEventListener('click', onClick);
      box.classList.add('hidden');
      setTimeout(() => { busy = false; resolve(k); }, 120);
    }
    addEventListener('keydown', onKey, true); box.addEventListener('click', onClick);
    if (!choices) sayFinish = () => finish(-1);
    showLine();
  });
}

// ---------- act title card ----------
export function actCard(top, title) {
  const el = $('actcard'); el.innerHTML = ''; const a = document.createElement('small'), b = document.createElement('b'); a.textContent = top; b.textContent = title; el.append(a, b);
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 5200);
}
// ---------- toast ----------
let toastT = null;
export function toast(msg, ms = 1800) {
  speak(msg, 'narrator', true);
  const el = $('toast'); el.textContent = msg; el.classList.add('show');
  clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), ms);
}

export function floatText(x, y, text, eff = false, color = null) {
  const d = document.createElement('div');
  d.className = 'dmg' + (eff ? ' eff' : ''); d.textContent = text;
  d.style.left = x + 'px'; d.style.top = y + 'px';
  if (color) d.style.color = color;
  document.body.appendChild(d); setTimeout(() => d.remove(), 900);
}

export function objective(text) { $('objective').innerHTML = text ? icon('pin', '#ffd24a') + ' ' + esc(text) : ''; $('objective').style.display = text ? '' : 'none'; }
export function prompt(text, ico) { const p = $('prompt'); if (text) { p.innerHTML = (ico ? icon(ico, '#ffd24a') + ' ' : '') + esc(text) + ' ' + icon('hand', '#ffd24a'); p.classList.remove('hidden'); } else p.classList.add('hidden'); }

// ---------- HUD ----------
export function kinName(k) { return kn(k); }
export function renderParty(state) {
  const el = $('party');
  const card = (k, role) => {
    const mx = kinStats(k).maxHp, xp = `<div class="xp"><i style="width:${Math.min(100, k.xp / xpToNext(k.level) * 100)}%"></i></div>`, pct = Math.max(0, k.hp / mx * 100);
    return `<div class="pmem ${role === 'partner' ? 'active' : ''} ${k.hp <= 0 ? 'fainted' : ''}">
      <div class="row"><b>${role === 'echo' ? '◇ ' : '★ '}${kinName(k)}</b><span>${t('lv')} ${k.level}</span></div>
      ${role === 'echo' ? `<div class="bar"><div class="fill" id="echo-cd" style="width:100%;background:#9ff0ff"></div></div><small style="opacity:.7">${t('echoKey')}</small>` : `<div class="bar"><div class="fill hp ${pct < 30 ? 'low' : ''}" style="width:${pct}%"></div></div>`}${xp}</div>`;
  };
  const p = state.party[state.active];
  let ei = state.echo >= 0 && state.echo !== state.active && state.party[state.echo] ? state.echo : state.party.findIndex((k, j) => j !== state.active && !k.job);
  el.innerHTML = (p ? card(p, 'partner') : '') + (ei >= 0 ? card(state.party[ei], 'echo') : '') +
    `<div class="pmem" style="width:fit-content">◆ ${t('shards')}: ${state.shards || 0}</div>`;
}
export function setEchoCd(frac) { const e = $('echo-cd'); if (e) e.style.width = (1 - frac) * 100 + '%'; }
// a picture for each Lineage and each kind of move, so moves can be told apart without reading
const moveIcons = mv => icon(mv.kind, '#fff') + icon(mv.type, TYPES[mv.type].color);
export function renderMoves(kin) {
  const el = $('moves');
  if (!kin) { el.innerHTML = ''; return; }
  const L = getLang();
  el.innerHTML = kinMoves(kin).map((m, i) => {
    const mv = MOVES[m];
    return `<div class="move" style="border-color:${TYPES[mv.type].color}"><span class="key">${i + 1}</span><div class="micon">${moveIcons(mv)}</div><div class="mname">${mv[L]}</div><div style="opacity:.7">${TYPES[mv.type][L]}</div><div class="cd" id="cd${i}" style="height:0%"></div></div>`;
  }).join('');
}
export function updateCooldowns(kin, cds) {
  if (!kin) return;
  kinMoves(kin).forEach((m, i) => {
    const el = $('cd' + i); if (!el) return;
    el.style.height = Math.max(0, (cds[m] || 0) / MOVES[m].cd * 100) + '%';
  });
}
export function setTether(v) {
  $('tether').querySelector('.fill').style.width = v + '%';
  $('tether').classList.toggle('full', v >= 100);
}
export function enemyBar(w) {
  const el = $('enemy-bar');
  if (!w) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  el.querySelector('.ename').textContent = (w.hollow ? '☾ ' : '') + (w.displayName || SPECIES[w.species].name) + '  ' + t('lv') + ' ' + w.level;
  el.querySelector('.fill').style.width = Math.max(0, w.hp / w.maxHp * 100) + '%';
  el.querySelector('.calm-tag').classList.toggle('hidden', w.state !== 'calm');
  el.querySelector('.calm-tag').textContent = w.hollow ? t('calmPurify') : t('calmTag');
}

// ---------- Resonance minigame ----------
// rings: number of rings; need: hits needed; tol: pixel tolerance
export function resonance({ rings = 4, need = 3, tol = 16, dur = 1300 } = {}) {
  if (window.__pbAutoBond) return Promise.resolve(true);   // automated tests only
  return new Promise(resolve => {
    busy = true;
    const el = $('resonance'), ring = el.querySelector('.res-ring'), pips = el.querySelector('.res-pips');
    el.classList.remove('hidden');
    pips.innerHTML = Array.from({ length: rings }, () => '<span>○</span>').join('');
    let idx = 0, hits = 0, start = performance.now(), raf, locked = false, shown = 240;
    const TARGET = 90, MAX = 240;
    const size = () => MAX - (MAX * (performance.now() - start)) / dur;
    const mark = ok => {
      pips.children[idx].textContent = ok ? '✦' : '✕';
      pips.children[idx].style.color = ok ? '#ffd36e' : '#ff6a5a';
      if (ok) hits++;
      idx++; locked = true;
      setTimeout(() => {
        locked = false;
        if (idx >= rings || hits >= need || rings - idx + hits < need) return done();
        start = performance.now();
      }, 350);
    };
    const tick = () => {
      if (!locked) {
        const s = size();
        if (s <= 0) mark(false);
        shown = Math.max(0, s); ring.style.width = ring.style.height = shown + 'px';
      }
      raf = requestAnimationFrame(tick);
    };
    const tap = e => {
      if (e.type === 'keydown') { if (!['Space', 'KeyE', 'Enter'].includes(e.code)) return; e.preventDefault(); e.stopPropagation(); }
      if (locked) return;
      // judge against the ring the player actually sees, so slow screens stay fair
      const ok = Math.abs(shown - TARGET) <= tol; window.__pbTap && window.__pbTap(ok); mark(ok);
    };
    function done() {
      cancelAnimationFrame(raf);
      removeEventListener('keydown', tap, true); el.removeEventListener('pointerdown', tap);
      setTimeout(() => { el.classList.add('hidden'); busy = false; resolve(hits >= need); }, 300);
    }
    addEventListener('keydown', tap, true); el.addEventListener('pointerdown', tap);
    tick();
  });
}

export function fade(on) { $('fade').classList.toggle('on', on); return new Promise(r => setTimeout(r, 650)); }

// a quick full-screen colour flash (red when your Kin is hurt, gold for a Tether Strike)
export function flash(color, strength = 0.5) {
  const el = $('flash'); if (!el) return;
  el.style.transition = 'none'; el.style.background = `radial-gradient(ellipse at center, transparent 40%, ${color})`; el.style.opacity = strength;
  requestAnimationFrame(() => { el.style.transition = 'opacity .45s'; el.style.opacity = 0; });
}

// first fight: the attack buttons glow and a hand points at them for a few seconds
export function showMoveHint() {
  const m = $('moves'); m.classList.add('glow');
  const h = document.createElement('div'); h.className = 'hand'; h.innerHTML = icon('hand', '#ffd24a', '56px'); document.body.appendChild(h);
  setTimeout(() => { m.classList.remove('glow'); h.remove(); }, 6000);
}

// the hero's own health bar (under the party)
export function playerHp(v) {
  const el = $('php'); if (!el) return;
  if (!el.dataset.init) { el.querySelector('.ico-slot').innerHTML = icon('bond', '#ff6a6a'); el.dataset.init = 1; }
  el.querySelector('i').style.width = Math.max(0, Math.min(100, v)) + '%'; el.classList.toggle('low', v < 30);
}
// the quick bar: five items you choose in the bag, each with its key
let quickOf = () => [];
export function setQuick(fn) { quickOf = fn; }
export function renderItems(inv, onUse) {
  const el = $('items'); if (!el) return;
  el.innerHTML = quickOf().map((k, i) => k ? `<button class="item" data-k="${k}" title="${esc(t('it_' + k))}" ${inv[k] ? '' : 'disabled'}>${itemPic(k, '1.9em')}<b>${inv[k] || 0}</b><small>${QUICK_KEYS[i]}</small></button>` : `<button class="item empty" disabled><small>${QUICK_KEYS[i]}</small></button>`).join('') + `<button class="item" data-k="bag">${icon('chest', '#ffcf6a', '1.4em')}<small>I</small></button><button class="item" data-k="ride">${icon('dodge', '#ffd24a', '1.4em')}<small>V</small></button><button class="item" data-k="burst">${icon('tether', '#ffd36e', '1.4em')}<small>B</small></button>`;
  el.querySelectorAll('button').forEach(b => (b.onclick = e => { e.stopPropagation(); b.blur(); onUse(b.dataset.k); }));
}
// what you just picked up slides in at the side
export function gotItem(k, n) {
  const box = $('loot'); if (!box) return; const same = [...box.children].find(c => c.dataset.k === k && !c.classList.contains('out'));
  if (same) { n += +same.dataset.n; clearTimeout(same._t); }
  const d = same || document.createElement('div'); d.dataset.k = k; d.dataset.n = n; d.className = 'got'; d.innerHTML = `${itemPic(k, '2em')}<b>+${n}</b><span>${esc(t('it_' + k))}</span>`; if (!same) box.append(d);
  d._t = setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, 2600);
}
// boosts that are running, with the seconds left
export function buffs(list) { const el = $('buffs'); if (!el) return; const h = list.map(([k, s]) => `<span>${itemPic(k, '1.5em')}${s}s</span>`).join(''); if (el._h !== h) el.innerHTML = el._h = h; }
