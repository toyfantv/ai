// OddTilt remake: "How you invented the bed" (YouTube Short QMS3slFWc20), 30.3 s on the reference's own audio, 9:16.
// A caveman's back hurts on the rocky cave floor: soft grass (it sprouts under him), rolling scatters it, wrapped in leather
// ("Genius!": a grey world, the leather in colour); bugs crawl in (stag beetles up the side), the bed rises on a log frame (the
// beetles flick off); the grass flattens, he sits up rubbing his backside; coil springs push the bed up, he sinks and bounces
// ("Much better!": the springs in colour); his friend walks in from the cave mouth (two cooling towers on the horizon, the
// reference's gag), leaps over him and lands (one impact frame); all night tossing and turning, the shared springs bounce him;
// every spring wrapped in its own pocket (they pop on in a wave), the friend tosses and he lies still; the friend snuggles up.
// Set: engine/bed825.js (a code-built sandstone cave, Polyfork stalactites / mushrooms / beetles / campfire / oaks; the bed
// stages). Ponlai: the noon plate through the cave mouth + the ponlook finish; the sun shaft through the mouth (a soft beam +
// dust motes), the campfire's warm light, a cool rim.
// Anti-ghosting: no shutter (the 4 samples only anti-alias), every on/off keyed on the frame's own time tq, no crossfades.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlaifx.js';
import { loadPlate } from '../engine/nightglass.js';
import { smoke } from '../engine/inventcar.js';
import { splashes } from '../engine/castle781.js';
import { flame, shaft } from '../engine/atmos.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadSet825, cave, bed, beetle, BL, BW, MT, FH, SH, QH, NX, NZ, MOUTH } from '../engine/bed825.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93, QT = QS * 1.08;
const YOU = 'farm_caveman_ug', FR = 'farm_caveman_tall';
const ENV = { ...DAY, ...P({ top: '#6aa6e0', horizon: '#dcebf2', haze: '#d9e4e6', sunColor: '#fff0d8', hemiSky: '#cfdcea', hemiGround: '#8a6a4c' }),
  sunDir: v3(0.16, 0.42, 0.89), sunI: 2.9, sunDisc: 0, hemiI: 0.55, amb: 0.16, envI: 0.42, exposure: 1.08, bloom: 0.02, vig: 0, saturation: 1.14, contrast: 1.07,
  clarity: 0.3, bounce: 0.5, fogNear: 600, fogFar: 3200, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep799; per-character scale c.q) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q);
  const d = p.clone().sub(n); const fx = d.dot(f), ux = d.dot(up), sx = d.dot(v3().crossVectors(up, f));
  c.neck.rotation.y = clamp(Math.atan2(sx, fx), -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(ux, Math.hypot(fx, sx)) * 0.7, -0.6, 0.6) * k; }
function reach(c, sd, T, pole0 = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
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
  c.hips.position.y = (m.foot + m.thigh * Math.cos(Math.abs(a0)) + m.shin * Math.cos(k0 - Math.abs(a0)) + Math.abs(Math.cos(ph)) * amp * 0.12) / c.q;
}
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));
const bump = (t, a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);

// ---- the timeline (the reference's word times) ----
const T = {
  writhe: [0.0, 2.0], grass: [3.72, 4.45], roll: [4.95, 6.3], gather: [6.3, 6.66], wrap: [6.66, 7.15], genius: [7.76, 8.52],
  bugs: [8.4, 10.3], raise: [10.45, 11.2], flick: 10.95, flatten: [12.3, 14.4], sit: [14.5, 15.2], swap: 15.45, coils: [15.85, 16.4],
  sink: [16.55, 17.35], spring: 17.62, better: [18.52, 19.44], scoot: [19.7, 20.4], enter: [19.6, 21.15], leap: [21.15, 21.74],
  toss: [21.95, 24.55], big: [22.9, 23.4], pocket: [24.95, 26.3], calm: [26.4, 28.0], snug: [28.05, 28.9], end: 30.3,
};
const LAND = T.leap[1];
const IMPACT = [{ f: Math.round(LAND * 60), mode: 2, n: 1 }];
const HIPX = -0.25;                         // your hips along the bed (head to +x)
const ZY0 = 0, ZY1 = 2.15, ZF = -2.15;      // your z alone, after scooting over; the friend's z
const DOOR = v3(MOUTH.x - 0.5, 0, 34), STAND = v3(0.6, 0, 6.6);

// the bed's stage at t: what you lie on
const padThick = (t) => (t < T.wrap[0] ? 0 : t < T.flatten[0] ? MT * Math.max(1e-3, pop(t - T.wrap[0], 0.4, 1.05)) : lerp(MT, 0.3, easeInOut(arc(t, T.flatten[0], T.flatten[1]))) * (1 + 0.04 * Math.sin(t * 9) * bump(t, T.flatten[0], T.flatten[1])));
const frameY = (t) => (t < T.raise[0] ? -FH - 0.4 : -FH - 0.4 + (FH + 0.4) * Math.min(1.04, pop(t - T.raise[0], 0.55, 1.03)));
const padY0 = (t) => Math.max(0, frameY(t) + FH);
const onSprings = (t) => t >= T.swap;
const yourZ = (t) => lerp(ZY0, ZY1, easeInOut(arc(t, T.scoot[0], T.scoot[1])));
// the toss: his roll angle and how hard the bed is hit (0..1)
function tossRoll(t) {
  const on = (a, b) => smooth(a, a + 0.3, t) * (1 - smooth(b - 0.35, b, t));
  const k1 = on(T.toss[0], T.toss[1]), k2 = on(T.calm[0], T.calm[1]);
  const big = bump(t, T.big[0], T.big[1]);
  const r = (k1 + k2) * 1.15 * Math.sin((t - T.toss[0]) * Math.PI * 2 * 0.85) - big * 0.7;
  return r > 0 ? r * 0.45 : r;   // he rolls away from you more than toward you (no limbs swinging over you)
}
const tossHit = (t) => { const r = tossRoll(t); const k = (smooth(T.toss[0], T.toss[0] + 0.3, t) * (1 - smooth(T.toss[1] - 0.35, T.toss[1], t)) + smooth(T.calm[0], T.calm[0] + 0.3, t) * (1 - smooth(T.calm[1] - 0.35, T.calm[1], t))); return k * Math.abs(Math.cos((t - T.toss[0]) * Math.PI * 2 * 0.85)) * 0.8 + bump(t, T.big[0], T.big[1]); };
// spring compression: cells under you, under him, and the rest (coupled until the pockets)
function springsAt(t) {
  const pre = t < T.pocket[1] - 0.2;   // the coils still share the load
  // your weight, the sink and the bounce-back ("compress under you ... and bounce back")
  let you = 0.16 + 0.32 * smooth(T.sink[0], T.sink[1], t) * (1 - smooth(T.spring, T.spring + 0.08, t));
  const a = t - T.spring; if (a > 0) you -= 0.42 * Math.exp(-a * 3.2) * Math.cos(a * 11) * (a < 0.08 ? a / 0.08 : 1);
  const coils = smooth(T.coils[0], T.coils[1], t); you = lerp(0.82, you, coils);
  // the landing and the tossing
  const la = t - LAND, land = la > 0 ? 0.5 * Math.exp(-la * 3.5) * Math.cos(la * 12) : 0;
  const frIn = t >= LAND, fr = frIn ? 0.16 + 0.22 * tossHit(t) + land : 0;
  const shared = pre ? land * 0.8 + 0.18 * tossHit(t) : 0;
  return { you: you + shared, fr, rest: shared + (t >= LAND ? 0.04 : 0), pre, coils };
}

