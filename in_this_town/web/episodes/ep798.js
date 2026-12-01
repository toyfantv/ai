// OddTilt remake: "How you invented the bowling pinsetter!" (YouTube Short ZbGN-8CujDo), 31.7 s, 9:16, on the reference's own audio.
// A neon bowling alley (engine/bowl798.js: the lane, the deck, the pit, the machines, code-built; Polyfork and Animal Crossing
// furniture dress the seating area). You are tired of bending over for your friend (he's in love with bowling): a sweep bar
// clears his fallen pins (Clever!) but takes the standing ones too; a frame lowers, grips the standing pins and lifts them
// (Genius!); a strike puts a pin by your ball, so a trigger in the pit sends your big balls back on their own belt; and a wheel
// scoops the pins and sets them in order. Now you don't have to bend over for your friend.
// Colour vs monochrome (engine/colormono.js): Clever! (you and the bar in colour), Genius! (colour bursting out of the frame),
// "balls." (a red world around you), "order." (colour bursting out of the ten set pins).
// AAA VFX (engine/vfxkit): two impact frames (the bar smashing the standing pins, the strike), shockwaves on the hits, speed
// lines on the rolling balls, focus lines on the reactions, pin chips; volumetric light cones over the deck, dust motes.
// Ghosting: every discrete change is decided on the frame's own time tq (the 60 fps frame a motion-blur sub-sample belongs to);
// the camera shake is applied here per frame, not inside stage.frame's shutter.
// Timings: build/ep798/timeline.json (tools/ep798/prep.py: the reference's word times).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { smoke } from '../engine/inventcar.js';
import { bits } from '../engine/meat790.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF721, pf } from '../engine/dryer721.js';
import { loadProp } from '../engine/acnh.js';
import { PIN_H, PIN_R, SP, ROW, BALL_R, LANE, FRAME, RET_X, SPOTS, pin, ball, alleySet, frameRig, sweepBar, pinDeck, trigger, pinWheel, hearts, motes, cone } from '../engine/bowl798.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const YOU = 'farm_ep38_eli', PAL = 'farm_kai';
const ENV = { ...DAY, ...P({ top: '#0d1026', horizon: '#1a1f3e', haze: '#1b1d38', sunColor: '#fff1dc', hemiSky: '#8fa0ff', hemiGround: '#3a2a4a' }),
  sunDir: v3(0.35, 0.85, 0.55), sunI: 2.4, sunDisc: 0, hemiI: 0.55, amb: 0.12, envI: 0.4, exposure: 1.0, bloom: 0.05, vig: 0, saturation: 1.16, contrast: 1.05,
  clarity: 0.3, bounce: 0.3, fogNear: 60, fogFar: 260, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep790) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.noBlink ? false : blinkAt(t, ph) }); }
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
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const nz = (x) => Math.sin(x * 1.7) * 0.6 + Math.sin(x * 3.1 + 1.3) * 0.4;
const head = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
// a bend: hips back and down, torso forward, knees soft (k 0..1)
function bend(c, k, knee = 0.35) {
  const m = c.m;
  c.torso.rotation.x = 1.05 * k;
  c.legs.forEach((l) => { l.rotation.x = -0.32 * k; }); c.knee.forEach((n) => { n.rotation.x = knee * 2 * k; });
  const drop = m.thigh * (1 - Math.cos(0.32 * k)) + m.shin * (1 - Math.cos(knee * k)) * 0.8;
  c.hips.position.y = (m.hip - drop) / QS;
  c.hips.position.z = -0.3 * k;
}
function sit(c, seatY) {
  c.legs.forEach((l) => { l.rotation.x = -1.5; }); c.knee.forEach((n) => { n.rotation.x = 1.5; });
  c.hips.position.y = (seatY + 0.32) / QS;
}

// ---- the timeline (the reference's word times) ----
const T = {
  pick: [0.55, 1.0], lift: [1.0, 1.7],
  hearts: [1.62, 2.36],
  barDown: [2.95, 3.45], sweep1: [3.55, 5.6], clever: 5.78, cleverEnd: 6.34, sweep2: [6.95, 8.15], barUp: [8.6, 9.3],
  deckDown: [10.14, 10.64], grip: 11.32, lift2: [12.62, 13.3], bar2Down: [12.95, 13.3], sweep3: [13.35, 14.5], genius: 13.8, geniusEnd: 14.6,
  roll: [14.72, 15.35], strike: 15.35, ballStop: 16.2, balls: 17.04, ballsEnd: 17.8,
  trigIn: [18.6, 18.95], toPlate: [19.05, 19.66], hit: 19.66, toHole: [19.8, 20.7],
  chan: [20.76, 21.88], rack: [21.88, 22.45],
  place: [23.0, 24.95], up: [25.0, 25.5],
  wheelIn: [25.55, 25.85], scoop0: 25.85, deckLow: [28.4, 28.56], set: 28.56, deckUp: [28.62, 28.95],
  sofa: 28.92, end: 31.68,
};
const OMEGA = 2 * Math.PI / 1.6;                 // the wheel: a cup at the bottom every 0.16 s
const scoopT = (k) => T.scoop0 + k * 0.16, topT = (k) => scoopT(k) + 0.8, slotT = (k) => topT(k) + 0.3;
const YP = v3(4.4, 0, -0.8);                     // you, on the capping beside the deck, facing -x
const DECK_UP = 4.6;                              // the frame's raised height (its bottom)
const WHEEL = { c: v3(0, 1.5, -8.0), R: 2.9 };
const HOLE = v3(-LANE.pitHW - 0.2, LANE.pitY + BALL_R, -6.6);
const PIT_Y = LANE.pitY + PIN_R;

// the frame's own time: on/off events key off it, never a sub-sample's
const after = (t0) => W.tq >= t0;

// ================= pins =================
const qUp = new THREE.Quaternion();
const qAxis = (d) => new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), d.clone().normalize());
function standAt(p, s) { p.visible = true; p.position.set(s.x, s.y ?? 0, s.z); p.quaternion.copy(qUp); }
function lieAt(p, c, d, y = PIN_R) { p.visible = true; const dn = d.clone().setY(0).normalize(); p.position.copy(c).setY(y).addScaledVector(dn, -PIN_H / 2); p.quaternion.copy(qAxis(dn)); }
// a lying pin's extent toward +z (the side the bar arrives from)
const extZ = (d) => { const dn = d.clone().setY(0).normalize(); return Math.abs(dn.z) * PIN_H / 2 + Math.abs(dn.x) * PIN_R; };
// a pushed pin's centre z, then its drop into the pit (to a slot) once past the deck's end
function pushedLie(p, c0, d, fz, slot, tumble = 0) {
  const e = extZ(d), cz = Math.min(c0.z, fz - e);
  const k = clamp((LANE.deckEnd - cz) / 0.9), kk = k * k * (3 - 2 * k);
  const c = v3(lerp(c0.x, slot.x, kk), 0, cz + (slot.z - LANE.deckEnd + 0.9) * 0 + (k > 0 ? lerp(0, slot.dz || 0, kk) : 0));
  const y = lerp(PIN_R, PIT_Y, Math.min(1, k * 1.35) ** 1.6);
  const dd = d.clone().applyAxisAngle(v3(0, 1, 0), tumble * kk);
  lieAt(p, c, dd, y);
  if (k > 0 && k < 1) p.rotateZ(Math.sin(k * Math.PI) * 0.5);
}

