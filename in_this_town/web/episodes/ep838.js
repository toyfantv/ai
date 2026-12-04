// OddTilt-style remake: "How a Shirt Became a Suit of Armor" (YouTube Short 8c0mgXiBZrA, Liam3d), 67.8 s on the reference's own
// audio, 9:16. A man runs into battle in a thick shirt; a sword cuts it like paper; twenty stitched layers puff it into a gambeson as
// thick as a mattress ("arming coat": a grey world, the coat in colour); an arrow punches through; 3000 rings swirl in and close
// into a mail shirt; a mace cracks his ribs (impact frame, the X-ray); he hammers a glowing sheet on an anvil into a breastplate;
// stiff tubes on his limbs (he can't bend, waddles), then jointed plates whose lames slide like a lobster's tail (the lobster);
// a sword pokes his open armpit; rondels clank on; a blow to the head (dizzy); the bascinet drops on, the pig-face visor snaps
// down, a blade slides off the snout (impact frame); a pig trots in ("pig-face helmet"); the sun fries an egg on his head; the
// enemy, not knowing him, shakes his hand; the blue surcoat drops over him and he paints a sun on it ("coat of arms"); the
// ridges in close-up, a sheet of paper that droops until it is folded; he runs, climbs a crate, jumps onto a horse; a sword, a
// shield, a squire scratching his back; a crane up over the armies.
// Set: engine/armor838.js (a code-built meadow and hills, Polyfork oaks / armies / banners / tents / horse / pig / anvil / sword /
// mace / shield / crate; the armour fitted to the avatar's parts). No Ponlai: a vivid clear daylight look (no plates, no ponlook).
// Anti-ghosting: render --samples 1 (no accumulation), every on/off keyed on the frame's own time tq, no crossfades, captions
// switch without a fade. ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { splashes } from '../engine/castle781.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX, weaponTrail } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadSet838, field, groundY, pf, pfAnim, makeSuit, segBox, MAT, mattress, arrow, hammer, hotSheet, lobster, egg, paper, xray, rings } from '../engine/armor838.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const YOU = 'farm_grayson', FOE = 'farm_kai', SQ = 'farm_hc_theo';
const ENV = { ...DAY, ...P({ top: '#2f7fe0', horizon: '#cfe6fa', haze: '#d6e8f4', sunColor: '#fff3df', hemiSky: '#d8ecff', hemiGround: '#7d9a5a' }),
  sunDir: v3(0.45, 0.72, 0.55), sunI: 3.0, sunDisc: 0, hemiI: 0.95, amb: 0.16, envI: 0.62, exposure: 1.05, bloom: 0, vig: 0, saturation: 1.2, contrast: 1.1,
  clarity: 0.3, bounce: 0.5, fogNear: 500, fogFar: 2600, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep825) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.hips.position.x = 0; c.hips.position.z = 0; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q);
  const d = p.clone().sub(n); const fx = d.dot(f), ux = d.dot(up), sx = d.dot(v3().crossVectors(up, f));
  c.neck.rotation.y = clamp(Math.atan2(sx, fx), -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(ux, Math.hypot(fx, sx)) * 0.7, -0.6, 0.6) * k; }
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
const bump = (t, a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);
const arm = (c, s, x, z, el = -0.15, y = 0) => { c.arms[s].rotation.set(x, y * c.sx[s], z * c.sx[s]); c.elbow[s].rotation.x = el; };
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * c.q, 0)); };
const place = (c, p, yaw) => { c.root.position.copy(p); c.root.position.y = groundY(p.x, p.z); c.root.rotation.y = yaw; };

// ---- the timeline (the reference's word times) ----
const T = {
  run: [0, 1.62], turn: [1.62, 2.1], foeIn: [2.44, 3.3], swing: [3.47, 3.86], cut: 3.85, foeOut: [5.0, 6.3],
  stitch: [5.6, 8.28], mattress: [8.4, 8.92], arming: [8.92, 10.12], arrowFly: [10.35, 11.08], arrowPull: [12.08, 12.55],
  ringsIn: [12.9, 13.6], swirl: [13.6, 15.35], close: [15.35, 16.3], chain: [16.64, 17.68], maceRun: [17.8, 19.0], wind: [19.05, 19.5], hit: 19.7,
  xray: [19.98, 21.95], crack: 20.2, smith: [21.96, 24.4], strikes: [22.44, 22.8, 23.16, 23.6, 23.88], slap: 24.45, plate: [24.92, 26.06],
  stiff: 26.1, tryArm: [26.55, 27.35], waddle: [27.35, 28.1], joints: 28.32, flex: [28.9, 30.2], elbow: [30.2, 31.2], lobster: [31.2, 32.12],
  pits: [32.12, 33.92], poke: 32.95, discs: [34.9, 35.75], deflect: 36.05, head: [36.75, 37.42], dizzy: [37.44, 38.24], helmDrop: [38.6, 39.36],
  visor: 39.9, snout: [40.4, 41.6], blow: [41.78, 41.98], slide: 41.95, pig: [42.76, 44.04], sun: [44.04, 46.36], eggHit: 44.62,
  nobody: [46.36, 48.24], shake: [47.55, 48.24], cloth: [48.62, 49.3], paint: [49.9, 51.15], arms: [51.44, 52.72], ridges: [52.72, 55.32],
  stiffen: [55.32, 56.32], paper: [56.32, 57.24], fold: 56.66, light: [57.24, 58.96], runH: [59.3, 60.32], climb: [60.32, 60.86], jump: [60.9, 61.52],
  sword: 62.36, shield: 62.8, squire: [63.25, 64.0], scratch: [64.0, 65.1], congr: 65.15, end: 67.78,
};
const IMPACT = [{ f: Math.round(T.hit * 60), mode: 1, n: 1 }, { f: Math.round(T.slide * 60), mode: 3, n: 1 }];
const HOME = v3(0, 0, 0), ANVIL = v3(3.6, 0, 1.0), CRATE = v3(6.6, 0, -1.6), HORSE = v3(12.6, 0, -2.4);

