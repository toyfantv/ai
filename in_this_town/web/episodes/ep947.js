// ep947 "Wake up, someone's in the closet!": a beat-for-beat remake of YouTube Short 8uU4t4WPFRU (Skit Happens 3D, 20.4 s, 9:16) on its
// ORIGINAL audio, unchanged (tools/ep947/mkep.py; no TTS, no captions: the Short has none). The camera is the unseen sibling's POV the whole way.
// 0 wake the kid | 1.5 "What?" | 3.7 he hops down: "Stay here. I'll check." | 5.2 walks to the wardrobe | 7.45 opens it | 8.72 "It's clear."
// 9.6 he vanishes inside | 10.0 the POV bolts, dives under its own bed (11.2), "No! No! No!" | 16.15 the kid walks past | 16.7 crawls out
// 17.7 the kid pops up at the foot of the bed: "It's just me!" ... "Are you crazy?"
// Set kit: engine/closet947.js (metres; M() = 3.4 units a metre). Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as FX from '../engine/fridge993.js';
import * as RM from '../engine/closet947.js';

const { S, M, hash } = T7, PI = Math.PI;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep947', qn = (k, d) => +(Q.get(k) ?? d);
const BASE = { ...DAY, ...P({ top: '#2a2420', horizon: '#3a2e26', haze: '#2a221c', sunColor: '#ffc68a', hemiSky: '#ffe2c4', hemiGround: '#8a5a3a' }),
  sunDir: v3(-0.38, 0.82, 0.42), sunI: qn('sun', 2.0), hemiI: qn('hemi', 0.75), amb: 0.12, envI: 0.4, bounce: 0.3, exposure: qn('ex', 1.0),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.1), contrast: qn('con', 1.06), clarity: qn('cla', 0.2), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
// the kid's lines (word times from faster-whisper, analysis/words.json in the video-farm source folder)
const KIDW = [['What', 1.5, 1.78], ['Stay', 3.72, 4.04], ['here', 4.04, 4.44], ["I'll", 4.84, 4.96], ['check', 4.96, 5.22], ["It's", 8.78, 9.24], ['clear', 9.24, 9.52],
  ["It's", 17.92, 18.4], ['just', 18.42, 18.56], ['me', 18.56, 18.9], ['Are', 19.36, 19.46], ['you', 19.46, 19.58], ['crazy', 19.58, 20.04]];

// ---- bodies (the ep939 rig helpers)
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
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw)), rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));   // the body's own right
const arm = (c, sd, T0, pole = v3(0, -1, 0), k = 1) => ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, T0, pole, k);
const leg = (c, sd, T0, pole, k = 1) => ik(c, c.legs[sd], c.knee[sd], c.J.thigh, c.J.shin, T0, pole, k);
const R_ = (c) => c.rightSide, L_ = (c) => c.leftSide;
const headP = (c, dy = 0) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(c.eyeL.clone().add(v3(0, dy * S, 0))); };
function place(c, x, y, z, yaw = 0) { c.root.visible = true; c.root.position.copy(M(x, y, z)); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); }
const bp = (c, r, u, f) => { const y = c.root.rotation.y, k = c.K * S; return c.root.position.clone().addScaledVector(rgt(y), r * k).addScaledVector(fwd(y), f * k).add(v3(0, u * k, 0)); };
function walk(c, t, sp = 8, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp; c.arms[0].rotation.x = -p * amp; c.arms[1].rotation.x = p * amp; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.5 * amp; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * (c.J.thigh + c.J.shin) * 0.8; }
function idle(c, t, ph = 0) { const s = Math.sin(t * 2.2 + ph) * 0.03; c.arms[0].rotation.z = 0.06 + s; c.arms[1].rotation.z = -0.06 - s; c.torso.rotation.x = 0.01 + 0.4 * s; }
const tow = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);
const angLerp = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
function face(c, name, t, o = {}) { const vis = o.talk === false ? null : KIDW.map(([w, a, b]) => visemeAt(w, a, b, t)).find((v) => v); c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, 0.3), viseme: vis || undefined }); }
const talking = (t) => KIDW.some(([, a, b]) => t >= a && t < b);

