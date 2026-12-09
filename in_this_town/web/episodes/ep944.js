// ep944: a beat-for-beat remake of MiAnimation's YouTube Short 1hBaDWGw49Y "GOOD ALWAYS COMES BACK" (22.57 s, 9:16) on its ORIGINAL
// audio, unchanged (music + sound effects, no words). A poor kid's paper plane boomerangs into his face; the toy-plane seller smirks at him,
// then a palm falls toward a little girl: the kid catches it, the seller pulls her out. The kid walks off sad with his paper plane; the seller
// fetches a blue toy plane and gives it to him. Title "GOOD ALWAYS comes BACK" + a heart. Set: engine/town944.js. Warm amber key, samples 1.
// Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF } from '../engine/shadowtown.js';
import { splashes } from '../engine/castle781.js';
import { puff } from '../engine/base940.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { rs, lookAtP, reach, measure, legs, kneel, side, face } from '../engine/rig953.js';
import { town, PF944, paperPlane, HP } from '../engine/town944.js';

let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const AV = { kid: 'farm_caveman_ug', sk: 'farm_trend_soft_boy', girl: 'farm_trend_kawaii_girl' };
const TC = 5.52, TF0 = 5.24;                 // the palm's fall starts / is caught
const TD = 9.62, TD1 = 10.0;                // the kid shoves it back / it lands
const PALM = v3(-84, 0, -0.6), KX = -73.4, KZ = 0.0, GX = -69.6, GZ = -0.1;
const PPG = v3(-71.1, 0.07, 4.2);           // where the paper plane lands at the car wash
const R1 = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---- light: warm amber sun key, warm bounce, gentle rims; a blue Roblox sky
const ENV = { ...DAY, ...P({ top: '#2f8fe8', horizon: '#cfe6f6', haze: '#d8e6ee', sunColor: '#ffcf96', hemiSky: '#ffe6cc', hemiGround: '#b0805a' }),
  sunDir: v3(0.55, 0.62, 0.72), sunI: qn('sun', 2.6), sunDisc: 0, hemiI: qn('hem', 0.95), amb: 0.1, envI: 0.4, exposure: qn('ex', 1.06), bloom: 0, vig: 0, saturation: qn('sat', 1.1), contrast: qn('con', 1.05), clarity: 0.3, bounce: 0.32, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

const k01 = (t, a, b) => clamp((t - a) / (b - a));
const ez = (t, a, b) => easeInOut(k01(t, a, b));
// camera keys [t, px, py, pz, lx, ly, lz, fov] eased between
function cam(t, ks) { let i = 0; while (i < ks.length - 2 && t >= ks[i + 1][0]) i++; const a = ks[i], b = ks[i + 1] || a, k = b === a ? 0 : ez(t, a[0], b[0]), q = (j) => lerp(a[j], b[j] ?? a[j], k); return { pos: v3(q(1), q(2), q(3)), look: v3(q(4), q(5), q(6)), fov: q(7) }; }
const lp = (a, b, k) => a.clone().lerp(b, k);

// ---- acting
const at = (c, p, yaw = 0) => { rs(c); c.root.visible = true; c.root.position.copy(p); c.root.rotation.y = yaw; c.yaw = yaw; c.root.updateMatrixWorld(true); };
const A = (c, s, x, y, z, pole) => reach(c, s, side(c, s, x, y, z), pole || v3(0, -1, 0.1));
const rest = (c) => { for (const s of [0, 1]) c.arms[s].rotation.z = 0.1 * c.sx[s]; };
const run = (c, t, cad = 13, amp = 0.8) => { const ph = t * cad; legs(c, ph, amp); const k = Math.sin(ph); c.arms[0].rotation.x = -k * amp; c.arms[1].rotation.x = k * amp; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.9 * amp; c.torso.rotation.x = 0.12; };
const walk = (c, t, cad = 7, amp = 0.42) => { const ph = t * cad; legs(c, ph, amp); const k = Math.sin(ph); c.arms[0].rotation.x = -k * amp * 0.8; c.arms[1].rotation.x = k * amp * 0.8; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.25; };
const handOf = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa, 0)); };
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const hold = (o, p, yaw = 0, rx = 0, rz = 0) => { o.visible = true; o.position.copy(p); o.rotation.set(rx, yaw, rz, 'YXZ'); };

// ---- the palm: fall angle (from the ground) and the shove back, both pure in t
function palmPose(t) {
  const th0 = 1.42, thc = W.thc;
  let th = th0, tilt = 0;
  if (t >= TF0) { const u = k01(t, TF0, TC); th = lerp(th0, thc, u * u); }
  if (t >= TC) { const b = t - TC; th = thc - 0.05 * Math.exp(-b * 9) * Math.sin(b * 30) - 0.035 * smooth(0, 0.08, b) * Math.exp(-b * 4); }
  if (t >= TD) { const u = k01(t, TD, TD1); tilt = W.tilt1 * u * u; th = thc + 0.08 * Math.sin(Math.min(1, u) * Math.PI); }
  if (t >= TD1) { const b = t - TD1; tilt = W.tilt1 - 0.06 * Math.exp(-b * 8) * Math.abs(Math.sin(b * 20)); }
  return { th, tilt };
}
function setPalm(t) { const { th, tilt } = palmPose(t); const p = W.town.palm; p.rotation.set(-tilt, 0, -(HP - th), 'XYZ'); p.updateMatrixWorld(true); }
// the trunk's underside point above world x
function trunkAt(x) { const p = W.town.palm, cur = p.userData.cur; let best = null; for (let i = 0; i <= 80; i++) { const u = i / 80, w = cur.getPoint(u).applyMatrix4(p.matrixWorld); if (!best || Math.abs(w.x - x) < Math.abs(best.x - x)) { best = w; best.u = u; } } const r = 0.62 * (1 - 0.35 * best.u); return best.clone().add(v3(0, -r, 0)); }

