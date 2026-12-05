// ep848 INV-048 "The High School Hall Pass" (video-farm stories/oddtilt-originals/INV-048_high_school_hall_pass.md: one of the
// user's five school hook shorts, 2026-12-03), ~33 s, 9:16, narrated by Brady J (tools/ep848/narr.py). The algebra teacher (the
// rich trend boy) guards the HALL PASS in a nuclear-football case (beacon, keypad); You (the soft trend boy) ask to pee and get a
// rusty 1998 hubcap. You laminate a forged pass; on the stair landing the hall monitor (Itadori in a sash) dropkicks you (impact
// frame): you tumble down the flight and smash through the varsity trophy case (the TOY FAN TV gold record stays on the felt).
// Shouting in the wreck with a trophy on your head; you bolt a toilet onto a backless office chair with a lawnmower motor, hose it
// to the city water main and ride it in front of third-period algebra (Gojo, Luffy, Sukuna, two villagers). The teacher
// spite-flushes: the bowl swells and detonates like a frag grenade (crystal-fracture impact frame, shards, a water burst,
// shockwave); you're blasted to the back wall; the ceiling AC unit drops and flattens him; the hose fountains on.
// Sets in metres (S = 3.4 units a metre); only the shot's set is shown. Props in engine/hallpass848.js.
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
import * as T7 from '../engine/toaster769.js';
import * as SC from '../engine/school771.js';
import * as T5 from '../engine/toilet775.js';
import * as LK from '../engine/locker774.js';
import * as B from '../engine/toast847.js';
import * as H from '../engine/hallpass848.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep848';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: 'farm_trend_soft_boy', tch: 'farm_trend_rich_boy', yuji: 'farm_yuji', gojo: 'farm_gojo', luffy: 'farm_luffy', sukuna: 'farm_sukuna' };
const LSC = qn('lsc', 1.1);
const VILL = ['rosie', 'bob'];

// ---- light per set: vivid and clear (no haze, no bloom), a warm shadow-casting key, pink / cyan rims
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#ffe9d0', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.42), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const CLSE = { ...BASE, ...P({ hemiSky: '#f4f6f2', hemiGround: '#6a6458', sunColor: '#fff4e4' }), sunDir: v3(0.35, 0.75, 0.55), sunI: qn('csun', 1.1), hemiI: qn('chem', 0.62), amb: 0.06, envI: 0.45, bounce: 0.35, exposure: qn('cx', 1.0) };
const HALE = { ...CLSE, ...P({ hemiSky: '#eef2ff', hemiGround: '#5e5a66' }), sunDir: v3(0.6, 0.7, 0.3), exposure: qn('hx', 1.0) };
// ---- WARM (the default since 2026-12-04, the user: "the videos come out too bright, can you try using a warm light?" -> "all five
// warm"; ?warm=0 = the first final's light): a ~3200 K amber key, a cooler dimmer fill / sky, lower exposure, cream surfaces
// (warmSet below). Rims and the grade (sat / contrast / clarity) unchanged. Same recipe as ep850 (itt-renderer 27b1bbb).
const WARM = qn('warm', 1);
const qs = (k, d) => (Q.get(k) ? '#' + Q.get(k) : d);
if (WARM) for (const E of [CLSE, HALE]) Object.assign(E, P({ sunColor: qs('wsun', '#ffdab0'), hemiSky: '#c4d2ec', hemiGround: '#5a4a3a' }), { sunI: E.sunI * qn('wsi', 0.9), hemiI: qn('whem', 0.46), amb: 0.045, envI: 0.36, bounce: 0.28, exposure: qn('wex', 1.0) });
const KEYC = WARM ? qs('wkey', '#ffd6a8') : '#fff1e0', COOLC = WARM ? '#c6d6ff' : null, WF = WARM ? qn('wfill', 0.6) : 1;
const ENVS = { cls: CLSE, hall: HALE };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { cls: [0, 0], hall: [60, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lc = (x, y, z) => L('cls', x, y, z), Lh = (x, y, z) => L('hall', x, y, z);
const CEIL = 3.0;
const TD = v3(-1.35, 0, -2.15);       // the teacher's desk
const YD = v3(1.4, 0, -0.4);        // your desk (row 1), your seat behind it at z -0.2 facing the board
const P0 = v3(0.4, 0, -1.25);       // where the toilet chair parks (facing the class)
const MAINP = v3(3.5, 0, -1.6);     // the water main on the right wall
const TF = v3(-0.25, 0, -1.35);      // the teacher at the flush (facing +x), the AC unit above him
const HT = 2.4;                     // the hall: the landing's height; the flight runs z 0 -> -4 (12 steps), the floor below to z -7
const CASEZ = -6.76;                // the trophy case's centre (back at -7)

// ---- helpers (ep847's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.hips.position.x = 0; c.hips.position.z = 0; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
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
const footOf = (c, side) => { c.root.updateMatrixWorld(true); return c.knee[side].localToWorld(v3(0, -c.J.shin * 1.0, 0)); };
function armsDown(c) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, c.sx[i] * 0.06); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
function stand(c, p, yaw = 0, sc = LSC) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); armsDown(c); c.root.updateMatrixWorld(true); }
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S / c.root.scale.x, y * S / c.root.scale.x, z * S / c.root.scale.x)); };
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = Math.atan2(Math.sin(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z)), Math.cos(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z))); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.15 * S, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function sitPose(c, k = 1, shin = 1) { c.legs.forEach((l) => { l.rotation.x = -1.5 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k * shin; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
// the root's height so the thighs rest on a seat whose top is at world y `top` (after the pose is set)
function seatOn(c, top) { c.root.updateMatrixWorld(true); const y = Math.min(...c.legs.map((l) => l.getWorldPosition(v3()).y)) - qn('thk', 0.5) * QS * c.root.scale.x; c.root.position.y += top - y; c.root.updateMatrixWorld(true); }
const qYaw = (y) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, y, 0));
function hold(o, c, side, off = v3(0, 0, 0), q = null) { const h = handOf(c, side); o.visible = true; o.position.copy(h).add(off); if (q) o.quaternion.copy(q); return h; }
// the body's sample points (joints and the head) for the floor / stairs test
function bodyPts(c) { c.root.updateMatrixWorld(true); const pts = [c.head.localToWorld(W.headC.clone()), c.head.localToWorld(W.headTop.clone()), c.neck.getWorldPosition(v3()), c.hips.getWorldPosition(v3())];
  for (const s of [0, 1]) pts.push(handOf(c, s), footOf(c, s), c.knee[s].getWorldPosition(v3()), c.elbow[s].getWorldPosition(v3())); return pts; }
// lift a posed body so no sample point is under the surface (+ margin): contact, never through
function clearOf(c, surf, margin = qn('marg', 0.11) * S) { let dy = 0; for (const p of bodyPts(c)) dy = Math.max(dy, surf(p.x, p.z) + margin - p.y); if (dy > 0) { c.root.position.y += dy; c.root.updateMatrixWorld(true); } return dy; }
// a whole-body pose about the hips: centre C (world), pitch rx (YXZ order after the yaw), roll rz
function bodyAt(c, C, yaw, rx, rz = 0, sc = LSC) { c.root.visible = true; rs(c); c.root.scale.setScalar(sc); c.root.rotation.set(rx, yaw, rz, 'YXZ'); c.root.updateMatrixWorld(true);
  const off = v3(0, (c.hipY ?? 2) * QS * sc, 0).applyQuaternion(c.root.quaternion); c.root.position.copy(C).sub(off); armsDown(c); c.root.updateMatrixWorld(true); }
function flail(c, t, k = 1, seed = 0) { for (const s of [0, 1]) { const ph = t * 13 + s * 2.1 + seed;
  c.arms[s].quaternion.identity(); c.arms[s].rotation.set(k * (1.2 * Math.sin(ph) - 0.6), 0, c.sx[s] * k * (1.3 + 0.8 * Math.sin(ph * 0.7 + 1)));
  c.elbow[s].rotation.x = -k * (0.6 + 0.5 * Math.sin(ph * 1.3)); c.legs[s].rotation.x = k * 0.9 * Math.sin(t * 11 + s * 2.6 + seed); c.knee[s].rotation.x = k * (0.5 + 0.5 * Math.sin(t * 9 + s));
  c.legs[s].rotation.z = c.sx[s] * k * 0.35; } }
// the hall's walkable surface (world): the landing, the 12 steps (their tops, widened 0.12 m so a limb never cuts a nose), the floor
function hallSurf(x, z) { const lz = z / S - ORG.hall[1]; const st = (zz) => (zz >= 0 ? HT : zz <= -4 ? 0 : HT - 0.2 * Math.ceil(-zz / (4 / 12) - 1e-6)); return Math.max(st(lz - 0.12), st(lz), st(lz + 0.12)) * S; }
const clsSurf = () => 0;

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    nuclear: inLine(0, 'nuclear'), codes: inLine(0, 'codes'),
    pee: inLine(1, 'pee'), hands: inLine(1, 'hands'), rusty: inLine(1, 'rusty'), nineteen: inLine(1, 'nineteen'),
    laminated: inLine(2, 'laminated'), instead: inLine(2, 'instead'), hall: inLine(2, 'hall'), dropkicks: inLine(2, 'dropkicks'), stairs: inLine(2, 'stairs'),
    ragdolling: inLine(2, 'ragdolling'), through: inLine(2, 'through'), trophy: inLine(2, 'trophy'),
    toilet3: inLine(3, 'toilet', 2), algebra: inLine(3, 'algebra'),
    bolt: inLine(4, 'bolt'), motorized: inLine(4, 'motorized'), chair: inLine(4, 'chair'), wired: inLine(4, 'wired'), water: inLine(4, 'water'),
    spite: inLine(5, 'spite-flushes'), handle: inLine(5, 'handle'), detonating: inLine(5, 'detonating'), frag: inLine(5, 'frag'), crushing: inLine(5, 'crushing'), flat: inLine(5, 'flat'), falling: inLine(5, 'falling'),
  });
  T.give = T.hands + 0.15; T.lamIn = T.laminated - 0.05; T.lamOut = T.lamIn + 0.75;
  T.kick = T.dropkicks + 0.2; T.bottom = T.kick + 2.25; T.smash = Math.max(T.through + 0.1, T.bottom + 0.35); T.settle = T.smash + 0.4;
  T.rev = T.motorized + 0.1; T.roll0 = T.chair - 0.25; T.roll1 = T.water + 0.4; T.swivel = T.roll1 + 0.2;
  T.flush = T.spite + 0.12; T.boom = T.detonating + 0.08; T.drop = T.crushing - 0.05; T.crush = T.drop + 0.24;
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const c = Lc, h = Lh;
  add('hook', () => 0, 'cls', (u) => ({ pos: c(TD.x + qn('hkx', 1.25) - 0.2 * u, qn('hky', 1.35), TD.z + qn('hkz', 2.4) - 0.5 * easeOut(u)), look: c(TD.x + 0.05, 1.12, TD.z - 0.35), fov: qn('hfov', 64) }), poseHook);
  add('codes', () => T.nuclear - 0.22, 'cls', (u) => { const p = W.caseP; return { pos: p.clone().add(M(0.3 - 0.06 * u, 0.42 - 0.04 * u, 0.62 - 0.08 * u)), look: p.clone().add(M(0, 0.12, -0.05)), fov: 56 }; }, poseHook);
  add('ask', () => T.l1 - 0.04, 'cls', (u) => ({ pos: c(YD.x + qn('akx', 0.75) - 0.08 * u, 1.3, YD.z + qn('akz', -1.5) + 0.1 * u), look: c(YD.x - 0.15, 1.0, YD.z + 0.4), fov: qn('askf', 62) }), poseAsk);
  add('hand', () => T.hands - 0.32, 'cls', (u) => ({ pos: c(YD.x + qn('hdx', 1.5) - 0.08 * u, 1.45, YD.z - 1.8), look: c(YD.x - 0.1, 1.0, YD.z - 0.45), fov: 64 }), poseAsk);
  add('rusty', () => T.rusty - 0.08, 'cls', (u) => ({ pos: c(YD.x + 0.75 - 0.05 * u, 1.2, YD.z - 0.6 + 0.05 * u), look: c(YD.x, 0.9, YD.z + 0.35), fov: 58 }), poseAsk);
  add('forge', () => T.l2 - 0.04, 'cls', (u) => ({ pos: c(YD.x - 0.55, 1.35 - 0.05 * u, YD.z - 1.05 + 0.1 * u), look: c(YD.x, 0.95, YD.z + 0.25), fov: 60 }), poseForge);
  add('monitor', () => T.hall - 0.12, 'hall', (u) => ({ pos: h(qn('mx', 0.85), HT + 1.55, qn('mz', 2.95) - 0.12 * u), look: h(-0.15, HT + 1.2, 0.8), fov: qn('mf', 62) }), poseHall);
  add('kick', () => T.dropkicks - 0.12, 'hall', (u, t) => kickCam(t), poseHall);
  add('angry1', () => T.l3 - 0.08, 'hall', (u) => ({ pos: h(0.45 - 0.05 * u, 1.1, CASEZ + 2.7 - 0.3 * easeOut(u)), look: h(0, 0.95, CASEZ), fov: 58 }), poseAngry1);
  add('angry2', () => T.toilet3 - 0.1, 'hall', (u) => ({ pos: h(0.8, 0.45, CASEZ + 3.1 - 0.15 * u), look: h(0, 1.15, CASEZ + 0.8), fov: 64 }), poseAngry2);
  add('bolt', () => T.l4 - 0.04, 'cls', (u) => ({ pos: c(MAINP.x - qn('box', 2.0) + 0.06 * u, 1.2, MAINP.z - qn('boz', 1.0) + 0.05 * u), look: c(MAINP.x - 0.95, 0.7, MAINP.z + 0.35), fov: 62 }), poseBolt);
  add('rollin', () => T.roll0, 'cls', (u) => ({ pos: c(-1.4 + 0.1 * easeInOut(u), 1.7, 0.3 - 0.1 * u), look: c(lerp(2.4, 0.5, easeInOut(u)), 0.9, -1.3), fov: qn('rf', 68) }), poseRoll);
  add('flush', () => T.l5 - 0.06, 'cls', (u) => ({ pos: c(qn('flx', 1.3) - 0.08 * u, qn('fly', 2.15), qn('flz', -3.05) + 0.05 * u), look: c(-0.05, 1.1, -1.3), fov: qn('flf', 70) }), poseFlush);
  add('bulge', () => T.handle + 0.42, 'cls', (u) => ({ pos: c(P0.x + qn('bgx', 1.6) - 0.05 * u, qn('bgy', 0.55), P0.z + qn('bgz', -0.45) - 0.05 * u), look: c(P0.x, 0.8, P0.z), fov: 60 }), poseFlush);
  add('boom', () => T.boom - 0.05, 'cls', (u) => ({ pos: c(qn('bmx', -2.7), qn('bmy', 1.7), qn('bmz', -2.75)), look: c(qn('blx', 0.4), qn('bly', 1.15), qn('blz', 0.3)), fov: qn('bmf', 72) }), poseBoom);
  add('ac', () => T.drop - 0.45, 'cls', (u, t) => ({ pos: c(TF.x + 1.25 - 0.08 * u, lerp(0.85, 1.6, smooth(T.crush + 0.05, T.crush + 0.5, t)), TF.z + 2.2 - 0.1 * u), look: c(TF.x, lerp(1.55, 0.3, smooth(T.crush + 0.05, T.crush + 0.5, t)), TF.z + 0.2), fov: qn('acf', 72) }), poseBoom);
  add('end', () => T.flat + 0.55, 'cls', (u) => ({ pos: c(1.5 - 0.2 * u, 2.3, 1.1 - 0.1 * u), look: c(-0.1, 0.35, -1.0), fov: 66 }), poseBoom);
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}
// one moving shot from the kick to the case: side-on from outside the open rail (+x), easing after the tumbling body
function kickCam(t) {
  const avg = v3(); let n = 0; for (let k = 0; k < 6; k++) { avg.add(youPath(Math.max(T.kick - 0.3, t - 0.06 * k))); n++; } avg.divideScalar(n);
  const lz = avg.z / S - ORG.hall[1], ly = avg.y / S;
  const pre = smooth(T.dropkicks - 0.12, T.kick, t);
  const look = Lh(0, lerp(HT + 1.0, ly + 0.15, pre), lerp(1.0, lz - 0.3, pre));
  const pos = Lh(qn('kcx', 3.4), lerp(HT + 1.3, ly + 0.55, pre), lerp(1.2, lz + 0.9, pre));
  return { pos, look, fov: qn('kf', 70) };
}

