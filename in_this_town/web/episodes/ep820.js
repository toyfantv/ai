// Pile To Palace remake: "How a Fridge Becomes a Secret Door" (YouTube Short Ef3YVL6swSs), 40 s on the reference's own audio, 9:16.
// You saw a doorway through the wall behind your fridge and slide the fridge back over it ("a secret door"); it's too heavy to
// budge; hinges (a grey world, the hinges in colour); it swings open like a real door; every swing throws the food off the
// shelves; rails on every shelf (the rails in colour); nothing falls out; Dad grabs a snack and the whole fridge swings open on
// you; a secret lock that opens only for one special magnet (the lock in colour); the room is dark (only your eyes); fairy
// lights, a bean bag, every cookie in the kitchen: the best secret room; Mom pins her shopping list up with your magnet, the
// fridge swings open, and she sees where her cookies went.
// Set: engine/fridge820.js (a cutaway house in code: the kitchen, the secret room, the slab's cut face; the fridge with its
// door, shelves, rails, food, hinges, lock, magnets; fairy lights) + Animal Crossing furniture (kitchen units, clock, plant, the
// bean chair, cookies). Ponlai noon plate + ponlook finish; the sun as key, a cool rim; a volumetric shaft through the doorway.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY, mixP } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlaifx.js';
import { loadPlate } from '../engine/nightglass.js';
import { smoke } from '../engine/inventcar.js';
import { drips } from '../engine/dryer721.js';
import { splashes } from '../engine/castle781.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadProp } from '../engine/acnh.js';
import { lightShaft, motes } from '../engine/shred797.js';
import * as K from '../engine/vfxkit/index.js';
import { house, fridge, hingeWall, lockBox, fairyLights, saw, drill, shoppingList, rug, crate, poster,
  H, ZB, PW, DOOR, BACKDOOR, FH, FD, FW, DT, PIVOT } from '../engine/fridge820.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93, QA = 1.0;
const YOU = 'farm_jake', DAD = 'farm_city_man', MOM = 'farm_classic_mom';
const ENV = { ...DAY, ...P({ top: '#5c9fe2', horizon: '#d3e9f6', haze: '#d8e9f2', sunColor: '#fff0d6', hemiSky: '#d6eaff', hemiGround: '#b09080' }),
  sunDir: v3(-0.42, 0.82, 0.5), sunI: 2.5, sunDisc: 0, hemiI: 0.95, amb: 0.16, envI: 0.6, exposure: 1.05, bloom: 0.03, vig: 0, saturation: 1.15, contrast: 1.06,
  clarity: 0.3, bounce: 0.45, fogNear: 420, fogFar: 2600, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENV_DARK = { ...ENV, ...P({ hemiSky: '#3a4a78', hemiGround: '#1a1520', sunColor: '#8fa6ff' }), sunI: 0.03, hemiI: 0.04, amb: 0.008, exposure: 0.95 };
const ENV_COZY = { ...ENV, ...P({ hemiSky: '#8a7a90', hemiGround: '#5a3a28', sunColor: '#ffd9b0' }), sunI: 0.5, hemiI: 0.32, amb: 0.05, exposure: 1.05 };

// ---- helpers (as ep799) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const Hd = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * c.q, 0)); };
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
// sitting: thighs forward, knees bent by `knee`; the root lowered so the seat of the hips rests on seatY
function sit(c, seatY, knee = 1.45, spread = 0.12) {
  for (const s of [0, 1]) { c.legs[s].rotation.set(-1.45, 0, (s ? -1 : 1) * spread * c.sx[s] * -1); c.knee[s].rotation.x = knee; }
  c.hips.position.y = c.hipY; c.root.position.y = seatY - c.hipY * c.q + W.seatOff * c.q;
}
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));
const hardStop = (u) => (u < 1 ? u * u * (1.6 - 0.6 * u) : 1);   // accelerates, then stops dead
const settle = (a) => (a < 0 ? 0 : 0.06 * Math.exp(-a * 9) * Math.sin(a * 34));   // a small rebound after a hard stop

// ---- the timeline (the reference's word times) ----
const T = {
  saw: [0.15, 1.3], fall: [1.36, 1.72], push: [1.95, 2.75], present: [2.9, 3.62],
  heavy: [3.7, 6.35], heaves: [4.25, 4.95, 5.7],
  hinge: [6.62, 7.0, 7.34], swing1: [8.2, 8.95], close1: [9.62, 9.98],
  swing2: [10.85, 11.3], rails: [14.16, 14.36, 14.56, 14.76], swing3: [15.6, 16.05], close3: [16.85, 17.0],
  dadIn: [17.0, 18.0], dadGrab: 18.15, swingD: [18.6, 19.3],
  lock: 21.3, take: [22.55, 23.2], press: 23.86, peek: [24.1, 24.6],
  dark: 24.78, lights: [28.62, 29.35], bag: 29.64, flop: [29.95, 30.35], cookies: [30.44, 31.5],
  best: 32.04, mom: 34.32, list: [34.85, 35.3], mag: [35.45, 36.3], click: 36.42, handle: [36.75, 37.2], swingM: [37.25, 37.85], end: 40.0,
};
const IMPACT = [{ f: Math.round(37.83 * 60), mode: 2, n: 2 }];

// ---- the fridge (pure in t) ----
const SLIDE = -3.2;
const fSlide = (t) => (t < T.push[0] ? SLIDE : SLIDE * (1 - easeInOut(arc(t, T.push[0], T.push[1]))));
function fAng(t) {
  if (t < T.swing1[0]) return 0;
  if (t < 10.0) { const a = 1.55 * easeOut(arc(t, T.swing1[0], T.swing1[1])) + settle(t - T.swing1[1]); return a * (1 - easeInOut(arc(t, T.close1[0], T.close1[1]))); }
  if (t < 13.4) return t < T.swing2[0] ? 0 : 0.6 * hardStop(arc(t, T.swing2[0], T.swing2[1])) + settle(t - T.swing2[1]);
  if (t < 17.0) return t < T.swing3[0] ? 0 : (0.6 * hardStop(arc(t, T.swing3[0], T.swing3[1])) + settle(t - T.swing3[1])) * (1 - easeInOut(arc(t, T.close3[0], T.close3[1])));
  if (t < 20.6) return t < T.swingD[0] ? 0 : 1.45 * easeOut(arc(t, T.swingD[0], T.swingD[1])) + settle(t - T.swingD[1]);
  if (t < T.dark) return t < T.peek[0] ? 0 : 0.3 * easeOut(arc(t, T.peek[0], T.peek[1]));
  if (t < T.swingM[0]) return 0;
  return 1.5 * easeOut(arc(t, T.swingM[0], T.swingM[1])) + settle(t - T.swingM[1]);
}
const dAng = (t) => (t >= 10.0 && t < 17.0 ? 1.95 : 0);                 // the fridge's own door: open for the food beats
const heave = (t) => T.heaves.reduce((s, h) => s + 0.07 * Math.max(0, Math.sin(Math.PI * clamp((t - h) / 0.35))), 0);
// the fridge group's world matrix at t
const MIR = new THREE.Matrix4().makeScale(1, 1, -1);
function fMatA(a, dx = 0, dz = 0) { const m = new THREE.Matrix4().makeRotationY(-a); m.setPosition(PIVOT.x + dx, 0, PIVOT.z + dz); return m.multiply(MIR); }
function fMat(t) { return fMatA(fAng(t), -heave(t), fSlide(t)); }
const FZ = (t) => PIVOT.z + FW + fSlide(t);          // the fridge's free (+z) side
const at0 = (lp) => lp.clone().applyMatrix4(fMatA(0));   // a fridge-local point with the fridge shut
const yawDir = (d) => Math.atan2(d.x, d.z);
const fLocal = (t, p) => p.clone().applyMatrix4(fMat(t));
function doorMat(t) { return fMat(t).multiply(new THREE.Matrix4().makeTranslation(-FD, 0, 0)).multiply(new THREE.Matrix4().makeRotationY(dAng(t))); }
const fDir = (t, d) => d.clone().transformDirection(fMat(t));
const locked = (t) => t >= T.lock + 0.2 && !(t >= T.press && t < T.dark) && t < T.click;

