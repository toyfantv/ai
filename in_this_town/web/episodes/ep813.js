// ep813 ORIG-004 "Your Castle Just Stood Up" (video-farm stories/scripts/ORIG-004_your_castle_just_stood_up.md), ~58 s, 9:16.
// An original: the narrator (Antoni, the house storyteller) tells YOU how you turned your castle into a walking machine to beat
// a dragon, with an over-the-top compliment every ~10 s. Frame 0: the castle half risen over the village (a flash-forward).
// An hour earlier the dragon burns the north tower (mono, the fire in colour). You slam a sketch on the war table; scaffolds
// race up, treadwheel cranes turn; the corner towers are lifted onto foot gears (knees of oak and iron); the King's bed slides
// past ("That's my bedroom!"); the keep is hoisted onto oak thighs as the chest, the drawbridge snaps shut as a jaw; bards;
// the back towers swing on upside down as arms (their battlements fists), the bell tower is craned on as the head. The sky
// goes dark: the dragon. You ring the bell: mono, the window-eyes ignite gold, colour bursts out of them. Gravity steps aside:
// the castle stands, the scaffolds fall away. Battle, shot wide (full bodies, orbits, speed lines): the dragon's fire is
// swallowed by the drawbridge jaw, smoke from the arrow slits; an uppercut (impact frame 1); the tail swing (trails); the
// bell-tower headbutt, BONG (impact frame 2). The castle sits back down, crooked; the dragon stays for your autograph.
// Models: Sketchfab CC BY (Medieval Fortress Kit, Aya Rady; Animated Dragon, LasquetiSpice; crown), Polyfork CC BY (the
// Medieval Village kit); gears, scaffolds, cranes, thighs, the bell head, the drawbridge in code (engine/mech813.js).
// Anti-ghosting: discrete switches (impact frames, pops, visibility) are decided on the frame's own time (W.ft = t, the
// shutter's sub-frames keep it), the camera shake too. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX, weaponTrail } from '../engine/actionfx.js';
import * as KX from '../engine/vfxkit/index.js';
import { loadModel, fitModel } from '../engine/unh770.js';
import { lightShaft } from '../engine/shred797.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { splinters } from '../engine/tree805.js';
import * as X from '../engine/mech813.js';
import { buildKit } from '/web/assets/pfkits/medieval/kit.mjs';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93, S = 3.4;
const YOU = 'farm_bacon_hair', KING = 'farm_grandpa';
const VILL = ['farm_noob', 'farm_grandma', 'farm_old_man', 'farm_bacon_girl', 'farm_ep34_soldier_a', 'farm_ep28_oldlady'];
const R = X.rnd;

// ---- places (studs) ----
const HILL = { x: 0, z: 0, r: 190, h: 14 };
const VC = v3(10, 0, 300);                 // the village square (the kit's centre)
const NT = v3(-760, 0, -1150);             // the north tower's hill
const ROOM = v3(4000, 400, 0);               // the King's bedroom (its own set)
const H = (x, z) => {                      // the ground: the castle hill, rolling fields, flat round the village
  const dc = Math.hypot(x, z), dv = Math.hypot(x - VC.x, z - VC.z), dn = Math.hypot(x - NT.x, z - NT.z);
  const k = Math.max(0, 1 - dc / HILL.r), hill = HILL.h * k * k * (3 - 2 * k);
  const roll = (Math.sin(x * 0.011) * 2.5 + Math.sin(z * 0.013 + 1.3) * 2.2 + Math.sin((x + z) * 0.004) * 4) * smooth(150, 320, dc) * smooth(90, 200, dv);
  const kn = Math.max(0, 1 - dn / 260), nh = 130 * kn * kn * (3 - 2 * kn);
  return hill + roll + nh;
};
const GY = HILL.h;                         // the castle's floor
const C0 = v3(0, GY, 0);                   // the mech's footprint (its root)

// ---- the timeline: the narration's line and word times (build/ep813/timeline.json) ----
let T = {};
function times(TL) {
  const L = TL.lines.map((l) => l.start), w = (txt, after = 0) => { const c = TL.captions.find((c) => c.start >= after - 0.01 && c.text.toLowerCase().replace(/[^a-z]/g, '') === txt); return c ? c.start : null; };
  T = { hook: 0, flash: L[1], table: L[2], slam: L[2] + 0.15, build: L[3], knees: L[4], king: L[5], chest: L[6], jaw: w('jaw', L[6]) ?? 21.4,
    bards: L[7], fists: L[8], fistsW: w('fists', L[8]) ?? 26.6, head: w('bell', L[8]) ?? 27.3, dark: L[9], darkW: w('dark', L[9]) ?? 30.2,
    ring: L[10], dong: w('bell', L[10]) ?? 32.5, open: w('open', L[10]) ?? 33.8, eyes: w('eyes', L[10]) ?? 34.45,
    stand: L[11], fire: L[12], fireW: w('fire', L[12]) ?? 38.4, swallow: w('swallows', L[12]) ?? 39.5,
    punch: L[13], hit: w('back', L[13]) ?? 41.65, swing: L[14], butt: L[15], bong: w('headbutt', L[15]) ?? 46.5,
    sit: L[16], sitW: w('sits', L[16]) ?? 49.65, end: L[17], dur: TL.duration };
  T.hookAs = T.stand + 1.15;               // frame 0 shows the castle as it stands at this moment (the flash-forward)
}

// ---- helpers ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const eio = (u) => easeInOut(clamp(u));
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
const relax = (c, s, z = 0.08) => { c.arms[s].rotation.z = z * c.sx[s]; };
function armsUp(c, k = 1) { for (const s of [0, 1]) { c.arms[s].rotation.set(0, 0, c.sx[s] * 2.6 * k); c.elbow[s].rotation.x = -0.3 * k; } }
const onG = (x, z, dy = 0) => v3(x, H(x, z) + dy, z);
function walkLegs(c, ph, amp = 0.5) { c.legs[0].rotation.x = Math.sin(ph) * amp; c.legs[1].rotation.x = -Math.sin(ph) * amp; c.knee?.forEach((k, i) => { k.rotation.x = Math.max(0, Math.sin(ph + (i ? Math.PI : 0) + 1.2)) * amp * 1.2; }); }

// ================= the mech's pose over time =================
// build flags + joint angles. During the build the chest group is moved (in the root's frame) from the keep's old place.
const KEEP0 = v3(0, 0, -46);               // the keep's place in the old castle (root frame)
const ARM0 = [v3(-58, 0, -64), v3(58, 0, -64)];   // the back towers (they become the arms)
const HEAD0 = v3(0, 22, -92);              // the bell tower, on its shaft (the shaft stays)
function mechState(t) {
  const s = { crouch: 1.05, lean: 0, twist: 0, armL: [0.15, 0.12], armR: [0.15, 0.12], jaw: 0, eyes: 0, bell: 0, nod: 0, spin: 0, shinY: [0, 0],
    feetOn: true, thighOn: true, chestBuilt: true, armsOn: [true, true], headOn: true, fistK: 1, rootYaw: 0, rootRoll: 0, rootPitch: 0, rootPos: C0.clone() };
  const at = t < T.flash ? T.hookAs : t;
  // ---- before the build: the old castle ----
  if (at < T.knees) { s.feetOn = false; s.thighOn = false; s.chestBuilt = false; s.armsOn = [false, false]; s.headOn = false; s.chestK = 0; return s; }
  // the corner towers lifted, the foot gears slid under them, lowered
  if (at < T.chest) {
    s.thighOn = false; s.chestBuilt = false; s.armsOn = [false, false]; s.headOn = false; s.chestK = 0;
    for (const i of [0, 1]) { const t0 = T.knees + 0.35 + i * 0.5; const up = smooth(t0, t0 + 1.0, at) * (1 - smooth(t0 + 2.2, t0 + 3.0, at)); s.shinY[i] = up * 9 - (1 - smooth(t0 + 1.0, t0 + 2.1, at)) * 0; }
    s.footSlide = [0, 1].map((i) => { const t0 = T.knees + 1.2 + i * 0.5; return 1 - eio((at - t0) / 1.1); });
    s.spin = (at - T.knees) * 0.8;
    return s;
  }
  // the keep hoisted onto the thighs (crouched); the jaw snaps shut on "jaw"
  s.chestK = eio((at - T.chest - 0.2) / 2.0);
  s.thighOn = at >= T.chest + 0.05; s.thighK = eio((at - T.chest) / 0.6);
  s.chestBuilt = s.chestK >= 1;
  s.jaw = at < T.jaw - 0.35 ? 0.9 : at < T.jaw ? 0.9 + 0.1 * smooth(T.jaw - 0.35, T.jaw - 0.1, at) : at < T.jaw + 0.12 ? 1 - eio((at - T.jaw) / 0.12) : 0;
  s.spin = (at - T.chest) * 0.3;
  // the arms swing on (one after the other), the fists fold, the head is craned on
  s.armK = [0, 1].map((i) => eio((at - T.fists + 0.25 - i * 0.35) / 1.3));
  s.armsOn = s.armK.map((k) => k >= 1);
  s.fistK = eio((at - T.fistsW + 0.1) / 0.45);
  s.headK = eio((at - T.head) / 1.35); s.headOn = s.headK >= 1;
  s.bell = (at > T.head + 1.3 ? Math.sin((at - T.head - 1.3) * 5) * 0.12 * Math.exp(-(at - T.head - 1.3) * 0.9) : 0);
  // the bell rung: swings; the eyes ignite
  if (at >= T.dong - 0.25) { const a = at - T.dong + 0.25; s.bell = Math.sin(a * 4.2) * 0.42 * Math.exp(-a * 0.35); }
  s.eyes = smooth(T.open - 0.2, T.eyes + 0.1, at);
  // gravity steps aside: it stands
  const up = eio((at - T.stand + 0.05) / 2.2);
  s.crouch = lerp(1.05, 0.06, up);
  s.lean = lerp(0.12, -0.04, up);
  s.armL = [lerp(0.15, 0.05, up), lerp(0.12, 0.18, up)]; s.armR = [lerp(0.15, 0.05, up), lerp(0.12, 0.18, up)];
  if (at >= T.stand + 2.2) s.eyes = 1;
  // ---- the battle ----
  if (at >= T.fire - 0.2) {   // a guard pose; the jaw opens for the fire, clamps on "swallows"
    const g = smooth(T.fire - 0.2, T.fire + 0.5, at);
    s.armL = [lerp(s.armL[0], -0.7, g), lerp(s.armL[1], 0.35, g)]; s.armR = [lerp(s.armR[0], -0.5, g), lerp(s.armR[1], 0.3, g)]; s.lean = lerp(s.lean, 0.08, g);
    s.jaw = at < T.fireW - 0.3 ? smooth(T.fire, T.fireW - 0.3, at) * 0.3 : at < T.swallow - 0.12 ? 0.3 + 0.7 * smooth(T.fireW - 0.3, T.fireW, at) : at < T.swallow ? 1 - eio((at - T.swallow + 0.12) / 0.12) : 0;
    s.crouch = lerp(0.06, 0.2, g); s.twist = -0.1 * g;
  }
  if (at >= T.punch) {         // the uppercut (right): wind back, then up through the jaw
    const w = smooth(T.punch, T.hit - 0.28, at), u = eio((at - T.hit + 0.24) / 0.24), r = smooth(T.hit + 0.4, T.swing, at);
    s.armR = [lerp(lerp(-0.5, 0.55, w), -2.55, u) * (1 - r) + -0.4 * r, lerp(0.3, 0.05, u)];
    s.twist = lerp(lerp(-0.1, 0.32, w), -0.38, u) * (1 - r);
    s.crouch = lerp(lerp(0.2, 0.42, w), 0.0, u) * (1 - r) + 0.12 * r;
    s.lean = lerp(lerp(0.08, 0.15, w), -0.12, u) * (1 - r) + 0.05 * r;
  }
  if (at >= T.swing) {         // the tail swing: the left arm out to the side, the whole castle turns twice
    const g = smooth(T.swing, T.swing + 0.35, at), sp = eio((at - T.swing - 0.3) / (T.butt - T.swing - 0.45));
    s.armL = [lerp(-0.4, -0.15, g), lerp(0.35, 1.35, g)];
    s.rootYaw = sp * Math.PI * 4;
    s.lean = -0.06 * g; s.crouch = 0.15;
  }
  if (at >= T.butt - 0.15) {   // the headbutt: pull in, nod down hard on the BONG, recoil
    const p = smooth(T.butt - 0.15, T.bong - 0.12, at), hit = eio((at - T.bong + 0.12) / 0.12), rec = smooth(T.bong, T.bong + 0.9, at);
    s.armL = [lerp(-0.15, -1.25, p), lerp(1.35, 0.25, p)]; s.armR = [-1.25 * p, 0.25 * p];
    s.lean = lerp(-0.12 * p, 0.42, hit) * (1 - rec * 0.85); s.nod = lerp(0, 0.35, hit) * (1 - rec);
    s.crouch = 0.15 + 0.1 * hit * (1 - rec);
    s.armL = s.armL.map((x) => x * (1 - rec)); s.armR = s.armR.map((x) => x * (1 - rec));
  }
  if (at >= T.sit) {           // sits back down, crooked
    const d = eio((at - T.sit) / 2.4);
    s.crouch = lerp(0.12, 1.32, d); s.lean = lerp(0.04, -0.06, d); s.rootRoll = 0.05 * d; s.rootYaw = 0.12 * d;
    s.armL = [lerp(0, 0.2, d), lerp(0.1, 0.32, d)]; s.armR = [lerp(0, 0.25, d), lerp(0.1, 0.2, d)];
    s.shinY = [0, -2.2 * d];
  }
  return s;
}

