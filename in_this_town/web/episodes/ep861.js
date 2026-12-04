// ep861: remake of Liam3d "How You Never Take Another Math Test" (YouTube Short SS6_ZxxokpM, 52.5 s) on the reference's own audio, 9:16.
// You dig a hole under your desk to skip the maths test: a secret dirt room (a blue bean pouf, a braided rug, string lights, a
// crate). The teacher's footsteps above make the dirt cave in, so you prop the roof up with columns of textbooks. She hears the
// scraping and walks to your desk; you dig only while her marker squeaks on the board. She spots the hole and bends to look: you
// push her in (impact frame) and slam the floor tile back (impact frame, a grey world, the tile in colour). She screams, the
// class turns round: you pile every backpack on the tile. The principal walks in: you dress the science skeleton in her glasses
// and cardigan at the board, and he nods from the hallway. She digs at the roof with a ruler: you stack the desks on the tile.
// You never take another maths test.
// One world: the classroom at y = 0, the dirt room right under your desk (floor 2.65 m down), so the cross-section shots are real
// cuts (the shot's cut flag hides what stands in front of the cut plane z = CUTZ). Every character is a pure function of t; shots
// only move the camera. Light: the sun through the windows (a shadowed key), the strip lights, the dirt room's warm shadowed
// spot and its bulbs, warm / cool rims; dust motes in both rooms. Vivid and clear: no Ponlai, no accumulation (--samples 1).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (metres)  ?cut=1 forces the cut  ?nocm=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { installColorMono } from '../engine/colormono.js';
import * as T7 from '../engine/toaster769.js';
import * as SC from '../engine/school771.js';
import * as B from '../engine/toast847.js';
import * as X from '../engine/unh770.js';
import * as D from '../engine/math861.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep861';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93, LSC = qn('lsc', 1.1);
const AV = { you: 'farm_bacon_dad_suit', teach: 'farm_ms_henderson', prin: 'farm_suit_candidate' };
const KIDS = ['farm_ep36_host_a', 'farm_marcus', 'farm_tv_coach', 'farm_daniel', 'farm_ethan', 'farm_noah', 'farm_chloe', 'farm_maya'];

// ---- the layout (metres)
const CEIL = 3.0, FLOOR2 = -2.65, SLAB = -0.35, CUTZ = 0.9;
const CAVE = { x0: -1.2, x1: 3.4, z0: -2.6, z1: CUTZ };
const HOLE = { x: 1.2, z: 0, r: 0.3 };
const COLS = [-2.9, -1.75, -0.6, 0.45, 1.95, 3.1], ROWS = [-1.5, -0.2, 1.1];
const MYDESK = v3(0.45, 0, -0.2);
const BOARD = v3(-0.3, 0, -2.95);       // where the teacher stands to write
const SKEL = v3(1.55, 0, -3.0);
const DOOR = { x: 4.0, z: -2.4 };
const BEAN = v3(1.0, FLOOR2, 0.12);
const CRATE = v3(2.75, FLOOR2, -1.75);
const PIT = v3(-0.1, FLOOR2, -1.55);
const STACKS = [[-0.85, -2.25], [3.05, -2.25], [-0.85, 0.5], [3.05, 0.5]];
const BAGS = 6, NDESK = 5;