// food: per item, a release time and its fall (pure)
function foodAt(i, t) {
  const it = W.food[i], h = it.home;
  if (t < 10.0 || t >= 13.4) {   // home (jiggling against the rails in the no-fall swing)
    const j = t > T.swing3[1] && t < 17 ? -0.1 * Math.exp(-(t - T.swing3[1]) * 7) * Math.abs(Math.sin((t - T.swing3[1]) * 26 + i)) : 0;
    return { local: true, p: h.clone().add(v3(j, 0, 0)), rot: 0 };
  }
  const tr = it.tr;
  if (t < tr) return { local: true, p: h.clone(), rot: 0 };
  const xe = -FD - 0.15, ts = 0.06 + (h.x - xe) / 9;   // slide to the edge
  if (t < tr + ts) { const u = (t - tr) / ts; return { local: true, p: v3(lerp(h.x, xe, u * u), h.y, h.z), rot: 0 }; }
  const a = t - tr - ts, p0 = it.p0, v0 = it.v0, g = 34;
  const tHit = (v0.y + Math.sqrt(v0.y * v0.y + 2 * g * (p0.y))) / g;   // reaches y = 0
  if (a < tHit) { const p = p0.clone().addScaledVector(v0, a); p.y = p0.y + v0.y * a - 0.5 * g * a * a; return { local: false, p, rot: a * it.spin }; }
  // one small bounce, then sliding / rolling to a stop
  const b = a - tHit, vh = v3(v0.x, 0, v0.z).multiplyScalar(it.roll ? 0.75 : 0.35), vb = (v0.y - g * tHit) * -0.28;
  const ph = v3(p0.x + v0.x * tHit, 0, p0.z + v0.z * tHit);
  const k = it.roll ? 1.6 : 4.5, d = (1 - Math.exp(-k * b)) / k;
  const p = ph.addScaledVector(vh, d); p.y = Math.max(0, vb * b - 0.5 * g * b * b);
  return { local: false, p, rot: tHit * it.spin + (it.roll ? vh.length() * d / Math.max(0.15, it.r) : 0), landed: true };
}

// ---- you ----
const YD = { cut: v3(-1.7, 0, -0.35), present: v3(-4.6, 0, 0.1), room: v3(2.6, 0, -2.6), dark: v3(4.6, 0, -6.6), stand: v3(2.2, 0, -2.4), lock: v3(-3.8, 0, -0.1), rails: v3(-3.6, 0, 0.0) };
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true; c.faceSheet.material.emissiveIntensity = U.skinGlow * 0.8;
  let fc = 'neutral', look = null, ar = [null, null], pole0 = [v3(0, -1, 0.4), v3(0, -1, 0.4)], crouch = 0, walk = 0, ph = 0, sat = false;
  W.sawOn = false; W.drillOn = false; W.cookieInHand = false;
  const cam = W.cam.position.clone();
  if (t < 1.78) {                                                     // A: sawing the outline, the panel falls in
    c.root.position.copy(YD.cut); c.root.rotation.y = Math.PI / 2;
    if (t < T.saw[1] + 0.05) {
      const tip = W.cutTip(t), d = tip.clone().sub(YD.cut.clone().add(v3(0, 4.3, 0))); d.y = Math.min(d.y, 0) * 0.4; d.normalize(); const stroke = 0.35 * Math.sin(t * 26);
      W.sawOn = true; W.sawTip = tip.clone().addScaledVector(d, stroke); W.sawDir = d;
      ar[W.rs] = W.sawTip.clone().addScaledVector(d, -1.65); pole0[W.rs] = v3(0, -1, 0.6);
      ar[1 - W.rs] = v3(-0.35, Math.min(5.2, tip.y + 0.6), DOOR.z1 + 0.7);
      crouch = clamp((3.2 - tip.y) / 5, 0, 0.5); c.torso.rotation.x = 0.25 * crouch;
      fc = 'focused'; look = tip;
    } else {
      c.root.position.x -= 0.6 * easeOut(arc(t, T.fall[0], T.fall[0] + 0.3));
      for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.7, 0.35);
      fc = t < T.fall[1] + 0.05 ? 'surprised' : 'happy'; look = v3(3, 1, -2.5);
    }
  } else if (t < T.push[1] + 0.1) {                                   // B: sliding the fridge back over the hole
    const zf = FZ(t);
    c.root.position.set(-1.35, 0, zf + 1.15); c.root.rotation.y = Math.PI;
    walk = t > T.push[0] && t < T.push[1] ? 0.55 : 0; ph = zf * 2.2; crouch = 0.15; c.torso.rotation.x = 0.4;
    for (const s of [0, 1]) ar[s] = v3(-1.35 + (s === W.rs ? -0.55 : 0.55), 3.4 + 0.2 * s, zf + 0.12);
    fc = 'focused'; look = v3(-1.3, 2.6, zf - 3);
  } else if (t < T.heavy[0]) {                                        // C: "you have a secret door": presenting it
    c.root.position.copy(YD.present); c.root.rotation.y = yawTo(YD.present, cam) + 0.35;
    const up = easeOut(arc(t, T.present[0], T.present[0] + 0.25));
    ar[W.rs] = lp3(side(c, W.rs, 0.9, 2.7, 0.35), side(c, W.rs, 2.1, 4.4, 0.9), up); ar[1 - W.rs] = lp3(side(c, 1 - W.rs, 0.9, 2.7, 0.35), side(c, 1 - W.rs, 1.0, 3.0, 0.4), up);
    fc = t < T.present[0] ? 'happy' : 'smug'; look = cam;
  } else if (t < 6.4) {                                               // D: it's so heavy: hugging the front, heaving back
    const hv = heave(t) / 0.07;
    c.root.position.set(-4.35 - 0.25 * hv, 0, -2.5); c.root.rotation.y = Math.PI / 2;   // the fridge is back in place
    crouch = 0.25 + 0.15 * hv; c.torso.rotation.x = -0.15 - 0.2 * hv;
    const fx0 = PIVOT.x - heave(t) - FD - DT;
    ar[0] = v3(fx0 - 0.05, 4.1, -3.7); ar[1] = v3(fx0 - 0.05, 4.1, -1.3);
    fc = hv > 0.25 ? 'scream' : 'nervous'; look = v3(fx0, 4.2, -2.5);
    W.sweat = true;
  } else if (t < 7.86) {                                              // E: hinges: the drill at each one
    c.root.position.set(-0.9, 0, -6.4); c.root.rotation.y = yawTo(v3(-0.9, 0, -6.4), v3(-0.3, 0, -4.0));
    const k = t < T.hinge[1] - 0.1 ? 0 : t < T.hinge[2] - 0.08 ? 1 : 2, hy = [5.6, 3.3, 1.0][k];
    crouch = [0, 0.1, 0.55][k]; c.torso.rotation.x = [0, 0.1, 0.45][k];
    W.drillOn = t < T.hinge[2] + 0.25; W.drillTip = v3(-0.3, hy, -4.0); W.drillDir = v3(0.25, 0, 1).normalize();
    if (W.drillOn) { ar[W.rs] = W.drillTip.clone().addScaledVector(W.drillDir, -1.07).add(v3(0, -0.3, 0)); ar[1 - W.rs] = v3(-0.1, hy + 0.6, -4.05); pole0[W.rs] = v3(0, -1, 0); }
    else { for (const s of [0, 1]) ar[s] = side(c, s, -0.35, 3.25, 1.0); }
    fc = W.drillOn ? 'focused' : 'smug'; look = W.drillOn ? W.drillTip : cam;
  } else if (t < 10.0) {                                              // F: it swings open like a real door
    const p0 = at0(v3(-FD - DT - 1.25, 0, -FW + 0.55)); c.root.position.copy(p0).add(v3(-0.5 * smooth(T.swing1[0], T.swing1[0] + 0.4, t), 0, 0.4 * smooth(T.swing1[0], T.swing1[0] + 0.4, t))); c.root.rotation.y = Math.PI / 2;
    walk = t > T.swing1[0] && t < T.swing1[0] + 0.4 ? 0.4 : 0; ph = t * 9;
    if (t < T.swing1[0] + 0.35) { const hd = W.handleW(t); ar[W.rs] = hd; ar[1 - W.rs] = hd.clone().add(v3(0, -0.5, 0)); c.torso.rotation.x = -0.1; fc = 'focused'; look = hd; }
    else { ar[W.rs] = side(c, W.rs, 1.6, 4.4, 1.6); ar[1 - W.rs] = side(c, 1 - W.rs, 0.9, 2.7, 0.35); fc = 'happy'; look = cam; }
  } else if (t < 13.4) {                                              // G: every time it swings (pushed from inside), the food slides off
    const r = pushOut(c, t, T.swing2, 11.45);
    if (r.push) { ar = r.ar; c.torso.rotation.x = 0.2; fc = 'focused'; look = r.look; walk = r.walk; ph = t * 11; }
    else { walk = r.walk; ph = t * 10; const u = smooth(11.95, 12.15, t); for (const s of [0, 1]) ar[s] = lp3(side(c, s, 0.9, 2.7, 0.35), side(c, s, 0.75, 5.25, 0.05), u); pole0 = [v3(c.sx[0], 0.2, 0), v3(c.sx[1], 0.2, 0)]; fc = 'shocked'; look = W.foodLook; }
  } else if (t < T.swing3[0]) {                                       // H: rails on every shelf
    c.root.position.copy(YD.rails); c.root.rotation.y = yawTo(YD.rails, v3(-2, 0, -2.6));
    const k = clamp(Math.floor((t - T.rails[0] + 0.15) / 0.2), 0, 3), live = t > T.rails[0] - 0.15 && t < T.rails[3] + 0.3;
    if (live) { ar[W.rs] = fLocal(t, v3(-FD + 0.2, W.SHY[k] + 0.45, -FW / 2 - 0.3)); pole0[W.rs] = v3(0, -1, 0.3); ar[1 - W.rs] = side(c, 1 - W.rs, 0.9, 2.7, 0.35); fc = 'focused'; look = ar[W.rs]; }
    else { for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.7, 0.35); fc = t < T.rails[0] ? 'focused' : 'smug'; look = t < T.rails[0] ? fLocal(t, v3(-1.3, 3.5, -1.45)) : cam; }
  } else if (t < 17.0) {                                              // I: and now nothing falls out
    const r = pushOut(c, t, T.swing3, 16.15);
    if (r.push) { ar = r.ar; c.torso.rotation.x = 0.2; fc = 'focused'; look = r.look; walk = r.walk; ph = t * 11; }
    else { walk = r.walk; ph = t * 10; for (const s of [0, 1]) ar[s] = side(c, s, -0.35, 3.25, 1.0); fc = 'smug'; look = t > 16.5 ? cam : fLocal(t, v3(-FD, 3, -FW / 2)); if (t > 16.4) c.root.rotation.y = yawTo(c.root.position, cam); }
  } else if (t < 20.6) {                                              // J: in the room when Dad grabs a snack
    c.root.position.copy(YD.room); c.root.rotation.y = yawTo(YD.room, v3(-3, 0, -1.0)) + 0.6;
    const caught = t > T.swingD[0] + 0.35;
    if (!caught) { ar[W.rs] = side(c, W.rs, 0.7, 3.9, 1.3); ar[1 - W.rs] = side(c, 1 - W.rs, -0.4, 3.8, 1.3); W.cookieInHand = true; fc = 'happy'; look = side(c, W.rs, 0.4, 4.0, 1.6); }
    else { const u = smooth(T.swingD[0] + 0.35, T.swingD[0] + 0.5, t); ar[W.rs] = lp3(side(c, W.rs, 0.7, 3.9, 1.3), side(c, W.rs, 1.0, 5.1, 0.9), u); ar[1 - W.rs] = lp3(side(c, 1 - W.rs, -0.4, 3.8, 1.3), side(c, 1 - W.rs, 1.0, 5.1, 0.9), u); W.cookieInHand = true; fc = 'shocked'; look = Hd(W.dad); }
  } else if (t < T.dark) {                                            // K: the lock; the special magnet
    c.root.position.copy(YD.lock); c.root.rotation.y = yawTo(YD.lock, v3(-2.6, 0, -1.9));
    const sens = W.sensorW(t);
    if (t < T.take[0]) { const u = smooth(21.45, 21.7, t) * (1 - smooth(22.3, 22.5, t)); ar[W.rs] = lp3(side(c, W.rs, 0.9, 2.7, 0.35), side(c, W.rs, 0.8, 4.4, 2.0), u); ar[1 - W.rs] = side(c, 1 - W.rs, 0.9, 2.7, 0.35); fc = t < T.lock ? 'neutral' : 'smug'; look = t < 22.3 ? v3(-0.3, 3.4, -0.6) : cam; }
    else if (t < 24.3) { ar[W.rs] = W.starW.clone().add(v3(-0.12, 0, 0)); ar[1 - W.rs] = side(c, 1 - W.rs, 0.9, 2.7, 0.35); fc = t < T.press ? 'focused' : 'happy'; look = sens; pole0[W.rs] = v3(0, -1, 0.2); }
    else { ar[W.rs] = side(c, W.rs, 1.2, 4.6, 0.9); ar[1 - W.rs] = side(c, 1 - W.rs, 0.9, 2.7, 0.35); fc = 'laugh'; look = cam; }
  } else if (t < 28.55) {                                             // L: dark and empty: sat against the wall, only your eyes
    c.root.position.copy(YD.dark); c.root.rotation.y = -0.35;
    sit(c, 0.02, 0.5, 0.2); sat = true;
    for (const s of [0, 1]) ar[s] = side(c, s, 0.75, 1.7, 1.2);
    c.torso.rotation.x = 0.15; fc = t < 26.5 ? 'sad' : 'skeptic'; look = t < 26.0 ? cam : v3(-2, 2, 2);
    c.faceSheet.material.emissiveIntensity = 2.6;
  } else if (t < T.flop[0]) {                                         // M: the lights come on; you stand and look up
    c.root.position.copy(YD.stand); c.root.rotation.y = yawTo(YD.stand, v3(7, 0, -7.5));
    const u = smooth(T.lights[0], T.lights[0] + 0.3, t); for (const s of [0, 1]) ar[s] = lp3(side(c, s, 0.9, 2.7, 0.35), side(c, s, 1.3, 6.2, 0.6), u);
    fc = t < T.lights[0] ? 'surprised' : 'laugh'; look = t < T.bag ? v3(7, 8, -7.8) : W.bagPos.clone().add(v3(0, 1, 0));
  } else {                                                            // N: flop into the bean bag; cookies; munching; caught
    const u = easeInOut(arc(t, T.flop[0], T.flop[1])), seat = W.bagSeat;
    const from = YD.stand.clone(), to = seat.clone();
    c.root.position.copy(lp3(from, to, u)); c.root.position.y = 0; c.root.rotation.y = lerp(yawTo(YD.stand, seat), W.bagYaw, u);
    if (u > 0.4) { sit(c, seat.y + 1.1 * Math.sin(Math.PI * clamp((u - 0.4) / 0.6)) * (1 - u) - 0.25 * Math.max(0, Math.sin(Math.PI * clamp((t - T.flop[1]) / 0.25))), 1.2, 0.18); sat = true; c.torso.rotation.x = -0.35; }
    const caught = t > T.swingM[0] + 0.45;
    const bite = t > T.cookies[1] ? Math.max(0, Math.sin((t - T.cookies[1]) * 5)) : 0;
    W.cookieInHand = t > T.cookies[0] + 0.3;
    if (!W.cookieInHand) { for (const s of [0, 1]) ar[s] = side(c, s, 1.3, 3.2, 0.9); fc = 'laugh'; look = W.cam.position.clone(); }
    else if (!caught) { ar[W.rs] = side(c, W.rs, 0.25, 4.6 - 0.25 * (1 - bite), 1.15 + 0.25 * (1 - bite)); ar[1 - W.rs] = side(c, 1 - W.rs, 1.3, 3.0, 1.0); fc = bite > 0.6 ? 'laugh' : 'happy'; look = t > 33.0 ? cam : W.cookiePile; }
    else { ar[W.rs] = side(c, W.rs, 0.25, 4.35, 1.1); ar[1 - W.rs] = side(c, 1 - W.rs, 1.3, 3.0, 1.0); fc = 'shocked'; look = Hd(W.mom); }
  }
  if (!sat) legs(c, ph, walk, crouch);
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole0[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.2, { noBlink: fc === 'shocked' });
}

