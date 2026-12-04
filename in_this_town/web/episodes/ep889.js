// Remake: "Why does school feel so much like prison?" (NTreze Animates, YouTube AGFUDvNgLB0), 63.9 s on the reference's own audio, 9:16.
// The frame is split down the middle as in the reference: the SCHOOL on the left (warm, full colour), the PRISON on the right (the
// same kid in orange, a grey-blue world: colour-vs-mono keeps the jumpsuits orange). Each half is its own camera and its own set,
// cut together beat for beat: the buses, the kid behind the fence, the building, the bell before sunrise, the bus ride, the phone in
// the bin, the bag search, the locker, the clipboard count, walking in a line, the classroom and the raised hand, the hall pass, the
// lunch clock and the mystery tray, the yard and the whistle (one impact frame), the cameras and the monitor room, detention /
// solitary, early dismissal / good behaviour, the YEAR calendars (mono, the calendars in colour; prison stops at 3 and walks out,
// school runs to 13: one impact frame), the graduate at the gate, "you didn't even do anything" (mono, the graduate in colour).
// Sets: engine/sp889.js (procedural rooms + Polyfork models). No Ponlai. Render with --samples 1 (no sub-frame accumulation).
//   ?dbgcam=x,y,z,lx,ly,lz,fov (local to the shot's set)   ?side=S|P (both halves show one side)   ?nocm=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, attachAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { model } from '../engine/library.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadSet889, buildSets, sign, phone, clipboard, mortar, diploma, lunchTray, whistle, mug, box, mat } from '../engine/sp889.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const HW = 540, HH = 1920;
const T = {
  gate: 1.14, front: 3.20, both: 4.28, bed: 5.38, ring: [5.42, 6.55], sitUp: [6.0, 6.6], bus: 8.02, arrive: 9.92, door: 11.66, drop: 12.72,
  bag: 13.92, locker: 15.22, lopen: [15.5, 15.85], count: 17.92, tick: [19.28, 19.95], line: 20.72, cls: 23.9, hand: 25.3, bath: 26.3,
  pass: 27.62, walk: 28.52, lunch: 29.72, tray: 31.76, nobody: 32.78, yard: 34.62, whistle: 36.36, cam: 37.78, mon: 39.42, brk: 41.5,
  slam: 42.02, alone: 42.26, exit: 44.46, open: 45.36, years: 46.7, average: 49.36, two: 50.48, three: 51.16, grad: 56.46, robe: 57.62,
  go: 58.54, close: 59.14, mono: 61.34, end: 63.9,
};
const IMPACT = [{ f: Math.round(36.42 * 60), mode: 2, sides: 'SP' }, { f: Math.round(54.4 * 60), mode: 0, sides: 'S' }];
const arc = (t, a, b) => clamp((t - a) / (b - a));
const bump = (t, a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.18) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));

// ---- the shots: [name, set, t0, cam(u, side, t) -> { pos, look, fov } in the set's own coordinates] (both halves cut together) ----
const SHOTS = [
  ['buses', 'street', 0, (u) => ({ pos: v3(24, 3.2, 9.5), look: v3(-6, 5.8, -1), fov: 46 })],
  ['gate', 'front', T.gate, (u) => ({ pos: v3(0.4, 5.4, 22 - u * 2.5), look: v3(0, 5.1, 6), fov: 42 })],
  ['front', 'front', T.front, (u, s, t) => { const k = easeInOut(arc(t, T.both - 0.1, T.both + 0.9)); return { pos: v3(0, lerp(8.5, 10, k), lerp(56, 34, k) - u * 2), look: v3(0, lerp(10, 11.5, k), -30), fov: 44 }; }],
  ['bedroom', 'bedroom', T.bed, (u) => ({ pos: v3(5.2 - u * 0.6, 7.2, 10.5 - u * 0.8), look: v3(-1.4, 6.6, -5.5), fov: 60 })],
  ['bus', 'street', T.bus, (u, s, t) => { const b = busX(t, s); return { pos: v3(b + 3.2, 6.4, 30), look: v3(b + 3.2, 6.0, 0), fov: 38 }; }],
  ['arrive', 'front', T.arrive, (u) => ({ pos: v3(-12 + u * 2, 6.5, 50), look: v3(-6, 10, -12), fov: 50 })],
  ['door', 'entry', T.door, (u) => ({ pos: v3(-2.0 + u * 0.4, 7.4, 21 - u * 1.2), look: v3(-1.9, 4.4, 0.4), fov: 52 })],
  ['bag', 'entry', T.bag, (u) => ({ pos: v3(7.6, 6.9, 12.5 - u * 0.8), look: v3(6.4, 4.6, 0.6), fov: 44 })],
  ['locker', 'hall', T.locker, (u) => ({ pos: v3(-19.6, 6.8, 7.5 - u * 0.8), look: v3(-20.4, 6.0, -7), fov: 50 })],
  ['count', 'hall', T.count, (u) => ({ pos: v3(-25.0 - u * 0.4, 7.6, -4.4), look: v3(-31.0, 4.9, 2.0), fov: 60 })],
  ['line', 'hall', T.line, (u, s, t) => { const x = lineX(t); return { pos: v3(x + 15, 6.6, 1.6), look: v3(x, 4.8, -1.2), fov: 50 }; }],
  ['class', 'class', T.cls, (u, s, t) => { const k = easeInOut(arc(t, T.hand - 0.6, T.hand + 0.6)); return { pos: v3(lerp(0.6, -2.6, k), lerp(10.5, 8.2, k), lerp(23, 13, k)), look: v3(lerp(-0.5, -3, k), lerp(4.6, 5.2, k), lerp(-3, 0, k)), fov: 52 }; }],
  ['pass', 'hall', T.pass, (u) => ({ pos: v3(9.9, 6.2, 8.4 - u * 0.6), look: v3(9.8, 5.8, 0.6), fov: 56 })],
  ['hallwalk', 'hall', T.walk, (u) => ({ pos: v3(4.5, 6.4, 1.2), look: v3(40, 5.2, -0.6), fov: 46 })],
  ['lunch', 'lunch', T.lunch, (u) => ({ pos: v3(0, 8.4, 4 - u * 2), look: v3(0, 8.8, -15), fov: 50 })],
  ['tray', 'lunch', T.tray, (u, s, t) => { const k = easeInOut(arc(t, T.nobody - 0.2, T.nobody + 0.6)); return { pos: v3(0.9, lerp(6.6, 6.0, k), lerp(5.6, 3.6, k)), look: v3(0, 4.6, -2.6), fov: 46 }; }],
  ['yard', 'yard', T.yard, (u, s, t) => { const k = easeOut(arc(t, T.whistle - 0.05, T.whistle + 0.25)); return { pos: v3(4.5, lerp(7.4, 6.6, k), lerp(12.5, 9, k) - u * 1), look: v3(3, 5.2, -6), fov: 58 }; }],
  ['cam', 'hall', T.cam, (u, s) => (s === 'S' ? { pos: v3(14.6, 8.6, 6.6), look: v3(19.0, 9.6, -3.2), fov: 60 } : { pos: v3(14.4, 8.6, 3.2), look: v3(19.6, 9.6, -7.6), fov: 48 })],
  ['monitor', 'monitor', T.mon, (u) => ({ pos: v3(5.6 - u * 0.6, 7.6, 9.6 - u * 0.8), look: v3(-0.6, 6.4, -6), fov: 54 })],
  ['break', 'hall', T.brk, (u) => ({ pos: v3(28.2, 7.0, 8.4), look: v3(29.6, 5.2, -8), fov: 60 })],
  ['alone', 'room', T.alone, (u) => ({ pos: v3(1.6 - u * 0.8, 7.0, 15.2 - u * 3), look: v3(-1.4, 5.8, -2), fov: 52 })],
  ['exit', 'hall', T.exit, (u) => ({ pos: v3(51 + u * 2, 8.6, 0.6), look: v3(70, 6.6, 0), fov: 50 })],
  ['years', 'room', T.years, (u) => ({ pos: v3(0.6, 8.6, 16.5 - u * 1.2), look: v3(-0.6, 7.6, -3), fov: 58 })],
  ['grad', 'front', T.grad, (u) => ({ pos: v3(0, 5.6, 32 - u * 2), look: v3(0, 5.6, 2), fov: 40 })],
  ['close', 'front', T.close, (u) => ({ pos: v3(0, 5.4, 22 - u * 1.2), look: v3(0, 4.7, 12.5), fov: 40 })],
];
function shotAt(t, side) {
  let i = SHOTS.length - 1; while (i > 0 && t < SHOTS[i][2]) i--;
  const [name, set, t0, f] = SHOTS[i], t1 = SHOTS[i + 1] ? SHOTS[i + 1][2] : T.end;
  const u = clamp((t - t0) / (t1 - t0)); return { name, set, t0, t1, ...f(u, side, t) };
}

