// Remake of Kitabel Film's "Fell on the Subway Tracks? Don't Climb Back Up" (YouTube Short 3mDQTpOWUHY), 64.57 s on its own audio, 9:16.
// You fall off a warm lamp-lit subway platform: don't climb (chest high, 10+ s), the live third rail (600 V), run from the headlights to the far
// end, wave; no time: the gap under the edge, or face down between the rails; and when the train stops, don't get up: the rail is still live.
// Set, section faces and train: engine/subway973.js (R62A car: Subin, CC BY 4.0; Polyfork furniture, CC BY 4.0). Warm, vivid, --samples 1,
// no blends. The 2D layer (karaoke captions, the train clock, labels) is one canvas drawn from t after each frame.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?noui=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { station973, sections973, train973, D } from '../engine/subway973.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const AV = { you: 'farm_jake', blue: 'farm_ethan', teal: 'farm_claire', toy: 'farm_toy_fan_tv', city: 'farm_city_man', staff: 'farm_ep39_worker_b' };
const ENV = { ...DAY, ...P({ top: '#3a2413', horizon: '#5a3a1e', haze: '#22140b', sunColor: '#ffdcae', hemiSky: '#fff0dc', hemiGround: '#937a62' }),
  sunDir: v3(-0.35, 0.8, 0.5), sunI: qn('sun', 1.9), sunDisc: 0, hemiI: qn('hem', 1.0), amb: 0.16, envI: qn('envi', 0.42), exposure: qn('ex', 1.08), bloom: 0, vig: 0,
  saturation: qn('sat', 1.1), contrast: qn('con', 1.06), clarity: 0.3, bounce: 0.4, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (ep921's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q);
  const d = p.clone().sub(n); const fx = d.dot(f), ux = d.dot(up), sx = d.dot(v3().crossVectors(up, f));
  c.neck.rotation.y = clamp(Math.atan2(sx, fx), -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(ux - 0.5, Math.hypot(fx, sx)) * 0.7, -0.6, 0.6) * k; }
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
// two-bone leg IK in the body's sagittal plane: the ankle to T (the knee bends forward)
function legIK(c, s, T) {
  c.root.updateMatrixWorld(true);
  const hip = c.legs[s].getWorldPosition(v3()), q = c.root.getWorldQuaternion(new THREE.Quaternion());
  const f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q), d = T.clone().sub(hip);
  const dz = d.dot(f), dy = d.dot(up), L1 = c.J.thigh * c.q, L2 = c.J.shin * c.q;
  const dist = clamp(Math.hypot(dz, dy), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.002);
  const bend = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1));
  const al = Math.acos(clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1)), phi = Math.atan2(dz, -dy);
  c.legs[s].rotation.x = -(phi + al); c.knee[s].rotation.x = bend;
}
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * c.q, thigh: c.J.thigh * c.q, shin: c.J.shin * c.q, foot: c.hipY * c.q - (c.J.thigh + c.J.shin) * c.q }; }
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));
const bump = (t, a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);
const Hd = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * c.q, 0)); };
const meshesOf = (o, skip) => { const L = []; o.traverseVisible((m) => { if (m.isMesh && !(skip && skip.has(m))) L.push(m); }); return L; };

const inT = (t, a, b) => t >= a && t < b;
// the source's cuts
const CUT = { fall: 0, climb: 2.3, chest: 4.6, bars: 6.6, count: 10.4, rail: 15.0, never: 19.2, volts: 21.5, lights: 23.9, run: 25.4, top: 28.3, wave: 32.1, brake: 33.5, notime: 36.4, gap: 37.8, wall: 41.2, nogap: 43.0, lie: 44.9, flat: 47.7, over: 50.3, inches: 52.0, twist: 54.3, up: 55.4, live: 57.9, staff: 59.7, rew: 62.4 };
const Z0 = 2, HX = 4.15;                       // where you land
const SEC = { chestZ: 3.2, gapZ: 6.5, inchZ: 5.9 };   // the section planes
const REW = (t) => (t < 63.1 ? lerp(0.95, 0, easeInOut(clamp((t - 62.4) / 0.7))) : 0);

// ---- the train: the nose's z
function nose(t) {
  if (t < CUT.lights) return lerp(-420, -260, t / CUT.lights);
  if (t < CUT.run) return lerp(-190, -70, (t - CUT.lights) / 1.5);
  if (t < CUT.top) return lerp(-112, -66, (t - CUT.run) / 2.9);
  if (t < CUT.wave) { const u = clamp((t - CUT.top) / 3.5); return lerp(-22, D.STOP - 1, 1 - (1 - u) * (1 - u)); }
  if (t < CUT.brake) return lerp(22, 30, easeOut((t - CUT.wave) / 1.4));
  if (t < CUT.notime) { const u = clamp((t - CUT.brake) / 2.2); return lerp(30, 46, 1 - (1 - u) * (1 - u)); }
  if (t < CUT.nogap) return -20 + (t - 39.1) * 62;
  if (t < CUT.lie) return -400;
  if (t < CUT.flat) return -300 + (t - CUT.lie) * 20;
  if (t < CUT.over) return lerp(-190, -62, (t - CUT.flat) / 2.6);
  if (t < CUT.inches) return lerp(-60, 12, clamp((t - CUT.over) / 1.7));
  if (t < CUT.twist) return 14 + (t - CUT.inches) * 60;
  return W.L * 2 + 4.3;                          // stopped: the gap between two cars is over your head
}
const runZ = (t) => 4 + (t - CUT.run) * 11;
function trainFX(t) {
  const T = W.tr, z = nose(t); T.T.position.set(0, 0, z);
  T.T.visible = !inT(t, CUT.wave, CUT.brake) && !inT(t, CUT.nogap, CUT.lie) && t < CUT.rew && !inT(t, CUT.count, CUT.rail);
  const lit = t < CUT.twist;
  T.glows.forEach((g) => { g.visible = lit; const s = clamp(Math.abs(W.camPos.z - z) * 0.11, 2.2, 22); g.scale.set(s, s, 1); g.material.opacity = inT(t, CUT.top, CUT.wave) || inT(t, CUT.brake, CUT.notime) ? 0.25 : inT(t, CUT.flat, CUT.inches) ? 0.75 : 1; });
  T.spot.intensity = lit ? qn('spot', 520) : 0;
  W.head.intensity = 0; T.plate.visible = inT(t, CUT.top, CUT.wave);
  // the headlights as a warm key on you where the train itself isn't in view
  const hl = (k, x, y, zz, tx, ty, tz) => { W.head.intensity = k; W.head.position.set(x, y, zz); W.head.target.position.set(tx, ty, tz); W.head.target.updateMatrixWorld(); };
  if (inT(t, CUT.run, CUT.top)) hl(170, 1, 8, runZ(t) - 22, HX, 3, runZ(t));
  else if (inT(t, CUT.wave, CUT.brake)) hl(170, 0, 7, 34, 3.8, 3, 64);
  else if (inT(t, CUT.notime, CUT.gap)) hl(130 + 80 * smooth(CUT.notime, CUT.gap, t), 0.5, 8, Z0 - 26, HX, 3, Z0);
  else if (inT(t, CUT.climb, CUT.chest) || inT(t, CUT.bars, CUT.count)) hl(60, 1, 8, Z0 - 28, HX, 3, Z0);
  else if (inT(t, CUT.count, CUT.rail)) hl(50, 2, 10, Z0 - 24, HX, 1, Z0);
}

