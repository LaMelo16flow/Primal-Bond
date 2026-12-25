// Primal Bond — the Ashveil Wastes: Kharnox's volcanic land, north of the Thornwood (its own area)
import * as THREE from 'three';
import { toon, inked, envObj, seat, slopeTint, solidRadius, groundTexture, propColliders, groundFx } from './models.js';
import { height } from './world.js';
import { grassField } from './world.js';

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const AV_Z = -780;
export const inAshveil = z => z < -650;

export const AV_PLACES = {
  entrance: { x: 0, z: -700 },
  exit: { x: 0, z: -456 },              // back in the Thornwood, north of the shrine
  fortress: { x: -24, z: -736 },
  voss: { x: -20, z: -730 },
  bastion: { x: -24, z: -726 },
  elaraCamp: { x: 30, z: -752 },
  bram: { x: 22, z: -712 },
  bramKin: { x: 25, z: -724 },
  springs: { x: -20, z: -795 },
  wren: { x: 2, z: -800 },
  forge: { x: 0, z: -850 },
  shards: [{ x: -30, z: -760 }, { x: 44, z: -790 }, { x: -12, z: -820 }],
};

// rivers of lava: distance to the nearest river centre line
export const lavaX1 = z => 22 + Math.sin(z * 0.05) * 10;
export const lavaX2 = z => -40 + Math.sin(z * 0.07 + 1) * 6;
export function inLava(x, z) {
  if (!inAshveil(z)) return false;
  const bridge = Math.abs(z + 770) < 2.4 || Math.abs(z + 812) < 2.4;   // stone bridges cross the rivers
  return !bridge && (Math.abs(x - lavaX1(z)) < 2.2 || Math.abs(x - lavaX2(z)) < 2.0);
}

export function ashHeight(x, z) {
  const lz = z - AV_Z;
  let h = 1.4 + Math.sin(x * 0.07) * Math.cos(lz * 0.06) * 1.4 + Math.abs(Math.sin(x * 0.15 + lz * 0.1)) * 0.6;
  const r = Math.hypot(x, lz * 0.8);
  h -= smooth(56, 70, r) * 10 * (1 - smooth(20, 55, lz));   // sea on three sides, open toward the south
  if (lz > 40) h = THREE.MathUtils.lerp(h, 1.4, (1 - smooth(10, 22, Math.abs(x))) * smooth(40, 56, lz));   // road from the Thornwood
  // carve the lava channels
  h -= (1 - smooth(1.5, 3.6, Math.abs(x - lavaX1(z)))) * 1.6;
  h -= (1 - smooth(1.5, 3.4, Math.abs(x - lavaX2(z)))) * 1.6;
  const flat = (cx, cz, r0, r1, to) => { h = THREE.MathUtils.lerp(h, to, 1 - smooth(r0, r1, Math.hypot(x - cx, z - cz))); };
  flat(AV_PLACES.forge.x, AV_PLACES.forge.z, 13, 19, 2.6);       // the Great Forge's platform
  flat(AV_PLACES.fortress.x, AV_PLACES.fortress.z, 9, 14, 1.6);
  flat(AV_PLACES.elaraCamp.x, AV_PLACES.elaraCamp.z, 4, 8, 1.5);
  flat(AV_PLACES.springs.x, AV_PLACES.springs.z, 6, 10, 1.0);
  flat(0, -702, 5, 10, 1.3);
  // the bridges stay level across the rivers
  for (const bz of [-770, -812]) for (const bx of [lavaX1(bz), lavaX2(bz)]) h = THREE.MathUtils.lerp(h, 1.4, (1 - smooth(3, 5, Math.hypot(x - bx, z - bz))) * (Math.abs(z - bz) < 2.6 ? 1 : 0));
  return h;
}

