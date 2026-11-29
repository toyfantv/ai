// UNH-005 "The Terms and Conditions of Snooze" (crash-sandbox stories/scripts/UNH-005_the_terms_and_conditions_of_snooze.md),
// ~60.2 s, 9:16, narrated by the house storyteller (episodes/ep764_terms_of_snooze.json). Every press of snooze triggers the next
// clause of a contract nobody read: a boar collects his Tuesday, an eagle takes notes, the bed becomes a boat, the alarm clock its
// captain, he the anchor; a beach court of ostriches and an owl sentences him to nine more minutes; he wakes on Wednesday and the
// cast picnic on his Tuesday. The last frame is the first (his hand back on the snooze button).
// Sets and props: engine/snooze764.js. Timings come from the narration's word times (build/ep764/timeline.json), looked up by word.
// Colour vs mono (engine/colormono.js): the B&W "bad" with the red X in colour. AAA VFX (engine/vfxkit): the water vortex of the
// launch, the ring (clockwork-dial impact frame, energy dome, shockwave rings), the RGB-glitch impact into Wednesday.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, altiIndex } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { installColorMono } from '../engine/colormono.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { smoke } from '../engine/inventcar.js';
import { dust } from '../engine/atmos.js';
import * as K from '../engine/vfxkit/index.js';
import { loadVillagers, makeVillager, blinkEyes, hopAt, loadProp } from '../engine/acnh.js';
import * as N764 from '../engine/snooze764.js';
import { Batch } from '../engine/kit.js';
// clipping probe (clipchk=1): every Batch.box of the code-built sets is recorded on its group (kit.js itself untouched)
if (typeof location !== 'undefined' && new URLSearchParams(location.search).get('clipchk')) {
  const box0 = Batch.prototype.box, done0 = Batch.prototype.done;
  Batch.prototype.box = function (mat, w, h, d, x = 0, y = 0, z = 0, o = {}) { (this._clip ||= []).push({ w, h, d, x, y, z, ry: o.ry || 0, rx: o.rx || 0, rz: o.rz || 0, r: Math.min(o.r ?? 0.1, w / 2.2, h / 2.2, d / 2.2) }); return box0.call(this, mat, w, h, d, x, y, z, o); };
  Batch.prototype.done = function (group) { const g = done0.call(this, group); if (this._clip) { g.userData.clipBoxes = (g.userData.clipBoxes || []).concat(this._clip); this._clip = null; } return g; };
}

const { S, RX, RZ, RH, WATER } = N764;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
// the grade's clarity: 0.12 (0.3 drew thin pale rims on silhouettes: ep761's halo finding)
const CLAR = +(Q.get('clar') || 0.12);
const QS = 0.93;
const LEAD = 'farm_trend_soft_boy';

// ---- light: the bedroom at dawn (a warm low sun through the sea-side window), the sea at sunrise (the sun in the plate), the court by day
const ROOM = { ...DAY, ...P({ top: '#8fb6e6', horizon: '#ffd9b0', haze: '#f3d2b4', sunColor: '#ffcf96', hemiSky: '#ffe6cc', hemiGround: '#6b5240' }),
  sunDir: v3(0.86, 0.34, 0.38), sunI: 3.6, sunDisc: 0, hemiI: 0.42, amb: 0.08, envI: 0.35, exposure: 1.0, bloom: 0.02, vig: 0, saturation: 1.12, contrast: 1.04,
  clarity: CLAR, bounce: 0.55, fogNear: 400, fogFar: 2600, stars: 0, moon: 0, win: 0, lamp: 0 };
const SEAE = { ...DAY, ...P({ top: '#6f8fd0', horizon: '#ffc896', haze: '#f6c9a6', sunColor: '#ffc27e', hemiSky: '#ffd6b8', hemiGround: '#3a5a7a' }),
  sunDir: v3(1, 0.16, 0), sunI: 3.4, sunDisc: 0, hemiI: 0.95, amb: 0.16, envI: 0.5, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.16, contrast: 1.04,
  clarity: CLAR, bounce: 0.45, fogNear: 600, fogFar: 3800, stars: 0, moon: 0, win: 0, lamp: 0 };
const COURTE = { ...DAY, ...P({ top: '#3f8ae0', horizon: '#cde8fa', haze: '#d4e9f6', sunColor: '#fff1d8', hemiSky: '#d9ecff', hemiGround: '#c9b48a' }),
  sunDir: v3(0.45, 0.78, 0.55), sunI: 3.1, sunDisc: 0, hemiI: 1.0, amb: 0.2, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.16, contrast: 1.03,
  clarity: CLAR, bounce: 0.4, fogNear: 700, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (ep751's) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const xs = (x, y, z) => v3(x * (W.sx ?? 1), y, z);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0).applyQuaternion(c.root.getWorldQuaternion(new THREE.Quaternion()))); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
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
const handOf = (c, side) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -c.J.fa * 1.0, 0)); };
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  const all = new THREE.Box3().setFromObject(c.root);
  return { legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS, foot: c.hipY * QS - (c.J.thigh + c.J.shin) * QS, h: all.max.y, depth: all.max.z - all.min.z };
}
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.08 * (W.sx ?? 1)); }); c.elbow.forEach((e) => e.rotation.set(-0.15, 0, 0)); }
const setParent = (o, p) => { if (o.parent !== p) p.add(o); };
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
W.nodK = (t, t0) => (t > t0 && t < t0 + 1.0 ? 0.32 * Math.max(0, Math.sin(2 * Math.PI * (t - t0) / 0.5)) : 0);   // two nods (the 'nod' clip NaNs on some rigs)
const pulse = (t, a, d) => (t > a && t < a + d ? Math.sin(Math.PI * (t - a) / d) : 0);

