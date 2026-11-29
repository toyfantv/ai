// OddTilt remake: "How you invented the castle!" (YouTube Short BqnoOAXI9X4), 32.0 s, 9:16, on the reference's own audio.
// Your friend keeps trying to come inside: you shut the door and padlock it; he climbs in through the window; you raise a stone
// wall round the house with a gate ("Clever!": a grey world, the wall in colour); he climbs over it and falls in head first;
// you dig a moat; you crash out (a red world, you in colour); he swims across; you fill it with flesh-eating piranhas (Animal
// Crossing's); now you can't leave; you drop a bridge across (impact frame); "Genius!"; he walks across it anyway, a piranha in
// his hand; hinges, chains, the drawbridge goes up; he pole vaults over the moat onto the wall; you shove him off it (impact
// frame) into the piranhas; the towers get their roofs and flags: now your friend can't come inside.
// AAA VFX (engine/vfxkit): dust shockwaves as the walls rise and the moat is dug, debris, splash crowns and rings, glints on
// the padlock and hinges, a pole trail, speed / focus lines (actionfx), two impact frames (the bridge, the shove), heat-free
// chroma on the crash-out. Ponlai: clear-day sky plates + the ponlook finish. Set kit: engine/castle781.js.
// Anti-ghosting: every on/off event (impact frames, pops, flags) is decided on the frame's own time (tq), so the sub-frame
// motion blur never blends an on and an off state into a half-transparent frame.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { smoke } from '../engine/inventcar.js';
import { flames } from '../engine/dryer721.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadSet781, world, house, castle, bridge, chainLine, padlock, pole, piranhas, splashes, acProp,
  HOUSE, HW, WC, MO0, MO1, WATER, BED, HINGE_Z, BR_L, GATE, GATE_H } from '../engine/castle781.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const YOU = 'farm_grayson', PAL = 'farm_ep29_runner';
const ENV = { ...DAY, ...P({ top: '#4a8fe2', horizon: '#cfe4f5', haze: '#d6e6f1', sunColor: '#fff1da', hemiSky: '#d9ecff', hemiGround: '#a7b48a' }),
  sunDir: v3(0.5, 0.7, 0.62), sunI: 3.0, sunDisc: 0, hemiI: 1.0, amb: 0.2, envI: 0.5, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.14, contrast: 1.04,
  clarity: 0.3, bounce: 0.42, fogNear: 400, fogFar: 2200, stars: 0, moon: 0, win: 0, lamp: 0 };
const G = 50;   // gravity, studs / s^2

// ---- helpers (as ep721) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, sd, T, pole0 = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * QS, b = c.J.fa * QS, S0 = arm.getWorldPosition(v3());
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
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS, foot: c.hipY * QS - (c.J.thigh + c.J.shin) * QS }; }
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph), a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  c.hips.position.y = (m.foot + m.thigh * Math.cos(Math.abs(a0)) + m.shin * Math.cos(k0 - Math.abs(a0)) + Math.abs(Math.cos(ph)) * amp * 0.12) / QS;
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
// a walk along a polyline of [t, x, z] keys; returns { p, yaw, moving, ph }
function walkPath(keys, t, y = 0) {
  if (t <= keys[0][0]) { const [, x, z] = keys[0], [, x1, z1] = keys[1]; return { p: v3(x, y, z), yaw: Math.atan2(x1 - x, z1 - z), moving: false, ph: 0 }; }
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, x0, z0] = keys[i], [t1, x1, z1] = keys[i + 1];
    if (t <= t1) { const u = (t - t0) / (t1 - t0); const d = Math.hypot(x1 - x0, z1 - z0); let s = 0; for (let j = 0; j < i; j++) s += Math.hypot(keys[j + 1][1] - keys[j][1], keys[j + 1][2] - keys[j][2]); return { p: v3(lerp(x0, x1, u), y, lerp(z0, z1, u)), yaw: Math.atan2(x1 - x0, z1 - z0), moving: d > 0.01, ph: (s + d * u) * 1.05 }; }
  }
  const n = keys.length, [, x, z] = keys[n - 1], [, xa, za] = keys[n - 2]; return { p: v3(x, y, z), yaw: Math.atan2(x - xa, z - za), moving: false, ph: 0 };
}
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };

// ---- the timeline (seconds; the reference's word times) ----
const T = {
  shut: [1.2, 1.42], lock: 2.22, walkWin: [1.55, 3.55], sillHands: [3.55, 3.72], hopUp: [3.72, 3.92], dive: [3.92, 4.36],
  rise: [4.78, 6.72], gateDrop: 6.62, clever: [7.02, 7.94],
  climb: [7.98, 8.86], mantle: [8.86, 9.06], over: [9.06, 9.22], fall: [9.22, 9.74],
  dig: [10.25, 11.2], fillWater: [10.95, 11.6], crash: [11.8, 13.04], swim: [13.04, 14.24],
  pour: [14.62, 15.5], flesh: 15.6, leave: [16.98, 18.54], gateOpen: [16.6, 17.2],
  bridgeFall: [19.32, 19.86], slam: 19.86, genius: 20.74, onBridge: [20.2, 20.7], cross: [21.62, 23.6], slump: 23.12,
  hinges: 24.46, chainsShoot: [25.5, 25.95], lift: [26.25, 27.05],
  run: [27.14, 27.8], plant: 27.8, release: 28.26, land: 28.66, step: [28.75, 29.4], shove: 29.64, splash: 30.5,
  payoff: 30.62, roofs: [30.66, 31.3], end: 32.0,
};
// impact frames (60 fps frame numbers): the bridge slam, the shove
const IMPACT = [{ f: Math.round(T.slam * 60), mode: 3, n: 2 }, { f: Math.round((T.shove + 0.02) * 60), mode: 1, n: 3 }];
const GX = -14;            // the crenel (gap) he climbs, vaults through and is shoved out of
const ZW = WC + 2;         // the wall's outer face (32)

