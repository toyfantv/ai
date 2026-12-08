// ep939 "How Your Room Becomes Lil Bro Proof for Your GF": a shot-for-shot remake of YouTube Short wfDW6GxD3t4 (The Gmod Player, 51 s,
// 9:16) on its ORIGINAL soundtrack (tools/ep939/mkep.py; no TTS). Set kit: engine/room939.js (layout in metres there; M() = 3.4 units a metre).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?noov=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import * as T7 from '../engine/toaster769.js';
import * as TR from '../engine/tree927.js';
import * as FX from '../engine/fridge993.js';
import * as RM from '../engine/room939.js';

const { S, M, hash } = T7, { GY, WIN, DOOR, U939 } = RM, PI = Math.PI;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep939', qn = (k, d) => +(Q.get(k) ?? d);
const BASE = { ...DAY, ...P({ top: '#2c84e6', horizon: '#d6e8ee', haze: '#e6e6d2', sunColor: '#ffcb8e', hemiSky: '#cdd4e6', hemiGround: '#a07c4a' }),
  sunDir: v3(-0.42, 0.66, 0.66), sunI: qn('sun', 2.2), hemiI: qn('hemi', 0.8), amb: 0.14, envI: 0.42, bounce: 0.3, exposure: qn('ex', 0.95),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.12), contrast: qn('con', 1.08), clarity: qn('cla', 0.2), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const OUTD = { ...BASE, sunDir: v3(0.55, 0.7, -0.6), sunI: qn('sun', 2.2) };
const ROOMA = 'build tv music bear hide cover eyes sniff perfume hold fart cloud eyes2 march rip found deal deal2 ps5 seal ears ear'.split(' ');
const BEAR = v3(2.0, 0, -1.55), BY = RM.BEARYAW, BS = 0.85;
const bw = (x, y, z) => M(BEAR.x + (x * Math.cos(BY) + z * Math.sin(BY)) * BS, y * BS, BEAR.z + (-x * Math.sin(BY) + z * Math.cos(BY)) * BS);

// ---- bodies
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
const handOf = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.9, 0)); };
const headP = (c, dy = 0) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(c.eyeL.clone().add(v3(0, dy * S, 0))); };
const FM = { happy: 'grin', suspicious: 'skeptic', pain: 'scream', dizzy: 'terrified' };   // (these four names are whole troll faces in the pack)
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(FM[name] || name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function place(c, x, y, z, yaw = 0) { c.root.visible = true; c.root.position.copy(M(x, y, z)); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); }
// a point in the body's frame (metres, scaled with it): right, up from the feet, forward
const bp = (c, r, u, f) => { const y = c.root.rotation.y, k = c.K * S; return c.root.position.clone().addScaledVector(rgt(y), r * k).addScaledVector(fwd(y), f * k).add(v3(0, u * k, 0)); };
function walk(c, t, sp = 8, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp; c.arms[0].rotation.x = -p * amp; c.arms[1].rotation.x = p * amp; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.5 * amp; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * (c.J.thigh + c.J.shin) * 0.8; }
function idle(c, t, ph = 0) { const s = Math.sin(t * 2.2 + ph) * 0.03; c.arms[0].rotation.z = 0.04 + s; c.arms[1].rotation.z = -0.04 - s; c.torso.rotation.x = 0.01 + 0.4 * s; }
function kneel(c, x, z, yaw, { hip = 0.4, lean = 0.25, y = 0, one = false } = {}) {
  place(c, x, y, z, yaw); const k = c.K * S; c.root.position.y = y * S + hip * k - c.hipY * c.K; c.torso.rotation.x = lean; c.root.updateMatrixWorld(true);
  const f = fwd(yaw), o = M(x, y, z);
  for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1, up = one && s > 0; const ft = o.clone().addScaledVector(rgt(yaw), s * 0.16 * k).addScaledVector(f, (up ? 0.3 : -0.42) * k); ft.y = y * S + (up ? 0.1 : 0.12) * k; leg(c, i, ft, up ? f.clone().add(v3(0, 0.6, 0)) : f.clone().add(v3(0, -1.2, 0))); }
}
function prone(c, x, z, yaw, t) {      // flat on the floor, propped on the forearms
  place(c, x, 0, z, yaw); const k = c.K * S; c.root.rotation.x = 1.42; c.root.position.copy(M(x, 0, z)).addScaledVector(fwd(yaw), -c.hipY * c.K); c.root.position.y = 0.17 * k; c.neck.rotation.x = -0.95; c.torso.rotation.x = -0.12;
  c.root.updateMatrixWorld(true); const f = fwd(yaw), o = M(x, 0, z);
  for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; arm(c, i, o.clone().addScaledVector(f, 0.78 * k).addScaledVector(rgt(yaw), s * 0.42 * k).setY(0.08 * k), rgt(yaw).multiplyScalar(s).add(v3(0, 0.3, 0))); c.legs[i].rotation.z = s * -0.08; }
}
function sit(c, x, y, z, yaw) { place(c, x, 0, z, yaw); const k = c.K * S; c.root.position.y = y * S + 0.09 * k - c.hipY * c.K; c.root.updateMatrixWorld(true); const f = fwd(yaw); for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; const ft = M(x, 0, z).addScaledVector(rgt(yaw), s * 0.15 * k).addScaledVector(f, 0.46 * k).setY(0.06 * k); leg(c, i, ft, f.clone().add(v3(0, 0.5, 0))); } }
// climbing a ladder: P(d) = the rung line's point at distance d (units), facing +z
function climb(c, P0, d, t) {
  const k = c.K * S, hip = P0(d).add(v3(0, 0, -0.36 * k)); c.root.visible = true; c.root.position.copy(hip).add(v3(0, -c.hipY * c.K, 0)); c.root.rotation.y = 0; c.torso.rotation.x = 0.1; c.neck.rotation.x = -0.3; c.root.rotation.z = 0.04 * Math.sin(d / S / 0.3 * PI); c.root.updateMatrixWorld(true);
  const sp = 0.3 * S, q = d / sp;
  const stepAt = (ph, off) => { const u = (q + off + ph) / 2, n = Math.floor(u), fr = u - n, e = easeInOut(clamp((fr - 0.5) / 0.5)); return { d: (2 * (n + e) - ph + 0.5) * sp, lift: Math.sin(PI * e) }; };
  for (const i of [0, 1]) { const s = i === c.rightSide ? -1 : 1, a = stepAt(i, 3.0 * c.K), b = stepAt(1 - i, -1.6 * c.K);
    arm(c, i, P0(a.d).add(v3(s * 0.2 * S, 0.02 * S, (-0.05 - 0.12 * a.lift) * S)), v3(s, -0.7, -0.2));
    leg(c, i, P0(b.d).add(v3(s * 0.13 * S, 0.1 * k, (-0.09 - 0.12 * b.lift) * S)), v3(s * 0.4, 0.2, 1)); }
}
const hipsHand = (c) => { for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; arm(c, i, bp(c, s * 0.3, 0.72, 0.12), rgt(c.root.rotation.y).multiplyScalar(s)); } };
const tow = (x0, z0, x1, z1) => Math.atan2(x1 - x0, z1 - z0);