// ---- particles
const PF = [], LEAF = [];
const puffP = (t, t0, dur, p, v, s, c) => { const u = (t - t0) / dur; if (u < 0 || u > 1) return; const e = 1 - (1 - u) ** 2; PF.push([p.x + v.x * e, p.y + v.y * e, p.z + v.z * e, s * (0.4 + 0.6 * Math.min(1, u * 4)) * (1 - smooth(0.5, 1, u)), c]); };
const dust = (t, t0, p, n, s, c = '#d8cbb4', sp = 3) => { for (let i = 0; i < n; i++) puffP(t, t0 + R1(i + t0) * 0.06, 0.5 + R1(i + 2) * 0.4, p, v3((R1(i + 3) - 0.5) * sp * 2, R1(i + 4) * sp * 0.6, (R1(i + 5) - 0.5) * sp), s * (0.6 + R1(i + 6)), c); };
const steps = (t, t0, t1, cad, pf, c = '#d8cbb4') => { const n = Math.floor((t1 - t0) * cad / Math.PI); for (let i = 0; i < n; i++) { const q = t0 + i * Math.PI / cad; if (q > t) break; dust(t, q, pf(q), 3, 0.35, c, 1.4); } };

// ---------------- the shots: [name, t0, fn(t) -> camera] ----------------
const SH = [
  ['est', 0, (t) => { const g = W.girl, x = lerp(-76, -73.5, k01(t, 0, 0.62)); at(g, v3(x, 0, -6), HP * 0.6); walk(g, t, 8, 0.35); face(g, 'happy', t); return cam(t, [[0, -52, 2.2, 34, -76, 11, -12, 56], [0.62, -53, 2.4, 33, -76, 10.4, -12, 56]]); }],
  ['plane', 0.62, (t) => { plane(t); return cam(t, [[0.62, 0, 4.4, 16.5, 0, 3.7, 0, 50], [1.7, 0, 4.6, 16, 0, 4.0, 0, 50], [2.72, 0.4, 3.6, 16, 0.6, 3.0, 2, 52]]); }],
  ['empty', 2.72, (t) => { const c = W.kid, x = lerp(5.6, 9.5, k01(t, 2.72, 2.88)); at(c, v3(x, 0, 7.5), HP * 0.9); run(c, t, 16, 0.9); c.torso.rotation.x = 0.5; face(c, 'scared', t); hold(W.pp, handOf(c, 1), c.yaw); return cam(t, [[2.72, 1.5, 2.2, 15, 3, 4.5, -8, 50], [2.88, 1.6, 2.2, 15, 3.2, 4.6, -8, 50]]); }],
  ['shop', 2.88, (t) => { shopKeeper(t, 'smug'); return cam(t, [[2.88, 70, 7.5, 15.5, 70, 11.8, 0, 50], [3.42, 70, 6.2, 15, 70, 7.6, -2, 52]]); }],
  ['skCU', 3.42, (t) => { shopKeeper(t, t < 3.72 ? 'grin' : t < 4.0 ? 'laugh' : 'shocked'); return cam(t, [[3.42, 68.8, 7.4, 4.8, 70.1, 6.6, -4.4, 52], [4.0, 68.9, 7.4, 4.3, 70.1, 6.7, -4.4, 52], [4.33, 68.7, 7.4, 4.0, 69.9, 6.8, -4.4, 52]]); }],
  ['skRun', 4.33, (t) => { const c = W.sk; if (t < 4.52) { const u = k01(t, 4.33, 4.52); const p = v3(lerp(70, 67, u), lerp(1.2, 0, u) + 4.2 * Math.sin(u * Math.PI), lerp(-4.4, 2.6, u)); at(c, p, lerp(0, -1.4, u)); for (const i of [0, 1]) { c.legs[i].rotation.x = -1.3 * Math.sin(u * Math.PI); c.knee[i].rotation.x = 1.8 * Math.sin(u * Math.PI); } A(c, 0, 0.6, 3.7, 1.0); A(c, 1, 0.6, 3.7, 1.0); } else { const x = lerp(67, 56, k01(t, 4.52, 4.77)); at(c, v3(x, 0, 2.8), -HP); run(c, t, 17, 1.0); c.torso.rotation.x = 0.3; } face(c, 'scared', t); steps(t, 4.52, 4.77, 17, (q) => v3(lerp(67, 56, k01(q, 4.52, 4.77)), 0.3, 2.8));
    const sx = c.root.position.x; return cam(t, [[4.33, 64, 5, 24, 69, 6.5, -1, 54], [4.52, 63, 5, 23, 66.5, 5.5, 1, 54], [4.77, 60, 4.6, 21, sx, 4.6, 2, 54]]); }],
  ['girl', 4.77, (t) => { rescue(t); return cam(t, [[4.77, -69.2, 3.1, 12.5, -70.6, 3.6, 0, 52], [5.2, -69.6, 3.4, 13.5, -71.6, 4.6, 0, 54], [5.6, -69.8, 3.6, 15.5, -72, 5.6, 0, 56], [6.0, -68.6, 3.6, 16, -71.5, 5.4, 0, 56]]); }],
  ['hold', 6.0, (t) => { rescue(t); return cam(t, [[6.0, -65.5, 4.4, 17, -70.5, 4.8, 0, 54], [7.67, -65, 4.4, 17.5, -69.5, 4.6, 1, 54]]); }],
  ['wide', 7.67, (t) => { rescue(t); return cam(t, [[7.67, -52, 22, 42, -69, 4.5, -1, 48], [8.33, -53, 21, 41, -69, 4.8, -1, 48]]); }],
  ['comfort', 8.33, (t) => { rescue(t); return cam(t, [[8.33, -64.5, 3.9, 15.0, -64.5, 3.5, 5.0, 52], [9.5, -64.8, 4.0, 16.0, -65.6, 4.0, 4, 54], [10.0, -65.2, 4.3, 18, -68, 4.8, 2, 56]]); }],
  ['kidSad', 10.0, (t) => { rescue(t); return cam(t, [[10.0, -72.5, 4.4, 15.5, -71.5, 4.1, 0, 52], [11.2, -72.3, 4.4, 15, -71.2, 4.0, 1, 52], [11.88, -71.6, 4.2, 15.5, -70.6, 3.8, 3, 52]]); }],
  ['pickup', 11.88, (t) => { rescue(t); return cam(t, [[11.88, -70.4, 12.5, 9.5, -71.6, 1.6, 3.6, 52], [13.33, -70.4, 12.0, 9.0, -71.6, 1.8, 3.8, 52]]); }],
  ['walkAway', 13.33, (t) => { rescue(t); return cam(t, [[13.33, -69, 4.0, 36, -72.5, 3.4, 5, 42], [15.0, -69, 4.0, 35.5, -72.5, 3.5, 7, 42]]); }],
  ['skGet', 15.0, (t) => { fetchToy(t); const c = W.sk, sx = c.root.position.x; return t < 15.55 ? cam(t, [[15.0, 59, 4.2, 22, sx, 4.4, 4, 52], [15.55, 59.5, 4.2, 21, 65, 4.6, 2, 52]]) : cam(t, [[15.55, 59.5, 5.2, 4.5, 68.4, 4.6, 0.2, 52], [17.55, 60.2, 5.3, 4.4, 68.4, 4.8, 0.6, 52], [17.9, 63.6, 5.6, 3.6, 68.3, 5.4, 1.6, 46], [18.0, 64.2, 5.6, 3.3, 68.3, 5.5, 1.6, 44]]); }],
  ['whip', 18.0, (t) => { fetchToy(t); const u = easeInOut(k01(t, 18.0, 18.2)), a = lerp(0, 2.2, u), o = v3(64.2, 5.6, 3.3); return { pos: o, look: o.clone().add(v3(2.4 * Math.cos(a + 0.6), 0, -2.4 * Math.sin(a + 0.6) - 1)), fov: 44 }; }],
  ['gift', 18.2, (t) => { gift(t); return cam(t, [[18.2, -0.8, 4.4, 16, 0.2, 3.9, 0, 50], [19.3, -0.6, 4.4, 15.6, 0.4, 3.9, 0, 50], [20.1, 0.4, 4.4, 15.8, 1.6, 3.9, 0.5, 50], [20.58, 0.5, 4.4, 15.4, 1.6, 4.0, 0.5, 50]]); }],
  ['final', 20.58, (t) => { finalCU(t); return cam(t, [[20.58, 0.3, 4.9, 8.6, 0, 4.3, 0, 48], [21.2, 0.25, 4.9, 8.0, 0, 4.3, 0, 48], [22.6, 0.2, 4.9, 7.4, 0, 4.3, 0, 48]]); }],
];

