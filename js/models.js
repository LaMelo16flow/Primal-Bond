// Primal Bond — procedural anime cel-shaded models (low poly, runs on weak hardware)
import * as THREE from 'three';
import { LINEAGES, SPECIES } from './data.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
// model files that failed to load: the game keeps going with the simpler fallback shapes
export const LOAD_FAILS = [];
function missed(url) { LOAD_FAILS.push(url); console.warn('Model failed to load, using a simpler shape:', url); return null; }
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// ---------- Blender-made environment pieces (models/env/<name>.glb) ----------
const ENV = {};
export const ENV_NAMES = ['oak0', 'oak1', 'oak2', 'pine0', 'palm0', 'giant0', 'giant1', 'bush0', 'bush1', 'bush2', 'rock0', 'rock1', 'cottage0', 'cottage1', 'cottage2', 'lighthouse', 'pillar0', 'pillar1', 'pillar2', 'arch', 'fence', 'lamp', 'dock', 'boat0', 'boat1', 'stone0', 'stone1', 'well', 'shroom0', 'shroom1', 'shroom2', 'obsidian0', 'obsidian1', 'lavarock0', 'lavarock1', 'deadtree0', 'deadtree1', 'anvil', 'brazier', 'cwall', 'tent'];
// Painterly surface for the hand-built world and people, so they sit closer to the textured Tripo Kin:
// world-space mottling (stone/leaf grain), a darker crevice tone low on each object, and a soft warm rim.
let PAINTERLY = true;
// Lowest level ("Minimum", for PCs without a graphics card): ink outlines off, which halves what is drawn
// Ink outlines are switched off for good (Melo wants clean shapes, no dark line around characters and props).
const INK = false;
export function setOutlines() {}
let OUTLINES_ON = false;
export function setPainterly(on) { PAINTERLY = on; }
export function painterly(m, amt = 1) {
  if (!PAINTERLY) return m;
  m.onBeforeCompile = sh => {
    sh.uniforms.uGrain = { value: 0.13 * amt };
    sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = `varying vec3 vWP; uniform float uGrain;
      float pbH(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float pbN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(mix(pbH(i), pbH(i+vec3(1,0,0)), f.x), mix(pbH(i+vec3(0,1,0)), pbH(i+vec3(1,1,0)), f.x), f.y),
                   mix(mix(pbH(i+vec3(0,0,1)), pbH(i+vec3(1,0,1)), f.x), mix(pbH(i+vec3(0,1,1)), pbH(i+vec3(1,1,1)), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        float pg = pbN(vWP * 4.3);
        diffuseColor.rgb *= 1.0 + (pg - 0.5) * 2.0 * uGrain;
`)
        .replace('#include <opaque_fragment>', `float rim = pow(1.0 - max(dot(normalize(vViewPosition), normal), 0.0), 3.0);
        outgoingLight += vec3(1.0, 0.86, 0.66) * rim * 0.18;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'painterly' + amt;
  return m;
}
// ---- shared light effects, all driven by a few numbers the world sets each frame ----
export const LIGHTFX = { uT: { value: 0 }, uCloud: { value: 0 }, uRim: { value: new THREE.Color(1, 0.85, 0.65) }, uSunV: { value: new THREE.Vector3(0, 1, 0) },
  sunDir: { value: new THREE.Vector3(0, 1, 0) }, uMirror: { value: 0 }, uDay: { value: 1 }, tMirror: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uSunC: { value: new THREE.Color(1, 0.9, 0.75) },
  uFeet: { value: Array.from({ length: 8 }, () => new THREE.Vector3(1e5, 1e5, 1)) } };   // x, z and size of the nearest characters: grass bends away from them
const CLOUD_GLSL = `uniform float uT, uCloud;
  float cfH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float cfN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(cfH(i), cfH(i+vec2(1,0)), f.x), mix(cfH(i+vec2(0,1)), cfH(i+vec2(1,1)), f.x), f.y); }
  float cloudShade(vec2 p){ vec2 q = p * 0.028 + vec2(uT * 0.03, uT * 0.012); return 1.0 - uCloud * smoothstep(0.5, 0.72, cfN(q) * 0.7 + cfN(q * 2.3) * 0.3); }
`;
// sharper textures at a slant (ground, roofs, walls): costs nothing on a graphics card
export function setAniso(scene, n) { scene.traverse(o => { const m = o.material && o.material.map; if (m && m.anisotropy !== n) { m.anisotropy = n; m.needsUpdate = true; } }); }
// ground: soft cloud shadows drift over the land, and broad warm and cool patches break up flat colour
export function groundFx(m) {
  if (!PAINTERLY) return m;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uT: LIGHTFX.uT, uCloud: LIGHTFX.uCloud });
    sh.vertexShader = 'varying vec2 vGW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGW = (modelMatrix * vec4(position, 1.0)).xz;');
    sh.fragmentShader = 'varying vec2 vGW;\n' + CLOUD_GLSL + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float gN = cfN(vGW * 0.11) * 0.6 + cfN(vGW * 0.45) * 0.4;
      diffuseColor.rgb *= mix(vec3(0.86, 0.93, 0.95), vec3(1.12, 1.06, 0.92), gN) * cloudShade(vGW);`);
  };
  m.customProgramCacheKey = () => 'groundfx'; return m;
}
export { CLOUD_GLSL };
// people and Kin: a bright edge on the side the sun is on, so they stand out from the scenery (no dark outline)
export function rimLit(m, amt = 1) {
  if (!PAINTERLY) return m;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uRim: LIGHTFX.uRim, uSunV: LIGHTFX.uSunV });
    sh.fragmentShader = 'uniform vec3 uRim, uSunV;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      float rimF = 1.0 - max(dot(normalize(vViewPosition), normal), 0.0);
      float rimS = smoothstep(-0.25, 0.6, dot(normal, uSunV));
      outgoingLight += uRim * smoothstep(0.58, 0.78, rimF) * rimS * ${(0.34 * amt).toFixed(3)};
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'rimlit' + amt; return m;
}
// trees and bushes bend in the wind: each vertex carries how freely it moves (set when the scenery is merged)
function windy(m) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = LIGHTFX.uT;
    sh.vertexShader = 'attribute float sway; uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      if (sway > 0.0) { float wa = uT * 1.1 + position.x * 0.12 + position.z * 0.1;
        float ws = sin(wa) * 0.6 + sin(wa * 2.3 + position.y) * 0.25, wf = sin(uT * 4.2 + position.x * 2.1 + position.y * 1.7 + position.z * 1.9) * 0.18;
        transformed.x += (ws + wf) * sway; transformed.z += (ws * 0.5 - wf) * sway; transformed.y += wf * 0.4 * sway; }`);
  };
  m.customProgramCacheKey = () => 'windy'; return m;
}
export const isFoliage = n => /oak|pine|palm|giant|bush|deadtree/.test(n || '');
const envMats = new Map();
function envMaterial(src, hasColor) {
  const glow = (src.name || '').startsWith('glow');
  const hex = '#' + src.color.getHexString();
  const key = (glow ? 'g' : hasColor ? 'v' : 'c') + hex;
  if (envMats.has(key)) return envMats.get(key);
  const m = glow ? new THREE.MeshToonMaterial({ color: hex, emissive: new THREE.Color(hex), emissiveIntensity: 1.6, gradientMap: grad() })
    : painterly(new THREE.MeshToonMaterial({ color: hasColor ? 0xffffff : hex, vertexColors: hasColor, gradientMap: grad() }));
  envMats.set(key, m); return m;
}
// True sizes. The hero is 1.75 m tall; the models came in at whatever size they were made. [width, height] factors.
const SIZE = { oak0: [1.45, 1.5], oak1: [1.45, 1.5], oak2: [1.55, 1.65], pine0: [1.6, 1.9], palm0: [1.4, 1.6], deadtree0: [1.35, 1.5], deadtree1: [1.35, 1.5], bush0: [0.9, 1],
  cottage0: [1.35, 1.38], cottage1: [1.12, 1.15], cottage2: [1.3, 1.36], lighthouse: [1.12, 1.5], lamp: [1.2, 1.3], fence: [1, 0.82], brazier: [0.55, 0.55], boat0: [1.3, 1.25], boat1: [1.3, 1.25], cwall: [1.1, 1.4], shroom0: [0.8, 0.8], shroom1: [0.8, 0.8] };
export const sizeOf = n => SIZE[n] || [1, 1];
// brighten glowing windows, lanterns and runes at night
export function setGlowBoost(k) { envMats.forEach((m, key) => { if (key[0] === 'g') m.emissiveIntensity = 1.6 * k; }); }
export async function loadEnv() {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  TRIPO_PRESENT = new Set(TRIPO_ENV);
  const ld = url => new Promise(res => loader.load(url, g => res(g.scene), undefined, () => res(missed(url))));
  await Promise.all(ENV_NAMES.map(async n => {
    const [b, a] = await Promise.all([ld(`models/env/${n}.glb`), (TRIPO_PRESENT.has(TRIPO_ALIAS[n] || n)) ? ld(`models/tripo/env/${TRIPO_ALIAS[n] || n}.glb`) : null]);
    if (b) b.traverse(o => { if (o.isMesh) { o.material = envMaterial(o.material, !!o.geometry.attributes.color); o.castShadow = true; o.receiveShadow = true; } });
    const e = a ? fitEnv(a, b) : b, S = SIZE[n]; if (!e || !S) { ENV[n] = e; return; }
    const w = new THREE.Group(); e.scale.set(e.scale.x * S[0], e.scale.y * S[1], e.scale.z * S[0]); w.add(e); ENV[n] = w;
  }));
}
// Tripo-made scenery (models/tripo/env/<name>.glb): low-poly, hand-painted textures. It takes the place, size and facing
// of the Blender piece: same longest side, feet on the ground, its long side turned the same way.
// files present in models/tripo/env; variants without their own file reuse a sibling's (e.g. oak2 → oak0)
export const TRIPO_ENV = ['cottage0', 'cottage1', 'cottage2', 'lighthouse', 'well', 'lamp', 'fence', 'dock', 'oak0', 'oak1', 'pine0', 'palm0', 'giant0', 'bush0', 'bush1', 'rock0', 'rock1', 'stone0', 'boat0', 'pillar0', 'arch', 'shroom0', 'obsidian0', 'deadtree0', 'lavarock0', 'tent', 'brazier', 'anvil', 'cwall'];
const TRIPO_ALIAS = { shroom1: 'shroom0', boat1: 'boat0', oak2: 'oak0', giant1: 'giant0', bush2: 'bush1', pillar1: 'pillar0', pillar2: 'pillar0', stone1: 'stone0',
  shroom2: 'shroom0', obsidian1: 'obsidian0', lavarock1: 'lavarock0', deadtree1: 'deadtree0' };
let TRIPO_PRESENT = new Set();
const envTexMats = new Map();
function fitEnv(a, ref) {
  const bx = new THREE.Box3().setFromObject(a), sa = bx.getSize(new THREE.Vector3());
  const g = new THREE.Group(), inner = new THREE.Group(); inner.add(a); g.add(inner);
  let k = 1;
  if (ref) {
    const sr = new THREE.Box3().setFromObject(ref).getSize(new THREE.Vector3());
    if ((sa.x > sa.z) !== (sr.x > sr.z) && Math.abs(sr.x - sr.z) > 0.15 * Math.max(sr.x, sr.z)) inner.rotation.y = Math.PI / 2;
    k = Math.max(sr.x, sr.y, sr.z) / Math.max(sa.x, sa.y, sa.z);
  }
  const c = bx.getCenter(new THREE.Vector3());
  a.position.set(-c.x, -bx.min.y, -c.z); inner.scale.setScalar(k);
  a.traverse(o => { if (!o.isMesh) return; const m = o.material, key = m.map ? m.map.uuid : m.color.getHexString();
    let tm = envTexMats.get(key); if (!tm) envTexMats.set(key, tm = windy(new THREE.MeshToonMaterial({ map: m.map || null, color: m.map ? 0xffffff : m.color, gradientMap: grad() })));
    o.material = tm; o.castShadow = true; o.receiveShadow = true; });
  return g;
}
// a placed copy of an environment piece (shares geometry and materials)
export function envObj(name, x, y, z, rotY = 0, scale = 1) {
  const src = ENV[name]; if (!src) return null;
  const o = src.clone(true); o.position.set(x, y, z); o.rotation.y = rotY; o.scale.setScalar(scale); o.userData.envName = name;
  return o;
}

// ---------- Blender-made Kin (models/<species>.glb) ----------
const KIN_GLB = {}, KIN_AI = {}, KIN_RIG = {};
// Kin rigged and animated with Tripo (models/tripo/rigged/<id>.glb, clips named idle/walk/run/slash/hurt or just walk)
export const RIGGED_KIN = ['kharnling', 'solvyrm', 'vaelynx', 'thalossk', 'fawnroot', 'mossgrim', 'gloamkit', 'sylvara', 'magmaw',
  'quartzback', 'geyserpup', 'solflare', 'thornling', 'bastion', 'kharnox'];
// Kin sculpted with Tripo AI (models/tripo/) replace the Blender-built ones; the Blender model only sets the size.
export const TRIPO_KIN = ['kharnling', 'solvyrm', 'umbrisk', 'vaelynx', 'thalossk', 'fawnroot', 'mossgrim', 'gloamkit', 'sylvara', 'magmaw', 'ashwisp'];
export async function loadKinModels() {
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const ld = url => new Promise(res => loader.load(url, g => res(g.scene), undefined, () => res(missed(url))));
  await Promise.all(Object.keys(SPECIES).map(async id => {
    const [b, a, r] = await Promise.all([ld(`models/${id}.glb`), TRIPO_KIN.includes(id) ? ld(`models/tripo/${id}.glb`) : null,
      RIGGED_KIN.includes(id) ? new Promise(res => loader.load(`models/tripo/rigged/${id}.glb`, g => res(g), undefined, () => res(missed(`models/tripo/rigged/${id}.glb`)))) : null]);
    if (b) KIN_GLB[id] = b;
    if (r) KIN_RIG[id] = { scene: prepAI(r.scene, b, true), clips: r.animations.map(c => inPlace(c, r.scene)) };
    else if (a) KIN_AI[id] = prepAI(a, b);
  }));
}
// Creations of the owner (models/workplace/, made in My workplace): they face +Z already and have their height in metres.
export async function loadCreation(id, url, height) {
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  const g = await new Promise(res => loader.load(url, res, undefined, () => res(missed(url)))); if (!g) return null;
  const scene = prepAI(g.scene, null, true, 0, height), size = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());
  if (g.animations.length) KIN_RIG[id] = { scene, clips: g.animations };
  return { scene, size, moves: g.animations.length > 0 };
}
function prepAI(a, ref, rigged = false, turn = -Math.PI / 2, tall = 0) {
  // size the sculpt like the Blender model (same longest side), feet on the ground, centred, facing +Z
  const rs = ref ? new THREE.Box3().setFromObject(ref).getSize(new THREE.Vector3()) : new THREE.Vector3(1, 1, 1), hb = Math.max(rs.x, rs.y, rs.z);
  a.rotation.y = turn; a.updateMatrixWorld(true);   // Tripo sculpts face +X; the game faces +Z
  const box = new THREE.Box3().setFromObject(a), sz = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const k = tall ? tall / sz.y : hb / Math.max(sz.x, sz.y, sz.z);
  a.scale.setScalar(k); a.position.set(-c.x * k, -box.min.y * k, -c.z * k);
  const ms = []; a.traverse(o => { if (o.isMesh) ms.push(o); });
  ms.forEach(o => {
    const m = o.material;
    o.material = rimLit(new THREE.MeshToonMaterial({ map: m.map || null, color: m.map ? 0xffffff : m.color, emissive: m.emissiveMap ? 0xffffff : 0x000000, emissiveMap: m.emissiveMap || null, gradientMap: grad() }));
    o.castShadow = true;
    if (!INK) { if (o.isSkinnedMesh) o.frustumCulled = false; return; }
    if (o.isSkinnedMesh) { o.frustumCulled = false; const out = new THREE.SkinnedMesh(o.geometry, skinOutline()); out.bind(o.skeleton, o.bindMatrix); out.frustumCulled = false; out.userData.outline = true; o.parent.add(out); return; }
    const out = new THREE.Mesh(o.geometry, outlineMat); out.raycast = () => {}; out.userData.outline = true; o.add(out);
  });
  const g = new THREE.Group(); g.add(a); return g;
}
// Body plans for the code-driven motion of the one-piece Tripo sculpts (no rig needed):
// legs swing in a diagonal gait, tails and serpent bodies sway, wings flap, heads bob, the chest breathes.
const BODY = {
  kharnling: { legs: 0.32, arms: 1, tail: 0, wings: 0 }, solvyrm: { serpent: 1 }, umbrisk: { wings: 1, legs: 0 },
  vaelynx: { legs: 0.3, tail: 0.3 }, thalossk: { legs: 0.35, claws: 1 }, fawnroot: { legs: 0.35, arms: 1 },
  mossgrim: { legs: 0.3, arms: 1 }, gloamkit: { legs: 0.3, tail: 0.35 }, sylvara: { legs: 0.45 }, magmaw: { legs: 0.25, tail: 0.35 }, ashwisp: { wings: 1, legs: 0 },
};
const MOTION_VS = `
  vec3 bp = (position - uMin) / max(uMax - uMin, vec3(1e-4));   // 0..1 inside the body box: x = back..front, y = feet..top, z = side
  vec3 sz = uMax - uMin;
  float cyc = uPhase;
  float sideS = bp.z < 0.5 ? -1.0 : 1.0, frontS = bp.x > 0.5 ? 1.0 : -1.0;
  // legs: the lower band swings fore/aft, diagonal pairs in step, more at the feet
  if (uLegs > 0.0 && bp.y < uLegs) {
    float w = 1.0 - bp.y / uLegs;
    float s = sin(cyc + (sideS * frontS > 0.0 ? 0.0 : 3.14159));
    transformed.x += s * w * sz.y * 0.13 * uMove;
    transformed.y += max(0.0, -s) * w * sz.y * 0.05 * uMove;
  }
  // arms / claws: the upper sides swing opposite to the legs, and punch when attacking
  if (uArms > 0.0 && bp.y > 0.3 && bp.y < 0.75 && abs(bp.z - 0.5) > 0.3) {
    float w = (abs(bp.z - 0.5) - 0.3) * 4.0;
    transformed.x += (sin(cyc + 1.57 * sideS) * 0.06 * uMove + uAtk * 0.18) * w * sz.y;
  }
  // tail sways side to side
  if (uTail > 0.0 && bp.x < uTail) { float w = 1.0 - bp.x / uTail; transformed.z += sin(uT * 3.0 + bp.x * 4.0) * w * w * sz.x * (0.12 + 0.1 * uMove); }
  // serpent: a wave runs along the whole body
  if (uSerp > 0.0) transformed.z += sin(uT * 2.5 - bp.x * 6.0 + bp.y * 2.0) * sz.z * 0.08 * (0.6 + uMove);
  // wings flap around the body's long axis
  if (uWings > 0.0 && abs(bp.z - 0.5) > 0.15) { float w = abs(bp.z - 0.5) - 0.15; transformed.y += sin(uT * (6.0 + 6.0 * uMove)) * w * sz.y * 0.9; }
  // head bob and breathing
  if (bp.x > 0.7) transformed.y += sin(uT * 2.0) * (bp.x - 0.7) * sz.y * 0.06;
  transformed.xz += (position.xz - (uMin.xz + uMax.xz) * 0.5) * sin(uT * 2.2) * 0.012;