// ---- shots: cameras in metres
function shots() {
  const Sx = []; const add = (name, t0, f) => Sx.push({ name, t0: () => t0, f: (u, t) => { const o = f(u, t); return { ...o, pos: M(...o.pos), look: M(...o.look) }; } });
  const cam = (p0, l0, p1 = p0, l1 = l0, fov = 46) => (u) => { const k = easeInOut(u), L = (a, b) => a.map((x, i) => lerp(x, b[i], k)); return { pos: L(p0, p1), look: L(l0, l1), fov }; };
  add('climb', 0, cam([0.1, 3.1, -7.6], [-1.65, -0.35, -3.0], [-0.1, 2.9, -7.2], [-1.7, 0.1, -3.0], 52));
  add('sill', 3.83, cam([0.3, 2.0, -5.9], [-1.62, 0.85, -2.95], [0.2, 1.95, -5.7], [-1.62, 0.85, -2.95], 48));
  add('fall', 5.4, (u, t) => { const y = W.potY(t); return { pos: [0.9, lerp(1.6, 0.2, smooth(5.4, 6.4, t)), -7.2], look: [-1.15, Math.max(-2.9, y - 0.25), -3.4], fov: 48 }; });
  add('wake', 6.63, cam([4.9, 1.65, 1.6], [6.25, 0.85, -1.2], [5.0, 1.6, 1.35], [6.25, 0.95, -1.2], 46));
  add('build', 8.0, cam([-2.2, 1.75, 2.1], [-0.2, 0.5, -0.6], [-1.95, 1.6, 1.8], [-0.2, 0.5, -0.6], 48));
  add('drop', 9.5, cam([-1.2, -1.4, -8.0], [-1.6, -0.7, -2.8], [-1.2, -1.2, -7.8], [-1.6, -0.9, -2.8], 50));
  add('soft', 9.97, cam([0.5, 0.9, -6.6], [-1.65, -0.7, -3.0], [0.4, 0.9, -6.3], [-1.65, -0.5, -3.0], 48));
  add('enter', 10.5, cam([-0.4, 1.75, 2.6], [-1.85, 0.95, -1.7], [-0.5, 1.65, 2.3], [-1.85, 0.9, -1.7], 50));
  add('peek', 11.43, cam([-4.9, 1.75, 3.0], [-3.75, 0.55, 0.0], [-4.85, 1.45, 2.6], [-3.75, 0.35, 0.0], 50));
  add('gap', 12.77, cam([-4.0, 0.09, 0.18], [1, 0.1, 0.18], [-3.8, 0.09, 0.18], [1, 0.1, 0.18], 32));
  add('react', 14.33, cam([-3.3, 0.3, 1.3], [-3.82, 0.36, 0.18], [-3.35, 0.3, 1.2], [-3.82, 0.36, 0.18], 52));
  add('seal', 14.83, cam([-1.95, 1.4, 3.6], [-2.35, 0.6, 0.0], [-2.0, 1.3, 3.3], [-2.4, 0.56, 0.0], 48));
  add('gap2', 16.2, cam([-3.85, 0.085, 0.18], [1, 0.12, 0.18], [-3.8, 0.085, 0.18], [1, 0.12, 0.18], 32));
  add('ear', 16.8, cam([5.8, 1.35, 2.7], [3.65, 0.8, 0.6], [5.4, 1.3, 2.4], [3.6, 0.84, 0.6], 46));
  add('split', 18.22, cam([3.0, 1.5, 7.5], [3.0, 1.25, 0], [3.0, 1.45, 7.2], [3.0, 1.2, 0], 45));
  add('tv', 19.57, cam([0.25, 1.6, 3.9], [0.6, 1.15, -2.2], [0.3, 1.5, 3.4], [0.6, 1.1, -2.2], 48));
  add('music', 21.33, cam([-1.2, 1.7, 4.4], [0.35, 1.2, -1.8], [-0.9, 1.6, 3.9], [0.4, 1.15, -1.8], 48));
  add('ears', 22.52, cam([5.6, 1.2, 1.9], [4.05, 0.85, 0.5], [5.4, 1.2, 1.8], [4.05, 0.85, 0.5], 44));
  add('run', 23.43, cam([-4.2, 1.15, 3.9], [-4.2, 0.75, -1.5], [-4.2, 1.15, 4.2], [-4.2, 0.65, -0.5], 48));
  add('stair', 24.25, cam([-4.3, 2.1, 2.4], [-4.15, -0.3, 6.0], [-4.3, 2.1, 2.8], [-4.15, -0.9, 6.3], 54));
  add('yell', 24.85, cam([20.4, 0.4, 3.7], [20.5, 0.85, 1.0], [20.4, 0.45, 3.3], [20.5, 0.8, 1.0], 46));
  add('mom', 25.87, cam([20.3, 1.3, 2.7], [21.0, 1.2, -0.8], [20.5, 1.3, 2.2], [21.0, 1.25, -0.8], 46));
  add('bear', 26.77, cam([0.65, 1.75, 1.95], [1.5, 1.15, -1.35], [0.75, 1.65, 1.7], [1.55, 1.15, -1.35], 52));
  add('hide', 29.0, cam([0.7, 1.55, 1.75], [1.85, 1.15, -1.4], [0.85, 1.5, 1.55], [1.85, 1.15, -1.4], 48));
  add('door', 30.5, cam([1.0, 1.5, 2.3], [-2.3, 1.0, 0.1], [0.7, 1.45, 2.1], [-2.3, 1.0, 0.1], 46));
  add('cover', 31.5, cam([-0.75, 1.35, 1.6], [1.35, 1.1, -1.4], [-0.65, 1.35, 1.45], [1.4, 1.1, -1.4], 46));
  add('eyes', 32.0, (u) => { const p = bw(0, 2.35, 3.5 - 0.5 * easeInOut(u)), l = bw(0, 2.22, 0); return { pos: [p.x / S, p.y / S, p.z / S], look: [l.x / S, l.y / S, l.z / S], fov: 36 }; });
  add('sniff', 33.4, cam([1.35, 1.15, 2.3], [-0.65, 0.95, 0.0], [1.1, 1.1, 2.0], [-0.6, 0.92, 0.0], 44));
  add('perfume', 35.0, cam([0.35, 1.5, 5.0], [0.4, 1.1, -1.0], [0.4, 1.45, 4.5], [0.4, 1.05, -1.0], 47));
  add('hold', 36.5, cam([-0.5, 1.2, 2.5], [0.5, 0.95, -0.85], [-0.35, 1.2, 2.2], [0.5, 0.95, -0.85], 46));
  add('fart', 37.27, cam([0.1, 1.2, 2.3], [0.85, 1.05, -1.1], [0.2, 1.2, 2.6], [0.95, 1.05, -1.1], 46));
  add('cloud', 38.0, cam([0.6, 1.6, 4.3], [-0.9, 1.05, -0.8], [0.2, 1.5, 3.9], [-1.1, 1.0, -0.8], 50));
  add('eyes2', 39.87, (u) => { const p = bw(0, 2.35, 3.3 - 0.3 * u), l = bw(0, 2.22, 0); return { pos: [p.x / S, p.y / S, p.z / S], look: [l.x / S, l.y / S, l.z / S], fov: 36 }; });
  add('march', 40.43, cam([1.5, 1.25, 1.75], [-1.2, 0.85, 0.1], [1.4, 1.2, 1.65], [-0.9, 0.85, 0.0], 48));
  add('rip', 41.05, cam([0.55, 1.5, 1.6], [1.75, 1.15, -1.35], [0.6, 1.55, 1.75], [1.75, 1.3, -1.35], 50));
  add('found', 42.07, cam([1.05, 1.6, 1.75], [1.95, 1.4, -1.5], [1.1, 1.6, 1.45], [1.95, 1.45, -1.5], 48));
  add('deal', 43.67, cam([0.3, 1.3, 3.2], [0.95, 1.0, -0.8], [0.35, 1.3, 3.0], [0.95, 1.0, -0.8], 46));
  add('deal2', 45.17, cam([0.4, 1.25, 2.5], [0.95, 1.05, -0.8], [0.42, 1.25, 2.4], [0.95, 1.05, -0.8], 46));
  add('ps5', 46.0, cam([0.35, 1.25, 2.9], [0.95, 0.95, -0.8], [0.4, 1.25, 2.7], [0.95, 0.95, -0.8], 46));
  add('closet', 46.9, cam([5.3, 1.6, 3.9], [4.85, 0.95, -0.8], [5.25, 1.55, 3.6], [4.8, 0.95, -0.8], 46));
  add('girl', 48.43, cam([4.4, 1.05, 0.5], [4.25, 0.78, -2.0], [4.35, 1.0, 0.2], [4.25, 0.78, -2.0], 46));
  add('end', 49.67, cam([5.3, 1.45, 3.6], [4.95, 0.95, -0.4], [5.25, 1.4, 3.2], [4.95, 0.95, -0.4], 46));
  Sx.forEach((x, i) => { const n = Sx[i + 1]; x.t1 = () => (n ? n.t0() : ctx.dur + 1); });
  return Sx;
}
const LAD = { b: M(-1.6, GY, -4.15), t: M(-1.6, 0.98, -3.19) }; const ladP = (d) => { const v = LAD.t.clone().sub(LAD.b).normalize(); return LAD.b.clone().addScaledVector(v, d); };
const SOFT = M(-1.6, GY + 0.2, -3.2), softP = (d) => SOFT.clone().add(v3(0, d, 0));
const EYETO = M(-0.35, 0.95, -0.3);

