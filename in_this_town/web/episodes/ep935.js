// ep935: remake of From The Ground Up's "How a Painting Becomes a Secret Door" (YouTube XAdS09m5Rjk, 59.9 s, 9:16) on its own audio.
// Set: engine/paint935.js (a house cut open along z = 0). Warm amber key, vivid and clear; render --samples 1; pure in t.
//   ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { splashes } from '../engine/castle781.js';
import { puffs } from '../engine/beach873.js';
import { arrows } from '../engine/igloo915.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import * as H from '../engine/paint935.js';
import { rs, lookAtP, reach, measure, legs, sitKnees, side, face, lp3 } from '../engine/rig953.js';

const { R1, PC, HX } = H;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const QS = 0.95, AV = { you: 'farm_jake', rob: 'farm_noob' };
const CUT = 8.93, SNZ = 37.95, SNZ2 = 41.35;
const IMPACT = [{ t: CUT, mode: 1, at: () => v3(0, 5.6, -4.2) }, { t: SNZ, mode: 3, at: () => v3(1.6, 5.4, -4.2) }, { t: SNZ2, mode: 1, at: () => v3(2.5, 6, -2) }];

// ---- light: the warm amber key through the open front, a dim cool fill; the cupboard goes pitch black (a warm crack of light stays)
const EDAY = { ...DAY, ...P({ top: '#2f7fd8', horizon: '#d8e6f0', haze: '#e6e2d4', sunColor: '#ffd09c', hemiSky: '#d8dcec', hemiGround: '#a07c50' }),
  sunDir: v3(-0.36, 0.5, 0.78), sunI: qn('sun', 2.5), sunDisc: 0, hemiI: qn('hem', 0.85), amb: 0.08, envI: 0.4, exposure: qn('ex', 0.95), bloom: 0, vig: 0, saturation: qn('sat', 1.1), contrast: qn('con', 1.08), clarity: 0.15, bounce: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
function envAt(t, tq) {
  const e = { ...EDAY };
  const dk = tq >= 21.1 && tq < 24.75 ? smooth(21.25, 21.75, t) : 0; W.dk = dk;
  if (dk) { e.sunI = lerp(e.sunI, 0.0, dk); e.hemiI = lerp(e.hemiI, 0.2, dk); e.amb = lerp(e.amb, 0.02, dk); e.envI = lerp(e.envI, 0.05, dk); }
  const cr = tq >= 31.05 && tq < 33.0 ? smooth(31.1, 31.9, t) : 0; W.cr = cr;
  if (cr) { e.sunI = lerp(e.sunI, 0.5, cr); e.hemiI = lerp(e.hemiI, 0.3, cr); e.saturation = lerp(e.saturation, 0.6, cr); }
  for (const c of [CUT, SNZ, SNZ2]) if (tq > c && t < c + 0.3) e.saturation = lerp(0.2, e.saturation, smooth(c + 0.06, c + 0.3, t));
  return e;
}

// ---- acting helpers
const at = (c, p, yaw = 0) => { rs(c); c.root.visible = true; c.root.position.copy(p); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); };
const A = (c, s, x, y, z, pole) => reach(c, s, side(c, s, x, y, z), pole || v3(0, -1, 0.1));
const rest = (c) => { for (const s of [0, 1]) c.arms[s].rotation.z = 0.12 * c.sx[s]; };
const run = (c, t, cad = 13, amp = 0.8) => { const ph = t * cad; legs(c, ph, amp); const k = Math.sin(ph); c.arms[0].rotation.x = -k * amp; c.arms[1].rotation.x = k * amp; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.9 * amp; };
const k01 = (t, a, b) => clamp((t - a) / (b - a));
const ez = (t, a, b) => easeInOut(k01(t, a, b));
const eo = (t, a, b) => easeOut(k01(t, a, b));
const pop = (t, a, d = 0.28) => { const u = k01(t, a, a + d); return u <= 0 ? 0 : 1 + 0.35 * Math.sin(u * Math.PI) * (1 - u) - Math.pow(1 - u, 3); };
const cam = (x, y, z, lx, ly, lz, fov = 50) => ({ pos: v3(x, y, z), look: v3(lx, ly, lz), fov });
const wob = (t, t0, a, f = 16, d = 4) => (t > t0 ? a * Math.exp(-(t - t0) * d) * Math.cos((t - t0) * f) : 0);
let SP = [], SM = [], AR = [], PL = [], RG = [];       // per-frame lists: sparks, puffs, arrows, plaster chunks, rings
const ring = (t, c, r, t0, t1, w = 0.07) => { if (t < t0 || t > t1) return; RG.push({ c, r: r * (1 + 0.02 * Math.sin(t * 9)), w, k: eo(t, t0, t0 + 0.4) * 1.02, a: 1 - k01(t, t1 - 0.2, t1) }); };
const wave = (t, c, r1, t0, d = 0.9, w = 0.1) => { if (t < t0 || t > t0 + d) return; const u = (t - t0) / d; RG.push({ c, r: 0.4 + r1 * easeOut(u), w: w * (1 - 0.6 * u), a: 1 - u * u }); };
const IN = v3(2.6, 1.02, -4.2);                              // on the box in the cupboard
const inYaw = -Math.PI / 2;
// through the hole: a head-first dive from p0 (feet) to the box
function dive(c, t, t0, t1, p0 = v3(-4.2, 0, -4.2)) {
  // the pelvis arcs through the hole's middle; the body turns about it
  const u = k01(t, t0, t1), k = u * 0.85 + 0.15 * u * u, lay = smooth(0, 0.26, u) * (1 - smooth(0.8, 1, u)), an = 1.5 * lay, pv = v3(u < 0.8 ? lerp(p0.x, 3.8, k / 0.776) : lerp(3.8, IN.x, smooth(0.86, 1, u)), lerp(lerp(2.7, 5.5, smooth(0, 0.28, u)), 3.72, smooth(0.8, 1, u)), -4.2); at(c, v3(), Math.PI / 2);
  c.root.rotation.x = an; c.root.position.set(pv.x - 2.7 * Math.sin(an), pv.y - 2.7 * Math.cos(an), -4.2);
  for (const s of [0, 1]) { c.arms[s].rotation.x = -2.9 * lay; c.arms[s].rotation.z = 0.1 * c.sx[s]; c.legs[s].rotation.x = 0.12 * Math.sin(t * 26 + s * 3); }
}
const inside = (c, yaw = inYaw, dy = 0) => at(c, v3(IN.x, IN.y + dy, IN.z), yaw);
const PCX = (x, y, z) => v3(PC.x - z, PC.y + y, PC.z + x);      // painting-local (right, up, out) -> world
function robbersIn(t, t0, spots, kinds) {                      // the door bangs open, three robbers run in
  W.doorOpen = eo(t, t0, t0 + 0.18) * 1.75 + wob(t, t0 + 0.18, 0.12, 24, 5);
  W.robs.forEach((c, i) => { const s = t0 + 0.12 + i * 0.2, u = k01(t, s, s + 0.95), a = v3(-12.1, 0, -27), b = v3(-12.1, 0, -16.5), e = spots[i], L1 = a.distanceTo(b), L = L1 + b.distanceTo(e), d = u * L, p = d < L1 ? lp3(a, b, d / L1) : lp3(b, e, (d - L1) / (L - L1)), yaw = d < L1 ? 0 : Math.atan2(e.x - b.x, e.z - b.z);
    if (u < 1) { at(c, p, yaw); run(c, t + i * 0.13, 15, 0.85); c.torso.rotation.x = 0.16; } else { at(c, e, (kinds?.[i] ?? 0) + 0.55 * Math.sin((t - s) * 3.2 + i * 2)); legs(c, 0, 0, 0.06); for (const q of [0, 1]) A(c, q, 0.8, 3.0 + 0.2 * Math.sin(t * 8 + q), 1.0); } face(c, 'angry', t + i); });
  for (let k = 0; k < 5; k++) SM.push({ t0: t0 + 0.12 + k * 0.02, pos: v3(-13 + k * 0.6, 0.4 + k, -17), vel: v3(1.5 - k * 0.5, 1, 3), size: 1.1, grow: 2, dur: 0.6, color: '#e2cda4' });
}

