// ep894 "The Strange Spider from Spain" (video-farm stories/scripts/COM-002_the_strange_spider_from_spain.md), 35.25 s, 9:16,
// warm light. The soundtrack is YouTube cdYe1zD0zrU (kkokkoramen, "Spanish Is Easy... Right?") unchanged; its words are the
// story: Leo, a Bacon Hair tourist with a phrasebook, in a white hill village in Spain (bluetown's Mediterranean kit) at
// sunset; "tomorrow" = mañana (a time-lapse to sunrise), morning = mañana, and a spider that drops in front of his face
// answers the rest: araña (it scratches the wall: araña), maña (it juggles oranges), telaraña (it spins a web), extraña
// (a strange dance), España (a flag), montaña (the mountain behind the village); "Try this": the tongue twister on a card.
// Leo reads it (the mountain at sunrise, the spider in a flamenco hat on the summit, scratching its web like guitar
// strings); the song: the spider strums the web on the summit, the threads glow on every beat of the audio, Leo dances,
// a crane pulls back over the village and the sea.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (metres; ?dbgset=v|s: the village or the summit origin)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as TB from '../engine/toast847.js';
import { KIT_IDS, village, seaPlane, eggs } from '../engine/bluetown.js';
import * as SP from '../engine/spider894.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep894';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93, LSC = 1.1;
const SUM = SP.SUM;
const Mv = (x, y, z) => M(x, y, z);                                      // the village (metres)
const Ms = (x, y, z) => M(SUM.x + x, SUM.y + y, SUM.z + z);              // the summit (metres)
// the lane: Leo by the hero house's front, the spider's wall spot to his left
const WALL = { x: qn('wx', 1.3), y: qn('wy', 2.38) };                    // above the windows: plain whitewash (a raycast probe)
const LEO = { x: WALL.x + 0.12, z: qn('lz', 2.35), yaw: qn('lyaw', 0.3) };                    // the spider's spot on the wall (z from a raycast)
const SLEO = { x: 1.55, z: -1.75, yaw: Math.PI - 0.22 };                    // Leo on the summit (facing north-west, the camera)
const SPC = { y: 2.45, s: 1.45 };                                          // the spider on the summit web: hub height, scale

// ---- helpers (ep853's)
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
function armsUp(c, k = 1) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0, 0, c.sx[s] * 2.6 * k); c.elbow[s].rotation.x = -0.3 * k; } }
function walkPose(c, t, sp = 8, amp = 0.6) { const p = Math.sin(t * sp); c.legs[0].rotation.x = -p * 0.6 * amp; c.legs[1].rotation.x = p * 0.6 * amp; c.knee[0].rotation.x = Math.max(0, Math.cos(t * sp)) * 0.6 * amp; c.knee[1].rotation.x = Math.max(0, -Math.cos(t * sp)) * 0.6 * amp; for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set((s ? -p : p) * 0.5 * amp, 0, c.sx[s] * 0.08); } c.hips.position.y = (c.hipY ?? 2) + Math.abs(Math.cos(t * sp)) * 0.06; }
const envAtT = (t) => { const e = ctx.TL.env; if (!e) return 0; const f = t * 60, i = Math.floor(f), u = f - i; return lerp(e[clamp(i, 0, e.length - 1)] || 0, e[clamp(i + 1, 0, e.length - 1)] || 0, u); };

// ---- the timeline
let T = {};
function timeline() {
  const Ln = ctx.TL.lines; T = { end: ctx.dur };
  Ln.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  const cap = (w, after = 0) => ctx.TL.captions.find((c) => c.start >= after - 0.01 && c.text.toLowerCase().startsWith(w)).start;
  Object.assign(T, {
    slam: 0.32, lapse: 5.22, rise: T.l2 - 0.15, drop: T.l5 - 0.02, toWall: T.l7 - 0.05, scratch: T.l8 - 0.08, juggle: T.l9 - 0.05,
    webA: T.l11 + 0.05, webB: T.e12 + 0.05, strange: T.l13 - 0.03, flag: T.l15 - 0.1, mtn: T.l17 - 0.06, card: T.l19 - 0.1,
    tom: cap('tomorrow'), strangeS: cap('the strange'), skill: cap('skillfully'), web2: cap('the spider web'), song: cap('mañana', 28),
    s2: T.l22, s3: T.l23, s4: T.l24,
  });
  // strums: the audio's own beats (envelope peaks) from "skillfully" on
  const e = ctx.TL.env || []; T.strums = [];
  for (let i = 2; i < e.length - 2; i++) { const t = i / 60; if (t < T.skill + 0.3 || t > T.end - 0.1) continue; if (t > T.web2 - 0.1 && t < T.song - 0.05) continue;
    if (e[i] > 0.62 && e[i] >= e[i - 1] && e[i] >= e[i + 1] && e[i] - Math.min(e[i - 6] ?? 1, e[i - 3]) > 0.12 && (!T.strums.length || t - T.strums[T.strums.length - 1] > 0.17)) T.strums.push(t); }
  if (T.strums.length < 6) for (let t = T.song; t < T.end; t += 0.45) T.strums.push(t);
  T.strums.sort((a, b) => a - b);
}
const lastStrum = (t) => { let s = -9; for (const x of T.strums) { if (x <= t) s = x; else break; } return s; };

