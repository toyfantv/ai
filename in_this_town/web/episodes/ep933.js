// ep933: remake of Pile To Palace's "How a Giant Cardboard Box Becomes a House" (YouTube Short t081mEnZIho, 42.7 s, 9:16) on its own
// audio, beat for beat: one cardboard house cut open along z = 0 on a suburban lawn, one camera that keeps moving. The house is
// engine/box933.js, the street and the rain engine/street933.js. Warm amber sun, vivid and clear; --samples 1; pure in t.
//   ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U, rng } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { splashes } from '../engine/castle781.js';
import { puffs } from '../engine/beach873.js';
import { installActionFX } from '../engine/actionfx.js';
import { std } from '../engine/pool961.js';
import { canvasTex } from '../engine/props.js';
import { rs, lookAtP, reach, measure, legs, kneel, sitKnees, side, face, yawTo } from '../engine/rig953.js';
import { boxHouse, posters, saw, patch, UB, HX, BH, BD, T, F1, F2, TOP, HO, SC, stepX, stepY } from '../engine/box933.js';
import { street, rainFX, HOME } from '../engine/street933.js';

let ctx; const W = {}, PI = Math.PI;
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const AV = { kid: 'farm_jake', dad: Q.get('dad') || 'farm_daniel' }, QS = { kid: 1.12, dad: 1.26 };
const LAND = 7.72, FALL = 13.3, PULL0 = 38.75, PULL1 = 40.0, SHIFT = 10;
const SUN = v3(-0.5, 0.62, 0.6);
const DAYE = { ...DAY, ...P({ top: '#2f6cc0', horizon: '#6f9ec6', haze: '#7ca2c2', sunColor: '#ffc98a', hemiSky: '#c6cee0', hemiGround: '#7a6040' }),
  sunDir: SUN, sunI: qn('sun', 3.0), sunDisc: 0, hemiI: qn('hem', 0.8), amb: 0.06, envI: 0.42, exposure: qn('ex', 1.1), bloom: 0, vig: 0, saturation: qn('sat', 0.88), contrast: 1.08, clarity: 0.3, bounce: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const arc = (t, a, b) => clamp((t - a) / (b - a));
const bxAt = (t) => SHIFT * (0.08 * smooth(PULL0, PULL0 + 0.15, t) + 0.92 * easeInOut(arc(t, PULL0 + 0.1, PULL1)));
const rainAt = (t) => smooth(22.05, 22.5, t) * (1 - smooth(28.3, 28.75, t));
const darkAt = (t) => { const d = smooth(16.45, 16.62, t); return 1 - d * (0.9 - 0.45 * smooth(18.9, 19.05, t) - 0.45 * smooth(20.12, 20.3, t)); };

// ---------------------------------------------------------------- posing
function put(c, x, y, z, yaw = 0) { rs(c); c.root.visible = true; c.root.position.set(x, y, z); c.root.rotation.y = yaw; }
const HND = { up: [1.1, 5.9, 0.6], wide: [2.3, 4.2, 0.4], hip: [1.15, 2.3, 0.25], face: [0.35, 4.3, 1.1], chin: [0.2, 3.6, 1.1], down: [1.1, 1.9, 0.25], brow: [0.3, 5.0, 1.0], shrug: [1.7, 3.1, 1.0], top: [0.75, 6.1, 0.1], nape: [0.75, 4.9, -0.35], fwd: [0.8, 3.1, 1.7] };
function hands(c, a, b = a, w = 0, t = 0) { c.root.updateMatrixWorld(true); [a, b].forEach((h, s) => { if (!h) return; const p = HND[h] || h; reach(c, s, side(c, s, p[0] * c.q / 0.95, (p[1] + w * Math.sin(t + s * 2.1)) * c.q / 0.95, p[2] * c.q / 0.95), h === 'hip' ? v3(0, 0.1, -1) : h === 'nape' ? v3(0, 0.6, -0.2) : v3(0, -1, 0.2)); }); }
function walk(c, t, amp = 0.6, sp = 11) { legs(c, t * sp, amp); c.arms.forEach((a, i) => { a.rotation.x = (i ? 1 : -1) * Math.sin(t * sp) * amp * 0.9; c.elbow[i].rotation.x = -0.35; }); }
// on all fours at x, y (ground), z, going yaw
function crawl(c, x, y, z, yaw, ph, k = 1) {
  put(c, x, y, z, yaw); const p = 1.22 * k, th = 0.35 * Math.sin(ph) * k;
  c.legs.forEach((l, i) => { const s = i ? -th : th; l.rotation.x = -p * 0.98 + s; c.knee[i].rotation.x = (PI / 2 - s) * k; });
  c.hips.position.y = lerp(c.hipY, c.m.thigh / c.q + 0.34, k); c.torso.rotation.x = 0; c.root.rotation.x = p; c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const h = c.hips.getWorldPosition(v3()), hy = lerp(c.m.hip, c.m.thigh + 0.34 * c.q, k); c.root.position.set(x - h.x, y + hy - h.y, z - h.z); c.neck.rotation.x = -0.85 * k; c.root.updateMatrixWorld(true);
  const f = v3(Math.sin(yaw), 0, Math.cos(yaw)), rt = v3(f.z, 0, -f.x);
  [0, 1].forEach((s) => { const sh = c.arms[s].getWorldPosition(v3()), g = sh.clone().addScaledVector(f, 0.45 + 0.5 * Math.sin(ph + (s ? 0 : PI))).setY(y + 0.22 + 0.25 * Math.max(0, Math.cos(ph + (s ? 0 : PI)))); if (k > 0.5) reach(c, s, g, f.clone().negate().add(v3(0, 0.2, 0)).addScaledVector(rt, 0)); });
}
// the saw in a hand at `from`, its blade pointing to `to`
function aimSaw(from, to, roll = 0) { const o = W.saw, y = to.clone().sub(from).normalize(), z = new THREE.Vector3().crossVectors(v3(1, 0, 0), y); if (z.lengthSq() < 0.02) z.set(0, 0, 1); z.normalize(); const x = new THREE.Vector3().crossVectors(y, z); o.visible = true; o.position.copy(from); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); if (roll) o.rotateY(roll); }
const handP = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.95, 0)); };