// ---- light
const BASE = { ...DAY, ...P({ top: '#4a8ede', horizon: '#d4e8f6', haze: '#dbe9f2', sunColor: '#fff0d8', hemiSky: '#fff4e6', hemiGround: '#6a5a48' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.24), contrast: qn('con', 1.1), clarity: qn('cla', 0.3), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0,
  sunDir: v3(-0.6, 0.62, 0.3), sunI: 0, hemiI: qn('hemi', 0.55), amb: 0.05, envI: 0.45, bounce: 0.3, exposure: qn('ex', 1.0) };
const ENV = { class: { ...BASE }, cave: { ...BASE, hemiI: qn('chemi', 0.32), exposure: qn('cex', 1.05) }, cut: { ...BASE, hemiI: 0.45, exposure: qn('kex', 1.02) } };
const RIM = { warm: '#ffb27a', cool: '#8ec8ff' };

// ---- helpers (ep847's rig helpers)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const A = (x, y, z) => M(x, y, z);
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
function armsUp(c, k = 1, spread = 2.6) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0, 0, c.sx[s] * spread * k); c.elbow[s].rotation.x = -0.3 * k; } }
function kneelPose(c, k = 1) { c.legs.forEach((l, i) => { l.rotation.x = i ? -1.5 * k : -0.05 * k; }); c.knee?.forEach((n, i) => { n.rotation.x = (i ? 1.5 : 1.55) * k; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.95 * k; c.torso.rotation.x = 0.35 * k; }
function hold(o, c, side, off = v3(0, 0, 0), q = null) { const h = handOf(c, side); o.visible = true; o.position.copy(h).add(off); if (q) o.quaternion.copy(q); return h; }
const qYaw = (y) => new THREE.Quaternion().setFromEuler(new THREE.Euler(0, y, 0));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
// walking along a polyline (metres) between t0 and t1: position, yaw and a leg / arm swing (cadence steps a second)
function walk(c, pts, t0, t1, t, { cad = 2.0, sc = LSC, run = false } = {}) {
  const u = clamp((t - t0) / (t1 - t0)), L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = pts[i].distanceTo(pts[i - 1]); L.push(d); tot += d; }
  let s = easeInOut(u) * tot, i = 0; while (i < L.length - 1 && s > L[i]) { s -= L[i]; i++; }
  const a = pts[i], b = pts[i + 1], p = lp3(a, b, L[i] ? s / L[i] : 0);
  stand(c, A(p.x, p.y, p.z), yawTo(a, b), sc);
  const moving = u > 0 && u < 1, ph = (t - t0) * cad * Math.PI, amp = moving ? (run ? 0.75 : 0.42) * Math.min(1, Math.min(u, 1 - u) * 8) : 0;
  c.legs[0].rotation.x = Math.sin(ph) * amp; c.legs[1].rotation.x = -Math.sin(ph) * amp;
  c.knee?.forEach((n, j) => { n.rotation.x = Math.max(0, (j ? -1 : 1) * Math.sin(ph) * amp * 1.2); });
  c.arms[0].rotation.x = -Math.sin(ph) * amp * 0.8; c.arms[1].rotation.x = Math.sin(ph) * amp * 0.8;
  c.root.position.y += Math.abs(Math.cos(ph)) * amp * 0.05 * S; if (run) c.torso.rotation.x = 0.2;
  return { p, u, step: Math.floor((t - t0) * cad) };
}
// the world position of a seat: a desk's chair (desk at d), facing the board (-z)
const chairAt = (d) => A(d.x, W.seatY, d.z + W.chairDZ);

// ---- the timeline: word times from the reference's audio (tools/ep861/prep.py)
let T = {};
function timeline() {
  const ws = ctx.TL.words.map(([s, e, w]) => ({ s, e, w: w.toLowerCase() }));
  const at = (w, n = 1) => { let k = 0; for (const x of ws) if (x.w === w && ++k === n) return x.s; throw new Error('no word ' + w + ' #' + n); };
  const en = (w, n = 1) => { let k = 0; for (const x of ws) if (x.w === w && ++k === n) return x.e; throw new Error('no word ' + w); };
  T = { end: ctx.dur,
    to: at('to'), have: at('have'), but1: at('but', 1), walking: at('walking'), footsteps: at('footsteps'), cave: at('cave'), so1: at('so', 1),
    stacks: at('stacks'), textbooks: at('textbooks'), finally: at('finally'), use: at('use'),
    but2: at('but', 2), hears: at('hears'), scraping: at('scraping'), starts: at('starts', 1), straight: at('straight'), desk2: at('desk', 2), so2: at('so', 2),
    writes: at('writes'), hiding: at('hiding'), squeak: at('squeak'), marker: at('marker'), markerE: en('marker'),
    but3: at('but', 3), spots: at('spots'), giant: at('giant'), bends: at('bends'), look: at('look'), so3: at('so', 3), push: at('push'), slam: at('slam'), tile: at('tile'), top1: at('top', 1), trapping: at('trapping'), room2: at('room', 2),
    but4: at('but', 4), screaming: at('screaming'), everybody: at('everybody'), turns: at('turns'), so4: at('so', 4), pile: at('pile'), backpack: at('backpack'), top2: at('top', 2), muffling: at('muffling'),
    but5: at('but', 5), principal: at('principal'), walks: at('walks'), notices: at('notices'), gone: at('gone'), so5: at('so', 5), dress: at('dress'), skeleton: at('skeleton'), glasses: at('glasses'), sweater: at('sweater'), fooling: at('fooling'), hallway: at('hallway'),
    but6: at('but', 6), grabs: at('grabs'), ruler: at('ruler'), digging: at('digging'), out: at('out'), so6: at('so', 6), stack: at('stack'), desk3: at('desk', 3), making: at('making'), never1: at('never', 1), opens: at('opens'), and9: at('never', 2) - 0.5, math2: at('math', 2) };
  Object.assign(T, {
    holeOpen: 0.55, drop: 1.18, plop: T.have + 0.25, fall: T.cave + 0.05, climb: T.straight - 0.35, seated: T.desk2 - 0.15,
    pushHit: T.push + 0.12, land: T.push + 0.62, slamHit: T.slam + 0.06, bagsT0: T.pile + 0.15, desksT0: T.stack + 0.1,
  });
}

// ---- the shots: [name, start, cut?, camera(u, t)]
function shots() {
  const Sx = []; const add = (name, t0, cut, cam) => Sx.push({ name, t0: () => t0(), t1: () => 0, f: cam, cut });
  const cv = (px, py, pz, lx, ly, lz, fov, dx = 0, dy = 0, dz = 0) => (u) => ({ pos: A(px + dx * u, py + dy * u, pz + dz * u), look: A(lx, ly, lz), fov });
  add('dig', () => 0, false, cv(1.35, 1.4, 1.6, 1.2, 0.3, -0.3, qn('dgf', 62), -0.1, -0.05, -0.08));
  add('under', () => T.drop - 0.12, false, cv(2.05, 1.15, 1.0, 1.2, -0.2, 0.0, 66, 0.05, 0, 0));
  add('tunnel', () => T.to - 0.03, false, cv(0.6, FLOOR2 + 1.4, 0.75, 1.6, FLOOR2 + 0.9, -2.3, 70, 0.1, 0, -0.1));
  add('room', () => T.have - 0.04, false, cv(2.7, FLOOR2 + 1.45, -2.2, 1.0, FLOOR2 + 0.6, 0.1, 70, -0.15, 0.03, 0.05));
  add('split', () => T.but1 - 0.04, true, cv(1.1, -0.6, 3.3, 1.1, -0.75, -0.6, qn('spf', 74), 0.15, 0, 0));
  add('cavein', () => T.cave - 0.04, false, cv(-0.3, FLOOR2 + 1.4, -2.0, 1.0, FLOOR2 + 0.6, 0.1, 68, 0.05, 0, 0.1));
  add('books', () => T.so1 - 0.04, false, cv(2.4, FLOOR2 + 1.4, 0.8, -0.6, FLOOR2 + 0.95, -0.9, 74, 0.15, 0, 0));
  add('books2', () => T.textbooks - 0.04, false, cv(-0.2, FLOOR2 + 1.4, 0.8, 2.8, FLOOR2 + 0.95, -0.9, 74, -0.15, 0, 0));
  add('hear', () => T.but2 - 0.04, true, cv(0.6, -0.5, 3.3, 0.6, -0.7, -0.8, 74));
  add('board', () => T.hears - 0.1, false, cv(1.35, 1.45, -1.55, -0.2, 1.3, -3.0, 58, 0, 0, -0.1));
  add('scramble', () => T.climb - 0.05, false, cv(2.55, 0.75, 1.0, 0.75, 0.55, -0.35, 66, -0.1, 0, 0));
  add('split2', () => T.so2 - 0.04, true, cv(0.7, -0.45, 3.3, 0.5, -0.7, -1.6, qn('s2f', 76), -0.1, 0, 0));
  add('spot', () => T.but3 - 0.04, false, cv(2.1, 0.38, 1.05, 1.05, 0.55, -0.6, 66, -0.08, 0, 0));
  add('peek', () => T.giant + 0.25, false, cv(1.25, -1.5, 0.12, 1.2, 1.2, -0.45, 66));
  add('push', () => T.so3 - 0.04, false, cv(2.7, 1.4, 0.25, 1.15, 0.95, -0.9, 62));
  add('fall', () => T.push + 0.42, false, cv(2.5, FLOOR2 + 0.9, -1.8, 1.05, FLOOR2 + 0.8, 0.1, 68));
  add('slam', () => T.slam - 0.32, false, cv(1.3, 1.95, -1.75, 1.15, 0.2, 0.3, 60, 0, 0, 0.05));
  add('trapped', () => T.top1 - 0.06, true, cv(1.15, -0.75, 3.1, 1.1, -1.05, -0.5, 72));
  add('scream', () => T.but4 - 0.04, false, cv(2.3, FLOOR2 + 1.55, -1.6, 1.05, FLOOR2 + 1.7, 0.05, 70));
  add('turn', () => T.screaming + 0.35, false, cv(3.65, 1.45, 0.95, 0.6, 0.9, -1.1, 66));
  add('pile', () => T.so4 - 0.04, false, cv(2.3, 1.45, 1.95, 0.5, 0.8, 0.3, 62, -0.1, 0, -0.05));
  add('muffle', () => T.muffling - 0.04, true, cv(1.2, -0.55, 3.3, 1.15, -0.8, -0.6, 74));
  add('principal', () => T.but5 - 0.04, false, cv(0.9, 1.55, -2.05, 4.0, 1.25, -2.4, 58));
  add('gone', () => T.notices - 0.04, false, (u) => ({ pos: A(3.1, 1.55, -1.45), look: A(lerp(-1.6, -0.4, easeInOut(u)), 1.05, -3.0), fov: 62 }));
  add('dress', () => T.so5 - 0.04, false, cv(2.6, 1.45, -1.9, 1.3, 1.2, -3.0, 60, -0.05, 0, 0));
  add('fool', () => T.fooling - 0.04, false, cv(1.05, 1.55, -3.3, 4.3, 1.35, -2.25, 58));
  add('ruler', () => T.but6 - 0.04, false, (u, t) => { const k = smooth(T.ruler + 0.1, T.digging - 0.1, t); return { pos: A(0.3, FLOOR2 + 1.5, -2.35), look: lp3(A(2.4, FLOOR2 + 0.9, -1.4), A(1.05, FLOOR2 + 1.45, 0.05), k), fov: 70 }; });
  add('desks', () => T.so6 - 0.04, false, cv(3.0, 1.5, 2.45, 1.15, 1.05, 0.0, 64, -0.1, 0, 0));
  add('desks2', () => T.making - 0.04, false, (u) => { const a = lerp(-0.55, -0.2, u); return { pos: A(1.15 + Math.sin(a) * 3.3, 1.7, 0.2 + Math.cos(a) * 3.0), look: A(1.15, 1.45, -0.2), fov: 70 }; });
  add('end', () => T.and9, false, cv(1.25, 1.12, 3.15, 1.2, 1.2, 0.4, 64, 0, 0, -0.12));
  add('final', () => T.math2 - 0.08, true, cv(1.2, -0.2, 3.35, 1.15, -0.45, -0.6, 80));
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ================================================================ the world as a function of t
// ---- you
function poseYou(t) {
  const c = W.you, R = W.R, Lh = W.L;
  W.yourBag.visible = true; W.yourBag.position.copy(A(MYDESK.x - 0.42, 0, MYDESK.z + 0.1)); W.yourBag.rotation.y = 0.3;
  if (t < T.drop) {   // digging at the floor beside the desk
    const k0 = smooth(0.08, 0.3, t); stand(c, A(HOLE.x + 0.02, 0, HOLE.z - 0.62), 0);
    if (t < 0.12) { armsUp(c, 0.9); face(c, 'grin', t, 0.4); return; }
    kneelPose(c, k0); c.torso.rotation.x = 0.55 * k0;
    for (const s of [0, 1]) { const ph = t * 16 + s * Math.PI, hp = A(HOLE.x + (s ? -0.12 : 0.12), 0.02 + 0.12 * Math.max(0, Math.sin(ph)), HOLE.z - 0.1 - 0.12 * Math.cos(ph)); reach(c, s, hp, v3(W.sd(s) * 0.5, -1, 0.2)); }
    face(c, 'focused', t, 0.4); lookAtP(c, A(HOLE.x, 0, HOLE.z), 0.8);
    return;
  }
  if (t < T.to) {     // dropping in
    const u = clamp((t - T.drop) / 0.3); stand(c, A(HOLE.x, lerp(0, -1.4, u * u), HOLE.z), Math.PI); armsUp(c, 0.7 * u); face(c, 'grin', t, 0.4, { noBlink: true }); return;
  }
  if (t < T.have) {   // the tunnel: digging the back wall (the room is bare earth)
    stand(c, A(1.6, FLOOR2, -2.08), Math.PI); c.torso.rotation.x = 0.25;
    for (const s of [0, 1]) { const ph = t * 13 + s * Math.PI, hp = A(1.6 + (s ? -0.15 : 0.15), FLOOR2 + 1.05 + 0.18 * Math.sin(ph), -2.5 + 0.06 * Math.cos(ph)); reach(c, s, hp, v3(W.sd(s) * 0.6, -1, 0)); }
    face(c, 'focused', t, 0.2); return;
  }
  if (t < T.so1) {    // the room: plop onto the pouf, relax; then flinch at each step above; the cave-in
    sitBean(c, t, T.plop);
    if (t < T.but1) { armsBehindHead(c, smooth(T.plop + 0.2, T.plop + 0.6, t)); face(c, 'happy', t, 0.5); }
    else if (t < T.fall) { const st = stepHit(t); c.torso.rotation.x -= 0.1 * st; lookAtP(c, A(1.0, SLAB, -0.3), 0.9); face(c, st > 0.2 ? 'nervous' : 'skeptic', t, 0.5); if (st > 0.2) armsUp(c, 0.25 * st, 1.2); }
    else { const k = smooth(T.fall, T.fall + 0.12, t); armsUp(c, k, 2.4); c.torso.rotation.x = -0.15 * k; face(c, 'scream', t, 0.3, { noBlink: true }); }
    return;
  }
  if (t < T.but2) {   // the book columns: walk between them placing books
    const order = [0, 2, 1, 3], dur = (T.but2 - 0.15 - T.so1) / 4, i = Math.min(3, Math.floor((t - T.so1) / dur)), s0 = STACKS[order[i]];
    const tl = (t - T.so1) - i * dur, at = A(s0[0] + (s0[0] < 1 ? 0.48 : -0.48), FLOOR2, s0[1] + (s0[1] < 0 ? 0.32 : -0.32));
    const prev = i ? STACKS[order[i - 1]] : [1.1, -0.2], from = A(prev[0] + (prev[0] < 1 ? 0.48 : -0.48), FLOOR2, prev[1] + (prev[1] < 0 ? 0.32 : -0.32));
    const mv = clamp(tl / 0.35); const p = lp3(i ? from : A(1.1, FLOOR2, -0.15), at, easeInOut(mv));
    stand(c, p, yawTo(p, A(s0[0], 0, s0[1]))); if (mv < 1) { const ph = tl * 6 * Math.PI; c.legs[0].rotation.x = Math.sin(ph) * 0.4; c.legs[1].rotation.x = -Math.sin(ph) * 0.4; }
    const k = stackK(order[i], t), top = Math.min(W.stack[order[i]].heightAt(k), 1.75);
    const hy = FLOOR2 + Math.max(0.85, top + 0.12) + 0.06 * Math.sin(t * 22);
    for (const s of [0, 1]) reach(c, s, A(s0[0] + (s ? -0.14 : 0.14) * Math.cos(c.root.rotation.y), hy, s0[1] + (s0[1] < 0 ? 0.13 : -0.13)), v3(W.sd(s) * 0.5, -1, 0.3));
    W.carry.visible = true; W.carry.position.copy(handOf(c, R).lerp(handOf(c, Lh), 0.5)).add(A(0, 0.03, 0)); W.carry.rotation.y = c.root.rotation.y;
    face(c, 'focused', t, 0.3); lookAtP(c, A(s0[0], FLOOR2 + top, s0[1]), 0.7);
    return;
  }
  if (t < T.climb) {  // scraping at the dirt wall (the teacher hears it)
    stand(c, A(0.2, FLOOR2, -2.05), Math.PI); c.torso.rotation.x = 0.2;
    for (const s of [0, 1]) reach(c, s, A(0.2 + (s ? 0.16 : -0.16), FLOOR2 + 1.1 + 0.08 * Math.sin(t * 14 + s * 3), -2.5 + 0.05 * Math.cos(t * 14 + s * 3)), v3(W.sd(s) * 0.5, -1, 0));
    face(c, 'focused', t, 0.3); return;
  }
  if (t < T.seated) { // up the ladder, out of the hole, into the chair
    const u = clamp((t - T.climb) / (T.seated - T.climb));
    if (u < 0.45) { const v = u / 0.45; stand(c, A(HOLE.x, lerp(FLOOR2 + 0.3, -0.2, v), lerp(-0.42, -0.12, v)), Math.PI); for (const s of [0, 1]) reach(c, s, A(HOLE.x + (s === W.L ? 0.16 : -0.16), lerp(FLOOR2 + 1.6, 0.6, v) + 0.12 * Math.sin(v * 20 + s * 3), lerp(-0.72, -0.36, v)), v3(0, -1, 0.3)); c.legs[0].rotation.x = -0.6 * Math.max(0, Math.sin(v * 20)); c.legs[1].rotation.x = -0.6 * Math.max(0, -Math.sin(v * 20)); }
    else { const v = (u - 0.45) / 0.55, seat = chairAt(MYDESK), p = lp3(A(HOLE.x, 0, HOLE.z), seat.clone().divideScalar(S).setY(0).multiplyScalar(1), 0); void p;
      const from = A(HOLE.x, 0, HOLE.z), to = A(MYDESK.x, 0, MYDESK.z + W.chairDZ); stand(c, lp3(from, to, easeOut(v)), Math.PI); c.root.position.y = lerp(0.1 * S, 0, v);
      sitPose(c, smooth(0.3, 1, v)); c.torso.rotation.x = -0.1; armsDown(c); }
    face(c, 'nervous', t, 0.3, { noBlink: true }); return;
  }
  if (t < T.so2) {    // seated, innocent; the bag over the hole
    sitDesk(c); handsOnDesk(c); face(c, 'smug', t, 0.5); lookAtP(c, W.teach.root.position.clone().add(A(0, 1.55, 0)), 0.8);
    W.yourBag.position.copy(A(HOLE.x - 0.12, 0, HOLE.z - 0.05)); W.yourBag.rotation.y = -0.4; return;
  }
  if (t < T.but3) {   // the pit: digging only while she writes
    const dig = W.writing(t); stand(c, A(PIT.x + 0.45, FLOOR2, PIT.z + 0.2), -2.1); kneelPose(c, 1); c.torso.rotation.x = 0.6;
    for (const s of [0, 1]) { const ph = t * 14 + s * Math.PI; reach(c, s, A(PIT.x + (s ? -0.1 : 0.1), FLOOR2 + 0.04 + 0.12 * Math.max(0, Math.sin(ph)) * dig, PIT.z + 0.05 * Math.cos(ph) * dig), v3(W.sd(s) * 0.5, -1, 0.2)); }
    face(c, dig > 0.5 ? 'focused' : 'nervous', t, 0.3, { noBlink: dig < 0.5 }); if (dig < 0.5) lookAtP(c, A(0.3, SLAB, -1.0), 0.9);
    W.yourBag.position.copy(A(HOLE.x - 0.12, 0, HOLE.z - 0.05)); return;
  }
  if (t < T.so3) {    // back in the chair (she spots the hole; the bag knocked aside)
    sitDesk(c); handsOnDesk(c); face(c, t < T.bends ? 'nervous' : 'shocked', t, 0.5, { noBlink: t > T.bends }); lookAtP(c, W.teach.root.position.clone().add(A(0, 1.2, 0)), 0.8);
    W.yourBag.position.copy(A(HOLE.x - 0.25, 0, HOLE.z + 0.48)); W.yourBag.rotation.y = 0.9; return;
  }
  W.yourBag.position.copy(A(HOLE.x - 0.25, 0, HOLE.z + 0.48)); W.yourBag.rotation.y = 0.9;
  if (t < T.slam - 0.35) {   // up and the push
    const u = clamp((t - T.so3) / (T.pushHit - T.so3)); const p0 = A(MYDESK.x, 0, MYDESK.z + W.chairDZ), p1 = A(HOLE.x - 0.05, 0, HOLE.z - 1.3);
    stand(c, lp3(p0, p1, easeOut(u)), lerp(Math.PI, 0.55, u)); if (u < 0.4) sitPose(c, 1 - u / 0.4);
    const ext = smooth(T.pushHit - 0.1, T.pushHit, t); c.torso.rotation.x = 0.35 * ext;
    for (const s of [0, 1]) reach(c, s, L2W(c, (s ? -0.18 : 0.18) * W.sd(s) * -1 * -1, 1.25, lerp(0.25, 0.62, ext)), v3(W.sd(s) * 0.6, -1, 0));
    face(c, ext > 0.5 ? 'fury' : 'angry', t, 0.4, { noBlink: true }); return;
  }
  if (t < T.trapping) {      // the slam, then smug, arms crossed
    const lid = W.lidPose(t), lp = lid.p; const crouch = t < T.slamHit + 0.25 ? 1 : 1 - smooth(T.slamHit + 0.25, T.slamHit + 0.7, t);
    stand(c, A(HOLE.x - 0.1, 0, HOLE.z + 0.7), Math.PI - 0.15); kneelPose(c, 0.85 * crouch);
    if (t < T.slamHit + 0.2) { for (const s of [0, 1]) reach(c, s, lp.clone().add(A((s ? -0.22 : 0.22), 0.03, 0.22)), v3(W.sd(s) * 0.5, -1, 0.2)); }
    else crossArms(c, smooth(T.slamHit + 0.5, T.slamHit + 0.9, t));
    face(c, t < T.slamHit + 0.4 ? 'fury' : 'smug', t, 0.4); lookAtP(c, A(HOLE.x, 0, HOLE.z), 0.7); return;
  }
  if (t < T.so4) {    // standing on watch by the tile; the class turns round
    stand(c, A(HOLE.x - 0.1, 0, HOLE.z + 0.72), Math.PI - 0.15); crossArms(c, t < T.everybody ? 1 : 1 - smooth(T.everybody, T.everybody + 0.2, t));
    face(c, t < T.everybody ? 'smug' : 'nervous', t, 0.4, { noBlink: t > T.everybody }); if (t > T.everybody) lookAtP(c, A(0.5, 1.3, -1.5), 0.8); return;
  }
  if (t < T.but5) {   // every backpack onto the tile
    stand(c, A(HOLE.x - 0.62, 0, HOLE.z + 0.55), 2.2);
    const k = bagIdx(t), ph = k.f; const L = A(HOLE.x - 1.0, 0.05, HOLE.z + 0.75);
    if (ph < 0.45) { c.torso.rotation.x = 0.45 * Math.sin(ph / 0.45 * Math.PI / 2); for (const s of [0, 1]) reach(c, s, lp3(L2W(c, 0, 1.0, 0.35), L.clone().add(A(0, 0.25, 0)), Math.sin(ph / 0.45 * Math.PI / 2)), v3(W.sd(s) * 0.5, -1, 0.3)); }
    else { const v = (ph - 0.45) / 0.55; c.torso.rotation.x = -0.15 * Math.sin(v * Math.PI); c.root.rotation.y = lerp(2.2, 1.0, v); for (const s of [0, 1]) reach(c, s, L2W(c, 0, lerp(1.1, 1.65, v), lerp(0.35, 0.55, v)), v3(W.sd(s) * 0.5, -1, 0)); }
    face(c, 'focused', t, 0.4); return;
  }
  if (t < T.so5) {    // whistling innocently by the pile
    stand(c, A(HOLE.x - 0.65, 0, HOLE.z + 0.6), 1.9); crossArms(c, 0.0); handsBehind(c); face(c, 'nervous', t, 0.4); lookAtP(c, A(DOOR.x, 1.6, DOOR.z), 0.8); return;
  }
  if (t < T.fooling) {   // run to the skeleton; the glasses and the cardigan on
    const arr = T.skeleton - 0.1; if (t < arr) { walk(c, [v3(HOLE.x - 0.4, 0, -0.75), v3(1.3, 0, -2.1), v3(SKEL.x - 0.52, 0, SKEL.z + 0.45)], T.so5, arr, t, { cad: 3.6, run: true }); face(c, 'focused', t, 0.4, { noBlink: true }); }
    else { stand(c, A(SKEL.x - 0.55, 0, SKEL.z + 0.42), yawTo(v3(SKEL.x - 0.55, 0, SKEL.z + 0.42), SKEL) + 0.3); face(c, t < T.sweater + 0.3 ? 'focused' : 'grin', t, 0.4); lookAtP(c, A(SKEL.x, 1.5, SKEL.z), 0.8);
      const gk = smooth(T.glasses - 0.35, T.glasses, t), sk = smooth(T.sweater - 0.35, T.sweater, t);
      if (t < T.sweater - 0.35) for (const s of [0, 1]) reach(c, s, lp3(L2W(c, (s ? 0.15 : -0.15) * W.sd(s), 1.15, 0.35), W.skelHead().add(A((s ? -0.08 : 0.08), 0.0, 0.08)), gk), v3(W.sd(s) * 0.5, -1, 0));
      else for (const s of [0, 1]) reach(c, s, lp3(W.skelHead().add(A((s ? -0.12 : 0.12), -0.05, 0.1)), W.skelChest().add(A((s ? -0.2 : 0.2), -0.05, 0.12)), sk), v3(W.sd(s) * 0.5, -1, 0)); }
    return;
  }
  if (t < T.but6 + 0.4) { stand(c, A(SKEL.x - 0.75, 0, SKEL.z + 0.65), 0.9); handsBehind(c); face(c, 'smug', t, 0.4); lookAtP(c, A(DOOR.x, 1.6, DOOR.z), 0.8); return; }
  if (t < T.so6) { stand(c, A(HOLE.x - 0.7, 0, HOLE.z + 0.6), 1.6); crossArms(c, 1); face(c, 'smug', t, 0.4); return; }
  if (t < T.and9) {   // the desks onto the tile
    stand(c, A(HOLE.x - 0.85, 0, HOLE.z + 0.72), 1.95);
    const d = deskIdx(t), ph = d.f;
    if (ph < 0.4) { const v = ph / 0.4; c.torso.rotation.x = 0.3 * Math.sin(v * Math.PI); for (const s of [0, 1]) reach(c, s, L2W(c, (s ? 0.22 : -0.22) * W.sd(s) * -1, lerp(0.9, 1.5, v), 0.45), v3(W.sd(s) * 0.5, -1, 0)); }
    else { const v = (ph - 0.4) / 0.6; armsUp(c, lerp(0.95, 0.75, v), 2.5); c.torso.rotation.x = -0.12 * Math.sin(v * Math.PI); }
    face(c, 'fury', t, 0.4, { noBlink: true }); return;
  }
  // the end: a chair in front of the tower, hands behind the head
  stand(c, A(HOLE.x + 0.05, 0, HOLE.z + 1.15), 0.0); sitPose(c, 1); c.root.position.y = 0; armsBehindHead(c, 1); c.torso.rotation.x = -0.12; face(c, 'smug', t, 0.5);
  W.endChair.visible = true;
}
function sitBean(c, t, t0) {
  const u = clamp((t - t0 + 0.25) / 0.35); const top = W.bean.topY();
  beanSit(c, easeOut(u), BEAN_YAW); c.root.position.y += (1 - easeOut(u)) * 0.35 * S;
}
// sitting in the pouf: thighs on its top, knees up, feet on the floor; facing the back of the room (the dirt-room cameras)
const BEAN_YAW = qn('byaw', 2.55);
function beanSit(c, k, yaw) { const top = W.bean.topY(); stand(c, A(BEAN.x, FLOOR2, BEAN.z), yaw); sitPose(c, k, 1);
  c.legs.forEach((l) => { l.rotation.x = -qn('bth', 1.75) * k; }); c.knee?.forEach((n) => { n.rotation.x = qn('bkn', 1.95) * k; });
  c.root.position.y = (FLOOR2 + top * k + qn('bdy', 0.02)) * S - W.hipDrop * k; c.torso.rotation.x = -0.25 * k; }
function armsBehindHead(c, k = 1) { for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.L ? 1 : -1) * 0.1, 1.72, -0.12), v3(W.sd(s) * 1, 0.4, -0.3), k); }
function crossArms(c, k = 1) { if (k <= 0) return; for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.L ? -1 : 1) * 0.1, 1.15 + (s ? 0.03 : 0), 0.2), v3(W.sd(s), -1, 0.2), k); }
function handsBehind(c) { for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.L ? 1 : -1) * 0.06, 0.92, -0.16), v3(W.sd(s), -1, -0.2)); }
function sitDesk(c) { const p = chairAt(MYDESK); stand(c, A(MYDESK.x, 0, MYDESK.z + W.chairDZ), Math.PI); sitPose(c, 1); c.root.position.y = p.y - W.hipDrop; }
function handsOnDesk(c) { for (const s of [0, 1]) reach(c, s, A(MYDESK.x + (s === W.L ? 0.12 : -0.12) * -1, W.deskTop + 0.02, MYDESK.z + 0.05), v3(W.sd(s) * 0.5, -1, 0.3)); }
// the teacher's steps over the dirt room (4.1 - 7.1 s): 0..1 just after each footfall over the room
function stepHit(t) { if (t < T.but1 || t > T.fall) return 0; const s = (t - T.walking + 0.1) * 2.0; const f = s - Math.floor(s); return s > 0 ? Math.exp(-f * 6) : 0; }
// the book columns: k books shown at t (4 columns, filled one after another)
function stackK(i, t) { const dur = (T.but2 - 0.15 - T.so1) / 4, t0 = T.so1 + i * dur + 0.3; return clamp((t - t0) / (dur - 0.35)) * W.stack[i].userData.books.length; }
const bagIdx = (t) => { const d = (T.top2 + 0.2 - T.bagsT0) / BAGS, x = (t - T.bagsT0) / d; return { i: Math.floor(clamp(x, 0, BAGS - 0.001)), f: clamp(x - Math.floor(clamp(x, 0, BAGS - 0.001))), d }; };
const deskIdx = (t) => { const d = (T.never1 + 0.2 - T.desksT0) / NDESK, x = (t - T.desksT0) / d; return { i: Math.floor(clamp(x, 0, NDESK - 0.001)), f: clamp(x - Math.floor(clamp(x, 0, NDESK - 0.001))), d }; };

