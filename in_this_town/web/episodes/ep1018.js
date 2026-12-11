// ep1018 "1s vs 1h": a beat-for-beat remake of Capybluh's YouTube Short xDnToe-5KYc (56.3 s, 9:16) on its ORIGINAL audio, unchanged
// (tools/ep1018/mkep.py; no TTS, no word captions: the Short's only text is its 1s / 1m / 10m / 1h timer bar, drawn here as a DOM bar).
// A noob "cooks" a shrimp on a skewer with a hair dryer, four times:
//   0 the noob aims the dryer, smug (the troll face) | 2.27 close: one second of hot air | 4.27 back on him: the raw shrimp twitches,
//   leaps off the skewer (6.45), scuttles over the table, jumps on his head (8.6), slides down him and away (10.1); he stares
//   12.0 close: one minute | 17.4 he eyes it (one brow up) | 18.9 leans in, bites (20.0), chews it raw (Nausea), regrets it, gags
//   28.2 close: ten minutes, the shrimp turns bright orange, steam | 34.7 he eats it happy (Awesome, a grin, ^^)
//   43.4 close: one hour, the dryer creeps in, right over it (47-49): it browns, chars black, embers and smoke
//   52.0 back on him: a frown, it crumbles to ash (54.0), his furious stare
// Set kit: engine/shrimp1018.js (metres; M() = 3.4 units a metre). Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import * as K from '../engine/shrimp1018.js';

const { S, M, hash, TABLE, SHS, DS } = K, PI = Math.PI;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1018', qn = (k, d) => +(Q.get(k) ?? d);
const DUR = 56.3;
const BASE = { ...DAY, ...P({ top: '#2a2420', horizon: '#3a2e26', haze: '#2a221c', sunColor: '#ffc07a', hemiSky: '#ffe2c4', hemiGround: '#8a5a3a' }),
  sunDir: v3(-0.45, 0.75, 0.75), sunI: qn('sun', 2.1), hemiI: qn('hemi', 0.7), amb: 0.12, envI: 0.4, bounce: 0.3, exposure: qn('ex', 1.0),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.12), contrast: qn('con', 1.06), clarity: qn('cla', 0.2), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
// the four rounds (the timer bar lights one): the cuts from the source's scene changes
const CUT = { c1: 2.27, m1: 4.27, c2: 12.0, m2a: 17.42, m2: 18.92, c3: 28.23, m3: 34.67, c4: 43.38, m4: 52.02 };
const round = (t) => (t < CUT.c2 ? 0 : t < CUT.c3 ? 1 : t < CUT.c4 ? 2 : 3);

// ---- the ep1014 rig helpers
const _m4 = new THREE.Matrix4();
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
function rs(c) { c.reset(); c.knee.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(c.K); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY; c.hips.position.z = 0; c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.neck.rotation.order = 'YXZ'; }
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  c.root.updateMatrixWorld(true);
  const sc = c.root.scale.x, A = a * sc, B = b * sc, S0 = pivot.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A - B) + 0.02 * sc, A + B - 0.004 * sc);
  const al = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), phi = PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = pivot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) pivot.quaternion.copy(ql); else pivot.quaternion.slerp(ql, k);
  joint.rotation.x = lerp(joint.rotation.x, (joint.sgn ?? -1) * phi, k);
}
const arm = (c, sd, T0, pole = v3(0, -1, 0), k = 1) => ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, T0, pole, k);
const R_ = (c) => c.rightSide, L_ = (c) => c.leftSide;
const headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(c.eyeL.clone()); };

// ---- where things are (metres): the noob stands behind the table facing +z; the shrimp's skewer stands in the table's middle
const NOOB = { x: 0, z: -0.66 };
const SKX = 0, SKZ = -0.2;
const SC = () => v3(SKX, TABLE.TY + W.sh.SK.below * SHS, SKZ);      // the shrimp's centre (the skewer's pierce point), metres

