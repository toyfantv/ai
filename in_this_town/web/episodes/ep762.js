// UNH-003 "In the Event of a Pop Quiz" (an original in the RelatableDZack style), ~61 s, 9:16. The narrator (Antoni,
// episodes/ep762_in_the_event_of_a_pop_quiz.json) reads the school bus's safety briefing as if it were a flight: masks drop for a
// pop quiz, the substitute is an alligator, one of the exits is a horse, the dodo driver takes off, turbulence is fractions, you
// look out of the window so you are now flying the bus, you land it on the cafeteria roof of a school that is sailing away, and
// first period is a pop quiz (the masks drop again: the last frame matches the first).
// One world: the bus follows an authored path (street, climb, cruise, roll and loop, the dive to the island); its cabin is a
// child-scale interior that rides with it, so the windows show the real outside. Timings come from the narration's word times
// (build/ep762/timeline.json), looked up by word, so a re-voice moves the picture. Every frame is a pure function of t.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY, mixP } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { smoke } from '../engine/inventcar.js';
import { loadPlate } from '../engine/nightglass.js';
import { loadVillagers, makeVillager, talkEnvelope, blinkEyes, sitAt } from '../engine/acnh.js';
import * as K from '../engine/vfxkit/index.js';
import { popSets, skyDome, CAB, CAFE, oxyMask, maskSwing, quizSheet, cushion, pilotCap, aviators, exitBadge, fruitSlice } from '../engine/popquiz762.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const LEAD = 'farm_trend_y2k_girl';
const VILS = ['dodo', 'alfonso', 'colton', 'queenie', 'tangy', 'rolf', 'gulliver', 'raymond', 'ankha', 'sprocket'];
// the sun: the Ponlai clear-day plates turned so their sun sits front-left of the bus (yaw 0 = the bus's heading, -z)
const SUN_YAW = THREE.MathUtils.degToRad(+(Q.get('sunyaw') || 310)), SUN_EL = THREE.MathUtils.degToRad(23);
const PLATE_OFF = +(Q.get('plateoff') || 227);   // plates at yaw -i*60 + off: their sun lands at 83 + off degrees
const SUNDIR = v3(Math.sin(SUN_YAW) * Math.cos(SUN_EL), Math.sin(SUN_EL), -Math.cos(SUN_YAW) * Math.cos(SUN_EL));
const ENV0 = { ...DAY, ...P({ top: '#4f8fd8', horizon: '#d6e8f4', haze: '#cddff0', sunColor: '#fff0d8', hemiSky: '#d8ebff', hemiGround: '#9a9a80' }),
  sunDir: SUNDIR, sunI: 3.1, sunDisc: 0, hemiI: 1.0, amb: 0.2, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.14, contrast: 1.03,
  clarity: 0.3, bounce: 0.4, fogNear: 900, fogFar: 7000, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENV_STORM = { ...ENV0, ...P({ top: '#3a4352', horizon: '#76808e', haze: '#6c7684', sunColor: '#d6dcff', hemiSky: '#8a98b0', hemiGround: '#4a4a50' }),
  sunI: 0.8, hemiI: 0.8, amb: 0.26, exposure: 1.06, fogNear: 300, fogFar: 2600 };

// ---- helpers (ep751) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const xs = (x, y, z) => v3(x * (W.sx ?? 1), y, z);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, side, T, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * QS, b = c.J.fa * QS, S0 = arm.getWorldPosition(v3());
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  return { legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS, foot: c.hipY * QS - (c.J.thigh + c.J.shin) * QS };
}
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph);
  const a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  const a = Math.abs(a0), k = k0;
  const hip = m.foot + m.thigh * Math.cos(a) + m.shin * Math.cos(k - a);
  c.hips.position.y = (hip + Math.abs(Math.cos(ph)) * amp * 0.12) / QS;
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.08 * (W.sx ?? 1)); }); c.elbow.forEach((e) => e.rotation.set(-0.15, 0, 0)); }
const into = (o, parent) => { if (o.parent !== parent) parent.add(o); };
const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };

// ---- the timeline: word times from the narration ----
let T = {};
function wordT(word, n = 1) { let k = 0; for (const c of ctx.TL.captions) if (c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase() && ++k === n) return c.start; throw new Error('no word ' + word + ' ' + n); }
function timeline() {
  const L = (i) => ctx.TL.lines[i];
  T = {
    pop1: wordT('pop', 1), masks: wordT('masks'), drop: wordT('drop'),
    s1: L(1).start, mask: wordT('mask'), sub1: wordT('substitute', 1),
    s2: L(2).start, alli: wordT('alligator'), hell: wordT("He'll"), minute: wordT('minute'),
    s3: L(3).start, exits: wordT('exits'), front: wordT('front'), back: wordT('back'), horse1: wordT('horse', 1),
    s4: L(4).start, cushion: wordT('cushion'), flot: wordT('flotation'), hat1: wordT('hat', 1), vote: wordT('vote'),
    s5: L(5).start, dodo1: wordT('dodo', 1), pilots: wordT("pilot's"), hat2: wordT('hat', 2),
    s6: L(6).start, now1: wordT('now', 1), take: wordT('take', 1), off: wordT('off'), e6: L(6).end,
    s7: L(7).start, upright: wordT('upright'),
    s8: L(8).start, turb: wordT('turbulence'), fractions: wordT('fractions'),
    s9: L(9).start, window: wordT('window'),
    s10: L(10).start, looked: wordT('looked'), driver: wordT('driver', 2),
    s11: L(11).start, dodo2: wordT('dodo', 2), badly: wordT('badly'),
    s12: L(12).start, descent: wordT('descent'), cafeteria: wordT('cafeteria'), e12: L(12).end,
    s13: L(13).start, complete: wordT('complete'), stop: wordT('stop'),
    s14: L(14).start, belongings: wordT('belongings'), horse2: wordT('horse', 2),
    s15: L(15).start, riding: wordT('riding'), n740: wordT('740'),
    s16: L(16).start, period: wordT('period'), pop2: wordT('pop', 2), quiz2: wordT('quiz', 2), end: ctx.dur,
  };
  T.fold = [T.now1 + 0.05, T.off + 0.1];      // the wheels fold up
  T.lift = T.off + 0.2;                        // wheels up: it lifts off
  T.cruise = T.lift + 3.6;                     // level at the top of the climb
  T.climb = T.e6 + 0.04;                       // the silent climb shot
  T.ecl = T.lift + 1.0;                        // it crosses the sun: the eclipse impact frame
  T.ring = T.ecl + 0.18;                       // the shockwave through the treetops
  T.shock = T.ecl + 0.45;
  T.storm = [T.s8 - 0.15, T.s9 - 0.1];         // the fruit storm
  T.stormOut = T.fractions - 0.55;
  T.tele = T.s10 - 0.1;                        // the teleport cut
  T.roll = [T.s11 + 0.15, T.s11 + 1.1];        // the barrel roll, then the loop
  T.loop = [T.roll[1], T.roll[1] + 1.3];
  T.rollIn = T.badly + 0.35;
  T.dive = T.e12 + 0.02;                       // CLIMAX: the dive inside the dome
  T.fr0 = T.dive + 1.25; T.fr1 = T.fr0 + 0.5;  // the frozen half second
  T.touch = T.fr1;                             // touchdown
  T.trays = T.touch + 0.6;
  T.sail = T.s13;
  T.helm = T.complete - 0.42;
  T.stopI = T.stop + 0.35;                     // the island stops
  T.ladder = T.s14;
  T.horseL = T.horse2 - 0.25;
  T.door = T.s15;
  T.cafe = T.s16;
  T.maskEnd = T.end;                           // the cafeteria masks drop so the last frame matches frame 0
}

// ---- the bus's path (world, or island-local after the descent starts) ----
const V0 = 20, Z0 = 70, YC = 300, VC = 178, BUSFLOOR = 2.5;
const pad = () => v3(CAFE.c.x, W.N.roofY, CAFE.c.z);      // island-local: the landing circle
const Rx = (a) => new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), a);
const Rz = (a) => new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), a);
function climbAt(s) {   // s = t - T.lift
  const u = clamp(s / 3.6), y = YC * u * u * (3 - 2 * u), z = -V0 * s - 22 * s * s;
  return { y, z };
}
function cruiseZ(t) { const c = climbAt(3.6); return c.z + (W.zLift ?? 0) - VC * (t - T.cruise); }
// the bus's world time: frozen for the half second above the roof
const tw = (t) => (t < T.fr0 ? t : t < T.fr1 ? T.fr0 : t - (T.fr1 - T.fr0));
function islandX(t) { const a = 20 / (T.stopI - T.s12); return t < T.stopI ? -0.5 * a * Math.pow(T.stopI - t, 2) : 0; }
const ISL = v3(0, -0.6, -4000);
function islandAt(t) { return v3(ISL.x + islandX(t), ISL.y, ISL.z); }
const islandSpeed = (t) => (t < T.stopI ? 20 * (T.stopI - t) / (T.stopI - T.s12) : 0);
function bez(a, b, c, d, u) { const k = 1 - u; return a.clone().multiplyScalar(k * k * k).addScaledVector(b, 3 * k * k * u).addScaledVector(c, 3 * k * u * u).addScaledVector(d, u * u * u); }
function busAt(t0) {
  const t = tw(t0);
  if (t < T.lift) {          // the street
    const z = Z0 - V0 * t;
    return { p: v3(0, 0.05 * Math.sin(t * 13) * (1 - smooth(T.fold[0], T.lift, t)), z), q: Rx(0.006 * Math.sin(t * 7.3)), island: false };
  }
  if (t < T.cruise) {        // the climb
    const s = t - T.lift, c = climbAt(s), c2 = climbAt(s + 0.02), zl = Z0 - V0 * T.lift;
    const pitch = Math.atan2(c2.y - c.y, -(c2.z - c.z)) * 0.85;
    return { p: v3(0, c.y, zl + c.z), q: Rx(pitch), island: false };
  }
  if (t < T.s12) {           // the cruise, the turbulence, the barrel roll and the loop
    const zl = Z0 - V0 * T.lift + climbAt(3.6).z;
    let z, y = YC, pitch = 0, roll = 0;
    const R0 = VC * (T.loop[1] - T.loop[0]) / (2 * Math.PI);
    if (t < T.loop[0]) z = zl - VC * (t - T.cruise);
    else if (t < T.loop[1]) { const a = 2 * Math.PI * (t - T.loop[0]) / (T.loop[1] - T.loop[0]); z = zl - VC * (T.loop[0] - T.cruise) - R0 * Math.sin(a); y = YC + R0 * (1 - Math.cos(a)); pitch = a; }
    else z = zl - VC * (T.loop[0] - T.cruise) - VC * (t - T.loop[1]);
    if (t > T.roll[0] && t < T.roll[1]) roll = 2 * Math.PI * easeInOut((t - T.roll[0]) / (T.roll[1] - T.roll[0]));
    // turbulence: the bus judders
    const tb = smooth(T.storm[0], T.storm[0] + 0.4, t) * (1 - smooth(T.storm[1] - 0.4, T.storm[1], t));
    roll += tb * (0.05 * noise1(t * 9) + 0.03 * noise1(t * 17 + 3)); pitch += tb * 0.035 * noise1(t * 11 + 7); y += tb * 2.2 * noise1(t * 6 + 1);
    return { p: v3(0, y, z), q: Rx(pitch).multiply(Rz(roll)), island: false };
  }
  // the descent: island-local, to the cafeteria roof (heading -z), the half-second hold 1 m above it, touchdown, parked
  const P = pad(), A = P.clone().add(v3(0, 3.4, 0));
  if (t < T.fr0) {
    const P0 = P.clone().add(v3(0, 235, 640)), P1 = P0.clone().add(v3(0, -8, -260)), P2 = A.clone().add(v3(0, 80, 70));
    const x = clamp((t - T.s12) / (T.fr0 - T.s12)), u = 0.55 * x + 0.45 * x * x * x;
    const p = bez(P0, P1, P2, A, u), p2 = bez(P0, P1, P2, A, Math.min(1, u + 0.01)).sub(p);
    const pitch = Math.atan2(p2.y, -p2.z) * (1 - smooth(T.fr0 - 0.5, T.fr0, t));
    return { p, q: Rx(pitch), island: true };
  }
  const s = t - T.fr0, drop = clamp(s / 0.07);
  const y = lerp(3.4, 0, drop * drop) + (s > 0.07 ? 0.55 * Math.exp(-(s - 0.07) * 5) * Math.abs(Math.sin((s - 0.07) * 15)) : 0);
  return { p: P.clone().add(v3(0, y, 0)), q: Rx(s > 0.07 ? 0.03 * Math.exp(-(s - 0.07) * 4) * Math.sin((s - 0.07) * 13) : 0), island: true };
}
function setWorld(t) {
  const N = W.N, isl = islandAt(tw(t)), b = busAt(t);
  N.island.position.copy(isl);
  const p = b.island ? b.p.clone().add(isl) : b.p;
  N.busX.position.copy(p); N.busX.quaternion.copy(b.q);
  N.busX.fold(t < T.dive - 1.2 ? smooth(T.fold[0], T.fold[1], t) : 1 - smooth(T.dive - 1.2, T.dive - 0.2, t));
  N.cabin.position.copy(p).add(v3(0, BUSFLOOR, 0).applyQuaternion(b.q)); N.cabin.quaternion.copy(b.q);
  W.scene.updateMatrixWorld(true);
  W.busP = p; W.busQ = b.q;
}
// cabin-local -> world
const cw = (x, y, z) => W.N.cabin.localToWorld(v3(x, y, z));
const cup = () => v3(0, 1, 0).applyQuaternion(W.N.cabin.quaternion);
const iw = (x, y, z) => W.N.island.localToWorld(v3(x, y, z));