function cast(t, nm) {
  const { you: y, gf: g, bro: b, mom: m, girl: l } = W; for (const c of W.all) { rs(c); c.root.visible = false; }
  const E = [];                        // emojis: [name, character, t0, t1]
  const hold = (c, tx, k = 1) => { const a = handOf(c, R_(c)), d = handOf(c, L_(c)); return a.lerp(d, 0.5); };
  const yourLook = () => {};
  switch (nm) {
    case 'climb': case 'sill': case 'fall': {
      if (nm !== 'fall' || t < 5.9) { place(y, -1.75, 0, -2.06, PI); y.torso.rotation.x = 0.3; y.neck.rotation.x = nm === 'climb' ? -0.45 : -0.2; const s = nm === 'climb' ? 0.02 * Math.sin(t * 5) : 0;
        arm(y, R_(y), M(-2.0, 1.04, -2.8 + s), v3(-1, 0.1, 0)); arm(y, L_(y), M(-1.55, 1.04, -2.8 - s), v3(1, 0.1, 0)); face(y, nm === 'climb' ? (t > 2.9 ? 'happy' : 'neutral') : t > 4.45 ? 'shocked' : 'happy', t); }
      const d = nm === 'climb' ? lerp(0.95, 3.45, t / 3.83) : 3.55; climb(g, ladP, d * S, t);
      if (nm === 'sill' || nm === 'fall') { const p = W.potAt(t); const side = L_(g); arm(g, side === R_(g) ? L_(g) : side, p.clone().add(M(-0.16 - 0.1 * smooth(5.2, 5.5, t), 0.15, -0.05)), v3(1, -0.6, -0.4), smooth(4.2, 4.6, t) * (1 - smooth(5.5, 5.8, t))); arm(g, R_(g), M(-1.85, 1.0, -3.0), v3(-1, -0.5, -0.3)); g.neck.rotation.y = t > 5.1 ? 0.5 : 0.1; }
      face(g, t > 4.9 ? 'shocked' : 'happy', t, 0.8); E.push(['shush', y, 2.9, 3.83], ['grimace', g, 4.6, 5.4]); break; }
    case 'wake': {
      const k = easeOut(smooth(6.8, 7.05, t)); place(b, 6.3, 0, -1.2, 0); b.root.position.y = 0.66 * S - b.hipY * b.K; b.torso.rotation.x = lerp(-1.5, 0.05, k); b.neck.rotation.x = lerp(0.3, 0, k); for (const i of [0, 1]) { const s = i === b.rightSide ? 1 : -1; b.legs[i].rotation.set(-1.52, 0, 0); b.legs[i].rotation.y = -s * 0.12; b.arms[i].rotation.set(lerp(-0.2, -0.5, k), 0, s * lerp(-0.3, -0.35, k)); }
      face(b, t < 6.85 ? 'sleepy' : t < 7.35 ? 'shocked' : 'suspicious', t, 0.3, { closed: t < 6.8 }); E.push(['brow', b, 7.3, 8]); break; }
    case 'build': {
      const s = Math.sin(t * 13); kneel(y, 0.05, -1.0, -0.15, { hip: 0.42, lean: 0.55 + 0.06 * s }); const i = clamp((t - 8.1) / 1.1) * 8, tx = lerp(-0.5, 0.35, clamp(i / 8)); arm(y, R_(y), M(tx - 0.15, 0.14 + 0.08 * Math.abs(s), -0.42), v3(-1, 0.3, 0)); arm(y, L_(y), M(tx + 0.2, 0.14 + 0.08 * Math.abs(Math.sin(t * 13 + 1)), -0.42), v3(1, 0.3, 0)); y.neck.rotation.x = 0.1; face(y, 'happy', t); E.push(['cool', y, 8.5, 9.45]); break; }
    case 'drop': { place(y, -1.65, 0, -2.06, PI); y.torso.rotation.x = 0.35; arm(y, R_(y), M(-1.95, 1.05, -2.85), v3(-1, 0.1, 0)); arm(y, L_(y), M(-1.4, 1.05, -2.85), v3(1, 0.1, 0)); face(y, 'happy', t); place(g, -1.6, GY, -4.4, 0); g.neck.rotation.x = -0.5; idle(g, t); break; }
    case 'soft': climb(g, softP, lerp(1.7, 2.5, (t - 9.97) / 0.53) * S, t); face(g, 'happy', t); break;
    case 'enter': {
      place(y, -2.35, 0, -0.75, 0.9); idle(y, t); arm(y, R_(y), headP(y).add(fwd(0.9).multiplyScalar(0.3 * S * y.K)).add(v3(0, -0.07 * S, 0)), v3(-1, -0.6, 0.2)); face(y, 'smirk', t);
      const k = clamp((t - 10.58) / 0.32), kz = easeInOut(k), yy = k < 1 ? lerp(0.96, 0.3, k * k) + 0.25 * Math.sin(PI * k) : 0.4, sq = t > 10.9 ? 0.1 * Math.exp(-(t - 10.9) * 8) * Math.cos((t - 10.9) * 22) : 0; place(g, -1.6, (k < 1 ? lerp(0.96, 0.42, k * k) + 0.2 * Math.sin(PI * k) : 0.42 - sq), lerp(-2.25, -1.6, kz), 0.25); if (k < 1) { for (const i of [0, 1]) { g.legs[i].rotation.x = -0.9 * Math.sin(PI * k); g.knee[i].rotation.x = 1.2 * Math.sin(PI * k); g.arms[i].rotation.x = -1.2 * Math.sin(PI * k); } g.torso.rotation.x = 0.3 * (1 - k); } else idle(g, t);
      W.poufSq = t > 10.88 ? 0.75 + sq : 1; face(g, 'happy', t, 0.7); E.push(['shush', y, 10.6, 11.43]); break; }
    case 'peek': case 'react': {
      const k = smooth(11.43, 11.95, t), dn = ease(11.95, 12.2, t); if (nm === 'peek' && dn <= 0) { place(b, lerp(-4.3, -4.35, k), 0, lerp(1.5, 0.18, k), lerp(PI, PI / 2, smooth(11.75, 11.95, t))); walk(b, t, 12, 0.45); b.torso.rotation.x = 0.3; face(b, 'suspicious', t); } else if (nm === 'peek' && dn < 0.6) { kneel(b, -4.25, 0.18, PI / 2, { hip: 0.42, lean: 0.4 + 0.7 * dn }); for (const i of [0, 1]) arm(b, i, bp(b, i === b.rightSide ? 0.3 : -0.3, 0.25, 0.6), v3(0, 1, 0)); face(b, 'suspicious', t); }
      else { prone(b, nm === 'peek' ? -4.15 : -4.5, 0.18, PI / 2, t); face(b, nm === 'react' ? 'shocked' : 'suspicious', t, 0.3, { noBlink: 1 }); }
      E.push(['eyes', b, 12.1, 12.77], ['flushed', b, 14.4, 14.83]); break; }
    case 'gap': { place(y, -0.6, 0, -0.2, -1.0); place(g, -0.5, 0, 0.62, -2.0); idle(y, t); walk(g, t * 0.4, 5, 0.12); break; }
    case 'seal': { const s = Math.sin(t * 11); kneel(y, -2.15, 0.25, -PI / 2, { hip: 0.42, lean: 0.6 + 0.05 * s }); const z = W.dogZ; arm(y, R_(y), M(-2.72, 0.2, -0.05 + 0.04 * s), v3(0, 1, -1)); arm(y, L_(y), M(-2.72, 0.2, 0.5 - 0.04 * s), v3(0, 1, 1)); face(y, 'focused', t); place(g, -1.45, 0, -0.75, -0.75); idle(g, t); g.arms[0].rotation.x = g.arms[1].rotation.x = -0.4; face(g, 'nervous', t); break; }
    case 'ear': case 'split': { const k = nm === 'ear' ? ease(16.95, 17.25, t) : 1; place(b, lerp(4.1, 3.58, k), 0, nm === 'split' ? 1.5 : 0.75, lerp(-PI / 2, -0.35, k) ); b.root.rotation.z = 0.1 * k; b.neck.rotation.z = 0.3 * k; const wallHand = M(3.24, 1.12, nm === 'split' ? 1.6 : 0.85); arm(b, R_(b), wallHand, v3(0.4, -1, 0.4), k); idle(b, t); arm(b, R_(b), wallHand, v3(0.4, -1, 0.4), k); face(b, k < 0.5 ? 'neutral' : 'suspicious', t);
      if (nm === 'split') { sit(y, 1.62, 0.55, 1.0, 0.1); sit(g, 2.5, 0.55, 1.0, -0.15); const s = Math.abs(Math.sin(t * 9)); y.torso.rotation.x = -0.05 + 0.1 * s; g.torso.rotation.x = 0.06 + 0.14 * Math.abs(Math.sin(t * 10 + 1)); for (const c of [y, g]) for (const i of [0, 1]) arm(c, i, bp(c, i === c.rightSide ? 0.13 : -0.13, 0.62, 0.32), v3(0, -1, -0.5)); g.neck.rotation.x = -0.15 * s; face(y, 'happy', t); face(g, 'laugh', t); E.push(['joy', g, 18.5, 19.5]); }
      E.push(['ear', b, 17.2, 18.1]); break; }
    case 'tv': { place(y, 1.2, 0, -0.5, PI + 0.35); idle(y, t); arm(y, R_(y), bp(y, 0.35, 1.1 + (t < 20.1 ? 0.03 * Math.sin(t * 30) : 0), 0.55), v3(1, -1, 0)); face(y, 'happy', t); E.push(['star', y, 20.4, 21.3]); break; }
    case 'music': { for (const [c, x, p] of [[y, -0.5, 0], [g, 0.5, 1.5]]) { place(c, x, 0, -0.75, 0.1); const s = Math.sin(t * 11 + p); c.torso.rotation.z = 0.1 * s; c.neck.rotation.x = 0.15 * Math.abs(s); c.hips.position.y = c.hipY - 0.12 * Math.abs(s); for (const i of [0, 1]) { c.knee[i].rotation.x = 0.5 * Math.abs(s); c.legs[i].rotation.x = -0.25 * Math.abs(s); } arm(c, R_(c), bp(c, 0.55, 1.35 + 0.15 * s, 0.25), v3(1, -1, 0)); arm(c, L_(c), bp(c, -0.55, 1.1 - 0.15 * s, 0.25), v3(-1, -1, 0)); face(c, 'happy', t, p); } break; }
    case 'ears': { place(b, 4.1, 0, 0.5, 0.75); const s = Math.sin(t * 20); b.torso.rotation.z = 0.05 * s; for (const i of [0, 1]) { const sd = i === b.rightSide ? 1 : -1; arm(b, i, headP(b).addScaledVector(rgt(0.75), sd * 0.2 * S * b.K), rgt(0.75).multiplyScalar(sd).add(v3(0, -0.4, 0))); } face(b, 'pain', t); E.push(['huff', b, 22.7, 23.43]); break; }
    case 'run': { place(b, -4.2, 0, lerp(-2.0, 2.0, (t - 23.43) / 0.82), 0); walk(b, t, 17, 0.95); b.torso.rotation.x = 0.25; face(b, 'angry', t); break; }
    case 'stair': { const u = (t - 24.25) / 0.6, z = lerp(4.1, 6.3, u), n = (z - 4.0) / 0.32; place(b, -4.15, z < 4 ? 0 : -0.02 - 0.28 * n + 0.1 * Math.abs(Math.sin(t * 17)), z, 0); walk(b, t, 17, 0.8); face(b, 'angry', t); break; }
    case 'yell': { place(b, 20.5, 0.06 * Math.abs(Math.sin(t * 12)), 1.0, 0.1); const s = Math.sin(t * 16); arm(b, R_(b), bp(b, 0.75, 1.0 + 0.2 * s, 0.2), v3(1, -1, 0)); arm(b, L_(b), bp(b, -0.75, 1.0 - 0.2 * s, 0.2), v3(-1, -1, 0)); b.neck.rotation.x = -0.35; face(b, 'scream', t, 0.3, { noBlink: 1 }); E.push(['rage', b, 25.0, 25.87]); break; }
    case 'mom': { const k = ease(26.05, 26.4, t); place(m, 21.1, 0, -0.9, lerp(-0.7, 0.5, k)); idle(m, t); hipsHand(m); m.neck.rotation.x = -0.35 * k; face(m, t > 26.0 ? 'shocked' : 'neutral', t); break; }
    case 'bear': { const k = ease(26.8, 27.15, t), dn = smooth(27.2, 28.05, t), off = smooth(28.2, 28.35, t); const p = bw(lerp(-1.5, -0.95, k), 0, lerp(2.2, 1.45, k)), yaw = tow(p.x, p.z, bw(0, 0, 0).x, bw(0, 0, 0).z); if (dn < 0.55) { place(y, p.x / S, 0, p.z / S, yaw); if (k < 1) walk(y, t, 11, 0.4); y.torso.rotation.x = 0.1 + 0.3 * dn; } else kneel(y, p.x / S, p.z / S, yaw, { hip: 0.44, lean: 0.2 - 0.3 * off });
      const zt = bw(0.0, W.zipY, 0.92); arm(y, R_(y), zt, v3(1, -0.4, 0), k * (1 - off)); if (off > 0) for (const i of [0, 1]) { const s = i === y.rightSide ? 1 : -1; arm(y, i, bp(y, s * 0.65, 0.95, 0.2), v3(s, -0.5, 0), off); } face(y, off > 0.5 ? 'shocked' : 'focused', t); E.push(['flushed', y, 27.4, 28.2]); break; }
    case 'hide': { const k = ease(29.02, 29.55, t); const a = bw(-0.9, 0, 2.5), q = bw(0, 0, 0.2); const x = lerp(a.x, q.x, k) / S, z = lerp(a.z, q.z, k) / S; if (t < 30.13) { if (k < 0.97) { place(g, x, 0.2 * smooth(0.6, 1, k), z, lerp(PI + BY, PI + BY, k)); walk(g, t, 14, 0.5); g.torso.rotation.x = 0.45; } else { kneel(g, q.x / S, q.z / S, BY, { hip: 0.26, lean: 0.1, y: 0.06 }); for (const i of [0, 1]) arm(g, i, bp(g, i === g.rightSide ? 0.16 : -0.16, 0.62, 0.36), v3(0, -1, 0)); g.neck.rotation.x = -0.15; } }
      face(g, 'nervous', t, 0.7); const p = bw(-1.4, 0, 1.3); place(y, p.x / S, 0, p.z / S, 2.0); arm(y, R_(y), bp(y, 0.1, 0.95, 0.6), v3(1, -1, 0)); arm(y, L_(y), bp(y, -0.3, 0.9, 0.55), v3(-1, -1, 0)); face(y, 'nervous', t); break; }
    case 'door': { const k = clamp((t - 30.62) / 0.88); place(m, lerp(-3.7, -2.0, k), 0.0, lerp(0.15, -0.35, k), PI / 2 - 0.1); walk(m, t, 10, 0.5); face(m, 'angry', t); const k2 = clamp((t - 30.85) / 0.65); if (t > 30.75) { place(b, lerp(-3.9, -2.25, k2), 0, lerp(0.15, 1.0, k2), PI / 2); walk(b, t, 12, 0.55); face(b, 'suspicious', t); } break; }
    case 'cover': { place(y, 0.75, 0, -0.75, -0.7); idle(y, t); for (const i of [0, 1]) { const s = i === y.rightSide ? 1 : -1; arm(y, i, bp(y, -s * 0.14, 0.86 + 0.05 * s, 0.3), v3(s, -0.6, 0.4)); } y.neck.rotation.y = 0.15 * Math.sin(t * 5); face(y, t > 31.75 ? 'lookleft' : 'neutral', t); break; }
    case 'sniff': { place(b, -0.3, 0, 0.35, 0.75); idle(b, t); b.neck.rotation.x = -0.2 + 0.08 * Math.sin(t * 14) * smooth(34, 34.2, t); b.neck.rotation.y = 0.3 * Math.sin(t * 3); face(b, t > 34 ? 'suspicious' : 'neutral', t); place(m, -1.55, 0, -0.55, lerp(0.9, -1.2, ease(33.9, 34.6, t))); idle(m, t); hipsHand(m); face(m, 'skeptic', t); E.push(['think', b, 34.1, 35]); break; }
    case 'perfume': case 'hold': case 'fart': case 'cloud': {
      place(b, -0.45, 0, -0.35, PI / 2); b.torso.rotation.x = 0.06; b.neck.rotation.x = -0.1; idle(b, t); face(b, 'happy', t, 0.3, { closed: nm === 'perfume' && t > 35.6 }); E.push(['heart', b, 35.5, 36.45]);
      if (nm !== 'cloud') { place(y, 0.55, 0, -0.85, -0.75); const cr = nm === 'perfume' ? 0 : nm === 'hold' ? smooth(36.6, 37.0, t) : 1 - 0.9 * smooth(37.45, 37.6, t); y.root.rotation.y = lerp(-0.75, -1.25, cr); for (const i of [0, 1]) { const s = i === y.rightSide ? 1 : -1; y.legs[i].rotation.set(-0.35 * cr, 0, -s * 0.06 * cr); y.knee[i].rotation.x = 0.7 * cr; arm(y, i, bp(y, s * 0.05, 0.72 - 0.1 * cr, 0.28), v3(s, -0.5, 0)); } y.hips.position.y = y.hipY - 0.13 * cr; y.torso.rotation.x = 0.4 * cr; face(y, nm === 'perfume' ? 'nervous' : nm === 'hold' ? 'pain' : t > 37.6 ? 'smug' : 'pain', t); E.push(['flushed', y, 37.65, 38]); }
      if (nm === 'cloud') { const k = smooth(38.1, 38.5, t); for (const i of [0, 1]) arm(b, i, headP(b).add(fwd(PI / 2).multiplyScalar(0.3 * S * b.K)).add(M(0, -0.06, (i ? 0.06 : -0.06))), v3(0, -1, i ? 1 : -1), k); b.torso.rotation.x = lerp(0.05, 0.4, k) + 0.1 * Math.sin(t * 12) * k; b.neck.rotation.x = 0.2 * k; face(b, t > 38.2 ? 'dizzy' : 'happy', t); const mk = clamp((t - 38.2) / 1.3); place(m, lerp(-1.5, -3.6, mk), 0, lerp(-0.6, 0.15, mk), mk > 0 ? -PI / 2 : 1); walk(m, t, 14, mk > 0 && mk < 1 ? 0.7 : 0.05); face(m, 'terrified', t); E.push(['sick', m, 38.1, 39.0], ['gag', b, 38.5, 39.8]); }
      break; }
    case 'march': { const k = (t - 40.43) / 0.62; place(b, lerp(-2.3, -0.2, k), 0, lerp(0.3, 0.45, k), PI / 2 - 0.15); walk(b, t, 14, 0.7); b.torso.rotation.x = 0.15; face(b, 'fury', t); place(y, 0.15, 0, -0.95, -PI / 2); y.neck.rotation.y = -0.3; idle(y, t); face(y, 'nervous', t); break; }
    case 'rip': { const p = bw(0.0, 0, 1.65), k = smooth(41.05, 41.25, t), r = easeOut(smooth(41.6, 41.75, t)); place(b, p.x / S, 0, p.z / S, BY + PI); const s = Math.sin(t * 30) * 0.02 * k * (1 - r); b.torso.rotation.x = lerp(0.25, -0.2, r) + s; for (const i of [0, 1]) { const sd = i === b.rightSide ? 1 : -1; arm(b, i, bp(b, sd * lerp(0.22, 0.6, r), lerp(1.05, 1.5, r), lerp(0.55, 0.15, r)), v3(sd, -0.4, 0)); } face(b, 'fury', t); if (t > 41.6) { const q = bw(0, 0.1, 0); place(g, q.x / S, q.y / S, q.z / S, BY); face(g, 'shocked', t); } const yy = bw(-2.0, 0, 1.0); break; }
    case 'found': { const q = bw(0, 0.1, 0); place(g, q.x / S, q.y / S, q.z / S, BY - 0.05); const up = easeOut(smooth(42.95, 43.2, t)); g.neck.rotation.y = 0.35 * Math.sin((t - 42) * 3.2) * (1 - up); for (const i of [0, 1]) { const s = i === g.rightSide ? 1 : -1; arm(g, i, bp(g, s * lerp(0.5, 0.75, up), lerp(1.0, 1.85, up), 0.15), v3(s, -0.6, -0.4)); } face(g, up > 0.3 ? 'grin' : 'nervous', t, 0.7); E.push(['flushed', g, 42.9, 43.6]); break; }
    case 'deal': case 'deal2': case 'ps5': {
      place(y, 0.42, 0, -0.7, 1.45); place(b, 1.22, 0, -0.66, -1.35); idle(y, t); idle(b, t, 1); const q = bw(0, 0.1, 0); place(g, q.x / S, q.y / S, q.z / S, BY); g.neck.rotation.y = -0.2; face(g, 'nervous', t);
      y.neck.rotation.x = 0.25; b.neck.rotation.x = -0.28; const tlk = nm !== 'ps5' ? Math.sin(t * 9) : 0; if (nm !== 'ps5') arm(b, R_(b), bp(b, 0.3, 0.95 + 0.06 * tlk, 0.4), v3(1, -1, 0)); face(b, nm === 'ps5' ? 'happy' : 'smirk', t); face(y, nm === 'ps5' ? 'cry' : nm === 'deal2' ? 'shocked' : 'nervous', t);
      if (nm === 'ps5') { const k = ease(46.0, 46.35, t), P0 = M(lerp(0.78, 0.88, k), 0.68, -0.6); for (const i of [0, 1]) { const s = i === y.rightSide ? 1 : -1; arm(y, i, P0.clone().add(M(-0.12, 0.12, s * 0.17)), v3(0, -1, s), 1 - smooth(46.5, 46.7, t)); const s2 = i === b.rightSide ? 1 : -1; arm(b, i, P0.clone().add(M(0.14, 0.08, -s2 * 0.17)), v3(0, -1, -s2), smooth(46.15, 46.35, t)); } W.ps.visible = true; W.ps.position.copy(P0).add(M(0, -0.15, 0)); W.ps.rotation.y = 0; E.push(['sob', y, 46.2, 46.9]); } E.push(['smirk', b, 43.8, 45.1]); break; }
    case 'closet': case 'girl': case 'end': {
      const tk = nm === 'end' ? ease(49.95, 50.15, t) : 0, by = nm === 'end' ? -2.2 + 0.0 : -2.5; place(b, 4.8, 0, 0.55, nm === 'end' ? lerp(-1.5, 0.75, ease(50.0, 50.2, t)) : -2.0); idle(b, t);
      const yx = nm === 'end' ? lerp(5.15, 4.15, 1) : 5.35, yz = nm === 'end' ? -0.35 : -1.15; const op = smooth(47.75, 48.1, t);
      if (nm === 'closet') { place(y, 5.4, 0, -0.75, lerp(-2.3, -0.3, ease(48.05, 48.3, t))); arm(y, R_(y), M(4.95, 1.1, -1.3), v3(1, -1, 0.5), smooth(47.3, 47.6, t) * (1 - ease(48.0, 48.2, t))); face(y, 'smirk', t); } else if (nm === 'end') { place(y, 5.5, 0, 0.1, -0.35 - 0.8 * (1 - ease(50.0, 50.2, t))); idle(y, t); face(y, 'smug', t); }
      const bc = nm === 'end' ? bp(b, 0, 0.62, 0.42) : bp(b, 0, 0.62, 0.42); W.ps.visible = nm !== 'girl'; const py = bp(y, 0, 0.75, 0.4), pp = bc.clone().lerp(py, nm === 'end' ? tk : 0); if (W.ps.visible) { W.ps.position.copy(pp).add(M(0, -0.28, 0)); W.ps.rotation.y = lerp(b.root.rotation.y, y.root.rotation.y, nm === 'end' ? tk : 0) + 1.0; }
      for (const i of [0, 1]) { const s = i === b.rightSide ? 1 : -1; if (tk < 0.5) arm(b, i, pp.clone().addScaledVector(rgt(b.root.rotation.y), s * 0.2 * S), v3(0, -1, 0)); else arm(b, i, bp(b, s * 0.6, 1.0, 0.25), v3(s, -0.6, 0), smooth(50.1, 50.3, t)); if (nm === 'end') { const s2 = i === y.rightSide ? 1 : -1; arm(y, i, pp.clone().addScaledVector(rgt(y.root.rotation.y), s2 * 0.2 * S), v3(0, -1, 0), smooth(49.75, 49.95, t)); } }
      face(b, nm === 'end' ? (t > 50.1 ? 'shocked' : 'nervous') : 'happy', t);
      if (nm !== 'closet' || op > 0.3) { place(l, 4.2, 0.1, -2.02, 0.05); idle(l, t); if (nm === 'girl') { l.neck.rotation.y = 0.5 * Math.sin((t - 48.4) * 5) * (1 - smooth(48.95, 49.05, t)); const up = easeOut(smooth(48.98, 49.15, t)); arm(l, R_(l), bp(l, 0.5 + 0.12 * Math.sin(t * 17), 1.35, 0.25), v3(1, -0.6, 0), up); face(l, up > 0.3 ? 'happy' : 'nervous', t); } else face(l, 'happy', t); if (nm === 'end') arm(l, R_(l), bp(l, 0.5 + 0.12 * Math.sin(t * 17), 1.35, 0.25), v3(1, -0.6, 0)); }
      E.push(['smirk', y, 48.1, 48.43], ['wave', l, 49.1, 49.67], ['cool', y, 50.25, 51.2], ['flushed', b, 50.15, 51.2]); break; }
  }
  return E;
}

