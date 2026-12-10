// ep1014 "Nurse, Wake Up! Something's at the Door!": a beat-for-beat remake of YouTube Short RMRcyMHJSRM (BMuMAnimation, 20.7 s, 9:16) on its
// ORIGINAL audio, unchanged (tools/ep1014/mkep.py; no TTS, no captions: the Short has none). The camera is the unseen patient's POV the whole way
// (the same trending audio as ep947, whose POV rig this reuses: the same word times).
// 0 wake the nurse | 1.5 "What?" | 3.7 she hops down: "Stay here. I'll check." | 5.2 walks to the door | 7.45 opens it | 8.72 "It's clear."
// 9.6 she steps out | 10.0 the POV bolts, dives under its own bed (11.2), "No! No! No!" | 16.0 the nurse hurries past in the corridor | 16.7 crawls out
// 17.55 the nurse walks back in: "It's just me!" (the troll face) ... "Are you crazy?"
// Set kit: engine/ward1014.js (metres; M() = 3.4 units a metre). Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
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
import * as RM from '../engine/ward1014.js';

const { S, M, hash } = T7, PI = Math.PI;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1014', qn = (k, d) => +(Q.get(k) ?? d);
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
const SIT = { x: -1.05, z: RM.BED1.z + RM.BEDW / 2 - 0.08 }, STAND = { x: -0.95, z: -1.0 }, DOORF = { x: 3.36, z: -0.02 }, DOORWAY = { x: 3.62, z: -0.58 }, INSIDE = { x: 4.3, z: -1.75 }, END = { x: 2.35, z: -0.12 };
function lieOn(c, t, prop) {   // prone on the kid's bed, head on the pillow (-x); prop 0..1 = up on the elbows, head turned to the POV (+z)
  const k = c.K * S, yaw = -PI / 2; c.root.visible = true; c.root.rotation.y = yaw; c.root.rotation.x = lerp(1.5, 1.32, prop);
  const hx = -1.26 + 0.08 * prop; c.root.position.copy(M(hx, 0, RM.BED1.z - 0.05)); c.root.position.x = hx * S + c.hipY * c.K; c.root.position.y = RM.MATT * S + 0.06 * k + 0.05 * k * prop;
  c.neck.rotation.order = 'YXZ'; c.neck.rotation.y = lerp(-0.9, 1.05, prop); c.neck.rotation.x = lerp(0.1, -0.6, prop); c.torso.rotation.x = -0.1 * prop;
  c.root.updateMatrixWorld(true);
  for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; const o = M(hx, RM.MATT, RM.BED1.z - 0.05); arm(c, i, o.clone().addScaledVector(fwd(yaw), lerp(0.62, 0.78, prop) * k).addScaledVector(rgt(yaw), s * lerp(0.3, 0.2, prop) * k).setY(RM.MATT * S + lerp(0.11, 0.08, prop) * k), rgt(yaw).multiplyScalar(s).add(v3(0, -0.5, 0))); c.legs[i].rotation.z = s * -0.06; c.knee[i].rotation.x = 0.25 * prop * (s > 0 ? 1 : 0.4); }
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
  if (t < 5.12) {   // on the floor: "Stay here. I'll check." pointing at the door with the left hand
    place(c, STAND.x, 0, STAND.z, lerp(0, 0.25, ease(4.5, 5.0, t))); const land = 1 - smooth(4.0, 4.15, t); c.hips.position.y = c.hipY - land * 0.25 * c.J.thigh; c.knee.forEach((j) => { j.rotation.x = (j.sgn ?? 1) * land * 0.7; }); c.legs.forEach((l) => { l.rotation.x = -land * 0.35; }); idle(c, t);
    const pt = ease(4.12, 4.3, t) * (1 - ease(4.95, 5.1, t)); const sh = bp(c, -0.2, 0.75, 0); arm(c, L_(c), sh.clone().add(M(0.42, 0.06, -0.05)).lerp(bp(c, -0.26, 0.4, 0.05), 1 - pt), v3(0, -0.6, 0.6));
    c.neck.rotation.y = 0.35 * ease(4.2, 4.4, t) * (1 - ease(4.5, 4.8, t)); face(c, 'focused', t); return;
  }
  if (t < 7.38) {   // the walk to the door
    const k = smooth(5.12, 7.38, t), d = easeInOut(k), x = lerp(STAND.x, DOORF.x, d), z = lerp(STAND.z, DOORF.z, d), yaw0 = tow(STAND.x, STAND.z, DOORF.x, DOORF.z);
    place(c, x, 0, z, angLerp(0.25, yaw0, smooth(5.12, 5.4, t))); walk(c, t, 11, 0.6 * Math.sin(PI * Math.min(1, k * 1.15)) + 0.05); face(c, 'neutral', t); return;
  }
  // the door's handle (the free edge, 0.95 from the hinge), swinging into the room
  const dk = W.doorK(t), handle = (() => { const ang = RM.DOOR.OPEN * dk, r = 0.95; return M(RM.DOOR.x - 0.08 - r * Math.sin(ang), RM.DOOR.HANDLE, RM.DOOR.z0 + r * Math.cos(ang)); })();
  if (t < 7.98) {   // reach the handle, pull it open (stepping back with it), let it swing
    const yaw = tow(DOORF.x, DOORF.z, RM.DOOR.x, -0.35), back = ease(7.45, 7.7, t); place(c, DOORF.x - 0.1 * back, 0, DOORF.z + 0.12 * back, yaw); idle(c, t);
    arm(c, L_(c), handle, v3(0, -0.5, -1), ease(7.25, 7.4, t) * (1 - ease(7.66, 7.8, t))); c.torso.rotation.x = 0.1 - 0.12 * back; face(c, 'focused', t); return;
  }
  if (t < 9.62) {   // into the doorway, a look out into the corridor, then turn to the POV: "It's clear."
    const k = ease(7.98, 8.5, t), x = lerp(DOORF.x - 0.1, DOORWAY.x, k), z = lerp(DOORF.z + 0.12, DOORWAY.z, k), turn = ease(8.6, 8.85, t);
    place(c, x, 0, z, angLerp(PI / 2 + 0.3, -PI / 2 + 0.2, turn)); if (k > 0 && k < 1) walk(c, t, 10, 0.4 * Math.sin(PI * k)); else idle(c, t);
    if (turn < 0.5) { c.torso.rotation.x = 0.12 * ease(8.1, 8.4, t); c.neck.rotation.y = 0.6 * Math.sin((t - 8.2) * 6) * ease(8.15, 8.3, t); }
    const gest = ease(8.9, 9.05, t) * (1 - ease(9.35, 9.5, t)); for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; arm(c, i, bp(c, s * 0.42, 0.62, 0.16), rgt(c.root.rotation.y).multiplyScalar(s), gest); }
    face(c, turn > 0.5 ? 'happy' : 'focused', t); return;
  }
  if (t < 10.1) {   // out into the corridor and away down it, behind the wall
    const k = smooth(9.62, 10.1, t), e = easeIn(k); place(c, lerp(DOORWAY.x, INSIDE.x, e), 0, lerp(DOORWAY.z, INSIDE.z, e), angLerp(-PI / 2 + 0.2, PI - 0.5, ease(9.62, 9.78, t))); walk(c, t, 11, 0.5); face(c, 'neutral', t); return;
  }
  if (t >= 15.95 && t < 17.0) {   // hurries past along the corridor (seen from under the bed)
    const k = smooth(15.95, 17.0, t); place(c, lerp(-2.6, 1.2, k), 0, 4.55, PI / 2); walk(c, t, 12, 0.6); c.neck.rotation.y = -0.35; face(c, 'focused', t); return;
  }
  if (t >= 17.5) {   // back in through the door: "It's just me!" (the troll face, a wave), a cackle, "Are you crazy?"
    const k = ease(17.5, 18.1, t); place(c, lerp(DOORWAY.x + 0.3, END.x, k), 0, lerp(DOORWAY.z, END.z, k), angLerp(-PI / 2 + 0.1, -PI / 2 - 0.25, ease(17.95, 18.2, t)));
    if (k > 0 && k < 1) walk(c, t, 10, 0.5 * Math.sin(PI * k)); else idle(c, t);
    const wave = ease(17.95, 18.1, t) * (1 - ease(18.6, 18.75, t)), laugh = t > 18.62 && t < 19.25;
    arm(c, R_(c), bp(c, 0.36 + 0.07 * Math.sin((t - 17.95) * 16), 1.08, 0.1), v3(1, -0.6, 0), wave);
    const sh = ease(19.36, 19.5, t) * (1 - ease(20.0, 20.2, t)); for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; arm(c, i, bp(c, s * 0.42, 0.66, 0.2), rgt(c.root.rotation.y).multiplyScalar(s), sh); }
    if (laugh) { c.torso.rotation.x = -0.12; c.neck.rotation.x = -0.18 + 0.05 * Math.sin(t * 30); for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; arm(c, i, bp(c, s * 0.2, 0.5, 0.18), v3(s, -0.5, 0), ease(18.62, 18.75, t) * (1 - ease(19.1, 19.25, t))); } }
    c.neck.rotation.z = 0.12 * Math.sin((t - 17.9) * 3) * ease(17.95, 18.2, t);
    const troll = t >= 17.86 && t < 19.28; face(c, troll ? 'trolle' : t > 19.3 ? 'skeptic' : 'neutral', t, { talk: !troll }); return;
  }
}

