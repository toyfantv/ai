// ep867 INV-056 "Middle School Recorder Practice" (video-farm stories/oddtilt-originals/INV-056_middle_school_recorder_practice.md:
// the user's school hook shorts, 2026-12-06), ~28 s, 9:16, narrated by Brady J (tools/ep867/narr.py).
// The band room: three rows of kids on risers all blowing recorders (sour green notes), the band teacher conducting; you (the soft
// trend boy) in the front row wincing. Luffy, behind you, leans in and squeaks one note by your ear: a shockwave blasts you sideways
// through the band-room wall; you burst through a stone wall into a torch-lit dungeon. The hooded executioner swings a spiked mace
// (impact frame): you tumble up a stone spiral staircase (a cutaway tower) and shoot out of a deck hatch onto an offshore oil rig.
// On the deck you shout, recorder up. You jam the recorder into a gas line's open nipple and blow: the gauge spins into the red, a
// glow races down the pipe; back at school the music wing blows off the building (impact frame) and drifts past the Earth in orbit,
// Luffy still squeaking on its roof.
// Sets in metres (S = 3.4 units a metre); only the shot's set is shown. Props in engine/recorder867.js.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=band|dungeon|stair|rig|school|orbit
import * as THREE from 'three';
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
import * as D4 from '../engine/dodge854.js';
import * as R from '../engine/recorder867.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep867';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: 'farm_trend_soft_boy', luffy: 'farm_luffy', teach: 'farm_ms_henderson', exe: 'farm_executioner',
  k1: 'farm_gojo', k2: 'farm_yuji', k3: 'farm_goku', k4: 'farm_trend_kawaii_girl', k5: 'farm_trend_egirl', k6: 'farm_trend_tech_boy' };
const LSC = 1.1;
const VILL = ['bob', 'rosie', 'punchy'];
const G = 9.8;