// ---- the hero ----
function poseYou(t, tq) {
  const c = W.you, L = W.suit; rs(c);
  let pos = HOME.clone(), yaw = 0, fc = 'neutral', closed = false, look = null, walk = null;
  const breathe = 0.03 * Math.sin(t * 2.1);
  c.torso.rotation.x = breathe;
  arm(c, 0, 0, 0.12); arm(c, 1, 0, 0.12);
  if (t < T.turn[1]) {                                                   // A: running into battle, then turning: "you have armor"
    if (t < T.run[1]) {
      const u = arc(t, T.run[0], T.run[1]); pos = lp3(v3(-1.5, 0, 16), v3(0, 0, 1.2), u); yaw = Math.PI; walk = [t * 13, 0.95];
      c.torso.rotation.x = 0.22; for (const s of [0, 1]) arm(c, s, Math.sin(t * 13 + s * Math.PI) * 1.0, 0.1, -1.3);
      arm(c, 1, -2.7 + 0.15 * Math.sin(t * 13), 0.2, -0.4);          // a fist raised
      fc = 'fury';
    } else {
      const u = easeInOut(arc(t, T.turn[0], T.turn[1])); pos = v3(0, 0, 1.2 - u * 1.2); yaw = Math.PI * (1 - u);
      for (const s of [0, 1]) arm(c, s, -0.3 * u, 0.55 * u, -1.6 * u);   // hands on hips
      fc = 'smug';
    }
  } else if (t < T.stitch[0]) {                                          // B: the sword cuts the shirt
    for (const s of [0, 1]) arm(c, s, -0.3, 0.55, -1.6);
    fc = t < T.foeIn[1] ? 'smug' : t < T.cut ? 'nervous' : t < T.cut + 0.5 ? 'shocked' : 'sad';
    look = t > T.foeIn[0] + 0.2 && t < T.cut + 0.3 ? H(W.foe) : null;
    if (t > T.cut - 0.05) { const k = smooth(T.cut, T.cut + 0.25, t); for (const s of [0, 1]) arm(c, s, lerp(-0.3, -0.5, k), lerp(0.55, 0.25, k), lerp(-1.6, -1.0, k)); c.torso.rotation.x = 0.25 * k + breathe; look = t > T.cut + 0.2 ? c.torso.localToWorld(v3(0, 0.6, 3)) : look; }
    if (t > T.cut) { const kb = bump(t, T.cut, T.cut + 0.35); c.torso.rotation.y = 0.2 * kb; pos.x -= 0.25 * kb; }
  } else if (t < T.arming[0]) {                                          // C: stitching layers: he puffs up
    const k = arc(t, T.stitch[0], T.stitch[1]);
    for (const s of [0, 1]) arm(c, s, -0.05, 0.12 + 0.5 * k, -0.2);
    fc = t < 6.4 ? 'surprised' : t < 8.0 ? 'happy' : 'grin';
    look = t > T.mattress[0] + 0.1 ? W.mat.position.clone().add(v3(0, 4, 0)) : null;
  } else if (t < T.arrowFly[0]) {                                        // D: "This is an arming coat": a flex
    const k = smooth(T.arming[0], T.arming[0] + 0.25, t);
    for (const s of [0, 1]) arm(c, s, -0.1 * k, lerp(0.6, 1.45, k), lerp(-0.2, -2.0, k), 0);
    fc = 'smug';
  } else if (t < T.ringsIn[0]) {                                         // E: the arrow; pulling it out
    for (const s of [0, 1]) arm(c, s, -0.05, 0.62, -0.2);
    const hitA = t - T.arrowFly[1];
    fc = t < 10.6 ? 'smug' : hitA < 0 ? 'scared' : hitA < 0.5 ? 'shocked' : 'pain';
    look = t < T.arrowFly[1] ? W.arrowFrom.clone() : c.torso.localToWorld(v3(0, 0, 3)).setY(1.5);
    if (hitA > 0) { const kb = bump(t, T.arrowFly[1], T.arrowFly[1] + 0.3); c.torso.rotation.x = -0.2 * kb + 0.15 * smooth(T.arrowFly[1] + 0.2, T.arrowFly[1] + 0.5, t); pos.z -= 0.3 * kb; }
    if (t > T.arrowPull[0] - 0.25) { c.root.position.copy(pos); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); const k = smooth(T.arrowPull[0] - 0.25, T.arrowPull[0], t); reach(c, 1, W.arrowGrip, v3(0.5, -1, 0.3), k); reach(c, 0, W.arrowGrip.clone().add(v3(0.25, -0.35, 0)), v3(-0.5, -1, 0.3), k * 0.8); }
  } else if (t < T.chain[0]) {                                           // F: rings swirl round him and close into mail
    const k = smooth(T.ringsIn[0], T.ringsIn[0] + 0.4, t);
    for (const s of [0, 1]) arm(c, s, -0.15 * k, 0.12 + 0.75 * k, -0.25);
    fc = t < 14.2 ? 'surprised' : t < 15.3 ? 'happy' : 'grin';
    look = v3(Math.sin(t * 2.2) * 6, 5.5, Math.cos(t * 2.2) * 6);
  } else if (t < T.maceRun[0]) {                                         // G: "This is chainmail": proud
    for (const s of [0, 1]) arm(c, s, -0.3, 0.55, -1.6);
    fc = 'smug'; c.torso.rotation.x = -0.08;
  } else if (t < T.smith[0]) {                                           // H: the mace to the ribs
    for (const s of [0, 1]) arm(c, s, -0.3, 0.55, -1.6);
    fc = t < 18.5 ? 'smug' : t < T.hit ? 'scared' : t < T.hit + 0.5 ? 'scream' : 'pain';
    look = t < T.hit + 0.3 ? H(W.foe) : null;
    if (t > T.hit) { const kb = Math.exp(-(t - T.hit) * 3) * Math.sin(Math.min(Math.PI / 2, (t - T.hit) * 12)); c.torso.rotation.z = -0.35 * kb; c.torso.rotation.x = 0.35 * kb; pos.x += 0.7 * kb;
      for (const s of [0, 1]) arm(c, s, -0.6, 0.2 + 0.3 * kb, -1.5); }   // hugging his side
  } else if (t < T.plate[0]) {                                           // I: hammering the sheet on the anvil, slapping it on
    yaw = Math.PI / 2 * 0.62; pos = v3(0.2, 0, 0.2);
    c.root.position.copy(pos); c.root.rotation.y = yaw; c.root.position.y = 0; c.root.updateMatrixWorld(true);
    const st = T.strikes.reduce((a, s0) => (t > s0 - 0.28 ? s0 : a), -9), a = t - st;   // the latest strike
    const lift = a < 0 ? 0 : a < 0.0 ? 0 : 1, raise = st < 0 ? 0 : (a < 0.02 ? 0 : a < 0.26 ? -easeInOut(clamp(a / 0.26)) : 0);
    void lift;
    if (t < T.slap - 0.3) {
      const down = t > st + 0.26 ? 0 : st > 0 ? 1 : 0;                   // raised then down on the strike (st is the strike time; the swing starts 0.28 s before)
      const sw = st > 0 ? (t < st ? smooth(st - 0.28, st - 0.08, t) : 1 - smooth(st, st + 0.04, t)) : 0;
      arm(c, 1, lerp(-0.9, -2.7, sw), 0.12, lerp(-0.4, -0.9, sw));
      arm(c, 0, -0.75, 0.05, -0.6); void raise; void down;
      fc = t < 22.3 ? 'focused' : 'focused'; look = W.sheetPos.clone();
      c.torso.rotation.x = 0.28;
    } else {                                                             // lifting the sheet, slapping it on his chest
      const k = smooth(T.slap - 0.3, T.slap, t), kb = bump(t, T.slap, T.slap + 0.25);
      for (const s of [0, 1]) arm(c, s, lerp(-0.9, -1.05, k), lerp(0.1, 0.05, k), lerp(-0.7, -1.6, k));
      c.torso.rotation.x = lerp(0.28, -0.1, k) - 0.12 * kb; fc = t < T.slap + 0.05 ? 'focused' : 'shocked';
      if (t > T.slap + 0.4) { for (const s of [0, 1]) arm(c, s, -0.3, 0.55, -1.6); fc = 'pain'; c.torso.rotation.x = 0; }
    }
    // turn back to the camera for "This is a breastplate"
    if (t > T.slap + 0.35) { const u = smooth(T.slap + 0.35, T.plate[0], t); yaw = lerp(Math.PI / 2 * 0.62, 0, u); pos = lp3(v3(0.2, 0, 0.2), HOME, u); }
  } else if (t < T.stiff) {                                              // J: "This is a breastplate"
    for (const s of [0, 1]) arm(c, s, -0.3, 0.55, -1.6);
    fc = 'smug'; c.torso.rotation.x = -0.06; L.plateGlow = 0;
  } else if (t < T.joints) {                                             // K: stiff limbs: can't bend; a waddle
    fc = 'nervous';
    if (t < T.tryArm[0]) { for (const s of [0, 1]) arm(c, s, 0, 0.12, 0); fc = 'surprised'; }
    else if (t < T.waddle[0]) { const k = Math.sin((t - T.tryArm[0]) * 18) * 0.5 + 0.5; for (const s of [0, 1]) arm(c, s, -0.6 - 0.25 * k, 0.15 + 0.05 * k, 0); c.torso.rotation.z = 0.05 * Math.sin(t * 40); fc = 'angry'; }
    else { const u = arc(t, T.waddle[0], T.waddle[1]), ph = t * 9; pos = v3(-0.6 + u * 1.2, 0, 0); c.torso.rotation.z = 0.22 * Math.sin(ph); c.root.position.y = 0.12 * Math.abs(Math.sin(ph)); c.legs[0].rotation.z = 0.12 * Math.max(0, Math.sin(ph)) * c.sx[0]; c.legs[1].rotation.z = 0.12 * Math.max(0, -Math.sin(ph)) * c.sx[1];
      for (const s of [0, 1]) arm(c, s, 0, 0.35, 0); fc = 'nervous'; }
  } else if (t < T.lobster[0]) {                                         // L: jointed plates: bending arms and knees
    const k = 0.5 - 0.5 * Math.cos((t - T.flex[0]) * Math.PI * 2 * 0.9), on = smooth(T.flex[0], T.flex[0] + 0.2, t);
    for (const s of [0, 1]) arm(c, s, -0.7 * on, 0.15, -2.1 * k * on);
    if (t > T.elbow[0]) { const ke = 0.5 - 0.5 * Math.cos((t - T.elbow[0]) * Math.PI * 2 * 0.95); arm(c, 0, -1.35, 0.35, -2.2 * ke); arm(c, 1, 0, 0.12, -0.2); }
    else { const kc = bump(t, 29.3, 30.15); legs(c, 0, 0, 0.32 * kc); }
    fc = t < T.flex[0] ? 'surprised' : 'happy';
    if (t > T.elbow[0]) { fc = 'grin'; look = c.elbow[0].getWorldPosition(v3()); }
  } else if (t < T.helmDrop[0]) {                                        // N-P: the armpits, the rondels, the head
    fc = 'smug';
    if (t < T.pits[1]) { const k = smooth(T.pits[0], T.pits[0] + 0.3, t); for (const s of [0, 1]) arm(c, s, -0.15 * k, lerp(0.12, 1.55, k), -0.2);
      if (t > T.poke) { fc = 'scream'; const kb = bump(t, T.poke, T.poke + 0.5); c.torso.rotation.z = 0.2 * kb; arm(c, 1, -0.2, 0.6, -1.7); } else fc = 'happy'; look = t > T.poke - 0.6 ? W.blade : null; }
    else if (t < T.head[0]) { for (const s of [0, 1]) arm(c, s, -0.1, 1.2, -0.2); fc = t < T.discs[0] ? 'nervous' : t < T.deflect ? 'surprised' : 'smug'; look = t > T.deflect - 0.5 ? W.blade : null; }
    else { for (const s of [0, 1]) arm(c, s, -0.2, 0.3, -0.3); fc = t < T.head[1] ? 'smug' : 'dizzy'; look = t < T.head[1] ? H(W.foe) : null;
      if (t > T.head[1]) { const a = t - T.head[1]; c.neck.rotation.z = 0.35 * Math.sin(a * 6); c.torso.rotation.z = 0.12 * Math.sin(a * 5 + 1); pos.x += 0.3 * Math.sin(a * 5); legs(c, 0, 0, 0.15 * Math.min(1, a * 3)); } }
  } else if (t < T.pig[0]) {                                             // Q: the helmet; the visor; the blow slides off
    for (const s of [0, 1]) arm(c, s, -0.3, 0.55, -1.6); fc = 'neutral';
    if (t < T.helmDrop[1]) { fc = 'dizzy'; c.neck.rotation.z = 0.25 * Math.sin((t - T.head[1]) * 6) * (1 - smooth(T.helmDrop[1] - 0.2, T.helmDrop[1], t)); }
    if (t > T.blow[0]) { const kb = bump(t, T.slide, T.slide + 0.35); c.neck.rotation.y = 0.35 * kb; c.torso.rotation.y = 0.1 * kb; }
  } else if (t < T.sun[0]) {                                             // R: "This is a pig-face helmet"
    for (const s of [0, 1]) arm(c, s, -0.3, 0.55, -1.6);
    c.neck.rotation.y = 0.35 * smooth(T.pig[0] + 0.5, T.pig[0] + 0.8, t);
  } else if (t < T.nobody[0]) {                                          // S: the sun; the egg fries on his head
    const k = smooth(T.eggHit + 0.3, T.eggHit + 0.8, t);
    arm(c, 0, -0.2, 0.25, -0.3); arm(c, 1, lerp(-0.2, -1.4, k) + 0.25 * Math.sin(t * 16) * k, lerp(0.25, 0.4, k), lerp(-0.3, -2.0, k));   // fanning his face
    c.torso.rotation.z = 0.06 * Math.sin(t * 3); legs(c, 0, 0, 0.08 * k);
    if (t > T.eggHit) { const kb = bump(t, T.eggHit, T.eggHit + 0.25); c.neck.rotation.x = 0.25 * kb; }
  } else if (t < T.cloth[0]) {                                           // T: nobody knows who you are: the handshake
    arm(c, 0, -0.2, 0.15, -0.3); arm(c, 1, -0.2, 0.15, -0.3);
    c.neck.rotation.y = -0.4 * smooth(T.nobody[0], T.nobody[0] + 0.4, t) + 0.4 * smooth(47.0, 47.3, t) * 0;
    if (t > T.shake[0] - 0.3) { c.root.position.copy(pos); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); const k = smooth(T.shake[0] - 0.3, T.shake[0], t); reach(c, 1, W.shakeAt.clone().add(v3(0, 0.12 * Math.sin((t - T.shake[0]) * 22) * (t > T.shake[0] ? 1 : 0), 0)), v3(0.3, -1, 0), k); }
  } else if (t < T.ridges[0]) {                                          // U: the surcoat drops; he paints the sun
    arm(c, 0, -0.2, 0.2, -0.3); arm(c, 1, -0.2, 0.2, -0.3);
    if (t > T.cloth[0] && t < T.cloth[1] + 0.2) { const kb = bump(t, T.cloth[1] - 0.1, T.cloth[1] + 0.2); legs(c, 0, 0, 0.12 * kb); }
    if (t > T.paint[0] - 0.4 && t < T.paint[1] + 0.25) { c.root.position.copy(pos); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); const k = smooth(T.paint[0] - 0.4, T.paint[0] - 0.05, t) * (1 - smooth(T.paint[1], T.paint[1] + 0.25, t)); reach(c, 1, W.brushAt, v3(0.6, -1, 0.2), k); c.neck.rotation.x = 0.35 * k; }
    if (t > T.arms[0]) { for (const s of [0, 1]) arm(c, s, -0.3, 0.55, -1.6); c.torso.rotation.x = -0.06; }
  } else if (t < T.runH[0]) {                                            // V: ridges (close-ups), the paper, light and quick
    if (t < T.stiffen[0]) { arm(c, 1, -1.45, 0.05, -0.15); arm(c, 0, -0.1, 0.12, -0.2); }                 // the arm out to the camera
    else if (t < T.light[0]) { arm(c, 0, -0.1, 0.12, -0.2); c.root.position.copy(pos); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); reach(c, 1, W.paperAt.clone().add(v3(-0.15, -0.2, 0)), v3(0.4, -1, 0)); }   // holding the paper by its edge
    else { const ph = (t - T.light[0]) * 7.5, j = Math.max(0, Math.sin(ph)); c.root.position.y = 0; pos.y = 0; legs(c, 0, 0, 0.18 * (1 - j)); for (const s of [0, 1]) arm(c, s, -0.4 - 0.6 * j, 0.3, -0.5); W.hop = 0.9 * j; }
  } else if (t < T.sword) {                                              // W: run, climb, jump onto the horse
    if (t < T.runH[1]) { const u = arc(t, T.runH[0], T.runH[1]); pos = lp3(HOME, CRATE.clone().add(v3(-2.1, 0, 0.6)), u); yaw = yawTo(HOME, CRATE); walk = [t * 12, 0.9]; c.torso.rotation.x = 0.2; for (const s of [0, 1]) arm(c, s, Math.sin(t * 12 + s * Math.PI) * 0.9, 0.12, -1.2); }
    else if (t < T.climb[1]) { const u = easeInOut(arc(t, T.climb[0], T.climb[1])); pos = lp3(CRATE.clone().add(v3(-2.1, 0, 0.6)), CRATE.clone().add(v3(0, 0, 0.3)), u); pos.y = W.crateTop * smooth(0.15, 0.85, u); yaw = Math.PI / 2;
      const kk = bump(u, 0, 1); c.legs[0].rotation.x = -1.4 * kk; c.knee[0].rotation.x = 1.8 * kk; c.torso.rotation.x = 0.45 * kk; for (const s of [0, 1]) arm(c, s, -1.3 * kk, 0.2, -0.6); }
    else if (t < T.jump[0]) { pos = CRATE.clone().add(v3(0, W.crateTop, 0.3)); yaw = Math.PI / 2; legs(c, 0, 0, 0.35 * bump(t, T.climb[1], T.jump[0])); for (const s of [0, 1]) arm(c, s, 0.6, 0.2, -0.3); }
    else { W.riding = true; }
    fc = 'fury';
    if (t > T.jump[0]) W.riding = true;
  }
  if (t >= T.jump[0]) return poseRider(t, tq);
  // finish
  if (walk) legs(c, walk[0], walk[1]);
  c.root.position.copy(pos); if (!(t > T.climb[0] && t < T.sword)) c.root.position.y = groundY(pos.x, pos.z) + (pos.y || 0) + (W.hop || 0); else c.root.position.y = pos.y;
  W.hop = 0;
  c.root.rotation.y = yaw;
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.8, 1.0);
  face(c, fc, t, 0.2, { closed });
  L.bend();
}
// on the horse: the leap (from the crate into the saddle), seated, the sword up, the shield, the squire's scratch
function poseRider(t, tq) {
  const c = W.you, L = W.suit;
  const seat = W.seat, from = CRATE.clone().add(v3(0, W.crateTop, 0.3));
  let fc = 'fury', look = null;
  const u = arc(t, T.jump[0], T.jump[1]);
  const p = lp3(from.clone().add(v3(0, c.m.hip, 0)), seat, easeInOut(u)); p.y += 2.6 * Math.sin(Math.PI * u);
  const sit = smooth(0.55, 1.0, u);
  c.hips.position.y = c.hipY; c.root.rotation.y = -Math.PI / 2 * sit + Math.PI / 2 * (1 - sit);
  c.root.position.copy(p).add(v3(0, -c.hipY * c.q, 0));
  for (const s of [0, 1]) { c.legs[s].rotation.x = -1.25 * sit - 0.6 * bump(u, 0, 0.6); c.legs[s].rotation.z = 0.32 * sit * c.sx[s]; c.knee[s].rotation.x = 1.25 * sit + 0.8 * bump(u, 0, 0.6); }
  c.torso.rotation.x = -0.05 + 0.1 * bump(u, 0, 1);
  for (const s of [0, 1]) arm(c, s, -0.5, 0.25, -0.7);
  if (u >= 1) {
    const b = 0.05 * Math.sin(t * 5.2);                                   // the horse's breathing under him
    c.root.position.y += b;
    if (t > T.sword - 0.15) { const k = smooth(T.sword - 0.15, T.sword + 0.15, t); arm(c, 1, lerp(-0.5, -2.95, k), lerp(0.25, 0.3, k), lerp(-0.7, -0.2, k)); fc = 'fury'; }
    if (t > T.shield - 0.15) { const k = smooth(T.shield - 0.15, T.shield + 0.1, t); arm(c, 0, lerp(-0.5, -1.2, k), lerp(0.25, 0.0, k), lerp(-0.7, -1.4, k)); }
    if (t > T.scratch[0]) { fc = t < T.congr ? 'happy' : 'laugh'; c.torso.rotation.x = -0.12; c.neck.rotation.x = -0.2; }
    if (t > T.congr) { const k = smooth(T.congr, T.congr + 0.3, t); arm(c, 1, -2.95 - 0.15 * Math.sin(t * 6) * k, 0.3, -0.2); }
    look = t < T.sword ? W.cam.position.clone() : null;
  }
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.6, 0.8);
  face(c, fc, t, 0.2);
  L.bend();
}