// ---- the kid
const SIT = { x: -1.05, z: RM.BED1.z + RM.BEDW / 2 - 0.08 }, STAND = { x: -0.95, z: -1.0 }, DOORF = { x: 2.48, z: -0.62 }, INSIDE = { x: 3.28, z: -0.78 }, DOORWAY = { x: 2.98, z: -0.02 };
function lieOn(c, t, prop) {   // prone on the kid's bed, head on the pillow (-x); prop 0..1 = up on the elbows, head turned to the POV (+z)
  const k = c.K * S, yaw = -PI / 2; c.root.visible = true; c.root.rotation.y = yaw; c.root.rotation.x = lerp(1.5, 1.32, prop);
  const hx = -1.26 + 0.08 * prop; c.root.position.copy(M(hx, 0, RM.BED1.z - 0.05)); c.root.position.x = hx * S + c.hipY * c.K; c.root.position.y = RM.MATT * S + 0.06 * k + 0.05 * k * prop;
  c.neck.rotation.order = 'YXZ'; c.neck.rotation.y = lerp(-0.9, 1.05, prop); c.neck.rotation.x = lerp(0.1, -0.6, prop); c.torso.rotation.x = -0.1 * prop;
  c.root.updateMatrixWorld(true);
  for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; const o = M(hx, RM.MATT, RM.BED1.z - 0.05); arm(c, i, o.clone().addScaledVector(fwd(yaw), lerp(0.62, 0.78, prop) * k).addScaledVector(rgt(yaw), s * lerp(0.3, 0.2, prop) * k).setY(RM.MATT * S + lerp(0.04, 0.03, prop) * k), rgt(yaw).multiplyScalar(s).add(v3(0, -0.5, 0))); c.legs[i].rotation.z = s * -0.06; c.knee[i].rotation.x = 0.25 * prop * (s > 0 ? 1 : 0.4); }
}
function sitEdge(c, t) {   // on the edge of the kid's bed, facing the POV, legs dangling
  const k = c.K * S; place(c, SIT.x, 0, SIT.z, 0); c.root.position.y = RM.MATT * S + 0.0 * k - c.hipY * c.K + 0.06 * k; c.root.updateMatrixWorld(true);
  const hu = c.hipY / S; for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; leg(c, i, bp(c, s * 0.13, hu - 0.5, 0.36 + 0.06 * Math.sin(t * 7 + i * 2)), v3(0, 0.6, 1)); arm(c, i, bp(c, s * 0.34, hu - 0.02, 0.02), rgt(0).multiplyScalar(s)); }
  c.torso.rotation.x = 0.08;
}
function cast(t) {
  const c = W.kid; rs(c); c.root.visible = false;
  if (t < 3.55) {   // in bed: asleep, then up on the elbows ("What?"), then sitting up (off camera, 2.2-3.5)
    if (t < 2.25) { const pr = ease(1.38, 1.6, t); lieOn(c, t, pr); face(c, pr > 0.5 ? 'nervous' : 'sleepy', t, { closed: pr < 0.5 }); }
    else { const k = ease(2.25, 3.45, t); if (k < 0.5) { lieOn(c, t, 1); c.root.rotation.x = lerp(1.32, 0.3, k * 2); c.root.position.y += 0.15 * S * c.K * k; } else { sitEdge(c, t); c.root.rotation.x = lerp(0.6, 0, (k - 0.5) * 2); } face(c, 'neutral', t); }
    return;
  }
  if (t < 4.0) {   // sitting on the edge, then the hop down
    if (t < 3.82) { sitEdge(c, t); face(c, 'focused', t); return; }
    const k = (t - 3.82) / 0.18, e = easeIn(k); rs(c); const x = lerp(SIT.x, STAND.x, k), z = lerp(SIT.z + 0.12, STAND.z, easeOut(k)); place(c, x, 0, z, 0);
    c.root.position.y = lerp(RM.MATT * S - c.hipY * c.K + 0.06 * c.K * S, 0, e); c.legs.forEach((l) => { l.rotation.x = lerp(-1.2, -0.2, k); }); c.knee.forEach((j) => { j.rotation.x = (j.sgn ?? 1) * lerp(1.1, 0.4, k); }); face(c, 'focused', t); return;
  }
  if (t < 5.12) {   // on the rug: "Stay here. I'll check." pointing at the wardrobe with the left hand
    place(c, STAND.x, 0, STAND.z, lerp(0, 0.25, ease(4.5, 5.0, t))); const land = 1 - smooth(4.0, 4.15, t); c.hips.position.y = c.hipY - land * 0.25 * c.J.thigh; c.knee.forEach((j) => { j.rotation.x = (j.sgn ?? 1) * land * 0.7; }); c.legs.forEach((l) => { l.rotation.x = -land * 0.35; }); idle(c, t);
    const pt = ease(4.12, 4.3, t) * (1 - ease(4.95, 5.1, t)); const sh = bp(c, -0.2, 0.75, 0); arm(c, L_(c), sh.clone().add(M(0.42, 0.06, -0.05)).lerp(bp(c, -0.26, 0.4, 0.05), 1 - pt), v3(0, -0.6, 0.6));
    c.neck.rotation.y = 0.35 * ease(4.2, 4.4, t) * (1 - ease(4.5, 4.8, t)); face(c, 'focused', t); return;
  }
  if (t < 7.38) {   // the walk to the wardrobe
    const k = smooth(5.12, 7.38, t), d = easeInOut(k), x = lerp(STAND.x, DOORF.x, d), z = lerp(STAND.z, DOORF.z, d), yaw0 = tow(STAND.x, STAND.z, DOORF.x, DOORF.z);
    place(c, x, 0, z, angLerp(0.25, yaw0, smooth(5.12, 5.4, t))); walk(c, t, 11, 0.6 * Math.sin(PI * Math.min(1, k * 1.15)) + 0.05); face(c, 'neutral', t); return;
  }
  const ward = W.O.ward, hinge = M(RM.WARD.x - 0.02, 0, RM.WARD.z1), dk = W.doorK(t), handle = (() => { const a = 1.75 * dk, r = 0.74; return M(RM.WARD.x - 0.05 - r * Math.sin(a), 1.2 * 0 + 0.55, RM.WARD.z1 - r * Math.cos(a)); })();
  if (t < 7.98) {   // reach the handle, pull it open (stepping back with it)
    const yaw = tow(DOORF.x, DOORF.z, RM.WARD.x, -0.3); place(c, DOORF.x - 0.12 * dk, 0, DOORF.z - 0.04 * dk, yaw); idle(c, t);
    const hp = handle.clone(); hp.y = 0.56 * c.K * S / 1.0 * 0 + 0.52 * S; arm(c, R_(c), hp, v3(1, -0.5, 0), ease(7.38, 7.5, t)); c.torso.rotation.x = 0.12; face(c, 'focused', t); return;
  }
  if (t < 9.62) {   // into the doorway, a look inside, then turn to the POV: "It's clear."
    const k = ease(7.98, 8.5, t), x = lerp(DOORF.x - 0.12, DOORWAY.x, k), z = lerp(DOORF.z - 0.04, DOORWAY.z, k), turn = ease(8.6, 8.85, t);
    place(c, x, 0, z, angLerp(PI / 2, -PI / 2 + 0.25, turn)); if (k > 0 && k < 1) walk(c, t, 10, 0.4 * Math.sin(PI * k)); else idle(c, t);
    if (turn < 0.5) { c.torso.rotation.x = 0.2 * ease(8.1, 8.4, t); c.neck.rotation.y = 0.5 * Math.sin((t - 8.2) * 6) * ease(8.15, 8.3, t); }
    const gest = ease(8.9, 9.05, t) * (1 - ease(9.35, 9.5, t)); for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; arm(c, i, bp(c, s * 0.42, 0.62, 0.16), rgt(c.root.rotation.y).multiplyScalar(s), gest); }
    face(c, turn > 0.5 ? 'happy' : 'focused', t); return;
  }
  if (t < 9.95) {   // in, and out of sight behind the closed panels
    const k = ease(9.62, 9.9, t); place(c, lerp(DOORWAY.x, INSIDE.x, k), 0, lerp(DOORWAY.z, INSIDE.z, k), angLerp(-PI / 2 + 0.25, PI, ease(9.62, 9.75, t))); walk(c, t, 11, 0.45); face(c, 'neutral', t); return;
  }
  if (t >= 16.08 && t < 16.8) {   // walks past in the background (seen from under the bed)
    const k = smooth(16.08, 16.8, t); place(c, lerp(0.75, -1.5, k), 0, 2.72, -PI / 2); walk(c, t, 10, 0.5); c.neck.rotation.y = 0.5; face(c, 'neutral', t); return;
  }
  if (t >= 17.45) {   // at the foot of the POV's bed: pops up, waves ("It's just me!"), laughs, "Are you crazy?"
    const up = easeOut(smooth(17.62, 17.85, t)); place(c, 0.4, 0, RM.BED2.z - 0.05, -PI / 2 - 0.05); const cr = 1 - up; c.hips.position.y = c.hipY - cr * 0.55 * (c.J.thigh + c.J.shin); c.knee.forEach((j) => { j.rotation.x = (j.sgn ?? 1) * cr * 1.6; }); c.legs.forEach((l) => { l.rotation.x = -cr * 0.9; }); c.torso.rotation.x = cr * 0.35; idle(c, t);
    const wave = ease(17.95, 18.1, t) * (1 - ease(18.6, 18.75, t)), laugh = t > 18.62 && t < 19.2;
    arm(c, R_(c), bp(c, 0.36 + 0.07 * Math.sin((t - 17.95) * 16), 1.08, 0.1), v3(1, -0.6, 0), wave);
    const sh = ease(19.36, 19.5, t) * (1 - ease(20.0, 20.2, t)); for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; arm(c, i, bp(c, s * 0.42, 0.66, 0.2), rgt(c.root.rotation.y).multiplyScalar(s), sh); }
    if (laugh) { c.torso.rotation.x = -0.12; c.neck.rotation.x = -0.18 + 0.05 * Math.sin(t * 30); }
    c.neck.rotation.z = 0.12 * Math.sin((t - 17.9) * 3) * up;
    face(c, laugh ? 'laugh' : t > 19.3 ? 'skeptic' : 'happy', t, { talk: !laugh }); return;
  }
}

