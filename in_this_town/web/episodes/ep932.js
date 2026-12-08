// ep932: remake of Pile To Palace's "How a Bedroom Becomes a Trampoline Park" (YouTube hcPm7pANsFU, 38.9 s, 9:16) on its own audio.
// One unbroken cut-away shot, as the original. Set: engine/tramp932.js. Warm amber key, vivid and clear; render --samples 1; pure in t.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?lineup=a,b,c (avatars in a row)   ?nocap=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { splashes } from '../engine/castle781.js';
import { puffs } from '../engine/beach873.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import * as H from '../engine/tramp932.js';
import { aim } from '../engine/hay953.js';
import { rs, lookAtP, reach, measure, legs, sitKnees, side, face } from '../engine/rig953.js';

const { HX, CE, ZB, FX, FD, PD, hash } = H;
let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const PI = Math.PI, QS = 0.95;
const AV = { you: Q.get('you') || 'farm_red_kid', mom: Q.get('mom') || 'farm_classic_mom' };
const k01 = (t, a, b) => clamp((t - a) / (b - a)), ez = (t, a, b) => easeInOut(k01(t, a, b)), wd = (t, a, b) => t >= a && t < b;

const ENV = { ...DAY, ...P({ top: '#2f7fd8', horizon: '#d8e6f0', haze: '#e6e2d4', sunColor: '#ffc88c', hemiSky: '#d6def0', hemiGround: '#a07850' }),
  sunDir: v3(-0.5, 0.66, 0.85), sunI: qn('sun', 2.7), sunDisc: 0, hemiI: qn('hem', 0.85), amb: 0.08, envI: 0.4, exposure: qn('ex', 0.92), bloom: 0, vig: 0, saturation: qn('sat', 1.1), contrast: qn('con', 1.08), clarity: 0.3, bounce: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- the beats (seconds)
const T = { mat: 2.4, ceil: 6.55, open: 8.5, wall: 13.45, pads: [14.85, 15.65], head: 20.36, rim: 21.3, dig: [21.95, 22.28, 22.6], thr: 22.75, foam: [22.75, 23.45], dive: 24.2, out: 27.75, bed: 26.85, onbed: 29.3, door2: 32.85, mom: 33.1, momJ: 36.1, momIn: 37.4 };
const IMPACT = [{ t: T.ceil, mode: 3, at: () => v3(0, CE, -3.6) }, { t: T.wall, mode: 3, at: () => v3(-HX, 5, -3.6) }, { t: T.momIn, mode: 3, at: () => v3(4.7, 0, -3) }];
// contacts with the mat: [t, x, z, depth]
const CON = [[4.0, -3.0, -4.4, 0.9], [5.0, -1.5, -3.8, 1.05], [6.0, 0, -3.6, 1.0], [7.0, 0.05, -3.6, 0.9], [7.42, 0.05, -3.6, 0.22], [9.2, 0.2, -3.6, 0.6], [10.05, -1.6, -3.6, 1.0], [11.6, 2.9, -3.6, 1.0], [14.35, -4.7, -3.4, 0.35], [16.4, -4.2, -3.4, 0.6], [16.95, -3.0, -3.6, 1.0], [18.7, 0.6, -3.6, 1.2], [T.head, -2.2, -3.6, 0.95], [20.95, -2.0, -3.6, 0.5], [23.5, 0.9, -2.6, 0.9], [28.1, 0.9, -3.4, 1.35], [T.momJ, -3.0, -4.2, 1.1]];
const WC = 0.17;
const dip = (c, t) => { const u = t - c[0]; if (Math.abs(u) < WC) return c[3] * (0.5 + 0.5 * Math.cos(u / WC * PI)); if (u > 0 && u < 1) return -c[3] * 0.22 * Math.exp(-(u - WC) * 5.5) * Math.sin((u - WC) * 26); return 0; };
const press = (t) => CON.reduce((a, c) => a + (Math.abs(t - c[0]) < WC ? dip(c, t) : 0), 0);

// ---- camera keys: [t, cx, cy, D]
const CAM = [[0, 0.1, 4.9, 30.5], [3, 0.1, 4.9, 30.5], [8.1, 0.0, 5.2, 31.5], [9.5, 0.0, 7.3, 41], [11.2, 0.2, 7.6, 41], [12.3, 0.7, 6.8, 40], [13.4, -1.3, 5.6, 36.5], [14.5, -1.5, 4.9, 34], [15.6, -0.8, 5.4, 36], [17, 0, 6.2, 39.5], [19.3, 0, 7.4, 41], [20.3, -0.9, 4.8, 34], [21.1, -0.7, 4.2, 32.5], [22, 1.9, 2.9, 32], [23.5, 2.1, 3.1, 33.5], [24.2, 2.3, 2.9, 33], [25.2, 2.8, 2.4, 29.5], [26.4, 2.8, 2.6, 29.5], [27.3, 0.2, 7.2, 41.5], [29.3, 0.1, 7.7, 41], [30.2, 0, 8.6, 37.5], [31.3, 0, 8.4, 38], [32.6, 0, 7.2, 41], [35.4, -0.3, 6.7, 40], [36.3, -0.2, 6.5, 40], [37.3, 1.1, 5.6, 38.5], [38.93, 1.5, 5.0, 35]];
function camAt(t) { let i = 0; while (i < CAM.length - 2 && t >= CAM[i + 1][0]) i++; const a = CAM[i], b = CAM[i + 1], k = easeInOut(k01(t, a[0], b[0])); const x = lerp(a[1], b[1], k), y = lerp(a[2], b[2], k), D = lerp(a[3], b[3], k); return { pos: v3(x * 1.0, y + 3.1, D), look: v3(x, y, -3), fov: 36 }; }

// ---- acting helpers
// feet f, yaw, then a turn about the body's middle (pitch = forward)
function body(c, f, yaw, pitch = 0, roll = 0) { rs(c); c.root.visible = true; c.root.rotation.set(pitch, yaw, roll); const mid = 2.5, o = v3(0, -mid, 0).applyEuler(c.root.rotation); c.root.position.set(f.x + o.x, f.y + mid + o.y, f.z + o.z); c.root.updateMatrixWorld(true); }
const A = (c, s, x, y, z, pole) => reach(c, s, side(c, s, x, y, z), pole || v3(0, -1, 0.1));
const rest = (c) => { for (const s of [0, 1]) c.arms[s].rotation.z = 0.12 * c.sx[s]; };
const armsUp = (c, a = 2.45, wob = 0) => { for (const s of [0, 1]) { c.arms[s].rotation.z = (a + wob) * c.sx[s]; c.elbow[s].rotation.x = -0.25; } };
const bend = (c, k) => legs(c, 0, 0, k);
const arc = (t, t0, t1, p0, p1, h) => { const u = k01(t, t0, t1), p = p0.clone().lerp(p1, u); p.y += 4 * h * u * (1 - u); return p; };
const hop = (t, i0, i1, h) => { const a = CON[i0], b = CON[i1]; const p = arc(t, a[0], b[0], v3(a[1], 0, a[2]), v3(b[1], 0, b[2]), h); p.y -= press(t); return p; };
const squat = (t) => clamp(press(t) * 0.55);

const ORB = []; let heads = [];
const PIT = v3(4.65, 0, -3.1);
// the pose in the pit, head out: up 0..1
function inPit(c, up, t) { body(c, v3(PIT.x, lerp(-6.4, -3.7, up), PIT.z), 0); rest(c); c.arms.forEach((a) => a.scale.setScalar(0.01)); heads.push({ x: PIT.x, z: PIT.z, r: 1.2 * up }); }

function kid(t) {
  const c = W.you; c.root.visible = true; c.arms.forEach((a) => a.scale.set(1, 1, 1)); let fc = 'happy', look = null;
  const D0 = v3(-4.15, 0, ZB - 0.75);
  const onBed = () => { const b = W.hang.position; return b.y + 1.55; };
  if (t < 3.35) {           // in the doorway
    body(c, D0, 0.15); rest(c); const snap = ez(t, 0.1, 0.3) * (1 - ez(t, 1.7, 2.0)), hips = ez(t, 2.45, 2.65) * (1 - ez(t, 2.8, 2.95)), up = ez(t, 2.85, 3.0);
    if (snap > 0) reach(c, 1, side(c, 1, 0.95 + 0.15 * Math.sin(t * 14), lerp(2.4, 4.2, snap) + 0.35 * Math.max(0, Math.sin(t * 12)), 1.4));
    if (hips > 0) for (const s of [0, 1]) reach(c, s, side(c, s, 0.95, 2.5, 0.4), v3(c.sx[s], 0, -0.3), hips);
    if (up > 0) armsUp(c, 2.95 * up, 0.05 * Math.sin(t * 22)); const cr = ez(t, 3.12, 3.28); if (cr > 0) bend(c, 0.5 * cr);
    if (t < 2.4) look = t < 1.9 ? v3(3 - t, 4 + 3 * t, 6) : v3(0, 1, -3); fc = t < 0.35 ? 'smug' : t < 2.4 ? 'smug' : 'grin';
  } else if (t < 4.0) { const p = arc(t, 3.3, 4.0, D0, v3(-3.0, 0, -4.4), 1.7); p.y -= press(t); body(c, p, 0.25); armsUp(c, lerp(2.95, 2.4, ez(t, 3.6, 3.9)), 0.05 * Math.sin(t * 16)); bend(c, 0.25 + squat(t)); fc = 'laugh'; }
  else if (t < 5.0) { const p = hop(t, 0, 1, 2.5); body(c, p, 0.2 * Math.sin(t * 4)); armsUp(c, 2.3, 0.35 * Math.sin(t * 12)); bend(c, Math.max(squat(t), 0.15)); fc = 'laugh'; }
  else if (t < 6.0) { const p = hop(t, 1, 2, 2.9); body(c, p, 0); armsUp(c, 2.4, 0.3 * Math.sin(t * 12)); bend(c, Math.max(squat(t), 0.18)); fc = 'laugh'; }
  else if (t < 7.0) {       // the ceiling
    const top = CE - 5.45, u = k01(t, 6.0, T.ceil), d = k01(t, T.ceil + 0.06, 7.0); let y = t < T.ceil ? top * (1 - (1 - u) ** 2) : top * (1 - d * d); y -= press(t); body(c, v3(0.02, y, -3.6), 0);
    const g = ez(t, T.ceil - 0.02, T.ceil + 0.12); armsUp(c, lerp(1.6, 2.3, u)); if (g > 0) for (const s of [0, 1]) reach(c, s, side(c, s, 0.75, 4.55, 0.1), v3(c.sx[s], 0.2, 0), g); bend(c, Math.max(squat(t), 0.12 * g)); if (t > T.ceil && t < T.ceil + 0.1) c.root.scale.y = 0.93; fc = t < T.ceil ? 'laugh' : 'pain'; }
  else if (t < 9.2) {       // rubs the head; the ceiling opens
    const p = t < 7.42 ? hop(t, 3, 4, 0.45) : v3(0.05, -0.1 - press(t), -3.6); body(c, p, 0.08 * Math.sin(t * 3)); const two = 1 - ez(t, 7.5, 7.7), rub = 0.12 * Math.sin(t * 15); rest(c);
    const up = 1 - ez(t, 8.85, 9.0); reach(c, 0, side(c, 0, 0.6, 4.6 + rub * 0.5, 0.25), v3(c.sx[0], 0.2, 0), up); if (two > 0) reach(c, 1, side(c, 1, 0.75, 4.55, 0.1), v3(c.sx[1], 0.2, 0), two); bend(c, Math.max(squat(t), 0.06)); fc = t < 8.2 ? 'pain' : t < 8.6 ? 'suspicious' : 'surprised'; if (t > 8.2) look = v3(0.3, 14, 2); if (t < 8.1) ORB.push(c); }
  else if (t < 10.05) { const p = hop(t, 5, 6, 4.2); body(c, p, lerp(0, 1.2, ez(t, 9.75, 10.0))); armsUp(c, 2.4, 0.3 * Math.sin(t * 13)); bend(c, Math.max(squat(t), 0.2)); fc = 'grin'; }
  else if (t < 11.6) {      // superman through the attic
    const p = hop(t, 6, 7, 8.2), u = k01(t, 10.05, 11.6), k = ez(t, 10.12, 10.5) * (1 - ez(t, 11.25, 11.55)); body(c, p, 1.2, 1.25 * k + (u > 0.6 ? 0.2 : -0.2) * k); for (const s of [0, 1]) { c.arms[s].rotation.x = lerp(-0.3, -2.95, k); c.arms[s].rotation.z = 0.15 * c.sx[s]; c.legs[s].rotation.x = 0.18 * k + 0.12 * Math.sin(t * 18 + s * 3); } if (k < 0.15) bend(c, squat(t)); else c.neck.rotation.x = -0.7 * k; fc = 'laugh'; }
  else if (t < 12.5) { const b = v3(5.35, 0.42, -3.6); const p = arc(t, 11.6, 12.5, v3(2.9, 0, -3.6), b, 4.0); p.y -= press(t); body(c, p, 1.0, 0, -0.1 * k01(t, 11.7, 12.4)); armsUp(c, 2.2, 0.4 * Math.sin(t * 18)); bend(c, Math.max(squat(t), 0.15 + 0.3 * k01(t, 12.35, 12.5))); fc = t < 12.1 ? 'grin' : 'nervous'; }
  else if (t < T.wall) { const u = k01(t, 12.5, T.wall), p = arc(t, 12.5, T.wall, v3(5.35, 0.42, -3.6), v3(-HX + 0.72, 2.6, -3.6), 3.0); body(c, p, lerp(0.4, -PI / 2, ez(t, 12.75, 13.25)), 0, 0.35 * Math.sin(u * PI)); for (const s of [0, 1]) { c.arms[s].rotation.z = (1.5 + 0.5 * Math.sin(t * 24 + s * 2)) * c.sx[s]; c.legs[s].rotation.x = 0.5 * Math.sin(t * 20 + s * PI); } fc = 'terrified'; }
  else if (t < 14.35) {     // splat, slide
    const sl = k01(t, T.wall + 0.28, 14.3), y = lerp(2.6, 0, sl * sl), q = Math.exp(-(t - T.wall) * 9); body(c, v3(-HX + 0.72 - 0.05, y, -3.6), -PI / 2); for (const s of [0, 1]) { c.arms[s].rotation.z = 2.3 * c.sx[s] * (1 - 0.5 * sl); c.legs[s].rotation.z = 0.35 * c.sx[s] * (1 - sl); } c.root.scale.set(1 + 0.18 * q, 1 + 0.06 * q, 1 - 0.3 * q); fc = 'pain'; }
  else if (t < 16.0) {      // sits dizzy, gets up
    const st = ez(t, 15.65, 15.95), k = ez(t, 14.35, 14.5); body(c, v3(lerp(-5.6, -4.1, ez(t, 14.35, 14.55)), -0.06 - press(t), -3.4), lerp(-PI / 2, 0.35, k)); if (st < 0.5) { sitKnees(c); for (const s of [0, 1]) A(c, s, 0.85, 1.0, 1.1); } else { bend(c, 0.4 * (1 - st) * 2); rest(c); } c.neck.rotation.z = 0.22 * Math.sin(t * 7) * (1 - st); fc = t < 15.2 ? 'pain' : t < 15.6 ? 'surprised' : 'happy'; if (t > 15.2) look = v3(2, 5, -2); if (t < 15.25) ORB.push(c); }
  else if (t < 16.4) { body(c, v3(-4.15, -0.06 - press(t), -3.4), 0.2); rest(c); bend(c, squat(t) + 0.05); if (t > 16.2) armsUp(c, 1.6 * ez(t, 16.2, 16.4)); fc = 'grin'; look = v3(4, 5, 0); }
  else if (t < 16.95) { const p = hop(t, 9, 10, 1.8); body(c, p, lerp(0, -PI / 2, ez(t, 16.6, 16.9))); armsUp(c, 2.3); bend(c, Math.max(squat(t), 0.15)); fc = 'grin'; }
  else if (t < 17.48) { const p = arc(t, 16.95, 17.48, v3(-3, 0, -3.6), v3(-5.05, 3.0, -3.6), 1.0); p.y -= press(t); body(c, p, -PI / 2, -0.25 * k01(t, 17.1, 17.4)); for (const s of [0, 1]) c.arms[s].rotation.x = -2.3; bend(c, Math.max(squat(t), 0.5 * k01(t, 17.2, 17.48))); fc = 'grin'; }
  else if (t < 18.08) { const u = k01(t, 17.48, 18.08), p = arc(t, 17.48, 18.08, v3(-5.05, 3.0, -3.6), v3(5.05, 3.0, -3.6), 1.7); body(c, p, lerp(-PI / 2, PI / 2, ez(t, 17.5, 17.72)), 0.9 * Math.sin(u * PI)); for (const s of [0, 1]) c.arms[s].rotation.x = -2.5; bend(c, 0.5 * (1 - Math.sin(u * PI))); fc = 'laugh'; }
  else if (t < 18.7) { const u = k01(t, 18.08, 18.7), p = arc(t, 18.08, 18.7, v3(5.05, 3.0, -3.6), v3(0.6, 0, -3.6), 1.4); p.y -= press(t); body(c, p, lerp(PI / 2, -PI / 2, ez(t, 18.1, 18.3)), 0.4 * Math.sin(u * PI)); for (const s of [0, 1]) c.arms[s].rotation.x = -2.2 * (1 - 0.5 * u); bend(c, Math.max(squat(t), 0.4 * (1 - u))); fc = 'laugh'; }
  else if (t < T.head) {    // the flip: one and a half turns, onto the head
    const a = CON[11], b = CON[12], u = k01(t, a[0], b[0]), p = arc(t, a[0], b[0], v3(a[1], 0, a[2]), v3(b[1], 0, b[2]), 8.2); p.y -= press(t); const k = ez(t, 18.85, 20.2), tuck = ez(t, 18.95, 19.25) * (1 - ez(t, 19.75, 20.1)); body(c, p, u < 0.12 ? lerp(-PI / 2, PI / 2, ez(t, 18.7, 18.9)) : PI / 2, 3 * PI * k);
    if (tuck > 0.02) { for (const s of [0, 1]) { c.legs[s].rotation.x = -1.9 * tuck; c.knee[s].rotation.x = 2.1 * tuck; c.arms[s].rotation.x = -1.1 * tuck; c.elbow[s].rotation.x = -0.9 * tuck; } } else if (u < 0.12) bend(c, squat(t)); if (t > 20.05) for (const s of [0, 1]) { c.arms[s].rotation.z = 0.9 * c.sx[s]; c.legs[s].rotation.x = 0.25 * Math.sin(t * 22 + s * PI); } fc = t < 19.8 ? 'grin' : 'terrified'; }
  else if (t < 21.8) {      // on the head, topple, up again
    const y = -press(t), w = t - T.head, top = ez(t, 20.66, 20.95), up = ez(t, 21.35, 21.75), ang = 3 * PI + (PI / 2) * top + (PI / 2) * up; const lie = Math.sin((top + up) * PI / 2);
    const f = v3(lerp(-2.2, 0.75, up) + 0.2 * top, y - 1.85 * (up > 0 ? 1 - Math.sin(up * PI / 2) : 1 - Math.cos(top * PI / 2)), lerp(-3.6, -2.4, up)); body(c, f, PI / 2, ang); if (top < 0.5) { for (const s of [0, 1]) { c.arms[s].rotation.z = 1.2 * c.sx[s]; c.legs[s].rotation.x = 0.35 * Math.sin(t * 17 + s * PI); } c.root.scale.y = 1 - 0.1 * Math.exp(-w * 12); } else if (up > 0.05 && up < 0.95) { bend(c, 0.5 * Math.sin(up * PI)); for (const s of [0, 1]) c.arms[s].rotation.x = -0.6; } else if (up <= 0.05) for (const s of [0, 1]) c.arms[s].rotation.z = 0.7 * c.sx[s]; void lie;
    fc = 'pain'; if (t > 20.95 && t < 21.4) ORB.push(c); if (up >= 0.95) fc = 'focused'; }
  else if (t < 23.5) {      // digs the pit, throws the shovel away, watches the foam fall
    body(c, v3(0.75, -0.08 - press(t), lerp(-2.4, -2.6, ez(t, 23, 23.4))), PI / 2 - 0.25); rest(c); fc = 'focused';
    if (t < T.thr + 0.12) { const n = 0.33, ph = t < 21.9 ? 0 : ((t - 21.9) % n) / n, j = t < 21.9 ? 0 : Math.sin(ph * PI * 2); c.torso.rotation.x = 0.28 - 0.22 * j; bend(c, 0.14); const got = ez(t, 21.62, 21.85), th = ez(t, T.thr - 0.1, T.thr + 0.1); const tip = v3(3.5, -0.5 + 1.3 * Math.max(0, j) - 0.5 * Math.max(0, -j), -1.6).lerp(v3(1.8, 6.4, -1.4), th), grip = v3(1.1, 3.1 + 0.3 * j, -1.7).lerp(v3(0.9, 3.6, -1.5), th); W.sh.visible = t > 21.5; W.shAim = [v3(9, 12, 2).lerp(tip, got), v3(8, 15, 2).lerp(grip, got)]; if (got > 0.6) { const d = tip.clone().sub(grip).normalize(); reach(c, 1, grip.clone().addScaledVector(d, 0.25), v3(0, -1, 0.1)); reach(c, 0, grip.clone().addScaledVector(d, 1.35), v3(0, -1, 0.1)); } look = v3(4, -1, -2); }
    else { const u = t - T.thr - 0.12; W.sh.visible = u < 0.7; const o = v3(1.6 - 12 * u, 5.2 + 14 * u - 6 * u * u, -1.4 + 8 * u), a = 0.9 + u * 9; W.shAim = [o.clone().add(v3(Math.cos(a) * 2, Math.sin(a) * 2, 0)), o.clone().add(v3(-Math.cos(a) * 1.4, -Math.sin(a) * 1.4, 0))]; look = v3(4.7, 4 - 4 * k01(t, 22.9, 23.3), -2); fc = 'grin'; if (t > 23.3) { bend(c, squat(t)); for (const s of [0, 1]) c.arms[s].rotation.x = 0.8 * k01(t, 23.3, 23.45); } } }
  else if (t < T.dive) {    // the dive
    const u = k01(t, 23.5, T.dive), p = arc(t, 23.5, T.dive, v3(0.75, 0, -2.6), v3(PIT.x, -2.3, PIT.z), 5.2); p.y -= press(t); body(c, p, PI / 2, lerp(0, 2.65, ez(t, 23.56, 24.15))); const k = ez(t, 23.55, 23.75); for (const s of [0, 1]) { c.arms[s].rotation.x = lerp(0.6, -2.95, k); c.arms[s].rotation.z = 0.12 * c.sx[s]; } if (u < 0.1) bend(c, squat(t)); fc = 'laugh'; if (t > 24.05) heads.push({ x: PIT.x, z: PIT.z, r: 1.2 }); }
  else if (t < 25.15) {     // under: two legs kick out of the blocks, then sink
    const s0 = ez(t, 24.9, 25.15), k = k01(t, T.dive, T.dive + 0.25); body(c, v3(PIT.x, lerp(-2.6, -3.5, k) - 2.4 * s0, PIT.z), 0.6, PI); for (const s of [0, 1]) { c.legs[s].rotation.x = 0.45 * Math.sin(t * 16 + s * PI); c.knee[s].rotation.x = 0.5 + 0.4 * Math.sin(t * 16 + s * PI + 1); c.arms[s].scale.setScalar(0.01); } heads.push({ x: PIT.x, z: PIT.z, r: 1.25 * (1 - s0) }); fc = 'happy'; }
  else if (t < T.out) {     // the hands, then a sleepy head
    const up = ez(t, 25.6, 25.95); inPit(c, up, t); const h = ez(t, 25.35, 25.55) * (1 - ez(t, 26.0, 26.3)); if (h > 0) for (const s of [0, 1]) reach(c, s, v3(PIT.x + 1.0 * c.sx[s], 0.7 + 0.6 * h + 0.25 * Math.sin(t * 15 + s), PIT.z + 0.3), v3(c.sx[s], 0, 0), h); if (t < 25.35) c.root.visible = false; const z = t > 26.05 && t < 27.0; c.neck.rotation.z = z ? 0.2 + 0.06 * Math.sin(t * 3) : 0; fc = t < 25.9 ? 'surprised' : 'sad'; W.zz = z ? 1 : 0; if (t > 27.05) { look = v3(0, 12, -2); fc = t < 27.5 ? 'surprised' : 'grin'; } if (z) { c.setFace('neutral', { blink: true }); fc = null; } }
  else if (t < 28.1) { const p = arc(t, T.out, 28.1, v3(PIT.x, -3.3, PIT.z), v3(0.9, 0, -3.4), 4.4); p.y -= press(t); body(c, p, -0.5); armsUp(c, 2.4); bend(c, Math.max(0.2, squat(t))); fc = 'grin'; heads.push({ x: PIT.x, z: PIT.z, r: 1.3 * (1 - k01(t, 27.8, 28)) }); }
  else if (t < T.onbed) {   // up into the bed
    const u = k01(t, 28.1, T.onbed), yB = onBed(), p = v3(lerp(0.9, 0.35, u), 0, -3.4); const up = k01(t, 28.1, 28.95), dn = k01(t, 28.95, T.onbed); p.y = t < 28.95 ? 11.9 * (1 - (1 - up) ** 2) : lerp(11.9, yB - 1.78, dn * dn); p.y -= press(t); p.z = lerp(-3.4, W.hang.position.z + 0.0, ez(t, 28.75, 29.1)); p.z += 3.2 * Math.sin(k01(t, 28.35, 29.05) * PI); const k = ez(t, 28.75, 29.25); body(c, p, lerp(0, PI / 2, ez(t, 28.5, 28.9)), -PI / 2 * k); armsUp(c, 2.3 * (1 - 0.5 * k), 0.2 * Math.sin(t * 14)); if (t > 28.6 && k < 0.98) for (const s of [0, 1]) { c.legs[s].rotation.x = -0.9 * Math.sin(k * PI); c.knee[s].rotation.x = 0.8 * Math.sin(k * PI); } else bend(c, squat(t)); fc = t < 28.8 ? 'grin' : 'happy'; }
  else if (t < 31.35) {     // asleep, sits up
    const yB = onBed(), sit = ez(t, 30.75, 31.05), bx = W.hang.position.x; if (sit < 0.5) { const q = 0.35 * Math.exp(-(t - T.onbed) * 6) * Math.abs(Math.sin((t - T.onbed) * 12)); body(c, v3(bx + 0.35, yB - 1.78 + q + 0.04 * Math.sin(t * 3), W.hang.position.z), PI / 2, -PI / 2 + 0.08 + 0.25 * sit); for (const s of [0, 1]) c.arms[s].rotation.x = -0.25; W.zz = wd(t, 29.6, 30.7) ? 2 : 0; if (t < 30.7) { c.setFace('happy', { blink: true }); fc = null; } }
    else { body(c, v3(bx - 0.2, yB - 0.35, W.hang.position.z), 0.9); sitKnees(c); for (const s of [0, 1]) A(c, s, 0.55, 1.5, 1.4); fc = 'grin'; look = W.cv; } }
  else {                    // stands on the bed
    const yB = onBed(), bx = W.hang.position.x, b = wd(t, 31.45, 32.5) ? 0.5 * Math.abs(Math.sin((t - 31.45) * 8.97)) : 0; body(c, v3(bx + 0.1, yB + b - 0.32, W.hang.position.z), 0.1); rest(c); const st = k01(t, 31.35, 31.5); bend(c, 0.5 * (1 - st) + (b < 0.12 && t < 32.5 ? 0.12 : 0.03));
    if (t < 32.5) { for (const s of [0, 1]) reach(c, s, side(c, s, 1.5, 4.4 + 0.35 * Math.sin(t * 9), 0.4), v3(c.sx[s], -0.5, 0)); fc = 'smug'; look = W.cv; }
    else if (t < 34.0) { const k = ez(t, 33.1, 33.3); for (const s of [0, 1]) reach(c, s, side(c, s, 0.9, lerp(2.4, 4.1, k), 0.7), v3(c.sx[s], -0.3, 0)); fc = t < 33.15 ? 'smug' : 'scared'; look = t < 33.1 ? W.cv : v3(-4, 4, -6); }
    else if (t < 35.8) { const k = wd(t, 34.5, 35.1) ? 1 : 0; for (const s of [0, 1]) reach(c, s, side(c, s, 1.3, k ? 3.4 : 2.5, 0.7), v3(c.sx[s], -1, 0)); fc = 'nervous'; look = v3(-4, 4, -5); c.neck.rotation.z = 0.05 * Math.sin(t * 5); }
    else if (t < T.momIn) { for (const s of [0, 1]) reach(c, s, side(c, s, 0.72, 4.5, 0.3), v3(c.sx[s], 0.1, 0), ez(t, 35.8, 36.0)); fc = t < 36.2 ? 'surprised' : 'shocked'; look = W.mom.root.position.clone().add(v3(0, 4, 0)); }
    else { const k = Math.sin(t * 20); bend(c, 0.1); for (const s of [0, 1]) reach(c, s, side(c, s, s ? 0.5 : 0.5, 2.6 + 0.12 * k, 0.85), v3(c.sx[s], -0.4, 0)); fc = 'laugh'; look = v3(5, 0, 2); c.torso.rotation.x = 0.18 + 0.05 * k; } }
  if (look && c.root.visible) lookAtP(c, look, 0.7);
  if (fc) face(c, fc, t);
}
function mom(t) {
  const c = W.mom, z0 = ZB - 0.55; c.arms.forEach((a) => a.scale.set(1, 1, 1)); c.root.visible = t > T.mom - 0.35; if (!c.root.visible) return; let fc = 'angry';
  if (t < 35.75) { const k = k01(t, T.mom - 0.3, T.mom + 0.45), w = t * 13; body(c, v3(-4.1, 0, lerp(ZB - 4.2, z0, easeOut(k))), 0.12); rest(c); if (k < 1) { legs(c, w, 0.55); c.torso.rotation.x = 0.12; }
    reach(c, 0, side(c, 0, 0.98, 2.5, 0.35), v3(c.sx[0], 0, -0.4)); const wag = wd(t, 33.9, 35.45); if (wag) reach(c, 1, side(c, 1, 1.15 + 0.18 * Math.sin(t * 13), 4.55, 1.15), v3(c.sx[1], -0.8, 0)); else reach(c, 1, side(c, 1, 0.98, 2.5, 0.35), v3(c.sx[1], 0, -0.4)); lookAtP(c, v3(0.5, 13, -2), 0.6); if (wag) { c.torso.rotation.x = 0.06 * Math.sin(t * 13); c.setFace('angry', { viseme: ['A', 'O', null, 'S'][Math.floor(t * 8) % 4] }); fc = null; } }
  else if (t < T.momJ) { const u = k01(t, 35.75, T.momJ), p = v3(-4.1, 0, z0).lerp(v3(-3.0, 0, -4.2), u); p.y += 0.42 * Math.sin(Math.min(1, u * 1.6) * PI) * (u < 0.63 ? 1 : 0); p.y -= press(t); body(c, p, 0.4); rest(c); if (u < 0.75) legs(c, (t - 35.75) * 14, 0.6); else bend(c, squat(t)); fc = u < 0.8 ? 'angry' : 'surprised'; }
  else if (t < T.momIn) { const u = k01(t, T.momJ, T.momIn), p = arc(t, T.momJ, T.momIn, v3(-3.0, 0, -4.2), v3(PIT.x, -2.0, PIT.z), 5.0); p.y -= press(t); body(c, p, lerp(0.4, PI / 2, ez(t, 36.2, 36.5)), lerp(0, 2.7, ez(t, 36.4, 37.35))); for (const s of [0, 1]) { c.arms[s].rotation.z = (1.7 + 0.6 * Math.sin(t * 22 + s * 2)) * c.sx[s]; if (u > 0.12) c.legs[s].rotation.x = 0.55 * Math.sin(t * 19 + s * PI); } if (u < 0.12) bend(c, squat(t)); fc = 'terrified'; if (t > 37.25) heads.push({ x: PIT.x, z: PIT.z, r: 1.2 }); }
  else if (t < 38.3) { const k = k01(t, T.momIn, T.momIn + 0.2), s0 = ez(t, 38.0, 38.25); body(c, v3(PIT.x, lerp(-2.3, -3.2, k) - 2.6 * s0, PIT.z), 0.6, PI); for (const s of [0, 1]) { c.legs[s].rotation.x = 0.55 * Math.sin(t * 19 + s * PI); c.knee[s].rotation.x = 0.5 + 0.45 * Math.sin(t * 19 + s * PI + 1); c.arms[s].scale.setScalar(0.01); } heads.push({ x: PIT.x, z: PIT.z, r: 1.3 * (1 - s0) }); fc = 'shocked'; }
  else { inPit(c, easeOut(k01(t, 38.3, 38.5)), t); const n = 0.1 * Math.sin(t * 26) * Math.exp(-(t - 38.3) * 3); c.neck.rotation.z = 0.12 + n; fc = 'angry'; W.hatBlock = k01(t, 38.4, 38.48); lookAtP(c, W.cv, 0.5); }
  if (fc) face(c, fc, t);
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60; if (W.row) return lineup(t);
  let sh = camAt(t); if (Q.get('dbgcam')) { const d = Q.get('dbgcam').split(',').map(Number); sh = { pos: v3(d[0], d[1], d[2]), look: v3(d[3], d[4], d[5]), fov: d[6] || 40 }; } W.cv.copy(sh.pos);
  const S = W.S; heads = []; ORB.length = 0; W.zz = 0; W.shAim = null; W.sh.visible = false; W.hatBlock = 0;
  // ---- set
  S.setFly(t); const after = tq >= T.rim + 0.25;
  // the trampoline slides in from the front
  { const k = k01(t, 1.85, T.mat), e = 1 - (1 - k) ** 3, b = t > T.mat ? 0.25 * Math.exp(-(t - T.mat) * 9) * Math.sin((t - T.mat) * 30) : 0; S.T.visible = t > 1.85; S.T.position.set(0, 5.2 * (1 - e) + b, 15 * (1 - e)); S.T.rotation.x = 0.35 * (1 - e) * Math.sin(k * PI); S.leg.forEach((m) => { m.visible = !after; }); }
  const dents = CON.map((c) => ({ x: c[1], z: c[2], d: dip(c, t) * 1.12, r: 3.0 })).filter((d) => Math.abs(d.d) > 0.005); if (t > 7.4 && t < 9.1) dents.push({ x: 0.05, z: -3.6, d: 0.1, r: 1.6 }); if (t > T.mat && t < T.mat + 0.8) dents.push({ x: 0, z: -3.6, d: -0.5 * Math.exp(-(t - T.mat) * 6) * Math.sin((t - T.mat) * 30), r: 5 });
  // the right rim: at the wall, then at the pit's edge (the mat's corner is cut away)
  const cutK = ez(t, T.rim, T.rim + 0.3), xr = after ? FX - 0.75 : HX - 0.5; S.setMat(dents, xr);
  S.rimR.forEach((m) => { m.position.x = after ? FX - 0.4 : HX - 0.45; m.position.y = 0.06 + (after ? 3 * (1 - easeOut(k01(t, T.rim + 0.25, T.rim + 0.45))) : 0); }); S.rimB.forEach((m, i) => { m.visible = !(after && i === 3); if (i === 2) { m.scale.x = after ? 0.94 : 1; m.position.x = HX * 0.25 - (after ? 0.1 : 0); } }); void cutK;
  // the cut corner flies off
  { const u = t - (T.rim + 0.25); W.corner.visible = u > 0 && u < 0.9; if (W.corner.visible) { W.corner.position.set(4.7 + 9 * u, 0.2 + 15 * u - 3 * u * u, -4 + 13 * u); W.corner.rotation.set(1.5 * u, 0.8 * u, -2.2 * u); } }
  { let top = PD; T.dig.forEach((d) => { top += (FD - PD) / 3 * easeOut(k01(t, d, d + 0.16)); }); S.setPlug(tq < T.dig[0] ? PD : top); }
  S.door.rotation.y = -(t < 4.35 ? 1.62 : t < 4.8 ? 1.62 * (1 - ez(t, 4.35, 4.75)) : 1.58 * easeOut(k01(t, T.door2, T.door2 + 0.22)) + (t > T.door2 + 0.22 ? 0.12 * Math.exp(-(t - T.door2 - 0.22) * 6) * Math.sin((t - T.door2) * 24) : 0)); S.hallL.intensity = t < 4.8 || t > T.door2 ? 26 : 0;
  S.ceil.forEach((g, i) => { const u = t - T.open - [0.2, 0, 0.08, 0.28][i]; g.visible = u < 1.1; const p = g.userData.p; if (u <= 0) { g.position.copy(p); g.rotation.set(0, 0, 0); if (t > T.open - 0.35) g.position.y += 0.05 * Math.sin(t * 60 + i); } else { const e = u * u * 1.3 + 0.25 * u; g.position.set(p.x + [-6, -1.5, 2.5, 6][i] * e * 0.6, p.y + 9 * e, p.z + 19 * e); g.rotation.set(0.9 * u, 0.5 * u * (i - 1.5), [-0.9, -0.5, 0.5, 0.9][i] * u); } });
  S.attic.children.forEach((o, i) => { const u = t - T.open + 0.05 - i * 0.04; o.visible = u < 0.9; o.position.copy(o.userData.p); if (u > 0) o.position.add(v3((i % 2 ? 7 : -7) * u, 8 * u - 2 * u * u, 22 * u)); }); S.crack.visible = wd(tq, T.ceil, T.open);
  S.setPads(t, T.pads[0], T.pads[1]); S.deco.visible = true; S.shelf.visible = t < T.pads[0] + 0.15;
  S.lamp.parent && (W.roomL.intensity = lerp(qn('room', 34), qn('room', 34) * 0.75, ez(t, 8.5, 9.2)));
  // the hanging bed
  { const k = k01(t, T.bed, T.bed + 0.4), b = k >= 1 ? 0.7 * Math.exp(-(t - T.bed - 0.4) * 4) * Math.sin((t - T.bed - 0.4) * 13) : 0, ld = t > T.onbed ? -0.4 * Math.exp(-(t - T.onbed) * 4) * Math.sin((t - T.onbed) * 13) : 0; W.hang.visible = t > T.bed; W.hang.position.set(0.22 * Math.sin((t - T.bed) * 2.2) * Math.exp(-Math.max(0, t - T.onbed) * 0.1) * 0.5, 10.3 + 9 * (1 - easeOut(k)) ** 1 + b * 0.5 + ld, lerp(16, -3.6, easeOut(k))); W.hang.rotation.z = 0.02 * Math.sin((t - T.bed) * 2.2); }
  // ---- people
  kid(t); mom(t);
  const foamHeads = heads; S.foam.visible = t >= T.foam[0]; S.setFoam(t, T.foam[0], T.foam[1], [{ t: T.dive, a: 0.75 }, { t: 25.5, a: 0.16 }, { t: T.out, a: 0.75 }, { t: T.momIn, a: 1 }, { t: 38.35, a: 0.2 }], foamHeads);
  if (W.shAim) aim(W.sh, W.shAim[0], W.shAim[1]);
  W.hat.visible = W.hatBlock > 0; if (W.hatBlock > 0) { const n = W.mom.neck; n.updateWorldMatrix(true, false); W.hat.position.copy(n.localToWorld(v3(0, W.momTop + 0.45 + (1 - W.hatBlock) * 3, 0))); W.hat.quaternion.copy(n.getWorldQuaternion(new THREE.Quaternion())); }
  // contact shadows come from the sun's map; ambient life
  S.clouds.position.x = t * 0.5; S.worm.children.forEach((m) => { m.position.y = 0.14 * Math.sin(m.userData.i * 0.9 - t * 4); });
  // ---- effects
  const SM = [], CH = [], ST = [];
  const puffR = (t0, x, y, z, n, sp, col = '#f4dcb8', size = 1.5) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; SM.push({ t0, pos: v3(x, y, z), vel: v3(Math.cos(a) * sp, 0.8 + hash(i), Math.sin(a) * sp * 0.6 + 1), size, grow: 2, dur: 0.6, color: col }); } };
  puffR(T.ceil, 0, CE - 0.4, -3.2, 8, 3, '#fff0da', 1.2); CH.push({ t0: T.ceil, at: v3(0, CE - 0.3, -3), n: 16, speed: 4, up: 1, size: 0.9, ring: false }); ST.push({ t0: T.ceil, pos: v3(0, CE - 0.5, -2.2), n: 7, sp: 2.6, size: 1.5 });
  for (let i = 0; i < 10; i++) SM.push({ t0: T.open + 0.04 * (i % 4), pos: v3(-6 + i * 1.35, CE, -0.5), vel: v3(0, -1.2, 2), size: 1.0, grow: 2, dur: 0.5, color: '#fff6ea' }); CH.push({ t0: T.open, at: v3(-3, CE, -1.5), n: 22, speed: 6, up: 3, size: 1, ring: false }, { t0: T.open + 0.12, at: v3(3, CE, -1.5), n: 22, speed: 6, up: 3, size: 1, ring: false });
  ST.push({ t0: T.wall, pos: v3(-HX + 0.8, 5.6, -2.4), n: 8, sp: 3, size: 1.9 }, { t0: T.head, pos: v3(-2.2, 0.8, -2.2), n: 8, sp: 2.6, size: 1.7 }, { t0: 11.0, pos: v3(2.2, 11.6, -2.6), n: 4, sp: 1.6, size: 0.9 }, { t0: 17.48, pos: v3(-5.6, 4.6, -2.6), n: 5, sp: 2, size: 1.0 }, { t0: 18.08, pos: v3(5.6, 4.6, -2.6), n: 5, sp: 2, size: 1.0 }, { t0: T.momIn, pos: v3(PIT.x, 1.2, -1.6), n: 9, sp: 3.4, size: 1.6 });
  for (const p of S.pads) if (p.ord % 3 === 0) { const a = T.pads[0] + (T.pads[1] - T.pads[0]) * p.ord / 14 + 0.3; SM.push({ t0: a, pos: p.p.clone().add(v3(0, 0, 0.5)), vel: v3(0, 0.6, 2.4), size: 0.9, grow: 2, dur: 0.4, color: '#fff3dc' }); }
  T.dig.forEach((d, i) => { W.dirtL[i] = { t0: d, at: v3(4.7, PD - 1.2 * i, -0.6), n: 26, speed: 6, up: 10, size: 1.5, ring: false }; for (let j = 0; j < 3; j++) SM.push({ t0: d + j * 0.03, pos: v3(4 + j * 0.7, PD - 1.3 * i, 0.2), vel: v3((j - 1) * 1.5, 2.5, 1.5), size: 0.6, grow: 2, dur: 0.5, color: '#9a6a40' }); });
  W.smoke.set(t, SM); W.chips.set(t, CH, 22); W.dirt.set(t, W.dirtL, 26);
  W.stars.set(t, ST, ORB.map((c) => { c.neck.updateWorldMatrix(true, false); const p = c.neck.localToWorld(v3(0, 1.2, 0)); p.y += 0.35; return p; }));
  // Z's
  W.zs.forEach((s, i) => { const u = ((t * 0.8 + i / 3) % 1); s.visible = W.zz > 0; if (!s.visible) return; const o = W.zz === 1 ? v3(PIT.x + 0.6, 2.2, -1.5) : v3(W.hang.position.x - 2.4, W.hang.position.y + 2.6, W.hang.position.z + 1); s.position.set(o.x + 0.9 * u + 0.15 * Math.sin(u * 9), o.y + 2.4 * u, o.z); const k = 1.6 * (0.4 + u) * (u > 0.8 ? (1 - u) * 5 : 1); s.scale.set(k * 4, k, 1); });
  { const k = k01(t, 23.15, 23.4), o = k01(t, 24.4, 24.6); W.label.visible = k > 0 && o < 1; const s = (k < 1 ? 1.25 * easeOut(k) - 0.25 * k : 1) * (1 - o) * 3.1; W.label.scale.set(s * 2.2, s * 0.55, 1); W.label.position.set(4.5, 0.5, 0.8); }
  // motes + butterflies
  { const M = new THREE.Matrix4(); for (let i = 0; i < 80; i++) { M.makeScale(1, 1, 1); M.setPosition(((hash(i) * 16 + t * 0.35) % 16) - 8, ((hash(i + 1) * 18 + t * (0.15 + 0.25 * hash(i + 2))) % 18) + 0.4, -7 * hash(i + 3) + 0.4 * Math.sin(t + i)); W.motes.setMatrixAt(i, M); } W.motes.instanceMatrix.needsUpdate = true; }
  W.bfly.forEach((b, i) => { const a = t * 0.7 + i * 2.3; b.position.set((i % 2 ? 1 : -1) * (9 + 1.6 * Math.sin(a)), 4 + i * 2.2 + Math.sin(a * 1.7), -2 - i); b.rotation.y = a; b.children[0].rotation.z = 0.9 * Math.sin(t * 22 + i); b.children[1].rotation.z = -0.9 * Math.sin(t * 22 + i); });
  // ---- light, finish
  const e = { ...ENV }; for (const c of IMPACT) if (tq > c.t && t < c.t + 0.36) e.saturation = lerp(0.8, e.saturation, smooth(c.t + 0.1, c.t + 0.36, t)); applyEnv(ctx, e);
  const cm = ctx.camera; cm.position.copy(sh.pos); cm.fov = sh.fov; cm.updateProjectionMatrix(); cm.lookAt(sh.look); cm.updateMatrixWorld(); if (ctx.sky.mesh) ctx.sky.mesh.position.set(sh.pos.x, 0, sh.pos.z);
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t; im.uChroma.value = 0; im.uWashColorA?.value.setRGB(1, 0.9, 0.66); im.uWashColorB?.value.setRGB(0.95, 0.36, 0.1); const fq = Math.round(tq * 60); for (const q of IMPACT) if (fq === Math.round(q.t * 60)) { im.uImpactMode.value = q.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, q.at(), cm); }
  const afx = { focus: 0, streak: 0, impact: 0 }, fl = (a, d, s, cx, cy) => { if (t > a && t < a + d) Object.assign(afx, { focus: s * (1 - (t - a) / d), color: 'rgba(255,250,235,0.55)', cx, cy, inner: 0.65 }); }; fl(T.ceil + 0.02, 0.4, 0.6, 0.5, 0.3); fl(T.wall + 0.02, 0.45, 0.7, 0.15, 0.48); fl(T.head + 0.02, 0.45, 0.6, 0.4, 0.68); fl(10.2, 1.1, 0.45, 0.5, 0.35); fl(28.2, 0.8, 0.5, 0.5, 0.35); fl(T.momIn + 0.02, 0.6, 0.8, 0.75, 0.62); W.afx.set(t, afx);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0), shake = Math.max(sk(T.mat, 0.3, 0.35), sk(T.ceil, 0.4, 0.6), sk(T.open, 0.4, 0.35), sk(T.wall, 0.4, 0.6), sk(T.head, 0.35, 0.5), sk(T.momIn, 0.45, 0.6)); if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.01 * shake; sh.look.x += noise1(tq * 23) * d; sh.look.y += noise1(tq * 19 + 5) * d; }
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: 34, capT: t, captionsOff: Q.get('nocap') ? 0 : 1e9 });
  return 'one';
}
function lineup(t) { applyEnv(ctx, ENV); W.row.forEach((c, i) => { rs(c); c.root.position.set(-5 + i * 2.6, i % 2 ? 0 : 6, i % 2 ? -2 : -2); rest(c); face(c, 'happy', t); }); W.you.root.visible = W.mom.root.visible = false; W.S.ceil.forEach((g) => { g.visible = false; }); frame(ctx, t, { pos: v3(0, 8, 28), look: v3(0, 5.6, 0), fov: 38 }, { steady: true, captionsOff: 0 }); }

