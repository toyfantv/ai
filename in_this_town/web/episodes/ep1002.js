// ep1002 "Real Life vs Roblox: Don't Steal a Toddler's Chair": a beat-for-beat remake of YouTube Short XnTBXfpcrtQ (Black Bacon Motion, 15.6 s,
// 9:16) on its ORIGINAL audio, unchanged (tools/ep1002/mkep.py; no captions: the Short has none). Sets: engine/chair1002.js. Pure function of t.
// REAL LIFE (0-4.53, a handheld phone in a warm family room): the toddler leaves her pink chair for a toy, Dad sits on it, she comes back,
//   stares, "My chair!" (3.50) and shoves him.
// ROBLOX (4.53-15.6, the playroom): 4.53 she sits on her chair, gets up for a toy | 5.80 wide; the guy strolls in, "Ooh, free seat." (6.04)
//   7.20 he sits, hands behind his head: "Ah, perfect." | 8.23 her, angry: "Hey, my chair." | 8.90 she shoves him: "Finder's keepers." (troll face)
//   10.60 "Fine, can I take yours?" and takes his armchair | 12.13 smug in it | 12.60 "That's mine." he stands up: the little chair is stuck to him,
//   "Ah, it's stuck." | 14.70 sat back down on it: "Still comfy."
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (metres)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt, altiCanvas } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as RM from '../engine/chair1002.js';

const { S, M, hash } = T7, PI = Math.PI;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1002', qn = (k, d) => +(Q.get(k) ?? d);
const CUT = 4.534;
// warm tungsten for the family room; warm late-afternoon light for the playroom
const BASE_RL = { ...DAY, ...P({ top: '#2a2018', horizon: '#3a2a1e', haze: '#2a2018', sunColor: '#ffd2a0', hemiSky: '#ffe6cc', hemiGround: '#6a4a32' }),
  sunDir: v3(-0.45, 0.8, 0.55), sunI: qn('sun', 1.7), hemiI: qn('hemi', 0.7), amb: 0.12, envI: 0.35, bounce: 0.3, exposure: qn('ex', 1.0),
  sunDisc: 0, bloom: 0, vig: 0, saturation: 1.08, contrast: 1.06, clarity: 0.2, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const BASE_RB = { ...BASE_RL, ...P({ top: '#3a3028', horizon: '#4a3a2c', haze: '#3a3028', sunColor: '#ffcf96', hemiSky: '#fff0dc', hemiGround: '#b08a68' }),
  sunDir: v3(0.42, 0.82, 0.5), sunI: qn('sun2', 2.0), hemiI: qn('hemi2', 0.85), saturation: 1.12, contrast: 1.05 };

// the dialogue (faster-whisper word times, assets/youtube/XnTBXfpcrtQ/analysis/words.json in video-farm)
const KIDRL = [['My', 3.5, 4.02], ['chair', 4.02, 4.48]];
const KID = [['Hey', 8.38, 8.56], ['my', 8.82, 8.9], ['chair', 8.9, 9.26], ['Fine', 10.86, 11.12], ['can', 11.38, 11.48], ['I', 11.48, 11.64], ['take', 11.64, 11.88], ['yours', 11.88, 12.16]];
const GUY = [['Ooh', 6.04, 6.56], ['free', 6.58, 6.7], ['seat', 6.7, 7.02], ['Ah', 7.58, 7.74], ['perfect', 7.86, 8.0], ["Finder's", 9.6, 9.82], ['keepers', 9.82, 10.24],
  ["That's", 12.4, 12.6], ['mine', 12.6, 12.82], ['Ah', 13.18, 13.22], ["it's", 13.42, 13.68], ['stuck', 13.68, 13.84], ['Still', 14.42, 14.76], ['comfy', 14.76, 15.14]];
const vis = (L, t) => L.map(([w, a, b]) => visemeAt(w, a, b, t)).find((v) => v);

// ---- bodies (the ep947 rig helpers)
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
// a point on the body in world space: r right, u up, f forward, in the body's own metres (before K)
const bp = (c, r, u, f) => { const y = c.root.rotation.y, k = c.K * S; return c.root.position.clone().addScaledVector(rgt(y), r * k).addScaledVector(fwd(y), f * k).add(v3(0, u * k, 0)); };
function walk(c, t, sp = 8, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp; c.arms[0].rotation.x = -p * amp; c.arms[1].rotation.x = p * amp; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.5 * amp; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * (c.J.thigh + c.J.shin) * 0.8; }
function idle(c, t, ph = 0) { const s = Math.sin(t * 2.2 + ph) * 0.03; c.arms[0].rotation.z = 0.06 + s; c.arms[1].rotation.z = -0.06 - s; c.torso.rotation.x = 0.01 + 0.4 * s; }
const tow = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);
const angLerp = (a, b, k) => { let d = (b - a) % (2 * PI); if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; return a + d * k; };
// seated on a seat whose top is seatY (metres) at (x, z) facing yaw; feet planted at `foot` metres forward, `spread` apart; hands on the knees by default
function sitOn(c, x, z, yaw, seatY, { foot = 0.42, spread = 0.13, lean = 0, hands = 'knees' } = {}) {
  place(c, x, 0, z, yaw); c.root.position.y = seatY * S - c.hipY * c.K + 0.035 * c.K * S; c.torso.rotation.x = lean; c.root.updateMatrixWorld(true);
  for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1, f = c.root.position.clone().addScaledVector(fwd(yaw), foot * S).addScaledVector(rgt(yaw), s * spread * S); f.y = 0.075 * S * c.K / 0.55; leg(c, i, f, v3(0, 1, 0).add(fwd(yaw))); }
  if (hands === 'knees') for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; c.root.updateMatrixWorld(true); const kn = c.knee[i].getWorldPosition(v3()); arm(c, i, kn.add(v3(0, 0.04 * S, 0)).addScaledVector(fwd(yaw), -0.06 * S), rgt(yaw).multiplyScalar(s).add(v3(0, -0.3, 0))); }
}
function handsBehindHead(c, k = 1) { const y = c.root.rotation.y; for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; const h = headP(c, 0.02).addScaledVector(fwd(y), -0.1 * S * c.K).addScaledVector(rgt(y), s * 0.06 * S * c.K); arm(c, i, h, rgt(y).multiplyScalar(s).add(v3(0, 0.8, 0)), k); } }