// ---------------- the shots ----------------
function shots() {
  const Sx = []; const add = (name, t0, f) => { const x = { name, t0: () => t0, t1: () => 0 }; x.act = (t) => f(clamp((t - t0) / (x.t1() - t0)), t); Sx.push(x); };
  const you = () => W.you, PT = (o) => { W.pt = o; };

  // 1 "If you hide behind your painting": run, swing it open, dive through, it snaps shut
  add('run', 0, (u, t) => { const c = you(), j = 0.55, l = 1.08; if (t < j) { at(c, lp3(v3(-13.5, 0, -4.6), v3(-4.2, 0, -4.2), t / j), Math.PI / 2); run(c, t, 18, 0.95); } else if (t < l) dive(c, t, j, l); else { inside(c); rest(c); } face(c, 'scared', t);
    const op = t < 0.95 ? 1.75 * eo(t, 0.28, 0.5) : 1.75 * (1 - k01(t, 0.98, 1.16) ** 2); PT({ open: op + Math.abs(wob(t, 1.16, 0.05, 30, 9)), hinges: true, magnet: 1 }); SP.push({ t0: 1.16, at: PCX(2.4, 0, 0.4), n: 22, speed: 5, up: 4, size: 0.35, ring: false });
    return cam(-13 + u * 1.5, 6.8, 14 - u * 2, -2.6, 5.2, -5, 56); });
  // 2 "when robbers break in, you have a secret door"
  add('robbers', 1.62, (u, t) => { PT({ hinges: true, magnet: 1 }); robbersIn(t, 1.8, [v3(-13, 0, -8), v3(-9, 0, -10.5), v3(-5, 0, -8.5)]); const c = you(); inside(c, t < 3.0 ? 0.6 : 0.2); for (const s of [0, 1]) A(c, s, 1.1, 1.9, -0.1, v3(0.3, -1, 0)); face(c, t < 3.0 ? 'scared' : 'smug', t); lookAtP(c, W.cv, 0.7);
    ring(t, v3(-0.1, 5.6, -2.2), 4.4, 3.15, 4.3, 0.05); return cam(-5.2, 7.5, 34 - u * 2.5, -4.6, 6.4, -5, 50); });
  // 3 "but a painting hangs flat, and behind it there's only wall"
  add('flat', 4.35, (u, t) => { const c = you(), k = ez(t, 5.95, 6.75), lean = v3(-0.95, 2.85, -9.6); const pos = lp3(PC, lean, k).add(v3(-1.5 * Math.sin(k * Math.PI), 0.3 * Math.sin(k * Math.PI), 0)); PT({ pos, lean: 0.17 * k });
    if (t < 5.95) { at(c, v3(-4.0 + 0.3 * ez(t, 4.9, 5.2), 0, -4.4), Math.PI / 2); legs(c, 0, 0, 0.04); const p = Math.max(0, Math.sin((t - 4.95) * 13)) * (t > 4.95 && t < 5.7 ? 1 : 0); for (const s of [0, 1]) A(c, s, 0.75, 4.1, t > 4.75 ? 1.5 + 0.9 * p : 0.6); lookAtP(c, PC, 0.8); if (t > 5.2 && t < 5.9) lookAtP(c, W.cv, 0.6); face(c, t < 5.3 ? 'focused' : 'skeptic', t); }
    else if (t < 6.8) { at(c, v3(-3.9, 0, lerp(-4.4, -8.4, k)), Math.PI / 2 + 0.15); legs(c, t * 12, 0.3 * Math.sin(k * Math.PI), 0.1); for (const s of [0, 1]) reach(c, s, v3(pos.x - 0.6, pos.y - 1.0, pos.z + (s === 0 ? -1 : 1) * 2.0 * -c.sx[0]), v3(0, -1, 0)); face(c, 'focused', t); }
    else { const b = ez(t, 6.8, 7.1); at(c, v3(lerp(-3.9, -2.9, b), 0, lerp(-8.4, -4.4, b)), b < 1 ? 0.6 : Math.PI / 2); if (b < 1) legs(c, t * 14, 0.5); else { let kn = 0; for (const s of [7.2, 7.5, 7.75]) { kn = Math.max(kn, 1 - Math.abs(t - s) / 0.12); SM.push({ t0: s, pos: v3(-0.4, 4.9, -4.2 + R1(s) * 0.6), vel: v3(-2, 0.5, 0.4), size: 0.7, grow: 2, dur: 0.45, color: '#efe2c8' }); } reach(c, 1, v3(lerp(-1.2, -0.25, Math.max(0, kn)), 4.9, -4.1), v3(0, -1, 0)); A(c, 0, 0.9, 2.6, 0.3); } lookAtP(c, t > 7.75 ? W.cv : v3(0, 5, -4.2), 0.8); face(c, t > 7.4 ? 'sad' : 'surprised', t); }
    return cam(-11 + u * 0.8, 6.4, 8.5 - u * 1.6, -2.1, 4.9, -5.2, 54); });
  // 4 "So you cut through the wall"
  add('saw', 8.25, (u, t) => { PT({ pos: v3(-0.95, 2.85, -9.6), lean: 0.17 }); const c = you(); at(c, v3(-3.1, 0, -4.6), Math.PI / 2); const sw = Math.sin(t * 32), k = k01(t, 8.28, 8.85);
    const h = H.HOLE, per = [[h.z0, h.y0], [h.z0, h.y1], [h.z1, h.y1], [h.z1, h.y0], [h.z0, h.y0]]; W.sawK = k; const q = k * 4, i = Math.min(3, Math.floor(q)), f = q - i, tip = v3(0, lerp(per[i][1], per[i + 1][1], f), lerp(per[i][0], per[i + 1][0], f));
    if (t < CUT - 0.05) { const gp = v3(-1.5 + 0.45 * sw, clamp(tip.y, 2.6, 6.4), clamp(tip.z, -5.6, -3.2)); reach(c, 1, gp, v3(0, -1, 0)); A(c, 0, 0.9, 3.0, 0.8); W.saw.visible = true; W.saw.position.copy(W.handOf(c, 1)); W.saw.lookAt(W.saw.position.clone().add(v3(0, 0, 1))); W.saw.rotation.set(0, 0, 0); for (let j = 0; j < 14; j++) PL.push({ t0: 8.3 + j * 0.042, at: v3(-0.2, 5 + R1(j) * 2, -4.2 + (R1(j + 3) - 0.5) * 3), n: 8, speed: 4, up: 3, size: 0.5, ring: false }); } else { const p = 1 - k01(t, CUT + 0.1, CUT + 0.4); for (const s of [0, 1]) A(c, s, 0.7, lerp(3, 4.2, p), lerp(1, 2.4, p)); }
    face(c, t < CUT ? 'focused' : 'happy', t); lookAtP(c, v3(0, 5.5, -4.2), 0.6); const a = t - CUT; W.hole = a >= 0; if (a >= 0) { W.slab.visible = true; W.slab.position.set(0.4 + 9 * a, 5.6 + 1.5 * a - 14 * a * a, -4.2); W.slab.rotation.z = -3 * a; if (W.slab.position.y < 2.2) W.slab.visible = false; for (let j = 0; j < 12; j++) { const z = -4.2 + (R1(j) - 0.5) * 4, y = 5.6 + (R1(j + 4) - 0.5) * 5; SM.push({ t0: CUT + j * 0.008, pos: v3(-0.3, y, z), vel: v3(-5 - 4 * R1(j + 2), 2, (z + 4.2) * 2), size: 1.2, grow: 2, dur: 0.5, color: '#f2e6cc' }); } } PL.push({ t0: CUT, at: v3(-0.3, 5.6, -4.2), n: 60, speed: 9, up: 6, size: 0.9, ring: false });
    return cam(-10.5, 6.3, 5.6 - u, -1.8, 5.3, -5, 52); });
  // 5 "into the cupboard under your stairs"
  add('cupboard', 9.45, (u, t) => { PT({ pos: v3(-0.95, 2.85, -9.6), lean: 0.17 }); const c = you(); if (t < 10.0) dive(c, t, 9.4, 10.02); else { const y = ez(t, 10.05, 10.5); inside(c, lerp(Math.PI / 2, 0.35, y), 0.3 * Math.abs(wob(t, 10.02, 0.6, 12, 6))); if (t > 10.45) for (const s of [0, 1]) A(c, s, 1.6, 4.4, 0.6); else rest(c); } face(c, t < 10.1 ? 'surprised' : 'happy', t); lookAtP(c, W.cv, t > 10.4 ? 0.6 : 0); SM.push({ t0: 10.02, pos: v3(2.6, 1.3, -3), vel: v3(0, 1, 2), size: 0.9, grow: 2, dur: 0.5, color: '#e2cda4' });
    ring(t, v3(5.2, 4.6, -2), 6.2, 9.75, 11.15, 0.045); return cam(10 - u, 7.2, 25 - u * 3, 4.2, 5.4, -4, 50); });
  // 6 "and plaster over its door"
  add('plaster', 11.25, (u, t) => { PT({ pos: v3(-0.95, 2.85, -9.6), lean: 0.17 }); const c = you(), k = k01(t, 11.4, 12.4); W.pl = k; const y = lerp(0.6, 6.4, k), x = 6.1 + 0.9 * Math.sin(t * 15); at(c, v3(5.0 + 0.2 * Math.sin(t * 7), 0, -4.5), t < 12.5 ? Math.PI - 0.55 : lerp(Math.PI - 0.55, 0.3, ez(t, 12.5, 12.75))); legs(c, 0, 0, 0.12 * (1 - k)); if (t < 12.5) { const tg = v3(x, Math.min(y, 5.9), -7.0); reach(c, 1, tg, v3(0, -1, 0)); A(c, 0, 0.8, 2.6, 0.9); W.trowel.visible = true; W.trowel.position.copy(W.handOf(c, 1)).add(v3(0, 0, -0.45)); for (let j = 0; j < 16; j++) PL.push({ t0: 11.42 + j * 0.06, at: v3(6.1 + 0.9 * Math.sin((11.42 + j * 0.06) * 15), lerp(0.6, 6.4, j / 16), -7.4), n: 7, speed: 3, up: 2, size: 0.5, ring: false }); } else { A(c, 1, 0.9, 4.4, 1.1); rest(c); } face(c, t < 12.5 ? 'focused' : 'happy', t); if (t > 12.6) lookAtP(c, W.cv, 0.6);
    return cam(8.6 - u * 0.6, 5.6, 8.2 - u * 1.2, 5.2, 4.1, -6, 54); });
  // 7 "so the painting's the only way in"
  add('only', 12.9, (u, t) => { PT({}); W.hole = true; ring(t, PCX(0, 0, 1), 3.7, 13.6, 14.9, 0.05); const g = Math.sin(k01(t, 14.2, 14.7) * Math.PI); W.glint.visible = g > 0.02; W.glint.position.copy(PCX(2, 2.5, 1)); W.glint.scale.setScalar(2 * g + 0.001); return cam(-13 + u * 1.6, 6.0, -0.6, 0, 5.55, -4.2, 46); });
  // 8 "But climbing in knocks it crooked"
  add('climb', 15.1, (u, t) => { const c = you(), j = 15.72, l = 16.25; W.hole = true; if (t < 15.45) { at(c, lp3(v3(-9.5, 0, -4.4), v3(-4.2, 0, -4.2), k01(t, 15.1, 15.45)), Math.PI / 2); run(c, t, 16, 0.8); face(c, 'focused', t); } else if (t < j) { at(c, v3(-4.2, 0, -4.2), Math.PI / 2); for (const s of [0, 1]) reach(c, s, v3(-2.4, 5.0, -4.2 - c.sx[s] * 1.2), v3(0, -1, 0)); face(c, 'focused', t); } else if (t < l) dive(c, t, j, l); else { inside(c); rest(c); }
    const sw = t < l - 0.08 ? 1.35 * eo(t, 15.42, 15.7) : 1.35 * (1 - k01(t, l - 0.08, l + 0.12) ** 2), cr = t > l - 0.1 ? 0.26 * eo(t, l - 0.1, l + 0.15) + wob(t, l + 0.1, 0.22, 11, 2.6) : 0; PT({ swing: sw, crook: cr }); SM.push({ t0: l + 0.12, pos: v3(-0.5, 3, -4.2), vel: v3(-1.5, 0.5, 0.6), size: 0.8, grow: 2, dur: 0.5, color: '#efe2c8' });
    return t < 16.35 ? cam(-12.5, 6.6, 8.5, -2.4, 5.3, -4.8, 54) : cam(-10.2 + 0.6 * k01(t, 16.35, 17.1), 6.2, 1.8, -0.2, 5.6, -4.3, 50); });
  // 9 "so you hang it on a hinge"
  add('hinge', 17.1, (u, t) => { W.hole = true; const c = you(); inside(c, inYaw); A(c, 1, 1.7, 4.3, 0.5); face(c, 'happy', t); const op = 1.75 * ez(t, 18.0, 18.4); PT({ crook: 0.26 * (1 - eo(t, 17.15, 17.35)) + wob(t, 17.35, 0.05, 20, 6), open: op, hinges: true, hgk: [pop(t, 17.55), pop(t, 17.75)], magnet: 0 }); for (const [i, s] of [[0, 17.6], [1, 17.8]]) SP.push({ t0: s, at: PCX(-2.3, i ? -1.7 : 1.7, 0.6), n: 14, speed: 4, up: 3, size: 0.3, ring: false }); ring(t, PCX(-2.4, 1.7, 0.6), 1.1, 17.85, 18.5, 0.12); ring(t, PCX(-2.4, -1.7, 0.6), 1.1, 17.95, 18.5, 0.12); return cam(-10.5, 6.2, 0.6, -0.9, 5.5, -4.4, 48); });
  // 10 "and a magnet snaps it back dead straight"
  add('magnet', 18.5, (u, t) => { W.hole = true; const c = you(); inside(c, inYaw); rest(c); face(c, t < 19 ? 'happy' : 'neutral', t); const cl = 19.2, op = t < cl ? 1.75 * (1 - k01(t, 19.02, cl) ** 2) : Math.abs(wob(t, cl, 0.04, 34, 10)); PT({ open: op, hinges: true, magnet: pop(t, 18.62) }); SP.push({ t0: cl, at: PCX(2.4, 0, 0.5), n: 46, speed: 8, up: 5, size: 0.4, ring: false }); if (t > 18.75 && t < cl) for (let i = 0; i < 3; i++) wave(t, PCX(2.5, -0.1, 0.5), 1.8, 18.75 + i * 0.14, 0.4, 0.12); const lv = t > 19.9 ? pop(t, 19.95) : 0; W.level.visible = lv > 0; W.level.scale.setScalar(lv + 0.001); W.level.position.copy(PCX(0, 2.98 + 1.2 * (1 - eo(t, 19.95, 20.15)), 0.3)); W.level.rotation.y = -Math.PI / 2; ring(t, W.level.position, 1.0, 20.25, 21.0, 0.1); return cam(-10.5 + 1.2 * ez(t, 19.2, 21), 6.2 + 0.3 * u, lerp(0.6, -2.0, ez(t, 19.2, 20.8)), -0.9 * (1 - u), 5.6 + 0.5 * u, -4.2, 48); });
  // 11 "But inside it's pitch black, and you can't tell if they've gone"
  add('dark', 21.1, (u, t) => { W.hole = true; PT({ hinges: true, magnet: 1 }); const c = you(); if (t < 23.0) { inside(c, inYaw + 0.9 + 0.5 * Math.sin((t - 21.2) * 4)); for (const s of [0, 1]) A(c, s, 0.6, 3.7 + 0.3 * Math.sin(t * 5 + s * 2), 1.9); face(c, t < 22 ? 'surprised' : 'scared', t); } else { const e = ez(t, 23.05, 23.4); inside(c, lerp(inYaw + 0.9, 0.15, e)); c.root.position.x -= 0.45 * e; c.neck.rotation.z = 0.25 * e; A(c, 0, 0.3, 4.6, 0.2); A(c, 1, 0.9, 3.6, 0.6); face(c, 'nervous', t); }
    return cam(8.2 - u, 6.0, 9.2 - u * 1.2, 2.9, 5.0, -4.4, 52); });
  // 12 "So you cut the eyes out of the old man in the painting and peek through"
  const PCAM = (u, z = 0) => cam(-7.8 + u * 0.4 + z, 6.05, -3.4, 0, 5.75, -4.2, 46);
  add('eyes', 24.75, (u, t) => { W.hole = true; const a = [25.55, 25.95], E = H.EYE; const cut = a.map((x) => t > x); PT({ hinges: true, magnet: 1, cut, peek: eo(t, 27.35, 27.5), look: [0.55 * Math.sin((t - 27.35) * 6), 0] }); for (const [i, s] of [[0, -1], [1, 1]]) { const t0 = i ? 25.58 : 25.05, u2 = k01(t, t0, a[i]); if (u2 > 0 && u2 < 1) { const an = u2 * 6.28 + 1.57; W.knife.visible = true; W.knife.position.copy(PCX(s * E.x + Math.cos(an) * E.rx, E.y + Math.sin(an) * E.ry, 0.42 + 0.1 * Math.sin(t * 50))); } const f = t - a[i]; W.chip[i].visible = f > 0 && f < 1; W.chip[i].position.copy(PCX(s * (E.x + 0.9 * f), E.y + 2.2 * f - 8 * f * f, 0.5 + 3 * f)); W.chip[i].rotation.set(f * 9, -Math.PI / 2, f * 6); PL.push({ t0: a[i], at: PCX(s * E.x, E.y, 0.5), n: 10, speed: 2.5, up: 2, size: 0.25, ring: false }); }
    return PCAM(u); });
  // 13 "But now he has two black holes for eyes, which is creepy even for him"
  add('holes', 28.4, (u, t) => { W.hole = true; PT({ hinges: true, magnet: 1, cut: [1, 1], peek: 0 }); ring(t, PCX(-0.5, 0.42, 0.5), 0.75, 29.4, 30.8, 0.1); ring(t, PCX(0.5, 0.42, 0.5), 0.75, 29.6, 30.8, 0.1); const k = ez(t, 31.1, 32.6); return t < 30.9 ? PCAM(1) : cam(lerp(-7.2, -4.5, k), 6.05, -4.0, 0, 5.8, -4.2, 46); });
  // 14 "So you paint his eyes on two flaps and flip them up only to peek"
  add('flaps', 33.0, (u, t) => { W.hole = true; const dr = [34.2, 34.42], up = [35.15, 35.35], dn = 36.45; const fl = t < dr[0] ? null : [0, 1].map((i) => { const a = eo(t, dr[i], dr[i] + 0.16); let th = 2.5 * (1 - a) + Math.abs(wob(t, dr[i] + 0.16, 0.25, 22, 6)) * (a >= 1 ? 1 : 0); th = Math.max(th, 2.45 * eo(t, up[i], up[i] + 0.16) * (1 - eo(t, dn, dn + 0.12))); return th; }); PT({ hinges: true, magnet: 1, cut: [1, 1], flap: fl, peek: t > 35.1 ? 1 : 0, look: [0.6 * Math.sin((t - 35.5) * 7) * k01(t, 35.5, 35.7), 0] });
    if (t < 34.2) { const s = t < 33.6 ? -1 : 1, b = PCX(s * 1.25, 0.6, 1.2); W.brush.visible = W.card[0].visible = W.card[1].visible = true; W.card.forEach((m, i) => { const q = i ? 1 : -1; m.position.copy(PCX(q * 0.85, 1.25 + 0.06 * Math.sin(t * 4 + i), 1.2)); m.scale.setScalar(pop(t, 33.05 + i * 0.1) * 1.7 + 0.001); m.userData.ink.visible = t > (i ? 33.75 : 33.3); }); W.brush.position.copy(PCX(s * 1.0 + 0.3 * Math.sin(t * 24) + 0.2, 0.75 + 0.12 * Math.cos(t * 19), 1.6)); W.brush.rotation.set(0.5, 0, 0.35); void b; }
    return PCAM(0.3 + u * 0.5); });
  // 15 "But the dust makes you sneeze"
  add('dust', 36.9, (u, t) => { W.hole = true; PT({ hinges: true, magnet: 1, cut: [1, 1], flap: [0, 0] }); const c = you(); for (let i = 0; i < 26; i++) SM.push({ t0: 36.5 + i * 0.07, pos: v3(1.7 + R1(i) * 2.2, 8.2 - R1(i + 1), -4.2 + (R1(i + 2) - 0.2) * 2), vel: v3((R1(i + 3) - 0.5) * 0.8, -2.1, 0.5), size: 0.22 + 0.25 * R1(i + 4), grow: 1.6, dur: 1.5, color: i % 2 ? '#d6c19a' : '#c2ab84' }); const wu = ez(t, 37.3, 37.85), sn = t > SNZ ? Math.exp(-(t - SNZ) * 2.4) : 0; inside(c, inYaw + 0.75); c.torso.rotation.x = -0.38 * wu * (t < SNZ - 0.04 ? 1 : 0) + 0.75 * sn; c.neck.rotation.x = -0.45 * wu * (t < SNZ - 0.04 ? 1 : 0) + 0.3 * sn; if (t < SNZ - 0.04) A(c, 1, 0.15, lerp(2.8, 4.5, wu), lerp(0.8, 1.2, wu)); else for (const s of [0, 1]) A(c, s, 1.2, 2.2, -0.8, v3(0, -1, -1)); face(c, t < 37.35 ? 'suspicious' : t < SNZ - 0.04 ? 'pain' : 'shocked', t);
    const m = v3(1.7, 5.1, -3.6); if (t > SNZ - 0.01) { for (let i = 0; i < 26; i++) SM.push({ t0: SNZ + i * 0.006, pos: m.clone(), vel: v3(-5 + (R1(i) - 0.3) * 9, (R1(i + 1) - 0.4) * 8, 3 + 5 * R1(i + 2)), size: 0.7 + R1(i + 5) * 0.5, grow: 2.4, dur: 0.6, color: i % 3 ? '#fff6e4' : '#d8c8a4' }); } WATER.push({ t0: SNZ, at: m, n: 40, speed: 8, up: 4, size: 0.5, ring: false }); for (let i = 0; i < 3; i++) wave(t, m, 6, SNZ + 0.02 + i * 0.12, 0.6, 0.07); return t < SNZ ? cam(8.0, 6.2, 8.2 - u, 2.6, 5.4, -4.2, 50) : cam(8.6, 6.4, lerp(9, 16, eo(t, SNZ, 38.55)), 2.8, 5.5, -4.2, 52); });
  // 16 "and inside a hollow wall it sounds like the whole house sneezed"
  add('house', 38.55, (u, t) => { W.hole = true; PT({ hinges: true, magnet: 1, cut: [1, 1], flap: [0, 0].map((x, i) => Math.abs(wob(t, 39.2 + i * 0.05, 0.9, 12, 3)) + (t > SNZ2 ? Math.abs(wob(t, SNZ2, 1.6, 14, 2.4)) : 0)) }); const c = you(); inside(c, inYaw + 0.9); for (const s of [0, 1]) A(c, s, 0.2, 4.3, 1.0); face(c, 'scared', t); let sq = wob(t, 39.2, 0.02, 18, 3) - wob(t, 39.75, 0.02, 18, 3); const ant = smooth(40.75, 41.25, t) * (t < SNZ2 ? 1 : 0); sq += ant * 0.075 + (t > SNZ2 ? -0.1 * Math.exp(-(t - SNZ2) * 5) * Math.cos((t - SNZ2) * 22) : 0); W.sq = sq; W.lean = -0.03 * ant + (t > SNZ2 ? 0.035 * Math.exp(-(t - SNZ2) * 4) * Math.cos((t - SNZ2) * 18) : 0);
    const o = v3(2.6, 5.5, -2); for (const s of [39.1, 39.65, 40.2]) wave(t, o, 24, s, 1.0, 0.06); for (const s of [SNZ2, SNZ2 + 0.12, SNZ2 + 0.24]) wave(t, o, 46, s, 0.95, 0.05); for (let i = 0; i < 44; i++) { const a = R1(i) * 6.28, x = lerp(-24, 29, R1(i + 2)), top = i % 2; SM.push({ t0: SNZ2 + 0.008 * i, pos: top ? v3(x, 32 - Math.abs(x - 2.5) * 0.42, 1.2) : v3(i % 4 === 1 ? -23 : 28, 2 + R1(i + 6) * 16, 1), vel: v3(Math.cos(a) * 6 + (x > 2 ? 6 : -6), 7 + 5 * R1(i + 3), 4), size: 3.2, grow: 2.2, dur: 0.85, color: i % 3 ? '#f7ead0' : '#d9c29a' }); } for (let i = 0; i < 8; i++) SM.push({ t0: SNZ2 + i * 0.03, pos: v3(17, 35, -9), vel: v3((R1(i) - 0.5) * 8, 22, 0), size: 4, grow: 2.2, dur: 0.9, color: '#efe0c4' });
    W.birds = t; return cam(2.5, 14, 108 - u * 4, 2.5, 16, 0, 50); });
  // 17 "So you staple old duvets over every wall"
  const duv = (t) => ({ back: ez(t, 42.45, 43.0), left: ez(t, 42.95, 43.45), floor: ez(t, 43.5, 44.0), top: ez(t, 44.05, 44.55) });
  add('staple', 42.3, (u, t) => { W.hole = true; PT({ hinges: true, magnet: 1, cut: [1, 1], flap: [0, 0] }); W.dv = duv(t); const c = you(), ph = t < 43.0 ? 0 : t < 43.5 ? 1 : t < 44.05 ? 2 : 3, tg = [v3(4.8, 5.4, -6.9), v3(1.6, 5.4, -2.2), v3(5.6, 1.4, -4), v3(4.6, 7.4, -4)][ph]; at(c, ph === 1 ? v3(3.6, 0.2, -2.6) : v3(4.4, 0.2, -4.4), [Math.PI, -Math.PI / 2, 0.9, 0.4][ph]); legs(c, 0, 0, ph === 2 ? 0.5 : 0); reach(c, 1, tg, v3(0, -1, 0.2)); A(c, 0, 0.9, 2.8, 0.7); W.stapler.visible = true; W.stapler.position.copy(W.handOf(c, 1)); W.stapler.rotation.set(0, c.root.rotation.y, 0); face(c, 'focused', t); if (ph === 3) lookAtP(c, W.cv, 0.6); for (let i = 0; i < 11; i++) { const s = 42.5 + i * 0.19, q = s < 43 ? v3(2.5 + (i % 3) * 3, 3 + (i % 2) * 2, -7.3) : s < 43.5 ? v3(1.7, 4 + i % 3, -1.5) : s < 44.05 ? v3(4 + (i % 3) * 3, 0.5, -1.5) : v3(3 + (i % 3) * 2, 7 - (i % 3), -1); SP.push({ t0: s, at: q, n: 7, speed: 4, up: 3, size: 0.3, ring: false }); }
    return cam(11 - u, 7.0, 21 - u * 2, 5, 5.1, -4, 50); });
  // 18 "because soft things soak up sound"
  add('soft', 44.9, (u, t) => { W.hole = true; PT({ hinges: true, magnet: 1, cut: [1, 1], flap: [0, 0] }); W.dv = { back: 1, left: 1, floor: 1, top: 1 }; const c = you(); inside(c, 0.35); const sh = (t * 1.7) % 1; if (t < 46.2) { for (const s of [0, 1]) A(c, s, 1.05, 4.0, 0.75); face(c, 'shocked', t); c.root.position.y += 0.06 * Math.sin(t * 30); for (let i = 0; i < 4; i++) { const t0 = 45.0 + i * 0.38; if (t > t0 && t < t0 + 0.55) { const q = (t - t0) / 0.55; RG.push({ c: v3(2.6, 5.0, -2), r: 0.6 + 2.0 * easeOut(q), w: 0.1 * (1 - q), a: (1 - q) * 0.95 }); } } } else { A(c, 1, 0.15, 4.5, 1.15); A(c, 0, 0.9, 2.6, 0.4); face(c, 'smug', t); } void sh; lookAtP(c, W.cv, 0.6); return cam(8.4, 6.4, 13 - u * 2, 3.6, 4.9, -4, 50); });
  // 19 "But now it's as hot as a sleeping bag" / "and you smell like a gym sock"
  add('hot', 47.1, (u, t) => { W.hole = true; PT({ hinges: true, magnet: 1, cut: [1, 1], flap: [0, 0] }); W.dv = { back: 1, left: 1, floor: 1, top: 1 }; W.heat = ez(t, 47.1, 47.8); const c = you(), bag = t >= 48.15 && t < 49.2, so = t >= 49.95;
    if (so) { inside(c, 0.5 + 0.1 * Math.sin(t * 5)); W.sock.visible = true; W.sock.position.set(IN.x, IN.y, IN.z); W.sock.rotation.y = 1.25; for (const s of [0, 1]) { c.arms[s].rotation.x = 0; c.arms[s].rotation.z = -0.1 * c.sx[s]; } W.hideLimbs = true; face(c, 'pain', t); lookAtP(c, W.cv, 0.5); } else if (bag) { inside(c, 0.5 + 0.12 * Math.sin(t * 9)); W.bag.visible = true; W.bag.position.copy(c.root.position); W.bag.rotation.y = c.root.rotation.y; W.bag.scale.set(pop(t, 48.15), 1, pop(t, 48.15)); W.hideLimbs = true; face(c, 'nervous', t); lookAtP(c, W.cv, 0.5); } else { inside(c, 0.5); c.torso.rotation.x = 0.12; if (t < 49) { A(c, 1, 0.6, 4.6 + 0.4 * Math.sin(t * 22), 1.1); A(c, 0, 0.9, 2.4, 0.3); face(c, 'nervous', t); } else { A(c, 1, 0.1, 4.0, 1.1); A(c, 0, 1.4, 4.4 + 0.5 * Math.sin(t * 18), 0.9); face(c, 'pain', t); } lookAtP(c, W.cv, 0.6); }
    if (t < 49.25) { for (let i = 0; i < 5; i++) AR.push({ pts: [v3(1.8 + i * 1.5, 1.4, -2), v3(2.0 + i * 1.4, 4, -2), v3(1.7 + i * 1.4, 6.6 - i * 0.6, -2)], t0: 47.2 + i * 0.05, t1: 49.2, count: 2, speed: 3.4, size: 0.9 }); for (let i = 0; i < 14; i++) SM.push({ t0: 47.2 + i * 0.13, pos: v3(2.6 + (R1(i) - 0.5) * 1.5, 5.6, -3.1), vel: v3((R1(i + 1) - 0.5) * 2, -2, 0.5), size: 0.32, grow: 1, dur: 0.7, color: '#9adcff' }); } else for (let i = 0; i < 34; i++) SM.push({ t0: 49.1 + i * 0.055, pos: v3(2.6 + (R1(i) - 0.5) * 3.4, 1.6 + R1(i + 1) * 3.4, -3.4 + R1(i + 2) * 1.4), vel: v3((R1(i + 3) - 0.5) * 2.4, 2.2, 0.8), size: 0.5 + R1(i + 4) * 0.4, grow: 2.2, dur: 1.0, color: i % 2 ? '#a5c83e' : '#86ac34' });
    return cam(7.2 - u * 0.4, 6.2, 8.4 - u * 0.8, 3.0, 4.9, -4.2, 52); });
  // 20 "So you leave a gap along the top of the frame because hot air rises"
  add('gap', 51.0, (u, t) => { W.hole = true; W.dv = { back: 1, left: 1, floor: 1, top: 1 }; W.heat = 0.6; PT({ hinges: true, magnet: 1, cut: [1, 1], flap: [0, 0], lean: -0 + 0.17 * eo(t, 51.5, 51.75) + wob(t, 51.75, 0.03, 18, 5) }); ring(t, PCX(0, 2.9, 0.6), 1.9, 52.0, 53.2, 0.07); if (t > 53.2) for (const z of [-5.4, -4.2, -3.0]) AR.push({ pts: [v3(1.2, 7.0, z), v3(-0.35, 8.5, z), v3(-0.9, 9.5, z), v3(-3.4, 10.0, z), v3(-7.5, 10.1, z)], t0: 53.3, t1: 55.1, count: 4, speed: 5.5, size: 1.3 }); for (let i = 0; i < 16; i++) SM.push({ t0: 53.3 + i * 0.12, pos: v3(-0.5, 8.4, -5.8 + R1(i) * 3.2), vel: v3(-1.6, 2.0, 0), size: 0.7, grow: 2, dur: 0.7, color: '#ffe0b8' }); const c = you(); inside(c, inYaw); rest(c); face(c, 'happy', t); return cam(-8.6 - 1.2 * ez(t, 53, 54.5), 6.4, 4.2, -0.8, 6.4, -4.2, 52); });
  // 21 "Then the robbers come back"
  const INS = (t, f) => { const c = you(); inside(c, inYaw + 0.5); for (const s of [0, 1]) A(c, s, 0.5, 4.0, 0.9); face(c, f, t); };
  add('back', 55.15, (u, t) => { W.hole = true; W.dv = { back: 1, left: 1, floor: 1, top: 1 }; W.heat = 0.3; PT({ hinges: true, magnet: 1, cut: [1, 1], flap: [0, 0], lean: 0.17 }); robbersIn(t, 55.25, [v3(-13.5, 0, -7), v3(-9.2, 0, -10.5), v3(-5, 0, -8)]); INS(t, 'scared'); return cam(-5.2, 7.5, 34 - u * 2, -4.6, 6.4, -5, 50); });
  // 22 "They search every room": the sofa, then upstairs
  add('sofa', 56.75, (u, t) => { W.hole = true; W.dv = { back: 1, left: 1, floor: 1, top: 1 }; PT({ hinges: true, magnet: 1, cut: [1, 1], flap: [0, 0], lean: 0.17 }); W.doorOpen = 1.75; const [a, b, d] = W.robs; W.sofa.rotation.x = 0; const lift = 0.5 * Math.abs(Math.sin((t - 56.75) * 6)); W.sofa.position.y = 0; W.sofa.rotation.z = -lift * 0.5; at(a, v3(-16.0, 0, -6.2), -Math.PI / 2); a.torso.rotation.x = 0.35; for (const s of [0, 1]) A(a, s, 0.8, 2.0 + 1.6 * lift, 1.8); face(a, 'angry', t); at(b, v3(-12.4, 0, -11.5), 0.9 * Math.sin(t * 6)); for (const s of [0, 1]) A(b, s, 1.0, 4.4, 0.9); face(b, 'suspicious', t); at(d, v3(-8.2, 0, -6.6), 0.4); d.torso.rotation.x = 0.55; legs(d, 0, 0, 0.25); A(d, 1, 0.4, 1.2, 1.8); A(d, 0, 0.4, 1.2, 1.8); face(d, 'focused', t); for (let i = 0; i < 4; i++) { const t0 = 56.7 + i * 0.2, k = t - t0, m = W.cush[i]; m.visible = k > 0 && k < 0.9; m.position.set(-18 + 9 * k, 3 + 9 * k - 14 * k * k, -6 + (i - 1.5) * 3 * k); m.rotation.set(k * 6, k * 5, i); if (m.position.y < 0.4) m.visible = false; } return cam(-10.2, 5.8, 17 - u, -13, 4.3, -6, 56); });
  add('upstairs', 57.5, (u, t) => { W.hole = true; W.dv = { back: 1, left: 1, floor: 1, top: 1 }; PT({ hinges: true, magnet: 1, cut: [1, 1], flap: [0, 0], lean: 0.17 }); W.doorOpen = 1.75; const y = HX.f2, [a, b] = W.robs; at(a, v3(-8.8, y, -5.6), Math.PI + 0.35); a.torso.rotation.x = 0.8; legs(a, 0, 0, 0.35); for (const s of [0, 1]) A(a, s, 0.6, 1.5, 1.8); face(a, 'focused', t); const x = lerp(-15, -4.5, u); at(b, v3(-13.6, y, -8.5), 0.5 * Math.sin(t * 8)); for (const s of [0, 1]) A(b, s, 1.2, 4.6 + 0.5 * Math.sin(t * 12 + s), 0.9); face(b, 'angry', t); void x; for (let i = 0; i < 12; i++) SM.push({ t0: 57.4 + i * 0.06, pos: v3(-8.5 + (R1(i) - 0.5) * 3, y + 2.6, -9), vel: v3((R1(i + 1) - 0.5) * 6, 7, 3), size: 0.5, grow: 1.4, dur: 0.8, color: '#fffaf0' }); return cam(-9.6, y + 5.2, 12 - u * 1.2, -10.4, y + 3.6, -7, 54); });
  // 23 "and walk right past the painting": his eyes follow them
  add('past', 58.2, (u, t) => { W.hole = true; W.dv = { back: 1, left: 1, floor: 1, top: 1 }; const f = eo(t, 58.3, 58.45), c = [0, 1, 2].map((i) => lerp(-13.5 - i * 4.2, 2.2 - i * 4.2, k01(t, 58.2, 59.6))); const z = c[0], yw = clamp((z + 4.2) * 0.2, -0.6, 0.6), wink = t > 59.55 ? 0 : 2.45; PT({ hinges: true, magnet: 1, cut: [1, 1], peek: 1, flap: [2.45 * f, Math.min(2.45 * f, t > 59.5 ? lerp(2.45, 0, eo(t, 59.5, 59.58)) : 9)], look: [yw, 0], lean: 0.17 }); void wink; W.robs.forEach((r, i) => { at(r, v3(-3.4, 0, c[i]), 0); legs(r, (t + i * 0.2) * 9, 0.6); r.arms[0].rotation.x = 0.5 * Math.sin((t + i * 0.2) * 9); r.arms[1].rotation.x = -r.arms[0].rotation.x; face(r, i === 1 ? 'suspicious' : 'angry', t + i); lookAtP(r, v3(-9, 5, r.root.position.z + 5), 0.4); }); return cam(-11.2 + u * 0.8, 6.0, -3.0, -0.6, 5.5, -4.2, 52); });
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur; return Sx;
}
let WATER = [];

