// Remake of Backyard Films' "How a River in Your Backyard Becomes a Secret Hideout" (YouTube Short NIZbpB70Lns), on the reference's
// own audio (57.72 s, 9:16). A cutaway diorama of the backyard and the river, beat for beat with the reference:
// you jump into the river to hide from your mom, can't hold your breath and pop up in front of her; summer, the river drops and the
// bank is a tall dirt wall; you climb down and dig a room into it; the river splashes in (a puddle); sandbags ("This is a sandbag
// wall": the world grey, the bags in colour); the soft roof drops chunks on your head (one impact frame); boards and poles ("roof
// brace"); mom lets the dog out and he digs through the roof; a metal sheet under the grass and his paws slide off; mom walks down
// to the river and sees the hole; the brown blanket ("hidden door"); rain, the river over the bags, the room floods; two more rows
// and a ditch ("flood wall"); a bean bag, a fishing rod, snacks, lights and the NO MOMS ALLOWED sign; "Congratulations".
// Set: engine/hideout822.js (Polyfork house, shed, fences, trees, dog, shovel, cooler; code-built soil, water, props).
// Ponlai: the noon plate + the ponlook finish; a warm key, a cool rim, the lantern and string lights in the room.
// Anti-ghosting: the pro look's sub-frames all sit at t (shutter 0: anti-aliasing only, no motion blur); on/off events keyed
// on the frame's own time; hard cuts; the colour-vs-mono beats switch on a frame, no fade.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlaifx.js';
import { loadPlate } from '../engine/nightglass.js';
import { smoke } from '../engine/inventcar.js';
import { splashes } from '../engine/castle781.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadSet822, world, pf, pfClips, sandbags, board, pole, blanket, sheet, beanBag, fishingRod, snacks, sign, stringLights, lantern, cap,
  FLOOR, CEIL, RX0, RX1, RZ0, DZ0, DZ1, DTOP, LEDGE, BED, HIGH, LOW, BAGX, BAGX1, BAG_H, BAG_L, BAGZ0, BAGZ1, STAIR, HOLE, SHEET_Y } from '../engine/hideout822.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.86, QM = 1.0;