// the stairs climb: [time, x, y, z]
const CL = [[15.15, -4.2, F1, -3.4], [15.42, -2.9, F1, -2.2], ...[0, 1, 2, 3, 4, 5].map((i) => [15.56 + i * 0.145, Math.min(stepX(i), 4.35), stepY(i), -2.2]), [16.5, 3.8, F2, -5.4], [16.62, 3.5, F2, -6]];
function climb(t) { let i = 0; while (i < CL.length - 2 && t >= CL[i + 1][0]) i++; const a = CL[i], b = CL[i + 1], u = arc(t, a[0], b[0]), up = b[2] - a[2]; return { x: lerp(a[1], b[1], u), y: up > 0.1 ? lerp(a[2], b[2], smooth(0, 0.6, u)) + 0.25 * Math.sin(PI * u) : b[2], z: lerp(a[3], b[3], u), yaw: Math.atan2(b[1] - a[1], b[3] - a[3]) }; }

function poseKid(t) {
  const c = W.kid, sn = Math.sin, b = UB.uBx.value; let f = 'neutral', look = null; W.saw.visible = false;
  if (t < 0.22) { put(c, -9.6, 0, -3.6, PI / 2); hands(c, 'hip'); f = 'surprised'; }
  else if (t < 2.15) { const u = arc(t, 0.4, 2.0), x = lerp(-9.6, -1.6, u), k = smooth(0.22, 0.42, t) * (1 - 0.0 * u); crawl(c, x, x > -6.6 ? lerp(0, F1, smooth(-6.6, -5.9, x)) : 0, -3.7, PI / 2, t * 12, k); f = 'focused'; }
  else if (t < 2.6) { const u = easeInOut(arc(t, 2.15, 2.5)); crawl(c, lerp(-1.6, -0.2, u), F1, lerp(-3.7, -4, u), lerp(PI / 2, -0.15, u), 0, 1 - u); f = 'happy'; }
  else if (t < 4.1) { put(c, -0.2, F1, -4, -0.15); const g = t > 3.05; hands(c, g ? 'wide' : 'hip', g ? 'wide' : 'hip', g ? 0.25 : 0, t * 7); f = t < 3.05 ? 'smug' : 'grin'; look = W.camP; }
  else if (t < 6.1) { put(c, -0.2, F1, -4, -0.15); hands(c, t < 4.9 ? 'hip' : 'shrug', t < 4.9 ? 'chin' : 'shrug', t > 4.9 ? 0.12 : 0, t * 6); f = t < 4.9 ? 'skeptic' : 'bored'; look = t < 4.5 ? v3(6, 6, -4) : t < 4.95 ? v3(-7, 5, -3) : W.camP; }
  else if (t < 8.1) { const d = t > LAND && t < LAND + 0.3; put(c, -0.2, F1, -4, -0.15); if (d) legs(c, 0, 0, 0.45 * sn(PI * arc(t, LAND, LAND + 0.3))); hands(c, t < LAND ? 'hip' : 'top', t < LAND ? 'chin' : 'top'); f = t < 7 ? 'focused' : t < LAND ? 'surprised' : 'scared'; look = v3(-1, 14, 2); }
  else if (t < 9.85) { put(c, -0.2, F1, -4, -0.1); hands(c, t < 9.2 ? 'brow' : 'up', t < 9.2 ? 'hip' : 'up', t > 9.2 ? 0.15 : 0, t * 11); f = 'grin'; look = t < 9.2 ? v3(1.5, 13, 3) : W.camP; }
  else if (t < 11.6) { const h = t > 10.2 && t < 11.1 ? Math.abs(sn((t - 10.2) * PI / 0.45)) : 0; put(c, -0.2, F1 + 0.6 * h, -4, -0.1); hands(c, t < 10.2 ? 'hip' : t < 11.1 ? [0.5, 6.6, 0.3] : 'shrug'); f = t < 10.2 ? 'skeptic' : t < 11.1 ? 'focused' : 'sad'; look = t < 11.1 ? v3(0, 13, 1) : W.camP; }
  else if (t < FALL) { // the ceiling is sawn, left to right
    const u = arc(t, 12.0, 13.2), x = t < 12 ? lerp(-0.2, -2.3, smooth(11.6, 11.95, t)) : lerp(-2.3, 4.2, u); put(c, x, F1, t < 12 ? lerp(-4, -5.1, smooth(11.6, 11.95, t)) : -5.1, t < 11.95 ? lerp(-0.1, PI / 2, smooth(11.6, 11.8, t)) : PI / 2); if (t > 12) walk(c, t, 0.28, 9);
    const on = smooth(11.8, 12, t), jig = t > 12 ? 0.32 * sn(t * 34) : 0, tip = v3(x + 0.7, 9.6, HO.z - 0.05), g = v3(x + 0.7, 5.7 + jig, HO.z - 0.15), h0 = side(c, 0, 1.0, 3.2, 1.2); const tg = h0.lerp(g, on); reach(c, W.kidR, tg, v3(0.2, -1, 0.3)); reach(c, 1 - W.kidR, side(c, 1 - W.kidR, 1.15, 2.4, 0.4));
    const hp = handP(c, W.kidR); if (t > 11.55) { const fl = easeOut(arc(t, 11.55, 11.85)), fr = v3(13, 9, 4).lerp(hp, fl); aimSaw(fr, fr.clone().add(v3(0.2, 1, 0)).lerp(v3(hp.x + 0.02, tip.y, hp.z), on), 0); if (fl < 1) W.saw.rotateZ((fl - 1) * 8); } f = 'focused'; look = v3(x + 0.7, 10, HO.z); }
  else if (t < 15.15) { const u = smooth(13.55, 13.95, t); put(c, lerp(4.2, -4.2, u), F1, lerp(-6.2, -5.2, smooth(13.5, 13.6, t) * 0 + u), u > 0 && u < 1 ? -PI / 2 : u >= 1 ? 0.5 : PI / 2); if (u > 0 && u < 1) walk(c, t, 0.8, 16); else if (t < 13.55) hands(c, 'top'); else hands(c, t < 14.4 ? 'hip' : 'up', t < 14.4 ? 'fwd' : 'up', 0.2, t * 10); c.root.position.z = lerp(-6.3, t > 14.9 ? -4.4 : -5.2, u); f = t < 13.55 ? 'shocked' : 'grin'; look = u >= 1 ? v3(2, 5, -2) : null; }
  else if (t < 16.62) { const p = climb(t); put(c, p.x, p.y, p.z, p.yaw); walk(c, t, 0.45, 21); c.arms.forEach((a, i) => { a.rotation.x = (i ? 1 : -1) * 0.3 * Math.sin(t * 21) - 0.1; c.elbow[i].rotation.x = -0.9; }); f = 'happy'; }
  else if (t < 17.4) { const a = t - 16.62; put(c, 3.5, F2, -6, 0.1); hands(c, 'shrug', 'fwd', 0.25, t * 8); f = 'scared'; look = v3(3.5 + 9 * sn(a * 8), 13.4, 6); }
  else if (t < 20.2) { // the windows
    const w1 = t < 19.35, k = w1 ? arc(t, 17.55, 18.88) : arc(t, 19.4, 20.12), tip = W.h.lines[w1 ? 0 : 1].at(k), x0 = w1 ? 3.4 : -0.1, x = w1 ? lerp(3.5, clamp(tip.x + 2.3, 1.9, 3.9), smooth(17.4, 17.6, t)) : lerp(1.6, clamp(tip.x + 2.3, -1.6, 1.0), smooth(19.2, 19.45, t)), cr = clamp((13.2 - tip.y) / 3) * 0.5; void x0;
    put(c, x, F2, -6.2, PI + 0.62); if (cr > 0) legs(c, 0, 0, cr * smooth(17.5, 17.7, t)); const g = tip.clone().add(v3(0.75, -0.1, 1.3)); if (t < 18.95 || t > 19.35) { reach(c, W.kidR, g); const hp = handP(c, W.kidR); aimSaw(hp, tip.clone().add(v3(0, 0, -0.6)), 1.57); W.saw.scale.setScalar(0.62); reach(c, 1 - W.kidR, side(c, 1 - W.kidR, 1.2, 2.5, 0.5)); } else hands(c, 'up', 'face', 0.1, t * 9);
    f = 'focused'; look = t > 18.95 && t < 19.35 ? W.camP : tip; }
  else if (t < 22.3) { const u = smooth(20.2, 20.6, t); put(c, lerp(0.2, 3.5, u), F2, -6, u < 1 ? PI / 2 : -0.2); if (u > 0 && u < 1) walk(c, t, 0.6, 14); else hands(c, t < 21.6 ? 'wide' : 'hip', t < 21.6 ? 'up' : 'hip', 0.1, t * 6); f = t < 21.6 ? 'grin' : 'smug'; look = u >= 1 ? W.camP : null; }
  else if (t < 24.6) { const p = t > 23.2; put(c, 3.5, F2, -6, -0.2); if (p) { hands(c, 'top', 'top', 0.12, t * 14); legs(c, 0, 0, 0.14); } else hands(c, 'shrug', [1.8, 4.6, 1.2]); f = t < 23 ? 'surprised' : t < 23.6 ? 'shocked' : 'terrified'; look = p ? v3(1, 17, 4) : v3(-4, 16, 12); }
  else if (t < 26.8) { put(c, 3.5, F2, -6, -0.3); const r = W.h.roll.position; hands(c, 'hip', [1.0, 4.6, 1.5], 0.4, t * 12); f = t < 25.2 ? 'surprised' : 'focused'; look = v3(r.x, r.y, r.z); }
  else if (t < 28.8) { put(c, 3.5, F2, -6, -0.35); hands(c, t < 27.9 ? 'hip' : 'brow', 'hip'); f = 'smug'; look = t < 28 ? W.camP : v3(-8, 12, 2); }
  else if (t < 30.95) { put(c, 3.5, F2, -6, -0.2); hands(c, t < 29.8 ? 'hip' : 'shrug', t < 29.8 ? 'chin' : 'shrug', t > 29.8 ? 0.15 : 0, t * 6); f = t < 29.8 ? 'skeptic' : 'bored'; look = t < 29.6 ? v3(-5, 12, -2) : W.camP; }
  else if (t < 34.1) { put(c, 3.5, F2, -6, -0.35); const g = (t > 31.55 && t < 32.1) || (t > 32.5 && t < 32.95) || (t > 33.2 && t < 33.8); hands(c, g ? 'fwd' : 'hip', g ? 'up' : 'hip', 0.15, t * 12); f = g ? 'surprised' : 'grin'; look = g ? v3(-3, 10, -2) : W.camP; }
  else { // the coolest house in the neighbourhood
    const s = smooth(34.15, 34.5, t), drag = arc(t, PULL0, PULL1), dr = t > PULL0 && t < PULL1; put(c, b + lerp(3.5, 1.4, s), F2, -6, 0.0); if (s >= 1) { sitKnees(c); c.torso.rotation.x = -0.12 + (dr ? 0.18 * sn(t * 15) : 0); } else legs(c, t * 12, 0.4, s * 0.8);
    if (t < PULL0) { hands(c, 'nape', 'nape'); c.neck.rotation.x = -0.12; } else if (s >= 1) hands(c, t < 40.2 ? [1.6, 1.0, 0.2] : [1.5, 3.0, 1.0], t < 40.2 ? [1.6, 1.0, 0.2] : [1.5, 3.0, 1.0], t > 40.2 ? 0.2 : 0.1, t * 12);
    f = t < 37 ? 'smug' : t < PULL0 ? 'happy' : t < 40.1 ? 'shocked' : 'nervous'; look = t < PULL0 ? null : v3(b + 9, 6, 2); void drag; }
  if (t < 17.4 || t >= 20.2) W.saw.scale.setScalar(1);
  face(c, f === 'happy' ? 'grin' : f, t, 0.3); if (look) lookAtP(c, look);
  W.shades.visible = t > 34.9 && t < PULL0 + 0.1; W.eyes.visible = t > 16.6 && t < 17.5;
}
// ---- dad: out of the house, round behind the box, to its right side; he drags it to the curb
const DW = [[34.6, HOME.x + HOME.door, -23], [34.9, HOME.x + HOME.door, -22.2], [36.0, -9.2, -13.6], [37.5, 9.6, -12.6], [38.15, 9.4, -2.6]];
function poseDad(t) {
  const c = W.dad; c.root.visible = t > 34.55; if (!c.root.visible) return; let f = 'neutral', look = null; const b = UB.uBx.value, X = b + HX + 1.95;
  if (t < 38.15) { let i = 0; while (i < DW.length - 2 && t >= DW[i + 1][0]) i++; const p = DW[i], q = DW[i + 1], u = arc(t, p[0], q[0]), y0 = t < 34.9 ? 0.5 : lerp(0.5, 0, smooth(34.95, 35.1, t)); put(c, lerp(p[1], q[1], u), y0, lerp(p[2], q[2], u), yawTo(v3(p[1], 0, p[2]), v3(q[1], 0, q[2]))); walk(c, t, 0.62, t > 36 ? 13 : 10); f = 'skeptic'; if (t < 37) look = v3(0, 10, -6); }
  else if (t < 38.6) { put(c, lerp(9.4, X, smooth(38.35, 38.6, t)), 0, -2.6, t < 38.45 ? 0 : -PI / 2); hands(c, 'hip'); f = 'angry'; look = W.camP; }
  else if (t < PULL1 + 0.12) { const pull = t > PULL0; put(c, X, 0, -2.6, -PI / 2); if (pull) legs(c, t * 13, 0.45, 0.22); c.torso.rotation.x = pull ? -0.28 : 0.1; c.root.updateMatrixWorld(true); for (const s of [0, 1]) reach(c, s, v3(b + HX + 0.16, 3.9, -2.6 + (s ? 0.75 : -0.75) * (c.sx[1] > 0 ? 1 : -1)), v3(0, -1, 0)); f = pull ? 'angry' : 'focused'; }
  else { const k = t - 41.25; put(c, X + 0.35 + 0.85 * smooth(41.15, 41.35, t), 0, -2.6, t < 41.2 ? -PI / 2 + 0.35 : lerp(-PI / 2 + 0.35, -0.1, smooth(41.2, 41.4, t))); if (t < 40.65) { hands(c, 'hip', 'chin'); f = 'skeptic'; look = v3(b + HX, 5.8, -2.4); } else if (t < 41.25) { reach(c, 0, side(c, 0, 1.15, 2.5, 0.3)); reach(c, W.dadR, v3(b + HX + 0.3, 5.5, -1.6)); f = 'shocked'; look = v3(b + HX, 5.9, -1.5); } else { hands(c, 'top', 'top', 0.12, t * 18); c.root.position.y += 0; f = k < 0.25 ? 'shocked' : 'scream'; look = W.camP; } }
  face(c, f, t, 0.7); if (look) lookAtP(c, look, 1, 1.1);
}

