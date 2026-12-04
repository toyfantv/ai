// OddTilt remake: "How you invented the fan" (YouTube Short lEk-6QyFNd4), 30.1 s on the reference's own audio, 9:16.
// A caveman sweats on a log in a savanna camp; he waves a giant leaf at himself (not doing much: he flings it at the lens); four
// big leaves pop onto a stick on a lashed tripod and he cranks it ("Clever!": a grey world, the fan in colour); his arm tires,
// the crank slows; two cooling towers burst up out of the plain behind the teepees, a cable snakes in, a red motor pops onto the
// stick, a zap runs down the cable and the fan spins up (wind, blowing leaves); his friend walks in and sticks his fingers in the
// blades (the rotor jams, one impact frame, a toon-blood fleck), hops with his fingers in his mouth; a cage of cane rings and ribs
// pops on in a wave ("Much better!": the cage in colour); the friend complains (fists up on "F*CKING"), wipes the sweat off; gears
// pop on and swing the fan side to side; the two of them, arms out, blown all day.
// Set: engine/fan883.js (Polyfork olive trees, hollow log, grass tufts, rocks, pots, campfire ring; code-built teepees, fan,
// cage, gears, motor, cable, cooling towers). No Ponlai (vivid, clear look: memory threejs-no-ghosting-vivid).
// Anti-ghosting: render --samples 1 (no shutter, no accumulation), every on/off keyed on the frame's own time tq, no crossfades,
// opaque meshes stay opaque.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { splashes } from '../engine/castle781.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadSet883, camp, fanRig, bigLeaf, cableMesh, leafGeo, FAN } from '../engine/fan883.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.has(k) ? Number(Q.get(k)) : d);
const QS = 0.93, QT = 0.93 * 1.06;
const YOU = 'farm_caveman_ug', FR = 'farm_caveman_tall';
const ENV = { ...DAY, ...P({ top: '#3d86de', horizon: '#cfe3f3', haze: '#d6e4ee', sunColor: '#fff2dc', hemiSky: '#dcebff', hemiGround: '#9a8a5c' }),
  sunDir: v3(-0.42, 0.72, 0.55), sunI: 3.0, sunDisc: 0, hemiI: 0.85, amb: 0.16, envI: 0.45, exposure: 1.05, bloom: 0, vig: 0, saturation: 1.3, contrast: 1.12,
  clarity: 0.42, bounce: 0.45, fogNear: 3000, fogFar: 9000, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep825; per-character scale c.q) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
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
  c.hips.position.y = (m.foot + m.thigh * Math.cos(Math.abs(a0)) + m.shin * Math.cos(k0 - Math.abs(a0)) + (0.16 + Math.abs(Math.cos(ph)) * 0.08) * amp) / c.q;
}
// sitting on the log: thighs forward, knees bent; the seat of the hips on seatY
function sit(c, seatY, knee = 1.45, spread = 0.1) {
  for (const s of [0, 1]) { c.legs[s].rotation.set(-1.45, 0, -spread * c.sx[s]); c.knee[s].rotation.x = knee; }
  c.hips.position.y = c.hipY; c.root.position.y = seatY - c.hipY * c.q + W.seatOff * c.q;
}
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));
const bump = (t, a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);
const handOf = (c, s, f = 0.82) => c.elbow[s].localToWorld(v3(0, -c.J.fa * f, 0));

// ---- the timeline (the reference's word times, faster-whisper) ----
const T = {
  sweaty: [0.72, 1.04], wave: [1.6, 3.5], notMuch: [3.56, 4.78], fling: 4.62,
  tripod: 5.36, stick: 5.62, leaves: [5.88, 6.16, 6.5, 6.75], crank: 7.4, spin: 7.6, clever: [8.96, 9.84],
  tired: [9.84, 11.96], letGo: 11.85, rise: [12.5, 13.4], connect: [13.86, 14.45], zap: [14.2, 14.55], motor: 14.42, spinUp: [14.6, 15.3],
  enter: [16.0, 17.1], reach: [17.1, 18.04], hit: 18.08, hop: [18.2, 18.95], cage: [19.5, 20.15], air: [20.34, 21.24],
  better: [21.64, 22.18], turn: [22.18, 22.9], fists: [23.3, 23.7], wipe: [24.15, 25.2], gears: [26.02, 26.25], swing: 26.6,
  blow: [28.34, 30.12], end: 30.12,
};
const IMPACT = [{ f: Math.round((T.hit + 0.04) * 60), mode: 1, n: 1 }];

// the shaft's spin speed (rev/s) and its angle (pure in t: integrated on a fixed grid)
function omega(t) {
  let w = 0;
  if (t > T.spin && t < T.letGo + 0.25) {
    w = 1.6 * smooth(T.spin, T.spin + 0.45, t);
    w = lerp(w, 0.45, smooth(T.tired[0] + 0.4, T.tired[0] + 1.6, t)) * (1 + 0.12 * Math.sin(t * 9));
    w *= 1 - smooth(T.letGo - 0.1, T.letGo + 0.25, t);
  }
  if (t > T.spinUp[0]) { let m = 4.6 * smooth(T.spinUp[0], T.spinUp[1], t); m *= 1 - 0.97 * bump(t, T.hit - 0.02, T.hit + 0.34); w = m; }
  return w;
}
const ANG = (() => { const dt = 1 / 240, n = Math.ceil(31 / dt) + 2, a = new Float64Array(n); for (let i = 1; i < n; i++) a[i] = a[i - 1] + omega((i - 0.5) * dt) * dt * Math.PI * 2; return { dt, a }; })();
const spinAng = (t) => { const x = Math.max(0, t) / ANG.dt, i = Math.floor(x), f = x - i; return lerp(ANG.a[i], ANG.a[i + 1], f); };
// the head's swing (the gears)
const swingYaw = (t) => (t < T.swing ? 0 : 0.45 * smooth(T.swing, T.swing + 0.5, t) * Math.sin((t - T.swing) * Math.PI * 2 * 0.36));