// ---- pose helpers
function base(c, x, y, z, yaw) { rs(c); c.root.position.set(x, y, z); c.root.rotation.set(0, yaw, 0, 'YXZ'); c.hips.position.y = c.hipY; for (const s of [0, 1]) { c.arms[s].rotation.set(0.04, 0, 0.1 * c.sx[s]); c.elbow[s].rotation.x = -0.2; } }
function squat(c, k) { const a = 1.15 * k; for (const s of [0, 1]) { c.legs[s].rotation.x = -a; c.knee[s].rotation.x = a * 1.75; } c.hips.position.y = c.hipY - (c.J.thigh * (1 - Math.cos(a)) + c.J.shin * (1 - Math.cos(a * 0.75))); c.torso.rotation.x = 0.35 * k; }
function runPose(c, t, sp = 13, lean = 0.28) {
  const p = Math.sin(t * sp), q = Math.cos(t * sp); c.legs[0].rotation.x = -p * 0.95; c.legs[1].rotation.x = p * 0.95; c.knee[0].rotation.x = 0.25 + Math.max(0, q) * 1.3; c.knee[1].rotation.x = 0.25 + Math.max(0, -q) * 1.3;
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set((s ? -p : p) * 1.0, 0, c.sx[s] * 0.06); c.elbow[s].rotation.x = -1.3; }
  c.hips.position.y = c.hipY + Math.abs(q) * 0.18; c.torso.rotation.x = lean;
}
const grounded = (c, y) => { const lo = W.lowest(c); c.root.position.y += y - lo; };
// face down: pitch k 0..1 (standing -> prone), the hips over (x, z), y = the ground under it
function prone(c, x, z, yaw, k, y, o = {}) {
  base(c, 0, 0, 0, yaw); c.root.rotation.set(Math.PI / 2 * k, yaw, 0, 'YXZ');
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(o.arms === 'up' ? -2.7 : 0, 0, (o.arms === 'up' ? 0.05 : 0.03) * c.sx[s]); c.elbow[s].rotation.x = o.arms === 'up' ? -0.2 : -0.02; c.legs[s].rotation.x = 0; c.knee[s].rotation.x = 0.03; }
  c.neck.rotation.x = o.neck ?? -0.35;
  c.root.updateMatrixWorld(true); const h = c.hips.getWorldPosition(v3()); c.root.position.x += x - h.x; c.root.position.z += z - h.z;
  grounded(c, y + 0.015);
}
// hands on the platform edge, hauling up and slipping back, about once a second
function climbPose(c, t, x, z) {
  const ph = (t * 0.95) % 1, k = Math.max(0, ph < 0.55 ? easeInOut(ph / 0.55) : 1 - easeOut(Math.min(1, (ph - 0.55) / 0.35)));
  base(c, x, 1.05 * k, z, Math.PI / 2); c.torso.rotation.x = 0.28 + 0.12 * k;
  for (const s of [0, 1]) { const w = Math.sin(t * 13 + s * Math.PI); c.legs[s].rotation.x = -0.25 * k - 0.45 * k * Math.max(0, w); c.knee[s].rotation.x = 0.5 * k + 0.7 * k * Math.max(0, w); }
  c.root.updateMatrixWorld(true);
  for (const s of [0, 1]) reach(c, s, v3(D.PE + 0.25, D.PT + 0.22, z - c.sx[s] * 1.15 * c.q), v3(-0.2, -1, -c.sx[s] * 0.5));
  if (k < 0.04) grounded(c, 0.01);
}

