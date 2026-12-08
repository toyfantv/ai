// ep993 "How a Fridge Becomes a Nuclear Bunker": a shot-for-shot remake of YouTube Short 3BjuHK1VAdc (The Gmod Player, 53.5 s, 9:16)
// on its ORIGINAL soundtrack (tools/ep993/mkep.py: faster-whisper word times, the source's own mix; no TTS).
// The story: a soldier hides in a fridge and burns; paints it white (heat bounces off, as on an anti-flash-white bomber); the blast
// throws it; so he buries it; fallout's radiation goes through it; three feet of dirt; no air; a bent vent pipe; two weeks; food,
// radio, flashlight, the bucket; he survived a nuke in a fridge - just don't let anyone plug it in. A dog does. He freezes.
// One set (metres; M() = 3.4 units a metre): the field, cut along z = 0 for the section shots (W.front hidden, the soil face shown).
// Set kit: engine/fridge993.js. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?dbghelm=<angle>  ?noov=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import * as K from '../engine/vfxkit/index.js';
import * as T7 from '../engine/toaster769.js';
import * as TR from '../engine/tree927.js';
import * as FX from '../engine/fridge993.js';

const { S, M, hash } = T7, { U993 } = FX;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep993', qn = (k, d) => +(Q.get(k) ?? d), qs = (k, d) => Q.get(k) ?? d;
const AVS = qn('avs', 1.0), AV = 'farm_ep34_soldier_a';
// ---- light: a warm amber key from the front left, a dim cooler fill; vivid and clear, not too bright
const BASE = { ...DAY, ...P({ top: '#2c84e6', horizon: '#d6e8ee', haze: '#e6e6d2', sunColor: '#ffd29c', hemiSky: '#c8d4e8', hemiGround: '#8a7038' }),
  sunDir: v3(-0.55, 0.62, 0.6), sunI: qn('sun', 2.5), hemiI: qn('hemi', 0.75), amb: 0.12, envI: 0.45, bounce: 0.3, exposure: qn('ex', 0.95),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.12), contrast: qn('con', 1.1), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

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
// crawl on all fours toward yaw
function crawlPose(c, p, yaw, gy, ph) {
  const f = fwd(yaw), sd = rgt(yaw);
  place(c, p.clone().setY(M(0, gy + 0.55, 0).y - c.hipY * AVS), yaw, { pitch: 1.15 });
  c.neck.rotation.x = -0.9;
  for (const i of [0, 1]) { const side = i === c.leftSide ? -1 : 1, s = Math.sin(ph + i * Math.PI) * 0.12;
    const hand = p.clone().add(f.clone().multiplyScalar((0.62 + s) * S)).add(sd.clone().multiplyScalar(side * 0.2 * S)); hand.y = M(0, gy + 0.04, 0).y; arm(c, i, hand, f.clone().negate().add(v3(0, 0.3, 0)));
    const knee = p.clone().add(f.clone().multiplyScalar((-0.18 - s) * S)).add(sd.clone().multiplyScalar(side * 0.14 * S)); knee.y = M(0, gy + 0.1, 0).y;
    const foot = knee.clone().add(f.clone().multiplyScalar(-0.42 * S)).setY(M(0, gy + 0.1, 0).y); leg(c, i, foot, f.clone().add(v3(0, -1, 0))); }
}


// ---- the shots: t0, then (u, t) -> the camera in metres; cut = the section view (the front half of the field hidden)
const C = { nuke1: 1.95, paint: 3.47, getin: 5.02, sec1: 6.42, plane: 9.92, wind: 11.9, fly: 15.66, dig: 17.4, bury: 17.92, sec2: 18.6, shield: 26.88, air: 31.55, pipe: 32.93, in: 42.58, dog: 51.12, freeze: 52.5 };
function shots() {
  const Sx = []; const add = (name, t0, f) => Sx.push({ name, t0: () => t0, f: (u, t) => { const o = f(u, t); return { ...o, pos: M(...o.pos), look: M(...o.look) }; } });
  // a straight-on section camera: centre (cx, cy), distance d
  const flat = (cx, cy, d, o = {}) => ({ pos: [cx, cy + 0.25, d], look: [cx, cy, 0], fov: 40, cut: 1, ...o });
  const key = (t, ks) => { let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1], k = easeInOut(clamp((t - a[0]) / (b[0] - a[0]))); return flat(...[1, 2, 3].map((j) => lerp(a[j], b[j], k))); };
  add('hide', 0, (u) => ({ pos: [-0.75 + 0.1 * u, 1.55, 2.5 - 0.5 * u], look: [0.22, 1.2, -5], fov: 40, nuke: [36, 0] }));
  add('nuke1', C.nuke1, (u) => ({ pos: [-1.9, 1.0, 2.6 - 1.3 * easeInOut(u)], look: [1.15 - 0.3 * u, 2.1, -5], fov: 46, nuke: [86, lerp(0.5, 0.8, u)] }));
  add('paint', C.paint, (u) => ({ pos: [1.9 - 0.15 * u, 1.5, 2.6 - 0.4 * u], look: [-0.62, 1.1, -4.2], fov: 44, nuke: [0, 0] }));
  add('getin', C.getin, (u, t) => { const w = easeIn(smooth(6.2, 6.42, t)); return { pos: [-0.55 + 0.1 * u, 1.4, 2.1 - 0.3 * u], look: [0.2 - 3 * w, 1.35, -5], fov: 42, nuke: [38, t > 5.7 ? lerp(0.45, 0.7, smooth(5.7, 6.4, t)) : 0] }; });
  add('sec1', C.sec1, (u, t) => { const k = ease(6.5, 8.0, t); return { pos: [lerp(0.1, -0.5, k), 1.5, lerp(9.6, 8.0, easeInOut(u))], look: [lerp(0.1, -0.5, k), 0.75, 0], fov: 40, cut: 1 }; });
  add('plane', C.plane, (u, t) => { const k = easeInOut(u), w = easeIn(smooth(11.6, 11.85, t)); return { pos: [-1.4, 1.1, 1.0], look: [lerp(0.6, 2.2, k) + 3 * w, lerp(7.5, 6.4, k) - 5.5 * w, lerp(-8, -9, k)], fov: 56, nuke: [100, 0.9] }; });
  add('wind', C.wind, (u, t) => { const w = easeOut(smooth(C.wind, C.wind + 0.35, t)); return { pos: [-1.3, 1.25, 3.3 - 0.5 * u], look: [1.15, 1.75 + 2 * (1 - w), -5], fov: 44, nuke: [92, 0.95 + 0.1 * u], far: 1 }; });
  add('fly', C.fly, (u, t) => { const f = W.flyAt(t), k = smooth(15.9, 16.4, t); return { pos: [0.3, 1.5, 3.0], look: [f.x * 0.75, Math.max(2.1, f.y * lerp(0.9, 0.75, k)), f.z], fov: 50, nuke: [0, 0] }; });
  add('dig', C.dig, (u) => ({ pos: [5.3 - 0.2 * u, 2.5, -0.5], look: [1.75, 0.5, -4.6], fov: 48, nuke: [0, 0] }));
  add('bury', C.bury, (u) => ({ pos: [-0.9 + 0.5 * u, 2.5 + 0.3 * u, 2.2], look: [lerp(0.9, 1.8, easeInOut(u)), lerp(1.0, 0.2, easeInOut(u)), -5], fov: 46, nuke: [0, 0] }));
  add('sec2', C.sec2, (u, t) => key(t, [[18.6, 0.1, -0.15, 12.2], [20.9, 0.1, -0.1, 11.6], [21.2, 0, -0.1, 11.6], [22.3, -0.3, 0.1, 13], [23.8, -0.3, 0.1, 13], [24.7, 0, -1.0, 6.4], [26.9, 0, -1.0, 6.0]]));
  add('shield', C.shield, (u) => flat(0.1, lerp(0.1, 0.0, u), lerp(13.5, 11.6, easeInOut(u))));
  add('air', C.air, (u) => ({ pos: [-0.55, -0.85, lerp(4.4, 3.7, u)], look: [-0.55, -1.02, -0.4], fov: 40, cut: 1 }));
  add('pipe', C.pipe, (u, t) => key(t, [[32.93, 0.1, 0.1, 12.4], [34.0, 0, 0.1, 11.6], [35.1, -0.55, 1.45, 5.2], [38.15, -0.5, 1.5, 4.9], [38.6, 0.1, 0.1, 13], [42.3, 0.1, 0.0, 12.4], [42.58, 0, -0.8, 7]]));
  add('in', C.in, (u, t) => key(t, [[42.58, 0, -0.95, 6.3], [47.8, 0, -0.95, 5.9], [49.5, 0, -0.9, 19], [51.12, 0, -0.9, 20]]));
  add('dog', C.dog, (u, t) => { const x = lerp(0.55, 2.0, easeInOut(smooth(51.2, 52.1, t))); return { pos: [x + 0.1, 1.35, 6.8], look: [x + 0.1, 0.75, 0.6], fov: 40, nuke: [0, 0] }; });
  add('freeze', C.freeze, (u) => ({ pos: [-0.5, -0.8, lerp(5.0, 3.9, easeInOut(u))], look: [-0.5, -0.98, -0.4], fov: 40, cut: 1 }));
  Sx.forEach((x, i) => { const n = Sx[i + 1]; x.t1 = () => (n ? n.t0() : ctx.dur + 1); });
  return Sx;
}
const LIEQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v3(0, 0, -1), v3(-1, 0, 0), v3(0, 1, 0)));
const whiteY = (t) => (t < 3.75 ? 1e6 : t < C.getin ? lerp(2.75, -0.3, smooth(3.75, 4.85, t)) : -1e6);
const moundY = (t) => (t < C.sec2 ? 0 : t < 27.15 ? 0.14 : 0.14 + [27.2, 27.5, 27.8, 28.1].reduce((a, s) => a + 0.205 * easeOut(smooth(s, s + 0.18, t)), 0));

