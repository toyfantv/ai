// OddTilt remake: "How you invented the bridge!" (YouTube Short eQTERMssO0U), 35.2 s on the reference's own audio, + one added
// end scene (the user's request): "And then you bazooka the neighbor." (ElevenLabs Brady J), the quick-draw bazooka and the
// neighbour thrown tumbling into the air. 41.5 s, 9:16.
// You push a fallen tree across the river ("It works!"), fall in halfway; a second log, planks ("Clever!": a grey world, the
// planks in colour); carrying your car across, the middle bends; posts into the riverbed, beams under the logs; the supports
// sway and nearly tip you and the car in; diagonal braces ("Much better!": the braces in colour); the pesky neighbour, her kids
// fall off; railings; "You've invented the bridge!". Then the line, empty-handed; the bazooka appears and fires in 0.2 s;
// the hit (one impact frame), the fireball, the shockwave, debris and smoke; she flies up flailing and lands on her back.
// Set: engine/bridge799.js (Polyfork reeds / stones / boulders / the SUV; code-built logs, planks, posts, braces, railings,
// the bazooka). Ponlai: the noon sky plate + the ponlook finish; a warm key, a cool rim, pollen motes in the sun.
// Anti-ghosting: on/off events and camera shake keyed on the frame's own time tq; a short shutter through the shot and flight.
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
import { flames, drips } from '../engine/dryer721.js';
import { splashes } from '../engine/castle781.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadSet799, world, span, logSag, car, bazooka, rocketMesh, groundY,
  BED, WY, LOG_L, LOG_R, LOG_Z, DECK, PLANK_W, PLANK_L, NPLANK, POST_X } from '../engine/bridge799.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93, QN = 0.9, QK = 0.62;
const YOU = 'farm_jake_blue', NB = 'farm_hc_maya', KID1 = 'farm_young_kid', KID2 = 'farm_red_kid';
const ENV = { ...DAY, ...P({ top: '#5c9fe2', horizon: '#d3e9f6', haze: '#d8e9f2', sunColor: '#fff0d6', hemiSky: '#d6eaff', hemiGround: '#6f8f4a' }),
  sunDir: v3(0.45, 0.8, 0.55), sunI: 2.55, sunDisc: 0, hemiI: 1.0, amb: 0.18, envI: 0.6, exposure: 1.05, bloom: 0.03, vig: 0, saturation: 1.18, contrast: 1.06,
  clarity: 0.3, bounce: 0.45, fogNear: 420, fogFar: 2600, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep796; per-character scale c.q) ----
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
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));

// ---- the timeline (seconds; the reference's word times, then the added scene) ----
const T = {
  push: [0.2, 2.3], hop: [2.45, 2.75], walk: [2.75, 5.0], wobble: [5.0, 5.95], fall: [5.95, 6.42],
  genius: [7.0, 7.84], push2: [8.15, 8.95],
  planks: [9.35, 11.35], clever: [11.9, 12.5],
  carry: [12.66, 14.75], sag: [14.78, 15.38],
  posts: 16.16, beams: [17.45, 18.0], unsag: [18.02, 18.35], holds: 19.42,
  sway: [20.65, 25.9], tip: [21.95, 23.5], braces: [24.66, 25.4], better: [26.72, 27.22],
  nag: [27.22, 30.08], kidsFall: [30.12, 30.3], rails: [31.55, 32.3], invented: [33.28, 35.0],
  line: 35.0, draw: 37.30, fire: 37.50, hit: 37.80, land: 39.95, bounce: 40.30, end: 41.5,
};
const IMPACT = [{ f: Math.round(T.hit * 60), mode: 2, n: 2 }];
const CARRY_X = -2;                         // where you stand with the car
const NAG_YOU = v3(-22.5, 0, 2), NAG_NB = v3(-25.8, 0, 5.8);
const R_YOU = v3(-23, 0, 1.5), R_NB = v3(-38, 0, 13), LAND = v3(-60, 0, 27);
const KIDA = { x0: -9, z: -2.35, dir: 1, fall: T.kidsFall[0], side: -1, qx: 5 }, KIDB = { x0: 6, z: 2.35, dir: -1, fall: T.kidsFall[1], side: 1, qx: 10 };

// the log 1 / log 2 centre x
const log1X = (t) => lerp(-22, 0, easeInOut(arc(t, T.push[0], T.push[1])));
const log2X = (t) => lerp(-22, 0, easeInOut(arc(t, T.push2[0], T.push2[1])));
// the sag in the middle (0 at the banks)
const SAG = 1.7;
const sagAmt = (t) => SAG * smooth(T.sag[0], T.sag[1], t) * (1 - smooth(T.unsag[0], T.unsag[1], t));
const sagAt = (x, t) => { const a = sagAmt(t); if (a <= 0 || Math.abs(x) > 17) return 0; return -a * Math.cos(Math.PI * x / 34) ** 2; };
// the sway (radians about x, the pivot on the river bed)
function swayA(t) {
  if (t < T.sway[0] || t > T.sway[1]) return 0;
  const amp = 0.06 * smooth(T.sway[0], T.sway[0] + 0.5, t) + 0.09 * smooth(T.tip[0], T.tip[0] + 0.3, t) * (1 - smooth(T.tip[1] - 0.2, T.tip[1] + 0.3, t));
  const damp = 1 - smooth(T.braces[0] + 0.2, T.sway[1], t);
  return amp * damp * Math.sin((t - T.sway[0]) * Math.PI * 2 * 0.9);
}
const carryX = (t) => lerp(-17.5, CARRY_X, easeInOut(arc(t, T.carry[0], T.carry[1])) * 0.15 + arc(t, T.carry[0], T.carry[1]) * 0.85);
const deckY = (x, t) => (Math.abs(x) <= 18.6 ? DECK + sagAt(x, t) : 0);

