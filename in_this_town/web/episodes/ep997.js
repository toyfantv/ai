// ep997 "The Soldier Inside the Crocodile": a shot-for-shot remake of YouTube 9gRBglSRFPQ (The Gmod Player, 17.6 s, 9:16) on its
// ORIGINAL audio, in warm golden-hour light. A soldier presses a glass eye into a fake crocodile and paints its hide; it lies on
// a bank among real ones; a hole in its side shows him crawling up inside with an M3; days later a raft drifts by; the crocodile
// slides out, opens its mouth and fires. Sets (metres): 'camp' at x 0, 'river' at x 400 (water y 0; the near bank +z, the far bank -z).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import { planeMirror, riverWater } from '../engine/cryingriver.js';
import * as K from '../engine/vfxkit/index.js';
import * as T7 from '../engine/toaster769.js';
import * as TR from '../engine/tree927.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as C9 from '../engine/croc997.js';
const { S, M, hash } = T7;
let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep997', qn = (k, d) => +(Q.get(k) ?? d), AVS = 1, AVID = 'farm_ep34_soldier_a', CK = C9.K;
const ORG = { camp: [0, 0], river: [400, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z), F = (x, y, z) => L('camp', x, y, z), Rv = (x, y, z) => L('river', x, y, z);
// ---- helpers
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(AVS); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY ?? 2; c.hips.position.z = 0; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
// two-bone IK: limb pivot -> target (world), the bend toward `pole`
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  c.root.updateMatrixWorld(true);
  const sc = c.root.scale.x, A = a * sc, B = b * sc, S0 = pivot.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A - B) + 0.02 * sc, A + B - 0.004 * sc);
  const al = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), phi = Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = pivot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) pivot.quaternion.copy(ql); else pivot.quaternion.slerp(ql, k);
  joint.rotation.x = lerp(joint.rotation.x, -phi, k);
}
const arm = (c, sd, T0, pole = v3(0, -1, 0.4), k = 1) => ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, T0, pole, k);
const leg = (c, sd, T0, pole, k = 1) => ik(c, c.legs[sd], c.knee[sd], c.J.thigh, c.J.shin, T0, pole, k);
const handOf = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.95, 0)); };
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw));
const rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));      // the character's own right (+x when facing +z is its left: Roblox faces +z)
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
// place: feet on the point p (metres, world via F/Sh), facing yaw
function place(c, p, yaw = 0, o = {}) { c.root.position.copy(p); c.root.rotation.y = yaw; if (o.pitch) c.root.rotation.x = o.pitch; if (o.roll) c.root.rotation.z = o.roll; c.root.updateMatrixWorld(true); }
function walkLegs(c, t, sp = 7.5, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * 0.7 * amp * 1.6; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * 0.7 * amp * 1.6; c.hips.position.y = c.hipY + Math.abs(Math.cos(t * sp)) * 0.08; return p; }
function swingArms(c, p, amp = 0.5) { c.arms[0].rotation.x = -p * amp; c.arms[1].rotation.x = p * amp; c.elbow[0].rotation.x = -0.3; c.elbow[1].rotation.x = -0.3; }
// sit on a seat at world height y (metres) with feet on the floor at fy, knees forward
function sitPose(c, seat, yaw, floorY) {
  const H = c.hipY * AVS / S;                         // hip height, metres
  place(c, seat.clone().add(M(0, -(H - c.seatDrop), 0)), yaw);
  const f = fwd(yaw); const sd = rgt(yaw);
  for (const i of [0, 1]) { const side = i === c.leftSide ? -1 : 1; const foot = seat.clone().add(f.clone().multiplyScalar(0.48 * S)).add(sd.clone().multiplyScalar(side * 0.16 * S)); foot.y = M(0, floorY + c.ankleH, 0).y; leg(c, i, foot, f.clone()); }
}
// kneel on one knee or both, facing yaw at ground y
function kneelPose(c, p, yaw, gy, o = {}) {
  const f = fwd(yaw), sd = rgt(yaw), H = (o.hipH ?? 0.62);
  place(c, p.clone().setY(M(0, gy + H, 0).y - c.hipY * AVS), yaw);
  c.torso.rotation.x = o.lean ?? 0.25;
  for (const i of [0, 1]) { const side = i === c.leftSide ? -1 : 1; const up = o.one && i === c.rightSide;
    const foot = p.clone().add(sd.clone().multiplyScalar(side * 0.15 * S)).add(f.clone().multiplyScalar((up ? 0.45 : -0.42) * S)); foot.y = M(0, gy + (up ? c.ankleH : 0.08), 0).y;
    leg(c, i, foot, up ? f.clone() : f.clone().add(v3(0, -1.2, 0))); }
}

// ---- light: warm golden hour (an amber key, a dim cooler fill), vivid and clear
const BASE = { ...DAY, ...P({ top: '#2f8fe0', horizon: '#ffe0b0', haze: '#ffdcae', sunColor: '#ffcd94', hemiSky: '#e0e4ea', hemiGround: '#6a6238' }),
  sunDir: v3(-0.55, 0.6, 0.6), sunI: qn('sun', 3.5), hemiI: qn('hemi', 1.05), amb: 0.1, envI: 0.45, bounce: 0.3, exposure: qn('ex', 1.22), sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.14), contrast: qn('con', 1.08), clarity: qn('cla', 0.35), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENVS = { camp: { ...BASE, sunDir: v3(0.3, 0.65, 0.7) }, campB: { ...BASE, sunDir: v3(0.7, 0.6, -0.5) }, bank: { ...BASE, sunDir: v3(0.6, 0.6, -0.65) }, far: { ...BASE, sunDir: v3(-0.65, 0.55, 0.6) } };
// ---- the ground heights (metres)
const gC = (x, z) => 0.42 * Math.exp(-((x * x) / 0.9 + (z + 1.75) ** 2 / 0.55)) + smooth(2.6, 9, -z) * (1.6 + 0.5 * Math.sin(x * 0.5)) + smooth(3, 8, Math.abs(x)) * 0.5 * (1 + Math.sin(x * 0.8 + z * 0.6)) + 0.03 * Math.sin(x * 3.1) * Math.sin(z * 2.7);
const gR = (x, z) => {
  const s = z + 0.25 * Math.sin(x * 0.7) + 0.15 * Math.sin(x * 1.9), fs = -z + 0.5 * Math.sin(x * 0.4);
  const near = -0.8 + 1.02 * smooth(-3.2, 0.2, s) + 0.5 * smooth(2.5, 8, z) + 2.5 * smooth(9, 26, z), far = -0.8 + 1.15 * smooth(18.5, 22, fs) + 2.5 * smooth(24, 40, fs);
  return Math.max(near, far) + 0.05 * Math.sin(x * 2.3 + z) * Math.sin(z * 2.9 - x) * smooth(-1.5, 0, z);
};
const BANK = { x: 0, z: 0.95 }, AMB = { x: 10, z: 0.5 }, RZ = -11;
const T = { cut2: 1.23, cut3: 4.87, cut4: 6.4, open: 8.15, head: 10.15, shut: 10.95, cut5: 11.55, rise: 13.72, fire: 15.0, hitA: 15.12, hitB: 15.42, stop: 15.86, pan: 16.75 };
const SHOTS_F = []; for (let t = T.fire; t < T.stop; t += 0.105) SHOTS_F.push(t);
const holeAt = (t) => ({ z: lerp(-3.5, 9.2, ease(8.75, T.head, t)), y: 5.95, k: smooth(8.35, 8.75, t) * (1 - smooth(T.shut, 11.35, t)) });
const raftX = (t) => lerp(AMB.x - 1.3, AMB.x - 0.15, easeOut(clamp((t - 11.4) / 3.2))) + 0.015 * (t - 11.4);
const CAMB = { tip: v3(-0.36, 0, -2.9), fwd: v3(0.4, 0, -0.917) };

