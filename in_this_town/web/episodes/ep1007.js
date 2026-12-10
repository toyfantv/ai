// ep1007 "Lil Bro Sam is Home Alone!": a beat-for-beat remake of YouTube Short tX0nhDCQs0c (ARUmotion, 16.9 s, 9:16) on its ORIGINAL
// audio, unchanged (tools/ep1007/mkep.py; no TTS, no captions: the Short has none).
// 0 the kid, scared, runs into the wardrobe (door shut 1.45) | 1.5 the intruder sneaks across the room | 2.83 inside: the kid, hands over
// his mouth, the intruder's grin in the gap | 4.67 insert: Mom's red heels and red high-tops on the shelf | 5.17 the intruder waits by the
// wardrobe, the kid peeks out | 6.5 the peek (troll face: the plan) | 7.67 the intruder scratches his head | 9.0 a hand beckons out of the
// door, then a leg in a red heel (a shop mannequin's) | 10.83 the intruder wiggles, delighted | 11.83 the leg poses | 14.17 he creeps in
// for it | 15.67 the leg, now in a high-top, kicks him out of shot | 16.0 the leg stays, wiggling.
// Set kit: engine/sam1007.js (metres; M() = 3.4 units a metre). Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as RM from '../engine/sam1007.js';

const { S, M, hash } = T7, PI = Math.PI;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1007', qn = (k, d) => +(Q.get(k) ?? d);
const BASE = { ...DAY, ...P({ top: '#2a2420', horizon: '#3a2e26', haze: '#2a221c', sunColor: '#ffc68a', hemiSky: '#ffe2c4', hemiGround: '#8a5a3a' }),
  sunDir: v3(0.42, 0.8, 0.5), sunI: qn('sun', 2.1), hemiI: qn('hemi', 0.8), amb: 0.12, envI: 0.45, bounce: 0.3, exposure: qn('ex', 1.0),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.1), contrast: qn('con', 1.06), clarity: qn('cla', 0.2), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
// spoken words (faster-whisper word times, analysis/words.json in the video-farm source folder): [word, t0, t1]
const KIDW = [["Don't", 5.9, 6.22], ['go', 6.22, 6.34], ['Come', 6.5, 6.58], ['over', 6.58, 6.76], ['here', 6.76, 6.92], ['Come', 6.98, 7.06], ['over', 7.06, 7.24], ['here', 7.24, 7.4],
  ['Check', 7.74, 7.86], ['out', 7.86, 8.06], ['my', 8.06, 8.22], ['new', 8.22, 8.38], ['shoes', 8.38, 8.72]];   // the kid, luring him (5.9-8.72)
const SAMW = [];

// ---- rig helpers (the ep947 set)
const _m4 = new THREE.Matrix4();
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
function rs(c) { c.reset(); c.knee.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(c.K); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY; c.hips.position.z = 0; c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.neck.rotation.order = 'YXZ'; }
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  c.root.updateMatrixWorld(true);
  const sc = c.root.scale.x * (pivot.scale.y || 1), A = a * sc, B = b * sc, S0 = pivot.getWorldPosition(v3());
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
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw)), rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));
const arm = (c, sd, T0, pole = v3(0, -1, 0), k = 1) => ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, T0, pole, k);
const R_ = (c) => c.rightSide, L_ = (c) => c.leftSide;
const headP = (c, dy = 0) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(c.eyeL.clone().add(v3(0, dy * S, 0))); };
function place(c, x, y, z, yaw = 0) { c.root.visible = true; c.root.position.copy(M(x, y, z)); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); }
const bp = (c, r, u, f) => { const y = c.root.rotation.y, k = c.K * S; return c.root.position.clone().addScaledVector(rgt(y), r * k).addScaledVector(fwd(y), f * k).add(v3(0, u * k, 0)); };
function walk(c, t, sp = 8, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp * 1.2; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp * 1.2; c.arms[0].rotation.x = -p * amp; c.arms[1].rotation.x = p * amp; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.5 * amp; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * (c.J.thigh + c.J.shin) * 0.8; }
function idle(c, t, ph = 0) { const s = Math.sin(t * 2.2 + ph) * 0.03; c.arms[0].rotation.z = 0.06 + s; c.arms[1].rotation.z = -0.06 - s; c.torso.rotation.x = 0.01 + 0.4 * s; }
const tow = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);
const angLerp = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
function face(c, words, name, t, o = {}) { const vis = o.talk === false ? null : words.map(([w, a, b]) => visemeAt(w, a, b, t)).find((v) => v); c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, o.ph ?? 0.3), viseme: vis || undefined }); }
// a crouch: hips down by d (0..1 of the leg), knees forward, the feet left planted
function crouch(c, d) { const L = c.J.thigh + c.J.shin, a = Math.acos(clamp(1 - d, 0.2, 1)); c.hips.position.y = c.hipY - d * L; c.legs.forEach((l) => { l.rotation.x = -a; }); c.knee.forEach((j) => { j.rotation.x = (j.sgn ?? 1) * 2 * a; }); return a; }