// ---- lying characters: a pivot at the hips; the body along +x, the front up; roll about the spine ----
const QLAY = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(0, 0, 1), v3(1, 0, 0), v3(0, 1, 0)));
const _b = new THREE.Box3();
function settle(c, pv, surf, lift = 0, body = false) {   // drop the posed body onto the surface (its lowest point 0.02 above; body: the torso, head and legs only)
  pv.position.y = 0; pv.updateMatrixWorld(true);
  if (body) { _b.makeEmpty(); const arm = new Set(); c.arms.forEach((a) => a.traverse((o) => arm.add(o))); c.root.traverse((o) => { if (o.isMesh && !arm.has(o)) _b.expandByObject(o, true); }); }
  else _b.setFromObject(c.root, true);
  pv.position.y = surf - _b.min.y + 0.02 + lift; pv.updateMatrixWorld(true);
}
function lie(c, pv, x, z, roll = 0) {
  pv.position.set(x, 0, z); pv.quaternion.copy(QLAY).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), roll));
  c.root.position.set(0, -c.hipY * c.q, 0);
}
const restArms = (c, a = 0.22, inner = -1, ia = 0.03) => { for (const s of [0, 1]) { c.arms[s].rotation.set(0, 0, (s === inner ? ia : a) * c.sx[s]); c.elbow[s].rotation.x = -0.15; } };   // inner: the arm on the other sleeper's side stays close

// the grass: tufts on the floor (sprout, scatter, gather, wrapped)
function grassAt(t, tq) {
  const g = W.bed.grass, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  for (let i = 0; i < g.count; i++) {
    const a = R1(i) * Math.PI * 2, rr = Math.sqrt(R1(i + 500)), hx = HIPX + Math.cos(a) * rr * 3.9, hz = ZY0 + Math.sin(a) * rr * 2.7;
    const t0 = T.grass[0] + rr * 0.55 + R1(i + 9) * 0.1, s0 = 0.75 + R1(i + 33) * 0.55;
    let p = v3(hx, 0, hz), s = 0, ry = R1(i + 77) * 6.28, tilt = 0;
    if (tq >= t0 - 0.02 && tq < T.wrap[1]) {
      s = s0 * Math.max(0, pop(t - t0, 0.14, 1.15));
      // scattered by the roll: thrown out, landed, then swept back for the wrap
      const ts = T.roll[0] + 0.35 + R1(i + 3) * 0.6, out = v3(Math.cos(a), 0, Math.sin(a) * 1.3).multiplyScalar(2.2 + R1(i + 4) * 3.2);
      const fl = arc(t, ts, ts + 0.45), back = easeInOut(arc(t, T.gather[0] + R1(i + 5) * 0.08, T.gather[1]));
      const off = out.clone().multiplyScalar(fl * (1 - back)); p.add(off); p.y = 1.6 * Math.sin(Math.PI * fl) * (1 - back) * (fl < 1 ? 1 : 0);
      tilt = Math.sin(Math.PI * fl) * 1.2 * (fl < 1 ? 1 : 0); ry += fl * 3 * (R1(i + 6) - 0.5);
      // under the body: pressed flat (the body rests on top); the wrap swallows them
      const wa = arc(t, T.wrap[0], T.wrap[0] + 0.3); s *= 1 - wa;
    }
    const flat = Math.abs(p.x - HIPX) < 3.5 && Math.abs(p.z - W.yourBodyZ) < 1.5 && p.y < 0.05 ? 0.42 : 1;
    e.set(tilt, ry, 0); q.setFromEuler(e);
    M.compose(p, q, s > 1e-3 ? v3(s, s * flat, s) : v3(0, 0, 0)); g.setMatrixAt(i, M);
  }
  g.instanceMatrix.needsUpdate = true;
}
// the grass layer under you: 0 before it sprouts; ~0.3 while you lie on it
const grassLift = (t) => (t < T.grass[0] + 0.15 || t >= T.wrap[0] ? 0 : 0.3 * smooth(T.grass[0] + 0.15, T.grass[0] + 0.45, t) * (1 - smooth(T.roll[0] + 0.4, T.roll[0] + 0.9, t) * (1 - smooth(T.gather[0], T.gather[1], t))));

