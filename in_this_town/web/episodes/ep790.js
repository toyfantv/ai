// OddTilt remake: "How you invented the meat tenderizer!" (YouTube Short 0QDool_4wRI), 36.7 s, 9:16, on the reference's own audio.
// A back-yard patio (cooling towers behind the fence). Your friend, a tiger (an animal villager: engine/acnh.js, local models
// only, never committed or uploaded, never named on screen), begs you to beat his meat: you punch the steak and nearly break your
// fingers; a rock (Clever!) makes it taste awful; a metal head and a handle; it's still chewy (a stretchy strand); tiny teeth break
// the fibres (Genius!); now it tears into pieces, so a smooth side flattens it; the greasy handle slips and knocks him out (he is
// zipped into a sleeping bag); a rubber grip; now you can beat your friend's meat all day.
// Props from the same models: the country table, the cutting board, the barbecue grill, the firewood, the garden rock, the
// sleeping bag. Code-built: the tenderizer stages, the steak (dents, pieces, flattening), the patio (engine/meat790.js).
// Colour vs monochrome (engine/colormono.js): a grey freeze on "Clever!" with only the rock in colour, a sickly green world on the
// taste, colour bursting out of the teeth on "Genius!", a grey world around the knock-out.
// AAA VFX (engine/vfxkit): two impact frames (the finger crack, the head hit), shockwaves on the strikes, a weapon trail and speed
// lines on the slipping swing (engine/actionfx.js), metal glints, meat bits, stink wisps, Zzz.
// Ghosting: every discrete change (a prop appearing, a stage, an impact frame, a colour beat) is decided on the frame's own time,
// not the motion-blur sub-frame's, so a sub-frame never blends two states into a see-through double.
// Timings: build/ep790/timeline.json (tools/ep790/prep.py: the reference's word times).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX, weaponTrail } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF721, pf } from '../engine/dryer721.js';
import { loadVillagers, makeVillager, talkEnvelope, blinkEyes, hopAt, loadProp } from '../engine/acnh.js';
import { patioSet, mallet, steak, bits, zzz, meatString } from '../engine/meat790.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const YOU = 'farm_lt_teddy', PAL = 'rolf';
const ENV = { ...DAY, ...P({ top: '#3f86e0', horizon: '#c6e0f6', haze: '#d4e6f2', sunColor: '#fff0d8', hemiSky: '#d6eaff', hemiGround: '#a8a296' }),
  sunDir: v3(0.42, 0.74, 0.55), sunI: 3.0, sunDisc: 0, hemiI: 1.0, amb: 0.2, envI: 0.5, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.14, contrast: 1.04,
  clarity: 0.3, bounce: 0.45, fogNear: 300, fogFar: 1600, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep721) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, side, T, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * QS, b = c.J.fa * QS, S0 = arm.getWorldPosition(v3());
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS, foot: c.hipY * QS - (c.J.thigh + c.J.shin) * QS }; }
function legs(c, ph, amp) {
  const m = c.m, s = Math.sin(ph);
  c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp;
  c.knee[0].rotation.x = Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = Math.max(0, Math.cos(ph)) * amp * 1.1;
  c.hips.position.y = (m.foot + m.thigh + m.shin + Math.abs(Math.cos(ph)) * amp * 0.12) / QS;
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };

// ---- the timeline (seconds; the reference's word times and its sound hits) ----
const T = {
  beg: [0, 0.97], turn: [0.97, 1.3],
  punch: [2.31, 2.77, 3.09, 3.60, 4.54, 4.99, 5.52, 6.30], crack: 6.30,
  grabRock: [7.42, 7.78], rock: [8.42, 9.10, 9.70], freeze: [9.86, 10.6], freezeT: 9.5,
  setRock: [10.62, 10.95], lean: [10.75, 11.2], chew: [11.25, 12.1], yuck: 12.22,
  rockOut: [13.45, 13.85], headIn: [14.3, 14.62], handleIn: [15.05, 15.4],
  pull: [16.3, 17.4], teethIn: [19.26, 20.05], teeth: [20.70, 21.19], genius: 22.1, burst: [22.22, 22.7],
  tear: [23.73, 24.72], smoothRot: [25.45, 26.2], smoothIn: [26.45, 26.8], flat: 27.22,
  windup: [28.62, 29.55], release: 29.86, hit: 30.22, fall: [30.24, 30.62], bag: [31.55, 32.0],
  gripIn: [33.55, 33.85], squeeze: [33.9, 34.2], allday: [34.73, 35.15, 35.57, 35.99, 36.41], end: 36.66,
};
const TABLE_H = 2.6;
const YP = v3(-0.55, 0, -2.25);          // you, behind the table, facing +z
const PP = v3(-4.7, 0, 0.75);             // the tiger, at the table's left end
const PLATE = v3(-2.6, 0, 0.62);         // the cake stand he tastes from
const ROCK0 = v3(-2.05, 0, -0.55);        // the rock's place on the table
const SWAP = v3(1.55, 0, 0.35);           // where the rock becomes the tenderizer (the insert)

// the frame's own time: sub-frames (motion blur) sample earlier times; discrete changes key off this
const FT = () => W.ft;
const after = (t0) => W.ft >= t0;

// a strike curve: the hand's height between `up` (0) and the contact (1) around each hit time
function strikeK(t, hits, fall = 0.1, rise = 0.2) {
  let k = 0;
  for (const h of hits) {
    if (t >= h - fall && t < h) k = Math.max(k, easeInOut(clamp((t - (h - fall)) / fall)) ** 1.6);
    else if (t >= h && t < h + rise) k = Math.max(k, 1 - easeOut(clamp((t - h) / rise)));
  }
  return k;
}
// the mallet lying on a surface at height y0: the head's centre over `at`, the handle running off along `dir`, its grip end touching
function restOn(m, at, y0, dir) {
  const hy = y0 + m.hs / 2 + 0.035, gy = y0 + 0.09, dy = hy - gy, run = Math.sqrt(m.L * m.L - dy * dy);
  const d = dir.clone().setY(0).normalize(), head = at.clone().setY(hy), grip = head.clone().addScaledVector(d, run).setY(gy);
  orientMallet(m, grip, head, v3(0, 1, 0));
}
const lastHit = (t, hits) => { let r = -1e9; for (const h of hits) if (t >= h) r = h; return r; };

