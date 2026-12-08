// ep957 "The Super Football Built by Soldiers": a shot-for-shot remake of YouTube m2Gtkt-rbvI (The Gmod Player, 16.8 s, 9:16) on its
// ORIGINAL audio (tools/ep957/mkep.py). A GI paints a football like a watermelon, cuts the top off, hides grenades in it and leaves it
// in a melon field; a hungry enemy soldier lifts it. Warm golden-hour light. Four shots, the source's cuts: 0 / 8.55 / 11.77 / 15.64.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (metres)  ?dbghelm=gi|en,<deg>
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import * as T7 from '../engine/toaster769.js';
import * as TR from '../engine/tree927.js';
import * as ME from '../engine/melon957.js';

const { S, M, hash } = T7;
const EPID = 'ep957', AV = 'farm_ep34_soldier_a';
let ctx; const W = {};
const Q = new URLSearchParams(location.search), qn = (k, d) => +(Q.get(k) ?? d);
const R = 0.2, GB = v3(0, 0.115, 0.55);              // the ball: radius, its spot on the ground (m)
const CUT2 = 8.55, CUT3 = 11.77, CUT4 = 15.635;

const ENV = { ...DAY, ...P({ top: '#3a86ea', horizon: '#ffdca0', haze: '#ffe4b4', sunColor: '#ffd6a2', hemiSky: '#e8e2d8', hemiGround: '#8a6a44' }),
  sunDir: v3(-0.55, 0.62, 0.6), sunI: qn('sun', 2.6), hemiI: qn('hemi', 0.95), amb: 0.1, envI: 0.4, bounce: 0.35, exposure: qn('ex', 1.06),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.06), contrast: qn('con', 1.1), clarity: 0, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (ep927's rig)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
// keyed values: [[t, ...numbers]] eased between keys
function keys(t, ks) { if (t <= ks[0][0]) return ks[0].slice(1); for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const a = ks[i - 1], b = ks[i]; const x = (t - a[0]) / (b[0] - a[0]), u = x * x * (3 - 2 * x); return a.slice(1).map((v, j) => lerp(v, b[j + 1], u)); } return ks[ks.length - 1].slice(1); }
const keyV = (t, ks) => v3(...keys(t, ks));
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY ?? 2; c.hips.position.z = 0; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  c.root.updateMatrixWorld(true);
  const A = a, B = b, S0 = pivot.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A - B) + 0.02, A + B - 0.004);
  const al = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), phi = Math.PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = pivot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) pivot.quaternion.copy(ql); else pivot.quaternion.slerp(ql, k);
  joint.rotation.x = lerp(joint.rotation.x, -phi, k);
}
const arm = (c, sd, T0, pole = v3(0, -1, 0.4), k = 1) => ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, T0, pole, k);
// a leg bends the other way: the knee's pole forward
const leg = (c, sd, T0, pole) => ik(c, c.legs[sd], c.knee[sd], c.J.thigh, c.J.shin, T0, pole, 1);
const handOf = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.95, 0)); };
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw)), rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.noBlink ? false : blinkAt(t, ph) }); }
// stand <-> kneel (k 0..1) at p (metres), facing yaw
function stance(c, p, yaw, k, lean) {
  const H = lerp(c.hipY / S, qn('kh', 0.42), k); c.root.position.copy(M(p.x, p.y + H, p.z)); c.root.position.y -= c.hipY; c.root.rotation.y = yaw; c.torso.rotation.x = lean; c.root.updateMatrixWorld(true);
  if (k > 0.01) { const f = fwd(yaw), s = rgt(yaw); for (const i of [0, 1]) { const side = i === c.leftSide ? -1 : 1; const ft = M(p.x, p.y, p.z).add(f.clone().multiplyScalar(lerp(0, -0.33, k) * S)).add(s.clone().multiplyScalar(side * lerp(0.13, 0.17, k) * S)); ft.y = M(0, p.y + lerp(0.06, 0.12, k), 0).y; leg(c, i, ft, f.clone().add(v3(0, -k * 1.2, 0))); } }
}

// ---- the ball's centre (m) and tilt, as functions of t
const HELD = [-0.13, 0.95, 0.4];
function ballAt(t) {
  if (t < CUT2) { const p = keyV(t, [[0, ...HELD], [6.75, ...HELD], [7.15, -0.1, 0.74, 0.46], [7.5, -0.04, 0.44, 0.52], [8.0, GB.x, GB.y, GB.z]]);
    p.y += t < 6.7 ? 0.012 * Math.sin(t * 3) : 0;
    return { p, rx: keys(t, [[0, 0], [5.0, 0], [5.6, 0.25], [6.2, 0.3], [6.7, 0.95], [7.1, 0.95], [7.9, Math.PI]])[0], ry: 0 }; }
  const lift = t > CUT3 ? keys(t, [[13.75, 0], [14.25, 0.28], [14.6, 0.4]])[0] : 0;
  return { p: v3(GB.x, GB.y + lift, GB.z), rx: Math.PI, ry: 0 };
}

