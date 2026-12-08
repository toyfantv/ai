// ep953: remake of From The Ground Up's "How a Haystack Becomes a Secret Hideout" (YouTube lmtVIUVHsBc, 73.55 s, 9:16) on its own
// audio. The user's note: "illustrate the topics": every thing the narration names gets its own acted shot (the raid, the itch in
// the pants / socks / ears, the giant blanket, the painted pipe, the you-shaped hole, the pig poo, the rot and the fire, bone dry,
// the stabbing, the house / barn / pig pen search, the needle), between the original's cut-away build steps.
// Set: engine/hay953.js (one farm; cut-aways along z = 0). Warm amber key, vivid and clear; render --samples 1; pure in t.
//   ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { splashes } from '../engine/castle781.js';
import { puffs } from '../engine/beach873.js';
import { arrows } from '../engine/igloo915.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import * as X from '../engine/unh770.js';
import * as H from '../engine/hay953.js';
import { rs, lookAtP, reach, measure, legs, kneel, sitKnees, side, face, yawTo, lp3 } from '../engine/rig953.js';

const { ST, BX, TN, PEN, R1 } = H;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const QS = 0.95, AV = { you: 'farm_jake', rob: 'farm_noob' };
const CL1 = 64.88, CL2 = 67.03;                 // the two clangs (from the audio)
const IMPACT = [{ t: 38.0, mode: 1, at: () => v3(0, 9, 0) }, { t: CL1, mode: 3, at: () => v3(-5.6, 4.2, 0) }, { t: CL2, mode: 1, at: () => v3(-5.6, 4.2, 0) }];

// ---- light: the warm amber key, a dim cool fill; rain = darker but warm-keyed; dusk = the raid
const EDAY = { ...DAY, ...P({ top: '#2f7fd8', horizon: '#d8e6f0', haze: '#e6e2d4', sunColor: '#ffcb92', hemiSky: '#d4ddf0', hemiGround: '#8a7a50' }),
  sunDir: v3(-0.55, 0.62, 0.62), sunI: qn('sun', 2.7), sunDisc: 0, hemiI: qn('hem', 0.9), amb: 0.08, envI: 0.4, exposure: qn('ex', 1.0), bloom: 0, vig: 0, saturation: qn('sat', 1.1), contrast: qn('con', 1.08), clarity: 0.3, bounce: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const ERAIN = { ...EDAY, ...P({ top: '#5c6b86', horizon: '#c9b79c', haze: '#bcae9a', sunColor: '#ffc488' }), sunI: 1.7, hemiI: 0.75 };
const EDUSK = { ...EDAY, ...P({ top: '#4a5fa8', horizon: '#ff9a4e', haze: '#ffb070', sunColor: '#ff9a4c', hemiSky: '#c0a8c8' }), sunDir: v3(-0.75, 0.42, 0.5), sunI: 2.9, hemiI: 0.6 };
function mixEnv(a, b, k) { const o = {}; for (const key of Object.keys(a)) { const x = a[key], y = b[key] ?? x; o[key] = x && (x.isColor || x.isVector3) ? x.clone().lerp(y, k) : typeof x === 'number' ? lerp(x, y, k) : k < 0.5 ? x : y; } return o; }
function envAt(t, tq) {
  let e = EDAY;
  if (tq >= 34.0 && tq < 39.4) e = mixEnv(ERAIN, EDUSK, smooth(36, 38, t));
  else if (tq >= 43.0 && tq < 44.4) e = mixEnv(EDAY, ERAIN, smooth(43, 43.4, t));
  else if (tq >= 53.55) e = mixEnv(EDAY, EDUSK, 0.45);
  e = { ...e };
  for (const c of [CL1, CL2]) if (tq > c && t < c + 0.4) e.saturation = lerp(0.1, e.saturation, smooth(c + 0.12, c + 0.4, t));
  return e;
}

// ---- acting helpers
const FL = 0.2;                                 // the box's floor
const at = (c, p, yaw = 0) => { rs(c); c.root.visible = true; c.root.position.copy(p); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); };
const A = (c, s, x, y, z, pole) => reach(c, s, side(c, s, x, y, z), pole || v3(0, -1, 0.1));
const rest = (c) => { for (const s of [0, 1]) c.arms[s].rotation.z = 0.12 * c.sx[s]; };
const run = (c, t, cad = 13, amp = 0.8) => { const ph = t * cad; legs(c, ph, amp); const k = Math.sin(ph); c.arms[0].rotation.x = -k * amp; c.arms[1].rotation.x = k * amp; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.9 * amp; };
const walkL = (c, t, cad = 8, amp = 0.5) => legs(c, t * cad, amp);
const k01 = (t, a, b) => clamp((t - a) / (b - a));
const ez = (t, a, b) => easeInOut(k01(t, a, b));
const cut = (cx, cy, d, ly = cy, dx = 0, fov = 50) => ({ pos: v3(cx + dx, cy + 2, d), look: v3(cx, ly, 0), fov });
const cam = (x, y, z, lx, ly, lz, fov = 50) => ({ pos: v3(x, y, z), look: v3(lx, ly, lz), fov });
// a pitchfork held by c: butt and tip in c's own frame (feet origin, +z ahead), hands on the shaft
function fork(c, i, b, t, h = [0.9, 3.0]) { const f = W.forks[i]; f.visible = true; c.root.updateMatrixWorld(true); const B = c.root.localToWorld(b.clone()), Tp = c.root.localToWorld(t.clone()); H.aim(f, B, Tp); const d = Tp.sub(B).normalize(); reach(c, 0, B.clone().addScaledVector(d, h[1]), v3(0, -1, 0.1)); reach(c, 1, B.clone().addScaledVector(d, h[0]), v3(0, -1, 0.1)); }
function forkFree(i, B, dir) { const f = W.forks[i]; f.visible = true; H.aim(f, B, B.clone().add(dir)); }
const sit = (c, x, z, yaw = 0, y = FL) => { at(c, v3(x, y, z), yaw); sitKnees(c); for (const s of [0, 1]) A(c, s, 0.55, 1.05, 1.5, v3(0.3, -1, 0)); };
let ST_ = [], SP = [], SM = [], AR = [], WA = [];  // per-frame effect lists: straw, sparks, puffs, warm arrows

// the farmer launching, scratching etc. is in the shots; the robber's stab against the cut stack
function stabber(c, i, t, tc, reachX = -5.65, y = 4.2) {   // contact at tc: wind-up, lunge, stuck, recoil
  const L = 11, w = ez(t, tc - 0.75, tc - 0.22), l = t < tc - 0.16 ? 0 : easeOut(k01(t, tc - 0.16, tc)), vib = t > tc ? 0.13 * Math.sin((t - tc) * 95) * Math.max(0, 1 - (t - tc) / 0.7) : 0;
  const back = t > tc ? 0.35 * smooth(tc, tc + 0.12, t) : 0, tip = lerp(-11.0 - 0.9 * w, reachX, l) - back, bx = lerp(-16.4 - 0.7 * w, Math.min(-14.2, reachX - 9), l) - back;
  at(c, v3(bx, 0, -1.4), Math.PI / 2); c.torso.rotation.x = 0.12 + 0.28 * l; legs(c, 0, 0.6 * l + 0.25, 0.1); c.root.position.x += vib * 0.6; c.root.rotation.z = vib * 0.5;
  c.root.updateMatrixWorld(true); { const f = W.forks[i], d = v3(1, 0.1, 0).normalize(), T = v3(tip, y + vib * 0.6, 0.35), B = T.clone().addScaledVector(d, -L); f.visible = true; H.aim(f, B, T); for (const [s, o] of [[1, 0.2], [0, 2.3]]) { const x = s ? clamp(B.x + 3.2, bx - 1.0, bx + 1.4) : bx + o; reach(c, s, B.clone().addScaledVector(d, (x - B.x) / d.x), v3(0, -1, 0.1)); } }
  c.head.rotation.z = vib * 1.5; return { tip };
}