function renderAt(t) {
  let sh = shotAt(W.shots, t); const nm = sh.name, out = ['climb', 'sill', 'fall', 'drop', 'soft'].includes(nm);
  applyEnv(ctx, out ? OUTD : ROOMA.includes(nm) ? { ...BASE, exposure: 1.22, hemiI: 1.0 } : BASE); U939.t.value = t; U939.on.value = t < 19.9 ? 0 : t < 46.9 ? easeOut(smooth(19.9, 20.05, t)) : 0;
  W.ps.visible = false; W.poufSq = 1;
  const O = W.O;
  // ---- pots
  W.pots[0].visible = t < 6.3; W.pots[0].position.copy(W.potAt(t)).multiplyScalar(1 / S); const pf0 = smooth(5.3, 5.5, t); W.pots[0].rotation.set(-1.2 * pf0 - 3.2 * Math.max(0, t - 5.4), 0, 1.0 * Math.max(0, t - 5.4)); W.pots[1].visible = true;
  W.shards.forEach((s, i) => { const d = t - 6.3; s.visible = out && d > 0 || (out && t > 9.4); if (!s.visible) return; const a = hash(i) * 6.283, sp = 0.6 + 2.2 * hash(i * 3), e = Math.min(d, 0.55), gy = GY + 0.05; s.position.set(-0.72 + Math.cos(a) * sp * e, Math.max(gy, gy + (1.5 + 2.5 * hash(i * 7)) * d - 4.9 * d * d * 2), -3.55 + Math.sin(a) * sp * e * 0.8 - 0.1); s.rotation.set(a + 9 * e, a * 2 + 5 * e, 4 * e); });
  // ---- ladders
  W.lad.visible = out && t < 8; W.soft.visible = t >= 9.5 && t < 16.5; const dr = nm === 'drop' ? easeIn(smooth(9.5, 9.82, t)) : 1; W.soft.rungs.forEach((r, i) => { const top = 14 * 0.3, y = (i + 0.5) * 0.3; r.position.y = top - (top - y) * dr - 0.0; r.position.z = nm === 'drop' && dr < 1 ? -0.1 * Math.sin(i + t * 30) * (1 - dr) : 0; }); W.soft.ropes.forEach((r) => { const top = 14 * 0.3; r.scale.y = Math.max(0.02, dr); r.position.y = top - top * dr / 2; });
  W.flat.visible = nm === 'build'; if (W.flat.visible) { W.flat.rungs.forEach((r, i) => { const t0 = 8.05 + i * 0.15, k = clamp((t - t0) / 0.22), p = v3(0, (i + 0.5) * 0.3, 0), q = v3(1.0 + 0.1 * (i % 2), -0.7 - 0.1 * hash(i), 0.1 + 0.11 * (i % 4)); r.position.copy(q).lerp(p, easeInOut(k)); r.position.z += Math.sin(PI * k) * 0.7; r.rotation.z = (1 - k) * 1.2; }); }
  O.pouf.scale.set(1 + (1 - W.poufSq) * 0.4, W.poufSq, 1 + (1 - W.poufSq) * 0.4);
  // ---- the door, the dog, the speakers
  O.door.rotation.y = nm === 'door' ? 1.6 * easeOut(smooth(30.5, 30.72, t)) : t > 30.7 && t < 46.9 ? 1.6 : 0; W.dog.visible = t >= 14.83; W.dogZ = 0.18; { const k = nm === 'seal' ? ease(14.95, 15.75, t) : t < 16.2 ? 0 : 1; W.dog.position.set(lerp(-2.62, -2.86, k), 0, 0.08); W.dog.scale.setScalar(t > 30.5 ? 1 : 1); if (t > 30.5) { W.dog.position.set(-2.72, 0, 1.45); } }
  const sp = t >= 20.4 && t < 46.9; [...O.spk, O.sub].forEach((s, i) => { const k = smooth(20.4 + 0.22 * i, 20.56 + 0.22 * i, t); s.visible = sp && k > 0; const bt = t > 21.3 && t < 31 ? 0.025 * Math.abs(Math.sin(t * 11)) : 0; s.scale.setScalar(Math.max(0.01, k * (1 + 0.2 * Math.sin(PI * k)) + bt)); s.cones?.forEach((c) => { c.position.z = 0.2 + (bt ? 0.025 * Math.sin(t * 60) : 0); }); });
  O.ps5.visible = t < 46; W.remote.visible = nm === 'tv';
  O.ward.open(nm === 'closet' ? easeInOut(smooth(47.65, 48.05, t)) : t > 48.4 ? 1 : 0);
  // ---- the bear
  W.zipY = lerp(1.62, 0.55, smooth(27.2, 28.1, t)); const open = t < 28.2 ? 0 : t < 29 ? easeOut(smooth(28.2, 28.36, t)) : t < 30.02 ? 1 : t < 30.14 ? 1 - smooth(30.02, 30.14, t) : 0; const rip = t >= 41.6 ? 1 : 0;
  W.bear.set({ open, rip, zipY: t < 28.2 ? W.zipY : 1.62, eyes: nm === 'eyes' ? smooth(32.22, 32.4, t) : nm === 'eyes2' ? 1 : 0, look: nm === 'eyes2' ? [0, 0.02] : [0.032 * Math.sin((t - 32.4) * 5.5), 0], lid: nm === 'eyes2' ? 0.42 : (t > 32.95 && t < 33.05 ? 1 : 0.15) });
  { const h = W.bear.headG, d = t - 41.6; h.position.set(0, 1.78, 0.04); h.rotation.set(0, 0, 0); W.bear.bow.position.set(0, 1.74, 0.6); if (d > 0) { if (d < 0.46) { h.position.set(0.5 * d, 1.78 + 6.0 * d - 6 * d * d, 0.04 - 1.4 * d); h.rotation.set(-3.0 * d, 1 * d, -0.8 * d); } else { h.visible = false; } } h.visible = !(d >= 0.46); W.bear.bow.visible = d <= 0; }
  { const j = nm === 'rip' && t < 41.6 ? 0.012 * Math.sin(t * 60) : nm === 'bear' && t > 28.2 ? 0.03 * Math.exp(-(t - 28.2) * 7) : 0; W.bear.rotation.z = j; }
  // cotton
  W.fluff.forEach((f, i) => { const src = t < 35 ? 28.2 : 41.6, d = t - src - 0.12 * hash(i * 5); f.visible = (nm === 'bear' || nm === 'rip') && d > 0 && d < 1.6; if (!f.visible) return; const a = (hash(i) - 0.5) * 2.8, v = 1 + 2.4 * hash(i * 3), e = 1 - Math.exp(-d * 2.2), p = bw(Math.sin(a) * v * e * 0.8, (src > 35 ? 1.5 : 1.1) + (1.2 * hash(i * 7) + 0.3) * e - 0.9 * d * d, 0.85 + Math.cos(a) * v * e * 0.55); f.position.copy(p).multiplyScalar(1 / S); const s = (0.05 + 0.07 * hash(i * 9)) * smooth(0, 0.08, d); f.scale.set(s * 1.2, s, s); f.position.y = Math.max(0.05, f.position.y); });
  const E = cast(t, nm);
  if (nm === 'tv') { W.remote.position.copy(handOf(W.you, R_(W.you))); W.remote.rotation.y = W.you.root.rotation.y; }
  // ---- perfume, the cloud
  const per = (t > 34.9 && t < 36.5) && nm === 'perfume' ? smooth(34.95, 35.6, t) : 0; W.ribbons.forEach((r, i) => { r.visible = per > 0.02; if (!r.visible) return; const a = bw(0, 1.35, 0.85), b0 = headP(W.bro).add(M(0.24, -0.05, 0)), pts = []; for (let k = 0; k <= 24; k++) { const u = k / 24 * per, p = a.clone().lerp(b0, u), w = Math.sin(PI * u) * 0.16 * S; p.y += w * Math.sin(u * 9 - t * 5 + i * 1.3) + 0.15 * S * Math.sin(PI * u); p.z += w * Math.cos(u * 8 - t * 4 + i * 2); pts.push(p); } r.geometry.dispose(); r.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.011 * S, 6); });
  { const d = t - 37.5, g = W.gas; g.visible = d > 0 && t < 39.87 && (nm === 'fart' || nm === 'cloud'); if (g.visible) { for (let i = 0; i < g.count; i++) { const t0 = 0.6 * hash(i * 1.9), e = Math.max(0, d - t0 * 0.6), k = 1 - Math.exp(-e * 1.7), x = lerp(0.95, (nm === 'fart' ? 1.0 : -0.6) + 3.0 * (hash(i * 3) - 0.5), k), y = lerp(0.65, 0.35 + 2.0 * hash(i * 5), k) + 0.06 * Math.sin(t * 2 + i), z = lerp(-0.95, -1.15 + 1.3 * (hash(i * 7) - 0.6), k); const s = (0.1 + 0.3 * hash(i * 11)) * smooth(0, 0.35, e) + 1e-4; g.put(i, x, y, z, s, t * 0.6); } g.instanceMatrix.needsUpdate = true; } }
  W.scene.updateMatrixWorld(true); W.cloudsM.u.uT.value = t;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  ctx.sky.mesh.position.copy(sh.pos); W.cloudsM.position.copy(sh.pos);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), d = 5 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, d).addScaledVector(rt, d * 0.9).add(v3(0, d * 0.8, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); W.rimP.intensity = out ? 0.5 : 0.8; }
  let shake = 0, afx = {}; const warm = 'rgba(255,240,214,0.5)';
  if (nm === 'fall' && t > 6.3 && t < 6.5) shake = 0.6; if (nm === 'fart' && t > 37.45 && t < 37.85) shake = 0.8; if (nm === 'rip' && t > 41.58) shake = 0.6; if (nm === 'run') afx = { streak: 0.35, angle: 0, streakColor: warm }; if (nm === 'fart' && t > 37.45 && t < 37.75) afx = { focus: 0.6, cx: 0.6, cy: 0.5 }; if (nm === 'rip' && t > 41.6 && t < 41.8) afx = { focus: 0.7, cx: 0.55, cy: 0.4 };
  W.fxA.set(t, afx);
  { const ip = W.impact; K.resetImpactPostUniforms(ip); if (ip.uniforms.uChroma) ip.uniforms.uChroma.value = 0; for (const [t0, p] of [[6.3, M(-0.72, GY, -3.5)], [37.48, M(0.9, 0.7, -0.9)], [41.6, bw(0, 1.6, 0.5)]]) { const k = (t - t0) / 0.5; if (k > 0 && k < 1) { ip.uniforms.uShockwaveProgress.value = k; ip.uniforms.uShockwaveStrength.value = 0.3 * (1 - k); K.setImpactTargetWorldPos(ip, p, ctx.camera); } } }
  frame(ctx, t, sh, { steady: true, shake, shadowSpan: 34, captionsOff: ctx.dur - 0.02 });
  // ---- the 2D layer
  const ov = W.ov, g = ov.g; ov.clear(); if (Q.get('noov')) return nm;
  const prw = (v) => { const p = v.clone().project(ctx.camera); return [(p.x * 0.5 + 0.5) * 1080, (-p.y * 0.5 + 0.5) * 1920]; };
  const img = (n, x, y, s) => { const im = W.emo[n]; if (im) g.drawImage(im, x - s / 2, y - s / 2, s, s); };
  for (const [n, c, a, b] of E) if (t >= a && t < b && c.root.visible) { const k = smooth(a, a + 0.14, t), s = 150 * (k + 0.25 * Math.sin(PI * k)) * (1 - smooth(b - 0.07, b, t) * 0.9), [x, y] = prw(headP(c, 0.46)); img(n, clamp(x + (n === 'ear' ? -60 : n === 'smirk' && c === W.bro ? -110 : 70), 110, 970), clamp(y - 30 + 6 * Math.sin(t * 8), 210, 1500), s); }
  const bursts = (x, y, r0, r1, k, n = 9, a0 = 0, a1 = 6.283, col = '#fff8ea') => { if (k <= 0 || k >= 1) return; g.lineCap = 'round'; for (const [cc, w] of [['rgba(60,24,0,.55)', 17], [col, 10]]) { g.strokeStyle = cc; g.lineWidth = w; for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n, q = lerp(r0, r1, easeOut(k)), e = lerp(r0, r1, smooth(0.3, 1, k)); g.beginPath(); g.moveTo(x + Math.cos(a) * e, y + Math.sin(a) * e); g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.stroke(); } } };
  if (nm === 'fall') { const [x, y] = prw(M(-0.72, GY + 0.15, -3.5)); bursts(x, y, 70, 210, (t - 6.3) / 0.35, 12); }
  if (nm === 'wake') { const [x, y] = prw(headP(W.bro)); bursts(x, y - 40, 170, 290, (t - 6.85) / 0.5, 7, PI * 1.05, PI * 1.95 + 0.4); }
  if (nm === 'react') ov.text('!', 800, 560, 190 * smooth(14.36, 14.46, t) + 1, '#ff3a1e', '#fff6ea', 18);
  if (nm === 'seal' && t > 15.55) { const k = smooth(15.55, 15.7, t), [x, y] = prw(M(-2.85, 0.25, 0.4)); g.strokeStyle = '#fff6ea'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, lerp(y, 420, k)); g.stroke(); ov.text('DOG DRAFT STOPPER', clamp(x, 420, 660), 370, 66 * k + 1, '#ffc93c', '#3a1a00', 14); }
  if (nm === 'bear' && t > 28.2) { const [x, y] = prw(bw(0, 1.1, 0.9)); bursts(x, y, 90, 330, (t - 28.2) / 0.35, 12); }
  if (nm === 'found') { const [x, y] = prw(headP(W.gf)); bursts(x, y, 200, 330, (t - 42.95) / 0.4, 10); }
  if (nm === 'tv') for (let i = 0; i < 3; i++) { const s = [...W.O.spk, W.O.sub][i], [x, y] = prw(s.getWorldPosition(v3()).add(M(0, 0.6, 0))); bursts(x, y, 80, 190, (t - 20.42 - 0.22 * i) / 0.3, 9); }
  if (nm === 'end') { const [x, y] = prw(headP(W.bro)); bursts(x, y, 150, 260, (t - 50.12) / 0.4, 9, PI, 2 * PI); }
  if (nm === 'music' || nm === 'ears') for (let i = 0; i < 9; i++) { const u = ((t * 0.75) + i / 9) % 1, s = [W.O.spk[0], W.O.spk[1]][i % 2], o = nm === 'ears' ? M(3.3, 0.9, 0.2 + 0.25 * (i % 3)) : s.getWorldPosition(v3()).add(M(0, 0.9, 0.2)), [x, y] = prw(o.add(nm === 'ears' ? M(0.8 * u, 0.9 * u, 0) : M((i % 2 ? 0.6 : -0.6) * u + 0.15 * Math.sin(t * 4 + i), 1.1 * u, 0.5 * u))); ov.note(x, y, Math.sin(u * PI), 1.3); }
  if (nm === 'eyes2') { img('sob', 540, 520, 200 * smooth(39.9, 40.05, t)); for (const s of [-1, 1]) { const u = ((t - 39.87) * 2.2) % 1, [x, y] = prw(bw(s * 0.28, 2.3 - 0.3 * u, 0.6)); g.fillStyle = 'rgba(120,200,255,.95)'; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y - 80); g.quadraticCurveTo(x + 78, y + 40, x, y + 54); g.quadraticCurveTo(x - 78, y + 40, x, y - 80); g.fill(); g.stroke(); } }
  return nm;
}