// ---- the timeline: word times from the narration ----
let T = {};
function wordT(word, n = 1) { let k = 0; for (const c of ctx.TL.captions) if (c.text.replace(/[^\w']/g, '').toLowerCase() === word.toLowerCase() && ++k === n) return c.start; throw new Error('no word ' + word + ' ' + n); }
function timeline() {
  const L = (i) => ctx.TL.lines[i];
  T = {
    nobody: L(1).start, s1: wordT('snooze', 2), boar: wordT('boar'), s2: wordT('snooze', 3), eagle: wordT('eagle', 1), l5: L(5).start, notes2: wordT('notes', 2), bad: wordT('bad'),
    these: L(6).start, longer: wordT('longer'), s3: wordT('snooze', 4), bed: wordT('bed'), boat: wordT('boat'), l8: L(8).start, crew: wordT('crew'), l8e: L(8).end,
    s4: wordT('snooze', 5), alarm: wordT('alarm', 1), captain: wordT('captain'), l10: L(10).start, anchor: wordT('anchor', 1), l11: L(11).start,
    s5: wordT('snooze', 6), court: wordT('court'), l13: L(13).start, ostriches: wordT('ostriches'), l14: L(14).start, pillow: wordT('pillow'),
    l15: L(15).start, owl2: wordT('up'), wide: wordT('up'), reading: wordT('reading'), l16: L(16).start, evidence: wordT('evidence'), l16e: L(16).end,
    l17: L(17).start, found: wordT('found'), sleeping2: wordT('sleeping', 1), nine2: wordT('nine', 2), minutes2: wordT('minutes', 2), l17e: L(17).end,
    wake: L(18).start, wed: wordT('wednesday'), l19: L(19).start, lovely: wordT('lovely'), end: ctx.dur,
  };
  T.slap = [0, T.s1, T.s2, T.s3, T.s4, T.s5].map((x, i) => (i ? x + 0.16 : -1));   // the hand hits the button
  T.ring = T.l16e + 1.28;              // the climax ring (after the draw-back and a half second of silence)
  T.launch = T.l8e;                    // the silent launch
  T.gavel = T.found + 0.05;
  T.creep = T.end - 1.15;              // the last hand creep to the button (touches at the end)
  T.stop = T.wed + 0.6; T.reRing = T.end - 0.6;   // the morning alarm stops; it starts again under the creep
}
// the clock's time index at t (0: 7:00 .. 5: 7:45; back to 7:00 on Wednesday)
const clockIdx = (t) => (t >= T.wake ? 0 : T.slap.filter((x) => x >= 0 && t >= x + 0.04).length);

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f, loc) => Sx.push({ name, t0: () => t0(), f, t1: () => 0, loc });
  const N = W.N, R = () => N.raft.position;
  const bedW = (x, y, z) => N.raft.localToWorld(v3(x, y, z));
  // S1: frame 0, from the foot of the bed, a little high: his face on the pillow, the clock, the contract coming toward camera
  const bed0 = (u, t, k = 0) => { const B = W.bedK; return { pos: bedW(B.cx - 2.3, B.top + 7.0 - 0.2 * k, B.foot + 4.4 - 0.4 * k), look: bedW(B.cx - 1.3, B.top + 0.3, B.head + 2.4), fov: 60 }; };
  add('bed0', () => 0, (u, t) => bed0(u, t, smooth(0, 3.2, t)), 'room');
  // S2: the hall: the roll vanishing round the corner
  add('hall', () => T.nobody, (u) => ({ pos: v3(N.hallX + 0.6, 4.4, N.DOOR.z - 1.2 + u * 0.8), look: v3(N.hallX - 0.8, 1.2, N.hallZB - 2), fov: 52 }), 'room');
  // S3/S6/S9: the hand slaps the button: a close on the clock, the face flips
  // the slap insert: in front of the clock face, a little to the bed's side, so the hand comes in from frame right
  const slap = (u) => { const c = N.raft.worldToLocal(N.clock.faceWorld()); return { pos: bedW(c.x - 1.9 + u * 0.15, c.y + 3.0 - u * 0.15, c.z + 2.9 - u * 0.2), look: bedW(c.x + 0.3, c.y + 0.1, c.z), fov: 50 }; };
  add('slap1', () => T.s1, slap, 'room');
  // S4: wide on the sea-side wall: the window slides up, the boar climbs in (the bed's foot in the foreground)
  add('window', () => T.s1 + 0.85, (u) => ({ pos: v3(-3.2 + u * 0.6, 7.4, 6.6), look: v3(RX - 0.5, 4.0, -3.8), fov: 60 }), 'room');
  // S5: the calendar close: TUESDAY readable, her hands tear it
  add('calendar', () => T.boar - 0.2, (u) => { const c = N.cal.position; return { pos: c.clone().add(v3(-0.4 + u * 0.2, -1.6, 7.6 - u * 0.5)), look: c.clone().add(v3(-1.0, -2.2, 0)), fov: 50 }; }, 'room');
  // S6: she nods at him and climbs out
  add('boarOut', () => T.boar + 0.9, (u) => ({ pos: v3(-4.4, 6.6, 3.0 + u * 0.4), look: v3(RX - 1.6, 3.6, -3.4), fov: 60 }), 'room');
  add('slap2', () => T.s2, slap, 'room');
  // S7: the eagle at the foot of the bed, staring: from beside the headboard, his feet under the duvet in the foreground
  add('eagle', () => T.s2 + 0.95, (u) => { const B = W.bedK; return { pos: bedW(B.cx + 2.6, B.top + 4.2, B.head + 2.6 - u * 0.5), look: bedW(B.cx + 0.2, B.top + 2.2, B.foot + 3.2), fov: 54 }; }, 'room');
  // S8: insert: the clipboard (the doodle, the X)
  add('clip', () => T.l5, (u) => { const p = W.clipCentre(); const f = W.eagleFwd(); return { pos: p.clone().addScaledVector(f, 2.4).add(v3(0.9, 2.9 - u * 0.2, 0)), look: p.clone().add(v3(0, -0.05, 0)), fov: 46 - u * 3 }; }, 'room');
  // S9: the eagle looks up again (the B&W beat on "bad")
  add('eagleUp', () => T.notes2 - 0.2, (u) => { const B = W.bedK, h = W.eagleHead(); return { pos: bedW(B.cx + 2.9, B.top + 2.6, B.foot - 2.6 - u * 0.4), look: h.clone().add(v3(0, -1.3, 0)), fov: 44 }; }, 'room');
  // S10: the contract rewrites itself on the floor, a low dolly toward the door
  add('rewrite', () => T.these, (u) => { const a = v3(-2.0, 1.1, 5.6), b = v3(-6.4, 1.0, 5.2); return { pos: lp3(a, b, easeInOut(u)), look: v3(-RX - 3, 0.4, N.DOOR.z - 0.6 - u * 2), fov: 54 }; }, 'room');
  add('slap3', () => T.s3, slap, 'room');
  // S11: the floor ripples, the bed lurches (wide, from the door side)
  add('ripple', () => T.s3 + 1.05, (u) => ({ pos: v3(-6.8 + u * 1.2, 8.6 - u * 0.8, 7.6 - u * 1.4), look: v3(0.6, 1.6, -3.6), fov: 62 }), 'room');
  // S12: the eagle in a neckerchief at the headboard, a lookout (low)
  add('crew', () => T.l8, (u) => { const e = W.eagle.root.position; return { pos: e.clone().add(v3(3.2 - u * 1.0, 2.0 + u * 0.3, 7.4 - u * 1.6)), look: e.clone().add(v3(0, 3.0, 0)), fov: 50 }; }, 'room');
  // S13: the launch, inside: behind the bed, the wall falls away, the vortex, the bed slides out to the light
  add('launchIn', () => T.launch, (u) => ({ pos: v3(-6.4 + u * 1.2, 7.8 - u * 0.5, -5.0 + u * 0.8), look: v3(RX + 4, 2.4, -2.2), fov: 62 }), 'room');
  // S14: the launch, outside: the house from the water's edge, the bed slides down the ramp and splashes in
  add('launchOut', () => T.launch + 1.02, (u) => ({ pos: v3(RX + 36 - u * 3, 0.6, 21), look: v3(RX + 9, -1.2, -4), fov: 56 }), 'beach');
  // S15: snooze four at sea: the slap, the sea behind
  add('slap4', () => T.s4, slap, 'sea');
  // S16: the clock grows at the foot of the bed and gets its hat (medium-wide from the side)
  add('captain', () => T.s4 + 1.0, (u) => { const r = R(); return { pos: bedW(14.5 - u * 2.6, 7.5 - u * 0.6, 5.0 + u * 1.2), look: bedW(-0.4, 5.2, 4.2), fov: 60 }; }, 'sea');
  // S17: wide and tall: the rope over the captain's bell, him hanging above the waves
  add('anchor', () => T.l10, (u) => { const B = W.bedK; return { pos: bedW(B.cx + 20 - u * 1.5, 2.2, B.foot + 13), look: bedW(B.cx + 0.5, 3.6, B.foot + 1.8), fov: 58 }; }, 'sea');
  // S18: "The captain will go down with the ship.": the clock-captain at the foot of the bed, a low heroic angle, the sea behind
  add('anchorClose', () => T.l11, (u) => { const c = N.clock.faceWorld(), f = new THREE.Vector3(0, 0, 1).applyQuaternion(N.clock.getWorldQuaternion(new THREE.Quaternion())), sd = new THREE.Vector3().crossVectors(v3(0, 1, 0), f).normalize(), sg = +(Q.get('capside') || -3.2);
    const lo = +(Q.get('caplook') || -3.7), fv = +(Q.get('capfov') || 28);
    return { pos: c.clone().addScaledVector(f, 11.5 - u * 1.2).addScaledVector(sd, sg * (5.0 - u * 0.8)).add(v3(0, -2.4, 0)), look: c.clone().add(v3(0, 0.2 + (lo ? 2.2 : 0), 0)).addScaledVector(sd, lo), fov: fv }; }, 'sea');
  // S19: snooze five: the giant clock face flips to 7:45 against the sky
  add('face745', () => T.s5, (u) => { const c = N.clock.faceWorld(), f = new THREE.Vector3(0, 0, 1).applyQuaternion(N.clock.getWorldQuaternion(new THREE.Quaternion())); return { pos: c.clone().addScaledVector(f, 9.5 - u * 1.2).add(v3(0, -1.6, 0)), look: c.clone().add(v3(0, 0.4, 0)), fov: 44 }; }, 'sea');
  // S20: the bed-boat runs up the island's beach; the court on the sand
  add('arrive', () => T.s5 + 0.75, (u) => { const C = N764.COURT; return { pos: v3(C.x + 15 - u * 2, 8.5 - u * 1.2, C.z + 52 - u * 3), look: v3(C.x - 2, 2.5, C.z - 2), fov: 54 }; }, 'court');
  // S21: the jury box: three ostriches, heads tilting together
  add('jury', () => T.l13, (u) => { const j = W.juryP(); return { pos: j.clone().add(v3(-12.5 + u * 2.0, 5.6, 13.5 - u * 1.6)), look: j.clone().add(v3(0, 4.0, 0)), fov: 50 }; }, 'court');
  // S22: the lead asleep at the defence table, the pillow in a tiny tie beside him
  add('lawyer', () => T.l14, (u) => { const d = W.defP(); return { pos: d.clone().add(v3(0.1 + u * 0.6, 4.4 - u * 0.2, -11.6 + u * 1.2)), look: d.clone().add(v3(0.1, 2.8, 2.45)), fov: 54 }; }, 'court');
  // S23: low medium on the owl at the bench, the coffee beside the gavel
  add('owl', () => T.l15, (u) => { const b = W.owlHead(); return { pos: b.clone().add(v3(1.6 - u * 0.9, -2.2, 10.5 - u * 2.0)), look: b.clone().add(v3(0, -0.7, 0)), fov: 48 }; }, 'court');
  add('owlWide', () => T.owl2 - 0.1, (u) => { const b = W.owlHead(); const k = easeInOut(u); return { pos: b.clone().add(v3(0.6, -0.3 - 0.2 * k, 7.5 - 3.2 * k)), look: b.clone().add(v3(0, 0.1, 0)), fov: 42 - 6 * k }; }, 'court');
  // S24: the clock shuffles into the witness box
  add('witness', () => T.l16, (u) => { const w = W.witP(); return { pos: w.clone().add(v3(14 - u * 2.6, 7.4 - u * 0.6, 18 - u * 2.0)), look: w.clone().add(v3(0, 4.2, 0)), fov: 56 }; }, 'court');
  // S25: CLIMAX: the hammer draws back (medium on the clock)
  add('climaxA', () => T.l16e, (u) => { const c = N.clock.faceWorld(), f = new THREE.Vector3(0, 0, 1).applyQuaternion(N.clock.getWorldQuaternion(new THREE.Quaternion())); return { pos: c.clone().addScaledVector(f, 13 - 3.0 * easeInOut(u)).add(v3(0, -0.6, 0)), look: c.clone().add(v3(0, 1.0, 0)), fov: 46 }; }, 'court');
  // S26: the ring: wide, the dome, the rings over the sand, the jury blown back
  add('climaxB', () => T.ring - 0.04, (u) => { const C = N764.COURT; return { pos: v3(C.x + 3 + u * 1.5, 17 + u * 1, C.z + 44 + u * 3), look: v3(C.x - 4, 3.5, C.z - 5), fov: 56 }; }, 'court');
  // S27: aftermath: the Moai's brows, then the coffee rippling with him asleep behind
  add('moai', () => T.ring + 1.0, (u) => { const m = W.moaiFace(); return { pos: m.clone().add(v3(1.5, 0.9, 10.5 - u * 0.6)), look: m.clone().add(v3(0, -0.5, 0)), fov: 44 }; }, 'court');
  add('coffee', () => T.ring + 1.55, (u) => { const c = N.coffee.getWorldPosition(v3()); return { pos: c.clone().add(v3(1.2, 1.3, 3.6 - u * 0.3)), look: c.clone().add(v3(0, 0.45, 0)), fov: 46 }; }, 'court');
  // S28: the verdict: the gavel, the jury nod as one, his blissful smile
  add('gavel', () => T.l17, (u) => { const b = W.owlHead(); return { pos: b.clone().add(v3(-4.6, -0.9, 9.6 - u * 0.6)), look: b.clone().add(v3(1.2, -1.7, 0)), fov: 52 }; }, 'court');
  add('jurynod', () => T.sleeping2 - 0.1, (u) => { const j = W.juryP(); return { pos: j.clone().add(v3(-10.5, 5.0, 11.8 - u * 0.6)), look: j.clone().add(v3(0, 4.2, 0)), fov: 50 }; }, 'court');
  add('smile', () => T.nine2 - 0.55, (u) => { const h = H(W.lead); return { pos: h.clone().add(v3(0.6, 0.3, -8.6 + u * 0.8)), look: h.clone().add(v3(0, -0.8, 0)), fov: 46 }; }, 'court');
  // S29: silent: he pulls an invisible duvet to his chin (a medium)
  add('duvetPull', () => T.l17e, (u) => { const h = H(W.lead); return { pos: h.clone().add(v3(2.0, -0.3, -9.6 + u * 0.4)), look: h.clone().add(v3(0, -1.0, 0)), fov: 50 }; }, 'court');
  // S30: Wednesday: the RGB glitch, the bedroom in morning light, the clock ringing at 7:00, he sits up
  add('wake', () => T.wake, (u) => { const B = W.bedK; return { pos: bedW(B.cx + 0.8, B.top + 6.2, B.foot + 8.6 - u * 0.5), look: bedW(B.cx - 0.8, B.top + 2.4, B.head + 2.4), fov: 56 }; }, 'room');
  // S31: the calendar: WEDNESDAY
  add('calWed', () => T.wed - 0.15, (u) => { const c = N.cal.position; return { pos: c.clone().add(v3(-1.2, -1.5, 6.2 - u * 0.5)), look: c.clone().add(v3(-0.2, -1.5, 0)), fov: 46 }; }, 'room');
  // S32: through his window: the picnic on the beach below, on the Tuesday page
  add('picnic', () => T.wed + 0.95, (u) => { const p = N.picnicP; return { pos: v3(RX + 1.2 + u * 0.4, (N.WIN.y0 + N.WIN.y1) / 2 + 1.0, N.WIN.z + 0.6), look: p.clone().add(v3(0, 1.4, 0)), fov: 54 - u * 3 }; }, 'room');
  // S33: back on him: the hand creeps to the button (the camera of frame 0: the loop)
  add('bedEnd', () => T.creep, (u, t) => bed0(u, t, 0), 'room');
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}
const shotLoc = (name) => (W.shots.find((s) => s.name === name) || {}).loc;

// ---- the raft (the floor section, the bed): where it is at t ----
function raftAt(t) {
  const N = W.N, r = N.raft, B0 = N.raftHome;
  r.position.copy(B0); r.rotation.set(0, 0, 0);
  const loc = W.loc;
  if (loc === 'room' || loc === 'beach') {
    // snooze three: the floor ripples, the bed lurches; the launch: it slides +x out of the gate, down the ramp, into the sea
    const lurch = t > T.s3 + 0.9 && t < T.launch + 0.2 ? Math.sin((t - T.s3 - 0.9) * 5.2) * 0.05 * Math.exp(-Math.max(0, t - T.bed - 0.4) * 0.4) : 0;
    r.rotation.z = lurch; r.rotation.x = lurch * 0.4;
    if (t >= T.launch && t < T.s4) {
      const a = T.launch + 0.55, dist = Math.max(0, t - a);
      const s = dist <= 0 ? 0 : 7 * dist * dist + 6 * dist;            // accelerating slide (units along the path)
      // the path: along the floor to the gate's hinge (x = RX), down the ramp (35 deg), then the wet sand and the water
      const x0 = B0.x, hingeX = RX - 0.2, rampL = RH, ang = W.gateAng;
      const d1 = hingeX - x0;
      if (s < d1) r.position.x = x0 + s;
      else if (s < d1 + rampL) { const q = s - d1; r.position.set(hingeX + q * Math.cos(ang), -q * Math.sin(ang) + W.rampLift * smooth(0, 0.6, q), B0.z); r.rotation.z = -ang * smooth(0, 1.2, q); }   // lifted: the tilt lags the slide and its edge rode 0.18 into the ramp (clip.sh)
      else { const q = s - d1 - rampL; const ex = hingeX + rampL * Math.cos(ang); r.position.set(ex + q, lerp(-rampL * Math.sin(ang), WATER - 0.2, smooth(0, 6, q)) + W.rampLift * (1 - smooth(0, 2.5, q)), B0.z); r.rotation.z = -ang * (1 - smooth(0, 5, q)) + 0.05 * Math.sin(q * 0.8) * smooth(4, 8, q); }
      if (s >= d1 + rampL) { const q = s - d1 - rampL; r.position.y += 0.35 * Math.sin(t * 2.1) * smooth(5, 10, q); }
    }
  } else if (loc === 'sea') {
    // at sea: sailing +x (its foot, the bow, first), bobbing
    const ts = t - T.s4;
    r.position.set(N764.SEA.x + ts * 2.2, WATER + W.deckFloat + 0.32 * Math.sin(t * 1.7), N764.SEA.z);
    r.rotation.set(0.035 * Math.sin(t * 1.3 + 0.5), Math.PI / 2, 0.045 * Math.sin(t * 1.7));
  } else if (loc === 'court') {
    // beached on the island's shore below the court, its bow toward the court (-z)
    const C = N764.COURT, k = easeOut(clamp((t - T.s5 - 0.75) / 1.6));
    r.position.set(C.x - 3, lerp(WATER + W.deckFloat, N.courtY(-3, 44) + 0.6, smooth(0.55, 1, k)), C.z + lerp(70, 46, k));
    r.rotation.set(-0.03 * k, Math.PI, 0.02 * Math.sin(t * 1.5) * (1 - k));
  }
  r.updateMatrixWorld(true);
}

// ---- the lead ----
function lieBase(c, t) {
  const B = W.bedK, m = c.m;
  setParent(c.root, W.N.raft);
  rs(c);
  c.root.rotation.set(-Math.PI / 2 + W.lieTilt, 0, 0);
  c.root.position.set(W.lie.x, W.lie.y, W.lie.z);
  c.neck.rotation.x = 0.55;
  c.torso.rotation.x = 0.012 * Math.sin(t * 1.6);       // breathing
  void B; void m;
}
// the hand that reaches the clock (the side toward the nightstand) and the other, resting on the duvet
function armsLying(c, t, reachK, press) {
  const N = W.N, B = W.bedK, side = W.clockSide, other = 1 - side;
  const btn = N.clock.buttonWorld();
  const rest = N.raft.localToWorld(v3(W.lie.x + W.clockDir * 1.0, W.duvetTop(W.lie.x + W.clockDir * 1.0, W.lie.chestZ + 1.4) + 0.22, W.lie.chestZ + 1.4));
  const tgt = lp3(rest, btn.clone().add(v3(0, 0.12 + 0.18 * (1 - press), 0)), reachK);
  reach(c, side, tgt, N.raft.localToWorld(v3(W.clockDir * 0.6, -1, 0.5)).sub(N.raft.position).normalize(), 1);
  const rest2 = N.raft.localToWorld(v3(W.lie.x - W.clockDir * 0.6, W.duvetTop(W.lie.x - W.clockDir * 0.6, W.lie.chestZ + 1.9) + 0.22, W.lie.chestZ + 1.9));
  reach(c, other, rest2, N.raft.localToWorld(v3(-W.clockDir * 1, 0.15, 0.5)).sub(N.raft.position).normalize(), 1);
  if (Q.get('dbgarm')) { const f = (v) => JSON.stringify(N.raft.worldToLocal(v.clone()).toArray().map((x) => +x.toFixed(2))); console.warn('ARM side', side, 'other', other, 'sh0', f(c.arms[side].getWorldPosition(v3())), 'tgt', f(tgt), 'hand', f(handOf(c, side)), 'sh1', f(c.arms[other].getWorldPosition(v3())), 'rest2', f(rest2), 'hand2', f(handOf(c, other))); }
  void B;
}
function sitBase(c, seatTop, pos, yaw) {   // seated on a chair: thighs forward, shins down
  const m = c.m; rs(c);
  c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2; }); c.knee.forEach((k) => { k.rotation.x = Math.PI / 2; });
  c.root.position.set(pos.x, seatTop + m.legT - m.hip, pos.z); c.root.rotation.y = yaw;
}
function poseLead(t) {
  const c = W.lead, N = W.N, sh = W.shName, loc = W.loc;
  c.root.visible = true;
  let fc = 'sleepy', closed = true;
  if (loc === 'room' || loc === 'beach' || (loc === 'sea' && !['anchor', 'anchorClose', 'face745'].includes(sh))) {
    if (sh === 'wake' || sh === 'calWed' || sh === 'picnic') {             // Wednesday: sits up
      setParent(c.root, N.raft); rs(c);
      const k = easeOut(clamp((t - T.wake - 0.12) / 0.38));
      c.legs.forEach((l) => { l.rotation.x = -Math.PI / 2; });
      c.root.position.set(W.lie.x, W.bedK.top + c.m.legT - c.m.hip + 0.05, W.sitZ);
      c.torso.rotation.x = lerp(-1.25, 0.04, k);
      c.neck.rotation.x = lerp(0.5, 0.0, k);
      armsDown(c);
      const hb = c.root.localToWorld(xs(1.6, 1.8, 1.8)), hb2 = c.root.localToWorld(xs(-1.6, 1.8, 1.8));
      reach(c, 0, hb, v3(1, 0, 0), 0.6); reach(c, 1, hb2, v3(-1, 0, 0), 0.6);
      fc = k < 0.5 ? 'shocked' : t < T.wed + 0.3 ? 'surprised' : 'glad764'; closed = false;
      W.duvetLie.visible = false; W.duvetSit.visible = true;
    } else if (W.onRaftLying(t)) {
      lieBase(c, t);
      W.duvetLie.visible = !Q.get('nod'); W.duvetSit.visible = false;
      // the reaching hand: on the button at frame 0, back to the duvet, a slap each snooze; the creep at the end
      let reachK = 0, press = 0;
      const sl = T.slap.filter((x) => x >= 0);
      if (t < 0.5) { reachK = 1 - smooth(0.18, 0.5, t); press = 1 - smooth(0.05, 0.2, t); }
      for (const a of sl) { if (t > a - 0.32 && t < a + 0.6) { reachK = Math.max(reachK, t < a ? easeInOut(clamp((t - a + 0.32) / 0.32)) : 1 - smooth(a + 0.22, a + 0.6, t)); press = Math.max(press, pulse(t, a - 0.02, 0.22)); } }
      if (t >= T.creep) { const k = clamp((t - T.creep) / (T.end - T.creep)); reachK = smooth(0, 1, k * 1.0) * 0.98 + (k > 0.995 ? 0.02 : 0); press = k > 0.995 ? 1 : 0; reachK = Math.min(1, smooth(0.0, 1.0, k) * 1.02); }
      W.press = press;
      armsLying(c, t, reachK, press);
      fc = 'sleepy'; closed = true;
      if (sh === 'eagle' || sh === 'eagleUp') { fc = 'sleepy'; }
    } else { c.root.visible = false; }
  } else if (loc === 'sea') {                                                  // the anchor: hung by one hand from the rope
    setParent(c.root, N.raft); rs(c);
    const side = W.clockSide, sway = 0.06 * Math.sin(t * 1.3), twist = 0.12 * Math.sin(t * 0.7);
    c.root.rotation.set(0, Math.PI / 2 + twist, sway);
    c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const sh0 = c.arms[side].getWorldPosition(v3());
    reach(c, side, sh0.clone().add(N.raft.localToWorld(v3(0, 3, 0)).sub(N.raft.position).normalize().multiplyScalar(4)), v3(0, 0, 1), 1);
    const other = 1 - side; c.arms[other].quaternion.identity(); c.arms[other].rotation.set(0.08, 0, (other ? -1 : 1) * 0.1 * (W.sx ?? 1)); c.elbow[other].rotation.x = -0.2;
    c.legs[0].rotation.x = 0.05 * Math.sin(t * 1.1); c.legs[1].rotation.x = -0.05 * Math.sin(t * 1.1 + 0.4);
    c.neck.rotation.x = 0.18; c.neck.rotation.z = 0.12;
    // move the body so that hand meets the rope's end
    const hw = handOf(c, side), hl = N.raft.worldToLocal(hw.clone()), rp = W.ropeEnd();
    c.root.position.add(rp.clone().sub(hl));
    fc = 'bliss764'; closed = false;
  } else if (loc === 'court') {
    const d = W.N.DEF, C = N764.COURT;
    setParent(c.root, W.N.court);
    if (sh === 'arrive') { c.root.visible = false; }
    else {
      sitBase(c, W.seatTop, v3(d.x + W.leadDX, 0, d.z + 2.45), Math.PI);
      c.torso.rotation.x = 0.2 + 0.015 * Math.sin(t * 1.5);
      const up = smooth(T.nine2 - 0.7, T.nine2 - 0.3, t);   // the head comes up for the smile and stays up for the duvet pull
      c.torso.rotation.x -= 0.14 * up;
      c.neck.rotation.x = 0.28 - 0.38 * up; c.neck.rotation.z = 0.2 * (1 - up);
      // hands on the table top, or pulling the invisible duvet to his chin
      const pull = smooth(T.l17e + 0.1, T.l17e + 0.75, t);
      const blow = t > T.ring && t < T.ring + 1.2 ? 0.05 * Math.sin((t - T.ring) * 30) * Math.exp(-(t - T.ring) * 4) : 0;
      c.torso.rotation.x += blow;
      const tb = W.N.court.localToWorld(v3(d.x + W.leadDX, W.N.defTop - N764.COURTY + 0.15 + N764.COURTY, d.z + 0.6));
      const chin = H(c).add(v3(0, -1.35, 0)).add(W.N.court.localToWorld(v3(0, 0, -1)).sub(W.N.court.position).multiplyScalar(0.9));
      for (const s of [0, 1]) {
        const off = W.N.court.localToWorld(v3((s ? -1 : 1) * 1.0 * (W.sx ?? 1), 0, 0)).sub(W.N.court.position);
        const off2 = W.N.court.localToWorld(v3((s ? -1 : 1) * 0.35 * (W.sx ?? 1), 0, 0)).sub(W.N.court.position);
        reach(c, s, lp3(tb.clone().add(off), chin.clone().add(off2), pull), v3(0, -1, 0.3), 1);
      }
      fc = t > T.nine2 - 0.35 || pull > 0 ? 'bliss764' : 'sleepy'; closed = fc === 'sleepy';   // the blissful smile: eyes shut, the small smile
      void C;
    }
  }
  c.root.updateMatrixWorld(true);
  face(c, fc, t, 0.2, { closed });
}