`;
function motionMaterial(base, box, plan) {
  const m = base.clone();
  const u = { uT: { value: 0 }, uPhase: { value: 0 }, uMove: { value: 0 }, uAtk: { value: 0 }, uMin: { value: box.min.clone() }, uMax: { value: box.max.clone() },
    uLegs: { value: plan.legs || 0 }, uArms: { value: plan.arms || plan.claws || 0 }, uTail: { value: plan.tail || 0 }, uWings: { value: plan.wings || 0 }, uSerp: { value: plan.serpent || 0 } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = 'uniform float uT, uPhase, uMove, uAtk, uLegs, uArms, uTail, uWings, uSerp; uniform vec3 uMin, uMax;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + MOTION_VS);
  };
  m.customProgramCacheKey = () => 'kinmotion';
  m.userData.u = u; return m;
}
// ink outline for skinned meshes: the built-in skinning, pushed out along the normal, back faces only
let _skinOut = null;
function skinOutline() {
  if (_skinOut) return _skinOut;
  _skinOut = new THREE.MeshBasicMaterial({ color: 0x1a1220, side: THREE.BackSide }); _skinOut.visible = OUTLINES_ON;
  _skinOut.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n transformed += normalize(objectNormal) * 0.012;'); };
  return _skinOut;
}
const NOPOSE = { a: 0, s: 0, side: 1, kind: '' }, FACTS = {};
// measured once for each species from its own clips: how fast the feet carry it (so they do not slide),
// and the moment in the long attack clip when the hand moves fastest (so the blow is shown, not the slow start)
function rigFacts(species, R) {
  if (FACTS[species]) return FACTS[species];
  const g = SkeletonUtils.clone(R.scene), mx = new THREE.AnimationMixer(g), v = new THREE.Vector3(), F = (FACTS[species] = { stride: 0, runStride: 0, hit: 0, sink: 0, sinkRun: 0, half: 0.3 }), bones = []; g.traverse(o => { if (o.isBone || /Limb_|Foot|Toe|Hand/.test(o.name || '')) bones.push(o); });
  g.updateMatrixWorld(true); let y0 = 1e9, zs0 = []; for (const b of bones) { b.getWorldPosition(v); y0 = Math.min(y0, v.y); zs0.push(v.z); } if (zs0.length) F.half = Math.min(1.2, (Math.max(...zs0) - Math.min(...zs0)) / 2);
  const track = (clip, list, n) => { mx.stopAllAction(); const a = mx.clipAction(clip); a.reset().play(); const out = list.map(() => []); for (let i = 0; i <= n; i++) { mx.setTime(clip.duration * i / n * 0.9999); g.updateMatrixWorld(true); list.forEach((b, k) => out[k].push(b.getWorldPosition(v).toArray())); } return out; };
  const clip = re => R.clips.find(c => re.test(c.name));
  let lowest = 0;
  const stride = c => { const n = 40, T = track(c, bones, n); lowest = Math.min(...T.flat().map(p => p[1])) - y0; const dt = c.duration / n, lo = Math.min(...T.flat().map(p => p[1])), sp = []; const top = Math.max(...T.flat().map(p => p[1])); T.forEach(P => { const m = Math.min(...P.map(p => p[1])); if (m > lo + (top - lo) * 0.12) return; const zs = P.map(p => p[2]); if (Math.max(...zs) - Math.min(...zs) < (top - lo) * 0.06) return; for (let i = 0; i < n; i++) if (P[i][1] < m + (top - lo) * 0.03 && P[i + 1][2] < P[i][2]) sp.push((P[i][2] - P[i + 1][2]) / dt); }); sp.sort((a, b) => a - b); return sp.length > 4 ? sp[Math.floor(sp.length * 0.6)] : 0; };
  try { const w = clip(/walk|march/), r = clip(/run/), s = clip(/slash/); if (w) { F.stride = stride(w); F.sink = Math.max(0, -lowest); } if (r) { F.runStride = stride(r); F.sinkRun = Math.max(0, -lowest); }
    if (s) { const hands = bones.filter(b => /Hand$|Forearm$/.test(b.name)), n = 160, T = track(s, hands, n); let best = 0; for (let i = 6; i < n - 8; i++) for (const P of T) { const d = Math.hypot(P[i + 1][0] - P[i - 1][0], P[i + 1][1] - P[i - 1][1], P[i + 1][2] - P[i - 1][2]); if (d > best) { best = d; F.hit = i / n * s.duration; } } }
  } catch (e) { console.info('rig facts', species, e.message); }
  mx.stopAllAction(); return F;
}
function fromRig(species) {
  const R = KIN_RIG[species]; if (!R) return null;
  const wrap = new THREE.Group(), g = SkeletonUtils.clone(R.scene); wrap.add(g);
  const mixer = new THREE.AnimationMixer(g), acts = {};
  for (const c of R.clips) { let k = c.name.split(':').pop(); if (k === 'march') k = 'walk'; acts[k] = mixer.clipAction(c); }
  for (const k of ['slash', 'hurt']) if (acts[k]) { acts[k].setLoop(THREE.LoopOnce, 1); acts[k].clampWhenFinished = false; }
  let cur = null;
  const play = (name, fade = 0.25) => { const a = acts[name]; if (!a || cur === a) return; a.reset().fadeIn(fade).play(); if (cur) cur.fadeOut(fade); cur = a; };
  play(acts.idle ? 'idle' : 'walk', 0);
  // Kin rigged with only a walk clip used to stand frozen in mid-step. When they stop, the walk fades to the natural stand,
  // and heads look about, tails and serpent bodies keep moving. Bones no clip moves are put back to rest first.
  const moved = new Set(); for (const c of R.clips) for (const tr of c.tracks) moved.add(tr.name.split('.')[0]);
  const heads = [], tails = []; g.traverse(o => { const m = /(Head|Tail)_?(\d+)$/.exec(o.name || ''); if (m && o.isBone !== false) (m[1] === 'Head' ? heads : tails).push({ o, i: +m[2], rest: o.quaternion.clone(), clip: moved.has(o.name) }); });
  if (!heads.length) { const h = g.getObjectByName('Head'); if (h) heads.push({ o: h, i: 0, rest: h.quaternion.clone(), clip: moved.has(h.name) }); }
  heads.sort((a, b) => a.i - b.i); tails.sort((a, b) => a.i - b.i); if (heads.length > 3) heads.length = 3;   // the neck, not the antlers or ears
  const _p = new THREE.Quaternion(), _t = new THREE.Quaternion(), _y = new THREE.Vector3(0, 1, 0), _x = new THREE.Vector3(), _l = new THREE.Vector3();
  const turn = (b, ax, a) => { b.parent.getWorldQuaternion(_p); _t.setFromAxisAngle(ax, a); b.quaternion.premultiply(_p.clone().invert().multiply(_t).multiply(_p)); b.updateMatrixWorld(true); };
  let ph = Math.random() * 9, walkW = 1, ly = 0, lp = 0;
  // front legs or arms, for blows; the ones the clips do not move are put back to rest like the head
  const limbs = [], gInv = new THREE.Matrix4(); g.updateMatrixWorld(true); gInv.copy(g.matrixWorld).invert(); const at = o => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld).applyMatrix4(gInv);
  g.traverse(o => { if (/^(tripo\d_(Left|Right)_Limb_0|[LR]_Upperarm)$/.test(o.name || '')) { let kids = 0, hd = false; o.traverse(c => { if (c.isBone) kids++; if (/Head|Spine/.test(c.name || '')) hd = true; }); if (/^tripo/.test(o.name) && (hd || kids > 7)) return;   // a 'limb' that carries the head is half the body, not a leg
    let e = o; while (e.children.find(c => c.isBone || /Limb_\d$/.test(c.name || ''))) e = e.children.find(c => c.isBone || /Limb_\d$/.test(c.name || '')); const a = at(o), b = at(e); limbs.push({ o, x: a.x, z: b.z, y: b.y, rest: o.quaternion.clone(), clip: moved.has(o.name) }); } });
  const arms = limbs.filter(l => /Upperarm/.test(l.o.name)), front = arms.length ? arms : limbs.sort((a, b) => b.z - a.z).slice(0, 2);
  const M = rigFacts(species, R);
  let habit = null, habitT = 3 + Math.random() * 6, tw = 0;
  const live = (dt, speed, root) => {
    ph += dt; const still = speed < 0.4;
    if (!acts.idle && acts.walk) { walkW += ((still && cur === acts.walk ? 0.001 : 1) - walkW) * Math.min(1, dt * 6); if (cur === acts.walk) acts.walk.setEffectiveWeight(walkW); }
    for (const b of heads) if (!b.clip) b.o.quaternion.copy(b.rest); for (const b of tails) if (!b.clip) b.o.quaternion.copy(b.rest);
    for (const l of front) if (!l.clip) l.o.quaternion.copy(l.rest);
    const K = root.userData.atkPose || NOPOSE, A1 = K.a, S1 = K.s;
    // small habits while standing: sniff the ground, look round, shake
    if (still && !A1 && !S1) { if (!habit && (habitT -= dt) <= 0) { habit = { k: ['sniff', 'look', 'shake', 'sniff', 'look'][Math.random() * 5 | 0], t: 0, d: 0, s: Math.random() < 0.5 ? -1 : 1 }; habit.d = habit.k === 'shake' ? 0.7 : 1.6 + Math.random() * 1.4; } } else habit = null;
    let hp = 0, hy = 0; root.userData.shake = 0;
    if (habit) { habit.t += dt; const e = Math.sin(Math.min(1, habit.t / habit.d) * Math.PI); if (habit.k === 'sniff') { hp = 0.55 * Math.min(1, e * 1.6) + Math.sin(habit.t * 11) * 0.04 * e; hy = Math.sin(habit.t * 1.7) * 0.25; } else if (habit.k === 'look') hy = habit.s * 0.75 * Math.min(1, e * 1.7); else root.userData.shake = Math.sin(habit.t * 34) * 0.09 * e; if (habit.t >= habit.d) { habit = null; habitT = 4 + Math.random() * 8; } }
    root.updateMatrixWorld(true);
    if (front.length && (A1 || S1) && K.kind !== 'proj' && K.kind !== 'dash') { root.getWorldQuaternion(_t); _x.set(1, 0, 0).applyQuaternion(_t); const both = K.kind === 'area', c = Math.min(front.length - 1, K.side > 0 ? 1 : 0); front.forEach((l, i) => { if (!both && i !== c) return; if (arms.length && acts.slash) return; turn(l.o, _x, -1.05 * A1 + 0.5 * S1); }); }
    if (!heads.length && !tails.length) return;
    let wy = still ? Math.sin(ph * 0.45) * 0.3 * Math.max(0, Math.sin(ph * 0.17)) : 0, wp = Math.sin(ph * 1.6) * 0.02 + hp; wy += hy;
    const T = root.userData.lookTo; if (T) { _l.copy(T); root.worldToLocal(_l); const y = Math.atan2(_l.x, _l.z), d = Math.hypot(_l.x, _l.z); if (Math.abs(y) < 1.9) { wy = Math.max(-0.85, Math.min(0.85, y)); wp += Math.max(-0.35, Math.min(0.35, Math.atan2(0.9 - _l.y, d) * 0.6)); } }
    const fast = A1 || S1 ? 26 : 4; if (A1 || S1) { wp = K.kind === 'proj' ? -0.6 * A1 + 0.45 * S1 : K.kind === 'dash' ? 0.35 * A1 + 0.1 * S1 : -0.42 * A1 + 0.62 * S1; wy = wy * 0.4 + (K.kind === 'melee' ? K.side * (0.4 * A1 - 0.35 * S1) : 0); } wp -= (root.userData.flinch || 0) * 1.5;
    ly += (wy - ly) * Math.min(1, dt * fast); lp += (wp - lp) * Math.min(1, dt * fast);
    root.getWorldQuaternion(_t); _x.set(1, 0, 0).applyQuaternion(_t);
    const n = heads.length; for (const b of heads) { turn(b.o, _y, ly / n); turn(b.o, _x, lp / n); }
    const N = tails.length, amp = (N > 6 ? 0.1 : 0.2) * (still ? 0.8 : 1.25), sp = still ? 1.5 : 3.4;
    tw += ((A1 - S1 * 1.4) * K.side - tw) * Math.min(1, dt * 16);
    tails.forEach((b, i) => turn(b.o, _y, Math.sin(ph * sp - i * 0.55) * amp + tw * (N > 6 ? 0.05 : 0.35)));
  };
  wrap.userData.parts = { rig: true, mixer, acts, play, live, M, get cur() { return cur; } };
  return wrap;
}
function fromAI(species) {
  const src = KIN_AI[species]; if (!src) return null;
  const wrap = new THREE.Group(); const g = src.clone(true); wrap.add(g);
  const plan = BODY[species] || { legs: 0.3 }, us = [];
  g.traverse(o => {
    if (!o.isMesh || o.userData.outline) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    // Tripo sculpts face +X in their own space (they are turned to face +Z), which is what the shader assumes
    o.material = motionMaterial(o.material, o.geometry.boundingBox, plan); us.push(o.material.userData.u);
    o.children.forEach(c => { if (c.userData.outline) { c.material = motionOutline(c.material, o.material.userData.u); } });
  });
  wrap.userData.parts = { ai: true, flyer: species === 'umbrisk', serpent: species === 'solvyrm', motion: us };
  return wrap;
}
function motionOutline(base, u) {
  const m = base.clone();
  m.uniforms = Object.assign(THREE.UniformsUtils.clone(base.uniforms), u);
  m.vertexShader = 'uniform float thickness, uT, uPhase, uMove, uAtk, uLegs, uArms, uTail, uWings, uSerp; uniform vec3 uMin, uMax;\n' +
    'void main(){ vec3 transformed = position;\n' + MOTION_VS + '\n vec3 p = transformed + normal * thickness; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }';
  return m;
}
let _painted = null;
const paintedMat = () => _painted || (_painted = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: grad() }));
function fromGlb(species) {
  const rg = fromRig(species); if (rg) return rg;
  const ai = fromAI(species); if (ai) return ai;
  const src = KIN_GLB[species]; if (!src) return null;
  const g = src.clone(true);
  const parts = { legs: [], wings: [], segs: [] };
  const meshes = [];
  g.traverse(o => {
    const n = o.name || '';
    if (n === 'head') parts.head = o;
    else if (n === 'tail') parts.tail = o;
    else if (n === 'orbit') parts.orbit = o;
    else if (/^leg_\d/.test(n)) parts.legs.push(o);
    else if (/^wing_/.test(n)) { o.userData.side = n.startsWith('wing_L') ? -1 : 1; parts.wings.push(o); }
    else if (/^seg_\d/.test(n)) parts.segs.push(o);
    if (o.isMesh) meshes.push(o);
  });
  for (const o of meshes) {
    const mn = (o.material && o.material.name) || '';
    const hex = '#' + o.material.color.getHexString();
    const isGlow = mn.startsWith('glow');
    const painted = !isGlow && !!o.geometry.attributes.color;
    o.material = isGlow ? toon(hex, new THREE.Color(hex).multiplyScalar(0.75).getHex(), 1.0) : painted ? paintedMat() : toon(hex);
    if (/wingskin|maskplate/.test(o.name)) { o.material = o.material.clone(); o.material.side = THREE.DoubleSide; }
    o.castShadow = true;
    if (INK && !isGlow && !/wingskin|maskplate|eye/.test(o.name)) { const out = new THREE.Mesh(o.geometry, outlineMat); out.raycast = () => {}; o.add(out); }
  }
  const wrap = new THREE.Group(); wrap.add(g);
  if (species === 'umbrisk') parts.flyer = true;
  if (species === 'solvyrm') parts.serpent = true;
  if (!parts.legs.length) delete parts.legs;
  if (!parts.wings.length) delete parts.wings;
  wrap.userData.parts = parts;
  return wrap;
}

let gradientMap = null;
function grad() {
  if (gradientMap) return gradientMap;
  // bold toon: three hard light bands (shadow is a little cool, light is full colour)
  const data = new Uint8Array([118, 112, 150, 255, 196, 192, 205, 255, 255, 255, 255, 255]);
  gradientMap = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  return gradientMap;
}
const matCache = new Map();
export function toon(color, emissive = 0x000000, emissiveIntensity = 1) {
  const key = color + '|' + emissive + '|' + emissiveIntensity;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: grad(), emissive, emissiveIntensity });
  if (!emissive) painterly(m, 0.8);
  matCache.set(key, m);
  return m;
}
const outlineMat = new THREE.ShaderMaterial({
  uniforms: { thickness: { value: 0.016 } },
  vertexShader: `uniform float thickness; void main(){ vec3 p = position + normal * thickness; gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
  fragmentShader: `void main(){ gl_FragColor = vec4(0.16,0.1,0.14,1.0); }`,
  side: THREE.BackSide,
});
// mesh with ink outline
export function inked(geo, mat, outline = true) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  if (outline && INK) { const o = new THREE.Mesh(geo, outlineMat); o.raycast = () => {}; m.add(o); }
  return m;
}
function at(obj, x, y, z) { obj.position.set(x, y, z); return obj; }