// ---------------- the shots ----------------
function shots() {
  const Sx = []; const add = (name, t0, ext, f, o = {}) => { const x = { name, t0: () => t0, t1: () => 0, ext, o }; x.act = (t) => f(clamp((t - t0) / (x.t1() - t0)), t); x.f = (u) => W.camNow || cam(0, 5, 40, 0, 5, 0); Sx.push(x); };
  const you = () => W.you, r = (i) => W.robs[i];

  // 1 "If you hide in a haystack": sprint and dive
  add('dive', 0, true, (u, t) => { const c = you(), jump = 0.62, gone = 1.0; const p0 = v3(-17, 0, 27), p1 = v3(-5.5, 0, 16.5), p2 = v3(-1.5, 3.2, 8.5);
    const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
    if (t < jump) { at(c, lp3(p0, p1, t / jump), yaw); run(c, t, 17, 0.95); face(c, 'scared', t); } else { const k = k01(t, jump, gone); at(c, lp3(p1, p2, k).add(v3(0, Math.sin(k * Math.PI) * 1.6, 0)), yaw); c.root.rotation.x = 0.9 * k; for (const s of [0, 1]) { c.arms[s].rotation.x = -2.8; c.legs[s].rotation.x = 0.4; } face(c, 'scared', t); c.root.visible = k < 1; }
    ST_.push({ t0: 0.9, at: v3(-3, 4, 13), n: 110, sp: 9, up: 13, vz: 3 }); SM.push({ t0: 0.9, pos: v3(-3, 4, 13.5), vel: v3(0, 2, 3), size: 2.6, grow: 2.2, dur: 0.7, color: '#e8cd84' });
    return cam(-12 + u * 2, 5.5, 44 - u * 4, -6.5, 5.6, 8); });
  // 2 "when robbers raid your farm"
  add('raid', 1.3, true, (u, t) => { for (let i = 0; i < 3; i++) { const c = r(i); at(c, v3(17 + i * 5.2 - 0, 0, -14 + u * 17 + (i === 1 ? 4 : 0)), 0); run(c, t + i * 0.13, 13, 0.85); c.torso.rotation.x = 0.18; if (i !== 1) { const k = t * 13; fork(c, i, v3(-1.2, 1.6, -1.6), v3(-0.8, 8.5 + Math.sin(k) * 0.2, 3.6), [2.6, 4.4]); } else { W.sack.visible = true; W.sack.position.copy(c.root.localToWorld(v3(0.9, 4.1, -1.5))); A(c, 0, 0.5, 4.4, 0.4); } face(c, 'angry', t + i); }
    for (let k = 0; k < 10; k++) SM.push({ t0: 1.3 + k * 0.17, pos: v3(17 + (k % 3) * 5.2, 0.4, -16 + k * 1.7), vel: v3(0, 1, -2), size: 1.2, grow: 2, dur: 0.7, color: '#c9ad7c' });
    return cam(22, 3.0, 25 - u * 1.5, 22, 4.6, -6, 52); });
  // 3 "you have a secret hideout"
  add('hideout', 3.0, false, (u, t) => { const c = you(); sit(c, 0, -2.6, 0.05); A(c, 1, 0.12, 2.35, 1.5); face(c, 'smug', t); lookAtP(c, W.cv, 0.6); const b = r(0); at(b, v3(lerp(-30, 26, u), 0, -19), Math.PI / 2); run(b, t, 13, 0.8); return cut(0, 6.4, 33 - u * 8, 5.4); });
  // 4 "But hay is itchy"
  add('itchy', 4.6, false, (u, t) => { const c = you(); at(c, v3(0, 0.1, -2.4), 0.1 * Math.sin(t * 9)); legs(c, 0, 0, 0.18); const q = t * 22; A(c, 0, 0.05, 2.9 + 0.35 * Math.sin(q), 0.85, v3(0.2, -1, 0.6)); A(c, 1, 0.3, 3.7 + 0.35 * Math.sin(q + 1.6), 0.7, v3(0, 1, 0.3)); c.torso.rotation.z = 0.12 * Math.sin(t * 13); W.tuft.all.visible = true; face(c, 'pain', t); ST_.push({ t0: 4.6, at: v3(0, 4, -1), n: 14, sp: 3, up: 5 }, { t0: 5.3, at: v3(0, 4, -1), n: 14, sp: 3, up: 5 }); return cut(0, 3.4, 15.5 - u * 2, 3.2); });
  // 5-7 pants / socks / ears
  add('pants', 6.15, false, (u, t) => { const c = you(); at(c, v3(0, 0.1, -2.2), 0.35); W.tuft.pants.visible = true; const k = Math.sin(t * 17); c.hips.position.x = 0.12 * k; c.torso.rotation.z = 0.1 * k; legs(c, t * 14, 0.22, 0.1); for (const s of [0, 1]) A(c, s, 1.15, 3.4 + 0.4 * Math.sin(t * 20 + s), 0.6); face(c, 'shocked', t); return cam(0.6, 2.9, 10 - u * 1.4, 0, 2.5, -2.2, 46); });
  add('socks', 7.35, false, (u, t) => { const c = you(); at(c, v3(0, 0.1 + 0.4 * Math.abs(Math.sin(t * 11)), -2.2), 0.45); W.tuft.socks.visible = true; c.legs[0].rotation.x = -1.1; c.knee[0].rotation.x = 1.5; A(c, 0, 0.5, 1.3, 1.3); face(c, 'pain', t); return cam(0.8, 1.5, 6.4 - u, 0, 0.9, -2.0, 46); });
  add('ears', 8.05, false, (u, t) => { const c = you(); at(c, v3(0, 0.1, -2.0), 0.12 * Math.sin(t * 8)); W.tuft.ears.visible = true; W.tuft.ears.scale.x = 1 + 0.25 * easeOut(k01(t, 8.35, 8.6)); rest(c); face(c, t < 8.45 ? 'suspicious' : 'shocked', t); c.neck.rotation.z = 0.12 * Math.sin(t * 24) * (t > 8.45 ? 1 : 0); return cam(0, 4.9, 5.4 - u * 0.7, 0, 4.0, -2, 48); });
  // 8 "So you build a wooden box in the middle of the stack / and pile the hay back over it"
  add('build', 9.2, false, (u, t) => { const c = you(); at(c, v3(-8.2, 0, -2), Math.PI / 2); const k = Math.max(0, Math.sin(t * 15)); reach(c, 1, side(c, 1, 0.5, 3 + 2.2 * k, 1.9)); A(c, 0, 0.6, 3.0, 1.8); W.hammer.visible = true; W.hammerIn = { c, k }; face(c, 'focused', t); W.lift = 15 * easeOut(k01(t, 9.25, 9.8)) + 0.4 * Math.sin(t * 3); for (let i = 0; i < 5; i++) SP.push({ t0: 10 + i * 0.42, at: v3(-5.4, 3.4, 0.3), n: 7, speed: 4, up: 4, size: 0.35, ring: false }); return cut(-0.5, 11.5, 50 - u * 2, 11.5); });
  add('pile', 12.0, false, (u, t) => { const c = you(); at(c, v3(1.6, FL, -3), -0.2); const td = 12.95, f = k01(t, 12.35, td); W.lift = t < td ? 15.4 * (1 - f * f) : 0; W.squash = t > td ? 1 - 0.14 * Math.exp(-(t - td) * 9) * Math.cos((t - td) * 22) : 1; face(c, t < td ? 'surprised' : 'happy', t); if (t < td) lookAtP(c, v3(0, 14, 0), 0.8); else lookAtP(c, W.cv, 0.6); rest(c); if (t > td + 0.2) A(c, 1, 0.9, 4.6, 1.2); for (let s = -1; s <= 1; s += 2) { ST_.push({ t0: td, at: v3(s * 11, 1, 0.4), n: 70, sp: 9, up: 10 }); for (let j = 0; j < 4; j++) SM.push({ t0: td + j * 0.02, pos: v3(s * (11 + j), 0.7, 0.6), vel: v3(s * 7, 1.5, 1), size: 2, grow: 2.2, dur: 0.9, color: '#dcc289' }); } ST_.push({ t0: 12.2, at: v3(0, 15, 1), n: 60, sp: 12, up: 4 }); return cut(0, 9, 43 - u * 7, 8.2); });
  // 9 "But hay keeps heat in like a giant blanket"
  add('blanket', 13.8, false, (u, t) => { const c = you(); sit(c, 1.8, -3); face(c, t < 15.6 ? 'happy' : 'nervous', t); lookAtP(c, W.cv, 0.6); 
    for (let i = 0; i < 4; i++) { const a = 0.5 + i * 0.72, d = v3(Math.cos(a), Math.sin(a), 0), o = v3(0, 4, 0.8); AR.push({ pts: [o.clone().addScaledVector(d, 4.2), o.clone().addScaledVector(d, 9.2), o.clone().addScaledVector(v3(Math.cos(a + 0.3), Math.sin(a + 0.3), 0), 5)], t0: 14.0 + i * 0.08, t1: 16.7, count: 2, speed: 5, size: 2 }); }
    return cut(0, 8.5, 43 - u * 3, 8.6); });
  add('quilt', 15.0, true, (u, t) => { const g = W.quilt; g.g.visible = true; g.f.visible = true; W.bareAll = true; g.plane.normal.set(0, 1, 0); g.plane.constant = -lerp(17.5, -0.3, ez(t, 15.0, 15.75)); g.g.scale.set(1 + 0.012 * Math.sin(t * 3), 1 + 0.02 * Math.sin(t * 4), 1); for (let i = 0; i < 12; i++) SM.push({ t0: 15.6 + i * 0.02, pos: v3(-14 + i * 2.6, 0.5, 15.5 - Math.abs(i - 6) * 0.9), vel: v3((i - 6) * 0.8, 1.5, 2), size: 1.7, grow: 2, dur: 0.8, color: '#dcc289' }); return cam(0, 8, 53 - u * 4, 0, 8.6, 0); });
  // 10 "and your box gets hot and stuffy"
  add('hot', 16.6, false, (u, t) => { const c = you(); sit(c, 0.9, -3.2, 0.1); W.heat = 0.35 + 0.65 * u; c.torso.rotation.x = 0.3 + 0.06 * Math.sin(t * 9); A(c, 1, 0.75, 3.0 + 0.5 * Math.sin(t * 21), 1.6); face(c, u < 0.5 ? 'nervous' : 'pain', t); W.thermo.visible = true; W.thermo.position.set(-3.1, 1.2, -2.2); W.thermo.lvl = 0.25 + 0.75 * ez(t, 16.8, 18.2); for (let i = 0; i < 16; i++) SM.push({ t0: 16.5 + i * 0.14, pos: v3(0.9 + (R1(i) - 0.5) * 1.6, 3.9, -2.2), vel: v3((R1(i + 1) - 0.5) * 2, -1.8, 0.5), size: 0.42, grow: 1, dur: 0.8, color: '#8fd4ff' }); for (let i = 0; i < 6; i++) AR.push({ pts: [v3(-4 + i * 1.6, 1, -6), v3(-3.6 + i * 1.6, 4, -6), v3(-4 + i * 1.6, 7.4, -6)], t0: 16.7, t1: 18.7, count: 1, speed: 3, size: 1 }); return cut(-0.6, 3.6, 18.5 - u * 2, 3.7); });
  // 11 "So a pipe pokes out of the top to let the hot air out"
  add('pipe', 18.7, false, (u, t) => { const c = you(); at(c, v3(1.0, FL, -2.6), 0.2); W.heat = 0.8 * (1 - ez(t, 20.4, 21.5)); for (const s of [0, 1]) { if (t < 20.2) A(c, s, 0.35, lerp(4.6, 6.4, ez(t, 19.1, 19.9)), 1.0, v3(0.5, 0, 0)); else A(c, s, 0.9, 2.6, 0.4); } lookAtP(c, t < 20.4 ? v3(2, 12, 0) : W.cv, 0.8); face(c, t < 20.4 ? 'focused' : 'happy', t); ST_.push({ t0: 19.62, at: v3(2, 15, 0.4), n: 60, sp: 6, up: 14 }); AR.push({ pts: [v3(-2.5, 3, 0.8), v3(1, 6.6, 0.8), v3(2, 8.5, 0.8), v3(2, 19, 0.8), v3(2.6, 25, 0.8)], t0: 20.3, t1: 21.8, count: 6, speed: 12, size: 1.8 }); for (let i = 0; i < 10; i++) SM.push({ t0: 20.4 + i * 0.13, pos: v3(2, 19, 0), vel: v3((R1(i) - 0.5) * 2, 6, 0), size: 1.4, grow: 2.4, dur: 0.9, color: '#ffe3c0' }); return cut(0.5, 11, 46 - u * 2, 10.6); });
  // 12 "painted yellow"
  add('paint', 21.8, true, (u, t) => { const c = you(); at(c, v3(-0.75, H.topY(0.9) - 0.35, 0.6), 1.35); W.paint = lerp(19.1, 14.5, k01(t, 21.85, 22.5)); const br = v3(1.45, W.paint, 0.35); reach(c, 1, v3(0.35, W.paint - 0.35, 0.75)); A(c, 0, 0.9, 2.5, 0.6); W.brush.visible = W.bucket.visible = true; H.aim(W.brush, W.handOf(c, 1), br); W.bucket.position.copy(W.handOf(c, 0)).add(v3(0, -1.5, 0)); face(c, 'happy', t); lookAtP(c, br, 0.7); return cam(1.5, 19.2, 19 - u, 0.6, 17.9, 0, 46); });
  // 13 "because nobody notices one more straw in a haystack"
  add('straw', 22.6, true, (u, t) => { const c = r(0); const turn = ez(t, 24.35, 24.7); at(c, v3(-2.6, 0, 18.5), lerp(Math.PI - 0.5, 0.25, turn)); if (t < 24.4) { const sw = Math.sin((t - 22.6) * 3); A(c, 1, -0.1, 4.7, 1.8); W.glass.visible = true; W.glass.position.copy(W.handOf(c, 1)).add(v3(0, 0.5, 0)); W.glass.quaternion.copy(W.cam.quaternion); lookAtP(c, v3(6 * sw, 14, 0), 0.9); } else for (const s of [0, 1]) A(c, s, 1.5, 3.9 + 0.25 * Math.sin(k01(t, 24.6, 25) * Math.PI), 0.9); face(c, t < 24.4 ? 'suspicious' : 'neutral', t); W.tall.visible = true; return cam(0 - u * 1.5, 6.5, 43 - u * 5, -0.8, 8.6, 0); });
  // 14 "But every time you climb in" / "you leave a hole in the side"
  add('climb', 25.75, true, (u, t) => { const c = you(), tg = 27.0; const k = k01(t, 25.75, tg); at(c, lp3(v3(10, 0, 31), v3(4, 0.2, 11), k), Math.atan2(-6, -20)); run(c, t, 15, 0.85); face(c, 'focused', t); c.root.visible = k < 1; W.hole.visible = t > tg - 0.12; ST_.push({ t0: tg - 0.12, at: v3(4, 4, 12.5), n: 110, sp: 8, up: 10, vz: 5 }); return cam(7, 5.2, 41 - u * 3, 4, 5.6, 8); });
  add('hole', 27.35, true, (u, t) => { W.hole.visible = true; const k = easeOut(k01(t, 27.6, 28.1)); for (const i of [0, 1]) { const c = r(i), sg = i ? 1 : -1; at(c, v3(4 + sg * lerp(10, 5.0, k), 0, 15.6), i ? -2.2 : 2.2); if (t < 28.1) run(c, t, 12, 0.6); else { A(c, i ? 1 : 0, 0.2, 4.0, 2.4); c.torso.rotation.x = 0.12; } face(c, 'grin', t); lookAtP(c, t > 28.55 ? W.cv : v3(4, 4, 11), 0.8); } return cam(4, 5, 43 - u * 4, 4, 5.4, 12, 48); });
  // 15 "So you dig a tunnel to the box from the pig pen"
  add('tunnel', 29.0, false, (u, t) => { const c = you(), fr = lerp(TN.a0 + 1, TN.b1 + 0.1, ez(t, 29.25, 31.3)); W.fr = fr; const k = Math.sin(t * 15); if (fr < TN.a1) { at(c, v3(TN.a0 + 2.2, TN.floor, -2.6), Math.PI / 2); } else at(c, v3(Math.min(fr - 2.6, -2.4), TN.floor, -2.6), Math.PI / 2); c.torso.rotation.x = 0.3; walkL(c, t, 11, 0.35); A(c, 1, 0.3, 2.4 + 0.6 * k, 1.5); A(c, 0, 0.3, 2.0 + 0.5 * k, 2.4); W.shovel.visible = true; H.aim(W.shovel, W.handOf(c, 0).add(v3(1.6, -0.8 + 0.4 * k, 0.2)), W.handOf(c, 1)); face(c, 'focused', t); for (let i = 0; i < 16; i++) { const t0 = 29.2 + i * 0.13, x = lerp(TN.a0 + 1, TN.b1, ez(t0, 29.25, 31.3)); DIRT.push({ t0, at: v3(x, -8, -1), n: 10, speed: 5, up: 5, size: 1, ring: false }); } const mx = lerp(-22, -8, ez(t, 29.2, 31.4)); return cut(mx, 2, 52 - u * 2, 0.5); });
  // 16 "because nobody searches through pig poo"
  add('poo', 31.65, true, (u, t) => { const c = r(0); const g = ez(t, 32.5, 32.9); at(c, v3(-29.8, 0, -19.4), lerp(0.1, 0.5, g)); c.torso.rotation.x = lerp(0.35, -0.2, g); if (t < 32.5) { A(c, 0, 0.6, 3.2, 1.6); A(c, 1, 0.6, 3.2, 1.6); } else { A(c, 1, -0.05, 4.35, 1.05); A(c, 0, 0.9, 4.2 + 0.4 * Math.sin(t * 18), 1.3); } face(c, t < 32.5 ? 'suspicious' : 'pain', t); const y = you(), up = easeOut(k01(t, 33.1, 33.4)); W.lidUp = up; at(y, v3(-25.7, lerp(-6.2, -2.3, up), -3.0), -0.1); y.root.visible = up > 0; rest(y); face(y, 'grin', t); lookAtP(y, W.cv, 0.8); W.pooHat.visible = true; W.pooHat.position.set(-25.7, 0.1, -3.0); if (up > 0) { y.root.updateMatrixWorld(true); const n = y.neck.getWorldPosition(v3()); W.pooHat.position.set(n.x, Math.max(0.1, n.y + 1.22), n.z); } W.stink = true; return cam(-27.2, 6.2, 17 - u * 3, -27.4, 3.4, -8, 52); });
  // 17 "But wet hay rots"
  add('wet', 34.0, false, (u, t) => { const c = you(); at(c, v3(2, FL, -3), -0.1); face(c, 'sad', t); rest(c); lookAtP(c, v3(0, 14, 3), 0.7); W.rain = 1; W.cloudY = 24.5; W.rot = ez(t, 34.2, 35.5); W.mush = easeOut(k01(t, 34.7, 35.3)); return cut(0, 12, 47 - u * 2, 11.4); });
  // 18 "and rotting hay gets so hot"
  add('rotting', 35.45, false, (u, t) => { const c = you(); at(c, v3(1.4, FL, -2.8), 0.1); W.rot = 1; W.mush = 1; W.heat = 0.5 + 0.5 * u; W.burn = 0.9 * u; face(c, u < 0.4 ? 'nervous' : 'scared', t); for (const s of [0, 1]) A(c, s, 0.5, 4.0 + 0.3 * Math.sin(t * 16 + s * 2), 1.1); W.thermo.visible = true; W.thermo.position.set(4.1, 1.2, -2.2); W.thermo.lvl = 0.5 + 0.55 * u; for (let i = 0; i < 22; i++) SM.push({ t0: 35.3 + i * 0.1, pos: v3((R1(i) - 0.5) * 20, 8 + R1(i + 3) * 5, 0.8), vel: v3(0, 4, 0), size: 0.9, grow: 2.4, dur: 1, color: '#fff4e0' }); return cut(0, 6.5, 32 - u * 8, 6.2); });
  // 19 "it can catch fire all by itself"
  add('fire', 37.3, false, (u, t) => { const c = you(); W.rot = 1; W.burn = 1; W.heat = 1; W.fire = ez(t, 37.5, 38.1); if (t < 38.55) { at(c, v3(1.4 + 1.2 * Math.sin(t * 8), FL, -2.2), Math.sin(t * 8) > 0 ? 0.5 : -0.5); run(c, t, 16, 0.7); for (const s of [0, 1]) A(c, s, 0.7, 6.0 + 0.4 * Math.sin(t * 20 + s), 0.3); face(c, 'terrified', t); } else { const a = t - 38.55; at(c, v3(0.5 + a * 4, FL + 34 * a, 1.6), a * 5); c.root.rotation.z = -0.2; for (const s of [0, 1]) { c.arms[s].rotation.x = -3; c.legs[s].rotation.x = 0.3 * Math.sin(t * 30 + s * 3); } face(c, 'terrified', t); for (let i = 0; i < 18; i++) { const b = i * 0.05; SM.push({ t0: 38.55 + b, pos: v3(0.5 + b * 4, 0.5 + 34 * b, 1.6), vel: v3(0, -2, 0), size: 1.7, grow: 2.2, dur: 0.8, color: i % 2 ? '#4a4038' : '#ff8a2a' }); } } for (let i = 0; i < 26; i++) SM.push({ t0: 37.6 + i * 0.07, pos: v3((R1(i) - 0.5) * 16, 15 + R1(i + 2) * 2, -2), vel: v3((R1(i + 5) - 0.5) * 3, 9, 0), size: 3, grow: 2.4, dur: 1.2, color: '#3c3430' }); return cut(0, 12, 49 - u * 2, 11.5); });
  // 20 "So you only stack bone dry hay": the skeleton sunbathes against it
  add('dry', 39.4, true, (u, t) => { const c = you(); const k = ((t - 39.4) * 1.15) % 1, sw = Math.sin(k * Math.PI); at(c, v3(-2.4, 0, 20.5), 2.5); c.torso.rotation.x = 0.25 - 0.4 * sw; fork(c, 0, v3(-0.7, 2.2 + 1.2 * sw, 0.2), v3(0.3, 2.0 + 7 * sw, 7.5 - 2.6 * sw), [0.4, 2.4]); face(c, 'happy', t); W.skel.visible = true; W.bone = ez(t, 40.5, 40.8); for (let i = 0; i < 4; i++) { const t0 = 39.75 + i / 1.15; ST_.push({ t0, at: v3(-1, 8, 14), n: 40, sp: 4, up: 7, vz: -4 }); } return cam(0.9, 5.2, 46 - u * 3, 0.9, 5.6, 12, 48); });
  // 21 "and pull a tarp over the top to keep the rain off"
  add('tarp', 41.9, true, (u, t) => { const c = you(), sw = lerp(-15, 15, ez(t, 42.0, 42.85)); at(c, v3(sw * 0.42, 0, 18.5), Math.PI / 2 - 0.2); run(c, t, 14, 0.7); for (const s of [0, 1]) A(c, s, 0.9, 3.0, -1.1, v3(0, -1, -0.4)); c.torso.rotation.x = 0.25; face(c, 'focused', t); return cam(0, 7, 50 - u * 2, 0, 8, 0); });
  add('rain', 43.05, false, (u, t) => { const c = you(); at(c, v3(1.8, FL, -2.8), 0); face(c, t < 43.2 ? 'focused' : 'smug', t); lookAtP(c, t < 43.2 ? v3(0, 12, 0) : W.cv, 0.7); rest(c); if (t > 43.3) for (const s of [0, 1]) A(c, s, 0.1, 5.2, -0.8, v3(1, 0.4, 0)); const b = W.youB; void b; W.rain = t > 43.15 ? 1 : 0; W.rainCov = true; W.cloudY = lerp(40, 25, easeOut(k01(t, 42.8, 43.3))); if (t > 43.15) for (let i = 0; i < 30; i++) { const t0 = 43.2 + i * 0.045, x = (R1(i) - 0.5) * 22; WA.push({ t0, at: v3(x, H.topY(x) + 0.6, 0.5), n: 6, speed: 3, up: 5, size: 0.8, ring: false }); } return cut(0, 12, 47 - u * 2, 11.2); });
  // 22 "But robbers stab every haystack"
  add('stabAll', 44.4, true, (u, t) => { for (let i = 0; i < 3; i++) { const c = r(i), k = ((t * 1.9 + i * 0.33) % 1), st = k < 0.35 ? easeOut(k / 0.35) : 1 - easeInOut((k - 0.35) / 0.65); const x = 83 + i * 8.4, z = i === 1 ? -3 : 4; at(c, v3(x - 8.2 + 1.1 * st, 0, z + 5.4 - 0.7 * st), Math.atan2(8.2, -5.4)); c.torso.rotation.x = 0.1 + 0.25 * st; legs(c, 0, 0.45 * st, 0.06); fork(c, i, v3(-0.5, 3.1, -4.4 + 1.4 * st), v3(0.1, 2.9, 6.6 + 1.4 * st), [3.4, 5.6]); face(c, 'angry', t + i); ST_.push({ t0: 44.45 + i * 0.17, at: v3(x - 2, 3, z + 1), n: 22, sp: 5, up: 6 }, { t0: 45.0 + i * 0.17, at: v3(x - 2, 3, z + 1), n: 22, sp: 5, up: 6 }, { t0: 45.6 + i * 0.17, at: v3(x - 2, 3, z + 1), n: 22, sp: 5, up: 6 }); } return cam(83.6 - u * 1, 7.5, 50 - u * 2, 84.2, 4.6, 4, 50); }, { yard: true });
  // 23 "with a pitchfork"
  add('fork', 46.4, true, (u, t) => { const c = r(0); at(c, v3(17, 0, 10), 0.15); fork(c, 0, v3(1.5, -3.6, 1.3), v3(1.65, 7.4, 1.3), [5.6, 6.8]); c.torso.rotation.x = 0.1; face(c, 'grin', t); lookAtP(c, W.cv, 0.7); const gl = Math.sin(k01(t, 46.6, 47.1) * Math.PI); W.glint.visible = gl > 0.01; W.glint.scale.setScalar(2.2 * gl + 0.001); W.glint.position.copy(W.forks[0].localToWorld(v3(0.75, 10.9, 0))); W.glint.material.rotation = t * 2; return cam(18.4, 4.9, 20.5 - u * 1.6, 17.7, 4.9, 10, 48); });
  // 24 "to check nobody's hiding inside": the tines come through the wood by your face
  add('poke', 47.3, false, (u, t) => { const tc = 47.95; const res = stabber(r(0), 0, t, tc, -2.7, 4.3); void res; face(r(0), 'angry', t); const c = you(); at(c, v3(lerp(-0.2, 0.9, easeOut(k01(t, tc, tc + 0.12))), FL, -1.4), -0.7); c.torso.rotation.x = t > tc ? -0.15 : 0; for (const s of [0, 1]) { if (t > tc) A(c, s, 0.9, 4.2, 0.9); else A(c, s, 0.6, 2.8, 0.6); } face(c, t < tc ? 'nervous' : 'terrified', t); lookAtP(c, v3(-4, 4.4, 0), 0.9); SP.push({ t0: tc, at: v3(-5.1, 4.3, 0.5), n: 24, speed: 6, up: 5, size: 0.5, ring: false }); ST_.push({ t0: tc, at: v3(-12, 4.3, 0.8), n: 40, sp: 5, up: 6 }); return cut(-3.2, 5, 25 - u * 4, 4.2); }, { tines: true });
  // 25 "So you line the box with old metal roofing"
  add('metal', 49.2, false, (u, t) => { const c = you(); at(c, v3(1.6, FL, -2.6), 0); const sl = [49.75, 50.1, 50.45, 50.85]; W.mt = sl.map((s) => k01(t, s - 0.25, s)); let k = 0; for (const s of sl) if (t > s) k = Math.max(k, Math.exp(-(t - s) * 8)); for (const s of [0, 1]) A(c, s, 0.7, 3.0 + 1.6 * k, 1.5); face(c, t < 50.9 ? 'focused' : 'smug', t); lookAtP(c, W.cv, 0.6); sl.forEach((s, i) => { const p = [v3(0, 4, -6.6), v3(-5, 4, 0.2), v3(5, 4, 0.2), v3(0, 7.6, 0.2)][i]; SP.push({ t0: s, at: p, n: 30, speed: 7, up: 8, size: 0.5, ring: false }); }); return cut(0, 4.9, 24 - u * 2, 4.2); });
  // 26 "and the pitchfork can't get through"
  add('cant', 51.75, false, (u, t) => { const tc = 52.5; stabber(r(0), 0, t, tc); face(r(0), t < tc ? 'angry' : 'shocked', t); const c = you(); at(c, v3(1.2, FL, -2.4), -0.25); if (t > tc) { A(c, 0, 1.0, 2.2, 0.1, v3(0, 0, -1)); A(c, 1, 1.0, 2.2, 0.1, v3(0, 0, -1)); } else rest(c); face(c, 'smug', t); lookAtP(c, t > tc + 0.2 ? W.cv : v3(-8, 4, 0), 0.8); SP.push({ t0: tc, at: v3(-5.8, 4.2, 0.6), n: 70, speed: 10, up: 9, size: 0.6, ring: false }); ST_.push({ t0: tc, at: v3(-12, 4.2, 0.8), n: 30, sp: 5, up: 6 }); return cut(-7.5, 6.2, 43 - u * 4, 5.6); });
  // 27 "Then the robbers come"
  add('come', 53.55, true, (u, t) => { for (let i = 0; i < 3; i++) { const c = r(i); at(c, v3(22 + (i - 1) * 5.4, 0, -5 + u * 5 + (i === 1 ? 3 : 0)), 0); walkL(c, t + i * 0.2, 7, 0.55); if (i === 1) fork(c, 1, v3(-1.3, 0.2, 0.6), v3(-1.3, 11, 0.4), [2.2, 3.8]); else { const s = i ? 0 : 1; A(c, s, 0.8, 3.4, 1.0); c.arms[1 - s].rotation.x = 0.4 * Math.sin((t + i * 0.2) * 7); } face(c, i === 1 ? 'grin' : 'angry', t + i); } W.sack.visible = true; W.sack.position.copy(r(2).root.localToWorld(v3(0.9, 4.1, -1.5))); for (let k = 0; k < 9; k++) SM.push({ t0: 53.5 + k * 0.2, pos: v3(17 + R1(k) * 11, 0.3, -4 + k * 0.5), vel: v3(0, 1, 1), size: 1.3, grow: 2, dur: 0.9, color: '#d0a878' }); return cam(22, 1.8, 18.5 - u * 1, 22, 4.6, -4, 54); });
  // 28 "They search the house" / 29 "and the barn"
  add('house', 55.15, true, (u, t) => { const hp = W.spot.house; const c = r(0); at(c, v3(hp.x, 0, hp.z), 0.3 + 0.8 * Math.sin(t * 7)); for (const s of [0, 1]) A(c, s, 0.9, 4.6 + 0.9 * Math.sin(t * 11 + s * 3), 1.2); face(c, 'angry', t); const b = r(1); at(b, v3(hp.x + 5.2, 0, hp.z + 0.8), -0.6); b.torso.rotation.x = 0.6; A(b, 0, 0.4, 1.6, 1.6); A(b, 1, 0.4, 1.4 + 0.6 * Math.sin(t * 13), 1.7); face(b, 'focused', t); W.junk.forEach((j, i) => { j.visible = true; const t0 = 55.0 + i * 0.16, a = t - t0; if (a < 0) { j.visible = false; return; } const x = hp.x - 1 + (R1(i) - 0.3) * 14 * a, y = 4 + 11 * a - 12 * a * a, z = hp.z - 3 + (2 + 4 * R1(i + 2)) * a; j.position.set(x, Math.max(y, 0.4), z); j.rotation.set(a * 5 + i, a * 4, i); if (y < 0.4) { j.visible = false; } }); return cam(hp.x + 3, 5, hp.z + 14.6 - u, hp.x + 2.4, 5.2, hp.z, 64); });
  add('barn', 56.3, true, (u, t) => { const hp = W.spot.barn; const c = r(2); at(c, v3(hp.x, 0, hp.z), Math.PI - 0.6); c.torso.rotation.x = 0.4; for (const s of [0, 1]) A(c, s, 0.5, 2.4 + 1.6 * Math.abs(Math.sin(t * 12 + s)), 1.7); face(c, 'angry', t); lookAtP(c, W.cow.g.position.clone().add(v3(0, 4, 0)), 0.8); W.cow.g.visible = true; for (let i = 0; i < 8; i++) ST_.push({ t0: 56.2 + i * 0.1, at: v3(hp.x - 1, 2, hp.z - 2), n: 30, sp: 8, up: 14, vz: 4 }); return cam(hp.x + 2, 5.5, hp.z + 27 - u * 2, hp.x + 2.0, 6.4, hp.z - 3, 50); });
  // 30 "and walk around the pig pen holding their noses"
  add('noses', 57.0, true, (u, t) => { for (let i = 0; i < 3; i++) { const c = r(i); at(c, v3(-34 + i * 4.6 + u * 5.5, 0, 4.2), Math.PI / 2 - 0.35); walkL(c, t + i * 0.17, 7.5, 0.5); A(c, 0, -0.02, 4.3, 1.15); A(c, 1, 0.9, 4.1 + 0.6 * Math.sin(t * 14 + i), 1.1); c.neck.rotation.x = -0.15; face(c, 'pain', t + i); lookAtP(c, W.cv, 0.35); } W.stink = true; return cam(-28.6 + u * 5.5, 6.0, 32 - u * 2, -29.2 + u * 5.5, 4.6, 0, 50); });
  // 31 "One of them walks up to your haystack"
  add('walkup', 59.55, true, (u, t) => { const c = r(0); const p = lp3(v3(-30, 0, 16), v3(-17.5, 0, 12), u); at(c, p, Math.atan2(12.5, -4)); walkL(c, t, 8, 0.55); fork(c, 0, v3(-1.2, 1.2, -1.4), v3(-0.9, 9.4, 4.6), [2.4, 4.2]); face(c, 'suspicious', t); return cam(p.x - 4, 5.6, 37 - u * 3, p.x + 3.6, 5.8, 10, 50); });
  // 32 "and does what everybody does"
  add('does', 61.35, false, (u, t) => { const c = r(0); at(c, v3(-16.9, 0, -1.4), Math.PI / 2); const up = ez(t, 61.5, 62.3); fork(c, 0, v3(-1.5, lerp(0.2, 2.2, up), lerp(0.8, -0.6, up)), v3(-1.5, lerp(11, 9.6, up), lerp(1.2, 4.6, up)), [1.2, 3.0]); face(c, 'angry', t); const y = you(); sit(y, 0.6, -2.6, -0.2); face(y, t < 62.2 ? 'nervous' : 'scared', t); lookAtP(y, v3(-10, 5, 0), 0.8); for (let i = 0; i < 12; i++) SM.push({ t0: 61.4 + i * 0.15, pos: v3(0.6 + (R1(i) - 0.5) * 1.4, 4, -1.6), vel: v3(0, -2, 0.5), size: 0.4, grow: 1, dur: 0.7, color: '#8fd4ff' }); return cut(-8, 6.5, 43 - u * 1.5, 6); });
  // 33-34 the stabs: CLANG, CLANG
  const clang = (tc, cx, d0) => (u, t) => { stabber(r(0), 0, t, tc); face(r(0), t < tc ? 'angry' : 'shocked', t, 0.3); const y = you(); sit(y, 0.6, -2.6, -0.2); const sh = t > tc ? 0.1 * Math.sin((t - tc) * 80) * Math.max(0, 1 - (t - tc) / 0.6) : 0; y.root.position.x += sh; if (t > tc - 0.3) for (const s of [0, 1]) A(y, s, 1.1, 1.9, 0.5, v3(0.6, 0, 0)); face(y, t < tc ? 'scared' : 'terrified', t); SP.push({ t0: tc, at: v3(-5.8, 4.2, 0.6), n: 110, speed: 13, up: 12, size: 0.4, ring: false }); ST_.push({ t0: tc, at: v3(-12, 4.2, 0.8), n: 50, sp: 6, up: 8 }); if (t < tc - 0.42) return cut(-15.2, 5.2, 27 - u * 2, 5); if (t > tc + 0.42) return cut(-2.4, 4.6, 23 - u * 2, 4.4); return cut(cx, 5.8, d0 - u * 1.5, 5.6); };
  add('stab1', 63.05, false, clang(CL1, -7.9, 41)); add('stab2', 65.75, false, clang(CL2, -7.7, 39));
  // 35 "He scratches his head" / 36 "drops the pitchfork" / 37 "and runs off to tell the others"
  add('scratch', 68.02, true, (u, t) => { const c = r(0); at(c, v3(-19, 0, 9), 0.5); fork(c, 0, v3(1.6, 0.1, 0.6), v3(1.75, 11, 0.6), [2.5, 3.4]); reach(c, 1, side(c, 1, 0.55, 5.6 + 0.12 * Math.sin(t * 17), 0.15 + 0.25 * Math.sin(t * 17)), v3(0, 0.3, -1)); c.neck.rotation.z = 0.2; face(c, 'skeptic', t); return cam(-17, 5.0, 21 - u * 1.6, -18.6, 4.6, 9, 48); });
  add('drop', 69.28, true, (u, t) => { const c = r(0); at(c, v3(-19, 0, 9), 0.5); const a = k01(t, 69.45, 69.95), th = (Math.PI / 2 - 0.02) * a * a; forkFree(0, v3(-17.2, 0.2, 9.6), v3(0.3 * Math.sin(th), Math.cos(th), 0.95 * Math.sin(th))); for (const s of [0, 1]) A(c, s, 1.0, 4.2, 0.9); face(c, t < 69.6 ? 'skeptic' : 'surprised', t); SM.push({ t0: 69.95, pos: v3(-14, 0.4, 19), vel: v3(0, 2, 1), size: 0.4, grow: 2, dur: 0.5, color: '#e8d8b0' }); return cam(-15.5, 4.2, 29 - u, -15.6, 4.6, 8, 48); });
  add('runoff', 70.38, true, (u, t) => { const c = r(0); { const p = lp3(v3(-19, 0, 9), v3(14, 0, 20), u); p.y = 1.5 * Math.sin(Math.PI * k01(p.x, -19.4, -13.6)); at(c, p, Math.atan2(33, 11)); } run(c, t, 16, 1); face(c, 'happy', t); forkFree(0, v3(-17.2, 0.2, 9.6), v3(0.3, 0.02, 0.95)); for (let k = 0; k < 10; k++) SM.push({ t0: 70.4 + k * 0.14, pos: v3(-19 + k * 3.2, 0.4, 9 + k * 1.1), vel: v3(-2, 1, 0), size: 1.5, grow: 2, dur: 0.7, color: '#cdb184' }); const x = lerp(-17, 12, u); return cam(x - 1, 5.2, 43, x + 0.5, 5.4, 12, 48); });
  // 38 "he's finally found the needle"
  add('needle', 71.75, true, (u, t) => { const ps = [[22, 14, 0.1], [17.8, 12, 0.75], [26.2, 12, -0.75]]; ps.forEach(([x, z, yw], i) => { const c = r(i); at(c, v3(x, i === 0 ? 0.35 * Math.abs(Math.sin(t * 9)) : 0, z), yw); if (i === 0) for (const s of [0, 1]) A(c, s, 2.0, 5.6, 0.5); else { for (const s of [0, 1]) A(c, s, 1.1, t > 72.9 ? 4.0 : 3.0, 1.1); lookAtP(c, v3(22, t > 72.5 ? 12 : 5, 13), 0.8); } face(c, i === 0 ? 'happy' : t > 72.9 ? 'surprised' : 'skeptic', t + i); }); const k = easeOut(k01(t, 72.1, 72.4)); W.think.visible = k > 0.01; W.think.scale.setScalar(k * (1 + 0.04 * Math.sin(t * 5)) + 0.001); W.think.position.set(22, 12.4, 12); W.needle.rotation.z = -0.75 + 0.12 * Math.sin(t * 4); const gl = Math.sin(k01(t, 73.05, 73.5) * Math.PI); W.glint.visible = gl > 0.01; W.glint.scale.setScalar(4 * gl + 0.001); W.glint.position.set(24.2, 14.4, 15.5); W.glint.material.rotation = t * 2; return cam(22, 5.4, 40 - u * 3, 22, 8.3, 12, 50); });
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur; return Sx;
}
let DIRT = [];

