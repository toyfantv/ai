// OddTilt remake: "How you invented the washing machine!" (YouTube Short epl5fHH4Ozw), 37.7 s on the reference's own audio, 9:16.
// A cavewoman holds up the briefs she shares with her friend: stink lines, a bird drops dead. She scrubs them in the river ("Clever!":
// grey world, her in colour); her knuckles bleed; a washboard pops up and she rubs them on it; it takes forever (the sun whips round).
// A barrel washer pops up in camp, the briefs fly in, soap suds; she cranks it ("Genius!"); her arm tires; two cooling towers punch up,
// a cable snakes in, a teal motor pops on and the drum spins. Her dumba*s friend wears them wet (the troll face). Holes pop round the
// drum, it spins so fast the water sprays out; it shakes, walks across the camp and mows down an old man (one impact frame); a
// concrete block slams into the stand; the whole thing pops into a white front-loader. "Now you can share your underwear!"
// Set: engine/fan883.js camp (Polyfork olive trees, tufts, rocks, pots, campfire; teepees, cooling towers) + engine/wash1020.js
// (the river, briefs, stink lines, bird, washboard, barrel washer, block, washing machine, leopard hide).
// Anti-ghosting: render --samples 1, every on/off keyed on the frame's own time tq, no crossfades, opaque meshes stay opaque.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { splashes } from '../engine/castle781.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadSet883, camp, cableMesh } from '../engine/fan883.js';
import * as WK from '../engine/wash1020.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.has(k) ? Number(Q.get(k)) : d);
const YOU = 'farm_charlotte', FR = 'farm_caveman_tall', OLD = 'farm_old_man';
const QY = qn('qy', 0.9), QF = qn('qf', 0.97), QO = qn('qo', 0.9);
// warm: an amber sun key, warm bounce, a gentle warm rim (memory threejs-no-ghosting-vivid)
const ENV = { ...DAY, ...P({ top: '#3f86d8', horizon: '#d9e6ee', haze: '#e6dccb', sunColor: '#ffd9a6', hemiSky: '#e2ecfa', hemiGround: '#a8875a' }),
  sunDir: v3(-0.42, 0.7, 0.58), sunI: qn('sun', 3.1), sunDisc: 0, hemiI: 0.8, amb: 0.15, envI: 0.42, exposure: qn('ex', 1.0), bloom: 0, vig: 0, saturation: qn('sat', 1.28), contrast: 1.1,
  clarity: 0.4, bounce: 0.5, fogNear: 3000, fogFar: 9000, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep883; per-character scale c.q) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q);
  const d = p.clone().sub(n); const fx = d.dot(f), ux = d.dot(up), sx = d.dot(v3().crossVectors(up, f));
  c.neck.rotation.y = clamp(Math.atan2(sx, fx), -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(ux, Math.hypot(fx, sx)) * 0.7, -0.6, 0.6) * k; }
function reach(c, sd, T0, pole0 = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole0.clone().addScaledVector(dir, -pole0.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * c.q, thigh: c.J.thigh * c.q, shin: c.J.shin * c.q, foot: c.hipY * c.q - (c.J.thigh + c.J.shin) * c.q }; }
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph), a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  c.hips.position.y = (m.foot + m.thigh * Math.cos(Math.abs(a0)) + m.shin * Math.cos(k0 - Math.abs(a0)) + (0.16 + Math.abs(Math.cos(ph)) * 0.08) * amp) / c.q;
}
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));
const bump = (t, a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);
const fwdV = (y) => v3(Math.sin(y), 0, Math.cos(y)), lxV = (y) => v3(Math.cos(y), 0, -Math.sin(y));   // facing; the body's local +x in the world
// put c at p facing yaw
function at(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); }
// both hands on the briefs' band: the briefs' band centre at B (world), facing yaw; tilt tips the top toward the body
function holdBriefs(c, br, B, yaw, o = {}) {
  br.visible = true; br.position.copy(B); br.rotation.set(o.tilt ?? 0, yaw + (o.spin ?? 0), o.roll ?? 0, 'YXZ'); br.scale.setScalar(o.s ?? 1); br.updateMatrixWorld(true);
  for (const s of [0, 1]) { const side = lxV(yaw + (o.spin ?? 0)).multiplyScalar(c.sx[s] * br.hw * (o.s ?? 1) * 0.96); reach(c, s, B.clone().add(side).add(v3(0, -0.12, 0)), side.clone().normalize().add(v3(0, -1, 0)).normalize()); }
}
function cheer(c, k, t, ph = 0) { for (const s of [0, 1]) { c.arms[s].rotation.set(-2.7 * k + 0.12 * Math.sin(t * 11 + s * 2 + ph) * k, 0, (0.22 + 0.25 * k) * c.sx[s]); c.elbow[s].rotation.x = -0.35 * k; } }
function rest(c, t, ph = 0) { const s = Math.sin(t * 2.1 + ph) * 0.03; for (const i of [0, 1]) { c.arms[i].rotation.set(-0.05 + s, 0, (0.1 + s) * c.sx[i]); c.elbow[i].rotation.x = -0.15; } }

// ---- the timeline (the reference's word times, faster-whisper) ----
const T = {
  face: 1.32, smelly: 2.84, birdDie: 2.95, birdLand: 3.55, walk: [3.92, 5.1], river: 5.1, clever: [6.14, 6.96], hands: 6.96, knuckles: [7.58, 8.16],
  board: 8.92, rub: [9.16, 11.7], forever: [11.8, 13.44], barrel: 13.5, toss: [13.9, 14.32], soap: 14.86, crank: 15.4, turn: 15.76, genius: [16.98, 17.98],
  tired: [17.98, 20.0], plant: 20.0, rise: [20.3, 21.2], connect: [21.62, 22.18], motor: 22.2, zap: [22.4, 22.62], spin1: 22.66,
  mad: 22.98, wear: [23.8, 25.9], holes: [26.4, 27.15], fast: [27.5, 28.2], spray: [28.4, 29.5], vibe: [29.5, 31.82], hit: 31.82, land: 32.42,
  block: [33.82, 34.1], still: 35.28, now: 36.06, end: 37.7,
};
const IMPACT = [{ f: Math.round((T.hit + 0.02) * 60), mode: 1, n: 1 }];
// the places (studs)
const A0 = v3(0, 0, 3), F0 = v3(2.7, 0, 0.4), WALK1 = v3(0, 0, 7.6), KN = v3(0, 0, 17.6), FB = v3(3.5, 0, 12.2), WM0 = v3(1, 0, -1);
const CRK = v3(-3.75, 0, 0.45), SPOT2 = v3(4.6, 0, 0.6), FRC = v3(8.2, 0, -3.0), OM0 = v3(-15.5, 0, -1), OM1 = v3(-8.6, 0, -1), OMLAND = v3(-11.0, 0, -0.4);
const E1 = v3(-8.9, 0, 2.3), E2 = v3(-2.2, 0, 2.3);
const XHIT = -5.2, XEND = -5.55;