// set the rig from a state (+ the build moves: the keep from its old place, the standalone arms / head)
function poseMech(t) {
  const s = mechState(t), L = W.mech; W.ms = s;
  L.root.position.copy(s.rootPos); L.root.rotation.set(s.rootPitch, s.rootYaw, s.rootRoll, 'YXZ');
  L.pose({ crouch: s.crouch, lean: s.lean, twist: s.twist, armL: s.armL, armR: s.armR, jaw: s.jaw, eyes: s.eyes, bell: s.bell, nod: s.nod, spin: s.spin, shinY: s.shinY });
  L.thighs.forEach((x) => { x.visible = s.thighOn; x.scale.set(1, s.thighK ?? 1, 1); });
  L.knees.forEach((x) => { x.visible = s.thighOn; x.scale.setScalar(Math.max(0.001, s.thighK ?? 1)); });
  L.feet.forEach((x, i) => { x.visible = s.feetOn; x.position.z = (s.footSlide?.[i] ?? 0) * 34; });
  L.hips.forEach((x) => { x.visible = s.thighOn; });
  // the keep: from its old place on the ground, up the crane's arc, onto the hips
  const hipLocal = L.chest.position.clone(), rot0 = L.chest.rotation.clone();
  const k = s.chestK ?? 1;
  if (k < 1) {
    const from = KEEP0.clone(), arc = lp3(from, hipLocal, k); arc.y += Math.sin(k * Math.PI) * 26;
    L.chest.position.copy(arc); L.chest.rotation.set(lerp(0, rot0.x, k), 0, Math.sin(k * Math.PI) * 0.06, 'YXZ');
  }
  L.root.updateMatrixWorld(true);
  // arms: the rig arm hidden until it arrives; the standalone tower flies from the ground (upright) to the rig arm's pose (flipped)
  for (const i of [0, 1]) {
    const rig = L.arms[i], ga = W.armG[i], kk = s.armK?.[i] ?? (s.armsOn[i] ? 1 : 0);
    rig.visible = s.armsOn[i]; L.shoulders[i].children[0].visible = s.armsOn[i] || kk > 0.02;
    rig.userData.fist.scale.set(1, Math.max(0.001, s.fistK), 1); rig.userData.fist.visible = s.fistK > 0.01;
    if (s.armsOn[i]) { ga.visible = false; continue; }
    ga.visible = true;
    const a0 = L.root.localToWorld(ARM0[i].clone()), q0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s.rootYaw, 0));
    rig.updateMatrixWorld(true); const p1 = v3(), q1 = new THREE.Quaternion(), sc = v3(); rig.matrixWorld.decompose(p1, q1, sc);
    const p = lp3(a0, p1, kk); p.y += Math.sin(kk * Math.PI) * 40 - (kk > 0 ? 0 : 0);
    ga.position.copy(p); ga.quaternion.copy(q0).slerp(q1, smooth(0.2, 0.85, kk));
    // the upright tower's base is at its origin; the rig arm hangs from the shoulder (flipped): same pivot convention
  }
  // the head: from its shaft to the neck
  { const rig = L.head, gh = W.headG, kk = s.headK ?? (s.headOn ? 1 : 0);
    rig.visible = s.headOn;
    if (s.headOn) gh.visible = false; else {
      gh.visible = true;
      const a0 = L.root.localToWorld(HEAD0.clone()); rig.updateMatrixWorld(true); const p1 = v3(), q1 = new THREE.Quaternion(), sc = v3(); rig.matrixWorld.decompose(p1, q1, sc);
      const p = lp3(a0, p1, kk); p.y += Math.sin(kk * Math.PI) * 30; gh.position.copy(p); gh.quaternion.copy(new THREE.Quaternion()).slerp(q1, kk);
      gh.userData.eyes.forEach((e) => { e.material = W.eyeOff; });
    } }
  L.root.updateMatrixWorld(true);
  return s;
}