// ---------------------------------------------------------------- the classroom poses
function teacherAtDesk(t, k = 1) { const c = W.tch; stand(c, Lc(TD.x + 0.05, 0, TD.z - 0.6), 0); c.torso.rotation.x = 0.08;
  reach(c, W.rightSide, W.caseP.clone().add(M(-0.44, 0.05, 0.12)), v3(-0.5, -1, 0.2)); reach(c, W.leftSide, W.caseP.clone().add(M(0.44, 0.05, 0.12)), v3(0.5, -1, 0.2));
  return c; }
function pupils(t, o = {}) {
  const seat = (c, x, z, yaw, ph) => { stand(c, Lc(x, 0, z), yaw); sitPose(c, 1); seatOn(c, Lc(0, W.chairTop, 0).y); for (const s of [0, 1]) reach(c, s, L2W(c, 0.18 * W.sd(s), qn('hy', 0.62), 0.4), v3(0.5 * W.sd(s), -1, 0)); if (o.look) lookAtP(c, o.look, 0.8); else c.neck.rotation.y = 0.15 * Math.sin(t * 0.7 + ph); };
  seat(W.gojo, -0.8, 1.7, Math.PI, 0); seat(W.luffy, 0.8, 1.7, Math.PI, 1); seat(W.sukuna, 2.4, 1.7, Math.PI, 2);
  W.vill.forEach((v, i) => { v.root.visible = true; v.root.position.copy(Lc(i ? 2.9 : -2.8, 0, 2.7)); v.root.rotation.y = Math.PI + (i ? 0.25 : -0.2);
    if (o.shock != null && t > o.shock) v.body('shock', t - o.shock, { loop: false }); else v.body('idle', t + i); v.face({ eyes: o.shock != null && t > o.shock ? 'wide' : blinkEyes(t, 3 + i), talk: null }); });
}
function poseHook(t) {
  W.case.visible = true; W.case.beacon(t, t > T.nuclear - 0.1 ? 1 : 0.3);
  const c = teacherAtDesk(t); face(c, t < T.nuclear ? 'skeptic' : 'angry', t, 0.3); lookAtP(c, W.shName === 'codes' ? W.caseP : Lc(TD.x + 1.2, 1.4, TD.z + 2.4), 0.8);
  seatYou(t); pupils(t);
}
function seatYou(t, squirm = 0) { const c = W.you; stand(c, Lc(YD.x, 0, YD.z + 0.5), Math.PI); sitPose(c, 1); seatOn(c, Lc(0, W.chairTop, 0).y);
  if (squirm) { c.root.position.y += 0.012 * S * Math.abs(Math.sin(t * 16)) * squirm; c.root.rotation.z = 0.05 * Math.sin(t * 9) * squirm; c.legs.forEach((l, i) => { l.rotation.z = (i ? 1 : -1) * 0.18 * squirm; }); }
  for (const s of [0, 1]) reach(c, s, L2W(c, 0.18 * W.sd(s), qn('hy', 0.62), 0.4), v3(0.5 * W.sd(s), -1, 0)); return c; }