// ---- the kid
const KHIDE = { x: RM.WARD.x0 + 0.3, z: RM.WARD.zf - 0.24 }, CAMIN = [RM.WARD.x0 + 0.1, 0.8, RM.WARD.zb + 0.07];
function kid(t) {
  const c = W.kid; rs(c); c.root.visible = false;
  if (t < 1.45) {   // scared close-up, the turn, the run into the wardrobe
    const turn = ease(0.3, 0.48, t), k = smooth(0.42, 1.1, t), d = Math.min(1, k * 1.05), x = lerp(-0.42, KHIDE.x + 0.12, d), z = lerp(0.05, RM.WARD.zf + 0.2, d);
    if (t < 1.1) { place(c, x, 0, z, angLerp(0, PI + 0.06, turn)); if (k > 0) walk(c, t, 15, 0.75 * Math.min(1, k * 4)); else idle(c, t); }
    else { const s = ease(1.1, 1.3, t); place(c, lerp(KHIDE.x + 0.12, KHIDE.x, s), 0, lerp(RM.WARD.zf + 0.2, KHIDE.z, s), PI); walk(c, t, 13, 0.4 * (1 - s)); }
    if (turn < 0.4) { for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; arm(c, i, headP(c, -0.2).addScaledVector(rgt(c.root.rotation.y), s * 0.27 * S).addScaledVector(fwd(c.root.rotation.y), 0.1 * S), v3(s * 1, -0.6, 0.2)); } }
    face(c, KIDW, 'terrified', t); return;
  }
  if (t < 2.8) return;   // in the dark wardrobe (the intruder's walk)
  if (t < 4.62) {   // inside: hands over his mouth, eyes to the gap (his left, the frame's right)
    place(c, KHIDE.x, 0, KHIDE.z, tow(KHIDE.x, KHIDE.z, CAMIN[0], CAMIN[2]) - 0.25); idle(c, t);
    const yaw = c.root.rotation.y; for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; arm(c, i, headP(c, -0.27).addScaledVector(rgt(yaw), s * 0.06 * S).addScaledVector(fwd(yaw), 0.12 * S), v3(s * 0.6, -1, 0.2)); }
    c.neck.rotation.y = 0.45 * ease(3.1, 3.4, t) * (1 - ease(4.1, 4.4, t)); const g = t > 3.15 && t < 4.3 ? 'lookright' : 'scared';
    face(c, KIDW, t > 3.4 && t < 3.9 ? 'terrified' : g, t, { talk: false }); return;
  }
  if (t < 5.12) return;
  if (t < 7.55) {   // peeking out round the open door's edge (the wide, then the close peek: the troll face)
    const lean = ease(5.4, 5.7, t) * (1 - ease(6.25, 6.45, t)) + ease(6.5, 6.7, t);
    place(c, lerp(RM.WARD.x0 + 0.36, RM.WARD.x0 + 0.5, lean), 0, RM.WARD.zf - 0.13, 0.5); c.torso.rotation.z = 0.12 * lean; c.neck.rotation.z = 0.15 * lean; idle(c, t);
    face(c, KIDW, t > 7.42 ? 'trolle' : 'suspicious', t); return;
  }
}

