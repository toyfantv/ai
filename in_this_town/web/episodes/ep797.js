// OddTilt remake: "How you invented the paper shredder!" (YouTube Short bKzsmc6XSmE), 37.8 s, 9:16, on the reference's own audio.
// Your room (sun through the left window: the one shadow-casting key, a volumetric beam with dust, cool rim, little fill).
// Your friend keeps sending you pictures of his balls (pixel-art basketballs and baseballs): you tear one up and bin it; he
// photographs ball after ball (camera flashes) and fifty envelopes rain on you; you build two rollers with cutter discs and a
// crank; photos come out in strips; he digs them out of your bin and tapes them back; cross teeth chop the strips to confetti
// (Clever!: a grey freeze, the machine in colour); stacks to the ceiling, hours on the clock, a jam (impact frame); an electric
// motor and a reverse switch spit the wad back out (Genius!: colour bursts out of the motor); you lose both arms pushing a photo
// in (impact frame, toon blood, a grey world with only the blood in colour); a cover with a narrow slot; bandaged stumps; never
// again.
// Props: Animal Crossing furniture (engine/acnh.js loadProp: local exports, never committed), the machine, the photos, the
// bin, envelopes, stacks, the clock built in code (engine/shred797.js).
// Ghosting: discrete changes are decided on the frame's own time (W.ft), not the motion-blur sub-frame's.
// Timings: build/ep797/timeline.json (tools/ep797/prep.py: the reference's word times).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadProp } from '../engine/acnh.js';
import { bits } from '../engine/meat790.js';
import { workTable, room, lightShaft, motes, photo, photoTex, bin, shredder, envelope, stack, wallClock, tapeRoll, stump, SH, PHOTO_W, PHOTO_H } from '../engine/shred797.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const YOU = 'farm_jake', PAL = 'farm_lt_teddy';
const SUN = v3(-0.9, 0.3, 0.2).normalize();
const ENV = { ...DAY, ...P({ top: '#9cb8d8', horizon: '#f0dcc0', haze: '#e8d6bf', sunColor: '#ffd9a8', hemiSky: '#dfe6f2', hemiGround: '#8a6a52' }),
  sunDir: SUN.clone(), sunI: 3.4, sunDisc: 0, hemiI: 0.5, amb: 0.1, envI: 0.22, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.12, contrast: 1.05,
  clarity: 0.3, bounce: 0.5, fogNear: 400, fogFar: 2000, stars: 0, moon: 0, win: 0, lamp: 0 };
const DUSKENV = { ...ENV, sunColor: new THREE.Color('#ff9a5a'), sunI: 2.4 };

// ---- helpers (as ep790) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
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
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const handOf = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0)); };

// ---- the timeline (seconds; the reference's word times) ----
const T = {
  open: [0.25, 0.95], look: 1.06, pov: 1.6,
  tear: [2.8, 3.12], throw: [3.5, 3.95],
  flashes: [4.82, 5.18, 5.44, 5.68, 5.86, 6.0, 6.12, 6.24, 6.34], his: [4.55, 6.42],
  rain: [6.42, 7.15],
  frameIn: [7.62, 7.95], rollIn: [8.1, 8.45], discIn: [8.72, 9.3], crankIn: [9.6, 9.85], crank: [9.85, 10.85],
  feed1: [10.95, 12.35], drop1: [12.35, 12.8],
  binOut: [13.05, 13.55], rummage: [13.55, 14.6], tapes: [14.74, 15.02, 15.3], holdUp: [15.5, 15.95],
  teethIn: [16.5, 17.15], feed2: [17.4, 19.05],
  freeze: [19.66, 20.38], freezeT: 19.2,
  grind: [20.42, 22.68], clock: [21.96, 22.68], jamIn: [22.68, 22.96], jam: 22.96,
  motorIn: [24.55, 24.95], hum: 25.36, swIn: [25.95, 26.28], toSw: [26.3, 26.62], flick: 26.72, spit: 26.96, wadFly: [26.96, 27.65],
  genius: 27.78, burst: [27.88, 28.35],
  push: [28.95, 29.6], snag: 29.6, loss: 30.08, spurt: [30.08, 31.7],
  coverIn: [32.25, 32.6], slot: 33.1, chin: [33.7, 34.15], drop2: [34.15, 34.6],
  last: [35.6, 36.5], end: 37.76,
};
const TABLE_H = 1.75;
const TB = v3(0, 0, -2.0);                // the table's centre (on the floor)
let YP = v3(0, 0, -4.4);                  // you, behind the table, facing +z (set from the table's size)
const HIS = v3(300, 0, 0);                // his room
const after = (t0) => W.ft >= t0;

// ---- the rollers' angle: the speed integrated (a table made in setup) ----
function rollSpeed(t) {
  const on = (a, b, s, e = 0.15) => smooth(a, a + e, t) * (1 - smooth(b - e, b, t)) * s;
  let s = on(T.crank[0], T.crank[1], 6) + on(T.feed1[0], T.drop1[1], 5) + on(T.teethIn[1], T.freeze[0], 6) + on(T.freeze[1], T.jam, 7 + 8 * smooth(T.grind[0], T.jam, t), 0.2);
  s += on(T.hum, T.flick, 10, 0.3) + on(T.flick, T.wadFly[1], -24, 0.06) + on(T.wadFly[1], T.loss + 0.3, 14, 0.2) + on(T.loss + 0.3, T.end + 1, 12, 0.3);
  return s;
}
function buildAngles() { const dt = 1 / 240, n = Math.ceil((T.end + 1) / dt); const A = new Float32Array(n + 1); let a = 0; for (let i = 0; i < n; i++) { a += rollSpeed(i * dt) * dt; A[i + 1] = a; } W.angT = A; }
const angAt = (t) => { const A = W.angT, x = clamp(t, 0, T.end + 0.99) * 240, i = Math.floor(x); return lerp(A[i], A[i + 1] ?? A[i], x - i); };

// the machine's stage at t
function machineState(t) {
  const u = (a) => (t - a[0]) / (a[1] - a[0]);
  const st = { frame: after(T.frameIn[0]), rollers: after(T.rollIn[0]), discs: after(T.discIn[0]), crank: after(T.crankIn[0]), teeth: after(T.teethIn[0]),
    motor: after(T.motorIn[0]), sw: after(T.swIn[0]), cover: after(T.coverIn[0]),
    frameIn: u(T.frameIn), rollIn: u(T.rollIn), discIn: u(T.discIn), crankIn: u(T.crankIn), teethIn: u(T.teethIn), motorIn: u(T.motorIn), swIn: u(T.swIn), coverIn: u(T.coverIn) };
  st.ang = angAt(t);
  // the jam: the rollers lurch back a little and stop (the angle table already stops them)
  if (t > T.jam && t < T.hum) st.ang += -0.25 * Math.exp(-(t - T.jam) * 7) * Math.sin((t - T.jam) * 30);
  st.swK = t < T.flick ? 0 : t < T.wadFly[1] + 0.3 ? 1 : 0;
  st.glow = after(T.hum) ? 0.35 + 0.4 * smooth(T.hum, T.hum + 0.3, t) * (1 - smooth(T.hum + 0.5, T.hum + 1.2, t)) + (t > T.flick && t < T.wadFly[1] ? 0.4 : 0) + (t > T.genius && t < T.burst[1] + 0.3 ? 0.5 : 0) : 0;
  const m = W.mac, gl = [];
  const at = (p) => m.localToWorld(p.clone());
  const g = (a, p, rot) => { const k = Math.exp(-(((t - a - 0.12) / 0.16) ** 2)); if (k > 0.02) gl.push({ k, at: at(p), rot: rot ?? t * 2 }); };
  g(T.frameIn[1], v3(SH.PX, SH.RY + 0.6, 0.3)); g(T.discIn[1] - 0.15, v3(-0.4, SH.RY + SH.DR, SH.RZ + 0.25)); g(9.2, v3(0.6, SH.RY + SH.DR, SH.RZ + 0.25));
  g(T.teethIn[1], v3(0.2, SH.RY + SH.DR + 0.1, SH.RZ + 0.3)); g(T.motorIn[1], v3(-SH.PX - 0.75, SH.RY + 0.4, SH.RZ + 0.45)); g(T.slot, v3(0.6, SH.RY + 0.62, 0.1));
  st.glint = gl.slice(0, 3);
  return st;
}

