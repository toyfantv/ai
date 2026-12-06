// ep868 INV-058 "High School Group Projects" (video-farm stories/oddtilt-originals/INV-058_high_school_group_projects.md: the
// user's school hook shorts, script 11, 2026-12-06), ~30 s, 9:16, narrated by Brady J (tools/ep868/narr.py).
// Third-period history: you (the tech trend boy) type the group slideshow behind a wall of paper while Kyle (the emo trend boy)
// squeezes a bottle of school glue into his mouth. You hold out a marker (one sentence); Kyle rams a rolling whiteboard into your
// chest (impact frame) and you fly backwards into the open elevator in the wall, down the shaft (B1..B20) and out of the ceiling
// of an underground China station (a red gate, lanterns, a pagoda, Goku, Bob and Ankha waiting). A bullet train clips your
// sneakers (impact frame) and carries you out of a tunnel onto Mount Everest, face first into the snow. Standing knee deep with the
// laptop up, you shout. The avalanche comes down; you surf it on a boulder, straight through the classroom wall, onto Kyle, who is
// presenting YOUR slideshow (impact frame): Kyle is flat under the boulder; you stand on it with the laptop.
// Sets in metres (S = 3.4 units a metre); only the shot's set is shown. Props in engine/group868.js.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=class|china|everest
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
import * as D from '../engine/dodge854.js';
import * as G8 from '../engine/group868.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep868';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: 'farm_trend_soft_boy', kyle: 'farm_trend_emo_boy', luffy: 'farm_luffy', gojo: 'farm_gojo', goku: 'farm_goku' };
const LSC = 1.1;
const VILL = ['raymond', 'marshal', 'lolly', 'bob', 'ankha'];
const G = 9.8;

