// Primal Bond — small drawn icons (no emoji): line pictures that sit in front of words people act on.
const P = {
  talk: 'M4 5h16v10H9l-5 4z',
  rest: 'M3 18V8m0 6h18v4M7 11a2 2 0 1 0 0-.1M11 10h8a2 2 0 0 1 2 2v2',
  bond: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',
  purify: 'M12 3v18M3 12h18M6 6l12 12M18 6L6 18',
  answer: 'M5 19L19 5m-4 0h4v4M5 5l6 6m2 2l6 6',
  chain: 'M9 15l6-6M8 11l-2 2a3 3 0 0 0 4 4l2-2m4-4l2-2a3 3 0 0 0-4-4l-2 2',
  chest: 'M3 10h18v9H3zM3 10l2-5h14l2 5M11 12h2v3h-2z',
  stone: 'M7 21V7a5 5 0 0 1 10 0v14zM10 10h4M10 14h4',
  play: 'M7 4l13 8-13 8z',
  next: 'M4 4l8 8-8 8M12 4l8 8-8 8',
  gear: 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10l2 2M5 19l2-2m10-10l2-2',
  save: 'M5 3h11l3 3v15H5zM8 3v5h7V3M8 14h8v7H8z',
  close: 'M5 5l14 14M19 5L5 19',
  dodge: 'M4 12a8 8 0 1 1 3 6M4 18v-6h6',
  tether: 'M8 12h8M6 8a4 4 0 0 0 0 8M18 8a4 4 0 0 1 0 8',
  echo: 'M6 20V10a6 6 0 0 1 12 0v10l-3-2-3 2-3-2z',
  back: 'M9 5L3 11l6 6M3 11h11a6 6 0 0 1 0 12',
  pin: 'M12 22s7-7 7-12a7 7 0 0 0-14 0c0 5 7 12 7 12zM12 7a3 3 0 1 0 0 .1',
  hand: 'M9 11V4a1.5 1.5 0 0 1 3 0v6m0-1a1.5 1.5 0 0 1 3 0v2m0-1a1.5 1.5 0 0 1 3 0v4c0 4-3 7-6 7s-5-2-7-5l-2-4a1.5 1.5 0 0 1 2.5-1.5L9 13',
  // kinds of move
  melee: 'M5 13l4-4 3 3 4-6 3 3-2 7H7z', dash: 'M3 8h9M3 12h13M3 16h9M14 6l6 6-6 6',
  proj: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8', area: 'M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M19 5l-4 4M9 15l-4 4',
  heal: 'M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z', guard: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  // Lineages
  forge: 'M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-3 2-4 2-7 2 1 3 3 3 5 1-2 0-6 0-9z', tide: 'M3 10c3-3 6 3 9 0s6 3 9 0M3 16c3-3 6 3 9 0s6 3 9 0',
  storm: 'M13 2L5 14h6l-2 8 8-12h-6z', bloom: 'M5 19C5 10 11 5 19 5c0 8-5 14-14 14zM5 19l8-8',
  dawn: 'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2', grief: 'M15 3a9 9 0 1 0 6 13A7 7 0 0 1 15 3z',
};
export function icon(name, color = 'currentColor', size = '1.15em') {
  const d = P[name]; if (!d) return '';
  return `<svg class="ico" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
}
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