// ---- the teacher
function poseTeach(t) {
  const c = W.teach; W.tGlasses.visible = false;
  const glassesOn = () => { W.tGlasses.visible = true; c.head.updateMatrixWorld(true); W.tGlasses.position.copy(c.head.localToWorld(W.glassLocal.clone())); W.tGlasses.quaternion.copy(c.head.getWorldQuaternion(new THREE.Quaternion())); };
  if (t < T.but1) { boardWrite(c, t, 0.6); glassesOn(); return; }
  if (t < T.but2) {   // walking up and down the row over the dirt room
    const path = [v3(-1.9, 0, 0.5), v3(3.0, 0, 0.5)], back = [v3(3.0, 0, 0.5), v3(0.3, 0, 0.5)];
    if (t < T.footsteps + 0.35) walk(c, path, T.but1 - 0.6, T.footsteps + 0.35, t, { cad: 2 }); else if (t < T.so1 + 0.2) walk(c, back, T.footsteps + 0.35, T.so1 + 0.2, t, { cad: 2 });
    else boardWrite(c, t, 0.6);
    face(c, 'neutral', t, 0.6); glassesOn(); return;
  }
  if (t < T.hears + 0.1) { boardWrite(c, t, 1); glassesOn(); return; }
  if (t < T.starts) { stand(c, A(BOARD.x, 0, BOARD.z), lerp(Math.PI, 0.35, smooth(T.hears + 0.1, T.hears + 0.45, t))); face(c, 'skeptic', t, 0.4); lookAtP(c, A(MYDESK.x, 0.8, MYDESK.z), 0.8); glassesOn(); return; }
  if (t < T.so2 + 0.1) {   // straight toward your desk; arrives as you sit
    const arr = T.seated + 0.2; if (t < arr) walk(c, [v3(BOARD.x, 0, BOARD.z), v3(1.2, 0, -2.35), v3(1.2, 0, -0.78)], T.starts, arr, t, { cad: 2.2 });
    else { stand(c, A(1.2, 0, -0.78), yawTo(v3(1.2, 0, -0.78), MYDESK) + 0.2); armsAkimbo(c); lookAtP(c, W.you.head.getWorldPosition(v3()), 0.9); }
    face(c, 'angry', t, 0.4); glassesOn(); return;
  }
  if (t < T.but3) {   // back at the board, writing (the marker squeaks)
    const k = smooth(T.so2 + 0.1, T.so2 + 0.9, t); if (k < 1) walk(c, [v3(1.2, 0, -0.78), v3(1.2, 0, -2.35), v3(BOARD.x, 0, BOARD.z)], T.so2 + 0.1, T.so2 + 0.9, t, { cad: 2.6 });
    else boardWrite(c, t, W.writing(t));
    face(c, 'neutral', t, 0.4); glassesOn(); return;
  }
  if (t < T.so3) {    // walks to the hole, sees it, bends to look
    const arr = T.giant + 0.05;
    if (t < arr) walk(c, [v3(BOARD.x, 0, BOARD.z), v3(1.2, 0, -2.35), v3(1.2, 0, -0.62)], T.but3 - 0.4, arr, t, { cad: 2.2 });
    else { stand(c, A(1.2, 0, -0.62), 0); const b = smooth(T.bends, T.look + 0.1, t); c.torso.rotation.x = 1.05 * b; c.legs.forEach((l) => { l.rotation.x = -0.35 * b; }); c.knee?.forEach((n) => { n.rotation.x = 0.55 * b; }); c.root.position.y -= 0.07 * b * S;
      for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.L ? 1 : -1) * 0.2, lerp(0.85, 0.55, b), lerp(0.1, 0.3, b)), v3(W.sd(s), -1, 0)); }
    face(c, t < T.giant ? 'neutral' : t < T.bends ? 'skeptic' : 'surprised', t, 0.4); lookAtP(c, A(HOLE.x, 0, HOLE.z), 0.9); glassesOn(); return;
  }
  if (t < T.land + 0.05) {   // pushed: pitches forward and drops through the hole onto the pouf
    const hit = T.pushHit;
    if (t < hit) { stand(c, A(1.2, 0, -0.62), 0); c.torso.rotation.x = 1.05; c.legs.forEach((l) => { l.rotation.x = -0.35; }); c.knee?.forEach((n) => { n.rotation.x = 0.55; }); c.root.position.y -= 0.07 * S; lookAtP(c, A(HOLE.x, 0, HOLE.z), 0.9); face(c, 'surprised', t, 0.4); glassesOn(); return; }
    const u = clamp((t - hit) / (T.land - hit));
    const p0 = v3(1.2, 0, -0.62), p1 = v3(HOLE.x, 0.15, HOLE.z - 0.05), p2 = v3(BEAN.x + 0.02, FLOOR2 + W.bean.topY() - 0.12, BEAN.z + 0.06);
    const p = u < 0.3 ? lp3(p0, p1, u / 0.3) : lp3(p1, p2, ((u - 0.3) / 0.7) ** 2);
    stand(c, A(p.x, p.y, p.z), 0); c.root.rotation.x = lerp(0.6, 0.15, smooth(0.25, 0.9, u)); armsUp(c, 1, 2.2); c.legs[0].rotation.x = 0.4; c.legs[1].rotation.x = -0.3;
    face(c, 'scream', t, 0.4, { noBlink: true });
    // her glasses: knocked off on the push, onto the floor
    return;
  }
  if (t < T.trapping) {   // sits up on the pouf, dazed
    sitBeanT(c, t); face(c, t < T.slamHit ? 'shocked' : 'angry', t, 0.4, { noBlink: t < T.slamHit }); lookAtP(c, A(HOLE.x, SLAB, HOLE.z), 0.9); return;
  }
  if (t < T.but4) { stand(c, A(BEAN.x - 0.6, FLOOR2, BEAN.z + 0.25), 0.4); armsAkimbo(c); face(c, 'angry', t, 0.4); lookAtP(c, A(HOLE.x, 0, HOLE.z), 0.9); return; }
  if (t < T.but6) {     // on the pouf, pushing at the roof, screaming (muffled under the bags)
    onBeanStanding(c); const pk = 0.03 * Math.sin(t * 18);
    for (const s of [0, 1]) reach(c, s, A(HOLE.x + (s === W.L ? -0.34 : 0.34), SLAB - 0.03 - Math.abs(pk), HOLE.z - 0.12), v3(W.sd(s), 0.2, 0));
    face(c, t < T.screaming ? 'angry' : 'scream', t, 0.4, { noBlink: t > T.screaming }); c.neck.rotation.x = -0.45; return;
  }
  if (t < T.ruler + 0.1) {   // to the crate for the ruler
    const arr = T.ruler - 0.1; if (t < arr) walk(c, [v3(BEAN.x - 0.5, FLOOR2, BEAN.z + 0.3), v3(CRATE.x - 0.55, FLOOR2, CRATE.z + 0.2)], T.but6, arr, t, { cad: 2.4 });
    else { stand(c, A(CRATE.x - 0.55, FLOOR2, CRATE.z + 0.2), yawTo(v3(CRATE.x - 0.55, 0, CRATE.z + 0.2), CRATE)); reach(c, W.R, W.rulerRest.clone().add(A(0, 0.02, 0)), v3(-0.5, -1, 0)); }
    face(c, 'fury', t, 0.4); return;
  }
  if (t < T.so6 + 0.5) {     // back on the pouf, digging at the roof with the ruler
    if (t < T.digging - 0.1) { walk(c, [v3(CRATE.x - 0.55, FLOOR2, CRATE.z + 0.2), v3(BEAN.x - 0.5, FLOOR2, BEAN.z + 0.2)], T.ruler + 0.1, T.digging - 0.1, t, { cad: 2.6 }); reach(c, W.R, L2W(c, -0.2 * W.sd(W.R) * -1, 1.2, 0.3), v3(-0.5, -1, 0)); }
    else { onBeanStanding(c); const ph = t * 11; reach(c, W.R, A(HOLE.x + 0.36 + 0.05 * Math.sin(ph), SLAB - 0.05 - 0.07 * Math.max(0, Math.sin(ph)), HOLE.z - 0.15), v3(-0.6, 0, 0)); reach(c, W.L, A(HOLE.x - 0.3, SLAB - 0.04, HOLE.z - 0.15), v3(0.6, 0, 0)); c.neck.rotation.x = -0.5; }
    face(c, 'fury', t, 0.4); hold(W.ruler, c, W.R, A(0, 0.08, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2))); return;
  }
  // the end: slumped on the pouf, the ruler dropped
  sitBeanT(c, t); c.torso.rotation.x = 0.25; c.neck.rotation.x = 0.35; face(c, 'sad', t, 0.4);
  W.ruler.visible = true; W.ruler.position.copy(A(BEAN.x + 0.55, FLOOR2 + 0.004, BEAN.z + 0.25)); W.ruler.rotation.set(0, 0.6, 0);
}
function boardWrite(c, t, w) {
  stand(c, A(BOARD.x, 0, BOARD.z), Math.PI); const ph = t * 5;
  reach(c, W.R, A(BOARD.x - 0.25 + 0.2 * Math.sin(ph * 0.5) * w, 1.45 + 0.06 * Math.sin(ph * 2) * w, -3.37), v3(-0.4, -1, 0)); reach(c, W.L, L2W(c, 0.2 * (W.L ? -1 : 1), 0.95, 0.1), v3(0.5, -1, 0));
  hold(W.marker, c, W.R, A(0, 0, -0.03), qYaw(Math.PI / 2)); face(c, 'neutral', t, 0.4);
}
function armsAkimbo(c) { for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.L ? 1 : -1) * 0.26, 0.98, 0.0), v3(W.sd(s) * 1, 0, -0.3)); }
function sitBeanT(c, t) { beanSit(c, 1, BEAN_YAW + 0.1); c.torso.rotation.x = -0.15; armsDown(c); }
function onBeanStanding(c) { const top = W.bean.topY(); stand(c, A(BEAN.x + 0.05, FLOOR2 + top - 0.02, BEAN.z), 2.8); }