// ---- you, per shot
function poseYou(t) {
  const c = W.you; c.root.visible = true; let fc = 'scared', look = null, closed = false;
  const tt = t >= CUT.rew ? REW(t) : t;
  if (tt < CUT.climb) {
    // off the edge, down onto the bed, a deep landing crouch, up and round to the headlights; (the loop: rewound, teetering on the edge)
    const a = clamp(tt / 0.85);
    if (t >= 63.1) { base(c, D.PE + 1.1, D.PT + 0.12, Z0 - 2, -0.9); const w = Math.sin(t * 9) * 0.09; c.torso.rotation.x = 0.1 + w * 0.4; for (const s of [0, 1]) { c.arms[s].rotation.set(0.2 * Math.sin(t * 15 + s * 3), 0, (0.5 + 0.35 * Math.sin(t * 15 + s)) * c.sx[s]); c.elbow[s].rotation.x = -0.4; } c.root.rotation.z = w * 0.5; fc = 'gasp'; }
    else if (tt < 0.85) { base(c, lerp(D.PE + 0.1, HX, easeOut(a)), lerp(D.PT + 0.6, 0.02, a * a) + 0.7 * Math.sin(Math.PI * a) * (1 - a), Z0, lerp(-0.9, -0.35, a)); c.torso.rotation.x = 0.25; c.legs[0].rotation.x = -0.7 * (1 - a * 0.6); c.knee[0].rotation.x = 0.9 * (1 - a * 0.5); c.legs[1].rotation.x = 0.35 * (1 - a); c.knee[1].rotation.x = 0.5 * (1 - a); for (const s of [0, 1]) { c.arms[s].rotation.set(-0.5 + 0.5 * Math.sin(tt * 24 + s * 2), 0, (1.5 + 0.4 * Math.sin(tt * 21 + s)) * c.sx[s]); c.elbow[s].rotation.x = -0.5; } fc = 'gasp'; }
    else { const k = tt < 1.0 ? smooth(0.83, 1.0, tt) : 1 - easeInOut(clamp((tt - 1.15) / 0.45)); base(c, HX, 0, Z0, lerp(-0.35, 0.05, easeInOut(clamp((tt - 1.1) / 0.5)))); squat(c, k * 0.95); for (const s of [0, 1]) { c.arms[s].rotation.set(-0.5 * k, 0, (0.12 + 0.6 * k) * c.sx[s]); c.elbow[s].rotation.x = -0.25 - 0.4 * k; } grounded(c, 0.01); fc = tt < 1.3 ? 'pain' : 'scared'; if (tt > 1.6) c.neck.rotation.y = 0.6 * Math.sin((tt - 1.6) * 8); }
  } else if (t < CUT.chest || inT(t, CUT.bars, CUT.rail)) { climbPose(c, t, 4.5, Z0); fc = 'pain'; look = v3(D.PE + 3, D.PT + 1.5, Z0); }
  else if (t < CUT.bars) { base(c, HX - 0.4, 0, Z0 - 2.2, 1.15); grounded(c, 0.01); fc = 'nervous'; for (const s of [0, 1]) { c.arms[s].rotation.x = 0.1; c.elbow[s].rotation.x = -0.35; } look = v3(D.PE + 2, D.PT + 1, Z0 - 2); }
  else if (t < CUT.never) c.root.visible = false;
  else if (t < CUT.volts) {
    // between the rails: the hand goes out toward the third rail, jerks back; then again
    const r = t < 20.1 ? easeInOut(clamp((t - 19.25) / 0.7)) : 1 - easeOut(clamp((t - 20.1) / 0.18)), r2 = t > 20.4 ? easeInOut(clamp((t - 20.5) / 0.4)) * (1 - easeOut(clamp((t - 21.05) / 0.16))) : 0, rr = Math.max(r, r2);
    base(c, -4.0, 0, 0.5, -Math.PI / 2 + 0.3); squat(c, 0.12); c.torso.rotation.x = 0.1 + 0.12 * rr; grounded(c, 0.01);
    c.root.updateMatrixWorld(true); const sd = c.sx[0] < 0 ? 0 : 1; reach(c, sd, v3(lerp(-3.9, D.R3 + 0.75, rr), lerp(5.0, 2.95, rr), lerp(2.2, 1.5, rr)), v3(0.3, -1, 0.4)); const o = 1 - sd; c.arms[o].rotation.set(0.5, 0, 0.6 * c.sx[o]); c.elbow[o].rotation.x = -0.7;
    fc = rr > 0.5 ? 'nervous' : 'shocked'; look = v3(D.R3, 2, 0);
  } else if (t < CUT.run) c.root.visible = false;
  else if (t < CUT.top) { base(c, HX, 0, runZ(t), 0); runPose(c, t); const lo = W.lowest(c); if (lo < 0.01) c.root.position.y += 0.01 - lo; fc = 'terrified'; c.neck.rotation.x = -0.2; }
  else if (t < CUT.wave) { const u = (t - CUT.top) / 3.8 * 1.15, go = u < 1; base(c, HX, 0, lerp(8, 66, Math.min(1, u)), 0); if (go) runPose(c, t); grounded(c, go ? 0.16 : 0.01); }
  else if (t < CUT.notime) {
    // both arms crossing over the head, facing the train
    base(c, 4.3, 0, t < CUT.brake ? 64 : 58, Math.PI); const w = Math.sin((t - 32.1) * 11);
    for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-2.75, 0, (-0.1 + 0.55 * w) * c.sx[s] * -1); c.elbow[s].rotation.x = -0.25; } c.root.position.y = 0.12 * Math.abs(w); c.torso.rotation.z = 0.05 * w; fc = 'shocked'; c.neck.rotation.x = -0.1;
  } else if (t < CUT.gap) { base(c, HX, 0, Z0, lerp(0.35, 0.05, smooth(36.4, 36.8, t))); grounded(c, 0.01); fc = 'terrified'; c.neck.rotation.y = -0.6 * Math.sin((t - 36.4) * 7); for (const s of [0, 1]) { c.arms[s].rotation.x = -0.35; c.elbow[s].rotation.x = -0.9; } c.torso.rotation.x = 0.05 + 0.03 * Math.sin(t * 22); }
  else if (t < CUT.nogap) {
    // the dive: flat toward the edge, then the crawl-slide in under it, along the wall
    const d1 = easeInOut(clamp((t - 37.85) / 0.4)), d2 = easeInOut(clamp((t - 38.25) / 0.75)), zc = SEC.gapZ - 4.4;
    if (t < 38.25) prone(c, lerp(1.0, 3.0, d1), zc, Math.PI / 2, d1, lerp(0.0, 0.72, d1), { arms: 'up' });
    else if (t < 39.0) { prone(c, lerp(3.0, 8.95, d2), zc, lerp(Math.PI / 2, 0, easeInOut(clamp((t - 38.5) / 0.5))), 1, 0.72 * (1 - smooth(0.45, 0.9, d2)), { arms: 'up', neck: -0.3 }); for (const s of [0, 1]) c.knee[s].rotation.x = 0.5 * Math.max(0, Math.sin(t * 16 + s * 3)); }
    else { const jt = t > 39.3 ? 0.012 * Math.sin(t * 70) : 0; prone(c, 8.95 + jt, zc, 0, 1, 0, { arms: 'up', neck: lerp(-0.12, -0.75, smooth(41.0, 41.2, t)) + jt * 3 }); }
    fc = 'pain'; closed = t > 39.3;
  } else if (t < CUT.lie) { base(c, HX, 0, Z0 + 1, lerp(Math.PI / 2 + 0.25, -0.95, easeInOut(clamp((t - 43.85) / 0.35)))); c.torso.rotation.x = 0.12; for (const s of [0, 1]) { c.arms[s].rotation.set(-0.75, 0, 0.18 * c.sx[s]); c.elbow[s].rotation.x = -0.7 - 0.1 * Math.sin(t * 6); } c.neck.rotation.x = 0.2 * (1 - smooth(43.9, 44.1, t)); grounded(c, 0.01); fc = t < 43.9 ? 'shocked' : 'scared'; }
  else if (t < CUT.live) {
    // face down between the rails; arms in, head down; later the mistake: pushing up
    const k = easeInOut(clamp((t - 45.15) / 0.45)), armsIn = smooth(48.35, 48.6, t), headDn = smooth(49.25, 49.5, t);
    const push = t >= CUT.up ? smooth(55.75, 56.25, t) * (1 - smooth(56.75, 57.15, t)) : 0;
    prone(c, 0, Z0, 0, k, D.TY, { neck: lerp(lerp(lerp(-0.5, 0.05, headDn), -0.85, smooth(54.5, 54.8, t) * (1 - smooth(56.8, 57.1, t))), -0.5, push) });
    for (const s of [0, 1]) { const out = k * (1 - armsIn); c.arms[s].rotation.set(lerp(0.0, -0.35, out), 0, (0.03 + 0.1 * out) * c.sx[s]); c.elbow[s].rotation.x = -0.02 - 0.2 * out; }
    if (push > 0) { c.torso.rotation.x = -0.28 * push; for (const s of [0, 1]) { c.arms[s].rotation.set(-0.95 * push, 0, 0.1 * c.sx[s]); c.elbow[s].rotation.x = -0.5 * push; } }
    if (t > 50.2 && t < CUT.twist) c.root.position.x += 0.008 * Math.sin(t * 75);
    grounded(c, D.TY + 0.015); fc = push > 0.2 ? 'nervous' : 'terrified'; closed = t > 49.4 && push < 0.2 && !inT(t, 54.6, 56.95);
  } else c.root.visible = false;
  c.root.updateMatrixWorld(true); if (look) lookAtP(c, look, 0.7, 1.0);
  face(c, fc, t, 0.25, { closed, noBlink: true });
}

function poseOthers(t) {
  const { blue, teal, toy, city, staff } = W, running = inT(t, CUT.run, CUT.top);
  const at = (c, x, z, yaw, walk) => { base(c, x, D.PT + 0.01, z, yaw); if (walk) { const w = t * 7.5; for (const s of [0, 1]) { const g = s ? -1 : 1; c.legs[s].rotation.x = g * Math.sin(w) * 0.5; c.knee[s].rotation.x = Math.max(0, -g * Math.cos(w)) * 0.6; c.arms[s].rotation.x = -g * Math.sin(w) * 0.4; } } };
  const panic = t < CUT.rew;
  // the bystanders: at the edge behind you, shouting and pointing down
  at(blue, 11.4, running ? runZ(t) - 16 : inT(t, CUT.notime, CUT.gap) ? Z0 - 7 : Z0 - 9, running ? -0.9 : -Math.PI / 2 + 0.2);
  const sd = blue.sx[0] < 0 ? 0 : 1; if (panic && t > 1.2) { blue.torso.rotation.x = 0.18; blue.arms[sd].rotation.set(-1.25 + 0.15 * Math.sin(t * 9), 0, 0.1 * blue.sx[sd]); blue.elbow[sd].rotation.x = -0.1; blue.arms[1 - sd].rotation.set(-0.4, 0, 0.4 * blue.sx[1 - sd]); }
  face(blue, panic && t > 0.5 ? 'shocked' : 'neutral', t, 0.5);
  at(teal, 17, running ? 24 : Z0 - 22, -Math.PI / 2 - 0.3); for (const s of [0, 1]) { teal.arms[s].rotation.set(-2.1, 0, 0.1 * teal.sx[s]); teal.elbow[s].rotation.x = -1.7; } face(teal, 'shocked', t, 0.7);
  at(city, 20, -30 + ((t * 3) % 12), 0, true); face(city, 'neutral', t, 0.1);
  at(toy, 24.5, running ? 8 : Z0 - 13, -Math.PI / 2); face(toy, t > 0.8 && panic ? 'surprised' : 'happy', t, 0.35);
  if (running) { blue.root.position.z = 12; blue.root.position.x = 10.6; blue.root.rotation.y = -Math.PI / 2 + 0.3; }
  // the station worker: walks up along the stopped train, then points down at the tracks and calls it in
  const sv = inT(t, CUT.staff, CUT.rew); staff.root.visible = sv; W.radio.visible = sv;
  if (sv) {
    const w = clamp((t - CUT.staff) / 1.35), go = w < 1; at(staff, 9.6, lerp(-16, -4.2, w), go ? 0 : lerp(0, 0.35, smooth(CUT.staff + 1.35, CUT.staff + 1.6, t)), go);
    const a = staff.sx[0] < 0 ? 0 : 1, b = 1 - a, pt = smooth(60.75, 61.0, t); staff.arms[a].rotation.set(lerp(staff.arms[a].rotation.x, -0.55 + 0.08 * Math.sin(t * 8), pt), 0, (0.08 + 0.95 * pt) * staff.sx[a]); staff.elbow[a].rotation.x = lerp(-0.2, -0.05, pt);
    staff.arms[b].rotation.set(-1.5, 0, -0.15 * staff.sx[b]); staff.elbow[b].rotation.x = -1.75; staff.torso.rotation.x = 0.12 * pt; staff.neck.rotation.x = 0.15 * pt; staff.root.updateMatrixWorld(true);
    W.radio.position.copy(staff.elbow[b].localToWorld(v3(0, -staff.J.fa * 0.92, 0.35))); W.radio.rotation.y = staff.root.rotation.y; face(staff, pt > 0.5 ? 'focused' : 'nervous', t, 0.4);
  }
  for (const c of [blue, teal, city, toy]) c.root.visible = !inT(t, CUT.inches, CUT.rew) && !inT(t, CUT.chest, CUT.bars) && !inT(t, CUT.wave, CUT.notime) && !inT(t, CUT.nogap, CUT.lie);
}