const G = {
  sphere: (r, w = 18, h = 12, ...rest) => new THREE.SphereGeometry(r, w, h, ...rest),
  cap: (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10),
  cone: (r, h, s = 8) => new THREE.ConeGeometry(r, h, s),
  box: (x, y, z) => new THREE.BoxGeometry(x, y, z),
  cyl: (a, b, h, s = 10) => new THREE.CylinderGeometry(a, b, h, s),
};

// Anime eye: dark outline, colored iris, pupil and two shine dots. Tagged for blinking.
function eye(white = true, size = 0.07, iris = '#3a2a6a') {
  const g = new THREE.Group();
  const rim = new THREE.Mesh(G.sphere(size, 14, 10), toon('#1a1030'));
  rim.scale.set(0.82, 1.18, 0.45); g.add(rim);
  const ir = new THREE.Mesh(G.sphere(size * 0.78, 14, 10), toon(iris, iris, 0.35));
  ir.scale.set(0.8, 1.15, 0.4); ir.position.z = size * 0.12; ir.position.y = -size * 0.08; g.add(ir);
  const pu = new THREE.Mesh(G.sphere(size * 0.38, 10, 8), toon('#0d0820'));
  pu.scale.set(0.8, 1.1, 0.4); pu.position.set(0, -size * 0.1, size * 0.22); g.add(pu);
  if (white) {
    const wm = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const hl = new THREE.Mesh(G.sphere(size * 0.3, 8, 6), wm); hl.position.set(size * 0.25, size * 0.38, size * 0.3); g.add(hl);
    const hl2 = new THREE.Mesh(G.sphere(size * 0.14, 6, 4), wm); hl2.position.set(-size * 0.22, -size * 0.4, size * 0.3); g.add(hl2);
  }
  g.userData.eye = true;
  return g;
}
function blush(parent, x, y, z, r = 0.05) {
  for (const s of [-1, 1]) {
    const b = new THREE.Mesh(G.sphere(r, 10, 6), new THREE.MeshBasicMaterial({ color: 0xff7f9a, transparent: true, opacity: 0.55 }));
    b.scale.set(1.3, 0.6, 0.3); b.position.set(x * s, y, z); parent.add(b);
  }
}
// Collect eyes of a model and return a blink updater
function blinker(root) {
  const eyes = []; root.traverse(o => { if (o.userData && o.userData.eye) eyes.push(o); });
  let next = 1 + Math.random() * 3, t = -1;
  return dt => {
    next -= dt;
    if (next <= 0 && t < 0) { t = 0; next = 2 + Math.random() * 4; }
    if (t >= 0) { t += dt; const k = t < 0.07 ? 1 - t / 0.07 : t < 0.14 ? (t - 0.07) / 0.07 : 1; eyes.forEach(e => (e.scale.y = Math.max(0.08, k))); if (t >= 0.14) t = -1; }
  };
}

// ---------- Humans ----------
export const SKINS = ['#ffe0c4', '#f1c09a', '#d79a6c', '#a86b43', '#7a4a2a', '#4d2e1c'];
export const HAIRCOLORS = ['#2a1d1a', '#6b3b1f', '#d9a441', '#e8e2d6', '#c43b3b', '#3b6fd1', '#7f4ad9'];
export const OUTFITS = ['#e8573c', '#3c8ce8', '#3fae5a', '#f2b632', '#8a4fd1', '#2d2d3a'];

// ---------- Blender-made people (models/people/*.glb) ----------
const PEOPLE = {};
const PEOPLE_FILES = ['body_boy', 'body_girl', 'hair_short', 'hair_long', 'hair_spiky', 'hair_bun', 'acc_pack', 'acc_cape', 'acc_scarf', 'acc_shawl', 'acc_armor', 'acc_helmet', 'acc_glasses'];
export async function loadPeople() {
  const loader = new GLTFLoader();
  await Promise.all(PEOPLE_FILES.map(n => new Promise(res => loader.load(`models/people/${n}.glb`, g => { PEOPLE[n] = g.scene; res(); }, undefined, () => res(missed(`models/people/${n}.glb`))))));
}
const roleMats = new Map();
function roleMat(role, hex, emissive = false, vc = false) {
  const key = role + hex + vc;
  if (!roleMats.has(key)) roleMats.set(key, painterly(new THREE.MeshToonMaterial({ color: hex, vertexColors: vc, gradientMap: grad(), emissive: emissive ? new THREE.Color(hex) : 0x000000, emissiveIntensity: emissive ? 1.4 : 1 }), role === 'skin' ? 0.25 : 0.7));
  return roleMats.get(key);
}
const lighten = (hex, k) => '#' + new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k).getHexString();
const darken = (hex, k) => '#' + new THREE.Color(hex).lerp(new THREE.Color('#1a1020'), k).getHexString();
function dressUp(obj, L) {
  const colors = {
    skin: L.skin, outfit: L.outfit, trim: L.trim || lighten(L.outfit, 0.75), pants: L.pants || (L.helmet ? '#3a3a44' : '#2f3550'),
    shoes: L.shoes || '#5a3420', belt: darken(L.outfit, 0.7), hair: L.hairColor, brow: L.hairColor, iris: L.eyeColor || '#6a3a2a',
    cape: L.cape, scarf: L.scarf, shawl: '#6d4fa0', armor: '#55596b', sigil: '#a8323a',
  };
  const outlined = [];
  obj.traverse(o => {
    if (!o.isMesh) return;
    const role = o.material.name || '';
    const glow = ['shine', 'lamp', 'visor'].includes(role);
    const hex = colors[role] || '#' + o.material.color.getHexString();
    o.material = role === 'blush' ? new THREE.MeshBasicMaterial({ color: '#ff9aa8', transparent: true, opacity: 0.5 }) : roleMat(role, hex, glow, !glow && !!o.geometry.attributes.color);
    o.castShadow = true;
    if (!['eyewhite', 'iris', 'pupil', 'shine', 'blush', 'mouth', 'lash', 'brow', 'hair'].includes(role) && !/bang|spike|strand|sidelock/.test(o.name)) outlined.push(o);
  });
  if (INK) for (const o of outlined) { const out = new THREE.Mesh(o.geometry, outlineMat); out.raycast = () => {}; o.add(out); }
}
function blendedHuman(L) {
  const body = PEOPLE[L.gender === 'girl' ? 'body_girl' : 'body_boy']; if (!body) return null;
  const root = new THREE.Group();
  const g = body.clone(true); root.add(g);
  const J = {}; g.traverse(o => { if (o.name) J[o.name] = o; });
  const attach = (file, joint) => { const a = PEOPLE[file]; if (a && J[joint]) J[joint].add(a.clone(true)); };
  if (L.helmet) { attach('acc_helmet', 'head'); attach('acc_armor', 'torso'); }
  else attach('hair_' + (PEOPLE['hair_' + L.hair] ? L.hair : 'short'), 'head');
  if (L.pack) attach('acc_pack', 'torso');
  if (L.cape) attach('acc_cape', 'torso');
  if (L.scarf) attach('acc_scarf', 'torso');
  if (L.elder) { attach('acc_shawl', 'torso'); attach('acc_glasses', 'head'); }
  dressUp(g, L);
  root.scale.setScalar(L.scale * (L.elder ? 0.93 : 1));
  const base = { hips: J.hips.position.y };
  let ph = Math.random() * 6, t = Math.random() * 10, blinkT = 2, gesture = null, gT = 0;
  const eyes = [J.eye_L, J.eye_R].filter(Boolean);
  const brows = []; eyes.forEach((e, i) => e.traverse(o => { if (o.name.startsWith('brow')) { o.userData.z0 = o.rotation.z; o.userData.y0 = o.position.y; o.userData.side = i ? 1 : -1; brows.push(o); } }));
  const mouth = J.mouth, mouthOpen = J.mouthopen;
  if (mouthOpen) mouthOpen.scale.setScalar(0.001);
  // facial expressions: eye squint/widen, mouth width and opening, brow tilt and lift
  const FACES = { neutral: [1, 1, 0, 0, 0], happy: [0.38, 1.6, 0.55, -0.1, 0.01], surprised: [1.25, 0.6, 1, 0, 0.03], sad: [0.78, 0.8, 0, 0.4, 0.005], angry: [0.72, 1.1, 0.25, -0.45, -0.01] };
  let face = 'neutral', faceT = 0; const cur = [1, 1, 0, 0, 0];
  root.userData.express = (name, dur = 2) => { face = FACES[name] ? name : 'neutral'; faceT = dur; };
  root.userData.gesture = (name, dur = 0.9) => { gesture = name; gT = dur; };
  root.userData.anim = (dt, speed) => {
    t += dt;
    const sw = Math.min(1, speed / 6), run = Math.min(1, Math.max(0, (speed - 6.5) / 2.5));
    if (speed > 0.3) ph += dt * (4.2 + speed * 0.75);
    const s = Math.sin(ph), c = Math.cos(ph);
    // legs: thigh swing and knee bend on the back swing
    J.hip_L.rotation.x = -s * (0.55 + run * 0.25) * sw; J.hip_R.rotation.x = s * (0.55 + run * 0.25) * sw;
    J.knee_L.rotation.x = Math.max(0, Math.sin(ph + 0.9)) * (0.9 + run * 0.6) * sw + 0.04;
    J.knee_R.rotation.x = Math.max(0, Math.sin(ph + 0.9 + Math.PI)) * (0.9 + run * 0.6) * sw + 0.04;
    // body: bounce, lean, twist, breathing when idle
    J.hips.position.y = base.hips + Math.abs(c) * 0.035 * sw - run * 0.03 + Math.sin(t * 2) * 0.004;
    J.torso.rotation.x = (L.elder ? 0.16 : 0) + (0.04 + run * 0.14) * sw;
    J.torso.rotation.y = s * 0.12 * sw;
    J.torso.scale.y = 1 + Math.sin(t * 2) * 0.008 * (1 - sw);
    J.head.rotation.y = speed > 0.3 ? -s * 0.08 * sw : Math.sin(t * 0.4) * 0.25;
    J.head.rotation.x = speed > 0.3 ? 0 : Math.sin(t * 0.3) * 0.05;
    // arms swing opposite the legs, elbows bend more when running
    let aL = s * (0.5 + run * 0.4) * sw, aR = -s * (0.5 + run * 0.4) * sw, eL = -(0.25 + run * 0.9) * Math.max(0.3, sw), eR = eL, zL = -0.08, zR = 0.08;
    if (speed <= 0.3) { aL = Math.sin(t * 1.5) * 0.03; aR = -aL; eL = eR = -0.18; zL = -0.1; zR = 0.1; }
    if (gT > 0) {
      gT -= dt; const k = Math.min(1, gT * 4, (0.9 - gT + 0.2) * 5);
      if (gesture === 'command') { aR = -1.45 * k + aR * (1 - k); eR = -0.1; }                    // point at the target
      else if (gesture === 'cheer') { aL = aR = -2.7 * k; eL = eR = -0.3; zL = -0.35 * k; zR = 0.35 * k; }
      else if (gesture === 'talk') { aR = -0.6 * k - Math.sin(t * 8) * 0.15 * k; eR = -0.9 * k; }
      if (gT <= 0) gesture = null;
    }
    J.shoulder_L.rotation.set(aL, 0, zL); J.shoulder_R.rotation.set(aR, 0, zR);
    J.elbow_L.rotation.x = eL; J.elbow_R.rotation.x = eR;
    // blink
    blinkT -= dt; if (blinkT < 0) blinkT = 2 + Math.random() * 3;
    const b = blinkT < 0.12 ? Math.abs(blinkT - 0.06) / 0.06 : 1;
    if (faceT > 0) { faceT -= dt; if (faceT <= 0) face = 'neutral'; }
    const goal = FACES[face]; for (let i = 0; i < 5; i++) cur[i] += (goal[i] - cur[i]) * Math.min(1, dt * 10);
    eyes.forEach(e => (e.scale.y = Math.max(0.08, b * cur[0])));
    brows.forEach(o => { o.rotation.z = o.userData.z0 + cur[3] * -o.userData.side; o.position.y = o.userData.y0 + cur[4]; });
    if (mouth) mouth.scale.x = cur[1];
    if (mouthOpen) mouthOpen.scale.setScalar(Math.max(0.001, cur[2]));
  };
  return root;
}

