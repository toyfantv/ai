// ep849 INV-049 "The Middle School Locker" (video-farm stories/oddtilt-originals/INV-049_middle_school_locker.md: the user's school
// hook shorts INV-048..052), ~28.7 s, 9:16, narrated by Brady J (tools/ep849/narr.py), verbatim script.
// You (the tech trend boy) yank locker 214: green stink curls out of the vents, it won't open. The dial: right to 30, left past
// 0, a breath, CLUNK (jammed). You kick it; the latch snaps back and the door bats you down the corridor: a cartwheeling ragdoll
// across B hall and C hall (anime kids and villagers duck) into the janitor's mop bucket, which rolls on into the end wall.
// [angry] You shout from the bucket in a mop wig; then jumper cables from a car battery to the hinge (sparks), an airbag
// module (FRONT TOWARD ENEMY) taped on the door. The key fob: beep. The locker charges (orange vents, fast beeps), the kid at
// the next locker leans in, BOOM (impact frame): the door flies off, a fireball, slow motion: the kid flies backwards across
// the corridor and through the cinderblock wall (impact frame) into the classroom, landing between the desks. The end: smoke,
// locker 214 finally open, You on the floor; through the hole the kid gives a shaky thumbs-up.
// One set in metres (S = 3.4 units a metre): the corridor (x -1.75..1.75, z -8..18) with two cross halls (B at z 5..7, C at
// z 10..12), the classroom behind the right wall (x 1.94..8). Props in engine/locker849.js; the corridor from ep774's.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadVillagers, makeVillager, blinkEyes } from '../engine/acnh.js';
import { fireball } from '../engine/inventcar.js';
import * as T7 from '../engine/toaster769.js';
import * as SC from '../engine/school771.js';
import * as X from '../engine/unh770.js';
import * as B from '../engine/toast847.js';
import * as LK from '../engine/locker849.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep849';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: Q.get('youav') || 'farm_trend_street_boy', kid: Q.get('kidav') || 'farm_trend_soft_boy', gojo: 'farm_gojo', yuji: 'farm_yuji', luffy: 'farm_luffy' };
const LSC = qn('lsc', 1.0);       // middle schoolers: a farm avatar ~1.55 m
const VILL = ['kiki', 'punchy', 'rosie', 'bob'];

// ---- light
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#f6f4ee', hemiGround: '#6a6458' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const HALL = { ...BASE, sunDir: v3(-0.35, 0.75, -0.55), sunI: qn('hsun', 0.9), hemiI: qn('hhem', 0.65), amb: 0.06, envI: 0.45, bounce: 0.35, exposure: qn('hx', 1.0) };
// ---- WARM (default since 2026-12-04, the user: "too bright, can you try using a warm light?"; ?warm=0 = the first final 459's
// light): a ~3200 K amber key, cooler dimmer fills / sky (exposure kept at 1.0: mean luma ~118 like ep850), cream surfaces instead of white. Rims and grade unchanged.
const WARM = qn('warm', 1);
if (WARM) Object.assign(HALL, P({ sunColor: '#ffd29e', hemiSky: '#c4d2ec', hemiGround: '#5e5244' }), { sunI: qn('hsun', 0.8), hemiI: qn('hhem', 0.5), amb: 0.05, envI: 0.38, bounce: 0.3, exposure: qn('hx', 1.0) });
const KEY = WARM ? '#ffc98c' : '#fff3e2', FILL = WARM ? '#d4dcf4' : '#fff1dc', FILLK = WARM ? 0.7 : 1;
const CREAM = (o, hex = '#ece0c6') => { if (WARM) o.traverse((m) => { if (!m.isMesh) return; for (const mt of [].concat(m.material)) { if (!mt || !mt.color || mt.userData.warm) continue; const c = mt.color; if (c.r + c.g + c.b > 2.4) { c.multiply(new THREE.Color(hex)); mt.userData.warm = 1; } } }); return o; };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the set (metres)
const L = (x, y, z) => M(x, y, z);
const XL = -1.75, XR = 1.75, DEPTH = 0.45, FRONT = XL + DEPTH;   // the left wall, the hero locker's front (x -1.3)
const YOU0 = v3(-0.86, 0, 0.02);    // You at the locker (metres)
const KID0 = v3(-0.86, 0, -0.78);   // the kid at the next locker
const BUCK0 = v3(-0.15, 0, 14.6);   // the mop bucket where You lands; it rolls on along +z
const BUCK1 = v3(-0.05, 0, qn('bz1', 16.95));
const HOLE = [-1.35, -0.15, 0.4, 1.65];   // the wall's breakout patch: z0, z1, y0, y1 (metres)
const WALLX = XR + 0.095;           // the cinderblock wall's centre line (x)
const BAT = v3(-1.1, 0, 0.66);      // the battery on the floor by the hinge

// ---- helpers (ep847's)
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
function stand(c, p, yaw = 0, sc = LSC) { c.root.visible = true; rs(c); c.root.position.copy(p.isVector3 && p.y > 0.5 * S ? p : p); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); armsDown(c); c.root.updateMatrixWorld(true); }
const at = (p) => L(p.x, p.y, p.z);
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S / c.root.scale.x, y * S / c.root.scale.x, z * S / c.root.scale.x)); };
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = Math.atan2(Math.sin(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z)), Math.cos(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z))); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.15 * S, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function sitPose(c, k = 1, shin = 1, thigh = 1.5) { c.legs.forEach((l) => { l.rotation.x = -thigh * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k * shin; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
function armsUp(c, k = 1) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0, 0, c.sx[s] * 2.6 * k); c.elbow[s].rotation.x = -0.3 * k; } }
function walkPose(c, ph, a = 1) {
  c.legs[0].rotation.x = 0.5 * a * Math.sin(ph); c.legs[1].rotation.x = -0.5 * a * Math.sin(ph);
  c.knee[0].rotation.x = 0.55 * a * Math.max(0, Math.sin(ph - 1.3)); c.knee[1].rotation.x = 0.55 * a * Math.max(0, -Math.sin(ph - 1.3));
  c.arms.forEach((ar, i) => { ar.quaternion.identity(); ar.rotation.set((i ? 1 : -1) * 0.42 * a * Math.sin(ph), 0, c.sx[i] * 0.06); });
  c.elbow.forEach((e) => e.rotation.set(-0.25 * a - 0.1, 0, 0));
  c.hips.position.y = c.hipY + 0.05 * a * Math.abs(Math.cos(ph));
}
function hold(o, c, side, off = v3(0, 0, 0), q = null) { const h = handOf(c, side); o.visible = true; o.position.copy(h).add(off); if (q) o.quaternion.copy(q); return h; }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
// a spline through keys [t, value]
function keys(ks, t) { if (t <= ks[0][0]) return ks[0][1]; for (let i = 0; i < ks.length - 1; i++) { const [a, va] = ks[i], [b, vb] = ks[i + 1]; if (t <= b) { const u = (t - a) / (b - a); return lerp(va, vb, u); } } return ks[ks.length - 1][1]; }
function keysS(ks, t) { if (t <= ks[0][0]) return ks[0][1]; for (let i = 0; i < ks.length - 1; i++) { const [a, va] = ks[i], [b, vb] = ks[i + 1]; if (t <= b) { const u = (t - a) / (b - a); return lerp(va, vb, u * u * (3 - 2 * u)); } } return ks[ks.length - 1][1]; }
// the ragdoll: the hips at P (world), yaw, then pitch (local x) and roll (local z); limbs flail with the phase f
function ragdoll(c, P, yaw, pitch, roll, f, k = 1) {
  c.root.visible = true; rs(c); c.root.scale.setScalar(LSC); c.root.rotation.set(pitch, yaw, roll, 'YXZ'); c.root.updateMatrixWorld(true);
  const hip = c.hips.getWorldPosition(v3()).sub(c.root.position); c.root.position.copy(P).sub(hip); c.root.updateMatrixWorld(true);
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(k * (0.9 * Math.sin(f * 1.3 + s * 2.1) - 0.4), 0, c.sx[s] * k * (1.5 + 0.9 * Math.sin(f * 1.7 + s))); c.elbow[s].rotation.x = -k * (0.5 + 0.5 * Math.sin(f * 2.3 + s)); }
  c.legs[0].rotation.set(-k * (0.6 + 0.6 * Math.sin(f * 1.1)), 0, k * 0.35); c.legs[1].rotation.set(-k * (0.4 + 0.7 * Math.sin(f * 1.4 + 2)), 0, -k * 0.35);
  c.knee.forEach((n, i) => { n.rotation.x = k * (0.5 + 0.5 * Math.sin(f * 1.9 + i * 1.7)); });
  c.torso.rotation.x = k * 0.25 * Math.sin(f * 0.9); c.neck.rotation.x = -k * 0.3;
}

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (let j = 0; j < ws.length; j++) if (ws[j] === w && ++k === n) return c.start + j * 0.12; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    lockers: inLine(0, 'lockers'), smell: inLine(0, 'smell'), fear: inLine(0, 'fear'), never: inLine(0, 'never'), fck: inLine(0, 'f*cking'), open: inLine(0, 'open'),
    right: inLine(1, 'right'), thirty: inLine(1, 'thirty'), left: inLine(1, 'left'), zero: inLine(1, 'zero'), breathe: inLine(1, 'breathe'), wrong: inLine(1, 'wrong'), jams: inLine(1, 'jams'), shut: inLine(1, 'shut'),
    kick: inLine(2, 'kick'), door: inLine(2, 'the'), latch: inLine(2, 'latch'), snaps: inLine(2, 'snaps'), ragdolling: inLine(2, 'ragdolling'), two: inLine(2, 'two'), hallways: inLine(2, 'hallways'), rolling: inLine(2, 'rolling'), bucket: inLine(2, 'bucket'),
    screw: inLine(3, 'screw'), just: inLine(3, 'just'), hinge: inLine(3, 'hinge'), car: inLine(3, 'car'), battery: inLine(3, 'battery'), airbag: inLine(3, 'airbag'), igniter: inLine(3, 'igniter'),
    key: inLine(4, 'key'), fob: inLine(4, 'fob'), accidentally: inLine(4, 'accidentally'), locker: inLine(4, 'locker'), two14: inLine(4, 'two-fourteen'), claymore: inLine(4, 'claymore'), mine: inLine(4, 'mine'),
    blows: inLine(4, 'that'), kid: inLine(4, 'kid'), clean: inLine(4, 'clean'), cinder: inLine(4, 'cinderblock'), wall: inLine(4, 'wall'),
  });
  // the yanks, the dial, the jam
  T.yanks = [0.12, 0.62, 1.12, 1.62, T.never - 0.05, T.fck + 0.05]; T.slip = T.open + 0.02;
  T.d30 = T.thirty + 0.35; T.dl0 = T.left - 0.02; T.dl1 = T.zero + 0.28; T.inhale = T.breathe - 0.02; T.exhale = T.wrong + 0.05; T.clunk = T.jams + 0.02;
  // the kick, the snap, the flight, the bucket
  T.wind = T.kick - 0.05; T.kickHit = T.kick + 0.32; T.snapHit = T.snaps + 0.06;
  T.b1 = T.ragdolling + 0.3; T.b2 = T.hallways + 0.3; T.land = T.rolling - 0.08; T.roll1 = T.screw - 0.18;
  // the wiring
  T.clampR = T.just + 0.25; T.clampB = T.battery + 0.05; T.tape = T.airbag + 0.05; T.twist = T.igniter; T.back0 = T.igniter + 0.35; T.back1 = T.l4 - 0.15;
  // the fob, the charge, the blast (world time slows after it), the wall
  T.press = T.key + 0.12; T.boom = T.claymore + 0.02; T.slow0 = T.boom + 0.1; T.slow1 = T.clean + 0.04; T.SLOW = (0.37 - 0.1) / (T.slow1 - T.slow0);
  T.lean = T.two14 - 0.3;
}
// world time after the blast (slow motion from slow0 to slow1)
function TW(t) { if (t < T.slow0) return t; if (t < T.slow1) return T.slow0 + (t - T.slow0) * T.SLOW; return T.slow0 + (T.slow1 - T.slow0) * T.SLOW + (t - T.slow1); }