// ---- photos: which, where, what state (pure in t) ----
// a photo fed into the nip: its centre over time (u 0..1: top at the hand to fully through)
function fedPhoto(p, t, a, b, o = {}) {
  const nip = W.mac.nip(), u = clamp((t - a) / (b - a));
  const y0 = nip.y + PHOTO_H / 2 + 0.25, y1 = nip.y - PHOTO_H / 2 - 0.15;
  const y = lerp(y0, y1, smooth(0, 1, u) * 0.15 + u * 0.85);
  p.visible = true; p.position.set(nip.x + (o.dx || 0), y, nip.z); p.rotation.set(0, 0, 0);
  const cutY = nip.y - y;   // local
  return { y, cutY, u };
}
function photosAt(t) {
  const ft = W.ft, nip = W.mac.nip();
  for (const p of W.photos) p.visible = false;
  const P0 = W.photos[0], P1 = W.photos[1], P2 = W.photos[2], P3 = W.photos[3];
  // A-B: the photo out of the envelope, held, torn, thrown
  if (ft >= T.open[0] && ft < T.throw[1] + 0.35) {
    const hand = W.handL, hand2 = W.handR;
    P0.visible = true;
    const mid = hand.clone().lerp(hand2, 0.5);
    let tear = 0;
    if (ft >= T.tear[0]) tear = easeOut(clamp((t - T.tear[0]) / (T.tear[1] - T.tear[0])));
    P0.position.copy(mid).add(v3(0, PHOTO_H * 0.3, 0.08)); P0.rotation.set(-0.15, 0, 0);
    if (ft < T.open[1]) { const k = smooth(T.open[0], T.open[1], t); P0.position.copy(W.env0.position).add(v3(0, 0.5 * k, 0.02)); P0.scale.setScalar(0.6 + 0.4 * k); }
    else P0.scale.setScalar(1);
    if (ft >= T.throw[0]) { // the halves arc into the bin
      const k = clamp((t - T.throw[0]) / (T.throw[1] - T.throw[0])), top = W.binTop.clone();
      const p = lp3(mid, top.clone().add(v3(0, -0.3, 0)), k); p.y += 1.4 * 4 * k * (1 - k);
      P0.position.copy(p); P0.rotation.set(-0.15 - k * 2, k * 2.5, 0); P0.scale.setScalar(lerp(1, 0.7, k));
      if (k >= 1) P0.visible = false;
    }
    P0.set({ tear: Math.max(tear, ft >= T.throw[0] ? 1 : 0) * 1, t });
  }
  // E: sliced into strips
  if (ft >= T.feed1[0] && ft < T.drop1[1]) {
    const f = fedPhoto(P1, t, T.feed1[0], T.feed1[1]);
    let dropY = 0; if (t > T.drop1[0]) { const a = t - T.drop1[0]; dropY = 0.5 * 14 * a * a; P1.position.y -= dropY; }
    P1.set({ cutY: f.cutY + dropY, spread: 0.06, t, wave: 0.02 });
  }
  // F: strips spilled on the table, re-laid and taped
  if (ft >= T.binOut[1] - 0.2 && ft < T.teethIn[0]) {
    P2.visible = true;
    const lay = W.layAt.clone();
    const hold = smooth(T.holdUp[0], T.holdUp[1], t);
    if (hold > 0) { const hp = W.palHand.clone().add(v3(0.25, -0.1, 0.2)); P2.position.copy(lp3(lay, hp, hold)); P2.rotation.set(lerp(-Math.PI / 2, -0.05, hold), lerp(0, 0.5, hold), 0); }
    else { P2.position.copy(lay); P2.rotation.set(-Math.PI / 2, 0, 0.15); }
    const gather = smooth(T.rummage[0], T.rummage[1] - 0.1, t);
    P2.set({ cutY: 10, spread: lerp(0.18, 0.004, gather), t, wave: 0.004, taped: ft < T.tapes[0] ? 0 : ft < T.tapes[1] ? 1 * smooth(T.tapes[0], T.tapes[0] + 0.15, t) : ft < T.tapes[2] ? 1 + smooth(T.tapes[1], T.tapes[1] + 0.15, t) : 2 + smooth(T.tapes[2], T.tapes[2] + 0.15, t) });
  }
  // G: the taped photo chopped to confetti
  if (ft >= T.feed2[0] - 0.3 && ft < T.feed2[1] + 0.1) {
    const f = fedPhoto(P2, t, T.feed2[0], T.feed2[1]);
    P2.set({ cutY: f.cutY, spread: 0.06, taped: 3, clipW: nip.y - 0.12, t, wave: 0.02 });
  }
  // I-J: the grind (photo after photo), the jam wad
  if (ft >= T.freeze[1] && ft < T.jamIn[0]) {
    const per = 0.55, k = Math.floor((t - T.freeze[1]) / per), a = T.freeze[1] + k * per;
    const f = fedPhoto(P3, t, a, a + per * 0.95); P3.set({ cutY: f.cutY, clipW: nip.y - 0.12, t, wave: 0.02 });
  }
  if (ft >= T.jamIn[0] && ft < T.spit) {
    P3.visible = true; const u = smooth(T.jamIn[0], T.jam, t);
    P3.position.set(nip.x, nip.y + lerp(0.9, 0.42, u), nip.z); P3.rotation.set(0, 0, 0.1);
    P3.set({ crumple: lerp(0.2, 0.85, u) + (t > T.jam ? 0.1 : 0), t, clipW: nip.y - 0.05 });
  }
  if (ft >= T.spit && ft < T.genius + 2) {   // spat back out: up and over onto the table's front
    P3.visible = true; const a = clamp((t - T.spit) / (T.wadFly[1] - T.spit));
    const p0 = nip.clone().add(v3(0, 0.42, 0)), p1 = W.wadRest; const p = lp3(p0, p1, a); p.y += 2.4 * 4 * a * (1 - a);
    P3.position.copy(p); P3.rotation.set(a * 7, a * 4, a * 3);
    if (a >= 1) P3.rotation.set(-1.2, 0.4, 0.3);
    P3.set({ crumple: 0.95, t });
  }
  // L: the photo pushed in with both hands
  if (ft >= T.push[0] - 0.2 && ft < T.loss + 0.1) {
    const f = fedPhoto(W.photos[4], t, T.push[0] - 0.2, T.loss + 0.4); W.photos[4].set({ cutY: f.cutY, clipW: nip.y - 0.12, t, wave: 0.02 });
  }
  // M: dropped into the slot, held between the stumps
  if (ft >= T.chin[0] && ft < T.drop2[1]) {
    const p = W.photos[5]; p.visible = true; const sl = W.mac.slot();
    if (ft < T.drop2[0]) { const k = smooth(T.chin[0], T.drop2[0], t); p.position.copy(lp3(W.stumpMid, sl.clone().add(v3(0, PHOTO_H / 2 + 0.1, 0)), k)); p.rotation.set(0, 0, 0); p.set({ t, clipW: sl.y - 0.05 }); }
    else { const k = clamp((t - T.drop2[0]) / (T.drop2[1] - T.drop2[0])); p.position.copy(sl).add(v3(0, PHOTO_H / 2 + 0.1 - k * (PHOTO_H + 0.3), 0)); p.set({ t, clipW: sl.y - 0.05 }); }
  }
  // N: one more envelope's photo slides in by itself
  if (ft >= T.last[0] && ft < T.last[1]) {
    const p = W.photos[6]; p.visible = true; const sl = W.mac.slot(), k = smooth(T.last[0], T.last[1], t);
    p.position.copy(sl).add(v3(0, PHOTO_H / 2 + 0.6 - k * (PHOTO_H + 0.9), 0)); p.rotation.set(0, 0, 0); p.set({ t, clipW: sl.y - 0.05 });
  }
}