// the drum's spin speed (rev/s) and its angle (pure in t: integrated on a fixed grid)
function omega(t) {
  let w = 0;
  if (t > T.turn && t < T.plant) { w = 0.9 * smooth(T.turn, T.turn + 0.3, t); w = lerp(w, 0.28, smooth(T.tired[0], T.tired[0] + 1.0, t)) * (1 + 0.15 * Math.sin(t * 7)); }
  if (t > T.spin1) { w = 1.6 * smooth(T.spin1, T.spin1 + 0.5, t); w = lerp(w, 6.5, smooth(T.fast[0], T.fast[1], t)); w *= 1 - 0.85 * smooth(T.still - 0.1, T.still + 0.05, t); }
  return w;
}
const ANG = (() => { const dt = 1 / 240, n = Math.ceil(39 / dt) + 2, a = new Float64Array(n); for (let i = 1; i < n; i++) a[i] = a[i - 1] + omega((i - 0.5) * dt) * dt * Math.PI * 2; return { dt, a }; })();
const spinAng = (t) => { const x = Math.max(0, t) / ANG.dt, i = Math.floor(x), f = x - i; return lerp(ANG.a[i], ANG.a[i + 1], f); };
// where the washer stands: still, then shaking across the camp into the old man, then stopped by the block
function washerPos(t) {
  const p = WM0.clone(); let shake = 0, hop = 0, yaw = 0;
  if (t > T.fast[0]) shake = 0.06 * smooth(T.fast[0], T.fast[1], t);
  if (t > T.vibe[0]) { const u = arc(t, T.vibe[0] + 0.25, T.hit); p.x = lerp(WM0.x, XHIT, easeIn(u) * 0.35 + u * 0.65); shake = 0.14; hop = Math.abs(Math.sin(t * 26)) * 0.22 * smooth(T.vibe[0], T.vibe[0] + 0.4, t); yaw = 0.07 * Math.sin(t * 9); }
  if (t > T.hit) { const u = arc(t, T.hit, T.hit + 0.35); p.x = lerp(XHIT, XEND, easeOut(u)); }
  if (t > T.block[1]) { const k = 1 - smooth(T.block[1], T.block[1] + 0.25, t); shake *= k; hop *= k; yaw *= k; }
  if (t > T.block[1] + 0.25) { shake = 0.02 * (1 - smooth(T.block[1] + 0.3, T.still - 0.1, t)); hop = 0; yaw = 0; }
  return { p, shake, hop, yaw };
}

// ---- the washer at t ----
function washerAt(t, tq) {
  const G = W.wash, ws = washerPos(t);
  const on = tq >= T.barrel && tq < T.still;
  G.visible = on;
  const sc = Math.max(1e-3, pop(t - T.barrel, 0.18, 1.12)) * (t > T.still - 0.1 ? Math.max(1e-3, 1 - smooth(T.still - 0.1, T.still, t)) : 1);
  G.scale.setScalar(sc);
  G.position.copy(ws.p).add(v3(noise1(tq * 31) * ws.shake, ws.hop, noise1(tq * 29 + 4) * ws.shake)); G.rotation.set(noise1(tq * 27 + 7) * ws.shake * 0.3, ws.yaw, noise1(tq * 23 + 2) * ws.shake * 0.4);
  const a = spinAng(t);
  G.drum.rotation.x = -a; G.crank.rotation.x = -a;
  G.crank.visible = tq < T.motor;
  G.motor.visible = tq >= T.motor; G.motor.scale.setScalar(Math.max(1e-3, pop(t - T.motor, 0.15, 1.25)));
  G.inner.visible = tq >= T.toss[1];
  G.suds.forEach((s, i) => { const t0 = T.soap + i * 0.04; s.visible = tq >= t0; s.scale.set(1, 1, 0.5).multiplyScalar(Math.max(1e-3, pop(t - t0, 0.12, 1.3))); });
  G.holes.forEach((h, i) => { const t0 = T.holes[0] + ((h.x / (G.L * 0.82) + 0.5) * 0.45 + (i % 14) / 14 * 0.3); h.m.visible = tq >= t0; h.m.scale.setScalar(Math.max(1e-3, pop(t - t0, 0.1, 1.4))); });
  // the block falls in, slams, bounces
  G.block.visible = tq >= T.block[0];
  if (G.block.visible) { const u = arc(t, T.block[0], T.block[1]); G.block.position.y = 0.46 + (1 - u * u) * 9 + (t > T.block[1] ? 0.25 * Math.abs(Math.sin((t - T.block[1]) * 18)) * Math.exp(-(t - T.block[1]) * 9) : 0); }
  // the washing machine
  const M = W.machine; M.visible = tq >= T.still; M.position.set(XEND, 0, WM0.z); M.scale.setScalar(Math.max(1e-3, pop(t - T.still, 0.16, 1.15)));
  // the cable: grows in from the plant; the drop from the motor's plug to the ground follows the washer
  W.cable.reveal(arc(t, T.connect[0], T.connect[1]));
  W.drop.visible = tq >= T.motor && tq < T.still;
  if (W.drop.visible) { G.updateMatrixWorld(true); const a0 = G.motor.localToWorld(G.plug.clone()), b0 = W.cableStart.clone();
    const mid = a0.clone().lerp(b0, 0.5); mid.y = 0.3;
    const pts = [a0, a0.clone().add(v3(-0.4, -0.6, 0.3)), mid, b0];
    W.drop.geometry.dispose(); W.drop.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.09, 6, false); }
}

// ---- the briefs: in her hands, in the river, flying, in the barrel, on him ----
function briefsFly(t) {
  const br = W.brF; br.visible = t >= T.toss[0] && t < T.toss[1];
  if (!br.visible) return;
  const u = arc(t, T.toss[0], T.toss[1]); W.wash.updateMatrixWorld(true); const h = W.wash.hatch.getWorldPosition(v3());
  const p0 = h.clone().add(v3(3.2, 3.6, 3.2)); br.position.copy(lp3(p0, h, u)).add(v3(0, 2.2 * Math.sin(Math.PI * u), 0)); br.rotation.set(u * 7, u * 5, u * 3); br.scale.setScalar(lerp(1, 0.55, u));
}