// you push the fridge open from inside the room (hands on its back), then step out round it (pure in t)
function pushOut(c, t, sw, tOut) {
  const a = fAng(Math.min(t, tOut)), lp = v3(1.15, 0, -FW / 2), m = fMatA(a);
  if (t < tOut) {
    c.root.position.copy(lp.clone().applyMatrix4(m)); c.root.rotation.y = yawDir(v3(-1, 0, 0).transformDirection(m));
    return { push: true, ar: [fLocal(t, v3(0.08, 3.7, -FW / 2 - 0.55)), fLocal(t, v3(0.08, 3.7, -FW / 2 + 0.55))], look: fLocal(t, v3(-1, 3.6, -FW / 2)), walk: t > sw[0] && t < sw[1] ? 0.5 : 0 };
  }
  const P0 = lp.clone().applyMatrix4(m), P1 = v3(-2.4, 0, -0.9), P2 = v3(-3.0, 0, -0.2);
  const u = arc(t, tOut, tOut + 0.6), p = u < 0.4 ? lp3(P0, P1, u / 0.4) : lp3(P1, P2, (u - 0.4) / 0.6);
  c.root.position.copy(p); c.root.rotation.y = u < 1 ? yawTo(u < 0.4 ? P0 : P1, u < 0.4 ? P1 : P2) : yawTo(P2, W.foodLook);
  return { push: false, walk: u > 0 && u < 1 ? 0.55 : 0 };
}