// ---- you ----
function poseYou(t) {
  const c = W.you, pv = W.yP; rs(c); c.root.visible = true;
  let fc = 'sleepy', closed = false, roll = 0, lift = 0, look = null, z = t < T.scoot[0] ? ZY0 : yourZ(t);
  W.yourBodyZ = z;
  // the surface under you
  let surf = 0;
  if (t < T.wrap[0]) surf = grassLift(t);
  else if (!onSprings(t)) surf = padY0(t) + padThick(t);
  else surf = FH + SH * (1 - W.spr.you) + QH;
  if (t < T.grass[0]) {                                                 // A: "Your back's been taking it rough": writhing on the rocks
    const w = 1 - smooth(1.9, 2.5, t);
    roll = w * (0.35 * Math.sin(t * 5.1) + 0.15 * Math.sin(t * 8.3));
    fc = t < 2.6 ? 'pain' : 'sad';
    lie(c, pv, HIPX, z, roll);
    // one hand rubs the small of the back, the other flops
    c.arms[0].rotation.set(0.3 * w * Math.sin(t * 7), 0, (0.5 + 0.4 * w * Math.sin(t * 4)) * c.sx[0]); c.arms[1].rotation.set(-0.6 * w, 0, (0.9 + 0.3 * Math.sin(t * 5.5)) * w * c.sx[1] + 0.22 * c.sx[1]);
    c.elbow[0].rotation.x = -0.6 * w - 0.15; c.elbow[1].rotation.x = -0.4 * w - 0.15;
    c.legs[0].rotation.x = 0.25 * w * Math.max(0, Math.sin(t * 3)); c.knee[0].rotation.x = 0.5 * w * Math.max(0, Math.sin(t * 3));
    if (t > 2.6) restArms(c);
  } else if (t < T.wrap[0]) {                                           // B: on the grass; rolling around (it scatters)
    const rl = arc(t, T.roll[0], T.roll[1]);
    roll = rl > 0 && rl < 1 ? 1.25 * Math.sin(rl * Math.PI * 2) * Math.sin(Math.PI * rl) ** 0.4 : 0;
    z += 0.55 * roll;
    lie(c, pv, HIPX, z, roll); restArms(c, 0.22 + 0.5 * Math.abs(roll) * 0.6);
    fc = t < T.roll[0] ? 'happy' : rl < 1 ? 'grin' : 'surprised';
    closed = t < T.roll[0] && t > 4.4;
  } else if (t < T.bugs[0]) {                                           // C: on the leather: "Genius!"
    lie(c, pv, HIPX, z, 0); restArms(c);
    // hands behind the head on "Genius!"
    if (t > T.genius[0] - 0.25) { const k = smooth(T.genius[0] - 0.25, T.genius[0], t); for (const s of [0, 1]) { c.arms[s].rotation.set(lerp(0, -2.5, k), 0, lerp(0.22, 0.55, k) * c.sx[s]); c.elbow[s].rotation.x = lerp(-0.15, -2.2, k); } }
    fc = t < T.genius[0] - 0.3 ? 'happy' : 'smug';
  } else if (t < T.sit[0]) {                                            // D-F: the bugs, the frame, the flattening
    lie(c, pv, HIPX, z, 0); restArms(c);
    const twitch = t < T.raise[0] ? 0.18 * Math.sin(t * 17) * smooth(9.4, 9.8, t) : 0;
    c.arms[0].rotation.z += twitch * c.sx[0];
    fc = t < 9.2 ? 'sleepy' : t < T.raise[0] ? 'nervous' : t < T.raise[1] + 0.4 ? 'surprised' : t < T.flatten[0] + 0.8 ? 'happy' : t < 13.6 ? 'skeptic' : 'pain';
    closed = t < 9.2;
    look = t > 9.2 && t < T.raise[0] ? W.bugLook : null;
  } else if (t < T.swap) {                                              // G: sits up rubbing his backside
    lie(c, pv, HIPX, z, 0);
    const k = easeOut(arc(t, T.sit[0], T.sit[0] + 0.22));
    c.torso.rotation.x = 1.25 * k;
    pv.updateMatrixWorld(true);
    const rub = Math.sin((t - T.sit[0]) * 22);
    reach(c, 1, side(c, 1, 1.15, c.hipY - 0.15 + 0.12 * rub, -0.75), v3(0, 0, -1), k);
    c.arms[0].rotation.set(0.25, 0, 0.35 * c.sx[0]);
    c.legs[0].rotation.x = -0.15 * k; c.legs[1].rotation.x = -0.1 * k;
    fc = 'angry';
  } else if (t < LAND) {                                                // H-J: the springs; "Much better!"; the friend walks in
    lie(c, pv, HIPX, z, 0);
    const sitOff = 1 - easeInOut(arc(t, T.swap, T.swap + 0.3)); c.torso.rotation.x = 1.25 * sitOff;
    restArms(c, 0.22, t > T.scoot[0] ? W.youIn : -1);
    if (t > T.better[0] - 0.3 && t < T.scoot[0]) { const k = smooth(T.better[0] - 0.3, T.better[0], t) * (1 - smooth(T.scoot[0] - 0.3, T.scoot[0], t)); for (const s of [0, 1]) { c.arms[s].rotation.set(lerp(0, -2.5, k), 0, lerp(0.22, 0.55, k) * c.sx[s]); c.elbow[s].rotation.x = lerp(-0.15, -2.2, k); } }
    // airborne on the bounce-back
    const a = t - T.spring; if (a > 0 && a < 0.6) lift = 0.9 * Math.max(0, Math.sin(Math.PI * a / 0.5)) * (a < 0.5 ? 1 : 0);
    fc = t < T.coils[0] ? 'surprised' : t < T.sink[0] ? 'happy' : t < T.spring ? 'nervous' : t < T.spring + 0.5 ? 'laugh' : t < T.enter[0] ? 'smug' : 'skeptic';
    look = t > T.enter[0] ? W.frHead : null;
    if (t > T.scoot[0] && t < T.scoot[1]) { roll = 0.25 * Math.sin(Math.PI * arc(t, T.scoot[0], T.scoot[1])); lift += 0.4 * roll; }   // the shoulder clears the coils as you shuffle
    if (roll) lie(c, pv, HIPX, z, roll);
  } else {                                                              // K-M: the landing, the tossing, the pockets, the snuggle
    lie(c, pv, HIPX, z, 0); restArms(c, 0.22, W.youIn);
    const pre = W.spr.pre;
    const la = t - LAND; if (la > 0 && la < 0.5) lift = 1.1 * Math.sin(Math.PI * la / 0.5);
    if (pre && t > T.toss[0]) { lift += 0.55 * Math.max(0, Math.sin((t - T.toss[0]) * Math.PI * 2 * 0.85 + 0.6)) * smooth(T.toss[0], T.toss[0] + 0.3, t) * (1 - smooth(T.toss[1] - 0.4, T.toss[1], t)) + 1.5 * bump(t, T.big[0], T.big[1] + 0.1); }
    const flail = (la > 0 && la < 0.5 ? 1 : 0) + bump(t, T.big[0], T.big[1] + 0.15) + (pre && t > T.toss[0] && t < T.toss[1] ? 0.35 : 0);
    if (flail > 0) for (const s of [0, 1]) { c.arms[s].rotation.set(-1.2 * flail + 0.3 * Math.sin(t * 15 + s), 0, (s === W.youIn ? 0.05 : 0.3 + 0.9 * flail) * c.sx[s]); c.elbow[s].rotation.x = -0.5 * flail; }
    if (pre && t > T.toss[0]) { c.legs[0].rotation.x = -0.3 * bump(t, T.big[0], T.big[1] + 0.1); c.legs[1].rotation.x = -0.15 * bump(t, T.big[0], T.big[1] + 0.1); }
    fc = la < 0.6 ? 'shocked' : t < T.toss[0] ? 'skeptic' : t < T.big[0] ? 'angry' : t < T.big[1] + 0.1 ? 'scream' : pre ? 'fury' : t < T.calm[0] ? 'nervous' : t < T.snug[0] ? 'sleepy' : t < 29.0 ? 'sleepy' : 'skeptic';
    closed = !pre && t > T.calm[0] && t < 29.0;
    look = !pre && t > 29.0 ? W.cam.position.clone() : pre ? W.frHead : null;
  }
  // the torso's tilt and the look, then down onto the surface
  pv.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.8, 1.0);
  face(c, fc, t, 0.2, { closed });
  settle(c, pv, surf, lift);
  W.yourLift = lift;
}