function crocPose(t) {   // the fake one: where it is and what its jaw does
  const c = W.fake;
  if (t < T.cut3) { c.position.copy(F(0, 0, 0)); c.rotation.set(0, Math.PI / 2, 0); c.pose({ jaw: t < T.cut2 ? 0.12 : -0.12, head: t < T.cut2 ? 0.1 : 0 }); }
  else if (t < T.cut5) { c.position.copy(Rv(BANK.x, 0.16, BANK.z)); c.rotation.set(0, Math.PI / 2, 0); const o = ease(10.45, 11.1, t); c.pose({ jaw: lerp(-0.2, 0.12, o), head: lerp(0, 0.26, o) }); }
  else {
    const k = easeOut(smooth(T.rise, 14.75, t)), o = ease(14.72, 14.98, t), rec = t > T.fire && t < T.stop ? 0.02 * Math.sin((t - T.fire) * 60) : 0;
    const root = v3(AMB.x, 0, AMB.z).add(CAMB.tip).addScaledVector(CAMB.fwd, -24.7 * CK - 2.9 * (1 - k)); root.x += 0.3 * Math.sin(Math.PI * k);
    c.position.copy(Rv(root.x, lerp(-0.25, 0.02, k), root.z)); c.rotation.set(0, Math.atan2(CAMB.fwd.x, CAMB.fwd.z), 0.06 * Math.sin(t * 9) * (1 - k));
    c.pose({ jaw: lerp(-0.2, 0.16, o) + rec, head: lerp(0, 0.3, o) + rec, sway: 0.25 * (1 - k), ph: t * 7 });
  }
  const h = holeAt(t); c.U.uHole.value.set(h.z, h.y, 4.7 * h.k, 3.7 * h.k); c.U.uPaintOn.value = t < T.cut3 ? 1 : 0; c.U.uPaint.value = smooth(1.3, 4.1, t) * 0.8;
  // the glass eye: carried in, in its socket from 0.8 on
  const e = W.eye, so = c.at(1.5, 9.1, 14.7, 0.98), out = v3(1, 0.28, 0.1).applyQuaternion(c.getWorldQuaternion(new THREE.Quaternion())).normalize();
  const k = t < T.cut3 ? easeInOut(smooth(0.0, 0.8, t)) : 1;
  e.position.copy(so).addScaledVector(out, 0.45 * (1 - k) * S).add(M(0.05 * (1 - k), 0.14 * (1 - k), 0)); e.position.addScaledVector(out, -0.012 * S * k); e.lookAt(e.position.clone().add(out.clone().addScaledVector(v3(1, 0.1, 0), t < T.cut3 ? 0.9 : 0.25))); if (t < 0.8) e.rotateZ(2 * (0.8 - t)); W.eyeOut = out;
  W.hand.visible = t < T.cut2; if (W.hand.visible) { const d = v3(-0.42, 0.62, -0.66).normalize(), b = easeIn(smooth(0.84, 1.23, t)); W.hand.position.copy(e.position).addScaledVector(d, 0.75 * b * S).addScaledVector(out, 0.1 * smooth(0.8, 0.95, t) * S); W.hand.up.set(0, 1, 0); W.hand.lookAt(W.hand.position.clone().add(d)); W.hand.rotateZ(-0.5); W.hand.position.y += 0.06 * S * smooth(0.3, 0.75, t); }
}

// a hand holding a ball of radius r (metres) between finger and thumb; the ball's centre at the origin, the arm along +z
function handProp(r) {
  const g = new THREE.Group(), sk = new THREE.MeshStandardMaterial({ color: '#f0c096', roughness: 0.6 }), cl = new THREE.MeshStandardMaterial({ color: '#6d7540', roughness: 0.9 }), a = r + 0.016;
  const cap = (p, q, w, m = sk) => { const A = M(...p), B = M(...q), d = B.clone().sub(A), o = new THREE.Mesh(new THREE.CapsuleGeometry(w * S, d.length(), 8, 18), m); o.position.copy(A).lerp(B, 0.5); o.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); o.castShadow = o.receiveShadow = true; g.add(o); };
  cap([0, a, 0.0], [0, a + 0.035, 0.07], 0.018); cap([0, a + 0.035, 0.07], [0, 0.06, 0.17], 0.021);
  cap([0, -a, 0.01], [0, -a - 0.005, 0.075], 0.021); cap([0, -a - 0.005, 0.075], [0, 0.0, 0.17], 0.026);
  for (const x of [-1, 1, 2]) { const y = 0.03 * (2 - Math.abs(x)); cap([x * 0.04, a + y, 0.05], [x * 0.036, a + 0.03 + y * 0.5, 0.11], 0.018); cap([x * 0.036, a + 0.03 + y * 0.5, 0.11], [x * 0.03, 0.055, 0.19], 0.021); }
  cap([-0.02, 0.04, 0.19], [0.03, 0.035, 0.22], 0.052); cap([0.0, 0.03, 0.22], [0, 0.04, 0.5], 0.042); cap([0, 0.04, 0.42], [0, 0.06, 1.6], 0.085, cl); cap([0, 0.04, 0.405], [0, 0.04, 0.43], 0.093, cl);
  return g;
}
function shots() {
  const X = []; const add = (name, t0, set, env, f) => X.push({ name, t0: () => t0, t1: () => 0, set, env, f });
  add('eye', 0, 'camp', 'campB', (u, t) => { const k = ease(0.0, 0.75, t); return { pos: F(lerp(3.3, 2.65, k), lerp(1.45, 1.2, k), lerp(-1.5, -1.12, k)), look: F(lerp(1.45, 1.42, k), lerp(0.86, 0.87, k), lerp(-0.2, -0.22, k)), fov: 34 }; });
  add('paint', T.cut2, 'camp', 'camp', (u, t) => { const k = easeInOut(u), w = easeIn(smooth(4.6, 4.87, t)); return { pos: F(lerp(0.75, 1.15, k), 1.95, lerp(4.0, 3.5, k)), look: F(lerp(0.0, 0.1, k) + 2.2 * w, 0.98, -0.5), fov: 38 }; });
  add('crocs', T.cut3, 'river', 'far', (u, t) => { const w = 1 - easeOut(smooth(T.cut3, T.cut3 + 0.22, t)), w2 = easeIn(smooth(6.15, 6.4, t)); return { pos: Rv(-12 + 0.9 * u, 0.95, -0.8), look: Rv(-12.1 + 1.1 * u - 3.0 * w + 4 * w2, 0.6, -10), fov: 46 }; });
  add('bank', T.cut4, 'river', 'bank', (u, t) => {
    const w = 1 - easeOut(smooth(T.cut4, T.cut4 + 0.25, t)), p = ease(7.5, 8.75, t), h = holeAt(t), q = ease(9.2, 10.3, t), hx = h.z * CK, ww = easeIn(smooth(T.cut5 - 0.2, T.cut5, t));
    const a = { p: v3(1.3 - 0.2 * smooth(6.4, 7.6, t), 1.35, -7.6), l: v3(0.85, 0.85, 1.0), f: 40 }, b = { p: v3(hx + lerp(0.15, 0.35, q), lerp(0.95, 1.1, q), lerp(-2.6, -4.4, q)), l: v3(hx + lerp(0.0, 0.32, q), lerp(0.72, 0.78, q), 0.8), f: 38 };
    return { pos: Rv(...a.p.lerp(b.p, p).toArray()), look: Rv(...a.l.lerp(b.l, p).add(v3(-5 * w + 5 * ww, 0, 0)).toArray()), fov: lerp(a.f, b.f, p) }; });
  add('raft', T.cut5, 'river', 'far', (u, t) => {
    const w = 1 - easeOut(smooth(T.cut5, T.cut5 + 0.28, t)), k = ease(13.85, 14.8, t), p = easeIn(smooth(T.pan, 17.5, t));
    return { pos: Rv(AMB.x + lerp(-2.1, 0, k), lerp(1.45, 1.12, k), AMB.z - 0.1 * ease(11.8, 13.8, t)), look: Rv(raftX(Math.min(t, 16)) + lerp(0.05, -0.3, k) - 7 * w + 3.4 * p, 1.25 - 0.6 * w, RZ), fov: 39 }; });
  X.forEach((x, i) => { const n = X[i + 1]; x.t1 = n ? () => n.t0() : () => 99; }); return X;
}