// ---- the POV camera (metres). keys: [t, pos, look, fov]
const P0 = [-1.1, 1.0, 0.82];
function camAt(t) {
  const kid = () => { const h = headP(W.kid); return [h.x / S, h.y / S, h.z / S]; };
  const L = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  const CL = [3.4, 1.05, -0.55];   // the door
  let pos = P0.slice(), look, fov = 48, run = 0, name = 'bed';
  if (t < 1.4) { const sleeper = [-1.68, 0.66, -1.92], k = ease(0.38, 0.78, t); look = L(sleeper, CL, k); fov = lerp(34, 64, k); pos = L([-1.2, 1.08, 0.7], P0, k); name = 'wake'; }
  else if (t < 2.0) { const k = ease(1.38, 1.56, t), k2 = ease(1.92, 2.0, t); look = L(L(CL, [-1.62, 0.78, -1.92], k), CL, k2); fov = lerp(64, 56, k) + 8 * k2; name = 'what'; }
  else if (t < 3.55) { look = CL.slice(); fov = 64; name = 'closet'; }
  else if (t < 5.2) { const k = ease(3.55, 3.75, t); look = L(CL, kid(), k); look[1] -= 0.05; fov = 60; pos = L(P0, [-1.05, 1.05, 0.62], ease(3.7, 4.2, t)); name = 'hop'; }
  else if (t < 9.95) { const kd = kid(), k = ease(7.6, 8.4, t); look = L(kd, [3.6, 0.85, -0.6], 0.1 + 0.3 * k); look[1] = lerp(0.6, 0.85, k); fov = lerp(60, 50, ease(5.2, 7.4, t)); pos = L([-1.05, 1.05, 0.62], [-1.05, 1.08, 0.95], ease(5.2, 6.5, t)); name = 'walk'; }
  else if (t < 11.55) {   // the bolt: whip right, off the bed, whip back, down and under the bed
    name = 'run'; run = 1;
    const K = [[9.95, [-1.05, 1.08, 0.95], [3.6, 0.85, -0.6], 50], [10.22, [-0.4, 1.25, 1.0], [3.0, 1.0, 3.2], 56], [10.45, [0.55, 1.3, 1.7], [0.9, 1.05, 4.0], 58], [10.72, [1.25, 1.25, 0.9], [-1.4, 0.45, 0.2], 58],
      [10.98, [0.15, 0.95, -0.2], [-0.9, 0.2, 0.6], 58], [11.22, [-0.62, 0.32, -0.25], [-0.62, 0.2, 2.6], 62], [11.55, [-0.7, 0.12, 1.15], [-0.62, 0.42, 3.6], 66]];
    let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = easeInOut(clamp((t - a[0]) / (b[0] - a[0])));
    pos = L(a[1], b[1], k); look = L(a[2], b[2], k); fov = lerp(a[3], b[3], k); pos[1] += 0.05 * Math.abs(Math.sin(t * 17)) * (t < 10.95 ? 1 : 0);
  }
  else if (t < 16.7) { name = 'under'; pos = [-0.7, 0.12, 1.15]; look = [-0.62 + 0.12 * Math.sin(t * 0.7), 0.42, 3.6]; fov = 70; if (t > 16.0) { const k = ease(16.0, 16.3, t); look[0] = lerp(look[0], -0.3, k); } }
  else if (t < 17.62) {   // crawl out the far side, up, round onto the bed
    name = 'out';
    const K = [[16.7, [-0.7, 0.12, 1.15], [-0.62, 0.42, 3.6], 70], [16.98, [-0.68, 0.26, 1.8], [-0.6, 0.3, 3.6], 62], [17.25, [-0.9, 0.72, 2.05], [1.2, 0.5, 0.0], 58], [17.62, [0.3, 1.3, 1.85], [2.6, 0.75, -0.3], 44]];
    let i = 0; while (i < K.length - 2 && t >= K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = easeInOut(clamp((t - a[0]) / (b[0] - a[0])));
    pos = L(a[1], b[1], k); look = L(a[2], b[2], k); fov = lerp(a[3], b[3], k); run = 0.5;
  }
  else { name = 'end'; pos = L([0.3, 1.3, 1.85], [0.35, 1.32, 1.72], ease(17.62, 18.4, t)); const kd = kid(); look = L([2.6, 0.75, -0.3], [kd[0], kd[1] - 0.42, kd[2]], ease(17.6, 18.2, t)); fov = lerp(44, 46, ease(17.8, 18.6, t)); }
  return { name, pos, look, fov, run };
}

// the floppy ears: between the head's own down and the world's down (with a little swing), backing off gravity while the tip would sink
// into the mattress, the pillow or the floor
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
function hangEars(t) {
  const c = W.kid; if (!c.root.visible) return; c.root.updateMatrixWorld(true);
  for (const p of W.ears) {
    const pq = p.parent.getWorldQuaternion(new THREE.Quaternion()), hd = v3(0, -1, 0).applyQuaternion(pq), side = v3(p.userData.sd, 0, 0).applyQuaternion(pq), base = p.getWorldPosition(v3());
    const sw = 0.12 * Math.sin(t * 7.3 + p.userData.sd);
    for (const g of [0.75, 0.55, 0.35, 0.15, 0, -0.2, -0.45]) {
      const dir = hd.clone().lerp(v3(0, -1, 0), g).addScaledVector(side, 0.62 + sw * 0.5).normalize();
      _q.setFromUnitVectors(v3(0, -1, 0), dir); p.quaternion.copy(_q2.copy(pq).invert().multiply(_q));
      p.updateMatrixWorld(true); const tip = base.clone().addScaledVector(dir, p.userData.len * p.getWorldScale(v3()).x), tx = tip.x / S, tz = tip.z / S, ty = tip.y / S;
      const onBed = [RM.BED1, RM.BED2].some((b) => Math.abs(tx - b.x) < RM.BEDL / 2 && Math.abs(tz - b.z) < RM.BEDW / 2 + 0.04);
      const tl = c.root.worldToLocal(tip.clone()), mid = c.root.worldToLocal(base.clone().addScaledVector(dir, 0.55 * p.userData.len * p.getWorldScale(v3()).x));
      const inBody = (q) => Math.abs(q.x) < W.shOut && q.y < W.shTop && Math.abs(q.z) < W.shDep;
      const hz = p.parent.worldToLocal(tip.clone()).z - p.position.z, hm = p.parent.worldToLocal(base.clone().addScaledVector(dir, 0.55 * p.userData.len * p.getWorldScale(v3()).x)).z - p.position.z;
      if (ty > (onBed ? RM.MATT + 0.07 : 0.03) && !inBody(tl) && !inBody(mid) && hz < 0.02 && hm < 0.02) break;
    }
  }
}

function renderAt(t) {
  applyEnv(ctx, BASE);
  W.O.door.open(W.doorK(t));
  cast(t);
  hangEars(t);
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
  await loadAlti(['neutral', 'nervous', 'focused', 'happy', 'laugh', 'skeptic', 'sleepy', 'blink', 'trolle']);
  const PFS = ['vital-signs-monitor-632560', 'wheelchair-0584dc', 'waiting-room-chair-5e20cc', 'reception-desk-3d6913', 'supply-shelving-rack-ae446a', 'sharps-bin-7f5587', 'wet-floor-sign-d39967', 'wayfinding-totem-sign-dbb4be', 'stackable-supply-tote-eca42d', 'scrub-sink-station-3cefec'];
  await loadPF(PFS);
  const eggs = await Promise.all(['llamacorn', 'roblox_song'].map(async (n) => { const tx = await new THREE.TextureLoader().loadAsync(`/web/assets/eggs/${n}.jpg`); tx.colorSpace = THREE.SRGBColorSpace; return tx; }));
  U.skinGlow = 0.1;
  // the nurse (BMuMAnimation's pink nurse, recast on a Roblox avatar): pink skin, teal-green scrubs, long red floppy ears, a nurse's cap with a
  // red-cross heart, a curled pink tail
  const SKIN = '#f6b4b8';
  const c = makeCharacter({ avatar: 'farm_ep30_boy', alti: true, skin: SKIN, caustic: false, scale: 1 }); scene.add(c.root); c.K = 1; W.kid = c;
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; if (/bun|hair/i.test(o.material?.name || '')) o.visible = false; } });
  repaint(c, /Torso|UpperArm|LowerArm|UpperLeg|LowerLeg/i, tint('#6eb0a2', 0.62, 0.45)); repaint(c, /Hand|Foot/i, () => hex(SKIN));
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
  const bb = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && o.visible && /(^|_)head$/i.test(o.material.name || '')) hb.expandByObject(o); }); console.warn('head box', JSON.stringify(hb.getSize(v3()).divideScalar(S))); if (hb.isEmpty()) c.head.traverse((o) => { if (o.isMesh && o.visible && !/acc_/i.test(o.material?.name || '')) hb.expandByObject(o); }); { const nm = []; c.head.traverse((o) => { if (o.isMesh) nm.push((o.material?.name || '?') + (o.visible ? '' : '(hidden)')); }); console.warn('head meshes', nm.join(' ')); } c.eyeL = c.neck.worldToLocal(hb.getCenter(v3()));
  const hgt = (bb.max.y - bb.min.y) / S; c.K = qn('kidh', 0.98) / hgt; console.warn('nurse height', hgt.toFixed(2), 'K', c.K.toFixed(3), 'hip', (c.hipY / S).toFixed(2), JSON.stringify(Object.fromEntries(Object.entries(c.J).map(([a, x]) => [a, +(x / S).toFixed(2)]))));
  { const aL = c.root.worldToLocal(c.arms[0].getWorldPosition(v3())); W.shOut = Math.abs(aL.x) * 1.6; W.shTop = aL.y + Math.abs(aL.x) * 0.38; W.shDep = Math.abs(aL.x) * 0.6; console.warn('shoulder', JSON.stringify(aL)); }
  { // the ears, the cap (on the head bone, in the head box's own frame), the tail (on the hips)
    const hl = c.head.worldToLocal(hb.getCenter(v3())), hs = hb.getSize(v3()), sc = 1 / c.head.getWorldScale(v3()).x, hw = hs.x * sc, hh = hs.y * sc, hd = hs.z * sc; console.warn('ear box m', (hs.x / S).toFixed(3), (hs.y / S).toFixed(3), (hs.z / S).toFixed(3), 'K', c.K.toFixed(3));
    const red = new THREE.MeshStandardMaterial({ color: '#f0423a', roughness: 0.35 }), pink = new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.5 });
    W.ears = [];
    for (const sd of [-1, 1]) {   // a long floppy ear: a flattened capsule hanging from the side of the head, pivoting at the top
      const piv = new THREE.Group(); piv.position.copy(hl).add(v3(sd * hw * 0.5, hh * 0.36, -hd * 0.02)); c.head.add(piv);
      const e = new THREE.Mesh(new THREE.CapsuleGeometry(hw * 0.27, hh * 0.72, 8, 18), red); e.position.set(0, -hh * 0.6, 0); e.scale.set(1, 1, 0.42); piv.userData.len = hh * 1.2; e.castShadow = e.receiveShadow = true; piv.add(e);
      piv.userData.sd = sd; W.ears.push(piv);
    }
    const cap = new THREE.Group(); cap.position.copy(hl).add(v3(0, hh * 0.52, 0)); cap.rotation.x = -0.18; c.head.add(cap);
    const capW = new THREE.MeshStandardMaterial({ color: '#f6f6f2', roughness: 0.5 }), capB = new THREE.MeshStandardMaterial({ color: '#3a7ad8', roughness: 0.45 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(hw * 0.44, hw * 0.47, hh * 0.18, 32, 1, true), capB); band.material.side = THREE.DoubleSide; cap.add(band);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(hw * 0.34, hw * 0.44, hh * 0.12, 32), capW); crown.position.y = hh * 0.14; cap.add(crown);
    const badge = FX.ctex(128, 128, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#e8263a'; g.beginPath(); g.moveTo(64, 112); g.bezierCurveTo(8, 72, 18, 18, 64, 40); g.bezierCurveTo(110, 18, 120, 72, 64, 112); g.fill(); g.fillStyle = '#fff'; g.fillRect(57, 44, 14, 46); g.fillRect(44, 58, 40, 14); });
    const bd = new THREE.Mesh(new THREE.CircleGeometry(hh * 0.09, 24), new THREE.MeshStandardMaterial({ map: badge, roughness: 0.5 })); bd.position.set(0, 0, hw * 0.47); cap.add(bd);
    for (const o of [band, crown, bd]) { o.castShadow = true; o.receiveShadow = true; }
    W.cap = cap;
    // the tail: a curled tube from the base of the spine
    const pts = []; for (let i = 0; i <= 40; i++) { const u = i / 40, a = u * PI * 2.6, r = 0.16 * (1 - 0.55 * u); pts.push(v3(0, 0.05 + 0.3 * u + r * Math.sin(a) * 0.9 * u, -0.16 - 0.4 * u - r * (1 - Math.cos(a)) * 0.6 * u).multiplyScalar(S * 0.62)); }
    const tail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.016 * S, 10), pink); tail.castShadow = true;
    const tp = new THREE.Group(); tp.add(tail); tp.scale.setScalar(1 / (c.hips.getWorldScale(v3()).x * c.K)); c.hips.add(tp); tp.position.set(0, 0, 0); W.tail = tp;
  }
  // the ward
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R); W.O = RM.room(R, { eggs });
  { const pl = W.O.bed1.pillow; pl.position.y = RM.MATT - 0.005; pl.scale.y = 0.075; }
  W.doorK = (t) => (t < 7.45 ? 0 : t < 7.92 ? easeInOut(smooth(7.45, 7.92, t)) : t < 17.2 ? 1 : 1);
  // Polyfork props: the monitor by the nurse's bed, a wheelchair, the corridor's nurse station, chairs, a sink, a rack, signs
  const at = (id, x, z, ry = 0, s = 1, y = 0) => { const m = pf(id, { x: x * S, y: y * S, z: z * S, ry, s }); scene.add(m); return m; };
  at('vital-signs-monitor-632560', -2.5, -0.85, PI / 2); at('sharps-bin-7f5587', 2.55, -2.62, 0, 1, 0.83); at('stackable-supply-tote-eca42d', 2.95, -2.35, 0.1);
  at('wheelchair-0584dc', 2.7, 2.7, -2.4); at('scrub-sink-station-3cefec', -3.25, -0.2, PI / 2);
  at('reception-desk-3d6913', -0.4, 5.45, PI); at('waiting-room-chair-5e20cc', 5.25, -1.3, -PI / 2); at('waiting-room-chair-5e20cc', 5.25, -0.65, -PI / 2); at('waiting-room-chair-5e20cc', 5.25, 0.0, -PI / 2);
  at('supply-shelving-rack-ae446a', 5.25, 3.9, -PI / 2); at('wet-floor-sign-d39967', 3.0, 4.3, 0.6); at('wayfinding-totem-sign-dbb4be', -2.9, 5.5, PI);
  // light: a warm shadow key (the stage sun), warm ceiling panels in the ward and the corridor, a gentle rim, warm bounce under the bed
  for (const [x, z] of W.O.downlights) { const l = new THREE.PointLight('#ffb870', qn('pl', 7), 4.5 * S, 1.3); l.position.copy(M(x, RM.ROOM.H - 0.25, z)); scene.add(l); }
  for (const [x, z] of W.O.corridorLights) { const l = new THREE.PointLight('#ffc480', qn('cl', 4.5), 3.6 * S, 1.4); l.position.copy(M(x, RM.ROOM.H - 0.3, z)); scene.add(l); }
  { const l = new THREE.PointLight('#ffc890', qn('ul', 5), 3 * S, 1.4); l.position.copy(M(-0.6, 0.9, 2.4)); scene.add(l); }
  { const l = new THREE.PointLight('#ff9a50', qn('tvl', 1.6), 2.2 * S, 1.6); l.position.copy(M(-1.0, 1.2, -2.45)); scene.add(l); }   // the headwall's reading light
  W.rimP = new THREE.DirectionalLight('#ffd2a0', 0.7); scene.add(W.rimP, W.rimP.target);
  { const n = 140, d = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe6c0', transparent: true, opacity: 0.3, toneMapped: false }), n); d.frustumCulled = false; d.castShadow = false; d.userData.noAO = true; scene.add(d); W.dust = d; }
  W.fxA = installActionFX(ctx);
  window.__ep1014 = { W, THREE, ctx };
  return expose(ctx, renderAt, 18.3, {});
}