// ---- the friend ----
function poseFr(t) {
  const c = W.fr, pv = W.fP; rs(c); c.root.visible = true; pv.visible = true;
  if (t < T.enter[0] - 0.05) { pv.visible = false; c.root.visible = false; return; }
  let fc = 'happy', closed = false, look = null;
  if (t < T.leap[0]) {                                                   // walks in from the cave mouth
    const u = arc(t, T.enter[0], T.enter[1]), p = lp3(DOOR, STAND, easeInOut(u) * 0.2 + u * 0.8);
    pv.position.copy(p).add(v3(0, c.hipY * c.q, 0)); pv.quaternion.setFromAxisAngle(v3(0, 1, 0), yawTo(DOOR, STAND) * (1 - smooth(T.enter[1] - 0.2, T.leap[0], t)) + yawTo(STAND, v3(0, 0, ZF)) * smooth(T.enter[1] - 0.2, T.leap[0], t));
    c.root.position.set(0, -c.hipY * c.q, 0);
    const mv = u > 0 && u < 1; legs(c, (t - T.enter[0]) * 9.5, mv ? 0.5 : 0, t > T.enter[1] ? 0.25 * smooth(T.enter[1], T.leap[0], t) : 0);
    for (const s of [0, 1]) c.arms[s].rotation.set(mv ? Math.sin((t - T.enter[0]) * 9.5 + s * Math.PI) * 0.45 : -0.5 * smooth(T.enter[1], T.leap[0], t), 0, 0.12 * c.sx[s]);
    fc = t < T.enter[1] - 0.3 ? 'happy' : 'grin'; look = H(W.you);
  } else if (t < LAND) {                                                 // the leap: over you, turning to lie down mid-air
    const u = arc(t, T.leap[0], LAND), e = easeInOut(u);
    const qUp = new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), yawTo(STAND, v3(0, 0, ZF))), qLie = QLAY.clone();
    pv.quaternion.copy(qUp).slerp(qLie, smooth(0.15, 0.85, u));
    c.root.position.set(0, -c.hipY * c.q, 0);
    const top = FH + SH * (1 - W.spr.fr) + QH + W.lieD;
    const p0 = STAND.clone().add(v3(0, c.hipY * c.q, 0)), p1 = v3(HIPX + 0.15, top, ZF);
    pv.position.copy(lp3(p0, p1, e)); pv.position.z = lerp(p0.z, p1.z, smooth(0.0, 1.0, u * 0.6 + e * 0.4)); pv.position.y += 5.9 * Math.sin(Math.PI * u) ** 0.6;   // up first (clear of the bed's edge), then over you
    for (const s of [0, 1]) { c.arms[s].rotation.set(-2.9 * Math.sin(Math.PI * Math.min(1, u * 1.4)), 0, lerp(0.5, s === W.frNear ? 0.04 : 0.25, smooth(0.6, 0.95, u)) * c.sx[s]); }
    { const tk = Math.sin(Math.PI * Math.min(1, u * 1.15)); c.legs[0].rotation.x = -1.3 * tk; c.knee[0].rotation.x = 1.7 * tk; c.legs[1].rotation.x = -1.0 * tk; c.knee[1].rotation.x = 1.5 * tk; }   // knees tucked over you
    fc = 'laugh';
    pv.updateMatrixWorld(true); face(c, fc, t, 0.5); return;
  } else {                                                               // lying: tossing and turning; the snuggle
    const sn = smooth(T.snug[0], T.snug[1], t);
    let roll = tossRoll(t) * (1 - sn) + 0.85 * sn;
    lie(c, pv, HIPX + 0.15, lerp(ZF, ZF + 0.45, sn), roll);
    restArms(c, 0.25, W.frNear);
    const k = Math.abs(tossRoll(t));
    if (k > 0.05 && sn < 1) {
      for (const s of [0, 1]) { if (s === W.frNear) { c.arms[s].rotation.set(0, 0, 0.04 * c.sx[s]); continue; }   // the arm on your side stays tucked
        c.arms[s].rotation.set(-(0.6 + 0.6 * Math.abs(Math.sin(t * 7 + s * 2))) * k, 0, (0.15 + 0.25 * k) * c.sx[s]); c.elbow[s].rotation.x = -0.6 * k; }
      c.elbow[W.frNear].rotation.x = -0.1;
      c.legs[0].rotation.x = -0.28 * k * Math.max(0, Math.sin(t * 6)); c.knee[0].rotation.x = 0.5 * k * Math.max(0, Math.sin(t * 6));
      c.legs[1].rotation.x = -0.18 * k * Math.max(0, Math.sin(t * 6 + 2)); c.knee[1].rotation.x = 0.35 * k * Math.max(0, Math.sin(t * 6 + 2));
    }
    pv.updateMatrixWorld(true);
    if (sn > 0) {   // the near arm over your chest
      W.you.root.updateMatrixWorld(true);
      const ch = W.you.torso.getWorldPosition(v3()).add(v3(0.5, 0.55, -0.1));
      reach(c, W.frNear, ch, v3(0, 1, 0), sn);
    }
    const la = t - LAND;
    fc = la < 0.5 ? 'laugh' : t < T.big[0] ? 'grin' : t < T.big[1] + 0.2 ? 'hysterical' : t < T.toss[1] ? 'grin' : t < T.calm[0] ? 'sleepy' : t < T.calm[1] ? 'grin' : 'cute';
    closed = (t > T.toss[1] && t < T.calm[0]) || t > T.snug[1];
    const surf = FH + SH * (1 - W.spr.fr) + QH;
    const lift = (la > 0 && la < 0.35 ? 0.6 * Math.sin(Math.PI * la / 0.35) : 0) + 0.45 * Math.max(0, Math.sin((t - T.toss[0]) * Math.PI * 2 * 1.7)) * Math.abs(tossRoll(t)) / 1.2 * (sn < 1 ? 1 : 0) + (W.spr.pre ? 0 : 0.18 * Math.min(1, Math.abs(roll) * 2));   // the rolled shoulder over the next row of coils
    face(c, fc, t, 0.5, { closed });
    settle(c, pv, surf, lift);
    return;
  }
  pv.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.5, { closed });
}
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * c.q, 0)); };

