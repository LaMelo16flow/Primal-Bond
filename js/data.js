// Primal Bond — game data: Primal Lineages, moves, Kin, Awakening
// Every Kin is a fragment of one of the shattered Primals. Its Lineage decides its strengths.
export const LINEAGES = {
  dawn:  { color: '#ffd76a', glow: 0xffc940, en: 'Dawn',  fr: 'Aube',      primal: 'Solvane' },
  tide:  { color: '#3fd0d8', glow: 0x2fd8e0, en: 'Tide',  fr: 'Marée',     primal: 'Thalassor' },
  forge: { color: '#ff7a2a', glow: 0xff5a10, en: 'Forge', fr: 'Forge',     primal: 'Kharnox' },
  bloom: { color: '#7be06a', glow: 0x58e070, en: 'Bloom', fr: 'Floraison', primal: 'Sylvara' },
  storm: { color: '#8fb8ff', glow: 0x6aa8ff, en: 'Storm', fr: 'Tempête',   primal: 'Vael' },
  grief: { color: '#b07aff', glow: 0x9b50ff, en: 'Grief', fr: 'Deuil',     primal: 'Umbriel' },
};
// The Primals' old rivalries: each Lineage breaks the next one in the circle.
// Storm shatters the Forge · the Forge boils the Tide · the Tide drowns the Dawn ·
// the Dawn burns away Grief · Grief withers Bloom · Bloom roots and calms the Storm.
export const CIRCLE = ['storm', 'forge', 'tide', 'dawn', 'grief', 'bloom'];
export function lineageMult(atk, def) {
  const i = CIRCLE.indexOf(atk), j = CIRCLE.indexOf(def);
  if (i < 0 || j < 0) return 1;
  if ((i + 1) % 6 === j) return 1.5;
  if ((j + 1) % 6 === i) return 0.67;
  return 1;
}
export const TYPES = LINEAGES; // older code reads TYPES