// ---- the seats ----
const SE = () => CAB.seats;
const BUS_SEAT = { lead: ['LA', 0], alfonso: ['RA', 0], tangy: ['LW', 1], queenie: ['RW', 1], rolf: ['LA', 2], colton: ['C', 4] };
function busSeat(who) { const [k, r] = BUS_SEAT[who]; if (k === 'C') return v3(0, 0, CAB.benchZ); return v3(SE()[k], 0, CAB.rows[r]); }
function cafeSeat(who) { const N = W.N; const m = { lead: ['LA', 0], alfonso: ['RA', 0], tangy: ['LW', 1], queenie: ['RW', 1], rolf: ['LA', 2], colton: ['RA', 3], raymond: ['XL', 1], ankha: ['XR', 0], sprocket: ['XR', 2] }[who];
  const x = m[0] === 'XL' ? -21.5 : m[0] === 'XR' ? 17.5 : N.cafeSeats[m[0]]; return v3(x, 0, N.cafeRows[m[1]] + 0.5); }

// the seated avatar (cabin or cafeteria; facing -z, yaw PI): thighs level on the seat, shins down, hands in the lap
function sitAv(c, seat, t, o = {}) {
  const front = seat.z - CAB.seatD / 2 - 0.15, hipZ = front + c.m.thigh;
  place(c, v3(seat.x + (o.dx || 0), o.dy || 0, hipZ + (o.dz || 0)), Math.PI + (o.yaw || 0));   // dy lifts the whole figure (the legs hang off the root)
  c.hips.position.y = (o.seatY ?? CAB.seatTop) / QS + 0.46;
  c.legs.forEach((l, i) => { l.rotation.x = -1.5 + (i ? 0.04 : -0.04); c.knee[i].rotation.x = 1.5; });
  const br = Math.sin(t * 1.9 + (o.ph || 0)) * 0.012;
  c.torso.rotation.x = -(o.lean ?? 0.05) + br;
  c.arms[0].quaternion.setFromEuler(new THREE.Euler(-0.42, 0, -0.06 * (W.sx ?? 1))); c.arms[1].quaternion.setFromEuler(new THREE.Euler(-0.42, 0, 0.06 * (W.sx ?? 1))); c.elbow[0].rotation.set(-0.75, 0, 0); c.elbow[1].rotation.set(-0.75, 0, 0);
}
// a villager seated (facing -z)
// o.back: the seat back's front face, behind seat.z (a bench's by default; null for a chair): the villager's measured
// seated depth (sitBack: tail / back behind the root, turned by the yaw) is kept 0.06 in front of it (no clipping)
function sitV(v, seat, t, o = {}) {
  let dz = o.dz ?? 0.25;
  if (o.back !== null && v.sitBack != null) { const y = o.yaw || 0, eb = v.sitBack * Math.abs(Math.cos(y)) + 0.95 * Math.abs(Math.sin(y));
    dz = Math.min(dz, (o.back ?? CAB.seatD / 2 + 0.15 - 0.275) - 0.06 - eb); }
  v.root.position.set(seat.x, sitAt(v, o.seatY ?? CAB.seatTop) + (o.dy || 0), seat.z + dz); v.root.rotation.set(0, Math.PI + (o.yaw || 0), 0);
  v.body('sit', t + (o.ph || 0));
}
const bone = (v, n) => v.bones[n] || (v.bones[n] = v.model.getObjectByName(n));
function armUp(v, side, k, spread = 0.3) {   // a villager raises an arm (side 'L' / 'R'), k 0..1
  // the upper arm is skinned to Arm_1_X_Sub, a sibling of Arm_1_X: turn the clavicle (the parent of both) or nothing shows
  const a = (W.armBone !== 'arm' && bone(v, 'Clavicle_' + side)) || bone(v, 'Arm_1_' + side); if (!a) return;
  const s = side === 'L' ? 1 : -1, ax = W.armAxis || 'z';
  if (ax === 'z') a.rotation.z += s * k * (W.armUp ?? 1.9); else if (ax === 'x') a.rotation.x += -k * (W.armUp ?? 1.9); else a.rotation.y += s * k * (W.armUp ?? 1.9);
  a.rotation.x += -k * spread;
}
// the dodo's thumbs-up: his stubby wings can't make one, so a white cartoon glove (a fist, four curled fingers, the
// thumb straight up, a cuff) rides on the raised wingtip, knuckles to the camera
function thumbGlove() {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#fbfaf4', roughness: 0.5 }), cr = new THREE.MeshStandardMaterial({ color: '#c9c6bd', roughness: 0.6 });
  const fist = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16), m); fist.scale.set(1.0, 0.95, 0.82); g.add(fist);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, 0.2, 6, 12), m); f.rotation.z = Math.PI / 2; f.position.set(0.03, 0.15 - i * 0.1, 0.19); g.add(f); }
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.28, 6, 12), m); th.position.set(-0.12, 0.38, 0.06); th.rotation.z = 0.15; g.add(th);
  const nail = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), cr); nail.scale.set(1, 1.3, 0.5); nail.position.set(-0.15, 0.52, 0.14); g.add(nail);
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.085, 10, 24), m); cuff.rotation.x = Math.PI / 2; cuff.position.set(0, -0.3, -0.02); g.add(cuff);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function headNod(v, k) { const h = bone(v, 'Head'); if (h) h.rotation.x += k; }
function headTurn(v, k) { const h = bone(v, 'Head'); if (h) h.rotation.y += k; }

// ---- the masks ----
// drop offsets (s) per seat: frame 0 shows some swinging, some falling; the cafeteria's are the same offsets from the end
const MASK_OFF = (i) => -1.55 + R(i * 7 + 2) * 1.75;
function busMaskEndW(i, t) {   // where bus mask i hangs at t (world), before anyone touches it
  const m = W.busMasks[i], q = W.N.cabin.getWorldQuaternion(new THREE.Quaternion()), gb = v3(0, -1, 0).applyQuaternion(q.clone().invert()), qb = new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), gb);
  return W.N.cabin.localToWorld(m.pivot.clone().add(maskSwing(t - MASK_OFF(i), m.len, i + 1).end.applyQuaternion(qb)));
}
function masksAt(t) {
  const N = W.N, inBus = t < T.tele + 99;   // (the bus masks hang on after the drop for every cabin shot)
  const gDown = (parent) => { const q = parent.getWorldQuaternion(new THREE.Quaternion()).invert(); return v3(0, -1, 0).applyQuaternion(q); };
  // the bus
  const gb = gDown(N.cabin), qb = new THREE.Quaternion().setFromUnitVectors(v3(0, -1, 0), gb);
  const turb = smooth(T.storm[0], T.storm[0] + 0.4, t) * (1 - smooth(T.storm[1] - 0.5, T.storm[1], t));
  W.busMasks.forEach((m, i) => {
    m.visible = inBus;
    const age = t - MASK_OFF(i), sw = maskSwing(age, m.len, i + 1, { sway: turb * 0.35 * noise1(t * 4 + i), swayZ: turb * 0.25 * noise1(t * 5 + i * 3) });
    let end = m.pivot.clone().add(sw.end.applyQuaternion(qb));
    let fc = v3(0, 0, 1).applyQuaternion(qb);
    if (m.override) { const o = m.override(t, end); if (o) { end = o.end; fc = o.face; } }
    m.hatch.flap.rotation.x = -1.7 * clamp(age / 0.15);
    m.obj.at(m.pivot, end, fc);
  });
  // the cafeteria (same offsets, shifted to the end of the video)
  const cafeOn = t >= T.cafe - 0.5;
  W.cafeMasks.forEach((m, i) => {
    m.obj.visible = cafeOn; m.hatch.visible = cafeOn;
    if (!cafeOn) return;
    const age = t - (T.maskEnd + MASK_OFF(i)), sw = maskSwing(age, m.len, i + 1);
    m.hatch.flap.rotation.x = -1.7 * clamp(age / 0.15);
    m.obj.at(m.pivot, m.pivot.clone().add(sw.end), v3(0, 0, 1));
  });
}

