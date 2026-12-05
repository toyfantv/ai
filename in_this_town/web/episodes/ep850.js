// ep850 INV-050 "High School Cafeteria Pizza" (video-farm stories/oddtilt-originals/INV-050_high_school_cafeteria_pizza.md: the
// user's five school hook shorts INV-048..052), ~31 s, 9:16, narrated by Brady J (tools/ep850/narr.py). One set: the high-school
// cafeteria (20 x 14.6 m, 3.6 m high): three rows... two rows of five cafeteria tables along the aisle (z -0.6), a concrete pillar at the
// aisle's far end, the servery on the back wall (the lunch lady, an Animal Crossing tiger), a vending machine against the front wall.
// 1 You flops a cold rectangle of school pizza, knocks it on the table (THUNK), folds it: it springs flat. 2 You frisbees it down
// the aisle: it rings off the pillar (impact frame, chips) and ricochets into the freshman's face; he ragdolls backwards over three
// tables (trays, cartons) and slides off into the aisle. 3 A fork folds on the crust; You welds a stack of slices (mask down, sparks)
// and stands up in pepperoni body armour (forty slices). 4 The varsity linebacker (buff noob, helmet, pads #54) charges down the
// aisle (speed lines) and ragdolls limp off the chest plate (impact frame, shockwave). 5 [angry] The lunch lady shouts NO REFUNDS,
// hauls up a frozen calzone cannon, snipes: the calzone (frost trail) launches You across the room into the vending machine, which
// topples onto you (BOOM, cans); your sneakers stick out.
// Metres throughout (S = 3.4 units a metre). Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (metres)  ?nocm=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadVillagers, makeVillager, blinkEyes, sitAt } from '../engine/acnh.js';
import { loadAnimSet, sample, applyPose } from '../engine/anims.js';
import { model } from '../engine/library.js';
import * as T7 from '../engine/toaster769.js';
import * as SC from '../engine/school771.js';
import * as B from '../engine/toast847.js';
import * as Z from '../engine/pizza850.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep850';
const qn = (k, d) => +(Q.get(k) ?? d);
const qs = (k, d) => (Q.get(k) ? '#' + Q.get(k) : d);
const QS = 0.93;
const AV = { you: 'farm_trend_soft_boy', fresh: 'farm_trend_tech_boy', lb: 'farm_buff_noob', gojo: 'farm_gojo', yuji: 'farm_yuji', luffy: 'farm_luffy', sukuna: 'farm_sukuna', zoro: 'farm_zoro', goku: 'farm_goku' };
const LSC = qn('lsc', 1.1);
const LADY = 'claudia';
const LADY_STEP = 0.5;   // she stands on a step behind the counter (head and shoulders over it)
const VILL = [LADY, 'punchy', 'rosie', 'apollo', 'raymond'];

// ---- light: a bright school day through the left windows (the sun is the key), cool fill, pink / cyan rims
const ENV = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff2dc', hemiSky: '#f3f6ff', hemiGround: '#8a7a68' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0,
  sunDir: v3(-0.55, 0.62, 0.35), sunI: qn('sun', 2.4), hemiI: qn('hem', 0.75), amb: 0.08, envI: 0.5, bounce: 0.35, exposure: qn('ex', 1.0) };
// ---- WARM (?warm=1, or the ep850w wrapper; 2026-12-04 test for the user's "too bright, try a warm light"): a ~3200 K amber key, a
// cooler dimmer fill / sky, lower exposure, cream surfaces instead of white. Rims, grade (sat / contrast / clarity) unchanged.
const WARM = qn('warm', 1);   // on by default since final 2026-12-04 (the user: "Yes, all five warm"); ?warm=0 = the old bright look of 457
if (WARM) Object.assign(ENV, P({ sunColor: qs('wsun', '#ffd29e'), hemiSky: '#c4d2ec', hemiGround: '#6a5a48' }), { sunI: qn('sun', 2.2), hemiI: qn('hem', 0.58), amb: 0.06, envI: 0.42, bounce: 0.3, exposure: qn('ex', 0.9) });
const WT = (m, hex) => { if (WARM) m.color.set(hex); return m; };   // warm: multiply a white-ish surface down to cream
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the room (metres): x -10..10, z -7.6..7, ceiling 3.6
const RX = 10, RZ0 = -7.6, RZ1 = 7.0, CEIL = 3.6;
const AISLE = -0.6;                       // the aisle along x between the two rows
const COLS = [-6.6, -4.0, -1.4, 1.2, 3.8];
const ROWS = [-2.6, 1.4];
const PIL = v3(6.4, 0, AISLE);            // the pillar at the aisle's far end (0.7 m)
const PILW = 0.7;
const FR = v3(3.8 - Z.TB.bx, 0, 1.0);     // the freshman's seat (the -x bench of table 3.8, row 1.4), facing +x
const YOU_SEAT = v3(-6.6 + Z.TB.bx, 0, -1.95);   // You's seat at the hook (the +x bench of table -6.6, row -2.6), facing -x
const YT = v3(-6.0, 0, AISLE);            // where You throws from
const Y0 = v3(-2.7, 0, AISLE);            // You in the armour (the linebacker, the cannon)
const CTR = v3(-2.7, 0, -6.55);           // the servery counter (front face toward +z)
const VM = v3(-2.7, 0, 6.55);             // the vending machine (against the front wall, facing -z)
const L = (x, y, z) => M(x, y, z);

// ---- helpers (ep847's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.set(0, c.hipY ?? 2, 0); c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], sc = c.root.scale.x * (c.sc0 || 1), a = c.J.ua * QS * sc, b = c.J.fa * QS * sc, S0 = arm.getWorldPosition(v3());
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
function stand(c, p, yaw = 0, sc = c.lsc || LSC) { c.root.visible = true; rs(c); c.root.position.copy(L(p.x, p.y, p.z)); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); armsDown(c); c.root.updateMatrixWorld(true); }
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S / c.root.scale.x, y * S / c.root.scale.x, z * S / c.root.scale.x)); };
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = Math.atan2(Math.sin(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z)), Math.cos(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z))); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.15 * S, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.28) * k; }
function sitPose(c, k = 1) { c.legs.forEach((l) => { l.rotation.x = -1.5 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
function armsUp(c, k = 1) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0, 0, c.sx[s] * 2.6 * k); c.elbow[s].rotation.x = -0.3 * k; } }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
// seated on a bench of seat height y (metres) at p: the root lowered so the thighs rest on the seat (W.seatDrop, measured once)
function sit(c, p, yaw, seatY = Z.TB.seat) { stand(c, v3(p.x, 0, p.z), yaw); sitPose(c, 1); c.root.position.y = (seatY - c.seatDrop) * S; c.root.updateMatrixWorld(true); }
// eating: one hand bobs from the tray to the mouth
function eat(c, t, ph, side) { const k = 0.5 - 0.5 * Math.cos((t + ph) * 2.6); reach(c, side, lp3(L2W(c, 0.12 * c.sx[side], 0.82, 0.42), L2W(c, 0.05 * c.sx[side], 1.1, 0.18), k), v3(0.5 * c.sx[side], -1, 0.2)); reach(c, 1 - side, L2W(c, 0.18 * c.sx[1 - side], 0.8, 0.4), v3(0.5 * c.sx[1 - side], -1, 0)); }

// ---- the ragdoll: a ballistic path through keys [{ t, p (metres), h (apex above the straight line) }], tumbling, limbs flailing;
// after the last key it lies limp (on its back, along yawEnd) at the last point
function flail(c, a, amp = 1) {
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(Math.sin(a * 13 + s * 2) * 1.3 * amp, 0, c.sx[s] * (1.6 + Math.sin(a * 11 + s * 3) * 0.8 * amp)); c.elbow[s].rotation.x = -0.4 - 0.6 * Math.abs(Math.sin(a * 9 + s)); }
  c.legs.forEach((l, i) => { l.rotation.x = Math.sin(a * 12 + i * 2.1) * 0.9 * amp; l.rotation.z = (i ? 1 : -1) * 0.25; }); c.knee.forEach((n, i) => { n.rotation.x = 0.4 + 0.6 * Math.abs(Math.sin(a * 10 + i)); });
}
function limp(c, k = 1) {   // sprawled: arms out, legs apart, knees a little bent
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0.3 * k, 0, c.sx[s] * 1.25 * k); c.elbow[s].rotation.x = -0.35 * k; }
  c.legs.forEach((l, i) => { l.rotation.x = -0.12 * k; l.rotation.z = (i ? 1 : -1) * 0.22 * k; }); c.knee.forEach((n, i) => { n.rotation.x = (0.15 + 0.15 * i) * k; });
  c.neck.rotation.y = 0.5 * k;
}
function pathAt(keys, t) {
  if (t <= keys[0].t) return { p: keys[0].p.clone(), i: -1, u: 0 };
  for (let i = 0; i < keys.length - 1; i++) { const a = keys[i], b = keys[i + 1]; if (t <= b.t) { const u = (t - a.t) / (b.t - a.t); const p = lp3(a.p, b.p, u); p.y += 4 * (b.h ?? 0) * u * (1 - u); return { p, i, u }; } }
  return { p: keys[keys.length - 1].p.clone(), i: keys.length - 1, u: 1 };
}
// the body lying on its back: the feet at f (metres), the head toward yaw; lift = the back's height off the floor
function lie(c, f, yaw, lift = null) { stand(c, v3(f.x, 0, f.z), yaw); c.root.rotation.x = -Math.PI / 2; c.root.position.y = (lift ?? c.backH) * S + f.y * S; c.root.updateMatrixWorld(true); }

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    pizza: inLine(0, 'pizza'), bulletproof: inLine(0, 'bulletproof'), yoga: inLine(0, 'yoga'), mat: inLine(0, 'mat'),
    frisbee: inLine(1, 'frisbee'), across: inLine(1, 'across'), ricochets: inLine(1, 'ricochets'), concrete: inLine(1, 'concrete'), ragdolling: inLine(1, 'ragdolling'), three: inLine(1, 'three'), tables: inLine(1, 'tables'),
    crust: inLine(2, 'crust'), military: inLine(2, 'military-grade'), kevlar: inLine(2, 'kevlar'), you2: inLine(2, 'you'), weld: inLine(2, 'weld'), pepperoni: inLine(2, 'pepperoni'), armor: inLine(2, 'armor'),
    linebacker: inLine(3, 'linebacker'), charges: inLine(3, 'charges'), twenty: inLine(3, 'twenty'), ragdolls: inLine(3, 'ragdolls'), limp: inLine(3, 'limp'), mozzarella: inLine(3, 'mozzarella'),
    screams: inLine(4, 'screams'), no: inLine(4, 'no'), refunds: inLine(4, 'refunds'),
    snipes: inLine(5, 'snipes'), frozen: inLine(5, 'frozen'), cannon: inLine(5, 'cannon'), launches: inLine(5, 'launches'), under: inLine(5, 'under'), falling: inLine(5, 'falling'), machine: inLine(5, 'machine'),
  });
  T.knock = T.bulletproof + 0.02; T.fold = T.yoga; T.flat = T.mat + 0.12;
  T.rel = T.across + 0.05; T.pil = T.concrete + 0.03; T.fhit = T.ragdolling - 0.06;
  T.b1 = T.fhit + 0.55; T.b2 = T.b1 + 0.55; T.b3 = T.b2 + 0.55; T.fland = Math.max(T.b3 + 0.5, T.tables + 0.1);
  T.stab = T.military + 0.02; T.maskDn = T.you2 + 0.1; T.torch = T.weld - 0.05; T.reveal = T.pepperoni - 0.25; T.knockA = T.armor + 0.05;
  T.run = T.charges; T.lhit = T.ragdolls - 0.05; T.lland = T.limp + 0.02;
  T.lift = T.refunds + 0.45; T.fire = T.cannon - 0.05; T.chit = T.launches - 0.03; T.vhit = T.under + 0.05; T.down = T.vhit + 0.3;
  T.tip = T.falling; T.crush = T.machine;
}