// ---- the villagers ----
function vPlace(v, parent, p, yaw) { setParent(v.root, parent); v.root.position.copy(p); v.root.rotation.set(0, yaw, 0); v.root.visible = true; }
const bonePos = (v, name) => { const b = v.bones[name]; v.root.updateMatrixWorld(true); return b ? b.getWorldPosition(v3()) : v.root.getWorldPosition(v3()).add(v3(0, v.height * 0.5, 0)); };
function poseBoar(t) {
  const v = W.boar, N = W.N, sh = W.shName;
  v.root.visible = false; W.sack.visible = false;
  const inRoom = t >= T.s1 + 0.85 && t < T.s2;
  if (inRoom && ['window', 'calendar', 'boarOut'].includes(sh)) {
    // outside the window (on her ladder) -> over the sill -> to the calendar -> tear -> nod -> back out
    const Wn = N.WIN, sill = v3(RX - 0.1, Wn.y0, Wn.z), out = v3(RX + 1.6, Wn.y0 - v.height * 0.55, Wn.z), inn = v3(RX - 2.2, 0, Wn.z), cal = v3(N.cal.position.x - 2.0, 0, -RZ + 1.7);
    const tIn0 = T.s1 + 2.0, tIn1 = tIn0 + 0.9, tCal = T.boar - 0.35, tTear = T.boar + 0.05, tNod = T.boar + 1.0, tOut0 = T.boar + 1.45, tOut1 = tOut0 + 0.8;
    let p, yaw, clip = 'idle', ct = t, lean = 0, squash = null, hop = null;
    if (t < tIn0) { const k = smooth(T.s1 + 1.15, tIn0, t); p = lp3(out.clone().add(v3(0, -2.2, 0)), out, k); yaw = -Math.PI / 2; clip = 'walk'; lean = 0.15; }
    else if (t < tIn1) { const k = (t - tIn0) / (tIn1 - tIn0); p = lp3(out, inn, easeInOut(k)); p.y = lerp(out.y, 0, easeInOut(k)) + Math.sin(Math.PI * k) * (Wn.y0 + 0.6 - lerp(out.y, 0, 0.5)) ; yaw = -Math.PI / 2; lean = 0.45 * Math.sin(Math.PI * k); squash = [1.04, 1 - 0.18 * Math.sin(Math.PI * k)]; clip = 'idle'; }
    else if (t < tCal) { const k = smooth(tIn1, tCal, t); p = lp3(inn, cal, k); yaw = Math.atan2(cal.x - inn.x, cal.z - inn.z); clip = 'walk'; ct = k * 3; }
    else if (t < tNod) { p = cal; yaw = Math.PI * 0.62; clip = t < tTear + 0.4 ? 'point' : 'idle'; ct = t - tCal; }
    else if (t < tOut0) { p = cal; yaw = lerp(Math.PI, Math.atan2(W.lead.root.getWorldPosition(v3()).x - cal.x, 9 - cal.z) + 0.6, smooth(tNod, tNod + 0.25, t)); clip = 'idle'; ct = t; lean = W.nodK(t, tNod); }
    else if (t < tOut1) { const k = (t - tOut0) / (tOut1 - tOut0); p = lp3(cal, inn, easeInOut(k)); yaw = Math.atan2(inn.x - cal.x, inn.z - cal.z); clip = 'walk'; ct = k * 2.6; }
    else { const k = clamp((t - tOut1) / 0.8); p = lp3(inn, out, easeInOut(k)); p.y = lerp(0, out.y, easeInOut(k)) + Math.sin(Math.PI * k) * (Wn.y0 + 0.6); yaw = Math.PI / 2; lean = 0.45 * Math.sin(Math.PI * k); squash = [1.04, 1 - 0.18 * Math.sin(Math.PI * k)]; hop = null; }
    vPlace(v, W.scene, p, yaw); v.body(clip, ct); v.fx({ lean, squash, hop }); v.face({ eyes: t > tNod && t < tOut0 ? 'happy' : blinkEyes(t, 3) });
    // the sack in her left hand; the torn page in her right, then into the sack
    v.root.updateMatrixWorld(true);
    const wl = bonePos(v, 'Wrist_L'), wr = bonePos(v, 'Wrist_R');
    W.sack.visible = true; W.sack.position.copy(wl).add(v3(0, -W.sack.userData.h * 0.85, 0)); W.sack.rotation.set(0, yaw, 0);
    W.boarHandR = wr;
  }
  // the picnic (end)
  if (sh === 'picnic') { const P = W.N.picnicP; vPlace(v, W.scene, P.clone().add(v3(-3.6, 0, 1.2)), 1.2); v.body('clap', t); v.fx({}); v.face({ eyes: 'happy' }); }
}
function poseEagle(t) {
  const v = W.eagle, N = W.N, sh = W.shName, B = W.bedK;
  v.root.visible = false; W.clipboard.visible = false; W.kerchief.visible = false;
  const room = ['eagle', 'clip', 'eagleUp', 'rewrite', 'slap3', 'ripple'];
  if (room.includes(sh) || (sh === 'slap2' && t > T.s2 + 0.4)) {
    // at the foot of the bed, staring; writes; looks up
    const p = N.raft.localToWorld(v3(B.cx + 0.4, 0, B.foot + 3.4));
    vPlace(v, W.scene, p, Math.PI);
    const writing = t > T.l5 + 0.2 && t < T.notes2 - 0.05;
    v.body(writing ? 'talk' : 'idle', t * (writing ? 0.6 : 1)); v.fx({ lean: writing ? 0.14 : 0.0, tilt: sh === 'eagleUp' ? -0.04 : 0 });
    v.face({ eyes: writing ? 'squint' : t > T.bad - 0.1 && t < T.bad + 0.8 ? 'angry' : 'open', talk: 0 });   // unblinking
    W.clipboard.visible = true; W.placeClipboard(v, writing);
  } else if (sh === 'crew' || sh === 'launchIn' || sh === 'launchOut' || sh === 'slap4' || sh === 'captain' || sh === 'anchor' || sh === 'face745') {
    // the lookout at the headboard (then the bow): on the deck beside the bed's head, a wing to the brow
    const atBow = W.loc === 'sea';
    const pl = atBow ? v3(B.cx - 3.4, W.deckTop, B.foot + 1.0) : v3(B.cx + W.eagleX, W.deckTop, B.head + 1.6);   // clear of the mattress (3.6 put a wing 0.2 in) and of the ramp under the raft's edge (clip.sh)
    if (!atBow) pl.y += 0.17 * clamp(-N.raft.rotation.z / W.gateAng);   // on the ramp his toes would dip into it (clip.sh)
    vPlace(v, N.raft, pl, atBow ? 0 : Math.PI * 0.85);
    v.body(sh === 'crew' && t > T.crew - 0.4 ? 'point' : 'idle', t - T.l8); v.fx({ lean: -0.05, turn: 0.1 * Math.sin(t * 0.9) });
    v.face({ eyes: blinkEyes(t, 9) });
    W.kerchief.visible = true; W.placeKerchief(v);
  } else if (sh === 'picnic') {
    const P = N.picnicP; vPlace(v, W.scene, P.clone().add(v3(2.6, 0, -3.6)), -0.5); v.body('cheer', t); v.fx({}); v.face({ eyes: 'happy' });
    W.kerchief.visible = true; W.placeKerchief(v);
  }
}
function poseCourt(t) {
  const N = W.N, sh = W.shName, inCourt = W.loc === 'court';
  const all = [W.owl, W.twinA, W.twinB, ...W.jury]; all.forEach((v) => { v.root.visible = false; });
  W.robeG.visible = false; N.roll.visible = false;
  const ringK = t > T.ring ? Math.exp(-(t - T.ring) * 1.6) * smooth(T.ring, T.ring + 0.08, t) : 0;   // the blast
  if (inCourt) {
    // the owl behind the bench on its dais, eyes wide
    const C = N.court, bp = N.BENCH.clone().add(v3(0, W.daisTop - N.BENCH.y, -2.5));   // -2.5: his belly touched the bench panel at -2.3 (clip.sh)
    vPlace(W.owl, C, bp, 0);
    const bang = t > T.gavel - 0.3 && t < T.gavel + 0.5;
    W.owl.body(bang ? 'point' : 'idle', bang ? t - T.gavel + 0.3 : t); W.owl.fx({ lean: -0.25 * ringK, squash: ringK > 0.01 ? [1 + 0.05 * ringK, 1 - 0.06 * ringK] : null });
    W.owl.face({ eyes: t < T.wide - 0.15 ? 'half' : 'wide' });
    W.robeG.visible = true; W.placeRobe();
    // the twins beside the bench, the roll between them
    const ta = N.BENCH.clone().add(v3(6.2, 0, 4.6)), tb = N.BENCH.clone().add(v3(10.8, 0, 4.6));
    vPlace(W.twinA, C, ta, -0.15); vPlace(W.twinB, C, tb, -0.15);
    for (const [i, v] of [[0, W.twinA], [1, W.twinB]]) {   // matching: the same clip at the same time, blinks together
      const nod = t > T.l17 + 1.3 && t < T.l17 + 2.3;
      v.body('idle', t); v.fx({ lean: -0.3 * ringK + (nod ? W.nodK(t, T.l17 + 1.3) : 0), hop: hopAt(t, T.court - 0.1, 0.4) }); v.face({ eyes: blinkEyes(t, 21) });
    }
    N.roll.visible = true; W.placeRoll();
    // the jury: three ostriches, heads tilting together (one clip, the same tilt), feathers back on the ring, nodding as one
    W.jury.forEach((v, i) => {
      const p = W.juryLocal[i]; vPlace(v, N.jury, p, 0);
      const nod = t > T.sleeping2 + 0.1 && t < T.sleeping2 + 1.2;
      v.body('idle', t * 0.8 + 0.4);
      const tilt = 0.24 * Math.sin(Math.PI * clamp((t - T.ostriches + 0.2) / 1.4)) * (t > T.ostriches - 0.2 && t < T.ostriches + 1.2 ? 1 : 0) + 0.16 * Math.sin(Math.PI * clamp((t - T.l13 - 0.1) / 0.9)) * (t < T.l13 + 1 ? 1 : 0) * (t > T.l13 ? 1 : 0);
      v.fx({ tilt, lean: -0.42 * ringK + (nod ? W.nodK(t, T.sleeping2 + 0.1) : 0), squash: ringK > 0.01 ? [1 + 0.06 * ringK, 1 - 0.08 * ringK] : null });
      v.face({ eyes: ringK > 0.2 ? 'shut' : t > T.l17 && t < T.l17e ? 'half' : blinkEyes(t, 31) });   // all blink together
    });
  }
  if (sh === 'picnic') {
    const P = N.picnicP;
    vPlace(W.owl, W.scene, P.clone().add(v3(3.4, 0, 2.2)), -2.2); W.owl.body('clap', t + 0.3); W.owl.fx({}); W.owl.face({ eyes: 'wide' });
    W.jury.forEach((v, i) => { vPlace(v, W.scene, P.clone().add(v3(-2.2 + i * 2.4, 0, 6.6 + (i % 2) * 0.8)), Math.PI + 0.2 * (i - 1)); v.body(i === 1 ? 'cheer' : 'clap', t + i * 0.2); v.fx({}); v.face({ eyes: 'happy' }); });
  }
}

