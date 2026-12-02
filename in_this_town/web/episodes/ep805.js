// ep805 INV-014 "How You Invented the Treehouse" (video-farm stories/oddtilt-originals/INV-014_treehouse.md), ~57 s, 9:16, an
// original OddTilt-style video narrated by Brady J (ElevenLabs, x1.10). Your girlfriend says yours is too small: the crate
// treehouse on one plank in the backyard oak, her legs out of the door. You bolt on a timber deck with two knee braces (Clever!:
// a grey freeze, the braces in colour) and one big attachment bolt instead of a hundred nails (the bark grows round the collar).
// She says it's cute. Your buddy grafts a redwood sapling into the oak and a dump truck tips fertilizer on the roots (Genius!);
// the trunk bursts (impact frame, splinters, dust) and shoots up with the deck: a mansion on top with a pool, a helipad and a
// landing helicopter. The neighbour's is taller, with two helipads (Hell no). Your buddy plants a sequoia under your tree: the
// roots lift the whole town on a plate (impact frame), the trunk punches through the clouds into gold light; the top floor is
// in orbit (the Earth below, stars). She says it's too big. The neighbour rises beside you in his, still bigger: you float him a
// housewarming basket with a bow, full of lit dynamite, and push the plunger: a fireball, a shockwave, splinters, smoke (impact
// frame); he cartwheels off into space. Yours is the biggest. Congratulations.
// Models: Sketchfab CC BY (the oak, the treehouse mansion, the Earth, the astronaut helmet), Polyfork CC BY (the dump truck, the
// helicopter, the pool, the basket, the shovel, the sapling) and the Neighborhood kit (the town); the rest is built in code
// (engine/tree805.js). Timings: build/ep805/timeline.json (tools/ep805/narr.py, tools/tts.py, caption_sync.py, caps.py).
// Ghosting: discrete changes keyed on the frame's own time (W.ft); camera shake keyed on the frame time, stage.frame's shake 0.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { smoke, fireball } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadModel, fitModel } from '../engine/unh770.js';
import { suburb } from '../engine/door741.js';
import { lightShaft } from '../engine/shred797.js';
import * as X from '../engine/tree805.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const YOU = 'farm_bacon_hair', PAL = 'farm_noob', GF = 'farm_trend_y2k_girl', NB = 'farm_ep28_tophat';
const PFIDS = ['articulated-dump-truck-ee50f3', 'helicopter-9d1986', 'kidney-pool-605197', 'woven-storage-basket-983d80', 'shovel-997c4d', 'front-yard-fir-tree-0a278d'];
const S = 3.4;   // studs a metre (Polyfork)
const R = X.rnd;

// ---- places ----
const Y = v3(-20, 0, -112);            // the backyard oak
const DECK_Y = 14;                      // the first deck's top
const OAK_H = 46;
const NBX = v3(70, 0, -112);           // the neighbour's tree (next yard east)
const SP = v3(0, 40000, 0);            // orbit: the top floor's deck centre
const NSP = v3(46, 40010, -10);        // orbit: the neighbour's deck (higher)

// ---- the timeline (the narration's line times) ----
const T = {
  hook: [0.1, 4.89], build: [5.09, 9.24], clever: [9.39, 10.39], cleverT: 9.62,
  bolt: [10.84, 14.95], cute: [15.1, 16.45], graft: [16.8, 21.08], truck: 18.75, pour: [20.0, 21.2],
  genius: [21.23, 22.29], geniusT: 21.1, burst: 22.48, holy: [22.64, 23.84],
  mansion: [24.39, 28.04], land: [25.2, 27.6], neigh: [28.19, 31.23], hellno: 30.35,
  seq: [31.53, 34.57], seed: 33.0, sack: [33.4, 34.5],
  lift: 34.95, clouds: [36.45, 38.28],
  orbit: [38.73, 40.6], toobig: [40.75, 43.6], stare: 42.15,
  rise: [43.85, 46.91], basket: [47.06, 50.07], float: [47.6, 48.75], peek: [48.85, 49.75], press: 50.18, boom: 50.42,
  biggest: [51.17, 53.12], end: [53.33, 56.97], legs: 2.3, braces: 7.95, rise1: 23.2,
};
// T was laid out on the v1 narration (these line starts, 56.97 s); remapT() moves every time onto the current timeline,
// piecewise-linear between line starts, so a re-voice keeps every beat on its words.
const T_LINES = [0.1, 2.4, 5.09, 9.39, 10.84, 15.1, 16.8, 21.23, 22.64, 24.39, 28.19, 31.53, 34.72, 38.73, 40.75, 43.85, 47.06, 51.17, 53.33, 56.97];
function remapT(TL) {
  const nu = [...TL.lines.map((l) => l.start), TL.duration];
  if (nu.length !== T_LINES.length) { console.warn('remapT: line count changed, T kept'); return; }
  const m = (v) => { let i = 0; while (i < T_LINES.length - 2 && v >= T_LINES[i + 1]) i++; const a = T_LINES[i], b = T_LINES[i + 1]; return nu[i] + (v - a) * (nu[i + 1] - nu[i]) / (b - a); };
  for (const k of Object.keys(T)) T[k] = Array.isArray(T[k]) ? T[k].map(m) : m(T[k]);
}