// ---- you ----
function poseYou(t, tq) {
  const c = W.you; rs(c); c.root.visible = true;
  const br = W.br; br.visible = false; br.wet(0);
  let fc = 'neutral', closed = false, look = null, pos = A0.clone(), yaw = 0;
  W.stink.set(t, 0); W.rubbing = null;
  if (t < T.walk[0]) {                                                  // A: holding them up: the stink
    legs(c, 0, 0); at(c, pos, yaw);
    const lift = t < T.smelly ? 0 : smooth(T.smelly, T.smelly + 0.25, t);
    const B = pos.clone().addScaledVector(fwdV(yaw), lerp(1.25, 1.75, lift)).add(v3(0, lerp(W.chestY - 0.2, W.chestY + 0.7, lift), 0));
    c.torso.rotation.x = -0.08 * lift; holdBriefs(c, br, B, yaw, { tilt: -0.15 });
    W.stink.position.copy(B).addScaledVector(fwdV(yaw), 0.35).add(v3(t < T.smelly && t > T.face ? 0.55 : 0, -0.2, 0)); W.stink.set(t, 1);
    fc = t < 0.9 ? 'skeptic' : t < T.smelly ? 'pain' : 'scared'; closed = t > 2.3 && t < 2.6;
    look = t < T.face ? B.clone() : t < T.smelly ? W.cam.position.clone() : null;
  } else if (t < T.river) {                                             // B: off to the river, the briefs at arm's length
    const u = arc(t, T.walk[0] - 0.05, T.walk[1]); pos = lp3(A0, WALK1, u);
    legs(c, (t - T.walk[0]) * 9.5, 0.55); at(c, pos, yaw);
    const B = pos.clone().addScaledVector(fwdV(yaw), 1.5).add(v3(0, W.chestY + 0.1, 0));
    holdBriefs(c, br, B, yaw, { tilt: -0.1 }); c.torso.rotation.x = -0.1;
    W.stink.position.copy(B).add(v3(0, 0.2, 0)); W.stink.set(t, 1);
    fc = 'sad'; look = null;
  } else if (t < T.forever[1]) {                                        // C: in the river: scrubbing by hand, the knuckles, the board
    pos = KN.clone().setY(-W.sink); legs(c, 0, 0); at(c, pos, yaw);
    br.wet(1);
    const slump = t > T.forever[0] ? smooth(T.forever[0], T.forever[0] + 0.8, t) : 0;
    c.torso.rotation.x = 0.32 + 0.22 * slump; c.neck.rotation.x = 0.1 + 0.2 * slump;
    let B;
    if (t < T.board) {                                                  // by hand: the briefs dunked and wrung at the waterline
      const sc = Math.sin(t * Math.PI * 2 * 2.3), sc2 = Math.sin(t * Math.PI * 2 * 4.6);
      B = pos.clone().addScaledVector(fwdV(yaw), 1.55).setY(W.riv.y + 0.95 + 0.25 * sc); B.x += 0.25 * sc2;
      holdBriefs(c, br, B, yaw, { tilt: (t > T.hands && t < T.board ? 0.12 : 0.45) + 0.2 * sc, roll: 0.25 * sc2 });
      W.rubbing = B.clone().setY(W.riv.y);
      fc = t < T.clever[0] ? 'focused' : t < T.hands ? 'smug' : 'pain'; closed = t > T.knuckles[0] && t < T.knuckles[0] + 0.35;
    } else {                                                            // on the board: rubbed up and down its ridges
      const rate = t < T.forever[0] ? 2.2 : lerp(2.2, 0.8, slump), s = Math.sin((t - T.board) * Math.PI * 2 * rate) * (t < T.rub[0] ? 0 : 1);
      W.board.updateMatrixWorld(true);
      const fc0 = W.board.localToWorld(v3(0, 1.55 + 0.45 * s, 0.32));
      B = fc0.clone(); holdBriefs(c, br, B, yaw, { tilt: -Math.PI / 2 + 0.35 });
      W.rubbing = W.board.localToWorld(v3(0, 0.1, 0.4)).setY(W.riv.y);
      fc = t < T.forever[0] ? 'focused' : 'sleepy'; closed = t > 12.4 && t < 13.1;
    }
    look = t > T.clever[0] && t < T.clever[1] ? W.cam.position.clone() : B.clone();
  } else if (t < T.plant) {                                             // D: at the crank: turning it, "Genius!", tiring
    pos = CRK.clone(); yaw = Math.PI / 2 - 0.35; legs(c, 0, 0); at(c, pos, yaw);
    const G = W.wash; G.updateMatrixWorld(true); const g = G.crank.localToWorld(G.grip.clone());
    const L = 1 - W.LA, O = W.LA, k = smooth(T.crank, T.crank + 0.3, t);
    const tired = smooth(T.tired[0], T.tired[0] + 1.2, t);
    c.torso.rotation.x = 0.1 + 0.12 * Math.max(0, -Math.cos(spinAng(t))) + 0.15 * tired;
    c.root.updateMatrixWorld(true);
    { const S0 = c.arms[L].getWorldPosition(v3()); reach(c, L, S0.clone().add(v3(0.4, -1.4, 0.2)), v3(0, -0.2, 1)); }
    reach(c, L, g, v3(0, -0.6, 1), k);
    if (t > T.genius[0] - 0.1 && t < T.genius[1]) { const gk = smooth(T.genius[0] - 0.1, T.genius[0] + 0.1, t) * (1 - smooth(T.genius[1] - 0.25, T.genius[1], t)); c.arms[O].rotation.set(-2.8 * gk, 0, (0.15 + 0.2 * gk) * c.sx[O]); c.elbow[O].rotation.x = -0.9 * gk; }
    else { c.arms[O].rotation.set(-0.05 + 0.2 * tired, 0, (0.12 + 0.1 * tired) * c.sx[O]); c.elbow[O].rotation.x = -0.15; }
    c.neck.rotation.x = 0.25 * tired;
    fc = t < T.genius[0] ? 'focused' : t < T.genius[1] ? 'happy' : 'sleepy'; closed = t > 18.9 && t < 19.3;
    look = t > T.genius[0] && t < T.genius[1] ? W.cam.position.clone() : t < T.genius[0] ? W.wash.hatch.getWorldPosition(v3()) : null;
  } else if (t < T.now) {                                               // E: beside the washer: the motor, mad, the spray, the old man
    pos = SPOT2.clone(); yaw = -0.3; legs(c, 0, 0); at(c, pos, yaw); rest(c, t);
    fc = 'happy';
    if (t > T.motor && t < T.mad) { fc = 'surprised'; look = W.wash.motor.getWorldPosition(v3()); }
    if (t >= T.mad && t < T.wear[1]) { fc = 'angry'; for (const s of [0, 1]) { c.arms[s].rotation.set(-0.3, 0, 0.32 * c.sx[s]); c.elbow[s].rotation.x = -1.5; } look = W.cam.position.clone(); }   // fists on the hips
    if (t >= T.fast[0] && t < T.vibe[0] + 0.4) { const k = smooth(T.spray[0] - 0.3, T.spray[0], t); for (const s of [0, 1]) { c.arms[s].rotation.set(-1.9 * k, 0, (0.15 + 0.5 * k) * c.sx[s]); c.elbow[s].rotation.x = -1.6 * k; } c.torso.rotation.x = -0.12 * k; fc = k > 0.3 ? 'shocked' : 'surprised'; closed = k > 0.5; }
    if (t >= T.vibe[0] + 0.4 && t < T.hit) { fc = 'scared'; look = W.wash.position.clone().add(v3(0, 2.5, 0)); }
    if (t >= T.hit && t < T.block[0] - 0.4) { const k = smooth(T.hit, T.hit + 0.15, t); for (const s of [0, 1]) { c.arms[s].rotation.set(-2.6 * k, 0, 0.35 * c.sx[s]); c.elbow[s].rotation.x = -1.9 * k; } fc = 'shocked'; look = W.old.root.position.clone().add(v3(0, 1, 0)); }
    if (t >= T.block[0] - 0.4) { fc = t < T.block[1] + 0.3 ? 'surprised' : 'smug'; look = W.wash.position.clone().add(v3(0, 2.5, 0)); }
  } else {                                                              // F: "Now you can share your underwear!"
    pos = E1.clone(); yaw = 0.25; legs(c, 0, 0); at(c, pos, yaw);
    const k = smooth(T.now, T.now + 0.3, t), wv = Math.sin((t - T.now) * 9) * 0.25;
    const B = pos.clone().addScaledVector(fwdV(yaw), 1.4).add(v3(0, lerp(W.chestY, W.headTop + 0.9, k) + 0.1 * wv, 0));
    holdBriefs(c, br, B, yaw, { tilt: -0.2, roll: 0.15 * wv });
    fc = 'happy'; closed = t > 37.0 && t < 37.3;
  }
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.8, 1.1);
  face(c, fc, t, 0.2, { closed });
  // her knuckles redden (torn up) through the river until the board
  const red = t > T.knuckles[0] - 0.1 && t < T.forever[1] ? smooth(T.knuckles[0] - 0.1, T.knuckles[0] + 0.2, t) : 0;
  W.hands.forEach((h) => { h.m.color.copy(h.c0).lerp(W.sore, red * 0.55); });
}