// ---- the principal
function posePrin(t) {
  const c = W.prin; if (t < T.but5 - 0.1 || t > T.hallway + 0.6) { c.root.visible = false; return; }
  const inP = v3(5.2, 0, DOOR.z), stop = v3(3.05, 0, DOOR.z + 0.05), door = v3(4.35, 0, DOOR.z);
  if (t < T.notices) walk(c, [inP, stop], T.but5 - 0.1, T.notices - 0.1, t, { cad: 2 });
  else if (t < T.so5 + 0.2) { stand(c, A(stop.x, 0, stop.z), -1.6); lookAtP(c, A(-1.0, 1.2, -2.9), 0.9); for (const s of [0, 1]) reach(c, s, L2W(c, (s === W.L ? 1 : -1) * 0.26, 0.98, 0.0), v3(W.sd(s), 0, -0.3)); }
  else if (t < T.fooling) walk(c, [stop, door], T.so5 + 0.2, T.skeleton + 0.4, t, { cad: 2 });
  else { stand(c, A(door.x, 0, door.z), -1.55 + (t > T.fooling + 0.75 ? smooth(T.fooling + 0.75, T.hallway, t) * 2.6 : 0)); if (t > T.fooling + 0.75) { const p = lp3(door, v3(5.6, 0, DOOR.z - 0.3), smooth(T.fooling + 0.9, T.hallway + 0.6, t)); c.root.position.copy(A(p.x, 0, p.z)); }
    lookAtP(c, A(SKEL.x, 1.5, SKEL.z), 0.9 * (1 - smooth(T.fooling + 0.75, T.fooling + 0.95, t))); const nod = t > T.fooling + 0.15 && t < T.fooling + 0.7 ? 0.25 * Math.sin((t - T.fooling) * 18) : 0; c.neck.rotation.x += nod;
    if (t < T.fooling + 0.75) reach(c, W.R, L2W(c, -0.2, 1.2, 0.35), v3(-0.5, -1, 0)); }
  face(c, t < T.notices ? 'neutral' : t < T.so5 + 0.2 ? 'skeptic' : t < T.fooling ? 'skeptic' : 'happy', t, 0.6);
}

// ---- the class (seated, turning round; cheering at the end)
function poseKids(t) {
  W.kids.forEach((k, i) => { const c = k.c; const p = A(k.d.x, 0, k.d.z + W.chairDZ); stand(c, p, Math.PI); sitPose(c, 1); c.root.position.y = W.seatY * S - W.hipDrop;
    // turn round toward the tile (screaming), stay turned through the backpacks; then face front; cheer at the end
    const turn = smooth(T.everybody + 0.1 * (i % 3), T.turns + 0.25 + 0.08 * (i % 3), t) * (1 - smooth(T.but5, T.but5 + 0.4, t));
    const cheer = smooth(T.making + 0.2 * (i % 3), T.making + 0.5 + 0.2 * (i % 3), t) + smooth(T.desksT0 + 0.3, T.desksT0 + 0.6, t) * 0.0;
    if (turn > 0) { const tgt = A(HOLE.x, 1.0, HOLE.z); const a = yawTo(c.root.position.clone().divideScalar(1), tgt) - Math.PI; c.torso.rotation.y = clamp(a, -1.3, 1.3) * 0.55 * turn; c.neck.rotation.y = clamp(a, -1.3, 1.3) * 0.5 * turn; }
    if (cheer > 0) { c.root.rotation.y = Math.PI + (yawTo(p, A(HOLE.x, 0, HOLE.z)) - Math.PI) * 0.6 * cheer; armsUp(c, cheer * (0.85 + 0.1 * Math.sin(t * 9 + i)), 2.5); }
    else for (const s of [0, 1]) reach(c, s, A(k.d.x + (s === W.L ? 0.12 : -0.12) * -1, W.deskTop + 0.02, k.d.z + 0.02), v3(W.sd(s) * 0.5, -1, 0.3));
    if (t > T.desksT0 && t < T.making) { const d = deskIdx(t); if (d.f > 0.4) c.head.rotation.x = -0.15; }
  });
}