// ---- you ----
function poseYou(t, tq) {
  const c = W.you; rs(c); c.root.visible = true; W.yG.matrix.identity(); W.onBridge = false;
  let fc = 'neutral', look = null, ar = [null, null], pole0 = [v3(0, -1, 0.4), v3(0, -1, 0.4)], crouch = 0, walk = 0, ph = 0;
  W.carOn = false; W.zook = 0; W.zookPending = false;
  if (t < T.hop[0]) {                                                 // A: pushing the log across
    const x = log1X(t) - LOG_L / 2 - 1.15; c.root.position.set(x, 0, -LOG_Z); c.root.rotation.y = Math.PI / 2;
    const mv = t > T.push[0] && t < T.push[1]; walk = mv ? 0.75 : 0; ph = (x + 22) * 1.15; crouch = 0.12;
    c.torso.rotation.x = 0.45;
    for (const s of [0, 1]) ar[s] = v3(x + 1.05, LOG_R + 0.35 + 0.2 * s, -LOG_Z + (s ? 0.55 : -0.55));
    fc = 'focused'; look = v3(x + 10, 1.5, -LOG_Z);
  } else if (t < T.fall[0]) {                                         // B-C: up on the log, walking across, the wobble
    const hop = arc(t, T.hop[0], T.hop[1]), x0 = -LOG_L / 2 - 1.15 + log1X(T.hop[0]);
    let x = t < T.hop[1] ? lerp(x0, -19.3, hop) : lerp(-19.3, -3, arc(t, T.walk[0], T.walk[1]));
    const y = t < T.hop[1] ? LOG_R * 2 * easeOut(hop) + 1.2 * Math.sin(Math.PI * hop) : LOG_R * 2;
    c.root.position.set(x, y, -LOG_Z); c.root.rotation.y = Math.PI / 2;
    walk = t > T.walk[0] && t < T.walk[1] ? 0.45 : 0; ph = x * 1.5;
    const wob = smooth(T.wobble[0], T.wobble[0] + 0.25, t) * Math.sin((t - T.wobble[0]) * 13) * (0.6 + 0.6 * arc(t, T.wobble[0], T.wobble[1]));
    c.root.rotation.z = 0.06 * Math.sin(t * 3.1) + 0.32 * wob;
    for (const s of [0, 1]) { const up = (s ? 1 : -1) * wob; ar[s] = side(c, s, 2.4, 4.4 + 0.9 * up + 0.15 * Math.sin(t * 4 + s), 0.2); pole0[s] = v3(0, -1, 0); }
    fc = t < T.walk[0] + 0.5 ? 'happy' : t < T.wobble[0] ? 'smug' : 'nervous'; look = v3(x + 8, 3.5, -LOG_Z);
    if (t > T.wobble[0]) look = W.cam.position.clone();
  } else if (t < T.genius[0] - 0.12) {                                // C: falls in sideways (+z), under
    const a = t - T.fall[0], u = arc(t, T.fall[0], T.fall[1]);
    c.root.position.set(-3 + 0.4 * a, LOG_R * 2 + 3.2 * a - 0.5 * 34 * a * a, -LOG_Z + 5.5 * a);
    c.root.rotation.y = Math.PI / 2; c.root.rotation.z = -lerp(0.4, 1.55, easeOut(u));
    for (const s of [0, 1]) ar[s] = side(c, s, 2.0, 5.6 + 0.4 * Math.sin(t * 30 + s * 2), 0.6);
    legs(c, t * 20, 0.6);
    fc = 'scream'; c.root.visible = c.root.position.y > WY - 7;
  } else if (t < T.push2[0] - 0.13) {                                 // D: on the bank, soaked: "with your genius mind"
    c.root.position.set(-22, 0, 5.5); c.root.rotation.y = yawTo(v3(-22, 0, 5.5), v3(-14, 0, 13));
    const tap = t > T.genius[0] + 0.1 && t < T.genius[1] ? Math.abs(Math.sin((t - T.genius[0]) * 9)) : 0, up = smooth(T.genius[0], T.genius[0] + 0.2, t);
    ar[1] = lp3(side(c, 1, 0.9, 2.7, 0.3), side(c, 1, 0.8, 5.15, 0.55 + 0.18 * tap), up); pole0[1] = v3(1, -0.4, 0);
    ar[0] = side(c, 0, 0.9, 2.7, 0.3);
    fc = t < T.genius[0] ? 'sad' : 'smug'; look = W.cam.position.clone();
  } else if (t < T.planks[0] - 0.05) {                                // E: pushes log 2 into place
    const x = log2X(t) - LOG_L / 2 - 1.15; c.root.position.set(x, 0, LOG_Z); c.root.rotation.y = Math.PI / 2;
    walk = t > T.push2[0] && t < T.push2[1] ? 0.8 : 0; ph = x * 1.15; crouch = 0.12; c.torso.rotation.x = 0.45;
    for (const s of [0, 1]) ar[s] = v3(x + 1.05, LOG_R + 0.35 + 0.2 * s, LOG_Z + (s ? 0.55 : -0.55));
    fc = 'focused'; look = v3(x + 10, 1.5, LOG_Z);
  } else if (t < T.clever[0]) {                                       // F: hammering the planks on, crouched at the near end
    c.root.position.set(-21.6, 0, 0); c.root.rotation.y = Math.PI / 2; crouch = 0.3; c.torso.rotation.x = 0.35;
    const hm = Math.abs(Math.sin((t - T.planks[0]) * 11));
    ar[0] = v3(-20.0, LOG_R * 2 + 0.6, -0.6); ar[1] = v3(-20.1, LOG_R * 2 + 0.7 + 0.9 * hm, 0.7);
    fc = 'focused'; look = v3(-12, 2.5, 0);
  } else if (t < T.carry[0]) {                                        // G: "Clever!": arms crossed, at the camera
    c.root.position.set(-21.6, 0, 0); c.root.rotation.y = yawTo(v3(-21.6, 0, 0), W.cam.position) * 0.6 + Math.PI / 2 * 0.4;
    for (const s of [0, 1]) ar[s] = side(c, s, -0.35, 3.25, 1.0);
    fc = 'smug'; look = W.cam.position.clone();
  } else if (t < T.nag[0]) {                                          // H-M: on the bridge with the car overhead
    W.onBridge = true; W.carOn = true;
    const x = carryX(t);
    c.root.position.set(x, deckY(x, t), 0); c.root.rotation.y = Math.PI / 2;
    walk = t > T.carry[0] && t < T.carry[1] ? 0.4 : 0; ph = x * 1.4;
    crouch = 0.1 + 0.25 * smooth(T.sag[0], T.sag[0] + 0.3, t) * (1 - smooth(T.unsag[0], T.unsag[1], t)) + 0.08 * Math.abs(swayA(t)) / 0.15;
    const sw = swayA(t);
    c.torso.rotation.z = -sw * 1.6; c.root.rotation.z = sw * 0.5;
    for (const s of [0, 1]) { ar[s] = side(c, s, 0.95, W.CARY + 0.02, 0); pole0[s] = v3(1, 0, 0); }
    fc = t < T.sag[0] ? 'focused' : t < T.unsag[1] ? 'shocked' : t < T.holds ? 'surprised' : t < T.sway[0] + 0.3 ? 'happy' : t < T.braces[1] ? 'terrified' : t < T.better[0] ? 'happy' : 'smug';
    look = t > T.better[0] - 0.2 ? W.cam.position.clone() : t > T.posts - 0.2 && t < T.unsag[1] ? v3(x, -2, 6) : v3(x + 8, 4, 0);
  } else if (t < T.invented[0]) {                                     // N-P: on the bank, hears her out, watches the kids, railings
    c.root.position.copy(NAG_YOU); c.root.rotation.y = yawTo(NAG_YOU, t < T.kidsFall[0] ? NAG_NB : v3(-2, 0, 0));
    for (const s of [0, 1]) ar[s] = t < T.kidsFall[0] ? side(c, s, -0.35, 3.25, 1.0) : side(c, s, 0.9, 2.7, 0.35);
    fc = t < T.kidsFall[0] ? 'skeptic' : t < T.rails[0] ? 'surprised' : 'smug';
    look = t < T.kidsFall[0] ? H(W.nb) : v3(-2, 2, 0);
  } else if (t < T.line) {                                            // Q: "You've invented the bridge!": arms up mid-bridge
    W.onBridge = true;
    c.root.position.set(-1, DECK, 0.3); c.root.rotation.y = yawTo(v3(-1, 0, 0.3), W.cam.position);
    const up = smooth(T.invented[0], T.invented[0] + 0.2, t);
    for (const s of [0, 1]) ar[s] = lp3(side(c, s, 0.9, 2.7, 0.35), side(c, s, 1.5, 7.2 + 0.25 * Math.sin(t * 13 + s * 2), 0.3), up);
    fc = 'laugh'; look = W.cam.position.clone();
  } else {                                                            // R: the line, the quick-draw, the shot, smug
    c.root.position.copy(R_YOU); c.root.rotation.y = W.aimYaw;
    const drawn = t >= T.draw, kick = t > T.fire ? Math.exp(-(t - T.fire) * 9) * Math.sin(Math.min(Math.PI, (t - T.fire) * 22)) : 0;
    W.zook = drawn ? 1 : 0; W.kick = kick;
    W.zookLower = smooth(40.55, 41.0, t);
    if (!drawn) {
      for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.7, 0.3);
      fc = t < 36.0 ? 'neutral' : 'smug'; look = t > 35.9 && t < 36.9 ? W.cam.position.clone() : H(W.nb);
    } else {
      c.torso.rotation.x = -0.12 * kick; crouch = 0.08;
      fc = t < T.hit + 0.6 ? 'focused' : 'smug'; look = t < 40.4 ? W.hitPt.clone() : W.cam.position.clone();
      W.zookPending = true;   // the arms reach to the grips after the bazooka is placed (setZook)
    }
  }
  legs(c, ph, walk, crouch);
  W.youArms = { ar, pole0 };
  if (!W.zookPending) for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole0[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.2);
  void tq;
}