// ---------- Tripo people (models/tripo/people/<id>.glb, rigged, clips idle/walk/run/wave/cheer) ----------
export const TRIPO_PEOPLE = ['boy1', 'boy2', 'boy3', 'girl1', 'girl2', 'girl3', 'maren', 'odo', 'pip', 'corin', 'soldier', 'tavi',
  'voss', 'bram', 'wren', 'lune', 'teo', 'nia', 'rook', 'ivy', 'sera'];
const PEOPLE_AI = {};
export const hasTripoPeople = () => !!PEOPLE_AI.boy1;
export async function loadTripoPeople() {
  const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
  await Promise.all(TRIPO_PEOPLE.map(id => new Promise(res => loader.load(`models/tripo/people/${id}.glb`, g => {
    // people are ~1.7 m (children smaller: set by look.scale)
    const box = new THREE.Box3().setFromObject(g.scene), h = box.max.y - box.min.y, k = 1.75 / h;
    g.scene.scale.setScalar(k); g.scene.position.y = -box.min.y * k;
    g.scene.traverse(o => { if (o.isMesh) { const m = o.material; o.material = rimLit(new THREE.MeshToonMaterial({ map: m.map || null, color: m.map ? 0xffffff : m.color, gradientMap: grad() })); o.castShadow = true; o.frustumCulled = false;
      if (INK && o.isSkinnedMesh) { const out = new THREE.SkinnedMesh(o.geometry, skinOutline()); out.bind(o.skeleton, o.bindMatrix); out.frustumCulled = false; o.parent.add(out); } } });
    // waving and cheering move only the upper body; the legs keep doing what they were doing (the wave clip crouched,
    // which made people look like they were sitting on air)
    const upperOnly = c => { if (/wave|victory/.test(c.name)) c.tracks = c.tracks.filter(t => !/Toe|Foot|Calf|Knee|Thigh|Pelvis|Root|Hips?\b/i.test(t.name)); return c; };
    PEOPLE_AI[id] = { scene: g.scene, clips: g.animations.map(c => upperOnly(inPlace(c, g.scene))) }; res();
  }, undefined, () => res(missed(`models/tripo/people/${id}.glb`))))));
}
// Villagers and story characters came with only an idle and a wave. They all share the hero's skeleton names, but every
// model's bones have their own axes, so clips can't be copied straight over. This carries each bone's turn (away from the
// rest pose, measured in the model's space) from a hero model to theirs, once per person, when they are first needed.
const GIRLS = /maren|lune|ivy|nia|sera|wren|pip|soldier/;
function borrowClips(id) {
  const R = PEOPLE_AI[id], S = PEOPLE_AI[GIRLS.test(id) ? 'girl1' : 'boy1']; R.borrowed = true;
  const nameOf = c => c.name.split(':').pop().replace(/_0\d$/, ''); if (!S || S === R || R.clips.some(c => nameOf(c) === 'walk')) return;
  const src = SkeletonUtils.clone(S.scene), dst = SkeletonUtils.clone(R.scene); src.updateMatrixWorld(true); dst.updateMatrixWorld(true);
  const list = []; dst.traverse(o => { const a = o.isBone && src.getObjectByName(o.name); if (a) list.push({ o, a, s0: a.getWorldQuaternion(new THREE.Quaternion()).invert(), d0: o.getWorldQuaternion(new THREE.Quaternion()), w: new THREE.Quaternion(), keys: [] }); });
  const byBone = new Map(list.map(b => [b.o, b])), pel = list.find(b => b.o.name === 'Pelvis'), hip = list.find(b => b.o.name === 'Hip') || pel; if (!pel) return;
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), sy0 = pel.a.getWorldPosition(v).y, dy0 = pel.o.getWorldPosition(v).y, k = dy0 / sy0, hp0 = hip.o.position.clone();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(hip.o.parent.getWorldQuaternion(q).invert()), ps = 1 / hip.o.parent.getWorldScale(v).x;
  for (const c of S.clips) {
    const n = nameOf(c); if (!['walk', 'standing_relax', 'look_around', 'cast_a_spell'].includes(n)) continue;
    const m = new THREE.AnimationMixer(src), a = m.clipAction(c); a.play(); const N = Math.max(2, Math.ceil(c.duration * 16)), times = [], pos = []; list.forEach(b => (b.keys = []));
    for (let i = 0; i <= N; i++) { const t = Math.min(c.duration * i / N, c.duration - 1e-4); times.push(c.duration * i / N); a.time = t; m.update(0); src.updateMatrixWorld(true);
      for (const b of list) {   // parents come before children, so their new directions are ready
        b.a.getWorldQuaternion(b.w).multiply(b.s0).multiply(b.d0);
        const P = byBone.get(b.o.parent); if (P) q.copy(P.w); else b.o.parent.getWorldQuaternion(q);
        q.invert().multiply(b.w); b.keys.push(q.x, q.y, q.z, q.w); }
      const dy = (pel.a.getWorldPosition(v).y - sy0) * k * ps; pos.push(hp0.x + up.x * dy, hp0.y + up.y * dy, hp0.z + up.z * dy); }
    a.stop(); m.uncacheRoot(src);
    const tr = list.map(b => new THREE.QuaternionKeyframeTrack(b.o.name + '.quaternion', times, b.keys)); tr.push(new THREE.VectorKeyframeTrack(hip.o.name + '.position', times, pos));
    R.clips.push(new THREE.AnimationClip(n, c.duration, tr));
  }
}
function tripoHuman(id, scale = 1) {
  const R = PEOPLE_AI[id]; if (!R) return null; if (!R.borrowed) try { borrowClips(id); } catch (e) { console.warn('clips not borrowed for', id, e.message); }
  const root = new THREE.Group(), g = SkeletonUtils.clone(R.scene); root.add(g); root.scale.setScalar(scale);
  g.rotation.y += -Math.PI / 2;   // Tripo people face +X in their file; turn them so they face where they walk
  { g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3());   // and stand on their own spot
    g.position.x -= c.x / scale; g.position.z -= c.z / scale; }
  const mixer = new THREE.AnimationMixer(g), acts = {};
  for (const c of R.clips) { let k = c.name.split(':').pop().replace(/_0\d$/, ''); if (k === 'wave_goodbye') k = 'wave'; if (k === 'victory_celebration') k = 'cheer'; acts[k] = mixer.clipAction(c); }
  ['wave', 'cheer'].forEach(k => { if (acts[k]) acts[k].setLoop(THREE.LoopOnce, 1); });
  // full-body one-shots (hurt, fall, cast, throw) and held poses (sit) replace walking while they last
  ['hit_to_body', 'fall', 'cast_a_spell', 'pitch_baseball', 'sit', 'dive', 'look_around'].forEach(k => { if (acts[k]) { acts[k].setLoop(THREE.LoopOnce, 1); acts[k].clampWhenFinished = true; } });
  let oneShot = null, oneT = 0;
  root.userData.has = k => !!acts[k]; root.userData.cycleTime = k => (acts[k] ? acts[k].getClip().duration / (acts[k].timeScale || 1) : 1);
  root.userData.animState = () => ({ one: oneShot, pose: root.userData.pose, w: Object.fromEntries(Object.entries(W).filter(([, v]) => v > 0.05).map(([k, v]) => [k, +v.toFixed(2)])) });
  const W = {}, TW = {}; let stillT = 0, lookAt = 8 + Math.random() * 8, lookT = 0;
  root.userData.act = (k, dur) => { const a = acts[k]; if (!a) return false; if (oneShot === k && oneT > 0.25) return true; oneShot = k; oneT = Math.min(dur ?? 9, a.getClip().duration); a.reset(); a.play(); return true; };
  root.userData.pose = null;
  const B = n => g.getObjectByName(n), spine = [B('Spine01'), B('Spine02')], head = B('Head'), hands = [B('L_Hand'), B('R_Hand')], arms = [B('L_Upperarm'), B('R_Upperarm')], calves = [B('L_Calf'), B('R_Calf')];
  // the sit clip ends on a gesture: find once the frame where the body is fully seated with the hands lowest, and hold that
  const sitHold = () => {
    if (R.sitT !== undefined) return R.sitT; const a = acts.sit; if (!a || !hands[0] || !B('Pelvis')) return (R.sitT = null);
    const m2 = new THREE.AnimationMixer(g), s2 = m2.clipAction(a.getClip()); s2.play(); const d = a.getClip().duration, v = new THREE.Vector3(); let best = null, bestScore = 1e9, low = 1e9;
    const samples = [];
    for (let i = 0; i <= 40; i++) { const t = d * i / 40; s2.time = t; m2.update(0); g.updateMatrixWorld(true);
      const py = B('Pelvis').getWorldPosition(v).y, hy = hands[0].getWorldPosition(v).y + hands[1].getWorldPosition(v).y; samples.push([t, py, hy]); low = Math.min(low, py); }
    for (const [t, py, hy] of samples) if (py < low + 0.04) { const sc = hy; if (sc < bestScore) { bestScore = sc; best = t; } }
    s2.stop(); m2.uncacheRoot(g); return (R.sitT = best);
  };
  // a bent arm: the upper arm points at the elbow spot, the forearm at the hand spot (both in the body's own space)
  const foreB = [B('L_Forearm'), B('R_Forearm')], _e1 = new THREE.Vector3(), _e2 = new THREE.Vector3();
  const bendArm = (i, ex, ey, ez, hx, hy, hz, w) => { if (w < 0.01 || !arms[i] || !foreB[i] || !hands[i]) return; root.updateMatrixWorld(true); aimBone(arms[i], foreB[i], root.localToWorld(_e1.set(ex, ey, ez)), w); aimBone(foreB[i], hands[i], root.localToWorld(_e2.set(hx, hy, hz)), w); };
  let lunged = false;
  root.userData.handAt = (i, v) => (hands[i] ? hands[i].getWorldPosition(v) : v.copy(root.position).setY(root.position.y + 1.1));
  let life = Math.random() * 10, seatW = 0, legSign = null, dropY = null;
  const gY0 = g.position.y, _sv = new THREE.Vector3(), _sv2 = new THREE.Vector3(), _sq = new THREE.Quaternion(), _sp = new THREE.Quaternion(), _rt = new THREE.Vector3(), _fw = new THREE.Vector3();
  const rotW = (bone, axis, ang) => { bone.parent.getWorldQuaternion(_sp); _sq.setFromAxisAngle(axis, ang); bone.quaternion.premultiply(_sp.clone().invert().multiply(_sq).multiply(_sp)); bone.updateMatrixWorld(true); };
  const thighB = [B('L_Thigh'), B('R_Thigh')], footB = [B('L_Foot'), B('R_Foot')], gX0 = g.position.x, gZ0 = g.position.z, _a = new THREE.Vector3(), _b = new THREE.Vector3(); let rolled = false, swimPh = 0;
  const axisR = () => { root.updateMatrixWorld(true); root.getWorldQuaternion(_sq); return _rt.set(1, 0, 0).applyQuaternion(_sq); };
  const lowFoot = () => Math.min(...footB.map(f => f.getWorldPosition(_a).y));
  // longer steps for faster travel: each leg swings further along the way it already swings; the body sinks as the legs spread
  const longStride = k => {
    if (!thighB[0] || !footB[0] || k < 1.02) return; axisR(); const y0 = lowFoot(), ax = _rt.clone(), inv = root.getWorldQuaternion(new THREE.Quaternion()).invert();
    thighB.forEach((t, i) => { _a.copy(footB[i].getWorldPosition(_a)).sub(t.getWorldPosition(_b)).applyQuaternion(inv); rotW(t, ax, -Math.atan2(_a.z, -_a.y) * (k - 1)); });
    g.position.y = gY0 - (lowFoot() - y0) / root.scale.x;
  };
  // a real jump: arms swing up on the way up, spread for balance on the way down
  const airArms = (w, rise) => { const up = Math.max(0, rise), dn = Math.max(0, -rise), t = {};
    for (const [k, s] of [['L', 1], ['R', -1]]) t[k] = root.localToWorld(new THREE.Vector3(s * (0.34 + 0.24 * dn), 1.2 + 0.55 * up + 0.15 * dn, 0.34 - 0.24 * dn)); reachArms(root, t, 0.85 * w); };
  // front crawl while moving, sculling hands and cycling legs while treading water
  const swimBody = (lean, dt) => {
    const go = Math.max(0, Math.min(1, (lean - 0.35) / 0.6)); swimPh += dt * (2.2 + go * 1.9); axisR(); const ax = _rt.clone(), q = root.getWorldQuaternion(new THREE.Quaternion()), cs = Math.cos(lean), sn = Math.sin(lean);
    if (legSign === null) { seatBody(0); axisR(); }
    thighB.forEach((b, i) => { const s = Math.sin(swimPh * (go > 0.5 ? 2.6 : 1.3) + i * Math.PI); rotW(b, ax, legSign * (go * s * 0.3 + (1 - go) * (0.45 + s * 0.4))); if (calves[i]) rotW(calves[i], ax, -legSign * (go * (0.12 + Math.max(0, -s) * 0.3) + (1 - go) * (0.75 + s * 0.35))); });
    const t = {}; arms.forEach((b, i) => { if (!b) return; const s = i ? -1 : 1, p = swimPh + i * Math.PI, c = Math.cos(p), d = Math.sin(p), R = 0.5 * root.scale.x; b.getWorldPosition(_a);
      const fwd = c * R, belly = (d > 0 ? d : d * 0.55) * R;   // pull down through the water, recover low over the back
      _b.set(s * 0.05, cs * fwd - sn * belly, sn * fwd + cs * belly).multiplyScalar(go).add(new THREE.Vector3(s * (0.3 + 0.1 * Math.sin(swimPh * 2)), -0.22, 0.3 + 0.1 * Math.cos(swimPh * 2)).multiplyScalar((1 - go) * root.scale.x)).applyQuaternion(q);
      t[i ? 'R' : 'L'] = _a.clone().add(_b); });
    reachArms(root, t, 0.95); if (head) rotW(head, ax, -lean * 0.62);   // face forward, out of the water
  };
  // shoulder roll: the body curls into a ball and turns round its own middle, close to the ground
  const rollBody = k => {
    rolled = true; const e = k * k * (3 - 2 * k), curl = Math.min(1, Math.sin(Math.PI * k) * 1.7), a = e * Math.PI * 2, C = 0.86, cy = C - 0.27 * curl; axisR(); const ax = _rt.clone(); if (legSign === null) { seatBody(0); axisR(); }
    thighB.forEach((b, i) => { rotW(b, ax, legSign * (i ? 2.1 : 1.85) * curl); if (calves[i]) rotW(calves[i], ax, -legSign * 2.2 * curl); });
    spine.forEach(b => b && rotW(b, ax, 0.5 * curl)); if (head) rotW(head, ax, 0.7 * curl);
    g.rotation.x = a; const ry = C - gY0, rz = -gZ0; g.position.set(gX0, cy - (Math.cos(a) * ry - Math.sin(a) * rz), -(Math.sin(a) * ry + Math.cos(a) * rz)); root.updateMatrixWorld(true);
    const t = {}; ['L', 'R'].forEach((s, i) => { if (calves[i]) t[s] = calves[i].getWorldPosition(new THREE.Vector3()).addScaledVector(ax, i ? -0.08 : 0.08); }); reachArms(root, t, 0.8 * curl);   // hands hold the shins
  };
  // in the air: knees drawn up, shins folded back, arms a little out for balance (w 0..1)
  const tuckBody = w => {
    const th = ['L_Thigh', 'R_Thigh'].map(n => g.getObjectByName(n)), ca = calves; if (!th[0] || !ca[0] || !pelvis) return;
    if (legSign === null) seatBody(0);   // measures which way the legs bend on this rig
    root.updateMatrixWorld(true); root.getWorldQuaternion(_sq); _rt.set(1, 0, 0).applyQuaternion(_sq);
    th.forEach((b, i) => rotW(b, _rt, (i ? 0.95 : 0.6) * w * legSign)); ca.forEach((b, i) => b && rotW(b, _rt, -(i ? 1.5 : 1.1) * w * legSign));
  };
  root.userData.tuck = 0;
  const seatBody = w => {
    const th = ['L_Thigh', 'R_Thigh'].map(n => g.getObjectByName(n)), ca = calves; if (!th[0] || !ca[0] || !pelvis) return;
    root.updateMatrixWorld(true); root.getWorldQuaternion(_sq); _fw.set(0, 0, 1).applyQuaternion(_sq); _rt.set(1, 0, 0).applyQuaternion(_sq);
    if (legSign === null) {   // find once which way turns the thigh forward and the shin down for this rig
      const knee = ca[0]; th[0].getWorldPosition(_sv); const q0 = th[0].quaternion.clone();
      rotW(th[0], _rt, 1.4); knee.getWorldPosition(_sv2); legSign = _sv2.sub(_sv).dot(_fw) > 0 ? 1 : -1; th[0].quaternion.copy(q0); th[0].updateMatrixWorld(true);
      pelvis.getWorldPosition(_sv); const standY = _sv.y - root.position.y; dropY = Math.max(0, standY - 0.58);
    }
    const ang = 1.45 * w * legSign;
    th.forEach(b => rotW(b, _rt, ang)); ca.forEach(b => b && rotW(b, _rt, -ang * 1.02));
    g.position.y = gY0 - dropY * w;
    if (w > 0.3 && !root.userData.rideHold) {   // hands rest on the thighs, near the knees
      const t = {}; ['L', 'R'].forEach((sd, i) => { if (!ca[i]) return; ca[i].getWorldPosition(_sv); th[i].getWorldPosition(_sv2); t[sd] = _sv.clone().lerp(_sv2, 0.3).addScaledVector(_rt, i ? 0.03 : -0.03); t[sd].y += 0.07; });
      reachArms(root, t, 0.75 * w);
    }
  };
  // looking at something: the chest turns a little, the neck and head do the rest; talking: small nods and hands that shape the words
  const _lk = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _hr = { L: new THREE.Vector3(), R: new THREE.Vector3() }; let lookY = 0, lookP = 0, talkW = 0, talkPh = Math.random() * 9;
  root.userData.lookTo = null; root.userData.talking = false;
  const lookAndTalk = dt => {
    const T = root.userData.lookTo; let wy = 0, wp = oneShot || root.userData.tuck > 0.1 ? 0 : -0.32;   // the relaxed stance hangs its head; hold it up
    if (T && !oneShot) { root.updateMatrixWorld(true); _lk.copy(T); root.worldToLocal(_lk); const y = Math.atan2(_lk.x, _lk.z), d = Math.hypot(_lk.x, _lk.z);
      if (Math.abs(y) < 2.1 && d > 0.3) { wy = Math.max(-1.15, Math.min(1.15, y)); wp = Math.max(-0.7, Math.min(0.35, Math.atan2(1.5 - _lk.y, d) - 0.32)); } }
    lookY += (wy - lookY) * Math.min(1, dt * 5); lookP += (wp - lookP) * Math.min(1, dt * 5);
    talkW += ((root.userData.talking && !oneShot ? 1 : 0) - talkW) * Math.min(1, dt * 6); if (talkW > 0.01) talkPh += dt;
    const nod = talkW * (Math.sin(talkPh * 5.3) * 0.05 + Math.sin(talkPh * 2.1) * 0.05);
    if (Math.abs(lookY) < 0.01 && Math.abs(lookP) < 0.01 && talkW < 0.01) return;
    root.updateMatrixWorld(true); root.getWorldQuaternion(_sq); _rt.set(1, 0, 0).applyQuaternion(_sq);
    const ax = _rt.clone();
    if (spine[1]) { rotW(spine[1], _up, lookY * 0.25); rotW(spine[1], ax, Math.min(0, wp) * 0.3); }
    if (head) { rotW(head, _up, lookY * 0.55 + talkW * Math.sin(talkPh * 1.3) * 0.06); rotW(head, ax, lookP * 0.8 + nod); }
    if (talkW > 0.02 && seatW < 0.1 && !root.userData.pose) {   // one hand leads, the other answers; they rest between phrases
      const lead = Math.max(0, Math.sin(talkPh * 0.9)), ans = Math.max(0, Math.sin(talkPh * 0.9 - 2.2)), beat = Math.sin(talkPh * 5.1);
      _hr.R.set(-0.22 - lead * 0.12, 1.0 + lead * 0.26 + beat * 0.045 * lead, 0.26 + lead * 0.16); _hr.L.set(0.22 + ans * 0.1, 1.0 + ans * 0.2 + beat * 0.04 * ans, 0.26 + ans * 0.14);
      const k = talkW * 0.95; bendArm(1, -0.27, 0.86, 0.02 + lead * 0.06, _hr.R.x, _hr.R.y, _hr.R.z, k * Math.min(1, lead * 2)); bendArm(0, 0.27, 0.86, 0.02 + ans * 0.05, _hr.L.x, _hr.L.y, _hr.L.z, k * Math.min(1, ans * 2));
    }
  };
  const thighs = ['L_Thigh', 'R_Thigh'].map(n => g.getObjectByName(n)), pelvis = g.getObjectByName('Pelvis');
  root.userData.pelvisY = () => { if (!pelvis) return 0.5; root.updateMatrixWorld(true); return pelvis.getWorldPosition(new THREE.Vector3()).y - root.position.y; };
  const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _f = new THREE.Vector3();
  let cur = null, gT = 0;
  const play = (k) => { const a = acts[k] || acts.idle; if (!a) return; a.play(); cur = a; };
  play(acts.standing_relax ? 'standing_relax' : 'idle'); 
  root.userData.tripo = true;
  root.userData.express = () => {};
  let gAct = null;
  let waveT = 0, waveW = 0;
  root.userData.gesture = (name, dur = 0.9) => { if (name === 'wave') { waveT = Math.max(1.5, dur); return; } if (name === 'talk') return; const k = name === 'cheer' ? 'cheer' : 'wave'; const a = acts[k]; if (!a) return;
    if (gAct && gAct !== a) gAct.fadeOut(0.15); gAct = a; a.reset().setEffectiveWeight(14).fadeIn(0.15).play();   // far heavier than the stance, so the arm really lifts (it has no leg tracks)
    gT = Math.min(dur, a.getClip().duration); };
  root.userData.anim = (dt, speed) => {
    if (gT > 0) { gT -= dt; if (gT <= 0 && gAct) { gAct.fadeOut(0.25); gAct = null; } }
    if (oneT > 0) { oneT -= dt; if (oneT <= 0) oneShot = null; }
    const pose = root.userData.pose;
    if (!pose && acts.sit && acts.sit.paused) acts.sit.paused = false;
    // every clip has a weight that eases toward where it should be: idle, walk and run blend by speed, so starts, stops
    // and the walk-to-run change flow instead of snapping; actions and poses take over the whole body while they last
    const idleK = acts.standing_relax ? 'standing_relax' : 'idle';
    for (const k in TW) TW[k] = 0;
    if (oneShot) TW[oneShot] = 1;
    else if (pose === 'sit' && acts.standing_relax) { TW.standing_relax = 1; }   // seated is built from the relaxed stand: see below
    else if (pose && acts[pose]) {
      TW[pose] = 1; const a = acts[pose];
      if (!(W[pose] > 0.02) && !a.paused) { a.reset(); a.play(); }
      const ht = pose === 'sit' ? sitHold() : null;   // ease into the best seated frame, then rest there
      if (ht !== null && a.time >= ht) { a.time = ht; a.paused = true; }
    } else {
      const sm = (a0, b0, x) => { const t = Math.min(1, Math.max(0, (x - a0) / (b0 - a0))); return t * t * (3 - 2 * t); };
      const wi = 1 - sm(0.1, 0.9, speed), wr = acts.run ? sm(2.0, 3.4, speed) : 0;   // the walk clip is a stroll (about 1 m/s); from 3 m/s on, people jog and run
      TW[idleK] = wi; TW.walk = Math.max(0, 1 - wi - wr); TW.run = wr;
      if (!acts.walk) { TW[idleK] = 1; TW.walk = TW.run = 0; }   // never fall back to the bare rest pose (arms straight out)
      if (lookT > 0 && acts.look_around && speed < 0.2) { TW.look_around = TW[idleK]; TW[idleK] = 0; }
    }
    // idle life: now and then look around when standing still a while
    if (speed < 0.2 && !oneShot && !pose) { stillT += dt; if (acts.look_around && stillT > lookAt) { stillT = 0; lookAt = 9 + Math.random() * 10; lookT = acts.look_around.getClip().duration; acts.look_around.reset().play(); } } else { stillT = 0; lookT = 0; }
    if (lookT > 0) lookT -= dt;
    const rate = oneShot ? 14 : pose ? 7 : 10;
    for (const k in acts) {
      if (k === 'wave' || k === 'cheer') continue;   // gestures are their own upper-body layer
      const tw = TW[k] || 0, a = acts[k]; let w = W[k] || 0;
      w += (tw - w) * Math.min(1, dt * rate); if (w < 0.002 && tw === 0) w = 0; W[k] = w;
      if (w > 0 && !a.isScheduled()) { if (k === 'idle' || k === 'standing_relax' || k === 'walk' || k === 'run') a.play(); }
      a.setEffectiveWeight(w);
    }
    // play the steps as fast as the body moves, so feet don't slide, and keep walk and run in step
    // measured from the clips: at normal rate the walk covers 1.05 m/s and the run 3.5 m/s. Faster than that: quicker and longer steps, half each
    const rw = Math.max(0.6, speed / 1.05 / scale), rr = Math.max(0.7, speed / 3.5 / scale), running = (W.run || 0) > 0.5, rq = running ? rr : rw;
    if (acts.walk) acts.walk.timeScale = Math.min(1.8, rw > 1 ? Math.pow(rw, 0.62) : rw);
    if (acts.run) acts.run.timeScale = Math.min(2, rr > 1 ? Math.pow(rr, 0.7) : rr);
    const strideGo = speed > 0.3 && rq > 1 ? Math.min(1.5, Math.pow(rq, 0.38)) : 1;
    if (acts.walk && acts.run && W.walk > 0.05 && W.run > 0.05) acts.run.time = acts.walk.time / acts.walk.getClip().duration * acts.run.getClip().duration;
    mixer.update(dt);
    life += dt;
    // seated: bend hips and knees from the relaxed stand, lower the body onto the seat, rest the hands on the thighs
    seatW += ((pose === 'sit' && acts.standing_relax && !oneShot ? 1 : 0) - seatW) * Math.min(1, dt * 8);
    if (seatW > 0.002) seatBody(seatW); else if (g.position.y !== gY0) g.position.y = gY0;
    const free = seatW < 0.01 && !oneShot;
    if (free && !(root.userData.swimLean > 0.05) && strideGo > 1.02) longStride(strideGo * (1 - (root.userData.tuck || 0)) + (root.userData.tuck || 0));
    if (free && root.userData.squat > 0.01) { const rh = root.userData.rideHold; root.userData.rideHold = 1; seatBody(root.userData.squat); root.userData.rideHold = rh; }   // knees give on landing
    if (root.userData.tuck > 0.01 && seatW < 0.01) { tuckBody(root.userData.tuck); airArms(root.userData.tuck, root.userData.rise || 0); }
    const lean = root.userData.swimLean || 0; if (lean || g.rotation.x) g.rotation.x = lean > 0.005 ? lean : 0;   // swimming lean (set by the game)
    if (lean > 0.05 && seatW < 0.01) swimBody(lean, dt);
    if (root.userData.roll > 0) rollBody(root.userData.roll); else if (rolled) { rolled = false; g.position.set(gX0, gY0, gZ0); g.rotation.x = 0; }
    // a held body is never fully still: breathing, a slow look around, small weight shifts of the arms and legs
    if (((pose && acts[pose] && acts[pose].paused) || seatW > 0.9) && !oneShot) {
      const br = Math.sin(life * 1.7) * 0.025;
      spine.forEach((b, i) => { if (b) b.rotation.x += br * (i ? 0.6 : 1); });
      if (head) { head.rotation.y += Math.sin(life * 0.37) * 0.32 + Math.sin(life * 1.1) * 0.04; head.rotation.x += Math.sin(life * 0.53 + 1) * 0.07; }
      arms.forEach((b, i) => { if (b) b.rotation.z += Math.sin(life * 0.9 + i * 2) * 0.04; });
      calves.forEach((b, i) => { if (b) b.rotation.x += Math.max(0, Math.sin(life * (root.userData.straddle ? 2.4 : 0.8) + i * 3)) * (root.userData.straddle ? 0.05 : 0.12); });
    }
    lookAndTalk(dt);
    // a wave: the right hand goes up beside the head and swings from the elbow
    if (waveT > 0) waveT -= dt; waveW += ((waveT > 0.25 && !oneShot && !pose ? 1 : 0) - waveW) * Math.min(1, dt * 9);
    if (waveW > 0.02) bendArm(1, -0.6, 1.2, 0.06, -0.5 + Math.sin(life * 9) * 0.22, 1.75, 0.14, waveW * 0.96);
    if (!root.userData.strike && lunged) { lunged = false; g.position.y = gY0; g.position.z = gZ0; }
    // throwing Tether light: the arm winds back, whips through and follows on, and the chest turns with it
    const K = root.userData.strike;
    if (K && !oneShot && seatW < 0.01 && !(root.userData.roll > 0)) {
      if (K.n !== 'charge') K.t += dt / K.dur; K.w = (K.w || 0) + ((K.t < 0.72 ? 1 : 0) - (K.w || 0)) * Math.min(1, dt * (K.t < 0.72 ? 22 : 9));
      if (K.t >= 1.25 || (K.n === 'charge' && K.off)) { if (K.n === 'charge') { K.w -= dt * 6; } if (K.t >= 1.25 || K.w <= 0.02) root.userData.strike = null; }
      const lerp3 = (a, b, k) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * k), key = F => { const t = Math.min(1, K.t); for (let i = 1; i < F.length; i++) if (t <= F[i][0]) { let k = (t - F[i - 1][0]) / (F[i][0] - F[i - 1][0]); k = i === 2 ? 1 - (1 - k) ** 3 : k * k * (3 - 2 * k); return [lerp3(F[i - 1][1], F[i][1], k), lerp3(F[i - 1][2], F[i][2], k), F[i - 1][3] + (F[i][3] - F[i - 1][3]) * k, F[i - 1][4] + (F[i][4] - F[i - 1][4]) * k]; } const L = F[F.length - 1]; return [L[1], L[2], L[3], L[4]]; };
      const arm = (i, e, h) => { const s = i ? -1 : 1; bendArm(i, e[0] * s, e[1], e[2], h[0] * s, h[1], h[2], K.w); };
      const turn = (y, x) => { axisR(); const ax = _rt.clone(); spine.forEach(b => { if (!b) return; rotW(b, _fw.set(0, 1, 0), y * 0.5 * K.w); rotW(b, ax, x * 0.5 * K.w); }); };
      // the body steps into it: one foot forward, the back leg pushes, the hips drop
      const lunge = K.n === 'charge' ? 0.55 : K.t < 0.38 ? -0.25 * Math.sin(K.t / 0.38 * Math.PI / 2) : K.t < 0.56 ? -0.25 + 1.25 * ((K.t - 0.38) / 0.18) : Math.max(0, 1 - ((K.t - 0.56) / 0.6)) ** 1.2;
      if (thighB[0] && footB[0]) { K.leg = (K.leg || 0) + (lunge * (1 - Math.min(1, (root.userData.moving || 0))) - (K.leg || 0)) * Math.min(1, dt * 30); const L = K.leg, fr = K.n === 1 ? 1 : 0; axisR(); const y0 = lowFoot(), ax = _rt.clone();
        rotW(thighB[fr], ax, -0.62 * L); if (calves[fr]) rotW(calves[fr], ax, 0.5 * Math.max(0, L)); rotW(thighB[1 - fr], ax, 0.42 * L); if (calves[1 - fr]) rotW(calves[1 - fr], ax, 0.22 * Math.max(0, L)); g.position.y = gY0 - (lowFoot() - y0) / root.scale.x; g.position.z = gZ0 + 0.16 * L; lunged = true; }
      if (K.n === 'charge') {   // both hands gather the light at the hip, trembling a little as it grows
        const j = Math.sin(life * 42) * 0.008 * Math.min(1, K.power || 0); turn(-0.35, 0.12); arm(1, [0.36, 0.98, -0.2], [0.3 + j, 0.86, 0.1]); arm(0, [0.16, 0.96, 0.24], [-0.16 + j, 0.98 + j, 0.24]);
      } else if (K.n === 2) {   // the third blow: both arms up, then thrown forward together
        const [e, h, y, x] = key([[0, [0.34, 1.02, 0.08], [0.32, 1.1, 0.34], 0, 0], [0.4, [0.36, 1.5, -0.12], [0.2, 1.88, -0.14], 0, -0.22], [0.56, [0.22, 1.24, 0.3], [0.12, 1.24, 0.66], 0, 0.3], [1, [0.32, 1, 0.2], [0.24, 0.86, 0.46], 0, 0.1]]); turn(y, x); arm(0, e, h); arm(1, e, h);
      } else { const i = K.n === 0 ? 1 : 0, s = i ? 1 : -1;
        const [e, h, y, x] = key([[0, [0.36, 1, 0], [0.34, 1.02, 0.28], 0, 0], [0.38, [0.5, 1.2, -0.24], [0.56, 1.46, -0.16], -0.5, -0.05], [0.56, [0.24, 1.24, 0.3], [0.08, 1.32, 0.64], 0.42, 0.12], [1, [0.16, 1.1, 0.26], [-0.2, 0.98, 0.42], 0.5, 0.08]]); turn(y * s, x); arm(i, e, h);
        arm(1 - i, [0.38, 1, 0.04], [0.26, 1.06, 0.3]); }   // the other hand guards
    }
    // riding: open the legs to the sides so the hero sits astride the Kin instead of on an invisible chair
    const st = root.userData.straddle || 0;
    if (st && thighs[0] && thighs[1]) {
      root.updateMatrixWorld(true); _f.set(0, 0, 1).applyQuaternion(root.getWorldQuaternion(_q)).normalize();
      thighs.forEach((b, i) => { b.parent.getWorldQuaternion(_pq); _q.setFromAxisAngle(_f, (i ? -1 : 1) * st); b.quaternion.premultiply(_pq.clone().invert().multiply(_q).multiply(_pq)); });
    }
  };
  return root;
}
function buildHuman0(look = {}) {
  if (look.tripo) { const h = tripoHuman(look.tripo, look.scale || 1); if (h) return h; }
  { const L0 = Object.assign({ gender: 'boy', skin: SKINS[1], hair: 'short', hairColor: HAIRCOLORS[0], outfit: OUTFITS[0], elder: false, helmet: false, scale: 1 }, look);
    const b = blendedHuman(L0); if (b) return b; }
  const L = Object.assign({ gender: 'boy', skin: SKINS[1], hair: 'short', hairColor: HAIRCOLORS[0], outfit: OUTFITS[0], elder: false, helmet: false, scale: 1 }, look);
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const skin = toon(L.skin), cloth = toon(L.outfit), pants = toon(L.helmet ? '#3a3a44' : '#2f3550'), hairM = toon(L.hairColor), shoe = toon('#3a2418');
  const girl = L.gender === 'girl';
  const legs = [];
  for (const s of [-1, 1]) {
    const hip = at(new THREE.Group(), 0.12 * s, 0.78, 0);
    const leg = at(inked(G.cap(0.085, 0.5), pants), 0, -0.33, 0); hip.add(leg);
    const foot = at(inked(G.box(0.14, 0.09, 0.24), shoe), 0, -0.68, 0.04); hip.add(foot);
    body.add(hip); legs.push(hip);
  }
  const torso = at(inked(G.cap(girl ? 0.2 : 0.23, 0.36), cloth), 0, 1.05, 0);
  torso.scale.set(1, 1, 0.75); body.add(torso);
  if (girl) { const skirt = at(inked(G.cone(0.3, 0.32, 10), cloth), 0, 0.82, 0); body.add(skirt); }
  if (L.elder) { const shawl = at(inked(G.cone(0.36, 0.35, 10), toon('#6d4fa0')), 0, 1.22, 0); body.add(shawl); }
  if (L.helmet) { const plate = at(inked(G.box(0.5, 0.35, 0.36), toon('#55596b')), 0, 1.14, 0); body.add(plate); }
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = at(new THREE.Group(), (girl ? 0.25 : 0.29) * s, 1.27, 0);
    const arm = at(inked(G.cap(0.065, 0.36), cloth), 0, -0.22, 0); sh.add(arm);
    const hand = at(inked(G.sphere(0.07, 8, 6), skin), 0, -0.47, 0); sh.add(hand);
    body.add(sh); arms.push(sh);
  }
  // clothing details
  const dark = toon('#2a2230'), metal = toon('#c9a64a');
  const belt = at(inked(G.cyl(0.215, 0.215, 0.06, 12), dark), 0, 0.86, 0); belt.scale.z = 0.78; body.add(belt);
  body.add(at(new THREE.Mesh(G.box(0.07, 0.06, 0.02), metal), 0, 0.86, 0.17));
  const collar = at(inked(G.cyl(0.13, 0.16, 0.07, 10), toon(L.helmet ? '#3a3d46' : '#f2efe6')), 0, 1.37, 0); body.add(collar);
  if (L.pack) { // the player's travel pack with a little lantern
    const pack = at(inked(G.box(0.3, 0.36, 0.16), toon('#7a5236')), 0, 1.08, -0.22); body.add(pack);
    body.add(at(inked(G.box(0.32, 0.08, 0.18), toon('#5a3a22')), 0, 1.28, -0.22));
    const lamp = at(new THREE.Mesh(G.sphere(0.06, 8, 6), toon('#fff2b0', 0xffc860, 1.4)), 0.17, 0.98, -0.22); body.add(lamp);
    for (const s of [-1, 1]) body.add(at(new THREE.Mesh(G.box(0.035, 0.42, 0.02), toon('#5a3a22')), 0.11 * s, 1.12, 0.165));
  }
  if (L.cape) { const cape = at(inked(G.box(0.46, 0.75, 0.04), toon(L.cape)), 0, 1.0, -0.2); cape.rotation.x = 0.12; body.add(cape); body.add(at(new THREE.Mesh(G.box(0.48, 0.05, 0.05), metal), 0, 1.37, -0.19)); }
  if (L.scarf) { const sc = at(inked(new THREE.TorusGeometry(0.15, 0.05, 6, 12), toon(L.scarf)), 0, 1.4, 0); sc.rotation.x = Math.PI / 2; body.add(sc); const tail = at(inked(G.box(0.08, 0.3, 0.04), toon(L.scarf)), 0.08, 1.24, -0.15); tail.rotation.z = 0.2; body.add(tail); }
  if (L.helmet) for (const s of [-1, 1]) { const pad = at(inked(G.sphere(0.12, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), toon('#55596b')), 0.3 * s, 1.3, 0); body.add(pad); }
  const headG = at(new THREE.Group(), 0, 1.6, 0); body.add(headG);
  const head = inked(G.sphere(0.25), skin); head.scale.set(1, 1.05, 0.95); headG.add(head);
  for (const s of [-1, 1]) { const e = at(eye(true, 0.06, L.eyeColor || '#5a3a2a'), 0.09 * s, -0.01, 0.21); headG.add(e); }
  blush(headG, 0.14, -0.08, 0.2, 0.04);
  const mouth = at(new THREE.Mesh(G.box(0.06, 0.012, 0.01), toon('#7a2a2a')), 0, -0.12, 0.235); headG.add(mouth);
  if (L.elder) { const glasses = at(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), toon('#c9a64a')), 0.09, 0, 0.23); headG.add(glasses); const g2 = glasses.clone(); g2.position.x = -0.09; headG.add(g2); }
  if (L.helmet) {
    const h = at(inked(G.sphere(0.29, 14, 10), toon('#55596b')), 0, 0.05, -0.02); h.scale.set(1, 0.95, 1); headG.add(h);
    const visor = at(new THREE.Mesh(G.box(0.36, 0.08, 0.1), toon('#ff3b3b', 0xff2020, 0.9)), 0, 0.02, 0.24); headG.add(visor);
  } else {
    const capH = at(inked(G.sphere(0.27, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), hairM), 0, 0.04, -0.02);
    headG.add(capH);
    // anime bangs: small cones hanging over the forehead
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.085;
      const bang = at(inked(G.cone(0.065, 0.2, 5), hairM), x, 0.13 - Math.abs(i - 2) * 0.015, 0.2 - Math.abs(i - 2) * 0.03);
      bang.rotation.set(Math.PI - 0.5, 0, x * 1.5); headG.add(bang);
    }
    if (L.hair === 'long') {
      const back = at(inked(G.cap(0.2, 0.42), hairM), 0, -0.25, -0.12); back.scale.set(1.2, 1, 0.6); headG.add(back);
    } else if (L.hair === 'spiky') {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const sp = at(inked(G.cone(0.08, 0.26, 5), hairM), Math.cos(a) * 0.15, 0.2, Math.sin(a) * 0.15 - 0.03);
        sp.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); headG.add(sp);
      }
    } else if (L.hair === 'bun') {
      const bun = at(inked(G.sphere(0.12, 10, 8), hairM), 0, 0.12, -0.26); headG.add(bun);
    } else {
      const back = at(inked(G.sphere(0.25, 12, 8), hairM), 0, -0.02, -0.07); back.scale.set(1.05, 0.9, 0.95); headG.add(back);
    }
  }
  root.scale.setScalar(L.scale * (L.elder ? 0.93 : 1));
  let phase = 0;
  const blink = blinker(root);
  root.userData.anim = (dt, speed) => {
    blink(dt);
    const moving = speed > 0.3;
    phase += dt * (moving ? 6 + speed * 0.9 : 2);
    const sw = moving ? Math.min(1, speed / 6) * 0.8 : 0;
    legs[0].rotation.x = Math.sin(phase) * sw; legs[1].rotation.x = -Math.sin(phase) * sw;
    arms[0].rotation.x = -Math.sin(phase) * sw * 0.8; arms[1].rotation.x = Math.sin(phase) * sw * 0.8;
    body.position.y = moving ? Math.abs(Math.sin(phase)) * 0.05 : Math.sin(phase) * 0.008;
    headG.rotation.z = moving ? 0 : Math.sin(phase * 0.5) * 0.03;
  };
  return root;
}

