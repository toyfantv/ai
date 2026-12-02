// ep812 ORIG-003 "Your Planet Is Losing Air" (video-farm stories/scripts/ORIG-003_your_planet_is_losing_air.md), ~58 s, 9:16.
// Your planet is deflating: the horizon sags, a wrinkle rolls across the fields, a tree tips. You unroll a blueprint; Bolt (a
// knee-high robot) offers his patch kit; you flick it away. Day one the pad pours, day two the tower climbs (a tower crane), a
// night weld in a waterfall of sparks, the first stage craned in while the ground ripples, nine engine bells from a scissor
// lift, stage two, the capsule (one seat, then a tiny second for Bolt), fuel lines frost as the sky sinks to a dome. Three, two,
// one (a mono freeze, only the ignition in colour), ignition (impact frame, flame, a sideways plume, a shockwave ring, heat
// haze), liftoff through the cloud ceiling. From orbit the planet is grey and wrinkled; only the valve at the North Pole is in
// colour, air jetting out. Told you, patch kit. You flip, dive and plug the valve with the rocket (impact frame); full throttle
// pumps the world round again, colour bursting from the pole; the rocket stands in the pole like a valve stem and Bolt pats his
// patch on the ice beside it.
// Models: Sketchfab CC BY "SATURN V & LAUNCH COMPLEX" (adastra) split by engine/rocket812.js into pad, tower and three stages;
// Polyfork CC BY (tower crane, scissor lift, floodlight masts, workbench, crates, trees). The rest is code (engine/rocket812.js).
// Timings come from build/ep812/timeline.json (tools/ep812/narr.py): each line's scene name is the line order in SC below.
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadModel, fitModel, grassField } from '../engine/unh770.js';
import { lightShaft } from '../engine/shred797.js';
import { cloudDeck, stars, hardHat, splinters, crate as woodCrate } from '../engine/tree805.js';
import * as X from '../engine/rocket812.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93, S = 3.4, R = X.R;
const YOU = 'farm_bacon_hair';
const SC = ['hook', 'curve', 'yard', 'patch', 'flick', 'timelapse', 'weld', 'stage1', 'engines', 'stack', 'andme', 'seats', 'fuel', 'cd3', 'cd2', 'cd1', 'liftoff', 'orbit', 'toldyou', 'dive', 'inflate', 'end'];
const T = {};

// ---- places ----
const HK = v3(380, 0, 980);          // the hook: you on the field, looking -z
const YD = v3(470, 0, 640);          // the workshop yard
const CAB = v3(9000, 0, 9000);       // the capsule's cabin (an interior set)
const PC = v3(0, 120000, 0);         // the planet's centre (orbit)
const RP = 6000;                      // its radius
const NP = PC.clone().add(v3(0, RP, 0));   // the North Pole
const VS = 22;                        // the valve's scale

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
const inS = (n, t) => t >= T[n][0] && t < T[n][1];
const uS = (n, t) => clamp((t - T[n][0]) / (T[n][1] - T[n][0]));

// ---- the build over time ----
// the crane: hook at C + REACH (cos th, sin th); the axis at thA, the ground spot at thG
function hookXZ(th) { return v3(W.CR.x + Math.cos(th) * W.REACH, 0, W.CR.z + Math.sin(th) * W.REACH); }
// stage offsets (from their seated place): returns { off: Vector3, hook: world point or null }
function stageState(i, t) {
  const A = W.ax, top = [W.cut[0], W.cut[1], A.y1 + 8][i];   // a stage's top (its lifting point), local = world (complex at origin)
  const seat = v3(A.x, 0, A.z);
  const swing = (th, y) => { const h = hookXZ(th); return v3(h.x - seat.x, y, h.z - seat.z); };
  if (i === 0) {
    if (t < T.stage1[0]) return { off: swing(W.thG, -(A.y0) + 1), hook: null, hide: true };
    const a = T.stage1[0], b = T.stage1[1];
    const rise = smooth(a, a + 1.4, t), sl = easeInOut(clamp((t - a - 1.2) / (b - a - 1.0)));
    const yLift = lerp(-(A.y0) + 1, 70, rise);
    if (t < T.engines[0]) return { off: swing(lerp(W.thG, W.thA, sl), yLift), hook: true };
    if (t < T.stack[0]) return { off: v3(0, lerp(70, 26, smooth(T.engines[0], T.engines[0] + 0.5, t)), 0), hook: true };
    return { off: v3(0, lerp(26, 0, easeIn(clamp((t - T.stack[0]) / 0.45))), 0), hook: t < T.stack[0] + 0.5 };
  }
  const t0 = i === 1 ? T.stack[0] + 0.3 : T.stack[0] + 1.15, t1 = t0 + 0.85;
  if (t < t0 - 0.35) return { off: v3(0, 0, 0), hide: true };
  return { off: v3(0, lerp(110, 0, easeInOut(clamp((t - t0) / (t1 - t0)))), 0), hook: t < t1 + 0.15 };
}
// liftoff: the rocket's rise (studs) at t
function riseAt(t) { const a = t - W.tLift; return a <= 0 ? 0 : 6 * a * a + 4 * a * a * a; }

// the ground's height: a travelling wrinkle and a sag (the hook), a dent and a lake (curve), ripples at the site (stage1),
// a bowl that closes the horizon (fuel / countdown)
function groundAt(t) {
  const ft = W.ft;
  if (ft < T.curve[1] + 0.05) {
    const u = clamp((t - 0) / (T.curve[0] + 0.4)), zf = lerp(-2600, HK.z - 120, easeOut(u)), sag = lerp(0.0, 1.0, smooth(0, T.curve[1], t));
    const dent = smooth(T.curve[0] - 0.2, T.curve[1], t);
    return (x, z) => {
      const dx = x - HK.x, dz = z - HK.z, r2 = dx * dx + dz * dz;
      let y = -sag * r2 / 7000;                                                      // the horizon sags away
      const w = (z - zf); y += 22 * Math.exp(-(w * w) / 9000) * (0.75 + 0.25 * Math.sin(x * 0.004)) * (z < HK.z - 80 ? 1 : 0);   // the wrinkle
      y += 6 * Math.sin(x * 0.006 + z * 0.002) * Math.sin(z * 0.004) * sag;              // puckers
      const lx = x - W.LAKE.x, lz = z - W.LAKE.z; y -= dent * 160 * Math.exp(-(lx * lx + lz * lz) / 420000);   // the dent by the lake
      return r2 < 3600 ? 0 : y * smooth(3600, 14000, r2);
    };
  }
  if (inS('stage1', ft)) {
    const a = t - T.stage1[0];
    return (x, z) => { const r = Math.hypot(x - W.ax.x, z - W.ax.z); if (r < 120) return 0; return 5.5 * Math.sin(r * 0.025 - a * 5) * smooth(120, 260, r) * Math.exp(-r / 1400) - 0.0006 * (r - 120) * a; };
  }
  if (ft >= T.fuel[0] && ft < T.orbit[0]) {
    const k = smooth(T.fuel[0], T.fuel[1], t);
    return (x, z) => { const r = Math.hypot(x - W.ax.x, z - W.ax.z); return r < 700 ? 0 : k * (r - 700) * (r - 700) / 2600; };
  }
  return null;
}