function poseSoldier(t, nm) {
  const c = W.sc, PI = Math.PI, Rr = c.rightSide, Lf = c.leftSide; rs(c); c.root.visible = true;
  for (const h of Object.values(W.hold)) h.visible = false;
  // into the fridge: back in, duck, kneel
  if (nm === 'hide' || nm === 'nuke1' || nm === 'getin') {
    const dt = nm === 'getin' ? t - C.getin + 0.12 : t, k = smooth(0.0, 0.4, dt), kn = smooth(0.34, 0.66, dt), z = lerp(-3.75, -5.0, k), y = 0.22 * smooth(0.03, 0.15, dt);
    c.root.visible = nm === 'hide' ? t < 1.36 : nm === 'getin' ? t < 5.62 : false;
    if (kn < 0.02) { place(c, M(0, y, z), 0); const p = walkLegs(c, dt, 15, 0.5); swingArms(c, p, 0.4); c.torso.rotation.x = 0.2 * k; face(c, 'nervous', t); return; }
    kneelPose(c, M(0, 0.22, -4.98), 0, 0.22, { hipH: lerp(0.7, 0.42, kn), lean: 0.35 * Math.sin(kn * PI) });
    for (const sd of [0, 1]) { const s = sd === Lf ? 1 : -1; arm(c, sd, M(s * 0.42, 0.72 + 0.3 * (1 - kn), -4.7), v3(s, -0.3, -0.3)); }
    face(c, dt > 0.9 ? 'happy' : 'nervous', t); return;
  }
  if (nm === 'paint') {
    const w = clamp(whiteY(t), 0.55, 1.95), k = smooth(3.62, 3.82, t), cr = smooth(4.4, 4.6, t), p = M(-1.05, 0, -3.3), yaw = 2.35;
    if (cr > 0.02) kneelPose(c, p, yaw, 0, { hipH: lerp(0.7, 0.42, cr), lean: 0.15 }); else place(c, p, yaw);
    const tgt = M(-0.6 + 0.05 * Math.sin(t * 16), Math.max(w, 0.7), -3.75); arm(c, Rr, tgt, v3(-0.6, -1, 0.4), k); arm(c, Lf, W.hipsP(c).add(M(-0.35, 0.05, 0.1)), v3(-1, -0.3, 0.6));
    const h = handOf(c, Rr); W.hold.can.visible = true; W.hold.can.position.copy(h).add(M(0.02, -0.02, -0.05)); W.canP = h.clone().add(M(0.04, 0.24, -0.1));
    face(c, 'focused', t); return;
  }
  if (nm === 'sec1') {
    kneelPose(c, M(0.1, 0.24, -0.62), PI / 2, 0.24, { hipH: 0.42, lean: 0.02 });
    for (const sd of [0, 1]) { const s = sd === Lf ? -1 : 1; arm(c, sd, M(0.24, 0.62, -0.62 + s * 0.36), v3(-0.5, -1, s * 0.3)); }
    c.neck.rotation.y = -0.35; face(c, t > 8.6 ? 'happy' : 'nervous', t); return;
  }
  if (nm === 'dig') {
    const s = Math.sin((t - C.dig) * 16); kneelPose(c, M(2.1, 0, -3.55), PI, 0, { hipH: 0.43, lean: 0.45 + 0.15 * s });
    const g = M(2.1, 0.45 + 0.1 * s, -4.15); arm(c, Rr, g.clone().add(M(0.16, 0.12, 0.1)), v3(1, -0.4, 0.4)); arm(c, Lf, g.clone().add(M(-0.12, -0.1, 0)), v3(-1, -0.4, 0.4));
    const sh = W.hold.shovel; sh.visible = false; sh.position.copy(M(2.1, 0.95 + 0.1 * s, -4.0)); sh.rotation.set(PI - 0.35 + 0.1 * s, 0, 0); c.neck.rotation.x = 0.3; face(c, 'focused', t); return;
  }
  if (t < C.sec2 || nm === 'dog') { c.root.visible = false; return; }
  // ---- lying in the bunker, head to the left, face up (turned to us)
  c.root.quaternion.copy(LIEQ); c.root.position.copy(M(0.93, LY + qn('ly', 0.235), -0.64)); c.root.updateMatrixWorld(true);
  const turn = t < 20.6 ? 0.1 : t < 24.4 ? 0.45 : t < 27 ? 0.55 + 0.2 * Math.sin(t * 1.5) : t < 31.3 ? 0.45 : t < 33 ? 0.7 : 0.6;
  c.neck.rotation.y = -turn * 1.7 - (nm === 'freeze' ? 0.2 : 0);
  for (const sd of [0, 1]) { const near = sd === Rr ? 1 : -1; leg(c, sd, M(0.66 + (near > 0 ? 0.06 : -0.08), LY + 0.07, -0.64 + near * 0.15), v3(-0.2, 1, 0)); }
  const z = (s) => -0.64 + s * 0.2, rest = [M(-0.02, LY + 0.5, z(-1)), M(-0.02, LY + 0.5, z(1))];
  const cover = (1 - smooth(20.3, 20.7, t)), choke = nm === 'air' ? smooth(31.5, 32.0, t) : 0, hug = nm === 'freeze' ? 1 : 0;
  const eye = W.headP(c);
  for (const sd of [0, 1]) { const near = sd === Rr ? 1 : 0; let g = rest[near].clone();
    g.lerp(eye.clone().add(M(0.1, 0.34, near ? 0.12 : -0.12)), cover); g.lerp(eye.clone().add(M(0.36, 0.22, near ? 0.12 : -0.1)), choke);
    if (hug) g = M(-0.34 + (near ? 0.1 : 0), LY + 0.47, near ? -0.75 : -0.5).add(M(0.012 * Math.sin(t * 70), 0, 0));
    if (near && nm === 'in' && t > 44.75 && t < 45.95) g.lerp(M(-0.36, LY + 0.72, -0.42), smooth(44.75, 44.95, t) * (1 - smooth(45.8, 45.95, t)));
    if (!near && nm === 'in' && t > 47.9) g.lerp(M(-0.34, LY + 0.85, -0.8), smooth(47.9, 48.1, t) * (0.9 + 0.1 * Math.sin(t * 20)));
    arm(c, sd, g, v3(0.2, 0.1, near ? 1 : -1)); }
  if (nm === 'in' && t > 44.8 && t < 45.95) { W.hold.torch.visible = true; W.hold.torch.position.copy(handOf(c, Rr)).add(M(0.05, 0.05, 0)); W.hold.torch.rotation.set(0, 0, -0.12 + 0.06 * Math.sin(t * 5)); }
  const f = nm === 'freeze' ? (t > 52.7 ? 'terrified' : 'shocked') : nm === 'air' ? (t > 31.75 ? 'terrified' : 'nervous') : cover > 0.5 ? 'scared' : t > 24.8 && t < 27 ? 'terrified' : nm === 'shield' ? (t > 28.2 ? 'happy' : 'nervous') : nm === 'pipe' ? (t > 34 ? 'smug' : 'neutral') : nm === 'in' ? (t > 47.2 ? 'happy' : t > 46.2 ? 'nervous' : t < 43.4 ? 'sad' : 'happy') : 'nervous';
  face(c, f, t, 0.3, { noBlink: nm === 'freeze' });
  if (nm === 'freeze') c.root.position.x += 0.006 * S * Math.sin(t * 90);
}
const LY = -1.49;   // the lying fridge's floor