const YOU = 'farm_roblox_boy', MOM = 'farm_classic_mom';
const ENV = { ...DAY, ...P({ top: '#2f7fe0', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d6', hemiSky: '#d6eaff', hemiGround: '#7a6a4a' }),
  sunDir: v3(0.42, 0.78, 0.62), sunI: 2.6, sunDisc: 0, hemiI: 1.0, amb: 0.2, envI: 0.62, exposure: 1.05, bloom: 0.03, vig: 0, saturation: 1.2, contrast: 1.06,
  clarity: 0.3, bounce: 0.5, fogNear: 420, fogFar: 2600, stars: 0, moon: 0, win: 0, lamp: 0 };
const RAIN = { ...ENV, ...P({ top: '#5d6f86', horizon: '#9fadbb', haze: '#a7b3bf', sunColor: '#dfe6f0', hemiSky: '#b6c4d4', hemiGround: '#5a5248' }),
  sunI: 1.3, hemiI: 1.15, amb: 0.3, saturation: 1.05, exposure: 1.0 };

// ---- helpers (as ep799; per-character scale c.q) ----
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
// sitting: thighs forward, shins down, hips lowered to a seat height above the feet' ground
function sit(c, seat) { c.legs[0].rotation.x = c.legs[1].rotation.x = -1.45; c.knee[0].rotation.x = c.knee[1].rotation.x = 1.35; c.hips.position.y = seat / c.q; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));

// ---- the timeline (the reference's word times) ----
const T = {
  run: [0.3, 2.0], jump: [2.0, 2.5], sink: [2.5, 3.4], popUp: [6.1, 6.35],
  drop: [8.25, 10.3], wall: 9.42,
  climb: [11.4, 12.25], dig: [12.4, 14.15],
  wave: 14.62, puddle: [15.15, 16.6],
  bags: [17.35, 19.2], drain1: [17.6, 19.2], bagWall: [19.64, 20.98],
  chunks: [22.42, 22.95, 23.45],
  boards: [24.55, 25.75], poles: [25.95, 27.2], brace: [27.52, 28.68],
  door: [29.0, 29.45], dogOut: [29.55, 30.95], dogDig: [30.95, 31.75], hole: 31.75, peek: [31.9, 32.66],
  sheet: [33.15, 34.1], dig2: [34.55, 35.15], slip: [35.15, 35.75],
  momDown: [36.25, 37.55], momLedge: [37.55, 38.25], sees: 38.06,
  blanket: [39.4, 40.1], scratch: [40.9, 41.7], momAway: [41.6, 42.06], hidden: [42.06, 42.98],
  rain: 43.18, rise: [44.05, 45.0], pour: [45.35, 46.6],
  rows: [47.3, 48.45], ditch: [48.9, 49.8], drain: [49.25, 50.2], flood: [50.26, 51.14],
  bean: 51.26, rod: 51.92, snacks: 52.55, lights: 52.62, sign: 53.05, flop: [53.65, 54.05],
  end: 57.72,
};
const IMPACT = [{ f: Math.round(T.chunks[1] * 60), mode: 2, n: 1 }];
const ROOM = v3(-7.4, FLOOR, -6.2);          // where you stand in the room (under the hole)
const POLES = [[-11.6, -8.3], [-3.0, -8.3], [-11.6, -3.7], [-3.0, -3.7]];
const BOARDZ = [-10.6, -8.3, -6.0, -3.7];
const UNDER = v3(-7.0, FLOOR, -1.4);          // under the dog's hole (on the cut face)
const LADDER = { z: -15.2, xb: 1.7, xt: 0.25 };
const BEAN = v3(-8.6, FLOOR, -6.4);
const NB = 22;                                 // bags per row
const bagAt = (r, i) => v3(BAGX, FLOOR + r * BAG_H * 0.86, BAGZ1 - i * BAG_L * 1.94 / 2 * 1.0 - (r % 2) * BAG_L * 0.48 - i * 0.02);

// the water levels
function riverY(t) {
  if (t < T.drop[0]) return HIGH;
  if (t < T.rise[0]) return lerp(HIGH, LOW, easeInOut(arc(t, T.drop[0], T.drop[1])));
  return lerp(LOW, -11.05, easeInOut(arc(t, T.rise[0], T.rise[1])));
}
// the water in the room (and inside the bags on the ledge)
function roomY(t) {
  if (t >= T.puddle[0] && t < T.bags[0] + 2.0) return FLOOR + 0.14 * smooth(T.puddle[0], T.puddle[1], t) * (1 - smooth(T.drain1[0], T.drain1[1], t));
  if (t >= T.pour[0] && t < T.drain[1] + 0.05) return lerp(FLOOR, -11.15, easeOut(arc(t, T.pour[0], T.pour[1]))) - (-11.15 - FLOOR) * easeInOut(arc(t, T.drain[0], T.drain[1]));
  return null;
}
const rowsAt = (t) => (t < T.bags[0] - 0.2 ? 0 : t < T.rows[0] - 0.2 ? 1 : 3);
const raining = (t) => t >= T.rain && t < T.flood[0];
const digX = (t) => (t < T.dig[0] ? RX1 : lerp(RX1, RX0, easeInOut(arc(t, T.dig[0], T.dig[1])) * 0.85 + arc(t, T.dig[0], T.dig[1]) * 0.15));

// ---- you ----
function poseYou(t, tq) {
  const c = W.you; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, ar = [null, null], pole0 = [v3(0, -1, 0.4), v3(0, -1, 0.4)], crouch = 0, walk = 0, ph = 0;
  W.shovel = null;   // { blade, top } when held
  if (t < T.jump[0]) {                                                   // A: running for the river
    const u = arc(t, T.run[0], T.run[1]), p = lp3(v3(-11, 0, -7.5), v3(-1.0, 0, -4.6), u * u * (3 - 2 * u) * 0.3 + u * 0.7);
    c.root.position.copy(p); c.root.rotation.y = yawTo(v3(-11, 0, -7.5), v3(-1, 0, -4.6));
    walk = t > T.run[0] ? 0.95 : 0; ph = t * 15; crouch = 0.05; c.torso.rotation.x = 0.2;
    for (const s of [0, 1]) ar[s] = side(c, s, 1.1, 2.3 + 0.7 * Math.sin(ph + s * Math.PI), 0.6 * Math.sin(ph + s * Math.PI));
    fc = 'grin'; look = W.mom ? H(W.mom) : null;
    if (t > T.run[0] + 0.6) look = v3(6, -1, -4);
  } else if (t < T.popUp[0]) {                                           // A-B: the leap, the splash, under water holding your breath
    const P0 = v3(-1.0, 0, -4.6), P1 = v3(4.2, HIGH - 1.2, -3.6), P2 = v3(3.0, -7.9, -2.5);
    if (t < T.jump[1]) { const u = arc(t, T.jump[0], T.jump[1]); c.root.position.copy(lp3(P0, P1, u)); c.root.position.y += 3.6 * Math.sin(Math.PI * u) - 0.0; c.root.rotation.y = yawTo(P0, P1); c.root.rotation.x = 0.6 * u;
      for (const s of [0, 1]) ar[s] = side(c, s, 1.2, 5.6, 0.6); legs(c, 0, 0); c.legs[0].rotation.x = -0.9; c.legs[1].rotation.x = 0.4; fc = 'happy'; }
    else { const u = easeOut(arc(t, T.sink[0], T.sink[1])), bob = 0.18 * Math.sin(t * 2.6);
      c.root.position.copy(lp3(P1, P2, u)); c.root.position.y += bob * u; c.root.rotation.y = yawTo(P2, v3(9, -6, 16)) * u + yawTo(P0, P1) * (1 - u);
      for (const s of [0, 1]) ar[s] = side(c, s, 1.6 + 0.3 * Math.sin(t * 3 + s), 3.4 + 0.5 * Math.sin(t * 3.2 + s * 2), 0.6);
      legs(c, t * 6, 0.35);
      fc = t < 4.6 ? 'focused' : t < 5.6 ? 'nervous' : 'pain'; look = v3(3, 2, 4); }
  } else if (t < 7.48) {                                                 // B: up, right in front of her
    const yH = HIGH - W.youNeck + 0.25, u = arc(t, T.popUp[0], T.popUp[1]);
    c.root.position.set(2.5, lerp(-7.9, yH, easeOut(u)) + 0.12 * Math.sin((t - T.popUp[1]) * 5) * (u >= 1 ? 1 : 0), -3.2); c.root.rotation.y = yawTo(v3(2.5, 0, -3.2), v3(-2.2, 0, -3.6));
    for (const s of [0, 1]) ar[s] = side(c, s, 1.5, 3.3 + 0.3 * Math.sin(t * 4 + s), 0.9);
    legs(c, t * 5, 0.3);
    fc = t < T.popUp[1] + 0.15 ? 'shocked' : 'nervous'; look = H(W.mom);
  } else if (t < T.climb[0]) {                                           // C: on the edge, watching the river drop
    c.root.position.set(-1.5, 0, -4.4); c.root.rotation.y = Math.PI / 2;
    const lean = smooth(T.wall - 0.3, T.wall + 0.3, t); c.torso.rotation.x = 0.35 * lean;
    for (const s of [0, 1]) ar[s] = lean > 0.5 ? side(c, s, 0.7, 2.2, 0.9) : side(c, s, 0.9, 2.6, 0.3);
    fc = t < T.wall ? 'surprised' : 'grin'; look = t < T.wall + 0.8 ? v3(8, riverY(t), -4.4) : W.cam.position.clone();
  } else if (t < T.dig[0]) {                                             // D: down the ladder
    const u = arc(t, T.climb[0], T.climb[1]), y = lerp(0.2, FLOOR, u), x = lerp(LADDER.xt, LADDER.xb, (y - 0) / (FLOOR - 0)) + 1.45;
    c.root.position.set(x, y, LADDER.z); c.root.rotation.y = -Math.PI / 2;
    if (u >= 1) { const v = arc(t, T.climb[1], T.dig[0]); c.root.position.set(lerp(LADDER.xb + 1.45, 1.6, v), FLOOR, lerp(LADDER.z, -5.8, v)); c.root.rotation.y = yawTo(v3(LADDER.xb + 1.45, 0, LADDER.z), v3(1.6, 0, -5.8)); walk = 0.8; ph = t * 14; }
    else { const k = t * 9; legs(c, k, 0.0); c.legs[0].rotation.x = -0.5 - 0.4 * Math.sin(k); c.legs[1].rotation.x = -0.5 + 0.4 * Math.sin(k); c.knee[0].rotation.x = 0.7; c.knee[1].rotation.x = 0.7;
      for (const s of [0, 1]) ar[s] = v3(x - 1.3, y + 4.5 + 0.5 * Math.sin(k + s * Math.PI), LADDER.z + (s ? 0.7 : -0.7)); pole0 = [v3(1, -0.5, 0), v3(1, -0.5, 0)]; }
    fc = 'focused';
  } else if (t < T.wave) {                                               // D: digging into the wall, moving in as it opens
    const xf = digX(t), x = Math.min(1.6, xf + 2.3), a = (t - T.dig[0]) * 2.4, cyc = a - Math.floor(a);
    c.root.position.set(x, FLOOR, -6.0); c.root.rotation.y = -Math.PI / 2; crouch = 0.18; c.torso.rotation.x = 0.25 + 0.2 * Math.sin(cyc * Math.PI * 2);
    if (t > T.dig[1]) { c.root.rotation.y = yawTo(v3(x, 0, -6), W.cam.position) * smooth(T.dig[1], T.dig[1] + 0.3, t) - Math.PI / 2 * (1 - smooth(T.dig[1], T.dig[1] + 0.3, t)); crouch = 0.05; }
    const reachX = cyc < 0.5 ? lerp(x - 2.5, x - 3.3, cyc * 2) : lerp(x - 3.3, x - 0.6, (cyc - 0.5) * 2), bladeY = FLOOR + (cyc < 0.5 ? 1.2 : 1.2 + 2.2 * Math.sin((cyc - 0.5) * Math.PI));
    W.shovel = t < T.dig[1] ? { blade: v3(Math.max(xf + 0.15, reachX), bladeY, -6.0), top: v3(Math.max(xf + 0.15, reachX) + 3.4, bladeY + 2.3 + (cyc > 0.5 ? 0.6 : 0), -6.0) } : { blade: v3(x - 0.8, FLOOR + 0.05, -7.1), top: v3(x - 0.5, FLOOR + 4.4, -7.0) };
    fc = t < T.dig[1] ? 'focused' : 'happy'; look = t < T.dig[1] ? v3(xf - 2, FLOOR + 2, -6) : W.cam.position.clone();
  } else if (t < T.bags[0] - 0.4) {                                      // E: the river splashes in; your floor is a puddle
    c.root.position.copy(ROOM).add(v3(0.6, 0, 0)); c.root.rotation.y = yawTo(ROOM, v3(3, 0, -6)) * (1 - smooth(15.2, 15.6, t)) + yawTo(ROOM, W.cam.position) * smooth(15.2, 15.6, t);
    for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.6, 0.3);
    fc = t < T.wave + 0.3 ? 'neutral' : t < 15.6 ? 'shocked' : 'sad'; look = t < 15.6 ? v3(1, FLOOR + 1, -6) : v3(ROOM.x + 0.6, FLOOR, ROOM.z + 2.5);
  } else if (t < T.bagWall[0]) {                                         // F: filling bags, stacking them along the water
    const p = v3(1.2, FLOOR, -2.0); c.root.position.copy(p); c.root.rotation.y = Math.PI / 2 - 0.35;
    const a = (t - T.bags[0]) * 3.2, cyc = a - Math.floor(a), lift = Math.sin(cyc * Math.PI);
    crouch = 0.2 * (1 - lift); c.torso.rotation.x = 0.35 * (1 - lift);
    for (const s of [0, 1]) ar[s] = side(c, s, 0.65, 1.8 + 2.1 * lift, 1.4 + 0.4 * lift);
    fc = 'focused'; look = v3(BAGX, FLOOR + 1, -6);
  } else if (t < T.bagWall[1]) {                                         // G: "This is a sandbag wall"
    c.root.position.set(1.1, FLOOR, -2.6); c.root.rotation.y = yawTo(v3(1.1, 0, -2.6), W.cam.position) - 0.25;
    ar[0] = side(c, 0, -0.35, 3.2, 1.0); ar[1] = side(c, 1, -0.35, 3.2, 1.0);
    fc = 'smug'; look = W.cam.position.clone();
  } else if (t < T.boards[0] - 0.1) {                                    // H: chunks on your head
    c.root.position.copy(ROOM); c.root.rotation.y = yawTo(ROOM, W.cam.position);
    const hit = (t > T.chunks[1] && t < T.chunks[1] + 0.5) || (t > T.chunks[2] && t < T.chunks[2] + 0.5), duck = hit ? 1 : smooth(T.chunks[1] - 0.05, T.chunks[1], t) * 0.4;
    crouch = 0.12 * duck; c.torso.rotation.x = 0.15 * duck;
    for (const s of [0, 1]) ar[s] = t > T.chunks[1] ? side(c, s, 0.6, 5.0, 0.6) : side(c, s, 0.9, 2.6, 0.3);
    fc = t < T.chunks[0] ? 'neutral' : t < T.chunks[1] ? 'suspicious' : t < T.chunks[1] + 0.45 ? 'pain' : t < T.chunks[2] ? 'angry' : 'pain';
    look = t < T.chunks[1] ? v3(ROOM.x, CEIL, ROOM.z) : W.cam.position.clone();
    W.headHit = t > T.chunks[1] - 0.02;
  } else if (t < T.brace[0]) {                                           // I: boards up against the ceiling, poles under them
    c.root.position.copy(ROOM).add(v3(0.4, 0, 0.8)); c.root.rotation.y = yawTo(ROOM, W.cam.position) * 0.5;
    const push = t < T.poles[0] ? 1 : 1 - smooth(T.poles[0], T.poles[0] + 0.3, t);
    for (const s of [0, 1]) ar[s] = push > 0.5 ? side(c, s, 0.9, 6.0, 0.5) : side(c, s, 0.9, 2.6, 0.3);
    c.torso.rotation.x = -0.1 * push;
    fc = push > 0.5 ? 'focused' : 'happy'; look = push > 0.5 ? v3(ROOM.x, CEIL, ROOM.z) : v3(-3, FLOOR + 3, -4);
  } else if (t < T.door[0] - 0.3) {                                      // J: "This is a roof brace": a proud stroll
    const u = arc(t, T.brace[0], T.brace[1]); c.root.position.set(lerp(-9.6, -5.6, u), FLOOR, -6.2); c.root.rotation.y = Math.PI / 2 - 0.5;
    walk = 0.5; ph = t * 9; ar[0] = side(c, 0, -0.35, 3.2, 1.0); ar[1] = side(c, 1, -0.35, 3.2, 1.0);
    fc = 'smug'; look = W.cam.position.clone();
  } else if (t < T.sheet[0] - 0.1) {                                     // K: in the room; the dog comes through
    c.root.position.copy(UNDER).add(v3(0.9, 0, -0.6)); c.root.rotation.y = yawTo(UNDER, W.cam.position);
    for (const s of [0, 1]) ar[s] = t > T.hole ? side(c, s, 1.3, 4.6, 0.7) : side(c, s, 0.9, 2.6, 0.3);
    fc = t < T.dogDig[0] ? 'happy' : t < T.hole ? 'suspicious' : 'shocked'; look = t > T.dogDig[0] ? v3(UNDER.x, CEIL, UNDER.z) : W.cam.position.clone();
  } else if (t < T.momDown[0] - 0.1) {                                   // L: the sheet under the grass; then laughing below
    const sx = sheetX(t);
    if (t < T.sheet[1] + 0.25) { c.root.position.set(sx - 6.55 - 1.4, 0, -6.0); c.root.rotation.y = Math.PI / 2; crouch = 0.3; c.torso.rotation.x = 0.55;
      walk = t > T.sheet[0] && t < T.sheet[1] ? 0.5 : 0; ph = t * 10;
      for (const s of [0, 1]) ar[s] = v3(sx - 6.55 - 0.05, 0.55, -6.0 + (s ? 0.8 : -0.8));
      fc = 'focused'; look = v3(sx, 0, -6); }
    else { c.root.position.set(-15.5, 0, -3.0); c.root.rotation.y = yawTo(v3(-15.5, 0, -3), v3(-7, 0, -6));
      for (const s of [0, 1]) ar[s] = t > T.slip[0] ? side(c, s, 0.8, 3.0 + 0.3 * Math.sin(t * 16 + s), 0.6) : side(c, s, -0.35, 3.2, 1.0);
      fc = t > T.slip[0] + 0.1 ? 'laugh' : 'smug'; look = W.dogHead ? W.dogHead.clone() : v3(-7, 1, -6); }
  } else if (t < T.hidden[0]) {                                          // M-N: inside, by the doorway, hiding; hangs the blanket
    const p = v3(-3.2, FLOOR, -9.4); c.root.position.copy(p); c.root.rotation.y = yawTo(p, v3(0, 0, -6));
    if (t > T.blanket[0] - 0.3 && t < T.blanket[1]) { ar[0] = v3(-0.6, DTOP + 0.5, DZ0 + 0.6); ar[1] = v3(-0.6, DTOP + 0.5, DZ1 - 1.0); c.root.position.set(-2.3, FLOOR, -6.0); c.root.rotation.y = Math.PI / 2; }
    else for (const s of [0, 1]) ar[s] = side(c, s, 0.8, 2.8, 0.4);
    fc = t < T.sees ? 'neutral' : t < T.blanket[0] ? 'scared' : t < T.blanket[1] ? 'focused' : 'nervous'; look = W.mom.root.visible ? H(W.mom) : v3(0, -9, -6);
  } else if (t < T.rows[0]) {                                            // O-P: rain; the water pours in, wading
    const p = ROOM.clone().add(v3(1.2, 0, 1.2)); c.root.position.copy(p); c.root.rotation.y = yawTo(p, W.cam.position);
    const wade = t > T.pour[0] ? 1 : 0;
    for (const s of [0, 1]) ar[s] = wade ? side(c, s, 1.6, 4.2 + 0.4 * Math.sin(t * 7 + s * 2), 0.8) : side(c, s, 0.9, 2.6, 0.3);
    fc = t < T.rain ? 'smug' : t < T.pour[0] ? 'surprised' : 'terrified'; look = t < T.pour[0] ? v3(4, -8, -6) : W.cam.position.clone();
    W.wade = wade;
  } else if (t < T.ditch[0]) {                                           // Q: two more rows
    const p = v3(1.2, FLOOR, -2.2); c.root.position.copy(p); c.root.rotation.y = Math.PI / 2 - 0.35;
    const a = (t - T.rows[0]) * 3.4, cyc = a - Math.floor(a), lift = Math.sin(cyc * Math.PI);
    c.torso.rotation.x = 0.3 * (1 - lift); for (const s of [0, 1]) ar[s] = side(c, s, 0.65, 2.2 + 2.4 * lift, 1.4 + 0.4 * lift);
    fc = 'focused'; look = v3(BAGX, FLOOR + 2, -6);
  } else if (t < T.flood[0]) {                                           // Q: the ditch back to the river
    const u = arc(t, T.ditch[0], T.ditch[1]), x = lerp(-11.5, -0.4, u) + 1.9;
    const a = (t - T.ditch[0]) * 3.0, cyc = a - Math.floor(a);
    c.root.position.set(x, FLOOR, -5.0); c.root.rotation.y = -Math.PI / 2; crouch = 0.18; c.torso.rotation.x = 0.35;
    const bx = x - 2.0 + 0.6 * Math.sin(cyc * Math.PI * 2);
    W.shovel = { blade: v3(bx, FLOOR + 0.1 + 0.6 * Math.max(0, Math.sin(cyc * Math.PI * 2)), -6.0), top: v3(bx + 3.2, FLOOR + 2.8, -5.6) };
    if (t > T.ditch[1]) W.shovel = { blade: v3(x - 0.9, FLOOR + 0.05, -6.6), top: v3(x - 0.6, FLOOR + 4.4, -6.4) };
    fc = 'focused'; look = v3(bx, FLOOR, -6);
  } else if (t < T.flop[0]) {                                            // R-S: "This is a flood wall"; the furnishings
    const p = v3(-5.6, FLOOR, -3.8); c.root.position.copy(p); c.root.rotation.y = yawTo(p, W.cam.position);
    ar[0] = side(c, 0, -0.35, 3.2, 1.0); ar[1] = side(c, 1, -0.35, 3.2, 1.0);
    if (t > T.bean) { ar[1] = side(c, 1, 1.0, 4.6 + 0.3 * Math.sin(t * 6), 1.0); }
    fc = t < T.bean ? 'smug' : 'happy'; look = t < T.bean ? W.cam.position.clone() : t < T.sign ? v3(-9, FLOOR + 1.5, -7) : v3(-2.4, FLOOR + 2.5, -1.8);
  } else {                                                               // S-T: flops onto the bean bag
    const u = easeOut(arc(t, T.flop[0], T.flop[1])), p0 = v3(-5.6, FLOOR, -3.8), p1 = BEAN.clone().add(v3(0.1, 0, 0.25));
    c.root.position.copy(lp3(p0, p1, u)); c.root.rotation.y = lerp(yawTo(p0, W.cam.position), yawTo(BEAN, W.cam.position), u);
    const sq = W.beanSquash || 0; void sq;
    if (u > 0.3) { sit(c, lerp(W.youHip * 0.62, 2.35, smooth(0.3, 0.7, u))); c.legs[0].rotation.x = c.legs[1].rotation.x = -1.25; c.knee[0].rotation.x = c.knee[1].rotation.x = 0.95; c.torso.rotation.x = -0.32 * u; c.root.position.y = FLOOR + 0.0;
      ar[0] = side(c, 0, -1.0, 5.3, -1.15); ar[1] = side(c, 1, -1.0, 5.3, -1.15); pole0 = [v3(0, 1, -0.4), v3(0, 1, -0.4)]; }
    fc = t < T.flop[1] + 0.2 ? 'happy' : 'smug'; look = t > 55.0 ? W.cam.position.clone() : v3(-2.4, FLOOR + 2.5, -1.8);
  }
  if (walk || crouch) legs(c, ph, walk, crouch);
  W.youArms = { ar, pole0 };
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole0[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (W.shovel) { // both hands on the handle
    const { blade, top } = W.shovel; reach(c, 1, lp3(blade, top, 0.62), v3(0, -1, 0.5)); reach(c, 0, lp3(blade, top, 0.94), v3(0, -1, 0.5));
  }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.2);
  void tq;
}
// a board's height: it rises from just above your head (cap included) to the ceiling
const boardY = (i, t) => { const t0 = T.boards[0] + i * 0.28; return lerp(FLOOR + 5.35, CEIL - 0.14, easeOut(arc(t, t0, t0 + 0.3))); };
const sheetX = (t) => lerp(-28, -6.85, easeInOut(arc(t, T.sheet[0], T.sheet[1])));

