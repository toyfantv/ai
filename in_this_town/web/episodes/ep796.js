// OddTilt remake: "How you stopped rain putting out your fire!" (YouTube Short x83T5LIy2G4), 39.1 s, 9:16, on the reference's
// own audio. A caveman's fire keeps going out in the rain: a roof (the wind blows the rain in from the side), log walls (the
// smoke fills the room and his tall friend suffocates), a stone chimney ("Genius!": a grey world, him and the fire in colour),
// rain down the chimney, a little roof on it ("Clever!": the little roof in colour), the wind blows it off, ropes tie it
// down, the storm pulls the whole yard out of the ground (impact frame), a rocket is built under it and launched into space
// (impact frame on the ignition), there's no air (a red world, him in colour, gasping), a glass dome pumped full of air: the
// fire finally stays dry.
// Set: engine/fire796.js (Polyfork Prehistoric Valley + Space Base parts, code-built shelter / rocket / dome); the cast are real
// Roblox avatars dressed as cavemen (tools/ep796/caveman.py). AAA VFX (engine/vfxkit): optical shockwaves on every slam, the
// launch's ground vortex + exhaust beam, lightning, the glass dome's fresnel shell, two impact frames. Ponlai: the storm sky
// plate + the ponlook finish (height fog as rain haze). Rain: instanced streaks, culled under the roof and inside the walls.
// Anti-ghosting: on/off events (impact frames, pops, cuts) use the frame's own time tq; camera shake is keyed on tq.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)   ?norain=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, mixP, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlaifx.js';
import { loadPlate } from '../engine/nightglass.js';
import { smoke } from '../engine/inventcar.js';
import { flames, drips } from '../engine/dryer721.js';
import { globe } from '../engine/rowed767.js';
import { splashes } from '../engine/castle781.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadSet796, world, worldAt, island, crater, rocket, dome, pump, hose, rope, rain, ripples, embers,
  HALF, EAVE, APEX, CH_Y0, CH_Y1, CAP_Y, STAKE, ISL_Y, CHUNK_R } from '../engine/fire796.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93, QT = QS * 1.13;      // the tall friend is 13 % taller
const YOU = 'farm_caveman_ug', PAL = 'farm_caveman_tall';
const SPACE = v3(0, 3000, 0);         // the island's place in space (high: the height fog is nil up there)
const ENV_RAIN = { ...DAY, ...P({ top: '#41555f', horizon: '#93a3ab', haze: '#8796a0', sunColor: '#e3e9ef', hemiSky: '#b4c4d2', hemiGround: '#55653c' }),
  sunDir: v3(0.45, 0.75, 0.5), sunI: 1.55, sunDisc: 0, hemiI: 1.0, amb: 0.2, envI: 0.5, exposure: 1.05, bloom: 0.04, vig: 0, saturation: 1.16, contrast: 1.06,
  clarity: 0.3, bounce: 0.4, fogNear: 300, fogFar: 2400, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENV_STORM = { ...ENV_RAIN, ...P({ top: '#2a3842', horizon: '#6c7c86', haze: '#64727c', sunColor: '#cfd8e2', hemiSky: '#8d9db0' }), sunI: 1.1, hemiI: 0.85, exposure: 1.0 };
const ENV_SPACE = { ...DAY, ...P({ top: '#000004', horizon: '#01020a', haze: '#000000', sunColor: '#fff4e4', hemiSky: '#1b2b46', hemiGround: '#2d5c9c' }),
  sunDir: v3(0.7, 0.42, 0.55), sunI: 3.4, sunDisc: 0, hemiI: 0.5, amb: 0.05, envI: 0.35, exposure: 1.05, bloom: 0.06, vig: 0, saturation: 1.12, contrast: 1.08,
  clarity: 0.3, bounce: 0.3, fogNear: 1e5, fogFar: 2e5, stars: 1, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep781; per-character scale c.q) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * c.q, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, sd, T, pole0 = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole0.clone().addScaledVector(dir, -pole0.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * c.q, thigh: c.J.thigh * c.q, shin: c.J.shin * c.q, foot: c.hipY * c.q - (c.J.thigh + c.J.shin) * c.q }; }
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph), a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  c.hips.position.y = (m.foot + m.thigh * Math.cos(Math.abs(a0)) + m.shin * Math.cos(k0 - Math.abs(a0)) + Math.abs(Math.cos(ph)) * amp * 0.12) / c.q;
}
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));

// ---- the timeline (seconds; the reference's word times) ----
const T = {
  out1: 1.0, tap: [2.2, 3.5],
  posts: 3.85, roofDrop: [4.25, 4.52], relight1: 5.0,
  gust1: [5.44, 7.55], out2: 6.85,
  walls: [7.8, 8.75], relight2: 9.05,
  smoke: [9.44, 14.4], cough: [10.3, 11.45], collapse: [11.45, 11.92],
  chim: [12.8, 13.85], smokeOut: 13.95,
  genius: [14.82, 15.74],
  rainIn: [16.2, 18.05], out3: 18.1,
  capDrop: [19.28, 19.52], relight3: 20.1,
  clever: [20.98, 21.86],
  gust2: [21.86, 24.0], capOff: 23.45, capBack: [24.05, 24.33], ropes: [24.5, 25.1],
  storm: [25.68, 28.84], bolts: [25.95, 26.72, 27.18], rip: 27.34, rise: [27.34, 28.8],
  build: [29.15, 30.05], ignite: 30.32, lift: 30.36,
  space: 31.72, noair: [32.3, 33.46], out4: 32.4,
  ribs: [33.9, 34.55], glass: [34.5, 35.1], pumpOn: [35.25, 36.9],
  relight4: 37.3, end: 39.1,
};
const IMPACT = [{ f: Math.round(T.rip * 60), mode: 3, n: 2 }, { f: Math.round(T.ignite * 60), mode: 2, n: 2 }];
const UG0 = v3(4.6, 0.06, 2.8), TALL0 = v3(4.0, 0.06, -5.6);
const WIND = (t) => Math.max(0.25, smooth(T.gust1[0], T.gust1[0] + 0.3, t) * (1 - smooth(T.gust1[1] - 0.3, T.gust1[1], t)), smooth(T.gust2[0], T.gust2[0] + 0.3, t) * (1 - smooth(T.gust2[1] - 0.2, T.gust2[1], t)) * 1.1, smooth(T.storm[0] - 0.2, T.storm[0] + 0.4, t) * (1 - smooth(T.space - 0.3, T.space, t)) * 1.6);
const SPACE_ON = (t) => t >= T.space;

// the fire's amount (0 out .. 1, 1.6 = roaring)
function fireAmt(t) {
  if (t < T.out1) return 1;
  if (t < T.out1 + 0.3) return 1 - easeOut(arc(t, T.out1, T.out1 + 0.3));
  if (t < T.relight1) return 0;
  if (t < T.out2) return easeOut(arc(t, T.relight1, T.relight1 + 0.25)) * (1 - 0.35 * smooth(T.gust1[0], T.out2, t) * (0.5 + 0.5 * Math.sin(t * 25)));
  if (t < T.out2 + 0.25) return 0.6 * (1 - arc(t, T.out2, T.out2 + 0.25));
  if (t < T.relight2) return 0;
  if (t < T.out3) return easeOut(arc(t, T.relight2, T.relight2 + 0.25)) * (1 - 0.4 * smooth(T.rainIn[0] + 0.6, T.out3, t) * (0.5 + 0.5 * Math.sin(t * 31)));
  if (t < T.out3 + 0.25) return 0.55 * (1 - arc(t, T.out3, T.out3 + 0.25));
  if (t < T.relight3) return 0;
  if (t < T.out4) return easeOut(arc(t, T.relight3, T.relight3 + 0.25));
  if (t < T.out4 + 0.5) return 1 - arc(t, T.out4, T.out4 + 0.5);
  if (t < T.relight4) return 0;
  return lerp(0, 1.6, easeOut(arc(t, T.relight4, T.relight4 + 0.3))) - 0.25 * smooth(T.relight4 + 0.4, T.relight4 + 1.2, t);
}
const OUTS = [T.out1, T.out2, T.out3];

