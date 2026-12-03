// ep843 INV-043 "How You Invented the Revolving Door" (video-farm stories/oddtilt-originals/INV-043_revolving_door.md), ~38 s,
// 9:16, narrated by Brady J (ElevenLabs eleven-v4, fast tags + atempo). Bro opens the lobby door and a blizzard freezes you in a
// block of ice; you build a glass vestibule, Bro and an office cat open both doors at once and the wind tunnel throws you into
// the back wall; you bolt four wings onto a shaft inside a curved glass drum (the wind stops at the glass); Bro stops for his
// phone and the trailing wing clips his heel, so you add rubber seals and breakaway hinges; he whines that pushing glass is
// cardio, so a helicopter turboshaft lands on the canopy; the drum spins up (exhaust flames, a cyan vortex), the glass bursts
// (impact frame) and Bro spins out through the street opening and down six snowy blocks like a top; back inside it is 72°F.
// Cast: farm trend avatars with Alti faces (you = street boy, Bro = rich boy + a red tie), blocky anime extras (farm_yuji,
// farm_luffy, farm_zoro, farm_goku, farm_gojo, farm_sukuna), villagers (engine/acnh.js: Raymond, Isabelle, Rolf, Bob; never
// named on screen), toy_fan_tv reading in the lounge under the TOY FAN TV - WINTER SYNTH poster.
// Ghosting: every motion is keyed on the frame's own time (the pro look's sub-frames only jitter the camera for anti-aliasing),
// the fast spin is drawn as a blur drum, and the impact frame holds for whole frames.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { tie as tieProp, papers as paperSet, textTex } from '../engine/pigeon806.js';
import { loadVillagers, makeVillager, walkBetween, talkEnvelope, blinkEyes } from '../engine/acnh.js';
import * as X from '../engine/door843.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const YOU = 'farm_trend_street_boy', BRO = 'farm_trend_rich_boy', TFT = 'farm_toy_fan_tv';
const ANIME = ['farm_yuji', 'farm_luffy', 'farm_zoro', 'farm_goku', 'farm_gojo', 'farm_sukuna'];
const VILL = ['raymond', 'isabelle', 'rolf', 'bob'];
const PFIDS = ['grand-front-desk-run-84d70a', 'waiting-room-chair-5e20cc', 'potted-shrub-43bd21', 'street-lamp-136745', 'yellow-cab-8df4a0',
  'fire-hydrant-b68b17', 'brownstone-row-house-1b84fd', 'corner-tenement-92fb62', 'department-store-ffbd58', 'classical-bank-04954e',
  'prewar-apartment-house-1081a6', 'cast-iron-loft-b04b5a', 'narrow-walk-up-41f10c', 'two-storey-shophouse-183790', 'newsstand-6dfd65',
  'police-cruiser-a2d25e', 'wall-clock-0c555c', 'lounge-drum-table-13d029'];
const S = 3.4;
const R = X.R;
const DR = X.DOOR.R, DH = X.DOOR.H;
const VEST = 10;            // the vestibule's outer door set at z = VEST
const RB = 3.0;             // a body's radius inside a door compartment
const BROK = 3 * Math.PI / 4;   // Bro's compartment: its centre is the wing angle + 3pi/4 (it faces the street when he walks in)
const wingIdx = (phi) => ((Math.round((((phi - W.aS) % (2 * Math.PI)) + 4 * Math.PI) % (2 * Math.PI) / (Math.PI / 2)) % 4) + 4) % 4;

// ---- the timeline (word times on build/ep843/timeline.json) ----
const T = {
  hook: [0.1, 4.77], freeze: [0.35, 2.1],
  build: [4.97, 6.88], idiots: 6.98, open: 7.9, blast: 9.4, wall: 9.98, slide: [10.1, 11.0],
  core: 11.34, wings: [11.6, 11.84, 12.06, 12.24], drum: [14.05, 14.6], spin0: 15.0, block: [15.38, 16.05],
  smart: 17.9, stop: 18.62, heel: 20.12, seals: [20.94, 21.7, 22.25], hinges: [22.72, 23.1], fold: [23.2, 23.8],
  whine: 24.0, twitch: [26.1, 27.0], turbo: 27.24, land: 28.4, boltsIn: [28.6, 29.3], intake: 29.55,
  spin: 30.16, blur: 30.95, sling: 31.54, street: 31.6, blocks: [32.84, 33.48], crash: 34.05,
  pay: 34.49, tieT: [35.3, 36.5], end: 38.11,
};
const T_LINES = [0.1, 4.97, 6.98, 11.34, 17.9, 20.94, 24.0, 27.24, 30.16, 34.49, 38.11];
function remapT(TL) {
  const nu = [...TL.lines.map((l) => l.start), TL.duration];
  if (nu.length !== T_LINES.length) { console.warn('remapT: line count changed, T kept'); return; }
  if (nu.every((x, i) => Math.abs(x - T_LINES[i]) < 0.005)) return;
  const m = (v) => { let i = 0; while (i < T_LINES.length - 2 && v >= T_LINES[i + 1]) i++; const a = T_LINES[i], b = T_LINES[i + 1]; return nu[i] + (v - a) * (nu[i + 1] - nu[i]) / (b - a); };
  for (const k of Object.keys(T)) T[k] = Array.isArray(T[k]) ? T[k].map(m) : m(T[k]);
}