// ---- mom ----
function poseMom(t) {
  const c = W.mom; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, ar = [null, null], walk = 0, ph = 0, pole0 = [v3(0, -1, 0.4), v3(0, -1, 0.4)];
  if (t < 4.1) {                                                           // A: on the lawn, looking for you
    const p = v3(-14.5, 0, -12.5); c.root.position.copy(p); c.root.rotation.y = yawTo(p, v3(-4, 0, 4)) + 0.6 * Math.sin(t * 1.3);
    ar[0] = side(c, 0, 0.75, 2.9, 0.15); ar[1] = side(c, 1, 0.75, 2.9, 0.15);   // hands on hips
    fc = 'suspicious'; look = t > 2.3 ? v3(5, -1, -4) : null;
  } else if (t < 7.48) {                                                   // B: at the edge, peering at the water; you pop up
    const p = v3(-2.1, 0, -3.8); c.root.position.copy(p); c.root.rotation.y = yawTo(p, v3(4, 0, -2.8));
    if (t < T.popUp[0]) { ar[0] = side(c, 0, 0.75, 2.9, 0.15); ar[1] = side(c, 1, 0.75, 2.9, 0.15); c.torso.rotation.x = 0.2; fc = 'suspicious'; look = v3(5, HIGH, -2); }
    else { ar[0] = side(c, 0, -0.35, 3.3, 1.0); ar[1] = side(c, 1, -0.35, 3.3, 1.0); fc = t < T.popUp[1] + 0.12 ? 'shocked' : 'angry'; look = H(W.you); }
  } else if (t >= T.door[0] - 0.05 && t < T.dogOut[1] + 0.2) {            // K: lets the dog out at the back door
    const p = W.doorP.clone().add(W.doorOut.clone().multiplyScalar(1.2 * smooth(T.door[0] + 0.3, T.door[1] + 0.2, t)));
    c.root.position.copy(p); c.root.rotation.y = Math.atan2(W.doorOut.x, W.doorOut.z);
    ar[1] = t < T.dogOut[0] + 0.2 ? side(c, 1, 0.8, 4.4, 1.6) : side(c, 1, 0.9, 2.7, 0.3); ar[0] = side(c, 0, 0.9, 2.7, 0.3);
    fc = 'happy'; look = W.dogHead ? W.dogHead.clone() : null;
  } else if (t >= T.momDown[0] - 0.4 && t < T.momAway[1]) {                // M-N: down the steps, along the ledge, the hole, the blanket
    let p;
    const top = v3(1.1, 0, STAIR.zTop - 1.5), bot = v3(1.1, FLOOR, STAIR.zBot), stop = v3(1.15, FLOOR, -11.0);
    if (t < T.momDown[1]) { const u = arc(t, T.momDown[0], T.momDown[1]); p = lp3(top, bot, u); p.y = W.wd.stairY(p.z); walk = u > 0 && u < 1 ? 0.75 : 0; ph = t * 11; }
    else if (t < T.momAway[0]) { const u = arc(t, T.momLedge[0], T.momLedge[1]); p = lp3(bot, stop, u); walk = u > 0 && u < 1 ? 0.7 : 0; ph = t * 10; }
    else { const u = arc(t, T.momAway[0], T.momAway[1] + 0.9); p = lp3(stop, bot, u); walk = 0.7; ph = t * 10; }
    c.root.position.copy(p);
    const back = t >= T.momAway[0];
    c.root.rotation.y = back ? Math.PI : t < T.momLedge[1] ? 0 : yawTo(p, v3(-1, 0, -6.0)) * smooth(T.momLedge[1], T.momLedge[1] + 0.3, t) + 0 * (1 - smooth(T.momLedge[1], T.momLedge[1] + 0.3, t));
    if (t > T.scratch[0] && t < T.scratch[1]) { { const rx = side(c, 1, 1, 0, 0).sub(side(c, 1, 0, 0, 0)).normalize(); ar[1] = H(c).add(rx.multiplyScalar(1.05)).add(v3(0, 0.75 + 0.15 * Math.sin(t * 22), 0)); } pole0[1] = v3(1, 0, 0); }
    else if (!walk && !back) { ar[0] = side(c, 0, 0.75, 2.9, 0.15); ar[1] = side(c, 1, 0.75, 2.9, 0.15); }
    fc = t < T.sees ? 'neutral' : t < T.blanket[1] ? 'suspicious' : t < T.momAway[0] ? 'skeptic' : 'neutral';
    look = back ? null : t > T.sees - 0.3 ? v3(0, DTOP - 2.4, -6.0) : null;
  } else if (t >= 54.3) {                                                   // T: up on the lawn, looking for you again
    const u = arc(t, 54.3, 57.7), p = lp3(v3(-12.5, 0, -8.5), v3(-6.8, 0, -7.6), u);
    c.root.position.copy(p); c.root.rotation.y = yawTo(p, v3(0, 0, -6)) + 0.5 * Math.sin(t * 1.4);
    walk = u < 1 ? 0.45 : 0; ph = t * 7; ar[0] = side(c, 0, 0.75, 2.9, 0.15); ar[1] = side(c, 1, 0.75, 2.9, 0.15);
    fc = 'suspicious';
  } else { c.root.visible = false; return; }
  if (walk) legs(c, ph, walk);
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole0[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.55);
}