// ---- helpers (as ep797) ----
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
// a seated pose: thighs forward, shins down (k: 0 stand .. 1 sit); the hips drop by the thigh's length
function sitPose(c, k = 1, shin = 1) { c.legs.forEach((l) => { l.rotation.x = -1.5 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k * shin; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
const relax = (c, s, z = 0.08) => { c.arms[s].rotation.z = z * c.sx[s]; };
function armsUp(c, k = 1) { for (const s of [0, 1]) { c.arms[s].rotation.set(0, 0, c.sx[s] * 2.6 * k); c.elbow[s].rotation.x = -0.3 * k; } }

// ---- the build's growth over time ----
function redwood(t) {
  const u = smooth(T.burst - 0.02, T.burst + 1.7, t), e = 1 - Math.pow(1 - u, 2.4);
  return { on: W.ft >= T.burst, h: lerp(OAK_H, 300, e), r: lerp(2.2, 9.5, e) };
}
function sequoia(t) {
  const u = clamp((t - T.lift) / (T.clouds[1] - T.lift)), e = easeInOut(u);
  const top = t < T.lift ? 0 : lerp(320, 2300, Math.pow(u, 1.6)) + 40 * Math.sin(u * 3);
  return { on: W.ft >= T.lift - 0.05 && W.ft < T.orbit[0] - 0.1, top, r: lerp(10, 95, smooth(0, 0.25, u)), lift: t < T.lift ? 0 : 160 * smooth(0, 0.5, u) + 60 * e };
}

// ---- you ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true; const ft = W.ft;
  let hr = null, hl = null, fc = 'neutral', look = null, lean = 0.04, helmet = false, jump = false;
  if (ft < T.build[0]) {                                   // the hook: below the crate, hands on hips, looking up
    place(c, Y.clone().add(v3(3.2, 0, 7.6)), Math.PI + 0.35);
    hr = side(c, 0, 1.25, 2.6, 0.15); hl = side(c, 1, 1.25, 2.6, 0.15);
    fc = ft < 2.2 ? 'sad' : 'skeptic'; look = W.crateAt.clone().add(v3(0, 2, 0)); lean = -0.05;
  } else if (ft < T.clever[0]) {                           // the build: the impact driver up at a brace
    place(c, Y.clone().add(v3(5.6, 0, 5.4)), Math.PI + 0.9);
    const bt = W.braceTip.clone(); const k = (Math.sin(t * 22) + 1) * 0.04;
    hr = bt.clone().add(v3(0.3, -0.6 + k, 0.4)); hl = bt.clone().add(v3(-0.2, -1.0, 0.5));
    fc = 'focused'; look = bt; lean = -0.1;
  } else if (ft < T.bolt[0]) {                              // Clever!: a jump on the deck (frozen mid-air)
    const j = Math.max(0, Math.sin(clamp((t - T.clever[0] + 0.25) / 0.6) * Math.PI));
    place(c, Y.clone().add(v3(4.2, DECK_Y + j * 2.6, 3.2)), Math.PI + 0.2);
    armsUp(c, 0.9); jump = true; fc = 'grin'; look = W.camPos.clone(); c.legs.forEach((l, i) => { l.rotation.x = (i ? -0.5 : 0.3) * j; });
  } else if (ft < T.graft[0]) {                             // cute: on the deck beside her; she pats your shoulder
    place(c, Y.clone().add(v3(3.0, DECK_Y, 3.6)), -0.25);
    fc = ft < T.cute[0] + 0.55 ? 'happy' : 'sad'; look = ft < T.cute[0] + 0.5 ? W.gf.root.position.clone().add(v3(0, 5, 0)) : W.camPos.clone();
    if (ft >= T.cute[0] + 0.55) lean = 0.12;
  } else if (ft < T.burst) {                                // the graft / the truck: watching by the fence
    place(c, Y.clone().add(v3(9, 0, 10)), Math.PI + 0.75); fc = ft < T.truck ? 'skeptic' : 'nervous'; look = ft < T.truck ? W.sapAt.clone() : W.truck.position.clone().add(v3(0, 6, 0));
  } else if (ft < T.mansion[0]) {                            // Holy shit: jaws down
    place(c, Y.clone().add(v3(-2.6, 0, 15)), Math.PI * 0.02); fc = 'scream'; look = Y.clone().add(v3(0, 60, 0)); lean = -0.18;
    hr = side(c, 0, 1.0, 5.2, 0.9); hl = side(c, 1, 1.0, 5.2, 0.9);
  } else if (ft < T.seq[0]) {                                // the mansion / the neighbour: on the top deck
    const top = W.topDeck.position;
    if (ft < T.neigh[0]) { place(c, top.clone().add(v3(-6, 0, 10)), Math.PI * 0.85); fc = 'smug'; look = W.heli.position.clone(); }
    else { place(c, top.clone().add(v3(6, 0, 14)), Math.PI * 0.55 + 0.25); fc = ft < T.hellno - 0.15 ? 'skeptic' : 'fury'; look = ft < T.hellno - 0.4 ? W.nTop.clone() : W.camPos.clone(); if (ft >= T.hellno - 0.15) { lean = 0.1; hr = side(c, 0, 1.3, 3.0, 0.8); hl = side(c, 1, 1.3, 3.0, 0.8); } }
  } else if (ft < T.orbit[0]) { c.root.visible = false; W.helmets[0].visible = false; return;
  } else {                                                    // orbit: helmets on
    helmet = true; const d = SP;
    place(c, d.clone().add(v3(2.8, 0, 6)), 0.15);
    if (ft < T.toobig[0]) { fc = 'surprised'; look = W.earthTop.clone(); }
    else if (ft < T.rise[0]) { fc = ft < T.stare ? 'nervous' : 'bored'; look = ft < T.stare ? W.gf.root.position.clone().add(v3(0, 5, 0)) : W.camPos.clone(); }
    else if (ft < T.basket[0]) { fc = 'skeptic'; look = W.nb.root.position.clone().add(v3(0, 5, 0)); place(c, d.clone().add(v3(8, 0, 5)), yawTo(d.clone().add(v3(8, 0, 5)), NSP) - 0.5); }
    else if (ft < T.press - 0.4) {                             // the basket: pushed off toward him, then a smug grin
      place(c, d.clone().add(v3(8, 0, 5)), yawTo(d.clone().add(v3(8, 0, 5)), NSP) - 0.5);
      if (ft < T.float[0] + 0.25) { const b = W.basketPos.clone(); hr = b.clone().add(v3(0, 0.6, 0.9)); hl = b.clone().add(v3(0, 0.6, -0.9)); }
      fc = ft < T.peek[0] ? 'grin' : 'smug'; look = W.nb.root.visible ? W.nb.root.position.clone().add(v3(0, 5, 0)) : W.nTopO.clone();
    } else {                                                  // the plunger: push, then laugh, then smug
      place(c, d.clone().add(v3(8, 0, 5)), yawTo(d.clone().add(v3(8, 0, 5)), NSP) - 0.5);
      const pk = smooth(T.press - 0.25, T.press, t); W.plunger.updateMatrixWorld(true); const h = W.plunger.localToWorld(v3(0, 2.4 - 0.9 * pk, 0));
      if (ft < T.biggest[0]) { hr = h.clone().add(v3(0, 0.2, 0.45)); hl = h.clone().add(v3(0, 0.2, -0.45)); lean = 0.25 + 0.2 * pk; }
      fc = ft < T.press ? 'focused' : ft < T.biggest[0] ? 'laugh' : 'smug';
      look = ft < T.biggest[0] ? W.nTopO.clone() : W.camPos.clone();
      if (ft >= T.biggest[0] && ft < T.end[0]) { place(c, d.clone().add(v3(8, 0, 5)), 0.35); }
      if (ft >= T.end[0]) { place(c, d.clone().add(v3(2.5, 0, 6.5)), 0.2); hr = side(c, 0, 1.1, 5.8, 0.6); hl = null; }
    }
  }
  c.torso.rotation.x = lean;
  for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else if (!jump) relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.2, { noBlink: fc === 'bored' || fc === 'scream' });
  W.helmets[0].visible = helmet;
  c.root.updateMatrixWorld(true);
}

// ---- your buddy ----
function posePal(t) {
  const c = W.pal; rs(c); c.root.visible = true; const ft = W.ft;
  let hr = null, hl = null, fc = 'happy', look = null, lean = 0.04, hat = false, shovel = false, sackOn = false;
  const hide = () => { c.root.visible = false; W.palHat.visible = false; W.shovel.visible = false; W.sack.visible = false; };
  if (ft < T.build[0]) return hide();
  if (ft < T.clever[0]) {                                    // holding a beam up at the deck's far end
    place(c, Y.clone().add(v3(-6.4, 0, 4.6)), Math.PI - 0.7);
    const b = W.beamEnd.clone(); hr = b.clone().add(v3(0.4, -0.3, 0.3)); hl = b.clone().add(v3(-0.4, -0.3, -0.3)); fc = 'focused'; look = b; lean = -0.12;
  } else if (ft < T.graft[0]) { return hide();
  } else if (ft < T.genius[1]) {                             // the graft: the sapling into the notch, tape
    hat = true;
    place(c, W.sapAt.clone().setY(0).add(v3(1.6, 0, 3.9)), Math.PI + 0.45);
    const s = W.sapAt.clone(); const k = (Math.sin(t * 9) + 1) / 2;
    hr = s.clone().add(v3(0.4, 0.8 + 0.2 * k, 0.3)); hl = s.clone().add(v3(-0.5, 0.2, 0.4));
    fc = 'focused'; look = s; lean = 0.15;
    if (ft >= T.truck) { hl = null; hr = ft < T.pour[0] ? side(c, 0, 1.3, 5.6, 0.6) : null; fc = 'happy'; look = W.truck.position.clone().add(v3(0, 6, 0)); lean = 0.04; }
    if (ft >= T.genius[0]) { hr = side(c, 0, 1.3, 5.6, 0.6); hl = W.sapAt.clone().add(v3(-0.3, 0.6, 0.6)); fc = 'grin'; look = W.camPos.clone(); }
  } else if (ft < T.mansion[0]) {                            // Holy shit
    hat = true; place(c, Y.clone().add(v3(2.6, 0, 15)), -Math.PI * 0.05); fc = 'terrified'; look = Y.clone().add(v3(0, 60, 0)); lean = -0.2;
    hr = side(c, 0, 1.0, 5.2, 0.9); hl = side(c, 1, 1.0, 5.2, 0.9);
  } else if (ft < T.seq[0]) { return hide();
  } else if (ft < T.lift - 0.1) {                             // the sequoia: dig, drop the seed, pour the sack
    hat = true; const hole = W.holeAt;
    place(c, hole.clone().add(v3(2.6, 0, 1.6)), -Math.PI * 0.65 - 0.3);
    if (ft < T.seed) { shovel = true; const k = (Math.sin((t - T.seq[0]) * 7) + 1) / 2; hr = hole.clone().add(v3(0.4, 2.6 + 1.4 * k, 0.3)); hl = hole.clone().add(v3(0.2, 1.2 + 1.2 * k, 0.1)); lean = 0.25 + 0.15 * k; fc = 'focused'; }
    else if (ft < T.sack[0]) { hr = hole.clone().add(v3(0.3, 2.0, 0)); fc = 'grin'; lean = 0.3; }
    else { sackOn = true; hr = W.sackAt.clone().add(v3(0.6, 0.3, 0.2)); hl = W.sackAt.clone().add(v3(-0.6, -0.3, 0.1)); fc = 'grin'; lean = 0.2; }
    look = hole;
  } else return hide();
  c.torso.rotation.x = lean;
  for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.6, { noBlink: fc === 'terrified' });
  c.root.updateMatrixWorld(true);
  W.palHat.visible = hat; W.shovel.visible = shovel; W.sack.visible = sackOn;
  if (shovel) { const a = handOf(c, 0), b = handOf(c, 1), d = a.clone().sub(b).normalize(); W.shovel.position.copy(b).addScaledVector(d, -1.3); W.shovel.quaternion.setFromUnitVectors(v3(0, 1, 0), d); }
  if (sackOn) { const k = smooth(T.sack[0], T.sack[0] + 0.3, t); W.sack.position.copy(W.sackAt); W.sack.rotation.set(0, 0.4, lerp(0, 2.0, k)); }
}