// ---- the intruder ("Sam"): a lanky grey creep, headphones, a puffy white collar, long clawed arms
function claws(c, k) { c.claws.forEach((g) => { g.children.forEach((cl, i) => { cl.rotation.x = 0.3 + 0.5 * k + 0.12 * i; }); }); }
function sneak(c, t, sp = 9, amp = 0.5) {   // a stooped tiptoe: knees bent, torso forward, claws up
  walk(c, t, sp, amp); const d = 0.12; c.hips.position.y -= d * (c.J.thigh + c.J.shin); c.knee.forEach((j) => { j.rotation.x += 0.35; }); c.legs.forEach((l) => { l.rotation.x -= 0.18; });
  c.torso.rotation.x = 0.45; c.neck.rotation.x = -0.45;
  for (const i of [0, 1]) { c.arms[i].rotation.x = -1.0 - 0.25 * Math.sin(t * sp + i * PI); c.arms[i].rotation.z = (i === c.rightSide ? -1 : 1) * 0.25; c.elbow[i].rotation.x = -0.6; }
  claws(c, 0.5 + 0.5 * Math.sin(t * 13));
}
function sam(t) {
  const c = W.sam; rs(c); c.root.visible = false; claws(c, 0.2);
  if (t >= 1.5 && t < 2.83) {   // sneaks across the room, left to right, along z = -1.3
    const k = smooth(1.62, 2.83, t), x = lerp(-1.6, 1.9, k); place(c, x, 0, -1.25, PI / 2 - 0.12); sneak(c, t, 10, 0.55); c.neck.rotation.y = -0.5 * ease(1.9, 2.1, t) * (1 - ease(2.3, 2.5, t));
    face(c, SAMW, 'sideteeth', t); return;
  }
  if (t >= 2.83 && t < 4.62) {   // passes the gap outside, stops, leans in to grin through it, moves on
    const k1 = ease(2.95, 3.35, t), k2 = ease(3.95, 4.45, t), x = lerp(0.9, RM.WARD.x0 + 0.66, k1) - lerp(0, 1.5, k2);
    place(c, x, 0, RM.WARD.zf + 0.62, angLerp(-PI / 2, -2.8, ease(3.25, 3.4, t) * (1 - ease(3.9, 4.0, t)))); if (k1 > 0 && k1 < 1 || k2 > 0) sneak(c, t, 9, 0.45); else { crouch(c, 0.2); c.torso.rotation.x = 0.3; c.neck.rotation.x = 0.1; for (const i of [0, 1]) { c.arms[i].rotation.x = 0.45; c.arms[i].rotation.z = (i === c.rightSide ? -1 : 1) * 0.15; c.elbow[i].rotation.x = -0.3; } }
    face(c, SAMW, 'sideteeth', t); return;
  }
  if (t >= 5.12 && t < 6.5) {   // waits, grinning at us, then turns to the wardrobe
    place(c, 1.1, 0, -1.25, angLerp(-0.15, PI + 0.55, ease(5.95, 6.15, t))); idle(c, t); c.torso.rotation.x = 0.15; c.neck.rotation.x = -0.12; for (const i of [0, 1]) { c.arms[i].rotation.x = -0.55; c.elbow[i].rotation.x = -1.0; c.arms[i].rotation.z = (i === c.rightSide ? -1 : 1) * 0.35; }
    claws(c, 0.5 + 0.4 * Math.sin(t * 9)); c.neck.rotation.z = 0.12 * Math.sin(t * 3);
    face(c, SAMW, 'Intimidating', t); return;
  }
  if (t >= 7.6 && t < 9.0) {   // close: scratches his head, grins
    place(c, 1.1, 0, -1.25, -0.1); idle(c, t); c.torso.rotation.x = 0.12; c.neck.rotation.x = -0.1;
    const sc = ease(7.95, 8.1, t); const s = R_(c); c.arms[s].rotation.x = lerp(-0.4, -2.6, sc); c.arms[s].rotation.z = lerp(-0.3, -0.6, sc); c.elbow[s].rotation.x = lerp(-0.6, -1.9, sc) + 0.25 * Math.sin(t * 22) * sc;
    const o = L_(c); c.arms[o].rotation.x = -0.4; c.arms[o].rotation.z = 0.35; c.elbow[o].rotation.x = -1.0;
    c.neck.rotation.z = 0.15 * sc; claws(c, 0.3 + 0.6 * sc * (0.5 + 0.5 * Math.sin(t * 20)));
    face(c, SAMW, 'sideteeth', t); return;
  }
  if (t >= 10.8 && t < 11.8) {   // delighted wiggle, claws together
    place(c, 1.1, 0, -1.25, -0.25); const w = Math.sin(t * 14); c.hips.rotation.z = 0.08 * w; c.torso.rotation.z = -0.1 * w; c.neck.rotation.z = 0.12 * w; crouch(c, 0.1 + 0.05 * Math.sin(t * 28));
    for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; c.arms[i].rotation.x = -1.0; c.arms[i].rotation.z = -s * 0.5; c.elbow[i].rotation.x = -1.4 + 0.2 * Math.sin(t * 20 + i); }
    claws(c, 0.5 + 0.5 * Math.sin(t * 24)); face(c, SAMW, 'BigSmiler', t); return;
  }
  if (t >= 14.1 && t < 16.0) {   // crouch-creeps to the leg; the kick sends him flying out of shot (+x)
    if (t < 15.67) { const k = smooth(14.15, 15.6, t), x = lerp(0.95, 0.12, k), z = lerp(-1.5, -1.72, k); place(c, x, 0, z, -PI / 2 + 0.4); crouch(c, 0.38); walk(c, t, 7, 0.22); crouch(c, 0.38); c.torso.rotation.x = 0.55; c.neck.rotation.x = -0.75;
      for (const i of [0, 1]) { c.arms[i].rotation.x = -1.45 - 0.15 * Math.sin(t * 7 + i * PI); c.elbow[i].rotation.x = -0.9; } claws(c, 0.9); face(c, SAMW, 'sideteeth', t); return; }
    const k = (t - 15.67) / 0.33, x = 0.12 + 2.4 * easeOut(Math.min(1, k)), y = 0.7 * Math.sin(PI * Math.min(1, k)); place(c, x, y, -1.72 + 0.5 * k, -PI / 2 + 0.4); c.root.rotation.z = -1.2 * k; c.root.rotation.x = 0.3;
    for (const i of [0, 1]) { c.arms[i].rotation.x = -2.6; c.elbow[i].rotation.x = -0.2; c.legs[i].rotation.x = 0.8 * (i ? 1 : -1); } face(c, SAMW, 'rabid', t, { talk: false }); return;
  }
}