// ---- the fan at t ----
function fanAt(t, tq) {
  const F = W.fan;
  F.tripod.scale.setScalar(Math.max(1e-3, pop(t - T.tripod, 0.18, 1.12))); F.tripod.visible = tq >= T.tripod;
  F.head.visible = tq >= T.stick;
  F.stick.scale.set(1, Math.max(1e-3, pop(t - T.stick, 0.16, 1.08)), 1);
  F.head.rotation.y = swingYaw(t);
  const a = spinAng(t);
  F.rotor.rotation.x = -a; F.crank.rotation.x = -a;
  F.leaves.forEach((l, i) => { const k = pop(t - T.leaves[i], 0.14, 1.25); l.scale.setScalar(Math.max(1e-3, k)); l.visible = tq >= T.leaves[i]; });
  F.crank.visible = tq >= T.crank && tq < T.motor;   // the motor replaces the handle F.crank.scale.setScalar(Math.max(1e-3, pop(t - T.crank, 0.14, 1.2)));
  F.motor.visible = tq >= T.motor; F.motor.scale.setScalar(Math.max(1e-3, pop(t - T.motor, 0.15, 1.25)));
  // the cage: rings first, then the ribs in a wave round the face, the badge last
  F.cageParts.forEach((p, i) => { const t0 = T.cage[0] + (p.k === 0 ? i * 0.04 : p.k === 3 ? 0.6 : 0.12 + (i % 34) / 34 * 0.42); p.m.visible = tq >= t0; p.m.scale.setScalar(Math.max(1e-3, pop(t - t0, 0.12, 1.15))); });
  // the gears
  const G = F.gears; G.visible = tq >= T.gears[0];
  G.big.scale.setScalar(Math.max(1e-3, pop(t - T.gears[0], 0.15, 1.2))); G.small.visible = tq >= T.gears[1]; G.small.scale.setScalar(Math.max(1e-3, pop(t - T.gears[1], 0.15, 1.25)));
  const ga = t > T.swing ? (t - T.swing) * Math.PI * 2 * 0.36 : 0;
  G.big.rotation.z = -ga; G.small.rotation.z = ga * 2;
  G.rod.visible = tq >= T.gears[1] + 0.12;
  // the cable: grows in from the plant; the drop from the motor's plug follows the head's swing
  W.cable.reveal(arc(t, T.connect[0], T.connect[1]));
  W.drop.visible = tq >= T.motor;
  if (W.drop.visible) { F.updateMatrixWorld(true); const a0 = F.motor.localToWorld(F.motorPlug.clone()), b0 = W.cableStart.clone();
    const pts = [a0, a0.clone().lerp(b0, 0.3).add(v3(0, -0.6, 0)), a0.clone().lerp(b0, 0.7).add(v3(0, -0.4, 0)), b0];
    W.drop.geometry.dispose(); W.drop.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.09, 6, false); }
}

// ---- you ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.position.set(W.seat.x, 0, W.seat.z); c.root.rotation.y = 0;
  sit(c, W.logTop);
  const L = W.LA, O = 1 - L;   // L: the arm on the fan side (+x); O: the other
  let fc = 'neutral', closed = false, look = null;
  // the other arm rests on the knee unless told otherwise
  c.arms[O].rotation.set(-0.55, 0, 0.12 * c.sx[O]); c.elbow[O].rotation.x = -0.5;
  W.leaf.visible = false;
  if (t < T.fling + 0.02) {                                            // A: fanning with the leaf
    W.leaf.visible = true;
    c.root.updateMatrixWorld(true);
    const S0 = c.arms[L].getWorldPosition(v3());
    const wv = t < T.wave[0] ? 0.35 : t < T.notMuch[0] ? 1 : lerp(1, 0.25, smooth(T.notMuch[0], T.notMuch[0] + 0.5, t));
    const f = t < T.notMuch[0] ? 2.6 : 1.4, s = Math.sin(t * Math.PI * 2 * f);
    let Tg = S0.clone().add(v3(-0.25 + 0.55 * s * wv, 1.15 - 0.15 * Math.abs(s) * wv, 1.25));
    if (t > T.notMuch[0] + 0.5) Tg = lp3(Tg, S0.clone().add(v3(0.4, 0.2, 1.5)), smooth(T.notMuch[0] + 0.5, T.notMuch[1], t));
    // the fling: a wind-up and the throw toward the lens
    if (t > T.fling - 0.3) Tg = lp3(Tg, S0.clone().add(v3(0.9, 1.5, -0.3)), smooth(T.fling - 0.3, T.fling - 0.08, t));
    reach(c, L, Tg, v3(1, -1, -0.3));
    W.leaf.rotation.z = (0.22 + 0.45 * Math.sin(t * Math.PI * 2 * f + 0.8) * wv) * c.sx[L];
    c.torso.rotation.x = -0.05 + 0.06 * Math.abs(s) * wv;
    fc = t < T.sweaty[1] + 0.2 ? 'sleepy' : t < T.notMuch[0] ? 'focused' : t < T.fling - 0.3 ? 'sad' : 'angry';
    look = t < T.notMuch[0] ? null : W.cam.position.clone();
  } else if (t < T.crank - 0.05) {                                     // B: watching the fan come together
    c.root.updateMatrixWorld(true);
    { const S0 = c.arms[L].getWorldPosition(v3()), k = smooth(T.fling + 0.02, T.fling + 0.3, t);
      reach(c, L, lp3(S0.clone().add(v3(0.9, 1.5, -0.3)), S0.clone().add(v3(0.3, -1.2, 1.15)), k), lp3(v3(1, -1, -0.3), v3(1, 0, -0.4), k).normalize()); }
    fc = t < T.leaves[3] + 0.2 ? 'surprised' : 'happy';
    look = W.fanFocus;
    c.root.updateMatrixWorld(true);
  } else if (t < T.letGo) {                                            // C: cranking; "Clever!"; tiring
    W.fan.updateMatrixWorld(true);
    const g = W.fan.crank.localToWorld(W.fan.grip.clone());
    const k = smooth(T.crank - 0.05, T.crank + 0.25, t);
    { const S0 = c.arms[L].getWorldPosition(v3()); reach(c, L, S0.clone().add(v3(0.3, -1.2, 1.15)), v3(1, 0, -0.4)); }   // from the rest pose of B
    const tired = smooth(T.tired[0] + 0.3, T.tired[1] - 0.6, t);
    c.torso.rotation.x = 0.06 + 0.2 * tired; c.neck.rotation.x = 0.3 * tired;
    reach(c, L, g, v3(0.6, -1, -0.5).lerp(v3(0.2, -1, 0.2), tired), k);
    c.arms[O].rotation.set(-0.55 + 0.4 * tired, 0, (0.12 + 0.25 * tired) * c.sx[O]);   // the other hand hangs off the knee as he flags
    fc = t < T.clever[0] - 0.4 ? 'focused' : t < T.clever[1] ? 'smug' : t < T.tired[0] + 0.9 ? 'skeptic' : 'sleepy';
    closed = t > 11.2 && t < 11.5;
    look = t < T.clever[0] - 0.4 ? W.fanFocus : t < T.clever[1] ? W.cam.position.clone() : null;
  } else if (t < T.spinUp[0] + 0.15) {                                 // D: let go, spent; the towers; the motor
    const k = smooth(T.letGo, T.letGo + 0.4, t);
    c.torso.rotation.x = lerp(0.26, 0.12, smooth(12.4, 13.0, t)); c.neck.rotation.x = lerp(0.3, -0.15, smooth(12.5, 13.2, t));
    { W.fan.updateMatrixWorld(true); reach(c, L, W.fan.crank.localToWorld(W.fan.grip.clone()), v3(0.2, -1, 0.2)); const q0 = c.arms[L].quaternion.clone(), e0 = c.elbow[L].rotation.x;
      c.arms[L].rotation.set(-0.5, 0, 0.15 * c.sx[L]); const qr = c.arms[L].quaternion.clone(); c.arms[L].quaternion.copy(q0).slerp(qr, k); c.elbow[L].rotation.x = lerp(e0, -0.6, k); }
    fc = t < 12.5 ? 'sleepy' : t < T.motor ? 'surprised' : 'happy';
    look = t > 12.4 && t < 13.9 ? v3(0, 30, -180) : t < T.motor + 0.4 ? W.fanFocus : null;
  } else if (t < T.better[0] - 0.25) {                                 // E: the breeze; the friend; the cage
    const bz = smooth(T.spinUp[0], T.spinUp[1], t);
    c.torso.rotation.x = 0.12 - 0.22 * bz; c.neck.rotation.x = -0.25 * bz;
    c.arms[L].rotation.set(-0.5, 0, (0.15 + 0.35 * bz) * c.sx[L]); c.elbow[L].rotation.x = -0.4;
    c.arms[O].rotation.set(-0.5, 0, (0.12 + 0.35 * bz) * c.sx[O]); c.elbow[O].rotation.x = -0.4;
    fc = t < T.hit - 0.1 ? 'happy' : t < T.hop[1] ? 'shocked' : 'skeptic';
    closed = t > T.spinUp[1] && t < T.enter[0] + 0.6;
    look = t > T.enter[0] + 0.5 && t < T.hop[1] + 0.3 ? W.frHead : t > T.hop[1] + 0.3 ? W.fanFocus : null;
  } else {                                                              // F: "Much better!": hands behind the head; the gears; blown all day
    const k = smooth(T.better[0] - 0.25, T.better[0] + 0.05, t);
    c.torso.rotation.x = lerp(-0.1, -0.22, k); c.neck.rotation.x = -0.2;
    for (const s of [0, 1]) { c.arms[s].rotation.set(lerp(-0.5, -2.75, k), 0, lerp(0.4, 0.62, k) * c.sx[s]); c.elbow[s].rotation.x = lerp(-0.4, -2.25, k); }
    const wind = t > T.blow[0] ? 0.5 + 0.5 * Math.cos((t - T.swing) * Math.PI * 2 * 0.36) : 0;
    fc = t < T.turn[0] + 0.2 ? 'smug' : t < T.wipe[1] ? 'skeptic' : t < T.blow[0] ? 'happy' : wind > 0.5 ? 'happy' : 'smug';
    closed = (t > T.better[0] && t < T.turn[0] + 0.1) || (t > T.blow[0] && wind > 0.55);
    look = t > T.turn[0] + 0.2 && t < T.wipe[1] ? W.frHead : t > T.gears[0] - 0.2 && t < T.blow[0] ? W.fanFocus : null;
  }
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.8, 1.1);
  face(c, fc, t, 0.2, { closed });
}