// faces. Alti on the avatars (setFace); the procedural Roblox toddler wears the same faces on her face plane
function faceA(c, name, t, L, o = {}) { const v = o.talk === false ? null : vis(L, t); c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, o.ph || 0.3), viseme: v || undefined }); }
const _ft = new WeakMap();
function faceP(c, name, t, L, o = {}) {
  const v = o.talk === false ? null : vis(L, t), cv = altiCanvas(name, { blink: o.noBlink ? false : blinkAt(t, o.ph || 0.6), viseme: v || undefined });
  if (!_ft.has(cv)) { const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8; _ft.set(cv, tx); }
  const tx = _ft.get(cv); if (c.faceMat.map !== tx) { c.faceMat.map = tx; c.faceMat.needsUpdate = true; }
}

// ---- REAL LIFE
const RL = { kid0: { x: 0.24, z: 0.06 }, ring: { x: RM.RING.x + 0.12, z: RM.RING.z + 0.1 }, stare: { x: 0.08, z: 0.5 } };
function castRL(t) {
  const k = W.tod, m = W.dad, mo = W.mom, gr = W.gran;
  for (const c of [k, m, mo, gr]) { rs(c); c.root.visible = true; }
  // mom on the sofa, grandma in the recliner
  sitOn(mo, 0.62, -2.42, 0.08, 0.5, { foot: 0.45, spread: 0.1 }); mo.neck.rotation.y = -0.15 + 0.05 * Math.sin(t * 0.8); faceA(mo, t > 3.6 ? 'laugh' : 'happy', t, [], { ph: 0.7 });
  if (t > 3.6) { mo.torso.rotation.x = -0.05 + 0.03 * Math.sin(t * 22); }
  sitOn(gr, -2.25, -2.28, 0.75, 0.48, { foot: 0.45, spread: 0.12 }); gr.neck.rotation.y = 0.2; faceA(gr, 'happy', t, [], { ph: 1.3 });
  // the toddler
  if (t < 0.55) {   // at her chair, hands on its arm, bent over it
    place(k, RL.kid0.x, 0, RL.kid0.z, PI / 2 + 0.3); idle(k, t); k.torso.rotation.x = 0.35 + 0.05 * Math.sin(t * 5);
    for (const i of [0, 1]) { const s = i === k.rightSide ? 1 : -1; arm(k, i, M(RM.CHAIR_RL.x - 0.16, 0.42, RM.CHAIR_RL.z - 0.04 + s * 0.08), v3(0, -1, 0)); }
    faceA(k, 'focused', t, KIDRL);
  } else if (t < 1.15) {   // toddles off to the ring
    const q = smooth(0.55, 1.15, t), d = easeInOut(q), x = lerp(RL.kid0.x, RL.ring.x, d), z = lerp(RL.kid0.z, RL.ring.z, d);
    place(k, x, 0, z, angLerp(PI / 2 + 0.3, tow(RL.kid0.x, RL.kid0.z, RL.ring.x, RL.ring.z), smooth(0.55, 0.75, t))); walk(k, t, 13, 0.5 * Math.sin(PI * q) + 0.08); k.torso.rotation.x += 0.12; faceA(k, 'focused', t, KIDRL);
  } else if (t < 2.25) {   // squats at the ring, fiddles with it, stands
    const yaw = tow(RL.kid0.x, RL.kid0.z, RL.ring.x, RL.ring.z) - 0.4; place(k, RL.ring.x, 0, RL.ring.z, yaw);
    const sq = ease(1.15, 1.4, t) * (1 - ease(1.95, 2.2, t)); k.hips.position.y = k.hipY - sq * 0.45 * (k.J.thigh + k.J.shin); k.torso.rotation.x = 0.55 * sq + 0.1;
    for (const i of [0, 1]) { const s = i === k.rightSide ? 1 : -1; const f = k.root.position.clone().addScaledVector(rgt(yaw), s * 0.09 * S * k.K / 0.55 * 0.55).addScaledVector(fwd(yaw), 0.03 * S); f.y = 0.045 * S; leg(k, i, f, fwd(yaw).add(v3(0, 0.3, 0))); }
    for (const i of [0, 1]) { const s = i === k.rightSide ? 1 : -1; arm(k, i, M(RM.RING.x + s * 0.06 + 0.05 * Math.sin(t * 7 + i), 0.08 + 0.04 * Math.sin(t * 9 + i), RM.RING.z + 0.02), rgt(yaw).multiplyScalar(s), sq); }
    faceA(k, 'focused', t, KIDRL);
  } else if (t < 2.85) {   // back toward the phone, next to Dad
    const q = smooth(2.25, 2.85, t), d = easeInOut(q), x = lerp(RL.ring.x, RL.stare.x, d), z = lerp(RL.ring.z, RL.stare.z, d);
    place(k, x, 0, z, angLerp(tow(RL.ring.x, RL.ring.z, RL.stare.x, RL.stare.z), 0.15, smooth(2.6, 2.85, t))); walk(k, t, 13, 0.5 * Math.sin(PI * q) + 0.05); faceA(k, 'neutral', t, KIDRL);
  } else {   // stares at the phone, then at Dad: "My chair!" and the shove
    const turn = ease(3.7, 3.95, t), push = ease(3.98, 4.12, t);
    place(k, RL.stare.x + 0.06 * push, 0, RL.stare.z - 0.04 * push, angLerp(0.15, PI / 2 + 0.25, turn)); idle(k, t);
    k.neck.rotation.y = 0.45 * ease(3.3, 3.5, t) * (1 - turn); k.torso.rotation.x = 0.12 * push;
    if (push > 0) { const sh = 0.04 * Math.max(0, Math.sin((t - 4.0) * 26)); for (const i of [0, 1]) { const s = i === k.rightSide ? 1 : -1; arm(k, i, bp(k, s * 0.12, 0.58, 0.32 + sh / (S * k.K) * S), v3(0, -0.5, 0).addScaledVector(rgt(k.root.rotation.y), s), push); } }
    faceA(k, t < 3.38 ? 'neutral' : t < 3.5 ? 'skeptic' : 'angry', t, KIDRL);
  }
  // Dad: walks in from the right, sits on her chair with his back to the phone
  const CH = RM.CHAIR_RL, sx = CH.x + 0.03, sz = CH.z - 0.12, DY = PI;
  if (t < 0.85) m.root.visible = false;
  else if (t < 1.22) { const q = smooth(0.85, 1.22, t), x = lerp(1.6, sx, easeOut(q)), z = lerp(-0.1, sz, easeOut(q)); place(m, x, 0, z, angLerp(-PI / 2, DY, smooth(0.95, 1.2, t))); walk(m, t, 9, 0.45 * (1 - q) + 0.05); faceA(m, 'neutral', t, []); }
  else {
    const dn = ease(1.22, 1.55, t);
    if (dn < 1) { place(m, sx, 0, sz, DY); const h = lerp(m.hipY / S * m.K, 0.26 + 0.035 * m.K, dn); m.root.position.y = 0; sitOn(m, sx, sz, DY, lerp(m.hipY * m.K / S - 0.035 * m.K, 0.26, dn), { foot: lerp(0.0, 0.78, dn), spread: 0.22, lean: 0.3 * Math.sin(PI * dn) }); }
    else sitOn(m, sx, sz, DY, 0.26, { foot: 0.78, spread: 0.22, lean: 0.12 });
    m.neck.rotation.y = 0.5 * ease(3.9, 4.2, t); faceA(m, t > 4.0 ? 'surprised' : 'happy', t, []);
  }
}