// ---- you ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true; const ft = W.ft;
  let hr = null, hl = null, fc = 'neutral', look = null, lean = 0.04, mask = false, seated = 0;
  W.wrench.visible = false; W.torch.visible = false;
  if (ft < T.curve[0]) {                                      // the hook: on the field, looking at the sagging horizon
    place(c, HK.clone(), Math.PI); fc = 'shocked'; look = HK.clone().add(v3(-40, 8, -400)); lean = -0.04;
    hr = side(c, 0, 1.6, 4.0, 0.9);
  } else if (ft < T.yard[0]) { c.root.visible = false; W.hat.visible = false; return;
  } else if (ft < T.timelapse[0]) {                           // the blueprint, the tin, the point
    place(c, W.crateTop.clone().setY(0).add(v3(0, 0, 4.4)), Math.PI);
    const bp = W.crateTop.clone();
    if (ft < T.patch[0]) { const k = uS('yard', t); hr = bp.clone().add(v3(lerp(-2.4, 2.0, smooth(0, 0.6, k)), 0.15, 0.6)); hl = bp.clone().add(v3(-1.8, 0.15, 0.7 + 0.2 * Math.sin(t * 5) * (k > 0.6 ? 1 : 0))); fc = k < 0.6 ? 'focused' : 'smug'; look = bp; lean = 0.32; }
    else if (ft < T.flick[0]) { hl = bp.clone().add(v3(-1.8, 0.15, 0.7)); hr = bp.clone().add(v3(1.4, 0.15, 0.7)); fc = 'skeptic'; look = W.bolt.position.clone().add(v3(0, 2.2, 0)); lean = 0.15; }
    else { const k = smooth(T.flick[0], T.flick[0] + 0.25, t), p = smooth(T.flick[0] + 0.6, T.flick[0] + 1.0, t);
      hr = p > 0.01 ? lp3(W.tinFlickAt.clone().add(v3(0.3, 0.2, 0.3)), side(c, 0, 1.4, 8.4, 1.6), p) : W.tinFlickAt.clone().add(v3(0.5 - k * 0.8, 0.2, 0.3));
      fc = p > 0.5 ? 'grin' : 'smug'; look = p > 0.5 ? c.root.position.clone().add(v3(0, 40, -10)) : W.tinFlickAt.clone(); lean = p > 0.5 ? -0.08 : 0.12; }
  } else if (ft < T.weld[0]) { c.root.visible = false; W.hat.visible = false; return;
  } else if (ft < T.stage1[0]) {                              // the weld: on the girder, mask down, the torch at the seam
    place(c, W.weldStand.clone(), W.weldYaw); mask = true; fc = 'focused';
    const s = W.weldSeam.clone().add(v3(Math.sin(t * 1.7) * 0.6, 0, 0)); W.torch.visible = true;
    hr = s.clone().add(v3(0.5, 0.3, 1.2)); hl = s.clone().add(v3(-0.7, -0.2, 1.4)); look = s; lean = 0.25;
  } else if (ft < T.engines[0]) {                              // stage 1: waving the crane on
    place(c, W.waveAt.clone(), yawTo(W.waveAt, v3(W.ax.x, 0, W.ax.z))); fc = 'focused';
    const k = Math.sin(t * 9); hr = side(c, 0, 1.6 + 0.5 * k, 6.4, 0.6); look = v3(W.ax.x, 160, W.ax.z);
  } else if (ft < T.stack[0]) {                                // engines: on the scissor lift, the impact wrench up at a bell
    const lp = W.liftTop.clone(); place(c, lp, yawTo(lp, v3(W.ax.x, lp.y, W.ax.z)));
    const i = W.engI(t), b = W.bellAt(i).add(v3(0, -0.4, 0)); W.wrench.visible = true;
    hr = b.clone().add(v3(0.2, -1.6, 0)); hl = b.clone().add(v3(-0.9, -2.4, 0.4)); fc = 'focused'; look = b; lean = -0.12;
  } else if (ft < T.andme[0]) {                                // stacking: on the pad deck, looking up
    place(c, W.deckStand.clone(), yawTo(W.deckStand, v3(W.ax.x, 0, W.ax.z)) + 0.4); fc = 'happy'; look = v3(W.ax.x, 260, W.ax.z); lean = -0.12;
  } else if (ft < T.fuel[0]) {                                 // the cabin: your seat, then the tiny seat bolted in
    const cs = W.cabSeat[0]; place(c, cs.clone().add(v3(1.6, 0, 2.6)), Math.PI * 1.15);
    if (ft < T.seats[0]) { fc = 'surprised'; look = W.bolt.position.clone().add(v3(0, 2.4, 0)); }
    else { W.wrench.visible = true; const s = W.cabSeat[1].clone().add(v3(0, 1.1, 0.4)); place(c, W.cabSeat[1].clone().add(v3(1.7, 0, 2.2)), yawTo(W.cabSeat[1].clone().add(v3(1.7, 0, 2.2)), W.cabSeat[1]));
      hr = s.clone().add(v3(0.4, 0.2, 0.3)); hl = s.clone().add(v3(-0.2, 0.0, 0.5)); fc = 'smug'; look = s; lean = 0.45; c.knee?.forEach((n) => { n.rotation.x = 0.9; }); c.legs.forEach((l) => { l.rotation.x = -0.5; }); c.hips.position.y = (c.hipY ?? 2) - 0.7; }
  } else if (ft >= T.cd3[0] && ft < T.cd2[0] || ft >= T.toldyou[0] && ft < T.dive[0] || ft >= T.liftoff[0] && ft < T.orbit[0]) {   // strapped in
    const cs = W.cabSeat[0]; place(c, cs.clone().add(v3(0, 1.75, 0.15)), 0); seated = 1;
    fc = ft >= T.toldyou[0] ? 'skeptic' : ft >= T.liftoff[0] ? 'scream' : 'focused';
    look = ft >= T.toldyou[0] ? W.bolt.position.clone().add(v3(0, 2, 0)) : W.cabPanel.clone();
    hr = cs.clone().add(v3(-0.7, 3.2, 1.1)); hl = cs.clone().add(v3(0.7, 3.2, 1.1));
  } else if (ft >= T.end[0]) {                                 // the pole: on the ice by the stem, hard hat tipped back
    const p = W.youEnd; place(c, p, yawTo(p, W.camPos) * 0.6 + yawTo(p, NP) * 0.4); fc = 'grin'; look = ft < T.end[0] + 1.6 ? W.stemTop.clone() : W.camPos.clone();
    hr = side(c, 0, 1.3, 6.2, 0.5); lean = -0.05; W.hat.rotation.x = -0.35;
  } else { c.root.visible = false; W.hat.visible = false; return; }
  if (seated) { sitPose(c, 1, 1); c.torso.rotation.x = -0.08; }
  else c.torso.rotation.x = lean;
  for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.2, { noBlink: fc === 'scream' });
  W.hat.visible = !mask; W.mask.visible = mask; if (ft < T.end[0]) W.hat.rotation.x = 0;
  c.root.updateMatrixWorld(true);
  if (W.wrench.visible) { const h = handOf(c, 0); W.wrench.position.copy(h); W.wrench.quaternion.copy(c.root.quaternion); W.wrench.rotateX(-1.2); }
  if (W.torch.visible) { const h = handOf(c, 0); W.torch.position.copy(h); W.torch.lookAt(W.weldSeam); }
}

// ---- Bolt ----
function poseBolt(t) {
  const b = W.bolt, P_ = b.parts, ft = W.ft; b.visible = true; b.setFace('eyes'); P_.tin.visible = true; W.tinLoose.visible = false;
  P_.arms.forEach((a) => a.rotation.set(0, 0, 0)); P_.torso.rotation.set(0, 0, 0); P_.head.rotation.set(0, 0, 0); b.rotation.set(0, 0, 0);
  const blink = (Math.floor(t * 0.7 + 0.3) !== Math.floor(t * 0.7 + 0.3 - 0.09));
  if (ft >= T.yard[0] && ft < T.timelapse[0]) {
    const roll = smooth(T.yard[0] + 1.6, T.patch[0], t), p0 = W.crateTop.clone().setY(0).add(v3(14, 0, 3.5)), p1 = W.crateTop.clone().setY(0).add(v3(3.6, 0, 3.4));
    b.position.copy(lp3(p0, p1, easeOut(roll))); b.rotation.y = -0.75; P_.wheel.rotation.x = -roll * 14;
    if (ft >= T.patch[0]) {                                   // the tin held up; then flicked off
      b.setFace(ft < T.flick[0] ? 'hope' : 'eyes'); P_.tin.visible = false;
      P_.arms[0].rotation.x = -2.3; P_.arms[1].rotation.x = -2.3; P_.arms[0].rotation.z = 0.35; P_.arms[1].rotation.z = -0.35;
      b.updateMatrixWorld(true); const hp = P_.arms[0].localToWorld(v3(0, -0.6, 0)).lerp(P_.arms[1].localToWorld(v3(0, -0.6, 0)), 0.5);
      W.tinLoose.visible = true;
      const tf = T.flick[0] + 0.2;
      if (ft < tf) { W.tinLoose.position.copy(hp).add(v3(0, 0.15, 0)); W.tinLoose.rotation.set(0, b.rotation.y, 0); W.tinFlickAt = W.tinLoose.position.clone(); }
      else { const a = t - tf, p = W.tinFlickAt.clone().add(v3(-7 * a, 6 * a - 16 * a * a, 3 * a)); if (p.y < 0.13) p.y = 0.13; W.tinLoose.position.copy(p); W.tinLoose.rotation.set(a * 19, a * 7, a * 11); P_.arms[0].rotation.x = P_.arms[1].rotation.x = lerp(-2.3, -0.3, smooth(tf, tf + 0.3, t)); P_.head.rotation.x = -0.25; b.setFace(a > 0.4 ? 'blink' : 'hope'); }
    } else { P_.head.rotation.y = 0.2 * Math.sin(t * 2); if (blink) b.setFace('blink'); }
  } else if (ft >= T.andme[0] && ft < T.fuel[0]) {             // the cabin: by the hatch, then hearts
    b.position.copy(W.cabSeat[1].clone().add(v3(-0.6, 0, 2.4))); if (ft >= T.seats[0]) b.position.copy(W.cabSeat[1].clone().add(v3(-1.8, 0, 3.4))); b.rotation.y = ft < T.seats[0] ? 0.95 : 0.6;
    P_.head.rotation.y = ft < T.seats[0] ? Math.sin((t - T.andme[0]) * 4) * 0.45 : 0;
    b.setFace(ft < T.seats[0] ? 'hope' : 'hearts'); if (ft >= T.seats[0]) { P_.arms[0].rotation.x = P_.arms[1].rotation.x = -2.6; b.position.y += Math.abs(Math.sin(t * 9)) * 0.25; }
  } else if (ft >= T.cd3[0] && ft < T.cd2[0] || ft >= T.liftoff[0] && ft < T.orbit[0] || ft >= T.toldyou[0] && ft < T.dive[0]) {   // strapped into the tiny seat
    b.position.copy(W.cabSeat[1].clone().add(v3(0, 0.95, 0.1))); b.rotation.y = 0; P_.wheel.visible = true;
    if (ft >= T.toldyou[0]) {                                  // the tin up at the window
      b.setFace('smug'); P_.tin.visible = false; W.tinLoose.visible = true;
      b.rotation.y = yawTo(b.position, W.cabWin) * 0.55; P_.arms[0].rotation.x = -2.0; P_.arms[0].rotation.z = 0.5;
      b.updateMatrixWorld(true); W.tinLoose.position.copy(P_.arms[0].localToWorld(v3(0, -0.75, 0.15))); W.tinLoose.lookAt(W.cabWin);
    } else b.setFace(ft >= T.liftoff[0] ? 'blink' : 'eyes');
  } else if (ft >= T.end[0]) {                                 // the pole: rolls to the stem and pats the patch on the ice
    const a = T.end[0], e = T.end[1];
    const p0 = W.boltEnd0, p1 = W.boltEnd1, k = easeInOut(smooth(a + 0.2, e - 1.4, t));
    b.position.copy(lp3(p0, p1, k)); b.rotation.y = yawTo(p0, p1); P_.wheel.rotation.x = -k * 30;
    const pat = smooth(e - 1.3, e - 0.85, t);
    P_.torso.rotation.x = 0.55 * pat; P_.arms[0].rotation.x = P_.arms[1].rotation.x = lerp(0, -0.9, pat) + (t > e - 0.85 ? -0.25 * Math.max(0, Math.sin((t - e + 0.85) * 14)) : 0);
    P_.tin.visible = true; b.setFace(pat > 0.5 ? 'hearts' : 'eyes');
    W.patch.visible = t >= e - 0.9; W.patch.position.copy(W.patchAt);
  } else { b.visible = false; }
  if (ft < T.end[0]) W.patch.visible = false;
}

