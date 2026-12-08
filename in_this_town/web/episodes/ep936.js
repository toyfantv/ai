// ep936 "How a Dresser Becomes a Lil Bro Proof Fortress": a shot-for-shot remake of YouTube Short 5diqvWgGTug (The Gmod Player, 64 s,
// 9:16) on its ORIGINAL soundtrack (tools/ep936/mkep.py: faster-whisper word times; no TTS).
// The set (metres under W.R, 3.4 units a metre) and the props: engine/house936.js.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (metres)  ?noov=1  ?line=1 (the cast in a row)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import * as T7 from '../engine/toaster769.js';
import * as TR from '../engine/tree927.js';
import * as FX from '../engine/fridge993.js';
import * as HS from '../engine/house936.js';

const { S, M, hash } = T7, { H } = HS, F = H.F, PI = Math.PI;
let ctx, B, L, Mo;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep936', qn = (k, d) => +(Q.get(k) ?? d);
const BASE = { ...DAY, ...P({ top: '#2c84e6', horizon: '#d6e8ee', haze: '#e6e6d2', sunColor: '#ffd29c', hemiSky: '#d8d4d0', hemiGround: '#a87c44' }),
  sunDir: v3(-0.4, 0.62, 0.9), sunI: qn('sun', 2.3), hemiI: qn('hemi', 0.75), amb: 0.14, envI: 0.45, bounce: 0.3, exposure: qn('ex', 0.95),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.06), contrast: qn('con', 1.1), clarity: 0.4, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const YARD = { ...BASE, sunDir: v3(0.45, 0.7, -0.75) };
const NIGHT = { ...BASE, ...P({ top: '#0c1440', horizon: '#2c3470', haze: '#2c3060', sunColor: '#ffbe84', hemiSky: '#6a6a9a', hemiGround: '#6a4424' }), sunI: qn('nsun', 0.6), hemiI: qn('nhemi', 0.6), amb: 0.12, envI: 0.25, exposure: qn('nex', 1.0) };
const DUSK = { ...BASE, ...P({ top: '#4c4690', horizon: '#ffb878', haze: '#f0a478', sunColor: '#ffb070', hemiSky: '#b8a4c8', hemiGround: '#8a6038' }), sunDir: v3(-0.6, 0.4, 0.9), sunI: 1.8, hemiI: 0.6 };

// ---- helpers
const _m4 = new THREE.Matrix4();
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(c.q); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY; c.hips.position.z = 0; c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function ik(c, pivot, joint, a, b, T0, pole, k = 1, lg = false) {
  c.root.updateMatrixWorld(true);
  const sc = c.root.scale.x, A = a * sc, Bb = b * sc, S0 = pivot.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A - Bb) + 0.02 * sc, A + Bb - 0.004 * sc);
  const al = Math.acos(clamp((A * A + d * d - Bb * Bb) / (2 * A * d), -1, 1)), phi = PI - Math.acos(clamp((A * A + Bb * Bb - d * d) / (2 * A * Bb), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize(); if (lg) zl.negate();   // a knee bends the other way
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = pivot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) pivot.quaternion.copy(ql); else pivot.quaternion.slerp(ql, k);
  joint.rotation.x = lerp(joint.rotation.x, lg ? phi : -phi, k);
}
const arm = (c, sd, p, pole = v3(0, -1, 0.2), k = 1) => ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, p, pole, k);
const leg = (c, sd, p, pole, k = 1) => ik(c, c.legs[sd], c.knee[sd], c.J.thigh, c.J.shin, p, pole, k, true);
const handOf = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.95, 0)); };
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw)), rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function at(c, x, z, yaw = 0, y = F) { c.root.visible = true; c.root.position.copy(M(x, y, z)); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); }
// the lower foot on the floor y (metres)
function plant(c, y = F) { c.root.updateMatrixWorld(true); const m = Math.min(...c.knee.map((k) => k.localToWorld(v3(0, -c.J.shin, 0)).y)); c.root.position.y += y * S - m; c.root.updateMatrixWorld(true); }
function walk(c, t, sp = 8, amp = 0.5, y = F) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp * 1.1; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp * 1.1; c.arms[0].rotation.x = -p * amp * 0.8; c.arms[1].rotation.x = p * amp * 0.8; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.3; plant(c, y); }
function path(c, pts, t, o = {}) { // pts: [t, x, z]; walks between them, stands at the end
  let i = 0; while (i < pts.length - 2 && t >= pts[i + 1][0]) i++; const a = pts[i], b = pts[i + 1], u = clamp((t - a[0]) / (b[0] - a[0])), yaw = Math.atan2(b[1] - a[1], b[2] - a[2]); at(c, lerp(a[1], b[1], u), lerp(a[2], b[2], u), yaw); if (u > 0 && u < 1) walk(c, t, o.sp ?? 9, o.amp ?? 0.5); return u; }
// a seat at (x, y, z) metres
function sit(c, x, y, z, yaw, floorY, reach = 0.46) {
  at(c, x, z, yaw, y - c.hipM + 0.06 * c.q); const f = fwd(yaw), r = rgt(yaw);
  for (const i of [0, 1]) { const s = i === c.leftSide ? -1 : 1; leg(c, i, M(x, floorY + 0.0, z).addScaledVector(f, reach * S).addScaledVector(r, s * 0.15 * c.q * S), f.clone().add(v3(0, 0.6, 0))); }
}
function kneel(c, x, z, yaw, o = {}) {
  const f = fwd(yaw), r = rgt(yaw), th = c.J.thigh / S * c.q, h = th + 0.07; at(c, x, z, yaw, F + h - c.hipM); c.torso.rotation.x = o.lean ?? 0.2; c.root.updateMatrixWorld(true);
  for (const i of [0, 1]) { const s = i === c.leftSide ? -1 : 1, up = o.one && i === c.rightSide; leg(c, i, M(x, F + (up ? 0 : 0.07), z).addScaledVector(r, s * 0.15 * c.q * S).addScaledVector(f, (up ? 0.36 : -0.42) * c.q * S), up ? f.clone().add(v3(0, 0.5, 0)) : f.clone().add(v3(0, -1.5, 0))); }
}
function squat(c, k) { const f = fwd(c.root.rotation.y), r = rgt(c.root.rotation.y), p = c.root.position.clone(), gy = p.y; c.hips.position.y = c.hipY * (1 - 0.42 * k); c.hips.position.z = -0.14 * S * k; c.torso.rotation.x = 0.55 * k; c.root.updateMatrixWorld(true); for (const i of [0, 1]) { const s = i === c.leftSide ? -1 : 1; leg(c, i, p.clone().setY(gy).addScaledVector(r, s * 0.2 * c.q * S), f.clone().addScaledVector(r, s * 0.4).add(v3(0, 0.3, 0))); } }
function stance(c, w = 0.2, fb = 0, drop = 0.05) { const f = fwd(c.root.rotation.y), r = rgt(c.root.rotation.y), p = c.root.position.clone(); p.y -= 0.12 * S; c.root.updateMatrixWorld(true); for (const i of [0, 1]) { const s = i === c.leftSide ? -1 : 1; leg(c, i, p.clone().addScaledVector(r, s * w * c.q * S).addScaledVector(f, s * fb * c.q * S), f.clone().add(v3(0, 0.2, 0))); } plant(c, (p.y + 0.12 * S) / S); }
// face down, the head toward yaw; (x, z) = the feet
function prone(c, x, z, yaw, y = F, o = {}) {
  c.root.visible = true; c.root.position.copy(M(x, y + (o.lift ?? 0.2) * c.q, z)); c.root.rotation.set(PI / 2, yaw, 0, 'YXZ'); c.torso.rotation.x = -(o.arch ?? 0.25); c.neck.rotation.x = -(o.neck ?? 1.2); c.neck.rotation.y = o.turn ?? -0.75; c.root.updateMatrixWorld(true);
  const f = fwd(yaw), r = rgt(yaw); c.legs[0].rotation.z = 0.08; c.legs[1].rotation.z = -0.08;
  for (const i of [0, 1]) { const s = i === c.leftSide ? -1 : 1, sh = c.arms[i].getWorldPosition(v3()); arm(c, i, sh.clone().addScaledVector(f, 0.3 * c.q * S).addScaledVector(r, s * (o.spread ?? -0.02) * S).setY((y + 0.05) * S), r.clone().multiplyScalar(s).add(v3(0, -0.2, 0))); }
}
const sideOf = (c, right) => (right ? c.rightSide : c.leftSide);
const both = (c, f) => { for (const s of [-1, 1]) f(sideOf(c, s > 0), s); };