// ---- the dog (Polyfork farm dog: its own Walk / Run / Idle clips, set purely from t; the dig and the slip on top) ----
function poseDog(t) {
  const d = W.dog; d.root.visible = false; W.dogHead = null;
  if (t < T.dogOut[0] - 0.05 || t >= T.momDown[0] - 0.1) return;
  if (t >= T.peek[1] && t < T.sheet[1] + 0.1) return;                     // off while you lay the sheet
  d.root.visible = true;
  const A = d.acts; let clip = 'Idle', rate = 1, x, z, yaw, y = 0, pitch = 0, roll = 0, dig = 0, splay = 0;
  const spot = v3(-7.0, 0, -4.6);   // behind the hole, facing +z (the camera): his front paws over it
  if (t < T.dogOut[1]) {
    const u = arc(t, T.dogOut[0], T.dogOut[1]), p = lp3(W.doorP.clone().add(W.doorOut.clone().multiplyScalar(2)), spot, u);
    x = p.x; z = p.z; yaw = yawTo(W.doorP, spot) + W.dogYaw; clip = 'Run'; rate = 1.3;
  } else if (t < T.sheet[0]) {
    x = spot.x; z = spot.z; yaw = W.dogYaw; clip = 'Idle';
    if (t < T.hole) { dig = 1; pitch = 0.32; }
    else { const k = smooth(T.hole, T.peek[0], t); pitch = lerp(0.32, 1.0, k); y = -1.1 * k; z = spot.z + 1.4 * k; }
  } else {                                                                  // L: digs at the sheet; his paws slide off; he sprawls
    x = spot.x; z = spot.z; yaw = W.dogYaw; clip = 'Idle';
    if (t < T.slip[0]) { dig = 1; pitch = 0.32; }
    else { const u = easeOut(arc(t, T.slip[0], T.slip[1])); splay = u; pitch = 0.32 * (1 - u); y = -0.05; x = spot.x + 1.2 * u; roll = 0.9 * u * (t < T.slip[1] ? 1 : 1); }
  }
  for (const k of Object.keys(A)) { const a = A[k]; a.weight = k === clip ? 1 : 0; a.time = ((t * rate) % a.getClip().duration + a.getClip().duration) % a.getClip().duration; }
  d.mixer.update(0);
  d.root.position.set(x, y, z); d.root.rotation.set(pitch * W.dogPitchSign, yaw, roll, 'YXZ');
  const B = d.bones;
  if (dig) { const s = Math.sin(t * 22); B.LeftFrontUpLeg.rotation.x += -0.9 + 0.8 * s; B.RightFrontUpLeg.rotation.x += -0.9 - 0.8 * s; B.LeftFrontElbow.rotation.x += 0.7; B.RightFrontElbow.rotation.x += 0.7; B.Tail.rotation.y += 0.5 * Math.sin(t * 14); }
  if (splay) { for (const n of ['LeftFrontUpLeg', 'LeftHindUpLeg']) B[n].rotation.z += 1.0 * splay; for (const n of ['RightFrontUpLeg', 'RightHindUpLeg']) B[n].rotation.z -= 1.0 * splay; B.Head.rotation.x += 0.3 * splay; B.Tail.rotation.y += 0.6 * Math.sin(t * 18); }
  d.root.updateMatrixWorld(true); W.dogHead = B.Head.getWorldPosition(v3());
}