// ---------- Kin: Primal fragments ----------
// Stone and crystal bodies, glowing rune seams, mask faces. Built from simple shapes so they run on any phone.

const glowMat = (lin, k = 1.3) => toon(LINEAGES[lin].color, LINEAGES[lin].glow, k);
function shard(r, h, mat, sides = 4) { const m = inked(new THREE.ConeGeometry(r, h, sides), mat); return m; }
function crystal(r, mat, stretch = 1.6) { const m = inked(new THREE.OctahedronGeometry(r, 0), mat); m.scale.y = stretch; return m; }
function seam(parent, w, h, d, x, y, z, mat, rz = 0, ry = 0) { const m = at(new THREE.Mesh(G.box(w, h, d), mat), x, y, z); m.rotation.set(0, ry, rz); parent.add(m); return m; }
// Mask face: a carved plate with two glowing slits
function mask(parent, w, h, x, y, z, plateColor, lin, tilt = 0.25) {
  const g = at(new THREE.Group(), x, y, z);
  const plate = inked(new THREE.CylinderGeometry(w / 2, w / 2 * 0.75, 0.05, 6), toon(plateColor));
  plate.rotation.x = Math.PI / 2; plate.scale.z = h / w; g.add(plate);
  for (const s of [-1, 1]) { const e = at(new THREE.Mesh(G.box(w * 0.28, h * 0.09, 0.03), glowMat(lin, 1.8)), s * w * 0.2, h * 0.06, 0.03); e.rotation.z = -tilt * s; g.add(e); }
  const mark = at(new THREE.Mesh(G.box(0.012, h * 0.3, 0.02), glowMat(lin, 1.2)), 0, -h * 0.2, 0.03); g.add(mark);
  parent.add(g); return g;
}
function orbitRing(parent, n, radius, y, mat, size = 0.06, stretch = 1.8) {
  const o = at(new THREE.Group(), 0, y, 0);
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; const c = at(crystal(size, mat, stretch), Math.cos(a) * radius, Math.sin(i * 1.7) * 0.06, Math.sin(a) * radius); o.add(c); }
  parent.add(o); return o;
}

