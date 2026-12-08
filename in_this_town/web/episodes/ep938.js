// ep938 "How a Window Becomes a Family Proof Pizza Drive Thru": a shot-for-shot remake of YouTube Short rkoSbYhx6Qs (The Gmod Player,
// 64 s, 9:16) on its ORIGINAL soundtrack (tools/ep938/mkep.py). Kit engine/drive938.js, sets engine/sets938.js (which lists them);
// metres, M() = 3.4 units a metre. Night, with a warm amber key everywhere. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?noov=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P as PAL, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import * as T7 from '../engine/toaster769.js';
import { overlay } from '../engine/fridge993.js';
import * as D from '../engine/drive938.js';
import { buildSets, BW, RW, PX, PY, PZ } from '../engine/sets938.js';
const { S, M } = T7, { rbox, std } = D, PI = Math.PI;
let ctx; const W = {}, Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep938', qn = (k, d) => +(Q.get(k) ?? d);
const NIGHT = { ...DAY, ...PAL({ top: '#182058', horizon: '#6a4c86', haze: '#50406e', sunColor: '#ffc07a', hemiSky: '#8e94d0', hemiGround: '#6a5030' }), sunDir: v3(-0.55, 0.5, 0.75), sunI: qn('nsun', 2.5), hemiI: qn('nhemi', 0.95), amb: 0.1, envI: 0.35, bounce: 0.25, exposure: qn('ex', 1.08),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.14), contrast: qn('con', 1.08), clarity: 0.35, fogNear: 1e6, fogFar: 2e6, stars: 1, moon: 0, win: 0, lamp: 0 };
const ROOM = { ...NIGHT, ...PAL({ top: '#182058', horizon: '#6a4c86', haze: '#50406e', sunColor: '#ffdcb2', hemiSky: '#d6d2d8', hemiGround: '#8c7a6a' }), sunDir: v3(-0.45, 0.75, 0.7), sunI: qn('rsun', 2.0), hemiI: qn('rhemi', 0.8), amb: 0.15, exposure: 0.98 };
// ---- rig helpers (ep993's)
const _m4 = new THREE.Matrix4();
function rs(c) { c.reset(); c.knee.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.order = 'YXZ'; c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(c.sc); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY; c.hips.position.z = 0; c.legs.forEach((l) => { l.visible = true; }); c.elbow.forEach((l) => { l.visible = true; }); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  if (k <= 0) return; c.root.updateMatrixWorld(true); const sc = c.root.scale.x, A = a * sc, B = b * sc, S0 = pivot.getWorldPosition(v3()), to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A - B) + 0.02 * sc, A + B - 0.004 * sc);
  const al = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), phi = PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al)), zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl), qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = pivot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) pivot.quaternion.copy(ql); else pivot.quaternion.slerp(ql, k); joint.rotation.x = lerp(joint.rotation.x, -phi, k);
}
const A3 = (p) => (Array.isArray(p) ? M(...p) : p);
const arm = (c, sd, p, pole = v3(0, -1, 0.2), k = 1) => ik(c, c.arms[c.sd[sd]], c.elbow[c.sd[sd]], c.J.ua, c.J.fa, A3(p), pole, k);
const hand = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[c.sd[sd]].localToWorld(v3(0, -c.J.fa * 0.95, 0)); };
const loc = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S, y * S, z * S).divideScalar(c.root.scale.x)); };   // metres from the feet; +x is the character's own left
const dirL = (c, x, y, z) => loc(c, x, y, z).sub(loc(c, 0, 0, 0));
const face = (c, n, t, o = {}) => c.setFace(n, { blink: o.closed ? true : o.open ? false : blinkAt(t, c.ph) });
function place(c, p, yaw = 0, o = {}) { rs(c); c.root.visible = true; c.root.position.copy(A3(p)); c.root.rotation.y = yaw; c.torso.rotation.x = o.lean || 0; c.neck.rotation.set(o.nx || 0, o.ny || 0, 0); c.root.updateMatrixWorld(true); }
function walk(c, t, sp = 9, amp = 0.55) { const s = Math.sin(t * sp); c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp; c.arms[0].rotation.x = -s * amp * 0.8; c.arms[1].rotation.x = s * amp * 0.8; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.35; }
function holdBox(c, b, o = {}) { const f = o.f ?? 0.5, y = o.y ?? 0.78, p = loc(c, 0, y, f); arm(c, 'L', loc(c, 0.26, y + 0.02, f - 0.12)); arm(c, 'R', loc(c, -0.26, y + 0.02, f - 0.12)); b.visible = true; b.position.copy(p).divideScalar(S); b.rotation.set(0, c.root.rotation.y, 0); }
function kneel(c, p, yaw, lean = 0.1) { place(c, p, yaw, { lean }); c.root.position.y = A3(p).y + (-c.hipY + c.J.thigh) * c.sc + 0.1 * S; c.root.updateMatrixWorld(true); c.knee.forEach((k) => { k.rotation.x = PI / 2; }); }
function floorSit(c, p, yaw) { place(c, p, yaw); c.root.position.y = A3(p).y - c.hipY * c.sc + 0.17 * S; c.legs.forEach((l, i) => { l.rotation.order = 'YXZ'; l.rotation.set(-PI / 2, (c.sd.L === i ? 1 : -1) * 0.3, 0); }); c.root.updateMatrixWorld(true); }
const LIE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(1, 0, 0), v3(0, 0, -1), v3(0, 1, 0)));
function lie(c, b, x, o = {}) { rs(c); c.root.visible = true; b.updateWorldMatrix(true, false); c.root.quaternion.copy(b.getWorldQuaternion(new THREE.Quaternion())).multiply(LIE); c.root.position.copy(b.localToWorld(v3(x, D.MT + 0.17, -0.95 + c.topY * c.sc / S))); c.neck.rotation.set(o.nx ?? 0.3, o.ny || 0, 0); c.torso.rotation.x = 0.4; c.legs.forEach((l) => { l.visible = false; }); c.elbow.forEach((l) => { l.visible = false; }); c.root.updateMatrixWorld(true); }
const basketY = (t) => (t < 5 ? lerp(1.5, 4.1, easeOut(clamp(t / 1.45))) : t < 7.03 ? 4.1 : t < 13.17 ? 0.05 : t < 14.5 ? lerp(3.7, 4.3, smooth(13.2, 14.4, t)) : t < 17.5 ? 3.2 : t < 18.9 ? lerp(1.9, 4.1, easeInOut(clamp((t - 17.55) / 1.15))) : t < 55 ? 4.1 : t < 60.2 ? 0.05 : t < 62.5 ? lerp(2.6, 3.0, smooth(60.2, 61, t)) : lerp(3.0, 3.5, smooth(62.5, 63.6, t)));
function shots() {
  const L = [], add = (t0, name, set, f) => L.push({ name, t0: () => t0, f: (u, t) => { const [a, b, fov, o] = f(u, t); return { set, pos: M(...a), look: M(...b), fov: fov || 46, ...o }; } });
  const mix = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  add(0, 'pull', 'E', (u, t) => { const y = basketY(t), k = easeInOut(smooth(1.2, 2.1, t)); return [mix([0.5, y + 0.1, 4.6], [1.3, 5.0, 3.6], k), mix([1.75, y + 0.75, 0.3], [2.0, 4.6, 0.1], k), 44]; });
  add(2.1, 'inbox', 'B', (u) => [[0, 1.45, 4.6 - 0.5 * u], [0, 1.35, -1], 46]);
  add(2.72, 'parents', 'P', (u, t) => { const w = easeIn(smooth(3.66, 3.84, t)); return [[0.3, 2.3, 2.7 - 0.2 * u], [-1.6 + 3 * w, 0.8, 0.05], 42]; });
  add(3.84, 'bro1', 'R', (u) => [[0.2, 2.75, 2.1 - 0.15 * u], [0, 0.8, -0.7], 44]);
  add(5.0, 'secret', 'E', (u) => [[3.0, 5.3, 3.3 - 0.3 * u], [2.0, 4.55, -0.1], 40]);
  add(7.03, 'guy', 'E', (u) => [[0.1, 3.0, 18 - 0.5 * u], [0.1, 3.45, 0], 50]);
  add(8.03, 'guycu', 'E', (u) => [[0.1 + 0.2 * u, 1.15, 2.9], [0.4, 1.35, 5.2], 46, { sd: v3(-0.5, 0.9, -0.3) }]);
  add(9.57, 'lights', 'E', (u, t) => { const k = easeInOut(smooth(10.2, 12.6, t)); return [mix([1.6, 4.0, 4.6], [1.7, 3.4, 8.6], k), mix([2.1, 4.5, 0], [2.0, 3.75, 0], k), 46]; });
  add(13.17, 'squeak', 'E', (u, t) => [[1.2, 5.25, 2.9], [1.95, 5.05, 0.2], 44, { shake: t > 13.8 && t < 14.4 ? 0.35 : 0 }]);
  add(14.47, 'browake', 'R', () => [[0.2, 2.4, 2.4], [0, 1.0, -0.6], 44]);
  add(15.93, 'butter', 'E', (u) => [[2.9 - 0.2 * u, 4.5, 3.6 - 0.3 * u], [2.0, 4.95, 0.1], 44]);
  add(17.53, 'glide', 'E', (u, t) => { const y = basketY(t); return [[0.7, y + 0.1, 5.2], [2.0, lerp(y + 0.8, 4.4, 0.4), 0.1], 46]; });
  add(18.83, 'bro2', 'R', (u) => [[0.2, 2.7, 2.0 - 0.15 * u], [0, 0.8, -0.7], 44]);
  add(19.78, 'smell', 'B', (u, t) => { const k = easeInOut(smooth(20.35, 20.8, t)); return [mix([-0.2, 1.45, 2.4], [0, 1.6, 5.0], k), mix([0.05, 1.3, -0.9], [0, 1.45, -1], k), 46]; });
  add(20.83, 'par2', 'P', (u, t) => { const w = easeIn(smooth(21.58, 21.74, t)); return [[-0.5, 2.2, 3.9], [-1.75 + 4 * w, 1.0, 0.1], 44]; });
  add(21.75, 'bro3', 'R', (u) => [[0.2, 2.75, 2.1 - 0.15 * u], [0, 0.85, -0.7], 44]);
  add(22.87, 'fan', 'B', (u, t) => { const k = easeInOut(smooth(23.9, 25.4, t)); return [mix([-0.4, 1.75, 2.3], [0, 1.75, 4.2], k), mix([-0.05, 1.45, -1.6], [0, 1.45, -1.6], k), 48]; });
  add(25.67, 'roof', 'E', (u, t) => { const k = easeInOut(smooth(25.9, 27.4, t)); return [[1.0, 4.6, 6.4 + 1.6 * k], [2.2, lerp(5.2, 8.5, k), 0.3], 46]; });
  add(27.45, 'dog', 'H', (u) => [[0.45, 1.25, 2.9 - 0.2 * u], [-0.05, 0.6, -0.2], 46]);
  add(28.88, 'scratch', 'H', (u, t) => { const k = easeIn(smooth(29.68, 29.85, t)); return [[-0.6, 1.2, 0.6 + 1.2 * k], [0.6, 0.8, -2.1], 46]; });
  add(29.85, 'alarm', 'B', () => [[0, 1.5, 2.3], [0, 1.3, -0.8], 44]);
  add(30.27, 'sausage', 'B', (u) => [[0.7, 1.55, 3.7 - 0.25 * u], [-0.4, 0.8, 0], 44]);
  add(33.1, 'chase', 'H', () => [[0.2, 0.75, 2.9], [0, 0.45, -1], 50]);
  add(33.72, 'stairs', 'T', () => [[0.5, 1.2, 3.2], [0, 1.0, -0.6], 50]);
  add(34.3, 'flap', 'Y', (u) => [[0, 1.4, 5.4], [lerp(0.6, -0.2, easeInOut(u)), 0.35, 0.8], 50]);
  add(35.53, 'broarrow', 'E', (u) => [[-2.3, 4.7, 3.9 - 0.3 * u], [-2.1, 4.6, 0], 44]);
  add(37.03, 'hunt', 'R2', () => [[0.1, 1.5, 3.9], [0.1, 0.95, -0.8], 48]);
  add(38.57, 'kitchen', 'K', (u, t) => { const k = easeInOut(smooth(38.6, 40.4, t)); return [mix([-0.6, 1.9, 4.2], [0, 2.4, 3.2], k), mix([-0.6, 1.3, 0], [0, 1.2, 0.4], k), 46]; });
  add(42.0, 'scream', 'K', (u, t) => [[0.1, 2.4, 2.95 - 0.3 * easeOut(smooth(42.6, 42.9, t))], [0, 1.25, 0.45], 44, { shake: t > 42.8 && t < 43.5 ? 0.45 : 0 }]);
  add(43.83, 'mom', 'P', (u) => [[-0.3, 2.1, 2.7 - 0.2 * u], [-1.75, 0.85, 0.4], 38]);
  add(44.45, 'wall', 'B', (u, t) => { const k = easeInOut(smooth(44.85, 45.35, t)); return [mix([0.1, 1.2, 4.8], [-0.6, -0.7, 8.2], k), mix([0, 1.0, -0.4], [-0.8, -0.9, 0], k), 48, { two: 1 }]; });
  add(45.73, 'closet', 'C', (u, t) => { const k = easeInOut(smooth(48.6, 49.5, t)); return [mix([0, 1.5, 4.0], [0, 1.1, 3.2], k), mix([0, 1.25, -0.3], [0, 0.8, -0.2], k), 46]; });
  add(49.97, 'dadhall', 'H', (u) => [[-0.3, 1.65, 2.6 - 0.25 * u], [0.25, 1.25, -2.1], 46]);
  add(52.4, 'tuck', 'B2', (u, t) => { const k = easeInOut(smooth(53.3, 53.7, t)); return [mix([0.9, 2.7, 3.1], [0.6, 1.9, 4.0], k), mix([0.0, 0.7, -0.3], [0.65, 1.1, -1.2], k), 46]; });
  add(54.15, 'dadin', 'DD', (u) => [[-0.4, 1.5, 3.7 - 0.2 * u], [0.1, 1.2, 0], 44]);
  add(54.62, 'dummy', 'B2', (u) => [[0.5, 2.3, 2.1 - 0.2 * u], [-0.5, 0.75, -0.6], 42]);
  add(55.3, 'night', 'E', (u, t) => { const k = easeInOut(smooth(55.5, 57.3, t)); return [mix([0.2, 1.7, 9.2], [-0.1, 3.1, 18 - 0.35 * Math.max(0, t - 57.3)], k), mix([0.5, 2.0, 0], [-0.1, 3.45, 0], k), 50]; });
  add(60.23, 'flush', 'E', (u) => [[2.1, 4.9, 3.6 - 0.2 * u], [2.1, 4.75, 0], 42]);
  add(61.07, 'fam1', 'E', (u, t) => { const w = easeIn(smooth(61.75, 61.95, t)); return [[-2.1, 4.7 - 1.2 * w, 3.8], [-2.1, 4.7 - 2.6 * w, 0], 42]; });
  add(61.95, 'fam2', 'E', (u, t) => { const w = easeOut(smooth(61.95, 62.15, t)); return [[-2.0, lerp(3.2, 2.0, w), 6.0], [-2.1, lerp(3.2, 1.9, w), 0], 48]; });
  add(62.62, 'famw', 'E', (u, t) => [[-0.1, 3.1, 17.6 - 0.5 * (t - 62.6)], [-0.1, 3.45, 0], 50]);
  L.forEach((x, i) => { x.t1 = () => (L[i + 1] ? L[i + 1].t0() : ctx.dur + 1); }); return L;
}
// ---- the cast, shot by shot
function poses(t, nm) {
  const { boy, bro, dad, mom, guy, pbox: bx, slice: sl } = W; for (const c of W.cast) c.root.visible = false;
  bx.visible = sl.visible = W.butter.visible = W.torch.visible = W.torchB.visible = false; bx.open(0); bx.pie.visible = true; bx.broc.visible = false; W.handP = null; W.handsF = [null, null, null];
  const boxAt = (x, y, z, ry = 0) => { bx.visible = true; bx.position.set(x, y, z); bx.rotation.set(0, ry, 0); };
  const eat = (c) => { const k = 0.5 + 0.5 * Math.sin(t * 8), h = W.headP(c), p = h.clone().add(dirL(c, -0.2, -0.2 - 0.12 * k, 0.36)); arm(c, 'R', p, v3(0, -1, 0)); const q = hand(c, 'R'); sl.visible = true; sl.position.copy(q.add(dirL(c, 0.05, 0.03, 0.06))).divideScalar(S); sl.rotation.set(-0.4, c.root.rotation.y, 0.5, 'YXZ'); };
  const FY = 3.4, bw = (p, yaw = 0, o) => place(boy, p, yaw, o), hp = () => { W.handP = hand(boy, 'R').divideScalar(S); };
  const guyAt = (o = {}) => { place(guy, [0.35, 0.025, 5.2], PI, o); holdBox(guy, bx); };
  switch (nm) {
    case 'pull': { const g = smooth(1.42, 1.62, t), pu = t < 1.45 ? Math.sin(t * 11) : 0; bw([lerp(2.4, 2.15, g), FY, -0.5 + 0.2 * g], -0.3, { lean: 0.12 + 0.25 * g }); const y = basketY(t), k = smooth(1.62, 2.05, t), p = v3(lerp(PX, 2.0, k), lerp(y + 0.035, 4.3, k) + 0.3 * Math.sin(k * PI), lerp(PZ + 0.03, 0.12, k)); boxAt(p.x, p.y, p.z); const q = (a, b) => [lerp(a[0], b.x, g), lerp(a[1], b.y, g), lerp(a[2], b.z, g)]; arm(boy, 'R', q([2.04, 4.4 + 0.14 * pu, 0.0], v3(p.x - 0.2, p.y + 0.06, p.z - 0.22))); arm(boy, 'L', q([2.24, 4.2 - 0.14 * pu, 0], v3(p.x + 0.22, p.y + 0.06, p.z - 0.22))); if (g < 0.5) hp(); face(boy, g > 0.5 ? 'grin' : 'focused', t); break; }
    case 'inbox': bw([0, 0, -0.85]); holdBox(boy, bx); face(boy, 'grin', t); break;
    case 'parents': case 'par2': case 'mom': case 'wall': { const wk = nm === 'mom' || nm === 'wall'; lie(mom, W.bedP, -0.62, { nx: 0.45, ny: wk ? -0.3 : -0.4 }); face(mom, wk ? 'skeptic' : 'neutral', t, { closed: !wk, open: wk }); lie(dad, W.bedP, 0.62, { nx: 0.45, ny: -0.3 }); face(dad, 'neutral', t, { closed: 1 });
      if (nm === 'wall') { floorSit(boy, [-0.15, 0.03, 0.1], 0.1); eat(boy); arm(boy, 'L', loc(boy, 0.46, 0.5, 0.2)); face(boy, t % 0.36 < 0.18 ? 'happy' : 'cute', t); boxAt(0.95, 0.03, 0.5, -0.2); bx.open(1.9); } break; }
    case 'bro1': case 'bro2': case 'bro3': lie(bro, W.bedR, 0, { nx: 0.35 }); face(bro, 'neutral', t, { closed: 1 }); break;
    case 'browake': { if (t < 15.32) { lie(bro, W.bedR, 0, { nx: 0.35 }); face(bro, 'neutral', t, { closed: 1 }); break; } const k = easeOut(smooth(15.32, 15.5, t)); rs(bro); bro.root.visible = true; bro.root.position.copy(W.bedR.localToWorld(v3(0, D.MT + 0.16, -0.55))); bro.root.position.y -= bro.hipY * bro.sc; bro.legs.forEach((l) => { l.visible = false; }); bro.torso.rotation.x = -0.9 * (1 - k); arm(bro, 'L', loc(bro, 0.5, 0.62, 0.15)); arm(bro, 'R', loc(bro, -0.5, 0.62, 0.15)); bro.neck.rotation.y = t > 15.6 ? 0.3 * Math.sin((t - 15.6) * 12) : 0; face(bro, 'shocked', t, { open: 1 }); break; }
    case 'secret': { bw([2.1, FY, -0.55], 0.25, { lean: 0.08, nx: t < 6.3 ? 0.2 : 0 }); const k = easeOut(smooth(5.95, 6.25, t)); boxAt(2.1, 4.05, 0.0); bx.open(2.0 * k); arm(boy, 'R', t < 6.35 ? [1.9, 4.18 + 0.3 * Math.sin(k * PI), -0.2] : [1.66, 4.1, -0.15]); arm(boy, 'L', [2.55, 4.1, -0.2]); face(boy, t < 5.9 ? 'smirk' : 'smug', t); break; }
    case 'guy': guyAt({ nx: -0.3, ny: 0.4 * Math.sin(t * 5) }); face(guy, 'neutral', t); break;
    case 'guycu': guyAt({ nx: -0.2, ny: 0.45 * Math.sin((t - 8.03) * 4.2) }); face(guy, t > 8.8 ? 'skeptic' : 'nervous', t); break;
    case 'lights': { const k = smooth(10.0, 10.25, t) * (1 - smooth(12.15, 12.35, t)); bw([2.3, FY, -0.5 + 0.25 * k], 0.1, { lean: 0.55 * k, nx: 0.2 * k }); const s = 0.06 * Math.sin(t * 14); if (t < 12.2) { arm(boy, 'L', [2.75, 3.98 + s, 0.4], v3(1, -0.3, 0.2), k); arm(boy, 'R', [2.3, 4.0 - s, 0.4], v3(-1, -0.3, 0.2), k); } else { arm(boy, 'L', loc(boy, 0.6, 1.3, 0.15), v3(1, -1, 0), 1 - k); arm(boy, 'R', loc(boy, -0.6, 1.3, 0.15), v3(-1, -1, 0), 1 - k); } face(boy, t > 12.1 ? 'grin' : 'focused', t); break; }
    case 'squeak': { bw([2.3, FY, -0.5], -0.35); const s = 0.12 * Math.sin(t * 8); arm(boy, 'R', [1.92, 4.7 + s, 0]); arm(boy, 'L', [2.02, 4.5 - s, 0]); hp(); boxAt(PX, basketY(t) + 0.035, PZ + 0.03); face(boy, t > 13.9 ? 'nervous' : 'focused', t); break; }
    case 'butter': { bw([2.0, FY + 0.15, -0.28], -0.15, { lean: 0.15, nx: -0.1 }); arm(boy, 'R', [PX + 0.06, PY - 0.14 + 0.05 * Math.sin(t * 22), PZ - 0.14], v3(-0.8, -0.3, 0)); arm(boy, 'L', [2.7, 4.12, 0.05], v3(1, -0.4, 0)); W.butter.visible = true; W.butter.position.copy(hand(boy, 'R')).divideScalar(S).add(v3(0, 0.07, 0.06)); face(boy, t > 16.6 ? 'smirk' : 'focused', t); break; }
    case 'glide': { bw([2.4, FY, -0.42], -0.3, { lean: 0.12 }); const s = 0.12 * Math.sin(t * 10); arm(boy, 'R', [2.05, 4.4 + s, 0.05]); arm(boy, 'L', [2.25, 4.25 - s, 0.05]); hp(); boxAt(PX, basketY(t) + 0.035, PZ + 0.03); face(boy, 'happy', t); break; }
    case 'smell': bw([0.15, 0, -0.75], -0.2); eat(boy); face(boy, 'happy', t); break;
    case 'fan': { const k = smooth(23.9, 24.15, t), x = lerp(0.2, -0.5, smooth(23.4, 23.9, t)); W.fanX = x; bw([lerp(0.35, 0.52, k), 0, -0.95], PI + 0.25 * (1 - k), { lean: 0.12 * (1 - k) }); arm(boy, 'L', [x - 0.15, 1.2, -1.36], v3(-0.6, -1, 0), 1 - k); arm(boy, 'R', [x + 0.25, 1.15, -1.36], v3(0.6, -1, 0), 1 - k); face(boy, 'happy', t); break; }
    case 'alarm': { bw([0, 0, -0.75]); const k = easeOut(smooth(29.85, 30.0, t)); arm(boy, 'L', loc(boy, 0.6, 1.2, 0.25), v3(1, -1, 0), k); arm(boy, 'R', loc(boy, -0.6, 1.2, 0.25), v3(-1, -1, 0), k); face(boy, 'shocked', t, { open: 1 }); break; }
    case 'sausage': { const k = smooth(31.55, 31.9, t); kneel(boy, [lerp(-0.42, -0.62, k), 0.03, lerp(-0.25, -0.1, k)], -0.2 - 0.9 * k, 0.2 * (1 - k)); boy.neck.rotation.x = 0.3 * (1 - k); if (k < 0.5) { arm(boy, 'R', [-0.45, 0.5 + 0.02 * Math.sin(t * 16), 0.12]); arm(boy, 'L', [-0.15, 0.48 - 0.02 * Math.sin(t * 16), 0.14]); } else { arm(boy, 'R', [-0.97, 0.98, 0.25], v3(0, -1, 0), k); arm(boy, 'L', loc(boy, 0.45, 0.6, 0.2)); } face(boy, k > 0.5 ? 'smirk' : 'focused', t); break; }
    case 'broarrow': place(bro, [-2.15, 3.62, -0.5], 0, { ny: lerp(-0.4, 0.6, easeInOut(smooth(35.9, 36.6, t))) }); arm(bro, 'L', [-1.8, 4.14, -0.1]); arm(bro, 'R', [-2.5, 4.14, -0.1]); face(bro, t > 36.2 ? 'shocked' : 'sleepy', t); break;
    case 'hunt': { const k = smooth(37.5, 37.85, t), x = lerp(-0.2, 0.15, k), sw = 0.35 * Math.sin(t * 3.2) * k; place(bro, [x, 0, lerp(-0.7, 0.35, easeInOut(smooth(37.4, 38.5, t)))], lerp(PI, 0, easeInOut(smooth(37.05, 37.4, t))) + sw, { lean: 0.35 * k, nx: -0.1 * k }); if (t > 37.4) walk(bro, t, 10, 0.4); arm(bro, 'R', loc(bro, -0.28, 0.55, 0.45)); if (t > 37.35) { W.torch.visible = W.torchB.visible = true; W.torch.position.copy(hand(bro, 'R')).divideScalar(S); const sp = v3(x + 1.2 * Math.sin(sw) - 0.1, 0.03, bro.root.position.z / S + 1.15); W.torch.parent.updateMatrixWorld(true); W.torch.lookAt(sp.clone().multiplyScalar(S)); W.torchB.position.copy(sp); } face(bro, k > 0.5 ? 'suspicious' : 'focused', t); break; }
    case 'kitchen': { const x = lerp(-1.1, 0, easeInOut(smooth(38.6, 39.9, t))), d = smooth(39.9, 40.2, t); place(boy, [x, 0.22, 0.1], lerp(PI / 2, 0, smooth(39.4, 39.75, t))); if (t < 39.8) { const s = Math.sin(t * 9); boy.legs[0].rotation.x = s * 0.45; boy.legs[1].rotation.x = -s * 0.45; } holdBox(boy, bx, { y: 0.88, f: 0.56 }); if (d > 0) bx.position.lerp(v3(0, 0.96, 1.02), d); const op = easeOut(smooth(40.85, 41.1, t)) * (1 - easeIn(smooth(41.72, 41.9, t))); bx.pie.visible = false; bx.broc.visible = op > 0.25; bx.open(2.45 * op); if (t > 40.3) { const k = smooth(40.3, 40.5, t); arm(boy, 'R', [-0.36, 1.05 + 0.25 * op, 0.62], v3(-0.6, -1, 0), k); arm(boy, 'L', [0.42, 1.0, 0.64], undefined, k); } face(boy, t > 40.8 ? 'smirk' : 'neutral', t); break; }
    case 'scream': { const k = easeOut(smooth(42.65, 42.82, t)), j = 0.03 * Math.sin(t * 40) * k; place(bro, [0, 0.62, 0.1], 0, { lean: 0.2 - 0.3 * k, nx: 0.25 - 0.3 * k }); boxAt(0, 0.96, 1.02); bx.pie.visible = false; bx.broc.visible = t > 42.08; bx.open(2.25 * easeOut(smooth(42.0, 42.3, t))); arm(bro, 'R', [-0.55 + j, 1.15 + 0.3 * k, 0.28], v3(-1, -1, 0)); arm(bro, 'L', [0.52 + j, 1.15 + 0.3 * k, 0.28], v3(1, -1, 0)); W.torch.visible = true; W.torch.position.copy(hand(bro, 'R')).divideScalar(S); W.torch.lookAt(M(0, 1.0, 0.95)); face(bro, k > 0.4 ? 'scream' : 'happy', t, { open: 1 }); break; }
    case 'closet': { if (t < 48.65) { place(boy, [0, 0, -0.35]); const L = (a, b) => smooth(a, a + 0.12, t) * (1 - smooth(b, b + 0.12, t)); arm(boy, 'R', loc(boy, -0.72, 1.15, 0.15), v3(0, -1, 0), L(46.2, 47.0)); arm(boy, 'L', loc(boy, 0.72, 1.15, 0.15), v3(0, -1, 0), L(46.55, 47.0)); const c = L(47.05, 47.6); arm(boy, 'R', loc(boy, -0.5, 1.8, 0.1), v3(-1, 0, 0), c); arm(boy, 'L', loc(boy, 0.5, 1.8, 0.1), v3(1, 0, 0), c); if (t > 47.9) eat(boy); face(boy, t > 47.9 ? 'happy' : 'grin', t); } else { floorSit(boy, [0, 0, -0.35], 0); eat(boy); arm(boy, 'L', loc(boy, 0.46, 0.5, 0.2)); face(boy, t % 0.5 < 0.25 ? 'happy' : 'cute', t); } break; }
    case 'dadhall': place(dad, [0.35, 0.02, lerp(-2.95, -2.1, easeInOut(smooth(50.0, 50.6, t)))], lerp(0, PI / 2 - 0.35, smooth(50.35, 50.65, t)), { lean: 0.1 * smooth(50.9, 51.3, t), ny: t > 51 ? 0.12 * Math.sin(t * 4) : 0 }); if (t < 50.5) walk(dad, t, 10, 0.4); arm(dad, 'L', [0.98, 1.0, -2.46], v3(0, -1, 0), smooth(50.6, 50.85, t)); face(dad, 'suspicious', t); break;
    case 'tuck': if (t < 53.45) { place(boy, [0.8, 0, 0.0], -PI / 2 + 0.6, { lean: 0.3, nx: 0.2 }); const s = 0.12 * Math.sin(t * 9); arm(boy, 'R', [0.2, 0.75, 0.1 + s]); arm(boy, 'L', [0.3, 0.72, 0.5 - s]); } else { const k = smooth(53.45, 53.95, t); place(boy, [lerp(0.8, 1.4, k), 0, lerp(0.3, -2.3, k)], lerp(-PI / 2, -PI, smooth(53.4, 53.55, t)) - 0.2 * (1 - k)); walk(boy, t, 17, 0.8); } face(boy, 'nervous', t); break;
    case 'dadin': place(dad, [0.15, 0, lerp(-0.6, -0.3, easeOut(smooth(54.15, 54.4, t)))], 0, { lean: 0.15, ny: -0.35 }); arm(dad, 'R', [-0.4, 1.15, 0.0], v3(-1, -1, 0)); face(dad, 'happy', t); break;
    case 'night': guyAt({ nx: -0.25, ny: t > 57.3 ? 0.5 * Math.sin(t * 2.6) : 0 }); face(guy, 'shocked', t); break;
    case 'flush': bw([1.8, FY, -0.5], 0.05); holdBox(boy, bx, { y: 0.92, f: 0.55 }); face(boy, 'shocked', t, { open: 1 }); break;
    case 'fam1': case 'fam2': case 'famw': { const F = { open: 1 }; place(bro, [-2.0, 3.62, -0.5], 0); arm(bro, 'R', [-2.42, 4.4, 0.02]); arm(bro, 'L', [-1.65, 4.15, -0.1]); face(bro, 'shocked', t, F); place(mom, [-0.95, 0.4, -0.5], 0, { ny: 0.35 }); arm(mom, 'R', [-1.42, 1.6, 0.02]); arm(mom, 'L', [-0.5, 1.2, -0.05]); face(mom, 'shocked', t, F); place(dad, [-3.15, 0.3, -0.5], 0, { ny: -0.35 }); arm(dad, 'R', [-3.6, 1.6, 0.02]); arm(dad, 'L', [-2.75, 1.2, -0.05]); face(dad, 'scared', t, F); bw([1.95, FY, -0.45], 0, { ny: 0.3 }); arm(boy, 'R', [1.65, 4.6, 0.02]); arm(boy, 'L', [2.2, 4.2, -0.05]); face(boy, 'shocked', t, F); hp(); W.handsF = [bro, mom, dad].map((c) => hand(c, 'R').divideScalar(S)); guyAt({ nx: -0.25 }); face(guy, 'shocked', t); break; }
  }
}
const LAMPS = { B: [[-1.8, 1.9, 0.4], [1.8, 1.4, -0.8], [0, 2.4, 1]], B2: [[-0.2, 1.6, -0.9], [1.4, 2, 0.8], [0, 2.4, 1.2]], P: [[-1.7, 1.3, 1.6], [1.5, 2, -0.5], [0, 2.3, 1]], R: [[1.1, 1.5, -1.0], [-1.2, 2, 0.4], [0, 2.4, 1]], R2: [[-1.6, 1.8, 0], [1.4, 1.6, -0.6], [0, 0.6, 1.2]], H: [[-0.1, 2.35, -1.6], [-0.2, 2.2, 0.8], [0.4, 1.2, 1.6]], T: [[0.6, 2.6, 0.8], [0, 3.4, -2], [0, 1, 2]], K: [[0, 2.3, 0.9], [-1.6, 1.8, -0.4], [0, 1.35, 1.3]], C: [[0, 2.15, 0.2], [0.4, 1.4, 1.4], [-0.5, 0.8, 1.5]], DD: [[0.3, 2.1, -0.9], [-0.6, 1.7, 1.2], [0.8, 1, 1.6]], Y: [[0.9, 2.2, 1.0], [-2, 1.6, 2], [0.7, 0.3, 0.4]] };
function renderAt(t) {
  let sh = shotAt(W.shots, t); const nm = sh.name, X = W.sets, ext = sh.set === 'E' || sh.set === 'Y';
  applyEnv(ctx, { ...(ext ? NIGHT : ROOM), ...(sh.sd ? { sunDir: sh.sd } : {}) });
  for (const k in X) X[k].u.visible = k === sh.set || (!!sh.two && k === 'P'); X.P.u.position.copy(sh.two ? M(0, -3.35, 0) : v3(0, 0, 0));
  const par = X[sh.set].m; for (const o of [W.pbox, W.slice, W.butter, W.torch, W.torchB, W.car]) if (o.parent !== par) par.add(o);
  W.fanX = -0.5; W.scene.updateMatrixWorld(true); poses(t, nm);
  // ---- props inside
  W.slab.visible = !!sh.two; W.chair.visible = nm === 'smell' || nm === 'wall'; W.doorWall.visible = nm === 'sausage'; W.boyDoor.rotation.y = -0.5 * easeOut(smooth(31.8, 32.4, t)); W.fanB.visible = t > 22.8; W.fanB.position.x = W.fanX; W.fanB.blades.rotation.z = t * (t > 24 ? 14 : 2); W.ductB.visible = t > 24.45; 
  const car = W.car; car.visible = /sausage|chase|stairs|flap/.test(nm); car.rotation.set(0, 0, 0); car.sg.rotation.x = 0.4 * Math.sin(t * 9); if (nm === 'sausage') { car.position.set(-0.3, 0.03, 0.62); car.rotation.y = 0.5; }
  const dog = W.dog; dog.visible = /^(dog|scratch|chase|stairs|flap)$/.test(nm); dog.rotation.set(0, 0, 0, 'YXZ'); dog.scale.setScalar(S * W.dogS); W.dogBed.visible = nm !== 'chase' && nm !== 'dadhall'; let dm = 0, clip = 'Idle';
  if (nm === 'dog') { const k = easeInOut(smooth(28.05, 28.35, t)); dog.position.copy(M(0, lerp(0.14, 0.2, k), -0.1)); if (k < 1) dog.position.y -= 0.22 * S * (1 - k); dog.rotation.y = lerp(1.0, 0.5, k); dm = t; }
  if (nm === 'scratch') { dog.position.copy(M(0.4, 0.12, -2.1)); dog.rotation.set(-0.55, PI / 2, 0, 'YXZ'); dog.position.x += 0.02 * S * Math.sin(t * 24); dm = t; }
  if (nm === 'chase') { const k = (t - 33.1) / 0.62; car.position.set(0.1 + 0.12 * Math.sin(t * 9), 0.02, lerp(-1.1, 2.5, k)); dog.position.copy(M(-0.1, 0.02, lerp(-3.0, 0.7, k))); dm = t * 1.3; clip = 'Run'; }
  if (nm === 'stairs') { const k = (t - 33.72) / 0.58, zc = lerp(-1.3, 1.9, k), zd = zc - 1.6, h = (z) => Math.max(0, -z) * 0.643 + (z < 0 ? 0.2 : 0); car.position.set(0, h(zc) + 0.03 + 0.07 * Math.abs(Math.sin(t * 30)), zc); car.rotation.x = zc < 0 ? 0.5 : 0; dog.position.copy(M(-0.05, h(zd) + 0.04 + 0.06 * Math.abs(Math.sin(t * 24)), zd)); dog.rotation.x = zd < 0 ? 0.45 : 0; dm = t * 1.3; clip = 'Run'; }
  if (nm === 'flap') { const run = (d) => v3(0.7 - 5.6 * easeIn(clamp((d - 0.2) / 1.1)), 0.02, lerp(-0.7, 2.0, smooth(0, 0.35, d))), yaw = (d) => { const a = run(d), b = run(d + 0.04); return b.distanceTo(a) < 1e-4 ? 0 : Math.atan2(b.x - a.x, b.z - a.z); }; car.position.copy(run(t - 34.22)); car.rotation.y = yaw(t - 34.22); dog.position.copy(run(t - 34.72)).multiplyScalar(S); dog.rotation.y = yaw(t - 34.72); dm = t * 1.4; clip = 'Run'; W.flap.rotation.x = -1.25 * smooth(34.22, 34.3, t) * (1 - smooth(35.3, 35.5, t)); }
  if (dog.visible) { for (const k in W.clips) W.clips[k].setEffectiveWeight(k === clip ? 1 : 0); W.mixer.setTime(dm); if (nm === 'scratch') for (const [n, sg] of [['LeftFrontUpLeg', 1], ['RightFrontUpLeg', -1]]) if (W.bones[n]) W.bones[n].rotation.x -= 0.5 + 0.35 * sg * Math.sin(t * 24); dog.updateMatrixWorld(true); }
  W.b2door.rotation.y = t < 53.95 ? -1.6 : -1.6 * (1 - easeIn(smooth(53.95, 54.12, t))); W.duvetR.visible = !(nm === 'browake' && t > 15.32); W.duvetR2.visible = !W.duvetR.visible;
  W.egg.forEach((e, i) => { const t0 = [46.35, 46.65, 47.2, 47.35][i]; e.visible = t > t0; e.scale.y = 0.6 + 0.4 * easeOut(smooth(t0, t0 + 0.14, t)); });
  // ---- outside, and the lamps
  if (sh.set === 'E') {
    const late = t > 55, on = t > 12.12 ? 1 : 0, sw = nm === 'famw' ? 0.5 * Math.sin(t * 4) : nm === 'squeak' ? 0.2 * Math.sin(t * 5) : 0; W.rig.set(basketY(t), W.handP, sw); W.rigs.forEach((r, i) => { r.visible = late; r.set(t < 60.2 ? 0.05 : [2.9, 0.6, 0.6][i], W.handsF[i], t > 62.6 ? 0.4 * Math.sin(t * 4.3 + i) : 0); });
    W.arr[0].set(t < 10.35 ? 0 : clamp((t - 10.35) / 1.7), on, t); for (const i of [1, 2, 3]) W.arr[i].set(late ? 1 : 0, 1, t); W.fanE.visible = W.ductE.visible = t > 25; W.fanE.blades.rotation.z = t * 13; W.ductE.grow(t < 55 ? easeOut(smooth(25.3, 26.2, t)) : 1); W.sashR.visible = !/secret|squeak|butter/.test(nm); W.sashL.visible = nm !== 'squeak';
    const L = [[on ? [2.6, 3.1, 1.0] : [2.1, 5.3, -1.2], '#ffcf8a', on ? 14 : 18], [late ? [-3.4, 3.6, 1.2] : [-2.1, 5.2, -1.2], late ? '#ffe0a0' : '#ffb05a', 12], [late ? [0.6, 1.8, 1.2] : nm === 'guycu' ? [-0.8, 2.2, 3.0] : [2.1, 5.4, -0.9], late ? '#ff9ac0' : '#ffb868', nm === 'guycu' ? 26 : 10]]; L.forEach(([p, c, i], k) => { W.pl[k].position.copy(M(...p)); W.pl[k].color.set(c); W.pl[k].intensity = i; }); if (nm === 'broarrow') { W.pl[0].position.copy(M(-1.3, 4.7, 1.1)); W.pl[0].intensity = 10 + 4 * Math.sin(t * 5); }
  } else LAMPS[sh.set].forEach((p, i) => { W.pl[i].position.copy(M(...p)); W.pl[i].color.set('#ffcd94'); W.pl[i].intensity = [14, 8, 5][i] * ({ B: 2.2, B2: 1.3, P: 0.7, K: 0.7, C: 0.7, DD: 0.7, R: 0.85 }[sh.set] || 1); });
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  ctx.sky.mesh.position.copy(sh.pos);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), d = 5 * S; W.rim.position.copy(sh.look).addScaledVector(fw, d).addScaledVector(rt, d).add(v3(0, d * 0.9, 0)); W.rim.target.position.copy(sh.look); W.rim.target.updateMatrixWorld(); W.rim.intensity = ext ? 0.9 : 0.5; }
  let afx = {}; for (const [a, b, g] of [[3.66, 3.9, 0], [21.58, 21.8, 0], [33.15, 34.28, PI / 2], [61.76, 62.1, PI / 2]]) if (t > a && t < b) afx = { streak: 0.5, angle: g, streakColor: 'rgba(255,238,208,.5)' };
  if (t >= 42.82 && t < 42.82 + 1 / 60) afx = { impact: 1, cx: 0.5, cy: 0.45 }; if (t > 42.85 && t < 43.4) afx = { focus: 0.5, cx: 0.5, cy: 0.45 }; W.fxA.set(t, afx); W.cm.set({});
  frame(ctx, t, sh, { steady: true, shake: sh.shake || 0, shadowSpan: /^(guy|night|famw)$/.test(nm) ? 40 : 18, captionsOff: ctx.dur - 0.02 });
  // ---- the 2D layer
  const ov = W.ov, g = ov.g; ov.clear(); if (Q.get('noov')) return nm;
  const pr = (p) => { const q = (Array.isArray(p) ? M(...p) : p.clone()).project(ctx.camera); return [(q.x * 0.5 + 0.5) * 1080, (-q.y * 0.5 + 0.5) * 1920]; };
  const pop = (a, b) => { if (t < a || t > b) return 0; const k = clamp((t - a) / 0.22); return easeOut(k) * (1 + 0.25 * Math.sin(k * PI)) * (1 - smooth(b - 0.12, b, t)); };
  const emo = (n, x, y, px, k) => { if (k <= 0) return; const s = px * k; g.drawImage(W.emo[n], clamp(x, 110, 970) - s / 2, y - s / 2 + 5 * Math.sin(t * 6), s, s); };
  const head = (c, dx = 0, dy = 0) => { const [x, y] = pr(W.headP(c)); return [x + dx, y + dy]; };
  const burst = (x, y, r, k, n = 6, a0 = -PI, a1 = 0) => { if (k <= 0) return; g.lineCap = 'round'; for (const [c, w] of [['rgba(70,36,8,.7)', 20], ['#fff4dc', 12]]) { g.strokeStyle = c; g.lineWidth = w * Math.min(1, r / 120); for (let i = 0; i < n; i++) { const a = lerp(a0, a1, i / (n - 1)), r1 = r * (1 + 0.12 * Math.sin(t * 22 + i)), r2 = r1 + r * 0.5 * k; g.beginPath(); g.moveTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); g.lineTo(x + Math.cos(a) * r2, y + Math.sin(a) * r2); g.stroke(); } } };
  const steam = (pts, k) => { if (k <= 0) return; const N = 60, at = (u) => { const f = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), w = f - i; return [lerp(pts[i][0], pts[i + 1][0], w), lerp(pts[i][1], pts[i + 1][1], w)]; }; g.lineCap = g.lineJoin = 'round'; for (const o of [-26, 0, 26]) for (const [c, w] of [['rgba(120,64,16,.4)', 13], ['#fff6e2', 7]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= N * k; i++) { const u = i / N, [x, y] = at(u), [x2, y2] = at(Math.min(1, u + 0.02)), [x0, y0] = at(Math.max(0, u - 0.02)), l = Math.hypot(x2 - x0, y2 - y0) || 1, n = o + 16 * Math.sin(u * 22 - t * 7); g.lineTo(x - (y2 - y0) / l * n, y + (x2 - x0) / l * n); } g.stroke(); } };
  const qm = (x, y, px, k) => { if (k > 0.02) ov.text('?', x, y, px * k, '#ff4a24', '#fff0d4', 14); }, UP = [-PI * 0.92, -PI * 0.08], mp = (o) => o.getWorldPosition(v3());
  if (nm === 'secret') { emo('smirk', ...head(W.boy, 170, -170), 140, pop(5.3, 6.3)); const p = pr([2.1, 4.15, 0]); steam([[p[0] + 10, p[1] - 40], [p[0] - 40, p[1] - 200], [p[0] + 20, p[1] - 400]], smooth(6.15, 6.7, t)); }
  if (nm === 'guy') qm(...head(W.guy, 20, -150), 170, pop(7.2, 8.03)); if (nm === 'guycu') qm(...head(W.guy, 250, -250), 190, pop(8.3, 9.5));
  if (nm === 'lights') emo('sparkles', ...head(W.boy, 130, -150), 130, pop(12.15, 13.1));
  if (nm === 'squeak') { const p = pr([PX, PY, PZ]); burst(p[0], p[1], 130, pop(13.85, 14.45), 4, -0.8, 0.8); burst(p[0], p[1], 130, pop(13.95, 14.45), 3, PI - 0.7, PI + 0.7); }
  if (nm === 'browake') { const h = head(W.bro); burst(h[0], h[1] - 20, 200, pop(15.42, 15.92), 7, ...UP); emo('eyes', h[0] + 60, h[1] - 350, 170, pop(15.45, 15.92)); }
  if (nm === 'butter') emo('smirk', ...head(W.boy, 190, -90), 140, pop(16.6, 17.5));
  if (nm === 'bro2') { const h = head(W.bro), k = t - 18.8; ov.text('Z', h[0] + 150, h[1] - 170 - 30 * k, 90, '#fff4dc', '#3a2008', 10); ov.text('z', h[0] + 230, h[1] - 270 - 40 * k, 70, '#fff4dc', '#3a2008', 10); }
  if (nm === 'smell') { const p = pr(mp(W.slice)); steam([[p[0], p[1] - 20], [p[0] - 150, p[1] - 260], [p[0] + 120, p[1] - 520], [p[0] + 40, -60]], smooth(19.95, 20.7, t)); }
  if (nm === 'par2' && t < 21.58) { const h = head(W.mom); steam([[h[0] + 330, -50], [h[0] + 240, 300], [h[0] + 60, h[1] - 330], [h[0] + 10, h[1] - 60]], smooth(20.85, 21.3, t)); emo('nose', h[0] + 240, h[1] - 220, 130, pop(21.1, 21.58)); }
  if (nm === 'bro3') { const h = head(W.bro); steam([[-50, 300], [200, 380], [h[0] - 160, h[1] - 160], [h[0] - 30, h[1] - 10]], smooth(21.78, 22.25, t)); emo('nose', h[0] + 160, h[1] - 220, 140, pop(22.05, 22.85)); }
  if (nm === 'fan') { emo('sparkles', ...head(W.boy, -170, -200), 130, pop(24.1, 24.9)); const a = pr([0.9, 1.0, -0.6]), b = pr([-0.45, 1.3, -1.4]); steam([[a[0] + 250, a[1] + 60], [a[0], a[1] + 180], [b[0] - 100, b[1] + 160], b], smooth(24.95, 25.5, t)); }
  if (nm === 'roof') { const p = pr(W.ductTop); steam([[p[0], p[1] - 10], [p[0] - 60, p[1] - 180], [p[0] + 60, p[1] - 380], [p[0] - 20, p[1] - 640]], smooth(26.15, 26.9, t)); }
  if (nm === 'dog') { const p = pr(mp(W.bones.Head || W.dog)); steam([[1130, 420], [760, 420], [p[0] - 40, p[1] - 420], [p[0], p[1] - 90]], t < 28.4 ? smooth(27.45, 27.85, t) : 0); emo('nose', p[0] + 140, p[1] - 190, 140, pop(28.2, 28.88)); }
  if (nm === 'scratch') { const p = pr(mp(W.bones.Head || W.dog)); burst(p[0] + 60, p[1], 130, pop(29.0, 29.7), 5, -1.9, 0.5); const k = pop(29.1, 29.7); if (k > 0.02) ov.text('!', p[0] - 90, p[1] - 220, 170 * k, '#ff4a24', '#fff0d4', 16); }
  if (nm === 'alarm') burst(...head(W.boy, 0, -20), 260, pop(29.86, 30.27), 7, ...UP);
  if (nm === 'hunt') emo('magnify', ...head(W.bro, 200 + 30 * Math.sin(t * 4), -130), 140, pop(37.4, 38.55));
  if (nm === 'scream') { const h = head(W.bro); burst(h[0], h[1] - 20, 270, pop(42.86, 43.5), 7, ...UP); emo('scream', h[0] + 280, h[1] - 300, 170, pop(42.9, 43.8)); }
  if (nm === 'mom') { const h = head(W.mom); burst(h[0], h[1] - 20, 200, pop(43.95, 44.45), 5, ...UP); qm(h[0] + 220, h[1] - 250, 150, pop(43.95, 44.45)); }
  if (nm === 'wall') { const [x, y] = head(t < 45.15 ? W.boy : W.mom); for (let i = 0; i < 3; i++) { const u = (t * 1.8 + i / 3) % 1; g.strokeStyle = `rgba(255,240,210,${0.95 * (1 - u)})`; g.lineWidth = 9; g.beginPath(); g.arc(x, y, 90 + 150 * u, 0, 7); g.stroke(); } qm(...head(W.mom, 60, -190), 130, pop(45.2, 45.73)); }
  if (nm === 'closet') emo('party', ...head(W.boy, 160, -210), 150, pop(48.35, 49.6));
  if (nm === 'dadhall') emo('eyes', ...head(W.dad, 40, -220), 140, pop(50.9, 52.35));
  if (nm === 'tuck') emo('shush', ...head(W.boy, 110, -180), 140, pop(53.55, 53.95));
  if (nm === 'night') emo('oh', ...head(W.guy, 130, -150), 130, pop(57.4, 60.1));
  if (nm === 'flush') emo('flushed', ...head(W.boy, 40, -300), 160, pop(60.35, 61.07));
  if (nm === 'famw') for (const c of [W.boy, W.bro, W.mom, W.dad]) burst(...head(c), 62, pop(62.7, 63.95), 5, ...UP);
  return nm;
}
export async function setup() {
  const AV = { boy: 'farm_jake_blue', bro: 'farm_ep30_boy', dad: 'farm_lumber_joe', mom: 'farm_ep35_nora', guy: 'farm_red_kid' };
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) }); const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.1; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '80px', top: '1330px', webkitTextStroke: '14px #000', textShadow: '0 6px 0 rgba(0,0,0,0.5)' }); ctx.capFade = false;
  await loadAlti(['neutral', 'shocked', 'scared', 'terrified', 'scream', 'nervous', 'focused', 'happy', 'grin', 'smirk', 'smug', 'cute', 'skeptic', 'suspicious', 'sleepy', 'blink']);
  await loadPF(['grass-tuft-62e90c', 'broadleaf-oak-997c22', 'oak-tree-50ee7c', 'wildflower-68d3a1', 'wooden-fence-section-d72055', 'wall-lantern-abf2b1', 'berry-bush-ee4812', 'flower-bed-708e73', 'rental-scooter-031ee2', 'broccoli-69c8b6', 'office-chair-7c9874', 'base-cabinet-run-71d050', 'wardrobe-f3b2f2', 'bedside-table-3f2b80', 'chest-of-drawers-cbe3e7', 'floor-houseplant-8fad17', 'table-lamp-e25998', 'floor-lamp-f0ba3f', 'flat-screen-television-97b1f3', 'fridge-freezer-fb9b5a', 'pupil-backpack-d9b5fb', 'basil-pot-125949', 'open-kitchen-shelf-f751de', 'microwave-oven-7f60d4', 'toaster-0d6c5c']);
  U.skinGlow = 0.1;
  const mk = (av, sc, skin, ph) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: 1 }); c.alti = c.alti || true; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); jointify(c); c.sc = 1; c.ph = ph; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const l = c.root.worldToLocal(c.arms[0].getWorldPosition(v3())).x > 0; c.sd = { L: l ? 0 : 1, R: l ? 1 : 0 }; const hb = new THREE.Box3().setFromObject(c.head); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3())); c.topY = hb.max.y; c.sc = sc; console.warn('CAST', av, 'top', (hb.max.y / S).toFixed(2), 'hip', (c.hipY / S).toFixed(2), JSON.stringify(Object.fromEntries(Object.entries(c.J).filter(([, x]) => typeof x === 'number').map(([k, x]) => [k, +(x / S).toFixed(2)])))); return c; };
  W.boy = mk(AV.boy, 0.97, '#f2c79a', 0.3); W.bro = mk(AV.bro, 0.74, '#f2c79a', 0.9); W.dad = mk(AV.dad, 1.02, '#eabb8c', 0.5); W.mom = mk(AV.mom, 0.96, '#f2c79a', 0.1); W.guy = mk(AV.guy, 0.98, '#eabb8c', 0.7); W.cast = [W.boy, W.bro, W.dad, W.mom, W.guy];
  W.headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(c.eyeL.clone()); };
  { // the delivery cap, fitted over the hair's vertices
    const c = W.guy; c.sc = 1; rs(c); c.root.updateMatrixWorld(true); const pts = [], v = v3(); c.neck.traverse((o) => { if (!o.isMesh) return; const pa = o.geometry.attributes.position; for (let k = 0; k < pa.count; k++) { v.fromBufferAttribute(pa, k); pts.push(c.neck.worldToLocal(o.localToWorld(v.clone()))); } }); c.sc = 0.98; const top = Math.max(...pts.map((p) => p.y)), yb = top - 0.18 * S, up = pts.filter((p) => p.y > yb), bb = new THREE.Box3().setFromPoints(up), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, hx = (bb.max.x - bb.min.x) / 2, hz = (bb.max.z - bb.min.z) / 2, hy = top - yb; let k = 1; for (const p of up) k = Math.max(k, Math.hypot((p.x - cx) / hx, (p.y - yb) / hy, (p.z - cz) / hz)); k = Math.min(k, 1.35) * 1.03; const h = D.cap(); h.position.set(cx, yb, cz); h.scale.set(hx * k, hy * k, hz * k); c.neck.add(h); }
  const X = await buildSets(W, scene);
  // ---- carried props
  W.pbox = D.pizzaBox(); W.slice = D.slice(); W.butter = new THREE.Group(); rbox(0.1, 0.07, 0.16, 0.012, std('#ffdf5a', { roughness: 0.3 }), 0, 0, 0, W.butter); rbox(0.104, 0.074, 0.08, 0.012, std('#f6f0e0'), 0, 0, -0.045, W.butter); W.butter.rotation.x = 0.8; W.torch = D.flash(); W.torchB = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ color: '#ffd88a', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, map: T7.softTex })); W.torchB.rotation.x = -PI / 2; W.torchB.renderOrder = 3; W.torchB.userData.noAO = true; W.car = D.toyCar(); for (const o of [W.pbox, W.slice, W.butter, W.torch, W.torchB, W.car]) X.E.m.add(o);
  { const gl = await new GLTFLoader().loadAsync('/web/assets/polyfork/farm-dog-723730.glb'); W.dog = gl.scene; scene.add(W.dog); W.dogS = 1.1; W.bones = {}; W.mixer = new THREE.AnimationMixer(W.dog); W.clips = {}; gl.animations.forEach((a) => { W.clips[a.name] = W.mixer.clipAction(a); W.clips[a.name].play(); }); const col = new THREE.Color(), hsl = {}; W.dog.traverse((o) => { if (o.name) W.bones[o.name] = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const ca = o.geometry.attributes.color; if (ca) { for (let i = 0; i < ca.count; i++) { col.setRGB(ca.getX(i), ca.getY(i), ca.getZ(i)); col.getHSL(hsl); if (hsl.l > 0.12 && hsl.l < 0.5) { col.set('#d08a44'); ca.setXYZ(i, col.r, col.g, col.b); } } ca.needsUpdate = true; } } }); console.warn('DOG', Object.keys(W.bones).join(' '), Object.keys(W.clips)); }
  W.emo = {}; await Promise.all(['smirk', 'eyes', 'nose', 'party', 'shush', 'oh', 'flushed', 'scream', 'sparkles', 'magnify'].map(async (n) => { const s = (await (await fetch(`/web/assets/emoji938/${n}.svg`)).text()).replace('<svg ', '<svg width="256" height="256" '); const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s); await im.decode(); W.emo[n] = im; }));
  W.pl = [0, 1, 2].map(() => { const l = new THREE.PointLight('#ffb768', 8, 7 * S, 1.3); scene.add(l); return l; }); W.rim = new THREE.DirectionalLight('#ffd0a0', 0.6); scene.add(W.rim, W.rim.target);
  W.ov = overlay(); W.fxA = installActionFX(ctx); W.cm = installColorMono(ctx); W.shots = shots(); window.__ep938 = { W, THREE, ctx };
  return expose(ctx, renderAt, 6.5, {});
}