// ---- the set at t ----
function setAt(t, tq) {
  const wd = W.wd;
  // the room: undug, dug; the doorway
  wd.setDig(digX(t)); wd.doorFill.visible = tq < T.dig[0];
  wd.plug.visible = !(tq >= T.hole && tq < T.peek[1]);
  // water
  const ry = riverY(t), rows = rowsAt(t), overtop = t >= T.rise[0] && t < T.rows[1];
  wd.setRiver(ry, ry <= FLOOR ? LEDGE : overtop ? 0 : rows ? BAGX1 : 0);
  const rw = roomY(t); wd.setRoomWater(rw, overtop ? -0.02 : BAGX - 0.75);
  wd.flow(t);
  // the ladder (D only), the shovel
  W.ladder.visible = tq >= 7.48 && tq < T.wave;
  { const sh = W.shovelM;
    let b, tp;
    if (W.shovel) { b = W.shovel.blade; tp = W.shovel.top; }
    else if (tq >= T.wave && tq < T.ditch[0]) { b = v3(-2.0, FLOOR + 0.05, -11.2); tp = v3(-1.55, FLOOR + 4.3, -11.75); }     // leaning in the corner
    else if (tq >= T.flood[0]) { b = v3(-2.0, FLOOR + 0.05, -11.2); tp = v3(-1.55, FLOOR + 4.3, -11.75); }
    sh.visible = !!b && tq >= T.dig[0] - 0.3;
    if (sh.visible) { const d = tp.clone().sub(b), L = d.length(); sh.position.copy(b); sh.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); sh.scale.setScalar(L / W.shovelL); } }
  // sandbags
  { const M = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
    for (let r = 0; r < 3; r++) for (let i = 0; i < NB; i++) {
      const t0 = r === 0 ? T.bags[0] + (i / NB) * (T.bags[1] - T.bags[0]) : T.rows[0] + ((r - 1) * NB + i) / (2 * NB) * (T.rows[1] - T.rows[0]);
      if (tq < t0) { M.makeScale(0, 0, 0); W.bags.setMatrixAt(k++, M); continue; }
      const a = t - t0, drop = a < 0.14 ? 3.0 * (1 - a / 0.14) ** 2 : 0, sq = a > 0.14 && a < 0.4 ? 0.12 * Math.sin((a - 0.14) / 0.26 * Math.PI) : 0;
      const p = bagAt(r, i); p.y += drop; q.setFromAxisAngle(v3(0, 1, 0), (R1(i * 3 + r) - 0.5) * 0.12);
      M.compose(p, q, v3(1 + sq, 1 - sq, 1)); W.bags.setMatrixAt(k++, M);
    }
    W.bags.count = k; W.bags.instanceMatrix.needsUpdate = true; }
  // boards + poles
  W.boards.forEach((b, i) => { const t0 = T.boards[0] + i * 0.28; b.visible = tq >= t0; b.position.set(-7.55, boardY(i, t), BOARDZ[i]); });
  W.poles.forEach((p, i) => { const t0 = T.poles[0] + i * 0.28; p.visible = tq >= t0; p.scale.set(1, Math.max(1e-3, pop(t - t0, 0.14, 1.0)), 1); });
  // the metal sheet
  W.sheet.visible = tq >= T.sheet[0]; W.sheet.position.set(sheetX(t), SHEET_Y, -5.81);
  // the blanket
  W.blanket.visible = tq >= T.blanket[0]; if (W.blanket.visible) W.blanket.set(easeOut(arc(t, T.blanket[0], T.blanket[1])), t);
  // the hideout's furnishings
  W.bean.visible = tq >= T.bean; W.bean.scale.setScalar(Math.max(1e-3, pop(t - T.bean, 0.15, 1.12)));
  { const f = arc(t, T.flop[0] + 0.2, T.flop[1] + 0.1), sq = f > 0 && f < 1 ? 0.25 * Math.sin(f * Math.PI) : 0; W.bean.bag.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6); }
  W.rod.visible = tq >= T.rod; W.rod.scale.setScalar(Math.max(1e-3, pop(t - T.rod, 0.15, 1.08)));
  W.snacks.visible = tq >= T.snacks; W.snacks.scale.setScalar(Math.max(1e-3, pop(t - T.snacks, 0.15, 1.15)));
  W.lights.visible = tq >= T.lights; W.lights.bulbs.forEach((b, i) => { b.visible = tq >= T.lights + i * 0.02; });
  W.sign.visible = tq >= T.sign; W.sign.scale.setScalar(Math.max(1e-3, pop(t - T.sign, 0.15, 1.15)));
  W.lantern.visible = tq >= T.wave; W.lantern.light.intensity = tq >= T.wave ? 16 : 0;
  W.ditch.visible = tq >= T.ditch[0]; W.ditch.scale.x = Math.max(1e-3, arc(t, T.ditch[0], T.ditch[1])); W.ditch.position.x = -11.6 + 11.2 * W.ditch.scale.x / 2;
  // the house's back door
  { const o = arc(t, T.door[0], T.door[1]) * (1 - arc(t, T.dogOut[1] + 0.2, T.dogOut[1] + 0.6)); if (W.doorLeaf) W.doorLeaf.rotation.y = W.doorLeaf0 + W.doorSwing * easeOut(o); }
  // the cap rides on your head
}