// ---- you (Ug) ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true;
  let fc = 'neutral', look = v3(0, 1.5, 0), ar = [null, null], pole0 = [v3(0, -1, 0.4), v3(0, -1, 0.4)], crouch = 0;
  const fireW = () => W.isl.localToWorld(v3(0, 1.4, 0));
  c.root.position.copy(UG0); c.root.rotation.y = yawTo(UG0, v3(0, 0, 0));
  look = fireW();
  if (t < 1.78) {                                                    // A: hands out over the fire, it goes out
    const out = smooth(T.out1 - 0.1, T.out1 + 0.2, t);
    for (const s of [0, 1]) ar[s] = lp3(side(c, s, 0.55, 3.3, 1.9), side(c, s, 0.9, 2.7, 0.5), out);
    c.torso.rotation.x = 0.18 * (1 - out);
    fc = t < T.out1 ? 'nervous' : 'sad';
  } else if (t < T.posts - 0.1) {                                     // B: "genius": taps his temple
    const tap = t > T.tap[0] && t < T.tap[1] ? Math.abs(Math.sin((t - T.tap[0]) * 9)) : 0, up = smooth(T.tap[0] - 0.25, T.tap[0], t) * (1 - smooth(T.tap[1], T.tap[1] + 0.2, t));
    ar[1] = lp3(side(c, 1, 0.9, 2.7, 0.4), side(c, 1, 0.82, 5.15, 0.55 + 0.18 * tap), up); pole0[1] = v3(1, -0.4, 0);
    ar[0] = side(c, 0, 0.9, 2.7, 0.35);
    fc = t < T.tap[0] ? 'smirk' : 'smug'; look = W.cam.position.clone();
  } else if (t < T.gust1[0]) {                                        // C: looks up as the roof drops, the fire relit
    look = t < T.relight1 - 0.2 ? W.isl.localToWorld(v3(0, 12, 0)) : fireW();
    fc = t < T.roofDrop[1] ? 'surprised' : t < T.relight1 ? 'focused' : 'happy';
    for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.7, 0.35);
    if (t > T.relight1 - 0.3 && t < T.relight1 + 0.2) ar[0] = side(c, 0, 0.6, 2.6, 2.0);   // a spark struck into it
  } else if (t < T.gust1[1]) {                                        // D: the side wind: an arm up against it, leaning in
    const g = smooth(T.gust1[0], T.gust1[0] + 0.3, t);
    c.torso.rotation.x = 0.12 * g; c.torso.rotation.z = -0.1 * g;
    ar[1] = lp3(side(c, 1, 0.9, 2.7, 0.35), side(c, 1, 0.35, 5.4, 1.1), g); ar[0] = lp3(side(c, 0, 0.9, 2.7, 0.35), side(c, 0, 0.7, 3.4, 1.7), g);
    fc = t < T.out2 ? 'pain' : 'sad';
  } else if (t < T.smoke[0]) {                                        // E: the walls rise round him
    look = t < T.walls[1] ? W.isl.localToWorld(v3(-6, 5, -8 + 16 * arc(t, T.walls[0], T.walls[1]))) : fireW();
    fc = t < T.walls[1] ? 'surprised' : 'smug';
    for (const s of [0, 1]) ar[s] = side(c, s, -0.35, 3.25, 1.0);   // arms crossed
  } else if (t < T.chim[0]) {                                         // F: smoke: coughs, watches the friend go down
    const k = Math.abs(Math.sin(t * 7)) * smooth(10.0, 10.4, t);
    ar[1] = side(c, 1, 0.3, 4.6 + 0.1 * k, 1.0); pole0[1] = v3(1, -0.3, 0);
    ar[0] = side(c, 0, 0.9, 2.7, 0.35);
    c.torso.rotation.x = 0.08 + 0.1 * k;
    look = t > T.collapse[0] - 0.3 ? H(W.pal) : fireW(); fc = t < T.collapse[0] ? 'pain' : 'shocked';
  } else if (t < T.genius[0]) {                                       // G: the chimney: looks up into it
    look = W.isl.localToWorld(v3(0, 12, 0)); fc = t < T.smokeOut ? 'focused' : 'happy';
    for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.7, 0.35);
  } else if (t < T.rainIn[0] - 0.4) {                                 // H: "Genius!": both arms up
    const up = smooth(T.genius[0] - 0.05, T.genius[0] + 0.15, t);
    for (const s of [0, 1]) ar[s] = lp3(side(c, s, 0.9, 2.7, 0.35), side(c, s, 1.5, 7.3 + 0.25 * Math.sin(t * 14 + s), 0.3), up);
    fc = 'laugh'; look = W.cam.position.clone();
  } else if (t < T.capDrop[0]) {                                      // I: drips down the chimney, the fire goes out
    look = t < T.out3 ? W.isl.localToWorld(v3(0, 9, 0)) : fireW();
    fc = t < 17.2 ? 'suspicious' : t < T.out3 ? 'nervous' : 'angry';
    for (const s of [0, 1]) ar[s] = t < T.out3 ? side(c, s, 0.9, 2.7, 0.35) : side(c, s, 1.2, 3.0 + 0.4 * Math.abs(Math.sin(t * 9)), 0.6);   // fists shaking
  } else if (t < T.storm[0]) {                                        // J-M: the little roof, relit; the wind; ropes
    look = t < T.relight3 ? W.isl.localToWorld(v3(0, 9, 0)) : fireW(); fc = t < T.relight3 ? 'focused' : t < T.gust2[0] ? 'smug' : t < T.capBack[0] ? 'nervous' : 'smirk';
    for (const s of [0, 1]) ar[s] = t < T.gust2[0] ? side(c, s, -0.35, 3.25, 1.0) : side(c, s, 0.9, 2.7, 0.35);
  } else if (t < T.build[0]) {                                        // N: the storm tears the ground up: crouched, hands over his head
    crouch = 0.42 * smooth(T.storm[0], T.storm[0] + 0.3, t);
    const sh = Math.sin(t * 30) * 0.05;
    for (const s of [0, 1]) { ar[s] = side(c, s, 0.45, 4.6 + sh, 0.4); pole0[s] = v3(0.6, 0.2, 0.6); }
    c.torso.rotation.x = 0.25 * crouch / 0.42;
    fc = 'terrified'; look = W.isl.localToWorld(v3(0, 12, 0));
  } else if (t < T.space) {                                           // O: the rocket, the launch
    crouch = 0.42 * (1 - smooth(T.build[0], T.build[0] + 0.3, t)) + 0.25 * smooth(T.ignite - 0.05, T.ignite + 0.1, t);
    for (const s of [0, 1]) ar[s] = t < T.ignite ? side(c, s, 1.0, 3.4, 0.5) : side(c, s, 1.6, 5.8 + 0.2 * Math.sin(t * 40 + s), 0.4);
    fc = t < T.ignite ? 'surprised' : 'scream';
  } else if (t < T.glass[1]) {                                        // P: no air: hands at his throat, gasping
    const g = smooth(T.noair[0], T.noair[0] + 0.25, t), rel = smooth(T.glass[1] - 0.2, T.glass[1], t);
    for (const s of [0, 1]) { ar[s] = lp3(side(c, s, 0.9, 2.7, 0.35), side(c, s, 0.3, 3.85, 0.55), g * (1 - rel)); pole0[s] = v3(1, -0.3, 0); }
    c.torso.rotation.x = 0.12 * g * (1 - rel) + 0.06 * Math.sin(t * 12) * g * (1 - rel);
    fc = t < T.noair[0] ? 'surprised' : t < T.ribs[0] ? 'pain' : 'gasp';
    look = t < T.ribs[0] ? W.cam.position.clone() : W.isl.localToWorld(v3(0, 16, 6));
  } else if (t < T.relight4 - 0.1) {                                  // Q: breathes again, watches the pump
    const br = Math.sin((t - T.glass[1]) * 3.2) * 0.5 + 0.5;
    c.torso.rotation.x = -0.08 * br;
    for (const s of [0, 1]) ar[s] = side(c, s, 0.9 + 0.2 * br, 2.8, 0.35);
    fc = 'happy'; look = W.isl.localToWorld(v3(12, 2, 8));
  } else {                                                            // R: the fire roars: arms up
    const up = smooth(T.relight4 + 0.05, T.relight4 + 0.25, t);
    for (const s of [0, 1]) ar[s] = lp3(side(c, s, 0.9, 2.7, 0.35), side(c, s, 1.5, 7.3 + 0.3 * Math.sin(t * 13 + s * 2), 0.3), up);
    fc = t < T.relight4 + 0.1 ? 'surprised' : 'laugh'; look = W.cam.position.clone();
  }
  legs(c, 0, 0, crouch);
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole0[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.2);
}