// ---- props each frame ----
function propsAt(t) {
  const N = W.N, sh = W.shName, loc = W.loc;
  // the clock: on the nightstand; at sea it grows to wardrobe size at the foot of the bed with a captain's hat; in court in the witness box
  const ck = N.clock;
  ck.setTime(clockIdx(t));
  ck.parts.hat.visible = false; ck.parts.hat.rotation.set(0, 0, 0); ck.parts.hat.position.set(0, 2.62, 0);
  let ring = 0, draw = 0;
  if (loc === 'room' && t >= T.wake && t < T.wed + 0.6) ring = 1;               // Wednesday: 7:00, ringing, it stops after "Wednesday"
  if (loc === 'room' && t >= T.end - 0.6) ring = 0.8;                            // and rings again as his hand creeps back (frame 0 presses it)
  for (const a of T.slap.filter((x) => x >= 0)) if (t > a - 0.55 && t < a) ring = Math.max(ring, 0.8);   // it rings for the moment before each slap
  if (loc === 'room' || loc === 'beach' || (loc === 'sea' && t < T.alarm - 0.1)) {
    setParent(ck, N.raft); ck.position.copy(N.clockHome); ck.rotation.set(0, N.clockHomeRy, 0); ck.scale.setScalar(N.clockS);
  } else if (loc === 'sea') {
    setParent(ck, N.raft);
    const k = easeOut(clamp((t - T.alarm + 0.1) / 0.9)), hop = clamp((t - T.alarm + 0.1) / 0.5);
    const foot = W.clockFoot;
    ck.position.copy(lp3(N.clockHome, foot, smooth(0, 1, hop))); ck.position.y += Math.sin(Math.PI * clamp(hop)) * 2.2;
    ck.rotation.set(0, lerp(N.clockHomeRy, W.clockFootRy, smooth(0, 1, hop)), 0);
    ck.scale.setScalar(lerp(N.clockS, W.clockBig, k * k * (3 - 2 * k)));
    ck.parts.hat.visible = t > T.captain - 0.15;
    if (ck.parts.hat.visible) { const d = smooth(T.captain - 0.15, T.captain + 0.12, t); ck.parts.hat.position.y = 2.62 + (1 - d) * 1.6; ck.parts.hat.rotation.z = 0.12 * (1 - d) + 0.06; }
  } else if (loc === 'court') {
    setParent(ck, N.court); ck.scale.setScalar(W.clockBig); ck.parts.hat.visible = true; ck.parts.hat.rotation.set(0.05, 0, 0.32); ck.parts.hat.position.set(0.25, 2.55, 0);   // askew
    const w = N.WIT, inBox = w.clone().add(v3(0, 0.5, 0));
    // shuffles in through the box's open back (it went through a side panel before: clip.sh), five hops, the last two
    // landing on the box's floor (0.5 up), each hop arcing clear of the floor's edge
    const k = clamp((t - T.l16 - 0.1) / 1.4), wl = (z, y) => N.court.worldToLocal(N.wit.localToWorld(v3(0, y, z)));
    const steps = 5, q = Math.min(k * steps, steps - 1e-6), i = Math.floor(q), f = q - i, zAt = (j) => -10.5 + 2.1 * j, hAt = (j) => (zAt(j) > -3.0 ? 0.5 : 0);
    const z = lerp(zAt(i), zAt(i + 1), easeInOut(f)), p = wl(z, 0); p.y = w.y + lerp(hAt(i), hAt(i + 1), easeInOut(f)) + (k < 1 ? Math.sin(Math.PI * f) * 0.8 : 0);
    if (t < T.l16) { p.copy(wl(zAt(0), 0)); p.y = w.y; }
    if (k >= 1) p.copy(inBox);
    ck.position.copy(p); ck.rotation.set(0, Math.PI / 2 - 0.4 + 0.55 + (k < 1 ? 0.12 * Math.sin(q * Math.PI) : 0), 0);
    if (t > T.l16e) { draw = smooth(T.l16e + 0.1, T.l16e + 0.75, t) * (t < T.ring ? 1 : 0); }
    if (t >= T.ring && t < T.ring + 1.05) ring = 1;
  }
  ck.ring(ring, t, draw);
  ck.press(W.loc === 'room' ? W.press || 0 : 0);
  // the contract ribbon: unrolls out of the clock to the corner (0..3.9 s), rewrites and grows (17.5..20.3), gone from the launch
  const cr = N.contract;
  if (cr) {
    let L = W.cLen1 * easeOut(clamp(t / 3.95)) ** 0.85;
    if (t > T.these) L = lerp(W.cLen1, cr.total, smooth(T.these + 0.2, T.these + 2.7, t));
    if (t >= T.creep) L = 0;
    cr.set(L, { shuffle: t > T.these + 0.1 && t < T.these + 2.6 ? 1 : 0, t });
    cr.visible = cr.visible && loc === 'room' && t < T.launch && !(t >= T.wake);
  }
  // the window sash (slides up for the boar, down after), the calendar page
  N.sash.position.y = N.sashY0 + W.sashLift * smooth(T.s1 + 0.95, T.s1 + 1.5, t) * (1 - smooth(T.boar + 2.55, T.boar + 2.95, t));
  const cal = N.cal, tear = smooth(T.boar + 0.05, T.boar + 0.35, t);
  cal.pivot.visible = t < T.boar + 0.9 || t >= T.creep;
  cal.pivot.rotation.set(0, 0, 0); cal.page.position.set(0, -cal.H / 2, 0.03); cal.page.rotation.set(0, 0, 0); cal.page.scale.set(1, 1, 1);
  if (t >= T.boar && t < T.boar + 0.9 && W.boarHandR) {
    // peel from the top-right corner, then the page rides in her hand, folding smaller
    const k2 = smooth(T.boar + 0.35, T.boar + 0.85, t);
    cal.pivot.rotation.x = -0.9 * tear;
    if (k2 > 0) { const lp = cal.worldToLocal(W.boarHandR.clone()); cal.page.position.lerp(lp, k2); cal.page.scale.setScalar(1 - 0.82 * k2); cal.page.rotation.set(-1.2 * k2, 0.4 * k2, 0.3 * k2); }
  }
  // the gate: falls outward on the launch (the hinge at the floor), a ramp to the wet sand; back up on Wednesday
  N.gate.rotation.z = 0;
  if (t >= T.launch && t < T.s4) { const k = clamp((t - T.launch - 0.05) / 0.5); N.gate.rotation.z = -(Math.PI / 2 + W.gateAng) * (k * k) * (1 - 0.04 * Math.sin(Math.max(0, t - T.launch - 0.55) * 14) * Math.exp(-Math.max(0, t - T.launch - 0.55) * 5)); }
  // the floor ripples on snooze three
  { const fl = N.floor.geometry.attributes.position, b = N.floorBase, a = t - T.s3 - 0.9, on = a > 0 && t < T.launch + 0.6;
    if (on || W.floorDirty) { for (let i = 0; i < fl.count; i++) { const x = b[i * 3], z = b[i * 3 + 2], r = Math.hypot(x - W.bedK.wx, z - W.bedK.wz); fl.setY(i, on ? 0.22 * Math.sin(r * 0.9 - a * 7) * Math.exp(-r * 0.05) * smooth(0, 0.4, a) * (1 - smooth(T.launch, T.launch + 0.6, t)) : 0); }
      fl.needsUpdate = true; N.floor.geometry.computeVertexNormals(); W.floorDirty = on; } }
  // the rope from the bed's foot leg, over the captain's bell, down to his hand
  W.rope.visible = loc === 'sea' && t > T.anchor - 1.0 && ['anchor', 'anchorClose', 'face745'].includes(sh);
  if (W.rope.visible) W.buildRope();
  // the court props: the gavel (raised and banged), the coffee ripples, the Moai's brows rise; the pillow and its tie on the chair
  if (loc === 'court') {
    const gb = W.owlHand(), bang = t - T.gavel;
    const lift = bang < -0.25 ? 0 : bang < 0 ? smooth(-0.25, -0.05, bang) : 1 - smooth(0, 0.06, bang);
    N.gavel.position.copy(N.block.position).add(v3(-1.2, 0.35 + 1.4 * lift, 0.2)); N.gavel.rotation.set(0, 0, -0.9 * lift);
    void gb;
    N.coffee.ripple(t < T.ring ? T.gavel : T.ring, t);
    if (t > T.ring - 0.02 && t < T.gavel) N.coffee.ripple(T.ring, t);
    const brow = smooth(T.ring + 1.2, T.ring + 1.45, t);
    W.brows.forEach((b, i) => { b.position.y = W.browY + 0.12 * brow; b.rotation.z = (i ? -1 : 1) * 0.12 * brow; });
    W.placePillow(t);
  }
  // the duvet on the raft follows it; the bed's own duvet stays hidden
  N.picnic.visible = sh === 'picnic';
  W.sandFall(t);
}