// ---- the ragdoll paths (metres; hips)
function youFlight(t) {   // the door bats You down the corridor: B hall, a floor bounce, C hall, the bucket
  const k = [[T.snapHit, 0], [T.snapHit + 0.62, 0.38], [T.b1, 0.62], [T.b1 + 0.6, 0.78], [T.b2, 0.9], [T.land, 1]];
  void k;
  const ts = [T.snapHit, T.snapHit + 0.68, T.b1, (T.b1 + T.b2) / 2, T.b2, T.land - 0.28, T.land];
  const px = [YOU0.x, -0.35, 0.25, 0.05, -0.25, BUCK0.x, BUCK0.x], pz = [0.05, 3.9, 7.4, 9.6, 12.4, 13.9, BUCK0.z], py = [0.95, qn('fly1', 1.85), 0.2, 1.4, 0.22, 1.15, W.seatY];
  const kx = ts.map((x, i) => [x, px[i]]), kz = ts.map((x, i) => [x, pz[i]]);
  // the height: arcs (parabolas) between the bounces
  let y; { let i = 0; while (i < ts.length - 2 && t > ts[i + 1]) i++; const u = clamp((t - ts[i]) / (ts[i + 1] - ts[i])); const ya = py[i], yb = py[i + 1];
    y = ya < yb ? lerp(ya, yb, 1 - (1 - u) * (1 - u)) : lerp(ya, yb, u * u); }
  const roll = keys([[T.snapHit, 0], [T.b1, 2.5 * Math.PI], [T.b2, 4.5 * Math.PI], [T.land, 6 * Math.PI]], t);
  const pitch = 0.35 * Math.sin((t - T.snapHit) * 7) - 0.35 * smooth(T.land - 0.3, T.land, t);
  const yaw = lerp(-Math.PI / 2, -Math.PI, smooth(T.land - 0.35, T.land, t));
  return { p: L(keys(kx, t), y, keysS(kz, t)), yaw, pitch, roll };
}
function kidFlight(w) {   // w = world seconds after the blast: backwards across the corridor, through the wall, onto the classroom floor
  const xs = [[0, KID0.x], [0.38, WALLX], [0.95, 4.45], [1.4, 5.15]], ys = [[0, 0.92], [0.18, 1.12], [0.38, 1.0], [0.95, 0.19], [1.4, 0.19]];
  const pitch = w < 0.38 ? -(3 * Math.PI / 2) * (w / 0.38) : w < 0.95 ? -(3 * Math.PI / 2) - (Math.PI) * ((w - 0.38) / 0.57) : -(5 * Math.PI / 2);
  return { p: L(keysS(xs.map(([a, b]) => [a, b]), w), keys(ys, w), KID0.z + 0.05 * Math.sin(w * 3)), yaw: -Math.PI / 2, pitch, roll: 0.15 * Math.sin(w * 5) * (w < 0.95 ? 1 : 0) };
}

