// ep853 "You Asked an AI to Make You Go Viral" (video-farm stories/scripts/COM-001_you_asked_an_ai_to_make_you_go_viral.md),
// ~81 s, 9:16, warm light. The plot is the words of YouTube JVskIm_HykQ (Soggywaffle, "I Asked AI to Make Viral Roblox
// Stories"); its own outro music plays the ending (tools/ep853/mix.py). Narrator Antoni, the kid Jeremy, the AI squeaky / Adam.
// The bedroom (desk + laptop on the right wall, the bed on the left, a window in the back wall whose light follows the clock):
// a Bacon Hair kid asks a little orange robot AI to make him go viral; it studies, cooks videos in a frying pan, its first video
// (a town where a rain cloud follows a guy) has a squeaky voice, it swaps in a deep-voice cartridge (a town falling asleep at nine),
// names the channel Rulesville (crumpled), Brickle; uploads every 2.5 h: 3:30 PM 528, 8:30 PM 6K, 11 PM whispering 9K, 1:30 AM
// 12K, the alarm set for 4, waking at 10, 25,086 views, the new one: 4 views; his shadow on the wall gets a BANNED stamp and walks
// off. The song: the robot's hand on his shoulder, he uploads again, the window runs night to sunrise, the counter hits 100,000.
// Sets in metres (S = 3.4 units a metre). Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (set metres) ?dbgset=room|town ?dbgh=<hour>
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as TB from '../engine/toast847.js';
import * as B from '../engine/bus852.js';
import * as V from '../engine/viral853.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep853';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93, LSC = 1.1;
const AV = { you: 'farm_bacon_hair', rain: 'farm_noob', s1: 'farm_bacon_girl', s2: 'farm_city_man', s3: 'farm_classic_mom' };
const DT = V.DESKTOP;
const RSC = qn('rsc', 0.68);   // the robot's size

// ---- the sets (metres): the room at the origin, the AI's video town far off
const ORG = { room: [0, 0], town: [120, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lr = (x, y, z) => L('room', x, y, z), Lt = (x, y, z) => L('town', x, y, z);
const ROOM = { x0: -2.6, x1: 2.6, z0: -2.3, z1: 2.4, h: 2.8 };
const DESK = { x: 2.25, z: -0.6 };
const LAP = { x: 2.08, z: -0.55 };
const SEAT = { x: 1.64, z: -0.55 };          // the kid's root when seated (faces +x)
const WINX = [-0.35, 0.95], WINY = [0.95, 2.2];   // the back-wall window
const STANDP = { x: 0.85, z: -1.15 };        // where he stands for the shadow gag (facing +z)
const BEDP = { x: -2.05, z: -1.27 };
const NSP = { x: -1.25, z: -2.03 };
const ROBO = { x: 2.2, y: DT + 0.13, z: -0.12 };   // the robot's hover spot on the desk (faces -x, toward the kid)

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
function armsDown(c) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, c.sx[i] * 0.06); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
function stand(c, p, yaw = 0, sc = LSC) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); armsDown(c); c.root.updateMatrixWorld(true); }
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S / c.root.scale.x, y * S / c.root.scale.x, z * S / c.root.scale.x)); };
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = Math.atan2(Math.sin(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z)), Math.cos(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z))); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.15 * S, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function sitPose(c, k = 1, shin = 1) { c.legs.forEach((l) => { l.rotation.x = -1.5 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k * shin; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
function armsUp(c, k = 1) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0, 0, c.sx[s] * 2.6 * k); c.elbow[s].rotation.x = -0.3 * k; } }
function walkPose(c, t, sp = 8, amp = 0.6) { const p = Math.sin(t * sp); c.legs[0].rotation.x = -p * 0.6 * amp; c.legs[1].rotation.x = p * 0.6 * amp; c.knee[0].rotation.x = Math.max(0, Math.cos(t * sp)) * 0.6 * amp; c.knee[1].rotation.x = Math.max(0, -Math.cos(t * sp)) * 0.6 * amp; for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set((s ? -p : p) * 0.5 * amp, 0, c.sx[s] * 0.08); } c.hips.position.y = (c.hipY ?? 2) + Math.abs(Math.cos(t * sp)) * 0.06; }

// ---- the timeline (word times from the narration)
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01) { const ws = c.text.toLowerCase().split(/\s+/).map((x) => x.replace(/[^\w'*-]/g, '')); for (const x of ws) if (x === w && ++k === n) return c.start; } throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    ai: inLine(0, 'ai'), viral: inLine(0, 'viral'),
    study: inLine(1, 'study'), two: inLine(1, 'two'), cook: inLine(1, 'cook'),
    served: inLine(2, 'served'), first: inLine(2, 'first'),
    voice4: inLine(4, 'voice'), off: inLine(4, 'off'),
    deeper: inLine(5, 'deeper'),
    nine: inLine(6, 'nine'), asleep: inLine(6, 'asleep'),
    rules: inLine(7, 'rulesville'), garbage: inLine(7, 'garbage'), brickle: inLine(7, 'brickle'),
    every: inLine(8, 'every'), suspicious: inLine(8, 'suspicious'),
    five: inLine(9, 'five'), eight: inLine(9, 'eight'), six: inLine(9, 'six'),
    nineK: inLine(10, 'nine'),
    twelve: inLine(11, 'twelve'), alarm: inLine(11, 'alarm'), four: inLine(11, 'four'),
    ten: inLine(12, 'ten'),
    insane: inLine(13, 'insane'),
    loaded: inLine(14, 'loaded'),
    banned: inLine(16, 'banned'),
    failure: inLine(17, 'failure'), brand: inLine(17, 'brand'),
    still: inLine(18, 'still'),
  });
  T.pop = 0.35;                         // the robot pops out of the laptop
  T.hatOn = T.cook - 0.45;
  T.toss = T.served + 0.05;             // the cooked video flies into the laptop
  T.swapOut = T.deeper - 0.25;          // the voice cartridge comes out
  T.swapIn = T.deeper + 0.35;
  T.grab = T.garbage - 0.15;            // he snatches the banner
  T.crush = T.garbage + 0.2;
  T.stamp = T.banned + 0.05;            // BANNED lands on the shadow
  T.walkOff = T.stamp + 0.55;
  T.song = T.l17 - 0.15;
  T.click = T.still + 0.15;
  T.lapse = T.e18 + 0.25;               // the time-lapse to sunrise
  T.climb = T.lapse + 4.3;
  T.hundred = T.climb + 2.2;            // 100,000
  T.cheer = T.hundred + 0.45;
}

// ---- the hour of the day at t (the window, the sun, the clocks)
function hourAt(t) {
  const dh = Q.get('dbgh'); if (dh) return +dh;
  if (t < T.l9) return 15.2 + 0.3 * (t / T.l9);            // the afternoon it starts
  if (t < T.eight - 0.1) return 15.5;                      // 3:30 PM
  if (t < T.l10) return 20.5;                              // 8:30 PM
  if (t < T.l11) return 23.0;                              // 11 PM
  if (t < T.alarm - 0.1) return 25.5;                      // 1:30 AM
  if (t < T.ten) return 28.0;                              // 4:00 (the alarm rings, nobody hears it)
  if (t < T.lapse) return 34.0;                            // 10 AM
  const u = clamp((t - T.lapse) / (T.hundred - T.lapse)); return 34 + u * (54.5 - 34);   // to 6:30 AM two days on
}
const h24 = (h) => ((h % 24) + 24) % 24;

// light keys by hour (warm: an amber lamp key, the window warm by day, cool by night)
const KEYS = [
  [0, { top: '#0a1230', horizon: '#22305e', sun: '#9fb4ff', sunI: 0.5, hemiSky: '#6a78b0', hemiI: 0.24, exp: 1.18, lamp: 1.0, stars: 1 }],
  [5.2, { top: '#0e1a40', horizon: '#3a3c70', sun: '#a8b4ff', sunI: 0.5, hemiSky: '#7a80b0', hemiI: 0.26, exp: 1.15, lamp: 1.0, stars: 0.6 }],
  [6.6, { top: '#3a5ea8', horizon: '#ffae6a', sun: '#ffb070', sunI: 1.9, hemiSky: '#c8b8c8', hemiI: 0.42, exp: 0.92, lamp: 0.8, stars: 0 }],
  [9.5, { top: '#3a86da', horizon: '#ffe2b8', sun: '#ffd29e', sunI: 2.7, hemiSky: '#c4d2ec', hemiI: 0.5, exp: 0.86, lamp: 0.6, stars: 0 }],
  [15.5, { top: '#3a7ad0', horizon: '#ffd29a', sun: '#ffc98a', sunI: 2.5, hemiSky: '#c4d2ec', hemiI: 0.48, exp: 0.86, lamp: 0.65, stars: 0 }],
  [19.2, { top: '#3a4f90', horizon: '#ffa060', sun: '#ffa060', sunI: 1.7, hemiSky: '#b0a8c8', hemiI: 0.38, exp: 0.9, lamp: 0.85, stars: 0 }],
  [20.6, { top: '#262e66', horizon: '#ff8a58', sun: '#ff9462', sunI: 1.0, hemiSky: '#8a88b8', hemiI: 0.3, exp: 0.95, lamp: 1.0, stars: 0.2 }],
  [22.0, { top: '#0a1230', horizon: '#22305e', sun: '#9fb4ff', sunI: 0.5, hemiSky: '#6a78b0', hemiI: 0.24, exp: 1.18, lamp: 1.0, stars: 1 }],
];
function keyAt(h) {
  h = h24(h); let i = KEYS.length - 1; for (let k = 0; k < KEYS.length; k++) if (KEYS[k][0] <= h) i = k;
  const a = KEYS[i], b = KEYS[(i + 1) % KEYS.length], span = ((b[0] - a[0]) + 24) % 24 || 24, u = (((h - a[0]) + 24) % 24) / span;
  const o = {}; for (const k of Object.keys(a[1])) { const x = a[1][k], y = b[1][k]; o[k] = typeof x === 'number' ? lerp(x, y, u) : '#' + new THREE.Color(x).lerp(new THREE.Color(y), u).getHexString(); }
  return o;
}
const BASE = { ...DAY, sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.28), contrast: qn('con', 1.1), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, moon: 0, win: 0, lamp: 0, amb: 0.05, envI: 0.4, bounce: 0.3 };
function envAt(h, set) {
  if (set === 'town') return { ...BASE, ...P({ top: '#3a86da', horizon: '#ffdcae', haze: '#d6e4f0', sunColor: '#ffd29e', hemiSky: '#c4d2ec', hemiGround: '#4a5a30' }), sunDir: v3(0.5, 0.6, 0.6), sunI: qn('tsun', 2.6), hemiI: 0.5, amb: 0.05, stars: 0, exposure: qn('tx', 1.02) };
  const k = keyAt(h), day = h24(h) > 6 && h24(h) < 20;
  const sunDir = day ? v3(0.3, 0.55 + 0.2 * Math.sin((h24(h) - 6) / 14 * Math.PI), -0.85) : v3(-0.25, 0.6, -0.8);
  return { ...BASE, ...P({ top: k.top, horizon: k.horizon, haze: k.horizon, sunColor: k.sun, hemiSky: k.hemiSky, hemiGround: '#5a4a3a' }), sunDir, sunI: k.sunI * qn('wsun', 1), hemiI: k.hemiI * qn('whem', 1), stars: k.stars, exposure: k.exp * qn('x', 1.38), lampK: k.lamp };
}