// ---- the friend ----
function poseFr(t) {
  const c = W.fr; rs(c);
  const vis = t >= T.enter[0] - 0.02; c.root.visible = vis; if (!vis) return;
  const R = W.R, O = 1 - R;
  let fc = 'neutral', closed = false, look = null, pos = W.SP.clone(), yaw = yawTo(W.SP, W.rotorW);
  const legOn = (ph, amp) => legs(c, ph, amp);
  if (t < T.enter[1]) {                                                // walks in from the right
    const u = arc(t, T.enter[0], T.enter[1]); pos = lp3(W.FR0, W.SP, easeOut(u) * 0.3 + u * 0.7);
    yaw = lerp(yawTo(W.FR0, W.SP), yawTo(W.SP, W.rotorW), smooth(0.75, 1, u));
    legOn((t - T.enter[0]) * 10, u < 1 ? 0.55 * (1 - smooth(0.85, 1, u)) : 0);
    for (const s of [0, 1]) c.arms[s].rotation.set(Math.sin((t - T.enter[0]) * 10 + s * Math.PI) * 0.45 * (1 - smooth(0.85, 1, u)), 0, 0.1 * c.sx[s]);
    fc = 'happy'; look = W.rotorW;
  } else if (t < T.hit) {                                               // the finger, slowly, into the blades
    legOn(0, 0);
    const u = smooth(T.reach[0], T.reach[1], t);
    pos.addScaledVector(W.nW, 0.75 * smooth(T.reach[0], T.reach[0] + 0.5, t)); W.frPos = pos.clone();
    c.root.position.copy(pos); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true);
    const tip = W.pokeAt.clone(), S0 = c.arms[R].getWorldPosition(v3());
    reach(c, R, lp3(S0.clone().add(v3(0, -1.6, 0.3)), tip, u), v3(0.4, -1, 0), smooth(T.reach[0], T.reach[0] + 0.3, t));
    c.torso.rotation.x = 0.15 * u;
    for (const s of [O]) c.arms[s].rotation.set(0, 0, 0.12 * c.sx[s]);
    fc = u < 0.6 ? 'curious' : 'grin'; look = W.pokeAt;
  } else if (t < T.hop[1] + 0.4) {                                     // the jolt back; fingers in the mouth; hopping
    const a = t - T.hit, jolt = Math.exp(-a * 9) * Math.sin(Math.min(Math.PI, a * 14));
    const hp = t > T.hop[0] && t < T.hop[1] ? Math.abs(Math.sin((t - T.hop[0]) * Math.PI * 4)) : 0;
    pos.add(v3(0, 0.55 * hp, 0)).addScaledVector(W.nW, 0.75 * (1 - smooth(T.hit, T.hit + 0.35, t)));
    legOn(0, 0); c.legs[O].rotation.x = -0.9 * smooth(T.hit, T.hit + 0.15, t); c.knee[O].rotation.x = 1.4 * smooth(T.hit, T.hit + 0.15, t);
    c.root.position.copy(pos); c.root.rotation.y = yaw + 0.25 * jolt; c.root.updateMatrixWorld(true);
    c.torso.rotation.x = -0.25 * jolt + 0.12;
    const mouth = c.head.localToWorld(v3(0.25, 0.55, 0.7 / 1));
    const k = smooth(T.hit + 0.04, T.hit + 0.2, t);
    if (k < 1) reach(c, R, lp3(W.pokeAt, mouth, k), v3(0.6, -1, 0), 1); else reach(c, R, mouth, v3(0.8, -1, -0.2));
    c.arms[O].rotation.set(-0.3 - 0.4 * hp, 0, (0.5 + 0.3 * hp) * c.sx[O]); c.elbow[O].rotation.x = -0.4;
    fc = a < 0.25 ? 'shocked' : 'cry'; closed = a > 0.25 && a < 0.6;
    W.frSkip = true;
  } else if (t >= T.wipe[1] + 0.1 && t < T.blow[0]) {                // walks round to the front of the fan (during the gears close-up)
    const u = arc(t, T.wipe[1] + 0.15, 26.75), e = easeInOut(u), a = e < 0.5 ? e * 2 : (e - 0.5) * 2;   // round the fan via WP (clear of the cage)
    pos = e < 0.5 ? lp3(W.SPb, W.WP, a) : lp3(W.WP, W.SP2, a);
    yaw = u > 0 && u < 1 ? (e < 0.5 ? yawTo(W.SPb, W.WP) : yawTo(W.WP, W.SP2)) : yawTo(W.SP2, W.faceTo);
    legOn((t - T.wipe[1]) * 10, u > 0 && u < 1 ? 0.5 : 0);
    for (const s of [0, 1]) c.arms[s].rotation.set(u > 0 && u < 1 ? Math.sin((t - T.wipe[1]) * 10 + s * Math.PI) * 0.4 : 0, 0, 0.12 * c.sx[s]);
    fc = u >= 1 ? 'happy' : 'skeptic'; look = u >= 1 ? W.rotorW : null;
  } else if (t < T.blow[0]) {                                           // annoyed; turns to camera; complains; wipes the sweat
    const u = smooth(T.turn[0], T.turn[1], t);   // steps back from the cage as he turns
    pos = lp3(W.SP, W.SPb, u); legOn((t - T.turn[0]) * 10, u > 0.02 && u < 0.98 ? 0.25 : 0);
    yaw = lerp(yawTo(W.SP, W.rotorW), yawTo(W.SPb, W.camC), u);
    c.root.position.copy(pos); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true);
    if (t < T.turn[0]) { reach(c, R, c.head.localToWorld(v3(0.25, 0.55, 0.7)), v3(0.8, -1, -0.2)); fc = 'cry'; }   // still sucking his fingers
    else if (t < T.fists[0] - 0.1) { for (const s of [0, 1]) { c.arms[s].rotation.set(-0.35, 0, 0.35 * c.sx[s]); c.elbow[s].rotation.x = -1.4; } fc = 'angry'; }
    else if (t < T.wipe[0]) { const sh = Math.sin(t * 34) * 0.12, k = smooth(T.fists[0] - 0.1, T.fists[0] + 0.05, t);
      for (const s of [0, 1]) { c.arms[s].rotation.set(lerp(-0.35, -2.2, k) + sh, 0, lerp(0.35, 0.45, k) * c.sx[s]); c.elbow[s].rotation.x = lerp(-1.4, -1.9, k); }
      c.torso.rotation.x = -0.12 * k; fc = t < T.fists[1] + 0.05 ? 'fury' : 'angry'; }
    else { const w = arc(t, T.wipe[0], T.wipe[1]);   // the forearm across the brow, twice
      const br = c.head.localToWorld(v3(0, 1.0, 0.85)), side = c.head.localToWorld(v3(1.4 * (W.frSX), 1.0, 0.7)), oth = c.head.localToWorld(v3(-1.4 * (W.frSX), 1.0, 0.7));
      const s2 = Math.sin(w * Math.PI * 2 * 1.5);
      reach(c, R, lp3(side, oth, 0.5 + 0.5 * s2).lerp(br, 0.3), v3(0.6, 0.2, -1), smooth(T.wipe[0], T.wipe[0] + 0.15, t));
      c.arms[O].rotation.set(-0.2, 0, 0.3 * c.sx[O]); c.neck.rotation.x = -0.15;
      fc = 'sad'; closed = w > 0.2 && w < 0.8; }
    look = t > T.turn[0] + 0.3 && t < T.wipe[0] ? W.cam.position.clone() : null;
  } else {                                                               // blown all day: arms out, eyes shut
    legOn(0, 0); pos = W.SP2.clone();
    const k = smooth(T.blow[0] - 0.4, T.blow[0], t);
    yaw = lerp(yawTo(W.SP2, W.faceTo), yawTo(W.SP2, W.cam.position) - 0.3, k);
    c.root.position.copy(pos); c.root.rotation.y = yaw;
    for (const s of [0, 1]) { c.arms[s].rotation.set(-0.15 - 2.45 * k, 0, lerp(0.12, 0.4, k) * c.sx[s]); c.elbow[s].rotation.x = -0.25 * k; }
    c.torso.rotation.x = -0.1 * k; c.neck.rotation.x = -0.25 * k;
    const wind = 0.5 - 0.5 * Math.cos((t - T.swing) * Math.PI * 2 * 0.36);
    fc = wind > 0.4 ? 'happy' : 'smug'; closed = wind > 0.45;
  }
  if (!W.frSkip) { c.root.position.copy(pos); c.root.rotation.y = yaw; }
  W.frSkip = false;
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.5, { closed });
  // sweat: beads on his brow while he complains; a few fly off the wipe
  const sw = t > T.turn[0] && t < T.blow[0];
  W.sweat.forEach((d, i) => { d.visible = sw; if (!sw) return; const a = (i / W.sweat.length - 0.5) * 1.6, w = t > T.wipe[0] ? arc(t, T.wipe[0] + i * 0.05, T.wipe[0] + 0.5 + i * 0.05) : 0;
    const hb = W.headBox, cx = (hb.min.x + hb.max.x) / 2, hw = (hb.max.x - hb.min.x) / 2, hy = hb.max.y - hb.min.y;
    d.position.set(cx + Math.sin(a) * hw * 0.8, hb.min.y + hy * (0.78 + 0.12 * R1(i + 3)) - hy * 0.35 * ((t * 0.5 + R1(i)) % 1) * (w > 0 ? 0 : 1), hb.max.z + 0.03 - Math.abs(Math.sin(a)) * 0.08);
    if (w > 0) { d.position.x += (W.frSX) * 2.5 * w; d.position.y += 1.2 * w - 3 * w * w; }
    d.visible = w < 1; });
}

