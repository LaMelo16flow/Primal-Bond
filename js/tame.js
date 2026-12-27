// Winning a Kin's trust once it is calm (or you surprised it): each species has its own way, big ones are climbed.
// main.js hands over what is needed in `c`; the movement of the wild Kin and the score live here.
export const LIKES = { fawnroot: 'berry', geyserpup: 'fish', quartzback: 'ore' };
const WAY = { vaelynx: 'chase', gloamkit: 'chase', solflare: 'chase', thalossk: 'quiet', umbrisk: 'quiet', ashwisp: 'quiet', solvyrm: 'quiet', kharnling: 'stand', magmaw: 'stand', thornling: 'stand', mossgrim: 'stand' };
export const BIG = 1.45;
export const wayOf = w => (w.story || w.hollow || w.chained || w.trainer || w.boss) ? 'rings' : (w.size || 1) >= BIG ? 'climb' : LIKES[w.species] ? 'food' : WAY[w.species] || 'rings';

// sizes: most Kin are near the normal size, tiny and giant ones are rare
export function rollSize(r = Math.random(), q = Math.random()) {
  const s = r < 0.13 ? 0.58 + q * 0.18 : r < 0.8 ? 0.82 + q * 0.36 : r < 0.95 ? 1.2 + q * 0.22 : 1.5 + q * 0.35;
  return Math.round(s * 100) / 100;
}
export const sizeWord = s => s < 0.78 ? 'tiny' : s >= BIG ? 'giant' : s >= 1.2 ? 'big' : '';