// ---- the friend ----
function poseFr(t, tq) {
  const c = W.fr; rs(c); c.root.visible = true;
  const br = W.brW; br.visible = false;
  let fc = 'neutral', closed = false, look = null, pos = F0.clone(), yaw = yawTo(F0, A0) * 0.5;
  legs(c, 0, 0);
  if (t < T.river) {
    at(c, pos, yaw); rest(c, t, 1);
    if (t > T.smelly + 0.3) { const k = smooth(T.smelly + 0.3, T.smelly + 0.5, t); cheer(c, k * 0.9, t, 1); c.torso.rotation.x = -0.1 * k; fc = 'shocked'; look = W.birdP.clone(); }   // arms up: the bird
    if (t > T.walk[0]) { const k = smooth(T.walk[0], T.walk[0] + 0.25, t); rs(c); legs(c, 0, 0); at(c, pos, yaw); rest(c, t, 1); reach(c, W.R, c.arms[W.R].getWorldPosition(v3()).add(v3(-0.4, -0.2, 2.6)), v3(1, -1, 0), k); fc = 'focused'; look = WALK1.clone().add(v3(0, 3, 6)); }   // points to the river
  } else if (t < T.forever[1]) {                                       // on the far bank
    pos = FB.clone(); yaw = yawTo(FB, KN) + 0.4; at(c, pos, yaw); rest(c, t, 2);
    if (t > T.clever[0] - 0.1 && t < T.clever[1] + 0.1) { const k = smooth(T.clever[0] - 0.1, T.clever[0] + 0.08, t) * (1 - smooth(T.clever[1] - 0.1, T.clever[1] + 0.1, t)); cheer(c, k, t, 2); fc = 'happy'; }
    else if (t > T.forever[0]) { for (const s of [0, 1]) { c.arms[s].rotation.set(-0.3, 0, 0.35 * c.sx[s]); c.elbow[s].rotation.x = -1.5; } fc = 'bored'; c.legs[1 - W.R].rotation.x = -0.25 * Math.max(0, Math.sin(t * 14)); }   // hands on hips, a tapping foot
    else { fc = 'neutral'; look = KN.clone().add(v3(0, 1, 0)); }
  } else if (t < T.now) {                                               // at camp, by the washer's hatch end
    pos = FRC.clone(); yaw = -0.45; at(c, pos, yaw); rest(c, t, 3);
    fc = 'neutral'; look = W.wash.position.clone().add(v3(0, 2.6, 0));
    if (t >= T.wear[0] && t < T.wear[1] + 0.05) {                    // wearing them wet: the troll face
      yaw = -0.1; at(c, pos, yaw);
      br.visible = true; W.fr.root.updateMatrixWorld(true); const hp = c.hips.getWorldPosition(v3());
      br.position.copy(hp).add(v3(0, W.brWY, 0)).addScaledVector(fwdV(yaw), W.brWZ); br.rotation.set(0, yaw, 0); br.scale.set(W.brWS, W.brWS, W.brWS); br.wet(1);
      for (const s of [0, 1]) { c.arms[s].rotation.set(-0.25 + 0.1 * Math.sin(t * 6 + s), 0, (0.55 + 0.1 * Math.sin(t * 5)) * c.sx[s]); c.elbow[s].rotation.x = -0.9; }   // arms out, showing off
      c.torso.rotation.y = 0.15 * Math.sin((t - T.wear[0]) * 5); fc = 'trolle'; look = W.cam.position.clone();
    }
    if (t >= T.spray[0] && t < T.hit) { fc = 'shocked'; cheer(c, 0.6, t, 3); }
    if (t >= T.hit && t < T.block[0]) { fc = 'shocked'; cheer(c, smooth(T.hit, T.hit + 0.15, t), t, 3); look = W.old.root.position.clone(); }
  } else {                                                               // the end: cheering beside the machine
    pos = E2.clone(); yaw = -0.3; at(c, pos, yaw); cheer(c, smooth(T.now, T.now + 0.25, t), t, 4); fc = 'happy'; closed = t > 36.8 && t < 37.1;
  }
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.55, { closed, talk: fc !== 'trolle' });
}

// ---- the old man: walks in, stares, gets mowed down, lies flat ----
function poseOld(t, tq) {
  const c = W.old; rs(c);
  c.root.visible = tq >= T.vibe[0] && tq < T.end + 1;
  if (!c.root.visible) return;
  let fc = 'neutral', closed = false, look = null;
  if (t < T.hit) {
    const u = arc(t, T.vibe[0], T.vibe[0] + 1.5), pos = lp3(OM0, OM1, easeOut(u) * 0.4 + u * 0.6);
    legs(c, (t - T.vibe[0]) * 7.5, u < 1 ? 0.45 : 0); at(c, pos, Math.PI / 2); rest(c, t, 5);
    if (u < 1) for (const s of [0, 1]) c.arms[s].rotation.x = Math.sin((t - T.vibe[0]) * 7.5 + s * Math.PI) * 0.3;
    c.torso.rotation.x = 0.15;   // a stoop
    fc = t > T.hit - 0.8 ? 'scared' : 'neutral'; look = W.wash.position.clone().add(v3(0, 2.5, 0));
  } else if (t < T.land) {                                               // flung back and up, tumbling
    const u = arc(t, T.hit, T.land), p = lp3(OM1, OMLAND, u); p.y = 4.2 * Math.sin(Math.PI * u) + W.lieY * u;
    legs(c, 0, 0); at(c, p, Math.PI / 2); c.root.rotation.x = -u * (Math.PI / 2 + 2 * Math.PI);
    for (const s of [0, 1]) { c.arms[s].rotation.set(-2.2, 0, 0.6 * c.sx[s]); c.elbow[s].rotation.x = -0.4; c.legs[s].rotation.x = -0.5 * (s ? 1 : -1); }
    fc = 'terrified';
  } else {                                                                // flat on his back, a little slide, then still
    const u = arc(t, T.land, T.land + 0.3), p = lp3(OMLAND, OMLAND.clone().add(v3(-0.9, 0, 0)), easeOut(u)); p.y = W.lieY;
    legs(c, 0, 0); at(c, p, Math.PI / 2); c.root.rotation.x = -Math.PI / 2;
    for (const s of [0, 1]) { c.arms[s].rotation.set(0, 0, 0.75 * c.sx[s]); c.elbow[s].rotation.x = -0.2; c.legs[s].rotation.z = 0.12 * c.sx[s]; }
    fc = 'dizzy'; closed = false;
  }
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.7);
  face(c, fc, t, 0.8, { closed });
}

// ---- the bird: flies over, drops dead ----
function birdAt(t) {
  const b = W.bird; b.visible = t > 2.2 && t < T.river;
  if (!b.visible) return;
  const land = v3(-1.7, 0.45, 5.6);
  if (t < T.birdDie) { const u = arc(t, 2.2, T.birdDie), p = v3(lerp(-9, -2.0, u), 8.6 + 0.3 * Math.sin(t * 9), lerp(2.5, 5.2, u)); b.position.copy(p); b.rotation.set(0, Math.PI / 2 - 0.3, 0); b.set(0.9 * Math.sin(t * 34)); }
  else if (t < T.birdLand) { const u = arc(t, T.birdDie, T.birdLand), p0 = v3(-2.0, 8.6, 5.2); b.position.copy(lp3(p0, land, u * u)); b.rotation.set(u * 3.2, Math.PI / 2 - 0.3, u * 1.2); b.set(-0.2, true); }
  else { b.position.copy(land); b.rotation.set(0, 0.6, Math.PI / 2); b.set(-0.15, true); }
  W.birdP = b.position.clone();
}

