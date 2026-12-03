// ep844 INV-044 "How You Invented the Microwave" (video-farm stories/oddtilt-originals/INV-044_microwave.md), ~38 s, 9:16, an
// OddTilt-style video narrated by Brady J (ElevenLabs, fast-paced tags + atempo). Frame 0 on impact: you bite a frozen burrito
// (CRACK, ice chips) and glare at the oven's 45:00. Two blowtorches char it to smoking ash; the knife splits it: a blue ice core.
// A copper radar magnetron hums beside you and the chocolate bar in your pocket melts and drips. The steel box slams together
// round it, a glass turntable drops in and spins, the mesh door shuts (you peer in: your eyeballs live). Your bro shoves in a
// foil burrito, tosses a fork in and jabs +30. You wire the box to an airport radar dish on the roof and throw the breaker.
// Arcs off the fork inside the window, a 2-frame impact frame, a plasma ball blows the back wall into the yard (the neighbours
// stare: anime avatars and island villagers); the microwave dings on its last pillar. In the rubble (the TOY FAN TV poster on one
// nail) Bro grabs the lava plate (OW), bites the burrito: frost puffs out of the middle.
// Models: Polyfork CC BY (the kitchen, the fridge, the house, the comms dish, the fence, the shed, the laptop, trees), the
// farm avatars (trendy You and Bro with Alti Wyre faces, the anime extras, toy_fan_tv), the island villagers (this PC only);
// props and VFX in engine/mw844.js (vfxkit dome, lightning, impact post pass).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?probe=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { hasAvatar } from '../engine/roblox.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { loadPlate } from '../engine/nightglass.js';
import { skyRing } from '../engine/homework761.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadVillagers, makeVillager, blinkEyes } from '../engine/acnh.js';
import * as T7 from '../engine/toaster769.js';
import * as SC from '../engine/school771.js';
import * as E from '../engine/egg807.js';
import * as MW from '../engine/mw844.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep844';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const LSC = qn('lsc', 1.14);      // a farm avatar (1.53 m) scaled to ~1.75 m
const AV = { you: Q.get('you') || 'farm_trend_street_boy', bro: Q.get('bro') || 'farm_trend_rich_boy', toy: 'farm_toy_fan_tv' };
const EXTRAS = ['farm_gojo', 'farm_yuji', 'farm_luffy', 'farm_sukuna'];
const VILL = ['rolf', 'bob'];
const WT = 0.89;                    // the worktop's top (m)
const MWP = { x: 0.3, z: -1.75 };   // the microwave's base centre on the worktop
const BACKZ = -2.0;                 // the back (breakaway) wall's inner face

// ---- the timeline (word times from build/ep844/timeline.json, tools/ep844/narr.py + tighten.py + caption_sync.py)
const T = {
  crack: 0.06, waiting: 2.22, l1: 4.91, blast: 5.13, ash: 7.55, cut: 7.9, middle1: 8.29, frozen1: 8.91,
  l2: 9.70, radar: 10.06, melts: 11.0, pocket: 12.06, vibrating: 12.64, l3: 14.93, box: 16.37, spinning: 17.35, plate: 17.91,
  mesh: 18.69, eyeballs: 20.49, l4: 21.25, impatient: 22.11, tosses: 23.07, fork: 23.68, demands: 24.45, instant: 24.84,
  l5: 25.87, wire: 26.35, airport: 27.19, dish: 27.93, l6: 28.66, plasma: 29.38, vaporizes: 29.92, kitchen: 31.1, seconds: 32.3,
  l7: 33.83, lava: 34.41, middle7: 35.38, still: 35.83, cold: 36.2,
};
T.boom = T.plasma + 0.02;           // the plasma ball (impact frame, the wall goes)
T.ding = T.seconds + 0.55;
T.lever = T.dish + 0.05;            // the breaker CLACK
T.end = 37.72;