export function makeTaming(c) {
  let T = null;
  const el = document.getElementById('tame'), q = s => el.querySelector(s), hintEl = q('.th'), titleEl = q('.tt'), fill = q('.tf'), track = q('.tb'), dot = q('.td'), arrow = q('.ta');
  const say = (k, a) => { const s = c.t(k, a); if (hintEl.textContent !== s) hintEl.textContent = s; };
  const bar = k => { fill.style.width = Math.max(0, Math.min(1, k)) * 100 + '%'; };
  const dist = () => c.flat(T.w.pos, c.player.pos), away = () => Math.atan2(T.w.pos.x - c.player.pos.x, T.w.pos.z - c.player.pos.z);
  const walk = (yaw, sp, dt, turn = 6) => { const w = T.w; w.yaw = c.turnTo(w.yaw, yaw, turn * dt); c.ease1(w, sp, dt, 7, 9); const kept = c.slideMove(w.pos, Math.sin(w.yaw) * w.vs * dt, Math.cos(w.yaw) * w.vs * dt, c.walkable); w.speed = w.vs * Math.max(0.3, kept); return kept; };
  const rest = dt => { c.ease1(T.w, 0, dt, 5, 7); T.w.speed = T.w.vs; };
  function end(ok) { const E = T; if (!E) return; if (E.kind === 'climb') getOff(E, ok); T = null; el.classList.add('hidden'); document.body.classList.remove('taming'); E.w.leanX = 0; E.w.state = 'calm'; E.w.obj.rotation.z = 0; if (E.w.warn) E.w.warn.visible = false; E.done(ok); }
  function getOff(E, ok) {
    const p = c.player, w = E.w, U = p.obj.userData, s = E.b >= 0 ? 1 : -1, R = c.bodyR(w) + 0.9, x = w.pos.x + Math.cos(w.yaw) * -s * R, z = w.pos.z + Math.sin(w.yaw) * s * R;
    U.pose = null; U.straddle = 0; if (U.rideHold === E.hold) U.rideHold = null; p.obj.rotation.set(0, p.obj.rotation.y, 0);
    p.jy = Math.max(0.2, E.seat); p.jv = ok ? 2.5 : 5.5; if (c.canGo(x, z)) { p.pos.x = x; p.pos.z = z; } p.vel && p.vel.set(ok ? 0 : (x - w.pos.x) * 1.6, 0, ok ? 0 : (z - w.pos.z) * 1.6); p.invT = 1.6; p.climb = false;
    if (!ok) { c.SFX.play('hurt'); c.shake(0.35); }
  }
  function start(w, kind) {
    if (window.__pbAutoBond && !window.__pbTameReal) return Promise.resolve(true);   // automated story tests only
    return new Promise(done => {
      T = { w, kind, done, t: 0, k: 0, easy: !!w.sneaked, step: 0, st: '', stT: 0, miss: 0 }; w.state = 'tame'; w.wind = null; w.vs = 0; w.home0 = { x: w.pos.x, z: w.pos.z };
      titleEl.textContent = c.t('way_' + kind); el.classList.remove('hidden'); document.body.classList.add('taming'); track.classList.toggle('hidden', kind !== 'climb'); bar(0); arrow.textContent = '';
      if (kind === 'climb') { const S = w.size || 1; T.b = 0; T.imp = 0; T.buckT = 1.6; T.hop = 0; T.need = (6 + S * 1.3 + (w.alpha ? 2 : 0)) * (w.sneaked && w.alpha ? 1.25 : 1); T.seat = 1; T.seatT = 0; T.turn = 1; T.hold = () => T && c.grip(T.w, T.seat); const p = c.player; p.climb = true; p.jy = 0; p.obj.userData.pose = 'sit'; p.obj.userData.straddle = 0.7; p.obj.userData.rideHold = T.hold; T.from = p.pos.clone(); c.SFX.kin(w.species, 0, 1.2); say('hint_climb'); }
      if (kind === 'chase') { T.need = w.sneaked ? 2 : 3; T.left = 32; T.st = 'run'; T.stT = 2; say('hint_chase', { n: T.need }); c.SFX.kin(w.species, 1, 0.8); }
      if (kind === 'quiet') { T.need = 1; T.left = 75; T.st = 'back'; T.stT = 1.6; c.player.sneak = true; say('hint_quiet'); }
      if (kind === 'stand') { T.need = w.sneaked ? 2 : 3; T.st = 'back'; T.stT = 1.5; say('hint_stand', { key: c.key() }); }
      if (kind === 'food') { T.need = 1; T.left = 40; T.st = 'back'; T.stT = 1; say('hint_food', { item: c.t('it_' + LIKES[w.species]) }); }
    });
  }
  const steps = {
    // it runs, stops to look back, runs again: touch it a few times
    chase(dt) {
      const w = T.w, d = dist(); T.left -= dt; T.stT -= dt; bar(T.k / T.need);
      if (T.st === 'run') { let y = away() + Math.sin(T.t * 2.3) * 0.7; const far = Math.hypot(w.pos.x - w.home0.x, w.pos.z - w.home0.z); if (far > 20) y = Math.atan2(w.home0.x - w.pos.x, w.home0.z - w.pos.z) + (T.side || 1) * 0.6; if (walk(y, T.free ? 6.1 + T.k * 0.35 : 11, dt, 7) < 0.5) { T.side = -(T.side || 1); w.yaw += T.side * 5 * dt; } if (T.stT <= 0 && (T.free || T.stT < -3)) { T.free = true; T.st = 'look'; T.stT = d > 7 ? 1.9 : 1.1; } }
      else if (T.st === 'look') { rest(dt); w.yaw = c.turnTo(w.yaw, away() + Math.PI, 7 * dt); if (T.stT <= 0) { T.st = 'run'; T.stT = c.rand(1.3, 2.4); } }
      else { rest(dt); w.yaw += dt * 9; T.hopY = Math.abs(Math.sin(T.stT * 9)) * 0.5; if (T.stT <= 0) { T.hopY = 0; if (T.k >= T.need) return end(true); T.st = 'run'; T.stT = 1.6; T.free = false; w.vs = 9; } }
      if (d > 6) T.free = true;   // it needs a head start before you can touch it again
      if (T.st !== 'joy' && T.free && d < c.bodyR(w) + 1.25) { T.k++; T.st = 'joy'; T.stT = 0.7; c.spark(w.pos, '#ffd36e'); c.SFX.play('bond'); c.SFX.kin(w.species, 0, 0.8); say('left_chase', { n: Math.max(0, T.need - T.k) }); }
      if (T.left <= 0 && T.st !== 'joy') end(false);
    },
    // walk up to it only while it looks away
    quiet(dt) {
      const w = T.w, d = dist(), R = c.bodyR(w) + 1.5; T.stT -= dt; T.left -= dt; bar(1 - (d - R) / 8);
      if (T.st === 'back') { if (d < 8.5) walk(away(), 5, dt, 9); else rest(dt); if (T.stT <= 0) { T.st = 'turnAway'; T.stT = 0.6; } }
      else if (T.st === 'turnAway') { rest(dt); w.yaw = c.turnTo(w.yaw, away(), 6 * dt); if (T.stT <= 0) { T.st = 'free'; T.stT = c.rand(1.5, 2.8) + (T.easy ? 0.6 : 0); say('quiet_go'); } }
      else if (T.st === 'free') { rest(dt); if (T.stT <= 0) { T.st = 'turn'; T.stT = 0.65; say('quiet_stop'); c.SFX.play('near'); } }
      else if (T.st === 'turn') { rest(dt); w.yaw = c.turnTo(w.yaw, away() + Math.PI, 7 * dt); if (T.stT <= 0) { T.st = 'watch'; T.stT = c.rand(0.9, 1.6); } }
      else { rest(dt); w.yaw = c.turnTo(w.yaw, away() + Math.PI, 7 * dt);
        if (c.player.speed > 0.5) { T.miss++; c.SFX.play('warn'); if (T.miss > 2) return end(false); say('quiet_seen'); T.st = 'back'; T.stT = 0.9; return; }
        if (T.stT <= 0) { T.st = 'turnAway'; T.stT = 0.6; } }
      if (T.st !== 'back') c.player.sneak = c.player.sneak || c.player.speed < 3;
      c.warn(w, T.st === 'turn' ? 0xffd040 : T.st === 'watch' ? 0xff3030 : 0);
      if (d < R && T.st !== 'back') return end(true);
      if (T.left <= 0) end(false);
    },
    // it charges to test you: stand still and answer at the right moment
    stand(dt) {
      const w = T.w, d = dist(), R = c.bodyR(w); T.stT -= dt; bar(T.k / T.need);
      if (T.st === 'back') { if (d < 8) walk(away(), 5.5, dt, 9); else { rest(dt); w.yaw = c.turnTo(w.yaw, away() + Math.PI, 7 * dt); } if (T.stT <= 0) { T.st = 'aim'; T.stT = 0.9; } }
      else if (T.st === 'aim') { rest(dt); w.yaw = c.turnTo(w.yaw, away() + Math.PI, 9 * dt); w.leanX = -0.12; w.obj.userData.shakeT = 1; if (T.stT <= 0) { T.st = 'charge'; T.stT = 2.4; T.pressed = false; w.leanX = 0; c.SFX.kin(w.species, 0, 1.2); } }
      else if (T.st === 'charge') {
        w.yaw = c.turnTo(w.yaw, away() + Math.PI, 4 * dt); w.vs = 9.5 + T.k * 1.4; c.slideMove(w.pos, Math.sin(w.yaw) * w.vs * dt, Math.cos(w.yaw) * w.vs * dt, c.walkable); w.speed = w.vs;
        const near = d < R + 3.6; c.warn(w, near ? 0x60ff80 : 0xffd040);
        if (T.press && !T.pressed) { T.pressed = true; if (near) { T.k++; w.vs = 0; T.st = 'halt'; T.stT = 0.8; c.brace(w); say('left_stand', { n: Math.max(0, T.need - T.k) }); return; } say('stand_early'); }
        if (d < R + 0.75 || T.stT <= 0) { if (d < R + 1.2) c.bump(w); T.miss++; if (T.miss > 1 + (T.easy ? 1 : 0)) return end(false); T.st = 'back'; T.stT = 1.6; say('hint_stand', { key: c.key() }); } }
      else { rest(dt); w.vs = 0; T.w.leanX = -0.2 * Math.sin(Math.max(0, T.stT / 0.8) * Math.PI); if (T.stT <= 0) { if (T.k >= T.need) return end(true); T.st = 'back'; T.stT = 1.5; } }
      if (T.st !== 'charge') c.warn(w, 0);
    },
    // hold out what it likes and stay still while it comes
    food(dt) {
      const w = T.w, d = dist(), R = c.bodyR(w) + 0.75, still = c.player.speed < 0.3; T.left -= dt; T.stT -= dt; bar(1 - (d - R) / 6);
      if (T.st === 'back') { if (d < 6) walk(away(), 4, dt, 8); else rest(dt); if (T.stT <= 0 && still) T.st = 'come'; }
      else if (T.st === 'come') {
        if (!still) { T.miss += dt; if (T.miss > 0.35) { T.miss = 0; T.st = 'back'; T.stT = 1; say('food_still'); c.SFX.kin(w.species, 0, 0.6); } }
        else if (d > R) { const pause = Math.sin(T.t * 1.9) > 0.55; if (pause) { rest(dt); w.yaw = c.turnTo(w.yaw, away() + Math.PI, 5 * dt); } else walk(away() + Math.PI, 1.9, dt, 5); }
        else { T.st = 'eat'; T.stT = 1.6; c.offer(); say('food_eats'); } }
      else { rest(dt); w.leanX = 0.22 + Math.sin(T.t * 13) * 0.08; if (T.stT <= 0) { w.leanX = 0; return end(true); } }
      if (T.left <= 0) end(false);
    },
    // on its back: keep your balance while it runs, turns and bucks
    climb(dt) {
      const w = T.w, S = w.size || 1; T.k += dt * (Math.abs(T.b) < 0.4 ? 1 : 0.6); bar(T.k / T.need);
      const home = Math.hypot(w.pos.x - w.home0.x, w.pos.z - w.home0.z) > 8 ? Math.atan2(w.home0.x - w.pos.x, w.home0.z - w.pos.z) : null;
      if ((T.turnT = (T.turnT || 0) - dt) <= 0) { T.turnT = c.rand(1.1, 2.4); T.turn = c.rand(0.5, 1.1) * (Math.random() < 0.5 ? -1 : 1); }
      const calm = Math.max(0.25, 1 - T.k / T.need * 0.7);   // it tires
      if (T.t > 0.6) walk(home !== null ? home : w.yaw + T.turn, 5 * calm + 1, dt, home !== null ? 2.6 : 1.5); else rest(dt);
      T.buckT -= dt; if (T.buckT < 0.55 && !T.next) { T.next = Math.random() < 0.5 ? -1 : 1; arrow.textContent = T.next > 0 ? '›››' : '‹‹‹'; arrow.style.left = T.next > 0 ? '78%' : '22%'; }
      if (T.buckT <= 0) { T.imp = T.next; T.impT = 0.34; T.next = 0; arrow.textContent = ''; T.buckT = c.rand(1.5, 2.4); T.hopV = 4.2; c.SFX.play('land'); c.shake(0.16); if (Math.random() < 0.5) c.SFX.kin(w.species, 0, 1); }
      if (T.impT > 0) { T.impT -= dt; T.b += T.imp * dt * (1.35 + S * 0.12) * (0.6 + calm * 0.4); }
      T.hopV = (T.hopV || 0) - 15 * dt; T.hop = Math.max(0, T.hop + T.hopV * dt); if (T.hop <= 0) T.hopV = Math.min(0, 0); w.leanX = Math.max(-0.3, Math.min(0.3, -T.hopV * 0.06)) * (T.hop > 0 ? 1 : 0);
      const mx = Math.max(-1, Math.min(1, c.moveVector().x || 0)); T.b += (T.b * 0.75 + T.turn * -0.16 * calm + mx * 2) * dt;
      dot.style.left = 50 + Math.max(-1, Math.min(1, T.b)) * 48 + '%'; dot.classList.toggle('bad', Math.abs(T.b) > 0.65);
      if (Math.abs(T.b) >= 1) return end(false);
      if (T.k >= T.need) end(true);
    },
  };
  return {
    start, end,
    get on() { return T; },
    get climbing() { return T && T.kind === 'climb' ? T : null; },
    press() { if (T) T.press = true; },
    update(dt) { if (!T) return; T.t += dt; if (dist() > 34) return end(false); steps[T.kind](dt); if (T) T.press = false; },
    // after the wild Kin was placed and animated: hops, and the hero on its back
    late(dt) {
      if (!T) return; const w = T.w; if (T.hopY) w.obj.position.y += T.hopY; if (T.kind !== 'climb') return;
      w.obj.position.y += T.hop; const p = c.player, U = p.obj.userData;
      if ((T.seatT -= dt) <= 0) { T.seatT = 0.2; const s = c.seat(w); T.seatTo = s.rel; T.off = s.off; U.straddle = s.straddle; }
      const k = Math.min(1, T.t / 0.55), e = k * k * (3 - 2 * k), fx = Math.sin(w.yaw), fz = Math.cos(w.yaw), pel = U.pelvisY ? U.pelvisY() : 0.5; T.seat += (T.seatTo - T.seat) * Math.min(1, dt * 12);
      const x = w.pos.x + fx * T.off, z = w.pos.z + fz * T.off; p.pos.x = T.from.x + (x - T.from.x) * e; p.pos.z = T.from.z + (z - T.from.z) * e; p.yaw = w.yaw; p.speed = 0; p.vel && p.vel.set(0, 0, 0);
      const seatY = w.obj.position.y + T.seat - Math.max(0.3, pel - 0.1), g = c.height(p.pos.x, p.pos.z); p.obj.position.set(p.pos.x - Math.cos(w.yaw) * T.b * -0.22, g + (seatY - g) * e + Math.sin(k * Math.PI) * 0.9, p.pos.z + Math.sin(w.yaw) * T.b * -0.22);
      p.obj.rotation.order = 'YXZ'; p.obj.rotation.set(0.12 + w.leanX * 0.7, w.yaw, T.b * -0.62 * -1); p.obj.updateMatrixWorld(true); if (k >= 1) T.hold();
    },
  };
}
