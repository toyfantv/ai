// ep977 "Power Line Falls on Your Car? Don't Get Out": a shot-for-shot remake of YouTube sMsdVCY6ohY (Kitabel Film, 67.7 s, 9:16) on
// its ORIGINAL soundtrack (tools/ep977/prep.py). A storm at dusk, warm light: a line falls on a blue SUV; stay in (the voltage rings,
// the metal body carries the current round you), call 911, wave people back; if it burns: door, arms in, jump clear, feet together,
// shuffle; a silent line isn't a dead line. The end loops into the start.
// Metres; the car stands at the origin facing +z (its left, the driver's side, is +x). Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import { rain, ripples, embers } from '../engine/fire796.js';
import * as K from '../engine/vfxkit/index.js';
import * as E from '../engine/power977.js';

const { S, M, hash } = E;
let ctx;
const W = {}, PI = Math.PI;
const Q = new URLSearchParams(location.search);
const EPID = 'ep977';
const qn = (k, d) => +(Q.get(k) ?? d);
const AVS = qn('avs', 1.0), CK = qn('ck', 1.45);
const AV = { man: 'farm_kai', woman: 'farm_claire' };
const POLE = [-5.4, -3.2], LAND = v3(3.5, 0, -0.9), BIG = v3(4.95, 0, -0.9);
// the cuts (the source's)
const C = { hero: 0, win: 1.7, sill: 3.4, high: 5.0, top: 8.0, tire: 11.2, xside: 14.6, x34: 17.0, face: 20.3, topin: 23.5, phone: 27.0, call: 28.6, run: 30.9, wave: 33.0, fire: 35.1, pov: 37.0, door: 38.9, jump: 41.55, feet: 45.0, shuf: 47.5, step: 51.0, legs: 54.2, twist: 57.5, silent: 58.7, pole: 61.0, again: 63.2, loop: 65.3 };
const FIRE = 35.95, HIT = 0.78;

// ---- light: a storm at a warm dusk
const ENV = { ...DAY, ...P({ top: '#7468a0', horizon: '#ffb46a', haze: '#d89064', sunColor: '#ffc07a', hemiSky: '#a08cd8', hemiGround: '#7a5230' }),
  sunDir: v3(0.75, 0.42, 0.5), sunI: qn('sun', 2.3), hemiI: qn('hemi', 1.1), amb: 0.2, envI: qn('envi', 0.55), bounce: 0.45, exposure: qn('ex', 1.22),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.12), contrast: qn('con', 1.08), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0.5, moon: 0, win: 0, lamp: 0 };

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

// ---- the shots (metres)
function shots() {
  const Sx = []; const add = (name, t0, f) => Sx.push({ name, t0: () => t0, t1: () => 0, f });
  const A = (p, l, fov, o = {}) => ({ pos: M(...p), look: M(...l), fov, ...o });
  const L3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  const hero = (k) => A(L3([6.4, 1.35, 8.6], [5.4, 1.45, 7.6], k), [-0.3, 2.35, -0.2], 46);
  const hd = () => W.headP(W.man).divideScalar(S).toArray();
  add('hero', C.hero, (u) => hero(easeOut(u)));
  add('win', C.win, (u) => { const h = hd(); return A([h[0] + 3.3 - 0.4 * u, h[1] + 0.16, h[2] + 0.75 + 0.1 * u], [h[0] + 0.1, h[1] - 0.3, h[2] + 0.12], 42); });
  add('sill', C.sill, (u) => A([4.4 - 0.3 * u, 0.42, 2.6 - 0.5 * u], [1.0, 0.72, -0.1], 50));
  add('high', C.high, (u) => A(L3([9.5, 6.4, -7.5], [10.5, 8.4, -8.5], easeInOut(u)), [1.2, 0.2, 0.9], 48));
  add('top', C.top, (u) => { const h = lerp(17, 52, easeInOut(clamp(u * 1.35))); return A([0.6, h, -0.02 * h], [0.6, 0, 0], 46, { span: 110 }); });
  add('tire', C.tire, (u) => { const b = W.tire; return A([b.x + 2.7 - 0.25 * u, 0.7, b.z + 0.9], [b.x + 0.15, 0.66, b.z - 0.12], 44); });
  add('xside', C.xside, (u) => A([11.2 - 0.6 * u, 1.75, 0.5], [0, 1.35, 0.35], 46));
  add('x34', C.x34, (u) => { const k = easeInOut(u), a = lerp(0.75, 0.1, k); return A([9 * Math.cos(a) + 0.4, lerp(5.6, 3.6, k), 9 * Math.sin(a)], [0.2, 0.95, 0.1], 50); });
  add('face', C.face, (u) => { const h = hd(); return A([h[0] + 0.15, h[1] + 0.62, h[2] + 4.2 - 0.4 * u], [h[0] + 0.05, h[1] - 0.12, h[2]], 34); });
  add('topin', C.topin, (u) => A([0.25, 7.4 - 0.4 * u, -0.1], [0.25, 0, 0.25], 42));
  add('phone', C.phone, (u) => { const p = W.phoneP(27.8).clone().divideScalar(S).toArray(); return A([W.head.x - 0.04, W.head.y + 0.02, W.head.z + 0.06 + 0.04 * u], [p[0] + 0.02, p[1], p[2]], 46); });
  add('call', C.call, (u) => { const h = hd(); return A([h[0] - 0.95, h[1] + 0.0, h[2] + 0.78 - 0.05 * u], [h[0] - 0.04, h[1] - 0.12, h[2] + 0.02], 56); });
  add('run', C.run, (u, t) => { const z = runZ(t); return A([11.3, 1.5, z - 1.2], [4.8, 1.25, z - 0.6], 42); });
  add('wave', C.wave, (u) => A([2.3 - 0.2 * u, 2.05, 7.6 - 0.5 * u], [0.45, 1.5, 1.0], 42));
  add('fire', C.fire, (u) => A([3.4, 0.85, 8.2 - 0.5 * u], [0.0, 1.9, 1.2], 48));
  add('pov', C.pov, (u) => { const h = hd(); return A([h[0] - 0.62, h[1] + 0.12, h[2] - 0.85 + 0.12 * u], [h[0] - 0.2, h[1] - 0.1, h[2] + 2], 60); });
  add('door', C.door, (u) => A([6.6 - 0.5 * u, 2.0, -3.0 + 0.2 * u], [1.45, 1.25, 0.1], 46));
  add('jump', C.jump, (u, t) => { const p = manP(t); return A([p.x * 0.35 + 2.2, 1.25, -6.9], [lerp(1.3, p.x, 0.6), 1.45, -0.4], 46); });
  add('feet', C.feet, (u) => A([LAND.x + 2.3 - 0.2 * u, 0.45, LAND.z - 1.9], [LAND.x, 0.36, LAND.z], 40));
  add('shuf', C.shuf, (u, t) => { const p = manP(t); return A([p.x + 5.3, 1.25, p.z - 2.0], [p.x - 0.1, 0.72, p.z + 0.05], 44); });
  add('step', C.step, (u) => A([13.2, 4.4, -4.4 + 0.5 * u], [4.3, 0.9, 0.1], 38));
  add('legs', C.legs, (u) => A([BIG.x + 1.1, 1.0, BIG.z - 3.6 + 0.3 * u], [BIG.x, 0.82, BIG.z], 42));
  add('twist', C.twist, (u) => A([7.9, 0.8, 8.8 - 0.3 * u], [7.0, 0.62, 4.6], 42));
  add('silent', C.silent, (u) => A([7.8 - 0.3 * u, 0.5, 7.6], [6.95, 0.45, 4.6], 42));
  add('pole', C.pole, (u) => A([POLE[0] + 2.9 - 0.2 * u, 2.1, POLE[1] + 5.0], [POLE[0] + 0.1, 5.9, POLE[1]], 46));
  add('again', C.again, (u) => A(L3([9.8, 6.6, -7.8], [9.2, 6.0, -7.3], u), [0.8, 1.1, 1.2], 48));
  add('loop', C.loop, () => hero(0));
  Sx.forEach((x, i) => { const nx = Sx[i + 1]; x.t1 = nx ? () => nx.t0() : () => ctx.dur + 1; }); return Sx;
}