// ---- the friend ----
function posePal(t) {
  const c = W.pal; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, ar = [null, null], pole0 = [v3(0, -1, 0.4), v3(0, -1, 0.4)];
  const you = () => H(W.you);
  W.fishHeld = false;
  if (t < 3.92) {                                                   // A-C: up the path, the shut door, off to the window, onto the sill
    const w = walkPath([[0.0, 0, 21], [1.05, 0, 11.0], [T.walkWin[0], 0, 11.0], [2.4, 4.5, 11.6], [3.25, 7.0, 10.6], [T.sillHands[0], 7.0, 9.7]], t);
    let yaw = w.yaw; if (t > 1.05 && t < T.walkWin[0]) yaw = Math.PI; if (t > 3.25) yaw = Math.PI;
    place(c, w.p, yaw); legs(c, w.ph, w.moving ? 0.55 : 0);
    fc = t < 1.42 ? 'happy' : t < 1.9 ? 'surprised' : t < 3.3 ? 'smirk' : 'focused';
    look = t < 1.42 ? you() : t < 2.4 ? v3(0, 4, 8) : v3(7, 3, 8);
    if (t > 1.45 && t < T.walkWin[0]) { const k = Math.sin((t - 1.45) * 30); ar[1] = side(c, 1, 0.6, 4.3 + 0.15 * k, 1.6 + 0.25 * Math.max(0, k)); }   // a knock
    if (t > T.sillHands[0]) {                                        // hands to the sill, then the hop up onto it
      const hk = arc(t, T.sillHands[0], T.sillHands[1]), up = easeInOut(arc(t, T.hopUp[0], T.hopUp[1]));
      c.root.position.set(7.0, lerp(0, 2.66, up), lerp(9.7, 8.35, up));
      const sq = lerp(0.2 * hk, 0.82, up);
      legs(c, 0, 0, sq); c.torso.rotation.x = lerp(0.15 * hk, 0.55, up);
      for (const s of [0, 1]) ar[s] = lp3(side(c, s, 1.2, 4.0, 0.6), v3(7.0 + side(c, s, 1.3, 0, 0).x - c.root.position.x, 2.75, 8.4), hk);
      fc = 'focused';
    }
  } else if (t < 4.6) {                                             // C2: dives through the window, legs kicking on the sill
    const u = easeInOut(arc(t, T.dive[0], T.dive[0] + 0.22)), sl = arc(t, T.dive[0] + 0.1, T.dive[1] + 0.1);
    place(c, v3(7.0, lerp(2.66, 3.3, u) - 2.1 * sl * sl, lerp(8.35, 8.2, u) - 3.4 * sl), Math.PI);   // a belly flop into the room
    c.root.rotation.x = lerp(0, Math.PI / 2 - 0.06, u);
    legs(c, 0, 0, lerp(0.82, 0, u));
    const kick = Math.sin(t * 26) * 0.5 * u; c.legs[0].rotation.x += kick; c.legs[1].rotation.x -= kick; c.knee[0].rotation.x = 0.6 + 0.4 * Math.sin(t * 26); c.knee[1].rotation.x = 0.6 - 0.4 * Math.sin(t * 26);
    for (const s of [0, 1]) ar[s] = side(c, s, 1.0, 6.4, 0.9 + 0.4 * Math.sin(t * 20 + s * 3));
    fc = 'grin';
  } else if (t < T.mantle[0]) {                                     // E-F: at the wall's foot, looks up; climbs
    if (t < T.climb[0]) {
      const w = walkPath([[T.clever[0] - 0.4, GX + 1.5, 39], [T.clever[0] + 0.5, GX, 34.2], [T.climb[0], GX, ZW + 1.0]], t);
      place(c, w.p, Math.PI); legs(c, w.ph, w.moving ? 0.5 : 0);
      look = v3(GX, HW + 2, ZW); fc = t < 7.6 ? 'skeptic' : 'smirk';
    } else {
      const u = arc(t, T.climb[0], T.climb[1]), y = lerp(0, 6.4, u * u * (3 - 2 * u) * 0.35 + u * 0.65);
      place(c, v3(GX, y, ZW + 1.6), Math.PI);
      const ph = (t - T.climb[0]) * 17;
      c.legs[0].rotation.x = -0.75 + 0.45 * Math.sin(ph); c.legs[1].rotation.x = -0.75 - 0.45 * Math.sin(ph);
      c.knee[0].rotation.x = 1.25 - 0.4 * Math.sin(ph); c.knee[1].rotation.x = 1.25 + 0.4 * Math.sin(ph);
      c.hips.position.y = c.hipY - 0.35;
      c.torso.rotation.x = 0.1;
      for (const s of [0, 1]) { const hy = y + 6.1 + 0.55 * Math.sin(ph + s * Math.PI); ar[s] = v3(GX + side(c, s, 0.9, 0, 0).x - c.root.position.x, Math.min(HW - 0.5, hy), ZW + 0.6); pole0[s] = v3(0, -1, 0.6); }
      fc = 'focused';
      look = v3(GX, HW + 3, ZW - 1);
    }
  } else if (t < T.fall[1] + 0.12) {                                // F2: mantles through the crenel, over the walkway, falls in head first
    const hx = (s) => GX + side(c, s, 0.9, 0, 0).x - c.root.position.x;
    if (t < T.over[0]) {
      const u = easeInOut(arc(t, T.mantle[0], T.mantle[1]));
      // up first (clear of the wall face), then over through the crenel: nothing passes through the face
      const up = easeOut(clamp(u / 0.6)), ov = clamp((u - 0.45) / 0.55), ovs = ov * ov * (3 - 2 * ov);
      place(c, v3(GX, lerp(6.4, HW + 0.15, up), lerp(ZW + 1.6, ZW - 1.1, ovs)), Math.PI);
      c.root.rotation.x = 0.55 * Math.sin(ovs * Math.PI);
      legs(c, 0, 0, lerp(0.15, 0.7, ov));
      for (const s of [0, 1]) { ar[s] = v3(hx(s), HW + 0.5, lerp(ZW - 0.5, ZW - 1.6, u)); pole0[s] = v3(0, 1, 0.5); }
      fc = 'grin'; look = v3(GX, HW, ZW - 4);
    } else if (t < T.fall[0]) {
      const u = easeInOut(arc(t, T.over[0], T.over[1]));
      place(c, v3(GX, HW + 0.05 + 0.75 * Math.sin(lerp(0, 1.25, u)), lerp(ZW - 1.1, WC - 2 + 0.2, u)), Math.PI);   // lifted as he pitches over his toes
      c.root.rotation.x = lerp(0, 1.25, u);
      legs(c, 0, 0, lerp(0.7, 0.2, u));
      for (const s of [0, 1]) ar[s] = side(c, s, 1.1, 6.2, 1.2);
      fc = 'shocked';
    } else {
      const a = Math.min(t, T.fall[1]) - T.fall[0], y = HW + 2.5 * a - 0.5 * G * a * a;
      const yy = Math.max(y, 5.7 * Math.cos(Math.PI - lerp(1.25, 3.0, clamp(a / 0.5))) * -1 * 0 + 0.0);
      place(c, v3(GX, yy, WC - 2 - 0.6 - 3.2 * a), Math.PI);
      c.root.rotation.x = lerp(1.25, 3.0, clamp(a / 0.5));
      // keep the head off the ground: the root (feet) is up, the head down; lift so the head (5.3 from the feet) stays >= 0.45
      c.root.updateMatrixWorld(true);
      const hd = H(c); if (hd.y < 0.75) c.root.position.y += 0.75 - hd.y;
      legs(c, 0, 0, 0.15); c.legs[0].rotation.x += 0.4 * Math.sin(t * 30); c.legs[1].rotation.x -= 0.4 * Math.sin(t * 30);
      for (const s of [0, 1]) ar[s] = side(c, s, 1.6, 4.5 + Math.sin(t * 25 + s * 2), 0.8);
      fc = t < T.fall[1] ? 'scream' : 'dizzy';
    }
  } else if (t < T.swim[0]) {
    c.root.visible = false; return;
  } else if (t < T.swim[1] + 0.2) {                                 // I: swims across the moat (x -20, toward the wall)
    const u = arc(t, T.swim[0], T.swim[1]);
    place(c, v3(-20, WATER - 0.95, lerp(MO1 - 1.4, MO0 + 6.6, u)), Math.PI);
    c.root.rotation.x = Math.PI / 2 - 0.32;
    const ph = (t - T.swim[0]) * 8.5;
    c.legs[0].rotation.x = 0.35 * Math.sin(ph * 2.2); c.legs[1].rotation.x = -0.35 * Math.sin(ph * 2.2);
    for (const s of [0, 1]) { const a = ph + s * Math.PI; ar[s] = side(c, s, 1.25, 4.4 + 1.9 * Math.cos(a), 1.7 * Math.sin(a) + 0.9); pole0[s] = v3(0, 0.3, -1); }
    fc = 'smug'; look = v3(-20, 6, MO0 - 2);
  } else if (t < T.cross[0]) {
    c.root.visible = false; return;
  } else if (t < T.cross[1] + 0.2) {                                // N: strolls across the bridge, past you, a piranha in his hand
    const w = walkPath([[T.cross[0], 2.0, 54], [22.97, 2.0, 36], [T.cross[1], 0.5, 27.5]], t);
    const z = w.p.z, onB = z > HINGE_Z - 0.2 && z < HINGE_Z + BR_L + 0.2 ? 0.8 : 0, ramp = (zz) => 0.8 * (1 - smooth(1.1, 1.5, Math.max(HINGE_Z - 0.5 - zz, zz - HINGE_Z - BR_L)));   // steps down off the deck's ends (no wading through the end beams)
    void onB; w.p.y = ramp(z) * 1.15;
    place(c, w.p, w.yaw); legs(c, w.ph, 0.5);
    ar[0] = side(c, 0, 1.15, 2.7, 0.55 + 0.15 * Math.sin(w.ph));
    ar[1] = side(c, 1, 1.3, 3.0, 0.9);
    W.fishHeld = true;
    fc = t < 22.6 ? 'smug' : 'grin'; look = t < 23.0 ? you() : v3(0, 5, 20);
  } else if (t < T.run[0]) {
    c.root.visible = false; return;
  } else if (t < T.release) {                                       // P: sprints with the pole, plants it, swings up on it
    if (t < T.plant) {
      place(c, v3(GX, 0, runZ(t)), Math.PI); legs(c, (t - T.run[0]) * 15, 0.8 * (1 - smooth(T.plant - 0.15, T.plant, t))); c.torso.rotation.x = 0.22 * (1 - smooth(T.plant - 0.2, T.plant, t));
      fc = 'focused';
    } else {
      const g = W.gripAt(t); place(c, g.clone().add(HANG), Math.PI);
      const u = arc(t, T.plant, T.release);
      c.root.rotation.x = -0.35 * Math.sin(u * Math.PI);
      legs(c, 0, 0, 0.35 + 0.3 * u);
      fc = 'grin';
    }
    const pw = poleWorld(t), g = W.gripAt(t);
    ar[0] = g.clone(); ar[1] = g.clone().addScaledVector(pw.dir, 1.3);   // two hands on the pole, a forearm apart
    pole0 = [v3(0, -1, 0), v3(0, -1, 0)];
  } else if (t < T.shove) {                                         // P2: flies over through the crenel, lands on the walkway
    const L0 = W.relPos, a = Math.min(t, T.land) - T.release, d = T.land - T.release;
    const vz = (W.landPos.z - L0.z) / d, vy = (W.landPos.y - L0.y + 0.5 * G * d * d) / d;
    if (t < T.land) {
      place(c, v3(GX, L0.y + vy * a - 0.5 * G * a * a, L0.z + vz * a), Math.PI);
      c.root.rotation.x = -0.25 * Math.sin(arc(t, T.release, T.land) * Math.PI);
      legs(c, 0, 0, 0.55 * Math.sin(arc(t, T.release, T.land) * Math.PI));
      for (const s of [0, 1]) ar[s] = side(c, s, 0.5, 7.2, 0.4);
      fc = 'laugh';
    } else {
      const k = Math.exp(-(t - T.land) * 10) * Math.sin((t - T.land) * 20) * 0.35;
      place(c, W.landPos.clone(), Math.PI); legs(c, 0, 0, Math.max(0, 0.45 * Math.exp(-(t - T.land) * 7) + k * 0.3));
      const pose = smooth(T.land + 0.25, T.land + 0.6, t);
      for (const s of [0, 1]) ar[s] = lp3(side(c, s, 1.2, 5.2, -0.1), side(c, s, 1.3, 2.7, 0.05), pose);   // arms up, then hands on hips (kept at his sides)
      fc = t < 29.3 ? 'smug' : 'surprised'; look = t > T.step[0] ? you() : v3(GX, 8, 0);
    }
  } else if (t < T.splash + 0.25) {                                 // Q: shoved, falls backwards through the crenel into the moat
    const a = Math.min(t - T.shove, W.fallDur), p0 = W.landPos;
    place(c, v3(GX, p0.y + 5 * a - 0.5 * G * a * a, p0.z + 10 * a), Math.PI);
    c.root.rotation.x = -lerp(0, 1.9, clamp(a / 0.8));
    legs(c, 0, 0, 0.2); c.legs[0].rotation.x += 0.5 * Math.sin(t * 22); c.legs[1].rotation.x -= 0.5 * Math.sin(t * 22);
    const out = smooth(0.2, 0.35, a);   // arms forward (through the gap), then flailing once clear of the wall
    for (const s of [0, 1]) ar[s] = lp3(side(c, s, 1.0, 5.6, 0.3), side(c, s, 2.1, 6.2 + Math.sin(t * 28 + s * 2), 0.4), out);
    fc = 'terrified'; look = you();
    if (t > T.splash) c.root.visible = false;
  } else { c.root.visible = false; return; }
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole0[s]); else c.arms[s].rotation.z = 0.1 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.6, { closed: fc === 'dizzy' });
}

