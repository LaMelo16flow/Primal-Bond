// Primal Bond v0.1 — main game
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { PADS, DECKS, buildWorld, height, walkable, WATER_Y, resolveCollisions, PLACES, ZONES, inThornwood, TW_PLACES, inAshveil, AV_PLACES, ROADS, roadAt, roadCenter, XROADS, xroadAt, xroadCenter, region2At, CAMPS, GRASS } from './world.js';
import { inLava } from './ashveil.js';
import { LIKES, BIG, wayOf, rollSize, sizeWord, makeTaming } from './tame.js';
import { JOBS, CREW_MAX, CRATE_MAX, workOf, crewOf, crateCount, stepWork } from './camp.js';
import * as SFX from './audio.js';
import * as FX from './fx.js';
import { ITEMS, CATS, RECIPES, QUICK_KEYS, QUICK_START, canMake, itemPic } from './items.js';
import { dressCave } from './cave.js';
import { bakeStatic, cullBaked } from './bake.js';
import { groundTexture, setGroundDetail, envObj, reachArms, hasArms, LIGHTFX, setAniso } from './models.js';
import { initMinimap, drawMinimap } from './minimap.js';
import { speak } from './voice.js';
import { icon } from './icons.js';
import { setPathWorld, findPath, steer, freeAt } from './path.js';
let VIS_D = 70; const visD = () => VIS_D;   // people and Kin past this are not drawn or animated
import { initSettings, openSettings, closeSettings, settingsOpen, SETTINGS, keyName } from './settings.js';
import { buildHuman, buildKin, purifyModel, toon, inked, setPainterly, setOutlines, loadTripoPeople, hasTripoPeople, loadKinModels, loadEnv, loadPeople, SKINS, HAIRCOLORS, OUTFITS } from './models.js';
import { SPECIES, MOVES, TYPES, STARTERS, AWAKEN, AWAKEN_NAMES, statsFor, makeKin, lineageMult, xpToNext, WIN_MAX, kinName, kinTypes, kinMoves, kinScale, sizeStats, kinStats, kinStage, nextAwaken, awakenState } from './data.js';
import { t, setLang, getLang, applyDom } from './i18n.js';
import { CinePass, Mirror } from './cine.js';
import { pollPad } from './gamepad.js';
import { SLOTS, readSlot, writeSlot, deleteSlot, slotInfo, latestSlot, migrateOld } from './save.js';
import { input, BINDS, initInput, moveVector, endFrame } from './input.js';
import * as UI from './ui.js';
import { initCreations, updateCreations, creations } from './creations.js';

const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------- renderer / scene ----------
const canvas = $('game');
initInput(canvas);
// Edge smoothing (MSAA) is very slow without a graphics card, so it is off for software drivers and the Low/Minimum levels
const FORCE_GPU = (() => { try { return !!localStorage.getItem('pb_force_gpu'); } catch (e) { return false; } })();   // tests only: behave as if a graphics card was found
let GPU_NAME = '';
const SOFT_GPU = (() => { try { const gl = document.createElement('canvas').getContext('webgl', { powerPreference: 'high-performance' }); const e = gl && gl.getExtension('WEBGL_debug_renderer_info');
  const n = e ? String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)) : ''; gl && gl.getExtension('WEBGL_lose_context')?.loseContext();
  GPU_NAME = n; return !FORCE_GPU && /swiftshader|llvmpipe|basic render|software|warp/i.test(n); } catch { return false; } })();
// a separate graphics card (NVIDIA, AMD Radeon RX/Pro, Intel Arc): Auto starts on Ultra instead of climbing up from Low
const BIG_GPU = FORCE_GPU || !SOFT_GPU && /nvidia|geforce|rtx|gtx|quadro|radeon\s*(\(tm\)\s*)?(rx|pro|vii|r9)|\barc\b.*[ab]\d{3}/i.test(GPU_NAME);
const SAVED_Q = (() => { try { return localStorage.getItem('pb_quality'); } catch { return null; } })();
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
// the graphics card or browser dropped the 3D context (often low memory): save and offer a reload
canvas.addEventListener('webglcontextlost', e => {
  e.preventDefault();
  try { save(); } catch (er) {}
  if (window.__pbFail) window.__pbFail('The 3D graphics stopped, often because the device ran low on memory. Your game was saved.', 'L\u2019affichage 3D s\u2019est arrêté, souvent par manque de mémoire. Ta partie a été sauvegardée.', 'overlay');
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// bold toon colour, the same on every quality level: colours keep their strength up to the highlights, which roll off
// softly instead of burning to white; then extra saturation and a touch of contrast (almost free)
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) {
    color = NeutralToneMapping( color * 1.08 );
    float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
    color = max( mix( vec3( l ), color, 1.08 ), 0.0 );
    color = mix( color, color * color * ( 3.0 - 2.0 * color ), 0.08 );
    return clamp( color, 0.0, 1.0 );
  }`);
renderer.toneMapping = THREE.CustomToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 210);   // far plane follows the fog per quality: other regions are culled
// painterly glow: bright things (lanterns, runes, crystals, the sun) softly bleed light
// the picture keeps its depth for the cinema pass, and edges are smoothed by the graphics card (4 samples a pixel)
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: SOFT_GPU ? 0 : 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }));
composer.addPass(new RenderPass(scene, camera));
const cine = new CinePass(camera); cine.enabled = false; composer.addPass(cine);
const mirror = new Mirror(WATER_Y);
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.45, 0.55, 0.92);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const smaa = new SMAAPass(innerWidth, innerHeight); smaa.enabled = false; composer.addPass(smaa);   // Ultra: smooth edges after colour grading
// ---------- quality: Minimum / Low / Medium / High / Ultra ----------
let quality = 'high';
// 'auto' (default): the game picks Low/Medium/High and the render resolution by itself from the measured frame rate
let autoMode = true;
try { autoMode = localStorage.getItem('pb_quality_mode') !== 'manual'; quality = (!autoMode && localStorage.getItem('pb_quality')) || (SOFT_GPU ? 'min' : BIG_GPU ? 'ultra' : 'low'); } catch (e) { quality = 'medium'; }
let resScale = 1;
if (!autoMode && !['min', 'low', 'medium', 'high', 'ultra'].includes(quality)) quality = 'low';   // auto mode fine-tunes resolution between levels
function applyQuality() {
  setOutlines(quality !== 'min');
  setGroundDetail(scene, quality !== 'min');
  renderer.setPixelRatio({ min: 0.5, low: Math.min(devicePixelRatio, 1) * 0.7, medium: Math.min(devicePixelRatio, 1), high: Math.min(devicePixelRatio, 1.5), ultra: Math.min(devicePixelRatio, 2.5) }[quality] * (autoMode ? resScale : 1) * SETTINGS.renderScale);
  $('fpsbox').classList.toggle('hidden', !SETTINGS.showFps);
  VIS_D = { min: 24, low: 40, medium: 70, high: 85, ultra: 150 }[quality];
  camera.far = { min: 62, low: 125, medium: 170, high: 240, ultra: 430 }[quality]; camera.updateProjectionMatrix();
  world.setSkyRadius(camera.far * 0.92);
  const hiQ = quality === 'high' || quality === 'ultra';
  bloom.enabled = quality === 'medium' || hiQ; bloom.strength = quality === 'ultra' ? 0.5 : hiQ ? 0.45 : 0.35; smaa.enabled = quality === 'ultra'; cine.enabled = hiQ; cine.scale = quality === 'ultra' ? 0.75 : 0.5; mirror.on = quality === 'ultra'; LIGHTFX.uMirror.value = mirror.on ? 1 : 0; setAniso(scene, hiQ ? renderer.capabilities.getMaxAnisotropy() : 2);
  renderer.toneMappingExposure = quality === 'ultra' ? 1.05 : 1;
  if (world) world.setQuality(quality);
  try { BLOB_MAT.opacity = world.sun.castShadow ? 0.2 : 0.32; } catch (e) {}   // with real shadows on, only a light touch under the feet
  resize();
}
function resize() { renderer.setSize(innerWidth, innerHeight, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(innerWidth, innerHeight); { const b = renderer.getDrawingBufferSize(new THREE.Vector2()); mirror.setSize(b.x, b.y); LIGHTFX.uRes.value.copy(b); LIGHTFX.tMirror.value = mirror.rt.texture; } camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();
{ const L = $('loading'), M = THREE.DefaultLoadingManager; let top = 0; M.onProgress = (u, n) => { if (n > top) { top = n; if (L.isConnected) L.textContent = t('loading') + ' ' + n; } }; }
await loadEnv();
setPainterly(BIG_GPU || quality !== 'min' && quality !== 'low');
const world = buildWorld(scene, SOFT_GPU ? 1 : 1.6);   // a graphics card carries much denser grass
// where the story lets you go: the north gate opens the road to the Thornwood; the road to the Ashveil opens after Sylvara
// open world: you can go anywhere from the start; only the road valleys keep you on the path
function canWalkZ(x, z) {
  return x > -400 && x < 400 && z > -880 && z < 120;   // no walls: only the edge of the world, out at sea
}
// where the hero may be: dry ground, any water (you swim), the caves; in the air also over lava (hot air holds you up)
const canGo = (x, z) => canWalkZ(x, z) && (walkable(x, z) || heroWater(x, z) || rideCanCross(x, z) || (player.jy || 0) > 0.9);
// moves p by (dx, dz); what blocks the way turns the step along its edge instead of stopping it dead. Returns the part of the step that was kept (0-1)
const SLIDE = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.35, -1.35];
function slideMove(p, dx, dz, ok = canGo) {
  for (const a of SLIDE) { const c = Math.cos(a), s = Math.sin(a), x = p.x + (dx * c - dz * s) * c, z = p.z + (dx * s + dz * c) * c; if (ok(x, z)) { p.x = x; p.z = z; return c; } }
  return 0;
}
setPathWorld(world.colliders, canWalkZ);
initMinimap(height, WATER_Y, z => inAshveil(z), (x, z) => { const R = roadAt(z), X = xroadAt(x, z); return (R && !region2At(x, z) && Math.abs(x - roadCenter(R, z)) < 2.5) || (X && Math.abs(z - xroadCenter(X, x)) < 2.5); });
let mapT = 0, edgeT = 0, gliding = false;
{ const r = bakeStatic(scene); console.log('scenery merged', r.before, '→', r.after); }
FX.initFx(scene, camera);
applyQuality();
document.body.classList.toggle('automoves', !!SETTINGS.autoMoves);
await loadKinModels();
await loadPeople();
await loadTripoPeople();
await initCreations(scene, world.colliders);

// ---------- state ----------
let phase = 'title';
let state = freshState();
function freshState() {
  return { time: 10, name: 'Ren', look: { gender: 'boy', skin: SKINS[1], hair: 'short', hairColor: HAIRCOLORS[0], outfit: OUTFITS[0] }, party: [], active: 0, echo: -1, shards: 0, flags: {}, choices: {}, pos: { ...PLACES.start } };
}
let slot = 0; // save slot in use (1-3), 0 before a game starts
migrateOld(SPECIES, freshState());
function hasSave() { return latestSlot(SPECIES, freshState()) > 0; }
let saveWarned = false;
function save(show = false) {
  if ((phase !== 'play' && phase !== 'menu') || !slot) return;
  state.pos = dgn ? { x: dgn.ex, z: dgn.ez + 3 } : { x: player.pos.x, z: player.pos.z };
  const ok = writeSlot(slot, state);
  if (ok) { saveWarned = false; if (show) UI.toast(t('saved')); }
  else if (show || !saveWarned) { saveWarned = true; UI.toast(t('saveFail'), 3500); }
}
function loadSlot(i) {
  const r = readSlot(i, SPECIES, freshState());
  if (!r.state) { UI.toast(t(r.corrupt ? 'slotDamaged' : 'slotEmpty'), 3000); return false; }
  slot = i; state = r.state;
  if (r.source === 'backup') setTimeout(() => UI.toast(t('saveBackup'), 4000), 1500);
  else if (r.fixed) setTimeout(() => UI.toast(t('saveFixed'), 3500), 1500);
  return true;
}

// ---------- entities ----------
const player = { obj: null, pos: V(PLACES.start.x, 0, PLACES.start.z), yaw: 0, speed: 0 };
function rebuildPlayer() {
  if (player.obj) scene.remove(player.obj);
  if (hasTripoPeople() && !state.look.tripo) state.look.tripo = (state.look.gender || 'boy') + '1';
  player.obj = buildHuman({ ...state.look, pack: true }); scene.add(player.obj);
}
// soft round shadow under characters and Kin when real shadows are off (Minimum/Low), so they sit on the ground
const BLOB_GEO = new THREE.CircleGeometry(0.55, 16).rotateX(-Math.PI / 2);
const BLOB_MAT = /* soft contact shadow under every character */ new THREE.MeshBasicMaterial({ color: 0x1a1020, transparent: true, opacity: 0.32, depthWrite: false });
// one blow, told to the body: pre seconds of gathering, the hit, post seconds of settling (the body itself is moved in models.js)
function startAtk(e, kind, pre, post, at = 0) { e.side = -(e.side || 1); e.atkM = { kind, t: at, pre, post, side: e.side }; }
function stepAtk(e, dt) { const U = e.obj.userData, M = e.atkM; if (M) { M.t += dt; if (M.t >= M.pre + M.post) e.atkM = null; else { U.atk = { kind: M.kind, side: M.side, p: M.t < M.pre ? M.t / M.pre - 1 : (M.t - M.pre) / M.post }; return; } } U.atk = null; }
// living things do not start, stop or turn in one frame: e.vs is the real speed, on its way to the wanted one
const ease1 = (e, want, dt, up = 5, down = 8) => (e.vs = (e.vs || 0) + (want - (e.vs || 0)) * Math.min(1, dt * (want > (e.vs || 0) ? up : down)));
const turnTo = (a, b, max) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-max, Math.min(max, d)); };
function place(e, dt = 0, lift = 0) {
  const gy = height(e.pos.x, e.pos.z);
  e.obj.position.set(e.pos.x, gy + lift, e.pos.z);
  if (!e.blob) { e.blob = new THREE.Mesh(BLOB_GEO, BLOB_MAT); e.blob.renderOrder = 1; scene.add(e.blob);
    const b = new THREE.Box3().setFromObject(e.obj); e.blobS = Math.max(0.6, Math.min(3.5, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * 0.55)); }
  e.blob.visible = e.obj.visible;
  if (e.blob.visible) { e.blob.position.set(e.pos.x, gy + 0.05, e.pos.z); e.blob.scale.setScalar(e.blobS); }
  const cur = e.obj.rotation.y; let d = e.yaw - cur;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  e.obj.rotation.y = cur + d * Math.min(1, dt * 9);
  if (dt > 0) { const U = e.obj.userData; U.turn = (U.turn || 0) + (d * 9 * 0.35 - (U.turn || 0)) * Math.min(1, dt * 8); }
  // lean into turns a little while moving, like a body shifting its weight
  if (dt > 0 && !e.down && !(e.fadeT > 0) && !(e === player && (player.rollT || 0) > 0)) { const lean = THREE.MathUtils.clamp(-d * 0.35, -0.14, 0.14) * Math.min(1, (e.speed || 0) / 5); e.obj.rotation.z += (lean - e.obj.rotation.z) * Math.min(1, dt * 6); }
}

const npcs = [];
function addNpc(id, look, p, yaw = 0, cond = () => true) {
  const tid = look.tid || { scout: 'soldier' }[id] || id.replace('duel_', '');
  const obj = buildHuman({ ...look, tripo: tid, scale: { pip: 0.62, tavi: 0.66 }[tid] || 1 }); scene.add(obj);
  const n = { id, obj, pos: V(p.x, 0, p.z), home: V(p.x, 0, p.z), yaw, baseYaw: yaw, cond, stroll: !/scout|soldier|duel_|voss|rival_|arena|sit/.test(id) };
  if (!/sit|arena/.test(id)) { const f = freeNear(n.pos.x, n.pos.z, 0.35); n.pos.set(f.x, 0, f.z); n.home.copy(n.pos); }
  place(n, 1); obj.rotation.y = yaw; npcs.push(n);
}
addNpc('maren', { gender: 'girl', skin: SKINS[2], hair: 'bun', hairColor: '#d8d4cc', outfit: '#4f6aa8', elder: true, scarf: '#c98a2a' }, PLACES.maren, 0.6);
addNpc('odo', { gender: 'boy', skin: SKINS[3], hair: 'short', hairColor: '#8a8a8a', outfit: '#3c8ce8' }, PLACES.odo, 2.6);
addNpc('pip', { gender: 'girl', skin: SKINS[0], hair: 'long', hairColor: '#c43b3b', outfit: '#f2b632', scale: 0.72 }, PLACES.pip, 0.5);
addNpc('scout', { gender: 'boy', skin: SKINS[1], helmet: true, outfit: '#3a3d4a' }, PLACES.scout, 0, () => state.flags.license);
addNpc('soldier', { gender: 'girl', skin: SKINS[3], helmet: true, outfit: '#3a3d4a' }, TW_PLACES.soldier, -2.2);
addNpc('corin', { gender: 'boy', skin: SKINS[0], hair: 'spiky', hairColor: '#e8d27a', outfit: '#f2efe6', cape: '#2c3e8a' }, TW_PLACES.corin, 1.2, () => !state.flags.corinGone);
// townsfolk who walk between the houses, the well and the market so the village feels lived in
const TOWN_ROUTE = [{ x: -10, z: -5 }, { x: -3, z: 3 }, { x: 10, z: -6 }, { x: 12, z: 6 }, { x: 4, z: 14 }, { x: -3, z: 16.5 }, { x: -12, z: 6 }, { x: 0, z: -2 }];
[['folk1', 'boy1', 0], ['folk2', 'girl1', 2], ['folk3', 'boy2', 4], ['folk4', 'girl2', 6], ['folk5', 'girl3', 1]].forEach(([id, tid, k]) => {
  addNpc(id, { tid, gender: tid.startsWith('girl') ? 'girl' : 'boy', skin: SKINS[k % SKINS.length], outfit: '#8a6a4a' }, TOWN_ROUTE[k], 0);
  const n = npcs[npcs.length - 1]; n.route = k; n.stroll = false; n.walker = true;
});
const fxUpd = [];   // small per-frame animations of set pieces (flags, flames, gates, steam)
// ---------- benches: real seats for the hero and the villagers (no more sitting on air) ----------
const BENCHES = [];
function addBench(x, z, yaw, log = false) {
  const g = new THREE.Group(), wood = new THREE.MeshToonMaterial({ color: log ? '#6a4a30' : '#9a6a3a' }), dark = new THREE.MeshToonMaterial({ color: '#5a3c24' });
  if (log) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 1.8, 10), wood); l.rotation.z = Math.PI / 2; l.position.y = 0.26; g.add(l);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.36), dark); top.position.y = 0.48; g.add(top); }
  else { for (let k = 0; k < 4; k++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.11), wood); sl.position.set(0, 0.47, -0.18 + k * 0.125); g.add(sl); }   // slatted seat
    for (let k = 0; k < 3; k++) { const sl = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.1, 0.05), wood); sl.position.set(0, 0.64 + k * 0.14, -0.26 - k * 0.02); sl.rotation.x = -0.14; g.add(sl); }
    for (const sx of [-0.9, 0.9]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.5), dark); arm.position.set(sx, 0.68, 0); g.add(arm); const post = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.06), dark); post.position.set(sx, 0.57, 0.18); g.add(post); }
    for (const sx of [-0.75, 0.75]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.44), dark); leg.position.set(sx, 0.21, 0); g.add(leg); } }
  g.position.set(x, height(x, z), z); g.rotation.y = yaw; scene.add(g);
  const fx = Math.sin(yaw), fz = Math.cos(yaw), b = { x, z, yaw, seats: [-0.42, 0.42].map(o => ({ x: x + Math.cos(yaw) * o, z: z - Math.sin(yaw) * o, who: null })) };
  BENCHES.push(b); world.colliders.push({ x: x - fx * 0.1, z: z - fz * 0.1, r: 0.55, bench: b });
  return b;
}
const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
[[3.8, 1.6], [-3.8, 1.6], [1.4, 4.4]].forEach(([x, z]) => addBench(x, z, faceTo(x, z, 0, 0)));
// a free spot near a point: tries wider and wider circles until nothing solid or wet is there
function freeNear(x, z, m = 0.6) {
  const bad = (a, b) => !walkable(a, b) || world.colliders.some(c => Math.abs(c.x - a) < 6 && Math.abs(c.z - b) < 6 && Math.hypot(c.x - a, c.z - b) < c.r + m);
  if (!bad(x, z)) return { x, z };
  for (let r = 0.8; r < 14; r += 0.8) for (let a = 0; a < 6.28; a += 0.5) { const p = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r }; if (!bad(p.x, p.z)) return p; }
  return { x, z };
}
for (const c of CAMPS) { let x = c.x + 2.6, z = c.z - 1.6; for (let a = -0.55; a < 5.7; a += 0.5) { const bx = c.x + Math.cos(a) * 3.05, bz = c.z + Math.sin(a) * 3.05; if (walkable(bx, bz) && !world.colliders.some(q => Math.hypot(q.x - bx, q.z - bz) < q.r + 0.9)) { x = bx; z = bz; break; } } addBench(x, z, faceTo(x, z, c.x, c.z), true);
  // a cooking pot hanging over the fire from a tripod of sticks, with a little steam
  const g = new THREE.Group(), stickM = new THREE.MeshToonMaterial({ color: '#5a3c24' }), y0 = height(c.x, c.z);
  for (let k = 0; k < 3; k++) { const a = k * 2.09, st = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.9, 5), stickM); st.position.set(Math.cos(a) * 0.45, 0.85, Math.sin(a) * 0.45); st.lookAt(0, 3, 0); st.rotateX(Math.PI / 2); g.add(st); }
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), new THREE.MeshToonMaterial({ color: '#2e2a2a', side: THREE.DoubleSide })); pot.position.y = 0.95; g.add(pot);
  const soup = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), new THREE.MeshToonMaterial({ color: '#c8742a' })); soup.rotation.x = -Math.PI / 2; soup.position.y = 1.08; g.add(soup);
  const steam = [0, 1, 2].map(k => { const p = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false })); g.add(p); return p; });
  fxUpd.push(t => steam.forEach((p, k) => { const u = (t * 0.5 + k / 3) % 1; p.position.set(Math.sin(t + k) * 0.1, 1.2 + u * 1.2, 0); p.scale.setScalar(0.6 + u * 1.4); p.material.opacity = 0.35 * (1 - u); }));
  g.position.set(c.x, y0, c.z); g.scale.setScalar(1.7); scene.add(g); }
// villagers who sit and chat on the benches
[['folksit1', 'boy3', 0, 0], ['folksit2', 'girl1', 1, 1], ['folksit3', 'girl2', 3, 0]].forEach(([id, tid, bi, si], k) => {
  const b = BENCHES[bi], st = b.seats[si];
  addNpc(id, { tid, gender: tid.startsWith('girl') ? 'girl' : 'boy', skin: SKINS[(k + 2) % SKINS.length], outfit: '#6a7a5a' }, st, b.yaw);
  const n = npcs[npcs.length - 1]; n.obj.userData.pose = 'sit'; st.who = id;
});
// travellers who walk the roads and the far lands, so the wild doesn't feel empty
const ROUTES = {
  road: [{ x: 0, z: -60 }, { x: 6, z: -140 }, { x: -6, z: -230 }, { x: 0, z: -330 }, { x: -6, z: -230 }, { x: 6, z: -140 }],
  twcamp: [{ x: 18, z: -376 }, { x: 30, z: -380 }, { x: 28, z: -392 }, { x: 16, z: -390 }],
  lake: [{ x: 276, z: -380 }, { x: 290, z: -372 }, { x: 304, z: -376 }, { x: 322, z: -428 }, { x: 290, z: -432 }],
  high: [{ x: -280, z: -390 }, { x: -296, z: -402 }, { x: -312, z: -380 }, { x: -300, z: -366 }],
};
[['folk6', 'boy3', 'road'], ['folk7', 'girl2', 'twcamp'], ['folk8', 'boy2', 'lake'], ['folk9', 'girl1', 'lake'], ['folk10', 'boy1', 'high']].forEach(([id, tid, r], k) => {
  addNpc(id, { tid, gender: tid.startsWith('girl') ? 'girl' : 'boy', skin: SKINS[(k + 2) % SKINS.length], outfit: '#6a7a4a' }, ROUTES[r][0], 0);
  const n = npcs[npcs.length - 1]; n.route = 0; n.path = ROUTES[r].map(p => freeNear(p.x, p.z)); n.pos.set(n.path[0].x, 0, n.path[0].z); n.home.copy(n.pos); n.stroll = false; n.walker = true;
});
// Tavi's Wisp: a small grief moth, half Hollow
const wispPet = buildKin('umbrisk', { hollow: true, scale: 0.55 }); scene.add(wispPet);
wispPet.position.set(TW_PLACES.tavi.x + 0.9, height(TW_PLACES.tavi.x, TW_PLACES.tavi.z) + 0.3, TW_PLACES.tavi.z + 0.4);
addNpc('voss', { gender: 'boy', skin: SKINS[1], hair: 'short', hairColor: '#9a9a9a', outfit: '#3a3d4a', armor: true, cape: '#5a1a1a' }, AV_PLACES.voss, 0.4);
addNpc('bram', { gender: 'boy', skin: SKINS[3], hair: 'spiky', hairColor: '#3a2a1a', outfit: '#5a4a3a', scarf: '#8a3a2a' }, AV_PLACES.bram, 2.6);
addNpc('wren', { gender: 'girl', skin: SKINS[0], hair: 'long', hairColor: '#e8e8f0', outfit: '#2a1a3a', cape: '#6a4a9a' }, AV_PLACES.wren, 0, () => state.flags.vossDone || state.flags.journal);
addNpc('lune', { gender: 'girl', skin: SKINS[2], hair: 'bun', hairColor: '#6a3a1a', outfit: '#e8d8b8', scarf: '#d86a4a' }, { x: 10, z: -2 }, -1.2);
addNpc('teo', { gender: 'boy', skin: SKINS[4], hair: 'short', hairColor: '#e8e8e8', outfit: '#6a5a8a', elder: true, scarf: '#4a8aa8' }, { x: -14, z: 8 }, 1.4);
addNpc('tavi', { gender: 'boy', skin: SKINS[4], hair: 'short', hairColor: '#2a1d1a', outfit: '#6b5a4a', scale: 0.74, scarf: '#9b50ff' }, TW_PLACES.tavi, 0.8);

let comp = null;             // the active Kin following you
let wilds = [];              // wild Kin in the world
let engaged = null;          // the wild Kin you are fighting
let projectiles = [], effects = [];
const trailGeo = new THREE.SphereGeometry(0.13, 6, 4);
let hitStop = 0;
let tether = 0, switchCd = 0, interactCd = 0, shake = 0, autosaveT = 0, comboT = 0, comboLog = [], repeatMult = 1, lastIds = [], slowMo = 0, perfectT = 0;

function activeKin() { return state.party[state.active]; }
function maxHp(k) { return kinStats(k).maxHp; }

function spawnCompanion() {
  if (comp) { scene.remove(comp.obj); if (comp.blob) scene.remove(comp.blob); if (comp.shield) scene.remove(comp.shield); }
  const k = activeKin();
  if (!k || k.hp <= 0) { comp = null; UI.renderMoves(null); return; }
  delete k.job;   // your partner is with you, not at a camp
  const obj = buildKin(k.species, { scale: kinScale(k), stage: kinStage(k), path: k.path }); scene.add(obj);
  const p = player.pos.clone().add(V(rand(-1.5, 1.5), 0, rand(-1.5, 1.5)));
  comp = { kin: k, obj, pos: p, yaw: player.yaw, speed: 0, cds: {}, guardT: 0, invT: 0, backT: 0, action: null, atkAnim: 0, dodgeCd: 0, dodgeT: 0, dodgeDir: V() };
  place(comp, 1);
  UI.renderMoves(k); UI.renderParty(state);
}

function spawnWild(species, level, x, z, opts = {}) {
  const st = statsFor(species, level), size = opts.size || 1, sz = sizeStats(size);
  const hollow = !!opts.hollow;
  const obj = buildKin(opts.look || species, { hollow, scale: (opts.scale || 1) * size, stage: opts.stage || 0, path: opts.path || null }); scene.add(obj);
  if (opts.chained) { // iron Chain collar and a grey, silent look
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 14), toon('#3a3d46')); ring.rotation.x = Math.PI / 2.2; ring.position.set(0, 0.75, 0.3); obj.add(ring);
    for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 4, 8), toon('#55596b')); l.position.set(0, 0.6 - i * 0.14, 0.42 + i * 0.05); l.rotation.y = i % 2 ? Math.PI / 2 : 0; obj.add(l); }
  }
  const w = {
    species, level, size, alpha: opts.alpha || null, maxHp: Math.round(st.maxHp * (hollow ? 1.15 : 1) * sz.hp), atk: st.atk * (hollow ? 1.05 : 1) * sz.atk, def: st.def, spd: st.spd * sz.spd, type: hollow ? 'shade' : SPECIES[species].type,
    obj, pos: V(x, 0, z), yaw: rand(0, 6), speed: 0, state: 'wander', hollow, story: !!opts.story, zone: opts.zone || null,
    displayName: opts.displayName || (sizeWord(size) ? t('size_' + sizeWord(size), { kin: SPECIES[species].name }) : null), creation: opts.creation || null, boss: !!opts.boss, trainer: opts.trainer || null, chained: !!opts.chained, aggroRange: opts.aggroRange || 0,
    wanderTo: null, nextAtk: 1.5, wind: null, cds: {}, guardT: 0, action: null, fadeT: 0, telegraph: null,
  };
  if (w.boss) w.maxHp = Math.round(w.maxHp * 2.6);   // a Primal is a long fight, now that your Kin never stops attacking
  else if (SETTINGS.autoMoves) w.maxHp = Math.round(w.maxHp * 1.25);
  w.hp = w.maxHp;
  if (!opts.chained && !hollow && !opts.trainer && !opts.creation) dexMark(species, false);
  place(w, 1); wilds.push(w);
  return w;
}
function removeWild(w) {
  scene.remove(w.obj); if (w.blob) scene.remove(w.blob); if (w.telegraph) scene.remove(w.telegraph); if (w.warn) scene.remove(w.warn);
  wilds = wilds.filter(x => x !== w); if (engaged === w) engaged = null;
}

// ---------- effects ----------
function ringFx(pos, radius, color, dur = 0.45, y = null) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(pos.x, y ?? height(pos.x, pos.z) + 0.15, pos.z); scene.add(m);
  effects.push({ m, t: 0, dur, up: k => { m.scale.setScalar(0.3 + k * radius); m.material.opacity = 0.9 * (1 - k); } });
}
function burstFx(pos, color, n = 8, size = 0.09) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true });
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(size), mat);
    m.position.copy(pos); scene.add(m);
    const v = V(rand(-1, 1), rand(0.5, 2), rand(-1, 1)).multiplyScalar(3);
    effects.push({ m, t: 0, dur: 0.5, up: (k, dt) => { m.position.addScaledVector(v, dt); v.y -= dt * 9; mat.opacity = 1 - k; } });
  }
}
function updateEffects(dt) {
  effects = effects.filter(e => {
    e.t += dt; const k = Math.min(1, e.t / e.dur); e.up(k, dt);
    if (k >= 1) { scene.remove(e.m); return false; } return true;
  });
}
function screenPos(p, yOff = 1.4) {
  const v = V(p.x, height(p.x, p.z) + yOff, p.z).project(camera);
  return [(v.x + 1) / 2 * innerWidth + rand(-12, 12), (1 - v.y) / 2 * innerHeight];
}

// ---------- combat ----------
function calcDamage(power, moveType, atk, def, defType) {
  const mult = (Array.isArray(defType) ? defType : [defType]).reduce((a, d) => a * lineageMult(moveType, d), 1);
  return { dmg: Math.max(1, Math.round(power * (atk / def) * 0.85 * mult * rand(0.9, 1.1))), mult };
}
function compStats() { return { ...kinStats(comp.kin), types: kinTypes(comp.kin) }; }

function hitWild(w, power, moveType, atkOverride = null, hero = false) {
  if (w.state === 'flee' || w.state === 'tame' || w.fadeT > 0 || (!comp && !atkOverride)) return;   // a late hit after your Kin fainted does nothing
  const from = (comp || player).pos;
  const atk = atkOverride || compStats().atk * (1 + 0.05 * (comp.kin.forge || 0)) * (treatT > 0 ? 1.2 : 1) * (worn('fang') ? 1.12 : 1);   // each ore used at a camp: +5%
  if (comboT > 0 && !hero) power *= 1.3;
  if (!atkOverride) power *= repeatMult;
  if (perfectT > 0 && !hero) { power *= 1.6; perfectT = 0; }
  if (burstNext && !atkOverride) { power *= 1.7; burstNext = false; shake = Math.max(shake, 0.3); ringFx(w.pos, 3.5, '#ffd36e', 0.5); burstFx(V(w.pos.x, height(w.pos.x, w.pos.z) + 0.8, w.pos.z), '#ffd36e', 16, 0.12); }
  const { dmg, mult } = calcDamage(power, moveType, atk, w.def * (w.guardT > 0 ? 2 : 1), w.type);
  SFX.play(mult > 1 || hero === 'big' ? 'crit' : 'hit');
  w.flashT = 0.12; w.obj.userData.recoil = 0.22;
  if (comp && !w.boss && !hero) { const dx = w.pos.x - comp.pos.x, dz = w.pos.z - comp.pos.z, d = Math.hypot(dx, dz) || 1; w.kb = { x: dx / d * 0.45, z: dz / d * 0.45, t: 0.25 }; }
  const wasFighting = w.state !== 'calm';
  w.hp -= dmg;
  if (wasFighting && w.hp <= 0 && !w.creation) w.hp = 1; // a fighting Kin always gets a chance to calm down first
  const [sx, sy] = screenPos(w.pos);
  UI.floatText(sx, sy, dmg, mult > 1, mult > 1 ? null : '#fff');
  if (mult > 1) UI.floatText(sx, sy - 24, t('superEff'), true); else if (mult < 1) UI.floatText(sx, sy - 24, t('weakEff'), false, '#aaa');
  FX.impact(moveType, V(w.pos.x, height(w.pos.x, w.pos.z) + 0.7, w.pos.z), mult > 1);
  if (hero === true) { hitStop = Math.max(hitStop, 0.025); shake = Math.max(shake, 0.06); } else { hitStop = Math.max(hitStop, mult > 1 ? 0.12 : 0.055); shake = Math.max(shake, mult > 1 ? 0.28 : 0.12); }
  if (comp && !w.boss && !hero) { const kb = V(w.pos.x - comp.pos.x, 0, w.pos.z - comp.pos.z).normalize().multiplyScalar(mult > 1 ? 1.1 : 0.45); const np = w.pos.clone().add(kb); if (walkable(np.x, np.z)) w.pos.copy(np); }
  if (w.wind && (mult > 1 || hero === 'big') && !w.boss) { w.wind = null; clearTelegraph(w); w.nextAtk = 1.2; const [ix, iy] = screenPos(w.pos); UI.floatText(ix, iy - 40, t('interrupt'), true, '#ffd36e'); }
  tether = Math.min(100, tether + (hero === true ? 2.5 : 7) * (worn('bell') ? 1.3 : 1));
  if (w.state === 'wander') engage(w);
  if (w.boss && !w.phase2 && w.hp <= w.maxHp * 0.55) { w.phase2 = true; w.spd += 1.2; UI.toast(t(w.species === 'kharnox' ? 'bossPhase2k' : 'bossPhase2'), 2600); shake = 0.6; bossVoice(w); ringFx(w.pos, 9, w.species === 'kharnox' ? '#ff7a2a' : '#7be06a', 0.9); }
  if (!w.boss && !w.enraged && w.state === 'aggro' && w.hp <= w.maxHp * 0.45 && w.hp > w.maxHp * 0.25) { w.enraged = true; w.spd *= 1.25; }
  if (w.state === 'aggro' && !w.creation && w.hp <= w.maxHp * 0.25 && w.hp > 0) { w.state = 'calm'; w.wind = null; clearTelegraph(w); SFX.play('calm'); kinLog(w.species).calm++; wonFight(w); }
  if (w.hp <= 0) {
    if (w.story) { w.hp = 1; w.state = 'calm'; wonFight(w); return; }
    feat('knockout'); if (comp) setTimeout(() => { if (comp && !engaged) { comp.mood = { k: 'cheer', t: 1.3 }; SFX.play('quest'); FX.rise(V(comp.pos.x, height(comp.pos.x, comp.pos.z), comp.pos.z), '#ffe08a'); } }, 1600);
    w.state = 'flee'; w.fadeT = 2.4; w.down = { t: 0, dir: V(w.pos.x - from.x, 0, w.pos.z - from.z).normalize(), spin: (Math.random() < 0.5 ? -1 : 1) };
    slowMo = Math.max(slowMo, 0.45); hitStop = Math.max(hitStop, 0.18); shake = Math.max(shake, w.boss ? 0.9 : 0.5); SFX.play('slam'); SFX.kin(w.species, 4, 0.7, 0.1);
    burstFx(V(w.pos.x, height(w.pos.x, w.pos.z) + 0.8, w.pos.z), TYPES[SPECIES[w.species].type]?.color || '#ffffff', 22, 0.14);
    UI.toast(t('fled', { kin: w.displayName || SPECIES[w.species].name }));
    if (w.elite) addShards(1); if (w.alpha) { giantMem()[w.alpha] = Date.now(); addShards(2); }
    kinLoot(w);
    wonFight(w);
    if (engaged === w) engaged = null;
  }
}

// ---------- items you carry ----------
const inv = () => state.inv || (state.inv = { berry: 2, potion: 1, ore: 0, net: 1 });
const quick = () => { if (!Array.isArray(state.quick) || state.quick.length !== 5) state.quick = QUICK_START.slice(); return state.quick.map(k => (ITEMS[k] && ITEMS[k].use ? k : null)); };
UI.setQuick(quick);
const gearOn = () => (state.gear && typeof state.gear === 'object' ? state.gear : (state.gear = { hero: null, kin: null }));
const worn = k => !!ITEMS[k] && gearOn()[ITEMS[k].who] === k && (inv()[k] || 0) > 0;
function addItem(k, n = 1) { inv()[k] = (inv()[k] || 0) + n; UI.renderItems(inv(), useItem); SFX.play('shard'); UI.gotItem(k, n); }
// what a Kin leaves when it is calmed or driven off: Tether thread, and something of its Lineage
function kinLoot(w) {
  if (w.creation) return; const ty = SPECIES[w.species].type; addItem('thread', w.boss ? 4 : w.elite ? 2 : 1);
  if (w.boss || Math.random() < 0.4) addItem({ forge: 'ember', bloom: 'herb', tide: 'fish', storm: 'ore', dawn: 'berry', grief: 'herb' }[ty] || 'thread', w.boss ? 2 : 1);
}
let wardT = 0, galeT = 0;
function useItem(k) {
  if (k === 'ride') return toggleRide();
  if (k === 'burst') return tetherBurst();
  if (k === 'bag') { if (phase === 'play') { menuTab = 'bag'; toggleMenu(); } return; }
  if (k === 'bomb' || k === 'net') return throwItem(k);
  const I = inv(); if (!I[k]) { SFX.play('fail'); return; }
  if (k === 'berry') { if (!comp) return; const m = maxHp(comp.kin); if (comp.kin.hp >= m) return UI.toast(t('fullHp'), 1200);
    comp.kin.hp = Math.min(m, comp.kin.hp + Math.round(m * 0.35)); FX.rise(V(comp.pos.x, height(comp.pos.x, comp.pos.z), comp.pos.z), '#ff8aa8'); }
  else if (k === 'ward' || k === 'gale') { if (k === 'ward') wardT = 60; else galeT = 60; UI.toast(t(k + 'On'), 2200); FX.rise(V(player.pos.x, height(player.pos.x, player.pos.z), player.pos.z), k === 'ward' ? '#8aa4ff' : '#ffe07a'); if (comp) FX.rise(V(comp.pos.x, height(comp.pos.x, comp.pos.z), comp.pos.z), k === 'ward' ? '#8aa4ff' : '#ffe07a'); }
  else if (k === 'treat') { if (!comp) return; treatT = 180; UI.toast(t('treatOn'), 2200); FX.rise(V(comp.pos.x, height(comp.pos.x, comp.pos.z), comp.pos.z), '#ffb04a'); }
  else if (k === 'fish') { if (!comp) return; if (comp.kin.hp >= maxHp(comp.kin)) return UI.toast(t('fullHp'), 1200); comp.kin.hp = Math.min(maxHp(comp.kin), comp.kin.hp + Math.round(maxHp(comp.kin) * 0.2)); }
  else if (k === 'potion') { if ((state.php ?? 100) >= 100 && state.party.every(q => q.hp >= maxHp(q))) return UI.toast(t('fullHp'), 1200); healAll(); state.php = 100; UI.playerHp(100); FX.rise(V(player.pos.x, height(player.pos.x, player.pos.z), player.pos.z)); }
  else if (k === 'ore') {   // ore makes your partner stronger, at a camp's fire
    if (!CAMPS.some(c => Math.hypot(c.x - player.pos.x, c.z - player.pos.z) < 4)) return UI.toast(t('oreNeedsCamp'), 2400);
    comp.kin.forge = (comp.kin.forge || 0) + 1; UI.toast(t('oreUsed', { kin: SPECIES[comp.kin.species].name, n: comp.kin.forge }), 2400); }
  I[k]--; SFX.play(['potion', 'ward', 'gale'].includes(k) ? 'drink' : 'bond'); if (comp && ['berry', 'fish', 'treat'].includes(k)) SFX.kin(comp.kin.species, 2, 0.6, 0.35); UI.renderItems(I, useItem); UI.renderParty(state); save();
}
// ---------- things to throw: an arc from the hand, then a blast or a net of light ----------
const thrown = [], nets = [], peaceful = w => w.passive && w.state !== 'aggro';   // quiet herds are left alone until you challenge one
let throwCd = 0;
function throwItem(k) {
  const I = inv(); if (!I[k]) { SFX.play('fail'); return; }
  if (throwCd > 0 || riding || player.swim || player.sitOn || phase !== 'play') return;
  const w = heroTarget(12), to = w ? w.pos.clone() : player.pos.clone().add(V(Math.sin(player.yaw), 0, Math.cos(player.yaw)).multiplyScalar(6));
  throwCd = 1; I[k]--; UI.renderItems(I, useItem); player.yaw = Math.atan2(to.x - player.pos.x, to.z - player.pos.z); player.vel && player.vel.set(0, 0, 0); player.obj.userData.strike = { n: 0, t: 0, dur: 0.62, w: 0 };
  setTimeout(() => { if (phase !== 'play') { I[k]++; UI.renderItems(I, useItem); return; }
    if (w && w.state !== 'flee') to.copy(w.pos); const a = player.obj.userData.handAt ? player.obj.userData.handAt(1, V()) : V(player.pos.x, height(player.pos.x, player.pos.z) + 1.4, player.pos.z);
    const m = k === 'bomb' ? new THREE.Mesh(new THREE.IcosahedronGeometry(0.19, 1), toon('#7a4a5c', 0xff5a10, 0.8)) : new THREE.Mesh(new THREE.TorusKnotGeometry(0.13, 0.045, 32, 5), new THREE.MeshBasicMaterial({ color: '#ffe08a' })); scene.add(m);
    thrown.push({ k, m, a, b: V(to.x, height(to.x, to.z) + 0.4, to.z), t: 0, dur: 0.3 + a.distanceTo(to) * 0.035, rib: FX.ribbon(k === 'bomb' ? '#ffe0a0' : '#fffbe0', k === 'bomb' ? '#ff5a18' : '#ffc24a', 0.26) }); SFX.play('swing'); }, 330);
}
function holdKin(w, sec, net) {   // stops a Kin where it stands; its blow is lost
  if (w.state === 'flee' || w.fadeT > 0) return; w.stunT = Math.max(w.stunT || 0, w.boss ? sec * 0.4 : sec); if (w.wind && !w.boss) { w.wind = null; clearTelegraph(w); }
  if (net) { const s = new THREE.Box3().setFromObject(w.obj).getSize(V()), g = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd36e', wireframe: true, transparent: true, opacity: 0.85 })); g.scale.set(s.x * 0.62, s.y * 0.6, s.z * 0.62); scene.add(g); nets.push({ g, w, y: s.y * 0.48, s: g.scale.clone() }); }
}
function updateThrown(dt) {
  throwCd -= dt; if (wardT > 0) wardT -= dt; if (galeT > 0) galeT -= dt;
  UI.buffs([['treat', treatT], ['ward', wardT], ['gale', galeT]].filter(b => b[1] > 0).map(([k, s]) => [k, Math.ceil(s)]));
  for (let i = thrown.length - 1; i >= 0; i--) { const p = thrown[i]; p.t += dt / p.dur; const k = Math.min(1, p.t); p.m.position.lerpVectors(p.a, p.b, k); p.m.position.y += Math.sin(k * Math.PI) * 1.7; p.m.rotation.x += dt * 11; p.m.rotation.z += dt * 7; p.rib.push(p.m.position);
    if (k < 1) continue; scene.remove(p.m); p.m.geometry.dispose(); p.rib.done = true; thrown.splice(i, 1); const at = p.b.clone().setY(p.b.y - 0.35), atk = heroAtk();
    if (p.k === 'bomb') { FX.area('forge', at, 3.6); FX.impact('forge', p.b, true); burstFx(p.b, '#ffb040', 18, 0.13); SFX.play('bomb'); shake = Math.max(shake, 0.4); for (const w of wilds.slice()) if (w.state !== 'calm' && !peaceful(w) && flat(w.pos, p.b) < 3.6) hitWild(w, 20, 'forge', atk, 'big'); }
    else { ringFx(p.b, 2.4, '#ffd36e', 0.5); FX.impact('tether', p.b, false); SFX.play('net'); for (const w of wilds) if (w.state !== 'calm' && !peaceful(w) && flat(w.pos, p.b) < 2.4) { if (w.state === 'wander') engage(w); holdKin(w, 3.5, true); } } }
  for (let i = nets.length - 1; i >= 0; i--) { const n = nets[i], w = n.w; if (!(w.stunT > 0) || !wilds.includes(w) || w.fadeT > 0) { scene.remove(n.g); n.g.geometry.dispose(); n.g.material.dispose(); nets.splice(i, 1); continue; }
    n.g.position.set(w.pos.x, w.obj.position.y + n.y, w.pos.z); n.g.scale.copy(n.s).multiplyScalar(1 + Math.sin(elapsed * 22) * 0.025); n.g.rotation.y += dt * 0.6; }
}
// ---------- the hero's own attack: Tether light thrown from the hands. X or left click: three blows in a row; hold: a strong shot ----------
const shots = [], heroAtk = () => (state.party[state.active] ? kinStats(state.party[state.active]).atk : 12) * (worn('gloves') ? 1.3 : 1);
let hs = null, hsQueue = false, hsEnd = 0, hsNext = 0, chargeT = 0, orb = null, combo = 0;   // hs: the blow being thrown
function heroTarget(reach) {
  if (engaged && engaged.state === 'aggro' && flat(engaged.pos, player.pos) < reach + 4) return engaged;
  let best = null, bd = reach; for (const w of wilds) { if (w.state === 'flee' || w.state === 'calm' || w.state === 'tame' || peaceful(w) || w.fadeT > 0) continue; const d = flat(w.pos, player.pos) - (w.state === 'aggro' ? 3 : 0); if (d < bd) { bd = d; best = w; } } return best;
}
const canStrike = () => phase === 'play' && !riding && !player.swim && !player.sitOn && !player.jy && !((player.rollT || 0) > 0) && !UI.isBusy() && !(player.hurtT > 0) && !fishing;
function heroStrike(big = false) {
  if (!canStrike()) return; if (hs) { hsQueue = true; return; } if (elapsed < hsNext) return;
  if (elapsed - hsEnd > 0.8) combo = 0; const n = big ? 2 : combo % 3, w = heroTarget(11); combo++;
  hs = { n, big, w, t: 0, dur: big ? 0.62 : n === 2 ? 0.6 : 0.4, shot: false }; if (w) player.yaw = Math.atan2(w.pos.x - player.pos.x, w.pos.z - player.pos.z);
  player.obj.userData.strike = { n, t: 0, dur: hs.dur, w: (player.obj.userData.strike || {}).w || 0 };
}
function fireLight(h) {
  const ud = player.obj.userData, y = height(player.pos.x, player.pos.z), a = V(), f = V(Math.sin(player.yaw), 0, Math.cos(player.yaw)); player.obj.updateMatrixWorld(true);
  if (ud.handAt) { ud.handAt(h.n === 1 ? 0 : 1, a); if (h.n === 2) a.add(ud.handAt(0, V())).multiplyScalar(0.5); } else a.set(player.pos.x, y + 1.2, player.pos.z); a.addScaledVector(f, 0.25);
  const g = h.big ? 0.3 : h.n === 2 ? 0.2 : 0.13, m = new THREE.Mesh(new THREE.IcosahedronGeometry(g, 1), new THREE.MeshBasicMaterial({ color: '#fff6d0' })); m.position.copy(a); scene.add(m);
  shots.push({ m, w: h.w, big: h.big, v: f.clone().multiplyScalar(h.big ? 24 : 21), life: 0.75, power: h.big ? 13 : h.n === 2 ? 6 : 3, side: h.n === 0 ? 1 : h.n === 1 ? -1 : 0, t: 0, rib: FX.ribbon('#fffbe0', '#ffb02a', h.big ? 0.85 : h.n === 2 ? 0.55 : 0.32, 14) });
  FX.blade(V(player.pos.x, y + (h.n === 2 ? 1.15 : 1.05), player.pos.z).addScaledVector(f, 0.15), player.yaw, h.n === 2 ? 0 : 0.35, h.n === 2 ? 1.5 : 1.1, '#fffbe0', '#ffb02a', 0.22, h.n === 1 ? -1 : 1);
  SFX.play(h.big ? 'bigshot' : 'swing'); if (h.big) { shake = Math.max(shake, 0.18); ringFx(player.pos, 1.8, '#ffd36e', 0.35); }
}
function updateHero(dt) {
  if (player.hurtT > 0) player.hurtT -= dt;
  const ud = player.obj.userData; ud.moving = Math.min(1, player.speed / 1.5);
  if (hs) { hs.t += dt; if (hs.w && hs.w.fadeT <= 0 && !hs.shot) player.yaw = Math.atan2(hs.w.pos.x - player.pos.x, hs.w.pos.z - player.pos.z);
    if (!canStrike()) { hs = null; hsQueue = false; ud.strike = null; }
    else { if (!hs.shot && hs.t >= hs.dur * 0.52) { hs.shot = true; fireLight(hs); }
      if (hs.t >= hs.dur) { const last = hs.n === 2; hs = null; hsEnd = elapsed; hsNext = elapsed + (last ? 0.28 : 0.02); if (hsQueue) { hsQueue = false; if (!last) heroStrike(); } } } }
  const held = canStrike() && (input.keys.has(BINDS.strike) || (engaged && engaged.state === 'aggro' && input.holdAt && performance.now() - input.holdAt > 330));
  if (held && !hs) { chargeT += dt; if (chargeT > 0.22) { if (!ud.strike || ud.strike.n !== 'charge') ud.strike = { n: 'charge', t: 0, w: 0 }; ud.strike.power = chargeT / 0.85; const w = heroTarget(13); if (w) player.yaw = Math.atan2(w.pos.x - player.pos.x, w.pos.z - player.pos.z);
      if (!orb) { orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), new THREE.MeshBasicMaterial({ color: '#fff3c0' })); scene.add(orb); } orb.visible = true; const p = V(); if (ud.handAt) p.copy(ud.handAt(0, V())).add(ud.handAt(1, V())).multiplyScalar(0.5); orb.position.copy(p); const k = Math.min(1, chargeT / 0.85); orb.scale.setScalar(k * (1 + Math.sin(elapsed * 30) * 0.08)); if (Math.random() < dt * 26) FX.trail('tether', p);
      if (k >= 1 && !orb.userData.full) { orb.userData.full = true; SFX.play('shard'); ringFx(player.pos, 1.2, '#ffd36e', 0.3); } } }
  else if (chargeT > 0) { const full = chargeT >= 0.85; chargeT = 0; if (orb) { orb.visible = false; orb.userData.full = false; } if (ud.strike && ud.strike.n === 'charge') { if (full && canStrike()) { hsNext = 0; heroStrike(true); } else ud.strike.off = true; } }
  for (let i = shots.length - 1; i >= 0; i--) { const p = shots[i], w = p.w; p.life -= dt; p.t += dt; let hit = null;
    if (w && w.fadeT <= 0 && wilds.includes(w)) { const c = V(w.pos.x, w.obj.position.y + (w.boss ? 1.4 : 0.7), w.pos.z), d = c.sub(p.m.position), L = d.length() || 1; p.v.lerp(d.multiplyScalar((p.big ? 24 : 21) / L), Math.min(1, dt * 14)); }   // it curves toward its mark
    p.m.position.addScaledVector(p.v, dt); if (p.side) { const s = Math.cos(Math.min(1, p.t * 5) * Math.PI) * p.side * dt * 5, l = Math.hypot(p.v.x, p.v.z) || 1; p.m.position.x -= p.v.z / l * s; p.m.position.z += p.v.x / l * s; }
    p.m.scale.setScalar(1 + Math.sin(p.t * 50) * 0.15); p.rib.push(p.m.position);
    for (const q of wilds) if (q.state !== 'flee' && q.state !== 'calm' && !peaceful(q) && q.fadeT <= 0 && flat(q.pos, p.m.position) < (q.boss ? 2 : 0.95 + wide(q)) * (p.big ? 1.25 : 1)) { hit = q; break; }
    if (hit) { hitWild(hit, p.power, 'tether', heroAtk(), p.big ? 'big' : true); if (p.big) { holdKin(hit, 0.9); ringFx(hit.pos, 2.6, '#ffd36e', 0.4); } }
    if (hit || p.life <= 0 || p.m.position.y < height(p.m.position.x, p.m.position.z)) { scene.remove(p.m); p.m.geometry.dispose(); p.m.material.dispose(); p.rib.done = true; shots.splice(i, 1); } }
}
// a click on a wild Kin, or anywhere in a fight, is a blow; other clicks still walk there
function clickStrike(tap) {
  if (engaged && engaged.state === 'aggro') return heroStrike(), true;
  for (const w of wilds) { if (w.state !== 'wander' || w.passive || flat(w.pos, player.pos) > 12) continue; const v = V(w.pos.x, w.obj.position.y + 0.6, w.pos.z).project(camera); if (v.z < 1 && Math.hypot((v.x + 1) / 2 * innerWidth - tap.x, (1 - v.y) / 2 * innerHeight - tap.y) < innerHeight * 0.075) return heroStrike(), true; }
  return false;
}
// berry bushes and ore veins that grow back; the village well heals
const PICKS = [
  ...[[-36, 12], [29, -19], [-12, 30], [13, -388], [-30, -412], [24, -440], [287, -388], [324, -422], [263, -404], [4, -230]].map(([x, z], i) => ({ id: 'b' + i, kind: 'berry', x, z })),
  ...[[-320, -440], [-271, -361], [-339, -390], [26, -760], [-30, -820], [8, -650]].map(([x, z], i) => ({ id: 'o' + i, kind: 'ore', x, z })),
  ...[[19, -34], [-44, -7], [46, 8], [-16, -374], [38, -396], [10, -462], [308, -410], [-290, -403]].map(([x, z], i) => ({ id: 'h' + i, kind: 'herb', x, z })),
  ...[[22, -704], [-24, -742], [45, -777], [-12, -856], [18, -664]].map(([x, z], i) => ({ id: 'e' + i, kind: 'ember', x, z })),
];
const pickObjs = []; let wellT = 0;
function buildPicks() {
  for (const p of PICKS) {
    const g = new THREE.Group();
    if (p.kind === 'berry') { const b = envObj('bush0', 0, 0, 0, 0, 0.9); if (b) g.add(b);
      for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), toon('#e0304a', 0x601020, 0.4)); m.position.set(Math.cos(i) * 0.45, 0.55 + (i % 3) * 0.15, Math.sin(i * 1.7) * 0.45); g.add(m); } }
    else if (p.kind === 'herb') { const lm = toon('#3fc0a0', 0x1a8a78, 0.7); lm.side = THREE.DoubleSide; g.add(new THREE.Group());
      for (let i = 0; i < 9; i++) { const lf = new THREE.PlaneGeometry(0.2, 0.75, 2, 5), q = lf.attributes.position; for (let k = 0; k < q.count; k++) { const u = q.getY(k) / 0.75 + 0.5; q.setX(k, q.getX(k) * Math.sin(Math.PI * Math.min(1, u * 0.85 + 0.12)) * 1.5); q.setY(k, u * 0.75 * (1 - u * 0.25)); q.setZ(k, u * u * 0.4 + Math.abs(q.getX(k)) * 0.3); } lf.computeVertexNormals(); const l = new THREE.Mesh(lf, lm); l.rotation.y = i * 2.4; l.scale.setScalar(0.75 + (i % 3) * 0.2); g.add(l); } }
    else { const em = p.kind === 'ember', r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.6, 0), toon(em ? '#3a2a2c' : '#6a6470')); r.scale.y = 0.7; r.position.y = 0.3; g.add(r);
      for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), em ? toon('#ff7a2a', 0xff4a08, 1.6) : toon('#ffcf6a', 0xffa020, 1.2)); c.position.set(Math.cos(i * 1.6) * 0.35, 0.55, Math.sin(i * 1.6) * 0.35); c.scale.y = 1.8; g.add(c); } }
    g.position.set(p.x, height(p.x, p.z), p.z); scene.add(g); world.colliders.push({ x: p.x, z: p.z, r: 0.6 }); pickObjs.push({ p, g, readyAt: 0 });
  }
}
buildPicks();
const pickReady = o => elapsed >= o.readyAt;
function usePick(o) {
  feat('pick');
  addItem(o.p.kind, o.p.kind === 'berry' || o.p.kind === 'herb' ? 2 : 1); o.readyAt = elapsed + (o.p.kind === 'berry' || o.p.kind === 'herb' ? 90 : 150);
  o.g.children.forEach((c, i) => { if (i > 0) c.visible = false; });
  setTimeout(() => o.g.children.forEach(c => (c.visible = true)), (o.readyAt - elapsed) * 1000);
}
// ---------- fishing at the docks: wait for the bite, then press E fast ----------
const FISH_SPOTS = [{ x: 12, z: 45 }, { x: 280, z: -374 }];
let fishing = null;
let rod = null;
function fishGear(on) {   // a rod in the hero's hand, a line and a floating bobber
  if (!rod) {
    const g = new THREE.Group(), stick = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 1.7, 6), new THREE.MeshToonMaterial({ color: '#7a5232' }));
    stick.position.y = 0.85; g.add(stick); g.rotation.x = 0.9;
    const bob = new THREE.Group(), top = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: '#e23a2a' })), bot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshToonMaterial({ color: '#ffffff' }));
    bob.add(top, bot);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V(0, 0, 0), V(0, 0, 0)]), new THREE.LineBasicMaterial({ color: '#e8e8e8' }));
    rod = { g, bob, line, tip: V(0, 0, 0) }; scene.add(bob, line);
  }
  const hand = player.obj.getObjectByName('R_Hand');
  if (on) { (hand || player.obj).add(rod.g); rod.g.position.set(0, 0, 0); rod.g.scale.setScalar(hand ? 1 / Math.max(0.01, hand.getWorldScale(V(0, 0, 0)).x) : 1); }
  else if (rod.g.parent) rod.g.parent.remove(rod.g);
  rod.bob.visible = rod.line.visible = on;
}
async function startFishing(sp) {
  if (fishing) return;
  fishGear(true); fishing = { sp, biteAt: elapsed + rand(1.6, 4.5), done: false };
  player.yaw = Math.atan2(sp.x - player.pos.x, sp.z - player.pos.z) || player.yaw; heroAct('pitch_baseball', 1.1);
  UI.toast(t('fishCast'), 1400); SFX.play('cast_line');
}
function updateFishing() {
  if (!fishing) return;
  const f = fishing;
  if (player.speed > 0.5 || engaged || Math.hypot(f.sp.x - player.pos.x, f.sp.z - player.pos.z) > 4 || phase !== 'play') { fishing = null; fishGear(false); return UI.toast(t('fishLost'), 1200); }
  // the bobber floats out in front, bobbing; on a bite it is pulled under
  const fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), bx = player.pos.x + fx * 4.5, bz = player.pos.z + fz * 4.5, wy = WATER_Y + 0.02;
  const dip = f.bit ? -0.14 + Math.sin(elapsed * 30) * 0.04 : Math.sin(elapsed * 2.4) * 0.03;
  rod.bob.position.set(bx, wy + dip, bz);
  rod.g.updateMatrixWorld(true); rod.tip.set(0, 1.7, 0); rod.g.localToWorld(rod.tip);
  const lp = rod.line.geometry.attributes.position; lp.setXYZ(0, rod.tip.x, rod.tip.y, rod.tip.z); lp.setXYZ(1, bx, wy + dip + 0.05, bz); lp.needsUpdate = true;
  if (f.bit && Math.random() < 0.3) ringFx(V(bx, 0, bz), 0.6, '#ffffff', 0.3);
  if (!f.bit && elapsed >= f.biteAt) { f.bit = true; f.until = elapsed + 0.75; SFX.play('warn'); const [x, y] = screenPos(player.pos, 2.2); UI.floatText(x, y, '!', true, '#ffd24a'); speak('!', 'narrator'); }
  if (f.bit && elapsed > f.until) { fishing = null; fishGear(false); UI.toast(t('fishLost'), 1400); }
}
function reelIn() {
  if (!fishing) return false;
  if (!fishing.bit) { fishing = null; fishGear(false); UI.toast(t('fishEarly'), 1400); return true; }
  const bp = rod.bob.position.clone(); burstFx(bp, '#7ad0ff', 12, 0.1); fishing = null; fishGear(false); const rare = Math.random() < 0.15; if (player.obj.userData.gesture) player.obj.userData.gesture('cheer', 1.6);
  addItem('fish', 1); if (rare) { addShards(2); UI.toast(t('fishRare'), 2200); } feat('pick'); return true;
}
// ---------- cooking at camp fires ----------
const campId = c => 'c' + CAMPS.indexOf(c);
const CAMP_NAMES = ['areaHigh', 'areaLake', 'areaThornwood', 'areaAshveil', 'camp_ne', 'camp_nw', 'camp_ash', 'camp_west', 'camp_east'];
const campName = i => { const s = t(CAMP_NAMES[i]); return s === s.toUpperCase() ? s.toLowerCase().replace(/(^|[ '’-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : s; };
function findCamps() {   // walking up to a camp puts it on your list
  const C = state.camps || (state.camps = {});
  for (const c of CAMPS) if (!C[campId(c)] && Math.hypot(c.x - player.pos.x, c.z - player.pos.z) < 9) { C[campId(c)] = 1; UI.toast(t('campFound', { camp: campName(CAMPS.indexOf(c)) }), 2600); SFX.play('goal'); feat('camp'); save(); }
}
async function fastTravel() {
  const C = state.camps || {}, list = [{ n: 'Brinehollow', p: PLACES.start }];
  CAMPS.forEach((c, i) => { if (C[campId(c)] && Math.hypot(c.x - player.pos.x, c.z - player.pos.z) > 6) list.push({ n: campName(i), p: { x: c.x + 1.2, z: c.z + 2 } }); });
  const k = await UI.say(t('campfire'), [t('travelQ')], [...list.map(l => l.n), t('close')]);
  if (k < 0 || k >= list.length) return;
  const p = list[k].p, reg = inAshveil(p.z) || inThornwood(p.z) ? 'forest' : 'coast'; await travel(p, reg, list[k].n);
}
async function cookMenu() {
  const c = await UI.say(t('campfire'), [t('cookQ')], [t('restOpt'), t('craftOpt'), t('travelOpt'), t('workOpt'), t('close')]);
  if (c === 2) return fastTravel();
  if (c === 3) return workMenu();
  if (c === 0) { healAll(); state.php = 100; UI.playerHp(100); save(); SFX.play('bond'); UI.toast(t('campRest'), 2200); }
  else if (c === 1) { menuTab = 'craft'; if (phase === 'play') toggleMenu(); }
}
let treatT = 0;
// ---------- Kin races: run (or ride) through the glowing rings before time runs out ----------
const RACES = [
  { id: 'r1', start: { x: 4, z: -52 }, time: 48, pts: [[2, -90], [6, -140], [-4, -190], [6, -240], [0, -290]] },
  { id: 'r2', start: { x: 70, z: -398 }, time: 40, pts: [[110, -404], [150, -394], [190, -406], [230, -398]] },
];
let race = null;
setTimeout(() => { for (const r of RACES) { const g = raceGate(r.start.x, height(r.start.x, r.start.z) + 2.3, r.start.z, 0); g.userData.core.material.color.set('#6fd0ff'); g.userData.halo.material.color.set('#9fe4ff'); scene.add(g); fxUpd.push(t => { g.userData.halo.material.opacity = race ? 0.05 : 0.2 + Math.sin(t * 3) * 0.08; g.rotation.y = Math.sin(t * 0.6) * 0.3; }); } }, 0);   // blue gates mark where races start
// ---------- the village arena: win three battles in a row; the cup resets every week ----------
const ARENA_C = { x: -10, z: -19 }, ARENA_R = 7.5;   // the ring the cup battles are fought in
const ARENA_DIR = Math.atan2(0 - ARENA_C.x, 0 - ARENA_C.z);   // its gate faces the village
const ARENA = { x: ARENA_C.x + Math.sin(ARENA_DIR) * (ARENA_R + 2.6), z: ARENA_C.z + Math.cos(ARENA_DIR) * (ARENA_R + 2.6) };   // Tobin waits at the gate
function buildArena() {
  const C = ARENA_C, R = ARENA_R, g = new THREE.Group(), stone = new THREE.MeshToonMaterial({ color: '#a39c8e' }), stoneD = new THREE.MeshToonMaterial({ color: '#7d766a' });
  const gold = new THREE.MeshToonMaterial({ color: '#e8b64a' }), red = new THREE.MeshToonMaterial({ color: '#b8322e', side: THREE.DoubleSide }), wood = new THREE.MeshToonMaterial({ color: '#8a5a32' });
  const H = (x, z) => height(C.x + x, C.z + z);
  // sand floor that follows the ground, with a painted ring and the cup emblem
  const fg = new THREE.RingGeometry(0.01, R, 56, 8); fg.rotateX(-Math.PI / 2); const fp = fg.attributes.position;
  for (let i = 0; i < fp.count; i++) fp.setY(i, H(fp.getX(i), fp.getZ(i)) + 0.04);
  fg.computeVertexNormals(); g.add(new THREE.Mesh(fg, new THREE.MeshToonMaterial({ color: '#dcbf86' })));
  const flat = (geo, mat, y = 0.07) => { geo.rotateX(-Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.position.y = H(0, 0) + y; g.add(m); return m; };
  flat(new THREE.RingGeometry(R * 0.72, R * 0.76, 64), new THREE.MeshBasicMaterial({ color: '#fff4d8' }));
  flat(new THREE.RingGeometry(R - 0.35, R - 0.1, 64), new THREE.MeshBasicMaterial({ color: '#c08a3a' }));
  flat(new THREE.CircleGeometry(1.5, 6), new THREE.MeshBasicMaterial({ color: '#b8322e' }), 0.08).rotation.z = Math.PI / 6;
  flat(new THREE.RingGeometry(1.6, 1.8, 6), new THREE.MeshBasicMaterial({ color: '#e8b64a' }), 0.09);
  // a low stone wall with a gate toward the village and a back door
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2, rel = Math.atan2(Math.sin(a - ARENA_DIR), Math.cos(a - ARENA_DIR));
    if (Math.abs(rel) < 0.28 || Math.abs(Math.abs(rel) - Math.PI) < 0.2) continue;
    const x = Math.sin(a) * (R + 0.5), z = Math.cos(a) * (R + 0.5), h = 0.85 + (i % 3) * 0.08;
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.25, h, 0.55), i % 4 ? stone : stoneD); b.position.set(x, H(x, z) + h / 2 - 0.05, z); b.rotation.y = a; g.add(b);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.65), stoneD); cap.position.set(x, H(x, z) + h, z); cap.rotation.y = a; g.add(cap);
    world.colliders.push({ x: C.x + x, z: C.z + z, r: 0.62 });
  }
  // gate pillars with burning braziers, and banners around the ring
  for (const sd of [-1, 1]) {
    const a = ARENA_DIR + sd * 0.33, x = Math.sin(a) * (R + 0.6), z = Math.cos(a) * (R + 0.6);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 2.6, 10), stone); p.position.set(x, H(x, z) + 1.3, z); g.add(p);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.25, 0.3, 10), gold); bowl.position.set(x, H(x, z) + 2.75, z); g.add(bowl);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 8), new THREE.MeshBasicMaterial({ color: '#ffb04a' })); fl.position.set(x, H(x, z) + 3.25, z); g.add(fl);
    fxUpd.push(t => fl.scale.set(1 + Math.sin(t * 13 + sd) * 0.1, 1 + Math.sin(t * 9 + sd * 2) * 0.22, 1));
    world.colliders.push({ x: C.x + x, z: C.z + z, r: 0.5 });
  }
  for (let i = 0; i < 6; i++) {
    const a = ARENA_DIR + Math.PI / 6 + i * Math.PI / 3, x = Math.sin(a) * (R + 1.5), z = Math.cos(a) * (R + 1.5);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 4.2, 6), wood); pole.position.set(x, H(x, z) + 2.1, z); g.add(pole);
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), gold); top.position.set(x, H(x, z) + 4.25, z); g.add(top);
    const fg2 = new THREE.PlaneGeometry(0.9, 1.4, 4, 1); fg2.translate(0.45, 0, 0);
    const flag = new THREE.Mesh(fg2, i % 2 ? red : new THREE.MeshToonMaterial({ color: '#2f5aa8', side: THREE.DoubleSide })); flag.position.set(x, H(x, z) + 3.4, z); flag.rotation.y = a + Math.PI / 2; g.add(flag);
    const fp2 = fg2.attributes.position, base = fp2.array.slice();
    fxUpd.push(t => { for (let k = 0; k < fp2.count; k++) { const u = base[k * 3]; fp2.setZ(k, Math.sin(t * 4 + u * 4 + i) * 0.12 * u); } fp2.needsUpdate = true; });
  }
  // wooden stands for the crowd on the far side
  for (let r = 0; r < 3; r++) for (let k = -2; k <= 2; k++) {
    const a = ARENA_DIR + Math.PI + k * 0.2, rr = R + 2.2 + r * 0.9, x = Math.sin(a) * rr, z = Math.cos(a) * rr;
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.5 + r * 0.5, 0.85), wood); st.position.set(x, H(x, z) + (0.5 + r * 0.5) / 2, z); st.rotation.y = a; g.add(st);
    if (r === 2) world.colliders.push({ x: C.x + Math.sin(a) * (R + 3.1), z: C.z + Math.cos(a) * (R + 3.1), r: 1.5 });
  }
  g.position.set(C.x, 0, C.z); scene.add(g);
}
const BRACKETS = [
  { id: 'bronze', lv: 8, kin: [['fawnroot', 8], ['thalossk', 9], ['kharnling', 10]] },
  { id: 'silver', lv: 13, kin: [['gloamkit', 13], ['mossgrim', 14], ['vaelynx', 15]] },
  { id: 'gold', lv: 18, kin: [['quartzback', 18], ['solflare', 19], ['umbrisk', 21]] },
];
const week = () => Math.floor(Date.now() / (7 * 864e5));
let arenaRun = null;
// ---------- Kael, the rival: waits in each region with a team that grows as you do ----------
const RIVAL = [
  { id: 'c', x: 18, z: -36, flag: 'license', team: [['kharnling', 9]] },
  { id: 't', x: 44, z: -356, flag: 'twOpen', team: [['vaelynx', 12], ['kharnling', 13]] },
  { id: 'h', x: -262, z: -400, flag: null, team: [['quartzback', 16], ['vaelynx', 16], ['kharnling', 17]] },
  { id: 'a', x: -12, z: -700, flag: 'avOpen', team: [['solflare', 19], ['quartzback', 20], ['kharnling', 21]] },
];
let rivalRun = null, rivalT = 0;
setTimeout(() => {   // the arena master and Kael stand in the world as people you can see
  buildArena();
  addNpc('arena', { tid: 'boy2', gender: 'boy', skin: SKINS[1], hair: 'short', hairColor: '#2a2a2a', outfit: '#a83a3a', cape: '#f2b632' }, ARENA, ARENA_DIR + Math.PI);
  for (const r of RIVAL) addNpc('rival_' + r.id, { tid: 'boy3', gender: 'boy', skin: SKINS[0], hair: 'spiky', hairColor: '#c8c8d8', outfit: '#2a2a3a', scarf: '#c43b3b' }, r, 3.1, () => (!r.flag || !!state.flags[r.flag]) && !(state.rival || {})[r.id]);
}, 0);
function rivalCheck() {
  if (rivalRun || engaged || phase !== 'play' || !comp) return;
  const done = state.rival || (state.rival = {});
  if (npcs.some(n => /^(maren|soldier|corin|tavi|voss|wren|bram|scout)$/.test(n.id) && n.cond() && flat(n.pos, player.pos) < 16)) return;   // never cuts in on a story character
  for (const r of RIVAL) {
    if (done[r.id] || (r.flag && !state.flags[r.flag])) continue;
    if (Math.hypot(r.x - player.pos.x, r.z - player.pos.z) < 12) { rivalMeet(r); return; }
  }
}
async function rivalMeet(r) {
  rivalRun = { r, i: 0 }; phase = 'cutscene';
  await UI.say(t('rivalName'), t('rival_' + r.id, { name: state.name, kin: SPECIES[comp.kin.species].name }));
  phase = 'play'; rivalNext();
}
// arena and rival fights end when you are knocked out or start another: their Kin leave too
function dropRuns() { arenaRun = null; rivalRun = null; wilds.filter(w => /^(arena|rival):/.test(String(w.trainer))).forEach(removeWild); }
function rivalNext() {
  if (!rivalRun) return;
  const [sp, lv] = rivalRun.r.team[rivalRun.i], r = rivalRun.r;
  const w = spawnWild(sp, lv, r.x + 3, r.z + 2, { trainer: 'rival:' + rivalRun.i, story: true, aggroRange: 16, displayName: `${SPECIES[sp].name} (Kael)` });
  w.zone = { x: r.x + 3, z: r.z + 2, r: 8 }; engage(w); SFX.play('warn');
}
async function rivalYields(w) {
  ringFx(w.pos, 2, '#ffd36e', 0.6); removeWild(w); rivalRun.i++;
  if (rivalRun.i < rivalRun.r.team.length) { UI.toast(t('rivalNext'), 1600); setTimeout(rivalNext, 1800); return; }
  const r = rivalRun.r; rivalRun = null; state.rival[r.id] = 1;
  phase = 'cutscene'; await UI.say(t('rivalName'), t('rival_' + r.id + '_lose', { name: state.name })); phase = 'play';
  addShards(2 + r.team.length); gainXP(50 + r.team.length * 20, true); SFX.play('quest'); save();
}
async function arenaTalk() {
  const won = state.arena && state.arena.week === week() ? state.arena.won : {};
  const open = BRACKETS.filter(b => comp && comp.kin.level >= b.lv - 2);
  if (!open.length) return UI.say(t('arenaMaster'), [t('arenaTooWeak')]);
  const names = open.map(b => t('cup_' + b.id) + (won[b.id] ? ' ' + t('cupWon') : ''));
  const c = await UI.say(t('arenaMaster'), [t('arenaHello')], [...names, t('close')]);
  const b = open[c]; if (!b) return;
  if (won[b.id]) return UI.say(t('arenaMaster'), [t('arenaAgain')]);
  dropRuns(); arenaRun = { b, i: 0 }; arenaNext();
}
function arenaNext() {
  if (!arenaRun) return;
  const [sp, lv] = arenaRun.b.kin[arenaRun.i];
  const w = spawnWild(sp, lv, ARENA_C.x - Math.sin(ARENA_DIR) * 2.5, ARENA_C.z - Math.cos(ARENA_DIR) * 2.5, { trainer: 'arena:' + arenaRun.i, story: true, aggroRange: 15, displayName: `${SPECIES[sp].name} (${t('arenaRound', { n: arenaRun.i + 1 })})` });
  w.zone = { x: ARENA_C.x, z: ARENA_C.z, r: ARENA_R - 1 }; if (flat(player.pos, ARENA_C) > ARENA_R) player.pos.set(ARENA_C.x + Math.sin(ARENA_DIR) * 3.5, 0, ARENA_C.z + Math.cos(ARENA_DIR) * 3.5); engage(w); UI.toast(t('arenaRound', { n: arenaRun.i + 1 }) + ' / 3', 1800); SFX.play('warn');
}
async function arenaYields(w) {
  ringFx(w.pos, 2, '#ffd36e', 0.6); removeWild(w); healAll();
  arenaRun.i++;
  if (arenaRun.i < 3) { UI.toast(t('arenaNext'), 1600); setTimeout(arenaNext, 1800); return; }
  const b = arenaRun.b; arenaRun = null;
  if (!state.arena || state.arena.week !== week()) state.arena = { week: week(), won: {} };
  state.arena.won[b.id] = 1; (state.trophies || (state.trophies = {}))[b.id] = ((state.trophies || {})[b.id] || 0) + 1; feat('cup');
  const n = { bronze: 3, silver: 5, gold: 8 }[b.id];
  await UI.say(t('arenaMaster'), [t('arenaChamp', { cup: t('cup_' + b.id), name: state.name })]);
  addShards(n); addItem('potion', 2); addItem('ore', b.id === 'gold' ? 3 : 1); gainXP(60); SFX.play('quest'); save();
}
const ringGeo = new THREE.TorusGeometry(2.2, 0.16, 8, 32), ringMat = new THREE.MeshBasicMaterial({ color: '#ffd24a' });
const glowGeo = new THREE.TorusGeometry(2.2, 0.42, 8, 32), discGeo = new THREE.CircleGeometry(2.05, 32);
function raceGate(x, y, z, yaw) {   // a glowing gate: bright core, soft halo, a shimmering face, and floating sparks
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = yaw;
  const core = new THREE.Mesh(ringGeo, ringMat.clone()), halo = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.28, depthWrite: false }));
  const face = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ color: '#fff2c0', transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false }));
  g.add(core, halo, face); g.userData = { core, halo, face }; return g;
}
function startRace(r) {
  if (race) return;
  const onRoad = ([x, z]) => { const X = XROADS.find(R => (x - R.x0) * (x - R.x1) < 0 && Math.abs(z - R.cz) < 20); if (X) return [x, xroadCenter(X, x)]; const R = roadAt(z); return R ? [roadCenter(R, z), z] : [x, z]; };   // rings sit on the road you run along
  const pts = r.pts.map(onRoad), all = [[r.start.x, r.start.z], ...pts];
  const rings = pts.map(([x, z], i) => { const [px, pz] = all[i], m = raceGate(x, height(x, z) + 2.3, z, Math.atan2(x - px, z - pz)); scene.add(m); return m; });
  race = { r, i: 0, t: r.time, rings }; UI.toast(t('raceGo', { n: r.pts.length, s: r.time }), 2400); SFX.play('goal');
}
function updateRace(dt) {
  if (!race) return;
  race.t -= dt; const m = race.rings[race.i];
  race.rings.forEach((g, k) => { const on = k === race.i, u = g.userData; u.core.material.color.set(on ? '#ffd24a' : '#9a8a60'); u.halo.material.opacity = on ? 0.25 + Math.sin(elapsed * 6) * 0.12 : 0.06; u.face.material.opacity = on ? 0.14 + Math.sin(elapsed * 4) * 0.06 : 0.02; g.scale.setScalar(on ? 1 + Math.sin(elapsed * 5) * 0.04 : 0.85); });
  if (Math.hypot(m.position.x - player.pos.x, m.position.z - player.pos.z) < 2.6) { scene.remove(m); burstFx(m.position.clone(), '#ffd24a', 18, 0.12); ringFx(V(m.position.x, 0, m.position.z), 2.6, '#ffd24a', 0.4); race.i++; SFX.play('shard');
    if (race.i >= race.rings.length) { const best = (state.races || (state.races = {}))[race.r.id]; const left = Math.round(race.t);
      UI.toast(t('raceWin', { s: left }), 3000); SFX.play('quest'); addShards(best ? 1 : 3); addItem('berry', 2); state.races[race.r.id] = Math.max(best || 0, left); race = null; feat('race'); save(); return; } }
  if (race.t <= 0) { race.rings.forEach(r => scene.remove(r)); race = null; UI.toast(t('raceLost'), 2400); SFX.play('fail'); return; }
}   // Kin Treat: partner hits 20% harder for 3 minutes
// ---------- the player's own health: wild Kin can hit you too; dodge with Space, rest at camps ----------
const heroAct = (k, d) => player.obj && player.obj.userData.act && player.obj.userData.act(k, d);
function hurtPlayer(power, w) {
  if (phase !== 'play' || (player.invT || 0) > 0) return;
  let dmg = Math.max(2, Math.round(power * (w ? 0.18 + w.level * 0.012 : 0.2)));
  dmg = Math.ceil(dmg * (wardT > 0 ? 0.65 : 1) * (worn('pendant') ? 0.75 : 1)); player.obj.userData.strike = null; hs = null;
  state.php = Math.max(0, (state.php ?? 100) - dmg); player.invT = 0.6; player.hurtT = 0.3;
  SFX.play('hurt'); UI.flash('#ff2a2a', 0.45); shake = Math.max(shake, 0.3); if (!riding) heroAct('hit_to_body', 0.55);
  const [x, y] = screenPos(player.pos, 1.6); UI.floatText(x, y, dmg, false, '#ff5a5a');
  if (player.obj.userData.express) player.obj.userData.express('surprised', 1);
  UI.playerHp(state.php);
  if (state.php <= 0) faintPlayer();
}
async function faintPlayer() {
  dropRuns(); riding = false; if (comp && comp.rideS) { comp.obj.scale.setScalar(comp.rideS); comp.rideS = 0; comp.rideCfg = null; } player.obj.rotation.x = 0; holdW = 0; player.obj.userData.rideHold = null; if (comp && comp.obj) comp.obj.userData.rideHold = null; player.obj.userData.pose = null; player.obj.userData.straddle = 0; player.obj.position.y = 0;
  phase = 'cutscene'; engaged = null; heroAct('fall', 2.4); await new Promise(r => setTimeout(r, 1300)); await UI.fade(true);
  if (dgn) leaveCave();
  const home = CAMPS.concat([PLACES.start]).reduce((b, c) => (Math.hypot(c.x - player.pos.x, c.z - player.pos.z) < Math.hypot(b.x - player.pos.x, b.z - player.pos.z) ? c : b));
  player.pos.set(home.x + 2, 0, home.z + 2); if (comp) comp.pos.set(home.x + 3, 0, home.z + 2);
  wilds.filter(w => w.state === 'aggro').forEach(w => { w.state = 'wander'; });
  state.php = 60; UI.playerHp(state.php); healAll();
  phase = 'play'; await UI.fade(false); UI.toast(t('knockedOut'), 4500); save();
}
function hurtComp(power, moveType, w) {
  if (!comp) return;
  if (comp.invT > 0) { if (elapsed - (comp.dodgeAt || -9) < 0.28) { perfectT = 2.5; slowMo = 0.6; tether = Math.min(100, tether + 20); const [px, py] = screenPos(comp.pos, 1); UI.floatText(px, py - 30, t('perfectDodge'), true, '#9ff0ff'); UI.flash('#9ff0ff', 0.25); SFX.play('dodge'); return; }
    SFX.play('dodge'); tether = Math.min(100, tether + 12); const [x, y] = screenPos(comp.pos, 1); UI.floatText(x, y, t('dodged'), true); return; }
  const cs = compStats();
  let { dmg, mult } = calcDamage(power, moveType, w.atk, cs.def, cs.types);
  if (comp.guardT > 0) dmg = Math.ceil(dmg * 0.5);
  if (comp.backT > 0) dmg = Math.ceil(dmg * 0.5);
  dmg = Math.ceil(dmg * 0.8 * (wardT > 0 ? 0.65 : 1) * (worn('shell') ? 0.85 : 1));
  comp.kin.hp = Math.max(0, comp.kin.hp - dmg); SFX.play('hurt'); comp.obj.userData.recoil = 0.25; if (player.obj.userData.express) player.obj.userData.express('surprised', 0.8); UI.flash('#ff3a3a', 0.35); FX.impact(moveType, V(comp.pos.x, height(comp.pos.x, comp.pos.z) + 0.6, comp.pos.z));
  const [x, y] = screenPos(comp.pos, 1); UI.floatText(x, y, dmg, mult > 1, '#ff8a8a');
  tether = Math.min(100, tether + 3); shake = 0.15;
  UI.renderParty(state);
  if (comp.kin.hp <= 0) compFaint();
}

function compFaint() {
  UI.toast(t('fainted', { kin: kinName(comp.kin) }));
  burstFx(V(comp.pos.x, height(comp.pos.x, comp.pos.z) + 0.5, comp.pos.z), '#ffffff', 12);
  const fo = comp.obj; effects.push({ m: fo, t: 0, dur: 0.8, up: k => { fo.rotation.z = k * 1.5; fo.position.y -= 0.002; fo.scale.setScalar(1 - k * 0.4); } });
  if (comp.blob) scene.remove(comp.blob); if (comp.shield) scene.remove(comp.shield);
  comp = null; UI.renderMoves(null);
  const next = state.party.findIndex(k => k.hp > 0);
  if (next >= 0) setTimeout(() => { state.active = next; spawnCompanion(); UI.toast(t('stepsIn', { kin: kinName(activeKin()) })); }, 900);
  else blackout();
}

async function blackout() {
  phase = 'cutscene';
  await UI.fade(true);
  dropRuns(); if (dgn) leaveCave();
  state.party.forEach(k => (k.hp = maxHp(k)));
  wilds.slice().forEach(w => { if (!w.story) removeWild(w); else { w.hp = w.maxHp; w.state = 'wander'; } });
  engaged = null; projectiles.forEach(p => { scene.remove(p.m); if (p.rib) p.rib.done = true; }); projectiles = [];
  player.pos.set(PLACES.start.x, 0, PLACES.start.z);
  state.active = 0; spawnCompanion(); tether = 0;
  phase = 'play';
  await UI.fade(false);
  UI.toast(t('allFainted'), 3000);
  save();
}

const bossVoice = w => (['sylvara', 'bastion'].includes(w.species) ? SFX.kin(w.species, 0, 1.4) : SFX.play('roar'));
function engage(w) {
  if (engaged && engaged !== w) return;
  engaged = w; w.state = 'aggro'; w.nextAtk = 1.2; SFX.play('warn'); SFX.kin(w.species, Math.min(6, flat(w.pos, player.pos)), w.boss ? 1.3 : 1, 0.25);
  if (!state.flags.fightHint) { state.flags.fightHint = true; if (SETTINGS.autoMoves) setTimeout(() => UI.toast(t('autoHint', { kin: comp ? kinName(comp.kin) : 'Kin' }), 5200), 1900); else UI.showMoveHint(); }
  UI.toast(t(w.hollow ? 'hollowAppears' : 'wildAppears', { kin: w.creation ? w.displayName : SPECIES[w.species].name }));
}

function nearestTarget() {
  if (engaged && engaged.state !== 'flee') return engaged;
  let best = null, bd = 14;
  for (const w of wilds) { if (w.state === 'flee' || w.state === 'tame') continue; const d = flat(w.pos, comp.pos); if (d < bd) { bd = d; best = w; } }
  return best;
}

function useMove(i) {
  if (!comp || comp.action) return;
  const id = kinMoves(comp.kin)[i]; const mv = MOVES[id];
  if (!mv || (comp.cds[id] || 0) > 0) return;
  const target = nearestTarget();
  if (!target && ['melee', 'dash', 'proj', 'area'].includes(mv.kind) && !engaged) { /* still allow a show-off */ }
  comp.cds[id] = mv.cd;
  if (player.obj.userData.gesture) player.obj.userData.gesture('command', 0.7);
  SFX.play('cast', mv.type); if (Math.random() < 0.45) SFX.kin(comp.kin.species, 3, 0.55); FX.cast(mv.type, V(comp.pos.x, height(comp.pos.x, comp.pos.z) + 0.3, comp.pos.z));
  lastIds.push(id); if (lastIds.length > 3) lastIds.shift();
  repeatMult = lastIds.length === 3 && lastIds.every(x => x === id) ? 0.6 : 1;      // spamming one move: the wild Kin reads it
  if (repeatMult < 1 && target) { const [px, py] = screenPos(comp.pos, 1); UI.floatText(px, py - 20, t('predictable'), false, '#c9b8a0'); }
  const now = elapsed; comboLog = comboLog.filter(c => now - c.t < 3.5); comboLog.push({ id, t: now });
  if (new Set(comboLog.map(c => c.id)).size >= 3 && target) { comboLog = []; comboT = 2.5; tether = Math.min(100, tether + 10); SFX.play('combo'); finisher(target); }
  comp.atkAnim = 1;
  const dir = target ? V(target.pos.x - comp.pos.x, 0, target.pos.z - comp.pos.z).normalize() : V(Math.sin(comp.yaw), 0, Math.cos(comp.yaw));
  comp.yaw = Math.atan2(dir.x, dir.z);
  const color = TYPES[mv.type].color;
  comp.flair = { kind: mv.kind, t: 0, dur: { melee: 0.35, dash: 0.4, proj: 0.3, area: 0.6, heal: 0.8, guard: 0.4 }[mv.kind] || 0.3, type: mv.type, dir };
  { const T = { melee: [0.22, 0.42], dash: [0.14, 0.6], proj: [0.24, 0.42], area: [0.42, 0.55], heal: [0.5, 0.4], guard: [0.16, 0.5] }[mv.kind] || [0.2, 0.4]; startAtk(comp, mv.kind, T[0], T[1]); }
  switch (mv.kind) {
    case 'melee': comp.action = { kind: 'melee', t: 0.22, mv, target, dir }; FX.slash(mv.type, V(comp.pos.x, height(comp.pos.x, comp.pos.z), comp.pos.z), dir); break;
    case 'dash': comp.action = { kind: 'dash', wait: 0.14, t: 0.35, mv, target, dir, hit: false }; break;
    case 'proj': {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), toon('#ffffff', new THREE.Color(color).getHex(), 2.6));
      comp.shots = comp.shots || []; comp.shots.push({ m, mv, dir, target, t: 0.24 });   // leaves the mouth when the head comes forward
      break;
    }
    case 'area': {   // leap, then slam down: the blast comes when it lands
      comp.slam = { t: 0.42, mv, color }; ringFx(comp.pos, mv.range, color, 0.42);
      break;
    }
    case 'heal': {
      const k = comp.kin; k.hp = Math.min(maxHp(k), k.hp + Math.round(maxHp(k) * mv.power));
      ringFx(comp.pos, 2, '#8fffcf', 0.7); FX.rise(V(comp.pos.x, height(comp.pos.x, comp.pos.z), comp.pos.z));
      UI.renderParty(state); break;
    }
    case 'guard': comp.guardT = 4; ringFx(comp.pos, 1.6, '#d9c9a0', 0.6);
      if (!comp.shield) { comp.shield = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), new THREE.MeshBasicMaterial({ color: '#ffe6a8', transparent: true, opacity: 0.22, depthWrite: false })); scene.add(comp.shield); }
      break;
  }
}

// ---------- your Kin fights by itself: it reads the fight and picks its own moves (1-4 still give it an order) ----------
function compDodge() {
  if (!comp || comp.dodgeCd > 0 || comp.action) return;
  let dir; const threat = engaged && engaged.state === 'aggro' ? engaged : null;
  if (threat) { const a = V(comp.pos.x - threat.pos.x, 0, comp.pos.z - threat.pos.z).normalize(); dir = V(-a.z, 0, a.x).multiplyScalar(Math.random() < 0.5 ? 1 : -1).add(a.multiplyScalar(0.4)).normalize(); }
  else dir = V(Math.sin(player.yaw), 0, Math.cos(player.yaw));
  comp.dodgeDir = dir; comp.dodgeT = 0.22; comp.invT = 0.4; comp.dodgeCd = 0.9; comp.dodgeAt = elapsed;
}
let autoT = 0.8, autoLast = -1, autoWind = null, autoEcho = 4;
function autoFight(dt) {
  const w = engaged;
  if (!SETTINGS.autoMoves || !comp || riding || !w || w.state !== 'aggro' || w.fadeT > 0) { autoT = 0.8; autoEcho = 4; return; }
  const k = comp.kin, trust = k.trust || 0, hp = k.hp / maxHp(k), d = flat(w.pos, comp.pos);
  // it sees a blow coming: the more it trusts you, the more often it gets out of the way by itself (your dodge button always works)
  if (w.wind && !w.wind.atPlayer && w.wind !== autoWind && w.wind.t < 0.3) { autoWind = w.wind; if (Math.random() < 0.25 + trust * 0.005) compDodge(); }
  if ((autoEcho -= dt) <= 0) { autoEcho = 1; if (echoCd <= 0 && echoKin()) callEcho(); }
  if (comp.action || comp.backT > 0 || comp.dodgeT > 0 || comp.slam || (autoT -= dt) > 0) return;
  let best = -1, bs = 0;
  kinMoves(k).forEach((id, i) => {
    const m = MOVES[id]; if (!m || (comp.cds[id] || 0) > 0) return;
    let v = 0;
    if (m.kind === 'heal') v = hp < 0.55 ? 12 * (1 - hp) : 0;
    else if (m.kind === 'guard') v = w.wind && !w.wind.atPlayer ? 7 : hp < 0.35 ? 4 : 0;
    else {
      v = m.kind === 'area' ? (d <= m.range * 0.85 ? 8 : 0) : m.kind === 'dash' ? (d < m.range ? (d > 3 ? 6 : 4) : 0) : m.kind === 'proj' ? (d < m.range ? (d > 3.5 ? 5.5 : 3.5) : 0) : d < 5.5 ? 5 : 0;
      if (v) v = v * (0.6 + 0.4 * lineageMult(m.type, w.type)) + Math.random() * 1.6;
    }
    if (i === autoLast) v *= 0.55;   // it mixes its moves, which also builds combos
    if (v > bs) { bs = v; best = i; }
  });
  if (best < 0) { autoT = 0.15; return; }
  autoLast = best; useMove(best); autoT = (1.0 - trust * 0.003 + Math.random() * 0.4) * (galeT > 0 ? 0.65 : 1);   // close partners react faster
}
// ---------- Tether Burst: press B (or the button) when the shrinking ring meets your Kin: its next hit is much stronger ----------
let burstRing = null, burstZone = null, burstT = 0, burstNext = false, burstCd = 0;
const BURST_LEN = 1.3, BURST_WIN = 0.28;
function updateBurst(dt) {
  burstCd -= dt;
  if (!engaged || !comp || phase !== 'play') { if (burstRing) burstRing.visible = burstZone.visible = false; burstT = 0; return; }
  if (!burstRing) { burstZone = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 40), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide })); burstZone.rotation.x = -Math.PI / 2; scene.add(burstZone);
    burstRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 40), new THREE.MeshBasicMaterial({ color: '#ffd36e', transparent: true, depthWrite: false, side: THREE.DoubleSide })); burstRing.rotation.x = -Math.PI / 2; burstRing.renderOrder = 3; scene.add(burstRing); }
  burstT += dt; const cyc = BURST_LEN + 1.6, ph = burstT % cyc;
  const on = ph < BURST_LEN && !burstNext; burstRing.visible = burstZone.visible = on; if (!on) return;
  const k = 1 - ph / BURST_LEN, s = 0.9 + k * 3.2, ready = ph > BURST_LEN - BURST_WIN;
  burstRing.scale.setScalar(s); burstRing.position.set(comp.pos.x, height(comp.pos.x, comp.pos.z) + 0.08, comp.pos.z);
  burstRing.material.color.set(ready ? '#ffffff' : '#ffd36e'); burstRing.material.opacity = ready ? 1 : 0.55;
  burstZone.position.copy(burstRing.position); burstZone.position.y += 0.01; burstZone.scale.setScalar(1.05); burstZone.material.opacity = ready ? 0.7 : 0.18 + (1 - k) * 0.25; burstZone.material.color.set(ready ? '#ffe08a' : '#ffffff');   // the zone to hit
}
function tetherBurst() {
  if (!engaged || !comp || burstCd > 0 || burstNext) return;
  const cyc = BURST_LEN + 1.6, ph = burstT % cyc;
  if (ph < BURST_LEN && ph > BURST_LEN - BURST_WIN - 0.05) {
    burstNext = true; heroAct('cast_a_spell', 0.9); SFX.play('goal'); UI.flash('#fff3c8'); ringFx(comp.pos, 3, '#ffd36e', 0.5);
    const [x, y] = screenPos(comp.pos, 2.4); UI.floatText(x, y, t('burstReady'), true, '#ffd36e');
  } else { burstCd = 1.2; SFX.play('fail'); const [x, y] = screenPos(comp.pos, 2.4); UI.floatText(x, y, t('burstMiss'), false, '#aab'); }
}
function tetherStrike() {
  if (!comp || tether < 100) return;
  tether = 0; comp.kin.trust = Math.min(100, comp.kin.trust + 1); heroAct('cast_a_spell', 1);
  UI.toast(t('tetherStrike'));
  const type = kinTypes(comp.kin)[0], c = TYPES[type].color;
  ringFx(comp.pos, 6, '#ffd36e', 0.7); ringFx(comp.pos, 4.5, c, 0.6); FX.burst(V(comp.pos.x, height(comp.pos.x, comp.pos.z) + 0.8, comp.pos.z), c, 1); UI.flash('#fff3c8');
  burstFx(V(comp.pos.x, height(comp.pos.x, comp.pos.z) + 0.8, comp.pos.z), '#ffd36e', 22, 0.14);
  shake = 0.35;
  for (const w of wilds) if (flat(w.pos, comp.pos) <= 6) hitWild(w, 42, type);
}

// experience: the partner that fought gets all of it, the Echo 60%, the rest of the team 35%. won: a battle was won
function gainXP(n, won = false) {
  if (!comp) return;
  const lead = comp.kin, ek = echoKin();
  for (const k of state.party) {
    const mine = k === lead, before = kinStats(k), lv0 = k.level, x = Math.round(n * (mine ? 1 : k === ek ? 0.6 : 0.35)); if (!(x > 0)) continue;
    const ratio = Math.min(1, k.hp / before.maxHp);
    k.xp += x; if (mine) k.trust = Math.min(100, k.trust + 2);
    if (won && mine) k.wins = Math.min(9999, (k.wins || 0) + 1);
    while (k.level < 100 && k.xp >= xpToNext(k.level)) { k.xp -= xpToNext(k.level); k.level++; }
    const up = k.level > lv0, now = kinStats(k); if (k.hp > 0 || up && mine) k.hp = Math.min(now.maxHp, Math.max(1, Math.round(now.maxHp * (up ? Math.max(ratio, 0.5) : ratio))));
    if (up) setTimeout(() => { UI.toast(t('levelUp', { kin: kinName(k), lv: k.level }) + ' ' + t('statUp', { hp: now.maxHp - before.maxHp, atk: pct(now.atk, before.atk), def: pct(now.def, before.def) }), 3000); if (mine && comp && comp.kin === k) levelFx(); }, mine ? 900 : 2200);
    else if (mine && won && k.wins <= WIN_MAX) setTimeout(() => UI.toast(t('winUp', { kin: kinName(k), n: k.wins }), 1800), 1200);
  }
  const [px, py] = screenPos(comp.pos, 1.4); UI.floatText(px, py, '+' + n + ' XP', false, '#8fffcf');
  UI.renderParty(state); save();
  checkGrowth(lead);
}
// a battle is won when the wild Kin is calmed or driven off, bond or no bond; each one pays once
function wonFight(w) {
  if (w.paid || !comp) return; w.paid = true;
  gainXP(Math.round((10 + w.level * 4) * (w.elite ? 1.6 : 1) * (w.alpha ? 3 : 1) * (1 + Math.max(0, Math.min(8, w.level - comp.kin.level)) * 0.1)), true);   // a stronger foe teaches more
}
const pct = (a, b) => Math.max(1, Math.round((a / b - 1) * 100));
function levelFx() {   // light rises round the Kin that grew
  const g = V(comp.pos.x, height(comp.pos.x, comp.pos.z), comp.pos.z);
  ringFx(comp.pos, 2.6, '#ffe08a', 0.8); ringFx(comp.pos, 1.6, '#ffffff', 0.55); FX.rise(g, '#ffe08a'); burstFx(g.clone().setY(g.y + 0.8), '#ffe9a8', 16, 0.1);
  comp.mood = { k: 'cheer', t: 1.3 }; SFX.play('bond'); SFX.kin(comp.kin.species, 2, 0.8, 0.2);
}

// ---------- Awakening ----------
function checkGrowth(k) {
  const st = awakenState(k, state.shards);
  if (!st || k.awakeAsked === k.level + ':' + k.trust + ':' + state.shards) return;
  k.awakeAsked = k.level + ':' + k.trust + ':' + state.shards;
  if (st === 'shards') { setTimeout(() => UI.toast(t('awakenNeedShards', { kin: kinName(k), n: nextAwaken(k).shards }), 3000), 2000); return; }
  setTimeout(async () => {
    if (phase !== 'play' || UI.isBusy() || (engaged && engaged.state === 'aggro')) { k.awakeAsked = null; return; }
    await askAwaken(k);
  }, 2200);
}
async function askAwaken(k) {
  if (awakenState(k, state.shards) !== 'ok') return;
  const name = kinName(k), lin = TYPES[SPECIES[k.species].type][getLang()], primal = TYPES[SPECIES[k.species].type].primal;
  if (!kinStage(k)) {
    await UI.say('', [t('awakenAsk', { kin: name, primal })]);
    const ans = await UI.say('', [t('awakenPathQ', { kin: name })], [t('calmPath'), t('furyPath'), t('notYet')]);
    if (ans === 0) return awaken(k, 'calm');
    if (ans === 1) return awaken(k, 'fury');
  } else {
    const ans = await UI.say('', [t('awakenAsk2', { kin: name, primal })], [t('awakenYes'), t('notYet')]);
    if (ans === 0) return awaken(k, k.path);
  }
  UI.toast(t('awakenLater'), 2600);
}
async function awaken(k, path) {
  const req = nextAwaken(k); if (!req || awakenState(k, state.shards) !== 'ok') return;
  const before = kinName(k), ratio = k.hp / maxHp(k);
  const isComp = comp && comp.kin === k;
  phase = 'cutscene';
  if (isComp) {
    const p = V(comp.pos.x, height(comp.pos.x, comp.pos.z) + 0.7, comp.pos.z), col = path === 'calm' ? '#bfefff' : '#ff6a3a';
    for (let i = 0; i < 4; i++) setTimeout(() => { ringFx(comp.pos, 2.5 + i, col, 0.6); burstFx(p, TYPES[SPECIES[k.species].type].color, 16, 0.1); }, i * 320);
    const o = comp.obj; let tt = 0;
    const cp = comp.pos.clone();
    $('bars').classList.add('on');
    camShot = { fp: at(cp.x + 3, 1.2, cp.z + 3), fl: at(cp.x, 0.6, cp.z), tp: at(cp.x - 3, 2.2, cp.z + 2), tl: at(cp.x, 0.8, cp.z), dur: 1.6, t: 0, res: null };
    const t0 = performance.now();
    await new Promise(res => { const iv = setInterval(() => { tt = (performance.now() - t0) / 1000; o.visible = Math.floor(tt * 10) % 2 === 0; o.rotation.y += 0.4; if (tt > 1.5) { clearInterval(iv); o.visible = true; res(); } }, 50); });
  }
  state.shards -= req.shards; SFX.play('awaken');
  k.stage = kinStage(k) + 1; k.path = path;
  state.choices[path] = (state.choices[path] || 0) + 1; // the Primals remember how you awaken your Kin
  k.hp = Math.round(maxHp(k) * Math.max(ratio, 0.6));
  k.awakeAsked = null;
  camShot = null; $('bars').classList.remove('on');
  if (isComp) { const pos = comp.pos.clone(); spawnCompanion(); comp.pos.copy(pos); place(comp, 1); ringFx(comp.pos, 5, '#ffd36e', 0.8); shake = 0.35; }
  phase = 'play';
  UI.renderParty(state); if (isComp) UI.renderMoves(k);
  const moves = kinMoves(k), newMove = MOVES[k.stage === 1 ? moves[0] : moves[3]][getLang()];
  UI.toast(t('awakened', { kin: before, next: kinName(k) }), 2800);
  await UI.say('', [t(path === 'calm' ? 'calmDesc' : 'furyDesc', { kin: kinName(k) }), t('grewMove', { kin: kinName(k), move: newMove })]);
  save();
}

// ---------- Echoes ----------
let echoCd = 0;
const ECHO_CD = 18;
function echoKin() {
  const i = state.echo >= 0 && state.echo !== state.active && state.party[state.echo] ? state.echo : state.party.findIndex((k, j) => j !== state.active && !k.job);
  return i >= 0 ? state.party[i] : null;
}
function callEcho() {
  const k = echoKin();
  if (!k) { UI.toast(t('noEcho')); return; }
  if (echoCd > 0) return;
  const target = engaged && engaged.state !== 'flee' ? engaged : null;
  if (!target) { UI.toast(t('echoNoTarget')); return; }
  echoCd = ECHO_CD; k.trust = Math.min(100, k.trust + 1);
  const mv = MOVES[kinMoves(k)[3]], st = kinStats(k);
  const obj = buildKin(k.species, { scale: kinScale(k) * 1.15, stage: kinStage(k), path: k.path, echo: true }); scene.add(obj);
  const side = V(player.pos.x - target.pos.x, 0, player.pos.z - target.pos.z).normalize();
  const pos = V(target.pos.x + side.z * 2.2, 0, target.pos.z - side.x * 2.2);
  obj.position.set(pos.x, height(pos.x, pos.z), pos.z); obj.rotation.y = Math.atan2(target.pos.x - pos.x, target.pos.z - pos.z);
  UI.toast(t('echoCalled', { kin: kinName(k) }));
  ringFx(pos, 1.5, TYPES[mv.type].color, 0.5);
  let tt = 0;
  effects.push({ m: obj, t: 0, dur: 1.6, up: (kk, dt) => {
    tt += dt; obj.userData.anim(dt, 0, tt > 0.5 && tt < 0.8 ? 1 : 0);
    if (tt > 0.55 && !obj.userData.hit) {
      obj.userData.hit = true;
      ringFx(target.pos, mv.range + 0.5, TYPES[mv.type].color, 0.6); burstFx(V(target.pos.x, height(target.pos.x, target.pos.z) + 0.6, target.pos.z), TYPES[mv.type].color, 18, 0.12);
      for (const w of wilds) if (flat(w.pos, target.pos) <= mv.range + 0.6) hitWild(w, (mv.kind === 'area' ? mv.power : 30) * 1.1, mv.type, st.atk);
      shake = 0.2;
    }
    obj.traverse(o => { if (o.material && o.material.transparent) o.material.opacity = 0.45 * (1 - Math.max(0, kk - 0.6) / 0.4); });
  } });
}

// ---------- Primal Shards ----------
const shardObjs = [];
function spawnShards() {
  shardObjs.forEach(o => scene.remove(o.m)); shardObjs.length = 0;
  return;   // Primal Shards are no longer lying around: they are found in chests and guarded vaults
  const taken = state.flags.shardsTaken || [];
  PLACES.shards.forEach((p, i) => {
    if (taken.includes(i)) return;
    const m = new THREE.Group();
    const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), toon('#e8f6ff', 0x9fd8ff, 1.4)); c.scale.y = 1.8; m.add(c);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.03, 6, 24), toon('#ffffff', 0xbfe8ff, 1.2)); ring.rotation.x = Math.PI / 2; ring.position.y = -0.3; m.add(ring);
    m.position.set(p.x, height(p.x, p.z) + 1, p.z); scene.add(m); shardObjs.push({ m, i, p });
  });
}
function updateShards(dt) {
  for (const o of shardObjs.slice()) {
    o.m.rotation.y += dt * 1.5; o.m.position.y = height(o.p.x, o.p.z) + 1 + Math.sin(elapsed * 2 + o.i) * 0.15;
    if (flat(o.p, player.pos) < 1.6) {
      (state.flags.shardsTaken = state.flags.shardsTaken || []).push(o.i);
      scene.remove(o.m); shardObjs.splice(shardObjs.indexOf(o), 1);
      addShards(1);
    }
  }
}
function addShards(n) {
  state.shards = (state.shards || 0) + n; SFX.play('shard');
  UI.toast(t('shardGot', { n: state.shards }), 2200);
  UI.renderParty(state);
  if (comp) checkGrowth(comp.kin);
  save();
}

const ELITE_S = 1.3, bodyS = w => (w.elite ? ELITE_S : 1);
function clearTelegraph(w) { w.leanX = 0; w.obj.scale.setScalar(bodyS(w)); if (w.telegraph) { scene.remove(w.telegraph); w.telegraph = null; } if (w.warn) w.warn.visible = false; }
const WARN_MAT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.beginPath(); g.moveTo(32, 4); g.lineTo(60, 58); g.lineTo(4, 58); g.closePath(); g.fill();
  g.fillStyle = '#2a1018'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('!', 32, 54);
  return new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }); })();

function wildAI(w, dt) {
  if (w.state === 'tame') return;   // taming.update moves it
  w.speed = 0;
  for (const k in w.cds) w.cds[k] -= dt;
  if (w.guardT > 0) w.guardT -= dt;
  if (w.fadeT > 0) {
    w.fadeT -= dt;
    if (w.down) {   // knocked out: thrown back, crashes onto its side, lies still, then fades away
      const d = w.down; d.t += dt; const k = Math.min(1, d.t / 0.45);
      if (d.t < 0.45) w.pos.addScaledVector(d.dir, (1 - k) * 9 * dt);
      w.obj.rotation.z = d.spin * Math.min(1.45, k * 1.6); w.speed = 0;
      w.obj.position.y += Math.sin(Math.min(1, d.t / 0.45) * Math.PI) * 0.9;
      if (d.t > 0.45 && !d.landed) { d.landed = true; shake = Math.max(shake, 0.25); burstFx(V(w.pos.x, height(w.pos.x, w.pos.z) + 0.2, w.pos.z), '#d8c8a8', 10, 0.1); }
      w.obj.scale.setScalar(w.fadeT < 0.8 ? Math.max(0.01, w.fadeT / 0.8) * bodyS(w) : bodyS(w));
      if (w.fadeT <= 0) removeWild(w);
      return;
    }
    const away = V(w.pos.x - player.pos.x, 0, w.pos.z - player.pos.z).normalize();
    w.pos.addScaledVector(away, w.spd * dt); w.yaw = Math.atan2(away.x, away.z); w.speed = w.spd;
    w.obj.scale.setScalar(Math.max(0.01, w.fadeT / 1.4));
    if (w.fadeT <= 0) removeWild(w);
    return;
  }
  if (w.stunT > 0 && w.state === 'aggro') { w.stunT -= dt; w.nextAtk = Math.max(w.nextAtk || 0, 0.5); return; }
  if (w.state === 'calm') {
    if (!w.story && flat(w.pos, player.pos) > 26) { w.state = 'wander'; w.hp = w.maxHp; if (engaged === w) engaged = null; return; }
    w.obj.rotation.z = Math.sin(performance.now() / 300) * 0.05;
    if (Math.random() < dt * 2) burstFx(V(w.pos.x, height(w.pos.x, w.pos.z) + 1.1, w.pos.z), '#9ff0ff', 1, 0.05);
    return;
  }
  w.obj.rotation.z = 0;
  if (w.state === 'wander') {
    const z = w.zone;
    if (!w.wanderTo || flat(w.pos, w.wanderTo) < 0.6) {
      const cx = z ? z.x : w.pos.x, cz = z ? z.z : w.pos.z, r = z ? z.r : 3;
      const a = rand(0, 6.28), d = rand(0, r);
      w.wanderTo = V(cx + Math.cos(a) * d, 0, cz + Math.sin(a) * d); w.pause = rand(0.5, 3.5) * (Math.random() < 0.3 ? 2 : 1); w.trot = Math.random() < 0.25; w.stuckT = 0; w.nav = null;
    }
    if (w.pause > 0) { w.pause -= dt; } else {
      const wp = steer(w.nav || (w.nav = {}), w.pos.x, w.pos.z, w.wanderTo.x, w.wanderTo.z, dt);
      const hd = Math.atan2(wp.x - w.pos.x, wp.z - w.pos.z), shy = w.passive && flat(w.pos, player.pos) < 6;
      w.yaw = turnTo(w.yaw, hd, dt * (shy ? 7 : 2.8)); const off = Math.cos(w.yaw - hd), near = Math.min(1, flat(w.pos, w.wanderTo) / 1.4 + 0.25);   // it turns first, then walks where it looks, and slows down before it stops
      ease1(w, w.spd * (shy ? 0.85 : w.trot ? 0.6 : 0.32) * Math.max(0.12, off) * near, dt, 2.5, 4); w.stuckT = (w.stuckT || 0) + dt; if (w.stuckT > 12) { w.stuckT = 0; w.wanderTo = null; }
    }
    if (w.pause > 0) ease1(w, 0, dt, 5, 5);
    w.pos.x += Math.sin(w.yaw) * w.vs * dt; w.pos.z += Math.cos(w.yaw) * w.vs * dt; w.speed = w.vs;
    const range = w.aggroRange || (w.story ? 9 : w.alpha ? 9.5 : 6.5), pd = flat(w.pos, player.pos), sneak = player.sneak && !w.story; if (w.shyT > 0) w.shyT -= dt;
    if (sneak && pd < 13 && !w.passive) {   // it only notices you in front of it, and not at once
      const ahead = Math.cos(Math.atan2(player.pos.x - w.pos.x, player.pos.z - w.pos.z) - w.yaw), sees = pd < (ahead > 0.25 ? range : ahead > -0.35 ? 2.2 + bodyR(w) : 0) * (player.speed > 0.2 ? 1 : 0.7);
      w.notice = Math.max(0, Math.min(1, (w.notice || 0) + (sees ? dt / 1.3 : -dt / 2.2))); eyeOver(w, w.notice > 0.02 ? (w.notice > 0.6 ? 0xff3030 : 0xffd040) : 0);
      if (w.notice >= 1 && comp && !engaged && !taming.on) { eyeOver(w, 0); w.notice = 0; player.sneak = false; engage(w); }
    } else { if (w.notice) { w.notice = 0; eyeOver(w, 0); }
      if (comp && !engaged && !taming.on && phase === 'play' && !w.passive && !(w.shyT > 0) && !(player.jy > 2.5) && pd < range) engage(w); }
    if (w.passive && flat(w.pos, player.pos) < 5) { const away = V(w.pos.x - player.pos.x, 0, w.pos.z - player.pos.z).normalize(); w.wanderTo = V(w.pos.x + away.x * 5, 0, w.pos.z + away.z * 5); w.pause = 0; }
    return;
  }
  // aggro
  if (!comp) return;
  if (flat(w.pos, player.pos) > 26) { w.state = 'wander'; w.hp = w.maxHp; clearTelegraph(w); w.wind = null; if (engaged === w) engaged = null; return; }
  const foe = w.wind && w.wind.atPlayer ? player.pos : comp.pos;   // some attacks go for the hero instead of the Kin
  const toC = V(foe.x - w.pos.x, 0, foe.z - w.pos.z); const dist = toC.length(); toC.normalize();
  if (w.action) { // enemy dash
    w.action.t -= dt; w.pos.addScaledVector(w.action.dir, 16 * dt); w.speed = 12;
    if (!w.action.hit && flat(w.pos, comp.pos) < 1.4 + wide(w) + wide(comp)) { w.action.hit = true; hurtComp(w.action.mv.power, w.action.mv.type, w); }
    else if (!w.action.hit && flat(w.pos, player.pos) < 1.2 + wide(w)) { w.action.hit = true; hurtPlayer(w.action.mv.power, w); }   // charging through the hero hurts too
    if (w.action.t <= 0) w.action = null;
    return;
  }
  if (w.wind) {
    w.wind.t -= dt;
    if (!w.wind.side) w.wind.side = w.side = -(w.side || 1); w.vs = 0;
    if (w.telegraph) { const k = 1 - w.wind.t / w.wind.dur; w.telegraph.material.opacity = 0.18 + k * 0.2; if (w.telegraph.userData.fill) w.telegraph.userData.fill.scale.setScalar(Math.max(0.01, k)); }
    if (!w.warn) { w.warn = new THREE.Sprite(WARN_MAT.clone()); w.warn.scale.set(0.55, 0.55, 1); scene.add(w.warn); }
    w.warn.visible = true; w.warn.position.set(w.pos.x, height(w.pos.x, w.pos.z) + 2.1 * (w.boss ? 2 : Math.max(0.8, w.size || 1)) + Math.sin(elapsed * 20) * 0.05, w.pos.z);
    w.warn.material.color.set(w.wind.t < 0.25 ? 0xff3030 : 0xffd040);
    if (w.wind.mv.kind !== 'area') w.yaw = Math.atan2(toC.x, toC.z);
    if (w.wind.t <= 0) {
      const mv = w.wind.mv; w.side = -w.wind.side; startAtk(w, mv.kind, 0.001, { melee: 0.5, dash: 0.6, proj: 0.45, area: 0.6 }[mv.kind] || 0.4, 0.001); w.lunge = { t: 0, dur: mv.kind === 'area' ? 0.35 : 0.28, kind: mv.kind };
      if (mv.kind === 'melee') { FX.slash(mv.type, V(w.pos.x, height(w.pos.x, w.pos.z), w.pos.z), toC); if (w.wind.atPlayer) { if (flat(w.pos, player.pos) <= mv.range + 0.6 + wide(w)) hurtPlayer(mv.power, w); } else if (flat(w.pos, comp.pos) <= mv.range + 0.7 + wide(w) + wide(comp)) hurtComp(mv.power, mv.type, w); else if (flat(w.pos, player.pos) <= mv.range + 0.5) hurtPlayer(mv.power, w); burstFx(V(w.pos.x + toC.x, height(w.pos.x, w.pos.z) + 0.5, w.pos.z + toC.z), TYPES[mv.type].color, 5); }
      else if (mv.kind === 'area') { const c = w.wind.center || w.pos; ringFx(c, mv.range, TYPES[mv.type].color, 0.45); FX.area(mv.type, V(c.x, height(c.x, c.z), c.z), mv.range); SFX.play('slam'); if (flat(c, comp.pos) <= mv.range + 0.3) hurtComp(mv.power, mv.type, w); if (flat(c, player.pos) <= mv.range + 0.3) hurtPlayer(mv.power, w); if (w.boss) shake = 0.3; }
      else if (mv.kind === 'proj') {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), toon(TYPES[mv.type].color, 0xff3355, 0.8));
        const start = V(w.pos.x, height(w.pos.x, w.pos.z) + 0.7, w.pos.z); m.position.copy(start); scene.add(m);
        projectiles.push({ m, pos: start, vel: toC.clone().multiplyScalar(13), ally: false, mv, src: w, life: mv.range / 13 });
      } else if (mv.kind === 'dash') { w.action = { t: 0.4, dir: toC.clone(), mv, hit: false }; }
      else if (mv.kind === 'guard') { w.guardT = 3; ringFx(w.pos, 1.5, '#d9c9a0'); }
      else if (mv.kind === 'heal') { w.hp = Math.max(w.hp, Math.min(w.maxHp * 0.6, w.hp + w.maxHp * 0.15)); ringFx(w.pos, 1.5, '#8fffcf'); FX.rise(V(w.pos.x, height(w.pos.x, w.pos.z), w.pos.z)); }
      clearTelegraph(w); w.wind = null;
    }
    if (!w.wind && w.warn) w.warn.visible = false;
    return;
  }
  if (w.sideT > 0) { w.sideT -= dt; w.pos.addScaledVector(w.sideDir, 9 * dt); w.speed = 8; return; }
  // movement: keep fighting distance, circle a bit
  const want = 2.2 + wide(w) + wide(comp);
  if (dist > want + 0.4) { const wp = steer(w.nav || (w.nav = {}), w.pos.x, w.pos.z, comp.pos.x, comp.pos.z, dt); const dv = V(wp.x - w.pos.x, 0, wp.z - w.pos.z).normalize(); ease1(w, w.spd * 0.75 * Math.min(1, (dist - want) / 1.2 + 0.2), dt, 6, 8); w.pos.addScaledVector(dv, w.vs * dt); w.speed = w.vs; }
  else { const side = V(-toC.z, 0, toC.x); if ((w.circT = (w.circT || 0) - dt) <= 0) { w.circT = rand(0.8, 2.4); w.circ = Math.random() < 0.3 ? 0 : Math.random() < 0.5 ? 1 : -1; } w.vc = (w.vc || 0) + (w.circ * w.spd * 0.28 - (w.vc || 0)) * Math.min(1, dt * 4); ease1(w, 0, dt); w.pos.addScaledVector(side, w.vc * dt); w.speed = Math.abs(w.vc); }
  w.yaw = Math.atan2(toC.x, toC.z);
  w.nextAtk -= dt;
  if (w.nextAtk <= 0) {
    let list = SPECIES[w.species].moves.slice();
    if (w.boss && !w.phase2) list = list.filter(m => m !== 'forestWrath');
    if (w.hollow) list = ['hollowClaw', 'hollowPulse', ...list.slice(1, 2)];
    list = list.filter(m => (w.cds[m] || 0) <= 0);
    if (dist > 4 + wide(w) + wide(comp)) list = list.filter(m => ['proj', 'dash'].includes(MOVES[m].kind)).concat(list.filter(m => MOVES[m].kind === 'guard'));
    if (!list.length) list = [SPECIES[w.species].moves[0]];
    const id = list[Math.floor(Math.random() * list.length)], mv0 = MOVES[id], mv = w.size > 1.2 && mv0.kind === 'area' ? { ...mv0, range: mv0.range * Math.min(1.7, w.size ** 0.6) } : mv0;
    w.cds[id] = mv.cd * 1.3;
    const dur = { melee: 0.7, proj: 0.6, area: 1.2, dash: 0.75, guard: 0.2, heal: 0.3 }[mv.kind];
    const fast = (w.enraged ? 0.85 : 1) * (w.phase2 ? 0.8 : 1);
    w.wind = { mv, t: dur * fast, dur: dur * fast, atPlayer: (mv.kind === 'melee' || mv.kind === 'proj' || mv.kind === 'dash') && flat(w.pos, player.pos) < 9 && Math.random() < 0.3 };
    if (w.boss && id === 'rootSnare') w.wind.center = comp.pos.clone();       // roots burst under your Kin
    if (mv.kind === 'area' || mv.kind === 'melee' || mv.kind === 'dash') {
      const r = mv.kind === 'area' ? mv.range : 1.4 * Math.max(1, Math.min(1.8, w.size || 1));
      const tg = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: 0xff3040, transparent: true, opacity: 0.25, depthWrite: false }));
      tg.rotation.x = -Math.PI / 2;
      const c = mv.kind === 'area' ? (w.wind.center || w.pos) : V(w.pos.x + toC.x * (1.6 + wide(w)), 0, w.pos.z + toC.z * (1.6 + wide(w)));
      tg.position.set(c.x, height(c.x, c.z) + 0.12, c.z); scene.add(tg); w.telegraph = tg;
      const edge = new THREE.Mesh(new THREE.RingGeometry(r * 0.92, r, 40), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
      tg.add(edge); edge.position.z = 0.01;
      const fill = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshBasicMaterial({ color: 0xff2030, transparent: true, opacity: 0.45, depthWrite: false }));
      tg.add(fill); fill.position.z = 0.02; fill.scale.setScalar(0.01); tg.userData.fill = fill;
    }
    w.nextAtk = (w.boss ? (w.phase2 ? 0.9 : 1.3) : w.hollow ? 1.3 : 1.7) * (w.enraged ? 0.8 : 1) + rand(0, w.boss ? 0.6 : 1.2);
  }
}

function updateProjectiles(dt) {
  projectiles = projectiles.filter(p => {
    p.pos.addScaledVector(p.vel, dt); p.life -= dt;
    p.pos.y = height(p.pos.x, p.pos.z) + 0.7; p.m.position.copy(p.pos);
    if (!p.rib) { const L = FX.lookOf(p.mv.type); p.rib = FX.ribbon(L.core, L.edge, 0.5); } p.rib.push(p.pos);
    p.trailT = (p.trailT || 0) - dt;
    if (p.trailT <= 0) { p.trailT = 0.025; FX.trail(p.mv.type, p.pos); }
    let hit = false;
    if (p.ally) for (const w of wilds) if (w.state === 'aggro' && !w.boss && !p.seen && flat(w.pos, p.pos) < 3.5) { p.seen = true; if (Math.random() < 0.25) { const d = V(-p.vel.z, 0, p.vel.x).normalize().multiplyScalar(Math.random() < 0.5 ? 1 : -1); w.sideT = 0.25; w.sideDir = d; } }
    if (p.ally) { for (const w of wilds) if (w.state !== 'flee' && w.fadeT <= 0 && flat(w.pos, p.pos) < 1.0) { hitWild(w, p.mv.power, p.mv.type); hit = true; break; } }
    else if (comp && flat(comp.pos, p.pos) < 0.9) { hurtComp(p.mv.power, p.mv.type, p.src); hit = true; }
    else if (!p.ally && flat(player.pos, p.pos) < 0.8) { hurtPlayer(p.mv.power, p.src); hit = true; }
    if (hit || p.life <= 0) { scene.remove(p.m); p.rib.done = true; return false; }
    return true;
  });
}

// ---------- companion ----------
// ---------- riding: a strong partner (level 12+) carries you; fire Kin cross lava, tide Kin swim ----------
let riding = false;
// the hero swims in any water; only the far edge of the map turns you back (depth below the water line, metres)
function heroWater(x, z) { return WATER_Y - height(x, z) > -0.2 && !riding && !inLava(x, z); }
function rideCanCross(x, z) {
  if (!riding || !comp) return false; const ty = SPECIES[comp.kin.species].type, h = height(x, z);
  return (ty === 'tide' && h > WATER_Y - 6) || (ty === 'forge' && inAshveil(z) && h > WATER_Y + 0.15);
}
function toggleRide() {
  if (!comp || phase !== 'play') return;
  if (riding) { riding = false; player.obj.userData.pose = null; player.obj.userData.straddle = 0; player.obj.position.y = 0; if (comp.rideS) { comp.obj.scale.setScalar(comp.rideS); comp.rideS = 0; comp.rideCfg = null; } player.obj.rotation.x = 0; holdW = 0; player.obj.userData.rideHold = null; if (comp && comp.obj) comp.obj.userData.rideHold = null; UI.toast(t('rideOff'), 1200); return; }
  if (engaged) return UI.toast(t('rideFight'), 1600);
  if (comp.kin.level < 12) return UI.toast(t('rideLevel', { kin: SPECIES[comp.kin.species].name }), 2200);
  riding = true; player.obj.userData.pose = 'sit'; player.obj.userData.straddle = 0.45; player.seatY = player.obj.position.y || 0.001; player.rideT = 0; SFX.play('bond'); SFX.kin(comp.kin.species, 1, 0.8, 0.3); UI.toast(t('rideOn', { kin: SPECIES[comp.kin.species].name }), 1800);   // the seat eases up from the ground: a small hop on
}
const _ray = new THREE.Raycaster();
// how each creature carries you: tall two-legged Kin on their shoulders, four-legged ones on the back, serpents behind the head, winged ones in the air
const RIDE_STYLE = { kharnling: 'shoulders', kharnox: 'shoulders', fawnroot: 'shoulders', mossgrim: 'shoulders', thornling: 'shoulders', solvyrm: 'serpent', umbrisk: 'fly', ashwisp: 'fly',
  vaelynx: 'back', gloamkit: 'back', magmaw: 'back', thalossk: 'back', quartzback: 'back', geyserpup: 'back' };
// hands: the hero holds the mount; a two-legged mount holds the rider's legs
let holdW = 0;
const _gl = V(0, 0, 0), _gr = V(0, 0, 0), _lc = V(0, 0, 0), _lf = V(0, 0, 0);
function rideHolds(cfg, fx, fz, dt) {
  holdW = Math.min(1, holdW + dt * 2.5);
  if (!player.obj.userData.rideHold) player.obj.userData.rideHold = () => {
    if (!riding || !comp || !comp.rideCfg) return;
    const cfg = comp.rideCfg, fx = Math.sin(player.yaw), fz = Math.cos(player.yaw), rx = fz, rz = -fx;   // forward and the rider's right
    const y = comp.obj.position.y + (player.gripRel ?? player.backRel ?? 1), ga = player.gripA || 0.4, sp = cfg.style === 'shoulders' ? 0.16 : 0.24;
    _gl.set(player.pos.x + fx * ga - rx * sp, y + 0.06, player.pos.z + fz * ga - rz * sp); _gr.set(player.pos.x + fx * ga + rx * sp, y + 0.06, player.pos.z + fz * ga + rz * sp);
    reachArms(player.obj, { L: _gl, R: _gr }, holdW * 0.9);
  };
  if (cfg.style === 'shoulders' && hasArms(comp.obj) && !comp.obj.userData.rideHold) comp.obj.userData.rideHold = () => {
    if (!riding) return; const out = {};
    for (const s of ['L', 'R']) {   // grab the rider's shin, halfway between knee and foot
      const c = player.obj.getObjectByName(s + '_Calf'), f = player.obj.getObjectByName(s + '_Foot'); if (!c || !f) continue;
      c.getWorldPosition(_lc); f.getWorldPosition(_lf); out[s] = _lc.clone().lerp(_lf, 0.45);
    }
    reachArms(comp.obj, out, holdW);
  };
}
function rideConfig(c) {
  const o = c.obj, ry = o.rotation.y; o.rotation.y = 0; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o, true); o.rotation.y = ry; o.updateMatrixWorld(true);
  const h = b.max.y - b.min.y, len = b.max.z - b.min.z, wid = b.max.x - b.min.x;   // real size before it grows
  const style = RIDE_STYLE[c.kin.species] || (h > len * 1.25 ? 'shoulders' : 'back');
  const fit = { shoulders: Math.max(1.95 / h, 1), back: Math.max(1.05 / h, 1.7 / len, 1), serpent: Math.max(1.2 / h, 1), fly: Math.max(1.6 / Math.max(len, wid), 1) }[style];
  const k = THREE.MathUtils.clamp(fit, 1, 2.4);
  return { style, k, off: { shoulders: -0.12 * len, back: -0.08 * len, serpent: 0.12 * len, fly: -0.05 * len }[style],
    lean: { shoulders: -0.04, back: 0.14, serpent: 0.08, fly: 0.2 }[style], spread: { shoulders: 0.55, back: 0.85, serpent: 0.8, fly: 0.75 }[style], fly: style === 'fly' ? 1.1 : 0 };
}
function updateComp(dt) {
  if (!comp) return;
  if (riding) {   // the Kin walks right under the hero
    if (engaged) { riding = false; player.obj.userData.pose = null; player.obj.userData.straddle = 0; if (comp.rideS) { comp.obj.scale.setScalar(comp.rideS); comp.rideS = 0; comp.rideCfg = null; } player.obj.rotation.x = 0; holdW = 0; player.obj.userData.rideHold = null; if (comp && comp.obj) comp.obj.userData.rideHold = null; } else {
      const cfg = comp.rideCfg || (comp.rideCfg = rideConfig(comp)), fx = Math.sin(player.yaw), fz = Math.cos(player.yaw);
      // the hero sits at the creature's seat; the creature's body sits under them, forward or back as its shape needs
      comp.pos.set(player.pos.x - fx * cfg.off * cfg.k, 0, player.pos.z - fz * cfg.off * cfg.k); comp.yaw = player.yaw; comp.speed = player.speed;
      if (!comp.rideS) comp.rideS = comp.obj.scale.x; const want = comp.rideS * cfg.k; comp.obj.scale.setScalar(comp.obj.scale.x + (want - comp.obj.scale.x) * Math.min(1, dt * 4));   // a mount grows to carry you
      place(comp, dt); comp.obj.userData.anim && comp.obj.userData.anim(dt, player.speed, 0);
      if (cfg.fly) comp.obj.position.y += cfg.fly + Math.sin(elapsed * 2.2) * 0.12;   // winged Kin carry you through the air
      if (!(player.rideT > 0)) {   // a few times a second: measure the creature's real back under the hero, and how wide it is there
        player.rideT = 0.2; comp.obj.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(comp.obj), top = b.max.y + 1, hits = [];
        // shoulder rides sit on the shoulders, either side of the head (the head ends up between the rider's knees); other rides on the middle of the back
        const sw = cfg.style === 'shoulders' ? Math.min(b.max.x - b.min.x, b.max.z - b.min.z) * 0.28 : 0, rx = fz, rz = -fx;
        const probes = sw ? [[sw, 0], [-sw, 0], [sw, -0.15], [-sw, -0.15]] : [[0, 0], [0, -0.2], [0, 0.2]];
        for (const [sd, o] of probes) { _ray.set(V(player.pos.x + rx * sd + fx * o, top, player.pos.z + rz * sd + fz * o), V(0, -1, 0)); const h = _ray.intersectObject(comp.obj, true)[0]; if (h) hits.push(h.point.y); }
        player.backRel = (hits.length ? Math.max(...hits) : b.min.y + (b.max.y - b.min.y) * 0.7) - comp.obj.position.y;
        // where the hero's hands hold on: the creature's body a little ahead of the seat (its head for shoulder rides)
        const ga = cfg.style === 'shoulders' ? 0.18 : 0.45; _ray.set(V(player.pos.x + fx * ga, top, player.pos.z + fz * ga), V(0, -1, 0));
        const gh = _ray.intersectObject(comp.obj, true)[0]; player.gripRel = (gh ? gh.point.y : player.backRel + comp.obj.position.y + 0.1) - comp.obj.position.y; player.gripA = ga;
        const w = Math.min(b.max.x - b.min.x, b.max.z - b.min.z) * 0.5;
        player.obj.userData.straddle = THREE.MathUtils.clamp(Math.atan2(w * cfg.spread + 0.1, 0.45), 0.3, 1.1);
      }
      player.rideT -= dt;
      rideHolds(cfg, fx, fz, dt);
      const pel = player.obj.userData.pelvisY ? player.obj.userData.pelvisY() : 0.5, seatW = comp.obj.position.y + player.backRel - Math.max(0.3, pel - 0.1);
      player.seatY = player.seatY ? player.seatY + (seatW - player.seatY) * Math.min(1, dt * 12) : seatW;
      player.obj.position.y = player.seatY;
      player.obj.updateMatrixWorld(true);   // now that the hero sits at the right height, the hands can hold on
      if (player.obj.userData.rideHold) player.obj.userData.rideHold();
      if (comp.obj.userData.rideHold) { player.obj.updateMatrixWorld(true); comp.obj.userData.rideHold(); }
      player.obj.rotation.x += (cfg.lean + Math.min(0.1, player.speed * 0.012) - player.obj.rotation.x) * Math.min(1, dt * 5);   // lean into the ride
      return;
    }
  }
  for (const k in comp.cds) comp.cds[k] -= dt;
  comp.guardT -= dt; comp.invT -= dt; comp.backT -= dt; comp.dodgeCd -= dt; comp.atkAnim = Math.max(0, comp.atkAnim - dt * 4);
  comp.speed = 0;
  const spd = kinStats(comp.kin).spd;
  if (comp.dodgeT > 0) {
    comp.dodgeT -= dt; comp.pos.addScaledVector(comp.dodgeDir, 15 * dt); comp.speed = 10;
  } else if (comp.action) {
    const a = comp.action; if (a.wait > 0) a.wait -= dt; else a.t -= dt;
    if (a.kind === 'melee') {
      if (a.target && flat(comp.pos, a.target.pos) > a.mv.range * 0.7 + wide(a.target) + wide(comp)) { comp.pos.addScaledVector(a.dir, 20 * dt); comp.speed = 10; }
      if (a.t <= 0) { if (a.target && flat(comp.pos, a.target.pos) <= a.mv.range + 0.8 + wide(a.target) + wide(comp)) hitWild(a.target, a.mv.power, a.mv.type); comp.action = null; }
    } else if (a.kind === 'dash' && a.wait > 0) { comp.speed = 0;
    } else if (a.kind === 'dash') {
      comp.pos.addScaledVector(a.dir, 20 * dt); comp.speed = 12;
      if (Math.random() < 0.5) burstFx(V(comp.pos.x, height(comp.pos.x, comp.pos.z) + 0.15, comp.pos.z), '#d8c8a8', 1, 0.07);
      if (!a.hit) for (const w of wilds) if (flat(w.pos, comp.pos) < 1.5 + wide(w) + wide(comp) && w.state !== 'flee') { hitWild(w, a.mv.power, a.mv.type); a.hit = true; break; }
      if (a.t <= 0) comp.action = null;
    } else comp.action = null;
  } else {
    let goal, stop;
    if (engaged && engaged.state === 'aggro' && comp.backT <= 0) {
      const toW = V(engaged.pos.x - player.pos.x, 0, engaged.pos.z - player.pos.z).normalize();
      const gap = 2.6 + wide(engaged) + wide(comp); goal = V(engaged.pos.x - toW.x * gap, 0, engaged.pos.z - toW.z * gap); stop = 0.5;
      comp.yaw = Math.atan2(engaged.pos.x - comp.pos.x, engaged.pos.z - comp.pos.z);
    } else {
      const back = V(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
      const side = 1.9 + wide(comp);   // beside the hero
      goal = player.pos.clone().addScaledVector(back, 0.5).add(V(Math.cos(player.yaw) * side, 0, -Math.sin(player.yaw) * side)); stop = comp.vs > 0.5 ? 0.5 : 1.1;
      if (comp.fetch) { goal = V(comp.fetch.o.p.x, 0, comp.fetch.o.p.z); stop = 1.5; }
    }
    if (engaged) comp.yaw = Math.atan2(engaged.pos.x - comp.pos.x, engaged.pos.z - comp.pos.z);   // always look at the foe in a fight
    const d = flat(comp.pos, goal);
    if (d > stop) {
      const wp = steer(comp.nav || (comp.nav = {}), comp.pos.x, comp.pos.z, goal.x, goal.z, dt);
      const dir = V(wp.x - comp.pos.x, 0, wp.z - comp.pos.z).normalize();
      const s = ease1(comp, Math.min(d * 2.2, Math.max(spd * (d > 6 ? 1.6 : 1.1), d > 2.5 ? player.speed * 1.12 : 0)), dt, 6, 7);
      const p0x = comp.pos.x, p0z = comp.pos.z; slideMove(comp.pos, dir.x * s * dt, dir.z * s * dt, (x, z) => walkable(x, z) || WATER_Y - height(x, z) > -0.2 && !inLava(x, z)); comp.speed = Math.min(s, Math.hypot(comp.pos.x - p0x, comp.pos.z - p0z) / Math.max(dt, 0.001) + 0.3);
      if (!engaged) comp.yaw = turnTo(comp.yaw, Math.atan2(dir.x, dir.z), dt * 8);
    } else ease1(comp, 0, dt);
    if (flat(comp.pos, player.pos) > 30) comp.pos.copy(player.pos);
  }
  if (inLava(comp.pos.x, comp.pos.z)) comp.pos.lerp(player.pos, 0.2);
  if (comp.shots && comp.shots.length) comp.shots = comp.shots.filter(q => { if ((q.t -= dt) > 0) return true;
    const dir = q.target && q.target.fadeT <= 0 ? V(q.target.pos.x - comp.pos.x, 0, q.target.pos.z - comp.pos.z).normalize() : q.dir, start = V(comp.pos.x + dir.x * 0.5, height(comp.pos.x, comp.pos.z) + 0.7, comp.pos.z + dir.z * 0.5); q.m.position.copy(start); scene.add(q.m);
    projectiles.push({ m: q.m, pos: start, vel: dir.clone().multiplyScalar(18), ally: true, mv: q.mv, life: q.mv.range / 18 }); return false; });
  resolveCollisions(comp.pos, 0.45, world.colliders);
  // personality: your partner reacts to the world when nothing else is going on
  if (!engaged && !comp.action) {
    comp.moodT = (comp.moodT ?? 6) - dt;
    const strong = wilds.find(w => (w.elite || w.boss || w.level > comp.kin.level + 4) && w.state !== 'flee' && flat(w.pos, comp.pos) < 14);
    if (strong && !comp.growled) { comp.growled = true; comp.mood = { k: 'growl', t: 1.4 }; comp.yaw = Math.atan2(strong.pos.x - comp.pos.x, strong.pos.z - comp.pos.z); SFX.play('warn'); }
    if (!strong) comp.growled = false;
    if (!comp.mood && comp.moodT <= 0) { comp.moodT = rand(10, 22);
      if (world.raining) comp.mood = { k: 'shiver', t: 2 };
      else if (player.speed < 0.3) comp.mood = { k: Math.random() < 0.5 ? 'chase' : 'look', t: 3, a: rand(0, 6.28) }; }
  }
  if (comp.mood) {
    const m = comp.mood; m.t -= dt;
    if (m.k === 'growl') comp.moodFx = { tilt: 0.18, jit: Math.sin(elapsed * 60) * 0.03 };
    else if (m.k === 'shiver') comp.obj.rotation.z = Math.sin(elapsed * 45) * 0.06;
    else if (m.k === 'chase' && player.speed < 0.3) { comp.pos.x += Math.cos(m.a + elapsed * 2) * dt * 2.5; comp.pos.z += Math.sin(m.a + elapsed * 2) * dt * 2.5; comp.yaw = m.a + elapsed * 2 + Math.PI / 2; comp.speed = 2.5; }
    else if (m.k === 'cheer') comp.moodFx = { lift: Math.abs(Math.sin(m.t * 9)) * 0.6 };
    else if (m.k === 'look') comp.yaw += Math.sin(elapsed * 1.5) * dt;
    if (m.t <= 0 || (engaged && m.k !== 'cheer')) { comp.mood = null; comp.obj.rotation.z = 0; comp.moodFx = null; }
  }
  // body motion that makes each kind of move read differently
  let lift = 0;
  const o = comp.obj;
  o.rotation.x = 0; o.scale.setScalar(comp.baseScale || (comp.baseScale = o.scale.x));
  if (comp.slam) {
    comp.slam.t -= dt; const k = 1 - comp.slam.t / 0.42; lift = Math.sin(Math.min(1, k) * Math.PI) * 1.6;
    if (comp.slam.t <= 0) { const { mv, color } = comp.slam; comp.slam = null; const g = V(comp.pos.x, height(comp.pos.x, comp.pos.z), comp.pos.z);
      ringFx(comp.pos, mv.range, color, 0.5); FX.area(mv.type, g, mv.range); burstFx(g.clone().setY(g.y + 0.5), color, 14, 0.12); shake = Math.max(shake, 0.4); SFX.play('hit', mv.type);
      for (const w of wilds) if (flat(w.pos, comp.pos) <= mv.range + 0.6) hitWild(w, mv.power, mv.type); }
  }
  if (comp.flair) {
    const f = comp.flair; f.t += dt; const k = Math.min(1, f.t / f.dur);
    if (f.kind === 'melee') comp.lungeOff = Math.sin(k * Math.PI) * 0.8;   // lunge in
    else if (f.kind === 'dash') { if (Math.random() < 0.7) FX.streak(f.type, V(comp.pos.x, height(comp.pos.x, comp.pos.z) + 0.4, comp.pos.z)); }
    if (f.t >= f.dur) comp.flair = null;
  }
  if (comp.shield) { comp.shield.visible = comp.guardT > 0; if (comp.shield.visible) { comp.shield.position.set(comp.pos.x, height(comp.pos.x, comp.pos.z) + 0.8, comp.pos.z); comp.shield.scale.setScalar(1.3 + Math.sin(elapsed * 6) * 0.05); } }
  { const deep = WATER_Y - 0.45 * Math.min(1.2, comp.baseScale || 1) - height(comp.pos.x, comp.pos.z); if (deep > 0) lift = Math.max(lift, deep + Math.sin(elapsed * 2.4) * 0.05); }   // it paddles at the surface beside you
  place(comp, dt, lift);
  if (comp.lungeOff) { o.position.x += Math.sin(comp.yaw) * comp.lungeOff; o.position.z += Math.cos(comp.yaw) * comp.lungeOff; if (!comp.flair) comp.lungeOff = 0; }
  if (comp.moodFx) { const f = comp.moodFx; if (f.tilt) comp.obj.rotation.x = f.tilt; if (f.jit) comp.obj.position.x += f.jit; if (f.lift) comp.obj.position.y += f.lift; if (!comp.mood) comp.moodFx = null; }
  stepAtk(comp, dt); comp.obj.userData.anim(dt, comp.speed, comp.atkAnim);
}

// ---------- dungeons: short caves under the highlands and the Ashveil Wastes ----------
// each cave is a closed room on a flat floor far off the map; walking through the cave mouth takes you there
const DUNGEONS = [
  { id: 'hcave', ex: -318, ez: -430, x: 1200, z: -400, puzzle: 'stone', boss: ['quartzback', 18] },
  { id: 'acave', ex: 28, ez: -800, x: 1300, z: -400, puzzle: 'fire', boss: ['magmaw', 22] },
];
const DG_R = 18, DG_Y = 0.6;
let dgn = null, caveLight = null;
function caveFloor(x, z) {   // local cave coords: flat middle for the puzzles, bumps further out, rising into the walls
  const r = Math.hypot(x, z), n = Math.sin(x * 0.7 + 1.3) * Math.cos(z * 0.6) * 0.5 + Math.sin(x * 1.7 + z * 1.3) * 0.25;
  const out = THREE.MathUtils.smoothstep(r, 6, 9);
  return DG_Y + n * 0.45 * out + Math.max(0, r - (DG_R - 1.6)) ** 2 * 0.35;
}
for (const D of DUNGEONS) PADS.push({ x: D.x, z: D.z, r: DG_R + 3, y: DG_Y, fn: caveFloor });
const rockMat = () => new THREE.MeshToonMaterial({ color: '#5b4c42' });
function buildCaveMouth(D) {
  if (D.mouth) return; const a = envObj('arch', D.ex, height(D.ex, D.ez), D.ez, 0, 1.3); if (!a) return;
  scene.add(a); const g = new THREE.Group();
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.6, 24), new THREE.MeshBasicMaterial({ color: '#120e0c' })); hole.position.set(0, 1.6, -0.3); g.add(hole);
  for (let i = 0; i < 7; i++) { const r = envObj('rock' + (i % 2), Math.cos(i) * 3.4, 0, -1 - Math.abs(Math.sin(i)) * 1.5, i, 1.1 + (i % 3) * 0.3); if (r) g.add(r); }
  g.position.set(D.ex, height(D.ex, D.ez), D.ez); scene.add(g); D.mouth = g;
  for (let i = world.colliders.length - 1; i >= 0; i--) { const c = world.colliders[i]; if (c.top !== undefined && c.top < 1.4 && Math.hypot(c.x - D.ex, c.z - D.ez) < 7) world.colliders.splice(i, 1); }   // stones the hill of the cave now covers
  world.colliders.push({ x: D.ex - 3.2, z: D.ez - 1.6, r: 1.3 }, { x: D.ex + 3.2, z: D.ez - 1.6, r: 1.3 });
}
function buildCave(D) {
  if (D.room) return; const g = new THREE.Group(), y = DG_Y, fire = D.puzzle === 'fire', R = DG_R;
  const rock = m => groundTexture('ash', m), grad = toon('#fff').gradientMap;
  D.cols = []; D.tick = dressCave(g, { R, y, fire, floor: caveFloor, lite: quality === 'min' || quality === 'low' ? renderer : null, solid: (x, z, r) => D.cols.push({ x: D.x + x, z: D.z + z, r }) });
  setGroundDetail(g, quality !== 'min');
  const exit = envObj('arch', 0, caveFloor(0, R - 1.2), R - 1.2, 0, 1.2); if (exit) g.add(exit);
  D.cols.push({ x: D.x - 1.9, z: D.z + R - 1.2, r: 0.55 }, { x: D.x + 1.9, z: D.z + R - 1.2, r: 0.55 });
  g.position.set(D.x, 0, D.z); scene.add(g); D.room = g;
  const st = (state.dungeons || {})[D.id] || {};
  if (D.puzzle === 'stone') {
    const bg = new THREE.BoxGeometry(1.5, 1.5, 1.5, 6, 6, 6), bp = bg.attributes.position;   // a worn block: rounded edges, chipped faces, a rune that matches the plate
    for (let k = 0; k < bp.count; k++) { const v = new THREE.Vector3().fromBufferAttribute(bp, k), m = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)), q = v.clone().normalize().multiplyScalar(0.98), e = [v.x, v.y, v.z].filter(t => Math.abs(t) > 0.7).length; v.lerp(q, e > 1 ? 0.22 : 0.04); v.multiplyScalar(1 + Math.sin(v.x * 9 + v.y * 7) * Math.cos(v.z * 8) * 0.018 * m); bp.setXYZ(k, v.x, v.y, v.z); }
    bg.computeVertexNormals(); D.stone = new THREE.Mesh(bg, new THREE.MeshToonMaterial({ color: '#b3a68e', map: rock(6), gradientMap: grad }));
    for (let k = 0; k < 4; k++) { const ru = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.36, 4), new THREE.MeshBasicMaterial({ color: '#7ad0ff' })), an = k * Math.PI / 2; ru.position.set(Math.sin(an) * 0.775, 0, Math.cos(an) * 0.775); ru.rotation.y = an; D.stone.add(ru); }
    D.plate = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.12, 24), new THREE.MeshBasicMaterial({ color: '#7ad0ff' }));
    D.sx = st.solved ? 3 : -4; D.sz = st.solved ? -3 : 2; D.plate.position.set(D.x + 3, y + 0.06, D.z - 3);
    scene.add(D.stone, D.plate);
  } else {
    D.fires = [[-7, -1], [7, -1], [0, -9]].map(([fx, fz], i) => {
      const fy = caveFloor(fx, fz), b = new THREE.Group(), iron = new THREE.MeshToonMaterial({ color: '#3a3236' });   // a cold iron bowl on three legs
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.32, 0.45, 12, 1, true), iron); bowl.material.side = THREE.DoubleSide; bowl.position.y = 1.05; b.add(bowl);
      const coal = new THREE.Mesh(new THREE.CircleGeometry(0.58, 12), new THREE.MeshToonMaterial({ color: '#241c1c' })); coal.rotation.x = -Math.PI / 2; coal.position.y = 1.1; b.add(coal);
      for (let l = 0; l < 3; l++) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1, 6), iron); const a = l * 2.09; leg.position.set(Math.cos(a) * 0.32, 0.45, Math.sin(a) * 0.32); leg.rotation.z = Math.cos(a) * 0.2; leg.rotation.x = -Math.sin(a) * 0.2; b.add(leg); }
      b.position.set(D.x + fx, fy, D.z + fz);
      D.cols.push({ x: D.x + fx, z: D.z + fz, r: 0.7 });
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.1, 10), new THREE.MeshBasicMaterial({ color: '#ffb04a' })); fl.position.set(D.x + fx, fy + 1.65, D.z + fz);
      fl.visible = !!(st.lit || {})[i]; scene.add(b, fl); return { x: D.x + fx, z: D.z + fz, fl, i };
    });
  }
  const ch = new THREE.Group(); const box = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 0.9), new THREE.MeshToonMaterial({ color: '#8a5a2a' })); box.position.y = 0.45; ch.add(box);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.25, 0.95), new THREE.MeshToonMaterial({ color: '#ffcf6a' })); lid.position.y = 1; ch.add(lid);
  ch.position.set(D.x, caveFloor(0, -5), D.z - 5); ch.visible = !!st.bossDone && !st.chest; scene.add(ch); D.chest = ch;
}
function enterCave(D) {
  buildCave(D); dgn = D;
  if (!caveLight) caveLight = new THREE.HemisphereLight('#fff0dc', '#5a4a40', 0.9); caveLight.color.set(D.puzzle === 'fire' ? '#ffe6d4' : '#eaf2ff'); scene.add(caveLight); riding = false; player.obj.position.y = 0;
  player.pos.set(D.x, 0, D.z + DG_R - 5.2); player.yaw = Math.PI; camYaw = 0; camK = 1; camPitch = Math.min(camPitch, 0.24);   // a low view, to see the whole cave
  if (comp) comp.pos.set(D.x + 1.5, 0, D.z + DG_R - 6.2);
  SFX.play('slam'); UI.flash('#000000'); UI.toast(t('caveIn_' + D.id), 2800);
  const st = (state.dungeons || {})[D.id] || {};
  if (st.chest) UI.toast(t('caveDone'), 2400);
  else if ((D.puzzle === 'stone' && st.solved) || (D.puzzle === 'fire' && Object.keys(st.lit || {}).length >= 3)) { if (!st.bossDone) setTimeout(() => dgnBoss(D), 1200); }
  else UI.toast(t(D.puzzle === 'stone' ? 'caveHintStone' : 'caveHintFire'), 4000);
}
function leaveCave() {
  const D = dgn; dgn = null; if (caveLight) scene.remove(caveLight); player.pos.set(D.ex, 0, D.ez + 3.5); player.yaw = 0; if (comp) comp.pos.set(D.ex + 1.2, 0, D.ez + 4.5);
  for (const w of wilds.slice()) if (Math.hypot(w.pos.x - D.x, w.pos.z - D.z) < DG_R + 4) removeWild(w);
  engaged = null; UI.flash('#000000'); SFX.play('slam'); camK = 1;
}
const dgSt = D => ((state.dungeons || (state.dungeons = {}))[D.id] || (state.dungeons[D.id] = {}));
function dgnBoss(D) {
  if (dgn !== D || wilds.some(w => w.trainer === 'dgn:' + D.id)) return;
  const [sp, lv] = D.boss;
  const w = spawnWild(sp, lv, D.x, D.z - 4, { trainer: 'dgn:' + D.id, story: true, aggroRange: 30, scale: 2.3, displayName: `${SPECIES[sp].name} (${t('miniBoss')})` });
  w.zone = { x: D.x, z: D.z, r: DG_R - 2 }; makeElite(w); engage(w); SFX.play('warn'); shake = 0.4; UI.toast(t('bossAwakes'), 2200);
}
async function dgnYields(w) {
  const D = DUNGEONS.find(q => 'dgn:' + q.id === w.trainer);
  ringFx(w.pos, 2.5, '#ffd36e', 0.6); removeWild(w); dgSt(D).bossDone = 1; gainXP(90); healAll();
  D.chest.visible = true; burstFx(V(D.x, DG_Y + 1, D.z - 5), '#ffd36e', 20, 0.12); SFX.play('quest'); UI.toast(t('caveChest'), 2600); save();
}
function openCaveChest(D) {
  dgSt(D).chest = 1; D.chest.visible = false; if (player.obj.userData.gesture) player.obj.userData.gesture('cheer', 1.6); feat('chest'); burstFx(V(D.x, DG_Y + 1, D.z - 5), '#ffd36e', 26, 0.14);
  addShards(6); addItem('ore', 2); addItem('potion', 2); gainXP(60); UI.toast(t('caveLoot'), 3000); save();
}
function lightBrazier(D, f) {
  const ok = [comp && comp.kin, ...state.party].some(k => k && k.hp > 0 && kinTypes(k).includes('forge'));
  if (!ok) { SFX.play('fail'); return UI.toast(t('needFire'), 2600); }
  const st = dgSt(D); heroAct('cast_a_spell', 0.9); (st.lit || (st.lit = {}))[f.i] = 1; f.fl.visible = true; SFX.play('bond'); burstFx(V(f.x, DG_Y + 1.6, f.z), '#ffb04a', 14, 0.1);
  if (comp) { comp.atkAnim = 1; }
  if (Object.keys(st.lit).length >= 3) { UI.toast(t('firesLit'), 2200); setTimeout(() => dgnBoss(D), 1600); } save();
}
// ---------- bodies: the hero, the partner and wild Kin push apart instead of passing through each other ----------
const _bb = new THREE.Box3();
function bodyR(e) {
  if (!e.rad0) { _bb.setFromObject(e.obj, true); e.rad0 = THREE.MathUtils.clamp(0.36 * Math.min(_bb.max.x - _bb.min.x, _bb.max.z - _bb.min.z), 0.3, 2.6); e.radS = e.obj.scale.x || 1; }   // measured once
  return THREE.MathUtils.clamp(e.rad0 * (e.obj.scale.x || 1) / e.radS, 0.3, 2.8);
}
const wide = e => Math.max(0, bodyR(e) - 0.9);   // how much farther out a big body starts: added to every reach
function separate(a, b, ra, rb, wa = 0.5) {   // wa: how much of the push goes to a (0..1)
  const dx = a.pos.x - b.pos.x, dz = a.pos.z - b.pos.z, d = Math.hypot(dx, dz), min = ra + rb;
  if (d >= min) return; const nx = d > 1e-4 ? dx / d : 1, nz = d > 1e-4 ? dz / d : 0, push = min - d;
  const ax = a.pos.x + nx * push * wa, az = a.pos.z + nz * push * wa, bx = b.pos.x - nx * push * (1 - wa), bz = b.pos.z - nz * push * (1 - wa);
  if (walkable(ax, az)) { a.pos.x = ax; a.pos.z = az; }   // never push anyone off a pier or into deep water
  if (walkable(bx, bz)) { b.pos.x = bx; b.pos.z = bz; }
}
// attack bodies: lean into the gather, lunge on the strike, slam down for area hits, fall back after a ranged shot
function attackMotion(e, dt) {
  const o = e.obj; let lx = e.leanX || 0;
  if (e.lunge) {
    const L = e.lunge; L.t += dt; const k = Math.min(1, L.t / L.dur), s = Math.sin(k * Math.PI), fx = Math.sin(e.yaw || 0), fz = Math.cos(e.yaw || 0);
    if (L.kind === 'melee' || L.kind === 'dash') { o.position.x += fx * s * 0.75; o.position.z += fz * s * 0.75; }
    else if (L.kind === 'area') { o.position.y += Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.5; }
    else { o.position.x -= fx * s * 0.25; o.position.z -= fz * s * 0.25; }
    if (k >= 1) e.lunge = null;
  }
  if (e.kb) { const K = e.kb; K.t -= dt; const s = Math.max(0, K.t / 0.25); o.position.x += K.x * s; o.position.z += K.z * s; if (K.t <= 0) e.kb = null; }   // knocked back by a hit
  o.rotation.x = lx;
}
function updateBodies() {
  const live = wilds.filter(w => w.state !== 'flee' && !(taming.climbing && taming.climbing.w === w) && !(w.fadeT > 0) && w.obj.visible !== false);
  if (!player.sitOn) {
    for (const w of live) separate(player, w, 0.38, bodyR(w), 1);
    if (comp && !riding) separate(player, comp, 0.38 + 0.6, bodyR(comp), 0.15);   // the partner keeps a step of space instead of standing in the hero
  }
  if (comp && !riding) for (const w of live) separate(comp, w, bodyR(comp), bodyR(w), 0.6);
  for (const id in crews) { const L = crews[id].list; for (const a of L) { separate(a, player, bodyR(a), 0.38, 0.5); if (comp) separate(a, comp, bodyR(a), bodyR(comp), 0.5); } for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) separate(L[i], L[j], bodyR(L[i]), bodyR(L[j]), 0.5); }
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) separate(live[i], live[j], bodyR(live[i]), bodyR(live[j]), 0.5);
}
function updateDungeons(dt) {
  for (const D of DUNGEONS) if (!D.mouth && Math.hypot(D.ex - player.pos.x, D.ez - player.pos.z) < 140) buildCaveMouth(D);
  if (!dgn) return;
  if (dgn.tick) dgn.tick(dt);
  const D = dgn, keep = (p, m) => { const dx = p.x - D.x, dz = p.z - D.z, L = Math.hypot(dx, dz), R = DG_R - m; if (L > R) { p.x = D.x + dx / L * R; p.z = D.z + dz / L * R; } };
  keep(player.pos, 1.2); if (comp) keep(comp.pos, 1.4);
  if (D.cols) { resolveCollisions(player.pos, 0.4, D.cols); if (comp) resolveCollisions(comp.pos, 0.5, D.cols); if (D.chest && D.chest.visible) resolveCollisions(player.pos, 0.4, [{ x: D.x, z: D.z - 5, r: 0.85 }]); } for (const w of wilds) if (Math.hypot(w.pos.x - D.x, w.pos.z - D.z) < DG_R + 6) keep(w.pos, 1.6);
  if (D.stone) {
    const st = dgSt(D), sx = D.x + D.sx, sz = D.z + D.sz;
    if (!st.solved && player.speed > 0.5) {
      const dx = sx - player.pos.x, dz = sz - player.pos.z;
      if (Math.hypot(dx, dz) < 1.45) {   // push along the main direction you walk into it
        const ax = Math.abs(dx) > Math.abs(dz), step = Math.min(dt * 2.2, 0.2);
        if (ax) D.sx = THREE.MathUtils.clamp(D.sx + Math.sign(dx) * step, -8, 8); else D.sz = THREE.MathUtils.clamp(D.sz + Math.sign(dz) * step, -8, 8);
        if (Math.random() < dt * 4) SFX.play('step', 'ash');
      }
    }
    D.stone.position.set(D.x + D.sx, DG_Y + 0.75, D.z + D.sz);
    resolveCollisions(player.pos, 0.4, [{ x: D.x + D.sx, z: D.z + D.sz, r: 1.05 }]);
    if (!st.solved && Math.hypot(D.sx - 3, D.sz + 3) < 0.7) { st.solved = 1; D.sx = 3; D.sz = -3; D.plate.material.color.set('#ffd36e'); SFX.play('quest'); UI.toast(t('stoneDone'), 2200); setTimeout(() => dgnBoss(D), 1600); save(); }
    if (st.solved) D.plate.material.color.set('#ffd36e');
  }
  if (D.fires) for (const f of D.fires) if (f.fl.visible) f.fl.scale.set(1 + Math.sin(elapsed * 13 + f.i) * 0.12, 1 + Math.sin(elapsed * 9 + f.i * 2) * 0.2, 1);
}
function caveInteract() {
  const p = player.pos;
  if (!dgn) { for (const D of DUNGEONS) if (Math.hypot(D.ex - p.x, D.ez - p.z) < 3.2) return { type: 'cave', D, label: t('caveEnter') }; return null; }
  const D = dgn;
  if (Math.hypot(D.x - p.x, D.z + DG_R - 1.8 - p.z) < 2.4) return { type: 'caveOut', label: t('caveLeave') };
  if (D.chest && D.chest.visible && Math.hypot(D.x - p.x, D.z - 5 - p.z) < 2.2) return { type: 'caveChest', D, label: t('openChest') };
  if (D.fires) for (const f of D.fires) if (!f.fl.visible && Math.hypot(f.x - p.x, f.z - p.z) < 2.4) return { type: 'brazier', D, f, label: t('lightFire') };
  return null;
}
// ---------- night: some rare Kin only come out after dark ----------
const isNight = () => { const h = state.time ?? 16; return h >= 20 || h < 5.5; };
const NIGHT_ONLY = ['umbrisk', 'ashwisp'];
function nightKin(z) {   // what may wander into a zone at night instead of its usual Kin
  const ash = z.z < -590, far = Math.abs(z.x) > 150 || z.z < -200;
  const pool = ash ? ['ashwisp', 'kharnling'] : far ? ['umbrisk', 'solvyrm', 'kharnling'] : ['umbrisk', 'solvyrm'];
  return pool[Math.floor(Math.random() * pool.length)];
}
// ---------- spawns ----------
let spawnT = 0;
function updateSpawns(dt) {
  spawnT -= dt; if (spawnT > 0) return; spawnT = 2.5;
  if (!state.flags.license || !comp) return;
  spawnGiants();
  for (const z of ZONES) {
    if (z.needsFlag && !state.flags[z.needsFlag]) continue;
    if (Math.hypot(z.x - player.pos.x, z.z - player.pos.z) > 70) { wilds.filter(w => w.zone === z && w.state === 'wander' && !w.story).forEach(removeWild); continue; }
    const alive = wilds.filter(w => w.zone === z).length;
    if (alive >= z.max) continue;
    const a = rand(0, 6.28), r = rand(0, z.r * 0.8);
    const x = z.x + Math.cos(a) * r, zz = z.z + Math.sin(a) * r;
    if (Math.hypot(x - player.pos.x, zz - player.pos.z) < 12 || !walkable(x, zz)) continue;
    if (NIGHT_ONLY.includes(z.species) && !isNight()) continue;   // these only come out after dark
    const night = isNight() && !NIGHT_ONLY.includes(z.species) && Math.random() < 0.18;
    const nw = spawnWild(night ? nightKin(z) : z.species, Math.round(rand(z.levels[0], z.levels[1])) + (night ? 1 : 0), x, zz, { zone: z, size: rollSize() });
    if (night) nw.night = true;
    if (nw.size < BIG && Math.random() < 0.08) makeElite(nw);
    else if (Math.random() < 0.03) makeRadiant(nw);   // rare golden Kin
  }
}

// ---------- giant Kin: seven places in the open, each ruled by a huge Kin you can win over ----------
const GIANTS = [
  { id: 'g1', species: 'fawnroot', x: 92, z: -186, level: 10, size: 2.3 }, { id: 'g2', species: 'vaelynx', x: -92, z: -232, level: 13, size: 2.4 },
  { id: 'g3', species: 'solflare', x: 118, z: -520, level: 16, size: 2.3 }, { id: 'g4', species: 'mossgrim', x: -112, z: -600, level: 17, size: 2.2 },
  { id: 'g5', species: 'thalossk', x: 305, z: -385, level: 18, size: 2.5 }, { id: 'g6', species: 'quartzback', x: -300, z: -352, level: 22, size: 2.6 },
  { id: 'g7', species: 'magmaw', x: 62, z: -808, level: 20, size: 2.5, needsFlag: 'avOpen' },
];
const giantMem = () => state.giants && typeof state.giants === 'object' ? state.giants : (state.giants = {});
const GIANT_REST = 600e3;   // driven off, it comes back after ten minutes
const giantOpen = g => { if (g.needsFlag && !state.flags[g.needsFlag]) return false; const m = giantMem()[g.id]; return m !== 'mine' && !(m > Date.now() - GIANT_REST && m <= Date.now()); };
function buildGiantPlaces() {
  const busy = [...ZONES, ...CAMPS, ...SPRINGS, ...FISH_SPOTS];
  for (const g of GIANTS) {   // the flattest, emptiest meadow near the wanted place
    let best = null; for (let i = 0; i < 420; i++) { const a = i * 2.4, d = Math.sqrt(i) * 3.6, x = g.x + Math.cos(a) * d, z = g.z + Math.sin(a) * d; let s = d * 0.03, lo = 99, hi = -99; if (Math.abs(height(x + 9, z) - height(x - 9, z)) > 6) continue;
      for (let k = 0; k < 12; k++) for (const R of [5, 10]) { const px = x + Math.cos(k * 0.524) * R, pz = z + Math.sin(k * 0.524) * R, h = height(px, pz); lo = Math.min(lo, h); hi = Math.max(hi, h); if (!walkable(px, pz)) s += 4; }
      s += (hi - lo) * 1.2; for (const c of world.colliders) { if (Math.abs(c.x - x) > 15 || Math.abs(c.z - z) > 15) continue; const q = Math.hypot(c.x - x, c.z - z); if (q < 15) s += (c.top ?? 5) > 2 ? 3 : 0.4; } for (const b of busy) if (Math.hypot(b.x - x, b.z - z) < (b.r || 12) + 12) s += 4; if (Math.abs(x) < 22 && g.id !== 'g7') s += 6;
      if (!best || s < best.s) best = { s, x, z }; }
    g.x = best.x; g.z = best.z; g.r = 5;
  }
  const n = 9, stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshToonMaterial({ color: '#8d877c' }), GIANTS.length * n), gems = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.3, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }), GIANTS.length * n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color(); let i = 0;
  for (const g of GIANTS) for (let k = 0; k < n; k++, i++) {
    const a = k / n * 6.283 + 0.3, R = 12.5 + (k % 3) * 0.5, x = g.x + Math.cos(a) * R, z = g.z + Math.sin(a) * R, tall = 1.3 + (k * 7 % 5) * 0.28, ok = walkable(x, z) && !world.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 0.8), s = ok ? 1 : 0, y = height(x, z);
    q.setFromEuler(e.set((k % 2 ? 1 : -1) * 0.08, a * 2.1, (k % 3 - 1) * 0.1)); m.compose(V(x, y + tall * 0.55, z), q, V(0.62 * s, tall * s, 0.55 * s)); stones.setMatrixAt(i, m);
    m.compose(V(x, y + tall * 1.55 + 0.42, z), q, V(s, 1.5 * s, s)); gems.setMatrixAt(i, m); gems.setColorAt(i, col.set(TYPES[SPECIES[g.species].type].color)); if (ok) world.colliders.push({ x, z, r: 0.6, top: tall * 1.5 });
  }
  stones.frustumCulled = gems.frustumCulled = false; scene.add(stones, gems);
}
let giantAt = null;
function spawnGiants() {
  for (const g of GIANTS) {
    const d = Math.hypot(g.x - player.pos.x, g.z - player.pos.z), w = wilds.find(q => q.alpha === g.id);
    if (d > 95) { if (w && w.state === 'wander') removeWild(w); if (giantAt === g && d > 110) giantAt = null; continue; }
    if (!giantOpen(g) || dgn) continue;
    if (!w && d > 14) { const n = spawnWild(g.species, g.level, g.x, g.z, { zone: g, size: g.size, alpha: g.id, displayName: t('size_giant', { kin: SPECIES[g.species].name }) }); n.maxHp = Math.round(n.maxHp * 3); n.hp = n.maxHp; n.def *= 1.1; }
    if (d < 34 && giantAt !== g) { giantAt = g; UI.toast(t('giantPlace', { kin: SPECIES[g.species].name, lv: g.level }), 3600); SFX.kin(g.species, 3, 1.4, 0.3); }
  }
}

// the place each objective points to; in another region the trail leads to the way there
function objectiveGoal(f) {
  let g = null, region = 'coast';
  if (!f.metMaren || (f.hollowDone && !f.license)) g = PLACES.maren;
  else if (!f.hollowDone) g = PLACES.beachHollow;
  else if ((f.bondCount || 0) < 2 || f.kharnoxDone) g = null;
  else if (!f.twOpen) g = PLACES.northGate;
  else if (f.sylvaraDone) { region = 'ash'; g = !f.vossDone ? AV_PLACES.voss : !f.journal ? AV_PLACES.fortress : AV_PLACES.forge || AV_PLACES.fortress; }
  else { region = 'thorn'; g = !f.taviMet ? TW_PLACES.tavi : TW_PLACES.shrine; }
  if (!g) return null;
  return { g, region };
}
function trailTarget() {
  if (!questGoal) return null;
  const z = player.pos.z, here = inAshveil(z) ? 'ash' : inThornwood(z) ? 'thorn' : 'coast', want = questGoal.region;
  if (here === want && (want !== 'coast' || z > -60)) return questGoal.g;
  // the ways between regions, from south to north: the arrow shows the next one ahead of you, never the one you just passed
  const ways = [PLACES.northGate, TW_PLACES.entrance, { x: 0, z: -456 }, AV_PLACES.entrance];
  const to = want === 'coast' ? -44 : want === 'thorn' ? (z > -400 ? TW_PLACES.entrance.z : -456) : AV_PLACES.entrance.z;
  if (z > to) return ways.find(w => w.z < z - 6 && w.z >= to - 1) || questGoal.g;
  return ways.slice().reverse().find(w => w.z > z + 6 && w.z <= to + 1) || questGoal.g;
}
// glowing dots on the ground from the player toward the current goal (the first 30 m of the way)
const TRAIL_N = 26, trailDots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.14, 8).rotateX(-Math.PI / 2),
  new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.8, depthWrite: false }), TRAIL_N);
trailDots.frustumCulled = false; trailDots.count = 0; scene.add(trailDots);
let trailPts = [], trailT = 0;
const _tm = new THREE.Matrix4();
// a big bouncing arrow over the next goal, so nobody has to read where to go
const goalArrow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.3, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: '#ffd24a' }));
goalArrow.visible = false; scene.add(goalArrow);
function updateTrail(dt) {
  trailT -= dt;
  { const tg = phase === 'play' && !engaged ? markTarget() : null;
    goalArrow.visible = !!tg && flat(V(tg.x, 0, tg.z), player.pos) > 3;
    if (goalArrow.visible) { const tt = performance.now() * 0.004; goalArrow.position.set(tg.x, height(tg.x, tg.z) + 3.2 + Math.abs(Math.sin(tt)) * 0.7, tg.z); goalArrow.rotation.y = tt; } }
  const tg = phase === 'play' && !engaged ? markTarget() : null;
  if (!tg || flat(V(tg.x, 0, tg.z), player.pos) < 4) { trailDots.count = 0; return; }
  if (trailT <= 0) {
    trailT = 1;
    const gp = guidePoint(tg), path = findPath(player.pos.x, player.pos.z, gp.x, gp.z, 60) || (gp !== tg ? findPath(player.pos.x, player.pos.z, tg.x, tg.z, 60) : null);
    trailPts = [];
    if (path) { let ax = player.pos.x, az = player.pos.z, carry = 1.5;
      for (const p of path) { const L = Math.hypot(p.x - ax, p.z - az); let d = carry;
        while (d < L && trailPts.length < TRAIL_N) { trailPts.push([ax + (p.x - ax) * d / L, az + (p.z - az) * d / L]); d += 1.2; }
        carry = d - L; ax = p.x; az = p.z; if (trailPts.length >= TRAIL_N) break; } }
  }
  const tt = performance.now() * 0.004;
  trailPts.forEach(([x, z], i) => { const k = 0.7 + 0.5 * Math.max(0, Math.sin(tt - i * 0.45)); _tm.makeScale(k, 1, k).setPosition(x, height(x, z) + 0.05, z); trailDots.setMatrixAt(i, _tm); });
  trailDots.count = trailPts.length; trailDots.instanceMatrix.needsUpdate = true;
}
// ---------- story ----------
const speaker = id => { UI.setSpeakerId(id); return t(id); };   // also picks that character's voice
let questGoal = null, lastObjText = '', lastNear = null;   // where the glowing trail on the ground leads (null: no trail)
function updateObjective() {
  const f = state.flags;
  let o = '';
  questGoal = objectiveGoal(f);
  if (!f.metMaren) o = t('obj_wake');
  else if (!f.hollowDone) o = t('obj_hollow');
  else if (!f.license) o = t('obj_maren2');
  else if ((f.bondCount || 0) < 2) o = t('obj_bond', { n: f.bondCount || 0 });
  else if (!f.twOpen) o = t('obj_gate');
  else if (f.kharnoxDone) o = t('obj_v07');
  else if (f.sylvaraDone && !f.avOpen) o = t('obj_av0');
  else if (f.sylvaraDone && !f.vossDone) o = t('obj_av1');
  else if (f.sylvaraDone && !f.journal) o = t('obj_av2');
  else if (f.sylvaraDone && !f.surgeDone) o = t('obj_av3');
  else if (f.sylvaraDone) o = t('obj_av4');
  else if (!f.taviMet) o = t('obj_tw1');
  else o = t('obj_shrine');
  if (o && o !== lastObjText && phase === 'play') { SFX.play('goal'); speak(o, 'narrator', true); }   // a new goal is heard as well as shown
  lastObjText = o;
  UI.objective(o);
}

function spawnStoryHollow() {
  if (state.flags.hollowDone) return;
  const w = spawnWild('thalossk', 4, PLACES.beachHollow.x, PLACES.beachHollow.z, { hollow: true, story: true, scale: 1.2 });
  w.zone = { x: PLACES.beachHollow.x, z: PLACES.beachHollow.z, r: 3 };
}

async function talkMaren() {
  const f = state.flags, M = speaker('maren'), name = state.name;
  if (!f.metMaren) {
    await cutscene(async () => {
      const mp = PLACES.maren, pp = player.pos;
      await sayDuring(M, t('d_wake', { name }), shot(at(mp.x + 3.5, 1.8, mp.z + 2.5), at(mp.x, 1.5, mp.z), at(mp.x + 2.2, 1.7, mp.z + 1.2), at((mp.x + pp.x) / 2, 1.4, (mp.z + pp.z) / 2), 5));
      // the bell rings in the village, then the camera races to the beach where something dark stirs
      SFX.play('bell'); shake = 0.8; UI.toast('♪ DONG… DONG… ♪', 1800);
      await shot(at(9, 4, 10), at(5, 2.6, 5), at(8, 3.2, 8.5), at(5, 2.4, 5), 1.6);
      await shot(at(12, 6, 20), at(6, 0.5, 31), at(9, 3, 25), at(6, 0.8, 31), 2.2);
      await sayDuring(M, t('d_bell'), shot(at(mp.x + 2.2, 1.7, mp.z + 1.2), at(mp.x, 1.5, mp.z), at(mp.x + 1.8, 1.6, mp.z + 0.8), at(mp.x, 1.5, mp.z), 2));
    });
    const sp = await chooseStarter();
    state.party = [makeKin(sp, 5)]; state.active = 0;
    spawnCompanion();
    f.metMaren = true;
    await UI.say(M, t('d_afterStarter', { kin: SPECIES[sp].name }));
    spawnStoryHollow(); updateObjective(); save();
  } else if (!f.hollowDone) {
    await UI.say(M, [t('d_afterStarter', { kin: '' })[1]]);
  } else if (!f.license) {
    await UI.say(M, t('d_return', { name }));
    const k = await UI.say(M, [t('d_whyQ')], t('d_whyA'));
    state.choices.why = k;
    await UI.say(M, [t('d_whyR', { name })[Math.max(0, k)]]);
    await UI.say(M, t('d_license', { name }));
    f.license = true; f.bondCount = 0; updateObjective(); healAll(); save();
  } else {
    healAll();
    await UI.say(M, (f.bondCount || 0) >= 2 ? t('d_maren_end', { name }) : t('d_rest'));
    UI.toast(t('healed')); save();
  }
}
function healAll() { state.party.forEach(k => (k.hp = maxHp(k))); if (!comp) spawnCompanion(); UI.renderParty(state); }

async function talk(n) {
  if (n.obj.userData.gesture) { n.obj.userData.gesture('talk', 2.5); n.obj.userData.express({ maren: 'happy', odo: 'sad', pip: 'happy', scout: 'angry', soldier: 'angry', corin: 'angry', tavi: 'sad' }[n.id] || 'neutral', 6); }
  if (['soldier', 'corin', 'tavi'].includes(n.id)) return talkThornwood(n.id);
  if (n.id === 'maren') return talkMaren();
  if (n.id.startsWith('folk')) return UI.say(t('villager'), [t('chat' + (1 + Math.floor(Math.random() * 8)))]);
  if (n.id.startsWith('duel_')) return talkDuelist(n.id);
  if (n.id === 'arena') return arenaTalk();
  if (n.id.startsWith('rival_')) { const r = RIVAL.find(q => 'rival_' + q.id === n.id); if (r && !rivalRun && !engaged) return rivalMeet(r); return; }
  if (['voss', 'wren', 'bram'].includes(n.id)) return talkAshveil(n.id);
  if (n.id === 'teo') return UI.say(speaker('teo'), t(state.flags.kharnoxDone ? 'd_teo2' : 'd_teo'));
  if (n.id === 'lune') { if (!state.flags.license) return UI.say(speaker('lune'), [t('d_luneBusy')]); return questTalk('lune'); }
  if (n.id === 'odo') { if (!state.flags.license) return UI.say(speaker('odo'), t('d_odo'));
    const c = await UI.say(speaker('odo'), [t('d_odoShop')], [t('buyPotion'), t('buyBerries'), t('buyOre'), t('odoQuest')]);
    const price = [2, 1, 3][c];
    if (c >= 0 && c < 3) { if ((state.shards || 0) < price) { SFX.play('fail'); return UI.say(speaker('odo'), [t('d_odoPoor')]); }
      addShards(-price); addItem(['potion', 'berry', 'ore'][c], c === 1 ? 3 : 1); return; }
    return questTalk('net'); }
  if (n.id === 'pip') { if (!state.flags.license) return UI.say(speaker('pip'), t('d_pip')); return questTalk('pip'); }
  if (n.id === 'scout') {
    await UI.say(speaker('scout'), t('d_scout'));
    if (state.choices.scout === undefined) {
      const k = await UI.say(speaker('scout'), [t('d_scoutQ')], t('d_scoutA'));
      state.choices.scout = k;
      await UI.say(speaker('scout'), [t('d_scoutR')[Math.max(0, k)]]); save();
    }
  }
}

const eyeOver = (w, col) => { if (!col) { if (w.warn) w.warn.visible = false; return; } if (!w.warn) { w.warn = new THREE.Sprite(WARN_MAT.clone()); w.warn.scale.set(0.55, 0.55, 1); scene.add(w.warn); } w.warn.visible = true; w.warn.material.color.set(col); w.warn.position.set(w.pos.x, height(w.pos.x, w.pos.z) + 0.5 + 1.7 * Math.max(0.8, w.size || 1), w.pos.z); };
// where the hero sits on a wild Kin: the same seats as for riding, measured on its real body
function wildSeat(w) {
  const cfg = w.seatCfg || (w.seatCfg = rideConfig({ obj: w.obj, kin: { species: w.species } })); w.obj.updateMatrixWorld(true); _bb.setFromObject(w.obj); const fx = Math.sin(w.yaw), fz = Math.cos(w.yaw), top = _bb.max.y + 1, sw = cfg.style === 'shoulders' ? Math.min(_bb.max.x - _bb.min.x, _bb.max.z - _bb.min.z) * 0.2 : 0, wd = Math.min(_bb.max.x - _bb.min.x, _bb.max.z - _bb.min.z) * 0.5, hits = [];
  const bx = w.pos.x + fx * cfg.off, bz = w.pos.z + fz * cfg.off; for (const [sd, o] of sw ? [[sw, 0], [-sw, 0], [sw, -0.15], [-sw, -0.15]] : [[0, 0], [0, -0.25], [0, 0.25]]) { _ray.set(V(bx + fz * sd + fx * o, top, bz - fx * sd + fz * o), V(0, -1, 0)); const h = _ray.intersectObject(w.obj, true)[0]; if (h) hits.push(h.point.y); }
  return { rel: (hits.length ? (sw ? Math.max(...hits) : hits.sort((p, q) => p - q)[hits.length >> 1]) : _bb.min.y + (_bb.max.y - _bb.min.y) * 0.7) - w.obj.position.y, off: cfg.off, straddle: THREE.MathUtils.clamp(Math.atan2(wd * cfg.spread + 0.1, 0.45), 0.3, 1.25) };
}
const taming = makeTaming({ player, t, SFX, UI, rand, flat, height, walkable, canGo, slideMove, turnTo, ease1, bodyR, moveVector, seat: wildSeat, warn: eyeOver, key: () => keyName(BINDS.act),
  shake: n => (shake = Math.max(shake, n)), spark: (p, col) => { ringFx(p, 1.8, col, 0.5); burstFx(V(p.x, height(p.x, p.z) + 0.8, p.z), col, 12, 0.1); },
  grip: (w, seat) => { const fx = Math.sin(w.yaw), fz = Math.cos(w.yaw), y = w.obj.position.y + seat + 0.12, x = player.obj.position.x + fx * 0.42, z = player.obj.position.z + fz * 0.42; _gl.set(x - fz * 0.2, y, z + fx * 0.2); _gr.set(x + fz * 0.2, y, z - fx * 0.2); reachArms(player.obj, { L: _gl, R: _gr }, 0.9); },
  brace: w => { player.yaw = Math.atan2(w.pos.x - player.pos.x, w.pos.z - player.pos.z); heroAct('cast_a_spell', 0.6); ringFx(player.pos, 3, '#ffd36e', 0.5); burstFx(V((w.pos.x + player.pos.x) / 2, height(player.pos.x, player.pos.z) + 1, (w.pos.z + player.pos.z) / 2), '#ffd36e', 16, 0.12); hitStop = 0.09; shake = Math.max(shake, 0.25); SFX.play('bigshot'); },
  bump: w => { hurtPlayer(16, w); player.vel && player.vel.set(Math.sin(w.yaw) * 7, 0, Math.cos(w.yaw) * 7); },
  offer: () => { const w = taming.on && taming.on.w, f = w && LIKES[w.species]; if (f && inv()[f] > 0) { inv()[f]--; UI.renderItems(inv(), useItem); } heroAct('cast_a_spell', 0.8); SFX.play('bond'); } });
// a Kin that has not noticed you, close by and not looking your way
const canSurprise = w => w.state === 'wander' && !w.story && !w.hollow && !w.chained && !w.trainer && !w.boss && !w.creation && !(w.fadeT > 0) && flat(w.pos, player.pos) < 1.9 + bodyR(w) && Math.cos(Math.atan2(player.pos.x - w.pos.x, player.pos.z - w.pos.z) - w.yaw) < 0.3;
async function tryBond(w) {
  const hpFrac = w.hp / w.maxHp;
  const trust = comp ? comp.kin.trust : 10;
  const way = wayOf(w), food = LIKES[w.species];
  const real = way === 'food' && !(inv()[food] > 0) ? (UI.toast(t('noFood', { kin: SPECIES[w.species].name, item: t('it_' + food) }), 3200), 'rings') : way;
  const opts = w.story ? { rings: 4, need: 2, tol: 24, dur: 1500 }
    : { rings: 4, need: 3, tol: Math.round(13 + (0.25 - hpFrac) * 40 + trust * 0.08 - Math.max(0, w.level - (comp ? comp.kin.level : 5)) * 2), dur: 1250 };
  if (w.sneaked) opts.tol = Math.max(opts.tol, 22);
  if (real !== 'rings') { if (engaged === w) engaged = null; player.sneak = real === 'quiet'; }
  const ok = real === 'rings' ? await UI.resonance(opts) : await taming.start(w, real);
  if (real === 'quiet') player.sneak = false;
  if (!ok && real !== 'rings') {
    SFX.play('fail'); w.sneaked = false;
    if (real === 'climb' || real === 'stand') { UI.toast(t(real === 'climb' ? 'thrownOff' : 'resFail'), 2400); w.hp = Math.min(w.maxHp, w.hp + w.maxHp * 0.15); w.state = 'aggro'; w.nextAtk = 1.6; if (!engaged) engaged = w; }
    else { UI.toast(t('ranOff', { kin: SPECIES[w.species].name }), 2400); w.state = 'wander'; w.hp = w.maxHp; w.shyT = 8; w.wanderTo = null; w.enraged = false; }
    return;
  }
  if (!ok) {
    SFX.play('fail');
    UI.toast(t('resFail'));
    if (!w.story) { w.state = 'aggro'; w.hp = Math.min(w.maxHp, w.hp + w.maxHp * 0.15); w.nextAtk = 1; }
    return;
  }
  const name = SPECIES[w.species].name;
  SFX.play('bond');
  if (w.chained) { burstFx(V(w.pos.x, height(w.pos.x, w.pos.z) + 0.8, w.pos.z), '#c0c4d0', 16, 0.1); UI.toast(t('chainBroken'), 2200); await UI.say('', [t('d_chainFreed')]); }
  if (w.hollow) {
    purifyModel(w.obj, w.species); w.hollow = false;
    burstFx(V(w.pos.x, height(w.pos.x, w.pos.z) + 0.8, w.pos.z), '#ffffff', 20, 0.12); ringFx(w.pos, 4, '#9ff0ff', 0.8);
    UI.toast(t('purified', { kin: name }));
    await UI.say('', t('d_purifiedBond'));
  }
  const k = makeKin(w.species, w.level); if (w.size && w.size !== 1 && !w.story) k.size = w.size; if (real !== 'rings') k.trust = Math.min(100, k.trust + 10); if (w.alpha) { giantMem()[w.alpha] = 'mine'; k.giant = true; setTimeout(() => { addShards(5); feat('giant'); }, 1800); } k.hp = Math.round(maxHp(k) * 0.5);
  state.party.push(k);
  if (state.party.length === 2) setTimeout(() => UI.toast(t('firstEcho', { kin: name }), 3200), 2600);
  if (w.story || Math.random() < 0.35) setTimeout(() => addShards(1), 1200);
  ringFx(w.pos, 2.5, '#ffd36e', 0.7); burstFx(V(w.pos.x, height(w.pos.x, w.pos.z) + 0.6, w.pos.z), '#ffd36e', 16);
  gainXP((8 + w.level * 3) * (w.alpha ? 3 : 1), !w.paid && !w.sneaked); w.paid = true;
  dexMark(w.species, true);
  if (w.elite) setTimeout(() => addShards(2), 1500);
  if (w.radiant) { setTimeout(() => addShards(3), 1500); feat('radiant'); }
  feat('bond');
  if (w.storyTag === 'bramKin') (state.qitems || (state.qitems = {})).bramKin = true;
  else if (w.storyTag) state.flags[w.storyTag] = true;
  else if (w.chained) state.flags.chainFreed = true;
  else if (w.story && !w.storyTag) state.flags.hollowDone = true;
  else if (state.flags.license) { state.flags.bondCount = (state.flags.bondCount || 0) + 1; if (state.flags.bondCount >= 2 && !state.flags.gateOpen) { state.flags.gateOpen = true; world.openGate(); setTimeout(() => UI.toast(t('gateOpened'), 3200), 2600); } }
  removeWild(w);
  UI.toast(t('bonded', { kin: name }), 2200); kinLoot(w);
  if (player.obj.userData.gesture) { player.obj.userData.gesture('cheer', 1.4); player.obj.userData.express('happy', 2.5); }
  UI.renderParty(state); updateObjective(); save();
}


// ---------- travel between the coast and the Thornwood ----------
let traveling = false;
function checkTravel() {
  if (traveling || dgn) return;
  const p = player.pos;
  // regions are joined by roads: walking from one into the next just changes the music and shows its name
  const g2 = region2At(p.x, p.z) || (xroadAt(p.x, p.z) && Math.abs(p.x) > 150 ? region2At(Math.sign(p.x) * 300, -400) : null);
  const reg = g2 ? g2.id : p.z > -200 ? 'coast' : p.z > -590 ? 'thorn' : 'ash';
  if (lastRegion && reg !== lastRegion && (reg === 'high' || reg === 'lake')) { SFX.music(reg === 'lake' ? 'coast' : 'forest'); UI.toast(t(reg === 'lake' ? 'areaLake' : 'areaHigh'), 2600); }
  else if (lastRegion && reg !== lastRegion) {
    if (reg === 'thorn') travel(p, 'forest', t('areaThornwood'), true);
    else if (reg === 'ash') travel(p, 'forest', t('areaAshveil'), true);
    else travel(p, 'coast', t('areaCoast'), true);
  }
  if (reg !== lastRegion) { lastRegion = reg; soundPlace(); }   // the new place is heard at once, also during its arrival scene
  // first steps on each road: the camera flies ahead to show where it leads
  const rd = roadAt(p.z);
  if (rd && !state.flags['road' + ROADS.indexOf(rd)] && phase === 'play' && !engaged) roadIntro(ROADS.indexOf(rd));
}
// which music and nature sounds belong to where the hero stands
let placeT = 0;
function soundPlace() {
  const z = player.pos.z, night = isNight(), calm = engaged && engaged.state === 'aggro' ? 0.5 : 1, N = {}, put = (n, v) => { N[n] = +(v * calm).toFixed(2); };
  if (dgn) { const f = dgn.puzzle === 'fire'; put(f ? 'lava' : 'cave', 0.75); return SFX.place('cave', N); }
  const ash = lastRegion ? lastRegion === 'ash' : inAshveil(z), wood = lastRegion ? lastRegion === 'thorn' : inThornwood(z);
  if (ash) { put('lava', 0.4); put('wind', 0.18); } else if (night) put('night', 0.5); else if (wood) put('forest', 0.5); else { put('wind', 0.28); put('forest', 0.16); }
  if (world.raining && !ash) put('rain', 0.7);
  SFX.place(ash ? 'ash' : null, N);
}
let lastRegion = null, vaultT = 0, stepT = 0;
async function roadIntro(i) {
  state.flags['road' + i] = true; save();
  const R = ROADS[i], p = player.pos.clone(), far = i === 0 ? -330 : -705;
  await cutscene(async () => {
    await shot(at(p.x + 5, height(p.x, p.z) + 6, p.z + 6), at(p.x, height(p.x, p.z) + 2, p.z - 20), at(roadCenter(R, (p.z + far) / 2) + 14, 30, (p.z + far) / 2 + 40), at(0, 4, far), 4.5);
    await sayDuring('', t(i === 0 ? 'd_road0' : 'd_road1', { name: state.name }), shot(at(roadCenter(R, (p.z + far) / 2) + 14, 30, (p.z + far) / 2 + 40), at(0, 4, far), at(p.x + 2, height(p.x, p.z) + 3, p.z + 6), at(p.x, height(p.x, p.z) + 1.2, p.z - 4), 3.5));
  });
}
// the first time you reach a land, on foot or by travel, its opening scene plays (it waits for a fight or a talk to end)
async function arriveScene() {
  const f = state.flags, z = player.pos.z, av = inAshveil(z), tw = !av && inThornwood(z);
  if (!(av && !f.avIntro) && !(tw && !f.twIntro)) return;
  if (engaged || phase !== 'play' || UI.isBusy() || race) { setTimeout(arriveScene, 1200); return; }
  if (av) { f.avIntro = true; respawnBramKin(); } else f.twIntro = true;
  save();
  await cutscene(async () => {
    const p = player.pos;
    if (av) {
      UI.actCard(t('act2'), t('act2Name'));
      await shot(at(p.x - 8, 24, p.z - 20), at(p.x, 6, p.z - 120), at(p.x + 4, 12, p.z - 8), at(p.x, 3, p.z - 40), 4.5);
      await sayDuring('', t('d_avIntro', { name: state.name }), shot(at(p.x + 4, 12, p.z - 8), at(p.x, 3, p.z - 40), at(p.x + 1.5, height(p.x, p.z) + 2.2, p.z + 4), at(p.x, height(p.x, p.z) + 1.2, p.z - 2), 3.5));
    } else {
      await shot(at(p.x + 6, 26, p.z - 30), at(p.x, 8, p.z - 60), at(p.x + 3, 14, p.z - 12), at(p.x, 4, p.z - 40), 4);
      await sayDuring('', t('d_twIntro', { name: state.name }), shot(at(p.x + 3, 14, p.z - 12), at(p.x, 4, p.z - 40), at(p.x + 1.5, height(p.x, p.z) + 2.2, p.z + 4), at(p.x, height(p.x, p.z) + 1.2, p.z - 2), 3.5));
    }
  });
}
async function travel(dest, music, title, walk = false) {
  traveling = true;
  if (walk) {   // arriving on foot: no fade, no jump
    if (music === 'forest' && inThornwood(dest.z) && !state.flags.twOpen) { state.flags.twOpen = true; updateObjective(); }
    if (inAshveil(dest.z) && !state.flags.avOpen) { state.flags.avOpen = true; updateObjective(); }
    SFX.music(music); UI.toast(title, 2600); traveling = false; save();
    arriveScene(); return;
  }
  phase = 'cutscene';
  await UI.fade(true);
  wilds.slice().forEach(w => removeWild(w)); engaged = null;
  projectiles.forEach(p => scene.remove(p.m)); projectiles = [];
  player.pos.set(dest.x, 0, dest.z); player.yaw = music === 'forest' ? Math.PI : 0;
  if (comp) comp.pos.set(dest.x + 1, 0, dest.z + (music === 'forest' ? 1.5 : -1.5));
  camYaw = music === 'forest' ? 0 : Math.PI; camTarget.set(dest.x, height(dest.x, dest.z) + 1.4, dest.z);
  if (inAshveil(dest.z)) { player.yaw = Math.PI; camYaw = 0; if (comp) comp.pos.set(dest.x + 1, 0, dest.z - 1.5); }
  if (dest === AV_PLACES.exit) { player.yaw = 0; camYaw = Math.PI; if (comp) comp.pos.set(dest.x + 1, 0, dest.z + 1.5); }
  if (music === 'forest' && !state.flags.twOpen) { state.flags.twOpen = true; updateObjective(); }
  if (inAshveil(dest.z) && !state.flags.avOpen) { state.flags.avOpen = true; updateObjective(); }
  if (!inThornwood(dest.z) && state.flags.metMaren && !state.flags.hollowDone) spawnStoryHollow();
  SFX.music(music);
  phase = 'play';
  await UI.fade(false);
  UI.toast(title, 2600);
  traveling = false; save();
  if (inAshveil(dest.z) && state.flags.avIntro) respawnBramKin();
  arriveScene();
}

// ---------- Thornwood story ----------
function checkShrine() {
  const f = state.flags;
  if (!inThornwood(player.pos.z) || f.sylvaraDone || !f.taviMet || wilds.some(w => w.boss)) return;
  if (flat(player.pos, TW_PLACES.shrine) < 15 && !UI.isBusy()) {
    const w = spawnWild('sylvara', 12, TW_PLACES.shrine.x, TW_PLACES.shrine.z - 2, { boss: true, story: true, aggroRange: 40, scale: 1.7 });
    w.zone = { x: TW_PLACES.shrine.x, z: TW_PLACES.shrine.z, r: 9 };
    w.yaw = Math.atan2(player.pos.x - w.pos.x, player.pos.z - w.pos.z); shake = 0.8; bossVoice(w);
    cutscene(async () => {
      const b = w.pos;
      await sayDuring('', t('d_sylvaraAppears'), shot(at(b.x + 5, 0.6, b.z + 9), at(b.x, 5, b.z), at(b.x + 2.5, 0.9, b.z + 6.5), at(b.x, 4.2, b.z), 4));
      UI.toast(t('bossName'), 2800);
      await shot(at(b.x + 2.5, 0.9, b.z + 6.5), at(b.x, 4.2, b.z), at(player.pos.x + 3, height(player.pos.x, player.pos.z) + 6, player.pos.z + 9), at(b.x, 2, b.z), 1.6);
    }).then(() => engage(w));
  }
}
async function talkThornwood(id) {
  const f = state.flags, name = state.name;
  if (id === 'soldier') {
    if (f.chainFreed || f.chainLeft) return UI.say(t('soldier'), [t(f.chainFreed ? 'd_soldierAngry' : 'd_soldierAfter')]);
    if (wilds.some(w => w.chained && !w.storyTag)) return UI.say(t('soldier'), [t('d_soldierFight')]);
    await UI.say(t('soldier'), t('d_soldier'));
    const k = await UI.say(t('soldier'), [t('d_soldierQ')], t('d_soldierA'));
    state.choices.chain = k;
    if (k === 0) {
      await UI.say(t('soldier'), [t('d_soldierFight')]);
      const w = spawnWild('fawnroot', 8, TW_PLACES.cage.x - 2.5, TW_PLACES.cage.z + 1.5, { chained: true, story: true, aggroRange: 12, displayName: t('chainedName') });
      w.zone = { x: TW_PLACES.cage.x - 2.5, z: TW_PLACES.cage.z + 1.5, r: 3 };
      engage(w);
    } else { f.chainLeft = true; await UI.say(t('soldier'), [t('d_soldierLeave')]); }
    save(); return;
  }
  if (id === 'corin') {
    if (f.corinBeat) return UI.say(t('corin'), [t('d_corinAfter', { name })]);
    if (wilds.some(w => w.trainer)) return;
    await UI.say(t('corin'), t('d_corin', { name }));
    const w = spawnWild('vaelynx', 10, TW_PLACES.corin.x + 2, TW_PLACES.corin.z - 2, { trainer: 'corin', story: true, stage: 1, path: 'fury', aggroRange: 15, displayName: 'Stormrend (Corin)' });
    w.zone = { x: TW_PLACES.corin.x + 2, z: TW_PLACES.corin.z - 2, r: 5 };
    w.atk *= 1.1; engage(w); UI.toast(t('corinBattle'), 2400);
    return;
  }
  if (id === 'tavi') {
    if (f.taviMet) return UI.say(t('tavi'), [t(f.sylvaraDone ? 'd_taviThanks' : 'd_taviAfter')]);
    await UI.say(t('tavi'), t('d_tavi'));
    const k = await UI.say(t('tavi'), [t('d_taviQ')], t('d_taviA'));
    state.choices.tavi = k;
    await UI.say(t('tavi'), [t('d_taviR')[Math.max(0, k)]]);
    f.taviMet = true; updateObjective(); save();
  }
}
async function corinYields(w) {
  phase = 'cutscene';
  const cn = npcs.find(n => n.id === 'corin'); if (cn && cn.obj.userData.express) cn.obj.userData.express('sad', 12);
  await UI.say(t('corin'), t('d_corinLose', { name: state.name }));
  const k = await UI.say(t('corin'), [t('d_corinQ')], t('d_corinA'));
  state.choices.corin = k;
  await UI.say(t('corin'), [t('d_corinR')[Math.max(0, k)]]);
  ringFx(w.pos, 2, '#8fb8ff', 0.6); removeWild(w);
  state.flags.corinBeat = true; gainXP(60); phase = 'play'; updateObjective(); save();
}
// Act 1's hook from the Story Bible: a masked member of the Choir saves the hero, says one line, and is gone
async function choirScene(b) {
  const p = player.pos, dx = b.x - p.x, dz = b.z - p.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, gp = height(p.x, p.z);
  const e = { pos: V(p.x + ux * 2.4, 0, p.z + uz * 2.4), yaw: Math.atan2(ux, uz), speed: 0, obj: buildHuman({ tripo: 'wren', gender: 'girl', skin: SKINS[0], hair: 'long', hairColor: '#e8e8f0', outfit: '#2a1a3a', cape: '#6a4a9a' }) };
  scene.add(e.obj); e.obj.visible = false; place(e, 1); e.obj.rotation.y = e.yaw; e.obj.userData.anim(0.02, 0);
  const head = e.obj.getObjectByName('Head');
  if (head) {   // the Choir's mask: pale, featureless but for two violet eyes
    e.obj.updateMatrixWorld(true); const h = head.getWorldPosition(V()); e.obj.worldToLocal(h);
    const mask = new THREE.Group(), shell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 20, 14, 0, Math.PI, 0.35, Math.PI * 0.68), new THREE.MeshToonMaterial({ color: '#efe8dc', side: THREE.DoubleSide })); shell.scale.set(0.82, 1.2, 0.8); mask.add(shell);
    const glow = new THREE.MeshBasicMaterial({ color: '#8f5cf0' });
    for (const s of [-1, 1]) { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 6), glow); eye.scale.set(1.7, 0.6, 0.6); eye.position.set(0.034 * s, 0.012, 0.074); eye.rotation.z = -0.2 * s; mask.add(eye); }
    const mark = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.05, 0.006), glow); mark.position.set(0, 0.062, 0.071); mark.rotation.x = -0.45; mask.add(mark);
    mask.position.set(h.x, h.y + 0.075, h.z + 0.075); e.obj.add(mask); e.obj.updateMatrixWorld(true); head.attach(mask);
  }
  let run = true; const tick = f => { if (run) { place(e, 0.016); e.obj.userData.anim(0.016, 0); requestAnimationFrame(tick); } }; requestAnimationFrame(tick);
  player.yaw = Math.atan2(ux, uz);
  // the rot lunges, and someone steps in
  const side = V(-uz, 0, ux), c = (f, s, y) => { const x = p.x + ux * f + side.x * s, z = p.z + uz * f + side.z * s; return V(x, Math.max(gp + y, height(x, z) + 0.35), z); };
  shake = 0.7; SFX.play('roar'); for (let i = 0; i < 5; i++) setTimeout(() => burstFx(V(b.x - ux * i * 1.1, height(b.x, b.z) + 1, b.z - uz * i * 1.1), '#a04cff', 14, 0.13), i * 130);
  await sayDuring('', [t('d_choir1')], shot(c(-3.2, 1.6, 2.2), c(6, 0, 1.4), c(-2.4, 1.3, 1.9), c(4, 0, 1.3), 2));
  e.obj.visible = true; player.obj.userData.act && player.obj.userData.act('hit_to_body', 0.9); e.obj.userData.act && e.obj.userData.act('cast_a_spell', 2.2);
  ringFx(e.pos, 5, '#cba6ff', 0.9); burstFx(V(e.pos.x, gp + 1.4, e.pos.z), '#e8d8ff', 34, 0.12); SFX.play('bond');
  await sayDuring('', [t('d_choir2')], shot(c(-2.2, 1.5, 1.7), c(2.4, 0, 1.3), c(-0.6, 1.9, 1.6), c(2.4, 0, 1.35), 2.4));
  e.yaw = Math.atan2(-ux, -uz);
  await sayDuring('', [t('d_choir3')], shot(c(0.5, 1, 1.55), c(2.4, 0, 1.4), c(0.95, 0.55, 1.52), c(2.4, 0, 1.42), 2.6));
  await UI.say('???', [t('d_choirSay')]);
  ringFx(e.pos, 3, '#cba6ff', 0.7); burstFx(V(e.pos.x, gp + 1.2, e.pos.z), '#cba6ff', 40, 0.12); run = false; scene.remove(e.obj); if (e.blob) scene.remove(e.blob);
  await sayDuring('', [t('d_choir4')], shot(c(-2.6, 1.4, 1.9), c(2, 0, 1.3), c(-4.2, 2.4, 3.2), c(4, 0, 1.6), 3));
}
async function answerSylvara(w) {
  phase = 'cutscene';
  await UI.say('Sylvara', t('d_sylvaraCalm'));
  const k = await UI.say('Sylvara', [t('d_sylvaraQ')], t('d_sylvaraA'));
  state.choices.sylvara = k;
  await UI.say('Sylvara', [t('d_sylvaraR')[Math.max(0, k)]]);
  for (let i = 0; i < 4; i++) setTimeout(() => ringFx(w.pos, 4 + i * 2, '#7be06a', 0.8), i * 250);
  burstFx(V(w.pos.x, height(w.pos.x, w.pos.z) + 2, w.pos.z), '#b8ffcf', 30, 0.15);
  removeWild(w);
  state.flags.sylvaraDone = true; feat('boss'); healAll(); gainXP(120);
  phase = 'play';
  addShards(2);
  await cutscene(async () => {
    const p = player.pos;
    await choirScene(w.pos);
    await sayDuring('', t('d_elaraClue', { name: state.name }), shot(at(p.x + 2, 1.6, p.z + 2.5), at(p.x, 1.2, p.z), at(p.x - 1, 6, p.z + 6), at(p.x, 14, p.z - 60), 7));
  });
  updateObjective(); save();
}

// ---------- world activities: herds, wildlife, elite Kin, treasures, lore stones, trainer duels ----------
const HERDS = [
  { species: 'fawnroot', x: -30, z: -20, n: 3, lv: [4, 6] }, { species: 'thalossk', x: 26, z: 36, n: 2, lv: [3, 5] },
  { species: 'fawnroot', x: -24, z: -372, n: 3, lv: [8, 10], flag: 'twOpen' }, { species: 'gloamkit', x: 30, z: -440, n: 2, lv: [9, 11], flag: 'twOpen' },
  { species: 'geyserpup', x: -24, z: -800, n: 3, lv: [12, 14], flag: 'avOpen' }, { species: 'magmaw', x: 14, z: -830, n: 2, lv: [13, 15], flag: 'avOpen' },
];
let herdT = 0;
function updateHerds(dt) {
  herdT -= dt; if (herdT > 0 || !state.flags.license) return; herdT = 3;
  for (const h of HERDS) {
    if (h.flag && !state.flags[h.flag]) continue;
    const near = Math.hypot(player.pos.x - h.x, player.pos.z - h.z);
    const alive = wilds.filter(w => w.herd === h);
    if (near > 60) { alive.forEach(w => { if (w.state === 'wander') removeWild(w); }); continue; }
    if (alive.length || near < 18) continue;
    for (let i = 0; i < h.n; i++) {
      const x = h.x + rand(-3, 3), z = h.z + rand(-3, 3); if (!walkable(x, z)) continue;
      const w = spawnWild(h.species, Math.round(rand(h.lv[0], h.lv[1])), x, z, { zone: { x: h.x, z: h.z, r: 6 } });
      w.herd = h; w.passive = true; w.zone = { x: h.x, z: h.z, r: 6 };
    }
  }
}
// birds circling overhead and fish leaping in the sea / streams
const critters = [];
{
  const birdM = new THREE.MeshBasicMaterial({ color: 0x2a2430, side: THREE.DoubleSide });
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.15, -0.45, 0.05, -0.1, 0, 0, -0.1, 0, 0, 0.15, 0.45, 0.05, -0.1, 0, 0, -0.1], 3));
  for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(bg, birdM); scene.add(b); critters.push({ kind: 'bird', m: b, a: rand(0, 6.28), r: rand(10, 26), h: rand(12, 20), sp: rand(0.15, 0.3), o: rand(0, 6), cx: rand(-8, 8), cz: rand(-8, 8) }); }
  const fishM = toon('#7ab8c8');
  for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 6), fishM); f.rotation.z = Math.PI / 2; f.visible = false; scene.add(f); critters.push({ kind: 'fish', m: f, t: rand(0, 4) }); }
}
function updateCritters(dt) {
  const p = player.pos, ash = inAshveil(p.z);
  for (const c of critters) {
    if (c.kind === 'bird') {
      c.a += c.sp * dt; c.m.visible = !ash;
      c.m.position.set(p.x + c.cx + Math.cos(c.a) * c.r, height(p.x, p.z) + c.h + Math.sin(c.a * 3 + c.o) * 0.6, p.z + c.cz + Math.sin(c.a) * c.r);
      c.m.rotation.y = -c.a; c.m.scale.y = 1 + Math.sin(elapsed * 9 + c.o) * 0.8;
    } else {
      c.t -= dt;
      if (c.t <= 0) {
        if (c.m.visible) { c.m.visible = false; c.t = rand(1.5, 4); continue; }
        const a = rand(0, 6.28), r = rand(6, 16), x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r;
        if (height(x, z) < WATER_Y - 0.3 && !ash) { c.m.visible = true; c.x0 = x; c.z0 = z; c.dir = rand(0, 6.28); c.t = 0.9; c.T = 0.9; burstFx(V(x, WATER_Y, z), '#e8fbff', 5, 0.06); } else c.t = 0.5;
      }
      if (c.m.visible) { const k = 1 - c.t / c.T; c.m.position.set(c.x0 + Math.cos(c.dir) * k * 1.6, WATER_Y + Math.sin(k * Math.PI) * 1.1, c.z0 + Math.sin(c.dir) * k * 1.6); c.m.rotation.y = -c.dir; c.m.rotation.x = (k - 0.5) * 2; }
    }
  }
}
// elite Kin: rare, glowing, tougher, drop Primal Shards
// Radiant Kin: a rare golden glow and sparkles; bonding one gives Primal Shards
function makeRadiant(w) {
  w.radiant = true; w.displayName = t('radiantName', { kin: SPECIES[w.species].name });
  w.obj.traverse(o => { if (o.isMesh && o.material && o.material.emissive) { o.material = o.material.clone(); o.material.emissive.set('#ffcf4a'); o.material.emissiveIntensity = 0.35; } });
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xffe08a, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(2.4, 2.4, 1); glow.position.y = 0.8; w.obj.add(glow);
}
// ---------- achievements: little goals with rewards ----------
const FEATS = { bond: [1, 5, 15], knockout: [5, 25, 60], chest: [3, 8, 14], radiant: [1, 3, 6], pick: [5, 20, 50], lore: [3, 6, 10], camp: [2, 5, 9], boss: [1, 2], cup: [1, 3, 6], race: [1, 5, 10], giant: [1, 3, 7], master: [1, 5, 15] };
function feat(k, n = 1) {
  const c = state.feats || (state.feats = {}); c[k] = (c[k] || 0) + n;
  const tier = FEATS[k].indexOf(c[k]); if (tier < 0) return;
  const reward = [1, 2, 4][tier];
  setTimeout(() => { UI.toast(t('featDone', { what: t('feat_' + k, { n: c[k] }), n: reward }), 3200); SFX.play('quest'); addShards(reward); }, 2200);
}
// ---------- world events: now and then something happens nearby ----------
let eventT = 140, shower = null;
function updateEvents(dt) {
  if (shower) {   // a Shard Shower: glowing shards fall nearby for a minute; walk over them to collect
    shower.t -= dt;
    shower.bits.forEach(b => { if (!b.got) { b.m.rotation.y += dt * 2; if (b.y > 0) { b.y = Math.max(0, b.y - dt * 9); b.m.position.y = height(b.x, b.z) + 0.5 + b.y; }
      if (Math.hypot(b.x - player.pos.x, b.z - player.pos.z) < 1.4) { b.got = true; scene.remove(b.m); state.shards = (state.shards || 0) + 1; SFX.play('shard'); UI.renderParty(state); } } });
    if (shower.t <= 0 || shower.bits.every(b => b.got)) { shower.bits.forEach(b => scene.remove(b.m)); shower = null; }
    return;
  }
  if ((eventT -= dt) > 0 || engaged || phase !== 'play') return;
  eventT = 200 + Math.random() * 160;
  const a = Math.random() * 6.28, cx = player.pos.x + Math.cos(a) * 18, cz = player.pos.z + Math.sin(a) * 18, bits = [];
  for (let i = 0; i < 6; i++) { const x = cx + (Math.random() - 0.5) * 16, z = cz + (Math.random() - 0.5) * 16; if (!walkable(x, z)) continue;
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), toon('#9ff0ff', 0x40c0ff, 1.6)); m.scale.y = 1.6; scene.add(m); bits.push({ m, x, z, y: 14 + i * 2 }); m.position.set(x, 30, z); }
  if (!bits.length) return;
  shower = { t: 60, bits, x: cx, z: cz }; UI.toast(t('evShower'), 3200); SFX.play('goal');
}
function makeElite(w) {
  w.elite = true; w.maxHp = Math.round(w.maxHp * 1.8); w.hp = w.maxHp; w.atk *= 1.25; w.def *= 1.2; w.level += 4;
  w.displayName = t('eliteName', { kin: SPECIES[w.species].name });
  w.obj.scale.multiplyScalar(ELITE_S);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.05, 6, 32), new THREE.MeshBasicMaterial({ color: 0xffd36e, transparent: true, opacity: 0.8 }));
  halo.rotation.x = Math.PI / 2; halo.position.y = 0.05; w.obj.add(halo); w.halo = halo;
}
// treasures and lore stones
const SPOTS = [
  { id: 't1', kind: 'chest', x: -46, z: 22 }, { id: 't2', kind: 'chest', x: 38, z: -32 }, { id: 't3', kind: 'chest', x: 34, z: -360 },
  { id: 't4', kind: 'chest', x: -34, z: -446 }, { id: 't5', kind: 'chest', x: 46, z: -770 }, { id: 't6', kind: 'chest', x: -36, z: -840 },
  { id: 'l1', kind: 'lore', x: -20, z: -24 }, { id: 'l2', kind: 'lore', x: 22, z: 10 }, { id: 'l3', kind: 'lore', x: 10, z: -390 },
  { id: 'l4', kind: 'lore', x: -16, z: -430 }, { id: 'l5', kind: 'lore', x: -8, z: -760 }, { id: 'l6', kind: 'lore', x: 20, z: -846 },
  // the wider world
  { id: 't7', kind: 'chest', x: -330, z: -430 }, { id: 't8', kind: 'chest', x: -262, z: -352 }, { id: 't9', kind: 'chest', x: 308, z: -406 },
  { id: 't10', kind: 'chest', x: 286, z: -390 }, { id: 't11', kind: 'chest', x: 18, z: -150 }, { id: 't12', kind: 'chest', x: -150, z: -412 },
  { id: 'l7', kind: 'lore', x: -300, z: -400 }, { id: 'l8', kind: 'lore', x: -330, z: -370 }, { id: 'l9', kind: 'lore', x: 314, z: -388 },
  { id: 'l10', kind: 'lore', x: 0, z: -600 },
  { id: 't13', kind: 'chest', x: -72, z: -132 }, { id: 't14', kind: 'chest', x: 88, z: -262 }, { id: 't15', kind: 'chest', x: -88, z: -540 }, { id: 't16', kind: 'chest', x: 96, z: -640 },
  { id: 't17', kind: 'chest', x: -168, z: -452 }, { id: 't18', kind: 'chest', x: 172, z: -350 }, { id: 't19', kind: 'chest', x: -98, z: -206 }, { id: 't20', kind: 'chest', x: 104, z: -118 },
];
const spotObjs = [];
for (const sp of SPOTS) {
  { const p = freeNear(sp.x, sp.z); sp.x = p.x; sp.z = p.z; }   // on dry land, clear of trees and ruins
  const g = new THREE.Group();
  if (sp.kind === 'chest') {
    const base = inked(new THREE.BoxGeometry(0.9, 0.5, 0.6), toon('#6a4428')); base.position.y = 0.25; g.add(base);
    const lid = inked(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 10, 1, false, 0, Math.PI), toon('#7a5230')); lid.rotation.z = Math.PI / 2; lid.position.y = 0.5; g.add(lid); g.userData.lid = lid;
    const band = inked(new THREE.BoxGeometry(0.95, 0.08, 0.65), toon('#e8c060', 0x8a6010, 0.5)); band.position.y = 0.42; g.add(band);
  } else {
    const st = inked(new THREE.BoxGeometry(0.7, 1.8, 0.35), toon('#8a8478')); st.position.y = 0.9; st.rotation.z = 0.06; g.add(st);
    const rune = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.9), new THREE.MeshBasicMaterial({ color: 0x9ff0ff, transparent: true, opacity: 0.8 })); rune.position.set(0, 1.0, 0.18); g.add(rune); g.userData.rune = rune;
  }
  const spark = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.8, 24), new THREE.MeshBasicMaterial({ color: sp.kind === 'chest' ? 0xffd36e : 0x9ff0ff, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
  spark.rotation.x = -Math.PI / 2; spark.position.y = 0.05; g.add(spark); g.userData.spark = spark;
  g.position.set(sp.x, height(sp.x, sp.z), sp.z); g.rotation.y = rand(0, 6.28); scene.add(g);
  world.colliders.push({ x: sp.x, z: sp.z, r: 0.5 });
  spotObjs.push({ sp, g });
}
const found = () => state.found || (state.found = {});
// vault chests: a strong elite Kin guards them; beat it before the chest will open
const VAULTS = { t5: 'quartzback', t6: 'magmaw', t7: 'quartzback', t9: 'geyserpup', t12: 'vaelynx' };
const guards = {};
function updateVaults() {
  for (const [id, sp] of Object.entries(VAULTS)) {
    const s0 = SPOTS.find(x => x.id === id); if (!s0 || found()[id]) continue;
    const g = guards[id], near = Math.hypot(s0.x - player.pos.x, s0.z - player.pos.z) < 35;
    if (near && (!g || !wilds.includes(g))) {
      if (g && g.state === 'flee') continue;
      const w = spawnWild(sp, 14 + Math.round(Math.abs(s0.z) / 120), s0.x + 3, s0.z + 3, { zone: { x: s0.x, z: s0.z, r: 5 }, aggroRange: 11 });
      if (w) { makeElite(w); guards[id] = w; }
    }
  }
}
const vaultLocked = sp => { const g = guards[sp.id]; return VAULTS[sp.id] && g && wilds.includes(g) && g.state !== 'flee'; };
function updateSpots() {
  const nt = isNight();
  for (const { sp, g } of spotObjs) {
    if (sp.kind === 'lore' && g.userData.rune && nt && !(state.nightLore || {})[sp.id]) { g.userData.spark.visible = true; g.userData.rune.material.opacity = 0.75 + Math.sin(elapsed * 4) * 0.25; continue; } g.userData.spark.visible = !found()[sp.id]; if (g.userData.rune) g.userData.rune.material.opacity = found()[sp.id] ? 0.25 : 0.6 + Math.sin(elapsed * 3) * 0.3; if (g.userData.lid) g.userData.lid.rotation.x = found()[sp.id] ? -1.1 : 0; }
}
async function useSpot(o) {
  const { sp } = o; if (found()[sp.id] && sp.kind === 'chest') return;
  if (sp.kind === 'chest' && vaultLocked(sp)) { SFX.play('fail'); UI.toast(t('vaultGuarded'), 2200); return; }
  if (sp.kind === 'chest') {
    found()[sp.id] = true; SFX.play('chest'); burstFx(V(sp.x, height(sp.x, sp.z) + 0.8, sp.z), '#ffd36e', 18, 0.1);
    feat('chest');
    const n = VAULTS[sp.id] ? 3 : 2; addShards(n); gainXP(25); UI.toast(t('chestFound', { n }), 2400);
    addItem('potion', 1); if (VAULTS[sp.id]) addItem('ore', 2); else addItem('berry', 2);
  } else {
    const first = !found()[sp.id]; found()[sp.id] = true;
    await UI.say(t('loreStone'), isNight() ? [...t('lore_' + sp.id), ...t('loreN_' + sp.id)] : t('lore_' + sp.id));
    if (isNight() && !(state.nightLore || (state.nightLore = {}))[sp.id]) { state.nightLore[sp.id] = 1; addShards(1); UI.toast(t('nightLore'), 2200); }
    if (first) { feat('lore'); gainXP(15); const n = SPOTS.filter(s => s.kind === 'lore' && found()[s.id]).length; UI.toast(t('loreCount', { n, all: SPOTS.filter(s => s.kind === 'lore').length }), 2200); }
  }
  save();
}
// trainer duels: tamers on the roads who want to test you
const DUELISTS = [
  { id: 'nia', name: 'Nia', look: { gender: 'girl', skin: SKINS[2], hair: 'long', hairColor: '#3a2a1a', outfit: '#3aa0a8', scarf: '#f2b632' }, x: -8, z: -30, kin: 'thalossk', lv: 7, flag: 'license' },
  { id: 'rook', name: 'Rook', look: { gender: 'boy', skin: SKINS[1], hair: 'spiky', hairColor: '#1a1a22', outfit: '#4a3a6a', cape: '#2a1a3a' }, x: 6, z: -366, kin: 'gloamkit', lv: 11, flag: 'twOpen' },
  { id: 'ivy', name: 'Ivy', look: { gender: 'girl', skin: SKINS[0], hair: 'bun', hairColor: '#7a4a2a', outfit: '#5a8a3a', scarf: '#c98a2a' }, x: 14, z: -424, kin: 'mossgrim', lv: 12, flag: 'twOpen' },
  { id: 'sera', name: 'Sera', look: { gender: 'girl', skin: SKINS[3], hair: 'short', hairColor: '#e8e8e8', outfit: '#8a3a2a', armor: true }, x: -10, z: -726, kin: 'quartzback', lv: 15, flag: 'avOpen' },
];
for (const d of DUELISTS) { if (!walkable(d.x, d.z)) { d.x += 3; } addNpc('duel_' + d.id, d.look, { x: d.x, z: d.z }, rand(0, 6), () => !!state.flags[d.flag]); }
async function talkDuelist(id) {
  const d = DUELISTS.find(q => 'duel_' + q.id === id), beat = (state.duels || (state.duels = {}))[d.id];
  if (beat) return UI.say(d.name, [t('duel_' + d.id + '_after')]);
  if (wilds.some(w => w.trainer)) return;
  await UI.say(d.name, [t('duel_' + d.id)]);
  const k = await UI.say(d.name, [t('duelQ')], t('duelA'));
  if (k !== 0) return UI.say(d.name, [t('duelNo')]);
  const w = spawnWild(d.kin, d.lv, d.x + 2.5, d.z - 2, { trainer: 'duel:' + d.id, story: true, aggroRange: 15, displayName: `${SPECIES[d.kin].name} (${d.name})` });
  w.zone = { x: d.x + 2.5, z: d.z - 2, r: 6 }; engage(w); UI.toast(t('duelStart', { name: d.name }), 2200);
}
async function duelYields(w) {
  const d = DUELISTS.find(q => 'duel:' + q.id === w.trainer);
  phase = 'cutscene';
  await UI.say(d.name, [t('duel_' + d.id + '_win', { name: state.name })]);
  ringFx(w.pos, 2, '#ffd36e', 0.6); removeWild(w);
  state.duels[d.id] = 1; gainXP(40 + d.lv * 4, true); addShards(1);
  phase = 'play'; save();
}

// ---------- Chapter 2: the Ashveil Wastes ----------
function checkAshveil() {
  const f = state.flags, p = player.pos;
  if (!inAshveil(p.z) || UI.isBusy()) return;
  if (!f.journal && flat(p, AV_PLACES.elaraCamp) < 3.5) {
    f.journal = true; save();
    cutscene(async () => {
      const E = AV_PLACES.elaraCamp;
      await sayDuring('', t('d_journal', { name: state.name }), shot(at(E.x - 4, height(E.x, E.z) + 2, E.z + 3), at(E.x - 1.5, height(E.x, E.z) + 0.6, E.z), at(E.x - 2.5, height(E.x, E.z) + 1.4, E.z + 1.2), at(E.x - 1.5, height(E.x, E.z) + 0.6, E.z), 6));
    }).then(() => { addShards(1); updateObjective(); });
    return;
  }
  const ready = f.vossDone && f.journal && f.surgeDone && !f.kharnoxDone;
  if (ready && flat(p, AV_PLACES.forge) < 16 && !wilds.some(w => w.boss)) {
    const G = AV_PLACES.forge;
    const w = spawnWild('kharnox', 16, G.x, G.z - 3, { boss: true, story: true, aggroRange: 45, scale: 1.8 });
    w.zone = { x: G.x, z: G.z, r: 11 };
    w.yaw = Math.atan2(p.x - w.pos.x, p.z - w.pos.z); shake = 1; SFX.play('roar');
    cutscene(async () => {
      const b = w.pos;
      await sayDuring('', t('d_kharnoxAppears'), shot(at(b.x + 6, 0.8, b.z + 10), at(b.x, 5, b.z), at(b.x + 3, 1.2, b.z + 7), at(b.x, 4.5, b.z), 4));
      UI.toast(t('bossNameK'), 2800);
    }).then(() => engage(w));
  }
}
async function talkAshveil(id) {
  const f = state.flags, name = state.name;
  if (id === 'voss') {
    if (f.vossDone) return UI.say(t('voss'), [t(state.choices.voss === 0 ? 'd_vossAfterFree' : 'd_vossAfterKeep')]);
    if (wilds.some(w => w.trainer === 'voss')) return;
    await UI.say(t('voss'), t('d_voss', { name }));
    const k = await UI.say(t('voss'), [t('d_vossQ')], t('d_vossA'));
    state.choices.voss = k;
    if (k === 0) {
      await UI.say(t('voss'), [t('d_vossFight')]);
      const B = AV_PLACES.bastion;
      const w = spawnWild('bastion', 14, B.x, B.z, { trainer: 'voss', story: true, aggroRange: 16, scale: 1.7, displayName: t('chainedBastion') });
      w.zone = { x: B.x, z: B.z, r: 6 }; engage(w);
    } else { await UI.say(t('voss'), [t('d_vossKeep')]); f.vossDone = true; gainXP(40); updateObjective(); }
    save(); return;
  }
  if (id === 'wren') {
    if (f.surgeDone) return UI.say(t('wren'), [t('d_wrenAfter', { name })]);
    if (wilds.some(w => w.storyTag === 'surgeDone')) return;
    await UI.say(t('wren'), t('d_wren', { name }));
    shake = 0.6; SFX.play('roar'); UI.toast(t('hollowSurge'), 2600);
    const W = AV_PLACES.wren;
    const w = spawnWild('magmaw', 13, W.x + 4, W.z - 3, { hollow: true, story: true, aggroRange: 18, scale: 1.25 });
    w.storyTag = 'surgeDone'; w.zone = { x: W.x + 4, z: W.z - 3, r: 5 }; engage(w);
    spawnWild('ashwisp', 12, W.x - 4, W.z - 4, { hollow: true, aggroRange: 14 });
    return;
  }
  if (id === 'bram') return questTalk('bram');
}
async function vossYields(w) {
  phase = 'cutscene';
  const vn = npcs.find(n => n.id === 'voss'); if (vn && vn.obj.userData.express) vn.obj.userData.express('sad', 14);
  ringFx(w.pos, 3, '#c0c4d0', 0.8); burstFx(V(w.pos.x, height(w.pos.x, w.pos.z) + 1, w.pos.z), '#c0c4d0', 20, 0.1);
  UI.toast(t('chainBroken'), 2200);
  await UI.say(t('voss'), t('d_vossFreed', { name: state.name }));
  removeWild(w);
  state.flags.vossDone = true; gainXP(90); addShards(1); phase = 'play'; updateObjective(); save();
}
async function answerKharnox(w) {
  phase = 'cutscene';
  await UI.say('Kharnox', t('d_kharnoxCalm'));
  const k = await UI.say('Kharnox', [t('d_kharnoxQ')], t('d_kharnoxA'));
  state.choices.kharnox = k;
  await UI.say('Kharnox', [t('d_kharnoxR')[Math.max(0, k)]]);
  for (let i = 0; i < 4; i++) setTimeout(() => ringFx(w.pos, 4 + i * 2, '#ff8a3a', 0.8), i * 250);
  burstFx(V(w.pos.x, height(w.pos.x, w.pos.z) + 2, w.pos.z), '#ffd0a0', 30, 0.15);
  removeWild(w);
  state.flags.kharnoxDone = true; feat('boss'); healAll(); gainXP(200); addShards(3);
  phase = 'play';
  await cutscene(async () => {
    const p = player.pos;
    await sayDuring('', t('d_ch2End', { name: state.name }), shot(at(p.x + 2, height(p.x, p.z) + 1.6, p.z + 2.5), at(p.x, height(p.x, p.z) + 1.2, p.z), at(p.x - 2, height(p.x, p.z) + 9, p.z + 8), at(p.x, 6, p.z - 70), 8));
  });
  updateObjective(); save();
}

// ---------- side quests ----------
const QUESTS = {
  net:   { giver: 'odo',  reward: { xp: 40, shards: 1 } },
  pip:   { giver: 'pip',  reward: { xp: 30, trust: 8 } },
  lune:  { giver: 'lune', reward: { xp: 60, shards: 1 } },
  bram:  { giver: 'bram', reward: { xp: 80, shards: 2 } },
};
const QUEST_ITEMS = [
  { quest: 'net', id: 'net', x: 26, z: 30, col: '#c8a060' },
  { quest: 'lune', id: 'm1', x: -30, z: -382, col: '#7affd0' },
  { quest: 'lune', id: 'm2', x: 24, z: -404, col: '#7affd0' },
  { quest: 'lune', id: 'm3', x: -12, z: -438, col: '#7affd0' },
];
const qs = id => (state.quests || (state.quests = {}))[id] || 'none';   // none | active | done
function setQuest(id, s) { (state.quests || (state.quests = {}))[id] = s; save(); }
const itemMeshes = QUEST_ITEMS.map(it => {
  const g = new THREE.Group();
  const core = new THREE.Mesh(it.id === 'net' ? new THREE.TorusGeometry(0.3, 0.08, 6, 12) : new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: it.col }));
  g.add(core);
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.6, 24), new THREE.MeshBasicMaterial({ color: it.col, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
  halo.rotation.x = -Math.PI / 2; halo.position.y = -0.4; g.add(halo);
  g.position.set(it.x, height(it.x, it.z) + 0.6, it.z); g.visible = false; scene.add(g);
  return { it, g };
});
function updateQuestItems(dt) {
  const got = state.qitems || (state.qitems = {});
  for (const { it, g } of itemMeshes) {
    g.visible = qs(it.quest) === 'active' && !got[it.id];
    if (!g.visible) continue;
    g.rotation.y += dt * 1.5; g.position.y = height(it.x, it.z) + 0.6 + Math.sin(elapsed * 2 + it.x) * 0.12;
    if (flat(g.position, player.pos) < 1.6) {
      got[it.id] = true; SFX.play('bond'); burstFx(g.position.clone(), it.col, 12);
      const n = QUEST_ITEMS.filter(q => q.quest === it.quest && got[q.id]).length, all = QUEST_ITEMS.filter(q => q.quest === it.quest).length;
      UI.toast(t('qGot_' + it.quest, { n, all }), 2200); save();
    }
  }
}
const questItemsDone = q => QUEST_ITEMS.filter(i => i.quest === q).every(i => (state.qitems || {})[i.id]);
function rewardQuest(id) {
  const r = QUESTS[id].reward;
  setQuest(id, 'done'); gainXP(r.xp); if (r.shards) addShards(r.shards);
  if (r.trust) state.party.forEach(k => (k.trust = Math.min(100, k.trust + r.trust)));
  UI.toast(t('questDone', { q: t('q_' + id) }), 2800); SFX.play('quest'); UI.renderParty(state); save();
}
async function questTalk(id) {
  const who = t(QUESTS[id].giver), s = qs(id);
  if (s === 'done') return UI.say(who, [t('qd_' + id + '_after')]);
  if (s === 'none') {
    await UI.say(who, t('qd_' + id + '_ask'));
    const k = await UI.say(who, [t('qAccept')], t('qAcceptA'));
    if (k !== 0) return UI.say(who, [t('qd_later')]);
    setQuest(id, 'active'); UI.toast(t('questNew', { q: t('q_' + id) }), 2600);
    if (id === 'bram' && !(state.qitems || {}).bramKin) {
      const B = AV_PLACES.bramKin;
      const w = spawnWild('magmaw', 12, B.x, B.z, { chained: true, story: true, aggroRange: 10, displayName: t('chainedMagmaw') });
      w.storyTag = 'bramKin'; w.zone = { x: B.x, z: B.z, r: 3 };
    }
    return;
  }
  // active: is it finished?
  const done = id === 'pip' ? state.party.some(k => k.species === 'thalossk')
    : id === 'bram' ? !!(state.qitems || {}).bramKin : questItemsDone(id);
  if (!done) return UI.say(who, [t('qd_' + id + '_wait')]);
  await UI.say(who, t('qd_' + id + '_done', { name: state.name }));
  rewardQuest(id);
}
function respawnBramKin() {
  if (qs('bram') !== 'active' || (state.qitems || {}).bramKin || !inAshveil(player.pos.z) || wilds.some(w => w.storyTag === 'bramKin')) return;
  const B = AV_PLACES.bramKin;
  const w = spawnWild('magmaw', 12, B.x, B.z, { chained: true, story: true, aggroRange: 10, displayName: t('chainedMagmaw') });
  w.storyTag = 'bramKin'; w.zone = { x: B.x, z: B.z, r: 3 };
}

// ---------- Kin Dex ----------
const portraitCache = {};
function kinPortrait(sp) {
  if (portraitCache[sp]) return portraitCache[sp];
  const S = 160, rt = new THREE.WebGLRenderTarget(S, S);
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#b9a9d8');
  sc.add(new THREE.HemisphereLight(0xfff4e0, 0x403060, 3.2)); const dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(2, 3, 3); sc.add(dl);
  const o = buildKin(sp, { scale: 1 }); sc.add(o);
  const box = new THREE.Box3().setFromObject(o), c = box.getCenter(new THREE.Vector3()), r = box.getSize(new THREE.Vector3()).length() * 0.55;
  const cam = new THREE.PerspectiveCamera(35, 1, 0.05, 100); cam.position.set(c.x + r * 1.2, c.y + r * 0.5, c.z + r * 2.2); cam.lookAt(c);
  const prevTone = renderer.toneMapping;
  renderer.setRenderTarget(rt); renderer.render(sc, cam); renderer.setRenderTarget(null);
  const px = new Uint8Array(S * S * 4); renderer.readRenderTargetPixels(rt, 0, 0, S, S, px);
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d'), img = g.createImageData(S, S);
  for (let y = 0; y < S; y++) img.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);
  g.putImageData(img, 0, 0);
  rt.dispose(); renderer.toneMapping = prevTone;
  return (portraitCache[sp] = cv.toDataURL());
}
function dexMark(sp, bonded) {
  const d = state.dex || (state.dex = { seen: {}, bonded: {} });
  if (!d.seen[sp]) d.seen[sp] = 1;
  if (bonded && !d.bonded[sp]) { d.bonded[sp] = 1; UI.toast(t('dexNew', { kin: SPECIES[sp].name }), 2000); setTimeout(checkSets, 2200); }
}
// Kin Dex sets: bond every Kin of one Lineage for a reward
const setOf = ty => Object.keys(SPECIES).filter(s => !SPECIES[s].boss && SPECIES[s].type === ty);
function checkSets() {
  const d = state.dex || { bonded: {} }, got = state.sets || (state.sets = {});
  for (const ty of Object.keys(TYPES)) {
    const all = setOf(ty); if (got[ty] || !all.length || !all.every(s => d.bonded[s])) continue;
    got[ty] = 1; const name = TYPES[ty][getLang()] || TYPES[ty].en;
    UI.toast(t('setDone', { set: name }), 3200); SFX.play('quest'); addShards(4); addItem('ore', 2); addItem('potion', 1); gainXP(80); feat('lore'); save();
  }
}
let menuTab = 'party';
// ---------- the Kin Index: every creature has its own page and its own goals; finish them all to master it ----------
function kinLog(sp) { const L = state.kinLog || (state.kinLog = {}); return L[sp] || (L[sp] = { calm: 0, trust: 0, stage: 0, done: {} }); }
function kinGoals(sp) {
  const d = state.dex || { seen: {}, bonded: {} }, g = (state.kinLog || {})[sp] || { calm: 0, trust: 0, stage: 0 }, boss = SPECIES[sp].boss;
  const G = [['meet', d.seen[sp] ? 1 : 0, 1], ['calm', g.calm, boss ? 1 : 3]];
  if (!boss) G.push(['bond', d.bonded[sp] ? 1 : 0, 1], ['trust', g.trust, 50], ['wake1', g.stage >= 1 ? 1 : 0, 1], ['wake2', g.stage >= 2 ? 1 : 0, 1]);
  return G.map(([id, n, of]) => ({ id, n: Math.min(n, of), of, ok: n >= of }));
}
const kinMastered = sp => kinGoals(sp).every(g => g.ok);
let indexT = 0;
function checkIndex(dt) {
  if ((indexT -= dt) > 0) return; indexT = 2;
  for (const k of state.party) { const g = kinLog(k.species); g.trust = Math.max(g.trust, k.trust || 0); g.stage = Math.max(g.stage, kinStage(k)); }
  if (engaged || UI.isBusy()) return;
  for (const sp of Object.keys(state.kinLog || {})) { if (!SPECIES[sp]) continue; const g = kinLog(sp); g.done = g.done || {};
    for (const q of kinGoals(sp)) { if (!q.ok || g.done[q.id] || q.id === 'meet') { continue; } g.done[q.id] = 1; UI.toast(t('idxGoal', { kin: SPECIES[sp].name, goal: t('goal_' + q.id, { n: q.of }) }), 2800); SFX.play('goal'); return; }   // one message at a time
    if (kinMastered(sp) && !g.master) { g.master = 1; addShards(SPECIES[sp].boss ? 3 : 5); addItem('potion', 1); UI.toast(t('idxMaster', { kin: SPECIES[sp].name }), 3400); SFX.play('quest'); FX.rise(V(player.pos.x, height(player.pos.x, player.pos.z), player.pos.z), '#ffd36e'); feat('master'); save(); return; } }
}
const HOMES = {};   // where each Kin lives, read from the real spawn areas
for (const z of ZONES) { const G = region2At(z.x, z.z), n = G ? (G.id === 'lake' ? 'areaLake' : 'areaHigh') : z.z > -86 ? 'areaCoast' : z.z <= -700 ? 'areaAshveil' : Math.abs(z.x) <= 80 && z.z <= -320 && z.z >= -480 ? 'areaThornwood' : 'areaWilds'; (HOMES[z.species] || (HOMES[z.species] = new Set())).add(n); }
let dexOpen = null;
const bar = (n, of) => `<span class="gbar"><i style="width:${Math.round(n / of * 100)}%"></i></span>`;
function renderDex() {
  const L = getLang(), d = state.dex || { seen: {}, bonded: {} }, list = Object.keys(SPECIES);
  const num = sp => '#' + String(list.indexOf(sp) + 1).padStart(2, '0');
  if (dexOpen && d.seen[dexOpen]) {
    const sp = dexOpen, S = SPECIES[sp], T = TYPES[S.type], an = AWAKEN_NAMES[sp], G = kinGoals(sp), homes = S.boss ? '' : [...(HOMES[sp] || [])].map(h => t(h)).join(' · ');
    return `<div class="dexpage"><button class="dexback">← ${t('back')}</button><div class="dexhead" style="border-color:${T.color}"><img class="dexpic big" data-sp="${sp}" alt="${S.name}"><div><small>${num(sp)}${NIGHT_ONLY.includes(sp) ? ' · ' + t('dexNight') : ''}</small><h3>${S.name}${kinMastered(sp) ? ` <span class="medal">★ ${t('idxMastered')}</span>` : ''}</h3><small>${T[L] || T.en} · ${t('dexOrigin')}: ${S.origin || '?'}</small>${homes ? `<br><small>${t('dexHome')}: ${homes}</small>` : ''}</div></div>`
      + `<p>${S[L] || S.en}</p><div class="mrow"><small>HP ${S.hp} · ${t('stAtk')} ${S.atk} · ${t('stDef')} ${S.def} · ${t('stSpd')} ${S.spd}</small><br><small>${S.moves.map(m => MOVES[m][L]).join(' · ')}</small>${an && d.bonded[sp] ? `<br><small>☾ ${an.calm.join(' → ')} · ✹ ${an.fury.join(' → ')}</small>` : ''}</div>`
      + `<h4>${t('idxGoals')} ${G.filter(g => g.ok).length}/${G.length}</h4>` + G.map(g => `<div class="goal${g.ok ? ' ok' : ''}"><span>${g.ok ? '✓' : '◇'} ${t('goal_' + g.id, { n: g.of })}</span>${g.of > 1 ? `<small>${Math.round(g.n)}/${g.of}</small>${bar(g.n, g.of)}` : ''}</div>`).join('') + '</div>';
  }
  dexOpen = null;
  const nB = Object.keys(d.bonded).length, nAll = list.filter(s => !SPECIES[s].boss).length, nM = list.filter(kinMastered).length;
  const sets = Object.keys(TYPES).map(ty => { const all = setOf(ty); return all.length ? `<span class="lin" style="border-color:${TYPES[ty].color}">${TYPES[ty][L] || TYPES[ty].en} ${all.filter(s => d.bonded[s]).length}/${all.length}${(state.sets || {})[ty] ? ' ✓' : ''}</span>` : ''; }).filter(Boolean).join(' ');
  return `<div class="mrow">${icon('stone')} ${t('dexCount', { n: nB, all: nAll })} · ★ ${t('idxMasterCount', { n: nM, all: list.length })}<br><small>${t('setsTitle')}: ${sets}</small></div><div class="dexgrid">` + list.map(sp => {
    const S = SPECIES[sp]; if (!d.seen[sp]) return `<div class="dexcard unk"><div class="dexpic unk">?</div><b>${num(sp)}</b><small>???</small></div>`;
    const G = kinGoals(sp), n = G.filter(g => g.ok).length;
    return `<button class="dexcard${n === G.length ? ' gold' : ''}" data-open="${sp}" style="border-color:${TYPES[S.type].color}"><img class="dexpic" data-sp="${sp}" alt=""><b>${S.name}</b><small>${n === G.length ? '★' : d.bonded[sp] ? '◆' : '◇'} ${n}/${G.length}</small>${bar(n, G.length)}</button>`;
  }).join('') + '</div>';
}
function renderFeats() {
  const c = state.feats || {}; let got = 0, all = 0;
  const rows = Object.entries(FEATS).map(([k, T]) => { const n = c[k] || 0, i = T.findIndex(x => n < x), tier = i < 0 ? T.length : i, of = T[Math.min(tier, T.length - 1)]; got += tier; all += T.length;
    return `<div class="mrow feat${tier === T.length ? ' ok' : ''}"><b>${'★'.repeat(tier)}${'☆'.repeat(T.length - tier)}</b> ${t('feat_' + k, { n: of })}<br><small>${Math.min(n, of)}/${of}</small>${bar(Math.min(n, of), of)}</div>`; });
  return `<div class="mrow">★ ${t('featCount', { n: got, all })}</div>` + rows.join('');
}
function renderQuests() {
  const ids = Object.keys(QUESTS).filter(id => qs(id) !== 'none');
  if (!ids.length) return `<div class="mrow">${t('qNone')}</div>`;
  return ids.map(id => `<div class="mrow">${qs(id) === 'done' ? '✓' : '◇'} <b>${t('q_' + id)}</b><br><small>${t('qh_' + id)}</small></div>`).join('');
}

// ---------- screens ----------
function showScreen(id) { ['title', 'creator', 'starter', 'menu'].forEach(s => $(s).classList.toggle('hidden', s !== id)); }

function setupTitle() {
  $('btn-continue').disabled = $('btn-load').disabled = !hasSave();
  $('btn-new').onclick = () => { SFX.start(); openSlots('new'); };
  $('btn-load').onclick = () => { SFX.start(); openSlots('load'); };
  $('btn-continue').onclick = () => { SFX.start(); const i = latestSlot(SPECIES, freshState()); if (i && loadSlot(i)) startPlay(); };
  $('slot-back').onclick = closeSlots;
  document.querySelectorAll('button.lang').forEach(b => (b.onclick = () => { setLang(b.dataset.lang); refreshTexts(); }));
}
// Save slot list on the title screen. mode 'new': pick where a new game is saved; 'load': load or delete.
let slotMode = null, slotSure = null;
function openSlots(mode) { slotMode = mode; slotSure = null; $('title').classList.add('slots-open'); renderSlots(); }
function closeSlots() { slotMode = null; $('title').classList.remove('slots-open'); $('btn-continue').disabled = $('btn-load').disabled = !hasSave(); }
function renderSlots() {
  $('slot-title').textContent = t(slotMode === 'new' ? 'slotPickNew' : 'loadGame');
  const loc = getLang() === 'fr' ? 'fr-FR' : 'en-GB', rows = [];
  for (let i = 1; i <= SLOTS; i++) {
    const s = slotInfo(i, SPECIES, freshState()), used = !s.empty;
    let info = s.empty ? t('slotEmpty') : s.corrupt ? t('slotDamaged')
      : `<b>${esc(s.name)}</b> · ${kinName({ species: s.species, stage: 0 })} ${t('slotLv', { n: s.level })} · ${t('slotKin', { n: s.party })}<br><small>${new Date(s.savedAt).toLocaleString(loc, { dateStyle: 'medium', timeStyle: 'short' })}</small>`;
    let btns = '';
    if (slotMode === 'new') btns = `<button data-act="use" data-i="${i}">${slotSure === 'use' + i ? t('slotOverwrite') : t('slotUse')}</button>`;
    else {
      if (s.name) btns += `<button data-act="load" data-i="${i}">${t('slotLoad')}</button>`;
      if (used) btns += `<button data-act="del" data-i="${i}" class="danger">${slotSure === 'del' + i ? t('slotDeleteSure') : t('slotDelete')}</button>`;
    }
    rows.push(`<div class="slot-row"><div class="slot-n">${t('slotN', { n: i })}</div><div class="slot-info">${info}</div><div class="slot-btns">${btns}</div></div>`);
  }
  $('slot-rows').innerHTML = rows.join('');
  $('slot-rows').querySelectorAll('button').forEach(b => (b.onclick = () => slotAction(b.dataset.act, +b.dataset.i)));
}
function slotAction(act, i) {
  const used = !slotInfo(i, SPECIES, freshState()).empty;
  if (act === 'load') { if (loadSlot(i)) { closeSlots(); startPlay(); } return; }
  if ((act === 'del' || (act === 'use' && used)) && slotSure !== act + i) { slotSure = act + i; renderSlots(); return; } // tap twice to erase
  if (act === 'del') { deleteSlot(i); slotSure = null; if (!hasSave()) return closeSlots(); renderSlots(); return; }
  if (act === 'use') { slot = i; state = freshState(); closeSlots(); openCreator(); }
}
const esc = x => String(x).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function refreshTexts() {
  applyDom();
  if (phase === 'play' || phase === 'menu') { updateObjective(); UI.renderMoves(comp ? comp.kin : null); UI.renderParty(state); }
  if (phase === 'creator') buildCreatorOptions();
  if (phase === 'menu') renderMenu();
  if (slotMode) renderSlots();
}

function buildCreatorOptions() {
  const L = state.look;
  const opt = (id, items, key, label, swatch = false) => {
    const el = $(id); el.innerHTML = '';
    items.forEach(v => {
      const b = document.createElement('button');
      if (swatch) b.style.background = v; else b.textContent = t(label ? label(v) : v);
      b.classList.toggle('on', L[key] === v);
      b.onclick = () => { L[key] = v; if (key === 'gender' && L.hair === 'short' && v === 'girl') L.hair = 'long'; buildCreatorOptions(); rebuildPlayer(); };
      el.appendChild(b);
    });
  };
  opt('cc-gender', ['boy', 'girl'], 'gender');
  if (hasTripoPeople()) {
    // ready-made characters: pick one of three looks per gender
    if (!L.tripo || !L.tripo.startsWith(L.gender)) L.tripo = L.gender + '1';
    const el = $('cc-hair'); el.innerHTML = '';
    [1, 2, 3].forEach(n => { const b = document.createElement('button'); b.textContent = t('lookN', { n }); b.classList.toggle('on', L.tripo === L.gender + n);
      b.onclick = () => { L.tripo = L.gender + n; buildCreatorOptions(); rebuildPlayer(); }; el.appendChild(b); });
    ['cc-skin', 'cc-haircolor', 'cc-outfit'].forEach(id => { $(id).style.display = 'none'; const lb = $(id).previousElementSibling; if (lb) lb.style.display = 'none'; });
    const hl = $('cc-hair').previousElementSibling; if (hl) hl.textContent = t('lookLabel');
    return;
  }
  opt('cc-skin', SKINS, 'skin', null, true);
  opt('cc-hair', ['short', 'long', 'spiky', 'bun'], 'hair');
  opt('cc-haircolor', HAIRCOLORS, 'hairColor', null, true);
  opt('cc-outfit', OUTFITS, 'outfit', null, true);
}
function openCreator() {
  phase = 'creator'; showScreen('creator');
  $('cc-name').value = state.name;
  buildCreatorOptions(); rebuildPlayer();
  player.pos.set(PLACES.start.x, 0, PLACES.start.z); player.yaw = 0.9;
  $('cc-done').onclick = () => {
    state.name = ($('cc-name').value || 'Ren').trim().slice(0, 14) || 'Ren';
    startPlay(true);
  };
}

let starterImgs = null;
function makeStarterImages() {
  if (starterImgs) return starterImgs;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(260, 150);
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xffffff, 0x554477, 1.8));
  const dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(2, 3, 3); sc.add(dl);
  const cam = new THREE.PerspectiveCamera(35, 260 / 150, 0.1, 50);
  starterImgs = {};
  for (const s of STARTERS) {
    const m = buildKin(s); m.rotation.y = 0.6; sc.add(m);
    cam.position.set(0, 1.1, 3.1); cam.lookAt(0, 0.5, 0);
    r.render(sc, cam); starterImgs[s] = r.domElement.toDataURL(); sc.remove(m);
  }
  r.dispose();
  return starterImgs;
}
function chooseStarter() {
  return new Promise(resolve => {
    const prev = phase; phase = 'starter'; showScreen('starter');
    const imgs = makeStarterImages(), L = getLang();
    $('starter-cards').innerHTML = STARTERS.map(s => {
      const sp = SPECIES[s], ty = TYPES[sp.type];
      return `<div class="scard" data-s="${s}"><img src="${imgs[s]}" style="width:100%;height:150px;object-fit:contain"><h3>${sp.name}</h3><span class="type" style="background:${ty.color};color:#1a1030">${ty[L]}</span><p>${sp[L]}</p></div>`;
    }).join('');
    $('starter-cards').querySelectorAll('.scard').forEach(c => (c.onclick = () => { showScreen(null); phase = prev; resolve(c.dataset.s); }));
  });
}

function startPlay(isNew = false) {
  showScreen(null);
  rebuildPlayer();
  UI.renderItems(inv(), useItem); UI.playerHp(state.php ?? 100);
  player.pos.set(state.pos.x, 0, state.pos.z);
  wilds.slice().forEach(removeWild);
  if (comp) { scene.remove(comp.obj); comp = null; }
  { const d = state.dex || (state.dex = { seen: {}, bonded: {} }); state.party.forEach(k => { d.seen[k.species] = d.bonded[k.species] = 1; }); }
  phase = 'play';
  $('hud').classList.remove('hidden');
  if (state.party.length) { if (!activeKin() || activeKin().hp <= 0) state.active = Math.max(0, state.party.findIndex(k => k.hp > 0)); spawnCompanion(); }
  else UI.renderMoves(null);
  if (state.flags.metMaren && !state.flags.hollowDone) spawnStoryHollow();
  world.openGate();   // open world: the north gate never blocks the way
  SFX.music(inThornwood(player.pos.z) ? 'forest' : 'coast');
  spawnShards();
  UI.renderParty(state); updateObjective(); UI.setTether(tether);
  if (isNew) {
    camYaw = -2.3; save();
    cutscene(async () => {
      UI.toast(t('areaCoast'), 3200);
      UI.actCard(t('act1'), t('act1Name'));
      await shot(V(40, 18, 70), V(0, 2, 0), V(-12, 9, 40), at(-30, 6, 22), 4.5);
      await shot(V(-12, 9, 40), at(-30, 6, 22), at(player.pos.x + 4, 2.4, player.pos.z + 5), at(player.pos.x, 1.4, player.pos.z), 2.5);
    });
  }
}

// ---------- the bag and the camp workshop (menu tabs) ----------
let bagSel = 'berry';
const atCamp = () => CAMPS.some(c => Math.hypot(c.x - player.pos.x, c.z - player.pos.z) < 5);
function bagHtml() {
  const I = inv(), q = quick(), k = bagSel, D = ITEMS[k], have = I[k] || 0, g = gearOn(); let b = '';
  if (D.use) b += `<button class="bagbtn" data-act="use" ${have ? '' : 'disabled'}>${t(D.cat === 'fight' ? 'bagThrow' : 'bagUse')}</button>`;
  if (D.cat === 'gear') b += `<button class="bagbtn" data-act="wear" ${have ? '' : 'disabled'}>${t(g[D.who] === k ? 'bagOff' : 'bagWear')}</button>`;
  if (D.use) b += `<br><small>${t('bagQuick')}</small> ` + QUICK_KEYS.map((n, i) => `<button class="bagbtn alt${q[i] === k ? ' sel' : ''}" data-q="${i}">${n}</button>`).join('');
  return `<div class="bagdet">${itemPic(k, '4.4em')}<div><b>${t('it_' + k)}</b> x${have}<p>${t('itd_' + k)}</p>${b}</div></div>` + CATS.map(c => `<div class="bagsec"><b>${t('cat_' + c)}</b></div><div class="baggrid">` + Object.keys(ITEMS).filter(x => ITEMS[x].cat === c).map(x => `<button class="bagit${x === k ? ' on' : ''}${I[x] ? '' : ' none'}" data-it="${x}">${g[ITEMS[x].who] === x ? `<em>${t('bagWorn')}</em>` : q.includes(x) ? `<em>${QUICK_KEYS[q.indexOf(x)]}</em>` : ''}<i>${I[x] || 0}</i>${itemPic(x, '2.9em')}<span>${t('it_' + x)}</span></button>`).join('') + '</div>').join('');
}
function craftHtml() {
  const I = inv(), camp = atCamp();
  return `<div class="mrow">${t(camp ? 'craftHere' : 'craftAway')}</div>` + RECIPES.map((r, i) => { const own = ITEMS[r.id].cat === 'gear' && I[r.id];
    return `<div class="recipe">${itemPic(r.id, '3.2em')}<div><b>${t('it_' + r.id)}${r.n > 1 ? ' x' + r.n : ''}</b><br><small>${t('itd_' + r.id)}</small><div class="needs">${Object.entries(r.need).map(([k, n]) => `<span class="${(I[k] || 0) >= n ? '' : 'no'}" title="${t('it_' + k)}">${itemPic(k, '1.7em')}${I[k] || 0}/${n}</span>`).join('')}</div></div><button class="bagbtn" data-make="${i}" ${camp && canMake(r, I) ? '' : 'disabled'}>${t(own ? 'craftOwned' : 'craftMake')}</button></div>`; }).join('');
}
function wireBag() {
  const M = $('menu-party'), on = (sel, fn) => M.querySelectorAll(sel).forEach(b => (b.onclick = () => fn(b))), again = () => { const y = $('menu').scrollTop; renderMenu(); $('menu').scrollTop = y; };
  on('[data-it]', b => { bagSel = b.dataset.it; again(); $('menu').scrollTop = 0; });
  on('[data-q]', b => { const q = quick(), i = +b.dataset.q, was = q.indexOf(bagSel); if (was === i) return; if (was >= 0) q[was] = q[i]; q[i] = bagSel; state.quick = q; UI.renderItems(inv(), useItem); SFX.play('ui'); save(); again(); });   // two slots swap, so nothing is lost
  on('[data-act=use]', () => { if (ITEMS[bagSel].cat === 'fight') toggleMenu(); useItem(bagSel); if (phase === 'menu') again(); });
  on('[data-act=wear]', () => { const g = gearOn(), w = ITEMS[bagSel].who; g[w] = g[w] === bagSel ? null : bagSel; SFX.play('gear'); save(); again(); });
  on('[data-make]', b => { const r = RECIPES[+b.dataset.make], I = inv(); if (!atCamp() || !canMake(r, I)) return; for (const [k, n] of Object.entries(r.need)) I[k] -= n; addItem(r.id, r.n); if (ITEMS[r.id].cat === 'gear' && !gearOn()[ITEMS[r.id].who]) gearOn()[ITEMS[r.id].who] = r.id; SFX.play('craft'); save(); again(); });
}
function renderMenu() {
  const L = getLang();
  const ek = echoKin();
  const row = (k, i) => {
    const isP = i === state.active, isE = ek === k;
    let btns = '';
    if (!isP && k.hp > 0 && !(engaged && engaged.state === 'aggro')) btns += `<button class="lead" data-i="${i}">★ ${t('makePartner')}</button>`;
    if (!isP && !isE) btns += ` <button class="echo" data-i="${i}">◇ ${t('makeEcho')}</button>`;
    if (awakenState(k, state.shards) === 'ok') btns += ` <button class="grow" data-i="${i}">✦ ${t('awakenBtn')}</button>`;
    const req = nextAwaken(k);
    const role = isP ? `<span style="color:#8a5608">★ ${t('partner')}</span>` : isE ? `<span style="color:#1b6a80">◇ ${t('echo')}</span>` : '';
    const path = k.path ? ` · ${t(k.path === 'calm' ? 'calmName' : 'furyName')}` : '';
    const grow = req ? `<br><small>${t('awakenNext', { lv: req.level, tr: req.trust, sh: req.shards })}</small>` : `<br><small>${t('awakenMax')}</small>`;
    const job = k.job && CAMPS[+k.job.slice(1)] ? ` · ${t('atWork', { camp: campName(+k.job.slice(1)) })}` : '', won = k.wins ? ` · ${t('winsN', { n: k.wins, p: Math.min(30, k.wins) })}` : '';
    return `<div class="mrow">${role} <b>${kinName(k)}</b> <small>${TYPES[SPECIES[k.species].type][L]}${path} · ${t('lv')} ${k.level} · HP ${Math.max(0, Math.round(k.hp))}/${maxHp(k)} · ${t('trust')} ${k.trust} · ${t('sizeN', { n: Math.round((k.size || 1) * 100) })} · XP ${Math.round(k.xp)}/${xpToNext(k.level)}${won}${job}</small> ${btns}${grow}</div>`;
  };
  const tabs = `<div class="mtabs">${['party', 'bag', 'craft', 'dex', 'feats', 'quests'].map(k => `<button class="mtab${menuTab === k ? ' on' : ''}" data-tab="${k}">${t('tab_' + k)}</button>`).join('')}</div>`;
  if (menuTab === 'bag' || menuTab === 'craft') { $('menu-party').innerHTML = tabs + (menuTab === 'bag' ? bagHtml() : craftHtml()); $('menu-party').querySelectorAll('.mtab').forEach(b => (b.onclick = () => { menuTab = b.dataset.tab; renderMenu(); })); wireBag(); return; }
  if (menuTab !== 'party') {
    $('menu-party').innerHTML = tabs + (menuTab === 'dex' ? renderDex() : menuTab === 'feats' ? renderFeats() : renderQuests());
    $('menu-party').querySelectorAll('.mtab').forEach(b => (b.onclick = () => { menuTab = b.dataset.tab; renderMenu(); }));
    $('menu-party').querySelectorAll('[data-open]').forEach(b => (b.onclick = () => { dexOpen = b.dataset.open; renderMenu(); $('menu').scrollTop = 0; }));
    $('menu-party').querySelectorAll('.dexback').forEach(b => (b.onclick = () => { dexOpen = null; renderMenu(); }));
    $('menu-party').querySelectorAll('img.dexpic').forEach(im => setTimeout(() => { try { im.src = kinPortrait(im.dataset.sp); } catch (e) {} }, 0));
    return;
  }
  $('menu-party').innerHTML = tabs + `<div class="mrow">◆ ${t('shards')}: <b>${state.shards || 0}</b></div>` + state.party.map(row).join('');
  $('menu-party').querySelectorAll('.mtab').forEach(b => (b.onclick = () => { menuTab = b.dataset.tab; renderMenu(); }));
  $('menu-party').querySelectorAll('button:not(.mtab)').forEach(b => {
    b.style.cssText = 'margin:3px 0 0 6px;padding:3px 8px;border-radius:7px;border:1px solid #ffd36e;background:#2c1f5c;color:#fff';
    b.onclick = () => {
      const i = +b.dataset.i;
      if (b.classList.contains('lead')) { if (state.echo === i) state.echo = state.active; state.active = i; spawnCompanion(); }
      if (b.classList.contains('echo')) { state.echo = i; delete state.party[i].job; }
      if (b.classList.contains('grow')) { toggleMenu(); askAwaken(state.party[i]); return; }
      UI.renderParty(state); renderMenu();
    };
  });
}
function toggleMenu() {
  if (phase === 'play') { phase = 'menu'; showScreen('menu'); renderMenu(); }
  else if (phase === 'menu') { phase = 'play'; showScreen(null); }
}
$('btn-menu').onclick = toggleMenu;
$('menu-close').onclick = toggleMenu;
$('menu-save').onclick = () => save(true);
$('menu-settings').onclick = () => openSettings();
// Settings screen hooks
function setGraphicsMode(v) {
  autoMode = v === 'auto'; if (!autoMode) quality = v; resScale = 1;
  try { localStorage.setItem('pb_quality_mode', autoMode ? 'auto' : 'manual'); localStorage.setItem('pb_quality', quality); } catch (e) {}
  applyQuality();
}
initSettings({
  getGraphics: () => ({ mode: autoMode ? 'auto' : quality, level: quality, gpu: SOFT_GPU ? '' : GPU_NAME.replace(/^ANGLE \([^,]*, */, '').replace(/ (Direct3D|vs_|\(0x|OpenGL).*$/, '').replace(/, or similar.*/, '').replace(/[<>&]/g, '').slice(0, 60) }),
  setGraphics: setGraphicsMode, applyGraphics: () => applyQuality(),
  setLang: l => { setLang(l); refreshTexts(); }, canFullscreen: () => !!document.fullscreenEnabled,
  onClose: () => { if (phase === 'menu') renderMenu(); },
});

// ---------- cutscenes: letterbox + camera moves ----------
let camShot = null;
const at = (x, yOff, z) => V(x, height(x, z) + yOff, z);
const ease = k => k * k * (3 - 2 * k);
// three different moves in a row: a big Lineage finisher with its own camera moment
function finisher(target) {
  heroAct('cast_a_spell', 1.1);
  const type = SPECIES[comp.kin.species].type, col = TYPES[type].color, c = target.pos.clone();
  UI.toast(t('finisher_' + type), 1600); speak(t('finisher_' + type), 'narrator');
  slowMo = 0.9; shake = 0.8; hitStop = 0.12; finisherCam = 1.2;
  setTimeout(() => {
    const g = V(c.x, height(c.x, c.z), c.z);
    FX.area(type, g, 5.5); ringFx(c, 5.5, col, 0.7); burstFx(g.clone().setY(g.y + 1), col, 40, 0.2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; burstFx(V(g.x + Math.cos(a) * 3, g.y + 0.5, g.z + Math.sin(a) * 3), col, 10, 0.15); }
    SFX.play('slam'); UI.flash(col, 0.35);
    for (const w of wilds) if (flat(w.pos, c) <= 6 && w.state === 'aggro') hitWild(w, 75, type);
  }, 350);
}
let finisherCam = 0;
let cutSkip = false;   // Esc, Enter or the Skip button jumps to the end of a cutscene
function shot(fromPos, fromLook, toPos, toLook, dur) {
  if (cutSkip) return Promise.resolve();
  return new Promise(res => { camShot = { fp: fromPos, fl: fromLook, tp: toPos, tl: toLook, dur, t: 0, res }; });
}
function skipCutscene() { if (document.getElementById('skipcut').classList.contains('hidden') || cutSkip) return; cutSkip = true; UI.setSkip(true); if (camShot) { const r = camShot.res; camShot = null; r && r(); } }
addEventListener('keydown', e => { if (e.code === 'Escape' || e.code === 'Enter') skipCutscene(); });
addEventListener('click', e => { if (e.target.closest && e.target.closest('button') && !e.target.closest('[data-act], [data-make], [data-q]')) SFX.play('ui'); }, true);
$('skipcut').addEventListener('click', e => { e.stopPropagation(); skipCutscene(); });
async function cutscene(fn) {
  const prev = phase === 'cutscene' ? 'play' : phase;
  phase = 'cutscene'; $('bars').classList.add('on'); $('hud').classList.add('dim'); cutSkip = false; $('skipcut').classList.remove('hidden');
  try { await fn(); } finally {
    cutSkip = false; UI.setSkip(false); $('skipcut').classList.add('hidden');
    camShot = null; $('bars').classList.remove('on'); $('hud').classList.remove('dim');
    camTarget.set(player.pos.x, height(player.pos.x, player.pos.z) + 1.4, player.pos.z);
    phase = prev === 'menu' ? 'play' : prev;
  }
}
// a line of dialogue while the camera keeps moving
const sayDuring = (who, lines, move) => Promise.all([move, UI.say(who, lines)]);

// ---------- conversations: who is talking, where they look, and a camera that frames them ----------
let convoK = 0, convoE = null; const convoPos = V(), convoLook = V(), _cp = V(), _cl = V(); let convoSide = 1, convoFor = null;
const headY = n => (n.obj.scale.y || 1) * 1.5;
function speakerBody() {
  const who = UI.isBusy() ? UI.talkState.who : null; if (!who) return null;
  if (who === 'Sylvara' || who === 'Kharnox') return wilds.find(w => w.boss) || null;
  let best = null, bd = 9;
  for (const n of npcs) { const d = flat(n.pos, player.pos); if (d >= bd || !n.obj.visible) continue;
    const id = n.id, hit = t(id) === who || (id.startsWith('folk') && who === t('villager')) || (id === 'arena' && who === t('arenaMaster')) || (id.startsWith('rival_') && who === t('rivalName')) || (id.startsWith('duel_') && d < 5);
    if (hit) { best = n; bd = d; } }
  return best;
}
function updateConvo(dt) {
  const n = speakerBody(), T = UI.talkState;
  if (convoE && convoE !== n && convoE.obj.userData) convoE.obj.userData.talking = false;
  convoE = n;
  if (n) n.obj.userData.talking = T.typing;
  // the hero faces whoever speaks; on their own they glance at the Kin they fight, a person nearby, or their partner
  let look = null;
  if (n) { look = V(n.pos.x, height(n.pos.x, n.pos.z) + (n.boss ? 3.5 : headY(n)), n.pos.z); if (!player.sitOn && !riding && !player.speed) player.yaw = Math.atan2(n.pos.x - player.pos.x, n.pos.z - player.pos.z); }
  else if (engaged && engaged.state !== 'flee') look = V(engaged.pos.x, height(engaged.pos.x, engaged.pos.z) + 0.9, engaged.pos.z);
  else { let bd = 5; for (const q of npcs) { if (!q.obj.visible) continue; const d = flat(q.pos, player.pos); if (d < bd) { bd = d; look = V(q.pos.x, height(q.pos.x, q.pos.z) + headY(q), q.pos.z); } }
    if (!look && comp && !riding && player.speed < 0.5 && Math.sin(elapsed * 0.35) > 0.3) look = V(comp.pos.x, height(comp.pos.x, comp.pos.z) + 0.7, comp.pos.z); }
  if (player.obj) player.obj.userData.lookTo = look;
  const hp = V(player.pos.x, height(player.pos.x, player.pos.z) + 1.5, player.pos.z);
  for (const q of npcs) if (q.obj.visible) q.obj.userData.lookTo = flat(q.pos, player.pos) < 7 ? hp : null;
  if (comp) comp.obj.userData.lookTo = engaged && engaged.state !== 'flee' ? V(engaged.pos.x, height(engaged.pos.x, engaged.pos.z) + 0.6, engaged.pos.z) : player.speed < 0.5 ? hp : null;
  for (const w of wilds) if (w.obj.visible) w.obj.userData.lookTo = flat(w.pos, player.pos) < (w.boss ? 25 : 8) ? hp : null;
  if (phase === 'play') $('hud').classList.toggle('dim', !!n);
  // grass bends away from the eight nearest bodies, so small Kin can be seen in a meadow
  if (quality !== 'min') { const F = LIGHTFX.uFeet.value, L = [player, comp, ...wilds, ...npcs].filter(e => e && e.obj && e.obj.visible !== false && flat(e.pos, player.pos) < 26).sort((a, b) => flat(a.pos, player.pos) - flat(b.pos, player.pos));
    for (let i = 0; i < 8; i++) { const e = L[i]; if (e) F[i].set(e.pos.x, e.pos.z, e === player || e.home ? 0.6 : Math.max(0.9, Math.min(4, bodyR(e) * 1.5))); else F[i].set(1e5, 1e5, 1); } }
  if (n && phase !== 'title' && phase !== 'creator') {
    frameConvo(n, T.choosing);
    // the partner steps out of the picture, to the hero's far side, and listens
    if (comp && !riding && !n.boss) { let dx = player.pos.x - n.pos.x, dz = player.pos.z - n.pos.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const g = V(player.pos.x + dx * 0.5 + dz * convoSide * 1.5, 0, player.pos.z + dz * 0.5 - dx * convoSide * 1.5), d = flat(g, comp.pos);
      if (d > 0.15 && d < 12) { const s = Math.min(d, dt * 4.5) / d; comp.pos.x += (g.x - comp.pos.x) * s; comp.pos.z += (g.z - comp.pos.z) * s; }
      comp.yaw = Math.atan2(n.pos.x - comp.pos.x, n.pos.z - comp.pos.z); place(comp, dt); }
  }
}
// over the shoulder: the speaker while they talk, the hero while you choose. The dialogue box covers the bottom, so faces sit high.
function frameConvo(n, choosing) {
  let dx = player.pos.x - n.pos.x, dz = player.pos.z - n.pos.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
  const A = choosing && !n.boss ? player : n, B = A === n ? player : n, s = A === n ? 1 : -1, h = n.boss ? 0 : A === player ? 1.5 : headY(n);
  const spot = side => { const px = -dz * side, pz = dx * side;
    return n.boss ? V(n.pos.x + dx * 9 + px * 3, 0, n.pos.z + dz * 9 + pz * 3) : V(A.pos.x + dx * s * 2.1 + px * 1.05, 0, A.pos.z + dz * s * 2.1 + pz * 1.05); };
  // how much is in the way from that side: lamps, walls or fences beside the camera or on the line to the face
  const crowd = p => { let k = 0; const vx = A.pos.x - p.x, vz = A.pos.z - p.z, L2 = vx * vx + vz * vz || 1;
    for (const c of world.colliders) { if (Math.abs(c.x - p.x) > 5 || Math.abs(c.z - p.z) > 5) continue; const u = Math.max(0, Math.min(0.85, ((c.x - p.x) * vx + (c.z - p.z) * vz) / L2)), d = Math.hypot(p.x + vx * u - c.x, p.z + vz * u - c.z) - (c.camR || c.r); if (d < 0.8) k += 0.8 - d; }
    return k; };
  if (convoFor !== A) { convoFor = A; convoSide = crowd(spot(1)) <= crowd(spot(-1)) + 0.05 ? 1 : -1; }
  const p = spot(convoSide), gA = height(A.pos.x, A.pos.z);
  p.y = Math.max(height(p.x, p.z) + 0.5, n.boss ? gA + 1.4 : gA + h + 0.08);
  _cp.copy(p); _cl.set(A.pos.x, n.boss ? gA + 3 : gA + h - 0.34, A.pos.z);
}

// ---------- camera ----------
let camYaw = 0.6, camPitch = 0.42, camDist = 7.5, titleT = 0, camK = 1;
const camTarget = V();
function updateCamera(dt) {
  if (camShot) {
    camShot.t += dt; const k = ease(Math.min(1, camShot.t / camShot.dur));
    camera.position.lerpVectors(camShot.fp, camShot.tp, k);
    const look = camShot.fl.clone().lerp(camShot.tl, k); camera.lookAt(look);
    if (camShot.t >= camShot.dur && camShot.res) { const r = camShot.res; camShot.res = null; r(); }
    return;
  }
  if (phase === 'title') {
    titleT += dt * 0.06;
    camera.position.set(Math.sin(titleT) * 45, 16, Math.cos(titleT) * 45 + 5);
    camera.lookAt(0, 2, 5); return;
  }
  if (phase === 'creator') {
    const p = player.obj.position;
    const side = V(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    camera.position.set(p.x + Math.sin(player.yaw) * 3.4 - side.x * 1.1, p.y + 1.4, p.z + Math.cos(player.yaw) * 3.4 - side.z * 1.1);
    camera.lookAt(p.x - side.x * 1.1, p.y + 1.0, p.z - side.z * 1.1);
    return;
  }
  camYaw -= input.camDX * 0.006 * SETTINGS.sens;
  camPitch = THREE.MathUtils.clamp(camPitch + input.camDY * 0.004 * SETTINGS.sens * (SETTINGS.invertY ? -1 : 1), 0.12, 1.1);
  camDist = THREE.MathUtils.clamp(camDist + input.zoom * 0.8, 4, 13);
  input.camManual += dt;
  if (finisherCam > 0) finisherCam -= dt;
  const fight = (engaged && engaged.state !== 'flee' ? (engaged.boss ? 7 : 1.5 + Math.max(0, (engaged.size || 1) - 1.2) * 3) + Math.min(4, flat(engaged.pos, player.pos) * 0.25) : 0) + (finisherCam > 0 ? 4 * Math.sin(Math.min(1, finisherCam / 1.2) * Math.PI) : 0) + (taming.climbing ? 3 + (taming.climbing.w.size || 1) * 1.6 : 0) + (!engaged && comp && comp.kin.size > 1.4 ? (comp.kin.size - 1) * 1.6 : 0);
  const goal = V(player.pos.x, height(player.pos.x, player.pos.z) + 1.4 + (gliding || player.jy > 1.6 ? player.jy : 0) + (taming.climbing ? taming.climbing.seat * 0.45 : riding && comp ? Math.max(0, (player.backRel || 0) - 1.1) * 0.8 : 0), player.pos.z);
  if (engaged) { goal.lerp(V(engaged.pos.x, goal.y, engaged.pos.z), 0.4); if (engaged.boss) goal.y += 1.4; }   // bosses are tall: look higher
  // follow: quick sideways, slower up and down so small bumps don't shake the view
  const kxz = engaged ? 1 - Math.exp(-dt * 10) : 1, ky = 1 - Math.exp(-dt * 6);   // exact follow when exploring, eased in fights
  camTarget.x += (goal.x - camTarget.x) * kxz; camTarget.z += (goal.z - camTarget.z) * kxz; camTarget.y += (goal.y - camTarget.y) * ky;
  // the camera swings round behind the hero as they turn (it waits a moment after you move it by hand,
  // and doesn't spin round when you walk toward it)
  if (input.camManual > 0.8 && player.speed > 0.5 && !engaged) {
    const behind = player.yaw + Math.PI;
    let dy = Math.atan2(Math.sin(behind - camYaw), Math.cos(behind - camYaw));
    if (Math.abs(dy) < 2.4) camYaw += dy * Math.min(1, dt * 2.2 * Math.min(1, player.speed / 4.8));
  }
  const d = camDist + fight;
  camera.position.set(camTarget.x + Math.sin(camYaw) * Math.cos(camPitch) * d, camTarget.y + Math.sin(camPitch) * d, camTarget.z + Math.cos(camYaw) * Math.cos(camPitch) * d);
  // keep the camera out of houses, trees and ruins: pull it in front of the first big obstacle
  const cdx = camera.position.x - camTarget.x, cdz = camera.position.z - camTarget.z, clen = Math.hypot(cdx, cdz);
  let best = 1;
  for (const c of dgn && dgn.cols ? dgn.cols : world.colliders) {
    if ((c.camR || c.r) < 0.35 || player.jy > 3 || (c.top ?? 9) < 1.5) continue;   // low things never block the view   // up in the air nothing pulls the camera in
    if (Math.abs(c.x - camTarget.x) > 16 || Math.abs(c.z - camTarget.z) > 16) continue;
    const fx = camTarget.x - c.x, fz = camTarget.z - c.z, a = cdx * cdx + cdz * cdz, b = 2 * (fx * cdx + fz * cdz), cc = fx * fx + fz * fz - ((c.camR || c.r) + 0.3) ** 2;
    const disc = b * b - 4 * a * cc; if (disc < 0 || cc < 0) continue;
    const tt = (-b - Math.sqrt(disc)) / (2 * a); if (tt > 0 && tt < best) best = tt;
  }
  // hills between the player and the camera (forest slopes) also block the view
  const cy0 = camera.position.y - camTarget.y;
  for (let i = 1; i <= 8; i++) { const f = i / 8; if (height(camTarget.x + cdx * f, camTarget.z + cdz * f) + 0.5 > camTarget.y + cy0 * f) { best = Math.min(best, f - 0.08); break; } }
  // ease in fast, ease back out slowly, so the camera never snaps
  const goalK = best < 1 ? Math.max(engaged && engaged.boss ? 0.6 : 0.22, best - 0.05) : 1;
  camK += (goalK - camK) * Math.min(1, dt * (goalK < camK ? 14 : 2.5));
  if (camK < 0.999) camera.position.set(camTarget.x + cdx * camK, camTarget.y + cy0 * Math.max(camK, 0.35) + (1 - camK) * 0.6, camTarget.z + cdz * camK);
  const gy = height(camera.position.x, camera.position.z) + 0.6;
  if (camera.position.y < gy) camera.position.y = gy;
  if (dgn) { const dx = camera.position.x - dgn.x, dz = camera.position.z - dgn.z, L = Math.hypot(dx, dz), R = DG_R - 1.6; if (L > R) { camera.position.x = dgn.x + dx / L * R; camera.position.z = dgn.z + dz / L * R; } camera.position.y = Math.min(camera.position.y, DG_Y + 8); }
  if (shake > 0 && !SETTINGS.shake) shake = 0;
  if (shake > 0) { shake -= dt; camera.position.x += rand(-1, 1) * shake * 0.4; camera.position.y += rand(-1, 1) * shake * 0.4; }
  convoK += ((convoE && !dgn ? 1 : 0) - convoK) * Math.min(1, dt * 4); if (convoK < 0.002) { convoK = 0; convoFor = null; }
  if (convoK > 0) {
    if (convoK < 0.05 && convoE) { convoPos.copy(_cp); convoLook.copy(_cl); }
    const k = 1 - Math.exp(-dt * 5); convoPos.lerp(_cp, k); convoLook.lerp(_cl, k);
    const e = convoK * convoK * (3 - 2 * convoK); camera.position.lerp(convoPos, e); camera.lookAt(camTarget.clone().lerp(convoLook, e)); return;
  }
  camera.lookAt(camTarget);
}

// ---------- player ----------
const ray = new THREE.Raycaster(), tapNDC = new THREE.Vector2();
let navTarget = null, navPath = null;
const tapMark = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 24), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.85, depthWrite: false }));
tapMark.rotation.x = -Math.PI / 2; tapMark.visible = false; scene.add(tapMark);
function groundUnder(sx, sy) {
  tapNDC.set(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1); ray.setFromCamera(tapNDC, camera);
  const o = ray.ray.origin, d = ray.ray.direction;
  for (let t = 0.5; t < 90; t += 0.4) { const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t; if (y <= height(x, z)) return V(x, 0, z); }
  return null;
}
// the jump as a pure step, so the film-strip test plays exactly what the game plays
function jumpStep(e, dt) {
  if (e.jy) { e.jv -= (e.jv > 0 ? 17 : 22) * dt; if (e === player && gliding && e.jv < -1.5) e.jv = Math.min(-1.5, e.jv + 60 * dt); e.jy += e.jv * dt; if (e.jy <= 0) { e.jy = 0; e.jv = 0; e.landT = 0.24; } }
  const ud = e.obj.userData, want = e.jy > 0.08 ? 1 : 0; ud.tuck += (want - ud.tuck) * Math.min(1, dt * (want ? 14 : 18));
  if (e.landT > 0) e.landT -= dt;
  ud.rise = e.jy ? Math.max(-1, Math.min(1, e.jv / 4)) : 0; ud.squat = e.landT > 0 ? Math.sin(Math.min(1, e.landT / 0.24) * Math.PI) * 0.34 : 0;
  if (e !== player) e.obj.position.y = e.jy || 0;
}
const ROLL_T = 0.44;
function rollPose(e, t) { const k = t / ROLL_T; e.obj.userData.roll = k > 0 && k < 1 ? k : 0; }
// ---------- gliding: hold the jump key in the air to open the wing; wind springs throw you up high ----------
const wing = (() => {
  const g = new THREE.Group(), geo = new THREE.PlaneGeometry(3, 1.15, 14, 4).rotateX(-Math.PI / 2), q = geo.attributes.position, col = [], a = new THREE.Color('#e2483a'), b = new THREE.Color('#ffd98a');
  for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), u = Math.abs(x) / 1.5; q.setZ(i, z * (1 - u * 0.55) - u * u * 0.35); q.setY(i, 0.42 * (1 - u * u) - Math.max(0, -z) * 0.12); const c = u > 0.82 || Math.abs(x) < 0.12 || Math.abs(Math.abs(x) - 0.78) < 0.12 ? b : a; col.push(c.r, c.g, c.b); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  g.add(new THREE.Mesh(geo, new THREE.MeshToonMaterial({ vertexColors: true, side: THREE.DoubleSide })));
  const wood = new THREE.MeshToonMaterial({ color: '#8a5a32' }), bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.8, 6).rotateZ(Math.PI / 2), wood); bar.position.y = -0.32; g.add(bar);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.78, 5), wood); m.position.set(s * 0.52, 0, 0); m.rotation.z = s * -0.62; g.add(m); }
  g.visible = false; scene.add(g); return g;
})();
let wingK = 0, sprung = false;
const wingHold = () => { const y = wing.position.y - 0.32 * wing.scale.y, rx = Math.cos(player.yaw), rz = -Math.sin(player.yaw); _gl.set(wing.position.x - rx * 0.3, y, wing.position.z - rz * 0.3); _gr.set(wing.position.x + rx * 0.3, y, wing.position.z + rz * 0.3); reachArms(player.obj, { L: _gl, R: _gr }, wingK); };
function stepGlide() {
  const over = inLava(player.pos.x, player.pos.z), held = input.keys.has(BINDS.jump) || (player.jy > 0 && input.pad.jump);
  if (over && player.jy > 0 && player.jy < 1.5 && player.jv < 3) { player.jv = 6; FX.rise(V(player.pos.x, height(player.pos.x, player.pos.z), player.pos.z), '#ffb060'); }   // hot air over lava pushes you up: you never land in it
  if (!player.jy) sprung = false;
  if (sprung && input.pressed.has('jump')) sprung = false;   // tap the jump key: fold the wing and drop
  gliding = !!player.jy && !riding && !dgn && player.jv < 2 && (sprung || over || (held && (gliding || player.jy > 0.7)));
}
function updateWing(dt) {
  const U = player.obj.userData; wingK += ((gliding ? 1 : 0) - wingK) * Math.min(1, dt * 9); wing.visible = wingK > 0.04 && player.obj.visible;
  if (gliding) { U.tuck = Math.min(U.tuck, 0.3); U.rise = 0; if (!U.rideHold) U.rideHold = wingHold; player.obj.rotation.x += (0.32 - player.obj.rotation.x) * Math.min(1, dt * 5); }
  else if (U.rideHold === wingHold) U.rideHold = null;
  if (wing.visible) { wing.position.set(player.pos.x + Math.sin(player.yaw) * 0.25, player.obj.position.y + 2.12, player.pos.z + Math.cos(player.yaw) * 0.25); wing.rotation.set(0.1 + Math.sin(elapsed * 3) * 0.03, player.yaw, -(player.obj.rotation.z || 0) * 1.6 + Math.sin(elapsed * 2.1) * 0.03, 'YXZ'); wing.scale.setScalar(Math.max(0.05, wingK)); }
}
const SPRINGS = [];
function buildSprings() {
  const spots = [[20, -4], [-24, -26]]; for (const z of [-95, -150, -205, -260, -312, -495, -550, -605, -660]) { const R = roadAt(z); if (R) spots.push([roadCenter(R, z) + (spots.length % 2 ? 7 : -7), z]); }
  for (const c of CAMPS) spots.push([c.x + 7, c.z + 6]);
  const geo = new THREE.TorusGeometry(1, 0.05, 5, 28).rotateX(Math.PI / 2);
  for (const [sx, sz] of spots) {
    let x = sx, z = sz, ok = false; for (let i = 0; i < 40 && !ok; i++) { const a = i * 2.4, d = i * 0.22; x = sx + Math.cos(a) * d; z = sz + Math.sin(a) * d; ok = walkable(x, z) && height(x, z) > WATER_Y + 0.6 && !world.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 2.2) && !CAMPS.some(c => Math.hypot(c.x - x, c.z - z) < 5.5); }
    if (!ok) continue;
    const g = new THREE.Group(); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: i % 2 ? '#bff4ff' : '#ffffff', transparent: true, opacity: 0.6, depthWrite: false })); g.add(m); }
    g.position.set(x, height(x, z), z); scene.add(g); SPRINGS.push({ x, z, g });
  }
}
buildSprings(); buildGiantPlaces();
let springT = 0;
function updateSprings(dt) {
  springT -= dt;
  for (const s of SPRINGS) { const d = Math.hypot(s.x - player.pos.x, s.z - player.pos.z); s.g.visible = d < visD() + 20 && !dgn; if (!s.g.visible) continue;
    s.g.children.forEach((m, i) => { const k = (elapsed * 0.45 + i / 5) % 1; m.position.y = 0.15 + k * 4.6; m.scale.setScalar(1.25 - k * 0.6 + Math.sin(k * 9 + elapsed * 2) * 0.05); m.scale.y = 1; m.material.opacity = 0.55 * Math.sin(k * Math.PI) * Math.min(1, Math.max(0, camera.position.distanceTo(s.g.position) - 2.5) / 4); });
    if (d < 1.4 && springT <= 0 && !riding && !player.sitOn && !(engaged && engaged.state === 'aggro') && (player.jy || 0) < 2) { springT = 1.5; player.jy = Math.max(0.01, player.jy || 0); player.jv = 21; sprung = true; navPath = null; SFX.play('dodge'); ringFx(player.pos, 2.4, '#dffaff', 0.6); FX.rise(V(s.x, height(s.x, s.z), s.z), '#dffaff');
      if (!state.flags.glided) { state.flags.glided = true; UI.toast(t('glideHint', { key: keyName(BINDS.jump) }), 4200); } }
  }
}
// ---------- the way to go: an arrow on screen with the distance; T changes what it points to ----------
let markMode = 'quest';
const nearestOf = L => L.reduce((b, p) => { const d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z); return !b || d < b.d ? { x: p.x, z: p.z, d } : b; }, null);
const markSpots = m => m === 'camp' ? CAMPS.filter(c => !(state.camps || {})[campId(c)]) : m === 'chest' ? SPOTS.filter(s => s.kind === 'chest' && !found()[s.id]) : m === 'spring' ? SPRINGS : m === 'giant' ? GIANTS.filter(giantOpen) : [];
let markT = 0, markHere = null;
function markTarget() {   // where the arrow, the trail and the map point now
  if (dgn || !state.flags) return null;
  if (markMode === 'quest') return trailTarget() || bondGoal();
  if (elapsed >= markT || !markHere) { markT = elapsed + 1; const L = markSpots(markMode).filter(p => markMode !== 'spring' || Math.hypot(p.x - player.pos.x, p.z - player.pos.z) > 6); markHere = nearestOf(L); }
  return markHere;
}
let bondG = null, bondT = -1;
function bondGoal() {   // while you still have to bond: the nearest wild Kin you do not have yet
  const f = state.flags; if (!f.license || (f.bondCount || 0) >= 2) return null; if (elapsed < bondT) return bondG; bondT = elapsed + 1;
  const have = new Set(state.party.map(k => k.species)); bondG = nearestOf(wilds.filter(w => w.state === 'wander' && !w.passive && !w.boss && !w.elite && !w.hollow && !w.trainer && !w.creation && !have.has(w.species)).map(w => w.pos)) || nearestOf(ZONES.filter(q => !have.has(q.species) && (!q.needsFlag || f[q.needsFlag]) && q.z > -80)); return bondG;
}
function nextMark() {
  const order = ['quest', 'giant', 'camp', 'chest', 'spring']; let i = order.indexOf(markMode);
  do { i = (i + 1) % order.length; } while (i && !markSpots(order[i]).length);
  markMode = order[i]; markHere = null; trailT = 0; SFX.play('ui'); UI.toast(t('mark_' + markMode), 1800);
}
const markEl = $('mark'), markArrow = markEl.querySelector('svg'), markTxt = markEl.querySelector('b'), _mk = V(0, 0, 0); let markShown = '';
function updateMark() {
  const tg = phase === 'play' && !engaged && !UI.isBusy() && !camShot ? markTarget() : null, d = tg ? Math.hypot(tg.x - player.pos.x, tg.z - player.pos.z) : 0;
  if (!tg || d < 5) { if (markShown !== '') { markShown = ''; markEl.style.display = 'none'; } return; }
  _mk.set(tg.x, height(tg.x, tg.z) + 4.4, tg.z).applyMatrix4(camera.matrixWorldInverse); const behind = _mk.z > -0.5; _mk.applyMatrix4(camera.projectionMatrix);
  let x = _mk.x, y = -_mk.y; if (behind) { x = -x; y = Math.abs(y) + 1; }
  const mx = 1 - 470 / innerWidth, top = 1 - 230 / innerHeight, bot = 1 - 330 / innerHeight, off = behind || Math.abs(x) > mx || y < -top || y > bot;
  if (off) { const k = Math.min(mx / Math.max(1e-3, Math.abs(x)), (y < 0 ? top : bot) / Math.max(1e-3, Math.abs(y))); x *= k; y *= k; }
  const px = (x + 1) / 2 * innerWidth, py = (y + 1) / 2 * innerHeight, txt = (markMode === 'quest' ? '' : t('markS_' + markMode) + ' ') + (d >= 1000 ? (d / 1000).toFixed(1) + ' km' : Math.round(d) + ' m');
  if (markShown !== txt) { if (!markShown) markEl.style.display = 'flex'; markShown = txt; markTxt.textContent = txt; markEl.style.color = { quest: '#ffd24a', giant: '#ff8a7a', camp: '#ffab5a', chest: '#ffe9b0', spring: '#aef0ff' }[markMode]; }
  markEl.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px) translate(-50%,-50%)`; markArrow.style.transform = `rotate(${off ? Math.atan2(y * innerHeight, x * innerWidth) + Math.PI / 2 : Math.PI}rad)`;
}
// far goals: the trail follows the road there, not a straight line through hills and water
function guidePoint(tg) {
  const far = Math.abs(tg.z - player.pos.z); if (far < 55 || markMode !== 'quest') return tg; const s = Math.sign(tg.z - player.pos.z), z = player.pos.z + s * 42, R = roadAt(z);
  return R ? { x: roadCenter(R, z), z } : tg;
}
// ---------- Kin at your camps, and a partner that helps you gather ----------
const crews = {};   // the working Kin drawn at a camp near you
const itemList = o => Object.entries(o).filter(([, n]) => n > 0).map(([k, n]) => n + ' ' + t('it_' + k)).join(', ');
function campCrew(c) {
  const id = campId(c), near = !dgn && Math.hypot(c.x - player.pos.x, c.z - player.pos.z) < 55, want = near ? crewOf(state, id) : [], C = crews[id] || (crews[id] = { list: [], crate: null });
  for (const a of C.list.slice()) if (!want.includes(a.kin)) { scene.remove(a.obj); if (a.blob) scene.remove(a.blob); if (a.node) scene.remove(a.node); C.list.splice(C.list.indexOf(a), 1); }
  for (const k of want) if (!C.list.some(a => a.kin === k)) {
    const obj = buildKin(k.species, { scale: kinScale(k), stage: kinStage(k), path: k.path }); scene.add(obj);
    let n = C.list.length, sx = c.x, sz = c.z; for (let i = 0; i < 30; i++) { const an = n * 2.1 + 0.6 + i * 0.7, R = 4.6 + (i % 4) * 0.8; sx = c.x + Math.cos(an) * R; sz = c.z + Math.sin(an) * R; if (walkable(sx, sz) && !world.colliders.some(q => Math.hypot(q.x - sx, q.z - sz) < q.r + 1.3) && !C.list.some(a => Math.hypot(a.sx - sx, a.sz - sz) < 2.4)) break; }
    const ty = SPECIES[k.species].type, node = envObj(/forge|storm/.test(ty) ? 'rock0' : 'bush0', sx, height(sx, sz), sz, n, /forge|storm/.test(ty) ? 0.8 : 0.7); if (node) scene.add(node);
    const out = Math.atan2(sx - c.x, sz - c.z), a = { kin: k, obj, node, sx, sz, wx: sx - Math.sin(out) * 1.35, wz: sz - Math.cos(out) * 1.35, pos: V(c.x + Math.sin(out) * 2.6, 0, c.z + Math.cos(out) * 2.6), yaw: out, speed: 0, st: 'go', t: 0, n: 0 };
    place(a, 1); C.list.push(a);
  }
  if (want.length && !C.crate) { let q = null; for (let i = 0; i < 16 && !q; i++) { const an = 0.65 + i * 0.4, x = c.x + Math.sin(an) * 3.3, z = c.z + Math.cos(an) * 3.3; if (walkable(x, z) && !world.colliders.some(k => Math.hypot(k.x - x, k.z - z) < k.r + 0.7)) q = { x, z }; } q = q || { x: c.x + 2.6, z: c.z + 2 }; C.box = q; const g = new THREE.Group(), w = new THREE.MeshToonMaterial({ color: '#a8713c' }), d = new THREE.MeshToonMaterial({ color: '#7a4c26' }); const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.55, 0.65), w); b.position.y = 0.28; g.add(b); for (const x of [-0.36, 0.36]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.7), d); s.position.set(x, 0.29, 0); g.add(s); }
    const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshToonMaterial({ color: '#e0a040' })); f.scale.set(1.25, 0.6, 0.9); f.position.y = 0.55; g.add(f); g.userData.fill = f; g.position.set(q.x, height(q.x, q.z), q.z); g.rotation.y = 0.6; scene.add(g); C.crate = g; }
  if (C.crate) { C.crate.visible = near && (want.length > 0 || crateCount(workOf(state, id)) > 0); C.crate.userData.fill.visible = crateCount(workOf(state, id)) > 0; }
  return C;
}
let crewT = 0;
function updateCamps(dt) {
  stepWork(state, dt, k => SPECIES[k.species].type, (k, it) => { k.xp += 4; while (k.level < 100 && k.xp >= xpToNext(k.level)) { k.xp -= xpToNext(k.level); k.level++; UI.toast(t('levelUp', { kin: kinName(k), lv: k.level }), 2200); } });
  if ((crewT -= dt) <= 0) { crewT = 0.5; for (const c of CAMPS) campCrew(c); }
  for (const id in crews) for (const a of crews[id].list) {
    const c = CAMPS[+id.slice(1)]; a.t -= dt; const go = (x, z) => { const hd = Math.atan2(x - a.pos.x, z - a.pos.z), d = Math.hypot(x - a.pos.x, z - a.pos.z); a.yaw = turnTo(a.yaw, hd, dt * 4); ease1(a, d < 0.25 ? 0 : 1.5 * Math.max(0.1, Math.cos(a.yaw - hd)), dt, 3, 6); a.pos.x += Math.sin(a.yaw) * a.vs * dt; a.pos.z += Math.cos(a.yaw) * a.vs * dt; return d < 0.45; };
    if (a.st === 'go') { if (go(a.wx, a.wz)) { a.st = 'work'; a.n = 4 + (Math.random() * 3 | 0); a.t = 0.6; } }
    else if (a.st === 'work') { ease1(a, 0, dt); a.yaw = turnTo(a.yaw, Math.atan2(a.sx - a.pos.x, a.sz - a.pos.z), dt * 5);
      if (a.t <= 0) { if (a.n-- > 0) { a.t = 1.7 + Math.random() * 0.8; a.hitAt = 0.45; startAtk(a, 'melee', 0.45, 0.6); } else { a.st = 'back'; } }
      if (a.hitAt > 0 && (a.hitAt -= dt) <= 0) { burstFx(V(a.sx, height(a.sx, a.sz) + 0.5, a.sz), /rock/.test(a.node?.name || '') ? '#d8c8a8' : '#9fd87a', 5, 0.06); if (Math.hypot(a.pos.x - player.pos.x, a.pos.z - player.pos.z) < 14) SFX.play('swing'); } }
    else if (a.st === 'back') { if (go(crews[id].box.x + (a.sx - crews[id].box.x) * 0.3, crews[id].box.z + (a.sz - crews[id].box.z) * 0.3)) { a.st = 'rest'; a.t = 1 + Math.random() * 3; } }
    else { ease1(a, 0, dt); if (a.t <= 0) a.st = 'go'; }
    a.speed = a.vs || 0; place(a, dt); stepAtk(a, dt); a.obj.userData.anim(dt, a.speed, 0);
  }
}
async function workMenu() {
  const c = CAMPS.reduce((b, q) => (Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < Math.hypot(b.x - player.pos.x, b.z - player.pos.z) ? q : b)), id = campId(c), w = workOf(state, id), crew = crewOf(state, id), n = crateCount(w);
  const A = []; if (n) A.push(['get', t('workGet')]); if (crew.length < CREW_MAX && state.party.some((k, i) => i !== state.active && !k.job)) A.push(['send', t('workSend')]); if (crew.length) A.push(['call', t('workCall')]); A.push(['', t('close')]);
  const info = [crew.length ? t('workCrew', { list: crew.map(k => kinName(k)).join(', ') }) : t('workNone')]; info[0] += ' ' + (n ? t('workReady', { list: itemList(w.store) }) : crew.length ? t('workEmpty') : '');
  const a = (A[await UI.say(t('campfire'), info, A.map(q => q[1]))] || [''])[0];
  if (a === 'get') { for (const [k, q] of Object.entries(w.store)) if (ITEMS[k] && q > 0) addItem(k, q); w.store = {}; save(); }
  else if (a === 'send') { const L = state.party.filter((k, i) => i !== state.active && !k.job), i = await UI.say(t('campfire'), [t('workWho')], [...L.map(k => kinName(k) + ' (' + JOBS[SPECIES[k.species].type].filter((q, j, l) => l.indexOf(q) === j).map(q => t('it_' + q)).join(', ') + ')'), t('close')]); const k = L[i]; if (!k) return;
    k.job = id; k.workT = 0; if (state.party[state.echo] === k) state.echo = -1; UI.renderParty(state); crewT = 0; SFX.kin(k.species, 2, 0.8); UI.toast(t('workOn', { kin: kinName(k) }), 2600); save(); }
  else if (a === 'call') { const i = await UI.say(t('campfire'), [t('workWho')], [...crew.map(k => kinName(k)), t('close')]); const k = crew[i]; if (!k) return; delete k.job; crewT = 0; UI.renderParty(state); save(); }
}
// out in the world your partner trots over to a bush or vein near you and gathers it
let fetchT = 0;
function kinFetch(dt) {
  if (!comp || engaged || riding || dgn || comp.action || gliding) { if (comp) comp.fetch = null; return; }
  if (!comp.fetch) { if ((fetchT -= dt) > 0) return; fetchT = 1; const o = pickObjs.find(o => pickReady(o) && Math.hypot(o.p.x - player.pos.x, o.p.z - player.pos.z) < 9); if (o) comp.fetch = { o, t: 9, hit: 0 }; return; }
  const F = comp.fetch, p = F.o.p; F.t -= dt; if (F.t <= 0 || !pickReady(F.o) || Math.hypot(p.x - player.pos.x, p.z - player.pos.z) > 13) { comp.fetch = null; fetchT = 2; return; }
  if (F.hit > 0) { comp.yaw = turnTo(comp.yaw, Math.atan2(p.x - comp.pos.x, p.z - comp.pos.z), dt * 9); if ((F.hit -= dt) <= 0) { usePick(F.o); burstFx(V(p.x, height(p.x, p.z) + 0.6, p.z), '#9fd87a', 8, 0.07); comp.mood = { k: 'cheer', t: 0.9 }; comp.fetch = null; } }
  else if (Math.hypot(p.x - comp.pos.x, p.z - comp.pos.z) < 1.75) { F.hit = 0.42; startAtk(comp, 'melee', 0.42, 0.5); }
}
let sneakK = 0;
function sneakPose(dt) {   // bent low, knees in
  sneakK += ((player.sneak ? 1 : 0) - sneakK) * Math.min(1, dt * 9); if (sneakK < 0.02 || taming.climbing) return;
  player.obj.rotation.x = 0.34 * sneakK; player.obj.position.y -= 0.16 * sneakK; if (!player.jy) player.obj.userData.tuck = Math.max(player.obj.userData.tuck || 0, 0.34 * sneakK);
}
function updatePlayer(dt) {
  if (taming.climbing) { navPath = null; player.obj.userData.anim(dt, 0); return; }   // it carries you: see taming.late
  let mv = moveVector(); if (player.sneak && (mv.run || engaged || player.jy || riding || player.swim)) player.sneak = false;
  // tap or click on the ground: walk there around houses, trees and water
  if (input.tap && !engaged && !UI.isBusy()) {
    const hit = groundUnder(input.tap.x, input.tap.y);
    if (hit && flat(hit, player.pos) > 1) { navPath = findPath(player.pos.x, player.pos.z, hit.x, hit.z, 80); navTarget = navPath ? hit : null;
      if (navPath) { tapMark.position.set(hit.x, height(hit.x, hit.z) + 0.06, hit.z); tapMark.visible = true; } }
  }
  if (mv.x || mv.y || engaged) { navPath = null; navTarget = null; tapMark.visible = false; }
  else if (navPath && navPath.length) {
    const p = navPath[0]; if (flat(V(p.x, 0, p.z), player.pos) < 0.5) navPath.shift();
    if (!navPath.length) { navTarget = null; tapMark.visible = false; }
    else { const q = navPath[0], dx = q.x - player.pos.x, dz = q.z - player.pos.z, l = Math.hypot(dx, dz) || 1;
      // turn the world direction into the stick direction the camera expects
      const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
      mv = { x: (dx * rx + dz * rz) / l, y: -(dx * fx + dz * fz) / l, run: flat(navTarget, player.pos) > 10 }; }
  }
  if (tapMark.visible) tapMark.scale.setScalar(1 + Math.sin(performance.now() * 0.008) * 0.12);
  const f = V(-Math.sin(camYaw), 0, -Math.cos(camYaw)), r = V(Math.cos(camYaw), 0, -Math.sin(camYaw));
  const dir = f.multiplyScalar(-mv.y).add(r.multiplyScalar(mv.x));
  const depth = WATER_Y - height(player.pos.x, player.pos.z), swim = depth > 1.0 && !riding && !((player.jy || 0) > depth);
  const waterK = riding ? 1 : gliding ? 1.45 : (player.jy || 0) > depth ? 1 : swim ? (mv.run ? 0.42 : 0.55) : depth > 0.25 ? 0.65 : 1;   // wading and swimming are slower
  const sp = (mv.run ? 7.6 : 4.6) * (riding ? 1.75 : (worn('boots') ? 1.1 : 1) * (galeT > 0 ? 1.15 : 1) * (hs || chargeT > 0.22 ? 0.4 : 1) * (player.sneak ? 0.52 : 1)) * waterK * Math.min(1, dir.length());   // walk and run speeds the step animations are timed for; faster on your Kin
  if (player.sitOn) {   // sitting: any move stands you up
    const S = player.sitOn;
    if (dir.lengthSq() > 0.01 || engaged || input.pressed.has('moveTap')) { S.st.who = null; player.sitOn = null; player.obj.userData.pose = null; player.pos.x += Math.sin(S.b.yaw) * 0.7; player.pos.z += Math.cos(S.b.yaw) * 0.7; }
    else { player.pos.set(S.st.x, 0, S.st.z); player.yaw = S.b.yaw; player.speed = 0; place(player, dt); player.obj.userData.anim(dt, 0); return; }
  }
  // the hero speeds up and slows down over a moment instead of starting and stopping dead
  const vel = player.vel || (player.vel = V(0, 0, 0)), want = dir.lengthSq() > 0.01 ? dir.clone().normalize().multiplyScalar(sp) : V(0, 0, 0);
  vel.lerp(want, Math.min(1, dt * (want.lengthSq() > vel.lengthSq() ? 9 : 12)));
  player.speed = vel.length(); if (player.speed < 0.15) { vel.set(0, 0, 0); player.speed = 0; }
  if (player.speed > 0) {
    const g0 = height(player.pos.x, player.pos.z), kept = slideMove(player.pos, vel.x * dt, vel.z * dt); if (kept < 0.95) vel.multiplyScalar(1 - Math.min(0.5, dt * 8 * (1 - kept)));
    if (player.jy > 0 && (gliding || player.jy > 1.6)) player.jy = Math.max(0.01, player.jy + g0 - height(player.pos.x, player.pos.z));   // in a glide you keep your height while the ground falls away
    if (!dgn && !canWalkZ(player.pos.x + vel.x, player.pos.z + vel.z) && elapsed > edgeT) { edgeT = elapsed + 9; UI.toast(t('seaEdge'), 2600); }
    if (want.lengthSq() > 0 && !hs && !(chargeT > 0.22)) player.yaw = Math.atan2(want.x, want.z);
  }
  resolveCollisions(player.pos, 0.4, world.colliders, player.jy || 0);
  for (const n of npcs) if (n.cond()) resolveCollisions(player.pos, 0.4, [{ x: n.pos.x, z: n.pos.z, r: 0.5 }]);
  // jump arc: up fast, a short float at the top, down a little faster; the legs tuck in the air
  const wasUp = player.jy > 0; stepGlide(); jumpStep(player, dt);
  if (wasUp && !player.jy) { SFX.play('land'); ringFx(player.pos, 0.6, '#e8dcc0', 0.25); }
  const ud = player.obj.userData;
  // swimming: the body leans forward so the walk becomes a kick, head just above the surface; treading water when still
  const leanWant = swim ? (player.speed > 0.3 ? 1.22 : 0.2) : 0;
  ud.swimLean = (ud.swimLean || 0) + (leanWant - (ud.swimLean || 0)) * Math.min(1, dt * 4);
  player.swim = swim;
  let lift = player.jy || 0;
  if (ud.swimLean > 0.01 || swim) { const sea = height(player.pos.x, player.pos.z), feet = WATER_Y + 0.3 - 1.62 * Math.cos(ud.swimLean); lift = Math.max(0, feet - sea); }
  if (depth > 0.15 && player.speed > 0.6 && (player.splashT = (player.splashT || 0) - dt) <= 0) { player.splashT = swim ? 0.5 : 0.35; ringFx(player.pos, swim ? 1.1 : 0.7, '#e8f6ff', 0.6, WATER_Y + 0.03); }
  place(player, dt, lift);
  ud.anim(dt, player.jy ? Math.min(player.speed, 2) : swim ? 0 : player.speed);
}

function updateNpcs(dt) {
  wispPet.userData.anim(dt, 0);
  for (const n of npcs) {
    const d = flat(n.pos, player.pos);
    // on Minimum only two of the townsfolk walk about (fewer animated bodies to draw)
    const vis = !!n.cond() && d < visD() && !(quality === 'min' && /folk[345]|folksit[23]/.test(n.id)); n.obj.visible = vis; if (!vis) { if (n.blob) n.blob.visible = false; continue; }   // far people are not drawn or animated
    let spd = 0;
    if (d < 4) { n.yaw = Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z); n.goal = null; }   // stop and look at you
    else if (n.walker) {   // townsfolk follow their loop around the village
      const RT = n.path || TOWN_ROUTE, g = RT[n.route]; if (flat(n.pos, g) < 0.6) { n.route = (n.route + 1) % RT.length; n.pause = rand(1, 4); }
      if ((n.pause = (n.pause || 0) - dt) <= 0) { const wp = steer(n.nav || (n.nav = {}), n.pos.x, n.pos.z, g.x, g.z, dt); const dv = V(wp.x - n.pos.x, 0, wp.z - n.pos.z).normalize();
        n.pos.addScaledVector(dv, 1.5 * dt); n.yaw = Math.atan2(dv.x, dv.z); spd = 1.5; }
    } else if (n.stroll) {   // others take a few steps around their spot now and then
      n.idleT = (n.idleT ?? rand(3, 8)) - dt;
      if (!n.goal && n.idleT <= 0) { n.idleT = rand(5, 11); const a = rand(0, 6.28), r = rand(0.8, 2.6), gx = n.home.x + Math.cos(a) * r, gz = n.home.z + Math.sin(a) * r; if (freeAt(gx, gz)) n.goal = V(gx, 0, gz); }
      if (n.goal) { const dv = V(n.goal.x - n.pos.x, 0, n.goal.z - n.pos.z), l = dv.length();
        if (l < 0.2) { n.goal = null; n.yaw = n.baseYaw; } else { dv.multiplyScalar(1 / l); n.pos.addScaledVector(dv, 1.2 * dt); n.yaw = Math.atan2(dv.x, dv.z); spd = 1.2; } }
      else n.yaw = n.pos.distanceTo(n.home) < 0.3 ? n.baseYaw : n.yaw;
    } else n.yaw = n.baseYaw;
    // now and then a line of chatter floats over someone nearby
    if (d < 14 && d > 3 && Math.random() < dt * 0.04) { const [px, py] = screenPos(n.pos, 2.3); UI.floatText(px, py, t('chat' + (1 + Math.floor(Math.random() * 8))), false, '#fff4dc'); }
    // villagers wave once when you come close
    if (d < 5 && !n.greeted) { n.greeted = true; n.obj.userData.gesture && n.obj.userData.gesture('wave', 1.6); }
    else if (d > 12) n.greeted = false;
    place(n, dt); n.obj.userData.anim(dt, spd);
  }
}

const promptIcon = it => it.type === 'sit' ? 'rest' : it.type === 'cave' || it.type === 'caveOut' ? 'next' : it.type === 'caveChest' ? 'chest' : it.type === 'brazier' ? 'forge' : it.type === 'fish' ? 'pin' : it.type === 'race' ? 'dodge' : it.type === 'arena' ? 'chest' : it.type === 'pick' ? (it.o.p.kind === 'berry' ? 'heal' : 'gear') : it.type === 'well' ? 'heal' : it.type === 'camp' ? 'rest' : it.type === 'talk' ? (it.label === t('rest') ? 'rest' : 'talk') : it.type === 'spot' ? (it.o.sp.kind === 'chest' ? 'chest' : 'stone')
  : it.type === 'sneak' ? 'bond' : it.type === 'bond' ? (it.w.boss ? 'answer' : it.w.chained ? 'chain' : it.w.hollow ? 'purify' : it.w.trainer ? 'talk' : 'bond') : null;
const calmLabel = w => t(w.boss ? 'answer' : String(w.trainer).startsWith('dgn:') ? 'calmIt' : w.trainer ? 'talk' : w.chained ? 'breakChain' : w.hollow ? 'purify' : wayOf(w) !== 'rings' ? 'do_' + wayOf(w) : 'bond', { item: LIKES[w.species] ? t('it_' + LIKES[w.species]) : '' });
function findInteract() {
  if (taming.on) return null;
  const reach = w => (w.boss ? 7 : 4.5) + wide(w);
  if (engaged && engaged.state === 'calm' && flat(engaged.pos, player.pos) < reach(engaged)) return { type: 'bond', w: engaged, label: calmLabel(engaged) };
  for (const w of wilds) if (w.state === 'calm' && flat(w.pos, player.pos) < reach(w)) return { type: 'bond', w, label: calmLabel(w) };
  if (player.sneak && comp && !engaged) for (const w of wilds) if (canSurprise(w)) return { type: 'sneak', w, label: t('surprise') };
  // people first: a bush or a bench beside someone must not take the button
  for (const n of npcs) if (n.cond() && flat(n.pos, player.pos) < 2.8) {
    const label = n.id === 'maren' && state.flags.license ? t('rest') : t('talk');
    return { type: 'talk', n, label };
  }
  for (const c of CAMPS) if (Math.hypot(c.x - player.pos.x, c.z - player.pos.z) < 3) return { type: 'camp', c, label: t('rest') };
  for (const o of pickObjs) if (pickReady(o) && Math.hypot(o.p.x - player.pos.x, o.p.z - player.pos.z) < 2) return { type: 'pick', o, label: t({ berry: 'pickBerry', ore: 'mineOre', herb: 'pickHerb', ember: 'mineEmber' }[o.p.kind]) };
  if (Math.hypot(player.pos.x, player.pos.z) < 2.4 && elapsed > wellT) return { type: 'well', label: t('drinkWell') };
  { const c = caveInteract(); if (c) return c; }
  if (!player.sitOn && !riding) for (const b of BENCHES) for (const st of b.seats) if (!st.who && Math.hypot(st.x - player.pos.x, st.z - player.pos.z) < 1.4) return { type: 'sit', b, st, label: t('sitDown') };
  for (const sp of FISH_SPOTS) if (Math.hypot(sp.x - player.pos.x, sp.z - player.pos.z) < 3) return { type: 'fish', sp, label: t(fishing ? (fishing.bit ? 'fishReel' : 'fishWait') : 'fishStart') };
  for (const r of RACES) if (!race && Math.hypot(r.start.x - player.pos.x, r.start.z - player.pos.z) < 2.5) return { type: 'race', r, label: t('raceStart') };
  for (const o of spotObjs) if (flat(o.sp, player.pos) < 2 && !(o.sp.kind === 'chest' && found()[o.sp.id])) return { type: 'spot', o, label: t(o.sp.kind === 'chest' ? 'openChest' : 'readStone') };
  if (comp && !engaged && !riding) for (const w of wilds) if (w.passive && w.state === 'wander' && flat(w.pos, player.pos) < 7) return { type: 'challenge', w, label: t('challenge', { kin: SPECIES[w.species].name }) };
  return null;
}

function handleActions() {
  const P = input.pressed;
  if (UI.isBusy()) return;
  if (P.has('menu')) { if (settingsOpen()) closeSettings(); else toggleMenu(); return; }
  if (phase !== 'play' || UI.isBusy()) return;
  if (taming.on) { if (P.has('act')) taming.press(); if (taming.climbing) return; P.delete('act'); }   // while you win a Kin over, the action key belongs to that
  if (P.has('sneak')) { player.sneak = !player.sneak && !engaged && !riding && !player.jy && !dgn; if (player.sneak && !state.flags.sneakHint) { state.flags.sneakHint = true; UI.toast(t('sneakHint'), 4600); } }
  for (const k of ['1', '2', '3', '4']) if (P.has(k)) useMove(+k - 1);
  if (P.has('ride') && !taming.on) toggleRide();
  if (P.has('mark')) nextMark();
  if (P.has('burst')) tetherBurst();
  if (P.has('bag')) useItem('bag');
  for (let i = 0; i < 5; i++) if (P.has('q' + i) && quick()[i]) useItem(quick()[i]);
  if (P.has('strike')) heroStrike(); if (input.tap && !UI.isBusy() && clickStrike(input.tap)) input.tap = null;
  if (P.has('jump') && !player.jy && !riding && !player.sitOn && !UI.isBusy() && WATER_Y - height(player.pos.x, player.pos.z) < 0.5) { player.jv = 6.4; player.jy = 0.001; SFX.play('step', 'grass'); }   // jump: about a metre high
  if (P.has('dodge') && (player.rollT || 0) <= -0.35 && !player.swim) {   // the hero rolls too: quick, safe, in the way you're moving
    player.invT = Math.max(player.invT || 0, 0.45); player.rollT = ROLL_T;
    const mv = moveVector(); const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    player.rollDir = (mv.x || mv.y) ? V(rx * mv.x - fx * mv.y, 0, rz * mv.x - fz * mv.y).normalize() : V(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)).multiplyScalar(-1);
  }
  if (P.has('dodge')) compDodge();
  if (P.has('back') && comp) { comp.backT = 1.6; comp.action = null; comp.pos.lerp(player.pos, 0.5); ringFx(comp.pos, 1.2, '#9ff0ff', 0.4); }
  if (P.has('tether')) tetherStrike();
  if (P.has('echo')) callEcho();
  if (P.has('act') && interactCd <= 0) {
    const it = findInteract();
    if (it) {
      interactCd = 0.5;
      if (it.type === 'pick') { usePick(it.o); interactCd = 0.6; }
      else if (it.type === 'race') { startRace(it.r); interactCd = 1; }
      else if (it.type === 'sit') { player.sitOn = it; it.st.who = 'hero'; player.obj.userData.pose = 'sit'; player.vel && player.vel.set(0, 0, 0); interactCd = 0.6; }
      else if (it.type === 'cave') { if (!engaged) enterCave(it.D); else UI.toast(t('rideFight'), 1500); interactCd = 1; }
      else if (it.type === 'caveOut') { if (!wilds.some(w => String(w.trainer).startsWith('dgn:') && w.state !== 'flee')) leaveCave(); else UI.toast(t('caveBlocked'), 1800); interactCd = 1; }
      else if (it.type === 'caveChest') { openCaveChest(it.D); interactCd = 1; }
      else if (it.type === 'brazier') { lightBrazier(it.D, it.f); interactCd = 0.6; }
      else if (it.type === 'well') { wellT = elapsed + 60; state.php = 100; UI.playerHp(100); healAll(); SFX.play('calm'); UI.toast(t('wellDrink'), 2200); interactCd = 1; }
      else if (it.type === 'challenge') engage(it.w);
      else if (it.type === 'sneak') { it.w.sneaked = true; it.w.state = 'calm'; eyeOver(it.w, 0); SFX.play('calm'); interactCd = 1; tryBond(it.w).then(() => (interactCd = 0.4)); }
      else if (it.type === 'camp') { interactCd = 1; cookMenu().then(() => (interactCd = 0.4)); }
      else if (it.type === 'fish') { if (!reelIn()) startFishing(it.sp); interactCd = 0.3; }
      else if (it.type === 'talk') talk(it.n).then(() => (interactCd = 0.4));
      else if (it.type === 'spot') useSpot(it.o).then(() => (interactCd = 0.4));
      else (it.w.boss ? (it.w.species === 'kharnox' ? answerKharnox(it.w) : answerSylvara(it.w)) : it.w.trainer === 'voss' ? vossYields(it.w) : String(it.w.trainer).startsWith('duel:') ? duelYields(it.w) : String(it.w.trainer).startsWith('arena:') ? arenaYields(it.w) : String(it.w.trainer).startsWith('dgn:') ? dgnYields(it.w) : String(it.w.trainer).startsWith('rival:') ? rivalYields(it.w) : it.w.trainer ? corinYields(it.w) : tryBond(it.w)).then(() => (interactCd = 0.4));
    }
  }
}

// ---------- loop ----------
const clock = new THREE.Clock();
let elapsed = 0;
// Auto quality: every 2 s it measures the frame rate. Too slow → lower the resolution a little, then drop a level.
// Smooth for a while (55+ fps) → raise the resolution back, then try the next level up. A level that proved too slow
// is not tried again for a minute, so it never flips back and forth.
let perfT = 0, perfN = 0, goodT = 0, blockUp = { low: 0, medium: 0, high: 0, ultra: 0 };
const LEVELS = ['min', 'low', 'medium', 'high', 'ultra'];
function qualityLabel() { return autoMode ? t('quality_auto', { q: t('quality_' + quality).split(/: ?/).pop() }) : t('quality_' + quality); }
function setLevel(q, msg) { quality = q; resScale = 1; applyQuality(); if (msg) UI.toast(t('qualityAuto', { q: t('quality_' + q).split(/: ?/).pop() }), 2200); }
function autoQuality(raw) {
  if (!autoMode || document.hidden || !['play', 'title'].includes(phase)) { perfT = perfN = 0; return; }
  perfT += raw; perfN++;
  if (perfT < 2) return;
  const fps = perfN / perfT; perfT = perfN = 0;
  const i = LEVELS.indexOf(quality), now = performance.now();
  if (fps < (BIG_GPU && i > 2 ? 48 : 32)) {   // keep a little above 30, or near 60 with a graphics card
    goodT = 0;
    if (resScale > 0.71) { resScale = Math.max(0.7, resScale - 0.15); applyQuality(); }
    else if (i === 0 && resScale > 0.56) { resScale = 0.55; applyQuality(); }   // last step on Minimum: fewer pixels
    else if (i > 0) { blockUp[quality] = now + 60000; setLevel(LEVELS[i - 1], phase === 'play'); }
  } else if (fps > 55) {
    goodT += 2;
    if (goodT >= 6 && resScale < 1) { resScale = Math.min(1, resScale + 0.15); applyQuality(); goodT = 0; }
    else if (goodT >= 10 && i < LEVELS.length - 1 && now > blockUp[LEVELS[i + 1]]) { setLevel(LEVELS[i + 1], false); goodT = 0; }
  } else goodT = 0;
}
let fpsT = 0, fpsN = 0;
function fpsCount(raw) { if (!SETTINGS.showFps) return; fpsT += raw; fpsN++; if (fpsT >= 0.5) { $('fpsbox').textContent = Math.round(fpsN / fpsT) + ' FPS · ' + (autoMode ? 'Auto ' : '') + t('quality_' + quality).split(/: ?/).pop(); fpsT = fpsN = 0; } }
function frame() {
  requestAnimationFrame(frame);
  const rawDt = clock.getDelta(); autoQuality(rawDt); fpsCount(rawDt); const _t0 = performance.now();
  let dt = Math.min(0.05, rawDt);
  if (hitStop > 0) { hitStop -= dt; dt *= 0.08; }
  else if (slowMo > 0) { slowMo -= dt; dt *= 0.35; }
  elapsed += dt;
  pollPad(rawDt);
  handleActions();
  if (phase === 'play' && !UI.isBusy()) {
    switchCd -= dt; interactCd -= dt; autosaveT += dt; echoCd -= dt; comboT -= dt;
    checkTravel(); findCamps(); checkIndex(dt); checkShrine(); checkAshveil(); updateQuestItems(dt); updateHerds(dt); updateCritters(dt); updateSpots();
    SFX.battle(!!(engaged && engaged.state === 'aggro'), !!(engaged && engaged.boss)); if ((placeT -= dt) <= 0) { placeT = 0.6; soundPlace(); }
    updatePlayer(dt); updateHero(dt); updateThrown(dt); autoFight(dt); kinFetch(dt); updateComp(dt); updateSprings(dt); updateWing(dt); updateCamps(dt); updateTrail(dt); updateEvents(dt); updateFishing(); updateRace(dt); for (const f of fxUpd) f(elapsed); updateBurst(dt); updateDungeons(dt); updateBodies(); treatT -= dt; if ((rivalT -= dt) <= 0) { rivalT = 0.5; rivalCheck(); } if ((vaultT -= dt) <= 0) { vaultT = 1; updateVaults(); }
    player.invT = (player.invT || 0) - dt; player.rollT = (player.rollT || 0) - dt;
    if (player.rollT > 0) { slideMove(player.pos, player.rollDir.x * 8.2 * dt, player.rollDir.z * 8.2 * dt, (x, z) => walkable(x, z) && canWalkZ(x, z));
      rollPose(player, ROLL_T - player.rollT); player.yaw = Math.atan2(player.rollDir.x, player.rollDir.z); }
    else { player.obj.userData.roll = 0; if (player.obj.rotation.x) player.obj.rotation.x = 0; }
    if ((mapT -= dt) <= 0) { mapT = 0.1;   // minimap: camps (orange), the goal (gold), Kin fighting you (red), chests not yet opened (light)
      const g = markTarget(), marks = CAMPS.map(c => ({ x: c.x, z: c.z, color: '#ff9a3a' }));
      SPOTS.forEach(sp => { if (sp.kind === 'chest' && !found()[sp.id]) marks.push({ x: sp.x, z: sp.z, color: '#ffe9b0', r: 2.5 }); });
      GIANTS.forEach(q => { if (Math.hypot(q.x - player.pos.x, q.z - player.pos.z) < 170 && giantOpen(q)) marks.push({ x: q.x, z: q.z, color: '#ff6a5a', r: 5 }); });
      if (engaged) marks.push({ x: engaged.pos.x, z: engaged.pos.z, color: '#ff4040' });
      if (shower) marks.push({ x: shower.x, z: shower.z, color: '#7fe8ff', r: 5 });
      wilds.forEach(w => { if (w.radiant && w.state !== 'flee') marks.push({ x: w.pos.x, z: w.pos.z, color: '#ffe08a', r: 3 }); });
      if (g) marks.push({ x: g.x, z: g.z, color: '#ffd24a', r: 5 });
      drawMinimap(player.pos.x, player.pos.z, camYaw, player.yaw, marks, phase === 'play'); }
    // footsteps in time with the walk, and birds in the green lands now and then
    if (player.speed > 0.5) { stepT -= dt * player.speed; if (stepT <= 0) { stepT = 2.6;
      const h = height(player.pos.x, player.pos.z), surf = dgn || inAshveil(player.pos.z) ? 'ash' : h < WATER_Y + 0.25 ? 'water' : h < 0.6 && player.pos.z > 20 ? 'sand' : 'grass'; SFX.play('step', surf); } }
    if (!engaged && !dgn && !inAshveil(player.pos.z) && Math.random() < dt * 0.06) SFX.play('bird');
    if (!engaged && Math.random() < dt * 0.09) { const near = wilds.filter(w => w.state === 'wander' && flat(w.pos, player.pos) < 18), w = near[Math.floor(Math.random() * near.length)]; if (w) SFX.kin(w.species, flat(w.pos, player.pos), 0.6); }   // wild Kin call to each other
    // a fight you walked (or were carried) far away from ends: the far Kin calms down and the camera lets go
    if (engaged && flat(engaged.pos, player.pos) > 28 && !engaged.boss) { const w = engaged; engaged = null; if (w.state === 'aggro') { w.state = 'wander'; w.hp = w.maxHp; w.wind = null; clearTelegraph(w); } }
    if (!engaged && (state.php ?? 100) < 100) { state.php = Math.min(100, (state.php ?? 100) + dt * 2.5); UI.playerHp(state.php); }
    taming.update(dt);
    wilds.slice().forEach(w => { const far = flat(w.pos, player.pos) > visD() + 5 && !w.boss; w.obj.visible = !far; if (far) { if (w.blob) w.blob.visible = false; return; } wildAI(w, dt); if (w.obj.parent) { resolveCollisions(w.pos, 0.5, world.colliders); if (!walkable(w.pos.x, w.pos.z) && w.zone) w.pos.lerp(V(w.zone.x, 0, w.zone.z), 0.05); place(w, dt); attackMotion(w, dt); if (w.wind) w.obj.userData.atk = { kind: w.wind.mv.kind, side: w.wind.side || 1, p: Math.max(-1, -w.wind.t / w.wind.dur) }; else stepAtk(w, dt); w.obj.userData.anim(dt, w.speed, w.wind ? 1 : 0); if (w.flashT > 0 && w.fadeT <= 0) { w.flashT -= dt; w.obj.scale.setScalar(bodyS(w) * (1 + Math.max(0, w.flashT) * 0.9)); } } });
    taming.late(dt); sneakPose(dt);
    if (taming.climbing && input.camManual > 1.5) { const a = taming.climbing.w.yaw + Math.PI + 0.75 - camYaw; camYaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 1.6); }
    updateProjectiles(dt); updateSpawns(dt); updateCreations(dt, { player: player.pos, wilds, spawnWild, removeWild, ready: !!(state.flags.license && comp), far: visD() + 5 }); updateShards(dt);
    UI.setEchoCd(Math.max(0, echoCd) / ECHO_CD);
    updateNpcs(dt);
    const it = findInteract(); if (!it && race) UI.prompt(t('raceTime', { s: Math.ceil(race.t), i: race.i, n: race.rings.length }), 'dodge'); else UI.prompt(it ? it.label : '', it && promptIcon(it));
    const nearKey = it ? it.type + (it.n ? it.n.id : '') : null; if (nearKey && nearKey !== lastNear) SFX.play('near'); lastNear = nearKey;
    UI.enemyBar(engaged && engaged.state !== 'flee' ? engaged : null);
    UI.setTether(tether);
    if (comp) UI.updateCooldowns(comp.kin, comp.cds);
    if (autosaveT > 30) { autosaveT = 0; save(); }
  } else if (phase === 'creator') {
    player.yaw += dt * 0.4; place(player, 1); player.obj.userData.anim(dt, 0);
  } else if (phase === 'play' || phase === 'cutscene') {
    UI.prompt('');
    if (player.obj) { place(player, dt); player.obj.userData.anim(dt, 0); }
    if (comp) comp.obj.userData.anim(dt, 0);
    wilds.forEach(w => w.obj.userData.anim(dt, 0));
    updateNpcs(dt);
  }
  updateEffects(dt); FX.update(dt);
  // time of day: a full day lasts 20 minutes
  if (phase === 'play') state.time = ((state.time ?? 16) + dt * 24 / 1200) % 24;
  world.update(dt, elapsed, player.pos, phase === 'title' ? 16.6 : state.time ?? 16, camera);   // the title is always a warm late afternoon
  if (dgn) { const F = scene.fog, fire = dgn.puzzle === 'fire'; F.color.set(fire ? '#2a1512' : '#12202a'); F.near = 14; F.far = 58; world.sun.intensity = 0.35; world.hemi.intensity = 0.1; }   // caves: dark, close fog
  renderer.toneMappingExposure = 1.05;
  updateConvo(dt); updateCamera(dt); camera.updateMatrixWorld(); updateMark(); world.setSkyCenter(camera.position);
  cullBaked(camera.position, camera.far * 0.85);
  if (cine.enabled) {   // sun rays by day, faint moon rays at night, none in caves; soft background while talking
    cine.sunDir.copy(LIGHTFX.sunDir.value); const I = dgn ? 0 : world.sun.intensity / 2.6; cine.sunCol.copy(world.sun.color).multiplyScalar(0.3 * I); cine.rays = world.raining || dgn ? 0 : 1;
    cine.dof = convoK > 0 && convoE && !convoE.boss ? convoK : 0; if (cine.dof) cine.focus = Math.max(1.2, camera.position.distanceTo(convoLook));
  }
  if (mirror.on && !dgn && phase !== 'creator' && camera.position.y > WATER_Y + 0.1) mirror.render(renderer, scene, camera, world.waters.concat(GRASS.map(g => g.im)));
  const _t1 = performance.now(); if (bloom.enabled) composer.render(); else renderer.render(scene, camera);   // Low: no post-processing passes at all
  if (window.__prof) { const p = window.__prof; p.u = (p.u || 0) + _t1 - _t0; p.r = (p.r || 0) + performance.now() - _t1; p.n = (p.n || 0) + 1; p.calls = renderer.info.render.calls; p.tris = renderer.info.render.triangles; }
  endFrame();
}

// ---------- boot ----------
applyDom();
setupTitle();
showScreen('title');
$('btn-settings').onclick = () => openSettings();
$('loading').remove();
frame();
// studio intro: the logo plays by itself (any key or tap skips it)
(() => {
  const st = $('studio');
  if (navigator.webdriver && !location.search.includes('intro')) { st.remove(); return; }
  let stage = 0;
  const finish = () => { if (stage === 2) return; stage = 2; st.classList.add('out'); setTimeout(() => st.remove(), 700); };
  const go = () => {
    if (stage === 0) { stage = 1; SFX.start(); SFX.introSting(); st.classList.add('play'); setTimeout(finish, 3700); setTimeout(() => (st.dataset.skip = 1), 600); }
    else if (st.dataset.skip) finish();
  };
  st.addEventListener('click', go); addEventListener('keydown', function k(e) { if (!document.body.contains(st)) return removeEventListener('keydown', k); go(); });
  setTimeout(go, 350);   // the logo plays by itself, no click needed
  // browsers keep sound off until the first touch or key: turn it on then (the desktop app plays it straight away)
  const wake = () => { SFX.start(); removeEventListener('pointerdown', wake); removeEventListener('keydown', wake); };
  addEventListener('pointerdown', wake); addEventListener('keydown', wake);
})();
window.__pbTap = ok => SFX.play(ok ? 'tap' : 'fail');
window.__pb = { spawnCompanion, removeWild, camYawV: () => camYaw, busy: () => UI.isBusy(), taming, GIANTS, tryBond, rollSize, trailTarget, springs: SPRINGS, get gliding() { return gliding; }, CAMPS, player, height, canWalkZ, canGo, gainXP, startAtk, get comp() { return comp; }, SFX, get pickObjs() { return pickObjs; }, colliders: () => world.colliders, heroStrike, throwItem, addItem, get shots() { return shots.length; }, inv, worn, atCamp, get tetherV() { return tether; }, cine, mirror, jumpStep, rollPose, get engaged() { return engaged; }, TOWN_ROUTE, SPOTS, heal: healAll, autoFight, kinGoals, kinLog, fastTravel, findInteract, toggleMenu, SETTINGS, feat, cutscene, talk, npcs, choirScene, arriveScene, wildsList: () => wilds, DECKS, CAMPS, THREE, reachArms, engage, walkable, arenaStart: i => { arenaRun = { b: BRACKETS[i], i: 0 }; arenaNext(); }, rivalFight: id => { rivalRun = { r: RIVAL.find(q => q.id === id), i: 0 }; rivalNext(); }, lightBrazier, BENCHES, sitHero: (bi, si) => { const b = BENCHES[bi], st = b.seats[si]; player.sitOn = { b, st }; st.who = 'hero'; player.obj.userData.pose = 'sit'; }, setCamYaw: y => { camYaw = y; }, get camYaw() { return camYaw; }, camera, DUNGEONS, enterCave, leaveCave, dgnBoss, isNight, checkSets, tetherBurst, dgnState: () => dgn, toggleRide, startRace, RACES, arenaTalk, rivalMeet, RIVAL, startFishing, reelIn, cookMenu, fishState: () => fishing, raceState: () => race, riding: () => riding, hurtPlayer, makeRadiant, forceEvent: () => { eventT = 0; }, travel, talkThornwood, answerSylvara, world, awaken, askAwaken, callEcho, addShards, checkGrowth, state: () => state, save, get slot() { return slot; }, get phase() { return phase; }, player, get wilds() { return wilds; }, get comp() { return comp; }, startPlay, spawnWild, useMove, tryBond, removeWild, AV: AV_PLACES, respawnBram: respawnBramKin, npcs, makeElite, renderer, scene, get quality() { return quality + (autoMode ? ' auto ' : ' manual ') + resScale.toFixed(2) + ' ' + renderer.getPixelRatio().toFixed(2); } };
// "Try it" in My workplace opens the game with window.__try = { name }: it starts at once beside that creation. Nothing is saved.
if (window.__try) {
  const c = creations.find(q => q && q.home && q.e.name === window.__try.name) || null;
  state = freshState(); state.party = [{ species: 'kharnling', level: Math.max(8, c?.p.levels?.[1] || 8), xp: 0, hp: 9999, trust: 25, stage: 0, path: null }]; state.party[0].hp = maxHp(state.party[0]);
  Object.assign(state.flags, { metMaren: true, hollowDone: true, license: true, twOpen: true, avOpen: true }); state.time = 11;
  if (c) { const far = c.e.kind === 'enemy' ? 12.6 : 5 + c.m.size.y * 1.6; let q = null, best = 1e9;   // the clearest line of sight around it
    for (let a = 0; a < 6.3; a += 0.4) { const x = c.home.x + Math.sin(a) * far, z = c.home.z + Math.cos(a) * far; if (!walkable(x, z)) continue; let hit = 0;
      for (const o of world.colliders) { const k = Math.min(1.5, Math.max(0, ((o.x - c.home.x) * (x - c.home.x) + (o.z - c.home.z) * (z - c.home.z)) / (far * far))); if (Math.hypot(o.x - c.home.x - (x - c.home.x) * k, o.z - c.home.z - (z - c.home.z) * k) < (o.r || 0.5) + 0.8 && Math.hypot(o.x - c.home.x, o.z - c.home.z) > 0.1) hit++; }
      if (hit < best) { best = hit; q = { x, z }; } }
    state.pos = q || { ...c.home }; }
  startPlay(); if (c) { player.yaw = Math.atan2(c.home.x - player.pos.x, c.home.z - player.pos.z); camYaw = player.yaw + Math.PI; }
}