export function buildAshveil(scene, colliders, updaters) {
  let seed = 77; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const H = ashHeight;
  const put = (name, x, z, rot = 0, scale = 1, colR = 0) => { const o = envObj(name, x, H(x, z) - 0.05, z, rot, scale); if (!o) return null; seat(o, height); o.userData.static = true; scene.add(o); const cr = colR || (/bush|grass|flower/.test(name) ? 0 : 0.45);   // every solid prop blocks you, not just the big ones
    if (cr) colliders.push(...propColliders(name, o, solidRadius(name, o, cr * scale))); return o; };

  // ground: black ash, rust-red rock, pale ash drifts
  const size = 160, seg = 110;
  const gg = new THREE.PlaneGeometry(size, size, seg, seg); gg.rotateX(-Math.PI / 2);
  const pos = gg.attributes.position, cols = [];
  const ashC = new THREE.Color('#3a3436'), rust = new THREE.Color('#6a3a2a'), pale = new THREE.Color('#8a8480'), scorch = new THREE.Color('#1a1414');
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i) + AV_Z, h = H(x, z);
    pos.setY(i, h);
    const n = Math.sin(x * 0.18 + Math.cos(z * 0.11) * 2) * Math.cos(z * 0.15);
    const c = ashC.clone().lerp(n > 0 ? rust : pale, Math.abs(n) * 0.55);
    const dl = Math.min(Math.abs(x - lavaX1(z)), Math.abs(x - lavaX2(z)));
    c.lerp(scorch, 1 - smooth(2, 6, dl));
    cols.push(c.r, c.g, c.b);
  }
  gg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); gg.computeVertexNormals(); slopeTint(gg, '#4a2c24');
  const ground = new THREE.Mesh(gg, groundFx(new THREE.MeshToonMaterial({ vertexColors: true, map: groundTexture('ash', 160), gradientMap: toon('#fff').gradientMap })));
  ground.position.z = AV_Z; ground.receiveShadow = true; scene.add(ground);

  // lava rivers: glowing, slowly churning
  const lavaMat = new THREE.ShaderMaterial({ uniforms: { time: { value: 0 } },
    vertexShader: 'varying vec3 wp; void main(){ vec4 w = modelMatrix * vec4(position,1.0); wp = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float time; varying vec3 wp;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      void main(){ vec2 p = wp.xz * 0.5; float a = n(p + vec2(0.0, time * 0.3)) * 0.6 + n(p * 2.3 - vec2(time * 0.2, 0.0)) * 0.4;
        vec3 c = mix(vec3(0.55, 0.06, 0.02), vec3(1.0, 0.55, 0.1), smoothstep(0.35, 0.75, a));
        c = mix(c, vec3(1.0, 0.95, 0.6), smoothstep(0.8, 0.95, a));
        gl_FragColor = vec4(c * 1.6, 1.0); }` });
  for (const fx of [lavaX1, lavaX2]) {
    const g = new THREE.BufferGeometry(), p = [], idx = [];
    const N = 80;
    for (let i = 0; i <= N; i++) { const z = -705 - i * 1.9, x = fx(z); p.push(x - 2.6, 0.35, z, x + 2.6, 0.35, z); if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, lavaMat); scene.add(m);
  }
  updaters.push((dt, t) => (lavaMat.uniforms.time.value = t));
  const lavaLights = [];
  { const l = new THREE.PointLight(0xff6a20, 3, 22); scene.add(l); lavaLights.push(l); }   // one light that follows the player along the lava (each light costs every pixel)
  // stone bridges over the lava
  const stoneM = toon('#5a5250');
  for (const bz of [-770, -812]) for (const bx of [lavaX1(bz), lavaX2(bz)]) {
    const b = inked(new THREE.BoxGeometry(6, 0.5, 4), stoneM); b.position.set(bx, 1.2, bz); scene.add(b);
    for (const s of [-1, 1]) { const rail = inked(new THREE.BoxGeometry(6, 0.6, 0.3), stoneM); rail.position.set(bx, 1.6, bz + 1.85 * s); scene.add(rail); }
  }

  // obsidian spires, lava rocks, dead trees
  const clear = (x, z) => Math.hypot(x - AV_PLACES.forge.x, z - AV_PLACES.forge.z) < 18 || Math.hypot(x - AV_PLACES.fortress.x, z - AV_PLACES.fortress.z) < 13 || Math.hypot(x - AV_PLACES.elaraCamp.x, z - AV_PLACES.elaraCamp.z) < 7 || Math.abs(x) < 4 || Math.min(Math.abs(x - lavaX1(z)), Math.abs(x - lavaX2(z))) < 4 || Math.hypot(x, z + 700) < 8 || Math.hypot(x - AV_PLACES.springs.x, z - AV_PLACES.springs.z) < 9;
  for (let i = 0; i < 70; i++) {
    const a = rnd() * Math.PI * 2, r = 6 + rnd() * 52, x = Math.cos(a) * r, z = AV_Z + Math.sin(a) * r / 0.8;
    if (clear(x, z) || H(x, z) < 0.2) continue;
    const k = rnd();
    if (k < 0.35) put('obsidian' + (i % 2), x, z, rnd() * 6, 0.7 + rnd() * 0.7, 1.0);
    else if (k < 0.7) put('lavarock' + (i % 2), x, z, rnd() * 6, 0.6 + rnd() * 0.9, 1.0);
    else put('deadtree' + (i % 2), x, z, rnd() * 6, 0.8 + rnd() * 0.5, 0.4);
  }
  // sparse grey grass that survived the ash
  const pick = () => { const x = (Math.random() - 0.5) * 110, z = AV_Z + (Math.random() - 0.5) * 120, h = H(x, z); if (h < 0.8 || clear(x, z) || Math.random() < 0.5) return null; return [x, h, z]; };
  const gt = grassField(scene, 9000, pick, ['#3a3430', '#8a7a5a'], 0.8); updaters.push((dt, t) => gt(t));

  // the Covenant fortress: palisade walls, tents, braziers
  const F = AV_PLACES.fortress;
  [[F.x - 6, F.z - 6, 0], [F.x + 6, F.z - 6, 0], [F.x - 10, F.z + 1, Math.PI / 2], [F.x + 10, F.z + 1, Math.PI / 2]].forEach(([x, z, r]) => { put('cwall', x, z, r, 1); for (let k = -2; k <= 2; k++) colliders.push({ x: x + Math.cos(r) * k * 1.2, z: z - Math.sin(r) * k * 1.2, r: 0.5 }); });
  put('tent', F.x - 5, F.z - 1, 0.4, 1, 1.6); put('tent', F.x + 5, F.z - 2, -0.5, 1, 1.6);
  [[F.x - 3, F.z + 4], [F.x + 3, F.z + 4], [F.x, F.z - 4]].forEach(([x, z]) => put('brazier', x, z, 0, 1, 0.4));

  // Elara's old camp: a cold campfire, bedroll and crate
  const E = AV_PLACES.elaraCamp;
  const fire = new THREE.Group();
  for (let i = 0; i < 7; i++) { const s = inked(new THREE.DodecahedronGeometry(0.18, 0), toon('#5a5250')); const a = i / 7 * Math.PI * 2; s.position.set(Math.cos(a) * 0.45, 0.1, Math.sin(a) * 0.45); fire.add(s); }
  const logs = inked(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 6), toon('#2a2020')); logs.rotation.z = Math.PI / 2; logs.position.y = 0.12; fire.add(logs);
  fire.position.set(E.x, H(E.x, E.z), E.z); scene.add(fire);
  const roll = inked(new THREE.CylinderGeometry(0.22, 0.22, 1.4, 10), toon('#a8823a')); roll.rotation.z = Math.PI / 2; roll.position.set(E.x + 1.8, H(E.x + 1.8, E.z + 0.5) + 0.22, E.z + 0.5); scene.add(roll);
  const crate = inked(new THREE.BoxGeometry(0.8, 0.6, 0.6), toon('#6a4a30')); crate.position.set(E.x - 1.5, H(E.x - 1.5, E.z) + 0.3, E.z); scene.add(crate);
  const journal = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.06, 0.26), toon('#c8a060', 0x6a4010, 0.4)); journal.position.set(E.x - 1.5, H(E.x - 1.5, E.z) + 0.63, E.z); scene.add(journal);
  colliders.push({ x: E.x - 1.5, z: E.z, r: 0.6 });

  // hot springs where Geyserpups play
  const S = AV_PLACES.springs;
  const springM = new THREE.MeshToonMaterial({ color: '#7ad8d0', emissive: new THREE.Color('#2a8a80'), emissiveIntensity: 0.5, gradientMap: toon('#fff').gradientMap });
  for (const [dx, dz, r] of [[0, 0, 3.2], [4.5, 2, 1.8], [-3.5, 3, 1.5]]) { const p = new THREE.Mesh(new THREE.CircleGeometry(r, 28), springM); p.rotation.x = -Math.PI / 2; p.position.set(S.x + dx, H(S.x + dx, S.z + dz) + 0.06, S.z + dz); scene.add(p); }

  // the Great Forge: anvil ruins in a ring, braziers, a cracked platform
  const G = AV_PLACES.forge;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; put('anvil', G.x + Math.cos(a) * 13, G.z + Math.sin(a) * 13, -a, 1, 1.8); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.4; put('brazier', G.x + Math.cos(a) * 16, G.z + Math.sin(a) * 16, 0, 1.2, 0.4); }

  // the way back south to the Thornwood
  put('pillar0', -3.5, -693, 0, 1.2, 0.7); put('pillar2', 3.5, -693, 0, 1.2, 0.7);

  // falling ash and rising embers around the player
  const ashTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(8, 8, 6, 0, 7); g.fill(); return new THREE.CanvasTexture(c); })();
  const ashMat = new THREE.SpriteMaterial({ map: ashTex, color: 0xb8b0a8, transparent: true, opacity: 0.7, depthWrite: false });
  const emberMat = new THREE.SpriteMaterial({ map: ashTex, color: 0xff8a30, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const flakes = [];
  for (let i = 0; i < 160; i++) { const sp = new THREE.Sprite(i % 4 === 0 ? emberMat : ashMat); sp.scale.setScalar(i % 4 === 0 ? 0.12 : 0.08); sp.visible = false; sp.userData = { x: (Math.random() - 0.5) * 40, y: Math.random() * 14, z: (Math.random() - 0.5) * 40, ember: i % 4 === 0, o: Math.random() * 6 }; scene.add(sp); flakes.push(sp); }

  return {
    update(dt, t, focus) {
      const on = inAshveil(focus.z);
      flakes.forEach(f => {
        f.visible = on; if (!on) return;
        const u = f.userData; u.y += (u.ember ? 1.2 : -0.8) * dt; if (u.y < 0) u.y = 14; if (u.y > 14) u.y = 0;
        f.position.set(focus.x + u.x + Math.sin(t * 0.5 + u.o) * 1.5, H(focus.x, focus.z) + u.y, focus.z + u.z);
      });
      lavaLights.forEach((l, i) => { l.intensity = on ? 2.5 + Math.sin(t * 2 + i) * 0.6 : 0; if (on) l.position.set(lavaX1(focus.z), 1.6, focus.z); });
    },
  };
}