// ---- you ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, ar = [null, null], pole0 = [v3(0, -1, 0.4), v3(0, -1, 0.4)];
  const pal = () => H(W.pal);
  if (t < 1.5) {                                                    // A: in the doorway, arms crossed; steps back as the door shuts
    const back = smooth(1.08, 1.4, t);
    place(c, v3(0.35, 0, lerp(6.75, 5.2, back)), 0); legs(c, 0, 0);
    for (const s of [0, 1]) ar[s] = side(c, s, -0.35, 3.25, 1.0);
    fc = t < 0.9 ? 'skeptic' : 'smug'; look = pal();
  } else if (t >= T.crash[0] - 0.05 && t < T.crash[1]) {             // H: crashes out on the wall
    place(c, v3(10, HW, WC - 0.35), 0); legs(c, (t - 11.8) * 6, 0.25);
    const ph = (t - 11.8) * 15;
    c.torso.rotation.x = -0.12 + 0.1 * Math.sin(ph * 0.5); c.torso.rotation.z = 0.12 * Math.sin(ph * 0.5);
    for (const s of [0, 1]) ar[s] = side(c, s, 1.9 + 0.5 * Math.sin(ph + s * 2.5), 5.6 + 1.3 * Math.sin(ph * 1.3 + s * 1.7), 0.5 + 0.6 * Math.cos(ph + s));
    fc = t < 12.2 ? 'angry' : 'fury'; look = v3(10 + 3 * Math.sin(ph * 0.4), 4, 46);
  } else if (t >= T.gateOpen[0] && t < T.onBridge[0]) {             // K-L: walks out of the opening gate to the berm; can't leave; watches the bridge
    const w = walkPath([[T.gateOpen[0], 0, 24], [17.6, 0, 31.6], [19.0, 0, 31.6]], t);
    place(c, w.p, 0); legs(c, w.ph, w.moving ? 0.5 : 0);
    const spread = smooth(17.55, 17.85, t) * (1 - smooth(18.7, 19.1, t));
    for (const s of [0, 1]) ar[s] = lp3(side(c, s, 0.9, 2.6, 0.4), side(c, s, 2.4, 5.2, 0.9), spread);
    fc = t < 17.3 ? 'happy' : t < 18.6 ? 'shocked' : t < T.slam ? 'focused' : 'surprised';
    look = t < 18.6 ? v3(0, 0, 40) : v3(0, 3, 44);
  } else if (t >= T.onBridge[0] && t < T.cross[1] + 0.3) {         // M-N: steps onto the bridge, "Genius!", then he walks past
    const w = walkPath([[T.onBridge[0], 0, 31.6], [T.onBridge[1], -2.8, 35.4]], t);
    w.p.y = smooth(HINGE_Z - 1.15, HINGE_Z - 0.85, w.p.z) * 0.92;
    place(c, w.p, t < T.onBridge[1] ? w.yaw : 0); legs(c, w.ph, w.moving ? 0.5 : 0);
    const up = smooth(20.72, 20.95, t) * (1 - smooth(21.6, 21.85, t));
    const sl = smooth(T.slump, T.slump + 0.25, t);
    for (const s of [0, 1]) {
      ar[s] = lp3(side(c, s, 0.95, 2.6, 0.35), side(c, s, 1.5, 7.4 + 0.25 * Math.sin(t * 14 + s), 0.3), up);
      if (sl > 0) ar[s] = lp3(ar[s], side(c, s, 0.75, 2.2, 0.25), sl);
    }
    c.torso.rotation.x = 0.22 * sl; c.neck.rotation.x = 0.2 * sl;
    fc = t < 20.74 ? 'happy' : t < 21.7 ? 'laugh' : t < 22.5 ? 'skeptic' : t < T.slump ? 'suspicious' : 'sad';
    look = t > 21.7 && t < 23.4 ? pal() : t > 23.4 ? v3(0, 3, 25) : v3(0, 7, 50);
  } else if (t >= T.step[0] - 0.3 && t < T.payoff) {                // Q: on the walkway: steps up to him, shoves him off
    const w = walkPath([[T.step[0] - 0.3, GX + 5.5, WC - 2.25], [T.step[1], GX, WC - 2.25]], t, HW);   // along the inner edge (the walkway is narrower than two bodies)
    let yaw = w.moving ? w.yaw : 0; if (t > T.step[1]) yaw = 0; if (t > T.step[1] - 0.12 && t <= T.step[1]) yaw = lerp(w.yaw, 0, arc(t, T.step[1] - 0.12, T.step[1]));
    place(c, w.p, yaw); legs(c, w.ph, w.moving ? 0.5 : 0); c.root.position.z = lerp(WC - 2.25, WC - 1.35, smooth(T.step[1], T.step[1] + 0.2, t));
    const wind = smooth(29.4, 29.6, t) * (1 - smooth(T.shove - 0.02, T.shove + 0.04, t)), push = smooth(T.shove - 0.04, T.shove + 0.03, t) * (1 - smooth(30.05, 30.4, t));
    c.torso.rotation.x = -0.15 * wind + 0.25 * push; c.root.position.z += 0.35 * push;
    for (const s of [0, 1]) ar[s] = lp3(lp3(side(c, s, 0.9, 2.7, 0.4), side(c, s, 0.9, 4.2, -0.2), wind), side(c, s, 0.45, 4.3, 1.1), push);
    fc = t < 29.3 ? 'angry' : t < T.shove ? 'fury' : t < 30.0 ? 'smug' : 'grin';
    look = t < T.shove + 0.2 ? pal() : v3(GX, 0, 38);
  } else if (t >= T.payoff) {                                        // R: on the wall, arms crossed, looking down at the moat
    place(c, v3(GX + 0.6, HW, WC - 0.9), 0.15); legs(c, 0, 0);
    for (const s of [0, 1]) ar[s] = side(c, s, -0.35, 3.25, 1.0);
    fc = 'smug'; look = v3(GX, 0, 39);
  } else { c.root.visible = false; return; }
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole0[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.2);
}