// ================= the dragon =================
function dragonAt(t) {
  const D = W.dragon, L = W.mech, o = { pos: v3(), yaw: 0, pitch: 0, roll: 0, vis: true, flap: 1.0, fire: 0 };
  const ft = t;
  if (ft >= T.flash && ft < T.table) {          // the flashback: circling the north tower, breathing fire at it
    const u = (ft - T.flash), a = -0.6 + u * 0.55, r = 120, c = NT.clone().setY(NT.y + 130);
    o.pos.set(c.x + Math.sin(a) * r, c.y + 40 + Math.sin(u * 1.3) * 8, c.z + Math.cos(a) * r);
    o.yaw = a + Math.PI / 2 + 0.55; o.roll = -0.35; o.pitch = 0.12;
    o.fire = ft > T.flash + 0.9 && ft < T.flash + 3.0 ? 1 : 0;
    return o;
  }
  if (ft < T.dark) { o.vis = false; return o; }
  if (ft < T.stand) {                           // rises over the ridge, comes in
    const u = (ft - T.dark) / (T.stand - T.dark);
    o.pos.copy(lp3(v3(-260, 140, -1150), v3(-140, 240, -380), easeOut(u))); o.pos.y += Math.sin(u * 9) * 6;
    o.yaw = yawTo(o.pos, C0) ; o.pitch = -0.15 * (1 - u); o.flap = 1.1;
    return o;
  }
  if (ft < T.fire) {                            // swoops round to the front
    const u = eio((ft - T.stand) / (T.fire - T.stand)), a = lerp(-2.4, 0.15, u), r = lerp(330, 150, u);
    o.pos.set(Math.sin(a) * r, lerp(220, 118, u), Math.cos(a) * r); o.yaw = a + Math.PI * 0.5 + (Math.PI * 0.5) * u; o.roll = -0.4 * (1 - u); o.flap = 1.2;
    return o;
  }
  const hover = v3(10, 112, 150);
  if (ft < T.punch) {                           // hovers, breathes fire at the mouth
    o.pos.copy(hover); o.pos.y += Math.sin(ft * 2.1) * 3; o.yaw = Math.PI + 0.06; o.pitch = 0.1;
    o.fire = ft > T.fireW - 0.25 && ft < T.swallow + 0.05 ? 1 : 0; o.flap = 1.0;
    return o;
  }
  if (ft < T.swing) {                           // closes in; the uppercut catches its jaw; flips back
    const hitP = W.hitPos;                       // where the fist is at the hit
    if (ft < T.hit) { const u = eio((ft - T.punch) / (T.hit - T.punch)); o.pos.copy(lp3(hover, hitP.clone().add(W.headOff), u)); o.yaw = Math.PI; o.pitch = lerp(0.1, -0.15, u); o.snapHead = lp3(hover.clone().sub(W.headOff), hitP, u); o.snapK = 1; }
    else { const a = ft - T.hit, k = 1 - Math.exp(-a * 2.2); o.pos.copy(hitP).add(W.headOff).add(v3(30 * k, 70 * k - 22 * a * a * 0.4, 70 * k)); o.yaw = Math.PI + k * 0.6; o.pitch = -Math.min(a * 6.5, Math.PI * 1.6) * (1 - smooth(0.9, 1.6, a)) - 0.4 * smooth(0.9, 1.6, a); o.roll = 0.3 * k; o.flap = 0.5; }
    return o;
  }
  if (ft < T.butt - 0.15) {                     // grabbed by the tail, swung round twice
    const g = smooth(T.swing, T.swing + 0.3, ft);
    const fist = L.fistAt(0), c = L.root.position.clone().setY(fist.y);
    const out = fist.clone().sub(c).setY(0).normalize();
    const p = fist.clone().addScaledVector(out, W.dragon.len * 0.48).add(v3(0, -6, 0));
    const pre = W.preSwing; o.pos.copy(lp3(pre, p, g)); o.yaw = Math.atan2(out.x, out.z) + Math.PI * 0.5 * 0; o.yaw = Math.atan2(-out.x, -out.z) + Math.PI; o.yaw = Math.atan2(out.x, out.z);
    o.pitch = 0.15; o.roll = 1.2 * g; o.flap = 0.35;
    return o;
  }
  if (ft < T.bong + 0.02) {                     // flung to the front, pulled in for the headbutt
    const u = eio((ft - T.butt + 0.15) / (T.bong - T.butt + 0.15)), tgt = W.buttPos.clone().add(W.headOff);
    o.pos.copy(lp3(v3(0, 150, 160), tgt, u)); o.yaw = Math.PI; o.pitch = lerp(0, -0.25, u); o.flap = 0.6; o.snapHead = lp3(v3(0, 150, 160).sub(W.headOff), W.buttPos, u); o.snapK = 1;
    return o;
  }
  if (ft < T.end - 0.4) {                       // dazed: reels back, a slow wobble
    const a = ft - T.bong, k = 1 - Math.exp(-a * 1.5);
    o.pos.copy(W.buttPos).add(W.headOff).add(v3(70 * k, -18 * k + Math.sin(a * 3) * 4, 45 * k)); o.yaw = Math.PI + Math.sin(a * 2.3) * 0.25; o.roll = Math.sin(a * 1.9) * 0.3; o.pitch = 0.2 * Math.sin(a * 1.4); o.flap = 0.55;
    return o;
  }
  // perched by the bell tower, a scroll and a quill held out to camera
  const top = L.headTop(); o.pos.copy(top).add(v3(-60, -30, -20)); o.yaw = 0.55; o.pitch = 0.05; o.flap = 0.45;
  o.snapHead = top.clone().add(v3(-17 + Math.sin(ft * 1.7) * 0.6, -16 + Math.sin(ft * 2) * 1.2, 12)); o.snapK = 1;
  return o;
}
function poseDragon(t) {
  const D = W.dragon, o = dragonAt(t);
  D.root.visible = o.vis; if (!o.vis) { W.fireOn = 0; return o; }
  D.set(t * o.flap * 0.95);
  D.root.position.copy(o.pos); D.root.rotation.set(o.pitch, o.yaw, o.roll, 'YXZ'); D.root.updateMatrixWorld(true);
  if (o.snapHead) { const h = D.at(D.head); D.root.position.add(o.snapHead.clone().sub(h).multiplyScalar(o.snapK)); D.root.updateMatrixWorld(true); }
  W.fireOn = o.fire;
  return o;
}

// ================= the people =================
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true;
  let hr = null, hl = null, fc = 'neutral', look = null, lean = 0.04;
  const tb = W.table;
  if (t < T.flash) {                             // the hook: in the square, frozen, looking up
    place(c, W.sq[0], Math.PI + 0.15); fc = 'surprised'; look = v3(0, 110, 0); lean = -0.08;
  } else if (t < T.table) { c.root.visible = false; return;
  } else if (t < T.build) {                      // the war table: slams the sketch down, points up at the walls
    place(c, tb.clone().add(v3(0, 0, 5.2)), Math.PI);
    const sl = smooth(T.slam - 0.35, T.slam, t) * (1 - smooth(T.slam + 0.25, T.slam + 0.6, t));
    if (t < T.slam + 1.2) { hr = tb.clone().add(v3(1.5, 3.4 + (1 - sl) * 2.5, 1.6)); hl = tb.clone().add(v3(-1.5, 3.4 + (1 - sl) * 2.5, 1.6)); lean = 0.25 * sl + 0.1; fc = 'focused'; look = tb.clone().add(v3(0, 3, 0)); }
    else { hr = side(c, 0, 1.0, 6.4, 1.6); fc = 'grin'; look = v3(0, 40, -40); lean = -0.05; }
  } else if (t < T.ring) {                       // on the scaffold, watching the build
    if (t < T.king) { place(c, W.crane[1].position.clone().add(v3(-8, 0, 10)), -Math.PI * 0.75); fc = 'focused'; look = v3(12, 20, 0); hr = side(c, 0, 1.2, 5.8, 1.2); }
    else { c.root.visible = false; return; }
  } else if (t < T.stand) {                      // the bell rope: grabs it, pulls
    place(c, W.ropeFoot.clone(), Math.PI * 0.95);
    const pull = smooth(T.ring + 0.15, T.dong - 0.1, t), back = t > T.dong ? Math.sin((t - T.dong) * 4.2) * 0.4 : 0;
    const rp = W.ropeAt(5.6 - pull * 1.5 + back);
    hr = rp.clone().add(v3(0.25, 0.6, 0)); hl = rp.clone().add(v3(-0.2, -0.5, 0));
    lean = -0.08 - pull * 0.18; fc = t < T.dong ? 'focused' : 'grin'; look = t < T.dong ? rp.clone().add(v3(0, 8, 0)) : W.mech.headFront();
  } else if (t < T.fire) {                       // the square again, cheering
    place(c, W.sq[0], Math.PI + 0.15); armsUp(c, 0.9); fc = 'grin'; look = v3(0, 120, 0);
  } else { c.root.visible = false; return; }
  c.torso.rotation.x = lean;
  for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else if (!(t >= T.stand && t < T.fire)) relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.2);
  c.root.updateMatrixWorld(true);
}
function poseVillagers(t) {
  W.vill.forEach((c, i) => {
    rs(c); c.root.visible = true; let fc = 'neutral', look = null;
    if (t < T.flash || (t >= T.stand && t < T.fire)) {        // the square
      place(c, W.sq[i + 1], Math.PI + (R(i) - 0.5) * 0.6);
      if (t < T.flash) { fc = i % 2 ? 'shocked' : 'surprised'; c.torso.rotation.x = -0.1; for (const s of [0, 1]) relax(c, s, 0.25); }
      else { armsUp(c, 0.6 + 0.4 * Math.abs(Math.sin(t * 5 + i))); fc = i % 3 ? 'grin' : 'laugh'; }
      look = v3(0, 110, 0);
    } else if (t >= T.table && t < T.build) {               // round the war table, leaning in
      const a = -0.9 + i * 0.36, p = W.table.clone().add(v3(Math.sin(a) * 6.5, 0, Math.cos(a) * -6.5 + (i > 2 ? 0 : 0)));
      if (i > 4) { c.root.visible = false; return; }
      place(c, p, yawTo(p, W.table)); c.torso.rotation.x = 0.18 + (t > T.slam + 1.2 ? -0.3 : 0); fc = t > T.slam + 1.2 ? 'surprised' : 'focused';
      look = t > T.slam + 1.2 ? v3(0, 40, -40) : W.table.clone().add(v3(0, 3, 0)); for (const s of [0, 1]) relax(c, s);
    } else if (t >= T.build && t < T.fists + 1.5) {          // two walk the treadwheels; the rest haul ropes; three bards
      if (i < 2) { const cr = W.crane[i], wh = cr.userData.wheel; wh.updateMatrixWorld(true); const p = wh.localToWorld(v3(0, -8.2, 0.6)); place(c, p, cr.rotation.y + Math.PI / 2); walkLegs(c, t * 7 + i, 0.55); c.torso.rotation.x = 0.15; fc = 'focused'; for (const s of [0, 1]) relax(c, s, 0.2); }
      else if (t >= T.bards && t < T.fists) {   // bards in the foreground
        const p = W.bardAt[i - 2]; if (!p) { c.root.visible = false; return; }
        const o2 = W.bardAt[i === 3 ? 2 : 1]; place(c, p, i === 2 ? 0.45 : yawTo(p, o2)); fc = i === 2 ? 'happy' : 'angry'; look = i === 2 ? W.mech.headFront() : o2.clone().add(v3(0, 5, 0));
        if (i === 2) { reach(c, 0, W.lute.position.clone().add(v3(0.3, 0.6, 0.4))); reach(c, 1, W.lute.position.clone().add(v3(-1.6, 1.2, 0.3))); }
        else { reach(c, 0, side(c, 0, 1.2, 4.6, 2.6)); relax(c, 1); c.torso.rotation.x = 0.12; }
      } else { const p = W.haulAt[i - 2]; place(c, p, yawTo(p, v3(0, 0, -20))); c.torso.rotation.x = -0.35; fc = 'focused'; const h = side(c, 0, 0.5, 3.6, 2.2); reach(c, 0, h); reach(c, 1, h.clone().add(v3(0, 0.3, 0))); walkLegs(c, 0.8, 0.3); }
    } else { c.root.visible = false; return; }
    if (look) lookAtP(c, look, 0.7);
    face(c, fc, t, 0.4 + i * 0.17);
    c.root.updateMatrixWorld(true);
  });
  W.lute.visible = t >= T.bards && t < T.fists;
}
function poseKing(t) {
  const c = W.king; rs(c);
  const on = t >= T.king - 0.05 && t < T.chest; c.root.visible = on; W.room.visible = on;
  if (!on) return;
  const tilt = smooth(T.king + 0.05, T.king + 0.9, t) * 0.35;
  W.room.rotation.set(0, 0, tilt); W.room.updateMatrixWorld(true);
  // the bed slides across the tilting floor behind him
  W.bed.position.x = lerp(9, -7, eio((t - T.king - 0.2) / 1.1)); W.bed.rotation.y = -0.15 * smooth(T.king, T.king + 1, t);
  const p = W.room.localToWorld(v3(1.5, 0, 6)); place(c, p, 0.25); c.root.rotation.z = tilt * 0.6;
  c.torso.rotation.x = -0.06;
  reach(c, 0, side(c, 0, 2.2, 3.4, 1.8));            // the candle hand
  const flail = Math.sin(t * 9) * 0.6; c.arms[1].rotation.set(-1.8 + flail * 0.3, 0, -c.sx[1] * 0.5);
  face(c, 'shocked', t, 0.1, { noBlink: true }); lookAtP(c, W.room.localToWorld(v3(-6, 4, -2)), 0.5);
  c.root.updateMatrixWorld(true);
  const h = side(c, 0, 2.2, 3.4, 1.8); W.candle.position.copy(h).add(v3(0, -0.3, 0));
}