// ---- shots: camera in metres
const T = { push: 0, hall1: 2.13, ps5: 3.8, doll: 4.4, kick: 6.27, slide: 8.07, brk1: 10.37, brk2: 11.63, bar: 12.5, gate: 14.83, ear: 16.03, game: 18.17, run: 20.17, studs: 21.43, gap: 23.5, insul: 24.37, block: 26.1, under1: 28.2, strip: 30.87, under2: 33.13, tree: 35.13, saw: 37.97, fall: 39.37, mom: 41.2, hinge: 42.97, build: 44.97, books: 47.13, key: 48.85, doll2: 49.87, sitd: 51.43, pad: 54.03, fb1: 55.87, fb2: 58.17, ubed: 59.33, end: 61.1 };
function shots() {
  const Sx = []; const add = (name, f) => Sx.push({ name, t0: () => T[name], f: (u, t) => { const [p, l, fov] = f(easeInOut(u), t, u); return { pos: M(...p), look: M(...l), fov }; } });
  const l3 = (a, b, u) => a.map((x, i) => lerp(x, b[i], u));
  add('push', (u, t) => { const z = dresserZ(t) + 0.38; return [[2.45, F + 1.2, z + 0.1], [-0.7, F + 0.9, z], 52]; });
  add('hall1', (u) => [[-1.12, F + 1.35, 3.8 - 0.35 * u], [-1.12, F + 1.0, -2.6], 44]);
  add('ps5', (u) => [[2.4 + 0.05 * u, F + 1.22, -3.02 - 0.1 * u], [2.62, F + 0.92, -4.2], 42]);
  add('doll', (u) => [[0.75 + 0.25 * u, F + 0.5, 13.2 - 0.8 * u], [0.75 + 0.25 * u, F + 0.35, -2], 36]);
  add('kick', (u) => [[-1.16, F + 1.35, 4.2 - 0.3 * u], [-1.16, F + 0.85, -2.6], 44]);
  add('slide', (u) => [[1.95 - 0.15 * u, F + 1.6, -0.75], [-0.62, F + 0.9, -2.75], 50]);
  add('brk1', (u) => [[2.2 - 0.2 * u, F + 1.5, -2.35], [-0.77, F + 0.92, -3.62], 48]);
  add('brk2', (u) => [[2.2 - 0.2 * u, F + 1.5, -2.6], [-0.77, F + 0.92, -1.8], 48]);
  add('bar', (u) => [[2.5 - 0.2 * u, F + 1.75, -0.75], [-0.5, F + 0.82, -2.85], 56]);
  add('gate', (u) => [[-0.62, F + 1.05, 8.6 - 0.5 * u], [-0.62, F + 0.8, -2], 40]);
  add('ear', (u) => [l3([3.9, F + 1.35, 3.2], [5.35, F + 1.25, 0.2], u), l3([4.5, F + 1.05, -3.5], [4.85, F + 0.95, -3.6], u), 48]);
  add('game', (u) => [[2.95, F + 1.65, -0.85 - 0.15 * u], [2.18, F + 1.12, -4.2], 47]);
  add('run', (u, t) => { const k = ease(20.35, 21.2, t); return [[5.9 + 0.5 * k, F + 1.4, 0.4], [lerp(5.0, 7.35, k), F + 0.95, -4.2], 48]; });
  add('studs', (u) => [[0.75 + 0.1 * u, F + 1.75, -2.1], [4.0, F + 1.1, -3.5], 58]);
  add('gap', (u) => [[4.02, F + 1.45, 3.7 - 0.9 * u], [4.05, F + 1.4, -2], 46]);
  add('insul', (u, t) => { const k = easeOut(smooth(24.37, 24.6, t)); return [[0.85, F + 1.75, -2.1], [4.0, F + 1.1, lerp(-3.0, -3.5, k)], 58]; });
  add('block', (u) => [l3([3.9, F + 1.35, 3.2], [5.0, F + 1.25, 0.9], u), l3([4.2, F + 1.05, -3.5], [4.75, F + 0.95, -3.6], u), 48]);
  add('under1', (u) => [[-1.1, F + 0.34, -0.75 - 0.1 * u], [-1.5, F + 0.34, -2.5], 48]);
  add('strip', (u) => [[1.75 - 0.15 * u, F + 1.35, -0.95], [-0.5, F + 0.62, -2.65], 48]);
  add('under2', (u) => [[-1.75, F + 0.62, -0.35 - 0.1 * u], [-1.4, F + 0.5, -2.65], 48]);
  add('tree', (u) => [[0.6, 4.3, -15.6 + 0.8 * u], [-0.42, 3.15, -5], 43]);
  add('saw', (u) => [[1.0 - 0.2 * u, F + 1.85, -8.3 + 0.2 * u], [0.26, F + 1.55, -5.0], 48]);
  add('fall', (u) => [[0.6, 4.4, -16.8 + 0.5 * u], [-0.42, 2.2, -5], 45]);
  add('mom', (u) => [[-1.4, F + 1.4, 4.2 - 0.4 * u], [-1.4, F + 0.85, -2.6], 44]);
  add('hinge', (u) => [[-1.45, F + 1.2, 6.2 - 0.3 * u], [-1.45, F + 0.75, -2.6], 42]);
  add('build', (u) => [[-1.3, F + 1.35, 3.4 - 0.4 * u], [-1.3, F + 1.0, -2.6], 44]);
  add('books', (u) => [[-3.0, F + 1.55, -0.5], [-1.35, F + 1.0, -2.8], 56]);
  add('key', (u) => [[-3.2 + 0.06 * u, F + 1.25, -2.6], [-1.2, F + 1.12, -2.62], 68]);
  add('doll2', (u) => [[0.15, F + 0.5, 12.6 - 0.7 * u], [0.15, F + 0.4, -2], 36]);
  add('sitd', (u) => [[2.05, F + 1.75, 0.1 - 0.4 * u], [1.95, F + 1.0, -4.0], 50]);
  add('pad', (u) => [[1.6, F + 1.3, -4.45 + 0.08 * u], [1.9, F + 0.98, -2.45], 50]);
  add('fb1', (u) => [[-0.75, F + 1.1, 6.2 - 0.3 * u], [-0.75, F + 0.75, -2.6], 42]);
  add('fb2', (u) => [[1.55, F + 1.15, -4.3 + 0.08 * u], [1.9, F + 0.85, -2.45], 46]);
  add('ubed', (u) => [[2.5, F + 0.4, 0.75 - 0.15 * u], [3.02, F + 0.34, -1.2], 38]);
  add('end', (u, t, l) => { const k = easeInOut(clamp(l * 1.08)); return [l3([1.9, F + 0.9, 8], [2.5, F + 0.4, 29], k), l3([1.9, F + 0.5, -2], [2.5, F - 0.1, -2], k), 40]; });
  Sx.forEach((x, i) => { const n = Sx[i + 1]; x.t1 = () => (n ? n.t0() : ctx.dur + 1); });
  return Sx;
}
const dresserZ = (t) => (t < T.hall1 ? lerp(-1.32, -2.62, clamp(t / 1.95)) : t < T.brk1 ? -2.62 : -0.72);
const HITS = [[8.5, 0.18], [9.2, 0.24], [9.6, 0.2]];
const doorA = (t) => (t < T.slide || t >= T.brk1 ? 0 : HITS.reduce((a, [h, d]) => a + d * easeOut(smooth(h, h + 0.1, t)), 0.12));
const barP = (t) => { // the beam: x, y (over the floor)
  if (t < T.brk1) return null; const a = [-0.6, 0.086]; if (t < 13.25) return a; const up = ease(13.25, 13.75, t), hi = ease(13.75, 14.0, t), dr = easeIn(smooth(14.18, 14.28, t)); return [lerp(lerp(a[0], -0.42, up), H.A1 + 0.09, hi), lerp(lerp(lerp(a[1], 0.85, up), 1.42, hi), 1.235, dr)]; };

