// ep808 UNH-019 "Your GPS Has Had Enough" (crash-sandbox stories/scripts/UNH-019_your_gps_has_had_enough.md; 121 words, ~34 s,
// free-form unhinged comedy, no music). An angry satnav (Brady J, eleven-v4) narrates Gary's drive: "turn left" - Gary indicates
// right, through a fence into a lake; along the lake bed past a mermaid on a rock (her husband lowers his newspaper); out of a river
// bank into a medieval battle (one wide moving chase shot, arrows in the roof, a lance through the back windows); a roundabout of
// shields and the catapult on its first exit (one impact frame); through the clouds with his travel mug; a landing on the moon,
// a U-turn, a cow in a space helmet, a honk; re-entry flames onto his mother's drive, onto the mat; his mother at the door with a
// cobwebbed casserole, a 1994 calendar behind her; the door opens by itself and the seat tips him out.
// The satnav (engine/gps808.js) is a live canvas screen on the dashboard: the arrow, the distance, and a face whose anger follows
// the line's delivery and the voice level (build/ep808/env.json). Models: Sketchfab CC-BY (VW Polo, knight and horse, cow,
// catapult, Earth, astronaut helmet, lance) and Polyfork CC-BY (houses, trees, fence, fish, reeds, rocks, tents, banners, shields).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set-local metres)  ?lineup=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as X from '../engine/unh770.js';
import * as T5 from '../engine/toilet775.js';
import * as G from '../engine/gps808.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep808';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { gary: 'farm_city_man', mer: 'farm_city_woman', man: 'farm_fisherman', mum: 'farm_classic_mom' };
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const wq = (o) => o.getWorldQuaternion(new THREE.Quaternion());

// ---- light per set
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#e3efff', hemiGround: '#6a7a4a' }),
  sunDisc: 0, bloom: 0.02, vig: 0, saturation: 1.14, contrast: 1.06, clarity: 0.15, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };
const ROADE = { ...BASE, sunDir: v3(0.55, 0.7, -0.45), sunI: qn('rsun', 3.2), hemiI: 0.8, amb: 0.08, envI: 0.45, bounce: 0.4, exposure: qn('rx', 0.95) };
const UNDERE = { ...BASE, ...P({ top: '#0c6a80', horizon: '#11788c', haze: '#0f6478', sunColor: '#d6f6ff', hemiSky: '#8fe2f0', hemiGround: '#1c4a55' }),
  sunDir: v3(0.25, 1, 0.3), sunI: qn('usun', 2.4), hemiI: qn('uhem', 0.85), amb: 0.08, envI: 0.35, bounce: 0.3, exposure: qn('ux', 1.0), fogNear: 2 * S, fogFar: qn('ufog', 24) * S, saturation: 1.05 };
const BATTLEE = { ...BASE, ...P({ top: '#2f7fe0', horizon: '#bfe2fa', haze: '#cfe6f4', sunColor: '#fff1d8', hemiSky: '#cfe7ff', hemiGround: '#5f7a3c' }),
  sunDir: v3(qn('bsx', 0.45), 0.72, qn('bsz', -0.55)), sunI: qn('bsun', 3.3), hemiI: 0.8, amb: 0.08, envI: 0.45, bounce: 0.4, exposure: qn('bx', 0.95), fogNear: 80 * S, fogFar: 600 * S, saturation: 1.16 };
const SKYE = { ...BASE, ...P({ top: '#1f6fe0', horizon: '#bfe4ff', haze: '#d4ecff', sunColor: '#fff4e0', hemiSky: '#dcefff', hemiGround: '#e8eef5' }),
  sunDir: v3(0.6, 0.6, 0.4), sunI: 3.0, hemiI: 1.0, amb: 0.1, envI: 0.5, bounce: 0.5, exposure: qn('sx', 0.95), fogNear: 200 * S, fogFar: 2000 * S };
const MOONE = { ...BASE, ...P({ top: '#060a22', horizon: '#18244e', haze: '#101a3c', sunColor: '#fffaf0', hemiSky: '#5a6070', hemiGround: '#8a8880' }),
  sunDir: v3(-0.7, 0.45, 0.55), sunI: qn('msun', 4.4), hemiI: qn('mhem', 0.6), amb: 0.06, envI: 0.35, bounce: 0.5, exposure: qn('mx', 1.6), fogNear: 9000, fogFar: 20000, saturation: 1.0 };
const HOMEE = { ...BASE, ...P({ top: '#3d7fd6', horizon: '#ffd9b0', haze: '#f2dcc4', sunColor: '#ffd9a8', hemiSky: '#e6ecff', hemiGround: '#7a6a4a' }),
  sunDir: v3(0.7, 0.42, 0.55), sunI: qn('hsun', 2.9), hemiI: 0.75, amb: 0.07, envI: 0.4, bounce: 0.4, exposure: qn('hx', 0.95), fogNear: 300, fogFar: 3000 };
const ENVS = { road: ROADE, under: UNDERE, battle: BATTLEE, sky: SKYE, moon: MOONE, home: HOMEE };
const KEYS = { road: 0.2, under: 0.17, battle: 0.2, sky: 0.22, moon: 0.17, home: 0.2 };
const RIM = { road: ['#ffe2bd', 1.1], under: ['#9fe8ff', 1.5], battle: ['#ffe2bd', 1.1], sky: ['#ffffff', 1.0], moon: ['#cfd8ff', 1.8], home: ['#ffd7a8', 1.2] };

const ORG = { road: [0, 0], under: [500, 0], battle: [1000, 0], sky: [1500, 0], moon: [2000, 0], home: [2500, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);

// ---- helpers (ep775's)
const _m4 = new THREE.Matrix4();
function rs(c) { c.reset(); c.root.rotation.order = 'YXZ'; c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.quaternion.identity(); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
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
function armsDown(c) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, (i ? -1 : 1) * 0.06 * W.sx); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q);
  const d = p.clone().sub(n); const yaw = Math.atan2(d.clone().cross(f).dot(up) * -1, d.dot(f)); c.neck.rotation.y = clamp(yaw, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(d.dot(up) - 0.3 * S, Math.hypot(d.dot(f), d.clone().cross(f).dot(up))) * 0.7, -0.6, 0.6) * k; }
function stand(c, p, yaw = 0) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; armsDown(c); c.root.updateMatrixWorld(true); }
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const all = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && o.visible) hb.expandByObject(o); });
  return { hip: c.hipY * QS, h: all.max.y, head: hb, neckY: c.neck.getWorldPosition(v3()).y };
}
const headCentre = (c) => { const m = W.m.get(c); c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, ((m.head.min.y + m.head.max.y) / 2 - m.neckY) / QS, 0)); };
const bez = (a, b, c, u) => a.clone().multiplyScalar((1 - u) * (1 - u)).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(c, u * u);
const bezD = (a, b, c, u) => b.clone().sub(a).multiplyScalar(2 * (1 - u)).addScaledVector(c.clone().sub(b), 2 * u);

// ---- the timeline: word times from the narration
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01 && c.text.split(' ').some((x, j) => x.replace(/[^\w']/g, '').toLowerCase() === w && (c.wj = j, true)) && ++k === n) return c.start; console.warn('no ' + w + ' in line ' + i); return ln.start; };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, { gary: inLine(1, 'gary'), we: inLine(2, 'we'), mermaidW: inLine(3, 'mermaid'), right3: inLine(3, 'right'), wave: inLine(4, 'wave'), married: inLine(4, "she's") ,
    medieval: inLine(5, 'medieval'), why: T.l6, animal: inLine(7, 'animal'), catapultW: inLine(8, 'catapult'), firstW: inLine(10, 'first'), airborne: inLine(10, 'airborne'),
    landW: inLine(12, 'land'), moonW: inLine(12, 'moon'), uturn: inLine(12, 'uturn'), cowW: inLine(13, 'cow'), honkW: T.l15, arrivedW: inLine(16, 'arrived'),
    motherW: inLine(17, "mother's"), since: inLine(18, 'since'), getout: T.l19, fW: inLine(19, 'fcking'), carW: inLine(19, 'car') });
  T.swerve = T.gary - 0.05; T.fence = T.gary + 0.32; T.splash = T.l2 - 0.02;
  T.burst = T.l5 + 0.12;                    // out of the river bank
  T.ring0 = T.l8 + 0.4; T.ring1 = T.l9 + 0.35; T.cup = T.firstW - 0.15;   // round the ring, into the first exit, in the cup
  T.fire = T.airborne + 0.02;
  T.touch = T.moonW + 0.12;                 // the moon landing
  T.drop = T.arrivedW + 0.75;               // the drive
  T.tip = T.carW - 0.1;
}

// ---- the car (Sketchfab VW Polo): a rig (yaw, pitch, roll at its ground centre), nose +z in its frame; metres in W.carL
function carPose(p, yaw, pitch = 0, roll = 0) { const c = W.car; c.visible = true; c.position.copy(p); c.rotation.set(pitch, yaw, roll, 'YXZ'); c.updateMatrixWorld(true); }
const CL = (x, y, z) => W.car.localToWorld(v3(x * S, y * S, z * S));   // a point in the car (metres)
function carDir() { return v3(0, 0, 1).applyQuaternion(wq(W.car)); }