// ---- props over time ----
function propsAt(t) {
  const ft = W.ft, A = W.ax;
  // the ground
  const f = groundAt(t); if (f !== W.gLast || f) { W.ground.deform(f || (() => 0)); W.gLast = f; }
  for (const tr of W.trees) tr.position.y = f ? f(tr.position.x, tr.position.z) : 0;
  // the hook's tipping tree, the curve's lake
  { const k = smooth(T.hook[0] + 0.9, T.curve[0] + 0.2, t); W.tipTree.rotation.set(0, 0, -1.25 * easeIn(k)); }
  W.lake.visible = ft < T.yard[0];
  { const k = smooth(T.curve[0] - 0.2, T.curve[1], t); W.lake.position.copy(W.LAKE).setY(-k * 150 + 2); W.lake.rotation.set(-Math.PI / 2 + 0.05 * Math.sin(t * 3.1) * k, 0, 0.06 * Math.sin(t * 2.3) * k); }
  // the yard
  W.yard.visible = ft >= T.yard[0] && ft < T.timelapse[0];
  W.bp.unroll(easeOut(smooth(T.yard[0] + 0.1, T.yard[0] + 1.0, t)));
  // the site: the pad pours, the tower climbs, the crane
  const tl = T.timelapse, padK = smooth(tl[0] + 0.1, tl[0] + 1.3, t), towK = smooth(tl[0] + 1.6, tl[1] - 0.1, t);
  const site = ft >= T.timelapse[0] && ft < T.orbit[0];
  W.complex.visible = site;
  W.sp.pad.scale.y = Math.max(0.02, easeOut(padK)); W.sp.pad.visible = padK > 0.001;
  W.sp.tower.visible = towK > 0.001; W.towerBands.forEach((b, i) => { b.visible = (i + 0.5) / W.towerBands.length < towK; });
  W.crane.visible = site && towK > 0.05 && ft < T.fuel[0];
  W.craneMast.forEach((m, i) => { m.visible = (i + 0.4) / W.craneMast.length < towK * 1.05; });
  W.craneTop.visible = towK > 0.92;
  // stages
  let hook = null;
  for (let i = 0; i < 3; i++) {
    const s = stageState(i, t), g = W.stageG[i];
    g.visible = site && !s.hide && riseAt(t) < 4000;
    g.position.copy(s.off).add(v3(0, riseAt(t), 0));
    if (s.hook && ft < T.fuel[0]) hook = g.position.clone().add(v3(A.x, [W.cut[0], W.cut[1], A.y1 + 6][i], A.z));
  }
  W.eng.position.copy(W.stageG[0].position).add(v3(A.x, A.y0 + 2, A.z));
  W.eng.visible = W.stageG[0].visible && ft >= T.engines[0];
  W.eng.bells.forEach((b, i) => { const a = W.engT(i); const k = easeOut(smooth(a - 0.35, a, t)); b.visible = t >= a - 0.35 || ft >= T.stack[0]; b.position.y = -lerp(14, 0, ft >= T.stack[0] ? 1 : k); b.rotation.y = (1 - k) * 3; });
  // the crane slews to the hook
  if (W.crane.visible) {
    const th = hook ? Math.atan2(hook.z - W.CR.z, hook.x - W.CR.x) : W.thA + 0.3;
    W.craneTop.rotation.y = -th + Math.PI;
    const tr = hook ? v3(W.CR.x + Math.cos(th) * W.REACH, W.jibY, W.CR.z + Math.sin(th) * W.REACH) : null;
    W.rope.visible = !!hook; W.hookBlock.visible = !!hook;
    if (hook) { const len = tr.y - hook.y - 4; W.rope.position.copy(tr).add(v3(0, -len / 2, 0)); W.rope.scale.set(1, Math.max(1, len), 1); W.hookBlock.position.copy(hook).add(v3(0, 4, 0)); }
  } else { W.rope.visible = W.hookBlock.visible = false; }
  // the weld: the girder, the bead glowing
  W.girder.visible = ft >= T.weld[0] && ft < T.stage1[0];
  W.bead.visible = W.girder.visible; W.bead.material.emissiveIntensity = 3 + 1.5 * Math.sin(t * 40) ** 2;
  W.weldLight.visible = W.girder.visible; W.weldLight.intensity = 260 * (0.7 + 0.3 * Math.sin(t * 53) * Math.sin(t * 31));
  // the scissor lift
  W.lift.visible = ft >= T.engines[0] - 0.2 && ft < T.stack[0] + 0.3;
  // fuel lines: on from the fuel beat, frost creeping
  const fk = smooth(T.fuel[0] + 0.2, T.fuel[1] - 0.4, t);
  W.fuel.forEach((l) => { l.visible = site && ft >= T.fuel[0] - 0.2 && riseAt(t) < 1; l.frost(fk); });
  // the cabin
  W.cab.visible = (ft >= T.andme[0] && ft < T.fuel[0]) || inS('cd3', ft) || (ft >= T.liftoff[0] && ft < T.orbit[0]) || inS('toldyou', ft);
  W.tinySeat.visible = ft >= T.seats[0] + 0.25;
  { const k = smooth(T.seats[0], T.seats[0] + 0.35, t); W.tinySeat.position.copy(W.cabSeat[1]).add(v3(0, lerp(2.5, 0, k), 0)); }
  W.cab.win.material.color.set(ft >= T.orbit[0] ? '#0b1426' : ft >= T.liftoff[0] ? '#ffd29a' : '#9fd4ff');
  // flames
  const ign = W.tIgn, on = ft >= ign - 0.02 && ft < T.orbit[0];
  W.flames.visible = on && !inS('cd1', ft) || (inS('cd1', ft) && t > T.cd1[0] + 0.15);
  W.flames.position.copy(W.eng.position);
  { const a = t - ign; const flick = inS('cd1', ft) ? 0.35 : clamp(a / 0.25) * (1 + 0.1 * Math.sin(t * 40));
    W.flameM.uniforms.uI.value = flick; W.flameM.uniforms.uTime.value = t; W.plumeM.uniforms.uI.value = inS('cd1', ft) ? 0 : clamp((a - 0.1) / 0.4); W.plumeM.uniforms.uTime.value = t;
    W.flames.scale.set(1, inS('cd1', ft) ? 0.25 : lerp(0.6, 1.2, clamp(a / 0.6)) + 0.6 * clamp((riseAt(t) - 60) / 300), 1); W.eng.inner.emissiveIntensity = on || inS('cd1', ft) ? 2.5 : 0; }
  // the clouds: the sky's ceiling sinks over the fuelling, the rocket punches through
  const cy = lerp(1900, 900, smooth(T.fuel[0], T.fuel[1], t));
  W.ceiling.position.set(A.x, cy, A.z); W.ceiling.visible = ft >= T.fuel[0] && ft < T.orbit[0];
  W.cloudsHi.visible = ft < T.fuel[0];
  // orbit: the planet, the valve, the orbiter
  const orb = ft >= T.orbit[0];
  W.space.visible = orb; W.pole.visible = orb;
  const inf = smooth(T.inflate[0] + 0.1, T.inflate[1] + 0.2, t);
  const sag = orb ? 1 - inf : 1;
  if (orb && Math.abs(sag - (W.sagLast ?? -1)) > 0.004) { W.planet.setSag(sag); W.sagLast = sag; }
  W.valve.cap.visible = false;
  // the orbiter: drifting, then the flip and the dive into the stem's mouth
  const orbit0 = W.ORB, mouth = W.mouth.clone();
  const fl = smooth(W.tFlip, W.tFlip + 0.75, t), dv = easeIn(clamp((t - W.tFlip - 0.55) / (W.tPlug - W.tFlip - 0.55)));
  const pos = ft < W.tPlug ? lp3(orbit0.clone().add(v3(-(t - T.orbit[0]) * 6, 0, 0)), mouth.clone().add(v3(0, -W.plugDepth, 0)), dv) : mouth.clone().add(v3(0, -W.plugDepth, 0));
  W.orbiter.visible = orb; W.orbiter.position.copy(pos);
  W.orbiter.rotation.set(lerp(-0.35, Math.PI, ft >= W.tPlug ? 1 : fl), 0.3 * (1 - fl), 0);
  if (ft < W.tFlip) W.orbiter.rotation.set(-0.35 + 0.05 * Math.sin(t * 0.7), 0.3, 0.08 * Math.sin(t * 0.5));
  // its engines: relit for the dive, full throttle pumping after the plug
  W.oFlames.visible = orb && (ft >= W.tFlip + 0.3 && ft < W.tFlip + 1.5 || ft >= W.tPlug + 0.2);
  W.oFlameM.uniforms.uI.value = ft >= W.tPlug ? 1.2 * smooth(W.tPlug + 0.2, W.tPlug + 0.6, t) : 0.8; W.oFlameM.uniforms.uTime.value = t;
  // re-entry fire round the nose
  W.reentry.visible = orb && t > W.tFlip + 0.9 && t < W.tPlug; W.reentryM.uniforms.uI.value = smooth(W.tFlip + 0.9, W.tPlug - 0.2, t) * 1.3; W.reentryM.uniforms.uTime.value = t;
  W.reentry.position.copy(pos); W.reentry.quaternion.setFromUnitVectors(v3(0, 1, 0), pos.clone().sub(mouth).normalize());
  // the end: you and Bolt at the pole
  W.ice.visible = orb;
}