// ---- you ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true;
  const ft = W.ft;
  place(c, YP.clone(), 0);
  const r = W.rs, l = 1 - r;                       // r: the arm on the +x side (the crank's side)
  let hr = null, hl = null, fc = 'neutral', look = null, lean = 0.06;
  const nip = W.mac.nip();
  const armsGone = ft >= T.loss;
  if (t < T.throw[1] + 0.3) {                        // A-B: the envelope, the photo, the tear, the throw
    const chest = side(c, 0, 0, 3.25, 1.35);
    const spread = (k) => [chest.clone().add(v3(0.55 + k, 0, 0)), chest.clone().add(v3(-0.55 - k, 0, 0))];
    let k = 0; if (t >= T.tear[0]) k = 0.55 * easeOut(clamp((t - T.tear[0]) / (T.tear[1] - T.tear[0])));
    let [a, b] = spread(k);
    if (t < T.open[1]) { a = W.env0.position.clone().add(v3(0.4, 0, 0.1)); b = lp3(W.env0.position.clone().add(v3(-0.4, 0, 0.1)), W.env0.position.clone().add(v3(-0.1, 0.5, 0.1)), smooth(T.open[0], T.open[1], t)); }
    if (t >= T.throw[0]) { const q = smooth(T.throw[0], T.throw[0] + 0.25, t), bt = W.binTop.clone().add(v3(0, 0.8, 0.2)); a = lp3(a, bt.clone().add(v3(0.4, 0, 0)), q); b = lp3(b, bt.clone().add(v3(-0.4, 0, 0)), q); }
    hr = a; hl = b;
    fc = t < 1.3 ? 'neutral' : t < T.tear[0] - 0.1 ? 'skeptic' : t < T.throw[0] ? 'focused' : 'smug';
    look = t < T.throw[0] ? chest.clone().add(v3(0, 0.6, 0.3)) : W.binTop.clone();
    lean = 0.1;
  } else if (t < T.frameIn[0]) {                     // C-D: the envelopes rain
    hr = null; hl = null;
    if (t > T.rain[0]) { const up = smooth(T.rain[0], T.rain[0] + 0.2, t); hr = lp3(side(c, r, 1.4, 2.3, 0.3), side(c, r, 1.5, 5.4, 0.9), up); hl = lp3(side(c, l, 1.4, 2.3, 0.3), side(c, l, 1.5, 5.4, 0.9), up); }
    fc = t > T.rain[0] ? 'scream' : 'neutral'; look = v3(0, 8, 2); lean = -0.08;
  } else if (t < T.crank[0] - 0.3) {                 // D: building (hands busy at the frame)
    const k = (Math.sin(t * 9) + 1) / 2;
    hr = nip.clone().add(v3(0.9, 0.1 + 0.15 * k, 0.55)); hl = nip.clone().add(v3(-0.9, 0.1 + 0.15 * (1 - k), 0.55));
    fc = 'focused'; look = nip.clone(); lean = 0.18;
  } else if (t < T.binOut[0]) {                      // D-E: cranking; the photo fed with the other hand
    hr = W.mac.handle();
    hl = null;
    if (t > T.feed1[0] - 0.25 && t < T.feed1[0] + 0.45) hl = nip.clone().add(v3(0, PHOTO_H + 0.25 - 0.3 * clamp((t - T.feed1[0]) / 0.45), 0.08));
    fc = t > T.feed1[0] + 0.3 ? 'grin' : 'focused'; look = nip.clone(); lean = 0.12;
  } else if (t < T.teethIn[0]) {                      // F: glaring at him
    hr = null; hl = null; if (t > T.tapes[0]) { hr = side(c, r, 0.9, 2.6, 0.9); hl = side(c, l, 0.9, 2.6, 0.9); }
    fc = t < T.tapes[0] ? 'shocked' : 'skeptic'; look = W.pal.root.position.clone().add(v3(0, 4, 0));
  } else if (t < T.freeze[1]) {                       // G-H: cranking; feeding the taped photo
    hr = W.mac.handle();
    if (t > T.feed2[0] - 0.35 && t < T.feed2[0] + 0.45) hl = nip.clone().add(v3(0, PHOTO_H + 0.25 - 0.3 * clamp((t - T.feed2[0]) / 0.45), 0.08));
    fc = t > T.feed2[1] ? 'smug' : 'focused'; look = nip.clone(); lean = 0.12;
  } else if (t < T.jam + 0.1) {                       // I: the grind
    hr = W.mac.handle();
    const per = 0.55, k = ((t - T.freeze[1]) % per) / per; hl = nip.clone().add(v3(0, PHOTO_H + 0.25 - 0.3 * k, 0.08));
    fc = t > T.clock[0] ? 'nervous' : 'focused'; look = nip.clone(); lean = 0.12 + 0.12 * smooth(T.clock[0], T.clock[1], t);
  } else if (t < T.toSw[0]) {                         // J-K: stuck; the motor arrives
    hr = t < T.hum ? W.mac.handle().add(v3(0, 0, 0)) : null; hl = null;
    if (t > T.jam && t < T.motorIn[0]) { const y = Math.sin((t - T.jam) * 20) * 0.08 * Math.exp(-(t - T.jam) * 3); hr = W.mac.handle().add(v3(0, y, 0)); }
    fc = t < T.motorIn[0] ? 'shocked' : 'smug'; look = t > T.motorIn[0] ? W.mac.localToWorld(v3(-SH.PX - 0.75, SH.RY, SH.RZ)) : nip.clone();
  } else if (t < T.push[0] - 0.4) {                   // K: flick the reverse switch, then Genius!
    hl = lp3(side(c, l, 1.3, 2.4, 0.4), W.mac.switchKnob().add(v3(0.04, 0.05, 0.1)), smooth(T.toSw[0], T.toSw[1], t) * (1 - smooth(T.flick + 0.35, T.flick + 0.6, t)));
    hr = null;
    if (t > T.genius) { const up = smooth(T.genius, T.genius + 0.2, t); hr = side(c, r, 1.0, 4.5 + 0.3 * up, 1.2); }
    fc = t < T.spit ? 'focused' : t < T.genius ? 'surprised' : 'grin';
    look = t < T.spit + 0.1 ? W.mac.switchKnob() : t < T.wadFly[1] ? (W.photos[3].position.clone()) : nip.clone().add(v3(0, 0, 3));
  } else if (!armsGone) {                             // L: pushing a photo in with both hands; caught
    const top = nip.clone().add(v3(0, 0.6, 0.1));
    const k = smooth(T.push[0] - 0.4, T.push[0], t);
    const pull = smooth(T.snag, T.loss, t);
    hr = lp3(side(c, r, 1.3, 2.4, 0.5), top.clone().add(v3(0.5, 0, 0)), k).lerp(nip.clone().add(v3(0.3, -0.25, 0)), pull);
    hl = lp3(side(c, l, 1.3, 2.4, 0.5), top.clone().add(v3(-0.5, 0, 0)), k).lerp(nip.clone().add(v3(-0.3, -0.25, 0)), pull);
    fc = t < T.snag ? 'focused' : 'scream'; look = nip.clone(); lean = 0.15 + 0.3 * pull;
  } else {
    fc = t < T.spurt[1] ? 'scream' : t < T.last[0] ? 'neutral' : 'smug';
    look = t < T.spurt[1] ? W.mac.nip().add(v3(0, 1, 3)) : t < T.drop2[1] + 0.3 ? W.mac.slot() : v3(0, 4.5, 20);
    lean = t < T.spurt[0] + 0.25 ? lerp(0.45, -0.05, smooth(T.loss, T.loss + 0.25, t)) : t > T.chin[0] && t < T.drop2[0] + 0.2 ? 0.3 * smooth(T.chin[0], T.chin[0] + 0.3, t) : 0;
  }
  c.torso.rotation.x = lean;
  // arms (gone after the loss: hidden, stumps shown)
  c.arms.forEach((a) => { a.visible = !armsGone; });
  W.stumps.forEach((s, i) => { s.visible = armsGone; s.set(ft >= T.coverIn[0] - 0.5); s.rotation.x = 0; if (armsGone && ft >= T.chin[0] && ft < T.drop2[0] + 0.15) s.rotation.x = -0.9 * smooth(T.chin[0], T.chin[0] + 0.3, t); const sg = s.position.x > 0 ? 1 : -1; if (armsGone && ft < T.spurt[1]) s.rotation.z = sg * 0.25 * Math.abs(Math.sin(t * 9)); else if (ft > T.last[0]) s.rotation.z = sg * (0.3 + 0.2 * Math.sin(t * 6)); else s.rotation.z = 0; });
  if (!armsGone) {
    if (hr) reach(c, r, hr, v3(c.sx[r] * 0.7, -1, -0.2)); else c.arms[r].rotation.z = 0.08 * c.sx[r];
    if (hl) reach(c, l, hl, v3(c.sx[l] * 0.7, -1, -0.2)); else c.arms[l].rotation.z = 0.08 * c.sx[l];
  }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.2);
  c.root.updateMatrixWorld(true);
  W.handR = handOf(c, r); W.handL = handOf(c, l);
  W.stumpMid = W.stumps[0].getWorldPosition(v3()).lerp(W.stumps[1].getWorldPosition(v3()), 0.5).add(v3(0, -0.6, 0.5));
}