// 0.62-2.72: the paper plane loops back into his face; he grabs it and dives off
function plane(t) {
  const c = W.kid; at(c, v3(0, 0, 0), 0); rest(c); const pp = W.pp;
  if (t < 1.18) { const b = Math.sin(t * 9) * 0.5 + 0.5; legs(c, 0, 0, 0.05 * b); A(c, 1, 0.9, 4.75 + 0.15 * b, 0.55 - 0.1 * b, v3(0.5, -1, -0.2)); A(c, 0, 0.6, 2.4, 0.6); face(c, 'happy', t); hold(pp, handOf(c, 1).add(v3(0, 0.25, 0.1)), 0.2, -0.25); c.torso.rotation.y = -0.15; }
  else if (t < 1.3) { const u = k01(t, 1.18, 1.3); A(c, 1, 0.6, lerp(4.8, 4.2, u), lerp(0.4, 2.2, u), v3(0.5, -1, -0.2)); A(c, 0, 0.6, 2.4, 0.6); face(c, 'happy', t); c.torso.rotation.y = lerp(-0.15, 0.2, u); }
  else if (t < 1.8) { A(c, 1, 0.8, 3.8, 1.2); A(c, 0, 0.6, 2.4, 0.6); face(c, t < 1.62 ? 'happy' : 'surprised', t); lookAtP(c, W.ppPos || v3(0, 6, 8), 0.8); }
  else if (t < 2.15) { const b = t - 1.8; c.neck.rotation.x = -0.45 * Math.exp(-b * 6); c.torso.rotation.x = -0.12 * Math.exp(-b * 5); A(c, 0, 0.5, 4.9, 0.9); A(c, 1, 0.5, 4.8, 0.9); face(c, 'pain', t); legs(c, 0, 0, 0.08); }
  else if (t < 2.42) { const u = ez(t, 2.15, 2.32); legs(c, 0, 0, 0.42 * u); c.torso.rotation.x = 0.55 * u; A(c, 1, 0.55, lerp(3.2, 0.5, u), lerp(1, 1.9, u)); A(c, 0, 0.6, 2.4, 0.8); face(c, 'sad', t); lookAtP(c, v3(0.6, 0, 1.9), 0.9); }
  else { const u = k01(t, 2.42, 2.72); c.root.position.set(lerp(0, 2.6, u), 0, lerp(0, 5.2, u * u)); c.root.rotation.y = 0.4; c.yaw = 0.4; run(c, t, 17, 0.9); c.torso.rotation.x = 0.45; face(c, 'focused', t); }
  // the plane's flight
  const P0 = v3(0.95, 5.1, 0.75), P1 = v3(5.2, 9.6, 9.5), P2 = v3(-4.6, 9.2, 7.5), P3 = v3(0.05, 5.0, 0.95);
  const bz = (u) => { const s = 1 - u; return v3(0, 0, 0).addScaledVector(P0, s * s * s).addScaledVector(P1, 3 * s * s * u).addScaledVector(P2, 3 * s * u * u).addScaledVector(P3, u * u * u); };
  if (t >= 1.3 && t < 1.8) { const u = k01(t, 1.3, 1.8), p = bz(u), q = bz(Math.min(1, u + 0.02)); W.ppPos = p; pp.visible = true; pp.position.copy(p); pp.lookAt(q.distanceTo(p) > 1e-4 ? q : p.clone().add(v3(0, 0, -1))); pp.rotateZ(0.5 * Math.sin(u * 7)); }
  else if (t >= 1.8 && t < 2.32) { const u = k01(t, 1.88, 2.12); const p = lp(P3, v3(0.6, 0.06, 1.9), u * u); hold(pp, p, 0.6 + u * 2, u < 1 ? 0.5 * Math.sin(u * 9) : 0, u < 1 ? 0.8 : 0); }
  else if (t >= 2.32) hold(pp, handOf(c, 1), c.yaw, 0.3);
}