// ---- light by time: golden evening, the lapse (sunset, night, sunrise), golden morning; all warm
const SKY = {
  eve: { top: '#3a6cc0', horizon: '#ffb070', sun: '#ffb06a', sunI: 2.7, hemiSky: '#9fb0d8', hemiI: 0.42, exp: 0.92, dir: [-0.72, 0.2, 0.66], disc: 1 },
  set: { top: '#2a3a80', horizon: '#ff7a40', sun: '#ff8a4a', sunI: 1.2, hemiSky: '#8a80b0', hemiI: 0.32, exp: 1.0, dir: [-0.55, 0.0, 0.83], disc: 1.4 },
  night: { top: '#081030', horizon: '#1e2c5c', sun: '#9fb4ff', sunI: 0.45, hemiSky: '#5a6aa8', hemiI: 0.25, exp: 1.25, dir: [-0.2, 0.7, 0.5], disc: 0, stars: 1 },
  dawn: { top: '#3a4f98', horizon: '#ff9a5a', sun: '#ff9a52', sunI: 1.4, hemiSky: '#b0a0c8', hemiI: 0.34, exp: 1.0, dir: [0.6, 0.02, 0.8], disc: 1.4 },
  morn: { top: '#3a7ad0', horizon: '#ffcf96', sun: '#ffc078', sunI: 2.8, hemiSky: '#aec0e4', hemiI: 0.42, exp: 0.9, dir: [0.62, 0.24, 0.75], disc: 1 },
  peak: { top: '#3a74cc', horizon: '#ffc890', sun: '#ffb870', sunI: 2.9, hemiSky: '#a8bce4', hemiI: 0.4, exp: 0.9, dir: [0.82, 0.26, -0.3], disc: 0 },
};
function mixK(a, b, u) { const o = {}; for (const k of Object.keys(a)) { const x = a[k], y = b[k] ?? x; if (typeof x === 'number') o[k] = lerp(x, y, u); else if (Array.isArray(x)) o[k] = x.map((v, i) => lerp(v, y[i], u)); else o[k] = '#' + new THREE.Color(x).lerp(new THREE.Color(y), u).getHexString(); } return o; }
function skyAt(t, set) {
  if (set === 's') return SKY.peak;
  if (t < T.lapse) return SKY.eve;
  const a = T.lapse, r = T.rise;
  if (t < a + 0.45) return mixK(SKY.eve, SKY.set, smooth(a, a + 0.45, t));
  if (t < a + 0.75) return mixK(SKY.set, SKY.night, smooth(a + 0.45, a + 0.75, t));
  if (t < r - 0.2) return SKY.night;
  if (t < r + 0.35) return mixK(SKY.night, SKY.dawn, smooth(r - 0.2, r + 0.35, t));
  if (t < T.l3 + 0.6) return mixK(SKY.dawn, SKY.morn, smooth(r + 0.35, T.l3 + 0.6, t));
  return SKY.morn;
}
const BASE = { ...DAY, sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.22), contrast: qn('con', 1.08), clarity: qn('cla', 0.35), moon: 0, win: 0, lamp: 0, amb: 0.04, envI: 0.35, bounce: 0.3 };
function envAt(t, set) {
  const k = skyAt(t, set);
  let dir = v3(...k.dir);
  if (t >= T.lapse && t < T.l3 && set === 'v') {   // the sun: down into the sea, then up out of it
    const a = T.lapse, r = T.rise;
    if (t < a + 0.6) dir = v3(0.28, lerp(0.16, -0.06, smooth(a, a + 0.6, t)), 0.95);
    else if (t < r - 0.1) dir = v3(-0.2, -0.3, 0.6);
    else dir = v3(lerp(0.45, 0.6, smooth(T.l3 - 0.2, T.l3 + 0.5, t)), lerp(-0.03, 0.16, smooth(r - 0.35, r + 0.75, t)), 0.88);
  }
  return { ...BASE, ...P({ top: k.top, horizon: k.horizon, haze: k.horizon, sunColor: k.sun, hemiSky: k.hemiSky, hemiGround: '#6a5040' }), sunDir: dir.normalize(),
    sunI: k.sunI * qn('sunk', 1), hemiI: k.hemiI * qn('hemk', 1), stars: k.stars || 0, sunDisc: k.disc || 0, sunSize: 1.6, exposure: k.exp * qn('x', 0.95), fogNear: 260 * S, fogFar: 1400 * S };
}