// ---- your friend ----
function posePal(t) {
  const c = W.pal; rs(c); const ft = W.ft;
  let hr = null, hl = null, fc = 'happy', look = null, lean = 0.05;
  if (ft >= T.his[0] - 0.1 && ft < T.his[1]) {        // his room: photographing a ball
    place(c, HIS.clone().add(v3(0.4, 0, -3.5)), 0);
    const cam = W.camPos.clone();
    hr = cam.clone().add(v3(0.32, -0.05, -0.05)); hl = cam.clone().add(v3(-0.32, -0.05, -0.05));
    fc = 'grin'; look = W.ballPos.clone(); lean = 0.22;
  } else if (ft >= T.binOut[0] - 0.4 && ft < T.teethIn[0]) {   // your room: the bin, the strips, the tape
    place(c, W.palSpot.clone(), Math.PI / 2);
    const lay = W.layAt.clone();
    if (t < T.binOut[1]) { hr = W.binHome.clone().add(v3(-0.75, 0.9, 0.2)); hl = W.binHome.clone().add(v3(-0.75, 0.5, -0.3)); fc = 'smug'; lean = 0.25; look = W.binHome.clone(); }
    else if (t < T.rummage[1]) { const k = (Math.sin(t * 10) + 1) / 2; hr = lay.clone().add(v3(-0.2 + 0.3 * k, 0.15, 0.4)); hl = lay.clone().add(v3(-0.1 - 0.2 * k, 0.15, -0.4)); fc = 'focused'; lean = 0.35; look = lay; }
    else if (t < T.holdUp[0]) { const ti = Math.min(2, Math.floor((t - T.tapes[0]) / 0.28)); const ty = [-0.42, 0.05, 0.48][Math.max(0, ti)] * PHOTO_H;
      hr = lay.clone().add(v3(-0.8 + 1.2 * ((t - T.tapes[0]) % 0.28) / 0.28, 0.25, -ty)); hl = W.tapePos.clone(); fc = 'grin'; lean = 0.35; look = lay; }
    else { hr = W.palHoldPt.clone(); hl = null; fc = 'laugh'; lean = 0.05; look = W.you.root.position.clone().add(v3(0, 4, 0)); }
  } else { c.root.visible = false; return; }
  c.root.visible = true;
  c.torso.rotation.x = lean;
  const r = W.prs, l = 1 - r;
  if (hr) reach(c, r, hr, v3(c.sx[r] * 0.7, -1, -0.2)); else c.arms[r].rotation.z = 0.08 * c.sx[r];
  if (hl) reach(c, l, hl, v3(c.sx[l] * 0.7, -1, -0.2)); else c.arms[l].rotation.z = 0.08 * c.sx[l];
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.6);
  c.root.updateMatrixWorld(true);
  W.palHand = handOf(c, r); W.palHandL = handOf(c, l);
}

// ---- props over time ----
function propsAt(t) {
  const ft = W.ft;
  const st = machineState(t); W.mac.set(st);
  // the bin: under the frame; pulled out and on its side for the taping beat; its fill grows
  const b = W.bin;
  if (ft >= T.binOut[0] && ft < T.teethIn[0]) { const k = smooth(T.binOut[0], T.binOut[1], t); b.position.copy(lp3(W.binHome, W.binOutPos, k)); b.rotation.set(0, 0, (Math.PI / 2) * easeInOut(k)); b.position.y += 0.82 * easeInOut(k); }
  else { b.position.copy(W.binHome); b.rotation.set(0, 0, 0); }
  const fill = ft < T.throw[1] ? 0 : ft < T.feed1[0] ? 0.08 : ft < T.teethIn[0] ? 0.16 : ft < T.freeze[1] ? 0.22 + 0.06 * smooth(T.feed2[0], T.feed2[1], t) : ft < T.jam ? lerp(0.3, 0.82, smooth(T.freeze[1], T.jam, t)) : ft < T.coverIn[0] ? 0.85 : 0.88 + 0.04 * smooth(T.chin[0], T.end, t);
  b.set(fill);
  // envelope in hand (A), envelopes raining (C), the pile after
  W.env0.visible = ft < T.open[1] + 0.2;
  W.env0.position.copy(W.handR ? W.handR.clone().add(v3(-0.3, 0.15, 0.15)) : W.binTop); W.env0.rotation.set(-0.2, 0, 0.1);
  if (ft < T.open[0]) W.env0.position.copy(W.envStart);
  W.envs.forEach((e, i) => {
    const d = e.userData; const a = t - (T.rain[0] + d.delay);
    e.visible = ft >= T.rain[0] + d.delay && ft < T.frameIn[0] ? true : ft >= T.frameIn[0] ? d.keep : false; e.rotation.order = 'YXZ';
    if (!e.visible) return;
    if (a < d.fall) { const u = a / d.fall; e.position.copy(lp3(d.from, d.to, u)); e.position.y = lerp(d.from.y, d.to.y, u * u); e.rotation.set(d.r0 + a * d.spin, a * d.spin * 0.7, a * 2); }
    else { e.position.copy(d.to); e.rotation.set(-Math.PI / 2, d.ry, 0); }
  });
  // stacks (the grind) and the clock
  W.stacks.forEach((s, i) => { s.visible = ft >= T.freeze[1] - 0.02 && ft < T.coverIn[0]; s.scale.y = s.visible ? clamp(1 - smooth(T.freeze[1], T.jam, t) * 0.55 * (i % 2 ? 0.8 : 1)) : 1; });
  W.clock.set(4.25 + (ft >= T.clock[0] ? 6 * smooth(T.clock[0], T.clock[1], t) : 0) + (ft > T.clock[1] ? 0 : 0) + t / 3600);
  // the tape roll in his hand
  W.tape.visible = ft >= T.rummage[1] - 0.2 && ft < T.holdUp[0];
  if (W.tape.visible) W.tape.position.copy(W.palHandL).add(v3(0, 0.05, 0.1));
  // his room: the camera at his face, flash
  W.dslr.position.copy(W.camPos).add(v3(0, -0.2, 0)); W.dslr.rotation.set(0.75, Math.PI, 0);
  photosAt(t);
}