// ---- particles: sparks, vapour, the plume, the air jet ----
function particles(t) {
  const ft = W.ft, sl = [], dl = [], A = W.ax;
  // welding sparks: a slow waterfall off the seam (stepped at 60 fps)
  if (W.girder.visible) { const rate = 160;
    for (let k = Math.ceil((t - 1.6) * rate); k <= Math.floor(t * rate); k++) { const a = R(k) * 6.283, sp = 3 + R(k + 1) * 9;
      sl.push({ t0: k / rate, pos: W.weldSeam, vel: v3(Math.cos(a) * sp * 0.6 + 2, R(k + 2) * 7, Math.sin(a) * sp * 0.6 + 3), dur: 1.6, size: 0.12 + R(k + 3) * 0.1, len: 3 + R(k + 4) * 4, color: k % 3 ? '#fff1a8' : '#ffb54a', g: 22, spin: 0 }); } }
  // impact wrench sparks at the bell
  if (ft >= T.engines[0] && ft < T.stack[0] && W.wrench.visible) { const b = W.bellAt(W.engI(t)); for (let j = 0; j < 6; j++) { const s = Math.floor(t * 30) * 5 + j; sl.push({ t0: Math.floor(t * 30) / 30, pos: b, vel: v3((R(s) - 0.5) * 6, R(s + 1) * 4, (R(s + 2) - 0.5) * 6), dur: 0.3, size: 0.1, len: 1.5, color: '#ffd27a', g: 20, spin: 0 }); } }
  // vapour off the fuelled rocket (frozen on the mono freeze)
  if (ft >= T.fuel[0] && ft < T.liftoff[0] + 0.5) { const rate = 26;
    for (let k = Math.ceil((t - 3) * rate); k <= Math.floor(t * rate); k++) { const h = W.cut[0] - 60 + R(k) * 130, a = R(k + 1) * 6.283;
      dl.push({ t0: k / rate, pos: v3(A.x + Math.cos(a) * 24, h, A.z + Math.sin(a) * 24), vel: v3(Math.cos(a) * 10, -6, Math.sin(a) * 10), size: 16, grow: 2.2, dur: 3, color: '#f4f8ff', alpha: 0.55 * smooth(T.fuel[0], T.fuel[0] + 1, k / rate), rise: -3 }); } }
  // the ignition plume: billowing sideways out of the trench, then up round the rising rocket
  if (ft >= W.tIgn && ft < T.orbit[0]) { const rate = 40;
    for (let k = Math.ceil(Math.max(W.tIgn, t - 4.5) * rate); k <= Math.floor(t * rate); k++) { const s = R(k) < 0.5 ? -1 : 1, sp = 60 + R(k + 1) * 80, a0 = k / rate;
      dl.push({ t0: a0, pos: v3(A.x + s * 30, A.y0 - 20 + R(k + 2) * 10, A.z + (R(k + 3) - 0.5) * 40), vel: v3(s * sp, 18 + R(k + 4) * 30, (R(k + 5) - 0.5) * 50), size: 80 + R(k + 6) * 50, grow: 3.0, dur: 4.5, color: R(k + 7) < 0.3 ? '#d9d2c8' : '#f2eee8', alpha: 0.85, rise: 6 });
      if (riseAt(a0) > 20) dl.push({ t0: a0, pos: v3(A.x, A.y0 + riseAt(a0) - 30, A.z), vel: v3((R(k + 8) - 0.5) * 40, -20, (R(k + 9) - 0.5) * 40), size: 60, grow: 2.6, dur: 4, color: '#f6f2ec', alpha: 0.75, rise: 2 }); } }
  // the air jet out of the valve (stops at the plug)
  if (ft >= T.orbit[0] && ft < W.tPlug) { const rate = 60;
    for (let k = Math.ceil((t - 1.6) * rate); k <= Math.floor(t * rate); k++) dl.push({ t0: k / rate, pos: W.mouth, vel: v3((R(k) - 0.5) * 60, 420 + R(k + 1) * 160, (R(k + 2) - 0.5) * 60), size: 34, grow: 3.0, dur: 1.6, color: '#ffffff', alpha: 0.7, rise: 0 }); }
  // the plug: a ring of ice and debris
  if (ft >= W.tPlug && ft < W.tPlug + 2.5) for (let j = 0; j < 80; j++) { const a = j / 80 * 6.283; sl.push({ t0: W.tPlug, pos: W.mouth.clone().add(v3(Math.cos(a) * 20, 0, Math.sin(a) * 20)), vel: v3(Math.cos(a) * (40 + R(j) * 60), 30 + R(j + 1) * 60, Math.sin(a) * (40 + R(j) * 60)), dur: 2.4, size: 2 + R(j + 2) * 3, len: 1, color: j % 2 ? '#e8f4ff' : '#7a6f66', g: 60, spin: 5 }); }
  W.spl.set(t, sl); W.smoke.set(t, dl);
}