// ---- shots: [name, start, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, f: cam, pose });
  add('hook', () => 0, (u) => ({ pos: L(YOU_SEAT.x - 1.85 + 0.15 * u, 1.15, YOU_SEAT.z + 0.95 - 0.05 * u), look: L(YOU_SEAT.x - 0.15, 0.98, YOU_SEAT.z - 0.05), fov: qn('hfov', 56) }), poseHook);
  add('windup', () => T.l1 - 0.04, (u) => ({ pos: L(YT.x + 2.3 - 0.2 * u, 1.35, YT.z + 1.9), look: L(YT.x + 0.2, 1.05, YT.z), fov: 66 }), poseThrow);
  add('flight', () => T.rel + 0.12, (u, t) => { const p = discAt(t); return { pos: p.clone().add(M(-0.85, 0.22, 0.6)), look: p.clone().add(M(0.35, -0.05, 0)), fov: 60 }; }, poseFlight);
  add('pillar', () => T.pil - 0.25, (u) => ({ pos: L(PIL.x - 1.9 - 0.1 * u, 1.65, PIL.z - 1.45), look: L(PIL.x - 0.6, 1.4, PIL.z + 0.2), fov: 58 }), poseFlight);
  add('fresh', () => T.fhit - 0.12, (u, t) => { const bx = freshX(t); return { pos: L(bx + 1.0, 2.3, AISLE - 1.7), look: L(bx - 0.35, 0.8, 0.7), fov: 62 }; }, poseFresh);
  add('fork', () => T.l2 - 0.04, (u) => { const s = WB(); return { pos: L(s.x - 1.6 + 0.1 * u, 1.12, s.z + 0.55), look: L(s.x - 0.3, 0.95, s.z), fov: 54 }; }, poseFork);
  add('weld', () => T.you2 - 0.06, (u) => { const s = WB(); return { pos: L(s.x - 1.5 + 0.1 * u, 1.15, s.z + 0.95), look: L(s.x - 0.3, 0.98, s.z), fov: 58 }; }, poseWeld);
  add('armor', () => T.reveal, (u) => ({ pos: L(Y0.x + 2.7 - 0.4 * easeOut(u), 0.85 + 0.1 * u, Y0.z + 0.75), look: L(Y0.x, 1.05, Y0.z), fov: 60 }), poseArmor);
  add('charge', () => T.l3 - 0.04, (u, t) => { const lb = W.lbX ?? 5; return { pos: L(Y0.x - 2.0, 1.75, Y0.z + 0.85), look: L(lerp(Y0.x + 2.5, Math.max(Y0.x + 1.6, lb - 0.6), smooth(T.run, T.lhit, t)), 1.15, Y0.z), fov: 60 }; }, poseCharge);
  add('bounce', () => T.lhit - 0.08, (u) => ({ pos: L(Y0.x + 7.2, 2.5 - 0.2 * u, Y0.z + 1.0), look: L(Y0.x + 2.0 + 0.4 * u, 0.8, Y0.z), fov: 62 }), poseBounce);
  add('plate', () => T.mozzarella - 0.3, (u) => ({ pos: L(Y0.x + 2.3, 1.35, Y0.z + 0.9 - 0.1 * u), look: L(Y0.x, 1.05, Y0.z), fov: 60 }), posePlate);
  add('lady', () => T.l4 - 0.04, (u) => ({ pos: L(CTR.x + 0.55 - 0.1 * u, 1.55, CTR.z + 2.3 - 0.25 * u), look: L(CTR.x - 0.05, 1.3, CTR.z - 0.4), fov: 60 }), poseLady);
  add('aim', () => T.l5 - 0.04, (u, t) => { const c = W.cannonP; return { pos: c.clone().add(M(0.55, 0.32, -0.95 + 0.15 * u)), look: c.clone().add(M(-0.1, -0.05, 2.5)), fov: lerp(56, 48, easeInOut(u)) }; }, poseLady);
  add('calz', () => T.fire + 0.08, (u, t) => { const p = calzAt(t); return { pos: p.clone().add(M(0.55, 0.25, -1.1)), look: p.clone().add(M(-0.1, -0.05, 1.0)), fov: 60 }; }, poseLaunch);
  add('launch', () => T.chit, (u) => ({ pos: L(Y0.x + 3.2, 1.6, 4.6), look: L(Y0.x, 1.0, 2.6 + 0.8 * u), fov: 70 }), poseLaunch);
  add('crush', () => T.tip - 0.12, (u) => ({ pos: L(VM.x - 1.9 + 0.25 * u, 1.5 - 0.3 * u, VM.z - 4.5 + 0.3 * u), look: L(VM.x + 0.1, 0.35, VM.z - 2.2), fov: 62 }), poseLaunch);
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the background: extras eating, the lunch lady serving
function extras(t) {
  W.ex.forEach(([c, p, yaw, side, ph]) => { sit(c, p, yaw); eat(c, t, ph, side); face(c, 'neutral', t, ph); });
  W.vs.forEach(([v, p, yaw, i]) => { v.root.visible = true; v.root.position.copy(L(p.x, 0, p.z)); v.root.position.y = sitAt(v, Z.TB.seat * S); v.root.rotation.y = yaw; v.body('sit', t + i); v.face({ eyes: blinkEyes(t, 3 + i), talk: 0.5 + 0.5 * Math.sin(t * 9 + i) > 0.7 ? 0.5 : 0 }); });
  // reactions: heads turn to the action when something big happens
  const big = t > T.fhit && t < T.fhit + 3 ? FR : t > T.lhit && t < T.lhit + 3 ? Y0 : t > T.vhit ? VM : null;
  if (big) W.ex.forEach(([c]) => lookAtP(c, L(big.x, 1.0, big.z), smooth(0, 0.3, t - (big === FR ? T.fhit : big === Y0 ? T.lhit : T.vhit)) * 0.9));
}
function ladyIdle(t) {   // behind the counter, serving (a ladle bob)
  const v = W.lady; v.root.visible = true; v.root.position.copy(L(CTR.x, LADY_STEP, CTR.z - 0.75)); v.root.rotation.y = 0; v.body('idle', t); v.face({ eyes: blinkEyes(t, 7), talk: 0 }); hairnet();
}
function hairnet() { const v = W.lady; v.root.updateMatrixWorld(true); const hb = W.ladyHead(); W.net.visible = false; W.net.position.copy(hb); W.net.rotation.set(0, v.root.rotation.y, 0); }