// the avatar's clothes, repainted pixel by pixel: fn(r, g, b) -> [r, g, b] or null
function repaint(c, re, fn) {
  c.root.traverse((o) => { if (!o.isMesh || !o.material?.map?.image) return; if (!re.test(o.material.name || '')) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = fn(a[i], a[i + 1], a[i + 2]); if (q) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } } g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.flipY = o.material.map.flipY; t.wrapS = o.material.map.wrapS; t.wrapT = o.material.map.wrapT; t.anisotropy = 8; o.material = o.material.clone(); o.material.map = t; o.material.needsUpdate = true; });
}

export async function setup() {
  const AV = { you: 'farm_jake_blue', gf: 'farm_lily_pink', bro: 'farm_red_kid', mom: 'farm_ep33_girl', girl: 'farm_lily' };
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.1; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '82px', top: '1290px', webkitTextStroke: '14px #000', textShadow: '0 6px 0 rgba(0,0,0,0.5)' }); ctx.capFade = false;
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #74f06a; } #cap .pink { color: #ff86cf; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'shocked', 'terrified', 'nervous', 'focused', 'happy', 'smug', 'smirk', 'suspicious', 'skeptic', 'angry', 'fury', 'pain', 'dizzy', 'cry', 'laugh', 'grin', 'scream', 'sleepy', 'lookleft', 'blink', 'sad']);
  await loadPF(['grass-tuft-62e90c', 'broadleaf-oak-997c22', 'oak-tree-50ee7c', 'wildflower-68d3a1', 'two-story-house-40f6dc', 'berry-bush-ee4812', 'wooden-fence-section-d72055', 'flower-bed-708e73', 'mailbox-8e36e8']);
  const img = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = u; }); W.emo = {}; await Promise.all('shush grimace brow cool eyes flushed ear joy star huff rage think heart sick gag sob smirk wave zany'.split(' ').map(async (n) => { W.emo[n] = await img(`/web/assets/emoji939/${n}.png`); }));
  const eggs = await Promise.all(['llamacorn', 'roblox_song'].map(async (n) => { const t = await new THREE.TextureLoader().loadAsync(`/web/assets/eggs/${n}.jpg`); t.colorSpace = THREE.SRGBColorSpace; return t; }));
  U.skinGlow = 0.1; W.all = [];
  const KS = { you: 1.1, gf: 1.04, bro: 0.8, mom: 1.18, girl: 0.74 };
  for (const [k, av] of Object.entries(AV)) {
    const c = makeCharacter({ avatar: av, alti: true, skin: '#f0c8a0', caustic: false, scale: 1 }); scene.add(c.root); c.K = 1; W[k] = c; W.all.push(c);
    c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    const names = new Set(); c.root.traverse((o) => o.isMesh && names.add(o.material.name)); if (k === 'you') console.warn('mats', [...names].join(' '));
    jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
    const bb = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && /(^|_)head$/i.test(o.material.name || '')) hb.expandByObject(o); }); if (hb.isEmpty()) hb.setFromObject(c.head); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3())); console.warn(k, 'x', ((bb.max.x - bb.min.x) / S).toFixed(2), 'y', (bb.min.y / S).toFixed(2), (bb.max.y / S).toFixed(2), 'hip', (c.hipY / S).toFixed(2), JSON.stringify(Object.fromEntries(Object.entries(c.J).map(([a, x]) => [a, +(x / S).toFixed(2)]))), 'sides', sx.join()); c.K = KS[k];
  }
  // clothes: a teal hoodie, mom's teal top, the little girl's purple dress, bro's dungarees
  const any = /torso|arm|hand|leg/i;
  repaint(W.you, any, (r, g, b) => (b > 100 && b > r * 1.5 && b > g * 1.15 ? [r * 0.25, b * 0.72, b * 0.74] : null));
  repaint(W.mom, /torso|arm/i, (r, g, b) => (Math.min(r, g, b) > 110 && Math.max(r, g, b) - Math.min(r, g, b) < 38 ? [r * 0.16, g * 0.72, b * 0.66] : null));
  repaint(W.mom, /hand/i, (r, g, b) => (Math.max(r, g, b) - Math.min(r, g, b) < 45 ? [236, 190, 148] : null));
  repaint(W.you, /leg/i, (r, g, b) => (Math.max(r, g, b) < 120 ? [r * 1.3 + 12, g * 1.5 + 26, b * 1.9 + 46] : null));
  repaint(W.girl, /torso|arm|upperleg/i, (r, g, b) => (b >= r - 6 && r < 130 ? [70 + r * 0.9, 30 + g * 0.5, 150 + b * 0.7] : null));
  { const c = W.bro, dn = FX.std('#2b5fb8', { roughness: 0.85 }), k = 1; rs(c); c.root.scale.setScalar(1); c.root.updateMatrixWorld(true); const tb = new THREE.Box3(); c.torso.children.filter((o) => o.isMesh).forEach((o) => tb.expandByObject(o)); const lo = c.torso.worldToLocal(tb.min.clone()), hi = c.torso.worldToLocal(tb.max.clone()), w = hi.x - lo.x, h = hi.y - lo.y, cx = (lo.x + hi.x) / 2; console.warn('torso', w / S, h / S, lo.y / S, hi.z / S, lo.z / S);
    FX.rbox(w * 0.62, h * 0.5, 0.06, 0.03, dn, cx, lo.y + h * 0.36, hi.z + 0.02, c.torso); FX.rbox(w * 1.03, h * 0.2, hi.z - lo.z + 0.08, 0.05, dn, cx, lo.y + h * 0.1, (hi.z + lo.z) / 2, c.torso); FX.rbox(w * 0.3, h * 0.18, 0.03, 0.015, FX.std('#3f78d4'), cx, lo.y + h * 0.42, hi.z + 0.055, c.torso); FX.rbox(w * 0.4, h * 0.3, 0.06, 0.03, dn, cx, lo.y + h * 0.28, lo.z - 0.02, c.torso);
    for (const s of [-1, 1]) { FX.rbox(w * 0.1, h * 0.46, 0.05, 0.02, dn, cx + s * w * 0.25, hi.y - h * 0.2, hi.z + 0.02, c.torso); FX.rbox(w * 0.1, h * 0.6, 0.05, 0.02, dn, cx + s * w * 0.17, hi.y - h * 0.28, lo.z - 0.02, c.torso); FX.cyl(0.06, 0.06, 0.03, FX.std('#f0b830', { metalness: 0.8, roughness: 0.3 }), cx + s * w * 0.25, lo.y + h * 0.55, hi.z + 0.06, c.torso, 16).rotation.x = PI / 2; }
    repaint(c, /leg/i, (r, g, b) => (b > 60 && b >= r ? [r * 0.2, g * 0.4, b * 0.8] : null)); }
  // ---- the world
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R); W.O = RM.house(R, { eggs }); RM.kitchen(R);
  FX.box(0.1, 8, 16, FX.std('#f3dca8', { roughness: 0.95 }), -6.9, -0.4, 4, R); FX.box(4.2, 0.1, 8, FX.std('#c98a4a', { roughness: 0.6 }), -5, -2.9, 8, R);
  FX.box(1.7, 8, 0.1, FX.std('#f3dca8', { roughness: 0.95 }), -6.05, 0, -2.55, R);
  W.bear = RM.bear(); W.bear.position.copy(BEAR); W.bear.rotation.y = BY; W.bear.scale.setScalar(BS); R.add(W.bear);
  W.pots = ['#ff6ab4', '#ffb01e'].map((c) => { const p = RM.pot(c); R.add(p); return p; }); W.pots[1].position.set(-2.22, 0.94, -2.92);
  W.potY = (t) => (t < 5.35 ? 0.94 : Math.max(GY, 0.94 - 4.75 * (t - 5.35) ** 2)); W.potAt = (t) => M(-1.0 + 0.28 * smooth(5.15, 5.55, t), W.potY(t), -2.92 - 0.3 * smooth(4.95, 5.35, t) - 0.35 * Math.max(0, t - 5.35));
  W.shards = Array.from({ length: 34 }, (_, i) => FX.mesh(new THREE.TetrahedronGeometry(0.04 + 0.06 * hash(i)), FX.std(['#d8641e', '#c2551a', '#3d2413', '#3fa52c', '#ff6ab4'][i % 5], { roughness: 0.8 }), 0, 0, 0, R));
  W.lad = RM.ladder(4.49, 0.3); W.lad.position.copy(LAD.b).multiplyScalar(1 / S); W.lad.rotation.x = Math.atan2(0.96, 4.38); R.add(W.lad); W.soft = RM.softLadder(14, 0.3); W.soft.position.copy(SOFT).multiplyScalar(1 / S); R.add(W.soft);
  W.flat = RM.softLadder(8, 0.3); { const q = new THREE.Group(); q.position.set(-1.3, 0.09, -0.35); q.rotation.set(-PI / 2, 0, -PI / 2, 'XYZ'); q.add(W.flat); R.add(q); }
  W.dog = RM.stopper(); R.add(W.dog); W.ps = RM.ps5(); W.ps.scale.setScalar(S * 0.85); scene.add(W.ps); W.remote = FX.rbox(0.05, 0.03, 0.18, 0.01, FX.std('#1a1a20'), 0, 0, 0, scene); W.remote.scale.setScalar(S);
  W.fluff = Array.from({ length: 46 }, () => { const f = FX.mesh(new THREE.IcosahedronGeometry(1, 3), FX.std('#fffaf0', { roughness: 1, emissive: '#fff0dc', emissiveIntensity: 0.12 }), 0, 0, 0, R); f.visible = false; return f; });
  W.ribbons = [0, 1, 2, 3, 4].map(() => { const r = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#ff9ad8', transparent: true, opacity: 0.85, toneMapped: false })); r.frustumCulled = false; r.userData.noAO = true; scene.add(r); return r; });
  { const n = 70, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 4), new THREE.MeshStandardMaterial({ color: '#8ee028', emissive: '#5aa80a', emissiveIntensity: 0.25, roughness: 1, transparent: true, opacity: 0.8 }), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(); im.frustumCulled = false; im.castShadow = false; im.userData.noAO = true; for (let i = 0; i < n; i++) im.setColorAt(i, col.setHSL(0.24 + 0.05 * hash(i), 0.9, 0.55 + 0.25 * hash(i * 3))); im.put = (i, x, y, z, s) => { m4.compose(v3(x, y, z), q, v3(s, s * 0.9, s)); im.setMatrixAt(i, m4); }; R.add(im); W.gas = im; }
  // ---- the street: the lawn, trees, a house across the road, hedges, a fence
  const gt = TR.grassTex(7); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(170, 170); const lawn = new THREE.Mesh(new THREE.PlaneGeometry(440, 440), new THREE.MeshStandardMaterial({ map: gt, color: '#e0d8a8', roughness: 0.95 })); lawn.rotation.x = -PI / 2; lawn.position.y = GY; lawn.receiveShadow = true; R.add(lawn);
  const gy = GY * S, inGarden = (x, z) => !(x > -4.6 && x < 1.8 && z > -5.5);
  pfMany('grass-tuft-62e90c', Array.from({ length: 1500 }, (_, i) => ({ x: -12 + 22 * hash(i * 1.91), z: -2.95 - 14 * hash(i * 2.73), i })).filter((p) => inGarden(p.x, p.z)).map((p) => ({ x: p.x * S, y: gy, z: p.z * S, ry: hash(p.i) * 6, s: 0.35 + 0.4 * hash(p.i + 28) })), scene).traverse((o) => { if (o.isInstancedMesh) o.material = new THREE.MeshStandardMaterial({ color: '#6fa02c', roughness: 0.85 }); });
  pfMany('wildflower-68d3a1', Array.from({ length: 90 }, (_, i) => ({ x: -10 + 18 * hash(i * 3.3), z: -3.1 - 10 * hash(i * 4.1), i })).filter((p) => inGarden(p.x, p.z)).map((p) => ({ x: p.x * S, y: gy, z: p.z * S, ry: hash(p.i) * 6, s: 1 })), scene);
  pfMany('berry-bush-ee4812', [-4.9, -5.8, 1.9, 2.9, 3.9].map((x, i) => ({ x: x * S, y: gy, z: -3.4 * S, ry: i, s: 0.7 })), scene);
  const trees = []; for (let i = 0; i < 46; i++) { const x = -60 + 120 * hash(i * 1.7), z = -13 - 60 * hash(i * 2.9); if (Math.abs(x + 1) < 6 && z > -36) continue; trees.push({ x: x * S, y: gy, z: z * S, ry: i, s: 0.8 + 0.5 * hash(i) }); } pfMany('broadleaf-oak-997c22', trees.filter((_, i) => i % 2), scene); pfMany('oak-tree-50ee7c', trees.filter((_, i) => !(i % 2)), scene);
  for (const [x, z, r] of [[-3, -25, 0], [12, -27, 0.1], [-19, -26, -0.1]]) { const h = pf('two-story-house-40f6dc', { x: x * S, y: gy, z: z * S, ry: r, s: 1.1 }); scene.add(h); } pfMany('wooden-fence-section-d72055', Array.from({ length: 16 }, (_, i) => ({ x: (-17 + i * 2) * S, y: gy, z: -11 * S })), scene);
  W.cloudsM = FX.clouds(scene);
  for (const [x, y, z, i] of [[0.2, 2.6, 0.8, 8], [5.4, 2.6, 0.8, 8], [21, 2.6, 0.8, 8], [-4.2, 2.6, 1, 6]]) { const l = new THREE.PointLight('#ffbe78', i * qn('pl', 1.6), 7 * S, 1.3); l.position.copy(M(x, y, z)); scene.add(l); }
  W.rimP = new THREE.DirectionalLight('#ffc98e', 0); scene.add(W.rimP, W.rimP.target);
  W.ov = FX.overlay(); W.fxA = installActionFX(ctx); W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots(); window.__ep939 = { W, THREE, ctx };
  return expose(ctx, renderAt, 42.5, {});
}