// ---- the enemy (a red tunic, a kettle hat) ----
function poseFoe(t, tq) {
  const c = W.foe; rs(c); c.root.visible = false; W.sword1.visible = false; W.mace.visible = false;
  const show = (a, b) => tq >= a && tq < b;
  let pos = null, yaw = 0, fc = 'angry', look = null, walk = null;
  const YP = W.you.root.position;
  arm(c, 0, 0, 0.12); arm(c, 1, 0, 0.12);
  if (show(T.foeIn[0], T.foeOut[1])) {                                   // B: walks in, the diagonal slash, walks off
    W.sword1.visible = true;
    const A = v3(11, 0, 1.5), B = v3(3.4, 0, 0.9);
    if (t < T.foeIn[1]) { const u = arc(t, T.foeIn[0], T.foeIn[1]); pos = lp3(A, B, u); yaw = yawTo(A, B); walk = [t * 9, 0.5]; arm(c, 1, -0.5, 0.15, -0.5); }
    else if (t < T.foeOut[0]) { pos = B; yaw = yawTo(B, YP);
      const w = smooth(T.foeIn[1], T.swing[0], t), s = smooth(T.swing[0], T.swing[1], t);
      c.arms[1].rotation.set(lerp(lerp(-0.5, -2.9, w), -0.5, s), 0, lerp(0.15, lerp(0.9, -0.5, s), w) * c.sx[1]); c.elbow[1].rotation.x = lerp(-0.4, -0.15, w);
      c.torso.rotation.y = lerp(0.3 * w, -0.5, s) * c.sx[1]; c.torso.rotation.x = 0.2 * s;
      fc = t < T.swing[0] ? 'angry' : t < T.cut + 0.4 ? 'fury' : 'smirk'; }
    else { const u = arc(t, T.foeOut[0], T.foeOut[1]); pos = lp3(B, v3(13, 0, -2), u); yaw = yawTo(B, v3(13, 0, -2)); walk = [t * 9, 0.5]; arm(c, 1, -0.3, 0.15, -0.4); fc = 'smirk'; }
    look = t < T.foeOut[0] ? H(W.you) : null;
  } else if (show(T.maceRun[0], T.xray[0] + 0.4)) {                      // H: charges with the mace
    W.mace.visible = true;
    const A = v3(-13, 0, 2.5), B = v3(-3.2, 0, 0.7);
    if (t < T.maceRun[1]) { const u = arc(t, T.maceRun[0], T.maceRun[1]); pos = lp3(A, B, u); yaw = yawTo(A, B); walk = [t * 14, 0.95]; c.torso.rotation.x = 0.25; arm(c, 1, -1.8, 0.4, -0.6); arm(c, 0, Math.sin(t * 14) * 0.9, 0.1, -1.1); fc = 'fury'; }
    else { pos = B; yaw = yawTo(B, YP);
      const w = smooth(T.wind[0], T.wind[1], t), s = smooth(T.wind[1], T.hit, t);
      c.arms[1].rotation.set(lerp(-1.8, -1.6, w), 0, lerp(lerp(0.4, 1.7, w), -0.3, s) * c.sx[1]); c.elbow[1].rotation.x = lerp(-0.6, -0.1, s);
      c.torso.rotation.y = lerp(0.6 * w, -0.7, s) * c.sx[1]; fc = t < T.hit + 0.3 ? 'fury' : 'laugh'; }
    look = H(W.you);
  } else if (show(T.pits[0], T.helmDrop[0] - 0.05)) {                    // N-P: poke the armpit, deflected, the blow to the head
    W.sword1.visible = true;
    const B = v3(3.6, 0, 1.6); pos = B; yaw = yawTo(B, YP);
    if (t < T.head[0]) {
      const poke1 = bump(t, T.poke - 0.35, T.poke + 0.45), poke2 = bump(t, T.deflect - 0.35, T.deflect + 0.3);
      c.root.position.copy(pos); c.root.rotation.y = yaw; c.root.position.y = groundY(pos.x, pos.z); c.root.updateMatrixWorld(true);
      const tgt = W.pitAt.clone().add(v3(0.6, 0, 0.6)).lerp(H(c).add(v3(-0.5, -2.2, 0.4)), 1 - Math.max(poke1, poke2));
      reach(c, 1, tgt, v3(0.3, -1, 0));
      fc = t < T.poke ? 'smirk' : t < T.discs[0] ? 'laugh' : t < T.deflect ? 'smirk' : 'shocked';
    } else {
      const w = smooth(T.head[0], T.head[0] + 0.3, t), s = smooth(T.head[1] - 0.12, T.head[1], t);
      c.arms[1].rotation.set(lerp(-0.5, -2.9, w) + 2.0 * s, 0, lerp(0.15, 0.6, w) * c.sx[1]); c.elbow[1].rotation.x = -0.15;
      fc = t < T.head[1] ? 'fury' : 'laugh';
    }
    look = H(W.you);
  } else if (show(T.snout[1] - 0.6, T.pig[0])) {                         // Q: the blow that slides off the snout
    W.sword1.visible = true;
    const B = v3(3.3, 0, 1.9); pos = B; yaw = yawTo(B, YP);
    const w = smooth(T.snout[1] - 0.5, T.blow[0], t), s = smooth(T.blow[0], T.blow[1] + 0.12, t);
    c.arms[1].rotation.set(lerp(-0.5, -2.8, w) + 2.1 * s, 0, lerp(0.15, 0.55, w) * c.sx[1] - 0.3 * s * c.sx[1]); c.elbow[1].rotation.x = -0.15;
    c.torso.rotation.y = -0.35 * s * c.sx[1];
    fc = t < T.slide ? 'fury' : 'shocked'; look = H(W.you);
  } else if (show(T.nobody[0], T.cloth[0] + 0.2)) {                      // T: confused, then a friendly handshake
    const A = v3(9, 0, 3), B = v3(2.85, 0, 1.25);
    if (t < 47.0) { const u = arc(t, T.nobody[0], 47.0); pos = lp3(A, B, u); yaw = yawTo(A, B); walk = [t * 9, 0.5]; fc = 'suspicious'; }
    else { pos = B; yaw = yawTo(B, YP); fc = t < T.shake[0] - 0.2 ? 'skeptic' : 'happy';
      if (t < T.shake[0] - 0.3) { reach2(c, 0, H(c).add(v3(0.2, 0.6, 0))); c.neck.rotation.z = 0.2; }   // scratching his head
      else { c.root.position.copy(pos); c.root.rotation.y = yaw; c.root.position.y = groundY(pos.x, pos.z); c.root.updateMatrixWorld(true); const k = smooth(T.shake[0] - 0.3, T.shake[0], t); reach(c, 1, W.shakeAt.clone().add(v3(0, 0.12 * Math.sin((t - T.shake[0]) * 22) * (t > T.shake[0] ? 1 : 0), 0)), v3(-0.3, -1, 0), k); } }
    look = H(W.you);
  }
  if (!pos) return;
  c.root.visible = true;
  if (walk) legs(c, walk[0], walk[1]);
  c.root.position.copy(pos); c.root.position.y = groundY(pos.x, pos.z); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.7, 1.0);
  face(c, fc, t, 0.6);
}
function reach2(c, s, p) { c.root.updateMatrixWorld(true); reach(c, s, p, v3(-0.4, -0.2, -1)); }

