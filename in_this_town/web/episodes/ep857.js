// ep857 INV-057 "The Bathroom Hand Dryer" (video-farm stories/oddtilt-originals/INV-057_bathroom_hand_dryer.md: the user's school
// hook shorts, script 12, 2026-12-06), ~26.5 s, 9:16, narrated by Brady J (tools/ep857/narr.py).
// The school bathroom: you (the rich trend boy) hold your hands under a roaring chrome dryer (Stinky waits behind you, Gojo at
// the sinks); they come out dripping. You press the silver button: a hurricane blast throws you down the aisle through four open
// stall doors and out through the end wall, into a Kansas wheat field and a tornado. A flying tractor clips your jaw (impact
// frame) and spins you out of the funnel onto a battleship's deck. Sat on the deck with dripping hands you shout. The crew (Luffy,
// Goku, Gulliver) carry you to the sixteen-inch turret, stuff you into a barrel and fire: you streak down into the principal's
// sedan in the school parking lot (impact frame) and the whole lot goes up, car after car.
// Sets in metres (S = 3.4 units a metre); only the shot's set is shown. Props in engine/dryer857.js.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=bath|kansas|sea|lot
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadVillagers, makeVillager, blinkEyes } from '../engine/acnh.js';
import { loadModel } from '../engine/unh770.js';
import * as T7 from '../engine/toaster769.js';
import * as TB from '../engine/toast847.js';
import * as B from '../engine/bus852.js';
import * as X from '../engine/cart845.js';
import * as D from '../engine/dryer857.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep857';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: 'farm_trend_rich_boy', gojo: 'farm_gojo', luffy: 'farm_luffy', goku: 'farm_goku', prin: 'farm_principal' };
const LSC = 1.1;
const VILL = ['stinky', 'gulliver', 'apollo'];
const G = 9.8;