function poseAsk(t) {
  W.case.visible = true; W.case.beacon(t, 0.3);
  const c = seatYou(t, 1); const up = smooth(T.l1, T.l1 + 0.25, t) * (1 - smooth(T.give - 0.3, T.give - 0.1, t));
  if (up > 0) reach(c, W.rightSide, lp3(L2W(c, -0.18, 0.62, 0.4), L2W(c, -0.25, 1.75, 0.15), up), v3(-0.6, -1, 0), up);
  // the teacher walks over from his desk and slaps the hubcap into your hands
  const tc = W.tch, a = smooth(T.l1 + 0.2, T.hands - 0.1, t), from = Lc(TD.x + 0.05, 0, TD.z - 0.6), mid = Lc(TD.x + 1.1, 0, TD.z + 0.4), to = Lc(YD.x - 0.2, 0, YD.z - 0.78);
  const p = a < 0.5 ? lp3(from, mid, a * 2) : lp3(mid, to, a * 2 - 1); stand(tc, p, a < 1 ? lerp(Math.atan2(to.x - from.x, to.z - from.z), 0.05, smooth(0.8, 1, a)) * smooth(0, 0.2, a) : 0.05);
  if (a > 0 && a < 1) { const ph = a * 9; tc.legs.forEach((l, i) => { l.rotation.x = 0.5 * Math.sin(ph * Math.PI + i * Math.PI); }); tc.arms.forEach((ar, i) => { ar.rotation.x = -0.35 * Math.sin(ph * Math.PI + i * Math.PI); }); }
  if (a >= 1) tc.root.rotation.y = 0.05;
  const give = smooth(T.give - 0.25, T.give, t), held = t >= T.give;
  const capAt = held ? L2W(c, 0, 0.85, 0.45) : lp3(L2W(tc, 0, 1.15, 0.35), L2W(c, 0, 0.85, 0.45), give);
  if (!held) reach(tc, W.rightSide, capAt.clone().add(M(0, 0.02, -0.05)), v3(-0.5, -1, 0)); else reach(tc, W.rightSide, L2W(tc, -0.25, 1.0, 0.1), v3(-0.6, -1, 0));
  W.hub.visible = t > T.l1 + 0.2; W.hub.position.copy(capAt); W.hub.quaternion.setFromEuler(new THREE.Euler(held ? 1.25 : 0.3, Math.PI, held ? 0.15 : 0, 'YXZ'));
  if (held) for (const s of [0, 1]) reach(c, s, capAt.clone().add(L2W(c, 0.16 * W.sd(s), 0, 0).sub(L2W(c, 0, 0, 0))), v3(0.5 * W.sd(s), -1, 0));
  face(tc, t < T.hands ? 'skeptic' : 'smug', t, 0.3); lookAtP(tc, c.head.getWorldPosition(v3()), 0.9);
  face(c, t < T.give ? 'nervous' : t < T.nineteen ? 'shocked' : 'skeptic', t, 0.4); lookAtP(c, t < T.give ? tc.head.getWorldPosition(v3()) : W.hub.position, 0.8);
  pupils(t);
}
function poseForge(t) {
  const c = seatYou(t); const lam = W.lam; lam.visible = true; lam.position.copy(Lc(YD.x - 0.05, W.deskTop, YD.z - 0.05)); lam.rotation.y = Math.PI;
  W.hub.visible = true; W.hub.position.copy(Lc(YD.x + 0.33, W.deskTop + 0.002, YD.z + 0.05)); W.hub.quaternion.identity();
  // the card goes in the back, slides out the front glossy, then up in your hand
  const a = smooth(T.lamIn, T.lamOut, t), lift = smooth(T.lamOut + 0.1, T.lamOut + 0.45, t);
  const slot = Lc(YD.x - 0.05, W.deskTop + 0.085, YD.z - 0.05);
  const pIn = slot.clone().add(M(0, 0.0, -0.18 + 0.36 * a)), pUp = L2W(c, -0.05, 1.05, 0.45);
  W.card.visible = true; W.card.position.copy(lp3(pIn, pUp, lift)); W.card.quaternion.setFromEuler(new THREE.Euler(lerp(-Math.PI / 2, 0, lift), Math.PI + 0.0, 0, 'YXZ'));
  if (lift > 0) reach(c, W.rightSide, W.card.position.clone().add(M(-0.07, -0.03, 0.0)), v3(-0.6, -1, 0)); else reach(c, W.rightSide, pIn.clone().add(M(-0.02, 0.02, 0.12)), v3(-0.6, -1, 0));
  face(c, lift > 0.5 ? 'grin' : 'focused', t, 0.4); lookAtP(c, W.card.position, 0.9);
  W.glint = lift > 0.6 && t < T.lamOut + 0.9 ? W.card.position.clone() : null;
  W.case.visible = true; W.case.beacon(t, 0.3); teacherAtDesk(t); face(W.tch, 'bored', t, 0.3); pupils(t);
}

// ---------------------------------------------------------------- the hall: the dropkick, the tumble, the case
// your hips' path (world): standing at the landing's edge, launched back over the flight, bouncing down, flying into the case
function youPath(t) {
  if (t < T.kick) return Lh(0, HT + 0.95, 0.45);
  if (t < T.bottom) { const u = (t - T.kick) / (T.bottom - T.kick), z = lerp(0.45, -4.15, Math.pow(u, 0.85));
    const nb = 5, ph = u * nb, b = Math.abs(Math.sin(Math.PI * ph)) * lerp(0.75, 0.35, u) * (u < 0.12 ? 1.6 : 1);
    const y0 = u < 0.15 ? lerp(HT + 0.95, HT * (1 + z / 4) + 0.45, u / 0.15) : Math.max(0, HT * (1 + z / 4)) + 0.42;
    return Lh(0.05 * Math.sin(u * 7), y0 + b, z); }
  if (t < T.smash) { const u = (t - T.bottom) / (T.smash - T.bottom); return Lh(0, 0.45 + 0.75 * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.2)) * (1 - 0.2 * u), lerp(-4.15, CASEZ + 0.32, u)); }
  return Lh(0, lerp(0.95, 0.62, smooth(T.smash, T.settle, t)), lerp(CASEZ + 0.32, CASEZ + 0.06, smooth(T.smash, T.settle, t)));
}
function youTumble(t) {
  const c = W.you, C = youPath(t);
  if (t < T.kick) { stand(c, C.clone().sub(M(0, 0.95, 0)), 0); return c; }
  if (t < T.smash) { const u = (t - T.kick) / (T.smash - T.kick); const rx = -u * qn('flips', 2.6) * Math.PI * 2; bodyAt(c, C, 0.25 * Math.sin(u * 5), rx, 0.35 * Math.sin(u * 9));
    flail(c, t, 1, 0); clearOf(c, hallSurf); return c; }
  // in the case: from the last tumble angle to sitting against the felt, legs out over the plinth
  const k = smooth(T.smash, T.settle, t), rxE = -qn('flips', 2.6) * Math.PI * 2, rx = lerp(rxE % (Math.PI * 2), -0.25, k);
  bodyAt(c, C, 0, rx); if (k < 1) flail(c, t, 1 - k, 0);
  c.legs.forEach((l) => { l.rotation.x = lerp(l.rotation.x, -1.45, k); l.rotation.z *= 1 - k; }); c.knee.forEach((n) => { n.rotation.x = lerp(n.rotation.x, 0.1, k); });
  if (k >= 1) { c.root.position.y += 0; }
  clearOf(c, (x, z) => (Math.abs(z / S - ORG.hall[1] - CASEZ) < 0.24 ? 0.28 * S : hallSurf(x, z)), 0.04 * S);
  return c;
}
function yujiKick(t) {
  const c = W.yuji, home = Lh(0.05, HT, 2.3);
  if (t < T.kick - 0.42) { stand(c, home, Math.PI); c.torso.rotation.x = -0.05; reach(c, 0, L2W(c, 0.2 * W.ysd(0), 1.0, 0.25), v3(0.5 * W.ysd(0), -1, 0)); reach(c, 1, L2W(c, 0.2 * W.ysd(1), 1.0, 0.25), v3(0.5 * W.ysd(1), -1, 0)); return c; }
  // run two steps, leap, both feet to your chest at T.kick, then fall flat on his back on the landing
  const a = clamp((t - (T.kick - 0.42)) / 0.42), air = smooth(T.kick - 0.22, T.kick - 0.05, t), fall = smooth(T.kick + 0.05, T.kick + 0.5, t);
  const z = t < T.kick ? lerp(2.3, 1.35, a) : lerp(1.35, 1.1, fall), y = HT + 0.95 + air * 0.35 * (1 - fall) - fall * 0.62;
  const rx = -1.35 * air * (1 - fall) - 1.5 * fall;
  bodyAt(c, Lh(0.05, y, z), Math.PI, rx);
  if (air < 0.05) { const ph = a * 4; c.legs.forEach((l, i) => { l.rotation.x = 0.8 * Math.sin(ph * Math.PI + i * Math.PI); }); }
  else { c.legs.forEach((l) => { l.rotation.x = -1.45 * air * (1 - fall); }); c.knee.forEach((n) => { n.rotation.x = 0.15 + 0.9 * (1 - smooth(T.kick - 0.14, T.kick, t)); }); }
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-0.6, 0, W.ysd(s) * -(1.0 + 0.6 * air)); }
  clearOf(c, hallSurf, 0.1 * S);
  return c;
}
function poseHall(t) {
  const c = youTumble(t), y = yujiKick(t);
  if (t < T.kick) { // You on the landing holding the pass up to the monitor
    const up = smooth(T.hall - 0.1, T.hall + 0.2, t); reach(c, W.rightSide, L2W(c, -0.12, lerp(1.05, 1.62, up), 0.45), v3(-0.6, -1, 0));
    hold(W.card, c, W.rightSide, M(0, 0.06, 0.02), qYaw(c.root.rotation.y));
    face(c, 'smug', t, 0.5); lookAtP(c, y.head.getWorldPosition(v3()), 0.9);
    face(y, 'angry', t); lookAtP(y, c.head.getWorldPosition(v3()), 0.9);
  } else { // the pass flies off and flutters down the stairwell
    const a = t - T.kick; W.card.visible = true; W.card.position.copy(Lh(0.3 + 0.2 * Math.sin(a * 3), Math.max(0.02, HT + 1.6 + 1.6 * a - 1.6 * a * a), 0.3 - 0.9 * a)); W.card.quaternion.setFromEuler(new THREE.Euler(a * 7, a * 4, a * 2));
    face(c, t < T.smash ? 'scream' : t < T.settle + 0.2 ? 'shocked' : 'angry', t, 0.4, { noBlink: true });
  }
  W.tcase.smash(t >= T.smash ? 1 : 0); W.tcase.visible = true;
  // a trophy lands on your head as you settle
  if (t > T.settle - 0.25) { const k = smooth(T.settle - 0.25, T.settle + 0.05, t); const top = c.head.localToWorld(W.headTop.clone()); const from = Lh(-0.6, 1.7, CASEZ + 0.05);
    W.headTrophy.visible = true; W.headTrophy.position.copy(lp3(from, top.clone().add(M(0, qn('trh', 0.6), 0)), k)); W.headTrophy.position.y += Math.sin(k * Math.PI) * 0.25 * S;
    W.headTrophy.quaternion.copy(c.head.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI + 0.25 * (1 - k), 0, 0.2))); }
}
function poseAngry1(t) {
  poseHall(Math.max(t, T.settle + 0.3)); const c = W.you;
  const pump = Math.sin(Math.max(0, t - T.l3) * 7); reach(c, W.rightSide, L2W(c, -0.25, 1.5 + 0.12 * pump, 0.45), v3(-0.6, -1, 0)); reach(c, W.leftSide, L2W(c, 0.3, 1.1, 0.35), v3(0.6, -1, 0));
  c.torso.rotation.x = -0.1 + 0.06 * pump; face(c, 'fury', t, 0.4, { noBlink: true }); c.neck.rotation.x = -0.15;
  W.yuji.root.visible = false;
}
function poseAngry2(t) {
  W.tcase.visible = true; W.tcase.smash(1); W.yuji.root.visible = false;
  const c = W.you; stand(c, Lh(0, 0, CASEZ + 0.85), 0); c.torso.rotation.x = -0.12;
  const pump = Math.sin(Math.max(0, t - T.toilet3) * 8); reach(c, W.rightSide, L2W(c, -0.22, 2.05 + 0.08 * pump, 0.2), v3(-0.6, -1, 0)); reach(c, W.leftSide, L2W(c, 0.35, 1.1, 0.45), v3(0.6, -1, 0));
  face(c, 'fury', t, 0.4, { noBlink: true }); c.neck.rotation.x = -0.25;
  W.headTrophy.visible = true; W.headTrophy.position.copy(c.head.localToWorld(W.headTop.clone()).add(M(0, qn('trh', 0.6), 0))); W.headTrophy.quaternion.copy(c.head.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI, 0, 0.2)));
}