// ---------------------------------------------------------------- the poses
// 1 the hook: You at the table, the floppy slice (droops and wobbles), the knock, the fold that springs back
function slab(t) {   // the slice's curvature through the hook
  const wob = Math.sin(t * 9) * Math.exp(-((t % 1.3)) * 1.2);
  if (t < T.knock) return -9 - 5 * wob;
  if (t < T.fold) return -6 * Math.exp(-(t - T.knock) * 6) * Math.cos((t - T.knock) * 40);
  if (t < T.flat) return 30 * smooth(T.fold, T.fold + 0.2, t);
  return 30 * Math.exp(-(t - T.flat) * 9) * Math.cos((t - T.flat) * 45);
}
function poseHook(t) {
  extras(t); ladyIdle(t);
  const c = W.you; sit(c, YOU_SEAT, -Math.PI / 2); c.torso.rotation.x = 0.05;
  const R = W.rightSide, Lh = W.leftSide, tray = W.tray0;
  // the right hand lifts the slice from the tray by one end, the left hand joins for the fold
  const lift = smooth(0.1, 0.55, t), knockK = t < T.knock - 0.18 ? 0 : t < T.knock ? smooth(T.knock - 0.18, T.knock, t) : 1 - smooth(T.knock + 0.05, T.knock + 0.3, t);
  const hp = L(YOU_SEAT.x - 0.38, Z.TB.top + 0.12 + 0.42 * lift - 0.4 * knockK, YOU_SEAT.z + 0.04);
  reach(c, R, hp, v3(0.4, -1, 0.3));
  const pz = W.pz0; pz.visible = true; const h = handOf(c, R);
  pz.position.copy(h).add(M(-0.095, -0.01, 0)); pz.rotation.set(0, 0, 0); pz.set(slab(t), 1);
  if (t >= T.fold - 0.2) { const k = smooth(T.fold - 0.2, T.fold, t) * (1 - smooth(T.flat + 0.2, T.flat + 0.5, t)); reach(c, Lh, lp3(L2W(c, 0.2 * c.sx[Lh], 0.95, 0.4), pz.position.clone().add(M(-0.08, 0.02, 0)), k), v3(0.4 * c.sx[Lh], -1, 0.2)); }
  else reach(c, Lh, L(YOU_SEAT.x - 0.4, Z.TB.top + 0.06, YOU_SEAT.z - 0.25), v3(0.4 * c.sx[Lh], -1, 0.2));
  tray.visible = true;
  const fc = t < T.knock ? 'skeptic' : t < T.fold ? 'surprised' : t < T.flat + 0.2 ? 'focused' : 'shocked';
  face(c, fc, t, 0.4); lookAtP(c, pz.position, 0.8);
}
// 2 the throw: You stands in the aisle, a backhand frisbee wind-up and release down the aisle (+x)
function discAt(t) {   // the slice's path: release -> pillar (a slight curve) -> the freshman's face
  const rel = W.relP, pil = L(PIL.x - PILW / 2 - 0.06, 1.55, PIL.z + 0.05), face_ = W.frFace;
  if (t < T.pil) { const u = clamp((t - T.rel) / (T.pil - T.rel)); const p = lp3(rel, pil, u); p.z += Math.sin(u * Math.PI) * 0.6 * S; p.y += Math.sin(u * Math.PI) * 0.25 * S; return p; }
  const u = clamp((t - T.pil) / (T.fhit - T.pil)); const p = lp3(pil, face_, u); p.y += Math.sin(u * Math.PI) * 0.2 * S; return p;
}
function poseThrow(t) {
  extras(t); ladyIdle(t);
  const c = W.you; stand(c, YT, Math.PI / 2); const R = W.rightSide, Lh = W.leftSide;
  // wind-up: the torso twists back, the slice cocked at the left hip; release: the arm whips across to the front-right
  const w = smooth(T.l1, T.rel - 0.25, t), r = smooth(T.rel - 0.22, T.rel + 0.02, t), fol = smooth(T.rel, T.rel + 0.3, t);
  c.torso.rotation.y = lerp(0, 0.9, w) - 1.6 * r; c.torso.rotation.x = 0.1 + 0.1 * r;
  const back = L2W(c, 0.25 * c.sx[Lh], 1.05, 0.0), front = L2W(c, 0.35 * c.sx[R], 1.3, 0.55), past = L2W(c, 0.55 * c.sx[R], 1.25, 0.2);
  const hp = t < T.rel ? lp3(lp3(L2W(c, 0.2 * c.sx[R], 0.95, 0.35), back, w), front, r) : lp3(front, past, fol);
  reach(c, R, hp, v3(0.3 * c.sx[R], -1, -0.2)); reach(c, Lh, L2W(c, 0.3 * c.sx[Lh], 1.1, 0.25 - 0.3 * r), v3(0.5 * c.sx[Lh], -1, 0));
  c.legs[0].rotation.x = 0.25 * r; c.legs[1].rotation.x = -0.25 * r;
  const pz = W.pz0; pz.visible = true;
  if (t < T.rel) { pz.position.copy(handOf(c, R)); pz.rotation.set(0, c.root.rotation.y + c.torso.rotation.y, 0); pz.set(0); }
  else { pz.position.copy(discAt(t)); pz.rotation.set(0.1, t * 26, 0.15); pz.set(0); }
  W.relP = W.relP0;
  face(c, t < T.rel ? 'focused' : 'grin', t, 0.4, { noBlink: t > T.rel - 0.3 && t < T.rel + 0.3 }); lookAtP(c, L(PIL.x, 1.4, PIL.z), 0.8);
}
// the freshman at his table (before the hit), the slice in flight
function freshAt(t) {
  const c = W.fresh;
  if (t < T.fhit) { sit(c, FR, Math.PI / 2); eat(c, t, 1.3, W.rightSide); face(c, t < T.fhit - 0.35 ? 'happy' : 'surprised', t, 0.2); lookAtP(c, t < T.fhit - 0.5 ? L(FR.x + 0.4, 0.8, FR.z) : discAt(t), 0.9); return; }
  ragdollFresh(t);
}
function poseFlight(t) {
  extras(t); ladyIdle(t); freshAt(t);
  const c = W.you; stand(c, YT, Math.PI / 2); c.torso.rotation.y = -0.7; reach(c, W.rightSide, L2W(c, 0.55 * c.sx[W.rightSide], 1.25, 0.2), v3(0.3, -1, 0)); face(c, 'grin', t, 0.4);
  const pz = W.pz0; pz.visible = t < T.fhit + 0.02; pz.position.copy(discAt(t)); pz.rotation.set(0.1, t * 26, 0.15); pz.set(0);
  W.chipT = T.pil;
}
// the freshman's flight: back over three tables, a bounce on each top, off into the aisle; trays and cartons kicked up
function freshX(t) { const k = W.fKeys; if (t <= k[0].t) return k[0].p.x; return pathAt(k, Math.min(t, T.fland)).p.x - (t > T.fland ? 0 : 0); }
function freshKeys() {
  const top = Z.TB.top + 0.02, z = FR.z;
  return [{ t: T.fhit, p: v3(FR.x, W.fresh.midH + 0.5, z) }, { t: T.b1, p: v3(1.2, top, z), h: 0.9 }, { t: T.b2, p: v3(-1.4, top, z - 0.05), h: 0.7 }, { t: T.b3, p: v3(-4.0, top, z - 0.15), h: 0.6 }, { t: T.fland, p: v3(-4.6, 0, AISLE + 0.15), h: 0.5 }];
}
function ragdollFresh(t) {
  const c = W.fresh, keys = W.fKeys;
  if (t < T.fland) {
    const { p, i, u } = pathAt(keys, t); stand(c, v3(p.x, 0, p.z), Math.PI / 2);
    // tumbling backwards (a back flip per hop), feet over head, flailing; at a bounce the body is flat on the table (back down)
    const a = t - T.fhit, A = [0, -0.5, -1.5, -2.5, -4.5].map((x) => x * Math.PI), j = Math.max(0, i);
    c.root.rotation.x = lerp(A[j], A[Math.min(4, j + 1)], easeInOut(u)); c.root.rotation.z = 0.2 * Math.sin(a * 5) * Math.sin(u * Math.PI);
    // the root is the feet: put the body's middle on the path
    c.root.position.copy(L(p.x, p.y, p.z)); const mid = c.midH * c.root.scale.x / LSC; c.root.updateMatrixWorld(true);
    const off = v3(0, mid * S, 0).applyEuler(c.root.rotation); c.root.position.sub(off).add(v3(0, c.backH * S, 0));
    flail(c, a * 1.3, 1); face(c, 'scream', t, 0.2, { noBlink: true });
  } else {
    const k = smooth(T.fland, T.fland + 0.25, t), bounce = 0.05 * Math.abs(Math.sin((t - T.fland) * 14)) * Math.exp(-(t - T.fland) * 9);
    lie(c, v3(-4.6 - c.midH, bounce, AISLE + 0.15), -Math.PI / 2); limp(c, 0.4 + 0.6 * k); face(c, 'shocked', t, 0.2, { closed: t > T.fland + 0.4 });
  }
}
function poseFresh(t) {
  extras(t); ladyIdle(t); freshAt(t);
  const pz = W.pz0; pz.visible = true;
  if (t < T.fhit) { pz.position.copy(discAt(t)); pz.rotation.set(0.1, t * 26, 0.15); }
  else { const a = t - T.fhit; pz.position.copy(W.frFace).add(M(0.6 * a, 0.8 * a - 2.4 * a * a, 0.3 * a)); pz.position.y = Math.max(pz.position.y, (Z.TB.top + 0.01) * S); pz.rotation.set(Math.min(a * 8, Math.PI), a * 3, 0); }
  pz.set(0);
  // the trays on the three tables jump when he hits
  W.ftrays.forEach((tr, i) => { const tb = [T.b1, T.b2, T.b3][i], a = t - tb; tr.visible = true; tr.position.copy(tr.userData.home); if (a > 0) { tr.position.add(M(-0.8 * a, Math.max(0, 1.6 * a - 4.9 * a * a), (i - 1) * 0.3 * a)); tr.rotation.set(a * 5 * (i % 2 ? 1 : -1), 0, a * 4); if (tr.position.y < tr.userData.home.y) tr.position.y = tr.userData.home.y; } else tr.rotation.set(0, 0, 0); });
}
// 3 the fork, the weld, the armour: You at table -1.4? no: the +x bench of table -4.0, row -2.6 (the bench edge at Y0.x - 0.1)
const WB = () => v3(-4.0 + Z.TB.bx, 0, -1.95);   // the weld seat
function poseFork(t) {
  extras(t); ladyIdle(t);
  const c = W.you, s = WB(); sit(c, s, -Math.PI / 2); c.torso.rotation.x = 0.2;
  const pz = W.pz1; pz.visible = true; pz.position.copy(L(s.x - 0.42, Z.TB.top + 0.01, s.z)); pz.rotation.set(0, Math.PI / 2, 0); pz.set(0);
  const R = W.rightSide, st = smooth(T.stab - 0.25, T.stab, t), bend = smooth(T.stab, T.stab + 0.12, t);
  const tipTarget = L(s.x - 0.42, Z.TB.top + 0.02 + 0.2 * (1 - st), s.z);
  reach(c, R, tipTarget.clone().add(M(0.12, 0.08, 0)), v3(0.4 * c.sx[R], -1, 0.3));
  const f = W.fork; f.visible = true; const h = handOf(c, R); f.position.copy(h); f.lookAt(tipTarget); f.rotateY(-Math.PI / 2); f.bend(bend);
  reach(c, W.leftSide, L(s.x - 0.42, Z.TB.top + 0.04, s.z - 0.25), v3(0.4, -1, 0.2));
  face(c, t < T.stab ? 'focused' : t < T.kevlar ? 'shocked' : 'grin', t, 0.4); lookAtP(c, tipTarget, 0.9);
}
function poseWeld(t) {
  extras(t); ladyIdle(t);
  const c = W.you, s = WB(); sit(c, s, -Math.PI / 2); c.torso.rotation.x = 0.22;
  const stk = W.stack; stk.visible = true; stk.position.copy(L(s.x - 0.42, Z.TB.top + 0.0, s.z));
  const md = smooth(T.maskDn - 0.1, T.maskDn + 0.1, t); W.mask.visible = md > 0.5; W.mask.scale.setScalar(1 + 0.15 * (1 - smooth(T.maskDn, T.maskDn + 0.12, t)));
  const R = W.rightSide, on = t > T.torch, k = Math.sin(t * 7) * 0.06;
  const tip = L(s.x - 0.42 + k, Z.TB.top + 0.11, s.z + 0.08 * Math.sin(t * 4));
  reach(c, R, tip.clone().add(M(0.22, 0.06, 0.02)), v3(0.4 * c.sx[R], -1, 0.3));
  const tc = W.torch; tc.visible = true; tc.position.copy(handOf(c, R)); tc.lookAt(tip); tc.rotateY(-Math.PI / 2); tc.flame(on ? 1 : 0);
  reach(c, W.leftSide, L(s.x - 0.4, Z.TB.top + 0.05, s.z - 0.25), v3(0.4, -1, 0.2));
  W.weldOn = on; W.weldP = tip;
  face(c, 'focused', t, 0.4); lookAtP(c, tip, 0.9);
}
function armourOn(c) { W.armour.visible = true; W.armour.userData.n; }
function poseArmor(t) {
  extras(t); ladyIdle(t);
  const c = W.you; stand(c, Y0, Math.PI / 2 + 0.25); armourOn(c); 
  const kn = T.knockA, R = W.rightSide, Lh = W.leftSide;
  const a = t < kn - 0.2 ? 0 : t < kn + 0.4 ? Math.abs(Math.sin((t - kn + 0.2) * Math.PI / 0.3)) : 0;
  reach(c, R, L2W(c, 0.1 * c.sx[R], 1.3, 0.25 + 0.12 * a), v3(0.5 * c.sx[R], -1, 0)); reach(c, Lh, L2W(c, 0.3 * c.sx[Lh], 0.98, 0.05), v3(0.6 * c.sx[Lh], -1, 0));
  c.torso.rotation.x = -0.05; face(c, 'smug', t, 0.5); lookAtP(c, L(Y0.x + 3, 1.3, Y0.z + 1), 0.6);
}
// 4 the linebacker: a three-point stance at the far end, the charge down the aisle, the hit, limp
function lbX(t) {   // his x along the aisle: still until T.run, then accelerating into the contact at Y0.x + 0.62
  const x0 = 5.2, x1 = Y0.x + 0.62, d = x0 - x1, D = T.lhit - T.run;
  if (t < T.run) return x0; const u = clamp((t - T.run) / D); return x0 - d * (0.45 * u * u + 0.55 * u);
}
function poseCharge(t) {
  extras(t); ladyIdle(t);
  const c = W.you; stand(c, Y0, Math.PI / 2); armourOn(c);  c.torso.rotation.x = -0.06;
  reach(c, W.rightSide, L2W(c, 0.3 * c.sx[W.rightSide], 0.95, 0.05), v3(0.6, -1, 0)); reach(c, W.leftSide, L2W(c, 0.3 * c.sx[W.leftSide], 0.95, 0.05), v3(0.6, -1, 0));
  face(c, t < T.twenty ? 'smug' : 'neutral', t, 0.5);
  const lb = W.lb, x = lbX(t); W.lbX = x; gear(true);
  if (t < T.run) { stand(lb, v3(x, 0, Y0.z), -Math.PI / 2); lb.torso.rotation.x = 0.7; lb.legs[0].rotation.x = -0.9; lb.knee[0].rotation.x = 1.4; lb.legs[1].rotation.x = 0.3; lb.knee[1].rotation.x = 0.8; lb.root.position.y -= 0.25 * S;
    reach(lb, W.rightSide, L(x - 0.55, 0.02, Y0.z - 0.15), v3(0, -1, 0)); face(lb, 'angry', t, 0.3); }
  else { stand(lb, v3(x, 0, Y0.z), -Math.PI / 2); applyPose(lb, sample('ss_run', (t - T.run) * 1.25, { loop: true }), { travel: 0 }); lb.torso.rotation.x += 0.25; face(lb, 'fury', t, 0.3, { noBlink: true }); }
  lookAtP(c, lb.root.position.clone().add(M(0, 1.5, 0)), 0.7);
}
function gear(on) { W.helm.visible = on; W.pads.visible = on; }
function lbKeys() { const x = Y0.x + 0.62; return [{ t: T.lhit, p: v3(x, 0.9, Y0.z) }, { t: T.lland, p: v3(x + 3.2, 0.0, Y0.z + 0.1), h: 1.3 }]; }
function poseBounce(t) {
  extras(t); ladyIdle(t);
  const c = W.you; stand(c, Y0, Math.PI / 2); armourOn(c); 
  const rec = t > T.lhit ? 0.06 * Math.exp(-(t - T.lhit) * 8) * Math.sin((t - T.lhit) * 40) : 0; c.torso.rotation.x = -0.06 + rec;
  reach(c, W.rightSide, L2W(c, 0.3 * c.sx[W.rightSide], 0.95, 0.05), v3(0.6, -1, 0)); reach(c, W.leftSide, L2W(c, 0.3 * c.sx[W.leftSide], 0.95, 0.05), v3(0.6, -1, 0));
  face(c, t < T.lhit ? 'neutral' : 'smug', t, 0.5);
  const lb = W.lb; gear(true);
  if (t < T.lhit) { stand(lb, v3(lbX(t), 0, Y0.z), -Math.PI / 2); applyPose(lb, sample('ss_run', (t - T.run) * 1.25, { loop: true }), { travel: 0 }); lb.torso.rotation.x += 0.25; face(lb, 'fury', t, 0.3, { noBlink: true }); }
  else if (t < T.lland) { const { p, u } = pathAt(W.lKeys, t); stand(lb, v3(p.x, 0, p.z), -Math.PI / 2); lb.root.rotation.x = -easeInOut(u) * Math.PI * 2.5;
    lb.root.position.copy(L(p.x, p.y, p.z)); const off = v3(0, lb.midH * S * 1.0, 0).applyEuler(lb.root.rotation); lb.root.position.sub(off).add(v3(0, lb.backH * S, 0));
    flail(lb, (t - T.lhit) * 0.6, 0.35); face(lb, 'shocked', t, 0.3, { closed: true }); }
  else { const b = 0.08 * Math.abs(Math.sin((t - T.lland) * 12)) * Math.exp(-(t - T.lland) * 7); lie(lb, v3(Y0.x + 3.82 - lb.midH, b, Y0.z + 0.1), -Math.PI / 2); limp(lb, 1); face(lb, 'shocked', t, 0.3, { closed: true }); }
  lookAtP(c, lb.root.position.clone().add(M(0, 0.6, 0)), 0.6);
}
function posePlate(t) {
  extras(t); ladyIdle(t);
  const c = W.you; stand(c, Y0, Math.PI / 2 + 0.3); armourOn(c); 
  const R = W.rightSide, br = Math.sin((t - T.mozzarella) * 9);   // brushing the dust off the chest plate
  reach(c, R, L2W(c, 0.08 * c.sx[R] + 0.06 * br, 1.25, 0.32), v3(0.5 * c.sx[R], -1, 0)); reach(c, W.leftSide, L2W(c, 0.3 * c.sx[W.leftSide], 0.98, 0.05), v3(0.6, -1, 0));
  face(c, 'smug', t, 0.5); c.neck.rotation.x = 0.25;
  const lb = W.lb; gear(true); lie(lb, v3(Y0.x + 3.82 - lb.midH, 0, Y0.z + 0.1), -Math.PI / 2); limp(lb, 1); face(lb, 'shocked', t, 0.3, { closed: true });
}
// 5 the lunch lady: NO REFUNDS, the cannon comes up onto the counter, she aims and fires
function poseLady(t) {
  extras(t);
  const v = W.lady; v.root.visible = true; v.root.position.copy(L(CTR.x, LADY_STEP, CTR.z - 0.75)); v.root.rotation.y = 0;
  const shout = t > T.screams - 0.1 && t < T.refunds + 0.5;
  if (t < T.lift - 0.2) v.body(t > T.no - 0.05 && t < T.no + 0.9 ? 'react_big' : 'talk', t > T.no - 0.05 ? t - T.no + 0.05 : t, { loop: !(t > T.no - 0.05 && t < T.no + 0.9) });
  else v.body('idle', t);
  const talk = shout ? 0.6 + 0.4 * Math.abs(Math.sin(t * 13)) : 0;
  v.face({ eyes: 'angry', talk: t > T.no - 0.05 && t < T.refunds + 0.55 ? 1 : talk }); hairnet();
  // the cannon: up from below the counter, swung onto it; aims at You and recoils on the shot
  const up = smooth(T.lift - 0.2, T.lift + 0.25, t), cn = W.cannon; cn.visible = up > 0;
  const base = W.cannonP.clone(); base.y -= (1 - up) * 1.0 * S; cn.position.copy(base);
  const aimP = L(Y0.x, 1.2, Y0.z), yaw = Math.atan2(aimP.x - base.x, aimP.z - base.z), pitch = Math.atan2(aimP.y - base.y, Math.hypot(aimP.x - base.x, aimP.z - base.z));
  const rec = t > T.fire ? 0.25 * Math.exp(-(t - T.fire) * 6) : 0; cn.aim(yaw, pitch + rec + (1 - up) * 0.6);
  W.lbX = 99;
  // You far down the room in the armour
  const c = W.you; stand(c, Y0, Math.PI); armourOn(c);  face(c, t < T.fire ? 'skeptic' : 'shocked', t, 0.5);
  reach(c, W.rightSide, L2W(c, 0.3 * c.sx[W.rightSide], 0.95, 0.05), v3(0.6, -1, 0)); reach(c, W.leftSide, L2W(c, 0.3 * c.sx[W.leftSide], 0.95, 0.05), v3(0.6, -1, 0));
  if (W.shName === 'aim' && t > T.fire) { const z = W.calz; z.visible = true; z.position.copy(calzAt(t)); z.rotation.set(0, 0, t * 20); }
}
function calzAt(t) { const a = W.muzzleP, b = L(Y0.x, 1.25, Y0.z - 0.25); const u = clamp((t - T.fire) / (T.chit - T.fire)); return lp3(a, b, u); }
// You's flight: from the hit, back down the corridor between the tables, into the vending machine; then on the floor, then crushed
function youKeys() { return [{ t: T.chit, p: v3(Y0.x, 1.0, Y0.z) }, { t: T.vhit, p: v3(VM.x, 0.9, VM.z - W.vmD - 0.18), h: 0.6 }, { t: T.down, p: v3(VM.x, 0, VM.z - W.vmD - 0.3), h: 0.05 }]; }
function vmAngle(t) { if (t < T.vhit) return 0; if (t < T.tip) return -0.06 * Math.sin((t - T.vhit) * 18) * Math.exp(-(t - T.vhit) * 6); const u = clamp((t - T.tip) / (T.crush - T.tip)); return Math.PI / 2 * u * u - (t > T.crush ? 0.04 * Math.exp(-(t - T.crush) * 10) * Math.abs(Math.sin((t - T.crush) * 30)) : 0) - 0.03 * clamp((t - T.crush) * 20); }
function poseLaunch(t) {
  extras(t); poseLadyHold(t);
  const c = W.you; armourOn(c); 
  const fz = VM.z - W.vmD;   // the machine's front face (z)
  if (t < T.chit) { stand(c, Y0, Math.PI); face(c, 'shocked', t, 0.5, { noBlink: true }); armsUp(c, 0.3); const z = W.calz; z.visible = true; z.position.copy(calzAt(t)); z.rotation.set(0, 0, t * 20); }
  else if (t < T.vhit) { const { p, u } = pathAt(W.yKeys, t); stand(c, v3(p.x, 0, p.z), Math.PI); c.root.rotation.x = 0.5 * u; c.root.position.copy(L(p.x, p.y - 0.85, p.z)); flail(c, (t - T.chit) * 1.4, 0.8); face(c, 'scream', t, 0.5, { noBlink: true });
    const z = W.calz; z.visible = true; z.position.copy(handOf(c, 0).lerp(handOf(c, 1), 0.5)).setY(L(0, p.y + 0.05, 0).y).add(M(0, 0, -0.25)); z.rotation.set(0, 0, 0); }
  else { // slides down the machine's face onto your back (feet forward), then the machine comes down: squashed flat, sneakers out
    const th = Math.PI / 2 * smooth(T.vhit + 0.05, T.vhit + 0.5, t), sl = smooth(T.vhit + 0.3, T.tip + 0.3, t);
    const ang = vmAngle(t), sq = smooth(Math.PI / 2 * 0.62, Math.PI / 2, ang), H = c.height;
    stand(c, v3(VM.x, 0, fz - c.backH - 0.75 * sl - H * Math.sin(th)), Math.PI); limp(c, 0.4 + 0.6 * sl);
    c.root.rotation.x = -th; c.root.position.y = c.backH * Math.sin(th) * (1 - 0.7 * sq) * S;
    if (sq > 0) c.root.scale.z = c.root.scale.x * (1 - 0.7 * sq);
    face(c, ang > 0.3 ? 'scared' : 'shocked', t, 0.5, { closed: t < T.tip, noBlink: ang > 0.3 });
    if (t > T.crush) { const tw = (t > T.crush + 0.9 && t < T.crush + 1.4) ? Math.max(0, Math.sin((t - T.crush - 0.9) * 18)) : 0; c.legs[0].rotation.x = -0.12 + 0.35 * tw; }
  }
  // the machine: rocks on the hit, tips forward about its front-bottom edge, slams down
  const vm = W.vmPivot, a = vmAngle(t); vm.rotation.x = -a;
}
function poseLadyHold(t) {
  const v = W.lady; v.root.visible = true; v.root.position.copy(L(CTR.x, LADY_STEP, CTR.z - 0.75)); v.root.rotation.y = 0; v.body('cheer', t - T.chit, { loop: true }); v.face({ eyes: 'angry', talk: 0 }); hairnet();
  const cn = W.cannon; cn.visible = true; cn.position.copy(W.cannonP); const aimP = L(Y0.x, 1.2, Y0.z); cn.aim(Math.atan2(aimP.x - W.cannonP.x, aimP.z - W.cannonP.z), 0.02);
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const sl = [], dl = [], dbr = [], cans = [];
  const sh = W.shName;
  // the pillar hit: concrete chips and dust
  if ((sh === 'pillar' || sh === 'flight') && t >= T.pil) { const p = L(PIL.x - PILW / 2, 1.55, PIL.z + 0.05);
    for (let j = 0; j < 50; j++) { const a = hash(j + 3) * 6.283; dbr.push({ t0: T.pil, pos: p, vel: M(-1.5 - 2 * hash(j), 0.6 + 2.2 * hash(j + 1), Math.cos(a) * 1.6), dur: 1.4, size: (0.015 + 0.025 * hash(j + 2)) * S, color: j % 3 ? '#a9a7a1' : '#d6d3cc', spin: 9, floor: 0.01 }); }
    for (let j = 0; j < 10; j++) dl.push({ t0: T.pil + j * 0.01, pos: p, vel: M(-0.6 - 0.4 * hash(j), 0.2 * hash(j + 1), (hash(j + 2) - 0.5) * 0.8), dur: 1.2, size: 0.2 * S, grow: 2, alpha: 0.45, color: '#d8d4cc' }); }
  // the freshman: crumbs at the face hit, milk cartons and tray food off each table
  if (sh === 'fresh') {
    if (t >= T.fhit) for (let j = 0; j < 24; j++) dbr.push({ t0: T.fhit, pos: W.frFace, vel: M(-0.5 - hash(j), 0.8 + 1.5 * hash(j + 1), (hash(j + 2) - 0.5) * 1.5), dur: 1.2, size: 0.018 * S, color: j % 2 ? '#ffc13a' : '#b3261e', spin: 8, floor: (Z.TB.top) * S });
    [T.b1, T.b2, T.b3].forEach((tb, i) => { if (t < tb) return; const p = L([1.2, -1.4, -4.0][i], Z.TB.top + 0.05, FR.z);
      for (let j = 0; j < 18; j++) dbr.push({ t0: tb, pos: p, vel: M(-0.5 - 1.5 * hash(j + i * 20), 1.5 + 2 * hash(j + 1 + i * 20), (hash(j + 2 + i * 20) - 0.5) * 2.5), dur: 1.6, size: (0.03 + 0.03 * hash(j + 3)) * S, sx: j % 3 ? 1 : 1, sy: j % 3 ? 0.25 : 1.4, sz: 1, color: ['#ffc13a', '#f4f4f4', '#6fbf3a', '#2c7be5', '#ff8a3a'][j % 5], spin: 10, floor: 0.02 });
      for (let j = 0; j < 6; j++) dl.push({ t0: tb, pos: p, vel: M((hash(j) - 0.5) * 0.8, 0.3, (hash(j + 1) - 0.5) * 0.8), dur: 0.9, size: 0.25 * S, grow: 1.5, alpha: 0.35, color: '#f6f2ea' }); });
    if (t >= T.fland) for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283; dl.push({ t0: T.fland, pos: L(-5.4, 0.1, AISLE + 0.1), vel: M(Math.cos(a) * 0.7, 0.15, Math.sin(a) * 0.7), dur: 1.2, size: 0.3 * S, grow: 1.6, alpha: 0.4, color: '#e8e2d6' }); }
  }
  // the weld: blue-white sparks and a little smoke
  if (sh === 'weld' && W.weldOn) { const p = W.weldP;
    for (let j = 0; j < 140; j++) { const t0 = T.torch + (j % 70) * 0.025; const a = hash(j) * 6.283; sl.push({ t0, pos: p, vel: M(Math.cos(a) * (0.6 + hash(j + 2)), 0.5 + hash(j + 1) * 1.6, Math.sin(a) * (0.6 + hash(j + 2))), dur: 0.45 + 0.3 * hash(j + 3), size: 0.005 * S, color: j % 3 ? '#cfe6ff' : '#fff6e0', streak: 0.02 }); }
    for (let j = 0; j < 20; j++) dl.push({ t0: T.torch + j * 0.08, pos: p, vel: M(0.05, 0.35, 0), dur: 1.2, size: 0.08 * S, grow: 2.5, alpha: 0.3, color: '#d8dde4' }); }
  // the armour knock: a dust puff off the plate
  if (sh === 'bounce' && t >= T.lhit) { const p = L(Y0.x + 0.35, 1.25, Y0.z);
    for (let j = 0; j < 40; j++) { const a = hash(j + 9) * 6.283; dbr.push({ t0: T.lhit, pos: p, vel: M(1 + 2.5 * hash(j), 0.8 + 2 * hash(j + 1), Math.cos(a) * 1.8), dur: 1.4, size: (0.015 + 0.03 * hash(j + 2)) * S, color: j % 2 ? '#ffc13a' : '#b3261e', spin: 9, floor: 0.02 }); }
    for (let j = 0; j < 16; j++) { const a = j / 16 * 6.283; dl.push({ t0: T.lhit, pos: p, vel: M(0.3 + Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.0), dur: 0.8, size: 0.2 * S, grow: 1.5, alpha: 0.35, color: '#fff4dc' }); }
    if (t >= T.lland) for (let j = 0; j < 12; j++) { const a = j / 12 * 6.283; dl.push({ t0: T.lland, pos: L(Y0.x + 4.6, 0.1, Y0.z), vel: M(Math.cos(a) * 0.9, 0.2, Math.sin(a) * 0.6), dur: 1.3, size: 0.35 * S, grow: 1.6, alpha: 0.4, color: '#e8e2d6' }); } }
  // the cannon: a frost blast at the muzzle, the calzone's frost trail
  if ((sh === 'aim' || sh === 'calz') && t >= T.fire) { const m = W.muzzleP;
    for (let j = 0; j < 26; j++) { const a = hash(j + 1) * 6.283; dl.push({ t0: T.fire + j * 0.004, pos: m, vel: M(Math.cos(a) * 0.6, Math.sin(a) * 0.4 + 0.1, 1.2 + hash(j) * 1.5), dur: 1.0, size: 0.22 * S, grow: 2.2, alpha: 0.6, color: '#e8f6ff' }); }
    for (let j = 0; j < 40; j++) { const tt = T.fire + j * 0.012; if (tt > t) break; dl.push({ t0: tt, pos: calzAt(tt), vel: M((hash(j) - 0.5) * 0.2, 0.05, 0), dur: 0.7, size: 0.1 * S, grow: 1.8, alpha: 0.55, color: '#dff2ff' }); }
    for (let j = 0; j < 50; j++) { const a = hash(j + 40) * 6.283; sl.push({ t0: T.fire + (j % 10) * 0.01, pos: m, vel: M(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 2 + 2 * hash(j)), dur: 0.5, size: 0.006 * S, color: '#e8f8ff', streak: 0.015, g: 2 * S }); } }
  // the calzone hit: frost burst off the chest plate
  if ((sh === 'calz' || sh === 'launch') && t >= T.chit) { const p = L(Y0.x, 1.25, Y0.z - 0.2);
    for (let j = 0; j < 20; j++) { const a = j / 20 * 6.283; dl.push({ t0: T.chit, pos: p, vel: M(Math.cos(a) * 1.0, Math.sin(a) * 1.0, -0.3), dur: 0.9, size: 0.25 * S, grow: 1.8, alpha: 0.6, color: '#e8f6ff' }); }
    for (let j = 0; j < 40; j++) { const a = hash(j + 70) * 6.283; dbr.push({ t0: T.chit, pos: p, vel: M(Math.cos(a) * 2, 1 + 2 * hash(j), -1 - 2 * hash(j + 1)), dur: 1.3, size: (0.012 + 0.02 * hash(j + 2)) * S, color: '#eaf6ff', spin: 9, floor: 0.02 }); } }
  // the machine: the hit dust, the crash (dust ring, cans everywhere)
  if (sh === 'launch' || sh === 'crush') {
    if (t >= T.vhit) { const p = L(VM.x, 1.0, VM.z - W.vmD); for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283; dl.push({ t0: T.vhit, pos: p, vel: M(Math.cos(a) * 0.8, Math.sin(a) * 0.6, -0.2), dur: 1.0, size: 0.25 * S, grow: 1.5, alpha: 0.4, color: '#efeae0' }); } }
    if (t >= T.crush) { const fz = VM.z - W.vmD - W.vmH * 0.5;
      for (let j = 0; j < 26; j++) { const a = j / 26 * 6.283; dl.push({ t0: T.crush + hash(j) * 0.05, pos: L(VM.x + Math.cos(a) * 0.6, 0.15, fz + Math.sin(a) * 1.0), vel: M(Math.cos(a) * 1.8, 0.3 + 0.4 * hash(j), Math.sin(a) * 1.8), dur: 2.0, size: 0.45 * S, grow: 2, alpha: 0.55, color: '#ece6da' }); }
      for (let j = 0; j < 46; j++) { const a = hash(j + 90) * 6.283, sp = 1.5 + 3.5 * hash(j + 91); cans.push({ t0: T.crush + hash(j + 92) * 0.06, pos: L(VM.x + (hash(j) - 0.5) * 0.7, 0.3, fz + (hash(j + 1) - 0.5) * 1.4), vel: M(Math.cos(a) * sp, 1.5 + 3 * hash(j + 93), Math.sin(a) * sp * 0.8 - 1.0), dur: 3.5, size: 1, sx: 0.065 * S, sy: 0.12 * S, sz: 0.065 * S, color: ['#e53935', '#2c7be5', '#43a047', '#fdd835', '#ff7043', '#8e24aa'][j % 6], spin: 6, floor: 0.033 * S, g: 9.8 * S }); } }
  }
  W.sparks.set(t, sl); W.dust.set(t, dl); W.debris.set(t, dbr); W.cans.set(t, cans);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name;
  applyEnv(ctx, ENV); ctx.sky.visible = true; ctx.sky.mesh.visible = false;
  for (const c of W.cast) { c.root.visible = false; }
  for (const o of W.props) o.visible = false;
  for (const v of W.vill) v.root.visible = false;
  W.weldOn = false; W.mask.visible = false; W.armour.visible = false;
  W.vmPivot.rotation.x = 0;
  W.ftrays.forEach((tr) => { tr.visible = true; tr.position.copy(tr.userData.home); tr.rotation.set(0, 0, 0); });
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(o[0], o[1], o[2]), look: L(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const shk = (a, k, d = 4) => (t > a ? k * Math.exp(-(t - a) * d) : 0);
  const shake = W.shName === 'pillar' ? shk(T.pil, 0.5) : W.shName === 'fresh' ? Math.max(shk(T.fhit, 0.5), shk(T.b1, 0.3, 6), shk(T.b2, 0.3, 6), shk(T.b3, 0.3, 6)) : W.shName === 'bounce' ? shk(T.lhit, 0.9) : W.shName === 'hook' ? shk(T.knock, 0.35, 9) : W.shName === 'crush' ? shk(T.crush, 1.1, 3) : W.shName === 'launch' ? shk(T.vhit, 0.5) : W.shName === 'calz' ? shk(T.chit, 0.6) : 0;
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the pink / cyan rims (behind the subject, left and right of the camera's view)
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimP.intensity = qn('rimp', 1.4); W.rimC.intensity = qn('rimc', 1.4); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const impactAt = (a, at, mode) => { if (t >= a && t < a + 2 / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; } };
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  const scr = (p) => { const q = p.clone().project(cam); return { cx: 0.5 + q.x * 0.5, cy: 0.5 - q.y * 0.5 }; };
  if (W.shName === 'hook' && t > T.knock && t < T.knock + 0.25) afx = { focus: 0.5 * (1 - (t - T.knock) / 0.25), ...scr(W.pz0.position) };
  if (W.shName === 'windup' && t > T.rel - 0.25) afx = { streak: 0.6 * (1 - smooth(T.rel + 0.05, T.rel + 0.2, t)), angle: 0 };
  if (W.shName === 'flight') afx = { streak: 0.55, angle: 0.05 };
  if (W.shName === 'pillar') { const at = L(PIL.x - PILW / 2, 1.55, PIL.z); impactAt(T.pil, at, 1); shock(T.pil + 0.02, at, 0.05, 0.45); if (t > T.pil && t < T.pil + 0.3) afx = { focus: 0.7 * (1 - (t - T.pil) / 0.3), ...scr(at) }; else if (t < T.pil) afx = { streak: 0.5, angle: 0.0 }; }
  if (W.shName === 'fresh') { impactAt(T.fhit, W.frFace, 2); shock(T.fhit + 0.02, W.frFace, 0.05, 0.45); if (t < T.b3 + 0.3 && t > T.fhit) afx = { streak: 0.45, angle: 0.15 }; }
  if (W.shName === 'fork' && t > T.kevlar && t < T.kevlar + 0.45) afx = { focus: 0.55, ...scr(W.pz1.position) };
  if (W.shName === 'weld' && W.weldOn) { W.weldLight.intensity = qn('weldl', 5) * (0.6 + 0.4 * Math.sin(t * 77) * Math.sin(t * 31)); W.weldLight.position.copy(W.weldP).add(M(0, 0.08, 0.05)); } else W.weldLight.intensity = 0;
  if (W.shName === 'armor' && t > T.knockA - 0.05 && t < T.knockA + 0.5) afx = { focus: 0.5, cx: 0.5, cy: 0.42 };
  if (W.shName === 'charge' && t > T.run) afx = { streak: 0.35 + 0.35 * smooth(T.run, T.lhit, t), angle: 0.0 };
  if (W.shName === 'bounce') { const at = L(Y0.x + 0.4, 1.25, Y0.z); impactAt(T.lhit, at, 1); shock(T.lhit + 0.02, at, 0.07, 0.6); flash = t > T.lhit && t < T.lhit + 0.07 ? 0.35 : 0; if (t > T.lhit && t < T.lhit + 0.6) afx = { focus: 0.8 * (1 - (t - T.lhit) / 0.6), ...scr(at) }; else if (t < T.lhit) afx = { streak: 0.6, angle: 0 }; }
  if (W.shName === 'lady' && t > T.no - 0.05 && t < T.refunds + 0.6) afx = { focus: 0.75, cx: 0.5, cy: 0.4 };
  if (W.shName === 'aim') { const fl = t >= T.fire && t < T.fire + 0.08; flash = fl ? 0.3 : 0; W.muzLight.intensity = fl ? 8 : 0; W.muzLight.position.copy(W.muzzleP); if (t > T.fire) afx = { focus: 0.6 * Math.exp(-(t - T.fire) * 3), ...scr(W.muzzleP) }; else afx = { focus: 0.3 * smooth(T.snipes, T.fire, t), cx: 0.5, cy: 0.5 }; } else W.muzLight.intensity = 0;
  if (W.shName === 'calz') { afx = { streak: 0.6, angle: Math.PI / 2 }; const at = L(Y0.x, 1.25, Y0.z); impactAt(T.chit, at, 2); shock(T.chit + 0.02, at, 0.06, 0.5); }
  if (W.shName === 'launch') { if (t < T.vhit) afx = { streak: 0.5, angle: 0.0 }; else if (t < T.vhit + 0.35) afx = { focus: 0.6 * (1 - (t - T.vhit) / 0.35), ...scr(L(VM.x, 1.0, VM.z - W.vmD)) }; }
  if (W.shName === 'crush') { const at = L(VM.x, 0.3, VM.z - W.vmD - W.vmH * 0.5); impactAt(T.crush, at, 1); shock(T.crush + 0.02, at, 0.08, 0.7); flash = t >= T.crush && t < T.crush + 0.06 ? 0.3 : 0; if (t > T.crush && t < T.crush + 0.7) afx = { focus: 0.7 * (1 - (t - T.crush) / 0.7), ...scr(at) }; }
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#ffffff', shadowSpan: 9, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV), models: ['pf_vending_machine'] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'sad', 'angry', 'fury', 'scared', 'bored', 'blink']);
  await loadPF(['servery-counter-3afbb9', 'serving-tray-a1cf27', 'wall-clock-0c555c', 'pendant-strip-light-a7006f', 'tray-cubby-unit-87c1e4', 'wire-trash-basket-269c1c', 'locker-bank-1784b8']);
  await loadVillagers(VILL);
  await loadAnimSet('fight_set');
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, lsc = LSC) => { const c = makeCharacter({ avatar: av, alti, caustic: false, scale: QS }); c.alti = !!alti; c.lsc = lsc; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true); W.fresh = mk(AV.fresh, true, LSC * 0.95); W.lb = mk(AV.lb, true, LSC * 1.18);
  const exA = ['gojo', 'yuji', 'luffy', 'sukuna', 'zoro', 'goku'].map((k) => mk(AV[k], false));
  U.skinGlow = 0.1;
  W.cast = [W.you, W.fresh, W.lb, ...exA];
  for (const c of W.cast) {
    rs(c); c.root.position.set(0, 0, 0); c.root.scale.setScalar(c.lsc); c.root.updateMatrixWorld(true);
    c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
    // measured once: the body's middle height and half depth (metres), the seat drop (thigh underside above the root when seated)
    const bb = new THREE.Box3().setFromObject(c.root); c.midH = (bb.max.y + bb.min.y) / 2 / S; c.backH = (bb.max.z - bb.min.z) / 2 / S * 0.85; c.height = (bb.max.y - bb.min.y) / S;
    sitPose(c, 1); c.root.updateMatrixWorld(true); const th = new THREE.Box3(); c.legs.forEach((l) => l.children.forEach((o) => { if (o.isMesh) th.expandByObject(o); })); c.seatDrop = th.min.y / S + qn('sd', 0.0); rs(c);
  }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  W.props = []; W.lightsBy = [];
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  const room = new THREE.Group(); scene.add(room);
  const pfAt = (id, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(L(x, y, z)); room.add(m); return m; };
  const box = (mat, w, h, d, x, y, z, cast = true) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(L(x, y, z)); b.castShadow = cast; b.receiveShadow = true; room.add(b); return b; };
  W.rimP = new THREE.DirectionalLight(RIM.pink, 0); W.rimC = new THREE.DirectionalLight(RIM.cyan, 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  // ---- the CAFETERIA
  { const fl = T7.canvasTex(256, 256, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#f1ece2' : ((i * 3 + j) % 5 ? '#e1d9c8' : '#2f8fd6'); c.fillRect(i * 64, j * 64, 64, 64); c.strokeStyle = 'rgba(0,0,0,0.12)'; c.strokeRect(i * 64, j * 64, 64, 64); } c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 500; i++) c.fillRect(hash(i) * 256, hash(i + 7) * 256, 2, 2); });
    fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set(20 / 1.2, 14.6 / 1.2);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(20 * S, 14.6 * S), WT(new THREE.MeshStandardMaterial({ map: fl, roughness: 0.3 }), '#ece2cf')); floor.rotation.x = -Math.PI / 2; floor.position.copy(L(0, 0, (RZ0 + RZ1) / 2)); floor.receiveShadow = true; room.add(floor);
    const wall = T7.canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#f5e9c8'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f8fd6'; c.fillRect(0, h * 0.62, w, h * 0.06); c.fillStyle = '#e8dcb8'; c.fillRect(0, h * 0.68, w, h * 0.32); c.strokeStyle = 'rgba(120,110,90,0.35)'; c.lineWidth = 2; for (let y = h * 0.68; y < h; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = ((y / 26) % 2) * 26; x < w; x += 52) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 26); c.stroke(); } } });
    const wallP = (w, x, z, ry) => { const t2 = wall.clone(); t2.wrapS = THREE.RepeatWrapping; t2.repeat.set(w / 3.6, 1); t2.needsUpdate = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, CEIL * S), WT(new THREE.MeshStandardMaterial({ map: t2, roughness: 0.85 }), '#eee2c8')); p.position.copy(L(x, CEIL / 2, z)); p.rotation.y = ry; p.receiveShadow = true; room.add(p); return p; };
    wallP(20, 0, RZ0, 0); wallP(20, 0, RZ1, Math.PI); wallP(14.6, RX, (RZ0 + RZ1) / 2, -Math.PI / 2);
    // the left wall: big windows (the sun comes through them: the wall is a frame of boxes that cast no shadow except the mullions)
    { const wm = new THREE.MeshStandardMaterial({ color: WARM ? '#e6d5ae' : '#f5e9c8', roughness: 0.85 }), fr = new THREE.MeshStandardMaterial({ color: WARM ? '#ece0c8' : '#ffffff', roughness: 0.5 });
      box(wm, 0.1, 0.95, 14.6, -RX, 0.475, (RZ0 + RZ1) / 2, false); box(wm, 0.1, 0.6, 14.6, -RX, CEIL - 0.3, (RZ0 + RZ1) / 2, false);
      for (let z = RZ0 + 0.3; z < RZ1; z += 2.4) { const v = SC.windowView(2.1, 2.05, 'trees'); v.position.copy(L(-RX - 0.05, 1.98, z + 1.05)); v.rotation.y = Math.PI / 2; room.add(v); }
      for (let z = RZ0 + 0.3; z <= RZ1 + 0.01; z += 2.4) box(fr, 0.14, 2.05, 0.12, -RX + 0.03, 1.98, z, true);
      box(fr, 0.14, 0.08, 14.6, -RX + 0.03, 1.98, (RZ0 + RZ1) / 2, true); }
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(20 * S, 14.6 * S), new THREE.MeshStandardMaterial({ color: WARM ? '#ddd3c2' : '#f4f2ee', roughness: 0.9 })); ceil.rotation.x = Math.PI / 2; ceil.position.copy(L(0, CEIL, (RZ0 + RZ1) / 2)); room.add(ceil);
    for (let x = -7.5; x <= 7.5; x += 5) for (const z of [-4.5, -0.6, 3.5]) pfAt('pendant-strip-light-a7006f', x, CEIL - 3.0, z, { ry: Math.PI / 2 });
    // tables, trays, cartons
    const benchCols = ['#2f7fe0', '#ff7a1a', '#16b39a', '#e53935', '#8e44ff'];
    W.tables = [];
    COLS.forEach((x, i) => ROWS.forEach((z, j) => { const tb = Z.table(benchCols[(i + j * 2) % 5]); tb.position.copy(L(x, 0, z)); room.add(tb); W.tables.push(tb); if (WARM) tb.traverse((o) => { if (o.isMesh && o.material.map && !o.material.userData.warm) { o.material.color.set('#eee4d0'); o.material.userData.warm = 1; } }); }));
    W.trayIds = [];
    const trayAt = (x, z, ry, withPizza = true, i = 0) => { const g = new THREE.Group(); const tr = pf('serving-tray-a1cf27'); g.add(tr); if (withPizza) { const p = Z.pizza(); p.position.set(0.05 * S, 0.05 * S, 0); p.set(-1.5); g.add(p); } const ct = Z.carton(i % 2 ? '#e53935' : '#2c7be5'); ct.position.set(-0.15 * S, 0.04 * S, 0.06 * S); g.add(ct); g.position.copy(L(x, Z.TB.top, z)); g.rotation.y = ry; return g; };
    // the background trays (all tables but the freshman's path)
    for (const [x, z, ry] of [[-6.6, -2.3, 0.1], [-6.6, -3.2, -0.2], [-4.0, -3.0, 0.3], [-1.4, -2.1, -0.1], [-1.4, -3.3, 0.2], [1.2, -2.5, 0], [3.8, -3.1, -0.2], [3.8, -2.0, 0.1], [-6.6, 1.9, 0.2], [1.2, 2.3, -0.1], [-1.4, 2.3, 0.1], [3.8, 2.2, 0]]) room.add(trayAt(x, z, ry, true, Math.round(x + z)));
    W.tray0 = prop(trayAt(-6.6 + 0.0, -1.95, Math.PI / 2, false)); W.tray0.position.copy(L(-6.6 - 0.05, Z.TB.top, -1.95));
    W.props.splice(W.props.indexOf(W.tray0), 1); W.tray0.visible = true;
    W.ftrays = [1.2, -1.4, -4.0].map((x, i) => { const g = trayAt(x, FR.z + 0.05, 0.2 * i, true, i); g.userData.home = g.position.clone(); scene.add(g); return g; });
    // the pillar(s), the servery, the menu, NO REFUNDS, the clock, lockers, bins
    const pl = Z.pillar(CEIL, PILW); pl.position.copy(L(PIL.x, 0, PIL.z)); room.add(pl);
    const pl2 = Z.pillar(CEIL, PILW); pl2.position.copy(L(-8.8, 0, AISLE)); room.add(pl2);
    const sv = pfBox('servery-counter-3afbb9'); W.ctrTop = sv.max.y;
    for (const dx of [-2, 0, 2]) pfAt('servery-counter-3afbb9', CTR.x + dx, 0, CTR.z, { ry: 0 });
    { const sg = Z.sign('NO REFUNDS', 1.5, 0.4); sg.position.copy(L(CTR.x, 2.55, RZ0 + 0.03)); room.add(sg); const mb = Z.menuBoard(); mb.position.copy(L(CTR.x - 2.2, 2.2, RZ0 + 0.03)); room.add(mb); const mb2 = Z.menuBoard(['FRIDAY', 'PIZZA DAY', 'NO SUBS', 'NO REFUNDS']); mb2.position.copy(L(CTR.x + 2.2, 2.2, RZ0 + 0.03)); room.add(mb2); }
    pfAt('wall-clock-0c555c', 4.5, 0, RZ0 + 0.07);
    for (const x of [6.0, 7.0, 8.0]) pfAt('locker-bank-1784b8', x, 0, RZ0 + 0.28);
    pfAt('tray-cubby-unit-87c1e4', 2.0, 0, RZ0 + 0.25); pfAt('wire-trash-basket-269c1c', 3.3, 0, RZ0 + 0.5); pfAt('wire-trash-basket-269c1c', -0.6, 0, RZ1 - 0.5);
    // the toyfantv egg: a poster on the front wall
    { const tx = await new THREE.TextureLoader().loadAsync('/web/assets/eggs/roblox_song.jpg'); tx.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(0.7 * S, 0.7 * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 })); p.position.copy(L(1.0, 1.9, RZ1 - 0.02)); p.rotation.y = Math.PI; room.add(p);
      const t2 = await new THREE.TextureLoader().loadAsync('/web/assets/eggs/llamacorn.jpg'); t2.colorSpace = THREE.SRGBColorSpace; const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.7 * S, 0.7 * S), new THREE.MeshStandardMaterial({ map: t2, roughness: 0.7 })); p2.position.copy(L(RX - 0.02, 1.9, 3.0)); p2.rotation.y = -Math.PI / 2; room.add(p2);
      const tf = Z.sign('TOY FAN TV', 1.2, 0.3, '#ffd23a', '#1c1c1c'); tf.position.copy(L(-0.5, 2.7, RZ1 - 0.03)); tf.rotation.y = Math.PI; room.add(tf); }
    // the vending machine (pivot at its front-bottom edge: it falls forward toward -z)
    { const vm = model('pf_vending_machine', { height: 1.9 * S }); const bb = new THREE.Box3().setFromObject(vm), sz = bb.getSize(v3());
      W.vmRaw = [sz.x / S, sz.y / S, sz.z / S].map((x) => +x.toFixed(2));
      const yaw = qn('vmyaw', Math.PI); vm.rotation.y = yaw; const bb2 = new THREE.Box3().setFromObject(vm), s2 = bb2.getSize(v3()), c2 = bb2.getCenter(v3());
      W.vmD = s2.z / S; W.vmH = s2.y / S;
      const piv = new THREE.Group(); piv.position.copy(L(VM.x, 0, RZ1 - 0.05 - W.vmD)); room.add(piv);
      vm.position.set(-c2.x, -bb2.min.y, -bb2.max.z + W.vmD * S); piv.add(vm); W.vmPivot = piv; VM.z = RZ1 - 0.05;
      const vm2 = model('pf_vending_machine', { height: 1.9 * S }); vm2.rotation.y = yaw; const b3 = new THREE.Box3().setFromObject(vm2); vm2.position.copy(L(VM.x + 1.2, 0, RZ1 - 0.05 - W.vmD)).add(v3(-b3.getCenter(v3()).x, -b3.min.y, -b3.max.z + W.vmD * S)); room.add(vm2); }
  }
  // ---- the light: the sun through the windows is the key; a warm fill from the strip lights; shadow-free bounce
  { const fill = new THREE.PointLight(WARM ? '#ffc98c' : '#fff2dc', 0, 14 * S, 1.6); fill.position.copy(L(0, 3.2, -0.6)); fill.intensity = qn('fill', WARM ? 16 : 18); scene.add(fill);
    const coolF = WARM ? '#c6d6ff' : '#e8f0ff', f2i = qn('fill2', WARM ? 6 : 10);
    const f2 = new THREE.PointLight(coolF, f2i, 12 * S, 1.6); f2.position.copy(L(-3, 3.2, -5.0)); scene.add(f2);
    const f3 = new THREE.PointLight(coolF, f2i, 12 * S, 1.6); f3.position.copy(L(-3, 3.2, 4.5)); scene.add(f3); }
  // ---- villagers: the lunch lady behind the counter, four students at the tables
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * avH }); scene.add(v.root); v.root.visible = false; return v; });
  W.lady = W.vill[0];
  { let hbn = null; W.lady.model.traverse((o) => { if (!hbn && o.isBone && /head/i.test(o.name) && !/end|top|nub/i.test(o.name)) hbn = o; });
    console.warn('[ep850] lady head bone ' + (hbn ? hbn.name : 'none'));
    const b0 = new THREE.Box3().setFromObject(W.lady.model), hh = b0.max.y - b0.min.y;
    const off = hbn ? (() => { W.lady.model.updateMatrixWorld(true); const hp = hbn.getWorldPosition(v3()); return v3((b0.min.x + b0.max.x) / 2 - hp.x, b0.max.y - hh * qn('netd', 0.08) - hp.y, (b0.min.z + b0.max.z) / 2 - hp.z); })() : null;
    W.ladyHead = () => { if (hbn) { W.lady.model.updateMatrixWorld(true); return hbn.getWorldPosition(v3()).add(off); } const b = new THREE.Box3().setFromObject(W.lady.model); return v3((b.min.x + b.max.x) / 2, b.max.y - (b.max.y - b.min.y) * 0.24, (b.min.z + b.max.z) / 2); }; }
  W.net = prop(T7.showerCap(0.2, 0.13, 0.19)); W.net.traverse((o) => { if (o.isMesh && o.material.map) { o.material = o.material.clone(); o.material.color.set('#ffffff'); o.material.transparent = true; o.material.opacity = 0.85; } });
  W.vs = [[W.vill[1], v3(-1.4 - Z.TB.bx, 0, -3.1), Math.PI / 2, 1], [W.vill[2], v3(1.2 + Z.TB.bx, 0, -2.0), -Math.PI / 2, 2], [W.vill[3], v3(-6.6 - Z.TB.bx, 0, 2.2), Math.PI / 2, 3], [W.vill[4], v3(3.8 + Z.TB.bx, 0, -3.1), -Math.PI / 2, 4]];
  // the anime extras, seated eating (off the freshman's flight path: z 2.0+ on row 1.4, anywhere on row -2.6)
  W.ex = [[exA[0], v3(-4.0 - Z.TB.bx, 0, -2.9), Math.PI / 2, 0, 0.3], [exA[1], v3(1.2 - Z.TB.bx, 0, -3.1), Math.PI / 2, 1, 1.1], [exA[2], v3(3.8 - Z.TB.bx, 0, -2.0), Math.PI / 2, 0, 2.0],
    [exA[3], v3(-1.4 + Z.TB.bx, 0, 2.3), -Math.PI / 2, 1, 0.7], [exA[4], v3(1.2 + Z.TB.bx, 0, 2.3), -Math.PI / 2, 0, 1.6], [exA[5], v3(-4.0 + Z.TB.bx, 0, 2.2), -Math.PI / 2, 1, 2.4]];
  W.ex.forEach((e) => { e[3] = e[3] ? W.rightSide : W.leftSide; });
  // ---- props
  W.pz0 = prop(Z.pizza()); W.pz1 = prop(Z.pizza()); W.fork = prop(Z.fork()); W.torch = prop(Z.torch()); W.stack = prop(Z.stack(6));
  W.cannon = prop(Z.cannon()); W.calz = prop(Z.calzone());
  W.cannonP = L(CTR.x, W.ctrTop + 0.49, CTR.z + 0.05);
  { const cn = W.cannon; cn.position.copy(W.cannonP); const aimP = L(Y0.x, 1.2, Y0.z); cn.aim(Math.atan2(aimP.x - W.cannonP.x, aimP.z - W.cannonP.z), Math.atan2(aimP.y - W.cannonP.y, Math.hypot(aimP.x - W.cannonP.x, aimP.z - W.cannonP.z))); W.muzzleP = cn.muzzle(); }
  W.weldLight = new THREE.PointLight('#bfe0ff', 0, 2.5 * S, 1.6); scene.add(W.weldLight);
  W.muzLight = new THREE.PointLight('#dff2ff', 0, 4 * S, 1.6); scene.add(W.muzLight);
  // the freshman's face at the hit (seated pose) and the release point (You's hand at release)
  { const c = W.fresh; sit(c, FR, Math.PI / 2); c.root.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(c.head); W.frFace = hb.getCenter(v3()).add(M(0.12, 0, 0)); rs(c); }
  { const c = W.you; stand(c, YT, Math.PI / 2); c.torso.rotation.y = -0.7; c.root.updateMatrixWorld(true); W.relP0 = L2W(c, 0.35 * c.sx[W.rightSide], 1.3, 0.55); W.relP = W.relP0; rs(c); }
  W.fKeys = freshKeys(); W.lKeys = lbKeys(); W.yKeys = youKeys();
  // the welding mask on your head (a pivot at the brow: rotation.x -1.9 = flipped up)
  { const c = W.you; rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); });
    const sz = hb.getSize(v3()), top = c.head.worldToLocal(v3((hb.min.x + hb.max.x) / 2, hb.max.y - sz.y * 0.18, (hb.min.z + hb.max.z) / 2 - sz.z * 0.05));
    W.maskPivot = new THREE.Group(); W.maskPivot.position.copy(top); c.head.add(W.maskPivot); void top;
    { const hb2 = new THREE.Box3(); c.head.children.forEach((o) => { if (o.isMesh) hb2.expandByObject(o); }); if (hb2.isEmpty()) hb2.copy(hb);
      const hs2 = hb2.getSize(v3()).divide(c.head.getWorldScale(v3())); W.mask = Z.weldMask(hs2.multiplyScalar(qn('maskk', 0.62))); W.mask.position.copy(c.head.worldToLocal(hb2.getCenter(v3()))); c.head.add(W.mask); W.mask.visible = false; }
    // the armour on the torso
    W.armour = Z.armour(c); c.torso.add(W.armour); W.armour.visible = false; }
  // the linebacker's helmet and pads
  { const c = W.lb; rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); c.root.updateMatrixWorld(true);
    // the head's own meshes only (no hair / accessories), sizes in the head's local units (its world scale divided out)
    const hb = new THREE.Box3(); c.head.children.forEach((o) => { if (o.isMesh) hb.expandByObject(o); }); if (hb.isEmpty()) c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); });
    const hws = c.head.getWorldScale(v3()), hs = hb.getSize(v3()).divide(hws), hc = c.head.worldToLocal(hb.getCenter(v3()));
    console.log('[ep850] lb head', hs.toArray().map((x) => (x / S).toFixed(2)).join(','), 'scale', hws.x.toFixed(2));
    W.helm = Z.helmet(hs.multiplyScalar(qn('helmk', 1.0))); W.helm.position.copy(hc); c.head.add(W.helm);
    const tb = new THREE.Box3(); c.torso.children.forEach((o) => { if (o.isMesh) tb.expandByObject(o); }); const tws = c.torso.getWorldScale(v3()), ts = tb.getSize(v3()).divide(tws), tt = c.torso.worldToLocal(v3((tb.min.x + tb.max.x) / 2, tb.max.y, (tb.min.z + tb.max.z) / 2));
    console.log('[ep850] lb torso', ts.toArray().map((x) => (x / S).toFixed(2)).join(','));
    W.pads = Z.pads(ts); W.pads.position.copy(tt); c.torso.add(W.pads); gear(false); }
  // ---- effects
  W.sparks = B.sparks(scene, 400); W.dust = B.dustSprites(scene, 260); W.debris = B.debris(scene, 500);
  W.cans = B.debris(scene, 60, new THREE.CylinderGeometry(0.5, 0.5, 1, 14));
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;   // captions pop word to word, no opacity ramp
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  // compile everything up front (no white frame on a cut): every prop visible for one compile
  { const vis = []; scene.traverse((o) => { vis.push([o, o.visible]); o.visible = true; }); ctx.renderer.compile(scene, camera); vis.forEach(([o, v]) => { o.visible = v; }); }
  window.__ep850 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  console.warn('vm ' + JSON.stringify(W.vmRaw) + ' D ' + W.vmD.toFixed(2) + ' H ' + W.vmH.toFixed(2) + ' ctrTop ' + W.ctrTop.toFixed(2) + ' you mid/back/h/seat ' + [W.you.midH, W.you.backH, W.you.height, W.you.seatDrop].map((x) => x.toFixed(2)).join('/'));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  // rendered with --samples 1: no sub-frame accumulation
  return expose(ctx, renderAt, 2.3, T);
}