// ---- cameras
function shots() {
  const cam = (ks) => (u, t) => { const k = keys(t, ks); return { pos: M(k[0], k[1], k[2]), look: M(k[3], k[4], k[5]), fov: k[6] }; };
  const Sx = [
    ['paint', 0, cam([[0, 0.1, 1.25, 2.4, 0, 1.08, 0, 44], [0.7, 0.12, 1.25, 3.0, 0, 1.04, 0, 44], [2.4, 0.05, 1.22, 2.75, 0, 1.06, 0, 44], [3.6, 0, 1.28, 2.65, 0, 1.05, 0, 44], [5.2, 0, 1.3, 2.75, 0, 1.04, 0, 44], [6.1, -0.02, 1.5, 2.3, -0.04, 1.05, 0, 44], [6.8, 0, 1.4, 2.6, 0, 1.0, 0, 44], [7.4, 0, 1.25, 3.0, 0, 0.75, 0.1, 46], [8.05, 0.1, 1.5, 5.2, 0, 0.75, 0.2, 46], [8.55, 0.1, 1.65, 5.7, 0, 0.75, 0.2, 46]])],
    ['xray', CUT2, cam([[8.55, 0.05, 0.42, 2.5, 0, 0.62, 0.3, 44], [9.3, 0.0, 0.26, 1.5, 0, 0.1, 0.5, 42], [9.8, -0.03, 0.24, 1.36, 0, 0.07, 0.55, 42], [10.45, 0.03, 0.24, 1.34, 0, 0.07, 0.55, 42], [10.85, 0.1, 1.1, 1.9, 0, 0.2, 0.5, 46], [11.2, 0.35, 2.5, 4.9, 0, 0.35, 0.0, 46], [11.77, 0.4, 2.65, 5.3, 0, 0.35, 0.0, 46]])],
    ['enemy', CUT3, cam([[11.77, 0.12, 0.5, 3.9, 0, 0.98, 0, 44], [12.5, -0.06, 0.5, 3.65, 0, 0.98, 0, 44], [13.35, 0.05, 0.6, 2.35, 0, 0.72, 0.3, 46], [13.9, 0.0, 0.62, 2.25, 0, 0.72, 0.3, 46], [14.35, 0, 0.5, 1.55, 0, 0.5, 0.5, 44], [14.7, 0, 0.46, 1.36, 0, 0.36, 0.55, 44], [15.2, 0, 0.46, 1.34, 0, 0.36, 0.55, 44], [15.635, 0.1, 0.9, 2.9, 0, 0.7, 0.3, 46]])],
    ['boom', CUT4, cam([[15.63, 0.2, 1.3, 4.4, 0, 0.95, 0.3, 48], [16.0, 0.4, 1.8, 6.2, 0, 1.25, 0.3, 48], [16.8, 0.45, 2.1, 7.0, 0, 1.45, 0.3, 48]])],
  ];
  return Sx.map(([name, t0, f], i) => ({ name, t0: () => t0, t1: () => (Sx[i + 1] ? Sx[i + 1][1] : 99), f }));
}