// ================= props over time =================
function propsAt(t) {
  const s = W.ms, L = W.mech;
  // scaffolds round the corner towers (rise in the build), a big one round the whole machine (with the keep), both fall when it stands
  const fall = smooth(T.stand + 0.1, T.stand + 1.9, t);
  const hookFall = t < T.flash ? 0.55 + 0.45 * smooth(-0.4, 2.2, t) : 0;
  W.scaf.forEach((sc, i) => { const g = t < T.flash ? 1 : eio((t - T.build - i * 0.25) / 1.6); sc.set(g, t < T.flash ? hookFall : fall, i * 13); sc.visible = sc.visible && t >= (t < T.flash ? -1 : T.build); });
  { const g = t < T.flash ? 1 : eio((t - T.chest - 0.1) / 2.2); W.bigScaf.set(g, t < T.flash ? hookFall : fall, 77); W.bigScaf.visible = W.bigScaf.visible && (t < T.flash || t >= T.chest); }
  // cranes: wheel turns while loading; jib yaw to the load; hook to the load's lifting point
  const loads = [];
  if (t >= T.knees && t < T.chest) loads.push([0, L.shins[0].getWorldPosition(v3()).add(v3(0, 50, 0))], [1, L.shins[1].getWorldPosition(v3()).add(v3(0, 50, 0))]);
  else if (t >= T.chest && t < T.chest + 2.4) { const k = L.chest.getWorldPosition(v3()).add(v3(0, 44, 0)); loads.push([0, k.clone().add(v3(-14, 0, 0))], [1, k.clone().add(v3(14, 0, 0))]); }
  else if (t >= T.fists - 0.3 && t < T.head) loads.push([0, W.armG[0].getWorldPosition(v3())], [1, W.armG[1].getWorldPosition(v3())]);
  else if (t >= T.head && t < T.head + 1.5 && W.headG.visible) { const h = W.headG.getWorldPosition(v3()).add(v3(0, 38, 0)); loads.push([0, h], [1, h]); }
  W.crane.forEach((cr, i) => {
    const ld = loads.find((l) => l[0] === i);
    const fallen = t >= T.stand + 0.4 && t >= T.flash;
    cr.visible = (t >= T.build && !fallen) || (t < T.flash);
    if (!cr.visible) return;
    const busy = ld ? 1 : 0.15;
    cr.set(t * 1.3 * busy + i, ld ? ld[1] : null);
    if (ld) { const yaw = yawTo(cr.position, ld[1]); cr.userData.jib.rotation.y = wrap(yaw - cr.rotation.y); }
  });
  // the foot gears roll in
  // chains on the lifted towers
  W.chains.forEach((ch, i) => { if (t >= T.knees && t < T.knees + 3.6) { const top = L.shins[i].getWorldPosition(v3()).add(v3(0, 50, 0)); const cr = W.crane[i].tip(); ch.set(cr, top, 0.4, 1); } else ch.set(v3(), v3(1, 0, 0), 0, 0); });
  // the bell rope (from the bell down to the scaffold) while the build is up
  { const on = t >= T.head + 1.3 && t < T.stand + 0.4; W.rope.visible = on; W.ropeBoard.visible = t >= T.head && t < T.stand + 0.4; if (on) { L.bell.updateMatrixWorld(true); const top = L.bell.localToWorld(v3(0, -6, 0)), bot = W.ropeFoot.clone().add(v3(0, 4, 0)); W.ropeAt = (y) => lp3(bot, top, clamp((y - 4) / top.distanceTo(bot))).add(v3(0, 0, 0)); const pull = t > T.ring + 0.15 && t < T.dong + 0.6 ? smooth(T.ring + 0.15, T.dong - 0.1, t) * 1.5 : 0; const b2 = bot.clone().add(v3(0, -pull, 0)); const d = top.clone().sub(b2); W.rope.position.copy(b2); W.rope.scale.set(1, d.length(), 1); W.rope.quaternion.setFromUnitVectors(v3(0, 1, 0), d.normalize()); } }
  // the war table and the tapestry
  W.tableG.visible = t >= T.table && t < T.build + 0.1;
  { const u = eio((t - T.slam + 0.4) / 0.4); W.tap.scale.set(1, Math.max(0.02, u), 1); W.tap.position.z = lerp(-1.5, 0, u); }
  // the north tower: collapses in the flashback
  { const a = t - (T.flash + 2.3), c = smooth(0, 1.4, a); W.north.rotation.set(0.35 * c, 0, 0.28 * c); W.north.position.y = H(NT.x, NT.z) - 40 * c * c; W.north.visible = t >= T.flash && t < T.table; }
  // scroll + quill at the end, held at the dragon's jaw
  { const on = t >= T.end - 0.4 && W.dragon.root.visible; W.scroll.visible = on; if (on) { const h = W.dragon.at(W.dragon.head); W.scroll.position.copy(h).add(v3(2, -3.5, 5)); W.scroll.rotation.set(0.1, 0.35, -0.12); } }
}