// ---- the acting
function pose(t, nm) {
  for (const c of [B, L, Mo]) { rs(c); c.root.visible = false; }
  for (const h of Object.values(W.hold)) h.visible = false;
  const hold = (o, c, right, dx = 0, dy = 0, dz = 0) => { o.visible = true; o.position.copy(handOf(c, sideOf(c, right))).add(M(dx, dy, dz)); };
  const Rr = (c) => c.rightSide, Lf = (c) => c.leftSide;
  const DZ = (H.DZ0 + H.DZ1) / 2, hallX = H.A0;
  const gz = nm === 'pad' || nm === 'fb2' ? -2.5 : -3.28, game = (c, seat = 0.53, reach = 0.42) => { sit(c, 1.93, F + seat, gz, PI, F, reach); both(c, (sd, s) => arm(c, sd, M(1.93 + s * 0.075, F + seat + 0.26 * c.q + 0.01 * Math.sin(t * 17 + s), gz - 0.36 * c.q), v3(s * 0.45, -1, 0.1))); const a = handOf(c, 0).lerp(handOf(c, 1), 0.5); W.hold.pad.visible = true; W.hold.pad.position.copy(a).add(M(0, 0.0, -0.03)); W.hold.pad.rotation.set(-0.35, PI, 0, 'YXZ'); };
  const press = (k = 1) => { // lil bro against the door
    at(L, lerp(-1.75, -1.36, k), DZ, PI / 2); L.torso.rotation.x = 0.4 * k; stance(L, 0.16, 0.28, 0.1); both(L, (sd, s) => arm(L, sd, M(hallX - 0.06, F + 0.72 + 0.015 * Math.sin(t * 30), DZ + s * 0.13), v3(0, -1, s * 0.4), k)); };
  const kickAt = (t0) => { const k = smooth(t0 - 0.28, t0 - 0.02, t) * (1 - smooth(t0 + 0.12, t0 + 0.35, t)); return k; };
  const kick = (k, z = DZ) => { at(L, lerp(-1.72, -1.5, k), z, PI / 2); stance(L, 0.14, 0.05, 0.05); L.torso.rotation.x = -0.35 * k; const tg = M(hallX - 0.03, F + 0.5, z); if (k > 0.02) leg(L, Rr(L), tg, v3(0.6, 1, 0), k); both(L, (sd, s) => { L.arms[sd].rotation.z = 0; arm(L, sd, L.arms[sd].getWorldPosition(v3()).add(M(-0.1, -0.12 + 0.1 * k, s * 0.3)), v3(0, -1, s), 0.9); }); };
  const ear = () => { at(L, 4.78, -3.45, 0); L.torso.rotation.z = 0.16; L.neck.rotation.z = 0.22; stance(L, 0.16, 0.04, 0.02); L.root.updateMatrixWorld(true); arm(L, Rr(L), M(4.52, F + 0.94, -3.36), v3(-0.3, -1, 0.8)); arm(L, Lf(L), M(5.05, F + 0.42, -3.4), v3(1, -0.5, 0)); const o = W.hold.cup; o.visible = true; o.position.copy(M(4.49, F + 0.97, -3.4)); o.rotation.set(0, 0, PI / 2); };
  switch (nm) {
    case 'push': { const z = dresserZ(t), p = t < 1.95 ? t : 1.95; at(B, -0.48, z + 1.12, PI); B.torso.rotation.x = 0.62; const ph = p * 8; B.hips.position.y = B.hipY * 0.86; B.root.updateMatrixWorld(true); for (const i of [0, 1]) { const s = i === Lf(B) ? -1 : 1, k = Math.sin(ph + i * PI); leg(B, i, M(-0.48 + s * 0.14, F + 0.12 * Math.max(0, Math.cos(ph + i * PI)), z + 1.22 - 0.3 * -k), v3(0, 0, -1)); } both(B, (sd, s) => arm(B, sd, M(-0.48 + s * 0.2, F + 0.82, z + 0.64), v3(s * 0.6, -1, 0))); B.neck.rotation.x = -0.3; face(B, t > 1.2 ? 'smirk' : 'focused', t); break; }
    case 'hall1': press(smooth(2.2, 2.5, t)); if (t > 2.9) L.torso.rotation.x += 0.12 * Math.abs(Math.sin(t * 11)); face(L, t > 3.2 ? 'angry' : 'focused', t, 0.6); path(B, [[2.0, -0.02, -1.0], [3.2, 1.0, -3.2]], t); face(B, 'smirk', t); break;
    case 'doll': game(B); face(B, 'happy', t); break;
    case 'kick': { const k = Math.max(kickAt(6.98), kickAt(7.36), kickAt(7.8)); kick(k); face(L, 'fury', t, 0.6); break; }
    case 'slide': { const a = doorA(t), hit = HITS.reduce((m, [h]) => Math.max(m, smooth(h - 0.15, h, t) * (1 - smooth(h + 0.1, h + 0.3, t))), 0); at(L, -1.42 + 0.2 * hit, -2.36, PI / 2); L.torso.rotation.x = 0.25 + 0.2 * hit; stance(L, 0.16, 0.25, 0.08); both(L, (sd, s) => arm(L, sd, M(H.A1 - 0.1 + 0.7 * Math.sin(a) * 0.8, F + 0.75, -2.5 + s * 0.1), v3(0, -1, s * 0.4), 0.95)); face(L, 'fury', t, 0.6); break; }
    case 'brk1': { at(B, -0.16, -3.66, -PI / 2 + 0.25); stance(B, 0.17, 0.05, 0.02); arm(B, Lf(B), M(-0.5, F + 1.2 + 0.006 * Math.sin(t * 60), -3.4), v3(0.5, -1, 0)); arm(B, Rr(B), M(-0.62, F + 1.05, -3.6), v3(0.3, -1, -0.6)); hold(W.hold.drill, B, false, -0.03, 0.02, 0); W.hold.drill.rotation.set(0, -PI / 2, 0); face(B, 'focused', t); break; }
    case 'brk2': { at(B, -0.16, -1.6, -PI / 2 - 0.3); stance(B, 0.17, 0.05, 0.02); arm(B, Rr(B), M(-0.5, F + 1.2 + 0.006 * Math.sin(t * 60), -1.9), v3(0.5, -1, 0)); arm(B, Lf(B), M(-0.45, F + 0.95, -1.6), v3(0.3, -1, 0.6)); hold(W.hold.drill, B, true, -0.03, 0.02, 0); W.hold.drill.rotation.set(0, -PI / 2, 0); face(B, 'focused', t); break; }
    case 'bar': { const p = barP(t), k = 1 - ease(13.3, 13.75, t); at(B, -0.1, -2.95, -PI / 2); squat(B, Math.max(0.02, k * smooth(12.4, 12.8, t))); const rel = smooth(14.35, 14.6, t); if (rel < 1) both(B, (sd, s) => arm(B, sd, M(p[0] + 0.05, F + p[1], -2.95 - s * 0.27), v3(0.5, -1, -s * 0.3), 1 - rel)); face(B, t > 14.3 ? 'smug' : 'focused', t); break; }
    case 'gate': { const k = kickAt(15.0); if (t < 15.15) kick(k); else { at(L, -1.72, -2.6, PI / 2 - 0.6); stance(L, 0.15, 0.03, 0.02); L.torso.rotation.x = 0.2; L.neck.rotation.x = 0.2; const hp = W.headP(L); both(L, (sd, s) => arm(L, sd, hp.clone().add(M(0.16, 0.02, 0.12)).addScaledVector(rgt(PI / 2 - 0.6), s * 0.13 * S), v3(0, -1, 0.3))); } face(L, t < 15.15 ? 'fury' : 'cry', t, 0.6);
      at(B, 0.2, -2.1, 0.0, F); const j = Math.abs(Math.sin(t * 8)); stance(B, 0.17, 0.02, 0.03 + 0.06 * (1 - j)); both(B, (sd, s) => arm(B, sd, M(0.2 - s * 0.36, F + 1.75 + 0.1 * j, -2.0), v3(-s, 0, 0.4))); face(B, 'laugh', t); break; }
    case 'ear': ear(); face(L, t > 17.2 ? 'smug' : 'suspicious', t, 0.6); break;
    case 'game': game(B); face(B, 'happy', t); break;
    case 'run': { const u = path(L, [[20.28, 4.85, -3.35], [21.15, 7.1, -3.95], [21.5, 7.68, -5.1]], t, { sp: 15, amp: 0.8 }); L.torso.rotation.x = 0.2; both(L, (sd, s) => {}); face(L, 'shocked', t, 0.6); break; }
    case 'studs': { at(B, 3.28, -3.55, PI / 2 - 0.15); stance(B, 0.17, 0.06, 0.03); const h = Math.abs(Math.sin(t * 9)); arm(B, Rr(B), M(3.56 - 0.15 * h, F + 1.2 + 0.15 * h, -3.5), v3(-0.5, -1, 0.3)); hold(W.hold.hammer, B, true, 0.02, 0.07, 0); W.hold.hammer.rotation.set(0, PI / 2, 0); W.hold.hammer.rotation.z = 0; W.hold.hammer.rotation.order = 'YXZ'; W.hold.hammer.rotation.x = -0.5 * h + 0.2; face(B, 'focused', t); break; }
    case 'insul': { at(B, 3.28, -3.55, PI / 2 - 0.15); stance(B, 0.17, 0.06, 0.02); arm(B, Rr(B), M(3.55 + 0.03 * Math.sin(t * 8), F + 1.38, lerp(-3.4, -2.9, smooth(24.9, 26, t))), v3(-0.5, -1, 0.3)); hold(W.hold.drill, B, true, 0.02, 0.02, 0); W.hold.drill.rotation.set(0, PI / 2, 0); W.hold.drill.visible = t > 24.75; face(B, 'focused', t); break; }
    case 'block': ear(); face(L, 'skeptic', t, 0.6); break;
    case 'under1': prone(L, -2.3, -2.5, PI / 2); face(L, t > 29 ? 'suspicious' : 'surprised', t, 0.6); break;
    case 'under2': prone(L, -2.15, -2.45, PI / 2); face(L, t > 34.4 ? 'sad' : 'suspicious', t, 0.6); break;
    case 'strip': { kneel(B, 0.02, -2.5, -PI / 2 - 0.1, { lean: 0.35 }); const h = Math.abs(Math.sin(t * 8)); arm(B, Rr(B), M(-0.45 + 0.05 * h, F + 0.2 + 0.22 * h, -2.72), v3(0.4, -1, -0.4)); arm(B, Lf(B), M(-0.5, F + 0.14, -2.35), v3(0.3, -0.6, 0.8)); hold(W.hold.hammer, B, true, -0.08, 0.02, 0); W.hold.hammer.rotation.set(0, 0, PI / 2 - 0.4 * h); B.neck.rotation.x = 0.35; face(B, 'focused', t); break; }
    case 'tree': case 'fall': climb(nm === 'tree' ? lerp(1.0, 3.55, ease(35.2, 36.5, t)) : 3.55, t); face(L, nm === 'fall' ? 'terrified' : 'grin', t, 0.6); at(B, 0.65, -4.2, PI); if (nm === 'fall') { stance(B, 0.17, 0.02, 0.02); face(B, 'smug', t); arm(B, Rr(B), M(0.45, F + 0.75, -4.4)); } else face(B, t > 36.4 ? 'nervous' : 'neutral', t); break;
    case 'saw': { at(B, 0.55 + 0.09 * Math.sin(t * 13), -4.42, PI + 0.12, F + 0.16); B.torso.rotation.x = 0.42; B.neck.rotation.x = -0.3; const k = 0.14 * Math.sin(t * 13); B.root.updateMatrixWorld(true); const g = M(0.22 + k * 0.7, F + 1.5 - k * 0.5, -5.36 + k * 0.3); arm(B, Rr(B), g, v3(0.6, -0.6, 0.6)); arm(B, sideOf(B, false), M(1.12, F + 1.04, -4.8), v3(0.8, -0.6, 0)); const s = W.hold.saw; s.visible = true; const hh = handOf(B, Rr(B)), tip = M(-0.42, Y().by + 0.16, -5.72); s.position.copy(hh); s.scale.setScalar(S * 1.45); const d = tip.clone().sub(hh); s.rotation.set(0, Math.atan2(-d.z, d.x), Math.atan2(d.y, Math.hypot(d.x, d.z)), 'YZX'); face(B, 'focused', t); break; }
    case 'mom': { const u = path(Mo, [[40.9, -1.6, 0.1], [41.95, -1.62, -2.45]], t, { sp: 10, amp: 0.45 }); if (u >= 1) { Mo.root.rotation.y = lerp(PI, PI / 2, ease(41.95, 42.1, t)); Mo.root.updateMatrixWorld(true); arm(Mo, sideOf(Mo, true), M(-1.12, F + 0.95 + 0.04 * Math.sin(t * 12), -2.5), v3(0, -1, 0.3), smooth(42.0, 42.2, t)); } face(Mo, u < 1 ? 'neutral' : 'angry', t);
      const v = path(L, [[40.9, -2.25, 0.5], [42.0, -2.2, -1.55]], t, { sp: 13, amp: 0.5 }); if (v >= 1) { L.root.rotation.y = PI / 2 - 0.1; stance(L, 0.15, 0.1, 0.03); both(L, (sd, s) => arm(L, sd, M(-1.98, F + 0.62 + 0.02 * Math.sin(t * 14), -1.55 + s * 0.07), v3(0, -1, s))); } face(L, 'smirk', t, 0.6); break; }
    case 'hinge': { at(Mo, -1.45, -3.62, PI / 2 - 0.5); const p = smooth(43.1, 43.4, t) * (1 - smooth(43.9, 44.05, t)); if (p > 0) arm(Mo, sideOf(Mo, false), M(-1.06, F + lerp(1.3, 1.05, smooth(43.4, 43.9, t)), -3.0), v3(0, -1, 0.4), p); if (t > 44.0) { both(Mo, (sd, s) => arm(Mo, sd, W.hipsP(Mo).add(M(0, 0.1, 0)).addScaledVector(rgt(PI / 2 - 0.5), s * 0.28 * S), rgt(PI / 2 - 0.5).multiplyScalar(s).add(v3(0, 0, -0.4)))); } face(Mo, 'angry', t);
      at(L, -2.25, -1.45, PI / 2 - (t > 44.1 ? 0.7 : 0.2)); const j = t > 44.15 ? Math.abs(Math.sin(t * 9)) : 0; stance(L, 0.15, 0.08, 0.04 + 0.08 * j); both(L, (sd, s) => arm(L, sd, t > 44.15 ? M(-2.2 + (s > 0 ? -0.12 : 0.12), F + 1.25 + 0.1 * j, -1.4 + s * 0.2) : M(-2.0, F + 0.64, -1.45 + s * 0.07), v3(0, t > 44.15 ? 0 : -1, s))); face(L, t > 44.15 ? 'laugh' : 'smirk', t, 0.6); break; }
    case 'build': { at(B, -1.98, -2.5, PI / 2); stance(B, 0.17, 0.06, 0.03); const h = Math.abs(Math.sin(t * 9)), gy = clamp(2.2 * ease(45.2, 46.3, t) - 0.1, 0.6, 1.35); arm(B, Rr(B), M(-1.52 + -0.1 * h, F + gy + 0.14 * h, -2.4), v3(-0.5, -1, 0.3)); hold(W.hold.hammer, B, true, 0.02, 0.07, 0); W.hold.hammer.rotation.set(-0.5 * h + 0.2, PI / 2, 0, 'YXZ'); arm(B, Lf(B), M(-1.5, F + 0.85, -2.8), v3(-0.2, -1, -0.5)); face(B, 'focused', t); break; }
    case 'books': { at(B, -1.82, -2.35, PI / 2 + 0.15); stance(B, 0.17, 0.05, 0.02); const k = smooth(48.3, 48.55, t), kp = W.keyP(); if (k > 0) arm(B, sideOf(B, false), kp.add(M(-0.02, 0.02, 0)), v3(-0.3, -1, 0.2), k); else both(B, (sd, s) => arm(B, sd, M(-1.5, F + 1.0 + 0.1 * Math.sin(t * 7 + s), -2.35 - s * 0.2), v3(0, -1, 0), 0.8)); face(B, t < 48.5 ? 'surprised' : 'smug', t); break; }
    case 'key': { path(B, [[49.12, -1.95, -1.2], [49.75, -0.55, -2.35]], t, { sp: 11 }); face(B, 'smug', t); break; }
    case 'doll2': { path(B, [[49.8, -0.15, -2.3], [51.5, 1.1, -3.5]], t, { sp: 8 }); face(B, 'smug', t); const u = path(Mo, [[49.4, -1.9, -0.6], [50.2, -1.75, -1.7]], t, { sp: 8, amp: 0.4 }); if (u >= 1) { Mo.root.rotation.y = PI / 2 - 0.7; Mo.neck.rotation.y = 0.35 * Math.sin(t * 3); Mo.root.updateMatrixWorld(true); } carry(); face(Mo, 'surprised', t); break; }
    case 'sitd': { if (t < 52.1) { path(B, [[51.35, 0.8, -3.2], [51.85, 1.5, -3.68], [52.1, 1.88, -3.7]], t, { sp: 9 }); } else { const k = ease(52.1, 52.5, t); if (k < 1) { at(B, 1.93, lerp(-3.7, -3.45, k), PI); squat(B, 0.75 * Math.max(0.03, k)); } else game(B); } face(B, 'happy', t); break; }
    case 'pad': game(B); B.neck.rotation.x = 0.28 * (1 - smooth(55.0, 55.3, t)); face(B, t > 55.2 ? 'shocked' : t > 54.85 ? 'nervous' : 'happy', t, 0.3, { noBlink: t > 55.2 }); break;
    case 'fb1': { const u = path(L, [[55.7, -2.5, -2.62], [57.1, -0.5, -2.62], [58.2, 1.1, -2.9]], t, { sp: 10, amp: 0.4 }); L.torso.rotation.x = 0.5; L.neck.rotation.x = -0.35; both(L, (sd, s) => arm(L, sd, L.arms[sd].getWorldPosition(v3()).add(M(0.2, -0.05 + 0.06 * Math.sin(t * 10 + s), 0)), v3(0, -1, s * 0.4), 0.9)); face(L, 'smirk', t, 0.6); break; }
    case 'fb2': game(L, 0.53, 0.4); L.neck.rotation.x = -0.18 + 0.08 * Math.sin(t * 9); face(L, 'laugh', t, 0.6); break;
    case 'ubed': prone(L, 3.12, -2.35, 0, F, { neck: 1.2, arch: 0.1, lift: 0.17, turn: 0.2 }); face(L, 'smirk', t, 0.6); break;
    case 'end': { game(B); W.hold.pad.visible = true; face(B, 'sad', t); prone(L, 3.12, -2.3, 0, F, { neck: 1.1, arch: 0.05, lift: 0.17, turn: 0 }); face(L, 'smirk', t, 0.6); at(Mo, -2.0, -2.2, PI / 2); carry(); face(Mo, 'skeptic', t); break; }
  }
  if (Q.get('line')) { const a = qn('line', 0); [B, L, Mo].forEach((c, i) => { rs(c); at(c, 0.2 + i * 1.0, -1.6, a, F); stance(c, 0.16, 0, 0.01); face(c, 'neutral', 0); }); }
  function carry() { const y = Mo.root.rotation.y, f = fwd(y), r = rgt(y), o = W.hold.basket, p = W.hipsP(Mo).addScaledVector(f, 0.42 * S).add(M(0, 0.1, 0)); both(Mo, (sd, s) => arm(Mo, sd, p.clone().addScaledVector(r, s * 0.27 * S).add(M(0, 0.13, 0)), v3(0, -1, 0).addScaledVector(r, s * 0.4))); o.visible = true; o.position.copy(p); o.rotation.set(0, y, 0); }
}
const Y = () => W.Y;
function climb(y, t) { // on the trunk's +x side, facing it
  const tx = -1.75, tz = -5.97, ph = t < 36.5 && t > 35.2 ? t * 9 : 0; at(L, tx + 0.58, tz, -PI / 2, y); L.torso.rotation.x = 0.1; L.root.updateMatrixWorld(true);
  both(L, (sd, s) => { const k = Math.sin(ph + (s > 0 ? 0 : PI)) * 0.1; arm(L, sd, M(tx + 0.16, y + 1.02 + k, tz - s * 0.24), v3(1, -0.4, -s)); leg(L, sd === L.rightSide ? L.rightSide : L.leftSide, M(tx + 0.3, y + 0.12 - k, tz - s * 0.2), v3(0.4, 0.5, -s)); });
}