// ---- the tall friend ----
function posePal(t) {
  const c = W.pal; rs(c); c.root.visible = true;
  let fc = 'neutral', look = W.isl.localToWorld(v3(0, 1.5, 0)), ar = [null, null], pole0 = [v3(0, -1, 0.4), v3(0, -1, 0.4)];
  c.root.position.copy(TALL0); c.root.rotation.y = yawTo(TALL0, v3(0, 0, 0)) + 0.25;
  if (t < T.cough[0]) {
    fc = t < T.out1 + 0.1 ? 'neutral' : t < T.relight1 ? 'sad' : t < T.gust1[0] ? 'happy' : t < T.relight2 ? 'skeptic' : 'happy';
    if (t > T.gust1[0] && t < T.gust1[1]) { const g = smooth(T.gust1[0], T.gust1[0] + 0.3, t); ar[0] = lp3(side(c, 0, 0.9, 2.6, 0.3), side(c, 0, 0.4, 5.5, 1.2), g); c.torso.rotation.x = 0.1 * g; fc = 'pain'; }
    if (t > T.smoke[0]) { look = W.isl.localToWorld(v3(0, 8, 0)); fc = 'skeptic'; }
    legs(c, 0, 0);
  } else if (t < T.collapse[0]) {                                     // coughing, bent over, swaying
    const k = Math.abs(Math.sin((t - T.cough[0]) * 9)), sw = smooth(11.0, T.collapse[0], t);
    c.torso.rotation.x = 0.25 + 0.15 * k; c.root.rotation.z = 0.08 * Math.sin(t * 5) * sw;
    ar[1] = side(c, 1, 0.25, 4.9 + 0.1 * k, 1.05); pole0[1] = v3(1, -0.3, 0);
    ar[0] = side(c, 0, 0.6, 3.9, 0.9);
    fc = 'pain'; legs(c, 0, 0, 0.08 * sw);
  } else {                                                            // keels over sideways (to -x) and lies there
    const u = easeInOut(arc(t, T.collapse[0], T.collapse[1])), bounce = t > T.collapse[1] ? Math.exp(-(t - T.collapse[1]) * 12) * Math.abs(Math.sin((t - T.collapse[1]) * 26)) * 0.12 : 0;
    c.root.rotation.z = lerp(0.08, Math.PI / 2 - 0.05, u) - bounce;
    c.root.position.y = TALL0.y + W.palLift * u;
    legs(c, 0, 0);
    for (const s of [0, 1]) ar[s] = side(c, s, 1.0 + 0.4 * s, 2.9, 0.5 + 0.4 * u);
    fc = t < T.collapse[1] ? 'dizzy' : 'dizzy';
    look = null;
  }
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole0[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.7);
  face(c, fc, t, 0.6, { closed: fc === 'dizzy' });
}

// ---- the island's transform: on the ground, torn up, hovering on the rocket, launched, in space ----
function islAt(t, tq) {
  const g = W.isl;
  g.rotation.set(0, 0, 0); g.position.set(0, 0, 0);
  if (t >= T.rip && t < T.lift) {
    const u = easeInOut(arc(t, T.rise[0], T.rise[1]));
    const shudder = (1 - u) * 0.18 * noise1(tq * 31);
    g.position.y = ISL_Y * u + Math.sin((t - T.rip) * 2.2) * 0.4 * u + shudder;
    g.rotation.z = 0.05 * Math.sin((t - T.rip) * 1.7) * (1 - smooth(T.build[0], T.build[1], t)); g.rotation.x = 0.04 * Math.sin((t - T.rip) * 1.3 + 1) * (1 - smooth(T.build[0], T.build[1], t));
    if (t >= T.build[1]) g.position.y = ISL_Y + 0.15 * noise1(tq * 40) * smooth(T.ignite - 0.35, T.ignite, t);
  } else if (t >= T.lift && t < T.space) {
    const a = t - T.lift; g.position.y = ISL_Y + 0.5 * 70 * a * a + 4 * a; g.position.x = 0.15 * noise1(tq * 40);
  } else if (t >= T.space) {
    g.position.copy(SPACE).add(v3(0, Math.sin(t * 0.7) * 0.4, 0)); g.rotation.y = (t - T.space) * 0.06; g.rotation.z = 0.02 * Math.sin(t * 0.5);
  }
  g.updateMatrixWorld(true);
}