// ---------------------------------------------------------------- the camera: [t, target, distance, yaw, pitch, move time (0 = cut)]
const KEYS = [
  [0, [-5, 3.0, -4], 27, -0.3, 0.1, 0], [0.7, [-3.2, 3.0, -4], 24, -0.3, 0.1, 1.2], [2.1, [-0.6, 3.4, -4], 19.5, -0.22, 0.09, 0.7], [3.0, [-0.3, 3.4, -4], 17, -0.18, 0.06, 0.5],
  [4.05, [-0.2, 4.1, -4], 12.5, -0.1, 0.02, 0], [6.1, [-0.6, 7, -4], 37, -0.3, 0.06, 0.8], [8.0, [-0.6, 7.2, -4], 35, -0.3, 0.06, 0.6], [9.85, [0, 4.2, -4], 18.5, -0.16, 0.02, 0.6],
  [11.6, [0.6, 5.8, -4], 19.5, -0.12, 0.0, 0.4], [13.2, [0.6, 5.2, -4], 25, -0.2, 0.06, 0.4], [14.6, [0, 6.4, -4], 29, -0.26, 0.08, 0.6], [15.5, [0.8, 8.2, -4], 28, -0.24, 0.06, 0.6], [16.45, [2.2, 11.0, -5], 19, -0.12, 0.02, 0.25],
  [17.35, [1.4, 11.4, -6], 17.5, -0.1, 0.02, 0.4], [19.0, [0.2, 11.4, -6], 19.5, -0.12, 0.03, 0.5], [20.55, [0.6, 11.2, -5], 20.5, -0.16, 0.03, 0.4], [21.95, [-0.8, 8.0, -4], 38, -0.34, 0.06, 0.6],
  [23.35, [2.0, 12.2, -5], 15.5, -0.1, 0.0, 0], [24.5, [-1.6, 7.8, -4], 37, -0.5, 0.06, 0], [26.75, [-3.2, 10.2, -4], 27, -0.58, 0.04, 0.5], [28.5, [-0.8, 8.0, -4], 36, -0.3, 0.06, 0.6],
  [29.75, [1.4, 10.8, -5], 20, -0.14, 0.03, 0], [31.2, [-0.6, 8.0, -4], 32, -0.26, 0.06, 0.5], [33.9, [-2.4, 7.6, -4], 37, -0.28, 0.06, 0.6], [34.9, [-2.8, 7.4, -4], 37, -0.28, 0.06, 0.5], [35.9, [1.2, 11.2, -5], 14.5, -0.06, 0.03, 0],
  [36.9, [2.6, 7.4, -4], 37, -0.14, 0.06, 0], [38.6, [4.4, 7.2, -4], 36, -0.04, 0.06, 0.4], [38.85, [13.4, 7.2, -4], 37, 0.02, 0.06, 1.0], [40.15, [15.4, 5.6, -3], 23, 0.34, 0.05, 0.5], [41.2, [18.0, 4.3, -3], 14.5, 0.36, 0.03, 0.35],
].map(([t, p, d, yaw, pitch, m]) => ({ t, p: v3(...p), d, yaw, pitch, m }));
function camAt(t) {
  let i = KEYS.length - 1; while (i > 0 && t < KEYS[i].t) i--; let S = null; const k0 = Math.max(0, i - 3);
  for (let k = k0; k <= i; k++) { const K = KEYS[k]; if (!S) { S = K; continue; } const u = K.m ? easeInOut(arc(t, K.t, K.t + K.m)) : 1; S = { p: S.p.clone().lerp(K.p, u), d: lerp(S.d, K.d, u), yaw: lerp(S.yaw, K.yaw, u), pitch: lerp(S.pitch, K.pitch, u) }; }
  const K = KEYS[i], nx = KEYS[i + 1], push = !nx || nx.m === 0 ? 1 - 0.06 * arc(t, K.t + K.m, nx ? nx.t : ctx.dur) : 1;
  const dir = v3(Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), Math.cos(S.yaw) * Math.cos(S.pitch));
  return { name: 'k' + i, pos: S.p.clone().addScaledVector(dir, S.d * push), look: S.p.clone(), fov: 50 };
}