// ---- the pole: carried, planted (tip in the moat by the wall), swung up, let go (it falls back into the moat) ----
// One grip point GRIP from the tip all the way: carried (hands at the grip, the tip ahead), planted at the plant with the hands
// overhead exactly at the grip (TH0 puts the grip at HANDS_UP over the ground), swung up to near vertical, let go.
const TIP = v3(GX, WATER - 2.2, MO0 + 3.0), POLE_L = 23, GRIP = 20.6, HANDS_UP = 6.0, HANG = v3(0, -HANDS_UP, 0.4);
const TH0 = Math.acos((HANDS_UP - TIP.y) / GRIP), TH1 = 0.05;
const PLANT_Z = TIP.z + GRIP * Math.sin(TH0) + HANG.z;   // his root (feet) at the plant
const RUN_Z0 = 72;
function poleAng(t) {   // the angle from vertical toward +z (away from the wall), planted
  if (t < T.plant) return null;
  if (t < T.release) { const u = arc(t, T.plant, T.release); return lerp(TH0, TH1, u * u * (3 - 2 * u) * 0.45 + u * 0.55); }
  const a = t - T.release; return Math.min(1.45, TH1 + 1.4 * a * a);   // falls back, away from the wall, into the moat
}
function runZ(t) { return lerp(RUN_Z0, PLANT_Z, arc(t, T.run[0], T.plant)); }
function handsCarried(t) {   // the grip point while running: chest height, rising overhead for the plant
  const up = smooth(T.plant - 0.22, T.plant, t);
  return v3(GX, lerp(3.4, HANDS_UP, up), runZ(t) - lerp(0.8, -HANG.z, up));
}
function poleWorld(t) {   // { base (the tip end), dir (tip -> back end) }
  const th = poleAng(t);
  if (th == null) {
    const hp = handsCarried(t);
    const fwd = v3(0, -0.1, -1).normalize();
    const toTip = TIP.clone().sub(hp).normalize(), k = smooth(T.plant - 0.24, T.plant, t);
    fwd.lerp(toTip, k).normalize();
    return { base: hp.clone().addScaledVector(fwd, GRIP), dir: fwd.clone().negate(), carried: true, hp };
  }
  return { base: TIP.clone(), dir: v3(0, Math.cos(th), Math.sin(th)) };
}

// ---- piranhas: rain in on "fill", leap all the time after, a frenzy round the splash ----
// each fish's home spot in the moat ring: kept clear of the bridge's span (|x| < 7 in the front moat) and of the pole / shove
// zone (x near GX), so no fish ever leaps through the deck or the pole
function fishSpot(i) {
  const r = (k) => R1(i * 13.1 + k);
  const side4 = i % 5 === 4 ? 2 : i % 5 === 3 ? 3 : 0;
  let along = (r(1) - 0.5) * 2 * (side4 ? MO0 - 2 : MO1 - 3);
  if (side4 === 0) { if (Math.abs(along) < 7) along = Math.sign(along || 1) * (7 + Math.abs(along) * 1.5); if (Math.abs(along - GX) < 5) along = GX + Math.sign(along - GX || -1) * (5 + Math.abs(along - GX)); }
  const across = lerp(MO0 + 1.6, MO1 - 1.6, r(2));
  return side4 === 0 ? v3(along, WATER, across) : side4 === 2 ? v3(across, WATER, along) : v3(-across, WATER, along);
}
function fishAt(t) {
  const out = [];
  const N = W.fish.length;
  for (let i = 0; i < N; i++) {
    const r = (k) => R1(i * 13.1 + k);
    const spot = fishSpot(i);
    // 1. the pour: falls in from the sky
    const tin = T.pour[0] + r(3) * (T.pour[1] - T.pour[0]);
    if (t < tin) { const a = tin - t; if (a < 0.7) out.push({ i, p: spot.clone().add(v3(-4 * a, 0.5 * G * a * a + 8 * a, 2 * a)), dir: v3(2, -(G * a + 8), -1) }); continue; }
    // 2. leaps: every period, a hop out of the water
    let per = 1.3 + r(4) * 1.6, ph0 = tin + 0.5 + r(5) * per, ht = 3 + r(6) * 4, dur = 0.55 + ht * 0.05;
    // the frenzy round the splash: fish close to it leap high and often
    const fz = t > T.splash && t < T.end;
    if (fz && i % 2 === 0) { per = 0.45 + r(7) * 0.4; ph0 = T.splash + r(8) * per; ht = 4 + r(9) * 5; dur = 0.6; }
    const base = fz && i % 2 === 0 ? W.splashAt.clone().add(v3(Math.cos(i * 2.4) * (1.5 + r(10) * 3), 0, Math.sin(i * 2.4) * (1.2 + r(10) * 2.2))) : spot;
    const k = Math.floor((t - ph0) / per); if (t < ph0) continue;
    const a = t - ph0 - k * per; if (a > dur) continue;
    const u = a / dur, hd = v3(Math.cos(i * 1.7 + k), 0, Math.sin(i * 1.7 + k)).multiplyScalar(2.2);
    const p = base.clone().addScaledVector(hd, u - 0.5); p.y = WATER - 0.6 + (ht + 0.6) * 4 * u * (1 - u);
    out.push({ i, p, dir: hd.clone().setY((ht + 0.6) * 4 * (1 - 2 * u) / dur * dur / 2.2), t0: ph0 + k * per, dur, base: base.clone().addScaledVector(hd, -0.5), end: base.clone().addScaledVector(hd, 0.5) });
  }
  return out;
}
// the close-up piranha (on "flesh-eating"): a big leap past the camera, jaws open
function heroFish(t) {
  const a = t - (T.flesh - 0.1), d = 0.9; if (a < 0 || a > d) return null;
  const u = a / d, from = v3(-3.6, WATER, 44.6), to = v3(3.4, WATER, 43.2);
  const p = from.clone().lerp(to, u); p.y = WATER + 4.6 * 4 * u * (1 - u);
  return { p, dir: to.clone().sub(from).normalize().multiplyScalar(6).setY(4.6 * 4 * (1 - 2 * u) / 1.5) };
}