// ---- the set at t ----
function setAt(t, tq) {
  const g = W.isl, ud = g.userData;
  // posts: drop in one by one from above, slam
  ud.posts.forEach((p, i) => { const t0 = T.posts + i * 0.08, a = t - t0; p.visible = tq >= t0 - 0.25; const d = 0.25; p.position.y = a < 0 ? 18 * Math.pow(-a / d, 2) : 0; p.scale.y = a > 0 && a < 0.2 ? 1 - 0.12 * Math.sin(a / 0.2 * Math.PI) : 1; });
  // the roof: drops onto the posts
  { const a = t - T.roofDrop[0], d = T.roofDrop[1] - T.roofDrop[0]; ud.roof.visible = tq >= T.roofDrop[0] - 0.4; ud.roof.position.y = EAVE + (a < d ? 30 * Math.pow(1 - clamp(a / d), 2) * (a < 0 ? 1 + (-a) * 2 : 1) : 0); const b = t - T.roofDrop[1]; ud.roof.scale.set(1, b > 0 && b < 0.25 ? 1 - 0.15 * Math.sin(b / 0.25 * Math.PI) : 1, 1); }
  // walls: each log rises out of the ground, the sides one after another
  ud.walls.forEach((im, si) => {
    const M = new THREE.Matrix4(), Mt = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let k = 0;
    im.userData.logs.forEach((L, i) => {
      if (im.userData.door && Math.abs(L.s) < 2.4) { M.makeScale(0, 0, 0); im.setMatrixAt(i, M); im.userData.tips.setMatrixAt(i, M); return; }
      const t0 = T.walls[0] + si * 0.17 + (i / im.userData.logs.length) * 0.32, u = clamp((t - t0) / 0.2), h = L.h * (u < 1 ? easeOut(u) : 1 + 0.04 * Math.exp(-(t - t0 - 0.2) * 14) * Math.cos((t - t0 - 0.2) * 30));
      const x = im.userData.along === 'x' ? im.userData.sgn * HALF : L.s, z = im.userData.along === 'x' ? L.s : im.userData.sgn * HALF;
      e.set(L.tilt, L.rot, 0); q.setFromEuler(e);
      M.compose(v3(x, 0, z), q, v3(1, Math.max(1e-4, h), 1)); im.setMatrixAt(i, M);
      Mt.compose(v3(x, Math.max(1e-4, h), z), q, v3(1, 1, 1).multiplyScalar(u > 0 ? 1 : 1e-4)); im.userData.tips.setMatrixAt(i, Mt); k++;
    });
    im.instanceMatrix.needsUpdate = true; im.userData.tips.instanceMatrix.needsUpdate = true;
    im.visible = im.userData.tips.visible = t > T.walls[0] - 0.1;
  });
  // the chimney: rings stacked bottom to top
  { const rings = ud.chim.userData.rings, n = rings.length; ud.chim.visible = t > T.chim[0] - 0.05;
    rings.forEach((r, i) => { const t0 = T.chim[0] + i / n * (T.chim[1] - T.chim[0] - 0.12); r.visible = tq >= t0; const a = t - t0; r.scale.setScalar(Math.max(1e-4, pop(a, 0.1, 1.15))); });
    ud.chim.userData.flue.visible = t > T.chim[1]; ud.chim.userData.hood.scale.setScalar(Math.max(1e-4, pop(t - T.chim[0], 0.14, 1.1))); }
  // the little roof: drops on, blows off (tumbling away downwind), comes back, tied down
  { const c = ud.cap; c.visible = false; c.rotation.set(0, 0, 0); c.position.set(0, CAP_Y, 0);
    if (tq >= T.capDrop[0] - 0.3 && t < T.capOff) {
      c.visible = true; const a = t - T.capDrop[0], d = T.capDrop[1] - T.capDrop[0];
      c.position.y = CAP_Y + (a < d ? 14 * Math.pow(1 - clamp(a / d), 2) * (a < 0 ? 1 - a * 3 : 1) : 0);
      if (t > T.gust2[0] + 0.4) { const r = smooth(T.gust2[0] + 0.4, T.capOff, t); c.rotation.z = 0.12 * r * Math.sin(t * 38); c.position.y += 0.35 * r * Math.abs(Math.sin(t * 31)); }
    } else if (t >= T.capOff && t < T.capBack[0]) {
      const a = t - T.capOff; c.visible = true; c.position.set(-28 * a - 6 * a * a, CAP_Y + 9 * a - 4 * a * a, 3 * a); c.rotation.set(2.5 * a, 1.2 * a, 5.5 * a);   // the wind blows to -x
    } else if (t >= T.capBack[0]) {
      const a = t - T.capBack[0], d = T.capBack[1] - T.capBack[0]; c.visible = tq >= T.capBack[0];
      c.position.y = CAP_Y + (a < d ? 14 * Math.pow(1 - clamp(a / d), 2) : 0);
      if (t > T.storm[0]) c.rotation.z = 0.04 * Math.sin(t * 30) * WIND(t);
    } }
  // stakes: hammered in as each rope arrives, torn out with the chunk (they ride with it)
  ud.stakes.forEach((s, i) => { const t0 = T.ropes[1] - 0.12 + i * 0.05; s.visible = tq >= t0; s.scale.setScalar(Math.max(1e-4, pop(t - t0, 0.1, 1.2))); });
  // ropes: shoot from the little roof's corners to the stakes, taut; whipping in the storm
  ud.cap.updateMatrixWorld(true);
  W.ropes.forEach((r, i) => {
    if (t < T.ropes[0] || !ud.cap.visible || t > T.space + 5) { r.set(v3(), v3(), 0, 0); return; }
    const a = ud.cap.localToWorld(ud.cap.userData.corners[i].clone()), st = ud.stakes[i]; st.updateMatrixWorld(true); const b = st.localToWorld(v3(0, 1.4, 0));
    const fr = easeOut(arc(t, T.ropes[0] + i * 0.06, T.ropes[1] + i * 0.06));
    r.set(a, b, (t < T.ropes[1] ? 1.2 : 0.4) + (t > T.storm[0] ? 0.35 * Math.sin(t * 22 + i) * WIND(t) : 0), fr);
  });
  // the chunk's torn underside, the crater, the rocket
  ud.under.visible = t >= T.rip && t < T.build[0] + 0.3; ud.under.scale.set(1, Math.max(1e-3, 1 - smooth(T.build[0] - 0.05, T.build[0] + 0.3, t)), 1);
  W.crater.visible = t >= T.rip && t < T.space;
  W.rocket.visible = t >= T.build[0] - 0.05;
  W.rocket.userData.parts.forEach((p) => { const t0 = T.build[0] + p.userData.order * 0.16; const a = t - t0; p.visible = tq >= t0; p.scale.setScalar(Math.max(1e-4, pop(a, 0.12, 1.12))); });
  // the dome + the pump (space)
  { const D = W.dome, on = t >= T.ribs[0]; D.visible = on;
    if (on) {
      D.userData.ribs.forEach((m) => { const u = clamp((t - T.ribs[0] - m.userData.delay) / 0.35); m.visible = u > 0; m.geometry.setDrawRange(0, Math.floor(m.userData.full * easeOut(u) / 3) * 3); });
      D.userData.base.scale.setScalar(Math.max(1e-3, easeOut(arc(t, T.ribs[0] - 0.1, T.ribs[0] + 0.2))));
      const gl = D.userData.glass, gu = gl.material.uniforms; gl.visible = t > T.glass[0]; gu.uTime.value = t; gu.uOpacity.value = 0.55 * easeOut(arc(t, T.glass[0], T.glass[1])) + 0.35 * Math.exp(-Math.max(0, t - T.glass[0]) * 4) * (t > T.glass[0] ? 1 : 0);
    }
    W.pump.visible = t >= T.glass[0]; W.pump.scale.setScalar(Math.max(1e-4, pop(t - T.glass[0] - 0.1, 0.15, 1.15)));
    W.hose.visible = W.vent.visible = W.pump.visible;
    if (W.pump.visible) { const pb = T.pumpOn[0] < t && t < T.pumpOn[1] ? Math.sin((t - T.pumpOn[0]) * 18) : 0; W.pump.userData.big.scale.set(1, 1 + 0.04 * pb, 1).multiplyScalar(0.5 * 3.4); }
  }
  // fire
  const fa = fireAmt(t), fpos = v3(0, 0.55, 0);
  W.flames.set(t, Math.min(1, fa), fpos, 2.2 * (fa > 1 ? fa : 1)); W.flames2.set(t + 3.1, Math.max(0, fa - 0.2), v3(0.3, 0.5, -0.2), 1.5 * (fa > 1 ? fa : 1));
  W.embers.set(t, Math.min(1, fa), (WIND(t) - 0.25) * (t > T.walls[1] && t < T.rip ? 0 : 1), fa > 1 ? 14 : 8);
  W.fireLight.intensity = (38 + 26 * fa) * fa * (0.85 + 0.25 * noise1(t * 9)); W.fireLight.position.set(0, 2.2, 0);
  W.isl.userData.fire.traverse(() => {});
  // the world: sway, dinosaurs; hide the ground world in space
  const space = SPACE_ON(t);
  W.worldGroup.visible = !space; W.crater.visible = W.crater.visible && !space;
  worldAt(W.world, t, WIND(t));
  W.earth.visible = space; W.earth.u.uT.value = t; W.earth.rotation.y = t * 0.01;
  if (W.skyPlate) W.skyPlate.visible = !space;
  // the launch: exhaust (flames at each nozzle + the beam), engine glow in space
  const ex = t < T.ignite - 0.4 ? 0 : t < T.ignite ? 0.15 * arc(t, T.ignite - 0.4, T.ignite) : t < T.space ? 1 : 0.0;
  W.rocket.updateMatrixWorld(true);
  W.exFlames.forEach((f, i) => { const n = W.rocket.userData.nozzles[i]; f.set(t * 1.6 + i, ex, W.rocket.localToWorld(n.clone().add(v3(0, -0.6, 0))), i === 0 ? 7 : 3.2); f.rotation.x = Math.PI; });
  { const b = W.beam; b.visible = ex > 0.5; if (b.visible) { const n = W.rocket.localToWorld(v3(0, -21, 0)); b.position.copy(n); b.lookAt(n.clone().add(v3(0, -1, 0))); b.scale.set(1, 1, 26 + 6 * noise1(tq * 20)); b.material.uniforms.uTime.value = t; b.material.uniforms.uOpacity.value = 0.9; } }
  { const v = W.vortex, a = t - T.ignite; v.visible = a > 0 && a < 1.6 && !space; if (v.visible) { v.position.set(0, 0.25, 0); const u = v.material.uniforms; u.uTime.value = t; u.uOpacity.value = 1 - smooth(0.6, 1.6, a); u.uDissolve.value = smooth(0.5, 1.6, a); v.scale.setScalar(0.4 + 1.6 * easeOut(clamp(a / 0.8))); v.rotation.y = -t * 2; } }
  // the hose from the big tank to a vent in the floor's edge
}