// ---- shots (9:16) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const A = W.ax, AX = v3(A.x, 0, A.z);
  add('hook', 0, (u) => ({ pos: HK.clone().add(v3(2.5, 4.4, 12 - u * 2)), look: HK.clone().add(v3(-14, 8, -60)), fov: 64 }));
  add('curve', T.curve[0], (u) => ({ pos: HK.clone().add(v3(60, 230 - u * 30, 220)), look: W.LAKE.clone().add(v3(0, -50, 0)), fov: 60 }));
  add('yard', T.yard[0], (u) => ({ pos: W.crateTop.clone().add(v3(9.5 - u * 1.5, 4.2, 9.5)), look: W.crateTop.clone().add(v3(0.5, 1.2, 0.8)), fov: 56 }));
  add('patch', T.patch[0], (u) => ({ pos: W.crateTop.clone().setY(0).add(v3(10 - u, 4.5, 14 - u)), look: W.crateTop.clone().setY(0).add(v3(2, 2.8, 3.5)), fov: 56 }));
  add('flick', T.flick[0], (u) => ({ pos: W.crateTop.clone().setY(0).add(v3(8 + u * 2, 3.6, 14 + u * 3)), look: W.crateTop.clone().setY(0).add(v3(1.5, 3.4 + u * 4, 3.5)), fov: 60 }));
  add('timelapse', T.timelapse[0], (u) => ({ pos: AX.clone().add(v3(300 - u * 30, 110 + u * 40, 430 - u * 30)), look: AX.clone().add(v3(-20, 160 + u * 30, 0)), fov: 56 }));
  add('weld', T.weld[0], (u) => ({ pos: W.weldSeam.clone().add(v3(-9 + u, 2.2, -0.6)), look: W.weldSeam.clone().add(v3(0.4, -1.2, 1.6)), fov: 56 }));
  add('stage1', T.stage1[0], (u) => ({ pos: AX.clone().add(v3(220, 50 + u * 100, 300)), look: AX.clone().add(v3(30, 110 + u * 80, 0)), fov: 60 }));
  add('engines', T.engines[0], (u) => ({ pos: AX.clone().add(v3(28 - u * 4, A.y0 + 6, 46 - u * 6)), look: AX.clone().add(v3(0, A.y0 + 26, 0)), fov: 58 }));
  add('stack', T.stack[0], (u) => ({ pos: AX.clone().add(v3(300, 140 + u * 40, 430)), look: AX.clone().add(v3(-10, 200 + u * 20, 0)), fov: 56 }));
  add('andme', T.andme[0], (u) => ({ pos: CAB.clone().add(v3(0.1, 4.6, 17 - u)), look: CAB.clone().add(v3(0.1, 2.8, 3)), fov: 54 }));
  add('seats', T.seats[0], (u) => ({ pos: CAB.clone().add(v3(-1.4, 4.4, 13 - u)), look: CAB.clone().add(v3(-1.6, 2.2, 2)), fov: 54 }));
  add('fuel', T.fuel[0], (u) => ({ pos: AX.clone().add(v3(120 + u * 500, 130 + u * 160, 170 + u * 700)), look: AX.clone().add(v3(0, 180 + u * 60, 0)), fov: 54 + u * 6 }));
  add('cd3', T.cd3[0], (u) => ({ pos: CAB.clone().add(v3(-0.4, 5.2, 13 - u * 1.5)), look: CAB.clone().add(v3(-0.4, 3.4, 0.8)), fov: 52 }));
  add('cd2', T.cd2[0], (u) => ({ pos: AX.clone().add(v3(380, 70, 520 - u * 20)), look: AX.clone().add(v3(0, 200, 0)), fov: 56 }));
  add('cd1', T.cd1[0], (u) => ({ pos: AX.clone().add(v3(70, A.y0 - 10, 110)), look: AX.clone().add(v3(0, A.y0 + 30, 0)), fov: 58 }));
  add('liftoff', W.tIgn - 0.01, (u, t) => { const r = riseAt(t), wp = easeInOut(smooth(W.tLift + 1.0, W.tLift + 2.1, t));
    return { pos: AX.clone().add(v3(230, 30 + wp * 220, 330)), look: AX.clone().add(v3(0, lerp(A.y0 + 110, A.y0 + r + 160, wp), 0)), fov: 62 }; });
  add('punch', T.liftoff[0] + 2.6, (u, t) => { const r = riseAt(t), yr = A.y0 + r; return { pos: AX.clone().add(v3(260, Math.min(yr - 120, W.ceiling.position.y - 60), 300)), look: AX.clone().add(v3(0, yr + 160, 0)), fov: 62 }; });
  add('orbit', T.orbit[0], (u, t) => { const o = W.orbiter.position; return { pos: o.clone().add(v3(420 - u * 40, 380, 300)), look: lp3(o.clone(), NP, 0.3 + u * 0.05), fov: 60 }; });
  add('valve', T.orbit[0] + 2.1, (u) => ({ pos: NP.clone().add(v3(900 - u * 120, 1300 - u * 100, 1500 - u * 150)), look: NP.clone().add(v3(0, 250, 0)), fov: 46 }));
  add('toldyou', T.toldyou[0], (u) => ({ pos: CAB.clone().add(v3(-1.8, 4.6, 9 - u * 0.6)), look: CAB.clone().add(v3(-1.4, 3.4, 0.5)), fov: 56 }));
  add('dive', T.dive[0], (u, t) => { const o = W.orbiter.position; return { pos: o.clone().add(v3(380, 260, 520)), look: lp3(o.clone(), W.mouth, smooth(W.tFlip + 0.6, W.tPlug, t) * 0.6), fov: 56 }; });
  add('plug', W.tPlug - 0.55, (u) => ({ pos: W.mouth.clone().add(v3(420 + u * 200, 120 + u * 120, 560 + u * 200)), look: W.mouth.clone().add(v3(0, 80, 0)), fov: 54 }));
  add('inflate', T.inflate[0], (u) => ({ pos: PC.clone().add(v3(9000 + u * 3000, 7000 + u * 1500, 15000 + u * 4000)), look: PC.clone().add(v3(0, 1400, 0)), fov: 44 }));
  add('end', T.end[0], (u) => ({ pos: NP.clone().add(v3(4200 - u * 600, 2600 - u * 300, 5600 - u * 800)), look: NP.clone().add(v3(0, 200, 0)), fov: 40 }));
  add('endc', T.end[0] + 1.35, (u) => ({ pos: W.youEnd.clone().add(v3(3 + u * 2, 3.8 + u, 23 + u * 3)), look: W.youEnd.clone().add(v3(-2.8, 3.6 + u * 2, 2)), fov: 58 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs mono ----
function colourAt(t) {
  const cm = W.cm, ft = W.realFt;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (inS('cd1', ft)) return cm.set({ mono: 1, contrast: 1.3, only: [W.flames, W.eng], keepSat: 1.5 });
  if (['andme', 'seats', 'cd3', 'toldyou'].includes(W.shotName)) return cm.set({ mono: 0 });
  if (ft >= T.orbit[0] && ft < W.tPlug) return cm.set({ mono: 1, contrast: 1.25, only: [W.valve, W.smoke.group || W.valve], keepSat: 1.5 });
  if (ft >= W.tPlug && ft < T.inflate[0] + 0.1) return cm.set({ mono: 1, contrast: 1.25, only: [W.valve, W.orbiter, W.oFlames], keepSat: 1.4 });
  if (inS('inflate', ft)) { const k = smooth(T.inflate[0] + 0.1, T.inflate[1] - 0.3, t);
    return cm.set({ mono: 1, contrast: 1.2, only: [W.valve, W.orbiter, W.oFlames], keepSat: 1.3, burst: { at: NP.clone(), r: 2.2 * easeOut(k), soft: 0.12, ring: 0.3, ringColour: '#bff3ff' } }); }
  return cm.set({ mono: 0 });
}

function vfx(t, cam) {
  const im = W.impact.uniforms, ft = W.realFt; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  const at = (p) => K.setImpactTargetWorldPos(W.impact, p, cam);
  const padP = v3(W.ax.x, W.ax.y0, W.ax.z);
  if (ft >= W.tIgn && ft < W.tIgn + 2 / 60) { im.uImpactMode.value = 2; im.uImpactFrame.value = 1; at(padP); }
  if (ft >= W.tPlug && ft < W.tPlug + 2 / 60) { im.uImpactMode.value = 3; im.uImpactFrame.value = 1; at(W.mouth); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); at(p); } };
  sw(W.tIgn + 0.03, 0.7, 0.035, padP); sw(W.tPlug + 0.03, 0.6, 0.04, W.mouth);
  if (im.uHeatHaze && ft >= W.tIgn && ft < T.orbit[0]) { im.uHeatHaze.value = 0.6 * smooth(W.tIgn, W.tIgn + 0.4, t); at(padP.clone().add(v3(0, riseAt(t), 0))); }
  if (im.uChroma) im.uChroma.value = 0;
  // the ground shockwave ring at ignition
  { const a = t - W.tIgn; W.ring.visible = a > 0 && a < 1.4 && W.complex.visible; if (W.ring.visible) { W.ring.position.set(W.ax.x, 2, W.ax.z); W.ring.scale.setScalar(20 + a * 520); const u = W.ring.material.uniforms; if (u.uOpacity) u.uOpacity.value = 1 - a / 1.4; if (u.uTime) u.uTime.value = t; } }
  { const a = t - W.tPlug; W.ring2.visible = a > 0 && a < 1.2 && W.space.visible; if (W.ring2.visible) { W.ring2.position.copy(NP).add(v3(0, 3, 0)); W.ring2.scale.setScalar(40 + a * 900); const u = W.ring2.material.uniforms; if (u.uOpacity) u.uOpacity.value = 1 - a / 1.2; if (u.uTime) u.uTime.value = t; } }
  const sh = W.shotName, f = (a, d, s) => (ft > a && ft < a + d ? s * (1 - (ft - a) / d) : 0);
  W.afx.set(ft, { streak: sh === 'punch' || (sh === 'dive' && ft > W.tFlip + 0.8) ? 0.6 : 0, angle: 1.57,
    focus: Math.max(f(W.tIgn, 0.55, 0.9), f(W.tPlug, 0.5, 0.9), inS('cd1', ft) ? 0.45 : 0), cx: 0.5, cy: 0.5 });
}

function envAt(t) {
  const ft = W.ft, sh = W.shotName;
  if (['andme', 'seats', 'cd3', 'toldyou'].includes(sh) || (sh === 'liftoff' && false)) return W.CABIN;
  if (sh === 'endc') return W.POLE;
  if (sh === 'curve') return { ...W.ENV, fogNear: 6000, fogFar: 40000 };
  if (ft >= T.orbit[0]) return W.SPACE;
  if (inS('weld', ft)) return W.NIGHT;
  if (inS('timelapse', ft)) { const k = uS('timelapse', t), d = Math.cos(k * Math.PI * 4) * 0.5 + 0.5; return { ...W.ENV, sunDir: v3(0.45 + 0.35 * Math.cos(k * 12.6), lerp(0.12, 0.8, d), 0.7), sunI: lerp(0.6, 3.0, d), exposure: lerp(0.8, 1.0, d) }; }
  if (ft >= T.fuel[0] && ft < T.orbit[0]) { const k = smooth(T.fuel[0], T.fuel[1], t); return { ...W.ENV, ...P({ top: '#7f8fa8', horizon: '#c9cfd6', haze: '#c3c9d0' }), fogNear: lerp(2500, 700, k), fogFar: lerp(9000, 2600, k), sunI: lerp(3.0, 2.2, k) }; }
  return W.ENV;
}

function renderAt(t) {
  const real = ctx.sub && ctx.pro ? t + ctx.pro.shutter * ctx.sub.i / ctx.sub.N : t;
  W.realFt = real;
  // the freeze on "One": the world holds (the frame time stays real for the colour, the lines and the captions)
  const fr = inS('cd1', real) ? T.cd1[0] + 0.2 : null;
  const ts = fr ?? real; W.ft = fr != null ? T.cd1[0] + 0.01 : real;
  let sh = shotAt(W.shots, t); W.shotName = sh.name; W.camPos = sh.pos.clone();
  applyEnv(ctx, envAt(ts));
  W.fog.U.hfDensity.value = W.ft >= T.orbit[0] || ['andme', 'seats', 'cd3', 'toldyou'].includes(sh.name) || sh.name === 'curve' ? 0 : W.ft >= T.fuel[0] ? 0.0008 : 0.0005;
  for (let pass = 0; pass < 2; pass++) { propsAt(ts); poseYou(ts); poseBolt(ts); W.scene.updateMatrixWorld(true); }
  sh = shotAt(W.shots, t); W.shotName = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(W.tIgn, 2.2, 1.0), sk(W.tPlug, 0.6, 1.2), ['cd3'].includes(sh.name) ? 0 : 0, sh.name === 'liftoff' && t > W.tIgn ? 0.25 : 0);
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.01 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  W.stars.position.copy(cam.position);
  vfx(ts, cam);
  particles(ts); W.scene.updateMatrixWorld(true);
  colourAt(t);
  if (ctx.pro?.gtao) ctx.pro.gtao.enabled = !(W.ft >= T.orbit[0] && !['toldyou'].includes(sh.name));   // no AO halos at planet scale
  if (!Q.get('off')) W.pl.hdr.enabled = !(W.ft >= T.orbit[0] && !['toldyou'].includes(sh.name));   // its local tone ringed the ice and the stem
  W.rays.set(t, ['timelapse', 'stage1', 'stack', 'fuel'].includes(sh.name) ? 0.14 : 0);
  const flash = (real > W.tIgn && real < W.tIgn + 0.12 ? 0.5 : 0) + (real > W.tPlug && real < W.tPlug + 0.1 ? 0.4 : 0);
  const steady = !['timelapse', 'stage1', 'stack', 'fuel'].includes(sh.name);
  const span = ['timelapse', 'stage1', 'stack', 'fuel', 'cd2', 'liftoff', 'punch'].includes(sh.name) ? 520 : sh.name === 'hook' ? 160 : ['engines', 'cd1'].includes(sh.name) ? 90 : 40;
  frame(ctx, ts, sh, { steady, shake: 0, flash, flashColor: '#fff4dc', shadowSpan: span, capT: t, captionsOff: T.end[1] + 0.1, shadows: !['orbit', 'valve', 'dive', 'plug', 'inflate', 'end'].includes(sh.name) });
  return sh.name;
}