// ---- effects (pure in t) ----
function fx(t, tq) {
  const sl = [], drops = [], blood = [];
  const emit = (t0, t1, rate, fn, life = 4) => { const a = Math.max(t0, t - life), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) sl.push(s); } };
  const puff = (t0, p, n = 10, r = 0.6, col = '#e9dcc2', sz = 0.8) => { for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; sl.push({ t0, pos: p.clone().add(v3(Math.cos(a) * r, 0, Math.sin(a) * r)), vel: v3(Math.cos(a) * 2.4, 0.9, Math.sin(a) * 2.4), size: sz, grow: 2.2, dur: 0.8, color: col, alpha: 0.55 }); } };
  // the towers
  W.towers.forEach((tw, j) => {
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; sl.push({ t0: T.rise[0] + 0.05 + j * 0.12, pos: tw.base.clone().add(v3(Math.cos(a) * 42, 2, Math.sin(a) * 42)), vel: v3(Math.cos(a) * 30, 8, Math.sin(a) * 30), size: 26, grow: 2.4, dur: 2.2, color: '#c7b48e', alpha: 0.7 }); }
    emit(T.rise[1] - 0.2, T.end, 3, (t0, k) => ({ t0, pos: tw.top.clone().add(v3((R1(k + j * 50) - 0.5) * 22, 0, (R1(k + 7 + j * 50) - 0.5) * 22)), vel: v3(6, 18, 2), rise: 5, size: 30 + R1(k + 3) * 16, grow: 2.2, dur: 8, color: '#f5f3ef', alpha: 0.8 }), 8.5);
  });
  // the pops
  puff(T.barrel + 0.02, WM0.clone().add(v3(0, 0.3, 0)), 16, 2.0, '#e9dcc2', 1.1);
  puff(T.board + 0.02, W.boardBase.clone().setY(W.riv.y + 0.2), 10, 0.9, '#ffffff', 0.7);
  if (W.wash.visible || t > T.motor) { W.wash.updateMatrixWorld(true); }
  puff(T.motor + 0.02, W.motorW0, 10, 0.6, '#efe6d4', 0.7);
  puff(T.block[1], v3(XEND, 0.2, WM0.z), 16, 2.2, '#cfc8bc', 1.2);
  puff(T.still + 0.01, v3(XEND, 1.0, WM0.z), 20, 2.4, '#ffffff', 1.4);
  // the old man's landing: a dust burst and a skid
  puff(T.land, OMLAND.clone().add(v3(0, 0.2, 0)), 14, 1.4, '#c9b48e', 1.2);
  emit(T.vibe[0] + 0.3, T.hit, 9, (t0, k) => { const p = washerPos(t0).p; return { t0, pos: p.clone().add(v3(2.2 + (R1(k) - 0.5), 0.2, (R1(k + 1) - 0.5) * 3)), vel: v3(1.5, 1.2, 0), size: 0.9, grow: 2.2, dur: 1.1, color: '#cdb994', alpha: 0.45 }; }, 1.3);   // dust kicked up behind the walking washer
  // campfire smoke
  emit(-6, T.end, 2.5, (t0, k) => ({ t0, pos: W.firePos.clone().add(v3((R1(k) - 0.5) * 0.6, 1.4, (R1(k + 1) - 0.5) * 0.6)), vel: v3(0.3, 1.6, 0.1), rise: 1.1, size: 1.1, grow: 3, dur: 4, color: '#9a948c', alpha: 0.3 }), 4.5);
  // the river: splashes as she scrubs; ripple rings round her waist
  if (t > T.river && t < T.forever[1] && W.rubbing) {
    const rate = t < T.board ? 4.6 : 4.4;
    for (let k = Math.ceil((t - 1.4) * rate); k <= Math.floor(t * rate); k++) { const t0 = k / rate; if (t0 < T.river) continue; drops.push({ t0, at: W.rubbing.clone().add(v3((R1(k) - 0.5) * 0.6, 0, (R1(k + 3) - 0.5) * 0.4)), n: 5, speed: 1.3, up: 2.8, size: 0.17, ring: 0.16 }); }
    for (let k = Math.ceil((t - 1.4) * 1.6); k <= Math.floor(t * 1.6); k++) { const t0 = k / 1.6; if (t0 < T.river) continue; drops.push({ t0, at: KN.clone().setY(W.riv.y), n: -1, ring: 0.3 }); }
  }
  // the knuckles: toon blood flecks off her hands into the water
  for (const t0 of T.knuckles) if (t > t0 && t < t0 + 1.2) for (const s of [0, 1]) blood.push({ t0, at: W.handP[s].clone(), n: 10, speed: 2.2, up: 3.2, size: 0.32, ring: false });
  // soap bubbles out of the hatch
  W.wash.updateMatrixWorld(true);
  W.splash.set(t, drops, 48); W.blood.set(t, blood, 40);
  W.smoke.set(t, sl);
}
// opaque instanced: soap bubbles from the hatch, drips off the wet briefs on him, the spray from the holes
function bits(t, tq) {
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  // suds
  { const im = W.bub; let k = 0;
    if (tq >= T.soap && tq < T.plant) { W.wash.updateMatrixWorld(true); const h = W.wash.hatch.getWorldPosition(v3());
      for (let i = 0; i < im.count; i++) { const per = 1.4 + R1(i) * 0.8, ph = (t / per + R1(i + 9)) % 1, born = t - ph * per; if (born < T.soap) continue;
        const p = h.clone().add(v3(0.3 + ph * (0.6 + R1(i + 2) * 0.8), (R1(i + 4) - 0.5) * 0.9 + ph * 2.6, (R1(i + 5) - 0.5) * 1.1 + Math.sin(ph * 6 + i) * 0.2)); const s = (0.08 + R1(i + 7) * 0.14) * (ph < 0.85 ? 1 : (1 - ph) / 0.15); M.compose(p, q, v3(s, s, s)); im.setMatrixAt(k++, M); } }
    im.count = k; im.instanceMatrix.needsUpdate = true; }
  // drips off the wet briefs (in the river and on him)
  { const im = W.drip; let k = 0;
    const src = W.brW.visible ? W.brW : (t > T.river && t < T.forever[1] && W.br.visible ? W.br : null);
    if (src) { src.updateMatrixWorld(true); const s0 = src.scale.x;
      for (let i = 0; i < 40; i++) { const per = 0.45 + R1(i) * 0.25, ph = (t / per + R1(i + 2)) % 1, a = R1(i + 3) * Math.PI * 2, rr = src.worn ? src.hw * 1.02 / 0.6 : src.hw * (0.35 + 0.5 * R1(i + 4));
        const p = src.localToWorld(v3(Math.cos(a) * rr * 0.6, -src.H * (src.worn ? 1 : 0.75 + 0.2 * R1(i + 5)), Math.sin(a) * rr * (src.worn ? 0.62 : 0.4))); p.y -= 9.8 * 0.5 * (ph * per) ** 2 * 2.4; if (p.y < 0.05) continue;
        M.compose(p, q, v3(0.03, 0.05, 0.03).multiplyScalar(s0)); im.setMatrixAt(k++, M); } }
    im.count = k; im.instanceMatrix.needsUpdate = true; }
  // the spray: water flung off the spinning drum, out of the holes
  { const im = W.spray; let k = 0;
    if (tq >= T.spray[0] - 0.4 && tq < T.still) { const G = W.wash; G.updateMatrixWorld(true); const amt = smooth(T.spray[0] - 0.4, T.spray[0], t) * (1 - 0.7 * smooth(T.hit + 0.5, T.block[1], t));
      const n = Math.floor(im.geometry ? 360 * amt : 0);
      for (let i = 0; i < n; i++) { const per = 0.55 + R1(i) * 0.3, ph = (t / per + R1(i + 11)) % 1, age = ph * per;
        const x = (R1(i + 1) - 0.5) * G.L * 0.8, a = R1(i + 2) * Math.PI * 2, r = G.R * 0.98;
        const p0 = G.drum.localToWorld(v3(x, Math.cos(a) * r, Math.sin(a) * r)), c0 = G.drum.localToWorld(v3(x, 0, 0)), out = p0.clone().sub(c0).normalize();
        const tang = v3(1, 0, 0).applyQuaternion(G.drum.getWorldQuaternion(q)).cross(out).normalize();
        const v = out.multiplyScalar(5 + R1(i + 5) * 4).addScaledVector(tang, 7);
        const p = p0.clone().addScaledVector(v, age); p.y -= 9 * age * age; if (p.y < 0.05) continue;
        const st = 1 + age * 3; e.set(0, 0, 0); q.setFromUnitVectors(v3(0, 1, 0), v.clone().add(v3(0, -18 * age, 0)).normalize()); M.compose(p, q, v3(0.07, 0.07 * st, 0.07)); im.setMatrixAt(k++, M); }
      q.identity(); }
    im.count = k; im.instanceMatrix.needsUpdate = true; }
}