// ---- the squire ----
function poseSquire(t, tq) {
  const c = W.sq; rs(c); c.root.visible = tq >= T.squire[0]; W.stick.visible = c.root.visible; if (!c.root.visible) return;
  const A = v3(22, 0, 1.2), B = v3(HORSE.x + 1.15, 0, -0.35);
  let pos = B, yaw = yawTo(B, W.backAt), walk = null, fc = 'happy';
  if (t < T.squire[1]) { const u = arc(t, T.squire[0], T.squire[1]); pos = lp3(A, B, u); yaw = yawTo(A, B); walk = [t * 9, 0.55]; }
  if (walk) legs(c, walk[0], walk[1]);
  c.root.position.copy(pos); c.root.position.y = groundY(pos.x, pos.z); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true);
  // the stick: from his hands up to the rider's back; scratching up and down
  const sc = t > T.scratch[0] ? Math.sin((t - T.scratch[0]) * 16) : 0;
  const tip = W.backAt.clone().add(v3(0, 0.35 * sc, 0)), hand = c.root.localToWorld(v3(0, c.m.hip + 0.9, 1.3));
  const k = smooth(T.squire[1] - 0.2, T.scratch[0], t);
  const grip = lp3(c.root.localToWorld(v3(0.9, c.m.hip - 0.4, 0.6)), hand.clone().add(v3(0, 0.15 * sc, 0)), k);
  reach(c, 1, grip, v3(0.4, -1, 0)); reach(c, 0, grip.clone().add(tip.clone().sub(grip).normalize().multiplyScalar(-0.7)), v3(-0.4, -1, 0));
  const dir = lp3(v3(0.2, 1, 0.3).normalize(), tip.clone().sub(grip).normalize(), k);
  W.stick.position.copy(grip); W.stick.quaternion.setFromUnitVectors(v3(0, 1, 0), dir.normalize());
  W.stick.scale.y = lerp(4.5, tip.distanceTo(grip), k) / 4.5;
  lookAtP(c, W.backAt, 0.8);
  face(c, t < T.scratch[0] ? 'happy' : 'focused', t, 0.9);
}

// ---- the set and props at t ----
function setAt(t, tq) {
  const L = W.suit, on = (k, v) => L.show(k, v);
  // the suit's layers
  on('shirt', tq < T.stitch[0] + 0.12); L.cut.visible = tq >= T.cut && tq < T.stitch[0] + 0.12;
  on('gamb', tq >= T.stitch[0] + 0.12);
  { const st = 20, k0 = arc(t, T.stitch[0] + 0.12, T.stitch[1]), step = Math.floor(k0 * st), a = (k0 * st - step) / st * (T.stitch[1] - T.stitch[0]);   // twenty pops
    L.puff(Math.min(1, (step + Math.min(1.0, pop(a, 0.06, 1.12))) / st)); if (tq < T.stitch[0] + 0.12) L.puff(0); }
  on('mail', tq >= T.close[0] - 0.05);
  on('plate', tq >= T.slap);
  on('stiff', tq >= T.stiff && tq < T.joints);
  on('limbs', tq >= T.joints); if (tq >= T.stiff) L.sleeves.forEach((o) => { o.visible = false; });
  on('rondel', false); L.rondels.forEach((g, i) => { const t0 = i === 0 ? T.discs[0] : T.discs[1] - 0.05; g.visible = tq >= t0; g.scale.setScalar(Math.max(1e-3, pop(t - t0, 0.12, 1.25))); });
  on('helm', tq >= T.helmDrop[0]); on('sur', tq >= T.cloth[0]);
  // the limb plates pop on in a wave
  if (tq >= T.stiff && tq < T.joints) L.stiff.forEach((o, i) => { o.scale.y = Math.max(1e-3, pop(t - T.stiff - (i % 4) * 0.05, 0.12, 1.12)) * 1; });
  if (tq >= T.joints && tq < T.joints + 1) L.limbs.forEach((o, i) => { const s = Math.max(1e-3, pop(t - T.joints - (i % 6) * 0.04, 0.12, 1.15)); if (o.isGroup) o.scale.setScalar(s); else { o.scale.x = o.scale.z = s; } });
  else L.limbs.forEach((o) => { if (o.isGroup) o.scale.setScalar(1); else o.scale.x = o.scale.z = 1; });
  // the mail closes from the hem up (a clipping plane); the breastplate's glow cools; the helmet heats in the sun
  W.mailClip.constant = tq < T.close[0] ? -100 : tq < T.close[1] ? lerp(W.you.root.position.y + 0.5, W.you.root.position.y + W.topY + 1.5, easeInOut(arc(t, T.close[0], T.close[1]))) : 1e4;
  const glow = tq >= T.slap ? Math.exp(-(t - T.slap) * 2.2) : 0;
  W.breastMat.emissive.setRGB(1, 0.32, 0.05); W.breastMat.emissiveIntensity = 2.4 * glow;
  const heat = tq >= T.sun[0] && tq < T.nobody[0] ? smooth(T.sun[0] + 0.4, T.sun[1] - 0.3, t) : 0;
  W.helmMat.emissive.setRGB(1, 0.36, 0.08); W.helmMat.emissiveIntensity = 0.9 * heat;
  // the helmet drops onto his head; the visor snaps down
  { const a = t - T.helmDrop[0], d = 1 - smooth(0, T.helmDrop[1] - T.helmDrop[0], a); L.helmG.position.y = W.helmY0 + 9 * d * d; L.helmG.rotation.z = 0.6 * d;
    const vd = tq < T.visor ? 1 : Math.max(0, 1 - pop(t - T.visor, 0.08, 1.0)); L.visor.rotation.x = -1.7 * vd; }
  // the surcoat drops over him (from above, unrolling); the sun painted as the brush goes
  { const a = arc(t, T.cloth[0], T.cloth[1]), d = 1 - easeOut(a); L.sur.forEach((o) => { o.position.y = o.userData.y0 + 8 * d * d; }); L.surT.scale.y = lerp(0.25, 1, easeOut(a)); }
  L.paint(arc(t, T.paint[0], T.paint[1]));
  // the cut sweater's shreds, the mattress, the arrow, the rings, the sheet, the props
  W.mat.visible = tq >= T.mattress[0] && tq < T.arming[0];
  { const a = t - T.mattress[0]; W.mat.position.set(4.6, -7 * (1 - Math.min(1, pop(a, 0.2, 1.05))), 0.2); W.mat.rotation.y = -0.25; }
  arrowAt(t, tq); ringsAt(t, tq); smithAt(t, tq);
  W.lob.visible = tq >= T.lobster[0] && tq < T.lobster[1]; if (W.lob.visible) { W.lob.curl(0.5 - 0.5 * Math.cos((t - T.lobster[0]) * 7)); W.lob.rotation.y = Math.PI + 0.35 + 0.1 * Math.sin(t * 2); }
  // the pig trots in for "pig-face helmet"
  { const on1 = tq >= T.pig[0] && tq < T.sun[0], u = arc(t, T.pig[0], T.pig[0] + 0.75), A = v3(10, 0, 3.2), B = v3(3.6, 0, 2.2);
    W.pigW.visible = on1 && u < 1; W.pigI.visible = on1 && u >= 1;
    const p = lp3(A, B, easeOut(u)); for (const g of [W.pigW, W.pigI]) { g.position.set(p.x, groundY(p.x, p.z), p.z); g.rotation.y = u < 1 ? yawTo(A, B) : -0.5; } }
  // the egg on the helmet
  { const e = W.egg, a = t - T.eggHit; e.visible = tq >= T.eggHit - 0.6 && tq < T.nobody[0];
    e.shell.visible = a < 0; e.fried.visible = a >= 0; e.position.set(0, W.eggY + (a < 0 ? 26 * a * a + 0.2 : 0), 0.25); e.fried.scale.setScalar(Math.max(0.01, pop(a, 0.08, 1.15))); e.fried.rotation.x = 0.28;
    e.white.scale.setScalar(1 + 0.03 * Math.sin(t * 30) * (a > 0 ? 1 : 0)); }
  // the brush and the paper, the sword, the shield, the horse
  W.brush.visible = tq >= T.paint[0] - 0.4 && tq < T.paint[1] + 0.3;
  W.paper.visible = tq >= T.stiffen[1] - 0.1 && tq < T.light[0];
  if (W.paper.visible) { const f = smooth(T.fold - 0.05, T.fold + 0.2, t); W.paper.set(f, 1 + 0.15 * Math.sin(t * 7) * (1 - f)); }
  W.sword2.visible = tq >= T.sword; W.sword2.scale.setScalar(Math.max(1e-3, pop(t - T.sword, 0.12, 1.2)) * W.swordS);
  W.shield.visible = tq >= T.shield; W.shield.scale.setScalar(Math.max(1e-3, pop(t - T.shield, 0.12, 1.2)) * W.shieldS);
  W.horse.update(t);
  W.xr.visible = tq >= T.xray[0] && tq < T.xray[1]; if (W.xr.visible) W.xr.crack(arc(t, T.crack, T.crack + 0.9), t);
  W.crate.visible = tq >= T.ridges[1] - 1;
  W.anvil.visible = tq >= T.smith[0] - 0.2 && tq < T.plate[1];
  W.world.update(t);
  W.pigW.update(t); W.pigI.update(t);
}
function arrowAt(t, tq) {
  const a = W.arrow; a.visible = tq >= T.arrowFly[0] && tq < T.arrowPull[1] + 0.5;
  if (!a.visible) return;
  const tgt = W.you.torso.localToWorld(W.arrowLocal.clone()), dir = tgt.clone().sub(W.arrowFrom).normalize();
  if (t < T.arrowFly[1]) { const u = arc(t, T.arrowFly[0], T.arrowFly[1]); a.position.copy(lp3(W.arrowFrom, tgt, u)); a.position.y += 6 * Math.sin(Math.PI * u) * 0.5; a.lookAt(a.position.clone().add(dir)); }
  else if (t < T.arrowPull[0]) { a.position.copy(tgt); a.quaternion.copy(W.you.torso.getWorldQuaternion(new THREE.Quaternion()).multiply(W.arrowQ)); }
  else { // pulled out along its shaft, then tossed
    const u = arc(t, T.arrowPull[0], T.arrowPull[1]); a.quaternion.copy(W.you.torso.getWorldQuaternion(new THREE.Quaternion()).multiply(W.arrowQ));
    const back = v3(0, 0, 1).applyQuaternion(a.quaternion); a.position.copy(tgt).addScaledVector(back, 3.2 * easeInOut(u));
    if (t > T.arrowPull[1]) { const b = t - T.arrowPull[1]; a.position.add(v3(-6 * b, 4 * b - 16 * b * b, 2 * b)); a.rotateX(b * 9); }
  }
  W.arrowGrip = W.you.torso.localToWorld(W.arrowLocal.clone().add(v3(0, 0, 1.4 + 3.2 * easeInOut(arc(t, T.arrowPull[0], T.arrowPull[1])))));
}
function ringsAt(t, tq) {
  const im = W.rings, n = im.count, M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  if (tq < T.ringsIn[0] || tq >= T.close[1] + 0.05) { im.visible = false; return; }
  im.visible = true;
  const y0 = W.you.root.position.y, cut = W.mailClip.constant;
  W.you.torso.updateMatrixWorld(true);
  for (let i = 0; i < n; i++) {
    const t0 = T.ringsIn[0] + R1(i) * 0.6, s = Math.max(0, pop(t - t0, 0.15, 1.2));
    const r = 3.0 + R1(i + 3) * 4.2, a0 = R1(i + 7) * 6.28, w = (1.4 + R1(i + 9) * 1.6) * (R1(i + 11) < 0.5 ? 1 : -1), hy = 0.5 + R1(i + 13) * (W.topY + 2);
    const ang = a0 + w * (t - T.ringsIn[0]);
    const p = v3(Math.cos(ang) * r, y0 + hy + 0.6 * Math.sin(t * 2 + i), Math.sin(ang) * r);
    // the landing spot on his body (torso-local, round the mail's squircle)
    const la = R1(i + 17) * 6.28, ly = W.suit.dims.tb.min.y - 1.2 + R1(i + 19) * (W.suit.dims.th.y * 2 + 1.6);
    const tgt = W.you.torso.localToWorld(v3(W.suit.dims.tc.x + Math.cos(la) * (W.suit.dims.TX + 0.62), ly, W.suit.dims.tc.z + Math.sin(la) * (W.suit.dims.TZ + 0.62)));
    const tc0 = T.close[0] - 0.15 + R1(i + 23) * 0.5, cu = easeInOut(arc(t, tc0, tc0 + 0.55));
    p.lerp(tgt, cu);
    let sc = s * 1.05;
    if (cu >= 1 || (cu > 0.8 && tgt.y < cut)) sc = 0;   // absorbed into the mail
    e.set(t * 3 + i, t * 2 + R1(i) * 6, 0); q.setFromEuler(e);
    M.compose(p, q, v3(sc, sc, sc)); im.setMatrixAt(i, M);
  }
  im.instanceMatrix.needsUpdate = true;
}
function smithAt(t, tq) {
  const s = W.sheet, a = t - T.slap;
  W.hammer.visible = tq >= T.smith[0] && tq < T.slap - 0.3;
  s.visible = tq >= T.smith[0] - 0.2 && tq < T.slap;
  const n = T.strikes.filter((x) => t >= x).length, k = n / T.strikes.length;
  if (t < T.slap - 0.3) { s.position.copy(W.sheetPos); s.rotation.set(0, 0.4, 0); s.set(k * 0.85, 1 - 0.1 * n); }
  else { const u = smooth(T.slap - 0.3, T.slap, t); const chest = W.you.torso.localToWorld(v3(0, W.suit.dims.tc.y, W.suit.dims.TZ + 1.0)); s.position.copy(lp3(W.sheetPos, chest, u)); s.rotation.set(Math.PI / 2 * u, 0.4 * (1 - u) + W.you.root.rotation.y * u, 0); s.set(0.85 + 0.15 * u, 0.6); }
  void a;
}