// ---- the tenderizer's stage at t ----
function malletState(t) {
  const st = { head: false, handle: false, teeth: false, smooth: false, grip: false };
  if (!after(T.headIn[0])) return st;
  st.head = true; st.headIn = (t - T.headIn[0]) / (T.headIn[1] - T.headIn[0]);
  if (after(T.handleIn[0])) { st.handle = true; st.handleIn = (t - T.handleIn[0]) / (T.handleIn[1] - T.handleIn[0]); }
  if (after(T.teethIn[0])) { st.teeth = true; st.teethIn = (t - T.teethIn[0]) / (T.teethIn[1] - T.teethIn[0]); }
  if (after(T.smoothIn[0])) { st.smooth = true; st.smoothIn = (t - T.smoothIn[0]) / (T.smoothIn[1] - T.smoothIn[0]); }
  if (after(T.gripIn[0])) { st.grip = true; st.gripIn = (t - T.gripIn[0]) / (T.gripIn[1] - T.gripIn[0]); }
  // glints: on each new part
  let gl = 0;
  for (const a of [T.headIn[1], T.handleIn[1], T.teethIn[1] - 0.1, T.smoothIn[1], T.gripIn[1], T.genius + 0.1]) gl = Math.max(gl, Math.exp(-(((t - a - 0.12) / 0.16) ** 2)));
  st.glint = gl; st.glintRot = t * 2;
  return st;
}

// orient the mallet: grip at `hand`, head centre toward `headP`, the strike face +z toward `faceDir`
function orientMallet(m, hand, headP, faceDir) {
  const y = headP.clone().sub(hand).normalize();
  const z = faceDir.clone().addScaledVector(y, -faceDir.dot(y)); if (z.lengthSq() < 1e-6) z.set(0, 0, 1); z.normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  m.quaternion.setFromRotationMatrix(_m4.makeBasis(x, y, z)); m.position.copy(hand);
}
// a swing in the vertical plane through the hand along d0 (horizontal unit): theta 0 = level, + = up
function swingHead(hand, d0, L, th) { return hand.clone().addScaledVector(d0, L * Math.cos(th)).add(v3(0, L * Math.sin(th), 0)); }
function swingFace(d0, th, sg = 1) { return d0.clone().multiplyScalar(Math.sin(th) * sg).add(v3(0, -Math.cos(th) * sg, 0)); }

// ---- you ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true;
  place(c, YP.clone(), 0); legs(c, 0, 0);
  const s = W.ws, o = 1 - s;                       // s: the working arm (screen left, toward him), o: the other
  const ST = W.steakTop, sx = W.steak.position.x, sz = W.steak.position.z;
  let hand = null, other = null, fc = 'neutral', look = palHead(), lean = 0.1;
  const m = W.mal; let mVis = false, rockHeld = false;
  const ft = FT();
  const d0 = v3(0.25, 0, 1).normalize();          // the strike direction: from the hand toward the steak, forward
  const L = m.L;
  // A-B: watching him beg
  if (t < 1.94) { hand = null; other = null; fc = t < 1.0 ? 'skeptic' : 'neutral'; }
  // C-D: punches
  else if (t < T.grabRock[0]) {
    const k = strikeK(t, T.punch, 0.09, 0.2);
    const up = v3(sx - 0.15, ST + 1.35, sz - 0.55), dn = v3(sx - 0.05, ST + 0.16, sz - 0.05);
    hand = lp3(up, dn, k);
    if (t < T.punch[0] - 0.1) hand = lp3(side(c, s, 1.3, 2.5, 0.4), up, smooth(1.94, T.punch[0] - 0.1, t));
    if (t > T.crack) { const r = smooth(T.crack, T.crack + 0.16, t); const shake = Math.sin((t - T.crack) * 38) * 0.18 * (1 - smooth(T.crack + 0.3, 7.3, t));
      hand = lp3(dn, v3(sx - 1.0, ST + 1.7 + shake, sz - 1.0), r).add(v3(shake, 0, 0)); }
    fc = t < T.punch[4] ? 'focused' : t < T.crack ? 'nervous' : t < T.crack + 0.9 ? 'scream' : 'shocked';
    look = t > T.crack ? hand.clone() : v3(sx, ST, sz);
    lean = 0.18;
  }
  // E: grab the rock, pound with it
  else if (t < T.setRock[0]) {
    const up = v3(sx - 0.2, ST + 1.9, sz - 0.55), dn = v3(sx - 0.05, ST + 0.72, sz - 0.1);
    if (t < T.grabRock[1]) hand = lp3(v3(sx - 1.0, ST + 1.7, sz - 1.0), W.rock0Top, smooth(T.grabRock[0], T.grabRock[1], t));
    else if (t < 8.1) hand = lp3(W.rock0Top, up, smooth(T.grabRock[1], 8.1, t));
    else hand = lp3(up, dn, strikeK(t, T.rock, 0.1, 0.24));
    rockHeld = t >= T.grabRock[1];
    fc = t < 8.2 ? 'focused' : 'smug'; look = v3(sx, ST, sz); lean = 0.2;
  }
  // G..: sets the rock down (out of shot), then idle; then the tenderizer in hand
  else if (t < T.teethIn[0] - 1.3) {
    hand = t < T.setRock[1] ? lp3(v3(sx - 0.2, ST + 1.6, sz - 0.55), v3(SWAP.x - 0.6, TABLE_H + 0.7, SWAP.z - 0.6), smooth(T.setRock[0], T.setRock[1], t)) : null;
    rockHeld = t < T.setRock[1];
    if (!hand) other = null;
    fc = t < T.yuck ? 'neutral' : t < 13 ? 'surprised' : 'focused';
  } else if (t < T.teeth[0] - 0.5) {                 // H2: holding it up (the teeth arrive)
    hand = side(c, s, 1.15, 3.55, 1.55); mVis = true;
    orientMallet(m, hand, hand.clone().add(v3(0.08, L, 0.1)), v3(0, 0, 1));
    fc = 'smug'; look = m.headC();
  } else if (t < T.smoothRot[0] - 0.3 || (t >= T.flat - 0.3 && t < T.windup[0])) {   // strikes with the teeth / the smooth side
    const isFlat = t >= T.flat - 0.3;
    const hits = isFlat ? [T.flat] : [...T.teeth, ...T.tear];
    const k = strikeK(t, hits, 0.12, 0.28), th = lerp(1.25, -0.08, k);
    const dn = v3(sx - 0.55, ST + 0.5, sz - 1.5);
    hand = dn.clone().add(v3(0, 0.45 * (1 - k), -0.15 * (1 - k)));
    if (t > T.teeth[1] + 0.3 && t < T.tear[0] - 0.45) { const g = smooth(T.teeth[1] + 0.3, T.genius, t) * (1 - smooth(22.85, T.tear[0] - 0.45, t)); hand.lerp(side(c, s, 1.2, 4.6, 1.3), g); }
    mVis = true;
    const head = swingHead(hand, d0, L, th);
    orientMallet(m, hand, head, swingFace(d0, th, isFlat ? -1 : 1));
    fc = t > T.genius - 0.2 && t < T.tear[0] - 0.3 ? 'grin' : t > T.tear[0] && t < T.smoothRot[0] ? 'shocked' : 'focused';
    look = v3(sx, ST, sz); lean = 0.2;
  } else if (t < T.windup[0]) {                     // M: turning it to the other side; the smooth plate arrives
    hand = side(c, s, 1.15, 3.55, 1.55); mVis = true;
    const rot = Math.PI * easeInOut(smooth(T.smoothRot[0], T.smoothRot[1], t));
    orientMallet(m, hand, hand.clone().add(v3(0.08, L, 0.1)), v3(Math.sin(rot), 0, Math.cos(rot)));
    fc = 'focused'; look = m.headC();
  } else if (t < T.release) {                       // N: the big swing: up, over, and it slips
    const wu = easeInOut(smooth(T.windup[0], T.windup[1], t)), fw = easeOut(smooth(T.windup[1], T.release, t));
    const th = lerp(lerp(0.3, 1.9, wu), 0.15, fw);
    hand = lp3(lp3(v3(sx - 0.6, ST + 0.95, sz - 1.4), v3(sx - 0.9, ST + 2.6, sz - 1.9), wu), v3(sx - 1.6, ST + 1.2, sz - 0.6), fw);
    mVis = true;
    const dd = lp3(d0, v3(-0.9, 0, 0.45).normalize(), fw).normalize();
    orientMallet(m, hand, swingHead(hand, dd, L, th), swingFace(dd, th, 1));
    fc = t < T.windup[1] ? 'smug' : 'focused'; look = v3(sx, ST, sz); lean = 0.15 - 0.15 * wu + 0.3 * fw;
  } else if (t < T.gripIn[0] - 0.75) {              // empty-handed: the follow-through, then horror
    const f = smooth(T.release, T.release + 0.25, t);
    hand = lp3(v3(sx - 1.6, ST + 1.2, sz - 0.6), v3(sx - 2.1, ST + 0.9, sz - 0.1), f);
    if (t > T.hit + 0.6) hand = lp3(hand, side(c, s, 1.15, 4.5, 1.1), smooth(T.hit + 0.6, T.hit + 0.9, t));
    fc = t < T.hit ? 'surprised' : 'shocked'; look = W.malFly ? W.malFly.clone() : palHead(); lean = 0.25;
  } else if (t < T.allday[0] - 0.35) {              // O: the grip
    hand = side(c, s, 1.15, 3.55, 1.55); mVis = true;
    orientMallet(m, hand, hand.clone().add(v3(0.08, L, 0.1)), v3(0, 0, 1));
    fc = t > T.squeeze[0] ? 'grin' : 'focused'; look = m.headC();
  } else {                                           // P: all day
    const k = strikeK(t, T.allday, 0.11, 0.22), th = lerp(1.15, -0.08, k);
    hand = v3(sx - 0.55, ST + 0.5 + 0.4 * (1 - k), sz - 1.5 - 0.12 * (1 - k)); mVis = true;
    orientMallet(m, hand, swingHead(hand, d0, L, th), swingFace(d0, th, 1));
    fc = 'laugh'; look = v3(sx, ST, sz); lean = 0.2;
  }
  c.torso.rotation.x = lean;
  if (hand) reach(c, s, hand, v3(c.sx[s] * 0.6, -1, -0.2)); else c.arms[s].rotation.z = 0.1 * c.sx[s];
  if (other) reach(c, o, other, v3(c.sx[o] * 0.6, -1, 0)); else c.arms[o].rotation.z = 0.1 * c.sx[o];
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.2, { closed: fc === 'scream' && false });
  // the hand's true position (the elbow chain), for the mallet grip and the rock
  c.root.updateMatrixWorld(true);
  const hp = c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0));
  W.handPos = hp;
  // the tenderizer in the hand: re-anchored on the real hand so it never floats off the grip
  if (mVis) { const off = hp.clone().sub(m.position); m.position.add(off); }
  W.malInHand = mVis;
  W.rockHeld = rockHeld;
}