// the dryer's pose by time: { mouth (m), aim (m), held: 0..1 } or lying on the table
function dryerPose(t) {
  const sc = SC();
  const aimAt = (dx, dy, dz, ax = 0, ay = 0) => ({ mouth: sc.clone().add(v3(dx, dy, dz)), aim: sc.clone().add(v3(ax, ay, 0)), held: 1 });
  const lerpP = (a, b, k) => ({ mouth: a.mouth.clone().lerp(b.mouth, k), aim: a.aim.clone().lerp(b.aim, k), held: 1 });
  const far = aimAt(0.11, 0.16, 0.07), near = aimAt(0.09, 0.13, 0.06), top = aimAt(0.04, 0.26, 0.0, 0, -0.02);
  if (t < CUT.c1) {   // the opening: he brings it up into aim and holds it there
    const up = aimAt(0.3, 0.02, 0.1), open = aimAt(0.15, 0.2, 0.08), k = ease(0.1, 0.55, t); return lerpP(up, open, k);
  }
  const blowIn = (t0, t1) => { const k = ease(t0, t0 + 0.6, t), back = ease(t1 - 0.35, t1, t); const off = aimAt(0.62, 0.5, 0.0); return lerpP(lerpP(off, far, k), off, back); };
  if (t < CUT.m1) return blowIn(CUT.c1, CUT.m1 + 0.2);
  if (t >= CUT.c2 && t < CUT.m2a) return blowIn(CUT.c2, CUT.m2a + 0.2);
  if (t >= CUT.c3 && t < CUT.m3) return blowIn(CUT.c3, CUT.m3 + 0.2);
  if (t >= CUT.c4 && t < CUT.m4) {   // one hour: in, closer (45.5), right over the top (47-49), back a little, hold
    let p = blowIn(CUT.c4, CUT.m4 + 0.4);
    p = lerpP(p, near, ease(45.2, 46.2, t) * (1 - ease(49.6, 50.4, t)));
    p = lerpP(p, top, ease(46.6, 47.3, t) * (1 - ease(48.9, 49.6, t)));
    return p;
  }
  return null;   // lying on the table
}
const DRYER_REST = { pos: v3(0.58, TABLE.TY + 0.072 * DS, 0.18), rot: new THREE.Euler(PI / 2 - 0.05, 0, 2.5) };