// ---------------------------------------------------------------- the toilet chair
// the rig at floor point p, heading yaw (the sitter faces yaw); intact: the toilet on its plate; spin: caster spin
function rigAt(p, yaw, { toilet = true, bulge = 0, t = 0, flush = 0 } = {}) {
  const g = W.rig; g.visible = true; g.position.copy(p); g.rotation.set(0, yaw, 0); W.loo.visible = toilet; W.loo.flush(flush); W.loo.bulge(bulge, t); W.loo.lid(0); g.updateMatrixWorld(true); }
const lidTop = () => { W.rig.updateMatrixWorld(true); return W.loo.localToWorld(v3(0, 0.455 * S, 0.06 * S)); };
function rideOn(c, yaw, t, k = 1) { const lt = lidTop(); stand(c, lt.clone().setY(0).add(v3(0, 0, 0)), yaw); sitPose(c, 1, 1.0); seatOn(c, lt.y);
  const fw = v3(Math.sin(yaw), 0, Math.cos(yaw)); c.root.position.addScaledVector(fw, 0.06 * S); c.root.updateMatrixWorld(true); void t; void k; return c; }
function hoseTo(end) { const a = Lc(MAINP.x - 0.56, 0.5, MAINP.z), b = Lc(MAINP.x - 0.75, 0.05, MAINP.z + 0.05); const e = end.clone(), mid = lp3(b, e, 0.5).setY(0.05 * S);
  const pts = [a, b, mid, e.clone().setY(0.05 * S), e]; W.hose.visible = true; W.hose.path(pts); }