// ---- effects lists (pure in t) ----
function fx(t, tq) {
  const sl = [], sp = [], dirt = [];
  const emit = (t0, t1, rate, fn, list = sl) => { const a = Math.max(t0, t - 3.0), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) list.push(s); } };
  // the door slam: a puff off the frame
  for (let j = 0; j < 6; j++) sl.push({ t0: T.shut[1], pos: v3(-1.5 + j * 0.6, 3 + (j % 3), HOUSE.front + 0.6), vel: v3((j - 2.5) * 1.2, 0.5, 2.0), size: 1.2, dur: 0.6, color: '#f1ece2', alpha: 0.4 });
  // the walls rising: dust along the base of each moving segment
  if (t > T.rise[0] - 0.1 && t < T.rise[1] + 2.5) {
    emit(T.rise[0], T.rise[1], 46, (t0, k) => {
      const u = (t0 - T.rise[0]) / (T.rise[1] - T.rise[0]); const segs = W.castle.segs.filter((s) => { const q = clamp((u - s.delay) / 0.38); return q > 0 && q < 0.92; });
      if (!segs.length) return null; const s = segs[k % segs.length], b = s.box;
      const x = lerp(b.min.x, b.max.x, R1(k)), z = lerp(b.min.z, b.max.z, R1(k + 7)), out = v3(Math.sign(x) * (Math.abs(x) > Math.abs(z) ? 1 : 0), 0, Math.sign(z) * (Math.abs(z) >= Math.abs(x) ? 1 : 0));
      return { t0, pos: v3(x, 0.8, z).addScaledVector(out, 2.5), vel: out.clone().multiplyScalar(6 + R1(k + 3) * 5).add(v3((R1(k + 4) - 0.5) * 3, 2.5, (R1(k + 5) - 0.5) * 3)), size: 4.5 + R1(k + 6) * 3, grow: 2.2, dur: 1.6, color: '#cbb89a', alpha: 0.55 };
    });
    // rubble chunks kicked out at the base
    emit(T.rise[0], T.rise[1], 18, (t0, k) => { const u = (t0 - T.rise[0]) / (T.rise[1] - T.rise[0]); const segs = W.castle.segs.filter((s) => { const q = clamp((u - s.delay) / 0.38); return q > 0 && q < 0.8; }); if (!segs.length) return null; const s = segs[k % segs.length], b = s.box; return { t0, at: v3(lerp(b.min.x, b.max.x, R1(k + 9)), 0, lerp(b.min.z, b.max.z, R1(k + 11))), n: 8, speed: 7, up: 11, size: 2.2, ring: false }; }, dirt);
  }
  // the gate leaves drop in: a dust skirt
  for (let j = 0; j < 10; j++) sl.push({ t0: T.gateDrop + 0.08, pos: v3(-4 + j * 0.9, 0.6, WC + 1.5), vel: v3((j - 4.5) * 1.5, 1.2, 3.5), size: 2.5, dur: 1.0, color: '#d6c7ad', alpha: 0.5 });
  // he lands head first inside: a dust burst
  for (let j = 0; j < 9; j++) sl.push({ t0: T.fall[1], pos: v3(GX + (j - 4) * 0.4, 0.4, WC - 6), vel: v3(Math.cos(j * 0.7) * 5, 1.3, Math.sin(j * 0.7) * 4), size: 2.0, dur: 0.9, color: '#e9dfcd', alpha: 0.55 });
  // the dig: each strip sinks with a dirt eruption
  W.cover.forEach((g, i) => {
    const td = W.digT(i);
    if (t < td - 0.05 || t > td + 2.6) return;
    for (let j = 0; j < 6; j++) sl.push({ t0: td + j * 0.03, pos: g.userData.p0.clone().add(v3((R1(i * 7 + j) - 0.5) * 16, 1, (R1(i * 5 + j) - 0.5) * 8)), vel: v3((R1(i + j * 3) - 0.5) * 6, 5 + R1(j + i) * 4, (R1(i * 3 + j) - 0.5) * 6), size: 5 + R1(i + j * 7) * 3, grow: 2, dur: 1.5, color: '#7b5a3a', alpha: 0.6 });
    dirt.push({ t0: td, at: g.userData.p0.clone(), n: 26, speed: 8, up: 16, size: 2.4, ring: false });
  });
  // swimming: little splashes off his strokes
  emit(T.swim[0], T.swim[1], 9, (t0, k) => { const c = W.palAt(t0); return { t0, at: v3(-20 + (k % 2 ? 1.2 : -1.2), WATER, c.z - 3.5 - R1(k)), n: 10, speed: 3, up: 7, size: 0.7, ring: 0.35 }; }, sp);
  emit(T.swim[0], T.swim[1], 12, (t0, k) => { const c = W.palAt(t0); return { t0, pos: v3(-20 + (R1(k) - 0.5) * 2, WATER + 0.3, c.z - 4.5), vel: v3((R1(k + 1) - 0.5) * 2, 1, 1.5), size: 1.2, grow: 1.4, dur: 0.7, color: '#ffffff', alpha: 0.5 }; });
  // the piranhas: a splash where each enters / leaves the water
  for (const f of W.fishNow) { if (f.t0 != null) { sp.push({ t0: f.t0, at: f.base.clone().setY(WATER), n: 10, speed: 3, up: 8, size: 0.8, ring: 0.45 }); sp.push({ t0: f.t0 + f.dur, at: f.end.clone().setY(WATER), n: 12, speed: 3.5, up: 9, size: 0.8, ring: 0.5 }); } }
  for (let i = 0; i < W.fish.length; i++) { const tin = T.pour[0] + R1(i * 13.1 + 3) * (T.pour[1] - T.pour[0]); if (t > tin && t < tin + 2.2) { const f = W.fishSpot(i); sp.push({ t0: tin, at: f, n: 16, speed: 4, up: 11, size: 0.9, ring: 0.6 }); } }
  { const hf = T.flesh - 0.1; sp.push({ t0: hf, at: v3(-3.6, WATER, 44.6), n: 24, speed: 4, up: 12, size: 1.0, ring: 0.8 }); sp.push({ t0: hf + 0.9, at: v3(3.4, WATER, 43.2), n: 24, speed: 4, up: 12, size: 1.0, ring: 0.8 }); }
  // the bridge slam: a splash at both banks' edges + dust
  for (const z of [MO0 + 0.5, MO1 - 0.5]) for (const x of [-3, 3]) sp.push({ t0: T.slam, at: v3(x, WATER, z), n: 30, speed: 6, up: 15, size: 1.2, ring: 1.0 });
  for (let j = 0; j < 12; j++) sl.push({ t0: T.slam, pos: v3(-4 + (j % 6) * 1.6, 0.8, j < 6 ? HINGE_Z + 0.5 : HINGE_Z + BR_L - 0.5), vel: v3(((j % 6) - 2.5) * 2, 2, j < 6 ? -3 : 3), size: 3.2, grow: 2, dur: 1.2, color: '#d9cdb6', alpha: 0.55 });
  // the pole plant: a splash; the pole falling back in: a splash
  sp.push({ t0: T.plant, at: TIP.clone().setY(WATER), n: 26, speed: 5, up: 14, size: 1.0, ring: 0.8 });
  // he lands on the walkway: a dust puff
  for (let j = 0; j < 8; j++) sl.push({ t0: T.land, pos: W.landPos.clone().add(v3((j - 3.5) * 0.4, 0.3, 0)), vel: v3((j - 3.5) * 1.4, 1, (j % 2 - 0.5) * 2), size: 1.6, dur: 0.7, color: '#e2dccf', alpha: 0.5 });
  // the splash: a big crown, foam with some red in it (the piranhas), and the frenzy keeps it churning
  sp.push({ t0: T.splash, at: W.splashAt.clone(), n: 90, speed: 7, up: 22, size: 1.5, ring: 1.6 });
  emit(T.splash, T.end, 16, (t0, k) => ({ t0, pos: W.splashAt.clone().add(v3((R1(k) - 0.5) * 5, 0.2, (R1(k + 1) - 0.5) * 4)), vel: v3((R1(k + 2) - 0.5) * 3, 2.5 + R1(k + 3) * 2, (R1(k + 4) - 0.5) * 3), size: 2.0 + R1(k + 5), grow: 1.6, dur: 0.9, color: k % 3 === 0 ? '#e0403a' : '#ffffff', alpha: k % 3 === 0 ? 0.55 : 0.6 }));
  emit(T.splash + 0.1, T.end, 6, (t0, k) => ({ t0, at: W.splashAt.clone().add(v3((R1(k) - 0.5) * 5, 0, (R1(k + 1) - 0.5) * 4)), n: 18, speed: 4, up: 10, size: 1.0, ring: 0.6, red: k % 2 === 0 }), sp);
  // the cooling towers' steam, the torches' smoke
  emit(0, T.end, 3, (t0, k) => { const i = k % 2, tw = W.set.towers[i], p = W.set.towerPos[i]; return { t0, pos: p.clone().add(v3((R1(k) - 0.5) * 20, tw.userData.h + 4, (R1(k + 1) - 0.5) * 20)), vel: v3(6, 10, 2), rise: 9, size: 38, grow: 1.6, dur: 3.0, color: '#ffffff', alpha: 0.5 }; });
  void tq;
  W.smoke.set(t, sl); W.splash.set(t, sp); W.dirt.set(t, dirt);
}