// ---- effects lists (pure in t) ----
function fx(t, tq) {
  const sl = [], sp = [], dirt = [], dr = [];
  const L = (x, y, z) => W.isl.localToWorld(v3(x, y, z));
  const emit = (t0, t1, rate, fn, list = sl) => { const a = Math.max(t0, t - 4.0), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) list.push(s); } };
  const space = SPACE_ON(t), wind = WIND(t), wx = (wind - 0.25) * 6;
  // steam where the fire dies
  for (const to of OUTS) if (t > to - 0.1 && t < to + 3) for (let j = 0; j < 14; j++) sl.push({ t0: to + j * 0.03, pos: L((R1(j) - 0.5) * 1.6, 1.2, (R1(j + 5) - 0.5) * 1.6), vel: v3((R1(j + 1) - 0.5) * 2 + wx * 0.3, 3 + R1(j + 2) * 3, (R1(j + 3) - 0.5) * 2), rise: 1.5, size: 2.2 + R1(j + 4) * 1.5, grow: 2.2, dur: 1.8, color: '#eef2f5', alpha: 0.3 });
  // a light smoke wisp off the fire (outside the walls' time)
  emit(0, T.smoke[0], 6, (t0, k) => (fireAmt(t0) > 0.3 ? { t0, pos: L((R1(k) - 0.5) * 0.8, 2.6, (R1(k + 1) - 0.5) * 0.8), vel: v3(wx * 0.8 + (R1(k + 2) - 0.5), 2.5, (R1(k + 3) - 0.5)), rise: 1.2, size: 1.6, grow: 2.4, dur: 2.2, color: '#c9c7c2', alpha: 0.28 } : null));
  // slams: dust skirts
  const skirt = (t0, at, n, r, size = 2.4, col = '#cbb89a') => { for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; sl.push({ t0, pos: at.clone().add(v3(Math.cos(a) * r, 0.4, Math.sin(a) * r)), vel: v3(Math.cos(a) * 4.5, 1.2, Math.sin(a) * 4.5), size, grow: 2, dur: 1.1, color: col, alpha: 0.5 }); } };
  W.isl.userData.posts.forEach((p, i) => skirt(T.posts + i * 0.08, L(p.position.x, 0, p.position.z), 6, 0.6, 1.8));
  for (let j = 0; j < 16; j++) { const a = j / 16 * Math.PI * 2; sl.push({ t0: T.roofDrop[1], pos: L(Math.cos(a) * 10, EAVE, Math.sin(a) * 10), vel: v3(Math.cos(a) * 5, -0.5, Math.sin(a) * 5), size: 3, grow: 2, dur: 1.2, color: '#d6c9b0', alpha: 0.45 }); }
  emit(T.walls[0], T.walls[1] + 0.3, 40, (t0, k) => { const s = k % 4, u = R1(k) * 2 - 1, sg = s % 2 ? 1 : -1; const x = s < 2 ? sg * (HALF + 0.6) : u * HALF, z = s < 2 ? u * HALF : sg * (HALF + 0.6); return { t0, pos: L(x, 0.5, z), vel: v3(s < 2 ? sg * 4 : 0, 1.5, s < 2 ? 0 : sg * 4), size: 2.2, grow: 2.2, dur: 1.2, color: '#c7b291', alpha: 0.5 }; });
  for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2; sl.push({ t0: T.capDrop[1], pos: L(Math.cos(a) * 2.6, CAP_Y + 0.4, Math.sin(a) * 2.6), vel: v3(Math.cos(a) * 3, 0.5, Math.sin(a) * 3), size: 1.5, grow: 2, dur: 0.9, color: '#d6c9b0', alpha: 0.45 }); sl.push({ t0: T.capBack[1], pos: L(Math.cos(a) * 2.6, CAP_Y + 0.4, Math.sin(a) * 2.6), vel: v3(Math.cos(a) * 3, 0.5, Math.sin(a) * 3), size: 1.5, grow: 2, dur: 0.9, color: '#d6c9b0', alpha: 0.45 }); }
  W.isl.userData.stakes.forEach((s, i) => skirt(T.ropes[1] - 0.12 + i * 0.05, L(s.position.x, 0, s.position.z), 5, 0.4, 1.4, '#a88a66'));
  // the room fills with smoke, then it's drawn up the chimney
  emit(T.smoke[0], T.smoke[1], 16, (t0, k) => {
    const up = t0 > T.smokeOut ? 1 : 0;
    return { t0, pos: L((R1(k) - 0.5) * 12, 1 + R1(k + 1) * 6, (R1(k + 2) - 0.5) * 12), vel: up ? v3(0, 8, 0) : v3((R1(k + 3) - 0.5) * 1.5, 0.6, (R1(k + 4) - 0.5) * 1.5), size: 6 + R1(k + 5) * 4, grow: 1.2, dur: up ? 0.9 : 3.6, color: R1(k + 6) < 0.5 ? '#7d7974' : '#9a9690', alpha: 0.42 * smooth(T.smoke[0], T.smoke[0] + 1.6, t0) };
  });
  // inside the room after the chimney: a thin column drawn up into the hood
  emit(T.smokeOut, T.rip, 8, (t0, k) => (fireAmt(t0) > 0.3 ? { t0, pos: L((R1(k) - 0.5) * 0.6, 2.5, (R1(k + 1) - 0.5) * 0.6), vel: v3(0, 6, 0), size: 1.4, grow: 1.8, dur: 1.2, color: '#b5b1aa', alpha: 0.3 } : null));
  // out of the chimney: puffs driven by the wind (under the little roof when it's on)
  emit(T.smokeOut, T.space, 10, (t0, k) => { if (fireAmt(t0 - 0.6) < 0.2) return null; const capOn = W.capOnAt(t0); return { t0, pos: L((R1(k) - 0.5) * 1.2, CH_Y1 + (capOn ? 1.6 : 0.8), (R1(k + 1) - 0.5) * 1.2), vel: capOn ? v3((R1(k + 2) - 0.5) * 6 + wx, 1.5, (R1(k + 3) - 0.5) * 6) : v3(wx + (R1(k + 2) - 0.5) * 1.5, 7, (R1(k + 3) - 0.5) * 1.5), rise: 1.5, size: 2.4 + R1(k + 4), grow: 2.6, dur: 2.4, color: '#d8d6d2', alpha: 0.5 }; });
  // drips down the chimney into the fire
  emit(T.rainIn[0], T.out3 + 0.3, 30, (t0, k) => ({ t0, pos: L((R1(k) - 0.5) * 1.6, CH_Y0 - 2.4, (R1(k + 1) - 0.5) * 1.6), vel: v3(0, -6, 0), dur: 0.9 }), dr);
  // the rip: dirt chunks shed from the torn edge, dust, cracks; debris in the storm
  emit(T.rip, T.build[0] + 0.2, 26, (t0, k) => { const a = R1(k) * 6.28; return { t0, at: L(Math.cos(a) * (CHUNK_R - 1), -1 - R1(k + 1) * 6, Math.sin(a) * (CHUNK_R - 1)), n: 3, speed: 2, up: 1, size: 3 + R1(k + 2) * 2, ring: false }; }, dirt);
  if (t > T.rip - 0.05 && t < T.rip + 3) { for (let j = 0; j < 28; j++) { const a = j / 28 * Math.PI * 2; sl.push({ t0: T.rip, pos: v3(Math.cos(a) * CHUNK_R, 0.8, Math.sin(a) * CHUNK_R), vel: v3(Math.cos(a) * 7, 2.5, Math.sin(a) * 7), size: 5, grow: 2.2, dur: 1.8, color: '#9c8466', alpha: 0.55 }); }
    dirt.push({ t0: T.rip, at: v3(0, 0.5, CHUNK_R), n: 40, speed: 9, up: 16, size: 3, ring: false }); dirt.push({ t0: T.rip, at: v3(CHUNK_R, 0.5, 0), n: 40, speed: 9, up: 16, size: 3, ring: false }); dirt.push({ t0: T.rip, at: v3(-CHUNK_R * 0.7, 0.5, -CHUNK_R * 0.7), n: 40, speed: 9, up: 16, size: 3, ring: false }); }
  // the rocket: vents before ignition, then a ground billow, then a trail
  emit(T.ignite - 0.45, T.ignite, 40, (t0, k) => { const n = W.rocket.userData.nozzles[k % 5]; const p = L(n.x, n.y - 0.5, n.z); return { t0, pos: p, vel: v3((R1(k) - 0.5) * 10, -3, (R1(k + 1) - 0.5) * 10), size: 3, grow: 2.4, dur: 1.2, color: '#f2f2f0', alpha: 0.6 }; });
  emit(T.ignite, T.space, 46, (t0, k) => { const a = R1(k) * 6.28, r = 4 + R1(k + 1) * 6; return { t0, pos: v3(Math.cos(a) * r, 1.5, Math.sin(a) * r), vel: v3(Math.cos(a) * (18 + R1(k + 2) * 14), 3 + R1(k + 3) * 5, Math.sin(a) * (18 + R1(k + 2) * 14)), rise: 2, size: 10 + R1(k + 4) * 8, grow: 2.2, dur: 3.2, color: R1(k + 5) < 0.3 ? '#f4d9b8' : '#f3f3f1', alpha: 0.7 }; });
  emit(T.lift, T.space, 30, (t0, k) => { const a = t0 - T.lift; const y = ISL_Y + 0.5 * 70 * a * a + 4 * a - 26; return { t0, pos: v3((R1(k) - 0.5) * 4, y, (R1(k + 1) - 0.5) * 4), vel: v3((R1(k + 2) - 0.5) * 6, -6, (R1(k + 3) - 0.5) * 6), size: 9 + R1(k + 4) * 5, grow: 2.4, dur: 3.5, color: '#f1f0ec', alpha: 0.65 }; });
  // the pump: air puffs out of the vent
  emit(T.pumpOn[0], T.pumpOn[1], 18, (t0, k) => ({ t0, pos: L(W.ventPos.x, W.ventPos.y, W.ventPos.z), vel: v3(-3 - R1(k) * 3, 2 + R1(k + 1) * 2, -2 - R1(k + 2) * 2), size: 1.2, grow: 3, dur: 0.9, color: '#ffffff', alpha: 0.4 }));
  void space; void tq;
  W.smoke.set(t, sl); W.dirt.set(t, dirt, 48); W.drips.set(t, dr); void sp;
}