// ---- the GI
function poseGI(t) {
  const c = W.gi; rs(c); c.root.visible = t < CUT3; for (const k of ['brush', 'knife']) W[k].visible = false; W.handG.visible = false; if (!c.root.visible) return;
  const Rt = c.rightSide, Lf = c.leftSide, b = ballAt(t), bp = M(b.p.x, b.p.y, b.p.z);
  const kn = t < CUT2 ? ease(6.95, 7.6, t) : 1;
  const lean = t < CUT2 ? keys(t, [[0, 0.02], [6.9, 0.02], [7.5, 0.4], [8.0, 0.92], [8.55, 0.92]])[0] : keys(t, [[8.55, 0.0], [99, 0]])[0];
  stance(c, v3(0, 0, t < CUT2 ? 0.08 * kn : -0.02), 0, kn, lean);
  c.torso.rotation.z = kn < 0.5 ? 0.02 * Math.sin(t * 2.1) : 0;
  // the holding hand: under the ball; in the kneel it slides to the ball's side
  const slide = ease(6.55, 7.0, t), under = bp.clone().add(M(-0.25, -0.17, -0.02)), side = bp.clone().add(M(-R - 0.065, 0.02, -0.05));
  if (t < CUT2) arm(c, Rt, lp3(under, side, slide), v3(-0.8, -1, -0.1));
  // the working hand: paint, the cut, the cap away, grenades from behind, in they go
  const at = (x, y, z) => M(b.p.x + x, b.p.y + y, b.p.z + z);
  const rest = c.root.position.clone().add(M(0.5, 0.66, 0.1));
  let h = rest.clone(), pole = v3(0.9, -0.8, -0.2);
  if (t < 2.35) { const s = Math.sin(t * 11), q = Math.sin(t * 3.2); h = at(R + 0.15 + 0.03 * q, 0.03 + 0.1 * s, 0.1); }
  else if (t < 3.02) h = lp3(at(R + 0.15, 0, 0.1), at(R + 0.2, 0.2, 0.1), ease(2.35, 2.9, t));
  else if (t < 3.5) h = lp3(at(-0.05, R * 0.52 + 0.1, R + 0.16), at(R + 0.16, R * 0.52 + 0.08, 0.1), ease(3.05, 3.45, t));
  else if (t < 4.5) { const k = keys(t, [[3.5, 0.08, R + 0.1, 0.02], [3.7, 0.12, R + 0.18, 0.02], [4.1, 0.58, 0.06, 0.05], [4.45, 0.78, -0.5, -0.4]]); h = at(...k); }
  else if (t < 5.35) h = M(...keys(t, [[4.5, 0.52, 0.85, -0.12], [5.0, 0.48, 0.85, -0.2], [5.35, 0.58, 0.95, 0.1]]));
  else if (t < 6.75) h = at(...keys(t, [[5.35, 0.66, -0.08, 0.1], [5.65, 0.12, R + 0.2, 0.02], [5.98, 0.1, R + 0.18, 0.02], [6.2, 0.16, R + 0.28, 0.06], [6.7, 0.6, -0.22, -0.35]]));
  if (t < CUT2) { if (t > 6.75) h = lp3(rest, bp.clone().add(M(R + 0.065, 0.02, -0.05)), ease(6.95, 7.4, t)); arm(c, Lf, h, pole); }
  else for (const sd of [0, 1]) { const s = sd === Lf ? 1 : -1; arm(c, sd, M(s * 0.5, 0.36, 0.1), v3(s * 0.3, -0.3, -1)); }
  const hw = handOf(c, Lf);
  const aim = (o, to) => { o.visible = true; o.position.copy(hw); o.lookAt(to); };
  if (t < 2.75) aim(W.brush, bp); else if (t >= 2.95 && t < 3.5) aim(W.knife, M(b.p.x + (hw.x / S - b.p.x) * 0.4, b.p.y + R * 0.55, b.p.z + 0.02));
  // grenades in the hand until they drop
  if (t > 4.95 && t < 5.98) { W.handG.visible = true; W.handG.position.copy(hw).add(M(-0.05, -0.1, 0.02)); }
  // the cap rides with the hand
  W.cap.visible = t >= 3.5 && t < 4.5; if (W.cap.visible) { const k = ease(3.5, 3.75, t); W.cap.position.copy(lp3(bp, hw.clone().add(M(-0.02, -R - 0.02, 0.0)), k)); W.cap.rotation.set(0.1, 0, -0.5 * ease(3.8, 4.2, t)); }
  const look = keys(t, [[0, 0.08, -0.12], [1.6, 0.08, -0.12], [2.4, 0, 0], [2.9, 0.06, -0.06], [3.8, 0.0, 0], [4.4, 0, 0.55], [5.0, 0, 0.55], [5.4, 0.08, 0], [6.3, 0.05, 0], [6.9, 0, 0], [7.4, 0.2, 0], [8.5, 0.15, 0]]);
  if (t < CUT2) { c.neck.rotation.x = look[0]; c.neck.rotation.y = look[1]; } else c.neck.rotation.x = 0.2 + 0.2 * ease(10.6, 11.1, t);
  face(c, t < 1.9 ? 'focused' : t < 2.9 ? 'happy' : t < 3.5 ? 'focused' : t < 5.2 ? 'smug' : t < 6.2 ? 'focused' : 'smug', t);
}