// the bus ride: x along the street (S and P the same); the opening buses roll in and stop
const busX = (t, s) => (t < T.gate ? lerp(-34, -6, easeOut(arc(t, 0, 1.05))) : -60 + (t - T.bus) * 9);
const lineX = (t) => -42 + (t - T.line) * 4.4;

// ---- the cast ----
const KIDS = [
  { skin: '#c98e5f', hair: '#111111', hairStyle: 'spiky' }, { skin: '#f5d2b5', hair: '#d9a441', hairStyle: 'ponytail', female: true },
  { skin: '#8d5a3b', hair: '#1b120c', hairStyle: 'short' }, { skin: '#f1c7a1', hair: '#7a3b1c', hairStyle: 'bob', female: true },
  { skin: '#e0a878', hair: '#2a1d14', hairStyle: 'short' }, { skin: '#6e4530', hair: '#111111', hairStyle: 'bun', female: true },
  { skin: '#f5d2b5', hair: '#b5651d', hairStyle: 'spiky' }, { skin: '#c98e5f', hair: '#3a2416', hairStyle: 'pigtails', female: true },
  { skin: '#f1c7a1', hair: '#e2c06a', hairStyle: 'short' }, { skin: '#8d5a3b', hair: '#1b120c', hairStyle: 'ponytail', female: true },
  { skin: '#e0a878', hair: '#5a3520', hairStyle: 'short' },
];
const YOU = { skin: '#f1c7a1', hair: '#5a3520', hairStyle: 'short' };
const UNI = { S: { shirt: '#3d5fbf', pants: '#2b3a6b', collar: '#ffffff', shoes: '#22252c' }, P: { shirt: '#ee7a2c', pants: '#e8712a', shoes: '#f2f2f2' } };
const ADULT = { S: { skin: '#e8b48e', hair: '#6b3e22', hairStyle: 'bun', female: true, shirt: '#3f9a5a', pants: '#2f6e44', shoes: '#2a2a2a', acc: ['glasses:#222831'] },
  P: { skin: '#c98e5f', hair: '#1b120c', hairStyle: 'short', shirt: '#5b6470', pants: '#3a414b', shoes: '#1a1a1a', acc: ['cap:#2a2f36'], collar: '#3a414b' } };
const ALTI = {};
function mk(spec, q) {
  const c = makeCharacter({ ...spec, caustic: false, scale: q });
  c.q = q; W.scene.add(c.root);
  // the cartoon face (Alti Wyre) on the blocky head; the old drawn face and its lid go
  c.neck.children.forEach((m) => { if (m.isMesh && m.geometry.type === 'PlaneGeometry') m.visible = false; });
  attachAlti(c, [c.head], { alti: true, skin: spec.skin }, ALTI[spec.female ? 'f' : 'm'] ||= {});
  c.root.traverse((o) => { if (o.isMesh && o.visible) { o.castShadow = true; o.receiveShadow = true; } });
  if (c.faceSheet) c.faceSheet.castShadow = false;
  c.hand = [0, 1].map((s) => { const h = new THREE.Group(); h.position.set(0, -2.0, 0); c.arms[s].add(h); return h; });
  return c;
}
function rs(c) { c.reset(); c.root.visible = true; c.root.rotation.set(0, 0, 0); c.root.scale.setScalar(1); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.arms.forEach((a) => a.rotation.set(0, 0, 0)); (c.props || []).forEach((p) => { p.visible = false; }); }
const face = (c, e, t, ph = 0, closed = false) => c.setFace(e, { blink: closed ? true : blinkAt(t, ph) });
function place(c, side, set, x, y, z, yaw = 0) { const O = W.sets[side][set].g.position; c.root.position.set(O.x + x, O.y + y, O.z + z); c.root.rotation.y = yaw; }
function walkLegs(c, ph, amp = 0.6) { const s = Math.sin(ph); c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp; c.arms[0].rotation.x = -s * amp * 0.8; c.arms[1].rotation.x = s * amp * 0.8; c.hips.position.y = 2 + Math.abs(Math.cos(ph)) * 0.08; }
function idle(c, t, ph = 0) { const b = Math.sin(t * 2.1 + ph) * 0.03; c.torso.rotation.x = b * 0.5; c.arms[0].rotation.z = -0.06 - b; c.arms[1].rotation.z = 0.06 + b; }
function sitAt(c, side, set, p, yaw = 0, legA = -1.4) { place(c, side, set, p.x, p.y + 0.5 * c.q - 2 * c.q, p.z, yaw); c.legs[0].rotation.x = legA; c.legs[1].rotation.x = legA; }
// the walk from a to b (set-local), keyed on t: returns 1 when there
function walkTo(c, side, set, a, b, t0, t1, t, speed = 9) {
  const u = arc(t, t0, t1), p = a.clone().lerp(b, u), yaw = Math.atan2(b.x - a.x, b.z - a.z);
  place(c, side, set, p.x, 0, p.z, yaw); if (u > 0 && u < 1) walkLegs(c, (t - t0) * speed, 0.6); return u;
}
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.7 * c.q, 0)); };
function lookAt(c, p, k = 1) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), d = p.clone().sub(n); const inv = c.root.getWorldQuaternion(new THREE.Quaternion()).invert(); d.applyQuaternion(inv);
  c.neck.rotation.y = clamp(Math.atan2(d.x, d.z), -1.1, 1.1) * k; c.neck.rotation.x = clamp(-Math.atan2(d.y, Math.hypot(d.x, d.z)) * 0.7, -0.5, 0.5) * k; }
const loc = (side, set, x, y, z) => W.sets[side][set].g.position.clone().add(v3(x, y, z));