// kind: melee | proj | area | dash | heal | guard
export const MOVES = {
  // Kharnling — forge hound
  cinderFang:   { type: 'forge', kind: 'melee', power: 18, cd: 1.2, range: 2.3, en: 'Cinder Fang',   fr: 'Croc de Cendre' },
  slagSpit:     { type: 'forge', kind: 'proj',  power: 14, cd: 1.6, range: 14,  en: 'Slag Spit',     fr: 'Crachat de Scorie' },
  anvilCharge:  { type: 'forge', kind: 'dash',  power: 16, cd: 3,   range: 7,   en: 'Anvil Charge',  fr: 'Charge Enclume' },
  furnaceBurst: { type: 'forge', kind: 'area',  power: 26, cd: 6,   range: 4.3, en: 'Furnace Burst', fr: 'Souffle Fournaise' },
  // Solvyrm — dawn serpent
  sunCoil:      { type: 'dawn',  kind: 'melee', power: 16, cd: 1.2, range: 2.4, en: 'Sun Coil',      fr: 'Anneau Solaire' },
  daybreakRay:  { type: 'dawn',  kind: 'proj',  power: 16, cd: 1.7, range: 15,  en: 'Daybreak Ray',  fr: 'Rayon d\'Aurore' },
  dawnMend:     { type: 'dawn',  kind: 'heal',  power: 0.28, cd: 10, range: 0,  en: 'Dawn Mend',     fr: 'Soin d\'Aube' },
  corona:       { type: 'dawn',  kind: 'area',  power: 24, cd: 6,   range: 4.6, en: 'Corona',        fr: 'Couronne' },
  // Umbrisk — grief moth
  ashWing:      { type: 'grief', kind: 'melee', power: 16, cd: 1.1, range: 2.4, en: 'Ash Wing',      fr: 'Aile de Cendre' },
  sorrowDust:   { type: 'grief', kind: 'proj',  power: 15, cd: 1.6, range: 14,  en: 'Sorrow Dust',   fr: 'Poussière de Chagrin' },
  veil:         { type: 'grief', kind: 'guard', power: 0,  cd: 9,   range: 0,   en: 'Mourning Veil', fr: 'Voile de Deuil' },
  lament:       { type: 'grief', kind: 'area',  power: 25, cd: 6,   range: 4.6, en: 'Lament',        fr: 'Lamentation' },
  // Vaelynx — storm lynx
  thunderClaw:  { type: 'storm', kind: 'melee', power: 17, cd: 1.1, range: 2.3, en: 'Thunder Claw',  fr: 'Griffe Tonnerre' },
  featherBlade: { type: 'storm', kind: 'proj',  power: 15, cd: 1.5, range: 15,  en: 'Feather Blade', fr: 'Lame-Plume' },
  galePounce:   { type: 'storm', kind: 'dash',  power: 18, cd: 3,   range: 7,   en: 'Gale Pounce',   fr: 'Bond de Rafale' },
  squall:       { type: 'storm', kind: 'area',  power: 23, cd: 6,   range: 4.6, en: 'Squall',        fr: 'Grain' },
  // Thalossk — coral crab
  coralPinch:   { type: 'tide',  kind: 'melee', power: 17, cd: 1.3, range: 2.2, en: 'Coral Pinch',   fr: 'Pince Corail' },
  brineShot:    { type: 'tide',  kind: 'proj',  power: 15, cd: 1.7, range: 13,  en: 'Brine Shot',    fr: 'Jet de Saumure' },
  shellWard:    { type: 'tide',  kind: 'guard', power: 0,  cd: 9,   range: 0,   en: 'Shell Ward',    fr: 'Garde Carapace' },
  undertow:     { type: 'tide',  kind: 'area',  power: 24, cd: 6,   range: 4.4, en: 'Undertow',      fr: 'Contre-Courant' },
  // Fawnroot — bloom fawn
  antlerJab:    { type: 'bloom', kind: 'melee', power: 16, cd: 1.2, range: 2.4, en: 'Antler Jab',    fr: 'Coup de Bois' },
  seedVolley:   { type: 'bloom', kind: 'proj',  power: 14, cd: 1.5, range: 14,  en: 'Seed Volley',   fr: 'Salve de Graines' },
  verdantMend:  { type: 'bloom', kind: 'heal',  power: 0.28, cd: 10, range: 0,  en: 'Verdant Mend',  fr: 'Soin Verdoyant' },
  thornBloom:   { type: 'bloom', kind: 'area',  power: 24, cd: 6,   range: 4.4, en: 'Thorn Bloom',   fr: 'Éclosion d\'Épines' },
  // Mossgrim — moss-stone bear cub
  boulderSwipe: { type: 'bloom', kind: 'melee', power: 19, cd: 1.4, range: 2.3, en: 'Boulder Swipe', fr: 'Coup de Rocher' },
  sporeLob:     { type: 'bloom', kind: 'proj',  power: 15, cd: 1.8, range: 12,  en: 'Spore Lob',     fr: 'Lancer de Spores' },
  barkHide:     { type: 'bloom', kind: 'guard', power: 0,  cd: 9,   range: 0,   en: 'Bark Hide',     fr: 'Peau d\'Écorce' },
  rootQuake:    { type: 'bloom', kind: 'area',  power: 26, cd: 6,   range: 4.5, en: 'Root Quake',    fr: 'Séisme de Racines' },
  // Gloamkit — mourning fox-cat
  shadeSnap:    { type: 'grief', kind: 'melee', power: 17, cd: 1.1, range: 2.2, en: 'Shade Snap',    fr: 'Morsure d\'Ombre' },
  wispFire:     { type: 'grief', kind: 'proj',  power: 16, cd: 1.5, range: 15,  en: 'Wisp Fire',     fr: 'Feu Follet' },
  fadeStep:     { type: 'grief', kind: 'dash',  power: 17, cd: 2.8, range: 7,   en: 'Fade Step',     fr: 'Pas Évanoui' },
  dirge:        { type: 'grief', kind: 'area',  power: 24, cd: 6,   range: 4.6, en: 'Dirge',         fr: 'Chant Funèbre' },
  // Sylvara, the Verdant Stag (boss)
  antlerCharge: { type: 'bloom', kind: 'dash',  power: 30, cd: 3.5, range: 9,   en: 'Antler Charge', fr: 'Charge des Bois' },
  thornStorm:   { type: 'bloom', kind: 'proj',  power: 22, cd: 2,   range: 18,  en: 'Thorn Storm',   fr: 'Tempête d\'Épines' },
  rootSnare:    { type: 'bloom', kind: 'area',  power: 32, cd: 5,   range: 6,   en: 'Root Snare',    fr: 'Piège de Racines' },
  forestWrath:  { type: 'bloom', kind: 'area',  power: 40, cd: 8,   range: 8,   en: 'Forest Wrath',  fr: 'Colère de la Forêt' },
  // Hollow corruption
  hollowClaw:   { type: 'grief', kind: 'melee', power: 16, cd: 1.4, range: 2.3, en: 'Hollow Claw',   fr: 'Griffe Creuse' },
  hollowPulse:  { type: 'grief', kind: 'area',  power: 22, cd: 5.5, range: 4.4, en: 'Hollow Pulse',  fr: 'Pulsation Creuse' },
};