// ---- props over time
function propsAt(t) {
  // the hole and its lid
  const lid = W.lidPose(t); W.lid.visible = true; W.lid.position.copy(lid.p); W.lid.quaternion.copy(lid.q);
  W.holeOpen = !(lid.onHole);
  // the furnished room: from "have" on (the bare earth before it)
  W.furn.visible = t >= T.have;
  // the cave-in heap and the ceiling crumbs; the pit
  W.heap.visible = t >= T.fall && t < T.so2; W.heap.set(smooth(T.fall, T.fall + 0.25, t)); W.heap.position.copy(A(BEAN.x + 0.35, FLOOR2, BEAN.z - 0.5));
  W.pit.visible = t >= T.so2 && t < T.end; const dug = clamp(W.dugAt(t)); W.pit.scale.set(0.3 + 0.7 * dug, 1, 0.3 + 0.7 * dug); W.pitHeap.visible = W.pit.visible; W.pitHeap.set(0.25 + 0.75 * dug);
  // the book columns
  W.stack.forEach((s, i) => { const k = t < T.so1 ? 0 : t >= T.but2 ? 99 : stackK(i, t); s.show(Math.floor(k)); });
  W.carry.visible = false;
  // backpacks onto the tile
  const pile = A(HOLE.x, 0.006, HOLE.z); const b = bagIdx(t);
  W.bags.forEach((g, i) => { const slot = W.bagSlots[i]; let p, q;
    if (t < T.bagsT0 + i * b.d + 0.45 * b.d) { p = A(HOLE.x - 1.0 + 0.12 * (i % 3), 0, HOLE.z + 0.75 + 0.1 * Math.floor(i / 3)); q = qYaw(0.5 * i); if (t < T.screaming) { g.visible = false; return; } }
    else { const v = clamp((t - (T.bagsT0 + i * b.d + 0.45 * b.d)) / (0.55 * b.d)); const a = A(HOLE.x - 0.85, 1.3, HOLE.z + 0.6), e = pile.clone().add(slot.p); p = lp3(a, e, v); p.y += Math.sin(v * Math.PI) * 0.5 * S; q = new THREE.Quaternion().slerpQuaternions(qYaw(0), slot.q, v); }
    g.visible = true; g.position.copy(p); g.quaternion.copy(q); });
  // the desks onto the pile
  const d = deskIdx(t);
  W.flyDesks.forEach((g, i) => { const src = W.deskSrc[i], slot = W.deskSlots[i]; let p, q;
    if (t < T.desksT0 + i * d.d + 0.4 * d.d) { p = src.p.clone(); q = src.q.clone(); if (t > T.desksT0 + i * d.d) { const v = (t - T.desksT0 - i * d.d) / (0.4 * d.d); p = lp3(src.p, A(HOLE.x - 0.85, 1.6, HOLE.z + 0.72), easeInOut(v)); } }
    else { const v = clamp((t - (T.desksT0 + i * d.d + 0.4 * d.d)) / (0.6 * d.d)); p = lp3(A(HOLE.x - 0.85, 1.6, HOLE.z + 0.72), slot.p, easeOut(v)); p.y += Math.sin(v * Math.PI) * 0.35 * S; q = new THREE.Quaternion().slerpQuaternions(src.q, slot.q, easeOut(v)); }
    g.position.copy(p); g.quaternion.copy(q); g.visible = true;
    W.rowDesks[i] && (W.rowDesks[i].visible = false); });
  // the teacher's glasses on the floor (knocked off) until you pick them up; on the skeleton after "glasses"
  W.floorGlasses.visible = t >= T.pushHit + 0.25 && t < T.so5 + 0.6; W.floorGlasses.position.copy(A(HOLE.x + 0.45, 0.008, HOLE.z - 0.75)); W.floorGlasses.rotation.set(0, 0.7, 0);
  W.flyGlasses.visible = t >= T.pushHit && t < T.pushHit + 0.25; if (W.flyGlasses.visible) { const v = (t - T.pushHit) / 0.25; W.flyGlasses.position.copy(lp3(A(1.2, 1.25, -0.3), A(HOLE.x + 0.45, 0.02, HOLE.z - 0.75), v)).add(A(0, Math.sin(v * Math.PI) * 0.3, 0)); W.flyGlasses.rotation.set(v * 6, v * 3, 0); }
  W.skGlasses.visible = t >= T.glasses; W.skCardi.visible = t >= T.sweater; if (t >= T.glasses - 0.35 && t < T.glasses) { W.skGlasses.visible = true; W.skGlasses.userData.lerp = smooth(T.glasses - 0.35, T.glasses, t); } else W.skGlasses.userData.lerp = 1;
  W.skelPlace(t);
  W.chairCardi.visible = t < T.so5 + 0.6;
  // the board: the maths written so far
  W.board.write(t < T.but2 ? 3 : t < T.so2 ? 3.2 : t < T.but3 ? 3.2 + 2.6 * W.dugAt(t) : 5.8);
  W.marker.visible = false;
  W.endChair.visible = false;
}

// ---- VFX lists (pure in t)
function vfxLists(t) {
  const sl = [], dl = [], dbr = [];
  const sh = W.shName;
  // the dig: tile chips and dirt flying from the floor
  if (t < T.to) { const p = A(HOLE.x, 0.02, HOLE.z);
    for (let j = 0; j < 90; j++) { const t0 = 0.3 + j * 0.01; const a = hash(j) * 6.283; dbr.push({ t0, pos: p.clone().add(A(Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2)), vel: A(Math.cos(a) * (0.5 + hash(j + 1)), 1.5 + 1.5 * hash(j + 2), Math.sin(a) * (0.5 + hash(j + 1)) + 0.6), dur: 1.2, size: (0.02 + 0.04 * hash(j + 3)) * S, sx: j % 3 ? 1 : 0.3, sy: 0.5, color: j % 4 ? '#6b4a2c' : '#e9eae6', spin: 8, floor: 0.01 * S }); }
    if (t > T.holeOpen) for (let j = 0; j < 10; j++) dl.push({ t0: T.holeOpen + j * 0.04, pos: p, vel: A((hash(j) - 0.5) * 0.5, 0.4, (hash(j + 1) - 0.5) * 0.5), dur: 1.2, size: 0.25 * S, grow: 1.8, alpha: 0.4, color: '#a68660' }); }
  // the tunnel: clods off the wall
  if (sh === 'tunnel') for (let j = 0; j < 80; j++) { const t0 = T.to + j * 0.018; dbr.push({ t0, pos: A(1.6 + (hash(j) - 0.5) * 0.3, FLOOR2 + 1.0 + (hash(j + 1) - 0.5) * 0.3, -2.5), vel: A((hash(j + 2) - 0.5) * 1.6, 0.6 + hash(j + 3), 1.0 + hash(j + 4) * 1.2), dur: 1.4, size: (0.03 + 0.05 * hash(j + 5)) * S, color: j % 2 ? '#5e3e24' : '#80583a', spin: 7, floor: (FLOOR2 + 0.01) * S }); }
  // the footsteps: crumbs and dust trickling from the roof under each step; the cave-in
  if (t > T.but1 && t < T.so1 + 0.5) {
    for (let k = 0; k < 7; k++) { const ts = T.walking - 0.1 + k * 0.5; if (ts > T.fall) break; const tx = W.teach.root.visible ? W.teachXAt(ts) : 1; if (tx < CAVE.x0 + 0.2 || tx > CAVE.x1 - 0.2) continue;
      for (let j = 0; j < 14; j++) dbr.push({ t0: ts + hash(j + k * 7) * 0.08, pos: A(tx + (hash(j + k) - 0.5) * 0.5, SLAB - 0.02, 0.5 - 0.6 + (hash(j * 3 + k) - 0.5) * 0.6), vel: A(0, -0.2, 0), dur: 1.4, size: (0.015 + 0.025 * hash(j + 3)) * S, color: '#6b4a2c', spin: 4, floor: (FLOOR2 + 0.01) * S });
      for (let j = 0; j < 3; j++) dl.push({ t0: ts + j * 0.05, pos: A(tx + (hash(j + k) - 0.5) * 0.4, SLAB - 0.15, -0.1 + (hash(j + k * 3) - 0.5) * 0.5), vel: A(0, -0.35, 0), dur: 1.6, size: 0.22 * S, grow: 1.5, alpha: 0.35, color: '#a68660' }); }
    if (t > T.fall) { const p = A(BEAN.x + 0.1, SLAB - 0.05, BEAN.z - 0.2);
      for (let j = 0; j < 160; j++) dbr.push({ t0: T.fall + hash(j) * 0.18, pos: p.clone().add(A((hash(j + 1) - 0.5) * 1.0, 0, (hash(j + 2) - 0.5) * 0.8)), vel: A((hash(j + 3) - 0.5) * 0.8, -0.5 - hash(j + 4), (hash(j + 5) - 0.5) * 0.8), dur: 1.6, size: (0.03 + 0.07 * hash(j + 6)) * S, color: j % 3 ? '#5e3e24' : '#8a6040', spin: 6, floor: (FLOOR2 + 0.01) * S });
      for (let j = 0; j < 18; j++) dl.push({ t0: T.fall + 0.1 + j * 0.015, pos: A(BEAN.x + (hash(j) - 0.5) * 0.9, FLOOR2 + 0.3, BEAN.z - 0.2 + (hash(j + 1) - 0.5) * 0.6), vel: A((hash(j + 2) - 0.5) * 1.2, 0.4 + 0.5 * hash(j + 3), (hash(j + 4) - 0.5) * 0.8), dur: 1.8, size: 0.45 * S, grow: 2.2, alpha: 0.55, color: '#9a7a56' }); }
  }
  // the scraping, the pit
  if (sh === 'hear') for (let j = 0; j < 30; j++) dbr.push({ t0: T.but2 + j * 0.02, pos: A(0.2, FLOOR2 + 1.1, -2.48), vel: A((hash(j) - 0.5) * 1.2, 0.3 + hash(j + 1) * 0.6, 0.5 + 0.5 * hash(j + 2)), dur: 1, size: 0.03 * S, color: '#6b4a2c', spin: 6, floor: (FLOOR2 + 0.01) * S });
  if (sh === 'split2') for (let j = 0; j < 120; j++) { const t0 = T.so2 + 0.3 + j * 0.035; if (W.writing(t0) < 0.5) continue; dbr.push({ t0, pos: A(PIT.x, FLOOR2 + 0.03, PIT.z), vel: A(0.4 + 0.6 * hash(j), 1.0 + hash(j + 1), (hash(j + 2) - 0.5) * 0.6), dur: 0.9, size: (0.025 + 0.03 * hash(j + 3)) * S, color: '#6b4a2c', spin: 6, floor: (FLOOR2 + 0.01) * S }); }
  // the push: a gust; she lands on the pouf: a dust puff
  if (sh === 'fall' && t > T.land) for (let j = 0; j < 14; j++) { const a = j / 14 * 6.283; dl.push({ t0: T.land, pos: A(BEAN.x + Math.cos(a) * 0.4, FLOOR2 + 0.1, BEAN.z + Math.sin(a) * 0.4), vel: A(Math.cos(a) * 0.6, 0.2, Math.sin(a) * 0.6), dur: 1.3, size: 0.25 * S, grow: 2, alpha: 0.45, color: '#a68660' }); }
  // the slam: dust out round the tile, chips
  if (t > T.slamHit && t < T.slamHit + 1.6) { for (let j = 0; j < 16; j++) { const a = j / 16 * 6.283; dl.push({ t0: T.slamHit, pos: A(HOLE.x + Math.cos(a) * 0.32, 0.03, HOLE.z + Math.sin(a) * 0.32), vel: A(Math.cos(a) * 0.9, 0.15, Math.sin(a) * 0.9), dur: 1.2, size: 0.12 * S, grow: 2.2, alpha: 0.5, color: '#cfc2ae' }); }
    for (let j = 0; j < 40; j++) { const a = hash(j + 70) * 6.283; dbr.push({ t0: T.slamHit, pos: A(HOLE.x + Math.cos(a) * 0.3, 0.02, HOLE.z + Math.sin(a) * 0.3), vel: A(Math.cos(a) * (0.6 + hash(j)), 0.8 + hash(j + 1), Math.sin(a) * (0.6 + hash(j))), dur: 1.0, size: 0.018 * S, color: '#8a7058', spin: 8, floor: 0.008 * S }); } }
  // under the tile: crumbs shaken loose while she pushes / digs
  if ((sh === 'scream' || sh === 'muffle' || sh === 'trapped') && t > T.but4) for (let j = 0; j < 40; j++) dbr.push({ t0: T.but4 + j * 0.12, pos: A(HOLE.x + (hash(j) - 0.5) * 0.9, SLAB - 0.02, HOLE.z - 0.1 + (hash(j + 1) - 0.5) * 0.4), vel: A(0, -0.1, 0), dur: 1.5, size: (0.012 + 0.02 * hash(j + 2)) * S, color: '#6b4a2c', spin: 4, floor: (FLOOR2 + 0.01) * S });
  if ((sh === 'ruler' || sh === 'desks' || sh === 'desks2') && t > T.digging - 0.1) { const p = A(HOLE.x + 0.36, SLAB - 0.05, HOLE.z - 0.15);
    for (let j = 0; j < 90; j++) dbr.push({ t0: T.digging - 0.1 + j * 0.028, pos: p.clone().add(A((hash(j) - 0.5) * 0.2, 0, (hash(j + 1) - 0.5) * 0.2)), vel: A((hash(j + 2) - 0.5) * 0.4, -0.3, (hash(j + 3) - 0.5) * 0.4), dur: 1.4, size: (0.02 + 0.04 * hash(j + 4)) * S, color: j % 2 ? '#5e3e24' : '#80583a', spin: 6, floor: (FLOOR2 + 0.01) * S }); }
  // each desk landing on the tower: a dust puff
  if (t > T.desksT0) { const d = deskIdx(t); for (let i = 0; i <= d.i; i++) { const tl = T.desksT0 + i * d.d + d.d; if (t < tl) continue; const p = W.deskSlots[i].p; for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283; dl.push({ t0: tl, pos: p.clone().add(A(Math.cos(a) * 0.3, 0, Math.sin(a) * 0.3)), vel: A(Math.cos(a) * 0.4, 0.1, Math.sin(a) * 0.4), dur: 1.0, size: 0.18 * S, grow: 2, alpha: 0.35, color: '#e0d8cc' }); } } }
  W.sparks.set(t, sl); W.dust.set(t, dl); W.debris.set(t, dbr);
}