// ---------------------------------------------------------------- the man
// where his feet are from the door on (metres)
function manP(t) {
  const sill = v3(W.seat.x + 0.75, W.sillY, W.seat.z + 0.1);
  if (t < 41.55) return sill;
  if (t < C.feet) { const k = smooth(41.55, 44.95, t) * 0.35 + clamp((t - 41.55) / 3.4) * 0.65, p = sill.clone().lerp(LAND, k); p.y = lerp(sill.y, 0.16, k) + 2.85 * k * (1 - k); return p; }
  if (t < C.shuf) { const p = LAND.clone(); p.y = 0.5 * (1 - easeIn(clamp((t - C.feet) / 0.28))); return p; }
  if (t < C.step) { const p = LAND.clone(); const st = (t - C.shuf) * 2.6, k = Math.floor(st) + smooth(0.25, 0.75, st % 1); p.x += k * 0.11; return p; }
  return BIG.clone();
}
// seated: hips on the cushion, feet on the floor; narrowed a little so his shoulders clear the door
function seated(c) {
  const s = W.seat; c.root.scale.set(AVS * qn('snx', 0.84), AVS * 0.94, AVS * 0.94);
  c.root.position.set(s.x * S, s.y * S - c.hipY * 0.94 * AVS + 0.1 * S, s.z * S); c.root.updateMatrixWorld(true);
  for (const i of [0, 1]) { const sd = i === c.leftSide ? 1 : -1; leg(c, i, M(s.x + sd * 0.14, W.floorY + 0.14, s.z + qn('ftz', 0.78)), v3(0, 1, 0.4)); }
}
const grip = (sd) => W.wheelC.clone().add(M(sd * 0.22, 0.05, -0.06));
const onWheel = (c) => { for (const i of [0, 1]) { const sd = i === c.leftSide ? 1 : -1; arm(c, i, grip(sd), v3(sd * 0.5, -1, 0)); } };
function poseMan(t, name) {
  const c = W.man, R = c.rightSide, Lf = c.leftSide; rs(c); c.root.visible = t < C.twist || t >= C.loop; c.neck.visible = true; W.phone.visible = false;
  const tr = Math.sin(t * 31) * 0.012;                                 // a nervous tremble
  if (t < C.door || t >= C.loop) {
    seated(c);
    if (name === 'hero' || name === 'loop') { onWheel(c); const sh = t < C.loop && t > HIT; c.neck.rotation.x = sh ? -0.25 : 0; face(c, sh ? 'terrified' : 'neutral', t, 0.4, { noBlink: sh }); }
    else if (name === 'win') { onWheel(c);   // reaches for the door handle, then snatches the hand back at "not"
      const r = ease(1.75, 2.1, t) * (1 - ease(2.35, 2.6, t)); arm(c, Lf, lp3(grip(1), M(W.seat.x + 0.38, W.wheelC.y / S - 0.05, W.seat.z + 0.5), r), v3(0.5, -1, 0)); c.neck.rotation.y = 0.75 * ease(1.75, 2.0, t) - 0.1 * ease(2.5, 2.9, t) + tr; c.neck.rotation.x = 0.12 * r; face(c, t > 2.35 ? 'terrified' : 'nervous', t, 0.3); }
    else if (name === 'face') { onWheel(c); c.neck.rotation.y = 0.45; const ok = t > 22.3; c.neck.rotation.x = ok ? 0.12 * Math.sin((t - 22.3) * 9) * Math.exp(-(t - 22.3) * 1.2) : tr; face(c, ok ? 'happy' : 'nervous', t, 0.5); }
    else if (name === 'topin') { const k = ease(24.9, 25.5, t); for (const i of [0, 1]) { const sd = i === Lf ? 1 : -1; arm(c, i, lp3(grip(sd), M(W.seat.x + sd * 0.16, W.seat.y + 0.34, W.seat.z + 0.42), k), v3(sd, -1, 0)); } c.neck.rotation.x = 0.1; face(c, 'nervous', t); }
    else if (name === 'phone') { onWheel(c); const pp = W.phoneP(t); W.phone.visible = true; arm(c, R, pp.clone().add(M(-0.02, -0.2, 0.04)), v3(-0.1, -1, -0.3)); W.phone.position.copy(pp); W.phone.up.set(0, 1, 0); W.phone.lookAt(M(W.head.x - 0.04, W.head.y + 0.02, W.head.z + 0.08)); c.neck.visible = false; face(c, 'nervous', t); }
    else if (name === 'call') { onWheel(c); W.phone.visible = true; c.neck.rotation.y = -0.3 + 0.08 * Math.sin(t * 2); c.root.updateMatrixWorld(true); const hp = c.neck.localToWorld(W.earL.clone()).add(v3(-0.07 * S, 0, 0)); arm(c, R, hp.clone().add(v3(-0.03 * S, -0.05 * S, 0)), v3(-0.35, -1, 0.1)); W.phone.position.copy(hp).add(v3(0.0, -0.04 * S, 0.06 * S)); W.phone.rotation.set(0.25, -PI / 2, 0, 'YXZ'); face(c, 'scared', t, 0.2); }
    else if (name === 'wave') { for (const i of [0, 1]) { const sd = i === Lf ? 1 : -1, q = Math.sin(t * 11) * 0.17; arm(c, i, M(W.seat.x + sd * (0.24 + q), W.head.y + 0.02, W.seat.z + 0.5), v3(sd, -0.6, 0)); } c.neck.rotation.x = 0.04; face(c, t > 33.2 ? 'terrified' : 'scared', t, 0.2); }
    else if (name === 'fire') { onWheel(c); c.neck.rotation.x = -0.1; face(c, t > FIRE ? 'terrified' : 'nervous', t); }
    else if (name === 'pov') { onWheel(c); c.neck.rotation.y = -0.2 + 0.4 * ease(37.9, 38.4, t); face(c, 'terrified', t); }
    else { onWheel(c); face(c, 'nervous', t); }
    return;
  }
  // ---- out of the car
  const p = manP(t), cross = ease(40.05, 40.6, t);
  const fold = (k) => { c.root.updateMatrixWorld(true); const y = c.root.rotation.y, o = c.torso.getWorldPosition(v3()); o.y = c.root.position.y + c.hipY * c.root.scale.y + 0.36 * S; const f = fwd(y), r = rgt(y); arm(c, R, o.clone().addScaledVector(f, 0.3 * S).addScaledVector(r, -0.16 * S), v3(0, -1, 0).addScaledVector(r, 0.8), k); arm(c, Lf, o.clone().addScaledVector(f, 0.37 * S).addScaledVector(r, 0.16 * S).add(v3(0, 0.07 * S, 0)), v3(0, -1, 0).addScaledVector(r, -0.8), k); };
  if (t < 41.55) {   // turned in the seat, perched on the edge, feet tucked over the sill (nothing touches the ground)
    const k = ease(39.4, 40.0, t), s = W.seat, up = ease(41.15, 41.5, t);
    c.root.scale.set(AVS * lerp(0.84, 0.92, k), AVS * 0.94, AVS * 0.94);
    c.root.position.set(lerp(s.x, s.x + 0.32, k) * S, s.y * S - c.hipY * 0.94 + (0.03 + 0.06 * up) * S, (s.z + 0.12 * k) * S); c.root.rotation.y = lerp(0, PI / 2, k); c.root.updateMatrixWorld(true);
    for (const i of [0, 1]) { const sd = i === Lf ? 1 : -1; const a = M(s.x + sd * 0.14, W.floorY + 0.14, s.z + 0.78), b = M(s.x + 0.98, W.sillY + 0.12, s.z + 0.12 - sd * 0.12); leg(c, i, lp3(a, b, k), v3(k, 1, 0.4 * (1 - k))); }
    c.torso.rotation.x = 0.12; if (cross < 0.02) arm(c, Lf, lp3(grip(1), M(s.x + 0.75, W.head.y - 0.55, s.z + 0.55), ease(39.4, 39.65, t)), v3(0.4, -1, 0)); else fold(cross);
    c.neck.rotation.x = 0.1; face(c, 'scared', t, 0.3); return;
  }
  place(c, M(p.x, p.y, p.z), PI / 2);
  if (t < C.feet) { const k = clamp((t - 41.55) / 3.4), tk = Math.sin(clamp(k * 1.05) * PI); c.torso.rotation.x = 0.12 * tk; for (const i of [0, 1]) { c.legs[i].rotation.x = -0.75 * tk; c.knee[i].rotation.x = 1.25 * tk; } fold(1); face(c, 'terrified', t, 0.3, { noBlink: true }); return; }
  if (t < C.shuf) { const dt = t - C.feet - 0.28, q = dt < 0 ? 0 : Math.exp(-dt * 5) * Math.sin(Math.min(PI, dt * 14 + 0.6)); squat(c, p, Math.max(0, q) * 0.16); fold(1); face(c, 'focused', t); return; }
  if (t < C.step) { const st = (t - C.shuf) * 2.6, fr = st % 1, li = Math.floor(st) % 2; c.legs[li].rotation.x = -0.13 * Math.sin(smooth(0.25, 0.75, fr) * PI); for (const i of [0, 1]) c.legs[i].rotation.z -= Math.sign(c.legs[i].position.x) * qn('in', 0.1); c.torso.rotation.z = 0.04 * Math.sin(st * PI); fold(1); c.neck.rotation.x = 0.25; face(c, t > 49.6 ? 'focused' : 'nervous', t); return; }
  // the one big step
  const D = 0.36 * (name === 'step' ? ease(51.4, 51.9, t) : 1);
  c.root.position.y = -0.27 * D * S; c.root.updateMatrixWorld(true);
  leg(c, Lf, M(p.x + D, 0.1, p.z + 0.16), v3(1, 0.1, 0)); leg(c, R, M(p.x - D, 0.14, p.z - 0.16), v3(1, 0.1, 0));
  fold(1); face(c, t > 52.4 ? 'terrified' : 'nervous', t);
  if (name === 'legs') c.torso.rotation.z += Math.sin(Math.floor(t * 20) * 12.9) * 0.03;
}
function squat(c, p, d) { place(c, M(p.x, p.y - d, p.z), PI / 2); for (const i of [0, 1]) { const w = c.legs[i].getWorldPosition(v3()); leg(c, i, v3(w.x, (p.y + 0.1) * S, w.z), v3(1, 0, 0)); } }
// the woman: runs up the road, then stops and steps back
function runZ(t) { return 17.5 - 4.6 * Math.min(t - C.run, 1.45) + 0.5 * smooth(32.45, 32.95, t); }
function poseWoman(t) {
  const c = W.woman; c.root.visible = t > C.run - 0.02 && t < C.wave; if (!c.root.visible) return; rs(c);
  place(c, M(4.8, 0, runZ(t)), PI); const go = 1 - smooth(32.25, 32.5, t);
  const s = Math.sin(t * 13); for (const i of [0, 1]) { const q = i ? -s : s, b = i ? -Math.cos(t * 13) : Math.cos(t * 13); c.legs[i].rotation.x = -0.95 * q * go; c.knee[i].rotation.x = (0.5 + 0.7 * Math.max(0, b)) * go; c.arms[i].rotation.x = lerp(-1.4, 0.95 * q, go); c.elbow[i].rotation.x = lerp(-0.5, -1.5, go); }
  c.torso.rotation.x = 0.22 * go - 0.08 * (1 - go); c.hips.position.y = c.hipY + Math.abs(Math.cos(t * 13)) * 0.22 * go; face(c, go > 0.5 ? 'nervous' : 'shocked', t);
}

