// ep847 INV-047 "How You Invented the Pop-Up Toaster" (video-farm stories/oddtilt-originals/INV-047_popup_toaster.md: the user's
// script pack INV-042..047, section 6), ~32 s, 9:16, narrated by Brady J (tools/ep847/narr.py). Your roommate (Bro, the emo
// trend boy) toasts buttered bread on a stick over the gas ring: the flame flares, he burns his knuckles, yelps, and the slice
// lands butter-side down on the floor. You (the streetwear trend boy, welding mask up) wind iron wire round a mica board: it glows
// white and snaps into sparks. Nichrome ribbons both sides of two slots glow orange and toast both faces (Genius!: a grey freeze,
// the rig in colour). The cutaway: a bimetallic strip bends with heat and trips the latch; the carriage pops on its spring; you on
// your phone, the toaster pops by itself. Bro complains level 3 is warm bread and cranks the dial past 10; you drop in a
// freight-train spring and wire an arc welder. The slots glow like a reactor; two frames of impact, twin pink / cyan beams: two
// slices through the ceiling, the upstairs bedroom (Gojo sits up as they punch through the floor), the roof (two villagers on
// the lawn look up). Plaster dust rains on Bro's empty plate, then two golden slices flutter down onto it. toy_fan_tv pours
// coffee in the breakfast nook under the TOY FAN TV gold record plaque. Congratulations.
// Sets in metres (S = 3.4 units a metre); only the shot's set is shown. Props in engine/toast847.js; the kitchen from ep807's.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres)  ?nocm=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { loadPlate } from '../engine/nightglass.js';
import { skyRing } from '../engine/homework761.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import { phone } from '../engine/inventcar.js';
import { loadVillagers, makeVillager, blinkEyes } from '../engine/acnh.js';
import * as T7 from '../engine/toaster769.js';
import * as SC from '../engine/school771.js';
import * as B from '../engine/toast847.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep847';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: 'farm_trend_street_boy', bro: 'farm_trend_emo_boy', gojo: 'farm_gojo', tft: 'farm_toy_fan_tv' };
const LSC = qn('lsc', 1.1);       // the cast's size in the metre sets (a farm avatar ~1.55 m -> ~1.7 m)
const VILL = ['rosie', 'bob'];