// ---- effects (pure in t) ----
function fx(t, tq) {
  const sl = [], dirt = [];
  const emit = (t0, t1, rate, fn, life = 4) => { const a = Math.max(t0, t - life), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) sl.push(s); } };
  // the towers: a ring of dust as they punch up, then steam
  W.towers.forEach((tw, j) => {
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; sl.push({ t0: T.rise[0] + 0.05 + j * 0.12, pos: tw.base.clone().add(v3(Math.cos(a) * 42, 2, Math.sin(a) * 42)), vel: v3(Math.cos(a) * 30, 8, Math.sin(a) * 30), size: 26, grow: 2.4, dur: 2.2, color: '#c7b48e', alpha: 0.7 }); }
    emit(T.rise[1] - 0.2, T.end, 3, (t0, k) => ({ t0, pos: tw.top.clone().add(v3((R1(k + j * 50) - 0.5) * 22, 0, (R1(k + 7 + j * 50) - 0.5) * 22)), vel: v3(6, 18, 2), rise: 5, size: 30 + R1(k + 3) * 16, grow: 2.2, dur: 8, color: '#f5f3ef', alpha: 0.8 }), 8.5);
  });
  // the pops: little puffs as the pieces snap on
  const puff = (t0, at, n = 10, r = 0.6, col = '#d9c9a6') => { for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; sl.push({ t0, pos: at.clone().add(v3(Math.cos(a) * r, 0, Math.sin(a) * r)), vel: v3(Math.cos(a) * 2.2, 0.9, Math.sin(a) * 2.2), size: 0.7, grow: 2.2, dur: 0.7, color: col, alpha: 0.5 }); } };
  puff(T.tripod + 0.02, W.fanBase.clone().add(v3(0, 0.2, 0)), 14, 1.2);
  puff(T.motor + 0.03, W.motorW, 10, 0.5, '#efe6d4'); puff(T.motor + 0.01, W.crankW, 8, 0.4, '#efe6d4');
  puff(T.gears[0] + 0.03, W.gearW, 10, 0.6, '#efe6d4');
  // the motor's first sparks
  if (t > T.zap[1] && t < T.zap[1] + 0.5) dirt.push({ t0: T.zap[1], at: W.motorW.clone(), n: 18, speed: 5, up: 6, size: 0.35, ring: false });
  // the finger: a fleck of toon blood
  if (t > T.hit && t < T.hit + 1.0) W.blood.set(t, [{ t0: T.hit, at: W.pokeAt.clone(), n: 16, speed: 3.2, up: 5, size: 0.5, ring: false }], 40);
  else W.blood.set(t, [], 40);
  // the campfire's thin smoke
  emit(-6, T.end, 2.5, (t0, k) => ({ t0, pos: W.firePos.clone().add(v3((R1(k) - 0.5) * 0.6, 1.4, (R1(k + 1) - 0.5) * 0.6)), vel: v3(0.3, 1.6, 0.1), rise: 1.1, size: 1.1, grow: 3, dur: 4, color: '#9a948c', alpha: 0.3 }), 4.5);
  W.smoke.set(t, sl); W.sparks.set(t, dirt, 30);
  void tq;
}
// blowing leaves and grass bits: from in front of the rotor, along the wind, past whoever it points at (opaque, pure in t)
function windBits(t) {
  const im = W.bits, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const on = t > T.spinUp[0] + 0.2; let k = 0;
  if (on) {
    W.fan.updateMatrixWorld(true);
    for (let i = 0; i < im.count; i++) {
      const per = 1.1 + R1(i) * 0.6, ph = (t / per + R1(i + 9)) % 1, born = t - ph * per;
      if (born < T.spinUp[0] + 0.2 - per) continue;
      // the wind direction at birth time (the head swings)
      const yaw = swingYaw(born), d = W.dirW.clone().applyAxisAngle(v3(0, 1, 0), yaw).negate();
      const n = v3(-d.z, 0, d.x), off = (R1(i + 3) - 0.5) * 4.2, up = (R1(i + 5) - 0.5) * 3.2;
      const p = W.rotorW.clone().add(W.dirW.clone().applyAxisAngle(v3(0, 1, 0), yaw).multiplyScalar(0.4)).addScaledVector(n, off * (0.3 + ph)).add(v3(0, up * (0.3 + ph), 0)).addScaledVector(d, -1.2 + ph * 14);
      p.y += 0.6 * Math.sin(ph * 9 + i);
      if (p.y < 0.1) continue;
      e.set(ph * 17 + i, ph * 11, ph * 13); q.setFromEuler(e);
      const s = 0.55 + R1(i + 11) * 0.6;
      M.compose(p, q, v3(s, s, s)); im.setMatrixAt(k++, M);
    }
  }
  im.count = k; im.instanceMatrix.needsUpdate = true;
}