// ---- light per set: the warm recipe (ep850 flag): a ~3200-3500 K amber key, a cool dim fill, cream whites; vivid and clear
const WK = '#ffd29e', WF = '#c6d6ff';
const BASE = { ...DAY, ...P({ top: '#3a78cc', horizon: '#ffc890', haze: '#d6e8f2', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const CLASSE = { ...BASE, ...P({ hemiSky: '#c4d2ec', hemiGround: '#6a5a48', sunColor: WK }), sunDir: v3(0.6, 0.7, 0.35), sunI: qn('csun', 0.8), hemiI: 0.46, amb: 0.05, envI: 0.4, bounce: 0.3, exposure: qn('cx', 1.0) };
const CHINAE = { ...BASE, ...P({ top: '#0a0606', horizon: '#1a0c08', haze: '#1a0c08', hemiSky: '#b0a4c8', hemiGround: '#4a2a20', sunColor: WK }), sunDir: v3(0.4, 0.8, 0.5), sunI: qn('hsun', 0.6), hemiI: 0.6, amb: 0.07, envI: 0.5, bounce: 0.35, exposure: qn('hx', 1.75) };
const EVE = { ...BASE, ...P({ top: '#2f6fd0', horizon: '#ffdcb4', haze: '#d8e4ee', sunColor: '#ffd8a8', hemiSky: '#d0dcf0', hemiGround: '#c0c8d2' }), sunDir: v3(0.6, 0.45, 0.65), sunI: qn('esun', 2.3), hemiI: 0.42, amb: 0.04, envI: 0.38, bounce: 0.22, exposure: qn('ex', 0.74) };
const ENVS = { class: CLASSE, china: CHINAE, everest: EVE };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { class: [0, 0], china: [400, 0], everest: [900, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lc = (x, y, z) => L('class', x, y, z), Lh = (x, y, z) => L('china', x, y, z), Le = (x, y, z) => L('everest', x, y, z);
const DESKH = 0.9;
const ROOM = { x0: -4.5, x1: 4.5, z0: -4, z1: 4.2, h: 3.2 };
const GT = [{ x: -0.4, z: 0.9 }, { x: 0.4, z: 0.9 }];          // the group table (two desks): you, Kyle (facing -z)
const AISLE_Z = -0.8;                                           // the shove happens along x here
const YOU1 = v3(-1.0, 0, AISLE_Z), KYLE1 = v3(0.8, 0, AISLE_Z), BOARD0 = v3(0.15, 0, AISLE_Z);
const BRY = Math.PI / 2 + 0.55;   // the board's yaw (its writing angled toward the front cameras)
const ELEV = { x: ROOM.x0, z: AISLE_Z };
const PRES = v3(0.7, 0, -3.0), TEACH = v3(-3.5, 0, -3.4), SCREEN = v3(0.75, 1.85, ROOM.z0 + 0.05);
const HOLE = { z0: -3.7, z1: -1.5 };                            // the burst in the right wall
const CEIL = 14, LANDX = 0;                                     // china: the cavern ceiling, where you land on the track
const LAND_E = v3(20, 0, 6);                                    // everest: where you plough into the snow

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
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const floorIt = (o, y0) => { o.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(o); o.position.y += y0 - bb.min.y; o.updateMatrixWorld(true); };

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    ninety: inLine(0, 'ninety'), work: inLine(0, 'work'), kyle0: inLine(0, 'kyle'), glue: inLine(0, 'glue'),
    ask: inLine(1, 'ask'), write: inLine(1, 'write'), sentence: inLine(1, 'sentence'), he: inLine(1, 'he'), shoves: inLine(1, 'shoves'), chest: inLine(1, 'chest'), knocking: inLine(1, 'knocking'), down: inLine(1, 'down'), shaft: inLine(1, 'shaft'), sub: inLine(1, 'subterranean'), china: inLine(1, 'china'),
    bullet: inLine(2, 'bullet'), clips: inLine(2, 'clips'), sneakers: inLine(2, 'sneakers'), flinging: inLine(2, 'flinging'), tunnel: inLine(2, 'tunnel'), everest: inLine(2, 'everest'),
    credit: inLine(3, 'credit'), fck: inLine(3, 'f*cking'), slideshow: inLine(3, 'slideshow'),
    ride: inLine(4, 'ride'), avalanche: inLine(4, 'avalanche'), straight: inLine(4, 'straight'), third: inLine(4, 'third-period'), history: inLine(4, 'history'), crushW: inLine(4, 'crush'), flat: inLine(4, 'flat'), boulder: inLine(4, 'boulder'),
  });
  T.squeeze = T.kyle0 + 0.1;              // Kyle squeezes the glue into his mouth
  T.grab = T.he - 0.15;                   // Kyle grabs the board's frame
  T.push = T.chest - 0.42;               // the push starts
  T.hit = T.chest - 0.02;                 // the board slams into your chest
  T.inE = T.hit + 0.42;                   // you're through the elevator doors
  T.fall0 = T.down - 0.06;                // the shaft
  T.land = T.china + 0.12;                // onto the tracks in China
  T.up = T.bullet - 0.15;                 // you get up
  T.clip = T.clips + 0.06;                // the train clips your sneakers
  T.out = T.flinging - 0.02;              // out of the tunnel (Everest)
  T.plow = T.everest + 0.12;              // face first into the snow
  T.rumble = T.slideshow + 0.15;          // the avalanche breaks off up the mountain
  T.hopOn = T.ride + 0.12;                // onto the boulder
  T.burst = T.third + 0.12;               // through the classroom wall
  T.crush = T.crushW + 0.12;              // onto Kyle
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const c = Lc, h = Lh, e = Le;
  add('class', () => 0, 'class', (u) => ({ pos: c(qn('c1x', 0.05) + 0.1 * u, qn('c1y', 1.5), qn('c1z', -1.45) + 0.2 * u), look: c(qn('c1lx', 0.0), qn('c1ly', 1.12), qn('c1lz', 1.3)), fov: qn('c1f', 60) }), poseClass);
  add('glue', () => T.kyle0 - 0.1, 'class', (u) => ({ pos: c(qn('c2x', 0.85) - 0.05 * u, qn('c2y', 1.4), qn('c2z', -0.55) + 0.1 * u), look: c(qn('c2lx', 0.38), qn('c2ly', 1.12), qn('c2lz', 1.15)), fov: qn('c2f', 58) }), poseClass);
  add('ask', () => T.l1 - 0.04, 'class', (u) => ({ pos: c(qn('a1x', -0.3) + 0.1 * u, qn('a1y', 1.55), qn('a1z', -3.7)), look: c(qn('a1lx', -0.1), qn('a1ly', 1.05), qn('a1lz', AISLE_Z)), fov: qn('a1f', 70) }), poseClass);
  add('shove', () => T.chest - 0.62, 'class', (u, t) => { const k = smooth(T.hit - 0.05, T.inE, t); return { pos: c(qn('s1x', -0.6) - 1.0 * k, qn('s1y', 1.5), qn('s1z', -3.55)), look: c(lerp(-0.5, -3.6, k), 1.05, AISLE_Z), fov: qn('s1f', 72) }; }, poseClass);
  add('shaft', () => T.fall0, 'china', (u, t) => { const y = W.fallY(t); return { pos: h(0.55, y + 3.2, 0.5), look: h(-0.05, y - 6, -0.05), fov: qn('shf', 76), roll: 0.25 + 1.2 * u }; }, poseChina);
  add('china', () => T.sub - 0.04, 'china', (u) => ({ pos: h(qn('h1x', 8.5) - 1.0 * u, qn('h1y', 2.6), qn('h1z', 10.5) - 0.8 * u), look: h(qn('h1lx', 0.2), qn('h1ly', 4.2) - 2.6 * u, qn('h1lz', -1.0)), fov: qn('h1f', 70) }), poseChina);
  add('train', () => T.l2 - 0.04, 'china', (u) => ({ pos: h(qn('t1x', 3.2) + 0.3 * u, qn('t1y', 1.25), qn('t1z', 4.2)), look: h(qn('t1lx', -1.4), qn('t1ly', 1.3), qn('t1lz', 0)), fov: qn('t1f', 66) }), poseChina);
  add('fling', () => T.out, 'everest', (u, t) => { const p = W.flyE(t).p; const f = lp3(Le(6, 3, 2), p, 0.75); return { pos: e(qn('f1x', 16), qn('f1y', 3.2), qn('f1z', 19)), look: f, fov: qn('f1f', 64) }; }, poseEverest);
  add('angry', () => T.l3 - 0.04, 'everest', (u) => ({ pos: e(LAND_E.x + qn('agx', 0.75) - 0.1 * u, qn('agy', 1.35), LAND_E.z + qn('agz', 2.9) - 0.2 * u), look: e(LAND_E.x + 0.05, qn('agly', 1.15), LAND_E.z), fov: qn('agf', 62) }), poseEverest);
  add('aval', () => T.l4 - 0.04, 'everest', (u, t) => { const b = W.bould(t).p; return { pos: b.clone().add(M(qn('avx', 6.5), qn('avy', 1.6), qn('avz', 7.5) - 2 * u)), look: b.clone().add(M(-0.3, 2.0, -2.0)), fov: qn('avf', 64) }; }, poseEverest);
  add('burst', () => T.third - 0.04, 'class', (u) => ({ pos: c(qn('b1x', -4.0), qn('b1y', 2.4), qn('b1z', -0.1)), look: c(qn('b1lx', 1.8), qn('b1ly', 1.3), qn('b1lz', -2.5)), fov: qn('b1f', 66) }), poseClass);
  add('end', () => T.flat + 0.2, 'class', (u) => ({ pos: c(qn('enx', -0.9) + 0.2 * u, qn('eny', 2.5), qn('enz', 1.6) - 0.3 * u), look: c(PRES.x + 0.1, qn('enly', 1.45), PRES.z + 0.4), fov: qn('enf', 64) }), poseClass);
  Sx.sort((x, y) => x.t0() - y.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- motion (pure in t)
// the shove: the board from BOARD0 to the hit, then on a little; you fly back into the elevator
const boardX = (t) => { const xHit = YOU1.x + 0.32; if (t < T.push) return BOARD0.x; if (t < T.hit) return lerp(BOARD0.x, xHit, easeOut(0.3 + 0.7 * (t - T.push) / (T.hit - T.push)) * 1.0); const a = t - T.hit; return xHit - 0.9 * (1 - Math.exp(-a * 5)); };
function flyClass(t) { const a = t - T.hit, D0 = T.inE - T.hit, u = clamp(a / D0); const p = lp3(v3(YOU1.x, 1.0, AISLE_Z), v3(ELEV.x - 0.6, 1.1, ELEV.z), u); p.y += 0.35 * 4 * u * (1 - u); return { p, rot: v3(-0.4 - 0.6 * u, Math.PI / 2, 0.2 * u) }; }
// the shaft and the cavern: you fall from the top of the shaft (CEIL + 60) to the track (ballast top ~0.3)
function fallY(t) { if (t < T.sub) { const u = clamp((t - T.fall0) / (T.sub - T.fall0)); return CEIL + 60 * (1 - u) + 2.5; } const u = clamp((t - T.sub) / (T.land - T.sub)); return lerp(CEIL + 2.5, 0.55, u * u); }
// the train: the nose's x (china) from the clip back; you carried ahead of it
const TRAINV = 72;
const noseX = (t) => LANDX - 0.15 + TRAINV * (t - T.clip);
// the fling out of the portal (Everest): ballistic to LAND_E, then ploughing
function flyE(t) { const t0 = T.out, D0 = T.plow - t0, a = clamp(t - t0, 0, D0); const p0 = v3(0.8, 3.0, 0.2), vx = (LAND_E.x - p0.x) / D0, vz = (LAND_E.z - p0.z) / D0, g = 9.8 * 1.5, vy = (0.5 - p0.y + 0.5 * g * D0 * D0) / D0;
  const p = v3(p0.x + vx * a, p0.y + vy * a - 0.5 * g * a * a, p0.z + vz * a); return { p: Le(p.x, p.y, p.z), rot: v3(6 * a, 1.2, 4 * a) }; }
// the boulder on the avalanche (Everest): rolls toward +z past your spot; you hop on at hopOn
const BV = 15;
function bould(t) { const z = LAND_E.z - 1.2 + BV * (t - T.hopOn); const p = Le(LAND_E.x - 0.2, W.bTopE + 0.05, z); return { p, rot: (z - LAND_E.z) / 1.1 }; }

// ---------------------------------------------------------------- the poses
function laptopIn(c, k = 1) { // the laptop held up in both hands, the screen toward the camera (the angry shot) or under your arm
  const R = W.rightSide, Lf = W.leftSide, lp = W.laptopH; lp.visible = true;
  const p = L2W(c, 0, 0.92, 0.5); lp.position.copy(p); lp.rotation.set(0, c.root.rotation.y, 0); lp.updateMatrixWorld(true);
  for (const sd of [0, 1]) reach(c, sd, lp.localToWorld(v3((sd === Lf ? 1 : -1) * 0.17 * S, -0.12 * S, -0.02 * S)), v3(0.6 * W.sd(sd), -1, 0.2), k);
}
function poseClass(t) {
  const sh = W.shName, c = W.you, ky = W.kyle, R = W.rightSide, Lf = W.leftSide;
  W.laptopH.visible = false; W.glueH.visible = false; W.markerH.visible = false; W.pancake.visible = false; W.boulderC.visible = false; W.board.visible = true;
  // the classmates (seated) and the teacher
  W.studs.forEach((s, i) => { const v = s.c; if (v.isV) { v.root.visible = true; v.root.position.copy(s.p); v.root.position.y = Lc(0, 0, 0).y + sitAt(v, 0.46 * S); v.root.rotation.y = Math.PI; v.body('sit', t + i * 1.3); v.face({ eyes: t > T.burst && t > T.l4 ? 'wide' : blinkEyes(t, 3 + i), talk: null }); }
    else { stand(v, s.p, Math.PI); sitPose(v, 1, 1); v.root.position.y = W.seatRoot(0.455); for (const sd of [0, 1]) reach(v, sd, s.desk.clone().add(M(0.15 * W.sd(sd) * -1, 0.04, 0.12)), v3(0.5 * W.sd(sd), -1, 0)); if (t > T.burst && t > T.l4) { armsUp(v, 0.6); lookAtP(v, Lc(3.5, 1.5, -2.6), 0.8); } } });
  { const v = W.teach; v.root.visible = true; v.root.position.copy(Lc(TEACH.x, 0, TEACH.z)); v.root.rotation.y = t > T.l4 ? yawTo(TEACH, PRES) : 0.6; v.body(t > T.crush ? 'react_big' : t > T.burst ? 'shock' : 'idle', t > T.burst ? t - T.burst : t, { loop: t <= T.burst }); v.face({ eyes: t > T.burst ? 'wide' : blinkEyes(t, 5), talk: null }); }
  if (t < T.l1 - 0.04) {   // the opening: at the group table
    const s0 = W.seats[0], s1 = W.seats[1];
    stand(c, s0.p, Math.PI); sitPose(c, 1, 1); c.root.position.y = W.seatRoot(0.455); c.torso.rotation.x = 0.18;
    const ty = (s) => 0.03 * S * Math.max(0, Math.sin(t * 26 + s * 1.7));   // typing
    for (const sd of [0, 1]) reach(c, sd, W.keys.clone().add(v3(-0.08 * W.sd(sd) * S, 0.02 * S + ty(sd), 0)), v3(0.5 * W.sd(sd), -1, 0));
    face(c, t < T.kyle0 ? 'focused' : 'angry', t, 0.4); lookAtP(c, t < T.kyle0 + 0.3 ? W.screenC : ky.head.getWorldPosition(v3()), 0.7);
    stand(ky, s1.p, Math.PI); sitPose(ky, 1, 1); ky.root.position.y = W.seatRoot(0.455); ky.torso.rotation.x = -0.12; ky.root.rotation.z = 0.04;
    // Kyle: the glue bottle up to his mouth, upside down, squeezing
    const mouth = W.mouthOf(ky); const sq = 0.5 + 0.5 * Math.sin(t * 9);
    const side = L2W(ky, -0.2 * W.sd(R) * -1, 0, 0).sub(ky.root.position).setY(0).normalize();   // toward his right hand's side
    const fw = v3(0, 0, 1).applyQuaternion(ky.root.quaternion);
    const hp = mouth.clone().addScaledVector(side, 0.2 * S).addScaledVector(fw, 0.12 * S).add(v3(0, 0.1 * S, 0));
    reach(ky, R, hp, v3(0.8 * W.sd(R), -0.6, -0.2));
    const hand = handOf(ky, R); const dir = mouth.clone().sub(hand).normalize();
    W.glueH.visible = true; W.glueH.position.copy(hand).addScaledVector(dir, -0.06 * S); W.glueH.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); W.glueH.scale.set(1.5 + 0.08 * sq, 1.5 - 0.06 * sq, 1.5 + 0.08 * sq); reach(ky, Lf, L2W(ky, 0.2 * W.sd(Lf), 0.97, -0.3), v3(0.5 * W.sd(Lf), -1, 0));
    face(ky, t < T.squeeze ? 'happy' : 'grin', t, 0.7); lookAtP(ky, t > T.glue ? sh === 'glue' ? W.cam.position : c.head.getWorldPosition(v3()) : Lc(0.3, 2.6, -2.0), 0.5);
    W.board.position.copy(Lc(1.45, 0, -0.6)); W.board.rotation.y = BRY;
  } else if (t < T.l4 - 0.04) {   // the ask and the shove (you on your feet in the aisle, Kyle by the whiteboard)
    W.board.position.copy(Lc(boardX(t), 0, AISLE_Z)); W.board.rotation.y = BRY;
    // Kyle
    const bx = boardX(t), kx = t < T.grab ? KYLE1.x : bx + 0.5 + 0.12 * smooth(T.hit, T.hit + 0.3, t);
    stand(ky, Lc(t < T.grab ? KYLE1.x : lerp(KYLE1.x, kx, smooth(T.grab, T.grab + 0.15, t)), 0, AISLE_Z), t < T.grab - 0.2 ? -Math.PI / 2 : -Math.PI / 2);
    if (t < T.grab) { face(ky, 'happy', t, 0.7); lookAtP(ky, c.head.getWorldPosition(v3()), 0.8);
      reach(ky, R, L2W(ky, 0.25 * W.sd(R), 1.1, 0.2), v3(0.5 * W.sd(R), -1, 0)); reach(ky, Lf, L2W(ky, 0.15 * W.sd(Lf), 0.85, 0.1), v3(0.5 * W.sd(Lf), -1, 0)); ky.neck.rotation.z = 0.25 * Math.sin(t * 3);
      W.glueH.visible = true; W.glueH.position.copy(handOf(ky, R)).add(M(0, -0.05, 0)); W.glueH.rotation.set(0.2, 0, 0); W.glueH.scale.setScalar(1.5); }
    else { const lean = smooth(T.push - 0.1, T.hit, t); ky.torso.rotation.x = 0.15 + 0.45 * lean; ky.legs[0].rotation.x = -0.5 * lean; ky.legs[1].rotation.x = 0.4 * lean; ky.root.updateMatrixWorld(true);
      W.board.updateMatrixWorld(true); for (const sd of [0, 1]) reach(ky, sd, W.board.localToWorld(v3((sd === Lf ? -0.32 : 0.32) * S, 1.05 * S, 0.1 * S)), v3(0.5 * W.sd(sd), -1, 0)); face(ky, 'grin', t, 0.7, { noBlink: true }); lookAtP(ky, c.head.getWorldPosition(v3()), 0.6); }
    // you: hold out the marker; hit; fly backwards into the elevator; gone
    if (t < T.hit) { stand(c, Lc(YOU1.x, 0, AISLE_Z), Math.PI / 2); W.markerH.visible = true; const hp = L2W(c, 0.12 * W.sd(R), 1.25, 0.5); reach(c, R, hp, v3(0.5 * W.sd(R), -1, 0)); W.markerH.position.copy(handOf(c, R)); W.markerH.rotation.set(0, Math.PI / 2 + 0.3, 0.2);
      reach(c, Lf, L2W(c, 0.25 * W.sd(Lf), 1.1, 0.25), v3(0.5 * W.sd(Lf), -1, 0)); face(c, t > T.push ? 'shocked' : 'nervous', t, 0.4, { noBlink: t > T.push }); lookAtP(c, t > T.grab ? W.board.position.clone().add(M(0, 1.2, 0)) : ky.head.getWorldPosition(v3()), 0.8); }
    else if (t < T.inE + 0.05) { const f = flyClass(t); ragPose(c, Lc(f.p.x, f.p.y, f.p.z), f.rot.x, f.rot.y, f.rot.z, t, 0.8); face(c, 'scream', t, 0.4, { noBlink: true }); W.markerH.visible = true; const a = t - T.hit; W.markerH.position.copy(Lc(YOU1.x + 0.6 * a, 1.6 + 3 * a - 4.9 * a * a, AISLE_Z + 0.4 * a)); W.markerH.rotation.set(a * 14, 0, a * 9); }
    else c.root.visible = false;
  } else {   // the payback: Kyle presenting your slideshow; the boulder through the wall
    W.board.position.copy(Lc(3.2, 0, 1.8)); W.board.rotation.y = 0.3;
    const pb = W.boulderAt(t);
    if (t < T.crush) { stand(ky, Lc(PRES.x, 0, PRES.z), t > T.burst ? 0.9 * smooth(T.burst, T.burst + 0.25, t) : 0.25); ky.root.updateMatrixWorld(true);
      if (t < T.burst) { reach(ky, Lf, Lc(SCREEN.x - 0.5, 1.75, SCREEN.z + 0.4), v3(0.4 * W.sd(Lf), -1, 0)); reach(ky, R, L2W(ky, 0.25 * W.sd(R), 1.05, 0.15), v3(0.5 * W.sd(R), -1, 0)); face(ky, 'smug', t, 0.7); lookAtP(ky, Lc(0, 1.2, 2), 0.6); }
      else { armsUp(ky, 0.8); face(ky, 'scream', t, 0.7, { noBlink: true }); lookAtP(ky, pb.p, 0.9); }
      W.pancake.visible = false; }
    else { ky.root.visible = false; W.pancake.visible = true; }
    // the boulder (you riding it)
    W.boulderC.visible = t > T.burst - 0.02; W.boulderC.position.copy(pb.p); W.boulderC.rotation.set(0, 0, pb.rot); W.boulderC.updateMatrixWorld(true);
    if (t > T.burst - 0.02) { const top = pb.p.clone().add(M(0, W.bTop, 0)); stand(c, top, -Math.PI / 2 + 0.4 * smooth(T.crush, T.crush + 0.4, t) + (t > T.flat ? 1.1 * smooth(T.flat, T.flat + 0.4, t) : 0));
      c.legs[0].rotation.x = -0.35; c.legs[1].rotation.x = 0.35; c.knee.forEach((k) => { k.rotation.x = 0.35; }); c.hips.position.y -= 0.12;
      if (t < T.crush + 0.15) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0, 0, c.sx[s] * 1.5); } face(c, 'fury', t, 0.4, { noBlink: true }); }
      else { c.hips.position.y += 0.12 * smooth(T.crush + 0.15, T.crush + 0.5, t); laptopIn(c, smooth(T.crush + 0.1, T.crush + 0.45, t)); face(c, 'smug', t, 0.4); }
      lookAtP(c, t < T.crush ? Lc(PRES.x, 1.0, PRES.z) : W.cam.position, 0.6); }
    else c.root.visible = false;
  }
  W.breakP.visible = !(t > T.burst && t > T.l4);
  void sh;
}
function poseChina(t) {
  const c = W.you, sh = W.shName;
  // the waiting extras on the platform: Goku, Bob, Ankha
  { const g = W.goku; stand(g, Lh(-3.2, 1.1, -3.6), 0.3); g.root.visible = true; if (t > T.clip - 0.4) { armsUp(g, 0.7); } face(g, 'neutral', t); lookAtP(g, t > T.l2 ? Lh(noseX(t), 2, 0) : Lh(0, 1, 0), 0.8); }
  W.plat.forEach((s, i) => { const v = s.v; v.root.visible = true; v.root.position.copy(s.p); v.root.rotation.y = s.yaw; const sk = t > T.land; v.body(sk ? 'shock' : 'idle', sk ? t - T.land + i * 0.2 : t + i, { loop: !sk }); v.face({ eyes: sk ? 'wide' : blinkEyes(t, 7 + i), talk: null }); });
  // the train
  const nx = noseX(t), tr = W.train; tr.visible = nx > -140 && nx < 300; tr.position.copy(Lh(nx - 7.2, 0.3, 0));
  // you
  if (t < T.sub) { const y = fallY(t); ragPose(c, Lh(0, y, 0), -Math.PI / 2 + 0.2 * Math.sin(t * 3), t * 2.2, 0.3 * Math.sin(t * 4), t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else if (t < T.land) { const y = fallY(t); ragPose(c, Lh(LANDX, y, 0), -Math.PI / 2 + 0.3 * Math.sin(t * 5), 0.4 + 0.5 * Math.sin(t * 2), 0.2, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else if (t < T.up) { ragPose(c, Lh(LANDX, 0.62, 0), -Math.PI / 2, 0.4, 0, t, 0.15); face(c, 'shocked', t, 0.4); }
  else if (t < T.clip) { const u = smooth(T.up, T.up + 0.35, t); stand(c, Lh(LANDX, 0.3, 0), lerp(0.65, -1.25, smooth(T.clip - 0.6, T.clip - 0.35, t))); sitPose(c, 1 - u, 0.5); c.torso.rotation.x = 0.4 * (1 - u);
    if (u > 0.9 && t > T.clip - 0.35) armsUp(c, 0.45); face(c, t > T.clip - 0.5 ? 'shocked' : 'nervous', t, 0.4, { noBlink: t > T.clip - 0.5 }); lookAtP(c, Lh(nx, 2.0, 0), 0.9); }
  else { const a = t - T.clip; const p = Lh(LANDX + 2 + (TRAINV + 6) * a, 2.4 + 5 * a - 3 * a * a, 0.2); ragPose(c, p, a * 22, -Math.PI / 2, a * 6, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  void sh;
}
function poseEverest(t) {
  const c = W.you, sh = W.shName;
  // the train coming out after you
  const tr = W.trainE; const nx = 0.4 + TRAINV * (t - (T.out + 0.3)); tr.visible = nx > -2 && nx < 400; tr.position.copy(Le(nx - 7.2, 0.3, 0));
  // prayer flags flutter
  W.flags.forEach((f) => { f.visible = W.shName !== 'aval'; });   // the chase camera flew through a flag line
  W.flags.forEach((f) => f.traverse((o) => { if (o.userData.flag != null) { o.rotation.y = 0.35 * Math.sin(t * 9 + o.userData.flag); o.rotation.x = 0.12 * Math.sin(t * 13 + o.userData.flag * 2); } }));
  // the avalanche and its boulder
  const bo = bould(t); const show = t > T.rumble - 0.1;
  W.boulderE.visible = show && sh !== 'angry' || (sh === 'angry' && t > T.e3 - 0.05);
  W.boulderE.position.copy(bo.p); W.boulderE.rotation.set(bo.rot, 0, 0); W.boulderE.updateMatrixWorld(true);
  W.wave.visible = show; W.wave.position.copy(Le(LAND_E.x, 0, bo.p.z / S - ORG.everest[1] - 7.5));
  // you
  if (t < T.plow) { const f = flyE(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); W.laptopH.visible = false; }
  else if (t < T.l3 - 0.04) { const a = t - T.plow; ragPose(c, Le(LAND_E.x + 0.6 * (1 - Math.exp(-a * 6)), 0.15, LAND_E.z + 0.25 * (1 - Math.exp(-a * 6))), Math.PI * 0.85, 0.9, 0, t, 0.25); face(c, 'shocked', t, 0.4); W.laptopH.visible = false; }
  else if (t < T.hopOn) { stand(c, Le(LAND_E.x, -0.25, LAND_E.z), Math.PI * 0.08 + 0.05 * Math.sin(t * 2)); const ang = t < T.e3 + 0.15; laptopIn(c); const pump = ang ? 0.05 * Math.sin(t * 15) : 0; W.laptopH.position.y += pump * S;
    c.torso.rotation.x = ang ? -0.12 : 0; face(c, ang ? 'fury' : 'shocked', t, 0.4, { noBlink: ang }); lookAtP(c, ang ? W.cam.position : bo.p.clone().add(M(0, 2, -3)), 0.6); if (t > T.e3 + 0.15) c.root.rotation.y += -0.6 * smooth(T.e3 + 0.15, T.e3 + 0.5, t); }
  else { const top = bo.p.clone().add(M(0, W.bTopE, 0)); const hop = smooth(T.hopOn - 0.05, T.hopOn + 0.2, t); const g0 = Le(LAND_E.x, -0.25, LAND_E.z), hp = lp3(g0, top, hop); hp.y = lerp(g0.y, top.y, 1 - (1 - hop) ** 3) + 0.6 * S * 4 * hop * (1 - hop); stand(c, hp, 0.25);   // up first, then over: no feet through the rock
    c.legs[0].rotation.x = -0.4; c.legs[1].rotation.x = 0.45; c.knee.forEach((k) => { k.rotation.x = 0.4; }); c.hips.position.y -= 0.1; c.torso.rotation.x = 0.15; c.root.rotation.z = 0.08 * Math.sin(t * 5);
    laptopIn(c, 0.0); W.laptopH.visible = true; W.laptopH.position.copy(handOf(c, W.rightSide)); W.laptopH.rotation.set(0.3, 0.5, 1.2);
    for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0.3 * Math.sin(t * 4 + s), 0, c.sx[s] * 1.35); }
    face(c, 'grin', t, 0.4, { noBlink: true }); lookAtP(c, Le(LAND_E.x, 1.5, 40), 0.5); }
  void sh;
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const fl = [], sm = [], dbr = [], dl = [], sp = [];
  const set = W.set;
  if (set === 'class') {
    if (t < T.l1 && t > T.squeeze) { const m0 = W.glueH.position; // glue dribbling
      for (let j = 0; j < 8; j++) { const per = 0.35 + 0.2 * hash(j), t0 = t - ((t + hash(j + 5) * per) % per); dbr.push({ t0, pos: m0.clone().add(M((hash(j + 3) - 0.5) * 0.03, -0.1, 0.02)), vel: M(0, -0.4, 0.1), dur: per, size: 0.012 * S, color: '#fbfaf4', spin: 0, floor: Lc(0, 0.01, 0).y }); } }
    if (t > T.hit && t < T.l4) { const p = Lc(YOU1.x, 1.1, AISLE_Z); // papers and the marker cap fly off the hit
      for (let j = 0; j < 26; j++) dbr.push({ t0: T.hit, pos: p.clone(), vel: M(-1.5 - 2.5 * hash(j), 1 + 2.5 * hash(j + 1), (hash(j + 2) - 0.5) * 3), dur: 1.6, size: 0.12 * S, sx: 1, sy: 0.02, sz: 1.3, color: j % 5 ? '#f8f6ee' : '#ffe27a', spin: 6, floor: Lc(0, 0.02, 0).y, g: 2.5 * S }); }
    if (t > T.burst && t > T.l4) { const p = Lc(ROOM.x1, 1.5, (HOLE.z0 + HOLE.z1) / 2);
      for (let j = 0; j < 70; j++) dbr.push({ t0: T.burst + hash(j) * 0.05, pos: p.clone().add(M(0, (hash(j + 1) - 0.5) * 2.4, (hash(j + 2) - 0.5) * 2)), vel: M(-3 - 5 * hash(j + 3), 1 + 3 * hash(j + 4), (hash(j + 5) - 0.5) * 4), dur: 2.5, size: (0.06 + 0.16 * hash(j + 6)) * S, color: j % 3 ? '#efe2c8' : '#8a7a62', spin: 8, floor: Lc(0, 0.03, 0).y });
      for (let j = 0; j < 60; j++) dl.push({ t0: T.burst + j * 0.012, pos: p.clone().add(M(0.3, (hash(j) - 0.5) * 2.5, (hash(j + 1) - 0.5) * 2.2)), vel: M(-3 - 4 * hash(j + 2), (hash(j + 3) - 0.4) * 1.5, (hash(j + 4) - 0.5) * 2), dur: 2.2, size: (0.6 + 0.6 * hash(j + 5)) * S, grow: 1.8, alpha: 0.7, color: '#f4f8ff' });
      if (t > T.crush) { const q = Lc(PRES.x, 0.2, PRES.z); for (let j = 0; j < 40; j++) { const a = hash(j + 9) * 6.283, s2 = 2 + 3 * hash(j + 10); dl.push({ t0: T.crush + hash(j) * 0.06, pos: q.clone(), vel: M(Math.cos(a) * s2, 0.4 + 1.2 * hash(j + 11), Math.sin(a) * s2), dur: 2.0, size: (0.5 + 0.5 * hash(j + 12)) * S, grow: 1.7, alpha: 0.6, color: '#efe8dc' }); }
        for (let j = 0; j < 30; j++) { const a = hash(j + 19) * 6.283; dbr.push({ t0: T.crush, pos: q.clone(), vel: M(Math.cos(a) * (2 + 3 * hash(j)), 2 + 3 * hash(j + 1), Math.sin(a) * (2 + 3 * hash(j))), dur: 2, size: (0.04 + 0.08 * hash(j + 2)) * S, color: j % 2 ? '#d6b07a' : '#f8f6ee', spin: 9, floor: Lc(0, 0.02, 0).y }); }
        for (let j = 0; j < 14; j++) dbr.push({ t0: T.crush + 0.02, pos: q.clone().add(M(0, 0.1, 0.4)), vel: M((hash(j + 30) - 0.5) * 3, 2 + 2 * hash(j + 31), 1 + 2 * hash(j + 32)), dur: 1.6, size: 0.03 * S, color: '#fbfaf4', spin: 4, floor: Lc(0, 0.02, 0).y }); } }
  }
  if (set === 'china') {
    if (t < T.sub) for (let j = 0; j < 30; j++) { const per = 0.5, t0 = t - ((t + hash(j) * per) % per); dbr.push({ t0, pos: Lh((hash(j + 1) - 0.5) * 1.8, fallY(t) - 3 + 6 * hash(j + 2), (hash(j + 3) - 0.5) * 1.8), vel: M(0, 25, 0), dur: per, size: 0.01 * S, color: '#d8d0c0', spin: 0 }); }
    if (t > T.land) { const p = Lh(LANDX, 0.3, 0); for (let j = 0; j < 36; j++) { const a = hash(j) * 6.283, s2 = 1.5 + 3 * hash(j + 1); dl.push({ t0: T.land + hash(j + 2) * 0.05, pos: p.clone(), vel: M(Math.cos(a) * s2, 0.4 + 1.3 * hash(j + 3), Math.sin(a) * s2), dur: 1.8, size: (0.4 + 0.5 * hash(j + 4)) * S, grow: 1.7, alpha: 0.6, color: '#a89c8a' }); }
      for (let j = 0; j < 30; j++) { const a = hash(j + 7) * 6.283; dbr.push({ t0: T.land, pos: p.clone(), vel: M(Math.cos(a) * (1 + 3 * hash(j)), 1.5 + 3 * hash(j + 1), Math.sin(a) * (1 + 3 * hash(j))), dur: 1.5, size: (0.03 + 0.06 * hash(j + 2)) * S, color: '#6e6a64', spin: 7, floor: Lh(0, 0.3, 0).y }); } }
    if (t > T.clip) { const p = Lh(LANDX + 0.3, 0.6, 0); for (let j = 0; j < 60; j++) { const a = hash(j + 33) * 6.283; sp.push({ t0: T.clip + (j % 10) * 0.01, pos: p, vel: M(4 + 6 * hash(j), 2 + 5 * hash(j + 1), Math.sin(a) * 4), dur: 0.7, size: 0.009 * S, color: '#ffd27a', streak: 0.03 });
      } for (let j = 0; j < 30; j++) dl.push({ t0: T.clip + j * 0.015, pos: Lh(noseX(T.clip + j * 0.015) - 8 - 10 * hash(j), 0.6, (hash(j + 1) - 0.5) * 3), vel: M(8, 1 + hash(j + 2), (hash(j + 3) - 0.5) * 4), dur: 1.6, size: (0.6 + 0.6 * hash(j + 4)) * S, grow: 2, alpha: 0.45, color: '#b8ae9c' }); }
  }
  if (set === 'everest') {
    // blowing snow everywhere
    for (let j = 0; j < 90; j++) { const per = 1.4 + hash(j) * 0.8, t0 = t - ((t + hash(j + 1) * per) % per); sp.push({ t0, pos: Le(LAND_E.x - 10 + 16 * hash(j + 2), 0.3 + 4 * hash(j + 3), LAND_E.z - 12 + 18 * hash(j + 4)), vel: M(5 + 2 * hash(j + 5), 0.4, 2.5), dur: per, size: 0.012 * S, color: '#ffffff', streak: 0.0, g: 0 }); }
    if (t > T.plow) { const p = Le(LAND_E.x, 0.2, LAND_E.z); for (let j = 0; j < 50; j++) { const a = hash(j + 3) * 6.283, s2 = 1 + 4 * hash(j + 4); dl.push({ t0: T.plow + hash(j) * 0.08, pos: p.clone(), vel: M(Math.cos(a) * s2 + 2, 1 + 3 * hash(j + 5), Math.sin(a) * s2), dur: 2.0, size: (0.5 + 0.6 * hash(j + 6)) * S, grow: 1.6, alpha: 0.75, color: '#f6faff' }); }
      for (let j = 0; j < 30; j++) dbr.push({ t0: T.plow, pos: p.clone(), vel: M(1 + 3 * hash(j), 2 + 4 * hash(j + 1), (hash(j + 2) - 0.5) * 4), dur: 1.8, size: (0.05 + 0.1 * hash(j + 3)) * S, color: '#eef6ff', spin: 6, floor: Le(0, 0.02, 0).y }); }
    if (t > T.out) { const p = Le(0.8, 3.0, 0.2); for (let j = 0; j < 30; j++) dl.push({ t0: T.out + 0.25 + j * 0.01, pos: p.clone().add(M(0, (hash(j) - 0.5) * 4, (hash(j + 1) - 0.5) * 4)), vel: M(6 + 6 * hash(j + 2), 1, (hash(j + 3) - 0.5) * 3), dur: 1.5, size: 0.8 * S, grow: 2, alpha: 0.5, color: '#d0d0d0' }); }
    if (t > T.rumble - 0.1) { const bo = bould(t), zf = bo.p.z / S - 6; // the avalanche's cloud behind the front
      for (let j = 0; j < 80; j++) { const per = 1.3, t0 = t - ((t + j * per / 80) % per); dl.push({ t0, pos: Le(LAND_E.x - 22 + 44 * hash(j), 1 + 3 * hash(j + 1), zf - 2 - 10 * hash(j + 2)), vel: M((hash(j + 3) - 0.5) * 2, 2 + 2 * hash(j + 4), BV * 0.8), dur: per, size: (2.4 + 2 * hash(j + 5)) * S, grow: 1.6, alpha: 0.85, color: '#f4f8ff' }); }
      for (let j = 0; j < 20; j++) { const per = 0.6, t0 = t - ((t + j * per / 20) % per); dbr.push({ t0, pos: Le(LAND_E.x - 6 + 12 * hash(j + 7), 0.4, zf + 1), vel: M((hash(j + 8) - 0.5) * 4, 3 + 3 * hash(j + 9), BV + 3 * hash(j + 10)), dur: per, size: (0.1 + 0.2 * hash(j + 11)) * S, color: '#ffffff', spin: 7, floor: Le(0, 0.02, 0).y }); } }
  }
  W.fire.set(t, fl); W.smoke.set(t, sm); W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  { const e = { ...(ENVS[W.set] || BASE) }; if (W.set === 'class' && t > T.burst) e.exposure *= lerp(1, 0.8, clamp((t - T.burst) / 0.4)); applyEnv(ctx, e); } ctx.sky.visible = true; ctx.sky.mesh.visible = W.set === 'everest';
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const v of W.vill) v.root.visible = false;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  sh = shotAt(W.shots, t);
  W.cam = { position: sh.pos.clone() };
  s0.pose(t, u);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const ex = (a, k, d = 5) => (t > a ? k * Math.exp(-(t - a) * d) : 0);
  let shake = 0;
  if (W.shName === 'shove') shake = ex(T.hit, 0.8);
  if (W.shName === 'china') shake = ex(T.land, 0.8, 4);
  if (W.shName === 'train') shake = ex(T.clip, 1.0, 3) + 0.25 * smooth(T.clip - 0.6, T.clip, t) * (t < T.clip ? 1 : 0);
  if (W.shName === 'fling') shake = ex(T.plow, 0.6, 4);
  if (W.shName === 'angry') shake = t > T.rumble ? 0.25 * smooth(T.rumble, T.rumble + 0.3, t) : 0;
  if (W.shName === 'aval') shake = 0.35;
  if (W.shName === 'burst' || W.shName === 'end') shake = ex(T.burst, 0.7, 4) + ex(T.crush, 1.2, 3);
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0);
  if (sh.roll) cam.up.set(Math.sin(sh.roll), Math.cos(sh.roll), 0);
  cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the pink / cyan rims (behind the subject, left and right of the camera's view)
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    const rk = { class: 1.0, china: 1.2, everest: 0.35 }[W.set] ?? 1; W.rimP.intensity = qn('rimp', 1.4) * rk; W.rimC.intensity = qn('rimc', 1.4) * rk; W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  const imp = (a, n = 2) => t >= a && t < a + n / 60;
  if (W.shName === 'glue' && t > T.glue) afx = { focus: 0.45, cx: 0.5, cy: 0.42 };
  if (W.shName === 'ask' && t > T.grab) afx = { focus: 0.35 * smooth(T.grab, T.grab + 0.2, t), cx: 0.5, cy: 0.45 };
  if (W.shName === 'shove') { if (t < T.hit) afx = { streak: 0.5, angle: 0 }; else if (imp(T.hit, 1)) afx = { focus: 0.8, cx: 0.45, cy: 0.45 }; else afx = { streak: 0.6 * Math.exp(-(t - T.hit) * 2), angle: 0 }; shock(T.hit + 0.02, Lc(YOU1.x, 1.2, AISLE_Z), 0.05, 0.45); flash = imp(T.hit, 2) ? 0.25 : 0; }
  if (W.shName === 'shaft') afx = { streak: 0.75, angle: Math.PI / 2 };
  if (W.shName === 'china') { if (t < T.land) afx = { streak: 0.6, angle: Math.PI / 2 }; else afx = { focus: 0.6 * Math.exp(-(t - T.land) * 2), cx: 0.45, cy: 0.62 }; shock(T.land + 0.02, Lh(LANDX, 0.5, 0), 0.05, 0.5); }
  if (W.shName === 'train') { if (imp(T.clip, 2)) afx = { impact: 1, cx: 0.5, cy: 0.5 }; else if (imp(T.clip + 2 / 60, 1)) afx = { impact: 2, cx: 0.5, cy: 0.5 }; else if (t > T.clip) afx = { streak: 0.7, angle: 0 }; else if (t > T.clip - 0.6) afx = { focus: 0.6 * smooth(T.clip - 0.6, T.clip - 0.1, t), cx: 0.42, cy: 0.5 };
    shock(T.clip + 0.03, Lh(LANDX, 0.8, 0), 0.07, 0.5); flash = t >= T.clip + 3 / 60 && t < T.clip + 0.1 ? 0.35 : 0; }
  if (W.shName === 'fling') afx = t < T.plow ? { streak: 0.55, angle: 0.4 } : { focus: 0.5 * Math.exp(-(t - T.plow) * 2), cx: 0.55, cy: 0.55 };
  if (W.shName === 'angry') afx = { focus: t > T.fck - 0.1 && t < T.e3 + 0.2 ? 0.5 : 0.2, cx: 0.5, cy: 0.42 };
  if (W.shName === 'aval') afx = { streak: 0.6, angle: 1.2 };
  if (W.shName === 'burst') { const at = W.boulderAt(T.crush).p.clone().add(M(0, 0.5, 0)); if (imp(T.crush, 2)) afx = { impact: 1, cx: 0.62, cy: 0.55 }; else if (imp(T.crush + 2 / 60, 1)) afx = { impact: 2, cx: 0.62, cy: 0.55 }; else if (t > T.crush) afx = { focus: 0.6 * Math.exp(-(t - T.crush) * 1.5), cx: 0.62, cy: 0.55 }; else if (t > T.burst) afx = { streak: 0.5, angle: 0.2 };
    shock(T.crush + 0.04, at, 0.08, 0.7); shock(T.burst + 0.02, Lc(ROOM.x1, 1.5, -2.6), 0.04, 0.4); flash = t >= T.crush + 3 / 60 && t < T.crush + 0.1 ? 0.4 : 0; }
  if (W.shName === 'end') afx = { focus: 0.3 * Math.exp(-(t - T.flat) * 1.5), cx: 0.5, cy: 0.5 };
  W.trainL.intensity = W.set === 'china' && noseX(t) > -60 && noseX(t) < 40 ? qn('trainL', 30) * smooth(T.l2, T.clip - 0.2, t) : 0; W.trainL.position.copy(Lh(Math.min(noseX(t) + 2, 30), 1.6, 0));
  W.fallL.intensity = W.shName === 'shaft' ? qn('fallL', 12) : 0; if (W.shName === 'shaft') W.fallL.position.copy(Lh(0.4, W.fallY(t) + 1.8, 0.4));
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#fff2e0', shadowSpan: W.set === 'everest' ? 45 : W.set === 'china' ? 30 : 12, captionsOff: T.end - 0.05 });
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
  const PFS = ['whiteboard-ea98f7', 'limestone-boulder-60c5ca', 'tiered-pagoda-f4ade0', 'chinese-garden-wall-d2f1a1', 'teacher-s-desk-381eeb', 'tall-pine-tree-ab4108'];
  await loadPF(PFS);
  await loadVillagers(VILL);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#f0c8a0'); W.kyle = mk(AV.kyle, true, '#f2d0b0');
  U.skinGlow = 0.1;
  W.luffy = mk(AV.luffy, false); W.gojo = mk(AV.gojo, false); W.goku = mk(AV.goku, false);
  W.cast = [W.you, W.kyle, W.luffy, W.gojo, W.goku];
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
  const add = (k, o, x, y, z, ry = 0) => { o.position.copy(at(k, x, y, z)); o.rotation.y = ry; W.sets[k].add(o); return o; };
  // ---- the CLASSROOM: 9 x 8.2 m; the front wall (z0) has the chalkboard and the projector screen, the elevator in the left wall,
  // windows in the right wall (a section of it bursts), the desks in rows behind the front aisle
  { const k = 'class'; setG(k); const R0 = ROOM;
    const fl = tex(256, 256, (c) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? '#e6e9ea' : '#9fb4c4'; c.fillRect(i * 64, j * 64, 64, 64); } }, [9, 8]);
    plane(k, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.35 }), 9, 8.2, 0, 0, 0.1);
    const wm = new THREE.MeshStandardMaterial({ color: '#f4ecdc', roughness: 0.9 }), stripe = new THREE.MeshStandardMaterial({ color: '#2f6fd0', roughness: 0.8 });
    const wl = R0.x1 - R0.x0, dz = R0.z1 - R0.z0, cz = (R0.z0 + R0.z1) / 2;
    box(k, wm, wl, R0.h, 0.1, 0, R0.h / 2, R0.z0 - 0.05); box(k, wm, wl, R0.h, 0.1, 0, R0.h / 2, R0.z1 + 0.05);
    // the left wall with the elevator's opening (1.3 x 2.2 at ELEV.z)
    { const e0 = ELEV.z - 0.75, e1 = ELEV.z + 0.75; box(k, wm, 0.1, R0.h, e0 - R0.z0, R0.x0 - 0.05, R0.h / 2, (R0.z0 + e0) / 2); box(k, wm, 0.1, R0.h, R0.z1 - e1, R0.x0 - 0.05, R0.h / 2, (e1 + R0.z1) / 2); box(k, wm, 0.1, R0.h - 2.3, 1.5, R0.x0 - 0.05, 2.3 + (R0.h - 2.3) / 2, ELEV.z);
      const el = G8.elevator(1.3, 2.2); add(k, el, R0.x0 + 0.01, 0, ELEV.z, Math.PI / 2); }
    // the right wall: windows; the burst section is a separate panel (W.breakP)
    { const z0 = HOLE.z0, z1 = HOLE.z1; box(k, wm, 0.1, R0.h, R0.z1 - z1, R0.x1 + 0.05, R0.h / 2, (z1 + R0.z1) / 2); box(k, wm, 0.1, R0.h, z0 - R0.z0, R0.x1 + 0.05, R0.h / 2, (R0.z0 + z0) / 2);
      W.breakP = box(k, wm, 0.1, R0.h, z1 - z0, R0.x1 + 0.05, R0.h / 2, (z0 + z1) / 2);
      const sky = new THREE.MeshBasicMaterial({ color: '#cfe6ff' });
      for (const z of [0.0, 2.6]) { const g = new THREE.Mesh(new THREE.PlaneGeometry(1.8 * S, 1.3 * S), sky); g.position.copy(at(k, R0.x1 - 0.005, 1.75, z)); g.rotation.y = -Math.PI / 2; W.sets[k].add(g); box(k, new THREE.MeshStandardMaterial({ color: '#f4f2ea', roughness: 0.6 }), 0.06, 0.08, 1.9, R0.x1 - 0.02, 1.75, z); }
      // outside the burst: snow daylight
      const out = new THREE.Mesh(new THREE.PlaneGeometry(30 * S, 12 * S), new THREE.MeshBasicMaterial({ color: '#eef4ff' })); out.position.copy(at(k, R0.x1 + 5, 4, -2.6)); out.rotation.y = -Math.PI / 2; W.sets[k].add(out); }
    box(k, new THREE.MeshStandardMaterial({ color: '#f6f2ea', roughness: 0.9 }), wl, 0.1, dz, 0, R0.h + 0.05, cz);
    box(k, stripe, wl, 0.1, 0.02, 0, 1.0, R0.z0 + 0.005); box(k, stripe, 0.02, 0.1, dz, R0.x1 - 0.005, 1.0, cz); box(k, stripe, wl, 0.1, 0.02, 0, 1.0, R0.z1 - 0.005); box(k, stripe, 0.02, 0.1, dz, R0.x0 + 0.005, 1.0, cz);
    // the back wall: a cork board of coloured papers, a timeline banner, blue cubbies with books
    { const tx = tex(1024, 512, (c, w, h) => { c.fillStyle = '#c8955a'; c.fillRect(0, 0, w, h); const C = ['#ff5a5a', '#ffd34a', '#5ad1ff', '#7dff6a', '#ff7ad1', '#ffffff', '#ffa23a'];
        for (let i = 0; i < 22; i++) { c.save(); c.translate(40 + hash(i) * (w - 120), 40 + hash(i + 3) * (h - 140)); c.rotate((hash(i + 5) - 0.5) * 0.3); c.fillStyle = C[i % C.length]; c.fillRect(0, 0, 90 + 60 * hash(i + 7), 70 + 50 * hash(i + 8)); c.fillStyle = 'rgba(0,0,0,0.35)'; for (let j = 0; j < 4; j++) c.fillRect(10, 14 + j * 14, 50 + 30 * hash(i + j), 5); c.fillStyle = '#d81e1e'; c.beginPath(); c.arc(20, 10, 6, 0, 6.283); c.fill(); c.restore(); } });
      const cb = new THREE.Mesh(new THREE.PlaneGeometry(3.4 * S, 1.6 * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 })); cb.position.copy(at(k, -0.6, 1.95, R0.z1 - 0.02)); cb.rotation.y = Math.PI; W.sets[k].add(cb);
      const bt = tex(1024, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#ff5a5a'); g.addColorStop(0.5, '#ffd34a'); g.addColorStop(1, '#5ad1ff'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1d22'; c.font = '900 74px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('WORLD HISTORY: 3000 BC → TODAY', w / 2, 92); });
      const bn = new THREE.Mesh(new THREE.PlaneGeometry(6.5 * S, 0.5 * S), new THREE.MeshStandardMaterial({ map: bt, roughness: 0.8 })); bn.position.copy(at(k, 0, 2.95, R0.z1 - 0.03)); bn.rotation.y = Math.PI; W.sets[k].add(bn);
      const cub = new THREE.MeshStandardMaterial({ color: '#2f6fd0', roughness: 0.5 });
      for (let i = 0; i < 6; i++) { const x = 1.9 + (i % 3) * 0.7, y = i < 3 ? 0.45 : 1.15; box(k, cub, 0.66, 0.66, 0.4, x, y, R0.z1 - 0.21); for (let j = 0; j < 4; j++) box(k, new THREE.MeshStandardMaterial({ color: ['#ff5a5a', '#ffd34a', '#3ab86a', '#ff7ad1'][(i + j) % 4], roughness: 0.7 }), 0.09, 0.42, 0.3, x - 0.18 + j * 0.11, y - 0.08, R0.z1 - 0.25); } }
    for (const x of [-2.5, 0, 2.5]) for (const z of [-2, 1, 3.4]) { const lp = new THREE.Mesh(new THREE.BoxGeometry(1.2 * S, 0.04 * S, 0.3 * S), new THREE.MeshBasicMaterial({ color: '#fff4dc' })); lp.position.copy(at(k, x, R0.h - 0.02, z)); W.sets[k].add(lp); }
    // the chalkboard (left of the screen) and the projector screen
    { const tx = tex(1024, 384, (c, w, h) => { c.fillStyle = '#23523a'; c.fillRect(0, 0, w, h); c.fillStyle = '#f4f4ee'; c.font = '900 70px ITTInter, Arial'; c.fillText('3rd PERIOD HISTORY', 36, 100); c.font = '700 46px ITTInter, Arial'; c.fillText('GROUP PROJECTS DUE TODAY', 36, 190); c.fillText('Rome: 27 BC - 476 AD', 36, 270); c.fillStyle = '#ffd34a'; c.fillText('everyone presents!', 36, 345); });
      const cb = new THREE.Mesh(new THREE.PlaneGeometry(2.6 * S, 1.0 * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 })); cb.position.copy(at(k, -2.4, 1.7, R0.z0 + 0.02)); W.sets[k].add(cb); box(k, new THREE.MeshStandardMaterial({ color: '#8a6a44' }), 2.7, 1.1, 0.03, -2.4, 1.7, R0.z0 + 0.005); }
    W.screenM = new THREE.MeshBasicMaterial({ map: G8.slideTex('credit'), toneMapped: true, color: '#d8d8d8' });
    { const sc = new THREE.Mesh(new THREE.PlaneGeometry(2.4 * S, 1.35 * S), W.screenM); sc.position.copy(at(k, SCREEN.x, SCREEN.y, SCREEN.z)); W.sets[k].add(sc); box(k, new THREE.MeshStandardMaterial({ color: '#2a2c30' }), 2.5, 0.06, 0.06, SCREEN.x, SCREEN.y + 0.72, SCREEN.z); }
    // posters: SPQR, a map
    { const tx = tex(256, 384, (c, w, h) => { c.fillStyle = '#7a1a1a'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd34a'; c.textAlign = 'center'; c.font = '900 84px ITTInter, Arial'; c.fillText('SPQR', w / 2, 200); c.font = '700 26px ITTInter, Arial'; c.fillText('ROMA INVICTA', w / 2, 260); });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(0.6 * S, 0.9 * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.8 })); p.position.copy(at(k, 3.2, 1.7, R0.z0 + 0.02)); W.sets[k].add(p); }
    // the teacher's desk
    pfAt('teacher-s-desk-381eeb', k, -3.5, 0, -2.4, { ry: Math.PI / 2 });
    // the desks: the group table (two desks, you and Kyle) and two rows of classmates
    W.seats = []; W.studs = [];
    const deskAt = (x, z) => { const d = B.desk(DESKH); d.position.copy(at(k, x, 0, z)); W.sets[k].add(d); const ch = B.chair(); ch.position.copy(at(k, x, 0, z + 0.48)); W.sets[k].add(ch); return { p: at(k, x, 0, z + 0.42), desk: at(k, x, DESKH, z) }; };
    GT.forEach((g) => W.seats.push(deskAt(g.x, g.z)));
    const cls = [[-2.2, 0.9], [2.2, 0.9], [-2.2, 2.6], [0, 2.6], [2.2, 2.6]].map(([x, z]) => deskAt(x, z));
    // papers piled on your desk, the laptop open on it
    { const d = W.seats[0].desk; for (let i = 0; i < 4; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.2 * S, (0.06 + 0.05 * i) * S, 0.24 * S), new THREE.MeshStandardMaterial({ color: i % 2 ? '#f8f6ee' : '#eef0f4', roughness: 0.9 })); st.position.copy(d).add(M(i % 2 ? 0.25 : -0.25, (0.03 + 0.025 * i), -0.18 + (i > 1 ? 0.0 : 0.0))); st.rotation.y = (hash(i) - 0.5) * 0.3; st.castShadow = st.receiveShadow = true; W.sets[k].add(st); }
      W.laptopD = mkLaptop(); W.laptopD.position.copy(d).add(M(0.0, 0.0, 0.0)); W.laptopD.rotation.y = 0; W.sets[k].add(W.laptopD); W.keys = d.clone().add(M(0, 0.02, 0.12)); W.screenC = d.clone().add(M(0, 0.15, -0.02)); }
    { const d = W.seats[1].desk; const gb = G8.glueBottle(); gb.scale.setScalar(1.5); gb.position.copy(d).add(M(0.18, 0, -0.05)); W.sets[k].add(gb); const gb2 = G8.glueBottle(); gb2.scale.setScalar(1.5); gb2.rotation.z = Math.PI / 2; gb2.position.copy(d).add(M(-0.1, 0.05, 0.05)); W.sets[k].add(gb2); }
    W.studSeats = cls;
    spot(k, WK, [3.6, 3.0, 1.8], [-0.6, 0.6, -0.6], qn('ckey', 210), { angle: 1.15, dist: 22 });
    point(k, WF, [-1.0, 2.9, 0.5], qn('cfill', 4.5), 9);
    point(k, WK, [0.5, 2.8, -2.6], qn('cfront', 4), 7);
  }
  // ---- CHINA: an underground station in a cavern: the track along x (z=0), the platform (z -2.2..-9, 1.1 m) with a red gate,
  // lanterns, a pagoda and garden walls; the shaft opens in the ceiling over the track at x=0
  { const k = 'china'; setG(k);
    const rockT = tex(256, 256, (c, w, h) => { c.fillStyle = '#4a3c34'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(255,220,180,0.06)'; c.fillRect(hash(i) * w, hash(i + 3) * h, 3, 3); } }, [20, 6]);
    const rockM = new THREE.MeshStandardMaterial({ map: rockT, roughness: 0.95, flatShading: true });
    plane(k, new THREE.MeshStandardMaterial({ color: '#4a4038', roughness: 1 }), 240, 60, 0, 0, 0);
    const tr = G8.track(240); add(k, tr, 0, 0, 0);
    // the ceiling (with the shaft's hole) and the cavern walls (rock lumps)
    { const hw = 1.0; const cm = new THREE.MeshStandardMaterial({ map: rockT, roughness: 0.95, side: THREE.DoubleSide });
      const cp = (x0, x1, z0, z1) => { const p = new THREE.Mesh(new THREE.PlaneGeometry((x1 - x0) * S, (z1 - z0) * S), cm); p.rotation.x = Math.PI / 2; p.position.copy(at(k, (x0 + x1) / 2, CEIL, (z0 + z1) / 2)); W.sets[k].add(p); };
      cp(-120, -hw, -30, 30); cp(hw, 120, -30, 30); cp(-hw, hw, -30, -hw); cp(-hw, hw, hw, 30);
      for (let i = 0; i < 40; i++) { const r = 3 + 4 * hash(i + 2); const x = -110 + 220 * hash(i + 3), z = i % 2 ? -14 - 4 * hash(i) : 13 + 3 * hash(i + 1); const d = new THREE.Mesh(new THREE.DodecahedronGeometry(r * S, 0), rockM); d.position.copy(at(k, x, r * 0.6 + 4 * hash(i + 4), z)); d.rotation.set(hash(i) * 3, hash(i + 5) * 3, 0); d.receiveShadow = true; W.sets[k].add(d); }
      for (const x of [-62, 62]) { const tw = new THREE.Mesh(new THREE.BoxGeometry(2 * S, 14 * S, 60 * S), rockM); tw.position.copy(at(k, x, 7, 0)); W.sets[k].add(tw);
        const hole = new THREE.Mesh(new THREE.PlaneGeometry(5.5 * S, 6 * S), new THREE.MeshBasicMaterial({ color: '#020203' })); hole.position.copy(at(k, x - Math.sign(x) * 1.01, 3, 0)); hole.rotation.y = -Math.sign(x) * Math.PI / 2; W.sets[k].add(hole); } }
    const sh = G8.shaftWalls(60); add(k, sh, 0, CEIL, 0);
    // the platform
    box(k, new THREE.MeshStandardMaterial({ color: '#c8bca8', roughness: 0.6 }), 100, 1.1, 7, 0, 0.55, -5.7);
    box(k, new THREE.MeshStandardMaterial({ color: '#ffd34a', roughness: 0.5 }), 100, 0.012, 0.25, 0, 1.106, -2.45);
    { const pg = G8.paifang(); add(k, pg, 2.0, 1.1, -7.2); }
    pfAt('tiered-pagoda-f4ade0', k, -14, 0, -15, { ry: 0.4, s: 0.85 });
    for (const x of [-9, -6, 9, 12]) pfAt('chinese-garden-wall-d2f1a1', k, x, 1.1, -9.0, { ry: 0 });
    W.lanterns = []; for (let i = 0; i < 12; i++) { const ln = G8.lantern(i % 3 ? '#e8242a' : '#ff8a1e'); ln.scale.setScalar(1.3); add(k, ln, -22 + i * 4, 4.6 + 0.6 * hash(i), -2.8 - (i % 2) * 2.5); W.lanterns.push(ln); }
    { const sg = tex(512, 160, (c, w, h) => { c.fillStyle = '#c81e1e'; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 64px ITTInter, Arial'; c.fillText('BULLET TRAIN', w / 2, 72); c.font = '700 40px ITTInter, Arial'; c.fillText('platform 1 → EVEREST', w / 2, 132); });
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4 * S, 0.75 * S), new THREE.MeshStandardMaterial({ map: sg, roughness: 0.5, emissive: '#401010', emissiveIntensity: 0.4 })); p.position.copy(at(k, -6, 3.4, -2.6)); W.sets[k].add(p); }
    spot(k, WK, [7, 12, 9], [0, 0, -1.5], qn('hkey', 520), { angle: 0.85, dist: 40 });
    for (const x of [-16, -4, 8, 20]) point(k, '#ff5a2a', [x, 5.2, -3.5], qn('hlan', 14), 12);
    point(k, WF, [0, 10, 6], qn('hfill', 10), 30);
    point(k, '#ffd9a0', [0, CEIL + 2, 0], qn('hshaft', 30), 30);
  }
  W.train = prop(G8.bulletTrain(3)); W.trainE = prop(G8.bulletTrain(3));
  W.trainL = new THREE.PointLight('#fff2d0', 0, 30 * S, 1.6); scene.add(W.trainL);
  W.fallL = new THREE.PointLight(WK, 0, 12 * S, 1.6); scene.add(W.fallL);
  // ---- EVEREST: snow to the horizon, the summit pyramid behind, ridges, prayer flags, the tunnel portal in a cliff, a ledge track
  { const k = 'everest'; setG(k);
    const snowT = tex(256, 256, (c, w, h) => { c.fillStyle = '#e4ecf4'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { c.fillStyle = i % 4 ? 'rgba(150,180,215,0.12)' : 'rgba(255,255,255,0.5)'; c.fillRect(hash(i) * w, hash(i + 3) * h, 2, 2); } }, [50, 50]);
    plane(k, new THREE.MeshStandardMaterial({ map: snowT, roughness: 0.6, color: '#f2f6fa' }), 400, 400, 40, 0, 0);
    const pk = G8.peak(70, 95, 3); add(k, pk, 10, -2, -150);
    for (let i = 0; i < 7; i++) { const p2 = G8.peak(35 + 20 * hash(i), 40 + 30 * hash(i + 1), i + 7); add(k, p2, -150 + i * 55, -2, -110 - 60 * hash(i + 2)); }
    for (let i = 0; i < 4; i++) { const p2 = G8.peak(18 + 10 * hash(i + 4), 16 + 10 * hash(i + 5), i + 20); add(k, p2, 45 + 25 * i, -1, -40 - 20 * hash(i + 6)); }
    const po = G8.portal(); add(k, po, 0, 0, 0);
    const tr = G8.track(240); add(k, tr, 118, 0, 0);
    W.flags = []; for (const [x, z, ry] of [[14, -4, 0.3], [27, -2, -0.4], [27, 12, 0.9]]) { const f = G8.prayerFlags(9, 16); add(k, f, x, 2.8, z, ry); W.flags.push(f);
      for (const s of [-1, 1]) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * S, 0.04 * S, 3 * S, 8), new THREE.MeshStandardMaterial({ color: '#6a4a30' })); pole.position.copy(at(k, x + s * 4.5 * Math.cos(ry), 1.5, z - s * 4.5 * Math.sin(ry))); W.sets[k].add(pole); } }
    for (let i = 0; i < 14; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry((0.5 + 1.2 * hash(i + 51)) * S, 0), new THREE.MeshStandardMaterial({ color: '#6a6e78', roughness: 1, flatShading: true })); r.position.copy(at(k, -10 + 60 * hash(i + 52), 0.1, -30 + 22 * hash(i + 53))); if (Math.abs(r.position.z / S) < 3 || Math.abs(r.position.x / S - ORG.everest[0] - LAND_E.x) < 5) continue; r.castShadow = r.receiveShadow = true; W.sets[k].add(r); }
    spot(k, '#ffcf94', [40, 30, 40], [20, 0, 4], qn('ekey', 160), { angle: 0.8, dist: 90 });
  }
  W.wave = prop(G8.snowWave(60)); W.wave.children[0].scale.set(S, S * 5.5, S * 5.5);
  // ---- props
  W.board = prop(new THREE.Group()); { const fr = G8.cartFrame(1.7, 1.35); W.board.add(fr); const b = pf('whiteboard-ea98f7', {}); const bb = new THREE.Box3().setFromObject(b); b.position.y = 0.72 * S - bb.min.y; b.position.z = -(bb.min.z + bb.max.z) / 2; W.board.add(b);
    const tx = T7.canvasTex(512, 384, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#1a3ad8'; c.font = '900 52px ITTInter, Arial'; c.fillText('GROUP PROJECT', 30, 80); c.font = '700 40px ITTInter, Arial'; c.fillStyle = '#e02424'; c.fillText('Kyle: 1 sentence', 30, 170); c.fillStyle = '#1a1a1a'; c.fillText('Me: everything else', 30, 240); });
    for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.45 * S, 1.05 * S), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); p.position.set(0, 0.72 * S + (bb.max.y - bb.min.y) / 2, s * ((bb.max.z - bb.min.z) / 2 + 0.004 * S)); p.rotation.y = s > 0 ? 0 : Math.PI; W.board.add(p); } }
  W.laptopH = prop(mkLaptop(true)); W.glueH = prop(G8.glueBottle()); W.markerH = prop(G8.marker());
  const mkBoulder = () => { const g = new THREE.Group(); const b = pf('limestone-boulder-60c5ca', { s: qn('bs', 1.6) }); const bb = new THREE.Box3().setFromObject(b); b.position.sub(bb.getCenter(v3())); g.add(b); b.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.userData.h = bb.getSize(v3()).y; return g; };
  W.boulderC = prop(mkBoulder()); W.boulderE = prop(mkBoulder()); W.bTop = W.boulderC.userData.h / 2 / S - 0.06; W.bTopE = W.bTop;
  // the boulder's path in class: in through the wall, onto Kyle (its centre at bTop over the floor + the pancake)
  W.boulderAt = (t) => { const rest = Lc(PRES.x + 0.1, W.bTop + 0.06, PRES.z - 0.05); const a0 = Lc(ROOM.x1 + 0.5, 1.9, (HOLE.z0 + HOLE.z1) / 2);
    if (t < T.burst) return { p: a0.clone(), rot: 0 }; const u = clamp((t - T.burst) / (T.crush - T.burst)); const uh = easeOut(clamp(u / 0.86)), top = (2.05 + W.bTop) * S;
    const p = lp3(a0, rest, uh); p.y = u < 0.86 ? Math.max(lerp(a0.y, top, uh), top) : lerp(top, rest.y, ((u - 0.86) / 0.14) ** 2);
    if (t > T.crush) { const a = t - T.crush; p.y += -0.04 * S * Math.exp(-a * 8) * Math.sin(a * 40); } return { p, rot: 6 * u + (t > T.crush ? 0 : 0) }; };
  W.pancake = prop(D.pancake({ shirt: '#1e1e24', pants: '#3a3a44', skin: '#f2d0b0', hair: '#141418', shoes: '#e8e8e8' })); W.pancake.scale.setScalar(1.1); W.pancake.position.copy(Lc(PRES.x + 0.1, 0.0, PRES.z + 0.15)); W.pancake.rotation.y = 0.3;
  // ---- villagers: the teacher and two classmates; Bob and Ankha on the platform
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * avH }); v.isV = true; scene.add(v.root); v.root.visible = false; return v; });
  W.teach = W.vill[0];
  const studCast = [W.vill[1], W.luffy, W.vill[2], W.gojo, null];
  W.studs = []; W.studSeats.forEach((s, i) => { if (studCast[i]) W.studs.push({ c: studCast[i], p: s.p, desk: s.desk }); });
  W.plat = [{ v: W.vill[3], p: Lh(4.5, 1.1, -3.8), yaw: -0.5 }, { v: W.vill[4], p: Lh(6.2, 1.1, -4.6), yaw: -0.8 }];
  // the seated root height for the jointed cast
  { const c = W.you; rs(c); c.root.scale.setScalar(LSC); c.root.position.set(0, 0, 0); sitPose(c, 1, 1); c.root.updateMatrixWorld(true); const thighBottom = c.legs[0].getWorldPosition(v3()).y - 0.08 * S; W.seatRoot = (h) => h * S - thighBottom; }
  W.fallY = fallY; W.flyE = flyE; W.bould = bould;
  W.mouthOf = (c) => { c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.children.forEach((o) => { if (o.isMesh) hb.expandByObject(o); }); if (hb.isEmpty()) hb.setFromObject(c.head);
    const fw = v3(0, 0, 1).applyQuaternion(c.head.getWorldQuaternion(new THREE.Quaternion())); const cen = hb.getCenter(v3()); return v3(cen.x, hb.min.y + 0.32 * (hb.max.y - hb.min.y), cen.z).addScaledVector(fw, 0.5 * (hb.max.z - hb.min.z)); };
  // ---- effects
  W.sparks = TB.sparks(scene, 400); W.dust = TB.dustSprites(scene, 320); W.debris = TB.debris(scene, 500);
  W.fire = B.fireSprites(scene, 100); W.smoke = B.smokeSprites(scene, 100);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; }); W.props.forEach((o) => { o.visible = true; }); W.vill.forEach((v) => { v.root.visible = true; }); W.cast.forEach((c) => { c.root.visible = true; });
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep868 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, x]) => typeof x === 'number').map(([k, x]) => [k, +(+x).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, 1.0, T);
}
// a laptop (metres, in a group scaled by S): the base at y=0 (its keyboard toward +z), the lid open; the screen shows the slideshow.
// held=true: centred on its hinge for holding up (the screen toward +z)
function mkLaptop(held = false) {
  return T7.wrap((m) => { const al = new THREE.MeshStandardMaterial({ color: '#b8bec8', metalness: 0.7, roughness: 0.3 });
    const g = new THREE.Group(); m.add(g);
    if (!held) { const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.016, 0.24), al); base.position.set(0, 0.008, 0.12); g.add(base);
      const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.12), new THREE.MeshStandardMaterial({ color: '#2a2c30', roughness: 0.6 })); kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.0165, 0.1); g.add(kb); }
    const lid = new THREE.Group(); lid.position.set(0, held ? 0 : 0.016, 0); lid.rotation.x = held ? 0 : -0.25; g.add(lid);
    const lb = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.23, 0.012), al); lb.position.set(0, 0.115, -0.006); lid.add(lb);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.2), new THREE.MeshBasicMaterial({ map: G8.slideTex('laptop'), toneMapped: true, color: '#e0e0e0' })); sc.position.set(0, 0.115, 0.0005); lid.add(sc);
    if (held) { const base = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.016, 0.24), al); base.position.set(0, -0.008, 0.12 - 0.24); base.rotation.x = 0; base.position.set(0, 0.0, -0.012); base.rotation.x = Math.PI / 2; base.position.y = -0.12; base.position.z = -0.02; lid.add(base); }
    m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  });
}