// ---- ROBLOX
const RB = { box: { x: RM.TOYBOX.x - 0.45, z: RM.TOYBOX.z + 0.25 }, guyIn: { x: -2.7, z: 0.5 }, seat: { x: RM.CHAIR_RB.x, z: RM.CHAIR_RB.z - 0.04 }, push: { x: 0.5, z: -0.38 } };
// the procedural toddler: R6 blocks (no knees). pose helpers
function rsP(c) { c.reset(); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.visible = true; c.neck.rotation.order = 'YXZ'; c.arms.forEach((a) => a.rotation.set(0, 0, 0)); }
function placeP(c, x, y, z, yaw) { c.root.position.copy(M(x, y, z)); c.root.rotation.y = yaw; }
function walkP(c, t, sp = 10, amp = 0.6) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.arms[0].rotation.x = -p * amp * 0.8; c.arms[1].rotation.x = p * amp * 0.8; c.hips.position.y = 2 + Math.abs(Math.cos(t * sp)) * 0.08; }
function sitP(c, seatY) { c.hips.position.y = seatY * S / c.sc + 0.5; c.legs.forEach((l) => { l.rotation.x = -PI / 2 + 0.12; }); }
function castRB(t) {
  const k = W.rtod, g = W.guy; rsP(k); rs(g); g.root.visible = false;
  const chair = W.rbChair; chair.matrixAutoUpdate = true; chair.position.copy(M(RM.CHAIR_RB.x, 0, RM.CHAIR_RB.z)); chair.rotation.set(0, RM.CHAIR_RB.ry, 0);
  const ball = W.ball; ball.visible = true;
  let kf = 'neutral', kn = false;
  // ---- the toddler
  const sy = RM.CHAIR_RB.z, seatY = W.rbChair.seatH;
  if (t < 5.3) { placeP(k, RM.CHAIR_RB.x, 0, sy - 0.02, 0); sitP(k, seatY); k.legs[0].rotation.x += 0.15 * Math.sin(t * 6); k.legs[1].rotation.x += 0.15 * Math.sin(t * 6 + 2); k.arms.forEach((a, i) => { a.rotation.x = -0.35; a.rotation.z = (i ? -1 : 1) * 0.1; }); k.neck.rotation.y = 0.1 * Math.sin(t * 1.3); kf = 'neutral'; }
  else if (t < 6.45) {   // hops up, walks to the toy box
    const q = smooth(5.3, 6.45, t), d = easeInOut(q), x = lerp(RM.CHAIR_RB.x, RB.box.x, d), z = lerp(sy + 0.15, RB.box.z, d);
    placeP(k, x, 0, z, angLerp(0, tow(RM.CHAIR_RB.x, sy, RB.box.x, RB.box.z), smooth(5.3, 5.5, t))); walkP(k, t, 11, 0.55 * Math.sin(PI * Math.min(1, q * 1.2)) + 0.05);
    if (t < 5.42) { const u = smooth(5.3, 5.42, t); k.hips.position.y = lerp(seatY * S / k.sc + 0.5, 2, u); k.legs.forEach((l) => { l.rotation.x = lerp(-PI / 2 + 0.12, 0, u); }); }
  } else if (t < 8.75) {   // at the box (back to us), then picks up the ball and turns: "Hey, my chair."
    const turn = ease(8.12, 8.35, t), yaw0 = tow(RM.CHAIR_RB.x, sy, RB.box.x, RB.box.z) - 0.1; placeP(k, RB.box.x, 0, RB.box.z, angLerp(yaw0, -1.2, turn));
    k.arms.forEach((a, i) => { a.rotation.x = -0.9 * (1 - turn) - 0.15; a.rotation.z = (i ? -1 : 1) * 0.15; }); k.torso.rotation.x = 0.25 * (1 - turn);
    if (turn > 0.5) { k.arms[k.ballArm].rotation.x = -0.55; k.arms[1 - k.ballArm].rotation.x = -0.25 + 0.3 * Math.sin(Math.max(0, t - 8.4) * 14) * (t < 9.2 ? 1 : 0); }
    kf = turn > 0.3 ? 'angry' : 'neutral';
  } else if (t < 9.4) {   // stomps over to him
    const q = smooth(8.75, 9.4, t), d = easeInOut(q), x = lerp(RB.box.x, RB.push.x, d), z = lerp(RB.box.z, RB.push.z, d);
    placeP(k, x, 0, z, tow(RB.box.x, RB.box.z, RB.push.x, RB.push.z)); walkP(k, t, 13, 0.6 * Math.sin(PI * q) + 0.05); k.arms[k.ballArm].rotation.x = -0.55; kf = 'angry';
  } else if (t < 10.85) {   // shoves his arm, three times
    const yaw = -PI / 2 - 0.25; placeP(k, RB.push.x, 0, RB.push.z, yaw);
    const ph = (t - 9.45) / 0.42, sh = t < 10.75 ? Math.max(0, Math.sin(Math.max(0, ph) * PI * 2)) : 0;
    k.arms.forEach((a, i) => { a.rotation.x = -1.35 - 0.2 * sh; a.rotation.z = (i ? -1 : 1) * 0.12; }); k.torso.rotation.x = 0.12 + 0.18 * sh; k.root.position.addScaledVector(fwd(yaw), 0.05 * S * sh);
    kf = 'angry';
  } else if (t < 11.9) {   // "Fine, can I take yours?" off to the armchair
    const q = smooth(10.85, 11.9, t), d = easeInOut(q), A = RM.ARM, fa = fwd(A.ry), tx = A.x + fa.x * 0.62, tz = A.z + fa.z * 0.62;
    placeP(k, lerp(RB.push.x, tx, d), 0, lerp(RB.push.z, tz, d), angLerp(-PI / 2 - 0.25, tow(RB.push.x, RB.push.z, tx, tz), smooth(10.85, 11.05, t))); walkP(k, t, 12, 0.55 * Math.sin(PI * q) + 0.05); kf = 'skeptic';
  } else {   // climbs into the armchair, sits back in it
    const A = RM.ARM, fa = fwd(A.ry), up = ease(11.9, 12.15, t), x = A.x + fa.x * lerp(0.62, 0.05, up), z = A.z + fa.z * lerp(0.62, 0.05, up);
    placeP(k, x, 0, z, angLerp(tow(RB.push.x, RB.push.z, A.x, A.z), A.ry, smooth(11.9, 12.05, t))); k.root.position.y = 0;
    k.hips.position.y = lerp(2, W.arm.seatH * S / k.sc + 0.5, up); k.legs.forEach((l) => { l.rotation.x = lerp(0, -PI / 2 + 0.15, up); });
    k.arms.forEach((a, i) => { a.rotation.x = lerp(0, -0.25, up); a.rotation.z = (i ? -1 : 1) * lerp(0.05, 0.5, up); });
    if (t > 12.15) { k.legs[0].rotation.x += 0.12 * Math.sin(t * 5); k.legs[1].rotation.x += 0.12 * Math.sin(t * 5 + 2); }
    kf = t < 12.25 ? 'skeptic' : t < 12.62 ? 'smug' : t < 14.6 ? 'smug' : 'happy';
  }
  faceP(k, kf, t, KID, { noBlink: kn });
  // the ball: in the box, then in her hand, dropped at his feet
  if (t < 8.15) ball.position.copy(M(RM.TOYBOX.x - 0.05, 0.4, RM.TOYBOX.z));
  else if (t < 9.42) { k.root.updateMatrixWorld(true); ball.position.copy(k.arms[k.ballArm].localToWorld(v3(0, -1.75, 0.15))); }
  else { const q = clamp((t - 9.42) / 0.3), x0 = RB.push.x - 0.05, z0 = RB.push.z + 0.15, roll = smooth(9.7, 11.0, t); ball.position.copy(M(x0 - 0.25 * roll, lerp(0.42, ball.r, easeIn(q)) + 0.06 * Math.max(0, Math.sin(clamp((t - 9.72) / 0.35) * PI)) * (t > 9.72 ? 1 : 0), z0 + 0.55 * easeOut(roll))); ball.rotation.x = 6 * roll; }
  // ---- the guy
  const SX = RB.seat.x, SZ = RB.seat.z, seat = W.rbChair.seatH;
  let gf = 'neutral', glasses = true;
  if (t < 6.25) g.root.visible = false;
  else if (t < 7.2) {   // strolls in from the left: "Ooh, free seat."
    const q = smooth(6.25, 7.2, t), d = easeOut(q), x = lerp(RB.guyIn.x, SX, d), z = lerp(RB.guyIn.z, SZ + 0.3, d);
    place(g, x, 0, z, tow(RB.guyIn.x, RB.guyIn.z, SX, SZ + 0.3)); walk(g, t, 8.5, 0.5 * (1 - q * 0.8) + 0.05); g.neck.rotation.y = -0.3 * ease(6.4, 6.7, t); gf = 'happy';
  } else if (t < 12.7) {   // sits; hands behind the head ("Ah, perfect."); the shoves; the troll face
    const dn = ease(7.2, 7.5, t), yaw = angLerp(tow(RB.guyIn.x, RB.guyIn.z, SX, SZ + 0.3), 0, ease(7.2, 7.32, t));
    const leanBack = ease(7.5, 7.8, t), shove = t > 9.45 && t < 10.75 ? Math.max(0, Math.sin((t - 9.45) / 0.42 * PI * 2 - 0.5)) : 0;
    sitOn(g, SX, lerp(SZ + 0.3, SZ, dn), yaw, lerp(g.hipY * g.K / S - 0.035 * g.K, seat, dn), { foot: lerp(0.05, 0.85, Math.max(dn, leanBack)), spread: 0.2, lean: -0.32 * leanBack + 0.25 * Math.sin(PI * dn), hands: leanBack > 0.02 ? 'none' : 'knees' });
    g.root.rotation.z = -0.07 * shove; g.root.updateMatrixWorld(true);
    if (leanBack > 0.02) handsBehindHead(g, leanBack);
    if (t > 12.4) { g.neck.rotation.y = -0.6 * ease(12.4, 12.55, t); }
    else g.neck.rotation.y = 0.35 * ease(9.3, 9.5, t) * (1 - ease(10.4, 10.7, t)) - 0.4 * ease(11.0, 11.4, t);
    gf = t < 7.55 ? 'happy' : t < 8.2 ? 'calm' : t < 9.5 ? 'smug' : t < 10.42 ? 'trolle' : t < 12.4 ? 'skeptic' : 'annoyed';
    if (gf === 'trolle') glasses = false;
    if (gf === 'calm') gf = 'happy';
    if (gf === 'annoyed') gf = 'angry';
  } else {   // stands up: the chair comes with him; tugs at it; sits back down on it: "Still comfy."
    const up = ease(12.7, 13.05, t) * (1 - ease(14.35, 14.6, t)), tug = t > 13.25 && t < 14.3 ? Math.sin((t - 13.25) * 15) : 0;
    const yaw = 0; place(g, SX, 0, SZ + 0.06 * up, yaw);
    if (up < 0.001) sitOn(g, SX, SZ, yaw, seat, { foot: 0.85, spread: 0.2, lean: t > 14.4 ? -0.32 : 0.05, hands: 'none' });
    else {   // a plain hinge: thighs forward by a, shins back to vertical, the hips dropped to match
      const a = (1 - up) * 1.75; g.legs.forEach((l) => { l.rotation.x = -a; l.rotation.z = 0; }); g.knee.forEach((j) => { j.rotation.x = Math.min(2.3, a * 1.05); });
      g.hips.position.y = g.hipY - g.J.thigh * (1 - Math.cos(a)) - 0.02 * g.hipY * (1 - up); g.root.position.addScaledVector(fwd(yaw), -g.J.thigh * g.K * Math.sin(a) * 0.5);
      g.torso.rotation.x = lerp(0.35, 0.5, up) + 0.15 * (1 - up);
    }
    g.root.updateMatrixWorld(true);
    if (t < 14.55) {   // hands back to the chair, tugging
      const ky = ease(13.15, 13.3, t) * (1 - ease(14.2, 14.4, t));
      for (const i of [0, 1]) { const s = i === g.rightSide ? 1 : -1; const h = g.hips.localToWorld(v3(0, 0, 0)).addScaledVector(fwd(yaw), (-0.32 - 0.04 * tug) * S).addScaledVector(rgt(yaw), s * 0.2 * S).add(v3(0, (0.02 + 0.03 * tug) * S, 0)); arm(g, i, h, rgt(yaw).multiplyScalar(s).add(v3(0, -0.3, -0.5)), ky); }
      g.root.rotation.z = 0.06 * tug * ky; g.neck.rotation.y = -0.9 * ky; g.neck.rotation.x = 0.25 * ky;
    } else { const hb = ease(14.65, 14.95, t); handsBehindHead(g, hb); }
    gf = t < 13.1 ? 'angry' : t < 14.4 ? 'nervous' : 'smug';
  }
  if (g.root.visible) { faceA(g, gf, t, GUY, { ph: 0.9 }); W.shades.visible = glasses; }
  // the chair stuck to his seat from 12.7 on
  if (t >= 12.7) {   // seat pressed to his backside; the legs swing back as he bends over
    g.root.updateMatrixWorld(true); const up = ease(12.7, 13.05, t) * (1 - ease(14.35, 14.6, t)), yaw = g.root.rotation.y, tg = t > 13.25 && t < 14.3 ? Math.sin((t - 13.25) * 15) : 0;
    const hp = g.hips.getWorldPosition(v3()), butt = hp.addScaledVector(fwd(yaw), -(0.02 + 0.13 * up) * S).add(v3(0, -0.035 * g.K * S - 0.04 * up * S, 0));
    const b = 1.05 * up + 0.06 * tg, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(b, yaw + 0.05 * tg, 0, 'YXZ')), seatTop = v3(0, W.rbChair.seatH * S, -0.02 * S).applyQuaternion(q);
    chair.position.copy(butt.sub(seatTop)); chair.quaternion.copy(q); chair.matrixAutoUpdate = true;
  }
}
// where the chair sits relative to his hips when he's down on it (once, at setup, from the 12.6 pose)
function captureStuck() {
  castRB(12.65); const g = W.guy; g.root.updateMatrixWorld(true); W.rbChair.updateMatrix();
  W.stuck = new THREE.Matrix4().copy(g.hips.matrixWorld).invert().multiply(W.rbChair.matrix);
}