// ---- one half: the set, the cast and the props at t ----
function stageHalf(side, sh, t, tq) {
  const S = W.sets[side], C = W.cast[side], you = C.you, ad = C.adult, ex = C.extras, Pn = side === 'P';
  for (const c of [you, ad, ...ex, W.grad]) { c.root.visible = false; }
  W.free.forEach((o) => { o.visible = false; });
  for (const nm of Object.keys(S)) S[nm].g.visible = nm === sh.set;
  W.sets.S.room.cal.visible = W.sets.P.room.cal.visible = t >= T.years;
  W.labels.searched.forEach((x) => { x.visible = false; });
  const youEx = (e) => face(you, e, t, 0.1);
  switch (sh.name) {
    case 'buses': {   // the buses roll in, nose first; a kid in the front window
      const bx = busX(t, side), b = W.bus[side]; b.visible = true; b.position.copy(loc(side, 'street', bx, 0, -7)); b.rotation.y = 0;
      b.position.y = 0.03 * Math.sin(t * 13) * (t < 1 ? 1 : 0);
      break;
    }
    case 'gate': {   // behind the fence, hands on the bars
      rs(you); place(you, side, 'front', 0, 0, 6.6, 0); idle(you, t);
      for (const s of [0, 1]) { you.arms[s].rotation.x = -1.05; you.arms[s].rotation.z = (s ? -1 : 1) * -0.12; }
      youEx(t < 2.1 ? 'sad' : 'bored');
      // two more behind him, further back
      [0, 1].forEach((i) => { const c = ex[i]; rs(c); place(c, side, 'front', i ? 3.2 : -3.4, 0, 1.5 + i, i ? -0.3 : 0.25); idle(c, t, i); face(c, 'bored', t, i); });
      break;
    }
    case 'front': case 'arrive': {   // the crowd walks up the path and in at the door
      for (let i = 0; i < 9; i++) { const c = ex[i]; rs(c); const lane = (i % 3 - 1) * 2.4, t0 = sh.t0 - 1.8 + i * 0.32, sp = 5.2;
        const z = 10 - (t - t0) * sp; if (z < -32.5) continue;
        place(c, side, 'front', lane + (R1(i) - 0.5) * 0.6, 0, z, Math.PI); walkLegs(c, (t - t0) * 9 + i, 0.55); face(c, i % 2 ? 'bored' : 'neutral', t, i); }
      
      // the gates stand open
      S.front.gateL.rotation.y = -1.5; S.front.gateR.rotation.y = 1.5;
      break;
    }
    case 'bedroom': {   // asleep under the blanket; the bell; he sits up, groggy
      rs(you); const B = S.bedroom, bx = B.bed.position.x, bz = B.bed.position.z;
      const up = easeInOut(arc(t, T.sitUp[0], T.sitUp[1]));
      sitAt(you, side, 'bedroom', v3(bx, B.bedTop - 0.35, bz - 2.4), 0, -Math.PI / 2);
      you.torso.rotation.x = lerp(-1.42, -0.12, up) + (t > T.ring[0] && t < T.sitUp[0] ? 0.04 * Math.sin(t * 40) : 0);
      for (const s of [0, 1]) { you.arms[s].rotation.x = lerp(1.2, 0, up); you.arms[s].rotation.z = (s ? -1 : 1) * -0.15; }
      if (up > 0.6) { you.arms[1].rotation.x = -2.2 * bump(t, 6.6, 7.9); you.arms[1].rotation.z = 0.5 * bump(t, 6.6, 7.9); }   // rubs his eye
      face(you, t < T.ring[0] + 0.1 ? 'sleepy' : t < T.sitUp[0] ? 'shocked' : 'sleepy', t, 0.3, t < T.ring[0] + 0.05);
      const k = t > T.ring[0] && t < T.ring[1] ? 1 : 0; B.bell.ring(k, t);
      break;
    }
    case 'bus': {   // riding past the houses / the wall, cheek on the hand at the window
      const b = W.bus[side]; b.visible = true; const bx = busX(t, side); b.position.copy(loc(side, 'street', bx, 0.04 * Math.sin(t * 17), -3)); b.rotation.y = 0;
      rs(you); sitAt(you, side, 'street', v3(bx + 3.2, W.busSeatY, -3 + W.busWin), 0, -1.45); you.root.rotation.y = 0;
      you.arms[1].rotation.x = -1.25; you.arms[1].rotation.z = 0.05; you.neck.rotation.z = -0.18; you.neck.rotation.y = 0.15;
      youEx(t < 9.2 ? 'bored' : 'sad');
      for (let i = 0; i < 2; i++) { const c = ex[i]; rs(c); sitAt(c, side, 'street', v3(bx + 3.2 + (i ? -7.4 : 7.4), W.busSeatY, -3 + W.busWin), 0, -1.45); idle(c, t, i); face(c, 'bored', t, i, i === 1); }
      break;
    }
    case 'door': case 'bag': {   // the table: the phone into the bin; the bag searched
      const E = S.entry, top = E.tableTop;
      rs(ad); place(ad, side, 'entry', sh.name === 'door' ? 1.2 : 5.6, 0, -2.3, 0); idle(ad, t, 1); face(ad, 'skeptic', t, 0.6);
      rs(you);
      if (sh.name === 'door') {
        const u = walkTo(you, side, 'entry', v3(-7.5, 0, 6), v3(-3.6, 0, 1.6), T.door - 0.2, T.door + 0.75, t);
        if (u >= 1) { place(you, side, 'entry', -3.6, 0, 1.6, Math.PI / 2 - 0.25); idle(you, t); }
        const hold = smooth(T.door + 0.5, 12.3, t) * (1 - smooth(13.1, 13.5, t));
        you.arms[0].rotation.x = -1.35 * hold; you.arms[0].rotation.z = 0.1 * hold;
        youEx(t < T.drop ? 'sad' : 'nervous');
        // the adult points at the bin
        ad.arms[1].rotation.x = -1.3 * smooth(11.9, 12.2, t); ad.arms[1].rotation.z = 0.4;
        lookAt(ad, H(you), 0.8);
        // the phone: in his hand, then dropped into the bin
        const ph = W.phone[side]; ph.visible = true; you.root.updateMatrixWorld(true);
        const hand = you.hand[0].getWorldPosition(v3()), bin = loc(side, 'entry', 3 - 2.2, top + 0.45, 1.1);
        const a = t - T.drop;
        if (a < 0) { ph.position.copy(hand).add(v3(0.15, 0.1, 0)); ph.rotation.set(-0.3, Math.PI / 2, 0); }
        else { const k = clamp(a / 0.26); const from = hand.clone().add(v3(0.15, 0.1, 0)); from.x = lerp(from.x, bin.x, 0.6);
          ph.position.set(lerp(from.x, bin.x, k), Math.max(bin.y, from.y - 9 * a * a * 2.2), lerp(from.z, bin.z, k)); ph.rotation.set(-0.3 - k * 1.25, Math.PI / 2 + k * 0.5, k * 0.4); }
      } else {
        place(you, side, 'entry', 10.6, 0, 1.4, -Math.PI / 2 + 0.2); idle(you, t); youEx(t < 14.6 ? 'nervous' : 'sad'); lookAt(you, loc(side, 'entry', 6, top + 1, 1), 0.7);
        const bg = W.bag[side]; bg.visible = true; bg.position.copy(loc(side, 'entry', 6.4, top, 1.2)); bg.rotation.y = -0.4;
        // the adult's hands go in and come out with a sandwich, then a comic book
        const dig = (t - T.bag) * 5; ad.arms[0].rotation.x = -1.1 - 0.25 * Math.sin(dig); ad.arms[1].rotation.x = -1.1 - 0.25 * Math.sin(dig + 2);
        ad.arms[0].rotation.z = 0.25; ad.arms[1].rotation.z = -0.25;
        const up = bump(t, 14.3, 15.5);
        if (t > 14.3) { ad.arms[1].rotation.x = lerp(-1.1, -2.1, up); const it = W.item[side]; it.visible = true; ad.root.updateMatrixWorld(true); it.position.copy(ad.hand[1].getWorldPosition(v3())); it.rotation.set(0.3, 0, t * 0.6); }
        lookAt(ad, loc(side, 'entry', 6.4, top + 0.5, 1.2), 0.9);
      }
      break;
    }
    case 'locker': {   // he walks up, the door swings open: empty (a note: SEARCHED)
      rs(you); const u = walkTo(you, side, 'hall', v3(-26, 0, 1.5), v3(-21.6, 0, -1.4), T.locker - 0.4, T.lopen[0], t);
      if (u >= 1) { place(you, side, 'hall', -21.6, 0, -1.4, Math.PI * 0.92); idle(you, t); }
      const o = easeOut(arc(t, T.lopen[0], T.lopen[1])); S.hall.lockerDoor.rotation.y = -1.85 * o;
      you.arms[1].rotation.x = -1.2 * bump(t, 15.35, 16.0);
      youEx(t < 16.1 ? 'neutral' : t < 16.9 ? 'surprised' : 'sad');
      W.labels.searched[side === 'S' ? 0 : 1].visible = true;
      break;
    }
    case 'count': {   // the line against the lockers; the clipboard ticks
      for (let i = 0; i < 6; i++) { const c = i === 3 ? you : ex[i]; rs(c); place(c, side, 'hall', -39.5 + i * 3.1, 0, -4.2, 0); idle(c, t, i); face(c, i === 3 ? 'nervous' : 'bored', t, i * 0.7); }
      rs(ad); place(ad, side, 'hall', -31.2, 0, 2.2, Math.PI - 0.25); idle(ad, t, 2); face(ad, 'focused', t, 0.4);
      const cb = W.clip[side]; cb.visible = true; ad.arms[0].rotation.x = -1.25; ad.arms[0].rotation.z = 0.35; ad.arms[1].rotation.x = -1.1 + 0.15 * Math.sin(t * 14) * bump(t, T.tick[0] - 0.1, T.tick[1] + 0.1); ad.arms[1].rotation.z = -0.25;
      cb.tick(Math.floor(clamp((t - T.tick[0]) / (T.tick[1] - T.tick[0])) * 6 + 1e-6) + (t > T.tick[1] ? 1 : 0));
      lookAt(ad, loc(side, 'hall', -31 - Math.cos(t) * 4, 4, -4), 0.6);
      break;
    }
    case 'line': {   // single file down the hall, the same clothes
      const x0 = lineX(t);
      for (let i = 0; i < 7; i++) { const c = i === 2 ? you : ex[i]; rs(c); place(c, side, 'hall', x0 - i * 3.3 + 6, 0, -1.2, Math.PI / 2); walkLegs(c, (t - T.line) * 8.5 + i * 0.6, 0.5); face(c, i === 2 ? (t < 22 ? 'bored' : 'sad') : 'bored', t, i * 0.5); }
      break;
    }
    case 'class': {   // in rows; he raises his hand; he needs to go
      const seats = S.class.seats;
      seats.forEach((p, i) => { const c = i === 5 ? you : ex[i > 5 ? i - 1 : i]; if (!c) return; rs(c); sitAt(c, side, 'class', p, 0, -1.3); idle(c, t, i); face(c, 'bored', t, i * 0.4);
        c.arms[0].rotation.x = -0.9; c.arms[1].rotation.x = -0.9; });
      const up = smooth(T.hand - 0.15, T.hand + 0.2, t);
      you.arms[1].rotation.x = lerp(-0.9, -2.95, up); you.arms[1].rotation.z = lerp(0, 0.15, up) + 0.08 * Math.sin(t * 12) * smooth(T.bath, T.bath + 0.3, t);
      you.root.position.x += 0.12 * Math.sin(t * 15) * smooth(T.bath, T.bath + 0.3, t);   // the squirm
      youEx(t < T.hand ? 'bored' : t < T.bath ? 'nervous' : 'pain');
      rs(ad); place(ad, side, 'class', 7.5, 0, 7.5, -2.5); idle(ad, t, 3); face(ad, t < T.bath + 0.2 ? 'skeptic' : 'angry', t, 0.2); lookAt(ad, H(you), 0.7);
      ad.arms[0].rotation.x = -1.4 * smooth(T.bath + 0.1, T.bath + 0.4, t);
      break;
    }
    case 'pass': case 'hallwalk': {   // the hall pass held up; then he walks off down the hall
      rs(you); const cd = W.pass[side];
      if (sh.name === 'pass') { place(you, side, 'hall', 10.2, 0, 0.6, 0.15); idle(you, t);
        const up = smooth(T.pass + 0.05, T.pass + 0.35, t); you.arms[0].rotation.x = -2.0 * up; you.arms[0].rotation.z = 0.1;
        youEx(t < 28.1 ? 'grin' : 'happy');
        rs(ad); place(ad, side, 'hall', 14.6, 0, -1.6, -0.9); idle(ad, t, 4); face(ad, 'skeptic', t, 0.2); lookAt(ad, H(you), 0.8);
        ad.arms[1].rotation.x = -1.4 * smooth(27.9, 28.2, t);
      } else { place(you, side, 'hall', 0, 0, 0, Math.PI / 2); const x = 9 + (t - T.walk) * 5.2; place(you, side, 'hall', x, 0, -0.4, Math.PI / 2); walkLegs(you, (t - T.walk) * 9, 0.55); you.arms[0].rotation.x = -2.0; youEx('happy'); }
      cd.visible = true; you.root.updateMatrixWorld(true); cd.position.copy(you.hand[0].getWorldPosition(v3())).add(v3(0, 0.75, 0)); cd.quaternion.copy(you.root.quaternion);
      break;
    }
    case 'lunch': {   // the clock runs; the tables
      const Lr = S.lunch; Lr.clock.setTime(720 + 0 + 20 * easeInOut(arc(t, 30.0, 31.5)));
      Lr.seats.forEach((p, i) => { if (i % 3 === 1 || i > 26) return; const c = ex[(i * 7) % 11]; if (!c || c.root.visible) return; rs(c); sitAt(c, side, 'lunch', p, p.z > -2 + 8.5 * Math.round((p.z + 2) / 8.5) ? Math.PI : 0, -1.4); idle(c, t, i); face(c, 'bored', t, i * 0.3); c.arms[0].rotation.x = -1.0 - 0.3 * Math.sin(t * 4 + i); c.arms[1].rotation.x = -1.0; });
      break;
    }
    case 'tray': {   // the tray: he pokes it; it bubbles
      rs(you); sitAt(you, side, 'lunch', v3(0, 2.05, -4.6), 0, -1.4); idle(you, t);
      const tr = W.tray[side]; tr.visible = true; tr.position.copy(loc(side, 'lunch', 0, 3.8, -1.6));
      const poke = Math.max(0, Math.sin((t - T.tray) * 9)) * smooth(T.tray + 0.2, T.tray + 0.4, t) * (1 - smooth(T.nobody - 0.1, T.nobody + 0.1, t));
      you.arms[1].rotation.x = -1.05 - 0.25 * poke; you.arms[1].rotation.z = 0.2; you.arms[0].rotation.x = -0.9;
      const fk = W.fork[side]; fk.visible = true; you.root.updateMatrixWorld(true); fk.position.copy(you.hand[1].getWorldPosition(v3())); fk.rotation.set(0.9, 0, 0.2);
      const a = t - T.nobody; const jig = a > 0 ? Math.exp(-a * 2.5) * Math.sin(a * 22) : 0;
      tr.slop.scale.set(1 + 0.1 * jig, 0.42 * (1 - 0.25 * jig) + 0.12 * bump(t, 33.3, 33.9), 1.05 + 0.1 * jig);
      tr.bubbles.forEach((b, i) => { const b0 = T.nobody + 0.15 + i * 0.27, ba = t - b0; b.visible = ba > 0 && ba < 0.45; if (b.visible) { b.position.set(-0.62 + (R1(i) - 0.5) * 0.7, 0.32 + ba * 0.6, 0.1 + (R1(i + 4) - 0.5) * 0.6); b.scale.setScalar(0.5 + ba * 2.2); } });
      youEx(t < T.nobody - 0.2 ? 'skeptic' : t < 33.7 ? 'nervous' : 'sick');
      lookAt(you, tr.position.clone().add(v3(-0.6, 0, 0)), 0.8);
      break;
    }
    case 'yard': {   // play: a ball thrown around; the whistle: everybody freezes
      const fz = t >= T.whistle ? T.whistle + 0.02 : t;   // frozen at the whistle
      const spots = [v3(-6, 0, -10), v3(5, 0, -14), v3(9, 0, -6), v3(-2, 0, -4), v3(-9, 0, -17), v3(2, 0, -20), v3(12, 0, -16)];
      spots.forEach((p, i) => { const c = i === 3 ? you : ex[i]; rs(c); const a = fz * (0.8 + R1(i) * 0.6) + i * 2;
        const pp = p.clone().add(v3(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.2)); place(c, side, 'yard', pp.x, 0, pp.z, -a + Math.PI / 2 * (i % 2 ? 1 : -1)); walkLegs(c, fz * 11 + i, 0.75);
        if (t >= T.whistle) { lookAt(c, loc(side, 'yard', 7.2, 6, 6), 0.9); c.arms[0].rotation.x = -0.4; c.arms[1].rotation.x = -0.4; }
        face(c, t < T.whistle ? (i % 2 ? 'happy' : 'grin') : 'shocked', t, i * 0.3); });
      // the ball between two kids (frozen in the air at the whistle)
      const bl = S.yard.ball; const per = 1.1, k = ((fz - T.yard) % per) / per, n = Math.floor((fz - T.yard) / per) % 2;
      const pa = spots[n ? 3 : 0], pb = spots[n ? 0 : 3]; bl.position.set(lerp(pa.x, pb.x, k), 3.5 + 5 * Math.sin(Math.PI * k), lerp(pa.z, pb.z, k));
      rs(ad); place(ad, side, 'yard', 7.2, 0, 6, -0.6); idle(ad, t, 5);
      const bl0 = smooth(T.whistle - 0.4, T.whistle - 0.1, t); ad.arms[1].rotation.x = -2.3 * bl0; ad.arms[1].rotation.z = 0.55 * bl0;
      W.whistle[side].visible = true; ad.root.updateMatrixWorld(true); W.whistle[side].position.copy(ad.hand[1].getWorldPosition(v3())); W.whistle[side].rotation.y = ad.root.rotation.y;
      face(ad, t < T.whistle - 0.4 ? 'skeptic' : t < T.whistle + 0.8 ? 'angry' : 'smug', t, 0.5);
      break;
    }
    case 'cam': {   // the camera on the wall follows him
      rs(you); const x = 10 + (t - T.cam) * 3.4; place(you, side, 'hall', x, 0, 1.4, Math.PI / 2); walkLegs(you, (t - T.cam) * 8, 0.5); youEx('nervous');
      lookAt(you, loc(side, 'hall', 20, 11.6, -8.5), 0.6);
      const cm = S.hall.cam2; const dx = x - 20; cm.aim?.(Math.atan2(dx, 9.5), -0.45, Math.floor(t * 3) % 2 ? 1 : 0.15);
      break;
    }
    case 'monitor': {   // somebody watches the cameras (and sips)
      rs(ad); const p = S.monitor.seat; sitAt(ad, side, 'monitor', p, Math.PI, -1.45); idle(ad, t, 6);
      const sip = bump(t, 40.3, 41.3); ad.arms[1].rotation.x = -1.2 - 1.0 * sip; ad.arms[1].rotation.z = -0.3 * sip; ad.arms[0].rotation.x = -0.5;
      const mg = W.mug[side]; mg.visible = true; ad.root.updateMatrixWorld(true); mg.position.copy(ad.hand[1].getWorldPosition(v3())); mg.rotation.set(0, ad.root.rotation.y, 0);
      face(ad, sip > 0.3 ? 'happy' : 'bored', t, 0.6, sip > 0.5); lookAt(ad, loc(side, 'monitor', -1 + Math.sin(t * 0.8) * 3, 7, -9), 0.6);
      break;
    }
    case 'break': {   // in through the side door; it slams
      rs(you); const u = walkTo(you, side, 'hall', v3(23.4, 0, 1.8), v3(30, 0, -9.5), T.brk - 0.1, T.slam - 0.05, t, 8);
      you.root.visible = u < 0.97; youEx('sad');
      rs(ad); place(ad, side, 'hall', 33.6, 0, -1.2, -2.4); idle(ad, t, 7); face(ad, 'angry', t, 0.3); ad.arms[1].rotation.x = -1.5; ad.arms[1].rotation.z = -0.2;
      lookAt(ad, H(you), 0.6);
      S.hall.sideDoor.rotation.y = t < T.slam ? 1.6 : 1.6 * Math.max(0, 1 - (t - T.slam) / 0.07) + (t > T.slam + 0.07 ? 0.04 * Math.exp(-(t - T.slam) * 9) * Math.sin((t - T.slam) * 50) : 0);
      break;
    }
    case 'alone': case 'years': {   // alone in the room; the calendar
      const R = S.room; const yr = sh.name === 'years';
      rs(you); const grow = yr ? lerp(1, 1.14, smooth(T.three, 53.6, t)) : 1;
      if (Pn && yr && t > T.three + 0.4) {   // he gets up and walks out the door
        const u = walkTo(you, side, 'room', v3(R.seat.x, 0, R.seat.z + 1.4), v3(9.5, 0, -1), 52.0, 53.3, t, 8);
        if (t < 52.0) { place(you, side, 'room', R.seat.x, 0, R.seat.z + 1.6, 0); idle(you, t); }
        you.root.visible = u < 0.98; youEx(t < 52.3 ? 'surprised' : 'happy');
      } else {
        sitAt(you, side, 'room', R.seat, 0, -1.35); idle(you, t); you.root.scale.setScalar(grow);
        you.torso.rotation.x = 0.12; you.arms[0].rotation.x = -0.9; you.arms[1].rotation.x = -0.9; you.neck.rotation.x = yr ? 0 : 0.25;   // head down
        youEx(yr ? (t < T.three ? 'bored' : 'sad') : 'sad');
        if (yr && !Pn && t > T.three) lookAt(you, loc(side, 'room', 0, 10.6, -6.6), 0.8);
      }
      if (R.door) R.door.rotation.y = -1.7 * easeOut(arc(t, 51.75, 52.15)) * (yr ? 1 : 0);
      if (yr) { const n = calN(side, t), k = calK(side, t); R.cal.set(n.n, k, n.prev); }
      break;
    }
    case 'exit': {   // the doors open on the light; out he goes
      const Hh = S.hall, o = easeOut(arc(t, T.open, T.open + 0.45)); Hh.exitL.rotation.y = -1.6 * o; Hh.exitR.rotation.y = 1.6 * o;
      rs(you); const u = walkTo(you, side, 'hall', v3(60, 0, 0), v3(71.5, 0, 0), 45.6, 46.75, t, 9);
      if (t < 45.6) { place(you, side, 'hall', 60, 0, 0, Math.PI / 2); idle(you, t); }
      you.root.visible = u < 0.99; youEx(t < T.open ? 'neutral' : 'happy');
      break;
    }
    case 'grad': case 'close': {   // the graduate at the gate (the prison side: nobody)
      const F = S.front, open = sh.name === 'close' ? 1 : easeOut(arc(t, T.go, T.go + 0.55));
      F.gateL.rotation.y = -1.5 * (Pn ? 1 : open); F.gateR.rotation.y = 1.5 * (Pn ? 1 : open);
      if (!Pn) { const g = W.grad; rs(g); const z = sh.name === 'close' ? 12.5 : t < T.go ? 5.2 : lerp(5.2, 12, easeInOut(arc(t, T.go + 0.15, T.close)));
        place(g, 'S', 'front', 0, 0, z, 0); if (sh.name === 'grad' && t > T.go + 0.15) walkLegs(g, (t - T.go) * 8, 0.45); else idle(g, t);
        const dp = W.dip; dp.visible = t > T.robe; g.arms[0].rotation.x = -0.75 * smooth(T.robe - 0.1, T.robe + 0.15, t); g.root.updateMatrixWorld(true);
        dp.position.copy(g.hand[0].getWorldPosition(v3())); dp.rotation.set(0, g.root.rotation.y, 0); dp.scale.setScalar(Math.min(1, pop(t - T.robe, 0.14, 1.2)));
        face(g, sh.name === 'grad' ? (t < T.go ? 'neutral' : 'happy') : t < 60.6 ? 'neutral' : t < T.mono ? 'bored' : 'sad', t, 0.4); }
      break;
    }
  }
  // what keeps its colour on the prison side
  W.keepP = [you, ...ex].filter((c) => c.root.visible).map((c) => c.root);
}
// the calendars: the number and the page turning (k 0..1) at t
const FLIPS = { S: [[50.48, 2], [51.16, 3], [51.6, 4], [51.9, 5], [52.15, 6], [52.4, 7], [52.6, 8], [52.8, 9], [53.0, 10], [53.2, 11], [53.4, 12], [53.6, 13]], P: [[50.48, 2], [51.16, 3]] };
function calFlip(side, t) { let n = 1, prev = 1, k = 0; for (const [ft, v] of FLIPS[side]) { if (t >= ft) { prev = n; n = v; const d = v >= 4 ? 0.16 : 0.28; k = t < ft + d ? Math.max(1e-4, (t - ft) / d) : 0; } } return { n, prev, k }; }
const calN = (s, t) => calFlip(s, t), calK = (s, t) => calFlip(s, t).k;