// ---- effects (pure in t) ----
function fx(t, tq) {
  const sl = [], dirt = [];
  const emit = (t0, t1, rate, fn, life = 4) => { const a = Math.max(t0, t - life), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) sl.push(s); } };
  const Y = W.you.root.position;
  // the running feet's dust
  emit(0, T.run[1], 14, (t0, k) => ({ t0, pos: lp3(v3(-1.5, 0.3, 16), v3(0, 0.3, 1.2), arc(t0, 0, T.run[1])).add(v3((R1(k) - 0.5) * 0.8, 0, 0)), vel: v3((R1(k + 1) - 0.5) * 2, 1.2, 1.5), size: 0.8, grow: 2.2, dur: 0.8, color: '#c9b48a', alpha: 0.35 }));
  // the sweater's shreds on the cut
  for (let j = 0; j < 18; j++) sl.push({ t0: T.cut, pos: v3(Y.x + (R1(j) - 0.5) * 1.6, Y.y + W.chestY + (R1(j + 2) - 0.5) * 1.0, Y.z + 1.0), vel: v3((R1(j + 3) - 0.5) * 6, 2 + R1(j) * 3, 3 + R1(j + 4) * 3), size: 0.35, grow: 1.2, dur: 1.4, color: '#efe8da', alpha: 0.9 });
  // the stitches: a lint puff on every fifth layer
  for (let s = 1; s <= 4; s++) { const t0 = T.stitch[0] + 0.12 + (T.stitch[1] - T.stitch[0]) * s / 4; for (let j = 0; j < 10; j++) { const a = j / 10 * 6.28; sl.push({ t0, pos: v3(Y.x + Math.cos(a) * 2.4, Y.y + 2.5 + (j % 3), Y.z + Math.sin(a) * 1.8), vel: v3(Math.cos(a) * 2.2, 0.6, Math.sin(a) * 2.2), size: 0.6, grow: 2, dur: 0.6, color: '#efe2c4', alpha: 0.4 }); } }
  // the mattress lands: dust
  for (let j = 0; j < 10; j++) sl.push({ t0: T.mattress[0] + 0.18, pos: v3(4.6 + (R1(j) - 0.5) * 3, 0.3, 0.2), vel: v3((R1(j + 1) - 0.5) * 4, 1, 1.5), size: 0.9, grow: 2.2, dur: 0.8, color: '#cdb98f', alpha: 0.4 });
  // the arrow's hit: fluff out of the gambeson
  for (let j = 0; j < 14; j++) sl.push({ t0: T.arrowFly[1], pos: W.you.torso.localToWorld(W.arrowLocal.clone()), vel: v3((R1(j) - 0.5) * 4, (R1(j + 1) - 0.2) * 3, 2 + R1(j + 2) * 2), size: 0.35, grow: 1.5, dur: 1.0, color: '#efe2c4', alpha: 0.8 });
  // the mace hit: chain links flying, dust
  for (let j = 0; j < 16; j++) sl.push({ t0: T.hit, pos: v3(Y.x - 1.3, Y.y + W.chestY - 0.4, Y.z + 0.4), vel: v3(-3 - R1(j) * 4, (R1(j + 1) - 0.3) * 4, (R1(j + 2) - 0.5) * 4), size: 0.3, grow: 1.2, dur: 0.7, color: '#d6dbe2', alpha: 0.9 });
  // the anvil strikes: sparks (bright small puffs) and steam
  for (const s0 of T.strikes) for (let j = 0; j < 14; j++) { const a = R1(j + s0 * 10) * 6.28; sl.push({ t0: s0, pos: W.sheetPos.clone().add(v3(0, 0.25, 0)), vel: v3(Math.cos(a) * (3 + R1(j) * 5), 2 + R1(j + 1) * 5, Math.sin(a) * (3 + R1(j) * 5)), size: 0.16, grow: 0.3, dur: 0.45, color: '#ffc04a', alpha: 1 }); }
  emit(T.slap, T.slap + 1.5, 10, (t0, k) => ({ t0, pos: W.you.torso.localToWorld(v3((R1(k) - 0.5) * 1.4, W.chestY - 0.3, W.suit.dims.TZ + 1.0)), vel: v3(0, 1.6, 0.4), rise: 1, size: 0.6, grow: 2.5, dur: 1.2, color: '#f2f2f2', alpha: 0.35 }));
  // the rondels clank on: sparks
  for (const [i, t0] of [[0, T.discs[0]], [1, T.discs[1] - 0.05]]) { const p = W.suit.rondels[i].getWorldPosition(v3()); for (let j = 0; j < 10; j++) sl.push({ t0, pos: p, vel: v3((R1(j + i * 9) - 0.5) * 6, 1 + R1(j) * 3, 2 + R1(j + 3) * 3), size: 0.14, grow: 0.3, dur: 0.35, color: '#fff1a8', alpha: 1 }); }
  // the deflection and the blade off the snout: sparks
  for (const [t0, p] of [[T.deflect, W.pitAt], [T.slide, W.snoutAt]]) for (let j = 0; j < 18; j++) sl.push({ t0, pos: p.clone(), vel: v3((R1(j + t0) - 0.5) * 9, 1 + R1(j + 1) * 5, 2 + R1(j + 2) * 5), size: 0.15, grow: 0.3, dur: 0.4, color: '#fff3b0', alpha: 1 });
  // dizzy: little stars circling (bright puffs)
  if (t > T.head[1] && t < T.helmDrop[1]) for (let j = 0; j < 5; j++) { const a = t * 5 + j * 1.26, hp = H(W.you); sl.push({ t0: t - 0.01, pos: hp.add(v3(Math.cos(a) * 1.3, 0.9 + 0.15 * Math.sin(a * 2), Math.sin(a) * 1.3)), vel: v3(0, 0, 0), size: 0.32, grow: 0, dur: 0.05, color: '#ffe45a', alpha: 1 }); }
  // the helmet's landing: a puff; the egg's sizzle steam; the helmet's heat shimmer steam
  for (let j = 0; j < 10; j++) { const a = j / 10 * 6.28; sl.push({ t0: T.helmDrop[1], pos: H(W.you).add(v3(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3)), vel: v3(Math.cos(a) * 2, 0.6, Math.sin(a) * 2), size: 0.5, grow: 2, dur: 0.5, color: '#ffffff', alpha: 0.35 }); }
  emit(T.eggHit, T.nobody[0], 9, (t0, k) => ({ t0, pos: W.egg.getWorldPosition(v3()).add(v3((R1(k) - 0.5) * 0.8, 0.1, (R1(k + 1) - 0.5) * 0.8)), vel: v3(0.3, 1.4, 0), rise: 1.2, size: 0.45, grow: 2.6, dur: 1.2, color: '#ffffff', alpha: 0.45 }), 1.3);
  // the surcoat lands: a puff of air; the brush's paint flecks
  for (let j = 0; j < 14; j++) { const a = j / 14 * 6.28; sl.push({ t0: T.cloth[1], pos: v3(Y.x + Math.cos(a) * 2.6, Y.y + 0.4, Y.z + Math.sin(a) * 2.2), vel: v3(Math.cos(a) * 3, 0.5, Math.sin(a) * 3), size: 0.8, grow: 2.2, dur: 0.7, color: '#dcd3c0', alpha: 0.4 }); }
  // the run, the crate, the leap: dust
  emit(T.runH[0], T.runH[1], 14, (t0, k) => ({ t0, pos: lp3(HOME, CRATE, arc(t0, T.runH[0], T.runH[1])).add(v3(0, 0.3, 0.6)), vel: v3(-1.5, 1.1, (R1(k) - 0.5) * 2), size: 0.8, grow: 2.2, dur: 0.8, color: '#c9b48a', alpha: 0.35 }));
  // the congratulations: confetti from the sword (small bright bits)
  emit(T.congr, T.end, 40, (t0, k) => ({ t0, pos: W.swordTip.clone(), vel: v3((R1(k) - 0.5) * 9, 4 + R1(k + 1) * 6, (R1(k + 2) - 0.5) * 9), rise: -3, size: 0.22, grow: 0, dur: 1.6, color: ['#ffd83a', '#ff4f6e', '#4fd2ff', '#7dff6a', '#ffffff'][k % 5], alpha: 1 }), 1.7);
  // the horse landing: dust
  for (let j = 0; j < 14; j++) { const a = j / 14 * 6.28; sl.push({ t0: T.jump[1], pos: HORSE.clone().add(v3(Math.cos(a) * 3, 0.3, Math.sin(a) * 1.5)), vel: v3(Math.cos(a) * 2.5, 0.8, Math.sin(a) * 2.5), size: 0.9, grow: 2.2, dur: 0.8, color: '#c9b48a', alpha: 0.38 }); }
  W.smoke.set(t, sl); W.dirt.set(t, dirt, 40);
  void tq;
}