// Awakening moves are built per Lineage: Calm path gets Mend + Grace, Fury path gets Rush + Wrath.
for (const [id, L] of Object.entries(LINEAGES)) {
  MOVES[id + 'Mend']  = { type: id, kind: 'heal', power: 0.35, cd: 9,  range: 0,   en: `${L.en} Mend`,  fr: `Soin ${L.fr}` };
  MOVES[id + 'Grace'] = { type: id, kind: 'area', power: 36,   cd: 7,  range: 5.2, heal: 0.15, en: `${L.en} Grace`, fr: `Grâce ${L.fr}` };
  MOVES[id + 'Rush']  = { type: id, kind: 'dash', power: 28,   cd: 2.8, range: 8,  en: `${L.en} Rush`,  fr: `Ruée ${L.fr}` };
  MOVES[id + 'Wrath'] = { type: id, kind: 'area', power: 44,   cd: 7,  range: 5,   en: `${L.en} Wrath`, fr: `Colère ${L.fr}` };
}

export const SPECIES = {
  kharnling: {
    name: 'Kharnling', type: 'forge', hp: 66, atk: 14, def: 11, spd: 7, origin: 'Kharnox',
    moves: ['cinderFang', 'slagSpit', 'anvilCharge', 'furnaceBurst'],
    en: 'A hound of black forge-stone, molten light in its cracks. A splinter of Kharnox, still ashamed of the Chains its fire once made.',
    fr: 'Un chien de pierre de forge noire, la lumière en fusion dans ses fissures. Un éclat de Kharnox, encore honteux des Chaînes forgées par son feu.',
  },
  solvyrm: {
    name: 'Solvyrm', type: 'dawn', hp: 62, atk: 13, def: 10, spd: 7.5, origin: 'Solvane',
    moves: ['sunCoil', 'daybreakRay', 'dawnMend', 'corona'],
    en: 'A serpent of pale gold crystal with a sun-disc mask. A splinter of Solvane, who still wishes time could run backward.',
    fr: 'Un serpent de cristal d\'or pâle au masque solaire. Un éclat de Solvane, qui rêve encore de remonter le temps.',
  },
  umbrisk: {
    name: 'Umbrisk', type: 'grief', hp: 58, atk: 14, def: 9, spd: 8, origin: 'Umbriel',
    moves: ['ashWing', 'sorrowDust', 'veil', 'lament'],
    en: 'A moth of ash and violet runes. A splinter of Umbriel, it feels the pain of every Kin around it.',
    fr: 'Un papillon de cendre et de runes violettes. Un éclat d\'Umbriel, il ressent la douleur de chaque Kin autour de lui.',
  },
  vaelynx: {
    name: 'Vaelynx', type: 'storm', hp: 56, atk: 14, def: 9, spd: 8, origin: 'Vael',
    moves: ['thunderClaw', 'featherBlade', 'galePounce', 'squall'],
    en: 'A slate lynx with blade-feathers floating around it. A splinter of Vael: it hates cages.',
    fr: 'Un lynx d\'ardoise entouré de plumes-lames. Un éclat de Vael : il déteste les cages.',
  },
  thalossk: {
    name: 'Thalossk', type: 'tide', hp: 70, atk: 13, def: 14, spd: 5.5, origin: 'Thalassor',
    moves: ['coralPinch', 'brineShot', 'shellWard', 'undertow'],
    en: 'A crab whose shell is a broken coral ruin. A splinter of Thalassor, it remembers drowned names.',
    fr: 'Un crabe dont la carapace est une ruine de corail. Un éclat de Thalassor, il se souvient des noms noyés.',
  },
  fawnroot: {
    name: 'Fawnroot', type: 'bloom', hp: 60, atk: 12, def: 11, spd: 7, origin: 'Sylvara',
    moves: ['antlerJab', 'seedVolley', 'verdantMend', 'thornBloom'],
    en: 'A fawn of bark and jade crystal, with tiny glowing antlers. A splinter of Sylvara, gentle and curious.',
    fr: 'Un faon d\'écorce et de cristal de jade aux petits bois lumineux. Un éclat de Sylvara, doux et curieux.',
  },
  mossgrim: {
    name: 'Mossgrim', type: 'bloom', hp: 78, atk: 14, def: 14, spd: 5.5, origin: 'Sylvara',
    moves: ['boulderSwipe', 'sporeLob', 'barkHide', 'rootQuake'],
    en: 'A bear cub of mossy stone, slow and stubborn. It guards the old trees.',
    fr: 'Un ourson de pierre moussue, lent et têtu. Il garde les vieux arbres.',
  },
  gloamkit: {
    name: 'Gloamkit', type: 'grief', hp: 58, atk: 15, def: 9, spd: 8.5, origin: 'Umbriel',
    moves: ['shadeSnap', 'wispFire', 'fadeStep', 'dirge'],
    en: 'A fox-cat with a veil of smoke and a mourning mask. It appears where something was lost.',
    fr: 'Un renard-chat voilé de fumée au masque de deuil. Il apparaît là où quelque chose a été perdu.',
  },
  sylvara: {
    name: 'Sylvara', type: 'bloom', hp: 150, atk: 15, def: 13, spd: 6, origin: 'Sylvara', boss: true,
    moves: ['antlerCharge', 'thornStorm', 'rootSnare', 'forestWrath'],
    en: 'The Verdant Stag, a shard of a Primal, sick with the forest\'s pain.', fr: 'Le Cerf Verdoyant, éclat d\'un Primal, malade de la douleur de la forêt.',
  },
};
export const STARTERS = ['kharnling', 'solvyrm', 'umbrisk'];