// ---- the frame
function renderAt(t) {
  let sh = shotAt(W.shots, t); const nm = sh.name;
  const night = t >= T.ear && t < T.tree, out = ['tree', 'saw', 'fall'].includes(nm), end = nm === 'end', fb = nm === 'fb1' || nm === 'fb2';
  const work = nm === 'studs' || nm === 'insul';
  applyEnv(ctx, out ? YARD : night ? (work ? { ...NIGHT, hemiI: 0.6, sunI: 0.6 } : NIGHT) : end ? DUSK : BASE);
  { const bright = { hall1: 0.74, doll: 0.8, kick: 0.74, gate: 0.78, mom: 0.76, hinge: 0.74, build: 0.74, doll2: 0.8, fb1: 0.74, ps5: 2, sitd: 1.5, game: 1.9, gap: 1.9, strip: 1.5, push: 1.25, ubed: 0.95, pad: 1.1, fb2: 1, end: 1 }[nm] ?? (out ? 0.95 : night ? 1.4 : 1.18); applyEnv(ctx, { ...ctx.env, exposure: ctx.env.exposure * bright }); }
  const hs = W.hs, yd = W.Y;
  // lamps
  const li = W.li, n = (i, v) => { li[i].intensity = v; }, d = qn('lamp', 9); n(0, d); n(1, d); n(2, d); n(3, d * 0.8); n(4, d * 0.8);
  if (night) { n(0, d * 0.55); n(1, work ? d * 1.6 : nm === 'strip' ? d * 1.3 : d * 0.8); n(2, d * 1.5); }
  if (nm === 'game') n(1, d * 0.4); if (end) li.forEach((l) => { l.intensity *= 1.3; });
  W.tvL.intensity = night || end ? 7 : 1.5; W.tvL.color.set(nm === 'game' ? (Math.sin(t * 9) > 0 ? '#ff8a8a' : '#8ab0ff') : '#a8b4ff');
  hs.bulbs.forEach((b, i) => { b.material.emissiveIntensity = night ? (i === 2 || (i === 1 && work) ? 0.9 : 0.25) : 0.9; });
  // ---- the door, the dresser, the gate
  const dz = dresserZ(t), a = doorA(t); hs.dresser.position.set(H.A1 + 0.035 + (a > 0.12 ? 0.9 * Math.sin(a) + 0.02 : a > 0 ? 0.13 : 0), F, dz);
  hs.door.visible = t < 43.6; hs.door.rotation.y = a; W.noDoor = t >= 43.6;
  hs.brk[0].visible = t >= T.brk1; hs.brk[1].visible = t >= T.brk2; const bp = barP(t); hs.beam.visible = !!bp && t < 43.6; if (bp) hs.beam.position.set(bp[0], F + bp[1], (H.DZ0 + H.DZ1) / 2);
  hs.toolbox.visible = nm === 'brk1' || nm === 'brk2' || nm === 'bar'; hs.toolbox.position.set(0.95, F, -1.55); hs.toolbox.rotation.y = 0.5;
  // ---- the second wall
  const w2 = t >= 21.85; hs.wall2.visible = w2; hs.studs.forEach((s, i) => { const k = easeOut(smooth(21.9 + 0.11 * i, 22.08 + 0.11 * i, t)); s.visible = k > 0.01; s.scale.y = Math.max(0.01, k); }); hs.ins.forEach((s) => { s.visible = t >= T.insul; }); hs.sheets.forEach((s, i) => { const k = easeOut(smooth(24.5 + 0.2 * i, 24.75 + 0.2 * i, t)); s.visible = k > 0 && t >= T.insul; s.position.y = s.userData.y + 2.7 * (1 - k); s.scale.y = 1; if (k < 1) s.position.y = s.userData.y, s.scale.y = Math.max(0.01, k); });
  hs.screws.forEach((s, i) => { s.visible = t > 25.0 + 0.1 * i; }); if (hs.baseB) hs.baseB.visible = !w2;
  // ---- the rubber strip and the light under the door
  const g0 = t < T.strip ? 1 : nm === 'strip' ? 0.3 : nm === 'under2' ? 1 - smooth(33.4, 34.6, t) : 0; const gl = night ? g0 : 0; hs.under.visible = gl > 0.01 && t >= T.under1; hs.under.scale.z = Math.max(0.01, gl); hs.under.position.z = (H.DZ0 + H.DZ1) / 2 - 0.43 * (1 - gl) * (nm === 'strip' ? -1 : 1); hs.strip.visible = t > 31.2 && t < 43.6;
  W.gapL.intensity = (nm === 'under1' || nm === 'under2') ? 3.6 * gl : 0;
  // ---- Mom's door, the bookcase
  const hd = hs.hallDoor; hd.visible = t >= 43.6 && t < T.build; if (hd.visible) { const k = easeIn(smooth(43.78, 44.12, t)); hd.position.set(H.A0 - 0.06 - 0.02 * k, F + 0.02 + 0.06 * k, H.DZ0 + 0.0); hd.rotation.set(0, 0, (PI / 2) * k); }
  const cs = hs.case; cs.visible = t >= 45.2 && !fb; cs.scale.y = Math.max(0.02, ease(45.2, 46.3, t)); cs.rotation.y = nm === 'key' ? -1.15 * ease(49.15, 49.5, t) : nm === 'doll2' ? -0.5 * (1 - ease(49.87, 50.3, t)) : 0;
  cs.books.forEach((b) => { const { p, r, i } = b.userData, t0 = 47.2 + 0.2 * (4 - r) * 0.55 + 0.012 * (i % 18), k = easeOut(smooth(t0, t0 + 0.3, t)); b.visible = k > 0 && t >= T.books; b.position.set(p.x - 0.55 * (1 - k) * Math.sin(PI * Math.min(1, k + 0.3)), p.y + 1.3 * (1 - k), p.z); b.rotation.set(0, 0, 0); if (k < 1) b.rotation.x = (1 - k) * 2 * (hash(i) - 0.5); });
  if (t > 48.55 && t < 49.95) cs.key.rotation.z = 0.5 * ease(48.6, 48.75, t);
  W.planks.visible = nm === 'build'; W.planks.scale.y = Math.max(0.01, 1 - smooth(45.2, 46.3, t));
  // ---- window, tree, pool
  hs.sash.bed.visible = !(nm === 'saw' || nm === 'fall'); yd.end.visible = t < 40.06 || t > T.hinge ? t < 40.06 : false;
  { const e = yd.end, e0 = v3(yd.TREE.x + 1.45, yd.by, yd.TREE.z + 0.3); e.position.copy(e0); e.rotation.set(0, 0, 0); if (t > 39.4 && nm === 'fall') { const k = clamp((t - 39.4) / 0.62), p = v3(0.4, -0.5, -8.2); e.position.lerpVectors(e0, p, k); e.position.y = lerp(e0.y, p.y, k * k); e.rotation.set(1.6 * k, 0.5 * k, -1.8 * k); } if (nm === 'saw') e.rotation.z = -0.05 * smooth(38.6, 39.3, t) + 0.006 * Math.sin(t * 26); }
  yd.wu.uT.value = t; yd.wu.uS.value = t > 40 ? t - 40 : -1; yd.wu.uC.value.set(0.4, -8.2); yd.splash(nm === 'fall' ? t - 40 : -1, 0.4, -8.2);
  // ---- the TV
  if (nm === 'sitd') hs.tv.draw('title', t); else if (nm === 'pad' || nm === 'fb1') hs.tv.draw('off', t); else hs.tv.draw('drive', t);
  W.frontY.visible = nm === 'pad' || nm === 'fb2'; hs.desk.visible = nm !== 'pad' && nm !== 'fb2'; hs.case.parent.visible = true; hs.chair.position.x = nm === 'studs' || nm === 'insul' ? 1.2 : 1.93; hs.chair.position.z = nm === 'studs' || nm === 'insul' ? -3.5 : nm === 'pad' || nm === 'fb2' ? -2.42 : -3.2; hs.bed.scale.y = nm === 'ubed' ? 1.4 : end ? 1.15 : 1;

  pose(t, nm);
  // ---- puffs
  const PF = []; for (let i = 0; i < 4; i++) PF.push([0.25 + 0.45 * i, -0.2, 0.08, dresserZ(0.25 + 0.45 * i) + 0.6, 'push']); for (const [h] of HITS) PF.push([h, 0.05 + 0.9 * Math.sin(doorA(h + 0.12)), 0.1, -2.1, 'slide']); PF.push([14.28, -0.6, 1.2, -1.95, 'bar'], [14.28, -0.6, 1.2, -3.35, 'bar'], [44.12, -2.4, 0.1, -2.2, 'hinge'], [44.12, -1.4, 0.1, -2.1, 'hinge'], [46.3, -1.3, 0.1, -2.1, 'build']); for (const k of [6.98, 7.36, 7.8]) PF.push([k, -1.0, 0.55, -2.6, 'kick']);
  let si = 0; for (const [t0, x, y, z, sn] of PF) { const k = (t - t0) / 0.5; if (sn !== nm || k <= 0 || k >= 1) continue; for (let j = 0; j < 9 && si < W.puff.length; j++) { const s = W.puff[si++], an = hash(j + t0) * 6.28; s.visible = true; s.position.copy(M(x + Math.cos(an) * 0.35 * easeOut(k), F + y + 0.22 * k * hash(j * 3), z + Math.sin(an) * 0.35 * easeOut(k))); const q = (0.12 + 0.3 * k) * S * (0.6 + 0.6 * hash(j * 7)); s.scale.set(q, q, 1); s.material.opacity = 0.5 * (1 - k); } } for (; si < W.puff.length; si++) W.puff[si].visible = false;

  W.scene.updateMatrixWorld(true); W.cloudsM.u.uT.value = t; W.cloudsM.visible = !night;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  ctx.sky.mesh.position.copy(sh.pos); W.cloudsM.position.copy(sh.pos); yd.wu.uCam.value.copy(sh.pos).multiplyScalar(1 / S); yd.wu.uSun.value.copy(YARD.sunDir);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), q = 6 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, q * 1.2).addScaledVector(rt, q * 0.9).add(v3(0, q * 0.7, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); W.rimP.intensity = night ? 0.35 : 0.5; }
  W.bedL.intensity = nm === 'ubed' ? qn('bedl', 1.3) : end ? 2 : 0; W.fillL.position.copy(sh.pos).add(v3(0, 0.6 * S, 0)); W.fillL.intensity = { pad: 4, fb2: 4, under1: 1.5, ubed: 0.5, saw: 3, strip: 3, ear: 3, run: 4, block: 3, key: 2, books: 2 }[nm] || 0;
  let shake = 0; for (const [h] of HITS) if (nm === 'slide' && t > h && t < h + 0.2) shake = 0.5; if (nm === 'bar' && t > 14.28 && t < 14.45) shake = 0.4; if (nm === 'hinge' && t > 44.12 && t < 44.3) shake = 0.5;
  W.fxA.set(t, {}); W.cm.set(fb ? { mono: 0.6, contrast: 1.02 } : {});
  frame(ctx, t, sh, { steady: true, shake, shadowSpan: nm === 'doll' || nm === 'doll2' || end ? 48 : 32, captionsOff: ctx.dur - 0.02, tint: fb ? 'linear-gradient(rgba(255,190,90,0.16),rgba(255,190,90,0.16))' : undefined });
  drawOv(t, nm); return nm;
}