// ---- Dad ----
function poseDad(t) {
  const c = W.dad; rs(c); c.root.visible = t >= T.dadIn[0] && t < 20.6;
  if (!c.root.visible) return;
  let fc = 'neutral', ar = [null, null], walk = 0, ph = 0, look = null;
  const spot = at0(v3(-FD - DT - 1.35, 0, -FW + 0.62));
  if (t < T.dadIn[1]) {
    const from = v3(BACKDOOR.x, 0, ZB + 0.6), mid = v3(BACKDOOR.x + 0.4, 0, -4.4), u = arc(t, T.dadIn[0], T.dadIn[1]);
    const a = u < 0.4 ? from : mid, b = u < 0.4 ? mid : spot, v = u < 0.4 ? u / 0.4 : (u - 0.4) / 0.6;
    c.root.position.copy(lp3(a, b, v)); c.root.rotation.y = u > 0.9 ? lerp(yawTo(a, b), Math.PI / 2, (u - 0.9) / 0.1) : yawTo(a, b); walk = 0.5; ph = u * 14;
    fc = 'happy'; look = spot.clone().add(v3(2, 4.5, 0)); for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.9, 0.35);
  } else {
    c.root.position.copy(spot); c.root.rotation.y = Math.PI / 2;
    const grab = smooth(T.dadGrab - 0.15, T.dadGrab + 0.1, t) * (1 - smooth(T.swingD[0] + 0.2, T.swingD[0] + 0.45, t));
    const hd = W.handleW(t);
    ar[W.drs] = lp3(side(c, W.drs, 0.9, 2.9, 0.35), hd, grab); ar[1 - W.drs] = side(c, 1 - W.drs, 0.9, 2.9, 0.35);
    if (t > T.swingD[1]) { const u = smooth(T.swingD[1], T.swingD[1] + 0.2, t); for (const s of [0, 1]) ar[s] = lp3(side(c, s, 0.9, 2.9, 0.35), side(c, s, 0.8, 5.6, 0.2), u); }
    fc = t < T.swingD[0] + 0.2 ? 'happy' : 'shocked'; look = t < T.swingD[0] + 0.3 ? hd : Hd(W.you);
  }
  legs(c, ph, walk);
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.6, { noBlink: fc === 'shocked' });
}

// ---- Mom ----
function poseMom(t) {
  const c = W.mom; rs(c); c.root.visible = t >= T.mom;
  W.listInHand = false; W.starInMomHand = false;
  if (!c.root.visible) return;
  let fc = 'neutral', ar = [null, null], walk = 0, ph = 0, look = null;
  c.root.position.copy(at0(v3(-FD - DT - 1.4, 0, -FW + 0.72))); c.root.rotation.y = Math.PI / 2;
  if (t > T.swingM[0]) { const u = smooth(T.swingM[0], T.swingM[0] + 0.5, t); c.root.position.x -= 0.7 * u; c.root.position.z += 0.5 * u; walk = u > 0 && u < 1 ? 0.35 : 0; ph = t * 9; }
  const rest = (s) => side(c, s, 0.9, 2.9, 0.35);
  const L = 1 - W.mrs, Rr = W.mrs;
  if (t < T.list[0]) { ar[L] = W.listHold(t); ar[Rr] = rest(Rr); W.listInHand = true; fc = 'happy'; look = W.listHold(t); }
  else if (t < T.click + 0.25) {
    ar[L] = W.listOnDoor(t).add(v3(-0.08, -0.15, 0.25)); W.listInHand = t < T.list[1];
    if (t < T.list[1]) { const u = easeInOut(arc(t, T.list[0], T.list[1])); ar[L] = lp3(W.listHold(t), W.listOnDoor(t), u).add(v3(-0.08, -0.15, 0.25)); }
    ar[Rr] = t < T.mag[0] - 0.2 ? rest(Rr) : W.starW.clone().add(v3(-0.12, 0, 0));
    W.starInMomHand = t >= T.mag[0] && t < T.mag[1];
    fc = 'happy'; look = W.listOnDoor(t);
  } else if (t < T.swingM[1] + 0.1) {
    const hd = W.handleW(t), u = smooth(T.handle[0], T.handle[1], t) * (1 - smooth(T.swingM[0] + 0.15, T.swingM[0] + 0.4, t));
    ar[Rr] = lp3(rest(Rr), hd, u); ar[L] = rest(L); fc = t < T.swingM[0] + 0.3 ? 'neutral' : 'shocked'; look = t < T.swingM[0] + 0.3 ? hd : Hd(W.you);
  } else {
    const u = smooth(T.swingM[1] + 0.1, T.swingM[1] + 0.4, t);
    for (const s of [0, 1]) ar[s] = lp3(rest(s), side(c, s, 1.05, 3.0, -0.25), u);
    fc = t < 38.5 ? 'shocked' : 'angry'; look = Hd(W.you);
  }
  legs(c, ph, walk);
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], t > T.swingM[1] + 0.1 ? v3(c.sx[s], -0.3, -0.2) : v3(0, -1, 0.4)); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.4, { noBlink: fc === 'shocked' });
}