const BUILDERS = {
  kharnling() { // forge hound
    const g = new THREE.Group(); const stone = toon('#34303a'), plate = toon('#4a4450'), glow = glowMat('forge');
    const body = at(inked(new THREE.DodecahedronGeometry(0.32, 0), stone), 0, 0.5, 0); body.scale.set(0.95, 0.85, 1.45); g.add(body);
    for (let i = 0; i < 3; i++) { const p = at(inked(G.box(0.34 - i * 0.04, 0.07, 0.2), plate), 0, 0.76 - i * 0.02, 0.18 - i * 0.2); p.rotation.x = 0.25; g.add(p); }
    for (const s of [-1, 1]) { seam(g, 0.02, 0.03, 0.62, 0.29 * s, 0.5, 0, glow); seam(g, 0.02, 0.16, 0.02, 0.27 * s, 0.42, 0.2, glow, 0.5 * s); }
    const head = at(new THREE.Group(), 0, 0.72, 0.48); g.add(head);
    const skull = inked(G.box(0.32, 0.26, 0.3), stone); head.add(skull);
    const snout = at(inked(G.box(0.2, 0.14, 0.22), plate), 0, -0.05, 0.2); head.add(snout);
    mask(head, 0.3, 0.2, 0, 0.04, 0.16, '#e8dcc8', 'forge');
    for (const s of [-1, 1]) { const ear = at(shard(0.07, 0.24, stone, 3), 0.12 * s, 0.2, -0.06); ear.rotation.z = -0.3 * s; head.add(ear); }
    const jaw = at(new THREE.Mesh(G.box(0.16, 0.02, 0.02), glow), 0, -0.12, 0.31); head.add(jaw);
    const legs = [];
    for (const [x, z] of [[-0.17, 0.28], [0.17, 0.28], [-0.17, -0.3], [0.17, -0.3]]) { const l = at(inked(G.box(0.1, 0.32, 0.12), plate), x, 0.18, z); g.add(l); legs.push(l); }
    const orbit = orbitRing(g, 5, 0.3, 0.92, glow, 0.045); orbit.position.z = 0.32;
    const tail = at(new THREE.Group(), 0, 0.6, -0.5); g.add(tail);
    for (let i = 0; i < 3; i++) tail.add(at(crystal(0.06 - i * 0.012, i === 2 ? glow : plate), 0, i * 0.1, -i * 0.1));
    g.userData.parts = { head, legs, tail, orbit };
    return g;
  },
  solvyrm() { // dawn serpent
    const g = new THREE.Group(); const gold = toon('#efd99a'), pale = toon('#fff4d6'), glow = glowMat('dawn');
    const segs = [];
    for (let i = 0; i < 7; i++) {
      const r = 0.2 - i * 0.018;
      const sgm = at(inked(new THREE.IcosahedronGeometry(r, 0), i % 2 ? pale : gold), 0, 0.22 + Math.max(0, 3 - i) * 0.12, 0.3 - i * 0.2);
      g.add(sgm); segs.push(sgm);
      if (i < 6) seam(g, 0.16 - i * 0.015, 0.02, 0.02, 0, sgm.position.y, sgm.position.z - 0.1, glow);
    }
    const tip = at(crystal(0.06, glow, 2.4), 0, 0.22, -1.1); tip.rotation.x = Math.PI / 2; g.add(tip);
    const head = at(new THREE.Group(), 0, 0.78, 0.48); g.add(head);
    head.add(inked(new THREE.IcosahedronGeometry(0.2, 0), gold));
    const disc = at(inked(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 12), toon('#f6c64a')), 0, 0.02, 0.12); disc.rotation.x = Math.PI / 2; head.add(disc);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const ray = at(shard(0.03, 0.12, glow, 3), Math.cos(a) * 0.27, Math.sin(a) * 0.27 + 0.02, 0.12); ray.rotation.z = a - Math.PI / 2; head.add(ray); }
    mask(head, 0.24, 0.17, 0, 0.0, 0.15, '#fff4d6', 'dawn', 0.1);
    const halo = at(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.018, 6, 24), glow), 0, 0.32, -0.02); halo.rotation.x = Math.PI / 2; head.add(halo);
    g.userData.parts = { head, segs, orbit: null, serpent: true };
    return g;
  },
  umbrisk() { // grief moth
    const g = new THREE.Group(); const ash = toon('#3b3442'), pale = toon('#cfc6d6'), glow = glowMat('grief');
    const body = at(crystal(0.16, ash, 2.2), 0, 0.95, 0); body.rotation.x = Math.PI / 2.4; g.add(body);
    const head = at(new THREE.Group(), 0, 1.08, 0.26); g.add(head);
    head.add(inked(new THREE.IcosahedronGeometry(0.13, 0), ash));
    mask(head, 0.2, 0.18, 0, 0, 0.1, '#d8d0dc', 'grief', 0.45);
    for (const s of [-1, 1]) { const an = at(shard(0.02, 0.24, pale, 3), 0.07 * s, 0.2, 0.0); an.rotation.set(-0.3, 0, -0.35 * s); head.add(an); }
    const wings = [];
    for (const s of [-1, 1]) for (const [up, sz] of [[1, 1], [-1, 0.65]]) {
      const w = at(new THREE.Group(), 0.06 * s, 0.98 + up * 0.04, 0); g.add(w);
      const wm = at(new THREE.Mesh(new THREE.CircleGeometry(0.38 * sz, 5), new THREE.MeshToonMaterial({ color: '#2c2634', gradientMap: grad(), side: THREE.DoubleSide })), 0.3 * sz * s, 0.16 * up * sz, -0.05); wm.rotation.z = up * 0.5 * s; w.add(wm);
      const rim = at(new THREE.Mesh(new THREE.RingGeometry(0.34 * sz, 0.38 * sz, 5), new THREE.MeshBasicMaterial({ color: 0x150f1c, side: THREE.DoubleSide })), 0.3 * sz * s, 0.16 * up * sz, -0.045); rim.rotation.z = up * 0.5 * s; w.add(rim);
      for (const zz of [-0.04, -0.06]) { const eyeSpot = at(new THREE.Mesh(new THREE.RingGeometry(0.05 * sz, 0.09 * sz, 12), new THREE.MeshBasicMaterial({ color: 0xc08aff, side: THREE.DoubleSide })), 0.32 * sz * s, 0.16 * up * sz, zz); w.add(eyeSpot); }
      w.userData.side = s; wings.push(w);
    }
    const orbit = orbitRing(g, 6, 0.45, 0.8, toon('#6a6070'), 0.025, 1);
    g.userData.parts = { head, wings, orbit, flyer: true, moth: true };
    return g;
  },
  vaelynx() { // storm lynx
    const g = new THREE.Group(); const slate = toon('#5a6272'), dark = toon('#3c4250'), glow = glowMat('storm');
    const body = at(inked(new THREE.DodecahedronGeometry(0.3, 0), slate), 0, 0.5, 0); body.scale.set(0.85, 0.8, 1.5); g.add(body);
    for (const s of [-1, 1]) { seam(g, 0.02, 0.2, 0.02, 0.24 * s, 0.52, 0.1, glow, 0.7 * s); seam(g, 0.02, 0.2, 0.02, 0.25 * s, 0.5, -0.12, glow, -0.6 * s); }
    const head = at(new THREE.Group(), 0, 0.74, 0.44); g.add(head);
    head.add(inked(new THREE.DodecahedronGeometry(0.17, 0), slate));
    mask(head, 0.24, 0.18, 0, 0, 0.13, '#2c3240', 'storm', 0.4);
    for (const s of [-1, 1]) { const ear = at(shard(0.06, 0.26, dark, 3), 0.1 * s, 0.2, -0.02); ear.rotation.z = -0.2 * s; head.add(ear); head.add(at(crystal(0.025, glow, 2), 0.12 * s, 0.36, -0.02)); }
    const legs = [];
    for (const [x, z] of [[-0.15, 0.28], [0.15, 0.28], [-0.15, -0.3], [0.15, -0.3]]) { const l = at(inked(G.cap(0.055, 0.24), dark), x, 0.18, z); g.add(l); legs.push(l); }
    const orbit = orbitRing(g, 4, 0.48, 0.7, toon('#cfe0ff', 0x6aa8ff, 0.5), 0.05, 3);
    const tail = at(new THREE.Group(), 0, 0.6, -0.48); g.add(tail);
    const tl = inked(G.cap(0.05, 0.3), slate); tl.rotation.x = -0.9; tail.add(tl);
    tail.add(at(crystal(0.05, glow, 2), 0, 0.15, -0.2));
    g.userData.parts = { head, legs, tail, orbit };
    return g;
  },
  thalossk() { // coral-ruin crab
    const g = new THREE.Group(); const coral = toon('#d9776a'), stone = toon('#d8d0c0'), glow = glowMat('tide'), shellC = toon('#b85a58');
    const shell = at(inked(new THREE.DodecahedronGeometry(0.38, 0), shellC), 0, 0.5, -0.08); shell.scale.set(1.1, 0.8, 1); g.add(shell);
    const pillar = at(inked(G.cyl(0.07, 0.08, 0.36, 6), stone), 0.1, 0.92, -0.1); pillar.rotation.z = 0.15; g.add(pillar);
    const broken = at(inked(G.box(0.18, 0.06, 0.18), stone), 0.13, 1.1, -0.1); broken.rotation.z = 0.3; g.add(broken);
    for (let i = 0; i < 4; i++) { const c = at(crystal(0.05, glow, 1.6), Math.cos(i * 1.6) * 0.3, 0.68, Math.sin(i * 1.6) * 0.25 - 0.08); g.add(c); }
    seam(g, 0.5, 0.02, 0.02, 0, 0.42, 0.22, glow);
    const head = at(new THREE.Group(), 0, 0.36, 0.3); g.add(head);
    head.add(inked(G.box(0.3, 0.14, 0.12), coral));
    for (const s of [-1, 1]) { head.add(at(inked(G.cyl(0.02, 0.02, 0.18, 5), coral), 0.1 * s, 0.14, 0)); head.add(at(new THREE.Mesh(G.sphere(0.035, 8, 6), glowMat('tide', 1.8)), 0.1 * s, 0.24, 0)); }
    const legs = [];
    for (const s of [-1, 1]) {
      const claw = at(new THREE.Group(), 0.3 * s, 0.3, 0.32); g.add(claw);
      claw.add(at(inked(new THREE.DodecahedronGeometry(s > 0 ? 0.13 : 0.1, 0), coral), 0, 0, 0.05));
      const pin = at(shard(0.05, 0.18, coral, 4), 0.03 * s, 0.07, 0.17); pin.rotation.x = 1.3; claw.add(pin);
      legs.push(claw);
      for (let i = 0; i < 2; i++) { const l = at(inked(G.box(0.26, 0.04, 0.04), shellC), 0.34 * s, 0.14, -0.05 - i * 0.18); l.rotation.z = 0.6 * s; g.add(l); }
    }
    g.userData.parts = { head, legs, claws: true, orbit: null };
    return g;
  },
  fawnroot() { // bark-and-jade fawn
    const g = new THREE.Group(); const bark = toon('#6b4a32'), light = toon('#a6805a'), glow = glowMat('bloom');
    const body = at(inked(new THREE.DodecahedronGeometry(0.27, 0), bark), 0, 0.62, 0); body.scale.set(0.8, 0.8, 1.35); g.add(body);
    for (let i = 0; i < 4; i++) g.add(at(crystal(0.05, glow, 2), (i % 2 ? 0.08 : -0.08), 0.85, 0.2 - i * 0.14));
    const head = at(new THREE.Group(), 0, 0.92, 0.36); g.add(head);
    head.add(inked(new THREE.DodecahedronGeometry(0.15, 0), bark));
    mask(head, 0.2, 0.17, 0, 0, 0.12, '#cdb48c', 'bloom', 0.15);
    for (const s of [-1, 1]) {
      const ear = at(shard(0.05, 0.18, light, 3), 0.14 * s, 0.06, -0.04); ear.rotation.z = -1.1 * s; head.add(ear);
      const ant = at(new THREE.Group(), 0.06 * s, 0.16, -0.02); head.add(ant);
      const a1 = shard(0.025, 0.22, glow, 4); a1.rotation.z = -0.3 * s; a1.position.y = 0.1; ant.add(a1);
      const a2 = at(shard(0.02, 0.12, glow, 4), 0.06 * s, 0.14, 0); a2.rotation.z = -0.9 * s; ant.add(a2);
    }
    const legs = [];
    for (const [x, z] of [[-0.12, 0.22], [0.12, 0.22], [-0.12, -0.24], [0.12, -0.24]]) { const l = at(inked(G.cap(0.03, 0.36), light), x, 0.24, z); g.add(l); legs.push(l); }
    const tail = at(shard(0.06, 0.16, glow, 4), 0, 0.72, -0.38); tail.rotation.x = -2; g.add(tail);
    g.userData.parts = { head, legs, tail, orbit: null };
    return g;
  },
};