// the bridge group's transform for whoever stands on it
function bridgeFrame() { W.yG.matrix.copy(W.span.userData.L.matrixWorld); W.yG.matrixWorldNeedsUpdate = true; }

// the bazooka on your shoulder: aimed at the hit point; hands on the grips
function setZook(t) {
  const z = W.zook3, c = W.you; z.visible = !!W.zook;
  if (!W.zook) { W.zookPending = false; return; }
  c.root.updateMatrixWorld(true);
  const sh = side(c, W.rs, 0.62, 4.55, -0.15);
  const k = W.kick || 0, lower = W.zookLower || 0;
  const aim = W.hitPt.clone().sub(sh).normalize();
  z.position.copy(sh).addScaledVector(aim, -0.45 * k);
  const tgt = z.position.clone().add(aim).add(v3(0, 0.12 * k - 0.3 * lower, 0));
  z.lookAt(tgt);
  z.scale.setScalar(Math.max(1e-3, pop(t - T.draw, 0.05, 1.08)));
  z.tip.visible = t < T.fire;
  z.updateMatrixWorld(true);
  W.zookPending = false;
  reach(c, W.rs, z.localToWorld(z.gripR.clone()), v3(c.sx[W.rs], -1, 0));
  reach(c, 1 - W.rs, z.localToWorld(z.gripL.clone()), v3(c.sx[1 - W.rs], -1, 0));
}

// ---- the neighbour ----
// her hip centre in flight (hit -> land): straight in x/z, a 24-stud arc in y
function nbPath(t) { const u = arc(t, T.hit, T.land), H0 = R_NB.clone().add(v3(0, W.nbHip, 0)), H1 = LAND.clone().add(v3(0, W.nbLie, 0)); const p = lp3(H0, H1, u); p.y += 4 * 24 * u * (1 - u); return p; }
function poseNb(t) {
  const c = W.nb, pv = W.nbP; rs(c); c.root.visible = true; pv.rotation.set(0, 0, 0); pv.rotation.order = 'YXZ';
  c.root.position.set(0, -W.nbHip, 0);
  let fc = 'angry', look = null, ar = [null, null], pole0 = [v3(0, -1, 0.4), v3(0, -1, 0.4)];
  const talk = (k) => (Math.sin(t * k) > 0 ? 'scream' : 'angry');
  if (t < T.nag[0] - 0.1) { pv.visible = false; c.root.visible = false; return; }
  pv.visible = true;
  if (t < T.line) {                                                   // N-Q: on the bank, complaining; pointing at the kids
    pv.position.copy(NAG_NB).add(v3(0, W.nbHip, 0)); pv.rotation.y = yawTo(NAG_NB, t < T.kidsFall[0] ? NAG_YOU : v3(-2, 0, 0));
    const g = Math.sin(t * 6);
    if (t < T.kidsFall[0]) { ar[0] = side(c, 0, 0.75, 3.0, 0.6); ar[1] = side(c, 1, 1.1 + 0.25 * g, 4.6 + 0.5 * g, 1.6); fc = talk(38); look = H(W.you); }
    else if (t < T.invented[0]) { ar[1] = side(c, 1, 1.0, 4.9, 2.6); ar[0] = side(c, 0, 0.75, 3.0, 0.6); fc = t < T.rails[0] ? talk(40) : 'angry'; look = v3(-2, 1, 0); }
    else { for (const s of [0, 1]) ar[s] = side(c, s, -0.35, 3.1, 0.9); fc = 'skeptic'; look = v3(-1, 4, 0); }
    legs(c, 0, 0);
  } else if (t < T.hit) {                                             // R: still at it as you speak, then sees it
    pv.position.copy(R_NB).add(v3(0, W.nbHip, 0)); pv.rotation.y = yawTo(R_NB, R_YOU);
    const g = Math.sin(t * 6.5);
    ar[0] = side(c, 0, 0.75, 3.0, 0.6); ar[1] = side(c, 1, 1.1 + 0.25 * g, 4.5 + 0.5 * g, 1.6);
    fc = t < T.draw ? talk(36) : 'shocked'; look = H(W.you);
    legs(c, 0, 0);
  } else {                                                            // thrown: a ballistic arc, a backward tumble, flailing; lands on her back
    const yaw = yawTo(R_NB, R_YOU), u = arc(t, T.hit, T.land);
    const H0 = R_NB.clone().add(v3(0, W.nbHip, 0)), H1 = LAND.clone().add(v3(0, W.nbLie, 0));
    if (t < T.land) {
      pv.position.copy(nbPath(t));
      pv.rotation.y = yaw + 0.5 * Math.sin(u * Math.PI); pv.rotation.x = -(Math.PI / 2 + Math.PI * 2) * (1 - (1 - u) ** 1.6); pv.rotation.z = 0.7 * Math.sin(u * Math.PI * 1.5);
      for (const s of [0, 1]) { c.arms[s].rotation.set(0, 0, 0); }
      W.nbFlail = true;
      fc = 'terrified';
    } else {
      const b = t - T.land, bu = arc(t, T.land, T.bounce);
      pv.position.copy(H1); pv.position.y += 1.3 * Math.sin(Math.PI * bu) * (bu < 1 ? 1 : 0);
      pv.rotation.y = yaw; pv.rotation.x = -Math.PI / 2 - 0.22 * Math.sin(Math.PI * bu) * (bu < 1 ? 1 : 0);
      W.nbLand = b;
      fc = 'dizzy';
    }
    legs(c, 0, 0);
  }
  pv.updateMatrixWorld(true);
  if (W.nbFlail) {
    for (const s of [0, 1]) { const sg = c.sx[s]; c.arms[s].rotation.set(Math.sin(t * 17 + s * 2) * 1.6 - 0.8, 0, sg * (1.2 + 0.6 * Math.sin(t * 13 + s))); c.elbow[s].rotation.x = -0.6 - 0.5 * Math.sin(t * 19 + s); }
    for (const s of [0, 1]) { c.legs[s].rotation.x = Math.sin(t * 15 + s * 3) * 0.9; c.knee[s].rotation.x = 0.4 + 0.5 * Math.sin(t * 12 + s); }
    W.nbFlail = false;
  } else if (W.nbLand != null) {
    const b = W.nbLand, tw = b > 0.6 ? 0.25 * Math.max(0, Math.sin((b - 0.6) * 9)) * (b < 1.1 ? 1 : 0) : 0;
    for (const s of [0, 1]) { c.arms[s].rotation.set(-0.1, 0, c.sx[s] * 1.35); c.elbow[s].rotation.x = -0.25; }
    c.legs[0].rotation.x = -0.1 - tw; c.legs[1].rotation.x = 0.05; c.knee[0].rotation.x = tw * 1.4;
    W.nbLand = null;
  } else for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole0[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.55, { closed: fc === 'dizzy' });
}

