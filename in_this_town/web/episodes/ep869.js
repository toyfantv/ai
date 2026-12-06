// ep869 INV-060 "The High School Science Fair" (video-farm stories/oddtilt-originals/INV-060_high_school_science_fair.md: the user's
// school hook shorts, 2026-12-06), ~27.5 s, 9:16, narrated by Brady J (tools/ep869/narr.py).
// The gym science fair: the rich kid (the rich trend boy) stands by his glowing desktop fusion reactor with a gold plastic trophy
// already on his table; Apollo the judge pins a 1st-place rosette on his board; his dad (Gojo in a NASA cap and badge) gives a
// thumbs-up. You (the street trend boy) sit behind a sad baking-soda volcano. The reactor winds up and misfires: a bolt (impact
// frame) blasts you along the gym, through the bleachers (Bob, Rosie, Kiki, Punchy watching; Luffy and Yuji at their booths) and
// out through the wall; you drop out of the sky into an Icelandic volcano's lava lake; a lava geyser throws you out of the
// crater; you skip belly-first down the deck of a red Russian icebreaker (Buck and Tybalt the sailors gape) and shout, on one
// knee. On the foredeck a catapult holds a glacier chunk: you yank the rope; the chunk flies over the clouds, bursts through the
// gym roof, flattens the rich kid's booth (impact frame) and the reactor explodes (impact frame, fireball). The plastic trophy
// drops out of the sky into your hands on the deck.
// Sets in metres (S = 3.4 units a metre); only the shot's set is shown. Props in engine/science869.js.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=gym|volcano|ship|sky
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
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
import * as X from '../engine/unh770.js';
import * as SF from '../engine/science869.js';

const { S, M, hash } = T7;
const { DECK } = SF;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep869';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const AV = { you: 'farm_trend_street_boy', rich: 'farm_trend_rich_boy', dad: 'farm_gojo', luffy: 'farm_luffy', yuji: 'farm_yuji' };
const LSC = 1.1;
const VILL = ['apollo', 'bob', 'rosie', 'kiki', 'punchy', 'buck', 'tybalt'];