// ---- the POV camera (metres). keys: [t, pos, look, fov]
const P0 = [-1.1, 1.0, 0.82];
function camAt(t) {
  const kid = () => { const h = headP(W.kid); return [h.x / S, h.y / S, h.z / S]; };
  const L = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  const CL = [2.0, 1.1, -1.1];
  let pos = P0.slice(), look, fov = 48, run = 0, name = 'bed';
  if (t < 1.4) { const sleeper = [-1.68, 0.66, -1.92], k = ease(0.38, 0.78, t); look = L(sleeper, CL, k); fov = lerp(34, 64, k); pos = L([-1.2, 1.08, 0.7], P0, k); name = 'wake'; }
  else if (t < 2.0) { const k = ease(1.38, 1.56, t), k2 = ease(1.92, 2.0, t); look = L(L(CL, [-1.62, 0.78, -1.92], k), CL, k2); fov = lerp(64, 56, k) + 8 * k2; name = 'what'; }
  else if (t < 3.55) { look = CL.slice(); fov = 64; name = 'closet'; }
  else if (t < 5.2) { const k = ease(3.55, 3.75, t); look = L(CL, kid(), k); look[1] -= 0.05; fov = 60; pos = L(P0, [-1.05, 1.05, 0.62], ease(3.7, 4.2, t)); name = 'hop'; }
  else if (t < 9.95) { const kd = kid(), k = ease(7.6, 8.4, t); look = L(kd, [2.95, 0.8, 0.0], 0.1 + 0.3 * k); look[1] = lerp(0.6, 0.85, k); fov = lerp(60, 50, ease(5.2, 7.4, t)); pos = L([-1.05, 1.05, 0.62], [-1.05, 1.08, 0.95], ease(5.2, 6.5, t)); name = 'walk'; }
  else if (t < 11.55) {   // the bolt: whip right, off the bed, whip back, down and under the bed
    name = 'run'; run = 1;
    const K = [[9.95, [-1.05, 1.08, 0.95], [2.95, 0.8, 0.0], 50], [10.22, [-0.4, 1.25, 1.0], [3.0, 1.0, 3.2], 56], [10.45, [0.55, 1.3, 1.7], [0.9, 1.05, 4.0], 58], [10.72, [1.25, 1.25, 0.9], [-1.4, 0.45, 0.2], 58],
      [10.98, [0.15, 0.95, -0.2], [-0.9, 0.2, 0.6], 58], [11.22, [-0.62, 0.32, -0.25], [-0.62, 0.2, 2.6], 62], [11.55, [-0.7, 0.12, 1.15], [-0.62, 0.42, 3.6], 66]];
    let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = easeInOut(clamp((t - a[0]) / (b[0] - a[0])));
    pos = L(a[1], b[1], k); look = L(a[2], b[2], k); fov = lerp(a[3], b[3], k); pos[1] += 0.05 * Math.abs(Math.sin(t * 17)) * (t < 10.95 ? 1 : 0);
  }
  else if (t < 16.7) { name = 'under'; pos = [-0.7, 0.12, 1.15]; look = [-0.62 + 0.12 * Math.sin(t * 0.7), 0.42, 3.6]; fov = 70; if (t > 16.0) { const k = ease(16.0, 16.3, t); look[0] = lerp(look[0], -0.3, k); } }
  else if (t < 17.62) {   // crawl out the far side, up, round onto the bed
    name = 'out';
    const K = [[16.7, [-0.7, 0.12, 1.15], [-0.62, 0.42, 3.6], 70], [16.98, [-0.68, 0.26, 1.8], [-0.6, 0.3, 3.6], 62], [17.25, [-0.9, 0.72, 2.05], [1.2, 0.5, 0.0], 58], [17.62, [-1.3, 1.02, 1.08], [0.45, 0.62, 0.92], 54]];
    let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = easeInOut(clamp((t - a[0]) / (b[0] - a[0])));
    pos = L(a[1], b[1], k); look = L(a[2], b[2], k); fov = lerp(a[3], b[3], k); run = 0.5;
  }
  else { name = 'foot'; pos = L([-1.3, 1.02, 1.08], [-1.5, 1.32, 1.0], ease(17.62, 18.0, t)); const kd = kid(); look = L([0.45, 0.62, 0.92], [kd[0], kd[1] - 0.2, kd[2]], 0.6); fov = lerp(54, 64, ease(17.62, 18.0, t)); }
  return { name, pos, look, fov, run };
}