// the shopkeeper behind his counter with the pink plane
function shopKeeper(t, mood) {
  const c = W.sk; at(c, v3(70, 1.2, -4.4), 0); rest(c); const toy = W.toys[0];
  if (mood === 'shocked') { const u = ez(t, 4.0, 4.12); c.neck.rotation.y = -0.45 * u; c.torso.rotation.y = -0.2 * u; A(c, 1, 1.0, lerp(3.5, 4.3, u), 1.2); A(c, 0, 1.0, lerp(3.4, 4.2, u), 1.2); }
  else { const lf = mood === 'laugh' ? Math.abs(Math.sin(t * 16)) : 0; A(c, 1, 1.05, 3.5 + 0.2 * lf, 1.3); A(c, 0, 0.9, 3.85, 0.9); c.torso.rotation.x = -0.08 - 0.1 * lf; c.neck.rotation.y = -0.15; }
  hold(toy, handOf(c, 1).add(v3(0, mood === 'shocked' ? -0.35 : 0.15, 0.3)), Math.PI + 0.3, 0.1); face(c, mood, t);
}
// 4.77-14.97: the girl, the fall, the catch, the rescue, the walk-away (one continuous action)
function rescue(t) {
  const c = W.kid, g = W.girl, s = W.sk, pp = W.pp; setPalm(t);
  // the girl
  if (t < 7.05) { at(g, v3(GX, 0, GZ), 0.1); if (t < 4.96) { lookAtP(g, v3(-80, 18, -2), 0.8); A(g, 0, 0.5, 3.0, 0.6); A(g, 1, 0.5, 3.0, 0.6); face(g, 'scared', t); } else { const u = ez(t, 4.96, 5.12); const hy = g.hips.position.y; kneel(g, 0); g.hips.position.y = lerp(hy, g.hips.position.y, u); for (const i of [0, 1]) { g.legs[i].rotation.x *= u; g.knee[i].rotation.x *= u; } g.torso.rotation.x = 0.45 * u; g.root.updateMatrixWorld(true); for (const sd of [0, 1]) reach(g, sd, g.neck.localToWorld(v3(0.55 * g.sx[sd], 1.05, 0.15)), v3(g.sx[sd], 0.2, 0.3)); face(g, 'terrified', t); } }
  else if (t < 7.67) { const u = ez(t, 7.05, 7.6); const p = lp(v3(GX, 0, GZ), v3(-62.9, 0, 5.0), u); at(g, p, lerp(0.1, 0.9, u)); if (u < 0.35) { kneel(g, 0); g.torso.rotation.x = 0.3 * (1 - u / 0.35); } else walk(g, t, 11, 0.45); A(g, 1, 0.5, 3.4, 1.2); face(g, 'cry', t); }
  else if (t < 14.97) { at(g, v3(-62.9, 0, 5.0), -HP); rest(g); face(g, t < 9.6 ? 'cry' : 'happy', t); if (t > 8.2 && t < 9.9) { A(g, 0, 0.45, 2.9, 0.9); A(g, 1, 0.45, 2.9, 0.9); } if (t > 10.3) { lookAtP(g, v3(-72, 5, 2), 0.6); if (t > 10.6 && t < 11.6) A(g, 1, 0.7, 5.2 + 0.4 * Math.sin(t * 14), 0.6); } }
  // the kid: runs in, catches, holds, shoves it back, stands, walks off, picks up his plane, walks away
  const Kp = v3(KX, 0, KZ);
  if (t < 5.05) c.root.visible = false;
  else if (t < 5.36) { const u = k01(t, 5.05, 5.36); at(c, v3(lerp(-82, KX, u), 0, lerp(2.2, KZ, u)), HP * 0.9); run(c, t, 18, 1.0); c.torso.rotation.x = 0.3; face(c, 'focused', t); steps(t, 5.05, 5.36, 18, (q) => v3(lerp(-82, KX, k01(q, 5.05, 5.36)), 0.3, 1.5)); }
  else if (t < TD + 0.12) {
    const up = ez(t, 5.36, 5.5); at(c, Kp, lerp(HP * 0.6, 0, up));
    const dip = t > TC ? 0.12 * Math.exp(-(t - TC) * 5) : 0, strain = t > TC ? 0.04 * Math.sin(t * 23) : 0; legs(c, 0, 0, 0.16 + dip + (t > TC ? 0.04 : 0)); c.torso.rotation.x = 0.06 + dip * 0.8;
    const push = k01(t, TD - 0.25, TD + 0.1); if (t >= 5.42) { for (const sd of [0, 1]) { const tp = trunkAt(KX + (sd ? 0.95 : -0.95)).add(v3(0, strain, 0.2 + 0.1 * push)); reach(c, sd, tp, v3(c.sx[sd] * 0.9, -0.6, 0.3)); } } else { A(c, 0, 0.7, lerp(3, 6.5, up), 0.6); A(c, 1, 0.7, lerp(3, 6.5, up), 0.6); }
    face(c, t < TC ? 'focused' : t < 6.6 ? 'pain' : t < 8.6 ? 'focused' : t < TD - 0.3 ? 'pain' : 'angry', t); lookAtP(c, t < 7.7 ? v3(-70, 8, -1) : v3(-63, 3, 5), 0.5);
  } else if (t < 11.2) { at(c, Kp, 0); rest(c); legs(c, 0, 0, 0.12 * Math.exp(-(t - TD) * 3)); const b = t - TD - 0.12; if (b < 0.4) { A(c, 0, 0.8, 6.2 - b * 4, 0.6 - b); A(c, 1, 0.8, 6.2 - b * 4, 0.6 - b); } face(c, t < 10.4 ? 'nervous' : 'sad', t); lookAtP(c, t < 10.15 ? v3(-80, 1, -6) : v3(-63, 4, 5), 0.7); }
  else if (t < 11.95) { const u = k01(t, 11.2, 11.95); at(c, lp(Kp, v3(-71.4, 0, 2.6), u), lerp(0.4, 1.0, u)); walk(c, t, 7, 0.4); face(c, 'sad', t); }
  else if (t < 13.33) { const u = ez(t, 12.15, 12.55), v = ez(t, 12.8, 13.15); at(c, v3(-71.4, 0, 2.6), lerp(1.0, 0.3, k01(t, 11.95, 12.2))); legs(c, 0, 0, 0.78 * u * (1 - v)); c.torso.rotation.x = 0.85 * u * (1 - v); const grab = t > 12.55; if (t > 12.1 && !grab) reach(c, 1, lp(side(c, 1, 0.8, 2.6, 0.8), PPG.clone().add(v3(0, 0.12, 0)), u), v3(0.6, -1, 0)); else if (grab) { reach(c, 1, lp(PPG.clone().add(v3(0, 0.12, 0)), side(c, 1, 0.55, 3.3, 1.4), v), v3(0.6, -1, 0)); hold(pp, handOf(c, 1).add(v3(0, 0.12, 0)), c.yaw - 0.4 * v, 0.2); } face(c, 'sad', t); lookAtP(c, grab ? pp.position : PPG, 0.8); }
  else { const u = k01(t, 13.33, 14.97); at(c, v3(lerp(-72.4, -74.6, u), 0, lerp(3.6, 12.4, u)), -0.24); walk(c, t, 5.4, 0.3); c.neck.rotation.x = 0.35; reach(c, 1, side(c, 1, 0.55, 3.2, 1.3)); hold(pp, handOf(c, 1).add(v3(0, 0.15, 0)), c.yaw, 0.15); face(c, 'sad', t); }
  if (t >= 5.3 && t < 12.56) { const u = k01(t, 5.3, 5.62); const h = t < 5.36 || (t < 5.62 && c.root.visible) ? handOf(c, 0) : PPG; const p = lp(t < 5.36 ? h : v3(KX - 0.4, 3.2, KZ + 0.9), PPG, u * u); if (t < 5.36) hold(pp, h, c.yaw, 0.3); else hold(pp, u < 1 ? p : PPG, u < 1 ? c.yaw + u * 2 : 2.1, u < 1 ? 0.7 * Math.sin(u * 8) : 0, u < 1 ? 0.6 : 0); }
  // the shopkeeper: in from the back, pulls her out, kneels with her
  if (t < 6.02) s.root.visible = false;
  else if (t < 6.8) { const u = k01(t, 6.02, 6.8); at(s, v3(lerp(-44, -66.8, u), 0, lerp(-16, 2.3, u)), yawTo(v3(-44, 0, -16), v3(-66.8, 0, 2.3))); run(s, t, 15, 0.9); face(s, 'scared', t); steps(t, 6.02, 6.8, 15, (q) => v3(lerp(-44, -66.8, k01(q, 6.02, 6.8)), 0.3, lerp(-16, 2.3, k01(q, 6.02, 6.8)))); }
  else if (t < 7.67) { const u = ez(t, 7.05, 7.6); const p = lp(v3(-66.8, 0, 2.3), v3(-65.4, 0, 6.0), u); at(s, p, Math.atan2(GX - p.x, GZ - p.z)); legs(s, 0, 0, 0.35 * (1 - u)); s.torso.rotation.x = 0.4 * (1 - u); reach(s, 0, handOf(g, 1), v3(0.3, -1, 0.2)); A(s, 1, 0.7, 3.2, 1.0); face(s, 'focused', t); }
  else if (t < 14.97) { at(s, v3(-66.2, 0, 5.0), HP); kneel(s, 0); s.torso.rotation.x = 0.12; for (const sd of [0, 1]) reach(s, sd, g.neck.localToWorld(v3(0.62 * g.sx[sd], -0.2, 0.1)), v3(s.sx[sd], -0.6, 0.3)); face(s, t < 9.0 ? 'nervous' : t < 10.6 ? 'happy' : 'sad', t); lookAtP(s, t < 10.6 ? g.neck.getWorldPosition(v3()) : v3(KX, 5, 3), 0.6); }
  // the catch and the landing: dust, leaves
  if (t >= TC) { dust(t, TC, v3(KX, 0.3, KZ), 14, 0.7, '#d8cbb4', 4); LEAF.push({ t0: TC, at: trunkAt(-66).add(v3(0, 2, 0)), n: 26, speed: 4, up: 6, size: 0.9, ring: false }); }
  if (t >= TD1) { dust(t, TD1, v3(-67, 0.4, -9), 18, 1.4, '#d8cbb4', 6); LEAF.push({ t0: TD1, at: v3(-68, 1.5, -10), n: 30, speed: 5, up: 7, size: 0.9, ring: false }); }
}
// 15.0-18.2: back to the stall for the blue plane
function fetchToy(t) {
  const c = W.sk, toy = W.toys[2];
  if (t < 15.55) { const u = k01(t, 15.0, 15.55); at(c, v3(lerp(57, 68.2, u), 0, lerp(11, 1.7, u)), yawTo(v3(57, 0, 11), v3(68.2, 0, 1.7))); run(c, t, 15, 0.9); face(c, 'focused', t); steps(t, 15.0, 15.55, 15, (q) => v3(lerp(57, 68.2, k01(q, 15, 15.55)), 0.3, lerp(11, 1.7, k01(q, 15, 15.55)))); }
  else if (t < 16.62) { const u = ez(t, 15.55, 15.8); at(c, v3(68.2, 0, 1.7), lerp(-2.4, -Math.PI, u)); rest(c); const lean = ez(t, 15.75, 16.15) * (1 - ez(t, 16.4, 16.62)); c.torso.rotation.x = 0.55 * lean; legs(c, 0, 0, 0.08 * lean); c.root.updateMatrixWorld(true); const tp = W.toyHomeP[2].clone().add(v3(0, 0.2, 0)); if (t > 15.75) reach(c, 1, lp(side(c, 1, 0.7, 3.2, 1.0), tp, lean > 0.98 || t > 16.15 ? 1 : lean), v3(0.4, -1, 0)); A(c, 0, 0.8, 3.0, 0.9); if (t > 16.32) hold(toy, handOf(c, 1).add(v3(0, 0.1, 0)), 0, 0); face(c, 'focused', t); }
  else { const u = ez(t, 16.62, 16.95); at(c, v3(68.2, 0, 1.7), lerp(-Math.PI, -Math.PI * 0.35, u)); rest(c); const hp = side(c, 1, 0.4, 2.9, 1.7); reach(c, 1, hp); A(c, 0, 0.6, 2.8, 1.5); hold(toy, hp.clone().add(v3(0, 0.25, 0)), c.yaw + Math.PI + 0.4, 0.1); lookAtP(c, t < 17.5 ? toy.position : W.cv, 0.8); face(c, t < 17.2 ? 'happy' : 'grin', t); }
}
// 18.2-20.58: by the wall, the gift
function gift(t) {
  const c = W.kid, s = W.sk, pp = W.pp, toy = W.toys[2];
  const yaw = t < 18.5 ? Math.PI : lerp(Math.PI, 0.25, ez(t, 18.5, 18.78)); at(c, v3(0, 0, 0), yaw); rest(c);
  if (t < 18.6) { A(c, 1, 0.6, 6.2, 0.7); hold(pp, handOf(c, 1).add(v3(0, 0.25, 0)), yaw + Math.PI, -0.4); face(c, 'sad', t); }
  else { const hp = side(c, 1, 0.55, 3.3, 1.2); reach(c, 1, hp); hold(pp, hp.clone().add(v3(0, 0.15, 0)), c.yaw, 0.15); }
  // the seller walks in from the right with the plane and holds it out
  if (t < 19.25) s.root.visible = false; else { const u = k01(t, 19.25, 19.9); at(s, v3(lerp(11, 3.3, u), 0, lerp(2.4, 1.4, u)), lerp(-HP, -HP - 0.35, u)); if (u < 1) walk(s, t, 9, 0.45); else rest(s); const off = ez(t, 19.75, 20.05); const hp = lp(side(s, 1, 0.4, 3.6, 1.1), v3(1.75, 2.7, 1.45), off); reach(s, 1, hp); A(s, 0, 0.6, 2.4, 0.6); hold(toy, hp.clone().add(v3(0, 0.2, 0)), s.yaw + Math.PI + 0.3, 0.1); face(s, t < 20.2 ? 'happy' : 'grin', t); lookAtP(s, c.neck.getWorldPosition(v3()), 0.8); }
  if (t >= 18.6 && t < 20.0) { face(c, t < 19.55 ? 'sad' : 'surprised', t); c.neck.rotation.x = t < 19.5 ? 0.3 : 0; if (t > 19.5) lookAtP(c, s.neck.getWorldPosition(v3()), 0.8); }
  else if (t >= 20.0) { const u = ez(t, 20.05, 20.3); reach(c, 0, lp(side(c, 0, 0.7, 2.6, 0.6), toy.position.clone().add(v3(0, -0.15, 0)), u), v3(-0.5, -1, 0)); face(c, t < 20.3 ? 'surprised' : 'cry', t); lookAtP(c, t < 20.35 ? toy.position : s.neck.getWorldPosition(v3()), 0.8); }
}
// 20.58-: the close-up: the blue plane held up, happy tears, the title, the heart
function finalCU(t) {
  const c = W.kid, toy = W.toys[2]; at(c, v3(0, 0, 0), 0); rest(c); const lift = ez(t, 20.58, 20.9), bob = 0.05 * Math.sin(t * 4);
  const cpos = v3(0, lerp(2.7, 3.15, lift) + bob, 1.55); hold(toy, cpos.clone().add(v3(0, 0.12, 0.15)), Math.PI, -0.12, 0);
  for (const sd of [0, 1]) reach(c, sd, cpos.clone().add(v3(sd ? -0.95 : 0.95, -0.1, -0.05)), v3(c.sx[sd] * 0.8, -1, 0)); face(c, t < 21.05 ? 'cry' : 'happy', t); c.neck.rotation.x = -0.04;
  W.tearK = t >= 21.0 ? 1 : 0.6;
}