// ---- the mannequin props poking out of the door's gap (the kid's prank)
function props(t) {
  const L = W.leg, A = W.arm; L.root.visible = A.root.visible = false;
  const gx = RM.WARD.x0 + 0.48, gz = RM.WARD.zf - 0.04;   // the gap at door 0's free edge
  if (t >= 9.0 && t < 14.15) {   // the beckoning hand
    const out = ease(9.0, 9.25, t) * (1 - ease(10.05, 10.2, t)) + ease(11.85, 12.05, t) * (1 - ease(13.0, 13.2, t));
    if (out > 0.01) { A.root.visible = true; A.root.position.copy(M(gx + 0.03, 1.12, gz + 0.04)); A.sh.rotation.set(0, 0, lerp(0.4, 2.2, out)); A.el.rotation.set(0, 0, lerp(0.3, -0.9, out) + 0.25 * Math.sin(t * 9)); A.wr.rotation.set(0, 0, -0.4); A.curl(0.5 + 0.5 * Math.sin(t * 12)); }
  }
  const shoe = t < 15.6 ? 'heel' : 'kick'; L.set(shoe);
  if (t >= 10.15) {   // the leg slides out of the gap, en pointe, poses, swings out straight; the kick (15.67), then the wiggle
    L.root.visible = true; L.root.position.copy(M(gx - 0.12, 0.82, gz - 0.06)); L.root.rotation.y = -0.35;
    let sw = ease(10.15, 10.6, t) * 1.15, kn = 0.9 * ease(10.15, 10.6, t);
    if (t > 11.8) { sw = 1.15 + 0.25 * Math.sin((t - 11.8) * 4.2); kn = 0.8 + 0.4 * Math.sin((t - 11.8) * 4.2 + 1); }
    if (t > 13.2 && t < 13.9) { const k = ease(13.2, 13.4, t) * (1 - ease(13.7, 13.9, t)); sw = lerp(sw, 1.5, k); kn = lerp(kn, 0.05, k); }
    if (t > 14.15 && t < 15.55) { sw = 0.65 + 0.12 * Math.sin(t * 5); kn = 0.75 + 0.1 * Math.sin(t * 5 + 1); }
    if (t >= 15.55) { const k1 = ease(15.55, 15.67, t), k2 = ease(15.67, 15.82, t), k3 = ease(15.82, 16.1, t); sw = lerp(lerp(0.6, 0.3, k1), 1.65, k2); sw = lerp(sw, 0.85, k3); kn = lerp(lerp(0.9, 1.6, k1), 0.0, k2); kn = lerp(kn, 0.55 + 0.2 * Math.sin((t - 16.1) * 6), k3); if (t > 16.1) sw += 0.06 * Math.sin((t - 16.1) * 6); }
    L.hip.rotation.set(0, 0, sw); L.knee.rotation.set(0, 0, -kn); L.ank.rotation.set(0, 0, shoe === 'heel' ? -0.55 : -0.2); L.foot.rotation.set(0, PI / 2, 0);
  }
}