// ---- particles: confetti, strips, blood, sparks, smoke, dust ----
function particles(t) {
  const bl = [], sl = [], nip = W.mac.nip(), binTop = W.binTop, ft = W.ft;
  const cols = ['#e8782a', '#7fb8e6', '#f7f5f0', '#7cc98e', '#2a1406', '#fbfaf5', '#d7262c'];
  // confetti out of the nip while a clipped photo passes: emitted at a rate, falling into the bin
  const emit = (a, b, rate, seed, o = {}) => { const lo = Math.max(a, t - 1.2), hi = Math.min(b, t); for (let k = Math.ceil(lo * rate); k <= Math.floor(hi * rate); k++) { const t0 = k / rate, j = seed + k;
    bl.push({ t0, pos: nip.clone().add(v3((R(j) - 0.5) * 1.6, -0.25, (R(j + 1) - 0.5) * 0.25)), vel: v3((R(j + 2) - 0.5) * (o.vx ?? 0.8), (o.vy ?? -0.5) - R(j + 3), (R(j + 4) - 0.5) * (o.vz ?? 0.6)), dur: 1.2, size: o.size ?? 0.9, color: (o.cols || cols)[k % (o.cols || cols).length], floor: binTop.y - 0.6, g: o.g ?? 10, flat: true }); } };
  emit(T.feed2[0] + 0.25, T.feed2[1] - 0.05, 70, 100);
  if (ft >= T.freeze[1]) emit(T.freeze[1] + 0.2, T.jamIn[0], 80, 400);
  emit(T.push[0] - 0.05, T.loss, 60, 900);
  emit(T.loss, T.loss + 0.7, 140, 1300, { cols: ['#2a3f86', '#3b56a8', '#c0181f', '#e33', '#f2c79a'], size: 1.1, vy: -1.5 });   // the sleeves (and worse)
  emit(T.drop2[0] + 0.1, T.drop2[1] + 0.2, 70, 1700);
  emit(T.last[0] + 0.2, T.last[1] + 0.1, 70, 2100);
  // blood: two spurts from the stumps, pulsing, and a spray out of the rollers
  if (ft >= T.loss && ft < T.spurt[1] + 1.2) {
    W.stumps.forEach((s, i) => {
      s.updateMatrixWorld(true); const at = s.localToWorld(v3(0, -0.75, 0)), dir = s.localToWorld(v3(0, -1.6, 0)).sub(at).normalize();
      const rate = 60; for (let k = Math.ceil(Math.max(T.loss, t - 1.0) * rate); k <= Math.floor(Math.min(T.spurt[1], t) * rate); k++) { const t0 = k / rate, pulse = 0.55 + 0.45 * Math.max(0, Math.sin(t0 * 14));
        bl.push({ t0, pos: at.clone(), vel: dir.clone().multiplyScalar(-2.5 * pulse).add(v3((i ? 1 : -1) * 2.2 * pulse + (R(k + i * 7) - 0.5), 3.2 * pulse + R(k + 3), 1.4 + (R(k + 5) - 0.5))), dur: 1.0, size: 1.0 + R(k) * 0.6, color: k % 3 ? '#c8101c' : '#ff2a32', floor: k % 2 ? TABLE_H : 0.02, g: 18 }); }
    });
    for (let j = 0; j < 30; j++) bl.push({ t0: T.loss + j * 0.006, pos: nip.clone().add(v3((R(j + 3000) - 0.5) * 1.4, 0.3, 0.2)), vel: v3((R(j + 3001) - 0.5) * 7, 3 + R(j + 3002) * 5, 2 + R(j + 3003) * 4), dur: 1.3, size: 1.1, color: j % 2 ? '#c8101c' : '#ff3a40', floor: TABLE_H, g: 20 });
  }
  // sparks: the jam, the motor's hum, the spit
  const spark = (t0, n, at, sp, seed) => { if (t < t0 || t > t0 + 0.9) return; for (let j = 0; j < n; j++) { const a = R(seed + j) * 6.283, e = R(seed + j + 50); bl.push({ t0, pos: at.clone(), vel: v3(Math.cos(a) * sp * (1 - e * 0.5), sp * (0.4 + e), Math.sin(a) * sp * 0.6 + 1), dur: 0.7, size: 0.45, color: j % 2 ? '#fff6c8' : '#ffd060', floor: TABLE_H, g: 20, glow: true }); } };
  spark(T.jam, 22, nip.clone().add(v3(0, 0.3, 0.2)), 5, 5000);
  const mot = W.mac.localToWorld(v3(-SH.PX - 0.75, SH.RY, SH.RZ));
  spark(T.hum, 14, mot, 3.5, 5200); spark(T.flick, 10, W.mac.switchKnob(), 3, 5300); spark(T.spit, 24, nip.clone().add(v3(0, 0.4, 0.2)), 6, 5400); spark(T.loss, 26, nip.clone().add(v3(0, 0.2, 0.3)), 7, 5500);
  W.bits.set(t, bl);
  // smoke: the jam, the spit, the cover's thud, the rain's dust
  const puff = (t0, n, at, sp, col = '#d8d2c8', size = 1.2, seed = 1) => { for (let j = 0; j < n; j++) sl.push({ t0: t0 + j * 0.01, pos: at.clone().add(v3((R(seed + j) - 0.5) * 0.8, 0, (R(seed + j + 1) - 0.5) * 0.4)), vel: v3(Math.cos(j * 1.3) * sp, 0.6 + R(seed + j + 2), Math.sin(j * 1.3) * sp * 0.4 + 0.3), size, dur: 1.4, color: col, alpha: 0.5, rise: 0.4 }); };
  puff(T.jam, 10, nip.clone().add(v3(0, 0.4, 0.1)), 1.2, '#b9b4ac', 1.1, 10);
  puff(T.spit, 8, nip.clone().add(v3(0, 0.5, 0.1)), 1.5, '#e4ded4', 1.0, 30);
  puff(T.coverIn[1], 14, W.mac.localToWorld(v3(0, 0.1, 0.6)), 2.4, '#e4ded4', 1.3, 50);
  puff(T.wadFly[1], 6, W.wadRest.clone(), 1.2, '#e4ded4', 0.8, 70);
  if (ft > T.hum && ft < T.loss + 3) { const rate = 6; for (let k = Math.ceil(Math.max(T.hum, t - 1.6) * rate); k <= Math.floor(t * rate); k++) sl.push({ t0: k / rate, pos: mot.clone().add(v3(-0.2 + R(k) * 0.4, 0.45, 0)), vel: v3(R(k + 1) - 0.5, 0.5, 0.2), size: 0.5, grow: 2, dur: 1.6, color: '#c9c3ba', alpha: 0.22, rise: 0.6 }); }
  W.smoke.set(t, sl);
}