// ---- the noob
function face(c, name, t, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, 0.3), viseme: o.viseme || undefined }); }
const chewV = (t, t0, t1) => visemeAt('mam mom mum mam mom mum mam mom mum mam mom mum mam', t0, t1, t);
function lean(c, k) { c.torso.rotation.x = qn('leanS', 1) * 0.5 * k; c.neck.rotation.x = -0.15 * k; }
function noob(t) {
  const c = W.noob; rs(c); c.root.position.copy(M(NOOB.x, 0, NOOB.z)); c.root.rotation.y = 0; c.root.updateMatrixWorld(true);
  const sc = SC(), dp = dryerPose(t), sd = L_(c), other = R_(c);
  const breathe = 0.015 * Math.sin(t * 2.1);
  c.torso.rotation.x = breathe;
  // the hand on the dryer (when it is held)
  const holdDryer = () => { if (!dp) return; W.dryer.updateMatrixWorld(true); const g = W.dryer.localToWorld(W.dryer.grip.clone()); arm(c, sd, g, v3(1, -0.6, -0.4)); };
  const restArm = (s) => { const sx = s === c.arms.indexOf(c.arms[s]) && s === R_(c) ? -1 : 1; c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0.05 + 0.03 * Math.sin(t * 1.7 + s), 0, (s === L_(c) ? 1 : -1) * W.armOut * (0.06 + 0.02 * Math.sin(t * 1.3 + s))); };
  const fold = (k = 1) => {   // forearms on the table round the skewer
    for (const s of [0, 1]) { const sx = s === R_(c) ? -1 : 1; arm(c, s, M(sx * 0.15, TABLE.TY + 0.07, SKZ - 0.02), v3(sx * 1, -0.5, -0.3), k); }
  };
  // ---- round one
  if (t < CUT.c1) { holdDryer(); restArm(other); face(c, 'trolle', t); c.neck.rotation.y = 0.08 * Math.sin(t * 1.5); return; }
  if (t < CUT.m1) { holdDryer(); restArm(other); face(c, 'Crusher', t); return; }
  if (t < CUT.c2) {
    restArm(sd); restArm(other);
    const s = W.shState(t);
    // he follows the shrimp with his head
    const hp = headP(c), look = s.p.clone().sub(hp); c.neck.rotation.y = clamp(Math.atan2(look.x, look.z) * 0.6, -0.6, 0.6); c.neck.rotation.x = clamp(-Math.atan2(look.y, Math.hypot(look.x, look.z)) * 0.5, -0.4, 0.5);
    if (t > 8.55 && t < 10.15) { c.neck.rotation.set(0.05 * Math.sin(t * 30), 0.25 * Math.sin(t * 9), 0.08 * Math.sin(t * 13)); for (const q of [0, 1]) { const sx = q === R_(c) ? -1 : 1; const up = ease(8.6, 8.8, t) * (1 - ease(9.9, 10.15, t)); c.arms[q].quaternion.identity(); c.arms[q].rotation.set(-0.5 * up, 0, (q === L_(c) ? 1 : -1) * qn('armZ', 1) * (2.3 + 0.25 * Math.sin(t * 15 + q * 2)) * up); } }
    const f = t < 4.92 ? 'Crusher' : t < 5.18 ? 'Boom' : t < 6.4 ? 'witness' : t < 8.55 ? 'Shocked' : t < 10.15 ? 'terrified' : 'Stare';
    face(c, f, t, { noBlink: f === 'terrified' }); return;
  }
  // ---- round two
  if (t < CUT.m2a) { holdDryer(); restArm(other); face(c, 'focused', t); return; }
  if (t < CUT.m2) { restArm(sd); restArm(other); c.neck.rotation.x = 0.12; face(c, 'notright', t); return; }
  if (t < CUT.c3) {
    const lk = ease(18.92, 19.4, t), bite = ease(19.85, 20.15, t) * (1 - ease(20.5, 20.8, t)), chew = t > 20.6 && t < 24.7 ? 1 : 0;
    lean(c, 0.3 * lk + 0.7 * bite + 0.06 * chew * Math.abs(Math.sin(t * 7))); fold(lk);
    if (t > 26.6) c.neck.rotation.x -= 0.18 * ease(26.6, 27.0, t);
    const f = t < 19.85 ? 'notright' : t < 20.6 ? 'pain' : t < 24.75 ? 'Nausea' : t < 26.25 ? 'Regret' : t < 26.6 ? 'durrr1' : 'snooze';
    face(c, f, t, { noBlink: true }); return;
  }
  // ---- round three
  if (t < CUT.m3) { holdDryer(); restArm(other); face(c, 'focused', t); return; }
  if (t < CUT.c4) {
    const lk = ease(34.67, 35.1, t), bites = [36.3, 37.6, 38.9], b = Math.max(...bites.map((b0) => ease(b0, b0 + 0.18, t) * (1 - ease(b0 + 0.35, b0 + 0.55, t))));
    lean(c, 0.3 * lk + 0.7 * b); fold(lk);
    const happy = t > 39.6;
    if (happy) { c.neck.rotation.z = 0.08 * Math.sin((t - 39.6) * 5); c.torso.rotation.x -= 0.06 * ease(39.6, 40.0, t); }
    const chewing = t > 36.4 && t < 39.6;
    const f = t < 36.2 ? 'neutral' : t < 39.6 ? 'happy' : t < 40.1 ? 'Awesome' : t < 41.7 ? 'Cheerful' : 'Omg';
    face(c, f, t, { viseme: chewing && f === 'happy' ? chewV(t, 36.45, 39.55) : null, closed: chewing && Math.sin(t * 3) > 0.6 }); return;
  }
  // ---- round four
  if (t < CUT.m4) { holdDryer(); if (t > 46.6 && t < 49.6) lean(c, 0.25 * ease(46.6, 47.3, t) * (1 - ease(48.9, 49.6, t))); restArm(other); face(c, 'focused', t); return; }
  restArm(sd); restArm(other); c.neck.rotation.x = 0.1;
  if (t > 54.0) { c.neck.rotation.x = 0.0; c.torso.rotation.x = -0.04; }
  face(c, t < 54.05 ? 'Forehead' : 'UGH', t, { noBlink: true });
}