// rack 1: four standing (5, 7, 8, 10), five fallen in front, one in your hand
const R1S = [4, 6, 7, 9];
const R1F = [[-1.9, 0.6, 0.12], [-1.15, -0.2, -0.18], [-0.4, 0.9, 0.08], [0.35, 0.1, -0.1], [1.1, 0.75, 0.22]].map(([x, z, a]) => ({ c: v3(x, 0, z), d: v3(Math.sin(a), 0, Math.cos(a)) }));
const SLOTS1 = Array.from({ length: 9 }, (_, i) => v3(-2.75 + i * 0.69, 0, 0)).map((s, i) => Object.assign(s, { dz: (i % 2 ? -0.35 : 0.1) }));
// rack 2: four standing (2, 4, 6, 9), three fallen
const R2S = [1, 3, 5, 8];
const R2F = [[-1.8, 0.25, 0.05], [0.45, 0.6, 0.35], [1.95, -0.75, -0.06]].map(([x, z, a]) => ({ c: v3(x, 0, z), d: v3(Math.sin(a), 0, Math.cos(a)) }));
// the strike's pins land in the pit, here
// three rows across the pit, each pin lying across (x), so none overlaps another or the ball's path behind them (z < -6.1)
const PITS = Array.from({ length: 10 }, (_, i) => { const row = i < 4 ? 0 : i < 8 ? 1 : 2, col = i < 4 ? i : i < 8 ? i - 4 : i - 8, n = row < 2 ? 4 : 2;
  return { c: v3((col - (n - 1) / 2) * 1.62 + (row === 1 ? 0.2 : 0), 0, -4.75 - row * 0.55), d: v3(i % 2 ? 1 : -1, 0, (R(i) - 0.5) * 0.12) }; });

function barZ(t) {
  if (t < T.sweep1[0]) return 1.9;
  if (t < T.sweep2[0]) return lerp(1.9, -0.95, easeInOut(smooth(T.sweep1[0], T.sweep1[1], t)));
  if (t < T.bar2Down[0]) return lerp(-0.95, -4.45, smooth(T.sweep2[0], T.sweep2[1], t) ** 1.25);
  return lerp(1.9, -4.45, smooth(T.sweep3[0], T.sweep3[1], t));
}
function barY(t) {
  if (t < T.bar2Down[0] - 0.1) {
    if (t < T.barDown[0]) return 5.2;
    if (t < T.barUp[0]) return lerp(5.2, 0.03, easeOut(smooth(T.barDown[0], T.barDown[1], t)));
    return lerp(0.03, 5.2, easeInOut(smooth(T.barUp[0], T.barUp[1], t)));
  }
  return lerp(5.2, 0.03, easeOut(smooth(T.bar2Down[0], T.bar2Down[1], t)));
}
function deckY(t) {
  if (t < T.deckDown[0]) return DECK_UP + 0.6;
  if (t < T.roll[0]) {
    const gy = PIN_H - 0.5;
    if (t < T.lift2[0]) return lerp(DECK_UP + 0.6, gy, easeOut(smooth(T.deckDown[0], T.deckDown[1], t)));
    return lerp(gy, DECK_UP, easeInOut(smooth(T.lift2[0], T.lift2[1], t)));
  }
  if (t < T.deckLow[0]) return DECK_UP;
  if (t < T.deckUp[0]) return lerp(DECK_UP, 0.02, easeInOut(smooth(T.deckLow[0], T.deckLow[1], t)));
  return lerp(0.02, DECK_UP, easeInOut(smooth(T.deckUp[0], T.deckUp[1], t)));
}
// the bar's first hit on a standing pin (for the impact frame)
W.barHitT = (z) => { for (let t = T.sweep2[0]; t < T.sweep2[1]; t += 1 / 240) if (barZ(t) - 0.16 <= z + PIN_R) return t; return T.sweep2[1]; };

// a standing pin hit by the bar: topples back (-z) about its base, then is pushed and falls into the pit
function toppled(p, s, fz, tHit, t, slot) {
  if (t < tHit) { standAt(p, s); return; }
  const a = Math.PI / 2 * easeOut(clamp((t - tHit) / 0.22));
  const baseZ = Math.min(s.z, fz - PIN_R);
  if (a < Math.PI / 2 - 1e-3) { p.visible = true; p.position.set(s.x, PIN_R * Math.sin(a), baseZ); p.quaternion.setFromAxisAngle(v3(1, 0, 0), -a); return; }
  pushedLie(p, v3(s.x, 0, baseZ - PIN_H / 2 + 0.0), v3(0, 0, -1), fz, slot, 0.4);
}

// ball 1 (blue): the strike
function ball1At(t) {
  const b = W.ball1; b.visible = true;
  const rollZ = 22, hitZ = SPOTS[0].z + PIN_R + BALL_R;
  if (t < T.strike) { const u = (t - T.roll[0]) / (T.strike - T.roll[0]); return { p: v3(0.25, BALL_R, lerp(rollZ, hitZ, u)), s: lerp(rollZ, hitZ, u) }; }
  const end = v3(0.3, LANE.pitY + BALL_R, -6.55);
  if (t < T.ballStop) {
    const u = easeOut((t - T.strike) / (T.ballStop - T.strike)); const z = lerp(hitZ, end.z, u);
    const k = clamp((LANE.deckEnd - z) / 0.7);
    return { p: v3(lerp(0.25, end.x, u), lerp(BALL_R, end.y, k * k), z), s: hitZ - z + 0 };
  }
  if (t < T.toPlate[0]) return { p: end.clone(), s: hitZ - end.z };
  const plate = v3(1.5, end.y, -6.55);
  if (t < T.hit) { const u = smooth(T.toPlate[0], T.hit, t); const p = lp3(end, plate, u); return { p, s: hitZ - end.z + end.distanceTo(p) }; }
  const back = plate.clone().add(v3(-0.1, 0, 0.12));
  if (t < T.toHole[0]) { const u = easeOut((t - T.hit) / (T.toHole[0] - T.hit)); const p = lp3(plate, back, u); return { p, s: hitZ - end.z + end.distanceTo(plate) + plate.distanceTo(p) }; }
  if (t < T.chan[0]) { const u = smooth(T.toHole[0], T.toHole[1], t); const p = lp3(back, HOLE.clone().add(v3(-0.6, 0, 0)), u); return { p, s: 9 + back.distanceTo(p) }; }
  // the return channel, then the rack
  const cy = 0.2 + Math.sqrt(BALL_R * BALL_R - 0.3 * 0.3);
  if (t < T.rack[0]) { const u = (t - T.chan[0]) / (T.chan[1] - T.chan[0]); const z = lerp(-5, LANE.foul + 4.4, u); return { p: v3(RET_X, cy, z), s: 20 + z }; }
  const u = easeOut(smooth(T.rack[0], T.rack[1], t)); const z = lerp(LANE.foul + 4.4, W.rackZ[3], u);
  return { p: v3(RET_X, lerp(cy, W.rackY, smooth(0, 0.35, u)), z), s: 90 + z };
}