// ---- shots
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam });
  const lh = () => Mv(LEO.x, 1.62, LEO.z);   // Leo's head
  const sp = () => W.spPos || Mv(WALL.x, WALL.y, W.wallZ + 0.3);
  add('hook', () => 0, 'v', (u) => ({ pos: Mv(LEO.x + qn('hkx', 1.1) - 0.15 * u, qn('hky', 1.45), LEO.z + qn('hkz', 2.4) - 0.25 * u), look: Mv(LEO.x - 0.05, qn('hly', 1.2), LEO.z), fov: qn('hkf', 54) }));
  add('ask', () => T.l1 - 0.12, 'v', (u) => ({ pos: lp3(Mv(LEO.x + 0.75, 1.3, LEO.z + 2.7), Mv(LEO.x + 0.68, 1.32, LEO.z + 2.4), u), look: Mv(LEO.x + 0.05, 1.38, LEO.z), fov: qn('akf', 60) }));
  add('lapse', () => T.lapse, 'v', (u) => ({ pos: lp3(Mv(-3, 9.5, -8.5), Mv(-2.6, 9.2, -7.4), u), look: Mv(qn('lpx', 14), qn('lpy', 0), qn('lpz', 30)), fov: qn('lpf', 66) }));
  add('morning', () => T.l3 - 0.06, 'v', (u) => ({ pos: lp3(Mv(LEO.x + 0.35, 1.5, LEO.z + 3.1), Mv(LEO.x + 0.3, 1.52, LEO.z + 2.8), u), look: Mv(LEO.x, 1.55, LEO.z), fov: qn('mnf', 60) }));
  add('drop', () => T.drop, 'v', (u) => ({ pos: lp3(Mv(LEO.x + 1.75, 1.66, LEO.z + 1.95), Mv(LEO.x + 1.55, 1.66, LEO.z + 1.75), u), look: Mv(LEO.x + 0.25, 1.68, LEO.z + 0.4), fov: qn('dpf', 52) }));
  add('scratch', () => T.toWall + 0.32, 'v', (u) => ({ pos: lp3(Mv(WALL.x + 0.55, WALL.y - 0.1, W.wallZ + 1.75), Mv(WALL.x + 0.5, WALL.y - 0.1, W.wallZ + 1.55), u), look: Mv(WALL.x + 0.25, WALL.y - 0.1, W.wallZ), fov: qn('scf', 58) }));
  add('juggle', () => T.juggle, 'v', (u) => ({ pos: lp3(Mv(WALL.x + 0.05, WALL.y + 0.1, W.wallZ + 1.45), Mv(WALL.x + 0.05, WALL.y + 0.1, W.wallZ + 1.3), u), look: Mv(WALL.x, WALL.y + 0.14, W.wallZ + 0.3), fov: qn('jgf', 60) }));
  add('web', () => T.webA - 0.1, 'v', (u) => ({ pos: lp3(Mv(WALL.x + 0.3, WALL.y - 0.1, W.wallZ + 1.75), Mv(WALL.x + 0.2, WALL.y - 0.05, W.wallZ + 1.55), u), look: Mv(WALL.x + 0.05, WALL.y, W.wallZ), fov: qn('wbf', 62) }));
  add('strange', () => T.strange, 'v', (u) => ({ pos: lp3(Mv(WALL.x + 0.2, WALL.y - 0.05, W.wallZ + 1.5), Mv(WALL.x + 0.15, WALL.y - 0.05, W.wallZ + 1.35), u), look: Mv(WALL.x + 0.05, WALL.y + 0.02, W.wallZ), fov: qn('stf', 62) }));
  add('eyebrow', () => T.l14 + 0.12, 'v', (u) => ({ pos: lp3(Mv(WALL.x + 0.35, 1.9, W.wallZ + 0.55), Mv(WALL.x + 0.32, 1.9, W.wallZ + 0.7), u), look: Mv(LEO.x, 1.52, LEO.z), fov: qn('ebf', 48) }));
  add('spain', () => T.flag, 'v', (u) => ({ pos: lp3(Mv(WALL.x + 0.1, WALL.y + 0.05, W.wallZ + 1.5), Mv(WALL.x + 1.2, WALL.y + 4.5, W.wallZ + 8.5), easeInOut(smooth(0.25, 1, u))), look: lp3(Mv(WALL.x - 0.08, WALL.y + 0.1, W.wallZ), Mv(WALL.x - 2, 4.0, W.wallZ - 6), easeInOut(smooth(0.25, 1, u))), fov: qn('spf', 62) }));
  add('mountain', () => T.mtn, 'v', (u) => { const k = easeInOut(smooth(0.2, 1, u)); return { pos: lp3(Mv(WALL.x + 0.2, WALL.y + 0.05, W.wallZ + 1.35), Mv(5, 24, 26), k), look: lp3(Mv(WALL.x + 0.05, WALL.y + 0.25, W.wallZ), Mv(0, 84, -200), k), fov: lerp(60, 62, k) }; });
  add('try', () => T.card, 'v', (u) => ({ pos: lp3(Mv(LEO.x - 0.42, 1.92, LEO.z + 0.85), Mv(LEO.x - 0.38, 1.9, LEO.z + 0.7), u), look: Mv(WALL.x, WALL.y - 0.12, W.wallZ + 0.3), fov: qn('tyf', 52) }));
  add('gulp', () => T.e19 - 0.35, 'v', (u) => ({ pos: lp3(Mv(WALL.x + 0.3, 1.9, W.wallZ + 0.55), Mv(WALL.x + 0.28, 1.88, W.wallZ + 0.75), u), look: Mv(LEO.x, 1.52, LEO.z), fov: qn('gpf', 46) }));
  add('tom', () => T.tom - 0.05, 'v', (u) => ({ pos: lp3(Mv(6, 13, 4), Mv(5, 16, -4), easeInOut(u)), look: Ms(0, 10, 0), fov: qn('tmf', 58) - 6 * u }));
  add('pose', () => T.strangeS - 0.05, 's', (u) => ({ pos: lp3(Ms(1.3, 1.0, -4.4), Ms(1.15, 0.95, -4.0), u), look: Ms(0.3, 0.7, -1.25), fov: qn('psf', 56) }));
  add('strum', () => T.skill - 0.06, 's', (u) => ({ pos: lp3(Ms(0.9, SPC.y + 0.2, -3.2), Ms(0.7, SPC.y + 0.1, -2.6), u), look: Ms(0.1, SPC.y - 0.1, 0), fov: qn('smf', 58) }));
  add('wide', () => T.web2 - 0.05, 's', (u) => ({ pos: lp3(Ms(4.2, 3.0, -10.5), Ms(3.6, 2.8, -9.4), u), look: Ms(0.8, 2.0, 0), fov: qn('wdf', 62) }));
  add('song1', () => T.song - 0.05, 's', (u) => ({ pos: lp3(Ms(0.6, SPC.y + 0.35, -3.4), Ms(0.35, SPC.y + 0.2, -2.8), u), look: Ms(0, SPC.y - 0.05, 0), fov: qn('s1f', 58) }));
  add('song2', () => T.s2 - 0.04, 's', (u, t) => { const a = -0.45 + 0.5 * u; return { pos: Ms(1.7 + Math.sin(a) * 8.4, 2.1, -Math.cos(a) * 8.4), look: Ms(1.6, 1.7, 0), fov: qn('s2f', 64) }; });
  add('song3', () => T.s3 - 0.04, 's', (u) => ({ pos: lp3(Ms(-0.6, SPC.y + 0.1, -2.6), Ms(-0.3, SPC.y + 0.05, -2.2), u), look: Ms(0.2, SPC.y - 0.2, 0), fov: qn('s3f', 56) }));
  add('crane', () => T.s4 - 0.04, 's', (u) => { const k = easeInOut(u); return { pos: lp3(Ms(1.8, 2.4, -7.5), Ms(3.0, 14, -27), k), look: lp3(Ms(1.4, 1.9, 0), Ms(0, -18, 40), k), fov: lerp(62, 68, k) }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---------------------------------------------------------------- poses
function face(c, name, t, ph = 0.3, o = {}) { const ln = o.line != null ? ctx.TL.lines[o.line] : null; const vis = ln ? visemeAt(ln.text, ln.start, ln.end, t) : null; c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: vis }); }
const LEOLINES = [0, 1, 3, 5, 7, 9, 11, 13, 15, 17, 20];
const leoLine = (t) => LEOLINES.find((i) => t >= ctx.TL.lines[i].start - 0.04 && t < ctx.TL.lines[i].end + 0.04);
function holdBook(c, open, t, hi = 0) {
  const b = W.book; b.visible = true;
  const p = L2W(c, 0, lerp(1.02, 1.14, hi), lerp(0.34, 0.42, hi)); b.position.copy(p); b.quaternion.copy(c.root.quaternion); b.rotateX(lerp(-0.55, -0.85, hi)); b.rotateY(Math.PI); b.open(open);
  b.updateMatrixWorld(true);
  const w = SP.phrasebook ? 0.17 : 0.17, hx = w * 0.95 * (0.2 + 0.8 * open);
  const L = W.leftSide, R = W.rightSide;
  reach(c, L, b.localToWorld(v3(hx * S * W.sd(L), -0.02 * S, -0.02 * S)), v3(0.5 * W.sd(L), -1, 0.1));
  reach(c, R, b.localToWorld(v3(-hx * S * W.sd(L), -0.02 * S, -0.02 * S)), v3(0.5 * W.sd(R), -1, 0.1));
}
function poseLeo(t) {
  const c = W.leo, sh = W.shName, set = W.set;
  W.book.visible = false;
  if (set === 's') {
    if (sh === 'pose' || sh === 'strum') { c.root.visible = false; return; }
    // he arrives on the summit at "the spider web" and dances through the song
    const arrive = smooth(T.web2 - 0.2, T.web2 + 1.1, t);
    const p = Ms(lerp(SLEO.x + 3.2, SLEO.x, arrive), 0, lerp(SLEO.z - 2.6, SLEO.z, arrive));
    stand(c, p, lerp(SLEO.yaw - 0.9, SLEO.yaw, arrive));
    if (arrive < 1) { walkPose(c, t, 8, 0.8 * (1 - arrive * 0.6)); face(c, 'surprised', t, 0.2); lookAtP(c, Ms(0, SPC.y, 0), 0.8); return; }
    const beat = t - lastStrum(t), sw = Math.sin((t - T.song) * Math.PI * 2 / 0.86);
    c.root.rotation.y += 0.18 * sw; c.torso.rotation.z = 0.08 * sw; c.hips.position.y += 0.05 * Math.abs(sw);
    if (t < T.s4) {   // claps on the beat
      const k = Math.exp(-beat * 9), ch = L2W(c, 0, 1.05, 0.42), off = 0.05 + 0.16 * (1 - k);
      reach(c, W.leftSide, ch.clone().add(v3(0, 0, 0)).add(W.leo.root.localToWorld(v3(off * S / LSC * W.sd(W.leftSide), 0, 0)).sub(W.leo.root.position)), v3(0.6 * W.sd(W.leftSide), -1, 0));
      reach(c, W.rightSide, ch.clone().add(W.leo.root.localToWorld(v3(-off * S / LSC * W.sd(W.leftSide), 0, 0)).sub(W.leo.root.position)), v3(0.6 * W.sd(W.rightSide), -1, 0));
    } else { armsUp(c, smooth(T.s4, T.s4 + 0.4, t) * 0.92); c.elbow.forEach((e, i) => { e.rotation.x = -0.25 - 0.25 * Math.sin(t * 7 + i); }); }
    face(c, t < T.s2 ? 'happy' : 'laugh', t, 0.3, { noBlink: false });
    lookAtP(c, Ms(0, SPC.y, 0), sh === 'crane' ? 0.4 : 0.7);
    return;
  }
  // the village
  const turn = smooth(T.toWall + 0.05, T.toWall + 0.45, t), lyaw = lerp(LEO.yaw, Math.PI + 0.12, turn);
  stand(c, Mv(LEO.x, 0, LEO.z), lyaw);
  const ln = leoLine(t);
  let fx = 'neutral';
  if (t < T.lapse) {
    const open = t < T.slam ? 1 : t < T.l1 - 0.25 ? 1 - smooth(T.slam, T.slam + 0.12, t) : smooth(T.l1 - 0.25, T.l1 + 0.1, t);
    holdBook(c, open, t, smooth(T.l1 - 0.3, T.l1 + 0.1, t));
    if (t < T.l1 - 0.2) { fx = t < T.slam + 0.05 ? 'smug' : 'grin'; c.torso.rotation.x = -0.06; lookAtP(c, W.camPos, 0.5); c.neck.rotation.z = 0.12; }
    else { fx = t < 4.5 ? 'focused' : 'skeptic'; c.torso.rotation.x = 0.08; if (t < 4.5) { lookAtP(c, W.book.position.clone(), 0.9); c.neck.rotation.x *= 0.5; } else lookAtP(c, Mv(LEO.x - 1.5, 3.5, LEO.z + 3), 0.8); }
  } else if (t < T.drop) {
    // the lapse: asleep against the wall (a slump), then the stretch and the yawn at sunrise
    const wake = smooth(T.l3 - 0.3, T.l3 + 0.2, t), str = smooth(T.l3 - 0.1, T.l3 + 0.35, t) * (1 - smooth(T.e3 + 0.1, T.l4 + 0.2, t));
    armsUp(c, 0.95 * str); c.torso.rotation.x = 0.12 * (1 - wake) - 0.08 * str; c.neck.rotation.x = 0.35 * (1 - wake) - 0.2 * str;
    fx = wake < 0.5 ? 'blink' : t < T.l4 ? 'sleepy' : 'surprised';
    if (t > T.l4) lookAtP(c, Mv(WALL.x, 3.0, W.wallZ + 0.4), 0.7 * smooth(T.l4, T.l4 + 0.3, t));
    face(c, fx, t, 0.4, { line: ln, closed: wake < 0.5 }); return;
  } else if (t < T.card) {
    const sp = W.spPos ? W.spPos.clone() : Mv(WALL.x, WALL.y, W.wallZ + 0.3);
    lookAtP(c, sp, 0.9);
    if (t < T.toWall) { fx = t < T.drop + 0.25 ? 'surprised' : 'shocked'; c.torso.rotation.x = -0.12 * smooth(T.drop, T.drop + 0.2, t); }
    else if (t < T.juggle) fx = 'surprised';
    else if (t < T.webA) { fx = 'happy'; }
    else if (t < T.strange) fx = 'surprised';
    else if (t < T.flag) { fx = 'skeptic'; c.neck.rotation.z = -0.15; }
    else if (t < T.mtn) fx = 'happy';
    else { fx = 'surprised'; c.neck.rotation.x = -0.45; }
    if (t >= T.l14 && t < T.flag) { fx = 'skeptic'; c.neck.rotation.z = -0.12; }
  } else {
    // "Try this": the card held out to him; a gulp
    holdBook(c, 0, t); W.book.visible = false; armsDown(c);
    lookAtP(c, W.card.position.clone(), 0.9); fx = t < T.e19 - 0.4 ? 'surprised' : 'nervous';
    if (t > T.tom) { fx = 'focused'; }
  }
  face(c, fx, t, 0.4, { line: ln });
}