// ---- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam });
  const r = Lr, tw = Lt;
  const sc = () => W.scrW;          // the laptop screen's centre (world)
  add('hook', () => 0, 'room', (u) => ({ pos: r(qn('hkx', 3.45) - 0.15 * u, qn('hky', 1.32), qn('hkz', -0.2)), look: r(qn('hlx', 1.75), qn('hly', 1.18), qn('hlz', -0.36)), fov: qn('hkf', 60) }));
  add('study', () => T.l1 - 0.04, 'room', (u) => ({ pos: r(qn('sdx', 1.55) + 0.1 * u, qn('sdy', 1.25), qn('sdz', 0.55)), look: r(ROBO.x, ROBO.y + 0.2, ROBO.z), fov: qn('sdf', 58) - 4 * u }));
  add('cook', () => T.hatOn - 0.1, 'room', (u) => ({ pos: r(qn('ckx', 1.6), qn('cky', 1.22), qn('ckz', 0.45) - 0.08 * u), look: r(ROBO.x - 0.05, ROBO.y + 0.12, ROBO.z - 0.05), fov: qn('ckf', 56) }));
  add('serve', () => T.served - 0.25, 'room', (u) => ({ pos: r(qn('svx', 3.3), qn('svy', 1.3), qn('svz', -1.45)), look: r(2.0, 1.0, -0.4), fov: qn('svf', 54) - 4 * u }));
  add('rain', () => T.l3 - 0.04, 'town', (u, t) => { const p = W.rainP(t); return { pos: p.clone().add(M(qn('rnx', 1.0), qn('rny', 1.4), qn('rnz', 4.2) - 0.4 * u)), look: p.clone().add(M(0, 1.25, 0)), fov: qn('rnf', 62) }; });
  add('meh', () => T.l4 - 0.04, 'room', (u) => ({ pos: r(qn('mhx', 3.3) - 0.2 * u, qn('mhy', 1.3), qn('mhz', -0.5)), look: r(SEAT.x, qn('mly', 1.18), SEAT.z + 0.08), fov: qn('mhf', 58) }));
  add('cart', () => T.l5 - 0.04, 'room', (u) => ({ pos: r(qn('cax', 1.7), qn('cay', 1.25), qn('caz', 0.25)), look: r(ROBO.x, ROBO.y + 0.22, ROBO.z), fov: qn('caf', 40) - 3 * u }));
  add('asleep', () => T.l6 - 0.04, 'town', (u) => ({ pos: tw(qn('asx', 0.3), qn('asy', 1.7), qn('asz', 7.2) - 0.5 * u), look: tw(0, qn('aly', 1.6), 0), fov: qn('asf', 64) }));
  add('brand', () => T.l7 - 0.04, 'room', (u) => ({ pos: r(qn('bdx', 3.45), qn('bdy', 1.32), qn('bdz', 0.1)), look: r(1.8, 1.15, -0.3), fov: qn('bdf', 60) }));
  add('logo', () => T.brickle - 0.12, 'room', () => ({ pos: W.scrCam(0.5), look: sc(), fov: 40 }));
  add('rule', () => T.l8 - 0.04, 'room', (u) => ({ pos: r(qn('rux', 3.4) - 0.1 * u, qn('ruy', 1.42), qn('ruz', 0.45)), look: r(1.95, 1.22, -0.3), fov: qn('ruf', 60) }));
  add('count', () => T.l9 - 0.04, 'room', (u) => ({ pos: W.scrCam(0.62 - 0.06 * u, 0.12), look: sc().clone().add(M(-0.05, 0.02, 0)), fov: 42 }));
  add('count2', () => T.eight - 0.1, 'room', (u) => ({ pos: r(qn('c2x', 3.3), qn('c2y', 1.35), qn('c2z', 0.3)), look: r(1.75, 1.2, -0.45), fov: qn('c2f', 58) - 3 * u }));
  add('whisper', () => T.l10 - 0.04, 'room', (u) => ({ pos: r(qn('wpx', 3.45) - 0.2 * u, qn('wpy', 1.2), qn('wpz', -0.35)), look: r(SEAT.x, 1.02, SEAT.z + 0.05), fov: qn('wpf', 60) }));
  add('twelve', () => T.l11 - 0.04, 'room', () => ({ pos: W.scrCam(0.6, 0.1), look: sc().clone().add(M(-0.05, 0.02, 0)), fov: 42 }));
  add('setalarm', () => T.alarm - 0.25, 'room', (u) => ({ pos: r(qn('sax', -0.45), qn('say', 1.6), qn('saz', -1.15)), look: r(-1.75, 0.72, -1.85), fov: qn('saf', 60) - 3 * u }));
  add('ten', () => T.l12 - 0.04, 'room', (u) => ({ pos: r(qn('tnx', -1.05), qn('tny', 1.4), qn('tnz', 0.35)), look: r(-2.2, 1.05, -1.4), fov: qn('tnf', 60) }));
  add('insane', () => T.l13 - 0.04, 'room', (u) => ({ pos: r(qn('isx', 3.4), qn('isy', 1.3), qn('isz', -0.35)), look: r(SEAT.x, 1.2, SEAT.z + 0.05), fov: qn('isf', 62) }));
  add('load', () => T.l14 - 0.04, 'room', (u) => ({ pos: W.scrCam(0.58 - 0.08 * u, 0.1), look: sc().clone().add(M(-0.05, 0.02, 0)), fov: 42 }));
  add('four', () => T.l15 - 0.04, 'room', (u) => ({ pos: r(qn('fox', 3.2), qn('foy', 1.16), qn('foz', -0.52)), look: r(SEAT.x, 1.17, SEAT.z), fov: qn('fof', 56) - 9 * u }));
  add('shadow', () => T.l16 - 0.04, 'room', (u) => ({ pos: r(qn('shx', 1.75), qn('shy', 1.35), qn('shz', 1.7)), look: r(1.3, 1.05, -1.6), fov: qn('shf', 64) }));
  add('comfort', () => T.song - 0.02, 'room', (u) => ({ pos: r(qn('cfx', 1.05) - 0.1 * u, qn('cfy', 1.3), qn('cfz', 1.15) - 0.25 * u), look: r(0.95, 1.1, -1.15), fov: qn('cff', 60) }));
  add('upload', () => T.l18 - 0.04, 'room', (u) => ({ pos: r(qn('upx', 3.3), qn('upy', 1.28), qn('upz', -0.4)), look: r(SEAT.x, 1.12, SEAT.z + 0.06), fov: qn('upf', 58) - 3 * u }));
  add('lapse', () => T.lapse, 'room', (u) => ({ pos: r(qn('lpx', 3.35) - 0.2 * u, qn('lpy', 1.3), qn('lpz', -0.05)), look: r(SEAT.x, 1.1, SEAT.z - 0.3), fov: qn('lpf', 64) }));
  add('climb', () => T.climb, 'room', (u) => ({ pos: W.scrCam(0.66 - 0.12 * u, 0.12), look: sc().clone().add(M(-0.05, 0.02, 0)), fov: 42 }));
  add('cheer', () => T.cheer, 'room', (u) => ({ pos: r(qn('chx', 0.25) + 0.1 * u, qn('chy', 1.4), qn('chz', 1.95) + 0.1 * u), look: r(1.6, 1.25, -0.55), fov: qn('chf', 64) }));
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- the screen's pages
const FONT = V.FONT;
const num = (n) => Math.round(n).toLocaleString('en-US');
function viewsAt(t) {   // the counter the screen shows
  if (t < T.eight) return 528; if (t < T.l10) return 6000 * smooth(T.eight, T.six + 0.4, t) + 528 * (1 - smooth(T.eight, T.six + 0.4, t));
  if (t < T.l11) return 9044; if (t < T.l12) return 12005; if (t < T.l15) return 25086;
  if (t < T.climb) return 25155;
  const u = clamp((t - T.climb) / (T.hundred - T.climb)); return lerp(25155, 100000, Math.pow(u, 2.2));
}
function clockStr(h) { h = h24(h); const H = Math.floor(h), m = Math.floor((h - H) * 60 + 1e-6); const ap = H >= 12 ? 'PM' : 'AM'; const hh = ((H + 11) % 12) + 1; return `${hh}:${String(m).padStart(2, '0')} ${ap}`; }
function screenPage(t) {
  const sc = W.lap.screen;
  if (t < T.l1) { const k = Math.floor(clamp((t - 0.05) / 1.6) * 34); return sc.draw('p' + k, (c, w, h) => chatPage(c, w, h, k)); }
  if (t < T.toss) { const k = Math.floor(t * 6) % 6; return sc.draw('r' + k, (c, w, h) => researchPage(c, w, h, k)); }
  if (t < T.l5) return sc.draw('v27' + (t > T.toss + 0.25 ? 1 : 0), (c, w, h) => videoPage(c, w, h, t > T.toss + 0.25));
  if (t < T.brickle - 0.05) return sc.draw('v2', (c, w, h) => videoPage(c, w, h, true));
  if (t < T.l9) return sc.draw('logo', (c, w, h) => logoPage(c, w, h));
  if (t >= T.l14 && t < T.l15) { const k = Math.floor(t * 12) % 12; return sc.draw('ld' + k, (c, w, h) => loadPage(c, w, h, k)); }
  if (t >= T.l15 && t < T.l17) return sc.draw('four', (c, w, h) => statsPage(c, w, h, 4, clockStr(hourAt(t)), true));
  if (t >= T.l18 - 0.05 && t < T.lapse) { const k = Math.floor(clamp((t - T.click) / 1.2) * 20); return sc.draw('up' + k, (c, w, h) => uploadPage(c, w, h, k / 20)); }
  const v = viewsAt(t); return sc.draw('s' + Math.round(v) + clockStr(hourAt(t)), (c, w, h) => statsPage(c, w, h, v, clockStr(hourAt(t)), false));
}
function chrome(c, w, h, title) {
  c.fillStyle = '#14161c'; c.fillRect(0, 0, w, h); c.fillStyle = '#20232c'; c.fillRect(0, 0, w, 54);
  for (const [i, col] of ['#ff5f57', '#febc2e', '#28c840'].entries()) { c.fillStyle = col; c.beginPath(); c.arc(28 + i * 26, 27, 8, 0, 7); c.fill(); }
  c.fillStyle = '#c9ccd6'; c.font = FONT(700, 24); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(title, 120, 28);
}
function chatPage(c, w, h, k) {
  chrome(c, w, h, 'AI Studio');
  const msg = 'make me go viral with roblox stories'; c.fillStyle = '#2a2e3a'; V.rr(c, 60, 330, w - 120, 90, 20); c.fill();
  c.fillStyle = '#f2f2f2'; c.font = FONT(700, 34); c.textAlign = 'left'; c.fillText(msg.slice(0, k) + (Math.floor(k / 3) % 2 ? '|' : ''), 90, 376);
  c.fillStyle = V.ORANGE; c.beginPath(); c.arc(w / 2, 180, 62, 0, 7); c.fill(); c.fillStyle = '#0c1420'; V.rr(c, w / 2 - 44, 150, 88, 60, 14); c.fill(); c.fillStyle = '#5ff0ff'; V.rr(c, w / 2 - 28, 162, 16, 24, 6); c.fill(); V.rr(c, w / 2 + 12, 162, 16, 24, 6); c.fill();
  c.fillStyle = '#9aa0b0'; c.font = FONT(700, 30); c.textAlign = 'center'; c.fillText('What should we make today?', w / 2, 285);
}
function researchPage(c, w, h, k) {
  chrome(c, w, h, 'Researching: Roblox story channels');
  for (let i = 0; i < 6; i++) { const x = 40 + (i % 3) * 250, y = 80 + Math.floor(i / 3) * 190; const g = c.createLinearGradient(0, y, 0, y + 140); g.addColorStop(0, ['#ffcf3a', '#5ad1ff', '#ff7ab8', '#7dff6a', '#ff8a3a', '#b58cff'][(i + k) % 6]); g.addColorStop(1, '#2a3d6a'); c.fillStyle = g; V.rr(c, x, y, 230, 140, 12); c.fill();
    c.fillStyle = '#ffffff'; c.font = FONT(900, 22); c.textAlign = 'left'; c.fillText('IN THIS TOWN...', x + 12, y + 30); c.fillStyle = '#e6e8ee'; c.font = FONT(700, 20); c.fillText(`${(1 + 8 * hash(i + k)).toFixed(1)}M views`, x + 4, y + 162); }
  c.fillStyle = '#ff3b3b'; V.rr(c, w - 270, h - 70, 240, 52, 26); c.fill(); c.fillStyle = '#fff'; c.font = FONT(900, 28); c.textAlign = 'center'; c.fillText('2M subscribers', w - 150, h - 43);
}
function videoPage(c, w, h, ready) {
  chrome(c, w, h, ready ? 'first_video.mp4' : 'Rendering...');
  const g = c.createLinearGradient(0, 60, 0, h); g.addColorStop(0, '#5aa8ff'); g.addColorStop(0.7, '#cfe6ff'); g.addColorStop(0.71, '#4f9a3a'); g.addColorStop(1, '#3a7a2a'); c.fillStyle = g; c.fillRect(40, 70, w - 80, h - 110);
  c.fillStyle = '#7d8592'; for (const [x, r] of [[0, 40], [36, 30], [-36, 30]]) { c.beginPath(); c.arc(w / 2 + x, 150, r, 0, 7); c.fill(); }
  c.strokeStyle = '#6ab0ff'; c.lineWidth = 4; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(w / 2 - 40 + i * 10, 185); c.lineTo(w / 2 - 46 + i * 10, 230); c.stroke(); }
  c.fillStyle = '#f2c79a'; c.fillRect(w / 2 - 20, 250, 40, 40); c.fillStyle = '#e33'; c.fillRect(w / 2 - 28, 290, 56, 60); c.fillStyle = '#2d3b55'; c.fillRect(w / 2 - 22, 350, 44, 40);
  c.fillStyle = 'rgba(0,0,0,0.55)'; c.beginPath(); c.arc(w / 2, 300, 58, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(w / 2 - 18, 272); c.lineTo(w / 2 + 30, 300); c.lineTo(w / 2 - 18, 328); c.fill();
  c.fillStyle = 'rgba(0,0,0,0.75)'; V.rr(c, w - 160, h - 98, 110, 46, 10); c.fill(); c.fillStyle = '#fff'; c.font = FONT(900, 32); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('0:27', w - 105, h - 75);
}
function logoPage(c, w, h) { chrome(c, w, h, 'Your channel'); const g = c.createLinearGradient(0, 60, w, h); g.addColorStop(0, '#ffcf3a'); g.addColorStop(0.5, '#7dd3ff'); g.addColorStop(1, '#ff8fc8'); c.fillStyle = g; c.fillRect(0, 54, w, h - 54); V.brickleLogo(c, w / 2, 220, 118); }
function loadPage(c, w, h, k) { chrome(c, w, h, 'Brickle - new short'); c.strokeStyle = '#3a3f4c'; c.lineWidth = 16; c.beginPath(); c.arc(w / 2, h / 2 + 20, 70, 0, 7); c.stroke(); c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(w / 2, h / 2 + 20, 70, k / 12 * 6.283, k / 12 * 6.283 + 1.6); c.stroke(); c.fillStyle = '#c9ccd6'; c.font = FONT(700, 30); c.textAlign = 'center'; c.fillText('Loading...', w / 2, h / 2 + 140); }
function uploadPage(c, w, h, u) { chrome(c, w, h, 'Brickle - upload'); c.fillStyle = '#ffffff'; c.font = FONT(900, 46); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(u >= 1 ? 'Uploaded!' : 'Uploading...', w / 2, 200);
  c.fillStyle = '#2c303c'; V.rr(c, 100, 270, w - 200, 40, 20); c.fill(); c.fillStyle = '#3ddc84'; V.rr(c, 100, 270, (w - 200) * Math.max(0.06, u), 40, 20); c.fill(); c.fillStyle = '#c9ccd6'; c.font = FONT(800, 32); c.fillText(`${Math.round(u * 100)}%`, w / 2, 360); V.brickleLogo(c, 90, 110, 34, false); }