// ================================================================ render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name); W.shName = sh.name;
  const cut = Q.get('cut') ? true : s0.cut;
  const inCave = sh.pos.y < SLAB * S - 0.01 && !cut;
  applyEnv(ctx, ENV[cut ? 'cut' : inCave ? 'cave' : 'class']); ctx.sky.visible = true; ctx.sky.mesh.visible = false;
  // everything in front of the cut plane hides for a cut shot
  W.front.forEach((o) => { o.visible = !cut; });
  W.cutFace.visible = cut;
  for (const c of [W.you, W.teach, W.prin, ...W.kids.map((k) => k.c)]) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  propsAt(t);
  poseYou(t); poseTeach(t); posePrin(t); poseKids(t);
  W.bean.squash(beanLoad(t), beanWob(t));
  if (cut) W.rowDesks.forEach((d, i) => { if (W.deskSrc[i].front) d.visible = false; });
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: A(o[0], o[1], o[2]), look: A(o[3], o[4], o[5]), fov: o[6] || 60 }; } }
  // camera shake: the cave-in, the slam, the desks
  const sk = W.shName === 'cavein' && t > T.fall ? 0.9 * Math.exp(-(t - T.fall) * 4) : t > T.slamHit && W.shName === 'slam' ? 0.7 * Math.exp(-(t - T.slamHit) * 6) : W.shName === 'split' ? 0.25 * stepHit(t) : 0;
  if (sk > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * sk; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // rims: warm behind-left, cool behind-right of the view
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimW.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimW.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimW.intensity = qn('rimw', 1.1); W.rimC.intensity = qn('rimc', 0.9); W.rimW.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // motes: the sunbeam in the classroom, floating dust in the dirt room
  W.motes.visible = !inCave; if (W.motes.visible) W.motes.update(t, A(0.5, 1.5, -0.8), [7, 2.6, 5]);
  W.caveMotes.visible = inCave || cut; if (W.caveMotes.visible) W.caveMotes.update(t, A(1.1, FLOOR2 + 1.15, -0.85), [4.4, 2.2, 3.4]);
  // impact frames (one frame each), the shockwave, focus lines / streaks
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const impactAt = (a, at, mode) => { if (t >= a && t < a + 1 / 60) { K.setImpactTargetWorldPos(im, at, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = mode; return true; } return false; };
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  if (W.shName === 'push') { const at = A(1.2, 1.1, -0.55); if (impactAt(T.pushHit, at, 1)) afx = { impact: 1, cx: 0.5, cy: 0.45 }; else afx = { focus: 0.6 * Math.exp(-Math.max(0, t - T.pushHit) * 3) * smooth(T.pushHit - 0.1, T.pushHit, t), cx: 0.5, cy: 0.45 }; shock(T.pushHit + 1 / 60, at, 0.05, 0.4); }
  if (W.shName === 'slam') { const at = A(HOLE.x, 0.05, HOLE.z); if (impactAt(T.slamHit, at, 2)) afx = { impact: 2, cx: 0.55, cy: 0.62 }; else if (t > T.slamHit) afx = { focus: 0.7 * Math.exp(-(t - T.slamHit) * 3), cx: 0.55, cy: 0.62 }; shock(T.slamHit + 1 / 60, at, 0.06, 0.5); }
  if (W.shName === 'scramble' && t < T.seated + 0.1) afx = { streak: 0.45 * smooth(T.climb, T.climb + 0.15, t), angle: 0.0 };
  if (W.shName === 'cavein' && t > T.fall) afx = { focus: 0.55 * Math.exp(-(t - T.fall) * 2.5), cx: 0.45, cy: 0.55 };
  if (W.shName === 'desks' || W.shName === 'desks2') { const d = deskIdx(t); afx = { focus: 0.3 + 0.25 * (d.f > 0.4 ? 1 : 0), cx: 0.5, cy: 0.42 }; }
  if (W.shName === 'dress' && t > T.sweater && t < T.sweater + 0.35) afx = { focus: 0.5, cx: 0.55, cy: 0.42 };
  vfxLists(t);
  // colour-vs-mono: the slam (the world grey, the tile and you in colour) and the dressed skeleton's reveal
  if (Q.get('nocm')) W.cm.set({ mono: 0 });
  else if (W.shName === 'slam' && t > T.slamHit + 1 / 60 && t < T.slamHit + 0.55) W.cm.set({ mono: 1, contrast: 1.25, only: [W.lid, W.you.root], keepSat: 1.4 });
  else if (W.shName === 'dress' && t > T.sweater + 0.05 && t < T.sweater + 0.45) W.cm.set({ mono: 1, contrast: 1.2, only: [W.skel, W.skGlasses, W.skCardi], keepSat: 1.4 });
  else W.cm.set({ mono: 0 });
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, shadowSpan: 9, captionsOff: T.end + 1 });
  return sh.name;
}
function beanLoad(t) { if (t >= T.plop - 0.05 && t < T.so1) return smooth(T.plop - 0.05, T.plop + 0.1, t); if (t >= T.land && t < T.trapping) return 1; if (t >= T.but4 && t < T.but6) return 1.25; if (t >= T.digging - 0.1 && t < T.so6 + 0.5) return 1.25; if (t >= T.so6 + 0.5) return 1; return 0; }
function beanWob(t) { const a = t - T.land; if (a > 0 && a < 0.8) return Math.sin(a * 22) * Math.exp(-a * 5); const b = t - T.plop; if (b > 0 && b < 0.6) return 0.6 * Math.sin(b * 22) * Math.exp(-b * 6); return 0; }