// the spider (local feet targets in metres; +z = forward)
const FOOT = (i) => W.spider.legs[i].rest.clone();
function wallFeet(front = null) {   // on a wall, facing out: the back 2 pairs grip the wall behind, the front 2 pairs per action
  const f = [];
  for (let i = 0; i < 8; i++) { const L = W.spider.legs[i], s = L.s, k = L.k;
    if (k >= 2) f.push(v3(s * (0.36 + 0.06 * k), k === 2 ? 0.22 : -0.28, -0.28));
    else f.push(front ? front(i, s, k) : v3(s * 0.42, k ? -0.05 : 0.18, -0.24)); }
  return f;
}
const curled = () => W.spider.legs.map((L) => v3(L.s * 0.26, -0.24 + L.k * 0.03, 0.12 - L.k * 0.1));
function spiderWorldQuat(fwd, up = v3(0, 1, 0)) { const z = fwd.clone().normalize(), x = up.clone().cross(z).normalize(), y = z.clone().cross(x); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
function poseSpider(t) {
  const sp = W.spider, set = W.set, sh = W.shName;
  sp.obj.visible = false; W.thread.visible = false; W.oranges.forEach((o) => { o.visible = false; }); W.card.visible = false; W.flag.visible = false;
  W.webV.visible = false; W.claws.visible = set === 'v' && t > T.scratch;
  const talkLine = [2, 4, 6, 8, 10, 12, 14, 16, 18, 19, 21, 22, 23, 24].find((i) => t >= ctx.TL.lines[i].start - 0.03 && t < ctx.TL.lines[i].end + 0.05);
  const mouth = talkLine != null ? clamp((envAtT(t + 0.03) - 0.1) * 1.5) : 0;
  const blink = Math.max(0, 1 - Math.abs(((t * 0.7 + 0.3) % 3.1) - 0.08) / 0.07);
  const out = v3(0, 0, 1);                    // the wall's normal (the lane side)
  const wallP = Mv(WALL.x, WALL.y, W.wallZ + 0.3);
  const base = { scale: 0.85, mouth, blink, hat: false };
  if (set === 'v') {
    W.claws.reveal(smooth(T.scratch, T.scratch + 0.75, t));
    if (W.claws.visible) W.claws.position.copy(Mv(WALL.x + 0.38, WALL.y - 0.12, W.wallZ + 0.012));
    if (t < T.drop) { W.spPos = null; return; }
    sp.obj.visible = true;
    const leoHead = Mv(LEO.x, 1.62, LEO.z), fwdL = v3(Math.sin(LEO.yaw), 0, Math.cos(LEO.yaw));
    const sideL = v3(Math.cos(LEO.yaw), 0, -Math.sin(LEO.yaw));
    const hangP = leoHead.clone().addScaledVector(fwdL, 0.58 * S).addScaledVector(sideL, 0.3 * S).add(M(0, 0.14, 0));
    if (t < T.toWall) {   // the drop on a thread, then hanging there, turning to face him
      const u = clamp((t - T.drop) / 0.32), bounce = u < 1 ? 0 : Math.sin((t - T.drop - 0.32) * 14) * Math.exp(-(t - T.drop - 0.32) * 5) * 0.05;
      const p = hangP.clone().add(M(0, lerp(1.8, 0, easeOut(u)) + bounce, 0));
      const fwd = leoHead.clone().sub(p).setY(0).normalize().lerp(W.camPos.clone().sub(p).setY(0).normalize(), 0.55).normalize();
      sp.set({ ...base, pos: p, quat: spiderWorldQuat(fwd), feet: curled(), look: v3(-0.4, 0, 1) });
      W.thread.visible = true; const top = p.clone().add(M(0, 3.5, 0)); SP_seg(W.thread, top, p.clone().add(M(0, 0.12, 0)), 0.004 * S);
      W.spPos = p; return;
    }
    // to the wall, and the wall business (facing out)
    const arr = smooth(T.toWall, T.toWall + 0.3, t);
    let p = lp3(hangP, wallP, arr); p.y += Math.sin(arr * Math.PI) * 0.25 * S;
    const q = spiderWorldQuat(out);
    let feet = wallFeet(), o = { ...base, pos: p, quat: q, look: v3(0.3, 0, 1) };
    if (t < T.toWall + 0.3) { W.thread.visible = true; SP_seg(W.thread, hangP.clone().add(M(0, 3.5, 0)), p, 0.004 * S); }
    if (t >= T.toWall + 0.3 && t < T.juggle) {   // scratching the wall to its left: a front leg rakes down
      const k = clamp((t - T.scratch) / 0.75), rk = (t - T.scratch) * 5.2;
      feet = wallFeet((i, s, kk) => { if (i === 4 && kk === 0) { const ph = ((rk % 1) + 1) % 1; return v3(0.48, 0.22 - 0.42 * ph * (t > T.scratch && k < 1 ? 1 : 0), -0.27); } return v3(s * 0.4, kk ? -0.05 : 0.2, -0.2); });
      o.look = v3(0.7, -0.2, 0.6); o.headYaw = 0.35;
    } else if (t >= T.juggle && t < T.webA) {   // juggling three oranges (a cascade)
      const c0 = p.clone().add(M(0, 0.05, 0.36)), per = 0.62, tt = t - T.juggle;
      const ob = [];
      W.oranges.forEach((or, j) => { or.visible = true; const ph = ((tt / per + j / 3) % 1 + 1) % 1; const side = Math.floor(tt / per + j / 3) % 2 ? 1 : -1;
        const x = lerp(-0.14, 0.14, ph) * side, y = Math.sin(ph * Math.PI) * 0.36 + 0.02; or.position.copy(c0).add(M(x, y, 0.02 * Math.sin(ph * 6))); or.rotation.set(tt * 6 + j, tt * 4, 0); ob.push(or.position.clone()); });
      const inv = sp.root.matrixWorld.clone(); sp.set({ ...o, feet }); const invM = sp.root.matrixWorld.clone().invert(); void inv;
      const loc = (wp) => wp.clone().applyMatrix4(invM).divideScalar(S);
      feet = wallFeet((i, s, kk) => { if (kk === 0) { const near = ob.reduce((a, b) => (Math.abs(loc(b).x - s * 0.12) < Math.abs(loc(a).x - s * 0.12) ? b : a)); const l = loc(near); return v3(s * 0.13 + (l.x - s * 0.13) * 0.4, Math.min(l.y, 0.2) - 0.03, l.z); }
        return v3(s * 0.2, -0.12 + 0.04 * Math.sin(t * 12 + s), 0.32); });
      o.look = v3(0, 0.5, 1); o.headPitch = -0.2;
    } else if (t >= T.webA && t < T.strange) {   // spinning the web: round and round, spiralling in
      const k = clamp((t - T.webA) / (T.webB - T.webA)); W.webV.visible = true; W.webV.draw(k);
      const a = k * Math.PI * 2 * 5, r = lerp(0.55, 0.05, smooth(0.25, 1, k));
      p = W.webV.position.clone().add(M(Math.cos(a) * r, Math.sin(a) * r, 0.18));
      feet = wallFeet((i, s, kk) => v3(s * 0.4, kk ? -0.06 : 0.16, -0.2));
      o = { ...o, pos: p, quat: spiderWorldQuat(out, v3(-Math.sin(a), Math.cos(a), 0).lerp(v3(0, 1, 0), 0.5).normalize()), look: v3(0, 0, 1) };
      W.thread.visible = k < 0.98; SP_seg(W.thread, W.webV.position.clone().add(M(0, 0, 0.12)), p, 0.003 * S);
    } else if (t >= T.strange && t < T.flag) {   // extraña: reared up on the web, every leg wobbling, eyes spinning
      W.webV.visible = true; W.webV.draw(1); p = W.webV.position.clone().add(M(0, 0, 0.2));
      const w = (t - T.strange) * 10;
      feet = wallFeet((i, s, kk) => v3(s * (0.36 + 0.1 * Math.sin(w + i)), 0.12 + 0.18 * Math.sin(w * 1.3 + i * 1.7), 0.12 + 0.1 * Math.cos(w + i)));
      o = { ...o, pos: p.add(M(0.04 * Math.sin(w * 0.9), 0.03 * Math.sin(w * 1.7), 0)), roll: 0.35 * Math.sin(w * 0.8), headRoll: -0.4 * Math.sin(w * 0.8 + 1), spin: (t - T.strange) * 16 };
    } else if (t >= T.flag && t < T.card) {   // España (the flag held up), montaña (pointing at the mountain)
      W.webV.visible = true; W.webV.draw(1); p = W.webV.position.clone().add(M(0, 0, 0.2)); o.pos = p;
      if (t < T.mtn) {
        W.flag.visible = true; sp.set({ ...o, feet }); const hold = sp.root.localToWorld(v3(-0.32 * S, 0.1 * S, 0.3 * S));
        W.flag.position.copy(hold).add(M(0, -0.25 + 0.1 * smooth(T.flag, T.flag + 0.3, t), 0)); W.flag.rotation.set(0, 0.5, -0.12); W.flag.wave(t, 1);
        feet = wallFeet((i, s, kk) => (i === 0 ? v3(-0.0 + 0.3, 0.08, 0.3).setX(s * 0.3) : v3(s * 0.4, kk ? -0.05 : 0.18, -0.2)));
        o.look = v3(0, 0.1, 1);
      } else {
        const k = smooth(T.mtn, T.mtn + 0.3, t);
        feet = wallFeet((i, s, kk) => (i === 0 ? v3(0.25, lerp(0.1, 0.65, k), lerp(0.25, -0.05, k)) : v3(s * 0.4, kk ? -0.05 : 0.18, -0.2)));
        o.look = v3(0.3, 0.9 * k, 1 - 0.5 * k); o.headPitch = -0.35 * k;
      }
    } else if (t >= T.card) {   // "Try this": the card held out in the front legs
      W.webV.visible = true; W.webV.draw(1); p = W.webV.position.clone().add(M(0, 0, 0.2)); o.pos = p;
      sp.set({ ...o, feet }); const hold = sp.root.localToWorld(v3(0, -0.06 * S, 0.42 * S));
      const k = smooth(T.card, T.card + 0.3, t); W.card.visible = true; W.card.position.copy(hold).add(M(0, -0.15 * (1 - k), 0)); W.card.quaternion.copy(spiderWorldQuat(Mv(LEO.x + 1.2, 1.5, LEO.z + 2.4).sub(hold).setY(0)));
      W.card.updateMatrixWorld(true);
      feet = wallFeet((i, s, kk) => { if (kk <= 1) { const cp = W.card.localToWorld(v3(s * (kk ? 0.24 : 0.2) * S, (kk ? -0.1 : 0.12) * S, 0)); return cp.applyMatrix4(sp.root.matrixWorld.clone().invert()).divideScalar(S); } return null; });
      o.look = v3(0.4, 0, 1);
    }
    sp.set({ ...o, feet }); W.spPos = sp.root.position.clone(); return;
  }
  // the summit
  W.webS.visible = true; W.webS.draw(1);
  const age = t - lastStrum(t), on = t >= T.skill;
  W.webS.u.uAge.value = on ? age : 9; W.webS.u.uAmp.value = 0.05 * S; W.webS.u.uGlow.value = on ? 0.25 + 0.75 * Math.exp(-age * 5) * (t >= T.song ? 1 : 0.6) : 0.05;
  sp.obj.visible = true; W.flagS.visible = true; W.flagS.wave(t, 1);
  const s = { ...base, scale: SPC.s, hat: true };
  if (sh === 'pose') {   // on a rock in front of the web, a leg up, the hat tipped
    const p = Ms(0.35, 0.29, -1.25), k = smooth(T.strangeS, T.strangeS + 0.35, t);
    const feet = W.spider.legs.map((L, i) => (i === 0 ? v3(0.3, lerp(-0.1, 0.5, k), 0.4) : L.rest.clone().setY(-0.2)));
    sp.set({ ...s, pos: p, quat: spiderWorldQuat(v3(0.35, 0, -1)), feet, look: v3(0.2, 0.1, 1), headRoll: 0.15 * k, pitch: -0.12 * k });
    return;
  }
  // on the web, facing north (the camera): strumming its threads with a front leg (rasgueado)
  const p = Ms(0, SPC.y, -0.16 * SPC.s);
  const da = sh === 'song2' ? Math.sin((t - T.s2) * Math.PI * 2 / 0.43) : 0;
  const ph = clamp(age / 0.16), strum = on ? (age < 0.3 ? ph : 0.5 + 0.5 * Math.sin((t - T.skill) * Math.PI * 2 / 0.215)) : 1;
  const feet = W.spider.legs.map((L, i) => {
    const sgn = L.s, k = L.k;
    if (i === 0) return v3(lerp(0.55, -0.1, easeOut(strum)), lerp(0.25, -0.45, easeOut(strum)), lerp(0.18, 0.05, strum));   // the strumming leg sweeps down across the threads
    if (k >= 1) return v3(sgn * (0.38 + 0.06 * k) + 0.05 * da, (k === 1 ? 0.25 : k === 2 ? -0.05 : -0.35), -0.16);
    return v3(sgn * 0.42, 0.28 + 0.12 * Math.sin(t * 9), 0.15);
  });
  sp.set({ ...s, pos: p.add(M(0.05 * da, 0.02 * Math.abs(da), 0)), quat: spiderWorldQuat(v3(0, 0, -1)), feet, look: v3(0, 0, 1), roll: 0.12 * da, headRoll: -0.1 * da, headYaw: sh === 'song2' ? 0.25 : 0 });
}
function SP_seg(m, a, b, r) { const d = b.clone().sub(a), L = d.length(); m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); m.scale.set(r, L, r); }