// ---- the shrimp's state: on the skewer (cooking), or loose in round one
const sk = (t) => (t < 6.45 ? 0 : 1);
function shrimpState(t) {
  const sc = SC();
  const onSk = { p: sc.clone(), rz: 0, ry: 0, loose: false };
  if (t < 6.42 || t >= CUT.c2) return onSk;
  // the leap off the skewer onto the table (a flip, 6.45-6.72), it hops round on its curled tail (to 8.5), springs onto his head (8.5-8.75),
  // clings there (to 9.2), slides down over his face to his chest (9.2-9.7), hops off to his left and off the table (9.7-10.15)
  const TB = TABLE.TY + 0.119 * SHS, H = headP(W.noob).divideScalar(S), hop = (q) => 0.04 * Math.abs(Math.sin(q * 13));
  const keys = [[6.42, sc, 0], [6.72, v3(0.24, TB, 0.2), 0.5], [7.3, v3(0.05, TB, 0.3), -0.3], [7.9, v3(-0.22, TB, 0.18), 0.3], [8.5, v3(-0.08, TB, 0.04), 0.6]];
  if (t < 8.5) {
    let i = 0; while (i < keys.length - 2 && t >= keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]));
    const e = i === 0 ? k : easeInOut(k), p = a[1].clone().lerp(b[1], e); if (i === 0) p.y += 0.2 * Math.sin(PI * k); else p.y += hop(t);
    return { p, rz: i === 0 ? lerp(0, -2 * PI, easeInOut(k)) : 0, ry: lerp(a[2], b[2], e), loose: true, walking: i > 0 };
  }
  const top = H.clone().add(v3(0, 0.15 + 0.119 * SHS, 0)), chest = v3(-0.08, 0.98 + 0.119 * SHS - 0.1, NOOB.z + 0.25);
  if (t < 8.75) { const k = easeOut(clamp((t - 8.5) / 0.25)), from = v3(-0.08, TB, 0.04); const p = from.clone().lerp(top, k); p.y += 0.18 * Math.sin(PI * k); p.z += 0.12 * Math.sin(PI * k); return { p, rz: 0, ry: lerp(0.6, 0.2, k), loose: true, walking: true }; }
  if (t < 9.2) return { p: top.clone().add(v3(0.015 * Math.sin(t * 20), 0.006 * Math.abs(Math.sin(t * 17)), 0)), rz: 0.12 * Math.sin(t * 12), ry: 0.2, loose: true, walking: true };
  if (t < 9.7) { const k = easeIn(clamp((t - 9.2) / 0.5)); const p = top.clone().lerp(chest, k); p.z += 0.26 * Math.sin(PI * k); return { p, rz: 0.2 * Math.sin(PI * k), ry: 0, loose: true, walking: true }; }
  const k = clamp((t - 9.7) / 0.45), x = lerp(-0.08, -1.1, k), edge = -TABLE.W / 2, fall = Math.max(0, (edge - x) / 0.15);
  return { p: v3(x, (x > edge ? lerp(chest.y, TB, Math.min(1, k * 2.5)) + hop(t) : TB - 0.6 * fall * fall), lerp(chest.z, NOOB.z + 0.4, Math.min(1, k * 2))), rz: 0, ry: -PI / 2 + 0.3, loose: true, walking: true, gone: k >= 1 };
}
function cookAt(t) {   // 0 raw .. 3 charcoal, by round
  if (t < CUT.c2) return 0;
  if (t < CUT.c3) return ease(14.0, 16.8, t) * 0.9;
  if (t < CUT.c4) return lerp(0.9, 2, ease(31.4, 33.6, t));
  return lerp(2, 3, ease(47.0, 49.8, t));
}
function shrimp(t) {
  const s = W.sh, st = shrimpState(t);
  s.visible = !st.gone;
  s.position.copy(M(st.p.x, st.p.y, st.p.z));
  s.rotation.set(0, 0, 0);
  if (st.loose) {
    s.skewer.visible = false;
    s.rotation.order = 'YXZ'; s.rotation.y = st.ry; s.rotation.z = st.rz;
  } else s.skewer.visible = true;
  // the stick it left behind falls over on the table in round one
  W.loneStick.visible = t >= 6.45 && t < CUT.c2;
  if (W.loneStick.visible) { const k = easeIn(clamp((t - 6.5) / 0.35)); W.loneStick.position.copy(M(SKX, TABLE.TY, SKZ)); W.loneStick.rotation.set(0, 0.5, -k * (PI / 2 - 0.04)); }
  const raw = t < CUT.c2;
  s.legs(t, raw ? (st.walking ? 1 : t > 4.9 && t < 6.45 ? 0.35 : 0.08) : 0, raw ? 1 : 0.2);
  // the body flexes while alive
  s.body.rotation.z = raw && st.loose ? 0.15 * Math.sin(t * 16) : raw && t > 4.9 ? 0.06 * Math.sin(t * 9) : 0;
  s.cook(cookAt(t));
  const burn = t >= CUT.c4 ? ease(47.3, 48.2, t) * (1 - ease(48.8, 49.6, t)) : 0;
  s.ember(burn * 0.35, t);
  s.crumble(t >= 54.0 ? clamp((t - 54.0) / 0.65) : 0);
  W.ash.visible = t >= 54.0; if (W.ash.visible) W.ash.set(clamp((t - 54.0) / 0.9), SC().multiplyScalar(S), TABLE.TY * S, S * SHS);
  if (t >= 54.0) s.skewer.visible = true;   // the bare stick stays
}