const tankBack = () => { W.rig.updateMatrixWorld(true); return W.loo.localToWorld(v3(0, 0.55 * S, -0.31 * S)); };
function poseBolt(t) {
  pupils(t); W.case.visible = true; W.case.beacon(t, 0.3); W.main.visible = true;
  const p = Lc(MAINP.x - 1.0, 0, MAINP.z + 0.15); rigAt(p, -Math.PI / 2, { t });
  const c = W.you; stand(c, Lc(MAINP.x - 1.0, 0, MAINP.z + 1.0), Math.PI); c.torso.rotation.x = 0.4; c.hips.position.y -= 0.35; c.legs.forEach((l) => { l.rotation.x = -0.6; }); c.knee.forEach((n) => { n.rotation.x = 1.0; });
  c.root.updateMatrixWorld(true); clearOf(c, clsSurf, 0.06 * S);
  const bolt = W.plateBolt(); const jig = 0.01 * S * Math.sin(t * 60);
  W.drill.visible = true; W.drill.position.copy(bolt).add(M(0, 0.2, 0.2)).add(v3(jig, 0, 0)); W.drill.quaternion.setFromUnitVectors(v3(0, 0, 1), bolt.clone().sub(W.drill.position).normalize());
  reach(c, W.rightSide, W.drill.position.clone().add(M(0, -0.12, 0.02)), v3(-0.6, -1, 0)); reach(c, W.leftSide, W.loo.localToWorld(v3(0.12 * S, 0.4 * S, 0.1 * S)), v3(0.6, -1, 0));
  face(c, t < T.motorized ? 'focused' : 'grin', t, 0.4); lookAtP(c, bolt, 0.8);
  hoseTo(tankBack());
  // the motor's pull start on "motorized"
  W.revOn = t > T.rev;
  W.tch.root.visible = false;
}
function rollP(t) { const u = smooth(T.roll0 + 0.15, T.roll1, t); const a = Lc(MAINP.x - 1.0, 0, MAINP.z + 0.15); return lp3(a, Lc(P0.x, 0, P0.z), u); }
function rollYaw(t) { return lerp(-Math.PI / 2, 0, smooth(T.roll1 - 0.05, T.swivel + 0.15, t)); }
function poseRoll(t) {
  pupils(t, { look: Lc(P0.x + 0.6, 1.0, P0.z) }); W.case.visible = true; W.case.beacon(t, 0.3); W.main.visible = true;
  const p = rollP(t), y = rollYaw(t); rigAt(p, y, { t }); W.revOn = true; W.rolling = t < T.roll1;
  const c = rideOn(W.you, y, t); const wob = W.rolling ? 0.03 * Math.sin(t * 25) : 0; c.root.rotation.z = wob;
  reach(c, W.rightSide, L2W(c, -0.35, 1.05, 0.3), v3(-0.6, -1, 0)); reach(c, W.leftSide, L2W(c, 0.35, 1.05, 0.3), v3(0.6, -1, 0));
  face(c, t < T.roll1 ? 'grin' : 'smug', t, 0.4); hoseTo(tankBack());
  teacherAtDesk(t); face(W.tch, t < T.roll1 - 0.6 ? 'surprised' : 'angry', t, 0.3); lookAtP(W.tch, W.you.head.getWorldPosition(v3()), 0.9);
}
function poseFlush(t) {
  pupils(t, { look: Lc(P0.x, 1.0, P0.z) }); W.case.visible = true; W.case.beacon(t, 0.3); W.main.visible = true;
  const fl = smooth(T.flush - 0.12, T.flush, t), bulge = smooth(T.handle + 0.3, T.boom, t);
  rigAt(Lc(P0.x, 0, P0.z), 0, { t, flush: fl, bulge }); W.revOn = true;
  const c = rideOn(W.you, 0, t); reach(c, W.rightSide, L2W(c, -0.25, 0.62, 0.3), v3(-0.6, -1, 0)); reach(c, W.leftSide, L2W(c, 0.25, 0.62, 0.3), v3(0.6, -1, 0));
  if (bulge > 0) { c.root.position.y += 0.015 * S * bulge * Math.abs(Math.sin(t * 40)); }
  face(c, t < T.flush ? 'smug' : bulge < 0.3 ? 'shocked' : 'scared', t, 0.4, { noBlink: bulge > 0.3 }); lookAtP(c, W.tch.head.getWorldPosition(v3()), 0.8);
  const tc = W.tch; stand(tc, Lc(TF.x, 0, TF.z), Math.PI / 2); tc.torso.rotation.x = 0.12;
  reach(tc, W.rightSide, W.loo.leverAt().add(M(0, 0.03, 0.0)), v3(-0.3, -1, -0.3)); reach(tc, W.leftSide, L2W(tc, 0.25, 1.0, 0.1), v3(0.6, -1, 0));
  face(tc, t < T.flush + 0.4 ? 'smug' : bulge < 0.5 ? 'skeptic' : 'shocked', t, 0.3); lookAtP(tc, bulge > 0.4 ? W.loo.localToWorld(v3(0, 0.4 * S, 0.1 * S)) : c.head.getWorldPosition(v3()), 0.9);
  hoseTo(tankBack()); W.ac.visible = true; W.ac.position.copy(W.acHome);
}
// the blast: you and the chair blown to the back wall; the teacher reels (soaked) then the AC unit flattens him
function youBlast(t) {
  const c = W.you, a = t - T.boom, fly = 0.75;
  if (a < fly) { const u = a / fly, C = lp3(Lc(P0.x, 1.0, P0.z), Lc(P0.x + 0.2, 0.55, 2.55), u); C.y += Math.sin(Math.PI * u) * 1.5 * S; bodyAt(c, C, 0.3 * u, -u * Math.PI * 2.4, 0.4 * Math.sin(u * 6)); flail(c, t, 1, 2); clearOf(c, clsSurf); return c; }
  // on the floor against the back wall, legs up the wall, dazed
  const k = smooth(T.boom + fly, T.boom + fly + 0.25, t); bodyAt(c, Lc(P0.x + 0.2, 0.32, 2.45), Math.PI, lerp(-Math.PI * 2.4 % (Math.PI * 2), -Math.PI / 2 - 0.5, k)); flail(c, t, 0.25 * (1 - k), 2);
  c.legs.forEach((l, i) => { l.rotation.x = lerp(l.rotation.x, -1.0, k); l.rotation.z = (i ? 1 : -1) * 0.25 * k; });
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0.3, 0, c.sx[s] * 1.4 * k); }
  clearOf(c, clsSurf, 0.08 * S); return c;
}
function poseBoom(t) {
  pupils(t, { shock: T.boom + 0.05, look: Lc(P0.x, 1.0, P0.z) }); W.case.visible = true; W.case.beacon(t, 0.3); W.main.visible = true;
  const a = t - T.boom;
  if (a < 0) { poseFlush(t); return; }
  // the chair (the plate and the motor, no toilet) tumbles after you
  const u = clamp(a / 0.8), rp = lp3(Lc(P0.x, 0, P0.z), Lc(P0.x + 1.1, 0, 2.1), easeOut(u)); rp.y += Math.sin(Math.PI * Math.min(1, u)) * 0.9 * S;
  rigAt(rp, u * 5.5, { toilet: false }); W.rig.rotation.x = u < 1 ? u * 4.2 : Math.PI / 2; if (u >= 1) W.rig.position.y = 0.23 * S;
  youBlast(t); face(W.you, t < T.boom + 1.0 ? 'scream' : 'dizzy', t, 0.4, { noBlink: true });
  // the teacher: blown back a step, soaked and sooty, swaying; the AC unit drops at T.drop and flattens him at T.crush
  const tc = W.tch, rock = smooth(T.boom, T.boom + 0.25, t), sway = t > T.boom + 0.4 ? 0.12 * Math.sin((t - T.boom) * 4.5) : 0;
  stand(tc, Lc(TF.x - 0.25 * rock, 0, TF.z), Math.PI / 2 - 0.4 * rock);
  tc.torso.rotation.x = -0.35 * rock * (1 - smooth(T.boom + 0.3, T.boom + 0.8, t)) + sway * 0.5; tc.root.rotation.z = sway;
  for (const s of [0, 1]) { tc.arms[s].quaternion.identity(); tc.arms[s].rotation.set(-0.4, 0, tc.sx[s] * (1.3 + 0.2 * Math.sin(t * 3 + s))); }
  W.soot = true;
  const fall = clamp((t - T.drop) / (T.crush - T.drop)), acY = lerp(W.acHome.y, W.flatH + W.acH, fall * fall);
  W.ac.visible = true; W.ac.position.copy(W.acHome).setY(t < T.drop ? W.acHome.y + (t > T.drop - 0.35 ? 0.01 * S * Math.sin(t * 80) : 0) : acY);
  if (t >= T.crush) { const sq = smooth(T.crush, T.crush + 0.07, t), bounce = Math.exp(-(t - T.crush) * 9) * Math.sin((t - T.crush) * 40) * 0.08;
    bodyAt(tc, Lc(TF.x, 0.05, TF.z + 0.15), 0, -Math.PI / 2); tc.root.scale.set(LSC * 1.35, LSC, LSC * lerp(1, qn('flatk', 0.12), sq) * (1 + bounce));
    for (const s of [0, 1]) { tc.arms[s].quaternion.identity(); tc.arms[s].rotation.set(0, 0, tc.sx[s] * 1.45); tc.legs[s].rotation.z = tc.sx[s] * 0.35; tc.legs[s].rotation.x = 0.12 * Math.sin((t - T.crush) * 18 + s * 2) * Math.exp(-(t - T.crush) * 0.8); }
    tc.root.updateMatrixWorld(true);
    W.ac.position.y = W.flatH + W.acH + (1 - sq) * 0.2 * S + Math.max(0, bounce) * 0.1 * S; W.ac.rotation.z = 0.04; }
  else { W.ac.rotation.z = 0; }
  face(tc, t < T.drop - 0.3 ? 'dizzy' : 'shocked', t, 0.3, { noBlink: true }); if (t < T.crush) lookAtP(tc, t > T.drop - 0.4 ? Lc(TF.x, CEIL, TF.z) : Lc(TF.x + 1, 1.5, TF.z), 0.9);
  // the hose: loose on the floor where the toilet stood, its nozzle up, fountaining
  hoseTo(Lc(P0.x - 0.05, 0.1, P0.z - 0.05)); W.ceilHole = t >= T.drop;
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const sl = [], dl = [], dbr = [], wat = [];
  const sh = W.shName;
  if (sh === 'forge' && W.glint) for (let j = 0; j < 14; j++) sl.push({ t0: T.lamOut + 0.4 + j * 0.02, pos: W.glint, vel: M(Math.cos(j) * 0.4, 0.3 + 0.3 * hash(j), Math.sin(j) * 0.4), dur: 0.35, size: 0.004 * S, color: '#ffffff', g: 0, streak: 0.03 });
  if (sh === 'kick' || sh === 'angry1') {
    // the impact puff at the kick, dust off each step bounce, the glass and the trophies at the smash
    if (t > T.kick) { const p = youPath(T.kick).add(M(0, 0.2, 0.2)); for (let j = 0; j < 12; j++) { const a = j / 12 * 6.283; dl.push({ t0: T.kick, pos: p, vel: M(Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.3), dur: 0.5, size: 0.18 * S, grow: 2, alpha: 0.6, color: '#ffffff' }); } }
    for (let i = 0; i < 6; i++) { const tb = T.kick + (T.bottom - T.kick) * (i + 0.5) / 5.5; if (t > tb) { const p = youPath(tb); p.y = hallSurf(p.x, p.z) + 0.02 * S; for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283; dl.push({ t0: tb, pos: p, vel: M(Math.cos(a) * 0.5, 0.2, Math.sin(a) * 0.5), dur: 0.8, size: 0.12 * S, grow: 2, alpha: 0.45, color: '#e8e2d6' }); } } }
    if (t >= T.smash) { const cz = CASEZ + 0.22;
      for (let j = 0; j < 180; j++) { const a = hash(j + 5) * 6.283; dbr.push({ t0: T.smash + hash(j) * 0.04, pos: Lh((hash(j + 1) - 0.5) * 1.6, 0.35 + 1.6 * hash(j + 2), cz), vel: M(Math.cos(a) * 1.6 * hash(j + 3), 0.5 + 2.5 * hash(j + 4), 1.0 + 2.5 * hash(j + 6)), dur: 4, size: (0.03 + 0.06 * hash(j + 7)) * S, sx: 1, sy: 0.08, sz: 0.7, color: j % 4 ? '#d6f0ff' : '#ffffff', spin: 10, floor: Lh(0, 0.004, 0).y }); }
      for (let j = 0; j < 14; j++) { const a = j / 14 * 6.283; dl.push({ t0: T.smash + j * 0.01, pos: Lh(0, 1.0, cz + 0.1), vel: M(Math.cos(a) * 0.9, Math.sin(a) * 0.6, 0.6), dur: 1.0, size: 0.25 * S, grow: 2, alpha: 0.45, color: '#f4f8ff' }); } }
  }
  if (sh === 'bolt') { const p = W.plateBolt(); for (let j = 0; j < 90; j++) { const t0 = T.bolt + (j % 45) * 0.035; if (t0 > T.motorized + 0.2) continue; const a = hash(j + 3) * 6.283; sl.push({ t0, pos: p, vel: M(Math.cos(a) * 1.0, 0.4 + hash(j) * 1.3, Math.sin(a) * 1.0), dur: 0.4, size: 0.005 * S, color: j % 3 ? '#ffd27a' : '#fff6e0', streak: 0.02 }); }
    if (W.revOn) for (let j = 0; j < 24; j++) dl.push({ t0: T.rev + j * 0.07, pos: W.exhaustAt(), vel: M(0.3, 0.35, 0.1), dur: 1.2, size: 0.07 * S, grow: 2.5, alpha: 0.35, color: '#9a9aa0' }); }
  if (sh === 'rollin' || sh === 'flush' || sh === 'bulge') for (let j = 0; j < 60; j++) { const t0 = T.rev + j * 0.09; dl.push({ t0, pos: W.exhaustAt(), vel: M(0.15 * Math.sin(j), 0.3, 0.15 * Math.cos(j)), dur: 1.0, size: 0.06 * S, grow: 2.5, alpha: 0.3, color: '#a0a0a8' }); }
  if (sh === 'bulge') { const p = W.loo.localToWorld(v3(0, 0.42 * S, 0.06 * S)); for (let j = 0; j < 40; j++) wat.push({ t0: T.handle + 0.4 + j * 0.012, pos: p, vel: M((hash(j) - 0.5) * 0.8, 0.8 + hash(j + 1), (hash(j + 2) - 0.5) * 0.8), dur: 0.5, size: 0.01 * S }); }
  if ((sh === 'boom' || sh === 'ac' || sh === 'end') && t >= T.boom) { const p = Lc(P0.x, 0.55, P0.z + 0.05);
    // frag: porcelain shards in every direction, the water burst, a white mist ball
    for (let j = 0; j < 220; j++) { const a = hash(j + 21) * 6.283, el = (hash(j + 22) - 0.3) * 1.4, sp = 3 + 6 * hash(j + 23); dbr.push({ t0: T.boom, pos: p, vel: M(Math.cos(a) * Math.cos(el) * sp, Math.sin(el) * sp + 2, Math.sin(a) * Math.cos(el) * sp), dur: 6, size: (0.03 + 0.07 * hash(j + 24)) * S, sx: 1, sy: 0.25, sz: 0.8, color: j % 5 ? '#fbfbf8' : '#e6e8ec', spin: 12, floor: Lc(0, 0.01, 0).y }); }
    for (let j = 0; j < 260; j++) { const a = hash(j + 61) * 6.283, el = 0.2 + hash(j + 62) * 1.2, sp = 2.5 + 5 * hash(j + 63); wat.push({ t0: T.boom + hash(j) * 0.05, pos: p, vel: M(Math.cos(a) * Math.cos(el) * sp, Math.sin(el) * sp, Math.sin(a) * Math.cos(el) * sp), dur: 1.6, size: (0.008 + 0.014 * hash(j + 64)) * S }); }
    for (let j = 0; j < 18; j++) { const a = j / 18 * 6.283; dl.push({ t0: T.boom + j * 0.005, pos: p, vel: M(Math.cos(a) * 1.8, 0.6 + 0.4 * Math.sin(a * 3), Math.sin(a) * 1.8), dur: 1.4, size: 0.45 * S, grow: 2.2, alpha: 0.55, color: '#eef8ff' }); }
    // the fountain from the loose hose, from the blast to the end
    const fp = Lc(P0.x - 0.05, 0.15, P0.z - 0.05); for (let j = 0; j < 360; j++) { const t0 = T.boom + 0.15 + j * ((T.end - T.boom) / 360); wat.push({ t0, pos: fp, vel: M((hash(j) - 0.5) * 0.7, 6.5 + 1.2 * hash(j + 1), (hash(j + 2) - 0.5) * 0.7), dur: 1.5, size: (0.009 + 0.012 * hash(j + 3)) * S, ceil: Lc(0, CEIL - 0.03, 0).y }); }
    // the ceiling tiles and dust where the AC unit came through
    if (t >= T.drop) { const hp = W.acHome.clone().setY(Lc(0, CEIL, 0).y); for (let j = 0; j < 80; j++) { const a = hash(j + 81) * 6.283; dbr.push({ t0: T.drop + hash(j) * 0.08, pos: hp.clone().add(M(Math.cos(a) * 0.5, -0.05, Math.sin(a) * 0.5)), vel: M(Math.cos(a) * 1.2 * hash(j + 1), -1 - 2 * hash(j + 2), Math.sin(a) * 1.2 * hash(j + 1)), dur: 4, size: (0.05 + 0.1 * hash(j + 3)) * S, sx: 1, sy: 0.15, sz: 0.8, color: j % 3 ? '#f0eee8' : '#c9c6be', spin: 7, floor: Lc(0, 0.01, 0).y }); }
      dl.push({ t0: T.drop, pos: hp, vel: M(0, -0.4, 0), dur: 1.6, size: 0.6 * S, grow: 2, alpha: 0.5, color: '#efebe4' }); }
    if (t >= T.crush) { const gp = Lc(TF.x, 0.05, TF.z); for (let j = 0; j < 16; j++) { const a = j / 16 * 6.283; dl.push({ t0: T.crush, pos: gp, vel: M(Math.cos(a) * 1.6, 0.15, Math.sin(a) * 1.6), dur: 1.2, size: 0.25 * S, grow: 2.2, alpha: 0.55, color: '#e8e2d6' }); } }
  }
  W.sparks.set(t, sl); W.dust.set(t, dl); W.debris.set(t, dbr); W.water.set(t, wat);
  // the trophies out of the case: shelf -> ballistic outward, rest on the floor
  if (W.set === 'hall') for (const it of W.tcase.items) { const o = it.o; const a = t - T.smash - 0.03 * it.shelf;
    const base = it.p.clone(); if (a <= 0 || it.shelf === undefined) { o.position.copy(base); o.rotation.set(0, o.userData.ry ??= o.rotation.y, 0); continue; }
    const h = hash(it.p.x * 7 + it.shelf), vz = 0.9 + 1.2 * h, vx = (it.p.x) * 1.3 + (h - 0.5), vy = 0.8 + 1.2 * hash(h * 9);
    const tl = Math.min(a, 1.8), y = Math.max(0.0, base.y + vy * tl - 4.9 * tl * tl);
    o.position.set(base.x + vx * Math.min(a, 0.9), y, base.z + vz * Math.min(a, 0.9)); o.rotation.set(y > 0.001 ? a * 8 * h : Math.PI / 2, o.userData.ry, y > 0.001 ? a * 5 : 0); }
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  applyEnv(ctx, { ...(ENVS[W.set] || CLSE) }); ctx.sky.visible = false;
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const v of W.vill) v.root.visible = false;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  W.glint = null; W.revOn = false; W.rolling = false; W.soot = false; W.ceilHole = false;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  W.acPanel.visible = !W.ceilHole; W.acHoleRim.visible = W.ceilHole;
  W.sootMat.forEach(([m, c0]) => m.color.copy(c0).multiplyScalar(W.soot ? 0.55 : 1));
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const shake = W.shName === 'kick' && t > T.kick ? 0.8 * Math.exp(-(t - T.kick) * 6) + (t > T.smash ? 0.7 * Math.exp(-(t - T.smash) * 6) : 0)
    : (W.shName === 'boom' && t > T.boom) ? 1.0 * Math.exp(-(t - T.boom) * 3.5) : W.shName === 'ac' && t > T.crush ? 0.8 * Math.exp(-(t - T.crush) * 6) : W.shName === 'bulge' ? 0.25 * smooth(T.handle + 0.4, T.boom, t) : 0;
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimP.intensity = qn('rimp', 1.3); W.rimC.intensity = qn('rimc', 1.3); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX (set before frame() renders)
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const impactAt = (a, at, mode) => { if (t >= a && t < a + 2 / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; } };
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  if (W.shName === 'kick') {
    const kp = youPath(T.kick);
    if (t >= T.kick && t < T.kick + 2 / 60) afx = { impact: 1, cx: 0.5, cy: 0.42 };
    else if (t > T.kick && t < T.bottom + 0.2) afx = { streak: 0.75 * (1 - 0.3 * smooth(T.kick, T.bottom, t)), angle: qn('sang', -0.75) };
    else if (t < T.kick) afx = { focus: 0.5 * smooth(T.dropkicks - 0.1, T.kick, t), cx: 0.5, cy: 0.45 };
    else if (t >= T.smash && t < T.smash + 0.5) afx = { focus: 0.7 * (1 - (t - T.smash) / 0.5), cx: 0.5, cy: 0.5 };
    shock(T.kick, kp, 0.05, 0.45); shock(T.smash, Lh(0, 1.0, CASEZ + 0.25), 0.05, 0.5); flash = t >= T.smash && t < T.smash + 0.06 ? 0.25 : 0; }
  if (W.shName === 'boom') { const p = Lc(P0.x, 0.55, P0.z); impactAt(T.boom, p, 3); shock(T.boom + 2 / 60, p, 0.08, 0.7); flash = t >= T.boom + 2 / 60 && t < T.boom + 0.12 ? 0.55 : 0;
    afx = t > T.boom ? { focus: 0.85 * Math.exp(-(t - T.boom) * 2.5), cx: 0.55, cy: 0.5 } : {}; }
  if (W.shName === 'bulge') afx = { focus: 0.6 * smooth(T.handle + 0.4, T.boom, t), cx: 0.5, cy: 0.55 };
  if (W.shName === 'codes') afx = { focus: 0.35 * smooth(T.nuclear, T.codes, t), cx: 0.5, cy: 0.5, color: 'rgba(255,90,80,0.35)' };
  if (W.shName === 'ac' && t > T.drop && t < T.crush) afx = { streak: 0.6, angle: Math.PI / 2 };
  if (W.shName === 'ac' && t >= T.crush) { shock(T.crush, Lc(TF.x, 0.2, TF.z), 0.04, 0.4); afx = { focus: 0.6 * Math.exp(-(t - T.crush) * 3), cx: 0.5, cy: 0.62 }; }
  if (W.shName === 'angry1' || W.shName === 'angry2') afx = { focus: 0.45, cx: 0.5, cy: 0.4, color: 'rgba(255,80,60,0.3)' };
  if (Q.get('dbg')) { const bb = new THREE.Box3().setFromObject(W.ac); console.warn('dbg ac ' + t + ' vis ' + W.ac.visible + ' pos ' + (W.ac.position.y / S).toFixed(2) + ' box ' + (bb.min.y / S).toFixed(2) + '..' + (bb.max.y / S).toFixed(2) + ' acHome ' + (W.acHome.y / S).toFixed(2)); }
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#ffffff', shadowSpan: 9, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'sad', 'angry', 'fury', 'scared', 'bored', 'dizzy', 'blink']);
  await loadPF(['teacher-s-desk-381eeb', 'teaching-board-7ba611', 'wall-clock-0c555c', 'pupil-table-1eebd1', 'stacking-pupil-chair-738aac', 'pendant-strip-light-a7006f', 'wall-display-board-626293', 'school-door-set-2523aa', 'classroom-globe-16a96e', 'filing-cabinet-f8a251', 'rooftop-ac-unit-6ccb3c', 'exit-sign-aa48ad', 'pupil-backpack-d9b5fb']);
  await loadVillagers(VILL);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#f1ccaa'); W.tch = mk(AV.tch, true, '#cda07d');
  U.skinGlow = 0.1;
  W.yuji = mk(AV.yuji, false); W.gojo = mk(AV.gojo, false); W.luffy = mk(AV.luffy, false); W.sukuna = mk(AV.sukuna, false);
  W.cast = [W.you, W.tch, W.yuji, W.gojo, W.luffy, W.sukuna];
  for (const c of W.cast) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1); W.ysd = (s) => (W.yuji.sx[s] > 0 ? 1 : -1);
  // the teacher: no Valkyrie helm in class
  W.tch.root.traverse((o) => { if (o.isMesh && /valk/i.test((o.name || '') + ' ' + (o.material?.name || '') + ' ' + (o.material?.map?.name || '') + ' ' + (o.material?.map?.image?.src || ''))) o.visible = false; });
  // soot on the teacher after the blast: his materials darken
  W.sootMat = []; W.tch.root.traverse((o) => { if (o.isMesh && o.material && o.material.color) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { if (!W.sootMat.find(([x]) => x === m)) W.sootMat.push([m, m.color.clone()]); }); } });
  // the head's centre and top (head-local) for the floor tests
  { const c = W.you; rs(c); c.root.position.set(0, 0, 0); c.root.scale.setScalar(LSC); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); });
    W.headC = c.head.worldToLocal(hb.getCenter(v3())); W.headTop = c.head.worldToLocal(v3((hb.min.x + hb.max.x) / 2, hb.max.y, (hb.min.z + hb.max.z) / 2));
    const bb = new THREE.Box3().setFromObject(c.root); console.warn('you bbox ' + JSON.stringify([bb.min.toArray().map((x) => +(x / S).toFixed(2)), bb.max.toArray().map((x) => +(x / S).toFixed(2))]) + ' hips ' + (c.hips.getWorldPosition(v3()).y / S).toFixed(2)); }
  W.props = []; W.lightsBy = {};
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 30 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; } scene.add(l, l.target); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.lightsBy[k].push([l, I]); return l; };
  W.rimP = new THREE.DirectionalLight(RIM.pink, 0); W.rimC = new THREE.DirectionalLight(RIM.cyan, 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  const wallTex = (top, low, stripe) => T7.canvasTex(512, 512, (c, w, h) => { c.fillStyle = top; c.fillRect(0, 0, w, h); c.fillStyle = low; c.fillRect(0, h * 0.62, w, h * 0.38); c.fillStyle = stripe; c.fillRect(0, h * 0.6, w, h * 0.03);
    c.fillStyle = 'rgba(0,0,0,0.03)'; for (let i = 0; i < 600; i++) c.fillRect(hash(i) * w, hash(i * 3) * h, 2, 2); });
  const wallPlane = (k, tex, w, h, x, y, z, ry, rep = 2.6) => { const t2 = tex.clone(); t2.wrapS = THREE.RepeatWrapping; t2.repeat.set(w / rep, 1); t2.needsUpdate = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ map: t2, roughness: 0.9 })); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; p.receiveShadow = true; W.sets[k].add(p); return p; };
  const plane = (k, mat, w, d, x, y, z, rx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.x = rx; p.position.copy(at(k, x, y, z)); p.receiveShadow = true; W.sets[k].add(p); return p; };
  const box = (k, mat, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(at(k, x, y, z)); b.castShadow = true; b.receiveShadow = true; W.sets[k].add(b); return b; };
  const art = async (k, src, x, y, z, ry, sz) => { const tx = await new THREE.TextureLoader().loadAsync(src); tx.colorSpace = THREE.SRGBColorSpace; const g = new THREE.Group();
    const fr = new THREE.Mesh(new THREE.BoxGeometry((sz + 0.05) * S, (sz + 0.05) * S, 0.03 * S), new THREE.MeshStandardMaterial({ color: '#1c1c1f', roughness: 0.6 })); g.add(fr);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(sz * S, sz * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 })); pic.position.z = 0.017 * S; g.add(pic); g.position.copy(at(k, x, y, z)); g.rotation.y = ry; W.sets[k].add(g); };
  const tileFloor = (a, b, n = 8) => { const t = T7.canvasTex(256, 256, (c) => { for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { c.fillStyle = (i + j) % 2 ? a : b; c.fillRect(i * 256 / n, j * 256 / n, 256 / n, 256 / n); } c.fillStyle = 'rgba(0,0,0,0.04)'; for (let i = 0; i < 300; i++) c.fillRect(hash(i) * 256, hash(i + 7) * 256, 2, 2); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  // ---- the CLASSROOM: 7 x 6.4 m, 3 m high; the board on the front wall (z -3.2), the door and the water main on the right wall
  { const k = 'cls'; setG(k);
    const ft = tileFloor('#e9e4d8', '#c9d3dc'); ft.repeat.set(7 / 2.4, 6.4 / 2.4); plane(k, new THREE.MeshStandardMaterial({ map: ft, roughness: 0.4 }), 7, 6.4, 0, 0, 0, -Math.PI / 2);
    const wt = wallTex('#f3e7cf', '#7fb2d9', '#2f6fb0');
    wallPlane(k, wt, 7, CEIL, 0, CEIL / 2, -3.2, 0); wallPlane(k, wt, 6.4, CEIL, -3.5, CEIL / 2, 0, Math.PI / 2); wallPlane(k, wt, 6.4, CEIL, 3.5, CEIL / 2, 0, -Math.PI / 2); wallPlane(k, wt, 7, CEIL, 0, CEIL / 2, 3.2, Math.PI);
    // the ceiling: tiles with a hole over the teacher's flush spot (the AC cassette's panel fills it until the drop)
    const ctT = T7.canvasTex(256, 256, (c) => { c.fillStyle = '#f4f3ee'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#c9c6bd'; c.lineWidth = 4; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, 256); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(256, i * 64); c.stroke(); } for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(120,115,100,0.12)'; c.fillRect(hash(i) * 256, hash(i + 4) * 256, 1.5, 1.5); } });
    ctT.wrapS = ctT.wrapT = THREE.RepeatWrapping; ctT.repeat.set(7 / 2.4, 6.4 / 2.4);
    const cm = new THREE.MeshStandardMaterial({ map: ctT, roughness: 0.95 }); const hx0 = TF.x - 0.55, hx1 = TF.x + 0.55, hz0 = TF.z - 0.55, hz1 = TF.z + 0.55, th = 0.05;
    box(k, cm, hx0 + 3.5, th, 6.4, (-3.5 + hx0) / 2, CEIL + th / 2, 0); box(k, cm, 3.5 - hx1, th, 6.4, (3.5 + hx1) / 2, CEIL + th / 2, 0);
    box(k, cm, 1.1, th, hz0 + 3.2, TF.x, CEIL + th / 2, (-3.2 + hz0) / 2); box(k, cm, 1.1, th, 3.2 - hz1, TF.x, CEIL + th / 2, (3.2 + hz1) / 2);
    W.acPanel = new THREE.Group(); W.sets[k].add(W.acPanel); { const g = H.acGrille(1.1, 1.1); g.position.copy(at(k, TF.x, CEIL + 0.32, TF.z)); W.acPanel.add(g); }
    W.acHoleRim = new THREE.Group(); W.sets[k].add(W.acHoleRim);
    { const dark = new THREE.Mesh(new THREE.PlaneGeometry(1.1 * S, 1.1 * S), new THREE.MeshBasicMaterial({ color: '#242220' })); dark.rotation.x = Math.PI / 2; dark.position.copy(at(k, TF.x, CEIL + 0.6, TF.z)); W.acHoleRim.add(dark);
      for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; const s = new THREE.Mesh(new THREE.BoxGeometry(0.14 * S, 0.02 * S, 0.05 * S), cm); s.position.copy(at(k, TF.x + Math.cos(a) * 0.55, CEIL - 0.01, TF.z + Math.sin(a) * 0.55)); s.rotation.set(0.6 * (hash(i) - 0.5), -a, 0.4 * (hash(i + 1) - 0.5)); W.acHoleRim.add(s); }
      for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008 * S, 0.008 * S, 0.5 * S, 6), new THREE.MeshStandardMaterial({ color: s > 0 ? '#c42020' : '#2050c4' })); w.position.copy(at(k, TF.x + s * 0.2, CEIL - 0.2, TF.z + 0.1)); w.rotation.z = s * 0.3; W.acHoleRim.add(w); } }
    // the board, its writing, the clock, a display board, the globe, a filing cabinet, the door, the exit sign
    pfAt('teaching-board-7ba611', k, 0.0, 0, -3.12); W.boardBox = pfBox('teaching-board-7ba611');
    { const a1 = SC.chalk('3RD PERIOD: ALGEBRA', 2.0, 0.34, 120), a2 = SC.chalk('x² + 2x = 15', 1.6, 0.34, 130); a1.position.copy(at(k, 0, qn('chy', 1.78), qn('chz', -3.0))); a2.position.copy(at(k, -0.1, qn('chy', 1.78) - 0.4, qn('chz', -3.0))); W.sets[k].add(a1, a2); }
    pfAt('wall-clock-0c555c', k, 2.2, 2.45, -3.17); pfAt('wall-display-board-626293', k, -2.3, 1.2, -3.15);
    pfAt('classroom-globe-16a96e', k, -2.9, 0, -2.6); pfAt('filing-cabinet-f8a251', k, -3.15, 0, 1.6, { ry: Math.PI / 2 });
    pfAt('school-door-set-2523aa', k, 3.48, 0, 1.6, { ry: -Math.PI / 2 }); pfAt('exit-sign-aa48ad', k, 3.47, 2.55, 1.6, { ry: -Math.PI / 2 });
    for (const [x, z] of [[-1.6, -1.2], [1.6, -1.2], [-1.6, 1.4], [1.6, 1.4]]) pfAt('pendant-strip-light-a7006f', k, x, CEIL - 0.45, z);
    // the easter eggs: two song covers and the TOY FAN TV gold record on the left wall
    await art(k, '/web/assets/eggs/llamacorn.jpg', -3.485, 1.75, -0.6, Math.PI / 2, 0.5);
    await art(k, '/web/assets/eggs/roblox_song.jpg', -3.485, 1.75, 0.35, Math.PI / 2, 0.5);
    { const pq = B.plaque(); pq.position.copy(at(k, -3.48, 1.75, 1.2)); pq.rotation.y = Math.PI / 2; W.sets[k].add(pq); }
    // the teacher's desk; the pupils' tables and chairs (row 1 at z -0.7, row 2 at z 1.2)
    pfAt('teacher-s-desk-381eeb', k, TD.x, 0, TD.z); W.tdBox = pfBox('teacher-s-desk-381eeb'); W.tdTop = W.tdBox.max.y;
    const tb = pfBox('pupil-table-1eebd1'), cb = pfBox('stacking-pupil-chair-738aac'); W.deskTop = tb.max.y; W.chairTop = qn('ctop', 0.46);
    for (const [x, z] of [[-2.4, -0.7], [YD.x, YD.z], [-2.4, 1.2], [-0.8, 1.2], [0.8, 1.2], [2.4, 1.2]]) { pfAt('pupil-table-1eebd1', k, x, 0, z); pfAt('stacking-pupil-chair-738aac', k, x, 0, z + 0.5, { ry: Math.PI }); }
    pfAt('pupil-backpack-d9b5fb', k, YD.x + 0.4, 0, YD.z + 0.75, { ry: 0.4 });
    // the water main on the right wall
    W.main = H.waterMain(); W.main.position.copy(at(k, MAINP.x, 0, MAINP.z)); W.main.rotation.y = -Math.PI / 2; W.sets[k].add(W.main); W.main.visible = true;
    // light: a warm shadow-casting key from the front-right, the window-side cool fill, a practical by the door
    spot(k, KEYC, [2.4, 2.9, 1.8], [-0.3, 0.6, -1.2], qn('ck', 260), { angle: 1.0 });
    point(k, COOLC || '#dceaff', [-2.8, 2.2, 0.5], qn('cfill', 10) * WF, 7);
    point(k, WARM ? '#ffc58a' : '#ffe2c0', [1.0, 2.6, -2.4], qn('cbd', 8) * WF, 5);
    console.warn('boxes tdesk ' + JSON.stringify([W.tdBox.min.toArray().map((x) => +x.toFixed(2)), W.tdBox.max.toArray().map((x) => +x.toFixed(2))]) + ' table ' + JSON.stringify([tb.min.toArray().map((x) => +x.toFixed(2)), tb.max.toArray().map((x) => +x.toFixed(2))]) + ' chair ' + JSON.stringify([cb.min.toArray().map((x) => +x.toFixed(2)), cb.max.toArray().map((x) => +x.toFixed(2))]) + ' board ' + JSON.stringify([W.boardBox.min.toArray().map((x) => +x.toFixed(2)), W.boardBox.max.toArray().map((x) => +x.toFixed(2))]));
  }
  // ---- the HALL: the landing (z 0..3 at 2.4 m), the flight down (z 0 -> -4), the floor (to z -7) with the trophy case
  { const k = 'hall'; setG(k);
    const ft = tileFloor('#ece6da', '#b9c7d6', 6); ft.repeat.set(5 / 2, 3 / 2);
    const fm = new THREE.MeshStandardMaterial({ map: ft, roughness: 0.4 });
    box(k, fm, 2.0, 0.2, 3.0, 0, HT - 0.1, 1.5); box(k, new THREE.MeshStandardMaterial({ color: '#d9d3c6', roughness: 0.8 }), 2.0, HT - 0.2, 3.0, 0, (HT - 0.2) / 2, 1.5);
    const ft2 = ft.clone(); ft2.repeat.set(6 / 2, 7.5 / 2); ft2.needsUpdate = true; plane(k, new THREE.MeshStandardMaterial({ map: ft2, roughness: 0.4 }), 6, 7.5, 2.0, 0, -3.25, -Math.PI / 2);
    const stepM = new THREE.MeshStandardMaterial({ color: '#c6ccd4', roughness: 0.55 }), nose = new THREE.MeshStandardMaterial({ color: '#f2c230', roughness: 0.5 });
    for (let i = 0; i < 12; i++) { const top = HT - 0.2 * (i + 1), z0 = -(i * 4 / 12), z1 = -((i + 1) * 4 / 12); box(k, stepM, 2.0, top, z0 - z1, 0, top / 2, (z0 + z1) / 2); box(k, nose, 2.0, 0.015, 0.05, 0, top + 0.008, z0 - 0.025); }
    const wt = wallTex('#f0e6d0', '#c94a3a', '#1f3f7a');
    wallPlane(k, wt, 10.5, 5.4, -1.0, 2.7, -2.0, Math.PI / 2, 3.2);
    wallPlane(k, wt, 2.0, 2.8, 0, HT + 1.4, 3.0, Math.PI); wallPlane(k, wt, 6.0, 3.2, 2.0, 1.6, -7.0, 0, 3.2);
    wallPlane(k, wt, 6.0, 3.0, 5.0, 1.5, -3.25, -Math.PI / 2, 3.2);
    // the rail on the open side (+x) of the flight and the landing
    const rail = new THREE.MeshStandardMaterial({ color: '#2b2d33', metalness: 0.7, roughness: 0.35 });
    { const a = at(k, 1.0, HT + 0.95, 3.0), b = at(k, 1.0, HT + 0.95, 0), c2 = at(k, 1.0, 0.95, -4.0); for (const [p, q] of [[a, b], [b, c2]]) { const len = p.distanceTo(q), m = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * S, 0.025 * S, len, 10), rail); m.position.copy(p).add(q).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(v3(0, 1, 0), q.clone().sub(p).normalize()); m.castShadow = true; W.sets[k].add(m); }
      for (let i = 0; i <= 8; i++) { const z = 3 - i * 7 / 8, y0 = z >= 0 ? HT : HT * (1 + z / 4), m = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * S, 0.018 * S, 0.95 * S, 8), rail); m.position.copy(at(k, 1.0, y0 + 0.475, z)); m.castShadow = true; W.sets[k].add(m); } }
    // lockers along the landing's back half, posters, the case
    { const lt = T7.canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#2f6fb0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#1d4a7a'; c.lineWidth = 8; c.strokeRect(4, 4, w - 8, h - 8); c.fillStyle = '#1d4a7a'; for (let i = 0; i < 6; i++) c.fillRect(70, 30 + i * 14, 116, 6); c.fillStyle = '#c9d2dc'; c.fillRect(200, 250, 20, 50); });
      for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.06 * S, 1.8 * S, 0.45 * S), [new THREE.MeshStandardMaterial({ map: lt, roughness: 0.4, metalness: 0.4 }), new THREE.MeshStandardMaterial({ color: '#2f6fb0' }), new THREE.MeshStandardMaterial({ color: '#2f6fb0' }), new THREE.MeshStandardMaterial({ color: '#2f6fb0' }), new THREE.MeshStandardMaterial({ color: '#2f6fb0' }), new THREE.MeshStandardMaterial({ color: '#2f6fb0' })]);
        m.position.copy(at(k, -0.97, HT + 0.9, 0.5 + i * 0.45)); m.castShadow = true; m.receiveShadow = true; W.sets[k].add(m); } }
    await art(k, '/web/assets/eggs/llamacorn.jpg', -0.985, 1.6, -5.2, Math.PI / 2, 0.55);
    { const sp = T7.canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#ffd33d'; c.fillRect(0, 0, w, h); c.fillStyle = '#c4161c'; c.font = '900 72px "Arial Black", Arial'; c.textAlign = 'center'; c.fillText('NO RUNNING', w / 2, 110); c.fillStyle = '#222'; c.font = '900 44px "Arial Black", Arial'; c.fillText('ON THE STAIRS', w / 2, 180); });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * S, 0.45 * S), new THREE.MeshStandardMaterial({ map: sp, roughness: 0.6 })); m.position.copy(at(k, -0.985, HT + 1.7, -0.6)); m.rotation.y = Math.PI / 2; W.sets[k].add(m); }
    W.tcase = LK.trophy ? H.trophyCase(() => LK.trophy(), () => B.plaque()) : null; W.tcase.position.copy(at(k, 0, 0, CASEZ)); W.sets[k].add(W.tcase);
    spot(k, KEYC, [2.6, 4.6, 0.8], [0, 1.2, -2.5], qn('hk', 380), { angle: 1.05 });
    point(k, COOLC || '#dce6ff', [-0.4, 2.6, -5.6], qn('hcase', 9) * WF, 5);
    point(k, WARM ? '#ffc58a' : '#ffe7c8', [0.2, HT + 2.3, 1.6], qn('hland', 9) * WF, 5);
  }
  // warm: tone the sets' white-ish surfaces (walls, floors, ceiling tiles, desks) down to cream; coloured props keep their colour
  if (WARM) { const cream = new THREE.Color(qs('wcream', '#ece2cf')), done = new Map(), lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
    for (const g of Object.values(W.sets)) g.traverse((o) => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
      const out = ms.map((m) => { if (!m || !m.color || m.emissiveMap || (m.emissive && lum(m.emissive) > 0.05)) return m; if (done.has(m)) return done.get(m);
        let n = m; if (m.map || lum(m.color) > 0.6) { n = m.clone(); n.color.multiply(cream); } done.set(m, n); return n; });
      o.material = Array.isArray(o.material) ? out : out[0]; }); }
  // ---- the villagers (the back of the classroom)
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * avH }); scene.add(v.root); v.root.visible = false; return v; });
  // ---- props
  W.case = prop(H.nukeCase(T5.hallPass())); W.caseP = Lc(TD.x - 0.15, W.tdTop, TD.z + 0.05); W.case.position.copy(W.caseP);
  W.hub = prop(H.hubcap()); W.lam = prop(H.laminator()); W.card = prop(H.fakePass());
  W.headTrophy = prop(LK.trophy()); W.headTrophy.scale.setScalar(qn('trk', 2.0));
  // the toilet rig: the chair base, the plate, the toilet, the motor under the seat
  { const g = new THREE.Group(); const cb = H.chairBase(qn('cseat', 0.48)); g.add(cb); const pl = H.flangePlate(); pl.position.y = cb.seatY * S; g.add(pl);
    const loo = H.toilet(); loo.position.y = (cb.seatY + 0.03) * S; g.add(loo); const mo = H.motor(); mo.position.set(0, 0.16 * S, -0.05 * S); mo.rotation.y = Math.PI / 2; g.add(mo);
    W.rig = prop(g); W.loo = loo; W.motor = mo; W.exhaustAt = () => { g.updateMatrixWorld(true); return mo.localToWorld(mo.userData.exhaust.clone().multiplyScalar(S)); };
    W.plateBolt = () => { g.updateMatrixWorld(true); return pl.localToWorld(v3(0.14 * S, 0.04 * S, 0.17 * S)); }; }
  W.drill = prop(H.drill());
  W.hose = prop(H.hose());
  // the AC unit (Polyfork's rooftop unit, sized ~1 m) in the ceiling over TF; its drop lands on the flattened teacher
  { const ac = pf('rooftop-ac-unit-6ccb3c'); const bb = pfBox('rooftop-ac-unit-6ccb3c'); const sz = bb.getSize(v3()); const k = qn('acw', 0.95) / Math.max(sz.x, sz.z); ac.scale.multiplyScalar(k);
    const g = new THREE.Group(); ac.position.set(-(bb.min.x + bb.max.x) / 2 * k * S, -bb.min.y * k * S, -(bb.min.z + bb.max.z) / 2 * k * S); W.acHm = sz.y * k; g.add(ac); W.ac = prop(g); W.acH = 0;
    W.acHome = Lc(TF.x, CEIL + 0.05, TF.z); W.flatH = qn('flath', 0.17) * S; console.warn('ac size ' + JSON.stringify(sz.toArray().map((x) => +(x * k).toFixed(2)))); }
  // ---- effects
  W.sparks = B.sparks(scene, 400); W.dust = B.dustSprites(scene, 260); W.debris = B.debris(scene, 600);
  { // water drops: glossy instanced spheres, ballistic, gone at the floor (or a ceiling hit)
    const n = 900, im = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshPhysicalMaterial({ color: '#9fdcff', roughness: 0.05, transparent: true, opacity: 0.8, clearcoat: 1 }), n); im.frustumCulled = false; scene.add(im); im.count = 0;
    const M4 = new THREE.Matrix4(), Qn = new THREE.Quaternion(), P0v = v3(), V = v3(), Sc = v3(), up = v3(0, 1, 0);
    im.set = (t, list) => { let k = 0; for (const d of list) { const a = t - d.t0; if (a < 0 || a > d.dur || k >= n) continue; const g = 9.8 * S;
      V.copy(d.vel).multiplyScalar(S / S); P0v.copy(d.pos).addScaledVector(d.vel, a * S / S); P0v.y -= 0.5 * g * a * a; if (d.ceil && P0v.y > d.ceil) P0v.y = d.ceil - (P0v.y - d.ceil) * 0.2;
      if (P0v.y < 0.005 * S) continue; V.y -= g * a; const sp = V.length(); Qn.setFromUnitVectors(up, V.clone().normalize()); const s = d.size; Sc.set(s, s * (1 + Math.min(3, sp / S * 0.25)), s);
      M4.compose(P0v, Qn, Sc); im.setMatrixAt(k++, M4); } im.count = k; im.instanceMatrix.needsUpdate = true; };
    W.water = im; }
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;   // captions switch word to word, no opacity ramp
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  // compile both sets up front (no white frame at the first cut into the other set)
  for (const g of Object.values(W.sets)) g.visible = true; for (const o of W.props) o.visible = true; for (const c of W.cast) c.root.visible = true; for (const v of W.vill) v.root.visible = true;
  ctx.renderer.compile(scene, camera);
  window.__ep848 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  // rendered with --samples 1: no sub-frame accumulation (it ghosted fast moves)
  return expose(ctx, renderAt, 26.3, T);
}