const setGun = (g, p, dir) => { g.visible = true; g.position.copy(p); g.up.set(0, 1, 0); g.lookAt(p.clone().add(dir)); g.updateMatrixWorld(true); };
function poseHero(t) {
  const c = W.sc; rs(c); c.root.visible = true; W.helmOn.visible = true; W.gun.visible = W.brush.visible = W.thumb.visible = false; const R = c.rightSide, Lf = c.leftSide;
  if (t < T.cut2) {   // pressing the eye in
    c.root.visible = false; return;
  }
  if (t < T.cut3) {   // painting the hide; a look up; a grin and a thumbs up
    const gy = gC(0, -1.25) + 0.02; kneelPose(c, F(0.02, 0, -0.9), 0.1, gy, { hipH: 0.56, lean: lerp(0.24, 0.0, ease(3.5, 4.0, t)) });
    const done = ease(3.45, 3.95, t), pz = lerp(-6.5, 1.0, smooth(1.3, 4.1, t)) * CK, st = Math.sin(t * 9.5);
    const tip = F(pz * 0.75 + 0.02, 1.05 + 0.03 * Math.abs(Math.cos(t * 9.5)), -0.1 + 0.09 * st), h = tip.clone().add(M(-0.1, 0.16, -0.2)).lerp(F(-0.42, 1.12, -0.42), done);
    arm(c, R, h, v3(-0.35, -1, -0.5)); W.brush.visible = true; const hp = handOf(c, R); W.brush.position.copy(hp); W.brush.scale.setScalar(lerp(clamp(tip.distanceTo(hp) / (0.3 * S), 1.2, 2.2), 1.35, done));
    W.brush.quaternion.setFromUnitVectors(v3(0, 1, 0), tip.clone().sub(hp).normalize().lerp(v3(-0.1, 0.6, 0.6), done).normalize());
    arm(c, Lf, F(0.42, 1.02, -0.42).lerp(F(0.4, 1.3, -0.4), done), v3(0.3, -1, -0.4));
    if (done > 0.6) { W.thumb.visible = true; W.thumb.position.copy(handOf(c, Lf)).add(M(0, 0.1, 0.02)); W.thumb.scale.setScalar(smooth(0.6, 0.9, done)); }
    c.neck.rotation.x = lerp(-0.08, -0.2, done); c.neck.rotation.y = 0.12 * done; c.neck.rotation.z = 0.06 * done * Math.sin(t * 8); face(c, done > 0.4 ? 'grin' : 'neutral', t, 0.4); return;
  }
  if (t > T.cut4 && t < T.cut5) {   // inside, crawling up to the neck with the M3
    const k = ease(8.5, T.head, t), cr = (1 - smooth(9.8, 10.2, t)) * smooth(8.4, 8.6, t), bx = lerp(-1.45, -0.28, k), y0 = 0.16 + 0.31 + 0.015 * Math.sin(t * 9) * cr, s = Math.sin(t * 8) * cr; c.root.visible = W.fake.U.uHole.value.z > 0.1; c.root.scale.setScalar(0.8);
    place(c, Rv(bx, y0, BANK.z), Math.PI / 2, { pitch: 1.4 }); c.neck.rotation.x = -0.75; c.neck.rotation.y = 0.75; c.legs[0].rotation.x = -0.12 * Math.max(0, s); c.legs[1].rotation.x = -0.12 * Math.max(0, -s);
    const g0 = W.headP(c).add(M(0.16 + 0.05 * s, -0.15, -0.3)); setGun(W.gun, g0, v3(1, 0.03, 0.2)); W.gun.visible = c.root.visible;
    arm(c, R, g0.clone().add(M(-0.02, -0.06, 0.17)), v3(-0.2, -1, 0.5)); arm(c, Lf, W.gun.localToWorld(W.gun.fore.clone()).add(M(0, -0.06, 0.17)), v3(-0.3, -1, -0.2)); face(c, 'focused', t, 0.2); return;
  }
  c.root.visible = false;
}
function poseFoes(t) {
  const on = t > T.cut5 - 0.3, rg = W.raft;
  rg.position.copy(Rv(raftX(Math.min(t, 16.2)), -0.04 + 0.02 * Math.sin(t * 1.9), RZ)); rg.rotation.set(0.012 * Math.sin(t * 1.4), -0.1, 0.014 * Math.sin(t * 1.7) + (t > 15.9 ? 0.03 * Math.exp(-(t - 15.9) * 3) * Math.sin((t - 15.9) * 12) : 0)); rg.updateMatrixWorld(true);
  const on3 = (x, y, z) => rg.localToWorld(M(x, C9.RAFT.Y + y, z)), [a, b] = W.foes;
  rs(a); rs(b); a.root.visible = b.root.visible = on; W.akA.visible = W.akB.visible = on; if (!on) return;
  // A: standing at the left with his rifle, looking round; hit: arms up, thrown back over the far side
  { const yaw = 0.75, d = t - T.hitA;
    place(a, on3(-1.2, 0, 0.35), yaw + 0.1 * Math.sin(t * 1.1)); if (d < 0) a.neck.rotation.y = 0.35 * Math.sin(t * 0.9 + 1);
    if (d < 0) {
      const f = fwd(yaw), r = rgt(yaw), g0 = W.headP(a).add(M(0, -0.52, 0)).addScaledVector(f, 0.3 * S).addScaledVector(r, 0.12 * S);
      setGun(W.akA, g0, f.clone().addScaledVector(r, -0.75).add(v3(0, 0.1, 0))); arm(a, a.rightSide, g0, v3(0, -1, -0.2).addScaledVector(r, 0.8)); arm(a, a.leftSide, W.akA.localToWorld(W.akA.fore.clone()), v3(0, -1, 0).addScaledVector(r, -0.7)); face(a, t > 14.95 ? 'surprised' : 'neutral', t, 0.5);
    } else {
      const up = easeOut(clamp(d / 0.16)), fl = smooth(0.28, 0.78, d), jit = Math.sin(d * 55) * Math.exp(-d * 3) * 0.1;
      place(a, on3(-1.2 - 0.5 * fl, 0.55 * Math.sin(fl * Math.PI * 0.75) - 1.9 * smooth(0.55, 1, fl) ** 2, 0.35 - 2.25 * fl), yaw * (1 - fl), { pitch: -1.3 * fl - 0.2 * up, roll: jit }); a.torso.rotation.y = jit * 2;
      for (const sd of [0, 1]) { const si = sd === a.leftSide ? 1 : -1; arm(a, sd, a.arms[sd].getWorldPosition(v3()).add(M(si * (0.5 + jit), 0.45, 0.1)), v3(si, 0.2, 0), up); }
      a.legs[0].rotation.x = -0.7 * fl; a.legs[1].rotation.x = -0.25 * fl; a.knee[0].rotation.x = 0.8 * fl; face(a, 'terrified', t, 0, { noBlink: true });
      W.akA.position.copy(on3(-1.4, 0.95, 0.4).add(M(-0.7 * d, 2.3 * d - 4.9 * d * d, -1.2 * d))); W.akA.rotation.set(d * 7, d * 4, d * 5); if (d > 1) W.akA.visible = false; if (fl >= 1) a.root.visible = false;
    } }
  // B: kneeling at the right; hit, shocked, topples over backward along the deck
  { const d = t - T.hitB, fall = easeIn(smooth(0.42, 0.85, d)), yaw = -0.85, foot = on3(1.15, 0, 0.35); kneelPose(b, foot.clone(), yaw, foot.y / S, { one: true, hipH: 0.5, lean: 0.12 }); const f = fwd(yaw), r = rgt(yaw);
    if (d < 0) {
      const g0 = W.headP(b).add(M(0, -0.45, 0)).addScaledVector(f, 0.26 * S).addScaledVector(r, 0.1 * S); setGun(W.akB, g0, f.clone().addScaledVector(r, -0.35).add(v3(0, -0.12, 0)));
      arm(b, b.rightSide, g0, v3(0, -1, 0).addScaledVector(r, 0.8)); arm(b, b.leftSide, W.akB.localToWorld(W.akB.fore.clone()), v3(0, -1, 0).addScaledVector(r, -0.6)); b.neck.rotation.y = -0.3 * Math.sin(t * 0.8); face(b, t > T.fire + 0.1 ? 'shocked' : 'neutral', t, 0.1);
    } else {
      const jit = Math.sin(d * 50) * Math.exp(-d * 4) * 0.12; b.torso.rotation.z = jit; b.torso.rotation.x = 0.12 - 0.35 * smooth(0, 0.15, d);
      for (const sd of [0, 1]) { const si = sd === b.leftSide ? -1 : 1; arm(b, sd, b.arms[sd].getWorldPosition(v3()).add(M(0, -0.1, 0)).addScaledVector(r, si * 0.45 * S).addScaledVector(f, 0.2 * S), v3(0, -1, 0), smooth(0, 0.12, d)); }
      if (fall > 0) {
        const q0 = b.root.quaternion.clone(), p0 = b.root.position.clone(), kn = b.legs.map((x) => x.quaternion.clone()), kk = b.knee.map((x) => x.rotation.x); place(b, on3(0.35, 0.2, 0.42), -Math.PI / 2, { pitch: -Math.PI / 2 }); const q1 = b.root.quaternion.clone(), p1 = b.root.position.clone();
        b.root.quaternion.copy(q0).slerp(q1, fall); b.root.position.copy(p0).lerp(p1, fall); b.legs.forEach((x, i) => { x.quaternion.copy(kn[i]).slerp(new THREE.Quaternion(), fall); b.knee[i].rotation.x = kk[i] * (1 - fall); }); b.torso.rotation.set(0, 0, 0);
        if (fall > 0.6) b.arms.forEach((x, i) => { x.rotation.set(0.1, 0, (i === b.leftSide ? 1 : -1) * 0.45); b.elbow[i].rotation.x = -0.2; }); b.neck.rotation.x = -0.25 * fall;
      }
      face(b, fall > 0.7 ? 'neutral' : 'terrified', t, 0, { noBlink: fall <= 0.7, closed: fall > 0.7 });
      W.akB.position.copy(on3(0.7, lerp(0.5, 0.06, smooth(0, 0.35, d)), 0.85)); W.akB.rotation.set(0, 1.3, lerp(0, 1.5, smooth(0, 0.35, d)));
    } }
}
function poseReal(t) {   // the real crocodiles: gliding, only their backs and heads out of the water
  const [a, b, c, d] = W.real; const put = (o, x, z, yaw, sink, ph, jaw = -0.2) => { o.visible = true; o.position.copy(Rv(x, -sink * CK + 0.012 * Math.sin(ph), z)); o.rotation.set(0, yaw, 0); o.pose({ jaw, sway: 0.5, ph }); };
  W.real.forEach((o) => { o.visible = false; });
  if (t > T.cut3 - 0.1 && t < T.cut4) { const u = t - T.cut3; put(a, -14.6 + u, -5.0 + 0.1 * u, Math.PI / 2 + 0.1 * u, 5.6, t * 3); put(b, -10.1 - 1.2 * u, -8.2 + 0.4 * u, -Math.PI / 2 + 0.35, 4.6, t * 2.4 + 2); put(c, -15.5 + 0.5 * u, -14.5, 2.2, 7.4, t * 2 + 1); }
  if (t >= T.cut4 && t < T.cut5) { put(c, -4.6 + 0.3 * (t - 6.4), -3.4, 1.2, 7.2, t * 2); put(d, 5.2, 5.0, -2.4, 0, 1, 0.05); d.position.y = gR(5.2, 5.0) * S; }
  if (t >= T.cut5) { put(a, AMB.x + 3.6 - (t - 11.6), -7.8, -Math.PI / 2 - 0.12, 7.9, t * 3); put(c, AMB.x + 5.5, -15.5, -1.2, 7.8, t * 2); a.position.y -= 0.5 * S * smooth(13.95, 14.5, t) ** 2; if (t > 14.6) a.visible = false; }
}
// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t); const s0 = W.shots.find((s) => s.name === sh.name); W.set = s0.set;
  applyEnv(ctx, { ...ENVS[s0.env] }); ctx.sky.mesh.visible = true; for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set; for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  crocPose(t); poseHero(t); poseFoes(t); poseReal(t); W.raft.visible = t > T.cut5 - 0.1; W.fx(t, sh); W.scene.updateMatrixWorld(true);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); ctx.sky.mesh.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix();
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = 6 * S;
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimC.position.copy(sh.look).addScaledVector(fw, dist).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.fill.position.copy(sh.pos).add(v3(0, 1.5 * S, 0));
    W.rimP.intensity = 0.7; W.rimC.intensity = 0.45; W.fill.intensity = qn('fill', 0.35); for (const l of [W.rimP, W.rimC, W.fill]) { l.target.position.copy(sh.look); l.target.updateMatrixWorld(); } }
  const wd = (a, b) => t >= a && t < b; let afx = {};
  if (wd(4.68, 5.0) || wd(6.25, 6.55) || wd(T.cut5 - 0.15, T.cut5 + 0.2)) afx = { streak: 0.55, angle: 0 };
  if (wd(T.hitA, T.hitA + 1 / 60)) afx = { impact: 1, cx: 0.4, cy: 0.42 }; else if (wd(T.hitA, 15.4)) afx = { focus: 0.4, cx: 0.45, cy: 0.42 };
  W.fxA.set(t, afx);
  W.cm.set(wd(T.hitA + 1 / 60, T.hitA + 0.17) ? { mono: 1, contrast: 1.25, only: [...W.foes.map((f) => f.root), W.flashG] } : {});
  K.resetImpactPostUniforms(W.impact); if (wd(T.fire, T.fire + 0.4)) { const k = (t - T.fire) / 0.4; W.impact.uniforms.uShockwaveProgress.value = k; W.impact.uniforms.uShockwaveStrength.value = 0.3 * (1 - k); K.setImpactTargetWorldPos(W.impact, W.mouthP(), cam); }
  if (W.set === 'river') { W.water.U.uTime.value = t; W.mir.render(sh.pos, sh.look, sh.fov, [W.water], []); }
  frame(ctx, t, sh, { steady: true, shake: wd(T.fire, T.stop) ? 0.35 : 0, shadowSpan: sh.name === 'raft' || sh.name === 'crocs' ? 44 : 20 });
  return sh.name;
}
// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [AVID] }); const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.15; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '74px', top: '1400px', webkitTextStroke: '14px #000', textShadow: '0 6px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' }); ctx.capFade = false;
  await loadAlti(['neutral', 'shocked', 'surprised', 'terrified', 'focused', 'happy', 'grin', 'blink']);
  await Promise.all([C9.loadCroc(), loadPF(['banana-plant-978d7f', 'palm-tree-a307da', 'tree-fern-78320e', 'fern-clump-90ff4b', 'tropical-fern-bush-c70147', 'taro-plant-8c0493', 'river-reed-cluster-cba87e', 'cattail-reed-6abbb3', 'reed-bed-bbbefb', 'river-stone-cluster-0b55bc', 'mulberry-tree-032f4e', 'grass-tuft-62e90c', 'fern-covered-boulder-2e0375'])]);
  const eggs = {}; for (const f of ['llamacorn.jpg']) { const x = await new THREE.TextureLoader().loadAsync(`/web/assets/eggs/${f}`); x.colorSpace = THREE.SRGBColorSpace; eggs[f] = x; }
  U.skinGlow = 0.1;
  const mk = (tint, skin) => {
    const c = makeCharacter({ avatar: AVID, alti: true, skin, caustic: false, scale: 1 }); c.alti = true; scene.add(c.root);
    c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const nm = (o.name + (o.parent?.name || '') + (o.material?.name || '')).toLowerCase(); let up = o, inHead = false; while (up) { if (up === c.neck || up === c.head) inHead = true; up = up.parent; } if (!inHead && o.material && o.material.map) { o.material = o.material.clone(); o.material.color.set(tint).multiplyScalar(5.2); } } }); jointify(c);
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide;
    const hb = new THREE.Box3().setFromObject(c.head); c.headTopL = c.neck.worldToLocal(v3((hb.min.x + hb.max.x) / 2, hb.max.y, (hb.min.z + hb.max.z) / 2)); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3()).add(v3(0, 0.05 * S, 0))); c.seatDrop = 0.08; c.ankleH = 0.08; return c; };
  const hands = (c, skin) => c.elbow.forEach((e) => { const bb = new THREE.Box3(); e.children.forEach((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox.clone().translate(m.position)); } }); const sz = bb.getSize(v3()), ce = bb.getCenter(v3()), h = sz.y * 0.42; const m = new THREE.Mesh(new RoundedBoxGeometry(sz.x * 1.04, h, sz.z * 1.04, 4, sz.x * 0.14), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.65 })); m.position.set(ce.x, bb.min.y + h / 2 - 0.02, ce.z); m.castShadow = m.receiveShadow = true; e.add(m); });
  W.headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(c.eyeL.clone()); };
  W.sc = mk('#8a9450', '#f0c8a0'); W.foes = [mk('#947648', '#eabf92'), mk('#c8ac70', '#eabf92')];
  hands(W.sc, '#f0c8a0'); W.foes.forEach((c) => hands(c, '#eabf92'));
  const fitHelm = (c) => {
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const P = [], v = v3();
    c.root.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.position) return; const bx = new THREE.Box3().setFromObject(o);
      const cy = c.neck.worldToLocal(bx.getCenter(v3())); if (c.neck.worldToLocal(bx.max.clone()).y < c.headTopL.y - 0.5 * S || Math.abs(cy.x) > 0.25 * S) return;
      const pa = o.geometry.attributes.position, sk = o.isSkinnedMesh;
      for (let k = 0; k < pa.count; k++) { v.fromBufferAttribute(pa, k); if (sk) o.applyBoneTransform(k, v); P.push(c.neck.worldToLocal(o.localToWorld(v.clone()))); } });
    const top = Math.max(...P.map((p) => p.y)), yb = top - qn('helmd', 0.15) * S, up = P.filter((p) => p.y > yb);
    const bb = new THREE.Box3().setFromPoints(up), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
    const hx = (bb.max.x - bb.min.x) / 2, hz = (bb.max.z - bb.min.z) / 2, hy = top - yb;
    let k = 0; for (const p of up) k = Math.max(k, Math.hypot((p.x - cx) / hx, (p.y - yb) / hy, (p.z - cz) / hz));
    const m = k * qn('helmm', 1.05) + 0.03;                       // a margin + the shell
    const sc = v3(hx * m / (0.15 * S), hy * m / (0.123 * S), hz * m / (0.168 * S));
    console.warn(`helmet fit: ${up.length} verts above the brim, k ${k.toFixed(3)}, dome ${[hx * m, hy * m, hz * m].map((x) => (x / S).toFixed(3))} m`);
    return { pos: v3(cx, yb, cz), sc };
  };
  { const f = fitHelm(W.sc); W.helmOn = C9.m1(); W.sc.neck.add(W.helmOn); W.helmOn.position.copy(f.pos); W.helmOn.position.y += qn('hup', 0.1) * S; W.helmOn.scale.copy(f.sc); }
  W.foes.forEach((c) => { const f = fitHelm(c), h = C9.pith(); c.neck.add(h); h.position.copy(f.pos); h.position.y += qn('pup', 0.12) * S; h.scale.copy(f.sc); });
  W.fake = C9.croc({ fake: true }); W.real = ['#fff4d8', '#e8ffd8', '#fff0d0', '#f0f4d0'].map((x) => C9.croc({ tint: x })); W.eye = C9.eyeball(); scene.add(W.fake, ...W.real, W.eye);
  W.hand = handProp(0.062); scene.add(W.hand);
  W.gun = C9.m3(); W.akA = C9.ak(); W.akB = C9.ak(); W.raft = C9.raft(eggs); scene.add(W.gun, W.akA, W.akB, W.raft);
  W.brush = new THREE.Group(); TR.cylM(0.014, 0.018, 0.2, TR.std('#b0702e'), 0, 0.06, 0, W.brush); TR.boxM(0.085, 0.05, 0.03, TR.std('#c8ccd0', { metalness: 0.8, roughness: 0.3 }), 0, 0.185, 0, W.brush); TR.boxM(0.085, 0.1, 0.028, TR.std('#3e4a18', { roughness: 0.35 }), 0, 0.26, 0, W.brush); scene.add(W.brush);
  W.thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.034 * S, 0.1 * S, 6, 14), new THREE.MeshStandardMaterial({ color: '#f0c8a0', roughness: 0.6 })); scene.add(W.thumb);
  W.sets = {}; W.lightsBy = {}; const setG = (k) => { const g = new THREE.Group(); g.position.copy(L(k, 0, 0, 0)); scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  W.rimP = new THREE.DirectionalLight('#ffd09a', 0); W.rimC = new THREE.DirectionalLight('#ffe2b8', 0); W.fill = new THREE.DirectionalLight('#dfe4f2', 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target, W.fill, W.fill.target);
  const mud = (seed, base, leaf, o = {}) => { const t = C9.mudTex(seed, base, leaf); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2.5, roughness: 0.9, ...o }); };
  const scat = (G, id, list) => pfMany(id, list.map((p) => ({ ...p, x: p.x * S, y: p.y * S, z: p.z * S })), G);
  const gen = (n, seed, f) => { const o = []; for (let i = 0; i < n * 4 && o.length < n; i++) { const q = f(hash(i * 1.71 + seed), hash(i * 2.93 + seed * 3), hash(i * 4.37 + seed * 7)); if (q) o.push({ ry: hash(i * 9.1 + seed) * 6.28, ...q }); } return o; };
  const hills = (G, ang, y0) => { for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + ang, d = 95 + 25 * hash(i * 3), r = 26 + 12 * hash(i * 5), m = new THREE.Mesh(new THREE.SphereGeometry(r * S, 24, 14), new THREE.MeshStandardMaterial({ color: ['#5f8f2e', '#78a038', '#4f8432'][i % 3], roughness: 1 })); m.scale.set(1.4, 0.55 + 0.4 * hash(i * 7), 1); m.position.set(Math.cos(a) * d * S, y0 * S, Math.sin(a) * d * S); G.add(m); } };
  // ---- the camp in the jungle
  { const G = setG('camp'); G.add(C9.terrain(70, 70, 140, gC, mud(3, '#a5855c', true)));
    const at = (x, z, s = 1) => ({ x, y: gC(x, z) - 0.03, z, s }), clear = (x, z) => (Math.abs(x) < 4 && z > -2.3 && z < 4.6) || (x > 1 && x < 4.5 && z < 0 && z > -3.2);
    const put = (q, x, z) => { q.position.set(x * S, gC(x, z) * S, z * S); G.add(q); };
    for (const [x, z, s] of [[-1.7, -4.2, 0.45], [2.7, -5.4, 0.55], [-5.2, -7.5, 0.6], [5.6, -8, 0.5], [0.2, -9.5, 0.55], [-4.4, 4.2, 0.5], [-7.2, 1.2, 0.45], [-8, 6, 0.6], [-10, -2, 0.5], [8, 3, 0.5]]) put(C9.trunk(s, 11, Math.abs((x * 7 + z) | 0) + 1), x, z);
    for (const [x, z, n, sd] of [[-3.2, 1.7, 14, 1], [-4.6, -0.6, 12, 2], [-3.4, -4.6, 13, 3], [4.6, -4.2, 13, 4], [-6.5, 3.2, 16, 5]]) put(C9.bamboo(n, 0.65, 7, sd), x, z);
    const sc = (id, n, seed, R, min, s0, cl = true) => scat(G, id, gen(n, seed, (a, b, c) => { const x = -R + 2 * R * a, z = -R + 2 * R * b; return (cl && clear(x, z)) || Math.hypot(x, z) < min ? null : at(x, z, s0 * (0.75 + 0.6 * c)); }));
    sc('fern-clump-90ff4b', 150, 3, 13, 0, 1.0); scat(G, 'fern-clump-90ff4b', [at(-0.75, 2.3, 0.8), at(0.85, 2.6, 0.7), at(-1.5, -2.3, 0.8), at(1.7, -2.6, 0.9), at(-2.2, 1.0, 1.0), at(-2.4, 2.4, 1.2)]);
    sc('tropical-fern-bush-c70147', 60, 9, 15, 4.6, 1.0); sc('banana-plant-978d7f', 10, 14, 18, 6.2, 1.1); sc('taro-plant-8c0493', 36, 19, 10, 3.4, 1.0); sc('palm-tree-a307da', 20, 24, 26, 10, 1.1); sc('mulberry-tree-032f4e', 50, 29, 32, 13, 1.3); sc('grass-tuft-62e90c', 420, 33, 14, 0, 0.8); sc('fern-clump-90ff4b', 120, 53, 9, 2.6, 1.2); sc('tropical-fern-bush-c70147', 40, 57, 9, 4.4, 1.1);
    scat(G, 'fern-covered-boulder-2e0375', [at(3.6, -3.6, 0.5), at(-5.4, -3.2, 0.7), at(-4.2, 2.9, 0.4)]); hills(G, 0, -6);
    for (const [col, x, z, dr] of [['#2450e0', 0.2, 0.82, 0], ['#d8201c', -0.78, -1.15, 1], ['#e8d81c', -1.2, -1.3, 0]]) { const q = C9.paintCan(col, dr); q.rotation.y = 0.5; put(q, x, z); if (z < 0) { const y0 = gC(x, z); TR.boxM(0.46, 0.95 - y0, 0.46, TR.std('#ffffff', { map: TR.plankTex('#a8763c', 3), roughness: 0.85 }), x, (0.95 + y0) / 2, z, G); q.position.y = 0.95 * S; } } }
  // ---- the river
  { const G = setG('river'); G.add(C9.terrain(150, 110, 240, gR, mud(8, '#957552', false, { roughness: 0.6 }), 5));
    W.mir = planeMirror(ctx, { w: 720, h: 1280 }); W.water = riverWater(W.mir, { flow: 0.55, color: '#6a4a28', deep: '#3a2612', refl: 0.8 }); W.water.scale.set(1, 6, 1); G.add(W.water);
    const at = (x, z, s = 1) => ({ x, y: gR(x, z) - 0.04, z, s });
    const rd = (id, n, seed, z0, z1, s0, ok = () => true) => scat(G, id, gen(n, seed, (a, b, c) => { const x = -30 + 70 * a, z = lerp(z0, z1, b); return ok(x, z) ? at(x, z, s0 * (0.75 + 0.5 * c)) : null; }));
    const nk = (x, z) => !(x > -1.5 && x < 4.2 && z < 2.7) && !(x > AMB.x - 8 && x < AMB.x + 6 && z < 4.5) && !(x < -8 && x > -16 && z < 2);
    rd('river-reed-cluster-cba87e', 170, 3, 2.0, 5.5, 1.1, nk); rd('cattail-reed-6abbb3', 190, 4, 2.2, 6.2, 1.15, nk); rd('reed-bed-bbbefb', 70, 5, 3.2, 7, 1.0, nk);
    rd('river-reed-cluster-cba87e', 200, 13, -19.2, -22.5, 1.4); rd('cattail-reed-6abbb3', 200, 14, -19.4, -23, 1.4); rd('reed-bed-bbbefb', 60, 15, -20.5, -23, 1.2);
    rd('grass-tuft-62e90c', 260, 17, 1.4, 9, 0.8, nk); rd('fern-clump-90ff4b', 110, 18, 4, 12, 1.1, nk); rd('fern-clump-90ff4b', 120, 19, -22, -27, 1.5); rd('banana-plant-978d7f', 8, 20, 9, 15, 1.1); rd('banana-plant-978d7f', 9, 21, -24.5, -29, 1.2); rd('taro-plant-8c0493', 60, 61, 5, 11, 1.3, nk); rd('taro-plant-8c0493', 90, 62, -23, -27, 1.6); rd('mulberry-tree-032f4e', 40, 63, -25, -30, 1.0); rd('tropical-fern-bush-c70147', 50, 64, -23, -26, 1.8); rd('tropical-fern-bush-c70147', 60, 22, -22.5, -27, 1.4); rd('tropical-fern-bush-c70147', 50, 25, 6, 13, 1.1);
    rd('palm-tree-a307da', 26, 23, 12, 26, 1.0); rd('palm-tree-a307da', 40, 24, -25, -38, 1.1); rd('mulberry-tree-032f4e', 46, 26, 14, 34, 1.4); rd('mulberry-tree-032f4e', 80, 27, -27, -44, 1.5); rd('tree-fern-78320e', 36, 28, -24, -30, 1.2); rd('tree-fern-78320e', 22, 29, 8, 16, 1.1);
    for (let i = 0; i < 8; i++) { const x = -22 + i * 7.3, z = -24.5 - 2 * hash(i), q = C9.bamboo(12, 0.9, 9, 20 + i); q.position.set(x * S, gR(x, z) * S, z * S); G.add(q); }
    scat(G, 'river-stone-cluster-0b55bc', gen(70, 41, (a, b, c) => { const x = -25 + 55 * a, z = -1.9 + 3.4 * b; return x > -3 && x < 6 ? null : at(x, z, 0.4 + 0.6 * c); })); hills(G, 0.3, -8);
    const lot = (x, z, r, col, o = 1) => { const p = C9.lilyPad(r); p.position.set(x * S, 0.03 * S, z * S); p.rotation.y = hash(x * 3 + z) * 6; G.add(p); if (col) { const f = C9.lotus(col, o); f.position.set((x + r * 0.9) * S, 0.05 * S, z * S); f.scale.setScalar(1.15); G.add(f); } };
    for (const q of [[0.95, -3.6, 0.3, '#fff0a8'], [0.45, -4.3, 0.34, '#ff86ac'], [1.5, -4.0, 0.22], [-0.2, -3.2, 0.24], [0.75, -4.9, 0.28], [1.35, -3.0, 0.2, '#ff9ac0', 0.4], [-1.1, -4.4, 0.3, '#ffd0de'], [-12.9, -3.6, 0.32, '#ff86ac'], [-11.3, -3.2, 0.28], [-11.0, -4.0, 0.33, '#fff0a8'], [-13.5, -4.4, 0.25], [AMB.x + 1.9, -7.5, 0.3, '#ff86ac'], [AMB.x + 1.6, -6.9, 0.26]]) lot(...q);
    for (let i = 0; i < 26; i++) lot(-20 + 45 * hash(i * 3.1), -15 - 4 * hash(i * 5.3), 0.25 + 0.2 * hash(i), hash(i * 7) < 0.4 ? '#ff9ac0' : null);
    const l = new THREE.PointLight('#ffb860', 0, 7 * S, 1.7); l.position.copy(Rv(AMB.x + 0.6, 1.3, RZ - 0.3)); scene.add(l); W.lightsBy.river.push([l, 14]); }
  W.fxA = installActionFX(ctx); W.cm = installColorMono(ctx); W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  installFX(scene); W.shots = shots(); window.__ep997 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, 15.2, T);
}
// ---------------------------------------------------------------- VFX, pure functions of t
function installFX(scene) {
  const atlas = K.createVfxTextureAtlas(false); W.mouthP = () => W.fake.at(0, 7.4, 21);
  const G = new THREE.Group(); scene.add(G); W.flashG = G;
  const flameT = T7.canvasTex(256, 256, (c) => { const g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,240,1)'); g.addColorStop(0.25, 'rgba(255,230,120,1)'); g.addColorStop(0.55, 'rgba(255,140,30,0.75)'); g.addColorStop(1, 'rgba(255,70,0,0)'); c.fillStyle = g; c.beginPath(); for (let i = 0; i < 44; i++) { const a = i / 44 * 6.283, r = i % 2 ? 46 + 20 * hash(i) : 92 + 36 * hash(i * 3); c.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r); } c.closePath(); c.fill(); });
  const fl = [0, 1, 2].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: flameT, transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending })); G.add(s); return s; });
  const light = new THREE.PointLight('#ffa040', 0, 9 * S, 1.5); scene.add(light);
  const trM = new THREE.MeshBasicMaterial({ color: '#ffe070', toneMapped: false }), tr = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.018 * S, 0.9 * S, 4, 8), trM); G.add(m); return m; });
  const drop = new THREE.SphereGeometry(0.03 * S, 10, 8), bloodM = new THREE.MeshStandardMaterial({ color: '#b01018', roughness: 0.3 }), watM = new THREE.MeshStandardMaterial({ color: '#e8d8b8', roughness: 0.15, transparent: true, opacity: 0.85 }), spM = new THREE.MeshBasicMaterial({ color: '#ffd080', toneMapped: false });
  const pool = (m, n) => { const im = new THREE.InstancedMesh(drop, m, n); im.frustumCulled = false; scene.add(im); return im; }; const blood = pool(bloodM, 160), wat = pool(watM, 420), sp = pool(spM, 90), o = new THREE.Object3D(), cnt = {};
  const burst = (im, p, dt, life, n, seed, f) => { if (dt < 0 || dt > life) return; for (let i = 0; i < n; i++) { const v = f((k) => hash(i * 7.13 + seed * 3.7 + k * 11.3)); o.position.copy(p).add(v3(v.x * dt, v.y * dt - 4.9 * dt * dt, v.z * dt).multiplyScalar(S)); o.scale.setScalar((v.s || 1) * (1 - 0.7 * dt / life)); o.updateMatrix(); const j = cnt[im.uuid]++; if (j < im.instanceMatrix.count) im.setMatrixAt(j, o.matrix); } };
  const smoke = []; for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T7.softTex, color: '#e8dcc4', transparent: true, depthWrite: false })); scene.add(s); smoke.push(s); }
  const rings = []; for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({ color: '#f4dcb4', transparent: true, depthWrite: false, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; scene.add(r); rings.push(r); }
  W.wounds = W.foes.map((c) => [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05 * S, 14, 8), bloodM); m.scale.set(1.1, 1.1, 0.25); c.torso.add(m); m.position.set((i - 1) * 0.12 * S, (0.28 + 0.12 * (i % 2)) * S, 0.17 * S); return m; }));
  const birds = new THREE.Group(); scene.add(birds); const bm = new THREE.MeshStandardMaterial({ color: '#fff4e4', side: THREE.DoubleSide, roughness: 0.8 }); for (let i = 0; i < 12; i++) { const q = new THREE.Group(); for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.12, 0, 0, -0.12, s * 0.5, 0, -0.05].map((x) => x * S), 3)); g.computeVertexNormals(); q.add(new THREE.Mesh(g, bm)); } const b = new THREE.Mesh(new THREE.SphereGeometry(0.07 * S, 8, 6), bm); b.scale.z = 2.4; q.add(b); birds.add(q); }
  const N = 140, mg = new THREE.BufferGeometry(), mp = new Float32Array(N * 3); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); const motes = new THREE.Points(mg, new THREE.PointsMaterial({ map: T7.softTex, color: '#ffe6a0', size: 0.05 * S, transparent: true, depthWrite: false, opacity: 0.8 })); motes.frustumCulled = false; scene.add(motes);
  W.fx = (t, sh) => {
    [blood, wat, sp].forEach((m) => { cnt[m.uuid] = 0; }); for (const m of [...fl, ...tr, ...smoke, ...rings, birds]) m.visible = false; light.intensity = 0;
    const ring = (i, x, z, r, op) => { const m = rings[i]; if (!m || op <= 0.01) return; m.visible = true; m.position.copy(Rv(x, 0.03, z)); m.scale.setScalar(r * S); m.material.opacity = op; };
    W.wounds[0].forEach((m, i) => { m.visible = t > T.hitA + i * 0.1; }); W.wounds[1].forEach((m, i) => { m.visible = t > T.hitB + i * 0.1; });
    for (let i = 0; i < N; i++) { const c = sh.look, f = (k) => hash(i * 3.3 + k * 17.1); mp[i * 3] = c.x + (f(1) - 0.5 + 0.02 * t * (f(5) - 0.5)) * 7 * S; mp[i * 3 + 1] = c.y + (f(2) - 0.35) * 3 * S + 0.1 * S * Math.sin(t * (0.5 + f(6)) + i); mp[i * 3 + 2] = c.z + (f(3) - 0.5) * 7 * S + 0.1 * S * Math.sin(t * 0.7 + i * 2); } mg.attributes.position.needsUpdate = true; motes.visible = sh.name !== 'raft';
    if (sh.name === 'raft') {
      const mth = W.mouthP(), mz = W.fake.at(0, 7.6, 24.5);
      const last = [...SHOTS_F].reverse().find((x) => t >= x); if (last !== undefined && t - last < 0.07) { const k = 1 - (t - last) / 0.07, i0 = SHOTS_F.indexOf(last); fl.forEach((s, i) => { s.visible = true; s.position.copy(mth).lerp(mz, i * 0.6); s.scale.setScalar((0.75 - i * 0.12 + 0.25 * hash(i0 + i)) * S * (0.7 + 0.3 * k)); s.material.rotation = hash(i0 * 3 + i) * 6; }); light.position.copy(mz); light.intensity = 80 * k; }
      const tgt = SHOTS_F.map((_, i) => (i % 2 ? W.headP(W.foes[1]) : t < T.hitA + 0.5 ? W.headP(W.foes[0]) : W.raft.localToWorld(M(-1.2, 1, 0.2))).clone().add(M((hash(i * 3) - 0.5) * 0.5, -0.45 + (hash(i * 5) - 0.5) * 0.5, 0)));
      SHOTS_F.forEach((x, i) => { const d = t - x, tf = 0.13; if (d >= 0 && d < tf) { const m = tr[i % 3], b = tgt[i]; m.visible = true; m.position.copy(mz).lerp(b, d / tf); m.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(mz).normalize()); }
        const h = x + tf, wx = raftX(h) + (hash(i * 7) - 0.5) * 4.2, wz = RZ + 1.5 + 1.1 * hash(i * 9); burst(wat, Rv(wx, 0, wz), t - h, 0.6, 16, i, (r) => { const a = r(1) * 6.28; return { x: Math.cos(a) * 0.5 * r(2), y: 1.6 + 2 * r(3), z: Math.sin(a) * 0.5 * r(2), s: 0.6 + 0.8 * r(4) }; }); if (t > h) ring(i % 8, wx, wz, 0.15 + 1.1 * (t - h), 0.5 * (1 - (t - h) / 0.8));
        if (i > 1) burst(sp, tgt[i], t - h, 0.22, 9, i + 50, (r) => { const a = r(1) * 6.28; return { x: Math.cos(a) * 2.6 * r(2), y: 2.4 * (r(3) - 0.2), z: 2.5 * r(5), s: 0.4 + 0.3 * r(4) }; }); });
      const bl = (c, h, n, sd) => burst(blood, W.headP(c).add(M(0, -0.5, 0.1)), t - h, 0.5, n, sd, (r) => { const a = r(1) * 6.28; return { x: Math.cos(a) * 1.3 * r(2), y: 0.6 + 1.6 * r(3), z: Math.sin(a) * 1.1 * r(2), s: 0.9 + 1.5 * r(4) }; });
      bl(W.foes[0], T.hitA, 34, 1); bl(W.foes[0], T.hitA + 0.22, 24, 2); bl(W.foes[1], T.hitB, 30, 3); bl(W.foes[1], T.hitB + 0.2, 22, 4);
      const ts = T.hitA + 0.75, sx = raftX(ts) - 1.6, sz = RZ - 1.9; burst(wat, Rv(sx, 0, sz), t - ts, 1.1, 110, 77, (r) => { const a = r(1) * 6.28; return { x: Math.cos(a) * 1.5 * r(2), y: 2.5 + 3.4 * r(3), z: Math.sin(a) * 1.2 * r(2), s: 0.9 + 1.4 * r(4) }; }); if (t > ts) { ring(8, sx, sz, 0.4 + 1.6 * (t - ts), 0.6 * (1 - (t - ts) / 1.3)); ring(9, sx, sz, 0.1 + 1.1 * (t - ts), 0.6 * (1 - (t - ts) / 1.3)); }
      if (t > T.rise && t < 15.2) for (let i = 0; i < 4; i++) { const p = W.fake.at(i % 2 ? 3 : -3, 2, 16 + i); p.y = 0; burst(wat, p, t - T.rise - i * 0.22, 0.7, 40, 100 + i, (r) => ({ x: (r(1) - 0.5) * 1.8 + 0.4, y: 0.8 + 1.5 * r(3), z: (r(2) - 0.5) * 1.6 - 0.4, s: 0.35 + 0.5 * r(4) })); }
      if (t > T.fire) smoke.forEach((s, i) => { const d = t - (T.fire + 0.2 + i * 0.09); if (d < 0 || d > 1.3) return; s.visible = true; s.position.copy(mz).add(M(0.12 * d + 0.06 * Math.sin(i * 2), 0.1 + 0.45 * d, -0.5 * d)); s.scale.setScalar((0.14 + 0.4 * d) * S); s.material.rotation = i + d; s.material.opacity = 0.16 * (1 - d / 1.3) * Math.min(1, d * 8); });
      if (t > T.fire + 0.1) { birds.visible = true; const d = t - T.fire - 0.1; birds.children.forEach((q, i) => { q.position.copy(Rv(AMB.x - 4 + 8 * hash(i * 3.1) + (hash(i * 5) - 0.35) * 5 * d, 4.5 + 2 * hash(i * 7) + (2.7 + 1.8 * hash(i)) * d, -24 + 1.5 * d)); q.rotation.set(-0.3, 2.2 + hash(i), 0); const w = Math.sin(t * 22 + i * 2) * 0.8; q.children[0].rotation.z = -w; q.children[1].rotation.z = w; }); }
    }
    for (const im of [blood, wat, sp]) { im.count = Math.min(cnt[im.uuid], im.instanceMatrix.count); im.instanceMatrix.needsUpdate = true; im.visible = im.count > 0; }
  };
}