function pinsAt(t) {
  const P = W.pins; P.forEach((p) => { p.visible = false; p.quaternion.identity(); });
  let n = 0; const take = () => P[n++];
  const tq = W.tq;
  if (tq < 9.16) {   // rack 1
    const fz = barY(t) < 0.7 ? barZ(t) - 0.16 : 99;
    R1F.forEach((f, i) => pushedLie(take(), f.c, f.d, fz, SLOTS1[i], (i % 2 ? 1 : -1) * 0.8));
    R1S.forEach((si, i) => toppled(take(), SPOTS[si], fz, W.hit1[i], t, SLOTS1[5 + i]));
    // the pin in your hand (A), then gone (tossed out of shot)
    const p0 = take();
    if (tq < 2.36) {
      if (t < T.pick[1]) lieAt(p0, v3(1.95, 0, -1.25), v3(0, 0, 1));
      else { p0.visible = true; const h = W.handPos || v3(2.4, 2, -1.2); p0.position.copy(h).add(v3(0, -0.15, 0)); p0.quaternion.setFromAxisAngle(v3(0, 0, 1), lerp(Math.PI / 2, 0.3, smooth(T.lift[0], T.lift[1], t))); p0.position.y -= PIN_H * 0.62 * Math.cos(lerp(Math.PI / 2, 0.3, smooth(T.lift[0], T.lift[1], t))); }
    }
  } else if (tq < T.roll[0]) {   // rack 2 (+ rack 1's pins in the pit)
    SLOTS1.forEach((s, i) => lieAt(take(), v3(s.x, 0, -5.25 + s.dz), v3(Math.sin(i * 2.1), 0, Math.cos(i * 2.1)), PIT_Y));
    const gy = deckY(t);
    R2S.forEach((si) => { const p = take(); const s = SPOTS[si]; const lifted = after(T.lift2[0]) ? gy - (PIN_H - 0.5) : 0; standAt(p, { x: s.x, y: Math.max(0, lifted), z: s.z }); });
    const fz = t > T.bar2Down[0] && barY(t) < 0.7 ? barZ(t) - 0.16 : 99;
    R2F.forEach((f, i) => pushedLie(take(), f.c, f.d, fz, v3(-1.9 + i * 1.9, 0, 0).add({ dz: -0.9 }), 0.6));
  } else if (tq < T.place[0] - 0.14) {   // a full rack, the strike, the pins in the pit
    SPOTS.forEach((s, i) => {
      const p = take(), a = t - (T.strike + Math.abs(s.x) * 0.012 - s.z * 0.025);
      if (a < 0) { standAt(p, s); return; }
      const end = PITS[i], dur = 0.62 + R(i) * 0.25, u = clamp(a / dur);
      const c = lp3(v3(s.x, 0, s.z - PIN_H / 2 * 0), end.c, easeOut(u));
      const y = lerp(PIN_H / 2, PIT_Y, u * u) + 2.4 * Math.sin(u * Math.PI) * (0.5 + R(i + 2) * 0.5);
      if (u < 1) {
        p.visible = true; p.position.copy(c).setY(y);
        p.quaternion.setFromEuler(new THREE.Euler(-(4 + R(i) * 5) * u * (1 - 0.25 * u), (R(i + 1) - 0.5) * 6 * u, (R(i + 4) - 0.5) * 7 * u));
        p.quaternion.slerp(qAxis(end.d).multiply(new THREE.Quaternion()), smooth(0.75, 1, u));
        // re-centre: the group origin is the base; c is the pin's middle
        const off = v3(0, PIN_H / 2, 0).applyQuaternion(p.quaternion); p.position.sub(off);
      } else lieAt(p, end.c, end.d, PIT_Y);
    });
  } else if (tq < T.wheelIn[0]) {   // K: the deck by hand: seven standing, one going in by hand; the strike's pins in the pit
    [0, 1, 2, 3, 4, 6, 7].forEach((si) => standAt(take(), SPOTS[si]));
    PITS.forEach((e) => lieAt(take(), e.c, e.d, PIT_Y));
    const p = take();
    if (t < T.place[1]) { p.visible = true; const h = W.handPos || v3(2.4, 2, -3); p.position.copy(h).add(v3(0, -PIN_H * 0.66, 0)); p.quaternion.identity(); p.position.y = Math.max(0, p.position.y); }
    else standAt(p, SPOTS[9]);
  } else {   // L: the wheel scoops the strike's pins one by one and drops them into the frame
    const dy = deckY(t);
    PITS.forEach((e, k) => {
      const p = take(), ts = scoopT(k), tt = topT(k), tsl = slotT(k), s = SPOTS[k];
      const pick = v3(0, PIT_Y + 0.05, WHEEL.c.z + 0.05);
      if (t < ts - 0.5) { lieAt(p, e.c, e.d, PIT_Y); return; }
      if (t < ts) { const u = smooth(ts - 0.5, ts, t); lieAt(p, lp3(e.c, pick.clone().setY(0), u), lp3(e.d, v3(1, 0, 0), u), PIT_Y); return; }
      if (t < tt) {   // in its cup: the cup's world matrix
        const cup = W.wheel.cups[k]; W.wheel.updateMatrixWorld(true);
        p.visible = true; const m = cup.matrixWorld; p.position.set(-PIN_H / 2, 0.42, 0).applyMatrix4(m);
        p.quaternion.setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 0, 1), -Math.PI / 2)); return;
      }
      const slotP = v3(s.x, dy, s.z);
      if (t < tsl) {   // down the chute into its hole
        const u = smooth(tt, tsl, t), top = WHEEL.c.clone().add(v3(0, WHEEL.R - 0.5, 0));
        p.visible = true; p.position.copy(lp3(top, slotP, u)).add(v3(0, 1.2 * Math.sin(u * Math.PI), 0));
        p.quaternion.setFromAxisAngle(v3(0, 0, 1), lerp(-Math.PI / 2, 0, easeOut(u))); return;
      }
      standAt(p, { x: s.x, y: after(T.set) ? 0 : Math.max(0, dy), z: s.z });
    });
  }
}