function renderAt(t) {
  applyEnv(ctx, BASE);
  W.O.ward.open(W.doorK(t));
  cast(t);
  const c = camAt(t); let pos = c.pos.slice(), look = c.look.slice();
  if (c.name === 'under') { const tr = 0.006 * (noise1(t * 9) + 0.6 * Math.sin(t * 41)); pos[1] += tr; look[0] += 0.03 * noise1(t * 7 + 3); }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); c.fov = o[6] || 50; } }
  const sh = { name: c.name, pos: M(...pos), look: M(...look), fov: c.fov };
  // dust motes in the downlights' beams
  { const d = W.dust, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < d.count; i++) { const x = -3 + 6.2 * hash(i * 1.3) + 0.15 * Math.sin(t * 0.3 + i), y = 0.2 + 2.4 * ((hash(i * 2.1) + t * 0.012 * (0.5 + hash(i))) % 1), z = -2.5 + 5.8 * hash(i * 3.7) + 0.15 * Math.cos(t * 0.25 + i * 2), s = 0.0015 + 0.002 * hash(i * 5); m4.compose(M(x, y, z), q, v3(s, s, s).multiplyScalar(S)); d.setMatrixAt(i, m4); } d.instanceMatrix.needsUpdate = true; }
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 3 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, dd * 0.9).add(v3(0, dd * 0.8, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); }
  const warm = 'rgba(255,240,214,0.45)'; let afx = {};
  if (c.name === 'run' && ((t > 9.98 && t < 10.22) || (t > 10.45 && t < 10.72))) afx = { streak: 0.4, angle: 0, streakColor: warm };
  W.fxA.set(t, afx);
  W.scene.updateMatrixWorld(true);
  frame(ctx, t, sh, { steady: c.name === 'run', shake: c.name === 'run' && t > 11.18 && t < 11.3 ? 0.4 : 0, shadowSpan: 16, captionsOff: ctx.dur - 0.02 });
  return c.name;
}

