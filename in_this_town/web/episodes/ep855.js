// ep855 INV-055 "The School Nurse's Ice Pack" (video-farm stories/oddtilt-originals/INV-055_school_nurses_ice_pack.md: the user's
// school hook shorts, 2026-12-04), ~26 s, 9:16, narrated by Brady J (tools/ep855/narr.py).
// The nurse's office: you (the street trend boy) slumped on the exam couch; the nurse (the old-money trend girl in a nurse's cap)
// slaps a dripping ice pack on your head (every patient in the waiting chairs wears one: Punchy, Kiki, Yuji). She sends you into
// the walk-in freezer: you step out onto an Arctic glacier (the freezer door stands alone on the ice), a giant polar bear rears
// and backhands you (impact frame); you skip across the ice into a saucer's green tractor beam. In the mothership two Martian
// guards (Goku and Zoro, green, antennae) hurl you across the room: face first into three control panels (cracked screens,
// sparks), Sprocket at the wheel. On the floor you shout. You shove Sprocket and yank the wheel: the saucer spirals onto the
// Moon. The nurse climbs out of a crater with a bazooka and blasts you (impact frame) up into orbit, Earth behind you.
// Sets in metres (S = 3.4 units a metre); only the shot's set is shown. Props in engine/nurse855.js.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=clinic|arctic|ship|moon
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadVillagers, makeVillager, blinkEyes, sitAt } from '../engine/acnh.js';
import * as T7 from '../engine/toaster769.js';
import * as TB from '../engine/toast847.js';
import * as B from '../engine/bus852.js';
import * as N from '../engine/nurse855.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep855';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: 'farm_trend_street_boy', nurse: 'farm_trend_oldmoney_girl', yuji: 'farm_yuji', g1: 'farm_goku', g2: 'farm_zoro' };
const LSC = 1.1;
const VILL = ['punchy', 'kiki', 'sprocket'];
const G = 9.8;