// ---- cameras (metres): [pos, look, fov]
function camAt(t) {
  const sc = SC(), cx = sc.x, cy = sc.y, cz = sc.z;
  const L = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  let pos, look, fov, name;
  const close = (t0) => { const k = ease(t0, t0 + 6, t); return { pos: L([cx + 0.05, cy + 0.3, cz + 0.84], [cx + 0.04, cy + 0.28, cz + 0.76], k), look: [cx + 0.03, cy + 0.06, cz], fov: 36 }; };
  const medL = [0, 1.15, -0.52];
  if (t < CUT.c1) { name = 'med1'; pos = L([0, 1.0, 1.38], [0, 1.0, 1.28], ease(0, 2.2, t)); look = medL; fov = 38; }
  else if (t < CUT.m1) { name = 'cu1'; ({ pos, look, fov } = close(CUT.c1)); }
  else if (t < CUT.c2) {
    name = 'med2'; pos = L([0.0, 1.0, 1.40], [0.0, 1.01, 1.23], ease(4.3, 12, t)); look = medL.slice(); fov = 38;
    if (t > 8.4 && t < 10.3) { const k = ease(8.4, 8.7, t) * (1 - ease(10.0, 10.3, t)); look = L(look, [0, 1.25, -0.57], k); }
  }
  else if (t < CUT.m2a) { name = 'cu2'; ({ pos, look, fov } = close(CUT.c2)); }
  else if (t < CUT.m2) { name = 'med3'; pos = [0.14, 1.02, 1.13]; look = [0, 1.18, -0.52]; fov = 36; }
  else if (t < CUT.c3) { name = 'eat1'; pos = L([0.06, 1.04, 0.98], [0.05, 1.05, 0.86], ease(18.9, 28, t)); look = [0, 1.17, -0.52]; fov = 40; }
  else if (t < CUT.m3) { name = 'cu3'; ({ pos, look, fov } = close(CUT.c3)); }
  else if (t < CUT.c4) { name = 'eat2'; pos = L([-0.07, 1.04, 1.00], [-0.05, 1.05, 0.88], ease(34.7, 43.3, t)); look = [0, 1.17, -0.52]; fov = 40; }
  else if (t < CUT.m4) { name = 'cu4'; ({ pos, look, fov } = close(CUT.c4)); if (t > 46.4) { const k = ease(46.4, 47.2, t); pos = L(pos, [cx + 0.03, cy + 0.36, cz + 0.95], k); look = L(look, [cx + 0.02, cy + 0.12, cz], k); fov = lerp(fov, 38, k); } }
  else { name = 'med4'; pos = L([0.0, 1.0, 1.28], [0.0, 1.02, 1.08], ease(52.0, 56.3, t)); look = medL; fov = 38; }
  return { name, pos, look, fov };
}