// ================= particles: fire, smoke, debris, dust =================
function particles(t) {
  const sl = [], dl = [], fl = [], L = W.mech, D = W.dragon;
  // the fire breath: a stream from the dragon's jaw along its facing
  if (W.fireOn) {
    const h = D.at(D.head), dir = v3(0, 0, 1).applyQuaternion(D.root.quaternion).normalize();
    let tgt = null; if (t >= T.fire) { tgt = L.mouthAt(); }
    if (t < T.table) tgt = W.north.getWorldPosition(v3()).add(v3(0, 40, 0));
    const d = tgt ? tgt.clone().sub(h).normalize() : dir;
    const rate = 70;
    for (let k = Math.ceil((t - 0.9) * rate); k <= Math.floor(t * rate); k++) { const t0 = k / rate; fl.push({ t0, pos: h.clone().addScaledVector(d, 4), vel: d.clone().multiplyScalar(110 + R(k) * 40).add(v3((R(k + 1) - 0.5) * 14, (R(k + 2) - 0.5) * 12, (R(k + 3) - 0.5) * 14)), size: 7 + R(k + 4) * 5, grow: 3.5, dur: 0.9, color: k % 3 ? '#ffb347' : '#ff6a1a', alpha: 0.95, rise: 6, sink: tgt && t >= T.fire ? tgt : null }); }
  }
  // the fire swallowed: smoke out of the arrow slits after the clamp
  if (t >= T.swallow && t < T.swallow + 3.5) { L.chest.updateMatrixWorld(true); L.slits.forEach((sp, j) => { const p = L.chest.localToWorld(sp.clone()); for (let k = 0; k < 6; k++) dl.push({ t0: T.swallow + 0.05 + k * 0.15 + j * 0.03, pos: p, vel: v3((R(j * 9 + k) - 0.5) * 4, 3, 9), size: 5, grow: 2.6, dur: 2.2, color: k % 2 ? '#4a4440' : '#6a625c', alpha: 0.75, rise: 5 }); }); }
  // the flashback: the north tower's fire and smoke, the collapse dust
  if (t >= T.flash && t < T.table) {
    const nt = W.north.getWorldPosition(v3());
    for (let k = 0; k < 40; k++) { const t0 = T.flash + 1.4 + k * 0.08; if (t0 > t) break; dl.push({ t0, pos: nt.clone().add(v3((R(k) - 0.5) * 16, 30 + R(k + 1) * 30, (R(k + 2) - 0.5) * 16)), vel: v3(4, 14, 2), size: 18, grow: 3, dur: 3, color: '#2e2a28', alpha: 0.7, rise: 10 }); }
    for (let k = 0; k < 50; k++) { const t0 = T.flash + 1.5 + k * 0.05; if (t0 > t) break; fl.push({ t0, pos: nt.clone().add(v3((R(k + 5) - 0.5) * 14, 25 + R(k + 6) * 35, (R(k + 7) - 0.5) * 14)), vel: v3(0, 18, 0), size: 10, grow: 1.8, dur: 0.8, color: k % 2 ? '#ff8a2a' : '#ffc060', alpha: 0.9, rise: 4 }); }
    for (let j = 0; j < 30; j++) { const a = j / 30 * 6.283; dl.push({ t0: T.flash + 2.5 + j * 0.01, pos: nt.clone().setY(H(NT.x, NT.z) + 4), vel: v3(Math.cos(a) * 30, 6, Math.sin(a) * 30), size: 24, grow: 2.5, dur: 2.5, color: '#8a7c6c', alpha: 0.7, rise: 4 }); }
  }
  // the tapestry slam: a puff of dust
  if (t >= T.slam && t < T.slam + 1.2) for (let j = 0; j < 10; j++) dl.push({ t0: T.slam, pos: W.table.clone().add(v3((R(j) - 0.5) * 6, 3.2, (R(j + 1) - 0.5) * 3)), vel: v3((R(j + 2) - 0.5) * 6, 2, (R(j + 3) - 0.5) * 6), size: 1.6, grow: 2, dur: 1, color: '#cbb894', alpha: 0.5, rise: 0.5 });
  // anvil sparks at the knees beat; gear clunk dust
  if (t >= T.knees + 1.2 && t < T.king) { const step = Math.floor(t * 12); for (let j = 0; j < 14; j++) { const s2 = step * 31 + j; sl.push({ t0: step / 12 - (j % 3) * 0.02, pos: W.anvilAt.clone().add(v3(0, 3.0, 0)), vel: v3((R(s2) - 0.5) * 18, 6 + R(s2 + 1) * 10, (R(s2 + 2) - 0.5) * 18), dur: 0.45, size: 0.16, len: 1.6, color: j % 2 ? '#ffe39a' : '#ff9a30', g: 30, spin: 1 }); } }
  for (const i of [0, 1]) { const t0 = T.knees + 2.3 + i * 0.5 + 0.6; if (t >= t0 && t < t0 + 1.8) { const p = L.feet[i].getWorldPosition(v3()).setY(GY + 1); for (let j = 0; j < 12; j++) { const a = j / 12 * 6.283; dl.push({ t0, pos: p, vel: v3(Math.cos(a) * 14, 2, Math.sin(a) * 14), size: 6, grow: 2.2, dur: 1.6, color: '#a89276', alpha: 0.55, rise: 1 }); } } }
  // the stand-up / the hook: dust off the hill, roots and clods, the scaffolds' planks
  const standDust = (t0, n = 36) => { for (let j = 0; j < n; j++) { const a = j / n * 6.283, r = 30 + R(j) * 30; dl.push({ t0: t0 + (j % 6) * 0.05, pos: v3(Math.cos(a) * r, GY + 2, Math.sin(a) * r * 0.7), vel: v3(Math.cos(a) * 22, 8 + R(j + 1) * 8, Math.sin(a) * 22), size: 14, grow: 2.6, dur: 2.6, color: '#a99579', alpha: 0.6, rise: 4 }); }
    for (let j = 0; j < 90; j++) { const s2 = j + 300; const p = L.shins[j % 2].getWorldPosition(v3()).add(v3((R(s2) - 0.5) * 14, 4 + R(s2 + 1) * 20, (R(s2 + 2) - 0.5) * 14)); sl.push({ t0: t0 + R(s2 + 3) * 1.2, pos: p, vel: v3((R(s2 + 4) - 0.5) * 20, 8 + R(s2 + 5) * 10, (R(s2 + 6) - 0.5) * 20), dur: 2.2, size: 0.8 + R(s2 + 7) * 1.4, len: 1 + R(s2 + 8) * 3, color: ['#5b4430', '#6f8a4a', '#7a6a58', '#8a5a34'][j % 4], g: 40, floor: GY, spin: 4 }); } };
  if (t < T.flash) standDust(-1.4);
  if (t >= T.stand && t < T.stand + 3.4) standDust(T.stand);
  // the uppercut: stone chips + scales; the headbutt: stone + a dust ring off the bell
  if (t >= T.hit && t < T.hit + 2.5) { const c = W.hitPos; for (let j = 0; j < 90; j++) { const d = v3(R(j + 50) - 0.5, R(j + 51) * 0.8, R(j + 52) - 0.2).normalize(); sl.push({ t0: T.hit, pos: c.clone(), vel: d.multiplyScalar(30 + R(j + 53) * 40), dur: 2.4, size: 0.9 + R(j + 54) * 1.6, len: 1.2, color: j % 3 ? '#8f897e' : '#6a1e14', g: 30, spin: 6 }); } }
  if (t >= T.bong && t < T.bong + 2.5) { const c = W.buttPos; for (let j = 0; j < 80; j++) { const d = v3(R(j + 150) - 0.5, R(j + 151) - 0.3, R(j + 152) - 0.5).normalize(); sl.push({ t0: T.bong, pos: c.clone(), vel: d.multiplyScalar(26 + R(j + 153) * 34), dur: 2.4, size: 0.8 + R(j + 154) * 1.5, len: 1.1, color: j % 4 ? '#9d978c' : '#3c4552', g: 30, spin: 6 }); }
    for (let j = 0; j < 22; j++) { const a = j / 22 * 6.283; dl.push({ t0: T.bong + 0.02, pos: c.clone(), vel: v3(Math.cos(a) * 30, Math.sin(a) * 30, 6), size: 8, grow: 2.2, dur: 1.4, color: '#bfb3a0', alpha: 0.55, rise: 0 }); } }
  // the sit-down: a settling dust ring
  if (t >= T.sit + 1.5 && t < T.sit + 4.5) for (let j = 0; j < 40; j++) { const a = j / 40 * 6.283; dl.push({ t0: T.sit + 1.6 + (j % 5) * 0.06, pos: v3(Math.cos(a) * 40, GY + 1, Math.sin(a) * 30), vel: v3(Math.cos(a) * 26, 4, Math.sin(a) * 26), size: 16, grow: 2.4, dur: 2.6, color: '#a99579', alpha: 0.55, rise: 2 }); }
  W.spl.set(t, sl); W.smoke.set(t, dl); W.flames.set(t, fl);
}

// a fire-sprite pool (additive, its own soft disc); list [{ t0, pos, vel, size, grow, dur, color, alpha, rise, sink }]
function flames(scene, n = 260) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 2, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.25, 'rgba(255,220,140,0.9)'); gr.addColorStop(0.6, 'rgba(255,120,40,0.45)'); gr.addColorStop(1, 'rgba(120,20,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const pool = Array.from({ length: n }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false })); s.visible = false; scene.add(s); return s; });
  const NB = 160, blobs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false }), NB);
  blobs.frustumCulled = false; blobs.count = 0; scene.add(blobs); const _c = new THREE.Color(), _m = new THREE.Matrix4();
  const grp = { pool, blobs, set(t, list) { let k = 0, b = 0;
    for (const p of list) { const u = (t - p.t0) / p.dur; if (u < 0 || u > 1 || k >= n) continue; const s = pool[k++]; s.visible = true; const age = t - p.t0;
      const pos = p.pos.clone().addScaledVector(p.vel, age); pos.y += (p.rise || 0) * age * age;
      if (p.sink) { const dd = pos.distanceTo(p.pos), dt = p.sink.distanceTo(p.pos); if (dd > dt) { pos.copy(p.sink).add(v3((Math.sin(k) - 0.5) * 2, 0, 0)); s.scale.setScalar(p.size * 0.6 * (1 - u)); } }
      s.position.copy(pos); if (!p.sink || pos.distanceTo(p.pos) <= p.sink.distanceTo(p.pos)) s.scale.setScalar(p.size * (0.4 + (p.grow ?? 1.5) * u));
      s.material.color.set(p.color).multiplyScalar(1.15 * (1 - u * 0.5)); s.material.opacity = 0.55 * (p.alpha ?? 0.9) * Math.min(1, u * 8) * (1 - u) ** 1.2;
      if (b < NB && (k % 2 === 0) && u < 0.75) { const r = s.scale.x * 0.22 * (1 - u * 0.6); _m.makeScale(r, r * 1.5, r).setPosition(s.position); blobs.setMatrixAt(b, _m); blobs.setColorAt(b, _c.set(u < 0.3 ? '#ffd27a' : '#ff7a26').multiplyScalar(0.9 * (1 - u))); b++; } }
    for (; k < n; k++) pool[k].visible = false;
    blobs.count = b; blobs.instanceMatrix.needsUpdate = true; if (blobs.instanceColor) blobs.instanceColor.needsUpdate = true; } };
  return grp;
}