// the car's path: { p (world), yaw, pitch, roll, set, speed m/s } at t
const ROAD_V = 12;
function carAt(t) {
  if (t < T.we) {                                   // the road, the swerve through the fence, the bank, the splash
    const z0 = -30, xL = 1.8;
    if (t < T.swerve) return { set: 'road', p: L('road', xL, 0, z0 + ROAD_V * t), yaw: 0, pitch: 0, roll: 0, v: ROAD_V };
    const zs = z0 + ROAD_V * T.swerve, a = L('road', xL, 0, zs), b = L('road', -2.5, 0, zs + 7), f = L('road', -6.5, 0, zs + 10.5);
    const u1 = clamp((t - T.swerve) / (T.fence - T.swerve));
    if (t < T.fence) { const p = bez(a, b, f, u1), d = bezD(a, b, f, u1); return { set: 'road', p, yaw: Math.atan2(d.x, d.z), pitch: 0, roll: 0.08 * Math.sin(u1 * Math.PI), v: ROAD_V }; }
    // off the bank: a ballistic hop to the water
    const r = t - T.fence, d = v3(-0.62, 0, 0.78).normalize(), v = ROAD_V * 1.05, hy = 3.4 * r - 0.5 * 9.8 * r * r, yw = -1.1;
    const p = f.clone().addScaledVector(d, v * r * S).add(v3(0, Math.max(hy * S, (yw - 0.4) * S - Math.max(0, r - (T.splash - T.fence)) * 2 * S), 0));
    return { set: 'road', p, yaw: Math.atan2(d.x, d.z), pitch: clamp(-0.12 + r * 0.55, -0.2, 0.45), roll: 0.05, v };
  }
  if (t < T.l5) {                                   // the lake bed: straight on at 6 m/s
    const z = -14 + 6.2 * (t - T.we); return { set: 'under', p: L('under', 0, W.sandH ? W.sandH(0, -14 + 6.2 * (t - T.we)) : 0, z), yaw: 0, pitch: -0.02, roll: 0, v: 6.2 };
  }
  if (t < T.ring0) {                                // out of the river, the battle drive (weaving)
    const r = t - T.burst, z = -9 + 13.5 * Math.max(-0.4, r), x = r < 0.3 ? 0 : 2.6 * Math.sin((r - 0.3) * 2.1) * smooth(0.3, 0.9, r);
    const dx = r < 0.3 ? 0 : 2.6 * 2.1 * Math.cos((r - 0.3) * 2.1) * smooth(0.3, 0.9, r);
    const yb = r < 0 ? -1.6 + 1.6 * clamp((r + 0.4) / 0.4) : r < 0.35 ? 0.9 * Math.sin(r / 0.35 * Math.PI) : 0;
    return { set: 'battle', p: L('battle', x, yb, z), yaw: Math.atan2(dx, 13.5), pitch: r < 0.35 ? -0.25 * Math.cos(r / 0.35 * Math.PI) : 0, roll: -0.06 * Math.cos((r - 0.3) * 2.1), v: 13.5 };
  }
  if (t < T.fire) {                                 // the roundabout: in at the south, round by the east, out of the north exit into the catapult's cup
    const C = W.ringC, R = W.ringR, cx = C.x / S - ORG.battle[0], cz = C.z / S;
    const p0 = carAt(T.ring0 - 1e-4).p;
    if (t < T.ring1) { const u = clamp((t - T.ring0) / (T.ring1 - T.ring0));
      if (u < 0.2) return { set: 'battle', p: lp3(p0, L('battle', cx, 0, cz - R), u / 0.2), yaw: 0, pitch: 0, roll: 0, v: 9 };
      const ang = lerp(-Math.PI / 2, Math.PI / 2, easeInOut((u - 0.2) / 0.8)); return { set: 'battle', p: L('battle', cx + Math.cos(ang) * R, 0, cz + Math.sin(ang) * R), yaw: -ang, pitch: 0, roll: 0.06, v: 9 }; }
    const u = clamp((t - T.ring1) / (T.cup - T.ring1)), e0 = L('battle', cx, 0, cz + R), cupP = W.cupW().clone().add(v3(0, W.carSeatInCup, 0));
    const p = u < 1 ? lp3(e0, cupP, easeInOut(u)) : cupP;
    return { set: 'battle', p, yaw: lerp(-Math.PI / 2, 0, smooth(0, 0.4, u)), pitch: u >= 1 ? W.cupPitch() : -0.25 * Math.sin(u * Math.PI), roll: 0, v: u < 1 ? 9 : 0, inCup: u >= 1 };
  }
  if (t < T.l11 - 0.15) {                           // launched: the arm swings (0.24 s), then a ballistic arc forward
    const r = t - T.fire;
    if (r < 0.2) { const cupP = W.cupW().clone().add(v3(0, W.carSeatInCup, 0)); return { set: 'battle', p: cupP, yaw: 0, pitch: W.cupPitch(), roll: 0, v: 0, inCup: true }; }
    const rr = r - 0.2, p = W.launchP.clone().add(M(-0.8 * rr, 24 * rr - 3 * rr * rr, 15 * rr));
    return { set: 'battle', p, yaw: 0, pitch: -1.0 + rr * 0.35, roll: rr * 1.1, v: 30 };
  }
  if (t < T.l12) {                                  // through the clouds
    const r = t - (T.l11 - 0.15); return { set: 'sky', p: L('sky', -20 + 14 * r, 2 * Math.sin(r * 0.8), 0), yaw: Math.PI / 2, pitch: -0.08 + 0.05 * Math.sin(r * 1.3), roll: 0.12 * Math.sin(r * 0.9), v: 14 };
  }
  if (t < T.arrivedW - 0.1) {                       // the moon: the landing, a roll, the U-turn, stopped facing the cow
    const td = T.touch;
    if (t < td) { const r = td - t; return { set: 'moon', p: L('moon', 0, 0.9 * r * r + 2.2 * r, -8 - 4 * r), yaw: 0, pitch: 0.1 * r, roll: 0, v: 5, air: true }; }
    const u0 = T.uturn - 0.7, u1 = T.uturn + 0.7;
    if (t < u0) { const r = t - td, z = -8 + 5 * r - 0.6 * r * r; return { set: 'moon', p: L('moon', 0, 0, z), yaw: 0, pitch: 0, roll: 0, v: 5 }; }
    const zU = -8 + 5 * (u0 - td) - 0.6 * (u0 - td) ** 2;
    if (t < u1) { const u = easeInOut((t - u0) / (u1 - u0)), ang = Math.PI * u, R = 2.2; return { set: 'moon', p: L('moon', -R + R * Math.cos(ang), 0, zU + R * Math.sin(ang)), yaw: ang, pitch: 0, roll: -0.08 * Math.sin(ang), v: 4 }; }
    const r = t - u1, z = zU - Math.min(3.2, 3.5 * r - 0.6 * r * r); return { set: 'moon', p: L('moon', -2 * 2.2, 0, z), yaw: Math.PI, pitch: 0, roll: 0, v: Math.max(0, 3.5 - 1.2 * r) };
  }
  // home: re-entry from the sky, onto the drive, stopped on the mat
  if (t < T.drop) { const r = T.drop - t; return { set: 'home', p: L('home', 0 + 3.5 * r, 1.0 * (8 * r + 18 * r * r), W.matZ - 6 * r), yaw: Math.PI, pitch: -0.35 - 0.3 * r, roll: 0.15 * r, v: 30, air: true }; }
  const r = t - T.drop; const bounce = r < 0.45 ? 0.25 * Math.sin(r / 0.45 * Math.PI) * (1 - r) : 0;
  return { set: 'home', p: L('home', 0, bounce, W.matZ), yaw: Math.PI, pitch: r < 0.45 ? -0.08 * Math.sin(r / 0.45 * Math.PI * 2) : 0, roll: 0, v: 0 };
}

// ---- the satnav's state over time
const ANG = { calm: 0.08, flat: 0.32, angry: 0.7, shout: 1.0 };
const TAGA = (tag) => (/shouting/.test(tag) ? ANG.shout : /angry/.test(tag) ? ANG.angry : /deadpan/.test(tag) ? ANG.flat : ANG.calm);
function navState(t) {
  const ls = ctx.TL.lines; let a = 0.08;
  for (let i = 0; i < ls.length; i++) { const l = ls[i], ta = TAGA(W.tags[i] || ''); if (t >= l.start - 0.05 && t < l.end + 0.1) { a = ta; break; } if (t >= l.end && (!ls[i + 1] || t < ls[i + 1].start)) { a = lerp(ta, 0.25, clamp((t - l.end) / 0.6)); break; } }
  if (t > T.l19) a = 1;
  const e = W.env ? W.env[Math.min(W.env.length - 1, Math.max(0, Math.round(t * 60)))] : 0;
  let arrow = 'left', dist = '200 m', road = 'Elm Road';
  if (t >= T.l1) { arrow = 'left'; dist = 'NOW'; }
  if (t >= T.l2) { arrow = 'straight'; dist = '0 m'; road = 'Lake (bottom)'; }
  if (t >= T.l3) { arrow = 'right'; dist = '50 m'; road = 'Lake (bottom)'; }
  if (t >= T.l5) { arrow = 'straight'; dist = '???'; road = 'Battlefield'; }
  if (t >= T.l8) { arrow = 'exit'; dist = '100 m'; road = 'Shield Roundabout'; }
  if (t >= T.l10) { arrow = 'up'; dist = '???'; road = 'The Sky'; }
  if (t >= T.l12) { arrow = 'uturn'; dist = '400 m'; road = 'Sea of Tranquility'; }
  if (t >= T.l14) { arrow = 'straight'; dist = 'COW'; }
  if (t >= T.l16) { arrow = 'flag'; dist = 'HERE'; road = "Mum's House"; }
  return { anger: a, talk: clamp(e * 1.4), arrow, dist, road, t, look: Math.sin(t * 0.7) * 0.4, eta: t >= T.l16 ? 'ETA 1994' : 'ETA 08:59', clock: '08:4' + (1 + Math.floor(t / 12)) };
}

// ---- Gary in the driver's seat (the car's frame); his hands on the wheel unless the moment needs one
function seatGary(c, t, o = {}) {
  c.root.visible = true; rs(c);
  // seated: thighs forward, shins down, a slight recline
  c.legs.forEach((l) => { l.rotation.x = -1.42; }); c.knee.forEach((k) => { k.rotation.x = 1.25; }); c.torso.rotation.x = -0.1;
  c.root.quaternion.copy(wq(W.car)); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const hp = c.hips.getWorldPosition(v3()); const seat = CL(...W.seatL);
  c.root.position.copy(seat).sub(hp); c.root.updateMatrixWorld(true);
  const wl = W.wheelL, rim = (s) => CL(wl[0] + s * 0.16, wl[1] + 0.05, wl[2] - 0.03);
  let hr = rim(-W.dSide), hl = rim(W.dSide);       // right hand (side 0) on the rim's right
  if (o.flick) hl = lp3(hl, CL(wl[0] + W.dSide * 0.22, wl[1] - 0.06, wl[2] + 0.05).add(v3(0, o.flick * 0.05 * S, 0)), Math.min(1, o.flick * 2));
  if (o.wave) { const w = o.wave; hr = lp3(hr, CL(wl[0] - W.dSide * 0.12, wl[1] + 0.32 + 0.04 * Math.sin(t * 14), wl[2] - 0.12), w); }
  if (o.sip) hr = lp3(hr, headCentre(c).add(v3(0, -0.12 * S, 0)).addScaledVector(carDir(), 0.12 * S), o.sip);
  if (o.horn) hr = lp3(hr, CL(wl[0], wl[1] - 0.02, wl[2] + 0.02), o.horn);
  if (o.free) { hr = null; hl = null; }
  const pole = (s) => v3().copy(carDir()).multiplyScalar(-0.3).add(v3(0, -1, 0)).add(v3(1, 0, 0).applyQuaternion(wq(W.car)).multiplyScalar(c.sx ? c.sx[s] * 0.6 : 0.6));
  if (hr) reach(c, 0, hr, pole(0)); if (hl) reach(c, 1, hl, pole(1));
  lookAtP(c, o.look || CL(0, 1.1, 8), 0.8);
  face(c, o.face || 'neutral', t, 0.3, { noBlink: o.noBlink });
  // the travel mug in his right hand while he sips, else in the cup holder
  W.mug.visible = true;
  if (o.sip !== undefined && o.sip > 0.01) { const h = handOf(c, 0); W.mug.position.copy(h).add(v3(0, -0.02 * S, 0)); W.mug.quaternion.copy(wq(W.car)); W.mug.rotateX(-o.sip * 1.1); }
  else { W.mug.position.copy(CL(W.wheelL[0] - W.dSide * 0.42, W.wheelL[1] - 0.38, W.wheelL[2] - 0.05)); W.mug.quaternion.copy(wq(W.car)); }
  c.root.updateMatrixWorld(true);
}