function resetFrame() {
  for (const c of [W.kid, W.sk, W.girl]) c.root.visible = false; W.pp.visible = false; W.tearK = 0;
  W.toys.forEach((p, i) => { p.position.copy(W.toyHomeP[i]); p.quaternion.copy(W.toyHomeQ[i]); p.visible = true; });
  PF.length = 0; LEAF.length = 0;
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60; let si = 0; SH.forEach((s, i) => { if (t >= s[1] - 1e-6) si = i; }); const s0 = SH[si];
  setPalm(Math.min(t, 4.7)); resetFrame(); let cm = s0[2](t); W.cv.copy(cm.pos); resetFrame(); cm = s0[2](t);
  setPalm(t < 4.77 ? 0 : t < 15 ? t : 20);
  let sh = { name: s0[0], ...cm }; { const dc = (Q.get('dc') || '').split(';').map((x) => x.split('|')).find((x) => Math.abs(+x[0] - t) < 0.004 && x[1]); const cq = dc ? dc[1] : Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, ENV);
  W.tears.forEach((d, i) => { d.visible = W.tearK > 0; if (!d.visible) return; const u = ((t * 0.55 + i * 0.5) % 1); d.position.set(d.userData.x, d.userData.y - u * 0.9, d.userData.z); d.scale.setScalar(W.tearK * (0.8 + 0.4 * Math.sin(u * Math.PI))); });
  W.scene.updateMatrixWorld(true);
  W.leaves.set(t, LEAF, 18);
  W.pufs.begin(); for (const p of PF) W.pufs.add(...p); W.pufs.end();
  { const M4 = new THREE.Matrix4(); for (let i = 0; i < 70; i++) { const x = sh.look.x + (((R1(i) * 40 + t * 0.9) % 40) - 20), y = 0.6 + ((R1(i + 1) * 14 + t * 0.35) % 14), z = sh.look.z - 8 + R1(i + 3) * 16; M4.makeTranslation(x, y + 0.3 * Math.sin(t + i), z); W.motes.setMatrixAt(i, M4); } W.motes.instanceMatrix.needsUpdate = true; W.motes.visible = s0[0] !== 'wide' && s0[0] !== 'final'; }
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t; im.uChroma.value = 0; if (Math.round(tq * 60) === Math.round(TC * 60)) { im.uImpactMode.value = 0; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, v3(KX, 7, KZ), ctx.camera); }
  const afx = { focus: 0, streak: 0, impact: 0 }; for (const [a, d, s, cx, cy] of [[TC + 0.02, 0.45, 0.6, 0.5, 0.42], [1.81, 0.35, 0.45, 0.5, 0.45], [4.0, 0.3, 0.45, 0.5, 0.38]]) if (t > a && t < a + d) Object.assign(afx, { focus: s * (1 - (t - a) / d), color: 'rgba(255,250,235,0.55)', cx, cy, inner: 0.7 }); W.afx.set(t, afx);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0), shake = Math.max(sk(TC, 0.4, 0.6), sk(TD1, 0.3, 0.35)); if (shake > 0) { const L = sh.look.clone(), d = sh.pos.distanceTo(L) * 0.012 * shake; L.x += noise1(tq * 23) * d; L.y += noise1(tq * 19 + 5) * d; sh = { ...sh, look: L }; }
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: s0[0] === 'wide' || s0[0] === 'est' ? 90 : 40, capT: t });
  // the end card
  const tk = smooth(20.95, 21.3, t); W.title.style.opacity = String(tk); W.title.style.transform = `translate(-50%, 0) scale(${0.9 + 0.1 * easeOut(tk)})`;
  const hk = k01(t, 21.5, 21.72); W.heart.style.opacity = hk > 0 ? '1' : '0'; W.heart.style.transform = `scale(${hk < 1 ? 0.2 + 0.8 * easeOut(hk) : 1 + 0.06 * Math.sin((t - 21.72) * 9)})`;
  return s0[0];
}