// ---- the enemy and his two friends
function poseEnemies(t) {
  const on = t >= CUT3 && t < CUT4; W.en.forEach((c) => { c.root.visible = on; }); if (!on) return;
  const c = W.en[0]; rs(c); const Rt = c.rightSide, Lf = c.leftSide, b = ballAt(t);
  const k = ease(12.75, 13.35, t), z = lerp(-0.45, 0.08, ease(12.3, 12.95, t));
  const lean = keys(t, [[12.6, 0.05], [13.35, 0.85], [13.75, 0.85], [14.3, 0.1]])[0];
  stance(c, v3(0, 0, z), 0, k, lean);
  if (t > 12.3 && t < 12.95) { const p = Math.sin((t - 12.3) / 0.65 * Math.PI * 2); if (k < 0.02) { c.legs[0].rotation.x = p * 0.4; c.legs[1].rotation.x = -p * 0.4; } }
  const g = ease(12.95, 13.4, t);
  for (const sd of [0, 1]) { const s = sd === Lf ? 1 : -1; const idle = c.root.position.clone().add(M(s * 0.47, lerp(0.64, 0.66, k) + 0.02 * Math.sin(t * 3 + sd), 0.12)); const grip = M(b.p.x + s * (R + 0.045), b.p.y + 0.02, b.p.z - 0.04); arm(c, sd, lp3(idle, grip, g), v3(s, -0.5, -0.4)); }
  c.neck.rotation.y = t < 12.6 ? 0.3 * Math.sin((t - CUT3) * 3) : 0; c.neck.rotation.x = keys(t, [[11.8, 0.0], [12.6, 0.3], [13.4, 0.15], [14, 0.25]])[0];
  face(c, t > 14.6 ? 'shocked' : t > 12.5 ? 'smug' : 'sad', t, 0.4, { noBlink: t > 14.5 });
  for (const [i, x, zz, yw] of [[1, -1.0, -1.7, 2.4], [2, 1.1, -2.0, -0.7]]) { const e = W.en[i]; rs(e); stance(e, v3(x, 0, zz), yw + 0.15 * Math.sin(t * 1.4 + i), 0, 0.18); e.neck.rotation.x = 0.35; e.neck.rotation.y = 0.25 * Math.sin(t * 2 + i); face(e, 'sad', t, 0.6 * i);
    for (const sd of [0, 1]) e.arms[sd].rotation.x = 0.1 * Math.sin(t * 2 + sd + i); }
}