// ================= you =================
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true;
  const tq = W.tq, s = W.ws, o = 1 - s;
  let pos = YP.clone(), yaw = -Math.PI / 2, hand = null, other = null, fc = 'neutral', look = v3(0, 1.2, -1.5), lean = 0, poleS = null, poleO = null;
  c.hips.position.z = 0;
  { // place first: every hand target below is in the character's own frame
    const [p0, y0] = tq < 2.36 ? [v3(3.0, 0, -1.25), -Math.PI / 2] : tq >= T.sofa ? [W.seatYou.clone(), Math.PI] : tq >= T.wheelIn[0] ? [YP.clone(), -Math.PI / 2] : tq >= T.place[0] - 0.14 ? [v3(3.3, 0, -3.12), -Math.PI / 2] : tq >= T.trigIn[0] ? [v3(RET_X + 1.9, 0, LANE.foul + 9.4), Math.PI + 0.25] : [YP.clone(), -Math.PI / 2];
    pos = p0; yaw = y0; place(c, pos, yaw); c.root.updateMatrixWorld(true); }
  if (tq < 2.36) {                                  // A: bending over for a fallen pin
    pos = v3(3.0, 0, -1.25);
    const k = smooth(0, 0.45, t) * (1 - 0.55 * smooth(T.lift[0], T.lift[1], t));
    bend(c, 0.6 + 0.4 * k, 0.5);
    const pinC = v3(1.95, 0.35, -1.25);
    hand = t < T.pick[1] ? lp3(side(c, s, 0.9, 2.0, 1.0), pinC, smooth(T.pick[0], T.pick[1], t)) : lp3(pinC, side(c, s, 0.8, 2.7, 1.4), smooth(T.lift[0], T.lift[1], t));
    fc = t < T.pick[1] ? 'sad' : 'bored'; look = pinC;
  } else if (tq < 9.16 || (tq >= 9.16 && tq < T.roll[0])) {   // C..G: beside the deck
    const tt = t;
    if (tt < T.clever - 0.12) {                      // hands on hips, watching the bar
      hand = side(c, s, 1.05, 2.55, 0.15); other = side(c, o, 1.05, 2.55, 0.15); poleS = v3(0, 0, 0).add(side(c, s, 3, 3, -1).sub(c.root.position)); poleO = side(c, o, 3, 3, -1).sub(c.root.position);
      fc = tt < 4.0 ? 'focused' : 'smug'; look = v3(0, 0.6, barZ(tt));
    } else if (tt < T.cleverEnd + 0.25) {            // Clever!: a flex
      const k = easeOut(smooth(T.clever - 0.12, T.clever + 0.1, tt));
      hand = lp3(side(c, s, 1.05, 2.55, 0.15), side(c, s, 1.25, 4.9, 0.35), k); other = side(c, o, 1.05, 2.55, 0.15);
      poleS = side(c, s, 3, 3.5, 0.5).sub(c.root.position); poleO = side(c, o, 3, 3, -1).sub(c.root.position);
      fc = 'smug'; look = W.camPos ? W.camPos.clone() : v3(0, 4, 3); lean = -0.06;
    } else if (tt < 7.3) {                           // the bar starts again: watching, uneasy
      hand = side(c, s, 0.95, 2.4, 0.3); other = side(c, o, 0.95, 2.4, 0.3);
      fc = 'nervous'; look = v3(0, 0.8, -2.2);
    } else if (tt < T.deckDown[0] - 0.3) {           // the standing pins go too: hands on his head
      const k = easeOut(smooth(W.hit1[0] + 0.02, W.hit1[0] + 0.25, tt));
      const hp = head(c);
      hand = lp3(side(c, s, 0.95, 2.4, 0.3), hp.clone().add(side(c, s, 0.55, 0, 0).sub(c.root.position)).add(v3(0, 0.45, 0)), k);
      other = lp3(side(c, o, 0.95, 2.4, 0.3), hp.clone().add(side(c, o, 0.55, 0, 0).sub(c.root.position)).add(v3(0, 0.45, 0)), k);
      poleS = side(c, s, 3, 3, 0.3).sub(c.root.position); poleO = side(c, o, 3, 3, 0.3).sub(c.root.position);
      fc = tt < W.hit1[0] ? 'nervous' : 'shocked'; look = v3(0, 0.5, -3.6); lean = -0.05;
    } else if (tt < T.genius - 0.15) {               // the frame: a little point at it, then watching
      const pt = smooth(10.0, 10.3, tt) * (1 - smooth(11.4, 11.7, tt));
      hand = lp3(side(c, s, 0.95, 2.4, 0.3), side(c, s, 1.0, 4.1, 2.0), pt); other = side(c, o, 0.95, 2.4, 0.3);
      fc = tt < T.grip ? 'focused' : 'surprised'; look = v3(0, deckY(tt), -1.5);
    } else {                                         // Genius!: both arms up
      const k = easeOut(smooth(T.genius - 0.15, T.genius + 0.08, tt)), wob = Math.sin(tt * 16) * 0.12;
      hand = lp3(side(c, s, 0.95, 2.4, 0.3), side(c, s, 1.6, 6.3 + wob, 0.4), k); other = lp3(side(c, o, 0.95, 2.4, 0.3), side(c, o, 1.6, 6.3 - wob, 0.4), k);
      poleS = side(c, s, 3, 3, -0.8).sub(c.root.position); poleO = side(c, o, 3, 3, -0.8).sub(c.root.position);
      fc = 'laugh'; look = W.camPos ? W.camPos.clone() : v3(0, 4, 3); lean = -0.08;
    }
  } else if (tq < T.trigIn[0]) {                    // H: the ball in the pit with his pins: "balls."
    const k = easeOut(smooth(T.balls - 0.1, T.balls + 0.12, t));
    const hp = head(c);
    hand = lp3(side(c, s, 0.95, 2.4, 0.3), hp.clone().add(side(c, s, 0.66, -0.6, 0.55).sub(c.root.position)), k);
    other = lp3(side(c, o, 0.95, 2.4, 0.3), hp.clone().add(side(c, o, 0.66, -0.6, 0.55).sub(c.root.position)), k);
    poleS = side(c, s, 3, -2.5, 0.2).sub(c.root.position); poleO = side(c, o, 3, -2.5, 0.2).sub(c.root.position);
    fc = t < T.balls ? 'nervous' : 'terrified'; look = t < T.balls ? v3(0, -1, -6) : (W.camPos ? W.camPos.clone() : v3(0, 4, 3)); lean = -0.08 * k;
  } else if (tq < T.place[0] - 0.14) {              // J: at the ball return, cheering
    pos = v3(RET_X + 1.9, 0, LANE.foul + 9.4); yaw = Math.PI + 0.25;
    const k = easeOut(smooth(T.rack[0] - 0.1, T.rack[0] + 0.15, t)), wob = Math.sin(t * 15) * 0.12;
    hand = lp3(side(c, s, 0.95, 2.4, 0.3), side(c, s, 1.6, 6.3 + wob, 0.4), k); other = lp3(side(c, o, 0.95, 2.4, 0.3), side(c, o, 1.6, 6.3 - wob, 0.4), k);
    poleS = side(c, s, 3, 3, -0.8).sub(c.root.position); poleO = side(c, o, 3, 3, -0.8).sub(c.root.position);
    fc = k > 0.2 ? 'laugh' : 'happy'; look = v3(RET_X, 1.2, LANE.foul + 5.8);
  } else if (tq < T.wheelIn[0]) {                   // K: setting a pin by hand
    pos = v3(3.3, 0, -3.12); yaw = -Math.PI / 2;
    const k = smooth(T.place[0], T.place[0] + 0.5, t) * (1 - smooth(T.up[0], T.up[1], t));
    bend(c, k);
    const spot = v3(SPOTS[9].x, PIN_H * 0.66, SPOTS[9].z);
    const hold = side(c, s, 0.8, 2.9, 1.3);
    hand = t < T.place[1] ? lp3(hold, spot, easeInOut(smooth(T.place[0] + 0.2, T.place[1], t))) : lp3(spot, side(c, s, 0.95, 2.4, 0.3), smooth(T.up[0], T.up[1], t));
    fc = t < T.up[0] ? 'sad' : 'bored'; look = spot;
  } else if (tq < T.sofa) {                         // L: watching the machine (mostly off screen)
    hand = side(c, s, 1.05, 2.55, 0.15); other = side(c, o, 1.05, 2.55, 0.15);
    poleS = side(c, s, 3, 3, -1).sub(c.root.position); poleO = side(c, o, 3, 3, -1).sub(c.root.position);
    fc = 'surprised'; look = v3(0, 2, -7);
  } else {                                          // M: on the sofa, hands behind his head
    pos = W.seatYou.clone(); yaw = Math.PI;
    sit(c, W.seatY);
    const cheer = 1 - smooth(29.4, 29.75, t);
    const behind = (sd) => side(c, sd, 1.35, W.seatY + 2.35, -0.95);
    hand = lp3(behind(s), side(c, s, 1.3, 5.2, 0.6), cheer * easeOut(smooth(T.sofa - 0.05, T.sofa + 0.15, t)));
    other = lp3(behind(o), side(c, o, 1.3, 5.2, 0.6), cheer * easeOut(smooth(T.sofa - 0.05, T.sofa + 0.15, t)));
    poleS = side(c, s, 1, -3, -1).sub(c.root.position); poleO = side(c, o, 1, -3, -1).sub(c.root.position);
    fc = cheer > 0.5 ? 'laugh' : 'smug'; look = W.camPos ? W.camPos.clone() : v3(0, 3, 60); lean = -0.12 * (1 - cheer);
  }
  place(c, pos, yaw);
  if (lean) c.torso.rotation.x += lean;
  c.root.updateMatrixWorld(true);
  if (hand) reach(c, s, hand, poleS || v3(c.sx[s] * 0.6, -1, -0.2)); else c.arms[s].rotation.z = 0.1 * c.sx[s];
  if (other) reach(c, o, other, poleO || v3(c.sx[o] * 0.6, -1, -0.2)); else c.arms[o].rotation.z = 0.1 * c.sx[o];
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.2);
  c.root.updateMatrixWorld(true);
  W.handPos = c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0));
}