// ---- the environments ----
const BASE = { ...DAY, sunDisc: 0, bloom: 0, vig: 0, clarity: 0.42, fogNear: 3000, fogFar: 9000, stars: 0, moon: 0, win: 0, lamp: 0 };
const ENVS = {
  S_OUT: { ...BASE, ...P({ top: '#3f86e0', horizon: '#cfe6f7', haze: '#d4e6f2', sunColor: '#fff0d6', hemiSky: '#d9ecff', hemiGround: '#8a9a70' }), sunDir: v3(0.45, 0.72, 0.55), sunI: 3.0, hemiI: 0.9, amb: 0.15, envI: 0.45, exposure: 1.05, saturation: 1.32, contrast: 1.12, bounce: 0.4 },
  P_OUT: { ...BASE, ...P({ top: '#7f9ab8', horizon: '#d2dbe4', haze: '#c9d2dc', sunColor: '#f3f6ff', hemiSky: '#d6e0ec', hemiGround: '#7d8288' }), sunDir: v3(-0.4, 0.7, 0.55), sunI: 2.7, hemiI: 0.95, amb: 0.16, envI: 0.45, exposure: 1.04, saturation: 1.2, contrast: 1.12, bounce: 0.35 },
  S_IN: { ...BASE, ...P({ top: '#f3e6cf', horizon: '#f6ecdc', haze: '#efe4d2', sunColor: '#fff0d8', hemiSky: '#fff4e4', hemiGround: '#b89a72' }), sunDir: v3(-0.35, 0.85, 0.42), sunI: 2.5, hemiI: 1.05, amb: 0.2, envI: 0.55, exposure: 1.05, saturation: 1.32, contrast: 1.12, bounce: 0.45 },
  P_IN: { ...BASE, ...P({ top: '#dfe5ec', horizon: '#e7ebf0', haze: '#dde2e8', sunColor: '#eef3ff', hemiSky: '#eef3fa', hemiGround: '#8c9096' }), sunDir: v3(0.32, 0.86, 0.4), sunI: 2.4, hemiI: 1.0, amb: 0.2, envI: 0.55, exposure: 1.04, saturation: 1.2, contrast: 1.12, bounce: 0.4 },
  NIGHT: { ...BASE, ...P({ top: '#0d1638', horizon: '#1e2a58', haze: '#121a3c', sunColor: '#8ea8ff', hemiSky: '#5568b0', hemiGround: '#1a1f38' }), sunDir: v3(-0.55, 0.62, 0.45), sunI: 1.35, hemiI: 0.75, amb: 0.12, envI: 0.35, exposure: 1.08, saturation: 1.25, contrast: 1.1, bounce: 0.25 },
  DARK: { ...BASE, ...P({ top: '#141821', horizon: '#1d222c', haze: '#151920', sunColor: '#fff1dc', hemiSky: '#3a4258', hemiGround: '#14161c' }), sunDir: v3(0.08, 1, 0.3), sunI: 3.4, hemiI: 0.35, amb: 0.05, envI: 0.15, exposure: 1.06, saturation: 1.25, contrast: 1.14, bounce: 0.1 },
};
const OUTDOOR = new Set(['street', 'front', 'yard']);
const envFor = (side, sh) => (sh.set === 'bedroom' ? ENVS.NIGHT : sh.name === 'years' ? ENVS.DARK : ENVS[(side === 'S' ? 'S_' : 'P_') + (OUTDOOR.has(sh.set) ? 'OUT' : 'IN')]);