// ---- your girlfriend ----
function poseGF(t) {
  const c = W.gf; rs(c); c.root.visible = true; const ft = W.ft;
  let hr = null, hl = null, fc = 'neutral', look = null, helmet = false;
  const hide = () => { c.root.visible = false; W.helmets[1].visible = false; };
  if (ft < T.build[0]) {                                     // wedged in the crate, legs out of the door
    const d = W.crateAt.clone();
    place(c, d.clone().add(v3(0, 0.36, 1.45)), 0);
    sitPose(c, 1, 1.0); c.torso.rotation.x = -0.12;
    const sway = Math.sin(t * 2.2) * 0.12; c.legs.forEach((l, i) => { l.rotation.x += sway * (i ? 1 : -1); });
    hr = d.clone().add(v3(1.2, 2.6, 2.05)); hl = d.clone().add(v3(-1.2, 2.4, 2.05));
    fc = 'angry'; look = W.you.root.position.clone().add(v3(0, 4, 0));
  } else if (ft < T.cute[0] - 0.4 || (ft >= T.graft[0] && ft < T.mansion[0] + 0.6)) { return hide();
  } else if (ft < T.graft[0]) {                               // cute: the pat
    place(c, Y.clone().add(v3(0.5, DECK_Y, 4.7)), 0.75);
    const k = smooth(T.cute[0] + 0.3, T.cute[0] + 0.6, t) * (1 - smooth(T.cute[1] - 0.15, T.cute[1] + 0.1, t));
    W.you.root.updateMatrixWorld(true);
    const shs = [0, 1].map((q) => W.you.root.localToWorld(v3(0.9 * W.you.sx[q], 4.75, 0))), me = c.root.position;
    const sh = (shs[0].distanceTo(me) < shs[1].distanceTo(me) ? shs[0] : shs[1]).add(v3(0, 0.25 * Math.abs(Math.sin(t * 12)) * k, 0));
    if (k > 0.01) hr = lp3(side(c, 0, 1.0, 2.6, 0.3), sh, k);
    fc = 'happy'; look = W.you.root.position.clone().add(v3(0, 5, 0));
  } else if (ft < T.seq[0]) {                                 // the mansion: at the pool
    place(c, W.poolEdge.clone(), Math.PI * 1.15); fc = 'happy'; look = W.heli.position.clone(); hr = side(c, 0, 1.0, 5.4, 0.5);
    if (ft >= T.neigh[0]) { fc = 'skeptic'; hr = null; look = W.nTop.clone(); }
  } else if (ft < T.toobig[0] - 0.3) { return hide();
  } else {                                                    // orbit: floating by, helmet on, then cheering at the end
    helmet = true;
    const fl = Math.sin(t * 1.3) * 0.35;
    place(c, SP.clone().add(v3(-2.4, 0.6 + fl, 6.2)), -0.2); c.root.rotation.z = Math.sin(t * 0.9) * 0.08;
    fc = ft < T.toobig[0] + 0.9 ? 'scared' : ft < T.rise[0] ? 'skeptic' : ft < T.boom ? 'neutral' : 'happy';
    look = ft < T.toobig[0] + 0.9 ? W.earthTop.clone() : ft < T.rise[0] ? W.you.root.position.clone().add(v3(0, 5, 0)) : W.nTopO.clone();
    if (ft >= T.end[0]) { hr = side(c, 0, 1.2, 5.8, 0.5); hl = side(c, 1, 1.2, 5.8, 0.5); look = W.camPos.clone(); }
    c.legs.forEach((l, i) => { l.rotation.x = (i ? 0.2 : -0.15) + fl * 0.3; });
  }
  for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.45);
  W.helmets[1].visible = helmet;
}

// ---- the neighbour ----
function poseNB(t) {
  const c = W.nb; rs(c); c.root.visible = true; const ft = W.ft;
  let hr = null, hl = null, fc = 'smug', look = null, helmet = false, flail = false;
  W.drink.visible = false;
  if (ft >= T.neigh[0] && ft < T.seq[0]) {                    // on his helipad, a cocktail, a wave
    place(c, W.nPad.clone().add(v3(-3, 0.35, 3)), -Math.PI * 0.6);
    hr = side(c, 0, 1.6 + 0.4 * Math.sin(t * 9), 6.0, 0.4); hl = side(c, 1, 0.9, 3.4, 1.0);
    look = W.topDeck.position.clone().add(v3(0, 5, 0)); W.drink.visible = true;
  } else if (ft >= T.rise[0] && ft < T.boom) {                // orbit: his tree rises; the basket arrives; he peeks in
    helmet = true;
    place(c, NSP.clone().add(v3(-4, W.nRise, 4)), -Math.PI * 0.42);
    W.drink.visible = ft < T.float[1] - 0.1;
    if (ft < T.float[1] - 0.1) { hr = side(c, 0, 1.6 + 0.4 * Math.sin(t * 9), 6.0, 0.4); hl = side(c, 1, 0.9, 3.4, 1.0); fc = 'smug'; look = W.you.root.position.clone().add(v3(0, 5, 0)); }
    else { const b = W.basketPos.clone(); hr = b.clone().add(v3(0.9, 0.7, 0.2)); hl = b.clone().add(v3(-0.9, 0.7, -0.2)); fc = ft < T.peek[0] + 0.35 ? 'happy' : 'shocked'; look = b; c.torso.rotation.x = 0.3; }
  } else if (ft >= T.boom && ft < T.end[1]) {                 // launched: a ragdoll cartwheel off into space (cocktail kept)
    helmet = true; flail = true; const a = t - T.boom, p = NSP.clone().add(v3(-4 + a * 22, W.nRise + 4 + a * 20, 4 + a * 6));
    place(c, p, -Math.PI * 0.42 + a * 2.1); c.root.rotation.x = a * 5.3; c.root.rotation.z = a * 3.1;
    for (const s of [0, 1]) { c.arms[s].rotation.set(Math.sin(a * 13 + s) * 1.2, 0, c.sx[s] * (1.8 + Math.sin(a * 11 + s * 2) * 0.6)); c.elbow[s].rotation.x = -0.6 - 0.5 * Math.sin(a * 9 + s); }
    c.legs.forEach((l, i) => { l.rotation.x = Math.sin(a * 12 + i * 2) * 0.9; }); fc = 'terrified'; W.drink.visible = true;
  } else { c.root.visible = false; W.helmets[2].visible = false; return; }
  for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else if (!flail) relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.7, { noBlink: fc === 'terrified' });
  W.helmets[2].visible = helmet;
  // singed: his clothes darken after the blast
  W.nbMats.forEach(([m, col]) => { m.color.copy(col).multiplyScalar(ft >= T.boom ? 0.45 : 1); });
  c.root.updateMatrixWorld(true);
  if (W.drink.visible) { const h = handOf(c, 1); W.drink.position.copy(h).add(v3(0, -0.35, 0)); W.drink.rotation.copy(c.root.rotation); }
}