// ---- the VFX layer: the impact frame, shockwaves, the zap, speed / focus lines, motes ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60), hitP = OM1.clone().add(v3(0, 2.6, 0));
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, hitP, cam); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); K.setImpactTargetWorldPos(W.impact, p, cam); } };
  sw(T.rise[0] + 0.08, 0.6, 0.025, W.towers[0].base.clone().add(v3(20, 20, -10)));
  sw(T.hit + 0.03, 0.4, 0.03, hitP);
  sw(T.block[1], 0.35, 0.018, v3(XEND, 1, WM0.z));
  // the zap: a bright pulse down the cable into the motor, a bolt at the plug
  const zu = arc(t, T.zap[0], T.zap[1]);
  W.zap.visible = tq >= T.zap[0] && tq < T.zap[1];
  if (W.zap.visible) W.zap.position.copy(W.cable.curve.getPointAt(clamp(zu * 0.999, 0, 1))).add(v3(0, 0.12, 0));
  W.bolt.mesh.visible = tq >= T.zap[1] - 0.04 && tq < T.zap[1] + 0.3;
  if (W.bolt.mesh.visible) { W.wash.updateMatrixWorld(true); W.bolt.update(W.cableStart.clone().add(v3(0, 0.15, 0)), W.wash.motor.localToWorld(v3(0, 1.0, 0)), { cameraPos: cam.position, seed: Math.floor(t * 24) + 3, widthStart: 0.16, widthEnd: 0.05 }); }
  const afx = { focus: 0, streak: 0, impact: 0 };
  if (t > T.smelly && t < T.smelly + 0.5) Object.assign(afx, { focus: 0.5 * (1 - (t - T.smelly) / 0.5), color: 'rgba(210,255,170,0.4)', cx: 0.5, cy: 0.45, inner: 0.6 });
  if (t > T.rise[0] && t < T.rise[1] + 0.2) Object.assign(afx, { focus: 0.5 * bump(t, T.rise[0], T.rise[1] + 0.2), color: 'rgba(255,248,230,0.45)', cx: 0.5, cy: 0.35, inner: 0.6 });
  if (t > T.fast[0] && t < T.spray[1]) Object.assign(afx, { streak: 0.3 * smooth(T.fast[0], T.fast[1], t), angle: Math.PI / 2, streakColor: 'rgba(235,248,255,0.3)' });
  if (t > T.vibe[0] + 0.3 && t < T.hit) Object.assign(afx, { streak: 0.3, angle: 0, streakColor: 'rgba(255,245,225,0.32)' });
  if (t > T.hit + 1 / 60 && t < T.hit + 0.5) Object.assign(afx, { focus: 0.75 * (1 - (t - T.hit) / 0.5), color: 'rgba(255,255,255,0.5)', cx: W.hitScr?.x ?? 0.5, cy: W.hitScr?.y ?? 0.45, inner: 0.5 });
  if (t > T.block[1] && t < T.block[1] + 0.35) Object.assign(afx, { focus: 0.5 * (1 - (t - T.block[1]) / 0.35), color: 'rgba(255,255,255,0.45)', cx: 0.5, cy: 0.55, inner: 0.55 });
  W.afx.set(t, afx);
  W.motes.material.uniforms.uT.value = t;
}