// ---- poses ----
function capOn(c, k) { W.leadCap.visible = k; }
function poseLead(t) {
  const c = W.lead, N = W.N; rs(c); c.root.visible = true;
  W.leadSheet.visible = false; W.leadCushion.visible = false; capOn(c, false);
  let fc = 'neutral', look = null, closed = false;
  const inCab = t < T.s13 - 0.01;
  into(c.root, t < T.s13 ? N.cabin : t < T.cafe ? N.island : N.cafeIn);
  if (t < T.tele) {
    const seat = busSeat('lead');
    if (t >= T.s3 && t < T.s4) {                          // the exits: she stands in the aisle and points like a cabin crew
      const p = v3(0.2, 0, CAB.rows[0] - 2.6); place(c, p, 0.25); legs(c, 0, 0, 0); armsDown(c);
      const fr = smooth(T.front - 0.3, T.front, t) * (1 - smooth(T.back - 0.35, T.back - 0.1, t));
      const bk = smooth(T.back - 0.3, T.back, t) * (1 - smooth(T.horse1 - 0.4, T.horse1 - 0.15, t));
      const hs = smooth(T.horse1 - 0.35, T.horse1 - 0.05, t);
      const ex = smooth(T.exits - 0.2, T.exits + 0.15, t) * (1 - fr) * (1 - bk) * (1 - hs);   // "note the exits": hands open at her sides
      const far = (side, dir) => { c.root.updateMatrixWorld(true); const s0 = c.arms[side].getWorldPosition(v3()); return s0.add(c.root.localToWorld(dir.clone()).sub(c.root.position).normalize().multiplyScalar(6)); };
      if (ex > 0) { reach(c, 0, far(0, xs(1, -0.9, 0.5)), v3(0, -1, 0), ex); reach(c, 1, far(1, xs(-1, -0.9, 0.5)), v3(0, -1, 0), ex); }
      if (fr > 0) { reach(c, 0, far(0, xs(1, 0.15, -0.55)), v3(0, -1, 0), fr); reach(c, 1, far(1, xs(-1, 0.15, -0.55)), v3(0, -1, 0), fr); }
      if (bk > 0 || hs > 0) { const k = Math.max(bk, hs), y = hs > 0 ? -0.18 : 0.12; reach(c, 0, far(0, xs(0.32, y, 1)), v3(0, -1, 0), k); reach(c, 1, far(1, xs(-0.32, y, 1)), v3(0, -1, 0), k); }
      c.root.rotation.y = 0.25 - 0.45 * fr;
      fc = 'neutral'; look = fr > 0.5 ? cw(6, 5, -22) : bk + hs > 0.5 ? cw(0, 5, 16) : cw(-2, 5.5, 8);
    } else {
      sitAv(c, seat, t, { lean: 0.04, dz: -0.42 });
      const sheetIn = !(t >= T.s4 && t < T.s5);
      W.leadSheet.visible = sheetIn && t < T.s5 || t >= T.s5;
      // the sheet: on her lap; held up vertically for "upright" (tilted, then straightened)
      const up = smooth(T.s7 - 0.1, T.s7 + 0.3, t) * (1 - smooth(T.s8 + 1.2, T.s8 + 1.6, t));
      const tilt = 0.55 * (1 - smooth(T.upright - 0.05, T.upright + 0.35, t));
      W.sheetPose(W.leadSheet, up, tilt);
      if (W.leadSheet.visible && up > 0.01) { W.leadSheet.updateMatrixWorld(true); const l = W.leadSheet.localToWorld(v3(0.62, -0.75, 0.05)), r = W.leadSheet.localToWorld(v3(-0.62, -0.75, 0.05)); reach(c, 0, l, v3(0.6, -1, 0.2), up); reach(c, 1, r, v3(-0.6, -1, 0.2), up); }
      // the mask: she reaches for it on "masks" (frame 0: calmly doing her quiz), fits it, snaps the elastic, turns to the substitute
      const m = W.busMasks[W.leadMaskI];
      const grab = smooth(T.masks - 0.15, T.masks + 0.45, t), fit = smooth(T.mask - 0.55, T.mask + 0.05, t);
      if (t < T.s5) {
        if (grab > 0 && fit < 1) { const tgt = busMaskEndW(W.leadMaskI, t); reach(c, 1, lp3(tgt, H(c).add(v3(0, -0.5, 0)), fit).add(v3(0, -0.15, 0)), v3(-0.5, -1, 0.3), grab); }
        const snap = smooth(T.mask + 0.25, T.mask + 0.5, t) * (1 - smooth(T.mask + 0.75, T.mask + 1.0, t));
        if (snap > 0) { const hd = H(c); reach(c, 0, hd.clone().add(c.root.localToWorld(xs(1.0, 0, -0.6)).sub(c.root.position)).add(v3(0, -0.2, 0)), v3(1, 0, -0.5), snap); reach(c, 1, hd.clone().add(c.root.localToWorld(xs(-1.0, 0, -0.6)).sub(c.root.position)).add(v3(0, -0.2, 0)), v3(-1, 0, -0.5), snap); }
        void m;
      }
      // the cushion beats: hugged like a float; worn as a hat; raised for the vote
      if (t >= T.s4 && t < T.s5) {
        W.leadCushion.visible = true;
        const hat = smooth(T.hat1 - 0.3, T.hat1 - 0.05, t), vote = smooth(T.vote - 0.35, T.vote - 0.05, t);
        const hd = H(c);
        if (vote > 0) { const p = hd.clone().add(v3(0, 1.6, 0)); W.placeCushion(p, 0); reach(c, 0, p.clone().add(c.root.localToWorld(xs(1.0, 0, 0)).sub(c.root.position)), v3(1, 0, 0), 1); reach(c, 1, p.clone().add(c.root.localToWorld(xs(-1.0, 0, 0)).sub(c.root.position)), v3(-1, 0, 0), 1); }
        else if (hat > 0) { const p = hd.clone().add(v3(0, 0.82, 0)); W.placeCushion(p, 0, 0.12 * Math.sin(t * 2)); c.arms.forEach((a) => a.rotation.set(-0.45, 0, 0)); }
        else { const ch = hd.clone().add(v3(0, -1.35, 0)), f = c.root.localToWorld(v3(0, 0, 0.95)).sub(c.root.position); const p = ch.clone().add(f); W.placeCushion(p, Math.PI / 2, 0.06, c.root.rotation.y); const o = (x, y, z) => p.clone().add(c.root.localToWorld(xs(x, y, z)).sub(c.root.position)); reach(c, 0, o(-0.35, 0.1, 0.45), v3(1, -0.4, 0.4), 1); reach(c, 1, o(0.35, -0.15, 0.45), v3(-1, -0.4, 0.4), 1); }
        fc = hat > 0.5 && vote < 0.5 ? 'smug' : 'neutral';
      }
      // looks
      if (t < T.masks - 0.2) { fc = 'focused'; look = W.leadSheet.getWorldPosition(v3()); }
      else if (t < T.s1) { fc = 'neutral'; look = busMaskEndW(W.leadMaskI, t); }
      else if (t < T.sub1 - 0.15) { fc = 'focused'; look = cw(-6, 5.6, -20); }
      else if (t < T.s3) { fc = t < T.s2 ? 'neutral' : 'bored'; look = W.alfonsoHead || cw(3.6, 5, -9); }
      else if (t >= T.s5 && t < T.s7 - 0.1) { fc = 'neutral'; look = cw(-4.6, 5.5, -17); }
      else if (t >= T.s7 - 0.1 && t < T.s9) { fc = t < T.upright + 0.4 ? 'focused' : 'neutral'; look = W.leadSheet.getWorldPosition(v3()); if (t >= T.s8) { fc = 'neutral'; look = cw(-3, 5.4, -22); } }
      else if (t >= T.s9) {                                     // "please do not look out of the window": she slowly turns and looks
        const k = smooth(T.window - 0.6, T.window + 0.3, t);
        fc = 'neutral'; look = lp3(cw(-4.5, 5.4, -22), cw(-14, 5.6, -10), k);
      }
      if (t >= T.s4 && t < T.s5 && !look) look = cw(-2, 5.4, -22);
    }
  } else if (t < T.s13) {                                  // the driver now: the cap, hands on the big wheel
    const d = CAB.driver; capOn(c, true);
    sitAv(c, v3(d.x, 0, d.z - 0.42 + CAB.dBack), t, { seatY: CAB.seatTop + 0.2, lean: -0.02 });
    const wh = W.N.cabin.wheel; wh.updateMatrixWorld(true);
    const steer = (t > T.s11 && t < T.loop[1] + 0.2 ? 0.9 * Math.sin((t - T.s11) * 5) : 0) + (t > T.dive - 0.3 && t < T.touch ? 0.25 * Math.sin(t * 9) : 0);
    wh.rotation.z = steer;
    reach(c, 0, wh.localToWorld(v3(-1.35 * Math.cos(steer + 0.3), 1.35 * Math.sin(steer + 0.3), 0.1)), v3(1, -1, 0.3), 1);
    reach(c, 1, wh.localToWorld(v3(1.35 * Math.cos(steer - 0.3), 1.35 * Math.sin(-steer + 0.3), 0.1)), v3(-1, -1, 0.3), 1);
    fc = t < T.tele + 0.6 ? 'surprised' : t < T.s11 ? 'neutral' : t < T.s12 ? 'focused' : 'focused';
    look = cw(d.x, 5.5, -40);
  } else if (t < T.ladder) { c.root.visible = false; }
  else if (t < T.door) {                                   // the ladder: she leads the horse down by its sweater sleeve
    capOn(c, true);
    const lp = W.N.ladderP, off = v3(-2.2, 0, 0.6), base = v3(lp.x - 1.5, W.N.cafeFloor, lp.z + 4.9).add(off);
    const hp = W.horsePos || base, hu = W.horseU || 0;
    if (t < T.horseL + 0.2) { place(c, base, Math.PI + 0.5); legs(c, 0, 0, 0); armsDown(c); fc = 'bored'; look = W.horseHand || W.N.island.localToWorld(base.clone().add(v3(-1, 9, -3))); }
    else {
      const p = hp.clone().add(off); p.y = W.N.cafeFloor;
      place(c, p, -Math.PI / 2); legs(c, hu * 22, hu > 0.01 && hu < 0.99 ? 0.55 : 0, 0); armsDown(c);
      fc = 'bored'; look = W.N.island.localToWorld(p.clone().add(v3(-8, 4.4, 0)));
    }
    if (W.horseHand && c.root.position.distanceTo(W.N.island.worldToLocal(W.horseHand.clone())) < 4) reach(c, 0, W.horseHand, v3(1, -1, 0.4), 1);
  } else if (t < T.cafe) {                                 // at the cafeteria door: a tired cabin-crew smile, she waves the class in
    capOn(c, true);
    const p = W.N.doorP.clone().add(v3(4.5, 0, 8.5)); place(c, p, 0.35); legs(c, 0, 0, 0); armsDown(c);
    const wv = smooth(T.door + 0.25, T.door + 0.55, t);
    reach(c, 1, c.root.localToWorld(xs(-1.9 - 0.55 * Math.sin((t - T.door) * 7), 4.3, 1.2)), v3(-1, -0.5, -0.2), wv);
    fc = t < T.riding - 0.2 ? 'smirk' : 'happy'; look = W.N.island.localToWorld(p.clone().add(v3(4, 5.6, 16)));
  } else {                                                 // the cafeteria: seated; the quiz arrives; masks; she closes her eyes
    capOn(c, true);
    sitAv(c, cafeSeat('lead'), t, { lean: 0.04, dy: 0.18, dz: -0.32 });   // calves clear of the slab's front edge
    W.leadSheet.visible = true; W.sheetSlide(W.leadSheet, t, 0);
    const l = W.leadSheet.localToWorld(v3(0.62, -0.55, 0.3)), r = W.leadSheet.localToWorld(v3(-0.62, -0.55, 0.3));   // hands resting on the sheet, not in the tabletop reach(c, 0, l, v3(0.6, -1, 0.2), 1); reach(c, 1, r, v3(-0.6, -1, 0.2), 1);
    closed = t > T.quiz2 + 0.35; fc = closed ? 'neutral' : 'bored'; look = closed ? null : W.leadSheet.getWorldPosition(v3());
  }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.2, { closed });
  void inCab;
}
// the villagers
function poseVillagers(t) {
  const N = W.N, V = W.V;
  const blinkF = (v, i, o = 'open') => blinkEyes(t, i + 1, o);
  // the cabin crew: the bus scenes until the landing, then the island
  const onBus = t < T.s13;
  for (const id of ['alfonso', 'tangy', 'queenie', 'rolf', 'colton']) into(V[id].root, onBus ? N.cabin : t < T.cafe ? N.island : N.cafeIn);
  into(V.dodo.root, onBus ? N.cabin : N.island);
  for (const id of ['raymond', 'ankha', 'sprocket']) into(V[id].root, N.cafeIn);
  into(V.gulliver.root, N.island);
  Object.values(W.sheets).forEach((s) => { s.visible = false; });
  Object.values(W.cushions).forEach((s) => { s.visible = false; });
  for (const v of Object.values(V)) v.root.visible = true;
  if (onBus) {
    // the substitute: the mask on the end of his snout, the tube round his arm; flustered blips
    { const v = V.alfonso, s = busSeat('alfonso'); sitV(v, s, t, { ph: 0.4 });
      const fl = smooth(T.s1, T.s2, t) * (1 - smooth(T.s3 + 1.0, T.s4, t));
      v.fx({ tilt: fl * 0.08 * Math.sin(t * 5.3), lean: fl * 0.05 });
      headTurn(v, fl * 0.35 * Math.sin(t * 3.1)); armUp(v, 'R', fl * (0.55 + 0.25 * Math.sin(t * 4.2)));
      const talk = talkEnvelope(t, [[T.alli + 0.25, T.alli + 0.7], [T.minute + 0.2, T.minute + 0.75]], { seed: 3 });
      v.face({ eyes: t > T.s2 && t < T.s3 ? (talk > 0 ? 'wide' : blinkF(v, 1, 'half')) : blinkF(v, 1), talk });
      W.holdSheet(v, 'alfonso', t); W.cushionV(v, 'alfonso', t); }
    { const v = V.tangy, s = busSeat('tangy'); sitV(v, s, t, { ph: 1.3 }); v.face({ eyes: blinkF(v, 2), talk: talkEnvelope(t, [[T.vote + 0.05, T.vote + 0.4]], { seed: 5 }) }); W.holdSheet(v, 'tangy', t); W.cushionV(v, 'tangy', t); }
    { const v = V.rolf, s = busSeat('rolf'); sitV(v, s, t, { ph: 2.1 }); v.face({ eyes: blinkF(v, 3) }); W.holdSheet(v, 'rolf', t); W.cushionV(v, 'rolf', t); }
    { const v = V.colton, s = busSeat('colton'); sitV(v, s, t, { ph: 0.2, dz: 0.4 });
      const nod = Math.sin(clamp((t - T.horse1 - 0.15) / 0.5) * Math.PI) * 0.35; headNod(v, nod);
      v.face({ eyes: t > T.horse1 && t < T.horse1 + 0.8 ? 'happy' : blinkF(v, 4) }); W.holdSheet(v, 'colton', t); W.cushionV(v, 'colton', t); }
    // the ostrich: seated, but she stands in the aisle to count the cushion vote with a wingtip
    { const v = V.queenie, s = busSeat('queenie');
      if (t > T.vote - 0.45 && t < T.s5) { v.root.position.set(1.0, 0, CAB.rows[1] - 1.0); v.root.rotation.set(0, Math.PI + 0.6 - 1.4 * smooth(T.vote - 0.2, T.s5 - 0.3, t), 0); v.body('point', t - T.vote, { loop: false }).fx({});
        const n = Math.floor((t - T.vote + 0.2) / 0.28); v.face({ eyes: 'open', talk: talkEnvelope(t, [[T.vote - 0.1 + n * 0.28, T.vote + 0.08 + n * 0.28]], { seed: 9 + n }) }); }
      else { sitV(v, s, t, { ph: 3.3 }); v.face({ eyes: blinkF(v, 5) }); W.holdSheet(v, 'queenie', t); W.cushionV(v, 'queenie', t); } }
    // the driver: the dodo in a pilot's cap and aviators; he turns round, thumbs up. After the teleport he does her quiz.
    { const v = V.dodo; W.glove.visible = false;
      if (t < T.tele) {
        const d = CAB.driver, turn = smooth(T.dodo1 - 0.3, T.dodo1 + 0.35, t) * (1 - smooth(T.s6 - 0.3, T.s6, t));
        // he turns toward the aisle (not back over the seat: his beak went through the seat back in 392), sliding to the
        // aisle edge of the seat and forward, so head, beak and cap stay clear of the back and the wheel
        sitV(v, v3(d.x + (+(Q.get('dtx') || 0.35)) * turn, 0, d.z + CAB.dBack), t, { seatY: CAB.seatTop + 0.2, dy: 0.26 * turn, ph: 0.9, back: 0.64, yaw: -(+(Q.get('dty') || 1.75)) * turn });
        const th = smooth(T.hat2 - 0.25, T.hat2 + 0.05, t) * (1 - smooth(T.s6 - 0.2, T.s6 + 0.1, t));
        if (th > 0) v.body('sit', t + 0.9, { blend: ['cheer', 0.35 + 0.25 * th, th * 0.65, false] });   // the wing up (the stubby arms only read in a gesture clip)
        { const gl = W.glove, k = clamp((th - 0.15) / 0.45); gl.visible = k > 0.01;
          if (gl.visible) { const camL = v3(d.x + 5.2, 4.4, d.z + 1.4), N = W.N;
            // the wingtip nearer the camera
            // the wingtip on the aisle side (never behind the seat back), the same one every frame
            const hs = ['Hand_L', 'Hand_R'].map((n) => N.cabin.worldToLocal(bone(v, n).getWorldPosition(v3())));
            const h = hs[0].x > hs[1].x ? hs[0] : hs[1];
            const toC = camL.clone().sub(h).setY(0).normalize();
            gl.position.copy(h).addScaledVector(toC, +(Q.get('glf') || 0.12)).add(v3(+(Q.get('glx') || 0.3), +(Q.get('gly') || 0.5), 0));
            gl.lookAt(N.cabin.localToWorld(gl.position.clone().add(toC))); gl.scale.setScalar((+(Q.get('gls') || 1.2)) * easeOut(k)); } }
        if (Q.get('dbgbones')) console.warn('ARM1', t.toFixed(2), th.toFixed(2), JSON.stringify(bone(v, 'Arm_1_R').quaternion.toArray().map((x) => +x.toFixed(3))), bone(v, 'Arm_1_R').uuid);
        v.face({ eyes: th > 0.5 ? 'happy' : blinkF(v, 6), talk: talkEnvelope(t, [[T.hat2 + 0.05, T.hat2 + 0.5]], { seed: 13 }) });
      } else { sitV(v, busSeat('lead'), t, { ph: 0.9 }); headNod(v, 0.35); v.face({ eyes: blinkF(v, 6, 'half') }); W.holdSheet(v, 'dodo', t, true); }
    }
  } else {
    // the island: the ladder down from the roof, then into the cafeteria
    const lp = N.ladderP, top = v3(lp.x, N.roofY - 0.2, lp.z - 2.6), bot = v3(lp.x, N.cafeFloor, lp.z + 0.4);
    const climbers = ['tangy', 'queenie', 'rolf', 'alfonso'];
    if (t < T.cafe) {
      climbers.forEach((id, i) => {
        const v = V[id], t0 = T.ladder - 0.8 + i * 0.62, u = clamp((t - t0) / 1.6);
        if (u < 1) {   // on the ladder, facing it, stepping down
          const p = lp3(top, bot, u); v.root.position.copy(p); v.root.rotation.set(0, Math.PI, 0);
          v.body('walk', u * 2.6, { speed: 1 }).fx({ lean: -0.15 });
        } else {       // off it and away to the door
          const t1 = t0 + 1.6, door = N.doorP.clone().add(v3(0, 0, 3.5));
          const st = v3(bot.x + 2.5 * (i % 2 ? 1 : -1), 0, bot.z + 0.6 + i * 0.3), u2 = clamp((t - t1) / 3.4);
          const p = lp3(st, door, u2); p.y = N.cafeFloor; v.root.position.copy(p); v.root.rotation.set(0, yawTo(st, door), 0);
          v.body(u2 > 0 && u2 < 1 ? 'walk' : 'idle', t * 1.0).fx({});
        }
        v.face({ eyes: blinkF(v, 10 + i), talk: id === 'alfonso' ? talkEnvelope(t, [[T.belongings, T.belongings + 0.4]], { seed: 21 }) : 0 });
      });
      // the horse comes down last, the lead holding its sweater sleeve
      { const v = V.colton, t0 = T.horseL - 1.2, u = clamp((t - t0) / 1.4); W.horsePos = null; W.horseU = 0;
        if (u < 1) { v.root.position.copy(lp3(top, bot, u)); v.root.rotation.set(0, Math.PI, 0); v.body('walk', u * 2.6).fx({ lean: -0.12 }); }
        else { const t1 = t0 + 1.4, st = bot.clone().add(v3(-1.5, 0, 4.5)), door = N.doorP.clone().add(v3(1.5, 0, 7.0)), u2 = clamp((t - t1) / 3.6), p = u2 < 0.12 ? lp3(bot, st, u2 / 0.12) : lp3(st, door, (u2 - 0.12) / 0.88); v.root.position.copy(p); W.horsePos = p.clone(); W.horseU = u2; v.root.rotation.set(0, u2 < 0.12 ? yawTo(bot, st) : yawTo(st, door), 0); v.body(u2 > 0 && u2 < 1 ? 'walk' : 'idle', t).fx({}); }
        v.face({ eyes: blinkF(v, 14) });
        const w = bone(v, 'Wrist_L'); if (w) { v.root.updateMatrixWorld(true); W.horseHand = w.getWorldPosition(v3()); } }
      // the driver dodo stays by the bus, waving from the roof
      { const v = V.dodo; v.root.position.set(N.ladderP.x - 4, N.roofY, N.ladderP.z - 6); v.root.rotation.set(0, 0.3, 0); v.body('wave', t).fx({}); v.face({ eyes: blinkF(v, 6) }); }
      if (t >= T.door) { for (const id of climbers) { const v = V[id]; if (v.root.position.distanceTo(N.doorP.clone().setY(N.cafeFloor).add(v3(0, 0, 3.5))) < 2.5) v.root.visible = false; } }
    } else {
      // the cafeteria: everyone seated in exam rows; sheets slide in
      for (const id of ['alfonso', 'tangy', 'queenie', 'rolf', 'colton', 'raymond', 'ankha', 'sprocket']) {
        const v = V[id]; sitV(v, cafeSeat(id), t, { ph: R(id.length) * 4, dz: 0.5, dy: 0.14, back: null });
        v.face({ eyes: blinkEyes(t, id.length + 3) });
        if (W.sheets[id]) { W.sheets[id].visible = true; W.sheetSlide(W.sheets[id], t, (id.length % 4) * 0.08, v); }
      }
      if (W.sheets.alfonso) headNod(V.alfonso, 0.2);
      V.dodo.root.visible = false;
    }
    // the crowd in the cafeteria (seen in the landing and at the end)
    if (t < T.cafe) for (const id of ['raymond', 'ankha', 'sprocket']) { const v = V[id]; sitV(v, cafeSeat(id), t, { ph: id.length, dz: 0.5, dy: 0.14, back: null }); const sh = smooth(T.touch, T.touch + 0.1, t) * (1 - smooth(T.touch + 1.4, T.touch + 2.0, t)); v.fx({ hop: null, lean: -0.15 * sh }); v.face({ eyes: sh > 0.3 ? 'wide' : blinkEyes(t, id.length + 3) }); }
    // the helmsman on the main school's roof
    { const v = V.gulliver, h = W.N.helm; v.root.position.copy(h.position).add(v3(0, 0, 4.2)); v.root.rotation.set(0, Math.PI, 0); v.body('idle', t).fx({});
      const sal = smooth(T.stop - 0.25, T.stop + 0.05, t) * (1 - smooth(T.stop + 0.9, T.stop + 1.2, t)); armUp(v, 'R', sal * 0.9, -0.9);
      v.face({ eyes: sal > 0.3 ? 'happy' : blinkEyes(t, 41) }); }
  }
}