// ---- props over time ----
function propsAt(t) {
  const ft = W.ft;
  const rw = redwood(t), sq = sequoia(t);
  const yard = ft < T.mansion[0];
  W.oak.visible = yard && !rw.on;
  W.crate.visible = ft < T.build[0];
  const dk = W.deck; dk.visible = ft >= T.build[0] && ft < T.mansion[0];
  if (dk.visible) {
    const bk = (k) => T.build[0] + 0.25 + k * 0.62;   // part groups in order: beams, joists, boards, rail, braces
    for (const p of dk.parts) { const a = bk(p.userData.k) + (p.userData.k === 2 ? (p.position.x + 9) / 18 * 0.4 : 0); p.visible = ft >= a || ft >= T.clever[0];
      p.position.y = p.userData.y0 + (ft < T.clever[0] ? 3 * (1 - easeOut(clamp((t - a) / 0.18))) : 0); }
    dk.position.copy(Y).setY(rw.on ? DECK_Y + (rw.h - OAK_H) * 0.86 : DECK_Y);
  }
  // the bolt insert: screws in, the nail pile wipes away, the bark grows round the collar
  W.bolt.visible = ft >= T.bolt[0] - 0.2 && ft < T.burst;
  { const u = smooth(T.bolt[0] + 0.05, T.bolt[0] + 1.4, t); W.bolt.position.copy(W.boltAt).addScaledVector(W.boltN, lerp(4.5, 0, u)); W.bolt.rotation.set(0, 0, 0); W.bolt.lookAt(W.boltAt.clone().add(W.boltN.clone().multiplyScalar(10))); W.bolt.rotateZ(u * 26); }
  W.nails.visible = ft >= T.bolt[0] + 1.3 && ft < T.bolt[0] + 2.6;
  if (W.nails.visible) { const k = smooth(T.bolt[0] + 2.05, T.bolt[0] + 2.55, t); W.nails.position.copy(W.nailAt).add(v3(-6 * k, 0, 0)); W.nails.material.opacity = 1 - k; }
  W.collar.visible = W.bolt.visible && ft >= T.bolt[0] + 2.2;
  if (W.collar.visible) { const g = smooth(T.bolt[0] + 2.4, T.bolt[1] - 0.1, t); W.collar.scale.set(lerp(0.75, 1.35, g), lerp(0.75, 1.35, g), lerp(0.4, 1.6, g)); }
  // stage 2: the sapling, the truck, the fertilizer
  W.sap.visible = ft >= T.graft[0] && ft < T.burst; W.tape.visible = false;   // the ring read as floating beside the graft (v2)
  W.notch.visible = W.sap.visible;
  W.truck.visible = ft >= T.truck - 0.1 && ft < T.burst + 1.2;
  { const u = smooth(T.truck, T.pour[0], t); W.truck.position.copy(W.truckEnd).add(v3(34 * (1 - u), 0, 10 * (1 - u))); W.truck.rotation.y = W.truckYaw + 0.25 * (1 - u); }
  W.heap.visible = ft >= T.pour[0] && ft < T.mansion[0];
  { const k = smooth(T.pour[0], T.pour[1], t); W.heap.scale.set(lerp(0.3, 1, k), lerp(0.1, 1, k), lerp(0.3, 1, k)); }
  // the redwood
  W.red.visible = rw.on && ft < T.lift - 0.1;
  if (W.red.visible) { W.red.scale.set(rw.r / 9.5, rw.h / 300, rw.r / 9.5); W.redTop.position.copy(Y).setY(rw.h * 0.97); W.redTop.scale.setScalar(clamp(rw.h / 300)); }
  W.redTop.visible = W.red.visible;
  // the mansion on top, the pool, the helipad, the helicopter landing
  const mans = ft >= T.mansion[0] - 0.3 && ft < T.lift - 0.1;
  W.topDeck.visible = W.house.visible = mans;
  W.topDeck.position.copy(Y).setY(rw.h * 0.86 + 2);
  W.house.position.copy(W.topDeck.position).add(v3(-10, 0.6, -14));
  W.topDeck.updateMatrixWorld(true);
  W.poolEdge = W.topDeck.localToWorld(W.poolLocal.clone().add(v3(-4, 0, 7)));
  W.padTop = W.topDeck.localToWorld(v3(-38, 0.4, 12));
  W.heli.visible = mans;
  { const u = smooth(T.land[0], T.land[1], t); W.heli.position.copy(W.padTop).add(v3(-30 * (1 - u), 26 * (1 - u) * (1 - u), 18 * (1 - u))); W.heli.rotation.set(0.12 * (1 - u), 0.6 + 0.5 * (1 - u), -0.06 * (1 - u)); }
  W.rotors.forEach((r) => { r.rotation.y = t * 40; });
  // the neighbour's taller tree
  W.nTree.visible = ft >= T.neigh[0] - 0.3 && ft < T.seq[0];
  // the sequoia, the town plate (everything at the yard rides it), the roots, the clouds
  W.seq.visible = sq.on;
  if (sq.on) { W.seq.scale.set(sq.r / 95, (sq.top + 900) / 3200, sq.r / 95); W.seq.position.copy(Y).setY(-900); }
  W.town.position.y = sq.on ? sq.lift : 0;
  W.plate.visible = sq.on;
  W.roots.forEach((r, i) => { r.visible = sq.on; const k = Math.max(0.01, smooth(T.lift - 0.05, T.lift + 0.6 + i * 0.03, t)); r.scale.set(1, k, 1); });
  W.seqHouse.visible = sq.on && ft >= T.clouds[0] - 0.3;
  if (W.seqHouse.visible) W.seqHouse.position.copy(Y).setY(sq.top);
  W.clouds.visible = ft >= T.clouds[0] - 0.3 && ft < T.orbit[0];
  W.hole.visible = ft >= T.seq[0] && ft < T.lift;
  W.seed.visible = ft >= T.seed - 0.4 && ft < T.sack[0];
  if (W.seed.visible) { const k = smooth(T.seed - 0.4, T.seed + 0.1, t); W.seed.position.copy(W.holeAt).add(v3(0, lerp(3.2, -0.2, k * k), 0)); W.seed.rotation.set(t * 4, t * 3, 0); }
  // orbit
  const orb = ft >= T.orbit[0] - 0.2;
  W.space.visible = orb;
  W.nRise = lerp(-160, 0, easeOut(smooth(T.rise[0], T.rise[0] + 2.2, t)));
  W.nSpace.position.copy(NSP).setY(NSP.y + W.nRise);
  W.nSpace.visible = orb && ft >= T.rise[0] - 0.2;
  W.nHouseO.visible = W.nSpace.visible && ft < T.boom + 0.03;
  W.nStump.visible = W.nSpace.visible && ft >= T.boom + 0.03;
  W.nTopO = NSP.clone().add(v3(0, W.nRise + 6, 0));
  // the basket floats over, the dynamite with its fuses, the plunger
  W.basket.visible = orb && ft >= T.basket[0] && ft < T.boom + 0.02;
  { const a = SP.clone().add(v3(6.6, 3.2, 5.4)), b = NSP.clone().add(v3(-2.6, W.nRise + 3.2, 4.8)); const u = smooth(T.float[0], T.float[1], t);
    W.basketPos = lp3(a, b, u); W.basketPos.y += 2.2 * Math.sin(u * Math.PI); W.basket.position.copy(W.basketPos); W.basket.rotation.set(0.1 * Math.sin(t * 2), t * 0.6, 0.08 * Math.cos(t * 1.7)); }
  W.plunger.visible = orb && ft >= T.peek[1] - 0.3 && ft < T.end[0];
  W.plunger.press(smooth(T.press - 0.25, T.press, t));
  W.wire.visible = W.plunger.visible && ft < T.boom;
  if (W.wire.visible) { W.plunger.updateMatrixWorld(true); const a = W.plunger.localToWorld(v3(0.8, 0.4, 0)), b = W.basketPos.clone().add(v3(0, 0.4, 0)); const mid = a.clone().lerp(b, 0.5).add(v3(0, -3, 0)); W.wireCurve.v0.copy(a); W.wireCurve.v1.copy(mid); W.wireCurve.v2.copy(b); W.wire.geometry.dispose(); W.wire.geometry = new THREE.TubeGeometry(W.wireCurve, 24, 0.06, 5, false); }
  W.heliO.visible = orb; W.heliO.position.copy(SP).add(v3(-26 + (t - T.orbit[0]) * 1.2, 14 + Math.sin(t * 0.5) * 2, -16)); W.heliO.rotation.set(0.3, t * 0.25, 0.2);
  W.blob.visible = orb && ft < T.rise[0];
  if (W.blob.visible) { const a = t - T.orbit[0]; W.blob.position.copy(W.poolO).add(v3(0, 1.5 + a * 0.9, 0)); const w = 1 + 0.12 * Math.sin(t * 6); W.blob.scale.set(w * 3.2, 2.6 / w, 3.0 * (2 - w)); }
}

// ---- particles: splinters, dust, fertilizer, sparks, the blast ----
function particles(t) {
  const ft = W.ft, sl = [], dl = [];
  // fertilizer pouring from the bed
  if (ft >= T.pour[0] - 0.1 && ft < T.pour[1] + 0.6) { const lip = W.truckLip(); const rate = 90;
    for (let k = Math.ceil(Math.max(T.pour[0], t - 1.0) * rate); k <= Math.floor(Math.min(T.pour[1], t) * rate); k++) sl.push({ t0: k / rate, pos: lip.clone().add(v3((R(k) - 0.5) * 2.4, 0, (R(k + 1) - 0.5) * 1.2)), vel: W.pourDir.clone().multiplyScalar(2 + R(k + 2) * 2).add(v3(0, 1, 0)), dur: 1.0, size: 0.55 + R(k + 3) * 0.5, len: 1, color: k % 3 ? '#3a2716' : '#4d3420', g: 40, floor: 0.2 }); }
  // the burst: splinters out of the trunk, dust
  if (ft >= T.burst - 0.02 && ft < T.burst + 2.6) {
    for (let j = 0; j < 150; j++) { const a = R(j) * 6.283, h = 2 + R(j + 1) * 26; sl.push({ t0: T.burst + R(j + 2) * 0.25, pos: Y.clone().add(v3(Math.cos(a) * 2.4, h, Math.sin(a) * 2.4)), vel: v3(Math.cos(a) * (14 + R(j + 3) * 18), 6 + R(j + 4) * 14, Math.sin(a) * (14 + R(j + 3) * 18)), dur: 2.4, size: 0.6 + R(j + 5) * 0.9, len: 2 + R(j + 6) * 4, color: j % 4 ? '#c99a68' : '#6b3a22', g: 34, floor: 0.15, spin: 10 }); }
    for (let j = 0; j < 30; j++) { const a = R(j + 400) * 6.283; dl.push({ t0: T.burst + j * 0.01, pos: Y.clone().add(v3(Math.cos(a) * 6, 1, Math.sin(a) * 6)), vel: v3(Math.cos(a) * 9, 1.5 + R(j) * 2, Math.sin(a) * 9), size: 6, grow: 3, dur: 2.4, color: '#b9a58c', alpha: 0.6, rise: 1.2 }); }
  }
  // the town lift: dust round the plate's rim, chunks of earth falling off it
  if (ft >= T.lift - 0.05 && ft < T.clouds[0] + 0.2) {
    for (let j = 0; j < 60; j++) { const a = j / 60 * 6.283; const r = 360; dl.push({ t0: T.lift + (j % 6) * 0.05, pos: Y.clone().add(v3(Math.cos(a) * r, 0, Math.sin(a) * r)), vel: v3(Math.cos(a) * 30, 30 + R(j) * 30, Math.sin(a) * 30), size: 60, grow: 2.5, dur: 2.0, color: '#a89276', alpha: 0.75, rise: 18 }); }
    for (let j = 0; j < 220; j++) { const a = R(j + 900) * 6.283, r = 330 + R(j + 901) * 30, t0 = T.lift + 0.1 + R(j + 902) * 1.2; sl.push({ t0, pos: Y.clone().add(v3(Math.cos(a) * r, sequoia(t0).lift - 20, Math.sin(a) * r)), vel: v3(Math.cos(a) * 6, -4, Math.sin(a) * 6), dur: 1.4, size: 6 + R(j + 903) * 8, len: 1, color: j % 2 ? '#5b4430' : '#6f8a4a', g: 90, spin: 3 }); }
  }
  // the dynamite fuses: sparks (stepped at 30 fps)
  if (W.basket.visible && ft >= T.basket[0] + 0.3) {
    W.basket.updateMatrixWorld(true);
    W.dyn.fuses.forEach((f, fi) => { const tip = f.localToWorld(v3(0, 0.42, 0));
      for (let j = 0; j < 4; j++) { const s = Math.floor(t * 30) * 7 + j + fi * 31; sl.push({ t0: Math.floor(t * 30) / 30 - j * 0.03, pos: tip, vel: v3((R(s) - 0.5) * 4, R(s + 1) * 4, (R(s + 2) - 0.5) * 4), dur: 0.25, size: 0.22, len: 0.4, color: j % 2 ? '#fff3b0' : '#ffb030', g: 0, spin: 2 }); } });
  }
  // the blast: planks, shingles, the helipad's pieces; smoke
  if (ft >= T.boom && ft < T.end[1]) {
    const c0 = NSP.clone().add(v3(0, 6, 0));
    for (let j = 0; j < 220; j++) { const d = v3(R(j + 50) - 0.5, R(j + 51) - 0.25, R(j + 52) - 0.5).normalize(); sl.push({ t0: T.boom + R(j + 53) * 0.05, pos: c0.clone().addScaledVector(d, 2), vel: d.multiplyScalar(18 + R(j + 54) * 40), dur: 6, size: 0.7 + R(j + 55) * 1.4, len: 2 + R(j + 56) * 5, color: ['#b0844f', '#7a3b2a', '#c99a68', '#3b4048', '#2a6fdb'][j % 5], g: 0, spin: 6 }); }
    for (let j = 0; j < 40; j++) { const d = v3(R(j + 150) - 0.5, R(j + 151) - 0.4, R(j + 152) - 0.5).normalize(); dl.push({ t0: T.boom + 0.15 + j * 0.012, pos: c0.clone(), vel: d.multiplyScalar(22), size: 9, grow: 2.6, dur: 3.5, color: j % 3 ? '#3a3633' : '#6a5f58', alpha: 0.8, rise: 0 }); }
  }
  W.spl.set(t, sl); W.smoke.set(t, dl);
  W.fire.set(t, T.boom, NSP.clone().add(v3(0, 6, 0)));
  W.fire.position.copy(NSP).add(v3(0, 6, 0)); W.fire.scale.setScalar(1.7);
}