// ================================================================ setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [...Object.values(AV), ...KIDS] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '76px', top: '880px', webkitTextStroke: '15px #000', textShadow: '0 6px 0 rgba(0,0,0,0.55)', letterSpacing: '0px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #6dff5a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff6ad5; } #cap .yellow { color: #ffe23a; } #cap .cyan { color: #39e6ff; } #cap .red { color: #ff3b3b; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'sad', 'angry', 'fury', 'blink']);
  await loadPF(['teaching-board-7ba611', 'teacher-s-desk-381eeb', 'wall-clock-0c555c', 'classroom-globe-16a96e', 'exercise-book-stack-266d9d', 'library-shelf-run-570904',
    'pendant-strip-light-a7006f', 'pupil-backpack-d9b5fb', 'wall-display-board-626293', 'office-chair-7c9874', 'wooden-crate-e46521', 'locker-bank-1784b8', 'filing-cabinet-f8a251', 'taro-plant-8c0493', 'stacking-pupil-chair-738aac']);
  // ---- the cast
  U.skinGlow = 0.1;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, qn('yskin', 0) ? '#' + Q.get('yskin') : '#f3d4b4'); W.teach = mk(AV.teach, true, '#f6dcc4'); W.prin = mk(AV.prin, true, '#6b4a34');
  const all = [W.you, W.teach, W.prin];
  for (const c of all) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.L = W.you.sx[0] > 0 ? 0 : 1; W.R = 1 - W.L; W.sd = (s) => (s === W.L ? 1 : -1);
  W.props = []; W.front = [];
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  const add = (o, front = false) => { scene.add(o); if (front) W.front.push(o); return o; };
  const pfAt = (id, x, y, z, o = {}, front = false) => { const m = pf(id, { ...o }); m.position.copy(A(x, y, z)); return add(m, front); };
  const spot = (col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 12, map = 2048 } = {}) => { const l = new THREE.SpotLight(col, I, dist * S, angle, pen, 1.4); l.position.copy(A(...p)); l.target.position.copy(A(...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(map, map); l.shadow.bias = -0.0004; l.shadow.normalBias = 0.02; } scene.add(l, l.target); return l; };
  const point = (col, p, I, dist = 4) => { const l = new THREE.PointLight(col, I, dist * S, 1.8); l.position.copy(A(...p)); scene.add(l); return l; };
  const box = (mat, w, h, d, x, y, z, front = false) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(A(x, y, z)); b.castShadow = true; b.receiveShadow = true; return add(b, front); };
  const wallTex = (top, dado) => T7.canvasTex(256, 768, (c, w, h) => { c.fillStyle = top; c.fillRect(0, 0, w, h); c.fillStyle = dado; c.fillRect(0, h * 0.68, w, h * 0.32); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(0, h * 0.675, w, 9); c.fillStyle = 'rgba(0,0,0,0.04)'; for (let i = 0; i < 300; i++) c.fillRect(hash(i) * w, hash(i * 3) * h, 2, 2); });
  const wm = (() => { const t = wallTex('#e6e0cf', '#86a596'); t.wrapS = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, roughness: 0.92 }); })();
  const wall = (w, h, x, y, z, ry, u0 = 0) => { const g = new THREE.PlaneGeometry(w * S, h * S); const m = wm.clone(); m.map = wm.map.clone(); m.map.repeat.set(w / 1.5, 1); m.map.offset.x = u0; m.map.needsUpdate = true; const p = new THREE.Mesh(g, m); p.position.copy(A(x, y, z)); p.rotation.y = ry; p.receiveShadow = true; p.castShadow = true; return add(p); };

  // ================= the CLASSROOM: 8 x 7 m, 3 m high; windows on the left wall, the board at the back (-z), the door on the right
  const fm = D.floorMat();
  const H0 = HOLE.x - HOLE.r, H1 = HOLE.x + HOLE.r, Z0 = HOLE.z - HOLE.r, Z1 = HOLE.z + HOLE.r;
  for (const [x0, x1, z0, z1] of [[-4, 4, -3.5, Z0], [-4, H0, Z0, Z1], [H1, 4, Z0, Z1], [-4, 4, Z1, CUTZ]]) add(D.floorRect(x0, x1, z0, z1, fm));
  add(D.floorRect(-4, 4, CUTZ, 3.5, fm), true);
  // the hole's shaft (soil walls, a tile edge) and the slab round the dirt room
  const soil = D.soilMat(1, 1);
  const slabT = -SLAB;
  for (const [x0, x1, z0, z1] of [[CAVE.x0, CAVE.x1, CAVE.z0, Z0], [CAVE.x0, H0, Z0, Z1], [H1, CAVE.x1, Z0, Z1], [CAVE.x0, CAVE.x1, Z1, CAVE.z1]]) box(soil, x1 - x0, slabT - 0.01, z1 - z0, (x0 + x1) / 2, SLAB / 2 - 0.005, (z0 + z1) / 2);
  // the cut face (soil, seen only in the cut shots): the band under the floor and the earth round the room's opening
  { const g = new THREE.Group(); const cf = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), D.soilMat(2, 1.6)); m.position.copy(A(x, y, CUTZ + 0.002)); m.receiveShadow = true; g.add(m); };
    cf(8, slabT, 0, SLAB / 2); cf(CAVE.x0 + 4, 3.6, (CAVE.x0 - 4) / 2, SLAB - 1.8); cf(4 - CAVE.x1, 3.6, (4 + CAVE.x1) / 2, SLAB - 1.8); cf(CAVE.x1 - CAVE.x0, 3.0, (CAVE.x0 + CAVE.x1) / 2, FLOOR2 - 1.5);
    const tileEdge = new THREE.Mesh(new THREE.PlaneGeometry(8 * S, 0.025 * S), new THREE.MeshStandardMaterial({ color: '#c8ccca', roughness: 0.5 })); tileEdge.position.copy(A(0, -0.0125, CUTZ + 0.004)); g.add(tileEdge);
    scene.add(g); W.cutFace = g; }
  // walls (the left one with windows), the ceiling
  wall(8, 3, 0, 1.5, -3.5, 0); wall(8, 3, 0, 1.5, 3.5, Math.PI);
  // right wall with the doorway (z -2.9 .. -1.9, 2.2 m high)
  wall(3.5 - -1.9, 3, 4, 1.5, (3.5 + -1.9) / 2, -Math.PI / 2); wall(0.6, 3, 4, 1.5, -3.2, -Math.PI / 2); wall(1.0, 0.8, 4, 2.6, -2.4, -Math.PI / 2);
  { const fr = new THREE.MeshStandardMaterial({ color: '#7a5a3a', roughness: 0.6 }); box(fr, 0.12, 2.25, 0.08, 3.98, 1.12, -2.92); box(fr, 0.12, 2.25, 0.08, 3.98, 1.12, -1.88); box(fr, 0.12, 0.08, 1.1, 3.98, 2.22, -2.4);
    const leaf = new THREE.Group(); const lb = new THREE.Mesh(new THREE.BoxGeometry(0.045 * S, 2.18 * S, 0.96 * S), new THREE.MeshStandardMaterial({ color: '#c49a62', roughness: 0.55 })); lb.position.set(0, 1.09 * S, 0.48 * S); lb.castShadow = true; leaf.add(lb);
    const kn = new THREE.Mesh(new THREE.SphereGeometry(0.03 * S, 12, 8), new THREE.MeshStandardMaterial({ color: '#d8d8d8', metalness: 0.9, roughness: 0.3 })); kn.position.set(0.04 * S, 1.0 * S, 0.85 * S); leaf.add(kn);
    leaf.position.copy(A(4.02, 0, -2.88)); leaf.rotation.y = -1.9; add(leaf); W.doorLeaf = leaf; }
  // the hallway behind the door: floor, lockers, a far wall
  { add(D.floorRect(4, 7, -6, 1, new THREE.MeshStandardMaterial({ color: '#b9c0c4', roughness: 0.4 })));
    const hw = new THREE.MeshStandardMaterial({ color: '#dfe5e8', roughness: 0.9 }); const p = new THREE.Mesh(new THREE.PlaneGeometry(7 * S, 3 * S), hw); p.position.copy(A(6.2, 1.5, -2.5)); p.rotation.y = -Math.PI / 2; add(p);
    for (const z of [-4.2, -3.2, -1.6, -0.6]) pfAt('locker-bank-1784b8', 6.15, 0, z, { ry: -Math.PI / 2 }); point('#fff4e6', [5.2, 2.7, -2.4], 6, 4); }
  // the window wall: frames, the outside view, a sill; the sun comes through (an opaque view plane, no glass)
  { const view = SC.windowView(9, 4, 'trees'); view.position.copy(A(-6.0, 1.6, 0)); view.rotation.y = Math.PI / 2; add(view);
    const fr = new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.5 });
    box(new THREE.MeshStandardMaterial({ map: wm.map, roughness: 0.92 }), 0.1, 0.95, 7, -4.02, 0.475, 0); box(fr, 0.1, 0.35, 7, -4.02, 2.82, 0);
    for (const z of [-3.45, -2.1, -0.7, 0.7, 2.1, 3.45]) box(fr, 0.12, 1.7, 0.1, -4.02, 1.8, z); box(fr, 0.25, 0.05, 7, -3.95, 0.97, 0);
    for (const z of [-2.8, -1.4, 0, 1.4, 2.8]) { const b = SC.blinds(1.2, 0.55, 12); b.position.copy(A(-3.92, 2.45, z)); b.rotation.y = Math.PI / 2; add(b); } }
  // the ceiling: a plain slab, strip lights
  { const cm = new THREE.MeshStandardMaterial({ color: '#f2f0ea', roughness: 0.92 }); const c = new THREE.Mesh(new THREE.PlaneGeometry(8 * S, 7 * S), cm); c.rotation.x = Math.PI / 2; c.position.copy(A(0, CEIL, 0)); c.receiveShadow = true; add(c);
    for (const x of [-2, 0, 2]) for (const z of [-2, 0.5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.25 * S, 0.05 * S, 1.3 * S), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6e6', emissiveIntensity: 1.2 })); l.position.copy(A(x, CEIL - 0.03, z)); add(l); } }
  // the board, the maths, the clock, the teacher's desk and chair (her cardigan over it), the skeleton corner, shelves, posters
  { pfAt('teaching-board-7ba611', -0.3, 0, -3.44); const bm = D.boardMath(2.0, 0.85); bm.position.copy(A(-0.3, 1.5, -3.385)); add(bm); W.board = bm;
    pfAt('wall-clock-0c555c', 1.9, 0, -3.44); pfAt('teacher-s-desk-381eeb', -2.4, 0, -2.45, { ry: 0.1 }); pfAt('classroom-globe-16a96e', -2.0, 0.78, -2.4); pfAt('exercise-book-stack-266d9d', -2.75, 0.78, -2.4);
    const ch = pfAt('office-chair-7c9874', -2.45, 0, -3.05, { ry: Math.PI * 0 }); void ch;
    const mg = D.mug('#d83a2a'); mg.position.copy(A(-2.15, 0.78, -2.55)); add(mg);
    W.chairCardi = D.cardiganDraped(); W.chairCardi.position.copy(A(-2.45, 1.02, -3.3)); scene.add(W.chairCardi);
    pfAt('library-shelf-run-570904', -3.2, 0, 3.3, { ry: Math.PI }, true); pfAt('library-shelf-run-570904', 2.6, 0, 3.3, { ry: Math.PI }, true);
    pfAt('filing-cabinet-f8a251', 3.6, 0, -3.15, { ry: -Math.PI / 2 }); pfAt('taro-plant-8c0493', -3.6, 0, -3.1);
    pfAt('wall-display-board-626293', 3.93, 0.05, 1.4, { ry: -Math.PI / 2 });
    for (const [i, x, z, ry] of [[0, -1.9, -3.47, 0], [2, 1.2, 3.47, Math.PI], [3, -1.0, 3.47, Math.PI], [4, 3.97, 0.0, -Math.PI / 2]]) { const p = SC.poster(i); p.position.copy(A(x, 1.6, z)); p.rotation.y = ry; add(p); }
    const tc = SC.chalk('MATH TEST TODAY', 1.2, 0.3, 110); void tc; }
  // the desks (the Sketchfab desk with its chair, the pupil faces local +x: turned to face the board), backpacks by some
  const deskSrc = await X.loadModel('sf771_desk');
  W.rowDesks = []; W.deskSrc = [];
  const DM = (d) => { const g = X.fitModel(deskSrc.clone(true), { size: 0.75 }); g.position.copy(A(d.x, 0, d.z)); g.rotation.y = Math.PI / 2; return g; };
  const allDesks = []; for (const z of ROWS) for (const x of COLS) allDesks.push(v3(x, 0, z));
  for (const d of allDesks) { const g = DM(d); add(g, d.z > CUTZ - 0.2); if (d.z > CUTZ - 0.2) { W.rowDesks.push(g); W.deskSrc.push({ p: g.position.clone(), q: g.quaternion.clone(), front: true }); } }
  { const d0 = DM(MYDESK); d0.updateMatrixWorld(true); let cb = null, tb = null; d0.traverse((o) => { if (o.name === 'ASIENTO1') cb = new THREE.Box3().setFromObject(o); if (o.name === 'MESA') tb = new THREE.Box3().setFromObject(o); });
    W.chairDZ = cb ? (cb.getCenter(v3()).z - d0.position.z) / S : 0.4; W.seatY = cb ? cb.max.y / S : 0.42; W.deskTop = tb ? tb.max.y / S : 0.72;
    console.warn('desk: chairDZ', W.chairDZ.toFixed(2), 'seat', W.seatY.toFixed(2), 'top', W.deskTop.toFixed(2)); }
  W.hipDrop = 0;   // measured below once a seated pose is known
  // the flying desks (five: the back row's) and their slots on the tower
  W.flyDesks = []; W.deskSlots = [];
  for (let i = 0; i < NDESK; i++) { const g = DM(v3(0, 0, 0)); g.visible = false; prop(g); W.flyDesks.push(g);
    const h = 0.48 + i * 0.47, tilt = [[0.1, 0.4, 0.05], [Math.PI, -0.3, 0.12], [0.2, 1.4, -0.15], [Math.PI - 0.15, 0.9, 0.1], [0.05, -0.8, 0.22]][i];
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt[0], Math.PI / 2 + tilt[1], tilt[2])); W.deskSlots.push({ p: A(HOLE.x + (hash(i + 3) - 0.5) * 0.18, h + (tilt[0] > 1 ? 0.75 : 0), HOLE.z + (hash(i + 5) - 0.5) * 0.18), q }); }
  while (W.deskSrc.length < NDESK) { W.deskSrc.push({ p: A(-3.4, 0, 2.4), q: new THREE.Quaternion() }); }
  // backpacks: yours, and the six for the pile (the reference's teal / yellow / purple / green)
  const bagSrc = pf('pupil-backpack-d9b5fb');
  const tint = (o, col) => { o.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); if (m.material.color && m.material.color.getHSL({}).s > 0.25) m.material.color.set(col); } }); return o; };
  W.yourBag = prop(tint(bagSrc.clone(true), '#18b0b8'));
  W.bags = ['#18b0b8', '#f2c418', '#7a3ad6', '#2aa05a', '#e0408a', '#2a5ad6'].map((c) => prop(tint(bagSrc.clone(true), c)));
  W.bagSlots = W.bags.map((_, i) => ({ p: A((hash(i + 1) - 0.5) * 0.3, 0.12 + Math.floor(i / 2) * 0.24 - (i === 0 ? 0.06 : 0), (hash(i + 2) - 0.5) * 0.25), q: new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + (hash(i + 4) - 0.5) * 0.4, hash(i + 3) * 3, (hash(i + 6) - 0.5) * 0.3)) }));
  for (const [x, z, r] of [[-2.9, -1.0, 0.4], [-0.6, -1.0, -0.3], [3.1, -1.0, 0.6], [-1.75, 0.35, 0.2]]) { const b = tint(bagSrc.clone(true), ['#e05a2a', '#3a8ad6', '#2aa05a', '#d6c23a'][Math.floor(hash(x * 3) * 4)]); b.position.copy(A(x + 0.42, 0, z)); b.rotation.y = r; add(b); }
  // the lid (the slammed tile) and its path: lying beside the hole while it is open
  W.lid = prop(D.lid(fm));
  W.lidPose = (t) => { const on = A(HOLE.x, 0.0, HOLE.z), off = A(HOLE.x + 0.62, 0.016, HOLE.z + 0.55), qOff = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.35, 0));
    if (t < T.holeOpen) return { p: on, q: new THREE.Quaternion(), onHole: true };
    if (t < T.to) { const u = clamp((t - T.holeOpen) / 0.25); const p = lp3(on, off, easeOut(u)); p.y += Math.sin(u * Math.PI) * 0.3 * S; return { p, q: new THREE.Quaternion().slerp(qOff, u), onHole: false }; }
    if (t >= T.have && t < T.climb) return { p: on, q: new THREE.Quaternion(), onHole: true };
    if (t < T.slam - 0.3) return { p: off, q: qOff, onHole: false };
    if (t < T.slamHit) { const u = clamp((t - (T.slam - 0.3)) / (T.slamHit - T.slam + 0.3)); const p = lp3(off, on, u); p.y += Math.sin(u * Math.PI) * 0.35 * S * (1 - u); const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.8 * Math.sin(u * Math.PI), 0.35 * (1 - u), 0)); return { p, q, onHole: false }; }
    return { p: on, q: new THREE.Quaternion(), onHole: true }; };
  // the skeleton by the board (on its stand); her glasses and cardigan for it
  { const src = await X.loadModel('sf861_skeleton'); src.traverse((o) => { if (o.isMesh && /OutLine/i.test(o.name + (o.material?.name || ''))) o.visible = false; if (o.isMesh) { o.material.color?.set('#f2ecdc'); } });
    const sk = X.fitModel(src, { size: 1.62 }); const stand0 = new THREE.Group(); stand0.add(sk); sk.position.y = 0.08 * S;
    const metal = new THREE.MeshStandardMaterial({ color: '#9aa2a8', metalness: 0.8, roughness: 0.35 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * S, 0.24 * S, 0.04 * S, 24), metal); base.position.y = 0.02 * S; stand0.add(base);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015 * S, 0.015 * S, 1.0 * S, 10), metal); pole.position.set(0, 0.55 * S, -0.12 * S); stand0.add(pole);
    stand0.position.copy(A(SKEL.x, 0, SKEL.z)); stand0.rotation.y = 0; add(stand0); W.skel = stand0;
    stand0.updateMatrixWorld(true); const bb = new THREE.Box3(); sk.traverse((o) => { if (o.isMesh && o.visible) bb.expandByObject(o); }); console.warn('skeleton top', (bb.max.y / S).toFixed(2)); W.skelBox = bb; const hy = bb.max.y / S;
    W.skelHead = () => A(SKEL.x, hy - 0.12, SKEL.z + 0.02); W.skelChest = () => A(SKEL.x, hy - 0.42, SKEL.z);
    W.skelPlace = (t) => {};
    const gsrc = await X.loadModel('sf774_glasses2'); const mkG = () => { const g = X.fitModel(gsrc.clone(true), { size: 0.135, axis: 'x' }); return g; };
    W.skGlasses = prop(mkG()); W.skGlasses.position.copy(W.skelHead().add(A(0, -0.02, 0.1)));
    W.tGlasses = prop(mkG()); W.floorGlasses = prop(mkG()); W.flyGlasses = prop(mkG());
    W.skCardi = prop(D.cardigan(0.15, 0.48)); W.skCardi.position.copy(A(SKEL.x, hy - 0.27, SKEL.z - 0.01));
    // the teacher's glasses: on her face (in head space)
    const c = W.teach; rs(c); c.root.position.set(0, 0, 0); c.root.scale.setScalar(LSC); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); });
    const hc = hb.getCenter(v3()); W.glassLocal = c.head.worldToLocal(v3(hc.x, hb.min.y + (hb.max.y - hb.min.y) * 0.42, hb.max.z + 0.01 * S)); }
  // the principal's way in: the door swings open as he comes
  // ---- the class: eight pupils at their desks
  const seats = [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 0], [0, 1], [1, 1]];
  W.kids = KIDS.map((av, i) => { const c = mk(av, false); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); return { c, d: v3(COLS[seats[i][0]], 0, ROWS[seats[i][1]]) }; });
  // the seat height: drop the root so the seated hips sit on the chair
  { const c = W.you; stand(c, A(0, 0, 0), 0); sitPose(c, 1); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.legs.forEach((l) => l.traverse((o) => { if (o.isMesh) hb.expandByObject(o); })); const hip = c.hips.getWorldPosition(v3());
    W.hipDrop = 0; W.seatOff = (hb.min.y + 0.0); console.warn('seated: legs min y', (hb.min.y / S).toFixed(2), 'hips', (hip.y / S).toFixed(2));
    // stand(c, p) puts the feet at p.y; seated, the thighs' underside should rest on the seat: root y = seatY - thigh underside
    let under = 1e9; c.legs.forEach((l) => { l.updateMatrixWorld(true); const b2 = new THREE.Box3(); l.traverse((o) => { if (o.isMesh && !c.knee.some((k) => k === o.parent && false)) b2.expandByObject(o); }); under = Math.min(under, b2.max.y); });
    W.thighUnder = qn('thu', 0.47); }
  W.hipDrop = W.thighUnder * S;
  // ================= the DIRT ROOM under the desk: floor 2.65 m down, earth walls, timber beams, the room's furniture
  { const floor = D.dirtWall(CAVE.x1 - CAVE.x0, CAVE.z1 - CAVE.z0, { seed: 4, amp: 0.025, rep: 1.6 }); floor.rotation.x = -Math.PI / 2; floor.position.copy(A((CAVE.x0 + CAVE.x1) / 2, FLOOR2, (CAVE.z0 + CAVE.z1) / 2)); add(floor);
    const h = SLAB - FLOOR2, cy = (SLAB + FLOOR2) / 2;
    const back = D.dirtWall(CAVE.x1 - CAVE.x0, h, { seed: 1 }); back.position.copy(A((CAVE.x0 + CAVE.x1) / 2, cy, CAVE.z0)); add(back);
    const lw = D.dirtWall(CAVE.z1 - CAVE.z0, h, { seed: 2 }); lw.rotation.y = Math.PI / 2; lw.position.copy(A(CAVE.x0, cy, (CAVE.z0 + CAVE.z1) / 2)); add(lw);
    const rw = D.dirtWall(CAVE.z1 - CAVE.z0, h, { seed: 3 }); rw.rotation.y = -Math.PI / 2; rw.position.copy(A(CAVE.x1, cy, (CAVE.z0 + CAVE.z1) / 2)); add(rw);
    const fw = D.dirtWall(CAVE.x1 - CAVE.x0, h, { seed: 5 }); fw.rotation.y = Math.PI; fw.position.copy(A((CAVE.x0 + CAVE.x1) / 2, cy, CAVE.z1)); add(fw, true);
    // the roof: the slab's underside (soil) with the timber beams
    for (const z of [-1.85, 0.4]) { const b = D.beam(CAVE.x1 - CAVE.x0 - 0.05); b.position.copy(A((CAVE.x0 + CAVE.x1) / 2, SLAB - 0.09, z)); add(b); }
    for (const x of [CAVE.x0 + 0.15, CAVE.x1 - 0.15]) for (const z of [-1.85, 0.4]) { const p = D.beam(h - 0.18, 0.14, 0.14); p.rotation.z = Math.PI / 2; p.position.copy(A(x, cy - 0.09, z)); add(p, z > 0.4 && false); }
    // the hole's shaft: four soil faces (inside the slab boxes they are already the boxes' sides); the ladder up to it
    const lad = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: '#9a6a3e', map: D.woodTex(), roughness: 0.8 });
    const bot = A(HOLE.x, FLOOR2, HOLE.z - 0.88), top = A(HOLE.x, 0.02, HOLE.z - 0.3); const len = bot.distanceTo(top), dir = top.clone().sub(bot).normalize();
    for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, len, 0.05 * S), wood); r.position.copy(bot.clone().lerp(top, 0.5)).add(A(s * 0.2, 0, 0)); r.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); r.castShadow = true; lad.add(r); }
    for (let i = 1; i < 10; i++) { const p = bot.clone().lerp(top, i / 10); const r = new THREE.Mesh(new THREE.CylinderGeometry(0.018 * S, 0.018 * S, 0.42 * S, 8), wood); r.rotation.z = Math.PI / 2; r.position.copy(p); r.castShadow = true; lad.add(r); }
    void lad;   // no ladder: it blocked every dirt-room view (you are only seen coming out of the hole)
    // the furniture (from "have"): the rug, the pouf, the crate with a cup and a box, the string lights, the poster, the lamp glow
    const furn = new THREE.Group(); scene.add(furn); W.furn = furn;
    const rg = D.rug(0.95); rg.position.copy(A(BEAN.x, FLOOR2 + 0.01, BEAN.z)); furn.add(rg);
    W.bean = D.beanbag(); W.bean.position.copy(A(BEAN.x, FLOOR2 + 0.015, BEAN.z)); furn.add(W.bean);
    const cr = pf('wooden-crate-e46521'); const cb = pfBox('wooden-crate-e46521'); cr.position.copy(A(CRATE.x, FLOOR2, CRATE.z)); cr.rotation.y = 0.3; furn.add(cr); W.crateTop = cb.max.y;
    const cup = D.mug('#e02a2a'); cup.position.copy(A(CRATE.x - 0.08, FLOOR2 + cb.max.y, CRATE.z + 0.06)); furn.add(cup);
    const yb = new THREE.Mesh(new THREE.BoxGeometry(0.16 * S, 0.12 * S, 0.12 * S), new THREE.MeshStandardMaterial({ color: '#f2c418', roughness: 0.5 })); yb.position.copy(A(CRATE.x + 0.1, FLOOR2 + cb.max.y + 0.06, CRATE.z - 0.05)); yb.castShadow = true; furn.add(yb);
    W.rulerRest = A(CRATE.x - 0.02, FLOOR2 + cb.max.y + 0.004, CRATE.z + 0.15);
    W.ruler = prop(D.ruler()); W.rulerOnCrate = D.ruler(); W.rulerOnCrate.position.copy(W.rulerRest); W.rulerOnCrate.rotation.y = 0.4; furn.add(W.rulerOnCrate);
    furn.add(D.stringLights(v3(CAVE.x0 + 0.1, SLAB - 0.22, CAVE.z0 + 0.06), v3(CAVE.x1 - 0.1, SLAB - 0.22, CAVE.z0 + 0.06), 14, 0.16));
    furn.add(D.stringLights(v3(CAVE.x0 + 0.06, SLAB - 0.22, CAVE.z0 + 0.1), v3(CAVE.x0 + 0.06, SLAB - 0.25, CAVE.z1 - 0.2), 10, 0.14));
    furn.add(D.stringLights(v3(CAVE.x1 - 0.06, SLAB - 0.22, CAVE.z0 + 0.1), v3(CAVE.x1 - 0.06, SLAB - 0.25, CAVE.z1 - 0.2), 10, 0.14));
    { const tx = await new THREE.TextureLoader().loadAsync('/web/assets/eggs/llamacorn.jpg'); tx.colorSpace = THREE.SRGBColorSpace; const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.55 * S, 0.55 * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 })); pic.position.copy(A(0.95, FLOOR2 + 1.35, CAVE.z0 + 0.09)); furn.add(pic); }
    { const tx = await new THREE.TextureLoader().loadAsync('/web/assets/eggs/roblox_song.jpg'); tx.colorSpace = THREE.SRGBColorSpace; const pic = new THREE.Mesh(new THREE.PlaneGeometry(0.42 * S, 0.42 * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 })); pic.position.copy(A(CAVE.x1 - 0.09, FLOOR2 + 1.3, -0.55)); pic.rotation.y = -Math.PI / 2; furn.add(pic); }
    // the book columns (they grow in the "books" beat; they stay after)
    W.stack = STACKS.map(([x, z], i) => { const s = D.bookStack(Math.round((SLAB - FLOOR2) / 0.044) + 1, i + 1); s.position.copy(A(x, FLOOR2 + 0.01, z)); scene.add(s); return s; });
    // trim each column to end just under the roof (no clipping)
    W.stack.forEach((s) => { s.userData.books = s.userData.books.filter((b) => { const top = b.position.y + b.children[0].scale.y / 2; if (top > SLAB - FLOOR2 - 0.03) { b.visible = false; b.parent.remove(b); return false; } return true; }); });
    W.carry = prop(D.bookStack(3, 9));
    W.heap = prop(D.heap(0.55, 0.42)); W.heap.visible = false;
    W.pit = prop(new THREE.Mesh(new THREE.CircleGeometry(0.28 * S, 24), new THREE.MeshStandardMaterial({ color: '#2a1a0e', roughness: 1 }))); W.pit.rotation.x = -Math.PI / 2; W.pit.position.copy(A(PIT.x, FLOOR2 + 0.012, PIT.z));
    W.pitHeap = prop(D.heap(0.3, 0.22, 7)); W.pitHeap.position.copy(A(PIT.x + 0.55, FLOOR2, PIT.z - 0.15));
  }
  // the end chair (you sit in front of the tower)
  W.endChair = prop(pf('stacking-pupil-chair-738aac')); W.endChair.position.copy(A(HOLE.x + 0.05, 0, HOLE.z + 1.2)); W.endChair.rotation.y = Math.PI;
  W.marker = prop(D.marker());
  W.teachXAt = (ts) => { const s = ctx.__sv; void s; return lerp(-1.9, 3.0, easeInOut(clamp((ts - (T.but1 - 0.6)) / (T.footsteps + 0.35 - (T.but1 - 0.6))))); };
  W.writing = (t) => { const s = (t - T.so2 - 0.9); if (s < 0) return 0; const ph = s % 1.45; return ph < 1.05 ? 1 : 0; };
  W.dugAt = (t) => { let k = 0; for (let x = T.so2 + 0.9; x < Math.min(t, T.but3); x += 0.05) k += W.writing(x) * 0.05; return k / 3.0; };

  // ================= light
  // the sun through the windows (the classroom's key: shadowed), the strip lights' fill, the dirt room's warm spot (shadowed) and bulbs
  spot('#fff0d6', [-3.7, 2.7, 1.2], [1.0, 0.0, -0.9], qn('sun', 260), { angle: 1.0, pen: 0.55, dist: 14 });
  point('#fff4ea', [0, 2.75, -1.0], qn('strip', 9), 5.5); point('#fff4ea', [0.5, 2.75, 1.8], qn('strip2', 5), 4.5);
  spot('#ffc88a', [BEAN.x + 0.1, SLAB - 0.12, 0.65], [BEAN.x, FLOOR2, -0.9], qn('cavek', 95), { angle: 1.15, pen: 0.7, dist: 5, map: 1024 });
  point('#ffc070', [1.1, SLAB - 0.3, CAVE.z0 + 0.35], qn('bulbs', 3.5), 1.6); point('#ffc070', [CAVE.x0 + 0.35, SLAB - 0.3, -0.2], 2.2, 1.4); point('#ffc070', [CAVE.x1 - 0.35, SLAB - 0.3, -0.2], 2.2, 1.4);
  W.rimW = new THREE.DirectionalLight(RIM.warm, 0); W.rimC = new THREE.DirectionalLight(RIM.cool, 0); scene.add(W.rimW, W.rimW.target, W.rimC, W.rimC.target);
  // ================= effects
  W.sparks = B.sparks(scene, 200); W.dust = B.dustSprites(scene, 260); W.debris = B.debris(scene, 700);
  W.motes = SC.motes(220); scene.add(W.motes); W.caveMotes = SC.motes(160, '#ffd8a0'); scene.add(W.caveMotes);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx); for (const o of [W.lid, W.you.root, W.skel, W.skGlasses, W.skCardi]) W.cm.keep(o);
  W.shots = shots();
  window.__ep861 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, 3.5, T);
}