// ---------------- setup ----------------
function makeChar(id) {
  const c = makeCharacter({ avatar: id, alti: true, caustic: false, scale: QS }); c.q = QS; W.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c);
  c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); const b = new THREE.Box3().setFromObject(c.root); console.warn(id, 'h', b.max.y.toFixed(2), b.min.y.toFixed(2), JSON.stringify(c.m)); return c;
}
// the original's yellow hoodie: the avatar's red cloth pixels turned yellow (not on the head)
function yellowHoodie(c) {
  const done = new Map(); c.root.traverse((o) => { if (!o.isMesh || c.neck.getObjectById(o.id)) return; const m = o.material; if (!m.map || !m.map.image) return;
    if (!done.has(m.map)) { const im = m.map.image, k = document.createElement('canvas'); k.width = im.width; k.height = im.height; const g = k.getContext('2d'); g.drawImage(im, 0, 0); const D = g.getImageData(0, 0, k.width, k.height), d = D.data; for (let i = 0; i < d.length; i += 4) { const r = d[i], a = d[i + 1], b = d[i + 2]; if (r > 30 && a < r * 0.42 && b < r * 0.5) { const l = Math.min(1, r / 115); d[i] = 70 + 185 * l; d[i + 1] = 56 + 160 * l; d[i + 2] = 10 + 30 * l; } } g.putImageData(D, 0, 0); const t = m.map.clone(); t.image = k; t.needsUpdate = true; done.set(m.map, t); }
    o.material = m.clone(); o.material.map = done.get(m.map); });
}
export async function setup() {
  const row = Q.get('lineup') ? Q.get('lineup').split(',') : [];
  ctx = await initStage('ep932', { look: 'pro', avatars: [AV.you, AV.mom, ...row] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 6000; camera.near = 0.1; camera.updateProjectionMatrix(); W.cv = v3(0, 8, 30);
  Object.assign(ctx.cap.style, { fontSize: '84px', top: '1490px', webkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.45)', letterSpacing: '0px', fontWeight: '900', color: '#ffffff' }); ctx.capFade = false;
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'laugh', 'nervous', 'sad', 'angry', 'scared', 'terrified', 'pain', 'grin', 'suspicious', 'blink']);
  await loadPF(H.PF932); U.skinGlow = 0.1;
  W.S = await H.house(scene, pf, pfMany); W.hang = W.S.hang;
  W.you = makeChar(AV.you); yellowHoodie(W.you); W.mom = makeChar(AV.mom); if (row.length) W.row = row.map(makeChar);
  { rs(W.mom); W.mom.root.position.set(0, 0, 0); W.mom.root.updateMatrixWorld(true); const b = new THREE.Box3(); W.mom.neck.traverse((o) => { if (o.isMesh) b.expandByObject(o); }); W.momTop = (b.max.y - W.mom.neck.getWorldPosition(v3()).y) / QS; W.hat = H.rbox(1.0, 1.0, 1.0, 0.16, H.std('#f7c9dc', { roughness: 0.9 }), 0, 0, 0, scene); }
  W.sh = new THREE.Group(); W.sh.add(pf('shovel-997c4d', { s: 1.1 })); scene.add(W.sh);
  W.corner = new THREE.Group(); H.rbox(3.2, 0.1, 7, 0.04, H.std('#22304e'), 0, 0, 0, W.corner); H.rbox(0.8, 0.42, 7.2, 0.16, H.std('#2f86ea'), 1.8, 0.06, 0, W.corner); scene.add(W.corner);
  W.label = H.textSprite('FOAM PIT', { color: '#ffe14a' }); scene.add(W.label); W.zs = [0, 1, 2].map(() => { const s = H.textSprite('Z', { px: 200 }); scene.add(s); return s; });
  W.smoke = puffs(scene, 320); W.chips = splashes(scene, 200, 1, { color: '#fff0da', emissive: '#000000', ei: 0, rough: 0.95, chunks: true }); W.dirt = splashes(scene, 240, 1, { color: '#7a4a28', emissive: '#000000', ei: 0, rough: 0.95, chunks: true }); W.dirtL = []; W.stars = H.starFX(scene);
  W.motes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.045, 0.045, 0.045), new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), 80); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes);
  W.bfly = [0, 1, 2, 3].map((i) => { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: ['#ffb52e', '#ff7a5c', '#8ad4ff', '#fff0a0'][i], side: THREE.DoubleSide }); for (const s of [-1, 1]) { const ge = new THREE.CircleGeometry(0.3, 12); ge.rotateX(-PI / 2); ge.translate(s * 0.28, 0, 0); g.add(new THREE.Mesh(ge, m)); } scene.add(g); return g; });
  W.roomL = new THREE.PointLight('#ffbe78', 34, 30, 1.5); W.roomL.position.set(0.6, 7.6, 3.5); scene.add(W.roomL); const at = new THREE.PointLight('#ffc888', 18, 24, 1.6); at.position.set(0, 14.5, 3); scene.add(at);
  { const rim = new THREE.DirectionalLight('#ffd9a8', 0.7); rim.position.set(60, 50, -110); scene.add(rim, rim.target); const bn = new THREE.DirectionalLight('#ffcf9a', qn('bn', 0.45)); bn.position.set(30, 14, 70); scene.add(bn, bn.target); }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact); if (ctx.pro) ctx.pro.shutter = 0; W.afx = installActionFX(ctx);
  renderer.compile(scene, camera); window.__ep932 = { W, THREE, ctx };
  return expose(ctx, renderAt, 24.0, {});
}
