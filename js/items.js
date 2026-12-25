// Primal Bond — items: what they are, what they are made from, and their pictures. The texts are in i18n.js (it_<id>, itd_<id>).
// cat: food (heals and boosts) | fight (thrown) | gear (worn, one of each) | mat (used to make things)
export const ITEMS = {
  berry: { cat: 'food', use: 1 }, fish: { cat: 'food', use: 1 }, potion: { cat: 'food', use: 1 }, treat: { cat: 'food', use: 1 }, ward: { cat: 'food', use: 1 }, gale: { cat: 'food', use: 1 },
  bomb: { cat: 'fight', use: 1 }, net: { cat: 'fight', use: 1 },
  gloves: { cat: 'gear', who: 'hero' }, boots: { cat: 'gear', who: 'hero' }, pendant: { cat: 'gear', who: 'hero' },
  fang: { cat: 'gear', who: 'kin' }, shell: { cat: 'gear', who: 'kin' }, bell: { cat: 'gear', who: 'kin' },
  ore: { cat: 'mat', use: 1 }, thread: { cat: 'mat' }, herb: { cat: 'mat' }, ember: { cat: 'mat' },
};
export const CATS = ['food', 'fight', 'gear', 'mat'];
export const RECIPES = [
  { id: 'potion', n: 1, need: { berry: 3 } }, { id: 'treat', n: 1, need: { berry: 1, fish: 1 } }, { id: 'ward', n: 1, need: { herb: 2, berry: 1 } }, { id: 'gale', n: 1, need: { herb: 1, fish: 1 } },
  { id: 'net', n: 2, need: { thread: 2, herb: 1 } }, { id: 'bomb', n: 2, need: { ember: 1, thread: 1 } },
  { id: 'gloves', n: 1, need: { thread: 4, ore: 1 } }, { id: 'boots', n: 1, need: { thread: 3, herb: 3 } }, { id: 'pendant', n: 1, need: { ore: 2, fish: 2 } },
  { id: 'fang', n: 1, need: { ore: 2, ember: 1 } }, { id: 'shell', n: 1, need: { ore: 3, thread: 2 } }, { id: 'bell', n: 1, need: { ore: 2, thread: 3 } },
];
export const QUICK_KEYS = ['H', 'G', 'J', 'K', 'L'];
export const QUICK_START = ['berry', 'potion', 'fish', 'treat', 'net'];
export const canMake = (r, inv) => Object.entries(r.need).every(([k, n]) => (inv[k] || 0) >= n) && !(ITEMS[r.id].cat === 'gear' && (inv[r.id] || 0) > 0);