// ================= shots =================
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const M = () => W.mech;
  const sqCam = v3(-20, 0, 192);
  add('hook', 0, (u) => ({ pos: onG(sqCam.x, sqCam.z + u * 3, 5.5), look: v3(0, 84 + u * 4, 0), fov: 62 }));
  add('flash', T.flash, (u) => ({ pos: NT.clone().add(v3(190 - u * 30, 0, 260 - u * 40)).setY(H(NT.x, NT.z) + 45 + u * 8), look: NT.clone().setY(H(NT.x, NT.z) + 100), fov: 62 }));
  add('table', T.table, (u) => ({ pos: W.table.clone().add(v3(7 - u * 1.5, 10, 15 - u * 1.2)), look: W.table.clone().add(v3(0, 3.5, 0)), fov: 52 }));
  add('walls', T.slam + 1.5, (u) => ({ pos: v3(70 - u * 10, GY + 14 + u * 10, 150 - u * 12), look: v3(0, GY + 26 + u * 8, -30), fov: 62 }));
  add('build', T.build, (u) => ({ pos: v3(lerp(170, 150, u), lerp(230, 150, eio(u)), lerp(210, 190, u)), look: v3(0, 30, -20), fov: 56 }));
  add('knees', T.knees, (u) => { const a = lerp(0.75, 0.35, u), c = v3(0, GY + 24, 0); return { pos: c.clone().add(v3(Math.sin(a) * 120, 18 - u * 6, Math.cos(a) * 120)), look: c.clone().add(v3(0, 4, 0)), fov: 60 }; });
  add('king', T.king - 0.05, (u) => ({ pos: ROOM.clone().add(v3(-1, 6.2, 24 - u * 2)), look: ROOM.clone().add(v3(0.5, 4.6, 2)), fov: 58, roll: 0.1 }));
  add('chest', T.chest, (u) => ({ pos: v3(-150 + u * 20, 70 + u * 10, 175), look: v3(0, 55, -15), fov: 60 }));
  add('jaw', T.jaw - 0.6, (u) => { const m = M().mouthAt(); return { pos: m.clone().add(v3(9, 3, 40 - u * 6)), look: m.clone().add(v3(0, 0, 0)), fov: 52 }; });
  add('bards', T.bards, (u) => { const b = W.bardAt[0]; return { pos: b.clone().add(v3(9 - u * 2, 4.2, 17 - u * 2)), look: lp3(b.clone().add(v3(-3, 4, 0)), v3(0, 60, 0), 0.35 + u * 0.1), fov: 62 }; });
  add('fists', T.fists, (u) => ({ pos: v3(150 - u * 20, 80, 200 - u * 15), look: v3(0, 70, -10), fov: 62 }));
  add('bell', T.head + 0.4, (u) => { const h = M().headFront(); return { pos: h.clone().add(v3(30 - u * 10, 8 - u * 2, 70 - u * 20)), look: h.clone().add(v3(0, 6, 0)), fov: 54 }; });
  add('dark', T.dark, (u) => ({ pos: v3(110, 40 + u * 6, 290), look: lp3(v3(-30, 110, -100), v3(-110, 190, -380), eio(u)), fov: 62 }));
  add('rope', T.ring, (u) => { const p = W.ropeFoot; return { pos: p.clone().add(v3(9 - u, 4.5, 15 - u * 2)), look: p.clone().add(v3(-1, 7, -2)), fov: 58 }; });
  add('eyes', T.dong + 0.25, (u) => { const h = M().headFront(); return { pos: h.clone().add(v3(14, 2, 85 - u * 18)), look: h.clone().add(v3(0, 0, 0)), fov: 52 }; });
  add('gravity', T.stand, (u) => ({ pos: onG(sqCam.x + 2, sqCam.z + 14 - u * 8, 5 + u * 2), look: v3(-4, lerp(66, 92, u), 0), fov: 64 }));
  add('battle', T.fire - 0.15, (u) => { const a = lerp(0.62, 0.3, u), c = v3(0, 85, 70); return { pos: c.clone().add(v3(Math.sin(a) * 300, -20, Math.cos(a) * 300)), look: c.clone().add(v3(0, 5, -10)), fov: 60 }; });
  add('punch', T.punch, (u) => { const a = lerp(0.95, 1.2, u), c = v3(0, 100, 60), r = lerp(290, 235, eio(u)); return { pos: c.clone().add(v3(Math.sin(a) * r, -25, Math.cos(a) * r)), look: c.clone().add(v3(0, 10 + 10 * u, 0)), fov: 60 }; });
  add('swing', T.swing, (u) => { const a = lerp(1.6, -0.4, u), c = v3(0, 85, 0); return { pos: c.clone().add(v3(Math.sin(a) * 400, 5 + u * 25, Math.cos(a) * 400)), look: c.clone().add(v3(0, 0, 0)), fov: 64 }; });
  add('butt', T.butt - 0.2, (u) => ({ pos: v3(255 - u * 30, 125, 55), look: v3(0, 120, 30), fov: 60 }));
  add('sit', T.sit, (u) => ({ pos: v3(-160 - u * 30, 40 + u * 110, 260 + u * 40), look: v3(0, 60 + u * 10, 0), fov: 60 }));
  add('end', T.end - 0.4, (u) => { const top = M().headTop(); return { pos: top.clone().add(v3(26 - u * 8, -10 + u * 3, 110 - u * 40)), look: top.clone().add(v3(-12, -16, 6)), fov: 54 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ================= colour vs mono, VFX, environment =================
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.flash && t < T.table) return cm.set({ mono: 1, contrast: 1.25, only: [W.flames.grp], keepSat: 1.4, tint: '#c8d0dc', tintAmt: 0.1 });
  if (t >= T.ring && t < T.stand) {
    const b = t >= T.eyes ? { at: W.mech.headFront(), r: 1.9 * easeOut(clamp((t - T.eyes) / (T.stand - T.eyes))), soft: 0.14, ring: 0.45, ringColour: '#ffd28a' } : null;
    return cm.set({ mono: 1, contrast: 1.3, only: [W.mech.eyes[0], W.mech.eyes[1]], keepSat: 1.5, burst: b });
  }
  return cm.set({ mono: 0 });
}
function vfx(t, cam) {
  const im = W.impact.uniforms; KX.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  const at = (p) => KX.setImpactTargetWorldPos(W.impact, p, cam);
  im.uWashColorA.value.set('#ffd27a'); im.uWashColorB.value.set('#ff7a2a');
  if (t >= T.hit && t < T.hit + 2 / 60) { im.uImpactMode.value = 1; im.uImpactFrame.value = 1; at(W.hitPos); }
  if (t >= T.bong && t < T.bong + 2 / 60) { im.uImpactMode.value = 3; im.uImpactFrame.value = 1; at(W.buttPos); }
  const sw = (t0, d, s, p) => { const q = KX.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); at(p); } };
  sw(T.hit + 0.03, 0.55, 0.04, W.hitPos); sw(T.bong + 0.03, 0.8, 0.05, W.buttPos); sw(T.stand + 0.2, 0.7, 0.02, v3(0, GY + 4, 0)); sw(T.jaw, 0.35, 0.02, W.mech.mouthAt());
  if (t >= T.fireW - 0.2 && t < T.swallow) { im.uHeatHaze.value = 0.35; at(W.mech.mouthAt()); }
  // the BONG's sound rings (kit ring material) + the uppercut's ring
  for (const [ring, t0, p, s] of [[W.ringA, T.hit, W.hitPos, 1], [W.ringB, T.bong, W.buttPos, 1.4], [W.ringC, T.bong + 0.25, W.buttPos, 1.4]]) {
    const a = t - t0; ring.visible = a > 0 && a < 1.0; if (!ring.visible) continue;
    ring.position.copy(p); ring.scale.setScalar((6 + a * 90) * s); const u = ring.material.uniforms; if (u.uOpacity) u.uOpacity.value = 1 - a; if (u.uTime) u.uTime.value = t;
    ring.lookAt(cam.position); ring.rotateX(Math.PI / 2);
  }
  // anime lines: focus on the hits, the jaw slam, the eyes; streaks on the swing and the stand
  const f = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0), sh = W.shotName;
  W.afx.set(t, { streak: sh === 'swing' ? 0.55 : sh === 'gravity' ? 0.25 * smooth(T.stand, T.stand + 0.5, t) * (1 - smooth(T.stand + 1.8, T.stand + 2.4, t)) : 0, angle: sh === 'swing' ? 0.2 : 1.57,
    focus: Math.max(f(T.hit, 0.6, 1), f(T.bong, 0.8, 1), f(T.jaw, 0.35, 0.6), f(T.eyes, 0.6, 0.55), f(T.slam, 0.3, 0.4), f(T.swallow, 0.4, 0.5)), cx: 0.5, cy: 0.45 });
  // trails: the fists in the battle, the tail in the swing
  const L = W.mech;
  const trail = (tr, fn, on) => { if (!on) { tr.visible = false; return; } const smp = []; for (let i = 0; i <= 10; i++) { const tt = t - i / 60 * 1.6; smp.push(fn(tt)); } tr.set(smp); };
  const fistS = (i) => (tt) => { poseMech(tt); const tip = L.fistAt(i); return { base: lp3(L.shoulders[i].getWorldPosition(v3()), tip, 0.78), tip }; };
  const on = (a, b) => t >= a && t < b;
  trail(W.trailR, fistS(1), on(T.hit - 0.3, T.hit + 0.35));
  trail(W.trailL, fistS(0), on(T.swing + 0.3, T.butt - 0.15));
  poseMech(t);   // restore the pose of this frame
}
function envAt(t) {
  if (t >= T.flash && t < T.table) return W.GREY;
  if (t >= T.dark - 0.2 && t < T.stand) { const k = smooth(T.dark - 0.2, T.darkW + 0.2, t) * (1 - smooth(T.stand - 0.6, T.stand + 0.4, t)); return mixEnv(W.DAWN, W.DARK, k); }
  if (t >= T.fire - 0.5 && t < T.sit) return mixEnv(W.DAWN, W.SUN, smooth(T.fire - 0.5, T.swing + 0.5, t));
  if (t >= T.sit) return W.SUN;
  return W.DAWN;
}
function mixEnv(a, b, k) { const o = {}; for (const key of Object.keys(a)) { const x = a[key], y = b[key] ?? x; o[key] = x && x.isColor ? x.clone().lerp(y, k) : x && x.isVector3 ? x.clone().lerp(y, k) : typeof x === 'number' ? lerp(x, y, k) : (k < 0.5 ? x : y); } return o; }

function renderAt(t) {
  const real = ctx.sub && ctx.pro ? t + ctx.pro.shutter * ctx.sub.i / ctx.sub.N : t;
  W.ft = t;
  const env = envAt(t); applyEnv(ctx, env);
  W.sky.U.gain.value = env.skyGain ?? 1; W.dome.material.uniforms.gain.value = env.skyGain ?? 1;
  poseMech(real); poseDragon(real);
  // the hit positions (where the fist / the head meet the dragon), computed from the pose at those times
  for (let pass = 0; pass < 2; pass++) { propsAt(real); poseYou(real); poseVillagers(real); poseKing(real); W.scene.updateMatrixWorld(true); }
  let sh = shotAt(W.shots, t); W.shotName = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.hit, 0.6, 1.1), sk(T.bong, 0.8, 1.3), sk(T.stand, 2.2, 0.35), sk(T.jaw, 0.3, 0.5), sk(T.slam, 0.2, 0.25), sk(T.sit + 1.6, 0.6, 0.5));
  if (shake > 0 && sh.name !== 'hook') { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); if (sh.roll) cam.up.set(Math.sin(sh.roll), Math.cos(sh.roll), 0); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(real, cam);
  poseDragon(real);
  particles(real); W.scene.updateMatrixWorld(true);
  colourAt(t);
  W.rays.set(t, ['battle', 'punch', 'swing', 'butt'].includes(sh.name) ? 0.16 * smooth(T.swing - 0.5, T.swing + 1, t) : sh.name === 'end' || sh.name === 'sit' ? 0.12 : 0);
  const flash = (t > T.hit && t < T.hit + 0.08 ? 0.35 : 0) + (t > T.bong && t < T.bong + 0.1 ? 0.45 : 0);
  const steady = ['hook', 'table', 'king', 'jaw', 'rope', 'eyes'].includes(sh.name);
  const span = ['flash'].includes(sh.name) ? 700 : ['build', 'chest', 'bards', 'fists', 'dark', 'gravity', 'battle', 'punch', 'swing', 'butt', 'sit', 'hook'].includes(sh.name) ? 260 : 90;
  frame(ctx, t, sh, { steady, shake: 0, flash, flashColor: '#fff4dc', shadowSpan: span, captionsOff: T.dur - 0.3 });
  return sh.name;
}