function resetFrame() {
  for (const c of [W.you, ...W.robs]) c.root.visible = false;
  for (const o of [W.saw, W.trowel, W.knife, W.brush, W.stapler, W.level, W.glint, W.bag, W.sock, W.slab, ...W.chip, ...W.card, ...W.cush]) o.visible = false;
  Object.assign(W, { doorOpen: 0, hole: false, pl: null, dv: {}, heat: 0, sq: 0, lean: 0, sawK: 0, hideLimbs: false, birds: null, pt: {} });
  W.sofa.rotation.set(0, Math.PI / 2, 0); W.sofa.rotation.order = 'ZYX'; SP = []; SM = []; AR = []; PL = []; RG = []; WATER = [];
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  const sh0 = W.shots.reduce((a, x) => (t >= x.t0() - 1e-6 ? x : a), W.shots[0]);
  resetFrame();
  W.camNow = sh0.act(t); W.cv.copy(W.camNow.pos); resetFrame(); W.camNow = sh0.act(t);      // twice: the looks need the camera
  // ---- the set's state
  const holed = W.hole || t >= CUT; W.w.wall0.visible = !holed; W.w.wall1.visible = holed;
  if (sh0.name === 'run' || sh0.name === 'robbers') { W.w.wall0.visible = false; W.w.wall1.visible = true; }
  W.pt2.set(W.pt); W.w.door.rotation.y = W.doorOpen;
  const pk = W.pl != null ? W.pl : t >= 12.4 || t < 4.35 ? 1 : 0; W.w.plaster.visible = pk > 0; W.w.plP.constant = lerp(0, 7, pk); W.w.cdoor.visible = pk < 1;
  W.w.junk.visible = t < 42.3; W.w.step.visible = true; W.w.duvet.set(W.dv);
  W.sawLine.forEach((m, i) => { const k = clamp(W.sawK * 4 - i); m.visible = W.sawK > 0 && k > 0.01 && t < CUT; m.scale.x = Math.max(0.01, k); });
  W.w.hs.scale.y = 1 + W.sq; W.w.hs.rotation.z = W.lean; W.you.root.position.y *= 1 + W.sq; W.pt2.root.position.y = W.pt2.root.position.y * (1 + W.sq);
  for (const g of [...W.you.arms, ...W.you.legs]) g.visible = !W.hideLimbs;
  W.lampL.intensity = lerp(22, 0, W.dk0 || 0) + W.heat * 16; W.lampL.color.set(W.heat > 0.02 ? '#ff8a3c' : '#ffc070');
  applyEnv(ctx, envAt(t, tq)); W.lampL.intensity = W.dk ? 22 * (1 - W.dk) : W.lampL.intensity; W.crack.intensity = W.dk * 7; for (const l of W.roomL) l.intensity = l.userData.i * (1 - W.dk) * (1 - 0.8 * (W.cr || 0)); W.spook.intensity = (W.cr || 0) * 26 * (1 + 0.15 * Math.sin(t * 31)); W.rimL.intensity = 0.7 * (1 - W.dk);
  W.scene.updateMatrixWorld(true);
  let sh = { name: sh0.name, ...W.camNow };
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cm = ctx.camera; cm.position.copy(sh.pos); cm.fov = sh.fov; cm.updateProjectionMatrix(); cm.lookAt(sh.look); cm.updateMatrixWorld();
  if (ctx.sky.mesh) ctx.sky.mesh.position.set(sh.pos.x, 0, sh.pos.z);
  W.sparks.set(t, SP, 26); W.chunks.set(t, PL, 26); W.drops.set(t, WATER, 26); W.smoke.set(t, SM); W.warmA.set(t, AR, cm); W.rings.set(RG, cm);
  W.clouds.position.x = t * 0.35;
  // dust in the warm light
  { const M = new THREE.Matrix4(); for (let i = 0; i < 70; i++) { const x = sh.look.x + (((R1(i) * 24 + t * 0.6) % 24) - 12), y = ((R1(i + 1) * 12 + t * (0.1 + 0.2 * R1(i + 2))) % 12) + 0.3, z = lerp(sh.look.z - 8, sh.look.z + 8, R1(i + 3)); const ds = clamp((sh.pos.distanceTo(v3(x, y, z)) - 5) / 6); M.makeScale(ds, ds, ds); M.setPosition(x, y + 0.3 * Math.sin(t + i), z); W.motes.setMatrixAt(i, M); } W.motes.instanceMatrix.needsUpdate = true; W.motes.visible = !W.dk && sh0.name !== 'house'; }
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t; im.uChroma.value = 0; const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq === Math.round(e.t * 60)) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, e.at(), cm); }
  const afx = { focus: 0, streak: 0, impact: 0 }; const fl = (a, d, s, cx = 0.5, cy = 0.45) => { if (t > a && t < a + d) Object.assign(afx, { focus: s * (1 - (t - a) / d), color: 'rgba(255,250,235,0.5)', cx, cy, inner: 0.65 }); };
  fl(1.18, 0.35, 0.4); fl(CUT + 0.02, 0.4, 0.7); fl(19.2, 0.4, 0.5); fl(SNZ + 0.02, 0.5, 0.9); fl(SNZ2 + 0.02, 0.6, 0.9); W.afx.set(t, afx);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0); const shake = Math.max(sk(1.92, 0.25, 0.3), sk(CUT, 0.3, 0.6), sk(19.2, 0.25, 0.4), sk(SNZ, 0.5, 0.9), sk(39.2, 0.3, 0.25), sk(SNZ2, 0.7, 0.8));
  if (shake > 0) { const L = sh.look.clone(), d = sh.pos.distanceTo(L) * 0.012 * shake; L.x += noise1(tq * 23) * d; L.y += noise1(tq * 19 + 5) * d; sh = { ...sh, look: L }; }
  frame(ctx, t, sh, { steady: true, shake: 0, flash: 0, shadowSpan: sh0.name === 'house' ? 110 : 60, capT: t });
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
function makeChar(id) {
  const c = makeCharacter({ avatar: id, alti: true, caustic: false, scale: QS }); c.q = QS; W.scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c);
  c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); return c;
}
export async function setup() {
  ctx = await initStage('ep935', { look: 'pro', avatars: [AV.you, AV.rob] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 6000; camera.near = 0.1; camera.updateProjectionMatrix(); renderer.localClippingEnabled = true; W.cv = v3(0, 5, 40);
  Object.assign(ctx.cap.style, { fontSize: '88px', top: '1400px', webkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.45)', letterSpacing: '0px', fontWeight: '900', color: '#ffffff' }); ctx.capFade = false;
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'sad', 'angry', 'scared', 'pain', 'grin', 'suspicious', 'blink']);
  await loadPF(H.PF935); U.skinGlow = 0.1;
  W.w = H.house(scene, pf, pfMany); W.sofa = W.w.sofa; W.slab = W.w.slab; W.pt2 = H.painting(scene);
  W.you = makeChar(AV.you); W.robs = [0, 1, 2].map(() => { const c = makeChar(AV.rob); dressRobber(c); return c; });
  W.handOf = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa, 0)); };
  // props
  W.saw = H.saw(); W.trowel = H.trowel(); W.knife = H.knife(); W.knife.rotation.y = -Math.PI / 2; W.knife.scale.setScalar(2.2); W.stapler = H.stapler(); W.level = H.level(); W.bag = H.sleepingBag(); W.sock = H.sock(); scene.add(W.saw, W.trowel, W.knife, W.stapler, W.level, W.bag, W.sock);
  W.brush = new THREE.Group(); { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.4, 10), MS({ color: '#8a5428' })), f = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.3, 12), MS({ color: '#c9ced4', metalness: 0.9, roughness: 0.3 })), b = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 12), MS({ color: '#2f5f8c' })); h.position.y = -0.9; b.position.y = 0.3; W.brush.add(h, f, b); } scene.add(W.brush);
  const eyeDisc = (blank) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#dba27a'; g.beginPath(); g.ellipse(128, 128, 124, 94, 0, 0, 7); g.fill(); if (!blank) { for (const [a, b, col] of [[106, 72, '#fbf3e2'], [58, 58, '#5a7a94'], [32, 32, '#141010']]) { g.fillStyle = col; g.beginPath(); g.ellipse(128, 134, a, b, 0, 0, 7); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(112, 118, 14, 0, 7); g.fill(); } const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; return new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), MS({ map: x, alphaTest: 0.5, side: THREE.DoubleSide })); };
  W.chip = [eyeDisc(), eyeDisc()]; scene.add(...W.chip); W.card = [0, 1].map(() => { const g = new THREE.Group(), b = eyeDisc(true), i = eyeDisc(); i.position.z = 0.01; g.add(b, i); g.userData.ink = i; g.rotation.y = -Math.PI / 2; scene.add(g); return g; });
  W.cush = [0, 1, 2, 3].map((i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.6, 1.7), MS({ color: ['#f0a83c', '#c8503a', '#3f86c6', '#f6d98a'][i], roughness: 0.95 })); m.castShadow = true; scene.add(m); return m; });
  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 9 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); W.glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false, depthWrite: false, fog: false })); W.glint.renderOrder = 30; scene.add(W.glint); }
  // the saw's cut line on the wallpaper
  { const h = H.HOLE, lm = new THREE.MeshBasicMaterial({ color: '#2a1a10' }), seg = [[h.z0, h.y0, 4.4, Math.PI / 2], [h.z0, h.y1, 3.5, 0], [h.z1, h.y1, 4.4, -Math.PI / 2], [h.z1, h.y0, 3.5, Math.PI]]; W.sawLine = seg.map(([z, y, L, a]) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.12, 0.02).translate(L / 2, 0, 0), lm); g.position.set(-0.04, y, z); g.rotation.set(0, -Math.PI / 2, a); g.rotation.order = 'YXZ'; g.add(m); scene.add(g); return g; }); }
  // wall pictures: the TOY FAN TV card and song covers
  { const tl = new THREE.TextureLoader(), card = document.createElement('canvas'); card.width = 512; card.height = 256; const g = card.getContext('2d'); g.fillStyle = '#23486a'; g.fillRect(0, 0, 512, 256); g.strokeStyle = '#ffd27a'; g.lineWidth = 14; g.strokeRect(12, 12, 488, 232); g.fillStyle = '#fff2d8'; g.font = '900 88px ITTInter, Arial Black'; g.textAlign = 'center'; g.fillText('TOY FAN', 256, 116); g.fillStyle = '#ffb63c'; g.fillText('TV', 256, 210); const ct = new THREE.CanvasTexture(card); ct.colorSpace = THREE.SRGBColorSpace;
    const pic = (tx, w, h, x, y, z) => { H.box(w + 0.3, h + 0.3, 0.16, MS({ color: '#6b4020' }), x, y, z, W.w.hs); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), MS({ map: tx })); m.position.set(x, y, z + 0.1); W.w.hs.add(m); }; pic(ct, 2.6, 1.3, -1.7, 6.6, HX.d + 0.12); let i = 0; for (const f of ['llamacorn.jpg', 'roblox_song.jpg']) { const x = await tl.loadAsync(`/web/assets/eggs/${f}`); x.colorSpace = THREE.SRGBColorSpace; pic(x, 2.6, 2.6, -10.2 + i * 3.6, 18.4, HX.d + 0.12); pic(x, 2.4, 2.4, 5 + i++ * 3.4, 6.2, HX.d + 0.12); } }
  // clouds
  W.clouds = new THREE.Group(); { const g = new THREE.IcosahedronGeometry(1, 3), m = new THREE.MeshStandardMaterial({ color: '#fffaf2', roughness: 1, emissive: '#ffe8cc', emissiveIntensity: 0.25 }); for (const [x, y, z, s] of [[-60, 78, -160, 9], [50, 92, -180, 11], [0, 120, -220, 12], [100, 70, -200, 10]]) for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(g, m); b.position.set(x + (i - 2.5) * s * 0.75, y + R1(i + x) * s * 0.4, z); b.scale.set(s * (0.8 + 0.4 * R1(i)), s * (0.5 + 0.3 * R1(i + 2)), s * 0.6); W.clouds.add(b); } } scene.add(W.clouds);
  // effects, lights
  W.sparks = splashes(scene, 400, 1, { color: '#ffb030', emissive: '#ff7a10', ei: 1.0, rough: 0.5 }); W.chunks = splashes(scene, 400, 1, { color: '#efe2c6', emissive: '#000000', ei: 0, rough: 0.95, chunks: true }); W.drops = splashes(scene, 200, 1, {}); W.smoke = puffs(scene, 320); W.warmA = arrows(scene, '#ffe9b0', 40); W.rings = H.rings(scene);
  W.motes = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.03), new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), 70); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes);
  const pl = (c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.7); l.position.set(x, y, z); l.userData.i = i; scene.add(l); return l; };
  W.lampL = pl('#ffc070', 22, 22, 6, 5, -1.5); W.crack = pl('#ff9a3c', 0, 9, 1.0, 7.6, -2.3); W.spook = pl('#ffb050', 0, 14, -4, 2.2, -4.2); W.roomL = [pl('#ffc88e', 60, 30, -18, 7, -10), pl('#ffc88e', 40, 26, -6, 8, -11), pl('#ffc88e', 50, 30, -12, 18, -10), pl('#ffc88e', 50, 30, 14, 17, -12), pl('#ffc88e', 30, 26, 6, 25, -6)];
  W.rimL = new THREE.DirectionalLight('#ffd9a8', 0.7); W.rimL.position.set(60, 50, -110); scene.add(W.rimL, W.rimL.target);
  W.shots = shots(); W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact); if (ctx.pro) ctx.pro.shutter = 0; W.afx = installActionFX(ctx);
  renderer.compile(scene, camera); window.__ep935 = { W, THREE, ctx };
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('ep935 ' + window.__mids.join(' ')); void sitKnees;
  return expose(ctx, renderAt, 13.5, {});
}