const P = (d, f) => `<path d="${d}" fill="${f}"/>`, C = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`, S = (d, c, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const flask = (a, b, c) => P('M19 6h10v9l9 17a8 8 0 0 1-7 11H17a8 8 0 0 1-7-11l9-17z', '#dff2f4') + P('M15 26h18l4 8a6 6 0 0 1-5 8H16a6 6 0 0 1-5-8z', a) + P('M15 26h18l1.500 3c-6 3-12-2-21 0z', b) + P('M17 4h14v5H17z', '#a8713c') + C(20, 35, 2, c) + C(27, 32, 1.600, c);
const PIC = {
  berry: C(17, 30, 9, '#e0304a') + C(31, 31, 9, '#c4203c') + C(24, 20, 9, '#f0506a') + C(21, 17, 2.500, '#ffc0ca') + P('M24 12c1-6 7-8 12-6-1 5-6 8-12 6z', '#4aa84a'),
  fish: P('M6 24c8-12 22-12 30 0-8 12-22 12-30 0z', '#4fb4dc') + P('M33 24l10-8v16z', '#2f8ab4') + P('M8 26c8 7 18 7 26 0-7 9-19 9-26 0z', '#c8eef8') + C(14, 22, 2.200, '#1c2a3a') + S('M21 17c3 4 3 10 0 14', '#2f8ab4', 2),
  potion: flask('#3fd08a', '#8af0bc', '#eafff4'), ward: flask('#5a78e0', '#a0b4ff', '#eef2ff'), gale: flask('#e8b030', '#ffe07a', '#fffbe0'),
  treat: P('M8 24a8 8 0 0 1 10-10h12a8 8 0 0 1 10 10 8 8 0 0 1-10 10H18A8 8 0 0 1 8 24z', '#d08a48') + P('M12 20c6-5 18-5 24 0-6-2-18-2-24 0z', '#f0bc7a') + C(18, 25, 2, '#8a4a20') + C(25, 28, 2, '#8a4a20') + C(31, 24, 2, '#8a4a20'),
  bomb: C(23, 28, 14, '#5a3a4a') + P('M12 24a12 12 0 0 1 12-9c-6 2-9 6-9 12z', '#8a6478') + P('M20 28l5-8v6h5l-6 9v-7z', '#ffb040') + S('M30 17c2-5 5-6 8-5', '#c8a070') + C(39, 11, 4, '#ff7a2a') + C(39, 11, 2, '#fff0b0'),
  net: S('M8 14c10 8 22 8 32 0M7 24c11 7 23 7 34 0M10 35c9 4 19 4 28 0M14 10c-3 10-3 18 2 28M24 12v29M34 10c3 10 3 18-2 28', '#ffd36e', 2.600) + C(14, 10, 3, '#8ff0ff') + C(34, 10, 3, '#8ff0ff') + C(24, 41, 3, '#8ff0ff'),
  gloves: P('M12 42V24l-4-8c-1-3 3-5 5-2l4 6V9c0-3 4-3 4 0v8-11c0-3 5-3 5 0v11-9c0-3 4-3 4 0v11-6c0-3 4-3 4 0v17c0 6-2 8-3 12z', '#b0743c') + P('M12 36h19v6H12z', '#ffd36e') + C(23, 27, 4, '#ffe9a8'),
  boots: S('M8 30c8-10 24-10 32 0', '#58c8a8', 6) + S('M10 20c8-9 20-9 28 0', '#a8f0dc', 4) + P('M20 26l4-8 4 8-4 8z', '#ffe07a'),
  pendant: S('M10 8c2 12 8 16 14 18 6-2 12-6 14-18', '#d8b46a') + P('M24 24c8 4 9 12 0 19-9-7-8-15 0-19z', '#ff7a80') + P('M24 28c-4 3-4 7-1 11-6-4-6-9 1-11z', '#ffc4c0'),
  fang: S('M12 8c4 7 20 7 24 0', '#a8713c') + P('M17 13h14c2 12-3 22-9 30-5-9-8-19-5-30z', '#f4ead0') + P('M25 13h6c2 12-3 22-9 30 4-9 5-19 3-30z', '#d0bc94') + P('M17 13h14v5H17z', '#ff7a2a'),
  shell: P('M24 41C8 34 5 20 12 11c5 3 7 3 12-3 5 6 7 6 12 3 7 9 4 23-12 30z', '#4aa8b8') + S('M24 38V13M23 38C16 30 14 22 14 16M25 38c7-8 9-16 9-22', '#a8e8ec', 2.500),
  bell: P('M12 34c4-4 3-10 4-15a8 8 0 0 1 16 0c1 5 0 11 4 15z', '#ffcf5a') + P('M12 34c4-4 3-10 4-15 1-4 4-6 7-7-4 8 0 16-4 22z', '#fff0a8') + C(24, 38, 4, '#c08a2a') + S('M24 11V6', '#c08a2a', 4),
  ore: P('M8 36l6-16 12-6 13 10 2 12-8 6H14z', '#6a6470') + P('M14 20l12-6-3 12-11 2z', '#8c8694') + P('M22 30l5-10 5 8-3 9z', '#ffcf6a') + P('M13 34l3-6 4 5-2 5z', '#ffb030'),
  thread: P('M14 9h20v6H14zM14 34h20v6H14z', '#a8713c') + P('M16 15h16v19H16z', '#ffd36e') + S('M16 19l16 3M16 24l16 3M16 29l16 3', '#fff3c0', 2) + S('M32 31c7 0 8 6 5 10', '#ffd36e', 2.500),
  herb: P('M24 42c-2-10-12-10-15-20 9-1 14 4 15 11 1-10-3-16 3-26 7 8 5 16-1 26 3-6 7-9 13-8-2 9-9 9-13 17z', '#4ac0a0') + S('M24 41c0-10 1-18 3-28', '#b8fff0', 2),
  ember: P('M12 34l4-16 9-9 10 11 2 14-10 7z', '#7a2a1a') + P('M18 32l4-12 5-6 5 9 0 10-6 5z', '#ff6a1e') + P('M22 30l3-10 4 7-2 7z', '#ffd87a'),
};
export const itemPic = (id, size = '2em') => `<svg class="ipic" viewBox="0 0 48 48" width="${size}" height="${size}" aria-hidden="true">${PIC[id] || ''}</svg>`;