// ---- the VFX layer: impact frames, shockwaves, heat haze, focus / speed lines, weapon trails ----
const _bt = [];
function bladeAt(t, which) { // the blade's base and tip in world space at time t (re-poses the foe: call only from vfx before the final pose)
  return null;
}
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, e.mode === 1 ? W.ribAt : W.snoutAt, cam); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); K.setImpactTargetWorldPos(W.impact, p, cam); } };
  sw(T.hit, 0.45, 0.035, W.ribAt); sw(T.slide, 0.4, 0.025, W.snoutAt); sw(T.slap, 0.35, 0.015, W.you.torso.getWorldPosition(v3())); sw(T.jump[1], 0.4, 0.015, W.seat);
  for (const s0 of T.strikes) sw(s0, 0.22, 0.012, W.sheetPos);
  im.uHeatHaze.value = tq >= T.sun[0] && tq < T.nobody[0] ? 0.55 * smooth(T.sun[0] + 0.3, T.sun[1] - 0.4, t) : 0;
  im.uChroma.value = 0;
  const afx = { focus: 0, streak: 0, impact: 0 };
  if (t < T.run[1]) Object.assign(afx, { streak: 0.35, angle: 1.45, streakColor: 'rgba(255,255,255,0.25)' });
  if (t > T.maceRun[0] && t < T.maceRun[1]) Object.assign(afx, { streak: 0.4, angle: 0.05, streakColor: 'rgba(255,255,255,0.28)' });
  if (t > T.hit && t < T.hit + 0.4) Object.assign(afx, { focus: 0.75 * (1 - (t - T.hit) / 0.4), color: 'rgba(255,255,255,0.5)', cx: 0.5, cy: 0.55, inner: 0.5 });
  if (t > T.slide && t < T.slide + 0.35) Object.assign(afx, { focus: 0.6 * (1 - (t - T.slide) / 0.35), color: 'rgba(255,255,255,0.45)', cx: 0.5, cy: 0.42, inner: 0.55 });
  if (t > T.arrowFly[0] && t < T.arrowFly[1]) Object.assign(afx, { focus: 0.35, color: 'rgba(255,255,255,0.3)', cx: 0.5, cy: 0.5, inner: 0.62 });
  if (t > T.runH[0] && t < T.jump[1]) Object.assign(afx, { streak: 0.35, angle: 0.0, streakColor: 'rgba(255,255,255,0.25)' });
  if (t > T.congr && t < T.congr + 0.6) Object.assign(afx, { focus: 0.4 * (1 - (t - T.congr) / 0.6), color: 'rgba(255,240,200,0.45)', cx: 0.5, cy: 0.45, inner: 0.62 });
  W.afx.set(t, afx);
  void _bt; void bladeAt;
}
// the weapon trails: the blade's base and tip over the last frames (the foe's pose at earlier t, then t again)
function trails(t) {
  const samples = (blade) => { const out = []; for (let i = 0; i <= 10; i++) { const ti = t - i / 60; poseFoe(ti, Math.ceil(ti * 60 - 1e-3) / 60); W.foe.root.updateMatrixWorld(true);
    out.push({ base: blade.localToWorld(v3(0, 0, 0)), tip: blade.localToWorld(blade.userData.tip.clone()) }); } return out; };
  const swing = (t > T.swing[0] - 0.05 && t < T.swing[1] + 0.25) || (t > T.wind[1] - 0.05 && t < T.hit + 0.25) || (t > T.head[1] - 0.25 && t < T.head[1] + 0.2) || (t > T.blow[0] - 0.1 && t < T.blow[1] + 0.25);
  if (!swing) { W.trail.visible = false; return; }
  const blade = t > T.maceRun[0] && t < T.xray[0] ? W.mace : W.sword1;
  W.trail.set(samples(blade));
}