// ---- shots: [name, start, camera(u, t)]
function shots() {
  const Sx = [];
  const add = (name, t0, cam) => Sx.push({ name, t0: () => t0(), t1: () => 0, f: cam });
  const lk = (x, y, z) => L(x, y, z);
  add('hook', () => 0, (u) => ({ pos: lk(qn('hkx', -1.08), qn('hky', 1.45), qn('hkz', 1.75) - 0.15 * u), look: lk(-0.85, 1.12, -0.35), fov: qn('hfov', 62) }));
  add('never', () => T.never - 0.04, (u) => ({ pos: lk(-1.12, 1.5, 1.05 - 0.08 * u), look: lk(-0.72, 1.32, -0.05), fov: 56 }));
  add('dial', () => T.l1 - 0.04, (u) => { const d = W.hero.dialAt(); return { pos: d.clone().add(M(qn('dcx', 0.3) - 0.03 * u, 0.1, qn('dcz', 0.4))), look: d.clone().add(M(0, 0.0, 0.03)), fov: qn('dfov', 46) }; });
  add('breathe', () => T.breathe - 0.04, (u) => ({ pos: lk(-1.12, 1.62, 1.6 - 0.05 * u), look: lk(-0.82, 1.32, -0.05), fov: 48 }));
  add('jam', () => T.jams - 0.04, (u) => { const d = W.hero.dialAt(); return { pos: d.clone().add(M(0.36 - 0.03 * u, 0.12, 0.3)), look: d.clone().add(M(0, 0.02, 0.0)), fov: 50 }; });
  add('kick', () => T.l2 - 0.04, (u) => ({ pos: lk(qn('kcx', -0.75), qn('kcy', 1.1), qn('kcz', 2.7) - 0.1 * u), look: lk(-0.95, 0.85, -0.15), fov: qn('kfov', 60) }));
  add('snap', () => T.snaps - 0.04, (u) => ({ pos: lk(0.85, 1.25, -1.9 + 0.1 * u), look: lk(-0.85, 1.0, 0.6), fov: 64 }));
  add('fly', () => T.snapHit + 0.38, (u, t) => { const f = youFlight(Math.min(t, T.land)), p = f.p; return { pos: v3(L(0.9, 0, 0).x, L(0, 1.35, 0).y, Math.min(L(0, 0, 17.4).z, p.z + 4.2 * S)), look: p.clone().add(M(0, 0.1, 0)), fov: qn('flyf', 62) }; });
  add('bucket', () => T.land + 0.3, (u, t) => { const bz = W.bucketZ(t); return { pos: lk(1.0, 1.05, bz - 1.4), look: lk(-0.1, 0.7, bz + 0.2), fov: 62 }; });
  add('shout', () => T.l3 - 0.04, (u) => ({ pos: lk(BUCK1.x + 0.35, 1.25, BUCK1.z - 1.75 + 0.1 * u), look: lk(BUCK1.x, 1.0, BUCK1.z), fov: qn('shf', 60) }));
  add('wire', () => T.just - 0.04, (u) => ({ pos: lk(qn('wcx', -1.12), qn('wcy', 1.25), qn('wcz', 1.85) - 0.06 * u), look: lk(-0.85, 0.68, 0.0), fov: qn('wfov', 62) }));
  add('rig', () => T.airbag - 0.25, (u) => ({ pos: lk(-1.1, 1.45, 2.3 - 0.1 * u), look: lk(-0.75, 1.1, -0.3), fov: 62 }));
  add('fob', () => T.l4 - 0.04, (u) => { const h = W.fobAt(); return { pos: h.clone().add(M(-0.5, 0.18, -0.42 + 0.03 * u)), look: h.clone().add(M(0, 0.06, 0)), fov: 50 }; });
  add('charge', () => T.accidentally - 0.04, (u) => ({ pos: lk(lerp(-0.35, -0.6, easeInOut(u)), 1.45, lerp(2.7, 1.6, easeInOut(u))), look: lk(-1.0, lerp(1.1, 1.3, u), lerp(-0.35, -0.2, u)), fov: lerp(66, 56, easeInOut(u)) }));
  add('boom', () => T.boom - 0.06, (u) => ({ pos: lk(qn('bmx', -0.45), qn('bmy', 1.5), qn('bmz', 4.6)), look: lk(qn('blx', -0.3), qn('bly', 1.05), qn('blz', -0.4)), fov: qn('bmf', 66) }));
  add('slowmo', () => T.boom + 0.75, (u, t) => { const f = kidFlight(TW(t) - T.boom); return { pos: v3(Math.min(f.p.x, L(1.1, 0, 0).x), L(0, 1.25, 0).y, L(0, 0, -3.3).z), look: f.p.clone().add(M(0, 0.05, 0)), fov: 60 }; });
  add('wall', () => T.slow1 - 0.12, (u) => ({ pos: lk(qn('wlx', 6.7), qn('wly', 1.55), qn('wlz', 2.1)), look: lk(qn('wllx', 3.2), qn('wlly', 0.8), qn('wllz', -0.75)), fov: qn('wlf', 66) }));
  add('end', () => T.e4 + 0.12, (u) => ({ pos: lk(qn('ecx', 1.0), qn('ecy', 1.5), qn('ecz', -2.5) + 0.15 * u), look: lk(qn('elx', -1.0), qn('ely', 0.8), qn('elz', 0.7)), fov: qn('ef', 74) }));
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the poses (pure in t)
const yawL = -Math.PI / 2;   // facing the left wall (the lockers)
function poseYou(t) {
  const c = W.you, R = W.rightSide, Lh = W.leftSide; W.mopHead.visible = false; W.fob.visible = false;
  if (t < T.l2 - 0.04) {   // at the locker: yanks, the dial, the breath, the jam
    stand(c, at(YOU0), yawL);
    if (t < T.l1 - 0.1) {
      // each yank: lean back, the handle doesn't move; the last one slips and You stumbles a step back
      let yk = 0; for (const y0 of T.yanks) { const a = t - y0; if (a > 0 && a < 0.45) yk = Math.max(yk, Math.sin(Math.PI * a / 0.45)); }
      const slip = smooth(T.slip, T.slip + 0.12, t), stumble = slip * (1 - 0.4 * smooth(T.slip + 0.3, T.l1 - 0.2, t));
      c.root.position.add(M(0.12 * yk + 0.28 * stumble, 0, 0)); c.torso.rotation.x = -0.18 * yk - 0.2 * stumble;
      const h = W.hero.handleAt();
      if (slip < 0.5) { reach(c, R, h.clone().add(M(0.02, 0, 0)), v3(0.4 * W.sd(R), -1, 0.4)); reach(c, Lh, h.clone().add(M(0.02, -0.08, 0.04)), v3(0.4 * W.sd(Lh), -1, 0.4)); }
      else { for (const s of [R, Lh]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-0.9, 0, c.sx[s] * 0.6); c.elbow[s].rotation.x = -0.5; } }
      const fumeHit = t > T.smell + 0.2 && t < T.never;
      face(c, t < T.smell + 0.2 ? 'focused' : fumeHit ? 'pain' : t < T.slip ? 'fury' : 'angry', t, 0.3, { noBlink: fumeHit });
      if (fumeHit) { c.neck.rotation.y = 0.35; c.neck.rotation.x = -0.15; }
    } else if (t < T.breathe - 0.04) {   // the dial: fingertips on its rim, the hand turning with it
      const ang = W.dialN(t) / 40 * Math.PI * 2; c.torso.rotation.x = 0.12;
      reach(c, R, W.hero.dialRimAt(-ang + 0.6).add(M(0.02, 0, 0)), v3(0.5 * W.sd(R), -1, 0.2));
      face(c, 'focused', t, 0.4); lookAtP(c, W.hero.dialAt(), 0.9);
    } else {   // the breath: the chest rises, the puff; the jam: the hand jerks off
      const inh = smooth(T.inhale, T.inhale + 0.3, t) * (1 - smooth(T.exhale, T.exhale + 0.25, t));
      c.torso.rotation.x = 0.1 - 0.12 * inh; c.root.position.y += 0.015 * S * inh;
      const jerk = smooth(T.clunk, T.clunk + 0.08, t);
      reach(c, R, lp3(W.hero.dialRimAt(0.6).add(M(0.02, 0, 0)), L2W(c, 0.18 * W.sd(R), 1.0, 0.3), jerk), v3(0.5 * W.sd(R), -1, 0.2));
      face(c, t < T.exhale ? 'nervous' : t < T.clunk ? 'focused' : t < T.shut ? 'shocked' : 'fury', t, 0.4, { noBlink: t > T.clunk && t < T.shut });
      if (t > T.inhale && t < T.clunk) lookAtP(c, L(-1.12, 1.62, 1.6), 0.9); else lookAtP(c, W.hero.dialAt(), 0.9);
    }
    return;
  }
  if (t < T.snapHit) {   // the kick: wind-up, the boot on the door, the hop (holding the foot)
    stand(c, at(YOU0).add(M(0.05, 0, 0)), yawL);
    const wu = smooth(T.wind, T.wind + 0.22, t) * (1 - smooth(T.kickHit - 0.12, T.kickHit, t)), kk = smooth(T.kickHit - 0.12, T.kickHit, t) * (1 - smooth(T.kickHit + 0.12, T.kickHit + 0.3, t));
    const kl = W.kickLeg;
    c.legs[kl].rotation.x = 0.7 * wu - 1.25 * kk; c.knee[kl].rotation.x = 1.2 * wu + 0.15 * kk; c.torso.rotation.x = -0.25 * kk + 0.1 * wu;
    const hop = smooth(T.kickHit + 0.25, T.kickHit + 0.4, t);
    if (hop > 0) { const h = Math.abs(Math.sin((t - T.kickHit - 0.3) * 9)) * 0.08 * hop; c.root.position.y += h * S; c.root.position.add(M(0.12 * hop, 0, 0.0));
      c.legs[kl].rotation.x = -0.4 * hop; c.knee[kl].rotation.x = 1.6 * hop; c.torso.rotation.x = 0.35 * hop;
      const foot = L2W(c, 0.12 * W.sd(1 - kl), 0.32, 0.22); reach(c, kl === 0 ? 0 : 1, foot, v3(0.5, -1, 0.5)); }
    face(c, t < T.kickHit ? 'fury' : t < T.latch ? 'pain' : 'scared', t, 0.3, { noBlink: t > T.kickHit && t < T.latch });
    if (t > T.latch) lookAtP(c, W.hero.handleAt(), 0.8);
    return;
  }
  if (t < T.land) {   // the ragdoll
    const f = youFlight(t); ragdoll(c, f.p, f.yaw, f.pitch, f.roll, (t - T.snapHit) * 9, 1);
    face(c, 'scream', t, 0.3, { noBlink: true }); return;
  }
  if (t < T.just - 0.04) {   // in the bucket: rolling, the bump, the shout (a mop head on his head, fists up)
    const bz = W.bucketZ(t), bp = L(lerp(BUCK0.x, BUCK1.x, smooth(T.land, T.roll1, t)), 0, bz);
    W.bucketAt(t, bp);
    const sq = Math.exp(-(t - T.land) * 9) * Math.sin((t - T.land) * 30) * 0.06;
    stand(c, bp.clone().add(M(0, 0, -0.02)), Math.PI); sitPose(c, 1, 0.55, 1.95); c.torso.rotation.x = -0.32; c.root.updateMatrixWorld(true); c.root.position.y += (W.seatY + sq) * S + bp.y - c.hips.getWorldPosition(v3()).y;
    const bump = t > T.roll1 ? Math.exp(-(t - T.roll1) * 6) * Math.sin((t - T.roll1) * 22) * 0.2 : 0; c.torso.rotation.x += bump;
    if (t < T.screw) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-0.4, 0, c.sx[s] * 1.7); c.elbow[s].rotation.x = -0.4; } face(c, t < T.land + 0.4 ? 'dizzy' : 'shocked', t, 0.5); }
    else { const sh = 0.08 * Math.sin(t * 26); reach(c, R, L2W(c, 0.3 * W.sd(R), 1.45 + sh, 0.35), v3(0.6 * W.sd(R), -1, 0)); reach(c, Lh, L2W(c, 0.32 * W.sd(Lh), 1.38 - sh, 0.3), v3(0.6 * W.sd(Lh), -1, 0));
      c.torso.rotation.x = -0.15 + 0.06 * Math.sin(t * 13); face(c, 'fury', t, 0.3, { noBlink: true }); }
    if (t > T.screw - 0.6) { const hd = c.head; hd.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(hd); W.mopHead.visible = true; W.mopHead.position.set((hb.min.x + hb.max.x) / 2, hb.max.y - 0.02 * S, (hb.min.z + hb.max.z) / 2); W.mopHead.rotation.set(0.1, t * 0.0, 0.15); W.mopHead.scale.setScalar(qn('mophs', 1.25)); }
    return;
  }
  W.bucketAt(t, L(BUCK1.x, 0, BUCK1.z));
  if (t < T.airbag - 0.25) {   // crouched by the hinge with the clamps
    const p = L(-0.72, 0, -0.12); stand(c, p, -0.99); sitPose(c, 0.85, 1.25, 1.2); c.torso.rotation.x = 0.35;
    const red = t < T.clampR ? lp3(L2W(c, 0.2 * W.sd(R), 0.75, 0.35), W.hero.hingeAt(1.32), smooth(T.just, T.clampR, t)) : null;
    const blk = t < T.clampB ? lp3(L2W(c, 0.2 * W.sd(Lh), 0.7, 0.35), W.hero.hingeAt(0.32), smooth(T.car - 0.15, T.clampB, t)) : null;
    if (red) reach(c, R, red.clone().add(M(0.05, -0.02, 0)), v3(0.6 * W.sd(R), -1, 0.2)); else reach(c, R, W.hero.hingeAt(1.32).add(M(0.1, -0.06, 0.05)), v3(0.6 * W.sd(R), -1, 0.2), 0.8);
    if (blk) reach(c, Lh, blk.clone().add(M(0.05, -0.02, 0)), v3(0.6 * W.sd(Lh), -1, 0.2)); else { const dk = smooth(T.clampB + 0.1, T.clampB + 0.3, t); reach(c, Lh, lp3(W.hero.hingeAt(0.32).add(M(0.07, 0, 0.04)), L2W(c, 0.25 * W.sd(Lh), 0.95, 0.2), dk), v3(0.6 * W.sd(Lh), -1, 0.2)); }
    W.clampHand = { red, blk };
    face(c, t < T.clampB ? 'focused' : 'grin', t, 0.4, { noBlink: t > T.clampB && t < T.clampB + 0.3 }); lookAtP(c, W.hero.hingeAt(0.8), 0.9);
    return;
  }
  W.clampHand = { red: null, blk: null };
  if (t < T.boom) {   // taping the module, the wires, backing off with the fob; the press; the realisation
    const back = smooth(T.back0, T.back1, t), p = lp3(L(YOU0.x + 0.05, 0, 0.15), L(0.45, 0, 1.55), back);
    stand(c, p, lerp(yawL, yawTo(p, L(-1.1, 0, -0.5)), smooth(T.back0, T.back0 + 0.3, t)));
    if (back > 0 && back < 1) walkPose(c, -(t - T.back0) * 11, 0.7);
    if (t < T.back0) { const m = W.hero.W2(0.08, 1.32, -0.21); const pr = t < T.twist ? 1 : 0.6;
      reach(c, R, m.clone().add(M(0.02, 0.04 * Math.sin(t * 20) * (t > T.twist ? 1 : 0), -0.06)), v3(0.5 * W.sd(R), -1, 0.2), pr); reach(c, Lh, m.clone().add(M(0.02, -0.05, 0.07)), v3(0.5 * W.sd(Lh), -1, 0.2));
      face(c, 'focused', t, 0.4); lookAtP(c, m, 0.9); }
    else { const up = smooth(T.back1 - 0.25, T.back1, t), pr = smooth(T.press - 0.08, T.press, t) * (1 - smooth(T.press + 0.1, T.press + 0.25, t));
      reach(c, R, L2W(c, 0.12 * W.sd(R), lerp(1.0, 1.35, up), lerp(0.25, 0.42, up)), v3(0.6 * W.sd(R), -1, 0)); W.fob.visible = true; W.fobHold(c, R); W.fob.press(pr);
      const scared = t > T.accidentally + 0.2;
      face(c, t < T.press ? 'smug' : t < T.accidentally ? 'happy' : scared ? (t > T.lean ? 'scared' : 'nervous') : 'surprised', t, 0.5, { noBlink: t > T.lean });
      if (t > T.lean) { c.torso.rotation.x = -0.12; } lookAtP(c, W.hero.ventAt(), 0.8); }
    return;
  }
  {   // blown back onto the floor (world time), soot and a stare
    const w = TW(t) - T.boom, p0 = L(0.45, 0, 1.55), k = clamp(w / 0.35), p = lp3(p0, L(-0.15, 0, 2.05), easeOut(k));
    stand(c, p, yawTo(p, L(-1.1, 0, -0.5))); sitPose(c, smooth(0.05, 0.3, w), 0.3, 1.45); c.torso.rotation.x = -0.6 * smooth(0, 0.2, w) + 0.25 * smooth(0.4, 1.4, w);
    for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-0.6, 0, c.sx[s] * lerp(2.2, 0.5, smooth(0.3, 1.2, w))); c.elbow[s].rotation.x = -0.3; }
    W.youSoot = 1;
    face(c, t < T.e4 ? 'scream' : 'dizzy', t, 0.5, { noBlink: t < T.e4 }); lookAtP(c, L(-1.1, 1.1, -0.4), 0.8);
  }
}
function poseKid(t) {
  const c = W.kid, R = W.rightSide, Lh = W.leftSide;
  if (t < T.boom) {
    const lean = smooth(T.lean, T.lean + 0.5, t), p = lp3(at(KID0), L(KID0.x + 0.05, 0, -0.5), lean);
    stand(c, p, yawL + 0.5 * lean); c.torso.rotation.x = 0.35 * lean;
    if (t < T.accidentally) { // fiddling with his own dial / lock
      const d = L(FRONT + 0.05, 1.2, KID0.z + 0.05); reach(c, R, d.clone().add(M(0, 0.02 * Math.sin(t * 7), 0.02 * Math.cos(t * 7))), v3(0.5 * W.sd(R), -1, 0.2));
      face(c, 'bored', t, 0.7); lookAtP(c, d, 0.8);
      // glances at the shouting / the kick / the wiring
      if ((t > T.kickHit && t < T.snapHit + 0.3) || (t > T.clampB - 0.1 && t < T.clampB + 0.8)) { c.neck.rotation.y = 0.9; face(c, 'skeptic', t, 0.7); }
    } else { reach(c, Lh, L2W(c, 0.1 * W.sd(Lh), 1.0, 0.3), v3(0.5 * W.sd(Lh), -1, 0)); face(c, t < T.lean ? 'skeptic' : 'surprised', t, 0.6); lookAtP(c, W.hero.ventAt(), 0.95); }
    return;
  }
  const w = TW(t) - T.boom, f = kidFlight(w);
  if (w < 0.95) { ragdoll(c, f.p, f.yaw, f.pitch, f.roll, w * 14, 1); face(c, 'scream', t, 0.3, { noBlink: true }); return; }
  // on the classroom floor, face up; a shaky thumbs-up at the end
  ragdoll(c, f.p, f.yaw, f.pitch, 0, 0.95 * 14, Math.max(0.25, 1 - (w - 0.95) * 2));
  const tu = smooth(T.e4 + 0.35, T.e4 + 0.7, t);
  if (tu > 0) { c.arms[R].quaternion.identity(); c.arms[R].rotation.set(-Math.PI * 0.95 * tu, 0, c.sx[R] * 0.2); c.elbow[R].rotation.x = -0.2 + 0.08 * Math.sin(t * 20); }
  face(c, 'dizzy', t, 0.4);
}
// the anime kids and the villagers (extras)
function extras(t) {
  const walk = (c, from, to, t0, sp, ph) => { const d = from.distanceTo(to), u = clamp(((t - t0) * sp * S) / d); const p = lp3(from, to, u); stand(c, p, yawTo(from, to)); if (u < 1) walkPose(c, (t - t0) * 7 + ph, 0.9); return p; };
  const panic = t > T.snaps - 0.04;
  if (!panic) {
    walk(W.gojo, L(0.85, 0, -7.5), L(0.75, 0, -1.6), 0, 0.62, 0); face(W.gojo, 'neutral', t);
    walk(W.yuji, L(0.2, 0, -2.2), L(0.3, 0, -8.5), 0, 0.7, 1.3); face(W.yuji, 'neutral', t);
    walk(W.luffy, L(1.0, 0, 9.0), L(0.95, 0, 4.2), 0, 0.6, 2.1);
  } else if (t < T.just) {
    // they duck as You flies past: Gojo in B hall, Luffy and Yuji in C hall
    const duck = (c, p, yaw, tf) => { stand(c, p, yaw); const k = smooth(tf - 0.4, tf - 0.15, t) * (1 - smooth(tf + 0.6, tf + 1.2, t)); sitPose(c, 0.6 * k, 1.3); c.torso.rotation.x = 0.7 * k; armsUp(c, 0.55 * k); c.neck.rotation.y = 0.4; };
    duck(W.gojo, L(-2.6, 0, 6.2), yawTo(L(-2.6, 0, 6.2), L(0, 0, 4)), (T.snapHit + T.b1) / 2);
    duck(W.luffy, L(2.5, 0, 10.6), yawTo(L(2.5, 0, 10.6), L(0, 0, 9)), T.b2 - 0.15);
    duck(W.yuji, L(-2.9, 0, 11.4), yawTo(L(-2.9, 0, 11.4), L(0, 0, 10)), T.b2 - 0.1);
  } else {
    for (const c of [W.gojo, W.yuji, W.luffy]) c.root.visible = false;
    // at the blast: Gojo and Yuji down the corridor look over
    stand(W.gojo, L(0.9, 0, -5.2), Math.PI * 0.95); face(W.gojo, 'neutral', t);
    stand(W.yuji, L(-0.2, 0, -6.4), Math.PI * 1.05);
    if (t > T.boom) { armsUp(W.gojo, 0.4); armsUp(W.yuji, 0.6); }
  }
  // villagers: Kiki and Punchy in C hall; Rosie and Bob in the classroom
  const vp = (v, p, yaw) => { v.root.visible = true; v.root.position.copy(p); v.root.rotation.set(0, yaw, 0); };
  const [kiki, punchy, rosie, bob] = W.vill;
  vp(kiki, L(2.9, 0, 11.3), -1.9); vp(punchy, L(-2.4, 0, 10.4), 1.6);
  const fly = t > T.b2 - 0.4 && t < T.b2 + 1.5;
  kiki.body(fly ? 'shock' : 'idle', fly ? t - (T.b2 - 0.4) : t + 1, fly ? { loop: false } : {}); kiki.face({ eyes: fly ? 'wide' : blinkEyes(t, 4) });
  punchy.body(fly ? 'shock' : 'idle', fly ? t - (T.b2 - 0.35) : t + 2, fly ? { loop: false } : {}); punchy.face({ eyes: fly ? 'wide' : blinkEyes(t, 5) });
  vp(rosie, L(5.6, 0, -2.4), -1.0); vp(bob, L(6.6, 0, -1.9), -1.5);
  const hit = T.slow1 + 0.05, sk = t > hit;
  rosie.body(sk ? 'shock' : 'idle', sk ? t - hit : t, sk ? { loop: false } : {}); rosie.face({ eyes: sk ? 'wide' : blinkEyes(t, 6) });
  bob.body(sk ? 'shock' : 'idle', sk ? t - hit - 0.1 : t + 0.5, sk ? { loop: false } : {}); bob.face({ eyes: sk ? 'wide' : blinkEyes(t, 7) });
}