function setState(t) {
  const st = W.st, sec = W.sec, r = W.rend;
  st.roof.visible = !(inT(t, CUT.count, CUT.rail) || inT(t, CUT.never, CUT.volts) || inT(t, CUT.top, CUT.wave) || inT(t, CUT.lie, CUT.flat) || inT(t, CUT.climb, CUT.chest));
  st.gapWall.visible = inT(t, CUT.nogap, CUT.lie);
  const sz = inT(t, CUT.chest, CUT.bars) ? SEC.chestZ : inT(t, CUT.gap, CUT.wall) ? SEC.gapZ : inT(t, CUT.inches, CUT.twist) ? SEC.inchZ : null;
  if (sz != null) { W.clip.constant = sz; r.clippingPlanes = [W.clip]; sec.G.visible = true; sec.G.position.z = sz - 0.02; sec.C.visible = inT(t, CUT.gap, CUT.wall) && nose(t) > sz; sec.U.visible = inT(t, CUT.inches, CUT.twist) && t > 52.35; } else { r.clippingPlanes = []; sec.G.visible = false; }
  const hot = inT(t, 17.3, CUT.lights) || inT(t, CUT.live, CUT.staff);
  st.r3m.emissiveIntensity = hot ? 0.75 + 0.2 * Math.sin(t * 22) : 0; st.r3m.color.set(hot ? '#e0361a' : '#8d7c6c');
  W.railGlow.intensity = hot ? 22 + 8 * Math.sin(t * 22) : 0; W.railGlow.position.set(D.R3 - 1.5, 3.5, inT(t, CUT.live, CUT.staff) ? -4 : inT(t, CUT.rail, CUT.never) ? 12 : 2);
  const dim = inT(t, CUT.twist, CUT.live) ? 0.55 : 1; st.lamps.forEach((l) => { l.intensity = 150 * dim; });
  const u = W.under; u.intensity = 0;
  if (inT(t, CUT.twist, CUT.live)) { u.intensity = 120; u.position.set(-3.4, 2.4, Z0 + 9); } else if (inT(t, CUT.wall, CUT.nogap)) { u.intensity = 22; u.position.set(7.2, 3.2, SEC.gapZ + 2); } else if (inT(t, CUT.gap, CUT.wall)) { u.intensity = 50; u.position.set(7.5, 3.0, SEC.gapZ + 3); } else if (inT(t, CUT.brake, CUT.notime)) { u.intensity = 90; u.position.copy(W.camPos).add(v3(-0.6, 1.2, 0)); } else if (inT(t, CUT.inches, CUT.twist)) { u.intensity = 50; u.position.set(0.5, 3, SEC.inchZ + 4); }
}

// ---- 3D effects (pure in t)
function fx(t, tq, cam) {
  const sl = [];
  const ring = (t0, p, n, sp, size, a, dur = 0.8) => { if (t < t0 || t > t0 + dur) return; for (let j = 0; j < n; j++) { const an = j / n * 6.283; sl.push({ t0, pos: p.clone().add(v3(Math.cos(an) * 0.5, 0.2, Math.sin(an) * 0.5)), vel: v3(Math.cos(an) * sp, 0.8, Math.sin(an) * sp), size, dur, color: '#d9b68a', alpha: a }); } };
  ring(0.85, v3(HX, 0, Z0), 16, 4.5, 0.9, 0.5); ring(38.22, v3(3, 0.3, SEC.gapZ - 4), 12, 3.5, 0.8, 0.45); ring(38.85, v3(8, 0.1, SEC.gapZ - 3), 12, 3, 0.8, 0.45); ring(45.55, v3(0, D.TY, Z0 + 2), 14, 3.2, 0.8, 0.4);
  if (inT(t, CUT.run, CUT.top)) for (let k = Math.ceil((t - 0.6) * 6); k <= t * 6; k++) { const a = k / 6; if (a >= CUT.run) sl.push({ t0: a, pos: v3(HX + (k % 2 ? 0.5 : -0.5), 0.15, runZ(a)), vel: v3(0, 1, -2), size: 0.7, dur: 0.6, color: '#d9b68a', alpha: 0.4 }); }
  W.smoke.set(t, sl);
  // arcs off the third rail
  W.bolts.forEach((b) => { b.mesh.visible = false; });
  const zc = inT(t, 17.3, CUT.never) ? 12 : inT(t, CUT.volts, CUT.lights) ? 3 : inT(t, CUT.live, CUT.staff) ? -3 : inT(t, 19.95, 20.2) || inT(t, 20.95, 21.2) ? 0.3 : null;
  const hold = Math.floor(tq * 15 + 1e-4);
  if (zc != null) W.bolts.forEach((B, i) => { if (R1(hold * 3 + i) < 0.35 && i > 2) return; const s = hold * 7 + i * 13, z = zc + (R1(s) - 0.5) * 11, y0 = 1.55; B.mesh.visible = true; B.update(v3(D.R3, y0, z), v3(D.R3 - 0.6 - R1(s + 4) * 0.9, y0 + 0.3 + R1(s + 2) * 2.2, z + (R1(s + 1) - 0.5) * 3.4), { cameraPos: cam.position, seed: s, widthStart: 0.085, widthEnd: 0.015, jitter: 0.4 }); });
  // sparks: the brake shoes; the rail
  const pos = W.sparks.geometry.attributes.position; let n = 0;
  const spray = (t0, t1, rate, org, vel, life) => { const a = Math.max(t0, t - life), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= b * rate && n < 398; k++) { const tb = k / rate, age = t - tb, o = org(tb, k), v = vel(k), p = (q) => v3(o.x + v.x * q, Math.max(0.03, o.y + v.y * q - 6 * q * q), o.z + v.z * q), A = p(age), B2 = p(Math.max(0, age - 0.035)); pos.setXYZ(n * 2, A.x, A.y, A.z); pos.setXYZ(n * 2 + 1, B2.x, B2.y, B2.z); n++; } };
  if (inT(t, CUT.brake, CUT.notime)) for (const w of W.wheelZ) spray(CUT.brake - 0.3, 35.9, 150, (tb) => v3(-D.RX, D.RT + 0.05, nose(Math.max(CUT.brake, tb)) + w), (k) => v3((R1(k) - 0.5) * 5 - 1, 1.5 + R1(k + 3) * 5, 4 + R1(k + 5) * 10), 0.75);
  if (zc != null) spray(t - 1, t, 70, (tb, k) => v3(D.R3, 1.6, zc + (R1(k) - 0.5) * 10), (k) => v3((R1(k + 1) - 0.6) * 4, 2 + R1(k + 3) * 5, (R1(k + 5) - 0.5) * 5), 0.6);
  W.sparks.geometry.setDrawRange(0, n * 2); pos.needsUpdate = true; W.sparks.visible = n > 0;
  W.moteT(t); W.motes.position.z = cam.position.z;
}
const VOLT = Math.round(22.8 * 60), LAND = 0.85;
function post(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  if (Math.round(tq * 60) === VOLT) { im.uImpactMode.value = 0; im.uImpactFrame.value = 1; im.uWashColorA.value.setRGB(1.0, 0.42, 0.06); im.uWashColorB.value.setRGB(1.0, 0.84, 0.5); K.setImpactTargetWorldPos(W.impact, v3(D.R3, 1.6, 3), cam); }
  im.uChroma.value = 0;
  const a = { focus: 0, streak: 0, impact: 0 }, fl = (focus, cx, cy, inner) => Object.assign(a, { focus, color: 'rgba(255,236,200,0.34)', cx, cy, inner });
  if (inT(t, LAND, LAND + 0.4)) fl(0.6 * (1 - (t - LAND) / 0.4), 0.5, 0.62, 0.62);
  if (inT(t, CUT.run, CUT.top)) fl(0.38, 0.5, 0.5, 0.78);
  if (inT(t, CUT.notime, CUT.gap)) fl(0.5, 0.55, 0.5, 0.72);
  if (inT(t, 51.2, CUT.inches)) fl(0.45, 0.5, 0.45, 0.7);
  W.afx.set(t, a);
  if (inT(t, 17.3, CUT.never)) W.cm.set({ mono: 1, tint: '#c9a27a', tintAmt: 0.7, contrast: 1.1, only: [W.st.r3], keepSat: 1.2 });
  else if (inT(t, CUT.twist, CUT.up)) W.cm.set({ mono: 1, tint: '#d0a878', tintAmt: 0.8, contrast: 1.15, only: [W.you.root], keepSat: 1.25 });
  else W.cm.set({ mono: 0 });
}