// ---- effects: dust, slams, bus exhaust, bell and whistle rings (pure in t) ----
function fx(side, sh, t) {
  const sl = [], O = (x, y, z) => loc(side, sh.set, x, y, z);
  const emit = (t0, t1, rate, fn, life = 3) => { const a = Math.max(t0, t - life), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) sl.push(s); } };
  if (sh.name === 'buses' || sh.name === 'bus') { const bx = busX(t, side); emit(sh.t0 - 2, sh.t1, 10, (t0, k) => ({ t0, pos: O(busX(t0, side) - 13.5, 1.0, sh.name === 'bus' ? -4.5 : -8.5), vel: v3(-2, 1.2, 0.5), size: 1.1, grow: 2.4, dur: 1.4, color: '#c9cdd2', alpha: 0.35 }), 1.5); void bx; }
  if (sh.name === 'break') for (let j = 0; j < 14; j++) sl.push({ t0: T.slam + 0.06, pos: O(30 + (R1(j) - 0.5) * 4, 0.6 + R1(j + 1) * 8, -8.2), vel: v3((R1(j + 2) - 0.5) * 3, 0.6, 2.5), size: 0.9, grow: 2.2, dur: 0.9, color: side === 'S' ? '#e9dcc0' : '#c9cdd2', alpha: 0.45 });
  if (sh.name === 'yard') emit(T.yard, T.whistle, 8, (t0, k) => ({ t0, pos: O((R1(k) - 0.5) * 20, 0.3, -6 - R1(k + 2) * 14), vel: v3((R1(k + 3) - 0.5) * 2, 0.6, 0), size: 0.8, grow: 2, dur: 0.8, color: side === 'S' ? '#b9b2a6' : '#c5c8cc', alpha: 0.3 }), 1);
  if (sh.name === 'exit') for (let j = 0; j < 18; j++) sl.push({ t0: T.open + 0.05, pos: O(69, 0.5 + R1(j) * 9, (R1(j + 1) - 0.5) * 7), vel: v3(-4, 0.5, (R1(j + 2) - 0.5) * 2), size: 1.1, grow: 2.4, dur: 1.1, color: '#fff3d6', alpha: 0.4 });
  if (sh.name === 'years' && side === 'P') for (let j = 0; j < 10; j++) sl.push({ t0: 51.8, pos: O(7.6, 0.5 + R1(j) * 8, -1 + (R1(j + 1) - 0.5) * 4), vel: v3(-2, 0.4, 0), size: 0.9, grow: 2.2, dur: 0.9, color: '#d9dde2', alpha: 0.4 });
  if (sh.name === 'grad' && side === 'S') for (let j = 0; j < 16; j++) sl.push({ t0: T.go + 0.05, pos: O((j < 8 ? -1 : 1) * (2 + R1(j) * 3), 0.3, 9), vel: v3((j < 8 ? -1 : 1) * 2.5, 0.8, 1), size: 1.0, grow: 2.2, dur: 1.0, color: '#d8ccb0', alpha: 0.4 });
  W.smoke.set(t, sl);
  // the rings: the bell's sound (3 arcs a side) and the whistle's blast
  W.rings.forEach((r) => { r.visible = false; });
  const ring = (at, t0, t1, facing, scale = 1) => { if (t < t0 || t > t1) return; for (let i = 0; i < 3; i++) { const ph = ((t - t0) * 2.6 + i / 3) % 1; for (const sd of [-1, 1]) { const r = W.rings[i * 2 + (sd > 0 ? 1 : 0)]; r.visible = true;
    r.position.copy(at); r.rotation.set(0, facing, sd > 0 ? 0 : Math.PI); r.scale.setScalar((1.6 + ph * 2.6) * scale); } } };
  if (sh.name === 'bedroom') { const B = W.sets[side].bedroom; B.bell.updateMatrixWorld(true); ring(B.bell.getWorldPosition(v3()).add(v3(0, 0, 0.6)), T.ring[0], T.ring[1], 0, 1); }
  if (sh.name === 'yard') ring(W.whistle[side].getWorldPosition(v3()).add(v3(0, 0.2, 0)), T.whistle, T.whistle + 0.75, W.cast[side].adult.root.rotation.y + Math.PI / 2, 0.8);
}