function statsPage(c, w, h, v, clk, sad) {
  chrome(c, w, h, 'Brickle - channel stats'); V.brickleLogo(c, 76, 112, 34, false);
  c.fillStyle = '#ffffff'; c.font = FONT(800, 30); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText('Brickle', 126, 112);
  c.fillStyle = '#ffd23a'; c.font = FONT(900, 34); c.textAlign = 'right'; c.fillText(clk, w - 36, 112);
  c.textAlign = 'center'; c.fillStyle = sad ? '#ff5a4a' : '#ffffff'; c.font = FONT(900, v >= 100000 ? 128 : 140); c.fillText(num(v), w / 2, 250);
  c.fillStyle = '#9aa0b0'; c.font = FONT(800, 38); c.fillText(sad ? 'views (new short)' : 'views', w / 2, 340);
  const n = 18; for (let i = 0; i < n; i++) { const k = sad ? 0.04 : Math.min(1, (i + 1) / n * Math.min(1, v / 25000) * (0.6 + 0.4 * hash(i))); c.fillStyle = sad ? '#ff5a4a' : '#5a7dff'; c.fillRect(150 + i * 28, h - 40 - 90 * k, 20, 90 * k + 2); }
}

// ---------------------------------------------------------------- the poses
function face(c, name, t, ph = 0.3, o = {}) { const ln = o.line != null ? ctx.TL.lines[o.line] : null; const vis = ln ? visemeAt(ln.text, ln.start, ln.end, t) : null; c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: vis }); }
function seated(c, t, o = {}) {
  stand(c, Lr(SEAT.x, 0, SEAT.z), Math.PI / 2); sitPose(c, 1, 1); c.root.position.y = W.seatY; c.torso.rotation.x = o.lean ?? 0.12;
  const kb = W.kbW; const tp = o.type ? 0.012 * Math.sin(t * 26) : 0, tp2 = o.type ? 0.012 * Math.sin(t * 23 + 1.3) : 0;
  if (!o.free) { reach(c, W.leftSide, kb.clone().add(M(0, 0.01 + tp, -0.075)), v3(0, -1, -0.5)); reach(c, W.rightSide, kb.clone().add(M(0, 0.01 + tp2, 0.075)), v3(0, -1, 0.5)); }
  c.root.updateMatrixWorld(true);
}
function poseRoom(t) {
  const sh = W.shName, c = W.you, h = hourAt(t);
  W.clock.set(h24(h)); W.alarm.set(t < T.ten ? '4:00' : '10:00', t < T.ten ? Math.floor(t * 3) % 2 === 0 || t < T.l12 - 0.3 : Math.floor(t * 3) % 2 === 0);
  screenPage(t);
  c.root.traverse((o) => { if (o.isMesh) o.castShadow = sh !== 'shadow' && sh !== 'comfort'; });
  W.puppet.root.visible = false; W.stampM.visible = false;
  W.blanket.visible = true; W.blanket.position.copy(Lr(BEDP.x, V.BED.top, BEDP.z + 0.3)); W.blanket.scale.set(1, 1, 1);
  // ---- the kid
  if (['setalarm', 'ten'].includes(sh)) bedPose(c, t);
  else if (['shadow', 'comfort'].includes(sh)) {
    stand(c, Lr(STANDP.x, 0, STANDP.z), 0.45);
    if (sh === 'shadow') { face(c, t < T.stamp ? 'sad' : 'shocked', t, 0.4); c.torso.rotation.x = 0.1; c.neck.rotation.x = 0.25 * (1 - smooth(T.stamp - 0.1, T.stamp + 0.2, t)); if (t > T.stamp) { c.neck.rotation.y = -0.9 * smooth(T.stamp + 0.1, T.stamp + 0.5, t); } }
    else { const up = smooth(T.brand - 0.6, T.brand + 0.2, t); c.torso.rotation.x = 0.18 * (1 - up); c.neck.rotation.x = 0.35 * (1 - up); face(c, up > 0.5 ? 'happy' : 'sad', t, 0.4); if (up > 0.5) lookAtP(c, W.robo.position.clone(), 0.5 * up); }
  } else if (sh === 'cheer') {
    const k = smooth(T.cheer, T.cheer + 0.35, t); stand(c, Lr(SEAT.x - 0.15 * k, 0, SEAT.z + 0.05), Math.PI / 2 - 1.95 * k);
    if (k < 1) { sitPose(c, 1 - k, 1); c.root.position.y = lerp(W.seatY, 0, k); }
    const hop = Math.max(0, Math.sin((t - T.cheer) * 9)) * 0.12 * S * k; c.root.position.y += hop; armsUp(c, k); c.elbow.forEach((e) => { e.rotation.x = -0.2 - 0.3 * Math.sin(t * 9); });
    face(c, 'laugh', t, 0.4, { noBlink: true }); c.neck.rotation.x = -0.2;
  } else {
    const type = ['hook', 'study', 'lapse', 'upload', 'whisper'].includes(sh) && !(sh === 'hook' && t > T.pop);
    seated(c, t, { type, free: ['insane', 'meh', 'brand', 'four'].includes(sh) || (sh === 'hook' && t > T.pop + 0.2) });
    let fx = 'focused';
    if (sh === 'hook') { fx = t < T.pop + 0.15 ? 'focused' : t < T.viral ? 'surprised' : 'grin'; if (t > T.pop + 0.2) { const k = smooth(T.pop + 0.2, T.pop + 0.6, t); reach(c, W.leftSide, lp3(W.kbW.clone().add(M(0, 0.01, -0.075)), L2W(c, 0.2 * W.sd(W.leftSide), 1.0, 0.3), k), v3(0, -1, 0)); reach(c, W.rightSide, lp3(W.kbW.clone().add(M(0, 0.01, 0.075)), L2W(c, -0.2 * W.sd(W.leftSide), 1.0, 0.3), k), v3(0, -1, 0)); } lookAtP(c, t > T.pop ? W.robo.position.clone().add(M(0, 0.2, 0)) : W.scrW, 0.8); }
    else if (sh === 'study' || sh === 'cook' || sh === 'serve' || sh === 'cart') { fx = sh === 'serve' ? 'surprised' : 'happy'; lookAtP(c, sh === 'serve' ? W.scrW : W.robo.position.clone().add(M(0, 0.2, 0)), 0.8); }
    else if (sh === 'meh') { fx = t < T.voice4 - 0.2 ? 'skeptic' : 'bored'; const R = W.rightSide; reach(c, R, L2W(c, 0.42 * W.sd(R), 0.78 + 0.05 * Math.sin(t * 5), 0.28), v3(0.6 * W.sd(R), -1, 0)); reach(c, 1 - R, W.kbW.clone().add(M(0, 0.01, 0.075 * (R === W.leftSide ? 1 : -1))), v3(0, -1, 0)); lookAtP(c, W.robo.position.clone().add(M(0, 0.2, 0)), 0.7); }
    else if (sh === 'brand' || sh === 'logo') { fx = t < T.grab ? 'skeptic' : t < T.brickle ? 'angry' : 'grin'; lookAtP(c, W.robo.position.clone().add(M(0, 0.2, 0)), 0.8);
      const R = W.rightSide; if (t > T.grab - 0.25 && t < T.brickle) { const hp = W.bannerHand(t); reach(c, R, hp, v3(0.4 * W.sd(R), -1, 0.2)); reach(c, 1 - R, hp.clone().add(M(0, 0.0, 0.1 * (R === W.leftSide ? -1 : 1))), v3(0.4 * W.sd(1 - R), -1, 0.2)); } }
    else if (sh === 'rule') { fx = 'focused'; lookAtP(c, W.robo.position.clone().add(M(0, 0.3, 0)), 0.8); }
    else if (sh === 'count' || sh === 'count2') { fx = t < T.eight ? 'happy' : 'grin'; lookAtP(c, W.scrW, 0.9); }
    else if (sh === 'whisper') { fx = 'nervous'; c.torso.rotation.x = 0.35; lookAtP(c, W.scrW, 0.9); }
    else if (sh === 'twelve') { fx = 'sleepy'; lookAtP(c, W.scrW, 0.9); }
    else if (sh === 'insane') { const k = smooth(T.l13 - 0.05, T.l13 + 0.2, t); armsUp(c, 0.85 * k); fx = t < T.insane - 0.6 ? 'shocked' : 'laugh'; c.torso.rotation.x = 0.05 - 0.1 * k; lookAtP(c, W.scrW, 0.6); }
    else if (sh === 'load') { fx = 'happy'; lookAtP(c, W.scrW, 0.9); }
    else if (sh === 'four') { fx = 'shocked'; c.torso.rotation.x = 0.02; lookAtP(c, W.scrW, 0.9); }
    else if (sh === 'upload') { fx = t > T.click ? 'smirk' : 'focused'; lookAtP(c, W.scrW, 0.9); if (t > T.click - 0.1 && t < T.click + 0.25) { const R = W.rightSide; reach(c, R, W.kbW.clone().add(M(0, 0.03 * (1 - smooth(T.click - 0.1, T.click, t)), 0.075 * (R === W.leftSide ? -1 : 1))), v3(0, -1, 0)); } }
    else if (sh === 'lapse' || sh === 'climb') { fx = 'focused'; lookAtP(c, W.scrW, 0.9); }
    const talk = [4, 10, 13, 15].find((i) => t >= ctx.TL.lines[i].start - 0.05 && t < ctx.TL.lines[i].end + 0.05);
    face(c, fx, t, 0.4, { line: talk });
  }
  backOfChair();
  // ---- the robot
  poseRobot(t);
  // ---- the shadow on the wall (the gag) and the stamp
  if (sh === 'shadow') poseShadow(t);
}
function backOfChair() { W.chair.visible = true; }
// lying in bed (head at the pillow, -z) and sitting bolt upright at "ten"
function bedPose(c, t) {
  const k = smooth(T.ten - 0.02, T.ten + 0.25, t);
  stand(c, v3(0, 0, 0), 0); c.root.scale.setScalar(LSC);
  const hipL = (c.hipY ?? 2) * QS * LSC, hip = Lr(BEDP.x, V.BED.top, BEDP.z + qn('hipz', 0.12)).add(v3(0, W.torsoD * 0.5, 0));
  const th = lerp(-Math.PI / 2 + 0.1, 0, k);
  c.root.rotation.set(th, 0, 0, 'YXZ'); c.root.updateMatrixWorld(true);
  const off = v3(0, hipL, 0).applyEuler(c.root.rotation); c.root.position.copy(hip).sub(off);
  c.legs.forEach((l) => { l.rotation.x = -(Math.PI / 2 - 0.1) * k; }); c.hips.position.y = c.hipY ?? 2;
  if (k > 0.01) c.root.position.y += 0.02 * S * k;
  const R = W.rightSide;
  if (W.shName === 'setalarm') { const u = smooth(T.alarm - 0.1, T.four, t) * (1 - smooth(T.e11 - 0.3, T.e11, t)); reach(c, R, lp3(L2W(c, 0.25 * W.sd(R), 0.9, 0.05), W.alarm.position.clone().add(M(0, 0.12, 0.02)), u), v3(0.5 * W.sd(R), 0, 0.5)); face(c, t < T.e11 - 0.2 ? 'sleepy' : 'blink', t, 0.4, { closed: t > T.e11 - 0.2 }); }
  else { face(c, t < T.ten ? 'blink' : 'shocked', t, 0.4, { closed: t < T.ten, noBlink: t >= T.ten });  }
  // the blanket over the legs (and the body while lying), riding down as he sits up
  W.blanket.position.copy(Lr(BEDP.x, V.BED.top, BEDP.z + 0.42)); W.blanket.scale.set(1, (W.torsoD / S + 0.025) / 0.07 * (1 - 0.6 * k), 0.85);
}
function poseRobot(t) {
  const g = W.robo, sh = W.shName; g.visible = true;
  const base = Lr(ROBO.x, ROBO.y, ROBO.z); const tc = W.camPos.clone().sub(base); let p = base.clone(), yaw = Math.atan2(tc.x, tc.z) * 0.7 + (-Math.PI / 2) * 0.3, sc = 1, mode = 'happy', talk = 0;
  const bob = 0.012 * Math.sin(t * 3.1) * S;
  W.hatR.visible = false; W.panR.visible = false; W.cards.forEach((cd) => { cd.visible = false; }); W.cartA.visible = false; W.cartB.visible = false; W.bannerR.visible = false; W.ball.visible = false; W.sign.visible = false; g.hat.visible = false;
  g.arms.forEach((a) => a.rotation.set(0, 0, 0));
  if (t < T.l1 + 0.1) {   // popping out of the laptop
    const u = clamp((t - T.pop) / 0.45); const s2 = u < 1 ? easeOut(u) * (1 + 0.18 * Math.sin(u * Math.PI)) : 1;
    p = lp3(W.scrW.clone().add(M(0.02, -0.05, 0)), base, easeOut(u)); sc = Math.max(0.02, s2); g.visible = t > T.pop; mode = t < T.viral ? 'happy' : 'proud';
    g.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 2.2 * smooth(T.pop + 0.3, T.pop + 0.6, t); });
  } else if (t < T.hatOn) {   // studying: thumbnails orbit it
    mode = Math.floor(t * 2) % 2 ? 'focused' : 'happy'; if (mode === 'focused') mode = 'happy';
    W.cards.forEach((cd, i) => { cd.visible = W.set === 'room'; const a = t * 1.6 + i / W.cards.length * Math.PI * 2; cd.position.copy(base).add(M(Math.cos(a) * 0.3, 0.2 + 0.07 * Math.sin(a * 2 + i), Math.sin(a) * 0.3)); cd.lookAt(W.camPos); });
    g.arms.forEach((a, i) => { a.rotation.x = -0.6 - 0.3 * Math.sin(t * 6 + i); });
  } else if (t < T.l3) {     // cooking: chef's hat, a pan, video cards flipping; then served into the laptop
    g.hat.visible = true; mode = t > T.toss ? 'proud' : 'happy';
    const pp = base.clone().add(M(-0.13, -0.02, 0.06)); W.panR.visible = t < T.toss + 0.4; W.panR.position.copy(pp); W.panR.rotation.set(0, 0.6, 0.15 * Math.sin(t * 14));
    const R = 1; g.arms[R].rotation.x = -1.2 + 0.25 * Math.sin(t * 14);
    W.cards.slice(0, 2).forEach((cd, i) => { const ph = (t * 1.8 + i * 0.5) % 1, fl = t < T.toss || i; if (!fl) return; cd.visible = true; cd.scale.setScalar(0.55); cd.position.copy(pp).add(M(0, 0.03 + Math.sin(ph * Math.PI) * 0.16, 0)); cd.rotation.set(-Math.PI / 2 + ph * Math.PI * 2, 0.6, 0); });
    if (t > T.toss) { const u = clamp((t - T.toss) / 0.35), cd = W.cards[0]; cd.visible = u < 1; cd.scale.setScalar(0.55); cd.position.copy(lp3(pp.clone().add(M(0, 0.15, 0)), W.scrW, easeInOut(u))); cd.position.y += Math.sin(u * Math.PI) * 0.12 * S; cd.rotation.set(0, -Math.PI / 2 + u * 6.283, 0); }
  } else if (t < T.l7) {     // the voice cartridges
    mode = t < T.swapOut ? 'droop' : t < T.swapIn + 0.15 ? 'shock' : 'serious';
    if (t > T.swapOut - 0.35) { const out = smooth(T.swapOut - 0.35, T.swapOut, t); W.cartA.visible = t < T.swapIn + 0.4; const top = g.localToWorld(v3(0, 0.33 * S, 0)); W.cartA.position.copy(top).add(M(0.0, -0.06 + 0.1 * out, 0)); if (t > T.swapOut) W.cartA.position.add(M(-0.2 * (t - T.swapOut), -0.4 * (t - T.swapOut) ** 2, 0.15 * (t - T.swapOut))); W.cartA.rotation.set(0, -Math.PI / 2, (t - T.swapOut) * 4 * (t > T.swapOut)); }
    if (t > T.swapOut) { const ins = smooth(T.swapIn - 0.25, T.swapIn, t); W.cartB.visible = true; const top = g.localToWorld(v3(0, 0.33 * S, 0)); W.cartB.position.copy(top).add(M(0, 0.12 - 0.16 * ins, 0)); W.cartB.rotation.set(0, -Math.PI / 2, 0); W.cartB.scale.setScalar(1 - 0.0 * ins); if (ins >= 1) W.cartB.visible = false; }
    g.arms[1].rotation.x = -2.6 * smooth(T.swapOut - 0.4, T.swapOut - 0.2, t) * (1 - smooth(T.swapIn + 0.1, T.swapIn + 0.3, t));
    if (W.shName === 'cart') talk = 0;
  } else if (t < T.l8) {     // the banner: held up proudly, snatched and crumpled; then proud of the new logo
    mode = t < T.grab ? 'proud' : t < T.brickle ? 'droop' : 'love';
    W.bannerR.visible = t < T.crush; const hp = W.bannerHand(t); W.bannerR.position.copy(hp); W.bannerR.rotation.set(0, Math.PI / 2 - 0.25, 0.05 * Math.sin(t * 3));
    if (t > T.grab) { const k = smooth(T.grab, T.crush, t); W.bannerR.scale.set(1 - 0.85 * k, 1 - 0.6 * k, 1); }
    if (t > T.crush) { W.ball.visible = true; const a = t - T.crush; W.ball.position.copy(hp).add(M(-0.9 * a, 0.9 * a - 2.4 * a * a, 1.1 * a)); if (W.ball.position.y < Lr(0, 0.07, 0).y) W.ball.position.y = Lr(0, 0.07, 0).y; W.ball.rotation.set(a * 9, a * 5, 0); }
    g.arms.forEach((a2, i) => { a2.rotation.x = t < T.grab ? -1.3 : -0.2; void i; });
  } else if (t < T.l9) {     // the rule: a placard
    mode = 'proud'; W.sign.visible = true; W.sign.position.copy(base).add(M(0, 0.48 + 0.02 * Math.sin(t * 4), 0)); W.sign.rotation.set(0, Math.PI / 2 - 0.3, 0.06 * Math.sin(t * 3)); g.arms.forEach((a2) => { a2.rotation.x = -2.6; });
  } else if (t < T.l10) { mode = t < T.eight ? 'happy' : 'proud'; }
  else if (t < T.l11) { mode = 'happy'; p.add(M(0, -0.03, 0)); g.arms[1].rotation.x = -2.2; g.arms[1].rotation.z = 0.5; }   // a finger to its lips
  else if (t < T.l13) { mode = 'sleep'; p.add(M(0, -0.08, 0)); }
  else if (t < T.l15) { mode = t < T.l14 ? 'love' : 'happy'; p.add(M(0, Math.max(0, Math.sin((t - T.l13) * 9)) * 0.05, 0)); }
  else if (t < T.song) { mode = 'shock'; }
  else if (t < T.l18 - 0.05) {   // a hand on his shoulder
    const sp = W.you.arms[W.leftSide].getWorldPosition(v3()); p = sp.clone().add(M(-0.05, -0.02, 0.2)); yaw = -0.6; mode = t < T.brand ? 'droop' : 'happy';
    g.arms[0].rotation.x = -1.6; g.arms[0].rotation.z = -0.4;
  } else if (t < T.cheer) { mode = t > T.hundred - 0.2 ? 'love' : 'happy'; }
  else { mode = 'love'; p.add(M(0, 0.1 * S / S * Math.abs(Math.sin((t - T.cheer) * 7)) * S / S, 0)); yaw = -Math.PI / 2 - 0.35 + (t - T.cheer) * 6; g.arms.forEach((a2, i) => { a2.rotation.z = (i ? 1 : -1) * 2.4; }); }
  if (W.shName === 'comfort') talk = 0;
  g.position.copy(p).add(v3(0, bob, 0)); g.rotation.set(0, yaw, 0); g.scale.setScalar(sc * RSC); g.face(mode, t, talk); g.updateMatrixWorld(true);
  if (g.hat.visible) { W.hatR.visible = false; }
}
// the shadow on the back wall: his silhouette, flattened; BANNED stamps it, it shakes its head and walks off to the right
function poseShadow(t) {
  const c = W.puppet, w = 1.85;
  const a = t - T.walkOff, x = w + (a > 0 ? 0.9 * a + 0.4 * a * a : 0);
  stand(c, Lr(x, 0.08, ROOM.z0 + 0.03), 0, LSC * 1.06); c.root.scale.z = 0.02 * LSC;
  if (a > 0) { walkPose(c, t, 9, 0.9); c.root.rotation.y = 0; }
  if (t > T.stamp + 0.1 && a < 0) { c.neck.rotation.z = 0.35 * Math.sin((t - T.stamp) * 16); }
  c.root.visible = x < 2.35; c.root.updateMatrixWorld(true);
  const fade = 1 - smooth(1.9, 2.35, x); W.shMat.opacity = 0.62 * fade;
  W.stampM.visible = t > T.stamp; const k = smooth(T.stamp, T.stamp + 0.08, t); const sp = Lr(w, 1.05, ROOM.z0 + 0.04);
  if (a > 0) sp.x += (x - w) * S; W.stampM.position.copy(sp); W.stampM.scale.setScalar(lerp(2.2, 1, k)); W.stampM.material.opacity = Math.min(1, k * 1.3) * fade;
}
function poseTown(t) {
  const sh = W.shName;
  W.townKids.forEach((c) => { c.root.visible = false; }); W.cloud.visible = false; W.zz.forEach((z) => { z.visible = false; });
  W.sclock.set(sh === 'asleep' ? (t < T.nine - 0.1 ? 8.98 : 9.0) : 13.5);
  if (sh === 'rain') {
    const c = W.townKids[0], p = W.rainP(t); stand(c, p, 0.05); walkPose(c, t, 7, 0.7); c.torso.rotation.x = 0.15; c.root.updateMatrixWorld(true);
    const hp = c.head.getWorldPosition(v3()); W.rainOff = v3(hp.x - p.x, 0, hp.z - p.z); W.cloud.visible = true; W.cloud.position.set(hp.x, p.y, hp.z).add(M(0, 2.5, 0)); W.cloud.rotation.y = Math.sin(t) * 0.1;
    // the sunny bystanders
    [1, 2].forEach((i, j) => { const k = W.townKids[i]; stand(k, Lt(-1.0 + j * 3.4, 0, -2.6 - j * 1.0), 0.5 - j * 0.9); k.root.updateMatrixWorld(true); });
  } else if (sh === 'asleep') {
    [1, 2, 3].forEach((i, j) => { const k = W.townKids[i]; const x = -1.3 + j * 1.3, z = 1.6 + (j === 1 ? 0.4 : 0); stand(k, Lt(x, 0, z), (j - 1) * 0.25);
      const u = smooth(T.nine + j * 0.12, T.nine + j * 0.12 + 0.45, t); k.root.rotation.x = -(Math.PI / 2 - 0.02) * u * u; k.root.position.y += W.torsoD * 0.5 * u; k.neck.rotation.x = -0.3 * u; armsUp(k, 0.0); k.root.updateMatrixWorld(true);
      if (u >= 1) for (let q = 0; q < 2; q++) { const z2 = W.zz[j * 2 + q]; const age = ((t - T.nine - 0.6 - q * 0.45) % 0.9 + 0.9) % 0.9; if (t < T.nine + 0.6 + q * 0.45) continue; z2.visible = true; z2.position.copy(Lt(x + 0.1, 0.4, z - 1.2)).add(M(0.15 * age, 0.25 + 0.6 * age, 0)); z2.scale.setScalar((0.18 + 0.12 * age) * S); z2.material.opacity = 1 - age / 0.9; } });
    const c = W.townKids[0]; stand(c, Lt(1.0, 0, -2.0), -0.3); c.root.updateMatrixWorld(true); void c;
  }
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const fl = [], dbr = [], dl = [], sp = [];
  if (W.set === 'room') {
    // the pop: sparkles out of the laptop
    if (t > T.pop && t < T.pop + 0.8) for (let j = 0; j < 30; j++) { const a = hash(j) * 6.283; sp.push({ t0: T.pop + (j % 6) * 0.02, pos: W.scrW, vel: M(-1.5 - 1.5 * hash(j + 2), Math.sin(a) * 1.2 + 0.5, Math.cos(a) * 1.2), dur: 0.45, size: 0.004 * S, color: j % 2 ? '#7ff3ff' : '#ffd27a', streak: 0.015 }); }
    // the stamp: a dust puff on the wall
    if (W.shName === 'shadow' && t > T.stamp) for (let j = 0; j < 10; j++) dl.push({ t0: T.stamp, pos: Lr(1.85, 1.05, ROOM.z0 + 0.1), vel: M((hash(j) - 0.5) * 1.2, (hash(j + 1) - 0.5) * 0.8, 0.4), dur: 0.6, size: 0.12 * S, grow: 1.5, alpha: 0.4, color: '#e8dccb' });
    // confetti at 100,000
    if (t > T.hundred) for (let j = 0; j < 220; j++) { const h0 = hash(j * 3.1); dbr.push({ t0: T.hundred + (j % 20) * 0.015, pos: Lr(1.6 + (hash(j + 1) - 0.5) * 0.6, 2.4, -0.6 + (hash(j + 2) - 0.5) * 1.6), vel: M((hash(j + 3) - 0.5) * 2.2, 0.6 + 1.2 * h0, (hash(j + 4) - 0.5) * 2.2), dur: 6, size: 0.035 * S, sx: 1, sy: 0.08, sz: 0.6, color: ['#ff4f9a', '#ffd23a', '#4fb8ff', '#3ddc84', '#ff8a3a', '#b58cff'][j % 6], spin: 7, floor: Lr(0, 0.01, 0).y, g: 1.6 * S }); }
    // the robot's thruster sparkle
  } else if (W.set === 'town' && W.shName === 'rain') {
    const p = W.rainP(t); for (let j = 0; j < 70; j++) { const per = 0.32, t0 = t - ((t + hash(j) * per) % per); const ox = (hash(j + 1) - 0.5) * 0.7, oz = (hash(j + 2) - 0.5) * 0.4; const p0 = W.rainP(t0); sp.push({ t0, pos: p0.clone().add(M(ox, 2.3, oz)).add(p.clone().sub(p0)).add(W.rainOff || v3()), vel: M(0, -7.5, 0), dur: per * 0.95, size: 0.006 * S, color: '#a8d4ff', streak: 0.05 }); }
  }
  W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp); void fl;
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  const h = hourAt(t), env = envAt(h, W.set);
  applyEnv(ctx, env); ctx.sky.visible = true; ctx.sky.mesh.visible = true;
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  for (const c of W.cast) c.root.visible = false;
  for (const o of W.props) o.visible = false;
  // lights: the lamp key (warm), its bulb glow, the laptop's cool glow, the window's fill; per set
  const lk = env.lampK ?? 1;
  W.lampKey.intensity = W.set === 'room' ? qn('lampI', 175) * lk : 0; W.lampBulb.intensity = W.set === 'room' ? qn('bulbI', 3.5) * lk : 0;
  W.scrL.intensity = W.set === 'room' ? qn('scrI', 2.2) * (h24(h) > 20.5 || h24(h) < 6 ? 1.6 : 0.8) : 0;
  W.fill.intensity = W.set === 'room' ? qn('fillI', 1.4) : 0;
  W.townKey.intensity = W.set === 'town' ? qn('tkey', 150) : 0;
  W.camPos = sh.pos.clone();
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  if (W.set === 'room') poseRoom(t, u); else poseTown(t, u);
  sh = shotAt(W.shots, t);
  { const beyond = W.set === 'room' && sh.pos.x / S > ROOM.x1 - 0.05; W.rwall.visible = !beyond; W.clock.visible = !beyond; }
  if (['logo', 'count', 'twelve', 'load', 'climb'].includes(W.shName)) W.you.root.visible = false;
  W.scene.updateMatrixWorld(true);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  W.camPos = sh.pos.clone(); if (W.set === 'room' && t < T.hatOn) W.cards.forEach((cd) => cd.lookAt(W.camPos));
  // the AI video overlay (its two clips) and the insane / four reactions
  W.ovl.style.display = W.set === 'town' ? 'block' : 'none';
  if (W.set === 'town') { const a0 = s0.t0(), a1 = s0.t1(); W.bar.style.width = `${(100 * clamp((t - a0) / (a1 - a0))).toFixed(1)}%`; W.tag.textContent = W.shName === 'rain' ? 'AI VIDEO #1  0:27' : 'AI VIDEO #2  0:27'; }
  const shake = W.shName === 'four' ? 0.25 * smooth(T.l15, T.l15 + 0.1, t) * Math.exp(-(t - T.l15) * 2) : W.shName === 'shadow' && t > T.stamp ? 0.5 * Math.exp(-(t - T.stamp) * 6) : W.shName === 'ten' && t > T.ten ? 0.35 * Math.exp(-(t - T.ten) * 5) : 0;
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the pink / cyan rims (behind the subject)
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimP.intensity = qn('rimp', 0.9); W.rimC.intensity = qn('rimc', 0.9); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // action FX
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  let afx = {};
  if (W.shName === 'four') afx = { focus: 0.55 * smooth(T.l15, T.l15 + 0.15, t), cx: 0.5, cy: 0.42 };
  if (W.shName === 'insane' && t > T.insane - 0.5) afx = { focus: 0.5, cx: 0.5, cy: 0.45 };
  if (W.shName === 'ten' && t > T.ten) afx = { focus: 0.6 * Math.exp(-(t - T.ten) * 2), cx: 0.45, cy: 0.5 };
  if (W.shName === 'climb' && t > T.hundred) afx = { focus: 0.6, cx: 0.5, cy: 0.45 };
  if (W.shName === 'shadow' && t >= T.stamp && t < T.stamp + 2 / 60) afx = { impact: 1, cx: 0.55, cy: 0.42 };
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake, flash: 0, shadowSpan: W.set === 'town' ? 14 : 5, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; } #cap .cyan { color: #5fe8ff; }'; document.head.appendChild(st); }
  // the AI video overlay: a label and a progress bar
  { const o = document.createElement('div'); Object.assign(o.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none', display: 'none', zIndex: 5 });
    const tag = document.createElement('div'); Object.assign(tag.style, { position: 'absolute', left: '60px', top: '150px', padding: '10px 22px', borderRadius: '18px', background: 'rgba(10,12,20,0.7)', color: '#fff', font: '800 44px ITTInter, Arial', letterSpacing: '1px' });
    const track = document.createElement('div'); Object.assign(track.style, { position: 'absolute', left: '60px', top: '1760px', width: '960px', height: '12px', borderRadius: '6px', background: 'rgba(255,255,255,0.35)' });
    const bar = document.createElement('div'); Object.assign(bar.style, { height: '12px', borderRadius: '6px', background: '#ff9a3a', width: '0%' }); track.appendChild(bar);
    o.appendChild(tag); o.appendChild(track); (document.getElementById('gl').parentElement || document.body).appendChild(o); W.ovl = o; W.tag = tag; W.bar = bar; }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'nervous', 'grin', 'sad', 'angry', 'skeptic', 'bored', 'sleepy', 'laugh', 'smirk', 'blink']);
  const PFS = ['table-lamp-e25998', 'floor-houseplant-8fad17', 'alcove-bookcase-83894d', 'two-storey-family-house-c63c4a', 'two-story-house-40f6dc', 'gabled-farmhouse-c7534f', 'oak-tree-50ee7c', 'street-tree-0d33f3', 'street-lamp-136745', 'town-car-56eeb6', 'broadleaf-oak-997c22', 'fire-hydrant-b68b17'];
  await loadPF(PFS);
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#f2c79a');
  W.townKids = [mk(AV.rain, false), mk(AV.s1, false), mk(AV.s2, false), mk(AV.s3, false)];
  W.puppet = mk(AV.you, false);
  W.shMat = new THREE.MeshBasicMaterial({ color: '#1a120c', transparent: true, opacity: 0.62, depthWrite: false });
  W.puppet.root.traverse((o) => { if (o.isMesh) { o.material = W.shMat; o.castShadow = false; o.receiveShadow = false; } });
  W.cast = [W.you, ...W.townKids, W.puppet];
  for (const c of W.cast) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  { const c = W.you; rs(c); c.root.scale.setScalar(LSC); c.root.updateMatrixWorld(true); const tb = new THREE.Box3(); c.torso.traverse((o) => { if (o.isMesh) tb.expandByObject(o); }); W.torsoD = tb.getSize(v3()).z; }
  W.props = [];
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; return g; };
  const at = (k, x = 0, y = 0, z = 0) => L(k, x, y, z);
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(at(k, x, y, z)); W.sets[k].add(m); return m; };
  const plane = (k, mat, w, d, x, y, z, rx = -Math.PI / 2, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.set(rx, ry, 0, 'YXZ'); p.position.copy(at(k, x, y, z)); p.receiveShadow = true; W.sets[k].add(p); return p; };
  const box = (k, mat, w, h, d, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w * S, h * S, d * S), mat); b.position.copy(at(k, x, y, z)); b.castShadow = true; b.receiveShadow = true; W.sets[k].add(b); return b; };
  const tex = (w, h, draw, rep) => { const t2 = T7.canvasTex(w, h, draw); if (rep) { t2.wrapS = t2.wrapT = THREE.RepeatWrapping; t2.repeat.set(...rep); } return t2; };
  const grassT = (rep, base = '#4f9a3a') => tex(256, 256, (c, w, h) => { c.fillStyle = base; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = i % 3 ? 'rgba(20,60,10,0.18)' : 'rgba(190,230,120,0.18)'; c.fillRect(hash(i) * w, hash(i + 4) * h, 2, 3); } }, rep);
  W.rimP = new THREE.DirectionalLight('#ff3399', 0); W.rimC = new THREE.DirectionalLight('#1ab2ff', 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  // ---- the ROOM
  { const k = 'room'; setG(k); const R = ROOM;
    const floorT = tex(512, 512, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = ['#b9824e', '#c08a56', '#b07a48', '#c6915c'][i % 4]; c.fillRect(0, i * 64, w, 64); c.fillStyle = 'rgba(60,30,10,0.35)'; c.fillRect(0, i * 64, w, 2); c.fillRect(((i * 197) % w), i * 64, 2, 64); } for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(80,40,10,${0.05 * hash(i)})`; c.fillRect(hash(i + 1) * w, hash(i + 2) * h, 18, 1); } }, [3, 3]);
    plane(k, new THREE.MeshStandardMaterial({ map: floorT, roughness: 0.45 }), R.x1 - R.x0, R.z1 - R.z0, 0, 0, (R.z0 + R.z1) / 2);
    const wallT = tex(256, 256, (c, w, h) => { c.fillStyle = '#f0dcb6'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(200,150,90,0.18)'; for (let x = 0; x < w; x += 32) c.fillRect(x, 0, 12, h); }, [6, 3]);
    const wm = new THREE.MeshStandardMaterial({ map: wallT, roughness: 0.92 }), cm = new THREE.MeshStandardMaterial({ color: '#efe6d6', roughness: 0.95 });
    const ww = R.x1 - R.x0, wd = R.z1 - R.z0, H = R.h, tk = 0.1;
    // back wall with the window opening (x WINX, y WINY)
    box(k, wm, WINX[0] - R.x0, H, tk, (R.x0 + WINX[0]) / 2, H / 2, R.z0 - tk / 2); box(k, wm, R.x1 - WINX[1], H, tk, (WINX[1] + R.x1) / 2, H / 2, R.z0 - tk / 2);
    box(k, wm, WINX[1] - WINX[0], WINY[0], tk, (WINX[0] + WINX[1]) / 2, WINY[0] / 2, R.z0 - tk / 2); box(k, wm, WINX[1] - WINX[0], H - WINY[1], tk, (WINX[0] + WINX[1]) / 2, (H + WINY[1]) / 2, R.z0 - tk / 2);
    const frm = new THREE.MeshStandardMaterial({ color: '#fbf6ec', roughness: 0.5 });
    for (const [w2, h2, x, y] of [[WINX[1] - WINX[0] + 0.1, 0.06, (WINX[0] + WINX[1]) / 2, WINY[0]], [WINX[1] - WINX[0] + 0.1, 0.06, (WINX[0] + WINX[1]) / 2, WINY[1]], [0.06, WINY[1] - WINY[0], WINX[0], (WINY[0] + WINY[1]) / 2], [0.06, WINY[1] - WINY[0], WINX[1], (WINY[0] + WINY[1]) / 2], [0.04, WINY[1] - WINY[0], (WINX[0] + WINX[1]) / 2, (WINY[0] + WINY[1]) / 2]]) box(k, frm, w2, h2, 0.14, x, y, R.z0 - 0.02);
    box(k, frm, WINX[1] - WINX[0] + 0.2, 0.04, 0.22, (WINX[0] + WINX[1]) / 2, WINY[0] - 0.02, R.z0 + 0.06);   // the sill
    box(k, wm, tk, H, wd, R.x0 - tk / 2, H / 2, (R.z0 + R.z1) / 2); W.rwall = box(k, wm, tk, H, wd, R.x1 + tk / 2, H / 2, (R.z0 + R.z1) / 2);
    box(k, cm, ww + 0.2, tk, wd, 0, H + tk / 2, (R.z0 + R.z1) / 2);
    // skirting
    const sk = new THREE.MeshStandardMaterial({ color: '#fbf6ec', roughness: 0.6 }); box(k, sk, ww, 0.1, 0.02, 0, 0.05, R.z0 + 0.01); box(k, sk, 0.02, 0.1, wd, R.x0 + 0.01, 0.05, (R.z0 + R.z1) / 2); box(k, sk, 0.02, 0.1, wd, R.x1 - 0.01, 0.05, (R.z0 + R.z1) / 2);
    // outside: lawn, houses, trees (seen through the window)
    plane(k, new THREE.MeshStandardMaterial({ map: grassT([40, 40], '#5aac40'), roughness: 0.9 }), 200, 200, 0, -0.02, -60);
    const HS = ['two-storey-family-house-c63c4a', 'two-story-house-40f6dc', 'gabled-farmhouse-c7534f'];
    for (let i = 0; i < 6; i++) pfAt(HS[i % 3], k, -16 + i * 7, 0, -19 - 3 * hash(i), { ry: 0 });
    for (const [x, z] of [[-4, -8], [4.5, -9], [9, -7], [-9, -10]]) pfAt('oak-tree-50ee7c', k, x, 0, z);
    // the desk, the laptop, the lamp, the chair
    const dk = V.deskTable(); dk.position.copy(at(k, DESK.x, 0, DESK.z)); W.sets[k].add(dk);
    W.lap = V.laptop(); W.lap.position.copy(at(k, LAP.x, DT, LAP.z)); W.lap.rotation.y = -Math.PI / 2; W.sets[k].add(W.lap);
    const lampM = pfAt('table-lamp-e25998', k, DESK.x + 0.12, DT, DESK.z - 0.52, { ry: -Math.PI / 2 }); W.lampM = lampM;
    W.chair = B.chair(); W.chair.position.copy(at(k, SEAT.x - 0.06, 0, SEAT.z)); W.chair.rotation.y = -Math.PI / 2; W.sets[k].add(W.chair);
    // the bed, the nightstand and the alarm, the rug, a bookcase, a plant, posters, the TOY FAN TV card, the wall clock
    const bd = V.bed(); bd.position.copy(at(k, BEDP.x, 0, BEDP.z)); W.sets[k].add(bd);
    W.blanket = V.blanket(); W.sets[k].add(W.blanket);
    const ns = V.nightstand(); ns.position.copy(at(k, NSP.x, 0, NSP.z)); W.sets[k].add(ns);
    W.alarm = V.alarmClock(); W.alarm.position.copy(at(k, NSP.x, 0.5, NSP.z + 0.02)); W.alarm.rotation.y = 0.35; W.sets[k].add(W.alarm);
    const rg = V.rug(); rg.position.copy(at(k, 0.2, 0.004, 0.3)); W.sets[k].add(rg);
    pfAt('alcove-bookcase-83894d', k, R.x0 + 0.25, 0, 1.4, { ry: Math.PI / 2 });
    pfAt('floor-houseplant-8fad17', k, 2.25, 0, 1.0);
    const egg = (f) => { const t2 = new THREE.TextureLoader().load(`/web/assets/eggs/${f}`); t2.colorSpace = THREE.SRGBColorSpace; return t2; };
    const p1 = V.poster(egg('roblox_song.jpg'), 0.55, 0.55); p1.position.copy(at(k, -2.05, 1.75, R.z0 + 0.012)); W.sets[k].add(p1);
    const p2 = V.poster(egg('llamacorn.jpg'), 0.5, 0.5); p2.position.copy(at(k, R.x0 + 0.012, 1.7, 0.2)); p2.rotation.y = Math.PI / 2; W.sets[k].add(p2);
    const p3 = V.poster(V.tftvTex(), 0.46, 0.32); p3.position.copy(at(k, -1.0, 1.85, R.z0 + 0.012)); W.sets[k].add(p3);
    W.clock = V.wallClock(); W.clock.position.copy(at(k, R.x1 - 0.02, 1.95, DESK.z + 0.1)); W.clock.rotation.y = -Math.PI / 2; W.sets[k].add(W.clock);
    // lights: the lamp key (warm amber, shadowed), the bulb's glow, the laptop's cool glow, a cool dim fill from the open front
    W.lampKey = new THREE.SpotLight('#ffb46b', 0, 6 * S, 0.95, 0.75, 1.5); W.lampKey.position.copy(at(k, DESK.x + 0.05, DT + 0.42, DESK.z - 0.5)); W.lampKey.target.position.copy(at(k, SEAT.x, 1.0, SEAT.z + 0.2));
    W.lampKey.castShadow = true; W.lampKey.shadow.mapSize.set(2048, 2048); W.lampKey.shadow.bias = -0.0004; W.lampKey.shadow.camera.near = 0.05 * S; scene.add(W.lampKey, W.lampKey.target);
    W.lampBulb = new THREE.PointLight('#ffb064', 0, 2.5 * S, 1.8); W.lampBulb.position.copy(at(k, DESK.x + 0.12, DT + 0.36, DESK.z - 0.52)); scene.add(W.lampBulb);
    W.scrL = new THREE.PointLight('#9cc8ff', 0, 1.6 * S, 1.8); W.scrL.position.copy(at(k, LAP.x - 0.25, DT + 0.18, LAP.z)); scene.add(W.scrL);
    W.fill = new THREE.PointLight('#c6d6ff', 0, 7 * S, 1.6); W.fill.position.copy(at(k, -0.5, 2.5, 1.8)); scene.add(W.fill);
  }
  // ---- the TOWN (the AI's video): a street, houses, a street clock
  { const k = 'town'; setG(k);
    plane(k, new THREE.MeshStandardMaterial({ map: grassT([60, 60], '#56a83c'), roughness: 0.9 }), 300, 300, 0, -0.02, 0);
    const asphalt = tex(256, 256, (c, w, h) => { c.fillStyle = '#4a4e56'; c.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.1)'; c.fillRect(hash(i) * w, hash(i + 7) * h, 2, 2); } }, [2, 40]);
    plane(k, new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.6 }), 7, 200, -6, 0, 0);
    const pav = new THREE.MeshStandardMaterial({ color: '#c9c2b4', roughness: 0.7 }); plane(k, pav, 4, 200, -0.5, 0.005, 0);
    const HS = ['two-storey-family-house-c63c4a', 'two-story-house-40f6dc', 'gabled-farmhouse-c7534f'];
    for (let i = 0; i < 9; i++) pfAt(HS[i % 3], k, 7, 0, -28 + i * 9, { ry: -Math.PI / 2 });
    for (let i = 0; i < 9; i++) pfAt(HS[(i + 1) % 3], k, -18, 0, -26 + i * 9, { ry: Math.PI / 2 });
    for (let i = 0; i < 6; i++) pfAt('street-tree-0d33f3', k, 2.2, 0, -20 + i * 7);
    for (let i = 0; i < 4; i++) pfAt('street-lamp-136745', k, -2.3, 0, -18 + i * 10, { ry: Math.PI / 2 });
    pfAt('town-car-56eeb6', k, -7.5, 0, -6, { ry: 0 }); pfAt('fire-hydrant-b68b17', k, 1.6, 0, 3.5);
    W.sclock = V.streetClock(); W.sclock.position.copy(at(k, 0, 0, -1.4)); W.sets[k].add(W.sclock);
    W.townKey = new THREE.SpotLight('#ffcf94', 0, 40 * S, 0.8, 0.6, 1.4); W.townKey.position.copy(at(k, 6, 10, 10)); W.townKey.target.position.copy(at(k, 0, 1, 0)); W.townKey.castShadow = true; W.townKey.shadow.mapSize.set(2048, 2048); W.townKey.shadow.bias = -0.0004; scene.add(W.townKey, W.townKey.target);
  }
  W.rainP = (t) => Lt(0.9, 0, -1.2 + 1.0 * (t - T.l3));
  // ---- the robot and its props
  W.robo = prop(V.robot());
  W.hatR = prop(new THREE.Group());
  W.panR = prop(V.pan());
  W.cards = [0, 1, 2, 3, 4, 5].map((i) => prop(V.thumbCard(i)));
  W.cartA = prop(V.cartridge('VOICE', '#ff7ab8')); W.cartB = prop(V.cartridge('DEEP', '#2a2c33'));
  const rv = V.bannerTex('rules'); W.bannerR = prop(V.banner(rv)); W.ball = prop(V.crumple(rv));
  W.sign = prop(V.banner(T7.canvasTex(768, 256, (c, w, h) => { c.fillStyle = '#fff8e8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b2a4a'; c.font = V.FONT(900, 84); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('1 UPLOAD', w / 2, 86); c.fillStyle = '#ff6a2a'; c.fillText('EVERY 2.5 H', w / 2, 180); }), 0.42, 0.14));
  W.stampM = prop(new THREE.Mesh(new THREE.PlaneGeometry(0.9 * S, 0.35 * S), new THREE.MeshBasicMaterial({ map: V.stampTex('BANNED'), transparent: true, depthWrite: false, toneMapped: false })));
  W.stampM.rotation.z = 0.18;
  const zt = V.zzzTex(); W.zz = [0, 1, 2, 3, 4, 5].map(() => prop(new THREE.Sprite(new THREE.SpriteMaterial({ map: zt, transparent: true, depthWrite: false }))));
  W.cloud = prop(V.cloudPuff());
  W.bannerHand = (t) => { const base = Lr(ROBO.x, ROBO.y, ROBO.z); const up = base.clone().add(M(-0.12, 0.42, 0.02)); if (t < T.grab) return up; const k = smooth(T.grab - 0.1, T.grab + 0.15, t); return lp3(up, Lr(SEAT.x + 0.45, 1.15, SEAT.z + 0.05), k); };
  // the screen's centre and the keyboard (world), and a screen-insert camera from over his shoulder
  { W.lap.updateMatrixWorld(true); W.scrW = W.lap.userData.scr.getWorldPosition(v3()); W.kbW = W.lap.localToWorld(v3(0, 0.02 * S, -0.02 * S).divideScalar(1)); W.kbW = W.lap.children[0].localToWorld(v3(0, 0.018, -0.02)); }
  W.scrCam = (d = 0.6, side0 = 0.1) => { const side = 0 * side0; d = 0.3 + d * 0.48; const n = v3(-1, 0.18, 0).normalize(); return W.scrW.clone().addScaledVector(n, d * S).add(M(0, 0.06, side)); };
  // the seat height: the chair's top at 0.455 m with the thighs level (ep852)
  { const c = W.you; rs(c); c.root.scale.setScalar(LSC); c.root.position.set(0, 0, 0); sitPose(c, 1, 1); c.root.updateMatrixWorld(true);
    const thighBottom = (c.legs[0].getWorldPosition(v3()).y) - 0.08 * S; W.seatY = 0.455 * S - thighBottom + qn('sty2', 0) * S;
    c.root.position.set(0, W.seatY, 0); c.root.updateMatrixWorld(true); const lb = new THREE.Box3(); c.legs.forEach((l) => l.traverse((o) => { if (o.isMesh) lb.expandByObject(o); }));
    console.warn(`seated legs top ${(lb.max.y / S).toFixed(3)} m (desk underside ${(DT - 0.035).toFixed(3)}), head top ${(new THREE.Box3().setFromObject(c.head).max.y / S).toFixed(2)} m`); }
  // ---- effects
  W.sparks = TB.sparks(scene, 300); W.dust = TB.dustSprites(scene, 60); W.debris = TB.debris(scene, 300);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  { const vis = Object.fromEntries(Object.entries(W.sets).map(([k, g]) => [k, g.visible])); Object.values(W.sets).forEach((g) => { g.visible = true; }); W.props.forEach((o) => { o.visible = true; }); W.cast.forEach((c) => { c.root.visible = true; });
    ctx.renderer.compile(scene, camera); Object.entries(W.sets).forEach(([k, g]) => { g.visible = vis[k]; }); }
  window.__ep853 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, T.l15 + 0.5, T);
}