// ---- light
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#ffe9d0', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0.02, vig: 0, saturation: 1.12, contrast: 1.05, clarity: 0.12, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };
const KITE = { ...BASE, ...P({ hemiSky: '#f4f6f2', hemiGround: '#6a6458', sunColor: '#fff4e4' }), sunDir: v3(-0.35, 0.75, -0.55), sunI: qn('ksun', 1.2), hemiI: qn('khem', 0.6), amb: 0.06, envI: 0.45, bounce: 0.35, exposure: qn('kx', 0.95) };
const ROOFE = { ...BASE, ...P({ sunColor: '#fff1dc', hemiSky: '#cfe2ff', hemiGround: '#4a6a3a' }), sunDir: v3(0.45, 0.7, 0.55), sunI: qn('rsun', 2.6), hemiI: qn('rhem', 0.6), amb: 0.05, envI: 0.5, bounce: 0.3, exposure: qn('rx', 0.95) };
const ENVS = { kit: KITE, roof: ROOFE };
const KEYS = { kit: qn('kkey', 0.15), roof: qn('rkey', 0.17) };
const SHOTX = {};
const RIMS = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { kit: [0, 0], roof: [90, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lk = (x, y, z) => L('kit', x, y, z), Lr = (x, y, z) => L('roof', x, y, z);

// ---- helpers (ep807's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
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
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const all = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && o.visible) hb.expandByObject(o); });
  const tb = new THREE.Box3(); c.torso.traverse((o) => { if (o.isMesh && o.visible && !c.head.getObjectById(o.id) && !c.arms.some((a) => a.getObjectById(o.id))) tb.expandByObject(o); });
  return { hip: c.hipY * QS, h: all.max.y, head: hb, neckY: c.neck.getWorldPosition(v3()).y, torso: tb };
}
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.06 * W.sx); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
const setParent = (o, p) => { if (o.parent !== p) p.add(o); };
function stand(c, p, yaw = 0, sc = LSC) { c.root.visible = true; setParent(c.root, W.scene); rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); armsDown(c); c.root.updateMatrixWorld(true); }
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S, y * S, z * S)); };
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const RT = () => W.rightSide, LF = () => W.leftSide;
// the mouth / the eyes of an avatar at its current pose (world)
function mouthOf(c) { const m = W.m.get(c), hb = m.head; const f = c === W.bro ? qn('bmf', 0.15) : 0.3; const z = c === W.bro ? hb.min.z + qn('bmz', 0.8) * (hb.max.z - hb.min.z) : hb.max.z; return L2W(c, (hb.min.x + hb.max.x) / 2 / S, (hb.min.y + f * (hb.max.y - hb.min.y)) / S, z / S + 0.006); }
function eyesOf(c) { const m = W.m.get(c), hb = m.head; return L2W(c, (hb.min.x + hb.max.x) / 2 / S, (hb.min.y + 0.62 * (hb.max.y - hb.min.y)) / S, hb.max.z / S); }
const headC = (c) => { const hb = W.m.get(c).head; return L2W(c, (hb.min.x + hb.max.x) / 2 / S, (hb.min.y + hb.max.y) / 2 / S, (hb.min.z + hb.max.z) / 2 / S); };
// orient a wrap()ed prop so its local +x points along dir (world)
const aimX = (o, dir) => o.quaternion.setFromUnitVectors(v3(1, 0, 0), dir.clone().normalize());
// a held burrito: its tip on the mouth, the body out along d (root-local dir), the hand on the grip; returns the hand target
function biteHold(c, b, side, mouth, dl = v3(0.3, -0.5, 0.8), back = 0) {
  const r = c.root.rotation.y, d = v3(dl.x * W.sx * (side === W.rightSide ? -1 : 1) * Math.cos(r) + dl.z * Math.sin(r), dl.y, -dl.x * W.sx * (side === W.rightSide ? -1 : 1) * Math.sin(r) + dl.z * Math.cos(r)).normalize();
  const tip = mouth.clone().addScaledVector(d, back * S);
  const L = b.len * b.scale.x; b.visible = true; aimX(b, d.clone().negate()); b.position.copy(tip).addScaledVector(d, L / 2 * S);
  const grip = tip.clone().addScaledVector(d, L * 0.9 * S); reach(c, side, grip, v3(0.3 * SD(c, side), -1, 0), 1); return grip;
}
const SD = (c, s) => (s === W.leftSide ? 1 : -1);
// soot: darkens every body material (k 0..1); the originals are kept per material
function soot(c, k) { c.root.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m.color) continue; if (!m.userData.c0) m.userData.c0 = m.color.clone(); m.color.copy(m.userData.c0).multiplyScalar(1 - 0.55 * k); } }); }

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0, t1: () => 0, set, f: cam, pose });
  const k = Lk;
  add('bite', 0, 'kit', (u) => ({ pos: CL(W.you, qn('bcx', 0.45) - 0.08 * u, qn('bcy', 1.4), qn('bcz', 2.1) - 0.15 * u), look: CL(W.you, 0.05, 1.12, 0), fov: qn('bfov', 52) }), poseBite);
  add('timer', T.waiting - 0.06, 'kit', (u) => { const d = W.oven.position; return { pos: d.clone().add(M(0.12 - 0.04 * u, -0.03, 0.55 - 0.12 * u)), look: d.clone().add(M(0, -0.06, 0)), fov: qn('tfov', 40) }; }, poseTimer);
  add('glare', T.waiting + 1.15, 'kit', (u) => ({ pos: CL(W.you, qn('gcx', -0.2), qn('gcy', 1.35), qn('gcz', 1.35) - 0.1 * u), look: CL(W.you, 0, 1.18, 0), fov: qn('gfov', 50) }), poseTimer);
  add('torch', T.l1 - 0.06, 'kit', (u) => ({ pos: k(qn('ocx', 1.75) - 0.08 * u, qn('ocy', 1.42), qn('ocz', -1.1) + 0.05 * u), look: k(-0.7, 1.12, -1.3), fov: qn('ofov', 48) }), poseTorch);
  add('slice', T.cut, 'kit', (u) => ({ pos: k(-0.62 + qn('scx', 0.12) + 0.03 * u, WT + qn('scy', 0.3), -1.6 + qn('scz', 0.48)), look: k(-0.62, WT + 0.05, -1.62), fov: qn('sfov', 46) }), poseSlice);
  add('mag', T.l2 - 0.06, 'kit', (u) => ({ pos: k(qn('mcx', 1.45) - 0.15 * u, qn('mcy', 1.45), qn('mcz', 0.75) - 0.12 * u), look: k(0.1, 1.12, -1.3), fov: qn('mfov', 58) }), poseMag);
  add('pocket', T.melts - 0.06, 'kit', (u) => { const p = W.barW || k(0.9, 1.0, -0.6); return { pos: CL(W.you, qn('pkx', 0.35), qn('pky', 1.3) + 0.03 * u, qn('pkz', 1.25) - 0.08 * u), look: p.clone().add(M(0, 0.22, 0)), fov: qn('pfov', 52) }; }, posePocket);
  add('rings', T.vibrating - 0.06, 'kit', (u) => ({ pos: k(qn('rcx', 1.0) - 0.08 * u, qn('rcy', 1.35), qn('rcz', 0.45) - 0.1 * u), look: k(MWP.x - 0.2, WT + 0.2, MWP.z), fov: qn('rfov', 54) }), poseMag);
  add('box', T.l3 - 0.06, 'kit', (u) => ({ pos: k(qn('xcx', -0.55) + 0.1 * u, qn('xcy', 1.42), qn('xcz', 0.45) - 0.1 * u), look: k(MWP.x + 0.15, WT + 0.25, MWP.z), fov: qn('xfov', 56) }), poseBox);
  add('plate', T.spinning - 0.2, 'kit', (u) => ({ pos: k(MWP.x - 0.07, WT + qn('plcy', 0.42), MWP.z + qn('plcz', 0.72) - 0.05 * u), look: k(MWP.x - 0.07, WT + 0.1, MWP.z), fov: qn('plfov', 46) }), poseBox);
  add('door', T.mesh - 0.15, 'kit', (u) => ({ pos: k(MWP.x + qn('dcx', -0.62), WT + qn('dcy', 0.48), MWP.z + qn('dcz', 1.05) - 0.06 * u), look: k(MWP.x + 0.05, WT + 0.3, MWP.z + 0.1), fov: qn('dfov', 54) }), poseDoor);
  add('bro', T.l4 - 0.06, 'kit', (u) => ({ pos: k(qn('ecx', -1.95) + 0.1 * u, qn('ecy', 1.5), qn('ecz', -0.95) + 0.04 * u), look: k(qn('elx', 0.3), 1.12, qn('elz', -1.3)), fov: qn('efov', 64) }), poseBro);
  add('roof', T.l5 - 0.06, 'roof', (u) => ({ pos: Lr(qn('ucx', -9) + 0.6 * u, qn('ucy', 1.6), qn('ucz', 13) - 0.5 * u), look: Lr(0, qn('uly', 7.5) + 0.3 * u, 0), fov: qn('ufov', 62) }), poseRoof);
  add('lever', T.dish - 0.4, 'kit', (u) => ({ pos: k(qn('lcx', 2.25), qn('lcy', 1.5), qn('lcz', 1.35) - 0.05 * u), look: k(2.3, 1.25, 0.1), fov: qn('lfov', 60) }), poseLever);
  add('climax', T.l6 - 0.06, 'kit', (u, t) => { const b = t > T.boom ? Math.exp(-(t - T.boom) * 3) : 0;
    return { pos: k(qn('ccx', 0.2), qn('ccy', 1.8), qn('ccz', 1.3) + 1.6 * easeOut(smooth(T.boom, T.boom + 0.3, t)) - 0.12 * u), look: k(0.15 + 0.15 * (1 - smooth(T.boom, T.boom + 0.3, t)), 1.1 + 0.05 * b, -1.5), fov: qn('cfov', 72) - 18 * (1 - smooth(T.boom, T.boom + 0.3, t)) }; }, poseClimax);
  add('yard', T.kitchen - 0.25, 'kit', (u) => ({ pos: k(qn('ycx', 0.6) - 0.3 * u, qn('ycy', 1.5), qn('ycz', -3.9) + 0.3 * u), look: k(0.2, 1.15, -0.8), fov: qn('yfov', 62) }), poseYard);
  add('gawk', T.seconds - 0.25, 'kit', (u) => ({ pos: k(qn('wcx', -0.65) + 0.1 * u, qn('wcy', 1.45), qn('wcz', -1.1)), look: k(0.1, 1.2 + 0.05 * u, -5.4), fov: qn('wfov', 66) }), poseYard);
  add('payoff', T.l7 - 0.06, 'kit', (u) => ({ pos: k(qn('fcx', 0.5) + 0.06 * u, qn('fcy', 1.95), qn('fcz', -2.85) + 0.1 * u), look: k(qn('flx', 0.5), 1.36, qn('flz', -0.95)), fov: qn('ffov', 56) }), posePayoff);
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}
const CL = (c, x, y, z) => { c.root.updateMatrixWorld(true); const r = c.root.rotation.y, o = c.root.position; return v3(o.x + (x * Math.cos(r) + z * Math.sin(r)) * S, o.y + y * S, o.z + (-x * Math.sin(r) + z * Math.cos(r)) * S); };