// ---- shots (9:16) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const C = () => W.crateAt;
  add('hook', 0, (u) => ({ pos: Y.clone().add(v3(6.5, 7.5, 24 - u * 2)), look: Y.clone().add(v3(1.8, 10.5, 3)), fov: 62 }));
  add('legs', T.legs, (u) => ({ pos: C().clone().add(v3(2.6, -5.5, 10 - u * 1.2)), look: C().clone().add(v3(0, 1.2, 0)), fov: 46 }));
  add('build', T.build[0] - 0.05, (u) => ({ pos: Y.clone().add(v3(16 - u * 3, 8.5, 30 - u * 2)), look: Y.clone().add(v3(0, 9, 0)), fov: 54 }));
  add('braces', T.braces, (u) => ({ pos: Y.clone().add(v3(5 - u * 1.5, 7.2, 15)), look: Y.clone().add(v3(3.5, 10.5, 2.7)), fov: 46 }));
  add('clever', T.clever[0], (u) => ({ pos: Y.clone().add(v3(8, 13, 26 - u * 2)), look: Y.clone().add(v3(1.5, 15.5, 2)), fov: 52 }));
  add('bolt', T.bolt[0], (u) => ({ pos: W.boltAt.clone().add(v3(2.6 - u * 0.6, -2.6, 7 - u * 0.8)), look: W.boltAt.clone().add(v3(-0.2, -0.4, 0.4)), fov: 44 }));
  add('cute', T.cute[0] - 0.05, (u) => ({ pos: Y.clone().add(v3(0.2, DECK_Y + 5.0, 17.5 - u * 1.5)), look: Y.clone().add(v3(1.8, DECK_Y + 3.6, 4)), fov: 48 }));
  add('graft', T.graft[0] - 0.05, (u) => ({ pos: W.sapAt.clone().add(v3(-9 + u * 1.2, 1.2, 10)), look: W.sapAt.clone().add(v3(0.8, -0.6, 1.2)), fov: 50 }));
  add('truck', T.truck - 0.05, (u) => ({ pos: Y.clone().add(v3(40 - u * 4, 14, 38)), look: Y.clone().add(v3(8, 6, 2)), fov: 56 }));
  add('genius', T.genius[0], (u) => ({ pos: W.sapAt.clone().add(v3(-7.5, 1.6, 9 - u * 0.6)), look: W.sapAt.clone().add(v3(1, -0.4, 1.4)), fov: 48 }));
  add('burst', T.burst - 0.05, (u) => ({ pos: Y.clone().add(v3(0.5, 4.4, 27)), look: Y.clone().add(v3(0, 13 + u * 6, 0)), fov: 58 }));
  add('rise', T.rise1, (u) => ({ pos: Y.clone().add(v3(40, 6, 70)), look: Y.clone().add(v3(0, 40 + u * 200, 0)), fov: 60 }));
  add('mansion', T.mansion[0], (u) => { const top = W.topDeck.position; return { pos: top.clone().add(v3(34 - u * 6, lerp(-40, 14, easeOut(u)), 52 - u * 8)), look: top.clone().add(v3(-4, lerp(-6, 10, u), -6)), fov: 56 }; });
  add('neigh', T.neigh[0], (u, t) => { const top = W.topDeck.position; const w = smooth(T.neigh[0], T.neigh[0] + 0.45, t);
    return { pos: NBX.clone().add(v3(-86, 350 - u * 4, 112)), look: lp3(top.clone().add(v3(-4, 4, -6)), NBX.clone().add(v3(-16, 322, 8)), easeInOut(w)), fov: 60 }; });
  add('hellno', T.hellno - 0.35, (u) => { const c = W.you.root.position; return { pos: c.clone().add(v3(-3.5, 5.2, 12 - u * 1.2)), look: c.clone().add(v3(0, 4.3, 0)), fov: 44 }; });
  add('seq', T.seq[0], (u) => ({ pos: W.holeAt.clone().add(v3(-6, 5.5, 16 - u * 2)), look: W.holeAt.clone().add(v3(1.2, 2.6, 0)), fov: 50 }));
  add('lift', T.lift - 0.4, (u) => ({ pos: Y.clone().add(v3(820 - u * 60, 360 + u * 200, 1150 - u * 60)), look: Y.clone().add(v3(0, 140 + u * 260, 0)), fov: 58 }));
  add('clouds', T.clouds[0], (u) => { const sq = sequoia(T.clouds[0] + u * (T.clouds[1] - T.clouds[0])); return { pos: Y.clone().add(v3(420, 1560 + u * 120, 700)), look: Y.clone().add(v3(0, Math.max(1500, sq.top - 80), 0)), fov: 56 }; });
  add('orbit', T.orbit[0], (u) => ({ pos: SP.clone().add(v3(18 - u * 4, 6 + u * 2, 38)), look: SP.clone().add(v3(-2, -6, 0)), fov: 56 }));
  add('toobig', T.toobig[0], (u) => ({ pos: SP.clone().add(v3(0.4, 5.6, 21 - u * 2)), look: SP.clone().add(v3(0.2, 4.2, 6)), fov: 50 }));
  add('stare', T.stare - 0.1, (u) => { const c = W.you.root.position; return { pos: c.clone().add(v3(-1.6, 5.6, 9.5 - u * 1.5)), look: c.clone().add(v3(0, 5.0, 0)), fov: 40 }; });
  add('rise2', T.rise[0], (u) => ({ pos: SP.clone().add(v3(18, 10 + u * 4, 72)), look: NSP.clone().add(v3(-14, -4 + u * 8, 0)), fov: 54 }));
  add('basket', T.basket[0], (u) => ({ pos: W.basketPos.clone().add(v3(3 - u * 2, 4, 17)), look: W.basketPos.clone().add(v3(0, 0.6, 0)), fov: 50 }));
  add('peek', T.peek[0], (u) => ({ pos: W.basketPos.clone().add(v3(1.2, 4.6, 3.6 - u * 0.6)), look: W.basketPos.clone().add(v3(0, 0.8, 0)), fov: 42 }));
  add('press', T.peek[1] - 0.02, () => { const c = W.you.root.position; return { pos: c.clone().add(v3(-9, 6, 9)), look: c.clone().add(v3(3, 3.4, -1)), fov: 46 }; });
  add('boom', T.boom - 0.06, (u) => ({ pos: SP.clone().add(v3(6, 30 + u * 6, 82 + u * 12)), look: NSP.clone().add(v3(-4 + u * 14, 8 + u * 24, 0)), fov: 58 }));
  add('biggest', T.biggest[0], (u) => ({ pos: SP.clone().add(v3(5, 6.8, 26 - u * 2)), look: SP.clone().add(v3(6, 4.2, 5)), fov: 50 }));
  add('end', T.end[0], (u) => ({ pos: SP.clone().add(v3(30 + u * 30, 12 + u * 40, 60 + u * 90)), look: SP.clone().add(v3(4, -2 - u * 20, 0)), fov: 54 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome (on the frame's time) ----
function colourAt(t) {
  const cm = W.cm, ft = W.realFt;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (ft >= T.clever[0] && ft < T.clever[1]) return cm.set({ mono: 1, contrast: 1.3, only: W.deck.braces, keepSat: 1.45 });
  if (ft >= T.genius[0] && ft < T.genius[1]) return cm.set({ mono: 1, contrast: 1.3, only: [W.sap], keepSat: 1.45 });
  if (ft >= T.boom && ft < T.boom + 0.5) return cm.set({ mono: 1, contrast: 1.35, only: [W.fire, W.spl.im], keepSat: 1.3, burst: { at: NSP.clone().add(v3(0, 6, 0)), r: 1.6 * easeOut(clamp((t - T.boom - 0.12) / 0.38)), soft: 0.12, ring: 0.4, ringColour: '#ffd08a' } });
  return cm.set({ mono: 0 });
}

function vfx(t, cam) {
  const im = W.impact.uniforms, ft = W.realFt; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  const at = (p) => K.setImpactTargetWorldPos(W.impact, p, cam);
  const boomAt = NSP.clone().add(v3(0, 6, 0));
  if (ft >= T.burst && ft < T.burst + 2 / 60) { im.uImpactMode.value = 3; im.uImpactFrame.value = 1; at(Y.clone().add(v3(0, 12, 0))); }
  if (ft >= T.lift && ft < T.lift + 2 / 60) { im.uImpactMode.value = 2; im.uImpactFrame.value = 1; at(Y.clone().add(v3(0, 200, 0))); }
  if (ft >= T.boom && ft < T.boom + 2 / 60) { im.uImpactMode.value = 1; im.uImpactFrame.value = 1; at(boomAt); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); at(p); } };
  sw(T.burst, 0.5, 0.035, Y.clone().add(v3(0, 10, 0))); sw(T.lift, 0.7, 0.03, Y.clone().add(v3(0, 150, 0))); sw(T.boom + 0.03, 0.6, 0.04, boomAt);
  if (im.uChroma) im.uChroma.value = 0;
  // the blast's ring (kit material)
  { const a = t - T.boom; W.ring.visible = a > 0 && a < 1.1 && W.space.visible; if (W.ring.visible) { W.ring.position.copy(boomAt); W.ring.scale.setScalar(2 + a * 60); const u = W.ring.material.uniforms; if (u.uOpacity) u.uOpacity.value = 1 - a / 1.1; if (u.uTime) u.uTime.value = t; W.ring.lookAt(cam.position); W.ring.rotateX(Math.PI / 2); } }
  // anime lines
  const sh = W.shotName, f = (a, d, s) => (ft > a && ft < a + d ? s * (1 - (ft - a) / d) : 0);
  W.afx.set(ft, { streak: sh === 'rise' || sh === 'clouds' ? 0.55 : 0, angle: 1.57,
    focus: Math.max(ft >= T.clever[0] && ft < T.clever[1] ? 0.6 : 0, ft >= T.genius[0] && ft < T.genius[1] ? 0.6 : 0, f(T.burst, 0.45, 0.9), f(T.hellno - 0.05, 0.4, 0.7), f(T.boom, 0.5, 0.9), f(T.lift, 0.5, 0.7)), cx: 0.5, cy: 0.47 });
}

function envAt(t) {
  const ft = W.ft;
  if (ft >= T.orbit[0] - 0.2) return W.SPACE;
  if (ft >= T.clouds[0]) return W.GOLD;
  if (ft >= T.bolt[0] + 2.4 && ft < T.bolt[1]) {            // the time-lapse: the sun sweeps
    const k = smooth(T.bolt[0] + 2.4, T.bolt[1], t); return { ...W.ENV, sunDir: v3(Math.cos(k * 4) * 0.7, 0.75, Math.sin(k * 4) * 0.6) };
  }
  return W.ENV;
}

function renderAt(t) {
  const real = ctx.sub && ctx.pro ? t + ctx.pro.shutter * ctx.sub.i / ctx.sub.N : t;
  W.realFt = real;
  // the freezes: the world holds one instant (the frame time stays real for the colour and the lines)
  const fr = (real >= T.clever[0] && real < T.clever[1]) ? T.cleverT + 0.0 : (real >= T.genius[0] && real < T.genius[1]) ? T.geniusT : null;
  const ts = fr ?? t;
  W.ft = fr != null ? (real >= T.clever[0] && real < T.clever[1] ? T.clever[0] + 0.01 : T.genius[0] + 0.01) : real;
  if (fr != null && real >= T.clever[0] && real < T.clever[1]) W.ft = T.clever[0] + 0.01;  // the Clever pose (jump) at ts
  const env = envAt(ts); applyEnv(ctx, env);
  W.fog.U.hfDensity.value = W.ft >= T.lift ? 0 : 0.0035;
  let sh = shotAt(W.shots, t); W.shotName = sh.name; W.camPos = sh.pos.clone();
  for (let pass = 0; pass < 2; pass++) { propsAt(ts); poseYou(ts); posePal(ts); poseGF(ts); poseNB(ts); W.scene.updateMatrixWorld(true); }
  sh = shotAt(W.shots, t); W.shotName = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // shake keyed on the frame time (one value for every motion-blur sub-frame)
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.burst, 0.6, 1.2), sk(T.lift, 1.2, 1.4), sk(T.boom, 0.6, 1.1), sk(T.hellno - 0.05, 0.25, 0.4));
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(ts, cam);
  particles(ts); W.scene.updateMatrixWorld(true);
  colourAt(t);
  W.rays.set(t, W.shotName === 'clouds' ? 0.2 : 0);
  const flash = (real > T.boom && real < T.boom + 0.1 ? 0.45 : 0) + (real > T.burst && real < T.burst + 0.06 ? 0.2 : 0);
  const steady = ['hook', 'legs', 'bolt', 'clever', 'genius', 'peek', 'stare', 'hellno'].includes(sh.name);
  const span = ['lift', 'clouds'].includes(sh.name) ? 900 : ['rise', 'truck', 'mansion', 'neigh', 'boom', 'end', 'orbit', 'rise2'].includes(sh.name) ? 140 : 45;
  frame(ctx, ts, sh, { steady, shake: 0, flash, flashColor: '#fff4dc', shadowSpan: span, capT: t, captionsOff: T.end[1] - 0.05 });
  return sh.name;
}