// ---- puffs: splashes, spray, sand, paper bits ----
function puffs(t) {
  const list = [], R = (i) => hash(i * 1.37 + 0.5);
  const emit = (t0, t1, rate, fn) => { const a = Math.max(t0, t - 4), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) list.push(fn(k / rate, k)); };
  // the launch: spray where the bed hits the water
  if (W.loc === 'beach' || W.shName === 'launchIn') {
    const tw = W.waterHitT;
    if (t > tw) for (let j = 0; j < 40; j++) { const a = (j / 40) * Math.PI * 2; list.push({ t0: tw + (j % 5) * 0.03, pos: W.waterHitP.clone().add(v3(Math.cos(a) * 3, 0.5, Math.sin(a) * 4)), vel: v3(Math.cos(a) * 10 + 8, 10 + R(j) * 10, Math.sin(a) * 9), rise: -9, size: 3.5 + R(j + 4) * 3, grow: 1.6, dur: 1.5 + R(j) * 0.6, color: '#f4fbff', alpha: 0.85 }); }
    emit(tw, tw + 1.4, 30, (t0, k) => ({ t0, pos: W.N.raft.position.clone().add(v3(-4 + R(k) * 3, 0.3, (R(k + 1) - 0.5) * 9)), vel: v3(-4 - R(k + 2) * 4, 3 + R(k + 3) * 3, (R(k + 4) - 0.5) * 6), rise: -4, size: 2.2 + R(k + 5) * 1.5, grow: 1.5, dur: 1.1, color: '#ffffff', alpha: 0.7 }));
  }
  // at sea: a bow wave and spray now and then
  if (W.loc === 'sea') emit(T.s4, T.s5 + 1, 10, (t0, k) => { const b = W.N.raft.localToWorld(v3((R(k) - 0.5) * 8, -0.4, W.bedK.foot + 3)); return { t0, pos: b, vel: v3(1.5, 1.2 + R(k + 1) * 1.6, (R(k + 2) - 0.5) * 5), rise: -1.4, size: 1.4 + R(k + 3) * 1.3, grow: 1.6, dur: 1.4, color: '#ffffff', alpha: 0.6 }; });
  // the ring: sand thrown up in a ring, then drifting down
  if (W.loc === 'court' && t > T.ring) {
    const c = W.N.court.localToWorld(W.N.WIT.clone().add(v3(0, 1, 0)));
    for (let j = 0; j < 64; j++) { const a = (j / 64) * Math.PI * 2 + R(j) * 0.1, r0 = 6 + R(j + 2) * 4; list.push({ t0: T.ring + R(j + 1) * 0.12, pos: c.clone().add(v3(Math.cos(a) * r0, -0.4, Math.sin(a) * r0)), vel: v3(Math.cos(a) * 22, 5 + R(j + 3) * 7, Math.sin(a) * 22), rise: -1.2, size: 3 + R(j + 4) * 3, grow: 1.8, dur: 2.6 + R(j + 5) * 0.8, color: '#e8d2a0', alpha: 0.55 }); }
  }
  W.smoke.set(t, list);
}