// ---- the tiger ----
function posePal(t) {
  const v = W.pal, ft = FT();
  let pos = PP.clone(), yaw = Math.PI / 2, clip = 'idle', ct = t, eyes = blinkEyes(t, 3), talk = 0, fxo = {};
  if (t < T.beg[1]) {                                // A: begs at the camera: hands together, little hops
    yaw = 0.15; clip = 'clap'; ct = t * 0.8; eyes = blinkEyes(t, 3, 'sad');
    fxo = { hop: hopAt(t, 0.35, 0.3, 0.08), hopHeight: 0.12, lean: 0.12 };
  } else if (t < 1.94) {                             // B: turns to the steak and points
    yaw = lerp(0.15, Math.PI / 2, easeInOut(smooth(T.turn[0], T.turn[1], t))); clip = 'point'; ct = t - T.turn[0];
  } else if (t < T.lean[0]) {                        // C-F: watching
    clip = 'idle'; eyes = t > T.crack && t < T.crack + 0.8 ? 'wide' : blinkEyes(t, 3);
    if (t > T.crack && t < T.crack + 1.2) { clip = 'shock'; ct = t - T.crack; }
  } else if (t < 15.9) {                             // G: tastes from the stand
    pos = v3(W.tasteX, 0, 0.62);
    const ln = smooth(T.lean[0], T.lean[1], t) * (1 - smooth(T.yuck - 0.05, T.yuck + 0.25, t));
    fxo = { lean: 0.1 * ln };
    talk = t > T.chew[0] && t < T.chew[1] ? talkEnvelope(t, [T.chew[0], T.chew[1]], { rate: 5, seed: 4 }) : 0;
    eyes = t > T.chew[0] && t < T.yuck ? 'happy' : t >= T.yuck ? 'squint' : blinkEyes(t, 3);
    if (t >= T.yuck) { clip = 'shock'; ct = t - T.yuck; talk = t < T.yuck + 0.5 ? 0.9 : 0.2; fxo = { lean: -0.12 * smooth(T.yuck, T.yuck + 0.2, t), squash: [1, 1 - 0.06 * Math.sin(clamp((t - T.yuck) / 0.4) * Math.PI)] }; }
  } else if (t < T.genius - 0.15) {                  // I: chewy: pulls his head back, the strand stretches
    pos = v3(W.tasteX, 0, 0.62);
    const p = smooth(T.pull[0], T.pull[1], t);
    fxo = { lean: lerp(0.1, -0.12, p) }; pos.x -= 0.7 * p;
    talk = 0.35 + 0.25 * Math.sin(t * 11) * (1 - p * 0.5);
    eyes = t < 17.3 ? 'squint' : 'half';
  } else if (t < T.windup[0]) {                      // K: Genius! (cheers), then watching
    pos = v3(W.tasteX, 0, 0.62);
    if (t < 23.2) { clip = 'cheer'; ct = t - T.genius; eyes = 'happy'; fxo = { hop: hopAt(t, T.genius + 0.25, 0.32, 0.08), hopHeight: 0.14 }; }
    else { eyes = t > T.tear[0] && t < T.tear[0] + 0.8 ? 'wide' : blinkEyes(t, 3); }
  } else {                                           // N: knocked flat
    pos = v3(W.tasteX, 0, 0.62);
    eyes = t < T.hit ? 'happy' : 'shut';
    if (t >= T.hit) {
      const f = easeInOut(clamp((t - T.fall[0]) / (T.fall[1] - T.fall[0])));
      const b = t > T.fall[1] ? Math.exp(-(t - T.fall[1]) * 9) * Math.abs(Math.sin((t - T.fall[1]) * 18)) * 0.1 : 0;
      // spun round to face the camera, he topples onto his side (head away from the table): his tail lies flat on the ground
      clip = 'shock'; ct = Math.min(t - T.hit, 0.25);
      yaw = lerp(Math.PI / 2, 0, easeOut(clamp((t - T.hit) / 0.3)));
      fxo = { tilt: -(Math.PI / 2 - 0.03) * f ** 1.4 + b };
      pos.x -= 0.25 * f;
    }
  }
  v.root.position.copy(pos); v.root.rotation.y = yaw;
  v.body(clip, ct, clip === 'shock' ? { loop: false } : undefined).fx(fxo).face({ eyes, talk });
  // lying: lift so his back rests on the ground, not under it
  if (t >= T.hit) v.model.position.y += W.lieLift * easeInOut(clamp((t - T.fall[0]) / (T.fall[1] - T.fall[0])));
  v.root.updateMatrixWorld(true);
  void ft;
}
const palHead = () => { W.pal.root.updateMatrixWorld(true); return W.palHeadBone.getWorldPosition(v3()); };
const palMouth = () => { W.pal.root.updateMatrixWorld(true); return W.palMouthBone.getWorldPosition(v3()); };