// ---- shots (9:16; the vertical first, medium framings, action wide) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const hy = W.headY;
  add('hold', 0, (u) => ({ pos: v3(qn('h1x', 1.4), hy - 0.4, qn('h1z', 13.2) - u * 0.8), look: v3(0.8, hy - 1.7, 2.2), fov: qn('h1f', 52) }));
  add('face', T.face, (u) => ({ pos: v3(0.7, hy - 0.2, 9.4 - u * 0.4), look: v3(0, hy - 1.15, 3.2), fov: qn('h2f', 44) }));
  add('smelly', T.smelly, (u) => ({ pos: v3(-1.2, hy + 0.6, 18.5), look: v3(0.4, hy - 1.2, 2.0), fov: 58 }));
  add('walk', T.walk[0], (u) => ({ pos: v3(10.0, hy - 0.5, 9.0 + u * 2.4), look: v3(0.8, hy - 2.0, 5.2 + u * 2.4), fov: 56 }));
  add('river', T.river, (u) => ({ pos: v3(2.2 - u * 0.4, 7.2, 31.5 - u * 1.2), look: v3(1.0, 2.0, 15.4), fov: 50 }));
  add('hands', T.hands, (u) => ({ pos: v3(1.2, 2.4, 24.6 - u * 0.4), look: v3(0.0, 1.5, 18.6), fov: 40 }));
  add('board', T.board - 0.18, (u) => ({ pos: v3(2.8 - u * 0.6, 5.6, 28.2 - u * 0.8), look: v3(0.2, 1.8, 17.6), fov: 46 }));
  add('forever', T.forever[0], (u) => ({ pos: v3(-7.5 + u * 0.8, 6.4, 31.0), look: v3(0.8, 2.4, 15.0), fov: 56 }));
  add('barrel', T.barrel - 0.06, (u) => ({ pos: v3(9.6 - u * 0.5, 4.4, 9.0 - u * 0.4), look: v3(1.6, 2.6, -1.0), fov: 48 }));
  add('crank', 15.24, (u) => ({ pos: v3(-0.4 + u * 0.3, hy + 0.3, 13.8 - u * 0.8), look: v3(-1.4, 2.8, 0.0), fov: 54 }));
  add('plant', T.plant, (u) => ({ pos: v3(-4 - u * 0.5, 3.6 + u * 2.0, -9 - u * 1.0), look: lp3(v3(2, 4, -40), v3(4, 30, -180), easeInOut(clamp(u * 1.25))), fov: 62 }));
  add('motor', T.connect[0], (u) => ({ pos: v3(-9.5 + u * 0.4, 4.4, 5.5 - u * 0.4), look: v3(-2.0, 2.6, -1.0), fov: 52 }));
  add('mad', T.mad, (u) => ({ pos: SPOT2.clone().add(v3(-1.6, hy - 0.4, 6.9 - u * 0.3)), look: SPOT2.clone().add(v3(0, hy - 1.25, 0)), fov: 44 }));
  add('wear', T.wear[0], (u) => ({ pos: FRC.clone().add(v3(1.5, hy - 1.2, 10.5 - u * 0.6)), look: FRC.clone().add(v3(0, hy - 2.6, 0)), fov: 48 }));
  add('holes', 25.9, (u) => ({ pos: v3(4.6 - u * 0.4, 5.0, 8.2 - u * 0.5), look: v3(0.8, 2.8, -1.0), fov: 48 }));
  add('spin', T.fast[0], (u) => ({ pos: v3(5.5, 5.0 + u * 0.3, 15.0 + u * 0.8), look: v3(2.0, 2.8, 0.0), fov: 58 }));
  add('vibe', T.vibe[0], (u) => ({ pos: v3(-3.0 - u * 3.5, 5.0, 15.5), look: v3(-5.0 - u * 3.0, 2.2, -1.8), fov: 56 }));
  add('block', 33.2, (u) => ({ pos: v3(-2.4 - u * 0.4, 5.2, 9.6 - u * 0.5), look: v3(XEND, 2.4, -1.0), fov: 50 }));
  add('end', T.now, (u) => ({ pos: v3(-5.3, 5.0, 16.6 - u * 0.6), look: v3(-5.6, 2.8, -0.2), fov: 58 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.clever[0] && t < T.clever[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.you.root, W.br], keepSat: 1.35 });
  if (t >= T.genius[0] && t < T.genius[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.wash, W.you.root], keepSat: 1.35 });
  return cm.set({ mono: 0 });
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.cam.position.copy(sh.pos);
  // the sun whips round while scrubbing takes forever
  const env = { ...ENV };
  if (t > T.forever[0] + 0.1 && t < T.forever[1]) { const a = 2 * Math.PI * easeInOut(arc(t, T.forever[0] + 0.1, T.forever[1] - 0.05)), d = ENV.sunDir.clone().applyAxisAngle(v3(0, 1, 0), a); env.sunDir = d; }
  washerAt(t, tq);
  W.board.visible = tq >= T.board && tq < T.forever[1] + 0.01; W.board.scale.setScalar(Math.max(1e-3, pop(t - T.board, 0.14, 1.2)));
  birdAt(t);
  poseYou(t, tq);
  W.you.root.updateMatrixWorld(true); W.handP = [0, 1].map((s) => W.you.elbow[s].localToWorld(v3(0, -W.you.J.fa * 0.92, 0)));
  poseFr(t, tq); poseOld(t, tq);
  briefsFly(t);
  // the towers rise
  W.towers.forEach((tw, j) => { const u = arc(t, T.rise[0] + j * 0.12, T.rise[1] + j * 0.12); tw.mesh.position.y = -70 * (1 - Math.min(1, pop(u * 0.8, 0.8, 1.04))); tw.mesh.visible = tq >= T.rise[0] + j * 0.12; });
  W.plant.position.y = -75 * (1 - Math.min(1, pop(arc(t, T.rise[0] + 0.25, T.rise[1] + 0.25) * 0.8, 0.8, 1.03))); W.plant.visible = tq >= T.rise[0] + 0.25;
  W.scene.updateMatrixWorld(true);
  fx(t, tq); bits(t, tq);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, env);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  { const p = OM1.clone().add(v3(0, 2.6, 0)).project(cam); W.hitScr = { x: p.x * 0.5 + 0.5, y: 0.5 - p.y * 0.5 }; }
  vfx(t, tq, cam);
  colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.rise[0] + 0.05, 0.7, 0.6), sk(T.hit, 0.35, 0.5), sk(T.block[1], 0.25, 0.35), sk(T.still, 0.2, 0.2));
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; Lk.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: Lk }; }
  frame(ctx, t, sh, { steady: false, shake: 0, flash: 0, shadowSpan: sh.name === 'plant' ? 260 : 40, capT: t });
  ctx.cap.style.opacity = '1';
  return sh.name;
}

// the avatar's clothes: the hide parts get the leopard print, the forearms bare skin, the feet hide boots
function dress(c, leo, skin, o = {}) {
  c.root.traverse((m) => {
    if (!m.isMesh || !m.material) return; const n = m.material.name || '';
    if (/Torso|UpperArm|UpperLeg|LowerLeg/i.test(n) || (o.lowerArmsToo && /LowerArm/i.test(n))) { m.material = m.material.clone(); m.material.map = leo; m.material.color.set('#ffffff'); m.material.emissiveMap = null; m.material.emissiveIntensity = 0; m.material.needsUpdate = true; }
    else if (/LowerArm|Hand$/i.test(n)) { m.material = m.material.clone(); m.material.map = null; m.material.color.set(skin); m.material.needsUpdate = true; }
    else if (/Foot/i.test(n)) { m.material = m.material.clone(); m.material.map = null; m.material.color.set('#8a6440'); m.material.needsUpdate = true; }
  });
}