// ---- the set at t ----
function setAt(t, tq) {
  const f = W.f, fu = f.userData;
  f.matrix.copy(fMat(t)); f.matrixWorldNeedsUpdate = true;
  fu.door.rotation.y = dAng(t);
  const open = dAng(t) > 0.1; fu.lamp.visible = open; fu.lampL.intensity = open ? 6 : 0;
  // the panel and the saw cut
  { const p = W.hs.userData.panel, a = arc(t, T.fall[0], T.fall[1]);
    p.visible = t < 3.62;
    p.rotation.z = -(Math.PI / 2) * a * a + (a >= 1 ? 0.05 * Math.exp(-(t - T.fall[1]) * 10) * Math.abs(Math.sin((t - T.fall[1]) * 30)) : 0);
    const cu = W.hs.userData.cut, L = DOOR.z1 - DOOR.z0;
    const u0 = arc(t, 0.15, 0.6), u1 = arc(t, 0.6, 0.95), u2 = arc(t, 0.95, 1.3);
    const show = t < T.fall[0];
    cu[0].visible = show && u0 > 0; cu[0].scale.y = Math.max(1e-3, DOOR.h * u0); cu[0].position.y = DOOR.h * (1 - u0 / 2);
    cu[1].visible = show && u1 > 0; cu[1].scale.z = Math.max(1e-3, L * u1); cu[1].position.z = DOOR.z1 - L * u1 / 2;
    cu[2].visible = show && u2 > 0; cu[2].scale.y = Math.max(1e-3, DOOR.h * u2); cu[2].position.y = DOOR.h * (1 - u2 / 2); }
  // hinges, rails, lock
  fu.hinges.forEach((h, i) => { const t0 = T.hinge[i]; h.visible = tq >= t0; h.scale.setScalar(Math.max(1e-3, pop(t - t0, 0.1, 1.25))); W.hw.userData.leaves[i].visible = h.visible; W.hw.userData.leaves[i].scale.setScalar(h.scale.x); });
  fu.rails.forEach((r, i) => { const t0 = T.rails[i]; r.visible = tq >= t0; r.scale.set(1, Math.max(1e-3, pop(t - t0, 0.12, 1.3)), 1); });
  { const on = tq >= T.lock, s = Math.max(1e-3, pop(t - T.lock, 0.14, 1.2));
    W.lock.visible = on; W.lock.scale.setScalar(s); fu.sensor.visible = on; fu.sensor.scale.setScalar(s); fu.strike.visible = on;
    const lk = locked(t), ue = t >= T.press && t < T.dark ? easeOut(arc(t, T.press, T.press + 0.12)) : t >= T.click ? easeOut(arc(t, T.click, T.click + 0.12)) : 0;
    W.lock.userData.bolt.position.z = lerp(-0.42, -0.05, lk ? 0 : ue);
    const green = !lk && on; W.lock.userData.led.material.color.setRGB(green ? 0.3 : 2.6, green ? 2.8 : 0.2, green ? 0.4 : 0.15); fu.led.material.color.copy(W.lock.userData.led.material.color); }
  // the star magnet (door-local), the shopping list
  { const st = fu.star, sens = fu.sensor.position, low = v3(-DT - 0.05, 2.65, -FW + 0.95), on = v3(-DT - 0.1, sens.y, sens.z), onL = v3(-DT - 0.12, sens.y, sens.z);
    let p = low.clone();
    if (t >= T.take[0] && t < T.dark) { const u = easeInOut(arc(t, T.take[0], T.take[1])); p = lp3(low, on.clone().add(v3(-0.5, 0, 0)), u); if (t > T.take[1]) p.lerp(on, easeOut(arc(t, T.press - 0.25, T.press))); if (t > T.press) p.copy(on); }
    if (t >= T.mag[0]) { const u = easeInOut(arc(t, T.mag[0], T.mag[1])); p = lp3(low, onL.clone().add(v3(-0.45, 0, 0)), u); if (t > T.mag[1]) p.lerp(onL, easeOut(arc(t, T.mag[1], T.click))); if (t > T.click) p.copy(onL); }
    st.position.copy(p); st.rotation.z = 0.15 * Math.sin(t * 2.1);
    st.updateMatrixWorld(true); }
  { const li = W.list; li.visible = t >= T.mom; }
  // food
  W.food.forEach((it, i) => {
    const r = foodAt(i, t), m = it.mesh;
    if (r.local) { if (m.parent !== W.f.userData.body) W.f.userData.body.add(m); m.position.copy(r.p); m.rotation.set(0, 0, 0); }
    else { if (m.parent !== W.scene) W.scene.add(m); m.position.copy(r.p); m.rotation.set(0, it.yaw, it.roll ? -r.rot : r.rot * 0.6); if (!it.roll) m.rotation.x = r.landed ? 0 : r.rot * 0.4; }
  });
  // the room: lights, bean bag, rug, posters, cookies
  { const on = clamp((t - T.lights[0]) / (T.lights[1] - T.lights[0])); W.fl.set(t, t < T.lights[0] ? 0 : on); W.fl.visible = true;
    const warm = t >= T.lights[0] && t < T.mom ? 1 : t >= T.mom ? 1 : 0;
    W.flL.forEach((l, i) => { l.intensity = warm * clamp(on * 4 - i * 0.6) * 22 * (0.92 + 0.08 * Math.sin(t * 2 + i)); });
    W.roomSpot.intensity = warm * on * 60;
    const b = t - T.bag; W.bag.visible = tq >= T.bag - 0.25; W.bag.position.y = b < 0 ? 8 * (-b / 0.25) ** 2 * 0 + Math.max(0, -b) * 30 : 0;
    W.bag.scale.set(1 + 0.25 * Math.exp(-b * 9) * (b > 0 ? 1 : 0), 1 - 0.3 * Math.exp(-b * 9) * (b > 0 ? 1 : 0) + (b > 0 && b < 0.4 ? 0 : 0), 1 + 0.25 * Math.exp(-b * 9) * (b > 0 ? 1 : 0));
    // the seat squashes as you land
    const fl = t - T.flop[1]; if (fl > 0) { W.bag.scale.y *= 1 - 0.12 * Math.exp(-fl * 6); W.bag.scale.x *= 1 + 0.06 * Math.exp(-fl * 6); }
    W.rug.visible = tq >= T.bag; W.rug.scale.setScalar(Math.max(1e-3, pop(t - T.bag, 0.15, 1.1)));
    W.posters.forEach((p, i) => { const t0 = T.lights[0] + 0.25 + i * 0.2; p.visible = tq >= t0; p.scale.setScalar(Math.max(1e-3, pop(t - t0, 0.12, 1.15))); });
    W.crate.visible = tq >= T.cookies[0] - 0.05; W.crate.scale.setScalar(Math.max(1e-3, pop(t - T.cookies[0] + 0.05, 0.12, 1.1)));
    W.cookies.forEach((ck, i) => { const t0 = T.cookies[0] + ck.userData.d; ck.visible = tq >= t0; const a = t - t0; ck.position.copy(ck.userData.at); if (a < 0.18) ck.position.y += 2.2 * (1 - a / 0.18) ** 2; ck.scale.setScalar(Math.max(1e-3, ck.userData.s * pop(a, 0.08, 1.15))); });
    W.jar.visible = tq >= T.cookies[0] + 0.2; W.jar.scale.setScalar(Math.max(1e-3, pop(t - T.cookies[0] - 0.2, 0.12, 1.15)));
    W.hs.userData.ceil.visible = true; }
  // the cookie in your hand
  { const c = W.you, ck = W.handCookie; ck.visible = W.cookieInHand; if (ck.visible) { c.root.updateMatrixWorld(true); const h = c.arms[W.rs]; const p = W.handPos(c, W.rs); ck.position.copy(p); ck.rotation.set(1.2, c.root.rotation.y, 0); void h; } }
  // the saw, the drill
  W.saw.visible = !!W.sawOn; if (W.sawOn) { W.saw.position.copy(W.sawTip).addScaledVector(W.sawDir, -1.75); W.saw.quaternion.setFromUnitVectors(v3(1, 0, 0), W.sawDir); }
  W.drill.visible = !!W.drillOn; if (W.drillOn) { const tip = W.drillTip.clone().add(v3(0, 0, 0.06 * Math.abs(Math.sin(t * 40)))); W.drill.quaternion.setFromUnitVectors(v3(1, 0, 0), W.drillDir); W.drill.position.copy(tip).addScaledVector(W.drillDir, -1.12); }
  // the doorway shaft: sun from the kitchen into the dark room when it opens (dad, the peek); warm out at the reveal
  { const a = fAng(t), ok = (t > 17 && t < 20.6) || (t > T.peek[0] && t < T.dark);
    W.shaft.set(t, ok ? 0.22 * smooth(0.15, 0.9, a) : 0); W.mote.set(t, W.moteBox.o, W.moteBox.a, W.moteBox.b, W.moteBox.c, ok ? smooth(0.2, 1.0, a) : (t > T.lights[0] && t < T.mom ? 0.8 : 0)); }
}

// ---- effects (pure in t) ----
function fx(t, tq) {
  const sl = [], dr = [], sp = [];
  const emit = (t0, t1, rate, fn, list = sl) => { const a = Math.max(t0, t - 4.0), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) list.push(s); } };
  // sawdust off the cut
  emit(T.saw[0], T.saw[1], 22, (t0, k) => { const p = W.cutTip(t0); return { t0, pos: p.clone().add(v3(-0.15, 0, 0)), vel: v3(-0.8 - R1(k), -0.4 + R1(k + 1) * 0.6, (R1(k + 2) - 0.5) * 1.2), size: 0.35, grow: 2, dur: 0.8, color: '#e8d2a8', alpha: 0.6 }; });
  // the panel lands: a dust skirt in the room
  for (let j = 0; j < 18; j++) { const a = j / 18 * Math.PI * 2; sl.push({ t0: T.fall[1], pos: v3(PW + 3 + Math.cos(a) * 2.5, 0.3, (DOOR.z0 + DOOR.z1) / 2 + Math.sin(a) * 1.6), vel: v3(Math.cos(a) * 3.5, 0.9, Math.sin(a) * 3.5), size: 1.3, grow: 2.2, dur: 1.1, color: '#d9c4a0', alpha: 0.5 }); }
  // the push: scuff dust off the fridge's feet
  emit(T.push[0], T.push[1], 12, (t0, k) => ({ t0, pos: v3(-1.3 + (R1(k) - 0.5) * 2.2, 0.2, PIVOT.z + fSlide(t0)), vel: v3((R1(k + 1) - 0.5) * 1.2, 0.6, -0.8), size: 0.6, grow: 2, dur: 0.7, color: '#e6dccf', alpha: 0.35 }));
  // sweat off your forehead as you heave
  emit(T.heavy[0] + 0.3, T.heavy[1], 14, (t0, k) => ({ t0, pos: v3(-4.35 + (R1(k) - 0.5) * 0.6, 5.1 + R1(k + 1) * 0.4, -2.5 + (R1(k + 2) - 0.5) * 0.9), vel: v3(-0.8 - R1(k + 3), 1.2, (R1(k + 4) - 0.5) * 1.5), dur: 0.55 }), dr);
  // drill dust at the hinges
  T.hinge.forEach((h, i) => { for (let j = 0; j < 6; j++) sl.push({ t0: h - 0.15 + j * 0.03, pos: v3(-0.3, [5.6, 3.3, 1.0][i], -4.05), vel: v3((R1(j + i * 9) - 0.5) * 1.5, 0.6, -0.9), size: 0.35, grow: 2, dur: 0.6, color: '#dcdcdc', alpha: 0.5 }); });
  // food landing puffs
  W.food.forEach((it, i) => { if (it.tLand) sl.push({ t0: it.tLand, pos: it.pLand.clone().add(v3(0, 0.15, 0)), vel: v3(0, 0.5, 0), size: 0.6 + it.r, grow: 2, dur: 0.6, color: '#f1e8dc', alpha: 0.4 }); void i; });
  // the bean bag lands: a puff
  for (let j = 0; j < 14; j++) { const a = j / 14 * Math.PI * 2; sl.push({ t0: T.bag, pos: W.bagPos.clone().add(v3(Math.cos(a) * 1.8, 0.25, Math.sin(a) * 1.4)), vel: v3(Math.cos(a) * 3, 0.6, Math.sin(a) * 3), size: 1.0, grow: 2.2, dur: 0.9, color: '#e9dccb', alpha: 0.45 }); }
  // cookie crumbs as you munch
  if (t > T.cookies[1]) for (let k = Math.ceil(Math.max(T.cookies[1], t - 1.2) * 3); k <= Math.floor(Math.min(t, T.end) * 3); k++) { const t0 = k / 3; if (t0 > T.swingM[0] + 0.4 && t0 < 38.6) continue; const hp = W.mouthAt(); sp.push({ t0, at: hp, n: 5, speed: 0.8, up: 1.5, size: 0.22, ring: false }); }
  W.smoke.set(t, sl); W.drips.set(t, dr); W.crumbs.set(t, sp, 34);
  void tq;
}