// ---- props over time ----
function propsAt(t) {
  const ft = FT();
  // the steak: dents after the teeth, torn by the first tear strike, whole again for the flattening (a cut), flattened
  const sk = W.steak;
  const hitSq = (hits, d = 0.25) => { const h = lastHit(t, hits); return t - h < d ? Math.sin(clamp((t - h) / d) * Math.PI) * Math.exp(-(t - h) * 6) : 0; };
  const fresh = ft >= T.flat - 0.6;
  const tearK = fresh ? 0 : ft >= T.tear[0] ? Math.max(0.001, smooth(T.tear[0], T.tear[0] + 0.45, t)) : 0;
  sk.set({ dents: ft >= T.teeth[0] && !fresh, tear: tearK, hop: ft >= T.tear[1] && !fresh ? clamp((t - T.tear[1]) / 0.45) : 0,
    flat: fresh ? smooth(T.flat, T.flat + 0.14, t) : 0,
    squash: Math.max(hitSq(T.punch.slice(0, 7), 0.22) * 0.8, hitSq(T.rock, 0.25), hitSq(T.teeth, 0.25) * 0.8, ft >= T.allday[0] - 0.3 ? hitSq(T.allday, 0.22) * 0.5 : 0) });
  // the rock: on the table, in the hand, set down at SWAP, then lifted out of the insert
  const rk = W.rock;
  rk.visible = ft < T.rockOut[1];
  if (W.rockHeld) { rk.position.copy(W.handPos).add(v3(0, -0.7, 0)); rk.rotation.set(0, 0.6, 0); }
  else if (ft < T.grabRock[1]) { rk.position.copy(ROCK0).setY(TABLE_H); rk.rotation.set(0, 0.6, 0); }
  else { const u = smooth(T.rockOut[0], T.rockOut[1], t); rk.position.copy(SWAP).add(v3(-0.55, 0, 0)).setY(TABLE_H + 6 * u * u); rk.rotation.set(0, 0.6 + u * 2, u * 1.5); }
  // the tenderizer: lying on the table in the insert, then in the hand, flying, on the ground, then in the hand again
  const m = W.mal, st = malletState(t);
  W.malFly = null;
  if (W.malInHand) { m.visible = true; }
  else if (ft >= T.headIn[0] && ft < T.release) {                 // on the table (the swap insert and until he picks it up)
    m.visible = true; restOn(m, SWAP.clone().add(v3(-0.2, 0, -0.15)), TABLE_H, v3(0.8, 0, 0.6));
  } else if (ft >= T.release && ft < T.gripIn[0] - 0.75) {         // flying at his head, then on the ground by him
    m.visible = true;
    const p0 = W.relPos, p1 = W.hitPos, fly = clamp((t - T.release) / (T.hit - T.release));
    if (t < T.hit) {
      const p = lp3(p0, p1, fly); p.y += 0.9 * 4 * fly * (1 - fly);
      m.position.copy(p).add(v3(0, -m.L / 2, 0)); m.rotation.set(0, 0, 0); m.rotateZ(-fly * 9.4); W.malFly = p;
      m.position.copy(p).sub(v3(0, m.L / 2, 0).applyQuaternion(m.quaternion));
    } else {
      const a = t - T.hit, land = 0.42, u = clamp(a / land);
      // bounces off his head and lands by him: the spin eases into its rest pose (head on the ground, the grip end touching)
      const p = lp3(p1, W.malRestC, u); p.y += 2.2 * u * (1 - u); p.x += 1.0 * Math.sin(Math.PI * u);   // arcs out to his right, clear of his body as he falls
      const qs = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -9.4 - 7 * a));
      m.quaternion.copy(qs).slerp(W.malRestQ, easeOut(u));
      if (a > land) { m.quaternion.copy(W.malRestQ); p.copy(W.malRestC); }
      m.position.copy(p).sub(v3(0, m.L / 2, 0).applyQuaternion(m.quaternion));
      W.malFly = p;
    }
  } else m.visible = false;
  m.set(st);
  // the sleeping bag: slides up over him from his feet
  const bg = W.bag, bu = smooth(T.bag[0], T.bag[1], t);
  bg.visible = ft >= T.bag[0];
  if (bg.visible) { bg.position.copy(W.bagHome).add(v3(2.6 * (1 - bu), 0, 0)); bg.scale.set(W.bagS.x * lerp(0.35, 1, bu), W.bagS.y, W.bagS.z); }
  // the meat strand (the chewy beat)
  const ms = W.strand;
  ms.visible = ft >= 15.9 && ft < T.genius - 0.15;
  if (ms.visible) { const a = palMouth().add(v3(0.12, -0.1, 0)), b = W.biteTop.clone(); const d = a.distanceTo(b); const e = b.clone().add(v3(-0.24, -0.05, 0)); ms.setEnds(a, e, -0.06 - 0.04 * d, 0.09); }
  // the bite on the stand: there until the strand's end
  W.bite.visible = true;
}