// ---- the 2D layer
function drawOv(t, nm) {
  const ov = W.ov, g = ov.g; ov.clear(); if (Q.get('noov')) return;
  const prw = (v) => { const p = v.clone().project(ctx.camera); return [(p.x * 0.5 + 0.5) * 1080, (-p.y * 0.5 + 0.5) * 1920]; }, pr = (x, y, z) => prw(M(x, y, z));
  const inn = (a, b) => (t > a && t < b ? easeOut(smooth(a, a + 0.14, t)) * (1 + 0.2 * Math.sin(PI * clamp((t - a) / 0.28))) * (1 - easeIn(smooth(b - 0.12, b, t))) : 0);
  const em = (name, a, b, c, dy = 0.42, px = 120, dx = 0) => { const k = inn(a, b); if (k <= 0.01) return; const [x, y] = prw(W.headP(c).add(M(dx, dy * Math.max(0.8, c.q), 0))), s = px * k; g.save(); g.translate(clamp(x, 90, 990), Math.max(170, y)); g.rotate(0.08 * Math.sin(t * 8)); g.drawImage(W.emo[name], -s / 2, -s / 2, s, s); g.restore(); };
  const bang = (a, b, x, y) => { const k = inn(a, b); if (k <= 0.01) return; g.save(); g.translate(x, y); g.scale(k, k); g.lineCap = 'round'; for (let i = 0; i < 8; i++) { const an = i * PI / 4 + 0.39; g.strokeStyle = '#ffc93c'; g.lineWidth = 8; g.beginPath(); g.moveTo(Math.cos(an) * 62, Math.sin(an) * 78); g.lineTo(Math.cos(an) * 88, Math.sin(an) * 108); g.stroke(); } ov.text('!', 0, 0, 140, '#f02a1c', '#ffffff', 18); g.restore(); };
  const label = (txt, a, b, x, y, px, py, col = '#ffc93c', sz = 62) => { const k = inn(a, b); if (k <= 0.01) return; g.strokeStyle = '#fff6ea'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y + 34); g.lineTo(lerp(x, px, k), lerp(y + 34, py, k)); g.stroke(); g.fillStyle = '#fff6ea'; g.beginPath(); g.arc(px, py, 9 * k, 0, 7); g.fill(); ov.text(txt, x, y, sz * k + 1, col, '#1a0d04', 16); };
  const waves = (x, y, dir, sc = 1, w = 3) => { g.lineCap = 'round'; for (let i = 0; i < w; i++) { const u = ((t * 1.1 + i / w) % 1); g.strokeStyle = i % 2 ? `rgba(255,244,220,${0.95 * Math.sin(u * PI)})` : `rgba(70,226,236,${0.95 * Math.sin(u * PI)})`; g.lineWidth = 9 * sc; g.beginPath(); const r = 34 * sc * (0.7 + 0.6 * u), cx = x + dir * 120 * sc * u; g.arc(cx - dir * r, y, r, dir > 0 ? -0.8 : PI - 0.8, dir > 0 ? 0.8 : PI + 0.8); g.stroke(); } };
  const sparkle = (a, b, x, y, s = 150) => { const k = inn(a, b) * (0.92 + 0.08 * Math.sin(t * 14)); if (k > 0.01) g.drawImage(W.emo.sparkles, x - s * k / 2, y - s * k / 2, s * k, s * k); };
  const q = (a, b, c, dy = 0.5, px = 170) => { const k = inn(a, b); if (k <= 0.01) return; const [x, y] = prw(W.headP(c).add(M(0, dy, 0))); ov.text('?', x, y + 8 * Math.sin(t * 6), px * k + 1, '#f02a1c', '#ffffff', 18); };
  switch (nm) {
    case 'push': em('smirk', 1.2, 2.13, B, 0.5, 150); break;
    case 'hall1': { const [x, y] = pr(-0.95, F + 1.55, -2.65); bang(3.2, 3.8, x, y); break; }
    case 'doll': sparkle(5.1, 6.27, ...pr(2.6, F + 2.1, -2.5), 190); break;
    case 'kick': { const [x, y] = pr(-0.95, F + 1.6, -2.65); bang(6.98, 7.3, x, y); bang(7.36, 7.75, x, y); break; }
    case 'slide': { const [x, y] = pr(-0.6, F + 1.75, -2.5); for (const [h] of HITS) bang(h, h + 0.42, x, y); break; }
    case 'brk1': { const [x, y] = pr(-0.7, F + 1.28, -3.38); label('STEEL BRACKETS', 10.95, 11.63, 540, Math.min(y - 330, 480), x, y); break; }
    case 'gate': { em('cry', 15.25, 16.03, L, 0.5, 140); em('party', 15.15, 16.03, B, 0.62, 150); const [x, y] = pr(-0.86, F + 1.25, -2.65); label('CASTLE GATE', 15.45, 16.03, x, 420, x, y); break; }
    case 'ear': if (t > 16.9) { const [x, y] = pr(4.25, F + 1.0, -3.3); waves(x - 70, y, 1, 1.1); } break;
    case 'game': { const [x, y] = pr(2.4, F + 1.35, -4.0); waves(x - 10, y, 1, 1.3); const k = W.hs.clock.getWorldPosition(v3()), [cx, cy] = prw(k); label('2:00 AM', 19.4, 20.17, Math.min(cx, 860), cy - 170, cx, cy - 20, '#ff4a2a', 78); break; }
    case 'run': em('scream', 20.25, 21.43, L, 0.5, 160); break;
    case 'gap': { const [x0, y0] = pr(3.95, F + 2.1, -0.1), [x1] = pr(4.25, F + 2.1, -0.1), k = smooth(23.55, 23.75, t); ov.arrow(x0, y0, x1, y0, k, '#ffc93c'); ov.text('AIR GAP', (x0 + x1) / 2, y0 - 80, 70 * k + 1, '#ffc93c', '#1a0d04', 16); break; }
    case 'block': { const [x, y] = pr(4.15, F + 1.0, -2.6); waves(x - 170, y, 1, 1.1, 2); g.lineCap = 'round'; for (const [c, w] of [['#fff', 30], ['#f02a1c', 18]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x - 42, y - 42); g.lineTo(x + 42, y + 42); g.moveTo(x + 42, y - 42); g.lineTo(x - 42, y + 42); g.stroke(); } q(26.5, 28.2, L, 0.55); break; }
    case 'under1': em('eyes', 28.6, 29.85, L, 0.42, 150, -0.1); break;
    case 'under2': em('weary', 34.45, 35.13, L, 0.45, 140); break;
    case 'tree': if (t > 36.5) { const pts = [pr(-1.38, 0.4, -6.4), pr(-1.38, 4.6, -6.4), pr(-0.7, 5.15, -6.2), pr(0.35, 5.05, -5.6)], ls = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), tot = ls.reduce((a, b) => a + b); let left = tot * ease(36.5, 37.2, t), pp = [pts[0]]; for (let i = 0; i < 3 && left > 0; i++) { const k = Math.min(1, left / ls[i]); pp.push([lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]); left -= ls[i]; } g.lineJoin = 'round'; g.lineCap = 'round'; for (const [c, w, ds] of [['#fff', 24, []], ['#4ad03a', 14, [30, 18]]]) { g.strokeStyle = c; g.lineWidth = w; g.setLineDash(ds); g.beginPath(); pp.forEach((p) => g.lineTo(...p)); g.stroke(); } g.setLineDash([]); const e = pp[pp.length - 1], f = pp[pp.length - 2] || e, an = Math.atan2(e[1] - f[1], e[0] - f[0]); g.save(); g.translate(...e); g.rotate(an); g.fillStyle = '#4ad03a'; g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.moveTo(52, 0); g.lineTo(-8, -38); g.lineTo(-8, 38); g.closePath(); g.stroke(); g.fill(); g.restore(); } break;
    case 'fall': em('scream', 39.5, 41.2, L, 0.55, 150); if (t > 40.2) { const k = smooth(40.2, 40.4, t), [x0, y0] = pr(-0.34, 5.0, -5.6), [x1] = pr(0.35, 5.0, -5.0); ov.arrow(x0, y0, x1, y0, k, '#ffc93c'); ov.text('TOO FAR', (x0 + x1) / 2, y0 - 90, 80 * k + 1, '#ffc93c', '#1a0d04', 16); } break;
    case 'mom': { const [x, y] = prw(W.headP(Mo).add(M(0.1, 0.55, 0))); bang(41.98, 42.6, x, y); em('smirk', 42.1, 42.97, L, 0.5, 150); break; }
    case 'hinge': { const [x, y] = pr(-1.9, F + 0.35, -2.2); bang(44.12, 44.6, x, y); em('party', 44.25, 44.97, L, 0.55, 140); break; }
    case 'build': sparkle(46.35, 47.13, ...pr(-1.15, F + 2.2, -2.2), 190); break;
    case 'books': em('oh', 47.8, 48.5, B, 0.5, 160); break;
    case 'key': { const [x, y] = prw(W.keyP().add(M(0, 0.15, 0))); if (t < 49.2) { ov.circle(x, y, 95, smooth(48.85, 49.0, t), '#fff6ea', 12); g.lineCap = 'round'; g.strokeStyle = '#8a4516'; g.lineWidth = 24; g.beginPath(); g.moveTo(x + 70, y + 70); g.lineTo(x + 130, y + 130); g.stroke(); } break; }
    case 'doll2': q(50.2, 51.43, Mo, 0.6, 150); break;
    case 'pad': { if (t > 54.85) { const k = inn(54.85, 60), [x, y] = prw(W.hold.pad.position.clone().add(M(0, -0.16, 0))); g.save(); g.translate(clamp(x + 10, 200, 880), Math.min(1130, y + 60)); g.scale(k, k); g.beginPath(); g.roundRect(-95, -50, 190, 100, 18); g.fillStyle = '#241a16'; g.fill(); g.lineWidth = 12; g.strokeStyle = '#fff6ea'; g.stroke(); g.fillStyle = '#fff6ea'; g.fillRect(101, -24, 18, 48); if (Math.floor(t * 6) % 2) { g.fillStyle = '#f02a1c'; g.beginPath(); g.roundRect(-80, -36, 26, 72, 8); g.fill(); } ov.text('0%', 0, 96, 74, '#f02a1c', '#ffffff', 14); g.restore(); } em('scream', 55.25, 55.87, B, 0.12, 140, -0.28); break; }
    case 'fb1': em('shush', 56.4, 57.6, L, 0.52, 130); break;
    case 'fb2': em('party', 58.25, 59.2, L, 0.18, 150, -0.26); break;
    case 'ubed': em('smirk', 59.9, 61.1, L, 0.12, 150, -0.3); break;
    case 'end': em('weary', 61.7, 63.7, B, 0.55, 110); break;
  }
}