// ================= your friend =================
function posePal(t) {
  const c = W.pal; rs(c);
  const tq = W.tq, s = W.ps, o = 1 - s;
  let pos = v3(0.45, 0, LANE.foul + 1.2), yaw = Math.PI, hand = null, other = null, fc = 'flirty', look = null, poleS = null, poleO = null;
  c.root.visible = true;
  if (tq >= T.sofa) { pos = W.seatPal.clone(); }
  place(c, pos, yaw); c.root.updateMatrixWorld(true);
  if (tq < T.sofa) {
    // holding his ball at his chest, swooning (A..L: far away at the foul line)
    const sway = Math.sin(t * 3.2) * 0.06;
    hand = side(c, s, 0.55, 3.2, 1.05); other = side(c, o, 0.55, 3.2, 1.05);
    poleS = side(c, s, 3, -1.5, -0.5).sub(c.root.position); poleO = side(c, o, 3, -1.5, -0.5).sub(c.root.position);
    c.torso.rotation.z = sway; c.neck.rotation.z = -sway * 1.6;
    look = W.camPos ? W.camPos.clone() : null; fc = 'flirty';
  } else {
    pos = W.seatPal.clone(); sit(c, W.seatY); place(c, pos, yaw); c.root.updateMatrixWorld(true);
    hand = side(c, s, 1.0, W.seatY + 0.55, 1.05); other = side(c, o, 1.0, W.seatY + 0.55, 1.05);
    poleS = side(c, s, 3, -1.5, -0.5).sub(c.root.position); poleO = side(c, o, 3, -1.5, -0.5).sub(c.root.position);
    fc = t > 29.6 ? 'happy' : 'flirty'; look = head(W.you);
  }
  place(c, pos, yaw); c.root.updateMatrixWorld(true);
  reach(c, s, hand, poleS); reach(c, o, other, poleO);
  if (look) lookAtP(c, look, 0.7);
  face(c, fc, t, 0.6);
  c.root.updateMatrixWorld(true);
  // his ball between his hands
  const a = c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0)), b = c.elbow[o].localToWorld(v3(0, -c.J.fa * 0.93, 0));
  W.palBall = a.clone().lerp(b, 0.5).add(c.root.localToWorld(v3(0, 0, 0.25)).sub(c.root.position));
}

// ================= props over time =================
function propsAt(t) {
  const tq = W.tq;
  W.bar.pose(barZ(t), barY(t)); W.bar.visible = tq < T.roll[0];
  W.deck.pose(deckY(t), tq >= T.grip && tq < T.roll[0] ? smooth(T.grip - 0.08, T.grip + 0.06, t) : tq >= T.deckLow[1] - 0.05 && tq < T.deckUp[0] + 0.05 ? 1 : 0);
  // the trigger: pops in, swings back on the hit
  const ap = tq >= T.trigIn[0] ? (() => { const a = t - T.trigIn[0]; return a < 0.18 ? easeOut(a / 0.18) * 1.15 : 1 + 0.15 * Math.exp(-(a - 0.18) * 12) * Math.cos((a - 0.18) * 28); })() : 0;
  const sw = tq >= T.hit ? Math.sin(Math.min(1, (t - T.hit) / 0.12) * Math.PI / 2) * 0.85 * Math.exp(-Math.max(0, t - T.hit - 0.12) * 3) : 0;
  W.trig.pose(ap, sw);
  // the wheel: builds in, then turns (a cup at the bottom every 0.16 s)
  const wa = tq >= T.wheelIn[0] && tq < T.sofa ? (() => { const a = t - T.wheelIn[0]; return a < 0.25 ? easeOut(a / 0.25) * 1.08 : 1 + 0.08 * Math.exp(-(a - 0.25) * 10) * Math.cos((a - 0.25) * 24); })() : 0;
  W.wheel.pose(wa, -OMEGA * (t - T.scoop0));
  // balls
  const b1 = W.ball1;
  if (tq < T.roll[0] || tq >= T.place[0] - 0.14) {
    b1.visible = tq < T.sofa && tq < T.roll[0] && !!W.palBall;
    if (b1.visible) { b1.position.copy(W.palBall); b1.rotation.set(0.3, 0.4, 0); }
  } else { const st = ball1At(t); b1.visible = true; b1.position.copy(st.p); const ax = v3(1, 0, 0); b1.quaternion.setFromAxisAngle(ax, -st.s / BALL_R); }
  // the rack's balls
  W.rackBalls.forEach((b) => { b.visible = true; });
  pinsAt(t);
}