// ---- props: the fruit storm, lightning, the takeoff, the landing, trays, puffs ----
function propsAt(t, sh) {
  const N = W.N;
  // the fruit-slice storm around the bus (bus-local, streaming past)
  const st = smooth(T.storm[0], T.storm[0] + 0.35, t) * (1 - smooth(T.storm[1] - 0.35, T.storm[1], t));
  W.fruit.visible = st > 0.001;
  if (W.fruit.visible) {
    const bq = W.busQ, bp = W.busP;
    W.fruit.children.forEach((f, i) => {
      const span = 620, z = ((f.userData.z0 + 240 * (t - T.storm[0])) % span + span) % span - 360;
      const l = v3(f.userData.x, f.userData.y + 3 * Math.sin(t * 1.3 + i), z);
      f.position.copy(l.applyQuaternion(bq).add(bp));
      f.rotation.set(f.userData.r0 + t * f.userData.w, f.userData.r0 * 2 + t * f.userData.w * 0.7, t * f.userData.w * 0.4);
      const dc = sh && sh.pos ? f.position.distanceTo(sh.pos) : 1e9;   // never a slice over the lens
      f.scale.setScalar(f.userData.s * st * smooth(f.userData.s * 2.5, f.userData.s * 5, dc));
    });
  }
  // fractal lightning between slices (a new fork every few frames, pure in t)
  W.bolts.forEach((b, j) => {
    const k = Math.floor(t * 9 + j * 3.7), on = st > 0.5 && R(k * 3 + j) > 0.45;
    b.mesh.visible = on;
    if (on) { const fa = W.fruit.children[(k * 7 + j * 5) % W.fruit.children.length], fb = W.fruit.children[(k * 11 + j * 13 + 3) % W.fruit.children.length];
      b.update(fa.position, fb.position, { cameraPos: ctx.camera.position, seed: k + j * 17, widthStart: 1.4, widthEnd: 0.4 }); }
  });
  W.boltFlash = st > 0.5 ? Math.max(0, ...W.bolts.map((b) => (b.mesh.visible ? 1 : 0))) : 0;
  // the takeoff vortex under the bus
  { const v = W.vortex, k = smooth(T.fold[0], T.lift, t) * (1 - smooth(T.lift + 0.5, T.lift + 1.2, t));
    v.visible = k > 0.001 && t < T.lift + 1.3;
    if (v.visible) { const u = v.material.uniforms; u.uTime.value = t; u.uOpacity.value = k; u.uDissolve.value = smooth(T.lift + 0.3, T.lift + 1.2, t) * 0.9; const z = Z0 - V0 * Math.min(t, T.lift); v.position.set(0, 0.25, z); v.scale.setScalar(5 + 3 * smooth(T.lift - 0.4, T.lift + 0.6, t)); } }
  // the trees on the street bend under the shockwave ring
  { const c0 = W.ringC, r = (t - T.ring) * 260;
    N.street.trees.forEach((tr) => { const b = tr.userData.base, d = Math.hypot(b.x - c0.x, b.z - c0.z), k = t > T.ring ? Math.exp(-Math.pow((d - r) / 45, 2)) * Math.exp(-(t - T.ring) * 0.6) : 0;
      const dx = (b.x - c0.x) / (d || 1), dz = (b.z - c0.z) / (d || 1), a = 0.42 * k + (t > T.ring && r > d ? 0.04 * Math.exp(-(t - T.ring - d / 260) * 2.5) * Math.sin((t - T.ring - d / 260) * 9) : 0);
      tr.rotation.set(dz * a, tr.userData.ry ?? (tr.userData.ry = tr.rotation.y), -dx * a); }); }
  // the energy dome round the diving bus (a heat shield)
  { const d = W.dome, k = smooth(T.dive - 0.1, T.dive + 0.35, t) * (1 - smooth(T.fr0 - 0.2, T.fr0 + 0.05, t));
    d.visible = k > 0.001 && !Q.get('nodome');
    if (d.visible) { const u = d.material.uniforms; if (u.uTime) u.uTime.value = tw(t); if (u.uOpacity) u.uOpacity.value = k; d.position.copy(W.busP).add(v3(0, 7, 0).applyQuaternion(W.busQ)).add(v3(0, 0, -12).applyQuaternion(W.busQ));
      d.quaternion.copy(W.busQ).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), -Math.PI / 2)); d.scale.setScalar(24); } }
  // the landing light ring chases round the roof (faster on the approach)
  N.cafe.lights.forEach((m, i) => { const ph = (i / N.cafe.lights.length - t * (t > T.s12 && t < T.touch ? 1.4 : 0.35)) % 1; m.emissiveIntensity = 0.7 + 2.6 * Math.pow(0.5 + 0.5 * Math.cos(ph * Math.PI * 2 * 3), 6); });
  // the trays leap at touchdown and clatter down (one late)
  N.trays.forEach((tr, i) => { const b = tr.userData.base, s = tw(t) - T.fr0 - 0.07 - (i === 3 ? 0.25 : 0), air = 0.55 + R(i) * 0.2;
    if (s > 0 && s < air) { const u = s / air; tr.position.set(b.x + (R(i + 3) - 0.5) * 0.8 * u, b.y + 4 * 2.6 * u * (1 - u), b.z + (R(i + 5) - 0.5) * 0.8 * u); tr.rotation.set((R(i + 7) - 0.5) * 3 * u, (R(i + 9) - 0.5) * 2 * u, (R(i + 11) - 0.5) * 3 * u); }
    else if (s >= air) { const k = Math.exp(-(s - air) * 9) * Math.sin((s - air) * 30) * 0.08; tr.position.set(b.x + (R(i + 3) - 0.5) * 0.8, b.y + Math.abs(k), b.z + (R(i + 5) - 0.5) * 0.8); tr.rotation.set(k, (R(i + 9) - 0.5) * 2, k * 0.5); }
    else { tr.position.copy(b); tr.rotation.set(0, 0, 0); } });
  // the sea: waves, the island's foam and its wake, the landing ring
  { const u = N.sea.u, ip = N.island.position; u.uIsl.value.copy(ip); u.uIslR.value = 235; u.uWake.value = clamp(islandSpeed(tw(t)) / 12); u.uVel.value.set(1, 0);
    u.uSun.value.copy(SUNDIR); const r = (tw(t) - T.touch) * 320; u.uRing.value = tw(t) > T.touch && r < 1400 ? r : -1; u.uRingC.value.copy(iw(CAFE.c.x, 0, CAFE.c.z)); N.sea.update(tw(t), ctx.camera.position); }
  // the horse's sweater glows
  W.exitLight.intensity = 6 + 2 * Math.sin(t * 3);
  void sh;
}
function puffs(t) {
  const list = [];
  const emit = (t0, t1, rate, fn) => { const a = Math.max(t0, t - 4), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) list.push(fn(k / rate, k)); };
  // takeoff: dust whipping round under the bus
  emit(T.fold[0], T.lift + 0.8, 26, (t0, k) => { const z = Z0 - V0 * Math.min(t0, T.lift), a = R(k) * 6.283, r = 4 + R(k + 1) * 9;
    return { t0, pos: v3(Math.cos(a) * r, 0.6, z + Math.sin(a) * r), vel: v3(-Math.sin(a) * 16 + Math.cos(a) * 6, 2 + R(k + 2) * 4, Math.cos(a) * 16 + Math.sin(a) * 6), size: 4 + R(k + 3) * 4, grow: 1.8, dur: 1.4, color: '#cdbb9b', alpha: 0.6, rise: 2 }; });
  // the landing: a ring of smoke and dust round the roof, then soft smoke settling
  const tt = tw(t);
  if (tt > T.touch - 0.05) {
    const c = iw(CAFE.c.x, W.N.roofY + 1, CAFE.c.z);
    for (let j = 0; j < 22; j++) { const a = j / 22 * 6.283; list.push({ t0: T.touch, pos: c.clone().add(v3(Math.cos(a) * 14, 0.5, Math.sin(a) * 10)), vel: v3(Math.cos(a) * 26, 4 + R(j) * 4, Math.sin(a) * 22), size: 7 + R(j + 1) * 4, grow: 1.9, dur: 2.6, color: '#d9d4ca', alpha: 0.75, rise: 2 }); }
    emit(T.touch, T.touch + 2.2, 8, (t0, k) => ({ t0, pos: c.clone().add(v3((R(k) - 0.5) * 30, 2, (R(k + 1) - 0.5) * 22)), vel: v3((R(k + 2) - 0.5) * 3, 3, (R(k + 3) - 0.5) * 3), size: 9 + R(k + 4) * 5, grow: 1.4, dur: 3.2, color: '#e8e4dc', alpha: 0.4, rise: 3 }));
    // debris chips
    for (let j = 0; j < 26; j++) { const a = R(j + 40) * 6.283; list.push({ t0: T.touch, pos: c.clone().add(v3(Math.cos(a) * 8, 0, Math.sin(a) * 6)), vel: v3(Math.cos(a) * (14 + R(j) * 14), 14 + R(j + 2) * 12, Math.sin(a) * (14 + R(j) * 14)), rise: -30, size: 0.6 + R(j + 3) * 0.6, grow: 0.1, dur: 1.4, color: j % 3 ? '#8c8f94' : '#c98262', alpha: 1, spin: (R(j + 5) - 0.5) * 12, rot: R(j) * 6 }); }
  }
  // dust shaken from the cafeteria ceiling onto the trays
  if (tt > T.touch && tt < T.touch + 3) emit(T.touch, T.touch + 0.6, 30, (t0, k) => ({ t0, pos: iw(CAFE.c.x + (R(k) - 0.5) * 50, CAFE.floor + CAFE.h - 1.2, CAFE.c.z + (R(k + 1) - 0.5) * 34), vel: v3(0, -2, 0), rise: -3, size: 1.2 + R(k + 2), grow: 1.5, dur: 2.2, color: '#efe9de', alpha: 0.35 }));
  // clouds of the storm streaking past the windows
  if (t > T.storm[0] && t < T.storm[1]) emit(T.storm[0], T.storm[1], 14, (t0, k) => { const l = v3((R(k) > 0.5 ? 1 : -1) * (30 + R(k + 1) * 60), -10 + R(k + 2) * 40, -260); return { t0, pos: l.applyQuaternion(W.busQ).add(W.busP), vel: v3(0, 0, 300).applyQuaternion(W.busQ), size: 30 + R(k + 3) * 25, grow: 1.2, dur: 1.6, color: '#8f98a6', alpha: 0.45, rise: 0 }; });
  if (Q.get('puffs')) W.smoke.set(t, list);   // off: they never drew in 392 (the sprite shader failed) and, drawn, the landing ones float inside the cafeteria
}