// ---- the set at t ----
function setAt(t, tq) {
  const C = W.castle, HSe = W.house;
  // the door: open (into the house) until it slams shut
  HSe.door.rotation.y = lerp(1.75, 0, easeInOut(arc(t, T.shut[0], T.shut[1]))) + (t > T.shut[1] ? Math.exp(-(t - T.shut[1]) * 18) * Math.sin((t - T.shut[1]) * 50) * 0.04 : 0);
  // the padlock: snaps on (scale pop) at "lock"
  { const a = t - T.lock, s = a < 0 ? 0 : a < 0.16 ? easeOut(a / 0.16) * 1.25 : 1 + 0.25 * Math.exp(-(a - 0.16) * 14) * Math.cos((a - 0.16) * 30); W.lock.scale.setScalar(Math.max(0.0001, s)); W.lock.visible = tq >= T.lock && t < T.rise[0]; }
  // the castle rises
  const ru = arc(t, T.rise[0], T.rise[1]);
  C.rise(t < T.rise[0] ? -1 : ru);
  W.house.visible = true;
  C.gate(t < T.gateOpen[0] ? 0 : t < 23.7 ? easeInOut(arc(t, T.gateOpen[0], T.gateOpen[1])) : 1);
  // the moat: strips sink, water rises
  W.cover.forEach((g, i) => { const td = W.digT(i), k = easeInOut(arc(t, td, td + 0.35)); g.position.y = -9.5 * k; g.visible = k < 0.999; });
  W.set.coverPath.position.y = 0.035 + Math.min(W.cover[1].position.y, W.cover[2].position.y); W.set.coverPath.visible = W.cover[1].visible && W.cover[2].visible;
  const wl = t < T.fillWater[0] ? BED - 1 : lerp(BED + 0.3, WATER, easeOut(arc(t, T.fillWater[0], T.fillWater[1])));
  W.set.water.position.y = wl; W.set.water.visible = t > T.fillWater[0];
  W.set.waterMat.normalMap.offset.set(t * 0.018, t * 0.011);
  // the bridge
  const B = W.bridge;
  if (t < T.bridgeFall[0] - 0.9) B.pose('gone');
  else if (t < T.bridgeFall[0]) { const u = easeOut(arc(t, T.bridgeFall[0] - 0.9, T.bridgeFall[0] - 0.55)); B.pose('fall', 0); B.position.y -= (1 - u) * 18; B.visible = u > 0.001; }   // it rises up out of the far bank's lawn
  else if (t < T.slam) { const u = arc(t, T.bridgeFall[0], T.slam); B.pose('fall', u * u); }
  else if (t < T.lift[0]) { const b = Math.exp(-(t - T.slam) * 16) * Math.abs(Math.sin((t - T.slam) * 30)) * 0.05; B.pose('fall', 1 - b); }
  else B.pose('raise', easeInOut(arc(t, T.lift[0], T.lift[1])) - (t > T.lift[1] ? Math.exp(-(t - T.lift[1]) * 14) * Math.sin((t - T.lift[1]) * 40) * 0.015 : 0));
  B.hinges.forEach((h, i) => { const a = t - (T.hinges + i * 0.1), s = a < 0 ? 0 : a < 0.12 ? easeOut(a / 0.12) * 1.3 : 1 + 0.3 * Math.exp(-(a - 0.12) * 14) * Math.cos((a - 0.12) * 30); h.visible = tq >= T.hinges + i * 0.1; h.scale.setScalar(Math.max(0.0001, s)); });
  B.updateMatrixWorld(true);
  // the chains: shoot out link by link from the anchors to the hooks, then hold taut while it lifts
  const hk = B.visible ? B.hookAt() : null;
  W.chains.forEach((ch, i) => {
    if (!hk || t < T.chainsShoot[0]) { ch.set(v3(), v3(), 0, 0); return; }
    const fr = easeOut(arc(t, T.chainsShoot[0] + i * 0.08, T.chainsShoot[1] + i * 0.08));
    const sag = t < T.lift[0] ? lerp(2.2, 0.9, smooth(T.chainsShoot[1], T.lift[0], t)) : lerp(0.9, 0.1, arc(t, T.lift[0], T.lift[0] + 0.3));
    ch.set(C.anchors[i], hk[i], sag, fr);
  });
  // the towers' roofs + flags (payoff)
  C.roofs.forEach((r, i) => { const t0 = T.roofs[0] + i * 0.13, a = t - t0; r.visible = tq >= t0; const s = a < 0 ? 0 : a < 0.18 ? easeOut(a / 0.18) * 1.18 : 1 + 0.18 * Math.exp(-(a - 0.18) * 12) * Math.cos((a - 0.18) * 26); r.scale.setScalar(Math.max(0.0001, s)); });
  // the pole
  const pw = (t >= T.run[0] && t < T.payoff) ? poleWorld(t) : null;
  W.pole.visible = !!pw;
  if (pw) { W.pole.position.copy(pw.base); W.pole.quaternion.setFromUnitVectors(v3(0, 1, 0), pw.dir); if (t > T.release) { const a = t - T.release; if (a > 0.9) W.pole.visible = false; } }
  // the piranhas
  W.fishNow = t > T.pour[0] - 0.8 ? fishAt(t) : [];
  W.fish.forEach((f) => { f.visible = false; });
  for (const f of W.fishNow) { const m = W.fish[f.i]; m.visible = f.p.y > WATER - 0.7; m.position.copy(f.p); m.lookAt(f.p.clone().add(f.dir)); m.rotateZ(Math.sin(t * 20 + f.i) * 0.25); }
  const hf = heroFish(t); W.hero.visible = !!hf; if (hf) { W.hero.position.copy(hf.p); W.hero.lookAt(hf.p.clone().add(hf.dir)); W.hero.rotateZ(Math.sin(t * 24) * 0.3); }
  // the piranha in his hand on the bridge
  W.handFish.visible = !!W.fishHeld;
  if (W.fishHeld) { const c = W.pal; c.root.updateMatrixWorld(true); const hp = c.elbow[1].localToWorld(v3(0, -c.J.fa * 0.95, 0)); W.handFish.position.copy(hp).add(v3(0, -0.15, 0)); W.handFish.lookAt(hp.clone().add(v3(0, -1, 0.2))); W.handFish.rotateZ(Math.sin(t * 9) * 0.3); }
  // torches flicker
  W.tfire.forEach((f, i) => f.set(t + i * 1.7, C.torches[i].visible ? 1 : 0, C.torches[i].position.clone().add(v3(0, 5.15, 0)), 0.75));
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  // A: up the path to the door, you in the doorway
  add('path', 0, (u) => ({ pos: v3(7.5 - u * 1.0, 6.0, 27.5 - u * 2.5), look: v3(0.5, 4.0, 9.5), fov: 58 }));
  // A2: the door slams in his face
  add('slam', 1.12, (u) => ({ pos: v3(-7.5 + u * 0.6, 5.0, 19.5 - u * 0.6), look: v3(0.2, 4.0, 9.5), fov: 52 }));
  // B: the padlock (from the left, he walks off to the window behind it)
  add('lock', 1.86, (u) => ({ pos: v3(-3.6 + u * 0.4, 4.3, 14.2 - u * 0.7), look: v3(0.9, 3.4, HOUSE.front), fov: 48 }));
  // C: he walks to the window and climbs up on the sill
  add('window', 3.08, (u) => ({ pos: v3(15.5 - u * 0.8, 5.8, 23.5 - u * 1.2), look: v3(6.4, 3.8, 9.0), fov: 56 }));
  // C2: dives in, legs kicking on the sill
  add('dive', 3.96, (u) => ({ pos: v3(0.6 + u * 0.3, 6.3, -6.7 + u * 0.3), look: v3(6.6, 3.1, 6.0), fov: 62 }));   // from inside the room
  // D: aerial: the wall rises round the house
  add('rise', 4.36, (u) => ({ pos: v3(66 - u * 6, 62 - u * 5, 98 - u * 8), look: v3(0, 3, 4), fov: 54 }));
  // E: "Clever!": low on him at the wall's foot (a grey world, the wall in colour)
  add('clever', T.clever[0], (u) => ({ pos: v3(GX + 9.5 - u * 0.5, 2.6, ZW + 16.5 - u * 1.2), look: v3(GX + 0.5, 8.6, ZW), fov: 58 }));
  // F: he climbs the wall (wide, his whole body)
  add('climb', T.clever[1], (u) => ({ pos: v3(GX + 13.5, 9.0 + u * 2.5, ZW + 21.5), look: v3(GX, 8.0 + u * 3.0, ZW), fov: 56 }));
  // F2: inside: over the walkway and head first down
  add('over', 9.04, (u) => ({ pos: v3(GX + 10.5, 7.5, WC - 22 + u * 0.8), look: v3(GX, 7.0, WC - 2.5), fov: 60 }));
  // G: aerial: the moat dug round the wall
  add('moat', 9.82, (u) => ({ pos: v3(-62 + u * 5, 66 - u * 5, 100 - u * 7), look: v3(0, -1, 6), fov: 56 }));
  // H: you crash out on the wall (low, from outside; a red world, you in colour)
  add('crash', T.crash[0], (u) => ({ pos: v3(15.5 - u * 0.8, 9.5, WC + 15.5 - u * 1.0), look: v3(10, HW + 3.2, WC), fov: 50 }));
  // I: he swims across (high, from the wall)
  add('swim', T.swim[0], (u) => ({ pos: v3(-11.5, 11.5, MO1 + 11 - u * 1.5), look: v3(-20, WATER + 0.5, MO0 + 5.5 - u * 2.5), fov: 54 }));
  // J: the piranhas pour in (along the front moat)
  add('pour', 14.24, (u) => ({ pos: v3(28 - u * 2, 10, MO1 + 19), look: v3(-2, 0, MO0 + 4), fov: 56 }));
  // J2: "flesh-eating": low at the water, one leaps past the lens
  add('flesh', 15.56, (u) => ({ pos: v3(-0.2, 1.3, 51.5 - u * 0.4), look: v3(0, 1.9, 43.8), fov: 52 }));
  // J3: the moat boils with them
  add('boil', 16.1, (u) => ({ pos: v3(-34 + u * 2, 13, MO1 + 14), look: v3(-6, 0, MO0 + 4), fov: 56 }));
  // K: behind you as the gate opens onto the moat
  add('gate', T.leave[0], (u) => ({ pos: v3(2.2, 6.0, 16.5 + u * 3.5), look: v3(0, 3.8, 40), fov: 52 }));
  // K2: in front: you can't leave
  add('cantleave', 17.72, (u) => ({ pos: v3(4.5 - u * 0.5, 4.6, MO0 + 10.5 - u * 0.8), look: v3(0, 4.4, WC + 1.6), fov: 54 }));
  // L: side on: the bridge falls across the moat (impact frame on the slam)
  add('bridge', T.leave[1], (u) => ({ pos: v3(31 - u * 1.5, 9, 40.5), look: v3(0, 5.5, 40.0), fov: 56 }));
  // M: "Genius!"
  add('genius', 20.66, (u) => ({ pos: v3(4.5, 5.2, 46.5 - u * 1.0), look: v3(-1.6, 4.6, 35.4), fov: 52 }));
  // N: he walks across, past you
  add('cross', 21.62, (u, t) => { const z = lerp(54, 27.5, arc(t, T.cross[0], T.cross[1])); return { pos: v3(-10.5, 6.8, Math.max(z, 37) + 11), look: v3(0.6, 3.4, Math.max(z, 37) - 2.5), fov: 56 }; });   // tracks him
  // N2: "too": you, deflated
  add('too', 23.04, (u) => ({ pos: v3(-4.2, 5.0, 44.0 - u * 0.5), look: v3(-2.1, 3.9, 35.4), fov: 50 }));
  // O: the insert: hinges on the bridge
  add('hinges', 23.76, (u) => ({ pos: v3(3.5, 4.6, HINGE_Z + 6.5 - u * 0.6), look: v3(0, 0.6, HINGE_Z + 0.9), fov: 46 }));
  // O2: chains, and it draws up
  add('chains', 25.36, (u) => ({ pos: v3(17 - u * 1.0, 6.5, 66 - u * 2), look: v3(0, 6.5, 37), fov: 54 }));
  // P: he sprints in with the pole (track)
  add('run', T.run[0], (u, t) => { const z = runZ(t); return { pos: v3(GX + 11, 5.2, z + 8.5), look: v3(GX - 0.5, 3.6, z - 3.5), fov: 56 }; });   // tracks him
  // P2: the vault, wide (his whole body, the pole, the wall)
  add('vault', T.plant - 0.04, (u) => ({ pos: v3(GX - 22, 14 + 5 * u, 68 - 10 * u), look: v3(GX + 1, 6 + 6 * u, 49 - 14 * u), fov: 62 }));   // side on: the plant to the landing
  // Q: on the walkway: you shove him off (wide; impact frame)
  add('shove', 28.96, (u) => ({ pos: v3(GX + 10.5, HW + 6.0, WC + 15.0 - u * 0.6), look: v3(GX - 0.5, HW + 2.6, WC + 1.5), fov: 58 }));
  // Q2: the splash in the piranhas
  add('splash', 30.16, (u) => ({ pos: v3(GX + 13, 8.5, MO1 + 15), look: v3(GX, 1.0, 39), fov: 52 }));
  // R: the payoff: the castle gets its roofs and flags; a slow pull back
  add('payoff', T.payoff, (u) => ({ pos: v3(8 + u * 3, 66 + u * 8, 122 + u * 18), look: v3(0, 6, -6), fov: 54 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  // E: "Clever!": a grey world, the castle in colour
  if (t >= T.clever[0] && t < T.clever[1]) return cm.set({ mono: smooth(T.clever[0], T.clever[0] + 0.08, t), contrast: 1.25, only: [W.castle], keepSat: 1.3 });
  // H: crash out: a red-tinted world, you in colour
  if (t >= T.crash[0] && t < T.crash[1]) return cm.set({ mono: smooth(T.crash[0], T.crash[0] + 0.1, t), tint: '#ff5040', tintAmt: 0.75, contrast: 1.3, only: [W.you.root], keepSat: 1.35 });
  // Q: the shove: grey for a beat after the impact, him in colour; colour bursts back from the splash
  if (t >= T.shove + 0.05 && t < T.splash + 0.5) {
    const b = t >= T.splash ? { at: W.splashAt.clone(), r: 1.7 * easeOut(clamp((t - T.splash) / 0.45)), soft: 0.12, ring: 0.4, ringColour: '#ffffff' } : undefined;
    return cm.set({ mono: smooth(T.shove + 0.05, T.shove + 0.12, t), contrast: 1.25, only: [W.pal.root], keepSat: 1.3, burst: b });
  }
  return cm.set({ mono: 0 });
}

function vfx(t, tq, cam, sh) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  let impact = 0;
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; impact = e; K.setImpactTargetWorldPos(W.impact, e.mode === 3 ? v3(0, 1, 40) : W.landPos.clone().add(v3(0, 3, 0)), cam); }
  const sw = (t0, d, s, at) => { const p = K.remap(t, t0, t0 + d); if (p > 0 && p < 1) { im.uShockwaveProgress.value = p; im.uShockwaveStrength.value = s * (1 - p); K.setImpactTargetWorldPos(W.impact, at, cam); } };
  sw(T.gateDrop + 0.08, 0.55, 0.04, v3(0, 1, WC + 2)); sw(T.slam, 0.6, 0.07, v3(0, 1, 40)); sw(T.shove + 0.02, 0.55, 0.06, W.landPos.clone().add(v3(0, 3, 0))); sw(T.splash, 0.6, 0.05, W.splashAt);
  sw(T.fall[1], 0.45, 0.04, v3(GX, 0.5, WC - 6)); sw(T.land, 0.4, 0.03, W.landPos);
  im.uChroma.value = 0;   // no RGB split anywhere: it reads as a ghosted double image
  // 2D action overlay: focus lines on the crash-out and the shove, speed streaks on the sprint and the vault
  const afx = { focus: 0, streak: 0, impact: 0 };
  if (t > T.crash[0] && t < T.crash[1]) Object.assign(afx, { focus: 0.55, color: 'rgba(255,70,50,0.35)', cx: 0.5, cy: 0.42, inner: 0.75 });
  if (t > T.run[0] && t < T.land) Object.assign(afx, { streak: t < T.plant ? 0.6 : 0.85, angle: t < T.plant ? 0.0 : -0.9, streakColor: 'rgba(235,240,255,0.45)' });
  if (t > T.shove && t < T.shove + 0.4) Object.assign(afx, { focus: 0.8 * (1 - (t - T.shove) / 0.4), color: 'rgba(255,255,255,0.5)', cx: 0.5, cy: 0.42, inner: 0.6 });
  W.afx.set(t, afx);
  void impact; void sh;
  // glints: the padlock and the hinges as they snap on, the flags
  const gl = (i, at, t0, s) => { const a = t - t0, m = W.glints[i]; m.visible = a > 0 && a < 0.45; if (!m.visible) return; m.position.copy(at); const k = Math.sin(a / 0.45 * Math.PI); m.scale.setScalar(s * k); m.material.rotation = a * 4; m.material.opacity = k; };
  gl(0, v3(1.15, 4.1, HOUSE.front + 0.9), T.lock + 0.08, 3.2);
  W.bridge.updateMatrixWorld(true);
  gl(1, W.bridge.hinges[0].getWorldPosition(v3()).add(v3(0, 0.4, 0.2)), T.hinges + 0.06, 2.6);
  gl(2, W.bridge.hinges[1].getWorldPosition(v3()).add(v3(0, 0.4, 0.2)), T.hinges + 0.16, 2.6);
  gl(3, v3(0, HW + 1, WC + 2.6), T.gateDrop + 0.1, 7);
  // the pole tip's trail through the vault (actionfx weaponTrail: samples of the pole at past times)
  // (no pole trail: the user counts trails and after-images as ghosting)
}

// ?clipchk=1: a numeric clipping probe over the whole timeline (debug only): points inside every body part tested against
// the castle walls / merlons (analytic boxes), the gate leaves, the bridge and the other character's parts
function clipCheck() {
  const parts = (c) => { const L = []; c.root.traverse((o) => { if (o.isMesh && o.geometry && o.visible !== false) { o.geometry.computeBoundingBox(); L.push(o); } }); return L; };
  const vis = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const inBox = (q, b, m) => q.x > b.min.x + m && q.x < b.max.x - m && q.y > b.min.y + m && q.y < b.max.y - m && q.z > b.min.z + m && q.z < b.max.z - m;
  const walls = (q) => {
    if (q.z > 28.05 && q.z < 31.95 && q.y > 0.05 && q.y < HW - 0.05 && (Math.abs(q.x) > GATE + 0.05 || q.y > GATE_H + 0.05) && Math.abs(q.x) < 31.95) return 'wall';
    if (q.z > 30.85 && q.z < 31.95 && q.y > HW + 0.05 && q.y < HW + 2.55) { const r = ((q.x - 1) % 6 + 6) % 6; if (r < 1.2 || r > 4.8) return 'merlon'; }
    return null;
  };
  const obst = []; for (const root of [W.castle, W.bridge]) root.traverse((o) => { if (o.isMesh && o.geometry && !o.isInstancedMesh) { o.geometry.computeBoundingBox(); const sz = o.geometry.boundingBox.getSize(v3()); if (sz.x < 40 && sz.z < 40 && sz.y < 15) obst.push(o); } });
  const P1 = parts(W.you), P2 = parts(W.pal), inv = new THREE.Matrix4(), q = v3(), ql = v3(), hits = {};
  const test = (A, who, others) => {
    for (const m of A) {
      if (!vis(m)) continue;
      const b = m.geometry.boundingBox;
      for (let i = 0; i < 27; i++) {
        q.set(lerp(b.min.x, b.max.x, 0.2 + 0.3 * (i % 3)), lerp(b.min.y, b.max.y, 0.2 + 0.3 * ((i / 3 | 0) % 3)), lerp(b.min.z, b.max.z, 0.2 + 0.3 * (i / 9 | 0))).applyMatrix4(m.matrixWorld);
        let w = walls(q);
        if (!w) for (const o of others) { if (!vis(o)) continue; inv.copy(o.matrixWorld).invert(); ql.copy(q).applyMatrix4(inv); if (inBox(ql, o.geometry.boundingBox, 0.04)) { const bb = o.geometry.boundingBox, sz = bb.getSize(v3()), cw = bb.getCenter(v3()).applyMatrix4(o.matrixWorld); w = (o.userData.who || 'obj') + `[${sz.x.toFixed(1)}x${sz.y.toFixed(1)}x${sz.z.toFixed(1)} @${cw.x.toFixed(0)},${cw.y.toFixed(0)},${cw.z.toFixed(0)}]`; break; } }
        if (w) { const k = who + ':' + (m.name || m.parent?.name || 'part') + '>' + (w === 'wall' || w === 'merlon' ? w + `<${m.geometry.boundingBox.getSize(v3()).toArray().map((x) => x.toFixed(1)).join('x')} y${(q.y - m.parent.parent?.position?.y || 0).toFixed(0)} z${q.z.toFixed(1)}>` : w); (hits[k] = hits[k] || []).push(cur); break; }
      }
    }
  };
  P1.forEach((o) => (o.userData.who = '@you')); P2.forEach((o) => (o.userData.who = '@pal'));
  let cur = 0;
  for (let f = 0; f < 32 * 30; f++) {
    const t = f / 30; cur = t; const tq = Math.ceil(t * 60 - 1e-3) / 60;
    poseYou(t); posePal(t); W.scene.updateMatrixWorld(true); setAt(t, tq); poseYou(t); posePal(t); setAt(t, tq); W.scene.updateMatrixWorld(true);
    test(P1, 'you', [...obst, ...P2]); test(P2, 'pal', [...obst, ...P1]);
  }
  const rng = (ts) => { const r = []; let a0 = ts[0], pv = ts[0]; for (const x of ts.slice(1).concat([1e9])) { if (x - pv > 0.05) { r.push(a0 === pv ? a0.toFixed(2) : `${a0.toFixed(2)}-${pv.toFixed(2)}`); a0 = x; } pv = x; } return r.join(','); };
  const out = Object.entries(hits).map(([k, ts]) => `${k} {${rng([...new Set(ts)])}}`);
  if (!out.length) console.warn('CLIPCHK clean'); for (const o of out) console.warn('CLIPCHK ' + o);
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;   // the frame this (sub-)sample belongs to: on/off events use it
  let sh = shotAt(W.shots, t);
  applyEnv(ctx, ENV);
  poseYou(t); posePal(t); W.scene.updateMatrixWorld(true);
  setAt(t, tq);
  fx(t, tq);
  poseYou(t); posePal(t); setAt(t, tq); W.scene.updateMatrixWorld(true);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam, sh);
  colourAt(t);
  W.skyP.U.time.value = t;
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.shut[1], 0.25, 0.5), sk(T.gateDrop + 0.08, 0.4, 0.6), sk(T.slam, 0.45, 1.3), sk(T.shove, 0.4, 1.0), sk(T.splash, 0.35, 0.6), t > T.crash[0] && t < T.crash[1] ? 0.35 : 0, t > T.dig[0] && t < T.dig[1] + 0.3 ? 0.35 : 0);
  const flash = tq >= T.slam && tq < T.slam + 0.1 ? 0.18 * (1 - (t - T.slam) / 0.1) : 0;
  const steady = ['lock', 'hinges', 'clever'].includes(sh.name);
  // the shake is applied here, one offset per 60 fps frame (tq): stage.frame's own shake moves inside the shutter and smears the
  // motion-blur sub-frames into a doubled image (ghosting)
  if (shake > 0) { const L = sh.look.clone(), d = sh.pos.distanceTo(L) * 0.012 * shake; L.x += noise1(tq * 23) * d; L.y += noise1(tq * 19 + 5) * d; L.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: L }; }
  frame(ctx, t, sh, { steady, shake: 0, flash, flashColor: '#fff3da', shadowSpan: ['rise', 'moat', 'payoff'].includes(sh.name) ? 110 : 50, capT: t, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep781', { look: 'pro', avatars: [YOU, PAL] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.1; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1400px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'smirk', 'laugh', 'grin', 'angry', 'fury', 'scream', 'dizzy', 'terrified', 'sad', 'suspicious', 'blink']);
  await loadSet781();
  W.set = world(scene);
  W.cover = W.set.cover;
  W.cover.forEach((g) => { g.userData.p0 = g.position.clone(); });
  // the dig order: round the ring from the front (angle from +z), 0.06 s apart
  { const order = W.cover.map((g, i) => ({ i, a: ((Math.atan2(g.position.x, g.position.z) + Math.PI * 2) % (Math.PI * 2)) })).sort((a, b) => a.a - b.a); const td = []; order.forEach((o, k) => { td[o.i] = T.dig[0] + k * ((T.dig[1] - T.dig[0] - 0.35) / (order.length - 1)); }); W.digT = (i) => td[i]; }
  W.house = house(); scene.add(W.house);
  W.castle = castle(); scene.add(W.castle);
  W.castle.segs.forEach((s) => { s.group.updateMatrixWorld(true); s.box = new THREE.Box3().setFromObject(s.group); s.box.min.y = 0; });
  W.bridge = bridge(); scene.add(W.bridge);
  W.chains = [chainLine(60), chainLine(60)]; W.chains.forEach((c) => scene.add(c));
  W.lock = padlock(); W.lock.position.set(0.75, 3.55, HOUSE.front + 0.25); scene.add(W.lock);
  W.pole = pole(POLE_L); scene.add(W.pole);
  W.fish = piranhas(scene, 44, 1.15);
  W.hero = acProp('fish', 1.4); scene.add(W.hero);
  W.handFish = acProp('fish', 1.0); scene.add(W.handFish);
  W.fishSpot = fishSpot;
  W.tfire = [flames(scene, { seed: 3 }), flames(scene, { seed: 8 })];
  // sky: Ponlai clear-day plates (the FIGHT-001 set, six turns 60 degrees apart)
  const plates = [];
  for (let i = 0; i < 6; i++) { try { plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: 1 }); } catch { /* not made */ } }
  W.skyP = seaSky(scene, plates, { gain: 1.0, sea: '#6f8f5c', sky: '#7aa6d6' });
  // the cast
  U.skinGlow = 0.12;
  const c = makeCharacter({ avatar: YOU, alti: true, skin: '#f2c79a', caustic: false, scale: QS });
  scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); W.you = c; c.m = measure(c);
  const g = makeCharacter({ avatar: PAL, alti: true, skin: '#f6cfae', caustic: false, scale: QS });
  scene.add(g.root); g.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(g); W.pal = g; g.m = measure(g);
  U.skinGlow = 0.1;
  for (const ch of [c, g]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  // the vault: grip on the pole at t, release point, landing on the walkway, the fall's length, the splash point
  W.gripAt = (tt) => { const p = poleWorld(tt); return p.carried ? p.hp.clone() : p.base.clone().addScaledVector(p.dir, GRIP); };
  W.relPos = W.gripAt(T.release).add(HANG);
  W.landPos = v3(GX, HW, WC + 0.6);
  { const vy = 5, y0 = HW, dy = y0 - WATER; W.fallDur = (vy + Math.sqrt(vy * vy + 2 * G * dy)) / G; W.splashAt = v3(GX, WATER, W.landPos.z + 10 * W.fallDur); }
  W.palAt = (tt) => { posePal(tt); W.pal.root.updateMatrixWorld(true); return W.pal.root.position.clone(); };
  // effects
  W.smoke = smoke(scene, 260);
  W.splash = splashes(scene, 900, 14);
  W.dirt = splashes(scene, 500, 1, { color: '#6a4c30', emissive: '#000000', ei: 0, rough: 1, chunks: true });
  const tex = K.createVfxTextureAtlas(false);
  W.glints = [0, 1, 2, 3].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.starGlint, color: new THREE.Color(2.2, 2.0, 1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; scene.add(s); return s; });
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0011, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  for (const o of [W.you.root, W.pal.root, W.castle]) W.cm.keep(o);
  W.afx = installActionFX(ctx);
  window.__ep781 = { W, THREE, ctx, T };
  console.warn('ep781 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ you: c.m, pal: g.m, sxY: c.sx, sxP: g.sx, J: c.J, rel: W.relPos, fall: W.fallDur, splash: W.splashAt }));
  if (Q.get('clipchk')) clipCheck();
  return expose(ctx, renderAt, 20.9, T);
}
void GATE; void MO1;