export async function setup() {
  ctx = await initStage('ep1020', { look: 'pro', avatars: [YOU, FR, OLD] });
  ctx.capFade = false;
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 5000; camera.near = 0.1; camera.updateProjectionMatrix();
  W.cam = new THREE.Object3D();
  // the reference's captions: white, a black outline, a little below the middle
  Object.assign(ctx.cap.style, { fontSize: '74px', top: '1130px', webkitTextStroke: '9px #000', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.45)', letterSpacing: '-0.5px', fontWeight: '900' });
  await loadAlti(['neutral', 'happy', 'smug', 'sleepy', 'sad', 'focused', 'surprised', 'skeptic', 'angry', 'shocked', 'scared', 'terrified', 'dizzy', 'bored', 'pain', 'blink', 'trolle']);
  await loadSet883();
  const cp = camp(scene); cp.log.visible = false; W.towers = cp.towers; W.plant = cp.plant; W.firePos = cp.fire;
  // the river across the plain in front of the camp: clear the tufts and rocks out of it
  W.riv = WK.river(scene, { zc: qn('rz', 17.8), hw: 4.4 });
  { const M = new THREE.Matrix4(), p = v3(), qq = new THREE.Quaternion(), s = v3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    scene.traverse((o) => { if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); M.decompose(p, qq, s); if (W.riv.inside(p.x, p.z)) o.setMatrixAt(i, zero); } o.instanceMatrix.needsUpdate = true; } });
    for (const o of [...scene.children]) if (o.isGroup && !o.isInstancedMesh && o !== cp.plant && !cp.towers.some((x) => x.mesh === o) && W.riv.inside(o.position.x, o.position.z) && o.position.y < 1) o.visible = false; }
  // the cast
  U.skinGlow = 0.1;
  const leo = WK.leopardTex(3); leo.wrapS = leo.wrapT = THREE.RepeatWrapping; leo.repeat.set(1.4, 1.4);
  const mk = (av, q, pre) => { const c = makeCharacter({ avatar: av, alti: true, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); if (pre) pre(c); jointify(c); c.m = measure(c); return c; };
  W.you = mk(YOU, QY, (c) => dress(c, leo, '#f0c6a2')); W.fr = mk(FR, QF, (c) => dress(c, leo, '#d9a27a')); W.old = mk(OLD, QO);
  // her hair: near black, as the reference's
  W.you.root.traverse((o) => { if (o.isMesh && /hair/i.test(o.material?.name || '')) { o.material = o.material.clone(); o.material.color.set(qn('hairk', 0.28) > 0 ? new THREE.Color(qn('hairk', 0.28), qn('hairk', 0.28) * 0.9, qn('hairk', 0.28) * 0.85) : '#ffffff'); } });
  { const nm = []; W.you.root.traverse((o) => { if (o.isMesh) nm.push(o.material?.name); }); console.warn('you mats', [...new Set(nm)].join(' ')); }
  for (const ch of [W.you, W.fr, W.old]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.LA = W.you.sx[0] > 0 ? 0 : 1;   // her left arm (local +x): the crank is on that side
  W.R = W.fr.sx[0] < 0 ? 0 : 1;
  // heights and the sink depth in the river
  { const c = W.you; rs(c); legs(c, 0, 0); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const S0 = c.arms[0].getWorldPosition(v3()); W.chestY = S0.y - 0.55; const bb = new THREE.Box3().setFromObject(c.root); W.headTop = bb.max.y; W.headY = c.head.getWorldPosition(v3()).y + 0.6;
    W.sink = qn('sink', c.m.hip * 0.95); }
  { const c = W.old; rs(c); legs(c, 0, 0); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(c.torso); W.lieY = qn('liey', (bb.max.z - bb.min.z) * 0.5 + 0.05); }
  // her hands (for the sore knuckles)
  W.hands = []; W.sore = new THREE.Color('#d0453a');
  W.you.root.traverse((o) => { if (o.isMesh && /Hand$/i.test(o.material?.name || '')) { o.material = o.material.clone(); W.hands.push({ m: o.material, c0: o.material.color.clone() }); } });
  // the props
  W.br = WK.briefs(1); scene.add(W.br);
  W.brF = WK.briefs(1); scene.add(W.brF); W.brF.visible = false;
  W.brW = WK.briefs(1, true); scene.add(W.brW); W.brW.visible = false;
  { const c = W.fr; rs(c); legs(c, 0, 0); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.root.traverse((o) => { if (o.isMesh && /LowerTorso/i.test(o.material?.name || '')) hb.expandByObject(o); }); const hp = c.hips.getWorldPosition(v3());
    const half = Math.max(hb.max.x - hp.x, hp.x - hb.min.x, (hb.max.z - hb.min.z) / 2 / 0.62);
    W.brWS = qn('brws', (half + 0.18) / 0.82); W.brWY = qn('brwy', hb.max.y - hp.y + 0.05); W.brWZ = (hb.max.z + hb.min.z) / 2 - hp.z;
    console.warn('hips box', JSON.stringify(hb.min), JSON.stringify(hb.max), 'hip', JSON.stringify(hp), 'brWS', W.brWS.toFixed(2)); }
  W.stink = WK.stink(5); W.stink.scale.setScalar(0.5); scene.add(W.stink);
  W.bird = WK.bird(); W.bird.scale.setScalar(1.25); scene.add(W.bird); W.birdP = v3(-2, 5, 5);
  W.board = WK.washboard(); W.board.position.set(KN.x, -0.55, KN.z + 1.75); W.board.rotation.order = 'YXZ'; W.board.rotation.set(-0.42, Math.PI, 0); scene.add(W.board); W.boardBase = W.board.position.clone();
  W.board.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  W.wash = WK.washer(); W.wash.position.copy(WM0); scene.add(W.wash); W.wash.updateMatrixWorld(true); W.motorW0 = W.wash.motor.getWorldPosition(v3());
  W.machine = WK.washingMachine(); scene.add(W.machine); W.machine.visible = false;
  // the cable: from the plant, across the plain, to the ground behind the washer; the drop to the motor's plug is per frame
  W.cableStart = v3(WM0.x - 2.6, 0.09, WM0.z - 3.2);
  { const s = W.cableStart, pts = [v3(2, 0.09, -176), v3(-6, 0.09, -120), v3(6, 0.09, -70), v3(-3, 0.09, -34), v3(-8, 0.09, -14), v3(s.x - 1.5, 0.09, s.z - 4), s.clone()];
    W.cable = cableMesh(pts.reverse()); scene.add(W.cable);
    W.drop = new THREE.Mesh(new THREE.BufferGeometry(), W.cable.material); W.drop.castShadow = true; W.drop.frustumCulled = false; scene.add(W.drop); }
  // effects
  W.smoke = smoke(scene, 520);
  W.splash = splashes(scene, 260, 12, { color: '#e2f4ff', emissive: '#4aa6dc', ei: 0.3, rough: 0.1 });
  W.blood = splashes(scene, 60, 1, { color: '#c8141e', emissive: '#5a0008', ei: 0.4, rough: 0.25 });
  W.zap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.4, 4.2), toneMapped: false })); scene.add(W.zap);
  { const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.4, 4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    W.bolt = K.createLightningStrip(24, boltMat); scene.add(W.bolt.mesh); W.bolt.mesh.frustumCulled = false; }
  { const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15, emissive: '#d8ecff', emissiveIntensity: 0.25 }); W.bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), m, 90); W.bub.frustumCulled = false; scene.add(W.bub); }
  { const m = new THREE.MeshStandardMaterial({ color: '#d6efff', roughness: 0.05, emissive: '#5fb6e8', emissiveIntensity: 0.35 }); W.drip = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), m, 40); W.drip.frustumCulled = false; scene.add(W.drip);
    W.spray = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), m, 360); W.spray.frustumCulled = false; scene.add(W.spray); }
  // pollen / dust motes drifting in the sun (pure in t)
  { const n = 600, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (R1(i + 7) - 0.5) * 40 + 0; pos[i * 3 + 1] = R1(i + 13) * 9 + 0.3; pos[i * 3 + 2] = (R1(i + 19) - 0.5) * 40 + 6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.3 + s) * 0.7 - 0.35 * uT * fract(s * 3.1); p.y += sin(uT * 0.5 + s * 1.3) * 0.5; p.z += cos(uT * 0.35 + s) * 0.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(120.0 / -mv.z, 1.0, 3.5); vA = 0.55 + 0.45 * sin(uT * 1.7 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.93, 0.76) * 1.1, a * 0.3 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); }
  // the light: the sun is the warm shadow-casting key; a warm rim from behind-right; a soft warm fill
  { const rim = new THREE.DirectionalLight('#ffe0b8', 0.9); rim.position.set(30, 22, -40); scene.add(rim, rim.target);
    const rim2 = new THREE.DirectionalLight('#ffc890', 0.5); rim2.position.set(-35, 14, -30); scene.add(rim2, rim2.target);
    const fill = new THREE.DirectionalLight('#ffe4c4', 0.2); fill.position.set(10, 8, 40); scene.add(fill, fill.target); }
  applyEnv(ctx, ENV);
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro) ctx.pro.shutter = 0;   // no motion blur anywhere
  W.cm = installColorMono(ctx);
  W.cm.keep(W.wash); W.cm.keep(W.you.root); W.cm.keep(W.br);
  W.afx = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  renderer.compile(scene, camera);
  W.handP = [v3(), v3()];
  window.__ep1020 = { W, THREE, ctx, T };
  console.warn('ep1020 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ chestY: +W.chestY.toFixed(2), headY: +W.headY.toFixed(2), headTop: +W.headTop.toFixed(2), sink: +W.sink.toFixed(2), lieY: +W.lieY.toFixed(2), LA: W.LA, R: W.R }));
  void easeInOut;
  return expose(ctx, renderAt, T.end, T);
}