// ---- the shots (metres). keys: [t, pos, look, fov]
function camAt(t) {
  const L = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  const hk = () => { const h = headP(W.kid); return [h.x / S, h.y / S, h.z / S]; }, hs = () => { const h = headP(W.sam); return [h.x / S, h.y / S, h.z / S]; };
  if (t < 1.5) { const k = ease(0.35, 1.2, t), kd = hk(); return { name: 'run', pos: L([-0.42, 0.74, 0.95], [-0.45, 0.95, 1.2], k), look: L(kd, [RM.WARD.x0 + 0.5, 1.0, RM.WARD.zb], 0.25 + 0.6 * k), fov: lerp(46, 58, k) }; }
  if (t < 2.83) return { name: 'sneak', pos: [0.35, 1.05, 2.1], look: [0.55, 1.0, -2.2], fov: 58 };
  if (t < 4.62) return { name: 'inside', pos: CAMIN, look: [RM.WARD.x0 + 0.44, 0.84, RM.WARD.zf], fov: 78 };
  if (t < 5.12) { const k = ease(4.62, 5.12, t); return { name: 'shoes', pos: L([RM.WARD.x0 + 0.34, RM.SHELF + 0.16, RM.WARD.zf - 0.04], [RM.WARD.x0 + 0.32, RM.SHELF + 0.14, RM.WARD.zf - 0.1], k), look: [RM.WARD.x0 + 0.3, RM.SHELF + 0.03, RM.WARD.zb + 0.3], fov: 56 }; }
  if (t < 6.5) return { name: 'wait', pos: [0.75, 1.1, 1.95], look: [0.35, 0.95, -1.8], fov: 60 };
  if (t < 7.6) { const k = ease(6.5, 7.5, t); return { name: 'peek', pos: L([0.15, 0.85, -0.85], [0.08, 0.83, -1.0], k), look: [RM.WARD.x0 + 0.45, 0.78, RM.WARD.zf], fov: 44 }; }
  if (t < 9.0) { const k = ease(7.6, 8.9, t), h = hs(); return { name: 'samclose', pos: L([1.05, 1.62, 0.75], [1.02, 1.6, 0.55], k), look: [h[0], h[1] - 0.18, h[2]], fov: 56 }; }
  if (t < 10.8 || (t >= 11.8 && t < 14.1)) return { name: 'door', pos: [0.75, 0.95, -0.35], look: [RM.WARD.x0 + 0.65, 0.82, RM.WARD.zf - 0.1], fov: 58 };
  if (t < 11.8) { const h = hs(); return { name: 'wiggle', pos: [0.98, 1.25, 1.3], look: [h[0], h[1] - 0.45, h[2]], fov: 56 }; }
  if (t < 15.6) { const k = ease(14.1, 15.5, t); return { name: 'creep', pos: L([-0.2, 1.08, 0.55], [-0.22, 1.02, 0.4], k), look: [0.0, 0.7, -1.75], fov: 62 }; }
  return { name: 'kick', pos: [0.95, 0.85, -0.6], look: [RM.WARD.x0 + 0.7, 0.55, RM.WARD.zf - 0.1], fov: 58 };
}