// ---- the VFX layer: the impact frame, shockwaves, the zap, speed / focus lines, motes ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, W.pokeAt, cam); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); K.setImpactTargetWorldPos(W.impact, p, cam); } };
  sw(T.rise[0] + 0.08, 0.6, 0.025, W.towers[0].base.clone().add(v3(20, 20, -10)));
  sw(T.hit + 0.03, 0.4, 0.03, W.pokeAt);
  sw(T.motor + 0.02, 0.3, 0.012, W.motorW);
  // the zap: a bright pulse down the cable into the motor, a bolt at the plug
  const zu = arc(t, T.zap[0], T.zap[1]);
  W.zap.visible = tq >= T.zap[0] && tq < T.zap[1];
  if (W.zap.visible) { W.zap.position.copy(W.cable.curve.getPointAt(clamp(1 - zu * 0.999, 0, 1))).add(v3(0, 0.12, 0)); }
  W.bolt.mesh.visible = tq >= T.zap[1] - 0.04 && tq < T.zap[1] + 0.32;
  if (W.bolt.mesh.visible) { W.fan.updateMatrixWorld(true); W.bolt.update(W.cableStart.clone().add(v3(0, 0.15, 0)), W.fan.motor.localToWorld(v3(0, 0.8, 0)), { cameraPos: cam.position, seed: Math.floor(t * 24) + 3, widthStart: 0.16, widthEnd: 0.05 }); }
  const afx = { focus: 0, streak: 0, impact: 0 };
  // the leaf flung at the lens; the towers punching up; the finger; the cage's air; the gears' swing
  if (t > T.fling && t < T.fling + 0.45) Object.assign(afx, { streak: 0.5, angle: 0.4, streakColor: 'rgba(255,255,255,0.35)' });
  if (t > T.rise[0] && t < T.rise[1] + 0.2) Object.assign(afx, { focus: 0.5 * bump(t, T.rise[0], T.rise[1] + 0.2), color: 'rgba(255,248,230,0.45)', cx: 0.5, cy: 0.35, inner: 0.6 });
  if (t > T.hit + 1 / 60 && t < T.hit + 0.5) Object.assign(afx, { focus: 0.75 * (1 - (t - T.hit) / 0.5), color: 'rgba(255,255,255,0.5)', cx: W.pokeScr?.x ?? 0.5, cy: W.pokeScr?.y ?? 0.45, inner: 0.5 });
  if (t > T.spinUp[0] && t < T.spinUp[1] + 0.3) Object.assign(afx, { streak: 0.35 * bump(t, T.spinUp[0], T.spinUp[1] + 0.3), angle: Math.PI - 0.25, streakColor: 'rgba(240,250,255,0.35)' });
  if (t > T.air[0] && t < T.air[1]) Object.assign(afx, { streak: 0.32, angle: Math.PI - 0.2, streakColor: 'rgba(240,250,255,0.3)' });
  if (t > T.blow[0] + 0.3 && t < T.end) Object.assign(afx, { streak: 0.22, angle: Math.PI * 0.5 * Math.sin((t - T.swing) * Math.PI * 2 * 0.36), streakColor: 'rgba(240,250,255,0.28)' });
  W.afx.set(t, afx);
  W.motes.material.uniforms.uT.value = t;
}