// split a group of baked meshes into horizontal bands of triangles (by centroid height): the tower climbs band by band
function bands(group, n, y0, y1) {
  const out = [...Array(n)].map(() => new THREE.Group());
  for (const m of [...group.children]) {
    if (!m.isMesh) continue; const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, P_ = g.attributes.position, nt = P_.count / 3;
    const lists = out.map(() => []);
    for (let i = 0; i < nt; i++) { const cy = (P_.getY(3 * i) + P_.getY(3 * i + 1) + P_.getY(3 * i + 2)) / 3; lists[clamp(Math.floor((cy - y0) / (y1 - y0) * n), 0, n - 1)].push(i); }
    lists.forEach((L, b) => { if (!L.length) return; const ng = new THREE.BufferGeometry();
      for (const [k, a] of Object.entries(g.attributes)) { const sz = a.itemSize, arr = new a.array.constructor(L.length * 3 * sz);
        L.forEach((t, j) => { for (let v = 0; v < 3; v++) for (let c = 0; c < sz; c++) arr[(j * 3 + v) * sz + c] = a.array[(t * 3 + v) * sz + c]; });
        ng.setAttribute(k, new THREE.BufferAttribute(arr, sz, a.normalized)); }
      const mm = new THREE.Mesh(ng, m.material); mm.castShadow = m.castShadow; mm.receiveShadow = m.receiveShadow; mm.position.copy(m.position); mm.quaternion.copy(m.quaternion); mm.scale.copy(m.scale); out[b].add(mm); });
    group.remove(m);
  }
  out.forEach((b) => group.add(b)); return out;
}

async function pf(id) { const g = await new GLTFLoader().loadAsync(`/web/assets/polyfork/${id}.glb`); g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g.scene; }
const sized = (o, metres, axis = 'y') => { const b = new THREE.Box3().setFromObject(o), s = b.getSize(v3()); const g = new THREE.Group(); g.add(o); o.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale.setScalar(metres * S / s[axis]); return g; };