// ---- VFX: glints on the hinges / lock / magnet clicks, focus lines, the impact frame ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, W.youHead, cam); }
  im.uChroma.value = 0;
  // glints: [t0, world pos, size]
  const G = [
    ...T.hinge.map((h, i) => [h, v3(-0.05, [5.6, 3.3, 1.0][i], -3.95), 1.6]),
    ...T.rails.map((r, i) => [r + 0.05, fLocal(t, v3(-FD + 0.14, W.SHY[i] + 0.4, -FW * 0.25)), 1.3]),
    [T.lock + 0.05, v3(-0.45, 3.75, -0.6), 2.0], [T.press, W.sensorW(t), 2.4], [T.click, W.sensorW(t), 2.4],
    [T.bag + 0.02, W.bagPos.clone().add(v3(0, 2.2, 0)), 1.6],
  ];
  let gi = 0;
  for (const [t0, p, s] of G) { const a = t - t0; if (a < 0 || a > 0.35 || gi >= W.glints.length) continue; const g = W.glints[gi++]; g.visible = true; g.position.copy(p); g.scale.setScalar(s * (1 - a / 0.35) * (0.6 + 0.4 * Math.sin(a * 40))); g.material.rotation = t0 * 3 + a * 2; }
  for (; gi < W.glints.length; gi++) W.glints[gi].visible = false;
  // the anime layer: focus lines on the presses and the reveal
  const afx = { focus: 0, streak: 0, impact: 0 };
  const fl = (t0, d, s, cx, cy) => { if (t > t0 && t < t0 + d) Object.assign(afx, { focus: s * (1 - (t - t0) / d), color: 'rgba(255,255,255,0.5)', cx, cy, inner: 0.55 }); };
  fl(T.press - 0.02, 0.45, 0.7, 0.5, 0.45); fl(T.click - 0.02, 0.45, 0.7, 0.5, 0.45); fl(T.swingM[1] - 0.1, 0.7, 0.85, 0.55, 0.42); fl(T.swingD[1] - 0.1, 0.5, 0.6, 0.55, 0.45);
  if (t > T.swing2[0] && t < T.swing2[1] + 0.15) Object.assign(afx, { streak: 0.35, angle: 0.2, streakColor: 'rgba(255,255,255,0.3)' });
  W.afx.set(t, afx);
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  add('cut', 0, (u) => ({ pos: v3(-12.4 + u * 0.8, 5.2, -4.4 + u * 0.3), look: v3(0, 3.0, -1.7), fov: 62 }));
  add('slide', 1.78, (u) => ({ pos: v3(-10.8 + u * 0.6, 5.6, 4.0), look: v3(-1.8, 3.1, -2.6), fov: 64 }));
  add('heavy', T.heavy[0] - 0.08, (u) => ({ pos: v3(-3.9 + u * 0.3, 4.6, 7.2 - u * 0.5), look: v3(-3.2, 3.3, -2.5), fov: 62 }));
  add('hinges', 6.36, (u) => ({ pos: v3(-9.4 + u * 0.3, 6.8, -6.4), look: v3(-0.8, 3.0, -4.7), fov: 66 }));
  add('swing', T.swing1[0] - 0.36, (u) => ({ pos: v3(-8.8 + u * 0.6, 7.4, 10.4 - u * 0.5), look: v3(-1.6, 2.6, -1.6), fov: 64 }));
  add('food', 10.0, (u) => ({ pos: v3(-12.5 + u * 0.4, 7.2, 1.0), look: v3(-3.8, 2.2, -4.3), fov: 62 }));
  add('rails', 13.42, (u) => ({ pos: v3(-8.2 + u * 0.5, 4.6, -0.6 - u * 0.2), look: v3(-2.0, 3.3, -2.6), fov: 60 }));
  add('nofall', 15.5, (u) => ({ pos: v3(-12.5 + u * 0.4, 7.2, 1.0), look: v3(-3.8, 2.6, -4.0), fov: 62 }));
  add('dad', 17.0, (u) => ({ pos: v3(-2.6 + u * 0.6, 7.0, 23.5 - u * 1.0), look: v3(-1.6, 3.0, -2.6), fov: 60 }));
  add('lock', 20.6, (u) => ({ pos: v3(-2.4 - u * 0.3, 5.2, 4.8), look: v3(-0.8, 3.5, -0.9), fov: 62 }));
  add('magnet', 22.48, (u) => ({ pos: v3(-8.5 + u * 0.4, 5.4, 0.4), look: v3(-2.9, 4.2, -1.9), fov: 60 }));
  add('dark', T.dark, (u) => ({ pos: v3(8.6 - u * 0.4, 4.4, 2.6 - u * 0.3), look: v3(4.2, 2.0, -6.2), fov: 60 }));
  add('cozy', 28.5, (u) => ({ pos: v3(9.6 - u * 0.6, 5.6, 5.4 - u * 0.5), look: v3(4.4, 3.4, -5.2), fov: 64 }));
  add('best', T.best, (u) => { const a = -0.45 + u * 0.5, c = W.bagPos.clone().add(v3(0, 2.4, 0)); return { pos: c.clone().add(v3(Math.sin(a) * 9.5, 2.6 + u * 0.6, Math.cos(a) * 9.5)), look: c, fov: 62 }; });
  add('mom', T.mom, (u) => ({ pos: v3(-1.7 - u * 0.3, 5.4, 4.9 - u * 0.4), look: v3(-3.4, 4.0, -1.9), fov: 62 }));
  add('press', 35.95, (u) => ({ pos: v3(-1.8 - u * 0.2, 5.3, 2.6), look: v3(-3.0, 4.5, -1.9), fov: 58 }));
  add('reveal', 37.15, (u) => ({ pos: v3(-2.2 + u * 0.8, 6.6, 22.0 - u * 1.2), look: v3(-0.4, 3.0, -3.0), fov: 60 }));
  add('caught', 38.58, (u) => { const c = W.bagSeat.clone().add(v3(0, 3.2, 0)); return { pos: c.clone().add(v3(-4.2 + u * 0.4, 1.4, 6.4 - u * 0.5)), look: c, fov: 60 }; });
  add('angry', 39.18, (u) => ({ pos: v3(2.6 - u * 0.3, 4.8, -2.7), look: Hd(W.mom).add(v3(0, -1.0, 0)), fov: 60 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  const beat = (t0, t1, only) => t >= t0 && t < t1 ? cm.set({ mono: smooth(t0, t0 + 0.08, t), contrast: 1.22, only, keepSat: 1.35 }) : null;
  return beat(6.96, 7.86, [...W.f.userData.hinges, W.hw]) || beat(14.14, 15.5, W.f.userData.rails) || beat(T.lock, 22.5, [W.lock, W.f.userData.sensor, W.f.userData.star]) || cm.set({ mono: 0 });
}

function envAt(t) {
  if (t >= T.dark && t < T.lights[0]) return mixP(ENV, ENV_DARK, smooth(T.dark, T.dark + 0.05, t));
  if (t >= T.lights[0] && t < T.mom) return mixP(ENV_DARK, ENV_COZY, smooth(T.lights[0], T.lights[1], t));
  return ENV;
}

// every object's world matrix + visibility, and each face's texture: two sub-frames 6 ms apart differ only a little
// unless something snapped (the fastest real motion here, the fridge swing, moves ~0.02 in that time)
function sceneSig() {
  const m = [], vis = [];
  W.scene.traverse((o) => { if (o.isCamera || o.isLight) return; vis.push(o.visible ? 1 : 0); const e = o.matrixWorld.elements; for (let k = 0; k < 15; k++) if (k % 4 !== 3) m.push(e[k]); });
  return { m, vis: vis.join(''), faces: [W.you, W.dad, W.mom].map((c) => c.faceSheet.material.map?.uuid).join() };
}
function snapped(a, b) {
  if (!a || a.vis !== b.vis || a.faces !== b.faces || a.m.length !== b.m.length) return true;
  for (let i = 0; i < a.m.length; i += 12) {
    for (let k = 0; k < 9; k++) if (Math.abs(a.m[i + k] - b.m[i + k]) > 0.25) return true;     // rotation / scale
    for (let k = 9; k < 12; k++) if (Math.abs(a.m[i + k] - b.m[i + k]) > 0.3) return true;     // translation
  }
  return false;
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.cam.position.copy(sh.pos);
  W.sweat = false;
  setAt(t, tq); W.scene.updateMatrixWorld(true);
  poseYou(t); poseDad(t); poseMom(t);
  setAt(t, tq);
  // the list and the star in Mom's hands (after the poses)
  { const li = W.list; if (W.listInHand && t < T.list[0]) { li.position.copy(W.listHold(t)); li.rotation.set(0, -Math.PI / 2 + 0.3, 0.1); }
    else if (t >= T.mom) { const p = t < T.list[1] ? lp3(W.listHold(t), W.listOnDoor(t), easeInOut(arc(t, T.list[0], T.list[1]))) : W.listOnDoor(t); li.position.copy(p); li.rotation.set(0, -Math.PI / 2 - fAng(t), 0); } }
  W.scene.updateMatrixWorld(true);
  W.youHead = Hd(W.you);
  sh = shotAt(W.shots, t);
  fx(t, tq);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, envAt(t));
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam);
  colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.fall[1], 0.3, 0.5), sk(T.swing2[1], 0.25, 0.35), sk(T.swing3[1], 0.2, 0.25), sk(T.bag, 0.25, 0.4), sk(T.swingM[1], 0.3, 0.45), ...T.heaves.map((h) => sk(h + 0.1, 0.2, 0.2)));
  const flash = tq >= T.click && tq < T.click + 0.05 ? 0.08 : 0;
  const wide = ['dad', 'reveal', 'swing', 'food', 'nofall'].includes(sh.name);
  // no ghosting: the pro look's shutter averages 4 sub-frames over the last 6 ms; a sub-frame where something snapped
  // (a pose or expression change, a blink, a prop shown or hidden) would leave a see-through double, so it is left out
  // of the average like a cut is (look.js keeps only the sub-frames with frame 0's shot name)
  const sub = ctx.sub, sig = sceneSig();
  if (sub && sub.N > 1) { if (sub.i === 0) W.sig0 = sig; else if (snapped(W.sig0, sig)) sh = { ...sh, name: sh.name + '#snap' }; }
  frame(ctx, t, sh, { steady: false, shake, flash, flashColor: '#fff4e0', shadowSpan: wide ? 34 : 22, capT: t });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep820', { look: 'pro', avatars: [YOU, DAD, MOM] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.05; camera.updateProjectionMatrix();
  W.cam = new THREE.Object3D();
  // the reference's captions: UPPER CASE, white, a heavy black outline, just below the middle
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1180px', webkitTextStroke: '14px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.5)', letterSpacing: '0px', fontWeight: '900' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'laugh', 'nervous', 'sad', 'angry', 'scream', 'blink']);
  // the house
  W.hs = house(scene);
  W.f = fridge(); W.f.matrixAutoUpdate = false; scene.add(W.f);
  W.hw = hingeWall(); scene.add(W.hw);
  W.lock = lockBox(); scene.add(W.lock); W.lock.visible = false;
  W.SHY = W.f.userData.SHY;
  // food: release times and fall starts (pure: from the fridge's transform at the exit time)
  W.food = W.f.userData.food.map((it, i) => ({ ...it, yaw: R1(i) * 6.28, spin: (R1(i + 3) - 0.5) * 14 }));
  W.food.forEach((it, i) => {
    it.tr = 11.12 + (i % 4) * 0.09 + Math.floor(i / 4) * 0.13 + R1(i + 5) * 0.05;
    const xe = -FD - 0.15, ts = 0.06 + (it.home.x - xe) / 9, te = it.tr + ts;
    it.p0 = fLocal(te, v3(xe, it.home.y, it.home.z));
    const out = fDir(te, v3(-1, 0, 0)), tan = fDir(te, v3(0, 0, 1));
    it.v0 = out.multiplyScalar(1.7 + R1(i + 7) * 1.0).addScaledVector(tan, 0.5 + R1(i + 8) * 0.6).add(v3(0, 1.0 + R1(i + 9) * 1.0, 0));
    const g = 34, tHit = (it.v0.y + Math.sqrt(it.v0.y ** 2 + 2 * g * it.p0.y)) / g;
    it.tLand = te + tHit; it.pLand = it.p0.clone().addScaledVector(it.v0, tHit); it.pLand.y = 0;
  });
  W.foodLook = W.food.reduce((s, it) => s.add(it.pLand), v3()).multiplyScalar(1 / W.food.length);
  // the shaft through the doorway (+x into the room, a little down) + motes in it
  { const cs = [v3(0.3, 0.2, DOOR.z0 + 0.1), v3(0.3, 0.2, DOOR.z1 - 0.1), v3(0.3, DOOR.h - 0.2, DOOR.z1 - 0.1), v3(0.3, DOOR.h - 0.2, DOOR.z0 + 0.1)]; const d = v3(1, -0.32, -0.25);
    W.shaft = lightShaft(cs, d, 12, { color: '#ffe6bd', amount: 0 }); scene.add(W.shaft);
    W.moteBox = { o: v3(0.6, 0.3, -7.5), a: v3(9, 0, 0), b: v3(0, 7.5, 0), c: v3(0, 0, 7) }; W.mote = motes(scene, 360); }
  // Animal Crossing furniture
  const put = async (id, h, x, y, z, ry = 0, parent = scene) => { const o = await loadProp(id, { height: h }); o.rotation.y = ry; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); o.position.set(x - (b.min.x + b.max.x) / 2, y - b.min.y, z - (b.min.z + b.max.z) / 2); parent.add(o); return o; };
  await put('ftr_kitchen_system', 6.0, -13.4, 0, -6.6);
  await put('ftr_kitchen_stainless', 2.9, -14.7, 0, -2.4, Math.PI / 2);
  await put('ftr_kitchenware', 0.95, -14.9, 2.9, -3.6, Math.PI / 2);
  await put('ftr_standmixer', 1.25, -15.0, 2.9, -1.6, Math.PI / 2 - 0.3);
  await put('ftr_breadbasket_sweet', 0.75, -14.8, 2.9, -0.4, Math.PI / 2 + 0.4);
  await put('ftr_clock_wall', 1.4, -4.6, 7.0, -7.85);
  await put('ftr_plant_monstera', 3.6, -15.0, 0, 4.2, 0.6);
  await put('ftr_frame_wall', 2.0, -15.85, 6.0, -2.4, Math.PI / 2);
  await put('ftr_plant_schefflera', 3.2, -6.4, 0, -7.0, 0.3);
  // the room's things (they pop in on their words)
  W.bag = new THREE.Group(); scene.add(W.bag); W.bagPos = v3(5.2, 0, -5.2); W.bag.position.copy(W.bagPos); W.bagYaw = -0.55;
  { const o = await put('ftr_bean_chair', 1.8, 0, 0, 0, 0, W.bag); void o; W.bag.position.set(W.bagPos.x, 0, W.bagPos.z); W.bag.rotation.y = W.bagYaw; W.bag.visible = false;
    const bb = new THREE.Box3().setFromObject(W.bag); W.bagBox = bb; }
  W.bagSeat = W.bagPos.clone().add(v3(0, 0.95, 0.2));
  W.rug = rug(3.0); W.rug.position.set(W.bagPos.x, 0.02, W.bagPos.z + 0.4); scene.add(W.rug); W.rug.visible = false;
  W.crate = crate(1.7, 1.6); W.crate.position.set(8.4, 0, -4.4); scene.add(W.crate); W.crate.visible = false;
  W.jar = new THREE.Group(); { const g = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.0, 20), new THREE.MeshStandardMaterial({ color: '#e8f4f6', roughness: 0.08, transparent: true, opacity: 0.55 })); g.position.y = 0.5; W.jar.add(g); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 20), new THREE.MeshStandardMaterial({ color: '#e04a6a', roughness: 0.4 })); l.position.y = 1.05; W.jar.add(l); }
  W.jar.position.set(8.0, 1.68, -4.0); scene.add(W.jar); W.jar.visible = false;
  W.cookies = [];
  { const kinds = ['ftr_cookie_plain', 'ftr_cookie_icing', 'ftr_cookie_jam', 'ftr_cookie_coconut'];
    for (let i = 0; i < 34; i++) {
      const onCrate = i < 20, ck = await loadProp(kinds[i % 4], { height: 0.14 });
      const ring = onCrate ? Math.floor(i / 7) : 0, a = i * 2.39996;
      const at = onCrate ? v3(8.4 + Math.cos(a) * (0.25 + 0.12 * (i % 7)) * 0.9, 1.68 + ring * 0.12, -4.6 + Math.sin(a) * (0.25 + 0.1 * (i % 7)) * 0.9)
        : v3(6.6 + (R1(i) - 0.5) * 2.4, 0.03 + 0.12 * (i % 3), -3.4 + (R1(i + 4) - 0.5) * 1.8);
      ck.userData = { at, d: (i / 34) * (T.cookies[1] - T.cookies[0] - 0.15), s: 1 };
      ck.rotation.set((R1(i + 2) - 0.5) * 0.4, R1(i + 3) * 6, (R1(i + 9) - 0.5) * 0.4); ck.visible = false; scene.add(ck); W.cookies.push(ck);
    }
    W.cookiePile = v3(8.4, 2.0, -4.6);
    W.handCookie = await loadProp('ftr_cookie_icing', { height: 0.12 }); W.handCookie.children[0].position.set(0, 0, 0); scene.add(W.handCookie); W.handCookie.visible = false; }
  // posters on the cork (a star, a rocket, a game)
  W.posters = [
    [(x, w, h) => { x.fillStyle = '#ffcf4a'; x.fillRect(0, 0, w, h); x.fillStyle = '#e2453c'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 40 : 95; x.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } x.fill(); }, v3(2.6, 6.2, ZB + 0.03), 0],
    [(x, w, h) => { x.fillStyle = '#21305e'; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) x.fillRect((i * 53) % w, (i * 97) % h, 3, 3); x.fillStyle = '#e8e8e8'; x.beginPath(); x.ellipse(w / 2, h / 2, 26, 80, 0, 0, 6.28); x.fill(); x.fillStyle = '#ff7a2a'; x.beginPath(); x.moveTo(w / 2 - 20, h / 2 + 75); x.lineTo(w / 2 + 20, h / 2 + 75); x.lineTo(w / 2, h / 2 + 130); x.fill(); }, v3(9.2, 6.0, ZB + 0.03), 0],
    [(x, w, h) => { x.fillStyle = '#8fd16a'; x.fillRect(0, 0, w, h); x.fillStyle = '#2a7bd5'; x.fillRect(30, 40, w - 60, h - 80); x.fillStyle = '#ffffff'; x.font = 'bold 44px sans-serif'; x.fillText('GAME', 70, h / 2 + 15); }, v3(RX1m(), 5.6, -3.2), -Math.PI / 2],
  ].map(([draw, p, ry]) => { const m = poster(draw); m.position.copy(p); m.rotation.y = ry; scene.add(m); m.visible = false; return m; });
  // fairy lights along the room's back wall and right wall (top), three warm points to light the room, a soft shadowing key
  W.fl = fairyLights([[v3(1.0, 8.2, ZB + 0.15), v3(6.2, 8.2, ZB + 0.15), 0.8], [v3(6.2, 8.2, ZB + 0.15), v3(11.6, 8.2, ZB + 0.15), 0.8], [v3(11.8, 8.2, ZB + 0.3), v3(11.8, 8.2, -1.5), 0.7], [v3(11.8, 8.2, -1.5), v3(11.8, 8.2, 4.5), 0.7]]); scene.add(W.fl);
  W.flL = [v3(3.5, 7.3, -7.0), v3(8.8, 7.3, -7.0), v3(11, 7.3, -3)].map((p) => { const l = new THREE.PointLight('#ffc98a', 0, 14, 1.6); l.position.copy(p); scene.add(l); return l; });
  W.roomSpot = new THREE.SpotLight('#ffd7a0', 0, 30, 0.9, 0.7, 1.4); W.roomSpot.position.set(7.5, 9.0, 2.0); W.roomSpot.target.position.copy(W.bagPos); W.roomSpot.castShadow = true; W.roomSpot.shadow.mapSize.set(1024, 1024); W.roomSpot.shadow.bias = -0.0008; scene.add(W.roomSpot, W.roomSpot.target);
  // props in hands
  W.saw = saw(); scene.add(W.saw); W.saw.visible = false;
  W.drill = drill(); scene.add(W.drill); W.drill.visible = false;
  W.list = shoppingList(); scene.add(W.list); W.list.visible = false;
  // the cast
  U.skinGlow = 0.12;
  const mk = (av, skin, q) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c); return c; };
  W.you = mk(YOU, '#f0c49a', QS); W.dad = mk(DAD, '#e2b48c', QA); W.mom = mk(MOM, '#f2c8a6', QA);
  U.skinGlow = 0.1;
  for (const ch of [W.you, W.dad, W.mom]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  const rightArm = (c) => (c.sx[0] < 0 ? 0 : 1);
  W.rs = rightArm(W.you); W.drs = rightArm(W.dad); W.mrs = rightArm(W.mom);
  { const c = W.you; rs(c); c.root.updateMatrixWorld(true); const hb = new THREE.Box3().setFromObject(c.root); W.youTop = hb.max.y; W.seatOff = 0.55; }
  // where a hand is (the forearm's end), where your mouth is
  W.handPos = (c, s) => { c.root.updateMatrixWorld(true); const e = c.elbow[s]; return e.localToWorld(v3(0, -c.J.fa, 0)); };
  W.mouthAt = () => { const c = W.you; c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, 0.55, 0.45)); };
  // world points that follow the fridge
  W.handleW = (t) => v3(-DT - 0.24, 3.9, -FW + 0.32).applyMatrix4(doorMat(t));
  W.sensorW = (t) => W.f.userData.sensor.position.clone().applyMatrix4(doorMat(t));
  Object.defineProperty(W, 'starW', { get: () => { W.f.userData.star.updateMatrixWorld(true); return W.f.userData.star.getWorldPosition(v3()); } });
  W.listOnDoor = (t) => v3(-DT - 0.03, W.f.userData.sensor.position.y - 0.25, W.f.userData.sensor.position.z).applyMatrix4(doorMat(t));
  W.listHold = (t) => { const c = W.mom; c.root.updateMatrixWorld(true); return side(c, 1 - W.mrs, 0.9, 4.0 + 0.1 * Math.sin(t * 2), 1.4); };
  // the saw's cut tip at t (down the right edge, across the top, down the left edge)
  W.cutTip = (t) => { const u0 = arc(t, 0.15, 0.6), u1 = arc(t, 0.6, 0.95), u2 = arc(t, 0.95, 1.3);
    if (t < 0.6) return v3(-0.02, DOOR.h * (1 - u0), DOOR.z1); if (t < 0.95) return v3(-0.02, DOOR.h, DOOR.z1 - (DOOR.z1 - DOOR.z0) * u1); return v3(-0.02, DOOR.h * (1 - u2), DOOR.z0); };
  // effects
  const tex = K.createVfxTextureAtlas(false); W.tex = tex;
  W.glints = Array.from({ length: 6 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.starGlint, color: new THREE.Color(3.0, 2.6, 1.8), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; s.userData.noAO = true; scene.add(s); return s; });
  W.smoke = smoke(scene, 400);
  W.drips = drips(scene, 120);
  W.crumbs = splashes(scene, 160, 1, { color: '#c88a4c', emissive: '#000000', ei: 0, rough: 1, chunks: true });
  // a cool rim from behind, a soft warm fill
  { const rim = new THREE.DirectionalLight('#cfe0ff', 1.0); rim.position.set(30, 40, -60); scene.add(rim, rim.target);
    const fill = new THREE.DirectionalLight('#ffe4c4', 0.22); fill.position.set(-20, 10, 60); scene.add(fill, fill.target); }
  // trees behind the house
  for (const [x, z, h] of [[-26, -24, 16], [-8, -30, 19], [10, -26, 15], [26, -32, 18], [-40, -12, 14]]) await put('idr_obj_tree_oak00', h, x, -1.7, z, R1(x) * 6);
  // the sky: the Ponlai noon plate; the ponlook finish
  installPonlai(ctx, { fog: { density: 0.02, falloff: 0.02, base: 0 }, key: 0.2, strength: 0.4, minEx: 0.85, maxEx: 1.4, local: 0.22 }); W.pl = ctx.ponlai;
  try { const tx = await loadPlate('/web/assets/ponlai/heart_aft.jpg'); W.skyPlate = W.pl.plate(tx, { radius: 2600, arc: 140, elev0: 0, elev1: 62, horizonV: 0.64, yaw: Math.PI }); } catch { /* none */ }
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  // fast moments: a short shutter (no see-through doubles)
  if (ctx.pro && ctx.pro.accumulate) {
    const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    ctx.pro.accumulate = (r, t) => { ctx.pro.shutter = (t > T.fall[0] && t < T.fall[1] + 0.3) || (t > T.swing2[0] && t < 12.8) || (t > T.bag - 0.3 && t < T.flop[1] + 0.2) || (t > T.cookies[0] && t < T.cookies[1]) ? sh0 * 0.3 : sh0; return acc0(r, t); };
  }
  W.cm = installColorMono(ctx);
  for (const o of [...W.f.userData.hinges, W.hw, ...W.f.userData.rails, W.lock, W.f.userData.sensor, W.f.userData.star]) W.cm.keep(o);
  W.afx = installActionFX(ctx);
  window.__ep820 = { W, THREE, ctx, T, fAng };
  console.warn('ep820 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ youTop: +W.youTop.toFixed(2), bag: W.bagBox && [W.bagBox.min.toArray().map((x) => +x.toFixed(2)), W.bagBox.max.toArray().map((x) => +x.toFixed(2))] }));
  void H; void noise1; void FH; void PW;
  return expose(ctx, renderAt, 32.6, T);
}
function RX1m() { return 12 - 0.03; }