// ---------------------------------------------------------------- shots: [name, start, set, cam(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const C = (set) => (x, y, z) => L(set, x, y, z);
  const ro = C('road'), un = C('under'), ba = C('battle'), sk = C('sky'), mo = C('moon'), ho = C('home');
  // the satnav insert: from the passenger side, the satnav big, the windscreen's world behind it
  const nav = (dx = 0, k = 1) => () => { const a = CL(W.navL[0] + W.dSide * (0.1 + dx), W.navL[1] + 0.07, W.navL[2] - qn('navd', 0.5) * k), b = CL(W.navL[0], W.navL[1] + 0.01, W.navL[2]); return { pos: a, look: b, fov: qn('navfov', 46) }; };
  const navW = (u) => { const a = CL(-W.dSide * qn('hkx', 0.28), qn('hky', 1.17), W.wheelL[2] + qn('hkz', 0.5) - 0.06 * u), b = CL(W.dSide * qn('hklx', 0.36), qn('hkly', 1.0), W.wheelL[2] - qn('hklz', 0.35)); return { pos: a, look: b, fov: qn('navwfov', 64) }; };
  const chase = (back, up, side = 0, fov = 60, lk = 0.8) => () => ({ pos: CL(side, up, -back), look: CL(0, lk, 4), fov });
  add('hook', () => 0, 'road', nav(0.0, 1.05), poseDrive);
  add('flick', () => T.l0 + qn('flk', 0.95), 'road', navW, poseDrive);
  add('red', () => T.l1 - 0.02, 'road', nav(0.04, 0.9), poseDrive);
  add('fence', () => T.gary - 0.05, 'road', (u, t) => ({ pos: ro(qn('fcx', -16), qn('fcy', 3.2), qn('fcz', -30 + ROAD_V * T.swerve + 2) + 3 * u), look: lp3(W.car.position.clone().add(M(0, 0.6, 0)), ro(-10, -0.5, -30 + ROAD_V * T.swerve + 13), 0.25), fov: 58 }), poseRoad);
  add('below', () => T.we - 0.04, 'under', (u, t) => { const p = carAt(t).p; return { pos: p.clone().add(M(qn('bwx', 5.5), qn('bwy', 1.6), qn('bwz', 3.5) + 1.2 * u)), look: p.clone().add(M(0, 0.8, 0.5)), fov: 60 }; }, poseUnder);
  add('mermaid', () => T.mermaidW - 0.05, 'under', (u) => ({ pos: un(qn('mmx', 2.6), qn('mmy', 1.5), W.merZ + qn('mmz', 4.8) - 0.5 * u), look: un(-3.0, 1.2, W.merZ - 0.6), fov: 58 }), poseUnder);
  add('wave', () => T.wave - 0.08, 'under', () => { return { pos: CL(-W.dSide * -1.55, 1.28, 0.55), look: CL(W.dSide * 0.0, 1.0, -0.05), fov: 50 }; }, poseUnder);
  add('married', () => T.married - 0.05, 'under', (u) => ({ pos: un(-1.0, 1.9, W.merZ + 2.6 - 0.3 * u), look: un(-4.4, 2.1, W.merZ - 1.2), fov: 48 }), poseUnder);
  add('burst', () => T.l5 - 0.04, 'battle', (u, t) => ({ pos: ba(qn('bux', 5.5), qn('buy', 2.2), qn('buz', 7) - 1 * u), look: carAt(t).p.clone().add(M(-0.6, 0.9, 1.0)), fov: 62 }), poseBattle);
  // THE BATTLE DRIVE: one wide moving shot (a whip pan in, then a tracking orbit), the whole car and the knights in frame
  add('chase', () => T.why - 0.04, 'battle', (u, t) => { const cp = carAt(t).p, wp = 1 - easeOut(clamp((t - T.why) / 0.28)), a = qn('cha', 1.15) - 0.55 * u + 1.1 * wp;
    const r = qn('chr', 10) - 1.5 * u; return { pos: cp.clone().add(M(Math.sin(a) * r, qn('chy', 3.4) - 0.6 * u, Math.cos(a) * r)), look: cp.clone().add(M(0, 1.0, 0.8)), fov: qn('chf', 62) }; }, poseBattle);
  add('ring', () => T.l8 - 0.04, 'battle', (u) => ({ pos: W.ringC.clone().add(M(qn('rgx', -14), qn('rgy', 22), qn('rgz', -26) + 3 * u)), look: W.ringC.clone().add(M(3, 0, 0)), fov: 56 }), poseBattle);
  add('second', () => T.l9 - 0.03, 'battle', nav(0.0, 0.85), poseBattle);
  add('cup', () => T.firstW - 0.22, 'battle', (u, t) => ({ pos: W.catP.clone().add(M(qn('cpx', 15), qn('cpy', 5), qn('cpz', -13))), look: lp3(W.catP.clone().add(M(0, 2.6, -5.5)), W.catP.clone().add(M(0, 9, 6)), smooth(T.fire + 0.1, T.fire + 0.7, t)), fov: 64 }), poseBattle);
  add('clouds', () => T.l11 - 0.15, 'sky', (u, t) => { const p = carAt(t).p; return { pos: p.clone().add(M(qn('skx', 1.1) - 0.3 * u, 1.45, qn('skz', -2.7))), look: p.clone().add(M(-0.1, 1.15, 0)), fov: 54 }; }, poseSky);
  add('moon', () => T.l12 - 0.04, 'moon', (u, t) => { const p = carAt(t).p; return { pos: mo(qn('mox', 5.5), qn('moy', 2.6), qn('moz', -4) - 1.0 * u), look: p.clone().add(M(0, 0.7, 0)).lerp(mo(-2, 0.8, -6), 0.15), fov: 58 }; }, poseMoon);
  add('cow', () => T.l13 - 0.04, 'moon', (u) => ({ pos: mo(-4.4 + 2.8, 2.2, W.cowZ + 7.5 - 0.6 * u), look: mo(-4.4, 0.9, W.cowZ), fov: 52 }), poseMoon);
  add('honk1', () => T.l14 - 0.04, 'moon', nav(0.02, 0.72), poseMoon);
  add('honk', () => T.l15 - 0.04, 'moon', (u) => ({ pos: mo(-4.4 + 5, 2.0, W.cowZ + 5.5), look: mo(-4.4, 2.0 + 1.5 * u, W.cowZ - 1), fov: 58 }), poseMoon);
  add('reentry', () => T.l16 - 0.04, 'home', (u, t) => { const p = carAt(t).p; return { pos: ho(qn('rex', 8), qn('rey', 1.4), W.matZ + qn('rez', 10)), look: lp3(p.clone().add(M(0, 0.5, 0)), ho(0, 1.0, W.matZ), smooth(T.drop - 0.2, T.drop + 0.3, t)), fov: 58 }; }, poseHome);
  add('mother', () => T.l17 - 0.04, 'home', (u) => ({ pos: ho(qn('mtx', 1.2), 1.6, W.doorZ + 4.2 - 0.6 * u), look: ho(0, 1.25, W.doorZ), fov: 54 }), poseHome);
  add('waiting', () => T.since - 0.2, 'home', (u) => ({ pos: ho(0.4, 1.5, W.doorZ + 2.6 - 0.7 * easeInOut(u)), look: ho(-0.15, 1.45, W.doorZ - 0.6), fov: 50 }), poseHome);
  add('done', () => T.l19 - 0.03, 'home', nav(0.0, 0.85), poseHome);
  add('tip', () => T.fW - 0.05, 'home', (u) => ({ pos: ho(qn('tpx', -4.2), 1.5, W.matZ + qn('tpz', 3.4) - 0.4 * u), look: ho(-1.3, 0.7, W.matZ - 0.1), fov: 56 }), poseHome);
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- poses
function placeCar(t) { const c = carAt(t); carPose(c.p, c.yaw, c.pitch, c.roll); W.carNow = c; spinWheels(t, c); return c; }
function spinWheels(t, c) { const a = -t * (c.v || 0) / 0.31; W.wheels.forEach((w) => { w.rotation.x = a; }); }
function blink(t, on) { const k = on && (Math.floor(t * 3) % 2 === 0) ? 1 : 0; W.blinkers.forEach((b) => { b.material.emissiveIntensity = b.userData.side === on ? 4 * k : 0; }); W.dashBlink.visible = !!on && k > 0; W.dashBlink.position.copy(CL(W.wheelL[0] + (on === 'R' ? -W.dSide : W.dSide) * 0.06, W.wheelL[1] + 0.08, W.wheelL[2] + 0.22)); W.dashBlink.quaternion.copy(wq(W.car)); }
function poseDrive(t) {
  placeCar(t); const f0 = T.l0 + 1.1, fl = t > f0 && t < T.l1 ? smooth(f0, f0 + 0.2, t) * (1 - smooth(f0 + 0.45, f0 + 0.65, t)) : 0;
  seatGary(W.gary, t, { flick: fl, face: t < T.l1 ? 'neutral' : 'bored', look: t > T.l0 + 0.95 && t < T.l0 + 1.25 ? CL(W.navL[0], W.navL[1], W.navL[2]) : null });
  blink(t, t > T.l0 + 1.25 ? 'R' : null);
}
function poseRoad(t) { placeCar(t); seatGary(W.gary, t, { face: 'neutral' }); blink(t, 'R'); }
function poseUnder(t) {
  placeCar(t); const n = W.shName;
  const wv = n === 'wave' || n === 'mermaid' ? smooth(T.mermaidW + 0.9, T.mermaidW + 1.3, t) * (1 - smooth(T.married + 0.1, T.married + 0.45, t)) : 0;
  seatGary(W.gary, t, { wave: wv, face: wv > 0.3 ? 'happy' : 'neutral', look: wv > 0.1 ? W.merHead : null });
  W.wiper = t; poseMer(t);
}
const CK = qn('ck', -0.55), CF = qn('cf', 0.3), armK = (t) => t < T.fire ? CK : lerp(CK, CF, easeOut(clamp((t - T.fire) / 0.2)));
function poseBattle(t) {
  W.catArm(armK(t)); const c = placeCar(t); seatGary(W.gary, t, { face: 'neutral', sip: W.shName === 'chase' ? smooth(T.why + 1.0, T.why + 1.4, t) * (1 - smooth(T.l7 + 0.1, T.l7 + 0.5, t)) : 0 });
  blink(t, t > T.l7 - 0.1 && t < T.l8 ? 'R' : null); knights(t); void c;
}
function poseSky(t) { placeCar(t); seatGary(W.gary, t, { sip: smooth(T.l11, T.l11 + 0.35, t), face: 'neutral', noBlink: false }); }
function poseMoon(t) {
  placeCar(t); const hk = smooth(T.l15 - 0.12, T.l15 + 0.05, t) * (1 - smooth(T.l15 + 0.5, T.l15 + 0.7, t));
  seatGary(W.gary, t, { horn: hk, face: 'neutral', look: W.cowHead });
  poseCow(t);
}
function poseHome(t) {
  placeCar(t); const tip = smooth(T.tip, T.tip + 0.5, t);
  W.doorOpen(smooth(T.fW - 0.15, T.fW + 0.25, t));
  if (tip <= 0) seatGary(W.gary, t, { face: t < T.l17 ? 'neutral' : 'nervous', look: t > T.l17 ? W.mumHead : null });
  else { // the seat tips him out of the open door: a roll over the sill onto the drive
    const c = W.gary; seatGary(c, t, { face: 'shocked', free: true, noBlink: true }); const out = v3(1, 0, 0).applyQuaternion(wq(W.car)).multiplyScalar(W.dSide);
    const piv = CL(W.dSide * 0.95, 0.35, W.seatL[2]); const ang = 1.7 * easeOut(tip);
    const q = new THREE.Quaternion().setFromAxisAngle(carDir(), -W.dSide * ang); const rel = c.root.position.clone().sub(piv).applyQuaternion(q);
    c.root.position.copy(piv).add(rel).addScaledVector(out, 0.5 * S * tip); c.root.quaternion.premultiply(q);
    c.root.position.y = Math.max(c.root.position.y, L('home', 0, 0.02, 0).y + (1 - tip) * 0); c.arms.forEach((a, i) => { a.rotation.set(-0.4, 0, (i ? -1 : 1) * W.sx * 1.4); }); c.root.updateMatrixWorld(true);
    W.mug.visible = true; W.mug.position.copy(CL(W.dSide * 1.6, 0.06, W.seatL[2] + 0.8)); W.mug.rotation.set(Math.PI / 2, 0, 0.4);
  }
  poseMum(t);
}