// ---- helpers (as ep805) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * QS * c.root.scale.x, b = c.J.fa * QS * c.root.scale.x, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const handOf = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0)); };
function sitPose(c, k = 1, shin = 1) { c.legs.forEach((l) => { l.rotation.x = -1.5 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k * shin; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
const relax = (c, s, z = 0.08) => { c.arms[s].rotation.z = z * c.sx[s]; };
function armsUp(c, k = 1) { for (const s of [0, 1]) { c.arms[s].rotation.set(0, 0, c.sx[s] * 2.6 * k); c.elbow[s].rotation.x = -0.3 * k; } }
function armsOut(c, k = 1) { for (const s of [0, 1]) { c.arms[s].rotation.set(0, 0, c.sx[s] * 1.5 * k); c.elbow[s].rotation.x = -0.1 * k; } }
function walkCycle(c, ph, amp = 0.55) { const s = Math.sin(ph); c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp; c.arms[0].rotation.x = -s * amp * 0.8; c.arms[1].rotation.x = s * amp * 0.8; c.hips.position.y = (c.hipY ?? 2) + Math.abs(Math.cos(ph)) * 0.08; }
// a point on a door compartment: polar angle phi (x = r cos, z = -r sin; the wings turn with phi increasing), at radius r
const polar = (phi, r, y = 0) => v3(r * Math.cos(phi), y, -r * Math.sin(phi));
const tangentYaw = (phi) => phi + Math.PI;    // facing the way the door turns

// ---- the door's turn over time (pure in t): piecewise segments of a linear omega ramp ----
const SEG = [];
function buildDoorSchedule() {
  SEG.length = 0; let a = 0;
  const seg = (t0, t1, w0, w1) => { SEG.push({ t0, t1, w0, w1, a0: a }); a += (w0 + w1) / 2 * (t1 - t0); };
  seg(T.spin0, T.spin0 + 0.6, 0, 0.9); seg(T.spin0 + 0.6, T.stop, 0.9, 0.9);
  // after the stop the trailing wing closes the gap to Bro's heel by the heel time
  const gap = Math.PI / 4 - Math.asin(0.78 / RB);
  const wh = gap / (T.heel - T.stop); seg(T.stop, T.heel, wh, wh);
  W.aHeel = a;
  // stopped by the bump; then a short turn so a compartment faces the street exactly (a = pi/4 mod pi/2)
  const tgt = Math.ceil((a - Math.PI / 4) / (Math.PI / 2) + 0.15) * (Math.PI / 2) + Math.PI / 4;
  seg(T.heel, T.heel + 0.45, 0, 0); seg(T.seals[0], T.seals[0] + 0.4, (tgt - a) / 0.4, (tgt - a) / 0.4);
  W.aS = a;
  W.spinC = (2 * Math.PI * 5 - 0.6 * (T.sling - T.spin)) / Math.pow(T.sling - T.spin, 3);   // five whole turns by the sling
}
function doorA(t) {
  if (t < T.spin0) return 0;
  if (t >= T.spin) { const s = t - T.spin; return W.aS + 0.6 * s + W.spinC * s * s * s; }
  let a = 0;
  for (const g of SEG) { if (t < g.t0) break; const u = Math.min(t, g.t1) - g.t0; a = g.a0 + g.w0 * u + (g.w1 - g.w0) / (2 * (g.t1 - g.t0)) * u * u; }
  return a;
}
const omega = (t) => (t >= T.spin ? 0.6 + 3 * W.spinC * (t - T.spin) ** 2 : 1);

// ---- where Bro flies after the sling: out of the street opening, onto the road, along +x (pure in a = t - sling) ----
const ROADZ = 23;
function slingPath(a) {
  if (a < 0.35) { const u = a / 0.35, e = u * u * (3 - 2 * u); return v3(lerp(0.3, 14, u * u), 0.4, lerp(2.2, ROADZ, Math.sin(u * Math.PI / 2))); }
  const s = a - 0.35, sc = Math.max(0.01, T.crash - T.sling - 0.35), x = 14 + 120 * s + (W.crashX - 14 - 120 * sc) / (sc * sc) * s * s;   // lands in the bank exactly at T.crash
  return v3(Math.min(x, W.crashX), 0.4, ROADZ + Math.sin(s * 3) * 1.5);
}

// ---- you ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true;
  let hr = null, hl = null, fc = 'neutral', look = null, lean = 0.02, tool = null, mug = false;
  W.ice.visible = false;
  if (t < T.build[0]) {                                     // frozen mid-flinch in the lobby
    place(c, W.youHook, Math.PI * 0.95); fc = t < T.freeze[0] + 0.3 ? 'shocked' : 'scared'; look = v3(0, 5, 2);
    const k = smooth(T.freeze[0], T.freeze[0] + 0.4, t); hr = side(c, 0, 1.1, 5.1 * k + 3 * (1 - k), 1.2); hl = side(c, 1, 1.1, 5.1 * k + 3 * (1 - k), 1.2); lean = -0.12 * k;
    W.ice.visible = t >= T.freeze[0]; const g = smooth(T.freeze[0], T.freeze[1], t);
    W.ice.position.copy(W.youHook); W.ice.rotation.y = Math.PI * 0.95; W.ice.scale.set(1, Math.max(0.02, g), 1); W.ice.mat.opacity = 0.42;
    if (t >= T.freeze[1] - 0.05) { fc = 'scared'; face(c, fc, t, 0, { noBlink: true }); }
  } else if (t < T.idiots) {                                // drilling the vestibule's side frame
    place(c, v3(-X.DOOR.OPEN - 2.6, 0, 6.5), Math.PI * 0.5); tool = 'drill';
    const p = v3(-X.DOOR.OPEN - 0.3, 5.2 + Math.sin(t * 3) * 1.6, 6.5); hr = p.clone().add(v3(-0.9, -0.2, 0.2)); hl = p.clone().add(v3(-1.3, -0.8, -0.4)); fc = 'focused'; look = p; lean = 0.05;
  } else if (t < T.blast) {                                 // inside, in line with the doors, proud
    place(c, v3(0, 0, -7), 0); fc = t < T.open ? 'smug' : 'nervous'; look = t < T.open ? W.camPos.clone() : v3(0, 4.5, VEST);
    if (t < T.open) { hr = side(c, 0, 1.2, 2.6, 0.2); hl = side(c, 1, 1.2, 2.6, 0.2); }
    if (t > T.open + 0.6) { lean = -0.15 - 0.05 * Math.sin(t * 30); armsOut(c, 0.6); }
  } else if (t < T.core) {                                  // thrown down the lobby into the back wall; splat; slide down
    const a = clamp((t - T.blast) / (T.wall - T.blast)), z = lerp(-7, W.wallZ, a * a * (3 - 2 * a) * 0.2 + a * 0.8);
    const lift = Math.sin(a * Math.PI) * 2.2;
    const sl = smooth(T.slide[0], T.slide[1], t);
    place(c, v3(0, (t < T.wall ? lift : lerp(1.6, 0, sl)), t < T.wall ? z : W.wallZ), 0);
    c.root.rotation.x = t < T.wall ? -0.5 * a : -0.06; armsOut(c, 1); c.arms.forEach((ar) => { ar.rotation.z *= 1.4; });
    c.legs[0].rotation.z = 0.25; c.legs[1].rotation.z = -0.25;
    fc = t < T.wall ? 'terrified' : 'dizzy';
    if (t >= T.wall && sl >= 1) { c.root.rotation.x = 0; sitPose(c, 1, 0.4); c.root.position.y = 0; }
  } else if (t < T.smart) {                                 // building: bolts the wings, then a smug watch
    place(c, v3(3.6, 0, 8.8), Math.PI + 0.5);
    if (t < T.wings[3] + 0.4) { tool = 'wrench'; hr = side(c, 0, 0.9, 5.0, 1.8); fc = 'focused'; look = v3(0, 6, 0); lean = -0.05; }
    else { fc = t > T.block[1] ? 'smug' : 'grin'; look = v3(0, 4, 0); hr = side(c, 0, 1.25, 2.6, 0.15); hl = side(c, 1, 1.25, 2.6, 0.15); }
  } else if (t < T.seals[0]) { c.root.visible = false; return;
  } else if (t < T.whine) {                                 // fitting the seals along a wing's edge, then the hinges
    const wp = -Math.PI / 4, k = smooth(T.seals[1], T.seals[2], t), yy = t < T.hinges[0] ? lerp(1.0, 7.6, k) : 7.6;
    const ed = polar(wp, DR - 0.9, 0).add(polar(wp - Math.PI / 2, 0.4)), at = polar(-Math.PI / 2 + 0.12, 3.1);
    place(c, at, yawTo(at, ed)); hr = ed.clone().setY(yy + 0.2); hl = ed.clone().setY(yy - 0.6); fc = 'focused'; look = ed.clone().setY(yy);
    if (t < T.seals[0] + 0.45) { hr = null; hl = null; look = v3(0, 4, 0); }
    if (t > T.hinges[1]) { fc = 'smug'; hr = null; hl = null; look = W.camPos.clone(); }
  } else if (t < T.spin + 0.2) {                             // outside on the sidewalk with a wrench, eyebrow twitching
    place(c, v3(4.2, 0, 11.5), Math.PI + 0.25); tool = 'wrench';
    hr = side(c, 0, 1.3, 3.2, 1.0); fc = 'skeptic'; look = v3(0, 4.5, -1.5);
    if (t > T.twitch[0] && t < T.twitch[1]) fc = Math.floor(t * 9) % 2 ? 'suspicious' : 'angry';
    if (t > T.turbo) { fc = t > T.land ? 'grin' : 'focused'; look = W.turbo.position.clone(); hr = side(c, 0, 1.4, 6.0, 0.4); }
  } else if (t < T.pay) { c.root.visible = false; return;
  } else {                                                  // warm inside, cocoa
    { const p0 = v3(-21.5, 0, -8.6); place(c, p0, yawTo(p0, W.camPos) + 0.45); } mug = true;
    const m = c.root.localToWorld(v3(0, 3.25, 1.05)); hr = m.clone().add(v3(0.25, 0, 0)); hl = m.clone().add(v3(-0.25, 0, 0)); fc = t > T.tieT[0] + 0.4 ? 'smug' : 'happy'; look = t > T.tieT[0] && t < T.tieT[1] + 0.2 ? W.tie2.position.clone() : W.camPos.clone(); lean = 0.04;
  }
  c.torso.rotation.x = lean;
  for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else if (!(t >= T.blast && t < T.core) && !(t >= T.open + 0.6 && t < T.blast)) relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  if (!(t < T.build[0] && t >= T.freeze[1] - 0.05)) face(c, fc, t, 0.2, { noBlink: fc === 'terrified' || fc === 'dizzy' });
  c.root.updateMatrixWorld(true);
  W.drill.visible = tool === 'drill'; W.wrench.visible = tool === 'wrench'; W.mug.visible = mug;
  if (tool === 'drill') { const h = handOf(c, 0); W.drill.position.copy(h); W.drill.rotation.set(0, -Math.PI / 2, 0); W.drill.bit.rotation.y = t * 40; }
  if (tool === 'wrench') { const h = handOf(c, 0); W.wrench.position.copy(h).add(v3(0, 0.6, 0)); W.wrench.rotation.set(0.2, c.root.rotation.y, t > T.boltsIn[0] && t < T.boltsIn[1] ? Math.sin(t * 18) * 0.5 : 0.2); }
  if (mug) { const a = handOf(c, 0), b = handOf(c, 1); W.mug.position.copy(a.lerp(b, 0.5)).add(v3(0, -0.45, 0)); W.mug.rotation.y = c.root.rotation.y; }
}

// ---- Bro ----
function poseBro(t) {
  const c = W.bro; rs(c); c.root.visible = true;
  let hr = null, hl = null, fc = 'neutral', look = null, lean = 0.03, phone = false, spinning = false;
  if (t < T.build[0]) {                                     // in the open doorway, papers torn out of his arms
    place(c, v3(2.4, 0, 1.2), Math.PI - 0.15); fc = 'scream'; look = v3(-3, 5, -12); lean = 0.2;
    hr = side(c, 0, 1.0, 5.4, 1.1); hl = side(c, 1, 1.0, 5.4, 1.1);
  } else if (t < T.idiots) { c.root.visible = false; return;
  } else if (t < T.core) {                                  // outside, pulls the outer door open
    const hdl = W.outer.handle(0.55);
    place(c, v3(9.2, 0, VEST + 3.6), Math.PI + 0.5); hr = hdl; fc = t < T.open ? 'happy' : 'surprised'; look = v3(0, 4, -5);
    if (t > T.open && t < T.open + 0.4) lean = -0.1;
  } else if (t < T.smart) { c.root.visible = false; return;
  } else if (t < T.seals[0]) {                              // walks into a compartment, stops for his phone, heel clipped
    let phi, walking = true;
    if (t < T.stop) { phi = doorA(t) + BROK; }
    else { phi = W.phiStop; walking = false; }
    let p = polar(phi, RB), yaw = tangentYaw(phi);
    if (t < T.smart + 0.5) { const k = smooth(T.smart, T.smart + 0.5, t); p = lp3(polar(phi, RB).add(v3(0, 0, 4.5)), polar(phi, RB), k); }
    // the clip: a hop forward and up on the struck foot
    const hk = t > T.heel ? Math.sin(clamp((t - T.heel) / 0.55) * Math.PI) : 0;
    if (t > T.heel) { const fw = v3(Math.sin(yaw), 0, Math.cos(yaw)); p.addScaledVector(fw, 0.9 * clamp((t - T.heel) / 0.4)); p.y = 0.9 * hk; }
    place(c, p, yaw);
    if (walking) walkCycle(c, t * 7.5, 0.5);
    phone = t >= T.stop - 0.15;
    if (phone) { const ph = c.root.localToWorld(v3(0, 4.3, 1.3)); hr = ph.clone().add(v3(0.0, 0, 0)); hl = ph.clone().add(v3(0, -0.3, 0)); fc = 'happy'; look = ph; lean = 0.18; }
    if (t > T.heel) { fc = 'pain'; look = W.camPos.clone(); c.legs[1].rotation.x = -0.9 * hk; c.knee?.[1] && (c.knee[1].rotation.x = 1.4 * hk); lean = -0.1; }
    if (t > T.heel + 0.6) { fc = 'angry'; }
  } else if (t < T.whine) { c.root.visible = false; return;
  } else if (t < T.blur) {                                  // leaning on the push bar, groaning; then spun up
    const a = doorA(t) - W.aS, phi = -Math.PI / 2 + a;
    const p = polar(phi, RB + 0.1); place(c, p, tangentYaw(phi) + 0.5);
    const wingPhi = phi + Math.PI / 4, bar = polar(wingPhi, 3.3, 4.4).add(polar(wingPhi - Math.PI / 2, 0.42));
    if (t < T.spin) { hl = bar; c.root.rotation.z = -0.12; lean = 0.22; fc = t < T.twitch[0] ? 'bored' : 'cry'; look = W.camPos.clone();
      if (t > T.land - 0.3) { fc = t < T.land + 0.6 ? 'shocked' : 'nervous'; look = v3(0, 12, 0); } }
    else { spinning = true; const k = smooth(T.spin, T.blur, t); fc = k < 0.3 ? 'shocked' : 'terrified'; armsOut(c, 1); c.root.rotation.z = -0.3 * k; lean = -0.2 * k; }
  } else if (t < T.sling) { c.root.visible = false; return;   // inside the blur drum
  } else if (t < T.crash + 0.05) {                           // the human top: arms out, spinning down the street
    spinning = true; const a = t - T.sling, p = slingPath(a);
    place(c, p, a * 26); c.root.rotation.x = 0.12; c.root.rotation.z = 0.1 * Math.sin(a * 7);
    armsOut(c, 1); c.legs[0].rotation.z = 0.12; c.legs[1].rotation.z = -0.12; fc = 'dizzy';
  } else { c.root.visible = false; return; }
  c.torso.rotation.x = lean;
  for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else if (!spinning) relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.55, { noBlink: fc === 'terrified' || fc === 'scream' || fc === 'dizzy' });
  c.root.updateMatrixWorld(true);
  W.phone.visible = phone; if (phone) { const h = handOf(c, 0); W.phone.position.copy(h).add(v3(0, 0.2, 0)); W.phone.rotation.set(-0.4, c.root.rotation.y + Math.PI, 0); }
  W.tie.visible = c.root.visible;
}

// ---- the extras (anime avatars) ----
function poseExtras(t) {
  const [yuji, luffy, zoro, goku, gojo, sukuna] = W.anime;
  for (const c of W.anime) { rs(c); c.root.visible = false; }
  // hook: Sukuna at the desk braced against the gust, Goku on the lounge sofa, both blown about
  if (t < T.build[0]) {
    let c = sukuna; c.root.visible = true; place(c, v3(11, 0, -24), Math.PI * 0.9); armsUp(c, 0.5); c.torso.rotation.x = -0.25; face(c, 'shocked', t, 0.2); lookAtP(c, v3(0, 5, 0), 0.8);
    c = goku; c.root.visible = true; place(c, v3(-17, 0, -26), Math.PI * 0.25); armsOut(c, 0.7); c.torso.rotation.x = -0.2; face(c, 'scream', t, 0.3);
  }
  // the heel clip: Yuji pushes the trailing compartment's wing (his leading wing is the one behind Bro)
  if (t >= T.smart && t < T.seals[0]) {
    const c = yuji; c.root.visible = true; const wingPhi = doorA(t) + BROK - Math.PI / 4;     // the wing behind Bro
    const ph = wingPhi - 0.62; place(c, polar(ph, RB + 0.1), tangentYaw(ph));
    const bar = polar(wingPhi, 3.3, 4.4).add(polar(wingPhi - Math.PI / 2, 0.42));
    reach(c, 0, bar, v3(c.sx[0] * 0.7, -1, -0.2)); reach(c, 1, bar.clone().add(v3(0, -0.3, 0)), v3(c.sx[1] * 0.7, -1, -0.2));
    if (t < T.heel) walkCycle(c, t * 7.5, 0.4); c.torso.rotation.x = 0.25;
    face(c, t < T.heel ? 'focused' : t < T.heel + 0.8 ? 'surprised' : 'nervous', t, 0.4); lookAtP(c, W.bro.root.position.clone().add(v3(0, 4.5, 0)), 0.7);
  }
  // the street: Luffy and Zoro on the far sidewalk (spun round by the gust as Bro passes), Gojo walks the near one
  if (t >= T.street && t < T.pay) {
    const bx = slingPath(t - T.sling).x;
    for (const [c, x, ph] of [[luffy, 150, 0.2], [zoro, 330, 0.6], [gojo, 520, 0.9]]) {
      c.root.visible = true; const hit = smooth(x - 25, x + 10, bx), z = c === gojo ? 8 : 6.5;
      place(c, v3(x, 0.35, z), 0.3 + hit * 8.5 * (1 - 0.3 * hit)); armsOut(c, hit);
      c.torso.rotation.x = -0.25 * hit; face(c, hit > 0.05 ? 'dizzy' : 'surprised', t, ph); if (hit < 0.05) lookAtP(c, v3(bx, 3, ROADZ), 0.8);
    }
  }
  // payoff: Gojo zips in through the spinning door and out across the lobby (way faster foot traffic)
  if (t >= T.pay) {
    const c = gojo; const k = clamp((t - T.tieT[0] - 0.2) / 0.9);
    if (k > 0 && k < 1) { c.root.visible = true; place(c, v3(lerp(-6, -2, k), 0, lerp(-1.5, -24, k)), Math.PI + k * 12); armsOut(c, 1); face(c, 'happy', t, 0.1); }
  }
  for (const c of W.anime) if (c.root.visible) c.root.updateMatrixWorld(true);
}

// ---- toy_fan_tv in the lounge with a magazine ----
function poseTFT(t) {
  const c = W.tft; rs(c); c.root.visible = t < T.build[0] || t >= T.pay;
  if (!c.root.visible) { W.mag.visible = false; return; }
  place(c, W.tftSeat, Math.PI * 0.5 - 0.35); sitPose(c, 1, 1);
  const m = c.root.localToWorld(v3(0, 3.4, 1.3)); reach(c, 0, m.clone().add(v3(0, 0, 0.45)), v3(c.sx[0] * 0.7, -1, -0.2)); reach(c, 1, m.clone().add(v3(0, 0, -0.45)), v3(c.sx[1] * 0.7, -1, -0.2));
  W.mag.visible = true; W.mag.position.copy(m).add(v3(0.15, 0.1, 0)); W.mag.rotation.set(0, c.root.rotation.y, -0.35);
  if (t < T.build[0]) { face(c, 'shocked', t, 0.5); c.torso.rotation.x = -0.15; W.mag.rotation.z = -0.35 + Math.sin(t * 25) * 0.12; }
  else { face(c, t > T.tieT[0] + 0.3 && t < T.tieT[1] ? 'smug' : 'happy', t, 0.5); lookAtP(c, t > T.tieT[0] ? W.tie2.position.clone() : m, 0.6); }
  c.root.updateMatrixWorld(true);
}

// ---- the villagers ----
function poseVillagers(t) {
  const { raymond, isabelle, rolf, bob } = W.v;
  for (const v of Object.values(W.v)) v.root.visible = false;
  // Isabelle at the desk (hook: hair-blown, eyes shut; payoff: happy)
  if (t < T.build[0] || t >= T.pay) {
    isabelle.root.visible = true; isabelle.root.position.copy(W.deskBack); isabelle.root.rotation.y = 0;
    isabelle.body(t < T.build[0] ? 'shock' : 'idle', t < T.build[0] ? Math.min(t, 1.2) : t, { loop: t >= T.build[0] });
    isabelle.face({ eyes: t < T.build[0] ? 'shut' : blinkEyes(t, 4, 'happy') });
  }
  // Raymond inside pulls the inner door at the same second Bro pulls the outer one
  if (t >= T.idiots && t < T.core) {
    raymond.root.visible = true; const hdl = W.inner.handle(-0.55);
    raymond.root.position.set(8.2, 0, -6.4); raymond.root.rotation.y = -0.5;
    if (t < T.open) raymond.body('idle', t); else raymond.body('shock', t - T.open, { loop: false });
    raymond.face({ eyes: t < T.open + 0.2 ? blinkEyes(t, 2) : 'wide', talk: talkEnvelope(t, [T.open - 0.6, T.open - 0.1]) });
  }
  // the street: Rolf and Bob watch from the near sidewalk; Bro rips past them
  if (t >= T.street && t < T.pay) {
    const bx = slingPath(t - T.sling).x;
    for (const [v, x] of [[rolf, 240], [bob, 430]]) { v.root.visible = true; v.root.position.set(x, 0.35, 6); const near = bx > x - 30;
      v.root.rotation.y = near ? lerp(Math.PI * 0.75, Math.PI * 0.5, smooth(x - 30, x + 20, bx)) : Math.PI * 0.75;
      if (!near) v.body('idle', t); else v.body('react_big', (t - T.sling) - (x - 30) / 300, { loop: false }); v.face({ eyes: near ? 'wide' : blinkEyes(t, 7) }); }
  }
}

// ---- the doors and props over time ----
function propsAt(t) {
  const hook = t < T.build[0], vest = t >= T.build[0] && t < T.core, rev = t >= T.core;
  // the swing doors: hook = the lobby's double door (leaf A blown wide); vestibule = inner set + outer set
  W.inner.visible = W.innerB.visible = !rev;
  W.inner.position.set(X.DOOR.OPEN, 0, 0); W.innerB.position.set(-X.DOOR.OPEN, 0, 0);
  W.inner.swing(hook ? -1.75 + 0.05 * Math.sin(t * 9) : t > T.open ? -1.7 * easeOut(clamp((t - T.open) / 0.3)) : 0);
  W.innerB.swing(0);
  W.vest.visible = W.outer.visible = W.outerB.visible = vest;
  if (vest) {
    const k = smooth(T.build[0] + 0.1, T.build[0] + 0.9, t);
    W.vest.position.y = (1 - easeOut(k)) * 14; W.outer.position.set(X.DOOR.OPEN, W.vest.position.y, VEST); W.outerB.position.set(-X.DOOR.OPEN, W.vest.position.y, VEST);
    W.outer.swing(t > T.open ? 1.75 * easeOut(clamp((t - T.open) / 0.3)) : 0); W.outerB.swing(0);
  }
  // the revolving door: shaft + canopy from the start of the build, wings drop in one by one, the drum's walls come down
  W.door.visible = rev;
  if (rev) {
    W.door.wingList.forEach((w, i) => { const k = clamp((t - T.wings[i] + 0.25) / 0.25); w.visible = t >= T.wings[i] - 0.25; w.position.y = (1 - k * k) * 12; });
    const dk = smooth(T.drum[0], T.drum[1], t), broken = t >= T.sling;
    W.door.walls.forEach((m) => { m.visible = !broken; m.position.y = DH / 2 + (1 - dk) * 13; });
    W.door.mullions.forEach((m) => { m.visible = true; });
    W.door.spin(doorA(t));
    W.door.sealK(smooth(T.seals[1], T.seals[2], t));
    W.door.hinges.forEach((h) => { h.visible = t >= T.hinges[0] + (h.position.y > 4 ? 0.15 : 0); });
    // breakaway demo: wing 3's leaf folds away from Bro and swings back
    W.door.wingList.forEach((w) => { w.leaf.rotation.y = 0; });
    if (t > T.fold[0] && t < T.fold[1] + 0.1) { const k = Math.sin(clamp((t - T.fold[0]) / (T.fold[1] + 0.1 - T.fold[0])) * Math.PI); W.door.wingList[wingIdx(-3 * Math.PI / 4)].leaf.rotation.y = -1.2 * k; }
    // the blur drum at speed (the wings hide behind it)
    const bk = t >= T.spin ? smooth(T.spin + 0.45, T.blur, t) : 0;
    W.door.blur.material.opacity = broken ? 0 : 0.75 * bk; W.door.blur.visible = bk > 0.01 && !broken; W.door.blur.rotation.y = -t * 7;
    W.door.wings.visible = bk < 0.98 || broken;
    if (broken) W.door.spin(doorA(T.sling));
  }
  // the roof turboshaft
  W.turbo.visible = t >= T.turbo && t < T.pay;
  { const k = clamp((t - T.turbo - 0.2) / (T.land - T.turbo - 0.2)); W.turbo.position.set(0, DH + 1.4 + (1 - k * k) * 40, 0); W.turbo.rotation.y = 0.35 * (1 - k); W.turbo.cone.rotation.x = t > T.intake ? (t - T.intake) * (t > T.spin ? 30 : 8) : 0; }
  W.bolts.visible = W.turbo.visible && t >= T.boltsIn[0]; W.bolts.position.set(0, DH + 1.45, 0); W.bolts.children.forEach((b, i) => { b.position.y = 0.12 + 0.6 * (1 - smooth(T.boltsIn[0] + i * 0.1, T.boltsIn[0] + i * 0.1 + 0.25, t)); b.rotation.y = t * 20; });
  W.flames.set(t, t >= T.spin ? smooth(T.spin, T.spin + 0.35, t) * (t < T.sling + 1.2 ? 1 : 0) : 0, W.turbo.stacks, v3(0.75, 0.66, 0).normalize());
  // papers: the hook's stack blowing in, the vestibule's wind tunnel
  W.fire.set(t);
  W.therm.level(t >= T.pay ? 0.62 + 0.03 * Math.sin(t) : 0.62);
  // the red tie past the window in the payoff (Bro's, on the wind)
  W.tie2.visible = t >= T.tieT[0] - 0.1 && t < T.tieT[1] + 0.2;
  if (W.tie2.visible) { const u = clamp((t - T.tieT[0]) / (T.tieT[1] - T.tieT[0])); W.tie2.position.set(lerp(-34, -14, u), 6.5 + Math.sin(u * 9) * 1.4 + 2 * u, 3.2); W.tie2.rotation.set(Math.sin(t * 11) * 0.8, t * 3, 0.6 + Math.sin(t * 7) * 0.6); }
  W.cabs.forEach((c, i) => { c.visible = true; });
  W.bank.visible = true;
}

// ---- particles: blizzard streaks, papers, glass, snow sprays ----
function particles(t) {
  const sl = [], pl = [], gl = [], dl = [];
  // the hook blizzard: streaks rocketing in through the opening and spreading across the lobby
  if (t < T.build[0] + 0.3) {
    const rate = 260;
    for (let k = Math.ceil(Math.max(0, t - 0.9) * rate); k <= Math.floor(Math.min(T.build[0], t) * rate); k++) {
      const x = (R(k) - 0.5) * 9, y = 0.6 + R(k + 1) * 9;
      sl.push({ t0: k / rate - 0.4, pos: v3(x, y, 14), vel: v3((R(k + 2) - 0.5) * 22 + x * 1.5, (R(k + 3) - 0.6) * 5, -48 - R(k + 4) * 20), dur: 1.3, size: 0.09 + R(k + 5) * 0.08, len: 0.05, color: k % 3 ? '#ffffff' : '#cfe9ff', drag: 0.5 });
    }
    for (let j = 0; j < 46; j++) { const t0 = 0.02 + R(j + 300) * 1.4; pl.push({ t0, pos: v3(1.5 + R(j) * 2, 3.5 + R(j + 1) * 1.6, 0.4), vel: v3((R(j + 2) - 0.5) * 18, 3 + R(j + 3) * 6, -24 - R(j + 4) * 14), dur: 4.8, g: 2.5, floor: 0.06, spin: 6 }); }
    for (let j = 0; j < 22; j++) { const t0 = 0.3 + R(j + 500) * 2.5; pl.push({ t0, pos: v3(8 + R(j) * 6, 4.2, -24 + R(j + 1) * 3), vel: v3(-6 - R(j + 2) * 10, 4 + R(j + 3) * 4, -8 - R(j + 4) * 6), dur: 4.5, g: 2.5, floor: 0.06, spin: 5 }); }
  }
  // the wind tunnel (both doors open)
  if (t > T.open + 0.1 && t < T.core) {
    const rate = 300, end = Math.min(t, T.slide[1]);
    for (let k = Math.ceil(Math.max(T.open + 0.1, t - 0.8) * rate); k <= Math.floor(end * rate); k++) { const x = (R(k) - 0.5) * 8, y = 0.6 + R(k + 1) * 8.5;
      sl.push({ t0: k / rate, pos: v3(x, y, VEST + 8), vel: v3(x * 0.8, (R(k + 3) - 0.5) * 3, -75 - R(k + 4) * 25), dur: 0.8, size: 0.1, len: 0.06, color: '#eaf6ff' }); }
    for (let j = 0; j < 40; j++) { const t0 = T.open + 0.3 + R(j + 700) * 1.6; pl.push({ t0, pos: v3((R(j) - 0.5) * 10, 3 + R(j + 1) * 3, -2 - R(j + 2) * 6), vel: v3((R(j + 3) - 0.5) * 10, 3 + R(j + 4) * 4, -32 - R(j + 5) * 12), dur: 3.5, g: 2.5, floor: 0.06, spin: 6 }); }
  }
  // outside the drum from the build on: snow driven at the glass and deflected (stops at the drum's skin)
  if (t >= T.core && t < T.spin) {
    const rate = 120;
    for (let k = Math.ceil(Math.max(T.core, t - 0.5) * rate); k <= Math.floor(t * rate); k++) { const x = (R(k) - 0.5) * 16, y = 0.5 + R(k + 1) * 9, a = t - k / rate;
      const z0 = 16, vz = -34; const zHit = Math.sqrt(Math.max(0, DR * DR - x * x)) + 0.3;
      const tHit = (z0 - zHit) / -vz; const walled = t >= T.drum[1] && Math.abs(x) > 2.0;
      if (walled && a > tHit) sl.push({ t0: k / rate + tHit, pos: v3(x, y, zHit), vel: v3(Math.sign(x) * 14, 2, 3), dur: 0.5, size: 0.1, len: 0.05, color: '#ffffff' });
      else sl.push({ t0: k / rate, pos: v3(x, y, z0), vel: v3(0, -1, vz), dur: walled ? tHit : 0.7, size: 0.1, len: 0.05, color: '#ffffff' }); }
  }
  // the spin-up: snow sucked round the drum in a spiral
  if (t >= T.spin && t < T.sling + 0.2) {
    const n = 260, k0 = smooth(T.spin, T.blur, t);
    for (let j = 0; j < n; j++) { const ph = R(j) * 6.283 + t * (2 + 10 * k0) * (0.6 + R(j + 1) * 0.5), r = DR + 1.2 + R(j + 2) * 5 * (1 - 0.5 * k0), y = (R(j + 3) * 14 + t * 6 * k0) % 14;
      if (R(j + 4) > k0 + 0.1) continue; const p = polar(ph, r, y), v = polar(ph + Math.PI / 2, 20 * k0 + 1).add(v3(0, 3, 0));
      sl.push({ t0: t - 0.01, pos: p, vel: v, dur: 0.05, size: 0.1, len: 0.03, color: j % 4 ? '#ffffff' : '#9ff0ff', fade: false }); }
  }
  // the burst: safety glass in cubes, outward and up
  if (t >= T.sling && t < T.sling + 2.5) {
    for (let j = 0; j < 520; j++) { const ph = (j % 2 ? 0 : Math.PI) + (R(j) - 0.5) * 1.7, y = 0.5 + R(j + 1) * (DH - 1), p = polar(ph, DR, y), d = polar(ph, 1).add(v3((R(j + 2) - 0.5) * 0.6, 0.3 + R(j + 3) * 0.6, (R(j + 4) - 0.5) * 0.6)).normalize();
      gl.push({ t0: T.sling, pos: p, vel: d.multiplyScalar(18 + R(j + 5) * 30), dur: 2.4, g: 30, floor: 0.4, spin: 9, size: 0.6 + R(j + 6) * 0.8 }); }
    for (let j = 0; j < 30; j++) { const ph = R(j + 40) * 6.28; dl.push({ t0: T.sling + j * 0.01, pos: polar(ph, DR, 1.5), vel: polar(ph, 14).add(v3(0, 4, 0)), size: 4, grow: 2.5, dur: 1.8, color: '#eef6ff', alpha: 0.7, rise: 1 }); }
  }
  // the top's spray: a snow plume off his feet down the street, and the crash poof
  if (t >= T.sling && t < T.crash + 1.5) {
    const rate = 90;
    for (let k = Math.ceil(Math.max(T.sling, t - 0.7) * rate); k <= Math.floor(Math.min(t, T.crash) * rate); k++) { const tk = k / rate, p = slingPath(tk - T.sling);
      for (let s = 0; s < 3; s++) { const a = R(k * 3 + s) * 6.283; sl.push({ t0: tk, pos: p.clone().add(v3(0, 0.4, 0)), vel: v3(Math.cos(a) * 14, 4 + R(k + s) * 6, Math.sin(a) * 14), dur: 0.6, g: 22, size: 0.14, len: 0.04, color: '#ffffff' }); } }
    for (let j = 0; j < 24; j++) dl.push({ t0: T.sling + 0.35 + j * 0.09, pos: slingPath(0.35 + j * 0.09).add(v3(0, 1, 0)), vel: v3(-4, 2, 0), size: 3, grow: 2.2, dur: 1.4, color: '#f2f7ff', alpha: 0.55, rise: 1 });
    for (let j = 0; j < 40; j++) { const a = R(j + 90) * 6.283; dl.push({ t0: T.crash - 0.02 + j * 0.004, pos: v3(W.crashX + 2, 3, ROADZ), vel: v3(Math.cos(a) * 22, 8 + R(j) * 12, Math.sin(a) * 22), size: 9, grow: 2.2, dur: 1.1, color: '#ffffff', alpha: 0.95, rise: 2 }); }
    for (let j = 0; j < 90; j++) { const a = R(j + 300) * 6.283; sl.push({ t0: T.crash + R(j + 7) * 0.08, pos: v3(W.crashX + 2, 2.5, ROADZ), vel: v3(Math.cos(a) * 26, 14 + R(j + 11) * 22, Math.sin(a) * 26), dur: 1.0, g: 30, size: 0.3, len: 0.05, color: '#ffffff' }); }
  }
  W.sl.set(t, sl); W.pp.set(t, pl); W.gls.set(t, gl); W.smoke.set(t, dl);
}

// ---- falling snow outside (points; a pure function of t), a box over the street that the camera keeps inside ----
function snowfall(scene, { n = 7000, size = v3(300, 40, 120), centre = v3(0, 20, 40) } = {}) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { pos[i * 3] = (R(i) - 0.5) * size.x; pos[i * 3 + 1] = R(i + 0.3) * size.y; pos[i * 3 + 2] = (R(i + 0.7) - 0.5) * size.z; seed[i] = R(i + 0.9); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, H: { value: size.y }, Sx: { value: size.x }, wind: { value: 3.0 }, amount: { value: 0.9 } },
    vertexShader: `attribute float seed; uniform float t, H, Sx, wind; varying float a;
      void main(){ vec3 p = position; p.y = mod(p.y - t * (4.0 + seed * 3.0), H); p.x = mod(p.x + Sx * 0.5 + t * wind * (0.6 + seed), Sx) - Sx * 0.5; p.z += sin(t * 0.9 + seed * 50.0) * 0.8;
        vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; a = smoothstep(0.0, 1.5, p.y) * smoothstep(H, H - 4.0, p.y);
        gl_PointSize = min((0.6 + seed) * 90.0 / max(1.0, -mv.z), 16.0); }`,
    fragmentShader: `uniform float amount; varying float a; void main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(0.96, 0.98, 1.0, a * amount * smoothstep(0.5, 0.1, d)); }` });
  const p = new THREE.Points(g, m); p.position.copy(centre).setY(0); p.frustumCulled = false; p.userData.noAO = true; scene.add(p);
  p.update = (t) => { m.uniforms.t.value = t; };
  return p;
}