// ---------------------------------------------------------------- the props (pure in t)
function props(t) {
  const h = W.hero;
  // the dial
  W.dialN = (tt) => tt < T.right ? 0 : tt < T.d30 ? lerp(0, -(40 + 10), easeInOut(smooth(T.right, T.d30, tt))) : tt < T.dl0 ? -50 : tt < T.dl1 ? lerp(-50, -50 + 40 + 6, easeInOut(smooth(T.dl0, T.dl1, tt))) : -4;
  const jam = t > T.clunk ? Math.exp(-(t - T.clunk) * 14) * Math.sin((t - T.clunk) * 60) * 0.8 : 0;
  h.dial(W.dialN(t) + jam);
  // the door: shut; the kick dents and shakes it; the snap; open (the blast tears it off: the flying door is a copy)
  const kickShake = t > T.kickHit && t < T.snapHit ? Math.exp(-(t - T.kickHit) * 5) * Math.sin((t - T.kickHit) * 55) * 0.006 + (t > T.latch ? 0.004 * Math.sin(t * 70) * smooth(T.latch, T.snaps, t) : 0) : 0;
  const yankShake = t < T.l1 ? T.yanks.reduce((a, y0) => a + (t > y0 && t < y0 + 0.45 ? 0.004 * Math.sin((t - y0) * 40) : 0), 0) : 0;
  const chg = smooth(T.accidentally, T.boom, t);
  const chShake = t < T.boom ? chg * chg * 0.006 * Math.sin(t * 90) : 0;
  h.shake(kickShake + yankShake + chShake);
  let open = 0;
  if (t >= T.snapHit - 0.05 && t < T.l3) open = t < T.snapHit ? smooth(T.snapHit - 0.05, T.snapHit, t) * 0.33 : 0.33 + (2.75 / 1.9 - 0.33) * easeOut(clamp((t - T.snapHit) / 0.09)) - 0.08 * Math.exp(-(t - T.snapHit - 0.09) * 8) * Math.sin((t - T.snapHit) * 25) * (t > T.snapHit + 0.09 ? 1 : 0);
  else if (t >= T.l3 && t < T.boom) open = 0;
  h.door(open, 1.9); h.boltOut(t > T.snapHit ? 0 : 1);
  h.doorGroup.visible = t < T.boom;
  // the vents: stink green (line 0), the charge orange (line 4); the inside glows before the blast, smoulders after
  const stink = t < T.l1 ? 0.25 + 0.2 * Math.sin(t * 3) : 0;
  if (t < T.l1) h.vents(LK.STINK, stink); else if (t > T.accidentally && t < T.boom) h.vents('#ff7a1a', chg * (0.7 + 0.3 * Math.sin(t * (10 + 30 * chg)))); else h.vents('#000', 0);
  h.glow('#ff8a2a', t > T.boom ? Math.max(0.45, 1.4 * Math.exp(-(TW(t) - T.boom) * 2)) : 0);
  W.chargeLight.intensity = t < T.boom ? chg * chg * qn('chl', 5) * (0.75 + 0.25 * Math.sin(t * 40)) : 0; W.chargeLight.position.copy(h.centreAt(1.2)).add(M(0.5, 0, 0));
  // the flying door (a copy of the door + its module), world time
  if (t >= T.boom) { const w = TW(t) - T.boom, fd = W.flyDoor; fd.visible = true; const u = clamp(w / 0.42);
    const p0 = h.W2(0.01, 0.9, -0.21), p1 = L(XR - 0.12, 0.95, 0.75), p2 = L(XR - 0.35, 0.21, 1.05);
    fd.position.copy(w < 0.42 ? lp3(p0, p1, easeOut(u)) : lp3(p1, p2, easeInOut(clamp((w - 0.42) / 0.4))));
    fd.rotation.set(w < 0.42 ? -w * 9 : -3.8 - 1.2 * smooth(0.42, 0.8, w), w < 0.42 ? w * 4 : 1.7, w < 0.42 ? w * 6 : 2.5 + 1.0 * smooth(0.42, 0.8, w), 'YXZ'); } else W.flyDoor.visible = false;
  // the cinderblock wall breaks when the kid hits it
  const broke = TW(t) - T.boom >= 0.37 && t > T.boom; W.cinder.broken(broke);
  W.patchRubble.visible = broke;
  // the battery and the cables after the blast: blown away (gone)
}
function propsLate(t) {
  const h = W.hero, chg = smooth(T.accidentally, T.boom, t);
  // the battery, the cables, the module
  const wired = t > T.just - 0.1;
  W.battery.visible = wired && t < T.boom; W.battery.position.copy(at(BAT)); W.battery.rotation.y = 0.3;
  const termR = W.battery.localToWorld(LK.BAT_POS.clone()), termB = W.battery.localToWorld(LK.BAT_NEG.clone()); W.battery.updateMatrixWorld(true);
  const ch = W.clampHand || {};
  W.cableR.visible = wired && t < T.boom; W.cableB.visible = wired && t < T.boom;
  const qClamp = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI * 0.75, 0.3));
  if (wired) { W.cableR.set(W.battery.localToWorld(LK.BAT_POS.clone()), ch.red || W.hero.hingeAt(1.32).add(M(0.03, 0, 0.02)), 0.12, qClamp); W.cableB.set(W.battery.localToWorld(LK.BAT_NEG.clone()), ch.blk || W.hero.hingeAt(0.32).add(M(0.03, 0, 0.02)), 0.06, qClamp); }
  void termR; void termB;
  W.module.visible = t > T.tape - 0.25 && t < T.boom;
  if (W.module.visible) { const m = h.W2(0.06, 1.32, -0.21), held = t < T.tape; W.module.position.copy(held ? lp3(handOf(W.you, W.rightSide), m, smooth(T.tape - 0.25, T.tape, t)) : m); W.module.quaternion.copy(h.doorGroup.getWorldQuaternion(new THREE.Quaternion()));
    const blink = t > T.press ? (Math.sin((t - T.press) * (8 + 40 * chg * chg)) > 0 ? 1 : 0) : (t > T.twist ? (Math.sin(t * 6) > 0.6 ? 1 : 0) : 0); W.module.led(blink); }
  W.wires.visible = t > T.twist - 0.05 && t < T.boom; if (W.wires.visible) W.wires.set(h.W2(0.07, 1.25, -0.12), W.hero.hingeAt(1.25).add(M(0.03, 0, 0)), 0.04);
  W.fob.led(t > T.press - 0.02 && t < T.press + 0.35 ? 1 : 0);
}
// the mop bucket: where it is at t (z), and placing it (+ the water)
function bucketZ(t) { if (t < T.land) return BUCK0.z; const u = clamp((t - T.land) / (T.roll1 - T.land)); return lerp(BUCK0.z, BUCK1.z, 1 - (1 - u) * (1 - u)) - (t > T.roll1 ? 0.05 * Math.exp(-(t - T.roll1) * 7) : 0) * 0; }
function placeBucket(t, p) {
  const b = W.bucket; b.visible = true; b.position.copy(p ?? L(BUCK0.x, 0, BUCK0.z)); b.rotation.y = W.bucketYaw + (t > T.land ? 0.25 * smooth(T.land, T.roll1, t) : 0);
  const rock = t > T.land ? Math.exp(-(t - T.land) * 4) * Math.sin((t - T.land) * 18) * 0.12 + (t > T.roll1 ? Math.exp(-(t - T.roll1) * 6) * Math.sin((t - T.roll1) * 24) * 0.1 : 0) : 0;
  b.rotation.x = rock;
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const sl = [], dl = [], dbr = [];
  const sh = W.shName;
  // the stink: green curls out of the top vents (line 0)
  if (t < T.l1 + 0.3) { const v = W.hero.ventAt(); for (let j = 0; j < 70; j++) { const t0 = j * 0.055 - 0.6; dl.push({ t0, pos: v.clone().add(M(0.02, 0, (hash(j) - 0.5) * 0.2)), vel: M(0.18 + 0.12 * hash(j + 1), 0.08 + 0.1 * hash(j + 2), 0.12 * (hash(j + 3) - 0.5) + (t > T.smell ? 0.05 : 0)), dur: 1.6, size: 0.1 * S, grow: 2.2, alpha: 0.42, color: j % 3 ? '#86d64e' : '#b6e86a' }); } }
  // the breath (a puff at the dial)
  if (t > T.exhale && t < T.exhale + 1.2) { const m = W.you.head.getWorldPosition(v3()); for (let j = 0; j < 8; j++) dl.push({ t0: T.exhale + j * 0.03, pos: m.clone().add(M(-0.15, -0.05, 0)), vel: M(-0.35, -0.05, (hash(j) - 0.5) * 0.1), dur: 0.9, size: 0.05 * S, grow: 2, alpha: 0.35, color: '#f4f8ff' }); }
  // the clunk: a few sparks at the dial
  if (t > T.clunk && t < T.clunk + 0.5) { const d = W.hero.dialAt(); for (let j = 0; j < 22; j++) { const a = hash(j + 5) * 6.283; sl.push({ t0: T.clunk, pos: d, vel: M(0.6 + hash(j), Math.sin(a) * 0.8, Math.cos(a) * 0.8), dur: 0.35, size: 0.004 * S, color: '#ffe0a0', streak: 0.015 }); } }
  // the kick: a clang of sparks at the boot
  if (t > T.kickHit && t < T.kickHit + 0.5) { const p = L(FRONT + 0.03, 0.55, 0.0); for (let j = 0; j < 30; j++) { const a = hash(j + 15) * 6.283; sl.push({ t0: T.kickHit, pos: p, vel: M(0.8 + 1.2 * hash(j), 0.6 + Math.sin(a) * 1.0, Math.cos(a) * 1.2), dur: 0.4, size: 0.005 * S, color: '#ffd890', streak: 0.015 }); } }
  // the snap: a bang of dust at the door
  if (t > T.snapHit && t < T.snapHit + 1.2) { const p = L(FRONT + 0.25, 1.0, 0.1); for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283; dl.push({ t0: T.snapHit, pos: p, vel: M(0.5 + 0.3 * Math.cos(a), 0.3 * Math.sin(a), 0.4 * Math.cos(a)), dur: 0.8, size: 0.12 * S, grow: 2, alpha: 0.35, color: '#e8e2d6' }); } }
  // the floor bounces: dust; the bucket splash (water and droplets)
  if (sh === 'fly' || sh === 'bucket' || sh === 'snap') {
    for (const tb of [T.b1, T.b2]) if (t > tb) { const f = youFlight(tb); for (let j = 0; j < 12; j++) { const a = j / 12 * 6.283; dl.push({ t0: tb, pos: f.p.clone().setY(L(0, 0.08, 0).y), vel: M(Math.cos(a) * 0.6, 0.15, Math.sin(a) * 0.6), dur: 1.0, size: 0.18 * S, grow: 2, alpha: 0.4, color: '#e6e0d2' }); } }
    if (t > T.land) { const p = W.bucket.position.clone().add(M(0, W.rimY, 0));
      for (let j = 0; j < 90; j++) { const a = hash(j + 41) * 6.283, sp = 1 + 2.2 * hash(j + 42); dbr.push({ t0: T.land + hash(j + 43) * 0.06, pos: p.clone().add(M(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15)), vel: M(Math.cos(a) * sp * 0.6, 1.5 + 2.5 * hash(j + 44), Math.sin(a) * sp * 0.6 + 0.6), dur: 1.4, size: 0.012 * S, sx: 1, sy: 1.6, sz: 1, color: j % 3 ? '#9fd6ff' : '#e8f6ff', spin: 3, floor: L(0, 0.005, 0).y }); }
      for (let j = 0; j < 12; j++) { const a = j / 12 * 6.283; dl.push({ t0: T.land, pos: p, vel: M(Math.cos(a) * 0.7, 0.6, Math.sin(a) * 0.7), dur: 0.9, size: 0.14 * S, grow: 1.6, alpha: 0.5, color: '#d8f0ff' }); } }
  }
  // drips off the soaked You in the bucket
  if (sh === 'shout') { const hd = W.you.head.getWorldPosition(v3()); for (let j = 0; j < 40; j++) { const t0 = T.l3 - 0.3 + j * 0.06; dbr.push({ t0, pos: hd.clone().add(M((hash(j) - 0.5) * 0.3, -0.1 - 0.2 * hash(j + 1), (hash(j + 2) - 0.5) * 0.2)), vel: M(0, -0.2, 0), dur: 0.8, size: 0.012 * S, sx: 1, sy: 1.8, sz: 1, color: '#bfe6ff', spin: 0, floor: L(0, W.rimY, 0).y }); } }
  // the black clamp: a burst of sparks on "battery"
  if (t > T.clampB - 0.02 && t < T.clampB + 0.7) { const p = W.hero.hingeAt(0.32).add(M(0.04, 0, 0.03)); for (let j = 0; j < 60; j++) { const a = hash(j + 61) * 6.283; sl.push({ t0: T.clampB + (j % 20) * 0.012, pos: p, vel: M(0.6 + 1.4 * hash(j), 0.5 + 1.6 * hash(j + 1), Math.sin(a) * 1.3), dur: 0.5, size: 0.005 * S, color: j % 3 ? '#ffd27a' : '#fff6e0', streak: 0.02 }); } }
  if (t > T.twist && t < T.twist + 0.5) { const p = W.hero.W2(0.08, 1.25, -0.12); for (let j = 0; j < 18; j++) { const a = hash(j + 81) * 6.283; sl.push({ t0: T.twist + j * 0.015, pos: p, vel: M(0.5 + hash(j), Math.sin(a), Math.cos(a)), dur: 0.3, size: 0.004 * S, color: '#ffe9b0', streak: 0.015 }); } }
  // the blast (world time): fire chunks and sparks out of the locker, smoke, the shrapnel (metal bits, the shelf, books, a sandwich)
  if (t >= T.boom) { const tw = TW(t), p = W.hero.centreAt(1.0).add(M(0.5, 0, 0));
    for (let j = 0; j < 160; j++) { const a = (hash(j + 101) - 0.5) * 2.2, e = (hash(j + 102) - 0.4) * 1.4, sp = 3 + 7 * hash(j + 103); sl.push({ t0: T.boom, pos: p, vel: M(Math.cos(a) * sp, Math.sin(e) * sp * 0.6 + 0.5, Math.sin(a) * sp * 0.8 - 0.8), dur: 1.4, size: 0.007 * S, color: j % 4 ? '#ffb040' : '#fff0c8', streak: 0.03 }); }
    for (let j = 0; j < 70; j++) { const a = (hash(j + 121) - 0.5) * 2.4, sp = 2 + 6 * hash(j + 122); dbr.push({ t0: T.boom, pos: p.clone().add(M(0, (hash(j + 123) - 0.5) * 0.8, (hash(j + 124) - 0.5) * 0.3)), vel: M(Math.cos(a) * sp, 1 + 3 * hash(j + 125), Math.sin(a) * sp * 0.7 - 0.5), dur: 4, size: (0.02 + 0.05 * hash(j + 126)) * S, sx: j % 3 ? 1 : 2.5, sy: j % 3 ? 0.4 : 0.1, sz: j % 3 ? 0.7 : 1.6, color: ['#2d5ca6', '#d8d2c4', '#f4f0e8', '#e0b440', '#c8312a'][j % 5], spin: 10, floor: L(0, 0.01, 0).y }); }
    for (let j = 0; j < 26; j++) { const a = (hash(j + 141) - 0.5) * 1.8; dl.push({ t0: T.boom + 0.05 + j * 0.012, pos: p.clone().add(M(0, (hash(j) - 0.5) * 0.6, 0)), vel: M(Math.cos(a) * 1.3, 0.35 + 0.3 * hash(j + 142), Math.sin(a) * 1.0), dur: 4.5, size: 0.45 * S, grow: 1.8, alpha: 0.55, color: j % 2 ? '#5a5650' : '#8a847a' }); }
    for (let j = 0; j < 60; j++) { const a = (hash(j + 201) - 0.5) * 1.9, e = (hash(j + 202) - 0.3) * 1.2, sp = 1.2 + 3.5 * hash(j + 203); dl.push({ t0: T.boom + hash(j + 204) * 0.06, pos: p.clone().add(M(0, (hash(j + 205) - 0.5) * 0.7, (hash(j + 206) - 0.5) * 0.3)), vel: M(Math.cos(a) * sp, Math.sin(e) * sp * 0.5 + 0.3, Math.sin(a) * sp * 0.8 - 0.4), dur: 0.9 + 0.5 * hash(j + 207), size: (0.25 + 0.3 * hash(j + 208)) * S, grow: 1.6, alpha: 0.95, color: ['#fff0b0', '#ffc040', '#ff8a20', '#ff5a10', '#e0400c'][j % 5] }); }
    for (let j = 0; j < 30; j++) { const t0 = T.boom + 1.0 + j * 0.18; dl.push({ t0, pos: W.hero.centreAt(0.9 + 0.8 * hash(j + 221)).add(M(0.35, 0, 0)), vel: M(0.25 + 0.2 * hash(j + 222), 0.3 + 0.15 * hash(j + 223), 0.15 * (hash(j + 224) - 0.5)), dur: 3.2, size: 0.3 * S, grow: 2.2, alpha: 0.4, color: j % 2 ? '#6a655e' : '#8e877c' }); }
    // the wall: cinderblocks into the classroom, dust both sides
    const wh = T.boom + 0.37;
    if (tw > wh - 0.01) { for (const b of W.cinderPatch) { const r = hash(b.i * 3.1), rr = hash(b.i * 7.7); dbr.push({ t0: wh, pos: L(WALLX, b.y, b.z), vel: M(2.5 + 4 * r, 0.6 + 1.6 * rr, (b.z - (HOLE[0] + HOLE[1]) / 2) * 2.2 + (rr - 0.5)), dur: 5, size: S, sx: 0.19 * 0.9, sy: 0.19, sz: b.w * 0.9, color: W.cinder.colour, spin: 5 + 6 * r, floor: L(0, 0.1, 0).y }); }
      for (let j = 0; j < 80; j++) { const a = hash(j + 161) * 6.283; dbr.push({ t0: wh, pos: L(WALLX, 0.5 + 1.1 * hash(j + 162), lerp(HOLE[0], HOLE[1], hash(j + 163))), vel: M(1.5 + 4 * hash(j + 164), 0.5 + 2 * hash(j + 165), Math.sin(a) * 1.5), dur: 4, size: (0.015 + 0.03 * hash(j + 166)) * S, color: '#cfc8b8', spin: 9, floor: L(0, 0.01, 0).y }); }
      for (let j = 0; j < 22; j++) { const a = hash(j + 181) * 6.283; dl.push({ t0: wh + j * 0.008, pos: L(WALLX + (j % 2 ? 0.3 : -0.2), 0.6 + 1.0 * hash(j + 182), lerp(HOLE[0], HOLE[1], hash(j + 183))), vel: M((j % 2 ? 1.2 : -0.5) * (0.5 + hash(j)), 0.2 + 0.3 * hash(j + 184), Math.sin(a) * 0.6), dur: 4, size: 0.45 * S, grow: 1.6, alpha: 0.55, color: '#d8d0c2' }); } }
    // the kid's landing on the classroom floor
    const lw = T.boom + 0.95; if (tw > lw) { const f = kidFlight(0.95); for (let j = 0; j < 12; j++) { const a = j / 12 * 6.283; dl.push({ t0: lw, pos: f.p.clone().setY(L(0, 0.1, 0).y), vel: M(Math.cos(a) * 0.8, 0.2, Math.sin(a) * 0.8), dur: 1.4, size: 0.25 * S, grow: 2, alpha: 0.45, color: '#e2dacb' }); } }
    // smoke drifting in the corridor (the end)
    W.sparks.set(tw, sl); W.dust.set(tw, dl); W.debris.set(tw, dbr); return; }
  W.sparks.set(t, sl); W.dust.set(t, dl); W.debris.set(t, dbr);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name;
  applyEnv(ctx, { ...HALL }); ctx.sky.visible = false;
  for (const c of W.cast) c.root.visible = false;
  for (const v of W.vill) v.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const [l, i] of W.lights) l.intensity = i;
  W.youSoot = 0;
  props(t); poseYou(t); poseKid(t); extras(t); propsLate(t);
  if (t < T.land) placeBucket(t, null);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(o[0], o[1], o[2]), look: L(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const shake = W.shName === 'jam' && t > T.clunk ? 0.6 * Math.exp(-(t - T.clunk) * 8) : W.shName === 'kick' && t > T.kickHit ? 0.5 * Math.exp(-(t - T.kickHit) * 8) : W.shName === 'snap' && t > T.snapHit ? 1.0 * Math.exp(-(t - T.snapHit) * 6)
    : W.shName === 'boom' && t > T.boom ? 1.2 * Math.exp(-(t - T.boom) * 3) : W.shName === 'wall' && t > T.slow1 ? 0.9 * Math.exp(-(t - T.slow1) * 4) : W.shName === 'charge' ? 0.15 * smooth(T.lean, T.boom, t) : W.shName === 'bucket' && t > T.roll1 ? 0.5 * Math.exp(-(t - T.roll1) * 8) : 0;
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the pink / cyan rims (behind the subject, left and right of the camera's view)
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimP.intensity = qn('rimp', 1.3); W.rimC.intensity = qn('rimc', 1.3); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX (set before frame() renders)
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const impactAt = (a, at2, mode) => { if (t >= a && t < a + 2 / 60) { K.setImpactTargetWorldPos(im, at2, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; } };
  const shock = (a, at2, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at2, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  W.fire.set(-1, 0, v3()); W.fire.visible = false;
  if (t >= T.boom) { const tw = TW(t), p = W.hero.centreAt(1.0).add(M(0.35, 0, 0)); W.fire.set(tw, T.boom, p); W.fire.scale.setScalar(qn('fbs', 0.55)); W.fire.position.copy(p).add(M(0, -0.6, 0)); W.fire.traverse((o) => { if (o.isPointLight) o.intensity *= qn('fbl', 0.1); else if (o.isMesh) o.visible = false; }); }
  if (W.shName === 'boom') { const p = W.hero.centreAt(1.0).add(M(0.4, 0, 0)); impactAt(T.boom, p, 1); shock(T.boom + 0.03, p, 0.07, 0.6); flash = t < T.boom + 0.05 ? 0.3 : 0; afx = { focus: 0.9 * Math.exp(-(t - T.boom) * 2.5), cx: 0.45, cy: 0.48 }; }
  if (W.shName === 'charge') afx = { focus: 0.55 * smooth(T.lean, T.boom, t), cx: 0.42, cy: 0.5 };
  if (W.shName === 'slowmo') afx = { streak: 0.75, angle: 0 };
  if (W.shName === 'wall') { const p = L(WALLX, 1.0, (HOLE[0] + HOLE[1]) / 2); impactAt(T.slow1 + 0.01, p, 3); shock(T.slow1 + 0.02, p, 0.05, 0.5); afx = { focus: 0.7 * Math.exp(-Math.max(0, t - T.slow1) * 3) * (t > T.slow1 ? 1 : 0), cx: 0.6, cy: 0.5 }; }
  if (W.shName === 'snap') afx = { focus: 0.8 * Math.exp(-Math.max(0, t - T.snapHit) * 4) * (t > T.snapHit ? 1 : 0), cx: 0.45, cy: 0.5 };
  if (W.shName === 'fly') afx = { streak: 0.45, angle: Math.PI / 2 };
  if (W.shName === 'jam' && t > T.clunk) afx = { focus: 0.6 * Math.exp(-(t - T.clunk) * 4), cx: 0.5, cy: 0.5 };
  if (W.shName === 'shout') afx = { focus: 0.35, cx: 0.5, cy: 0.42 };
  if (W.shName === 'fob' && t > T.press && t < T.press + 0.4) afx = { focus: 0.35, cx: 0.5, cy: 0.5 };
  W.fobLight.intensity = t > T.press - 0.02 && t < T.press + 0.35 ? 0.6 : 0; W.fobLight.position.copy(W.fobAt());
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#fff2e0', shadowSpan: 9, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'sad', 'angry', 'fury', 'scared', 'bored', 'pain', 'dizzy', 'blink']);
  await loadPF(['school-wall-module-a09ccd', 'school-door-set-2523aa', 'exit-sign-aa48ad', 'pendant-strip-light-a7006f', 'ceiling-bay-module-9c0661', 'school-floor-tile-2da3a7', 'mop-bucket-trolley-ed94e7',
    'teaching-board-7ba611', 'teacher-s-desk-381eeb', 'stacking-pupil-chair-738aac', 'classroom-globe-16a96e', 'wall-clock-0c555c', 'fire-extinguisher-74d502', 'pupil-backpack-d9b5fb', 'wall-display-board-626293']);
  await loadVillagers(VILL);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#c98d64'); W.kid = mk(AV.kid, true, '#eac8aa'); W.gojo = mk(AV.gojo, false); W.yuji = mk(AV.yuji, false); W.luffy = mk(AV.luffy, false);
  U.skinGlow = 0.1;
  W.cast = [W.you, W.kid, W.gojo, W.yuji, W.luffy];
  for (const c of W.cast) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  W.kickLeg = W.rightSide;
  { const c = W.you; rs(c); c.root.position.set(0, 0, 0); c.root.scale.setScalar(LSC); c.root.updateMatrixWorld(true); W.hipRest = c.hips.getWorldPosition(v3()).y / S; }
  W.props = []; W.lights = [];
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  const set = new THREE.Group(); scene.add(set); W.set = set;
  const pfAt = (id, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(L(x, y, z)); set.add(m); return m; };
  const spot = (col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 60 } = {}) => { const l = new THREE.SpotLight(col, 0, dist, angle, pen, 1.4); l.position.copy(L(...p)); l.target.position.copy(L(...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; } scene.add(l, l.target); W.lights.push([l, I]); return l; };
  const point = (col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(L(...p)); scene.add(l); W.lights.push([l, I * FILLK]); return l; };
  W.rimP = new THREE.DirectionalLight(RIM.pink, 0); W.rimC = new THREE.DirectionalLight(RIM.cyan, 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  const wallTex = (top, dado) => T7.canvasTex(256, 768, (c, w, h) => { c.fillStyle = top; c.fillRect(0, 0, w, h); c.fillStyle = dado; c.fillRect(0, h * 0.62, w, h * 0.38); c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(0, h * 0.615, w, 10); c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 300; i++) c.fillRect(hash(i) * w, hash(i * 3) * h, 2, 2); });
  const wallM = (top, dado) => { const tx = wallTex(top, dado); tx.wrapS = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: tx, roughness: 0.92 }); };
  const wallPlane = (mat, w, h, x, y, z, ry) => { const m = mat.clone(); if (mat.map) { m.map = mat.map.clone(); m.map.repeat.set(w / 1.5, 1); m.map.needsUpdate = true; } const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), m); p.position.copy(L(x, y, z)); p.rotation.y = ry; p.receiveShadow = true; set.add(p); return p; };
  const tiles = (x0, x1, z0, z1) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) CREAM(pfAt('school-floor-tile-2da3a7', x + 0.5, 0, z + 0.5), '#efe3cc'); };
  const ceiling = (x0, x1, z0, z1) => { for (let x = x0; x < x1; x++) for (let z = z0; z < z1; z++) { const c = CREAM(pfAt('ceiling-bay-module-9c0661', x + 0.5, 0, z + 0.5), '#e2d6c2'); c.traverse((o) => { if (o.isMesh) o.castShadow = false; }); } };
  const wm = wallM(WARM ? '#e6d8ba' : '#ece6d6', '#3f5c7a'), cwm = wallM(WARM ? '#eadbb8' : '#f2ead8', WARM ? '#cdb990' : '#d8c9a8');
  // ---- the corridor: floor and ceiling (x -2..2, z -8..18), the cross halls (B z 5..7, C z 10..12) out to |x| 5
  tiles(-2, 2, -8, 18); ceiling(-2, 2, -8, 18);
  for (const [z0, z1] of [[5, 7], [10, 12]]) { tiles(-5, -2, z0, z1); tiles(2, 5, z0, z1); ceiling(-5, -2, z0, z1); ceiling(2, 5, z0, z1);
    for (const sx of [-1, 1]) { wallPlane(wm, 3.25, 3, sx * 3.375, 1.5, z0, 0); wallPlane(wm, 3.25, 3, sx * 3.375, 1.5, z1, Math.PI); wallPlane(wm, 2, 3, sx * 5, 1.5, (z0 + z1) / 2, sx > 0 ? -Math.PI / 2 : Math.PI / 2); } }
  // the corridor's walls in pieces (gaps at the cross halls, the cinderblock section on the right)
  const segL = [[-8, 5], [7, 10], [12, 18]], segR = [[-8, -2.8], [1.6, 5], [7, 10], [12, 18]];
  for (const [z0, z1] of segL) wallPlane(wm, z1 - z0, 3, XL, 1.5, (z0 + z1) / 2, Math.PI / 2);
  for (const [z0, z1] of segR) wallPlane(wm, z1 - z0, 3, XR, 1.5, (z0 + z1) / 2, -Math.PI / 2);
  wallPlane(wm, 3.5, 3, 0, 1.5, -8, 0); wallPlane(wm, 3.5, 3, 0, 1.5, 18, Math.PI);
  pfAt('school-door-set-2523aa', 0, 0, -7.9); pfAt('exit-sign-aa48ad', 0, 0.25, -7.88);
  // lockers (ep771's Sketchfab units) down both walls; the hero locker 214 at z 0
  const lsrc = await X.loadModel('sf771_lockers'); lsrc.updateMatrixWorld(true);
  const units = []; lsrc.traverse((o) => { if (o.isMesh) { const g = o.geometry.clone().applyMatrix4(o.matrixWorld); g.computeBoundingBox(); const b = g.boundingBox; g.translate(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.computeBoundingBox(); units.push({ g, mat: o.material, w: g.boundingBox.max.x - g.boundingBox.min.x, d: g.boundingBox.max.z - g.boundingBox.min.z, h: g.boundingBox.max.y }); } });
  const LKs = 1.8 / units[0].h;
  const lockerRow = (x0, z0, z1, side) => { let z = z0, i = 0; while (z < z1) { const u0 = units[(i * 2 + (side > 0 ? 1 : 0)) % units.length], w = u0.w * LKs; if (z + w > z1) break;
      const m = new THREE.Mesh(u0.g, u0.mat); m.castShadow = m.receiveShadow = true; const gg = new THREE.Group(); gg.add(m); m.scale.setScalar(LKs * S); gg.position.copy(L(x0, 0, z + w / 2)); gg.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2; set.add(gg); z += w; i++; } };
  W.hero = LK.heroLocker({ num: '214' }); W.hero.position.copy(L(FRONT, 0, 0)); set.add(W.hero);
  lockerRow(XL, -8, -0.21, -1); lockerRow(XL, 0.21, 5, -1); lockerRow(XL, 7, 10, -1); lockerRow(XL, 12, 18, -1);
  lockerRow(XR, -8, -2.8, 1); lockerRow(XR, 1.6, 5, 1); lockerRow(XR, 7, 10, 1); lockerRow(XR, 12, 18, 1);
  // the cinderblock section on the right (z -2.8..1.6), its breakout patch facing the hero locker; the classroom behind it
  W.cinder = LK.cinderWall(-2.8, 1.6, 3.0, HOLE, WARM ? '#dccaa6' : '#e6dfcf'); W.cinder.position.copy(L(WALLX, 0, 0)); set.add(W.cinder); W.cinderPatch = W.cinder.patchBlocks();
  W.patchRubble = new THREE.Group(); set.add(W.patchRubble); W.props.push(W.patchRubble);
  { const rm = new THREE.MeshStandardMaterial({ color: WARM ? '#c8b896' : '#cfc8b8', roughness: 0.95 }); for (let i = 0; i < 26; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry((0.06 + 0.12 * hash(i)) * S, (0.04 + 0.06 * hash(i + 1)) * S, (0.06 + 0.1 * hash(i + 2)) * S), rm); b.position.copy(L(WALLX + 0.25 + 1.4 * hash(i + 3), 0.03, lerp(HOLE[0] - 0.2, HOLE[1] + 0.2, hash(i + 4)))); b.rotation.set(hash(i + 5), hash(i + 6) * 3, hash(i + 7)); b.castShadow = b.receiveShadow = true; W.patchRubble.add(b); } }
  // the classroom (x 1.94..8, z -4.6..2.6): tiles, ceiling, walls, the board, the teacher's desk, pupil desks in two rows (the flight
  // line z -1.35..-0.15 kept clear), chairs, a globe, a clock, a display board
  { tiles(2, 8, -5, 3); ceiling(2, 8, -5, 3);
    wallPlane(cwm, 6.2, 3, 4.9, 1.5, -4.6, 0); wallPlane(cwm, 6.2, 3, 4.9, 1.5, 2.6, Math.PI); wallPlane(cwm, 7.2, 3, 8, 1.5, -1.0, -Math.PI / 2);
    pfAt('teaching-board-7ba611', 7.93, 0.0, -1.0, { ry: -Math.PI / 2 }); pfAt('teacher-s-desk-381eeb', 7.0, 0, 1.6, { ry: -Math.PI / 2 });
    pfAt('classroom-globe-16a96e', 7.1, 0.76, 1.95); pfAt('wall-clock-0c555c', 7.95, 2.35, -3.0, { ry: -Math.PI / 2 }); pfAt('wall-display-board-626293', 4.6, 0.0, -4.57);
    const dsrc = await X.loadModel('sf771_desk'); const db = new THREE.Box3().setFromObject(dsrc); const dsz = db.getSize(v3()); const dk = 0.75 * S / dsz.y;
    for (const [x, z] of [[3.2, -2.5], [4.6, -2.5], [6.0, -3.3], [3.2, 1.2], [4.6, 1.2], [6.0, 1.9]]) { const d = dsrc.clone(true); d.scale.setScalar(dk); const b2 = new THREE.Box3().setFromObject(d); d.position.copy(L(x, 0, z)).sub(v3((b2.min.x + b2.max.x) / 2, b2.min.y, (b2.min.z + b2.max.z) / 2)); d.position.add(L(x, 0, z)).sub(L(x, 0, z)); d.position.y -= 0; d.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); CREAM(d, '#eee2ca'); set.add(d);
      const ch = pf('stacking-pupil-chair-738aac', {}); ch.position.copy(L(x + 0.5, 0, z)); ch.rotation.y = -Math.PI / 2; set.add(ch); }
    W.deskBox = dsz.multiplyScalar(dk / S);
    spot(KEY, [4.0, 2.85, 1.6], [4.6, 0.3, -0.7], qn('ck', 170), { angle: 1.0 });
    point(FILL, [6.0, 2.6, -2.0], 14, 8); }
  // the hall's dressing: signs at the crossings, strip lights, PA speakers, posters, a banner, the extinguisher, the bucket
  for (const [z, txt] of [[6, 'B HALL'], [11, 'C HALL']]) { const s = LK.hallSign(txt); s.position.copy(L(0, 3.0, z)); set.add(s); }
  for (let z = -7; z <= 17; z += 3) pfAt('pendant-strip-light-a7006f', 0, 0.15, z, { ry: Math.PI / 2 });
  for (const [x, z, ry] of [[-1.72, -4, Math.PI / 2], [1.72, 3.2, -Math.PI / 2], [-1.72, 14, Math.PI / 2]]) { const s = SC.paSpeaker(); s.position.copy(L(x, 2.45, z)); s.rotation.y = ry; set.add(s); }
  { const bn = SC.letterBanner('GO GECKOS', 3.0); bn.position.copy(L(0, 2.55, -3.0)); set.add(bn); }
  for (const [i, x, z] of [[1, -1.72, -3.2], [3, 1.72, -5.5], [5, -1.72, 2.6], [0, 1.72, 2.4], [2, -1.72, 8.5], [4, 1.72, 13.5]]) { const p = SC.poster(i, 0.5, 0.7); p.position.copy(L(x, 2.0, z)); p.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; set.add(p); }
  // the song-cover easter eggs (framed) on the cinderblock, either side of the hole, and the TOY FAN TV poster in C hall
  { const art = async (src, x, y, z, ry, sz) => { const tx = await new THREE.TextureLoader().loadAsync(src); tx.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group();
      const fr = new THREE.Mesh(new THREE.BoxGeometry((sz + 0.05) * S, (sz + 0.05) * S, 0.03 * S), new THREE.MeshStandardMaterial({ color: '#1c1c1f', roughness: 0.6 })); g.add(fr);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(sz * S, sz * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 })); pic.position.z = 0.017 * S; g.add(pic); g.position.copy(L(x, y, z)); g.rotation.y = ry; set.add(g); };
    await art('/web/assets/eggs/llamacorn.jpg', XR - 0.02, 1.75, -2.2, -Math.PI / 2, 0.42);
    await art('/web/assets/eggs/roblox_song.jpg', XR - 0.02, 1.75, 1.0, -Math.PI / 2, 0.42);
    const tt = T7.canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#ffd21a'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0242f'; c.font = '900 92px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('TOY FAN TV', w / 2, 120); c.fillStyle = '#1a1a1a'; c.font = '800 40px ITTInter, Arial'; c.fillText('TALENT SHOW FRIDAY', w / 2, 200); });
    const tp = new THREE.Mesh(new THREE.PlaneGeometry(1.2 * S, 0.6 * S), new THREE.MeshStandardMaterial({ map: tt, roughness: 0.7 })); tp.position.copy(L(-2.2, 1.7, 10.02)); set.add(tp); }
  pfAt('fire-extinguisher-74d502', XR - 0.12, 0, 1.35);
  W.bucket = prop(pf('mop-bucket-trolley-ed94e7', {})); W.bucketYaw = qn('byaw', 0);
  { const bb = pfBox('mop-bucket-trolley-ed94e7'); W.bucketBox = bb; W.rimY = bb.max.y; W.seatY = bb.max.y * qn('seatk', 0.72); }
  W.bucketZ = bucketZ; W.bucketAt = placeBucket;
  // light: a shadow-casting key over the hero locker, one down the far corridor; strip-light fills; the classroom's key (above)
  spot(KEY, [0.7, 2.85, 1.4], [-1.2, 0.9, -0.2], qn('hk', 200), { angle: 1.0 });
  spot(KEY, [0.3, 2.85, 13.5], [0, 0, 11], qn('hk2', 170), { angle: 1.15 });
  for (const z of [-6, -2, 3, 6, 9, 11, 15, 17]) point(FILL, [0, 2.6, z], qn('hp', 14), 7);
  W.chargeLight = new THREE.PointLight('#ff7a1a', 0, 4 * S, 1.6); scene.add(W.chargeLight);
  // ---- the villagers
  const avH = 1.6 * S * LSC;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: qn('vunit', 0.62) * avH }); scene.add(v.root); v.root.visible = false; return v; });
  // ---- props
  W.battery = prop(LK.carBattery()); W.cableR = prop(LK.cable('#d82020')); W.cableB = prop(LK.cable('#1a1a1a'));
  W.wires = prop(LK.cable('#f0c020')); W.module = prop(LK.airbagModule());
  W.fob = prop(LK.keyFob()); W.fob.scale.setScalar(qn('fobs', 2.0));
  W.fobHold = (c, side) => { const h = handOf(c, side); W.fob.position.copy(h).add(M(0, 0.03, 0)); W.fob.rotation.set(0.2, c.root.rotation.y + Math.PI / 2, -0.3); };
  W.fobAt = () => { W.you.root.updateMatrixWorld(true); return handOf(W.you, W.rightSide).add(M(0, 0.03, 0)); };
  W.fobLight = new THREE.PointLight('#ff3030', 0, 0.6 * S, 1.6); scene.add(W.fobLight);
  W.mopHead = prop(LK.mopHead());
  // the flying door: a copy of locker 214's door with the module on it
  { const d = W.hero.doorMesh.clone(); d.position.set(0, 0, 0); const g = new THREE.Group(); g.add(d); const md = LK.airbagModule(); md.position.set(0.05 * S, (1.32 - 0.9) * S, 0); g.add(md); W.flyDoor = prop(g); }
  // ---- effects
  W.sparks = B.sparks(scene, 500); W.dust = B.dustSprites(scene, 260); W.debris = B.debris(scene, 600);
  W.fire = fireball(scene);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;   // captions pop word to word, no opacity ramp
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  // compile every material up front (a prop's first frame must not come out white)
  { for (const o of W.props) o.visible = true; for (const c of W.cast) c.root.visible = true; for (const v of W.vill) v.root.visible = true; W.fire.visible = true; renderer.compile(scene, camera); for (const o of W.props) o.visible = false; }
  window.__ep849 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  console.warn('boxes bucket ' + JSON.stringify([W.bucketBox.min.toArray().map((x) => +x.toFixed(2)), W.bucketBox.max.toArray().map((x) => +x.toFixed(2))]) + ' desk ' + JSON.stringify(W.deskBox.toArray().map((x) => +x.toFixed(2))) + ' hipRest ' + W.hipRest.toFixed(2));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  // rendered with --samples 1: no sub-frame accumulation (it stacked fast moves into see-through copies)
  return expose(ctx, renderAt, 1.0, T);
}