// ---- lightning ----
function boltsAt(t, tq) {
  let flash = 0;
  W.bolts.forEach((b) => { b.mesh.visible = false; });
  if (t < T.storm[0] || t >= T.space) return 0;
  const aims = [v3(-60, 0, -70), v3(70, 0, -40), v3(-26, 0, 14)];
  T.bolts.forEach((t0, j) => {
    const a = tq - t0; if (a < 0 || a > 0.22) return;
    const b = W.bolts[j], seed = j * 13 + Math.floor(a * 30);
    const bot = aims[j], top = bot.clone().add(v3(12 * Math.sin(j * 2.1), 170, -10));
    b.mesh.visible = true; b.update(top, bot, { cameraPos: ctx.camera.position, seed, jitter: 0.6, widthStart: 2.4, widthEnd: 0.8 });
    flash = Math.max(flash, 1 - a / 0.22);
  });
  return flash;
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const L = (x, y, z) => W.isl.localToWorld(v3(x, y, z));
  // A: the yard in the rain: both by the dying fire
  add('open', 0, (u) => ({ pos: v3(-11 + u * 0.8, 6.0, 12.5 - u * 0.9), look: v3(2.6, 2.6, -0.8), fov: 62 }));
  // B: "genius caveman": Ug, medium, from across the fire
  add('genius1', 1.78, (u) => ({ pos: v3(-0.8 + u * 0.3, 5.0, 3.4), look: v3(4.4, 3.9, 2.7), fov: 62 }));
  // C: the roof comes down on four posts
  add('roof', 3.74, (u) => ({ pos: v3(30 - u * 2, 12 - u * 1.0, 18 - u * 1.2), look: v3(0, 6.5, 0), fov: 56 }));
  // D: the wind drives the rain in from the side (rain slants across, left to right)
  add('wind', 5.44, (u) => ({ pos: v3(-4 + u * 0.8, 5.5, 20 - u * 1), look: v3(2, 4.0, 0), fov: 58 }));
  // E: the walls rise (high, wide)
  add('walls', 7.52, (u) => ({ pos: v3(21 + u * 2, 21 - u * 1.5, 25 - u * 2), look: v3(0, 3.5, 0), fov: 56 }));
  // F: inside: the smoke fills the room, the tall friend keels over
  add('smoke', 9.44, (u) => ({ pos: v3(-7.2 + u * 0.4, 8.6, -3.2 - u * 0.3), look: v3(3.2, 2.4, -2.2), fov: 76 }));
  // G: outside, low: the chimney stacks up through the roof, the smoke pours out
  add('chimney', 12.44, (u) => ({ pos: v3(24 - u * 1.5, 9, 30 - u * 1.5), look: v3(0, 13 + u * 1.5, 0), fov: 56 }));
  // H: "Genius!": inside, Ug arms up (a grey world, him and the fire in colour)
  add('genius2', T.genius[0], (u) => ({ pos: v3(-0.8 + u * 0.2, 5.6, 3.6), look: v3(4.4, 4.6, 2.7), fov: 64 }));
  // I: the chimney's top: rain falls in
  add('chimtop', 15.78, (u) => ({ pos: v3(7.5 - u * 1.5, CH_Y1 + 6.5 - u * 1.2, 8.5 - u * 1.5), look: v3(0, CH_Y1 - 0.5, 0), fov: 52 }));
  // I2: inside: it drips down onto the fire, the fire goes out
  add('drip', 16.92, (u) => ({ pos: v3(-2.8 + u * 0.3, 4.2, 6.2), look: v3(0.8, 4.0, -0.5), fov: 66 }));
  // J: the little roof on the chimney
  add('cap', 18.8, (u) => ({ pos: v3(11 - u, CH_Y1 + 3.5, 15 - u), look: v3(0, CH_Y1 + 0.6, 0), fov: 54 }));
  // K: "Clever!": low and wide, the little roof in colour
  add('clever', T.clever[0], (u) => ({ pos: v3(21 - u * 0.6, 8.0, 28 - u * 0.8), look: v3(0, 13, 0), fov: 56 }));
  // L: the wind keeps blowing it off
  add('blow', T.gust2[0], (u) => ({ pos: v3(-13 + u * 1.2, CH_Y1 - 1.5, 19 - u), look: v3(-4 - u * 4, CH_Y1 + 0.5, 0), fov: 60 }));
  // M: ropes
  add('ropes', 23.98, (u) => ({ pos: v3(27 - u * 1.5, 14.5, 33 - u * 2), look: v3(0, 9.5, 0), fov: 58 }));
  // N: the storm pulls the ground up (low, wide; the camera tilts up with it)
  add('storm', T.storm[0], (u, t) => { const y = W.isl.position.y; return { pos: v3(38 - u * 3, 4.5, 44 - u * 3), look: v3(0, 11 + y * 0.75, 0), fov: 62 }; });
  // O: the rocket is built under it, ignition, lift off
  add('rocket', 28.84, (u, t) => { const y = W.isl.position.y; return { pos: v3(44 - u * 2, 9, 50 - u * 2), look: v3(0, Math.max(9, y - 6), 0), fov: 62 }; });
  // O2: from the ground: into the sky
  add('launch', 30.66, (u, t) => { const y = W.isl.position.y; return { pos: v3(24, 3.5, 34), look: v3(0, Math.min(y - 4, 120), 0), fov: 64 }; });
  // P: space: the island on its rocket over the earth
  add('space', T.space, (u) => ({ pos: SPACE.clone().add(v3(46 - u * 3, 10 - u * 2, 56 - u * 3)), look: SPACE.clone().add(v3(0, -4, 0)), fov: 52 }));
  // P2: no air: Ug gasping (a red world, him in colour)
  add('noair', T.noair[0], (u) => ({ pos: L(-0.8 + u * 0.2, 5.6, 3.6), look: L(4.4, 4.4, 2.7), fov: 62 }));
  // Q: the dome goes up round it
  add('dome', 33.48, (u) => ({ pos: SPACE.clone().add(v3(50 - u * 6, 26 - u * 3, 52 + u * 4)), look: SPACE.clone().add(v3(0, 8, 0)), fov: 56 }));
  // Q2: the pump fills it with air
  add('pump', T.pumpOn[0] - 0.15, (u) => ({ pos: L(30 - u * 1.2, 9.0, 24 - u * 1.2), look: L(10, 3.5, 6), fov: 56 }));
  // R: the fire roars: Ug cheers
  add('dry', 36.92, (u) => ({ pos: L(-1.0 + u * 0.3, 5.8, 3.8), look: L(4.2, 4.4, 2.6), fov: 66 }));
  // R2: the pull-back over the earth
  add('final', 38.02, (u) => ({ pos: SPACE.clone().add(v3(36 + u * 18, 18 + u * 10, 46 + u * 22)), look: SPACE.clone().add(v3(0, 2, 0)), fov: 54 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.genius[0] && t < T.genius[1]) return cm.set({ mono: smooth(T.genius[0], T.genius[0] + 0.08, t), contrast: 1.25, only: [W.you.root, W.flames, W.flames2], keepSat: 1.3 });
  if (t >= T.clever[0] && t < T.clever[1]) return cm.set({ mono: smooth(T.clever[0], T.clever[0] + 0.08, t), contrast: 1.25, only: [W.isl.userData.cap], keepSat: 1.35 });
  if (t >= T.noair[0] && t < T.ribs[0] - 0.4) return cm.set({ mono: smooth(T.noair[0], T.noair[0] + 0.1, t), tint: '#ff5040', tintAmt: 0.75, contrast: 1.3, only: [W.you.root], keepSat: 1.35 });
  return cm.set({ mono: 0 });
}

function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, e.mode === 3 ? v3(0, 4, 0) : W.isl.localToWorld(v3(0, -20, 0)), cam); }
  const sw = (t0, d, s, at) => { const p = K.remap(t, t0, t0 + d); if (p > 0 && p < 1) { im.uShockwaveProgress.value = p; im.uShockwaveStrength.value = s * (1 - p); K.setImpactTargetWorldPos(W.impact, at, cam); } };
  const L = (x, y, z) => W.isl.localToWorld(v3(x, y, z));
  sw(T.roofDrop[1], 0.5, 0.045, L(0, EAVE, 0)); sw(T.walls[1] - 0.1, 0.5, 0.03, L(0, 2, 0)); sw(T.capDrop[1], 0.4, 0.03, L(0, CAP_Y, 0)); sw(T.capBack[1], 0.4, 0.03, L(0, CAP_Y, 0));
  sw(T.rip, 0.65, 0.07, v3(0, 2, 0)); sw(T.ignite, 0.7, 0.08, L(0, -20, 0)); sw(T.relight4, 0.45, 0.03, L(0, 2, 0));
  im.uChroma.value = 0;
  if (t > T.ignite && t < T.space) im.uHeatHaze.value = 0.6 * (1 - smooth(T.space - 0.6, T.space, t));
  const afx = { focus: 0, streak: 0, impact: 0 };
  if (t > T.storm[0] && t < T.rip) Object.assign(afx, { streak: 0.45 * smooth(T.storm[0], T.storm[0] + 0.4, t), angle: -0.25, streakColor: 'rgba(225,235,245,0.35)' });
  if (t > T.rip && t < T.rip + 0.5) Object.assign(afx, { focus: 0.75 * (1 - (t - T.rip) / 0.5), color: 'rgba(255,255,255,0.5)', cx: 0.5, cy: 0.45, inner: 0.6 });
  if (t > T.lift && t < T.space) Object.assign(afx, { streak: 0.8, angle: Math.PI / 2, streakColor: 'rgba(255,240,220,0.45)' });
  if (t > T.noair[0] && t < T.ribs[0] - 0.4) Object.assign(afx, { focus: 0.5, color: 'rgba(255,70,50,0.3)', cx: 0.5, cy: 0.45, inner: 0.75 });
  if (t > T.relight4 && t < T.relight4 + 0.6) Object.assign(afx, { focus: 0.6 * (1 - (t - T.relight4) / 0.6), color: 'rgba(255,200,80,0.45)', cx: 0.5, cy: 0.5, inner: 0.6 });
  W.afx.set(t, afx);
  // glints: the chimney cap snapping on, the knots, the dome's top
  const gl = (i, at, t0, s) => { const a = t - t0, m = W.glints[i]; m.visible = a > 0 && a < 0.45; if (!m.visible) return; m.position.copy(at); const k = Math.sin(a / 0.45 * Math.PI); m.scale.setScalar(s * k); m.material.rotation = a * 4; m.material.opacity = k; };
  gl(0, L(2.2, CAP_Y + 2.4, 2.2), T.capBack[1] + 0.05, 3); gl(1, L(15, 2, 15), T.ropes[1] + 0.05, 3); gl(2, L(0, CHUNK_R + 0.6, 0), T.glass[1] - 0.1, 9); gl(3, L(0, CH_Y1 + 0.5, 0), T.chim[1], 4);
}