function resetFrame() {
  for (const c of [W.you, ...W.robs]) c.root.visible = false;
  for (const o of [...W.forks, W.sack, W.hammer, W.shovel, W.brush, W.bucket, W.glass, W.thermo, W.hole, W.tall, W.skel, W.pooHat, W.think, W.glint, W.tuft.all, W.tuft.pants, W.tuft.socks, W.tuft.ears, W.quilt.g, ...W.junk]) o.visible = false;
  Object.assign(W, { lift: 0, squash: 1, heat: 0, paint: null, fr: null, lidUp: 0, rot: 0, burn: 0, fire: 0, rain: 0, rainCov: false, cloudY: 0, mush: 0, stink: false, mt: null, hammerIn: null, bareAll: false });
  W.tuft.ears.scale.x = 1; ST_ = []; SP = []; SM = []; AR = []; WA = []; DIRT = [];
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  const sh0 = W.shots.reduce((a, x) => (t >= x.t0() - 1e-6 ? x : a), W.shots[0]), ext = sh0.ext;
  resetFrame();
  // two passes: the acting needs the camera (looks), the camera comes from the act
  W.camNow = sh0.act(t); W.cv.copy(W.camNow.pos); W.cam.position.copy(W.camNow.pos); W.cam.lookAt(W.camNow.look); W.cam.updateMatrixWorld();
  const fxs = [ST_, SP, SM, AR, WA, DIRT]; fxs.forEach((l) => { l.length = 0; }); W.camNow = sh0.act(t);
  // ---- the set's state
  const tun = tq >= 29.0;
  W.w.front.visible = ext; W.w.cut.visible = !ext || sh0.name === 'poo'; W.w.ffence.visible = ext && ['noses', 'walkup', 'straw', 'climb'].includes(sh0.name); W.w.face0.visible = W.w.surf0.visible = !tun; W.w.face1.visible = W.w.surf1.visible = W.w.trench.visible = W.w.timber.visible = tun;
  W.w.plug.visible = W.fr != null; if (W.fr != null) { W.w.plugP.constant = -W.fr; W.w.tim.forEach((o) => { o.visible = o.userData.x < W.fr - 0.5; }); } else W.w.tim.forEach((o) => { o.visible = true; });
  W.w.lid.visible = sh0.name !== 'tunnel'; W.w.lid.position.y = 0; W.w.lid.rotation.z = 0; W.w.lid.rotation.x = 0; if (sh0.name === 'poo') { W.w.lid.visible = W.lidUp <= 0; }
  W.stack.set(tq < 9.2 ? 'cave' : 'box', ext); W.stack.g.position.y = W.lift; W.stack.g.scale.set(1, W.squash, 1); W.stack.heat(W.rot, W.burn); W.tarp.plane.normal.set(-1, 0, 0); W.tarp.plane.constant = lerp(-15, 15, ez(t, 42.0, 42.85)); W.stack.bare(tq >= 42.9, W.bareAll ? W.quilt.plane : tq >= 41.95 && tq < 42.9 ? W.tarp.plane : null, W.bareAll ? W.quilt.plane : null);
  W.box.g.visible = tq >= 9.2 && !ext; W.box.build(clamp((tq - 9.6) / 2.2) * 1.15); W.box.trap(tun); W.box.line(W.mt || (tq >= 51.7 ? [1, 1, 1, 1] : [0, 0, 0, 0]));
  // the pipe
  { const up = tq < 19.1 ? 0 : easeOut(k01(t, 19.2, 19.95)); W.pipe.visible = W.pipeY.visible = up > 0; const y0 = lerp(-2.5, 8.1, up); W.pipe.position.y = W.pipeY.position.y = y0; W.pipeP.constant = W.paint != null ? -W.paint : tq >= 21.8 ? 10 : -1e6; }
  W.rim.visible = W.pipe.visible; W.rim.position.y = W.pipe.position.y + 10.95; W.rim.material.color.set(tq >= 21.8 ? '#f2c43a' : '#4c5158');
  // the tarp
  { const on = tq >= 41.95; W.tarp.g.visible = on; W.tarp.f.visible = ext; W.tarp.plane.normal.set(-1, 0, 0); W.tarp.plane.constant = lerp(-15, 15, ez(t, 42.0, 42.85)); }
  W.yard.visible = !!sh0.o.yard;
  W.smalls.visible = !sh0.o.yard;
  W.forks.forEach((f) => f.scale.setScalar(1)); if (sh0.o.forkScale) W.forks[0].scale.setScalar(sh0.o.forkScale);
  if (W.hammerIn) { const c = W.hammerIn.c, h = W.handOf(c, 1); H.aim(W.hammer, h.clone().add(v3(-0.2, -0.3, 0)), h.clone().add(v3(0.8 - 0.6 * W.hammerIn.k, 1, 0))); }
  // animals
  for (const a of W.pigs) { a.g.visible = true; a.set(t * 1.1 + a.ph); } W.cow.g.visible = true; W.cow.set(t); W.dog.set(t * 1.2);
  // thermometer
  W.thermo.userData.red.scale.y = Math.max(0.05, W.thermo.lvl || 0.1);
  W.mushG.visible = W.mush > 0; W.mushG.children.forEach((m) => m.scale.setScalar(m.userData.s * W.mush + 0.001));
  W.cloud.visible = W.cloudY > 0; W.cloud.position.y = W.cloudY;
  W.heatL.intensity = W.heat * 85; W.lampL.intensity = !ext ? 60 * (1 - W.heat * 0.7) : 0;
  W.lantern.visible = !ext && tq >= 12;
  if (W.skel.visible) { W.skel.rotation.z = 0.05 * Math.sin(t * 2); }
  if (W.stink) for (let i = -8; i < 14; i++) { const t0 = Math.floor(t * 5) / 5 - i * 0.2 + 0.0; SM.push({ t0: t0 - 0.9, pos: v3(PEN.x0 + 4 + R1(Math.round(t0 * 5)) * 17, 1.2, -3 - R1(Math.round(t0 * 5) + 7) * 9), vel: v3(0.4, 3, 0), size: 0.9, grow: 2.2, dur: 1.6, color: '#9cb83e' }); }
  W.scene.updateMatrixWorld(true);
  let sh = { name: sh0.name, ...W.camNow };
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, envAt(t, tq));
  const cm = ctx.camera; cm.position.copy(sh.pos); cm.fov = sh.fov; cm.updateProjectionMatrix(); cm.lookAt(sh.look); cm.updateMatrixWorld();
  if (ctx.sky.mesh) ctx.sky.mesh.position.set(sh.pos.x, 0, sh.pos.z);
  // effects
  W.strawFX.set(t, ST_); W.sparks.set(t, SP, 26); W.dirt.set(t, DIRT, 26); W.drops.set(t, WA, 26); W.smoke.set(t, SM); W.warmA.set(t, AR, cm); W.rainFX.set(t, W.rain, W.rainCov); W.flames.set(t, W.fire);
  // motes of chaff in the warm light
  { const M = new THREE.Matrix4(); for (let i = 0; i < 90; i++) { const x = sh.look.x + (((R1(i) * 40 + t * 1.2) % 40) - 20), y = ((R1(i + 1) * 16 + t * (0.2 + 0.3 * R1(i + 2))) % 16) + 0.5, z = lerp(sh.look.z - 8, sh.look.z + 10, R1(i + 3)); M.makeScale(1, 1, 1); M.setPosition(x, y + 0.4 * Math.sin(t + i), z); W.motes.setMatrixAt(i, M); } W.motes.instanceMatrix.needsUpdate = true; }
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t; im.uChroma.value = 0; const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq === Math.round(e.t * 60)) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, e.at(), cm); }
  const afx = { focus: 0, streak: 0, impact: 0 }; const fl = (a, d, s, cx = 0.5, cy = 0.45) => { if (t > a && t < a + d) Object.assign(afx, { focus: s * (1 - (t - a) / d), color: 'rgba(255,250,235,0.5)', cx, cy, inner: 0.65 }); };
  fl(8.45, 0.5, 0.5); fl(12.97, 0.4, 0.4); fl(38.02, 0.6, 0.6); fl(47.97, 0.6, 0.6); fl(CL1 + 0.02, 0.6, 0.8); fl(CL2 + 0.02, 0.7, 0.9); fl(73.05, 0.5, 0.5, 0.5, 0.33); W.afx.set(t, afx);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0); const shake = Math.max(sk(12.95, 0.35, 0.4), sk(38, 0.5, 0.5), sk(47.95, 0.35, 0.4), sk(52.5, 0.35, 0.35), sk(CL1, 0.5, 0.7), sk(CL2, 0.6, 0.8), ...[49.75, 50.1, 50.45, 50.85].map((s) => sk(s, 0.2, 0.25)));
  if (shake > 0) { const L = sh.look.clone(), d = sh.pos.distanceTo(L) * 0.012 * shake; L.x += noise1(tq * 23) * d; L.y += noise1(tq * 19 + 5) * d; sh = { ...sh, look: L }; }
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: 60, capT: t });
  return sh0.name;
}