// ---- shots (9:16; the vertical first, medium singles, wide action with full bodies) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const hy = () => W.headY;
  add('run', 0, (u) => ({ pos: v3(-6.5 + u * 1.2, 4.2, 22 - u * 13), look: v3(-0.5, 3.2, 8 - u * 7), fov: 62 }));
  add('armor', T.turn[0], (u) => ({ pos: v3(0.6, hy() - 0.6, 12.5 - u * 0.8), look: v3(0, hy() - 1.6, 0), fov: 56 }));
  add('slash', T.foeIn[0], (u) => ({ pos: v3(2.4, hy() - 0.2, 16.5 - u * 0.8), look: v3(2.2, hy() - 2.3, 0.6), fov: 60 }));
  add('cutlook', T.cut + 0.38, (u) => ({ pos: v3(0.8, hy() - 0.4, 9.8 - u * 0.6), look: v3(0, hy() - 1.9, 0), fov: 56 }));
  add('stitch', T.stitch[0], (u) => ({ pos: v3(0.6 + u * 0.6, hy() - 0.3, 13.5 - u * 1.2), look: v3(0.3 + u * 0.8, hy() - 1.9, 0), fov: 58 }));
  add('mattress', T.mattress[0] - 0.06, (u) => ({ pos: v3(2.4, hy() - 0.5, 15.5), look: v3(2.2, hy() - 2.1, 0), fov: 60 }));
  add('arming', T.arming[0], (u) => ({ pos: v3(-0.5 + u * 0.4, hy() - 1.2, 10.5 - u * 0.6), look: v3(0, hy() - 1.6, 0), fov: 58 }));
  add('arrow', T.arrowFly[0], (u) => ({ pos: v3(-6.5, hy() - 1.0, 9.5), look: v3(0.6, hy() - 1.6, -1.0), fov: 60 }));
  add('pull', T.arrowFly[1] + 0.55, (u) => ({ pos: v3(1.6, hy() - 0.6, 8.6 - u * 0.5), look: v3(0, hy() - 2.0, 0), fov: 56 }));
  add('rings', T.ringsIn[0], (u, t) => { const a = 0.5 + (t - T.ringsIn[0]) * 0.35; return { pos: v3(Math.sin(a) * 15, hy() + 0.4, Math.cos(a) * 15), look: v3(0, hy() - 2.0, 0), fov: 60 }; });
  add('chain', T.chain[0], (u) => ({ pos: v3(0.4, hy() - 2.6, 9.8 - u * 0.5), look: v3(0, hy() - 1.2, 0), fov: 58 }));
  add('mace', T.maceRun[0], (u, t) => ({ pos: v3(-3.6 + u * 1.2, hy() - 0.8, 17 - u * 1.2), look: v3(-2.0 + u * 1.5, hy() - 2.3, 0.4), fov: 62 }));
  add('xray', T.xray[0], (u) => ({ pos: W.ribCam.clone().add(v3(0, 0, -u * 0.4)), look: W.ribLook, fov: 50 }));
  add('smith', T.smith[0], (u) => ({ pos: v3(2.6 + u * 0.6, hy() - 0.2, 11.5 - u * 0.8), look: v3(2.0, hy() - 2.3, 0.6), fov: 60 }));
  add('slapon', T.slap - 0.32, (u) => ({ pos: v3(0.6, hy() - 0.8, 10.2), look: v3(0.2, hy() - 1.7, 0), fov: 56 }));
  add('breast', T.plate[0], (u) => ({ pos: v3(-0.4 + u * 0.3, hy() - 2.2, 9.4 - u * 0.4), look: v3(0, hy() - 1.3, 0), fov: 56 }));
  add('stiff', T.stiff, (u) => ({ pos: v3(0.4, hy() - 0.6, 15 - u * 0.8), look: v3(0, hy() - 2.6, 0), fov: 58 }));
  add('joints', T.joints, (u) => ({ pos: v3(-1.2 + u * 2, hy() - 0.6, 14.5 - u * 1.0), look: v3(0, hy() - 2.6, 0), fov: 58 }));
  add('elbow', T.elbow[0], (u) => { const e = W.you.elbow[0].getWorldPosition(v3()); return { pos: e.clone().add(v3(-1.0 + u * 0.4, 0.8, 5.2)), look: e.clone().add(v3(0, 0.2, 0)), fov: 48 }; });
  add('lobster', T.lobster[0], (u) => ({ pos: W.lob.position.clone().add(v3(2.4, 10.5 - u * 0.6, 8.5)), look: W.lob.position.clone().add(v3(0, 0, 0.2)), fov: 48 }));
  add('pits', T.pits[0], (u) => ({ pos: v3(1.4, hy() - 0.8, 14.5 - u * 1.2), look: v3(1.4, hy() - 2.0, 0.6), fov: 60 }));
  add('discs', T.discs[0] - 0.5, (u) => ({ pos: v3(-0.6 + u * 0.6, hy() - 1.0, 9.4 - u * 0.5), look: v3(0, hy() - 1.5, 0), fov: 56 }));
  add('headhit', T.deflect + 0.25, (u) => ({ pos: v3(1.8, hy() - 0.4, 13.5 - u * 0.8), look: v3(1.6, hy() - 2.0, 0.6), fov: 60 }));
  add('helmet', T.helmDrop[0] - 0.1, (u) => ({ pos: v3(0.3, hy() + 0.2, 9.5 - u * 0.6), look: v3(0, hy() - 1.0, 0), fov: 54 }));
  add('snout', T.snout[0], (u) => ({ pos: v3(-3.4 + u * 1.2, hy() + 0.1, 4.2 - u * 0.3), look: v3(0, hy() - 0.4, 0.4), fov: 48 }));
  add('blow', T.snout[1] - 0.1, (u) => ({ pos: v3(1.6, hy() - 0.4, 12.5 - u * 0.6), look: v3(1.5, hy() - 1.8, 0.6), fov: 60 }));
  add('pig', T.pig[0], (u) => ({ pos: v3(1.8, hy() - 1.6, 13.5 - u * 0.6), look: v3(1.6, hy() - 2.6, 0.6), fov: 58 }));
  add('sun', T.sun[0], (u) => ({ pos: v3(0.8, hy() + 2.6 - u * 0.4, 7.6 - u * 0.4), look: v3(0, hy() - 0.6, 0), fov: 52 }));
  add('nobody', T.nobody[0], (u) => ({ pos: v3(1.6, hy() - 0.6, 12.6 - u * 0.6), look: v3(1.4, hy() - 2.0, 0.6), fov: 60 }));
  add('cloth', T.cloth[0] - 0.12, (u) => ({ pos: v3(0.3, hy() - 0.2, 13 - u * 0.8), look: v3(0, hy() - 1.8, 0), fov: 58 }));
  add('paint', T.paint[0] - 0.4, (u) => ({ pos: v3(-0.6 + u * 0.4, hy() - 1.4, 8.4 - u * 0.4), look: v3(0, hy() - 2.1, 0), fov: 54 }));
  add('coat', T.arms[0], (u) => ({ pos: v3(0.2, hy() - 1.8, 10.8 - u * 0.6), look: v3(0, hy() - 1.8, 0), fov: 58 }));
  add('ridge', T.ridges[0], (u) => { const r = W.you.root.position; return { pos: r.clone().add(v3(-7.5 + u * 1.0, 4.6, 11.5)), look: r.clone().add(v3(-0.6, 3.6, 0)), fov: 44 }; });
  add('ridge2', 54.3, (u) => { const r = W.you.root.position; return { pos: r.clone().add(v3(-3.4 + u * 0.8, 2.0, 9.5)), look: r.clone().add(v3(0, 1.6, 0)), fov: 44 }; });
  add('stiffen', T.stiffen[0], (u) => { const r = W.you.root.position; return { pos: r.clone().add(v3(7.5 - u * 0.8, 4.6, 11.5)), look: r.clone().add(v3(0.6, 3.6, 0)), fov: 44 }; });
  add('paper', T.paper[0], (u) => ({ pos: W.paperAt.clone().add(v3(1.2, 0.9, 6.2 - u * 0.4)), look: W.paperAt.clone().add(v3(1.2, -0.5, 0)), fov: 50 }));
  add('light', T.light[0], (u) => ({ pos: v3(0.4, hy() - 0.8, 14 - u * 0.6), look: v3(0, hy() - 2.4, 0), fov: 58 }));
  add('runH', T.runH[0] - 0.3, (u) => ({ pos: v3(3.0 + u * 7, hy() - 0.2, 21), look: v3(4.0 + u * 7.2, hy() - 2.6, -1.5), fov: 60 }));
  add('rider', T.sword - 0.15, (u) => ({ pos: HORSE.clone().add(v3(1.2 - u * 0.4, 6.2, 17 - u * 1.0)), look: HORSE.clone().add(v3(0.4, 6.4, 0)), fov: 56 }));
  add('squire', T.squire[0] + 0.15, (u) => ({ pos: HORSE.clone().add(v3(3.6 - u * 0.4, 6.0, 18.5 - u * 0.6)), look: HORSE.clone().add(v3(1.4, 5.6, 0)), fov: 58 }));
  add('congr', T.congr, (u) => ({ pos: HORSE.clone().add(v3(4 + u * 8, 7 + u * 12, 22 + u * 14)), look: HORSE.clone().add(v3(-2 - u * 6, 5.5 - u * 1.5, -8 - u * 20)), fov: 58 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome: the five "This is ..." beats ----
function colourAt(t) {
  const cm = W.cm, L = W.suit;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  const beat = (a, b, only) => t >= a && t < b && cm.set({ mono: 1, contrast: 1.25, only, keepSat: 1.35 });
  if (beat(T.arming[0], T.arrowFly[0], [...L.gamb])) return;
  if (beat(T.chain[0], T.maceRun[0], [...L.mail])) return;
  if (beat(T.plate[0], T.stiff, [...L.plate])) return;
  if (beat(T.pig[0] + 0.05, T.sun[0], [...L.helm, W.pigW, W.pigI])) return;
  if (beat(T.arms[0], T.ridges[0], [...L.sur])) return;
  return cm.set({ mono: 0 });
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.cam.position.copy(sh.pos);
  // trails first (they re-pose the foe at earlier times), then the frame's own poses
  poseYou(t, tq);
  trails(t);
  poseFoe(t, tq); poseSquire(t, tq);
  setAt(t, tq);
  poseYou(t, tq);   // again: props read his pose, his reach reads theirs
  W.scene.updateMatrixWorld(true);
  W.swordTip = W.sword2.localToWorld(W.sword2.userData.tip.clone());
  fx(t, tq);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  { const cq = Q.get('near'); if (cq) { const o = cq.split(','); const tg = { you: W.you.torso, foe: W.foe.torso, sq: W.sq.torso, horse: W.horse, anvil: W.anvil, crate: W.crate }[o[0]].getWorldPosition(v3()); const d = v3(+o[1], +o[2], +o[3]); sh = { ...sh, pos: tg.clone().add(d), look: tg.clone().add(v3(0, +(o[5] || 0), 0)), fov: +(o[4] || 40) }; } }   // debug: a close camera on a body (clipping checks)
  applyEnv(ctx, ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam);
  colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.hit, 0.4, 0.8), sk(T.slide, 0.3, 0.5), sk(T.slap, 0.25, 0.35), sk(T.jump[1], 0.3, 0.4), sk(T.mattress[0] + 0.18, 0.25, 0.3), ...T.strikes.map((s) => sk(s, 0.15, 0.2)));
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; Lk.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: Lk }; }
  const flash = tq >= T.hit && tq < T.hit + 0.05 ? 0.1 : 0;
  frame(ctx, t, sh, { steady: false, shake: 0, flash, flashColor: '#ffffff', shadowSpan: sh.name === 'congr' ? 90 : sh.name === 'run' || sh.name === 'runH' ? 45 : 28, capT: t });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep838', { look: 'pro', avatars: [YOU, FOE, SQ] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 5000; camera.near = 0.1; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  ctx.capFade = false;
  W.cam = new THREE.Object3D();
  // the reference's captions: UPPER CASE, white with the second word coloured, a black outline, just above the middle
  Object.assign(ctx.cap.style, { fontSize: '76px', top: '860px', webkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.5)', letterSpacing: '0px', fontWeight: '900', textTransform: 'uppercase' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #6bff6a; } #cap .pink { color: #ff6fd2; } #cap .cyan { color: #4ff0ff; } #cap .red { color: #ff4040; } #cap .yellow { color: #ffe23a; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'grin', 'surprised', 'nervous', 'skeptic', 'angry', 'laugh', 'shocked', 'scream', 'fury', 'suspicious', 'pain', 'sad', 'scared', 'focused', 'dizzy', 'smirk', 'blink']);
  await loadSet838();
  W.world = field(scene);
  // the cast
  U.skinGlow = 0.1;
  const mk = (av, skin, q) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); c.m = measure(c); return c; };
  W.you = mk(YOU, '#e8b48c', 1); W.foe = mk(FOE, '#e2a77c', 1); W.sq = mk(SQ, '#d9a47a', 0.95);
  for (const ch of [W.you, W.foe, W.sq]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.headY = H(W.you).y; W.topY = W.headY;
  // the suit
  W.suit = makeSuit(W.you);
  W.suit.sur.forEach((o) => { o.userData.y0 = o.position.y; });
  W.mailClip = new THREE.Plane(v3(0, -1, 0), -100); MAT.mail.clippingPlanes = [W.mailClip];
  W.breastMat = MAT.steel.clone(); W.suit.breast.material = W.breastMat;
  W.helmMat = MAT.steel.clone(); W.suit.dome.material = W.helmMat;
  W.helmY0 = W.suit.helmG.position.y;
  W.chestY = W.suit.dims.tc.y;
  rs(W.you); W.you.root.updateMatrixWorld(true);
  // the enemy's kettle hat and red tunic tint; the squire's stick
  { const hb = new THREE.Box3().setFromObject(W.foe.head), c = hb.getCenter(v3()), r = Math.max(hb.max.x - hb.min.x, hb.max.z - hb.min.z) * 0.62, hat = new THREE.Group();
    const lp = W.foe.head.worldToLocal(c.clone()); hat.position.set(lp.x, lp.y + (hb.max.y - c.y) * 0.35, lp.z); W.foe.head.add(hat);
    const st = new THREE.MeshStandardMaterial({ color: '#7d8796', metalness: 1, roughness: 0.3 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), st); dome.scale.y = 0.85; hat.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.55, r * 1.62, 0.12, 40), st); brim.position.y = 0.02; brim.rotation.x = 0.05; hat.add(brim);
    hat.traverse((o) => { if (o.isMesh) o.castShadow = true; }); }
  W.stick = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 4.5, 8), new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: 0.8 })); W.stick.geometry.translate(0, 2.25, 0); W.stick.castShadow = true; scene.add(W.stick);
  { const claw = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8), W.stick.material); claw.position.y = 4.5; claw.scale.set(1.3, 0.5, 0.6); W.stick.add(claw); }
  // the weapons and hand props
  const hand = (c, s) => { const b = segBox(c.elbow[s]); return v3((b.min.x + b.max.x) / 2, b.min.y + 0.28, (b.min.z + b.max.z) / 2); };
  const holdIn = (c, s, obj, rx = 0) => { const g = new THREE.Group(); g.position.copy(hand(c, s)); g.rotation.x = rx; c.elbow[s].add(g); g.add(obj); return g; };
  const bladeObj = (id, len) => { const m = pf(id); const b = new THREE.Box3().setFromObject(m); const s = len / (b.max.y - b.min.y); m.scale.multiplyScalar(s); m.rotation.x = Math.PI; const g = new THREE.Group(); g.add(m); m.position.y = -b.min.y * s * 0 ; g.userData.tip = v3(0, -len * 0.92, 0); return g; };
  { const g = bladeObj('arming-sword-ab8738', 4.2); W.sword1 = holdIn(W.foe, 1, g, -0.9); W.sword1.userData.tip = g.userData.tip.clone().applyEuler(new THREE.Euler(-0.9, 0, 0)); }
  { const g = bladeObj('club-and-mace-34b88c', 3.0); W.mace = holdIn(W.foe, 1, g, -0.7); W.mace.userData.tip = g.userData.tip.clone().applyEuler(new THREE.Euler(-0.7, 0, 0)); }
  { const g = bladeObj('arming-sword-ab8738', 4.4); W.sword2 = holdIn(W.you, 1, g, -1.2); W.sword2.userData.tip = g.userData.tip.clone().applyEuler(new THREE.Euler(-1.2, 0, 0)); W.swordS = 1; }
  { const sh = pf('kite-shield-343e62'); const b = new THREE.Box3().setFromObject(sh); sh.scale.multiplyScalar(3.6 / (b.max.y - b.min.y)); const g = new THREE.Group(); g.add(sh); sh.position.y = -1.8; sh.rotation.y = -Math.PI / 2 * W.you.sx[0];
    const sb = segBox(W.you.elbow[0]); g.position.set((sb.min.x + sb.max.x) / 2 + W.you.sx[0] * 1.0, (sb.min.y + sb.max.y) / 2 + 0.6, (sb.min.z + sb.max.z) / 2); W.you.elbow[0].add(g); W.shield = g; W.shieldS = 1; }
  W.hammer = holdIn(W.you, 1, hammer(), -1.4); W.hammer.children[0].position.y = -1.0;
  W.brush = holdIn(W.you, 1, (() => { const g = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 8), new THREE.MeshStandardMaterial({ color: '#b5462e', roughness: 0.6 })); h.position.y = -0.2; g.add(h); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.4, 10), new THREE.MeshStandardMaterial({ color: '#f5c23a', roughness: 0.7 })); tip.position.y = -1.05; tip.rotation.x = Math.PI; g.add(tip); return g; })(), -1.6);
  W.paper = paper(); scene.add(W.paper);
  W.trail = weaponTrail({ color: '#e4ecff', n: 10 }); scene.add(W.trail);
  // the mattress, the arrow, the rings, the anvil and its sheet, the lobster, the egg, the X-ray, the pig, the crate, the horse
  W.mat = mattress(); scene.add(W.mat);
  W.arrow = arrow(); scene.add(W.arrow); W.arrowFrom = v3(-30, 26, -60); W.arrowLocal = v3(W.suit.dims.tc.x + 0.3, W.chestY + 0.2, W.suit.dims.tc.z + 0.3);
  { const d = W.you.torso.worldToLocal(W.arrowFrom.clone()).sub(W.arrowLocal).normalize().negate(); W.arrowQ = new THREE.Quaternion().setFromUnitVectors(v3(0, 0, 1), d.negate()); }
  W.rings = rings(1800); scene.add(W.rings);
  W.anvil = pf('anvil-1286cb', { x: ANVIL.x, y: 0, z: ANVIL.z, ry: 0.4 }); scene.add(W.anvil);
  { const b = new THREE.Box3().setFromObject(W.anvil); W.sheetPos = v3(ANVIL.x, b.max.y + 0.05, ANVIL.z); }
  W.sheet = hotSheet(); scene.add(W.sheet);
  W.lob = lobster(); W.lob.scale.setScalar(1.3); W.lob.position.set(-6, groundY(-6, 6) + 0.95, 6); scene.add(W.lob);
  W.egg = egg(); W.suit.helmG.add(W.egg); { const b = new THREE.Box3().setFromObject(W.suit.dome); W.eggY = W.suit.helmG.worldToLocal(v3(0, b.max.y - 0.55, 0)).y; }
  W.xr = xray(); W.you.torso.add(W.xr); W.xr.position.set(W.suit.dims.tc.x, W.chestY, W.suit.dims.tc.z + W.suit.dims.TZ + 1.0); W.xr.scale.setScalar(0.62);
  W.pigW = pfAnim('pig-base', 'Walk', { s: 0.8 }); W.pigI = pfAnim('pig-base', 'Idle', { s: 0.8 }); scene.add(W.pigW, W.pigI);
  W.crate = pf('wooden-crate-e46521', { x: CRATE.x, y: 0, z: CRATE.z }); { const b = new THREE.Box3().setFromObject(W.crate); const s = 3.0 / (b.max.y - b.min.y); W.crate.scale.multiplyScalar(s); W.crate.updateMatrixWorld(true); W.crateTop = new THREE.Box3().setFromObject(W.crate).max.y; } scene.add(W.crate);
  W.horse = pfAnim('saddled-horse-da86d3', 'Idle', { x: HORSE.x, y: groundY(HORSE.x, HORSE.z), z: HORSE.z, ry: -Math.PI / 2 }); scene.add(W.horse);
  { W.horse.update(0); W.horse.updateMatrixWorld(true); let top = null; W.horse.traverse((o) => { if (o.name === 'attach-saddle-mesh' || o.name === 'attach-saddle') { const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) top = top ? top.union(b) : b; } });
    if (!top) top = new THREE.Box3().setFromObject(W.horse);
    const c = top.getCenter(v3()); W.seat = v3(c.x, top.max.y - 0.25 + W.you.m.hip * 0.0 + 1.1, c.z + 0.0); W.seat.y = top.max.y + W.you.m.hip - W.you.m.thigh * 1.0 + 0.15; W.seatTop = top.max.y; }
  W.backAt = W.seat.clone().add(v3(0.75, 2.2, 0.0));
  // effects
  W.smoke = smoke(scene, 600);
  W.dirt = splashes(scene, 120, 1, { color: '#6e5440', emissive: '#000000', ei: 0, rough: 1, chunks: true });
  // the key and rim lights: the sun is the key (shadowed); a warm low fill from the front, a cool rim from behind
  { const rim = new THREE.DirectionalLight('#d6e6ff', 1.1); rim.position.set(-30, 30, -60); scene.add(rim, rim.target);
    const fill = new THREE.DirectionalLight('#ffe8cc', 0.22); fill.position.set(-10, 8, 40); scene.add(fill, fill.target); }
  // dust motes in the sun (pure in t)
  { const n = 700, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (R1(i) - 0.5) * 40; pos[i * 3 + 1] = R1(i + 7) * 12; pos[i * 3 + 2] = (R1(i + 13) - 0.5) * 40; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.3 + s) * 1.2 + uT * 0.25; p.y += sin(uT * 0.5 + s * 1.3) * 0.6; p.z += cos(uT * 0.35 + s) * 0.9; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(90.0 / -mv.z, 1.0, 3.0); vA = 0.5 + 0.5 * sin(uT * 1.7 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.95, 0.8), a * 0.35 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); }
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro) ctx.pro.shutter = 0;
  W.cm = installColorMono(ctx);
  for (const k of ['gamb', 'mail', 'plate', 'helm', 'sur']) W.suit[k].forEach((o) => W.cm.keep(o));
  W.cm.keep(W.pigW); W.cm.keep(W.pigI);
  W.afx = installActionFX(ctx);
  // fixed world points the effects and shots aim at (the hero stands at HOME for these beats)
  rs(W.you); place(W.you, HOME, 0); W.you.root.updateMatrixWorld(true);
  W.ribAt = W.you.torso.localToWorld(v3(W.suit.dims.tc.x - W.suit.dims.TX - 0.3, W.chestY - 0.2, W.suit.dims.tc.z));
  W.ribLook = W.you.torso.localToWorld(v3(W.suit.dims.tc.x, W.chestY, W.suit.dims.tc.z + 1));
  W.ribCam = W.ribLook.clone().add(v3(0, 0.3, 6.2));
  W.pitAt = W.you.torso.localToWorld(v3(W.suit.dims.tc.x + W.you.sx[1] * (W.suit.dims.th.x + 0.2), W.suit.dims.tb.max.y - 0.5, W.suit.dims.tc.z + 0.6));
  W.snoutAt = H(W.you).add(v3(0, -0.6, 1.8));
  W.shakeAt = v3(1.45, W.you.m.hip + 1.1, 0.75);
  W.paperAt = v3(1.4, W.chestY + W.you.m.hip * 0 + 2.4, 3.2); W.paper.position.copy(W.paperAt);
  W.brushAt = W.you.torso.localToWorld(v3(W.suit.dims.tc.x + 0.3, W.chestY - 0.1, W.suit.dims.tc.z + W.suit.dims.TZ + 1.25));
  W.arrowGrip = v3(0, 4, 2); W.blade = v3(2, 4, 2); W.hop = 0; W.swordTip = v3(0, 8, 0);
  applyEnv(ctx, ENV);
  window.__ep838 = { W, THREE, ctx, T };
  console.warn('ep838 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ headY: +W.headY.toFixed(2), hip: +W.you.m.hip.toFixed(2), crateTop: +W.crateTop.toFixed(2), seat: W.seat.toArray().map((x) => +x.toFixed(2)) }));
  void easeOut; void side; void reach2;
  return expose(ctx, renderAt, 25.2, T);
}