// ================= particles =================
function particles(t) {
  const bl = [], sl = [];
  const burst = (t0, n, at, sp0, col, size, floor, seed, up = 1.4) => { if (t < t0 || t > t0 + 1.3) return; for (let j = 0; j < n; j++) { const a = R(seed + j) * 6.283, e = 0.35 + R(seed + j + 50) * 0.9; bl.push({ t0, pos: at.clone(), vel: v3(Math.cos(a) * sp0 * Math.cos(e), sp0 * Math.sin(e) * up, Math.sin(a) * sp0 * Math.cos(e)), dur: 1.2, size, color: col[j % col.length], floor }); } };
  // chips where the bar meets the standing pins, the strike, the trigger, the set
  W.hit1.forEach((h, i) => burst(h, 8, v3(SPOTS[R1S[i]].x, 0.9, SPOTS[R1S[i]].z + 0.2), 3.2, ['#ffffff', '#f6e7c8', '#d8202e'], 0.9, 0.02, 200 + i * 13));
  burst(T.strike, 26, v3(0.2, 0.9, 0.3), 5.5, ['#ffffff', '#fff3d6', '#d8202e', '#9fd0ff'], 1.0, 0.02, 400);
  burst(T.hit, 14, v3(1.5, LANE.pitY + 0.6, -6.75), 3.5, ['#ffd23f', '#ffffff', '#fff0a0'], 0.8, LANE.pitY + 0.02, 600);
  W.bits.set(t, bl);
  // dust where things land: the pit after the sweeps and the strike, the frame on the deck
  const puff = (t0, at, n, seed, col = '#d9d2c4', sz = 1.2) => { for (let j = 0; j < n; j++) sl.push({ t0: t0 + R(seed + j) * 0.12, pos: at.clone().add(v3((R(seed + j + 7) - 0.5) * 3.5, 0.15, (R(seed + j + 11) - 0.5) * 0.8)), vel: v3((R(seed + j + 3) - 0.5) * 3, 0.8 + R(seed + j + 5), (R(seed + j + 9) - 0.5) * 2), size: sz, dur: 1.1, color: col, alpha: 0.35 }); };
  puff(T.sweep2[1] - 0.25, v3(0, LANE.pitY, -5.2), 10, 800);
  puff(T.strike + 0.5, v3(0, LANE.pitY, -5.2), 14, 900);
  puff(T.set, v3(0, 0, -1.5), 10, 1000, '#ffffff', 1.4);
  W.smoke.set(t, sl);
}