// ---- light per set: the warm recipe (ep850 flag): a ~3200-3500 K amber key, a cool dim fill, cream whites; vivid and clear (no Ponlai, no haze, no bloom)
const WK = '#ffd29e', WF = '#c6d6ff';
const BASE = { ...DAY, ...P({ top: '#3a78cc', horizon: '#ffc890', haze: '#d6e8f2', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const BANDE = { ...BASE, ...P({ hemiSky: '#c4d2ec', hemiGround: '#6a5040', sunColor: WK }), sunDir: v3(0.5, 0.75, 0.4), sunI: qn('bsun', 0.9), hemiI: 0.46, amb: 0.05, envI: 0.4, bounce: 0.3, exposure: qn('bx', 1.32) };
const DUNE = { ...BASE, ...P({ top: '#0a0806', horizon: '#140e0a', hemiSky: '#9aa6c8', hemiGround: '#4a3626', sunColor: WK }), sunDir: v3(0.3, 0.8, 0.5), sunI: qn('dsun', 0.35), hemiI: 0.55, amb: 0.07, envI: 0.45, bounce: 0.32, exposure: qn('dx', 2.3) };
const RIGE = { ...BASE, ...P({ top: '#1a5ccc', horizon: '#8cc4f4', haze: '#a8d2f4', sunColor: '#ffd6a6', hemiSky: '#c8daf2', hemiGround: '#6a6458' }), sunDir: v3(0.6, 0.62, 0.55), sunI: qn('rsun', 2.4), hemiI: 0.5, amb: 0.05, envI: 0.45, bounce: 0.25, exposure: qn('rx', 0.8) };
const SCHE = { ...RIGE, sunDir: v3(0.55, 0.65, 0.6), exposure: qn('scx', 0.8) };
const ORBE = { ...BASE, ...P({ top: '#020308', horizon: '#060814', haze: '#060814', sunColor: '#ffd6a6', hemiSky: '#7a90c8', hemiGround: '#2a3a6a' }), sunDir: v3(0.7, 0.4, 0.6), sunI: qn('osun', 2.4), hemiI: 0.45, amb: 0.06, envI: 0.4, bounce: 0.2, exposure: qn('ox', 0.8), stars: 1 };
const ENVS = { band: BANDE, dungeon: DUNE, stair: { ...DUNE, exposure: qn('stx', 3.2) }, rig: RIGE, school: SCHE, orbit: ORBE };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { band: [0, 0], dungeon: [400, 0], stair: [800, 0], rig: [1200, 0], school: [1600, 0], orbit: [2000, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lb = (x, y, z) => L('band', x, y, z), Ld = (x, y, z) => L('dungeon', x, y, z), Lst = (x, y, z) => L('stair', x, y, z), Lr = (x, y, z) => L('rig', x, y, z), Lsc = (x, y, z) => L('school', x, y, z), Lo = (x, y, z) => L('orbit', x, y, z);
const RISER = 0.22, ROWZ = [0, -1.1, -2.2], WALLX = 2.6;
const YOU_SEAT = { x: -0.3, row: 0 }, LUF_SEAT = { x: -0.75, row: 1 };
// the other kids: [key, x, row] (nobody to your right in the front row: you fly that way)
const KIDS = [['k1', -1.5, 0], ['k4', -2.6, 0], ['k2', 0.45, 1], ['k5', -1.9, 1], ['k3', -0.2, 2], ['k6', 1.5, 2]];
const VSEATS = [[-1.3, 2], [0.75, 2.0 - 2], [-3.1, 1]];   // bob (row 2), rosie (row 0, right of the aisle? no: x 0.75 row 0 is in your path -> see setup), punchy (row 1)
const TEACH = v3(-2.7, 0, 1.5);
const DWALL = -4.0, DREST = v3(-0.7, 0, 0.25), EXE0 = v3(-0.55, 0, -1.05), ARCH = v3(3.6, 0, 0.0);
const HATCH = v3(0, 0, 0), RLAND = v3(1.7, 0, 1.5);

// ---- helpers (ep855's)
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
// the mouth: the head's box (its own meshes, no hair) - front face, a quarter down
function mouthOf(c) {
  c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.children.forEach((o) => hb.expandByObject(o));
  if (hb.isEmpty()) hb.setFromObject(c.head);
  const q = c.head.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q);
  const cen = hb.getCenter(v3()), sz = hb.getSize(v3()), half = Math.min(sz.x, sz.z) * 0.5;
  return { p: cen.addScaledVector(f, half + 0.01 * S).addScaledVector(up, -sz.y * 0.2), f, up };
}
// a recorder at a player's mouth, pointing down and forward (k: 0 down at the chest, 1 at the mouth); both hands on it
function playRec(c, rec, t, { k = 1, tilt = 0.85, dir = null, hands = true, bob = 0 } = {}) {
  const m = mouthOf(c), d = dir ? dir.clone().normalize() : m.f.clone().multiplyScalar(1 - tilt).addScaledVector(v3(0, -1, 0), tilt).normalize();
  const top = m.p.clone().addScaledVector(m.f, 0.005 * S).add(v3(0, bob * S, 0));
  const lowTop = L2W(c, 0, 1.05, 0.28);
  rec.visible = true; rec.position.copy(lp3(lowTop, top, k)); rec.quaternion.setFromUnitVectors(v3(0, -1, 0), d); rec.updateMatrixWorld(true);
  if (hands) { const a = rec.localToWorld(v3(0, -0.12 * S, 0)), b = rec.localToWorld(v3(0, -0.22 * S, 0)); const sL = W.leftSide;
    reach(c, sL, a.clone().add(v3(0, 0, 0)), v3(0.6 * W.sd(sL), -1, 0)); reach(c, 1 - sL, b, v3(0.6 * W.sd(1 - sL), -1, 0)); }
  return rec.userData.bell.getWorldPosition(v3());
}
const holdRec = (c, rec, side) => { const h = handOf(c, side); rec.visible = true; rec.position.copy(h).add(v3(0, 0.13 * S, 0)); rec.quaternion.identity(); rec.rotateZ(0.2); rec.updateMatrixWorld(true); };

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    thirty: inLine(0, 'thirty'), plastic: inLine(0, 'plastic'), psych: inLine(0, 'psychological'), warfare: inLine(0, 'warfare'),
    kid: inLine(1, 'kid'), squeaks: inLine(1, 'squeaks'), sour: inLine(1, 'sour'), violent: inLine(1, 'violent'), blasts: inLine(1, 'blasts'), wallW: inLine(1, 'wall'), medieval: inLine(1, 'medieval'), dungeon: inLine(1, 'dungeon'),
    executioner: inLine(2, 'executioner'), swings: inLine(2, 'swings'), mace: inLine(2, 'mace'), knocking: inLine(2, 'knocking'), spiral: inLine(2, 'spiral'), straight: inLine(2, 'straight'), offshore: inLine(2, 'offshore'), rig: inLine(2, 'rig'),
    fck: inLine(3, 'f*cking'), solo: inLine(3, 'solo'), buns: inLine(3, 'buns'),
    jam: inLine(4, 'jam'), pressurized: inLine(4, 'pressurized'), pipe: inLine(4, 'pipe'), blow: inLine(4, 'blow'), note: inLine(4, 'note'), det: inLine(4, 'detonating'), music: inLine(4, 'music'), wing: inLine(4, 'wing'), orbit: inLine(4, 'orbit'),
  });
  T.lean = T.kid + 0.1;                   // Luffy leans in
  T.sq = T.squeaks + 0.04;                // the squeak (notes, a small ring)
  T.blast = T.blasts + 0.02;              // the big ring hits you: launched
  T.wallHit = T.blast + 0.24;             // through the band-room wall
  T.burst = T.medieval - 0.1;             // through the dungeon's wall
  T.rest = T.burst + 0.85;                // skidded to a stop
  T.wind = T.swings - 0.3;                // the mace goes up
  T.hitM = T.mace + 0.04;                 // the mace hits you
  T.st0 = Math.max(T.hitM + 0.38, T.knocking + 0.05);   // in the stairwell
  T.pop = T.straight + 0.12;              // out of the hatch
  T.landR = T.pop + 0.75;                 // on the deck
  T.jamIn = T.jam + 0.05;                 // the recorder into the nipple
  T.blowA = T.blow + 0.02;                // the blow
  T.boom = T.det + 0.12;                  // the music wing blows
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const b = Lb, d = Ld, r = Lr;
  add('band', () => 0, 'band', (u) => ({ pos: b(qn('b1x', -0.2) - 0.2 * u, qn('b1y', 1.95) - 0.15 * u, qn('b1z', 5.0) - 1.1 * u), look: b(qn('b1lx', -0.9), qn('b1ly', 1.15), qn('b1lz', -1.0)), fov: qn('b1f', 56) }), poseBand);
  add('luffy', () => T.sq - 0.3, 'band', (u) => ({ pos: b(qn('lfx', -1.15) - 0.1 * u, qn('lfy', 1.05), qn('lfz', 1.9) - 0.15 * u), look: b(qn('lflx', -0.6), qn('lfly', 1.32), qn('lflz', -0.6)), fov: qn('lff', 58) }), poseBand);
  add('squeak2', () => T.violent + 0.3, 'band', (u, t) => { const k = smooth(T.blast - 0.05, T.wallHit, t); return { pos: b(qn('s1x', -0.4) + 1.0 * k, qn('s1y', 1.9), qn('s1z', 3.2) + 0.5 * k), look: b(lerp(-0.4, 1.9, k), 1.2, lerp(-0.4, 0, k)), fov: qn('s1f', 66) + 4 * k }; }, poseBand);
  add('dungeon', () => T.burst - 0.08, 'dungeon', (u, t) => { const k = smooth(T.burst, T.rest, t); return { pos: d(qn('d1x', -2.0) + 1.0 * k, qn('d1y', 1.5), qn('d1z', 5.0)), look: d(lerp(-3.0, -1.0, k), 1.0, 0), fov: qn('d1f', 66) }; }, poseDungeon);
  add('mace', () => T.l2 - 0.04, 'dungeon', (u, t) => { const k = smooth(T.hitM, T.hitM + 0.35, t); return { pos: d(qn('m1x', 0.5) + 0.6 * k, qn('m1y', 1.45), qn('m1z', 5.4)), look: d(qn('m1lx', 0.3) + 1.6 * k, 1.15, 0), fov: qn('m1f', 68) }; }, poseDungeon);
  add('stair', () => T.st0, 'stair', (u, t) => { const p = W.stairAt(t).p, x = p.x / S - ORG.stair[0], y = p.y / S, z = p.z / S; return { pos: Lst(x * 0.5, y + qn('sty', 0.7), qn('stz', 4.3)), look: Lst(x * 0.9, y + 0.1, z * 0.6), fov: qn('stf', 60) }; }, poseStair);
  add('rig', () => T.straight + 0.02, 'rig', (u) => ({ pos: r(qn('r1x', -2.6), qn('r1y', 2.6), qn('r1z', -5.5)), look: r(qn('r1lx', 1.0), qn('r1ly', 1.4), qn('r1lz', 1.4)), fov: qn('r1f', 70) }), poseRig);
  add('angry', () => T.l3 - 0.04, 'rig', (u) => { const p = W.angryAt; return { pos: p.clone().add(M(qn('agx', -0.7) + 0.15 * u, qn('agy', 1.0), qn('agz', 2.7) - 0.25 * u)), look: p.clone().add(M(0.1, 0.7, 0)), fov: qn('agf', 64) }; }, poseRig);
  add('pipe', () => T.l4 - 0.05, 'rig', (u, t) => { const n = W.nip; return { pos: n.clone().add(M(qn('p1x', 1.0) - 0.15 * u, qn('p1y', 0.05), qn('p1z', -1.9) + 0.2 * u)), look: n.clone().add(M(-0.05, 0.0, 0.35)), fov: qn('p1f', 54) }; }, poseRig);
  add('school', () => T.det - 0.12, 'school', (u, t) => ({ pos: Lsc(qn('scx2', 2.0), qn('scy', 3.0), qn('scz', 34)), look: Lsc(qn('sclx', 3.0), 7.0 + 6 * smooth(T.boom, T.boom + 1.2, t), 0), fov: qn('scf', 66) }), poseSchool);
  add('orbit', () => T.wing + 0.3, 'orbit', (u) => ({ pos: Lo(qn('o1x', 8) + 0.6 * u, qn('o1y', 7), qn('o1z', 22) - 1.5 * u), look: Lo(-1, -0.5, -4), fov: qn('o1f', 56) }), poseOrbit);
  Sx.sort((x, y) => x.t0() - y.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- motion (pure in t)
// the band-room blast: from your seat sideways (+x) through the wall
function blastAt(t) {
  const a = Math.max(0, t - T.blast), p0 = W.youSeatC, p1 = Lb(WALLX + 0.3, 1.45, 0.05);
  const u = clamp(a / (T.wallHit - T.blast + 0.03)); const p = lp3(p0, p1, u); p.y += 0.55 * S * Math.sin(Math.PI * u);
  return { p, rot: v3(0.4 + 2 * a, -Math.PI / 2 + 0.3, -1.3 - 6 * a) };
}
// the dungeon: through the wall, a bounce on the flagstones, a skid to the rest point
function burstAt(t) {
  const a = t - T.burst, ph = T.rest - T.burst;
  const p0 = Ld(DWALL - 0.3, 1.3, DREST.z), p1 = Ld(DREST.x - 0.9, 0.34, DREST.z), p2 = Ld(DREST.x, 0.34, DREST.z);
  if (a < 0.3) { const u = a / 0.3; const p = lp3(p0, p1, u); p.y += 0.6 * S * Math.sin(Math.PI * u) * (1 - u); return { p, rot: v3(1.2 + 7 * a, Math.PI / 2, 0.4 * a), fly: true }; }
  const u = clamp((a - 0.3) / (ph - 0.3)); return { p: lp3(p1, p2, 1 - (1 - u) ** 2), rot: v3(Math.PI / 2, Math.PI / 2 + 0.3 * u, 0), fly: false, u };
}
// the mace launch: from where you kneel toward the stair arch
function maceFlyAt(t) { const a = Math.max(0, t - T.hitM), u = clamp(a / 0.4); const p0 = W.kneelC, p1 = Ld(ARCH.x + 0.6, 1.7, ARCH.z); const p = lp3(p0, p1, u); p.y += 0.5 * S * Math.sin(Math.PI * u); return { p, rot: v3(1 + 9 * a, Math.PI / 2, 0.6 * Math.sin(a * 9)) }; }
// the stairwell: round and up the spiral (angle grows, the tread under you), bouncing on the steps, out of the top
function stairAt(t) {
  const st = W.stair.userData, dur = T.straight - T.st0, u = clamp((t - T.st0) / dur);
  const A = 0.25 + Math.pow(u, 0.85) * (W.stairTurns * Math.PI * 2), rho = 1.12;
  const y0 = st.stepY(A) / S === undefined ? 0 : st.stepY(A);
  const bounce = Math.abs(Math.sin(u * Math.PI * 2 * W.stairTurns * 1.5)) * 0.55;
  const top = u > 0.93 ? (u - 0.93) / 0.07 * 1.8 : 0;
  const p = Lst(Math.cos(A) * rho, y0 + 0.45 + bounce + top, Math.sin(A) * rho);
  return { p, A, rot: v3(t * 13, -A, 0.15 * Math.sin(t * 7)) };
}
// the rig: up out of the hatch, a flip, down on the deck (and a short slide)
function popAt(t) {
  const a = t - T.pop, d = T.landR - T.pop;
  if (a < d) { const u = a / d; const p = lp3(Lr(HATCH.x, 0.5, HATCH.z), Lr(RLAND.x, 0.36, RLAND.z), u); p.y += 3.6 * S * 4 * u * (1 - u) * (1 - 0.15 * u); return { p, rot: v3(0.5 + 8 * a, -0.6, 0.3 * Math.sin(a * 5)), air: true }; }
  const b = Math.min(a - d, 0.35); return { p: Lr(RLAND.x + 0.5 * (1 - (1 - b / 0.35) ** 2), 0.34, RLAND.z + 0.2 * b), rot: v3(Math.PI / 2, -0.6, 0), air: false };
}

// ---------------------------------------------------------------- poses
function seatPos(x, row) { return Lb(x, RISER * row, ROWZ[row]); }
function seated(c, x, row, yaw = 0) { stand(c, seatPos(x, row), yaw); sitPose(c, 1, 1); c.root.position.y = Lb(0, RISER * row, 0).y + W.seatRoot(0.455); c.root.updateMatrixWorld(true); }
function poseBand(t) {
  const c = W.you, lf = W.luffy, sh = W.shName;
  // the kids: all playing (heads bob, sour notes), on the squeak they stop and stare
  W.kidsList.forEach(([key, x, row], i) => { const k = W.cast2[key]; seated(k, x, row, 0); const stop = t > T.blast; k.torso.rotation.x = 0.06 + 0.04 * Math.sin(t * 6 + i);
    if (!stop) { W.kRec[i].userData.bellP = playRec(k, W.kRec[i], t, { bob: 0.008 * Math.sin(t * 9 + i) }); } else { playRec(k, W.kRec[i], t, { k: 0.4 }); lookAtP(k, W.youSeatC, 0.6); }
    face(k, stop ? 'shocked' : 'focused', t, i * 0.3); });
  W.wait.forEach((v, i) => { const [x, row] = W.vseat[i]; const sp = seatPos(x, row); v.root.visible = true; v.root.position.copy(sp); v.root.position.y = Lb(0, RISER * row, 0).y + sitAt(v, 0.455 * S); v.root.rotation.y = 0; v.body('sit', t + i * 1.3); v.face({ eyes: t > T.blast ? 'wide' : blinkEyes(t, 3 + i), talk: null });
    v.root.updateMatrixWorld(true); const hp = W.vHead[i](); const rec = W.vRec[i]; rec.visible = true; rec.position.copy(hp).add(M(0, -0.12, 0.17)); rec.quaternion.setFromUnitVectors(v3(0, -1, 0), v3(0, -0.85, 0.5).normalize()); rec.updateMatrixWorld(true); rec.userData.bellP = rec.userData.bell.getWorldPosition(v3()); });
  // the teacher: conducting with a baton (both arms), then frozen with her mouth open
  { const tc = W.teach; stand(tc, Lb(TEACH.x, 0, TEACH.z), yawTo(TEACH, v3(-0.8, 0, -1.2))); const R0 = W.rightSide, L0 = W.leftSide, stop = t > T.blast;
    const bt = stop ? 0 : t * 5.2; reach(tc, R0, L2W(tc, 0.3 * W.sd(R0) + 0.12 * Math.sin(bt), 1.55 + 0.18 * Math.abs(Math.sin(bt)), 0.42), v3(0.5 * W.sd(R0), -1, 0));
    reach(tc, L0, L2W(tc, 0.3 * W.sd(L0), stop ? 1.7 : 1.3 + 0.1 * Math.sin(bt + 1), 0.35), v3(0.5 * W.sd(L0), -1, 0));
    const hb = handOf(tc, R0); W.baton.visible = true; W.baton.position.copy(hb); W.baton.quaternion.setFromUnitVectors(v3(0, 1, 0), L2W(tc, 0.1 * W.sd(R0), 1.9, 1.2).sub(hb).normalize());
    face(tc, stop ? 'shocked' : 'happy', t, 0.7); lookAtP(tc, stop ? W.youSeatC : Lb(-0.6, 1.3, -1.0), 0.6); }
  // Luffy behind you: plays, then leans in to your left ear and squeaks
  { seated(lf, LUF_SEAT.x, LUF_SEAT.row, 0); const ln = smooth(T.lean, T.lean + 0.4, t) * (1 - smooth(T.blast + 0.4, T.blast + 0.9, t));
    lf.torso.rotation.x = 0.06 + 0.5 * ln; lf.root.position.z += 0.18 * S * ln; lf.root.updateMatrixWorld(true);
    const ear = W.you.head.getWorldPosition(v3()).add(M(-0.12, 0.02, 0));
    const m = mouthOf(lf); const dir = lp3(m.f.clone().multiplyScalar(0.15).add(v3(0, -0.85, 0)).normalize(), ear.clone().sub(m.p).normalize(), ln).normalize();
    W.lufBell = playRec(lf, W.lRec, t, { dir }); face(lf, t > T.sq - 0.1 && t < T.blast + 0.6 ? 'grin' : 'focused', t, 0.2, { noBlink: ln > 0.5 }); }
  // you
  if (t < T.blast) { seated(c, YOU_SEAT.x, YOU_SEAT.row, 0);
    const wince = smooth(T.psych - 0.3, T.psych, t), flinch = smooth(T.sq, T.sq + 0.08, t);
    c.torso.rotation.x = 0.04 - 0.1 * flinch; c.root.updateMatrixWorld(true);
    if (wince < 0.05) { playRec(c, W.yRec, t, { bob: 0.006 * Math.sin(t * 9) }); }
    else { const L0 = W.leftSide; reach(c, L0, mouthOf(c).p.clone().add(L2W(c, 0.17 * W.sd(L0), 0, 0).sub(L2W(c, 0, 0, 0))).add(M(0, 0.12, -0.06)), v3(0.5 * W.sd(L0), -1, 0));   // a hand over your left ear
      holdRec(c, W.yRec, 1 - L0); reach(c, 1 - L0, L2W(c, 0.2 * W.sd(1 - L0), 0.95, 0.3), v3(0.5 * W.sd(1 - L0), -1, 0)); holdRec(c, W.yRec, 1 - L0); }
    face(c, t < T.psych - 0.3 ? 'nervous' : t < T.sq ? 'sad' : 'shocked', t, 0.4, { closed: flinch > 0.5 && t < T.sq + 0.25 });
    if (t > T.sq) lookAtP(c, lf.head.getWorldPosition(v3()), 0.4 * flinch); }
  else if (t < T.wallHit + 0.03) { const f = blastAt(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); holdRec(c, W.yRec, W.rightSide); }
  else { c.root.visible = false; W.yRec.visible = false; }
  W.hole.visible = t >= T.wallHit;
  W.ring.set(clamp((t - T.blast + 0.12) / 0.3), 1.2 * S, W.lufBell, W.youSeatC);
  void sh;
}
function poseDungeon(t) {
  const c = W.you, e = W.exe, R0 = W.rightSide, L0 = W.leftSide;
  W.dhole.visible = t >= T.burst;
  // you
  if (t < T.burst) { c.root.visible = false; W.yRec.visible = false; }
  else if (t < T.rest) { const f = burstAt(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, f.fly ? 1 : 0.3); face(c, 'scream', t, 0.4, { noBlink: true }); holdRec(c, W.yRec, R0); }
  else if (t < T.hitM) { // up on your knees, staring up at him, the recorder clutched
    const up = smooth(T.rest + 0.2, T.rest + 0.7, t); stand(c, Ld(DREST.x, 0, DREST.z), Math.PI / 2 - 0.9 * up);
    if (up < 1) { c.root.rotation.x = -1.4 * (1 - up); c.root.position.y += 0.3 * S * (1 - up); }
    sitPose(c, 0.9 * up, 1.4); c.root.position.y -= 0.55 * S * up; c.torso.rotation.x = -0.2 * up; c.root.updateMatrixWorld(true);
    reach(c, R0, L2W(c, 0.18 * W.sd(R0), 1.05, 0.32), v3(0.5 * W.sd(R0), -1, 0)); reach(c, L0, L2W(c, 0.12 * W.sd(L0), 1.0, 0.34), v3(0.5 * W.sd(L0), -1, 0)); holdRec(c, W.yRec, R0);
    face(c, t < T.executioner ? 'nervous' : 'shocked', t, 0.4, { noBlink: t > T.wind }); lookAtP(c, e.head.getWorldPosition(v3()), 0.9);
    c.root.updateMatrixWorld(true); W.kneelC = c.torso.getWorldPosition(v3()); }
  else { const f = maceFlyAt(t); c.root.visible = t < T.hitM + 0.42; if (c.root.visible) { ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); holdRec(c, W.yRec, R0); } else W.yRec.visible = false; }
  // the executioner: mace on the shoulder, steps in, winds up and swings it through you (a rising sweep toward the arch)
  { const yaw = yawTo(EXE0, DREST) ; stand(e, Ld(EXE0.x, 0, EXE0.z), yaw, LSC * 1.22); W.hood.visible = W.hoodOn;
    const hb = headTop(e); if (W.hoodOn) { W.hood.position.copy(hb).add(v3(0, -0.2 * S, 0)); W.hood.quaternion.copy(e.head.getWorldQuaternion(new THREE.Quaternion())); }
    e.root.updateMatrixWorld(true);
    const grip = L2W(e, 0.05 * W.sd(R0), 1.25, 0.35);
    const tgt = W.kneelC ? W.kneelC.clone() : Ld(DREST.x, 0.7, DREST.z);
    const dRest = L2W(e, 0.25 * W.sd(R0), 1.8, -0.35).sub(grip).normalize();           // up over the right shoulder
    const dWind = L2W(e, 0.5 * W.sd(R0), 1.9, -0.6).sub(grip).normalize();
    const dHit = tgt.clone().sub(grip).normalize();
    const dFol = Ld(ARCH.x, 3.0, ARCH.z).sub(grip).normalize();
    const w = smooth(T.wind, T.wind + 0.35, t), s = smooth(T.hitM - 0.14, T.hitM, t), fo = smooth(T.hitM, T.hitM + 0.25, t);
    const q = new THREE.Quaternion(), up = v3(0, 1, 0);
    const qa = new THREE.Quaternion().setFromUnitVectors(up, dRest), qb = new THREE.Quaternion().setFromUnitVectors(up, dWind), qc = new THREE.Quaternion().setFromUnitVectors(up, dHit), qd = new THREE.Quaternion().setFromUnitVectors(up, dFol);
    q.copy(qa).slerp(qb, w); if (s > 0) q.slerp(qc, s); if (fo > 0) q.slerp(qd, fo);
    const mc = W.mace; mc.visible = true; const len = clamp(tgt.distanceTo(grip) / (1.02 * S), 0.8, 1.5);
    mc.scale.setScalar(len); mc.position.copy(grip).add(v3(0, -0.1 * S * len, 0).applyQuaternion(q)); mc.quaternion.copy(q); mc.updateMatrixWorld(true);
    reach(e, R0, mc.localToWorld(v3(0, 0.1, 0)), v3(0.5 * W.sd(R0), -1, -0.3)); reach(e, L0, mc.localToWorld(v3(0, 0.3, 0)), v3(0.5 * W.sd(L0), -1, -0.3));
    e.torso.rotation.y = -0.35 * w * (1 - s) + 0.4 * s; e.torso.rotation.x = 0.1 + 0.15 * s; face(e, 'grin', t, 0.5); lookAtP(e, tgt, 0.6); }
  W.rat.visible = true; { const a = clamp((t - T.burst) / 1.2); W.rat.position.copy(Ld(-2.2 + 3.5 * a * a, 0, -2.4 + 0.6 * a)); W.rat.rotation.y = a > 0 ? Math.PI / 2 : 0.4; }
  W.dungeonFlick(t);
}
function poseStair(t) {
  const c = W.you, f = stairAt(t); const rho = 1.12;
  ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 0.9); face(c, 'scream', t, 0.4, { noBlink: true }); holdRec(c, W.yRec, W.rightSide);
  W.dungeonFlick(t); void rho;
}
function poseRig(t) {
  const c = W.you, R0 = W.rightSide, L0 = W.leftSide;
  W.ocean.set(t); W.flare2.userData.flame.scale.set(1 + 0.08 * Math.sin(t * 21), 1 + 0.15 * Math.sin(t * 15), 1); W.flare.userData.flame.scale.set(1 + 0.08 * Math.sin(t * 23), 1 + 0.15 * Math.sin(t * 17), 1 + 0.08 * Math.sin(t * 19));
  W.hatchLid.rotation.x = -2.1 * easeOut(smooth(T.pop - 0.06, T.pop + 0.12, t));
  const gN = W.gauge.userData.needle; const g0 = -2.1, g1 = 2.2;
  const press = smooth(T.blowA, T.note + 0.1, t); gN.rotation.z = -(lerp(g0, g1, press) + (press > 0.6 ? 0.12 * Math.sin(t * 60) : 0));
  const gl = W.pipe.userData.glow; gl.visible = t > T.blowA && t < T.det + 0.2; if (gl.visible) { gl.position.x = 0.4 + (t - T.blowA) * 9; gl.material.opacity = 0.85 * (1 - smooth(T.det - 0.1, T.det + 0.2, t)); }
  W.pipe.position.copy(W.pipe0).add(v3(press > 0.3 ? Math.sin(t * 70) * 0.006 * S * press : 0, 0, 0));
  if (t < T.l3 - 0.04) {
    if (t < T.pop) { c.root.visible = false; W.yRec.visible = false; }
    else { const f = popAt(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, f.air ? 1 : 0.25); face(c, f.air ? 'scream' : 'shocked', t, 0.4, { noBlink: f.air }); holdRec(c, W.yRec, R0); }
  } else if (t < T.l4 - 0.05) { // the shout: sat up on the deck, recorder held high
    const p = W.angryAt; stand(c, p.clone().setY(Lr(0, 0, 0).y), W.angryYaw); sitPose(c, 1, 0.25); c.root.position.y = Lr(0, 0, 0).y + W.floorSitY; c.torso.rotation.x = -0.15 + 0.12 * Math.sin(t * 9);
    const ang = t < T.e3 + 0.15; const pump = ang ? 0.1 * Math.sin(t * 15) : 0;
    reach(c, R0, L2W(c, 0.28 * W.sd(R0), 1.6 + pump, 0.4), v3(0.5 * W.sd(R0), -1, 0.2)); reach(c, L0, L2W(c, 0.3 * W.sd(L0), 0.8, 0.35), v3(0.5 * W.sd(L0), -1, 0));
    holdRec(c, W.yRec, R0); face(c, ang ? 'fury' : 'angry', t, 0.4, { noBlink: ang }); lookAtP(c, Lr(1.5, 1.7, 5), 0.5);
  } else { // at the pipe: lean in, jam it in, blow
    const jam = smooth(T.jam - 0.05, T.jamIn, t), blow = smooth(T.blowA - 0.08, T.blowA + 0.06, t);
    const back = (1 - jam) * 0.32;
    stand(c, W.pipeStand.clone().add(M(0, 0, back)), Math.PI); c.torso.rotation.x = 0.08 - 0.12 * blow + 0.06 * jam; c.root.updateMatrixWorld(true);
    const m = mouthOf(c); const nip = W.nip.clone();
    const dir = nip.clone().sub(m.p).normalize();
    const rec = W.yRec; rec.visible = true; rec.position.copy(m.p.clone().addScaledVector(dir, 0.005 * S)); rec.quaternion.setFromUnitVectors(v3(0, -1, 0), dir); rec.scale.setScalar(1);
    if (jam > 0.9) { const l = m.p.distanceTo(nip) / (0.3 * S); rec.scale.set(1, clamp(l, 0.85, 1.2), 1); }
    rec.updateMatrixWorld(true);
    const a = rec.localToWorld(v3(0, -0.11, 0)), b = rec.localToWorld(v3(0, -0.2, 0));
    reach(c, L0, a, v3(0.6 * W.sd(L0), -1, 0)); reach(c, R0, b, v3(0.6 * W.sd(R0), -1, 0));
    c.root.scale.set(LSC * (1 + 0.03 * blow), LSC, LSC * (1 + 0.03 * blow));
    face(c, t < T.jam ? 'angry' : t < T.blowA ? 'smug' : 'fury', t, 0.4, { closed: blow > 0.5 && t < T.note + 0.2 });
  }
}
function poseSchool(t) {
  const ck = W.wing.userData.chunk, a = Math.max(0, t - T.boom);
  ck.position.set(0, (2.5 * a + 6 * a * a), 0); ck.rotation.set(0.15 * a, 0.2 * a, -0.25 * a);
  W.wing.visible = true;
  W.lawnKids.forEach((v, i) => { v.root.visible = true; v.body(t > T.boom + 0.15 ? 'shock' : 'idle', t > T.boom + 0.15 ? t - T.boom - 0.15 : t + i, { loop: !(t > T.boom + 0.15) }); v.face({ eyes: t > T.boom ? 'wide' : blinkEyes(t, 7 + i), talk: null }); });
}
function poseOrbit(t) {
  const ck = W.orbitWing; const a = t - T.wing;
  ck.position.copy(Lo(-1.5 + 0.6 * a, -3.5 + 0.3 * a, -4)); ck.rotation.set(0.25 + 0.05 * a, 0.5 + 0.12 * a, -0.18 + 0.04 * a);
  ck.updateMatrixWorld(true);
  const lf = W.luffy; const top = ck.localToWorld(M(1.0, 7.36, 1.5));
  stand(lf, top, 0.4 + 0.12 * a); sitPose(lf, 1, 0.25); lf.root.position.y = top.y + W.floorSitYL; lf.root.updateMatrixWorld(true);
  W.orbitBell = playRec(lf, W.lRec, t, { bob: 0.01 * Math.sin(t * 10) }); face(lf, 'grin', t, 0.2);
  W.floaters.forEach((o, i) => { o.position.copy(Lo(-6 + 12 * hash(i), -1 + 6 * hash(i + 1), -5 + 6 * hash(i + 2))).add(M(0.3 * a * (hash(i + 3) - 0.5), 0.2 * a, 0)); o.rotation.set(a * (0.4 + hash(i)), a * 0.7, i); o.visible = true; });
  W.earthO.rotation.z = 0.02 * t;
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const fl = [], sm = [], dbr = [], dl = [], sp = [], nt = [];
  const set = W.set;
  const sour = ['#9cff3a', '#c8e04a', '#8a6a2a', '#ff7ad1'];
  if (set === 'band') {   // everyone's recorder: notes rising off the bells until the blast; Luffy's squeak: a fat sour note and a ring
    const src = [...W.kRec.map((r) => r.userData.bellP), ...W.vRec.map((r) => r.userData.bellP)];
    src.forEach((p, i) => { if (!p) return; for (let j = 0; j < 4; j++) { const per = 0.9 + 0.4 * hash(i * 7 + j), t0 = t - ((t + hash(i * 3 + j) * per) % per); if (t0 > T.blast) continue;
      nt.push({ t0, pos: p.clone(), vel: M((hash(i + j * 5) - 0.5) * 0.4, 0.55 + 0.3 * hash(j), 0.15), dur: per * 1.4, size: 0.16 * S, col: sour[(i + j) % 4], wob: 0.05 }); } });
    if (W.yRec.userData && t < T.psych - 0.3) for (let j = 0; j < 3; j++) { const per = 1.1, t0 = t - ((t + j * 0.37) % per); nt.push({ t0, pos: W.yRec.userData.bell.getWorldPosition(v3()), vel: M(0.1, 0.5, 0.2), dur: 1.3, size: 0.14 * S, col: '#9cff3a' }); }
    if (W.lufBell) { if (t < T.sq) for (let j = 0; j < 3; j++) { const per = 1.0, t0 = t - ((t + j * 0.33) % per); nt.push({ t0, pos: W.lufBell.clone(), vel: M(0.1, 0.5, 0.15), dur: 1.2, size: 0.15 * S, col: '#c8e04a' }); }
      if (t >= T.sq) { nt.push({ t0: T.sq, pos: W.lufBell.clone(), vel: W.youSeatC.clone().sub(W.lufBell).multiplyScalar(1 / Math.max(0.2, T.blast - T.sq)), dur: T.blast - T.sq, size: 0.32 * S, col: '#9cff3a', wob: 0.02, glyph: '♪' });
        for (let j = 0; j < 12; j++) nt.push({ t0: T.blast + j * 0.01, pos: W.youSeatC.clone(), vel: M((hash(j) - 0.5) * 6, 1 + 3 * hash(j + 1), (hash(j + 2) - 0.5) * 4), dur: 0.9, size: 0.22 * S, col: sour[j % 4] }); } }
    if (t >= T.wallHit) { const p = Lb(WALLX, 1.3, 0.05);   // through the wall: drywall chunks and plaster dust, the studs
      for (let j = 0; j < 40; j++) dbr.push({ t0: T.wallHit, pos: p.clone().add(M(0, (hash(j) - 0.5) * 1.2, (hash(j + 1) - 0.5) * 0.9)), vel: M(-1 - 3 * hash(j + 2), 1 + 2 * hash(j + 3), (hash(j + 4) - 0.5) * 3), dur: 2, size: (0.05 + 0.1 * hash(j + 5)) * S, sx: 1, sy: 0.3, sz: 1, color: j % 3 ? '#efe4cc' : '#8a7a62', spin: 8, floor: Lb(0, 0.02, 0).y });
      for (let j = 0; j < 24; j++) dl.push({ t0: T.wallHit + j * 0.01, pos: p.clone(), vel: M(-0.5 - 1.5 * hash(j), (hash(j + 1) - 0.3) * 1.2, (hash(j + 2) - 0.5) * 1.5), dur: 1.8, size: 0.5 * S, grow: 2, alpha: 0.55, color: '#f2ead8' }); }
  }
  if (set === 'dungeon') {
    if (t >= T.burst) { const p = Ld(DWALL, 1.3, DREST.z);   // stones flying in, dust
      for (let j = 0; j < 50; j++) dbr.push({ t0: T.burst, pos: p.clone().add(M(0.1, (hash(j) - 0.5) * 1.4, (hash(j + 1) - 0.5) * 1.2)), vel: M(2 + 5 * hash(j + 2), 1 + 3 * hash(j + 3), (hash(j + 4) - 0.5) * 3), dur: 2.5, size: (0.08 + 0.12 * hash(j + 5)) * S, color: j % 2 ? '#6e665a' : '#8a8072', spin: 7, floor: Ld(0, 0.05, 0).y });
      for (let j = 0; j < 30; j++) dl.push({ t0: T.burst + j * 0.01, pos: p.clone(), vel: M(1 + 2.5 * hash(j), (hash(j + 1) - 0.2) * 1.5, (hash(j + 2) - 0.5) * 2), dur: 2.0, size: 0.6 * S, grow: 2, alpha: 0.5, color: '#b8aa94' });
      // the skid: dust kicked up along the floor
      for (let j = 0; j < 16; j++) { const tt = T.burst + 0.3 + j * 0.035; if (tt > t) break; dl.push({ t0: tt, pos: burstAt(tt).p.clone().setY(Ld(0, 0.1, 0).y), vel: M(0.3, 0.5, (hash(j) - 0.5)), dur: 1.2, size: 0.35 * S, grow: 1.6, alpha: 0.45, color: '#a89a84' }); } }
    if (t >= T.hitM) { const p = W.kneelC || Ld(DREST.x, 0.7, DREST.z);   // the hit: sparks off the spikes, a puff
      for (let j = 0; j < 40; j++) { const a = hash(j + 3) * 6.283; sp.push({ t0: T.hitM + (j % 6) * 0.01, pos: p, vel: M(2 + Math.cos(a) * 3, 1 + 3 * hash(j + 1), Math.sin(a) * 3), dur: 0.5, size: 0.008 * S, color: '#ffe0a0', streak: 0.03 }); }
      for (let j = 0; j < 12; j++) dl.push({ t0: T.hitM, pos: p.clone(), vel: M(1 + 2 * hash(j), (hash(j + 1) - 0.3) * 2, (hash(j + 2) - 0.5) * 2), dur: 1.0, size: 0.4 * S, grow: 1.8, alpha: 0.5, color: '#c8bca8' }); }
    W.torchFl.forEach((p, i) => { for (let j = 0; j < 4; j++) { const per = 0.45, t0 = t - ((t + (j + i * 0.3) * per / 4) % per); fl.push({ t0, pos: p.clone(), vel: M(0, 0.6, 0), dur: per, size: 0.16 * S, grow: 0.6, gain: 0.9, rot: j + i }); } });
  }
  if (set === 'stair') {
    W.torchSt.forEach((p, i) => { for (let j = 0; j < 4; j++) { const per = 0.45, t0 = t - ((t + (j + i * 0.3) * per / 4) % per); fl.push({ t0, pos: p.clone(), vel: M(0, 0.6, 0), dur: per, size: 0.16 * S, grow: 0.6, gain: 0.9, rot: j + i }); } });
    for (let j = 0; j < 14; j++) { const tt = T.st0 + j * 0.09; if (tt > t) break; dl.push({ t0: tt, pos: stairAt(tt).p.clone().add(M(0, -0.4, 0)), vel: M(0, 0.3, 0), dur: 1.0, size: 0.35 * S, grow: 1.4, alpha: 0.4, color: '#b8aa94' }); }
  }
  if (set === 'rig') {
    if (t > T.pop - 0.05 && t < T.pop + 2) { const p = Lr(HATCH.x, 0.3, HATCH.z); for (let j = 0; j < 22; j++) dl.push({ t0: T.pop + j * 0.01, pos: p.clone(), vel: M((hash(j) - 0.5) * 2, 2 + 2 * hash(j + 1), (hash(j + 2) - 0.5) * 2), dur: 1.4, size: 0.45 * S, grow: 1.8, alpha: 0.45, color: '#d8cfc0' }); }
    if (t > T.landR) { const p = Lr(RLAND.x, 0.1, RLAND.z); for (let j = 0; j < 16; j++) dl.push({ t0: T.landR, pos: p.clone(), vel: M((hash(j) - 0.5) * 2.5, 0.6 + hash(j + 1), (hash(j + 2) - 0.5) * 2.5), dur: 1.0, size: 0.35 * S, grow: 1.6, alpha: 0.4, color: '#d8d2c8' });
      for (let j = 0; j < 20; j++) sp.push({ t0: T.landR, pos: p, vel: M((hash(j + 5) - 0.5) * 5, 1 + 2 * hash(j + 6), (hash(j + 7) - 0.5) * 5), dur: 0.5, size: 0.007 * S, color: '#ffe0a0', streak: 0.03 }); }
    if (t > T.blowA) { const n = W.nip;   // the blow: notes squeezed out round the nipple, a hiss of vapour, the gauge sparks at the redline
      for (let j = 0; j < 8; j++) { const per = 0.35, t0 = t - ((t + j * per / 8) % per); if (t0 < T.blowA) continue; dl.push({ t0, pos: n.clone(), vel: M((hash(j) - 0.5) * 2, 0.5 + hash(j + 1), 0.8), dur: per * 2, size: 0.18 * S, grow: 2, alpha: 0.5, color: '#e8f4ff' }); }
      for (let j = 0; j < 6; j++) nt.push({ t0: T.blowA + j * 0.08, pos: n.clone().add(M(0, 0.1, 0.05)), vel: M((hash(j) - 0.5) * 1.2, 0.9 + 0.4 * hash(j + 1), 0.3), dur: 1.0, size: 0.2 * S, col: '#9cff3a' });
      if (t > T.note) for (let j = 0; j < 24; j++) { const a = hash(j) * 6.283; sp.push({ t0: T.note + (j % 6) * 0.02, pos: W.gaugeP, vel: M(Math.cos(a) * 2, 1 + 2 * hash(j + 1), 1.5 + Math.sin(a)), dur: 0.5, size: 0.006 * S, color: '#ffe0a0', streak: 0.03 }); } }
    // the flare stack's flame and smoke
    { const fp = W.flare.userData.flame.getWorldPosition(v3()); for (let j = 0; j < 6; j++) { const per = 2.4, t0 = t - ((t + j * per / 6) % per); sm.push({ t0, pos: fp.clone().add(M(0, 3, 0)), vel: M(1.2, 2.0, 0.3), dur: per, size: 2.0 * S, grow: 2, alpha: 0.35, color: '#5a5650' }); } }
  }
  if (set === 'school' && t >= T.boom) { const p = Lsc(W.wingX, 4, 0);   // the music wing goes: a fireball, smoke, bricks, glass, then a trail under the rising block
    for (let j = 0; j < 90; j++) { const th = hash(j + 3) * 6.283, ph = hash(j + 4) * 1.4 - 0.2, s2 = 6 + 12 * hash(j + 5); fl.push({ t0: T.boom + hash(j + 6) * 0.1, pos: p.clone().add(M((hash(j) - 0.5) * 8, (hash(j + 1) - 0.3) * 4, (hash(j + 2) - 0.5) * 6)), vel: M(Math.cos(th) * Math.cos(ph) * s2, Math.abs(Math.sin(ph)) * s2 + 2, Math.sin(th) * Math.cos(ph) * s2 * 0.6), dur: 0.9 + 0.6 * hash(j + 7), size: (2.2 + 2.2 * hash(j + 8)) * S, grow: 1.2, rot: j, gain: 1 }); }
    for (let j = 0; j < 40; j++) { const th = hash(j + 13) * 6.283; sm.push({ t0: T.boom + 0.15 + hash(j) * 0.4, pos: p.clone().add(M(Math.cos(th) * 5, 1 + 4 * hash(j + 1), Math.sin(th) * 4)), vel: M(Math.cos(th) * 2, 2 + 2 * hash(j + 2), Math.sin(th) * 1.5), dur: 3.5, size: (3 + 3 * hash(j + 3)) * S, grow: 1.6, alpha: 0.65, color: j % 3 ? '#2e2e33' : '#4a4a50' }); }
    for (let j = 0; j < 120; j++) dbr.push({ t0: T.boom, pos: p.clone().add(M((hash(j) - 0.5) * 10, (hash(j + 1)) * 6, (hash(j + 2) - 0.5) * 7)), vel: M((hash(j + 3) - 0.5) * 22, 6 + 14 * hash(j + 4), (hash(j + 5) - 0.2) * 14), dur: 3.5, size: (0.15 + 0.3 * hash(j + 6)) * S, color: j % 4 === 0 ? '#bfe6ff' : j % 3 ? '#b8653e' : '#e8e2d4', spin: 8, floor: Lsc(0, 0.05, 0).y });
    const ck = W.wing.userData.chunk; for (let j = 0; j < 30; j++) { const t0 = T.boom + 0.2 + j * 0.05; if (t0 > t) break; const a = t0 - T.boom; const cp = Lsc(W.wingX, 2.5 * a + 6 * a * a, 0); fl.push({ t0, pos: cp.clone(), vel: M(0, -4, 0), dur: 0.5, size: 2.0 * S, grow: 0.6, gain: 0.9, rot: j }); sm.push({ t0, pos: cp.clone(), vel: M(0, -1, 0), dur: 2.5, size: 2.4 * S, grow: 1.5, alpha: 0.55, color: '#5a5650' }); }
    void ck; }
  if (set === 'orbit' && W.orbitBell) {   // the squeak goes on in space
    for (let j = 0; j < 3; j++) { const per = 0.9, t0 = t - ((t + j * 0.3) % per); nt.push({ t0, pos: W.orbitBell.clone(), vel: M(0.3, 0.6, 0.4), dur: 1.4, size: 0.4 * S, col: sour[j], wob: 0.06 }); } }
  W.fire.set(t, fl); W.smoke.set(t, sm); W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp); W.notes.set(t, nt);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  applyEnv(ctx, { ...(ENVS[W.set] || BASE) }); ctx.sky.visible = true; ctx.sky.mesh.visible = !['band', 'dungeon', 'stair'].includes(W.set);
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
  const ex = (a, k, d = 5) => (t > a ? k * Math.exp(-(t - a) * d) : 0);
  let shake = 0;
  if (W.shName === 'squeak2') shake = ex(T.blast, 0.7) + ex(T.wallHit, 0.8);
  if (W.shName === 'dungeon') shake = ex(T.burst, 1.0);
  if (W.shName === 'mace') shake = ex(T.hitM, 1.0);
  if (W.shName === 'stair') shake = 0.15;
  if (W.shName === 'rig') shake = ex(T.pop, 0.4) + ex(T.landR, 0.5, 7);
  if (W.shName === 'pipe') shake = 0.3 * smooth(T.blowA, T.note, t);
  if (W.shName === 'school') shake = ex(T.boom, 1.3, 2.5);
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // pink / cyan rims behind the subject
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, Math.min(12 * S, sh.pos.distanceTo(sh.look)));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    const rk = { band: 1.0, dungeon: 0.5, stair: 0.7, rig: 0.4, school: 0.3, orbit: 0.15 }[W.set] ?? 1; W.rimP.intensity = qn('rimp', 1.4) * rk; W.rimC.intensity = qn('rimc', 1.4) * rk; W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  const imp = (a, n = 2) => t >= a && t < a + n / 60;
  if (W.shName === 'luffy' && t > T.sq) afx = { focus: 0.55, cx: 0.5, cy: 0.42 };
  if (W.shName === 'band' && t > T.psych - 0.2) afx = { focus: 0.35, cx: 0.45, cy: 0.5 };
  if (W.shName === 'squeak2') { if (imp(T.blast, 2)) afx = { impact: 1, cx: 0.4, cy: 0.5 }; else if (imp(T.blast + 2 / 60, 1)) afx = { impact: 2, cx: 0.4, cy: 0.5 }; else if (t > T.blast) afx = { streak: 0.6 * Math.exp(-(t - T.blast) * 1.5), angle: 0 }; else if (t > T.sq) afx = { focus: 0.5, cx: 0.45, cy: 0.45 };
    shock(T.blast + 0.02, W.youSeatC, 0.07, 0.5); shock(T.wallHit + 0.02, Lb(WALLX, 1.3, 0), 0.04, 0.4); }
  if (W.shName === 'dungeon') { if (t < T.burst + 0.3) afx = { streak: 0.6, angle: 0 }; shock(T.burst + 0.02, Ld(DWALL, 1.3, DREST.z), 0.05, 0.5); }
  if (W.shName === 'mace') { if (imp(T.hitM, 2)) afx = { impact: 1, cx: 0.4, cy: 0.5 }; else if (imp(T.hitM + 2 / 60, 1)) afx = { impact: 2, cx: 0.4, cy: 0.5 }; else if (t > T.hitM) afx = { streak: 0.6, angle: 0.3 }; else if (t > T.wind) afx = { focus: 0.45, cx: 0.45, cy: 0.45 };
    if (W.kneelC) shock(T.hitM + 0.02, W.kneelC, 0.07, 0.5); }
  if (W.shName === 'stair') afx = { streak: 0.45, angle: 1.5 };
  if (W.shName === 'rig' && t < T.pop + 0.6 && t > T.pop - 0.1) afx = { streak: 0.5, angle: 1.5 };
  if (W.shName === 'angry') afx = { focus: t > T.fck - 0.1 ? 0.5 : 0.2, cx: 0.5, cy: 0.45 };
  if (W.shName === 'pipe' && t > T.blowA) afx = { focus: 0.4 + 0.3 * smooth(T.blowA, T.note, t), cx: 0.45, cy: 0.5 };
  if (W.shName === 'school') { if (imp(T.boom, 2)) afx = { impact: 1, cx: 0.55, cy: 0.5 }; else if (imp(T.boom + 2 / 60, 1)) afx = { impact: 2, cx: 0.55, cy: 0.5 }; else if (t > T.boom) afx = { focus: 0.6 * Math.exp(-(t - T.boom) * 1.5), cx: 0.55, cy: 0.5 };
    shock(T.boom + 0.05, Lsc(W.wingX, 4, 0), 0.08, 0.7); flash = t >= T.boom + 3 / 60 && t < T.boom + 0.12 ? 0.5 : 0; }
  if (W.shName === 'orbit') afx = {};
  W.boomL.intensity = W.set === 'school' && t > T.boom ? qn('boomL', 60) * Math.exp(-(t - T.boom) * 1.2) : 0; W.boomL.position.copy(Lsc(W.wingX, 6, 4));
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#fff2e0', shadowSpan: { band: 12, dungeon: 14, stair: 14, rig: 30, school: 60, orbit: 40 }[W.set], captionsOff: T.end - 0.05 });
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
  const PFS = ['orchestral-music-stand-5c1eee', 'upright-piano-c0b0ef', 'snare-drum-601c48', 'concert-bass-drum-88ee8e', 'dungeon-wall-module-a537b3', 'wall-torch-sconce-6ddb52', 'dungeon-rat-cbb03c', 'anchor-chain-run-d58343',
    'gauge-and-valve-panel-f2164c', 'pipe-run-280a0d', 'pipe-junction-5b146a', 'fuel-tank-3a0111', 'horizontal-tank-6e9b8b', 'oil-drum-386c30', 'helicopter-9d1986', 'lifebuoy-on-a-post-57421b', 'fuel-depot-e57cdc', 'public-school-19ade5', 'broadleaf-oak-997c22'];
  await loadPF(PFS);
  await loadVillagers(VILL);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#f0c8a0');
  U.skinGlow = 0.1;
  W.luffy = mk(AV.luffy, false); W.teach = mk(AV.teach, true, '#f2cfae'); W.exe = mk(AV.exe, false);
  W.cast2 = {}; for (const k of ['k1', 'k2', 'k3']) W.cast2[k] = mk(AV[k], false); for (const k of ['k4', 'k5', 'k6']) W.cast2[k] = mk(AV[k], true, k === 'k6' ? '#e8b890' : '#f2cfae');
  W.cast = [W.you, W.luffy, W.teach, W.exe, ...Object.values(W.cast2)];
  for (const c of W.cast) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  W.kidsList = KIDS;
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
  const sign = (k, txt, sub, w, h, x, y, z, ry = 0, bg = '#1d4f9a') => { const tx = T7.canvasTex(512, 256, (c, W2, H2) => { c.fillStyle = bg; c.fillRect(0, 0, W2, H2); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 92px ITTInter, Arial'; c.fillText(txt, W2 / 2, 120); c.font = '700 42px ITTInter, Arial'; c.fillText(sub, W2 / 2, 200); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 })); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; W.sets[k].add(p); return p; };
  // ---- the BAND ROOM: x -6..2.6, z -3.4..3.5, risers for rows 2 and 3, the right wall the one you go through
  { const k = 'band'; setG(k);
    const fl = tex(256, 256, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#c89a64' : '#bd8e58'; c.fillRect(0, i * 32, w, 32); c.fillStyle = 'rgba(60,30,10,0.18)'; c.fillRect(0, i * 32 + 30, w, 2); } }, [5, 6]);
    plane(k, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.45 }), 8.6, 7, -1.7, 0, 0);
    const wm = new THREE.MeshStandardMaterial({ color: '#efe2c8', roughness: 0.9 }), stripe = new THREE.MeshStandardMaterial({ color: '#d84a5a', roughness: 0.8 });
    box(k, wm, 8.6, 3.0, 0.1, -1.7, 1.5, -3.45); box(k, wm, 0.1, 3.0, 7, -6.0, 1.5, 0); box(k, wm, 0.12, 3.0, 7, WALLX + 0.06, 1.5, 0);
    box(k, new THREE.MeshStandardMaterial({ color: '#e8dcc6', roughness: 0.9 }), 8.6, 0.1, 7, -1.7, 3.05, 0);
    box(k, stripe, 8.6, 0.14, 0.02, -1.7, 1.0, -3.39); box(k, stripe, 0.02, 0.14, 7, WALLX, 1.0, 0); box(k, stripe, 0.02, 0.14, 7, -5.94, 1.0, 0);
    const rm = new THREE.MeshStandardMaterial({ color: '#8a5a3a', roughness: 0.6 });
    box(k, rm, 8.5, RISER, 2.4, -1.75, RISER / 2, -2.25); box(k, rm, 8.5, RISER, 1.25, -1.75, RISER * 1.5, -2.75);
    // the hole you leave in the right wall (inside face)
    W.hole = D4.holeDecal(1.5, 1.7); W.hole.position.copy(at(k, WALLX - 0.005, 1.25, 0.05)); W.hole.rotation.y = -Math.PI / 2; W.sets[k].add(W.hole); W.hole.visible = false;
    // chalkboard with Hot Cross Buns
    { const tx = T7.canvasTex(1024, 384, (c, w, h) => { c.fillStyle = '#1f3a2c'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(40, 120 + i * 26); c.lineTo(w - 40, 120 + i * 26); c.stroke(); }
        c.fillStyle = '#fff'; c.font = '900 60px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('HOT CROSS BUNS', w / 2, 80); c.font = '900 70px "Segoe UI Symbol", Arial';
        ['♩', '♩', '𝅗', '♩', '♩', '𝅗', '♫', '♫', '♩', '♩'].forEach((g2, i) => c.fillText(g2, 110 + i * 85, 210 - (i % 3) * 22)); c.font = '700 40px ITTInter, Arial'; c.fillText('B  A  G     B  A  G     GGGG AAAA  B A G', w / 2, 330); });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(3.6 * S, 1.35 * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8 })); p.position.copy(at(k, -1.6, 1.85, -3.39)); W.sets[k].add(p); }
    sign(k, 'BAND', 'practice makes... noise', 1.1, 0.55, 1.4, 2.5, -3.39);
    pfAt('upright-piano-c0b0ef', k, -4.8, 0, -2.9, { ry: 0 }); pfAt('concert-bass-drum-88ee8e', k, 1.9, RISER * 2, -3.0, { ry: -0.4 }); pfAt('snare-drum-601c48', k, 1.2, RISER * 2, -3.05, { ry: 0 });
    // chairs + stands: everyone's seat (incl. empty ones), the stands in front of row 1 and 2
    const seats = [[YOU_SEAT.x, 0], [LUF_SEAT.x, 1], ...KIDS.map(([, x, r]) => [x, r]), [-1.3, 2], [-3.1, 1], [-3.8, 0], [-3.4, 2], [-4.5, 1]];
    seats.forEach(([x, r]) => { const ch = B.chair(); ch.position.copy(at(k, x, RISER * r, ROWZ[r])); ch.rotation.y = Math.PI; W.sets[k].add(ch);
      if (r < 2) pfAt('orchestral-music-stand-5c1eee', k, x + 0.05, RISER * r, ROWZ[r] + 0.62, { ry: Math.PI, s: 0.8 }); });
    // posters
    [['#ff7ad1', 'PRACTICE 30 MIN'], ['#3cb6c8', 'BREATHE!']].forEach(([bg, txt], i) => sign(k, txt, '♪ ♫ ♪', 1.1, 0.75, -5.94, 1.9, -1.6 + i * 2.0, Math.PI / 2, bg));
    spot(k, WK, [1.6, 3.6, 5.2], [-0.9, 0.7, -1.0], qn('bkey', 260), { angle: 0.75 });
    point(k, WF, [-1.0, 2.3, 1.5], qn('bfill', 3), 8);
    point(k, WK, [-1.5, 2.3, -2.9], qn('bback', 4), 6);
  }
  // ---- the DUNGEON: flagstones, stone walls (Polyfork modules on the back wall), torches, chains, the hole you come through (west), the stair arch (east)
  { const k = 'dungeon'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: R.flagTex([5, 4]), roughness: 0.85 }), 10, 8, 0, 0, 0);
    const sm = new THREE.MeshStandardMaterial({ map: R.stoneTex([4, 2]), roughness: 0.9 });
    box(k, sm, 0.5, 3.6, 8, DWALL - 0.25, 1.8, 0); box(k, new THREE.MeshStandardMaterial({ map: R.stoneTex([4, 2]), roughness: 0.9 }), 0.5, 3.6, 8, ARCH.x + 0.25, 1.8, 0);
    box(k, sm, 10, 0.4, 8, 0, 3.8, 0);
    for (let i = 0; i < 4; i++) pfAt('dungeon-wall-module-a537b3', k, -3 + i * 2, 0, -3.0, { ry: 0, s: 1.2 });
    box(k, sm, 10, 3.6, 0.4, 0, 1.8, -3.5);
    W.dhole = R.brickHole(1.6, 1.9); W.dhole.position.copy(at(k, DWALL + 0.005, 1.25, DREST.z)); W.dhole.rotation.y = Math.PI / 2; W.sets[k].add(W.dhole);
    // the stair arch in the east wall: a dark opening and the first steps going up and round
    { const ar = new THREE.Mesh(new THREE.PlaneGeometry(1.5 * S, 2.4 * S), new THREE.MeshStandardMaterial({ color: '#0a0806', roughness: 1 })); ar.position.copy(at(k, ARCH.x - 0.005, 1.2, ARCH.z)); ar.rotation.y = -Math.PI / 2; W.sets[k].add(ar);
      const st = new THREE.MeshStandardMaterial({ color: '#8a8072', roughness: 0.9 }); for (let i = 0; i < 4; i++) box(k, st, 0.35, 0.19 * (i + 1), 1.3, ARCH.x - 0.12 - 0.0 + i * 0.0, 0.095 * (i + 1), ARCH.z - 0.5 + i * 0.32).visible = i < 1;
      const top = new THREE.Mesh(new THREE.TorusGeometry(0.75 * S, 0.13 * S, 8, 24, Math.PI), new THREE.MeshStandardMaterial({ color: '#7a7060', roughness: 0.9 })); top.position.copy(at(k, ARCH.x - 0.05, 2.4, ARCH.z)); top.rotation.y = Math.PI / 2; W.sets[k].add(top); }
    // torches, chains, a rat
    W.torchFl = [];
    [[-2.6, -3.15], [1.4, -3.15]].forEach(([x, z]) => { pfAt('wall-torch-sconce-6ddb52', k, x, 1.75, z, { ry: 0, s: 1.4 }); W.torchFl.push(at(k, x, 2.55, z + 0.15)); point(k, '#ffb060', [x, 2.4, z + 0.6], qn('dtorch', 14), 9); });
    [ARCH.x - 0.3].forEach((x) => { pfAt('wall-torch-sconce-6ddb52', k, x, 1.75, 1.6, { ry: -Math.PI / 2, s: 1.4 }); W.torchFl.push(at(k, x - 0.15, 2.55, 1.6)); point(k, '#ffb060', [x - 0.6, 2.4, 1.6], qn('dtorch', 14), 9); });
    for (const [x, z] of [[-1.2, -3.2], [0.4, -3.2]]) { const ch = pfAt('anchor-chain-run-d58343', k, x, 2.6, z, { rz: Math.PI / 2, s: 0.35 }); ch.rotation.set(0, 0, Math.PI / 2); }
    W.rat = prop(pf('dungeon-rat-cbb03c', { s: 1 }));
    spot(k, WK, [1.2, 3.5, 3.6], [-0.6, 0.6, -0.3], qn('dkey', 120), { angle: 1.0, dist: 20 });
    point(k, WF, [0, 3.4, 2.5], qn('dfill', 5), 10);
    W.dungeonFlick = (t) => { W.lightsBy.dungeon.forEach(([l, i], j) => { if (l.isPointLight && l.color.getHex() === 0xffb060) l.intensity = (W.set === 'dungeon' ? i : 0) * (0.85 + 0.15 * Math.sin(t * 13 + j * 2) * Math.sin(t * 7.3 + j)); }); };
  }
  for (const k of ['dungeon']) { const en = new THREE.Mesh(new THREE.BoxGeometry(60 * S, 40 * S, 60 * S), new THREE.MeshBasicMaterial({ color: '#0a0806', side: THREE.BackSide })); en.position.copy(at(k, 0, 10, 0)); W.sets[k].add(en); }
  // ---- the STAIRWELL: a cutaway spiral tower, torches on the wall, daylight at the top
  { const k = 'stair'; setG(k);
    W.stair = R.spiral({ R: 1.9, r: 0.32, rise: 0.19, steps: 18, turns: 3.2 }); W.stair.position.copy(at(k, 0, 0, 0)); W.sets[k].add(W.stair);
    W.stairTurns = 2.9;
    { const en = new THREE.Mesh(new THREE.BoxGeometry(60 * S, 60 * S, 60 * S), new THREE.MeshBasicMaterial({ color: '#0a0806', side: THREE.BackSide })); en.position.copy(at(k, 0, 10, 0)); W.sets[k].add(en); }
    const top = W.stair.userData.top;
    const sm = new THREE.MeshStandardMaterial({ map: R.stoneTex([2, 2]), roughness: 0.9 });
    // the ceiling slab at the top with the hatch opening (sky beyond) and the dungeon floor around the base
    for (const [w, d, x, z] of [[4.8, 1.8, 0, -1.5], [1.2, 1.8, -1.8, 0.9], [1.2, 1.8, 1.8, 0.9]]) box(k, sm, w, 0.4, d, x, top + 2.2, z);
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.4 * S, 1.2 * S), new THREE.MeshBasicMaterial({ color: '#cfe8ff', toneMapped: false })); sky.rotation.x = Math.PI / 2; sky.position.copy(at(k, 0.6, top + 2.45, 0.9)); W.sets[k].add(sky);
    W.torchSt = [];
    for (let i = 0; i < 5; i++) { const a = Math.PI * (1.15 + 0.35 * (i % 3)), y = 1.6 + i * 2.1; const x = Math.cos(a) * 1.82, z = Math.sin(a) * 1.82; if (z > 0) continue;
      const tm = pf('wall-torch-sconce-6ddb52', { s: 1.2 }); tm.position.copy(at(k, x, y, z)); tm.rotation.y = Math.atan2(-x, -z); W.sets[k].add(tm); W.torchSt.push(at(k, x * 0.92, y + 0.65, z * 0.92)); point(k, '#ffb060', [x * 0.8, y + 0.6, z * 0.8], qn('sttorch', 10), 7); }
    spot(k, WK, [2.5, top + 4, 5], [0, top * 0.5, 0], qn('stkey', 160), { angle: 0.9, dist: 40 });
    point(k, WF, [0, top * 0.5, 4], qn('stfill', 6), 16);
    point(k, '#e8f2ff', [0.6, top + 1.6, 0.9], qn('stsky', 20), 8);
  }
  // ---- the OIL RIG: a steel deck over the sea, the derrick, the flare stack, tanks, the helipad, the gas line with the gauge
  { const k = 'rig'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: R.deckTex([8, 8]), roughness: 0.55, metalness: 0.4 }), 30, 26, 2, 0, -3);
    const yl = new THREE.MeshStandardMaterial({ color: '#f2c21a', roughness: 0.5, metalness: 0.3 });
    for (const [w, d, x, z] of [[30, 0.08, 2, 9.9], [0.08, 26, -13, -3], [0.08, 26, 17, -3]]) { box(k, yl, w, 0.06, d, x, 1.05, z); for (let i = 0; i < (w > 1 ? w : d); i += 2) box(k, yl, 0.06, 1.05, 0.06, w > 1 ? x - w / 2 + i : x, 0.52, w > 1 ? z : z - d / 2 + i); }
    box(k, new THREE.MeshStandardMaterial({ color: '#4a525c', roughness: 0.6, metalness: 0.5 }), 30, 1.5, 26, 2, -0.76, -3);
    for (const [x, z] of [[-11, 8], [15, 8], [-11, -14], [15, -14]]) { const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.0 * S, 1.2 * S, 30 * S, 16), new THREE.MeshStandardMaterial({ color: '#e8b21a', roughness: 0.5, metalness: 0.4 })); leg.position.copy(at(k, x, -15, z)); W.sets[k].add(leg); }
    W.ocean = D4.ocean(700, 140); W.ocean.position.copy(at(k, 0, -22, 0)); W.sets[k].add(W.ocean);
    const dr = R.derrick(22); dr.position.copy(at(k, -7, 0, -9)); W.sets[k].add(dr);
    W.flare = R.flareStack(16); W.flare.position.copy(at(k, 12, 0, -11)); W.sets[k].add(W.flare);
    { const f2 = R.flareStack(13); f2.position.copy(at(k, 9, 0, 8.6)); W.sets[k].add(f2); W.flare2 = f2; const d2 = R.derrick(18); d2.position.copy(at(k, -8, 0, 6.5)); W.sets[k].add(d2); }
    pfAt('fuel-tank-3a0111', k, 9, 0, 3, { ry: 0.4 }); pfAt('horizontal-tank-6e9b8b', k, -9, 0, 2.5, { ry: Math.PI / 2 }); pfAt('fuel-depot-e57cdc', k, 6, 0, -7, { ry: 0 });
    [[4.5, 4.2], [5.1, 4.6], [-4.5, 5.0]].forEach(([x, z], i) => pfAt('oil-drum-386c30', k, x, 0, z, { ry: i }));
    pfAt('lifebuoy-on-a-post-57421b', k, -3.2, 0, 8.6, { ry: 0 });
    pfAt('helicopter-9d1986', k, -8, 0, -2, { ry: 0.6 });
    { const hp = new THREE.Mesh(new THREE.RingGeometry(3.2 * S, 3.5 * S, 48), new THREE.MeshBasicMaterial({ color: '#ffffff' })); hp.rotation.x = -Math.PI / 2; hp.position.copy(at(k, -8, 0.01, -2)); W.sets[k].add(hp); }
    W.hatch = R.hatch(); W.hatch.position.copy(at(k, HATCH.x, 0, HATCH.z)); W.hatch.rotation.y = Math.PI / 2; W.sets[k].add(W.hatch); W.hatchLid = W.hatch.userData.lid;
    W.pipe = R.gasPipe(14); W.sets[k].add(W.pipe);
    W.gauge = R.gauge(); W.pipe.add(W.gauge); W.gauge.position.set(0.0, 1.3 * S, 0.0); W.gauge.scale.setScalar(1.3); W.gauge.rotation.y = 2.7;
    { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * S, 0.04 * S, 0.5 * S, 10), new THREE.MeshStandardMaterial({ color: '#c8ccd2', metalness: 0.8, roughness: 0.3 })); st.position.set(0, 1.03 * S, -0.05 * S); W.pipe.add(st); }
    pfAt('pipe-junction-5b146a', k, 12, 0, -2.6, { ry: 0 }); pfAt('gauge-and-valve-panel-f2164c', k, 7.5, 0.4, -2.0, { ry: 0 });
    spot(k, '#ffd6a6', [10, 16, 14], [1, 0, 0], qn('rkey', 90), { angle: 0.85, dist: 60 });
  }
  // ---- the SCHOOL: the Polyfork school, the music wing on its right, lawn, oaks, a few kids on the lawn
  { const k = 'school'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: tex(128, 128, (c, w, h) => { c.fillStyle = '#5aa83a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { c.fillStyle = i % 2 ? 'rgba(30,80,20,0.25)' : 'rgba(150,220,90,0.2)'; c.fillRect(hash(i) * w, hash(i + 1) * h, 2, 3); } }, [60, 60]), roughness: 0.9 }), 400, 400, 0, 0, 0);
    plane(k, new THREE.MeshStandardMaterial({ color: '#8a8a88', roughness: 0.9 }), 120, 8, 0, 0.01, 22);
    const sc = pfAt('public-school-19ade5', k, -6, 0, -2, { ry: 0, s: 1.0 }); const sb = new THREE.Box3().setFromObject(sc);
    W.wingX = (sb.max.x / S - ORG.school[0]) + 6.2; console.warn('school box ' + JSON.stringify([sb.min.x / S - ORG.school[0], sb.max.x / S - ORG.school[0], sb.max.y / S, sb.min.z / S, sb.max.z / S].map((x) => +x.toFixed(1))));
    W.wing = R.wingBlock(12, 9, 7); W.wing.position.copy(at(k, W.wingX, 0, -1)); W.sets[k].add(W.wing);
    for (const [x, z] of [[-24, 6], [22, 8], [-30, -10], [30, -6]]) pfAt('broadleaf-oak-997c22', k, x, 0, z, { ry: x, s: 1.3 });
    spot(k, '#ffd6a6', [30, 50, 50], [0, 0, 0], qn('sckey', 60), { angle: 0.7, dist: 140 });
  }
  W.lawnKids = [];
  // ---- ORBIT: the Earth below, stars, the music wing drifting with Luffy on its roof, chairs and stands floating
  { const k = 'orbit'; setG(k);
    W.earthO = D4.earth(1); W.earthO.scale.setScalar(160 * S); W.earthO.position.copy(at(k, 30, -230, -200)); W.earthO.rotation.x = Math.PI / 2; W.sets[k].add(W.earthO);
    { const n = 2500, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u2 = hash(i + 1), v2 = hash(i + 2) * 0.9 + 0.05, th = u2 * 6.283, ph = Math.acos(1 - v2); const Rr = 2000; pos[i * 3] = Math.sin(ph) * Math.cos(th) * Rr; pos[i * 3 + 1] = Math.cos(ph) * Rr; pos[i * 3 + 2] = Math.sin(ph) * Math.sin(th) * Rr; }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const pts2 = new THREE.Points(gg, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, toneMapped: false, fog: false })); pts2.position.copy(at(k, 0, 0, 0)); W.sets[k].add(pts2); }
    W.orbitWing = R.wingBlock(12, 9, 7); W.sets[k].add(W.orbitWing);
    W.floaters = []; for (let i = 0; i < 6; i++) { const o = i % 2 ? B.chair() : pf('orchestral-music-stand-5c1eee', { s: 1 }); W.sets[k].add(o); W.floaters.push(o); }
    spot(k, '#ffd6a6', [14, 18, 20], [0, 0, 0], qn('okey', 140), { angle: 0.8, dist: 80 });
  }
  // ---- props
  W.yRec = prop(R.recorder('#cfe8ff')); W.lRec = prop(R.recorder('#ffd23a'));
  const RC = ['#f3ead6', '#ff9ac8', '#9fe0a0', '#ffd23a', '#c8b6ff', '#f3ead6'];
  W.kRec = KIDS.map((_, i) => prop(R.recorder(RC[i % RC.length]))); W.vRec = VILL.map((_, i) => prop(R.recorder(RC[(i + 2) % RC.length])));
  W.baton = prop(T7.wrap((m) => { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.007, 0.38, 8), new THREE.MeshStandardMaterial({ color: '#f4f2ee' })); s.position.y = 0.19; m.add(s); }));
  W.ring = prop(R.ringWave()); W.mace = prop(R.mace()); W.hood = prop(R.hood()); W.hoodOn = qn('hood', 0) > 0;
  W.notes = R.noteSprites(scene, 160);
  W.boomL = new THREE.PointLight('#ff8a2a', 0, 80 * S, 1.6); scene.add(W.boomL);
  // ---- villagers: three players in the band
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * avH }); scene.add(v.root); v.root.visible = false; return v; });
  W.wait = W.vill; W.vseat = [[-1.3, 2], [-3.8, 0], [-3.1, 1]];
  W.vHead = W.vill.map((v) => { let hbn = null; v.model.traverse((o) => { if (!hbn && o.isBone && /head/i.test(o.name) && !/end|top|nub/i.test(o.name)) hbn = o; });
    return () => { v.model.updateMatrixWorld(true); if (hbn) return hbn.getWorldPosition(v3()); const b = new THREE.Box3().setFromObject(v.model); return v3((b.min.x + b.max.x) / 2, b.max.y - (b.max.y - b.min.y) * 0.3, b.max.z); }; });
  // the seated root heights for the jointed cast: sit on a top at h (m) with the thighs level; sat on the floor
  { const c = W.you; rs(c); c.root.scale.setScalar(LSC); c.root.position.set(0, 0, 0); sitPose(c, 1, 1); c.root.updateMatrixWorld(true); const thighBottom = c.legs[0].getWorldPosition(v3()).y - 0.08 * S; W.seatRoot = (h) => h * S - thighBottom;
    rs(c); c.root.scale.setScalar(LSC); sitPose(c, 1, 0.25); c.root.updateMatrixWorld(true); const bb = new THREE.Box3(); c.root.traverse((o) => { if (o.isMesh) bb.expandByObject(o); }); W.floorSitY = -bb.min.y + 0.005 * S;
    const l = W.luffy; rs(l); l.root.scale.setScalar(LSC); sitPose(l, 1, 0.25); l.root.updateMatrixWorld(true); const b2 = new THREE.Box3(); l.root.traverse((o) => { if (o.isMesh) b2.expandByObject(o); }); W.floorSitYL = -b2.min.y + 0.005 * S; }
  // your seat's torso point (the blast's start)
  { const c = W.you; seated(c, YOU_SEAT.x, YOU_SEAT.row, 0); c.root.updateMatrixWorld(true); W.youSeatC = c.torso.getWorldPosition(v3()); }
  // the rig: where you sit to shout, and the pipe placed so its nipple is at your mouth's height, you standing 0.28 m back
  W.angryAt = Lr(RLAND.x + 0.4, 0, RLAND.z + 0.3); W.angryYaw = 0.35;
  { const c = W.you; stand(c, Lr(0, 0, 0), Math.PI); c.root.updateMatrixWorld(true); const m = mouthOf(c), r0 = c.root.position.clone();
    const mo = m.p.clone().sub(r0);   // the mouth from the root (facing -z)
    const nipWant = Lr(2.6, mo.y / S - 0.24, -0.9);   // the nipple in the set
    // the gas pipe group: the nipple sits at (0, 0.88, 0.335) inside it
    W.pipe0 = nipWant.clone().sub(M(0, 0.88, 0.335)); W.pipe.position.copy(W.pipe0); W.pipe.updateMatrixWorld(true);
    W.nip = W.pipe.userData.nipple.getWorldPosition(v3());
    W.pipeStand = W.nip.clone().add(M(0, 0, 0.2)).sub(mo.clone().setY(0)); W.pipeStand.y = Lr(0, 0, 0).y;
    W.gaugeP = W.gauge.getWorldPosition(v3()); }
  // ---- effects
  W.sparks = TB.sparks(scene, 400); W.dust = TB.dustSprites(scene, 300); W.debris = TB.debris(scene, 600);
  W.fire = B.fireSprites(scene, 500); W.smoke = B.smokeSprites(scene, 260);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.stairAt = stairAt;
  W.shots = shots();
  // compile every set up front (no white / half-built frame at a cut)
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; }); W.props.forEach((o) => { o.visible = true; }); W.vill.forEach((v) => { v.root.visible = true; }); W.cast.forEach((c) => { c.root.visible = true; });
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep867 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, x]) => typeof x === 'number').map(([k, x]) => [k, +(+x).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, 1.0, T);
}