// ---- the bugs ----
function bugsAt(t, tq) {
  W.bugs.forEach((b, i) => {
    const d = W.bugPath[i];
    b.visible = tq >= d.t0 && tq < d.t1; if (!b.visible) return;
    b.walk(t);
    const u = arc(t, d.t0, d.t0 + d.dur), p = lp3(d.a, d.b, u), dir = d.b.clone().sub(d.a);
    let pitch = 0, y = 0;
    if (d.climb && t > d.t0 + d.dur) {                                   // up the pad's side, onto the top, toward your arm
      const cu = arc(t, d.t0 + d.dur, d.t0 + d.dur + 0.5), tu = arc(t, d.t0 + d.dur + 0.5, d.t0 + d.dur + 1.4);
      const top = padY0(t) + padThick(t);
      p.copy(d.b); y = top * cu; pitch = -Math.PI / 2 * Math.sin(Math.PI * Math.min(1, cu * 1.0)) * (cu < 1 ? 1 : 0);
      if (cu >= 1) { p.lerp(d.c, easeOut(tu)); y = top; dir.copy(d.c).sub(d.b); }
      // flicked off when the frame jolts up
      const fa = t - T.flick - i * 0.04;
      if (fa > 0) { const v = v3(d.c.x * 0.3 + (R1(i) - 0.5) * 2, 0, Math.sign(d.c.z - W.yourBodyZ || 1) * 3.5), t1 = fa;
        p.addScaledVector(v, t1); y = Math.max(0, top + 6 * t1 - 0.5 * 34 * t1 * t1 + (top - padY0(T.flick) - padThick(T.flick)) * 0); pitch = t1 * 14; if (y <= 0.001) pitch = Math.PI; }
    } else if (t > d.t0 + d.dur && !d.climb) {                            // scuttles off again
      const ou = arc(t, T.raise[0] + 0.2, T.raise[0] + 2.6); p.copy(d.b).lerp(d.out, easeInOut(ou)); dir.copy(d.out).sub(d.b);
    }
    b.position.set(p.x, y, p.z); b.rotation.set(0, Math.atan2(dir.x, dir.z), 0); b.rotateX(pitch);
  });
}

// ---- the set at t ----
function setAt(t, tq) {
  const B = W.bed;
  grassAt(t, tq);
  B.setPad(onSprings(t) ? 0 : padThick(t), padY0(t));
  B.frame.position.y = frameY(t); B.frame.visible = tq >= T.raise[0];
  const sp = W.spr, showS = onSprings(tq);
  B.setSprings((i, cp) => {
    const wy = clamp(1 - (Math.abs(cp.x - HIPX - 0.1) - 3.0) / 0.9) * clamp(1 - (Math.abs(cp.z - W.yourBodyZ) - 2.0) / 0.5);   // the footprints cover the arms too
    const wf = clamp(1 - (Math.abs(cp.x - HIPX - 0.2) - 3.0) / 0.9) * clamp(1 - (Math.abs(cp.z - ZF) - 2.0) / 0.5);
    let c = sp.pre ? sp.rest : 0; c = lerp(c, sp.you, wy); if (wf > 0) c = Math.max(c, lerp(c, sp.fr, wf));
    c = lerp(0.82, c, sp.coils) ; if (t < T.coils[0]) c = 0.82;
    // the coils extend in a wave from the feet
    const ci = Math.floor(i / NZ), w0 = T.coils[0] + ci / NX * 0.35; c = lerp(0.82, c, smooth(w0, w0 + 0.12, t) + (t > T.coils[1] ? 1 : 0) * 0);
    const p0 = T.pocket[0] + (ci / NX) * 0.95 + (i % NZ) * 0.03, pk = tq >= p0 ? Math.max(0, Math.min(1.12, pop(t - p0, 0.12, 1.12))) : 0;
    return { c: clamp(c, -0.3, 0.85), p: Math.min(1, pk), show: showS, y: FH };
  });
  W.bed.pockets.scale.y = 1;
  bugsAt(t, tq);
  W.fire.update(t);
}