// ---- particles: meat bits, finger sparks, stink, dust, glints ----
function particles(t) {
  const bl = [], sl = [], ST = W.steakTop, sp = W.steak.position;
  const burst = (t0, n, at, sp0, col, size, floor, seed) => { if (t < t0 || t > t0 + 1.2) return; for (let j = 0; j < n; j++) { const a = R(seed + j) * 6.283, e = 0.4 + R(seed + j + 50) * 0.9; bl.push({ t0, pos: at.clone(), vel: v3(Math.cos(a) * sp0 * Math.cos(e), sp0 * Math.sin(e) * 1.4, Math.sin(a) * sp0 * Math.cos(e)), dur: 1.1, size, color: col[j % col.length], floor }); } };
  const top = v3(sp.x, ST, sp.z);
  T.punch.slice(0, 7).forEach((h, i) => burst(h, 6, top, 2.4, ['#c0303a', '#e7b0aa'], 0.9, ST - 0.2, 100 + i * 17));
  T.rock.forEach((h, i) => burst(h, 10, top, 3.0, ['#b02a36', '#8a6a4a', '#e7b0aa'], 1.1, ST - 0.2, 300 + i * 19));
  T.teeth.forEach((h, i) => burst(h, 16, top, 3.4, ['#c0303a', '#ffd0c8', '#9a1e2c'], 0.8, ST - 0.2, 500 + i * 23));
  T.tear.forEach((h, i) => burst(h, 12, top, 3.6, ['#c0303a', '#ffd0c8'], 1.0, ST - 0.2, 700 + i * 29));
  burst(T.flat, 10, top, 3.2, ['#c0303a', '#ffd0c8'], 0.9, ST - 0.2, 900);
  if (t > T.allday[0] - 0.2) T.allday.forEach((h, i) => burst(h, 6, top, 2.6, ['#c0303a', '#ffd0c8'], 0.8, ST - 0.2, 1100 + i * 13));
  // the spit (the yuck)
  if (t > T.yuck + 0.05 && t < T.yuck + 1.3) { const m = W.yuckMouth; for (let j = 0; j < 9; j++) bl.push({ t0: T.yuck + 0.08 + j * 0.02, pos: m.clone(), vel: v3(-1.8 - R(j + 40) * 2, 1.5 + R(j + 41) * 2, (R(j + 42) - 0.5) * 2), dur: 1.2, size: 0.9, color: j % 2 ? '#7a4a3a' : '#c0303a', floor: 0 }); }
  // the finger crack: white-hot chips
  burst(T.crack, 12, top.clone().add(v3(0, 0.2, 0)), 4.0, ['#ffffff', '#ffe9a0'], 0.6, ST - 0.2, 1300);
  W.bits.set(t, bl);
  // stink: green wisps off the stand while he tastes the rock-beaten meat
  const emit = (t0, t1, rate, fn) => { const a = Math.max(t0, t - 2.5), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) sl.push(fn(k / rate, k)); };
  emit(T.chew[0] - 0.3, 12.95, 10, (t0, k) => ({ t0, pos: W.biteTop.clone().add(v3((R(k) - 0.5) * 0.6, 0.1, (R(k + 1) - 0.5) * 0.5)), vel: v3((R(k + 2) - 0.5) * 0.5, 0.6, (R(k + 3) - 0.5) * 0.5), rise: 1.1, size: 0.7, grow: 1.8, dur: 1.6, color: k % 2 ? '#8fbf3a' : '#6f9e2a', alpha: 0.5 }));
  // dust where he lands, where the rock lands, where the mallet lands
  for (let j = 0; j < 10; j++) sl.push({ t0: T.fall[1], pos: v3(W.lieHead.x + j * 0.45, 0.3, W.lieHead.z + (j % 3 - 1) * 0.8), vel: v3(Math.cos(j * 0.9) * 4, 1.0, Math.sin(j * 0.9) * 4), size: 1.5, dur: 1.0, color: '#d8d4cc', alpha: 0.55 });
  for (let j = 0; j < 6; j++) sl.push({ t0: T.hit + 0.42, pos: W.malRestC.clone().add(v3(0, 0.1, 0)), vel: v3(Math.cos(j) * 3, 0.8, Math.sin(j) * 3), size: 0.9, dur: 0.8, color: '#d8d4cc', alpha: 0.5 });
  W.smoke.set(t, sl);
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const sp = () => W.steak.position, ST = () => W.steakTop;
  // A: him begging (medium: knees to headroom)
  add('beg', 0, (u) => ({ pos: v3(PP.x + 0.9, 3.3, PP.z + 9.6 - u * 0.8), look: v3(PP.x + 0.3, 2.4, PP.z), fov: 50 }));
  // B: two-shot: him and you behind the table
  add('table', 0.97, (u) => ({ pos: v3(-2.3 + u * 0.3, 4.6, 14.5 - u * 0.4), look: v3(-2.3, 2.9, -0.6), fov: 52 }));
  // C: the insert: your fist and the steak
  add('punch', 1.94, (u) => ({ pos: v3(sp().x + 2.6, ST() + 2.3, sp().z + 6.2 - u * 0.3), look: v3(sp().x - 0.3, ST() + 0.7, sp().z - 0.6), fov: 44 }));
  // D: you behind the table, him at the edge
  add('hard', 3.95, (u) => ({ pos: v3(-0.6, 4.6, 11.0 - u * 0.6), look: v3(-0.9, 3.5, -1.1), fov: 52 }));
  // E: with the rock (a little closer)
  add('rock', 7.95, (u) => ({ pos: v3(-0.5, 4.6, 9.0 - u * 0.5), look: v3(-0.8, 3.6, -1.0), fov: 50 }));
  // F: Clever! (a grey freeze, the rock in colour, a push in)
  add('clever', T.freeze[0], (u) => ({ pos: v3(-0.5, 4.5, 8.4 - u * 1.4), look: v3(-0.8, 3.7, -1.0), fov: 48 }));
  // G: him tasting
  add('taste', T.freeze[1], (u) => ({ pos: v3(-2.0 + u * 0.2, 4.1, 8.2 - u * 0.4), look: v3(-3.6, 3.0, 0.4), fov: 50 }));
  // H: the insert: the rock becomes a metal head and a handle
  add('swap', 12.9, (u) => ({ pos: v3(SWAP.x + 0.7 - u * 0.2, TABLE_H + 2.2, SWAP.z + 5.6 - u * 0.4), look: v3(SWAP.x + 0.5, TABLE_H + 0.4, SWAP.z - 0.1), fov: 46 }));
  // I: him, chewy (the strand)
  add('chewy', 15.9, (u) => ({ pos: v3(-4.0 - u * 0.3, 3.7, 8.6 - u * 0.4), look: v3(-4.1 - u * 0.3, 3.1, 0.4), fov: 46 }));
  // J1: the insert: the teeth appear (the tenderizer held up, the shoulder beside it)
  add('teeth', 18.0, (u) => { const h = W.mal.headC(); return { pos: h.clone().add(v3(0.4, -0.15, 4.1 - u * 0.4)), look: h.clone().add(v3(0, -0.35, 0)), fov: 44 }; });
  // J2: the strike: the dents
  add('strike', T.teeth[0] - 0.42, (u) => ({ pos: v3(sp().x + 2.4, ST() + 2.2, sp().z + 6.0 - u * 0.3), look: v3(sp().x - 0.3, ST() + 0.6, sp().z - 0.5), fov: 44 }));
  // K: Genius! (wide two-shot, the colour bursts out of the teeth)
  add('genius', 22.0, (u) => ({ pos: v3(-2.3, 4.8, 15.5 - u * 0.8), look: v3(-2.3, 3.0, -0.6), fov: 52 }));
  // L: the tear
  add('tear', 23.0, (u) => ({ pos: v3(sp().x + 2.2, ST() + 2.8, sp().z + 6.0 - u * 0.4), look: v3(sp().x - 0.2, ST() + 0.4, sp().z - 0.4), fov: 44 }));
  // M: the insert: the smooth side
  add('smooth', 25.35, (u) => { const h = W.mal.headC(); return { pos: h.clone().add(v3(0.5, -0.1, 4.1 - u * 0.4)), look: h.clone().add(v3(0, -0.35, 0)), fov: 44 }; });
  // M2: flattening
  add('flat', T.flat - 0.3, (u) => ({ pos: v3(sp().x + 2.4, ST() + 2.2, sp().z + 6.0 - u * 0.3), look: v3(sp().x - 0.3, ST() + 0.6, sp().z - 0.5), fov: 44 }));
  // N: wide: the swing, the slip, the knock-out
  add('swing', 28.02, (u) => ({ pos: v3(-2.6, 5.0, 19.5 - u * 0.9), look: v3(-2.8, 2.7, -0.4), fov: 54 }));
  // N2: low, by him: the sleeping bag
  add('sleep', 31.45, (u) => ({ pos: v3(W.lieHead.x + 1.2, 2.5, W.lieHead.z + 10.2 - u * 0.5), look: v3(W.lieHead.x + 1.9, 1.0, W.lieHead.z), fov: 52 }));
  // O: the insert: the rubber grip
  add('grip', 32.9, (u) => { const h = W.mal.localToWorld(v3(0, W.mal.L * 0.42, 0)); return { pos: h.clone().add(v3(0.35, 0.1, 3.6 - u * 0.3)), look: h, fov: 44 }; });
  // P: all day: him asleep in the foreground, you pounding away
  add('allday', T.allday[0] - 0.35, (u) => ({ pos: v3(-3.9 + u * 0.3, 4.0, 20.5 - u * 0.6), look: v3(-3.8 + u * 0.3, 2.4, -0.4), fov: 56 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome (decided on the frame's time) ----
function colourAt(t) {
  const cm = W.cm, ft = FT();
  if (ft >= T.freeze[0] && ft < T.freeze[1]) return cm.set({ mono: 1, contrast: 1.3, only: [W.rock], keepSat: 1.4 });
  if (ft >= T.yuck && ft < 12.9) return cm.set({ mono: 0.75, tint: '#a8d860', tintAmt: 0.7, contrast: 1.15, only: [W.pal.root], keepSat: 1.1 });
  if (ft >= T.genius && ft < T.burst[1] + 0.25) {
    const b = ft >= T.burst[0] ? { at: W.mal.headC(), r: 1.7 * easeOut(clamp((t - T.burst[0]) / (T.burst[1] - T.burst[0]))), soft: 0.12, ring: 0.4, ringColour: '#9fe8ff' } : undefined;
    return cm.set({ mono: 1, contrast: 1.25, only: [W.mal], keepSat: 1.35, burst: b });
  }
  if (ft >= T.hit && ft < T.hit + 0.55) return cm.set({ mono: 1, contrast: 1.35, only: [W.mal, W.pal.root], keepSat: 1.3 });
  return cm.set({ mono: 0 });
}

function vfx(t, cam) {
  const im = W.impact.uniforms, ft = FT(); K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  // impact frames (2 frames at 60 fps each), keyed to the frame time so every sub-frame of that frame agrees
  if (ft >= T.crack && ft < T.crack + 2 / 60) { im.uImpactMode.value = 3; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, v3(W.steak.position.x, W.steakTop + 0.2, W.steak.position.z), cam); }
  if (ft >= T.hit && ft < T.hit + 2 / 60) { im.uImpactMode.value = 1; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, W.hitPos, cam); }
  // shockwaves on the strikes
  const top = v3(W.steak.position.x, W.steakTop, W.steak.position.z);
  const sw = (t0, d, s, at) => { const p = K.remap(t, t0, t0 + d); if (p > 0 && p < 1) { im.uShockwaveProgress.value = p; im.uShockwaveStrength.value = s * (1 - p); K.setImpactTargetWorldPos(W.impact, at, cam); } };
  for (const h of T.rock) sw(h, 0.45, 0.035, top);
  for (const h of T.teeth) sw(h, 0.5, 0.045, top);
  sw(T.tear[0], 0.5, 0.05, top); sw(T.flat, 0.5, 0.05, top);
  sw(T.crack, 0.45, 0.05, top); sw(T.hit, 0.6, 0.07, W.hitPos);
  im.uChroma.value = 0;   // no RGB split: it reads as a ghosted double image
  // anime lines: speed lines along the slipping mallet, focus lines on the hit and the crack (an overlay: first sub-frame only)
  const sh = W.shotName;
  const fly = ft > T.release && ft < T.hit && sh === 'swing';
  W.afx.set(ft, { streak: fly ? 0.8 : 0, angle: 0.25, focus: (ft > T.hit && ft < T.hit + 0.4 && sh === 'swing') ? 0.9 * (1 - (ft - T.hit) / 0.4) : (ft > T.crack && ft < T.crack + 0.35 && sh === 'hard') ? 0.7 : 0, cx: 0.5, cy: 0.48 });
  // the swing's weapon trail: the head's path sampled at earlier times (re-poses you: run before the final pose)
  const tr = W.trail, sw0 = t > T.windup[1] - 0.05 && t < T.hit + 0.05;
  if (sw0) {
    const samples = [];
    for (let i = 0; i <= 10; i++) { const tt = t - i / 60; W.ftSave = W.ft; poseYou(tt); propsAt(tt); W.ft = W.ftSave; W.mal.updateMatrixWorld(true); samples.push({ base: W.mal.localToWorld(v3(0, W.mal.L - 0.3, 0)), tip: W.mal.localToWorld(v3(0, W.mal.L + 0.35, 0)) }); }
    tr.set(samples);
  } else tr.visible = false;
  // metal glint sprite is in the mallet (m.set)
}

function renderAt(t) {
  // the frame time: sub-frames sample t - shutter * i / N
  W.ft = ctx.sub && ctx.pro ? t + ctx.pro.shutter * ctx.sub.i / ctx.sub.N : t;
  const frozen = W.ft >= T.freeze[0] && W.ft < T.freeze[1];
  const ts = frozen ? T.freezeT : t;
  applyEnv(ctx, ENV);
  posePal(ts); poseYou(ts); propsAt(ts); W.scene.updateMatrixWorld(true);
  let sh = shotAt(W.shots, t); W.shotName = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(ts, cam);
  posePal(ts); poseYou(ts); propsAt(ts); particles(ts); W.scene.updateMatrixWorld(true);
  W.zz.set(t, W.lieHead.clone().add(v3(0.2, 1.1, 0.3)), W.ft >= T.bag[0] + 0.2 ? 1 : 0);
  colourAt(t);
  W.skyP.U.time.value = t;
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.crack, 0.35, 0.9), sk(T.hit, 0.45, 1.3), sk(T.tear[0], 0.25, 0.5), sk(T.flat, 0.25, 0.5), ...T.rock.map((h) => sk(h, 0.2, 0.35)), ...T.teeth.map((h) => sk(h, 0.22, 0.45)));
  const flash = W.ft > T.hit && W.ft < T.hit + 0.1 ? 0.22 : 0;
  const insert = ['punch', 'swap', 'teeth', 'strike', 'tear', 'smooth', 'flat', 'grip', 'clever'].includes(sh.name);
  frame(ctx, ts, sh, { steady: insert, shake, flash, flashColor: '#fff2d0', shadowSpan: sh.name === 'swing' || sh.name === 'genius' ? 60 : 35, capT: t, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep790', { look: 'pro', avatars: [YOU] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.1; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1400px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'laugh', 'blink']);
  await loadPF721(['olive-tree-3cb4a4']);
  W.set = patioSet(scene, pf);
  // sky: Ponlai clear-day plates (six turns 60 degrees apart)
  const plates = [];
  for (let i = 0; i < 6; i++) { try { plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: 1 }); } catch { /* not made */ } }
  W.skyP = seaSky(scene, plates, { gain: 1.0, sea: '#8d8a86', sky: '#7aa6d6' });
  // you
  U.skinGlow = 0.12;
  const c = makeCharacter({ avatar: YOU, alti: true, skin: '#f2c79a', caustic: false, scale: QS });
  scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); W.you = c; c.m = measure(c);
  U.skinGlow = 0.1;
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
  place(c, YP.clone(), 0); c.root.updateMatrixWorld(true);
  { const x = [0, 1].map((s) => c.arms[s].getWorldPosition(v3()).x); W.ws = x[0] < x[1] ? 0 : 1; }
  // the tiger
  await loadVillagers([PAL]);
  const youH = (() => { const b = new THREE.Box3().setFromObject(c.root); return b.max.y - b.min.y; })();
  W.pal = makeVillager(PAL, { height: 0.9 * youH }); scene.add(W.pal.root);
  W.palHeadBone = W.pal.model.getObjectByName('Head'); W.palMouthBone = W.pal.model.getObjectByName('Mouth') || W.palHeadBone;
  // the props (the villager models' furniture)
  W.table = await loadProp('ftr_country_table_m', { height: TABLE_H }); scene.add(W.table);
  { const b = new THREE.Box3().setFromObject(W.table); W.table.position.y -= b.min.y; W.table.position.x -= (b.min.x + b.max.x) / 2; W.table.position.z -= (b.min.z + b.max.z) / 2; W.tableBox = new THREE.Box3().setFromObject(W.table); }
  W.board = await loadProp('ftr_cuttingboard', { height: 0.38 }); W.board.scale.y = 0.62; W.board.position.set(-0.55, TABLE_H, -0.25); scene.add(W.board);
  W.boardTop = TABLE_H + new THREE.Box3().setFromObject(W.board).max.y - TABLE_H;
  W.steak = steak(); W.steak.position.set(-0.6, W.boardTop, -0.25); W.steak.rotation.y = 0.1; scene.add(W.steak); W.steakTop = W.boardTop + 0.24;
  W.rock = await loadProp('ftr_gardenrock', { height: 0.62 }); scene.add(W.rock);
  W.rock0Top = ROCK0.clone().setY(TABLE_H + 0.75);
  const grill = await loadProp('ftr_barbecuegrill', { height: 3.6 }); grill.position.set(7.6, 0, -4.5); grill.rotation.y = -0.5; scene.add(grill);
  const wood = await loadProp('ftr_firewood', { height: 1.0 }); wood.position.set(9.6, 0, -2.6); wood.rotation.y = 0.6; scene.add(wood);
  W.bag = await loadProp('ftr_sleepingbag', { height: 1 }); scene.add(W.bag);
  // the cake stand he tastes from, a bite of meat on it
  { const g = new THREE.Group(), wm = new THREE.MeshStandardMaterial({ color: '#f4f2ee', roughness: 0.25 });
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.08, 32), wm), stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.55, 20), wm), top = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.62, 0.08, 40), wm);
    foot.position.y = 0.04; stem.position.y = 0.36; top.position.y = 0.67; [foot, stem, top].forEach((m) => { m.castShadow = true; m.receiveShadow = true; g.add(m); });
    const bite = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 10), new THREE.MeshStandardMaterial({ color: '#b5333c', roughness: 0.45 })); bite.scale.set(1.3, 0.55, 1); bite.position.y = 0.78; bite.castShadow = true; g.add(bite);
    g.position.copy(PLATE).setY(TABLE_H); scene.add(g); W.stand = g; W.bite = bite; W.biteTop = PLATE.clone().setY(TABLE_H + 0.84); }
  // the tenderizer
  W.mal = mallet(); scene.add(W.mal); W.mal.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  // effects
  W.bits = bits(scene, 220); W.smoke = smoke(scene, 160); W.zz = zzz(scene, 5); W.strand = meatString(scene);
  W.trail = weaponTrail({ color: '#cfe4ff', n: 10 }); scene.add(W.trail);
  W.afx = installActionFX(ctx);
  // his skinned vertices in world space (his tail and his big head included), every 5th
  W.palVerts = () => { const X = [], Y = [], Z = []; W.pal.root.updateMatrixWorld(true);
    W.pal.model.traverse((o) => { if (!o.isSkinnedMesh || !(() => { let n = o; while (n) { if (!n.visible) return false; n = n.parent; } return true; })()) return; o.skeleton.update(); const p = o.geometry.attributes.position, vv = v3(); for (let i = 0; i < p.count; i += 5) { o.getVertexPosition(i, vv); o.localToWorld(vv); X.push(vv.x); Y.push(vv.y); Z.push(vv.z); } });
    return { X, Y, Z }; };
  const pc = (A, q) => { const a = [...A].sort((m, n) => m - n); return a[Math.floor(q * (a.length - 1))]; };
  // tasting: stand so the snout stops 0.2 short of the plate's rim (it overhangs the table's end; nothing of him crosses the table)
  W.tasteX = -4.75; W.lieLift = 0; W.ft = 0;
  { let worst = -1e9; for (const tt of [T.lean[1] + 0.2, T.chew[0] + 0.3, 11.9, 15.95, 16.3]) { posePal(tt); worst = Math.max(worst, pc(W.palVerts().X, 0.998)); }
    const rim = PLATE.x - 0.72; W.tasteX += rim - 0.1 - worst; }
  // the stand's plate just under his mouth, so the strand runs level over its rim
  { posePal(T.chew[0] + 0.3); const my = palMouth().y; const k = clamp((my - 0.14 - TABLE_H - 0.04) / 0.67, 0.35, 1.2);
    W.stand.scale.y = k; W.bite.scale.y = 0.55 / k; W.bite.position.y = 0.71 + 0.118 / k; W.biteTop = PLATE.clone().setY(TABLE_H + 0.71 * k + 0.24); W.plateTop = TABLE_H + 0.71 * k; }
  // where he lies, the lift that keeps his back on the ground, where the mallet hits and rests
  posePal(T.fall[1] + 0.5); W.pal.root.updateMatrixWorld(true);
  { const { X, Y, Z } = W.palVerts();
    W.lieLift = Math.max(0, -pc(Y, 0.01)) + 0.03;
    W.lieBox = new THREE.Box3(v3(pc(X, 0.01), pc(Y, 0.01), pc(Z, 0.01)), v3(pc(X, 0.99), pc(Y, 0.99), pc(Z, 0.99)));
    console.warn('LIEPC y ' + [0, 0.01, 0.05, 0.5, 0.99, 1].map((q) => pc(Y, q).toFixed(2)).join(' ') + ' x ' + [0, 0.01, 0.99, 1].map((q) => pc(X, q).toFixed(2)).join(' ')); }
  if (Q.get('bones')) { posePal(T.fall[1] + 0.5); const bo = {}; for (const n of ['Root', 'Skl_Root', 'Head', 'Ankle_L', 'Ankle_R', 'Wrist_L', 'Spine_3']) { const b = W.pal.model.getObjectByName(n); if (b) bo[n] = b.getWorldPosition(v3()).toArray().map((x) => +x.toFixed(2)); } console.warn('LIEBONES ' + JSON.stringify(bo) + ' model ' + JSON.stringify(W.pal.model.rotation.toArray()) + ' pos ' + JSON.stringify(W.pal.model.position.toArray())); }
  posePal(T.fall[1] + 0.5); W.lieHead = palHead().setY(0);
  posePal(T.hit - 0.01); W.hitPos = palHead().add(v3(0.8, 0.45, 0));
  W.malRest = v3(W.lieHead.x + 3.4, 0, W.lieHead.z + 3.4);
  restOn(W.mal, W.malRest, 0, v3(0.6, 0, 1)); W.mal.updateMatrixWorld(true); W.malRestQ = W.mal.quaternion.clone(); W.malRestC = W.mal.localToWorld(v3(0, W.mal.L / 2, 0));
  posePal(T.yuck + 0.08); W.yuckMouth = palMouth();
  // the sleeping bag over him: from his feet to his shoulders, his head out
  { const lb = W.lieBox, len = (lb.max.x - lb.min.x) * 0.68, mb = new THREE.Box3().setFromObject(W.bag), s0 = W.bag.scale.x;
    const k = len / (mb.max.x - mb.min.x), h = (lb.max.y - lb.min.y) * 1.0 / (mb.max.y - mb.min.y), dz = (lb.max.z - lb.min.z) * 1.15 / (mb.max.z - mb.min.z);
    W.bagS = v3(s0 * k, s0 * h, s0 * dz); W.bag.scale.copy(W.bagS); const nb = new THREE.Box3().setFromObject(W.bag);
    W.bagHome = v3(lb.max.x - (nb.max.x - nb.min.x) / 2 - (nb.min.x + nb.max.x) / 2 + W.bag.position.x + 0.1, -nb.min.y + W.bag.position.y - 0.02, (lb.min.z + lb.max.z) / 2 - (nb.min.z + nb.max.z) / 2 + W.bag.position.z);
    W.bag.visible = false; }
  // the release point (the hand at release)
  W.ft = T.release; poseYou(T.release - 1e-3); W.mal.updateMatrixWorld(true); W.relPos = W.mal.headC(); W.ft = 0;
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0012, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  // his fall is fast and turning: a short shutter there, so the motion blur doesn't leave a see-through double of him
  if (ctx.pro && ctx.pro.accumulate) {
    const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    ctx.pro.accumulate = (r, t) => { ctx.pro.shutter = t > T.hit - 0.05 && t < T.fall[1] + 0.15 ? sh0 * 0.25 : sh0; return acc0(r, t); };
  }
  W.cm = installColorMono(ctx);
  for (const o of [W.rock, W.mal, W.pal.root]) W.cm.keep(o);
  window.__ep790 = { W, THREE, ctx, T };
  console.warn('ep790 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ youH: youH.toFixed(2), ws: W.ws, lift: W.lieLift.toFixed(2), lieHead: W.lieHead.toArray().map((x) => +x.toFixed(2)), hit: W.hitPos.toArray().map((x) => +x.toFixed(2)), rel: W.relPos.toArray().map((x) => +x.toFixed(2)), table: W.tableBox.max.toArray().map((x) => +x.toFixed(2)), board: W.boardTop.toFixed(2), tasteX: W.tasteX.toFixed(2), lie: [W.lieBox.min.toArray().map((x) => +x.toFixed(2)), W.lieBox.max.toArray().map((x) => +x.toFixed(2))] }));
  return expose(ctx, (t) => renderAt(t), 22.1, T);
}