// ---------------------------------------------------------------- the frame
function rebuildLine(t) {   // the live wire: taut between the poles, then down across the hood
  const key = t >= C.loop || t < 0.12 ? 0 : t > 2.2 ? 9 : t; if (W.lineKey === key) return; W.lineKey = key;
  const T0 = W.lineTaut, T1 = W.lineDown, k0 = key === 0 ? 0 : easeIn(clamp((t - 0.12) / (HIT - 0.12)));
  const wob = t > HIT && t < 2.2 ? Math.exp(-(t - HIT) * 4.5) * Math.sin((t - HIT) * 24) : 0, fl = k0 > 0.02 && k0 < 1 ? Math.sin(k0 * PI) : 0;
  const pts = T1.map((p, i) => { const u = i / (T1.length - 1), q = T0[i].clone().lerp(p, k0); if (i > 0 && i < T1.length - 1) { q.y += (0.3 * Math.sin(u * 14 + t * 18) * fl + (i === 3 ? 0 : 0.16 * Math.abs(wob * Math.sin(u * 9)))) * S; q.y = Math.max(q.y, 0.045 * S); } return q; });
  if (!W.line) { W.line = new THREE.Mesh(new THREE.BufferGeometry(), W.wireM); W.line.castShadow = true; W.line.frustumCulled = false; W.scene.add(W.line); }
  W.line.geometry.dispose(); W.line.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.4), 130, 0.042 * S, 8);
}
function renderAt(t) {
  const s0 = shotAt(W.shots, t), nm = s0.name;
  const silent = t >= 58.4 && t < 62.85, live = t > HIT && t < C.loop && !silent && !(t > 63.85 && t < 64.1);
  applyEnv(ctx, nm === 'silent' ? { ...ENV, saturation: lerp(0.45, ENV.saturation, smooth(60.0, 60.5, t)) } : ENV);
  // the car: door, x-ray
  const xr = ['xside', 'x34'].includes(nm) ? 1 : nm === 'topin' ? 2 : 0; if (W.xr !== xr) { W.xr = xr; W.car.setX(!!xr, xr === 2); }
  W.car.hinge.rotation.y = t > C.door && t < C.loop ? -1.15 * easeOut(clamp((t - 39.15) / 0.5)) : 0;   // hinged at its front edge, swings out to +x
  poseMan(t, nm); poseWoman(t); rebuildLine(t); W.scene.updateMatrixWorld(true);
  const gh = nm === 'legs'; if (W.gh !== gh) { W.gh = gh; W.manM.forEach(([m, mat]) => { m.material = gh ? W.ghostM : mat; m.castShadow = !gh; m.userData.noAO = gh; }); }
  ctx.pro.gtao.enabled = !xr && !gh; W.line.visible = nm !== 'topin';
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // hit shake, keyed on the frame time
  { const sk = (t0, a, d) => t > t0 && t < t0 + 0.6 ? a * Math.exp(-(t - t0) * d) : 0, q = sk(HIT, 0.16, 6) + sk(FIRE, 0.1, 6) + sk(C.feet + 0.28, 0.06, 8); if (q > 0.002) sh.look.add(v3(Math.sin(t * 71) * q * S * 0.6, Math.sin(t * 93) * q * S, 0)); }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.up.set(0, 1, 0); cam.lookAt(sh.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  ctx.sky.mesh.position.copy(sh.pos);
  // rims behind the subject
  { const fw = sh.look.clone().sub(sh.pos).setY(0); if (fw.lengthSq() < 0.1) fw.set(0, 0, 1); fw.normalize(); const rt = v3(-fw.z, 0, fw.x), d = 8 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, d).addScaledVector(rt, -d).add(v3(0, d * 0.7, 0)); W.rimP.target.position.copy(sh.look); W.rimC.position.copy(sh.look).addScaledVector(fw, d).addScaledVector(rt, d).add(v3(0, d * 0.6, 0)); W.rimC.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // inside shots: the warm dome light
  W.dome.intensity = ['call', 'pov', 'phone', 'topin', 'win', 'face', 'wave', 'fire'].includes(nm) ? (nm === 'phone' || nm === 'call' ? 20 : qn('dome', 11)) : 4;
  // rain
  { const R = W.rain.U, c = sh.look.clone().lerp(sh.pos, 0.45); W.rain.visible = !['phone', 'call', 'topin', 'top'].includes(nm); R.uTime.value = t; R.uCenter.value.set(c.x, 20, c.z); R.uCamPos.value.copy(sh.pos); W.rip.U.uTime.value = t; W.rip.U.uCenter.value.set(sh.look.x, 0, sh.look.z); W.rip.visible = nm !== 'top' && nm !== 'topin'; }
  // the rings
  { const r = W.rings; let R = 20; if (nm === 'high') R = 0.4 + 6.8 * easeOut(clamp((t - 5.5) / 2.4)); else if (nm === 'top') R = 7.0 + 4 * easeInOut(clamp((t - 8) / 2)); if (nm === 'again') R = 11 * easeOut(clamp((t < 63.85 ? t - 63.2 : t - 64.1) / 0.5));
    r.visible = live && t >= C.high && !['face', 'call', 'phone', 'pov', 'run', 'xside', 'topin'].includes(nm) && R > 0.05; r.U.uR.value = R; r.U.uT.value = t; r.U.uA.value = ['top', 'high', 'again', 'step'].includes(nm) ? 0.85 : 0.55; }
  // the current on the metal body; up one leg and down the other
  { for (const f of W.flows) { f.visible = xr === 1; f.U.uT.value = t; f.U.uA.value = smooth(C.xside, C.xside + 0.35, t); } const f = W.legFlow; f.visible = gh;
    if (gh) { const c = W.man, ll = [c.rightSide, c.leftSide].map((i) => [c.legs[i].getWorldPosition(v3()), c.knee[i].getWorldPosition(v3()), c.knee[i].localToWorld(v3(0, -c.J.shin * 0.95, 0))]); const pts = [ll[0][2], ll[0][1], ll[0][0], c.hips.getWorldPosition(v3()).add(v3(0, 0.05 * S, 0)), ll[1][0], ll[1][1], ll[1][2]];
      const cv = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.15); f.geometry.dispose(); f.geometry = new THREE.TubeGeometry(cv, 90, 0.05 * S, 10); f.U.uL.value = cv.getLength() / S; f.U.uT.value = t; } }
  // arcs + sparks
  W.arcs.begin(); W.sp.begin(); const cp = sh.pos, tip = W.lineDown[W.lineDown.length - 1], hood = W.lineDown[3], k14 = Math.floor(t * 14), k7 = Math.floor(t * 7);
  let gl = 0;
  if (live) {
    if (!xr && ['hero', 'win', 'high', 'face', 'wave', 'fire', 'door', 'again', 'step'].includes(nm)) { W.arcs.bolt(hood.clone().add(M(0, 0.02, 0)), hood.clone().add(M(0.45 * Math.sin(k14), 0.1, 0.5)), t, 1, cp, 0.028, 0.1); W.arcs.bolt(hood.clone().add(M(0, 0.02, 0)), hood.clone().add(M(-0.5, 0.2, 0.2 + 0.3 * Math.sin(k14 * 3))), t, 2, cp, 0.024, 0.1); W.sp.spray(hood, t, 22, 3, 2.4); }
    if (['hero', 'twist', 'step', 'wave', 'high', 'again'].includes(nm)) { W.sp.spray(tip.clone().add(M(0, 0.06, 0)), t, 26, 9, 2.8); W.arcs.bolt(tip, tip.clone().add(M(0.5 * Math.sin(k14 * 5), -0.02, 0.5)), t, 6, cp, 0.03, 0.12); W.arcs.bolt(tip, tip.clone().add(M(-0.4, 0.05, 0.5 * Math.cos(k14 * 7))), t, 7, cp, 0.024, 0.12); }
    if (nm === 'sill') { for (let i = 0; i < 4; i++) { const z = -0.9 + i * 0.62 + 0.2 * Math.sin(k7 * (i + 2)); W.arcs.bolt(M(W.sideX - 0.06, W.underY, z), M(W.sideX + 0.35 + 0.3 * hash(i + k7), 0.03, z + 0.25 * (hash(i * 3 + k7) - 0.5)), t, 20 + i, cp, i % 2 ? 0.03 : 0.045, 0.11); } gl = 1; }
    if (nm === 'tire') { const b = W.tire; for (let i = 0; i < 3; i++) W.arcs.bolt(M(b.x + 0.12, b.y * 2 + 0.12, b.z - 0.62 + 0.12 * i), M(b.x + 0.35 + 0.12 * i, 0.03, b.z - 0.5 + 0.25 * (hash(k7 + i) - 0.5)), t, 30 + i, cp, i ? 0.014 : 0.026, 0.09); W.sp.spray(M(b.x + 0.4, 0.06, b.z - 0.45), t, 16, 5, 1.8); gl = 1; }
    if (gh) for (const i of [0, 1]) { const f = W.man.knee[i].localToWorld(v3(0, -W.man.J.shin, 0)), kk = Math.floor(t * 12); for (let j = 0; j < 2; j++) W.arcs.bolt(f, f.clone().add(M(0.4 * (hash(kk + i * 5 + j * 3) - 0.5), 0, 0.4 * (hash(kk * 3 + i + j) - 0.5))).setY(0.04 * S), t, 40 + i * 2 + j, cp, 0.02, 0.08); }
  }
  if (nm === 'hero') W.sp.burst(hood, t - HIT, 70, 11, 6); if (nm === 'again') { W.sp.burst(hood, t - 63.22, 60, 21, 5); W.sp.burst(hood, t - 64.1, 60, 31, 5); }
  W.sp.end();
  W.arcL.position.copy(nm === 'sill' ? M(W.sideX + 0.5, 0.4, 0) : nm === 'tire' ? M(W.tire.x + 0.7, 0.4, W.tire.z - 0.3) : nm === 'twist' ? tip.clone().add(M(0, 0.4, 0)) : hood.clone().add(M(0.2, 0.5, 0.2))); W.arcL.intensity = live ? (nm === 'sill' || nm === 'twist' ? 7 : gl ? 16 : 10) * (hash(k14) > 0.4 ? 1 : 0.5) : 0;
  // fire
  { const on = t > FIRE && t < C.loop && !['pole', 'legs'].includes(nm), a = on ? easeOut(clamp((t - FIRE) / 0.7)) : 0; W.fire.visible = on; W.fire.U.uT.value = t; W.fire.U.uA.value = a; W.smoke.set(t, W.fireP, nm === 'pov' ? 0 : a); W.emb.set(t, a, 0.6, 9); W.fireL.intensity = a * qn('fl', 34) * (0.85 + 0.15 * Math.sin(t * 23) * Math.sin(t * 37)); }
  // the pole: recloser lamp, a pulse along the wire
  { const on = (t > 62.3 && t < 62.8) || t > 62.95; W.pole.led.material.color.set(nm === 'pole' && on ? '#ff3a20' : '#5a1a14').multiplyScalar(on ? 2.2 : 1); W.ledL.intensity = nm === 'pole' && on ? 8 : 0; const pk = nm === 'pole' ? clamp((t - 62.05) / 0.5) : 0; W.pulse.visible = pk > 0 && pk < 1; W.pulse.position.copy(W.wirePt(1 - pk)); W.pulseL.position.copy(W.pulse.position); W.pulseL.intensity = W.pulse.visible ? 10 : 0; }
  // one impact frame at the hit, focus lines
  let afx = {}; if (t > HIT && t <= HIT + 1 / 60) afx = { impact: 1, cx: 0.5, cy: 0.5 }; if (t > 4.0 && t < 4.6) afx = { focus: 0.35, cx: 0.5, cy: 0.5 }; if (nm === 'step' && t > 51.75 && t < 52.5) afx = { focus: 0.35, cx: 0.4, cy: 0.45 };
  W.fxA.set(t, afx); W.cm.set({});
  K.resetImpactPostUniforms(W.impact); for (const t1 of [HIT, 63.22, 64.1]) if (t > t1 && t < t1 + 0.5 && ['hero', 'again'].includes(nm)) { const k = (t - t1) / 0.5; W.impact.uniforms.uShockwaveProgress.value = k; W.impact.uniforms.uShockwaveStrength.value = 0.03 * (1 - k); K.setImpactTargetWorldPos(W.impact, hood, cam); }
  drawHud(t, nm, silent);
  frame(ctx, t, sh, { steady: true, shadowSpan: sh.span || (['high', 'again', 'step'].includes(nm) ? 60 : 30) });
  return nm;
}