// ---- light per set: the warm recipe (ep850 flag, itt-renderer 27b1bbb): a ~3200-3500 K amber key, a cool dim fill, cream whites,
// vivid and clear (no Ponlai, no haze, no bloom); the outdoor day sets stay bright daylight
const WK = '#ffd29e', WF = '#c6d6ff';
const BASE = { ...DAY, ...P({ top: '#3a78cc', horizon: '#ffc890', haze: '#d6e8f2', sunColor: '#ffcf94', hemiSky: '#c4d2ec', hemiGround: '#5a4030' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const GYME = { ...BASE, ...P({ hemiSky: '#c4d2ec', hemiGround: '#6a5040', sunColor: WK }), sunDir: v3(0.45, 0.8, 0.4), sunI: qn('gsun', 0.8), hemiI: 0.44, amb: 0.05, envI: 0.4, bounce: 0.3, exposure: qn('gx', 0.84) };
const VOLE = { ...BASE, ...P({ top: '#3a7ed0', horizon: '#ffd2a4', haze: '#d8e2ea', sunColor: '#ffd8a8', hemiSky: '#c8d6ee', hemiGround: '#5a4a44' }), sunDir: v3(0.6, 0.5, 0.55), sunI: qn('vsun', 2.4), hemiI: 0.46, amb: 0.05, envI: 0.4, bounce: 0.25, exposure: qn('vx', 1.02) };
const SHIPE = { ...BASE, ...P({ top: '#3a80d8', horizon: '#ffdcb4', haze: '#d8e4ee', sunColor: '#ffdcb0', hemiSky: '#d0dcf0', hemiGround: '#9aa4b0' }), sunDir: v3(0.55, 0.5, 0.65), sunI: qn('ssun', 2.3), hemiI: 0.42, amb: 0.04, envI: 0.38, bounce: 0.22, exposure: qn('sx', 0.86) };
const SKYE = { ...BASE, ...P({ top: '#2f74d4', horizon: '#ffe0bc', haze: '#d8e6f2', sunColor: '#ffdcb0', hemiSky: '#d0dcf0', hemiGround: '#c0c8d2' }), sunDir: v3(0.5, 0.55, 0.6), sunI: qn('ksun', 2.2), hemiI: 0.5, amb: 0.05, envI: 0.4, bounce: 0.2, exposure: qn('kx', 0.8) };
const ENVS = { gym: GYME, volcano: VOLE, ship: SHIPE, sky: SKYE };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- the sets (metres)
const ORG = { gym: [0, 0], volcano: [600, 0], ship: [1200, 0], sky: [1800, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lg = (x, y, z) => L('gym', x, y, z), Lv = (x, y, z) => L('volcano', x, y, z), Ls = (x, y, z) => L('ship', x, y, z), Lk = (x, y, z) => L('sky', x, y, z);
const BOOTH = { x: 1.2, z: -1.8 };      // the rich kid's table (along x, top 0.76)
const YOU = { x: -2.6, z: -0.55 };      // you, behind your table at (-2.6, 0.2)
const BLEACH_X = -8.3;                  // the bleachers' front edge (they climb toward the wall at x = -12)
const VLAKE = 16.28;                    // the lava lake's height in the crater
const CAT = { x: -2.6, z: 12 };         // the catapult on the foredeck (throws toward the bow, +z)
const CHUNK_H = 1.6;

// ---- helpers (ep852's)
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
const headTop = (c) => { c.head.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(c.head); return v3((hb.min.x + hb.max.x) / 2, hb.max.y, (hb.min.z + hb.max.z) / 2); };
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    rig: inLine(0, 'rig'), first: inLine(0, 'first'), dad: inLine(0, 'dad'), nasa: inLine(0, 'nasa'),
    fusion: inLine(1, 'fusion'), misfires: inLine(1, 'misfires'), blasts: inLine(1, 'blasts'), bleachers: inLine(1, 'bleachers'), straight: inLine(1, 'straight'), active: inLine(1, 'active'), iceland: inLine(1, 'iceland'),
    geyser: inLine(2, 'geyser'), launches: inLine(2, 'launches'), crater: inLine(2, 'crater'), skipping: inLine(2, 'skipping'), ribs: inLine(2, 'ribs'), deck: inLine(2, 'deck'), russian: inLine(2, 'russian'), icebreaker: inLine(2, 'icebreaker'),
    fck: inLine(3, 'f*cking'), trophyW: inLine(3, 'trophy'),
    catapult: inLine(4, 'catapult'), glacier: inLine(4, 'glacier'), gym: inLine(4, 'gymnasium'), crushing: inLine(4, 'crushing'), exploding: inLine(4, 'exploding'), reactor: inLine(4, 'reactor'),
  });
  T.pin = T.rig + 0.12;                   // the judge pins the rosette on his board
  T.charge = T.fusion - 0.1;              // the reactor winds up
  T.blast = T.blasts + 0.02;              // the bolt hits you
  T.wall = T.straight - 0.06;             // through the gym wall (the cut)
  T.splash = T.iceland + 0.05;            // into the lava lake
  T.erupt = T.geyser - 0.12;              // the geyser column
  T.pop = T.launches + 0.05;              // you come out of the crater on top of it
  T.d0 = T.skipping + 0.02; T.d1 = T.ribs + 0.12; T.d2 = T.deck + 0.12; T.d3 = T.russian + 0.1;   // the deck skips
  T.restD = T.icebreaker + 0.15;          // at rest on the deck
  T.yank = T.catapult + 0.14;             // the rope pulled
  T.rel = T.yank + 0.32;                  // the chunk leaves the cup
  T.roofHit = T.gym + 0.28;               // the roof bursts
  T.land = T.crushing + 0.06;             // the booth crushed
  T.boom = T.exploding + 0.12;            // the reactor explodes
  T.catchT = T.end - 1.15;                // the end: the trophy lands in your hands on the deck
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  const g = Lg, v = Lv, s = Ls;
  add('fair', () => 0, 'gym', (u) => ({ pos: g(qn('f1x', 0.6) + 0.25 * u, qn('f1y', 1.55), qn('f1z', 3.9) - 0.35 * u), look: g(qn('f1lx', 1.25), qn('f1ly', 1.15), qn('f1lz', -1.9)), fov: qn('f1f', 64) }), poseGym);
  add('dad', () => T.dad - 0.08, 'gym', (u) => ({ pos: g(qn('d1x', 3.3) - 0.2 * u, qn('d1y', 1.7), qn('d1z', 1.2)), look: g(qn('d1lx', 2.7), qn('d1ly', 1.45), qn('d1lz', -2.2)), fov: qn('d1f', 62) }), poseGym);
  add('misfire', () => T.l1 - 0.04, 'gym', (u, t) => { const k = smooth(T.blast - 0.62, T.blast - 0.12, t); return { pos: g(qn('m1x', 3.7) - 0.4 * u, qn('m1y', 1.7), qn('m1z', 1.7)), look: lp3(g(BOOTH.x + 0.6, 1.25, BOOTH.z), g(YOU.x + 0.2, 1.1, YOU.z), easeInOut(k)), fov: qn('m1f', 64) }; }, poseGym);
  add('fly', () => T.blast + 0.42, 'gym', (u, t) => { const p = W.blastAt(t).p; const cp = p.clone().add(M(qn('flx', 2.4), qn('fly', 0.5), qn('flz', 4.4))); cp.x = Math.max(cp.x, Lg(-6.9, 0, 0).x); return { pos: cp, look: p.clone().add(M(-0.9, 0.1, 0)), fov: qn('flf', 66) }; }, poseGym);
  add('drop', () => T.wall, 'volcano', (u, t) => { const p = dropAt(Math.min(t, T.splash)).p; return { pos: v(qn('v1x', 7.5), qn('v1y', 29) - 2 * u, qn('v1z', 11)), look: lp3(p, v(0, VLAKE, 0), qn('v1k', 0.45)), fov: qn('v1f', 66) }; }, poseVolcano);
  add('geyser', () => T.l2 - 0.04, 'volcano', (u, t) => { const p = W.geyserAt(t).p; return { pos: v(qn('g1x', 13), qn('g1y', 17.5), qn('g1z', 19)), look: lp3(v(0, 23, 0), p.clone().add(M(0, 0.5, 0)), 0.75 * smooth(T.pop - 0.1, T.pop + 0.5, t)), fov: qn('g1f', 70) }; }, poseVolcano);
  add('skip', () => T.d0 - 0.25, 'ship', (u, t) => { const p = W.skipAt(t).p; return { pos: s(qn('s1x', 4.6), DECK + qn('s1y', 2.9), qn('s1z', -9.8)), look: lp3(p, W.restD.clone().add(M(0, 0.5, 0)), qn('s1k', 0.25)), fov: qn('s1f', 62) }; }, poseShip);
  add('angry', () => T.l3 - 0.04, 'ship', (u) => { const r = W.restD; return { pos: r.clone().add(M(qn('agx', 1.1) - 0.15 * u, qn('agy', 1.3), qn('agz', 2.9) - 0.2 * u)), look: r.clone().add(M(0, 0.85, 0)), fov: qn('agf', 62) }; }, poseShip);
  add('catapult', () => T.l4 - 0.05, 'ship', (u, t) => { const k = smooth(T.rel - 0.05, T.rel + 0.6, t); return { pos: s(CAT.x + qn('c1x', 5.2), DECK + qn('c1y', 1.5), CAT.z + qn('c1z', -1.6)), look: lp3(s(CAT.x + 0.7, DECK + 1.5, CAT.z - 0.6), W.chunkFly(T.rel + 0.5), easeInOut(k)), fov: qn('c1f', 70) }; }, poseShip);
  add('sky', () => T.glacier + 0.06, 'sky', (u, t) => { const p = W.skyAt(t); return { pos: p.clone().add(M(qn('k1x', -3.0), qn('k1y', -1.0), qn('k1z', 5.5))), look: p.clone(), fov: qn('k1f', 62) }; }, poseSky);
  add('crush', () => T.gym - 0.05, 'gym', (u, t) => { const sh = Math.max(0, t - T.boom); return { pos: g(qn('x1x', 0.6), qn('x1y', 1.7), qn('x1z', 8.2) + 0.3 * sh), look: g(qn('x1lx', 1.4), qn('x1ly', 3.4) - 1.0 * smooth(T.land - 0.3, T.land + 0.2, t), qn('x1lz', -1.6)), fov: qn('x1f', 74) }; }, poseGym);
  add('catch', () => T.catchT, 'ship', (u) => { const r = W.restD; return { pos: r.clone().add(M(qn('chx', -1.0) + 0.1 * u, qn('chy', 1.25), qn('chz', 2.7) - 0.25 * u)), look: r.clone().add(M(0, 1.0, 0)), fov: qn('chf', 62) }; }, poseShip);
  Sx.sort((x, y) => x.t0() - y.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- motion (pure in t)
// the blast: from your booth along -x, through the bleachers and the wall (a slight rise, a spin)
function blastAt(t) {
  const a = clamp((t - T.blast) / (T.wall + 0.1 - T.blast), 0, 1.2), p0 = Lg(YOU.x, 1.05, YOU.z), p1 = Lg(-12.6, 1.7, YOU.z - 0.4);
  const p = lp3(p0, p1, a); p.y += Math.sin(Math.PI * clamp(a)) * 0.5 * S;
  return { p, rot: v3(0.3 + 2 * a, -Math.PI / 2 + 0.2 * Math.sin(t * 7), 6 * a) };
}
// the volcano: you drop out of the sky into the lava lake; the geyser throws you up and off to the east
function dropAt(t) { const a = clamp((t - T.wall) / (T.splash - T.wall)); const p = Lv(-6 * (1 - a), lerp(48, VLAKE - 0.2, a * a), -3 * (1 - a)); return { p, rot: v3(3 * a + 0.5, 1.3, 5 * a) }; }
function geyserAt(t) { const a = Math.max(0, t - T.pop); return { p: Lv(1.5 * a + 2.2 * a * a, VLAKE + 1.0 + 26 * a - 4 * a * a, 0.6 * a), rot: v3(6 * a, 0.5 + a, 4 * a) }; }
// the deck skips: belly-first hops aft along the deck (bow +z), then a slide to rest
function skipAt(t) {
  const K = W.hops, n = K.length;
  if (t <= K[0].t) { const a = K[0].t - t; return { p: K[0].p.clone().add(M(-3 * a, 9 * a, 12 * a)), pitch: 1.4, yaw: Math.PI, i: -1 }; }
  for (let i = 0; i < n - 1; i++) { const A = K[i], Bk = K[i + 1]; if (t > Bk.t) continue;
    const u = (t - A.t) / (Bk.t - A.t), p = lp3(A.p, Bk.p, u); p.y += Bk.arc * 4 * u * (1 - u);
    return { p, yaw: Math.PI + 0.15 * Math.sin(u * 3), pitch: lerp(A.pitch, Bk.pitch, u), i, u }; }
  const L1 = K[n - 1], a = t - L1.t, sl = clamp(a / 0.45), p = L1.p.clone().add(L1.slide.clone().multiplyScalar(1 - (1 - sl) ** 2));
  return { p, yaw: Math.PI, pitch: L1.pitch, i: n - 1, rest: a > 0.45 };
}
// the glacier chunk: in the catapult's cup, thrown, then over the clouds, then down through the gym roof onto the booth
function chunkFly(t) { const r = Math.max(0, t - T.rel); return W.cupRel.clone().add(M(0.4 * r, 15 * r - 2.5 * r * r, 22 * r)); }
function skyAt(t) { const a = t - T.glacier; return Lk(0, 30 + 2 * a, -40 + 60 * a); }
function chunkGym(t) { const rest = 0.76 * 0.28 + CHUNK_H * 0.42; if (t < T.roofHit) { const a = clamp((t - (T.roofHit - 0.25)) / 0.25); return Lg(BOOTH.x + 0.1, lerp(15.5, 9.0, a), BOOTH.z - 0.1); } const a = clamp((t - T.roofHit) / (T.land - T.roofHit)); return Lg(BOOTH.x + 0.1, lerp(9.0, rest, a * (0.45 + 0.55 * a)), BOOTH.z - 0.1); }

// ---------------------------------------------------------------- the poses
function holdTrophy(c, side, tr, k = 1) { const h = handOf(c, side); tr.visible = true; tr.position.copy(h).add(v3(0, -0.06 * S, 0)); tr.rotation.set(0, c.root.rotation.y, 0); void k; }
function poseGym(t) {
  const sh = W.shName, c = W.you, r = W.rich, d = W.dadC, R = W.rightSide, Lf = W.leftSide;
  const crushed = t >= T.land, boomed = t >= T.boom;
  // the booth: the reactor's glow; crushed and blown up at the end
  W.reactor.visible = !boomed; W.reactor.glow(t < T.l1 ? 0.15 : smooth(T.charge, T.blast, t) * (t < T.blast + 0.6 ? 1 : 0.4), t);
  W.reactor.position.copy(Lg(BOOTH.x + 0.45, 0.76, BOOTH.z)); W.reactor.scale.setScalar(1); if (crushed) W.reactor.scale.y = 0.25;
  W.btable.scale.set(1, crushed ? 0.28 : 1, 1); W.board.scale.set(1, crushed ? 0.12 : 1, 1); W.board.visible = !boomed; W.btable.visible = !boomed; W.wreck.visible = boomed;
  W.roofTiles.forEach((o) => { o.visible = t < T.roofHit; });
  W.rose.visible = t >= T.pin && !crushed; W.rose.position.copy(Lg(BOOTH.x - 0.05, 0.76 + 0.72, BOOTH.z - 0.255 + 0.03));
  // the chunk falling in, then lying on the wreck until it blows
  W.chunk.visible = sh === 'crush' && t > T.roofHit - 0.25 && !boomed; if (W.chunk.visible) { W.chunk.position.copy(chunkGym(t)); W.chunk.rotation.set(0.3, t < T.land ? t * 3 : T.land * 3, 0.2); }
  // the trophy: on his table, raised on "dad", then flies off in the blast
  const tr = W.trophy; tr.visible = true;
  // the rich kid: beside his table, smug; hoists the trophy; ducks the bolt; knocked flat by the chunk, blown back by the boom
  const rp = Lg(BOOTH.x + 1.35, 0, BOOTH.z + 0.25);
  if (!crushed) { stand(r, rp, -0.35); face(r, t < T.rig ? 'smug' : t < T.l1 ? 'grin' : t < T.blast ? 'focused' : 'shocked', t, 0.6);
    lookAtP(r, sh === 'dad' ? d.head.getWorldPosition(v3()) : t > T.l1 ? Lg(YOU.x, 1.4, YOU.z) : Lg(0.6, 1.5, 3.9), 0.8);
    if (t > T.dad - 0.2 && t < T.l1 + 0.3) { const up = smooth(T.dad - 0.2, T.dad + 0.15, t); reach(r, R, L2W(r, 0.3 * W.sd(R), lerp(1.05, 1.95, up), 0.3), v3(0.5 * W.sd(R), -1, 0)); holdTrophy(r, R, tr); }
    else if (t >= T.l1 + 0.3) { reach(r, R, Lg(BOOTH.x + 0.75, 0.95, BOOTH.z + 0.1), v3(0.5 * W.sd(R), -1, 0)); tr.position.copy(Lg(BOOTH.x - 0.55, 0.76, BOOTH.z + 0.05)); tr.rotation.set(0, 0.3, 0); }   // his hand on the reactor's switch
    else { tr.position.copy(Lg(BOOTH.x - 0.55, 0.76, BOOTH.z + 0.05)); tr.rotation.set(0, 0.3, 0); }
  } else { const a = t - T.land, b = Math.max(0, t - T.boom); const cen = rp.clone().add(M(0.6 * (1 - Math.exp(-a * 6)) + 3.0 * (1 - Math.exp(-b * 3)), 0.32 + Math.max(0, 1.6 * b - 3 * b * b), 0.4 * a + 1.2 * (1 - Math.exp(-b * 3))));
    ragPose(r, cen, Math.PI / 2 * smooth(0, 0.25, a) + 3 * b, -0.6 + 2 * b, 0, t, a < 0.3 || (b > 0 && b < 0.7) ? 1 : 0.2); face(r, 'scream', t, 0.4, { noBlink: true }); W.soot(r, boomed);
    if (!boomed) { tr.position.copy(Lg(BOOTH.x - 0.95, 0.03, BOOTH.z + 0.8)); tr.rotation.set(Math.PI / 2, 0.3, 0); } else { const tb = trophyBlown(t); tr.position.copy(tb.p); tr.rotation.set(tb.r.x, tb.r.y, tb.r.z); } }
  // the dad: Gojo in a NASA cap and badge, thumbs-up on "dad"
  { const dp = Lg(BOOTH.x + 2.1, 0, BOOTH.z - 0.5); if (!boomed) { stand(d, dp, -0.55); const th = smooth(T.dad - 0.1, T.dad + 0.2, t) * (1 - smooth(T.l1 + 0.2, T.l1 + 0.5, t));
      if (th > 0) reach(d, R, L2W(d, 0.32 * W.sd(R), lerp(1.0, 1.6, th), 0.45), v3(0.5 * W.sd(R), -1, 0)); if (t > T.blast) armsUp(d, 0.5);
      lookAtP(d, t > T.l1 ? Lg(YOU.x, 1.3, YOU.z) : r.head.getWorldPosition(v3()), 0.8);
      if (crushed) { d.torso.rotation.x = -0.25; armsUp(d, 0.8); } }
    else { const b = t - T.boom; ragPose(d, dp.clone().add(M(2.2 * (1 - Math.exp(-b * 3)), 0.32 + Math.max(0, 1.4 * b - 3 * b * b), -1.0 * (1 - Math.exp(-b * 3)))), Math.PI / 2 * smooth(0, 0.3, b) + 2 * b, 0.3, 0.4, t, b < 0.8 ? 1 : 0.2); W.soot(d, true); }
    const h = headTop(d); W.cap.visible = d.root.visible && !boomed; W.cap.position.copy(h).add(v3(0, -0.035 * S, 0)); W.cap.quaternion.copy(d.head.getWorldQuaternion(new THREE.Quaternion()));
    W.badge.visible = !boomed; d.torso.updateMatrixWorld(true); W.badge.position.copy(L2W(d, 0.12 * W.sd(Lf), 1.32, 0.13)); W.badge.rotation.set(0, d.root.rotation.y, 0); }
  // the judge (Apollo) pins the rosette and claps
  { const j = W.judge; j.root.visible = !boomed || true; j.root.position.copy(Lg(BOOTH.x - 1.35, 0, BOOTH.z + 0.75)); j.root.rotation.y = 1.9;
    if (boomed) { const b = t - T.boom; j.root.position.add(M(-1.6 * (1 - Math.exp(-b * 4)), 0, 1.2 * (1 - Math.exp(-b * 4)))); j.body('react_big', b, { loop: false }); }
    else if (crushed || t > T.blast) j.body('shock', t - Math.max(T.blast, 0), { loop: false }); else if (t < T.pin + 0.4) j.body('point', t); else j.body('clap', t);
    j.face({ eyes: t > T.blast ? 'wide' : blinkEyes(t, 2), talk: null }); }
  // you: at your sad baking-soda volcano; blasted along -x through the bleachers
  if (t < T.blast) { stand(c, Lg(YOU.x, 0, YOU.z), 0.35); face(c, t < T.l1 ? 'sad' : t < T.misfires ? 'nervous' : 'shocked', t, 0.4, { noBlink: t > T.misfires });
    lookAtP(c, Lg(BOOTH.x, 1.3, BOOTH.z), 0.8); if (t > T.misfires) { armsUp(c, 0.35); } else { reach(c, R, Lg(YOU.x + 0.05, 0.86, YOU.z + 0.42), v3(0.5 * W.sd(R), -1, 0)); } }
  else if (t < T.wall + 0.1) { const f = blastAt(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else c.root.visible = false;
  if (sh === 'crush') c.root.visible = false;
  // the bolt from the reactor's core to you
  W.bolt.visible = t > T.blast - 0.1 && t < T.blast + 0.12; if (W.bolt.visible) { const a0 = Lg(BOOTH.x + 0.45, 1.38, BOOTH.z), b0 = Lg(YOU.x, 1.15, YOU.z), mid = lp3(a0, b0, 0.5); W.bolt.position.copy(mid); W.bolt.scale.set(1 + 0.5 * Math.sin(t * 90), a0.distanceTo(b0), 1 + 0.5 * Math.sin(t * 77)); W.bolt.quaternion.setFromUnitVectors(v3(0, 1, 0), b0.clone().sub(a0).normalize()); }
  // the bleachers' boards splinter where you pass (hidden after you hit them); the students react
  const hitB = t > T.bHit; W.bleachHole.forEach((o) => { o.visible = !hitB; });
  W.studs.forEach((st, i) => { st.v.root.visible = true; st.v.root.position.copy(st.p); st.v.root.rotation.y = st.yaw; st.v.root.position.y = Lg(0, 0, 0).y + sitAt(st.v, st.h * S); st.v.body('sit', t + i * 1.3); st.v.face({ eyes: t > T.blast ? 'wide' : blinkEyes(t, 3 + i), talk: null }); });
  // the anime extras at their booths
  W.ext.forEach((e, i) => { stand(e.c, e.p, e.yaw); lookAtP(e.c, t > T.blast ? (t < T.wall ? c.torso.getWorldPosition(v3()) : Lg(-10, 1.5, 0)) : Lg(BOOTH.x, 1.3, BOOTH.z), 0.6); if (t > T.blast) armsUp(e.c, 0.4 + 0.1 * i); if (crushed) { armsUp(e.c, 0.9); } });
}
function trophyBlown(t) { const b = Math.max(0, t - T.boom); return { p: Lg(BOOTH.x - 0.4 - 1.0 * b, 1.0 + 9 * b - 2.5 * b * b, BOOTH.z + 0.5 + 3.2 * b), r: v3(b * 9, b * 6, b * 4) }; }
function poseVolcano(t) {
  const c = W.you; c.root.visible = true;
  if (t < T.splash) { const f = dropAt(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
  else if (t < T.pop) c.root.visible = false;
  else { const f = geyserAt(t); ragPose(c, f.p, f.rot.x, f.rot.y, f.rot.z, t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); W.soot(c, true); }
  // the geyser column: rises from the lake on the word, holds, falls
  const gy = W.geyser, up = smooth(T.erupt, T.pop, t), dn = smooth(T.pop + 0.9, T.pop + 1.8, t);
  gy.visible = t > T.erupt; const hgt = Math.max(0.01, (30 * up) * (1 - dn)); gy.scale.set(1 + 0.08 * Math.sin(t * 23), hgt, 1 + 0.08 * Math.sin(t * 19)); gy.position.copy(Lv(0, VLAKE, 0));
  W.vol.lava.emissiveIntensity = qn('lavaE', 0.85) + 0.2 * Math.sin(t * 6) + (t > T.splash ? 0.8 * Math.exp(-(t - T.splash) * 2) : 0);
}
function poseShip(t) {
  const c = W.you, sh = W.shName, R = W.rightSide, Lf = W.leftSide;
  W.flag.rotation.y = 0.15 * Math.sin(t * 5);
  // sailors (Buck and Tybalt): working, then shocked as you skid past
  W.sail.forEach((sv, i) => { sv.v.root.visible = true; sv.v.root.position.copy(sv.p); sv.v.root.rotation.y = sv.yaw; if (t > T.d1 - 0.1 && t < T.l4) sv.v.body('shock', t - T.d1 + 0.1 - i * 0.1, { loop: false }); else if (t > T.catchT) sv.v.body('cheer', t + i); else sv.v.body('idle', t + i * 1.3); sv.v.face({ eyes: t > T.d1 && t < T.l4 ? 'wide' : blinkEyes(t, 4 + i), talk: null }); });
  // the catapult and its chunk
  const pull = smooth(T.yank, T.rel, t); W.catArm(easeIn(pull));
  W.chunk.visible = sh === 'catapult' && t < T.rel + 2;
  if (W.chunk.visible) { if (t < T.rel) { W.chunk.position.copy(W.cupW()).add(M(0, CHUNK_H * 0.42, 0)); W.chunk.rotation.set(0.2, 0.5, 0.1); } else { W.chunk.position.copy(chunkFly(t)); W.chunk.rotation.set(0.2 + 3 * (t - T.rel), 0.5, 0.1 + 2 * (t - T.rel)); } }
  W.rope.visible = sh === 'catapult';
  // you
  if (sh === 'skip') { const h = skipAt(t); if (!h.rest) { ragPose(c, h.p, h.pitch, h.yaw, 0.3 * Math.sin(t * 9), t, 1); face(c, 'scream', t, 0.4, { noBlink: true }); }
    else { ragPose(c, h.p, h.pitch, h.yaw, 0, t, 0.15); face(c, 'shocked', t, 0.4); } W.soot(c, true); }
  else if (sh === 'angry') { // up on one knee on the deck, a fist shaken at the sky (the way home)
    const r = W.restD; stand(c, r.clone().setY(Ls(0, DECK, 0).y), W.restYaw); c.legs[R].rotation.x = -1.45; c.knee[R].rotation.x = 1.5; c.legs[Lf].rotation.x = 0.2; c.knee[Lf].rotation.x = 1.75; c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.62;
    c.torso.rotation.x = -0.12 + 0.1 * Math.sin(t * 9); const ang = t < T.e3 + 0.2; const pump = ang ? 0.12 * Math.sin(t * 16) : 0;
    reach(c, R, L2W(c, 0.22 * W.sd(R), 1.62 + pump, 0.42), v3(0.5 * W.sd(R), -1, 0.2)); reach(c, Lf, L2W(c, 0.3 * W.sd(Lf), 0.62, 0.35), v3(0.5 * W.sd(Lf), -1, 0));
    face(c, ang ? 'fury' : 'angry', t, 0.4, { noBlink: ang }); lookAtP(c, Ls(W.restD.x / S - ORG.ship[0] + 0.6, DECK + 2.2, W.restD.z / S + 4), 0.6); W.soot(c, true); }
  else if (sh === 'catapult') { // at the catapult's side, both hands on the release rope, the yank
    const hp = Ls(CAT.x + 2.1, DECK, CAT.z - 0.9); stand(c, hp, Math.PI / 2 - 0.35); const yk = smooth(T.yank - 0.12, T.yank + 0.1, t); c.torso.rotation.x = 0.1 + 0.5 * yk; c.root.position.add(M(0.3 * yk, 0, 0.05 * yk)); c.root.updateMatrixWorld(true);
    const rp = L2W(c, 0.34 * W.sd(R), 0.95 - 0.1 * yk, -0.22 - 0.1 * yk); reach(c, R, rp, v3(0.5 * W.sd(R), -1, 0)); reach(c, Lf, L2W(c, 0.3 * W.sd(Lf), 1.25 + 0.3 * yk, 0.25), v3(0.5 * W.sd(Lf), -1, 0)); W.rope.set(W.trigW(), handOf(c, R));
    c.legs[R].rotation.x = -0.55 * yk; c.legs[Lf].rotation.x = 0.35 * yk; face(c, t < T.yank ? 'focused' : 'fury', t, 0.4, { noBlink: t > T.yank }); W.rope.set(W.trigW(), rp); W.soot(c, true); }
  else if (sh === 'catch') { // on the deck: the trophy drops out of the sky into your hands; you hold it up
    const r = W.restD; stand(c, r.clone().setY(Ls(0, DECK, 0).y), W.restYaw); const a = t - T.catchT, land = 0.45, up = smooth(land + 0.15, land + 0.5, a);
    const tr = W.trophy; tr.visible = true; const hc = L2W(c, 0, lerp(1.25, 2.05, up), 0.4);
    if (a < land) { const u = a / land; tr.position.copy(L2W(c, 0, 1.5, 0.4).add(v3(0, (1 - u * u) * 4 * S, 0))); tr.rotation.set(0, a * 8, 0.4 * (1 - u)); for (const sd of [0, 1]) reach(c, sd, L2W(c, 0.12 * W.sd(sd), 1.45, 0.42), v3(0.5 * W.sd(sd), -1, 0)); face(c, 'surprised', t, 0.4); }
    else { for (const sd of [0, 1]) reach(c, sd, hc.clone().add(v3((sd === Lf ? 1 : -1) * 0.08 * S, 0.05 * S, 0).applyAxisAngle(v3(0, 1, 0), W.restYaw)), v3(0.5 * W.sd(sd), -1, 0)); const hm = handOf(c, 0).lerp(handOf(c, 1), 0.5); tr.position.copy(hm.add(v3(0, -0.04 * S, 0))); tr.rotation.set(0, W.restYaw, 0); face(c, 'happy', t, 0.4); }
    lookAtP(c, tr.position, 0.6); W.soot(c, true); }
  if (sh !== 'catch') W.trophy.visible = false;
}
function poseSky(t) { W.chunk.visible = true; W.chunk.position.copy(skyAt(t)); W.chunk.rotation.set(t * 3, 0.5, t * 2); }

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const fl = [], sm = [], dbr = [], dl = [], sp = [];
  const set = W.set, sh = W.shName;
  if (set === 'gym') {
    const rc = Lg(BOOTH.x + 0.45, 0.76 + 0.62, BOOTH.z);
    if (t > T.charge && t < T.blast + 0.3) { for (let j = 0; j < 16; j++) { const per = 0.3 + 0.2 * hash(j), t0 = t - ((t + hash(j + 3) * per) % per); if (t0 < T.charge) continue; const a = hash(j + 7) * 6.283; sp.push({ t0, pos: rc, vel: M(Math.cos(a) * 2, 1 + 2 * hash(j + 1), Math.sin(a) * 2), dur: per, size: 0.008 * S, color: j % 2 ? '#bff6ff' : '#ffe9a0', streak: 0.03 }); } }
    if (t > T.blast) { // the bolt's flash at the reactor and the hit on you
      for (let j = 0; j < 40; j++) { const a = hash(j + 13) * 6.283; sp.push({ t0: T.blast + (j % 6) * 0.01, pos: Lg(YOU.x, 1.15, YOU.z), vel: M(-3 - 4 * hash(j), (hash(j + 1) - 0.3) * 4, Math.sin(a) * 3), dur: 0.6, size: 0.009 * S, color: j % 3 ? '#9ff4ff' : '#ffffff', streak: 0.03 }); }
      for (let j = 0; j < 18; j++) dl.push({ t0: T.blast + j * 0.004, pos: Lg(YOU.x, 1.15, YOU.z), vel: M(-2 - 3 * hash(j + 2), (hash(j + 3) - 0.3) * 2, (hash(j + 4) - 0.5) * 2), dur: 0.8, size: 0.4 * S, grow: 2, alpha: 0.5, color: '#d8f8ff' });
      // the smoke trail behind you
      for (let j = 0; j < 30; j++) { const t0 = T.blast + j * 0.04; if (t0 > t || t0 > T.wall) break; sm.push({ t0, pos: blastAt(t0).p.clone(), vel: M(0, 0.2, 0), dur: 1.4, size: 0.3 * S, grow: 2, alpha: 0.45, color: '#c8d0d8' }); } }
    if (t > T.bHit) { const p = Lg(BLEACH_X, 1.5, YOU.z - 0.2); for (let j = 0; j < 50; j++) dbr.push({ t0: T.bHit, pos: p.clone().add(M(0, (hash(j) - 0.5) * 1.2, (hash(j + 1) - 0.5) * 1.2)), vel: M(-2 - 4 * hash(j + 2), 1 + 3 * hash(j + 3), (hash(j + 4) - 0.5) * 4), dur: 2, size: (0.04 + 0.08 * hash(j + 5)) * S, sx: 2.5, sy: 0.25, sz: 0.5, color: j % 3 ? '#c8935a' : '#9a6a3a', spin: 9, floor: Lg(0, 0.02, 0).y });
      for (let j = 0; j < 12; j++) dl.push({ t0: T.bHit + j * 0.01, pos: p.clone(), vel: M(-1 - 2 * hash(j), 0.5 + hash(j + 1), (hash(j + 2) - 0.5) * 2), dur: 1.4, size: 0.5 * S, grow: 2, alpha: 0.4, color: '#e8d8c0' }); }
    if (t > T.wHit) { const p = Lg(-11.9, 1.6, YOU.z - 0.4); for (let j = 0; j < 40; j++) dbr.push({ t0: T.wHit, pos: p.clone(), vel: M(-1 - 3 * hash(j), 1 + 3 * hash(j + 3), (hash(j + 4) - 0.5) * 4), dur: 2, size: (0.06 + 0.1 * hash(j + 5)) * S, color: j % 2 ? '#e8dcc6' : '#b8aa94', spin: 9, floor: Lg(0, 0.02, 0).y }); }
    if (sh === 'crush' && t > T.roofHit) { const p = Lg(BOOTH.x, 8.9, BOOTH.z); // the roof: chunks of ceiling, dust, a light shaft
      for (let j = 0; j < 60; j++) dbr.push({ t0: T.roofHit + hash(j) * 0.08, pos: p.clone().add(M((hash(j + 1) - 0.5) * 3.5, 0, (hash(j + 2) - 0.5) * 3.5)), vel: M((hash(j + 3) - 0.5) * 4, -2 - 3 * hash(j + 4), (hash(j + 5) - 0.5) * 4), dur: 2.5, size: (0.08 + 0.18 * hash(j + 6)) * S, color: j % 3 ? '#d8d0c0' : '#7a7064', spin: 6, floor: Lg(0, 0.03, 0).y });
      for (let j = 0; j < 24; j++) dl.push({ t0: T.roofHit + j * 0.02, pos: p.clone().add(M((hash(j) - 0.5) * 3, -0.5, (hash(j + 1) - 0.5) * 3)), vel: M((hash(j + 2) - 0.5) * 1.5, -1 - hash(j + 3), (hash(j + 4) - 0.5) * 1.5), dur: 2.2, size: 0.9 * S, grow: 1.8, alpha: 0.35, color: '#f0e8dc' });
      // frost trail off the falling chunk
      if (t < T.land) for (let j = 0; j < 12; j++) { const t0 = T.roofHit - 0.25 + j * 0.03; if (t0 > t) break; dl.push({ t0, pos: chunkGym(t0).clone(), vel: M(0, 0.5, 0), dur: 0.9, size: 0.7 * S, grow: 1.6, alpha: 0.4, color: '#e8f6ff' }); } }
    if (sh === 'crush' && t > T.land) { const p = Lg(BOOTH.x, 0.6, BOOTH.z); // the crush: splinters, ice, dust ring
      for (let j = 0; j < 40; j++) { const a = hash(j + 21) * 6.283, s2 = 2 + 4 * hash(j + 22); dl.push({ t0: T.land + hash(j) * 0.05, pos: Lg(BOOTH.x, 0.15, BOOTH.z), vel: M(Math.cos(a) * s2, 0.4 + hash(j + 23), Math.sin(a) * s2), dur: 1.6, size: (0.5 + 0.5 * hash(j + 24)) * S, grow: 1.8, alpha: 0.5, color: '#e6e0d6' }); }
      for (let j = 0; j < 50; j++) dbr.push({ t0: T.land, pos: p.clone(), vel: M((hash(j + 31) - 0.5) * 7, 2 + 4 * hash(j + 32), (hash(j + 33) - 0.5) * 7), dur: 2.4, size: (0.04 + 0.1 * hash(j + 34)) * S, color: ['#bfe8ff', '#e8e2d4', '#2a5fd0', '#ffffff'][j % 4], spin: 9, floor: Lg(0, 0.02, 0).y }); }
    if (t > T.boom) { const p = Lg(BOOTH.x + 0.3, 1.2, BOOTH.z); // the reactor goes up: fireball, smoke, ice shards, sparks
      for (let j = 0; j < 80; j++) { const th = hash(j + 3) * 6.283, ph = hash(j + 4) * 1.4 - 0.2, s2 = 3 + 7 * hash(j + 5); fl.push({ t0: T.boom + hash(j + 6) * 0.1, pos: p.clone(), vel: M(Math.cos(th) * Math.cos(ph) * s2, Math.abs(Math.sin(ph)) * s2 + 1, Math.sin(th) * Math.cos(ph) * s2), dur: 0.8 + 0.5 * hash(j + 7), size: (0.9 + 1.0 * hash(j + 8)) * S, grow: 1.2, rot: j, gain: 1 }); }
      for (let j = 0; j < 30; j++) { const th = hash(j + 13) * 6.283; sm.push({ t0: T.boom + 0.12 + hash(j) * 0.35, pos: p.clone().add(M(Math.cos(th), 0.6, Math.sin(th))), vel: M(Math.cos(th) * 1.5, 1.6 + 1.6 * hash(j + 2), Math.sin(th) * 1.5), dur: 3, size: (1.1 + 1.0 * hash(j + 3)) * S, grow: 1.8, alpha: 0.7, color: j % 3 ? '#2e2e33' : '#4a4a50' }); }
      for (let j = 0; j < 60; j++) dbr.push({ t0: T.boom, pos: p.clone(), vel: M((hash(j + 41) - 0.5) * 12, 2 + 7 * hash(j + 42), (hash(j + 43) - 0.5) * 12), dur: 3, size: (0.06 + 0.16 * hash(j + 44)) * S, color: j % 2 ? '#bfe8ff' : '#2a3040', spin: 9, floor: Lg(0, 0.02, 0).y });
      for (let j = 0; j < 60; j++) { const a = hash(j + 53) * 6.283; sp.push({ t0: T.boom + (j % 10) * 0.01, pos: p, vel: M(Math.cos(a) * (4 + 5 * hash(j)), 2 + 6 * hash(j + 1), Math.sin(a) * (4 + 5 * hash(j))), dur: 0.9, size: 0.011 * S, color: j % 3 ? '#ffd27a' : '#9ff4ff', streak: 0.035 }); } }
  }
  if (set === 'volcano') {
    const lk = Lv(0, VLAKE + 0.2, 0);
    // bubbling lava and embers always
    for (let j = 0; j < 24; j++) { const per = 0.8 + 0.6 * hash(j), t0 = t - ((t + hash(j + 1) * per) % per); const a = hash(j + 2) * 6.283, r = 4.2 * Math.sqrt(hash(j + 3)); fl.push({ t0, pos: Lv(Math.cos(a) * r, VLAKE + 0.2, Math.sin(a) * r), vel: M(0, 0.8 + hash(j + 4), 0), dur: per, size: (0.5 + 0.5 * hash(j + 5)) * S, grow: 0.8, gain: 0.7, rot: j }); }
    for (let j = 0; j < 30; j++) { const per = 1.5 + hash(j), t0 = t - ((t + hash(j + 9) * per) % per); const a = hash(j + 8) * 6.283; sp.push({ t0, pos: Lv(Math.cos(a) * 3, VLAKE + 0.5, Math.sin(a) * 3), vel: M(Math.cos(a) * 0.5, 3 + 3 * hash(j + 6), Math.sin(a) * 0.5), dur: per, size: 0.012 * S, color: '#ffb04a', streak: 0.02 }); }
    for (let j = 0; j < 10; j++) { const per = 3.0, t0 = t - ((t + j * per / 10) % per); sm.push({ t0, pos: Lv((hash(j) - 0.5) * 6, VLAKE + 1, (hash(j + 1) - 0.5) * 6), vel: M(0.6, 2.5, 0.2), dur: per, size: 2.2 * S, grow: 2.2, alpha: 0.4, color: '#5a524c' }); }
    if (t > T.splash) { for (let j = 0; j < 60; j++) { const a = hash(j + 11) * 6.283, s2 = 2 + 5 * hash(j + 12); dbr.push({ t0: T.splash, pos: lk.clone(), vel: M(Math.cos(a) * s2, 4 + 6 * hash(j + 13), Math.sin(a) * s2), dur: 1.8, size: (0.08 + 0.14 * hash(j + 14)) * S, color: j % 3 ? '#ff7a1a' : '#ffd24a', spin: 4, floor: Lv(0, VLAKE, 0).y, glow: 1 }); }
      for (let j = 0; j < 30; j++) fl.push({ t0: T.splash + hash(j) * 0.1, pos: lk.clone(), vel: M((hash(j + 3) - 0.5) * 4, 3 + 4 * hash(j + 4), (hash(j + 5) - 0.5) * 4), dur: 0.8, size: (0.6 + 0.6 * hash(j + 6)) * S, grow: 1.3, gain: 1, rot: j }); }
    if (t > T.erupt) { // the geyser: a fountain of lava blobs and fire up the column
      for (let j = 0; j < 70; j++) { const per = 0.9, t0 = t - ((t + hash(j) * per) % per); if (t0 < T.erupt || t0 > T.pop + 1.2) continue; const a = hash(j + 3) * 6.283; fl.push({ t0, pos: lk.clone(), vel: M(Math.cos(a) * 1.2, 16 + 10 * hash(j + 4), Math.sin(a) * 1.2), dur: per, size: (0.7 + 0.8 * hash(j + 5)) * S, grow: 1.0, gain: 1, rot: j, g: 9.8 * S * 0.5 }); }
      for (let j = 0; j < 50; j++) { const a = hash(j + 33) * 6.283; dbr.push({ t0: T.erupt + hash(j) * 1.2, pos: lk.clone(), vel: M(Math.cos(a) * (2 + 4 * hash(j + 34)), 12 + 12 * hash(j + 35), Math.sin(a) * (2 + 4 * hash(j + 34))), dur: 3, size: (0.1 + 0.2 * hash(j + 36)) * S, color: j % 2 ? '#ff6a10' : '#ffc23a', spin: 3, floor: Lv(0, VLAKE, 0).y, glow: 1 }); } }
    if (t > T.pop) for (let j = 0; j < 30; j++) { const t0 = T.pop + j * 0.05; if (t0 > t) break; sm.push({ t0, pos: geyserAt(t0).p.clone(), vel: M(0, 0.3, 0), dur: 1.6, size: 0.4 * S, grow: 2, alpha: 0.55, color: '#4a4440' }); if (j % 2 === 0) fl.push({ t0, pos: geyserAt(t0).p.clone(), vel: M(0, 0, 0), dur: 0.3, size: 0.35 * S, grow: 0.6, gain: 0.8 }); }
  }
  if (set === 'ship') {
    // a skid: sparks and deck dust on each hop, a smoke wisp off your scorched clothes
    W.hops.slice(1).forEach((h, i) => { if (t < h.t) return; const p = h.p.clone().setY(Ls(0, DECK + 0.05, 0).y);
      for (let j = 0; j < 30; j++) sp.push({ t0: h.t + (j % 6) * 0.01, pos: p, vel: M((hash(i * 40 + j) - 0.5) * 4, 1 + 2.5 * hash(j + 1), -2 - 3 * hash(j + 2)), dur: 0.6, size: 0.008 * S, color: '#ffe2a0', streak: 0.03 });
      for (let j = 0; j < 10; j++) dl.push({ t0: h.t, pos: p.clone().add(M((hash(j + i) - 0.5) * 0.6, 0, 0)), vel: M((hash(j + 3) - 0.5) * 2, 0.6 + hash(j + 4), -1.5 * hash(j + 5)), dur: 1.0, size: 0.45 * S, grow: 1.8, alpha: 0.5, color: '#e8eef4' }); });
    if (sh === 'skip' || sh === 'angry') for (let j = 0; j < 8; j++) { const per = 1.2, t0 = t - ((t + j * per / 8) % per); sm.push({ t0, pos: W.you.torso.getWorldPosition(v3()), vel: M(0.1, 0.8, 0), dur: per, size: 0.15 * S, grow: 2.5, alpha: 0.35, color: '#5a5a60' }); }
    if (sh === 'catapult' && t > T.rel) { for (let j = 0; j < 20; j++) { const t0 = T.rel + j * 0.04; if (t0 > t) break; dl.push({ t0, pos: chunkFly(t0).clone(), vel: M(0, 0, 0), dur: 1.2, size: 0.8 * S, grow: 1.8, alpha: 0.45, color: '#eaf8ff' }); }
      for (let j = 0; j < 30; j++) dbr.push({ t0: T.rel, pos: W.cupRel.clone().add(M(0, CHUNK_H * 0.4, 0)), vel: M((hash(j) - 0.5) * 3, 3 + 4 * hash(j + 1), 4 + 6 * hash(j + 2)), dur: 2, size: (0.04 + 0.08 * hash(j + 3)) * S, color: '#dff4ff', spin: 8, floor: Ls(0, DECK + 0.02, 0).y }); }
    if (sh === 'catch' && t > T.catchT + 0.45) for (let j = 0; j < 26; j++) { const a = hash(j + 61) * 6.283; sp.push({ t0: T.catchT + 0.45 + (j % 6) * 0.02, pos: W.trophy.position.clone().add(M(0, 0.4, 0)), vel: M(Math.cos(a) * 1.5, 1 + 2 * hash(j), Math.sin(a) * 1.5), dur: 0.8, size: 0.009 * S, color: '#ffe27a', streak: 0.02 }); }
  }
  if (set === 'sky') { const p = skyAt(t); for (let j = 0; j < 30; j++) { const t0 = t - j * 0.03; dl.push({ t0, pos: skyAt(t0).clone(), vel: M(0, 0, 0), dur: 1.0, size: 0.9 * S, grow: 1.6, alpha: 0.5, color: '#f0faff' }); } void p; }
  W.fire.set(t, fl); W.smoke.set(t, sm); W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  applyEnv(ctx, { ...(ENVS[W.set] || BASE) }); ctx.sky.visible = true; ctx.sky.mesh.visible = W.set !== 'gym';
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  for (const v of W.vill) v.root.visible = false;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) l.intensity = k === W.set ? i : 0;
  for (const c of W.cast) W.soot(c, false);
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const ex = (a, k, d = 5) => (t > a ? k * Math.exp(-(t - a) * d) : 0);
  let shake = 0;
  if (W.shName === 'misfire') shake = ex(T.blast, 0.9) + 0.15 * smooth(T.charge, T.blast, t) * (t < T.blast ? 1 : 0);
  if (W.shName === 'fly') shake = 0.1 + ex(T.bHit, 0.6, 6) + ex(T.wHit, 0.8, 6);
  if (W.shName === 'drop') shake = ex(T.splash, 0.9, 4);
  if (W.shName === 'geyser') shake = 0.25 * smooth(T.erupt, T.pop, t) * (1 - smooth(T.pop + 0.6, T.pop + 1.2, t));
  if (W.shName === 'skip') shake = W.hops.slice(1).reduce((m0, h) => m0 + ex(h.t, 0.45, 8), 0);
  if (W.shName === 'catapult') shake = ex(T.rel, 0.5, 6);
  if (W.shName === 'crush') shake = ex(T.roofHit, 0.5, 5) + ex(T.land, 1.1, 4) + ex(T.boom, 1.3, 3);
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0);
  cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  ctx.sky.mesh.position.copy(cam.position);   // the sky sphere (r 1800) centred on the camera: the sets sit up to 6100 units out
  // the pink / cyan rims (behind the subject, left and right of the camera's view)
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    const rk = { gym: 1.0, volcano: 0.6, ship: 0.4, sky: 0.3 }[W.set] ?? 1; W.rimP.intensity = qn('rimp', 1.4) * rk; W.rimC.intensity = qn('rimc', 1.4) * rk; W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // ---- VFX
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  const imp = (a, n = 2) => t >= a && t < a + n / 60;
  if (W.shName === 'fair' && t > T.pin && t < T.pin + 0.35) afx = { focus: 0.45, cx: 0.55, cy: 0.45 };
  if (W.shName === 'dad') afx = { focus: 0.3, cx: 0.5, cy: 0.4 };
  if (W.shName === 'misfire') { if (imp(T.blast, 2)) afx = { impact: 1, cx: 0.4, cy: 0.5 }; else if (imp(T.blast + 2 / 60, 1)) afx = { impact: 2, cx: 0.4, cy: 0.5 }; else if (t > T.blast) afx = { streak: 0.7 * Math.exp(-(t - T.blast) * 2), angle: 0 }; else if (t > T.charge) afx = { focus: 0.5 * smooth(T.charge, T.blast, t), cx: 0.6, cy: 0.5 };
    shock(T.blast + 0.02, Lg(YOU.x, 1.15, YOU.z), 0.06, 0.5); flash = t >= T.blast && t < T.blast + 0.07 ? 0.35 : 0; }
  if (W.shName === 'fly') afx = { streak: 0.6, angle: 0 };
  if (W.shName === 'drop') { if (t < T.splash) afx = { streak: 0.5, angle: 1.5 }; else afx = { focus: 0.6 * Math.exp(-(t - T.splash) * 2), cx: 0.5, cy: 0.5 }; flash = t >= T.splash && t < T.splash + 0.06 ? 0.3 : 0; }
  if (W.shName === 'geyser') afx = t > T.pop ? { streak: 0.55, angle: 1.5 } : { focus: 0.4 * smooth(T.erupt, T.pop, t), cx: 0.5, cy: 0.5 };
  if (W.shName === 'skip') { const hn = W.hops.slice(1).find((h) => t >= h.t && t < h.t + 0.1); afx = hn ? { focus: 0.6, cx: 0.5, cy: 0.5 } : { streak: 0.45, angle: 0.3 }; }
  if (W.shName === 'angry') afx = { focus: t > T.fck - 0.1 ? 0.5 : 0.2, cx: 0.5, cy: 0.45 };
  if (W.shName === 'catapult' && t > T.rel) afx = { streak: 0.5 * Math.exp(-(t - T.rel) * 1.5), angle: 1.2 };
  if (W.shName === 'sky') afx = { streak: 0.7, angle: 0.4 };
  if (W.shName === 'crush') {
    if (imp(T.land, 2)) afx = { impact: 1, cx: 0.5, cy: 0.62 }; else if (imp(T.land + 2 / 60, 1)) afx = { impact: 2, cx: 0.5, cy: 0.62 };
    else if (imp(T.boom, 2)) afx = { impact: 1, cx: 0.5, cy: 0.6 }; else if (imp(T.boom + 2 / 60, 1)) afx = { impact: 2, cx: 0.5, cy: 0.6 };
    else if (t > T.boom) afx = { focus: 0.6 * Math.exp(-(t - T.boom) * 1.5), cx: 0.5, cy: 0.6 }; else if (t > T.roofHit) afx = { streak: 0.45, angle: 1.55 };
    shock(T.land + 0.03, Lg(BOOTH.x, 0.8, BOOTH.z), 0.05, 0.5); shock(T.boom + 0.05, Lg(BOOTH.x, 1.2, BOOTH.z), 0.09, 0.7);
    flash = (t >= T.boom + 3 / 60 && t < T.boom + 0.12) ? 0.5 : (t >= T.land && t < T.land + 0.05 ? 0.25 : 0); }
  if (W.shName === 'catch' && t > T.catchT + 0.45 && t < T.catchT + 0.8) afx = { focus: 0.35, cx: 0.5, cy: 0.35 };
  W.boomL.intensity = W.set === 'gym' && t > T.boom ? qn('boomL', 40) * Math.exp(-(t - T.boom) * 1.4) : W.set === 'gym' && t > T.charge && t < T.blast + 0.4 ? qn('reactL', 14) * smooth(T.charge, T.blast, t) : 0;
  W.boomL.color.set(t > T.boom ? '#ff8a2a' : '#7ae8ff'); W.boomL.position.copy(Lg(BOOTH.x + 0.4, 1.6, BOOTH.z + 0.3));
  W.lavaL.intensity = W.set === 'volcano' ? qn('lavaL', 60) * (1 + 0.15 * Math.sin(t * 9)) : 0;
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#fff2e0', shadowSpan: W.set === 'gym' ? 14 : 40, captionsOff: T.end - 0.05 });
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
  const PFS = ['basketball-backboard-2624e9', 'lab-bench-740e7b', 'microscope-e7b9d5', 'bunsen-burner-445465', 'snow-laden-spruce-36716e', 'volcanic-boulder-cluster-7e29ea'];
  await loadPF(PFS);
  await loadVillagers(VILL);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#f0c8a0'); W.rich = mk(AV.rich, true, '#f4d2b4');
  U.skinGlow = 0.1;
  W.dadC = mk(AV.dad, false); W.luffy = mk(AV.luffy, false); W.yuji = mk(AV.yuji, false);
  W.cast = [W.you, W.rich, W.dadC, W.luffy, W.yuji];
  for (const c of W.cast) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  // soot: darken a character's clothes and skin after a blast (opaque materials only: the Alti face stays clean)
  for (const c of W.cast) c.root.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && !o.material.transparent && o.material.color) { o.material = o.material.clone(); o.userData.soot0 = o.material.color.clone(); } });
  W.soot = (c, on) => { if (c._soot === on) return; c._soot = on; c.root.traverse((o) => { if (o.userData.soot0) o.material.color.copy(o.userData.soot0).multiplyScalar(on ? 0.62 : 1); }); };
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
  const banner = (k, txt, sub, w, h, x, y, z, ry = 0, bg = '#1f5ae0') => { const tx = T7.canvasTex(1024, 256, (c, W2, H2) => { c.fillStyle = bg; c.fillRect(0, 0, W2, H2); c.fillStyle = '#ffd84a'; c.fillRect(0, H2 - 22, W2, 22); c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 110px ITTInter, Arial'; c.fillText(txt, W2 / 2, 125); c.font = '700 48px ITTInter, Arial'; c.fillText(sub, W2 / 2, 200); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, h * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.7 })); p.position.copy(at(k, x, y, z)); p.rotation.y = ry; W.sets[k].add(p); return p; };
  const placeAt = (o, k, x, y, z, ry = 0) => { o.position.copy(at(k, x, y, z)); o.rotation.y = ry; W.sets[k].add(o); return o; };
  // ---- the GYM: 24 x 18 m, 9 m to the roof; maple floor with court lines, cream block walls, steel trusses; the fair's booths
  { const k = 'gym'; setG(k);
    const flT = tex(512, 512, (c, w, h) => { c.fillStyle = '#d8a868'; c.fillRect(0, 0, w, h); for (let i = 0; i < 32; i++) { c.fillStyle = `rgba(${150 + 40 * hash(i)},${95 + 30 * hash(i + 1)},${45 + 20 * hash(i + 2)},0.35)`; c.fillRect(0, i * 16, w, 15); } for (let i = 0; i < 300; i++) { c.fillStyle = 'rgba(90,50,20,0.15)'; c.fillRect(hash(i) * w, hash(i + 5) * h, 30, 1); } }, [8, 6]);
    plane(k, new THREE.MeshStandardMaterial({ map: flT, roughness: 0.32 }), 24, 18, 0, 0, 0);
    const lineM = new THREE.MeshBasicMaterial({ color: '#f4f0e6' }); const redL = new THREE.MeshStandardMaterial({ color: '#c8302a', roughness: 0.5 });
    for (const [w, d, x, z] of [[22, 0.07, 0, -8], [22, 0.07, 0, 8], [0.07, 16, 0, 0]]) plane(k, lineM, w, d, x, 0.004, z);
    { const ring = new THREE.Mesh(new THREE.RingGeometry(1.75 * S, 1.82 * S, 64), redL); ring.rotation.x = -Math.PI / 2; ring.position.copy(at(k, 0, 0.005, 0)); W.sets[k].add(ring); }
    const wm = new THREE.MeshStandardMaterial({ color: '#efe2c8', roughness: 0.9 }), band = new THREE.MeshStandardMaterial({ color: '#1f5ae0', roughness: 0.8 }), band2 = new THREE.MeshStandardMaterial({ color: '#ffc83a', roughness: 0.8 });
    box(k, wm, 24, 9, 0.2, 0, 4.5, -9.1); box(k, wm, 24, 9, 0.2, 0, 4.5, 9.1); box(k, wm, 0.2, 9, 18, -12.1, 4.5, 0); box(k, wm, 0.2, 9, 18, 12.1, 4.5, 0);
    box(k, band, 24, 0.5, 0.04, 0, 1.4, -8.98); box(k, band2, 24, 0.12, 0.04, 0, 1.75, -8.98); box(k, band, 0.04, 0.5, 18, 11.98, 1.4, 0); box(k, band2, 0.04, 0.12, 18, 11.98, 1.75, 0);
    // the roof: four slabs round a 4 x 4 m hole over the booth, filled by four tiles the chunk knocks out; trusses
    const rf = new THREE.MeshStandardMaterial({ color: '#d8d2c4', roughness: 0.9 });
    for (const [w, d, x, z] of [[11.2, 18, -6.4, 0], [8.8, 18, 7.6, 0], [4, 8.8, 1.2, 4.6], [4, 5.2, 1.2, -6.4]]) box(k, rf, w, 0.25, d, x, 9.1, z);
    W.roofTiles = []; for (const x of [0.2, 2.2]) for (const z of [-2.8, -0.8]) { const tl = box(k, rf, 2, 0.25, 2, x, 9.1, z); W.roofTiles.push(tl); }
    const st = new THREE.MeshStandardMaterial({ color: '#3a4a6a', metalness: 0.6, roughness: 0.4 });
    for (const x of [-10, -6, -2, 6, 10]) { box(k, st, 0.25, 0.5, 18, x, 8.7, 0); }
    for (const z of [-6, 6]) box(k, st, 24, 0.25, 0.25, 0, 8.6, z);
    // hanging lamps (warm discs)
    for (const x of [-8, -4, 4, 8]) for (const z of [-5, 0, 5]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * S, 0.45 * S, 0.3 * S, 16, 1, true), new THREE.MeshStandardMaterial({ color: '#40485a', metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide })); l.position.copy(at(k, x, 7.6, z)); W.sets[k].add(l);
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.34 * S, 16), new THREE.MeshBasicMaterial({ color: '#ffe2b8', toneMapped: false })); d.rotation.x = Math.PI / 2; d.position.copy(at(k, x, 7.46, z)); W.sets[k].add(d); }
    banner(k, 'SCIENCE FAIR', 'Westbrook High  -  2026', 8, 2, 0, 6.2, -8.95);
    banner(k, 'NASA JR.', 'gold sponsor', 1.6, 0.4, BOOTH.x, 2.35, BOOTH.z - 0.7, 0, '#10204a');
    pfAt('basketball-backboard-2624e9', k, 11.8, 0, 3, { ry: -Math.PI / 2 });
    // the rich kid's booth
    W.btable = placeAt(SF.fairTable('#10204a'), k, BOOTH.x, 0, BOOTH.z);
    W.board = placeAt(SF.trifold('DESKTOP FUSION', 'by Chad  -  dad: NASA', '#ffffff', '#10204a'), k, BOOTH.x - 0.05, 0.76, BOOTH.z - 0.27);
    W.wreck = new THREE.Group(); placeAt(W.wreck, k, BOOTH.x, 0, BOOTH.z); W.wreck.visible = false;
    { const sc = new THREE.MeshStandardMaterial({ color: '#2a2622', roughness: 1 }); for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry((0.3 + 0.5 * hash(i)) * S, 0.06 * S, (0.2 + 0.3 * hash(i + 1)) * S), sc); b.position.set((hash(i + 2) - 0.5) * 2.2 * S, 0.03 * S, (hash(i + 3) - 0.5) * 1.4 * S); b.rotation.set(0, hash(i + 4) * 3, (hash(i + 5) - 0.5) * 0.3); b.castShadow = b.receiveShadow = true; W.wreck.add(b); }
      const scorch = new THREE.Mesh(new THREE.CircleGeometry(2.0 * S, 32), new THREE.MeshStandardMaterial({ color: '#1a1614', roughness: 1, transparent: true, opacity: 0.8 })); scorch.rotation.x = -Math.PI / 2; scorch.position.y = 0.006 * S; W.wreck.add(scorch); }
    // your booth: a sad volcano on a white cloth
    placeAt(SF.fairTable('#e8e8e8'), k, YOU.x, 0, 0.2); placeAt(SF.trifold('MY VOLCANO', 'baking soda + vinegar', '#fff8e0', '#8a4a1a'), k, YOU.x, 0.76, -0.12).scale.setScalar(0.85);
    placeAt(SF.sodaVolcano(), k, YOU.x + 0.1, 0.76, 0.28);
    { const r = SF.rosette('#9a9a9a', 'TRY'); placeAt(r, k, YOU.x + 0.55, 0.88, 0.58); r.rotation.x = -0.2; }
    // the other booths along the back (Luffy's potato battery, Yuji's slime) and side rows
    for (const [x, z, ti, su, bg, cl] of [[-5.8, -4.2, 'POTATO POWER', 'a clock run on potatoes', '#fff2d8', '#8a5a1a'], [5.6, -4.2, 'SLIME LAB', 'non-newtonian fun', '#e8fff0', '#1a8a4a'], [-6.2, 3.2, 'SOLAR OVEN', 'nachos by sunlight', '#fff', '#c84a1a'], [6.2, 2.6, 'PLANT MUSIC', 'do plants like jazz?', '#fff', '#5a2a8a']]) {
      placeAt(SF.fairTable(cl), k, x, 0, z); placeAt(SF.trifold(ti, su, bg, cl), k, x, 0.76, z - 0.27); }
    pfAt('microscope-e7b9d5', k, 5.2, 0.76, -4.1); pfAt('bunsen-burner-445465', k, 6.1, 0.76, -4.0);
    // the bleachers: four tiers of planks climbing to the wall, on risers; the planks your flight goes through are separate
    const wood = new THREE.MeshStandardMaterial({ color: '#c8935a', roughness: 0.6 }), riser = new THREE.MeshStandardMaterial({ color: '#5a6474', metalness: 0.5, roughness: 0.4 });
    W.bleachHole = []; const seg = (f) => { f(-8.5, YOU.z - 1.2, false); f(YOU.z - 1.2, YOU.z + 1.2, true); f(YOU.z + 1.2, 8.5, false); };
    for (let i = 0; i < 4; i++) { const x = BLEACH_X - 0.42 - 0.85 * i, y = 0.45 * (i + 1);
      seg((z0, z1, hole) => { const a1 = box(k, riser, 0.85, 0.04, z1 - z0, x, y - 0.24, (z0 + z1) / 2), a2 = box(k, riser, 0.06, y - 0.05, z1 - z0, x + 0.38, (y - 0.05) / 2, (z0 + z1) / 2); if (hole) W.bleachHole.push(a1, a2); });
      box(k, riser, 0.85, y, 0.08, x, y / 2, -8.4); box(k, riser, 0.85, y, 0.08, x, y / 2, 8.4);
      for (let j = -7; j <= 7; j++) { const pl = box(k, wood, 0.42, 0.06, 1.12, x - 0.12, y, j * 1.14); if (Math.abs(j * 1.14 - YOU.z) < 1.2) W.bleachHole.push(pl); } }
    seg((z0, z1, hole) => { const a1 = box(k, riser, 0.4, 2.2, z1 - z0, -11.8, 1.1, (z0 + z1) / 2); if (hole) W.bleachHole.push(a1); });
    spot(k, WK, [3.2, 7.5, 5.5], [-0.8, 0.6, -1.4], qn('gkey', 420), { angle: 0.95, dist: 30 });
    spot(k, WK, [-4.5, 7.5, 4.0], [-8.5, 0.5, -0.5], qn('gkey2', 260), { angle: 0.8, dist: 30, shadow: false });
    point(k, WF, [0, 6.5, 2.5], qn('gfill', 10), 18);
    point(k, '#ffd8a8', [0, 6.0, -5], qn('gback', 8), 16);
  }
  // ---- the VOLCANO: a jagged cone with a lava lake, black sand, snowy peaks, a glacier tongue, steam
  { const k = 'volcano'; setG(k);
    W.vol = SF.volcano(40, 22); placeAt(W.vol, k, 0, 0, 0);
    const sandT = tex(256, 256, (c, w, h) => { c.fillStyle = '#2e2a2a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = i % 3 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.15)'; c.fillRect(hash(i) * w, hash(i + 3) * h, 2, 2); } }, [40, 40]);
    plane(k, new THREE.MeshStandardMaterial({ map: sandT, roughness: 0.95 }), 900, 900, 0, 0.02, 0);
    const snowM = new THREE.MeshStandardMaterial({ color: '#f2f6fa', roughness: 0.6, flatShading: true }), rockM = new THREE.MeshStandardMaterial({ color: '#5a524e', roughness: 0.95, flatShading: true });
    for (let i = 0; i < 9; i++) { const a = -0.6 + i * 0.5 + 0.2 * hash(i), r = 160 + 60 * hash(i + 1), hh = 50 + 40 * hash(i + 2); const m = new THREE.Mesh(new THREE.ConeGeometry(hh * 1.3 * S, hh * S, 7), rockM); m.position.copy(at(k, Math.sin(a) * r, hh / 2, -Math.cos(a) * r)); W.sets[k].add(m);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(hh * 0.52 * S, hh * 0.4 * S, 7), snowM); cap.position.copy(at(k, Math.sin(a) * r, hh * 0.8 + 0.3, -Math.cos(a) * r)); W.sets[k].add(cap); }
    for (let i = 0; i < 18; i++) { const a = hash(i + 31) * 6.283, r = 45 + 40 * hash(i + 32); pfAt('volcanic-boulder-cluster-7e29ea', k, Math.cos(a) * r, 0, Math.sin(a) * r, { s: 2 + 3 * hash(i + 33), ry: hash(i) * 6 }); }
    // a road sign at the foot ("ÍSLAND") for the read
    { const tx = T7.canvasTex(512, 160, (c, w, h) => { c.fillStyle = '#1f5ae0'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(10, 10, w - 20, h - 20); c.fillStyle = '#fff'; c.font = '900 96px ITTInter, Arial'; c.textAlign = 'center'; c.fillText('ÍSLAND', w / 2, 115); });
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(5 * S, 1.6 * S), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 })); sg.position.copy(at(k, 14, 15.6, 22)); sg.rotation.y = 0.55; W.sets[k].add(sg);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * S, 0.1 * S, 3 * S, 8), new THREE.MeshStandardMaterial({ color: '#888', metalness: 0.6 })); post.position.copy(at(k, 14, 13.6, 22)); W.sets[k].add(post); }
    W.geyser = new THREE.Mesh(new THREE.CylinderGeometry(1.0 * S, 2.0 * S, 1 * S, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#ff8a1a', emissive: '#ff5000', emissiveIntensity: 0.9, roughness: 0.5, side: THREE.DoubleSide }));
    W.geyser.geometry.translate(0, 0.5 * S, 0); W.sets[k].add(W.geyser); W.geyser.visible = false;
    spot(k, '#ffd8a8', [40, 60, 50], [0, 14, 0], qn('vkey', 1600), { angle: 0.6, dist: 160 });
    W.lavaL = new THREE.PointLight('#ff6a1a', 0, 40 * S, 1.6); W.lavaL.position.copy(at(k, 0, VLAKE + 3, 0)); scene.add(W.lavaL);
  }
  // ---- the SHIP: the icebreaker in a sea of floes, icebergs far off; the catapult on the foredeck
  { const k = 'ship'; setG(k);
    W.ship = SF.icebreaker(); placeAt(W.ship, k, 0, 0, 0); W.ship.traverse((o) => { if (o.userData.flag) W.flag = o.userData.flag; }); W.flag = W.flag || new THREE.Object3D();
    plane(k, new THREE.MeshStandardMaterial({ color: '#1d4f86', roughness: 0.15, metalness: 0.2 }), 1200, 1200, 0, 0, 0);
    const floeM = new THREE.MeshStandardMaterial({ color: '#eef4fa', roughness: 0.55, flatShading: true });
    for (let i = 0; i < 70; i++) { const a = hash(i + 3) * 6.283, r = 12 + 140 * hash(i + 4); const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < 9 && z > -36 && z < 36) continue;
      const f = new THREE.Mesh(new THREE.CylinderGeometry((2 + 6 * hash(i + 5)) * S, (2.2 + 6 * hash(i + 5)) * S, 0.5 * S, 6 + (i % 3)), floeM); f.position.copy(at(k, x, 0.15, z)); f.rotation.y = hash(i) * 6; f.receiveShadow = true; W.sets[k].add(f); }
    for (let i = 0; i < 8; i++) { const a = -1.2 + i * 0.35, r = 220 + 60 * hash(i + 9); const b = SF.iceChunk(30 + 20 * hash(i), 18 + 16 * hash(i + 1), i + 5); placeAt(b, k, Math.sin(a) * r, 4, Math.cos(a) * r); }
    const cat = await X.loadModel('sf776_catapult'); W.catM = X.fitModel(cat, { size: 3.0 }); W.catM.position.copy(at(k, CAT.x, DECK, CAT.z)); W.sets[k].add(W.catM);
    W.catM.updateMatrixWorld(true); let arm = null; W.catM.traverse((o) => { if (o.isMesh && /podajnik/.test(o.name)) arm = o; });
    const ab = new THREE.Box3().setFromObject(arm);
    const piv = new THREE.Group(); const pivW = v3((ab.min.x + ab.max.x) / 2, ab.min.y + (ab.max.y - ab.min.y) * 0.12, ab.min.z + (ab.max.z - ab.min.z) * 0.85); W.sets[k].add(piv); piv.position.copy(pivW); piv.updateMatrixWorld(true);
    const par = arm.parent; par.updateMatrixWorld(true); const amw = arm.matrixWorld.clone(); par.remove(arm); piv.add(arm); arm.matrix.copy(new THREE.Matrix4().copy(piv.matrixWorld).invert().multiply(amw)); arm.matrix.decompose(arm.position, arm.quaternion, arm.scale);
    const cupL = piv.worldToLocal(v3((ab.min.x + ab.max.x) / 2, ab.max.y - (ab.max.y - ab.min.y) * 0.04, ab.min.z + (ab.max.z - ab.min.z) * 0.05));
    W.cupW = () => piv.localToWorld(cupL.clone()); W.catArm = (k2) => { piv.rotation.x = 1.5 * k2; piv.updateMatrixWorld(true); };
    W.trigW = () => at(k, CAT.x + 0.5, DECK + 0.45, CAT.z - 1.3);
    W.catArm(1); W.cupRel = W.cupW().clone(); W.catArm(0);
    spot(k, '#ffdcb0', [14, 26, 30], [0, DECK, 4], qn('skey', 700), { angle: 0.7, dist: 90 });
  }
  // ---- the SKY: cloud banks along the chunk's path
  { const k = 'sky'; setG(k);
    const cm = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 1, emissive: '#c8d8ee', emissiveIntensity: 0.25 });
    for (let i = 0; i < 40; i++) { const g = new THREE.Group(); for (let j = 0; j < 5; j++) { const s2 = new THREE.Mesh(new THREE.SphereGeometry((2 + 2 * hash(i * 7 + j)) * S, 12, 8), cm); s2.position.set((j - 2) * 2.4 * S, hash(i + j) * 1.2 * S, (hash(i * 3 + j) - 0.5) * 2 * S); s2.scale.y = 0.6; g.add(s2); }
      g.position.copy(at(k, (hash(i + 1) - 0.5) * 70, 18 + 22 * hash(i + 2), -60 + 120 * hash(i + 3))); if (Math.abs(g.position.x / S - ORG.sky[0]) < 8 && Math.abs(g.position.y / S - 31) < 7) g.position.x += 18 * S; W.sets[k].add(g); }
    spot(k, '#ffdcb0', [20, 70, 0], [0, 30, 0], 0, { shadow: false });
  }
  // ---- props
  W.reactor = prop(SF.reactor()); W.trophy = prop(SF.trophy(0.62)); W.rose = prop(SF.rosette('#1f5ae0', '1ST'));
  W.cap = prop(SF.nasaCap()); W.badge = prop(SF.badge());
  W.chunk = prop(SF.iceChunk(2.0, CHUNK_H, 3));
  W.rope = prop(ropeLine());
  W.bolt = prop(new THREE.Mesh(new THREE.CylinderGeometry(0.06 * S, 0.06 * S, 1, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#c8f8ff', transparent: true, opacity: 0.9, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false })));
  W.boomL = new THREE.PointLight('#ff8a2a', 0, 40 * S, 1.6); scene.add(W.boomL);
  // ---- villagers: the judge, students on the bleachers, the sailors
  const avH = 1.68 * S * LSC / 1.1;
  W.vill = VILL.map((id) => { const v = makeVillager(id, { unit: 0.8 * avH }); scene.add(v.root); v.root.visible = false; return v; });
  W.judge = W.vill[0];
  W.studs = [[1, 1, -4.0], [2, 2, -2.2], [3, 1, 2.6], [4, 3, 3.6]].map(([vi, tier, z]) => ({ v: W.vill[vi], p: Lg(BLEACH_X - 0.42 - 0.85 * tier - 0.05, 0, z), h: 0.45 * (tier + 1) + 0.03, yaw: Math.PI / 2, sit: true }));
  W.sail = [[5, 4.0, -2.5, -2.2], [6, -4.2, -8.0, 0.7]].map(([vi, x, z, yaw]) => ({ v: W.vill[vi], p: Ls(x, DECK, z), yaw }));
  W.ext = [{ c: W.luffy, p: Lg(-5.8, 0, -4.9), yaw: 0.15 }, { c: W.yuji, p: Lg(5.6, 0, -4.9), yaw: -0.2 }];
  // ---- motion precomputes
  W.blastAt = blastAt; W.geyserAt = geyserAt; W.skipAt = skipAt; W.chunkFly = chunkFly; W.skyAt = skyAt;
  { let tb = T.blast; while (tb < T.wall + 0.15 && blastAt(tb).p.x > Lg(BLEACH_X, 0, 0).x) tb += 1 / 240; T.bHit = tb; while (tb < T.wall + 0.3 && blastAt(tb).p.x > Lg(-11.8, 0, 0).x) tb += 1 / 240; T.wHit = tb; }
  { const x = 1.5, hy = DECK + 0.36; W.restD = Ls(x, DECK, -6.6); W.restYaw = 0.35;
    W.hops = [{ t: T.d0, p: Ls(x, hy, 19), pitch: 1.45 }, { t: T.d1, p: Ls(x, hy, 12.5), pitch: 1.45 + 2 * Math.PI, arc: 1.6 * S }, { t: T.d2, p: Ls(x, hy, 6.5), pitch: 1.45 + 2 * Math.PI, arc: 1.1 * S }, { t: T.d3, p: Ls(x, hy, -0.5), pitch: 1.5 + 4 * Math.PI, arc: 0.9 * S, slide: Ls(x, hy, -6.6).sub(Ls(x, hy, -0.5)) }]; }
  // ---- effects
  W.sparks = TB.sparks(scene, 400); W.dust = TB.dustSprites(scene, 300); W.debris = TB.debris(scene, 600);
  W.fire = B.fireSprites(scene, 420); W.smoke = B.smokeSprites(scene, 220);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; }); W.props.forEach((o) => { o.visible = true; }); W.vill.forEach((v) => { v.root.visible = true; }); W.cast.forEach((c) => { c.root.visible = true; });
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep869 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, x]) => typeof x === 'number').map(([k, x]) => [k, +(+x).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, 1.0, T);
}

// a rope from the catapult's trigger to your hands: a sagging tube rebuilt each frame (ep776's)
function ropeLine() {
  const g = new THREE.Group(); const mat = new THREE.MeshStandardMaterial({ color: '#b8925a', roughness: 0.9 }); let m = null;
  g.set = (a, b) => { const mid = a.clone().lerp(b, 0.5); mid.y -= 0.12 * S; const curve = new THREE.QuadraticBezierCurve3(a, mid, b); if (m) { g.remove(m); m.geometry.dispose(); }
    m = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.012 * S, 6, false), mat); m.castShadow = true; g.add(m); g.visible = true; };
  return g;
}