// ---- shots (9:16: the action inside the frame, medium with headroom; flights wide with the bus small in a big sky) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0(), f, t1: () => 0 });
  // cabin-local camera
  const cab = (pos, look, fov, o = {}) => ({ pos: cw(pos.x, pos.y, pos.z), look: cw(look.x, look.y, look.z), fov, up: cup(), focus: cw(0, 4, 0), cabin: true, ...o });
  const S0 = () => busSeat('lead');
  // 1: frame 0, down the aisle: masks dropping in front of every seat, quiz sheets on laps
  add('aisle0', () => 0, (u) => cab(v3(0.7, 4.7, -17.6 + u * 0.5), v3(-1.5, 2.6, -1.0), 60));
  // 2: the lead fits her mask, snaps the elastic, turns to the substitute
  add('leadMask', () => T.s1, (u) => { const s = S0(); return cab(v3(s.x + 4.6 - u * 0.3, 4.8, s.z - 6.8), v3(s.x + 0.2, 3.1, s.z + 0.2), 50); });
  // 3: across the aisle: the alligator, mask on the end of his snout, tube round his arm
  add('gator', () => T.s2, (u) => { const s = busSeat('alfonso'); return cab(v3(s.x - 4.6 + u * 0.3, 4.6, s.z - 6.6), v3(s.x + 0.3, 2.9, s.z + 0.4), 50); });
  // 4: the lead watches, does nothing
  add('dead', () => T.hell - 0.05, (u) => { const s = S0(); return cab(v3(s.x + 6.4, 4.4, s.z - 4.6 + u * 0.3), v3(s.x, 3.4, s.z + 0.6), 40); });
  // 5: the exits: she stands in the aisle and points (front, back)
  add('exits', () => T.s3, (u) => cab(v3(1.4, 4.4, -3.2 - u * 0.5), v3(-0.4, 3.1, -11.6), 44));
  // 6: the horse at the back in his EXIT sweater; he nods
  add('horse', () => T.horse1 - 0.12, (u) => cab(v3(1.0, 4.8, 1.8 + u * 1.0), v3(0, 2.8, CAB.benchZ), 46));
  // 7-9: the cushion inserts: hugged; a hat; the vote
  add('hug', () => T.s4, (u) => { const s = S0(); return cab(v3(s.x + 4.2, 4.6, s.z - 6.4 + u * 0.5), v3(s.x + 0.2, 2.9, s.z + 0.5), 46); });
  add('hatC', () => T.hat1 - 0.28, (u) => { const s = S0(); return cab(v3(s.x + 3.4, 5.0, s.z - 6.2), v3(s.x, 3.7, s.z + 0.5), 42 - u * 3); });
  add('vote', () => T.vote - 0.45, (u) => cab(v3(0.7, 5.2, -17.4), v3(-0.9, 3.4, -1.0), 62 - u * 2));
  // 10: the driver turns round: the dodo, the pilot's cap, aviators, a thumbs up
  add('dodo', () => T.dodo1 - 0.12, (u) => { const d = CAB.driver; return cab(v3(d.x + 5.4 - u * 0.4, 4.6, d.z + 3.4 - u * 0.3), v3(d.x + 0.4, 3.0, d.z - 0.3), 46); });
  // 11: outside, low and wide on the street: the wheels fold up, the dust vortex
  add('street', () => T.s6, (u, t) => { const z = Z0 - V0 * Math.min(t, T.lift); return { pos: v3(-26, 3.0, z - 46 + 6 * u), look: v3(0, 6.5, z - 2), fov: 52, focus: v3(0, 0, z) }; });
  // 12: silent: the bus lifts past the rooftops and crosses the sun (the eclipse corona)
  add('climb', () => T.climb, (u, t) => { const b = busAt(T.ecl).p, cam = b.clone().addScaledVector(SUNDIR, -150); cam.y = Math.max(cam.y, 4); return { pos: cam.add(v3(-6 * u, 0, 0)), look: lp3(busAt(t).p, b, 0.6).add(v3(0, 6, 0)), fov: 48, focus: v3(0, 0, busAt(T.lift).p.z) }; });
  // 13: high and wide: the shockwave ring flattens the trees below, the bus climbs away
  add('shock', () => T.shock, (u, t) => { const c = W.ringC; return { pos: c.clone().add(v3(-150, 150 + 30 * u, 210)), look: lp3(c.clone().add(v3(0, 0, -60)), busAt(t).p, 0.35), fov: 54, focus: c.clone().add(v3(0, 0, -40)) }; });
  // 14: inside: every passenger holds the quiz upright; hers is tilted, she straightens it
  add('upright', () => T.s7 - 0.06, (u) => cab(v3(0.7, 4.6, -16.8 + u * 0.5), v3(-1.5, 2.9, -1.5), 56));
  // 15: turbulence: through the windows the fruit storm, lightning; the bus judders, masks sway
  add('stormIn', () => T.s8, (u) => { const s = S0(); return cab(v3(1.2, 4.6, s.z + 3.6), v3(s.x - 4.2, 3.6, s.z - 2.4), 60 - u * 4); });
  // 16: outside: the bus in the storm of giant fruit slices
  add('stormOut', () => T.stormOut, (u, t) => { const b = busAt(t); return { pos: b.p.clone().add(v3(58, 14, -70 - 20 * u)), look: b.p.clone().add(v3(0, 6, 4)), fov: 54, focus: b.p.clone() }; });
  // 17: calm: everyone faces forward; she slowly turns and looks out of the window
  add('window', () => T.s9, (u) => { const s = S0(); return cab(v3(s.x + 5.0 - u * 0.3, 4.6, s.z - 6.2), v3(s.x - 0.4, 3.2, s.z + 0.4), 46 - u * 2); });
  // 18: the teleport: she is in the driver's seat, cap on, hands on the wheel; the dodo calmly does her quiz in her seat
  add('pilot', () => T.tele, (u) => { const d = CAB.driver; return cab(v3(d.x + 3.0, 5.0, d.z - 4.6 + u * 0.3), v3(d.x + 0.3, 2.9, d.z + 4.0), 58); });
  // 19: wide outside over the sea: a slow barrel roll, then a loop
  add('roll', () => T.s11, (u, t) => { const b = busAt(T.roll[1]); return { pos: b.p.clone().add(v3(150, 40, -150)), look: lp3(busAt(t).p, b.p, 0.5).add(v3(0, 18, 0)), fov: 48, focus: busAt(t).p }; });
  // 20: inside during the loop: homework upright, the horse unmoved, the world spinning in the windows
  add('rollIn', () => T.rollIn, (u) => cab(v3(1.0, 5.6, -12.4), v3(0.0, 3.0, CAB.benchZ), 58));
  // 21: over her shoulder through the windscreen: the island, the school, the ringed cafeteria roof
  add('descent', () => T.s12, (u) => { const d = CAB.driver; return cab(v3(d.x + 2.0, 5.4, d.z + 3.2), v3(d.x + 1.8, -1.0, d.z - 30), 58 - u * 4); });
  // 22: CLIMAX: the dive inside the energy dome
  add('dive', () => T.dive, (u, t) => { const p = pad(), c = iw(p.x + 70, p.y + 26, p.z - 70); return { pos: c, look: lp3(W.busP, iw(p.x, p.y, p.z), 0.25), fov: 46 - u * 4, focus: iw(p.x, p.y, p.z), world: true }; });
  // 23: the hold: frozen a metre above the roof (the camera keeps creeping)
  add('freeze', () => T.fr0, (u) => { const p = pad(); return { pos: iw(p.x + 34 - u * 2, p.y + 9, p.z + 30 - u * 2), look: iw(p.x, p.y + 4, p.z), fov: 50, focus: iw(p.x, p.y, p.z) }; });
  // 24: touchdown: crystal fracture, the shockwave across the island
  add('land', () => T.touch, (u) => { const p = pad(); return { pos: iw(p.x + 110 + u * 25, p.y + 46 + u * 10, p.z + 150 + u * 30), look: iw(p.x - 6, p.y - 2, p.z), fov: 52, focus: iw(p.x, p.y, p.z) }; });
  // 25: inside the cafeteria: trays clatter down, dust from the ceiling
  add('trays', () => T.trays, (u) => { const c = CAFE.c; return { pos: iw(c.x + 12, CAFE.floor + 7.0, c.z + 18 - u), look: iw(c.x - 3, CAFE.floor + 2.4, c.z - 6), fov: 60, focus: iw(c.x, CAFE.floor, c.z) }; });
  // 26: very wide: the whole island sailing, a wake behind it
  add('sail', () => T.sail, (u) => { const c = iw(0, 0, 0); return { pos: c.clone().add(v3(-520 + u * 60, 330 - u * 30, 640)), look: c.clone().add(v3(10, 0, -10)), fov: 50, focus: iw(CAFE.c.x, 0, CAFE.c.z) }; });
  // 27: the seagull at the ship's wheel on the school roof turns it and salutes
  add('helm', () => T.helm, (u) => { const h = W.N.helm.position; return { pos: iw(h.x + 7.0, h.y + 6.4, h.z + 15.5 - u), look: iw(h.x, h.y + 3.4, h.z + 3), fov: 44, focus: iw(h.x, h.y, h.z) }; });
  // 28: down the ladder: the cat, the ostrich, the tiger, the alligator still in his mask
  add('ladder', () => T.ladder, (u) => { const l = W.N.ladderP; return { pos: iw(l.x + 15, W.N.cafeFloor + 7.5, l.z + 22 - u * 2), look: iw(l.x - 1, W.N.cafeFloor + 9.5, l.z - 1), fov: 58, focus: iw(l.x, W.N.cafeFloor, l.z) }; });
  // 29: the lead last, leading the horse by its sweater sleeve
  add('horseLead', () => T.horseL, (u) => { const l = W.N.ladderP, hp = W.horsePos || v3(l.x, 0, l.z + 2.4); return { pos: iw(hp.x - 1.6, W.N.cafeFloor + 4.6, hp.z + 12.5), look: iw(hp.x - 1.1, W.N.cafeFloor + 2.9, hp.z + 0.3), fov: 46, focus: iw(hp.x, W.N.cafeFloor, hp.z) }; });
  // 30: at the cafeteria door: the tired cabin-crew smile, she waves the class in
  add('door', () => T.door, (u) => { const d = W.N.doorP; return { pos: iw(d.x + 12, W.N.cafeFloor + 6.0, d.z + 24 - u * 1.2), look: iw(d.x + 3, W.N.cafeFloor + 4.0, d.z + 3), fov: 38, focus: iw(d.x, W.N.cafeFloor, d.z) }; });
  // 31: the cafeteria, the same composition as frame 0: seated, sheets slide in, masks drop. Cut on the masks.
  add('cafe', () => T.pop2 - 0.25, (u) => { const ci = (x, y, z) => W.N.cafeIn.localToWorld(v3(x, y, z)); const r0 = W.N.cafeRows[0]; return { pos: ci(0.7, 4.7, r0 - 8.6 + u * 0.5), look: ci(-1.5, 2.6, r0 + 8.0), fov: 60, focus: ci(0, 4, 0) }; });
  // the extra cuts (Moodreel: one strong image per phrase, ~1-2 s a shot)
  add('masksIn', () => T.masks - 0.1, (u) => { const s = S0(); return cab(v3(s.x + 2.8, 4.7, s.z - 4.6 + u * 0.2), v3(s.x + 0.1, 3.7, s.z + 0.3), 44); });
  add('turnTo', () => T.sub1 - 0.1, (u) => { const s = S0(), a = busSeat('alfonso'); return cab(v3(s.x - 1.0, 4.9, s.z + 1.9 - u * 0.2), v3(a.x, 3.0, a.z - 0.3), 48); });
  add('exitsB', () => T.back - 0.05, (u) => cab(v3(2.4, 4.7, -18.2 + u * 0.4), v3(-1.4, 3.0, 4), 50));
  add('dodoA', () => T.s5, (u) => cab(v3(0.5, 4.9, -7.5 - u * 0.6), v3(-3.6, 3.3, -15.5), 50));
  add('dodoT', () => T.hat2 - 0.2, (u) => { const d = CAB.driver; return cab(v3(d.x + 5.2 - u * 0.3, 4.4, d.z + 1.4), v3(d.x + 0.7, 3.2, d.z - 0.1), 58 - u * 2); });   // from the aisle: the seat back no longer between
  add('uprightC', () => T.upright - 0.1, (u) => { const s = S0(); return cab(v3(s.x + 3.4, 4.6, s.z - 5.2 + u * 0.2), v3(s.x, 3.3, s.z + 0.4), 44); });
  add('windowC', () => T.window - 0.3, (u) => { const s = S0(); return cab(v3(s.x + 2.6, 4.4, s.z + 3.4), v3(s.x - 0.8, 3.6, s.z - 0.4), 42); });
  add('pilotD', () => T.driver - 0.15, (u) => { const s = S0(); return cab(v3(s.x + 3.4, 4.5, s.z - 6.2 + u * 0.3), v3(s.x + 0.1, 2.9, s.z - 0.9), 50); });   // the dodo sits forward of the back now
  add('ladderB', () => T.ladder + 1.4, (u) => { const l = W.N.ladderP; return { pos: iw(l.x + 5.5, W.N.cafeFloor + 3.0, l.z + 9.5), look: iw(l.x, W.N.cafeFloor + 8.0, l.z), fov: 54, focus: iw(l.x, W.N.cafeFloor, l.z) }; });
  add('cafeS', () => T.cafe, (u) => { const ci = (x, y, z) => W.N.cafeIn.localToWorld(v3(x, y, z)); const r0 = W.N.cafeRows[0]; return { pos: ci(1.8, 4.5, r0 - 4.8 + u * 0.3), look: ci(-2.4, 2.6, r0 + 0.4), fov: 46, focus: ci(0, 4, 0) }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}
const CABIN_SHOTS = ['turnTo', 'masksIn', 'exitsB', 'dodoA', 'dodoT', 'uprightC', 'windowC', 'pilotD', 'aisle0', 'leadMask', 'gator', 'dead', 'exits', 'horse', 'hug', 'hatC', 'vote', 'dodo', 'upright', 'stormIn', 'window', 'pilot', 'rollIn', 'descent'];

// clipping probe (clipchk=1): every bus character's vertices (skinned) inside the seat volumes, cabin-local. A box is
// shrunk by its rounding; cushions allow 0.12 of sink. Prints the worst depth per character and volume.
function clipBoxes() {
  if (W.clipBoxes) return W.clipBoxes;
  const B = [], box = (name, w, h, d, x, y, z, sink = 0) => B.push({ name, min: v3(x - w / 2 + 0.1, y - h / 2 + 0.06, z - d / 2 + 0.08), max: v3(x + w / 2 - 0.1, y + h / 2 - 0.06 - sink, z + d / 2 - 0.08) });
  const y = CAB.seatTop;
  [-1, 1].forEach((sd) => CAB.rows.forEach((z, r) => { const w = CAB.seatW, x = sd * (CAB.aisle + w / 2), k = sd < 0 ? 'L' : 'R';
    box(`cush ${k}${r}`, w, 0.45, CAB.seatD, x, y - 0.22, z, 0.12);
    box(`back ${k}${r}`, w, CAB.backH, 0.55, x, y + CAB.backH / 2 - 0.2, z + CAB.seatD / 2 + 0.15);
    if (r === 0 && x > 0) box(`barrier ${k}`, w, 1.9, 0.5, x, 0.95, z - CAB.seatD / 2 - 1.5); }));
  { const wb = CAB.x1 - CAB.x0 - 0.4, z = CAB.benchZ; box('cush bench', wb, 0.45, CAB.seatD, 0, y - 0.22, z, 0.12); box('back bench', wb, CAB.backH, 0.55, 0, y + CAB.backH / 2 - 0.2, z + CAB.seatD / 2 + 0.15); }
  { const d = CAB.driver.clone().add(v3(0, 0, CAB.dBack)), yd = CAB.seatTop + 0.2; box('cush driver', 2.2, 0.5, 1.8, d.x, yd - 0.25, d.z, 0.12); box('back driver', 2.2, 2.9, 0.5, d.x, yd + 1.3, d.z + 1.05); box('guard', 4.0, 2.4, 0.25, -4.3, 1.2, d.z + 2.2); }
  return (W.clipBoxes = B);
}
function cafeBoxes() {   // the cafeteria: bench slabs (no backs) and the tabletops, cafeIn-local
  if (W.cafeBoxes) return W.cafeBoxes;
  const N = W.N, B = [], inv = N.cafeIn.matrixWorld.clone().invert(); N.cafeIn.updateMatrixWorld(true);
  N.cafeRows.forEach((rz, i) => { for (const x of [-4.4, 4.4, -20, 20]) { if (Math.abs(x) > 10 && i === 3) continue;
    B.push({ name: `bench ${x}/${i}`, min: v3(x - 3.4, CAB.seatTop - 0.3 + 0.04, rz + 0.5 - 0.7), max: v3(x + 3.4, CAB.seatTop - 0.04 - 0.1, rz + 0.5 + 0.7) }); } });
  N.tables.forEach((tb, i) => { const bb = new THREE.Box3().setFromObject(tb).applyMatrix4(inv); B.push({ name: 'table' + i, min: v3(bb.min.x + 0.05, bb.max.y - 0.12, bb.min.z + 0.05), max: v3(bb.max.x - 0.05, bb.max.y - 0.02, bb.max.z - 0.05) }); });
  return (W.cafeBoxes = B);
}
function clipCheck(t, cafe = false) {
  const N = W.N, B = cafe ? cafeBoxes() : clipBoxes(), p = v3(), out = [], SP = cafe ? N.cafeIn : N.cabin;
  const wh = N.cabin.wheel, inv = new THREE.Matrix4();
  const inCab = (o) => { for (let q = o; q; q = q.parent) { if (!q.visible) return false; if (q === SP) return true; } return false; };
  const who = Object.entries(W.V).filter(([, v]) => inCab(v.root)).map(([id, v]) => [id, v.model]);
  if (inCab(W.lead.root)) who.push(['lead', W.lead.root]);
  SP.updateMatrixWorld(true); const toCab = SP.matrixWorld.clone().invert(); wh.updateMatrixWorld(true);
  const toWh = wh.matrixWorld.clone().invert().multiply(SP.matrixWorld);
  for (const [id, root] of who) {
    const worst = {};
    root.traverse((o) => { if (!o.isMesh || !o.visible || o.userData.noAO) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 4000));
      for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld).applyMatrix4(toCab);
        for (const b of B) { if (p.x > b.min.x && p.x < b.max.x && p.y > b.min.y && p.y < b.max.y && p.z > b.min.z && p.z < b.max.z) {
          const dp = Math.min(p.x - b.min.x, b.max.x - p.x, p.y - b.min.y, b.max.y - p.y, p.z - b.min.z, b.max.z - p.z); if (!worst[b.name] || dp > worst[b.name][0]) worst[b.name] = [dp, (o.geometry.boundingBox || o.geometry.computeBoundingBox() || o.geometry.boundingBox).getSize(v3()).toArray().map((x) => x.toFixed(2)).join('x') + ':' + ([].concat(o.material)[0].color ? [].concat(o.material)[0].color.getHexString() : '') + ':' + (o.name || [o.parent, o.parent && o.parent.parent, o.parent && o.parent.parent && o.parent.parent.parent].map((q) => (q && (q.name || q.type)) || '').join('<')) + '@' + p.toArray().map((x) => x.toFixed(2)).join(',')]; } }
        if (cafe) continue; const q = p.clone().applyMatrix4(toWh), rr = Math.hypot(q.x, q.y);   // the wheel: a torus (1.05, tube 0.11), hub and column
        const dt = Math.hypot(rr - 1.05, q.z); if (dt < 0.11) { const dp = 0.11 - dt; if (!worst.wheel || dp > worst.wheel[0]) worst.wheel = [dp, o.name + '@' + p.toArray().map((x) => x.toFixed(2)).join(',')]; }
        if (rr < 0.32 && Math.abs(q.z) < 0.15) { if (!worst.hub) worst.hub = [0.1, o.name]; } } });
    Object.entries(worst).forEach(([b, [dp, mn]]) => out.push(`${id}/${b}:${dp.toFixed(2)}(${mn})`));
  }
  if (who.length) console.warn(cafe ? 'CLIP cafe' : 'CLIP', t.toFixed(2), out.length ? out.join(' ') : 'none');
}
function renderAt(t) {
  const N = W.N;
  const storm = smooth(T.storm[0], T.storm[0] + 0.3, t) * (1 - smooth(T.storm[1] - 0.4, T.storm[1], t));
  setWorld(t); W.scene.updateMatrixWorld(true);
  if (Q.get('hide')) Q.get('hide').split(',').forEach((k) => { const o = W[k] ?? W.N[k]; [].concat(o || []).forEach((x) => { (x.mesh || x).visible = false; }); });   // debug
  // which shot (the shots read the bus's place); the cast poses next (the shots don't frame them by their poses)
  W.alfonsoHead = null;
  poseVillagers(t); poseLead(t);
  W.scene.updateMatrixWorld(true);
  { const h = bone(W.V.alfonso, 'Head'); if (h) W.alfonsoHead = h.getWorldPosition(v3()); }
  if (Q.get('clipchk')) { clipCheck(t); clipCheck(t, true); }
  masksAt(t);
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); const w = Q.get('dbgw') === '1'; if (Q.get('dbgw') === 'cafe') { const ci = (x, y, z) => W.N.cafeIn.localToWorld(v3(x, y, z)); sh = { ...sh, pos: ci(o[0], o[1], o[2]), look: ci(o[3], o[4], o[5]), fov: o[6] || 50, up: null, focus: ci(o[3], o[4], o[5]) }; } else sh = w ? { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50, up: null, focus: v3(o[3], o[4], o[5]) } : { ...sh, pos: cw(o[0], o[1], o[2]), look: cw(o[3], o[4], o[5]), fov: o[6] || 50, up: cup(), focus: cw(0, 4, 0) }; } }
  const inCab = CABIN_SHOTS.includes(sh.name);
  // light: outside, the bright day (stormy in the turbulence); inside, less sky light so the sun through the windows models the faces
  let env = mixP(ENV0, ENV_STORM, storm);
  if (inCab || ['trays', 'cafe', 'cafeS'].includes(sh.name)) env = { ...env, hemiI: env.hemiI * 0.42, amb: env.amb * 0.45, envI: 0.16, bounce: 0.22, sunI: env.sunI * 1.15 };
  applyEnv(ctx, env);
  W.up = sh.up || null; W.focus = sh.focus || null;
  ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.up.set(0, 1, 0); ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld();
  W.cam = sh.pos.clone();
  // what is shown: the cabin inside, or the bus outside; the street until the bus is out over the sea
  N.cabin.visible = inCab; N.busX.visible = !inCab || Q.get('both') === '1';
  N.street.visible = t < T.cruise + 1.5;
  N.island.visible = t > T.s12 - 0.5;
  N.cafe.fill.forEach((l) => { l.intensity = ['trays', 'cafe', 'cafeS'].includes(sh.name) ? 40 : 0; });
  propsAt(t, sh);
  puffs(t);
  // the sky plates darken in the storm
  W.skyP.U.gain.value = lerp(1.0, 0.42, storm) * (1 + 0.6 * (W.boltFlash || 0) * storm);
  // optical post: the eclipse corona, the teleport wash, the crystal-fracture touchdown, shockwaves
  const im = W.impact, u = im.uniforms; K.resetImpactPostUniforms(im); u.uTime.value = t;
  const two = (a) => t >= a && t < a + 2 / 60;
  if (sh.name === 'climb') { K.setImpactTargetWorldPos(im, ctx.camera.position.clone().addScaledVector(SUNDIR, 1200), ctx.camera); u.uImpactMode.value = 2; u.uImpactFrame.value = two(T.ecl) ? 1 : 0; const sw = K.remap(t, T.ecl, T.ecl + 0.7); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.035 * (1 - sw) : 0; }
  if (sh.name === 'shock') { K.setImpactTargetWorldPos(im, W.ringC, ctx.camera); const sw = K.remap(t, T.shock - 0.1, T.shock + 0.9); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.05 * (1 - sw) : 0; }
  if (sh.name === 'pilot') { const k = 1 - smooth(T.tele, T.tele + 0.35, t); u.uColorWash.value = k; u.uFlash.value = 0.5 * (1 - smooth(T.tele, T.tele + 0.12, t)); }
  if (sh.name === 'dive' && !Q.get('nohaze')) u.uHeatHaze.value = 0.5 * smooth(T.dive, T.dive + 0.5, t);
  if (sh.name === 'land') { K.setImpactTargetWorldPos(im, iw(CAFE.c.x, W.N.roofY + 2, CAFE.c.z), ctx.camera); u.uImpactMode.value = 3; u.uImpactFrame.value = two(T.touch) ? 1 : 0;
    const sw = K.remap(t, T.touch, T.touch + 0.8); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = sw > 0 && sw < 1 ? 0.06 * (1 - sw) : 0; }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.lift, 0.6, 0.5), sk(T.touch, 0.5, 1.1), sk(T.trays, 0.4, 0.5), sh.name === 'stormIn' ? 0.35 * storm : 0, sh.name === 'stormOut' ? 0.25 * storm : 0);
  const flash = sh.name.startsWith('storm') ? 0.18 * (W.boltFlash || 0) * storm : 0;
  if (Q.get('dbgbones')) { const b = bone(W.V.dodo, 'Arm_1_R'); let sk = null; W.V.dodo.model.traverse((o) => { if (o.isSkinnedMesh && !sk) sk = o.skeleton; }); console.warn('ARM2', JSON.stringify(b.quaternion.toArray().map((x) => +x.toFixed(3))), sk && sk.bones.includes(b), sk && sk.bones.map((x) => x.name).filter((n) => /Arm_1_R/.test(n)).join('/')); }
  if (Q.get('dbgc')) console.warn('CUSH', t.toFixed(2), window.__dbgC(), 'lead', W.leadCushion.visible, W.leadCushion.parent && W.leadCushion.parent.name, JSON.stringify(W.leadCushion.getWorldPosition(v3()).toArray().map((x) => +x.toFixed(2))), JSON.stringify(H(W.lead).toArray().map((x) => +x.toFixed(2))));
  frame(ctx, t, sh, { steady: !['street', 'stormOut', 'roll', 'sail'].includes(sh.name), shake, flash, flashColor: '#e8eeff', shadowSpan: inCab ? 40 : ['street', 'shock', 'climb'].includes(sh.name) ? 160 : ['sail', 'land', 'dive'].includes(sh.name) ? 140 : 60, captionsOff: T.end - 0.02 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep762', { look: 'pro', avatars: [LEAD] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.2; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '84px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #6dff7e; } #cap .orange { color: #ff9f2e; }'; document.head.appendChild(st); }
  // camera roll comes from the cabin in cabin shots; the sun's shadow box follows the shot's subject (the cabin can be 300 up)
  { const cu = camera.up, set0 = cu.set.bind(cu); cu.set = (x, y, z) => (W.up ? set0(W.up.x, W.up.y, W.up.z) : set0(x, y, z));
    const sT = ctx.sun.target.position, sP = ctx.sun.position, cT = sT.copy.bind(sT), cP = sP.copy.bind(sP);
    sT.copy = (v) => cT(W.focus || v); sP.copy = (v) => cP(W.focus || v); }
  ctx.sky.mesh.visible = false;
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'bored', 'smirk', 'nervous', 'sleepy', 'blink']);
  await loadVillagers(VILS);
  const N = await popSets(scene); W.N = N;
  // the sky: Ponlai's clear-day plates (six turns), the sun front-left of the bus's heading
  const plates = [];
  for (let i = 0; i < 6; i++) { try { plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60 + PLATE_OFF, pitch: 10, fov: 54, aspect: 16 / 9, gain: 1 }); } catch { /* not made */ } }
  W.skyP = skyDome(scene, plates, { gain: 1.0 });
  // the lead
  U.skinGlow = 0.12;
  const c = makeCharacter({ avatar: LEAD, alti: true, skin: '#f2c79a', caustic: false, scale: QS });
  scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c); W.lead = c;
  U.skinGlow = 0.1;
  { rs(c); c.root.position.set(0, 0, 0); c.root.rotation.y = 0; c.root.updateMatrixWorld(true); W.sx = Math.sign(c.arms[0].getWorldPosition(v3()).x) || 1; }
  // the seat height that seats her with thighs level and feet on the floor
  CAB.seatTop = c.m.foot + c.m.shin - 0.46 * QS + 0.05;
  const box = new THREE.Box3().setFromObject(c.root); W.leadH = box.max.y - box.min.y;
  console.warn('lead', JSON.stringify(c.m), 'height', W.leadH.toFixed(2), 'seatTop', CAB.seatTop.toFixed(2));
  N.makeCabin();
  // the villagers: ~0.8 of her height
  const VU = 0.8 * W.leadH / 1.0;
  W.V = {}; for (const id of VILS) { const v = makeVillager(id, { unit: VU }); v.bones = {}; scene.add(v.root); W.V[id] = v; }
  console.warn('villager clips', W.V.dodo.clips.join(','), 'bones', (() => { const n = []; W.V.dodo.model.traverse((o) => { if (o.isBone && n.length < 40) n.push(o.name); }); return n.join(','); })());
  const matNames = (v) => { const n = new Set(); v.model.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => n.add(m.name)); }); return [...n].join(','); };
  console.warn('colton mats', matNames(W.V.colton), '| alfonso mats', matNames(W.V.alfonso), '| dodo mats', matNames(W.V.dodo));
  if (Q.get('dbgbones')) { const names = []; W.V.dodo.model.traverse((o) => { if (o.isBone) names.push(o.name); }); console.warn('DODOBONES', names.join(',')); }
  W.armBone = Q.get('armbone') || 'arm';
  W.armAxis = Q.get('armaxis') || 'z'; W.armUp = +(Q.get('armup') || 1.9);
  // anchor points on the villagers, measured from their skinned vertices (seated at the origin, facing +z)
  const scan = (v, pred, step = 2) => { v.root.position.set(0, 0, 0); v.root.rotation.set(0, 0, 0); v.body('sit', 0).fx({}); v.root.updateMatrixWorld(true); const out = [], p = v3();
    v.model.traverse((o) => { if (!o.isMesh) return; const mats = [].concat(o.material), geo = o.geometry, idx = geo.index, n = geo.attributes.position.count;
      const groups = geo.groups.length ? geo.groups : [{ start: 0, count: idx ? idx.count : n, materialIndex: 0 }];
      for (const gr of groups) { const mn = (mats[gr.materialIndex] || mats[0]).name; for (let k = gr.start; k < gr.start + gr.count; k += step) { const i = idx ? idx.getX(k) : k; o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld); if (pred(p, mn)) out.push(p.clone()); } } });
    return out; };
  const pick = (pts, key) => pts.reduce((a, b) => (key(b) > key(a) ? b : a));
  const avg = (pts) => pts.reduce((a, b) => a.add(b), v3()).multiplyScalar(1 / Math.max(1, pts.length));
  const att = (v, bn, obj, world) => { const b = bone(v, bn); v.root.updateMatrixWorld(true); b.add(obj); obj.position.copy(b.worldToLocal(world.clone())); const ws = b.getWorldScale(v3()); obj.scale.multiply(v3(1 / ws.x, 1 / ws.y, 1 / ws.z)); const bq = b.getWorldQuaternion(new THREE.Quaternion()).invert(); obj.quaternion.premultiply(bq); return obj; };
  // each villager's seated depth (sit pose at the origin facing +z): how far the back / tail reaches behind the root
  for (const [id, v] of Object.entries(W.V)) { const pts = scan(v, () => true, 3); let z0 = 1e9, z1 = -1e9, x0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const q of pts) { z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); x0 = Math.min(x0, q.x); x1 = Math.max(x1, q.x); y1 = Math.max(y1, q.y); }
    v.sitBack = -z0; v.sitFront = z1; v.sitBand = [0, 1, 2, 3, 4].map((b) => { const q = pts.filter((p) => p.y >= b && p.y < b + 1); return q.length ? [-Math.min(...q.map((p) => p.z)), Math.max(...q.map((p) => p.z))] : [0, 0]; });
    if (Q.get('dbgsit')) console.warn('sitband', id, v.sitBand.map((b, i) => `y${i}:${b[0].toFixed(2)}/${b[1].toFixed(2)}`).join(' ')); if (Q.get('dbgsit')) console.warn('sitext', id, 'back', (-z0).toFixed(2), 'front', z1.toFixed(2), 'x', x0.toFixed(2), x1.toFixed(2), 'top', y1.toFixed(2)); }
  // the dodo: his own cap off, a pilot's cap on the crown, aviators over the eyes
  { const v = W.V.dodo; const all = scan(v, () => true); const eyes = scan(v, (p, mn) => /eye/i.test(mn), 1);
    const crown = pick(scan(v, (p, mn) => !/cap/i.test(mn)), (p) => p.y), ec = avg(eyes), front = pick(eyes, (p) => p.z);
    v.model.traverse((o) => { if (o.isMesh && [].concat(o.material).some((m) => /cap/i.test(m.name))) o.visible = false; });
    console.warn('dodo crown', JSON.stringify(crown.toArray().map((x) => +x.toFixed(2))), 'eyes', JSON.stringify(ec.toArray().map((x) => +x.toFixed(2))), 'front', front.z.toFixed(2), 'h', v.height.toFixed(2), all.length);
    W.dodoCap = att(v, 'Head', pilotCap(+(Q.get('capr') || 0.62)), crown.clone().add(v3(0, -0.54 + +(Q.get('capy') || 0), 0)));
    W.dodoAv = att(v, 'Head', aviators(+(Q.get('avw') || 0.6)), v3(0, ec.y, front.z + 0.04)); }
  // the substitute's snout tip (the mask goes on its end), in his head's frame
  { const v = W.V.alfonso, h = v.height; const sn = scan(v, (p) => p.y > h * 0.55, 1); const tip = pick(sn, (p) => p.z), near = avg(sn.filter((p) => p.z > tip.z - 0.12));
    v.root.updateMatrixWorld(true); W.snoutL = bone(v, 'Head').worldToLocal(near.clone()); console.warn('snout', JSON.stringify(near.toArray().map((x) => +x.toFixed(2))), 'h', h.toFixed(2)); }
  // the horse's chest (the EXIT badge)
  { const v = W.V.colton, h = v.height; const ch = scan(v, (p, mn) => /cloth/i.test(mn) && p.y > h * 0.3 && p.y < h * 0.6, 1); W.chest = ch.length ? pick(ch, (p) => p.z) : v3(0, h * 0.45, h * 0.15);
    console.warn('chest', JSON.stringify(W.chest.toArray().map((x) => +x.toFixed(2))), 'h', h.toFixed(2)); }
  // the dodo's pilot cap and aviators; the horse's EXIT badge and green glow; the lead's cap (for later)
  { const v = W.V.colton; const bd = att(v, bone(v, 'Spine_3') ? 'Spine_3' : 'Spine_2', exitBadge(+(Q.get('bdw') || 1.1)), W.chest.clone().add(v3(0, 0, 0.05))); W.badge = bd;
    W.exitLight = new THREE.PointLight('#5dff8a', 6, 7, 1.6); att(v, 'Spine_3', W.exitLight, W.chest.clone().add(v3(0, 0.3, 0.9)));
    // his sweater green (the shirt material), faintly glowing
    v.model.traverse((o) => { if (!o.isMesh) return; [].concat(o.material).forEach((m) => { if (/top|shirt|cloth|tops|body_?c/i.test(m.name)) { m.color = new THREE.Color('#2f9e58'); m.emissive = new THREE.Color('#0c5a26'); m.emissiveIntensity = 0.35; } }); }); }
  { const v = W.V.alfonso; v.model.traverse((o) => { if (!o.isMesh) return; [].concat(o.material).forEach((m) => { if (/top|shirt|cloth|tops/i.test(m.name)) { m.color = new THREE.Color('#b9874e'); } }); }); }
  { const cp = pilotCap(0.82); c.head.add(cp); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && !cp.getObjectById(o.id)) hb.expandByObject(o); });
    const top = c.head.worldToLocal(v3((hb.min.x + hb.max.x) / 2, hb.max.y, (hb.min.z + hb.max.z) / 2)); cp.position.set(top.x, top.y - 0.55 + +(Q.get('lcy') || 0), top.z); cp.scale.setScalar(1 / QS); W.leadCap = cp; cp.visible = false; }
  // quiz sheets: hers, one per villager; cushions
  W.leadSheet = quizSheet(); c.root.add(W.leadSheet);
  W.sheetPose = (sh, up, tilt) => {   // on her lap (up 0) or held vertically at arm's length (up 1), tilted (radians about her view)
    const lap = v3(0, CAB.seatTop + 0.75, 1.15), hold = v3(0, CAB.seatTop + 2.55, 1.9);
    sh.position.copy(lp3(lap, hold, up)); sh.rotation.set(lerp(1.15, 0, up), Math.PI, lerp(0, tilt, up));
  };
  W.sheetSlide = (sh, t, d, v) => {   // the cafeteria: it slides across the table into place in front of them
    const u = smooth(T.period - 0.1 + d, T.period + 0.45 + d, t);
    if (v) { sh.position.set(0, W.N.tableTop + 0.06 - v.root.position.y, lerp(5.5, 2.2, u)); sh.rotation.set(-Math.PI / 2, 0, 0); }
    else { sh.position.set(0, W.N.tableTop + 0.06, lerp(5.0, 2.3, u)); sh.rotation.set(Math.PI / 2, Math.PI, 0); }
  };
  W.sheets = {}; W.cushions = {};
  for (const id of ['alfonso', 'tangy', 'queenie', 'rolf', 'colton', 'dodo', 'raymond', 'ankha', 'sprocket']) { const s = quizSheet(1.3, 1.7); W.V[id].root.add(s); W.sheets[id] = s; }
  for (const id of ['alfonso', 'tangy', 'queenie', 'rolf', 'colton']) { const cu2 = cushion(1.7, 1.2, 0.4); W.V[id].root.add(cu2); W.cushions[id] = cu2; }
  W.holdSheet = (v, id, t, low = false) => {   // on the lap; held upright for "keep your homework in the upright position"
    const s = W.sheets[id], up = low ? 0 : smooth(T.s7 - 0.1, T.s7 + 0.3, t) * (1 - smooth(T.s8 + 1.2, T.s8 + 1.6, t));
    if (t >= T.s4 && t < T.s5) return;
    s.visible = true; const h = v.height;
    s.position.copy(lp3(v3(0, h * 0.42, h * 0.32), v3(0, h * 0.62, h * 0.55), up)); s.rotation.set(lerp(-1.0, 0, up), 0, 0);
    if (up > 0) { armUp(v, 'L', up * 0.45, -0.9); armUp(v, 'R', up * 0.45, -0.9); }
  };
  W.cushionV = (v, id, t) => {   // the vote: every passenger raises a cushion high
    const cu2 = W.cushions[id]; if (!cu2) return; const k = smooth(T.vote - 0.35, T.vote - 0.05, t) * (1 - smooth(T.s5 - 0.05, T.s5, t));
    if (t < T.s4 || t >= T.s5) return;
    cu2.visible = true; const h = v.height;
    cu2.position.set(0, lerp(h * 0.45, h * 1.15, k), lerp(h * 0.3, h * 0.05, k)); cu2.rotation.set(lerp(-1.2, 0, k), 0, 0);
    if (k > 0) { armUp(v, 'L', k, 0.1); armUp(v, 'R', k, 0.1); }
  };
  W.leadCushion = cushion(2.1, 1.5, 0.5); scene.add(W.leadCushion);
  window.__dbgC = () => Object.entries(W.cushions).map(([k, c]) => k + ':' + c.visible + ':' + JSON.stringify(c.getWorldPosition(v3()).toArray().map((x) => +x.toFixed(1)))).join(' ');
  W.placeCushion = (p, rx, rz = 0, ry = 0) => { into(W.leadCushion, W.lead.root.parent); W.lead.root.parent.updateWorldMatrix(true, false); W.leadCushion.position.copy(W.lead.root.parent.worldToLocal(p.clone())); W.leadCushion.rotation.set(rx, ry, rz, 'YXZ'); };
  // the masks: one above every bus seat, the same above every cafeteria seat
  const busSeats = []; CAB.rows.forEach((z) => { for (const k of ['LW', 'LA', 'RA', 'RW']) busSeats.push(v3(CAB.seats[k], 0, z)); }); for (const x of [-4, 0, 4]) busSeats.push(v3(x, 0, CAB.benchZ));
  W.busMasks = busSeats.map((s, i) => { const pivot = v3(s.x, CAB.H - 0.05, s.z - 1.05), m = oxyMask(0.46); N.cabin.add(m); const hatch = N.cabin.addHatch(pivot.clone().add(v3(0, 0.02, 0)));
    return { obj: m, pivot, hatch, len: CAB.H - 0.05 - (CAB.seatTop + 3.6), seat: s, visible: true, i }; });
  // the lead's mask: grabbed, fitted on her face, worn with its tube up to the hatch until the dodo turns round
  W.leadMaskI = busSeats.findIndex((s) => Math.abs(s.x - CAB.seats.LA) < 0.1 && s.z === CAB.rows[0]);
  { const m = W.busMasks[W.leadMaskI];
    m.override = (t, end) => {
      if (t < T.masks - 0.15 || t >= T.s5) return null;
      const c = W.lead; c.root.updateMatrixWorld(true);
      const hd = H(c), fq = c.head.getWorldQuaternion(new THREE.Quaternion()), fwd = v3(0, 0, 1).applyQuaternion(fq);
      const faceP = hd.clone().addScaledVector(fwd, 0.78).add(v3(0, -0.42, 0));
      const hand = c.elbow[1].localToWorld(v3(0, -c.J.fa * 1.05, 0));
      const fit = smooth(T.mask - 0.55, T.mask + 0.05, t);
      const pW = lp3(hand, faceP, fit), fW = lp3(v3(0, -1, 0), fwd.clone().negate(), fit).normalize();
      const inv = W.N.cabin.quaternion.clone().invert();
      W.N.cabin.updateWorldMatrix(true, false); return { end: W.N.cabin.worldToLocal(pW), face: fW.applyQuaternion(inv) };
    }; }
  // the substitute's mask on the end of his snout, the tube coiled round his forearm
  { const ai = busSeats.findIndex((s) => Math.abs(s.x - CAB.seats.RA) < 0.1 && s.z === CAB.rows[0]), m = W.busMasks[ai];
    m.override = (t) => {
      if (t < T.s1 - 0.5) return null;
      const v = W.V.alfonso, hd = bone(v, 'Head'); v.root.updateMatrixWorld(true);
      const fw = v3(0, 0, 1).applyQuaternion(v.root.getWorldQuaternion(new THREE.Quaternion()));
      const tip = hd.localToWorld(W.snoutL.clone()).addScaledVector(fw, 0.12);
      const inv = W.N.cabin.quaternion.clone().invert();
      W.N.cabin.updateWorldMatrix(true, false); return { end: W.N.cabin.worldToLocal(tip), face: fw.clone().negate().applyQuaternion(inv) };
    };
    // the coil: a helix of the clear tube round his right forearm
    const pts = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI * 2 * 3; pts.push(v3(Math.cos(a) * 0.32, -0.15 - i / 60 * 0.9, Math.sin(a) * 0.32)); }
    const coil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.05, 6), new THREE.MeshStandardMaterial({ color: '#e8f2f4', roughness: 0.25, transparent: true, opacity: 0.8 }));
    const fa = bone(W.V.alfonso, 'Arm_2_R') || bone(W.V.alfonso, 'Arm_1_R'); fa.add(coil); const ws = fa.getWorldScale(v3()); coil.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); W.coil = coil; }
  // the cafeteria masks
  W.cafeMasks = busSeats.map((s, i) => {
    const row = CAB.rows.indexOf(s.z), z = row >= 0 ? N.cafeRows[Math.min(3, row)] + 0.5 : N.cafeRows[3] + 0.5, x = row >= 0 ? (N.cafeSeats[Object.keys(CAB.seats).find((k) => CAB.seats[k] === s.x)] ?? s.x) : s.x;
    const pivot = v3(x, CAFE.h - 0.8, z - 1.05), m = oxyMask(0.46); N.cafeIn.add(m);
    const hatch = new THREE.Group(); hatch.position.copy(pivot).add(v3(0, 0.02, 0)); N.cafeIn.add(hatch); const hole = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 1.0), new THREE.MeshStandardMaterial({ color: '#3a3a36' })); hatch.add(hole);
    const flap = new THREE.Group(); flap.position.set(0, 0, -0.5); hatch.add(flap); const fm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 1.0), new THREE.MeshStandardMaterial({ color: '#ece6d4' })); fm.position.z = 0.5; flap.add(fm); hatch.flap = flap;
    return { obj: m, pivot, hatch, len: CAFE.h - 0.8 - (CAB.seatTop + 3.6) };
  });
  N.cafeFloor = CAFE.floor;
  // the fruit storm: giant slices round the bus
  W.fruit = new THREE.Group(); scene.add(W.fruit);
  const kinds = ['orange', 'apple', 'cherry', 'orange', 'melon', 'apple'];
  for (let i = 0; i < 46; i++) { const f = fruitSlice(kinds[i % kinds.length]); const side = i % 2 ? 1 : -1;
    f.userData = { x: side * (16 + R(i) * 70), y: -26 + R(i + 1) * 60, z0: R(i + 2) * 620, s: 3.5 + R(i + 3) * 6, w: (R(i + 4) - 0.5) * 3, r0: R(i + 5) * 6 }; W.fruit.add(f); }
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.4, 4.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  W.bolts = [0, 1, 2].map(() => { const b = K.createLightningStrip(28, boltMat); scene.add(b.mesh); b.mesh.frustumCulled = false; return b; });
  const tex = K.createVfxTextureAtlas(false);
  W.vortex = new THREE.Mesh(K.createPolarRingGeometry(0.4, 4.2, 96, 12, 0.15), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap })); scene.add(W.vortex);
  W.dome = new THREE.Mesh(K.createEnergyDomeGeometry(1), K.createEnergyDomeMaterial(tex.noise)); scene.add(W.dome); W.dome.frustumCulled = false;
  { const dm = W.dome.material, q = Q.get('domedbg') || '';   // debug: domedbg=f (front faces) / b (back) / a (additive) / s (opaque red)
    if (q.includes('f')) dm.side = THREE.FrontSide; if (q.includes('b')) dm.side = THREE.BackSide;
    if (q.includes('a')) dm.blending = THREE.AdditiveBlending; if (q.includes('s')) { dm.transparent = false; dm.fragmentShader = 'void main(){ gl_FragColor = vec4(1.0, 0.0, 0.0, 1.0); }'; } }
  W.ringC = v3(0, 0, Z0 - V0 * T.lift);
  W.smoke = smoke(scene, 420);
  // sprites keep three's own fog chunk off: heightFog's fog_vertex reads 'transformed', which the sprite shader lacks (the
  // smoke puffs failed to compile and never drew)
  if (!Q.get('oldsprite')) scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  W.glove = thumbGlove(); W.N.cabin.add(W.glove); W.glove.visible = false;
  // the see-through VFX stay out of the GTAO pass (look.js draws every mesh into its depth / normal buffer unless
  // userData.noAO): the dome's shell went into it as a solid surface in front of the sky and the AO painted a black
  // crescent along its edge (final 392, 44.3-45.3 s)
  [W.dome, W.vortex, ...W.bolts.map((b) => b.mesh)].forEach((m) => { m.userData.noAO = true; });
  // but the sea IN it: popquiz762's sea() opts out, so GTAO saw the island mesh's submerged rim against empty depth and
  // inked it as a thin dark arc through the water (sail / ladder shots in 392)
  if (!Q.get('seanoao')) W.N.sea.userData.noAO = false;
  W.shots = shots();
  // the Ponlai finish on every shot: a sea-level height haze (thin above ~100 units, nothing inside the cabin), metered
  // exposure, local tone, shadow contrast and a gentle daylight grade (warm highs, cool shadows, colour kept vivid)
  W.hf = heightFog(scene, { colour: '#cddff0', density: +(Q.get('hfd') || 0.0011), top: 2.0, falloff: 0.014 });
  W.pl = installPonlai(ctx, { key: 0.24, strength: 0.4, maxEV: 0.6,
    localTone: { hinge: 0.2, high: 0.26, low: 0.16, width: 100 }, shadowContrast: { pivot: 0.05, slope: 0.1 },
    lut: { white: [1.0, 0.995, 0.985], shadows: { tint: [-0.004, 0.002, 0.012], sat: 0.96 }, mids: { tint: [0.004, 0.002, -0.002], sat: 1.04 }, highs: { tint: [0.01, 0.006, -0.006], sat: 0.97 },
      contrast: 0.08 } });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  // no ghosting: Ponlai's local-tone base (16 taps on two rings, not edge-aware) drew shifted pale copies of dark
  // silhouettes into the sky round them (the halo seen on ep761). Here the base is edge-aware: 24 taps on three rings,
  // each weighted by how close its log luminance is to the pixel's (a bilateral, sigma 0.8 stop), so the sky never
  // averages in a character or a roof. ep762 only (ponlook.js is shared).
  { const m = W.pl.hdr.material, re = /float b = 0\.0, w = 0\.0;[\s\S]*?b = b \/ w \* 0\.75 \+ log2\(L\) \* 0\.25;/;
    if (!re.test(m.fragmentShader)) console.warn('ponlook halo patch: pattern not found');
    else if (!Q.get('oldlt')) { m.fragmentShader = m.fragmentShader.replace(re, `float lc = log2(L), b = lc, w = 1.0;
      for (int i = 0; i < 24; i++) { float k = mod(float(i), 3.0); float a = float(i) * 0.2618 + k * 0.37;
        float r = k < 0.5 ? width : (k < 1.5 ? width * 0.6 : width * 0.3);
        vec2 o = px * r * vec2(cos(a), sin(a)); float l = log2(max(luma(texture2D(tDiffuse, vUv + o).rgb * ev), 1e-5));
        float dl = l - lc, wt = exp(-dl * dl * 0.78); b += l * wt; w += wt; }
      b = b / w * 0.75 + lc * 0.25;`); m.needsUpdate = true; } }
  if (Q.get('nolt')) { W.pl.hdr.uniforms.high.value = 0; W.pl.hdr.uniforms.low.value = 0; }   // debug: the local tone off (halo checks)
  { const q = Q.get('domedbg') || ''; if (q.includes('n')) W.pl.hdr.enabled = false; if (q.includes('i')) W.impact.enabled = false; if (q.includes('l')) W.pl.lut.enabled = false;
    if (q.includes('o')) ctx.composer.passes.forEach((p) => { const n = p.constructor && p.constructor.name; if (n !== 'RenderPass' && n !== 'OutputPass') p.enabled = false; });
    ctx.composer.passes.forEach((p) => { const n = p.constructor && p.constructor.name; if ((q.includes('g') && n === 'GTAOPass') || (q.includes('b') && n === 'UnrealBloomPass')) p.enabled = false; });
    if (q.includes('w')) W.dome.material.wireframe = true; if (q.includes('z')) W.dome.renderOrder = 100; console.warn('passes', ctx.composer.passes.map((p) => (p.constructor && p.constructor.name) + ':' + p.enabled).join(' ')); }
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => +x.toFixed(2)) : +v.toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__ep762 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, 0.4, T);
}