// ---- cameras (metres): { name, pos, look, fov }
function camAt(t) {
  const L = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  const hp = (c, dy = 0) => { const h = c.isP ? c.neck.localToWorld(v3(0, 0.64, 0)) : headP(c); return [h.x / S, h.y / S + dy, h.z / S]; };
  if (t < CUT) {   // the phone: a parent's hand, a little restless; follows the toddler
    const kd = hp(W.tod, -0.18), base = [-0.5, 0.98, 2.05];
    let look = L([0.3, 0.55, -0.4], [kd[0] * 0.7 + 0.12, 0.5, kd[2] * 0.6 - 0.2], 0.55);
    if (t > 2.5) look = L(look, [0.25, 0.62, 0.15], ease(2.5, 3.0, t));
    const fov = lerp(60, 52, ease(2.5, 3.2, t));
    const pos = L(base, [-0.32, 0.9, 1.7], ease(2.4, 3.2, t));
    return { name: 'phone', pos, look, fov, hand: 1 };
  }
  if (t < 5.8) return { name: 'kidChair', pos: [0.08, 0.64, 1.0], look: [0, 0.5, -0.55], fov: 54 };
  if (t < 7.2) {   // wide, then a slide left to pick up the guy as he walks in
    const k = ease(6.3, 7.1, t), gd = W.guy.root.visible ? hp(W.guy, -0.45) : [-1.5, 0.6, 0.3];
    return { name: 'wide', pos: L([-0.1, 1.2, 3.4], [-0.95, 1.05, 2.1], k), look: L([0.3, 0.55, -0.9], [gd[0] * 0.6, 0.75, gd[2] * 0.4 - 0.4], k), fov: lerp(56, 52, k) };
  }
  if (t < 8.234) return { name: 'sit', pos: L([0.12, 0.92, 2.05], [0.1, 0.88, 1.95], ease(7.2, 8.2, t)), look: [0, 0.62, -0.25], fov: 58 };
  if (t < 8.9) { const kd = hp(W.rtod, -0.18); return { name: 'hey', pos: [kd[0] - 0.62, 0.66, kd[2] + 0.62], look: kd, fov: 50 }; }
  if (t < 10.6) return { name: 'shove', pos: [-0.62, 0.95, 1.65], look: [0.18, 0.58, -0.4], fov: 58 };
  if (t < 12.133) return { name: 'wide2', pos: [-0.15, 1.3, 3.7], look: [-0.75, 0.6, -0.9], fov: 56 };
  if (t < 12.6) { const A = RM.ARM, fa = fwd(A.ry); return { name: 'armchair', pos: [A.x + fa.x * 1.45 + 0.12, 0.82, A.z + fa.z * 1.45], look: [A.x + fa.x * 0.1, 0.72, A.z + fa.z * 0.1], fov: 52 }; }
  if (t < 14.7) return { name: 'stuck', pos: [2.25, 1.02, -0.8], look: [0.0, 0.62, -0.5], fov: 56 };
  return { name: 'end', pos: [-0.3, 1.18, 3.3], look: [-0.55, 0.6, -0.9], fov: 56 };
}