// the avatar's clothes, repainted pixel by pixel: fn(r, g, b) -> [r, g, b] or null
function repaint(c, re, fn) {
  c.root.traverse((o) => { if (!o.isMesh || !o.material?.map?.image) return; if (!re.test(o.material.name || '')) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = fn(a[i], a[i + 1], a[i + 2]); if (q) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } } g.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; tx.wrapS = o.material.map.wrapS; tx.wrapT = o.material.map.wrapT; tx.anisotropy = 8; o.material = o.material.clone(); o.material.map = tx; o.material.color?.set('#ffffff'); o.material.needsUpdate = true; });
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tint = (h, lo = 0.62, hi = 0.55) => { const c = hex(h); return (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, k = lo + hi * l; return c.map((x) => Math.min(255, x * k)); }; };

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: ['farm_ep30_boy'] });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.05; camera.far = 2000; camera.updateProjectionMatrix();
  ctx.cap.style.display = 'none';
  await loadAlti(['neutral', 'nervous', 'focused', 'happy', 'laugh', 'skeptic', 'sleepy', 'blink']);
  await loadPF(['fern-plant-1559b8', 'chest-of-drawers-cbe3e7', 'sideboard-dd343b', 'floor-houseplant-8fad17']);
  const eggs = await Promise.all(['llamacorn', 'roblox_song'].map(async (n) => { const tx = await new THREE.TextureLoader().loadAsync(`/web/assets/eggs/${n}.jpg`); tx.colorSpace = THREE.SRGBColorSpace; return tx; }));
  U.skinGlow = 0.1;
  // the kid: a blonde toddler in a red-and-white top, black shorts, bare shins, black shoes
  const c = makeCharacter({ avatar: 'farm_ep30_boy', alti: true, skin: '#f3cba2', caustic: false, scale: 1 }); scene.add(c.root); c.K = 1; W.kid = c;
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  repaint(c, /hair/i, tint('#f2c64a', 0.55, 0.75)); repaint(c, /UpperTorso|UpperArm/i, tint('#d8261e', 0.7, 0.4)); repaint(c, /LowerTorso/i, tint('#f4f2ee', 0.8, 0.25));
  repaint(c, /UpperLeg/i, tint('#24242a', 0.8, 0.4)); repaint(c, /LowerLeg|LowerArm|Hand/i, () => hex('#f3cba2')); repaint(c, /Foot/i, tint('#1c1c20', 0.8, 0.5));
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
  const bb = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && /(^|_)head$/i.test(o.material.name || '')) hb.expandByObject(o); }); if (hb.isEmpty()) hb.setFromObject(c.head); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3()));
  const hgt = (bb.max.y - bb.min.y) / S; c.K = qn('kidh', 0.98) / hgt; console.warn('kid height', hgt.toFixed(2), 'K', c.K.toFixed(3), 'hip', (c.hipY / S).toFixed(2), JSON.stringify(Object.fromEntries(Object.entries(c.J).map(([a, x]) => [a, +(x / S).toFixed(2)]))));
  // the room
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R); W.O = RM.room(R, { eggs });
  W.doorK = (t) => (t < 7.45 ? 0 : t < 7.92 ? easeInOut(smooth(7.45, 7.92, t)) : 1);
  { const pot = new THREE.Group(), pt = FX.ctex(512, 128, (g, w, h) => { const cols = ['#e8262a', '#f2672a', '#f7b733', '#3ab04a', '#2a7de0', '#7a3cc8']; for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % 6]; g.fillRect(0, i * h / 12, w, h / 12 + 1); } }); FX.cyl(0.24, 0.19, 0.42, FX.std('#fff', { map: pt, roughness: 0.6 }), 0, 0.21, 0, pot, 32); FX.cyl(0.22, 0.22, 0.02, FX.std('#3a2414'), 0, 0.41, 0, pot, 24); pot.position.set(3.2, 0, 0.92); R.add(pot); scene.add(pf('fern-plant-1559b8', { x: 3.2 * S, y: 0.41 * S, z: 0.92 * S, s: 1.1 })); }
  scene.add(pf('chest-of-drawers-cbe3e7', { x: -0.4 * S, y: 0, z: 3.28 * S, ry: PI, s: 0.95 }), pf('sideboard-dd343b', { x: 2.6 * S, y: 0, z: 3.32 * S, ry: PI, s: 0.9 }), pf('floor-houseplant-8fad17', { x: -3.15 * S, y: 0, z: 3.15 * S }));
  // light: a warm shadow key (the stage sun), warm downlights, a gentle rim
  for (const [x, z] of W.O.downlights) { const l = new THREE.PointLight('#ffb870', qn('pl', 7), 4.5 * S, 1.3); l.position.copy(M(x, RM.ROOM.H - 0.25, z)); scene.add(l); }
  { const l = new THREE.PointLight('#ffc890', qn('ul', 5), 3 * S, 1.4); l.position.copy(M(-0.6, 0.9, 2.3)); scene.add(l); }   // bounce that reaches under the bed from the far side
  W.rimP = new THREE.DirectionalLight('#ffd2a0', 0.7); scene.add(W.rimP, W.rimP.target);
  { const n = 140, d = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe6c0', transparent: true, opacity: 0.3, toneMapped: false }), n); d.frustumCulled = false; d.castShadow = false; d.userData.noAO = true; scene.add(d); W.dust = d; }
  W.fxA = installActionFX(ctx);
  window.__ep947 = { W, THREE, ctx };
  return expose(ctx, renderAt, 18.3, {});
}