// ---- the kids ----
function poseKid(c, k, t) {
  rs(c); c.root.visible = false;
  if (t < T.nag[0] + 2.0 || t >= T.line) return;
  c.root.visible = true;
  let fc = 'happy', ar = [null, null], walk = 0, ph = 0;
  if (t < T.invented[0]) {
    const tf = k.fall;
    if (t < tf) {                                                     // walking along the edge (no railings yet)
      const x = k.x0 + k.dir * 3.2 * (t - (T.nag[0] + 2.0)); c.root.position.set(x, DECK, k.z); c.root.rotation.y = k.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      walk = 0.55; ph = t * 10; fc = 'happy';
    } else {
      const x = k.x0 + k.dir * 3.2 * (tf - (T.nag[0] + 2.0)), a = t - tf;
      const yFall = DECK + 2.5 * a - 0.5 * 34 * a * a, yBob = WY - 2.05 + 0.22 * Math.sin((t - tf) * 7 + k.side);
      const inW = yFall < yBob;
      c.root.position.set(x + k.dir * 0.8 * Math.min(a, 0.5), Math.max(yFall, yBob), k.z + k.side * Math.min(4.2, 7.5 * a));
      c.root.rotation.y = k.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      c.root.rotation.z = inW ? 0 : k.side * k.dir * -lerp(0, 1.2, clamp(a / 0.4));
      for (const s of [0, 1]) ar[s] = side(c, s, 0.9 + 0.3 * Math.sin(t * 16 + s * 2), 4.9 + 0.5 * Math.sin(t * 14 + s * 3), 0.4);
      legs(c, t * 14, 0.5); fc = 'scream';
      k.splash = tf + Math.sqrt((DECK - (WY - 2.05)) * 2 / 34);
    }
  } else {                                                            // Q: back on the bridge (behind the railings), dry
    const x = k.qx + k.dir * 1.6 * (t - T.invented[0]); c.root.position.set(x, DECK, k.z * 0.45); c.root.rotation.y = k.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    walk = 0.5; ph = t * 9; fc = 'happy';
  }
  if (walk) legs(c, ph, walk);
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  face(c, fc, t, 0.8 + k.side);
}

// ---- the set at t ----
function setAt(t, tq) {
  const sp = W.span, L = sp.userData.L;
  sp.rotation.x = swayA(t); sp.updateMatrixWorld(true);
  // logs: log 1 slides across, log 2 after; both sag
  sp.logs[0].position.x = log1X(t); sp.logs[1].position.x = log2X(t); sp.logs[1].visible = t >= T.push2[0] - 0.13;
  const sa = sagAmt(t);
  if (sa !== W.lastSag) { for (const l of sp.logs) logSag(l, (x) => sagAt(x + l.position.x, t)); W.lastSag = sa; }
  // planks: drop on one by one from the near bank out
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  sp.plankX.forEach((x, i) => {
    const t0 = T.planks[0] + (i / NPLANK) * (T.planks[1] - T.planks[0]), a = t - t0;
    if (tq < t0 - 0.12) { M.makeScale(0, 0, 0); sp.planks.setMatrixAt(i, M); return; }
    const drop = a < 0.12 ? 3.2 * (1 - clamp(a / 0.12)) ** 2 : 0, bob = a > 0.12 && a < 0.4 ? 0.12 * Math.sin((a - 0.12) / 0.28 * Math.PI) * Math.exp(-(a - 0.12) * 6) : 0;
    const slope = (sagAt(x + 0.3, t) - sagAt(x - 0.3, t)) / 0.6;
    e.set(0, 0, Math.atan(slope) + (R1(i) - 0.5) * 0.02); q.setFromEuler(e);
    M.compose(v3(x, DECK - 0.15 + sagAt(x, t) + drop - bob, (R1(i + 3) - 0.5) * 0.12), q, v3(1, 1, 1)); sp.planks.setMatrixAt(i, M);
  });
  sp.planks.instanceMatrix.needsUpdate = true;
  // posts: dropped into the riverbed one by one; their tops follow the sag until the beams lift the logs
  sp.posts.forEach((p, i) => {
    const t0 = T.posts + i * 0.14, a = t - t0, h = -BED + 0.2;
    p.visible = tq >= t0 - 0.3;
    p.position.y = BED - 0.2 + (a < 0 ? 24 + -a * 60 : a < 0.2 ? 24 * (1 - a / 0.2) ** 2 : 0);
    p.scale.y = (h + sagAt(p.userData.x, t)) / h;
  });
  sp.beams.forEach((b, i) => {
    const t0 = T.beams[0] + i * 0.25, u = easeOut(arc(t, t0, t0 + 0.3)); b.visible = tq >= t0 - 0.02;
    b.position.z = lerp(14, 0, u); b.position.y = -0.35 + sagAt(b.position.x, t);
  });
  sp.braces.forEach((b, i) => { const t0 = T.braces[0] + i * 0.17; b.visible = tq >= t0; b.scale.setScalar(Math.max(1e-3, pop(t - t0, 0.12, 1.1))); });
  { const u = t - T.rails[0]; sp.rails.visible = tq >= T.rails[0]; sp.rails.scale.y = Math.max(1e-3, u < 0.5 ? easeOut(u / 0.5) * 1.06 : 1 + 0.06 * Math.exp(-(u - 0.5) * 10) * Math.cos((u - 0.5) * 26)); }
  void L;
  // the car: overhead while you carry it; later parked on the far bank
  { const cr = W.car; cr.visible = true;
    if (W.carOn) { const c = W.you; c.root.updateMatrixWorld(true); cr.position.copy(c.root.localToWorld(v3(0, W.CARY - 0.55, 0))); cr.quaternion.copy(c.root.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI / 2));
      const tip = swayA(t) * 1.4; cr.rotateX(tip); }
    else if (t >= T.nag[0]) { cr.position.set(32, 0, -9); cr.rotation.set(0, 0.5, 0); }
    else cr.visible = false; }
  W.wd.flow(t);
}