// ---------------- setup ----------------
const MS = (o) => new THREE.MeshStandardMaterial({ roughness: 0.75, ...o });
function dressRobber(c) {
  const blk = MS({ color: '#3c3e4e' }), wht = MS({ color: '#efe6d6' }), pants = MS({ color: '#454857' }), glove = MS({ color: '#2a2a32' }), skin = MS({ color: '#e9b78f', emissive: '#e9b78f', emissiveIntensity: 0.08 });
  c.root.updateMatrixWorld(true);
  const ranked = (grp) => { const l = []; grp.traverse((o) => { if (o.isMesh) { const bb = new THREE.Box3().setFromObject(o); l.push([o, (bb.min.y + bb.max.y) / 2]); } }); return l.sort((x, y) => y[1] - x[1]).map((x) => x[0]); };
  const inAny = (o, gs) => gs.some((g) => g.getObjectById(o.id));
  const bands = (meshes, n, parent) => { const b = new THREE.Box3(); meshes.forEach((m) => b.expandByObject(m)); if (b.isEmpty()) return; const sz = b.getSize(v3()), ct = b.getCenter(v3()); for (let i = 0; i < n; i++) { const h = sz.y / (n * 2), bn = new THREE.Mesh(new THREE.BoxGeometry(sz.x + 0.06, h, sz.z + 0.06), wht); const wp = v3(ct.x, b.min.y + h * (2 * i + 1.0), ct.z); parent.worldToLocal(wp); bn.position.copy(wp); bn.castShadow = true; parent.add(bn); const ws = parent.getWorldScale(v3()); bn.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z); } };
  const body = []; c.torso.traverse((o) => { if (o.isMesh && !inAny(o, [c.neck, ...c.arms, ...c.legs])) { o.material = blk; body.push(o); } }); bands(body, 4, c.torso);
  c.arms.forEach((a) => { const l = ranked(a); l.forEach((o, i) => { o.material = i === l.length - 1 ? glove : blk; }); });
  c.legs.forEach((g) => { const l = ranked(g); l.forEach((o, i) => { o.material = i === l.length - 1 ? glove : pants; }); });
  // the head: skin; a beanie and a scarf fitted to the head's own vertices (radius per height band)
  const hv = [], inv = new THREE.Matrix4().copy(c.neck.matrixWorld).invert(); let hm = null, hmV = 0;
  c.neck.traverse((o) => { if (o.isMesh && o.geometry.attributes.position.count > hmV && !o.material.transparent && !/face|alti/i.test(o.name)) { hm = o; hmV = o.geometry.attributes.position.count; } });
  if (!hm) return; hm.material = skin; { const Pp = hm.geometry.attributes.position, p = v3(); for (let i = 0; i < Pp.count; i++) { p.fromBufferAttribute(Pp, i).applyMatrix4(hm.matrixWorld).applyMatrix4(inv); hv.push(p.clone()); } }
  const bb = new THREE.Box3().setFromPoints(hv), y0 = bb.min.y, y1 = bb.max.y, Hh = y1 - y0, cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
  let rMax = 0; for (const p of hv) rMax = Math.max(rMax, Math.hypot(p.x - cx, p.z - cz)); const R = rMax + 0.07;
  const lat = (pts, mat) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 36), mat); m.position.set(cx, 0, cz); m.castShadow = true; m.userData.hat = true; c.neck.add(m); return m; };
  const by = y0 + Hh * 0.74; lat([[R + 0.02, by], [R + 0.1, by + 0.03], [R + 0.1, by + Hh * 0.16], [R + 0.02, by + Hh * 0.18], [R, y1 - Hh * 0.04], [R * 0.86, y1 + Hh * 0.12], [R * 0.5, y1 + Hh * 0.21], [0.001, y1 + Hh * 0.24]], MS({ color: '#1f1f26', roughness: 0.95 }));
  lat([[R - 0.1, y0 - 0.06], [R + 0.04, y0 - 0.04], [R + 0.08, y0 + Hh * 0.2], [R + 0.05, y0 + Hh * 0.36], [R - 0.06, y0 + Hh * 0.38]], MS({ color: '#a82c2c', roughness: 0.95, side: THREE.DoubleSide }));
  console.warn('robber head', hm.name, hv.length, y0.toFixed(2), y1.toFixed(2), R.toFixed(2));
}
async function animal(id, x, z, ry, s = 1, clip = 'Idle', ph = 0) {
  const g = await new GLTFLoader().loadAsync(`/web/assets/polyfork/${id}.glb`), o = g.scene; o.scale.setScalar(H.S * s); o.position.set(x, 0, z); o.rotation.y = ry; o.traverse((m) => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } }); W.scene.add(o);
  const mx = new THREE.AnimationMixer(o), a = g.animations.find((q) => q.name === clip); if (a) mx.clipAction(a).play(); return { g: o, ph, set: (t) => mx.setTime(Math.max(0, t)) };
}
function makeChar(id) {
  const c = makeCharacter({ avatar: id, alti: true, caustic: false, scale: QS }); c.q = QS; W.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c);
  c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); return c;
}
export async function setup() {
  ctx = await initStage('ep953', { look: 'pro', avatars: [AV.you, AV.rob] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 6000; camera.near = 0.1; camera.updateProjectionMatrix(); renderer.localClippingEnabled = true;
  W.cam = new THREE.PerspectiveCamera(); W.cv = v3(0, 5, 40);
  Object.assign(ctx.cap.style, { fontSize: '88px', top: '1400px', webkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.45)', letterSpacing: '0px', fontWeight: '900', color: '#ffffff' }); ctx.capFade = false;
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'laugh', 'nervous', 'sad', 'angry', 'scared', 'terrified', 'pain', 'grin', 'suspicious', 'blink']);
  await loadPF(H.PF953.filter((x) => !['pig-base', 'cow-base', 'farm-dog-723730'].includes(x)));
  U.skinGlow = 0.1;
  W.w = H.farm(scene, pf, pfMany); W.stack = H.stack(scene); W.box = H.box(scene);
  W.quilt = H.cover(scene, 1.08, 0, MS({ map: H.quiltTex(), roughness: 0.9 })); W.quilt.f.visible = false;
  W.tarp = H.cover(scene, 1.07, 8.0, MS({ map: H.tarpTex(), roughness: 0.45 }));
  W.hole = H.personHole(scene);
  W.you = makeChar(AV.you); W.robs = [0, 1, 2].map(() => { const c = makeChar(AV.rob); dressRobber(c); return c; });
  W.handOf = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa, 0)); };
  W.forks = [0, 1, 2].map(() => { const f = H.pitchfork(11); scene.add(f); return f; });
  // small stacks: the background ones, and the stabbed ones in the far yard
  W.smalls = new THREE.Group(); for (const [x, z, k] of [[56, -56, 0.6], [-16, -26, 0.0], [92, -30, 0.55]]) if (k) { const s = H.smallStack(k); s.position.set(x, 0, z); W.smalls.add(s); } scene.add(W.smalls);
  W.yard = new THREE.Group(); for (let i = 0; i < 3; i++) { const s = H.smallStack(0.34); s.position.set(83 + i * 8.4, 0, i === 1 ? -3 : 4); W.yard.add(s); } scene.add(W.yard);
  // props
  W.sack = new THREE.Group(); { const s = new THREE.Mesh(new THREE.LatheGeometry([[0, -1.5], [1.1, -1.4], [1.5, -0.6], [1.35, 0.3], [0.8, 1.0], [0.35, 1.3], [0.6, 1.8], [0.5, 1.85]].map(([x, y]) => new THREE.Vector2(x, y)), 20), MS({ color: '#b08a56', roughness: 0.95 })); s.castShadow = true; W.sack.add(s); const r = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.09, 8, 20), MS({ color: '#6b4a24' })); r.rotation.x = Math.PI / 2; r.position.y = 1.3; W.sack.add(r); } scene.add(W.sack);
  W.hammer = pf('hammer-fa3e51', { s: 1.7 }); W.shovel = new THREE.Group(); { const s = pf('shovel-997c4d', { s: 1.25 }); W.shovel.add(s); } scene.add(W.hammer, W.shovel);
  W.brush = new THREE.Group(); { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.1, 10), MS({ color: '#8a5428' })); h.position.y = 0.3; const f = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.3, 0.22), MS({ color: '#c9ced4', metalness: 0.9, roughness: 0.3 })); f.position.y = 0.95; const b = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.5, 0.2), MS({ color: '#f5c92c', roughness: 0.5 })); b.position.y = 1.3; W.brush.add(h, f, b); } scene.add(W.brush);
  W.bucket = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 1.2, 20), MS({ color: '#b9bfc6', metalness: 0.8, roughness: 0.35 })); const p = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.06, 20), MS({ color: '#f5c92c', roughness: 0.25 })); p.position.y = 0.58; const h = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.05, 8, 24, Math.PI), MS({ color: '#888' })); h.position.y = 0.6; W.bucket.add(b, p, h); } scene.add(W.bucket);
  W.glass = new THREE.Group(); { const r = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.13, 10, 32), MS({ color: '#3a2a1c' })); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 1.5, 10), MS({ color: '#7a4a24' })); h.position.y = -1.5; const l = new THREE.Mesh(new THREE.CircleGeometry(0.83, 32), new THREE.MeshPhysicalMaterial({ color: '#cfeaff', transparent: true, opacity: 0.35, roughness: 0.05 })); W.glass.add(r, h, l); W.glass.children.forEach((m) => { m.position.y += 1.2; }); } scene.add(W.glass);
  W.thermo = new THREE.Group(); { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 4.2, 8, 20), MS({ color: '#fff8ec', roughness: 0.3 })); b.position.y = 2.6; const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.75, 24, 16), MS({ color: '#e8261c', roughness: 0.25, emissive: '#a01008', emissiveIntensity: 0.4 })); const red = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.1, 14).translate(0, 2.05, 0), bulb.material); red.position.set(0, 0.5, 0.32); W.thermo.add(b, bulb, red); for (let i = 0; i < 8; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(i % 2 ? 0.25 : 0.4, 0.06, 0.05), MS({ color: '#333' })); t.position.set(0.3, 1.0 + i * 0.5, 0.4); W.thermo.add(t); } W.thermo.userData.red = red; } scene.add(W.thermo);
  W.pooHat = H.poo(0.95); scene.add(W.pooHat);
  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 9 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); W.glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false, fog: false })); W.glint.renderOrder = 30; scene.add(W.glint); }
  // the thought: a cloud with the needle
  W.think = new THREE.Group(); { const cm = MS({ color: '#fffaf0', roughness: 1, emissive: '#fff0dc', emissiveIntensity: 0.35 }), geo = new THREE.SphereGeometry(1, 24, 18); for (const [x, y, s] of [[0, 2, 3.1], [-2.9, 1.8, 2.2], [2.9, 1.8, 2.2], [-1.6, 3.6, 2.1], [1.7, 3.6, 2.1], [0, 0.2, 2.2], [-2.0, 0.4, 1.6], [2.0, 0.4, 1.6]]) { const m = new THREE.Mesh(geo, cm); m.position.set(x, y, 0); m.scale.set(s, s, s * 0.5); W.think.add(m); } for (const [x, y, s] of [[-0.6, -3.0, 0.55], [-0.2, -4.4, 0.35]]) { const m = new THREE.Mesh(geo, cm); m.position.set(x, y, 1.4); m.scale.setScalar(s); W.think.add(m); }
    W.needle = new THREE.Group(); const st = MS({ color: '#c3cad4', metalness: 0.95, roughness: 0.18, envMapIntensity: 1.6, emissive: '#50606e', emissiveIntensity: 0.25 }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.02, 6.2, 16), st); b.position.y = -0.8; const e = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.13, 12, 28), st); e.scale.y = 1.7; e.position.y = 2.8; W.needle.add(b, e); W.needle.position.set(0, 2, 2.2); const thr = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v3(0, 2.8, 0), v3(-0.8, 2.2, 0.3), v3(-1.2, 1.0, 0), v3(-0.7, 0.2, 0.2), v3(-1.3, -0.8, 0)]), 40, 0.07, 8), MS({ color: '#d8342a' })); W.needle.add(thr); W.think.add(W.needle); } scene.add(W.think);
  // straw stuck to you
  { const sm = MS({ color: '#f0c85e' }), tuft = (par, n, f) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const { p, d, l } = f(i); const m = new THREE.Mesh(H.strawGeo, sm); m.scale.set(1.3, l, 1.3); m.position.copy(p).addScaledVector(d, l * 0.42); m.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); m.castShadow = true; g.add(m); } par.add(g); return g; }; const c = W.you; W.tuft = {};
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); }); const ear = c.neck.worldToLocal(v3(0, (hb.min.y + hb.max.y) / 2 - 0.05, 0));
    W.tuft.all = tuft(c.torso, 34, (i) => { const a = R1(i) * 6.28; return { p: v3(Math.cos(a) * 0.85, 0.1 + R1(i + 1) * 1.1, Math.sin(a) * 0.45), d: v3(Math.cos(a), (R1(i + 2) - 0.3) * 1.2, Math.sin(a)).normalize(), l: 0.8 + R1(i + 3) * 0.6 }; });
    W.tuft.pants = tuft(c.hips, 46, (i) => { const a = (i / 46) * 6.28; return { p: v3(Math.cos(a) * 0.85, 0.05, Math.sin(a) * 0.42), d: v3(Math.cos(a) * 0.7, 0.7 + R1(i) * 0.5, Math.sin(a) * 0.9).normalize(), l: 0.9 + R1(i + 3) * 0.6 }; });
    W.tuft.socks = new THREE.Group(); c.knee.forEach((k) => W.tuft.socks.userData.k = [...(W.tuft.socks.userData.k || []), tuft(k, 26, (i) => { const a = (i / 26) * 6.28; return { p: v3(Math.cos(a) * 0.4, -c.J.shin * 0.8, Math.sin(a) * 0.4), d: v3(Math.cos(a), 0.9, Math.sin(a)).normalize(), l: 0.7 + R1(i) * 0.5 }; })]); { const ks = W.tuft.socks.userData.k; W.tuft.socks = { set visible(v) { ks.forEach((g) => { g.visible = v; }); } }; }
    W.tuft.ears = tuft(c.neck, 28, (i) => { const s = i % 2 ? 1 : -1; return { p: v3(s * (hb.max.x - hb.min.x) * 0.5 * 0.86, ear.y + (R1(i) - 0.5) * 0.25, (R1(i + 1) - 0.5) * 0.3), d: v3(s, (R1(i + 2) - 0.45) * 1.1, (R1(i + 3) - 0.4) * 0.9).normalize(), l: 0.9 + R1(i + 4) * 0.7 }; }); }
  // the pipe (metal, and its yellow paint revealed by a plane)
  W.pipeP = new THREE.Plane(v3(0, 1, 0), 0); const pg = new THREE.CylinderGeometry(0.5, 0.5, 11, 20, 1).translate(0, 5.5, 0); W.pipe = new THREE.Mesh(pg, MS({ color: '#565b62', metalness: 0.7, roughness: 0.4 })); W.pipeY = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 11.02, 20, 1).translate(0, 5.5, 0), MS({ color: '#f0bf34', roughness: 0.55, clippingPlanes: [W.pipeP] })); W.rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.11, 10, 24).rotateX(Math.PI / 2), MS({ color: '#f2c43a', roughness: 0.5 })); for (const m of [W.pipe, W.pipeY, W.rim]) { m.position.set(2, 8.1, 0.45); m.castShadow = true; scene.add(m); }
  // tall straws round the pipe, so it is one straw among many
  W.tall = new THREE.Group(); for (let i = 0; i < 16; i++) { const x = -7 + i * 0.95 + R1(i) * 0.5; if (Math.abs(x - 2) < 0.9) continue; const l = 2.4 + R1(i + 2) * 2.4, m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, l, 10), MS({ color: ['#f0c85e', '#d8a53c', '#e6b84c'][i % 3] })); m.position.set(x, H.topY(x) + l * 0.3, (R1(i + 4) - 0.5) * 2); m.rotation.z = (R1(i + 5) - 0.5) * 0.5; m.castShadow = true; W.tall.add(m); } scene.add(W.tall);
  // rain cloud, mushrooms, the lantern, lights
  W.cloud = new THREE.Group(); { const g = new THREE.IcosahedronGeometry(1, 2), m = MS({ color: '#5b6070', roughness: 1 }); for (let i = 0; i < 14; i++) { const b = new THREE.Mesh(g, m); b.position.set(-12 + i * 1.85, (R1(i) - 0.4) * 2.6, (R1(i + 1) - 0.5) * 4 - 1); b.scale.set(3 + R1(i + 2) * 1.5, 2 + R1(i + 3), 2.6); W.cloud.add(b); } } scene.add(W.cloud);
  W.mushG = new THREE.Group(); for (let i = 0; i < 12; i++) { const x = -10 + i * 1.8 + R1(i), m = pf('mushroom-cluster-18dc1d', { x, y: H.topY(x) - 0.4, z: -0.6 }); m.userData.s = H.S * (1 + R1(i + 1)); m.rotation.z = -Math.sign(x) * Math.min(1, Math.abs(x) / 12); W.mushG.add(m); } scene.add(W.mushG);
  W.lantern = new THREE.Group(); { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.8, 14), MS({ color: '#ffd27a', emissive: '#ffae3c', emissiveIntensity: 1.1 })), t = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.35, 14), MS({ color: '#3a3026' })), b = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.16, 14), MS({ color: '#3a3026' })); t.position.y = 0.56; b.position.y = -0.46; W.lantern.add(g, t, b); W.lantern.position.set(-4.2, 6.6, -6.4); } scene.add(W.lantern);
  W.lampL = new THREE.PointLight('#ffb45c', 0, 26, 1.8); W.lampL.position.set(-2.6, 6.2, -2.5); W.heatL = new THREE.PointLight('#ff7a30', 0, 26, 1.7); W.heatL.position.set(0, 6.5, -4); scene.add(W.lampL, W.heatL);
  // the skeleton, sunbathing
  { const src = await X.loadModel('sf861_skeleton'); src.traverse((o) => { if (o.isMesh && /OutLine/i.test(o.name + (o.material?.name || ''))) o.visible = false; if (o.isMesh) o.material.color?.set('#f4ecda'); }); W.skel = X.fitModel(src, { size: 1.75, axis: 'y' }); W.skel.position.set(4.5, 0, 16.6); W.skel.rotation.y = 0; W.skel.rotation.x = -0.12; const sg = new THREE.Group(); const gm = MS({ color: '#14141a', roughness: 0.2 }); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.1), gm); l.position.x = s * 0.26; sg.add(l); } sg.name = 'shades'; W.shades = sg; scene.add(W.skel); }
  // the house's junk, animals
  W.junk = ['painted-taverna-chair-f4e97e', 'table-lamp-e25998', 'suitcase-6c392f', 'painted-taverna-chair-f4e97e', 'suitcase-6c392f', 'table-lamp-e25998'].map((id) => { const m = pf(id, { s: 1.0 }); scene.add(m); return m; });
  W.spot = { house: v3(-40.5, 0, -32), barn: v3(27, 0, -29) };
  W.pigs = await Promise.all([[-33, -7, 0.6, 0], [-21.5, -7.5, -0.9, 0.7], [-30.5, -11, 2.2, 1.3], [-36, -12, 1.2, 0.4]].map(([x, z, ry, ph]) => animal('pig-base', x, z, ry, 1, 'Idle', ph)));
  W.cow = await animal('cow-base', 33.5, -27, -0.8, 1.15); W.dog = await animal('farm-dog-723730', 14.5, -22, 0.4, 1.1);
  // effects
  W.strawFX = H.strawFX(scene); W.sparks = splashes(scene, 500, 1, { color: '#ffb030', emissive: '#ff7a10', ei: 1.0, rough: 0.5 }); W.dirt = splashes(scene, 400, 1, { color: '#7a4a28', emissive: '#000000', ei: 0, rough: 0.95, chunks: true }); W.drops = splashes(scene, 300, 1, {}); W.smoke = puffs(scene, 320); W.warmA = arrows(scene, '#ff9a3c', 40); W.rainFX = H.rainFX(scene); W.flames = H.flamesFX(scene);
  W.motes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.16), new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), 90); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes);
  { const rim = new THREE.DirectionalLight('#ffd9a8', qn('rim', 0.8)); rim.position.set(60, 50, -110); scene.add(rim, rim.target); const bn = new THREE.DirectionalLight('#ffcf9a', 0.2); bn.position.set(40, 8, 60); scene.add(bn, bn.target); }
  W.shots = shots(); W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact); if (ctx.pro) ctx.pro.shutter = 0; W.afx = installActionFX(ctx);
  renderer.compile(scene, camera); window.__ep953 = { W, THREE, ctx };
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('ep953 ' + window.__mids.join(' '), JSON.stringify(W.you.m)); void shotAt; void kneel; void yawTo;
  return expose(ctx, renderAt, 64.9, {});
}