function renderAt(t) {
  applyEnv(ctx, BASE);
  W.O.ward.open(W.doorK(t));
  kid(t); sam(t); props(t);
  const c = camAt(t); let pos = c.pos.slice(), look = c.look.slice();
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); c.fov = o[6] || 50; } }
  const sh = { name: c.name, pos: M(...pos), look: M(...look), fov: c.fov };
  // the wardrobe's inside: a dim warm glow through the gap only when we are in there
  W.inLamp.intensity = c.name === 'inside' || c.name === 'shoes' ? qn('il', 3.5) : 0;
  { const d = W.dust, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < d.count; i++) { const x = -3 + 6.2 * hash(i * 1.3) + 0.15 * Math.sin(t * 0.3 + i), y = 0.2 + 2.4 * ((hash(i * 2.1) + t * 0.012 * (0.5 + hash(i))) % 1), z = -2.3 + 5.5 * hash(i * 3.7) + 0.15 * Math.cos(t * 0.25 + i * 2), s = 0.0015 + 0.002 * hash(i * 5); m4.compose(M(x, y, z), q, v3(s, s, s).multiplyScalar(S)); d.setMatrixAt(i, m4); } d.instanceMatrix.needsUpdate = true; }
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 3 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, dd * 0.9).add(v3(0, dd * 0.8, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); }
  let afx = {};
  if (t >= 15.67 && t < 15.71) afx = { impact: 1 };   // the one impact frame: the kick
  else if (t >= 15.71 && t < 15.9) afx = { streak: 0.45, angle: 0, streakColor: 'rgba(255,240,214,0.45)' };
  W.fxA.set(t, afx);
  W.scene.updateMatrixWorld(true);
  frame(ctx, t, sh, { steady: true, shake: t > 15.67 && t < 15.85 ? 0.5 : 0, shadowSpan: 14, captionsOff: ctx.dur - 0.02 });
  return c.name;
}

function repaint(c, re, fn) {
  c.root.traverse((o) => { if (!o.isMesh || !o.material?.map?.image) return; if (!re.test(o.material.name || '')) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = fn(a[i], a[i + 1], a[i + 2], (i / 4) % cv.width, Math.floor(i / 4 / cv.width)); if (q) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } } g.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; tx.wrapS = o.material.map.wrapS; tx.wrapT = o.material.map.wrapT; tx.anisotropy = 8; o.material = o.material.clone(); o.material.map = tx; o.material.color?.set('#ffffff'); o.material.needsUpdate = true; });
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tint = (h, lo = 0.62, hi = 0.55) => { const c = hex(h); return (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, k = lo + hi * l; return c.map((x) => Math.min(255, x * k)); }; };
const marble = (x, y) => { const v = Math.sin(x * 0.09 + 3 * Math.sin(y * 0.05) + 2 * Math.sin((x + y) * 0.021)); return v > 0.35 ? hex('#1c1c20') : v > 0.1 ? hex('#7a7c84') : hex('#eeeef0'); };