// Awakening look: Calm adds a crystal halo and wings, Fury adds spikes and horns.
function addAwakening(g, species, stage, path) {
  if (!stage) return;
  const lin = SPECIES[species].type, glow = glowMat(lin, 1.5 + stage * 0.3);
  const box = new THREE.Box3().setFromObject(g); const top = box.max.y, zBack = box.min.z, zFront = box.max.z;
  const P = g.userData.parts;
  if (path === 'calm') {
    P.calmOrbit = orbitRing(g, stage === 1 ? 4 : 7, 0.65, top * 0.6, toon('#ffffff', LINEAGES[lin].glow, 0.9), 0.06, 2.2);
    if (stage === 2) {
      for (const s of [-1, 1]) { const w = at(new THREE.Group(), 0.15 * s, top * 0.75, 0); for (let i = 0; i < 4; i++) { const c = at(crystal(0.055, glow, 2.8), (0.12 + i * 0.1) * s, i * 0.05, -i * 0.04); c.rotation.z = (0.9 + i * 0.15) * -s; w.add(c); } g.add(w); }
      const halo = at(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 6, 28), glow), 0, top + 0.18, (zFront + zBack) / 2 + 0.2); halo.rotation.x = Math.PI / 2; g.add(halo);
    }
  } else {
    const n = stage === 1 ? 3 : 5, spine = top * (P.flyer ? 0.85 : 0.72);
    for (let i = 0; i < n; i++) { const z = zFront * 0.3 - (i / n) * (zFront - zBack) * 0.55; const sp = at(shard(0.045, 0.14 + stage * 0.05 - i * 0.015, glow, 4), 0, spine, z); sp.rotation.x = -1.0; g.add(sp); }
    for (const sd of [-1, 1]) { const flank = at(shard(0.035, 0.12 + stage * 0.04, glow, 4), 0.2 * sd, spine * 0.85, 0); flank.rotation.set(0, 0, -1.1 * sd); g.add(flank); }
    if (stage === 2 && P.head) for (const s of [-1, 1]) { const h = at(shard(0.05, 0.32, toon('#2a2228'), 4), 0.12 * s, 0.25, 0); h.rotation.set(-0.6, 0, -0.5 * s); P.head.add(h); P.head.add(at(crystal(0.03, glow, 2), 0.2 * s, 0.4, -0.1)); }
  }
}

function hollowify(group) {
  // Corruption: dark stone and violet glow everywhere
  group.traverse(o => {
    if (o.isMesh && o.material && o.material.isMeshToonMaterial) {
      const e = o.material.emissive.getHex();
      if (e) o.material = toon('#a04cff', 0x8a2cff, 1.5);
      else { const c = o.material.color.clone().lerp(new THREE.Color('#1c1426'), 0.7); o.material = toon('#' + c.getHexString()); }
    }
  });
  const aura = new THREE.Group();
  const am = new THREE.MeshBasicMaterial({ color: 0xa040ff, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), am); p.userData.a = (i / 8) * Math.PI * 2; p.userData.h = Math.random(); aura.add(p); }
  group.add(aura);
  return aura;
}