// ---------------------------------------------------------------- the 2D layer
function drawHud(t, nm, silent) {
  const H = W.hud, on = (a, b) => t >= a && t < b; H.clear(); if (Q.get('nohud')) return;
  if (on(HIT, C.loop)) { if (silent && t < 62.3) H.panel('SILENT', '#c8bcb0', '', t); else if (on(62.3, C.again)) H.panel('LIVE 1/3', '#ff4a3a', '', t); else if (on(C.again, 63.95)) H.panel('LIVE 2/3', '#ff4a3a', '', t); else if (t >= 63.95) H.panel('RECLOSE 3/3', '#ffae2a', '', t); else H.panel('LIVE', '#ff4a3a', '7,200 V', t); }
  const p2 = (p) => H.project(p);
  if (on(2.35, C.sill)) { const [x, y] = p2(M(W.sideX + 0.02, W.head.y - 0.75, W.seat.z + 0.15)); H.badge(false, x, y, t - 2.35, 74); }
  if (on(3.85, C.high)) H.slam('NOT ONE STEP', 1400, t - 3.85);
  if (on(7.2, C.top)) H.label('7,000 V', M(W.sideX + 0.8, 0.05, -0.4), -60, 300, t - 7.2, { bg: '#ff3b30', fg: '#fff' });
  if (nm === 'top') { const L = [['7,000 V', 1.0, '#ff3b30', '#fff', 8.5], ['5,000 V', 3.0, '#ff8c1a', '#1a0e04', 8.9], ['3,000 V', 6.0, '#ffd23a', '#1a0e04', 9.3], ['1,000 V', 9.9, '#5fe04a', '#06200a', 9.7]]; for (const [s, d, bg, fg, t0] of L) if (t > t0) { const p = M(-0.9, 0.05, W.halfL + d - 0.3); const [, y] = p2(p); if (y > 480) H.label(s, p, 220, 0, t - t0, { bg, fg, px: 36 }); }
    if (t > 10.2) { H.dashLine(M(W.sideX, 0.1, -0.4), M(W.sideX + 10.7, 0.1, -0.4), t - 10.2); const [x, y] = p2(M(W.sideX + 5.6, 0.1, -0.4)); H.pill('35 FT', x, y - 62, { k: clamp((t - 10.35) / 0.12), px: 46 }); } }
  if (nm === 'tire' && t > 12.1) { H.label('RUBBER TIRES', M(W.tire.x + 0.12, W.tire.y * 1.4, W.tire.z), -40, 560, t - 12.1); if (t > 13.4) { const [x, y] = p2(M(W.tire.x + 0.1, W.tire.y, W.tire.z)); H.badge(false, x, y, t - 13.4, 96); } }
  if (nm === 'xside' && t > 15.0) H.label('METAL BODY', M(W.sideX, 1.25, -0.2), 60, 560, t - 15.0);
  if (nm === 'x34') { H.label('YOU', W.headP(W.man), -70, -200, t - 17.4, { fg: '#12963f', px: 50 }); if (t > 19.4) H.label('GROUND', M(W.tire.x, 0.06, W.tire.z), 60, 260, t - 19.4, { bg: '#ffd23a' }); }
  if (on(22.35, C.topin)) H.badge(true, 800, 720, t - 22.35, 84);
  if (nm === 'topin') { if (t < 25.0) H.slam('STAY IN', 1420, t - 23.8, '#37e07a'); else { const p = M(W.sideX - 0.06, 1.4, W.seat.z + 0.25); H.label('DOOR = METAL', p, 150, 430, t - 25.5); const [x, y] = p2(p); if (t > 26.2) H.badge(false, x + 40, y, t - 26.2, 78); } }
  if (nm === 'wave' && t > 33.3) H.pill('STAY 35 FT AWAY', 540, 1420, { k: clamp((t - 33.3) / 0.12), px: 62 });
  if (nm === 'fire' && t > 36.2) H.label('FIRE', W.fireP.clone().add(M(0, 1.0, 0)), 230, -170, t - 36.2, { bg: '#ff6a1a', fg: '#fff', px: 50 });
  if (nm === 'pov' && on(37.3, 38.1)) H.slam('LEAVE THE CAR', 1400, t - 37.3, '#ff5a3a');
  if (t > 38.15 && t < C.step) H.chips(['ARMS IN', 'JUMP', 'FEET TOGETHER', 'SHUFFLE'], (t > 40.7) + (t > 41.5) + (t > 46.3) + (t > 48.1), 1560, t - 38.15);
  if (nm === 'jump') { if (t > 42.4) H.slam('NEVER TOUCH', 1300, t - 42.4); if (t > 43.1) H.slam('CAR + GROUND', 1430, t - 43.1, '#ff5a3a'); }
  if (nm === 'feet' && t > 45.75) { H.label('FEET TOGETHER', M(LAND.x, 0.1, LAND.z), -20, 200, t - 45.75); if (t > 46.3) H.badge(true, 800, 1060, t - 46.3, 84); }
  if (nm === 'shuf' && t > 48.8) H.slam('TINY STEPS', 1400, t - 48.8, '#37e07a');
  if (nm === 'step') { if (t > 52.5) H.label('5,000 V', M(BIG.x - 0.36, 0.06, BIG.z - 0.16), 190, 210, t - 52.5, { bg: '#ff8c1a' }); if (t > 52.8) H.label('3,000 V', M(BIG.x + 0.36, 0.06, BIG.z + 0.16), -190, 300, t - 52.8, { bg: '#ffd23a' }); if (t > 53.3) { const [x, y] = p2(W.headP(W.man)); H.badge(false, x, y - 170, t - 53.3, 80); } }
  if (nm === 'legs' && t > 55.6) H.slam('THROUGH YOU', 1480, t - 55.6, '#ff5a3a', 132);
  if (nm === 'twist' && t > 57.85) H.slam('TWIST', 1400, t - 57.85, '#ffd23a', 150);
  if (nm === 'silent') { if (t > 59.0) H.label('LOOKS DEAD', M(7.2, 0.1, 4.6), 0, 400, t - 59.0, { bg: '#5a5550', fg: '#fff', px: 48 }); if (t > 60.1) H.badge(false, 800, 1290, t - 60.1, 70); }
  if (nm === 'pole' && t > 61.3) H.label('AUTO-RECLOSER', W.pole.box.getWorldPosition(v3()), 40, 420, t - 61.3, { bg: '#ffb02a', px: 48 });
  if (nm === 'again') { if (t > 63.5) H.slam('AGAIN', 1290, t - 63.5, '#ff5a3a'); if (t > 64.0) H.slam('AND AGAIN', 1430, t - 64.0, '#ff5a3a'); }
  const c = ctx.TL.phrases.find((x) => t >= x.start && t < x.end); if (c) H.caption(c.ws, t, 440);
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.08; camera.updateProjectionMatrix();
  await loadAlti(['neutral', 'shocked', 'scared', 'terrified', 'nervous', 'focused', 'happy', 'sad', 'blink']);
  await loadPF(['tall-pine-tree-ab4108', 'young-pine-0d7695', 'grass-tuft-62e90c', 'wooden-fence-section-d72055', 'medium-rock-e08405', 'berry-bush-ee4812', 'gabled-farmhouse-c7534f', 'wildflower-68d3a1']);
  const eggs = []; for (const f of ['llamacorn.jpg', 'roblox_song.jpg']) { const x = await new THREE.TextureLoader().loadAsync(`/web/assets/eggs/${f}`); x.colorSpace = THREE.SRGBColorSpace; eggs.push(x); }
  U.skinGlow = 0.1; W.hud = E.hud(camera);
  // ---- the car
  const car = W.car = await E.loadSuv(CK); scene.add(car.root); car.root.updateMatrixWorld(true);
  const m3 = (v) => v.clone().divideScalar(S).toArray().map((x) => +x.toFixed(2));
  { const sb = car.seatBox, c = sb.getCenter(v3()).divideScalar(S), top = sb.max.y / S, bot = sb.min.y / S; W.seat = v3(c.x - qn('sx', 0.04), bot + (top - bot) * qn('sy', 0.32), c.z + qn('sz', 0.06)); W.wheelC = car.wheelBox.getCenter(v3()); W.wheelC.y = car.wheelBox.max.y - 0.17 * CK * S; W.wheelC.z = car.wheelBox.min.z + 0.1 * S;
    W.floorY = car.box.min.y / S + 0.3 * CK; W.sideX = car.doorBox.max.x / S; W.sillY = car.doorBox.min.y / S + 0.08; W.underY = car.doorBox.min.y / S; W.halfL = car.box.max.z / S; const tb = car.tires.find((b) => !b.isEmpty() && b.max.z > 0) || car.tires[1], tc = tb.getCenter(v3()).divideScalar(S); W.tire = v3(Math.max(Math.abs(tb.max.x), Math.abs(tb.min.x)) / S, tc.y, tc.z);
    console.warn('CAR ' + JSON.stringify({ box: [m3(car.box.min), m3(car.box.max)], seat: W.seat, seatB: [m3(sb.min), m3(sb.max)], wheel: [m3(car.wheelBox.min), m3(car.wheelBox.max)], door: [m3(car.doorBox.min), m3(car.doorBox.max)], hood: [m3(car.hoodBox.min), m3(car.hoodBox.max)], tire: W.tire })); }
  // ---- the cast
  const mk = (av) => { const c = makeCharacter({ avatar: av, alti: true, caustic: false, scale: 1 }); c.alti = true; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); jointify(c);
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; const hb = new THREE.Box3().setFromObject(c.head); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3())); c.headB = hb; const bb = new THREE.Box3().setFromObject(c.root); console.warn(`CHAR ${av} h ${((bb.max.y - bb.min.y) / S).toFixed(2)} w ${((bb.max.x - bb.min.x) / S).toFixed(2)} head ${((hb.max.x - hb.min.x) / S).toFixed(2)} hip ${(c.hipY / S).toFixed(2)}`); return c; };
  W.man = mk(AV.man); W.woman = mk(AV.woman);
  W.headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(c.eyeL.clone()); };
  W.earL = W.man.eyeL.clone().add(v3(-(W.man.headB.max.x - W.man.headB.min.x) / 2, -0.04 * S, 0));
  W.manM = []; W.man.root.traverse((o) => { if (o.isMesh) W.manM.push([o, o.material]); }); W.ghostM = new THREE.MeshStandardMaterial({ color: '#a8d4ff', transparent: true, opacity: 0.3, roughness: 0.3, depthWrite: false, emissive: '#3a78c8', emissiveIntensity: 0.25 });
  rs(W.man); seated(W.man); W.head = W.headP(W.man).divideScalar(S); console.warn('HEAD ' + W.head.toArray().map((x) => x.toFixed(2)) + ' roof ' + (car.roofY / S).toFixed(2));
  // the phone
  { const g = new THREE.Group(); E.boxM(0.13, 0.26, 0.018, new THREE.MeshStandardMaterial({ color: '#16171c', roughness: 0.3, metalness: 0.4 }), 0, 0, 0, g); const tx = E.canvasTex(256, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2c1a3a'); gr.addColorStop(1, '#140c1c'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = '#f6e8d8'; c.textAlign = 'center'; c.font = '700 34px ITTInter, Arial'; c.fillText('Calling...', w / 2, 120); c.fillStyle = '#fff'; c.font = '900 112px ITTInter, Arial'; c.fillText('911', w / 2, 240); c.fillStyle = '#ff3b30'; c.beginPath(); c.arc(w / 2, 420, 46, 0, 7); c.fill(); c.fillStyle = '#fff'; c.fillRect(w / 2 - 24, 412, 48, 16); });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.116 * S, 0.244 * S), new THREE.MeshBasicMaterial({ map: tx })); s.position.z = 0.0105 * S; g.add(s); scene.add(g); W.phone = g; W.phoneP = () => M(W.seat.x - 0.26, W.head.y - 0.14, W.seat.z + 0.5); }
  // ---- lights
  W.rimP = new THREE.DirectionalLight('#ffb070', qn('rimp', 0.9)); W.rimC = new THREE.DirectionalLight('#b8a0ff', qn('rimc', 0.6)); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  const pt = (col, p, I, d) => { const l = new THREE.PointLight(col, I, d * S, 1.6); l.position.copy(M(...p)); scene.add(l); return l; };
  W.dome = pt('#ffc98a', [W.seat.x - 0.35, car.roofY / S - 0.25, W.seat.z + 0.75], 4, 3.2); W.arcL = pt('#8cc8ff', [0, 1, 2], 0, 7); { const hc = car.hoodBox.getCenter(v3()); W.fireP = v3(hc.x - 0.15 * S, car.hoodBox.max.y - 0.16 * S, hc.z); } W.fireL = pt('#ff8a30', [0, 2, 2], 0, 16); W.fireL.position.copy(W.fireP).add(M(0.2, 1.3, 0.6)); W.ledL = pt('#ff4a2a', [0, 0, 0], 0, 3); W.pulseL = pt('#a0d4ff', [0, 0, 0], 0, 6);
  // ---- the land: wet road along z, grass, trees, poles
  const G = new THREE.Group(); scene.add(G);
  const asph = E.canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#5a525a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const v = 60 + 80 * hash(i * 3.1); c.fillStyle = `rgba(${v + 8},${v},${v + 4},0.5)`; c.fillRect(hash(i) * w, hash(i * 1.7) * h, 1 + 2 * hash(i + 9), 1 + 2 * hash(i + 4)); } c.strokeStyle = 'rgba(30,24,28,0.5)'; for (let i = 0; i < 5; i++) { c.lineWidth = 2; c.beginPath(); let x = hash(i * 9) * w, y = hash(i * 5) * h; c.moveTo(x, y); for (let k = 0; k < 8; k++) { x += (hash(i * 7 + k) - 0.5) * 70; y += 26 * hash(i + k * 3); c.lineTo(x, y); } c.stroke(); } }, [3, 110]);
  const grT = E.canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#5f8f30'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = `hsla(${78 + 30 * hash(i)},${45 + 25 * hash(i + 2)}%,${22 + 24 * hash(i + 5)}%,0.55)`; c.fillRect(hash(i * 1.3) * w, hash(i * 1.9) * h, 2, 4 + 7 * hash(i * 3)); } }, [170, 170]);
  const plane = (w, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); m.rotation.x = -PI / 2; m.position.copy(M(x, y, z)); m.receiveShadow = true; G.add(m); return m; };
  plane(900, 900, new THREE.MeshStandardMaterial({ map: grT, roughness: 0.95 }), 0, -0.03, 0);
  const X0 = -2.7, X1 = 8.5, XM = 2.9;
  plane(X1 - X0 + 1.6, 420, new THREE.MeshStandardMaterial({ map: asph, roughness: 0.42, metalness: 0.05, envMapIntensity: 1.1 }), (X0 + X1) / 2, 0, 0);
  for (const x of [X0 - 1.3, X1 + 1.3]) plane(1.2, 420, new THREE.MeshStandardMaterial({ color: '#8a7458', roughness: 1 }), x, -0.012, 0);
  const wht = new THREE.MeshStandardMaterial({ color: '#f4ead8', roughness: 0.55 }), yel = new THREE.MeshStandardMaterial({ color: '#ffc21e', roughness: 0.55 });
  plane(0.16, 420, wht, X0, 0.012, 0); plane(0.16, 420, wht, X1, 0.012, 0); for (let z = -90; z < 100; z += 5) plane(0.18, 2.6, yel, XM, 0.012, z);
  for (let i = 0; i < 26; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry((0.2 + 0.5 * hash(i)) * S, 28), new THREE.MeshStandardMaterial({ color: '#6a5f66', roughness: 0.12, metalness: 0.1, envMapIntensity: 1.2, transparent: true, opacity: 0.55 })); p.rotation.x = -PI / 2; p.scale.y = 1.7; p.position.copy(M(lerp(X0, X1, hash(i * 3)), 0.006, -30 + 60 * hash(i * 7))); p.receiveShadow = true; G.add(p); }
  const trees = [], yng = [], tuft = [], bush = [], rock = [], flo = [];
  for (let i = 0; i < 230; i++) { const sd = hash(i * 2.3) < 0.5 ? -1 : 1, d = 5 + 55 * hash(i * 3.7) ** 1.4, x = sd < 0 ? -8 - d : 15 + d, z = -75 + 150 * hash(i * 5.3); (hash(i * 9) < 0.7 ? trees : yng).push({ x: x * S, z: z * S, ry: hash(i) * 6, s: 0.75 + 0.6 * hash(i + 3) }); }
  for (let i = 0; i < 3000; i++) { const sd = hash(i * 2.9) < 0.45 ? -1 : 1, d = 22 * hash(i * 4.1) ** 1.5; tuft.push({ x: (sd < 0 ? X0 - 1.9 - d : X1 + 1.9 + d) * S, z: (-40 + 80 * hash(i * 6.7)) * S, ry: hash(i) * 6, s: 0.6 + 0.6 * hash(i + 8) }); if (i < 260) flo.push({ x: (sd < 0 ? X0 - 2.2 - d : X1 + 2.2 + d) * S, z: (-40 + 80 * hash(i * 8.7)) * S, ry: hash(i) * 6, s: 1 + hash(i) * 0.6 }); }
  for (let i = 0; i < 60; i++) { const sd = i % 2 ? -1 : 1, d = 1 + 9 * hash(i * 7.7); const o = { x: (sd < 0 ? X0 - 3.6 - d : X1 + 5 + d) * S, z: (-45 + 90 * hash(i * 3.9)) * S, ry: hash(i) * 6 }; (i % 3 ? bush : rock).push({ ...o, s: i % 3 ? 1 + 0.8 * hash(i) : 0.8 + 1.6 * hash(i) }); }
  const clear = (a) => a.filter((o) => Math.hypot(o.x / S - POLE[0], o.z / S - POLE[1]) > 1.6 && !(o.x / S > 13 && o.x / S < 18 && Math.abs(o.z / S + 4) < 4.5));
  pfMany('tall-pine-tree-ab4108', clear(trees), G); pfMany('young-pine-0d7695', clear(yng), G); pfMany('grass-tuft-62e90c', tuft, G); pfMany('wildflower-68d3a1', flo, G); pfMany('berry-bush-ee4812', clear(bush), G); pfMany('medium-rock-e08405', clear(rock), G);
  { const f = []; for (let z = -44; z < 46; z += 2) f.push({ x: 11.9 * S, z: z * S, ry: PI / 2, s: 1 }); pfMany('wooden-fence-section-d72055', f, G); }
  pf('gabled-farmhouse-c7534f', { x: -24 * S, z: -34 * S, ry: 0.9, parent: G }); pt('#ffb860', [-20, 2.5, -29], 60, 16);
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283, r = 50 + 30 * hash(i * 3), hm = new THREE.Mesh(new THREE.IcosahedronGeometry(r * S, 2), new THREE.MeshStandardMaterial({ color: ['#54467e', '#6a4a78', '#4a4272'][i % 3], roughness: 1, flatShading: true })); hm.scale.y = 0.55 + 0.4 * hash(i * 7); hm.position.copy(M(Math.cos(a) * 250, -16, Math.sin(a) * 250)); G.add(hm); }
  // storm clouds, lit amber from below
  { const n = 150, im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: '#9a86b8', emissive: '#c06a50', emissiveIntensity: 0.3, roughness: 1 }), n), X = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const c = Math.floor(i / 10), a = c / 15 * 6.283 + 0.2, r = 190 + 60 * hash(c), s = 9 + 11 * hash(i * 3); X.compose(M(Math.cos(a) * r + 34 * (hash(i) - 0.5) - Math.sin(a) * 50 * (hash(i * 5) - 0.5), 78 + 26 * hash(c * 7) + 8 * hash(i * 9), Math.sin(a) * r + Math.cos(a) * 50 * (hash(i * 5) - 0.5)), new THREE.Quaternion(), v3(s * 1.7, s * 0.6, s).multiplyScalar(S)); im.setMatrixAt(i, X); } im.frustumCulled = false; G.add(im); }
  // the poles and the wires
  W.wireM = new THREE.MeshStandardMaterial({ color: '#1c1a1c', roughness: 0.5 });
  const pz = [-55, -29, POLE[1], 23, 49]; const poles = pz.map((z, i) => { const p = E.pole({ lamp: i % 2 === 0, box: i === 2, eggs: i === 2 ? eggs : null }); p.position.copy(M(POLE[0], 0, z)); G.add(p); return p; }); W.pole = poles[2]; scene.updateMatrixWorld(true);
  { const l = new THREE.SpotLight('#ffbe70', qn('lamp', 900), 22 * S, 0.95, 0.7, 1.5); l.position.copy(W.pole.localToWorld(W.pole.lampP.clone())); l.target.position.copy(M(-1.6, 0, -1.5)); scene.add(l, l.target); }
  const arms = W.pole.arms;
  for (let i = 0; i < pz.length - 1; i++) arms.forEach(([x, y, dz], k) => { if (i === 2 && k === 3) return; const a = M(POLE[0] + x, y, pz[i] + dz), b = M(POLE[0] + x, y, pz[i + 1] + dz), pts = []; for (let j = 0; j <= 8; j++) { const u = j / 8, p = lp3(a, b, u); p.y -= 4 * u * (1 - u) * 1.1 * S; pts.push(p); } G.add(E.tube(pts, 0.028, W.wireM, 40, 6)); });
  { const [x, y, dz] = arms[2], a = M(POLE[0] + x, y, pz[2] + dz), b = M(POLE[0] + x, y, pz[3] + dz); W.wirePt = (u) => { const p = lp3(a, b, u); p.y -= 4 * u * (1 - u) * 1.1 * S; return p; }; W.pulse = new THREE.Mesh(new THREE.SphereGeometry(0.16 * S, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe4ff').multiplyScalar(2) })); W.pulse.userData.noAO = true; scene.add(W.pulse); }
  W.ledL.position.copy(W.pole.led.getWorldPosition(v3())).add(M(0, 0, 0.3));
  { const [x, y, dz] = arms[3], A0 = M(POLE[0] + x, y, pz[2] + dz), B0 = M(POLE[0] + x, y, pz[3] + dz), hb = car.hoodBox, hx = hb.max.x / S, hz = (hb.min.z + hb.max.z) / 2 / S, hy = hb.max.y / S;
    const rc = new THREE.Raycaster(), hits = car.meshes.filter((m) => m.userData.kind === 'body'), onCar = (x2, z2) => { rc.set(M(x2, 5, z2), v3(0, -1, 0)); const h = rc.intersectObjects(hits, false)[0]; return (h ? h.point.y / S : hy) + 0.045; };
    W.lineDown = [A0, M(-2.9, 5.3, -1.3), M(-1.0, 3.35, 0.9), M(0.2, onCar(0.2, hz + 0.2), hz + 0.2), M(0.62, onCar(0.62, hz + 0.62), hz + 0.62), M(1.0, 0.72, W.halfL + 0.3), M(hx + 0.75, 0.05, W.halfL + 1.1), M(hx + 2.0, 0.05, W.halfL + 1.5), M(4.2, 0.05, 4.9), M(5.4, 0.05, 4.5), M(6.5, 0.05, 5.1), M(7.3, 0.09, 4.6)];
    W.lineTaut = W.lineDown.map((_, i) => { const u = i / (W.lineDown.length - 1), p = lp3(A0, B0, u); p.y -= 4 * u * (1 - u) * 1.1 * S; return p; }); }
  // a TOY FAN TV roadside board
  { const b = new THREE.Group(); b.position.copy(M(-9.5, 0, -13)); b.rotation.y = 0.75; G.add(b); const wd = new THREE.MeshStandardMaterial({ color: '#7a4a2a', roughness: 0.85 }); for (const x of [-1.5, 1.5]) E.cylM(0.09, 0.1, 3.4, wd, x, 1.7, -0.08, b, 10); E.boxM(3.8, 1.7, 0.1, wd, 0, 2.9, 0, b); const m = new THREE.Mesh(new THREE.PlaneGeometry(3.6 * S, 1.5 * S), new THREE.MeshStandardMaterial({ roughness: 0.6, map: E.canvasTex(720, 300, (c, w, h) => { c.fillStyle = '#ffcf4a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8321e'; c.fillRect(0, h - 70, w, 70); c.fillStyle = '#3a1a0e'; c.textAlign = 'center'; c.font = '900 120px ITTInter, Arial'; c.fillText('TOY FAN TV', w / 2, 160); c.fillStyle = '#fff'; c.font = '800 44px ITTInter, Arial'; c.fillText('NEXT EXIT', w / 2, h - 20); }) })); m.position.copy(M(0, 2.9, 0.06)); b.add(m); }
  // ---- effects
  W.rain = rain(scene, 5200, v3(110, 60, 110)); { const R = W.rain.U; R.uLen.value = 1.7; R.uWidth.value = 0.028; R.uVel.value.set(-9, -85, -4); R.uColor.value.set('#ffe6c8'); R.uAlpha.value = qn('rain', 0.34); R.uRoofY.value = car.roofY; R.uRoofHalf.value = 1.05 * S; }
  W.rip = ripples(scene, 500, 34); W.rip.U.uCover.value = 1.1 * S;
  W.rings = E.rings([W.sideX + 0.1, W.halfL + 0.1], 0.9); scene.add(W.rings);
  W.arcs = E.arcs(scene, 10); W.sp = E.sparks(scene, 220); W.fire = E.fire(scene, 80); W.fire.U.uC.value.copy(W.fireP); W.fire.U.uB.value.set(0.8 * S, 0, 0.62 * S); W.fire.U.uH.value = 1.25 * S; W.smoke = E.smoke(scene); W.emb = embers(scene, 90); W.emb.material.size = 0.24; W.emb.scale.setScalar(1.6); W.emb.position.copy(W.fireP);
  { const hy = car.hoodBox.max.y / S, sx = W.sideX + 0.03, hz = car.hoodBox.getCenter(v3()).z / S, ry = car.roofY / S + 0.04, z0 = car.box.min.z / S, d = car.doorBox, belt = lerp(d.min.y, d.max.y, 0.55) / S, tf = W.tire.z, tr = -W.tire.z, rw = sx * 0.68, hc = M(0.2, hy + 0.1, hz + 0.2); W.flows = [];
    for (const s of [1, -1]) { W.flows.push(E.flow(scene, [hc, M(s * rw * 0.8, hy + 0.2, hz - 0.5), M(s * rw, ry - 0.35, 0.55), M(s * rw, ry, -0.2), M(s * rw, ry, -1.2), M(s * rw, ry - 0.3, z0 + 0.75), M(s * sx, belt, z0 + 0.45), M(s * sx, 0.9, tr), M(s * (sx + 0.02), 0.04, tr)], 0.04, 120));
      W.flows.push(E.flow(scene, [hc, M(s * sx * 0.9, hy, hz + 0.3), M(s * sx, 0.95, tf), M(s * (sx + 0.02), 0.04, tf)], 0.04, 70)); W.flows.push(E.flow(scene, [M(s * sx * 0.95, hy - 0.05, hz), M(s * sx, belt, 0.8), M(s * sx, belt, -0.8), M(s * sx, belt, z0 + 0.6)], 0.036, 80)); }
    W.legFlow = E.flow(scene, [M(0, 0, 0), M(0, 1, 0), M(1, 0, 0)], 0.05); W.legFlow.U.uC.value.set('#ff3a18'); W.legFlow.U.uH.value.set('#ffd890'); }
  W.fxA = installActionFX(ctx); W.cm = installColorMono(ctx); W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots(); W.car.setX(true, false); W.car.setX(false);
  window.__ep977 = { W, THREE, ctx };
  return expose(ctx, renderAt, 0.9, C);
}