// ---- colour vs mono ----
function colourAt(t, sh) {
  const cm = W.cm;
  if (sh === 'eagleUp') { const k = smooth(T.bad - 0.05, T.bad + 0.02, t); return cm.set({ mono: k, contrast: 1.35, only: [W.clipboard], keepSat: 1.3 }); }
  return cm.set({ mono: 0 });
}

// the probe: vertices (skinned) of every visible cast member and contact prop inside a recorded box (shrunk by its rounding
// + 0.05), the mattress (below its top - 0.1) or the nightstand; prints the worst depth per pair: "CLIP t who/box:depth"
W.eagleX = +(Q.get('eaglex') || 3.95); W.rampLift = +(Q.get('ramplift') || 0.25);
function clipCheck(t) {
  const N = W.N, boxes = [], p = v3(), q = v3(), tmp = new THREE.Matrix4();
  W.scene.traverse((g) => { if (!g.userData.clipBoxes) return; for (let o = g; o; o = o.parent) if (!o.visible) return;
    g.userData.clipBoxes.forEach((b, i) => { const s = b.r + 0.05; boxes.push({ name: (g.name || [g.parent, g.parent?.parent].map((x) => x && (x.name || (x === W.N.raft ? 'raft' : x === W.N.room ? 'room' : x === W.N.gate ? 'gate' : x === W.N.court ? 'court' : x.type))).join('<')) + '#' + i, g, inv: tmp.clone().compose(v3(b.x, b.y, b.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(b.rx, b.ry, b.rz)), v3(1, 1, 1)).invert(), hx: b.w / 2 - s, hy: b.h / 2 - s, hz: b.d / 2 - s }); }); });
  const vis = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
  if (vis(N.bed)) { const k = W.bedK; boxes.push({ name: 'mattress', g: N.raft, inv: new THREE.Matrix4(), lo: v3(k.minX + 0.15, 0.4, k.head + 0.4), hi: v3(k.maxX - 0.15, k.top - 0.1, k.foot - 0.15) }); }
  if (vis(N.ns)) { if (!W.nsLocal) { const inv = N.ns.matrixWorld.clone().invert(), bb = new THREE.Box3(); N.ns.traverse((o) => { if (o.isMesh) { o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld))); } }); bb.expandByScalar(-0.06); W.nsLocal = bb; }
    boxes.push({ name: 'nightstand', g: N.ns, inv: new THREE.Matrix4(), lo: W.nsLocal.min, hi: W.nsLocal.max }); }   // in its own frame (the raft tilts on the ramp)
  const who = [['lead', W.lead.root], ['boar', W.boar.root], ['eagle', W.eagle.root], ['owl', W.owl.root], ['twinA', W.twinA.root], ['twinB', W.twinB.root], ...W.jury.map((v, i) => ['jury' + i, v.root]), ['pillow', N.pillowL], ['tie', N.tie], ['clock', N.clock]].filter(([, r]) => r && vis(r));
  const out = [];
  for (const [id, root] of who) {
    const worst = {};
    root.traverse((o) => { if (!o.isMesh || !o.visible || o.userData.noAO) return; const n = o.geometry.attributes.position.count, st = Math.max(1, Math.floor(n / 3000));
      for (let i = 0; i < n; i += st) { o.getVertexPosition(i, p); p.applyMatrix4(o.matrixWorld);
        for (const b of boxes) { let dp;
          if (b.world) { if (!b.world.containsPoint(p)) continue; dp = Math.min(p.x - b.world.min.x, b.world.max.x - p.x, p.y - b.world.min.y, b.world.max.y - p.y, p.z - b.world.min.z, b.world.max.z - p.z); }
          else { let own = false; for (let x = b.g; x; x = x.parent) if (x === root) own = true; if (own) continue;
            q.copy(p); b.g.worldToLocal(q); q.applyMatrix4(b.inv);
            if (b.lo) { if (q.x < b.lo.x || q.x > b.hi.x || q.y < b.lo.y || q.y > b.hi.y || q.z < b.lo.z || q.z > b.hi.z) continue; dp = Math.min(q.x - b.lo.x, b.hi.x - q.x, q.y - b.lo.y, b.hi.y - q.y, q.z - b.lo.z, b.hi.z - q.z); }
            else { if (Math.abs(q.x) > b.hx || Math.abs(q.y) > b.hy || Math.abs(q.z) > b.hz) continue; dp = Math.min(b.hx - Math.abs(q.x), b.hy - Math.abs(q.y), b.hz - Math.abs(q.z)); } }
          if (!worst[b.name] || dp > worst[b.name][0]) worst[b.name] = [dp, (o.name || o.parent?.name || '') + '@' + p.toArray().map((x) => x.toFixed(1)).join(',')]; } } });
    Object.entries(worst).forEach(([b, [dp, mn]]) => { if (dp > 0.02) out.push(`${id}/${b}:${dp.toFixed(2)}(${mn})`); });
  }
  console.warn('CLIP', t.toFixed(2), W.shName, boxes.length + 'b', out.length ? out.join(' ') : 'none');
}
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  W.shName = sh.name; W.loc = shotLoc(sh.name);
  applyEnv(ctx, W.loc === 'sea' ? SEAE : W.loc === 'court' ? COURTE : ROOM);
  raftAt(t);
  poseLead(t); poseBoar(t); poseEagle(t); poseCourt(t);
  propsAt(t);
  { const hq = Q.get('hide'); if (hq) for (const k of hq.split(',')) { const o = W[k] || W.N[k]; const r = o && (o.root || o); if (r) r.visible = false; } }
  W.scene.updateMatrixWorld(true);
  if (Q.get('clipchk')) clipCheck(t);
  sh = shotAt(W.shots, t);   // the shots frame the posed cast
  { const oq = Q.get('orbit'); if (oq) { const [deg, k = 1, dy = 0] = oq.split(',').map(Number), d = sh.pos.clone().sub(sh.look).applyAxisAngle(v3(0, 1, 0), THREE.MathUtils.degToRad(deg)).multiplyScalar(k);
    sh = { ...sh, pos: sh.look.clone().add(d).add(v3(0, dy, 0)) }; } }   // debug: the same shot seen from another side (clipping checks)
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look); ctx.camera.updateMatrixWorld();
  // the backdrop plate faces the shot's opening direction (sea / court) or the sea-side window (room)
  { const s0 = W.shots.find((s) => s.name === W.shName), o = s0.f(0, s0.t0()), d = o.look.clone().sub(o.pos);
    let yaw = THREE.MathUtils.radToDeg(Math.atan2(d.x, -d.z));
    if (W.loc === 'room' || W.loc === 'beach') yaw = 90;
    const plate = W.loc === 'sea' ? W.plates.dusk : W.plates.rise;
    W.sky.setPlate(0, { ...plate, yaw });
    W.sky.U.time.value = t;
    // the sun at sea sits in the plate (backlight); its light comes from there
    if (W.loc === 'sea') { const y = THREE.MathUtils.degToRad(yaw); ctx.sun.position.set(0, 0, 0); ctx.env.sunDir.set(Math.sin(y), 0.2, -Math.cos(y)).normalize(); }
    const sea = W.sea; sea.U.uTime.value = t;
    if (W.loc === 'sea') { const y = THREE.MathUtils.degToRad(yaw); sea.U.uSun.value.set(Math.sin(y), 0.06, -Math.cos(y)).normalize(); sea.U.uSky.value.set('#f2b48a'); sea.U.uDeep.value.set('#1b3a66'); sea.U.uShallow.value.set('#3a6f92'); sea.U.uSunCol.value.set('#ffd29a'); }
    else { sea.U.uSun.value.set(0.4, 0.78, 0.55).normalize(); sea.U.uSky.value.set('#bfe0f4'); sea.U.uDeep.value.set('#1d5f8c'); sea.U.uShallow.value.set('#3fa0b8'); sea.U.uSunCol.value.set('#fff6e0'); } }
  // sets on / off per location
  { const N = W.N, L = W.loc; N.room.visible = L === 'room' || L === 'beach'; N.hall.visible = L === 'room'; N.beach.visible = L !== 'court' && L !== 'sea'; N.decor.visible = L === 'room' || L === 'beach';
    N.court.visible = L === 'court'; W.houseLights(L === 'room'); }
  // the indoor practicals: the bedside lamp and the hall lamp
  W.N.lampLight.intensity = W.loc === 'room' ? 14 : 0; W.N.hallLamp.intensity = W.loc === 'room' ? 40 : 0;
  // the launch: the vortex under the floor, the sunrise flooding in
  { const v = W.vortex, u = v.material.uniforms, on = t > T.launch + 0.15 && t < T.launch + 1.8 && (W.shName === 'launchIn' || W.shName === 'launchOut');
    v.visible = on; if (on) { const k = K.pulseEnvelope(t, T.launch + 0.15, T.launch + 0.45, T.launch + 1.3, T.launch + 1.8); u.uTime.value = t; u.uOpacity.value = k; u.uDissolve.value = 1 - k;
      v.position.copy(W.N.raft.position).add(v3(0, 0.08, 0)); v.scale.setScalar(4 + 2 * k); } }
  // the ring: an energy dome of sound and shockwave rings over the sand
  { const d = W.dome, on = t > T.ring && t < T.ring + 1.6 && W.shName === 'climaxB'; d.visible = on;
    if (on) { const p = W.N.clock.faceWorld(); d.position.copy(p).setY(N764.COURTY + 0.1); const k = K.easeOutExpo(K.remap(t, T.ring, T.ring + 0.9)); d.scale.setScalar(3 + 30 * k); const du = d.material.uniforms; du.uTime.value = t; du.uOpacity.value = 1 - K.remap(t, T.ring + 0.35, T.ring + 1.6); }
    W.rings.forEach((r, i) => { const a = T.ring + i * 0.14, k = K.remap(t, a, a + 1.1); r.visible = on && k > 0 && k < 1; if (r.visible) { r.position.copy(W.N.court.localToWorld(W.N.WIT.clone())).setY(N764.COURTY + 0.12); r.scale.setScalar(4 + 46 * K.easeOutCubic(k)); const ru = r.material.uniforms; ru.uTime.value = t; ru.uOpacity.value = (1 - k) * 0.9; } }); }
  puffs(t);
  W.dust.visible = W.loc === 'room'; W.dust.update?.(t);
  colourAt(t, sh.name);
  // the optical post: the ring's clockwork-dial impact frame + shockwave; the RGB glitch into Wednesday
  const im = W.impact, u = im.uniforms; K.resetImpactPostUniforms(im); u.uTime.value = t;
  if (sh.name === 'climaxB') { K.setImpactTargetWorldPos(im, W.N.clock.faceWorld(), ctx.camera); u.uImpactMode.value = 0; u.uImpactFrame.value = t >= T.ring && t < T.ring + 2.5 / 60 ? 1 : 0;
    const sw = K.remap(t, T.ring, T.ring + 0.7); u.uShockwaveProgress.value = sw; u.uShockwaveStrength.value = 0; u.uChroma.value = u.uImpactFrame.value > 0 ? 0.3 : 0; }
  if (sh.name === 'wake') { K.setImpactTargetWorldPos(im, W.N.clock.faceWorld(), ctx.camera); u.uImpactMode.value = 4; u.uImpactFrame.value = t >= T.wake && t < T.wake + 2.5 / 60 ? 1 : 0; }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.ring, 0.9, 1.6), sk(T.launch + 0.5, 0.5, 0.5), sk(W.waterHitT, 0.4, 0.6), sk(T.gavel, 0.15, 0.4));
  frame(ctx, t, sh, { steady: !['captain', 'anchor', 'climaxB', 'launchOut'].includes(sh.name), shake, shadowSpan: W.loc === 'room' ? 30 : W.loc === 'court' ? 70 : 50, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep764', { look: 'pro', avatars: [LEAD] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 6000; camera.near = 0.15; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['sleepy', 'cute', 'surprised', 'shocked', 'neutral']);
  // two faces made from the pack's parts for this episode ('happy' in the pack is a whole face, round-eyed): the blissful
  // sleeping smile (closed arcs + the small smile) and the Wednesday smile (open eyes + the small smile); in memory only
  { const IX = altiIndex(); IX.presets.bliss764 = { brows: 4, closed: 3, mouth: 9 }; IX.presets.glad764 = { brows: 4, eyes: 1, mouth: 9 }; }
  await loadAlti(['bliss764', 'glad764']);
  await loadVillagers(['daisy_mae', 'apollo', 'timmy_tommy_nook', 'phil', 'queenie', 'sprocket', 'blathers']);
  const N = await N764.snoozeSets(scene); W.N = N;
  ctx.sky.visible = false;
  // the cast
  U.skinGlow = 0.12;
  const c = makeCharacter({ avatar: LEAD, alti: true, caustic: false, scale: QS }); scene.add(c.root);
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  jointify(c); c.m = measure(c); W.lead = c;
  U.skinGlow = 0.1;
  { rs(c); c.root.position.set(0, 0, 0); c.root.rotation.y = 0; c.root.updateMatrixWorld(true); W.sx = Math.sign(c.arms[0].getWorldPosition(v3()).x) || 1; }
  console.warn('lead', JSON.stringify(c.m), 'sx', W.sx, 'J', JSON.stringify(c.J));
  const VH = c.m.h * 0.8;
  const mv = (id, o = {}) => { const v = makeVillager(id, { unit: VH, ...o }); scene.add(v.root); v.bones = {}; v.root.traverse((b) => { if (b.isBone) v.bones[b.name] = b; }); return v; };
  W.boar = mv('daisy_mae', { unit: VH * 0.88 }); W.eagle = mv('apollo'); W.owl = mv('blathers'); W.twinA = mv('timmy_tommy_nook'); W.twinB = mv('timmy_tommy_nook');
  W.jury = ['phil', 'queenie', 'sprocket'].map((id) => mv(id));
  // ---- the bed's numbers (raft-local) ----
  N.raftHome = N.raft.position.clone();
  { const bb = N.bedBox; const ray = new THREE.Raycaster(), bedMeshes = []; N.bed.traverse((o) => { if (o.isMesh) bedMeshes.push(o); });
    // the bed's own duvet and pillows (detachable nodes) are hidden: ours drapes over his body
    const names = []; N.bed.traverse((o) => names.push(o.name)); console.warn('bed nodes', names.join(','));
    N.bed.traverse((o) => { if (/duvet/i.test(o.name)) o.visible = false; });
    N.raft.updateMatrixWorld(true);
    const cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
    ray.set(N.raft.localToWorld(v3(cx, 20, cz)), v3(0, -1, 0)); const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; }; const hit = ray.intersectObjects(bedMeshes.filter(shown), false)[0];
    const top = hit ? N.raft.worldToLocal(hit.point.clone()).y : bb.max.y * 0.5;
    W.bedK = { cx, top, head: bb.min.z, foot: bb.max.z, minX: bb.min.x, maxX: bb.max.x, wx: N.raft.position.x + cx, wz: N.raft.position.z + cz };
    console.warn('bedK', JSON.stringify(W.bedK)); }
  // the clock sits on the nightstand on the side of the reaching hand
  N.clockS = N.clock.scale.x; W.clockDir = Math.sign(N.ns.position.x - W.bedK.cx) || -1;
  W.clockSide = Math.sign(W.sx * W.clockDir) > 0 ? 0 : 1;   // arms[0] is on the +x side when sx > 0
  // ---- lying: where his root goes (feet end), so his back lies on the mattress and his head on the pillow ----
  W.lieTilt = 0.04;
  { rs(c); setParent(c.root, N.raft); c.root.rotation.set(-Math.PI / 2 + W.lieTilt, 0, 0); c.root.position.set(0, 0, 0); c.neck.rotation.x = 0.55; c.root.updateMatrixWorld(true);
    const body = new THREE.Box3(); c.root.traverse((o) => { if (o.isMesh) body.expandByObject(o); }); const lb = N.raft.worldToLocal(body.min.clone()), ub = N.raft.worldToLocal(body.max.clone());
    const headZ = W.bedK.head + 0.55;            // the top of his head, just short of the headboard
    W.lie = { x: W.bedK.cx + W.clockDir * 0.55, y: W.bedK.top + 0.04 + c.m.legT * 1.02, z: headZ - Math.min(lb.z, ub.z) };
    W.lie.chestZ = headZ + c.m.h * 0.28;
    W.sitZ = headZ + c.m.h * 0.42;
    console.warn('lie', JSON.stringify(W.lie), 'body', JSON.stringify(lb), JSON.stringify(ub)); }
  // ---- the duvets: height fields raycast over his body (arms excluded): lying, and sitting up ----
  const bodyTopFn = (pose) => {
    pose(); c.root.updateMatrixWorld(true);
    const meshes = []; c.root.traverse((o) => { if (o.isMesh && o.visible) { let p = o, arm = false; while (p) { if (c.arms.includes(p)) arm = true; p = p.parent; } if (!arm) meshes.push(o); } });
    // blocky parts: each mesh's box (raft-local); the top at (x, z) is the highest box over it, with soft shoulders
    const boxes = meshes.map((o) => { const b = new THREE.Box3().setFromObject(o); b.min.sub(N.raft.position); b.max.sub(N.raft.position); return b; });
    if (Q.get('dbgbox')) meshes.forEach((o, i) => { const b = boxes[i]; console.warn('BOX', o.name, o.parent && o.parent.name, JSON.stringify(b.min.toArray().map((x) => +x.toFixed(2))), JSON.stringify(b.max.toArray().map((x) => +x.toFixed(2)))); });
    return (x, z) => { let y = -Infinity; for (const b of boxes) { const dx = Math.max(b.min.x - x, x - b.max.x, 0), dz = Math.max(b.min.z - z, z - b.max.z, 0), d = Math.hypot(dx, dz); if (d < 0.7) y = Math.max(y, b.max.y - d * d * 1.6); } return y; };
  };
  const bw = W.bedK.maxX - W.bedK.minX;
  // his body under the duvet, lying (an analytic blocky hump: torso, legs, toes up; the head is outside the duvet)
  const lieFn = (x, z) => {
    const feet = W.lie.z, hip = feet - c.m.hip, dx = Math.abs(x - W.lie.x);
    const half = z < hip ? 1.08 : z > feet - 0.62 ? 1.2 : 1.0, k = 1 - smooth(half - 0.1, half + 0.6, dx);
    const h = z < hip ? 1.36 : z > feet - 0.62 ? 1.72 : 1.34;
    return z > feet + 0.1 ? -Infinity : W.bedK.top + h * k - (1 - k) * 0.5;
  };
  W.duvetLie = N764.duvet(bw - 0.1, W.lie.chestZ + 0.55, W.bedK.foot - 0.15, W.bedK.top, (x, z) => lieFn(x + W.bedK.cx, z));
  W.duvetLie.position.x = W.bedK.cx; N.raft.add(W.duvetLie);
  W.duvetTop = (x, z) => Math.max(W.bedK.top + 0.22, lieFn(x, z) + 0.14);
  const sitFn = (x, z) => { const feet = W.sitZ + c.m.hip, dx = Math.abs(x - W.lie.x), k = 1 - smooth(0.8, 1.3, dx); const h = z > feet - 0.62 ? 1.72 : 1.34; return z > feet + 0.1 ? -Infinity : W.bedK.top + h * k - (1 - k) * 0.5; };
  W.duvetSit = N764.duvet(bw - 0.1, W.sitZ + 0.3, W.bedK.foot - 0.15, W.bedK.top, (x, z) => sitFn(x + W.bedK.cx, z));
  W.duvetSit.position.x = W.bedK.cx; N.raft.add(W.duvetSit); W.duvetSit.visible = false;
  W.onRaftLying = (t) => true;
  // ---- the deck heights; the clock at the foot (at sea) ----
  W.deckTop = 0.02; W.deckFloat = 0.55;
  W.clockBig = 2.55; W.clockFoot = v3(W.bedK.cx - 0.6, W.deckTop + 0.04, W.bedK.foot + 3.0); W.clockFootRy = 0;
  // ---- the contract's path: out of the clock, over the nightstand and the duvet, off the foot, across the floor, out of the door, down the hall ----
  { N.raft.updateMatrixWorld(true); N.clock.updateMatrixWorld(true);
    const sl = N.clock.slotWorld(), lx = W.lie.x + W.clockDir * 1.25 - W.bedK.cx;
    const pts = [sl, sl.clone().add(v3(0.3 * -W.clockDir, -0.2, 0.5)).setY(N.nsTop + 0.03)];
    pts[1] = N.raft.localToWorld(N.raft.worldToLocal(pts[1].clone()).setY(N.nsTop + 0.03));
    for (let z = W.lie.chestZ + 0.6; z <= W.bedK.foot - 0.2; z += 0.6) pts.push(N.raft.localToWorld(v3(W.bedK.cx + lx, W.duvetTop(W.bedK.cx + lx, z) + 0.02, z)));
    pts.push(N.raft.localToWorld(v3(W.bedK.cx + lx, W.bedK.top - 0.4, W.bedK.foot + 0.9)));
    pts.push(N.raft.localToWorld(v3(W.bedK.cx + lx, 0.05, W.bedK.foot + 1.5)));
    const door = v3(-RX - 0.3, 0.05, N.DOOR.z);
    pts.push(v3(-RX + 2.5, 0.05, N.DOOR.z - 0.2), door, v3(N.hallX, 0.05, N.DOOR.z - 0.3));
    pts.push(...N.hallPath.slice(1));
    // world y: the raft is at the origin's height in the room
    pts.forEach((p, i) => { if (i > 1) p.y = Math.max(p.y, 0.05); });
    const cr = N.makeContract(pts);
    // the length that reaches the hall's corner (where the opening's unroll stops; the rest is the rewrite's growth)
    let s = 0; for (let i = 1; i < pts.length - 1; i++) s += pts[i].distanceTo(pts[i - 1]);
    W.cLen1 = s + 1.5; console.warn('contract', cr.total.toFixed(1), W.cLen1.toFixed(1)); }
  // ---- the sash lift, the gate angle ----
  W.sashLift = (N.WIN.y1 - N.WIN.y0) / 2 - 0.1;
  W.gateAng = Math.asin(clamp(-(N.sandAt(RX + RH * 0.82) + 0.15) / RH, 0.1, 0.95));
  { const ex = RX + RH * Math.cos(W.gateAng); W.waterHitP = v3(ex + 9, WATER, N.raftHome.z); const x0 = N.raftHome.x, d1 = RX - 0.2 - x0, s = d1 + RH + 9; const dt = (-6 + Math.sqrt(36 + 28 * s)) / 14; W.waterHitT = T.launch + 0.55 + dt; }
  // the boar's sack, the eagle's clipboard and neckerchief, the owl's robe, the pillow-lawyer
  W.sack = await loadProp('bell_bag', { height: VH * 0.42 });
  W.sack.userData.h = VH * 0.42; scene.add(W.sack);
  W.clipboard = N764.clipboard(1.5, 2.0); scene.add(W.clipboard);
  W.eagleFwd = () => v3(Math.sin(W.eagle.root.rotation.y), 0, Math.cos(W.eagle.root.rotation.y));
  W.eagleHead = () => bonePos(W.eagle, 'Head');
  W.clipCentre = () => W.clipboard.getWorldPosition(v3());
  W.placeClipboard = (v, writing) => {
    const f = W.eagleFwd(), sp = bonePos(v, 'Spine_2');
    W.clipboard.position.copy(sp).addScaledVector(f, VH * 0.3).add(v3(0, -VH * 0.04, 0));
    W.clipboard.rotation.set(-0.7, v.root.rotation.y, 0, 'YXZ');
    // the X: drawn while he writes (14.2 .. 15.5), the pen at the stroke's tip
    const k = clamp((ctx.__t - T.l5 - 0.45) / 1.15); W.clipboard.draw(k);
    const a = clamp(k * 2), b = clamp(k * 2 - 1), u = k < 0.5 ? [lerp(40, 344, a), lerp(150, 470, a)] : [lerp(344, 40, b), lerp(150, 470, b)];
    W.clipboard.pen.position.set((u[0] / 384 - 0.5) * 1.5 * 0.88, (0.5 - u[1] / 512) * 2.0 * 0.86 - 0.06 + 0.45, 0.32); W.clipboard.pen.rotation.set(0.5, 0, -0.5);
    W.clipboard.pen.visible = writing || k < 1;
  };
  W.kerchief = N764.neckerchief(VH * 0.13); scene.add(W.kerchief);
  W.placeKerchief = (v) => { const n = bonePos(v, 'Neck'); W.kerchief.position.copy(n).add(v3(0, -VH * 0.03, 0)); W.kerchief.quaternion.copy(v.root.getWorldQuaternion(new THREE.Quaternion())); };
  W.robeG = N764.robe(VH * 0.2, VH * 0.34, VH * 0.5); scene.add(W.robeG);
  W.placeRobe = () => { const n = bonePos(W.owl, 'Neck'); W.robeG.position.copy(n).add(v3(0, -VH * 0.02, 0)); W.robeG.quaternion.copy(W.owl.root.getWorldQuaternion(new THREE.Quaternion())); };
  W.owlHead = () => W.owl.root.getWorldPosition(v3()).add(v3(0, VH * 0.74, 0));
  W.owlHand = () => bonePos(W.owl, 'Wrist_R');
  W.juryP = () => N.jury.getWorldPosition(v3());
  W.defP = () => N.court.localToWorld(N.DEF.clone());
  W.witP = () => N.court.localToWorld(N.WIT.clone());
  W.juryLocal = [-3.8, 0, 3.8].map((x) => v3(x, 1.2, 0.2));
  // the dais the owl stands on (behind the bench)
  W.daisTop = N.BENCH.y + 3.6 + 0.14;   // + 0.14: the owl's feet were 0.1 into the dais top (clip.sh)
  // the court chairs: the lead's seat height, his chair x; the pillow on the other chair
  W.seatTop = N764.COURTY + N.SEAT + 0.12; W.leadDX = N.chairs[0].position.x - N.DEF.x;
  W.placePillow = (t) => { const ch = N.chairs[1], p = ch.position.clone(); N.pillowL.position.set(p.x, W.seatTop + 1.3, p.z - 0.15); N.pillowL.rotation.set(-0.12, Math.PI, 0); N.tie.position.set(p.x, W.seatTop + 2.15, p.z - 0.62); N.tie.rotation.set(-0.15, Math.PI, 0); };
  W.placeRoll = () => { const a = bonePos(W.twinA, 'Wrist_R'), b = bonePos(W.twinB, 'Wrist_L'), m = a.clone().lerp(b, 0.5); N.roll.position.copy(N.court.worldToLocal(m.add(v3(0, 0.2, 0.3)))); N.roll.rotation.set(0, -0.15, 0); };
  // the Moai's brows: two stone ledges over its eyes
  { const mb = N764.sizeOf(N.moai), h = mb.max.y - mb.min.y, w = mb.max.x - mb.min.x; W.brows = [];
    const stone = new THREE.MeshStandardMaterial({ color: '#7d756c', roughness: 0.95 });
    W.browY = N764.COURTY + h * 0.735;
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w * 0.2, h * 0.025, h * 0.05), stone); b.castShadow = true; N.court.add(b); W.brows.push(b); b.userData.s = s; }
    const place = () => { const f = v3(Math.sin(N.moai.rotation.y), 0, Math.cos(N.moai.rotation.y)), r = v3(f.z, 0, -f.x); W.brows.forEach((b) => { b.position.copy(N.moai.position).addScaledVector(r, b.userData.s * w * 0.15).addScaledVector(f, (mb.max.z - mb.min.z) * 0.36); b.position.y = W.browY; b.rotation.y = N.moai.rotation.y; }); };
    place(); W.moaiFace = () => N.court.localToWorld(N.moai.position.clone().add(v3(0, h * 0.68 + N764.COURTY - N764.COURTY, 0)).setY(h * 0.68 + N764.COURTY)); }
  // ---- the rope: the bed's foot leg -> the deck edge -> over the captain's bell -> down to his hand ----
  W.ropeMat = new THREE.MeshStandardMaterial({ color: '#c9a66b', roughness: 0.9 });
  W.rope = new THREE.Mesh(new THREE.BufferGeometry(), W.ropeMat); W.rope.castShadow = true; N.raft.add(W.rope);
  W.ropeEnd = () => { const c0 = W.clockFoot.clone(), s = W.clockBig; return v3(c0.x + 0.62 * s, W.deckTop + 2.62 * s, c0.z + 0.95 * s); };
  W.anchorHand = () => N.raft.localToWorld(W.ropeEnd());
  W.buildRope = () => {
    const s = W.clockBig, leg = v3(W.bedK.maxX - 0.3, 0.3, W.bedK.foot - 0.3), top = v3(W.clockFoot.x + 0.62 * s, W.deckTop + 2.83 * s, W.clockFoot.z - 0.05 * s), end = W.ropeEnd();
    const pts = [leg, v3(leg.x + 0.3, 0.3, leg.z + 1.4), v3(top.x, 0.6, top.z - 0.75 * s * 0.5 - 0.5), v3(top.x, top.y - 0.6, top.z - 0.75 * s * 0.5 - 0.3), top, v3(top.x, top.y - 0.2, top.z + 0.6 * s), end.clone().add(v3(0, 0.3, 0)), end, end.clone().add(v3(0, -0.7, 0.05))];
    const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.2);
    W.rope.geometry.dispose(); W.rope.geometry = new THREE.TubeGeometry(curve, 120, 0.09, 8, false);
  };
  // ---- the plates, the sky dome, the sea surface ----
  W.plates = { rise: { tex: await loadPlate('/web/assets/ponlai/snooze764_rise.jpg'), yaw: 90, pitch: -7, fov: 46, aspect: 1.6875, gain: 1.0 },
    dusk: { tex: await loadPlate('/web/assets/ponlai/snooze764_dusk.jpg'), yaw: 90, pitch: -7, fov: 46, aspect: 1.6875, gain: 1.25 } };
  W.sky = seaSky(scene, [W.plates.rise], { gain: 1.0, sea: '#2f6f96', sky: '#9fc6ea' });
  W.sea = N764.seaSurface(); scene.add(W.sea);
  // ---- VFX: the water vortex of the launch, the dome and the rings of the ring ----
  const tex = K.createVfxTextureAtlas(false);
  W.vortex = new THREE.Mesh(K.createPolarRingGeometry(0.3, 1.0, 96, 12, 0.1), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#0b3d5c', colorMid: '#2aa6c8', colorInner: '#bdf2ff', colorHot: '#ffffff', spinSpeed: 2.4 }));
  W.vortex.visible = false; W.vortex.userData.noAO = true; scene.add(W.vortex);
  W.dome = N764.soundDome('#ffcf70'); W.dome.visible = false; W.dome.userData.noAO = true; scene.add(W.dome);   // transparent shells stay out of GTAO's depth (ep762's black crescent)
  W.rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(K.createPolarRingGeometry(0.86, 1.0, 96, 4, 0), K.createGroundVortexMaterial(tex.noise, { colorOuter: '#7a5a20', colorMid: '#ffd98a', colorInner: '#fff2cc', colorHot: '#ffffff', spinSpeed: 0.6, additive: true })); r.visible = false; r.userData.noAO = true; scene.add(r); return r; });
  W.smoke = smoke(scene, 300);
  W.dust = dust(scene, { count: 260, size: 2 * RX, height: RH, centre: v3(0, RH / 2, 0), color: '#ffe6c0', amount: 0.4 });
  W.houseLights = () => {};
  W.sandFall = () => {};
  // sun shafts through the window
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0006, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    // the grade: cool shadows, warm skin and highlights, a touch more colour in the mids (the house story / Blender look)
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.07 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  // no halo round silhouettes: the local tone's base is a plain ring average, so next to an edge it mixes the sky into the
  // object (and the object into the sky): a pale band brightened round dark shapes on a bright sky (the ghosting seen on
  // ep761). A bilateral weight (samples more than ~1 stop from the pixel count for little) keeps the base on its own side.
  if (Q.get('halo') !== '1') {
    const m = W.pl.hdr.material, src = m.fragmentShader;
    m.fragmentShader = src.replace('b += log2(l); w += 1.0; }\n      b = b / w * 0.75 + log2(L) * 0.25;',
      'float dl = log2(l) - log2(L), k = exp(-dl * dl * 1.1); b += log2(l) * k; w += k; }\n      b = (b + log2(L)) / (w + 1.0) * 0.75 + log2(L) * 0.25;');
    if (m.fragmentShader === src) throw new Error('ep764: local tone patch did not apply');
    m.needsUpdate = true;
  }
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  W.cm.keep(W.clipboard);
  // the clock's time must be known before the first frame: keep t on ctx for the helpers
  const r0 = renderAt; const wrapped = (t) => { ctx.__t = t; return r0(t); };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).map(([k, v]) => [k, Array.isArray(v) ? v.map((x) => +x.toFixed(2)) : +v.toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  T.water = W.waterHitT; T.cuts = Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)]));   // for the mix
  window.__ep764 = { W, THREE, ctx, T };
  return expose(ctx, wrapped, 58.0, T);
}