// ---- light per set
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#ffe9d0', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0.02, vig: 0, saturation: 1.14, contrast: 1.06, clarity: 0.12, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };
const KITE = { ...BASE, ...P({ hemiSky: '#f4f6f2', hemiGround: '#6a6458', sunColor: '#fff4e4' }), sunDir: v3(-0.35, 0.75, -0.55), sunI: qn('ksun', 1.2), hemiI: qn('khem', 0.6), amb: 0.06, envI: 0.45, bounce: 0.35, exposure: qn('kx', 0.95) };
const BEDE = { ...KITE, ...P({ hemiSky: '#eef0ff', hemiGround: '#6a5e70' }), sunDir: v3(0.4, 0.7, -0.5) };
const OUTE = { ...BASE, sunDir: v3(0.5, 0.62, 0.6), sunI: qn('osun', 2.8), hemiI: 0.6, amb: 0.05, envI: 0.5, bounce: 0.3, exposure: qn('ox', 0.95), fogNear: 300 * S, fogFar: 2400 * S };
const ENVS = { kit: KITE, bed: BEDE, out: OUTE };
const KEYS = { kit: qn('kkey', 0.15), bed: 0.15, out: 0.18 };
const SHOTX = {};
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { kit: [0, 0], bed: [60, 0], out: [300, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lk = (x, y, z) => L('kit', x, y, z), Lb = (x, y, z) => L('bed', x, y, z), Lo = (x, y, z) => L('out', x, y, z);
const WT = 0.89;                 // the worktop's top
const HOBX = 0.45, HOBZ = -1.68; // the gas ring on the worktop
const ISL = v3(0.35, 0, 0.3);    // the island (the breakfast bar)
const TX = 0.55, TZ = qn('tz', 0.05);       // the toaster's spot on the island (and the hole above it)
const CEIL = 2.6;
const NOOK = v3(-1.85, 0, -1.15); // the breakfast nook (back-left corner)

// ---- helpers (ep807's)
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
// a prop held in a hand: placed at the hand, oriented by a world quaternion
function hold(o, c, side, off = v3(0, 0, 0), q = null) { const h = handOf(c, side); o.visible = true; o.position.copy(h).add(off); if (q) o.quaternion.copy(q); return h; }
const qYaw = (y) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, y, 0));

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    flames: inLine(0, 'flames'), burns: inLine(0, 'burns'), knuckles: inLine(0, 'knuckles'), sacrifices: inLine(0, 'sacrifices'), floorW: inLine(0, 'floor'),
    electricity: inLine(1, 'electricity'), iron: inLine(1, 'iron'), immediately: inLine(1, 'immediately'), melts: inLine(1, 'melts'), sparklers: inLine(1, 'sparklers'),
    glowW: inLine(2, 'glow'), toasting: inLine(2, 'toasting'), both: inLine(2, 'both'),
    heat: inLine(4, 'heat-bending'), trips: inLine(4, 'trips'), latch: inLine(4, 'latch'), before: inLine(4, 'before'), down: inLine(4, 'down'),
    three: inLine(5, 'three'), warm: inLine(5, 'warm'), so5: inLine(5, 'so'), dropW: inLine(5, 'drop'), arc: inLine(5, 'arc'), welder: inLine(5, 'welder'),
    twin: inLine(6, 'twin-barrel'), punches: inLine(6, 'punches'), upstairs: inLine(6, 'upstairs'),
    zero: inLine(7, 'zero'), knuckles7: inLine(7, 'knuckles'),
  });
  T.flare = T.flames + 0.05; T.burn = T.burns + 0.1; T.drop = T.sacrifices - 0.12; T.land = T.drop + 0.42;
  T.plug = T.electricity + 0.15; T.snap = T.melts + 0.1;
  T.trip = T.trips + 0.12; T.pop0 = T.latch + 0.2; T.pop = T.down + 0.05;
  T.boom = T.punches - 0.02; T.bedHit = T.upstairs + 0.12; T.roof = T.e6 + 0.12; T.roofHit = T.roof + 0.18;
  T.flump1 = T.zero + 0.05; T.flump2 = T.knuckles7 + 0.1;
  T.springIn = T.dropW + 0.32; T.arcHit = T.welder + 0.15;
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const k = Lk, b = Lb, o = Lo;
  add('hook', () => 0, 'kit', (u) => ({ pos: k(HOBX + qn('hkx', -1.2) + 0.08 * u, qn('hky', 1.5), HOBZ + qn('hkz', 1.1) + 0.05 * u), look: k(HOBX + 0.2, 1.05, HOBZ + 0.35), fov: qn('hfov', 64) }), poseHook);
  add('floor', () => T.drop + 0.18, 'kit', (u) => ({ pos: W.landAt.clone().add(M(-0.7 + 0.05 * u, qn('fly', 0.5), -0.05)), look: W.landAt.clone().add(M(0, 0.02, 0)), fov: 50 }), poseHook);
  add('hook2', () => T.land + 0.5, 'kit', (u) => ({ pos: k(HOBX - 1.0 + 0.06 * u, 1.5, HOBZ + 1.2), look: k(HOBX + 0.45, 1.2, HOBZ + 0.5), fov: 56 }), poseHook);
  add('bench', () => T.l1 - 0.04, 'kit', (u) => ({ pos: k(TX + qn('bcx', 0.75) - 0.1 * u, qn('bcy', 1.5), TZ + qn('bcz', 1.9) - 0.15 * u), look: k(TX - 0.05, 1.18, TZ - 0.4), fov: qn('bfov', 62) }), poseBench);
  add('snap', () => T.immediately - 0.04, 'kit', (u) => ({ pos: k(TX + 0.18 - 0.03 * u, W.IT + 0.24, TZ + 0.42 - 0.04 * u), look: k(TX, W.IT + 0.13, TZ), fov: 48 }), poseBench);
  add('flinch', () => T.sparklers - 0.04, 'kit', (u) => ({ pos: k(TX + 0.45, 1.5, TZ + 1.35 - 0.06 * u), look: k(TX + 0.0, 1.32, TZ - 0.5), fov: 56 }), poseBench);
  add('nichrome', () => T.l2 - 0.04, 'kit', (u, t) => { const a = lerp(0.9, -0.5, easeInOut(u)), r = lerp(0.38, 1.45, easeInOut(u)), c = k(TX, W.IT + lerp(0.1, 0.45, u), TZ - lerp(0, 0.35, u));
    return { pos: c.clone().add(M(Math.sin(a) * r, lerp(0.12, 0.35, u), Math.cos(a) * r)), look: c, fov: lerp(50, 60, u) }; }, poseNichrome);
  add('genius', () => T.l3 - 0.04, 'kit', () => ({ pos: k(TX + 0.35, 1.45, TZ + 1.7), look: k(TX + 0.1, 1.2, TZ - 0.3), fov: 60 }), poseGenius);
  add('cutaway', () => T.l4 - 0.04, 'kit', (u) => ({ pos: k(TX + 0.02 + 0.06 * easeInOut(u), W.IT + 0.15 - 0.05 * easeInOut(u), TZ + qn('cuz', 0.8) - 0.3 * easeInOut(u)), look: k(TX + 0.07 * easeInOut(u), W.IT + 0.1 - 0.04 * easeInOut(u), TZ - 0.03), fov: qn('cuf', 48) }), poseCutaway);
  add('phone', () => T.before - 0.04, 'kit', (u) => ({ pos: k(TX + 0.75, 1.6, TZ + 1.25 - 0.08 * u), look: k(TX - 0.15, 1.1, TZ - 0.3), fov: 60 }), posePhone);
  add('complain', () => T.l5 - 0.04, 'kit', (u) => ({ pos: k(TX + 0.15 + 0.05 * u, 1.5, TZ + 1.85 - 0.1 * u), look: k(TX + 0.05, 1.25, TZ - 0.45), fov: 62 }), poseComplain);
  add('dial', () => T.warm - 0.04, 'kit', (u) => { const kp = W.hero.knobAt(); return { pos: kp.clone().add(M(0.45 - 0.03 * u, 0.12, 0.65 - 0.02 * u)), look: kp.clone().add(M(-0.06, 0.05, 0)), fov: 50 }; }, poseDial);
  add('spring', () => T.dropW - 0.04, 'kit', (u) => ({ pos: k(TX + 0.6, 1.4, TZ + 1.55 - 0.08 * u), look: k(TX, W.IT + 0.25, TZ - 0.1), fov: 60 }), poseSpring);
  add('welder', () => T.arc - 0.04, 'kit', (u) => ({ pos: k(TX + 0.95 - 0.05 * u, 1.3, TZ + 1.9), look: k(TX + 0.6, 0.8, TZ), fov: 62 }), poseWelder);
  add('charge', () => T.l6 - 0.04, 'kit', (u) => ({ pos: k(qn('chx', -0.3) + 0.1 * u, qn('chy', 1.25), qn('chz', 2.15) - 0.2 * u), look: k(qn('clx', 0.45), qn('cly', 1.35), qn('clz', TZ - 0.2)), fov: qn('chf', 66) }), poseCharge);
  add('bed', () => T.upstairs - 0.04, 'bed', (u) => ({ pos: b(qn('bdx', 1.9) - 0.1 * u, qn('bdy', 1.35), qn('bdz', 2.1)), look: b(qn('blx', 0.2), qn('bly', 1.05), qn('blz', -0.7)), fov: qn('bdf', 70) }), poseBed);
  add('roof', () => T.roof, 'out', (u) => ({ pos: o(qn('rfx', 4.5), qn('rfy', 1.4), qn('rfz', 19) - 0.6 * u), look: o(qn('rlx', 1.5), qn('rly', 6.2) + 1.0 * u, 0), fov: qn('rff', 62) }), poseRoof);
  add('plate', () => T.l7 - 0.05, 'kit', (u) => ({ pos: k(TX + qn('plx', 0.2), qn('ply', 1.42), TZ + qn('plz', 1.3) - 0.08 * u), look: k(TX - 0.85, 1.1, TZ - 0.4), fov: qn('plf', 60) }), posePlate);
  add('end', () => T.l8 - 0.04, 'kit', (u) => ({ pos: k(TX + 0.35 + 0.1 * u, 1.5, TZ + 1.8 - 0.12 * u), look: k(TX - 0.45, 1.3, TZ - 0.5), fov: 64 }), poseEnd);
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the poses
const k0 = Lk;
// Bro at the gas ring with the stick (the hook and the floor insert)
function poseHook(t) {
  const c = W.bro; stand(c, k0(HOBX + 0.72, 0, HOBZ + 0.58), Math.atan2(-0.85, -0.5)); c.torso.rotation.x = 0.1;
  W.ring.visible = true; const fl = t < T.flare ? 1 : t < T.flare + 0.25 ? lerp(1, 2.6, smooth(T.flare, T.flare + 0.12, t)) : lerp(2.6, 1.1, smooth(T.flare + 0.25, T.flare + 0.8, t)); W.ring.flames(fl, t);
  const side = W.rightSide;
  // the hand over the ring: the burn jerks it back and up, it shakes after
  const base = k0(HOBX + 0.32, WT + 0.33, HOBZ + 0.3);
  const jerk = smooth(T.burn, T.burn + 0.12, t), shk = t > T.burn ? 0.02 * Math.sin(t * 60) * Math.exp(-(t - T.burn) * 2) : 0;
  const hp = base.clone().add(M(0.05 * jerk + shk, 0.12 * jerk, 0.18 * jerk));
  reach(c, side, hp, v3(0.6 * W.sd(side), -1, 0.2));
  reach(c, 1 - side, L2W(c, 0.25 * W.sd(1 - side), 0.95, 0.15), v3(0.5 * W.sd(1 - side), -1, 0));
  const h = handOf(c, side);
  // the stick: from the hand forward and down toward the ring (tip over the burner before the drop)
  const tip0 = k0(HOBX - 0.13, W.hobTop + 0.14, HOBZ + 0.05), tipT = lp3(tip0, h.clone().add(M(-0.3, 0.2, -0.25)), jerk);
  W.stick.visible = true; W.stick.position.copy(h); const d = tipT.clone().sub(h).normalize();
  W.stick.quaternion.setFromUnitVectors(v3(1, 0, 0), d); W.stick.scale.setScalar(1);
  const sl = W.stick.userData.slice; sl.visible = t < T.drop; sl.set(clamp((t - 0.3) / 3) * 0.4, t > T.flare ? 0.15 : 0);
  // the falling slice: from the stick's tip pose to butter-side down on the floor
  if (t >= T.drop) {
    const f = W.fall; f.visible = true; const a = clamp((t - T.drop) / (T.land - T.drop)), e = a * a;
    sl.updateMatrixWorld(true); const p0 = W.dropP || (W.dropP = null);
    const from = W.stickTipAt(T.drop), to = W.landAt.clone().add(M(0, 0.012, 0));
    f.position.copy(lp3(from, to, a)); f.position.y = lerp(from.y, to.y, e);
    const q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2 + 0.12, 0)), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0.4, 0));
    f.quaternion.copy(q0).slerp(q1, a); f.set(0.3, 0.15);
    if (t > T.land) { const s = Math.exp(-(t - T.land) * 12); f.scale.set(1 + 0.15 * s, 1 + 0.15 * s, 1 - 0.3 * s); } else f.scale.setScalar(1);
    W.splat.visible = t > T.land; W.splat.position.copy(W.landAt).add(M(0.01, 0, 0.0)); W.splat.scale.setScalar(Math.max(0.01, clamp((t - T.land) / 0.08)));
    void p0;
  }
  const fc = t < T.flare ? 'focused' : t < T.burn ? 'nervous' : t < T.drop + 0.1 ? 'scream' : t < T.land + 0.2 ? 'shocked' : 'sad';
  face(c, fc, t, 0.3, { noBlink: fc === 'scream' }); lookAtP(c, t < T.drop ? tipT : W.landAt, 0.8);
}
// You at the island: the mica coil (winding, the switch, the glow, the snap)
function poseBench(t) {
  const c = W.you; stand(c, k0(TX - 0.02, 0, TZ - 0.62), 0.05); c.torso.rotation.x = 0.16; mask(t);
  W.coil.visible = true; W.strip.visible = true;
  const g = t < T.plug ? 0 : t < T.iron ? 0.4 * smooth(T.plug, T.iron, t) : t < T.snap ? lerp(0.4, 1, smooth(T.iron, T.snap - 0.1, t)) : Math.max(0, 1 - (t - T.snap) * 1.6);
  W.coil.glow(g + (t > T.snap - 0.3 && t < T.snap ? 0.05 * Math.sin(t * 80) : 0)); W.coil.snap(smooth(T.snap, T.snap + 0.06, t));
  const R = W.rightSide, Lh = W.leftSide;
  if (t < T.plug - 0.25) {   // winding: the right hand circles the board's end, the left holds the board
    const a = t * 9; reach(c, R, W.coilP.clone().add(M(0.1 * W.sd(R) * -1 + 0.0, 0.13 + 0.06 * Math.sin(a), 0.03 + 0.04 * Math.cos(a))), v3(0.4 * W.sd(R), -1, 0.3));
    reach(c, Lh, W.coilP.clone().add(M(-0.12 * W.sd(R) * -1, 0.1, 0.06)), v3(0.4 * W.sd(Lh), -1, 0.3));
  } else if (t < T.snap) {   // the switch on the strip
    const pk = smooth(T.plug - 0.25, T.plug, t), sw = W.switchP.clone().add(M(0, 0.02 + 0.02 * (1 - pk), 0));
    reach(c, W.stripSide, lp3(L2W(c, 0.2 * W.sd(W.stripSide), 1.0, 0.25), sw, pk), v3(0.4 * W.sd(W.stripSide), -1, 0.3));
  } else { c.torso.rotation.x = -0.12; reach(c, R, L2W(c, 0.22 * W.sd(R), 1.45, 0.35), v3(0.5 * W.sd(R), -1, 0.2)); reach(c, Lh, L2W(c, 0.22 * W.sd(Lh), 1.45, 0.35), v3(0.5 * W.sd(Lh), -1, 0.2)); }
  W.switchOn = t >= T.plug;
  const fc = t < T.plug ? 'focused' : t < T.snap - 0.3 ? 'grin' : t < T.snap ? 'nervous' : 'scared';
  face(c, fc, t, 0.4, { noBlink: fc === 'scared' }); lookAtP(c, W.coil.mid(), 0.8);
}
function mask() {}
// the nichrome rig on the island; You watching behind it
function poseNichrome(t) {
  const c = W.you; stand(c, k0(TX + 0.05, 0, TZ - 0.68), -0.08); c.torso.rotation.x = 0.22; mask(t);
  rigOn(t); face(c, 'surprised', t, 0.5); lookAtP(c, W.rig.slotAt(0), 0.8);
  reach(c, W.leftSide, k0(TX - 0.28, W.IT + 0.02, TZ - 0.1), v3(0.4 * W.sd(W.leftSide), -1, 0)); reach(c, W.rightSide, k0(TX + 0.3, W.IT + 0.02, TZ - 0.12), v3(0.4 * W.sd(W.rightSide), -1, 0));
}
function rigOn(t) {
  W.rig.visible = true; const g = smooth(T.glowW - 0.1, T.glowW + 0.35, t); W.rig.set(t >= T.l3 ? 1 : g);
  const toast = smooth(T.toasting, T.l3 + 0.2, t);
  W.rigSlices.forEach((s, i) => { s.visible = true; s.position.copy(W.rig.slotAt(i, 0.1)); s.quaternion.identity(); s.set(toast * 0.85, 0); });
  W.rigLight.intensity = qn('rigl', 1.6) * g; W.rigLight.position.copy(W.rig.slotAt(0, 0.2));
}
function poseGenius(t) {
  const c = W.you; stand(c, k0(TX + 0.05, 0, TZ - 0.68), -0.08); mask(t); rigOn(T.l3 + 0.01); armsUp(c, 0.95); c.torso.rotation.x = -0.08; face(c, 'grin', t, 0.5, { noBlink: true });
}
// the cutaway toaster on the island (macro); the strip bends, trips the latch, the carriage pops
function poseCutaway(t) {
  W.cut.visible = true;
  const bend = smooth(T.heat, T.trip, t), latch = smooth(T.trip, T.trip + 0.12, t), up = t < T.pop0 ? 0 : 1 + 0.12 * Math.sin((t - T.pop0) * 30) * Math.exp(-(t - T.pop0) * 9);
  W.cut.set({ carriage: t < T.pop0 ? 0 : Math.min(1.12, easeOut(clamp((t - T.pop0) / 0.07)) * up), bend, latch, glow: t < T.pop0 ? 1 : Math.max(0, 1 - (t - T.pop0) * 3) });
  W.cut.userData.P.slices[0].set(0.25 + 0.6 * smooth(T.l4, T.pop0, t), 0);
}
// You on your phone, back to the hero toaster: it pops by itself
function heroOn(t, o = {}) {
  const h = W.hero; h.visible = true; h.position.copy(o.at || W.heroP); h.rotation.set(0, 0, 0); const hs = o.scale ?? 1; h.scale.setScalar(hs); h.dial(o.dial ?? 3); h.glow(o.glow ?? 0);
  W.heroSlices.forEach((s, i) => { s.visible = o.slices !== false; const top = h.slotTop(i); const up = o.up ?? 0; s.scale.setScalar(hs); s.position.copy(top).add(M(0, (-0.045 + 0.075 * up) * hs, 0)); s.quaternion.identity(); s.set(o.toast ?? 0.7, 0); });
}
function posePhone(t) {
  const c = W.you; stand(c, k0(TX - 0.45, 0, TZ - 0.55), 0.3); mask(t);
  const pop = t < T.pop ? 0 : 1 + 0.25 * Math.sin((t - T.pop) * 24) * Math.exp(-(t - T.pop) * 7);
  heroOn(t, { up: t < T.pop ? 0 : easeOut(clamp((t - T.pop) / 0.06)) * pop, toast: 0.78 });
  const R = W.rightSide; reach(c, R, L2W(c, 0.08 * W.sd(R), 1.0, 0.36), v3(0.5 * W.sd(R), -1, 0)); reach(c, W.leftSide, L2W(c, 0.05 * W.sd(W.leftSide), 0.98, 0.34), v3(0.5 * W.sd(W.leftSide), -1, 0));
  const ph = W.phone; ph.visible = true; ph.position.copy(handOf(c, R).lerp(handOf(c, W.leftSide), 0.5)).add(M(0, 0.05, 0.03)); ph.rotation.set(-0.6, c.root.rotation.y, 0);
  if (t > T.pop + 0.08) { c.neck.rotation.y = -0.9 * smooth(T.pop + 0.08, T.pop + 0.25, t); }
  else c.neck.rotation.x = 0.45;
  face(c, t < T.pop ? 'bored' : 'surprised', t, 0.6, { noBlink: t > T.pop });
}
// Bro complains (a pale slice up), You beside him
function poseComplain(t) {
  const b = W.bro; stand(b, k0(TX - 0.45, 0, TZ - 0.6), 0.25); heroOn(t, { up: 1, slices: false });
  const R = W.rightSide; const shake = 0.03 * Math.sin(t * 14);
  reach(b, R, L2W(b, 0.15 * W.sd(R), 1.45 + shake, 0.35), v3(0.5 * W.sd(R), -1, 0.2));
  hold(W.pale, b, R, M(0, 0.08, 0), qYaw(b.root.rotation.y)); W.pale.set(0.12, 0);
  reach(b, W.leftSide, L2W(b, 0.25 * W.sd(W.leftSide), 1.05, 0.2), v3(0.6 * W.sd(W.leftSide), -1, 0)); hold(W.knife, b, W.leftSide, M(0, 0, 0.02), qYaw(b.root.rotation.y + Math.PI / 2));
  face(b, t < T.three ? 'angry' : 'fury', t, 0.3); lookAtP(b, W.you.root.position.clone().add(M(0, 1.6, 0)), 0.7);
  const c = W.you; stand(c, k0(TX + 0.45, 0, TZ - 0.6), -0.3); mask(t); face(c, 'skeptic', t, 0.6); lookAtP(c, b.root.position.clone().add(M(0, 1.6, 0)), 0.8);
}
function poseDial(t) {
  const b = W.bro; stand(b, k0(TX - 0.3, 0, W.islFront + 0.2), Math.PI + 0.5); b.torso.rotation.x = 0.42;
  const lv = t < T.warm + 0.15 ? 3 : lerp(3, 11.6, easeInOut(smooth(T.warm + 0.15, T.so5 - 0.05, t)));
  const lvStep = Math.floor(lv * 2) / 2;   // clicks
  heroOn(t, { at: k0(TX, W.IT, W.islFront - 0.25), dial: lvStep, slices: true, toast: 0.15, scale: qn('dsc', 1.8) });
  W.hero.updateMatrixWorld(true); const kp0 = W.hero.knobAt(); const R = handOf(b, 0).distanceTo(kp0) < handOf(b, 1).distanceTo(kp0) ? 0 : 1;
  // the fingertips on the knob's rim (the hand turns round it)
  const a = -0.2 + (lvStep - 3) * 0.3, kp = W.hero.knobAt().add(M(Math.sin(a) * 0.01 + qn('kx', -0.07), Math.cos(a) * 0.01 + qn('ky', 0.0), qn('kz', 0.05)));
  reach(b, R, kp, v3(0.5 * W.sd(R), -1, 0.4));
  face(b, 'fury', t, 0.3, { noBlink: true }); lookAtP(b, W.hero.knobAt(), 0.9);
}
// the freight spring drops onto the island (You lets it go from above)
function poseSpring(t) {
  const c = W.you; stand(c, k0(TX + 0.05, 0, TZ - 0.65), 0); mask(t); c.torso.rotation.x = 0.1;
  const a = clamp((t - T.dropW) / (T.springIn - T.dropW)), y = lerp(0.75, 0, a * a);
  W.fspring.visible = true; W.fspring.position.copy(k0(TX, W.IT + y, TZ)); W.fspring.rotation.y = t * 0.3;
  if (t > T.springIn) { const s = Math.exp(-(t - T.springIn) * 10) * Math.sin((t - T.springIn) * 40) * 0.15; W.fspring.scale.set(1, 1 + s, 1); } else W.fspring.scale.setScalar(1);
  heroOn(t, { at: k0(TX + 0.48, W.IT, TZ - 0.05), up: 1, slices: false });
  const R = W.rightSide, Lh = W.leftSide, hy = t < T.dropW + 0.05 ? 0 : 0.25 * smooth(T.dropW, T.dropW + 0.2, t);
  reach(c, R, k0(TX + 0.15, W.IT + 0.82 + hy, TZ - 0.02), v3(0.5 * W.sd(R), -1, 0.3)); reach(c, Lh, k0(TX - 0.15, W.IT + 0.82 + hy, TZ - 0.02), v3(0.5 * W.sd(Lh), -1, 0.3));
  face(c, t < T.springIn ? 'grin' : 'smug', t, 0.5); lookAtP(c, W.fspring.position, 0.8);
}
// the welder beside the island, cables clamped on the toaster (now on the spring)
function onSpring(t, glow = 0, o = {}) {
  const top = W.IT + 0.42 * W.springK;
  W.fspring.visible = true; W.fspring.position.copy(k0(TX, W.IT, TZ)); W.fspring.scale.set(1, W.springK, 1); W.fspring.rotation.y = 0;
  heroOn(t, { at: k0(TX, top + (o.jolt ?? 0), TZ), dial: 11.6, glow, toast: 0, up: o.up ?? 0, slices: o.slices ?? true });
  W.welder.visible = true;
}
function poseWelder(t) {
  onSpring(t, 0.15 * smooth(T.arcHit, T.arcHit + 0.2, t));
  const c = W.you; stand(c, k0(TX + 0.75, 0, TZ - 0.55), -0.6); mask(t, smooth(T.arc, T.arc + 0.15, t) * (1 - smooth(T.arcHit + 0.4, T.arcHit + 0.6, t)));
  const R = W.rightSide; reach(c, R, W.clampP.clone().add(M(0.02, 0.03, 0.02)), v3(0.5 * W.sd(R), -1, 0.3)); face(c, 'focused', t, 0.4); lookAtP(c, W.clampP, 0.8);
  W.needle.rotation.z = lerp(0.9, -0.9, smooth(T.arcHit, T.arcHit + 0.25, t)) + (t > T.arcHit ? 0.05 * Math.sin(t * 40) : 0);
}
// the charge and the shot (wide): both lean back, the slots glow, BOOM
function poseCharge(t) {
  const g = smooth(T.l6, T.boom, t), fl = 0.85 + 0.15 * Math.sin(t * 47) * Math.sin(t * 13);
  const jolt = t < T.boom ? -0.03 * g : -0.08 * Math.exp(-(t - T.boom) * 8) * Math.cos((t - T.boom) * 30);
  onSpring(t, t < T.boom ? g * fl : Math.max(0, 1 - (t - T.boom) * 2.5), { jolt, slices: t < T.boom });
  W.slotLight.intensity = (t < T.boom ? g * fl : Math.max(0, 1 - (t - T.boom) * 2)) * qn('slotl', 9); W.slotLight.position.copy(W.hero.slotTop(0).add(M(0, 0.1, 0.05)));
  const back = t < T.boom ? 0.12 * g : 0.35 * Math.exp(-(t - T.boom) * 3) + 0.15;
  const b = W.bro; stand(b, k0(TX - 0.6, 0, TZ - 0.6), 0.3); b.torso.rotation.x = -back; face(b, t < T.boom ? 'shocked' : 'scream', t, 0.3, { noBlink: true }); lookAtP(b, t < T.boom ? W.heroP : k0(TX, CEIL, TZ), 0.9);
  const c = W.you; stand(c, k0(TX + 0.65, 0, TZ - 0.55), -0.35); mask(t); c.torso.rotation.x = -back; face(c, t < T.boom ? 'nervous' : 'scream', t, 0.5, { noBlink: true }); lookAtP(c, t < T.boom ? W.heroP : k0(TX, CEIL, TZ), 0.9);
  if (t >= T.boom) { armsUp(b, 0.55); armsUp(c, 0.55); }
  tftAt(t, 'nook');
  W.hole = t >= T.boom;
}
// toy_fan_tv in the nook: pouring coffee (pour) or holding the mug
function tftAt(t, mode = 'nook') {
  const c = W.tft; stand(c, k0(NOOK.x, 0, NOOK.z), 0.65);
  const R = W.rightSide, Lh = W.leftSide;
  const cupP = k0(NOOK.x + 0.32, W.nookTop, NOOK.z + 0.22);
  W.cup.visible = true; W.cup.position.copy(cupP); W.cup.rotation.y = 0.4;
  if (mode === 'nook') {
    const tilt = 0.9 + 0.08 * Math.sin(t * 2);
    const potP = cupP.clone().add(M(-0.08, 0.16, -0.02)); reach(c, R, potP.clone().add(M(0.07, 0.07, 0)), v3(0.5 * W.sd(R), -1, 0.2));
    W.pot.visible = true; W.pot.position.copy(potP); W.pot.rotation.set(0, 0.4, -tilt);
    W.stream.visible = true; W.stream.setAB(potP.clone().add(M(-0.075, 0.12, 0)).sub(M(0, 0.12 * (1 - Math.cos(tilt)), 0)), cupP.clone().add(M(0, 0.09, 0)), t);
    reach(c, Lh, cupP.clone().add(M(0.0, 0.05, 0.05)), v3(0.5 * W.sd(Lh), -1, 0.2));
    face(c, 'neutral', t, 0.8); lookAtP(c, cupP, 0.6);
  } else {   // cheers: the mug up
    reach(c, R, L2W(c, 0.2 * W.sd(R), 1.55, 0.3), v3(0.5 * W.sd(R), -1, 0)); W.cup.position.copy(handOf(c, R)).add(M(0, 0.02, 0.02)); face(c, 'happy', t, 0.8);
  }
}
// upstairs: Gojo in bed; the slices punch through the floor and out of the ceiling
function poseBed(t) {
  const c = W.gojo; stand(c, W.bedSit, Math.PI / 2 * 0 + 0.0, LSC); sitPose(c, 1, 0); c.torso.rotation.x = -0.1;
  W.phoneG.visible = t < T.bedHit + 0.05;
  if (t < T.bedHit) { reach(c, W.rightSide, L2W(c, 0.05 * W.sd(W.rightSide), 1.0, 0.42), v3(0.5, -1, 0)); reach(c, W.leftSide, L2W(c, 0.02 * W.sd(W.leftSide), 0.98, 0.42), v3(0.5, -1, 0)); W.phoneG.position.copy(handOf(c, W.rightSide)).add(M(0, 0.04, 0.03)); W.phoneG.rotation.set(-0.7, c.root.rotation.y, 0); c.neck.rotation.x = 0.4; }
  else { const k = smooth(T.bedHit, T.bedHit + 0.12, t); armsUp(c, 0.8 * k); c.torso.rotation.x = -0.1 - 0.25 * k; c.neck.rotation.y = -0.5 * k; c.neck.rotation.x = -0.3 * k; }
}
// outside: the roof bursts; two villagers on the lawn look up
function poseRoof(t) {
  W.vill.forEach((v, i) => { v.root.visible = true; v.root.position.copy(Lo(i ? 1.5 : 4.8, 0, i ? 7.6 : 8.4)); v.root.rotation.y = i ? 2.7 : 3.4;
    if (t < T.roofHit) v.body('idle', t + i); else v.body('shock', t - T.roofHit, { loop: false });
    v.face({ eyes: t < T.roofHit ? blinkEyes(t, 3 + i) : 'wide', talk: null }); });
}
// payoff: dust on the empty plate, then two golden slices flutter down onto it
function posePlate(t) {
  onSpring(t, 0, { slices: false }); W.hole = true;
  const b = W.bro; stand(b, k0(TX - 0.95, 0, TZ - 0.55), 0.15); b.torso.rotation.x = 0.1;
  W.plate.visible = true; W.plate.position.copy(W.plateP);
  W.falls.forEach((s, i) => { const tl = i ? T.flump2 : T.flump1, t0 = tl - 1.1; s.visible = t >= t0; if (!s.visible) return; const a = clamp((t - t0) / (tl - t0)), sw = Math.sin(a * Math.PI * 3 + i) * (1 - a);
    const to = W.plateP.clone().add(M((i ? 0.025 : -0.02), 0.012 + 0.016 * i, i ? 0.02 : -0.015));
    s.position.copy(lp3(k0(TX + 0.05 * (i ? 1 : -1), CEIL - 0.05, TZ), to, a)).add(M(0.12 * sw, 0, 0.05 * sw)); s.position.y = lerp(CEIL - 0.05, to.y, a);
    s.quaternion.setFromEuler(new THREE.Euler(lerp(0.2, Math.PI / 2, smooth(0, 0.6, a)) + 0.4 * sw, i * 0.6 + 0.3, 0.5 * sw)); s.set(0.8, 0); });
  face(b, t < T.flump1 - 0.3 ? 'sad' : t < T.flump1 ? 'surprised' : 'happy', t, 0.4); lookAtP(b, t < T.flump1 - 0.9 ? k0(TX, CEIL, TZ) : W.plateP, 0.8);
  tftAt(t, 'nook');
}
function poseEnd(t) {
  onSpring(t, 0, { slices: false }); W.hole = true;
  const b = W.bro; stand(b, k0(TX - 0.95, 0, TZ - 0.55), 0.25);
  const R = W.rightSide, bite = smooth(T.l8 + 0.2, T.l8 + 0.6, t) * (1 - 0.6 * smooth(T.l8 + 1.1, T.l8 + 1.5, t));
  const mouth = L2W(b, 0, 1.38, 0.2); reach(b, R, lp3(W.plateP.clone().add(M(0, 0.05, 0)), mouth.clone().add(M(0, -0.04, 0.1)), bite), v3(0.5 * W.sd(R), -1, 0.2));
  W.falls[0].visible = true; W.falls[0].position.copy(handOf(b, R)).add(M(0, 0.06, 0.02)); W.falls[0].quaternion.copy(qYaw(b.root.rotation.y)); W.falls[0].set(0.8, 0);
  W.falls[1].visible = true; W.falls[1].position.copy(W.plateP).add(M(0, 0.012, 0)); W.falls[1].quaternion.setFromEuler(new THREE.Euler(Math.PI / 2, 0.6, 0)); W.falls[1].set(0.8, 0);
  W.plate.visible = true; W.plate.position.copy(W.plateP);
  reach(b, W.leftSide, L2W(b, 0.25 * W.sd(W.leftSide), 1.0, 0.2), v3(0.6 * W.sd(W.leftSide), -1, 0)); hold(W.knife, b, W.leftSide, M(0, 0, 0.02), qYaw(b.root.rotation.y + Math.PI / 2));
  face(b, 'happy', t, 0.3);
  const c = W.you; stand(c, k0(TX + 0.05, 0, TZ - 0.6), -0.35); mask(t); face(c, 'smug', t, 0.6);
  reach(c, W.rightSide, L2W(c, 0.22 * W.sd(W.rightSide), 1.0, 0.1), v3(0.6 * W.sd(W.rightSide), -1, 0)); // hand on hip-ish
  tftAt(t, 'cheers');
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t, cam) {
  const sl = [], dl = [], dbr = [];
  const sh = W.shName;
  if (sh === 'snap' || sh === 'flinch') { const mid = W.coil.mid();
    for (let j = 0; j < 160; j++) { const t0 = T.snap + (j % 40) * 0.025 - 0.05; const a = hash(j) * 6.283, up = 0.6 + hash(j + 1) * 1.6; sl.push({ t0, pos: mid, vel: M(Math.cos(a) * (0.6 + hash(j + 2)), up, Math.sin(a) * (0.6 + hash(j + 2))), dur: 0.5 + 0.4 * hash(j + 3), size: 0.006 * S, color: j % 3 ? '#ffd27a' : '#fff6e0', streak: 0.02 }); }
    if (t > T.snap) dl.push({ t0: T.snap, pos: mid, vel: M(0, 0.15, 0), dur: 1.5, size: 0.12 * S, grow: 2, alpha: 0.35, color: '#b8b2aa' }); }
  if (sh === 'welder') { const p = W.clampP; for (let j = 0; j < 70; j++) { const t0 = T.arcHit + (j % 35) * 0.02; const a = hash(j + 7) * 6.283; sl.push({ t0, pos: p, vel: M(Math.cos(a) * 1.2, 0.6 + hash(j) * 1.4, Math.sin(a) * 1.2), dur: 0.45, size: 0.005 * S, color: '#ffe9b0', streak: 0.02 }); } }
  if (sh === 'charge' && t >= T.boom) { const hole = k0(TX, CEIL, TZ);
    for (let j = 0; j < 120; j++) { const a = hash(j + 11) * 6.283, r = 0.1 + 0.25 * hash(j + 12); dbr.push({ t0: T.boom + hash(j + 13) * 0.08, pos: hole.clone().add(M(Math.cos(a) * r, -0.05, Math.sin(a) * r)), vel: M(Math.cos(a) * (0.8 + hash(j) * 2), -0.5 - hash(j + 1) * 2.5, Math.sin(a) * (0.8 + hash(j) * 2)), dur: 3, size: (0.02 + 0.04 * hash(j + 2)) * S, sx: j % 2 ? 0.25 : 1, sy: j % 2 ? 0.25 : 0.6, sz: j % 2 ? 2.2 : 0.8, color: j % 2 ? '#c99a68' : '#f2efe8', spin: 8, floor: Lk(0, j % 3 ? 0.01 : W.IT, 0).y }); }
    for (let j = 0; j < 22; j++) { const a = j / 22 * 6.283; dl.push({ t0: T.boom + 0.02 + j * 0.01, pos: hole.clone().add(M(Math.cos(a) * 0.3, -0.1, Math.sin(a) * 0.3)), vel: M(Math.cos(a) * 0.7, -0.5, Math.sin(a) * 0.7), dur: 2.2, size: 0.35 * S, grow: 2.2, alpha: 0.55, color: '#ece6da' }); } }
  if (sh === 'bed' && t >= T.bedHit) { for (const [y, dir] of [[0, 1], [2.5, -1]]) { const p = W.bedHole.clone().setY(Lb(0, y, 0).y);
    for (let j = 0; j < 60; j++) { const a = hash(j + 31 + y) * 6.283; dbr.push({ t0: T.bedHit + (dir < 0 ? 0.05 : 0) + hash(j + 3) * 0.05, pos: p.clone().add(M(Math.cos(a) * 0.15, 0, Math.sin(a) * 0.15)), vel: M(Math.cos(a) * (1 + 2 * hash(j)), dir > 0 ? 2 + 3 * hash(j + 1) : -1 - 2 * hash(j + 1), Math.sin(a) * (1 + 2 * hash(j))), dur: 2, size: (0.02 + 0.04 * hash(j + 2)) * S, sx: 0.3, sy: 0.3, sz: 2, color: dir > 0 ? '#b07a4a' : '#f2efe8', spin: 9, floor: Lb(0, 0.01, 0).y }); }
    dl.push({ t0: T.bedHit, pos: p, vel: M(0, dir * 0.4, 0), dur: 1.6, size: 0.5 * S, grow: 2, alpha: 0.5, color: '#e8e0d2' }); } }
  if (sh === 'roof' && t >= T.roofHit) { const p = W.roofP;
    for (let j = 0; j < 140; j++) { const a = hash(j + 51) * 6.283; dbr.push({ t0: T.roofHit + hash(j + 2) * 0.06, pos: p.clone().add(M(Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4)), vel: M(Math.cos(a) * (2 + 4 * hash(j)), 4 + 6 * hash(j + 1), Math.sin(a) * (2 + 4 * hash(j))), dur: 3, size: (0.08 + 0.14 * hash(j + 3)) * S, sx: 1, sy: 0.15, sz: 0.7, color: j % 3 ? '#5a3a2e' : '#8a5a40', spin: 7, floor: Lo(0, 0.02, 0).y }); }
    for (let j = 0; j < 14; j++) { const a = j / 14 * 6.283; dl.push({ t0: T.roofHit + j * 0.01, pos: p.clone().add(M(Math.cos(a) * 0.6, 0.2, Math.sin(a) * 0.6)), vel: M(Math.cos(a) * 1.5, 1, Math.sin(a) * 1.5), dur: 1.8, size: 1.4 * S, grow: 2, alpha: 0.5, color: '#d8d0c4' }); } }
  if (sh === 'plate' || sh === 'end') { const hole = k0(TX, CEIL - 0.02, TZ);
    for (let j = 0; j < 90; j++) { const t0 = T.l7 - 0.6 + j * 0.03; dl.push({ t0, pos: hole.clone().add(M((hash(j) - 0.5) * 0.3, 0, (hash(j + 1) - 0.5) * 0.3)), vel: M((hash(j + 2) - 0.5) * 0.06, -0.55 - 0.3 * hash(j + 3), 0), dur: 3.2, size: (0.025 + 0.03 * hash(j + 4)) * S, grow: 0.3, alpha: 0.75, color: '#f4f0e8' }); }
    for (let j = 0; j < 40; j++) dbr.push({ t0: T.l7 - 0.5 + j * 0.05, pos: hole.clone().add(M((hash(j + 9) - 0.5) * 0.25, 0, (hash(j + 8) - 0.5) * 0.25)), vel: M(0, -0.2, 0), g: 4 * S, dur: 1.6, size: 0.012 * S, color: '#efe9de', spin: 4, floor: Lk(0, W.IT + 0.02, 0).y }); }
  if (sh === 'hook' || sh === 'floor' || sh === 'hook2') { if (t > T.land) for (let j = 0; j < 10; j++) { const a = j / 10 * 6.283; dl.push({ t0: T.land, pos: W.landAt.clone().add(M(Math.cos(a) * 0.08, 0.02, Math.sin(a) * 0.08)), vel: M(Math.cos(a) * 0.35, 0.12, Math.sin(a) * 0.35), dur: 1.2, size: 0.06 * S, grow: 2, alpha: 0.5, color: '#cfc4b0' }); }
    if (t > T.flare - 0.05 && t < T.flare + 0.6) { const p = k0(HOBX, WT + 0.08, HOBZ); for (let j = 0; j < 30; j++) sl.push({ t0: T.flare + j * 0.015, pos: p, vel: M((hash(j) - 0.5) * 0.6, 1 + hash(j + 1), (hash(j + 2) - 0.5) * 0.6), dur: 0.4, size: 0.004 * S, color: '#ffb040', g: -2 * S, streak: 0.01 }); } }
  W.sparks.set(t, sl); W.dust.set(t, dl); W.debris.set(t, dbr);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  const env = { ...(ENVS[W.set] || KITE) }; if (SHOTX[W.shName]) env.exposure *= SHOTX[W.shName];
  applyEnv(ctx, env); ctx.sky.mesh.visible = false; W.pl.set({ key: (KEYS[W.set] ?? 0.2) });
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  W.skies.day.visible = W.set === 'out';
  for (const c of W.cast) { c.root.visible = false; }
  for (const o of W.props) o.visible = false;
  for (const v of W.vill) v.root.visible = false;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  W.slotLight.intensity = 0; W.rigLight.intensity = 0; W.hole = false; W.switchOn = false;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  // the Genius freeze: the world holds while the frame's time runs on
  s0.pose(W.shName === 'genius' ? T.l3 + 0.02 : t, u);
  // the ceiling over the toaster: whole until the shot, then a hole with splintered edges
  W.patch.visible = !W.hole; W.holeRim.visible = W.hole; W.holeSky.visible = W.hole && W.set === 'kit';
  W.bedPatch.visible = !(W.set === 'bed' && t >= T.bedHit); W.bedPatchC.visible = !(W.set === 'bed' && t >= T.bedHit + 0.04); W.bedRim.visible = !W.bedPatch.visible;
  W.roofPatch.visible = !(W.set === 'out' && t >= T.roofHit);
  W.switchLed.material.color.set(W.switchOn ? '#ff3030' : '#501010');
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const shake = W.shName === 'charge' && t > T.boom ? 0.9 * Math.exp(-(t - T.boom) * 4) : W.shName === 'bed' && t > T.bedHit ? 0.6 * Math.exp(-(t - T.bedHit) * 5) : W.shName === 'roof' && t > T.roofHit ? 0.5 * Math.exp(-(t - T.roofHit) * 4) : 0;
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the pink / cyan rims (behind the subject, left and right of the camera's view)
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimP.intensity = qn('rimp', 1.3); W.rimC.intensity = qn('rimc', 1.3); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX (set before frame() renders)
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const impactAt = (a, at, mode) => { if (t >= a && t < a + 2 / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; } };
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  W.beams.forEach((bm) => bm.set(0));
  let afx = {}, flash = 0;
  if (W.shName === 'charge') { const at = W.hero.slotTop(0);
    if (t >= T.boom) { const kb = Math.exp(-(t - T.boom) * 2.2); W.beams.forEach((bm, i) => { bm.position.copy(W.hero.slotTop(i)); bm.set(kb, t); }); impactAt(T.boom, at, 1); shock(T.boom + 0.03, at, 0.06, 0.6); flash = t < T.boom + 0.1 ? 0.5 : 0;
      // the slices: up through the hole in a few frames
      W.shots2.forEach((s, i) => { const a = t - T.boom; s.visible = a < 0.12; s.position.copy(W.hero.slotTop(i)).add(M(0, 0.05 + a * 30, 0)); s.quaternion.identity(); s.set(0.95, 0); }); }
    afx = { focus: t < T.boom ? 0.5 * smooth(T.twin, T.boom, t) : 0.9 * Math.exp(-(t - T.boom) * 3), cx: 0.55, cy: 0.5 }; }
  if (W.shName === 'bed' && t >= T.bedHit) { const kb = Math.exp(-(t - T.bedHit) * 2.5); W.beams.forEach((bm, i) => { bm.position.copy(W.bedHole).add(M(i ? 0.05 : -0.05, -0.5, 0)); bm.set(kb, t); }); impactAt(T.bedHit, W.bedHole, 3); shock(T.bedHit, W.bedHole, 0.05, 0.5);
    W.shots2.forEach((s, i) => { const a = t - T.bedHit; s.visible = a < 0.1; s.position.copy(W.bedHole).add(M(i ? 0.05 : -0.05, a * 30, 0)); s.set(0.95, 0); }); afx = { focus: 0.7 * kb, cx: 0.5, cy: 0.45 }; }
  if (W.shName === 'roof' && t >= T.roofHit) { const kb = Math.exp(-(t - T.roofHit) * 1.2); W.beams.forEach((bm, i) => { bm.position.copy(W.roofP).add(M(i ? 0.15 : -0.15, -1, 0)); bm.scale.setScalar(4); bm.set(kb, t); }); shock(T.roofHit, W.roofP, 0.04, 0.6); flash = t < T.roofHit + 0.06 ? 0.3 : 0;
    W.shots2.forEach((s, i) => { const a = t - T.roofHit; s.visible = a < 0.6; s.scale.setScalar(3); s.position.copy(W.roofP).add(M(i ? 0.3 : -0.3, a * 25, 0)); s.set(0.95, 0); }); }
  else W.beams.forEach((bm) => bm.scale.setScalar(1));
  if (W.shName !== 'roof') W.shots2.forEach((s) => s.scale.setScalar(1));
  if (W.shName === 'snap') afx = { focus: 0.6 * smooth(T.snap - 0.05, T.snap, t) * Math.exp(-Math.max(0, t - T.snap) * 2), cx: 0.5, cy: 0.5 };
  if (W.shName === 'genius') afx = { focus: 0.6, cx: 0.5, cy: 0.45 };
  if (W.shName === 'cutaway' && t > T.pop0 && t < T.pop0 + 0.4) afx = { streak: 0.5 * (1 - (t - T.pop0) / 0.4), angle: 1.57 };
  if (W.shName === 'phone' && t > T.pop && t < T.pop + 0.35) afx = { focus: 0.4, cx: 0.45, cy: 0.62 };
  if (W.shName === 'dial') afx = { focus: 0.45 * smooth(T.warm + 0.1, T.so5 - 0.2, t), cx: 0.5, cy: 0.5 };
  if (W.shName === 'welder' && t > T.arcHit) { W.arcLight.intensity = (t < T.arcHit + 0.6 ? 1 : 0) * qn('arcl', 6) * (0.6 + 0.4 * Math.sin(t * 90)); W.arcLight.position.copy(W.clampP).add(M(0, 0.05, 0.05)); flash = t < T.arcHit + 0.05 ? 0.25 : 0; } else W.arcLight.intensity = 0;
  vfxLists(t, cam);
  // the Genius freeze in grey, the rig in colour; the impact's mono burst
  if (Q.get('nocm')) W.cm.set({ mono: 0 });
  else if (W.shName === 'genius') W.cm.set({ mono: 1, contrast: 1.3, only: [W.rig, ...W.rigSlices], keepSat: 1.45 });
  else W.cm.set({ mono: 0 });
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#fff2e0', shadowSpan: W.set === 'out' ? 40 : 7, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'sad', 'angry', 'fury', 'scared', 'bored', 'blink']);
  await loadPF(['hob-01fe88', 'kitchen-island-47f4c8', 'kitchen-sink-7ea438', 'base-cabinet-run-71d050', 'kitchen-extraction-canopy-94df44', 'open-kitchen-shelf-f751de', 'crockery-set-43bd4b',
    'kitchen-bin-ac6752', 'bread-loaf-0e0ab5', 'microwave-oven-7f60d4', 'bed-6e10e8', 'two-storey-family-house-c63c4a', 'office-coffee-machine-9da5e6', 'bar-stool-0de3c8']);
  await loadVillagers(VILL);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, qn('yskin', 0) ? '#' + Q.get('yskin') : '#7c563e'); W.bro = mk(AV.bro, true, '#eac8aa'); W.gojo = mk(AV.gojo, false); W.tft = mk(AV.tft, false);
  U.skinGlow = 0.1;
  W.cast = [W.you, W.bro, W.gojo, W.tft];
  for (const c of W.cast) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  W.props = []; W.roomLights = []; W.lightsBy = {};
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 30 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; } scene.add(l, l.target); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.lightsBy[k].push([l, I]); return l; };
  W.rimP = new THREE.DirectionalLight(RIM.pink, 0); W.rimC = new THREE.DirectionalLight(RIM.cyan, 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  const wallTex = (top, tile) => T7.canvasTex(512, 512, (c, w, h) => { c.fillStyle = top; c.fillRect(0, 0, w, h);
    if (tile) { c.fillStyle = tile; c.fillRect(0, h * 0.5, w, h * 0.5); c.strokeStyle = 'rgba(120,120,120,0.45)'; c.lineWidth = 3; for (let y = h * 0.5; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); const off = ((y - h * 0.5) / 32) % 2 ? 32 : 0; for (let x = off; x < w; x += 64) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); } } }
    c.fillStyle = 'rgba(0,0,0,0.035)'; for (let i = 0; i < 600; i++) c.fillRect(hash(i) * w, hash(i * 3) * h * 0.5, 2, 2); });
  const wallPlane = (k, tex, w, h, x, y, z, ry, rep = 1) => { const t2 = tex.clone(); t2.wrapS = THREE.RepeatWrapping; t2.repeat.set(w / (2.6 * rep), 1); t2.needsUpdate = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ map: t2, roughness: 0.9 })); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; p.receiveShadow = true; W.sets[k].add(p); return p; };
  const plane = (k, mat, w, d, x, y, z, rx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.x = rx; p.position.copy(at(k, x, y, z)); p.receiveShadow = true; W.sets[k].add(p); return p; };
  const box = (k, mat, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(at(k, x, y, z)); b.castShadow = true; b.receiveShadow = true; W.sets[k].add(b); return b; };
  const art = async (k, src, x, y, z, ry, sz) => { const tx = await new THREE.TextureLoader().loadAsync(src); tx.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group();
    const fr = new THREE.Mesh(new THREE.BoxGeometry((sz + 0.05) * S, (sz + 0.05) * S, 0.03 * S), new THREE.MeshStandardMaterial({ color: '#1c1c1f', roughness: 0.6 })); g.add(fr);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(sz * S, sz * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 })); pic.position.z = 0.017 * S; g.add(pic); g.position.copy(at(k, x, y, z)); g.rotation.y = ry; W.sets[k].add(g); };
  // ---- the KITCHEN: 5.2 x 4.4 m, 2.6 m high
  { const k = 'kit'; setG(k);
    const floorT = T7.canvasTex(256, 256, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#ece6da' : '#2f3a4a'; c.fillRect(i * 64, j * 64, 64, 64); } c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 400; i++) c.fillRect(hash(i) * 256, hash(i + 7) * 256, 2, 2); });
    floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(5.2 / 1.2, 4.4 / 1.2);
    plane(k, new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.35 }), 5.2, 4.4, 0, 0, 0.1, -Math.PI / 2);
    const wt = wallTex('#f2dcc4', '#f7f7f4');
    wallPlane(k, wt, 5.2, 2.6, 0, 1.3, -2.0, 0); wallPlane(k, wt, 4.4, 2.6, -2.6, 1.3, 0.1, Math.PI / 2); wallPlane(k, wt, 4.4, 2.6, 2.6, 1.3, 0.1, -Math.PI / 2);
    wallPlane(k, wt, 5.2, 2.6, 0, 1.3, 2.3, Math.PI);
    // the ceiling: a slab 0.22 deep with a 0.5 m square patch over the toaster (hidden after the shot), a ragged rim, the sky above it
    const cm = new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.9 }), H0 = CEIL, th = 0.22, hx0 = TX - 0.25, hx1 = TX + 0.25, hz0 = TZ - 0.25, hz1 = TZ + 0.25;
    box(k, cm, hx0 + 2.6, th, 4.4, (-2.6 + hx0) / 2, H0 + th / 2, 0.1); box(k, cm, 2.6 - hx1, th, 4.4, (2.6 + hx1) / 2, H0 + th / 2, 0.1);
    box(k, cm, 0.5, th, hz0 + 2.1, TX, H0 + th / 2, (-2.1 + hz0) / 2 + 0.1 - 0.1); box(k, cm, 0.5, th, 2.3 - hz1, TX, H0 + th / 2, (2.3 + hz1) / 2);
    W.patch = box(k, cm, 0.5, th, 0.5, TX, H0 + th / 2, TZ);
    W.holeRim = new THREE.Group(); W.sets[k].add(W.holeRim);
    const wood = new THREE.MeshStandardMaterial({ color: '#b98a5a', roughness: 0.85 }), plas = new THREE.MeshStandardMaterial({ color: '#efe9de', roughness: 0.95 });
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, r = 0.2 + 0.05 * hash(i); const s = new THREE.Mesh(new THREE.BoxGeometry(0.06 * S, (0.06 + 0.12 * hash(i + 2)) * S, 0.02 * S), i % 3 ? plas : wood);
      s.position.copy(at(k, TX + Math.cos(a) * r, H0 - 0.03 - 0.03 * hash(i + 4), TZ + Math.sin(a) * r)); s.rotation.set(0.5 * (hash(i + 5) - 0.5), -a, 0.6 * (hash(i + 6) - 0.5)); s.castShadow = true; W.holeRim.add(s); }
    W.holeSky = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * S, 0.6 * S), new THREE.MeshBasicMaterial({ color: '#cfe4ff' })); W.holeSky.rotation.x = Math.PI / 2; W.holeSky.position.copy(at(k, TX, H0 + th + 0.6, TZ)); W.sets[k].add(W.holeSky);
    W.holeShaft = point(k, '#fff3dc', [TX, H0 - 0.2, TZ], 0, 4);
    // the worktop run on the back wall: cabinets from x -0.9, the gas hob, the sink, the canopy, shelves; the window
    for (const x of [-0.5, 0.5, 1.5]) pfAt('base-cabinet-run-71d050', k, x, 0, -1.7);
    { const c2 = pfAt('base-cabinet-run-71d050', k, 2.3, 0, -1.7); c2.scale.x *= 0.6; }
    const quartz = T7.canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#f2efe9'; c.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { c.strokeStyle = `rgba(150,140,130,${0.05 + 0.08 * hash(i)})`; c.lineWidth = 1 + 2 * hash(i + 1); c.beginPath(); c.moveTo(hash(i + 2) * w, 0); c.bezierCurveTo(hash(i + 3) * w, h * 0.3, hash(i + 4) * w, h * 0.7, hash(i + 5) * w, h); c.stroke(); } });
    quartz.wrapS = THREE.RepeatWrapping; quartz.repeat.set(3, 1);
    box(k, new THREE.MeshStandardMaterial({ map: quartz, roughness: 0.25 }), 3.6, 0.04, 0.66, 0.7, WT - 0.02, -1.69);
    pfAt('kitchen-sink-7ea438', k, 1.55, WT - 0.3 + 0.3, -1.72);
    const hb = pfBox('hob-01fe88'); pfAt('hob-01fe88', k, HOBX, WT - hb.min.y, -1.68); W.hobTop = WT + (hb.max.y - hb.min.y) * 0.3;
    pfAt('kitchen-extraction-canopy-94df44', k, HOBX, 1.55, -1.55);
    pfAt('open-kitchen-shelf-f751de', k, 1.55, 1.95, -1.84); pfAt('crockery-set-43bd4b', k, 1.55, 1.99, -1.84);
    pfAt('microwave-oven-7f60d4', k, 2.25, WT, -1.72);
    pfAt('bread-loaf-0e0ab5', k, -0.6, WT, -1.78, { ry: 0.3 });
    pfAt('kitchen-bin-ac6752', k, 2.25, 0, -0.9, { ry: -Math.PI / 2 });
    const win = SC.windowView(1.1, 0.8, 'trees'); win.position.copy(at(k, 1.55, 1.42, -1.995)); W.sets[k].add(win);
    const frm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }); for (const [w, h, x, y] of [[1.2, 0.06, 1.55, 1.85], [1.2, 0.06, 1.55, 1.0], [0.06, 0.9, 0.97, 1.42], [0.06, 0.9, 2.13, 1.42]]) box(k, frm, w, h, 0.05, x, y, -1.97);
    // the island (breakfast bar)
    pfAt('kitchen-island-47f4c8', k, ISL.x, 0, ISL.z); const ib = pfBox('kitchen-island-47f4c8'); W.IT = ib.max.y; W.islBox = ib; W.islFront = ISL.z + ib.max.z;
    // the breakfast nook: a small bar table, a stool, the coffee machine, the plaque and the two song covers on the back wall
    { const tm = new THREE.MeshStandardMaterial({ color: '#7a5236', roughness: 0.6 }); W.nookTop = 1.0; box(k, tm, 0.9, 0.04, 0.55, NOOK.x + 0.3, W.nookTop - 0.02, NOOK.z + 0.2);
      box(k, new THREE.MeshStandardMaterial({ color: '#2a2a2e', metalness: 0.6, roughness: 0.4 }), 0.05, W.nookTop - 0.04, 0.05, NOOK.x + 0.3, (W.nookTop - 0.04) / 2, NOOK.z + 0.2);
      pfAt('office-coffee-machine-9da5e6', k, NOOK.x + 0.6, W.nookTop, NOOK.z + 0.05, { ry: 0.3 }); pfAt('bar-stool-0de3c8', k, NOOK.x + 0.4, 0, NOOK.z + 0.75, { ry: 0.4 }); }
    const pq = B.plaque(); pq.position.copy(at(k, NOOK.x, 1.65, -1.98)); W.sets[k].add(pq);
    await art(k, '/web/assets/eggs/llamacorn.jpg', NOOK.x - 0.55, 1.6, -1.985, 0, 0.42);
    await art(k, '/web/assets/eggs/roblox_song.jpg', -2.585, 1.55, -0.6, Math.PI / 2, 0.42);
    // light: a shadow-casting warm key over the island, the window's cool fill, a practical over the nook
    spot(k, '#fff1e0', [TX - 0.6, 2.5, 1.5], [TX, 0.9, -0.2], qn('kk', 230), { angle: 0.95 });
    point(k, '#dceaff', [1.55, 1.6, -1.4], qn('kwin', 8), 5);
    point(k, '#ffd9a8', [NOOK.x + 0.2, 2.2, NOOK.z + 0.4], qn('knook', 6), 3.5);
    W.ring = prop(B.gasRing(0.065)); W.ring.position.copy(at(k, HOBX - 0.13, W.hobTop, HOBZ + 0.05)); W.ring.visible = false;
    W.landAt = at(k, HOBX + 0.1, 0, HOBZ + 0.85);
  }
  // the ring belongs to the kitchen (kept out of the props list so it stays where it is)
  W.props.splice(W.props.indexOf(W.ring), 1); W.sets.kit.add(W.ring); W.ring.position.copy(Lk(HOBX - 0.13, W.hobTop, HOBZ + 0.05)); W.ring.visible = true;
  W.heroP = Lk(TX, W.IT, TZ); W.knobP = W.heroP.clone().add(M(0.07, 0.21 * 0.46, 0.115));
  // ---- UPSTAIRS: the bedroom (4 x 4 m), the bed on the left wall, the hole beside it
  { const k = 'bed'; setG(k);
    const fl = T7.canvasTex(256, 256, (c) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#b98a5c' : '#c49868'; c.fillRect(0, i * 32, 256, 32); c.fillStyle = 'rgba(0,0,0,0.15)'; c.fillRect(0, i * 32, 256, 2); } }); fl.wrapS = fl.wrapT = THREE.RepeatWrapping; fl.repeat.set(4, 4);
    const fm = new THREE.MeshStandardMaterial({ map: fl, roughness: 0.6 });
    W.bedHole = at(k, 1.15, 0, -0.55);
    // the floor in pieces round a 0.5 m patch at the hole
    const hx = 1.15, hz = -0.55; box(k, fm, hx - 0.25 + 2, 0.1, 4, (-2 + hx - 0.25) / 2, -0.05, 0); box(k, fm, 2 - hx - 0.25, 0.1, 4, (2 + hx + 0.25) / 2, -0.05, 0);
    box(k, fm, 0.5, 0.1, hz - 0.25 + 2, hx, -0.05, (-2 + hz - 0.25) / 2); box(k, fm, 0.5, 0.1, 2 - hz - 0.25, hx, -0.05, (2 + hz + 0.25) / 2);
    W.bedPatch = box(k, fm, 0.5, 0.1, 0.5, hx, -0.05, hz);
    const bw = wallTex('#cfd8ec', '#b8c4dc'); wallPlane(k, bw, 4, 2.5, 0, 1.25, -2, 0); wallPlane(k, bw, 4, 2.5, -2, 1.25, 0, Math.PI / 2); wallPlane(k, bw, 4, 2.5, 2, 1.25, 0, -Math.PI / 2); wallPlane(k, bw, 4, 2.5, 0, 1.25, 2, Math.PI);
    const cm2 = new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.9 });
    box(k, cm2, hx - 0.25 + 2, 0.1, 4, (-2 + hx - 0.25) / 2, 2.55, 0); box(k, cm2, 2 - hx - 0.25, 0.1, 4, (2 + hx + 0.25) / 2, 2.55, 0);
    box(k, cm2, 0.5, 0.1, hz - 0.25 + 2, hx, 2.55, (-2 + hz - 0.25) / 2); box(k, cm2, 0.5, 0.1, 2 - hz - 0.25, hx, 2.55, (2 + hz + 0.25) / 2);
    W.bedPatchC = box(k, cm2, 0.5, 0.1, 0.5, hx, 2.55, hz);
    W.bedRim = new THREE.Group(); W.sets[k].add(W.bedRim);
    for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; const s = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, 0.12 * S, 0.02 * S), new THREE.MeshStandardMaterial({ color: '#a8784a', roughness: 0.8 })); s.position.copy(at(k, hx + Math.cos(a) * 0.24, 0.03, hz + Math.sin(a) * 0.24)); s.rotation.set(0.4 * (hash(i) - 0.5), -a, 0.5 * (hash(i + 1) - 0.5)); W.bedRim.add(s); }
    const bb = pfBox('bed-6e10e8'); pfAt('bed-6e10e8', k, -0.6, 0, -0.75, { ry: 0 }); W.bedBox = bb; W.mattress = bb.max.y * qn('mat', 0.55);
    W.bedSit = at(k, -0.6, W.mattress + qn('bsy', -0.38), -1.25 + qn('bsz', 0));
    const win = SC.windowView(1.0, 0.9, 'trees'); win.position.copy(at(k, 1.0, 1.5, -1.995)); W.sets[k].add(win);
    spot(k, '#fff1e0', [1.2, 2.4, 1.6], [-0.2, 0.6, -0.6], qn('bk', 210), { angle: 0.95 });
    point(k, '#dce6ff', [1.0, 1.6, -1.6], 7, 5);
  }
  // ---- OUTSIDE: the house on its lawn
  { const k = 'out'; setG(k);
    const g = new THREE.Mesh(new THREE.PlaneGeometry(200 * S, 200 * S), new THREE.MeshStandardMaterial({ color: '#6fae4a', roughness: 0.95 })); g.rotation.x = -Math.PI / 2; g.position.copy(at(k, 0, 0, 0)); g.receiveShadow = true; W.sets[k].add(g);
    const path = new THREE.Mesh(new THREE.PlaneGeometry(1.4 * S, 12 * S), new THREE.MeshStandardMaterial({ color: '#cfc6b4', roughness: 0.9 })); path.rotation.x = -Math.PI / 2; path.position.copy(at(k, 0, 0.01, 8)); W.sets[k].add(path);
    pfAt('two-storey-family-house-c63c4a', k, 0, 0, 0); const hb = pfBox('two-storey-family-house-c63c4a'); W.houseBox = hb;
    W.roofP = at(k, 0.2, hb.max.y * qn('roofk', 0.78), 0.8);
    W.roofPatch = box(k, new THREE.MeshStandardMaterial({ color: '#5a3a2e', roughness: 0.8 }), 0.01, 0.01, 0.01, 0, -5, 0);
    for (const [x, z] of [[-8, -4], [7, -6], [-10, 6], [10, 4]]) { const tr = new THREE.Mesh(new THREE.SphereGeometry(2.2 * S, 12, 10), new THREE.MeshStandardMaterial({ color: '#3f7a32', roughness: 0.9 })); tr.position.copy(at(k, x, 3.2, z)); tr.castShadow = true; W.sets[k].add(tr); const tk = new THREE.Mesh(new THREE.CylinderGeometry(0.2 * S, 0.3 * S, 2.4 * S, 8), new THREE.MeshStandardMaterial({ color: '#6b4a2a' })); tk.position.copy(at(k, x, 1.2, z)); W.sets[k].add(tk); }
  }
  // ---- the villagers (outside, on the lawn)
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * avH }); scene.add(v.root); v.root.visible = false; return v; });
  // ---- props
  W.stick = prop(B.toastStick());
  W.stickTipAt = () => { W.stick.updateMatrixWorld(true); return W.stick.localToWorld(v3(0.64 * S, 0.035 * S, 0)); };
  W.fall = prop(B.slice({ butter: true }));
  W.splat = prop(B.splat());
  W.coil = prop(B.micaCoil()); W.coilP = Lk(TX, W.IT, TZ); W.coil.position.copy(W.coilP);
  W.strip = new THREE.Group(); { const pb = T7.wrap((m) => { const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.06), new THREE.MeshStandardMaterial({ color: '#f2f0ea', roughness: 0.5 })); b2.position.y = 0.02; m.add(b2);
      for (let i = 0; i < 3; i++) { const h = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.002, 0.03), new THREE.MeshStandardMaterial({ color: '#3a3a3a' })); h.position.set(-0.07 + i * 0.06, 0.041, 0); m.add(h); } }); W.strip.add(pb);
    W.switchLed = new THREE.Mesh(new THREE.BoxGeometry(0.03 * S, 0.02 * S, 0.035 * S), new THREE.MeshBasicMaterial({ color: '#501010' })); W.switchLed.position.set(0.11 * S, 0.045 * S, 0); W.strip.add(W.switchLed); }
  prop(W.strip); W.strip.position.copy(Lk(TX + 0.42, W.IT, TZ + 0.1)); W.strip.rotation.y = 0.2; W.switchP = W.strip.position.clone().add(M(0.105, 0.05, 0.02));
  W.stripSide = W.leftSide;   // which hand reaches the switch (the strip sits to the character's... checked on the stills)
  { const cd = B.cord(W.coilP.clone().add(M(0.13, 0.03, 0)), W.strip.position.clone().add(M(-0.13, 0.02, 0)), 0.02); prop(cd); W.cordM = cd; }
  W.rig = prop(B.nichromeRig()); W.rig.position.copy(Lk(TX, W.IT, TZ));
  W.rigSlices = [prop(B.slice()), prop(B.slice())];
  W.rigLight = new THREE.PointLight('#ff7a2a', 0, 1.2 * S, 1.6); scene.add(W.rigLight);
  W.cut = prop(B.cutawayToaster()); W.cut.position.copy(Lk(TX, W.IT, TZ));
  W.hero = prop(B.heroToaster()); W.hero.position.copy(W.heroP);
  W.heroSlices = [prop(B.slice()), prop(B.slice())];
  W.phone = prop(phone()); W.phone.scale.setScalar(0.55); W.phoneG = prop(phone()); W.phoneG.scale.setScalar(0.55);
  W.pale = prop(B.slice()); W.knife = prop(new THREE.Group());
  W.fspring = prop(B.freightSpring()); W.springK = 0.62;
  W.welder = prop(B.arcWelder()); W.welder.position.copy(Lk(TX + 1.25, 0, TZ + 0.15)); W.welder.rotation.y = -1.2;
  { const top = W.IT + 0.42 * W.springK, hp = Lk(TX, top, TZ); W.clampP = hp.clone().add(M(0.175, 0.08, 0)); W.welder.cables(W.clampP, hp.clone().add(M(0.17, 0.03, -0.06))); W.needle = W.welder.userData.needle; }
  W.arcLight = new THREE.PointLight('#cfe4ff', 0, 2 * S, 1.6); scene.add(W.arcLight);
  W.slotLight = new THREE.PointLight('#ff6a1a', 0, 3.5 * S, 1.5); scene.add(W.slotLight);
  W.beams = [prop(B.beam(RIM.pink, 7, 0.045)), prop(B.beam(RIM.cyan, 7, 0.045))];
  W.shots2 = [prop(B.slice()), prop(B.slice())];
  W.plate = prop(B.plate(0.12)); W.plateP = Lk(TX - 0.82, W.IT, TZ - 0.02);
  W.falls = [prop(B.slice()), prop(B.slice())];
  W.pot = prop(B.coffeePot()); W.cup = prop(B.mug('#e0242f')); W.stream = prop(B.pourStream());
  // the welding mask on your head (a pivot at the brow: up = flipped back)
  { const c = W.you; rs(c); c.root.position.set(0, 0, 0); c.root.rotation.set(0, 0, 0); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); });
    const sz = hb.getSize(v3()), top = c.head.worldToLocal(v3((hb.min.x + hb.max.x) / 2, hb.max.y - sz.y * 0.18, (hb.min.z + hb.max.z) / 2 - sz.z * 0.05));
    W.maskPivot = new THREE.Group(); W.maskPivot.position.copy(top); c.head.add(W.maskPivot);
    W.mask = B.weldMask(); W.mask.scale.setScalar(sz.x / S / 0.3 * qn('maskk', 1.0)); W.mask.position.set(0, -sz.y * 0.3, sz.z * 0.52); W.maskPivot.add(W.mask); W.mask.visible = false; W.props.push(W.mask);
    W.headSz = sz; }
  // ---- effects
  W.sparks = B.sparks(scene, 400); W.dust = B.dustSprites(scene, 220); W.debris = B.debris(scene, 500);
  W.fxA = installActionFX(ctx);
  W.skies = {};
  { const plates = [], GAIN = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53]; for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: GAIN[i] });
    W.skies.day = skyRing(scene, plates, { gain: 1.0, sea: '#6fae4a', low: '#8ab4dd', top: '#4a86d2', fadeTop: 0.35 }); W.skies.day.position.copy(Lo(0, 0, 0)); }
  ctx.sky.visible = false;
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  heightFog(scene, { colour: '#d6e4ec', density: 0.0002, top: 6, falloff: 0.03, far: 3000 });
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.4, minEx: 0.55, maxEx: 1.25,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.07 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx); for (const o of [W.rig, ...W.rigSlices]) W.cm.keep(o);
  W.shots = shots();
  window.__ep847 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  console.warn('boxes island ' + JSON.stringify([W.islBox.min.toArray().map((x) => +x.toFixed(2)), W.islBox.max.toArray().map((x) => +x.toFixed(2))]) + ' bed ' + JSON.stringify([W.bedBox.min.toArray().map((x) => +x.toFixed(2)), W.bedBox.max.toArray().map((x) => +x.toFixed(2))]) + ' house ' + JSON.stringify(W.houseBox.max.toArray().map((x) => +x.toFixed(2))));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  if (ctx.pro && ctx.pro.accumulate) {   // fast moments and cuts: a short shutter (no see-through doubles, no smear across a cut)
    const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    const fast = [T.flare, T.burn, T.drop, T.land, T.snap, T.pop0, T.pop, T.springIn, T.arcHit, T.boom, T.bedHit, T.roofHit, T.flump1, T.flump2];
    ctx.pro.accumulate = (r, t) => { const cut = W.shots.some((x) => Math.abs(t - x.t0()) < 0.04); ctx.pro.shutter = cut || fast.some((f) => t > f - 0.1 && t < f + 0.5) ? sh0 * 0.3 : sh0; return acc0(r, t); };
  }
  return expose(ctx, renderAt, 1.0, T);
}