// ---- shots (9:16; the vertical first, medium framings) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const Y = W.headY, D = W.dirW, N = W.nW, RW = W.rotorW;
  add('hook', 0, (u) => ({ pos: v3(qn('hx', 0.9) - u * 0.2, Y - 0.2, qn('hz', 9.6) - u * 1.2), look: v3(0.5, Y - 0.9, 0), fov: qn('hf', 58) }));
  add('swish', T.fling - 0.2, (u) => ({ pos: v3(2.0, Y + 0.3, 8.2), look: v3(0.6, Y - 0.2, 0), fov: 56 }));
  add('build', 5.12, (u) => ({ pos: v3(qn('bx', 5.6) - u * 0.3, Y + 0.7, qn('bz', 13.4) - u * 0.4), look: v3(2.8, Y - 1.7, 2.4), fov: qn('bf', 54) }));
  add('clever', T.clever[0], (u) => ({ pos: v3(5.2, Y + 0.6, 12.4 - u * 0.3), look: v3(2.7, Y - 1.6, 2.4), fov: 52 }));
  add('sleepy', T.tired[0], (u) => ({ pos: v3(qn('tx', 2.4) + u * 0.2, Y + 0.3, qn('tz', 10.6) - u * 0.4), look: v3(1.7, Y - 1.4, 1.3), fov: qn('tf', 54) }));
  add('plant', T.letGo + 0.11, (u) => ({ pos: v3(6.5 - u * 0.8, 4.2 + u * 2.4, 16 - u * 1.0), look: lp3(v3(1, 4, -30), v3(2, 30, -180), easeInOut(clamp(u * 1.25))), fov: 62 }));
  add('motor', 13.62, (u) => ({ pos: v3(qn('mx', 6.0) - u * 0.3, Y + 0.8, qn('mz', 14.0) - u * 0.5), look: v3(2.8, Y - 1.7, 2.4), fov: qn('mf', 56) }));
  add('friend', T.enter[0], (u) => ({ pos: W.frLook.clone().add(v3(qn('fx', 1.5), 1.3, qn('fz', 12.0) - u * 0.6)), look: W.frLook.clone(), fov: qn('ff', 52) }));
  add('cage', 18.92, (u) => ({ pos: RW.clone().addScaledVector(D, 4.2 + u * 1.6).addScaledVector(N, 4.8 + u * 1.2).add(v3(0, 0.4 + u * 0.6, 0)), look: RW.clone().addScaledVector(N, 0.2), fov: 54 }));
  add('better', T.better[0], (u) => ({ pos: v3(5.6, Y + 0.6, 12.8 - u * 0.3), look: v3(3.0, Y - 1.6, 2.6), fov: 54 }));
  add('complain', T.turn[0], (u) => { const f = W.SP.clone(); return { pos: f.clone().add(W.camOff).add(v3(0, 0, -u * 0.6)), look: f.clone().add(v3(0, W.frChest, 0)), fov: qn('cf', 56) }; });
  add('gears', 25.36, (u) => ({ pos: W.gearW.clone().addScaledVector(W.nW, 6.4 - u * 0.5).addScaledVector(W.dirW, -2.2).add(v3(0, 1.2, 0)), look: W.gearW.clone().addScaledVector(W.dirW, -0.6).add(v3(0, -0.3, 0)), fov: 52 }));
  add('swing', 26.85, (u) => ({ pos: v3(qn('sx', 5.3) + u * 0.4, Y + 1.4, qn('sz', 21.0) - u * 0.6), look: v3(5.3, Y - 1.6, 4.4), fov: 56 }));
  add('blow', T.blow[0] - 0.02, (u) => ({ pos: v3(qn('ex', 5.4), Y + 1.0, qn('ez', 21.5) - u * 0.8), look: v3(5.4, Y - 1.5, 4.2), fov: qn('ef', 56) }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.clever[0] && t < T.clever[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.fan], keepSat: 1.35 });
  if (t >= T.better[0] && t < T.better[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.fan.cage], keepSat: 1.4 });
  return cm.set({ mono: 0 });
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.cam.position.copy(sh.pos);
  fanAt(t, tq);
  // the leaf in your hand, and its flight after the fling (toward the swish shot's lens)
  poseYou(t); W.frHead = W.fr.root.visible ? W.fr.head.getWorldPosition(v3()).add(v3(0, 0.6, 0)) : v3(6, 4, 4);
  poseFr(t);
  W.flyLeaf.visible = tq >= T.fling && tq < T.fling + 0.5;
  if (W.flyLeaf.visible) { const a = t - T.fling, p0 = W.flingFrom, p1 = v3(2.6, W.headY + 0.5, 6.2); W.flyLeaf.position.copy(lp3(p0, p1, clamp(a / 0.42))).add(v3(0, 0.6 * Math.sin(Math.PI * clamp(a / 0.42)), 0)); W.flyLeaf.rotation.set(a * 9, a * 4, a * 7); }
  // the towers rise
  W.towers.forEach((tw, j) => { const u = arc(t, T.rise[0] + j * 0.12, T.rise[1] + j * 0.12); tw.mesh.position.y = -70 * (1 - Math.min(1, pop(u * 0.8, 0.8, 1.04))); tw.mesh.visible = tq >= T.rise[0] + j * 0.12; });
  W.plant.position.y = -75 * (1 - Math.min(1, pop(arc(t, T.rise[0] + 0.25, T.rise[1] + 0.25) * 0.8, 0.8, 1.03))); W.plant.visible = tq >= T.rise[0] + 0.25;
  W.scene.updateMatrixWorld(true);
  fx(t, tq); windBits(t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  { const p = W.pokeAt.clone().project(cam); W.pokeScr = { x: p.x * 0.5 + 0.5, y: 0.5 - p.y * 0.5 }; }
  vfx(t, tq, cam);
  colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.rise[0] + 0.05, 0.7, 0.6), sk(T.hit, 0.3, 0.45), sk(T.motor, 0.2, 0.2));
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; Lk.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: Lk }; }
  frame(ctx, t, sh, { steady: false, shake: 0, flash: 0, shadowSpan: sh.name === 'plant' ? 260 : 34, capT: t });
  ctx.cap.style.opacity = '1';
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep883', { look: 'pro', avatars: [YOU, FR] });
  ctx.capFade = false;
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 5000; camera.near = 0.1; camera.updateProjectionMatrix();
  W.cam = new THREE.Object3D();
  // the reference's captions: white, a black outline, a little below the middle
  Object.assign(ctx.cap.style, { fontSize: '74px', top: '1130px', webkitTextStroke: '9px #000', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.45)', letterSpacing: '-0.5px', fontWeight: '900' });
  await loadAlti(['neutral', 'happy', 'smug', 'sleepy', 'sad', 'focused', 'surprised', 'skeptic', 'angry', 'shocked', 'fury', 'cry', 'grin', 'pain', 'blink']);
  await loadSet883();
  const cp = camp(scene); W.logC = { x: cp.log.position.x, y: cp.log.position.y, z: cp.log.position.z, r: 1.05, len: 7.6 }; W.towers = cp.towers; W.plant = cp.plant; W.logTop = cp.logTop; W.firePos = cp.fire;
  // the cast
  U.skinGlow = 0.1;
  const mk = (av, q) => { const c = makeCharacter({ avatar: av, alti: true, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); c.m = measure(c); return c; };
  W.you = mk(YOU, QS); W.fr = mk(FR, QT);
  // the friend: darker skin and hide, as the reference's
  W.fr.root.traverse((o) => { if (o.isMesh && o.material && !o.userData.noAO) { o.material = o.material.clone(); const k = qn('frtint', 0.33); o.material.color?.multiply(new THREE.Color(k, k * 0.86, k * 0.74)); if (o.material.emissiveIntensity) o.material.emissiveIntensity *= k; } });
  for (const ch of [W.you, W.fr]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.seatOff = qn('seatoff', 1.0); W.seat = v3(0, 0, 0);
  W.LA = W.you.sx[0] > 0 ? 0 : 1;
  W.R = W.fr.sx[0] < 0 ? 0 : 1; W.frSX = W.fr.sx[W.R];
  // seated: where your +x shoulder is; the fan's crank sits in front of it
  { const c = W.you; rs(c); c.root.position.set(0, 0, 0); sit(c, W.logTop); c.root.updateMatrixWorld(true);
    const S0 = c.arms[W.LA].getWorldPosition(v3()); W.headY = c.head.getWorldPosition(v3()).y + 0.4;
    const crankC = S0.clone().add(v3(qn('ccx', 1.05), qn('ccy', -0.75), qn('ccz', 2.0)));
    FAN.TH = crankC.y;
    W.fan = fanRig(); scene.add(W.fan);
    const psi = qn('psi', -0.78); W.fan.rotation.y = psi;
    const dir = v3(Math.cos(psi), 0, -Math.sin(psi)); W.dirW = dir.clone(); W.nW = v3(-dir.z, 0, dir.x).multiplyScalar(-1);   // n: toward the camera side (+z)
    if (W.nW.z < 0) W.nW.negate();
    W.fan.position.copy(crankC).addScaledVector(dir, FAN.BACK).setY(0);
    W.fan.updateMatrixWorld(true);
    W.fanBase = W.fan.position.clone(); W.rotorW = W.fan.rotor.getWorldPosition(v3()); W.motorW = W.fan.motor.getWorldPosition(v3()); W.gearW = W.fan.gears.getWorldPosition(v3()); W.crankW = W.fan.crank.getWorldPosition(v3());
    W.fanFocus = W.rotorW.clone(); }
  // the leaf in your hand (a child of the forearm) and the flying copy
  { const c = W.you; W.leaf = bigLeaf(); W.leaf.scale.setScalar(0.62 / c.q); W.leaf.position.set(0, -c.J.fa * 0.85, 0.05); W.leaf.rotation.set(Math.PI, 0, qn('leafz', 0.22) * c.sx[W.LA]); c.elbow[W.LA].add(W.leaf);
    W.leaf.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    W.flyLeaf = bigLeaf(); W.flyLeaf.scale.setScalar(0.62); scene.add(W.flyLeaf);
    rs(c); c.root.position.set(0, 0, 0); sit(c, W.logTop); c.root.updateMatrixWorld(true); W.flingFrom = c.arms[W.LA].getWorldPosition(v3()).add(v3(0.9, 1.6, -0.3)); }
  // where the friend stands, pokes, and where the complain shot looks from
  W.SP = W.rotorW.clone().addScaledVector(W.dirW, qn('spd', -0.3)).addScaledVector(W.nW, qn('spn', -4.0)).setY(0);
  W.FR0 = W.SP.clone().add(v3(15, 0, -6));
  W.pokeAt = W.rotorW.clone().addScaledVector(W.nW, -1.45).add(v3(0, 0.45, 0)).addScaledVector(W.dirW, 0.08);
  W.SP2 = W.rotorW.clone().addScaledVector(W.dirW, qn('sp2d', 3.6)).addScaledVector(W.nW, qn('sp2n', 0.4)).setY(0);
  W.SPb = W.SP.clone().addScaledVector(W.nW, -qn('spb', 1.1)).addScaledVector(W.dirW, -0.4);
  W.WP = W.rotorW.clone().addScaledVector(W.nW, -3.6).addScaledVector(W.dirW, 3.0).setY(0);
  W.faceTo = W.rotorW.clone().lerp(v3(4.3, 0, 19.5), 0.5).setY(W.rotorW.y);
  W.frLook = W.rotorW.clone().lerp(W.SP, 0.55).setY(W.headY - 1.6);
  W.camC = W.SP.clone().add(v3(qn('ccamx', 3.4), 0, qn('ccamz', 5.6)));
  { const c = W.fr; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); W.frChest = c.head.getWorldPosition(v3()).y - 0.7; }
  W.camOff = v3(qn('cox', 4.4), W.frChest + 0.2, qn('coz', 7.2));
  W.frHead = v3(6, 4, 4);
  // sweat beads (glossy, opaque) on the friend's brow
  { const m = new THREE.MeshStandardMaterial({ color: '#cfeeff', roughness: 0.05, metalness: 0.0, emissive: '#5fb6e8', emissiveIntensity: 0.35 });
    const hb = new THREE.Box3(); W.fr.head.traverse((o) => { if (o.isMesh && !o.userData.noAO && /head/i.test(o.material?.name || o.name || 'head')) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrix); hb.union(b); } });
    W.headBox = hb;
    W.sweat = []; for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), m); d.scale.set(1, 1.5, 0.7); W.fr.head.add(d); W.sweat.push(d); } }
  // the cable: from the plant, across the plain, round behind the log, to the tripod's foot; the drop to the motor is per frame
  W.cableStart = W.fanBase.clone().addScaledVector(W.dirW, -0.4).addScaledVector(W.nW, -1.2).setY(0.09);
  { const s = W.cableStart, pts = [v3(2, 0.09, -176), v3(-6, 0.09, -120), v3(6, 0.09, -70), v3(-3, 0.09, -34), v3(8, 0.09, -14), v3(s.x + 1.5, 0.09, s.z - 4), s.clone()];
    W.cable = cableMesh(pts); scene.add(W.cable);
    W.drop = new THREE.Mesh(new THREE.BufferGeometry(), W.cable.material); W.drop.castShadow = true; W.drop.frustumCulled = false; scene.add(W.drop); }
  // effects
  W.smoke = smoke(scene, 420);
  W.sparks = splashes(scene, 120, 1, { color: '#fff3c0', emissive: '#ffb030', ei: 2.2, rough: 0.4 });
  W.blood = splashes(scene, 60, 1, { color: '#c8141e', emissive: '#5a0008', ei: 0.4, rough: 0.25 });
  W.zap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 3.4, 4.2), toneMapped: false })); scene.add(W.zap);
  { const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.4, 4), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
    W.bolt = K.createLightningStrip(24, boltMat); scene.add(W.bolt.mesh); W.bolt.mesh.frustumCulled = false; }
  // blowing leaf bits (opaque little leaves)
  { const g = leafGeo(0.35, 0.18, 0.15, 4, 3); const m = new THREE.MeshStandardMaterial({ color: '#8fb84a', roughness: 0.6, side: THREE.DoubleSide });
    W.bits = new THREE.InstancedMesh(g, m, 70); W.bits.frustumCulled = false; W.bits.castShadow = false; scene.add(W.bits); }
  // pollen / dust motes drifting in the sun (pure in t)
  { const n = 600, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (R1(i + 7) - 0.5) * 40 + 2; pos[i * 3 + 1] = R1(i + 13) * 9 + 0.3; pos[i * 3 + 2] = (R1(i + 19) - 0.5) * 34 - 4; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.3 + s) * 0.7 - 0.35 * uT * fract(s * 3.1); p.y += sin(uT * 0.5 + s * 1.3) * 0.5; p.z += cos(uT * 0.35 + s) * 0.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(120.0 / -mv.z, 1.0, 3.5); vA = 0.55 + 0.45 * sin(uT * 1.7 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.95, 0.8) * 1.1, a * 0.3 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); }
  // the light: the sun is the shadow-casting key (warm, from front-left); a cool rim from behind-right; a soft warm fill
  { const rim = new THREE.DirectionalLight('#cfe2ff', 1.1); rim.position.set(30, 22, -40); scene.add(rim, rim.target);
    const rim2 = new THREE.DirectionalLight('#ffd7a8', 0.5); rim2.position.set(-35, 14, -30); scene.add(rim2, rim2.target);
    const fill = new THREE.DirectionalLight('#ffe8cc', 0.18); fill.position.set(10, 8, 40); scene.add(fill, fill.target); }
  applyEnv(ctx, ENV);
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro) ctx.pro.shutter = 0;   // no motion blur anywhere
  W.cm = installColorMono(ctx);
  W.cm.keep(W.fan);
  W.afx = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  renderer.compile(scene, camera);
  window.__ep883 = { W, THREE, ctx, T };
  // the clipping probe (tools/ep883/clipcheck.js): poses frame t without drawing and reports the closest approaches that matter
  window.__clip883 = (t) => {
    const tq = Math.ceil(t * 60 - 1e-3) / 60, sh = shotAt(W.shots, t); W.cam.position.copy(sh.pos);
    fanAt(t, tq); poseYou(t); W.frHead = W.fr.root.visible ? W.fr.head.getWorldPosition(v3()).add(v3(0, 0.6, 0)) : v3(6, 4, 4); poseFr(t); W.scene.updateMatrixWorld(true);
    const res = { t: +t.toFixed(3), shot: sh.name }, v = v3();
    const meshes = (c) => { const L = []; c.root.traverse((o) => { if (o.isMesh && o.visible && !W.sweat.includes(o)) L.push(o); }); return L; };
    // lowest body point vs the ground (feet) and vs the log's top for the seated one
    let low = 1e9; for (const c of [W.you, W.fr]) { if (!c.root.visible) continue; for (const m of meshes(c)) { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 3) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); low = Math.min(low, v.y); } } }
    res.low = +low.toFixed(3);
    // your body vs the crank / stick / rotor (the fan's parts as boxes); the friend's body vs the cage / rotor (bar his poking hand)
    const vis = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
    const fanParts = []; W.fan.traverse((o) => { if (o.isMesh && vis(o) && o.parent !== W.fan.cage && o.parent?.parent !== W.fan.rotor) fanParts.push(o); });
    // the parts' vertices tested against the body's parts (blocky Roblox parts: their local boxes, shrunk 0.03, are the solid)
    const inside = (c, list, skipArm = -1) => { let n = 0, who = ''; const arm = new Set(); if (skipArm >= 0) c.arms[skipArm].traverse((o) => arm.add(o));
      const boxes = meshes(c).filter((m) => !arm.has(m)).map((m) => { m.geometry.computeBoundingBox(); return { m, b: m.geometry.boundingBox.clone().expandByScalar(-0.03), inv: m.matrixWorld.clone().invert() }; });
      for (const o of list) { const pa = o.geometry.attributes.position, st = Math.max(1, Math.floor(pa.count / 1500)); for (let i = 0; i < pa.count; i += st) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld);
        for (const B of boxes) { const l = v.clone().applyMatrix4(B.inv); if (B.b.containsPoint(l)) { n++; who = o.geometry.type + '@' + (o.parent?.name || o.name || '?') + '/' + (B.m.name || B.m.parent?.name || 'part'); } } } }
      return { n, who }; };
    const a = inside(W.you, fanParts, t > T.crank - 0.1 && t < T.letGo + 0.1 ? W.LA : -1); res.youInFan = a.n; res.youWho = a.who;
    const cageParts = []; W.fan.cage.traverse((o) => { if (o.isMesh && vis(o)) cageParts.push(o); });
    const b = W.fr.root.visible ? inside(W.fr, cageParts.concat(fanParts), t > T.reach[0] && t < T.hop[0] ? W.R : -1) : { n: 0 }; res.frInFan = b.n; res.frWho = b.who;
    // the seat: how deep any vertex of yours sits inside the log (a cylinder along x); the leaf vs your head; the friend's feet vs the tripod's feet
    { const L = W.logC; let deep = 0; for (const m of meshes(W.you)) { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 3) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld);
        if (Math.abs(v.x - L.x) > L.len / 2) continue; const d = L.r - Math.hypot(v.y - L.y, v.z - L.z); if (d > deep) deep = d; } } res.logDeep = +deep.toFixed(3); }
    if (W.leaf.visible) { let n = 0; const hb = new THREE.Box3(); W.you.head.traverse((o) => { if (o.isMesh && !o.userData.noAO) hb.expandByObject(o); }); hb.expandByScalar(-0.05);
      W.leaf.traverse((o) => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let i = 0; i < pa.count; i++) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); if (hb.containsPoint(v)) n++; } }); res.leafInHead = n; }
    return res;
  };
  console.warn('ep883 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ logTop: +W.logTop.toFixed(2), headY: +W.headY.toFixed(2), TH: +FAN.TH.toFixed(2), LA: W.LA, R: W.R, rotor: W.rotorW.toArray().map((x) => +x.toFixed(2)), base: W.fanBase.toArray().map((x) => +x.toFixed(2)), SP: W.SP.toArray().map((x) => +x.toFixed(2)) }));
  void easeInOut;
  return expose(ctx, renderAt, T.end, T);
}