function renderAt(t) {
  let sh = shotAt(W.shots, t); const nm = sh.name; W.shName = nm;
  const day = nm === 'pipe' && t > 39 ? clamp((t - 39) / 2.9) : 0, dn = day * 7, night = day > 0 && day < 1 ? smooth(0.35, 0.5, dn % 1) * (1 - smooth(0.85, 1, dn % 1)) : 0;
  applyEnv(ctx, night > 0.01 ? { ...BASE, sunI: BASE.sunI * (1 - 0.82 * night), hemiI: BASE.hemiI * (1 - 0.55 * night), exposure: BASE.exposure * (1 - 0.25 * night) } : BASE);
  const cut = !!sh.cut; W.front.visible = !cut; W.face.visible = cut; W.sec.visible = cut; W.fr.visible = !cut && nm !== 'dog';
  // ---- the field fridge
  U993.whiteY.value = whiteY(t); U993.heat.value = nm === 'nuke1' ? smooth(2.15, 2.75, t) : 0;
  const fr = W.fr; fr.position.set(0, 0, -5); fr.rotation.set(0, 0, 0);
  const sw = nm === 'hide' ? 1 - easeIn(smooth(1.08, 1.32, t)) : nm === 'getin' ? 1 - easeIn(smooth(5.4, 5.6, t)) : 0, sw2 = nm === 'hide' ? 1 - easeIn(smooth(1.16, 1.36, t)) : sw; fr.open(1.75 * sw, 1.75 * sw2);
  if (nm === 'wind') { const k = smooth(13.4, 15.3, t); fr.rotation.z = 0.05 * k * Math.sin(t * 13) - 0.12 * smooth(14.8, 15.5, t); fr.position.x = 0.04 * k * Math.sin(t * 9); fr.position.y = 0.06 * k * Math.abs(Math.sin(t * 13)) * 0.5; }
  if (nm === 'fly') { const f = W.flyAt(t), dt = t - 15.55; fr.position.copy(f); fr.rotation.set(dt * 4.4, dt * 2.2, dt * 5.6); }
  if (nm === 'dig') fr.position.x = -0.5;
  if (nm === 'bury') { const a = Math.PI / 2 * easeIn(smooth(18.0, 18.24, t)), d = easeIn(smooth(18.2, 18.28, t)); fr.rotation.z = -a; fr.position.set(lerp(-0.5 + 0.6 * (1 - Math.cos(a)), 0.32, d), lerp(0.6 * Math.sin(a), -0.8, d), -5); fr.visible = t < 18.36; }
  W.lid.visible = !(nm === 'dig' && t > 17.5) && nm !== 'bury'; W.patch.visible = nm === 'bury' && t > 18.28; W.patch.position.y = 0.5 * (1 - easeIn(smooth(18.28, 18.38, t))); W.pile.visible = nm === 'dig' || nm === 'bury'; W.pile.scale.setScalar(nm === 'dig' ? 0.35 + 0.65 * smooth(17.45, 17.9, t) : 1);
  // ---- the section
  const lie = t >= C.sec2; W.soil.full.visible = !lie; W.soil.holed.visible = lie; W.pole.visible = nm !== 'plane' && nm !== 'dog'; W.sec.rotation.z = lie ? Math.PI / 2 : 0; W.sec.position.set(lie ? 1.25 : 0, lie ? -0.95 : 0, 0.004); W.secL.position.copy(lie ? M(0.2, -0.75, 0.15) : M(0.1, 2.0, 0.2)); W.secL.intensity = cut ? qn('secl', 9) : 0;
  const my = moundY(t); W.mound.visible = lie; W.mound.scale.y = Math.max(0.001, my); W.mound.scale.x = t < 27.15 ? 0.62 : 1;
  // the falling layers of dirt
  W.layers.forEach((l, i) => { const s = [27.2, 27.5, 27.8, 28.1][i], k = (t - (s - 0.22)) / 0.3; l.visible = k > 0 && k < 1; if (l.visible) l.position.y = my + 2.4 * (1 - k * k); });
  // the vent pipe
  { const up = easeOut(smooth(33.15, 33.75, t)), bend = Math.PI * easeInOut(smooth(34.0, 34.75, t)); W.pipe.visible = cut && t > 33.1 || nm === 'dog'; W.pipe.set(-0.62, 2.5 * up, bend); if (!(t > 33.1) || !(cut || nm === 'dog')) W.pipe.visible = false; }
  // the bunker's stores
  W.food.visible = lie && t > 43.75; W.radio.visible = lie && t > 44.35; W.crate.visible = W.radio.visible; W.bucket.visible = lie && t > 45.95;
  const pop = (o, s0, t0) => o.scale.setScalar(s0 * (t < t0 + 0.3 ? easeOut(smooth(t0, t0 + 0.16, t)) * (1 + 0.18 * Math.sin(clamp((t - t0) / 0.3) * Math.PI)) + 0.001 : 1)); pop(W.food, 1, 43.75); pop(W.radio, 0.62 * S, 44.35); pop(W.bucket, 1, 45.95);
  // ---- the cloud, the dust, the plane
  const nk = sh.nuke || [0, 0]; W.mush.visible = nk[1] > 0.01 && !cut; if (W.mush.visible) { W.mush.position.set(nk[0], 0, -175); W.mush.set(nk[1], t); }
  const dw = W.dustFar; dw.visible = nm === 'wind' && t > 12.9; if (dw.visible) { const k = easeIn(smooth(12.9, 15.5, t)), z0 = lerp(-150, -12, k); for (let i = 0; i < 160; i++) { const s = 3.2 + 4.5 * hash(i * 3); dw.put(i, -70 + 170 * hash(i * 1.7), 1 + 6 * hash(i * 5) * (0.5 + 0.5 * k), z0 - 16 * hash(i * 7), s, t * 1.5 + i); } dw.instanceMatrix.needsUpdate = true; }
  const dn2 = W.dustNear; dn2.visible = nm === 'sec2' && t < 20.8; if (dn2.visible) { const x = lerp(-13, 15, smooth(18.75, 20.6, t) * 0.4 + 0.6 * clamp((t - 18.75) / 1.85)); for (let i = 0; i < 110; i++) { const a = hash(i * 1.9) * 6.283, r = 4.2 * Math.sqrt(hash(i * 2.7)), s = 0.7 + 1.1 * hash(i * 3.3); dn2.put(i, x + Math.cos(a) * r * 1.25, 3.4 + Math.sin(a) * r * 0.95, -2.2 - 3.2 * hash(i * 4.1), s, t * 2.5 + i); } dn2.instanceMatrix.needsUpdate = true; }
  W.plane.visible = nm === 'plane'; if (W.plane.visible) { const k = (t - C.plane) / 1.85, a = -0.5 + 1.9 * k; W.plane.position.copy(M(lerp(-6, 16, k), 30 + 7 * Math.sin(a), lerp(-34, -62, k))); W.plane.rotation.set(-0.3 + 0.15 * k, -2.5 + 0.35 * k, 0.5 - 0.8 * k, 'YXZ'); }
  // ---- fallout, radiation, confetti
  const gy = (x) => (Math.abs(x) < 2.9 ? Math.max(0, (Math.abs(x) < 1.5 ? 1 : 1 - (Math.abs(x) - 1.5) / 1.4) * my) : 0);
  if (nm === 'sec2' && t > 21.2) W.flakes.set(t - 21.2, { on: smooth(21.2, 22.5, t), gy, settle: 0.5, top: 7 });
  else if (nm === 'shield') W.flakes.set(t - 21.2, { on: 0.5, gy, settle: 0.8, top: 7 });
  else if (nm === 'pipe' && t > 35.6) W.flakes.set(t - 35.6, { on: smooth(35.6, 37, t) * (t < 39 ? 1 : 0.4), x0: -2.2, x1: 1.6, gy: (x) => gy(x), settle: 0.45, top: 3.5, sc: 1.35, z0: -1.0, z1: -0.06 });
  else W.flakes.set(0, { on: 0 });
  W.rays1.set(nm === 'sec2' ? smooth(24.3, 25.5, t) : 0, 1); W.rays2.set(nm === 'shield' ? smooth(27.0, 27.2, t) : 0, 1 - smooth(27.9, 28.6, t)); W.rays3.set(nm === 'pipe' ? smooth(37.2, 37.9, t) : 0, 1 - smooth(38.4, 38.9, t));
  W.radL.intensity = nm === 'sec2' ? 10 * smooth(25, 25.8, t) : 0;
  W.conf.set(nm === 'in' ? t - 48.0 : -1);
  // ---- the dog with the plug
  const dogOn = nm === 'dog'; W.dog.visible = W.pole2.visible = W.plug.visible = W.cable.visible = dogOn;
  if (dogOn) { const k = smooth(50.7, 52.05, t), x = lerp(-0.9, 2.22, clamp((t - 50.98) / 1.12) * 0.75 + 0.25 * k); W.dog.position.copy(M(x - 0.62, 0, 0.75)); W.mixer.setTime((t - 50.9) * (t < 52.05 ? 1 : 0.2) + 0.1); W.dog.updateMatrixWorld(true);
    const mp = W.jaw ? W.jaw.getWorldPosition(v3()).add(M(0.2, -0.04, 0)) : W.dog.position.clone().add(M(0.7, 0.6, 0)); const sock = M(2.3, 0.72, 0.75), q = smooth(51.95, 52.12, t); W.plug.position.copy(lp3(mp, sock, q).multiplyScalar(1 / S));
    const a = v3(-0.55, 0.28, 0.04), b = W.plug.position.clone().add(v3(-0.06, 0, 0)), mid = a.clone().lerp(b, 0.5); mid.y = Math.max(0.04, Math.min(a.y, b.y) - 0.3); mid.z = 0.4; W.cable.geometry.dispose(); W.cable.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().lerp(mid, 0.5).setY(0.06), mid, b.clone().lerp(mid, 0.35).setY(Math.max(0.05, b.y - 0.35)), b]), 40, 0.018, 8); }
  W.sparks.forEach((s, i) => { const t0 = 52.12, d = t - t0; s.visible = dogOn && d > 0 && d < 0.28; if (s.visible) { const a = hash(i) * 6.28, sp = 1.5 + 2 * hash(i + 4); s.position.set(2.28 - Math.abs(Math.cos(a)) * sp * d, 0.72 + Math.sin(a) * sp * d - 4 * d * d, 0.85 + sp * d * 0.3); s.rotation.z = a; s.scale.setScalar(1 - d / 0.28); } });
  // ---- spray paint mist
  W.mist.forEach((s, i) => { s.visible = nm === 'paint' && t > 3.78 && t < 4.82; if (s.visible && W.canP) { const u = (t * 3 + i / W.mist.length) % 1; s.position.copy(W.canP).add(M(0.5 * u + 0.12 * (hash(i) - 0.5), 0.1 * (hash(i + 2) - 0.5) * u, -0.62 * u)); const k = (0.06 + 0.32 * u) * S; s.scale.set(k, k, 1); s.material.opacity = 0.4 * (1 - u); } });
  // ---- frost: snow blown from the vent
  W.snow.forEach((s, i) => { s.visible = nm === 'freeze'; if (s.visible) { const u = (t * 0.7 + hash(i)) % 1; s.position.copy(M(-1.15 + 1.5 * hash(i * 3) + 0.15 * Math.sin(t * 3 + i), -0.45 - 1.0 * u, -0.1 - 0.9 * hash(i * 5))); const k = (0.02 + 0.03 * hash(i * 7)) * S * smooth(52.4, 52.8, t); s.scale.set(k, k, 1); } });

  poseSoldier(t, nm); if (nm === 'paint' && !W.canP) W.canP = M(-0.6, 1.2, -3.8);
  W.scene.updateMatrixWorld(true); W.cloudsM.u.uT.value = t;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  { const hq = Q.get('dbghelm'); if (hq) { const ang = +hq * Math.PI / 180, hp = W.headP(W.sc), f = W.sc.neck.getWorldQuaternion(new THREE.Quaternion()), d = v3(Math.sin(ang), 0.15, Math.cos(ang)).applyQuaternion(f); sh = { ...sh, pos: hp.clone().addScaledVector(d, 1.7 * S), look: hp.clone(), fov: 40 }; } }
  ctx.sky.mesh.position.copy(sh.pos); W.cloudsM.position.copy(sh.pos);
  // rims
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), d = 6 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, d * 1.2).addScaledVector(rt, d * 0.9).add(v3(0, d * 0.7, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); W.rimP.intensity = 0.8; }
  // ---- flashes, dust-outs, shakes, speed lines
  let flash = 0, fc = '#fff2d8', shake = 0, afx = {}, black = 0; const F60 = 1 / 60;
  const fl = (t0, hold, dec) => { if (t >= t0 && t < t0 + hold + dec) flash = Math.max(flash, t < t0 + hold ? 1 : (1 - (t - t0 - hold) / dec) ** 2); };
  fl(1.87, 0.16, 0.45); fl(5.68, 0.1, 0.3); fl(18.52, 0.14, 0.5);
  if (t > 15.2 && t < 15.95) { const k = smooth(15.2, 15.45, t) * (1 - smooth(15.62, 15.9, t)); if (k > flash) { flash = 0.97 * k; fc = '#b98a52'; } }
  if (nm === 'nuke1' && t > 2.1) shake = 0.5; if (nm === 'wind' && t > 13.6) shake = 0.25 + 0.5 * smooth(14.4, 15.4, t); if (nm === 'sec2' && t > 18.9 && t < 20.5) shake = 0.5; if (nm === 'bury' && t > 18.24 && t < 18.45) shake = 0.6;
  const warm = 'rgba(255,240,214,0.55)';
  if (nm === 'getin' && t > 6.18) afx = { streak: 0.7, angle: 0, streakColor: warm }; if (nm === 'plane' && t > 11.6) afx = { streak: 0.6, angle: Math.PI / 2, streakColor: warm };
  if (nm === 'wind' && t > 13.0) afx = { streak: 0.25 + 0.4 * smooth(13, 15, t), angle: 0, streakColor: warm }; if (nm === 'fly' && t < 16.8) afx = { streak: 0.55, angle: 0, streakColor: warm }; if (nm === 'sec2' && t > 18.95 && t < 20.4) afx = { streak: 0.6, angle: 0, streakColor: warm };
  if (t >= 18.27 && t < 18.27 + F60) afx = { impact: 1, cx: 0.5, cy: 0.5 }; if (t >= 15.62 && t < 15.62 + F60) afx = { focus: 0.9, cx: 0.5, cy: 0.5 };
  W.fxA.set(t, afx);
  const dead = (a, b) => (t >= a && t < b ? (t - a) / 0.5 : 0), dk = Math.max(dead(2.96, C.paint), dead(16.8, C.dig), dead(26.23, C.shield), dead(32.46, C.pipe));
  for (const e of [C.paint, C.dig, C.shield, C.pipe]) if (t < e && t > e - 0.16) black = smooth(e - 0.16, e - 0.02, t);
  W.cm.set(dk > 0 ? { mono: 1, contrast: 1.05 } : {});
  { const ip = W.impact; K.resetImpactPostUniforms(ip); for (const [t0, p] of [[2.15, M(80, 60, -175)], [13.0, M(92, 20, -175)], [15.5, M(0, 1.5, -5)]]) { const k = (t - t0) / 0.6; if (k > 0 && k < 1) { ip.uniforms.uShockwaveProgress.value = k; ip.uniforms.uShockwaveStrength.value = 0.35 * (1 - k); K.setImpactTargetWorldPos(ip, p, ctx.camera); } } }
  frame(ctx, t, sh, { steady: true, shake, flash, flashColor: fc, black, shadowSpan: cut ? 34 : 30, captionsOff: ctx.dur - 0.02 });

  // ---- the 2D layer (after the camera is set)
  const ov = W.ov, g = ov.g; ov.clear(); if (Q.get('noov')) return nm;
  const pr = (x, y, z = 0) => { const p = M(x, y, z).project(ctx.camera); return [(p.x * 0.5 + 0.5) * 1080, (-p.y * 0.5 + 0.5) * 1920]; };
  const prw = (v) => { const p = v.clone().project(ctx.camera); return [(p.x * 0.5 + 0.5) * 1080, (-p.y * 0.5 + 0.5) * 1920]; };
  if (nm === 'nuke1' && t > 2.3 && t < 2.96) { // heat squiggles rising beside the fridge
    g.lineCap = g.lineJoin = 'round'; for (const [c, w] of [['#7a1c00', 18], ['#ff8a2a', 9]]) { g.strokeStyle = c; g.lineWidth = w; for (let j = 0; j < 3; j++) { const [x0, y0] = pr(1.2 + 0.28 * j, 0.5, -4.4), k = smooth(2.3 + 0.08 * j, 2.6 + 0.08 * j, t); g.beginPath(); for (let i = 0; i <= 12 * k; i++) g.lineTo(x0 + (i % 2 ? 22 : -22), y0 - i * 36); g.stroke(); } } }
  if (nm === 'sec1') {
    const hot = smooth(7.2, 7.7, t); if (hot > 0) { const l = g.createLinearGradient(0, 0, 330, 0); l.addColorStop(0, `rgba(255,120,20,${0.8 * hot})`); l.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = l; g.fillRect(0, 0, 330, 1920); }
    const ys = [2.15, 1.65, 1.15, 0.65]; ys.forEach((y, i) => { const [x1, y1] = pr(-0.74, y, 0); ov.arrow(-40, y1, x1, y1, smooth(7.6 + 0.06 * i, 8.0 + 0.06 * i, t), '#ff7a1a'); ov.arrow(x1 - 10, y1, -120, y1 - 210, smooth(8.75 + 0.08 * i, 9.15 + 0.08 * i, t), '#fff8ea'); });
    const [x, y] = pr(-0.64, 1.4, 0); ov.circle(x, y, 74, smooth(6.95, 7.2, t)); }
  if (nm === 'plane') { const [x, y] = prw(W.plane.position); ov.circle(x, y, 135, smooth(10.45, 10.75, t), '#fff8ea'); }
  if (nm === 'sec2' && t > 22.35 && t < 23.6) { const p = smooth(22.35, 22.6, t); ov.circle(600, 560, 92, p, '#9dff4a', 12); }
  if (nm === 'shield') { if (t > 27.25) { const n = t < 27.55 ? '1/2' : t < 27.85 ? '1/8' : t < 28.15 ? '1/64' : '1/1024', t0 = t < 27.55 ? 27.25 : t < 27.85 ? 27.55 : t < 28.15 ? 27.85 : 28.15, s = 1 + 0.25 * Math.exp(-(t - t0) * 12); ov.text(n, 540, 400, 130 * s, '#ffc93c', '#4a2400', 22); }
    if (t > 28.3) { const [x, y] = pr(1.5, 0.5, 0); ov.text('3 FEET', x - 50, y, 62, '#ffd86a', '#3a1a00', 14); } }
  if (nm === 'air') { const [x, y] = pr(-0.05, -0.75, -0.3); ov.o2(x, y, smooth(31.35, 31.5, t), lerp(1, 0.04, smooth(31.65, 32.45, t))); }
  if (nm === 'pipe') { if (t > 33.6 && t < 35.1) { const [x, y] = pr(-0.85, t < 34.0 ? 1.0 : 1.9, 0); ov.circle(x, y, 92, smooth(33.6, 33.85, t)); }
    if (day > 0) { if (night > 0.01) { g.fillStyle = `rgba(24,14,40,${0.16 * night})`; g.fillRect(0, 0, 1080, 1920); } ov.day(Math.min(14, 1 + Math.floor(day * 13.2)), smooth(39, 39.15, t)); } }
  if (nm === 'in') { const hp = prw(W.headP(W.sc));
    if (t > 42.45 && t < 43.6) ov.text('?', hp[0] + 60, hp[1] - 190, 150 * smooth(42.45, 42.65, t) + 1, '#fff6ea');
    if (t > 43.75 && t < 44.35) { const [x, y] = pr(-0.62, LY + 0.1, -0.2); ov.circle(x, y, 120, smooth(43.75, 44.0, t)); }
    if (t > 44.35 && t < 45.0) { const [x, y] = prw(W.radio.position); ov.circle(x, y - 30, 110, smooth(44.35, 44.6, t)); }
    if (t > 44.5 && t < 45.6) for (let i = 0; i < 3; i++) { const u = ((t - 44.5) * 0.9 + i / 3) % 1, [x, y] = prw(W.radio.position); ov.note(x + 40 * Math.sin(u * 6 + i * 2) + (i - 1) * 60, y - 60 - 260 * u, Math.sin(u * Math.PI), 1.1); }
    if (t > 44.95 && t < 45.9) { const [x, y] = prw(W.hold.torch.position); ov.circle(x, y, 88, smooth(44.95, 45.2, t)); }
    if (t > 46.0 && t < 47.35) { const [x, y] = pr(0.83, LY + 0.17, -0.2); ov.circle(x, y, 100, smooth(46.0, 46.25, t)); }
    if (t > 47.3 && t < 48.1) { const [x, y] = pr(0.7, LY + 0.25, -0.1); ov.censored(Math.min(800, x), y, smooth(47.3, 47.42, t)); } }
  if (nm === 'dog' && t > 51.35) { const [x, y] = prw(W.plug.getWorldPosition(v3())); ov.no(x, y, 105, smooth(51.35, 51.6, t)); }
  if (nm === 'freeze') { const k = smooth(52.55, 53.45, t); const rg = g.createRadialGradient(540, 900, 520 - 380 * k, 540, 900, 1150 - 500 * k); rg.addColorStop(0, `rgba(226,240,255,${0.5 * k})`); rg.addColorStop(1, `rgba(236,246,255,${0.95 * Math.min(1, k * 1.5)})`); g.fillStyle = rg; g.fillRect(0, 0, 1080, 1920);
    g.strokeStyle = `rgba(255,255,255,${0.85 * k})`; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { const a = hash(i) * 6.28, R = 820 + 260 * hash(i * 3), x = 540 + Math.cos(a) * R * 0.62, y = 960 + Math.sin(a) * R * 1.05, s = (26 + 50 * hash(i * 5)) * k; g.lineWidth = 4; for (let j = 0; j < 6; j++) { const b = j * Math.PI / 3 + i; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * s, y + Math.sin(b) * s); g.stroke(); for (const q of [-0.5, 0.5]) { g.beginPath(); g.moveTo(x + Math.cos(b) * s * 0.6, y + Math.sin(b) * s * 0.6); g.lineTo(x + Math.cos(b) * s * 0.6 + Math.cos(b + q) * s * 0.3, y + Math.sin(b) * s * 0.6 + Math.sin(b + q) * s * 0.3); g.stroke(); } } } }
  ov.dead(dk);
  return nm;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [AV] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.1; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1395px', webkitTextStroke: '14px #000', textShadow: '0 6px 0 rgba(0,0,0,0.5)' }); ctx.capFade = false;
  await loadAlti(['neutral', 'shocked', 'scared', 'terrified', 'nervous', 'focused', 'happy', 'sad', 'smug', 'blink']);
  await loadPF(['grass-tuft-62e90c', 'shovel-997c4d', 'utility-pole-574130', 'field-radio-set-b6f3fd', 'broadleaf-oak-997c22', 'oak-tree-50ee7c', 'wildflower-68d3a1', 'medium-rock-e08405']);
  U.skinGlow = 0.1;
  const c = W.sc = makeCharacter({ avatar: AV, alti: true, skin: '#f0c8a0', caustic: false, scale: 1 }); c.alti = true; scene.add(c.root);
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; const n = (o.name + (o.parent?.name || '') + (o.material?.name || '')).toLowerCase(); if (!/head/.test(n) && o.material?.map) { o.material = o.material.clone(); o.material.color.set(qs('tint', '#c2b878')).multiplyScalar(qn('tintk', 4.2)); } } });
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  { const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide;
    const bb = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3().setFromObject(c.head); c.headTopL = c.neck.worldToLocal(v3((hb.min.x + hb.max.x) / 2, hb.max.y, (hb.min.z + hb.max.z) / 2)); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3()).add(v3(0, 0.05 * S, 0))); c.seatDrop = 0.08; c.ankleH = 0.08;
    console.warn('char m', ['x', 'y', 'z'].map((k) => (bb.min[k] / S).toFixed(2) + '..' + (bb.max[k] / S).toFixed(2)).join(' '), 'hip', (c.hipY / S).toFixed(2), JSON.stringify(Object.fromEntries(Object.entries(c.J).map(([k, x]) => [k, +(x / S).toFixed(2)])))); }
  W.headP = (ch) => { ch.root.updateMatrixWorld(true); return ch.neck.localToWorld(ch.eyeL.clone()); }; W.hipsP = (ch) => { ch.root.updateMatrixWorld(true); return ch.hips.getWorldPosition(v3()); };
  // the helmet, fitted to the head's own vertices (ep927's fix: nothing of the head pokes through)
  { const P0 = [], v = v3(); c.root.traverse((o) => { if (!o.isMesh || !o.geometry?.attributes?.position) return; const bx = new THREE.Box3().setFromObject(o), cy = c.neck.worldToLocal(bx.getCenter(v3())); if (c.neck.worldToLocal(bx.max.clone()).y < c.headTopL.y - 0.5 * S || Math.abs(cy.x) > 0.25 * S) return; const pa = o.geometry.attributes.position; for (let k = 0; k < pa.count; k++) { v.fromBufferAttribute(pa, k); if (o.isSkinnedMesh) o.applyBoneTransform(k, v); P0.push(c.neck.worldToLocal(o.localToWorld(v.clone()))); } });
    const top = Math.max(...P0.map((p) => p.y)), yb = top - qn('helmd', 0.058) * S, up = P0.filter((p) => p.y > yb), bb = new THREE.Box3().setFromPoints(up), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2, hx = (bb.max.x - bb.min.x) / 2, hz = (bb.max.z - bb.min.z) / 2, hy = Math.max(top - yb, qn("helmh", 0.17) * S); let k = 0; for (const p of up) k = Math.max(k, Math.hypot((p.x - cx) / hx, (p.y - yb) / hy, (p.z - cz) / hz)); const m = k * 1.05 + 0.03;
    const h = FX.helmet('#7a7444'); c.neck.add(h); h.position.set(cx, yb, cz); h.scale.set(hx * m / (0.15 * S), hy * m / (0.123 * S), hz * m / (0.168 * S)); W.helm = h; }
  // ---- the metre world
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R);
  W.front = new THREE.Group(); scene.add(W.front); const frontR = new THREE.Group(); frontR.scale.setScalar(S); W.front.add(frontR);
  const gt = TR.grassTex(7); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(1, 1); const grass = new THREE.MeshStandardMaterial({ map: gt, color: '#e0d8a8', roughness: 0.95, side: THREE.DoubleSide });
  const ground = (x0, z0, x1, z1, hole, par) => { const s = new THREE.Shape(); s.moveTo(x0, z0); s.lineTo(x1, z0); s.lineTo(x1, z1); s.lineTo(x0, z1); s.closePath(); if (hole) { const p = new THREE.Path(); const [a, b, d, e] = hole; p.moveTo(a, b); p.lineTo(d, b); p.lineTo(d, e); p.lineTo(a, e); p.closePath(); s.holes.push(p); }
    const g = new THREE.ShapeGeometry(s); g.rotateX(Math.PI / 2); const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 2.6, p.getZ(i) / 2.6); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); const id = g.index; for (let i = 0; i < id.count; i += 3) { const a = id.getX(i); id.setX(i, id.getX(i + 1)); id.setX(i + 1, a); } const m = new THREE.Mesh(g, grass.clone()); m.material.side = THREE.FrontSide; m.receiveShadow = true; par.add(m); return m; };
  const HOLE = [0.15, -5.95, 2.95, -4.05];
  ground(-420, -420, 420, 0, HOLE, R); ground(-420, 0, 420, 120, null, frontR); W.lid = ground(HOLE[0], HOLE[1], HOLE[2], HOLE[3], null, R);
  // the pit, its patch of earth, the pile
  const dm = FX.dirtMat([2, 1]); { const [a, b, d, e] = HOLE, w = d - a, l = e - b, cx = (a + d) / 2, cz = (b + e) / 2; FX.box(w + 0.2, 0.1, l + 0.2, dm, cx, -1.65, cz, R); FX.box(0.1, 1.65, l, dm, a - 0.05, -0.83, cz, R); FX.box(0.1, 1.65, l, dm, d + 0.05, -0.83, cz, R); FX.box(w, 1.65, 0.1, dm, cx, -0.83, b - 0.05, R); FX.box(w, 1.65, 0.1, dm, cx, -0.83, e + 0.05, R);
    W.patch = FX.rbox(w + 0.25, 0.14, l + 0.25, 0.06, dm, cx, 0, cz, R); W.patch.geometry.translate(0, 0.05, 0);
    W.pile = new THREE.Group(); W.pile.position.set(3.75, 0, -3.5); R.add(W.pile); for (let i = 0; i < 16; i++) { const s = FX.mesh(new THREE.IcosahedronGeometry(0.2 + 0.22 * hash(i), 2), dm, (hash(i * 3) - 0.5) * 1.1, 0.06 + 0.3 * hash(i * 5) * (1 - Math.abs(hash(i * 3) - 0.5)), (hash(i * 7) - 0.5) * 0.9, W.pile); s.scale.y = 0.75; } }
  // the section's earth and the bunker. The face is a plane with a hole where the lying fridge is open
  W.face = new THREE.Group(); R.add(W.face); W.soil = FX.soilFace(W.face); W.mound = FX.mound(R);
  W.layers = [0, 1, 2, 3].map(() => { const l = FX.rbox(3.6, 0.2, 2.2, 0.08, FX.dirtMat([2, 1]), 0, 0, -1.2, R); l.visible = false; return l; });
  W.sec = FX.section(); R.add(W.sec);
  W.secL = new THREE.PointLight('#ffb765', 0, 4 * S, 1.2); scene.add(W.secL); W.radL = new THREE.PointLight('#8dff3a', 0, 2.4 * S, 1.4); W.radL.position.copy(M(0, -0.9, -0.1)); scene.add(W.radL);
  W.pipe = FX.pipe(R); W.pipe.position.set(-0.85, 0, -0.04);
  W.food = FX.food(); W.food.position.set(-0.62, LY + 0.02, -0.14); R.add(W.food); W.bucket = FX.bucket(); W.bucket.position.set(0.83, LY + 0.02, -0.2); R.add(W.bucket);
  W.radio = pf('field-radio-set-b6f3fd', { s: 0.62 }); W.radio.position.copy(M(0.28, LY + 0.5, -1.0)); scene.add(W.radio); W.crate = FX.rbox(0.5, 0.48, 0.3, 0.02, FX.std('#b98a52', { roughness: 0.8 }), 0.28, LY + 0.25, -1.06, R);
  // ---- the fridge in the field
  W.fr = FX.fridge(); R.add(W.fr); W.flyAt = (t) => { const d = Math.max(0, t - 15.55); return v3(0.2 + 2.6 * d, 1.2 + 9.5 * d - 2.6 * d * d, -5 - 4 * d - 13 * d * d); };
  // ---- the country: hills, trees, flowers, the skyline, the pole
  const hm = ['#d8d098', '#e6dca4'].map((col) => { const t2 = gt.clone(); t2.needsUpdate = true; t2.repeat.set(70, 30); return new THREE.MeshStandardMaterial({ map: t2, color: col, roughness: 0.95 }); });
  const hills = [[-14, -105, 60, 0.23], [70, -150, 60, 0.12], [-95, -150, 70, 0.2], [125, -170, 60, 0.2]]; hills.forEach(([x, z, r, k], i) => { const h = FX.mesh(new THREE.SphereGeometry(r, 48, 24), hm[i % 2], x, -2, z, R); h.scale.set(1.25, k, 0.6); h.castShadow = false; });
  { const oaks = [], oak2 = []; for (let i = 0; i < 110; i++) { const x = -90 + 190 * hash(i * 1.3 + 2), z = -26 - 110 * hash(i * 2.9 + 1); if (Math.abs(x - 0.2) < 3 && z > -34) continue; let y = 0; for (const [hx, hz, r, k] of hills) { const q = 1 - ((x - hx) / (r * 1.25)) ** 2 - ((z - hz) / (r * 0.6)) ** 2; if (q > 0) y = Math.max(y, -2 + r * k * Math.sqrt(q)); } (i % 2 ? oaks : oak2).push({ x: x * S, y: (y - 0.1) * S, z: z * S, ry: hash(i) * 6, s: 0.6 + 0.5 * hash(i * 7) }); }
    pfMany('broadleaf-oak-997c22', oaks, scene); pfMany('oak-tree-50ee7c', oak2, scene); }
  const tuft = (n, z0, z1, par, seed, w = 13) => { const l = []; for (let i = 0; i < n; i++) { const x = -w + 2 * w * hash(i * 1.91 + seed), z = z0 + (z1 - z0) * hash(i * 2.73 + seed); if (z < 0.05 && z > -2.75 && Math.abs(x) < 2.95) continue; if (x > HOLE[0] - 0.9 && x < HOLE[2] + 0.1 && z > HOLE[1] - 0.15 && z < HOLE[3] + 0.15) continue; l.push({ x: x * S, z: z * S, ry: hash(i) * 6, s: 0.35 + 0.4 * hash(i + 28) }); } const g = pfMany('grass-tuft-62e90c', l, par); const tm = new THREE.MeshStandardMaterial({ color: '#6fa02c', roughness: 0.85 }); g.traverse((o) => { if (o.isInstancedMesh) o.material = tm; }); };
  tuft(3400, -26, -0.06, scene, 3); tuft(1500, 0.06, 5, W.front, 9, 9);
  { const l = (n, z0, z1, seed) => Array.from({ length: n }, (_, i) => ({ x: (-12 + 24 * hash(i * 3.3 + seed)) * S, z: (z0 + (z1 - z0) * hash(i * 4.1 + seed)) * S, ry: hash(i) * 6, s: 0.9 + 0.5 * hash(i + 4) })).filter((p) => !(p.x > -0.9 * S && p.x < 3.2 * S && p.z < -3.9 * S && p.z > -6.2 * S) && !(Math.abs(p.x) < 3 * S && p.z > -2.8 * S && p.z < 0)); pfMany('wildflower-68d3a1', l(150, -24, -0.3, 5), scene); pfMany('wildflower-68d3a1', l(26, 0.3, 4, 8).filter((p) => p.z < 1.2 * S), W.front); pfMany('medium-rock-e08405', l(16, -20, -3, 12).map((p) => ({ ...p, s: 0.4 })), scene); }
  W.sky2 = FX.skyline(R); W.cloudsM = FX.clouds(scene);
  const pole = pf('utility-pole-574130', { ry: Math.PI }); pole.position.copy(M(-2.55, 0, -8)); scene.add(pole); W.pole = pole; const pb = FX.powerBox(); pb.position.set(-2.55, 1.5, -7.75); R.add(pb);
  // the dog's pole with the power box (one shot)
  W.pole2 = new THREE.Group(); R.add(W.pole2); FX.cyl(0.14, 0.16, 7, FX.std('#6b4526', { roughness: 0.9 }), 3.0, 3.5, 0.75, W.pole2); const pb2 = FX.powerBox(); pb2.position.set(2.6, 0.95, 0.75); W.pole2.add(pb2); pb2.scale.setScalar(1.15); pb2.position.z = 0.75;
  W.plug = FX.plug(); W.plug.scale.setScalar(1.2); R.add(W.plug); W.cable = FX.mesh(new THREE.BufferGeometry(), FX.std('#2a2420', { roughness: 0.5 }), 0, 0, 0, R); W.cable.frustumCulled = false;
  { const gl = await new GLTFLoader().loadAsync('/web/assets/polyfork/farm-dog-723730.glb'); W.dog = gl.scene; scene.add(W.dog); W.dog.scale.setScalar(S * 1.15); W.dog.rotation.y = Math.PI / 2; W.mixer = new THREE.AnimationMixer(W.dog); W.mixer.clipAction(gl.animations.find((a) => a.name === 'Run')).play();
    const col = new THREE.Color(), hsl = {}; W.dog.traverse((o) => { if (/^(Jaw|Head)$/.test(o.name) && (!W.jaw || o.name === 'Jaw')) W.jaw = o; if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; const ca = o.geometry.attributes.color; if (ca) { for (let i = 0; i < ca.count; i++) { col.setRGB(ca.getX(i), ca.getY(i), ca.getZ(i)); col.getHSL(hsl); if (hsl.l > 0.55 && hsl.s < 0.75) { col.set('#b8763a'); ca.setXYZ(i, col.r, col.g, col.b); } } ca.needsUpdate = true; } } }); }
  // the bomber (Avro 698 "Vulcan" prototype, CC BY), anti-flash white
  { const gl = await new GLTFLoader().loadAsync('/web/assets/models/sf993_vulcan/model.glb'); const b = new THREE.Box3().setFromObject(gl.scene), sz = b.getSize(v3()); console.warn('vulcan', sz.x.toFixed(2), sz.y.toFixed(2), sz.z.toFixed(2)); const o = gl.scene; o.position.sub(b.getCenter(v3())); const g = new THREE.Group(), h = new THREE.Group(); h.add(o); h.scale.setScalar(13 * S / Math.max(sz.x, sz.z)); g.add(h); const wm = new THREE.MeshStandardMaterial({ color: '#f4ecdc', roughness: 0.4, emissive: '#fff6e6', emissiveIntensity: 0.42, side: THREE.DoubleSide }); o.traverse((m) => { if (m.isMesh) m.material = wm; }); W.plane = g; scene.add(g); }
  W.mush = FX.mushroom(R); W.dustFar = FX.dust(R, 160, 4); W.dustNear = FX.dust(R, 110, 1.2); W.flakes = FX.flakes(R); W.conf = FX.confetti(R);
  W.rays1 = FX.rays(R, 7, (i) => v3(-0.55 + i * 0.28, 0.5, 0.03), (i) => v3(-0.35 + i * 0.1, LY + 0.45, 0.03)); W.rays2 = FX.rays(R, 6, (i) => v3(-0.9 + i * 0.36, 2.2, 0.03), (i) => v3(-0.9 + i * 0.36, 0.2, 0.03), 0.022); W.rays3 = FX.rays(R, 5, (i) => v3(-1.3 + i * 0.35, 3.0, 0.1), (i) => v3(-1.3 + i * 0.35, 1.0, 0.1), 0.012);
  const spr = (tx, n, o = {}) => Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, ...o })); s.visible = false; scene.add(s); return s; }); W.mist = spr(T7.softTex, 16, { color: '#fff6e6', opacity: 0.4 }); W.snow = spr(T7.softTex, 60, { color: '#ffffff' });
  W.sparks = Array.from({ length: 16 }, () => { const b = FX.box(0.12, 0.012, 0.012, new THREE.MeshBasicMaterial({ color: '#ffe27a', toneMapped: false }), 0, 0, 0, R); b.castShadow = false; b.visible = false; b.userData.noAO = true; return b; });
  W.hold = { can: FX.sprayCan(), torch: FX.flashlight(), shovel: pf('shovel-997c4d', { s: 1.1 }) }; for (const k of ['can', 'torch']) W.hold[k].scale.setScalar(S * 1.2); for (const o of Object.values(W.hold)) scene.add(o);
  W.rimP = new THREE.DirectionalLight('#ffc98e', 0); scene.add(W.rimP, W.rimP.target);
  W.ov = FX.overlay(); W.fxA = installActionFX(ctx); W.cm = installColorMono(ctx); W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots(); window.__ep993 = { W, THREE, ctx };
  return expose(ctx, renderAt, 2.7, C);
}