// ---- shots (9:16) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  add('hook', 0, (u) => ({ pos: v3(0.5 - u * 0.8, 6.6, -26 + u * 2), look: v3(-1.6, 4.0, -5), fov: 64 }));
  add('door', 2.6, (u) => ({ pos: v3(-4.5, 5, -9.5 + u), look: v3(2, 4.6, 2), fov: 56 }));
  add('build', T.build[0], (u) => ({ pos: v3(-22 + u * 3, 9, 22), look: v3(-1, 4.5, 5), fov: 58 }));
  add('idiots', T.idiots, (u) => ({ pos: v3(-9 + u * 1.5, 6.5, -21 + u * 1.5), look: v3(3.4, 4.0, 1), fov: 68 }));
  add('wall', T.blast - 0.05, (u, t) => { const p = W.you.root.position, z = Math.max(p.z, W.wallZ); return { pos: v3(-13, 6.2, z + 9), look: v3(0, 3.6, z - 1.5), fov: 64 }; });
  add('core', T.core, (u, t) => { const a = lerp(-0.6, 0.15, easeInOut(u)), el = lerp(9, 7, easeInOut(u)), r = lerp(15, 19, easeInOut(u));
    return { pos: v3(Math.sin(a) * r, el, 8 + Math.cos(a) * r), look: v3(1.2, 4.6, 2.5), fov: 62 }; });
  add('block', T.block[0], (u) => ({ pos: v3(-9 - u, 7, 20), look: v3(0, 4.8, 1), fov: 58 }));
  add('smart', T.block[1] + 0.05, (u) => ({ pos: v3(-15 + u * 2, 7, 16), look: v3(0, 4.3, 0), fov: 58 }));
  add('heel', T.smart, (u) => { const p = polar(W.phiStop, RB); return { pos: p.clone().add(v3(-2.5, 4.4, 14 - u * 1.5)), look: p.clone().add(v3(0.3, 3.0, 0)), fov: 60 }; });
  add('clip', T.heel - 0.45, (u) => { const p = polar(W.phiStop, RB); return { pos: p.clone().add(v3(4.5 - u, 3.6, 12)), look: p.clone().add(v3(-1.0, 2.6, 0)), fov: 64 }; });
  add('seals', T.seals[0], (u) => ({ pos: v3(9 - u * 4, 6.5, 17 - u * 1.5), look: v3(1.5, 4.3, 1), fov: 60 }));
  add('fold', T.fold[0] - 0.45, (u) => ({ pos: v3(-6 + u * 1.5, 8, 15), look: v3(0, 4, -0.5), fov: 60 }));
  add('whine', T.whine, (u) => ({ pos: v3(-4 + u * 1.5, 6.0, 25 - u * 2), look: v3(2.2, 4.2, 6), fov: 64 }));
  add('turbo', T.turbo, (u) => ({ pos: v3(9 - u * 2, 3.2, 27), look: v3(0, lerp(14, 9.5, u), 0), fov: 64 }));
  add('spin', T.spin, (u) => ({ pos: v3(-16 + u * 3, 8 + u * 2, 30 - u * 2), look: v3(0, 6, 1), fov: 64 }));
  add('sling', T.sling - 0.02, (u) => ({ pos: v3(-8, 5, 34), look: v3(3, 3, 9), fov: 68 }));
  add('street', T.sling + 0.42, (u, t) => { const p = slingPath(t - T.sling); return { pos: v3(p.x - 9, 6, 38), look: p.clone().add(v3(3, 3.2, 0)), fov: 62 }; });
  add('crash', T.crash - 0.4, (u, t) => { const bx = slingPath(Math.min(t, T.crash) - T.sling).x, cx = Math.min(bx, W.crashX) - 22 + 6 * smooth(T.crash, T.crash + 0.4, t); return { pos: v3(cx, 8, ROADZ + 16), look: v3(cx + 24, 3.2, ROADZ), fov: 60 }; });
  add('pay', T.pay, (u) => ({ pos: v3(-8.0 - u * 1.2, 6.2, -19.5 + u), look: v3(-25.5, 4.9, -8.2), fov: 66 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.block[0] && t < T.block[1]) return cm.set({ mono: 1, contrast: 1.3, only: [W.door], keepSat: 1.45 });
  if (t >= T.sling && t < T.sling + 2 / 60) return cm.set({ mono: 1, contrast: 1.6, only: [], keepSat: 1 });
  return cm.set({ mono: 0 });
}

function vfx(t, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  const at = (p) => K.setImpactTargetWorldPos(W.impact, p, cam);
  const core = v3(0, 4.5, 2);
  if (t >= T.sling && t < T.sling + 2 / 60) { im.uImpactMode.value = 3; im.uImpactFrame.value = 1; at(core); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); at(p); } };
  sw(T.sling + 2 / 60, 0.6, 0.045, core); sw(T.wall, 0.35, 0.02, v3(0, 3, W.wallZ)); sw(T.land, 0.35, 0.02, v3(0, DH + 2, 0));
  if (im.uHeatHaze && t > T.spin && t < T.sling + 1) im.uHeatHaze.value = 0.25 * smooth(T.spin, T.spin + 0.5, t);
  // the cyan vortex funnel round the drum while it spins up
  const vk = t >= T.spin && t < T.sling + 0.5 ? smooth(T.spin + 0.2, T.blur, t) * (1 - smooth(T.sling + 0.05, T.sling + 0.5, t)) : 0;
  W.vortex.visible = vk > 0.01; W.helix.visible = vk > 0.01;
  if (vk > 0.01) { for (const m of [W.vortex, W.helix]) { const u = m.material.uniforms; if (u.uOpacity) u.uOpacity.value = vk; if (u.uTime) u.uTime.value = t; }
    W.vortex.rotation.y = -t * 9; W.helix.rotation.y = -t * 14; W.helix.scale.set(1 + 0.2 * vk, 1, 1 + 0.2 * vk); }
  // the trail behind the top
  W.trail.visible = t >= T.sling + 0.05 && t < T.crash + 0.2;
  if (W.trail.visible) { const pts = []; for (let i = 0; i < 24; i++) { const a = Math.max(0, t - T.sling - i * 0.03); const p = slingPath(a); const sp = (t - i * 0.03) * 26; pts.push(p.add(v3(Math.cos(sp) * 1.6, 3.2 - i * 0.04, Math.sin(sp) * 1.6))); }
    W.trailCurve.points = pts; W.trail.geometry.dispose(); W.trail.geometry = new THREE.TubeGeometry(W.trailCurve, 60, 0.18, 6, false); }
  // anime lines
  const sh = W.shotName, f = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  W.afx.set(t, { streak: sh === 'street' ? 0.7 : sh === 'wall' && t < T.wall ? 0.5 : sh === 'idiots' && t > T.open + 0.2 ? 0.35 : 0, angle: sh === 'street' ? 0 : 1.57,
    focus: Math.max(t >= T.block[0] && t < T.block[1] ? 0.6 : 0, f(T.wall, 0.4, 0.8), f(T.heel, 0.35, 0.7), f(T.sling, 0.5, 0.95), f(T.land, 0.3, 0.5), f(T.freeze[1] - 0.1, 0.4, 0.5)), cx: 0.5, cy: 0.47 });
}