// the mermaid and her husband on their rocks (her: legs hidden, a tail; him: a newspaper lowered on "married")
function poseMer(t) {
  const m = W.mer; m.root.visible = true; rs(m); m.root.position.copy(W.merSeat); m.root.rotation.y = W.merYaw;
  m.legs.forEach((l) => { l.visible = false; }); m.torso.rotation.x = -0.05; m.torso.rotation.z = 0.06 * Math.sin(t * 1.2);
  m.root.updateMatrixWorld(true);
  const wv = smooth(T.mermaidW + 0.5, T.mermaidW + 0.8, t);
  { const hc = headCentre(m), sd = v3(1, 0, 0).applyQuaternion(wq(m.root)).multiplyScalar(-W.sx), fw = v3(0, 0, 1).applyQuaternion(wq(m.root));
    reach(m, 0, hc.clone().addScaledVector(sd, (0.32 + 0.06 * Math.sin(t * 9) * wv) * S).addScaledVector(fw, 0.12 * S).add(v3(0, (0.08 + 0.12 * wv) * S, 0)), v3(0, -1, -0.3)); } m.arms[1].rotation.set(0.2, 0, -W.sx * 0.45);
  lookAtP(m, W.car.position.clone().add(M(0, 1.2, 0)), 0.7); face(m, 'grin', t, 0.5);
  W.tailM.visible = true; W.tailM.position.copy(m.hips.getWorldPosition(v3())); W.tailM.quaternion.copy(wq(m.root)); W.tailM.rotateX(qn('tlx', -1.15)); W.tailM.rotateZ(0.05 * Math.sin(t * 1.5));
  W.merHead = headCentre(m);
  const h = W.man; h.root.visible = true; rs(h); h.root.position.copy(W.manSeat); h.root.rotation.y = W.manYaw; h.legs.forEach((l) => { l.visible = false; }); h.root.updateMatrixWorld(true);
  const lower = smooth(T.married - 0.05, T.married + 0.3, t); const hc = headCentre(h);
  const fwd = v3(Math.sin(W.manYaw), 0, Math.cos(W.manYaw));
  const pp = hc.clone().addScaledVector(fwd, 0.45 * S).add(v3(0, lerp(-0.02, -0.4, lower) * S, 0));
  W.paper.visible = true; W.paper.position.copy(pp); W.paper.rotation.set(-0.12 - 0.35 * lower, W.manYaw, 0);
  const side = v3(Math.cos(W.manYaw), 0, -Math.sin(W.manYaw));
  reach(h, 0, pp.clone().addScaledVector(side, -0.28 * S * W.sx).add(v3(0, -0.12 * S, 0)), v3(0, -1, 0)); reach(h, 1, pp.clone().addScaledVector(side, 0.28 * S * W.sx).add(v3(0, -0.12 * S, 0)), v3(0, -1, 0));
  lookAtP(h, lower > 0.2 ? W.car.position.clone().add(M(0, 1.2, 0)) : pp, 0.8); face(h, lower > 0.3 ? 'angry' : 'neutral', t, 0.8, { noBlink: lower > 0.3 });
  W.tailH.visible = true; W.tailH.position.copy(h.hips.getWorldPosition(v3())); W.tailH.quaternion.copy(wq(h.root)); W.tailH.rotateX(qn('tlhx', -0.35));
}
function poseCow(t) {
  const c = W.cow; c.visible = true; const hk = Math.max(0, t - T.l15 - 0.05);
  c.position.copy(L('moon', -4.4, 0, W.cowZ)).add(M(0.3 * hk, 1.6 * hk * hk * 0.6 + 0.9 * hk, -0.4 * hk)); c.rotation.set(0.35 * hk, W.cowYaw + 0.3 * hk, 0.25 * hk);
  c.updateMatrixWorld(true); W.cowHead = c.localToWorld(W.cowHeadL.clone());
}
function poseMum(t) {
  const m = W.mum; m.root.visible = true; rs(m); m.root.position.copy(W.mumP); m.root.rotation.y = 0; m.root.updateMatrixWorld(true);
  // holding the casserole at her chest, elbows out (arms crossed round it)
  const ch = m.root.localToWorld(v3(0, W.m.get(m).h * 0.56 / QS, 0.42 * S));
  W.cass.visible = true; W.cass.position.copy(ch).add(v3(0, -0.1 * S, 0)); W.cass.rotation.set(0, 0, 0);
  reach(m, 0, ch.clone().add(M(-0.17 * W.sx, -0.02, 0.02)), v3(W.sx * 0.8, -1, 0)); reach(m, 1, ch.clone().add(M(0.17 * W.sx, -0.02, 0.02)), v3(-W.sx * 0.8, -1, 0));
  lookAtP(m, W.shName === 'tip' ? W.gary.root.position.clone().add(M(0, 0.3, 0)) : W.car.position.clone().add(M(0, 1.3, 0)), 0.9);
  face(m, t > T.since ? 'fury' : 'angry', t, 0.6, { noBlink: t > T.fW });
  m.torso.rotation.x = t > T.since ? 0.06 : 0; W.mumHead = headCentre(m);
}
// the knights: two lines charging across the car's path, a few crossing close; arrows in flight
function knights(t) {
  for (const k of W.knights) { const d = k.userData; const x = d.far !== undefined ? d.far - d.dir * d.v * 0.35 * Math.max(0, t - T.why) : d.dir * d.v * (t - d.t0) + 0.9 * d.dir * Math.sign(t - d.t0) * 0;
    k.visible = true; const g = Math.sin(t * 11 + d.ph); k.position.copy(L('battle', x, 0.12 * Math.abs(g), d.z)); const fd = d.far !== undefined ? -d.dir : d.dir; k.rotation.set(0.05 * g, fd > 0 ? Math.PI / 2 + W.kRy : -Math.PI / 2 + W.kRy, 0); }
  W.flyArrows.forEach((a) => { const d = a.userData, r = t - d.t0; a.visible = r > 0 && r < 1.4; if (!a.visible) return; const p = d.a.clone().lerp(d.b, r / 1.4); p.y += Math.sin(r / 1.4 * Math.PI) * 6 * S; a.position.copy(p); a.lookAt(d.b.clone().add(v3(0, -2 * S, 0))); a.rotateX(Math.PI / 2); });
  // stuck arrows and the lance appear on the car once hit
  W.stuck.forEach((a) => { a.visible = t > a.userData.t; if (a.visible) { a.position.copy(CL(...a.userData.l)); a.quaternion.copy(wq(W.car)); a.rotateX(a.userData.rx); a.rotateZ(a.userData.rz); } });
  W.lance.visible = t > T.l7 + 0.2 && t < T.l11; if (W.lance.visible) { W.lance.position.copy(CL(0, 1.12, -0.95)); W.lance.quaternion.copy(wq(W.car)); W.lance.rotateY(0.12); }
}

// ---------------------------------------------------------------- the frame
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  const env = ENVS[W.set];
  applyEnv(ctx, env); ctx.sky.mesh.visible = !['under', 'moon'].includes(W.set); W.pl.set({ key: KEYS[W.set] });
  T5.CAUSTIC.uCT.value = t; T5.CAUSTIC.uCK.value = W.set === 'under' ? 0.7 : 0;
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const [l, k, i] of W.lights) l.intensity = k === W.set ? i : 0;
  W.doorOpen(0); W.blinkers.forEach((b) => { b.material.emissiveIntensity = 0; }); W.dashBlink.visible = false;
  W.beams.forEach((b) => { b.visible = W.set === 'under'; });
  W.lamps.forEach((m) => { m.material.emissiveIntensity = W.set === 'under' ? 3 : 0.2; });
  W.flames.visible = false;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  // wipers: going under water
  const wa = W.set === 'under' ? 0.7 * (0.5 - 0.5 * Math.cos(t * 5.2)) : 0; W.wipers.forEach((w, i) => { w.rotation.z = (i ? 1 : 1) * wa * W.dSide; });
  // the satnav
  W.nav.draw(navState(t));
  if (Q.get('dbgcar')) { const f = (p) => p.clone().sub(L(W.set, 0, 0, 0)).divideScalar(S).toArray().map((x) => x.toFixed(1)).join(','); console.warn('CAR', W.set, f(W.car.position), 'vis', W.car.visible, 'cam', f(ctx.camera.position)); }
  if (Q.get('dbgbig')) { const out = []; W.scene.traverseVisible((o) => { if (!o.isMesh && !o.isPoints && !o.isSprite) return; if (!o.geometry) return; o.geometry.computeBoundingSphere?.(); const r = (o.geometry.boundingSphere?.radius || 0) * o.getWorldScale(v3()).x; if (r > 60 * S) { let n = o.name || o.type, p = o.parent, path = []; while (p) { path.push(p.name || p.type); p = p.parent; } out.push(n + ' r' + (r / S).toFixed(0) + ' <' + path.slice(0, 4).join('<')); } }); console.warn('BIG', out.join(' | ')); }
  if (Q.get('dbgnav2')) { W.nav.children.forEach((o, i) => { o.visible = o === W.nav.userData.screen; }); W.nav.userData.screen.scale.setScalar(3); }
  if (Q.get('dbgnav')) { const sc = W.nav.userData.screen, im = sc.material.map.image, px = im.getContext('2d').getImageData(590, 285, 1, 1).data; const wp = sc.getWorldPosition(v3()), cp = ctx.camera.position; console.warn('NAV px', [...px].join(','), 'vis', sc.visible, W.nav.visible, 'mat', sc.material.type, 'normal', v3(0, 0, 1).applyQuaternion(wq(sc)).toArray().map((x) => x.toFixed(2)).join(','), 'toCam', cp.clone().sub(wp).normalize().toArray().map((x) => x.toFixed(2)).join(','), 'layers', sc.layers.mask); }
  W.waters.forEach((w) => { w.visible = w.userData.set === W.set; if (w.visible) w.update(t, env.sunDir); });
  if (Q.get('lineup')) return lineup(t);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); ctx.sky.mesh.position.set(sh.pos.x, ctx.sky.mesh.position.y, sh.pos.z); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rc = RIM[W.set];
    W.rim.color.set(rc[0]); W.rim.intensity = rc[1]; W.rim.position.copy(sh.look).addScaledVector(fw, 14 * S).add(v3(-4 * S, 7 * S, 0)); W.rim.target.position.copy(sh.look); W.rim.target.updateMatrixWorld(); }
  const fx = vfx(t, cam, sh);
  const inside = ['hook', 'flick', 'red', 'second', 'honk1', 'done', 'wave'].includes(sh.name);
  frame(ctx, t, sh, { steady: inside || sh.name === 'chase', shake: fx.shake, flash: fx.flash, flashColor: '#fff4dc', shadowSpan: ['chase', 'ring', 'cup', 'burst'].includes(sh.name) ? 60 : inside ? 12 : 30, captionsOff: T.end - 0.05 });
  return sh.name;
}

function vfx(t, cam, sh) {
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  for (const f of W.fx) f.visible = false;
  const show = (o) => { o.visible = true; return o; };
  const n = sh.name; let afx = { focus: 0, streak: 0 }, shake = 0, flash = 0;
  const scr = (p) => { const q = p.clone().project(cam); return { cx: 0.5 + q.x * 0.5, cy: 0.5 - q.y * 0.5 }; };
  if (n === 'fence') {
    const fp = L('road', -6.0, 0.4, -30 + ROAD_V * T.swerve + 10.5);
    show(W.boards).update(t, T.fence, fp, v3(-0.6, 0, 0.8).normalize(), L('road', 0, -1.1, 0).y, { speed: 9, up: 4, spread: 1.0, size: 0.6, src: 1.5 });
    W.fenceGap.visible = t > T.fence; W.fenceWhole.visible = t <= T.fence;
    const sp = carAt(Math.max(t, T.splash)).p; show(W.wsplash).update(t, T.splash, sp.clone().add(M(0, -0.6, 0)), v3(0, 1, 0), { speed: 8, spread: 2.2, lift: 0.6, size: 2.4, life: 1.6, g: 6 });
    shake = t > T.splash && t < T.splash + 0.4 ? 0.8 * (1 - (t - T.splash) / 0.4) : 0;
  } else { W.fenceGap.visible = true; W.fenceWhole.visible = false; }
  if (W.set === 'under') {
    show(W.rays).update(t, L('under', 0, 9, W.car.position.z / S - ORG.under[1] + 4), 10, 12, 1.0);
    show(W.snow).update(t, sh.look.clone(), [12, 7, 12], 0.8); show(W.surf).material.uniforms.uT.value = t; W.surf.material.uniforms.uC.value.copy(cam.position);
    show(W.bub).update(t, [{ p: CL(0, 0.25, W.carBox.min.z / S + 0.1), rate: 1, size: 0.03, rise: 1.0, spread: 0.6 }, { p: CL(0, 1.5, 0), rate: 0.4, size: 0.02, rise: 0.8, spread: 1.2 }]);
  }
  if (n === 'burst') { const bp = L('battle', 0, 0.2, -8.6); show(W.wsplash2).update(t, T.burst - 0.06, bp, v3(0, 0.6, 1).normalize(), { speed: 7, spread: 1.6, lift: 0.5, size: 1.8, life: 1.4, g: 6 });
    show(W.clods).update(t, T.burst - 0.02, bp, v3(0, 0.5, 1).normalize(), L('battle', 0, 0, 0).y, { speed: 4, up: 6, spread: 1.3, size: 0.25, src: 1.4 }); shake = t < T.burst + 0.4 && t > T.burst ? 0.6 : 0; }
  if (n === 'chase') { afx.streak = 0.55; afx.angle = 0.0; const wp = 1 - clamp((t - T.why) / 0.28); afx.streak += 0.4 * wp;
    show(W.dust).update(t, T.why, carAt(t).p.clone().add(M(0, 0.1, -2)), carDir().negate(), { speed: 3, spread: 2, lift: 0.6, size: 2.2, life: 1.2, g: 0.4, stagger: 3 }); }
  if (n === 'cup') {
    const lp = W.cupW(); if (t >= T.fire && t < T.fire + 3 / 60) { K.setImpactTargetWorldPos(im, lp, cam); iu.uImpactFrame.value = 1; iu.uImpactMode.value = 1; }
    const k = K.remap(t, T.fire, T.fire + 0.5); if (k > 0 && k < 1) { K.setImpactTargetWorldPos(im, lp, cam); iu.uShockwaveProgress.value = k; iu.uShockwaveStrength.value = 0.04 * (1 - k); }
    if (t > T.fire && t < T.fire + 0.45) { const s = scr(lp); afx = { focus: 0.9 * (1 - (t - T.fire) / 0.45), cx: s.cx, cy: s.cy }; shake = 0.9 * (1 - (t - T.fire) / 0.45); }
    show(W.dust).update(t, T.fire, W.catP.clone().add(M(0, 0.3, 0)), v3(1, 0.2, 0), { speed: 4, spread: 3, lift: 1, size: 2.5, life: 1.6, g: 0.4 });
    flash = t > T.fire && t < T.fire + 0.06 ? 0.25 : 0;
  }
  if (n === 'clouds') { afx.streak = 0.3; afx.angle = 0.0; }
  if (W.set === 'moon') {
    const steps = [{ p: carAt(T.touch + 0.01).p, t0: T.touch }, { p: carAt(T.touch + 0.01).p.clone().add(M(1, 0, 1.5)), t0: T.touch + 0.02 }, { p: carAt(T.uturn).p, t0: T.uturn - 0.3 }, { p: carAt(T.uturn + 0.3).p, t0: T.uturn + 0.1 }];
    show(W.mdust).update(t, steps);
  }
  if (n === 'reentry') { W.flames.visible = t < T.drop - 0.05; if (W.flames.visible) { W.flames.position.copy(CL(0, 0.7, 0.9)); W.flames.quaternion.copy(wq(W.car)); W.flames.rotateX(Math.PI / 2 + 0.5); W.flames.scale.set(1.7 * S, 2.6 * S, 1.3 * S); W.flames.material.uniforms.uT.value = t; W.flames.material.uniforms.uK.value = 1 - smooth(T.drop - 0.5, T.drop - 0.05, t); }
    show(W.smoke).update(t, T.l16, carAt(t).p.clone().add(M(0, 1, -2)), carDir().negate().add(v3(0, 0.5, 0)).normalize(), { speed: 2, spread: 2, lift: 0.8, size: 3, life: 1.5, g: -0.5, stagger: 4 });
    if (t > T.drop && t < T.drop + 0.35) shake = 1.0 * (1 - (t - T.drop) / 0.35);
    show(W.dust).update(t, T.drop, L('home', 0, 0.1, W.matZ), v3(0, 0.2, 1), { speed: 4, spread: 3.5, lift: 0.6, size: 2.2, life: 1.4, g: 0.3 }); }
  if ((n === 'red' || n === 'second' || n === 'done') && t > sh0(n) + 0.02) { afx = { focus: 0.55, cx: 0.5, cy: 0.42 }; shake = 0.35; }
  W.afx.set(t, afx);
  return { shake, flash };
}
const sh0 = (n) => W.shots.find((s) => s.name === n).t0();