function tex(base, seed) { return HS.ctex(128, 128, (c) => { c.fillStyle = base; c.fillRect(0, 0, 128, 128); for (let i = 0; i < 1500; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'; c.fillRect(hash(i + seed) * 128, hash(i * 3 + seed) * 128, 1 + 2 * hash(i), 4); } }, [1, 1]); }
// repaint the parts (by the material's name); returns the torso box (torso space)
function dress(c, map, hide) {
  c.root.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true; const n = o.material?.name || ''; if (hide && hide.test(n)) { o.visible = false; return; } for (const [re, mt] of map) if (re.test(n)) { o.material = mt; break; } });
  const b = new THREE.Box3(); c.torso.children.forEach((m) => { if (m.isMesh && m.visible) { m.geometry.computeBoundingBox(); b.union(m.geometry.boundingBox); } }); return b;
}
async function cast(scene) {
  const skin = '#f0c8a0', sk = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.75, emissive: skin, emissiveIntensity: 0.06 }), fab = (col, s = 1) => new THREE.MeshStandardMaterial({ map: tex(col, s), roughness: 0.85 });
  const mk = (avatar, q) => { const c = makeCharacter({ avatar, alti: true, skin, caustic: false, scale: 1 }); c.alti = true; c.q = q; scene.add(c.root); return c; };
  B = W.B = mk('farm_bacon_hair', qn('bq', 1.0)); L = W.L = mk('farm_ep30_boy', qn('lq', 0.72)); Mo = W.Mo = mk('farm_classic_mom', qn('mq', 1.06));
  const teal = fab('#12a0ae'), jean = fab('#2c5490', 2), white = HS.std('#f4ecde', { roughness: 0.6 }), maroon = fab('#9a1c2c', 3), denim = fab('#2f63b4', 4), navy = HS.std('#243a8a', { roughness: 0.85 }), tealB = fab('#22b89a', 6), blk = HS.std('#1e1a1e');
  const add = (par, m) => { m.castShadow = m.receiveShadow = true; par.add(m); return m; };
  { const b = dress(B, [[/Torso|UpperArm|LowerArm/, teal], [/Hand/, sk], [/Leg/, jean], [/Foot/, white]]), w = b.max.x - b.min.x, h = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, dp = b.max.z - b.min.z;
    const dt = HS.ctex(512, 512, (x) => { x.fillStyle = '#12a0ae'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) if ((i + j) % 2) { x.fillStyle = '#5ae03a'; x.save(); x.translate(60 + i * 33, 60 + j * 33); x.transform(1, 0, -0.5, 1, 0, 0); x.fillRect(0, 0, 33, 33); x.restore(); } x.font = '900 150px ITTInter, Arial Black'; x.textAlign = 'center'; x.lineWidth = 26; x.strokeStyle = '#0c6a78'; x.strokeText('1993', 256, 300); x.fillStyle = '#fff6ea'; x.fillText('1993', 256, 300); });
    const pl = add(B.torso, new THREE.Mesh(new THREE.PlaneGeometry(w * 0.72, h * 0.5), new THREE.MeshStandardMaterial({ map: dt, roughness: 0.85 }))); pl.position.set(cx, b.min.y + h * 0.52, b.min.z - 0.012); pl.rotation.y = PI;
    const hood = add(B.torso, new THREE.Mesh(new THREE.TorusGeometry(w * 0.3, w * 0.11, 12, 24, PI * 1.5), teal)); hood.rotation.set(-PI / 2 + 0.28, 0, PI * 0.75 + 0); hood.position.set(cx, b.max.y - 0.02, cz - dp * 0.22); hood.rotation.z = -PI * 0.25 + PI; hood.scale.z = 1.0; W.hood = hood;
    const pk = add(B.torso, HS.rbox(w * 0.62, h * 0.26, 0.06, 0.03, fab('#0e8c9a', 8), cx, b.min.y + h * 0.28, b.max.z + 0.015)); for (const s of [-1, 1]) { add(B.torso, HS.cyl(0.018, 0.018, h * 0.3, white, cx + s * w * 0.1, b.max.y - h * 0.2, b.max.z + 0.02)); } add(B.torso, HS.box(0.03, h * 0.98, 0.01, white, cx, b.min.y + h * 0.5, b.max.z + 0.006)); }
  { const b = dress(L, [[/UpperTorso|UpperArm/, maroon], [/LowerTorso|Leg/, denim], [/Hand|LowerArm/, sk], [/Foot/, white]]), w = b.max.x - b.min.x, h = b.max.y - b.min.y, cx = (b.min.x + b.max.x) / 2;
    add(L.torso, HS.rbox(w * 0.66, h * 0.6, 0.06, 0.03, denim, cx, b.min.y + h * 0.36, b.max.z + 0.01)); add(L.torso, HS.rbox(w * 0.34, h * 0.2, 0.05, 0.02, fab('#24539c', 9), cx, b.min.y + h * 0.46, b.max.z + 0.035)); add(L.torso, HS.rbox(w * 0.7, h * 0.36, 0.06, 0.03, denim, cx, b.min.y + h * 0.24, b.min.z - 0.01));
    for (const s of [-1, 1]) { const x = cx + s * w * 0.25; add(L.torso, HS.box(w * 0.1, h * 0.42, 0.03, denim, x, b.max.y - h * 0.19, b.max.z + 0.012)); add(L.torso, HS.box(w * 0.1, h * 0.62, 0.03, denim, x, b.max.y - h * 0.3, b.min.z - 0.012)); add(L.torso, HS.box(w * 0.1, 0.035, b.max.z - b.min.z + 0.05, denim, x, b.max.y + 0.012, (b.min.z + b.max.z) / 2)); const bt = add(L.torso, HS.cyl(0.05, 0.05, 0.03, HS.BRASS, x, b.min.y + h * 0.62, b.max.z + 0.05)); bt.rotation.x = PI / 2; } }
  { const b = dress(Mo, [[/Hair/, HS.std('#3a2016', { roughness: 0.6 })], [/Sweater|UpperTorso|UpperArm/, tealB], [/LowerTorso|UpperLeg/, navy], [/Hand|LowerArm|LowerLeg/, sk], [/Foot/, blk]], null), w = b.max.x - b.min.x, dp = b.max.z - b.min.z; const sk1 = add(Mo.hips, new THREE.Mesh(new THREE.CylinderGeometry(w * 0.53, w * 0.66, Mo.hipY * 0.62, 28), navy)); sk1.position.set(0, -Mo.hipY * 0.2, 0); sk1.scale.z = 1.0; W.skirt = sk1;
    const col = add(Mo.torso, new THREE.Mesh(new THREE.TorusGeometry(w * 0.2, 0.05, 8, 20), white)); col.rotation.x = PI / 2; col.position.set(0, b.max.y, (b.min.z + b.max.z) / 2); }
  for (const c of [B, L]) c.arms.forEach((a) => { a.position.x *= 0.95; a.children.forEach((m) => { if (m.isMesh) { m.geometry = m.geometry.clone(); m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox, mx = (q.min.x + q.max.x) / 2, mz = (q.min.z + q.max.z) / 2; m.geometry.translate(-mx, 0, -mz).scale(0.8, 1, 0.8).translate(mx * 0.95, 0, mz); } }); });
  { const hb = new THREE.Box3(); B.head.traverse((o) => { if (o.isMesh && !/acc|Hair/i.test(o.material?.name || '')) { o.geometry.computeBoundingBox(); hb.union(o.geometry.boundingBox); } }); const z = hb.getSize(v3()), k = hb.getCenter(v3()); add(B.head, HS.rbox(z.x * 1.04, z.y * 0.74, z.z * 0.66, z.x * 0.3, HS.std('#5a3010', { roughness: 0.7 }), k.x, hb.max.y - z.y * 0.34, hb.min.z + z.z * 0.31)); console.warn('head', z.x, z.y, z.z); }
  for (const c of [B, L, Mo]) { jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const sx = c.arms[0].getWorldPosition(v3()).x; c.leftSide = sx > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); }); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3())); c.hipM = c.hipY * c.q / S; const bb = new THREE.Box3().setFromObject(c.root); console.warn('cast', c.avatar, 'h', (bb.max.y / S).toFixed(2), 'y0', (bb.min.y / S).toFixed(2), 'w', ((bb.max.x - bb.min.x) / S).toFixed(2), 'hip', c.hipM.toFixed(2), JSON.stringify(Object.fromEntries(Object.entries(c.J).map(([k, x]) => [k, +(x * c.q / S).toFixed(2)])))); }
  W.headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(c.eyeL.clone()); }; W.hipsP = (c) => { c.root.updateMatrixWorld(true); return c.hips.getWorldPosition(v3()); };
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: ['farm_bacon_hair', 'farm_ep30_boy', 'farm_classic_mom'] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.1; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1395px', webkitTextStroke: '14px #000', textShadow: '0 6px 0 rgba(0,0,0,0.5)' }); ctx.capFade = false;
  await loadAlti(['neutral', 'angry', 'fury', 'focused', 'smirk', 'smug', 'happy', 'laugh', 'cry', 'sad', 'shocked', 'terrified', 'nervous', 'suspicious', 'surprised', 'skeptic', 'grin', 'blink']);
  await loadPF(['floor-houseplant-8fad17', 'pupil-backpack-d9b5fb', 'base-cabinet-run-71d050', 'fridge-freezer-fb9b5a', 'floor-lamp-f0ba3f', 'oak-tree-50ee7c', 'broadleaf-oak-997c22', 'potted-shrub-43bd21', 'flower-bed-708e73', 'beach-ball-4b2a9b']);
  U.skinGlow = 0.1; await cast(scene);
  const ld = new THREE.TextureLoader(), eggs = await Promise.all(['llamacorn', 'roblox_song'].map((n) => ld.loadAsync(`/web/assets/eggs/${n}.jpg`))); eggs.forEach((x) => { x.colorSpace = THREE.SRGBColorSpace; });
  W.emo = {}; await Promise.all(['smirk', 'cry', 'party', 'scream', 'weary', 'eyes', 'oh', 'shush', 'sparkles'].map(async (n) => { const i = new Image(); i.src = `/web/assets/emoji936/${n}.png`; await i.decode(); W.emo[n] = i; }));
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R); W.hs = HS.buildHouse(R, eggs); W.frontY = HS.grp(0, 0, 0, R); for (const [x, z, k, id] of [[-5, 13, 1, 0], [0.2, 17, 1.2, 1], [4.6, 14, 1, 0], [8, 18, 1.2, 1], [-9, 18, 1.1, 1], [12, 14, 1, 0]]) pf(id ? 'oak-tree-50ee7c' : 'broadleaf-oak-997c22', { s: k / S, x, y: -0.3, z, ry: x, parent: W.frontY }); for (let i = 0; i < 9; i++) pf('flower-bed-708e73', { s: 1.3 / S, x: -2.5 + i * 1.35, y: -0.3, z: 5.2, ry: PI, parent: W.frontY }); for (let i = 0; i < 70; i++) HS.box(0.13, 1.1, 0.04, HS.MAT.trim, -7 + i * 0.24, 0.25, 8, W.frontY); for (const y of [0, 0.5]) HS.box(17, 0.1, 0.05, HS.MAT.trim, 1.4, y, 8.04, W.frontY); W.Y = HS.buildYard(R, TR.grassTex(7));
  W.keyP = () => { W.hs.key = W.hs.case.key; return W.hs.case.key.getWorldPosition(v3()).add(M(-0.02, 0.2, 0)); };
  W.planks = HS.grp(-2.5, F, -2.9, R); for (let i = 0; i < 5; i++) HS.box(0.22, 0.04, 1.2, HS.MAT.pine, (i % 2) * 0.05, 0.03 + i * 0.045, 0, W.planks);
  W.li = [[-2.1, F + 2.35], [1.8, F + 2.35], [6.4, F + 2.35], [-0.6, 2.4], [5.4, 2.4]].map(([x, y]) => { const l = new THREE.PointLight('#ffc98a', 0, 6.5 * S, 1.15); l.position.copy(M(x, y, -2.1)); scene.add(l); return l; });
  const pl = (c, x, y, z, d) => { const l = new THREE.PointLight(c, 0, d * S, 1.2); l.position.copy(M(x, y, z)); scene.add(l); return l; }; W.tvL = pl('#a8b4ff', 1.93, F + 1.15, -3.85, 3); W.gapL = pl('#ffdf9e', -1.08, F + 0.14, -2.6, 1.8); W.bedL = pl('#ff9a58', 2.5, F + 0.5, -0.5, 2.2); W.fillL = pl('#ffdcb0', 0, 0, 0, 4.5);
  W.hold = { drill: HS.drill(), hammer: HS.hammer(), saw: HS.saw(), cup: HS.cup(), basket: HS.basket(), pad: HS.pad() }; for (const o of Object.values(W.hold)) { o.scale.setScalar(S); scene.add(o); }
  W.puff = Array.from({ length: 40 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: T7.softTex, color: '#f0e2c8', transparent: true, depthWrite: false, opacity: 0.4 })); s.visible = false; scene.add(s); return s; });
  W.cloudsM = FX.clouds(scene); W.rimP = new THREE.DirectionalLight('#ffc98e', 0); scene.add(W.rimP, W.rimP.target);
  W.ov = FX.overlay(); W.fxA = installActionFX(ctx); W.cm = installColorMono(ctx);
  W.shots = shots(); window.__ep936 = { W, THREE, ctx };
  return expose(ctx, renderAt, 5.5, T);
}