// ---- shots
function shots() {
  const S = [], add = (name, f) => S.push({ name, t0: () => CUT[name], t1: () => 0, f });
  add('fall', (u) => ({ pos: v3(-1.6, 3.2, 15.5 - u * 1.5), look: v3(4.8, 6.1 - 1.9 * smooth(0.2, 0.5, u), 0), fov: 56 }));
  add('climb', (u) => ({ pos: v3(0.4, 12.6 - u * 0.5, Z0 + 5.2), look: v3(5.2, 3.3, Z0 - 0.4), fov: 50 }));
  add('chest', (u) => ({ pos: v3(5.0 - u * 0.3, 5.4, SEC.chestZ + 19 - u), look: v3(4.6, 3.6, SEC.chestZ), fov: 56 }));
  add('bars', (u) => ({ pos: v3(1.0, 4.4, Z0 + 9.2 - u * 0.8), look: v3(4.7, 3.5, Z0 - 0.6), fov: 56 }));
  add('count', (u) => { const e = easeInOut(Math.min(1, u * 1.15)); return { pos: v3(3, lerp(20, 58, e), Z0 + 0.5), look: v3(3, 0, Z0 - 0.5), fov: 48 }; });
  add('rail', (u) => ({ pos: v3(-9.6 + u * 0.4, 3.2, 25 - u * 4), look: v3(-5.4, 2.5, 6 - u * 2), fov: 54 }));
  add('never', (u) => ({ pos: v3(-5.6, 10.6 - u * 0.5, 9.2), look: v3(-4.9, 2.2, 0.3), fov: 50 }));
  add('volts', (u) => ({ pos: v3(-10.0, 2.5, 11.5 - u * 1.3), look: v3(-6.0, 2.4, 1), fov: 56 }));
  add('lights', (u) => ({ pos: v3(0.4, 4.2, 16 - u * 2), look: v3(0.6, 5.2, -40), fov: 56 }));
  add('run', (u, t) => ({ pos: v3(1.9, 3.6, runZ(t) + 10.6), look: v3(3.8, 3.7, runZ(t)), fov: 56 }));
  // straight down, +z (the far end) at the top of the frame
  add('top', () => ({ pos: v3(10, 70, 44), look: v3(10, 0, 45), fov: 64 }));
  add('wave', (u) => ({ pos: v3(0.6, 7.4 - u * 0.5, lerp(47, 53, easeOut(u))), look: v3(3.5, 3.9, 64), fov: 50 }));
  add('brake', (u, t) => { const z = nose(t); return { pos: v3(-5.3, 1.9, z + 5.0), look: v3(-3.9, 1.8, z - 3.2), fov: 54 }; });
  add('notime', (u) => ({ pos: v3(0.6, 4.4, Z0 + 10.6 - u * 0.9), look: v3(4.7, 4.9, Z0 - 0.6), fov: 56 }));
  add('gap', () => ({ pos: v3(5.8, 5.4, SEC.gapZ + 17), look: v3(5.5, 4.6, SEC.gapZ), fov: 56 }));
  add('wall', (u) => ({ pos: v3(8.2 - u * 0.2, 2.3, SEC.gapZ + 5.4 - u * 0.5), look: v3(7.6, 1.4, SEC.gapZ - 8), fov: 60 }));
  add('nogap', (u) => ({ pos: v3(-5.6, 4.2, Z0 + 6.4 - u * 0.5), look: v3(3.6, 4.0, Z0 + 0.4), fov: 56 }));
  add('lie', (u) => ({ pos: v3(-2.1, 22 - u * 1.2, Z0 - 0.8), look: v3(-2.1, 0, Z0 + 0.2), fov: 50 }));
  add('flat', (u) => ({ pos: v3(1.2, 3.5, Z0 + 12.6 - u * 1.2), look: v3(0.1, 1.9, Z0 - 3), fov: 56 }));
  add('over', (u) => ({ pos: v3(0.9, 4.4, 24 - u), look: v3(0.2, 5.4, -4), fov: 52 }));
  add('inches', (u) => ({ pos: v3(0.2, 2.6, SEC.inchZ + 10.2 - u * 0.4), look: v3(0.2, 1.7, SEC.inchZ), fov: 54 }));
  add('twist', (u) => ({ pos: v3(0.4, 1.0, Z0 + 9.6 - u * 0.7), look: v3(0, 0.8, Z0), fov: 50 }));
  add('up', (u) => ({ pos: v3(0.5, 0.9, Z0 + 8.6 - u * 0.5), look: v3(0, 1.1, Z0), fov: 50 }));
  add('live', (u) => ({ pos: v3(-10.2, 2.5, 4.6 - u * 0.8), look: v3(-6.2, 2.3, -4), fov: 56 }));
  add('staff', (u) => ({ pos: v3(11.2, D.PT + 4.3, 4.6 - u * 0.4), look: v3(9.2, D.PT + 3.7, -5), fov: 54 }));
  add('rew', () => ({ pos: v3(-1.6, 3.2, 15.5), look: v3(4.8, 6.1, 0), fov: 56 }));
  S.sort((a, b) => a.t0() - b.t0()); S.forEach((x, i) => { const v = S[i + 1] ? S[i + 1].t0() : 64.6; x.t1 = () => v; }); return S;
}