function lineup(t) {
  const cs = [W.gary, W.mer, W.man, W.mum]; cs.forEach((c, i) => { stand(c, L('road', -3 + i * 2, 0, 8), Math.PI); face(c, 'neutral', t); });
  W.sets.road.visible = true; const cam = ctx.camera; frame(ctx, t, { name: 'lineup', pos: L('road', 0, 1.2, 2.2), look: L('road', 0, 1.0, 8), fov: 60 }, { steady: true }); void cam; return 'lineup';
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.05; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  timeline();
  try { const r = await fetch(`/build/${EPID}/env.json`); if (r.ok) W.env = (await r.json()).env; } catch (e) { W.env = null; }
  W.tags = ['calm', 'shouting', 'angry', 'calm', 'shouting', 'deadpan', 'shouting', 'shouting', 'calm', 'shouting', 'angry', 'deadpan', 'calm', 'deadpan', 'calm', 'shouting', 'calm', 'deadpan', 'angry', 'shouting'];
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'grin', 'smug', 'bored', 'nervous', 'shocked', 'angry', 'fury', 'skeptic', 'surprised', 'blink']);
  const PFS = ['two-story-house-40f6dc', 'porch-front-cottage-620c29', 'street-tree-0d33f3', 'street-lamp-136745', 'wooden-fence-section-d72055', 'mailbox-8e36e8', 'flower-bed-708e73', 'potted-shrub-43bd21', 'weeping-willow-55e38c', 'front-yard-fir-tree-0a278d',
    'yellow-tang-base', 'blue-tang-base', 'clownfish-base', 'chromis-base', 'reef-fish-base', 'river-reed-cluster-cba87e', 'reed-bed-bbbefb', 'cattail-reed-6abbb3', 'river-stone-cluster-0b55bc', 'medium-rock-e08405', 'rock-outcrop-158ac3', 'large-boulder-a29b99',
    'kite-shield-343e62', 'faction-banner-pole-39835b', 'commander-s-tent-c8b8b5', 'soldiers-tent-4bd5b9', 'oak-tree-50ee7c', 'hay-bale-079e8c', 'castle-gatehouse-4ed5c6'];
  await loadPF(PFS);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av) => { const c = makeCharacter({ avatar: av, alti: true, caustic: true, scale: QS }); c.alti = true; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.gary = mk(AV.gary); W.mer = mk(AV.mer); W.man = mk(AV.man); W.mum = mk(AV.mum);
  U.skinGlow = 0.1;
  W.cast = [W.gary, W.mer, W.man, W.mum];
  W.m = new Map(W.cast.map((c) => [c, measure(c)]));
  { rs(W.gary); W.gary.root.position.set(0, 0, 0); W.gary.root.updateMatrixWorld(true); W.sx = Math.sign(W.gary.arms[0].getWorldPosition(v3()).x) || 1; }
  for (const c of W.cast) { rs(c); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  console.warn('measures', [...W.m.entries()].map(([c, m]) => `${c.avatar}: h ${(m.h / S).toFixed(2)}`).join(' | '), 'sx', W.sx);
  W.props = []; W.fx = []; W.lights = []; W.waters = [];
  const prop = (o) => { scene.add(o); W.props.push(o); return o; };
  const fx = (o) => { scene.add(o); W.fx.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const spot = (k, col, p, tg, I, { angle = 0.85, pen = 0.6, shadow = true, dist = 60 } = {}) => { const l = new THREE.SpotLight(col, 0, dist * S, angle, pen, 1.4); l.position.copy(at(k, ...p)); l.target.position.copy(at(k, ...tg)); l.castShadow = shadow; if (shadow) { l.shadow.mapSize.set(2048, 2048); l.shadow.bias = -0.0004; } scene.add(l, l.target); W.lights.push([l, k, I]); return l; };
  const point = (k, col, p, I, dist = 14) => { const l = new THREE.PointLight(col, 0, dist * S, 1.8); l.position.copy(at(k, ...p)); scene.add(l); W.lights.push([l, k, I]); return l; };
  W.rim = new THREE.DirectionalLight('#d8e8ff', 0); W.rim.castShadow = false; scene.add(W.rim, W.rim.target);
  // a heightfield ground (metres; h(x, z)) with a ground plane's material
  const field = (k, w, d, h, kind, col, seg = 160) => { const m = T7.groundPlane(kind, col, w, d).material; const g = new THREE.PlaneGeometry(w, d, seg, seg); g.rotateX(-Math.PI / 2);
    const P = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) { P.setY(i, h(P.getX(i), P.getZ(i))); uv.setXY(i, uv.getX(i) * w * S / (m.userData.span || 10), uv.getY(i) * d * S / (m.userData.span || 10)); }
    g.computeVertexNormals(); g.scale(S, S, S); const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.position.copy(at(k)); W.sets[k].add(mesh); return mesh; };
  const water = (k, o, y) => { const w = X.seaWater(o); w.position.copy(at(k, 0, y, 0)); w.userData.set = k; scene.add(w); W.waters.push(w); return w; };

  // ---- THE CAR: the Sketchfab VW Polo, nose +z, 4.05 m; wheels on pivots, the driver's door on its hinge, lamps, blinkers
  W.car = prop(new THREE.Group());
  { const src = await X.loadModel('sf808_polo'); src.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(src), sz = box.getSize(v3()); const long = sz.x > sz.z ? 'x' : 'z';
    const find = (re) => { let f = null; src.traverse((o) => { if (!f && re.test(o.name)) f = o; }); return f; };
    const sw = find(/^steering_ok$/) || find(/steering/); const swc = new THREE.Box3().setFromObject(sw).getCenter(v3()); const ctr = box.getCenter(v3());
    // orientation: the long axis to z, the steering wheel ahead of the middle (+z)
    const inner = new THREE.Group(); inner.add(src);
    let ry = long === 'x' ? -Math.PI / 2 : 0; const fwdLocal = long === 'x' ? Math.sign(swc.x - ctr.x) : Math.sign(swc.z - ctr.z);
    if (long === 'x') ry = fwdLocal > 0 ? Math.PI / 2 : -Math.PI / 2; else ry = fwdLocal > 0 ? 0 : Math.PI; ry += qn('carflip', 0) * Math.PI;
    inner.rotation.y = ry; inner.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(inner), s2 = b2.getSize(v3()), k = qn('carlen', 4.05) / s2.z;
    const body = new THREE.Group(); body.add(inner); inner.position.set(-(b2.min.x + b2.max.x) / 2, -b2.min.y, -(b2.min.z + b2.max.z) / 2); body.scale.setScalar(k * S); W.car.add(body);
    W.car.updateMatrixWorld(true);
    const loc = (o) => { const bb = new THREE.Box3().setFromObject(o); bb.applyMatrix4(W.car.matrixWorld.clone().invert()); return bb; };
    const swb = loc(sw), sc = swb.getCenter(v3()).divideScalar(S);
    W.wheelL = [sc.x, sc.y, sc.z]; W.dSide = Math.sign(sc.x) || 1;   // the driver's side (+1: car-local +x)
    W.seatL = [sc.x + qn('stx', 0), sc.y + qn('sty', -0.45), sc.z + qn('stz', -0.62)];
    const wsb = null;
    W.navL = [sc.x - W.dSide * qn('nvx', 0.36), sc.y + qn('nvy', 0.13), sc.z + qn('nvz', 0.42)];
    W.carBox = loc(src); W.roofY = W.carBox.max.y / S;
    console.warn('car', long, 'k', k.toFixed(3), 'size m', W.carBox.getSize(v3()).divideScalar(S).toArray().map((x) => x.toFixed(2)).join('x'), 'wheel', W.wheelL.map((x) => x.toFixed(2)).join(','), 'nav', W.navL.map((x) => x.toFixed(2)).join(','), 'dSide', W.dSide);
    // wheels: each on a pivot at its own centre (spun about the car's x)
    W.wheels = []; const wnodes = []; src.traverse((o) => { if (/^wheel(\.?\d{3})?$/.test(o.name) && !o.isMesh) wnodes.push(o); });
    for (const wn of wnodes) { W.car.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(wn), cW = bb.getCenter(v3());
      const piv = new THREE.Group(); W.car.add(piv); piv.position.copy(W.car.worldToLocal(cW.clone())); piv.updateMatrixWorld(true);
      const mw = wn.matrixWorld.clone(); wn.parent.remove(wn); piv.add(wn); wn.matrix.copy(piv.matrixWorld.clone().invert().multiply(mw)); wn.matrix.decompose(wn.position, wn.quaternion, wn.scale); W.wheels.push(piv); }
    // the driver's door: on a hinge at its front edge
    const dn = find(W.dSide > 0 ? (fwdLocal > 0 ? /^door_lf_ok$/ : /^door_rf_ok$/) : /^door_rf_ok$/);
    const doorsF = [find(/^door_lf_ok$/), find(/^door_rf_ok$/)].filter(Boolean); let door = dn;
    for (const d of doorsF) { const bb = loc(d); if (Math.sign(bb.getCenter(v3()).x) === W.dSide) door = d; }
    W.doorOpen = () => {};
    if (door) { W.car.updateMatrixWorld(true); const bb = loc(door); const hinge = v3(W.dSide > 0 ? bb.max.x : bb.min.x, (bb.min.y + bb.max.y) / 2, bb.max.z);
      const piv = new THREE.Group(); W.car.add(piv); piv.position.copy(hinge); piv.updateMatrixWorld(true);
      const mw = door.matrixWorld.clone(); door.parent.remove(door); piv.add(door); door.matrix.copy(piv.matrixWorld.clone().invert().multiply(mw)); door.matrix.decompose(door.position, door.quaternion, door.scale);
      W.doorOpen = (k2) => { piv.rotation.y = W.dSide * 1.15 * k2; }; }
    // paint: a warm red body; glass a little clearer
    W.car.traverse((o) => { if (!o.isMesh) return; const ms = Array.isArray(o.material) ? o.material : [o.material];
      ms.forEach((m) => { if (/^primary/.test(m.name)) { m.color = new THREE.Color(qn('carc', 0) ? '#2a6fdb' : '#d8342c'); m.metalness = 0.5; m.roughness = 0.28; }
        if (/glass/i.test(m.name)) { m.transparent = true; m.opacity = Math.min(m.opacity ?? 1, 0.32); m.depthWrite = false; } }); });
    console.warn('car nodes: wheels', W.wheels.length, 'door', door ? door.name : 'none');
    // headlamps (emissive discs) + beams under water; blinkers at the four corners; wipers on the screen
    const bx = W.carBox; const fz = bx.max.z / S - 0.08, rz = bx.min.z / S + 0.08, hx = bx.max.x / S - 0.22;
    W.lamps = []; W.beams = [];
    for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.CircleGeometry(0.09 * S, 20), new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff4dc', emissiveIntensity: 0.2 })); m.position.set(s * hx * S, 0.68 * S, (fz + 0.02) * S); W.car.add(m); W.lamps.push(m);
      const bm = G.beam('#dff4ff', 10, 1.6); bm.position.copy(m.position); W.car.add(bm); W.beams.push(bm); }
    W.blinkers = [];
    for (const [sx, z, side] of [[1, fz, 'L'], [-1, fz, 'R'], [1, rz, 'L'], [-1, rz, 'R']]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06 * S, 12, 8), new THREE.MeshStandardMaterial({ color: '#ff9a1a', emissive: '#ff8a00', emissiveIntensity: 0 })); m.position.set(sx * (hx + 0.12) * S, 0.72 * S, z * S); m.userData.side = (sx * W.dSide > 0) ? (side === 'L' ? 'L' : 'L') : 'R'; m.userData.side = sx > 0 ? 'Lx' : 'Rx'; W.car.add(m); W.blinkers.push(m); }
    // 'R' = the car's right = -x (nose +z)
    W.blinkers.forEach((b) => { b.userData.side = b.position.x < 0 ? 'R' : 'L'; });
    W.dashBlink = new THREE.Mesh(new THREE.PlaneGeometry(0.035 * S, 0.035 * S), new THREE.MeshBasicMaterial({ color: '#39ff6a', toneMapped: false })); W.car.parent.add(W.dashBlink); W.props.push(W.dashBlink);
    W.wipers = [];
    { for (const s of [-0.38, 0.22]) { const piv = new THREE.Group(); piv.position.set(s * S, (sc.y + qn('wpy', 0.02)) * S, (sc.z + qn('wpz', 0.98)) * S); W.car.add(piv);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02 * S, 0.55 * S, 0.015 * S), new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.5 })); arm.position.y = 0.27 * S; arm.rotation.x = -0.75; piv.add(arm); piv.rotation.z = 0; W.wipers.push(piv); } }
  }
  W.mug = prop((() => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.042 * S, 0.036 * S, 0.19 * S, 20), new THREE.MeshStandardMaterial({ color: '#2a8a7a', roughness: 0.35, metalness: 0.4 })); b.position.y = 0.095 * S; g.add(b);
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.044 * S, 0.044 * S, 0.03 * S, 20), new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.5 })); lid.position.y = 0.2 * S; g.add(lid); g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return g; })());
  // the satnav, on the windscreen's foot (car frame)
  W.nav = G.satnav(); W.car.add(W.nav); W.nav.position.set(W.navL[0] * S, W.navL[1] * S, W.navL[2] * S); W.nav.rotation.set(-0.12, Math.PI, 0); W.nav.rotation.y = Math.PI; W.nav.rotateY(Math.PI); // faces the driver (-z)
  W.nav.rotation.set(qn('navrx', -0.12), Math.PI - W.dSide * qn('navry', 0.3), 0);
  W.navLight = new THREE.PointLight('#bcd4ff', 0, 1.2 * S, 2); W.navLight.position.set(W.navL[0] * S, (W.navL[1] + 0.05) * S, (W.navL[2] - 0.2) * S); W.car.add(W.navLight);
  W.lights.push([W.navLight, '*', 0]);

  // ---- THE ROAD: a suburban street (+z), the fence and the bank on its right (-x), the lake beyond; houses on the left (+x)
  { const k = 'road'; setG(k);
    const h = (x, z) => (x > -6 ? 0 : x > -12 ? -1.6 * smooth(-6, -12, x) * 1 : -1.6 - 1.4 * smooth(-12, -18, x)) + 0.04 * Math.sin(x * 0.7 + z * 0.4);
    field(k, 140, 140, h, 'grass', '#5f8f36', 200);
    const road = T7.groundPlane('asphalt', '#3a3d42', 8, 140); road.position.copy(at(k, 0.6, 0.02, 0)); W.sets[k].add(road);
    for (let z = -66; z < 66; z += 4) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.15 * S, 2 * S), new THREE.MeshStandardMaterial({ color: '#f2f0e6', roughness: 0.6 })); l.rotation.x = -Math.PI / 2; l.position.copy(at(k, 0.6, 0.03, z)); W.sets[k].add(l); }
    const pave = T7.groundPlane('concrete', '#bdb7aa', 2.4, 140); pave.position.copy(at(k, 6, 0.03, 0)); W.sets[k].add(pave);
    water(k, { swell: 0.25, deep: '#0d5d74', mid: '#1b8aa0', shal: '#3fc0b8', hor: '#c8e2ee' }, -1.15);
    // the fence along the bank: whole, and a copy with a gap where the car goes through
    const zg = -30 + ROAD_V * (W.tsw = 0) ; void zg;
    W.fenceWhole = new THREE.Group(); W.fenceGap = new THREE.Group(); W.sets[k].add(W.fenceWhole, W.fenceGap);
    const fb = pfBox('wooden-fence-section-d72055'), fl = fb.getSize(v3()).x;
    for (let z = -60; z < 60; z += fl) { const a = pf('wooden-fence-section-d72055', {}); a.position.copy(at(k, -6.3, 0, z)); a.rotation.y = Math.PI / 2; W.fenceWhole.add(a); W.fenceGapZ = W.fenceGapZ ?? null; }
    for (const [x, z, s] of [[12, -40, 1], [12, -18, 1], [12, 4, 1], [12, 26, 1], [12, 48, 1]]) { const hs = pfAt(z % 44 === 4 ? 'porch-front-cottage-620c29' : 'two-story-house-40f6dc', k, x + 4, 0, z, { ry: -Math.PI / 2, s }); void hs; }
    for (let z = -60; z < 60; z += 11) { pfAt('street-tree-0d33f3', k, 7.6, 0, z + 3, { ry: hash(z) * 6 }); pfAt('street-lamp-136745', k, 5.4, 0, z + 8, { ry: -Math.PI / 2 }); }
    for (const z of [-38, -14, 8, 31]) pfAt('mailbox-8e36e8', k, 7.4, 0, z, { ry: -Math.PI / 2 });
    for (const [x, z] of [[-22, -20], [-30, 10], [-26, 40], [-40, -5]]) pfAt('weeping-willow-55e38c', k, x, -1.2, z, { s: 1.3, ry: hash(x) * 6 });
    for (const [x, z] of [[-11, -8], [-12, 14], [-10.5, 30]]) pfAt('river-reed-cluster-cba87e', k, x, -1.1, z, { s: 1.3 });
  }
  W.boards = fx(T5.debris(26, new THREE.BoxGeometry(1.0, 0.2, 0.05), [new THREE.MeshStandardMaterial({ color: '#b48a5a', roughness: 0.8 }), new THREE.MeshStandardMaterial({ color: '#8f6a42', roughness: 0.8 })]));
  W.wsplash = fx(T5.splash(160)); W.wsplash2 = fx(T5.splash(120));
  // the fence gap: hide the sections round the hit point (computed from the path)
  { const fp = carAt(T.fence).p; W.fenceGap.clear(); W.fenceWhole.children.forEach((s) => { const c = s.clone(true); if (Math.abs(c.position.z - fp.z) > 2.2 * S) W.fenceGap.add(c); }); }

  // ---- UNDER THE LAKE: a sunken road on the sand, reeds, rocks, fish, the light from above; the mermaid's rock and the sign
  { const k = 'under'; setG(k);
    const sand = T5.sandGround(160, 220, 3); sand.position.copy(at(k)); W.sets[k].add(sand); sand.material.color.setRGB(0.55, 0.6, 0.55); T5.causticify(sand.material); W.sandH = (x, z) => sand.userData.h(x, z);
    const rd = T7.groundPlane('asphalt', '#3c4448', 6, 110); rd.position.copy(at(k, 0, 0.05 + W.sandH(0, 0), 0)); rd.material = rd.material.clone(); T5.causticify(rd.material); W.sets[k].add(rd);
    for (let z = -50; z < 55; z += 4) { const l = new THREE.Mesh(new THREE.PlaneGeometry(0.15 * S, 2 * S), new THREE.MeshStandardMaterial({ color: '#d8dccf', roughness: 0.6 })); l.rotation.x = -Math.PI / 2; l.position.copy(at(k, 0, 0.07 + W.sandH(0, z), z)); W.sets[k].add(l); }
    for (const [id, x, z, s] of [['rock-outcrop-158ac3', -9, -6, 2.2], ['rock-outcrop-158ac3', 9, 12, 2.6], ['medium-rock-e08405', 6, -3, 1.4], ['large-boulder-a29b99', -8, 26, 1.4], ['rock-outcrop-158ac3', 10, 34, 2.0], ['medium-rock-e08405', -7, 40, 1.6], ['river-stone-cluster-0b55bc', 4, 20, 1.5], ['river-stone-cluster-0b55bc', -4.5, 5, 1.4]]) {
      const r = pfAt(id, k, x, W.sandH(x, z) - 0.1, z, { s, ry: hash(x + z) * 6 }); r.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); T5.causticify(o.material); } }); }
    for (let i = 0; i < 26; i++) { const x = (hash(i) > 0.5 ? 1 : -1) * (4 + 7 * hash(i + 1)), z = -40 + 90 * hash(i + 2), id = ['river-reed-cluster-cba87e', 'reed-bed-bbbefb', 'cattail-reed-6abbb3'][i % 3];
      const r = pfAt(id, k, x, W.sandH(x, z), z, { s: 1.3 + 0.8 * hash(i + 3), ry: hash(i) * 6 }); X.windify(r, { amp: 0.12, freq: 0.35 }); r.traverse((o) => { if (o.isMesh) { o.material.color?.multiplyScalar(0.8); } }); }
    W.merZ = -14 + 6.2 * (T.mermaidW + 1.05 - T.we) + 1.0;
    // her rock (beside the road, left), his behind and higher; the sign by the road
    const rock = pfAt('large-boulder-a29b99', k, -3.6, W.sandH(-3.6, W.merZ) - 0.2, W.merZ, { s: 0.9 }); rock.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); T5.causticify(o.material); } });
    const rb = new THREE.Box3().setFromObject(rock); W.merRockTop = rb.max.y;
    const rock2 = pfAt('rock-outcrop-158ac3', k, -5.2, W.sandH(-5.2, W.merZ - 1.6) - 0.2, W.merZ - 1.6, { s: 1.0 }); rock2.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); T5.causticify(o.material); } });
    const rb2 = new THREE.Box3().setFromObject(rock2); W.manRockTop = rb2.max.y;
    const sign = G.roadSign('right'); sign.position.copy(at(k, -2.2, W.sandH(-2.2, W.merZ + 2.2), W.merZ + 2.2)); sign.rotation.y = Math.PI * 0.85; W.sets[k].add(sign);
    spot(k, '#dff8ff', [1.5, 13, W.merZ + 3], [-1, 0, W.merZ], qn('uk', 1500), { angle: 0.75, dist: 80 });
    point(k, '#ffe6c0', [-1.5, 3.2, W.merZ + 2.5], 18, 8);
    const FISH = ['yellow-tang-base', 'blue-tang-base', 'clownfish-base', 'chromis-base', 'reef-fish-base'];
    W.fish = Array.from({ length: 40 }, (_, i) => { const f = pf(FISH[i % FISH.length], { s: 1.1 + 0.7 * hash(i) }); f.userData = { c: at(k, (hash(i * 3) - 0.5) * 14, 1.2 + 3 * hash(i * 9), -10 + 70 * hash(i * 5)), a0: hash(i) * 6.28, w: (hash(i * 7) > 0.5 ? 1 : -1) * (0.3 + 0.3 * hash(i * 2)), r: 1.5 + 2.5 * hash(i * 4) }; f.traverse((o) => { if (o.isMesh) o.castShadow = false; }); W.sets[k].add(f); return f; });
  }
  W.rays = fx(T5.godRays(10)); W.snow = fx(T5.marineSnow(320)); W.surf = fx(T5.surfaceFromBelow(120)); W.surf.position.copy(L('under', 0, 9.5, 10)); W.bub = fx(T5.bubbles(160));
  W.tailM = prop(G.tail({ len: 1.1, r: 0.16 })); W.tailH = prop(G.tail({ len: 1.15, r: 0.18, col: '#2a6fb8', col2: '#9fd0ff', fin: '#5a9ae8' }));
  W.paper = prop(G.newspaper());
  { const mm = W.m.get(W.mer); W.merSeat = L('under', -3.6, 0, W.merZ).setY(W.merRockTop - mm.hip * 0.55); W.merYaw = 0.9;
    const mh = W.m.get(W.man); W.manSeat = L('under', -5.2, 0, W.merZ - 1.6).setY(W.manRockTop - mh.hip * 0.55); W.manYaw = 0.75; W.merHead = W.merSeat.clone(); }

  // ---- THE BATTLE: a river (south), grass, two armies, tents, banners, the castle; the shield roundabout and the catapult
  { const k = 'battle'; setG(k);
    const h = (x, z) => (z > -8 ? 0 : z > -11 ? -1.8 * smooth(-8, -11, z) : -1.8) + 0.05 * Math.sin(x * 0.4 + z * 0.3);
    field(k, 260, 260, h, 'grass', '#5d8f2e', 220);
    const blades = X.grassField({ w: 60, d: 90, n: 40000, h: 0.3, colA: '#2f5a22', colB: '#7fb24a', seed: 6 }); blades.position.copy(at(k, 0, 0, 30)); W.sets[k].add(blades);
    water(k, { swell: 0.15, near: 40, far: 140, deep: '#155a6a', mid: '#227f8a', shal: '#3fb0a8', hor: '#cfe6f0' }, -1.1);
    { const rg = new THREE.RingGeometry(126 * S, 3000 * S, 96, 1); rg.rotateX(-Math.PI / 2); const outer = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: '#557f2c', roughness: 1 })); outer.position.copy(at(k, 0, -0.04, 0)); outer.receiveShadow = true; W.sets[k].add(outer); }
    for (const [x, z, ry, id] of [[-28, 40, 0.3, 'commander-s-tent-c8b8b5'], [30, 52, -0.3, 'soldiers-tent-4bd5b9'], [-34, 70, 0.8, 'soldiers-tent-4bd5b9'], [36, 90, -0.9, 'commander-s-tent-c8b8b5'], [-24, 110, 0.4, 'soldiers-tent-4bd5b9']]) pfAt(id, k, x, 0, z, { ry });
    for (let i = 0; i < 14; i++) pfAt('faction-banner-pole-39835b', k, (i % 2 ? 1 : -1) * (18 + 6 * hash(i)), 0, 8 + i * 7, { ry: hash(i) * 3 });
    for (let i = 0; i < 22; i++) pfAt('oak-tree-50ee7c', k, -70 + i * 6.5 + 3 * hash(i), 0, 140 + 10 * hash(i + 2), { s: 1.4 + 0.6 * hash(i + 5), ry: hash(i) * 6 });
    pfAt('castle-gatehouse-4ed5c6', k, 0, 0, 160, { s: 2.2 });
    for (const [x, z] of [[-10, 24], [12, 36], [-14, 58]]) pfAt('hay-bale-079e8c', k, x, 0, z, { ry: hash(x) * 3 });
    for (const [x, z] of [[-6, -9.5], [5, -10], [9, -9]]) pfAt('river-reed-cluster-cba87e', k, x, -0.6, z, { s: 1.3 });
    // the roundabout of shields (a ring of kite shields on a grass mound) and the catapult on the first exit (east)
    W.ringR = 7; W.ringC = at(k, 0, 0, 0).add(M(0, 0, 0)); W.ringC = L('battle', 0, 0, 13.5 * (T.ring0 - T.burst) - 9 + W.ringR + 0.5);
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(4.2 * S, 5.0 * S, 0.5 * S, 40), new THREE.MeshStandardMaterial({ color: '#4f7f2a', roughness: 0.95 })); mound.position.copy(W.ringC).add(M(0, 0.25, 0)); W.sets[k].add(mound);
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; const s = pf('kite-shield-343e62', { s: 1.4 }); s.position.copy(W.ringC).add(M(Math.cos(a) * 4.9, 0.0, Math.sin(a) * 4.9)); s.rotation.y = -a + Math.PI / 2; s.rotation.x = -0.25; W.sets[k].add(s); }
    { const bp = pf('faction-banner-pole-39835b', { s: 1.4 }); bp.position.copy(W.ringC).add(M(0, 0.5, 0)); W.sets[k].add(bp); }
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.2 * S, 9.0 * S, 60), new THREE.MeshStandardMaterial({ color: '#7a6248', roughness: 1 })); ring.rotation.x = -Math.PI / 2; ring.position.copy(W.ringC).add(M(0, 0.03, 0)); W.sets[k].add(ring);
    const cat = await X.loadModel('sf776_catapult'); W.catM = X.fitModel(cat, { size: qn('cats', 9.0) }); W.catP = W.ringC.clone().add(M(0, 0, W.ringR + qn('catd', 9))); W.catYaw = qn('catry', 0);
    W.catM.position.copy(W.catP); W.catM.rotation.y = W.catYaw; W.sets[k].add(W.catM); W.catM.updateMatrixWorld(true);
    let arm = null; W.catM.traverse((o) => { if (o.isMesh && /podajnik/.test(o.name)) arm = o; });
    W.cupW = () => W.catP.clone().add(M(0, 1.5, 0)); W.cupPitch = () => 0; W.catArm = () => {};
    if (arm) { const ab = new THREE.Box3().setFromObject(arm); const piv = new THREE.Group();
      const pivW = v3((ab.min.x + ab.max.x) / 2, ab.min.y + (ab.max.y - ab.min.y) * qn('pvy', 0.12), ab.min.z + (ab.max.z - ab.min.z) * qn('pvz', 0.85)); W.sets[k].add(piv); piv.position.copy(pivW); piv.updateMatrixWorld(true);
      const par = arm.parent; par.updateMatrixWorld(true); const amw = arm.matrixWorld.clone(); par.remove(arm); piv.add(arm); arm.matrix.copy(new THREE.Matrix4().copy(piv.matrixWorld).invert().multiply(amw)); arm.matrix.decompose(arm.position, arm.quaternion, arm.scale);
      const cupL = piv.worldToLocal(v3((ab.min.x + ab.max.x) / 2, ab.max.y - (ab.max.y - ab.min.y) * qn('cupy', 0.04), ab.min.z + (ab.max.z - ab.min.z) * qn('cupz', 0.05)));
      W.cupW = () => piv.localToWorld(cupL.clone()); W.catArm = (k2) => { W.armNow = k2; piv.rotation.x = qn('armsw', 1.5) * k2; piv.updateMatrixWorld(true); };
      console.warn('catapult arm box (m)', ab.min.toArray().map((x) => (x / S).toFixed(2)).join(','), ab.max.toArray().map((x) => (x / S).toFixed(2)).join(',')); }
    W.carSeatInCup = qn('seatcup', -0.15) * S;
    point(k, '#fff1d8', [0, 6, 20], 0, 10);
  }
  W.catArm(CF); W.launchP = W.cupW().clone().add(v3(0, W.carSeatInCup, 0)); W.catArm(CK); W.cupPitch = () => 0.6 * (W.armNow ?? CK);
  { const f = (p) => p.clone().sub(L('battle', 0, 0, 0)).divideScalar(S).toArray().map((x) => x.toFixed(1)).join(','); const sw = []; for (let k = -1.4; k <= 1.41; k += 0.2) { W.catArm(k); sw.push(k.toFixed(1) + ':' + f(W.cupW())); } W.catArm(0); console.warn('SWING ' + sw.join(' ')); console.warn('cup0', f(W.cupW()), 'cup1', f(W.launchP), 'cat', f(W.catP), 'ringC', f(W.ringC)); }
  // knights (Sketchfab "knight and horse"): two lines charging across the drive
  { const src = await X.loadModel('sf808_knight'); const kn = []; src.traverse((o) => { if (o.isMesh) kn.push(o.name + ':' + o.geometry.attributes.position.count); }); console.warn('knight meshes', kn.join(' '));
    const paint = (horse, cloth) => { const sc = src.clone(true); sc.traverse((o) => { if (!o.isMesh) return; const g = o.geometry.clone(); g.computeBoundingBox(); const b = g.boundingBox, P = g.attributes.position, n = P.count, col = new Float32Array(n * 3);
        const H = b.max.y - b.min.y, lx = b.max.x - b.min.x > b.max.z - b.min.z, cl = lx ? (b.min.x + b.max.x) / 2 : (b.min.z + b.max.z) / 2, Lh = lx ? b.max.x - b.min.x : b.max.z - b.min.z;
        const cs = { steel: new THREE.Color('#b9c0c8'), horse: new THREE.Color(horse), cloth: new THREE.Color(cloth) };
        for (let i = 0; i < n; i++) { const y = (P.getY(i) - b.min.y) / H, a = Math.abs((lx ? P.getX(i) : P.getZ(i)) - cl) / Lh; const c = y > 0.6 && a < 0.2 ? cs.steel : y > 0.4 && y < 0.62 && a < 0.3 ? cs.cloth : cs.horse; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.geometry = g; o.material = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.45 }); }); return X.fitModel(sc, { size: qn('kns', 2.7) }); };
    const armies = [paint('#5b3a22', '#b3242a'), paint('#d9d4cc', '#1f4fb3')]; W.kRy = qn('kry', 0);
    W.knights = [];
    // rows across the drive, each crossing the car's line a beat before or after the car (near misses), the two armies alternating
    const carZ = (t) => -9 + 13.5 * (t - T.burst);
    for (let i = 0; i < 11; i++) { const tc = T.why + 0.35 + i * (T.l8 - 0.3 - T.why - 0.35) / 10, z = carZ(tc), dir = i % 2 ? 1 : -1;
      for (let j = 0; j < 3; j++) { const kn = armies[(i + (dir > 0 ? 1 : 0)) % 2].clone(true); const v = 8 + 2 * hash(i * 4 + j), off = (j === 0 ? (i % 3 === 1 ? -0.3 : 0.32) : (j === 1 ? 0.75 : -0.7)) + 0.08 * hash(i + j);
        kn.userData = { dir, z: z + (j - 1) * 2.2 + 0.4 * hash(i * 9 + j), v, x0: 0, t0: tc + off, ph: hash(i * 3 + j) * 6 }; W.sets.battle.add(kn); W.knights.push(kn); } }
    // the far lines: two armies charging at each other on the flanks (scale)
    for (let i = 0; i < 24; i++) { const dir = i % 2 ? 1 : -1, kn = armies[i % 2].clone(true); kn.userData = { dir, z: carZ(T.why) + 6 + i * 2.4, v: 7 + 2 * hash(i), x0: 0, t0: T.why + 1.6 + 0.8 * hash(i * 5) + 2.0 * (i % 4) / 4 + (dir > 0 ? -1 : 1) * 0, far: dir * (16 + 4 * hash(i)), ph: hash(i) * 6 }; W.sets.battle.add(kn); W.knights.push(kn); }
  }
  W.flyArrows = Array.from({ length: 14 }, (_, i) => { const a = G.arrowStick(0.8); a.userData = { t0: T.why + 0.15 + i * 0.22, a: L('battle', (i % 2 ? -1 : 1) * 30, 1.5, 20 + 30 * hash(i)), b: L('battle', (hash(i + 4) - 0.5) * 8, 0, 13.5 * (T.why + 1.55 + i * 0.22 - T.burst) - 9 + 2 * hash(i)) }; W.sets.battle.add(a); return a; });
  W.stuck = [[0.2, 0.3, T.why + 0.9, 0.5, 0.3], [-0.35, -0.4, T.why + 1.4, 0.7, -0.4], [0.05, -0.9, T.l7 - 0.1, 0.4, 0.2]].map(([x, z, tt, rx, rz]) => { const a = prop(G.arrowStick(0.75)); a.userData = { l: [x, (W.roofY || 1.45) - 0.03, z], t: tt, rx, rz }; return a; });
  { const src = await X.loadModel('sf775_lance'); src.traverse((o) => { if (o.isMesh && (/Lance_HP|pCylinder1|pCylinder2/.test(o.name))) o.visible = false; }); const f = X.fitModel(src, { size: 3.6, axis: 'y' });
    const inner = new THREE.Group(); inner.add(f); inner.updateMatrixWorld(true); let bb = new THREE.Box3().setFromObject(inner), sz = bb.getSize(v3());
    inner.scale.setScalar(3.4 * S / Math.max(sz.x, sz.y, sz.z)); if (sz.y >= sz.x && sz.y >= sz.z) inner.rotation.z = Math.PI / 2; else if (sz.z >= sz.x) inner.rotation.y = Math.PI / 2;
    const g = new THREE.Group(); g.add(inner); g.updateMatrixWorld(true); bb = new THREE.Box3().setFromObject(g); const c = bb.getCenter(v3()); inner.position.sub(c);
    console.warn('lance size m', new THREE.Box3().setFromObject(g).getSize(v3()).divideScalar(S).toArray().map((x) => x.toFixed(2)).join('x')); W.lance = prop(g); }
  W.clods = fx(T5.debris(50, K.createDebrisChunkGeometry(), [new THREE.MeshStandardMaterial({ color: '#4a7a2c', roughness: 1 }), new THREE.MeshStandardMaterial({ color: '#5a3f2a', roughness: 1 })]));
  W.dust = fx(T5.splash(90, '#cbb894'));

  // ---- THE SKY: clouds above and below, the sun
  { const k = 'sky'; setG(k);
    const low = G.cloudBank(70, 160, 2); low.position.copy(at(k, 0, -30, 0)); W.sets[k].add(low);
    const mid = G.cloudBank(26, 90, 5); mid.position.copy(at(k, 0, -9, 70)); W.sets[k].add(mid);
    const far = G.cloudBank(30, 200, 9); far.position.copy(at(k, 0, -10, -120)); W.sets[k].add(far);
  }

  // ---- THE MOON: regolith, stars, the Earth behind; the cow in her helmet
  { const k = 'moon'; setG(k);
    const g = T5.moonGround(90, 5); g.position.copy(at(k)); W.sets[k].add(g);
    const st = T5.starfield(2600, 2500); st.position.copy(at(k)); W.sets[k].add(st);
    const earth = X.fitModel(await X.loadModel('sf775_earth'), { size: qn('earths', 22) }); earth.position.copy(at(k, qn('eax', -10), qn('eay', 22), qn('eaz', -80))); earth.rotation.y = 2.2; earth.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); W.sets[k].add(earth);
    W.earth2 = earth;
    point(k, '#cfe0ff', [2, 4, 2], 8, 14);
  }
  W.mdust = fx(T5.moonDust(120));
  W.cowZ = -8 + 5 * (T.uturn - 0.7 - T.touch) - 0.6 * (T.uturn - 0.7 - T.touch) ** 2 - 7.2; W.cowYaw = Math.PI / 2 + 0.3;
  { const src = await X.loadModel('sf808_cow'); src.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => m.color?.multiplyScalar(0.85)); }); const fit = X.fitModel(src, { size: qn('cows', 1.5) }); fit.rotation.y = qn('cowry', 0); const g = new THREE.Group(); g.add(fit); W.cow = prop(g);
    g.updateMatrixWorld(true); const pts = []; const p = v3(); fit.traverse((o) => { if (!o.isMesh) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 4000)); for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); pts.push(p.clone().applyMatrix4(o.matrixWorld)); } });
    const H = Math.max(...pts.map((q) => q.y)); const top = pts.filter((q) => q.y > 0.6 * H); const bx = new THREE.Box3().setFromPoints(pts); const cz = (bx.min.z + bx.max.z) / 2, cx = (bx.min.x + bx.max.x) / 2;
    // the head: the high points furthest from the middle along the long axis
    const longX = bx.max.x - bx.min.x > bx.max.z - bx.min.z; const far = top.reduce((a, b) => ((longX ? Math.abs(b.x - cx) : Math.abs(b.z - cz)) > (longX ? Math.abs(a.x - cx) : Math.abs(a.z - cz)) ? b : a));
    const hp = top.filter((q) => q.distanceTo(far) < 0.35 * S); const head = hp.reduce((a, b) => a.add(b), v3()).divideScalar(hp.length);
    W.cowHeadL = head.clone(); const hr = Math.max(0.3 * S, ...hp.map((q) => q.distanceTo(head)));
    const hm = X.fitModel(await X.loadModel('sf_astro_helmet'), { size: hr * 2.6 / S, axis: 'x' }); hm.position.copy(head).add(v3(0, -hr * 1.1, 0)); hm.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => { m.color?.multiplyScalar(0.55); if (m.emissive) m.emissive.multiplyScalar(0.3); }); }); g.add(hm);
    console.warn('cow H', (H / S).toFixed(2), 'head', head.toArray().map((x) => (x / S).toFixed(2)).join(','), 'r', (hr / S).toFixed(2)); }
  W.cowHead = v3();

  // ---- HOME: his mother's house front (built: brick, the open door, the hall with the 1994 calendar), the drive and the mat
  { const k = 'home'; setG(k);
    const gr = T7.groundPlane('grass', '#5f9a38', 120, 120); gr.position.copy(at(k, 0, 0, 0)); W.sets[k].add(gr);
    const drive = T7.groundPlane('concrete', '#b9b3a6', 5, 16); drive.position.copy(at(k, 0, 0.02, 4)); W.sets[k].add(drive);
    const street = T7.groundPlane('asphalt', '#3a3d42', 120, 8); street.position.copy(at(k, 0, 0.02, 16)); W.sets[k].add(street);
    W.doorZ = -4; W.matZ = W.doorZ + 3.4;
    const mat = G.welcomeMat(); mat.scale.set(1.9, 1, 3.2); mat.position.copy(at(k, 0, 0.02, W.matZ)); W.sets[k].add(mat);
    // the house front: a brick wall with a doorway, a white frame, the door open inward; the hall behind
    const brick = T7.canvasTex(512, 512, (c, w) => { c.fillStyle = '#c9c0b4'; c.fillRect(0, 0, w, w); for (let y = 0; y < 16; y++) for (let x = -1; x < 9; x++) { const v = 0.85 + 0.25 * hash(x * 13 + y * 7); c.fillStyle = `rgb(${Math.round(176 * v)},${Math.round(84 * v)},${Math.round(62 * v)})`; c.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28); } });
    brick.wrapS = brick.wrapT = THREE.RepeatWrapping; brick.repeat.set(6, 4);
    const sh = new THREE.Shape(); sh.moveTo(-7, 0); sh.lineTo(7, 0); sh.lineTo(7, 5.6); sh.lineTo(-7, 5.6); sh.closePath();
    const hole = new THREE.Path(); hole.moveTo(-0.55, 0.02); hole.lineTo(0.55, 0.02); hole.lineTo(0.55, 2.15); hole.lineTo(-0.55, 2.15); hole.closePath(); sh.holes.push(hole);
    for (const [x, y] of [[-3.6, 1.0], [3.6, 1.0], [-3.6, 3.4], [3.6, 3.4], [0, 3.4]]) { const wh = new THREE.Path(); wh.moveTo(x - 0.8, y); wh.lineTo(x + 0.8, y); wh.lineTo(x + 0.8, y + 1.3); wh.lineTo(x - 0.8, y + 1.3); wh.closePath(); sh.holes.push(wh); }
    const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false }); const wuv = wg.attributes.uv; for (let i = 0; i < wuv.count; i++) wuv.setXY(i, wuv.getX(i) / 2.2, wuv.getY(i) / 2.2); wg.scale(S, S, S);
    const wall = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ map: brick, roughness: 0.9 })); wall.position.copy(at(k, 0, 0, W.doorZ - 0.25)); wall.castShadow = wall.receiveShadow = true; W.sets[k].add(wall);
    const white = new THREE.MeshStandardMaterial({ color: '#cfc8ba', roughness: 0.7 });
    for (const [w, h, x, y] of [[0.12, 2.25, -0.61, 1.1], [0.12, 2.25, 0.61, 1.1], [1.34, 0.12, 0, 2.2]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, 0.32 * S), white); m.position.copy(at(k, x, y, W.doorZ - 0.1)); m.castShadow = true; W.sets[k].add(m); }
    for (const [x, y] of [[-3.6, 1.0], [3.6, 1.0], [-3.6, 3.4], [3.6, 3.4], [0, 3.4]]) { const gl = new THREE.Mesh(new THREE.PlaneGeometry(1.6 * S, 1.3 * S), new THREE.MeshStandardMaterial({ color: '#2a3a4a', roughness: 0.1, metalness: 0.4, emissive: '#ffcf8a', emissiveIntensity: 0.08 })); gl.position.copy(at(k, x, y + 0.65, W.doorZ - 0.15)); W.sets[k].add(gl);
      const fr = new THREE.Mesh(new THREE.BoxGeometry(1.75 * S, 0.1 * S, 0.3 * S), white); fr.position.copy(at(k, x, y - 0.03, W.doorZ - 0.05)); W.sets[k].add(fr); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(14.8 * S, 0.3 * S, 1.2 * S), new THREE.MeshStandardMaterial({ color: '#4a3a34', roughness: 0.8 })); roof.position.copy(at(k, 0, 5.7, W.doorZ + 0.2)); W.sets[k].add(roof);
    const roofS = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 4.2 * S, 3 * S, 4, 1), new THREE.MeshStandardMaterial({ color: '#5a3f38', roughness: 0.85 })); roofS.rotation.y = Math.PI / 4; roofS.scale.set(1.75, 1, 0.55); roofS.position.copy(at(k, 0, 7.3, W.doorZ - 2.6)); W.sets[k].add(roofS);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.06 * S, 2.1 * S, 0.06 * S), new THREE.MeshStandardMaterial({ color: '#2f5d8a', roughness: 0.5 })); door.geometry.translate(0.53 * S, 0, 0); door.position.copy(at(k, -0.53, 1.07, W.doorZ - 0.15)); door.rotation.y = -1.6; W.sets[k].add(door);
    // the hall: walls, floor, the calendar on the back wall, a coat peg, a lamp
    const wp = T7.canvasTex(256, 256, (c, w) => { c.fillStyle = '#e8d9b8'; c.fillRect(0, 0, w, w); c.fillStyle = 'rgba(160,110,80,0.35)'; for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 8, w); }); wp.wrapS = wp.wrapT = THREE.RepeatWrapping; wp.repeat.set(3, 2);
    const hm = new THREE.MeshStandardMaterial({ map: wp, roughness: 0.9, side: THREE.DoubleSide });
    const hw = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), hm); m.position.copy(at(k, x, y, z)); m.rotation.y = ry; m.receiveShadow = true; W.sets[k].add(m); };
    hw(2.4, 2.6, 0, 1.3, W.doorZ - 3.2, 0); hw(3.0, 2.6, -1.2, 1.3, W.doorZ - 1.7, Math.PI / 2); hw(3.0, 2.6, 1.2, 1.3, W.doorZ - 1.7, -Math.PI / 2);
    const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4 * S, 3.0 * S), new THREE.MeshStandardMaterial({ color: '#7a5434', roughness: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.position.copy(at(k, 0, 0.01, W.doorZ - 1.7)); W.sets[k].add(fl);
    const cal = G.calendar1994(); cal.scale.setScalar(1.25); cal.position.copy(at(k, -0.35, 1.55, W.doorZ - 3.18)); W.sets[k].add(cal);
    for (const [x, y, z, ry, s] of [[-0.9, 2.3, W.doorZ - 3.15, 0, 0.5], [0.9, 2.35, W.doorZ - 0.5, -Math.PI / 2 + 0.3, 0.4], [-1.15, 0.4, W.doorZ - 2.9, 0.6, 0.45]]) { const w = G.cobweb(s); w.position.copy(at(k, x, y, z)); w.rotation.y = ry; W.sets[k].add(w); }
    point(k, '#ffd9a0', [0, 2.3, W.doorZ - 1.6], qn('hall', 16), 6);
    for (const [x, ry] of [[-14, Math.PI], [15, Math.PI]]) pfAt('two-story-house-40f6dc', k, x, 0, -9, { ry: 0 });
    for (const [x, z] of [[-4.5, -3], [4.5, -3]]) pfAt('flower-bed-708e73', k, x, 0, z, { ry: 0 });
    for (const [x, z] of [[-8, 6], [8, 6], [-20, 12], [20, 12]]) pfAt('street-tree-0d33f3', k, x, 0, z, { ry: hash(x) * 6 });
    pfAt('mailbox-8e36e8', k, 3.4, 0, 11); pfAt('potted-shrub-43bd21', k, 1.0, 0, W.doorZ + 0.4); pfAt('potted-shrub-43bd21', k, -1.0, 0, W.doorZ + 0.4);
    spot(k, '#fff0dc', [3, 4.5, W.doorZ + 5], [0, 1.2, W.doorZ], 900, { angle: 0.5, dist: 30 });
  }
  W.cass = prop(G.casserole());
  W.mumP = L('home', 0, 0.02, W.doorZ + 0.35); W.mumHead = v3();
  W.flames = prop(G.flameShell()); W.smoke = fx(T5.splash(70, '#5a5450'));
  // ---- the finish
  ctx.sky.visible = true;
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  // the vfxkit smokePuff atlas shows as a hard-edged square in T5.splash's mist sprites: give every sprite the soft round puff
  for (const g of [W.wsplash, W.wsplash2, W.dust, W.smoke]) { const soft = g.children[1]?.material?.map; if (soft) g.children.forEach((sp) => { if (sp.isSprite) { sp.material.map = soft; sp.material.needsUpdate = true; } }); }
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.42, minEx: 0.78, maxEx: 1.3, local: 0.2 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.afx = installActionFX(ctx);
  W.shots = shots();
  // the fish swim per frame (in the sets loop): a hook into the under pose
  const pu = poseUnder; W.fishT = (t) => { W.fish.forEach((f) => { const d = f.userData, a = d.a0 + t * d.w; f.position.copy(d.c).add(M(Math.cos(a) * d.r, 0.3 * Math.sin(t + d.a0), Math.sin(a) * d.r)); f.rotation.y = a + (d.w > 0 ? 0 : Math.PI); }); }; void pu;
  window.__ep808 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, (t) => { W.fishT(t); return renderAt(t); }, 1.0, T);
}