// ---- effects (pure in t) ----
function fx(t, tq) {
  const sl = [], dirt = [];
  const emit = (t0, t1, rate, fn, life = 4) => { const a = Math.max(t0, t - life), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) sl.push(s); } };
  // steam off the cooling towers (always)
  W.towers.forEach((tp, j) => emit(-12, T.end, 2.2, (t0, k) => ({ t0, pos: tp.clone().add(v3((R1(k + j * 50) - 0.5) * 18, 0, (R1(k + 7 + j * 50) - 0.5) * 18)), vel: v3(4, 14, 1), rise: 4, size: 26 + R1(k + 3) * 14, grow: 2.2, dur: 9, color: '#f3f1ee', alpha: 0.75 }), 9.5));
  // the grass sprouting: a few green flecks; the roll: dust off the floor
  emit(T.roll[0] + 0.3, T.roll[1], 16, (t0, k) => ({ t0, pos: v3(HIPX + (R1(k) - 0.5) * 6, 0.3, W.yourBodyZ + (R1(k + 1) - 0.5) * 2.4), vel: v3((R1(k + 2) - 0.5) * 3, 1.1, (R1(k + 3) - 0.5) * 3), size: 0.9, grow: 2.2, dur: 0.9, color: '#c9b08a', alpha: 0.35 }));
  // the wrap: a puff out from under the pad
  for (let j = 0; j < 20; j++) { const a = j / 20 * Math.PI * 2; sl.push({ t0: T.wrap[0] + 0.05, pos: v3(Math.cos(a) * BL * 0.52, 0.3, Math.sin(a) * BW * 0.52), vel: v3(Math.cos(a) * 3.5, 0.8, Math.sin(a) * 3.5), size: 1.1, grow: 2.2, dur: 0.9, color: '#cdb796', alpha: 0.45 }); }
  // the frame bursting up out of the ground: dust at the legs
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let j = 0; j < 6; j++) sl.push({ t0: T.raise[0] + 0.03, pos: v3(sx * (BL / 2 - 0.1), 0.3, sz * (BW / 2 - 0.1)), vel: v3((R1(j + sx * 3) - 0.5) * 4, 1.2 + R1(j) * 1.5, (R1(j + sz * 5) - 0.5) * 4), size: 1.2, grow: 2.4, dur: 1.0, color: '#b9a080', alpha: 0.5 });
  if (t > T.raise[0]) for (const sx of [-1, 1]) for (const sz of [-1, 1]) dirt.push({ t0: T.raise[0] + 0.02, at: v3(sx * (BL / 2 - 0.1), 0.1, sz * (BW / 2 - 0.1)), n: 10, speed: 2.5, up: 6, size: 0.9, ring: false });
  // the flattened grass pad replaced: a puff at the swap
  for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2; sl.push({ t0: T.swap, pos: v3(Math.cos(a) * BL * 0.5, FH + 0.4, Math.sin(a) * BW * 0.5), vel: v3(Math.cos(a) * 2.5, 0.8, Math.sin(a) * 2.5), size: 1.0, grow: 2.3, dur: 0.8, color: '#e2d3b8', alpha: 0.42 }); }
  // the landing: dust off the bed, the bounce
  for (let j = 0; j < 22; j++) { const a = j / 22 * Math.PI * 2; sl.push({ t0: LAND, pos: v3(HIPX + Math.cos(a) * 3.6, FH + SH + QH + 0.2, ZF + Math.sin(a) * 2), vel: v3(Math.cos(a) * 5, 1.4, Math.sin(a) * 4), size: 1.3, grow: 2.3, dur: 1.0, color: '#dcc9a8', alpha: 0.5 }); }
  // the big toss: a puff
  for (let j = 0; j < 12; j++) { const a = j / 12 * Math.PI * 2; sl.push({ t0: T.big[0] + 0.12, pos: v3(HIPX + Math.cos(a) * 3, FH + SH + QH + 0.2, Math.sin(a) * 2.6), vel: v3(Math.cos(a) * 3, 1.0, Math.sin(a) * 3), size: 1.0, grow: 2.2, dur: 0.8, color: '#dccbb0', alpha: 0.4 }); }
  // the pockets: a little lint puff as each one closes
  if (t > T.pocket[0]) W.bed.cells.forEach((cp, i) => { const ci = Math.floor(i / NZ), p0 = T.pocket[0] + (ci / NX) * 0.95 + (i % NZ) * 0.03; if (i % 2) return; sl.push({ t0: p0 + 0.05, pos: v3(cp.x, FH + SH * 0.6, cp.z + (cp.z > 0 ? 0.4 : -0.4)), vel: v3(0, 0.6, cp.z > 0 ? 1 : -1), size: 0.5, grow: 2, dur: 0.6, color: '#f5efe2', alpha: 0.4 }); });
  // the campfire's smoke
  emit(-6, T.end, 3, (t0, k) => ({ t0, pos: W.firePos.clone().add(v3((R1(k) - 0.5) * 0.6, 1.4, (R1(k + 1) - 0.5) * 0.6)), vel: v3(0.2, 1.6, 0.1), rise: 1.1, size: 0.9, grow: 3, dur: 4, color: '#8a8580', alpha: 0.28 }), 4.5);
  W.smoke.set(t, sl); W.dirt.set(t, dirt, 40);
  void tq;
}

// ---- the VFX layer: the landing's impact frame and shockwave, the speed lines, the dust motes ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60), at = v3(HIPX, FH + SH + QH + 0.6, ZF);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, at, cam); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); K.setImpactTargetWorldPos(W.impact, p, cam); } };
  sw(LAND, 0.45, 0.03, at); sw(T.big[0] + 0.12, 0.35, 0.018, v3(HIPX, FH + SH + QH, 0)); sw(T.raise[0] + 0.05, 0.35, 0.012, v3(0, 0.5, 0));
  im.uChroma.value = 0;
  const afx = { focus: 0, streak: 0, impact: 0 };
  if (t > T.leap[0] && t < LAND) Object.assign(afx, { streak: 0.45, angle: -0.5, streakColor: 'rgba(255,255,255,0.32)' });
  if (t > LAND && t < LAND + 0.45) Object.assign(afx, { focus: 0.7 * (1 - (t - LAND) / 0.45), color: 'rgba(255,240,215,0.5)', cx: 0.5, cy: 0.5, inner: 0.55 });
  if (t > T.big[0] && t < T.big[1] + 0.1) Object.assign(afx, { focus: 0.6 * bump(t, T.big[0], T.big[1] + 0.1), color: 'rgba(255,255,255,0.42)', cx: 0.5, cy: 0.5, inner: 0.58 });
  if (t > T.spring && t < T.spring + 0.35) Object.assign(afx, { focus: 0.35 * (1 - (t - T.spring) / 0.35), color: 'rgba(255,255,255,0.35)', cx: 0.5, cy: 0.45, inner: 0.62 });
  W.afx.set(t, afx);
  W.motes.material.uniforms.uT.value = t;
}