// ---------- Awakening ----------
// Stage 0: Fragment. Stage 1 and 2: Awakened along the Calm or Fury path, chosen by the player at stage 1.
export const AWAKEN = [
  null,
  { level: 8,  trust: 20, shards: 1, mult: 1.25, scale: 1.2 },
  { level: 16, trust: 50, shards: 3, mult: 1.6,  scale: 1.45 },
];
export const AWAKEN_NAMES = {
  kharnling: { calm: ['Hearthward', 'Forgewarden'],  fury: ['Slagmaw', 'Infernhound'] },
  solvyrm:   { calm: ['Auralis', 'Dawnsovereign'],   fury: ['Glarefang', 'Sunscourge'] },
  umbrisk:   { calm: ['Elegis', 'Requielle'],        fury: ['Ashrend', 'Dirgewing'] },
  vaelynx:   { calm: ['Skyhush', 'Zephyrion'],       fury: ['Stormrend', 'Thundermane'] },
  thalossk:  { calm: ['Reefward', 'Tidewarden'],     fury: ['Riptalon', 'Maelcrag'] },
  fawnroot:  { calm: ['Mossvelt', 'Elderhart'],      fury: ['Thornbuck', 'Brambleking'] },
  mossgrim:  { calm: ['Grovebear', 'Oakmother'],     fury: ['Bramblemaul', 'Ruinclaw'] },
  gloamkit:  { calm: ['Vesperkit', 'Lumenmourn'],    fury: ['Wraithfang', 'Nightrend'] },
};
export const kinStage = k => k.stage || 0;
export function kinName(k) { const s = kinStage(k); return s ? AWAKEN_NAMES[k.species][k.path][s - 1] : SPECIES[k.species].name; }
export function kinTypes(k) { return [SPECIES[k.species].type]; }
export function kinMoves(k) {
  const m = SPECIES[k.species].moves.slice(), s = kinStage(k), lin = SPECIES[k.species].type;
  if (s >= 1) m[0] = lin + (k.path === 'calm' ? 'Mend' : 'Rush');
  if (s >= 2) m[3] = lin + (k.path === 'calm' ? 'Grace' : 'Wrath');
  if (s >= 1 && k.path === 'calm' && MOVES[m[2]].kind === 'heal') m[2] = SPECIES[k.species].moves[0]; // no double heal
  return m;
}
export function kinScale(k) { const s = kinStage(k); return s ? AWAKEN[s].scale : 1; }
// requirement for the next Awakening (or null when fully awakened)
export function nextAwaken(k) { const s = kinStage(k); return s >= 2 ? null : AWAKEN[s + 1]; }
// 'ok' | 'shards' (only shards missing) | null
export function awakenState(k, shards) {
  const r = nextAwaken(k); if (!r || k.level < r.level || k.trust < r.trust) return null;
  return shards >= r.shards ? 'ok' : 'shards';
}

export function statsFor(speciesId, level, stage = 0, path = null) {
  const s = SPECIES[speciesId];
  const g = (1 + (level - 1) * 0.12) * (stage ? AWAKEN[stage].mult : 1);
  const calm = path === 'calm' ? 1.15 : 1, fury = path === 'fury' ? 1.15 : 1;
  return { maxHp: Math.round(s.hp * g * calm), atk: s.atk * g * fury, def: s.def * g * calm, spd: s.spd + (path === 'fury' ? stage : stage * 0.4) };
}
export const kinStats = k => statsFor(k.species, k.level, kinStage(k), k.path || null);
export function xpToNext(level) { return 20 + level * 15; }
export function makeKin(speciesId, level = 5) {
  const st = statsFor(speciesId, level);
  return { species: speciesId, level, xp: 0, hp: st.maxHp, trust: 10, stage: 0, path: null };
}