// ---- the 2D layer
const YEL = '#ffd23a', RED = '#ff4438', GRN = '#2fd673', WHT = '#ffffff', INK = '#1a0e06';
function ui(t) {
  const x = W.ui, cam = ctx.camera; x.clearRect(0, 0, 1080, 1920); if (Q.get('noui')) return;
  const F = (s) => `900 ${s}px ITTInter, sans-serif`;
  const pr = (p) => { const q = p.clone().project(cam); return [(q.x * 0.5 + 0.5) * 1080, (0.5 - q.y * 0.5) * 1920]; };
  const pp = (a, d = 0.14) => (a < 0 ? 0 : a < d ? easeOut(a / d) * 1.12 : 1 + 0.12 * Math.exp(-(a - d) * 18));
  const text = (s, X, Y, size, col, sc = 1) => { if (sc <= 0) return; x.save(); x.translate(X, Y); x.scale(sc, sc); x.font = F(size); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = size * 0.2; x.strokeStyle = INK; x.strokeText(s, 0, 4); x.strokeText(s, 0, 0); x.fillStyle = col; x.fillText(s, 0, 0); x.restore(); };
  const big = (s, a, b, col, Y = 1400, size = 118) => { if (inT(t, a, b)) text(s, 540, Y, size, col, pp(t - a)); };
  const pill = (s, X, Y, bg, fg, sc = 1, size = 42) => { if (sc <= 0) return; x.save(); x.translate(X, Y); x.scale(sc, sc); x.font = F(size); const w = x.measureText(s).width + 52, h = size * 1.65; x.fillStyle = 'rgba(20,10,4,0.45)'; x.beginPath(); x.roundRect(-w / 2, -h / 2 + 6, w, h, h / 2); x.fill(); x.fillStyle = bg; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, h / 2); x.fill(); x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 0, 2); x.restore(); };
  // a label with a leader to a world point
  const label = (s, a, b, wp, dx, dy, bg, fg = INK) => { if (!inT(t, a, b)) return; const [X, Y] = pr(wp), lx = clamp(X + dx, 190, 890), ly = clamp(Y + dy, 520, 1560); x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(X, Y); x.lineTo(lx, ly); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(X, Y, 11, 0, 7); x.fill(); pill(s, lx, ly, bg, fg, pp(t - a)); };
  const badge = (ok, X, Y, a, b) => { if (!inT(t, a, b)) return; const s = pp(t - a); x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = ok ? GRN : RED; x.beginPath(); x.arc(0, 0, 68, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 17; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); if (ok) { x.moveTo(-30, 2); x.lineTo(-8, 26); x.lineTo(32, -24); } else { x.moveTo(-25, -25); x.lineTo(25, 25); x.moveTo(25, -25); x.lineTo(-25, 25); } x.stroke(); x.restore(); };
  const dim = (A, B, col, w = 26) => { x.strokeStyle = col; x.lineWidth = 8; x.beginPath(); x.moveTo(...A); x.lineTo(...B); for (const p of [A, B]) { x.moveTo(p[0] - w, p[1]); x.lineTo(p[0] + w, p[1]); } x.stroke(); };
  // the train clock
  if (t < CUT.rew) {
    let h = 'TRAIN IN', v, col = YEL; const mm = (n) => `0:${String(n).padStart(2, '0')}`;
    if (t < 26.01) { const n = Math.min(26, Math.floor(27 - t)); v = mm(n); if (n <= 5) col = RED; } else if (t < CUT.wave) { h = 'TRAIN'; v = 'ARRIVING'; col = RED; } else if (t < CUT.notime) { h = 'TRAIN'; v = 'BRAKING'; } else if (t < 39.2) { v = mm(Math.max(1, Math.floor(40 - t))); col = RED; } else if (t < CUT.nogap) { h = 'TRAIN'; v = 'PASSING'; col = RED; } else if (t < CUT.over) { v = mm(Math.max(1, Math.floor(51 - t))); col = RED; } else if (t < CUT.twist) { h = 'TRAIN'; v = 'PASSING'; col = RED; } else if (t < CUT.live) { h = 'TRAIN'; v = 'STOPPED'; } else { h = '3RD RAIL'; const off = t >= 60.75; v = off ? 'POWER OFF' : 'LIVE 600 V'; col = off ? GRN : RED; }
    x.fillStyle = 'rgba(30,16,8,0.88)'; x.beginPath(); x.roundRect(44, 170, 450, 138, 24); x.fill(); x.strokeStyle = 'rgba(255,190,110,0.55)'; x.lineWidth = 4; x.stroke();
    x.textAlign = 'left'; x.textBaseline = 'middle'; x.font = F(32); x.fillStyle = '#ffe9c9'; x.fillText(h, 76, 210); x.font = F(54); x.fillStyle = col; x.fillText(v, 120, 266); if (col !== RED || t % 0.5 < 0.32) { x.beginPath(); x.arc(92, 264, 14, 0, 7); x.fill(); }
  }
  // captions: the reference's chunks; a word lights when it's said
  const c = ctx.TL.chunks.find((q) => t >= q.start && t < q.end);
  if (c) {
    let size = 84; x.font = F(size); const full = c.ws.map((w) => w.w).join(' '), mw = x.measureText(full).width; if (mw > 980) { size *= 980 / mw; x.font = F(size); }
    const sp = x.measureText(' ').width, tw = x.measureText(full).width, Y = 400; let X = 540 - tw / 2; x.textAlign = 'left'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    for (const w of c.ws) { x.lineWidth = size * 0.2; x.strokeStyle = INK; x.strokeText(w.w, X, Y + 4); x.strokeText(w.w, X, Y); x.fillStyle = t < w.t - 0.001 ? '#9a8c80' : w.hl ? YEL : WHT; x.fillText(w.w, X, Y); X += x.measureText(w.w).width + sp; }
  }
  // per shot
  badge(false, 700, 1130, 3.1, CUT.chest);
  if (inT(t, 5.1, CUT.bars)) { const A = pr(v3(D.PE - 0.5, D.PT, SEC.chestZ)), B = pr(v3(D.PE - 0.5, 0, SEC.chestZ)); dim(A, B, '#fff'); pill('4 FT', A[0] + 120, (A[1] + B[1]) / 2, '#fff', INK, pp(t - 5.1), 48); }
  big('CHEST HIGH', 5.65, CUT.bars, YEL, 1420);
  if (inT(t, 7.2, CUT.count)) {
    const bar = (Y, n, r, col, k, a) => { if (t < a) return; x.fillStyle = 'rgba(30,16,8,0.9)'; x.beginPath(); x.roundRect(80, Y, 900, 118, 26); x.fill(); x.font = F(44); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#fff'; x.fillText(n, 112, Y + 40); x.textAlign = 'right'; x.fillStyle = col; x.fillText(r, 948, Y + 40); x.fillStyle = 'rgba(255,230,200,0.22)'; x.beginPath(); x.roundRect(112, Y + 76, 836, 24, 12); x.fill(); x.fillStyle = col; x.beginPath(); x.roundRect(112, Y + 76, Math.max(24, 836 * clamp(k)), 24, 12); x.fill(); };
    bar(1300, 'YOU CLIMB', '10+ s', YEL, (t - 7.2) / 9, 7.2); bar(1440, 'TRAIN', '5 s', RED, (t - 7.5) / 2.2, 7.5); badge(false, 960, 1360, 9.5, CUT.count);
  }
  if (inT(t, 10.5, CUT.rail)) {
    const n = Math.round(1000 * (1 - Math.pow(1 - clamp((t - 10.6) / 3.0), 3))), dots = Math.floor(n / 1000 * 46);
    for (let i = 0; i < dots; i++) { const p = pr(v3((R1(i + 4) - 0.5) * 7, 0, Z0 + (R1(i * 3 + 1) - 0.5) * 60)); x.fillStyle = RED; x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(p[0], p[1], 13, 0, 7); x.fill(); x.stroke(); }
    text(t > 13.5 ? '1,000+' : n >= 1000 ? '1,000' : String(n), 540, 1330, 200, RED, t > 13.5 ? pp(t - 13.5) : 1); if (t > 10.9) text('TIMES A YEAR · NYC', 540, 1470, 66, WHT, pp(t - 10.9));
  }
  label('THIRD RAIL', 15.9, 17.3, v3(D.R3, 1.4, 9), 120, -330, RED, '#fff');
  label('WOODEN COVER', 17.8, CUT.never, v3(D.R3 + 0.2, 2.5, 8), 150, 420, '#fff');
  badge(false, 300, 1080, 19.95, 20.4); badge(false, 300, 1080, 20.7, CUT.volts); big('NEVER', 19.3, CUT.volts, RED, 1440, 150);
  label('600+ VOLTS', 22.2, CUT.lights, v3(D.R3, 1.5, 4), -120, 330, RED, '#fff');
  if (inT(t, 24.4, CUT.run)) { const [X, Y] = pr(v3(0, 6, nose(t))); pill('HEADLIGHTS', X, Y + 330, YEL, INK, pp(t - 24.4), 50); }
  big('THE OTHER WAY', 25.8, CUT.top, GRN, 1440, 104);
  if (inT(t, CUT.top, CUT.wave)) {
    const a = pr(v3(D.LW, 1, D.STOP)), b = pr(v3(D.PE + 2, 1, D.STOP)), y = pr(W.you.root.position), n = pr(v3(5, 12, nose(t))), m = Math.max(3, Math.round(26 - 24 * clamp((t - CUT.top) / 3.5)));
    x.strokeStyle = GRN; x.lineWidth = 9; x.setLineDash([28, 18]); x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); x.setLineDash([]);
    if (t > 28.9) pill('STOPS HERE', Math.min(a[0], b[0]) - 190, a[1], GRN, INK, pp(t - 28.9));
    if (t > 28.6) { x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(y[0] - 190, y[1]); x.lineTo(y[0] - 26, y[1]); x.stroke(); pill('YOU', y[0] - 230, y[1], '#fff', '#13803f', pp(t - 28.6)); }
    if (n[1] < 1700) pill(`${m} MPH`, pr(v3(0, 14, 0))[0], Math.max(a[1] + 100, Math.min(1760, n[1] + 130)), m < 8 ? GRN : RED, m < 8 ? INK : '#fff');
  }
  badge(true, 850, 640, 32.5, CUT.brake); big('WAVE', 32.2, CUT.brake, GRN, 1440, 160);
  if (inT(t, 34.1, CUT.notime)) pill('EMERGENCY BRAKE', 540, 1440, RED, '#fff', pp(t - 34.1), 58);
  big('NO TIME?', 36.5, CUT.gap, RED, 1420, 140);
  label('GAP', 40.1, CUT.wall, v3(9.6, 1.2, SEC.gapZ), 60, 420, GRN);
  big('FLAT TO THE WALL', 41.5, CUT.nogap, GRN, 1440, 92);
  badge(false, 850, 1010, 43.3, 44.1); big('LAST OPTION', 44.1, CUT.lie, YEL, 1420, 122);
  label('RAIL ✓', 46.3, CUT.flat, v3(D.RX, D.RT, Z0 - 2.5), 150, 190, GRN); label('RAIL ✓', 46.5, CUT.flat, v3(-D.RX, D.RT, Z0 - 2.5), 40, 320, GRN); label('THIRD RAIL', 46.8, CUT.flat, v3(D.R3 + 0.3, 2.4, Z0 - 1), 60, 320, RED, '#fff');
  if (inT(t, 47.75, CUT.over)) for (const [s, a, X] of [['FLAT', 47.75, 190], ['ARMS IN', 48.4, 500], ['HEAD DOWN', 49.3, 850]]) { const on = t >= a; pill((on ? '✓ ' : '') + s, X, 1480, on ? GRN : 'rgba(30,16,8,0.8)', on ? INK : '#d8c6b0', on ? pp(t - a) : 1, 44); }
  if (inT(t, 52.5, CUT.twist)) { const A = pr(v3(1.2, 1.42, SEC.inchZ)), B = pr(v3(1.2, W.backTop, SEC.inchZ)); dim(A, B, YEL, 22); pill('5 IN', A[0] + 180, (A[1] + B[1]) / 2, YEL, INK, pp(t - 52.5), 52); }
  big('INCHES TO SPARE', 52.75, CUT.twist, WHT, 1440, 100);
  big('TWIST', 54.6, CUT.up, YEL, 1440, 170);
  badge(false, 760, 1120, 56.3, 57.3); big("DON'T GET UP", 56.55, 57.75, RED, 1440, 112);
  label('STILL LIVE', 58.3, CUT.staff, v3(D.R3, 1.5, -3), -60, 330, RED, '#fff');
  if (inT(t, 60.1, CUT.rew)) label('STAFF', 60.1, CUT.rew, W.staff.neck.getWorldPosition(v3()).add(v3(0.6, -0.4, 0)), 250, 60, '#ffae2b');
  big('POWER OFF', 60.75, CUT.rew, GRN, 1440, 122);
  if (inT(t, CUT.rew, 63.1)) { x.fillStyle = 'rgba(255,240,215,0.16)'; for (let y = (Math.floor(t * 30) * 37) % 46; y < 1920; y += 46) x.fillRect(0, y, 1080, 3); x.fillStyle = 'rgba(255,240,215,0.22)'; x.fillRect(0, ((t - CUT.rew) * 2600) % 1920, 1080, 46); x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 8; for (const X of [430, 560]) { x.beginPath(); x.moveTo(X + 100, 900); x.lineTo(X, 965); x.lineTo(X + 100, 1030); x.closePath(); x.stroke(); x.fill(); } }
}