function renderAt(t) {
  const real = t < CUT;
  applyEnv(ctx, real ? BASE_RL : BASE_RB);
  W.RL.visible = real; W.RB.visible = !real; W.rbChair.visible = !real;
  for (const c of [W.tod, W.dad, W.mom, W.gran]) c.root.visible = false; for (const c of [W.rtod, W.guy]) c.root.visible = false; W.ball.visible = false;
  if (real) castRL(t); else castRB(t);
  for (const l of W.lightsRL) l.visible = real; for (const l of W.lightsRB) l.visible = !real;
  const c = camAt(t); let pos = c.pos.slice(), look = c.look.slice();
  if (c.hand) {   // phone handheld: small sways, a breath
    pos[0] += 0.012 * noise1(t * 1.7 + 2); pos[1] += 0.01 * noise1(t * 2.1 + 7) + 0.004 * Math.sin(t * 1.6); look[0] += 0.03 * noise1(t * 1.3 + 4); look[1] += 0.02 * noise1(t * 1.9 + 9);
  }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); c.fov = o[6] || 50; } }
  const sh = { name: c.name, pos: M(...pos), look: M(...look), fov: c.fov };
  // dust motes in the warm light
  { const d = W.dust, m4 = new THREE.Matrix4(), q = new THREE.Quaternion(); for (let i = 0; i < d.count; i++) { const x = -2.5 + 5 * hash(i * 1.3) + 0.12 * Math.sin(t * 0.3 + i), y = 0.2 + 2.2 * ((hash(i * 2.1) + t * 0.012 * (0.5 + hash(i))) % 1), z = -2.5 + 5 * hash(i * 3.7) + 0.12 * Math.cos(t * 0.25 + i * 2), s = 0.0015 + 0.002 * hash(i * 5); m4.compose(M(x, y, z), q, v3(s, s, s).multiplyScalar(S)); d.setMatrixAt(i, m4); } d.instanceMatrix.needsUpdate = true; }
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 3 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, dd * 0.9).add(v3(0, dd * 0.8, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); }
  let afx = {};
  const warm = 'rgba(255,240,214,0.5)';
  if (!real && t > 9.45 && t < 10.55) { const sh2 = Math.max(0, Math.sin((t - 9.45) / 0.42 * PI * 2)); if (sh2 > 0.6) afx = { streak: 0.35, angle: 0.15, streakColor: warm }; }
  if (!real && t > 14.4 && t < 14.62) afx = { focus: 0.6, cx: 0.5, cy: 0.5, color: 'rgba(255,244,226,0.45)' };
  if (real && t > 3.98 && t < 4.3) afx = { focus: 0.45, cx: 0.45, cy: 0.5, color: 'rgba(255,240,220,0.35)' };
  W.fxA.set(t, afx);
  W.scene.updateMatrixWorld(true);
  frame(ctx, t, sh, { steady: !!c.hand, shadowSpan: 14, captionsOff: ctx.dur - 0.02 });
  return c.name;
}