const smooth01 = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
function buildKin0(species, { hollow = false, scale = 1, stage = 0, path = null, echo = false } = {}) {
  const root = new THREE.Group(); root.rotation.order = 'YXZ';   // leaning follows the way the Kin faces
  const g = fromGlb(species) || (BUILDERS[species] || BUILDERS.fawnroot)();
  addAwakening(g, species, stage, path);
  root.add(g);
  const aura = hollow ? hollowify(g) : null;
  if (echo) g.traverse(o => { if (o.isMesh && o.material) { o.material = new THREE.MeshBasicMaterial({ color: LINEAGES[SPECIES[species].type].color, transparent: true, opacity: 0.45, depthWrite: false }); } });
  g.scale.setScalar(scale);
  const P = g.userData.parts;
  let ph = Math.random() * 6;
  let kt = Math.random() * 10, mvS = 0, atkS = 0, rs = 0, fl = 0, fv = 0, sinkY = 0;
  root.userData.anim = (dt, speed, attacking = 0) => {
    if (P && P.rig) {
      // smoothed speed picks the clip, so the Kin doesn't flicker between walk and run every frame
      rs += (speed - rs) * Math.min(1, dt * 8); const speedS = rs;
      const A = P.acts, K = root.userData.atk, turn = Math.min(1.2, Math.abs(root.userData.turn || 0)), go = Math.max(speedS, turn > 0.25 ? turn * 1.1 : 0), ws = root.scale.x * scale || 1;   // it steps round when it turns on the spot
      if (K && A.slash && K.kind !== 'heal' && K.kind !== 'guard') { P.play('slash', 0.1); A.slash.paused = false; A.slash.timeScale = 0; A.slash.time = Math.max(0, Math.min(A.slash.getClip().duration - 0.01, P.M.hit + (K.p < 0 ? K.p * 0.75 : K.p * 0.55))); }
      else if (go > 5.5 && A.run) P.play('run');
      else if (go > 0.35 || !A.idle) P.play('walk');
      else P.play('idle', 0.35);
      const st = P.M.stride * ws, rs2 = P.M.runStride * ws;
      if (A.walk) A.walk.timeScale = !A.idle && go <= 0.35 ? 0.4 : Math.min(2.6, Math.max(0.45, st > 0.15 ? go / st : go / 2.4));
      if (species === 'solvyrm' && A.walk) A.walk.setEffectiveWeight(0.22);   // a serpent glides on its belly: its walk clip lifted half the body, so only a trace of it is kept and the tail does the rest
      sinkY += ((P.cur === A.run && A.run ? P.M.sinkRun : species !== 'solvyrm' && P.cur === A.walk && (A.idle || go > 0.35) ? P.M.sink : 0) - sinkY) * Math.min(1, dt * 8);
      if (A.run) A.run.timeScale = Math.min(1.9, Math.max(0.6, rs2 > 0.4 ? go / rs2 : go / 8));
      P.mixer.update(dt);
    }
    if (P && P.motion) { kt += dt; mvS += (Math.min(1, speed / 5) - mvS) * Math.min(1, dt * 6); atkS = Math.max(attacking ? 1 : 0, atkS - dt * 4); const pr = (root.userData.recoil || 0);
      P.motion.forEach(u => { u.uT.value = kt; u.uPhase.value += dt * (2 + speed * 1.6); u.uMove.value = Math.max(mvS, 0.08); { const q = root.userData.atkPose; u.uAtk.value = Math.max(q ? q.a * 0.35 + q.s : atkS, pr * 2); } }); }
    let gait = 0; ph += dt * (speed > 0.3 ? 10 : 2.5);
    const mv = speed > 0.3;
    g.scale.setScalar(scale); { const br = Math.sin(kt * 1.9) * (mv ? 0.004 : 0.012); g.scale.y *= 1 + br; g.scale.x *= 1 - br * 0.4; } if (!(P && P.motion)) kt += dt;   // breathing
    if (P.flyer) {
      g.position.y = 0.05 + Math.sin(ph * 0.5) * 0.08;
      if (P.wings) P.wings.forEach(w => (w.rotation.y = Math.sin(ph * (mv ? 1.2 : 0.7)) * 0.6 * -w.userData.side));
    } else {
      if (P.rig) { const w = P.acts.walk, bound = P.acts.run ? 0 : Math.min(1, Math.max(0, (rs - 3) / 3)), c = w ? w.time / w.getClip().duration * Math.PI * 2 : 0; g.position.y = bound * Math.abs(Math.sin(c)) * 0.09; gait = bound * Math.cos(c) * 0.075; }   // fast four-legged Kin bound: front and back rise in turn
      else g.position.y = mv ? Math.abs(Math.sin(ph)) * 0.06 : Math.sin(ph) * 0.012;
      if (P.legs) P.legs.forEach((l, i) => (l.rotation.x = mv ? Math.sin(ph + (i % 2) * Math.PI) * 0.6 : 0));
      if (P.tail) P.tail.rotation.y = Math.sin(ph * (mv ? 1 : 0.7)) * 0.35;
    }
    if (P.serpent && P.segs) P.segs.forEach((s, i) => { if (s.userData.x0 === undefined) s.userData.x0 = s.position.x; s.position.x = s.userData.x0 + Math.sin(ph * 0.6 - i * 0.8) * 0.08 * (i + 1) * 0.5; });
    if (P.orbit) P.orbit.rotation.y += dt * 1.2;
    if (P.calmOrbit) P.calmOrbit.rotation.y -= dt * 0.8;
    if (P.head) P.head.rotation.x = attacking > 0 ? -0.4 * attacking : Math.sin(ph * 0.5) * 0.05;
    // lunge forward when attacking, recoil when hit
    // the blow: gather back and low, burst forward, then settle. a = gathering, s = striking (from userData.atk.p: -1 start, 0 hit, 1 over)
    const K = root.userData.atk, U = root.userData; let A1 = 0, S1 = 0;
    if (K) { const p = K.p; A1 = p < -0.25 ? smooth01((p + 1) / 0.6) : p < 0 ? -p / 0.25 : 0; S1 = p < -0.25 ? 0 : p < 0 ? 1 + p / 0.25 : p < 0.18 ? 1 : 1 - smooth01((p - 0.18) / 0.82); }
    U.atkPose = K ? { a: A1, s: S1, side: K.side || 1, kind: K.kind } : null;
    const kd = K ? K.kind : '', sd = K ? K.side || 1 : 1, over = K && K.p > 0.2 ? Math.sin(Math.min(1, (K.p - 0.2) / 0.8) * Math.PI * 2) * 0.05 * (1 - K.p) : 0;
    let px = 0, py = 0, pz = 0, rx = gait, ry = 0, rz = U.shake || 0;
    if (kd === 'melee') { pz = -0.2 * A1 + 0.3 * S1; py = -0.05 * A1 + 0.08 * Math.sin(S1 * Math.PI); rx += -0.16 * A1 + 0.24 * S1; ry = sd * (0.3 * A1 - 0.34 * S1); rz += sd * 0.07 * (A1 - S1); }
    else if (kd === 'dash') { pz = -0.24 * A1 + 0.12 * S1; py = -0.05 * A1; rx += 0.12 * A1 + 0.1 * S1; }
    else if (kd === 'proj') { pz = -0.14 * A1 + 0.1 * S1 - 0.16 * Math.max(0, K.p > 0 ? 1 - Math.abs(K.p - 0.25) * 4 : 0); rx += -0.26 * A1 + 0.14 * S1; py = 0.03 * A1; }
    else if (kd === 'area') { py = -0.05 * A1; rx += -0.1 * A1 + 0.12 * S1; }
    else if (kd === 'heal') { py = 0.06 * A1; rx += -0.18 * A1; }
    else if (kd === 'guard') { py = -0.05 * (A1 + S1); rx += 0.1 * (A1 + S1); }
    // hit: a kick into a spring, so the body rocks back and settles instead of jumping
    const rc = U.recoil || 0; if (rc > (U.rcWas || 0) + 0.01) fv += 3.2; U.rcWas = rc; if (rc > 0) U.recoil = Math.max(0, rc - dt);
    { const h = Math.min(dt, 0.05); fv += (-fl * 190 - fv * 15) * h; fl += fv * h; } U.flinch = fl;
    if (P && P.rig) P.live(dt, rs, root);
    const tip = Math.abs(rx - fl * 1.6 + over); if (P && P.rig) py += sinkY * scale + Math.sin(tip) * P.M.half * scale * 0.7;   // tilting the body never pushes feet into the ground
    g.position.x = px; g.position.y += py + over * 0.3; g.position.z = pz - fl * 0.9; g.rotation.set(rx - fl * 1.6 + over, ry, rz);
    const sq = kd === 'area' ? 0.12 * A1 - 0.1 * S1 : 0.05 * A1; g.scale.x *= 1 + sq * 0.6; g.scale.y *= 1 - sq; g.scale.z *= kd === 'dash' ? 1 - 0.1 * A1 + 0.14 * S1 : 1 + 0.05 * S1;
    if (aura) aura.children.forEach(p => {
      p.userData.a += dt * 1.5; p.userData.h = (p.userData.h + dt * 0.4) % 1;
      p.position.set(Math.cos(p.userData.a) * 0.55, 0.2 + p.userData.h * 1.0, Math.sin(p.userData.a) * 0.55);
      p.rotation.y += dt * 3;
    });
  };
  return root;
}

export function purifyModel(root, species, opts = {}) {
  const fresh = buildKin(species, opts);
  root.clear();
  fresh.children.slice().forEach(c => root.add(c));
  root.userData.anim = fresh.userData.anim;
}

// Sit a placed piece on uneven ground: its lowest footprint corner touches the ground, the rest sinks a little
// into the slope instead of hanging in the air.
const _bx = new THREE.Box3();
export function seat(o, H, yOff = 0) {
  o.updateMatrixWorld(true); _bx.setFromObject(o);
  if (_bx.isEmpty()) return;
  const cx = o.position.x, cz = o.position.z, hx = (_bx.max.x - _bx.min.x) * 0.35, hz = (_bx.max.z - _bx.min.z) * 0.35;
  const bottom = _bx.min.y - o.position.y;
  let lo = Infinity, hi = -Infinity;
  for (const [dx, dz] of [[0, 0], [hx, hz], [-hx, hz], [hx, -hz], [-hx, -hz]]) { const h = H(cx + dx, cz + dz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
  o.position.y = lo + yOff - bottom - Math.min(0.6, (hi - lo) * 0.15) - 0.05;
  // Tripo houses stand on short posts; set the floor down on the ground so they don't look like they hover
  if (o.userData.envName && /cottage/.test(o.userData.envName)) o.position.y -= (_bx.max.y - _bx.min.y) * 0.17;
}
// Steep ground shows bare rock instead of grass, moss or ash.
export function slopeTint(geo, hex) {
  const n = geo.attributes.normal, c = geo.attributes.color, rock = new THREE.Color(hex), tmp = new THREE.Color();
  if (!c) return;
  for (let i = 0; i < n.count; i++) {
    const k = Math.min(1, Math.max(0, (0.9 - n.getY(i)) / 0.25)); if (k <= 0) continue;
    tmp.setRGB(c.getX(i), c.getY(i), c.getZ(i)).lerp(rock, k * 0.85); c.setXYZ(i, tmp.r, tmp.g, tmp.b);
  }
  c.needsUpdate = true;
}

// Collider size for a placed piece: the old Blender sizes were smaller than some Tripo models (the well, houses),
// so solid things get at least most of their real footprint. Trees and lamps keep their trunk-sized collider.
// the shape of a placed prop in its own (unrotated) frame
export function propShape(o) {
  const ry = o.rotation.y; o.rotation.y = 0; o.updateMatrixWorld(true); _bx.setFromObject(o); o.rotation.y = ry; o.updateMatrixWorld(true);
  return { cx: (_bx.min.x + _bx.max.x) / 2 - o.position.x, cz: (_bx.min.z + _bx.max.z) / 2 - o.position.z, sx: _bx.max.x - _bx.min.x, sz: _bx.max.z - _bx.min.z, top: _bx.max.y, rot: ry };
}
// long props (fences, walls, boats, houses) get a row of circles along their length, so their ends block you too
// solids of a prop, each with the height of its top so a jump can clear it; a stone you could step over blocks nothing
export function propColliders(name, o, r) {
  const list = propCols(name, o, r); _bx.setFromObject(o); const top = _bx.max.y - o.position.y;
  if (top < 0.34 && !/gate|door/.test(name)) return list.map(c => ({ ...c, r: 0, top: 0 }));
  for (const c of list) c.top = top; return list;
}
function propCols(name, o, r) {
  const X = o.position.x, Z = o.position.z;
  if (/oak|pine|palm|giant|bush|deadtree|shroom|lamp/.test(name)) return [{ x: X, z: Z, r: r * sizeOf(name)[0] }];
  const s = propShape(o), c = Math.cos(s.rot), sn = Math.sin(s.rot), w = (lx, lz) => ({ x: X + lx * c + lz * sn, z: Z - lx * sn + lz * c });
  const L = Math.max(s.sx, s.sz), W = Math.min(s.sx, s.sz), alongX = s.sx >= s.sz;
  if (L < W * 1.6) { const p = w(s.cx, s.cz); return [{ x: p.x, z: p.z, r: Math.max(r, 0.42 * W) }]; }
  const step = Math.max(W, 0.55), n = Math.max(2, Math.ceil(L / step)), rr = Math.max(0.3, W * 0.5), out = [];
  for (let i = 0; i < n; i++) { const t = -L / 2 + rr + (L - 2 * rr) * (i / (n - 1)); const p = alongX ? w(s.cx + t, s.cz) : w(s.cx, s.cz + t); out.push({ x: p.x, z: p.z, r: rr }); }
  return out;
}
export function solidRadius(name, o, r) {
  if (/oak|pine|palm|giant|bush|deadtree|shroom|lamp|fence/.test(name)) return r * sizeOf(name)[0];
  _bx.setFromObject(o); return Math.max(r, 0.42 * Math.min(_bx.max.x - _bx.min.x, _bx.max.z - _bx.min.z));
}

// Tripo walk/run clips carry the body forward (root motion). The game moves characters itself, so that drift made
// the body run ahead of its real spot and snap back every loop, and look sideways to the walk. Keep the clips in place:
// position keys keep their height bob but not their forward/sideways travel.
function inPlace(clip, scene) {
  if (scene) scene.updateMatrixWorld(true);
  const q = new THREE.Quaternion(), u = new THREE.Vector3();
  for (const tr of clip.tracks) {
    if (!tr.name.endsWith('.position')) continue;
    // keep only the up-and-down part of each key, measured from the bone's rest spot; "up" is taken in the
    // parent bone's own space, because Tripo armatures are often turned (their local Y is not world up)
    const bone = scene && scene.getObjectByName(tr.name.slice(0, -9));
    const v = tr.values, r = bone ? bone.position : new THREE.Vector3(v[0], v[1], v[2]);
    if (bone && bone.parent) bone.parent.getWorldQuaternion(q).invert(); else q.identity();
    u.set(0, 1, 0).applyQuaternion(q).normalize();
    for (let i = 0; i < v.length; i += 3) {
      const dx = v[i] - r.x, dy = v[i + 1] - r.y, dz = v[i + 2] - r.z, k = dx * u.x + dy * u.y + dz * u.z;
      v[i] = r.x + u.x * k; v[i + 1] = r.y + u.y * k; v[i + 2] = r.z + u.z * k;
    }
  }
  return clip;
}

// Painted ground detail (grass blades, pebbles, cracks) drawn once on a small canvas. It is near-white so the
// ground keeps its colours (they multiply), but gets the hand-painted look of the Tripo characters and props.
const _gt = {};
export function groundTexture(kind = 'grass', metres = 170) {
  if (!_gt[kind]) {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
    let seed = kind.length * 977; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    g.fillStyle = '#e8e8e8'; g.fillRect(0, 0, N, N);
    // soft patches of light and shade
    for (let i = 0; i < 60; i++) { const x = R() * N, y = R() * N, r = 12 + R() * 40, v = 200 + R() * 55 | 0;
      const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${v},${v},${v},0.55)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { g.save(); g.translate(ox, oy); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore(); } }
    g.lineCap = 'round';
    if (kind === 'grass' || kind === 'moss') for (let i = 0; i < 1400; i++) {   // little brush blades
      const x = R() * N, y = R() * N, l = 3 + R() * 6, a = -1.57 + (R() - 0.5) * 0.9, v = R() < 0.5 ? 255 : 150 + R() * 50 | 0;
      g.strokeStyle = `rgba(${v},${v},${v},${0.35 + R() * 0.3})`; g.lineWidth = 1 + R() * 1.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
    if (kind === 'ash') for (let i = 0; i < 90; i++) {   // cracks
      let x = R() * N, y = R() * N; g.strokeStyle = `rgba(90,80,80,${0.25 + R() * 0.3})`; g.lineWidth = 0.8 + R();
      g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R() - 0.5) * 22; y += (R() - 0.5) * 22; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 260; i++) {   // pebbles and specks
      const x = R() * N, y = R() * N, r = 0.6 + R() * 1.8, v = R() < 0.5 ? 255 : 140 + R() * 60 | 0;
      g.fillStyle = `rgba(${v},${v},${v},0.5)`; g.beginPath(); g.ellipse(x, y, r * 1.4, r, R() * 3, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 2; _gt[kind] = t;
  }
  const t = _gt[kind].clone(); t.needsUpdate = true; t.repeat.set(metres / 7, metres / 7); t.userData.ground = true; return t;
}

// Minimum graphics: plain ground colours (the painted detail costs a few frames without a graphics card)
export function setGroundDetail(scene, on) {
  scene.traverse(o => { const m = o.material; if (!m || !m.isMeshToonMaterial) return;
    if (m.map && m.map.userData.ground) m.userData.groundMap = m.map;
    const want = on ? m.userData.groundMap || null : (m.userData.groundMap ? null : m.map);
    if (m.userData.groundMap && m.map !== want) { m.map = want; m.needsUpdate = true; } });
}

// natural motion: the speed the clips see eases in and out, so walk, run and stop blend instead of snapping
function easeMotion(o) {
  if (!o || !o.userData.anim) return o;
  const raw = o.userData.anim; let s = 0;
  o.userData.anim = (dt, speed, ...a) => {
    s += (speed - s) * Math.min(1, dt * (speed > s ? 7 : 9)); if (speed === 0 && s < 0.2) s = 0;
    return raw(dt, s, ...a);
  };
  return o;
}
export function buildHuman(look = {}) { return easeMotion(buildHuman0(look)); }
export function buildKin(species, opts = {}) { return easeMotion(buildKin0(species, opts)); }

// ---------- reaching: turn an arm (shoulder, then elbow) so the hand goes to a point; w blends it in ----------
const _ra = new THREE.Vector3(), _rb = new THREE.Vector3(), _rw = new THREE.Vector3(), _rq = new THREE.Quaternion(), _rp = new THREE.Quaternion(), _rI = new THREE.Quaternion();
function aimBone(bone, child, target, w) {
  bone.getWorldPosition(_ra); child.getWorldPosition(_rb);
  _rb.sub(_ra).normalize(); _rw.copy(target).sub(_ra).normalize();
  _rq.setFromUnitVectors(_rb, _rw); if (w < 1) _rq.copy(_rI.identity().slerp(_rq, w));   // (blending into itself used to cancel every partial reach)
  bone.parent.getWorldQuaternion(_rp); bone.quaternion.premultiply(_rp.clone().invert().multiply(_rq).multiply(_rp)); bone.updateMatrixWorld(true);
}
export function reachArms(root, targets, w) {   // targets: { L: Vector3, R: Vector3 } in world space
  if (w <= 0.001) return;
  root.updateMatrixWorld(true);
  for (const side of ['L', 'R']) {
    const T = targets[side]; if (!T) continue;
    const up = root.getObjectByName(side + '_Upperarm'), fo = root.getObjectByName(side + '_Forearm'), ha = root.getObjectByName(side + '_Hand');
    if (!up || !fo || !ha) continue;
    aimBone(up, fo, T, w); aimBone(fo, ha, T, w * 0.85);
  }
}
export const hasArms = root => !!root.getObjectByName('L_Upperarm');