function renderAt(t) {
  t = Math.min(t, 64.56); const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t); W.camPos = sh.pos.clone();
  setState(t); trainFX(t); poseYou(t); poseOthers(t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, inT(t, CUT.top, CUT.wave) ? { ...ENV, exposure: 0.86 } : inT(t, CUT.climb, CUT.chest) ? { ...ENV, exposure: 0.95 } : ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  fx(t, tq, cam); post(t, tq, cam);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(22.8, 0.3, 0.6), inT(t, 39.3, CUT.nogap) ? 0.35 : 0, inT(t, CUT.over, CUT.twist) ? 0.3 : 0, inT(t, CUT.brake, 35.8) ? 0.5 : 0, inT(t, CUT.run, CUT.top) ? 0.25 : 0);
  frame(ctx, t, sh, { steady: true, shake, flash: 0, shadowSpan: inT(t, CUT.top, CUT.wave) ? 110 : inT(t, CUT.count, CUT.rail) ? 60 : 24 });
  ui(t);
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep973', { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; W.rend = ctx.renderer; camera.far = 2500; camera.near = 0.08; camera.updateProjectionMatrix();
  if (ctx.sky.mesh) ctx.sky.mesh.visible = false;
  await loadAlti(['neutral', 'happy', 'nervous', 'scared', 'terrified', 'shocked', 'surprised', 'pain', 'gasp', 'focused', 'blink']);
  W.clip = new THREE.Plane(v3(0, 0, -1), 0);
  W.st = await station973(scene); W.sec = sections973(scene); W.tr = await train973(scene, 4); W.L = W.tr.L;
  W.wheelZ = [qn('wz', -5.4)];
  U.skinGlow = 0.1;
  const mk = (av, skin, q) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); return c; };
  W.you = mk(AV.you, '#f0c49a', 1); W.blue = mk(AV.blue, '#eec096', 1); W.teal = mk(AV.teal, '#e8b78c', 0.96); W.toy = mk(AV.toy, '#f0c49a', 0.96); W.city = mk(AV.city, '#e3b084', 1.02); W.staff = mk(AV.staff, '#eec096', 1);
  dress(W.you, { UpperTorso: '#c4201a', LowerTorso: '#26384f', UpperArm: '#c4201a', LowerArm: '#c4201a', Hand: '#f0c49a', UpperLeg: '#26384f', LowerLeg: '#f0c49a', Foot: '#c4201a' });
  dress(W.blue, { UpperTorso: '#2f6fe0', LowerTorso: '#33302c', UpperArm: '#2f6fe0', LowerArm: '#2f6fe0', Hand: '#eec096', UpperLeg: '#33302c', LowerLeg: '#33302c', Foot: '#e8e0d0' });
  dress(W.teal, { UpperTorso: '#1fb5a0', LowerTorso: '#b5602c', UpperArm: '#1fb5a0', LowerArm: '#e8b78c', Hand: '#e8b78c', UpperLeg: '#b5602c', LowerLeg: '#b5602c', Foot: '#f2ead8' });
  // the hard hat: a deeper orange (the lamps wash it pink)
  W.staff.root.traverse((o) => { const im = o.isMesh && o.material.map && o.material.map.image; if (im && /t_acc/.test(im.currentSrc || im.src || '')) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color('#e8a03c')); } });
  W.lowest = (c) => { c.root.updateMatrixWorld(true); let lo = 1e9; const v = v3(); c.root.traverseVisible((m) => { if (!m.isMesh || m.material.transparent) return; const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 2) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); lo = Math.min(lo, v.y); } }); return lo; };
  { const f = (b) => JSON.stringify([b.min, b.max].map((p) => p.toArray().map((q) => +q.toFixed(2)))); prone(W.you, 0, 0, 0, 1, D.TY, { neck: 0.05 }); const b = new THREE.Box3().setFromObject(W.you.root, true); W.backTop = b.max.y; base(W.you, 0, 0, 0, 0); W.you.root.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(W.you.root, true); console.warn('ep973 prone', f(b), 'stand', f(b2), 'hipY', W.you.hipY, JSON.stringify(W.you.J), 'train L', W.L, 'h', W.tr.height, 's', W.tr.s); }
  // the staff's radio
  { const g = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.8, 0.28), new THREE.MeshStandardMaterial({ color: '#2a221c', roughness: 0.5 })), a = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.6, 8), b.material), l = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.3), new THREE.MeshStandardMaterial({ color: '#ffae2b', emissive: '#ffae2b', emissiveIntensity: 0.8 })); a.position.set(0.1, 0.65, 0); l.position.y = 0.22; g.add(b, a, l); g.visible = false; scene.add(g); W.radio = g; }
  // effects
  const boltM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 1.7, 0.45), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  W.bolts = Array.from({ length: 9 }, () => { const B = K.createLightningStrip(14, boltM); B.mesh.userData.noAO = true; scene.add(B.mesh); return B; });
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(400 * 6), 3)); W.sparks = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(5, 2.8, 0.9), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); W.sparks.frustumCulled = false; W.sparks.userData.noAO = true; scene.add(W.sparks); }
  W.smoke = smoke(scene, 120);
  { const n = 500, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = -9 + R1(i) * 36; p[i * 3 + 1] = 0.5 + R1(i + 7) * 16; p[i * 3 + 2] = -45 + R1(i + 13) * 55; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } }, vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x*0.37+p.z*0.71; p.x += sin(uT*0.3+s)*0.8; p.y += sin(uT*0.5+s*1.3)*0.5; vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = clamp(70.0/-mv.z,1.5,6.0); vA = smoothstep(1.5,5.0,-mv.z); }', fragmentShader: 'varying float vA; void main(){ float a = smoothstep(0.5,0.0,length(gl_PointCoord-0.5)); gl_FragColor = vec4(1.0,0.8,0.5,a*0.35*vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); W.moteT = (t) => { m.uniforms.uT.value = t; }; }
  W.head = new THREE.SpotLight('#ffc87c', 0, 70, 0.6, 0.6, 1.1); scene.add(W.head, W.head.target);
  W.under = new THREE.PointLight('#ffb066', 0, 30, 1.4); scene.add(W.under);
  W.railGlow = new THREE.PointLight('#ff5a24', 0, 18, 1.5); scene.add(W.railGlow);
  { const rim = new THREE.DirectionalLight('#ffd9a8', qn('rim', 0.7)); rim.position.set(20, 25, -50); const fill = new THREE.DirectionalLight('#ffe0bc', qn('fill', 0.45)); fill.position.set(-20, 12, 40); scene.add(rim, rim.target, fill, fill.target); }
  // the 2D layer
  { const cvs = document.createElement('canvas'); cvs.width = 1080; cvs.height = 1920; Object.assign(cvs.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none' }); document.getElementById('stage').insertBefore(cvs, document.getElementById('cap')); W.ui = cvs.getContext('2d'); }
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx); W.cm.keep(W.you.root); W.cm.keep(W.st.r3);
  W.afx = installActionFX(ctx);
  window.__ep973 = { W, THREE, ctx, CUT, D, renderAt };
  return expose(ctx, (t) => renderAt(t), 39, CUT);
}