function envAt(t) { return t >= T.pay || (t < T.build[0] && false) ? W.WARM : W.ENV; }

function renderAt(t) {
  // every scene motion runs on the frame's own time: the pro look's sub-frames differ only by the camera jitter
  W.ft = t;
  applyEnv(ctx, envAt(t));
  W.fog.U.hfDensity.value = 0.004;
  let sh = shotAt(W.shots, t); W.shotName = sh.name; W.camPos = sh.pos.clone();
  for (let pass = 0; pass < 2; pass++) { propsAt(t); poseYou(t); poseBro(t); poseExtras(t); poseTFT(t); poseVillagers(t); W.scene.updateMatrixWorld(true); }
  // the tie on Bro's chest
  if (W.tie.visible) { W.bro.torso.updateMatrixWorld(true); }
  sh = shotAt(W.shots, t); W.shotName = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.wall, 0.35, 0.9), sk(T.sling, 0.6, 1.3), sk(T.land, 0.3, 0.6), sk(T.crash, 0.5, 0.8), t > T.spin && t < T.sling ? 0.25 * smooth(T.spin, T.sling, t) : 0);
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  W.snow.update(t); W.snow2.update(t); W.snow2.visible = sh.name === 'street' || sh.name === 'crash';
  vfx(t, cam);
  particles(t); W.scene.updateMatrixWorld(true);
  colourAt(t);
  const flash = (t > T.sling && t < T.sling + 0.08 ? 0.35 : 0);
  const steady = ['heel', 'clip', 'block', 'pay', 'hook'].includes(sh.name);
  const span = ['street', 'crash'].includes(sh.name) ? 160 : 60;
  frame(ctx, t, sh, { steady, shake: 0, flash, flashColor: '#eaf8ff', shadowSpan: span, capT: t, captionsOff: T.end - 0.3 });
  return sh.name;
}