// ---------------------------------------------------------------- VFX (pure in t)
function vfxLists(t) {
  const dbr = [], dl = [], sp = [];
  if (W.set === 'v') {
    // plaster dust off the claws
    if (t > T.scratch && t < T.scratch + 1.4) for (let j = 0; j < 26; j++) { const t0 = T.scratch + (j % 13) * 0.055; dl.push({ t0, pos: Mv(WALL.x + 0.42 - (j % 3) * 0.08, WALL.y - 0.1 - (j % 13) * 0.02, W.wallZ + 0.05), vel: M((hash(j) - 0.5) * 0.4, -0.2 - 0.3 * hash(j + 1), 0.35), dur: 0.7, size: 0.05 * S, grow: 1.6, alpha: 0.45, color: '#f4ecdc' }); }
    // web-spinning sparkle
    if (t > T.webA && t < T.webB + 0.3 && W.spPos) for (let j = 0; j < 40; j++) { const t0 = T.webA + j * ((T.webB - T.webA) / 40); if (t0 > t) break; sp.push({ t0, pos: W.webV.position.clone().add(M(Math.cos(j * 2.4) * 0.4, Math.sin(j * 2.4) * 0.4, 0.15)), vel: M(0, -0.2, 0.3), dur: 0.5, size: 0.006 * S, color: '#fff6d8', streak: 0.01 }); }
  } else {
    // gold sparks off the web on each strum
    for (const s of T.strums) { if (s > t || t - s > 0.9) continue; const big = s >= T.song;
      for (let j = 0; j < (big ? 26 : 12); j++) { const a = hash(j + s * 13) * 6.283, r = 0.3 + 1.3 * hash(j * 3 + s); sp.push({ t0: s, pos: Ms(Math.cos(a) * r * 0.6, SPC.y + Math.sin(a) * r * 0.6, -0.1), vel: M(Math.cos(a) * 1.4, Math.sin(a) * 1.4 + 0.4, -0.8 - hash(j) * 0.6), dur: 0.55, size: 0.009 * S, color: j % 3 ? '#ffd56a' : '#fff3c4', streak: 0.03 }); } }
    // confetti-like petals at the crane: orange blossoms on the wind
    if (t > T.s4) for (let j = 0; j < 140; j++) { const t0 = T.s4 + (j % 28) * 0.05; dbr.push({ t0, pos: Ms(-3 + 8 * hash(j), 6 + 2 * hash(j + 1), -4 + 6 * hash(j + 2)), vel: M(0.8 + hash(j + 3), -0.3, -0.6 * hash(j + 4)), dur: 4, size: 0.05 * S, sx: 1, sy: 0.12, sz: 0.7, color: ['#ffffff', '#ffe7b0', '#ff9a3a', '#c8102e', '#ffc400'][j % 5], spin: 5, floor: Ms(0, 0.02, 0).y, g: 0.15 * S }); }
  }
  W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = Q.get('dbgset') || s0.set;
  const env = envAt(t, W.set);
  applyEnv(ctx, env); ctx.sky.visible = true; ctx.sky.mesh.visible = true;
  { const su = W.sea.u; su.uT.value = t; su.uSun.value.copy(env.sunDir); su.uSunC.value.copy(env.sunColor); su.uTop.value.copy(env.top); su.uHor.value.copy(env.horizon); su.uFogC.value.copy(env.haze); su.uFog.value.set(1500, 9000); }
  W.V.update(t);
  { const hd = (Q.get('hide') || '').split(','); W.sea.visible = !hd.includes('sea'); W.V.group.visible = !hd.includes('vil'); ctx.sky.mesh.visible = !hd.includes('sky'); if (hd.includes('isle')) W.V.island.visible = false; }
  W.camPos = sh.pos.clone();
  poseSpider(t); poseLeo(t);
  sh = shotAt(W.shots, t);
  W.scene.updateMatrixWorld(true);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number), F = W.set === 's' ? Ms : Mv; sh = { ...sh, pos: F(o[0], o[1], o[2]), look: F(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  if (ctx.thumbMode) sh = { ...sh, ...W.shots.find((s) => s.name === 'song1').f(0.5, T.song + 0.5) };
  W.camPos = sh.pos.clone();
  // the pink / cyan rims (behind the subject), soft
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    const night = W.set === 'v' && t > T.lapse && t < T.l3 ? 0.4 : 1;
    W.rimP.intensity = qn('rimp', 0.55) * night; W.rimC.intensity = qn('rimc', 0.55) * night; W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  // a warm bounce on faces (the low sun's light off the whitewash / the rock), from the camera side
  { const fw = sh.look.clone().sub(sh.pos).normalize(); W.bounce.position.copy(sh.pos).addScaledVector(fw, -1 * S).add(M(0, 1.2, 0)); W.bounce.target.position.copy(sh.look); W.bounce.target.updateMatrixWorld();
    const night = W.set === 'v' && t > T.lapse + 0.5 && t < T.rise ? 0.25 : 1; W.bounce.intensity = qn('bnc', 0.7) * night; }
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  let afx = {};
  if (W.shName === 'drop' && t > T.drop + 0.3 && t < T.drop + 0.7) afx = { focus: 0.45 * (1 - smooth(T.drop + 0.3, T.drop + 0.7, t)), cx: 0.45, cy: 0.4 };
  if (W.set === 's' && t >= T.song) { const a = t - lastStrum(t); if (a < 1 / 60 + 1e-4 && (W.shName === 'song1' || W.shName === 'song3')) afx = { impact: 0.6, cx: 0.5, cy: 0.42 }; else if (W.shName === 'song3') afx = { focus: 0.35, cx: 0.5, cy: 0.45 }; }
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: W.set === 's' ? (W.shName === 'crane' || W.shName === 'wide' ? 40 : 14) : W.shName === 'lapse' || W.shName === 'spain' || W.shName === 'tom' ? 60 : 12 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: ['farm_bacon_hair'] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.3; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '92px', top: '1290px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .yellow { color: #ffd23a; } #cap .orange { color: #ffa23a; } #cap .cyan { color: #5fe8ff; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'nervous', 'grin', 'skeptic', 'sleepy', 'laugh', 'blink']);
  await loadPF(KIT_IDS);
  U.skinGlow = 0.12;
  // ---- the village and the sea; the mountain behind
  W.V = village(scene); await eggs(W.V.group);
  W.sea = seaPlane(scene);
  W.mtn = SP.mountain(scene);
  // the hero house's front where the spider works: a raycast for the wall
  { scene.updateMatrixWorld(true); const rc = new THREE.Raycaster(Mv(WALL.x, WALL.y, 4), v3(0, 0, -1)); const hits = rc.intersectObject(W.V.group, true).filter((h) => h.object.isMesh && h.object.visible);
    W.wallZ = hits.length ? hits[0].point.z / S : 0.0; console.warn('wall z ' + W.wallZ.toFixed(3) + ' (' + (hits[0]?.object.name || '-') + ')'); }
  if (Q.get('probe')) { for (const y of [1.3, 1.7, 2.1, 2.5]) { let r = 'P y' + y + ':'; for (let x = -4; x <= 4.01; x += 0.25) { const rc = new THREE.Raycaster(Mv(x, y, 4), v3(0, 0, -1)); const h = rc.intersectObject(W.V.group, true).filter((q) => q.object.isMesh && q.object.visible)[0]; r += ' ' + x.toFixed(1) + '=' + (h ? (h.point.z / S).toFixed(2) + h.object.name.slice(0, 6) : '-'); } for (let i = 0; i < r.length; i += 360) console.warn(r.slice(i, i + 360)); } }
  // ---- the cast
  const mk = (av, alti, skin) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale: QS }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.leo = mk('farm_bacon_hair', true, '#f2c79a');
  { const c = W.leo; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.leftSide = W.leo.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  W.spider = SP.makeSpider(); scene.add(W.spider.obj);
  W.thread = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6), new THREE.MeshBasicMaterial({ color: '#fff8ea', transparent: true, opacity: 0.8 })); scene.add(W.thread);
  W.oranges = [0, 1, 2].map(() => { const o = SP.orange(); scene.add(o); return o; });
  W.book = SP.phrasebook(); scene.add(W.book);
  W.card = SP.twisterCard(); scene.add(W.card);
  W.flag = SP.spanishFlag(); scene.add(W.flag);
  W.claws = SP.clawMarks(); scene.add(W.claws);
  W.webV = SP.makeWeb(1.05, { radials: 16, turns: 12 }); W.webV.position.copy(Mv(WALL.x + 0.05, WALL.y + 0.02, W.wallZ + 0.03)); scene.add(W.webV);
  W.webS = SP.makeWeb(4.4, { radials: 20, turns: 17 }); W.webS.position.copy(Ms(0, SPC.y, 0)); W.webS.rotation.y = Math.PI; scene.add(W.webS);
  W.flagS = SP.spanishFlag(0.6, 0.4); W.flagS.position.copy(Ms(-1.2, 0, -1.4)); W.flagS.rotation.y = 0.3; W.flagS.scale.setScalar(1.4); scene.add(W.flagS);
  // lights: rims, and a warm bounce from the camera side
  W.rimP = new THREE.DirectionalLight('#ff4fa8', 0); W.rimC = new THREE.DirectionalLight('#3ab8ff', 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  W.bounce = new THREE.DirectionalLight('#ffd2a0', 0); scene.add(W.bounce, W.bounce.target);
  // ---- effects
  W.sparks = TB.sparks(scene, 600); W.dust = TB.dustSprites(scene, 60); W.debris = TB.debris(scene, 200);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  ctx.renderer.compile(scene, camera);
  window.__ep894 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('strums ' + T.strums.map((x) => x.toFixed(2)).join(' '));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, T.song + 0.5, T);
}