// ---- dust motes in the light (an ambient particle field around the shot's look point) ----
function motes(look, t) { W.motes.position.copy(look); W.motes.material.uniforms.uT.value = t; }

// ---- colour vs monochrome ----
function colourAt(side, sh, t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (sh.name === 'years' && t < T.average) return cm.set({ mono: 1, contrast: 1.22, only: [W.sets[side].room.cal], keepSat: 1.35 });
  if (t >= T.mono) return cm.set({ mono: 1, contrast: 1.2, only: side === 'S' ? [W.grad.root, W.dip] : [], keepSat: 1.3 });
  if (side === 'P') return cm.set({ mono: 0.62, tint: '#a9bdd6', tintAmt: 0.35, contrast: 1.06, only: W.keepP, keepSat: 1.12 });
  return cm.set({ mono: 0 });
}

// ---- one half rendered and copied into its canvas ----
function renderHalf(side, t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(t, side);
  stageHalf(side, sh, t, tq);
  W.scene.updateMatrixWorld(true);
  const O = W.sets[side][sh.set].g.position;
  let pos = sh.pos.clone().add(O), look = sh.look.clone().add(O);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = v3(o[0], o[1], o[2]).add(O); look = v3(o[3], o[4], o[5]).add(O); sh = { ...sh, fov: o[6] || 50 }; } }
  // shake: the slam, the whistle, the THIRTEEN
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sh.name === 'break' ? sk(T.slam, 0.35, 0.9) : 0, sh.name === 'yard' ? sk(T.whistle, 0.4, 0.6) : 0, sh.name === 'years' && side === 'S' ? sk(54.38, 0.35, 0.8) : 0);
  if (shake > 0) { const d = pos.distanceTo(look) * 0.012 * shake; look.x += noise1(tq * 23) * d; look.y += noise1(tq * 19 + 5) * d; }
  applyEnv(ctx, envFor(side, sh));
  const cam = ctx.camera; cam.position.copy(pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(look); cam.updateMatrixWorld();
  // the rims behind the subject (warm left / cool right), the room's practical light
  { const f = look.clone().sub(pos).setY(0).normalize(), r = v3(f.z, 0, -f.x);
    W.rims[0].position.copy(look).addScaledVector(f, 30).addScaledVector(r, -20).add(v3(0, 14, 0)); W.rims[0].target.position.copy(look);
    W.rims[1].position.copy(look).addScaledVector(f, 30).addScaledVector(r, 20).add(v3(0, 12, 0)); W.rims[1].target.position.copy(look);
    W.rims[0].color.set(side === 'S' ? '#ffb070' : '#9fc4ff'); W.rims[1].color.set(side === 'S' ? '#8fd0ff' : '#cfe0ff');
    const dark = sh.set === 'bedroom' || sh.name === 'years'; W.rims[0].intensity = dark ? 0.9 : 0.6; W.rims[1].intensity = dark ? 1.1 : 0.75; }
  W.lamp.visible = sh.set === 'bedroom' && side === 'S'; if (W.lamp.visible) W.lamp.position.copy(loc('S', 'bedroom', 7, 5.6, 2));
  W.glow.visible = sh.name === 'exit' || (sh.name === 'years' && side === 'P'); if (W.glow.visible) W.glow.position.copy(sh.name === 'exit' ? loc(side, 'hall', 66, 6, 0) : loc(side, 'room', 6.5, 5, -1));
  fx(side, sh, t);
  motes(look, t);
  // the impact frames (one frame each) and the optical shockwave
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t; im.uChroma.value = 0;
  const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (e.sides.includes(side) && fq === e.f) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, sh.name === 'yard' ? W.whistle[side].getWorldPosition(v3()) : loc(side, 'room', 0, 10.6, -6.6), cam); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); K.setImpactTargetWorldPos(W.impact, p, cam); } };
  if (sh.name === 'yard') sw(T.whistle + 0.02, 0.45, 0.03, W.whistle[side].getWorldPosition(v3()));
  if (sh.name === 'break') sw(T.slam, 0.35, 0.02, loc(side, 'hall', 30, 5, -8.5));
  if (sh.name === 'years' && side === 'S') sw(54.4, 0.4, 0.03, loc('S', 'room', 0, 10.6, -6.6));
  colourAt(side, sh, t);
  const outdoor = OUTDOOR.has(sh.set);
  frame(ctx, t, { name: sh.name, pos, look, fov: sh.fov }, { steady: sh.name === 'years' || sh.name === 'close', shake: 0, shadowSpan: outdoor ? 60 : 30, capT: t });
  W.out[side].drawImage(ctx.renderer.domElement, 0, 0, W.out[side].canvas.width, W.out[side].canvas.height);
  return sh.name;
}