async function pfModel(id) { const g = await new GLTFLoader().loadAsync(`/web/assets/polyfork/${id}.glb`); g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g.scene; }
const sized = (o, metres, axis = 'y') => { const b = new THREE.Box3().setFromObject(o), s = b.getSize(v3()); const g = new THREE.Group(); g.add(o); o.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale.setScalar(metres * S / s[axis]); return g; };
const boxOf = (o) => { o.updateMatrixWorld(true); return new THREE.Box3().setFromObject(o); };

export async function setup() {
  ctx = await initStage('ep843', { look: 'pro', avatars: [YOU, BRO, TFT, ...ANIME] });
  remapT(ctx.TL); buildDoorSchedule0();
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.08; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '88px', top: '1330px', webkitTextStroke: '17px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'suspicious', 'nervous', 'scream', 'grin', 'angry', 'terrified', 'scared', 'bored', 'cry', 'pain', 'dizzy', 'blink']);
  W.ENV = { ...DAY, ...P({ top: '#8fa9c4', horizon: '#dfe8f1', haze: '#d9e3ee', sunColor: '#f1f4ff', hemiSky: '#dbe8f7', hemiGround: '#c9d3df' }),
    sunDir: v3(0.45, 0.7, 0.55), sunI: 2.2, sunDisc: 0, hemiI: 0.95, amb: 0.16, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.15, contrast: 1.07,
    clarity: 0.3, bounce: 0.35, fogNear: 160, fogFar: 900, stars: 0, moon: 0, win: 0, lamp: 0 };
  W.WARM = { ...W.ENV, ...P({ top: '#8fa9c4', horizon: '#dfe8f1', haze: '#d9e3ee', sunColor: '#fff1dc', hemiSky: '#ffe6c8', hemiGround: '#c9a98a' }), hemiI: 1.0, amb: 0.2, saturation: 1.2 };
  // ---- the lobby and the front wall ----
  scene.add(X.lobby());
  W.front = X.frontWall(); scene.add(W.front);
  W.wallZ = -44.7;
  // warm pendant light inside, pink / cyan rims
  for (const [x, z] of [[-14, -12], [14, -12], [0, -30]]) { const l = new THREE.PointLight('#ffd9a8', 60, 40, 1.5); l.position.set(x, 13, z); scene.add(l); }
  { const pk = new THREE.DirectionalLight('#ff3399', 0.55); pk.position.set(-30, 18, -40); scene.add(pk); const cy = new THREE.DirectionalLight('#1ab2ff', 0.6); cy.position.set(40, 16, -30); scene.add(cy); }
  // the doors
  W.inner = X.swingDoor(X.DOOR.OPEN, DH, 1); W.innerB = X.swingDoor(X.DOOR.OPEN, DH, -1); scene.add(W.inner, W.innerB);
  W.vest = X.vestibule(VEST); scene.add(W.vest);
  W.outer = X.swingDoor(X.DOOR.OPEN, DH, 1); W.outerB = X.swingDoor(X.DOOR.OPEN, DH, -1); scene.add(W.outer, W.outerB);
  W.door = X.revolvingDoor(); scene.add(W.door);
  W.turbo = X.turboshaft(); scene.add(W.turbo); W.bolts = X.bolts(6, 1.9); scene.add(W.bolts);
  W.flames = X.flames(2); scene.add(W.flames);
  W.ice = X.iceBlock(); scene.add(W.ice);
  W.youHook = v3(-3.2, 0, -12);
  // lounge, desk, fireplace, poster, thermometer
  await Promise.all(PFIDS.map(async (id) => { W['pf_' + id] = await pfModel(id); }));
  { const d = sized(W['pf_grand-front-desk-run-84d70a'], 1.1); d.position.set(12, 0, -30); scene.add(d); const b = boxOf(d); W.deskBack = v3(12, 0, b.min.z - 2.2); W.deskBox = b; }
  { const c = sized(W['pf_waiting-room-chair-5e20cc'], 0.85); c.position.set(-26.5, 0, -11.8); c.rotation.y = Math.PI * 0.5 - 0.35; scene.add(c); W.chairBox = boxOf(c); W.tftSeat = v3(-26.5, 0, -11.8); }
  { const c = sized(W['pf_waiting-room-chair-5e20cc'].clone(true), 0.85); c.position.set(-17, 0, -27); c.rotation.y = Math.PI * 0.25; scene.add(c); }
  { const tb = sized(W['pf_lounge-drum-table-13d029'], 0.5); tb.position.set(-23.5, 0, -14.5); scene.add(tb); }
  for (const [x, z] of [[-29, -2.5], [29, -2.5], [-29, -42], [29, -42]]) { const p = sized(W['pf_potted-shrub-43bd21'].clone(true), 1.2); p.position.set(x, 0, z); scene.add(p); }
  { const ck = sized(W['pf_wall-clock-0c555c'], 0.4); ck.position.set(30.9, 12, -20); ck.rotation.y = -Math.PI / 2; scene.add(ck); }
  W.fire = X.fireplace(); W.fire.position.set(-31.3, 0, -24); W.fire.rotation.y = Math.PI / 2; scene.add(W.fire);
  W.poster = X.poster(); W.poster.position.set(-31.75, 8.2, -6.0); W.poster.rotation.y = Math.PI / 2; scene.add(W.poster);
  W.therm = X.thermometer('72°F'); W.therm.position.set(-31.75, 7.6, -10.2); W.therm.rotation.y = Math.PI / 2; scene.add(W.therm);
  // ---- the street ----
  scene.add(X.snowStreet());
  W.crashX = 690;
  W.blocks = [];
  { const fronts = ['brownstone-row-house-1b84fd', 'corner-tenement-92fb62', 'department-store-ffbd58', 'classical-bank-04954e', 'prewar-apartment-house-1081a6', 'cast-iron-loft-b04b5a', 'narrow-walk-up-41f10c', 'two-storey-shophouse-183790'];
    const H = { 'brownstone-row-house-1b84fd': 13, 'corner-tenement-92fb62': 16, 'department-store-ffbd58': 16, 'classical-bank-04954e': 13, 'prewar-apartment-house-1081a6': 22, 'cast-iron-loft-b04b5a': 18, 'narrow-walk-up-41f10c': 15, 'two-storey-shophouse-183790': 9 };
    let i = 0;
    for (const [z, yaw, xs] of [[-1, 0, [34, 900]], [47, Math.PI, [-140, 900]], [-1, 0, [-140, -34]]]) {
      let x = xs[0];
      while (x < xs[1]) {
        const blk = Math.floor((x + 40) / 120); const cross = (x + 40) - blk * 120; if (cross < 20 && !(z < 0 && x > -40 && x < 40)) { x += 20 - cross + 0.5; continue; }
        const id = fronts[(i * 5 + (z > 0 ? 3 : 0)) % fronts.length]; i++;
        const b = sized(W['pf_' + id].clone(true), H[id]); b.rotation.y = yaw; b.updateMatrixWorld(true); const bb = boxOf(b), w = bb.max.x - bb.min.x, d = bb.max.z - bb.min.z;
        if (x + w > xs[1]) break;
        b.position.set(x + w / 2, 0, z < 0 ? -d / 2 - 0.5 : z + d / 2); scene.add(b); x += w + 0.4;
      }
    }
    // cross-street signs 1ST..6TH on lamp posts at each crossing past the door (the six blocks)
    const ord = ['1ST', '2ND', '3RD', '4TH', '5TH', '6TH'];
    for (let k = 0; k < 7; k++) { const cx = 80 + k * 120 - 40 + 10; const lp = sized(W['pf_street-lamp-136745'].clone(true), 5); lp.position.set(cx, 0.35, 10.5); scene.add(lp);
      const lp2 = sized(W['pf_street-lamp-136745'].clone(true), 5); lp2.position.set(cx, 0.35, 36); lp2.rotation.y = Math.PI; scene.add(lp2);
      if (k < 6) { const sgn = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.4), new THREE.MeshStandardMaterial({ map: textTex(ord[k] + ' ST', { w: 512, h: 140, bg: '#1f6b3a', ink: '#ffffff', size: 100 }), side: THREE.DoubleSide }));
        sgn.position.set(cx, 13, 36.2); sgn.rotation.y = Math.PI; scene.add(sgn); } }
    // lamps near the door, a hydrant, parked cabs, a police car, the newsstand, the snowbank at the crash
    for (const x of [-22, 22]) { const lp = sized(W['pf_street-lamp-136745'].clone(true), 5); lp.position.set(x, 0.35, 10.5); scene.add(lp); }
    { const h = sized(W['pf_fire-hydrant-b68b17'], 0.8); h.position.set(14, 0.35, 10.6); scene.add(h); }
    { const n = sized(W['pf_newsstand-6dfd65'], 2.6); n.position.set(-18, 0.35, 41); n.rotation.y = Math.PI; scene.add(n); }
    W.cabs = []; for (const [x, z, yaw, id] of [[-42, 15.5, Math.PI / 2, 'yellow-cab-8df4a0'], [62, 15.5, Math.PI / 2, 'yellow-cab-8df4a0'], [-60, 30.5, -Math.PI / 2, 'police-cruiser-a2d25e'], [210, 30.5, -Math.PI / 2, 'yellow-cab-8df4a0'], [380, 15.5, Math.PI / 2, 'yellow-cab-8df4a0']]) {
      const c = sized(W['pf_' + id].clone(true), 1.5); c.position.set(x, 0.05, z); c.rotation.y = yaw; scene.add(c); W.cabs.push(c);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1, 0.6, 1), X.std('#ffffff', { roughness: 0.9 })); const cb = boxOf(c); cap.scale.set(cb.max.x - cb.min.x - 0.6, 1, cb.max.z - cb.min.z - 0.6); cap.position.set(x, cb.max.y + 0.1, z); scene.add(cap); }
    W.cab = W.cabs[1];
    { const sb = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), X.std('#f4f8ff', { roughness: 0.85 })); sb.scale.set(1.2, 0.55, 1.4); sb.position.set(W.crashX + 9, 0, ROADZ); scene.add(sb); }
  }
  W.bank = new THREE.Group();
  W.snow = snowfall(scene, { n: 9000, size: v3(160, 42, 70), centre: v3(0, 0, 36) });
  W.snow2 = snowfall(scene, { n: 9000, size: v3(820, 42, 60), centre: v3(380, 0, 30) });
  // ---- the cast ----
  U.skinGlow = 0.12;
  const mk = (av, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); return c; };
  W.you = mk(YOU, '#8a5f43'); W.bro = mk(BRO, '#d4a882'); W.tft = mk(TFT, '#f2c79a');
  W.anime = ANIME.map((a) => { const c = makeCharacter({ avatar: a, alti: false, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); return c; });
  U.skinGlow = 0.1;
  for (const ch of [W.you, W.bro, W.tft, ...W.anime]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  { const c = W.bro; rs(c); c.root.updateMatrixWorld(true); W.tie = tieProp(1.9); const tb = new THREE.Box3().setFromObject(c.torso); const top = c.torso.worldToLocal(v3(0, tb.max.y - 0.25, tb.max.z + 0.04)); W.tie.position.copy(top); c.torso.add(W.tie); }
  W.tie2 = tieProp(1.9); scene.add(W.tie2);
  await loadVillagers(VILL);
  { const hgt = 5.3 * 0.8; W.v = {}; for (const id of VILL) { const v = makeVillager(id, { unit: hgt }); scene.add(v.root); v.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); W.v[id] = v; } }
  // props in hands
  W.drill = X.drill(); W.wrench = X.wrench(); W.mug = X.mug(); W.phone = X.phone(); W.mag = X.magazine(); scene.add(W.drill, W.wrench, W.mug, W.phone, W.mag);
  // effects
  W.sl = X.streaks(scene, 4000);
  W.pp = paperSet(scene, 140);
  W.gls = X.streaks(scene, 600, new THREE.BoxGeometry(0.35, 0.35, 0.35), new THREE.MeshPhysicalMaterial({ color: '#d8f2ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.75, clearcoat: 1, depthWrite: false }));
  W.smoke = smoke(scene, 220);
  { const tex = K.createVfxTextureAtlas(false);
    W.vortex = new THREE.Mesh(K.createPolarRingGeometry(DR + 0.6, DR + 7, 96, 8, 0.12), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#0a3a5a', colorMid: '#1ab2ff', colorInner: '#7ff3ff', colorHot: '#eaffff', additive: true }));
    W.vortex.position.set(0, 0.5, 0); W.vortex.frustumCulled = false; scene.add(W.vortex);
    const hm = new THREE.Mesh(K.createBeamHelixGeometry(24, DR + 1.4, 4.5, 1.1, 220), K.createEnergyRibbonMaterial(tex.noise, { colorOuter: '#0a3a5a', colorMid: '#1ab2ff', colorHot: '#eaffff', additive: true }));
    hm.rotation.x = -Math.PI / 2; hm.frustumCulled = false; W.helix = new THREE.Group(); W.helix.add(hm); W.helix.material = hm.material; W.helix.position.set(0, 0.5, 0); scene.add(W.helix); }
  W.trailCurve = new THREE.CatmullRomCurve3([v3(0, 0, 0), v3(1, 0, 0)]);
  W.trail = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: '#7ff3ff', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); W.trail.frustumCulled = false; scene.add(W.trail);
  W.afx = installActionFX(ctx);
  W.fog = heightFog(scene, { colour: '#dfe8f2', density: 0.004, top: 25, falloff: 0.03, far: 900 });
  W.ft = 0; W.camPos = v3();
  buildDoorSchedule(); W.phiStop = W.aStop + BROK;
  W.shots = shots();
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.45, minEx: 0.8, maxEx: 1.35, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  W.cm.keep(W.door);
  scene.traverse((o) => { if (o.isSprite || o.isPoints || o.isLine) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach((m) => { m.userData.__hf = true; if (o.isSprite) { m.fog = false; m.needsUpdate = true; } }); } });
  W.fog.hookAll();
  // see-through things stay out of the AO pass (it draws them opaque: black panes)
  scene.traverse((o) => { if (o.isMesh && o.material && !Array.isArray(o.material) && o.material.transparent) o.userData.noAO = true; });
  window.__ep843 = { W, THREE, ctx, T, doorA, slingPath };
  console.warn('ep843 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ desk: W.deskBox && [W.deskBox.min.toArray().map((x) => +x.toFixed(1)), W.deskBox.max.toArray().map((x) => +x.toFixed(1))], chair: W.chairBox && [W.chairBox.min.toArray().map((x) => +x.toFixed(1)), W.chairBox.max.toArray().map((x) => +x.toFixed(1))], aS: W.aS, phiStop: W.phiStop }));
  return expose(ctx, (t) => renderAt(t), T.sling + 0.3, T);
}
// the stop angle (before the schedule's own segments): the door turns from spin0 at the ramp, then 0.9 rad/s until the stop
function buildDoorSchedule0() { W.aStop = 0.9 * 0.3 + 0.9 * (T.stop - T.spin0 - 0.6); }