// ================= setup =================
async function pfModel(id) { const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); const g = await new GLTFLoader().loadAsync(`/web/assets/pfkits/medieval/${id}.glb`); g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g.scene; }

export async function setup() {
  ctx = await initStage('ep813', { look: 'pro', avatars: [YOU, KING, ...VILL] });
  times(ctx.TL);
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 20000; camera.near = 0.15; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '88px', top: '1330px', webkitTextStroke: '17px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'laugh', 'sad', 'angry', 'fury', 'terrified', 'scared', 'bored', 'blink']);
  // ---- light: a warm low dawn key, cool fill; the dark beat; the battle sun ----
  W.DAWN = { ...DAY, ...P({ top: '#4f7fc4', horizon: '#f3c9a0', haze: '#b7c6d6', sunColor: '#ffcf9a', hemiSky: '#cfe0f5', hemiGround: '#6f7a4c' }),
    sunDir: v3(0.65, 0.34, 0.5), sunI: 3.2, sunDisc: 0, hemiI: 0.75, amb: 0.1, exposure: 1.0, bloom: 0.03, vig: 0, fogNear: 1500, fogFar: 9000, stars: 0, moon: 0, win: 0, lamp: 0, skyGain: 1.0 };
  W.GREY = { ...W.DAWN, ...P({ sunColor: '#e8e2da', hemiSky: '#c9d0da' }), sunI: 2.2, skyGain: 0.8 };
  W.DARK = { ...W.DAWN, ...P({ top: '#1c2333', horizon: '#3a3a44', haze: '#3a3c46', sunColor: '#8a94b0', hemiSky: '#56627a', hemiGround: '#2a2a26' }), sunI: 1.5, hemiI: 0.8, skyGain: 0.42, fogNear: 900, fogFar: 6000 };
  W.SUN = { ...W.DAWN, ...P({ horizon: '#ffe1b8', haze: '#c2d0de', sunColor: '#fff0d8', hemiSky: '#d8e8ff' }), sunDir: v3(0.55, 0.55, 0.62), sunI: 3.5, hemiI: 0.85, skyGain: 1.05 };
  // ---- the sky: Ponlai's clear-day ring, warmed (ep813_dawn0..5) ----
  { const plates = [], G = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53];
    for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/ep813_dawn${i}.jpg`), yaw: -i * 60 + 49, pitch: 10, fov: 54, aspect: 16 / 9, gain: G[i] });
    W.sky = seaSky(scene, plates, { gain: 1.0, sea: '#8a9aa6', sky: '#4679b0' }); if (ctx.sky && ctx.sky.mesh) ctx.sky.mesh.visible = false;
    // the plates end ~37 deg up: an upper dome (a gradient) fades in over their top edge, so looking up shows no seam
    W.dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ uniforms: { a: { value: new THREE.Color('#4a80c0') }, b: { value: new THREE.Color('#2e62aa') }, gain: { value: 1 } },
      transparent: true, depthWrite: false, depthTest: true, side: THREE.BackSide, fog: false,
      vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }',
      fragmentShader: 'varying vec3 d; uniform vec3 a, b; uniform float gain; void main(){ float e = asin(clamp(normalize(d).y, -1.0, 1.0)); float al = smoothstep(0.47, 0.62, e); gl_FragColor = vec4(mix(a, b, smoothstep(0.55, 1.4, e)) * gain, al); }' }));
    W.dome.frustumCulled = false; W.dome.renderOrder = -19; W.dome.userData.noAO = true; scene.add(W.dome); }
  // ---- the land ----
  X.mats();
  const gt = X.grassTex(); gt.repeat.set(1, 1);
  W.ground = X.terrain(9000, 300, H, new THREE.MeshStandardMaterial({ map: gt, color: '#c9d8b0', roughness: 0.95 })); scene.add(W.ground);
  for (const [z0, hm, seed, col] of [[-2600, 620, 3, '#56624f'], [-3600, 900, 7, '#61705f']]) scene.add(X.ridge(9000, z0, hm, seed, col));
  { const r = X.ridge(9000, 3800, 520, 11, '#5a6a55'); r.rotation.y = Math.PI; scene.add(r); }
  // ---- the village (Polyfork Medieval Village kit, whole) ----
  try { const place = await buildKit({ folder: '/web/assets/pfkits/medieval/', keep: [], people: 'none' }); const g = new THREE.Group(); g.scale.setScalar(S); g.add(place.group); g.position.copy(VC).setY(H(VC.x, VC.z) - 0.05); g.rotation.y = Math.PI * 0.5; scene.add(g); X.shadow(place.group); W.village = g; try { await place.surround(); } catch (e) { /* the kit's trees past its edge are optional */ } } catch (e) { console.warn('village kit', e.message); }
  // ---- the old castle round the mech: walls, side buildings, the bell tower's shaft ----
  await X.loadFortress();
  const castle = new THREE.Group(); castle.position.copy(C0); scene.add(castle); W.castle = castle;
  const wall = (id, x, z, ry, k = X.K) => { const p = X.part(id, k); p.position.set(x, -0.5, z); p.rotation.y = ry; castle.add(p); return p; };
  wall('9', -46, -32, Math.PI / 2); wall('9', 46, -32, -Math.PI / 2); wall('4', -30, -100, 0); wall('4', 30, -100, 0); wall('9', -60, 20, Math.PI / 2); wall('9', 60, 20, -Math.PI / 2);
  wall('11', -86, -40, Math.PI / 2); wall('10', 84, -46, -Math.PI / 2); wall('12', 70, 40, -Math.PI / 2); wall('7', -72, 44, Math.PI / 2); wall('13', 86, 4, -Math.PI / 2);
  { const sh = new THREE.Mesh((await import('../engine/castle781.js')).sbox(18, 22, 17, 0, 11, 0, 7), X.M.stone); sh.position.copy(HEAD0).setY(0); castle.add(sh); X.shadow(sh); }
  // a courtyard of packed earth
  { const yard = new THREE.Mesh(new THREE.CircleGeometry(110, 48), new THREE.MeshStandardMaterial({ color: '#8c7a5e', roughness: 1 })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0.06, -20); yard.receiveShadow = true; castle.add(yard); }
  // ---- the mech ----
  W.mech = X.mech(); scene.add(W.mech.root);
  W.eyeOff = new THREE.MeshStandardMaterial({ color: '#2a1a08', roughness: 0.6 });
  // standalone arms (upright towers) and head for the build
  W.armG = [0, 1].map(() => { const g = new THREE.Group(); const p = X.part('1', X.K * 1.05, { flip: true }); g.add(p); scene.add(g); return g; });
  W.headG = X.bellHead(); scene.add(W.headG);
  // scaffolds
  W.scaf = [-1, 1].map((s) => { const sc = X.scaffold(26, 26, 58, 9.5, 5); sc.position.set(s * 13, GY, 0); scene.add(sc); return sc; });
  W.bigScaf = X.scaffold(74, 46, 100, 12.5, 6); W.bigScaf.position.set(0, GY, 6); scene.add(W.bigScaf);
  // cranes
  W.crane = [[-78, 46, 0.85], [78, 46, -0.85]].map(([x, z, ry]) => { const c = X.treadCrane(9, 64); c.position.set(x, GY, z); c.rotation.y = ry + Math.PI; scene.add(c); return c; });
  W.chains = [0, 1].map(() => { const c = X.chainLine(160); scene.add(c); return c; });
  // the war table + the tapestry; an anvil
  W.table = v3(0, GY, -12);
  W.tableG = new THREE.Group(); W.tableG.position.copy(W.table); scene.add(W.tableG);
  { const top = new THREE.Mesh(new THREE.BoxGeometry(10, 0.6, 6), X.M.oak); top.position.y = 3.1; W.tableG.add(top);
    for (const [x, z] of [[-4.4, -2.4], [4.4, -2.4], [-4.4, 2.4], [4.4, 2.4]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3, 0.6), X.M.oak); l.position.set(x, 1.5, z); W.tableG.add(l); }
    W.tap = new THREE.Group(); W.tap.position.y = 3.45; W.tableG.add(W.tap);
    const tm = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 6.0), new THREE.MeshStandardMaterial({ map: X.tapestryTex(), roughness: 0.95 })); tm.rotation.x = -Math.PI / 2; tm.position.z = 0; W.tap.add(tm);
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 8.6, 12), X.M.cloth); roll.rotation.z = Math.PI / 2; roll.position.set(0, 0.3, -3.1); W.tap.add(roll);
    for (const [x, z] of [[-3.6, 2.6], [3.6, 2.6]]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.6, 10), X.M.stoneDark); st.position.set(x, 0.3, z); W.tap.add(st); }
    X.shadow(W.tableG); }
  W.anvilAt = v3(36, GY, 18);
  { const an = await pfModel('anvil'); an.scale.setScalar(S * 1.4); an.position.copy(W.anvilAt); scene.add(an);
    const fo = await pfModel('quench-barrel'); fo.scale.setScalar(S); fo.position.set(52, GY, 22); fo.rotation.y = -Math.PI / 2; scene.add(fo); }
  // the bell rope: from the scaffold board up to the bell
  W.ropeFoot = v3(26, GY + 60.3, 22);
  { const b = new THREE.Mesh(new THREE.BoxGeometry(14, 0.6, 6), X.M.plank); b.position.copy(W.ropeFoot).add(v3(0, -0.3, 0)); scene.add(b); W.ropeBoard = b; }
  W.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 1, 6), X.M.rope); W.rope.geometry.translate(0, 0.5, 0); scene.add(W.rope);
  W.ropeAt = (y) => W.ropeFoot.clone().add(v3(0, y, 0));
  // the north tower (part 3) on its hill
  W.north = X.part('3', X.K * 1.7); W.north.position.copy(NT).setY(H(NT.x, NT.z)); scene.add(W.north);
  // the King's bedroom (its own set): stone walls, a window, the bed
  W.room = new THREE.Group(); W.room.position.copy(ROOM); scene.add(W.room);
  { const { sbox } = await import('../engine/castle781.js'); const st = X.M.stone;
    for (const g of [sbox(30, 0.8, 22, 0, -0.4, 0, 6), sbox(30, 16, 1, 0, 8, -6, 6), sbox(1, 16, 22, -15, 8, 0, 6), sbox(1, 16, 22, 15, 8, 0, 6)]) { const m = new THREE.Mesh(g, st); m.receiveShadow = true; W.room.add(m); }
    const win = new THREE.Mesh(new THREE.PlaneGeometry(4, 6), new THREE.MeshBasicMaterial({ color: '#ffd9a0' })); win.position.set(-6, 9, -5.4); W.room.add(win);
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), X.std('#7a2a2a', { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.03, 2); W.room.add(rug);
    W.bed = new THREE.Group(); W.room.add(W.bed);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(7, 2.2, 10), X.M.oak); frame.position.y = 1.1; W.bed.add(frame);
    const mat = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1, 9.6), X.std('#e8e0d0')); mat.position.y = 2.7; W.bed.add(mat);
    const quilt = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.5, 6.5), X.std('#3a4ea0')); quilt.position.set(0, 3.3, 1.4); W.bed.add(quilt);
    const head = new THREE.Mesh(new THREE.BoxGeometry(7, 6, 0.8), X.M.oak); head.position.set(0, 3, -5); W.bed.add(head);
    const pil = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.9, 2), X.std('#f4f0e6')); pil.position.set(0, 3.5, -3.5); W.bed.add(pil);
    W.bed.position.set(9, 0, -1); X.shadow(W.room);
    const key = new THREE.PointLight('#ffc98a', 60, 40, 1.5); key.position.set(-6, 9, -2); W.room.add(key);
    const cand = new THREE.PointLight('#ffb060', 22, 14, 1.6); W.candleLight = cand; }
  W.candle = new THREE.Group(); scene.add(W.candle);
  { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.1, 10), X.std('#f2ead8')); c.position.y = 0.55; W.candle.add(c); const fl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffd27a' })); fl.scale.set(1, 1.8, 1); fl.position.y = 1.3; W.candle.add(fl); W.candleLight.position.y = 1.5; W.candle.add(W.candleLight); }
  // the scroll + quill
  W.scroll = new THREE.Group(); scene.add(W.scroll);
  { const paper = new THREE.Mesh(new THREE.PlaneGeometry(5, 7), new THREE.MeshStandardMaterial({ color: '#e9dcb8', side: THREE.DoubleSide, roughness: 0.95 })); paper.position.y = -3.5; W.scroll.add(paper);
    for (const y of [0, -7]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 5.6, 10), X.std('#c9b98f')); r.rotation.z = Math.PI / 2; r.position.y = y; W.scroll.add(r); }
    const burn = new THREE.Mesh(new THREE.CircleGeometry(1.4, 12), X.std('#3a2a1a', { side: THREE.DoubleSide })); burn.position.set(1.6, -6.2, 0.02); W.scroll.add(burn);
    const q = new THREE.Mesh(new THREE.ConeGeometry(0.6, 6, 6), X.std('#f6f4ef')); q.position.set(-3.2, -2.5, 0.3); q.rotation.z = -0.5; W.scroll.add(q); }
  // the lute (a bard)
  W.lute = new THREE.Group(); scene.add(W.lute);
  { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), X.std('#9a5a2a', { roughness: 0.5 })); b.scale.set(1, 1.3, 0.5); W.lute.add(b); const n = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.6, 0.2), X.M.oak); n.position.y = 2.1; W.lute.add(n); const hd = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.8, 0.25), X.M.oak); hd.position.y = 3.5; hd.rotation.x = -0.6; W.lute.add(hd); }
  // ---- the dragon ----
  W.dragon = await X.loadDragon(140); scene.add(W.dragon.root);
  // ---- the cast ----
  U.skinGlow = 0.1;
  const mk = (av, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); return c; };
  W.you = mk(YOU, '#f2c79a'); W.king = mk(KING, '#f0c8a4'); W.vill = VILL.map((a) => mk(a, '#f2c79a'));
  for (const ch of [W.you, W.king, ...W.vill]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  { const c = W.king; rs(c); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); }); const sz = hb.getSize(v3());
    const o = await loadModel('sf_crown'); const cr = fitModel(o, { size: sz.x * 0.75 / S, axis: 'x' }); cr.position.copy(c.head.worldToLocal(v3((hb.min.x + hb.max.x) / 2, hb.max.y - 0.15, (hb.min.z + hb.max.z) / 2))); c.head.add(cr); }
  // the square: you + villagers (frozen in the hook, cheering at the stand)
  const sq = (dx, dz) => onG(-20 + dx, 180 + dz);
  W.sq = [sq(1.5, -9), sq(-4, -6), sq(5, -6.5), sq(-1.5, -13), sq(8, -11), sq(-8, -11.5), sq(3, -16)];
  W.haulAt = [v3(-30, GY, 34), v3(-24, GY, 38), v3(30, GY, 36), v3(24, GY, 40)];
  W.bardAt = [onG(120, 140), onG(115, 136), onG(123, 133)];
  W.lute.position.copy(W.bardAt[0]).add(v3(0.4, 3.2, 1.1)); W.lute.rotation.set(0.2, -0.4, 0.9);
  // effects
  W.spl = splinters(scene, 700); W.smoke = smoke(scene, 320); W.flames = flames(scene, 280); W.flames.grp = new THREE.Group(); W.flames.pool.forEach((s) => { W.flames.grp.add(s); }); W.flames.grp.add(W.flames.blobs); scene.add(W.flames.grp);
  { const tex = KX.createVfxTextureAtlas(false); const ring = (c1, c2, c3) => { const m = new THREE.Mesh(KX.createPolarRingGeometry(0.85, 1.0, 96, 4, 0.05), KX.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: c1, colorMid: c2, colorInner: c3, colorHot: '#ffffff', additive: true })); m.frustumCulled = false; scene.add(m); return m; };
    W.ringA = ring('#5a3a1a', '#ffb060', '#ffe6b0'); W.ringB = ring('#3a3a2a', '#ffd88a', '#fff6d8'); W.ringC = ring('#3a3a2a', '#ffd88a', '#fff6d8'); }
  W.trailR = weaponTrail({ color: '#ffe0b0', n: 10, fullSpeed: 120, minSpeed: 30 }); scene.add(W.trailR);
  W.trailL = weaponTrail({ color: '#ffd8a0', n: 10, fullSpeed: 120, minSpeed: 30 }); scene.add(W.trailL);
  W.afx = installActionFX(ctx);
  { const s = 300, y = 1400; const cs = [v3(-s, y, -s), v3(s, y, -s), v3(s, y, s), v3(-s, y, s)]; W.rays = lightShaft(cs, v3(-0.55, -0.55, -0.62).normalize().negate().negate(), 1600, { color: '#ffd9a0', amount: 0.16 }); scene.add(W.rays); }
  const noFogSprites = () => scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  noFogSprites();
  W.fog = heightFog(scene, { colour: '#b9c8d6', density: 0.00035, top: 60, falloff: 0.006, far: 9000 });
  // the hit points (from the pose at the hit / the bong); the dragon head's offset from its root at those poses
  poseMech(T.hit); W.hitPos = W.mech.fistAt(1).add(v3(0, 6, 4));
  poseMech(T.bong); W.buttPos = W.mech.headFront().add(v3(0, 2, 6));
  { const D = W.dragon; D.set(0); D.root.position.set(0, 0, 0); D.root.rotation.set(0, Math.PI, 0); D.root.updateMatrixWorld(true); W.headOff = D.root.position.clone().sub(D.at(D.head)); }
  poseMech(T.swing - 0.01); poseDragon(T.swing - 0.01); W.preSwing = W.dragon.root.position.clone();
  W.ft = 0; W.shots = shots();
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.42, minEx: 0.8, maxEx: 1.35, localTone: { high: 0, low: 0 },
    lut: { white: [1, 1, 1], shadows: { tint: [-0.004, 0, 0.012], sat: 1.04 }, mids: { tint: [0.006, 0.002, -0.004], sat: 1.08 }, highs: { tint: [0.008, 0.004, -0.006], sat: 1.0 }, contrast: 0.08, bands: [{ hue: 32, width: 26, chroma: 0.06, bright: 0.01 }] } });
  W.impact = KX.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro && ctx.pro.accumulate) {   // a short shutter on the fast moments (no see-through doubles)
    const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    ctx.pro.accumulate = (r, t) => { ctx.pro.shutter = (t > T.hit - 0.3 && t < T.hit + 0.5) || (t > T.bong - 0.3 && t < T.bong + 0.5) || (t > T.jaw - 0.2 && t < T.jaw + 0.3) || (t > T.swing && t < T.butt) ? sh0 * 0.35 : sh0; return acc0(r, t); };
  }
  W.cm = installColorMono(ctx);
  for (const o of [W.flames.grp, W.mech.eyes[0], W.mech.eyes[1]]) W.cm.keep(o);
  noFogSprites(); W.fog.hookAll();
  window.__ep813 = { W, THREE, ctx, T };
  console.warn('ep813 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  return expose(ctx, (t) => renderAt(t), 36.5, T);
}