// flat recolour of an avatar's parts by texture name, a little of the fabric shading kept
function dress(c, map) {
  const cache = new Map();
  c.root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return; const im = o.material.map && o.material.map.image, nm = ((im && (im.currentSrc || im.src)) || o.material.name || '').split('/').pop().replace(/\.(jpg|png)$/i, ''), key = Object.keys(map).find((k) => nm.endsWith(k)); if (!key) return;
    const id = o.material.uuid + key;
    if (!cache.has(id)) {
      const m = o.material.clone();
      if (im && im.width) {
        const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data, rgb = [1, 3, 5].map((i) => parseInt(map[key].slice(i, i + 2), 16)); let s = 0, n = 0; for (let i = 0; i < p.length; i += 16) { s += p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; n++; }
        const mean = Math.max(25, s / n); for (let i = 0; i < p.length; i += 4) { const l = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / mean, f = clamp(0.92 + 0.08 * l, 0.85, 1.06); for (let j = 0; j < 3; j++) p[i + j] = clamp(rgb[j] * f, 0, 255); }
        x.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; m.map = tx; m.color.set('#ffffff');
      } else { m.map = null; m.color.set(map[key]); }
      m.emissiveMap = null; m.emissive = new THREE.Color(0); cache.set(id, m);
    }
    o.material = cache.get(id);
  });
}