// ---- effects (pure in t) ----
function fx(t, tq) {
  const sl = [], sp = [], dirt = [];
  const emit = (t0, t1, rate, fn, list = sl) => { const a = Math.max(t0, t - 4.0), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) list.push(s); } };
  // the jump: the splash; popping up
  sp.push({ t0: T.jump[1], at: v3(4.2, HIGH, -3.6), n: 90, speed: 6, up: 16, size: 1.4, ring: 1.4 });
  sp.push({ t0: T.popUp[0] + 0.12, at: v3(2.5, HIGH, -3.2), n: 50, speed: 4, up: 10, size: 1.0, ring: 1.0 });
  // digging: clods thrown out of the hole behind you, dust
  emit(T.dig[0], T.dig[1], 2.4, (t0) => ({ t0: t0 + 0.32, at: v3(digX(t0) + 2.0, FLOOR + 2.6, -6.0), n: 14, speed: 4, up: 7, size: 1.0, ring: false }), dirt);
  emit(T.dig[0], T.dig[1], 10, (t0, k) => ({ t0, pos: v3(digX(t0) + 0.4, FLOOR + 1 + R1(k) * 3, -6 + (R1(k + 1) - 0.5) * 3), vel: v3(1 + R1(k + 2), 0.6, (R1(k + 3) - 0.5)), size: 1.2, grow: 2, dur: 1.0, color: '#b98a5c', alpha: 0.35 }));
  // the river splashes in at the doorway (a wave over the ledge), then trickles
  sp.push({ t0: T.wave, at: v3(3.6, FLOOR, -6.0), n: 80, speed: 4, up: 11, size: 1.2, ring: 1.2 });
  sp.push({ t0: T.wave + 0.25, at: v3(0.6, FLOOR, -6.0), n: 50, speed: 5, up: 6, size: 0.9, ring: false });
  // the chunks: dust off the ceiling, crumbs off your head
  T.chunks.forEach((c, i) => { for (let j = 0; j < 6; j++) sl.push({ t0: c - 0.45, pos: v3(ROOM.x + (R1(i * 9 + j) - 0.5) * 2, CEIL - 0.3, ROOM.z + (R1(j + i) - 0.5) * 2), vel: v3(0, -1.5, 0), size: 0.8, grow: 2, dur: 1.0, color: '#c39a6c', alpha: 0.4 });
    dirt.push({ t0: c, at: v3(ROOM.x + (i === 0 ? 1.4 : 0), i === 0 ? FLOOR + 0.1 : FLOOR + W.youTop, ROOM.z + (i === 0 ? 0.6 : 0)), n: 14, speed: 3, up: 4, size: 0.8, ring: false }); });
  // the dog: dirt flying back off his paws, then the roof gives
  emit(T.dogDig[0], T.dogDig[1], 9, (t0) => ({ t0, at: v3(-7.0, 0.3, -5.8), n: 6, speed: 2.5, up: 7, size: 0.9, ring: false }), dirt);
  emit(T.dig2[0], T.dig2[1], 9, (t0) => ({ t0, at: v3(-7.0, 0.3, -5.8), n: 4, speed: 2.5, up: 6, size: 0.8, ring: false }), dirt);
  for (let j = 0; j < 10; j++) sl.push({ t0: T.hole, pos: v3(-7 + (R1(j) - 0.5) * 2.2, CEIL - 0.5, -1.3 + (R1(j + 4) - 0.5) * 2.0), vel: v3(0, -2.5, 0), size: 1.4, grow: 2.2, dur: 1.2, color: '#b88c5e', alpha: 0.5 });
  // the paws on the metal: sparks? no - a scrape of grass bits
  emit(T.slip[0], T.slip[1], 20, (t0, k) => ({ t0, pos: v3(-7 + R1(k) * 2, 0.4, -3.6 + R1(k + 2)), vel: v3(2, 1, 0), size: 0.5, grow: 1.5, dur: 0.6, color: '#8fc46a', alpha: 0.5 }));
  // the bags landing: a puff each
  for (let r = 0; r < 3; r++) for (let i = 0; i < NB; i += 2) { const t0 = (r === 0 ? T.bags[0] + (i / NB) * (T.bags[1] - T.bags[0]) : T.rows[0] + ((r - 1) * NB + i) / (2 * NB) * (T.rows[1] - T.rows[0])) + 0.14; if (t - t0 > -0.1 && t - t0 < 1.2) { const p = bagAt(r, i); sl.push({ t0, pos: p.add(v3(0.6, 0.2, 0)), vel: v3(1.2, 0.4, 0), size: 0.9, grow: 2, dur: 0.8, color: '#d8c39a', alpha: 0.35 }); } }
  // rain: rings on the river and puddles; the overflow pouring through the doorway
  if (raining(t)) {
    emit(T.rain, T.flood[0], 26, (t0, k) => ({ t0, at: v3(5 + R1(k) * 12, riverY(t0), -1 - R1(k + 1) * 26), n: 3, speed: 1, up: 2.5, size: 0.4, ring: 0.25 }), sp);
    emit(T.pour[0], T.pour[1], 8, (t0, k) => ({ t0, at: v3(0.2, -11.0, DZ0 + 0.5 + R1(k) * (DZ1 - DZ0 - 1)), n: 10, speed: 3, up: 3, size: 0.8, ring: false }), sp);
  }
  // the ditch: mud kicked up
  emit(T.ditch[0], T.ditch[1], 3, (t0) => { const x = lerp(-11.5, -0.4, arc(t0, T.ditch[0], T.ditch[1])); return { t0, at: v3(x, FLOOR + 0.2, -6.0), n: 8, speed: 2.5, up: 5, size: 0.8, ring: false }; }, dirt);
  // the furnishings pop in: a little puff
  for (const [t0, p] of [[T.bean, BEAN], [T.rod, v3(-3.2, FLOOR, -11.2)], [T.snacks, v3(-12.2, FLOOR, -9.8)], [T.sign, v3(-2.4, FLOOR, -1.8)]]) for (let j = 0; j < 6; j++) sl.push({ t0, pos: p.clone().add(v3((R1(j) - 0.5) * 2, 0.4, (R1(j + 3) - 0.5) * 2)), vel: v3((R1(j + 1) - 0.5) * 3, 1, (R1(j + 2) - 0.5) * 3), size: 0.9, grow: 2, dur: 0.7, color: '#e9dcc4', alpha: 0.4 });
  W.smoke.set(t, sl); W.splash.set(t, sp); W.dirt.set(t, dirt, 40);
  // bubbles from your mouth under water (pure in t)
  { const M = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
    if (t > T.sink[0] && t < T.popUp[0] + 0.1) { const c = W.you; c.root.updateMatrixWorld(true); const m0 = c.head.getWorldPosition(v3());
      for (let j = 0; j < 40; j++) { const t0 = T.sink[0] + j * 0.09 + R1(j) * 0.05, a = t - t0; if (a < 0) continue; const y = m0.y + 0.6 + a * 2.6; if (y > HIGH - 0.1) continue;
        M.compose(v3(m0.x + 0.3 * Math.sin(a * 5 + j) + 0.4, y, m0.z + 0.3 * Math.cos(a * 4 + j) + 0.3), q, v3(1, 1, 1).multiplyScalar(0.5 + R1(j + 7) * 0.9)); W.bubbles.setMatrixAt(k++, M); } }
    W.bubbles.count = k; W.bubbles.instanceMatrix.needsUpdate = true; }
  // the chunks themselves: three clods drop from the ceiling (the 2nd and 3rd onto your head and break)
  W.clods.forEach((cl, i) => { const t1 = T.chunks[i], t0 = t1 - 0.32, a = t - t0; cl.visible = tq >= t0 && tq < t1 + (i === 0 ? 1.0 : 0.02);
    if (!cl.visible) return; const yEnd = i === 0 ? FLOOR + 0.35 : FLOOR + W.youTop + 0.25; const y = Math.max(yEnd, CEIL - 0.3 - 0.5 * 36 * a * a); cl.position.set(ROOM.x + (i === 0 ? 1.4 : 0.05), y, ROOM.z + (i === 0 ? 0.6 : 0)); cl.rotation.set(a * 3, a * 2, 0); });
  // and the roof's chunks through the dog's hole
  W.holeClods.forEach((cl, i) => { const t0 = T.hole + i * 0.05, a = t - t0; cl.visible = tq >= t0 && a < 1.6; if (!cl.visible) return;
    const y = Math.max(FLOOR + 0.3, CEIL - 0.2 - 0.5 * 36 * a * a); cl.position.set(-7 + (R1(i) - 0.5) * 2, y, -1.3 + (R1(i + 9) - 0.5) * 1.8); cl.rotation.set(a * 3 + i, a * 2, 0); });
  // rain streaks (pure in t; a box round the diorama's front)
  { const on = raining(t), M = new THREE.Matrix4(), q = new THREE.Quaternion(); let k = 0;
    if (on) { const ry = riverY(t); for (let j = 0; j < W.rainN; j++) { const x = -22 + R1(j) * 46, z = -40 + R1(j + 1) * 40, sp0 = 52 + R1(j + 2) * 10, y0 = 40 - ((t * sp0 + R1(j + 3) * 70) % 70);
      const fl = x < 0 || x > 18 ? 0.4 : ry + 0.4; if (y0 < fl) continue; M.compose(v3(x, y0, z), q, v3(1, 1, 1)); W.rain.setMatrixAt(k++, M); } }
    W.rain.count = k; W.rain.instanceMatrix.needsUpdate = true; }
}