// delete the triangles (or hide the instances) whose centre in world space passes `inside`
function cutTris(root, inside, which = () => true) {
  root.updateMatrixWorld(true); const a = v3(), b = v3(), c = v3(); let cut = 0;
  root.traverse((o) => {
    if (!o.isMesh || !which(o)) return;
    if (o.isInstancedMesh) { const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); a.setFromMatrixPosition(M).applyMatrix4(o.matrixWorld); if (inside(a)) { o.setMatrixAt(i, Z); cut++; } }
      o.instanceMatrix.needsUpdate = true; return; }
    const g = o.geometry.clone(); o.geometry = g; const P = g.attributes.position, mw = o.matrixWorld;
    const idx = g.index ? g.index.array : Array.from({ length: P.count }, (_, i) => i), keep = [];
    const groups = g.groups.length ? g.groups.map((gr) => ({ ...gr })) : [{ start: 0, count: idx.length, materialIndex: 0 }];
    const ng = [];
    for (const gr of groups) {   // per material group, so a multi-material mesh keeps its ranges
      const s0 = keep.length;
      for (let t = gr.start; t + 2 < Math.min(idx.length, gr.start + gr.count); t += 3) {
        a.fromBufferAttribute(P, idx[t]).applyMatrix4(mw); b.fromBufferAttribute(P, idx[t + 1]).applyMatrix4(mw); c.fromBufferAttribute(P, idx[t + 2]).applyMatrix4(mw);
        if (inside(a.add(b).add(c).multiplyScalar(1 / 3))) { cut++; continue; } keep.push(idx[t], idx[t + 1], idx[t + 2]); }
      ng.push({ start: s0, count: keep.length - s0, materialIndex: gr.materialIndex });
    }
    g.setIndex(keep); g.clearGroups(); if (g.groups !== undefined && Array.isArray(o.material)) ng.forEach((gr) => g.addGroup(gr.start, gr.count, gr.materialIndex));
  });
  return cut;
}

async function pfModel(id) { const g = await new GLTFLoader().loadAsync(`/web/assets/polyfork/${id}.glb`); g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g.scene; }
const fitS = (o, opt) => fitModel(o, { ...opt, size: opt.size / S });   // fitModel takes metres; these are studs
const sized = (o, metres, axis = 'y') => { const b = new THREE.Box3().setFromObject(o), s = b.getSize(v3()); const g = new THREE.Group(); g.add(o); o.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale.setScalar(metres * S / s[axis]); return g; };