// ---- the timer bar (the Short's own on-screen text): white words, the current one green
function hud(t) {
  const r = round(t);
  if (W.hudR !== r) { W.hudR = r; W.hud.innerHTML = ['1s', '1m', '10m', '1h'].map((s, i) => `<span style="color:${i === r ? '#2fe04a' : '#ffffff'}">${s}</span>`).join(''); }
}

function renderAt(t) {
  applyEnv(ctx, BASE);
  shrimp(t);
  // the dryer: in his hand, aimed, or lying on the table
  const dp = dryerPose(t), D = W.dryer;
  if (dp) { const dir = dp.aim.clone().sub(dp.mouth).normalize(); D.position.copy(dp.mouth.clone().addScaledVector(dir, -0.19 * DS).multiplyScalar(S)); D.lookAt(dp.aim.clone().multiplyScalar(S).addScaledVector(dir, 10)); }
  else { D.position.copy(DRYER_REST.pos).multiplyScalar(S); D.rotation.copy(DRYER_REST.rot); }
  D.updateMatrixWorld(true);
  noob(t);
  const c = camAt(t); let pos = c.pos.slice(), look = c.look.slice();
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); c.fov = o[6] || 50; } }
  const sh = { name: c.name, pos: M(...pos), look: M(...look), fov: c.fov };
  // hot air while the dryer blows (only in the close shots, where the original shows it), steam off the cooked shrimp, smoke while it chars
  const blowing = c.name.startsWith('cu') && dp ? ease(0, 1, 1) * smooth(0, 0.6, (t - [CUT.c1, CUT.c2, CUT.c3, CUT.c4][round(t)])) : 0;
  const scW = SC().multiplyScalar(S);
  W.heat.set(t, blowing, dp ? D.tip() : scW, scW, sh.pos, round(t) === 3 && t > 47 ? '#ffb070' : '#ffe2b8');
  const r = round(t);
  const steam = r === 2 ? ease(32.2, 33.6, t) * (t < CUT.m3 ? 1 : 0.3) : 0;
  W.steam.set(t, steam, scW.clone().add(v3(0, 0.1 * S, 0)), '#fff4e6', 0.35 * S, 0.08 * S, 0.28);
  const smk = r === 3 ? ease(47.6, 48.6, t) * (1 - 0.65 * ease(51.0, 52.5, t)) : 0;
  W.smoke.set(t, smk, scW.clone().add(v3(0, 0.08 * S, 0)), '#3a3430', 0.6 * S, 0.11 * S, 0.5);
  // embers: tiny sparks off the charring shrimp
  { const e = W.embers, on = r === 3 ? ease(47.4, 48.0, t) * (1 - ease(50.2, 51.0, t)) : 0, m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < e.count; i++) { const life = 0.8 + 0.6 * hash(i), ph = ((t + hash(i * 3.3) * life) % life) / life, a = hash(i * 1.7) * 6.28, s = on > 0 ? 0.004 * S * (1 - ph) : 0;
      m4.compose(scW.clone().add(v3(Math.cos(a) * 0.1 * S + 0.05 * S * ph * Math.sin(i), (0.4 * ph - 0.08 + 0.13 * Math.sin(a)) * S, Math.sin(a) * 0.05 * S)), q, v3(s, s, s)); e.setMatrixAt(i, m4); }
    e.instanceMatrix.needsUpdate = true; }
  // dust motes in the lamp light
  { const d = W.dust, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < d.count; i++) { const x = -1.2 + 2.4 * hash(i * 1.3) + 0.05 * Math.sin(t * 0.3 + i), y = 0.6 + 1.3 * ((hash(i * 2.1) + t * 0.01 * (0.5 + hash(i))) % 1), z = -1.0 + 2.2 * hash(i * 3.7) + 0.05 * Math.cos(t * 0.25 + i * 2), s = 0.0012 + 0.0016 * hash(i * 5); m4.compose(M(x, y, z), q, v3(s, s, s).multiplyScalar(S)); d.setMatrixAt(i, m4); } d.instanceMatrix.needsUpdate = true; }
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 2 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, -dd * 0.9).add(v3(0, dd * 0.9, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); }
  hud(t);
  W.scene.updateMatrixWorld(true);
  frame(ctx, t, sh, { steady: c.name.startsWith('cu'), shake: (t > 8.55 && t < 8.75) ? 0.5 : 0, shadowSpan: 6 });
  return c.name;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: ['farm_noob'] });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.02; camera.far = 2000; camera.updateProjectionMatrix();
  ctx.cap.style.display = 'none';
  await loadAlti(['neutral', 'focused', 'happy', 'terrified', 'trolle', 'Crusher', 'Boom', 'witness', 'Shocked', 'Stare', 'notright', 'pain', 'Nausea', 'Regret', 'durrr1', 'snooze', 'Awesome', 'Cheerful', 'Omg', 'Forehead', 'UGH', 'blink']);
  const PFS = ['base-cabinet-run-71d050', 'open-kitchen-shelf-f751de', 'fridge-freezer-fb9b5a', 'kitchen-extraction-canopy-94df44', 'kitchen-sink-7ea438', 'toaster-0d6c5c', 'basil-pot-125949', 'table-lamp-e25998', 'floor-houseplant-8fad17', 'kitchen-bin-ac6752', 'bar-stool-0de3c8'];
  await loadPF(PFS);
  U.skinGlow = 0.1;
  // the noob: the classic yellow / blue / green noob
  const c = makeCharacter({ avatar: 'farm_noob', alti: true, skin: '#f5cd30', caustic: false, scale: 1 }); scene.add(c.root); c.K = 1; W.noob = c;
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (/bun|hair/i.test(o.material?.name || '')) o.visible = false; } });
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
  const bb = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && o.visible && /(^|_)head$/i.test(o.material.name || '')) hb.expandByObject(o); }); if (hb.isEmpty()) c.head.traverse((o) => { if (o.isMesh && o.visible && !/acc_/i.test(o.material?.name || '')) hb.expandByObject(o); }); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3()));
  const hgt = (bb.max.y - bb.min.y) / S; c.K = qn('noobh', 1.5) / hgt; W.armOut = 1; console.warn('noob height', hgt.toFixed(2), 'K', c.K.toFixed(3), 'hip', (c.hipY / S).toFixed(2), JSON.stringify(Object.fromEntries(Object.entries(c.J).map(([a, x]) => [a, +(x / S).toFixed(2)]))));
  // the set: the room, the table, the shrimp, the dryer
  const R = new THREE.Group(); R.scale.setScalar(S); scene.add(R);
  const room = K.kitchen(); R.add(room.g); W.room = room;
  R.add(K.table());
  W.sh = K.shrimp(); W.sh.scale.setScalar(S * SHS); scene.add(W.sh);
  W.loneStick = new THREE.Group(); { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.3, 10), new THREE.MeshStandardMaterial({ color: '#c89a5a', roughness: 0.7 })); st.position.y = 0.15; st.castShadow = true; W.loneStick.add(st); W.loneStick.scale.setScalar(S * SHS); scene.add(W.loneStick); }
  W.dryer = K.dryer(); W.dryer.scale.setScalar(S * DS); scene.add(W.dryer);
  W.ash = K.ash(); scene.add(W.ash);
  W.heat = K.heat(70); scene.add(W.heat);
  W.steam = K.smoke(30); scene.add(W.steam); W.smoke = K.smoke(46); scene.add(W.smoke);
  { const e = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#ff8a30', toneMapped: false }), 60); e.frustumCulled = false; e.castShadow = false; e.userData.noAO = true; scene.add(e); W.embers = e; }
  // Polyfork props round the kitchen (metres, the back wall at z = room.z0)
  const at = (id, x, z, ry = 0, s = 1, y = 0) => { const m = pf(id, { x: x * S, y: y * S, z: z * S, ry, s }); scene.add(m); return m; };
  const zb = room.z0;
  at('base-cabinet-run-71d050', -1.55, zb + 0.32, 0); at('base-cabinet-run-71d050', 1.55, zb + 0.32, 0);
  at('kitchen-sink-7ea438', 0, zb + 0.32, 0);
  at('open-kitchen-shelf-f751de', -1.5, zb + 0.15, 0, 1, 1.45); at('open-kitchen-shelf-f751de', 1.5, zb + 0.15, 0, 1, 1.45);
  at('fridge-freezer-fb9b5a', -2.35, zb + 0.4, 0);
  at('toaster-0d6c5c', 1.2, zb + 0.32, -0.2, 1, 0.9); at('basil-pot-125949', 0.55, zb + 0.3, 0, 1, 0.9); at('basil-pot-125949', -0.6, zb + 0.3, 0.6, 1, 0.9);
  at('table-lamp-e25998', 1.85, zb + 0.32, 0, 1, 0.9);
  at('floor-houseplant-8fad17', 2.3, -0.8, 0); at('kitchen-bin-ac6752', -2.3, -0.6, 0.4); at('bar-stool-0de3c8', 0.9, -0.95, 0.3);
  // light: the warm key (the stage sun, front left), warm pendants over the table, a warm window glow, a rim from behind, warm bounce off the table
  for (const L of room.lamps) { const l = new THREE.PointLight('#ffb060', qn('pl', 3.2), 2.2 * S, 1.4); L.getWorldPosition(l.position); l.position.multiplyScalar(S); l.position.y -= 0.08 * S; scene.add(l); }
  { const l = new THREE.PointLight('#ffc480', qn('wl', 2.4), 3 * S, 1.3); l.position.copy(M(0, 1.8, zb + 0.5)); scene.add(l); }
  { const l = new THREE.PointLight('#ffa860', qn('bl', 1.3), 1.4 * S, 1.6); l.position.copy(M(0.1, TABLE.TY + 0.1, 0.45)); scene.add(l); }
  { const l = new THREE.PointLight('#ffb070', qn('tl', 1.2), 1.2 * S, 1.6); l.position.copy(M(1.85, 1.3, zb + 0.4)); scene.add(l); }
  W.rimP = new THREE.DirectionalLight('#ffd09a', qn('rim', 0.9)); scene.add(W.rimP, W.rimP.target);
  { const n = 110, d = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe6c0', transparent: true, opacity: 0.3, toneMapped: false }), n); d.frustumCulled = false; d.castShadow = false; d.userData.noAO = true; scene.add(d); W.dust = d; }
  W.shState = shrimpState;
  // the timer bar
  { const h = document.createElement('div'); h.id = 'hud1018';
    h.style.cssText = "position:absolute;left:0;right:0;top:250px;display:flex;justify-content:center;gap:58px;font-family:'ITTInter',sans-serif;font-weight:900;font-size:92px;letter-spacing:-1px;-webkit-text-stroke:16px #000;paint-order:stroke fill;text-shadow:0 8px 0 rgba(0,0,0,0.5);pointer-events:none;";
    document.getElementById('stage').insertBefore(h, document.getElementById('black')); W.hud = h; W.hudR = -1; }
  window.__ep1018 = { W, THREE, ctx };
  return expose(ctx, renderAt, 40.5, {});
}