// ---- shots (9:16; the 4:5-and-wider medium framing) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const N = () => W.mac.nip(), Y = () => YP;
  // A: you with the envelope (medium)
  add('open', 0, (u) => ({ pos: v3(0.7, 4.3, 5.6 - u * 0.6), look: v3(0, 3.6, Y().z), fov: 46 }));
  // A2: the photo (over the shoulder POV insert)
  add('pov', T.pov, (u) => { const p = W.photos[0].position; return { pos: p.clone().add(v3(0.25, 0.45, 3.6 - u * 0.4)), look: p.clone().add(v3(0, 0.15, 0)), fov: 46 }; });
  // B: the tear and the throw (medium wide with the bin)
  add('tear', 2.45, (u) => ({ pos: v3(1.2, 4.0, 6.6 - u * 0.4), look: v3(0, 3.2, -2.6), fov: 50 }));
  // C: his room: he photographs a ball (flashes)
  add('his', T.his[0], (u) => ({ pos: HIS.clone().add(v3(-1.6 + u * 0.5, 3.6, 4.4 - u * 0.5)), look: HIS.clone().add(v3(0.1, 2.9, -2.2)), fov: 52 }));
  // C2: the envelopes rain on you (wide)
  add('rain', T.rain[0], (u) => ({ pos: v3(0, 4.6, 9.5 + u * 0.6), look: v3(0, 3.6, -2.5), fov: 54 }));
  // D: building the machine (medium on the table)
  add('build', 7.25, (u) => ({ pos: v3(0.8 - u * 0.4, 4.3, 5.4 - u * 0.4), look: v3(0, 3.3, -2.0), fov: 50 }));
  // E: the strips (insert at the nip)
  add('strips', 10.9, (u) => ({ pos: N().clone().add(v3(0.5, 0.15, 3.3 - u * 0.3)), look: N().clone().add(v3(0, -0.15, 0)), fov: 42 }));
  // F: he goes through your bin (wide), then the taping (high insert)
  add('bin', 12.95, (u) => ({ pos: v3(2.2 - u * 0.3, 4.6, 7.0 - u * 0.4), look: v3(-2.2, 3.2, -1.6), fov: 52 }));
  add('tape', 14.55, (u) => ({ pos: W.layAt.clone().add(v3(1.5, 3.6 - u * 0.2, 1.7)), look: W.layAt.clone().add(v3(0, 0, 0)), fov: 46 }));
  add('holdup', T.holdUp[0] - 0.1, (u) => ({ pos: v3(1.2, 4.4, 6.4 - u * 0.3), look: v3(-2.3, 3.6, -1.4), fov: 52 }));
  // G: the redesign: cross teeth, confetti (insert)
  add('teeth', 16.15, (u) => ({ pos: N().clone().add(v3(0.8, 0.6, 4.4 - u * 0.4)), look: N().clone().add(v3(0, -0.2, 0)), fov: 42 }));
  // H: Clever! (medium, push in; frozen)
  add('clever', T.freeze[0], (u) => ({ pos: v3(0.6, 4.4, 7.2 - u * 1.0), look: v3(0, 3.5, -2.4), fov: 48 }));
  // I: the grind: stacks, the clock (wide)
  add('grind', T.freeze[1], (u) => ({ pos: v3(-1.2 + u * 0.4, 5.0, 10.2 - u * 0.6), look: v3(0, 3.9, -3.0), fov: 54 }));
  // J: the jam (insert)
  add('jam', T.jamIn[0], (u) => ({ pos: N().clone().add(v3(0.4, 0.5, 3.0 - u * 0.2)), look: N().clone().add(v3(0, 0.2, 0)), fov: 44 }));
  // K: the motor (medium, the motor side), the switch, the spit
  add('motor', 24.1, (u) => ({ pos: v3(-2.6 + u * 0.4, 4.3, 5.8 - u * 0.4), look: v3(-1.0, 3.5, -2.2), fov: 50 }));
  add('spit', T.spit - 0.12, (u) => ({ pos: v3(0.2, 4.0, 7.4 - u * 0.5), look: v3(-0.2, 3.7, -1.8), fov: 54 }));
  // L: Genius! (mono, colour bursts out of the motor) then the arms
  add('genius', T.genius, (u) => ({ pos: v3(-0.6, 4.5, 7.4 - u * 0.6), look: v3(-0.4, 3.5, -2.4), fov: 50 }));
  add('arms', T.push[0] - 0.4, (u) => ({ pos: v3(0.3, 4.4, 6.6 - u * 0.6), look: v3(0, 3.5, -2.4), fov: 50 }));
  // M: the cover drops (insert on the slot), you with bandaged stumps
  add('cover', 31.72, (u) => ({ pos: N().clone().add(v3(0.7, 1.3, 5.6 - u * 0.4)), look: N().clone().add(v3(0, 0.55, 0)), fov: 44 }));
  add('stumps', 33.35, (u) => ({ pos: v3(3.4 - u * 0.4, 5.0, 5.0 - u * 0.3), look: v3(0.1, 3.6, -3.2), fov: 50 }));
  // N: never again (wide)
  add('end', 35.35, (u) => ({ pos: v3(4.8 - u * 0.5, 5.0, 7.2 - u * 0.6), look: v3(0.3, 3.7, -3.0), fov: 52 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome (on the frame's time) ----
function colourAt(t) {
  const cm = W.cm, ft = W.ft;
  if (ft >= T.freeze[0] && ft < T.freeze[1]) return cm.set({ mono: 1, contrast: 1.3, only: [W.mac], keepSat: 1.4 });
  if (ft >= T.genius && ft < T.burst[1] + 0.3) {
    const b = ft >= T.burst[0] ? { at: W.mac.localToWorld(v3(-SH.PX - 0.75, SH.RY, SH.RZ)), r: 1.6 * easeOut(clamp((t - T.burst[0]) / (T.burst[1] - T.burst[0]))), soft: 0.12, ring: 0.45, ringColour: '#9fe8ff' } : undefined;
    return cm.set({ mono: 1, contrast: 1.25, only: [W.mac.parts.motor], keepSat: 1.35, burst: b });
  }
  if (ft >= T.loss && ft < T.loss + 0.6) return cm.set({ mono: 1, contrast: 1.35, only: [W.bits.im, ...W.stumps], keepSat: 1.3 });
  return cm.set({ mono: 0 });
}

function vfx(t, cam) {
  const im = W.impact.uniforms, ft = W.ft; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const nip = W.mac.nip();
  // impact frames (2 frames at 60 fps), keyed to the frame time
  if (ft >= T.jam && ft < T.jam + 2 / 60) { im.uImpactMode.value = 3; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, nip, cam); }
  if (ft >= T.loss && ft < T.loss + 2 / 60) { im.uImpactMode.value = 1; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, nip, cam); }
  const sw = (t0, d, s, at) => { const p = K.remap(t, t0, t0 + d); if (p > 0 && p < 1) { im.uShockwaveProgress.value = p; im.uShockwaveStrength.value = s * (1 - p); K.setImpactTargetWorldPos(W.impact, at, cam); } };
  sw(T.jam, 0.45, 0.04, nip); sw(T.spit, 0.5, 0.045, nip); sw(T.loss, 0.55, 0.05, nip); sw(T.coverIn[1], 0.45, 0.035, nip.clone().add(v3(0, 0.6, 0)));
  sw(T.hum, 0.5, 0.03, W.mac.localToWorld(v3(-SH.PX - 0.75, SH.RY, SH.RZ)));
  im.uChroma.value = 0;
  // anime lines: focus lines on the jam, the spit, the loss; speed streaks on the grind
  const sh = W.shotName;
  W.afx.set(ft, { streak: sh === 'grind' && ft > T.clock[0] ? 0.6 : 0, angle: 0.3,
    focus: (ft > T.jam && ft < T.jam + 0.4) ? 0.8 * (1 - (ft - T.jam) / 0.4) : (ft > T.loss && ft < T.loss + 0.5) ? 0.9 * (1 - (ft - T.loss) / 0.5) : (ft > T.spit && ft < T.spit + 0.35) ? 0.6 : (ft > T.rain[0] && ft < T.rain[0] + 0.35) ? 0.5 : 0, cx: 0.5, cy: 0.45 });
  // electric arcs on the motor (stepped at 24 fps)
  const mot = W.mac.localToWorld(v3(-SH.PX - 0.75, SH.RY, SH.RZ)), on = (ft > T.hum && ft < T.hum + 0.9) || (ft > T.flick && ft < T.wadFly[1]) || (ft > T.genius && ft < T.burst[1] + 0.2);
  W.bolts.forEach((b, i) => {
    if (!on || !W.mac.parts.motor.visible) { b.mesh.visible = false; return; }
    const s = Math.floor(t * 24) + i * 7, a = (R(s) - 0.5) * 0.9, c0 = mot.clone().add(v3(a, 0.45 * Math.cos(s), 0.45 * Math.sin(s))), c1 = mot.clone().add(v3((R(s + 1) - 0.5) * 0.9, 0.45 * Math.cos(s + 2), 0.45 * Math.sin(s + 2)));
    b.update(c0, c1, { cameraPos: cam.position, seed: s + 1, widthStart: 0.05, widthEnd: 0.02, jitter: 0.6 });
  });
}

function renderAt(t) {
  W.ft = ctx.sub && ctx.pro ? t + ctx.pro.shutter * ctx.sub.i / ctx.sub.N : t;
  const frozen = W.ft >= T.freeze[0] && W.ft < T.freeze[1];
  const ts = frozen ? T.freezeT : t;
  // the hours pass: the sun goes warm and low on the grind
  const dk = W.ft >= T.clock[0] && W.ft < T.jam + 0.6 ? Math.sin(Math.PI * clamp((t - T.clock[0]) / (T.jam + 0.6 - T.clock[0]))) : 0;
  const env = { ...ENV, sunColor: new THREE.Color(ENV.sunColor).lerp(DUSKENV.sunColor, dk), sunI: lerp(ENV.sunI, DUSKENV.sunI, dk) };
  applyEnv(ctx, env);
  for (let pass = 0; pass < 2; pass++) { poseYou(ts); posePal(ts); propsAt(ts); W.scene.updateMatrixWorld(true); }
  let sh = shotAt(W.shots, t); W.shotName = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(ts, cam);
  particles(ts); W.scene.updateMatrixWorld(true);
  colourAt(t);
  // light: the beam, motes, the camera flash in his room
  const inHis = sh.name === 'his';
  W.shaft.set(t, inHis ? 0 : 0.12 * (1 - 0.4 * dk)); W.shaftH.set(t, inHis ? 0.12 : 0);
  W.mote.set(t, inHis ? W.moteBoxH.o : W.moteBox.o, ...(inHis ? [W.moteBoxH.a, W.moteBoxH.b, W.moteBoxH.c] : [W.moteBox.a, W.moteBox.b, W.moteBox.c]), 1);
  let fl = 0; for (const f of T.flashes) if (W.ft >= f && W.ft < f + 0.09) fl = 1 - (W.ft - f) / 0.09;
  W.flashL.intensity = inHis ? 900 * fl : 0;
  W.lampL.intensity = 0;
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.jam, 0.35, 0.8), sk(T.loss, 0.5, 1.3), sk(T.spit, 0.3, 0.6), sk(T.coverIn[1], 0.25, 0.6), sk(T.rain[0] + 0.25, 0.4, 0.5));
  const flash = (inHis ? fl * 0.5 : 0) + (W.ft > T.loss && W.ft < T.loss + 0.08 ? 0.3 : 0);
  const insert = ['pov', 'strips', 'tape', 'teeth', 'jam', 'cover', 'clever'].includes(sh.name);
  frame(ctx, ts, sh, { steady: insert, shake, flash, flashColor: '#ffffff', shadowSpan: 30, capT: t, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep797', { look: 'pro', avatars: [YOU, PAL] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.05; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1400px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'laugh', 'blink']);
  // the rooms
  W.room = room(scene, { wall: '#e9decb', dado: '#c9b89c', floor: '#9a6844', win: { z0: -4.5, z1: 1.5, y0: 4.0, y1: 10.0 }, H: 12 });
  W.roomH = room(scene, { at: HIS.clone(), wall: '#b9a8d8', dado: '#9d8cc0', floor: '#a7aeb0', win: { z0: -4.5, z1: 1.5, y0: 4.0, y1: 10.0 }, H: 12 });
  // volumetric beams from both windows
  const shaftOf = (rm) => { const w = rm.userData.win, X = rm.position.x + w.x + 0.25; const cs = [v3(X, w.y0, w.z0), v3(X, w.y0, w.z1), v3(X, w.y1, w.z1), v3(X, w.y1, w.z0)]; const s = lightShaft(cs, SUN.clone().negate(), 24); scene.add(s);
    const d = SUN.clone().negate().multiplyScalar(18); return { s, box: { o: cs[0].clone(), a: d, b: v3(0, w.y1 - w.y0, 0), c: v3(0, 0, w.z1 - w.z0) } }; };
  { const a = shaftOf(W.room), b = shaftOf(W.roomH); W.shaft = a.s; W.moteBox = a.box; W.shaftH = b.s; W.moteBoxH = b.box; }
  W.mote = motes(scene, 320);
  // a cool rim light from behind right (no shadows) and a little warm bounce from the floor side
  { const rim = new THREE.DirectionalLight('#a9c8ff', 1.3); rim.position.set(8, 9, -12); rim.target.position.set(0, 3, -3); scene.add(rim, rim.target);
    const rimH = new THREE.DirectionalLight('#ffd0f0', 1.1); rimH.position.set(308, 9, -12); rimH.target.position.set(300, 3, -3); scene.add(rimH, rimH.target);
    W.flashL = new THREE.PointLight('#ffffff', 0, 30, 1.6); scene.add(W.flashL);
    W.lampL = new THREE.PointLight('#ffcf8a', 0, 12, 2); scene.add(W.lampL); }
  // furniture (Animal Crossing exports) and code-built props
  W.table = workTable(5.8, 2.3, TABLE_H); W.table.position.copy(TB); scene.add(W.table); W.tableBox = new THREE.Box3().setFromObject(W.table);
  YP = v3(0, 0, W.tableBox.min.z - 1.05);
  const put = async (id, h, x, y, z, ry = 0, parent = scene) => { const o = await loadProp(id, { height: h }); const b = new THREE.Box3().setFromObject(o); o.position.set(x - (b.min.x + b.max.x) / 2, y - b.min.y, z - (b.min.z + b.max.z) / 2); o.rotation.y = ry; parent.add(o); return o; };
  await put('ftr_plant_monstera', 3.4, -9.5, 0, -5.2, 0.4);
  await put('ftr_plant_schefflera', 3.0, 9.6, 0, -5.4, -0.3);
  await put('ftr_bookshelf', 5.2, 6.5, 0, -6.4);
  await put('ftr_frame_wall', 2.0, -5.5, 6.2, -6.9);
  await put('ftr_lamp_desk', 1.2, W.tableBox.max.x - 0.6, TABLE_H, TB.z - 0.3, -0.6);
  W.clock = wallClock(0.8); W.clock.position.set(-1.8, 8.2, -6.85); scene.add(W.clock);
  // his room: his table with balls, a shelf
  const hisTable = workTable(4.2, 2.0, 1.75, { top: '#e9e4dc', legs: '#2c3140' }); hisTable.position.set(HIS.x, 0, -1.6); scene.add(hisTable); W.hisTop = 1.75;
  W.ballPos = v3(HIS.x - 0.2, W.hisTop + 0.5, -1.3);
  await put('ftr_ball', 1.0, HIS.x - 0.2, W.hisTop, -1.3);
  await put('ftr_baseball', 0.5, HIS.x + 1.3, W.hisTop, -1.6, 0.6); await put('ftr_ball', 0.6, HIS.x - 1.5, W.hisTop, -1.9, 0.6);
  await put('ftr_ball', 0.9, HIS.x - 4.5, 0, 1.0); await put('ftr_ball', 0.8, HIS.x + 4.2, 0, 0.4, 1.2);
  await put('ftr_plant_monstera', 3.2, HIS.x - 9, 0, -5.2, 0.4);
  await put('ftr_bookshelf', 4.8, HIS.x + 6.8, 0, -6.4);
  W.dslr = await loadProp('ftr_dslrcamera', { height: 0.62 }); scene.add(W.dslr);
  // the machine on your table, the bin under it
  W.mac = shredder(); W.mac.position.set(TB.x, TABLE_H, TB.z); scene.add(W.mac); W.mac.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  W.bin = bin(); W.binHome = v3(TB.x, TABLE_H, TB.z); scene.add(W.bin); W.binTop = W.binHome.clone().add(v3(0, W.bin.h, 0));
  W.binOutPos = v3(TB.x - 1.6, TABLE_H, TB.z + 0.2);
  W.layAt = v3(TB.x - 1.9, TABLE_H + 0.02, TB.z + 0.75);
  W.wadRest = v3(TB.x + 1.3, TABLE_H + 0.28, W.tableBox.max.z - 0.45);
  // photos (7: each beat its own)
  W.photos = ['basketball', 'basketball', 'baseball', 'basketball', 'baseball', 'basketball', 'baseball'].map((k) => { const p = photo(k); p.visible = false; scene.add(p); return p; });
  // envelopes: the one in hand, the rain (50)
  W.env0 = envelope(); scene.add(W.env0); W.envStart = v3(0.5, TABLE_H + 0.05, TB.z + 0.5);
  W.envs = [];
  for (let i = 0; i < 50; i++) {
    const e = envelope(), onTable = i % 3 !== 0;
    const to = onTable ? v3(TB.x + (R(i) - 0.5) * (W.tableBox.max.x - W.tableBox.min.x - 0.6), TABLE_H + 0.03 + (i % 5) * 0.035, TB.z + (R(i + 9) - 0.5) * 1.6) : v3((R(i) - 0.5) * 9, 0.03 + (i % 4) * 0.035, YP.z + 1 + R(i + 4) * 5);
    e.userData = { delay: (i / 50) * 0.6, fall: 0.35 + R(i + 2) * 0.2, from: to.clone().add(v3((R(i + 3) - 0.5) * 2, 9 + R(i + 5) * 2, (R(i + 6) - 0.5) * 2)), to, spin: 6 + R(i + 7) * 8, r0: R(i + 8) * 6, ry: R(i + 10) * 6.3, keep: !onTable && i % 2 === 0 };
    scene.add(e); W.envs.push(e);
  }
  // the photo stacks for the grind
  W.stacks = [[3.4, -5.2, 160, 'basketball'], [4.8, -4.6, 120, 'baseball'], [-3.6, -5.4, 140, 'baseball'], [-4.9, -4.4, 100, 'basketball'], [W.tableBox.max.x - 0.9, null, 40, 'basketball']].map(([x, z, n, k], i) => { const s = stack(n, k); s.position.set(x, z == null ? TABLE_H : 0, z == null ? TB.z + 0.4 : z); s.rotation.y = (R(i) - 0.5) * 0.3; scene.add(s); return s; });
  W.tape = tapeRoll(); scene.add(W.tape);
  // you, your friend
  U.skinGlow = 0.12;
  const mk = (av, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; } }); jointify(c); c.m = measure(c); return c; };
  const c = mk(YOU, '#f2c79a'); W.you = c; const g = mk(PAL, '#f6cfae'); W.pal = g;
  U.skinGlow = 0.1;
  for (const ch of [c, g]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  { place(c, YP.clone(), 0); c.root.updateMatrixWorld(true); const x = [0, 1].map((s) => c.arms[s].getWorldPosition(v3()).x); W.rs = x[0] > x[1] ? 0 : 1; }
  // his spot: at the table's left end facing +x; his hand side toward the camera (+z)
  W.palSpot = v3(W.tableBox.min.x - 1.0, 0, TB.z + 0.6);
  { place(g, W.palSpot.clone(), Math.PI / 2); g.root.updateMatrixWorld(true); const z = [0, 1].map((s) => g.arms[s].getWorldPosition(v3()).z); W.prs = z[0] > z[1] ? 0 : 1; }
  W.tapePos = W.layAt.clone().add(v3(-0.4, 0.6, 0.6));
  W.palHoldPt = W.palSpot.clone().add(v3(0.9, 4.1, 0.9));
  W.camPos = HIS.clone().add(v3(0.25, 3.35, -2.3));
  W.flashL.position.copy(W.camPos).add(v3(0, 0.3, 0.6));
  // stumps on your torso, at the shoulders
  W.stumps = [0, 1].map((s) => { rs(c); place(c, v3(0, 0, 0), 0); c.root.updateMatrixWorld(true); const st = stump('#27407e'); const p = c.torso.worldToLocal(c.arms[s].getWorldPosition(v3())); st.position.copy(p); c.torso.add(st); st.visible = false; st.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return st; });
  // where the photo is looked at (POV insert)
  W.photoLook = v3(0, 3.4, YP.z + 1.3);
  // effects
  W.bits = bits(scene, 900); W.smoke = smoke(scene, 140);
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 2.8, 4.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  W.bolts = [0, 1, 2].map(() => { const b = K.createLightningStrip(14, boltMat); scene.add(b.mesh); b.mesh.frustumCulled = false; b.mesh.visible = false; return b; });
  W.afx = installActionFX(ctx);
  W.ft = 0; buildAngles();
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { colour: '#e8dcc8', density: 0.004, top: 8, falloff: 0.05 }, key: 0.2, strength: 0.45, minEx: 0.8, maxEx: 1.35, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  // the arm loss and the spit are fast: a short shutter there (no see-through doubles)
  if (ctx.pro && ctx.pro.accumulate) {
    const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    ctx.pro.accumulate = (r, t) => { ctx.pro.shutter = (t > T.loss - 0.1 && t < T.loss + 0.5) || (t > T.rain[0] && t < T.rain[1]) ? sh0 * 0.3 : sh0; return acc0(r, t); };
  }
  W.cm = installColorMono(ctx);
  for (const o of [W.mac, W.bits.im, ...W.stumps]) W.cm.keep(o);
  window.__ep797 = { W, THREE, ctx, T };
  console.warn('ep797 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ table: [W.tableBox.min.toArray().map((x) => +x.toFixed(2)), W.tableBox.max.toArray().map((x) => +x.toFixed(2))], you: YP.toArray(), nip: W.mac.nip().toArray().map((x) => +x.toFixed(2)), hisTop: W.hisTop }));
  void photoTex; void easeInOut;
  return expose(ctx, (t) => renderAt(t), 19.9, T);
}