function renderAt(t) {
  const only = Q.get('side');
  const a = renderHalf(only || 'S', t); renderHalf(only || 'P', t);
  // captions: whole words, no fade; the line pops in at a phrase's first word, each new word nudges it
  const c = ctx.TL.captions.find((x) => t >= x.start && t < x.end);
  if (c) { const a0 = t - c.chunkStart, a1 = t - c.start; const s = (a0 < 0.12 ? lerp(0.82, 1.04, easeOut(a0 / 0.12)) : 1) * (a1 < 0.1 && a0 >= 0.12 ? 1 + 0.035 * (1 - a1 / 0.1) : 1);
    ctx.cap.style.transform = `scale(${s.toFixed(3)})`; }
  ctx.cap.style.opacity = '1';
  // the anime overlay: focus lines at the whistle and the THIRTEEN, speed lines while the years fly
  const f = (x, d, s) => (t > x && t < x + d ? s * (1 - (t - x) / d) : 0);
  W.afx.set(t, { focus: Math.max(f(T.whistle, 0.5, 0.75), f(54.38, 0.5, 0.7)), cx: 0.5, cy: 0.42, color: 'rgba(255,255,255,0.5)', inner: 0.5,
    streak: t > 51.6 && t < 53.7 ? 0.45 : 0, angle: Math.PI / 2, streakColor: 'rgba(255,255,255,0.28)' });
  return a;
}

export async function setup() {
  ctx = await initStage('ep889', { look: 'pro', models: ['pf_pupil_backpack'] });
  const { scene, camera, renderer, composer } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.1;
  // half-width renders, each copied into its own canvas (left: SCHOOL, right: PRISON)
  const pr = window.devicePixelRatio;
  renderer.setSize(HW, HH); composer.setSize(HW, HH); camera.aspect = HW / HH; camera.updateProjectionMatrix();
  renderer.domElement.style.display = 'none';
  const gl = document.getElementById('gl'), stage = document.getElementById('stage');
  W.out = {};
  for (const [side, x] of [['S', 0], ['P', HW]]) { const cv = document.createElement('canvas'); cv.width = HW * pr; cv.height = HH * pr; Object.assign(cv.style, { position: 'absolute', left: x + 'px', top: '0', width: HW + 'px', height: HH + 'px' }); gl.appendChild(cv); W.out[side] = cv.getContext('2d'); }
  // the divider and the two labels (as the reference)
  { const st = document.createElement('style'); st.textContent = `#cap .orange{color:#ffab2e} .lab889{position:absolute;top:58px;font:900 46px ITTInter,sans-serif;letter-spacing:2px;padding:8px 26px 10px;border-radius:14px;border:5px solid #12161e;box-shadow:0 6px 0 rgba(0,0,0,0.35)}
    #div889{position:absolute;left:${HW - 4}px;top:0;width:8px;height:1920px;background:#161a22}`; document.head.appendChild(st);
    const before = document.getElementById('grade');
    const dv = document.createElement('div'); dv.id = 'div889'; stage.insertBefore(dv, before);
    for (const [txt, bg, fg, cx] of [['SCHOOL', '#ffcf2e', '#14203a', HW / 2], ['PRISON', '#3b414b', '#ff8a2a', HW + HW / 2]]) { const d = document.createElement('div'); d.className = 'lab889'; d.textContent = txt; Object.assign(d.style, { background: bg, color: fg, left: cx + 'px', transform: 'translateX(-50%)' }); stage.insertBefore(d, before); } }
  Object.assign(ctx.cap.style, { fontSize: '66px', top: '1420px', left: '40px', right: '40px', webkitTextStroke: '13px #000', textShadow: '0 6px 0 rgba(0,0,0,0.5)', letterSpacing: '0px', lineHeight: '1.05' });
  await loadAlti(['neutral', 'happy', 'sad', 'sleepy', 'bored', 'shocked', 'surprised', 'nervous', 'skeptic', 'angry', 'grin', 'pain', 'focused', 'smug', 'sick', 'blink']);
  await loadSet889();
  W.sets = buildSets(scene);
  // pre-build every environment map (no first-frame white)
  for (const e of Object.values(ENVS)) applyEnv(ctx, e);
  // the cast: the same kid on both sides (blue uniform / orange jumpsuit), the adult (teacher / guard), the extras
  U.skinGlow = 0.12;
  W.cast = {};
  for (const side of ['S', 'P']) W.cast[side] = { you: mk({ ...YOU, ...UNI[side] }, 0.92), adult: mk(ADULT[side], 1.12), extras: KIDS.map((k) => mk({ ...k, ...UNI[side] }, 0.86 + R1(KIDS.indexOf(k)) * 0.1)) };
  W.grad = mk({ ...YOU, shirt: '#1f2a5c', pants: '#1f2a5c', shoes: '#151515' }, 0.92);
  { const m = mortar(); m.position.set(0, 1.55, -0.02); m.scale.setScalar(0.95); W.grad.neck.add(m); }
  // the hand props (free-standing, placed at the hand each frame)
  W.free = [];
  const free = (o) => { scene.add(o); o.traverse((x) => { if (x.isMesh) x.castShadow = true; }); W.free.push(o); return o; };
  W.phone = { S: free(phone('#ff5a8a')), P: free(phone('#ff5a8a')) };
  W.bag = { S: free(model('pf_pupil_backpack', { height: 2.6 })), P: free(model('pf_pupil_backpack', { height: 2.6 })) };
  W.bag.P.traverse((x) => { if (x.isMesh) { x.material = x.material.clone(); x.material.color.set('#8a929c'); } });
  W.item = { S: free(sandwich()), P: free(sandwich()) };
  W.clip = { S: free(clipboard('ATTENDANCE', ['MAYA', 'LEO', 'SAM', 'YOU', 'ELLA', 'NOAH'])), P: free(clipboard('COUNT', ['40211', '40212', '40213', 'YOU', '40215', '40216'])) };
  W.pass = { S: free(cardSign('HALL\nPASS', '#ffd23a')), P: free(cardSign('MOVEMENT\nPASS', '#e9edf2')) };
  W.tray = { S: free(lunchTray(false)), P: free(lunchTray(true)) };
  W.fork = { S: free(fork()), P: free(fork()) };
  W.whistle = { S: free(whistle()), P: free(whistle()) };
  W.mug = { S: free(mug('#d94b3a')), P: free(mug('#8a929c')) };
  W.dip = free(diploma());
  for (const side of ['S', 'P']) { const cb = W.clip[side], C = W.cast[side];
    // the clipboard rides in the adult's left hand each frame: attach it there (it moves with the arm)
    W.free.splice(W.free.indexOf(cb), 1); scene.remove(cb); C.adult.hand[0].add(cb); cb.position.set(0.3, 0.2, 0.75); cb.rotation.set(-1.0, 0.5 + Math.PI, 0); cb.scale.setScalar(1.1); C.adult.props = [cb]; }
  // the opening buses (and the ride): S the yellow school bus, P the grey bus with bars on its windows
  W.bus = { S: makeBus(false), P: makeBus(true) };
  W.free.push(W.bus.S, W.bus.P);
  // a sticky note in the empty hero locker
  W.labels = { searched: ['S', 'P'].map((s) => { const n = sign(W.sets[s].hall.hl, 'SEARCHED', 2.0, 0.8, { bg: s === 'S' ? '#ffe45a' : '#e9edf2', fg: '#c8322c', frame: '#c8322c', glow: 0.2 }); n.position.set(0, 7.2, 0.35); n.rotation.z = -0.08; return n; }) };
  // the effects
  W.smoke = smoke(scene, 220);
  W.rings = []; { const g = new THREE.TorusGeometry(1, 0.07, 6, 24, Math.PI * 0.55); g.rotateZ(-Math.PI * 0.275); const m = new THREE.MeshBasicMaterial({ color: '#fff3c4', toneMapped: false });
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(g, m); r.visible = false; r.userData.noAO = true; scene.add(r); W.rings.push(r); } }
  { const n = 600, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (R1(i) - 0.5) * 30; pos[i * 3 + 1] = (R1(i + 7) - 0.5) * 16; pos[i * 3 + 2] = (R1(i + 13) - 0.5) * 24; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.3 + s) * 0.7; p.y += sin(uT * 0.5 + s * 1.3) * 0.5; p.z += cos(uT * 0.35 + s) * 0.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(90.0 / -mv.z, 1.0, 3.0); vA = 0.55 + 0.45 * sin(uT * 1.7 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.94, 0.82), a * 0.28 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); }
  // lights: rims (no shadows), the bedside lamp, the glow through an open door
  W.rims = [new THREE.DirectionalLight('#ffb070', 0.6), new THREE.DirectionalLight('#8fd0ff', 0.75)]; W.rims.forEach((l) => { scene.add(l); scene.add(l.target); });
  W.lamp = new THREE.PointLight('#ffc27a', 26, 22, 1.6); scene.add(W.lamp);
  W.glow = new THREE.PointLight('#fff1d0', 60, 40, 1.4); scene.add(W.glow);
  // post: the impact frames (half-width), colour-vs-mono, the anime overlay
  W.impact = K.createImpactPostPass(HW / HH); composer.addPass(W.impact);
  if (ctx.pro) ctx.pro.shutter = 0;
  W.cm = installColorMono(ctx);
  for (const side of ['S', 'P']) { const C = W.cast[side]; [C.you, ...C.extras].forEach((c) => W.cm.keep(c.root)); W.cm.keep(W.sets[side].room.cal); }
  W.cm.keep(W.grad.root); W.cm.keep(W.dip);
  W.afx = installActionFX(ctx);
  W.keepP = [];
  window.__ep889 = { W, THREE, ctx, T, shotAt };
  console.warn('ep889 shots ' + SHOTS.map((s) => `${s[0]}:${s[2].toFixed(2)}`).join(' '));
  return expose(ctx, renderAt, 52.5, T);
}