// ---- light per set: the warm recipe (ep850 flag, itt-renderer 27b1bbb): a ~3200-3500 K amber key, a cool dim fill, cream whites,
// vivid and clear (no Ponlai, no haze, no bloom)
const WK = '#ffd29e', WF = '#c6d6ff';
const BASE = { ...DAY, ...P({ top: '#3a78cc', horizon: '#ffc890', haze: '#d6e8f2', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const CLINE = { ...BASE, ...P({ hemiSky: '#c4d2ec', hemiGround: '#6a5a48', sunColor: WK }), sunDir: v3(0.5, 0.75, 0.4), sunI: qn('csun', 0.9), hemiI: 0.46, amb: 0.05, envI: 0.4, bounce: 0.3, exposure: qn('cx', 0.88) };
const ARCE = { ...BASE, ...P({ top: '#3a80d8', horizon: '#ffdcb4', haze: '#d8e4ee', sunColor: '#ffdcb0', hemiSky: '#d0dcf0', hemiGround: '#c0c8d2' }), sunDir: v3(0.7, 0.42, 0.4), sunI: qn('asun', 2.3), hemiI: 0.42, amb: 0.04, envI: 0.38, bounce: 0.22, exposure: qn('ax', 0.74) };
const SHIPE = { ...BASE, ...P({ top: '#05060c', horizon: '#0c1020', hemiSky: '#9aaed8', hemiGround: '#40384a', sunColor: WK }), sunDir: v3(-0.3, 0.8, 0.5), sunI: qn('ssun', 0.7), hemiI: 0.62, amb: 0.07, envI: 0.55, bounce: 0.35, exposure: qn('sx', 1.3), stars: 1 };
const MOONE = { ...BASE, ...P({ top: '#020308', horizon: '#0a0c18', haze: '#0a0c18', sunColor: '#ffd2a0', hemiSky: '#8a9ac0', hemiGround: '#3a3630' }), sunDir: v3(0.65, 0.45, 0.6), sunI: qn('msun', 2.6), hemiI: 0.42, amb: 0.05, envI: 0.36, bounce: 0.24, exposure: qn('mx', 1.2), stars: 1 };
const ENVS = { clinic: CLINE, arctic: ARCE, ship: SHIPE, moon: MOONE };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { clinic: [0, 0], arctic: [400, 0], ship: [800, 0], moon: [1200, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lc = (x, y, z) => L('clinic', x, y, z), La = (x, y, z) => L('arctic', x, y, z), Ls = (x, y, z) => L('ship', x, y, z), Lm = (x, y, z) => L('moon', x, y, z);
const COUCH = { x: -1.5, z: -1.15, top: 0.7, len: 2.0, dep: 0.8 };   // the exam couch (along x), its pad's top
const SEAT = { x: -1.15, z: -0.86 };   // where you sit on its front edge (facing +z)
const NURSE0 = { x: -0.32, z: -0.78 };
const DOOR = { x: 1.4, z: -2.45 };     // the freezer door's centre (the door wall at z = -2.5)
const YOU0 = v3(-1.5, 0, 0.55), BEAR0 = v3(1.25, 0, -1.6);   // arctic: you just out of the freezer, the bear
const PAN = [-50, -15, 20].map((a) => { const r = 6.0, ar = a * Math.PI / 180; return { a: ar, x: r * Math.sin(ar), z: -r * Math.cos(ar) }; });   // the three panels (ship)
const WHEEL = v3(0, 0, 4.6);           // the wheel console (ship), the window beyond at z ~ 6.8
const WRECK = v3(-6.2, 0, -5.5), CRATER = v3(2.3, 0, -2.6);   // moon

// ---- helpers (ep852's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], sc = c.root.scale.x, a = c.J.ua * QS * sc, b = c.J.fa * QS * sc, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02 * sc, a + b - 0.004 * sc);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
const handOf = (c, side) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -c.J.fa * 1.0, 0)); };
function armsDown(c) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, c.sx[i] * 0.06); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
function stand(c, p, yaw = 0, sc = LSC) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); armsDown(c); c.root.updateMatrixWorld(true); }
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S / c.root.scale.x, y * S / c.root.scale.x, z * S / c.root.scale.x)); };
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = Math.atan2(Math.sin(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z)), Math.cos(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z))); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.15 * S, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function sitPose(c, k = 1, shin = 1) { c.legs.forEach((l) => { l.rotation.x = -1.5 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k * shin; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
function armsUp(c, k = 1) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0, 0, c.sx[s] * 2.6 * k); c.elbow[s].rotation.x = -0.3 * k; } }
function runPose(c, t, sp = 12, amp = 1, lean = 0.25) {
  const p = Math.sin(t * sp), q = Math.cos(t * sp);
  c.legs[0].rotation.x = -p * 0.95 * amp; c.legs[1].rotation.x = p * 0.95 * amp;
  c.knee[0].rotation.x = (0.25 + Math.max(0, q) * 1.3) * amp; c.knee[1].rotation.x = (0.25 + Math.max(0, -q) * 1.3) * amp;
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set((s ? -p : p) * 1.0 * amp, 0, c.sx[s] * 0.12); c.elbow[s].rotation.x = -1.3 * amp; }
  c.hips.position.y = (c.hipY ?? 2) + Math.abs(q) * 0.18 * amp; c.torso.rotation.x = lean;
}
function ragPose(c, cen, rx, ry, rz, t, flail = 1, sc = LSC) {
  c.root.visible = true; rs(c); c.root.scale.setScalar(sc); c.root.rotation.set(rx, ry, rz, 'YXZ'); c.root.updateMatrixWorld(true);
  const mid = (c.hipY ?? 2) * 1.05 * QS * sc;
  const off = v3(0, mid, 0).applyEuler(c.root.rotation); c.root.position.copy(cen).sub(off);
  const f = flail;
  c.legs[0].rotation.x = (-0.6 + 0.9 * Math.sin(t * 17)) * f; c.legs[1].rotation.x = (0.4 - 0.9 * Math.sin(t * 15 + 1)) * f; c.legs[0].rotation.z = 0.35 * f; c.legs[1].rotation.z = -0.35 * f;
  c.knee[0].rotation.x = (0.6 + 0.5 * Math.sin(t * 13)) * f; c.knee[1].rotation.x = (0.8 + 0.5 * Math.sin(t * 11 + 2)) * f;
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set((s ? 1 : -1) * 1.2 * Math.sin(t * 19 + s) * f, 0, c.sx[s] * (1.4 + 0.9 * Math.sin(t * 21 + s * 2)) * f); c.elbow[s].rotation.x = -0.8 * f; }
  c.neck.rotation.x = 0.3 * Math.sin(t * 23) * f; c.root.updateMatrixWorld(true);
}
const headTop = (c) => { c.head.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(c.head); return v3((hb.min.x + hb.max.x) / 2, hb.max.y, (hb.min.z + hb.max.z) / 2); };
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    soggy: inLine(0, 'soggy'), cures: inLine(0, 'cures'), internal: inLine(0, 'internal'),
    clinic: inLine(1, 'clinic'), freezer: inLine(1, 'freezer'), polar: inLine(1, 'polar'), backhands: inLine(1, 'backhands'), arctic: inLine(1, 'arctic'), straight: inLine(1, 'straight'), alien: inLine(1, 'alien'), beam: inLine(1, 'beam'),
    martian: inLine(2, 'martian'), hurl: inLine(2, 'hurl'), mothership: inLine(2, 'mothership'), bouncing: inLine(2, 'bouncing'), faceW: inLine(2, 'face'), three: inLine(2, 'three'), panels: inLine(2, 'panels'),
    school: inLine(4, 'school'), fck: inLine(3, 'f*cking'), bandaid: inLine(3, 'band-aid'),
    yank: inLine(4, 'yank'), wheelW: inLine(4, 'wheel'), crash: inLine(4, 'crash'), moonW: inLine(4, 'moon'), nurseW: inLine(4, 'nurse'), steps: inLine(4, 'steps'), crater: inLine(4, 'crater'), blasts: inLine(4, 'blasts'), orbit: inLine(4, 'orbit'), bazooka: inLine(4, 'bazooka'),
  });
  T.slap = T.soggy + 0.32;                // the ice pack lands on your head
  T.walk0 = T.l1 + 0.25;                  // you get off the couch
  T.open = T.l1 + 0.3;                    // the freezer door swings open
  T.shove = T.polar - 0.5;                // she shoves you in
  T.rear = T.polar + 0.05;                // the bear rears up
  T.swat = T.backhands + 0.07;            // the backhand lands
  T.beamOn = T.straight + 0.2;            // the tractor beam switches on over you
  T.lift = T.alien - 0.05;                // you start to float up
  T.grab = T.martian + 0.25;              // the guards grab your arms
  T.rel = T.hurl + 0.12;                  // they let go
  T.h1 = T.bouncing + 0.05; T.h2 = T.faceW + 0.08; T.h3 = T.three + 0.25;   // face into panel 1, 2, 3
  T.land = T.panels + 0.1;                // on the floor
  T.shoveP = T.yank - 0.05;               // you shove Sprocket off the wheel
  T.yk = T.yank + 0.12;                   // the yank
  T.hitM = T.moonW + 0.02;                // the saucer hits the Moon
  T.rise = T.nurseW - 0.15;               // she stands up in the crater
  T.hop = T.steps + 0.05;                 // ... and steps out over the rim
  T.aim = T.crater + 0.2;                 // the bazooka on her shoulder, aimed
  T.fire = T.blasts + 0.03;               // fire
  T.boom = T.fire + 0.24;                 // it hits you
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const c = Lc, a = La, s = Ls, m = Lm;
  add('clinic', () => 0, 'clinic', (u) => ({ pos: c(qn('c1x', -0.55) - 0.1 * u, qn('c1y', 1.4), qn('c1z', 2.3) - 0.2 * u), look: c(qn('c1lx', -0.72), qn('c1ly', 1.1), qn('c1lz', -0.8)), fov: qn('c1f', 62) }), poseClinic);
  add('freezer', () => T.l1 - 0.04, 'clinic', (u) => ({ pos: c(qn('c2x', -1.25) + 0.3 * u, qn('c2y', 1.6), qn('c2z', 2.4)), look: c(qn('c2lx', 1.35), qn('c2ly', 1.1), qn('c2lz', -1.4)), fov: qn('c2f', 72) }), poseClinic);
  add('bear', () => T.polar - 0.04, 'arctic', (u) => ({ pos: a(qn('b1x', -0.6) - 0.2 * u, qn('b1y', 1.3), qn('b1z', 6.2)), look: a(qn('b1lx', 0.15), qn('b1ly', 1.8), qn('b1lz', -0.6)), fov: qn('b1f', 70) }), poseArctic);
  add('fling', () => T.swat + 0.42, 'arctic', (u, t) => { const p = W.fly(t).p; return { pos: p.clone().add(M(qn('flx', 1.6), qn('fly', 1.0), qn('flz', 5.6))), look: p.clone().add(M(-0.6, 0.2, 0)), fov: qn('flf', 64) }; }, poseArctic);
  add('beam', () => T.straight - 0.06, 'arctic', (u, t) => { const r = W.restA; return { pos: r.clone().add(M(qn('bmx', 2.4), qn('bmy', 0.7), qn('bmz', 5.2))), look: r.clone().add(M(0, lerp(1.6, 4.0, smooth(T.lift, T.e1, t)), 0)), fov: qn('bmf', 70) }; }, poseArctic);
  add('grab', () => T.l2 - 0.04, 'ship', (u) => ({ pos: s(qn('g1x', 0.4), qn('g1y', 2.3), qn('g1z', 3.6) - 0.2 * u), look: s(0, 1.2, 0), fov: qn('g1f', 66) }), poseShip);
  add('hurl', () => T.rel + 0.2, 'ship', (u, t) => { const p = W.thrown(t).p; const f = lp3(p, s(-1.0, 1.4, -4.0), 0.2); return { pos: s(qn('h1x', 1.4) + 0.4 * u, qn('h1y', 2.2), qn('h1z', -0.9)), look: f, fov: qn('h1f', 78) }; }, poseShip);
  add('angry', () => T.l3 - 0.04, 'ship', (u) => { const r = W.restS; return { pos: r.clone().add(M(qn('agx', -0.9) + 0.15 * u, qn('agy', 1.05), qn('agz', 2.6) - 0.15 * u)), look: r.clone().add(M(0.1, 0.65, 0)), fov: qn('agf', 62) }; }, poseShip);
  add('wheel', () => T.l4 - 0.05, 'ship', (u) => ({ pos: s(qn('w1x', 1.3), qn('w1y', 1.75), qn('w1z', 6.25)), look: s(qn('w1lx', -0.2), 1.15, WHEEL.z - 0.9), fov: qn('w1f', 66) }), poseShip);
  add('crash', () => T.crash - 0.04, 'moon', (u) => ({ pos: m(qn('k1x', 7.5), qn('k1y', 2.4), qn('k1z', 10)), look: m(qn('k1lx', -2.5), qn('k1ly', 2.6), qn('k1lz', -2.2)), fov: qn('k1f', 68) }), poseMoon);
  add('crater', () => T.school - 0.04 + 0.0, 'moon', (u) => ({ pos: m(qn('r1x', 0.1) - 0.2 * u, qn('r1y', 1.5), qn('r1z', 6.6)), look: m(qn('r1lx', 0.4), qn('r1ly', 1.05), qn('r1lz', -0.9)), fov: qn('r1f', 66) }), poseMoon);
  add('blast', () => T.blasts - 0.1, 'moon', (u) => ({ pos: m(qn('x1x', 3.6), qn('x1y', 1.6), qn('x1z', 5.0)), look: m(qn('x1lx', 0.0), qn('x1ly', 1.1), qn('x1lz', 0.2)), fov: qn('x1f', 66) }), poseMoon);
  add('orbit', () => T.boom + 0.62, 'moon', (u, t) => { const p = W.launch(t).p; return { pos: p.clone().add(M(qn('o1x', 2.0), qn('o1y', -1.5), qn('o1z', 4.8))), look: p.clone().add(M(-0.2, 0.4, 0)), fov: qn('o1f', 62) }; }, poseMoon);
  Sx.sort((x, y) => x.t0() - y.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- motion (pure in t)
// the clinic walk: off the couch, round the nurse's side, to the freezer door and in
function walkPath(t) {
  const P0 = v3(SEAT.x, 0, SEAT.z + 0.35), P1 = v3(-0.1, 0, -0.45), P2 = v3(DOOR.x, 0, -1.6), P3 = v3(DOOR.x, 0, -2.75);
  const t0 = T.walk0 + 0.25, t1 = t0 + 0.55, t2 = T.shove, t3 = T.shove + 0.4;
  if (t < t1) { const u = clamp((t - t0) / (t1 - t0)); return { p: lp3(P0, P1, u), yaw: yawTo(P0, P1) }; }
  if (t < t2) { const u = clamp((t - t1) / (t2 - t1)); return { p: lp3(P1, P2, u), yaw: yawTo(P1, P2) }; }
  const u = clamp((t - t2) / (t3 - t2)); return { p: lp3(P2, P3, easeOut(u)), yaw: Math.PI, shoved: u };
}
// the arctic fling: a precomputed tumble across the ice (bounces and a slide), from the swat to the rest under the saucer
function simFling() {
  const dt = 1 / 240, out = [], hits = [];
  let p = v3(YOU0.x - 0.2, 1.15, YOU0.z), vv = v3(-9.0, 5.2, -1.2), rot = v3(0, -Math.PI / 2, 0), w = v3(10, 1.5, 7);
  let t = T.swat, rest = false;
  for (let i = 0; i < 4000 && t < T.swat + 8; i++) {
    if (!rest) {
      vv.y -= G * 1.25 * dt; p.addScaledVector(vv, dt); rot.addScaledVector(w, dt);
      const floor = 0.32;
      if (p.y < floor) { p.y = floor; if (Math.abs(vv.y) > 1.8) { hits.push({ t, p: p.clone() }); vv.y = -vv.y * 0.55; vv.x *= 0.86; w.multiplyScalar(0.8); } else { vv.y = 0; vv.x *= 0.985; w.multiplyScalar(0.97); rot.x = lerp(rot.x, Math.round(rot.x / Math.PI) * Math.PI + Math.PI / 2, 0.05); } }
      if (p.y <= 0.33 && Math.hypot(vv.x, vv.z) < 0.6) rest = true;
    }
    out.push({ t, p: p.clone(), rot: rot.clone(), rest }); t += dt;
  }
  W.flg = out; W.iceHits = hits;
  const last = out.findIndex((o) => o.rest || o.t >= T.straight); W.restAt = out[last].t; W.restPosA = out[last].p.clone();
}
function flyAt(t) {
  const o = W.flg, i = clamp(Math.floor((t - o[0].t) * 240), 0, o.length - 1), a = o[Math.min(i, W.flg.findIndex((x) => x.t >= W.restAt))];
  return { p: La(a.p.x, a.p.y, a.p.z), rot: a.rot };
}
// the throw in the mothership: release -> panel 1 -> 2 -> 3 -> the floor (parabolic hops; face first into each screen)
function thrownAt(t) {
  const K = W.hops, n = K.length;
  if (t <= K[0].t) return { p: K[0].p.clone(), yaw: K[0].yaw, pitch: 0, i: -1 };
  for (let i = 0; i < n - 1; i++) { const A = K[i], Bk = K[i + 1]; if (t > Bk.t) continue;
    const u = (t - A.t) / (Bk.t - A.t), p = lp3(A.p, Bk.p, u); p.y += Bk.arc * 4 * u * (1 - u);
    return { p, yaw: lerp(A.yaw, Bk.yaw, smooth(0, 0.4, u)), pitch: lerp(A.pitch, Bk.pitch, u), i, u }; }
  const L1 = K[n - 1], a = t - L1.t, sl = Math.min(a, 0.35), p = L1.p.clone().add(L1.slide.clone().multiplyScalar(1 - (1 - sl / 0.35) ** 2));
  return { p, yaw: L1.yaw, pitch: L1.pitch, i: n - 1, rest: true };
}
// the bazooka launch on the Moon: up and away into orbit (moon gravity), curving
function launchAt(t) { const a = Math.max(0, t - T.boom); const p0 = W.youMoon.clone().add(M(0, 1.0, 0)); return { p: p0.clone().add(M(-2.2 * a - 0.3 * a * a, 10 * a - 0.55 * a * a, -2.4 * a)), rot: v3(5 * a, 1.0 + 2 * a, 7 * a) }; }
// the saucer: hovering over the glacier; crashing on the Moon (a spiral dive)
function saucerMoon(t) {
  const end = Lm(WRECK.x, 0.55, WRECK.z);
  if (t < T.hitM) { const D = T.hitM - (T.crash - 0.04), u = clamp((t - (T.crash - 0.04)) / D); const from = Lm(WRECK.x - 26, 26, WRECK.z - 30);
    const p = lp3(from, end, u * u); const sp = 3.5 * (1 - u); p.x += Math.cos(t * 9) * sp * S; p.z += Math.sin(t * 9) * sp * S; return { p, ry: t * 14, rx: 0.5, rz: 0.3 }; }
  const a = t - T.hitM, k = 1 - Math.exp(-a * 6); return { p: end.clone().add(M(1.6 * k, 0, 1.0 * k)), ry: T.hitM * 14 + 2.5 * k, rx: lerp(0.5, 0.33, k), rz: lerp(0.3, 0.18, k) };
}

// ---------------------------------------------------------------- the poses
function packOnHead(c) { const h = headTop(c); W.pack.visible = true; W.pack.position.copy(h).add(v3(0, -0.006 * S, 0)); W.pack.quaternion.copy(c.head.getWorldQuaternion(new THREE.Quaternion())); W.pack.rotateY(0.3); }
function poseClinic(t) {
  const sh = W.shName, c = W.you, n = W.nurse;
  W.door.rotation.y = -1.55 * easeOut(smooth(T.open, T.open + 0.45, t));
  // you: slumped on the couch's edge, clutching your side; then off to the freezer
  if (t < T.walk0 + 0.25) { const st = Lc(SEAT.x, 0, SEAT.z); stand(c, st, 0); sitPose(c, 1, 1); c.root.position.y = W.seatRoot(COUCH.top); c.torso.rotation.x = 0.28;
    const L = W.leftSide; reach(c, L, L2W(c, 0.26 * W.sd(L), 0.78, 0.12), v3(0.6 * W.sd(L), -1, 0.3)); reach(c, 1 - L, L2W(c, 0.05 * W.sd(1 - L), 0.72, 0.2), v3(0.5 * W.sd(1 - L), -1, 0.3));
    const flinch = smooth(T.slap - 0.03, T.slap + 0.04, t) * (1 - smooth(T.slap + 0.2, T.slap + 0.5, t)); c.neck.rotation.x = 0.2 + 0.3 * flinch; c.root.position.y -= 0.03 * S * flinch;
    face(c, t < T.slap ? 'sad' : t < T.internal ? 'nervous' : 'shocked', t, 0.4, { closed: flinch > 0.5 });
    if (t > T.internal) lookAtP(c, n.head.getWorldPosition(v3()), 0.5); }
  else { const w = walkPath(t); stand(c, Lc(w.p.x, 0, w.p.z), w.yaw); if (w.shoved != null) { runPose(c, t, 13, 0.8, 0.35 + 0.2 * (1 - w.shoved)); armsUp(c, 0.5); face(c, 'scream', t, 0.4, { noBlink: true }); } else { runPose(c, t, 8, 0.42, 0.06); face(c, 'nervous', t, 0.4); } }
  if (t > T.slap) packOnHead(c); else W.pack.visible = false;
  // the nurse: holds the pack up, slaps it on, pats it, then points at the freezer and shoves
  const np = t < T.l1 - 0.04 ? Lc(NURSE0.x, 0, NURSE0.z) : Lc(DOOR.x + 0.62, 0, -1.4);
  stand(n, np, t < T.l1 - 0.04 ? yawTo(np, Lc(SEAT.x, 0, SEAT.z)) : yawTo(np, Lc(-0.5, 0, 0)));
  const R = W.rightSide, Lf = W.leftSide;
  if (t < T.l1 - 0.04) {
    const head = headTop(c); const up = smooth(T.soggy - 0.45, T.soggy - 0.1, t), slap = smooth(T.slap - 0.12, T.slap, t);
    const hi = L2W(n, 0.25 * W.sd(R), 2.05, 0.35), tgt = lp3(hi, head.clone().add(v3(0, 0.02 * S, 0)), slap);
    if (t < T.slap) { reach(n, R, lp3(L2W(n, 0.2 * W.sd(R), 1.1, 0.3), tgt, up), v3(0.6 * W.sd(R), -1, 0)); W.pack2.visible = true; W.pack2.position.copy(handOf(n, R)); W.pack2.quaternion.copy(n.root.quaternion); }
    else { const pat = t > T.cures - 0.05 && t < T.internal ? 0.03 * S * Math.max(0, Math.sin((t - T.cures) * 22)) : 0; const hold = t < T.internal + 0.1;
      reach(n, R, hold ? head.clone().add(v3(0, 0.03 * S + pat, 0)) : L2W(n, 0.25 * W.sd(R), 1.0, 0.1), v3(0.6 * W.sd(R), -1, 0)); W.pack2.visible = false; }
    if (t > T.cures - 0.1) reach(n, Lf, L2W(n, 0.3 * W.sd(Lf), 1.7, 0.3), v3(0.5 * W.sd(Lf), -1, 0));   // a thumbs-up-ish raised hand
    face(n, t < T.cures ? 'smug' : 'happy', t, 0.6); lookAtP(n, c.head.getWorldPosition(v3()), 0.8);
  } else { W.pack2.visible = false;
    const point = t < T.shove - 0.15; const dp = Lc(DOOR.x, 1.3, DOOR.z);
    if (point) { reach(n, R, n.root.position.clone().lerp(dp, 0.5).setY(Lc(0, 1.45, 0).y), v3(0.4 * W.sd(R), -1, 0)); lookAtP(n, c.head.getWorldPosition(v3()), 0.8); face(n, 'smug', t, 0.6); }
    else { const yp = c.torso.getWorldPosition(v3()); n.root.rotation.y = yawTo(n.root.position, yp); n.root.position.lerp(yp.clone().setY(n.root.position.y), 0.1 * smooth(T.shove - 0.15, T.shove, t)); n.root.updateMatrixWorld(true);
      for (const sd of [0, 1]) reach(n, sd, yp.clone().add(v3(0, 0.1 * S, 0)), v3(0.5 * W.sd(sd), -1, 0)); n.torso.rotation.x = 0.3; face(n, 'grin', t, 0.6); }
  }
  // the waiting patients: everyone has an ice pack on their head
  W.yuji.root.visible = true; { const s0 = W.chairs[2]; stand(W.yuji, s0.p, s0.yaw); sitPose(W.yuji, 1, 1); W.yuji.root.position.y = W.seatRoot(0.455); W.yuji.torso.rotation.x = 0.1; for (const sd of [0, 1]) reach(W.yuji, sd, L2W(W.yuji, 0.18 * W.sd(sd), 0.95, 0.42), v3(0.5 * W.sd(sd), -1, 0)); lookAtP(W.yuji, n.head.getWorldPosition(v3()), 0.5); const h = headTop(W.yuji); W.pack3.visible = true; W.pack3.position.copy(h); W.pack3.rotation.set(0, 0.6, 0); }
  W.wait.forEach((v, i) => { const s0 = W.chairs[i]; v.root.visible = true; v.root.position.copy(s0.p); v.root.position.y = Lc(0, 0, 0).y + sitAt(v, 0.46 * S); v.root.rotation.y = s0.yaw; v.body('sit', t + i * 1.3); v.face({ eyes: blinkEyes(t, 3 + i), talk: null });
    const pk = W.packsV[i]; pk.visible = true; v.root.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(v.root); pk.position.set(s0.p.x + 0.02 * S, hb.max.y - 0.01 * S, s0.p.z); pk.rotation.set(0.1, i, 0.05); });
  void sh;
}
function poseArctic(t) {
  const c = W.you, sh = W.shName;
  // the freezer door, alone on the ice, open
  // the bear: on all fours, rears up on the word, the backhand (a yawing swat with a roll), then back down
  const b = W.bear; b.visible = true;
  const rear = smooth(T.rear, T.rear + 0.35, t), swing = smooth(T.swat - 0.16, T.swat + 0.06, t), down = smooth(T.swat + 0.6, T.swat + 1.2, t);
  b.position.copy(La(BEAR0.x, 0, BEAR0.z)); b.rotation.set(0, 0, 0, 'YXZ');
  b.rotation.y = yawTo(BEAR0, YOU0) + 0.75 * rear - 1.6 * swing + 0.85 * down * swing;
  W.bearPiv.rotation.x = -(1.05 * rear - 0.35 * swing) * (1 - down) - 0.05 * Math.sin(t * 7) * rear; W.bearPiv.rotation.z = 0.35 * swing * (1 - down);
  b.updateMatrixWorld(true);
  // you: stepping out of the freezer, looking round with the ice pack on your head, then the swat and the fling, the beam lift
  if (t < T.swat) { stand(c, La(YOU0.x, 0, YOU0.z), 0.35 - 0.5 * smooth(T.rear - 0.1, T.rear + 0.25, t)); armsDown(c); c.arms.forEach((a, i) => { a.rotation.z = c.sx[i] * 0.35; });
    face(c, t < T.rear ? 'nervous' : 'shocked', t, 0.4, { noBlink: t > T.rear }); lookAtP(c, t < T.rear ? La(-3, 1.5, 3) : b.localToWorld(v3(0, 1.6 * S, 1.8 * S)), 0.9); packOnHead(c); }
  else if (t < W.restAt || t < T.lift) { const f = flyAt(t); const settled = t >= W.restAt;
    ragPose(c, f.p, settled ? Math.PI / 2 : f.rot.x, f.rot.y, settled ? 0 : f.rot.z, t, settled ? 0.25 : 1); face(c, settled ? 'shocked' : 'scream', t, 0.4, { noBlink: !settled });
    W.pack.visible = false; }
  else { const u = smooth(T.lift, T.e1 + 0.3, t), r = W.restA; ragPose(c, r.clone().add(M(0, 0.1 + 7.5 * u * u, 0)), Math.PI / 2 * (1 - u) + 0.3 * Math.sin(t * 2), -Math.PI / 2 + t * 1.5 * u, 0.2 * Math.sin(t * 3), t, 0.35 + 0.4 * u); face(c, 'scream', t, 0.4, { noBlink: true }); W.pack.visible = false; }
  // the ice pack, knocked off by the swat
  if (t >= T.swat) { const a = t - T.swat; W.pack.visible = true; W.pack.position.copy(La(YOU0.x + 0.5 + 2.5 * a, Math.max(0.03, 1.9 + 4 * a - 0.5 * G * a * a), YOU0.z + 1.2 * a)); W.pack.rotation.set(a * 9, a * 5, a * 3); }
  // the saucer: drops in over your rest point, the beam on
  const sc = W.saucer; const arr = smooth(T.straight - 1.0, T.beamOn, t); sc.visible = t > T.straight - 1.1;
  sc.position.copy(W.restA.clone().add(M(-14 * (1 - arr), 13.5 + 6 * (1 - arr), -6 * (1 - arr)))); sc.rotation.set(0.12 * (1 - arr), t * 2.2, 0.05 * Math.sin(t * 2)); sc.spin(t);
  const bm = sc.userData.beam; bm.visible = t > T.beamOn; bm.scale.set(1, 13.2 * S * smooth(T.beamOn, T.beamOn + 0.15, t) / sc.scale.y, 1); bm.material.opacity = 0.38 + 0.08 * Math.sin(t * 30);
  void sh;
}
function poseShip(t) {
  const c = W.you, sh = W.shName, g1 = W.g1, g2 = W.g2, R = W.rightSide, Lf = W.leftSide;
  const pil = W.pilot; pil.root.visible = true;
  // the hatch's beam: on while you come up
  W.hatchBeam.visible = t < T.grab + 0.2; W.hatchBeam.material.opacity = 0.16 * (1 - smooth(T.grab - 0.2, T.grab + 0.2, t));
  // the guards
  const gp = [Ls(-0.85, 0, 0.35), Ls(0.85, 0, 0.35)];
  [g1, g2].forEach((g, i) => { const side = i ? -1 : 1; stand(g, gp[i], yawTo(gp[i], Ls(0, 0, 0)) ); W.ants[i].visible = true; W.ants[i].bob(t);
    if (sh === 'grab' || (t < T.rel + 0.25 && t > T.grab - 0.3)) { const yp = c.torso.getWorldPosition(v3()); const sw = smooth(T.hurl - 0.25, T.rel, t);
      g.root.rotation.y += -side * 0.6 * sw; g.torso.rotation.x = 0.15 + 0.15 * sw; g.root.updateMatrixWorld(true);
      if (t < T.rel) { const hd = handOf(c, i ? R : Lf); reach(g, R, hd, v3(0, -1, 0.3)); reach(g, Lf, hd.clone().add(v3(0, -0.08 * S, 0)), v3(0, -1, 0.3)); } else { armsUp(g, 0.6); }
      void yp; face(g, 'grin', t);
    } else if (t > T.land) { const r = W.restS; g.root.rotation.y = yawTo(gp[i], r); g.root.updateMatrixWorld(true); armsUp(g, t > T.l3 ? 0.55 + 0.1 * Math.sin(t * 10 + i) : 0.2); }
    const hb = headTop(g); W.ants[i].position.copy(hb).add(v3(0, -0.02 * S, 0)); W.ants[i].quaternion.copy(g.head.getWorldQuaternion(new THREE.Quaternion())); });
  // the pilot at the wheel; shoved aside on the yank
  const pp = Ls(WHEEL.x + 0.1, 0, WHEEL.z - 0.75);
  if (t < T.shoveP) { pil.root.position.copy(pp); pil.root.rotation.y = 0; pil.body(t > T.land ? 'shock' : 'idle', t > T.land ? t - T.land : t, { loop: t <= T.land }); }
  else { const a = t - T.shoveP; pil.root.position.copy(pp.clone().add(M(-2.2 * (1 - Math.exp(-a * 5)), Math.max(0, 1.6 * a - 4.9 * a * a), -0.3 * a))); pil.root.rotation.y = -0.6 - 3 * Math.min(a, 0.5); pil.body('react_big', a, { loop: false }); }
  pil.face({ eyes: t > T.rel ? 'wide' : blinkEyes(t, 4), talk: null });
  // the wheel
  const wh = W.wheel.userData.wheel; wh.rotation.z = t > T.yk ? -2.4 * easeOut(smooth(T.yk, T.yk + 0.5, t)) : 0;
  // the panels' screens crack when your face hits them
  W.screens.forEach((sc, i) => sc.crack(t >= [T.h1, T.h2, T.h3][i]));
  // you
  if (t < T.rel) { const up = smooth(T.l2 - 0.3, T.grab, t); stand(c, Ls(0, -1.2 + 1.2 * up, 0.3), Math.PI);
    const sw = smooth(T.hurl - 0.25, T.rel, t); c.root.rotation.y = Math.PI + 1.2 * sw; c.root.position.y += 0.2 * S * sw; c.root.updateMatrixWorld(true);
    for (const sd of [0, 1]) { c.arms[sd].quaternion.identity(); c.arms[sd].rotation.set(0, 0, c.sx[sd] * 1.45); c.elbow[sd].rotation.x = -0.1; }
    c.legs[0].rotation.x = 0.3 * Math.sin(t * 14); c.legs[1].rotation.x = -0.3 * Math.sin(t * 14); face(c, t < T.grab ? 'shocked' : 'scream', t, 0.4, { noBlink: true }); lookAtP(c, g1.head.getWorldPosition(v3()), 0.6); }
  else if (t < T.l4 - 0.05) { const h = thrownAt(t);
    if (!h.rest) { const sp = h.i >= 0 && h.u != null ? h.u : 0; ragPose(c, h.p, h.pitch, h.yaw, 0.4 * Math.sin(t * 9) * (1 - Math.abs(Math.cos(sp * Math.PI))), t, 1); face(c, 'scream', t, 0.4, { noBlink: true });
      const near = [T.h1, T.h2, T.h3].some((x) => Math.abs(t - x) < 0.05); if (near) { c.root.updateMatrixWorld(true); armsUp(c, 0.2); } }
    else if (t < T.l3 - 0.2) { ragPose(c, h.p, h.pitch, h.yaw, 0, t, 0.2); face(c, 'shocked', t, 0.4); }
    else { // sat up on the floor, shouting, the Band-Aid held up
      const r = W.restS; stand(c, r.clone().setY(Ls(0, 0, 0).y), W.restYaw); sitPose(c, 1, 0.25); c.root.position.y = Ls(0, 0, 0).y + W.floorSitY; c.torso.rotation.x = -0.15 + 0.12 * Math.sin(t * 9);
      const ang = t < T.e3 + 0.15; const pump = ang ? 0.1 * Math.sin(t * 15) : 0;
      reach(c, R, L2W(c, 0.28 * W.sd(R), 1.55 + pump, 0.42), v3(0.5 * W.sd(R), -1, 0.2)); reach(c, Lf, L2W(c, 0.3 * W.sd(Lf), 0.8, 0.35), v3(0.5 * W.sd(Lf), -1, 0));
      W.band.visible = t > T.bandaid - 0.35; W.band.position.copy(handOf(c, R)).add(v3(0, 0.05 * S, 0)); W.band.rotation.set(1.3, W.restYaw, 0.3);
      face(c, ang ? 'fury' : 'angry', t, 0.4, { noBlink: ang }); lookAtP(c, Ls(0.3, 1.6, 4.0), 0.5); } }
  else { // at the wheel: you shove the pilot, grab and yank
    stand(c, Ls(WHEEL.x - 0.05, 0, WHEEL.z - 0.8), 0); const yk = smooth(T.yk - 0.05, T.yk + 0.3, t); c.torso.rotation.x = 0.2 - 0.45 * yk; c.root.rotation.z = -0.15 * yk; c.root.updateMatrixWorld(true);
    W.wheel.updateMatrixWorld(true); const wc = wh.getWorldPosition(v3()), wq = wh.getWorldQuaternion(new THREE.Quaternion());
    for (const sd of [0, 1]) reach(c, sd, wc.clone().add(v3(sd === Lf ? 0.27 : -0.27, 0, 0).multiplyScalar(S).applyQuaternion(wq)), v3(0.5 * W.sd(sd), -1, 0));
    c.legs[0].rotation.x = -0.35 * yk; c.legs[1].rotation.x = 0.25 * yk; face(c, 'fury', t, 0.4, { noBlink: true }); }
  if (!(t >= T.l3 - 0.2 && t < T.l4 - 0.05)) W.band.visible = false;
  // red alarm on the yank
  W.alarm.intensity = t > T.yk ? qn('alarm', 26) * (0.5 + 0.5 * Math.sign(Math.sin(t * 18))) : 0;
}
function poseMoon(t) {
  const c = W.you, n = W.nurse, sh = W.shName, R = W.rightSide, Lf = W.leftSide;
  // the saucer: spiral dive, the crash, the wreck (smoking)
  const s0 = saucerMoon(t), sc = W.saucer; sc.visible = true; sc.position.copy(s0.p); sc.rotation.set(s0.rx, s0.ry, s0.rz, 'YXZ'); sc.spin(t); sc.userData.beam.visible = false;
  // you: crawled out of the wreck, up dazed, then the blast and the launch
  const yp = W.youMoon;
  if (t < T.hitM + 0.3) c.root.visible = false;   // inside the saucer
  else if (t < T.boom) { const cr = smooth(T.hop, T.hop + 0.5, t); stand(c, yp, -0.35 + 0.75 * smooth(T.aim - 0.3, T.aim, t)); if (cr < 1) { sitPose(c, 1 - cr, 0.4); c.torso.rotation.x = 0.6 * (1 - cr); }
    c.root.rotation.z = 0.06 * Math.sin(t * 3); armsDown(c); if (t > T.aim) armsUp(c, 0.75); face(c, t < T.aim ? 'nervous' : 'shocked', t, 0.4, { noBlink: t > T.aim }); lookAtP(c, n.head.getWorldPosition(v3()), 0.8); }
  else { const f = launchAt(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  // the nurse: crouched in the crater, stands, steps over the rim, shoulders the bazooka, fires
  const cp = Lm(CRATER.x, 0, CRATER.z), out = Lm(CRATER.x - 0.9, 0, CRATER.z + 2.15);
  const rise = smooth(T.rise, T.rise + 0.35, t), hop = smooth(T.hop, T.hop + 0.5, t);
  const base = lp3(cp, out, easeInOut(hop)); base.y += Math.sin(Math.PI * hop) * 1.35 * S;
  stand(n, base, yawTo(base, yp)); if (rise < 1) { sitPose(n, 1 - rise, 1); n.torso.rotation.x = 0.5 * (1 - rise); } if (hop > 0 && hop < 1) { sitPose(n, Math.sin(Math.PI * hop) * 0.8, 1); }
  n.root.visible = t > T.crash + 0.6;
  // the bazooka: on her right shoulder, aimed at you
  const bz = W.bazooka; bz.visible = n.root.visible; n.root.updateMatrixWorld(true);
  const sho = n.arms[R].getWorldPosition(v3()), aimT = t > T.boom ? yp.clone().add(M(0, 1.0, 0)) : c.torso.getWorldPosition(v3()), dir = aimT.clone().sub(sho).normalize();
  const lift = smooth(T.hop + 0.3, T.aim, t), recoil = t > T.fire ? 0.25 * Math.exp(-(t - T.fire) * 9) : 0;
  const carried = sho.clone().add(v3(0, -0.45 * S, 0)), aimed = sho.clone().add(v3(0, 0.12 * S, 0)).addScaledVector(dir, (0.15 - recoil) * S);
  bz.position.copy(lp3(carried, aimed, lift)); const fw = lp3(v3(0, -0.2, 0).add(dir).setY(-0.7).normalize(), dir, lift).normalize();
  bz.quaternion.setFromUnitVectors(v3(0, 0, 1), fw); bz.updateMatrixWorld(true);
  reach(n, R, bz.localToWorld(v3(0.0, -0.06, -0.15).multiplyScalar(1)), v3(0.4 * W.sd(R), -1, 0)); reach(n, Lf, bz.localToWorld(v3(0, -0.06, 0.25)), v3(0.4 * W.sd(Lf), -1, 0));
  face(n, t < T.aim ? 'smug' : 'grin', t, 0.6); lookAtP(n, aimT, 0.7);
  W.cap.visible = n.root.visible; { const h = headTop(n); W.cap.position.copy(h).add(v3(0, -0.04 * S, 0)); W.cap.quaternion.copy(n.head.getWorldQuaternion(new THREE.Quaternion())); }
  // the rocket in flight
  const rk = W.rocket; rk.visible = t >= T.fire && t < T.boom; if (rk.visible) { const u = (t - T.fire) / (T.boom - T.fire); const mz = W.muzzle(); rk.position.copy(lp3(mz, yp.clone().add(M(0, 1.0, 0)), u)); rk.quaternion.copy(bz.quaternion); }
  void sh;
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const fl = [], sm = [], dbr = [], dl = [], sp = [];
  const set = W.set;
  if (set === 'clinic' && t > T.slap) { const h = W.pack.position; // drips off the soggy pack, a splash on the slap
    for (let j = 0; j < 30; j++) dbr.push({ t0: T.slap, pos: h.clone(), vel: M((hash(j) - 0.5) * 2.4, 0.8 + 1.6 * hash(j + 1), (hash(j + 2) - 0.5) * 2.4), dur: 1.2, size: 0.018 * S, color: '#8fd4ff', spin: 2, floor: Lc(0, 0.01, 0).y });
    for (let j = 0; j < 10; j++) { const per = 0.5 + 0.3 * hash(j), t0 = t - ((t + hash(j + 5) * per) % per); dbr.push({ t0, pos: h.clone().add(M((hash(j + 3) - 0.5) * 0.12, -0.02, (hash(j + 4) - 0.5) * 0.08)), vel: M(0, -0.2, 0), dur: per, size: 0.014 * S, color: '#a8e0ff', spin: 0, floor: Lc(0, 0.01, 0).y }); }
    if (t > T.open && t < T.open + 2.5) for (let j = 0; j < 26; j++) dl.push({ t0: T.open + j * 0.04, pos: Lc(DOOR.x + (hash(j) - 0.5) * 0.8, 0.2 + 1.6 * hash(j + 1), DOOR.z + 0.2), vel: M((hash(j + 2) - 0.5) * 0.6, -0.15, 0.6 + 0.5 * hash(j + 3)), dur: 1.8, size: 0.6 * S, grow: 1.6, alpha: 0.45, color: '#eaf8ff' }); }
  if (set === 'arctic') {   // snow sprays on each bounce; a powder burst at the swat
    W.iceHits.forEach((h, i) => { if (t < h.t) return; const p = La(h.p.x, 0.05, h.p.z); for (let j = 0; j < 14; j++) dl.push({ t0: h.t, pos: p.clone().add(M((hash(i * 17 + j) - 0.5) * 0.6, 0, (hash(j + i) - 0.5) * 0.6)), vel: M(-1.5 - 2 * hash(j + 3), 1.2 + 1.5 * hash(j + 4), (hash(j + 5) - 0.5) * 2), dur: 1.2, size: 0.4 * S, grow: 1.6, alpha: 0.6, color: '#f2f8ff' });
      for (let j = 0; j < 16; j++) dbr.push({ t0: h.t, pos: p.clone(), vel: M(-2 - 3 * hash(j + i), 2 + 3 * hash(j + 7), (hash(j + 9) - 0.5) * 3), dur: 1.6, size: (0.04 + 0.06 * hash(j)) * S, color: '#e6f6ff', spin: 8, floor: La(0, 0.02, 0).y }); });
    if (t > T.swat) { const p = La(YOU0.x, 1.4, YOU0.z); for (let j = 0; j < 30; j++) dl.push({ t0: T.swat + j * 0.005, pos: p, vel: M(-3 - 4 * hash(j), (hash(j + 1) - 0.3) * 3, (hash(j + 2) - 0.5) * 3), dur: 0.9, size: 0.35 * S, grow: 2, alpha: 0.6, color: '#ffffff' }); }
    // sparkles in the beam
    if (t > T.beamOn) for (let j = 0; j < 40; j++) { const per = 0.9 + 0.5 * hash(j), t0 = t - ((t + hash(j) * per) % per); const r = 0.3 + 1.1 * hash(j + 1), a = hash(j + 2) * 6.283; sp.push({ t0, pos: W.restA.clone().add(M(Math.cos(a) * r, 0.2, Math.sin(a) * r)), vel: M(0, 4 + 3 * hash(j + 3), 0), dur: per, size: 0.012 * S, color: '#a6ffc8', streak: 0.03, g: 0 }); }
  }
  if (set === 'ship') {   // sparks and glass off each panel hit; a shower from the cracked screens
    [T.h1, T.h2, T.h3].forEach((th, i) => { if (t < th) return; const p = W.panelHit[i];
      for (let j = 0; j < 45; j++) { const a = hash(i * 50 + j) * 6.283; sp.push({ t0: th + (j % 8) * 0.01, pos: p, vel: M(Math.cos(a) * 2.5 - p.x * 0, 1 + 3 * hash(j + 1), Math.sin(a) * 2.5).add(W.panelN[i].clone().multiplyScalar(2.5 * S)), dur: 0.6, size: 0.007 * S, color: j % 3 ? '#fff2c0' : '#7dffb0', streak: 0.025 }); }
      for (let j = 0; j < 20; j++) dbr.push({ t0: th, pos: p.clone(), vel: W.panelN[i].clone().multiplyScalar((1.5 + 2 * hash(j)) * S).add(M((hash(j + 3) - 0.5) * 3, 1 + 2 * hash(j + 4), (hash(j + 5) - 0.5) * 3)), dur: 2, size: (0.02 + 0.04 * hash(j + 6)) * S, sx: 1, sy: 0.15, sz: 1, color: j % 2 ? '#bff6ff' : '#2a3038', spin: 9, floor: Ls(0, 0.02, 0).y });
      for (let j = 0; j < 3; j++) { const per = 0.35 + 0.25 * hash(j + i), t0 = t - ((t + hash(j * 3 + i) * per) % per); sp.push({ t0: Math.max(th, t0), pos: p, vel: M((hash(j + 7) - 0.5) * 2, 1.5, 0).add(W.panelN[i].clone().multiplyScalar(1.2 * S)), dur: 0.45, size: 0.006 * S, color: '#fff2c0', streak: 0.03 }); }
      for (let j = 0; j < 3; j++) sm.push({ t0: th + j * 0.3, pos: p.clone(), vel: M(0, 0.6, 0), dur: 2.5, size: 0.5 * S, grow: 2, alpha: 0.35, color: '#4a4a52' }); });
  }
  if (set === 'moon') {
    if (t > T.hitM) { const p = Lm(WRECK.x, 0.3, WRECK.z);   // the crash: a ring of moon dust, rocks, sparks; then smoke and small flames off the wreck
      for (let j = 0; j < 60; j++) { const a = hash(j + 3) * 6.283, sp2 = 2 + 6 * hash(j + 4); dl.push({ t0: T.hitM + hash(j) * 0.1, pos: p.clone(), vel: M(Math.cos(a) * sp2, 0.6 + 2.2 * hash(j + 5), Math.sin(a) * sp2), dur: 2.6, size: (0.7 + 0.8 * hash(j + 6)) * S, grow: 1.8, alpha: 0.75, color: '#bdb8ae', fall: 0.0 }); }
      for (let j = 0; j < 80; j++) { const a = hash(j + 13) * 6.283, sp2 = 3 + 8 * hash(j + 14); dbr.push({ t0: T.hitM, pos: p.clone(), vel: M(Math.cos(a) * sp2, 3 + 6 * hash(j + 15), Math.sin(a) * sp2), dur: 4, size: (0.05 + 0.15 * hash(j + 16)) * S, color: j % 4 ? '#8f8a82' : '#c9ccd2', spin: 7, floor: Lm(0, 0.03, 0).y, g: 1.62 * 2 * S }); }
      for (let j = 0; j < 50; j++) { const a = hash(j + 33) * 6.283; sp.push({ t0: T.hitM + (j % 10) * 0.015, pos: p, vel: M(Math.cos(a) * (4 + 4 * hash(j)), 2 + 5 * hash(j + 1), Math.sin(a) * (4 + 4 * hash(j))), dur: 0.8, size: 0.01 * S, color: '#ffd27a', streak: 0.03 }); }
      for (let j = 0; j < 14; j++) { const per = 1.8, t0 = t - ((t + j * per / 14) % per); if (t0 < T.hitM) continue; sm.push({ t0, pos: p.clone().add(M((hash(j) - 0.5) * 1.5, 0.6, (hash(j + 1) - 0.5) * 1.5)), vel: M(0.2, 1.4, 0), dur: per, size: 0.9 * S, grow: 2.2, alpha: 0.55, color: '#3a3a40' }); }
      for (let j = 0; j < 12; j++) { const per = 0.5, t0 = t - ((t + j * per / 12) % per); if (t0 < T.hitM) continue; fl.push({ t0, pos: p.clone().add(M((hash(j + 4) - 0.5) * 1.6, 0.5, (hash(j + 5) - 0.5) * 1.2)), vel: M(0, 1.5, 0), dur: per, size: 0.45 * S, grow: 0.8, gain: 0.8, rot: j }); } }
    if (t >= T.fire) { const mz = W.muzzle(); // the muzzle flash and backblast, the rocket's trail
      for (let j = 0; j < 14; j++) fl.push({ t0: T.fire + j * 0.004, pos: mz.clone(), vel: W.bazooka.getWorldDirection(v3()).multiplyScalar((2 + 3 * hash(j)) * S), dur: 0.22, size: (0.3 + 0.3 * hash(j + 1)) * S, grow: 1.5, gain: 1 });
      const back = W.bazooka.localToWorld(v3(0, 0, -0.75)); for (let j = 0; j < 14; j++) { sm.push({ t0: T.fire + j * 0.01, pos: back.clone(), vel: W.bazooka.getWorldDirection(v3()).multiplyScalar(-(1.5 + 2 * hash(j)) * S).add(M((hash(j + 2) - 0.5), 0.3, (hash(j + 3) - 0.5))), dur: 1.6, size: 0.5 * S, grow: 2.5, alpha: 0.6, color: '#d8d2c8' }); }
      if (t < T.boom + 0.05) for (let j = 0; j < 16; j++) { const t0 = T.fire + j * (T.boom - T.fire) / 16; if (t0 > t) continue; sm.push({ t0, pos: lp3(mz, W.youMoon.clone().add(M(0, 1, 0)), (t0 - T.fire) / (T.boom - T.fire)), vel: M(0, 0.3, 0), dur: 1.2, size: 0.25 * S, grow: 2, alpha: 0.6, color: '#e8e2d8' }); } }
    if (t >= T.boom) { const p = W.youMoon.clone().add(M(0, 1.0, 0));   // the blast on you
      for (let j = 0; j < 70; j++) { const th = hash(j + 3) * 6.283, ph = hash(j + 4) * 1.4 - 0.2, s2 = 3 + 6 * hash(j + 5); fl.push({ t0: T.boom + hash(j + 6) * 0.08, pos: p.clone(), vel: M(Math.cos(th) * Math.cos(ph) * s2, Math.abs(Math.sin(ph)) * s2 + 1, Math.sin(th) * Math.cos(ph) * s2), dur: 0.7 + 0.5 * hash(j + 7), size: (0.8 + 0.9 * hash(j + 8)) * S, grow: 1.2, rot: j, gain: 1 }); }
      for (let j = 0; j < 30; j++) { const th = hash(j + 13) * 6.283; sm.push({ t0: T.boom + 0.1 + hash(j) * 0.3, pos: p.clone().add(M(Math.cos(th), 0.5, Math.sin(th))), vel: M(Math.cos(th) * 1.5, 1.5 + 1.5 * hash(j + 2), Math.sin(th) * 1.5), dur: 3, size: (1.0 + 1.0 * hash(j + 3)) * S, grow: 1.8, alpha: 0.7, color: j % 3 ? '#2e2e33' : '#4a4a50' }); }
      // the smoke trail behind you on the way up
      for (let j = 0; j < 40; j++) { const t0 = T.boom + j * 0.07; if (t0 > t) break; sm.push({ t0, pos: launchAt(t0).p.clone(), vel: M(0, 0, 0), dur: 2.2, size: 0.45 * S, grow: 2.2, alpha: 0.55, color: '#d8d2c8' }); if (j % 2 === 0) fl.push({ t0, pos: launchAt(t0).p.clone(), vel: M(0, 0, 0), dur: 0.3, size: 0.35 * S, grow: 0.6, gain: 0.8 }); } }
  }
  W.fire.set(t, fl); W.smoke.set(t, sm); W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  applyEnv(ctx, { ...(ENVS[W.set] || BASE) }); ctx.sky.visible = true; ctx.sky.mesh.visible = W.set !== 'clinic';
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const v of W.vill) v.root.visible = false;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // camera shake on the hits; a roll in the saucer on the yank
  const ex = (a, k, d = 5) => (t > a ? k * Math.exp(-(t - a) * d) : 0);
  let shake = 0;
  if (W.shName === 'bear') shake = ex(T.swat, 0.9);
  if (W.shName === 'fling') shake = 0.12 + W.iceHits.reduce((m0, h) => m0 + ex(h.t, 0.35, 8), 0);
  if (W.shName === 'hurl') shake = ex(T.h1, 0.7) + ex(T.h2, 0.7) + ex(T.h3, 0.7) + ex(T.land, 0.4);
  if (W.shName === 'crash') shake = ex(T.hitM, 1.2, 3);
  if (W.shName === 'blast' || W.shName === 'orbit') shake = ex(T.boom, 1.0, 3) + ex(T.fire, 0.3, 8);
  if (W.shName === 'wheel') shake = 0.25 * smooth(T.yk, T.yk + 0.2, t);
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0);
  if (W.shName === 'wheel') { const r = -0.32 * easeInOut(smooth(T.yk, T.yk + 0.6, t)); cam.up.set(Math.sin(r), Math.cos(r), 0); }
  cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the pink / cyan rims (behind the subject, left and right of the camera's view)
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    const rk = { clinic: 1.0, arctic: 0.35, ship: 1.2, moon: 0.45 }[W.set] ?? 1; W.rimP.intensity = qn('rimp', 1.4) * rk; W.rimC.intensity = qn('rimc', 1.4) * rk; W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX (set before frame() renders)
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  const imp = (a, n = 2) => t >= a && t < a + n / 60;
  if (W.shName === 'clinic' && imp(T.slap, 3)) afx = { focus: 0.6, cx: 0.45, cy: 0.42 };
  if (W.shName === 'freezer' && t > T.shove - 0.1) afx = { streak: 0.4 * smooth(T.shove - 0.1, T.shove, t), angle: -0.6 };
  if (W.shName === 'bear') { if (imp(T.swat, 2)) afx = { impact: 1, cx: 0.45, cy: 0.45 }; else if (imp(T.swat + 2 / 60, 1)) afx = { impact: 2, cx: 0.45, cy: 0.45 }; else if (t > T.swat) afx = { streak: 0.7 * Math.exp(-(t - T.swat) * 2), angle: 0 }; else if (t > T.rear) afx = { focus: 0.45, cx: 0.5, cy: 0.4 };
    shock(T.swat + 0.03, La(YOU0.x, 1.4, YOU0.z), 0.06, 0.5); }
  if (W.shName === 'fling') afx = { streak: 0.55, angle: 0.0 };
  if (W.shName === 'beam') afx = { focus: 0.35 * smooth(T.beamOn, T.beamOn + 0.3, t), cx: 0.5, cy: 0.35 };
  if (W.shName === 'grab' && t > T.hurl - 0.2) afx = { focus: 0.5, cx: 0.5, cy: 0.45 };
  if (W.shName === 'hurl') { const hn = [T.h1, T.h2, T.h3].find((x) => t >= x && t < x + 0.12); afx = hn ? { focus: 0.7, cx: 0.5, cy: 0.45 } : { streak: 0.5, angle: 0.2 };
    [T.h1, T.h2, T.h3].forEach((x, i) => shock(x + 0.02, W.panelHit[i], 0.035, 0.35)); flash = [T.h1, T.h2, T.h3].some((x) => t >= x && t < x + 2 / 60) ? 0.25 : 0; }
  if (W.shName === 'angry') afx = { focus: t > T.fck - 0.1 ? 0.5 : 0.2, cx: 0.5, cy: 0.45 };
  if (W.shName === 'wheel' && t > T.yk) afx = { streak: 0.6, angle: 1.2 };
  if (W.shName === 'crash') { if (t < T.hitM) afx = { streak: 0.5, angle: 0.8 }; else afx = { focus: 0.6 * Math.exp(-(t - T.hitM) * 2), cx: 0.35, cy: 0.5 }; shock(T.hitM + 0.03, Lm(WRECK.x, 0.5, WRECK.z), 0.06, 0.6); flash = t >= T.hitM && t < T.hitM + 0.07 ? 0.4 : 0; }
  if (W.shName === 'crater' && t > T.aim) afx = { focus: 0.4, cx: 0.6, cy: 0.45 };
  if (W.shName === 'blast') { const at = W.youMoon.clone().add(M(0, 1.0, 0)); if (imp(T.boom, 2)) afx = { impact: 1, cx: 0.5, cy: 0.5 }; else if (imp(T.boom + 2 / 60, 1)) afx = { impact: 2, cx: 0.5, cy: 0.5 }; else if (t > T.boom) afx = { focus: 0.6 * Math.exp(-(t - T.boom) * 1.5), cx: 0.5, cy: 0.5 }; else if (t > T.fire) afx = { focus: 0.5, cx: 0.4, cy: 0.5 };
    shock(T.boom + 0.05, at, 0.08, 0.7); flash = t >= T.boom + 3 / 60 && t < T.boom + 0.12 ? 0.5 : 0; }
  if (W.shName === 'orbit') afx = { streak: 0.5, angle: 1.4 };
  W.boomL.intensity = W.set === 'moon' && t > T.boom ? qn('boomL', 40) * Math.exp(-(t - T.boom) * 1.6) : W.set === 'moon' && t > T.hitM ? qn('crashL', 25) * Math.exp(-(t - T.hitM) * 1.6) : 0;
  W.boomL.position.copy(W.set === 'moon' && t > T.boom ? W.youMoon.clone().add(M(0, 1.5, 0)) : Lm(WRECK.x, 2, WRECK.z));
  W.beamL.intensity = W.set === 'arctic' && t > T.beamOn ? qn('beamL', 30) : W.set === 'ship' && t < T.grab + 0.4 ? qn('hatchL', 14) * (1 - smooth(T.grab, T.grab + 0.4, t)) : 0;
  W.beamL.position.copy(W.set === 'arctic' ? W.restA.clone().add(M(0, 3, 0)) : Ls(0, 0.6, 0));
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#fff2e0', shadowSpan: W.set === 'moon' ? 40 : W.set === 'arctic' ? 40 : 12, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'nervous', 'scream', 'grin', 'sad', 'angry', 'fury', 'blink']);
  const PFS = ['rocket-launcher-032299', 'medicine-cabinet-a9f13d', 'wall-first-aid-box-95c087', 'field-console-a92adc', 'faculty-office-desk-a6575a'];
  await loadPF(PFS);
  await loadVillagers(VILL);
  const gl = new GLTFLoader();
  const [earthGl, moonGl, bearGl] = await Promise.all([gl.loadAsync('/web/assets/models/sf775_earth/model.glb'), gl.loadAsync('/web/assets/models/sf774_moon/model.glb'), gl.loadAsync('/web/assets/polyfork/bear-base.glb')]);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#f0c8a0'); W.nurse = mk(AV.nurse, true, '#f2cfae');
  U.skinGlow = 0.1;
  W.yuji = mk(AV.yuji, false); W.g1 = mk(AV.g1, false); W.g2 = mk(AV.g2, false);
  // the Martian guards: green heads (skin and hair), the rest of the avatar as their uniform
  for (const g of [W.g1, W.g2]) { g.head.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color('#7dff6a')); o.material.emissive = new THREE.Color('#1a5a10'); o.material.emissiveIntensity = 0.35; } });
    g.arms.forEach((a) => a.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color('#9dff8a')); } })); }
  W.cast = [W.you, W.nurse, W.yuji, W.g1, W.g2];
  for (const c of W.cast) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  W.props = []; W.lightsBy = {};
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 30 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; } scene.add(l, l.target); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.lightsBy[k].push([l, I]); return l; };
  W.rimP = new THREE.DirectionalLight(RIM.pink, 0); W.rimC = new THREE.DirectionalLight(RIM.cyan, 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  const plane = (k, mat, w, d, x, y, z, rx = -Math.PI / 2) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.x = rx; p.position.copy(at(k, x, y, z)); p.receiveShadow = true; W.sets[k].add(p); return p; };
  const box = (k, mat, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(at(k, x, y, z)); b.castShadow = true; b.receiveShadow = true; W.sets[k].add(b); return b; };
  const tex = (w, h, draw, rep) => { const t2 = T7.canvasTex(w, h, draw); if (rep) { t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.repeat.set(...rep); } return t2; };
  const sign = (k, txt, sub, w, h, x, y, z, ry = 0, bg = '#1d8a5a') => { const tx = T7.canvasTex(512, 256, (c, W2, H2) => { c.fillStyle = bg; c.fillRect(0, 0, W2, H2); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 96px ITTInter, Arial'; c.fillText(txt, W2 / 2, 120); c.font = '700 44px ITTInter, Arial'; c.fillText(sub, W2 / 2, 200); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 })); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; W.sets[k].add(p); return p; };
  // ---- the CLINIC: 6.2 x 5 m (x -3..3.2, z -2.5..2.5), the freezer wall at the back right, the couch back left, waiting chairs on the right
  { const k = 'clinic'; setG(k);
    const fl = tex(256, 256, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#d8e6e2' : '#c4d6d2'; c.fillRect(i * 64, j * 64, 64, 64); } }, [6, 5]);
    plane(k, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.35 }), 6.2, 5, 0.1, 0, 0);
    const wm = new THREE.MeshStandardMaterial({ color: '#efe2c8', roughness: 0.9 }), stripe = new THREE.MeshStandardMaterial({ color: '#5fb8a8', roughness: 0.8 });
    box(k, wm, 3.0, 2.8, 0.1, -1.5, 1.4, -2.55); box(k, wm, 0.1, 2.8, 5, -3.0, 1.4, 0); box(k, wm, 0.1, 2.8, 5, 3.2, 1.4, 0); box(k, wm, 6.2, 2.8, 0.1, 0.1, 1.4, 2.55);
    box(k, new THREE.MeshStandardMaterial({ color: '#e8dcc6', roughness: 0.9 }), 6.2, 0.1, 5, 0.1, 2.85, 0);
    box(k, stripe, 3.0, 0.12, 0.02, -1.5, 1.0, -2.49); box(k, stripe, 0.02, 0.12, 5, -2.94, 1.0, 0); box(k, stripe, 0.02, 0.12, 5, 3.14, 1.0, 0);
    const fw = N.freezerWall(3.2, 2.8); fw.position.copy(at(k, 1.6, 0, -2.5)); W.sets[k].add(fw); W.door = fw.userData.door;
    // the couch: a padded top with a paper roll, a steel frame
    { const g = new THREE.Group(); g.position.copy(at(k, COUCH.x, 0, COUCH.z)); W.sets[k].add(g); const st = new THREE.MeshStandardMaterial({ color: '#c8d0d8', metalness: 0.7, roughness: 0.3 });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(COUCH.len * S, 0.12 * S, COUCH.dep * S), new THREE.MeshStandardMaterial({ color: '#2fa39a', roughness: 0.55 })); pad.position.y = (COUCH.top - 0.06) * S; g.add(pad);
      const ppr = new THREE.Mesh(new THREE.BoxGeometry(COUCH.len * 0.9 * S, 0.004 * S, COUCH.dep * 0.6 * S), new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 0.9 })); ppr.position.y = (COUCH.top + 0.002) * S; ppr.position.x = -0.05 * S; g.add(ppr);
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.5 * S, 0.1 * S, COUCH.dep * S), pad.material); head.position.set(-(COUCH.len / 2 - 0.25) * S, (COUCH.top + 0.08) * S, 0); head.rotation.z = -0.3; g.add(head);
      for (const x of [-0.9, 0.9]) for (const z of [-0.32, 0.32]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * S, 0.025 * S, (COUCH.top - 0.12) * S, 10), st); l.position.set(x * S, (COUCH.top - 0.12) / 2 * S, z * S); g.add(l); }
      g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
    pfAt('medicine-cabinet-a9f13d', k, -2.7, 1.2, -2.35, { ry: 0 });
    pfAt('wall-first-aid-box-95c087', k, -0.4, 1.4, -2.45, { ry: 0 });
    pfAt('faculty-office-desk-a6575a', k, -2.35, 0, 1.3, { ry: Math.PI / 2 });
    sign(k, 'NURSE', 'ice packs fix everything', 0.9, 0.45, -1.5, 2.15, -2.49);
    // eye chart and a poster on the left wall
    { const tx = T7.canvasTex(256, 384, (c, w, h) => { c.fillStyle = '#fbf8f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.textAlign = 'center'; [['E', 90], ['F P', 60], ['T O Z', 44], ['L P E D', 32], ['P E C F D', 24], ['E D F C Z P', 18]].forEach(([s2, px], i) => { c.font = `900 ${px}px Arial`; c.fillText(s2, w / 2, 90 + i * 52); }); });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5 * S, 0.75 * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8 })); p.position.copy(at(k, -2.94, 1.6, 0.4)); p.rotation.y = Math.PI / 2; W.sets[k].add(p); }
    // the waiting chairs (right wall, facing -x): Punchy, Kiki, Yuji
    W.chairs = [[2.75, -0.85], [2.75, -0.15], [2.75, 0.55]].map(([x, z]) => { const ch = B.chair(); ch.position.copy(at(k, x, 0, z)); ch.rotation.y = Math.PI / 2; W.sets[k].add(ch); return { p: at(k, x - 0.06, 0, z), yaw: -Math.PI / 2 }; });
    spot(k, WK, [0.8, 2.45, 2.2], [-0.8, 0.6, -0.9], qn('ckey', 170), { angle: 1.05 });
    point(k, WF, [0.5, 2.6, 0.5], qn('cfill', 3.5), 7);
    point(k, '#bfe8ff', [DOOR.x, 1.2, DOOR.z - 0.5], qn('frz', 6), 3);
  }
  // ---- the ARCTIC: a glacier (snow plane, blue ice slabs and spikes), cliffs and bergs far off, a dark sea, the freezer door alone on the ice
  { const k = 'arctic'; setG(k);
    const snowT = tex(256, 256, (c, w, h) => { c.fillStyle = '#e4ecf2'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { c.fillStyle = i % 4 ? 'rgba(150,180,215,0.12)' : 'rgba(255,255,255,0.5)'; c.fillRect(hash(i) * w, hash(i + 3) * h, 2, 2); } }, [40, 40]);
    plane(k, new THREE.MeshStandardMaterial({ map: snowT, roughness: 0.55, color: '#f0f4f8' }), 220, 220, -40, 0, 0);
    // glassy blue ice slabs along your skid
    for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.CircleGeometry((1.5 + 1.5 * hash(i)) * S, 7), new THREE.MeshStandardMaterial({ color: '#9fd8f4', roughness: 0.08, metalness: 0.15 })); p.rotation.x = -Math.PI / 2; p.scale.set(1.8, 1, 1); p.position.copy(at(k, -3 - i * 2.4, 0.006 + 0.001 * i, 0.4 * (hash(i + 1) - 0.5) * 6)); p.receiveShadow = true; W.sets[k].add(p); }
    for (let i = 0; i < 26; i++) { const x = -40 + 70 * hash(i + 11), z = -8 - 25 * hash(i + 12); const sh = N.iceShard(1.2 + 3 * hash(i + 13), i); sh.position.copy(at(k, x, 0, z)); sh.rotation.set((hash(i) - 0.5) * 0.3, hash(i + 1) * 6, (hash(i + 2) - 0.5) * 0.3); W.sets[k].add(sh); }
    for (let i = 0; i < 10; i++) { const sh = N.iceShard(0.7 + 1.2 * hash(i + 23), i + 40); sh.position.copy(at(k, -6 - 22 * hash(i + 24), 0, 3 + 6 * hash(i + 25))); W.sets[k].add(sh); }
    const cliffM = new THREE.MeshStandardMaterial({ color: '#cfe6f6', roughness: 0.3, flatShading: true, emissive: '#2a6aa0', emissiveIntensity: 0.08 });
    for (let i = 0; i < 9; i++) { const g = new THREE.Mesh(new THREE.DodecahedronGeometry((10 + 8 * hash(i)) * S, 0), cliffM); g.scale.set(1.6, 0.7 + 0.5 * hash(i + 1), 1); g.position.copy(at(k, -90 + i * 24, 2, -70 - 20 * hash(i + 2))); W.sets[k].add(g); }
    const sea = plane(k, new THREE.MeshStandardMaterial({ color: '#1d4f86', roughness: 0.15, metalness: 0.2 }), 900, 400, 0, -0.5, -260); void sea;
    const fz = N.freezerWall(1.5, 2.4); fz.position.copy(at(k, YOU0.x - 0.3, 0, YOU0.z - 1.9)); fz.rotation.y = 0.3; W.sets[k].add(fz); fz.userData.door.rotation.y = -1.0;
    spot(k, '#ffcf94', [8, 14, 12], [-4, 0, -1], qn('akey', 120), { angle: 0.9, dist: 50 });
  }
  W.bear = prop(new THREE.Group()); W.bearPiv = new THREE.Group(); W.bear.add(W.bearPiv);
  { const bm = bearGl.scene; bm.scale.setScalar(S * qn('bears', 1.75)); bm.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } }); bm.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(bm); const hind = bb.min.z;
    bm.traverse((o) => { if (o.isMesh) { const cols = Array.isArray(o.material) ? o.material : [o.material]; o.material = cols.map((mt) => { const m2 = mt.clone(); const hsl = {}; m2.color.getHSL(hsl); m2.color.setHSL(0.11, 0.18, hsl.l < 0.06 ? 0.06 : clamp(0.78 + hsl.l * 0.4, 0.78, 0.92)); m2.map = null; m2.vertexColors = false; m2.roughness = 0.85; m2.needsUpdate = true; return m2; }); if (o.material.length === 1) o.material = o.material[0]; } });
    W.bearPiv.position.z = hind; bm.position.z = -hind; W.bearPiv.add(bm); console.warn('bear box ' + JSON.stringify(bb.min.toArray().concat(bb.max.toArray()).map((x) => +(x / S).toFixed(2)))); }
  // ---- the SHIP: a round room (r 7 m), a domed ceiling, the floor hatch, three control panels round the back wall, the wheel and the window at the front
  { const k = 'ship'; setG(k);
    const flT = tex(512, 512, (c, w, h) => { c.fillStyle = '#5a6270'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(30,34,42,0.8)'; c.lineWidth = 4; for (let r = 40; r < 260; r += 44) { c.beginPath(); c.arc(256, 256, r, 0, 6.283); c.stroke(); } for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(256, 256); c.lineTo(256 + 260 * Math.cos(i * 0.5236), 256 + 260 * Math.sin(i * 0.5236)); c.stroke(); } c.strokeStyle = 'rgba(90,255,160,0.85)'; c.lineWidth = 3; c.beginPath(); c.arc(256, 256, 218, 0, 6.283); c.stroke(); });
    const flr = new THREE.Mesh(new THREE.CircleGeometry(7 * S, 64), new THREE.MeshStandardMaterial({ map: flT, roughness: 0.35, metalness: 0.55 })); flr.rotation.x = -Math.PI / 2; flr.position.copy(at(k, 0, 0, 0)); flr.receiveShadow = true; W.sets[k].add(flr);
    const wallM = new THREE.MeshStandardMaterial({ color: '#8a94a4', metalness: 0.6, roughness: 0.35, side: THREE.BackSide });
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(7 * S, 7 * S, 3.6 * S, 64, 1, true, Math.PI * 0.18, Math.PI * 1.64), wallM); wall.position.copy(at(k, 0, 1.8, 0)); wall.receiveShadow = true; W.sets[k].add(wall);   // a gap at +z: the window
    const dome = new THREE.Mesh(new THREE.SphereGeometry(7 * S, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#9aa4b4', emissive: '#3a3a44', metalness: 0.2, roughness: 0.6, side: THREE.BackSide })); dome.scale.y = 0.55; dome.position.copy(at(k, 0, 3.6, 0)); W.sets[k].add(dome);
    // the window: frame round the gap, glass, and outside a big Earth over the stars
    const wa = Math.PI * 0.36; for (const s2 of [-1, 1]) { const x = Math.sin(s2 * wa / 2) * 7, z = Math.cos(s2 * wa / 2) * 7; box(k, new THREE.MeshStandardMaterial({ color: '#3a424e', metalness: 0.7, roughness: 0.3 }), 0.35, 3.6, 0.35, x, 1.8, z); }
    box(k, new THREE.MeshStandardMaterial({ color: '#3a424e', metalness: 0.7, roughness: 0.3 }), 4.4, 0.4, 0.4, 0, 3.4, 6.75); box(k, new THREE.MeshStandardMaterial({ color: '#3a424e', metalness: 0.7, roughness: 0.3 }), 4.4, 0.7, 0.4, 0, 0.35, 6.75);
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(4.2 * S, 2.6 * S), new THREE.MeshStandardMaterial({ color: '#9ff0ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.3 })); glass.position.copy(at(k, 0, 1.95, 6.7)); glass.rotation.y = Math.PI; W.sets[k].add(glass);
    const e1 = earthGl.scene.clone(true); { const bb = new THREE.Box3().setFromObject(e1), r = bb.getSize(v3()).x / 2; e1.scale.setScalar(26 * S / r); e1.position.copy(at(k, -18, 14, 120)); } W.sets[k].add(e1);
    // ribs and lights round the wall
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; if (Math.cos(a) > 0.82) continue; const x = Math.sin(a) * 6.85, z = Math.cos(a) * 6.85; const r2 = box(k, new THREE.MeshStandardMaterial({ color: '#4a5260', metalness: 0.7, roughness: 0.3 }), 0.25, 3.6, 0.3, x, 1.8, z); r2.rotation.y = a;
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.06 * S, 2.6 * S, 0.02 * S), new THREE.MeshBasicMaterial({ color: i % 2 ? '#5dffa0' : '#ff6ad8', toneMapped: false })); st.position.copy(at(k, Math.sin(a) * 6.68, 1.9, Math.cos(a) * 6.68)); st.rotation.y = a; W.sets[k].add(st); }
    // portholes with stars
    const starT = tex(128, 128, (c, w, h) => { c.fillStyle = '#04050c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { c.fillStyle = `rgba(255,255,255,${0.4 + 0.6 * hash(i)})`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 1 + (i % 7 === 0), 1 + (i % 7 === 0)); } });
    for (const a of [-2.3, -1.2, 1.2, 2.3, 3.14]) { const p = new THREE.Mesh(new THREE.CircleGeometry(0.45 * S, 32), new THREE.MeshBasicMaterial({ map: starT, toneMapped: false })); p.position.copy(at(k, Math.sin(a) * 6.62, 2.6, Math.cos(a) * 6.62)); p.rotation.y = a + Math.PI; W.sets[k].add(p);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.47 * S, 0.06 * S, 8, 32), new THREE.MeshStandardMaterial({ color: '#c0c8d2', metalness: 0.9, roughness: 0.25 })); rim.position.copy(p.position); rim.rotation.y = a + Math.PI; W.sets[k].add(rim); }
    // the hatch (a glowing ring) and its beam
    const hr = new THREE.Mesh(new THREE.RingGeometry(0.9 * S, 1.05 * S, 48), new THREE.MeshBasicMaterial({ color: '#5dffa0', toneMapped: false })); hr.rotation.x = -Math.PI / 2; hr.position.copy(at(k, 0, 0.008, 0)); W.sets[k].add(hr);
    const hd = new THREE.Mesh(new THREE.CircleGeometry(0.9 * S, 48), new THREE.MeshBasicMaterial({ color: '#0c3a22' })); hd.rotation.x = -Math.PI / 2; hd.position.copy(at(k, 0, 0.006, 0)); W.sets[k].add(hd);
    W.hatchBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.9 * S, 0.9 * S, 3.4 * S, 40, 1, true), new THREE.MeshBasicMaterial({ color: '#6dff9a', transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); W.hatchBeam.position.copy(at(k, 0, 1.7, 0)); W.sets[k].add(W.hatchBeam);
    // the three control panels: a console body and a slanted screen facing the room's centre
    W.screens = []; W.panelHit = []; W.panelN = [];
    PAN.forEach((p, i) => { const g = new THREE.Group(); g.position.copy(at(k, p.x, 0, p.z)); g.rotation.y = Math.atan2(-p.x, -p.z); W.sets[k].add(g);
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.4 * S, 1.0 * S, 0.7 * S), new THREE.MeshStandardMaterial({ color: '#4a5462', metalness: 0.6, roughness: 0.35 })); body.position.y = 0.5 * S; body.castShadow = body.receiveShadow = true; g.add(body);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.4 * S, 0.08 * S, 0.8 * S), new THREE.MeshStandardMaterial({ color: '#2e343e', metalness: 0.6, roughness: 0.35 })); top.position.set(0, 1.04 * S, 0.02 * S); top.rotation.x = 0.5; g.add(top);
      for (let j = 0; j < 8; j++) { const bt = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * S, 0.03 * S, 0.02 * S, 12), new THREE.MeshBasicMaterial({ color: ['#ff4fd8', '#ffe14a', '#5dffa0', '#4fc8ff'][j % 4], toneMapped: false })); bt.position.set((-0.55 + j * 0.157) * S, 0.84 * S, 0.37 * S); g.add(bt); }
      const sc = N.screen(1.2, 0.6, i + 1); sc.position.set(0, 1.08 * S, 0.075 * S); sc.rotation.x = -Math.PI / 2 + 0.5 + Math.PI / 2 - 0.5 - 0.5; g.add(sc); sc.rotation.set(-1.07, 0, 0); sc.position.set(0, 1.09 * S, 0.06 * S); sc.translateZ(0.046 * S); W.screens.push(sc);
      g.updateMatrixWorld(true); W.panelHit.push(sc.getWorldPosition(v3())); W.panelN.push(v3(0, 0, 1).applyQuaternion(sc.getWorldQuaternion(new THREE.Quaternion())).normalize());
      pfAt('field-console-a92adc', k, p.x * 1.08 + (i - 1) * 0.0, 0, p.z * 1.08, { ry: Math.atan2(-p.x, -p.z) }).visible = i === 1; });
    // the wheel console at the front
    W.wheel = N.shipWheel(); W.wheel.position.copy(at(k, WHEEL.x, 0, WHEEL.z)); W.wheel.rotation.y = Math.PI; W.sets[k].add(W.wheel);
    spot(k, WK, [-2.5, 3.6, 3.0], [0, 0.6, -1.5], qn('skey', 300), { angle: 1.1, dist: 20 });
    point(k, '#5dffa0', [0, 1.0, -4.5], qn('sgreen', 7), 8); point(k, '#ff6ad8', [3.5, 2.6, 2.5], qn('spink', 5), 8); point(k, WF, [0, 3.2, 0], qn('sfill', 9), 11); point(k, WK, [0, 5.4, 0.5], qn('sdome', 12), 12);
    W.alarm = new THREE.PointLight('#ff2a2a', 0, 14 * S, 1.6); W.alarm.position.copy(at(k, 0, 3.0, 2.5)); scene.add(W.alarm);
  }
  W.ants = [N.antennae(), N.antennae()].map((a) => prop(a));
  // the saucer (the arctic's and the Moon's)
  W.saucer = prop(N.saucer(4));
  // ---- the MOON: grey regolith, craters, rocks, Earth up in the black sky; the nurse's crater (a raised rim she hides behind)
  { const k = 'moon'; setG(k);
    const regT = tex(512, 512, (c, w, h) => { c.fillStyle = '#9a958c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'; c.fillRect(hash(i) * w, hash(i + 7) * h, 2, 2); } for (let i = 0; i < 40; i++) { const x = hash(i + 3) * w, y = hash(i + 5) * h, r = 6 + 22 * hash(i); c.strokeStyle = 'rgba(60,56,50,0.35)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.stroke(); } }, [30, 30]);
    plane(k, new THREE.MeshStandardMaterial({ map: regT, roughness: 0.95 }), 500, 500, 0, 0, 0);
    for (let i = 0; i < 22; i++) { const cr = N.crater(1 + 3 * hash(i + 41)); cr.position.copy(at(k, -60 + 120 * hash(i + 42), 0, -10 - 70 * hash(i + 43))); W.sets[k].add(cr); }
    for (let i = 0; i < 30; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry((0.15 + 0.5 * hash(i + 51)) * S, 0), new THREE.MeshStandardMaterial({ color: '#7e7a72', roughness: 1, flatShading: true })); r.position.copy(at(k, -20 + 40 * hash(i + 52), 0.05, -14 + 22 * hash(i + 53))); if (Math.hypot(r.position.x / S - ORG.moon[0] - CRATER.x, r.position.z / S - CRATER.z) < 3.2 || Math.hypot(r.position.x / S - ORG.moon[0] - WRECK.x, r.position.z / S - WRECK.z) < 4.5 || r.position.z / S > -2.5) continue; r.castShadow = r.receiveShadow = true; W.sets[k].add(r); }
    // the nurse's crater: a lathe with a raised rim (1.1 m), hollow inside
    { const pts = [[2.9, 0], [2.3, 0.35], [1.75, 0.95], [1.5, 1.12], [1.28, 0.98], [1.05, 0.45], [0.85, 0.06], [0.0, 0.06]].map(([r, y]) => new THREE.Vector2(r * S, y * S));
      const cm = new THREE.Mesh(new THREE.LatheGeometry(pts.reverse(), 48), new THREE.MeshStandardMaterial({ color: '#8e8981', roughness: 0.95, side: THREE.DoubleSide })); cm.position.copy(at(k, CRATER.x, 0, CRATER.z)); cm.castShadow = cm.receiveShadow = true; W.sets[k].add(cm); }
    const e2 = earthGl.scene.clone(true); { const bb = new THREE.Box3().setFromObject(e2), r = bb.getSize(v3()).x / 2; e2.scale.setScalar(qn('earthR', 34) * S / r); e2.position.copy(at(k, -60, 95, -260)); e2.traverse((o) => { if (o.isMesh) o.castShadow = false; }); } W.sets[k].add(e2);
    void moonGl;
    // a starfield dome (points) so the black sky reads as space
    { const n = 2500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u2 = hash(i + 1), v2 = hash(i + 2) * 0.9 + 0.05, th = u2 * 6.283, ph = Math.acos(1 - v2); const R = 2000; pos[i * 3] = Math.sin(ph) * Math.cos(th) * R; pos[i * 3 + 1] = Math.cos(ph) * R; pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * R; }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts2 = new THREE.Points(gg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, toneMapped: false, fog: false })); pts2.position.copy(at(k, 0, 0, 0)); W.sets[k].add(pts2); W.starsM = pts2; }
    spot(k, '#ffd2a0', [10, 16, 12], [-1, 0, -1], qn('mkey', 140), { angle: 0.9, dist: 60 });
  }
  W.youMoon = Lm(-1.4, 0, 0.9);
  W.restA = null;
  // ---- props
  W.pack = prop(N.icePack()); W.pack2 = prop(N.icePack()); W.pack3 = prop(N.icePack()); [W.pack, W.pack2, W.pack3].forEach((o) => o.scale.setScalar(1.6));
  W.packsV = [prop(N.icePack()), prop(N.icePack())]; W.packsV.forEach((o) => o.scale.setScalar(1.5));
  W.cap = prop(N.nurseCap()); W.band = prop(N.bandAid());
  W.bazooka = prop(new THREE.Group()); { const b = pf('rocket-launcher-032299', { s: qn('bzs', 1.0) }); const bb = new THREE.Box3().setFromObject(b); b.position.sub(bb.getCenter(v3())); if (qn('bzflip', 0)) b.rotation.y = Math.PI; W.bazooka.add(b); W.bzLen = bb.getSize(v3()).z; }
  W.muzzle = () => { W.bazooka.updateMatrixWorld(true); return W.bazooka.localToWorld(v3(0, 0, W.bzLen * 0.5 + 0.05 * S)); };
  W.rocket = prop(N.rocket());
  W.boomL = new THREE.PointLight('#ff8a2a', 0, 40 * S, 1.6); scene.add(W.boomL);
  W.beamL = new THREE.PointLight('#6dff9a', 0, 14 * S, 1.6); scene.add(W.beamL);
  // ---- villagers: two patients and the saucer's pilot
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * avH }); scene.add(v.root); v.root.visible = false; return v; });
  W.wait = [W.vill[0], W.vill[1]]; W.pilot = W.vill[2];
  // the seated root heights for the jointed cast: sit on a top at h (m) with the thighs level
  { const c = W.you; rs(c); c.root.scale.setScalar(LSC); c.root.position.set(0, 0, 0); sitPose(c, 1, 1); c.root.updateMatrixWorld(true); const thighBottom = c.legs[0].getWorldPosition(v3()).y - 0.08 * S; W.seatRoot = (h) => h * S - thighBottom;
    rs(c); c.root.scale.setScalar(LSC); sitPose(c, 1, 0.25); c.root.updateMatrixWorld(true); const bb = new THREE.Box3(); c.root.traverse((o) => { if (o.isMesh) bb.expandByObject(o); }); W.floorSitY = -bb.min.y + 0.005 * S; }
  // ---- the arctic fling and the ship throw
  simFling(); W.fly = flyAt; W.restA = La(W.restPosA.x, 0, W.restPosA.z); W.iceHits = W.iceHits.filter((h) => h.t < W.restAt); W.iceHits.forEach((h, i) => { T['ice' + i] = h.t; }); T.restA = W.restAt;
  { const toward = (i) => { const hp = W.panelHit[i], nrm = W.panelN[i]; const p = hp.clone().addScaledVector(nrm, 0.85 * S); return { p, yaw: yawTo(p, hp), pitch: 1.35 + 2 * Math.PI * (i + 1) }; };
    const h1 = toward(0), h2 = toward(1), h3 = toward(2);
    const fl = Ls(1.2, 0.36, -3.9); const rest = Ls(0.8, 0.36, -3.1);
    W.hops = [{ t: T.rel, p: Ls(0.2, 1.6, 0.4), yaw: Math.PI + 1.2, pitch: 0.4 }, { ...h1, t: T.h1, arc: 3.6 * S }, { ...h2, t: T.h2, arc: 0.9 * S }, { ...h3, t: T.h3, arc: 1.0 * S }, { t: T.land, p: fl, yaw: yawTo(h3.p, fl), pitch: Math.PI / 2 + 2 * Math.PI * 4, arc: 0.7 * S, slide: rest.clone().sub(fl) }];
    W.restS = rest; W.restYaw = yawTo(rest, Ls(0.3, 0, 4.0)); }
  W.thrown = thrownAt; W.launch = launchAt;
  // ---- effects
  W.sparks = TB.sparks(scene, 400); W.dust = TB.dustSprites(scene, 260); W.debris = TB.debris(scene, 500);
  W.fire = B.fireSprites(scene, 420); W.smoke = B.smokeSprites(scene, 200);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  // compile every set up front (no white / half-built frame at a cut)
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; }); W.props.forEach((o) => { o.visible = true; }); W.vill.forEach((v) => { v.root.visible = true; }); W.cast.forEach((c) => { c.root.visible = true; });
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep855 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, x]) => typeof x === 'number').map(([k, x]) => [k, +(+x).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  console.warn(`fling rest ${W.restAt.toFixed(2)} @ ${(W.restPosA.x).toFixed(2)},${W.restPosA.z.toFixed(2)} hits ${W.iceHits.map((h) => h.t.toFixed(2)).join(',')}`);
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, 1.0, T);
}