// ---------------------------------------------------------------- the poses
const YOU_C = v3(-0.55, 0, -0.95);   // you at the worktop (left of the microwave)
function poseBite(t, u) {
  const c = W.you; stand(c, Lk(YOU_C.x, 0, YOU_C.z + 0.1), 0); c.neck.rotation.x = -0.04;
  const hit = T.crack, hb = t - hit;                 // frame 0 is the bite: the head jolts back, the burrito pulls away a little
  c.neck.rotation.x += hb > 0 ? -0.18 * Math.exp(-hb * 5) * Math.sin(Math.min(Math.PI, hb * 18)) : 0;
  const back = hb > 0.25 ? 0.05 * smooth(0.25, 0.6, hb) : 0;
  biteHold(c, W.bur, RT(), mouthOf(c), v3(0.55, -0.35, 0.75), back);
  W.bur.char(0); W.bur.frost(0.45);
  reach(c, LF(), L2W(c, 0.18 * W.sx, 0.95, 0.12), v3(0.4 * SD(c, LF()), -1, 0), 0.4);
  face(c, hb < 0.05 ? 'grin' : hb < 1.4 ? 'pain' : 'angry', t, 0.4, { noBlink: hb < 0.4 });
  W.oven.set('45:00');
}
function poseTimer(t, u) {
  const c = W.you; const tp = Lk(qn('tyx', -0.95), 0, qn('tyz', -0.05)); stand(c, tp, yawTo(tp, Lk(-2.3, 0, -1.6)) + 0.1); c.neck.rotation.x = -0.05;
  W.bur.visible = true; const g = L2W(c, -0.24 * W.sx, 0.92, 0.18); reach(c, RT(), g, v3(-0.4 * SD(c, RT()), -1, 0), 1); W.bur.position.copy(handOf(c, RT())); aimX(W.bur, L2W(c, 0, 0.6, 0.6).sub(L2W(c, 0, 0.6, 0)).setY(0)); W.bur.frost(0.9);
  face(c, 'angry', t, 0.2);
  const left = 45 * 60 - Math.floor((t - T.waiting) * 1.0); W.oven.set(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
}
function poseTorch(t, u) {
  const c = W.you; stand(c, Lk(-0.75, 0, -0.98), Math.PI - qn('tyaw', 0.5)); c.torso.rotation.x = 0.12; c.neck.rotation.x = 0.15;
  const bp = Lk(-0.62, WT + 0.045, -1.6); W.board.visible = true;
  W.bur.visible = true; W.bur.position.copy(bp.clone().add(M(0, 0.035, 0))); W.bur.quaternion.identity(); W.bur.char(smooth(T.blast + 0.2, T.ash, t)); W.bur.frost(0.6 * (1 - smooth(T.blast, T.blast + 1.0, t)));
  for (const [i, side] of [[0, LF()], [1, RT()]]) { const tb = W.torches[i]; tb.visible = true;
    const hand = L2W(c, (i ? -0.2 : 0.2) * W.sx, 1.05, 0.32 + 0.02 * Math.sin(t * 7 + i)); reach(c, side, hand, v3(0.5 * SD(c, side), -1, 0), 1);
    tb.position.copy(handOf(c, side)); tb.up.set(0, 1, 0); tb.lookAt(bp.clone().add(M((i ? 0.06 : -0.06), 0.02, 0))); tb.rotateX(0.35); }
  face(c, t < T.blast ? 'smirk' : 'focused', t, 0.5);
}
function poseSlice(t, u) {
  const bp = Lk(-0.62, WT + 0.045, -1.6); W.board.visible = true;
  const k = smooth(T.cut + 0.05, T.middle1 - 0.02, t), sp = smooth(T.middle1 + 0.05, T.middle1 + 0.3, t);
  if (sp <= 0) { W.bur.visible = true; W.bur.position.copy(bp.clone().add(M(0, 0.035, 0))); W.bur.quaternion.identity(); W.bur.char(1.0); W.bur.embers(0.6); W.bur.frost(0); }
  else { W.halves.visible = true; W.halves.position.copy(bp.clone().add(M(0, 0.035, 0))); W.halves.split(0.06 * sp); W.halves.rotation.set(0, 0.7 * sp, 0); }
  W.knife.visible = true; W.knife.position.copy(bp.clone().add(M(-0.04, 0.035 + 0.04 + 0.14 * (1 - k) - 0.035 * k, 0.0))); W.knife.rotation.set(0, Math.PI / 2, 0); W.knife.position.y += sp > 0 ? 0.08 * S * sp : 0;
  W.knife.position.x += 0;   // the blade lies on the cut line (x = 0 of the burrito)
}
const BARL = () => v3(0.03 * W.sx, 0.84, 0);   // the chocolate bar in the front pocket (root-local metres; z from the torso)
function poseMag(t, u) {
  const c = W.you; const p = Lk(qn('myx', -0.2), 0, qn('myz', -1.0)); stand(c, p, yawTo(p, Lk(MWP.x + 0.1, 0, MWP.z)) - 0.45);
  W.mag.visible = true; W.mag.position.copy(Lk(MWP.x + 0.05, WT, MWP.z)); W.mag.rotation.y = -0.4; W.mag.glow(0.4 + 0.6 * smooth(T.radar, T.radar + 0.5, t) + 0.1 * Math.sin(t * 40));
  barOn(c, t); if (W.shName !== 'pocket') reach(c, RT(), L2W(c, -0.3 * W.sx, 1.0, 0.12), v3(-0.3 * SD(c, RT()), -1, 0), 0.6);
  if (W.shName !== 'pocket') reach(c, LF(), L2W(c, 0.3 * W.sx, 1.05 + 0.1 * smooth(T.melts, T.melts + 0.3, t), 0.15), v3(0.4 * SD(c, LF()), -1, 0), 0.8);
  face(c, t < T.melts ? 'surprised' : t < T.vibrating ? 'shocked' : 'grin', t, 0.6);
  if (W.shName === 'rings') { c.neck.rotation.y = 0.2; }
}
function barOn(c, t) {
  const m = W.m.get(c), b = BARL(); W.bar.visible = true; W.bar.position.copy(L2W(c, b.x, b.y, m.torso.max.z / S + 0.008)); W.bar.rotation.set(0, c.root.rotation.y, 0.15 * W.sx);
  W.bar.melt(smooth(T.melts, T.melts + 1.0, t)); W.barW = W.bar.position.clone().add(M(0, 0.11, 0));
}
function posePocket(t, u) { poseMag(t, u); const c = W.you; c.neck.rotation.x = 0.35; }
// the box: the panels fly in from outside and slam (the magnetron is hidden inside once they close)
function boxState(t) {
  const mw = W.mw; mw.visible = true; mw.position.copy(Lk(MWP.x, WT, MWP.z));
  const a = T.box - 0.55;
  mw.panels.forEach((p, i) => { const k = easeInOut(clamp((t - a - 0.06 * i) / 0.45)); const off = [v3(0, 1.2, 0), v3(0, -0.0, 0), v3(-1.0, 0.3, 0.2), v3(1.0, 0.3, 0.2), v3(0, 0.4, -0.9), v3(0.9, 0.2, 0.6)][i] || v3(0, 1, 0);
    p.position.copy(p.userData.home).addScaledVector(off, (1 - k)); p.rotation.set((1 - k) * 0.8 * (i % 2 ? 1 : -1), (1 - k) * 0.6, 0); p.visible = t > a - 0.1 || i === 1; });
  W.mag.visible = t < T.box; W.mag.position.copy(Lk(MWP.x + 0.05, WT, MWP.z)); W.mag.rotation.y = -0.4; W.mag.glow(1);
  const drop = smooth(T.spinning - 0.15, T.spinning + 0.15, t); mw.plate.visible = t > T.spinning - 0.4; mw.plate.position.y = (0.012 + 0.32 * (1 - drop)) * 1; mw.plate.rotation.y = Math.max(0, t - T.spinning) * 2.2;
  mw.door.rotation.y = -1.9 * (1 - smooth(T.mesh - 0.05, T.mesh + 0.2, t));
  const on = t > T.mesh + 0.2; mw.lamp.intensity = on ? qn('lampi', 3.5) : 0; mw.screen(on ? '1:30' : t > T.box ? '0:00' : '');
}
function poseBox(t, u) {
  const c = W.you; const p = Lk(1.05, 0, -1.0); stand(c, p, yawTo(p, Lk(MWP.x, 0, MWP.z)) + 0.15);
  boxState(t); face(c, t < T.box ? 'focused' : 'smug', t, 0.3);
  if (t < T.box) reach(c, LF(), L2W(c, 0.3 * W.sx, 1.15, 0.35), v3(0.4 * SD(c, LF()), -1, 0), 0.7);
}
function poseDoor(t, u) {
  const c = W.you; boxState(t);
  const lean = smooth(T.mesh + 0.4, T.eyeballs - 0.5, t);
  const p = Lk(MWP.x + 0.55, 0, MWP.z + 0.62 - 0.06 * lean); stand(c, p, yawTo(p, Lk(MWP.x - 0.05, 0, MWP.z)) );
  c.torso.rotation.x = 0.5 * lean; c.neck.rotation.x = 0.15 * lean;
  reach(c, LF(), L2W(c, 0.22 * W.sx, 1.0, 0.42), v3(0.4 * SD(c, LF()), -1, 0), 0.6);
  face(c, lean < 0.5 ? 'happy' : 'surprised', t, 0.4);
}
function poseBro(t, u) {
  const b = W.bro, y = W.you;
  const mw = W.mw; mw.visible = true; mw.position.copy(Lk(MWP.x, WT, MWP.z)); mw.panels.forEach((p) => { p.position.copy(p.userData.home); p.rotation.set(0, 0, 0); p.visible = true; });
  mw.plate.visible = true; mw.plate.position.y = 0.012; mw.plate.rotation.y = 0;
  const open = smooth(T.l4 + 0.15, T.l4 + 0.5, t) * (1 - smooth(T.fork + 0.25, T.fork + 0.55, t));
  mw.door.rotation.y = -1.9 * open;
  const bp = Lk(MWP.x - 0.05, 0, MWP.z + 0.78); stand(b, bp, Math.PI + 0.05); b.torso.rotation.x = 0.12;
  // the foil burrito: from his right hand into the cavity
  mw.updateMatrixWorld(true); const cav = mw.children[0].localToWorld(mw.cavity.clone()).add(M(0, -0.08, 0.02));
  const put = smooth(T.impatient - 0.2, T.impatient + 0.35, t);
  const hf = lp3(L2W(b, -0.22 * W.sx, 1.0, 0.3), cav.clone().add(M(0, 0.06, 0.12)), put * (1 - smooth(T.impatient + 0.45, T.impatient + 0.75, t)));
  reach(b, RT(), hf, v3(-0.4 * SD(b, RT()), -1, 0), 1);
  W.foil.visible = true; if (put < 0.98 && t < T.impatient + 0.4) { W.foil.position.copy(handOf(b, RT())); aimX(W.foil, v3(1, 0, 0)); } else { W.foil.position.copy(cav); aimX(W.foil, v3(1, 0, 0)); }
  // the fork: tossed from the left hand in an arc onto the plate, tines in
  const ft0 = T.tosses + 0.1, ft1 = T.fork; const fh = L2W(b, 0.25 * W.sx, 1.15, 0.35);
  const thr = smooth(T.tosses - 0.25, T.tosses + 0.05, t) * (1 - smooth(T.tosses + 0.3, T.tosses + 0.6, t));
  reach(b, LF(), lp3(L2W(b, 0.22 * W.sx, 0.95, 0.15), fh.clone().add(M(0, 0.12, 0)), thr), v3(0.4 * SD(b, LF()), -1, 0), 1);
  W.fork.visible = true;
  if (t < ft0) { W.fork.position.copy(handOf(b, LF())); W.fork.rotation.set(0, Math.PI / 2, 0.5); }
  else { const k = clamp((t - ft0) / (ft1 - ft0)); const a = handOf(b, LF()), z = cav.clone().add(M(0.05, -0.02, 0.0)); W.fork.position.copy(lp3(a, z, k)); W.fork.position.y += 4 * 0.18 * S * k * (1 - k); W.fork.rotation.set(k * 9, Math.PI / 2 + k * 1.3, 0); if (k >= 1) W.fork.rotation.set(0, 0.4, 0); }
  // the keypad jab (+30) with the right hand once the door is shut
  const jab = smooth(T.demands - 0.15, T.demands + 0.1, t) * (1 - smooth(T.instant + 0.35, T.instant + 0.6, t));
  if (t > T.demands - 0.2) { mw.updateMatrixWorld(true); const kp = Lk(MWP.x + 0.2, WT + 0.13, MWP.z + 0.21); reach(b, RT(), lp3(L2W(b, -0.22 * W.sx, 1.0, 0.3), kp, jab), v3(-0.4 * SD(b, RT()), -1, 0), 1); }
  mw.screen(t > T.instant - 0.1 ? '+0:30' : '', '#ff5a3a'); mw.lamp.intensity = t > T.instant ? qn('lampi', 3.5) : 0;
  b.neck.rotation.y = t > T.instant ? 0.45 * W.sx : 0;
  face(b, t < T.impatient ? 'skeptic' : 'angry', t, 0.2);
  // you, beside, arms folded-ish
  const yp = Lk(MWP.x + 0.95, 0, MWP.z + 0.95); stand(y, yp, yawTo(yp, bp) - 0.2); face(y, t < T.demands ? 'skeptic' : 'smirk', t, 0.7);
}
function poseRoof(t, u) {
  W.dishM.rotation.y = W.dishYaw + 1.4 * smooth(T.wire, T.airport + 0.2, t) * (t - T.wire);
  const v = W.vill[1]; if (v) { v.root.visible = true; v.root.position.copy(Lr(6.5, 0, 6)); v.root.rotation.y = yawTo(v.root.position, Lr(0, 0, 0)) + 0.3; const r = t - T.airport; v.body(r > 0 ? 'shock' : 'idle', r > 0 ? r : t, { loop: r <= 0 }); v.face({ eyes: r > 0 ? 'wide' : blinkEyes(t, 3) }); }
  const g = W.extra[0]; if (g) { stand(g, Lr(-4.5, 0, 6.5), 0.6, LSC); g.neck.rotation.x = -0.35; reach(g, RT(), L2W(g, -0.1 * W.sx, 1.75, 0.35), v3(-0.4 * SD(g, RT()), 0, 1), 0.8 * smooth(T.airport, T.airport + 0.4, t)); face(g, 'surprised', t, 0.5); }
}
function poseLever(t, u) {
  const c = W.you; const p = Lk(2.0, 0, 0.12); stand(c, p, Math.PI / 2 - 0.15); W.mw.visible = true; boxState(T.l4 + 0.01); W.mw.door.rotation.y = 0;
  const k = smooth(T.lever - 0.18, T.lever, t); reach(c, LF(), W.brk.handle(k), v3(0.4 * SD(c, LF()), -1, 0.2), 1);
  face(c, t < T.lever ? 'smirk' : 'fury', t, 0.3);
}
function poseClimax(t, u) {
  const y = W.you, b = W.bro, a = t - T.boom;
  const push = a > 0 ? 0.25 * (1 - Math.exp(-a * 6)) : 0;
  const yp = Lk(-0.42, 0, -0.55 + push), bp = Lk(0.85, 0, -0.5 + push);
  stand(y, yp, yawTo(yp, Lk(MWP.x, 0, MWP.z))); stand(b, bp, yawTo(bp, Lk(MWP.x, 0, MWP.z)));
  for (const [c, s] of [[y, 1], [b, -1]]) { c.torso.rotation.x = a > 0 ? -0.35 * Math.exp(-a * 3) : 0; reach(c, LF(), L2W(c, (a > 0 ? -0.55 : 0.3) * W.sx, a > 0 ? 1.42 : 1.1, a > 0 ? 0.02 : 0.2), v3(0.6 * SD(c, LF()), -0.3, 0.3), a > 0 ? 1 : 0.4); reach(c, RT(), L2W(c, (a > 0 ? 0.55 : -0.3) * W.sx, a > 0 ? 1.42 : 1.1, a > 0 ? 0.02 : 0.2), v3(-0.6 * SD(c, RT()), -0.3, 0.3), a > 0 ? 1 : 0.4); }
  face(y, a < 0 ? 'terrified' : a < 1.2 ? 'scream' : 'dizzy', t, 0.4); face(b, a < 0 ? 'scared' : a < 1.2 ? 'scream' : 'dizzy', t, 0.8);
  soot(y, smooth(T.boom, T.boom + 0.2, t)); soot(b, smooth(T.boom, T.boom + 0.2, t));
  blastWorld(t); W.toy.root.visible = true;
}
function poseYard(t, u) { poseClimax(t, u); extrasYard(t); }
function posePayoff(t, u) {
  const y = W.you, b = W.bro; blastWorld(t);
  const bp = Lk(MWP.x + 0.12, 0, MWP.z + 0.85), yp = Lk(MWP.x + 1.05, 0, MWP.z + 1.1);
  stand(b, bp, Math.PI + 0.25); stand(y, yp, yawTo(yp, bp)); soot(y, 1); soot(b, 1);
  const dish = W.mw.dishG; W.mw.updateMatrixWorld(true); const rim = dish.localToWorld(v3(0.1, 0.02, 0.03));
  const grab = smooth(T.l7 + 0.1, T.lava - 0.05, t), ow = smooth(T.lava, T.lava + 0.12, t);
  const shake = ow > 0 ? 0.04 * Math.sin((t - T.lava) * 50) * Math.exp(-(t - T.lava) * 2.5) : 0;
  const rest = L2W(b, -0.3 * W.sx, 0.8, 0.08), yank = L2W(b, -0.6 * W.sx, 1.3 + shake * 3, 0.15 + shake * 2);
  const drop = smooth(T.lava + 0.7, T.lava + 1.1, t);
  reach(b, RT(), ow > 0 ? lp3(lp3(rim, yank, ow), rest, drop) : lp3(rest, rim, grab), v3(-0.6 * SD(b, RT()), -0.6, 0), 1);
  // the burrito: on the plate, then in the left hand up to the mouth (bite on "middle")
  const pick = smooth(T.lava + 0.2, T.lava + 0.5, t), up = smooth(T.lava + 0.5, T.middle7 - 0.02, t);
  W.bur.visible = true; W.bur.scale.setScalar(t > T.lava + 0.3 ? qn('pbs', 1.8) : 1); W.bur.char(0); W.bur.embers(0); W.bur.frost(0);
  if (pick <= 0) { W.bur.position.copy(dish.localToWorld(v3(0, 0.04, 0))); aimX(W.bur, v3(1, 0, 0)); reach(b, LF(), L2W(b, 0.22 * W.sx, 0.95, 0.15), v3(0.4 * SD(b, LF()), -1, 0), 0.5); }
  else if (up < 1) { const h0 = dish.localToWorld(v3(0, 0.04, 0)); const tgt = lp3(h0, L2W(b, 0.45 * W.sx, 1.3, 0.25), up); reach(b, LF(), tgt, v3(0.4 * SD(b, LF()), -1, 0), 1); W.bur.position.copy(handOf(b, LF())); aimX(W.bur, v3(1, 0, 0)); }
  else { const bk = t > T.middle7 + 0.25 ? 0.04 * smooth(T.middle7 + 0.25, T.middle7 + 0.5, t) : 0; biteHold(b, W.bur, LF(), mouthOf(b), v3(-1, -0.08, 0.25), bk); }
  const shiver = t > T.still - 0.1 ? 0.06 * Math.sin(t * 70) * smooth(T.still - 0.1, T.still + 0.1, t) : 0; b.root.rotation.y += shiver; b.neck.rotation.z = shiver * 1.5;
  W.mw.heat(1); W.bur.frost(smooth(T.middle7 + 0.2, T.still, t));
  face(b, t < T.lava ? 'grin' : t < T.middle7 - 0.1 ? 'scream' : t < T.still ? 'pain' : 'scared', t, 0.3, { noBlink: t > T.lava && t < T.lava + 0.6 });
  face(y, 'dizzy', t, 0.6);
}
// the blast world after T.boom (for the climax, the yard, the payoff): wall, counter, microwave, rubble, smoke
function blastWorld(t) {
  const a = t - T.boom, mw = W.mw; mw.visible = true; mw.position.copy(Lk(MWP.x, WT, MWP.z)); mw.panels.forEach((p) => { p.position.copy(p.userData.home); p.rotation.set(0, 0, 0); p.visible = true; });
  mw.plate.visible = true; mw.plate.position.y = 0.012; mw.plate.rotation.y = (t - T.l6) * 2.2 * (1 - smooth(T.boom, T.boom + 0.6, t));
  mw.door.rotation.y = a > 0 ? -2.2 * easeOut(clamp(a / 0.15)) : 0; mw.lamp.intensity = a > 0 ? 0 : qn('lampi', 3.5) * (0.7 + 0.3 * Math.sin(t * 60));
  mw.screen(a < 0 ? `0:${String(Math.max(0, 30 - Math.floor(t - T.instant))).padStart(2, '0')}` : t > T.ding ? 'END' : '', a < 0 ? '#3dff6a' : '#ff5a3a');
  mw.heat(a > 0 ? 1 : 0); mw.position.add(a < 0 && t > T.l6 ? M(0.004 * Math.sin(t * 90), 0.003 * Math.abs(Math.sin(t * 70)), 0) : v3());
  W.foil.visible = a < 0; if (a < 0) { mw.updateMatrixWorld(true); W.foil.position.copy(mw.dishG.localToWorld(v3(0, 0.04, 0))); aimX(W.foil, v3(1, 0, 0)); }
  W.fork.visible = a < 0; if (a < 0) { W.fork.position.copy(mw.dishG.localToWorld(v3(0.03, 0.03, 0.02))); W.fork.rotation.set(0, 0.4 + (t - T.l6) * 2.2, 0); }
  const c = { x: MWP.x, y: WT + 0.15 };
  W.wall.blast(t, T.boom, c, { power: qn('wpow', 5.5), groundY: 0, reach: 3.4 });
  W.wall.position.copy(Lk(0, 0, BACKZ - 0.075));
  for (const s of W.vap) s.visible = a < 0;            // the counter round the microwave vaporises (its own pillar stays)
  W.rub.visible = a > 0.35;
  W.scorchF.material.opacity = a > 0 ? 0.85 : 0;
}
function extrasYard(t) {
  const a = t - T.boom;
  W.extra.forEach((g, i) => { if (!g) return; const p = [Lk(-1.15, 0, -5.1), Lk(1.0, 0, -5.3), Lk(-0.35, 0, -6.2), Lk(1.95, 0, -6.4)][i]; stand(g, p, yawTo(p, Lk(MWP.x, 0, MWP.z)), LSC);
    g.torso.rotation.x = a > 0 ? -0.25 * Math.exp(-a * 2) : 0; reach(g, i % 2 ? LF() : RT(), L2W(g, (i % 2 ? 0.3 : -0.3) * W.sx, 0.98, 0.6), v3((i % 2 ? 0.3 : -0.3) * SD(g, i % 2 ? LF() : RT()), -1, 0), smooth(T.boom + 0.2, T.boom + 0.6, t)); face(g, i % 2 ? 'shocked' : 'surprised', t, 0.2 * i); soot(g, 0.25); });
  W.vill.forEach((v, i) => { if (!v) return; v.root.visible = true; v.root.position.copy([Lk(-0.5, 0, -4.3), Lk(0.6, 0, -4.45)][i]); v.root.rotation.y = yawTo(v.root.position, Lk(MWP.x, 0, MWP.z));
    const r = t - T.boom - 0.15 * i; v.body(r > 0 ? 'shock' : 'idle', Math.max(0, r), { loop: false }); v.face({ eyes: r > 0 ? 'wide' : blinkEyes(t, i + 1) }); });
}

// ---------------------------------------------------------------- frame
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  let env = ENVS[W.set] || KITE; const ab = t - T.boom;
  if (W.set === 'kit' && ab > 0) env = { ...env, sunI: env.sunI * 2.2, hemiI: env.hemiI * 1.3 };   // the sky pours in through the hole
  applyEnv(ctx, env); ctx.sky.mesh.visible = false; W.pl.set({ key: (KEYS[W.set] ?? 0.2) });
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  W.skies.day.visible = true;
  for (const c of W.cast) { c.root.visible = false; c.torso.rotation.set(0, 0, 0); soot(c, 0); }
  for (const v of W.vill) if (v) v.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const l of W.roomLights) l.intensity = 0;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) if (k === W.set) l.intensity = i * (k === 'kit' && ab > 0 ? 0.6 : 1);
  W.oven.set('45:00'); W.barW = null; W.brk.throw(t > T.lever ? 1 : 0);
  // the kitchen before the blast: wall whole, counter whole
  W.wall.blast(t, 1e9, { x: 0, y: 0 }); W.wall.position.copy(Lk(0, 0, BACKZ - 0.075)); for (const s of W.vap) s.visible = true; W.rub.visible = false; W.scorchF.material.opacity = 0;
  W.mw.heat(0); W.mw.lamp.intensity = 0; W.poster.swing(t > T.boom && W.set === 'kit' && ['climax', 'yard', 'gawk', 'payoff'].includes(W.shName) ? -0.55 + 0.08 * Math.sin((t - T.boom) * 6) * Math.exp(-(t - T.boom) * 1.5) : 0);
  // toy_fan_tv in the side room, nodding to his beat
  { const c = W.toy; stand(c, Lk(-3.45, 0, 0.55), Math.PI / 2); c.neck.rotation.x = 0.12 + 0.08 * Math.abs(Math.sin(t * 4.4)); const lt = Lk(-2.98, 0.98, 0.55);
    reach(c, LF(), lt.clone().add(M(0, 0, 0.09 * (c.sx || 1))), v3(0.4, -1, 0), 1); reach(c, RT(), lt.clone().add(M(0, 0, -0.09 * (c.sx || 1))), v3(-0.4, -1, 0), 1); face(c, 'happy', t, 0.9); c.root.visible = W.set === 'kit'; }
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the pink and cyan rims (R4+M1): from behind the subject, left and right
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), side = v3(-fw.z, 0, fw.x), dist = sh.pos.distanceTo(sh.look);
    W.rimP.color.set(RIMS.pink); W.rimP.intensity = qn('rimp', 1.1); W.rimP.position.copy(sh.look).addScaledVector(fw, Math.max(dist * 2, 1.5 * S)).addScaledVector(side, -dist * 1.2).add(v3(0, dist * 0.9, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld();
    W.rimC.color.set(RIMS.cyan); W.rimC.intensity = qn('rimc', 1.1); W.rimC.position.copy(sh.look).addScaledVector(fw, Math.max(dist * 2, 1.5 * S)).addScaledVector(side, dist * 1.2).add(v3(0, dist * 0.9, 0)); W.rimC.target.position.copy(sh.look); W.rimC.target.updateMatrixWorld(); }
  if (Q.get('probe')) console.warn('PROBE', t.toFixed(2), W.shName, 'cam', sh.pos.toArray().map((x) => (x / S).toFixed(2)).join(','));
  // ---- VFX (pure functions of t)
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  for (const f of W.fx) f.visible = false; W.arcs.hideAll(); W.bur.scale.setScalar(1);
  let afx = {}; let shake = 0; const bursts = [];
  const impactAt = (a, at, mode) => { if (t >= a && t < a + 2 / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; } };
  const shock = (a, at, s = 0.05, d = 0.5) => { const k = K.remap(t, a, a + d); if (k > 0 && k < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = k; iu.uShockwaveStrength.value = s * (1 - k); } };
  if (W.shName === 'bite') { const mo = mouthOf(W.you); bursts.push({ t: T.crack, p: mo, r: 0.05, col: '#e8f6ff', n: 10, op: 0.9, rise: 0.3 }); W.glints.update(t, T.crack, 0.6, (i) => mo.clone().add(M((hash(i) - 0.5) * 0.08, 0.02 * hash(i + 1), 0.04 * hash(i + 2))), 0.012); shock(T.crack, mo, 0.035, 0.35); }
  if (W.shName === 'torch') { const bp = Lk(-0.62, WT + 0.08, -1.6);
    W.torches.forEach((tb, i) => { tb.updateMatrixWorld(true); const a = tb.children[0].localToWorld(tb.nozzle.clone()); const fj = W.flames[i]; fj.visible = true; fj.update(t, T.blast, T.cut + 0.3, a, bp.clone().sub(a), a.distanceTo(bp) / S * 1.1, 0.55); });
    W.torchL.intensity = qn('tl', 10) * smooth(T.blast, T.blast + 0.1, t); W.torchL.position.copy(bp.clone().add(M(0, 0.1, 0.1)));
    for (let i = 0; i < 9; i++) bursts.push({ t: T.blast + 0.3 + i * 0.25, p: bp, r: 0.07, col: '#4a4440', n: 4, op: 0.5, rise: 3 }); }
  if (W.shName === 'slice') { const bp = Lk(-0.62, WT + 0.08, -1.6); W.glints.update(t, T.middle1 + 0.08, 0.5, (i) => bp.clone().add(M((hash(i) - 0.5) * 0.05, 0.02 * hash(i + 1), (hash(i + 2) - 0.5) * 0.06)), 0.01);
    for (let i = 0; i < 4; i++) bursts.push({ t: T.cut + i * 0.3, p: bp, r: 0.05, col: '#3c3836', n: 3, op: 0.45, rise: 3 });
    bursts.push({ t: T.middle1 + 0.1, p: bp, r: 0.04, col: '#d8f0ff', n: 6, op: 0.6, rise: 0.6 }); }
  if (['mag', 'pocket', 'rings', 'box'].includes(W.shName) && W.mag.visible) { W.mag.updateMatrixWorld(true); const d = W.mag.children[0].localToWorld(MW.magnetron ? v3(0, 0.26, 0) : v3()); W.rings.visible = true;
    W.rings.update(t, T.radar, d, new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), sh.pos.clone().sub(d).normalize()), 0.5, W.shName === 'rings' ? 1.2 : 0.7);
    W.magL.intensity = qn('ml', 4) * (0.8 + 0.2 * Math.sin(t * 30)); W.magL.position.copy(d.clone().add(M(0, 0.05, 0.1))); }
  if ((W.shName === 'pocket' || W.shName === 'mag' || W.shName === 'rings') && W.barW) { W.drips.visible = true; W.drips.update(t, T.melts + 0.3, W.barW.clone().add(M(0, -0.08, 0.01)), Lk(0, 0, 0).y); }
  if (W.shName === 'box') { const c = Lk(MWP.x, WT + 0.16, MWP.z); impactAt(T.box, c, 3); shock(T.box, c, 0.04, 0.35); bursts.push({ t: T.box, p: Lk(MWP.x, WT, MWP.z + 0.15), r: 0.18, col: '#e9e4da', n: 10, op: 0.6, rise: 0.4 }); shake = t > T.box ? 0.35 * Math.exp(-(t - T.box) * 8) : 0; }
  if (W.shName === 'climax' || W.shName === 'yard' || W.shName === 'gawk') {
    const mw = W.mw; mw.updateMatrixWorld(true); const fk = mw.dishG.localToWorld(v3(0.06, 0.04, 0.02)), cav = mw.children[0];
    if (ab < 0) {                                                     // arcs off the fork inside the cavity, growing
      const n = Math.floor(2 + 6 * smooth(T.l6, T.boom, t)); const seed = Math.floor(t * 30);
      const ends = [v3(-0.19, 0.28, -0.15), v3(0.08, 0.29, -0.12), v3(-0.18, 0.05, 0.1), v3(0.05, 0.25, 0.15), v3(-0.2, 0.15, -0.18), v3(0.08, 0.06, -0.18), v3(-0.1, 0.29, 0.05), v3(0.02, 0.18, -0.19)];
      for (let i = 0; i < n; i++) W.arcs.set(i, fk, cav.localToWorld(ends[(i + seed) % ends.length].clone().add(v3(0, 0, 0))), cam.position, seed * 7 + i, 0.012 + 0.006 * (i % 2));
      W.arcL.intensity = qn('al', 6) * (0.4 + 0.6 * hash(seed)) * smooth(T.l6, T.l6 + 0.3, t); W.arcL.position.copy(fk.clone().add(M(0, 0.05, 0.25)));
      shake = 0.06 * smooth(T.l6 + 0.3, T.boom, t);
    }
    const bc = Lk(MWP.x, WT + 0.15, MWP.z);
    impactAt(T.boom, bc, 1); shock(T.boom, bc, 0.08, 0.6);
    W.dome.visible = true; W.dome.set(t, T.boom, bc, qn('domer', 2.4), qn('domed', 0.9));
    if (ab > 0) { shake = Math.max(shake, 1.4 * Math.exp(-ab * 3.5)); afx = { streak: 0.8 * Math.exp(-ab * 2.5), angle: 0, focus: 0.4 * Math.exp(-ab * 2), cx: 0.5, cy: 0.45 }; }
    for (let i = 0; i < 18; i++) bursts.push({ t: T.boom + 0.05 + i * 0.12, p: Lk(MWP.x + (hash(i) - 0.5) * 3, 0.4 + hash(i + 1) * 1.6, BACKZ - 0.5 - hash(i + 2) * 2), r: 0.6, col: i % 3 ? '#5a5450' : '#8a827a', n: 3, op: 0.55, rise: 1.2 });
    for (let i = 0; i < 8; i++) bursts.push({ t: T.boom + i * 0.04, p: bc, r: 1.2, col: '#ffd6f0', n: 3, op: 0.5, rise: 0.4 });
    if (t > T.ding - 0.05) W.glints.update(t, T.ding, 0.5, (i) => Lk(MWP.x + 0.2, WT + 0.26, MWP.z + 0.21).add(M((hash(i) - 0.5) * 0.05, 0.03 * hash(i + 1), 0.02)), 0.012);
  }
  if (W.shName === 'payoff') { const mw = W.mw; mw.updateMatrixWorld(true); const d = mw.dishG.localToWorld(v3(0, 0.03, 0));
    for (let i = 0; i < 10; i++) bursts.push({ t: T.l7 - 0.6 + i * 0.35, p: d, r: 0.05, col: '#b8b0a8', n: 2, op: 0.4, rise: 4 });   // the plate smokes
    for (let i = 0; i < 8; i++) bursts.push({ t: T.l7 - 0.8 + i * 0.5, p: Lk(MWP.x + (hash(i) - 0.5) * 2.5, 0.3, BACKZ + 0.2 - hash(i + 1)), r: 0.5, col: '#6a6460', n: 2, op: 0.35, rise: 1.5 });
    if (t > T.middle7) { const mo = mouthOf(W.bro); bursts.push({ t: T.middle7 + 0.12, p: mo.clone().add(M(0, 0, 0.05)), r: 0.09, col: '#eaf8ff', n: 12, op: 0.85, rise: 0.4 }); W.glints.update(t, T.middle7 + 0.12, 0.7, (i) => mo.clone().add(M((hash(i) - 0.5) * 0.12, 0.05 * hash(i + 1), 0.06 + 0.05 * hash(i + 2))), 0.01); }
    W.plateL.intensity = qn('pl', 2.5); W.plateL.position.copy(d.clone().add(M(0, 0.12, 0.15)));
    if (t > T.lava && t < T.lava + 0.5) afx = { focus: 0.3 * Math.sin(Math.PI * (t - T.lava) / 0.5), cx: 0.5, cy: 0.5 };
  }
  if (W.shName === 'lever') { const hp = W.brk.handle(1); if (t > T.lever) { W.glints.update(t, T.lever, 0.4, (i) => hp.clone().add(M((hash(i) - 0.5) * 0.1, (hash(i + 1) - 0.5) * 0.1, 0.05)), 0.015); } shake = t > T.lever ? 0.3 * Math.exp(-(t - T.lever) * 8) : 0; }
  if (bursts.length) { W.puff.visible = true; W.puff.update(t, bursts, 1.4); }
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake, flash: 0, shadowSpan: W.set === 'roof' ? 30 : (W.shName === 'yard' || W.shName === 'gawk') ? 14 : 6, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [AV.you, AV.bro, AV.toy, ...EXTRAS] });
  const extras = EXTRAS.filter((e) => hasAvatar(e));
  const { scene } = ctx; W.scene = scene; ctx.camera.far = 12000; ctx.camera.near = 0.02; ctx.camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '88px', top: '1330px', webkitTextStroke: '17px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; } #cap .cyan { color: #5fe0ff; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'pain', 'angry', 'focused', 'shocked', 'surprised', 'happy', 'smug', 'skeptic', 'smirk', 'fury', 'terrified', 'dizzy', 'scream', 'scared', 'grin']);
  await loadPF(['hob-01fe88', 'kitchen-sink-7ea438', 'base-cabinet-run-71d050', 'built-in-oven-housing-d292c6', 'kitchen-extraction-canopy-94df44', 'open-kitchen-shelf-f751de', 'crockery-set-43bd4b',
    'kitchen-bin-ac6752', 'bread-loaf-0e0ab5', 'fridge-freezer-fb9b5a', 'laptop-e775ba', 'comms-dish-7b129a', 'yard-fence-gate-bay-eb6a30', 'backyard-garden-shed-38d79f', 'two-story-house-40f6dc', 'oak-tree-50ee7c', 'front-yard-fir-tree-0a278d', 'wooden-fence-section-d72055']);
  let villOK = true; try { await loadVillagers(VILL); } catch (e) { villOK = false; console.warn('villagers not loaded', String(e)); }
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti) => { const c = makeCharacter({ avatar: av, alti, caustic: false, scale: QS }); c.alti = !!alti; c.avatar = av; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true); W.bro = mk(AV.bro, true); W.toy = mk(AV.toy, true);
  W.extra = extras.slice(0, 4).map((e) => mk(e, true));
  W.cast = [W.you, W.bro, W.toy, ...W.extra];
  W.m = new Map(W.cast.map((c) => [c, measure(c)]));
  { rs(W.you); W.you.root.position.set(0, 0, 0); W.you.root.updateMatrixWorld(true); W.sx = Math.sign(W.you.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftSide = W.sx > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;
  for (const c of W.cast) c.sx = W.sx;
  console.warn('measures', [...W.m.entries()].map(([c, m]) => `${c.avatar}: h ${(m.h / S).toFixed(2)} head ${(m.head.min.y / S).toFixed(2)}-${(m.head.max.y / S).toFixed(2)} z ${(m.head.max.z / S).toFixed(2)} torso z ${(m.torso.max.z / S).toFixed(2)}`).join(' | '));
  W.vill = villOK ? VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * 1.53 * S * LSC * 0.72 }); scene.add(v.root); return v; }) : [];
  W.props = []; W.fx = []; W.roomLights = []; W.lightsBy = {};
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  const fx = (o) => { scene.add(o); W.fx.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 30 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0003; l.shadow.camera.near = 0.05; } scene.add(l, l.target); W.roomLights.push(l); W.lightsBy[k].push([l, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.roomLights.push(l); W.lightsBy[k].push([l, I]); return l; };
  W.rimP = new THREE.DirectionalLight('#ff3399', 0); W.rimC = new THREE.DirectionalLight('#1ab2ff', 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  const wallTex = (top, tile) => T7.canvasTex(512, 512, (c, w, h) => { c.fillStyle = top; c.fillRect(0, 0, w, h);
    if (tile) { c.fillStyle = tile; c.fillRect(0, h * 0.5, w, h * 0.5); c.strokeStyle = 'rgba(120,120,120,0.45)'; c.lineWidth = 3; for (let y = h * 0.5; y < h; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); const off = ((y - h * 0.5) / 32) % 2 ? 32 : 0; for (let x = off; x < w; x += 64) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 32); c.stroke(); } } }
    c.fillStyle = 'rgba(0,0,0,0.035)'; for (let i = 0; i < 600; i++) c.fillRect(hash(i) * w, hash(i * 3) * h * 0.5, 2, 2); });
  const wallPlane = (k, tex, w, h, x, y, z, ry) => { const t2 = tex.clone(); t2.wrapS = THREE.RepeatWrapping; t2.repeat.set(w / 2.6, 1); t2.needsUpdate = true; const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ map: t2, roughness: 0.75 })); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; p.receiveShadow = true; W.sets[k].add(p); return p; };
  const plane = (k, mat, w, d, x, y, z, rx) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.x = rx; p.position.copy(at(k, x, y, z)); p.receiveShadow = true; W.sets[k].add(p); return p; };
  const box = (k, mat, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(at(k, x, y, z)); b.castShadow = true; b.receiveShadow = true; W.sets[k].add(b); return b; };
  const grassT = T7.canvasTex(256, 256, (c, w) => { c.fillStyle = '#5f9a3c'; c.fillRect(0, 0, w, w); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${40 + 50 * hash(i)},${110 + 60 * hash(i + 1)},${30 + 20 * hash(i + 2)},0.5)`; c.fillRect(hash(i + 3) * w, hash(i + 4) * w, 2, 5); } });
  grassT.wrapS = grassT.wrapT = THREE.RepeatWrapping; grassT.repeat.set(30, 30);

  // ---- the KITCHEN: 5.2 x 4.4 m, 2.6 m high; the worktop run on the back wall (z = -2, the breakaway wall), the oven tower on the
  // left, the fridge, the breaker and the TOY FAN TV poster on the right wall, a pass-through hatch on the left wall to the studio
  { const k = 'kit'; setG(k);
    const floorT = T7.canvasTex(256, 256, (c, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#ece6da' : '#3a4658'; c.fillRect(i * 64, j * 64, 64, 64); } c.fillStyle = 'rgba(0,0,0,0.05)'; for (let i = 0; i < 400; i++) c.fillRect(hash(i) * w, hash(i + 1) * w, 2, 2); });
    floorT.wrapS = floorT.wrapT = THREE.RepeatWrapping; floorT.repeat.set(5.2 / 1.2, 4.4 / 1.2);
    plane(k, new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.35 }), 5.2, 4.4, 0, 0, 0.2, -Math.PI / 2);
    plane(k, new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.9, side: THREE.DoubleSide }), 5.2, 4.6, 0, 2.6, 0.1, Math.PI / 2);
    const wt = wallTex('#f3d9b8', '#f7f7f4');
    // the left wall with the hatch (z 0.05..1.05, y 1.0..1.9), the right wall
    const lw = (w, h, z, y) => wallPlane(k, wt, w, h, -2.6, y, z, Math.PI / 2);
    lw(2.05, 2.6, -0.98, 1.3); lw(1.35, 2.6, 1.725, 1.3); lw(1.0, 1.0, 0.55, 0.5); lw(1.0, 0.7, 0.55, 2.25);
    box(k, new THREE.MeshStandardMaterial({ color: '#c8a070', roughness: 0.6 }), 0.24, 0.05, 1.04, -2.6, 1.0, 0.55);      // the hatch sill
    wallPlane(k, wt, 4.4, 2.6, 2.6, 1.3, 0.2, -Math.PI / 2);
    wallPlane(k, wt, 5.2, 2.6, 0, 1.3, 2.4, Math.PI);   // the front wall (one-sided: a camera outside sees through it)
    // the studio behind the hatch: toy_fan_tv's desk, laptop, a purple LED strip
    { plane(k, new THREE.MeshStandardMaterial({ color: '#3a3240', roughness: 0.8 }), 2.0, 3.0, -3.6, 0.0, 0.55, -Math.PI / 2);
      wallPlane(k, T7.canvasTex(64, 64, (c, w) => { c.fillStyle = '#2c2440'; c.fillRect(0, 0, w, w); }), 3.0, 2.6, -4.4, 1.3, 0.55, Math.PI / 2);
      box(k, new THREE.MeshStandardMaterial({ color: '#2a2a30', roughness: 0.5 }), 0.6, 0.04, 1.0, -2.95, 0.9, 0.55);
      box(k, new THREE.MeshStandardMaterial({ color: '#2a2a30', roughness: 0.5 }), 0.05, 0.9, 0.05, -2.95, 0.45, 0.1); box(k, new THREE.MeshStandardMaterial({ color: '#2a2a30' }), 0.05, 0.9, 0.05, -2.95, 0.45, 1.0);
      pfAt('laptop-e775ba', k, -2.95, 0.92, 0.55, { ry: -Math.PI / 2 });
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.03 * S, 0.03 * S, 2.6 * S), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 0.6, 2.2), toneMapped: false })); led.position.copy(at(k, -4.35, 2.2, 0.55)); W.sets[k].add(led);
      point(k, '#c060ff', [-3.6, 1.9, 0.55], qn('studio', 5), 4); }
    // the worktop run: oven tower, base cabinets (vaporisable pieces near the microwave), the worktop in 0.5 m pieces
    pfAt('built-in-oven-housing-d292c6', k, -2.3, 0, -1.7);
    const ob = pfBox('built-in-oven-housing-d292c6'); console.warn('oven box', ob.min.toArray().map((x) => x.toFixed(2)), ob.max.toArray().map((x) => x.toFixed(2)));
    W.oven = MW.ledDisplay(0.22, 0.08); W.oven.position.copy(at(k, -2.3, qn('ovy', 1.62), -1.7 + ob.max.z + 0.004)); W.sets[k].add(W.oven);
    W.vap = [];
    const nearMW = (x) => Math.abs(x - MWP.x) < 1.25 && Math.abs(x - MWP.x) > 0.3;
    for (const x of [-1.5, -0.5, 0.5, 1.5]) { const cab = pfAt('base-cabinet-run-71d050', k, x, 0, -1.7); if (nearMW(x) && Math.abs(x - MWP.x) > 0.45) W.vap.push(cab); }
    { const c2 = pfAt('base-cabinet-run-71d050', k, 2.3, 0, -1.7); c2.scale.x *= 0.6; }
    const quartz = T7.canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#f2efe9'; c.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { c.strokeStyle = `rgba(150,140,130,${0.05 + 0.08 * hash(i)})`; c.lineWidth = 1 + 2 * hash(i + 1); c.beginPath(); c.moveTo(hash(i + 2) * w, 0); c.bezierCurveTo(hash(i + 3) * w, h * 0.3, hash(i + 4) * w, h * 0.6, hash(i + 5) * w, h); c.stroke(); } });
    const qm = new THREE.MeshStandardMaterial({ map: quartz, roughness: 0.25 });
    for (let x = -2.05; x < 2.55; x += 0.5) { const s = box(k, qm, 0.5, 0.04, 0.66, x + 0.25, WT - 0.02, -1.69); if (nearMW(x + 0.25)) W.vap.push(s); }
    W.vap.push(pfAt('kitchen-sink-7ea438', k, -1.0, WT - 0.3 + qn('sinky', 0.3), -1.72));
    pfAt('kitchen-extraction-canopy-94df44', k, -1.0, 1.65, -1.62);
    W.vap.push(pfAt('open-kitchen-shelf-f751de', k, 1.35, 1.6, -1.84)); W.vap.push(pfAt('crockery-set-43bd4b', k, 1.35, 1.64, -1.84));
    pfAt('kitchen-bin-ac6752', k, 2.25, 0, 0.9, { ry: -Math.PI / 2 });
    pfAt('bread-loaf-0e0ab5', k, 2.25, WT, -1.78, { ry: 0.3 });
    // the right wall: the fridge (TOY FAN TV magnet), the breaker with its cable to the ceiling, the poster on one nail
    pfAt('fridge-freezer-fb9b5a', k, 2.25, 0, -0.75, { ry: -Math.PI / 2 });
    const fb = pfBox('fridge-freezer-fb9b5a'); const mag = MW.fridgeMagnet(); mag.position.copy(at(k, 2.25 - fb.max.z - 0.002, 1.45, -0.62)); mag.rotation.y = -Math.PI / 2; W.sets[k].add(mag);
    W.brk = MW.breaker(); W.brk.position.copy(at(k, 2.6, 1.3, 0.12)); W.brk.rotation.y = -Math.PI / 2; W.sets[k].add(W.brk);
    W.poster = MW.poster(0.62, 0.88); W.poster.position.copy(at(k, 2.595, 2.25, -1.3)); W.poster.rotation.y = -Math.PI / 2; W.sets[k].add(W.poster);
    // the breakaway back wall (the window over the sink) and the yard behind it
    const bwm = new THREE.MeshStandardMaterial({ color: '#f3d9b8', roughness: 0.8 });
    W.wall = MW.breakWall(5.2, 2.6, 13, 8, 0.15, bwm, (x, y) => x > -1.6 && x < -0.4 && y > 1.2 && y < 2.2); W.sets[k].add(W.wall);
    { const frm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.5 }); for (const [w, h, x, y] of [[1.25, 0.06, -1.0, 2.24], [1.25, 0.06, -1.0, 1.2], [0.06, 1.0, -1.6, 1.72], [0.06, 1.0, -0.4, 1.72]]) W.vap.push(box(k, frm, w, h, 0.18, x, y, BACKZ - 0.075)); }
    W.scorchF = E.scorch(4.2); W.scorchF.rotation.x = -Math.PI / 2; W.scorchF.position.copy(at(k, MWP.x, 0.005, -1.3)); W.sets[k].add(W.scorchF);
    W.rub = MW.rubble(Array.from({ length: 34 }, (_, i) => { const a = hash(i) * 6.28, r = 0.6 + 2.2 * hash(i + 1); return { x: MWP.x + Math.cos(a) * r * 1.2, z: -1.4 - Math.abs(Math.sin(a)) * r * 0.5 - 0.6 * hash(i + 3), r: 0.05 + 0.1 * hash(i + 2) }; })
      .filter((p) => !(Math.abs(p.x - (MWP.x + 0.12)) < 0.5 && p.z > -1.35) && !(Math.abs(p.x - (MWP.x + 1.05)) < 0.5 && p.z > -1.0) && p.z > BACKZ - 0.1),
      [bwm, new THREE.MeshStandardMaterial({ color: '#b8a88e', roughness: 0.9 }), new THREE.MeshStandardMaterial({ color: '#7a7066', roughness: 0.9 })]);
    W.sets[k].add(W.rub);
    // the yard: grass, a fence, the shed, trees, the neighbours' houses
    plane(k, new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 }), 60, 40, 0, -0.01, -22.15, -Math.PI / 2);
    for (let x = -14; x <= 14; x += 4) pfAt('yard-fence-gate-bay-eb6a30', k, x, 0, -10.5);
    pfAt('backyard-garden-shed-38d79f', k, -6.5, 0, -7.5, { ry: 0.4 }); pfAt('oak-tree-50ee7c', k, 6.5, 0, -8.5); pfAt('front-yard-fir-tree-0a278d', k, -9, 0, -6);
    pfAt('two-story-house-40f6dc', k, -6, 0, -20, { ry: 0 }); pfAt('two-story-house-40f6dc', k, 8, 0, -21, { ry: 0.2 });
    // light: a warm key over the worktop (shadows), the window's cool fill, a practical under the canopy
    spot(k, '#fff1e0', [0.6, 2.55, 1.4], [-0.1, 0.9, -1.2], qn('kk', 230), { angle: 0.95 });
    point(k, '#dceaff', [-1.0, 1.8, -1.4], qn('kwin', 8), 6);
    point(k, '#fff0d8', [-1.0, 1.55, -1.5], qn('kcan', 5), 3);
  }
  // ---- the ROOF: the house from the street, the airport radar dish on the roof, a cable down the wall
  { const k = 'roof'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: grassT, roughness: 0.95 }), 80, 80, 0, 0, 0, -Math.PI / 2);
    pfAt('two-story-house-40f6dc', k, 0, 0, 0, { ry: 0 }); const hb = pfBox('two-story-house-40f6dc'); console.warn('house box', hb.min.toArray().map((x) => x.toFixed(2)), hb.max.toArray().map((x) => x.toFixed(2)));
    W.dishM = pfAt('comms-dish-7b129a', k, 0, hb.max.y - qn('dishsink', 0.35), (hb.min.z + hb.max.z) / 2, { s: qn('dishs', 1.6) }); W.dishYaw = 0.6;
    const cable = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([at(k, 0.3, hb.max.y - 0.3, (hb.min.z + hb.max.z) / 2), at(k, hb.max.x - 0.2, hb.max.y - 1.2, hb.max.z - 0.5), at(k, hb.max.x + 0.05, 2.5, hb.max.z - 0.3), at(k, hb.max.x + 0.05, 0.8, hb.max.z - 0.3)]), 30, 0.06 * S, 8);
    const cm = new THREE.Mesh(cable, new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.5 })); cm.castShadow = true; W.sets[k].add(cm);
    for (let x = -16; x <= 16; x += 4) pfAt('wooden-fence-section-d72055', k, x, 0, 9);
    pfAt('oak-tree-50ee7c', k, -10, 0, -4); pfAt('front-yard-fir-tree-0a278d', k, 11, 0, -3);
  }
  // ---- props
  W.bur = prop(MW.burrito(0.26, 0.04)); W.halves = prop(MW.burritoHalves(0.26, 0.04)); W.foil = prop(MW.burrito(0.2, 0.034, { foil: true }));
  W.fork = prop(MW.fork(0.19)); W.knife = prop(MW.knife(0.26));
  W.torches = [prop(MW.blowtorch()), prop(MW.blowtorch())];
  W.board = prop(T7.wrap((m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.025, 0.24), new THREE.MeshStandardMaterial({ color: '#b98a55', roughness: 0.6 })); b.position.y = 0.0125; m.add(b); })); W.board.position.copy(Lk(-0.62, WT, -1.6));
  W.bar = prop(MW.chocBar()); W.mag = prop(MW.magnetron());
  W.mw = prop(MW.microwave());
  W.drips = fx(MW.drips(10));
  // ---- effects
  const vt = K.createVfxTextureAtlas(false);
  W.flames = [fx(E.fireJet(40)), fx(E.fireJet(40))]; W.flames.forEach((f) => f.traverse((o) => { if (o.material?.color) o.material.color.multiply(new THREE.Color(0.7, 0.85, 1.3)); }));
  W.torchL = new THREE.PointLight('#8ab8ff', 0, 3 * S, 1.6); scene.add(W.torchL); W.roomLights.push(W.torchL);
  W.magL = new THREE.PointLight('#ff8a3a', 0, 3 * S, 1.6); scene.add(W.magL); W.roomLights.push(W.magL);
  W.arcL = new THREE.PointLight('#c07aff', 0, 5 * S, 1.6); scene.add(W.arcL); W.roomLights.push(W.arcL);
  W.plateL = new THREE.PointLight('#ff6a2a', 0, 2 * S, 1.6); scene.add(W.plateL); W.roomLights.push(W.plateL);
  W.rings = fx(MW.waveRings(5)); W.puff = fx(E.puffs(260)); W.glints = fx((await import('../engine/unh770.js')).makeGlints(18));
  W.dome = fx(MW.plasmaDome(vt));
  W.arcs = MW.arcs(8); W.arcs.meshes.forEach((m) => scene.add(m));
  W.fxA = installActionFX(ctx);
  // ---- the sky: Ponlai day plates
  W.skies = {};
  { const plates = [], GAIN = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53]; for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: GAIN[i] });
    W.skies.day = skyRing(scene, plates, { gain: 1.0, sea: '#6a9a4a', low: '#8ab4dd', top: '#4a86d2', fadeTop: 0.35 }); }
  ctx.sky.visible = false;
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  heightFog(scene, { colour: '#d6e4ec', density: 0.0002, top: 6, falloff: 0.03, far: 3000 });
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.4, minEx: 0.55, maxEx: 1.25,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.08 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  window.__ep844 = { W, THREE, ctx, T };
  console.warn('extras', extras.join(','), 'villagers', villOK);
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  const ev = { ...T, cuts: Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)])) };
  return expose(ctx, renderAt, 1.0, ev);
}