// ---- small props built here ----
function sandwich() { const g = new THREE.Group(); box(g, 1.1, 0.16, 1.1, '#f0d9a0', 0, 0, 0); box(g, 1.15, 0.1, 1.15, '#7cbc4c', 0, 0.12, 0); box(g, 1.1, 0.16, 1.1, '#f0d9a0', 0, 0.24, 0); return g; }
function fork() { const g = new THREE.Group(); box(g, 0.08, 0.06, 1.3, '#c9ced6', 0, 0, 0.4, { m: 0.9, r: 0.25 }); for (let i = 0; i < 3; i++) box(g, 0.03, 0.04, 0.35, '#c9ced6', -0.06 + i * 0.06, 0, 1.2, { m: 0.9, r: 0.25 }); return g; }
function cardSign(text, bg) { const g = new THREE.Group(); const s = sign(g, text, 1.9, 1.2, { bg, fg: '#14203a', frame: '#14203a', glow: 0.18, size: 0.7 }); s.position.y = 0; return g; }
function makeBus(prison) {
  const g = new THREE.Group(); W.scene.add(g);
  const pfb = W.sets && null; void pfb;
  const body = prison ? '#e3e7ec' : '#f2b81f', trim = prison ? '#3c5d93' : '#1b1f27';
  // a long school-bus body built to sit a kid at an open window (the Polyfork bus is the parked one): length along +x
  const L = 34, Wd = 8.2, Hb = 9.4;
  box(g, L, 3.0, Wd, body, 0, 2.6, 0, { r: 0.45, m: 0.15 });            // the lower body
  box(g, L, 0.5, Wd + 0.05, trim, 0, 3.9, 0, { r: 0.5 });                  // the stripe
  box(g, L, 0.9, Wd, body, 0, 8.85, 0, { r: 0.45, m: 0.15 });              // the roof band
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(Wd / 2, Wd / 2, L, 24, 1, false, 0, Math.PI), mat(body, { r: 0.45, m: 0.15 })); roof.rotation.z = Math.PI / 2; roof.rotation.y = 0; roof.scale.set(1, 1, 0.22); roof.position.y = 9.3; roof.rotation.x = -Math.PI / 2; roof.castShadow = true; g.add(roof);
  // window posts and the open windows (no glass): the kids show through
  for (let i = 0; i <= 9; i++) { const x = -L / 2 + 2.2 + i * ((L - 6.5) / 9); for (const sz of [-1, 1]) box(g, 0.55, 4.5, 0.35, body, x, 6.15, sz * (Wd / 2 - 0.1), { r: 0.45, m: 0.15 }); }
  for (const sz of [-1, 1]) { box(g, L, 0.45, 0.4, body, 0, 4.15, sz * (Wd / 2 - 0.1)); }
  if (prison) for (let i = 0; i < 70; i++) { const x = -L / 2 + 2.2 + i * ((L - 6.5) / 70); for (const sz of [-1, 1]) box(g, 0.1, 4.4, 0.1, '#2a2f37', x, 6.2, sz * (Wd / 2 + 0.05), { m: 0.8, r: 0.3, cast: false }); }
  // the inside: seats, the floor, the back wall; the front: the hood, the grille, lights, the windshield frame, the stop sign
  box(g, L - 1, 0.3, Wd - 0.6, '#3a3f48', 0, 1.6, 0, { cast: false });
  for (let i = 0; i < 9; i++) { const x = -L / 2 + 3.5 + i * 3.4; for (const sz of [-1, 1]) { box(g, 2.2, 1.3, 3.0, prison ? '#4a5260' : '#4f6db8', x, 2.6 + 0.6, sz * 2.0); box(g, 0.45, 3.4, 3.0, prison ? '#4a5260' : '#4f6db8', x - 1.1, 3.9, sz * 2.0); } }
  box(g, 1, 7.4, Wd, body, -L / 2, 5.2, 0, { r: 0.45 });
  const nose = new THREE.Group(); nose.position.x = L / 2; g.add(nose);
  box(nose, 5.2, 3.4, Wd - 0.6, body, 2.6, 2.8, 0, { r: 0.45, m: 0.15 }); box(nose, 0.4, 2.2, 4.6, '#20242b', 5.25, 2.9, 0, { m: 0.5, r: 0.4 });
  for (let i = 0; i < 6; i++) box(nose, 0.45, 0.14, 4.4, '#9aa0a8', 5.3, 2.1 + i * 0.32, 0, { m: 0.8, cast: false });
  for (const sz of [-1, 1]) { const l = cyl(nose, 0.55, 0.55, 0.3, '#fffbe6', 5.25, 3.3, sz * 3.0, { rz: Math.PI / 2, e: '#fff6d8', ei: 1.4 }); void l; cyl(nose, 0.35, 0.35, 0.3, prison ? '#e34b3a' : '#ff8a2a', 5.2, 9.0, sz * 3.2, { rz: Math.PI / 2, e: '#ff6a2a', ei: 0.8 }); }
  box(g, 0.4, 4.4, Wd - 1.2, '#2b3a4a', L / 2 + 0.05, 6.2, 0, { cast: false, e: '#4a6a88', ei: 0.25 });   // the windshield (opaque, dark)
  box(nose, 6, 0.4, Wd + 0.4, '#20242b', 2.2, 1.0, 0);
  for (const [x, z] of [[-L / 2 + 5, -1], [-L / 2 + 5, 1], [L / 2 - 5, -1], [L / 2 - 5, 1]]) { const w = cyl(g, 1.6, 1.6, 1.2, '#1b1d22', x, 1.6, z * (Wd / 2 - 0.3), { rx: Math.PI / 2, r: 0.9 }); void w; cyl(g, 0.8, 0.8, 1.25, '#b9bec6', x, 1.6, z * (Wd / 2 - 0.25), { rx: Math.PI / 2, m: 0.8 }); }
  const lbl = sign(g, prison ? 'PRISON BUS' : 'SCHOOL BUS', 12, 1.5, { bg: body, fg: prison ? '#3c5d93' : '#1b1f27', border: false, frame: body, glow: 0.05 }); lbl.position.set(-1, 2.6, Wd / 2 + 0.15);
  const lbl2 = sign(g, prison ? 'PRISON' : 'SCHOOL', 5, 1.0, { bg: body, fg: prison ? '#3c5d93' : '#1b1f27', border: false, frame: body, glow: 0.05 }); lbl2.position.set(L / 2 + 0.3, 8.85, 0); lbl2.rotation.y = Math.PI / 2;
  if (!prison) { const st = sign(g, 'STOP', 1.4, 1.4, { bg: '#d9312b', fg: '#ffffff', frame: '#ffffff', glow: 0.1 }); st.position.set(-L / 2 + 8, 5.2, Wd / 2 + 0.6); }
  g.visible = false;
  W.busSeatY = 2.6 + 1.25; W.busWin = 2.0;   // the seat cushion top; the window-side seat's z
  return g;
}
function cyl(parent, r0, r1, h, c, x, y, z, o = {}) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 20), mat(c, { r: o.r, m: o.m, e: o.e, ei: o.ei })); m.position.set(x, y, z); if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; m.castShadow = true; parent.add(m); return m; }