// ---- light per set: the warm recipe (ep850 flag): a ~3200-3500 K amber key, a cool dim fill, cream whites, vivid and clear
// (no Ponlai, no haze, no bloom); the outdoor sets stay bright daylight with a warm sun
const WK = '#ffd29e', WF = '#c6d6ff';
const BASE = { ...DAY, ...P({ top: '#3a78cc', horizon: '#ffc890', haze: '#d6e8f2', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const BATHE = { ...BASE, ...P({ hemiSky: '#c4d2ec', hemiGround: '#6a5a48', sunColor: WK }), sunDir: v3(0.5, 0.75, 0.4), sunI: qn('bsun', 0.8), hemiI: 0.44, amb: 0.05, envI: 0.4, bounce: 0.3, exposure: qn('bx', 0.8) };
const KANE = { ...BASE, ...P({ top: '#4e6a8c', horizon: '#ffd7a0', haze: '#d8d0b8', sunColor: '#ffcf8e', hemiSky: '#b8c8dc', hemiGround: '#8a7040' }), sunDir: v3(0.7, 0.45, 0.5), sunI: qn('ksun', 2.4), hemiI: 0.5, amb: 0.05, envI: 0.4, bounce: 0.25, exposure: qn('kx', 0.8) };
const SEAE = { ...BASE, ...P({ top: '#2f7fe0', horizon: '#cfe6ff', haze: '#d6e8f2', sunColor: '#ffd8a8', hemiSky: '#c4dcf4', hemiGround: '#506070' }), sunDir: v3(0.55, 0.6, 0.55), sunI: qn('ssun', 2.4), hemiI: 0.5, amb: 0.05, envI: 0.4, bounce: 0.25, exposure: qn('sx', 0.78) };
const LOTE = { ...BASE, ...P({ top: '#3a86e0', horizon: '#ffdcb0', haze: '#d6e8f2', sunColor: '#ffd29a', hemiSky: '#c4d6ee', hemiGround: '#5a5048' }), sunDir: v3(-0.5, 0.55, 0.6), sunI: qn('lsun', 2.4), hemiI: 0.48, amb: 0.05, envI: 0.4, bounce: 0.25, exposure: qn('lx', 0.9) };
const ENVS = { bath: BATHE, kansas: KANE, sea: SEAE, lot: LOTE };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { bath: [0, 0], kansas: [400, 0], sea: [800, 0], lot: [1300, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lb = (x, y, z) => L('bath', x, y, z), Lk = (x, y, z) => L('kansas', x, y, z), Ls = (x, y, z) => L('sea', x, y, z), Ll = (x, y, z) => L('lot', x, y, z);
const ROOM = { x0: -4.5, x1: 4.5, z0: -2, z1: 3, h: 2.9 };
const DRY = { x: -4.5, y: 1.38, z: 0.6 };          // the dryer on the left end wall (facing +x)
const YOU0 = { x: -3.95, z: 0.6 };                // you at the dryer, facing -x
const STALL = { x0: -0.6, w: 1.0, n: 4, zf: -0.5 }; // the stalls' fronts (doors open into the aisle)
const V = 7.5; const CH = 0.24;   // the lot's chain: seconds between car rings
                                    // your speed down the aisle (m/s)
const FUN = v3(0, 0, -22);                         // the tornado's foot (kansas)
const LAND = v3(6.5, D.DECK, 27);                  // where you land on the deck (sea)
const TUR = v3(0, D.DECK, 38);                     // the forward turret (sea)
const CAR0 = v3(0, 0, -8);                         // the principal's sedan (lot)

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
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const ex = (t, a, k, d = 5) => (t > a ? k * Math.exp(-(t - a) * d) : 0);

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    jet: inLine(0, 'jet'), leave: inLine(0, 'leave'), hands: inLine(0, 'hands'), wet: inLine(0, 'wet'),
    silver: inLine(1, 'silver'), button: inLine(1, 'button'), hurricane: inLine(1, 'hurricane'), blastW: inLine(1, 'blast'), slams: inLine(1, 'slams'), four: inLine(1, 'four'), doors: inLine(1, 'doors'), kansas: inLine(1, 'kansas'), tornado: inLine(1, 'tornado'),
    flying: inLine(2, 'flying'), tractor: inLine(2, 'tractor'), jaw: inLine(2, 'jaw'), spinning: inLine(2, 'spinning'), funnel: inLine(2, 'funnel'), navy: inLine(2, 'navy'), battleship: inLine(2, 'battleship'),
    fck: inLine(3, 'f*cking'), paper: inLine(3, 'paper'),
    crew: inLine(4, 'crew'), loads: inLine(4, 'loads'), cannon: inLine(4, 'cannon'), shoots: inLine(4, 'shoots'), principal: inLine(4, "principal's"), sedan: inLine(4, 'sedan'), blowing: inLine(4, 'blowing'), parking: inLine(4, 'parking'),
  });
  T.press = T.button + 0.02;              // the button goes in
  T.spinup = T.hurricane - 0.3;           // the dryer starts to shake and whine
  T.blast = T.blastW + 0.0;               // the hurricane comes out
  T.go = T.blast + 0.3;                   // your feet leave the floor
  T.d1 = T.four - 0.25;                   // the first stall door (then one a metre at V)
  T.dk = [0, 1, 2, 3].map((k) => T.d1 + k / V);
  T.wall = T.d1 + (ROOM.x1 - 0.1 - STALL.x0) / V;   // through the end wall
  T.kIn = T.wall + 0.22;                  // cut: the Kansas field
  T.suck = T.tornado + 0.15;              // the funnel takes you
  T.hit = T.jaw + 0.06;                   // the tractor clips your jaw
  T.sea = T.funnel + 0.5;                 // cut: the battleship
  T.land = T.battleship + 0.2;            // on the deck
  T.sit = T.l3 - 0.3;                     // sat up
  T.carry = T.l4 - 0.03;                  // the crew carry you to the barrel
  T.shove = T.cannon - 0.55;              // into the barrel
  T.inside = T.shove + 0.5;               // all of you inside
  T.raise = T.inside + 0.05;              // the barrels elevate
  T.fire = T.shoots + 0.04;               // BOOM
  T.lotIn = T.fire + 0.42;                // cut: the parking lot
  T.hitCar = T.sedan + 0.12;              // into the sedan
  T.chain = T.blowing + 0.02;             // the lot goes up, car by car
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const b = Lb, k = Lk, s = Ls, l = Ll;
  add('dryer', () => 0, 'bath', (u) => ({ pos: b(qn('d1x', -3.4) + 0.15 * u, qn('d1y', 1.35), qn('d1z', 2.75) - 0.2 * u), look: b(qn('d1lx', -3.95), qn('d1ly', 1.05), qn('d1lz', 0.55)), fov: qn('d1f', 64) }), poseBath);
  add('wet', () => T.leave - 0.04, 'bath', (u) => ({ pos: b(qn('w1x', -3.0) - 0.1 * u, qn('w1y', 1.35), qn('w1z', 2.65) - 0.15 * u), look: b(qn('w1lx', -3.8), qn('w1ly', 1.1), qn('w1lz', 0.6)), fov: qn('w1f', 62) }), poseBath);
  add('press', () => T.l1 - 0.04, 'bath', (u) => ({ pos: b(qn('p1x', -4.34), qn('p1y', 1.45), qn('p1z', -1.75) + 0.12 * u), look: b(qn('p1lx', -4.12), qn('p1ly', 1.15), qn('p1lz', 0.6)), fov: qn('p1f', 62) }), poseBath);
  add('blast', () => T.hurricane - 0.04, 'bath', (u, t) => { const p = W.flyB(Math.max(t, T.go)).p, fix = b(-3.2, 1.15, 0.4); const kk = smooth(T.go - 0.2, T.d1, t); return { pos: b(qn('b1x', 3.6), qn('b1y', 1.55), qn('b1z', 2.6)), look: lp3(fix, p, kk), fov: qn('b1f', 66) }; }, poseBath);
  add('kansas', () => T.kIn, 'kansas', (u, t) => { const p = W.flyK(t).p, fm = Lk(FUN.x, 16, FUN.z), d = fm.clone().sub(p).setY(0).normalize(), sd = v3(-d.z, 0, d.x); return { pos: p.clone().addScaledVector(d, -qn('k1b', 7) * S).addScaledVector(sd, qn('k1s', 2.5) * S).add(M(0, qn('k1y', 1.0), 0)), look: lp3(p, fm, 0.35), fov: qn('k1f', 68) }; }, poseKansas);
  add('orbit', () => T.suck + 0.05, 'kansas', (u, t) => { const o = W.orb(t); const a = o.th - 0.45, r = o.r + qn('o1r', 5.5); return { pos: k(FUN.x + Math.cos(a) * r, o.h + 1.2, FUN.z + Math.sin(a) * r), look: o.p.clone().add(M(0, 0.3, 0)), fov: qn('o1f', 64) }; }, poseKansas);
  add('spinout', () => T.hit + 0.4, 'kansas', (u, t) => { const p = W.flyK(t).p, out = p.clone().sub(Lk(FUN.x, p.y / S, FUN.z)).setY(0).normalize(); return { pos: p.clone().addScaledVector(out, qn('s1d', 7) * S).add(M(0, qn('s1y', 1.0), 0)), look: p, fov: qn('s1f', 64) }; }, poseKansas);
  add('ship', () => T.sea, 'sea', (u) => ({ pos: s(qn('sh1x', 46) - 4 * u, qn('sh1y', 16), qn('sh1z', 72)), look: s(qn('sh1lx', 2), qn('sh1ly', 12), qn('sh1lz', 26)), fov: qn('sh1f', 62) }), poseSea);
  add('deck', () => T.battleship - 0.12, 'sea', (u) => ({ pos: s(LAND.x + qn('dk1x', 5.0), D.DECK + qn('dk1y', 2.0), LAND.z + qn('dk1z', 6.5)), look: s(LAND.x - 0.3, D.DECK + 1.0, LAND.z), fov: qn('dk1f', 66) }), poseSea);
  add('angry', () => T.l3 - 0.04, 'sea', (u) => ({ pos: s(LAND.x + qn('agx', 1.3) - 0.15 * u, D.DECK + qn('agy', 1.35), LAND.z + qn('agz', 4.4) - 0.3 * u), look: s(LAND.x, D.DECK + 0.75, LAND.z), fov: qn('agf', 64) }), poseSea);
  add('load', () => T.carry, 'sea', (u) => ({ pos: s(qn('ld1x', 4.2), D.DECK + qn('ld1y', 5.6), qn('ld1z', 66.5) - 0.6 * u), look: s(2.1, D.DECK + 1.1, qn('ld1lz', 60.8)), fov: qn('ld1f', 64) }), poseSea);
  add('fire', () => T.shoots - 0.33, 'sea', (u) => ({ pos: s(qn('f1x', 30), D.DECK + qn('f1y', 6), qn('f1z', 78)), look: s(qn('f1lx', 0), D.DECK + qn('f1ly', 7), qn('f1lz', 52)), fov: qn('f1f', 64) }), poseSea);
  add('sedan', () => T.lotIn, 'lot', (u) => ({ pos: l(qn('c1x', 6.5), qn('c1y', 2.3), qn('c1z', 4.5)), look: l(qn('c1lx', 0.2), qn('c1ly', 2.6), qn('c1lz', -8)), fov: qn('c1f', 68) }), poseLot);
  add('lot', () => T.blowing - 0.05, 'lot', (u) => ({ pos: l(qn('l1x', 3) - 2 * u, qn('l1y', 9) + 2 * u, qn('l1z', 19) + 3 * u), look: l(0, qn('l1ly', 2.5), qn('l1lz', -8)), fov: qn('l1f', 66) }), poseLot);
  Sx.sort((x, y) => x.t0() - y.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- motion (pure in t)
// the blast down the aisle: an ease-in to the first door, then V m/s through four doors and the end wall
function flyBath(t) {
  const x0 = YOU0.x + 0.35, x1 = STALL.x0;
  let x, z;
  if (t < T.d1) { const u = clamp((t - T.go) / (T.d1 - T.go)); x = lerp(x0, x1, u * u); z = lerp(YOU0.z, 0.0, smooth(0, 1, u)); }
  else { x = x1 + V * (t - T.d1); z = 0.0; }
  const a = Math.max(0, t - T.go);
  return { p: Lb(x, 1.15 + 0.12 * Math.sin(a * 5), z), rot: v3(-1.3 - 0.4 * Math.sin(a * 3), -Math.PI / 2 + 0.6 * Math.sin(a * 2), 0.35 * Math.sin(a * 7)), x };
}
// Kansas: from the field edge into the funnel, the orbit (rising), the tractor, the spin out
function orbAt(t) {
  const a = Math.max(0, t - T.suck), th = W.th0 + 2.3 * a + 0.4 * a * a, r = 9.0 - 0.8 * smooth(0, 2.5, a), h = 9 + 2.2 * a;
  return { th, r, h, p: Lk(FUN.x + Math.cos(th) * r, h, FUN.z + Math.sin(th) * r) };
}
function flyKansas(t) {
  if (t < T.suck) { const u = clamp((t - T.kIn) / (T.suck - T.kIn)); const E = orbAt(T.suck).p; const p = lp3(W.kStart, E, u); p.y += Math.sin(Math.PI * u) * 3 * S; const a = t - T.kIn; return { p, rot: v3(1.6 + a * 4, -0.8 + a * 2, a * 3) }; }
  if (t < T.hit) { const o = orbAt(t); const a = t - T.suck; return { p: o.p, rot: v3(Math.PI / 2 + 0.6 * Math.sin(a * 4), -o.th + a * 3, 0.5 * Math.sin(a * 5)) }; }
  const a = t - T.hit, o = orbAt(T.hit), tg = v3(-Math.sin(o.th), 0, Math.cos(o.th)), out = v3(Math.cos(o.th), 0, Math.sin(o.th));
  const vv = tg.multiplyScalar(14).add(out.multiplyScalar(13)).add(v3(0, 5, 0));
  return { p: o.p.clone().add(M(vv.x * a, vv.y * a - 3 * a * a, vv.z * a)), rot: v3(9 * a + 1.2, 7 * a, 11 * a) };
}
function tractorAt(t) {   // trails you round the funnel, faster, catches your jaw at T.hit
  const oh = orbAt(T.hit), dt = t - T.hit, th = oh.th + 3.6 * dt, r = oh.r + 0.9 + 0.5 * Math.max(0, dt), h = oh.h + 0.7 + 1.2 * dt;
  return { p: Lk(FUN.x + Math.cos(th) * r, h, FUN.z + Math.sin(th) * r), rot: v3(t * 2.1, t * 1.3 + 1, t * 1.7) };
}
// the sea: the fall onto the deck, a bounce, sprawled
function fallSea(t) {
  if (t < T.land) { const u = clamp((t - T.sea) / (T.land - T.sea)); const p = Ls(LAND.x - 6 * (1 - u), lerp(60, D.DECK + 0.35, u * u), LAND.z - 9 * (1 - u)); return { p, rot: v3(t * 7, t * 3, t * 5), air: true }; }
  const a = t - T.land, bo = Math.max(0, 1.6 * a - 4.9 * a * a);
  return { p: Ls(LAND.x + 0.5 * (1 - Math.exp(-a * 4)), D.DECK + 0.34 + bo, LAND.z + 0.3 * (1 - Math.exp(-a * 4))), rot: v3(-Math.PI / 2 + 0.3 * Math.exp(-a * 5) * Math.sin(a * 20), 0.4, 0), air: a < 0.6 };
}
// the cannon shot: out of the muzzle along the barrel
function shotOut(t) { const a = Math.max(0, t - T.fire); const m = W.muzzleW, d = W.barrelDir; return { p: m.clone().addScaledVector(d, 70 * a * S).add(M(0, -2 * a * a, 0)), rot: v3(-1.4, 0.2 + 6 * a, 9 * a) }; }
// the parking lot: down out of the sky into the sedan's roof
function fallLot(t) {
  const u = clamp((t - T.lotIn) / (T.hitCar - T.lotIn)); const from = Ll(-34, 46, 26), to = Ll(CAR0.x + 0.2, 1.55, CAR0.z);
  const p = lp3(from, to, u); p.y += Math.sin(Math.PI * u) * 2 * S; return { p, rot: v3(-1.0 + u * 0.4, -2.4 + t * 2, 0.3 * Math.sin(t * 9)) };
}
function blownAt(t) {   // out of the fireball: up and over the lot
  const a = Math.max(0, t - T.hitCar); return { p: Ll(CAR0.x + 0.2 - 3.5 * a, 2.0 + 13 * a - 4.9 * a * a, CAR0.z + 6 * a), rot: v3(6 * a, 4 * a, 8 * a) };
}

// ---------------------------------------------------------------- the poses
function dripHands(c, list, t, t0, floorY, n = 8) {   // water drips off both hands
  for (const sd of [0, 1]) { const h = handOf(c, sd); for (let j = 0; j < n; j++) { const per = 0.35 + 0.25 * hash(j + sd * 7), tt = t - ((t + hash(j * 3 + sd) * per) % per); if (tt < t0) continue; list.push({ t0: tt, pos: h.clone().add(M((hash(j + 4) - 0.5) * 0.06, -0.04, (hash(j + 5) - 0.5) * 0.06)), vel: M(0, -0.4, 0), dur: per, size: 0.016 * S, color: '#8fd4ff', spin: 0, floor: floorY }); } }
}
function poseBath(t) {
  const c = W.you, sh = W.shName, R = W.rightSide, Lf = W.leftSide;
  const btn = W.dryer.userData.button;
  btn.position.z = 0.21 - 0.012 * smooth(T.press - 0.06, T.press, t) * (1 - smooth(T.press + 0.25, T.press + 0.4, t));
  // the dryer shakes from the spin-up to the blast
  const shk = smooth(T.spinup, T.blast, t) * (1 - smooth(T.blast + 0.4, T.blast + 1.4, t));
  W.dryer.position.copy(W.dryerP).add(M(0, 0.006 * Math.sin(t * 90) * shk, 0.006 * Math.sin(t * 77) * shk)); W.dryer.rotation.set(0, Math.PI / 2, 0.02 * Math.sin(t * 63) * shk);
  W.vent.material.emissiveIntensity = 0.2 + 3.0 * shk;
  // the doors: ajar into the aisle; each one bursts off its hinge when you hit it, tumbling ahead of you
  W.stalls.forEach((st, i) => { const dp = st.userData.door, th = T.dk[i];
    if (t < th) { dp.position.set(0.02, 0, 0); dp.rotation.set(0, -Math.PI / 2 * (0.95 - 0.05 * i), 0); dp.visible = true; }
    else { const a = t - th; dp.visible = a < 1.6; dp.position.set(0.02 + 0.6 * V * a * (1 - Math.min(1, a * 0.6)) / 1.0, Math.max(-0.2, 0.25 * a * 4 - 2.5 * a * a), 0.3 + 0.8 * a); dp.rotation.set(2.5 * a, -Math.PI / 2 + 4 * a, 1.5 * a); } });
  // the end wall: the chunk you go through is gone after the hit
  W.wallChunk.visible = t < T.wall; W.wallHole.visible = t >= T.wall;
  // you
  if (t < T.l1 - 0.04) {   // the hook: hands under the roaring dryer, then holding them up, dripping
    const turn = smooth(T.leave - 0.1, T.leave + 0.25, t);
    stand(c, Lb(YOU0.x, 0, YOU0.z), lerp(-Math.PI / 2, 0.3, turn));
    if (turn < 0.5) { const rub = 0.025 * Math.sin(t * 16); reach(c, R, L2W(c, -0.07, 0.98 + rub, 0.42), v3(0.5 * W.sd(R), -1, 0)); reach(c, Lf, L2W(c, 0.07, 0.98 - rub, 0.42), v3(0.5 * W.sd(Lf), -1, 0)); c.torso.rotation.x = 0.08; c.root.updateMatrixWorld(true);
      face(c, t < T.jet ? 'nervous' : 'shocked', t, 0.4, { closed: t > T.jet && Math.sin(t * 3) > 0.6 }); }
    else { const sh2 = 0.03 * Math.sin(t * 24); for (const sd of [0, 1]) reach(c, sd, L2W(c, 0.17 * W.sd(sd), 1.25 + sh2, 0.32), v3(0.5 * W.sd(sd), -1, 0.2)); face(c, 'sad', t, 0.4); lookAtP(c, W.cam ? W.cam : Lb(-3, 1.4, 2.6), 0.6); }
  } else if (t < T.blast) {   // back to the dryer, the press
    stand(c, Lb(YOU0.x, 0, YOU0.z), -Math.PI / 2);
    const bw = btn.getWorldPosition(v3()), out = M(0.06, 0, 0); const pr = smooth(T.press - 0.35, T.press, t) * (1 - smooth(T.press + 0.3, T.press + 0.6, t));
    reach(c, R, lp3(L2W(c, -0.1, 1.0, 0.2), bw.clone().add(out), pr), v3(0.5 * W.sd(R), -1, 0)); reach(c, Lf, L2W(c, 0.12, 0.88, 0.28), v3(0.5 * W.sd(Lf), -1, 0));
    c.torso.rotation.x = -0.12 * shk; face(c, t < T.spinup ? 'focused' : 'shocked', t, 0.4, { noBlink: t > T.spinup }); lookAtP(c, bw, 0.6);
  } else if (t < T.go) {   // the blast hits: pushed back, sliding, arms up
    const a = (t - T.blast) / (T.go - T.blast); stand(c, Lb(YOU0.x + 0.35 * a * a, 0, YOU0.z), -Math.PI / 2); c.torso.rotation.x = -0.35 * a; c.root.rotation.x = -0.25 * a; c.root.updateMatrixWorld(true);
    for (const sd of [0, 1]) reach(c, sd, L2W(c, 0.18 * W.sd(sd), 1.55, 0.35), v3(0.5 * W.sd(sd), -1, 0)); face(c, 'scream', t, 0.4, { noBlink: true });
  } else if (t < T.wall + 0.1) { const f = flyBath(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else c.root.visible = false;
  // Gojo at the sinks: washing, then turning, then hands over his ears; Stinky waiting behind you, shaking his wet hands
  { const g = W.gojo; stand(g, Lb(-2.45, 0, -1.3), Math.PI); const lk = t > T.jet - 0.2;
    if (!lk) { for (const sd of [0, 1]) reach(g, sd, L2W(g, 0.06 * W.sd(sd), 0.92, 0.38), v3(0.5 * W.sd(sd), -1, 0)); }
    else { for (const sd of [0, 1]) reach(g, sd, L2W(g, 0.13 * W.sd(sd), 1.62, 0.02), v3(0.5 * W.sd(sd), -0.3, 0.6)); }
    g.torso.rotation.y = lk ? -0.5 : 0; lookAtP(g, c.head.getWorldPosition(v3()), lk ? 0.9 : 0.2); g.root.visible = true; }
  { const v = W.stinky; v.root.visible = true; v.root.position.copy(Lb(-2.55, 0, 1.45)); v.root.rotation.y = -Math.PI / 2 - 0.35;
    if (t < T.blast) v.body(t > T.jet ? 'shrug' : 'idle', t); else v.body('shock', t - T.blast, { loop: false });
    v.face({ eyes: t > T.blast ? 'wide' : blinkEyes(t, 2), talk: null }); }
  void sh;
}
function poseKansas(t) {
  const c = W.you;
  W.funnel.spin(t); W.deck.spin(t);
  const f = W.flyK(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true });
  if (t > T.hit && t < T.hit + 0.5) face(c, 'shocked', t, 0.4, { closed: true });
  // the tractor
  const tr = tractorAt(t); W.tractor.visible = true; W.tractor.position.copy(tr.p); W.tractor.rotation.set(tr.rot.x, tr.rot.y, tr.rot.z);
  // the orbiting junk: the cow, hay bales, planks, a stall door, the bathroom wall chunk
  W.junk.forEach((j, i) => { const o = j.userData; const a = t * o.w + o.ph; j.visible = true;
    if (o.chunk && t < T.suck) { const p = W.flyK(t).p.clone().add(M(-1.5, 0.8, 1.2)); j.position.copy(p); }
    else j.position.copy(Lk(FUN.x + Math.cos(a) * o.r, o.h + 1.5 * Math.sin(t * 0.7 + i), FUN.z + Math.sin(a) * o.r));
    j.rotation.set(t * o.sx, t * o.sy, t * o.sz); });
}
function poseSea(t) {
  const c = W.you, R = W.rightSide, Lf = W.leftSide, lu = W.luffy, gk = W.goku;
  // the barrels: depressed for loading, elevated after you're in, the recoil
  const el = smooth(T.raise, T.raise + 0.5, t), rc = t > T.fire ? 2.2 * Math.exp(-(t - T.fire) * 6) * (t - T.fire < 0.05 ? (t - T.fire) / 0.05 : 1) : 0;
  W.turret.barrels.forEach((bp, i) => { bp.rotation.x = lerp(0.07, -0.2, el); bp.position.z = 3.0 - (i === 2 ? rc : rc * 0.4); });
  W.sea.material.map.offset.set(t * 0.004, t * 0.01);
  // you
  if (t < T.sit) { const f = fallSea(t);
    if (f.air) { ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, t < T.land ? 1 : 0.4); face(c, 'scream', t, 0.4, { noBlink: true }); }
    else { ragPose(c, f.p, -Math.PI / 2, 0.4, 0, t, 0.15); face(c, 'shocked', t, 0.4, { closed: t < T.land + 1.0 }); } }
  else if (t < T.carry) {   // sat up on the deck, dripping hands up, shouting
    const p = Ls(LAND.x + 0.5, D.DECK, LAND.z + 0.3); stand(c, p, 0.25); sitPose(c, 1, 0.25); c.root.position.y = Ls(0, D.DECK, 0).y + W.floorSitY;
    const ang = t < T.e3 + 0.15, pump = ang ? 0.06 * Math.sin(t * 15) : 0; c.torso.rotation.x = -0.12 + 0.1 * Math.sin(t * 9);
    for (const sd of [0, 1]) reach(c, sd, L2W(c, 0.24 * W.sd(sd), 1.4 + pump * (sd ? 1 : -1), 0.38), v3(0.5 * W.sd(sd), -1, 0.2));
    face(c, ang ? 'fury' : 'angry', t, 0.4, { noBlink: ang }); lookAtP(c, Ls(LAND.x + 0.8, D.DECK + 1.3, LAND.z + 4), 0.5); }
  else if (t < T.inside) {   // carried head first to the middle barrel, then shoved in
    const mz = W.muzzleLoad, d = W.barrelDir;
    const walk = smooth(T.carry, T.shove, t), into = smooth(T.shove, T.inside, t);
    const start = mz.clone().addScaledVector(d, 4.4 * S), at = mz.clone().addScaledVector(d, 1.0 * S);
    const cen = lp3(start, at, walk).addScaledVector(d, -2.3 * S * into * into); cen.y += 0.04 * S * Math.sin(t * 14) * (1 - into);
    ragPose(c, cen, -Math.PI / 2 + 0.07, 0, 0, t, 0.25 * (1 - into)); c.root.rotation.set(-Math.PI / 2 + 0.07, 0, 0, 'YXZ');   // face up, head toward the muzzle (-z)
    for (const sd of [0, 1]) { c.arms[sd].quaternion.identity(); c.arms[sd].rotation.set(0, 0, c.sx[sd] * 2.9); c.elbow[sd].rotation.x = -0.1; } c.legs.forEach((lg, i) => { lg.rotation.x = 0.25 * Math.sin(t * 16 + i * 3); });
    { const mid = (c.hipY ?? 2) * 1.05 * QS * LSC, off = v3(0, mid, 0).applyEuler(c.root.rotation); c.root.position.copy(cen).sub(off); c.root.updateMatrixWorld(true); }
    face(c, 'scream', t, 0.4, { noBlink: true });
    c.root.visible = true; W.cut.visible = true; }
  else if (t >= T.fire && t < T.fire + 0.7) { const f = shotOut(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 0.9); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else c.root.visible = false;
  // a dark disc in the bore hides your legs' ends once you're in
  // the crew: Luffy and Goku (at the deck, then carrying you), Gulliver and Apollo on deck
  const crewAt = (g, side, i) => {
    if (t < T.carry) { const p = Ls(LAND.x + (side ? -1.3 : 1.6), D.DECK, LAND.z + (side ? -1.3 : -0.9)); stand(g, p, yawTo(p, Ls(LAND.x + 0.5, D.DECK, LAND.z + 0.3)));
      if (t > T.land + 0.3) { if (t > T.sit) armsUp(g, 0.25 + 0.1 * Math.sin(t * 6 + i)); face(g, 'shocked', t); lookAtP(g, c.head.getWorldPosition(v3()), 0.8); } }
    else { c.root.updateMatrixWorld(true); const hip = c.hips.getWorldPosition(v3()), sho = c.torso.getWorldPosition(v3());
      const grip = lp3(hip, sho, side ? 0.8 : 0.1), into = smooth(T.shove, T.inside, t);
      const p = grip.clone().add(M(0.72, 0, side ? 0.15 : -0.2)); p.y = Ls(0, D.DECK, 0).y; if (into > 0) p.z = Math.max(p.z, W.muzzleLoad.z + 0.45 * S);
      stand(g, p, -Math.PI / 2 + (side ? 0.25 : -0.25)); const wk = 1 - smooth(T.shove - 0.1, T.shove, t); if (wk > 0) { runPose(g, t + i, 9, 0.35 * wk, 0.1); }
      for (const sd of [0, 1]) reach(g, sd, grip.clone().add(M(0.12, 0, (sd ? 0.12 : -0.12))), v3(0.4 * W.sd(sd), -1, 0)); g.torso.rotation.x = 0.15 + 0.25 * into; face(g, 'grin', t); }
    W.hat.visible = true; };
  crewAt(lu, 1, 0); crewAt(gk, 0, 1);
  { lu.head.updateMatrixWorld(true); }
  // the sailor villagers: Gulliver salutes by the turret, Apollo cheers on the fire
  const gu = W.gull, ap = W.apollo; gu.root.visible = ap.root.visible = true;
  gu.root.position.copy(Ls(-3.2, D.DECK, 31)); gu.root.rotation.y = 0.9; gu.body(t > T.fire ? 'cheer' : t > T.land ? 'shock' : 'idle', t > T.fire ? t - T.fire : t > T.land ? t - T.land : t, { loop: t > T.fire || t < T.land }); gu.face({ eyes: t > T.land ? 'wide' : blinkEyes(t, 5), talk: null });
  ap.root.position.copy(Ls(4.5, D.DECK, 50)); ap.root.rotation.y = -0.6; ap.body(t > T.fire ? 'cheer' : 'point', t, {}); ap.face({ eyes: blinkEyes(t, 6), talk: null });
}
function poseLot(t) {
  const c = W.you, pr = W.prin;
  // the principal: admires his sedan (polishing the bonnet), looks up, blown back
  if (t < T.hitCar) { const p = Ll(CAR0.x + 0.9, 0, CAR0.z + 3.4); stand(pr, p, yawTo(p, Ll(CAR0.x, 0, CAR0.z)) + 0.2); const up = t > T.hitCar - 0.6;
    if (!up) { reach(pr, W.rightSide, Ll(CAR0.x + 0.45 + 0.12 * Math.sin(t * 7), 0.95, CAR0.z + 2.35 + 0.05 * Math.cos(t * 7)), v3(-0.4, -1, 0)); face(pr, 'smug', t, 0.5); lookAtP(pr, Ll(CAR0.x, 1, CAR0.z), 0.6); }
    else { armsUp(pr, 0.5); face(pr, 'shocked', t, 0.5, { noBlink: true }); lookAtP(pr, c.head.getWorldPosition(v3()), 0.9); } }
  else { const a = t - T.hitCar; const p = Ll(CAR0.x + 0.9 + 6 * a, Math.max(0.35, 1.2 + 6 * a - 4.9 * a * a), CAR0.z + 3.4 + 7 * a); const land = p.y <= 0.36 && a > 0.3;
    ragPose(pr, p, land ? -Math.PI / 2 : -1.2 - 5 * a, 0.8 + 2 * a, land ? 0 : 3 * a, t, land ? 0.15 : 1); face(pr, 'scream', t, 0.5, { noBlink: true }); }
  W.tie.visible = false;
  // you: in from the sky, into the roof; then blown up out of the fireball
  if (t < T.hitCar) { const f = fallLot(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else { const f = blownAt(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  // the cars: the sedan crumples and flips at the hit; the rest go up one after another
  W.cars.forEach((car, i) => { const o = car.userData, tb = i === 0 ? T.hitCar : T.chain + o.k * CH; const a = t - tb;
    car.position.copy(o.p0); car.rotation.set(0, o.ry, 0);
    if (a > 0) { const vy = i === 0 ? 7 : 8 + 4 * hash(i), y = Math.max(0, vy * a - 4.9 * a * a), landed = a > 0.4 && y === 0;
      car.position.add(M(o.dx * a * (landed ? 0.4 : 1), y, o.dz * a * (landed ? 0.4 : 1))); car.rotation.set(o.fx * Math.min(a, 0.9) * 3.5, o.ry + o.fy * a, o.fz * Math.min(a, 0.9) * 3.5); }
    car.userData.burnt.forEach((m) => { m.material.color.copy(m.userData.c0).lerp(new THREE.Color('#2a2420'), a > 0 ? Math.min(1, a * 3) : 0); });
    car.updateMatrixWorld(true); });
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const fl = [], sm = [], dbr = [], dl = [], sp = [];
  const set = W.set, c = W.you;
  if (set === 'bath') {
    const nz = W.dryer.localToWorld(v3(0, -0.24, 0.17).multiplyScalar(1)); void nz;
    const noz = W.nozzleW;
    // the dryer's jet: white air streaks down onto the hands, a mist of water blown off them
    if (t < T.l1 - 0.04) { for (let j = 0; j < 22; j++) { const per = 0.25 + 0.1 * hash(j), t0 = t - ((t + hash(j) * per) % per); dl.push({ t0, pos: noz.clone(), vel: M((hash(j + 1) - 0.5) * 1.2, -3.5, (hash(j + 2) - 0.5) * 1.2), dur: per, size: 0.07 * S, grow: 3, alpha: 0.22, color: '#ffffff' }); }
      if (t < T.leave + 0.1) for (let j = 0; j < 24; j++) { const per = 0.4 + 0.2 * hash(j + 9), t0 = t - ((t + hash(j + 4) * per) % per); dbr.push({ t0, pos: noz.clone().add(M(0.02, -0.12, 0)), vel: M(1.4 * hash(j + 5) + 0.3, 0.6 + 1.2 * hash(j + 6), (hash(j + 7) - 0.5) * 2.4), dur: per, size: 0.012 * S, color: '#9adcff', spin: 0, floor: Lb(0, 0.01, 0).y }); }
      if (t > T.leave - 0.2) dripHands(c, dbr, t, T.leave - 0.2, Lb(0, 0.01, 0).y, 6); }
    // the spin-up: a red glow in the vents, sparks out of the grille; the blast: a wall of white wind down the aisle
    if (t > T.spinup && t < T.blast + 0.3) for (let j = 0; j < 10; j++) { const per = 0.2, t0 = t - ((t + j * 0.02) % per); sp.push({ t0, pos: W.grilleW.clone(), vel: M(1.5 + 2 * hash(j), 0.5 + 1.5 * hash(j + 1), (hash(j + 2) - 0.5) * 2), dur: 0.35, size: 0.006 * S, color: '#ffd27a', streak: 0.02 }); }
    if (t > T.blast) { for (let j = 0; j < 70; j++) { const per = 0.5 + 0.3 * hash(j), t0 = t - ((t + hash(j + 3) * per) % per); if (t0 < T.blast) continue; dl.push({ t0, pos: noz.clone().add(M(0.1, (hash(j + 5) - 0.5) * 0.4, (hash(j + 6) - 0.5) * 0.8)), vel: M(9 + 5 * hash(j + 7), (hash(j + 8) - 0.5) * 1.6, (hash(j + 9) - 0.5) * 2.2), dur: per, size: 0.22 * S, grow: 4, alpha: 0.32, color: '#f4faff' }); }
      for (let j = 0; j < 30; j++) dbr.push({ t0: T.blast + hash(j) * 0.2, pos: Lb(YOU0.x + 0.2, 0.9 + hash(j + 1) * 0.6, YOU0.z), vel: M(6 + 6 * hash(j + 2), 1 + 2 * hash(j + 3), (hash(j + 4) - 0.5) * 3), dur: 1.4, size: 0.014 * S, color: '#9adcff', spin: 0, floor: Lb(0, 0.01, 0).y });
      // paper scraps and a toilet roll unravelling down the aisle
      for (let j = 0; j < 26; j++) dbr.push({ t0: T.blast + 0.1 + hash(j + 11) * 0.8, pos: Lb(-3.6 + 2 * hash(j + 12), 0.2 + 1.4 * hash(j + 13), -0.4 + 1.2 * hash(j + 14)), vel: M(5 + 4 * hash(j + 15), 1.5 * hash(j + 16), (hash(j + 17) - 0.5) * 2), dur: 2.5, size: (0.05 + 0.05 * hash(j)) * S, sx: 1, sy: 0.05, sz: 1, color: '#f6f2ea', spin: 6, floor: Lb(0, 0.02, 0).y, g: 1.5 * S }); }
    // each door: splinters of blue panel and a puff
    T.dk.forEach((th, i) => { if (t < th) return; const p = Lb(STALL.x0 + i * STALL.w, 1.1, 0.0);
      for (let j = 0; j < 22; j++) dbr.push({ t0: th, pos: p.clone().add(M(0, (hash(j + i * 31) - 0.5) * 1.2, (hash(j + 2) - 0.5) * 0.6)), vel: M(3 + 4 * hash(j + 3), 1 + 2.5 * hash(j + 4), (hash(j + 5) - 0.5) * 4), dur: 1.8, size: (0.03 + 0.06 * hash(j + 6)) * S, color: j % 3 ? '#3f8fd8' : '#cfd6de', spin: 9, floor: Lb(0, 0.02, 0).y });
      for (let j = 0; j < 6; j++) dl.push({ t0: th + j * 0.01, pos: p.clone(), vel: M(2 + 2 * hash(j + i), (hash(j + 9) - 0.5), (hash(j + 8) - 0.5) * 2), dur: 0.7, size: 0.4 * S, grow: 2, alpha: 0.4, color: '#e8eef4' }); });
    if (t > T.wall) { const p = Lb(ROOM.x1, 1.15, 0);   // the end wall: tile chunks, dust, daylight
      for (let j = 0; j < 60; j++) dbr.push({ t0: T.wall, pos: p.clone().add(M(0, (hash(j) - 0.5) * 1.4, (hash(j + 1) - 0.5) * 1.3)), vel: M(3 + 6 * hash(j + 2), 1 + 3 * hash(j + 3), (hash(j + 4) - 0.5) * 5), dur: 2, size: (0.05 + 0.1 * hash(j + 5)) * S, color: j % 4 ? '#e9dfc8' : '#5fb8a8', spin: 8, floor: Lb(0, 0.02, 0).y });
      for (let j = 0; j < 20; j++) dl.push({ t0: T.wall + hash(j) * 0.15, pos: p.clone(), vel: M(-1 - 2 * hash(j + 1), (hash(j + 2) - 0.3) * 2, (hash(j + 3) - 0.5) * 3), dur: 1.6, size: 0.6 * S, grow: 2.2, alpha: 0.55, color: '#e6dccb' }); }
  }
  if (set === 'kansas') {
    // a dust skirt at the funnel's foot, wheat and straw whipping round, rain of debris
    for (let j = 0; j < 40; j++) { const per = 1.6 + 0.8 * hash(j), t0 = t - ((t + hash(j) * per) % per), a = hash(j + 1) * 6.283 + t0 * 2; dl.push({ t0, pos: Lk(FUN.x + Math.cos(a) * 4, 0.5, FUN.z + Math.sin(a) * 4), vel: M(-Math.sin(a) * 6 + Math.cos(a) * 3, 1.5 + 2 * hash(j + 2), Math.cos(a) * 6 + Math.sin(a) * 3), dur: per, size: (2.5 + 2 * hash(j + 3)) * S, grow: 2, alpha: 0.5, color: j % 3 ? '#a89070' : '#8a7a62' }); }
    for (let j = 0; j < 90; j++) { const per = 1.2 + 0.8 * hash(j + 5), t0 = t - ((t + hash(j + 6) * per) % per), r = 5 + 9 * hash(j + 7), h = 2 + 20 * hash(j + 8), a = hash(j + 9) * 6.283 + t0 * 2.4; dbr.push({ t0, pos: Lk(FUN.x + Math.cos(a) * r, h, FUN.z + Math.sin(a) * r), vel: M(-Math.sin(a) * 12, 2, Math.cos(a) * 12), dur: per, size: (0.05 + 0.08 * hash(j + 10)) * S, sx: 1, sy: 0.15, sz: 0.3, color: j % 2 ? '#e6c46a' : '#b8954a', spin: 10, g: 0 }); }
    if (t > T.hit) { const p = orbAt(T.hit).p.clone().add(M(0, 0.6, 0));   // the jaw: sparks, a tooth, dust
      for (let j = 0; j < 50; j++) { const a = hash(j + 3) * 6.283; sp.push({ t0: T.hit + (j % 6) * 0.01, pos: p, vel: M(Math.cos(a) * 5, 1 + 4 * hash(j + 1), Math.sin(a) * 5), dur: 0.6, size: 0.01 * S, color: '#fff2c0', streak: 0.03 }); }
      dbr.push({ t0: T.hit, pos: p.clone(), vel: M(3, 6, 2), dur: 3, size: 0.03 * S, color: '#fffdf4', spin: 12, g: 4 * S });
      for (let j = 0; j < 10; j++) dl.push({ t0: T.hit, pos: p.clone(), vel: M((hash(j) - 0.5) * 4, (hash(j + 1) - 0.5) * 4, (hash(j + 2) - 0.5) * 4), dur: 0.8, size: 0.5 * S, grow: 2, alpha: 0.5, color: '#b8a888' }); }
  }
  if (set === 'sea') {
    if (t > T.land) { const p = Ls(LAND.x, D.DECK + 0.05, LAND.z);   // the deck landing: splinters, dust; drips off your hands later
      for (let j = 0; j < 40; j++) { const a = hash(j + 3) * 6.283; dbr.push({ t0: T.land, pos: p.clone(), vel: M(Math.cos(a) * (2 + 3 * hash(j)), 2 + 3 * hash(j + 1), Math.sin(a) * (2 + 3 * hash(j))), dur: 2, size: (0.03 + 0.07 * hash(j + 2)) * S, sx: 2, sy: 0.3, sz: 0.5, color: '#b89a72', spin: 9, floor: Ls(0, D.DECK + 0.02, 0).y }); }
      for (let j = 0; j < 16; j++) { const a = hash(j + 13) * 6.283; dl.push({ t0: T.land + hash(j) * 0.05, pos: p.clone(), vel: M(Math.cos(a) * 3, 0.6, Math.sin(a) * 3), dur: 1.2, size: 0.6 * S, grow: 2, alpha: 0.5, color: '#e6dccb' }); } }
    if (t > T.sit - 0.2 && t < T.carry) dripHands(c, dbr, t, T.sit - 0.2, Ls(0, D.DECK + 0.02, 0).y, 7);
    if (t >= T.fire) { const m = W.muzzleW, d = W.barrelDir;   // the shot: a fireball out of the barrels, a smoke ring, a pressure ring on the water
      for (let i = 0; i < 3; i++) { const mm = W.muzzles[i]; for (let j = 0; j < (i === 2 ? 50 : 22); j++) { const sp2 = (8 + 22 * hash(j + i * 50)) * S; fl.push({ t0: T.fire + hash(j + 7) * 0.05 + (i === 2 ? 0 : 0.04), pos: mm.clone(), vel: d.clone().multiplyScalar(sp2).add(M((hash(j + 1) - 0.5) * 6, (hash(j + 2) - 0.4) * 6, (hash(j + 3) - 0.5) * 6)), dur: 0.5 + 0.4 * hash(j + 4), size: (1.6 + 2.2 * hash(j + 5)) * S, grow: 1.3, gain: 1, rot: j }); }
        for (let j = 0; j < 14; j++) sm.push({ t0: T.fire + 0.08 + hash(j) * 0.2, pos: mm.clone().addScaledVector(d, (2 + 8 * hash(j + 1)) * S), vel: d.clone().multiplyScalar(4 * S).add(M((hash(j + 2) - 0.5) * 3, 1 + hash(j + 3), (hash(j + 4) - 0.5) * 3)), dur: 3, size: (2.5 + 2 * hash(j + 5)) * S, grow: 1.8, alpha: 0.65, color: j % 3 ? '#9a948c' : '#5a5650' }); }
      for (let j = 0; j < 40; j++) { const a = hash(j + 33) * 6.283; dl.push({ t0: T.fire + 0.05, pos: Ls(m.x / S - ORG.sea[0] + 6, 0.3, m.z / S + 8).setY(0.3 * S), vel: M(Math.cos(a) * 14, 0.8, Math.sin(a) * 14), dur: 1.6, size: 1.6 * S, grow: 2, alpha: 0.55, color: '#eef6fa' }); }
      if (t < T.fire + 0.7) for (let j = 0; j < 14; j++) { const t0 = T.fire + j * 0.04; if (t0 > t) break; sm.push({ t0, pos: shotOut(t0).p.clone(), vel: M(0, 0.5, 0), dur: 1.6, size: 0.6 * S, grow: 2, alpha: 0.6, color: '#d8d2c8' }); } }
  }
  if (set === 'lot') {
    // your smoke trail on the way down
    if (t < T.hitCar) for (let j = 0; j < 30; j++) { const t0 = T.lotIn + j * 0.05; if (t0 > t) break; sm.push({ t0, pos: fallLot(t0).p.clone(), vel: M(0, 0.3, 0), dur: 1.6, size: 0.6 * S, grow: 2.2, alpha: 0.55, color: '#d8d2c8' }); if (j % 2) fl.push({ t0, pos: fallLot(t0).p.clone(), vel: M(0, 0, 0), dur: 0.25, size: 0.4 * S, grow: 0.6, gain: 0.9 }); }
    // every car: a fireball, smoke, parts and glass, sparks; then burning
    W.cars.forEach((car, i) => { const o = car.userData, tb = i === 0 ? T.hitCar : T.chain + o.k * CH; if (t < tb) return; const p = o.p0.clone().add(M(0, 1.0, 0));
      for (let j = 0; j < (i === 0 ? 70 : 45); j++) { const th = hash(j + 3 + i * 70) * 6.283, ph = hash(j + 4 + i) * 1.4 - 0.2, s2 = 3 + 7 * hash(j + 5); fl.push({ t0: tb + hash(j + 6) * 0.1, pos: p.clone(), vel: M(Math.cos(th) * Math.cos(ph) * s2, Math.abs(Math.sin(ph)) * s2 + 2, Math.sin(th) * Math.cos(ph) * s2), dur: 0.8 + 0.5 * hash(j + 7), size: (1.0 + 1.1 * hash(j + 8)) * S, grow: 1.2, rot: j, gain: 1 }); }
      for (let j = 0; j < 14; j++) { const th = hash(j + 13 + i * 20) * 6.283; sm.push({ t0: tb + 0.15 + hash(j) * 0.4, pos: p.clone().add(M(Math.cos(th), 1, Math.sin(th))), vel: M(Math.cos(th) * 1.2, 2 + 2 * hash(j + 2), Math.sin(th) * 1.2), dur: 3, size: (1.4 + 1.2 * hash(j + 3)) * S, grow: 1.8, alpha: 0.7, color: j % 3 ? '#2e2e33' : '#4a4a50' }); }
      for (let j = 0; j < 26; j++) { const th = hash(j + 23 + i * 30) * 6.283, s2 = 4 + 8 * hash(j + 24); dbr.push({ t0: tb, pos: p.clone(), vel: M(Math.cos(th) * s2, 4 + 8 * hash(j + 25), Math.sin(th) * s2), dur: 3, size: (0.06 + 0.16 * hash(j + 26)) * S, color: j % 3 === 0 ? '#bff6ff' : j % 3 === 1 ? '#1b1d22' : o.col, spin: 9, floor: Ll(0, 0.03, 0).y }); }
      for (let j = 0; j < 30; j++) { const th = hash(j + 43 + i) * 6.283; sp.push({ t0: tb + (j % 8) * 0.012, pos: p, vel: M(Math.cos(th) * (4 + 5 * hash(j)), 3 + 6 * hash(j + 1), Math.sin(th) * (4 + 5 * hash(j))), dur: 0.9, size: 0.012 * S, color: '#ffd27a', streak: 0.03 }); }
      for (let j = 0; j < 8; j++) { const per = 0.55, t0 = t - ((t + j * per / 8) % per); if (t0 < tb + 0.4) continue; car.updateMatrixWorld(true); fl.push({ t0, pos: car.localToWorld(v3((hash(j + i) - 0.5) * 2.4 * S / car.scale.x, 0.9 * S / car.scale.x, (hash(j + 2 + i) - 0.5) * 1.0 * S / car.scale.x)), vel: M(0, 2.0, 0), dur: per, size: 1.25 * S, grow: 1.0, gain: 0.9, rot: j }); } });
  }
  W.fire.set(t, fl); W.smoke.set(t, sm); W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  applyEnv(ctx, { ...(ENVS[W.set] || BASE) }); ctx.sky.visible = true; ctx.sky.mesh.visible = W.set !== 'bath';
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const v of W.vill) v.root.visible = false;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  W.cam = sh.pos; ctx.sky.mesh.position.copy(sh.pos);
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // camera shake on the hits
  let shake = 0; const n = W.shName;
  if (n === 'dryer' || n === 'wet') shake = 0.08 + 0.05 * Math.sin(t * 3);
  if (n === 'press') shake = 0.5 * smooth(T.spinup, T.blast, t);
  if (n === 'blast') shake = ex(t, T.blast, 0.9, 3) + T.dk.reduce((m0, h) => m0 + ex(t, h, 0.5, 8), 0) + ex(t, T.wall, 0.9, 5) + 0.12;
  if (n === 'kansas' || n === 'orbit') shake = 0.25 + ex(t, T.hit, 1.0, 4);
  if (n === 'spinout') shake = 0.2;
  if (n === 'deck') shake = ex(t, T.land, 1.1, 4);
  if (n === 'fire') shake = ex(t, T.fire, 1.6, 2.5);
  if (n === 'sedan') shake = ex(t, T.hitCar, 1.4, 3);
  if (n === 'lot') shake = 0.3 + W.cars.reduce((m0, car, i) => m0 + (i ? ex(t, T.chain + car.userData.k * CH, 0.35, 6) : 0), 0);
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0);
  if (n === 'orbit' || n === 'kansas') { const r = 0.12 * Math.sin(t * 1.7); cam.up.set(Math.sin(r), Math.cos(r), 0); }
  cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the pink / cyan rims (behind the subject, left and right of the camera's view)
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    const rk = { bath: 1.0, kansas: 0.5, sea: 0.5, lot: 0.5 }[W.set] ?? 1; W.rimP.intensity = qn('rimp', 1.4) * rk; W.rimC.intensity = qn('rimc', 1.4) * rk; W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX (set before frame() renders)
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  const imp = (a, k = 2) => t >= a && t < a + k / 60;
  if (n === 'dryer' && t > T.jet - 0.05) afx = { streak: 0.25, angle: 1.57 };
  if (n === 'press' && t > T.spinup) afx = { focus: 0.55 * smooth(T.spinup, T.blast, t), cx: 0.42, cy: 0.5 };
  if (n === 'blast') { const hn = T.dk.find((x) => t >= x && t < x + 0.07); afx = hn ? { focus: 0.6, cx: 0.5, cy: 0.5 } : t > T.blast ? { streak: 0.6, angle: 0.15 } : {}; if (t >= T.blast && t < T.blast + 0.06) flash = 0.35;
    shock(T.blast + 0.02, W.nozzleW, 0.06, 0.5); shock(T.wall + 0.02, Lb(ROOM.x1, 1.15, 0), 0.05, 0.45); }
  if (n === 'kansas') afx = { streak: 0.5, angle: 0.4 };
  if (n === 'orbit') { if (imp(T.hit, 2)) afx = { impact: 1, cx: 0.5, cy: 0.45 }; else if (imp(T.hit + 2 / 60, 1)) afx = { impact: 2, cx: 0.5, cy: 0.45 }; else afx = { streak: 0.45, angle: 0.0 }; shock(T.hit + 0.03, orbAt(T.hit).p, 0.07, 0.5); }
  if (n === 'spinout') afx = { streak: 0.55, angle: 0.8 };
  if (n === 'ship') afx = { focus: 0.3, cx: 0.5, cy: 0.4 };
  if (n === 'deck') { afx = t < T.land ? { streak: 0.5, angle: 1.57 } : { focus: 0.55 * Math.exp(-(t - T.land) * 2), cx: 0.5, cy: 0.55 }; shock(T.land + 0.02, Ls(LAND.x, D.DECK + 0.3, LAND.z), 0.05, 0.45); }
  if (n === 'angry') afx = { focus: t > T.fck - 0.1 ? 0.5 : 0.2, cx: 0.5, cy: 0.45 };
  if (n === 'load' && t > T.shove) afx = { focus: 0.45, cx: 0.55, cy: 0.5 };
  if (n === 'fire') { if (t >= T.fire) afx = { focus: 0.7 * Math.exp(-(t - T.fire) * 1.5), cx: 0.45, cy: 0.42 }; flash = t >= T.fire && t < T.fire + 0.08 ? 0.6 : 0; shock(T.fire + 0.02, W.muzzleW, 0.09, 0.7); }
  if (n === 'sedan') { if (t < T.hitCar) afx = { streak: 0.4 * smooth(T.hitCar - 0.6, T.hitCar, t), angle: 0.9 }; else if (imp(T.hitCar, 2)) afx = { impact: 1, cx: 0.5, cy: 0.55 }; else if (imp(T.hitCar + 2 / 60, 1)) afx = { impact: 2, cx: 0.5, cy: 0.55 }; else afx = { focus: 0.6 * Math.exp(-(t - T.hitCar) * 1.5), cx: 0.5, cy: 0.55 };
    shock(T.hitCar + 0.05, Ll(CAR0.x, 1.2, CAR0.z), 0.08, 0.7); flash = t >= T.hitCar + 3 / 60 && t < T.hitCar + 0.12 ? 0.5 : 0; }
  if (n === 'lot') { afx = { focus: 0.3, cx: 0.5, cy: 0.55 }; W.cars.forEach((car, i) => { if (i) shock(T.chain + car.userData.k * CH + 0.02, car.userData.p0, 0.035, 0.4); }); }
  // light from the blasts
  W.boomL.intensity = 0;
  if (W.set === 'sea' && t > T.fire) { W.boomL.intensity = qn('fireL', 60) * Math.exp(-(t - T.fire) * 3); W.boomL.position.copy(W.muzzleW.clone().addScaledVector(W.barrelDir, 4 * S)); }
  if (W.set === 'lot' && t > T.hitCar) { W.boomL.intensity = qn('boomL', 45) * (0.55 + 0.45 * Math.exp(-(t - T.hitCar) * 2)) * (0.9 + 0.1 * Math.sin(t * 31)); W.boomL.position.copy(Ll(CAR0.x, 3, CAR0.z + 2)); }
  if (W.set === 'bath') { W.boomL.intensity = t > T.wall ? qn('dayL', 18) : 0; W.boomL.position.copy(Lb(ROOM.x1 + 1.5, 1.3, 0)); }
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#fff2e0', shadowSpan: W.set === 'bath' ? 12 : W.set === 'kansas' ? 60 : 50, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
async function loadCars() {
  const src = await loadModel('sf845_cars'); src.updateMatrixWorld(true);
  const bodies = []; src.traverse((o) => { if (/[ _]body$/i.test(o.name)) bodies.push(o); });
  const wheels = []; src.traverse((o) => { if (/^Wheel_[A-Z]\d*$/.test(o.name)) wheels.push(o); });
  const out = {};
  for (const b of bodies) { const bb = new THREE.Box3().setFromObject(b), wh = wheels.filter((w) => { const c = new THREE.Box3().setFromObject(w).getCenter(v3()); return c.x > bb.min.x - 1e-3 && c.x < bb.max.x && c.z > bb.min.z && c.z < bb.max.z; }); out[b.name.replace(/[ _]?body$/i, '').toLowerCase()] = { body: b, wheels: wh }; }
  return out;
}
function carOf(cars, name, len, colour) {   // ep845's: a deep clone of a body + its wheels, `len` units long along x, base on y = 0
  const e = cars[name]; const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  for (const o of [e.body, ...e.wheels]) { const c = o.clone(true); c.applyMatrix4(o.parent.matrixWorld); inner.add(c);
    c.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.material = m.material.clone(); if (colour && /body/i.test(m.name) && !/glass|optic/i.test(m.material.name || '')) m.material.color.set(colour); } }); }
  inner.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(inner), s = b.getSize(v3()); if (s.z > s.x) { inner.rotation.y = Math.PI / 2; inner.updateMatrixWorld(true); }
  const b2 = new THREE.Box3().setFromObject(inner), k = len / b2.getSize(v3()).x; inner.scale.multiplyScalar(k); inner.updateMatrixWorld(true);
  const b3 = new THREE.Box3().setFromObject(inner); inner.position.set(-(b3.min.x + b3.max.x) / 2, -b3.min.y, -(b3.min.z + b3.max.z) / 2);
  return g;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'nervous', 'scream', 'grin', 'sad', 'angry', 'fury', 'blink']);
  const PFS = ['toilet-2edbd9', 'compact-tractor-35b84b', 'cow-base', 'hay-bale-079e8c', 'red-barn-d41683', 'gabled-farmhouse-c7534f', 'wheat-crop-7e08e6', 'wooden-fence-section-d72055', 'scarecrow-334079', 'oak-tree-50ee7c'];
  await loadPF(PFS);
  await loadVillagers(VILL);
  const gl = new GLTFLoader();
  const [shipGl] = await Promise.all([gl.loadAsync('/web/assets/models/sf873_destroyer/model.glb')]);
  const cars = await loadCars();
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#f0c8a0'); W.prin = mk(AV.prin, true, '#f2cfae');
  U.skinGlow = 0.1;
  W.gojo = mk(AV.gojo, false); W.luffy = mk(AV.luffy, false); W.goku = mk(AV.goku, false);
  W.cast = [W.you, W.prin, W.gojo, W.luffy, W.goku];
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
  const put = (k, o, x, y, z, ry = 0) => { o.position.copy(at(k, x, y, z)); o.rotation.y = ry; W.sets[k].add(o); return o; };

  // ---- the BATHROOM: 9 x 5 m (x -4.5..4.5, z -2..3), sinks and four stalls on the back wall, the dryer on the left end wall
  { const k = 'bath'; setG(k);
    const fl = tex(256, 256, (c) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? '#d6dde0' : '#c2ccd0'; c.fillRect(i * 32, j * 32, 32, 32); } c.strokeStyle = 'rgba(90,100,105,0.5)'; c.lineWidth = 2; for (let i = 0; i <= 8; i++) { c.beginPath(); c.moveTo(i * 32, 0); c.lineTo(i * 32, 256); c.stroke(); c.beginPath(); c.moveTo(0, i * 32); c.lineTo(256, i * 32); c.stroke(); } }, [9, 5]);
    plane(k, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.3 }), 9, 5, 0, 0, 0.5);
    const tile = tex(256, 256, (c) => { c.fillStyle = '#f2ece0'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(160,150,130,0.6)'; c.lineWidth = 3; for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, 256); c.stroke(); c.beginPath(); c.moveTo(0, i * 64); c.lineTo(256, i * 64); c.stroke(); } }, [6, 2]);
    const wm = new THREE.MeshStandardMaterial({ map: tile, roughness: 0.5 }), stripe = new THREE.MeshStandardMaterial({ color: '#5fb8a8', roughness: 0.6 });
    box(k, wm, 9, ROOM.h, 0.1, 0, ROOM.h / 2, ROOM.z0 - 0.05); box(k, wm, 9, ROOM.h, 0.1, 0, ROOM.h / 2, ROOM.z1 + 0.05); box(k, wm, 0.1, ROOM.h, 5, ROOM.x0 - 0.05, ROOM.h / 2, 0.5);
    // the right end wall with the chunk you go through (z -0.7..0.7, y 0.3..2.1)
    box(k, wm, 0.1, ROOM.h, 2.3, ROOM.x1 + 0.05, ROOM.h / 2, -1.85 + 0.0); box(k, wm, 0.1, ROOM.h, 2.3, ROOM.x1 + 0.05, ROOM.h / 2, 1.85 + 0.0);
    box(k, wm, 0.1, 0.3, 1.4, ROOM.x1 + 0.05, 0.15, 0); box(k, wm, 0.1, ROOM.h - 2.1, 1.4, ROOM.x1 + 0.05, 2.1 + (ROOM.h - 2.1) / 2, 0);
    W.wallChunk = box(k, wm, 0.1, 1.8, 1.4, ROOM.x1 + 0.05, 1.2, 0);
    W.wallHole = new THREE.Group(); W.sets[k].add(W.wallHole);
    { const sky = new THREE.Mesh(new THREE.PlaneGeometry(1.4 * S, 1.8 * S), new THREE.MeshBasicMaterial({ color: '#d8e8f4' })); sky.position.copy(at(k, ROOM.x1 + 0.3, 1.2, 0)); sky.rotation.y = -Math.PI / 2; W.wallHole.add(sky);
      for (let i = 0; i < 10; i++) { const sh = new THREE.Mesh(new THREE.BoxGeometry(0.12 * S, (0.15 + 0.25 * hash(i)) * S, (0.1 + 0.2 * hash(i + 1)) * S), wm); const a = i / 10 * 6.283; sh.position.copy(at(k, ROOM.x1 + 0.03, 1.2 + Math.sin(a) * 0.85, Math.cos(a) * 0.65)); sh.rotation.x = a; W.wallHole.add(sh); } }
    box(k, new THREE.MeshStandardMaterial({ color: '#ece4d2', roughness: 0.9 }), 9, 0.1, 5, 0, ROOM.h + 0.05, 0.5);
    box(k, stripe, 9, 0.1, 0.02, 0, 1.25, ROOM.z0 + 0.01); box(k, stripe, 0.02, 0.1, 5, ROOM.x0 + 0.01, 1.25, 0.5); box(k, stripe, 9, 0.1, 0.02, 0, 1.25, ROOM.z1 - 0.01);
    // ceiling light panels (cream, glowing)
    for (const x of [-3, 0, 3]) { const lp = new THREE.Mesh(new THREE.BoxGeometry(1.2 * S, 0.04 * S, 0.5 * S), new THREE.MeshStandardMaterial({ color: '#fff4e0', emissive: '#ffe6c0', emissiveIntensity: 0.9 })); lp.position.copy(at(k, x, ROOM.h - 0.02, 0.6)); W.sets[k].add(lp); }
    // the sinks: a counter on the back wall (x -4.3..-1.3), white basins, chrome taps, a long mirror
    box(k, new THREE.MeshStandardMaterial({ color: '#e9e6df', roughness: 0.35 }), 3.0, 0.08, 0.55, -2.8, 0.86, ROOM.z0 + 0.275);
    box(k, new THREE.MeshStandardMaterial({ color: '#8a7f72', roughness: 0.6 }), 3.0, 0.2, 0.05, -2.8, 0.75, ROOM.z0 + 0.53);
    for (const x of [-3.8, -2.8, -1.8]) { const bs = new THREE.Mesh(new THREE.SphereGeometry(0.2 * S, 24, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.15, side: THREE.DoubleSide })); bs.scale.set(1, 0.5, 0.8); bs.position.copy(at(k, x, 0.905, ROOM.z0 + 0.3)); W.sets[k].add(bs);
      const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * S, 0.018 * S, 0.22 * S, 10), new THREE.MeshStandardMaterial({ color: '#e4e8ee', metalness: 0.95, roughness: 0.12 })); tap.position.copy(at(k, x, 1.0, ROOM.z0 + 0.08)); W.sets[k].add(tap);
      const sp2 = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * S, 0.014 * S, 0.14 * S, 10), tap.material); sp2.rotation.x = Math.PI / 2; sp2.position.copy(at(k, x, 1.1, ROOM.z0 + 0.15)); W.sets[k].add(sp2); }
    put(k, D.mirror(3.0, 0.9), -2.8, 1.65, ROOM.z0 + 0.02);
    // the empty paper towel dispenser beside the dryer (the joke) and a sign
    put(k, D.paperDispenser(), ROOM.x0 + 0.02, 1.3, 1.6, Math.PI / 2);
    put(k, D.sign('BOYS', 'please dry your hands', 0.9, 0.42, '#1d5fd0'), ROOM.x0 + 0.03, 2.25, 0.6, Math.PI / 2);
    // the dryer
    W.dryer = D.handDryer(); W.dryerP = at(k, DRY.x, DRY.y, DRY.z); W.dryer.position.copy(W.dryerP); W.dryer.rotation.y = Math.PI / 2; W.dryer.scale.setScalar(1.6); W.sets[k].add(W.dryer);
    W.vent = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), new THREE.MeshStandardMaterial({ color: '#2a1a14', emissive: '#ff4a1a', emissiveIntensity: 0.2 })); W.vent.position.set(0, 0.04, 0.203); W.dryer.children[0].add(W.vent);
    W.dryer.updateMatrixWorld(true); W.nozzleW = W.dryer.children[0].localToWorld(v3(0, -0.24, 0.17)); W.grilleW = W.dryer.children[0].localToWorld(v3(0, 0.05, 0.22));
    // four stalls (fronts at z -0.5, partitions back to the wall), a toilet in each
    W.stalls = []; const cols = ['#3f8fd8', '#3f8fd8', '#3f8fd8', '#3f8fd8'];
    for (let i = 0; i < STALL.n; i++) { const x = STALL.x0 + i * STALL.w; const st = D.stall(STALL.w, ROOM.z0 * -1 + STALL.zf, 1.85, cols[i]); put(k, st, x, 0, STALL.zf); W.stalls.push(st);
      pfAt('toilet-2edbd9', k, x + STALL.w / 2, 0, -1.6, { ry: 0 }); }
    { const last = D.stall(STALL.w, ROOM.z0 * -1 + STALL.zf, 1.85); put(k, last, STALL.x0 + STALL.n * STALL.w, 0, STALL.zf); last.userData.door.visible = false; }
    spot(k, WK, [-1.0, 2.75, 2.4], [-2.6, 0.7, 0.0], qn('bkey', 170), { angle: 1.15 });
    point(k, WF, [0.5, 2.6, 1.2], qn('bfill', 3.5), 9);
    point(k, WF, [-3.6, 2.3, 2.2], qn('bfill2', 2.0), 5);
  }
  // ---- KANSAS: a wheat field to the horizon, a red barn and a farmhouse, fences, the tornado and its cloud
  { const k = 'kansas'; setG(k);
    const gT = tex(512, 512, (c, w, h) => { c.fillStyle = '#d4b45a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { c.fillStyle = i % 3 ? 'rgba(255,230,150,0.12)' : 'rgba(110,80,30,0.12)'; c.fillRect(hash(i) * w, hash(i + 3) * h, 2, 5); } }, [60, 60]);
    plane(k, new THREE.MeshStandardMaterial({ map: gT, roughness: 0.95 }), 900, 900, 0, 0, 0);
    { const list = []; for (let i = 0; i < 3000; i++) { const x = -90 + 180 * hash(i + 3), z = -100 + 150 * hash(i + 4); if (Math.hypot(x - FUN.x, z - FUN.z) < 9) continue; list.push({ x: ORG.kansas[0] * S + x * S, z: z * S, ry: hash(i + 5) * 6, s: 2.2 + 0.8 * hash(i + 6) }); }
      W.sets[k].add(pfMany('wheat-crop-7e08e6', list)); }
    pfAt('red-barn-d41683', k, -34, 0, -48, { ry: 0.6, s: 1.3 }); pfAt('gabled-farmhouse-c7534f', k, 30, 0, -60, { ry: -0.5, s: 1.2 });
    for (let i = 0; i < 12; i++) pfAt('wooden-fence-section-d72055', k, -40 + i * 3.0, 0, 10, { ry: 0 });
    pfAt('scarecrow-334079', k, -12, 0, 6, { ry: 0.4, s: 1.1 });
    for (let i = 0; i < 6; i++) pfAt('oak-tree-50ee7c', k, -70 + i * 28 + 6 * hash(i), 0, -95 - 10 * hash(i + 1), { s: 1.5 });
    W.funnel = D.funnel(72, 4.5, 30); W.funnel.position.copy(at(k, FUN.x, 0, FUN.z)); W.sets[k].add(W.funnel); W.funnel.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    W.deck = D.cloudDeck(170); W.deck.position.copy(at(k, FUN.x, 72, FUN.z)); W.sets[k].add(W.deck); W.deck.traverse((o) => { if (o.isMesh) { o.castShadow = false; } });
    spot(k, '#ffcf8e', [40, 60, 50], [-5, 0, -10], qn('kkey', 120), { angle: 0.9, dist: 160 });
  }
  W.tractor = prop(new THREE.Group()); { const t2 = pf('compact-tractor-35b84b', { s: 1.25 }); const bb = new THREE.Box3().setFromObject(t2); t2.position.sub(bb.getCenter(v3())); W.tractor.add(t2); }
  W.junk = [];
  { const add = (o, ud) => { const j = prop(new THREE.Group()); const bb = new THREE.Box3().setFromObject(o); o.position.sub(bb.getCenter(v3())); j.add(o); Object.assign(j.userData, ud); W.junk.push(j); return j; };
    add(pf('cow-base', { s: 1.0 }), { r: 10.5, h: 14, w: 2.0, ph: 2.2, sx: 1.3, sy: 0.7, sz: 0.9 });
    for (let i = 0; i < 4; i++) add(pf('hay-bale-079e8c', { s: 1.0 }), { r: 8 + 5 * hash(i + 1), h: 4 + 18 * hash(i + 2), w: 2.0 + 0.6 * hash(i), ph: i * 1.6, sx: 2 * hash(i + 3), sy: 1.5, sz: 1 });
    const plankM = new THREE.MeshStandardMaterial({ color: '#8a5a32', roughness: 0.8 });
    for (let i = 0; i < 5; i++) add(new THREE.Mesh(new THREE.BoxGeometry(2.2 * S, 0.06 * S, 0.22 * S), plankM), { r: 8 + 6 * hash(i + 11), h: 6 + 16 * hash(i + 12), w: 2.3, ph: i * 1.2 + 0.5, sx: 3, sy: 2, sz: 1 });
    add(new THREE.Mesh(new THREE.BoxGeometry(0.96 * S, 1.85 * S, 0.03 * S), new THREE.MeshStandardMaterial({ color: '#3f8fd8', roughness: 0.35, metalness: 0.15 })), { r: 9.5, h: 11, w: 2.1, ph: 4.0, sx: 2, sy: 3, sz: 1.5 });
    const ch = add(new THREE.Mesh(new THREE.BoxGeometry(0.1 * S, 1.8 * S, 1.4 * S), new THREE.MeshStandardMaterial({ color: '#f1e6cf', roughness: 0.5 })), { r: 8.5, h: 8, w: 2.3, ph: 0.8, sx: 1.5, sy: 2.5, sz: 1, chunk: true }); void ch; }
  // ---- the SEA: a battleship (bow +z), the turret, an escort destroyer, the open sea
  { const k = 'sea'; setG(k);
    const seaT = tex(512, 512, (c, w, h) => { const g2 = c.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, '#1f6fb8'); g2.addColorStop(1, '#2a86c8'); c.fillStyle = g2; c.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(255,255,255,${0.04 + 0.12 * hash(i)})`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 6 + 14 * hash(i + 3), 1.5); } }, [40, 40]);
    W.sea = plane(k, new THREE.MeshStandardMaterial({ map: seaT, roughness: 0.25, metalness: 0.1 }), 1600, 1600, 0, 0, 0);
    const hull = D.shipHull(160, 24); put(k, hull, 0, 0, 0);
    W.turret = D.turret16(); put(k, W.turret, TUR.x, TUR.y, TUR.z);
    { const t2 = D.turret16(); put(k, t2, 0, D.DECK + 3.2, TUR.z - 17); t2.scale.setScalar(0.92); const bb2 = new THREE.Mesh(new THREE.CylinderGeometry(4.3 * S, 4.5 * S, 3.2 * S, 40), new THREE.MeshStandardMaterial({ color: '#5a636e', roughness: 0.5, metalness: 0.4 })); bb2.position.copy(at(k, 0, D.DECK + 1.6, TUR.z - 17)); bb2.castShadow = bb2.receiveShadow = true; W.sets[k].add(bb2); }   // the superfiring turret behind
    { const t3 = D.turret16(); put(k, t3, 0, D.DECK, -66, Math.PI); }
    { const e = shipGl.scene.clone(true); const bb = new THREE.Box3().setFromObject(e), sz = bb.getSize(v3()); const len = Math.max(sz.x, sz.z); e.scale.setScalar(110 * S / len); e.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(e);
      e.position.copy(at(k, -120, 0, -60)).sub(v3((b2.min.x + b2.max.x) / 2 - 0, b2.min.y + 0.8 * S, (b2.min.z + b2.max.z) / 2)); e.rotation.y = 0.0; W.sets[k].add(e); }
    // a flag on the jack staff, life rings on the rails
    { const fg = new THREE.Mesh(new THREE.PlaneGeometry(2.4 * S, 1.4 * S), new THREE.MeshStandardMaterial({ map: T7.canvasTex(256, 150, (c, w, h) => { for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#c8202a'; c.fillRect(0, i * h / 13, w, h / 13 + 1); } c.fillStyle = '#1a3a8a'; c.fillRect(0, 0, w * 0.42, h * 7 / 13); for (let i = 0; i < 30; i++) { c.fillStyle = '#fff'; c.fillRect(6 + (i % 6) * 17, 6 + Math.floor(i / 6) * 15, 4, 4); } }), side: THREE.DoubleSide, roughness: 0.7 }));
      fg.position.copy(at(k, 0, D.DECK + 8, 78.5)); fg.rotation.y = Math.PI / 2; W.sets[k].add(fg); box(k, new THREE.MeshStandardMaterial({ color: '#d0d4d8' }), 0.1, 9, 0.1, 0, D.DECK + 4.5, 79.5); }
    for (const z of [20, 30, 44]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.35 * S, 0.09 * S, 10, 24), new THREE.MeshStandardMaterial({ color: '#ff5a1a', roughness: 0.6 })); r.position.copy(at(k, 11.65, D.DECK + 0.8, z)); r.rotation.y = Math.PI / 2; W.sets[k].add(r); }
    spot(k, '#ffd8a8', [40, 60, 70], [0, 0, 30], qn('skey', 140), { angle: 0.7, dist: 160 });
    point(k, WF, [8, D.DECK + 6, 30], qn('sfill', 4), 30);
  }
  W.turret.updateMatrixWorld(true);
  { W.turret.barrels.forEach((b) => { b.rotation.x = 0.07; }); W.turret.updateMatrixWorld(true); W.muzzleLoad = W.turret.muzzle(2, 18.2);
    W.turret.barrels.forEach((b) => { b.rotation.x = -0.2; }); W.turret.updateMatrixWorld(true); W.muzzleW = W.turret.muzzle(2, 18.6); W.muzzles = [0, 1, 2].map((i) => W.turret.muzzle(i, 18.6));
    W.barrelDir = W.turret.muzzle(2, 19).sub(W.turret.muzzle(2, 18)).normalize(); W.turret.barrels.forEach((b) => { b.rotation.x = 0.07; }); }
  W.cut = prop(new THREE.Group());   // (spare)
  W.hat = prop(new THREE.Group());
  // ---- the PARKING LOT: asphalt, bays, the school's front, a row of cars; the principal's sedan in the middle with its sign
  { const k = 'lot'; setG(k);
    const lt = X.lotTex(); lt.wrapS = lt.wrapT = THREE.RepeatWrapping; lt.repeat.set(10, 10);
    plane(k, new THREE.MeshStandardMaterial({ map: lt, roughness: 0.85 }), 400, 400, 0, 0, 0);
    const lines = X.bayLines(9, 3.0 * S, 5.5 * S); lines.position.copy(at(k, 0, 0.005, -10.8)); W.sets[k].add(lines);
    // the school: a brick front with windows, the entrance, the name
    const brick = tex(512, 256, (c, w, h) => { c.fillStyle = '#b4553a'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(235,220,200,0.6)'; c.lineWidth = 2; for (let y = 0; y < h; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); for (let x = (y / 16) % 2 ? 0 : 16; x < w; x += 32) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 16); c.stroke(); } } }, [10, 4]);
    box(k, new THREE.MeshStandardMaterial({ map: brick, roughness: 0.85 }), 70, 11, 8, 0, 5.5, -26);
    const winM = new THREE.MeshStandardMaterial({ color: '#9fc6e0', roughness: 0.1, metalness: 0.4, emissive: '#2a3a48', emissiveIntensity: 0.2 });
    for (let i = 0; i < 14; i++) for (const y of [3, 7.5]) { if (Math.abs(i - 6.5) < 1 && y === 3) continue; box(k, winM, 2.6, 2.0, 0.1, -30 + i * 4.6, y, -21.95); }
    box(k, new THREE.MeshStandardMaterial({ color: '#2a3036', roughness: 0.3, metalness: 0.4 }), 5, 3.2, 0.15, 0, 1.6, -21.9);
    put(k, D.sign('LINCOLN HIGH SCHOOL', null, 16, 1.4, '#16305a', '#ffd84a'), 0, 9.9, -21.85);
    pfAt('oak-tree-50ee7c', k, -24, 0, -19, { s: 1.2 }); pfAt('oak-tree-50ee7c', k, 24, 0, -19, { s: 1.2 });
    put(k, D.reserved(), CAR0.x, 0, CAR0.z - 3.0);
    // the cars: the principal's black sedan in the middle bay, others either side
    const names = Object.keys(cars); const colsC = ['#15171c', '#d82a2a', '#2a6ad8', '#f2f2ee', '#f0c020', '#2aa860', '#8a4ad8', '#ff7a1a', '#c8ccd2'];
    W.cars = [];
    const bays = [0, -1, 1, -2, 2, -3, 3, -4, 4];
    bays.forEach((b, i) => { const nm = i === 0 ? 'sedan' : names.filter((x) => x !== 'sedan')[i % 9]; const car = carOf(cars, nm, 4.6 * S, colsC[i]); const p0 = at(k, b * 3.0, 0, CAR0.z); car.position.copy(p0); const ry = Math.PI / 2; car.rotation.y = ry; W.sets[k].add(car);
      const burnt = []; car.traverse((m) => { if (m.isMesh && m.material && m.material.color) { m.userData.c0 = m.material.color.clone(); burnt.push(m); } });
      Object.assign(car.userData, { p0, ry, k: Math.abs(b) - (i ? 1 : 0) + (b < 0 ? 0.5 : 0), dx: b * 2.5 + (hash(i) - 0.5) * 2, dz: (hash(i + 1) - 0.3) * 5, fx: (hash(i + 2) - 0.5) * 4, fy: (hash(i + 3) - 0.5) * 3, fz: (hash(i + 4) - 0.5) * 4, col: colsC[i], burnt });
      W.cars.push(car); });
    // a few far cars by the school
    for (let i = 0; i < 6; i++) { const car = carOf(cars, names[(i + 3) % names.length], 4.6 * S, colsC[(i + 4) % colsC.length]); car.position.copy(at(k, -24 + i * 9, 0, -17)); car.rotation.y = Math.PI / 2; W.sets[k].add(car); }
    spot(k, '#ffd29a', [-30, 45, 40], [0, 0, -8], qn('lkey', 140), { angle: 0.7, dist: 140 });
  }
  W.tie = prop(new THREE.Group());
  W.boomL = new THREE.PointLight('#ff8a2a', 0, 60 * S, 1.6); scene.add(W.boomL);
  // ---- villagers: Stinky in the bathroom; Gulliver and Apollo on deck
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * avH }); scene.add(v.root); v.root.visible = false; return v; });
  [W.stinky, W.gull, W.apollo] = W.vill;
  // the seated root height for the floor sit
  { const c = W.you; rs(c); c.root.scale.setScalar(LSC); sitPose(c, 1, 0.25); c.root.updateMatrixWorld(true); const bb = new THREE.Box3(); c.root.traverse((o) => { if (o.isMesh) bb.expandByObject(o); }); W.floorSitY = -bb.min.y + 0.005 * S; }
  // ---- the paths
  W.flyB = flyBath; W.orb = orbAt;
  { const e0 = FUN.clone(); void e0; W.th0 = Math.PI * 0.62; }
  W.kStart = Lk(-26, 5, 16);
  W.flyK = flyKansas;
  { const p = flyKansas(T.hit + 0.4).p; W.spinCam = p.clone().add(M(-6, 2.0, 9)); }
  // ---- effects
  W.sparks = TB.sparks(scene, 600); W.dust = TB.dustSprites(scene, 500); W.debris = TB.debris(scene, 1100);
  W.fire = B.fireSprites(scene, 1000); W.smoke = B.smokeSprites(scene, 400);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  // compile every set up front (no white / half-built frame at a cut)
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; }); W.props.forEach((o) => { o.visible = true; }); W.vill.forEach((v) => { v.root.visible = true; }); W.cast.forEach((c) => { c.root.visible = true; });
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep857 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, x]) => typeof x === 'number').map(([k, x]) => [k, +(+x).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  console.warn('cars ' + Object.keys(cars).join(','));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, 1.0, T);
}