// the rain / ripple uniforms for this frame
function weather(t, cam) {
  const on = t < T.space && !Q.get('norain'); W.rain.visible = on; W.ripples.visible = on && t < T.rip + 3;
  if (!on) return;
  const wind = WIND(t), vx = 10 + (wind - 0.25) * 34;
  const R = W.rain.U; R.uTime.value = t; R.uCamPos.value.copy(cam.position);
  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); R.uCenter.value.copy(cam.position).addScaledVector(fwd, 30); R.uCenter.value.y = Math.max(cam.position.y, 20);
  R.uVel.value.set(vx, -95, vx * 0.15); R.uLen.value = 2.6 + (wind - 0.25) * 1.2;
  R.uIsl.value.copy(W.isl.matrixWorld).invert();
  R.uRoofY.value = W.isl.userData.roof.visible && t > T.roofDrop[1] ? EAVE + 0.2 : -1e4;
  R.uWallH.value = t > T.walls[1] - 0.2 ? EAVE + 0.2 : -1e4;
  R.uAlpha.value = 0.38 + 0.12 * smooth(T.storm[0], T.storm[0] + 0.5, t);
  const P2 = W.ripples.U; P2.uTime.value = t; P2.uCenter.value.set(R.uCenter.value.x, 0, R.uCenter.value.z); P2.uIsl.value.copy(R.uIsl.value); P2.uCover.value = t > T.roofDrop[1] ? 9.5 : -1;
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  const space = SPACE_ON(t);
  islAt(t, tq);
  let sh = shotAt(W.shots, t);
  const e = space ? ENV_SPACE : mixP(ENV_RAIN, ENV_STORM, smooth(T.storm[0] - 0.3, T.storm[0] + 0.5, t) * (1 - smooth(T.lift + 0.6, T.space, t) * 0.4));
  // camera first (the characters' "look at the camera" and the rain need it)
  W.cam.position.copy(sh.pos);
  poseYou(t); posePal(t); W.scene.updateMatrixWorld(true);
  setAt(t, tq);
  poseYou(t); posePal(t); W.scene.updateMatrixWorld(true);
  fx(t, tq);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const flash = Math.max(boltsAt(t, tq) * 0.55, tq >= T.ignite && tq < T.ignite + 0.1 ? 0.3 * (1 - (t - T.ignite) / 0.1) : 0, tq >= T.rip && tq < T.rip + 0.08 ? 0.2 : 0);
  W.boltLight.intensity = flash * 8;
  applyEnv(ctx, flash > 0 ? { ...e, hemiI: e.hemiI + flash * 1.6 } : e);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  weather(t, cam);
  vfx(t, tq, cam);
  colourAt(t);
  W.rim.intensity = space ? 1.6 : 0.9;
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.roofDrop[1], 0.3, 0.6), sk(T.capBack[1], 0.25, 0.4), sk(T.rip, 0.6, 1.4), t > T.rise[0] && t < T.rise[1] ? 0.45 : 0, sk(T.ignite, 0.7, 1.5), t > T.ignite - 0.35 && t < T.space ? 0.5 : 0, t > T.storm[0] && t < T.rip ? 0.18 : 0, sk(T.relight4, 0.3, 0.4));
  const steady = ['cap', 'chimtop', 'pump'].includes(sh.name);
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; Lk.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: Lk }; }
  frame(ctx, t, sh, { steady, shake: 0, flash, flashColor: '#eef4ff', shadowSpan: ['walls', 'roof', 'ropes', 'storm', 'rocket', 'space', 'dome', 'final', 'clever'].includes(sh.name) ? 70 : 32, capT: t, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep796', { look: 'pro', avatars: [YOU, PAL] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.1; camera.updateProjectionMatrix();
  W.cam = new THREE.Object3D();
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1400px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'smirk', 'laugh', 'nervous', 'sad', 'pain', 'gasp', 'angry', 'scream', 'dizzy', 'terrified', 'suspicious', 'blink']);
  await loadSet796();
  // the valley
  W.worldGroup = new THREE.Group(); scene.add(W.worldGroup);
  W.world = world(W.worldGroup);
  W.crater = crater(); scene.add(W.crater);
  // the island and what it carries
  W.isl = island(); scene.add(W.isl);
  W.rocket = rocket(); W.isl.add(W.rocket); W.rocket.visible = false;
  const tex = K.createVfxTextureAtlas(false); W.tex = tex;
  W.dome = dome(tex); W.isl.add(W.dome); W.dome.visible = false;
  W.pump = pump(); W.pump.position.set(12.5, 0.06, 8.5); W.pump.rotation.y = -0.9; W.isl.add(W.pump);
  W.ventPos = v3(9.2, 1.2, 4.5);
  W.hose = hose(); W.isl.add(W.hose); W.hose.set([v3(13.6, 1.6, 7.6), v3(12.0, 0.25, 5.8), v3(10.4, 0.25, 4.9), v3(9.4, 1.2, 4.5)]);
  { const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, 1.2, 10), new THREE.MeshStandardMaterial({ color: '#8d9399', metalness: 0.8, roughness: 0.35 })); vent.position.set(9.4, 0.6, 4.5); W.isl.add(vent); W.vent = vent; }
  W.ropes = [0, 1, 2, 3].map(() => { const r = rope(); scene.add(r); return r; });
  // the fire
  W.flames = flames(scene, { seed: 3 }); W.isl.add(W.flames); W.flames2 = flames(scene, { seed: 9 }); W.isl.add(W.flames2);
  W.fireLight = new THREE.PointLight('#ff8a3a', 0, 30, 1.6); W.fireLight.castShadow = true; W.fireLight.shadow.mapSize.set(1024, 1024); W.fireLight.shadow.bias = -0.002; W.isl.add(W.fireLight);
  W.embers = embers(W.isl);
  W.capOnAt = (t) => (t >= T.capDrop[1] && t < T.capOff) || t >= T.capBack[1];
  // the earth (space)
  W.earth = globe(1800); W.earth.position.copy(SPACE).add(v3(0, -2050, -300)); W.earth.u.uSun.value.copy(ENV_SPACE.sunDir).normalize(); scene.add(W.earth); W.earth.visible = false;
  // rain
  W.rain = rain(scene); W.ripples = ripples(scene);
  // the rocket's exhaust: flames at the nozzles, an exhaust beam, the ground vortex at ignition
  W.exFlames = [0, 1, 2, 3, 4].map((i) => flames(scene, { seed: 20 + i }));
  W.beam = new THREE.Mesh(K.createBeamGeometry(1, 3.2, 6.5, 20, 30), K.createEnergyRibbonMaterial(tex.noise, { colorOuter: '#7a2a08', colorMid: '#ff9a2a', colorHot: '#fff6d8', hdrBoost: 1.3 })); W.beam.frustumCulled = false; W.beam.userData.noAO = true; scene.add(W.beam);
  W.vortex = new THREE.Mesh(K.createPolarRingGeometry(1.5, 30, 128, 16, 0), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#5a3a24', colorMid: '#e8a060', colorInner: '#fff0c8', colorHot: '#ffffff', hdrBoost: 1.0 })); W.vortex.renderOrder = 3; W.vortex.userData.noAO = true; scene.add(W.vortex);
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3.4, 4.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  W.bolts = [0, 1, 2].map(() => { const b = K.createLightningStrip(28, boltMat); scene.add(b.mesh); b.mesh.frustumCulled = false; b.mesh.userData.noAO = true; return b; });
  W.boltLight = new THREE.DirectionalLight('#dfe8ff', 0); W.boltLight.position.set(-40, 120, -30); scene.add(W.boltLight);
  W.rim = new THREE.DirectionalLight('#bcd4ff', 0.9); W.rim.position.set(-60, 50, -80); scene.add(W.rim); scene.add(W.rim.target);
  // sky: the Ponlai storm plate on a band round the valley
  installPonlai(ctx, { fog: { density: 0.11, falloff: 0.025, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3, local: 0.22 }); W.pl = ctx.ponlai;
  try { const tx = await loadPlate('/web/assets/ponlai/ep767_storm.jpg'); W.skyPlate = W.pl.plate(tx, { radius: 2600, arc: 120, elev0: -3, elev1: 64, horizonV: 0.47, yaw: Math.PI * 0.15 }); W.skyPlate.material.color.setScalar(1.35); } catch { /* none */ }
  // the cast (they ride the island)
  U.skinGlow = 0.12;
  const c = makeCharacter({ avatar: YOU, alti: true, skin: '#e0a274', caustic: false, scale: QS }); c.q = QS;
  W.isl.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); W.you = c; c.m = measure(c);
  const g = makeCharacter({ avatar: PAL, alti: true, skin: '#eab48a', caustic: false, scale: QT }); g.q = QT;
  W.isl.add(g.root); g.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(g); W.pal = g; g.m = measure(g);
  U.skinGlow = 0.1;
  for (const ch of [c, g]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  { rs(g); g.root.position.set(0, 0, 0); g.root.rotation.z = Math.PI / 2; g.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g.root); W.palLift = -b.min.y + 0.02; rs(g); }
  // effects
  W.smoke = smoke(scene, 420);
  W.dirt = splashes(scene, 500, 1, { color: '#6a4c30', emissive: '#000000', ei: 0, rough: 1, chunks: true });
  W.drips = drips(scene, 120);
  W.glints = [0, 1, 2, 3].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.starGlint, color: new THREE.Color(2.2, 2.0, 1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; scene.add(s); return s; });
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  for (const o of [W.you.root, W.pal.root, W.flames, W.flames2, W.isl.userData.cap]) W.cm.keep(o);
  W.afx = installActionFX(ctx);
  window.__ep796 = { W, THREE, ctx, T };
  console.warn('ep796 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ you: c.m, pal: g.m, palLift: W.palLift }));
  return expose(ctx, renderAt, 27.6, T);
}
void APEX; void STAKE; void CH_Y0; void lerp;