// ---------------- setup ----------------
function makeChar(id, sc) {
  const c = makeCharacter({ avatar: id, alti: true, caustic: false, scale: sc }); c.q = sc; W.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c);
  c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); return c;
}
export async function setup() {
  ctx = await initStage('ep944', { look: 'pro', avatars: Object.values(AV) });
  const { scene } = ctx; W.scene = scene; ctx.camera.far = 3000; ctx.camera.near = 0.3; ctx.camera.updateProjectionMatrix(); W.cv = v3(0, 5, 40);
  await loadAlti(['neutral', 'happy', 'smug', 'grin', 'laugh', 'shocked', 'scared', 'terrified', 'surprised', 'focused', 'pain', 'sad', 'cry', 'nervous', 'angry', 'blink']);
  await loadPF(PF944); U.skinGlow = 0.08;
  W.town = town(scene); scene.updateMatrixWorld(true);
  // the toys live in world space (handed around): their homes on the counter
  W.toys = W.town.toys; W.toys.forEach((p) => scene.attach(p)); W.toyHomeP = W.toys.map((p) => p.position.clone()); W.toyHomeQ = W.toys.map((p) => p.quaternion.clone());
  W.kid = makeChar(AV.kid, 0.95); W.sk = makeChar(AV.sk, 1.0); W.girl = makeChar(AV.girl, 0.74);
  { const names = []; W.kid.root.traverse((o) => { if (o.isMesh) names.push(o.name + ':' + [].concat(o.material).map((m) => m.name).join('|')); }); console.warn('ep944 kid meshes', names.join(', ')); }
  W.kid.root.traverse((o) => { if (o.isMesh && /hair/i.test(o.name + ' ' + [].concat(o.material).map((m) => m.name).join(' '))) { const ms = [].concat(o.material).map((m) => { const n = m.clone(); n.color = new THREE.Color(qn('hairc', 0x4a3c34)); return n; }); o.material = ms.length === 1 ? ms[0] : ms; } });
  W.pp = paperPlane(0.85); scene.add(W.pp);
  // tears: little drops under the kid's eyes (neck space)
  { W.kid.root.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(W.kid.neck.matrixWorld).invert(), bb = new THREE.Box3(); W.kid.head.traverse((o) => { if (o.isMesh && !/hair|acc/i.test(o.name)) { const b = new THREE.Box3().setFromObject(o); bb.union(b.applyMatrix4(inv)); } }); const cy = (bb.min.y + bb.max.y) / 2, w = bb.max.x - bb.min.x; W.tears = [0, 1, 2, 3].map((i) => { const d = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshStandardMaterial({ color: '#8fd6ff', emissive: '#4fa8e8', emissiveIntensity: 0.5, roughness: 0.1 })); d.scale.y = 1.4; d.userData = { x: (i % 2 ? 1 : -1) * w * 0.22, y: cy + 0.02, z: bb.max.z + 0.04 }; W.kid.neck.add(d); return d; }); console.warn('ep944 head', JSON.stringify(bb), 'kid', JSON.stringify(W.kid.m), 'sk', JSON.stringify(W.sk.m), 'girl', JSON.stringify(W.girl.m)); }
  // the caught angle: the trunk's underside a hand above the kid's head; the shove-back tilt that lays the crown on the ground
  { const c = W.kid; rs(c); c.root.position.set(KX, 0, KZ); c.root.updateMatrixWorld(true); const head = new THREE.Box3().setFromObject(c.head); const want = head.max.y + qn('above', 0.55); let best = 0.5, err = 1e9; const p = W.town.palm; for (let a = 0.25; a < 0.9; a += 0.002) { p.rotation.set(0, 0, -(HP - a), 'XYZ'); p.updateMatrixWorld(true); const y = trunkAt(KX).y; if (Math.abs(y - want) < err) { err = Math.abs(y - want); best = a; } } W.thc = best;
    let tb = 1.2, te = 1e9; for (let a = 0.6; a < 1.55; a += 0.005) { p.rotation.set(-a, 0, -(HP - best), 'XYZ'); p.updateMatrixWorld(true); const top = p.userData.cur.getPoint(1).applyMatrix4(p.matrixWorld); if (Math.abs(top.y - 2.6) < te) { te = Math.abs(top.y - 2.6); tb = a; } } W.tilt1 = tb; console.warn('ep944 palm caught', best.toFixed(3), 'want', want.toFixed(2), 'tilt', tb.toFixed(3)); }
  W.leaves = splashes(scene, 300, 1, { color: '#4fae32', emissive: '#000000', ei: 0, rough: 0.8, chunks: true }); W.pufs = puff(scene, 260);
  W.motes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), new THREE.MeshBasicMaterial({ color: '#fff0c8' }), 70); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes);
  { const rim = new THREE.DirectionalLight('#ffd9a8', qn('rim', 0.75)); rim.position.set(-60, 50, -110); scene.add(rim, rim.target); const bn = new THREE.DirectionalLight('#ffb98a', qn('bn', 0.4)); bn.position.set(40, -4, 60); scene.add(bn, bn.target); }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact); if (ctx.pro) ctx.pro.shutter = 0; W.afx = installActionFX(ctx);
  // the end card: "GOOD ALWAYS / comes BACK" + a red heart, and the white heart that pops
  { const stage = document.getElementById('stage'), before = document.getElementById('flash'); const d = document.createElement('div'); d.innerHTML = 'GOOD ALWAYS<br><span style="font-size:0.92em">comes BACK <span style="color:#ff2a3a;-webkit-text-stroke:12px #5a0a10">&#10084;</span></span>'; Object.assign(d.style, { position: 'absolute', left: '540px', top: '250px', width: '1000px', textAlign: 'center', fontFamily: 'ITTInter, sans-serif', fontWeight: '900', fontSize: '112px', lineHeight: '1.05', color: '#ffe23a', webkitTextStroke: '16px #5a2a08', paintOrder: 'stroke fill', textShadow: '0 8px 0 rgba(60,20,0,0.55)', opacity: '0', pointerEvents: 'none', transformOrigin: '50% 50%', zIndex: 5 }); stage.insertBefore(d, before); W.title = d;
    const h = document.createElement('div'); h.innerHTML = '&#10084;'; Object.assign(h.style, { position: 'absolute', left: '820px', top: '560px', fontSize: '190px', lineHeight: '1', color: '#ffffff', textShadow: '0 0 18px rgba(255,255,255,0.7), 0 6px 0 rgba(0,0,0,0.25)', opacity: '0', pointerEvents: 'none', transformOrigin: '50% 50%', zIndex: 5 }); stage.insertBefore(h, before); W.heart = h; }
  return expose(ctx, renderAt, 21.9, {});
}