// ---- effects (pure in t) ----
function fx(t, tq) {
  const sl = [], dr = [], sp = [], dirt = [];
  const emit = (t0, t1, rate, fn, list = sl) => { const a = Math.max(t0, t - 4.0), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) list.push(s); } };
  // the push: dust off the log's back end on the grass
  emit(T.push[0], T.push[1], 14, (t0, k) => ({ t0, pos: v3(log1X(t0) - LOG_L / 2 + 1, 0.4, -LOG_Z + (R1(k) - 0.5) * 2), vel: v3(-1 - R1(k + 1), 1.2, (R1(k + 2) - 0.5) * 2), size: 1.2, grow: 2, dur: 0.9, color: '#cdbb98', alpha: 0.4 }));
  emit(T.push2[0], T.push2[1], 14, (t0, k) => ({ t0, pos: v3(log2X(t0) - LOG_L / 2 + 1, 0.4, LOG_Z + (R1(k) - 0.5) * 2), vel: v3(-1 - R1(k + 1), 1.2, (R1(k + 2) - 0.5) * 2), size: 1.2, grow: 2, dur: 0.9, color: '#cdbb98', alpha: 0.4 }));
  // splashes: your fall, the posts, the kids
  const fallSplash = T.fall[0] + 0.42;
  sp.push({ t0: fallSplash, at: v3(-2.8, WY, -LOG_Z + 2.3), n: 70, speed: 6, up: 15, size: 1.3, ring: 1.4 });
  W.span.posts.forEach((p, i) => sp.push({ t0: T.posts + i * 0.14 + 0.16, at: v3(p.userData.x, WY, p.userData.z), n: 30, speed: 4, up: 10, size: 0.9, ring: 0.8 }));
  for (const k of [KIDA, KIDB]) if (k.splash) sp.push({ t0: k.splash, at: v3(k.x0 + k.dir * 3.2 * (k.fall - (T.nag[0] + 2.0)), WY, k.z + k.side * 3.8), n: 45, speed: 5, up: 12, size: 1.0, ring: 1.1 });
  // you, soaked: drips off you on the bank
  emit(T.genius[0] - 0.12, T.push2[0] - 0.13, 30, (t0, k) => ({ t0, pos: v3(-22 + (R1(k) - 0.5) * 1.6, 1.0 + R1(k + 1) * 3.4, 5.5 + (R1(k + 2) - 0.5) * 1.0), vel: v3(0, -1, 0), dur: 0.5 }), dr);
  // the posts and the beams: a little spray; the braces: sawdust
  W.span.braces.forEach((b, i) => { const t0 = T.braces[0] + i * 0.17; for (let j = 0; j < 4; j++) sl.push({ t0, pos: b.position.clone().add(v3((R1(i * 7 + j) - 0.5) * 1.5, (R1(j + i) - 0.5) * 2, (R1(j + 9) - 0.5) * 3)), vel: v3(0, 0.8, 0), size: 0.9, grow: 2, dur: 0.7, color: '#e6cfa6', alpha: 0.45 }); });
  // the railings rise: a puff along each side
  for (let j = 0; j < 14; j++) sl.push({ t0: T.rails[0] + 0.05, pos: v3(-18 + j * 2.8, DECK + 0.4, (j % 2 ? 1 : -1) * 3.0), vel: v3(0, 1.0, (j % 2 ? 1 : -1) * 1.5), size: 1.0, grow: 2.2, dur: 0.8, color: '#e9d8b8', alpha: 0.4 });
  // ---- the bazooka ----
  if (t > T.fire - 0.05) {
    const m0 = W.muzzleAt, r0 = W.rearAt, dir = W.hitPt.clone().sub(m0).normalize();
    // the backblast: a hot burst and a white cone out of the back; muzzle smoke
    for (let j = 0; j < 16; j++) sl.push({ t0: T.fire, pos: r0.clone().addScaledVector(dir, -0.3), vel: dir.clone().multiplyScalar(-(8 + R1(j) * 10)).add(v3((R1(j + 1) - 0.5) * 5, 1 + R1(j + 2) * 3, (R1(j + 3) - 0.5) * 5)), rise: 0.8, size: 1.6 + R1(j + 4) * 1.4, grow: 2.6, dur: 1.8, color: j < 4 ? '#ffd9a8' : '#ecebe8', alpha: 0.6 });
    for (let j = 0; j < 8; j++) sl.push({ t0: T.fire, pos: m0.clone(), vel: dir.clone().multiplyScalar(3 + R1(j + 20) * 3).add(v3((R1(j + 21) - 0.5) * 2, 0.8, (R1(j + 22) - 0.5) * 2)), rise: 0.5, size: 1.0, grow: 2.4, dur: 1.4, color: '#dcdad6', alpha: 0.5 });
    // the rocket's smoke trail: puffs laid along its path as it passes
    emit(T.fire, T.hit, 140, (t0, k) => { const p = rocketAt(t0); return { t0, pos: p.clone().addScaledVector(dir, -0.6), vel: v3((R1(k) - 0.5) * 1.2, 0.5 + R1(k + 1) * 0.6, (R1(k + 2) - 0.5) * 1.2), rise: 0.3, size: 0.7 + R1(k + 3) * 0.4, grow: 3.2, dur: 1.8 + R1(k + 4), color: '#e8e6e2', alpha: 0.55 }; });
    // smoke curling from the muzzle afterwards
    emit(T.hit + 0.6, T.end, 6, (t0, k) => { const z = W.zook3; z.updateMatrixWorld(true); return { t0, pos: z.localToWorld(z.muzzle.clone()), vel: v3((R1(k) - 0.5) * 0.4, 1.4, (R1(k + 1) - 0.5) * 0.4), rise: 0.6, size: 0.45, grow: 3, dur: 1.6, color: '#cfcfcf', alpha: 0.35 }; });
  }
  if (t > T.hit - 0.05) {
    const h = W.hitPt, g0 = v3(h.x, 0.3, h.z);
    // the blast: a dark billow rising out of the fireball, a dust skirt racing out along the ground
    for (let j = 0; j < 26; j++) { const a = R1(j) * 6.28, r = R1(j + 1) * 2.5; sl.push({ t0: T.hit + 0.08 + R1(j + 2) * 0.25, pos: g0.clone().add(v3(Math.cos(a) * r, 1.5 + R1(j + 3) * 3, Math.sin(a) * r)), vel: v3(Math.cos(a) * 3, 5 + R1(j + 4) * 5, Math.sin(a) * 3), rise: 2.2, size: 4 + R1(j + 5) * 3, grow: 2.2, dur: 3.6, color: R1(j + 6) < 0.5 ? '#3a3633' : '#5d5650', alpha: 0.75 }); }
    for (let j = 0; j < 28; j++) { const a = j / 28 * Math.PI * 2; sl.push({ t0: T.hit + 0.02, pos: g0.clone().add(v3(Math.cos(a) * 1.5, 0.5, Math.sin(a) * 1.5)), vel: v3(Math.cos(a) * 16, 1.2, Math.sin(a) * 16), size: 2.6, grow: 2.4, dur: 1.6, color: '#bfa77f', alpha: 0.6 }); }
    // debris: dirt clods and grass sods thrown up
    dirt.push({ t0: T.hit, at: g0.clone(), n: 90, speed: 12, up: 22, size: 2.2, ring: false });
    dirt.push({ t0: T.hit + 0.03, at: g0.clone(), n: 50, speed: 7, up: 28, size: 3.0, ring: false });
    // smoke hangs over the scorch after
    emit(T.hit + 0.8, T.end, 5, (t0, k) => ({ t0, pos: g0.clone().add(v3((R1(k) - 0.5) * 3, 0.6, (R1(k + 1) - 0.5) * 3)), vel: v3(0.4, 1.6, 0.2), rise: 1.0, size: 2.2, grow: 2.6, dur: 3, color: '#575450', alpha: 0.35 }));
  }
  // her landing: a dust puff and a few clods
  if (t > T.land - 0.05) {
    for (let j = 0; j < 18; j++) { const a = j / 18 * Math.PI * 2; sl.push({ t0: T.land, pos: LAND.clone().add(v3(Math.cos(a) * 2, 0.4, Math.sin(a) * 2)), vel: v3(Math.cos(a) * 5, 1.4, Math.sin(a) * 5), size: 1.8, grow: 2.2, dur: 1.2, color: '#c9b693', alpha: 0.55 }); }
    dirt.push({ t0: T.land, at: LAND.clone().add(v3(0, 0.2, 0)), n: 14, speed: 3, up: 6, size: 1.2, ring: false });
  }
  W.smoke.set(t, sl); W.drips.set(t, dr); W.splash.set(t, sp); W.dirt.set(t, dirt, 40);
  void tq;
}