// ================= shots =================
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  // A: bending over for his pins (from behind, the deck beyond)
  add('bend', 0, (u) => ({ pos: v3(-1.9 + u * 0.3, 4.4, 6.6 - u * 0.5), look: v3(2.6, 1.6, -1.3), fov: 50 }));
  // B: your friend at the foul line, swooning over his ball
  add('friend', 1.62, (u) => ({ pos: v3(0.7, 4.4, LANE.foul - 6.8 + u * 0.6), look: v3(0.45, 3.9, LANE.foul + 1.2), fov: 44 }));
  // C: over your shoulder: the bar lowers and sweeps
  add('bar', 2.36, (u) => ({ pos: v3(10.6 - u * 0.6, 6.8, 8.0 - u * 0.6), look: v3(-0.2, 1.0, -1.4), fov: 52 }));
  // D: Clever! (from the deck: you flex)
  add('clever', T.clever - 0.12, (u) => ({ pos: v3(-2.6 + u * 0.3, 4.2, 5.0 - u * 0.3), look: v3(4.3, 3.2, -0.8), fov: 46 }));
  // E: wide from the lane: the bar takes the standing pins too
  add('sweep', T.cleverEnd, (u) => ({ pos: v3(1.6, 3.4, 9.0 - u * 0.8), look: v3(1.2, 1.0, -2.0), fov: 48 }));
  // F1: the frame lowers (over your shoulder)
  add('frame', 9.16, (u) => ({ pos: v3(5.6 - u * 0.5, 1.9, 9.0 - u * 0.6), look: v3(0.2, 2.0, -1.6), fov: 56 }));
  // F2: closer: the grippers grip and lift
  add('grip', 11.1, (u) => ({ pos: v3(3.4 - u * 0.4, 1.0 + u * 1.0, 4.6 - u * 0.3), look: v3(0, 1.3 + u * 1.4, -1.8), fov: 54 }));
  // F3: the standing pins lifted clear, the bar sweeps under them
  add('lifted', 12.95, (u) => ({ pos: v3(1.8, 3.0, 9.0 - u * 0.4), look: v3(0.4, 1.9, -2.0), fov: 50 }));
  // G: Genius! (you cheer; the bar sweeps behind you)
  add('genius', T.genius - 0.15, (u) => ({ pos: v3(-2.4 + u * 0.3, 4.3, 5.6 - u * 0.3), look: v3(4.2, 3.4, -0.8), fov: 50 }));
  // H1: down the lane behind the ball: the strike
  add('roll', T.roll[0], (u) => ({ pos: v3(1.4, 2.1 - u * 0.4, 15.5 - u * 3), look: v3(0, 0.8, -1.0), fov: 42 }));
  // H2: the pit from above: his pins all round your ball
  add('pit', T.strike + 0.42, (u) => ({ pos: v3(1.8, 3.7 - u * 0.3, -3.2 - u * 0.2), look: v3(0.2, -1.3, -5.9), fov: 52 }));
  // H3: "balls." (you)
  add('balls', T.balls - 0.06, (u) => ({ pos: v3(-1.6, 4.0, 4.4 - u * 0.4), look: v3(4.3, 3.3, -0.8), fov: 46 }));
  // I: the pit: the trigger, your ball hits it and rolls out
  add('trigger', T.ballsEnd, (u) => ({ pos: v3(3.2 - u * 0.4, 4.2, -1.8 - u * 0.3), look: v3(-0.3, -1.0, -6.7), fov: 54 }));
  // J1: riding along the return channel behind the ball
  add('channel', T.chan[0], (u, t) => { const z = lerp(-5, LANE.foul + 4.4, clamp((t - T.chan[0]) / (T.chan[1] - T.chan[0]))); return { pos: v3(RET_X + 1.0, 1.9, z - 3.6), look: v3(RET_X, 0.4, z + 2.2), fov: 54 }; });
  // J2: the rack: your ball rolls home (you cheer behind it)
  add('rack', T.rack[0] - 0.02, (u) => ({ pos: v3(RET_X - 3.0, 3.2, LANE.foul + 2.0 + u * 0.4), look: v3(RET_X + 0.8, 2.4, LANE.foul + 7.5), fov: 52 }));
  // K: the pins by hand again
  add('byhand', 22.86, (u) => ({ pos: v3(-3.0 + u * 0.3, 2.1, -0.4 - u * 0.3), look: v3(2.6, 2.3, -3.0), fov: 54 }));
  // L1: wide: the wheel builds in and turns
  add('machine', 25.54, (u) => ({ pos: v3(0.8, 4.4, 8.4 - u * 0.8), look: v3(0, 1.6, -5.4), fov: 58 }));
  // L2: the wheel: cups scoop the pins up
  add('wheel', 26.82, (u) => ({ pos: v3(3.6 - u * 0.4, 2.6 + u * 1.4, -2.4 - u * 0.3), look: v3(0, 1.6 + u * 0.8, -8.0), fov: 54 }));
  // L3: the frame sets ten pins in order
  add('order', 28.12, (u) => ({ pos: v3(2.4, 3.8 - u * 0.4, 7.0 - u * 0.5), look: v3(0, 1.7, -1.6), fov: 50 }));
  // M: the sofa: hands behind your head
  add('sofa', T.sofa, (u) => ({ pos: v3(0.6 - u * 0.3, 4.1, W.seatYou.z - 12.8 + u * 1.2), look: v3(0.3, 2.9, W.seatYou.z), fov: 48 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ================= colour vs monochrome =================
function colourAt(t) {
  const cm = W.cm, tq = W.tq;
  if (tq >= T.clever && tq < T.cleverEnd) return cm.set({ mono: 1, contrast: 1.3, only: [W.you.root, W.bar], keepSat: 1.35 });
  if (tq >= T.genius && tq < T.geniusEnd) {
    const b = { at: v3(0, deckY(t) + 0.2, -1.5), r: 1.8 * easeOut(clamp((t - T.genius) / 0.5)), soft: 0.12, ring: 0.4, ringColour: '#9fe8ff' };
    return cm.set({ mono: 1, contrast: 1.25, only: [W.you.root, W.deck], keepSat: 1.35, burst: b });
  }
  if (tq >= T.balls && tq < T.ballsEnd) return cm.set({ mono: 0.85, tint: '#ff5a5a', tintAmt: 0.75, contrast: 1.2, only: [W.you.root], keepSat: 1.15 });
  if (tq >= T.set && tq < T.sofa) {
    const b = { at: v3(0, 0.8, -1.5), r: 1.9 * easeOut(clamp((t - T.set) / 0.36)), soft: 0.12, ring: 0.45, ringColour: '#ffe08a' };
    return cm.set({ mono: 1, contrast: 1.25, only: [...W.pins.slice(0, 10), W.deck], keepSat: 1.3, burst: b });
  }
  return cm.set({ mono: 0 });
}

function vfx(t, cam) {
  const im = W.impact.uniforms, tq = W.tq; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  // two impact frames (2 frames at 60 fps each), held for the whole frame
  const h0 = Math.ceil(W.hit1[0] * 60) / 60, s0 = Math.ceil(T.strike * 60) / 60;
  if (tq >= h0 && tq < h0 + 2 / 60) { im.uImpactMode.value = 1; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, v3(SPOTS[R1S[0]].x, 0.9, SPOTS[R1S[0]].z), cam); }
  if (tq >= s0 && tq < s0 + 2 / 60) { im.uImpactMode.value = 3; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, v3(0.2, 0.8, 0.3), cam); }
  const sw = (t0, d, s, at) => { const p = K.remap(t, t0, t0 + d); if (p > 0 && p < 1) { im.uShockwaveProgress.value = p; im.uShockwaveStrength.value = s * (1 - p); K.setImpactTargetWorldPos(W.impact, at, cam); } };
  sw(W.hit1[0], 0.45, 0.03, v3(0, 0.9, -2.1)); sw(T.strike, 0.55, 0.035, v3(0.2, 0.8, 0.3)); sw(T.hit, 0.45, 0.03, v3(1.5, LANE.pitY + 0.6, -6.8)); sw(T.set, 0.5, 0.025, v3(0, 0.8, -1.5));
  im.uChroma.value = 0;
  // anime lines (an overlay, decided on the frame's time)
  const sh = W.shotName;
  const streak = sh === 'channel' ? 0.85 : sh === 'roll' && tq < T.strike ? 0.55 : 0;
  const focus = sh === 'genius' ? 0.75 * (1 - smooth(14.3, 14.7, tq)) : sh === 'balls' && tq >= T.balls ? 0.85 * (1 - smooth(17.5, 17.8, tq)) : sh === 'clever' ? 0.55 : sh === 'sofa' && tq < 29.4 ? 0.4 : 0;
  W.afx.set(tq, { streak, angle: sh === 'channel' ? Math.PI / 2 : 1.45, focus, cx: sh === 'sofa' ? 0.5 : 0.5, cy: 0.42 });
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60; W.tq = tq;
  applyEnv(ctx, ENV);
  let sh = shotAt(W.shots, t); W.shotName = sh.name; W.camPos = sh.pos;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  // poses: you (your hand carries pins), your friend (his ball), then the props
  poseYou(t); posePal(t); propsAt(t); W.scene.updateMatrixWorld(true);
  poseYou(t); propsAt(t); particles(t); W.scene.updateMatrixWorld(true);
  W.hearts.set(t, T.hearts[0], T.hearts[1], head(W.pal).add(v3(0, 0.6, 0)));
  W.motes.set(t); W.motes2.set(t);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, cam);
  colourAt(t);
  // shake, one offset per 60 fps frame
  const sk = (a, d, s) => (tq > a && tq < a + d ? s * (1 - (tq - a) / d) : 0);
  const shake = Math.max(sk(W.hit1[0], 0.35, 0.8), sk(T.strike, 0.45, 1.2), sk(T.hit, 0.3, 0.6), sk(T.set, 0.3, 0.5), sk(T.deckDown[1], 0.2, 0.3), sk(T.genius, 0.25, 0.35));
  if (shake > 0) { const L = sh.look.clone(), d = sh.pos.distanceTo(L) * 0.012 * shake; L.x += nz(tq * 23) * d; L.y += nz(tq * 19 + 5) * d; L.z += nz(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: L }; }
  const flash = tq >= T.strike && tq < T.strike + 0.08 ? 0.16 : tq >= T.set && tq < T.set + 0.08 ? 0.12 : 0;
  const steady = ['grip', 'pit', 'trigger', 'channel', 'order', 'wheel'].includes(sh.name);
  frame(ctx, t, sh, { steady, shake: 0, flash, flashColor: '#fff6e0', shadowSpan: 40, capT: t, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep798', { look: 'pro', avatars: [YOU, PAL] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.1; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1400px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'sad', 'bored', 'focused', 'smug', 'nervous', 'shocked', 'surprised', 'laugh', 'terrified', 'happy', 'flirty']);
  await loadPF721(['neon-sign-pylon-dcc03c', 'bar-stool-0de3c8', 'potted-shrub-43bd21', 'neon-window-sign-92a889']);
  scene.background = new THREE.Color('#1b1d38');
  W.set = alleySet(scene);
  W.frame = frameRig(scene); W.bar = sweepBar(scene); W.deck = pinDeck(scene); W.trig = trigger(scene); W.wheel = pinWheel(scene, WHEEL.R);
  W.trig.position.set(1.5, LANE.pitY + 1.25, -7.05);
  W.wheel.position.copy(WHEEL.c);
  // pins and balls
  W.pins = Array.from({ length: 24 }, () => { const p = pin(); scene.add(p); p.visible = false; return p; });
  W.ball1 = ball('#1f56d8', '#69b6ff'); scene.add(W.ball1);
  W.rackY = W.set.rackY; W.rackZ = [W.set.rackZ0 + 2.6, W.set.rackZ0 + 1.73, W.set.rackZ0 + 0.86, W.set.rackZ0];
  W.rackBalls = [['#2fae5a', '#9be8a8'], ['#f0812a', '#ffd08a'], ['#e0459a', '#ffb1dc']].map(([a, b], i) => { const bb = ball(a, b); bb.position.set(RET_X, W.rackY, W.rackZ[2 - i]); bb.rotation.set(R(i) * 3, R(i + 1) * 3, 0); scene.add(bb); return bb; });
  // decor: the seating area (Animal Crossing furniture, Polyfork neon, stools, plants)
  const F = LANE.foul;
  W.sofa = await loadProp('ftr_cool_sofa_l', { height: 2.5 }); scene.add(W.sofa);
  { const b = new THREE.Box3().setFromObject(W.sofa); W.sofa.position.set(-(b.min.x + b.max.x) / 2 + 0.3, -b.min.y, -(b.min.z + b.max.z) / 2 + F + 12.5); W.sofa.rotation.y = Math.PI; }
  W.sofa.updateMatrixWorld(true);
  { // the seat: a ray down a little in front of the sofa's middle
    const b = new THREE.Box3().setFromObject(W.sofa), rc = new THREE.Raycaster(); const cx = (b.min.x + b.max.x) / 2, cz = b.min.z + (b.max.z - b.min.z) * 0.35;
    rc.set(v3(cx, 10, cz), v3(0, -1, 0)); const hit = rc.intersectObject(W.sofa, true)[0]; W.seatY = hit ? hit.point.y : 1.4;
    W.seatYou = v3(cx - 1.25, 0, cz + 0.15); W.seatPal = v3(cx + 1.25, 0, cz + 0.15); W.sofaBox = b; }
  const deco = async (id, h, x, z, ry = 0) => { const p = await loadProp(id, { height: h }); const b = new THREE.Box3().setFromObject(p); p.position.set(x - (b.min.x + b.max.x) / 2, -b.min.y, z - (b.min.z + b.max.z) / 2); p.rotation.y = ry; scene.add(p); return p; };
  await deco('ftr_arcadegame_fight', 5.6, -9.0, F + 19.5, Math.PI);
  await deco('ftr_arcadegame_shooting', 5.6, -12.4, F + 19.5, Math.PI);
  await deco('ftr_jukebox', 4.8, 8.6, F + 19.8, Math.PI);
  await deco('ftr_trophycase', 5.2, 12.6, F + 20.2, Math.PI);
  const neon = await deco('ftr_ameretro_neon', 3.0, 4.8, F + 21.6, Math.PI); neon.position.y = 7.2;
  const pfp = (id, x, z, ry = 0, s = 1, y = 0) => { const m = pf(id, { x, y, z, ry, s }); scene.add(m); return m; };
  pfp('neon-sign-pylon-dcc03c', -6.6, F + 20.6, Math.PI);
  pfp('neon-sign-pylon-dcc03c', 6.2, F + 20.6, Math.PI);
  pfp('potted-shrub-43bd21', -4.4, F + 13.0); pfp('potted-shrub-43bd21', 5.6, F + 13.2, 1.3);
  [-11, -9.6, 9.8, 11.2].forEach((x, i) => pfp('bar-stool-0de3c8', x, F + 9.5, i * 0.7));
  pfp('neon-window-sign-92a889', -2.2, F + 21.8, Math.PI, 1, 9.6);
  // the characters
  U.skinGlow = 0.1;
  const mk = (av, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c);
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); return c; };
  W.you = mk(YOU, '#f2c79a'); W.pal = mk(PAL, '#e8b88e');
  { place(W.you, v3(0, 0, 0), 0); W.you.root.updateMatrixWorld(true); const x = [0, 1].map((s) => W.you.arms[s].getWorldPosition(v3()).x); W.ws = x[0] > x[1] ? 0 : 1; }
  W.ps = 0;
  // light: a warm key from the front-above (the sun), a shadowed spot on the deck, neon rims, volumetric cones, motes
  const spot = new THREE.SpotLight('#fff0d8', 260, 40, 0.55, 0.6, 1.4); spot.position.set(0, 13.5, 4.5); spot.target.position.set(0, 0, -1.6); spot.castShadow = true; spot.shadow.mapSize.set(1024, 1024); spot.shadow.bias = -0.0004; scene.add(spot); scene.add(spot.target);
  const rimC = new THREE.PointLight('#3fe0ff', 30, 26, 1.6); rimC.position.set(-6, 6, -6); scene.add(rimC);
  const rimM = new THREE.PointLight('#ff4fb8', 30, 26, 1.6); rimM.position.set(7, 6, -5); scene.add(rimM);
  const seatKey = new THREE.SpotLight('#ffe3c4', 220, 30, 0.6, 0.7, 1.4); seatKey.position.set(-3, 12, F + 4); seatKey.target.position.set(0, 2, F + 12); scene.add(seatKey); scene.add(seatKey.target);
  const seatRimC = new THREE.PointLight('#3fe0ff', 26, 20, 1.6); seatRimC.position.set(-7, 6, F + 17); scene.add(seatRimC);
  const seatRimM = new THREE.PointLight('#ff4fb8', 26, 20, 1.6); seatRimM.position.set(7, 6, F + 17); scene.add(seatRimM);
  for (const lx of [0, -11.6, 11.6]) cone(scene, v3(lx, 15.8, 3.5), v3(lx, 0, -2.0), 3.6, '#fff1d6', lx ? 0.04 : 0.06);
  cone(scene, v3(-3, 15.8, F + 5), v3(0, 0, F + 12), 4.5, '#ffe7cc', 0.045);
  W.motes = motes(scene, new THREE.Box3(v3(-4, 0, -6), v3(4, 12, 6)), 260);
  W.motes2 = motes(scene, new THREE.Box3(v3(-7, 0, F + 2), v3(7, 10, F + 16)), 200, '#ffe9d0');
  W.hearts = hearts(scene, 9);
  W.bits = bits(scene, 220); W.smoke = smoke(scene, 120);
  W.afx = installActionFX(ctx);
  W.hit1 = R1S.map((si) => W.barHitT(SPOTS[si].z));
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.004, falloff: 0.05, base: 0 }, key: 0.22, strength: 0.42, minEx: 0.8, maxEx: 1.4, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  for (const o of [W.you.root, W.bar, W.deck, ...W.pins.slice(0, 10)]) W.cm.keep(o);
  W.tq = 0;
  window.__ep798 = { W, THREE, ctx, T };
  console.warn('ep798 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ hit1: W.hit1.map((x) => +x.toFixed(3)), seatY: W.seatY.toFixed(2), m: W.you.m }));
  return expose(ctx, (t) => renderAt(t), 13.9, T);
}