// the avatar's clothes, repainted pixel by pixel: fn(r, g, b) -> [r, g, b] or null
function repaint(c, re, fn, extra) {
  c.root.traverse((o) => { if (!o.isMesh || !o.material?.map?.image) return; if (!re.test(o.material.name || '')) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = fn(a[i], a[i + 1], a[i + 2]); if (q) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } } g.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; tx.wrapS = o.material.map.wrapS; tx.wrapT = o.material.map.wrapT; tx.anisotropy = 8; o.material = o.material.clone(); o.material.map = tx; o.material.color?.set('#ffffff'); if (extra) Object.assign(o.material, extra); o.material.needsUpdate = true; });
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tint = (h, lo = 0.62, hi = 0.55) => { const c = hex(h); return (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, k = lo + hi * l; return c.map((x) => Math.min(255, x * k)); }; };

function prep(scene, avatar, height, skin, tag) {
  const c = makeCharacter({ avatar, alti: true, skin, caustic: false, scale: 1 }); scene.add(c.root); c.K = 1;
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  return c;
}
function finishRig(c, height, tag) {
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
  const bb = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && /(^|_)head$/i.test(o.material.name || '')) hb.expandByObject(o); }); if (hb.isEmpty()) hb.setFromObject(c.head); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3())); c.headTop = c.neck.worldToLocal(v3(hb.getCenter(v3()).x, hb.max.y, hb.getCenter(v3()).z)); c.headBox = hb.clone();
  const hgt = (bb.max.y - bb.min.y) / S; c.K = height / hgt; console.warn(tag, 'height', hgt.toFixed(2), 'K', c.K.toFixed(3));
  return c;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: ['farm_ep29_kid', 'farm_daniel', 'farm_classic_mom', 'farm_grandma', 'farm_trend_street_boy'] });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.05; camera.far = 2000; camera.updateProjectionMatrix();
  ctx.cap.style.display = 'none';
  await loadAlti(['neutral', 'focused', 'skeptic', 'angry', 'happy', 'laugh', 'surprised', 'smug', 'nervous', 'blink', 'trolle']);
  const eggs = await Promise.all(['llamacorn', 'roblox_song'].map(async (n) => { const tx = await new THREE.TextureLoader().loadAsync(`/web/assets/eggs/${n}.jpg`); tx.colorSpace = THREE.SRGBColorSpace; return tx; }));
  U.skinGlow = 0.1;
  // REAL LIFE cast
  { const c = prep(scene, 'farm_ep29_kid', 0.8, '#f3cfae'); W.tod = c;   // the toddler: blonde, a teal tee, gold leggings, barefoot, a white bow
    repaint(c, /hair/i, tint('#f2cf78', 0.6, 0.7)); repaint(c, /UpperTorso|UpperArm/i, tint('#14a0b4', 0.75, 0.35));
    repaint(c, /LowerTorso|UpperLeg|LowerLeg/i, tint('#f0c860', 0.7, 0.55), { metalness: 0.3, roughness: 0.3 }); repaint(c, /LowerArm|Hand|Foot/i, () => hex('#f3cfae'));
    c.root.traverse((o) => { if (o.isMesh && /Pigtails/i.test(o.material.name || '')) o.position.y += 0.05 * S; });
    finishRig(c, 0.8, 'toddler');
    const bow = new THREE.Group(), bm = new THREE.MeshStandardMaterial({ color: '#fbfbf6', roughness: 0.6 }); for (const s of [-1, 1]) { const lp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), bm); lp.scale.set(1.2, 0.75, 0.5); lp.position.set(s * 0.15, 0, 0); lp.rotation.z = s * 0.3; bow.add(lp); } bow.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), bm));
    bow.traverse((o) => { o.castShadow = true; }); const tp = c.headTop.clone(); bow.position.copy(tp).add(v3(0.12, -0.02, -0.1)); bow.rotation.set(-0.4, 0.4, 0.2); c.neck.add(bow); }
  { const c = prep(scene, 'farm_daniel', 1.82, '#e8b896'); W.dad = c; repaint(c, /UpperTorso|UpperArm|LowerArm/i, tint('#7a2028', 0.62, 0.5)); repaint(c, /LowerTorso|UpperLeg|LowerLeg/i, tint('#3a4250', 0.7, 0.5)); finishRig(c, 1.82, 'dad'); }
  { const c = prep(scene, 'farm_classic_mom', 1.68, '#f0c8a8'); W.mom = c; repaint(c, /UpperTorso|UpperArm|LowerArm/i, tint('#1a8a9a', 0.7, 0.45)); finishRig(c, 1.68, 'mom'); }
  { const c = prep(scene, 'farm_grandma', 1.6, '#efcab0'); W.gran = c; repaint(c, /UpperTorso|UpperArm|LowerArm/i, tint('#b89ad0', 0.7, 0.45)); finishRig(c, 1.6, 'gran'); }
  // ROBLOX cast
  { const c = prep(scene, 'farm_trend_street_boy', 1.75, '#b8805a'); W.guy = c;   // curly black hair, a black jacket over a blue tee, dark jeans, white-rimmed shades
    repaint(c, /UpperTorso/i, (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255; return [20 + 30 * l, 22 + 30 * l, 28 + 36 * l]; }); repaint(c, /UpperArm|LowerArm/i, tint('#1c1c22', 0.8, 0.5));
    { const t = c; t.root.traverse((o) => { if (o.isMesh && /UpperTorso/i.test(o.material.name || '')) { const im = o.material.map.image, g2 = im.getContext ? im.getContext('2d') : null; if (g2) { const w = im.width, h = im.height; g2.fillStyle = '#2a5ac8'; g2.fillRect(w * 0.08, h * 0.38, w * 0.08, h * 0.2); o.material.map.needsUpdate = true; } } }); }
    finishRig(c, 1.75, 'guy');
    const sg = new THREE.Group(), fr = new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.35 }), ln = new THREE.MeshStandardMaterial({ color: '#0c0c10', roughness: 0.12, metalness: 0.4 });
    const hb = c.headBox, sz = hb.getSize(v3()), ctr = c.neck.worldToLocal(hb.getCenter(v3())), w = sz.x * 0.86, hh = sz.y * 0.16, zf = sz.z * 0.52;
    for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, hh, 0.02 * S), ln); l.position.set(s * w * 0.24, 0, 0); sg.add(l); const f = new THREE.Mesh(new THREE.BoxGeometry(w * 0.46, hh * 1.18, 0.012 * S), fr); f.position.set(s * w * 0.24, 0, -0.012 * S); sg.add(f); const arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.01 * S, 0.012 * S, sz.z * 0.55), fr); arm2.position.set(s * w * 0.5, 0, -sz.z * 0.27); sg.add(arm2); }
    sg.position.set(ctr.x, ctr.y + sz.y * 0.06, ctr.z + zf); sg.traverse((o) => { o.castShadow = true; }); c.neck.add(sg); W.shades = sg; }
  { const c = makeCharacter({ skin: '#f4ece0', shirt: '#f6e07a', pants: '#c8b8ec', shoes: '#f0ece4', hair: '#9a6a44', hairStyle: 'short', female: true, caustic: false, scale: 1 }); scene.add(c.root);
    c.isP = true; c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } if (o.isMesh && o.material?.isMeshBasicMaterial && o.geometry?.parameters?.width === 1.15) c.faceMat = o.material; });
    const bb = new THREE.Box3().setFromObject(c.root); c.sc = 0.95 * S / (bb.max.y - bb.min.y); c.root.children[0].scale.setScalar(c.sc); c.ballArm = c.arms.length > 1 ? 1 : 0;
    const bm = new THREE.MeshStandardMaterial({ color: '#f08ab8', roughness: 0.5 }), bow = new THREE.Group(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.16), bm); b.position.set(s * 0.24, 0, 0); b.rotation.z = s * 0.25; bow.add(b); } bow.add(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.2), bm)); bow.position.set(0.1, 1.62, 0.15); bow.traverse((o) => { o.castShadow = true; }); c.neck.add(bow);
    W.rtod = c; }
  // the sets
  W.RL = new THREE.Group(); W.RL.scale.setScalar(S); scene.add(W.RL); W.O1 = RM.living(W.RL, { eggs });
  W.RB = new THREE.Group(); W.RB.scale.setScalar(S); scene.add(W.RB); W.O2 = RM.nursery(W.RB, { eggs }); W.arm = W.O2.arm;
  W.rbChair = W.O2.chair; W.RB.remove(W.rbChair); W.rbChair.scale.setScalar(S); scene.add(W.rbChair);   // in world space, so it can stick to him
  { const g = new THREE.Group(); g.scale.setScalar(S); scene.add(g); W.ball = RM.ball(g); W.ball.parent.remove(W.ball); W.ball.scale.setScalar(S); scene.add(W.ball); W.ball.r = 0.09; }
  // light. REAL: the lamp (a warm shadow point), the warm key (the stage sun), a warm fill. ROBLOX: the window's warm glow, warm fills
  W.lightsRL = []; W.lightsRB = [];
  { const [x, y, z] = W.O1.lampAt; const l = new THREE.PointLight('#ffb468', qn('lamp', 9), 6 * S, 1.3); l.position.copy(M(x, y, z + 0.1)); scene.add(l); W.lightsRL.push(l);
    const f = new THREE.PointLight('#ffc890', qn('fill', 4), 5 * S, 1.4); f.position.copy(M(-0.6, 1.6, 2.2)); scene.add(f); W.lightsRL.push(f); }
  { const [x, y, z] = W.O2.win; const l = new THREE.PointLight('#ffd29a', qn('winl', 8), 6 * S, 1.2); l.position.copy(M(x, y, z + 0.5)); scene.add(l); W.lightsRB.push(l);
    for (const [px, pz] of [[-1.2, 1.6], [1.4, 1.2]]) { const f = new THREE.PointLight('#ffdcb0', qn('fill2', 5), 5 * S, 1.4); f.position.copy(M(px, 2.3, pz)); scene.add(f); W.lightsRB.push(f); } }
  W.rimP = new THREE.DirectionalLight('#ffd2a0', 0.8); scene.add(W.rimP, W.rimP.target);
  { const n = 120, d = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe6c0', transparent: true, opacity: 0.3, toneMapped: false }), n); d.frustumCulled = false; d.castShadow = false; d.userData.noAO = true; scene.add(d); W.dust = d; }
  W.fxA = installActionFX(ctx);
  window.__ep1002 = { W, THREE, ctx };
  return expose(ctx, renderAt, 9.9, {});
}