// the rocket's position at t (fire -> hit, a slight corkscrew)
function rocketAt(t) {
  const u = clamp((t - T.fire) / (T.hit - T.fire)), p = lp3(W.muzzleAt, W.hitPt, u);
  const w = Math.sin(u * Math.PI) * 0.18; p.x += w * Math.cos(t * 60); p.y += w * Math.sin(t * 60);
  return p;
}

// ---- the VFX layer: muzzle flash, rocket + its flame, fireball, scorch, shock ring ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, W.hitPt, cam); }
  const sw = (t0, d, s, at) => { const p = K.remap(t, t0, t0 + d); if (p > 0 && p < 1) { im.uShockwaveProgress.value = p; im.uShockwaveStrength.value = s * (1 - p); K.setImpactTargetWorldPos(W.impact, at, cam); } };
  sw(T.hit, 0.6, 0.04, W.hitPt); sw(T.land, 0.35, 0.02, LAND.clone().add(v3(0, 1, 0)));
  im.uChroma.value = 0;
  if (t > T.hit && t < T.hit + 1.4) im.uHeatHaze.value = 0.35 * (1 - (t - T.hit) / 1.4);
  // the muzzle flash: a hot core, star glints, a short flame cone, a light (0.07 s)
  const fa = tq - T.fire, on = fa >= 0 && fa < 0.07;
  W.muzF.set(t, on ? 1 - fa / 0.07 : 0, W.muzzleAt, 1.6); W.muzF.quaternion.setFromUnitVectors(v3(0, 1, 0), W.hitPt.clone().sub(W.muzzleAt).normalize());
  W.backF.set(t + 2, on ? 1 - fa / 0.07 : 0, W.rearAt, 0.9); W.backF.quaternion.setFromUnitVectors(v3(0, 1, 0), W.muzzleAt.clone().sub(W.hitPt).normalize());
  W.muzL.intensity = on ? 260 * (1 - fa / 0.07) : 0; W.muzL.position.copy(W.muzzleAt);
  W.glints.forEach((g, i) => { g.visible = on; if (on) { g.position.copy(i ? W.rearAt : W.muzzleAt); g.scale.setScalar((i ? 1.6 : 3.8) * (1 - fa / 0.07 * 0.5)); g.material.rotation = i * 0.7; } });
  // the rocket in flight
  const fl = t >= T.fire && tq < T.hit;
  W.rocket.visible = fl; W.rocketF.set(t, fl ? 1 : 0, rocketAt(t), 1.1);
  if (fl) { const p = rocketAt(t), d = W.hitPt.clone().sub(W.muzzleAt).normalize(); W.rocket.position.copy(p); W.rocket.lookAt(p.clone().add(d)); W.rocketF.position.copy(p).addScaledVector(d, -0.9); W.rocketF.quaternion.setFromUnitVectors(v3(0, 1, 0), d.clone().negate()); }
  // the fireball + its light; the scorch; the expanding dust ring
  { const a0 = t - T.hit, g0 = v3(W.hitPt.x, 0.8, W.hitPt.z);
    W.boomL.intensity = a0 >= 0 ? 700 * (1 - smooth(0, 1.1, a0)) * (0.85 + 0.2 * noise1(t * 30)) : 0; W.boomL.position.copy(g0).add(v3(0, 3, 0));
    W.fireS.forEach((sp, i) => {
      const age = a0 - R1(i) * 0.12, life = 0.55 + R1(i + 40) * 0.45; sp.visible = age >= 0 && age < life && tq >= T.hit; if (!sp.visible) return;
      const u = age / life, th = R1(i + 1) * 6.283, el = 0.15 + R1(i + 2) * 1.2, r = (1.5 + R1(i + 3) * 4.5) * (1 - Math.exp(-age * 6));
      sp.position.set(g0.x + Math.cos(th) * Math.cos(el) * r, g0.y + 1.2 + Math.sin(el) * r * 1.1 + age * 3.5, g0.z + Math.sin(th) * Math.cos(el) * r);
      sp.scale.setScalar((2.2 + R1(i + 4) * 2.8) * (0.5 + 1.5 * easeOut(clamp(u * 1.6))));
      const c = sp.material.color; if (u < 0.25) c.setRGB(3.2, 2.7, 1.9).lerp(new THREE.Color(2.6, 1.2, 0.3), u / 0.25); else c.setRGB(2.6, 1.2, 0.3).lerp(new THREE.Color(0.45, 0.1, 0.03), (u - 0.25) / 0.75);
      sp.material.opacity = (1 - u) ** 1.4 * 0.9; sp.material.rotation = R1(i + 5) * 6 + age * (R1(i + 6) - 0.5) * 3;
    }); }
  { const a = t - T.hit; W.scorch.visible = tq >= T.hit; W.scorch.material.opacity = 0.85 * smooth(0, 0.3, a); W.scorch.scale.setScalar(lerp(0.4, 1, easeOut(clamp(a / 0.3)))); }
  { const v = W.ring, a = t - T.hit; v.visible = a > 0 && a < 1.1; if (v.visible) { const u = v.material.uniforms; u.uTime.value = t; u.uOpacity.value = 1 - smooth(0.3, 1.1, a); u.uDissolve.value = smooth(0.4, 1.1, a); v.scale.setScalar(0.3 + 1.6 * easeOut(clamp(a / 0.7))); v.position.set(W.hitPt.x, 0.2, W.hitPt.z); } }
  // the anime layer: focus lines on the shot and the hit, a speed streak as she flies
  const afx = { focus: 0, streak: 0, impact: 0 };
  if (t > T.fire && t < T.fire + 0.3) Object.assign(afx, { focus: 0.55 * (1 - (t - T.fire) / 0.3), color: 'rgba(255,255,255,0.45)', cx: 0.5, cy: 0.42, inner: 0.62 });
  if (t > T.hit && t < T.hit + 0.5) Object.assign(afx, { focus: 0.8 * (1 - (t - T.hit) / 0.5), color: 'rgba(255,235,200,0.5)', cx: 0.5, cy: 0.45, inner: 0.55 });
  if (t > T.hit + 0.35 && t < T.hit + 1.1) Object.assign(afx, { streak: 0.5 * (1 - smooth(T.hit + 0.8, T.hit + 1.1, t)), angle: Math.PI / 2 - 0.5, streakColor: 'rgba(255,255,255,0.35)' });
  W.afx.set(t, afx);
  // pollen motes drifting in the sun
  W.motes.material.uniforms.uT.value = t;
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const yx = (t) => (t < T.hop[0] ? log1X(t) - LOG_L / 2 - 1.15 : clamp(lerp(-19.3, -3, arc(t, T.walk[0], T.walk[1])), -22, -3));
  add('open', 0, (u, t) => { const x = yx(t); return { pos: v3(x - 7, 6.5, 12), look: v3(x + 4, 1.5, -1), fov: 62 }; });
  add('works', 2.96, (u, t) => { const x = yx(t); return { pos: v3(x + 7.5, 5.2, 9.5), look: v3(x + 0.5, 3.8, -LOG_Z), fov: 58 }; });
  add('fall', 4.4, (u) => ({ pos: v3(4.0 - u * 1.0, 4.2, 12.5), look: v3(-3.5, 2.6, -0.5), fov: 62 }));
  add('genius', 6.88, (u) => ({ pos: v3(-16.6 + u * 0.3, 4.9, 12.0), look: v3(-22, 4.0, 5.5), fov: 56 }));
  add('log2', 8.02, (u) => ({ pos: v3(-31 + u * 1.5, 17, 23 - u * 1), look: v3(-8, 0, 0), fov: 56 }));
  add('planks', 9.3, (u) => ({ pos: v3(-29.5 + u * 0.8, 8.4, 7.5 - u * 0.4), look: v3(-11, 1.5, -1), fov: 58 }));
  add('clever', T.clever[0], (u) => ({ pos: v3(-28.0 + u * 0.4, 8.0, 6.8), look: v3(-13, 2.2, -1), fov: 56 }));
  add('car', T.carry[0], (u, t) => { const x = carryX(t); return { pos: v3(x + 3, 3.0, 36), look: v3(x + 0.5, 6.4, 0), fov: 58 }; });
  add('posts', 15.74, (u) => ({ pos: v3(12 - u * 1.5, 1.2, 30 - u * 1.5), look: v3(-1, 1.5, 0), fov: 62 }));
  add('holds', T.holds, (u) => ({ pos: v3(3 - u * 0.4, 3.4, 27), look: v3(-2, 6.2, 0), fov: 58 }));
  add('sway', 20.42, (u) => ({ pos: v3(21 - u * 1.2, 3.3, 10), look: v3(-2, 4.6, 0), fov: 62 }));
  add('braces', 24.14, (u) => ({ pos: v3(16 - u * 1.2, 0.2, 22), look: v3(-3, 1.2, 0), fov: 62 }));
  add('better', T.better[0], (u) => ({ pos: v3(14.5, 0.3, 20.5), look: v3(-3, 1.2, 0), fov: 62 }));
  add('nag', T.nag[0], (u) => ({ pos: v3(-14.6 - u * 0.4, 4.8, 13.6 - u * 0.4), look: v3(-24.2, 3.7, 3.9), fov: 60 }));
  add('kids', 30.08, (u) => ({ pos: v3(-29 + u, 14, 22), look: v3(-2, 0.5, 0), fov: 56 }));
  add('rails', T.rails[0] - 0.33, (u) => ({ pos: v3(15 - u * 1.5, 10, 26), look: v3(-2, 2, 0), fov: 56 }));
  add('invented', T.invented[0], (u) => ({ pos: v3(4.5 + u * 1.5, 4.8 + u * 0.8, 12.5 + u * 3), look: v3(-1, 5.6, 0), fov: 60 }));
  // R1: over your shoulder at her: the line, the draw, the shot, the hit
  add('aim', T.line, (u, t) => { const d = R_NB.clone().sub(R_YOU).normalize(), pr = v3(d.z, 0, -d.x); const pos = R_YOU.clone().addScaledVector(d, -10.5).addScaledVector(pr, -4.2).add(v3(0, 6.8, 0)); const lk = R_YOU.clone().lerp(R_NB, 0.5).add(v3(0, 3.4, 0)); return { pos, look: lk, fov: 52 }; });
  // R2: wide, from the side: up she goes, tumbling, and down
  add('fly', 38.05, (u, t) => { const p = nbPath(t); return { pos: v3(-30 - u * 10, 6.5, 50 - u * 2), look: v3(p.x, Math.max(2.5, p.y * 0.85), p.z), fov: 58 }; });
  // R3: you, lowering the bazooka, smoke from the tube
  add('smug', 40.6, (u) => { const d = R_NB.clone().sub(R_YOU).normalize(); const pr = v3(d.z, 0, -d.x); return { pos: R_YOU.clone().addScaledVector(d, 4 - u * 0.6).addScaledVector(pr, 7 - u * 1.2).add(v3(0, 4.6, 0)), look: R_YOU.clone().add(v3(0, 4.0, 0)), fov: 56 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.clever[0] && t < T.carry[0]) return cm.set({ mono: smooth(T.clever[0], T.clever[0] + 0.08, t), contrast: 1.25, only: [W.span.planks], keepSat: 1.35 });
  if (t >= T.better[0] && t < T.nag[0]) return cm.set({ mono: smooth(T.better[0], T.better[0] + 0.08, t), contrast: 1.25, only: W.span.braces, keepSat: 1.35 });
  return cm.set({ mono: 0 });
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.cam.position.copy(sh.pos);
  W.span.updateMatrixWorld(true);
  poseYou(t, tq); if (W.onBridge) bridgeFrame(); W.yG.updateMatrixWorld(true);
  setAt(t, tq);
  poseYou(t, tq); if (W.onBridge) bridgeFrame(); W.yG.updateMatrixWorld(true);
  setZook(t);
  poseNb(t); poseKid(W.kidA, KIDA, t); poseKid(W.kidB, KIDB, t);
  setAt(t, tq);   // the car follows the final pose
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  fx(t, tq);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const flash = tq >= T.hit && tq < T.hit + 0.1 ? 0.35 * (1 - (t - T.hit) / 0.1) : tq >= T.fire && tq < T.fire + 0.05 ? 0.12 : 0;
  applyEnv(ctx, ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam);
  colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.fall[0] + 0.42, 0.25, 0.3), sk(T.sag[0] + 0.2, 0.3, 0.35), sk(T.fire, 0.25, 0.5), sk(T.hit, 0.8, 1.6), sk(T.land, 0.3, 0.6), t > T.tip[0] && t < T.tip[1] ? 0.15 : 0);
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; Lk.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: Lk }; }
  const wide = ['log2', 'kids', 'rails', 'fly', 'open', 'car'].includes(sh.name);
  frame(ctx, t, sh, { steady: false, shake: 0, flash, flashColor: '#fff4e0', shadowSpan: wide ? 60 : 30, capT: t, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep799', { look: 'pro', avatars: [YOU, NB, KID1, KID2] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.1; camera.updateProjectionMatrix();
  W.cam = new THREE.Object3D();
  // the reference's captions: sentence case, white, a thin black outline, a little below the middle
  Object.assign(ctx.cap.style, { fontSize: '74px', top: '1130px', webkitTextStroke: '9px #000', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.45)', letterSpacing: '-0.5px', fontWeight: '900' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'laugh', 'nervous', 'sad', 'angry', 'scream', 'dizzy', 'terrified', 'blink']);
  await loadSet799();
  W.wd = world(scene);
  W.span = span(); scene.add(W.span);
  W.car = car(); scene.add(W.car);
  W.yG = new THREE.Group(); W.yG.matrixAutoUpdate = false; scene.add(W.yG);
  // the cast
  U.skinGlow = 0.12;
  const mk = (av, skin, q, parent) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; parent.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c); return c; };
  W.you = mk(YOU, '#f0c49a', QS, W.yG);
  W.nbP = new THREE.Group(); scene.add(W.nbP);
  W.nb = mk(NB, '#8a5a3c', QN, W.nbP);
  W.kidA = mk(KID1, '#f2c8a0', QK, scene); W.kidB = mk(KID2, '#e8b88e', QK, scene);
  U.skinGlow = 0.1;
  for (const ch of [W.you, W.nb, W.kidA, W.kidB]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  { const c = W.you; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const sh = c.arms[0].getWorldPosition(v3()); W.CARY = sh.y + (c.J.ua + c.J.fa) * c.q * 0.96;
    const hd = new THREE.Box3().setFromObject(c.root); W.youTop = hd.max.y;
    W.rs = c.sx[0] < 0 ? 0 : 1; }   // the right arm (x < 0 in its own frame faces... picked as the shoulder side the bazooka sits on)
  // the neighbour: her hip height (the pivot) and how high her hips sit when she lies on her back
  { const c = W.nb; rs(c); W.nbHip = c.hipY * c.q; c.root.position.set(0, -W.nbHip, 0); W.nbP.position.set(0, 0, 0); W.nbP.rotation.set(-Math.PI / 2, 0, 0); W.nbP.updateMatrixWorld(true);
    const b = new THREE.Box3(); c.torso.children.forEach((o) => { if (o.isMesh) b.expandByObject(o); }); if (b.isEmpty()) b.setFromObject(c.torso); W.nbLie = -b.min.y + 0.03; W.nbP.rotation.set(0, 0, 0); }
  // the bazooka, the rocket, the aim
  W.zook3 = bazooka(); scene.add(W.zook3); W.zook3.visible = false;
  W.aimYaw = yawTo(R_YOU, R_NB);
  W.hitPt = R_NB.clone().add(v3(0, 3.0, 0)).addScaledVector(R_NB.clone().sub(R_YOU).normalize(), -0.6);
  { // the muzzle / rear points at the moment of the shot (pure: from your pose at T.fire)
    W.cam.position.set(0, 5, 0); poseYou(T.fire, T.fire); W.yG.updateMatrixWorld(true); setZook(T.fire); W.zook3.updateMatrixWorld(true);
    W.muzzleAt = W.zook3.localToWorld(W.zook3.muzzle.clone()); W.rearAt = W.zook3.localToWorld(W.zook3.rear.clone()); }
  W.rocket = rocketMesh(); scene.add(W.rocket); W.rocket.visible = false;
  // effects
  const tex = K.createVfxTextureAtlas(false); W.tex = tex;
  W.muzF = flames(scene, { seed: 11 }); W.backF = flames(scene, { seed: 12 }); W.rocketF = flames(scene, { seed: 13 });
  W.muzL = new THREE.PointLight('#ffb060', 0, 40, 1.6); scene.add(W.muzL);
  W.glints = [0, 1].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.starGlint, color: new THREE.Color(3.0, 2.4, 1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; scene.add(s); return s; });
  W.fireS = Array.from({ length: 56 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.smokePuff, color: new THREE.Color(3, 2, 1), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; s.userData.noAO = true; scene.add(s); return s; });
  W.boomL = new THREE.PointLight('#ffa050', 0, 90, 1.6); scene.add(W.boomL);
  W.scorch = new THREE.Mesh(new THREE.CircleGeometry(4.2, 40), new THREE.MeshBasicMaterial({ map: (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(20,16,12,1)'); gr.addColorStop(0.55, 'rgba(40,30,22,0.85)'); gr.addColorStop(1, 'rgba(40,30,22,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(cv); })(), transparent: true, depthWrite: false, opacity: 0 }));
  W.scorch.rotation.x = -Math.PI / 2; W.scorch.position.set(W.hitPt.x, 0.06, W.hitPt.z); W.scorch.renderOrder = 1; W.scorch.visible = false; scene.add(W.scorch);
  W.ring = new THREE.Mesh(K.createPolarRingGeometry(1.5, 14, 128, 12, 0), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#5c4630', colorMid: '#d9b98a', colorInner: '#fff2d0', colorHot: '#ffffff', hdrBoost: 0.9 })); W.ring.renderOrder = 3; W.ring.userData.noAO = true; W.ring.visible = false; scene.add(W.ring);
  W.smoke = smoke(scene, 600);
  W.drips = drips(scene, 140);
  W.splash = splashes(scene, 500, 12);
  W.dirt = splashes(scene, 400, 1, { color: '#5e4630', emissive: '#000000', ei: 0, rough: 1, chunks: true });
  // pollen motes in the sun (a drifting box round the bridge; pure in t)
  { const n = 420, pos = new Float32Array(n * 3), r = (i) => R1(i); for (let i = 0; i < n; i++) { pos[i * 3] = -70 + r(i) * 110; pos[i * 3 + 1] = 0.5 + r(i + 7) * 14; pos[i * 3 + 2] = -20 + r(i + 13) * 50; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += uT * 0.6 + sin(uT * 0.4 + s) * 0.8; p.y += sin(uT * 0.7 + s * 1.3) * 0.5; p.z += cos(uT * 0.5 + s) * 0.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(120.0 / -mv.z, 1.0, 4.0); vA = 0.55 + 0.45 * sin(uT * 2.0 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.95, 0.8) * 1.3, a * 0.35 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); }
  // a cool rim from behind, a soft warm fill from the camera side
  { const rim = new THREE.DirectionalLight('#cfe0ff', 1.1); rim.position.set(-60, 45, -80); scene.add(rim, rim.target);
    const fill = new THREE.DirectionalLight('#ffe4c4', 0.25); fill.position.set(20, 10, 60); scene.add(fill, fill.target); }
  // the sky: the Ponlai noon plate on a band; the ponlook finish
  installPonlai(ctx, { fog: { density: 0.03, falloff: 0.02, base: 0 }, key: 0.2, strength: 0.4, minEx: 0.85, maxEx: 1.3, local: 0.22 }); W.pl = ctx.ponlai;
  try { const tx = await loadPlate('/web/assets/ponlai/heart_aft.jpg'); W.skyPlate = W.pl.plate(tx, { radius: 2600, arc: 140, elev0: 0, elev1: 62, horizonV: 0.64, yaw: Math.PI * 1.1 }); } catch { /* none */ }
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  // the shot, the blast and the flight are fast: a short shutter there (no see-through doubles)
  if (ctx.pro && ctx.pro.accumulate) {
    const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    ctx.pro.accumulate = (r, t) => { ctx.pro.shutter = (t > T.fire - 0.05 && t < T.bounce + 0.3) || (t > T.fall[0] && t < T.fall[1] + 0.3) || (t > T.kidsFall[0] && t < T.kidsFall[1] + 0.6) ? sh0 * 0.3 : sh0; return acc0(r, t); };
  }
  W.cm = installColorMono(ctx);
  for (const o of [W.span.planks, ...W.span.braces]) W.cm.keep(o);
  W.afx = installActionFX(ctx);
  window.__ep799 = { W, THREE, ctx, T };
  console.warn('ep799 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ CARY: +W.CARY.toFixed(2), youTop: +W.youTop.toFixed(2), nbHip: +W.nbHip.toFixed(2), nbLie: +W.nbLie.toFixed(2), muzzle: W.muzzleAt.toArray().map((x) => +x.toFixed(2)), hit: W.hitPt.toArray().map((x) => +x.toFixed(2)) }));
  void PLANK_W; void PLANK_L; void POST_X; void groundY; void easeInOut;
  return expose(ctx, renderAt, 37.9, T);
}