function renderAt(t) {
  let sh = shotAt(W.shots, t);
  applyEnv(ctx, ENV); ctx.pro.gtao.enabled = t < CUT4;   // AO would print the scene's edges through the smoke
  poseGI(t); poseEnemies(t);
  // the ball
  const b = ballAt(t), bp = M(b.p.x, b.p.y, b.p.z), u = W.ball.u, X = keys(t, [[8.8, 0], [9.15, 0.62], [10.45, 0.62], [10.75, 0], [14.35, 0], [14.6, 0.62], [15.35, 0.62], [15.6, 0.45]])[0];
  W.ball.visible = t < CUT4; W.ball.position.copy(bp); W.ball.rotation.set(b.rx, b.ry, 0);
  u.uP.value = keys(t, [[0, 0.22], [0.4, 0.38], [1.2, 0.5], [1.75, 0.64], [2.2, 1], [99, 1]])[0]; u.uLine.value = t < 3.5 ? keys(t, [[3.05, 0], [3.45, 1.02]])[0] : 0; u.uCut.value = t >= 3.5 ? 1 : 0; u.uX.value = X;
  W.ball.updateMatrixWorld(true); u.uXd.value.set(0, -0.12, 1).normalize().applyQuaternion(W.ball.quaternion.clone().invert());
  // the grenades: dropped into the held ball, then upright in the ball on the ground
  const red = keys(t, [[5.95, 0], [6.1, 1], [6.5, 1], [6.8, 0], [9.0, 0], [9.2, 1], [10.0, 1], [10.25, 0]])[0];
  const pin = [14.68, 14.82, 14.98];
  W.gren.forEach((g, i) => { g.visible = t >= 5.98 && t < CUT4 && !(t > 7.3 && t < 8.7 && X < 0.01); g.red(red); g.scale.setScalar(0.8);
    if (t < CUT2) { const dr = smooth(5.98, 6.15, t); const l = v3((i - 1) * 0.088, lerp(0.28, -0.02, dr * dr), 0.02).multiplyScalar(S); g.position.copy(l.applyQuaternion(W.ball.quaternion)).add(bp); g.quaternion.copy(W.ball.quaternion); g.rotateY(-Math.PI / 2); g.rotateX(0.1 * (i - 1)); }
    else { g.position.copy(bp).add(M((i - 1) * 0.09, -0.05, 0.08)); g.rotation.set(0.15, -1.2, 0.1 * (1 - i)); if (X < 0.01) g.visible = false; }
    // the ring and its wires
    const on = t >= 9.55 && t < CUT4, ring = g.ring; ring.position.set(0.05 * S, 0.07 * S, 0.05 * S); ring.rotation.set(0, 0.9, 0); g.updateMatrixWorld(true);
    const out = t > pin[i] ? easeOut(smooth(pin[i], pin[i] + 0.25, t)) : 0;
    const p0 = ring.getWorldPosition(v3()); if (out) { const p1 = p0.clone().add(M(0.02 * (i - 1), -0.075 * out, 0.07 * out)); ring.position.copy(g.worldToLocal(p1.clone())); ring.rotation.z = 1.2 * out; g.updateMatrixWorld(true); }
    const tip = ring.localToWorld(v3(0, -0.04 * S, 0)), gk = ease(9.55, 9.85, t);
    W.wires[i].forEach((w, j) => { w.visible = on && (X > 0.02 || t > 14.0) && t < CUT4; if (!w.visible) return; const a = M((i - 1) * 0.1 - 0.03 + (j ? 0.028 : -0.028), 0.0, 0.72); const e = lp3(tip, a, t < CUT3 ? gk : 1); w.position.copy(tip).add(e).multiplyScalar(0.5); w.quaternion.setFromUnitVectors(v3(0, 1, 0), e.clone().sub(tip).normalize()); w.scale.set(1, tip.distanceTo(e), 1); }); });
  W.egg.visible = X > 0.3; W.egg.position.copy(bp).add(M(0.0, 0.065, -0.09)); W.egg.material.opacity = smooth(0.3, 0.6, X);
  // the other fakes pulse red on "so when hungry"
  const pr = t > 11.3 && t < CUT3 ? Math.abs(Math.sin((t - 11.3) * Math.PI / 0.47)) : 0; W.fakes.forEach((f) => { f.u.uRed.value = 0.85 * pr; });
  // the blast
  const a = t - CUT4, E = M(0, 0.75, 0.45);
  W.ex.set(a >= 0 ? a + 0.02 : -1, E, 2.5); W.exL.intensity = a >= 0 ? 28 * Math.exp(-a * 3.2) : 0; W.exL.position.copy(E).add(M(0, 0.5, 1.2));
  W.deb.forEach((d, i) => { d.visible = a >= 0.03; if (!d.visible) return; const th = hash(i * 3.7) * 6.283, s = 2 + 5 * hash(i * 9.1), vy = 3 + 5.5 * hash(i * 5.3), dt = a, y = 0.3 + vy * dt - 4.9 * dt * dt; if (y < -0.1) { d.visible = false; return; } d.position.copy(M(Math.cos(th) * s * dt, y, 0.5 + Math.sin(th) * s * dt)); d.rotation.set(dt * 9 * hash(i), dt * 13 * hash(i + 4), i); });
  W.flyH.visible = a > 0.1; if (W.flyH.visible) { W.flyH.position.copy(M(-0.2 - 0.75 * a, 1.2 + 4.6 * a - 4.2 * a * a, 0.9 + 1.3 * a)); W.flyH.rotation.set(a * 9, a * 5, a * 7); }
  W.ring.visible = a >= 0 && a < 0.5; if (W.ring.visible) { const k = easeOut(a / 0.5); W.ring.position.copy(M(0, 0.06, 0.5)); W.ring.scale.setScalar((0.4 + 4.2 * k) * S); W.ring.material.opacity = 0.55 * (1 - k); }
  // ambient motes
  W.motes.forEach((m, i) => { const y = 0.15 + ((hash(i * 7) * 2.6 + t * 0.06) % 2.6); m.position.copy(M((hash(i * 3) - 0.5) * 5 + 0.15 * Math.sin(t * 0.7 + i), y, -3.4 + hash(i * 5) * 3.2 + 0.1 * Math.sin(t * 0.9 + i * 2))); });
  W.scene.updateMatrixWorld(true);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  { const hq = Q.get('dbghelm'); if (hq) { const [who, ang] = hq.split(','), c = who === 'en' ? W.en[0] : W.gi, hp = c.neck.localToWorld(c.eyeL.clone()); sh = { ...sh, pos: hp.clone().add(fwd(+ang * Math.PI / 180).multiplyScalar(1.3 * S)).add(M(0, 0.2, 0)), look: hp.clone().add(M(0, 0.08, 0)), fov: 40 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.lookAt(sh.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ctx.sky.mesh.position.copy(sh.pos);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x); const set = (l, s, h) => { l.position.copy(sh.look).addScaledVector(fw, 4 * S).addScaledVector(rt, s * 3 * S).add(v3(0, h * S, 0)); l.target.position.copy(sh.look); l.target.updateMatrixWorld(); }; set(W.rimW, -1, 2.4); set(W.rimC, 1, 2); }
  const F60 = 1 / 60, at = (x) => t >= x - 1e-4 && t < x + F60 - 1e-4;
  let fx = {}; if (at(CUT4 + F60)) fx = { impact: 1, cx: 0.5, cy: 0.52 }; else if (t > 14.95 && t < 15.3) fx = { focus: 0.4, cx: 0.5, cy: 0.5, color: 'rgba(255,240,200,0.4)' };
  W.fxA.set(t, fx);
  K.resetImpactPostUniforms(W.impact); if (a > 0 && a < 0.6) { W.impact.uniforms.uShockwaveProgress.value = a / 0.6; W.impact.uniforms.uShockwaveStrength.value = 0.4 * (1 - a / 0.6); K.setImpactTargetWorldPos(W.impact, E, cam); }
  frame(ctx, t, sh, { steady: true, shake: a > 0 ? 0.7 * Math.exp(-a * 4) : 0, shadowSpan: sh.name === 'xray' && t < 10.8 ? 10 : 18, captionsOff: ctx.dur - 0.01 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [AV] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.35; ctx.sky.mesh.userData.noAO = true;   // the sky takes no AO (it printed faint tree outlines)
 
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1470px', webkitTextStroke: '14px #000', textShadow: '0 6px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'shocked', 'terrified', 'focused', 'happy', 'sad', 'smug', 'blink']);
  const PFS = ['palm-tree-a307da', 'thatched-cottage-0e63f5', 'wooden-fence-section-d72055', 'scarecrow-334079', 'wheat-crop-7e08e6', 'banana-plant-978d7f', 'grass-tuft-62e90c', 'hay-bale-079e8c', 'wooden-hand-cart-3ae5b5', 'broadleaf-oak-997c22', 'wooden-crate-e46521'];
  await loadPF(PFS);
  U.skinGlow = 0.1;
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #6dff5a; }'; document.head.appendChild(st); }
  const mk = (tint) => { const c = makeCharacter({ avatar: AV, alti: true, skin: '#f0c8a0', caustic: false, scale: 1 }); c.alti = true; scene.add(c.root);
    ME.dress(c, tint); c.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
    jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    c.leftSide = c.arms[0].getWorldPosition(v3()).x > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide;
    const hb = new THREE.Box3().setFromObject(c.head); c.headTopL = c.neck.worldToLocal(v3(0, hb.max.y, 0)); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3()));
    const bb = new THREE.Box3().setFromObject(c.root); console.warn(`char h ${((bb.max.y - bb.min.y) / S).toFixed(2)} hipY ${(c.hipY / S).toFixed(2)} J ${JSON.stringify(Object.fromEntries(Object.entries(c.J).map(([a, x]) => [a, +(x / S).toFixed(2)])))} sh ${c.arms[0].getWorldPosition(v3()).divideScalar(S).toArray().map((x) => x.toFixed(2))}`); return c; };
  // the helmet's dome holds every head / hair vertex above its brim, with a margin (ep927)
  const fitHelm = (c) => { const Pn = [], v = v3(); c.root.updateMatrixWorld(true);
    c.root.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.position) return; const bx = new THREE.Box3().setFromObject(o), cy = c.neck.worldToLocal(bx.getCenter(v3())); if (c.neck.worldToLocal(bx.max.clone()).y < c.headTopL.y - 0.5 * S || Math.abs(cy.x) > 0.25 * S) return; const pa = o.geometry.attributes.position; for (let k = 0; k < pa.count; k++) { v.fromBufferAttribute(pa, k); if (o.isSkinnedMesh) o.applyBoneTransform(k, v); Pn.push(c.neck.worldToLocal(o.localToWorld(v.clone()))); } });
    const top = Math.max(...Pn.map((p) => p.y)), yb = top - qn('helmd', 0.1) * S, up = Pn.filter((p) => p.y > yb), bb = new THREE.Box3().setFromPoints(up), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, hx = (bb.max.x - bb.min.x) / 2, hz = (bb.max.z - bb.min.z) / 2, hy = top - yb;
    let k = 0; for (const p of up) k = Math.max(k, Math.hypot((p.x - cx) / hx, (p.y - yb) / hy, (p.z - cz) / hz)); const m = k * 1.05 + 0.03; return { pos: v3(cx, yb, cz), sc: v3(0.83 * hx * m / (0.15 * S), hy * m / (0.123 * S), 0.83 * hz * m / (0.168 * S)) }; };
  W.gi = mk({ shirt: '#8d9058', pants: '#767a48', flap: '#7b7f4a', strap: '#5c5530', us: true }); W.en = [0, 1, 2].map(() => mk({ shirt: '#c2a062', pants: '#a98a54', flap: '#ad8c52', strap: '#6b3a22' }));
  for (const [c, kind] of [[W.gi, 'm1'], ...W.en.map((e) => [e, 'dome'])]) { const f = fitHelm(c), h = ME.helmet(kind); h.position.copy(f.pos); h.scale.copy(f.sc); c.neck.add(h); c.helm = h; }
  W.flyH = ME.helmet('dome'); W.flyH.scale.copy(W.en[0].helm.scale); scene.add(W.flyH);

  // ---- the ball, its cap, the grenades, the wires
  const sT = ME.soccerTex(), fT = ME.melonTex(false), rT = ME.melonTex(true);
  W.ball = ME.makeBall(R, sT, fT); scene.add(W.ball); W.cap = ME.makeBall(R, sT, fT, 1); W.cap.u.uP.value = 1; W.cap.u.uCut.value = 1; scene.add(W.cap);
  W.gren = [0, 1, 2].map(() => { const g = ME.grenade(); scene.add(g); return g; });
  W.handG = new THREE.Group(); for (let i = 0; i < 3; i++) { const g = ME.grenade(); g.position.copy(M((i - 1) * 0.075, 0, (i % 2) * 0.04)); g.rotation.set(0, i, (i - 1) * 0.25); W.handG.add(g); } scene.add(W.handG);
  const wm = new THREE.MeshBasicMaterial({ color: '#ffe81e', toneMapped: false }); W.wires = [0, 1, 2].map(() => [0, 1].map(() => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.0035 * S, 0.0035 * S, 1, 8), wm); scene.add(w); return w; }));
  { const t = T7.canvasTex(512, 128, (c) => { c.font = '900 74px ITTInter, sans-serif'; c.textAlign = 'center'; c.shadowColor = '#3cff6a'; c.shadowBlur = 18; c.fillStyle = '#e6ffe6'; c.fillText('TOY FAN TV', 256, 88); }); W.egg = new THREE.Mesh(new THREE.PlaneGeometry(0.2 * S, 0.05 * S), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false })); W.egg.userData.noAO = true; scene.add(W.egg); }
  // brush and knife, along +z (lookAt)
  const along = (build) => { const g = new THREE.Group(), i = new THREE.Group(); i.rotation.x = Math.PI / 2; g.add(i); build(i); scene.add(g); return g; };
  W.brush = along((g) => { TR.cylM(0.014, 0.018, 0.2, TR.std('#b5793c'), 0, 0.05, 0, g); TR.boxM(0.075, 0.04, 0.026, TR.std('#c9c4b6', { metalness: 0.7, roughness: 0.3 }), 0, 0.155, 0, g); TR.boxM(0.072, 0.055, 0.024, TR.std('#1f8a3a'), 0, 0.2, 0, g); });
  W.knife = along((g) => { TR.cylM(0.014, 0.016, 0.12, TR.std('#4a3220'), 0, 0.02, 0, g); TR.boxM(0.03, 0.13, 0.006, TR.std('#d8dade', { metalness: 0.9, roughness: 0.2 }), 0, 0.14, 0, g); });

  // ---- the field and everything behind it
  const G = new THREE.Group(); scene.add(G);
  const soT = TR.soilTex(5); soT.anisotropy = 8; const soilM = new THREE.MeshStandardMaterial({ map: soT, bumpMap: soT, bumpScale: 2, roughness: 0.95, color: new THREE.Color(1.3, 1.2, 1.1) });
  ME.field(G, soilM);
  const grT = TR.grassTex(7), far = new THREE.Mesh(new THREE.PlaneGeometry(900 * S, 900 * S), new THREE.MeshStandardMaterial({ map: grT, color: '#e4e08a', roughness: 0.95 })); grT.repeat.set(260, 260); far.rotation.x = -Math.PI / 2; far.position.y = -0.3 * S; far.receiveShadow = true; G.add(far);
  const rm = new THREE.MeshStandardMaterial({ map: rT, roughness: 0.38 }), melon = (x, z, s = 1, ry = 0) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2 * S, 40, 28), rm); m.scale.set(s * 0.95, s * 1.12, s * 0.95); m.rotation.set(Math.PI / 2 * 0.9, ry, 0, 'YXZ'); m.position.copy(M(x, ME.groundY(x, z) + 0.17 * s, z)); m.castShadow = m.receiveShadow = true; G.add(m); };
  [[-0.95, -0.35, 1, 1], [0.82, 0.62, 1.05, 2.2], [-1.15, 1.05, 1.1, 0.4], [1.5, -0.8, 1, 0], [-1.7, -1.2, 1.1, 2], [0.75, -1.35, 0.95, 1], [-0.45, -2.6, 1, 0.5], [2.2, 0.7, 1.1, 1.2], [-2.3, 0.4, 1, 2.6], [1.7, -3, 1, 1], [-2, -3.6, 1, 0], [0.5, 1.9, 0.9, 2.5], [-0.75, 2.35, 1, 1], [3.1, -2, 1, 1], [-3.2, -2.3, 1, 0], [0.6, -4.6, 1, 2], [-1.2, -5.5, 1, 0], [2.6, -5, 1, 1], [3.6, 1.4, 1, 0], [-3.4, 1.9, 1, 1], [1.5, 2.5, 1, 0.3]].forEach((a) => melon(...a));
  W.fakes = [[-1.35, -0.6], [1.3, -0.1], [-0.95, 1.75], [0.55, -2.9], [-2.4, -2.2], [2.5, -1.6]].map(([x, z]) => { const f = ME.makeBall(R * 0.95, sT, fT); f.u.uP.value = 1; f.position.copy(M(x, ME.groundY(x, z) + 0.15, z)); f.rotation.y = x * 3; G.add(f); return f; });
  const put = (id, x, z, s = 1, ry = 0, y = 0) => pf(id, { x: x * S, y: y * S, z: z * S, s, ry, parent: G });
  put('thatched-cottage-0e63f5', -6.5, -19, 1, 0.5); put('scarecrow-334079', 2.1, -5.4, 1, -0.3); put('wooden-hand-cart-3ae5b5', -3.0, -6.6, 1, 0.9); put('hay-bale-079e8c', -4.6, -8.5, 1, 0.3); put('hay-bale-079e8c', -4.0, -9.3, 1, 1.2); put('wooden-crate-e46521', -1.7, -7.3, 1, 0.4);
  for (let x = -14; x <= 14; x += 2) put('wooden-fence-section-d72055', x, -12, 1, 0);
  for (let i = 0; i < 90; i++) { const x = (i % 45 - 22) * 0.75, z = -13.2 - Math.floor(i / 45) * 0.9; put('wheat-crop-7e08e6', x + hash(i) * 0.3, z, 1.1, hash(i) * 6); }
  [[-4.2, -14], [3.6, -15.5], [6.5, -18], [-10, -17], [10.5, -15], [1.2, -24], [-2.4, -27]].forEach(([x, z], i) => put('palm-tree-a307da', x, z, 1 + 0.25 * hash(i), i));
  [[4.8, -10.8], [-5.8, -11], [7.2, -11], [-8, -10.5]].forEach(([x, z], i) => put('banana-plant-978d7f', x, z, 1.1, i));
  [[8, -24], [-13, -26], [14, -30], [-5, -34], [4, -33]].forEach(([x, z], i) => put('broadleaf-oak-997c22', x, z, 1.1, i));
  for (let i = 0; i < 60; i++) put('grass-tuft-62e90c', (hash(i * 3) - 0.5) * 22, -10.6 - hash(i * 5) * 1.6, 1.2, hash(i) * 6);
  for (const [x, z, r, col] of [[-45, -110, 48, '#8a9a4a'], [40, -125, 60, '#7a9450'], [0, -170, 90, '#93a06a'], [95, -120, 55, '#86984a'], [-110, -130, 60, '#7f9450']]) { const h = new THREE.Mesh(new THREE.SphereGeometry(r * S, 40, 20), new THREE.MeshStandardMaterial({ color: col, roughness: 1 })); h.scale.y = 0.17; h.userData.noAO = true; h.position.copy(M(x, -2, z)); G.add(h); }
  // soft warm clouds
  { for (let i = 0; i < 14; i++) { const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: T7.softTex, color: ['#fff4e0', '#ffe2c0'][i % 2], transparent: true, opacity: 0.75, depthWrite: false, fog: false })); c.position.copy(M((hash(i * 3) - 0.5) * 150, 50 + 45 * hash(i * 7), -200)); c.scale.set((35 + 40 * hash(i)) * S, (10 + 8 * hash(i + 2)) * S, 1); G.add(c); }
    W.ring = new THREE.Mesh(K.createPolarRingGeometry(0.7, 1, 96, 4, 0), new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, depthWrite: false, side: THREE.DoubleSide })); W.ring.userData.noAO = true; scene.add(W.ring); }
  W.motes = []; for (let i = 0; i < 46; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: T7.softTex, color: '#ffe2a0', transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })); m.scale.setScalar((0.012 + 0.014 * hash(i)) * S); scene.add(m); W.motes.push(m); }
  W.rimW = new THREE.DirectionalLight('#ffb060', qn('rw', 1.1)); W.rimC = new THREE.DirectionalLight('#ffdcb0', qn('rc', 0.6)); scene.add(W.rimW, W.rimW.target, W.rimC, W.rimC.target);
  // ---- the blast: volume, light, clods and melon bits
  W.ex = ME.explosion(scene); W.exL = new THREE.PointLight('#ff9a3a', 0, 16 * S, 1.4); scene.add(W.exL);
  const dg = K.createDebrisChunkGeometry ? new THREE.DodecahedronGeometry(1, 0) : new THREE.DodecahedronGeometry(1, 0), dm = [std2('#6a4126'), std2('#2fa548'), std2('#e8454a'), std2('#5fae36')];
  W.deb = []; for (let i = 0; i < 90; i++) { const d = new THREE.Mesh(dg, dm[i % 3 === 0 ? 0 : i % 4]); d.scale.set(1, 0.6, 0.8).multiplyScalar((0.02 + 0.045 * hash(i * 2.2)) * S); d.castShadow = true; scene.add(d); W.deb.push(d); }
  W.fxA = installActionFX(ctx); W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  ctx.capFade = false; W.shots = shots();
  window.__ep957 = { W, THREE, ctx };
  return expose(ctx, renderAt, 6.0, {});
}
function std2(c) { return new THREE.MeshStandardMaterial({ color: c, roughness: 0.75 }); }