// ---------------------------------------------------------------- the house, stage by stage
const pop = (a, d = 0.16, o = 1.15) => (a < 0 ? 0 : a < d ? Math.max(1e-3, easeOut(a / d) * o) : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));
function flyIn(g, t, t0, dur, from, to, spin = 0) { const u = easeOut(arc(t, t0, t0 + dur)); g.visible = t > t0; if (!g.visible) return; g.position.copy(from).lerp(to, u); g.position.y += 1.6 * Math.sin(PI * u); g.rotation.set(0, 0, spin * (1 - u)); const a = t - t0 - dur, s = a > 0 ? 1 + 0.14 * Math.exp(-a * 11) * Math.cos(a * 34) : 1; g.scale.set(2 - s, s, 1); }
function setAt(t) {
  const h = W.h, b = bxAt(t); UB.uBx.value = b; h.G.position.x = b; UB.uDark.value = darkAt(t);
  UB.uSog.value = smooth(23.0, 23.9, t) * (1 - smooth(24.9, 26.6, t)) * (1 + 0.1 * Math.sin(t * 7)); UB.uWet.value = smooth(22.5, 23.8, t) * (1 - 0.75 * smooth(25, 26.8, t)) * (1 - smooth(28.4, 29.2, t));
  // the second box drops on
  h.B.visible = t > 6.75; { const a = t - LAND; h.B.position.y = t < LAND ? 18 * (1 - easeIn(arc(t, 6.9, LAND))) : 0.35 * Math.exp(-a * 9) * Math.abs(Math.sin(a * 16)); const sq = a > 0 ? 1 - 0.05 * Math.exp(-a * 10) * Math.cos(a * 30) : 1; h.A.scale.y = sq; if (a > 0) h.B.position.y += BH * (sq - 1); h.B.rotation.z = t < LAND ? 0.06 * (1 - arc(t, 6.9, LAND)) : 0; }
  // the hole
  const cut = t >= FALL; h.p1.visible = h.p2.visible = !cut; h.p1c.visible = h.p2c.visible = cut; h.kerf.visible = t > 12 && !cut; { const x = lerp(HO.x0 - 0.1, HO.x1, arc(t, 12.0, 13.2)), w = Math.max(0.01, x - HO.x0); h.kerf.scale.x = w; h.kerf.position.set(HO.x0 + w / 2, BH - T - 0.01, HO.z); }
  h.panel.visible = cut && t < 13.95; { const cx = (HO.x0 + HO.x1) / 2, u = arc(t, FALL, FALL + 0.3), v = easeIn(arc(t, 13.6, 13.95)); h.panel.position.set(cx + 26 * v * v, lerp(8.58, F1 + 0.42, u * u) + 5 * v, HO.z / 2 + 14 * easeOut(v)); h.panel.rotation.set(0.5 * v, 0.6 * v, 0.1 * Math.sin(PI * u) - 1.2 * v); }
  // the stairs
  h.stairs.set((i) => { const t0 = 13.95 + 0.18 * i, k = t > t0 ? 1 : 0, u = easeOut(arc(t, t0, t0 + 0.34)), a = t - t0 - 0.34; return { k, x: 3 * (1 - u), y: 4 * (1 - u) + (a > 0 ? 0.25 * Math.exp(-a * 10) * Math.abs(Math.sin(a * 20)) : 0), z: 18 * (1 - u), r: -0.35 * (1 - u) }; });
  // the windows
  h.lines[0].set(t < 18.9 ? arc(t, 17.55, 18.88) : 0); h.lines[1].set(t < 20.13 ? arc(t, 19.4, 20.12) : 0);
  h.wp.forEach((g, i) => { const a = t - [18.9, 20.13][i]; g.visible = a < 0.6; const u = Math.max(0, a); g.position.set(0, -16 * u * u, -5 * u); g.rotation.x = 0; });
  h.wrap.forEach((g, i) => flyIn(g, t, [18.98, 20.16][i], 0.42, v3(-5, 11, 10), g.home, 1.2));
  const sh = t > 18.95 ? smooth(18.95, 19.3, t) * (1 - smooth(21.9, 22.3, t)) : 0; h.shafts[0].material.uniforms.k.value = sh * 1.2; h.shafts[1].material.uniforms.k.value = sh * smooth(20.15, 20.4, t) * 1.2;
  // the tape
  const tp = (n) => 24.75 + 0.3 * n; h.bands.forEach((g, n) => { const u = arc(t, tp(n), tp(n) + 0.28); g.visible = u > 0; g.L.scale.z = Math.max(0.01, u); g.rest.visible = u >= 1; }); h.roofT.forEach((m) => { m.visible = t > 26.55; });
  h.print.visible = true;
  { const n = Math.min(5, Math.max(0, Math.floor((t - tp(0)) / 0.3))), u = arc(t, tp(n), tp(n) + 0.3); h.roll.visible = t > 24.35 && t < 26.7; const fl = easeOut(arc(t, 24.35, tp(0))), y = t < tp(0) ? 1.3 : lerp(h.bands[n].y, h.bands[Math.min(5, n + 1)].y, smooth(0.75, 1, u)), z = u < 0.75 ? lerp(0.6, -BD, u / 0.75) : lerp(-BD, 0.6, (u - 0.75) / 0.25); h.roll.position.copy(v3(-18, 6, 9).lerp(v3(-HX - 1.2, y, t < tp(0) ? 0.6 : z), fl)); h.roll.rotation.set(t * 22, 0, 0); h.roll.children.forEach((m) => { m.rotation.set(0, 0, 0); }); if (t > 26.4) h.roll.position.y += 30 * (t - 26.4) ** 2 * 3; }
  // the furniture
  flyIn(h.bag, t, 31.55, 0.4, v3(6, 14, 16), v3(-2.9, F2, -6.7), -1); flyIn(h.lamp, t, 32.5, 0.36, v3(6, 14, 16), v3(-4.3, F2, -2.6), -2); flyIn(h.fridge, t, 33.2, 0.4, v3(-1, 6, 16), v3(-3.9, F1, -6.2), -0.8);
  h.lampL.position.set(-4.3, F2 + 1.3, -2.2); h.lampL.intensity = t > 32.86 ? 16 : 0;
  h.posters.forEach((g, i) => { const s = pop(t - 33.75 - 0.12 * i); g.visible = s > 0; g.scale.setScalar(Math.max(s, 0.001)); });
  // the house's door
  W.st.leaf.rotation.y = -1.7 * smooth(34.45, 34.75, t);
}
function fx(t) {
  const dust = [], R = rng(5), pf = (t0, x, y, z, n, col, s = 1.5, sp = 7) => { for (let i = 0; i < n; i++) dust.push({ t0: t0 + R() * 0.06, dur: 0.4 + R() * 0.35, pos: v3(x[0] + (x[1] - x[0]) * R(), y, z + (R() - 0.5) * 2), vel: v3((R() - 0.5) * sp, 0.5 + R() * 2, (R() - 0.2) * 4), size: s * (0.5 + R()), color: col }); };
  pf(LAND, [-6.6, -5.8], BH, -1, 9, '#f2e6d0'); pf(LAND, [5.8, 6.6], BH, -1, 9, '#f2e6d0'); pf(LAND, [-6, 6], 0.2, 0.4, 14, '#d8c49a', 1.3); pf(FALL + 0.3, [-2, 5.4], F1 + 0.2, -0.2, 14, '#e0c79c', 1.2);
  for (let i = 0; i < 6; i++) pf(14.29 + 0.18 * i, [stepX(i) - 0.6, stepX(i) + 0.6], F1 + 0.1, -0.3, 4, '#efe0c0', 0.9, 4);
  pf(31.95, [-5, -1], F2 + 0.1, -5.4, 7, '#efe0c0', 0.8, 4); pf(33.6, [-5.4, -2.4], F1 + 0.1, -4.6, 8, '#efe0c0', 1, 4); pf(0.95, [-6.4, -5.8], 0.2, -3, 5, '#cdb98a', 0.7, 3);
  for (let k = 0; k < 9; k++) { const q = PULL0 + 0.05 + k * 0.13; pf(q, [bxAt(q) - 6.4, bxAt(q) - 5.4], 0.2, -0.5 - 2 * (k % 3), 5, '#9aa05c', 1.2, 4); }
  W.dust.set(t, dust);
  const chips = []; for (let k = 0; k < 9; k++) { const q = 12.05 + k * 0.13; chips.push({ t0: q, at: v3(lerp(HO.x0, HO.x1, arc(q, 12, 13.2)), BH - 0.6, HO.z + 0.3), n: 9, speed: 2, up: 1.5, size: 0.45, ring: false }); } for (let k = 0; k < 8; k++) { const q = 17.6 + k * 0.16, p = W.h.lines[0].at(arc(q, 17.55, 18.88)); chips.push({ t0: q, at: p.add(v3(0, 0, 0.3)), n: 4, speed: 1, up: 1, size: 0.35, ring: false }); }
  W.chips.set(t, chips);
  W.rain.set(t, rainAt(t), smooth(26.9, 27.2, t) * (1 - smooth(28.7, 29.0, t)), smooth(23.1, 23.5, t) * (1 - smooth(25.6, 26.4, t)));
  W.star.forEach((s, i) => { const t0 = 34.95 + 0.17 * i, a = t - t0, k = a > 0 && a < 0.5 ? Math.sin(PI * a / 0.5) : 0; s.visible = k > 0; if (k > 0) { const p = [[6.6, 17.6], [-6.4, 15], [6.8, 12.5], [-2, 18.2], [6.8, 8.6], [2.6, 18.1]][i]; s.position.set(p[0], p[1], 0.8); s.scale.setScalar(2.2 * k); s.material.rotation = a * 1.5; } });
}
function renderAt(t) {
  let sh = camAt(t); { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  W.camP = sh.pos.clone(); setAt(t); poseKid(t); poseDad(t); fx(t);
  const r = rainAt(t), L = (k, v) => lerp(DAYE[k], v, r); applyEnv(ctx, r > 0.001 ? { ...DAYE, sunI: L('sunI', 1.25), hemiI: L('hemiI', 0.95), exposure: L('exposure', 1.12) } : DAYE);
  W.st.sky.material.uniforms.uR.value = r; W.st.sky.material.uniforms.uT.value = t; W.st.sky.position.copy(sh.pos);
  W.warm.intensity = 46 * r; W.fill.intensity = qn('fill', 60) * (1 - smooth(16.45, 16.6, t) * (1 - smooth(20.1, 20.3, t))); W.fill.position.x = UB.uBx.value + 2;
  W.tag.visible = t > 25.2 && t < 28.2; W.tag.position.set(-HX - 0.4, 13.0 + 0.1 * Math.sin(t * 3), 1.2); W.tag.scale.set(6.2 * pop(t - 25.2), 1.55 * pop(t - 25.2), 1);
  const afx = {}; if (t > 6.95 && t < LAND) Object.assign(afx, { streak: 0.35, angle: PI / 2, streakColor: 'rgba(255,240,214,0.5)' }); if (t > PULL0 + 0.15 && t < PULL1 - 0.15) Object.assign(afx, { streak: 0.3, angle: 0, streakColor: 'rgba(255,240,214,0.5)' }); if (t >= LAND && t < LAND + 1 / 60) afx.impact = 1; if (t > 41.35) Object.assign(afx, { focus: 0.5, cx: 0.5, cy: 0.42 }); W.fxA.set(t, afx);
  W.scene.updateMatrixWorld(true); const sk = Math.max(0.7 * Math.exp(-Math.max(0, t - LAND) * 9) * (t >= LAND), 0.35 * Math.exp(-Math.max(0, t - FALL - 0.3) * 10) * (t >= FALL + 0.3));
  if (Q.get('nan')) W.scene.traverse((o) => { if (o.visible && o.matrixWorld.elements.some((x) => !Number.isFinite(x))) console.warn('NaN', t, o.name, o.type, o.material?.name); if (o.isInstancedMesh && o.visible) for (let i = 0; i < o.count * 16; i++) if (!Number.isFinite(o.instanceMatrix.array[i])) { console.warn('NaNi', t, o.geometry.type); break; } });
  frame(ctx, t, sh, { steady: true, shake: sk < 0.02 ? 0 : sk, flash: 0, shadowSpan: 46 }); return sh.name;
}

export async function setup() {
  ctx = await initStage('ep933', { look: 'pro', avatars: Object.values(AV) }); const { scene, camera } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.2; camera.updateProjectionMatrix();
  { const st = document.createElement('style'); st.textContent = '#cap .yellow { color: #ffd23a; } #cap .orange { color: #ff9a2a; } #cap .red { color: #ff5a4a; } #cap .cyan { color: #6fe4ff; }'; document.head.appendChild(st); }
  Object.assign(ctx.cap.style, { fontSize: '80px', top: '1350px', webkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.5)', fontWeight: '900' }); ctx.capFade = false;
  await loadAlti(['neutral', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'sad', 'angry', 'scared', 'terrified', 'grin', 'bored', 'scream', 'blink']);
  W.st = await street(scene); W.h = boxHouse(scene); await posters(W.h); if (ctx.sky.mesh) ctx.sky.mesh.visible = false; U.skinGlow = 0.1;
  for (const [k, av] of Object.entries(AV)) {
    const c = makeCharacter({ avatar: av, alti: true, skin: '#eab98f', caustic: false, scale: QS[k] }); c.q = QS[k]; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); jointify(c); c.m = measure(c);
    c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); W[k] = c;
    const sk = std({ color: '#eab98f', roughness: 0.65 }), top = std({ color: k === 'kid' ? '#f0b41e' : '#d8402e', roughness: 0.8 }), jean = std({ color: k === 'kid' ? '#3d5f92' : '#7c8896', roughness: 0.85 }), shoe = std({ color: k === 'kid' ? '#f0ece4' : '#7a4a26', roughness: 0.6 }); const seen = [];
    c.root.traverse((o) => { if (!o.isMesh || Array.isArray(o.material)) return; const n = o.material.name || ''; seen.push(n); if (/UpperTorso|UpperArm|LowerArm/.test(n)) o.material = top; else if (/LowerTorso|UpperLeg|LowerLeg/.test(n)) o.material = jean; else if (/Hand/.test(n)) o.material = sk; else if (/Foot/.test(n)) o.material = shoe; });
    console.warn(k, 'm', JSON.stringify(c.m), [...new Set(seen)].join(',').slice(0, 400)); if (k === 'kid') c.root.traverse((o) => { if (o.isMesh) [].concat(o.material).forEach((m) => patch(m)); });
  }
  W.kidR = 1; W.dadR = 1;
  // dark: glowing eyes; cool: shades (both on the kid's face)
  { const c = W.kid, g = c.faceSheet.geometry; g.computeBoundingBox(); const b = g.boundingBox, cx = (b.max.x + b.min.x) / 2, cy = (b.max.y + b.min.y) / 2, hw = (b.max.x - b.min.x) / 1.25; W.eyes = new THREE.Group(); const wm = new THREE.MeshBasicMaterial({ color: '#fffaf0', toneMapped: false }), bm = new THREE.MeshBasicMaterial({ color: '#0a0806' });
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 18), wm), p = new THREE.Mesh(new THREE.SphereGeometry(0.085, 16, 12), bm); e.scale.set(0.85, 1.1, 0.35); e.position.set(s * 0.24, 0.12, 0); p.scale.z = 0.5; p.position.set(s * 0.24, 0.12, 0.06); e.userData.noAO = p.userData.noAO = true; W.eyes.add(e, p); } W.eyes.scale.setScalar(hw); W.eyes.position.set(cx, cy, b.max.z + 0.02); c.head.add(W.eyes);
    W.shades = new THREE.Group(); const m = std({ color: '#15151a', roughness: 0.12, metalness: 0.4 }); for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.32, 0.08), m), a = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.7), m); l.position.set(s * 0.27, 0.12, 0.64); a.position.set(s * 0.62, 0.2, 0.32); W.shades.add(l, a); } const br = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.07, 0.08), m); br.position.set(0, 0.25, 0.64); W.shades.add(br); W.shades.scale.setScalar(hw); W.shades.position.set(cx, cy + 0.02, b.max.z - 0.62 * hw); c.head.add(W.shades); }
  W.saw = saw(); scene.add(W.saw); W.dust = puffs(scene, 220); W.chips = splashes(scene, 220, 1, { color: '#c99a5e', emissive: '#000000', ei: 0, rough: 1, chunks: true }); W.rain = rainFX(scene);
  { const tx = canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = '#fffbe8'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 10 : 62; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill(); }); W.star = Array.from({ length: 6 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthWrite: false, toneMapped: false })); s.userData.noAO = true; scene.add(s); return s; }); }
  { const tx = canvasTex(1024, 256, (g) => { g.clearRect(0, 0, 1024, 256); g.font = '900 116px Arial'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 34; g.strokeStyle = '#1a0e04'; g.strokeText('PACKING TAPE', 512, 165); g.fillStyle = '#fff4dc'; g.fillText('PACKING TAPE', 512, 165); }); W.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: false, depthWrite: false, toneMapped: false })); W.tag.renderOrder = 20; scene.add(W.tag); }
  { const rim = new THREE.DirectionalLight('#ffd9b0', 0.5); rim.position.set(40, 60, -120); scene.add(rim, rim.target); W.warm = new THREE.PointLight('#ffb765', 0, 40, 1.4); W.warm.position.set(-3, 13, 7); scene.add(W.warm); W.fill = new THREE.PointLight('#ffcf9a', 0, 40, 1.3); W.fill.position.set(2, 9, 9); scene.add(W.fill); }
  W.fxA = installActionFX(ctx); if (ctx.pro) ctx.pro.shutter = 0; window.__ep933 = { W, THREE, ctx }; void SC; void TOP; void kneel; void easeIn;
  return expose(ctx, renderAt, 35.2, {});
}