function sideOf(c) {
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
  const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && /(^|_)head$/i.test(o.material.name || '')) hb.expandByObject(o); }); if (hb.isEmpty()) hb.setFromObject(c.head); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3())); c.headBox = hb;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: ['farm_ep30_boy', 'farm_vampire'] });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.05; camera.far = 2000; camera.updateProjectionMatrix();
  ctx.cap.style.display = 'none';
  await loadAlti(['terrified', 'scared', 'lookright', 'suspicious', 'trolle', 'sideteeth', 'Intimidating', 'BigSmiler', 'rabid', 'blink', 'neutral']);
  await loadPF(['floor-houseplant-8fad17']);
  const eggs = await Promise.all(['llamacorn', 'roblox_song'].map(async (n) => { const tx = await new THREE.TextureLoader().loadAsync(`/web/assets/eggs/${n}.jpg`); tx.colorSpace = THREE.SRGBColorSpace; return tx; }));
  U.skinGlow = 0.1;
  // the kid: blonde, a blue-and-white tee, black shorts
  { const c = makeCharacter({ avatar: 'farm_ep30_boy', alti: true, skin: '#f3cba2', caustic: false, scale: 1 }); scene.add(c.root); c.K = 1; W.kid = c;
    c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    repaint(c, /hair/i, tint('#f2c64a', 0.55, 0.75)); repaint(c, /UpperArm/i, tint('#3aa0e0', 0.7, 0.4)); repaint(c, /UpperTorso/i, (r, g, b, x, y) => (y < 90 ? hex('#3aa0e0') : hex('#f6f4ee')));
    repaint(c, /LowerTorso/i, tint('#f4f2ee', 0.8, 0.25)); repaint(c, /UpperLeg/i, tint('#24242a', 0.8, 0.4)); repaint(c, /LowerLeg|LowerArm|Hand/i, () => hex('#f3cba2')); repaint(c, /Foot/i, tint('#f4f4f4', 0.8, 0.3));
    sideOf(c); const bb = new THREE.Box3().setFromObject(c.root), hgt = (bb.max.y - bb.min.y) / S; c.K = qn('kidh', 0.98) / hgt; }
  // the intruder: grey skin, a black-and-white marbled shirt, black trousers, long arms with claws, headphones, a puffy white collar
  { const c = makeCharacter({ avatar: 'farm_vampire', alti: true, skin: '#a9b0aa', caustic: false, scale: 1 }); scene.add(c.root); c.K = 1; W.sam = c;
    c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    repaint(c, /UpperTorso|UpperArm|LowerArm|LowerTorso/i, (r, g, b, x, y) => marble(x, y)); repaint(c, /Leg|Foot/i, tint('#18181c', 0.8, 0.3)); repaint(c, /Hand/i, () => hex('#a9b0aa'));
    repaint(c, /head$/i, (r, g, b) => (Math.abs(r - g) < 40 && r > 60 ? null : null));
    sideOf(c);
    c.arms.forEach((a) => { a.scale.y = qn('arml', 1.4); });
    const bb = new THREE.Box3().setFromObject(c.root), hgt = (bb.max.y - bb.min.y) / S; c.K = qn('samh', 1.9) / hgt;
    // claws: three long grey talons per hand, at the end of the forearm
    c.claws = c.elbow.map((e) => { const g = new THREE.Group(); g.position.set(0, -c.J.fa * 0.98, 0); e.add(g); const m = new THREE.MeshStandardMaterial({ color: '#c8ccc4', roughness: 0.35 }); for (let i = 0; i < 3; i++) { const cl = new THREE.Mesh(new THREE.ConeGeometry(0.035 * S, 0.34 * S, 8), m); cl.geometry.translate(0, -0.17 * S, 0); cl.position.set((i - 1) * 0.06 * S, 0, 0.02 * S); cl.castShadow = true; g.add(cl); } return g; });
    // headphones on the head, a puffy white collar on the shoulders
    const hb = c.headBox, hc = c.neck.worldToLocal(hb.getCenter(v3())), hs = hb.getSize(v3());
    const hp = new THREE.Group(); hp.position.copy(hc); c.neck.add(hp); const blk = new THREE.MeshStandardMaterial({ color: '#16161a', roughness: 0.35, metalness: 0.2 }), pad = new THREE.MeshStandardMaterial({ color: '#2a2a30', roughness: 0.9 });
    const band = new THREE.Mesh(new THREE.TorusGeometry(hs.x * 0.56, hs.x * 0.06, 10, 32, PI), blk); band.position.y = hs.y * 0.02; hp.add(band);
    for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(hs.y * 0.26, hs.y * 0.26, hs.x * 0.16, 28), blk); cup.rotation.z = PI / 2; cup.position.set(s * hs.x * 0.58, -hs.y * 0.05, 0); hp.add(cup); const p2 = new THREE.Mesh(new THREE.TorusGeometry(hs.y * 0.17, hs.y * 0.035, 8, 24), new THREE.MeshStandardMaterial({ color: '#d0d0d8', metalness: 0.8, roughness: 0.25 })); p2.rotation.y = PI / 2; p2.position.set(s * hs.x * 0.67, -hs.y * 0.05, 0); hp.add(p2); }
    void pad;
    const col = new THREE.Mesh(new THREE.TorusGeometry(hs.x * 0.5, hs.x * 0.2, 16, 36), new THREE.MeshStandardMaterial({ color: '#f2f2f4', roughness: 0.55 })); col.rotation.x = PI / 2; col.scale.set(1.15, 1, 0.9); col.position.set(hc.x, hc.y - hs.y * 0.72, hc.z); c.neck.add(col);
    c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); }
  // the room
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R); W.O = RM.room(R, { eggs });
  W.doorK = (t) => { if (t < 0.95) return 0; if (t < 1.45) return easeInOut(smooth(0.72, 0.9, t)) * (1 - easeInOut(smooth(1.3, 1.45, t))); if (t < 2.83) return 0; if (t < 4.62) return 0.16 + 0.1 * easeInOut(smooth(3.2, 3.45, t)) * (1 - easeInOut(smooth(3.95, 4.2, t))); if (t < 5.12) return 0.16; return 0.32; };
  scene.add(pf('floor-houseplant-8fad17', { x: -2.95 * S, y: 0, z: -2.5 * S }));
  // the props
  W.leg = RM.mannequinLeg(); W.arm = RM.mannequinArm(); for (const p of [W.leg, W.arm]) { p.root.scale.setScalar(S); scene.add(p.root); p.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); }
  // light: the warm key (the stage sun from the window side), warm ceiling lamps, a gentle rim, a dim lamp inside the wardrobe
  for (const [x, z] of W.O.lamps) { const l = new THREE.PointLight('#ffb870', qn('pl', 6), 5 * S, 1.3); l.position.copy(M(x, RM.ROOM.H - 0.3, z)); scene.add(l); }
  W.inLamp = new THREE.PointLight('#ffb060', 3.5, 1.2 * S, 1.5); W.inLamp.position.copy(M(RM.WARD.x0 + 0.4, 1.55, RM.WARD.zf - 0.05)); scene.add(W.inLamp);
  W.rimP = new THREE.DirectionalLight('#ffd2a0', 0.7); scene.add(W.rimP, W.rimP.target);
  { const n = 140, d = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe6c0', transparent: true, opacity: 0.3, toneMapped: false }), n); d.frustumCulled = false; d.castShadow = false; d.userData.noAO = true; scene.add(d); W.dust = d; }
  W.fxA = installActionFX(ctx);
  window.__ep1007 = { W, THREE, ctx };
  return expose(ctx, renderAt, 16.9, {});
}