export async function setup() {
  ctx = await initStage('ep812', { look: 'pro', avatars: [YOU] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 260000; camera.near = 0.08; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  // the line times by scene name
  ctx.TL.lines.forEach((l, i) => { T[SC[i]] = [l.start, l.end]; });
  SC.forEach((n, i) => { if (T[n] && T[SC[i + 1]]) T[n][1] = T[SC[i + 1]][0]; else if (T[n]) T[n][1] = Math.max(T[n][1] + 0.6, ctx.dur - 0.3); });   // a scene lasts until the next line
  SC.forEach((n, i) => { if (!T[n]) T[n] = [i * 2.5, i * 2.5 + 2]; });
  const wordAt = (n, w) => { const c = ctx.TL.captions.find((x) => x.start >= T[n][0] - 0.01 && x.start < T[n][1] + 0.01 && x.text.toLowerCase().startsWith(w)); return c ? c.start : null; };
  W.tIgn = T.liftoff[0]; W.tLift = T.liftoff[0] + 0.7;
  W.tFlip = T.dive[0] - 0.1; W.tPlug = (wordAt('dive', 'rocket') ?? T.dive[0] + 2.2) + 0.15;
  W.engT = (i) => T.engines[0] + 0.45 + i * (T.engines[1] - T.engines[0] - 0.6) / 9;
  W.engI = (t) => clamp(Math.floor((t - T.engines[0] - 0.45) / ((T.engines[1] - T.engines[0] - 0.6) / 9)), 0, 8);
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '17px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'grin', 'scream', 'blink']);
  W.ENV = { ...DAY, ...P({ top: '#3a84e0', horizon: '#cfe6f7', haze: '#d4e6f2', sunColor: '#fff0d6', hemiSky: '#d9ecff', hemiGround: '#7f9a5a' }),
    sunDir: v3(0.55, 0.62, 0.45), sunI: 3.0, sunDisc: 0, hemiI: 0.85, amb: 0.14, envI: 0.4, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.18, contrast: 1.06,
    clarity: 0.3, bounce: 0.4, fogNear: 2500, fogFar: 11000, stars: 0, moon: 0, win: 0, lamp: 0 };
  W.NIGHT = { ...W.ENV, ...P({ top: '#05081c', horizon: '#1b2552', haze: '#141c3c', sunColor: '#9fb2ff', hemiSky: '#3a4a7a', hemiGround: '#121a2a' }), sunDir: v3(-0.4, 0.6, -0.5), sunI: 0.45, hemiI: 0.35, amb: 0.05, exposure: 1.0, fogNear: 1500, fogFar: 7000, stars: 1, moon: 1 };
  W.SPACE = { ...W.ENV, ...P({ top: '#000004', horizon: '#04060f', haze: '#02030a', sunColor: '#fff6ea', hemiSky: '#7d93c8', hemiGround: '#1f3a6a' }), sunDir: v3(0.7, 0.45, 0.5), sunI: 3.6, hemiI: 0.35, amb: 0.06, fogNear: 400000, fogFar: 900000, clarity: 0.12 };
  W.CABIN = { ...W.ENV, ...P({ top: '#2a3040', horizon: '#3a4050', haze: '#30353f', sunColor: '#fff2dc', hemiSky: '#e8eef8', hemiGround: '#5a5f68' }), sunDir: v3(0.2, 0.95, 0.1), sunI: 0.6, hemiI: 1.3, amb: 0.25, fogNear: 4000, fogFar: 9000 };
  W.POLE = { ...W.ENV, ...P({ top: '#2f78e0', horizon: '#d6ecff', haze: '#dcefff', hemiSky: '#e6f2ff', hemiGround: '#cfe0f0' }), sunDir: v3(0.5, 0.45, 0.6), sunI: 3.0, fogNear: 3000, fogFar: 30000, clarity: 0.08 };

  // ---- the ground, the hook's field, the lake ----
  W.ground = X.ground(16000, 300); scene.add(W.ground);
  W.LAKE = HK.clone().add(v3(-260, 0, -760));
  W.lake = new THREE.Mesh(new THREE.CircleGeometry(260, 48), new THREE.MeshStandardMaterial({ color: '#2f86c8', roughness: 0.08, metalness: 0.2 })); scene.add(W.lake);
  { const g = grassField({ w: 60, d: 60, n: 26000, h: 0.35, colA: '#2f5a22', colB: '#8cc25a', seed: 3 }); g.position.copy(HK).add(v3(0, 0, -25)); scene.add(g);
    const g2 = grassField({ w: 34, d: 34, n: 12000, h: 0.3, seed: 5 }); g2.position.copy(YD); scene.add(g2); }
  const trees = await Promise.all(['oak-tree-50ee7c', 'apple-tree-ef0ba0', 'mulberry-tree-032f4e', 'plum-tree-565179'].map(pf));
  W.tipTree = new THREE.Group(); { const tr = sized(trees[0].clone(true), 9); W.tipTree.add(tr); W.tipTree.position.copy(HK).add(v3(-26, 0, -70)); scene.add(W.tipTree); }
  W.trees = [W.tipTree];
  for (let i = 0; i < 46; i++) { const a = R(i) * 6.283, d = 90 + R(i + 1) * 900; const p = HK.clone().add(v3(Math.cos(a) * d - 200, 0, -Math.abs(Math.sin(a)) * d - 60));
    if (p.distanceTo(W.LAKE) < 340) continue;
    const tr = sized(trees[i % 4].clone(true), 7 + R(i + 2) * 5); tr.position.copy(p); tr.rotation.y = R(i + 3) * 6; scene.add(tr); W.trees.push(tr); }
  // ---- the yard: a crate with the blueprint, a workbench, a floodlight ----
  W.yard = new THREE.Group(); scene.add(W.yard);
  { const cr = sized(await pf('cargo-crate-696892'), 1.25); cr.scale.multiplyScalar(1.15); cr.position.copy(YD); W.yard.add(cr); cr.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(cr); W.crateTop = v3(YD.x, b.max.y + 0.02, YD.z);
    W.bp = X.blueprint(5.6, 3.6); W.bp.position.copy(W.crateTop); W.bp.scale.setScalar(0.85); W.yard.add(W.bp);
    const wb = sized(await pf('field-workbench-70f706'), 1.45); wb.position.copy(YD).add(v3(-9, 0, -4)); wb.rotation.y = 0.5; W.yard.add(wb);
    const fl = sized(await pf('floodlight-mast-45d1a3'), 4.0); fl.position.copy(YD).add(v3(-12, 0, -9)); W.yard.add(fl);
    const hd = sized(await pf('construction-hoarding-c286ac'), 2.4); for (let i = 0; i < 4; i++) { const h = hd.clone(true); h.position.copy(YD).add(v3(-30 + i * 13.5, 0, -18)); W.yard.add(h); } }
  W.tinFlickAt = W.crateTop.clone();
  // ---- the launch complex, split ----
  W.complex = new THREE.Group(); scene.add(W.complex);
  { const sat = fitModel(await loadModel('sf812_saturn'), { size: 120 }); sat.updateMatrixWorld(true);
    const sp = X.splitComplex(sat); W.sp = sp; W.ax = sp.axis; W.cut = sp.cut;
    W.complex.add(sp.pad, sp.tower);
    W.towerBands = bands(sp.tower, 14, sp.axis.y0 - 50, sp.axis.y1 + 60);
    W.stageG = sp.stages.map((s) => { const g = new THREE.Group(); g.add(s); W.complex.add(g); return g; }); }
  const A = W.ax;
  W.eng = X.engineCluster(6.2); W.complex.add(W.eng);
  W.bellAt = (i) => { W.eng.updateMatrixWorld(true); return W.eng.bells[i].localToWorld(v3(0, -2, 0)); };
  // flames under the bells, the big plume
  W.flameM = X.flameMat(); W.plumeM = X.flameMat({ mid: '#ffcf6a', edge: '#ff6a20' });
  W.flames = new THREE.Group(); W.complex.add(W.flames);
  W.eng.bells.forEach((b) => { const f = X.flame(70, 4.6, W.flameM); f.position.copy(b.position).add(v3(0, -9, 0)); W.flames.add(f); });
  { const pl = X.flame(260, 26, W.plumeM); pl.position.y = -40; W.flames.add(pl); }
  // the tower crane: mast pieces and the top, the hook rope
  W.crane = new THREE.Group(); W.complex.add(W.crane); W.craneMast = [];
  { const mast = await pf('tower-crane-mast-1784a3'), top = await pf('tower-crane-top-d8d9c9'); const CS = S * 1.25, n = 8;
    for (let i = 0; i < n; i++) { const m = mast.clone(true); m.scale.setScalar(CS); m.position.y = i * 15 * CS; W.crane.add(m); W.craneMast.push(m); }
    W.craneTop = new THREE.Group(); top.scale.setScalar(CS); W.craneTop.add(top); W.craneTop.position.y = n * 15 * CS; W.crane.add(W.craneTop);
    W.REACH = 30 * CS; W.jibY = n * 15 * CS + 2.5 * CS; }
  W.thA = 0;   // set below from the crane's place
  { const toA = v3(-1, 0, 0.55).normalize(); W.CR = v3(A.x, 0, A.z).addScaledVector(toA, -W.REACH); W.crane.position.copy(W.CR); W.thA = Math.atan2(A.z - W.CR.z, A.x - W.CR.x); W.thG = W.thA + 1.15; }
  W.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 1, 6), X.std('#2a2a2a', { metalness: 0.6 })); scene.add(W.rope);
  W.hookBlock = new THREE.Mesh(new THREE.BoxGeometry(4, 6, 3), X.std('#f2b01e', { roughness: 0.5 })); scene.add(W.hookBlock);
  // the weld: a girder off the tower's face, the seam, the torch's light
  // a steel platform out on the site at night: a deck on four legs, a column, a beam meeting it at chest height (the seam)
  { const D = v3(A.x + 150, 60, A.z + 120); W.weldDeck = D; const m = X.std('#c8402c', { metalness: 0.5, roughness: 0.5 }), gm = X.std('#5a5f66', { metalness: 0.6, roughness: 0.55 });
    const box = (w, h, d, p, mat = m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); o.position.copy(p); W.girder.add(o); return o; };
    W.girder = new THREE.Group(); scene.add(W.girder);
    box(12, 0.4, 12, D.clone().add(v3(0, -0.2, 0)), gm);                                                     // the deck
    for (const [x, z] of [[-5.5, -5.5], [5.5, -5.5], [-5.5, 5.5], [5.5, 5.5]]) box(1.0, 60, 1.0, D.clone().add(v3(x, -30.4, z)));   // legs
    for (const y of [-12, -28, -44]) { box(12, 0.6, 0.6, D.clone().add(v3(0, y, -5.5))); box(12, 0.6, 0.6, D.clone().add(v3(0, y, 5.5))); box(0.6, 0.6, 12, D.clone().add(v3(-5.5, y, 0))); box(0.6, 0.6, 12, D.clone().add(v3(5.5, y, 0))); }
    for (const x of [-5.8, 5.8]) box(0.2, 0.2, 12, D.clone().add(v3(x, 3.4, 0)), gm);                        // rails
    box(12, 0.2, 0.2, D.clone().add(v3(0, 3.4, 5.8)), gm);
    box(1.8, 22, 1.8, D.clone().add(v3(0, 11, -3.4)));                                                       // the column
    box(14, 1.4, 1.0, D.clone().add(v3(-7.9, 3.6, -3.4)));                                                   // the beam
    W.girder.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } });
    W.weldSeam = D.clone().add(v3(-0.95, 3.6, -2.75)); W.weldStand = D.clone().add(v3(-0.6, 0, 0.3)); W.weldYaw = Math.PI; }
  W.bead = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 1.4, 4, 10), new THREE.MeshStandardMaterial({ color: '#ffb060', emissive: '#ff8a2a', emissiveIntensity: 3 })); W.bead.position.copy(W.weldSeam); scene.add(W.bead);
  W.weldLight = new THREE.PointLight('#bfe0ff', 200, 60, 1.6); W.weldLight.position.copy(W.weldSeam).add(v3(0, 1, 0.6)); scene.add(W.weldLight);
  // stage 1's helpers: where you wave, the scissor lift, the deck
  W.waveAt = v3(A.x + 120, 0, A.z + 170); W.deckStand = v3(A.x + 30, A.y0 - 0.5, A.z + 34);
  W.lift = sized(await pf('scissor-lift-platform-3eae3f'), 4.55); W.lift.position.set(A.x + 18, A.y0 - 0.5, A.z + 18); W.lift.rotation.y = -0.8; scene.add(W.lift);
  W.lift.updateMatrixWorld(true); { const b = new THREE.Box3().setFromObject(W.lift); W.liftTop = v3((b.min.x + b.max.x) / 2, b.min.y + (b.max.y - b.min.y) * 0.71, (b.min.z + b.max.z) / 2); }
  // fuel lines from the tower to the rocket
  W.fuel = [0, 1, 2].map((i) => { const y = [A.y0 + 60, W.cut[0] + 30, W.cut[1] + 20][i]; const l = X.fuelLine([v3(A.x - 60, y + 40, A.z - 6), v3(A.x - 40, y + 18, A.z - 2), v3(A.x - 20, y + 4, A.z), v3(A.x - 15.5, y, A.z)], 1.6); scene.add(l); return l; });
  // the sky: high clouds, the sinking ceiling, god rays
  W.cloudsHi = cloudDeck(2400, 6000, 160, 3); scene.add(W.cloudsHi);
  W.ceiling = cloudDeck(0, 2600, 260, 9); scene.add(W.ceiling);
  { const s = 500, y = 1800; const cs = [v3(-s, y, -s), v3(s, y, -s), v3(s, y, s), v3(-s, y, s)].map((p) => p.add(v3(A.x, 0, A.z))); W.rays = lightShaft(cs, v3(-0.55, -0.62, -0.45).normalize(), 2400, { color: '#fff0d0', amount: 0.14 }); scene.add(W.rays); }
  // ---- the cabin ----
  W.cab = X.cabin(); W.cab.position.copy(CAB); scene.add(W.cab);
  W.cabSeat = [CAB.clone().add(v3(1.6, 0, 0.5)), CAB.clone().add(v3(-2.4, 0, 0.9))];
  { const s = X.seat(1); s.position.copy(W.cabSeat[0]); W.cab.add(s); s.position.sub(CAB); }
  W.tinySeat = X.seat(0.45); scene.add(W.tinySeat);
  W.cabPanel = CAB.clone().add(v3(0, 6.6, -5.4)); W.cabWin = CAB.clone().add(v3(4.6, 5.2, -3.2));
  { const l = new THREE.PointLight('#fff1d8', 60, 30, 1.5); l.position.copy(CAB).add(v3(0, 8, 2)); scene.add(l); const l2 = new THREE.PointLight('#6ad0ff', 25, 18, 1.5); l2.position.copy(W.cabPanel).add(v3(0, 0, 1.5)); scene.add(l2); }
  // ---- orbit: the planet, the valve, the orbiter (stages 2 and 3, the nose at its origin) ----
  W.space = new THREE.Group(); scene.add(W.space);
  W.stars = stars(3000, 120000); scene.add(W.stars);
  W.planet = X.planet(RP, 240); W.planet.position.copy(PC); W.space.add(W.planet); W.planet.setSag(1); W.sagLast = 1;
  W.valve = X.valve(VS); W.valve.position.copy(NP).add(v3(0, -6, 0)); scene.add(W.valve);
  W.mouth = NP.clone().add(v3(0, -6 + 12.4 * VS - 2, 0)); W.stemTop = W.mouth.clone();
  W.pole = new THREE.Group(); scene.add(W.pole);
  W.ice = new THREE.Mesh(new THREE.SphereGeometry(RP + 0.6, 96, 6, 0, Math.PI * 2, 0, 0.09), new THREE.MeshStandardMaterial({ color: '#eef6ff', roughness: 0.55 })); W.ice.position.copy(PC); W.ice.receiveShadow = true; W.pole.add(W.ice);
  W.orbiter = new THREE.Group(); scene.add(W.orbiter);
  { const inner = new THREE.Group(); for (const i of [1, 2]) { const c = W.sp.stages[i].clone(true); inner.add(c); } inner.position.set(-A.x, -(A.y1 + 6), -A.z); W.orbiter.add(inner);
    const e2 = X.engineCluster(4.6); e2.position.set(0, W.cut[0] - (A.y1 + 6) + 1, 0); W.orbiter.add(e2);
    W.oFlameM = X.flameMat(); W.oFlames = new THREE.Group(); e2.bells.forEach((b) => { const f = X.flame(60, 3.4, W.oFlameM); f.position.copy(b.position).add(v3(0, -7, 0)); W.oFlames.add(f); }); W.oFlames.position.copy(e2.position); W.orbiter.add(W.oFlames);
    W.reentryM = X.flameMat({ hot: '#fff2c8', mid: '#ff9a3a', edge: '#ff3a10' }); W.reentry = X.flame(260, 30, W.reentryM); scene.add(W.reentry); }
  W.plugDepth = 30;
  W.ORB = NP.clone().add(v3(900, 2200, 400));
  // the end at the pole: you, Bolt, the patch
  const onIce = (x, z, h = 0.05) => v3(PC.x + x, PC.y + Math.sqrt((RP + 0.6) ** 2 - x * x - z * z) + h, PC.z + z);   // on the ice cap's surface
  W.youEnd = onIce(64, 40); W.boltEnd0 = onIce(84, 54); W.boltEnd1 = onIce(58.5, 46.5);
  W.patchAt = onIce(56.4, 45.6, 0.1); W.patch = X.patch(0.5); scene.add(W.patch);
  // ---- the cast ----
  U.skinGlow = 0.12;
  W.you = makeCharacter({ avatar: YOU, alti: true, skin: '#f2c79a', caustic: false, scale: QS }); scene.add(W.you.root); W.you.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(W.you);
  U.skinGlow = 0.1;
  { const c = W.you; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
    const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); });
    const top = c.head.worldToLocal(v3((hb.min.x + hb.max.x) / 2, hb.max.y - 0.25, (hb.min.z + hb.max.z) / 2));
    W.hat = hardHat('#ffcc1a'); W.hat.position.copy(top); W.hat.scale.setScalar(hb.getSize(v3()).x * 0.56); c.head.add(W.hat);
    W.mask = X.weldMask(); W.mask.position.copy(c.head.worldToLocal(hb.getCenter(v3()))); W.mask.scale.setScalar(hb.getSize(v3()).x * 0.48); c.head.add(W.mask);
    const vs = X.vest(); const tb = new THREE.Box3(); c.torso.traverse((o) => { if (o.isMesh && !c.head.children.includes(o)) tb.expandByObject(o); });
    vs.position.copy(c.torso.worldToLocal(v3(0, (tb.min.y + tb.max.y) / 2 - 0.6, 0))); vs.scale.set(1.0, 0.75, 1.0); c.torso.add(vs); W.vest = vs; }
  W.bolt = X.bolt(); W.bolt.scale.setScalar(1.25); scene.add(W.bolt);
  W.tinLoose = X.patchTin(); W.tinLoose.scale.setScalar(1.25); scene.add(W.tinLoose);
  W.wrench = X.wrench(); scene.add(W.wrench); W.torch = X.torch(); scene.add(W.torch);
  // effects
  W.spl = splinters(scene, 1400, new THREE.BoxGeometry(0.12, 0.12, 1)); W.spl.im.material = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  W.smoke = smoke(scene, 420);
  { const tex = K.createVfxTextureAtlas(false); const mk = () => { const m = new THREE.Mesh(K.createPolarRingGeometry(0.85, 1.0, 96, 4, 0.05), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#6a5a48', colorMid: '#e8dccb', colorInner: '#fff2dc', colorHot: '#ffffff', additive: true })); m.frustumCulled = false; scene.add(m); return m; };
    W.ring = mk(); W.ring2 = mk(); }
  W.afx = installActionFX(ctx);
  const noFogSprites = () => scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  noFogSprites();
  W.fog = heightFog(scene, { colour: '#d9e6ef', density: 0.0022, top: 60, falloff: 0.012, far: 9000 });
  W.ft = 0; W.realFt = 0; W.camPos = v3();
  W.shots = shots();
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.45, minEx: 0.8, maxEx: 1.35, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro && ctx.pro.accumulate) {   // fast moments: a short shutter
    const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    ctx.pro.accumulate = (r, t) => { ctx.pro.shutter = (t > W.tIgn - 0.1 && t < W.tIgn + 0.6) || (t > W.tPlug - 0.6 && t < W.tPlug + 0.5) || (t > T.flick[0] && t < T.flick[0] + 0.8) ? sh0 * 0.3 : sh0; return acc0(r, t); };
  }
  W.cm = installColorMono(ctx);
  for (const o of [W.flames, W.eng, W.valve, W.orbiter, W.oFlames]) W.cm.keep(o);
  noFogSprites(); W.fog.hookAll();
  { const off = (Q.get('off') || '').split(','); if (off.includes('hdr')) W.pl.hdr.enabled = false; if (off.includes('lut')) W.pl.lut.enabled = false; if (off.includes('impact')) W.impact.enabled = false; if (off.includes('bounce') && ctx.pro?.bounce) ctx.pro.bounce.enabled = false; if (off.includes('grade') && ctx.pro?.grade) ctx.pro.grade.enabled = false; if (off.includes('mono')) W.cm.pass.enabled = false; }
  window.__ep812 = { W, THREE, ctx, T };
  console.warn('ep812 T ' + JSON.stringify(T) + ' ign ' + W.tIgn.toFixed(2) + ' plug ' + W.tPlug.toFixed(2) + ' axis ' + JSON.stringify(A) + ' crateTop ' + W.crateTop.y.toFixed(2));
  return expose(ctx, (t) => renderAt(t), W.tIgn + 0.8, { ...T, ign: W.tIgn, lift: W.tLift, flip: W.tFlip, plug: W.tPlug, bells: [...Array(9)].map((_, i) => W.engT(i)) });
}