// ---- shots (9:16; the vertical first) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const top = 0;
  add('floor', 0, (u) => ({ pos: v3(-6.8 + u * 0.6, 6.6 - u * 0.4, 6.8 - u * 0.4), look: v3(0.4, 0.9, -0.8), fov: 56 }));
  add('roll', 4.9, (u) => ({ pos: v3(-10.5 + u * 0.6, 11.0, 9.0), look: v3(0, 0.3, 0.2), fov: 56 }));
  add('genius', T.genius[0], (u) => ({ pos: v3(-8.6 + u * 0.3, 7.0, 7.2), look: v3(0, 1.0, 0), fov: 54 }));
  add('bugs', T.genius[1], (u) => ({ pos: v3(2.6 - u * 0.4, 0.95 + u * 0.15, 6.6), look: v3(1.1, 1.1, 0), fov: 54 }));
  add('raise', 10.4, (u) => ({ pos: v3(-8.8 + u * 0.4, 4.6 + u * 0.5, 9.6 - u * 0.3), look: v3(0, 2.6, 0), fov: 56 }));
  add('flat', 11.9, (u) => ({ pos: v3(-8.6 + u * 0.5, 10.2, 9.8 - u * 0.5), look: v3(0.6, 4.0, 0), fov: 58 }));
  add('ass', T.sit[0] - 0.08, (u) => ({ pos: v3(-4.8 + u * 0.2, 5.6, 7.2), look: v3(-0.6, 4.3, 0.2), fov: 54 }));
  add('springs', T.swap, (u) => ({ pos: v3(-9.0 + u * 0.4, 10.4, 10.6 - u * 0.3), look: v3(0.6, 4.6, 0), fov: 58 }));
  add('better', T.better[0], (u) => ({ pos: v3(-9.5 + u * 0.3, 7.2, 9.2), look: v3(0, 4.0, 0), fov: 52 }));
  add('mouth', T.better[1], (u) => ({ pos: v3(-6.6 + u * 0.4, 8.6, -10.2), look: v3(2.8, 6.2, 14), fov: 66 }));
  add('toss', 21.95, (u) => ({ pos: v3(-8.2 + u * 0.6, 9.6, 9.2 - u * 0.4), look: v3(0, 4.8, -0.2), fov: 56 }));
  add('pockets', T.pocket[0] - 0.4, (u) => ({ pos: v3(-9.4 + u * 0.5, 9.4, 11.2 - u * 0.3), look: v3(0.8, 4.2, -0.2), fov: 58 }));
  add('snug', T.snug[0] - 0.05, (u) => ({ pos: v3(-3.2 + u * 0.3, 16.5 - u * 1.2, -0.15), look: v3(0.3, 4.6, -0.15), fov: 52, roll: Math.PI / 2 }));
  void top;
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.genius[0] && t < T.genius[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.bed.pad], keepSat: 1.35 });
  if (t >= T.better[0] && t < T.better[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.bed.springs], keepSat: 1.4 });
  return cm.set({ mono: 0 });
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.cam.position.copy(sh.pos);
  W.spr = springsAt(t);
  W.yourBodyZ = t < T.scoot[0] ? ZY0 : yourZ(t);
  setAt(t, tq);
  poseFr(t); W.frHead = W.fr.root.visible ? H(W.fr) : v3(0, 7, 6); poseYou(t); poseFr(t);       // the friend's snuggle reaches for your pose; your look follows his head
  W.scene.updateMatrixWorld(true);
  fx(t, tq);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const flash = tq >= LAND && tq < LAND + 0.06 ? 0.12 : 0;
  applyEnv(ctx, ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam);
  colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(LAND, 0.35, 0.7), sk(T.big[0] + 0.1, 0.3, 0.45), sk(T.raise[0] + 0.05, 0.25, 0.3));
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; Lk.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: Lk }; }
  frame(ctx, t, sh, { steady: false, shake: 0, flash, flashColor: '#fff4e0', shadowSpan: sh.name === 'mouth' ? 45 : 30, capT: t });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep825', { look: 'pro', avatars: [YOU, FR] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.1; camera.updateProjectionMatrix();
  W.cam = new THREE.Object3D();
  // the reference's captions: sentence case, white, a thin black outline, a little below the middle
  Object.assign(ctx.cap.style, { fontSize: '74px', top: '1130px', webkitTextStroke: '9px #000', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.45)', letterSpacing: '-0.5px', fontWeight: '900' });
  await loadAlti(['neutral', 'happy', 'smug', 'sleepy', 'pain', 'sad', 'grin', 'surprised', 'nervous', 'skeptic', 'angry', 'laugh', 'shocked', 'scream', 'fury', 'suspicious', 'hysterical', 'cute', 'blink']);
  await loadSet825();
  const cv = cave(scene); W.towers = cv.towers;
  if (Q.get('noshell')) cv.shell.visible = false;
  if (Q.get('noarch')) cv.arch.visible = false;
  W.bed = bed(); scene.add(W.bed);
  // the campfire: a real flame and its warm light
  W.firePos = cv.campfire.position.clone();
  W.fire = flame(scene, { pos: W.firePos.clone().add(v3(0, 0.35, 0)), size: 1.1, intensity: 60, seed: 3 });
  // the cast
  U.skinGlow = 0.12;
  const mk = (av, skin, q, parent) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; parent.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); c.m = measure(c); return c; };
  W.yP = new THREE.Group(); scene.add(W.yP); W.fP = new THREE.Group(); scene.add(W.fP);
  W.you = mk(YOU, '#e9b88c', QS, W.yP);
  W.fr = mk(FR, '#e2ac80', QT, W.fP);
  U.skinGlow = 0.1;
  for (const ch of [W.you, W.fr]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  // how deep his back sits below the hip pivot when lying (for the leap's landing point)
  { const c = W.fr; rs(c); lie(c, W.fP, 0, 0, 0); settle(c, W.fP, 0); W.lieD = W.fP.position.y; }
  // which of his arms is nearer to you (+z when lying)
  { const c = W.fr; rs(c); lie(c, W.fP, 0, 0, 0); W.fP.updateMatrixWorld(true); W.frNear = c.arms[0].getWorldPosition(v3()).z > c.arms[1].getWorldPosition(v3()).z ? 0 : 1; }
  { const c = W.you; rs(c); lie(c, W.yP, 0, 0, 0); W.yP.updateMatrixWorld(true); W.youIn = c.arms[0].getWorldPosition(v3()).z < c.arms[1].getWorldPosition(v3()).z ? 0 : 1; }
  W.frHead = v3(0, 7, 6);
  // the bugs: stag beetles crawling in from the dark; two climb the pad toward your arm
  W.bugs = []; W.bugPath = [];
  const BUG = [
    { a: v3(-3.8, 0, 9.5), b: v3(-1.2, 0, 4.35), c: v3(0.4, 0, 2.2), climb: true, t0: 8.45, dur: 1.0 },
    { a: v3(4.5, 0, 10), b: v3(1.8, 0, 4.35), c: v3(1.6, 0, 2.3), climb: true, t0: 8.6, dur: 1.05 },
    { a: v3(-7, 0, 6), b: v3(-4.7, 0, 4.7), out: v3(-12, 0, 9), t0: 8.5, dur: 1.2 },
    { a: v3(7.5, 0, 5), b: v3(4.8, 0, 4.6), out: v3(13, 0, 7), t0: 8.7, dur: 1.2 },
    { a: v3(0.5, 0, 11), b: v3(0.2, 0, 5.0), out: v3(-3, 0, 14), t0: 8.9, dur: 1.1 },
    { a: v3(2.5, 0, 9), b: v3(3.0, 0, 5.2), out: v3(8, 0, 13), t0: 9.2, dur: 1.0 },
  ];
  BUG.forEach((d, i) => { const b = beetle(i + 1); scene.add(b); W.bugs.push(b); W.bugPath.push({ ...d, t1: d.climb ? 12.0 : 13.2 }); });
  W.bugLook = v3(1.0, 1.2, 3.0);
  console.warn('ep825 beetle anim', W.bugs[0].hasAnim, JSON.stringify(W.bugs[0].clipNames));
  // effects
  W.smoke = smoke(scene, 520);
  W.dirt = splashes(scene, 200, 1, { color: '#6e5440', emissive: '#000000', ei: 0, rough: 1, chunks: true });
  // the sun shaft through the mouth + dust motes drifting in it (pure in t)
  { const sd = ENV.sunDir.clone().normalize(), to = v3(0, 0, 1), from = to.clone().addScaledVector(sd, 26);
    W.shaft = shaft(scene, { from, to, top: 7, bottom: 9.5, amount: 0.07, color: '#ffe8c4' });
    const n = 520, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = R1(i), p = to.clone().addScaledVector(sd, u * 24); pos[i * 3] = p.x + (R1(i + 7) - 0.5) * 12; pos[i * 3 + 1] = p.y + (R1(i + 13) - 0.5) * 6 + 1.5; pos[i * 3 + 2] = p.z + (R1(i + 19) - 0.5) * 8; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.3 + s) * 0.7; p.y += sin(uT * 0.5 + s * 1.3) * 0.5 + 0.12 * uT * fract(s); p.z += cos(uT * 0.35 + s) * 0.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(110.0 / -mv.z, 1.0, 3.5); vA = 0.55 + 0.45 * sin(uT * 1.7 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.92, 0.78) * 1.2, a * 0.32 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); }
  // a warm key on the bed from the campfire side, a cool rim from the mouth
  { const key = new THREE.PointLight('#ffc89a', 30, 40, 1.6); key.position.set(-9, 9, 6); key.castShadow = false; scene.add(key);
    const rim = new THREE.DirectionalLight('#cfe0ff', 0.55); rim.position.set(20, 25, -40); scene.add(rim, rim.target);
    const fill = new THREE.DirectionalLight('#ffe4c4', 0.18); fill.position.set(-20, 10, 40); scene.add(fill, fill.target); }
  // the sky: the Ponlai noon plate through the mouth; the ponlook finish
  installPonlai(ctx, { fog: { density: 0.02, falloff: 0.03, base: 0 }, key: 0.2, strength: 0.4, minEx: 0.85, maxEx: 1.3, local: 0.22 }); W.pl = ctx.ponlai;
  try { const tx = await loadPlate('/web/assets/ponlai/heart_aft.jpg'); W.skyPlate = W.pl.plate(tx, { radius: 2600, arc: 140, elev0: 0, elev1: 62, horizonV: 0.64, yaw: Number(Q.get('plateyaw') ?? 0) }); } catch { /* none */ }
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  // no motion blur anywhere: the sub-frames only anti-alias (no see-through doubles)
  if (ctx.pro) ctx.pro.shutter = 0;
  W.cm = installColorMono(ctx);
  W.cm.keep(W.bed.pad); W.cm.keep(W.bed.springs);
  W.afx = installActionFX(ctx);
  window.__ep825 = { W, THREE, ctx, T };
  // the clipping probe (tools/ep825/clipcheck.js): poses frame t without drawing and measures (1) how far any vertex of either body
  // sits below the surface under it (floor, grass, pad, tiles; negative = into it) and (2) vertices of one body inside a part of the other
  window.__clip825 = (t) => {
    const tq = Math.ceil(t * 60 - 1e-3) / 60, sh = shotAt(W.shots, t); W.cam.position.copy(sh.pos);
    W.spr = springsAt(t); W.yourBodyZ = t < T.scoot[0] ? ZY0 : yourZ(t); setAt(t, tq);
    poseFr(t); W.frHead = W.fr.root.visible ? H(W.fr) : v3(0, 7, 6); poseYou(t); poseFr(t); W.scene.updateMatrixWorld(true);
    const B = W.bed, onS = onSprings(t), padTop = padY0(t) + padThick(t);
    const surf = (x, z) => { if (Math.abs(x) > BL / 2 || Math.abs(z) > BW / 2) return t >= T.raise[0] + 0.6 ? -1e9 : 0;   // off the bed (in the air above the floor once it is raised)
      if (!onS) return t < T.wrap[0] ? 0 : padTop; const i = clamp(Math.floor((x + BL / 2) / (BL / NX)), 0, NX - 1), k = clamp(Math.floor((z + BW / 2) / (BW / NZ)), 0, NZ - 1);
      B.springs.getMatrixAt(i * NZ + k, _m4); const e = _m4.elements; return e[13] + e[5] * SH * 0 + (e[5] > 0 ? e[5] : 0) + QH; };
    const meshes = (c) => { const L = []; c.root.traverse((o) => { if (o.isMesh && o.visible) L.push(o); }); return L; };
    const part = (c, m) => { for (let o = m; o; o = o.parent) { if (o === c.arms[0]) return 'arm0'; if (o === c.arms[1]) return 'arm1'; if (o === c.legs[0]) return 'leg0'; if (o === c.legs[1]) return 'leg1'; if (o === c.head) return 'head'; if (o === c.torso) return 'torso'; } return 'other'; };
    const v = v3(); let low = { d: 1e9, who: '' };
    const res = { t: +t.toFixed(3), shot: sh.name };
    for (const [nm, c] of [['you', W.you], ['fr', W.fr]]) { if (!c.root.visible || !W[nm === 'you' ? 'yP' : 'fP'].visible) continue;
      for (const m of meshes(c)) { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 2) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); const d = v.y - surf(v.x, v.z); if (d < low.d) low = { d, who: nm + ':' + part(c, m) }; } } }
    res.low = +low.d.toFixed(3); res.lowWho = low.who;
    // body vs body
    if (W.fr.root.visible && W.fP.visible) {
      const obbs = []; for (const m of meshes(W.fr)) { m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox.clone(); const c = bb.getCenter(v3()), hs = bb.getSize(v3()).multiplyScalar(0.47); obbs.push({ m, c, hs, inv: m.matrixWorld.clone().invert(), name: part(W.fr, m) }); }
      let hit = 0, deep = 0, pair = '';
      for (const m of meshes(W.you)) { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 2) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld);
        for (const o of obbs) { const l = v.clone().applyMatrix4(o.inv).sub(o.c); const dx = o.hs.x - Math.abs(l.x), dy = o.hs.y - Math.abs(l.y), dz = o.hs.z - Math.abs(l.z);
          if (dx > 0 && dy > 0 && dz > 0) { hit++; const dd = Math.min(dx, dy, dz) * o.m.matrixWorld.getMaxScaleOnAxis(); if (dd > deep) { deep = dd; pair = 'you.' + part(W.you, m) + ' in fr.' + o.name; } } } } }
      res.hit = hit; res.deep = +deep.toFixed(3); res.pair = pair;
    }
    return res;
  };
  console.warn('ep825 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ lieD: +W.lieD.toFixed(2), frNear: W.frNear, hipY: W.you.hipY }));
  void BL; void BW; void MT; void SH; void QH; void easeOut;
  return expose(ctx, renderAt, 23.1, T);
}