export async function setup() {
  ctx = await initStage('ep805', { look: 'pro', avatars: [YOU, PAL, GF, NB] });
  remapT(ctx.TL);
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 60000; camera.near = 0.08; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  Object.assign(ctx.cap.style, { fontSize: '88px', top: '1330px', webkitTextStroke: '17px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'laugh', 'sad', 'angry', 'fury', 'terrified', 'scared', 'bored', 'blink']);
  W.ENV = { ...DAY, ...P({ top: '#3f86e0', horizon: '#cfe6f7', haze: '#d4e6f2', sunColor: '#fff0d6', hemiSky: '#d9ecff', hemiGround: '#7f9a5a' }),
    sunDir: v3(0.55, 0.62, 0.55), sunI: 3.1, sunDisc: 0, hemiI: 0.85, amb: 0.14, envI: 0.4, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.18, contrast: 1.06,
    clarity: 0.3, bounce: 0.4, fogNear: 900, fogFar: 5200, stars: 0, moon: 0, win: 0, lamp: 0 };
  W.GOLD = { ...W.ENV, ...P({ top: '#2f5fb8', horizon: '#ffcf8f', haze: '#ffd9a8', sunColor: '#ffc47a', hemiSky: '#ffe2bd', hemiGround: '#d9b38a' }), sunDir: v3(0.8, 0.22, 0.4), sunI: 3.4, fogNear: 4000, fogFar: 26000 };
  W.SPACE = { ...W.ENV, ...P({ top: '#000004', horizon: '#04060f', haze: '#02030a', sunColor: '#fff6ea', hemiSky: '#7d93c8', hemiGround: '#1f3a6a' }), sunDir: v3(0.7, 0.45, 0.5), sunI: 3.6, hemiI: 0.35, amb: 0.05, fogNear: 50000, fogFar: 90000, exposure: 1.0 };
  // ---- the town (the Neighborhood kit) inside a group that the sequoia lifts ----
  W.town = new THREE.Group(); scene.add(W.town);
  const sub = await suburb(scene); W.town.add(sub.group);
  // the backyard is cleared of the kit's fences and trees: a box (clipIntersection: clipped only inside all five planes)
  // the backyard is cleared of the kit's fences and trees: their triangles are deleted (v1 clipped them with material clip
  // planes, but GTAO's and colormono's override-material passes ignore those: the fences came back as see-through ghosts)
  cutTris(sub.group, (p) => p.x > Y.x - 32 && p.x < Y.x + 60 && p.z > Y.z - 34 && p.z < Y.z + 33 && p.y > 0.4);
  // the plate under the town (dirt) and the roots round its rim
  { const pm = X.std('#5b4430', { roughness: 1 }); const pg = new THREE.CylinderGeometry(380, 300, 140, 64, 4); const p = pg.attributes.position;
    for (let i = 0; i < p.count; i++) { if (p.getY(i) < 60) { const k = 1 + (R(i * 1.7) - 0.5) * 0.12; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, p.getY(i) - R(i) * 30); } }
    pg.computeVertexNormals(); W.plate = new THREE.Mesh(pg, pm); W.plate.position.copy(Y).setY(-71); W.town.add(W.plate);
    W.roots = []; const rm = X.std('#6b3e26', { roughness: 0.95, map: X.barkTex() });
    for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283 + R(i) * 0.2; const pts = []; for (let k = 0; k <= 8; k++) { const r = 60 + k * 40, y = -10 - k * 22 - Math.sin(k * 0.8 + i) * 15; pts.push(v3(Math.cos(a + Math.sin(k + i) * 0.08) * r, y, Math.sin(a + Math.sin(k + i) * 0.08) * r)); }
      const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 9 + R(i + 3) * 6, 10, false); const m = new THREE.Mesh(tg, rm); m.position.copy(Y); m.castShadow = true; W.town.add(m); W.roots.push(m); } }
  // ---- the backyard: the oak (one tree of the Sketchfab oak set), the crate on its plank ----
  { const o = await loadModel('sf805_oaks'); W.oak = fitS(o, { size: OAK_H, hide: ['Object_11', 'Object_13', 'Object_14', 'Object_16', 'Object_18', 'Object_19', 'Object_20', 'Object_21'] }); W.oak.position.copy(Y); W.town.add(W.oak);
    W.oak.updateMatrixWorld(true); cutTris(W.oak, (p) => p.y < 23, (m) => /^Object_[6-9]$/.test(m.name)); }   // no leaves below the deck
  W.crate = X.crate(); W.crateAt = Y.clone().add(v3(0, 17, 2.6)); W.crate.position.copy(W.crateAt); W.town.add(W.crate);
  W.deck = X.deck(18, 13, 2.2, 7); W.deck.parts.forEach((p) => { p.userData.y0 = p.position.y; }); W.town.add(W.deck);
  W.braceTip = Y.clone().add(v3(5.4, DECK_Y - 3.2, 2.7)); W.beamEnd = Y.clone().add(v3(-8.6, DECK_Y - 1.2, 2.7));
  W.boltAt = Y.clone().add(v3(0, DECK_Y - 1.6, 2.15)); W.boltN = v3(0, 0, 1);
  W.bolt = X.tabBolt(0.55); W.town.add(W.bolt);
  W.nails = X.nailPile(100); W.nailAt = W.boltAt.clone().add(v3(-2.4, -0.6, 1.2)); W.town.add(W.nails);
  { const tex = X.barkTex().clone(); tex.needsUpdate = true; tex.repeat.set(2, 0.5); W.collar = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.42, 12, 28), X.std('#7a5a40', { map: tex, roughness: 0.95 })); W.collar.position.copy(W.boltAt).add(v3(0, 0, 0.05)); W.town.add(W.collar); }
  await Promise.all(PFIDS.map(async (id) => { W['pf_' + id] = await pfModel(id); }));
  W.sapAt = Y.clone().add(v3(1.2, 4.2, 2.1));
  W.sap = sized(W['pf_front-yard-fir-tree-0a278d'].clone(true), 1.3); W.sap.position.copy(W.sapAt).add(v3(0.3, -0.2, 0.5)); W.sap.rotation.z = -0.25; W.town.add(W.sap);
  W.notch = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 0.4), X.std('#d9b48a')); W.notch.position.copy(W.sapAt).add(v3(0.1, -0.4, 0.05)); W.notch.rotation.z = 0.785; W.town.add(W.notch);
  W.tape = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.22, 8, 32), X.std('#c8c9c4', { roughness: 0.4 })); W.tape.rotation.x = Math.PI / 2; W.tape.position.copy(Y).setY(W.sapAt.y - 0.5); W.town.add(W.tape);
  W.truck = sized(W['pf_articulated-dump-truck-ee50f3'], 5.7); W.town.add(W.truck);
  W.truckYaw = Math.PI * 0.5 + 0.15; W.truckEnd = Y.clone().add(v3(19, 0, 6));
  W.truck.position.copy(W.truckEnd); W.truck.rotation.y = W.truckYaw; W.truck.updateMatrixWorld(true);
  { const b = new THREE.Box3().setFromObject(W.truck); W.truckBox = [b.min.toArray().map((x) => +x.toFixed(1)), b.max.toArray().map((x) => +x.toFixed(1))]; }
  W.truckLip = () => W.truck.position.clone().add(v3(-7.5, 7.5, -1.2));
  W.pourDir = v3(-1, -0.3, -0.2).normalize();
  W.heap = X.heap(7, 4.5); W.heap.position.copy(Y).add(v3(5.5, 0, 3)); W.town.add(W.heap);
  W.red = X.trunk(300, 9.5, 3.8, { color: '#c4846a' }); W.red.position.copy(Y); W.town.add(W.red);
  W.redTop = X.canopy(34, 16, '#3c7530', 3); W.town.add(W.redTop);
  W.topDeck = new THREE.Group(); W.town.add(W.topDeck);
  { const d = X.deck(64, 52, 10, 14); W.topDeck.add(d); }
  { const o = await loadModel('sf805_witchhouse'); W.house = fitS(o, { size: 70 }); W.town.add(W.house); W.houseBox = new THREE.Box3().setFromObject(W.house); }
  { const pool = sized(W['pf_kidney-pool-605197'], 4.2, 'x'); pool.position.set(14, 0.05, 8); pool.rotation.y = 0.3; W.topDeck.add(pool); W.poolLocal = v3(14, 0.3, 8); }
  W.pad = X.helipad(11); W.pad.position.set(-38, 0.2, 12); W.topDeck.add(W.pad);
  W.heli = sized(W['pf_helicopter-9d1986'].clone(true), 3.4); W.town.add(W.heli);
  W.rotors = []; W.heli.traverse((o) => { if (o.isMesh && /rotor|blade|prop/i.test(o.name)) W.rotors.push(o); });
  W.poolEdge = v3(); W.padTop = v3();
  W.nTree = new THREE.Group(); W.town.add(W.nTree);
  { const tr = X.trunk(360, 11, 4.2, { color: '#b98468' }); tr.position.copy(NBX); W.nTree.add(tr);
    const cp = X.canopy(40, 16, '#356d2b', 11); cp.position.copy(NBX).setY(350); W.nTree.add(cp);
    const d = X.deck(70, 56, 11, 14); d.position.copy(NBX).setY(312); W.nTree.add(d);
    const o = await loadModel('sf805_witchhouse'); const h = fitS(o, { size: 82 }); h.position.copy(NBX).add(v3(8, 312.6, -16)); h.rotation.y = Math.PI * 0.8; W.nTree.add(h);
    for (const [x, z] of [[-34, 18], [30, 22]]) { const p = X.helipad(11); p.position.copy(NBX).add(v3(x, 312.2, z)); W.nTree.add(p); const hc = sized(W['pf_helicopter-9d1986'].clone(true), 3.4); hc.position.copy(NBX).add(v3(x, 312.9, z)); hc.rotation.y = x * 0.03; W.nTree.add(hc); }
    W.nPad = NBX.clone().add(v3(-34, 312.6, 18)); W.nTop = NBX.clone().add(v3(0, 330, 0)); }
  W.drink = X.cocktail(); scene.add(W.drink);
  W.seq = X.trunk(3200, 95, 30, { color: '#b9705a', rx: 12, ry: 30 }); W.seq.position.copy(Y).setY(-900); scene.add(W.seq);
  W.seqHouse = new THREE.Group(); scene.add(W.seqHouse);
  { const cp = X.canopy(170, 18, '#3a7a30', 21); W.seqHouse.add(cp); const o = await loadModel('sf805_witchhouse'); const h = fitS(o, { size: 140 }); h.position.set(0, 60, 0); W.seqHouse.add(h); }
  W.holeAt = Y.clone().add(v3(-18, 0.05, 14));
  W.hole = new THREE.Mesh(new THREE.CircleGeometry(1.4, 24), X.std('#2b1d12', { roughness: 1 })); W.hole.rotation.x = -Math.PI / 2; W.hole.position.copy(W.holeAt); W.town.add(W.hole);
  W.seed = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), X.std('#6d4a2a', { flatShading: true })); W.seed.scale.set(1, 1.5, 1); W.town.add(W.seed);
  W.sack = X.sack(); W.town.add(W.sack); W.sackAt = W.holeAt.clone().add(v3(0.6, 3.4, 0.9));
  W.palHat = X.hardHat(); W.shovel = sized(W['pf_shovel-997c4d'], 1.2); W.town.add(W.shovel);
  W.clouds = X.cloudDeck(1400, 3200, 460); W.clouds.position.copy(Y).setY(0); scene.add(W.clouds);
  { const s = 600, y = 2600; const cs = [v3(-s, y, -s), v3(s, y, -s), v3(s, y, s), v3(-s, y, s)].map((p) => p.add(Y)); W.rays = lightShaft(cs, v3(-0.8, -0.22, -0.4).normalize(), 3200, { color: '#ffd9a0', amount: 0.2 }); scene.add(W.rays); }
  // ---- orbit ----
  W.space = new THREE.Group(); scene.add(W.space);
  { const st = X.stars(2600, 26000); st.position.copy(SP); W.space.add(st);
    const e = await loadModel('sf775_earth'); const eg = fitS(e, { size: 9000 }); eg.position.copy(SP).add(v3(-500, -9000 - 300, -2600)); eg.rotation.set(0.3, 1.2, 0); W.space.add(eg);
    W.earthTop = SP.clone().add(v3(-10, -200, 140));   // where they look down at the Earth (in front of them)
    const tr = X.trunk(1200, 14, 9, { color: '#b9705a', rx: 4, ry: 20 }); tr.position.copy(SP).add(v3(0, -1199, 0)); W.space.add(tr);
    const d = X.deck(40, 30, 9, 10); d.position.copy(SP).add(v3(0, -0.05, 0)); W.space.add(d);
    const o = await loadModel('sf805_witchhouse'); const h = fitS(o, { size: 60 }); h.position.copy(SP).add(v3(-8, 0.4, -14)); W.space.add(h);
    W.poolO = SP.clone().add(v3(12, 0.5, 4));
    W.blob = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.MeshStandardMaterial({ color: '#4fc3f7', transparent: true, opacity: 0.75, roughness: 0.05, metalness: 0.1, emissive: '#0a3a5a', emissiveIntensity: 0.3 })); W.space.add(W.blob);
    W.heliO = sized(W['pf_helicopter-9d1986'].clone(true), 3.4); W.space.add(W.heliO);
    W.nSpace = new THREE.Group(); W.space.add(W.nSpace);
    const nt = X.trunk(1400, 16, 10, { color: '#b98468', rx: 4, ry: 20 }); nt.position.set(0, -1399, 0); W.nSpace.add(nt);
    const nd = X.deck(36, 28, 10, 10); W.nSpace.add(nd);
    const nh = await loadModel('sf805_witchhouse'); W.nHouseO = fitS(nh, { size: 72 }); W.nHouseO.position.set(6, 0.4, -14); W.nHouseO.rotation.y = Math.PI; W.nSpace.add(W.nHouseO);
    W.nStump = new THREE.Group(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; const sp = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6 + R(i) * 9, 5), X.std('#3a2a1e', { roughness: 1 })); sp.position.set(Math.cos(a) * 8, 3, Math.sin(a) * 8 - 6); sp.rotation.set((R(i + 1) - 0.5) * 0.6, 0, (R(i + 2) - 0.5) * 0.6); W.nStump.add(sp); } W.nSpace.add(W.nStump);
    W.basket = new THREE.Group(); const bk = sized(W['pf_woven-storage-basket-983d80'], 0.75); W.basket.add(bk); W.dyn = X.dynamiteBundle(9); W.dyn.position.y = 0.6; W.dyn.scale.setScalar(0.75); W.basket.add(W.dyn); const bw = X.bow(); bw.position.set(0, 2.4, 1.1); W.basket.add(bw); W.space.add(W.basket);
    W.plunger = X.plungerBox(); W.plunger.position.copy(SP).add(v3(10.5, 0.1, 6.5)); W.plunger.rotation.y = -0.6; W.space.add(W.plunger);
    W.wireCurve = new THREE.QuadraticBezierCurve3(v3(), v3(), v3()); W.wire = new THREE.Mesh(new THREE.BufferGeometry(), X.std('#c03020')); W.space.add(W.wire);
  }
  W.nSpace.position.copy(NSP); W.nTopO = NSP.clone().add(v3(0, 6, 0)); W.nRise = 0; W.basketPos = SP.clone();
  // ---- the cast ----
  U.skinGlow = 0.12;
  const mk = (av, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); return c; };
  W.you = mk(YOU, '#f2c79a'); W.pal = mk(PAL, '#f6d26a'); W.gf = mk(GF, '#f6cfae'); W.nb = mk(NB, '#e8b98e');
  U.skinGlow = 0.1;
  for (const ch of [W.you, W.pal, W.gf, W.nb]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.nbMats = []; { const seen = new Set(); W.nb.root.traverse((o) => { if (o.isMesh && o.material && o.material.color && !seen.has(o.material)) { seen.add(o.material); W.nbMats.push([o.material, o.material.color.clone()]); } }); }
  { const c = W.pal; rs(c); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); });
    const top = c.head.worldToLocal(v3((hb.min.x + hb.max.x) / 2, hb.max.y - 0.25, (hb.min.z + hb.max.z) / 2)); W.palHat.position.copy(top); W.palHat.scale.setScalar(hb.getSize(v3()).x * 0.56); c.head.add(W.palHat); }
  W.helmets = [];
  for (const c of [W.you, W.gf, W.nb]) { rs(c); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); }); const sz = hb.getSize(v3());
    const o = await loadModel('sf_astro_helmet'); const hm = fitS(o, { size: Math.max(sz.x, sz.z) * 1.55, axis: 'x' }); const cen = c.head.worldToLocal(hb.getCenter(v3())); hm.position.copy(cen).add(v3(0, -sz.y * 0.62, 0)); c.head.add(hm); hm.visible = false; W.helmets.push(hm); }
  // effects
  W.spl = X.splinters(scene, 900); W.smoke = smoke(scene, 220); W.fire = fireball(scene);
  { const tex = K.createVfxTextureAtlas(false); W.ring = new THREE.Mesh(K.createPolarRingGeometry(0.85, 1.0, 96, 4, 0.05), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#5a2a10', colorMid: '#ff8a2a', colorInner: '#ffd27a', colorHot: '#fff6e0', additive: true })); W.ring.frustumCulled = false; scene.add(W.ring); }
  W.afx = installActionFX(ctx);
  const noFogSprites = () => scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  noFogSprites();
  W.fog = heightFog(scene, { colour: '#d9e6ef', density: 0.0035, top: 30, falloff: 0.02, far: 5000 });
  W.ft = 0; W.realFt = 0; W.camPos = v3();
  W.shots = shots();
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.45, minEx: 0.8, maxEx: 1.35, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro && ctx.pro.accumulate) {   // the fast moments: a short shutter (no see-through doubles)
    const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    ctx.pro.accumulate = (r, t) => { ctx.pro.shutter = (t > T.burst - 0.1 && t < T.burst + 0.6) || (t > T.boom - 0.1 && t < T.boom + 0.6) || (t > T.lift - 0.1 && t < T.lift + 0.6) || (t > T.neigh[0] && t < T.neigh[0] + 0.5) ? sh0 * 0.3 : sh0; return acc0(r, t); };
  }
  W.cm = installColorMono(ctx);
  for (const o of [...W.deck.braces, W.sap, W.fire, W.spl.im]) W.cm.keep(o);
  noFogSprites(); W.fog.hookAll();
  window.__ep805 = { W, THREE, ctx, T };
  console.warn('ep805 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ house: [W.houseBox.min.toArray().map((x) => +x.toFixed(1)), W.houseBox.max.toArray().map((x) => +x.toFixed(1))], truck: W.truckBox, rotors: W.rotors.length }));
  return expose(ctx, (t) => renderAt(t), 25.5, T);
}