// ---- the VFX layer: the impact frame (the clod on your head), focus lines on the gags ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, H(W.you), cam); }
  im.uChroma.value = 0;
  const afx = { focus: 0, streak: 0, impact: 0 };
  if (t > T.chunks[1] && t < T.chunks[1] + 0.35) Object.assign(afx, { focus: 0.6 * (1 - (t - T.chunks[1]) / 0.35), color: 'rgba(255,255,255,0.45)', cx: 0.5, cy: 0.55, inner: 0.6 });
  if (t > T.hole && t < T.hole + 0.4) Object.assign(afx, { focus: 0.55 * (1 - (t - T.hole) / 0.4), color: 'rgba(255,255,255,0.4)', cx: 0.45, cy: 0.5, inner: 0.6 });
  if (t > T.popUp[0] + 0.1 && t < T.popUp[0] + 0.45) Object.assign(afx, { focus: 0.5 * (1 - (t - T.popUp[0] - 0.1) / 0.35), color: 'rgba(255,255,255,0.4)', cx: 0.55, cy: 0.5, inner: 0.62 });
  W.afx.set(t, afx);
  W.motes.material.uniforms.uT.value = t;
  W.motes.visible = !raining(t);
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  add('jump', 0, (u) => ({ pos: v3(13 + u * 1.0, 4.0, 24 - u * 1.5), look: v3(-3.5, -2.2, -7), fov: 60 }));
  add('under', 4.12, (u) => ({ pos: v3(9.6 - u * 0.8, -2.4, 19.5 - u * 1.2), look: v3(0.6, -2.7, -3.2), fov: 58 }));
  add('summer', 7.48, (u) => ({ pos: v3(15 + u * 1.5, -4.6, 27 + u * 1.5), look: v3(-1, -6.4, -8), fov: 62 }));
  add('dig', 11.36, (u) => ({ pos: v3(10.5 - u * 1.2, -6.6, 19.5 - u * 1.5), look: v3(-4.0, -7.4, -7), fov: 58 }));
  add('splash', 14.24, (u) => ({ pos: v3(8.0 - u * 0.6, -7.2, 16.5 - u * 0.8), look: v3(-3.6, -8.6, -6), fov: 58 }));
  add('bags', 17.02, (u) => ({ pos: v3(13 + u * 1.0, -5.8, 16 - u * 0.5), look: v3(0.6, -9.2, -9), fov: 60 }));
  add('bagwall', T.bagWall[0], (u) => ({ pos: v3(7.2 - u * 0.4, -8.6, 10.5 - u * 0.6), look: v3(1.6, -9.6, -3.6), fov: 58 }));
  add('chunks', T.bagWall[1], (u) => ({ pos: v3(-2.8 + u * 0.3, -7.6, 14.5 - u * 0.8), look: v3(-7.3, -8.0, -5.5), fov: 58 }));
  add('boards', 24.22, (u) => ({ pos: v3(2.6 + u * 0.4, -7.2, 17.5 - u * 0.5), look: v3(-7.2, -7.6, -6), fov: 60 }));
  add('brace', T.brace[0], (u) => ({ pos: v3(3.4, -7.2, 17.0), look: v3(-7.2, -7.6, -6), fov: 60 }));
  add('door', 28.68, (u) => ({ pos: W.camDoor.pos.clone().add(v3(0, 0, -u * 1.2)), look: W.camDoor.look, fov: 56 }));
  add('dog', 30.4, (u) => ({ pos: v3(1.8 - u * 0.4, 1.2, 16.5 - u * 1.0), look: v3(-7.0, -3.0, -3), fov: 58 }));
  add('sheet', 32.66, (u) => ({ pos: v3(2.5 - u * 0.4, 1.6, 18.5 - u * 1.0), look: v3(-9.5, -2.4, -4), fov: 60 }));
  add('mom', 36.08, (u) => ({ pos: v3(15.5 - u * 1.2, -5.8, 9.5 - u * 0.8), look: v3(0.2, -8.2, -16 + u * 5), fov: 58 }));
  add('blanket', 38.98, (u) => ({ pos: v3(12.5 - u * 0.6, -8.0, 8.5 - u * 0.5), look: v3(-0.4, -9.6, -8.2), fov: 58 }));
  add('hidden', T.hidden[0], (u) => ({ pos: v3(16 + u * 1.2, -6.2, 18 + u * 1.2), look: v3(-1.0, -8.6, -9), fov: 62 }));
  add('flood', 43.94, (u) => ({ pos: v3(11.5 - u * 0.6, -6.6, 18.5 - u * 0.8), look: v3(-3.2, -8.8, -6.5), fov: 60 }));
  add('rows', 46.88, (u) => ({ pos: v3(12.5 + u * 0.6, -6.4, 17.5 + u * 0.6), look: v3(-2.4, -9.0, -7.5), fov: 60 }));
  add('ditch', T.ditch[0] - 0.1, (u) => ({ pos: v3(3.6 - u * 0.6, -7.0, 15.5 - u * 0.6), look: v3(-4.6, -8.4, -5.8), fov: 58 }));
  add('floodwall', T.flood[0], (u) => ({ pos: v3(13.2, -6.2, 18.2), look: v3(-2.4, -9.0, -7.5), fov: 60 }));
  add('furnish', T.flood[1], (u) => ({ pos: v3(4.6 - u * 0.4, -7.4, 16.5 - u * 0.6), look: v3(-6.4, -8.0, -6.2), fov: 58 }));
  add('congrats', 54.98, (u) => ({ pos: v3(6.0 + u * 1.6, -4.2 + u * 0.8, 19.5 + u * 2.5), look: v3(-6.4, -6.2, -6.2), fov: 60 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome: hard switches on the "This is a ..." beats ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.bagWall[0] && t < T.bagWall[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.bags], keepSat: 1.35 });
  if (t >= T.brace[0] && t < T.brace[1]) return cm.set({ mono: 1, contrast: 1.25, only: [...W.boards, ...W.poles], keepSat: 1.35 });
  if (t >= T.hidden[0] && t < T.hidden[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.blanket], keepSat: 1.4 });
  if (t >= T.flood[0] && t < T.flood[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.bags], keepSat: 1.35 });
  return cm.set({ mono: 0 });
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.cam.position.copy(sh.pos);
  W.headHit = false; W.wade = 0;
  poseMom(t);
  poseYou(t, tq);
  poseDog(t);
  // the cap follows your head
  { const c = W.you; c.root.updateMatrixWorld(true); W.cap.position.copy(c.head.localToWorld(W.capAt.clone())); W.cap.quaternion.copy(c.head.getWorldQuaternion(new THREE.Quaternion())); }
  setAt(t, tq);
  W.scene.updateMatrixWorld(true);
  fx(t, tq);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // light: sunny; overcast in the rain
  const wet = raining(t) ? 1 : 0;
  applyEnv(ctx, wet ? RAIN : ENV);
  W.rim.intensity = wet ? 0.5 : 1.0;
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam);
  colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.chunks[1], 0.25, 0.35), sk(T.hole, 0.3, 0.3), sk(T.jump[1], 0.2, 0.15));
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; Lk.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: Lk }; }
  const wide = ['jump', 'summer', 'door', 'hidden', 'mom'].includes(sh.name);
  frame(ctx, t, sh, { steady: false, shake: 0, flash: 0, shadowSpan: wide ? 60 : 30, capT: t });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep822', { look: 'pro', avatars: [YOU, MOM] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.1; camera.updateProjectionMatrix();
  W.cam = new THREE.Object3D();
  // the reference's captions: sentence case, white, a thin black outline, a little below the middle
  Object.assign(ctx.cap.style, { fontSize: '74px', top: '1130px', webkitTextStroke: '9px #000', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.45)', letterSpacing: '-0.5px', fontWeight: '900' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'laugh', 'nervous', 'sad', 'angry', 'scared', 'terrified', 'pain', 'grin', 'suspicious', 'blink']);
  await loadSet822();
  W.wd = world(scene);
  // the cast
  U.skinGlow = 0.12;
  const mk = (av, skin, q) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c); return c; };
  W.you = mk(YOU, '#f0c49a', QS);
  W.mom = mk(MOM, '#f1c7a3', QM);
  U.skinGlow = 0.1;
  // no see-through character parts: alpha-blended avatar materials become cut-out and opaque (Alti faces keep theirs)
  for (const ch of [W.you, W.mom]) ch.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  for (const ch of [W.you, W.mom]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  // khaki trousers for you (the reference's kid): the legs' materials swapped for a plain khaki
  { const kh = new THREE.MeshStandardMaterial({ color: '#d9c7a0', roughness: 0.85 }), sh = new THREE.MeshStandardMaterial({ color: '#2b2b2e', roughness: 0.6 });
    W.you.legs.forEach((l) => l.traverse((o) => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); o.material = b.min.y < 0.55 * QS && b.max.y < 1.1 * QS ? sh : kh; } })); }
  { const c = W.you; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); W.youNeck = c.neck.getWorldPosition(v3()).y; W.youHip = c.hipY * c.q;
    const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); }); W.youTop = hb.max.y;
    // the red cap on the head's top (in the head's frame)
    W.cap = cap((hb.max.x - hb.min.x) * 1.02); scene.add(W.cap);
    const topW = v3((hb.min.x + hb.max.x) / 2, hb.max.y - (hb.max.y - hb.min.y) * 0.18, (hb.min.z + hb.max.z) / 2); W.capAt = c.head.worldToLocal(topW.clone()); }
  // the dog
  { const root = pf('farm-dog-723730', { s: 1 }); scene.add(root); const mixer = new THREE.AnimationMixer(root), acts = {};
    for (const cl of pfClips('farm-dog-723730')) { const a = mixer.clipAction(cl); a.play(); a.weight = 0; acts[cl.name] = a; }
    const bones = {}; root.traverse((o) => { if (o.isBone) bones[o.name] = o; });
    W.dog = { root, mixer, acts, bones }; }
  // the house's back door (the Polyfork house's door node) and its outward direction
  { W.wd.house.updateMatrixWorld(true); const dn = W.wd.house.getObjectByName('door'); W.doorLeaf = W.wd.house.getObjectByName('door-leaf'); W.doorLeaf0 = W.doorLeaf ? W.doorLeaf.rotation.y : 0;
    W.doorP = dn ? dn.getWorldPosition(v3()) : v3(-40, 0, -46); W.doorP.y = 0;
    const hc = new THREE.Box3().setFromObject(W.wd.house).getCenter(v3()), dd = W.doorP.clone().sub(hc); W.doorOut = Math.abs(dd.x) > Math.abs(dd.z) ? v3(Math.sign(dd.x), 0, 0) : v3(0, 0, Math.sign(dd.z));
    W.doorP.addScaledVector(W.doorOut, 1.0);
    const side0 = v3(-W.doorOut.z, 0, W.doorOut.x);
    W.camDoor = { pos: W.doorP.clone().addScaledVector(W.doorOut, 21).addScaledVector(side0, -8).add(v3(0, 4.6, 0)), look: W.doorP.clone().addScaledVector(W.doorOut, 5).add(v3(0, 3.0, 0)) }; }
  W.dogYaw = Number(Q.get('dogyaw') || 0); W.doorSwing = Number(Q.get('swing') || -1.6); W.dogPitchSign = Number(Q.get('dogpitch') || 1);
  // props
  W.ladder = (() => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#8a6038', roughness: 0.85 });
    const L = Math.hypot(LADDER.xb - LADDER.xt, -FLOOR + 1.5), ang = Math.atan2(LADDER.xb - LADDER.xt, -FLOOR + 1.5);
    for (const z of [-0.75, 0.75]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.22, L, 0.22), m); r.position.set(0, L / 2, z); g.add(r); }
    for (let y = 0.8; y < L - 0.3; y += 1.15) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 8), m); r.rotation.x = Math.PI / 2; r.position.set(0, y, 0); g.add(r); }
    g.position.set(LADDER.xb, FLOOR, LADDER.z); g.rotation.z = ang; g.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(g); return g; })();
  { W.shovelM = new THREE.Group(); const s = pf('shovel-997c4d', { s: 1 }); const b = new THREE.Box3().setFromObject(s), sz = b.getSize(v3());
    // stand it up along +y with the blade at the origin (its long axis: the biggest extent; the blade: the wider end)
    const ax = sz.x > sz.y && sz.x > sz.z ? 'x' : sz.z > sz.y ? 'z' : 'y';
    if (ax === 'x') s.rotation.z = Math.PI / 2; else if (ax === 'z') s.rotation.x = -Math.PI / 2;
    const inner = new THREE.Group(); inner.add(s); inner.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(inner); s.position.y -= b2.min.y; s.position.x -= (b2.min.x + b2.max.x) / 2; s.position.z -= (b2.min.z + b2.max.z) / 2; inner.updateMatrixWorld(true);
    // which end is the blade? the wider half
    const lo = new THREE.Box3(), hi = new THREE.Box3(), mid = (b2.max.y - b2.min.y) / 2; inner.traverse((o) => { if (o.isMesh) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) { const w = o.localToWorld(v3(p.getX(i), p.getY(i), p.getZ(i))); (w.y < mid ? lo : hi).expandByPoint(w); } } });
    if ((hi.max.x - hi.min.x) + (hi.max.z - hi.min.z) > (lo.max.x - lo.min.x) + (lo.max.z - lo.min.z)) { inner.rotation.x = Math.PI; inner.position.y = b2.max.y - b2.min.y; }
    W.shovelL = b2.max.y - b2.min.y; W.shovelM.add(inner); scene.add(W.shovelM); W.shovelM.visible = false; }
  W.bags = sandbags(NB * 3); scene.add(W.bags);
  W.boards = BOARDZ.map(() => { const b = board(12.3, 1.7); scene.add(b); b.visible = false; return b; });
  W.poles = POLES.map(([x, z]) => { const p = pole(CEIL - 0.28 - FLOOR, 0.34); p.position.set(x, FLOOR, z); scene.add(p); p.visible = false; return p; });
  W.sheet = sheet(); scene.add(W.sheet); W.sheet.visible = false;
  W.blanket = blanket(); W.blanket.position.set(0.02, DTOP + 0.55, (DZ0 + DZ1) / 2); scene.add(W.blanket); W.blanket.visible = false;
  W.bean = beanBag(); W.bean.position.copy(BEAN); W.bean.rotation.y = 0.5; scene.add(W.bean); W.bean.visible = false;
  W.rod = fishingRod(); W.rod.position.set(-3.2, FLOOR, -11.25); W.rod.rotation.set(-0.12, 0.3, 0.16); scene.add(W.rod); W.rod.visible = false;
  W.snacks = snacks(); W.snacks.position.set(-12.3, FLOOR, -9.6); W.snacks.rotation.y = 0.5; scene.add(W.snacks); W.snacks.visible = false;
  W.sign = sign(); W.sign.position.set(-2.3, FLOOR, -1.5); W.sign.rotation.y = -0.45; scene.add(W.sign); W.sign.visible = false;
  W.lights = stringLights(v3(RX0 + 0.3, CEIL - 0.45, -0.6), v3(RX1 - 0.3, CEIL - 0.45, -0.6), 22, 0.6); scene.add(W.lights); W.lights.visible = false;
  W.lantern = lantern(); W.lantern.position.set(-12.9, FLOOR, -1.6); scene.add(W.lantern); W.lantern.visible = false;
  W.ditch = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.04, 0.9), new THREE.MeshStandardMaterial({ color: '#2c241d', roughness: 0.5 })); W.ditch.position.set(-6, FLOOR + 0.02, -6.0); W.ditch.receiveShadow = true; scene.add(W.ditch); W.ditch.visible = false;
  // clods
  const clodM = new THREE.MeshStandardMaterial({ color: '#8a5e39', roughness: 1, flatShading: true });
  W.clods = [0.55, 0.42, 0.48].map((r) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), clodM); m.castShadow = true; m.visible = false; scene.add(m); return m; });
  W.holeClods = Array.from({ length: 9 }, (_, i) => { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.25 + R1(i) * 0.3, 0), clodM); m.castShadow = true; m.visible = false; scene.add(m); return m; });
  // effects
  W.smoke = smoke(scene, 400);
  W.splash = splashes(scene, 500, 14);
  W.dirt = splashes(scene, 400, 1, { color: '#6e4e33', emissive: '#000000', ei: 0, rough: 1, chunks: true });
  W.bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: '#e8f8ff', roughness: 0.05, emissive: '#7fd0ff', emissiveIntensity: 0.4 }), 60); W.bubbles.frustumCulled = false; W.bubbles.count = 0; scene.add(W.bubbles);
  W.rainN = 1400; W.rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 1.1, 0.035), new THREE.MeshBasicMaterial({ color: '#dfe9f5' }), W.rainN); W.rain.frustumCulled = false; W.rain.count = 0; W.rain.userData.noAO = true; scene.add(W.rain);
  // pollen motes in the sun (pure in t)
  { const n = 380, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = -40 + R1(i) * 70; pos[i * 3 + 1] = -12 + R1(i + 7) * 24; pos[i * 3 + 2] = -30 + R1(i + 13) * 36; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.4 + s) * 0.8; p.y += sin(uT * 0.7 + s * 1.3) * 0.5; p.z += cos(uT * 0.5 + s) * 0.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(110.0 / -mv.z, 1.0, 4.0); vA = 0.55 + 0.45 * sin(uT * 2.0 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.95, 0.8) * 1.3, a * 0.3 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); }
  // a cool rim from behind, a soft warm fill from the camera side
  { W.rim = new THREE.DirectionalLight('#cfe0ff', 1.0); W.rim.position.set(-60, 45, -80); scene.add(W.rim, W.rim.target);
    const fill = new THREE.DirectionalLight('#ffe4c4', 0.3); fill.position.set(20, 6, 60); scene.add(fill, fill.target); }
  // the sky: the Ponlai noon plate on a band; the ponlook finish
  installPonlai(ctx, { fog: { density: 0.03, falloff: 0.02, base: 0 }, key: 0.2, strength: 0.4, minEx: 0.85, maxEx: 1.3, local: 0.22 }); W.pl = ctx.ponlai;
  try { const tx = await loadPlate('/web/assets/ponlai/heart_noon.jpg'); W.skyPlate = W.pl.plate(tx, { radius: 2600, arc: 140, elev0: 0, elev1: 64, horizonV: 0.64, yaw: Math.PI * 1.25 }); } catch { /* none */ }
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  // no motion blur anywhere: the sub-frames only anti-alias (no see-through doubles of anything that moves)
  if (ctx.pro) ctx.pro.shutter = 0;
  W.cm = installColorMono(ctx);
  for (const o of [W.bags, ...W.boards, ...W.poles, W.blanket]) W.cm.keep(o);
  W.afx = installActionFX(ctx);
  window.__ep822 = { W, THREE, ctx, T };
  console.warn('ep822 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ youNeck: +W.youNeck.toFixed(2), youTop: +W.youTop.toFixed(2), youHip: +W.youHip.toFixed(2), door: W.doorP.toArray().map((x) => +x.toFixed(1)), out: W.doorOut.toArray().map((x) => +x.toFixed(2)), shovelL: +W.shovelL.toFixed(2), fence: +W.wd.fenceLen.toFixed(1) }));
  void RZ0; void BED; void BAG_L; void BAGZ0; void STAIR; void HOLE; void lp3; void easeInOut;
  return expose(ctx, renderAt, 54.0, T);
}
