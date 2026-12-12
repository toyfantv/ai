// ep1027: a remake of Secret Zone's "If You Are Playing Roblox And Suddenly You Hear A Voice Calling You..." (YouTube Short 777wX305rCc,
// 62.2 s, 9:16) on its ORIGINAL audio, unchanged (tools/ep1027/prep.py). The reference is an analog-horror rules card: white pictograms
// on black. Remade as a 3D night in ep937's dollhouse (engine/house937.js), warm-lit (lamps, the TV, the kitchen), the reference's
// white capitals as captions, its FIRST / SECOND / THIRD / AND FINALLY cards, its VHS glitch bands at the cuts.
//   0 the kid plays Roblox (headphones) | 1.44 a voice from the dark doorway (sound rings, "?") | 3.56 the TV flashes a warning |
//   4.38 he looks to the door | 6.7 mom waves in the hall | 7.6 a red entity beside her (colour vs mono) | 9.0 FIRST | 9.44 the kitchen
//   clock spins to six | 10.52 mom at the stove calls "DINNER'S READY!" | 13.18 the kid relaxes | 15.18 sound from the empty parents'
//   room | 17.94 the whole house dark, the kid alone | 19.86 DO NOT ANSWER (hands over mouth, a red X) | 21.26 SECOND | 21.52 the
//   cool face, arms crossed | 24.56 mom calls at his door, then louder (27.14) | 29.12 the entity in the doorway, its rings exactly
//   regular | 32.38 loop arrows round its head | 35.26 stay silent | 36.4 THIRD | 37.1 do not look (a red X on the door) | 38.68 he
//   looks: eye contact | 41.76 it steps into the room (one impact frame, the lights flicker) | 43.7 eyes back on the screen | 45.18 the
//   volume goes down | 46.56 his name in the headphones | 49.82 ALT + F4 | 50.94 the TV off | 52.46 AND FINALLY | 53.4 it is right
//   behind his chair | 56.0 eyes shut | 58.6 it backs out | 60.12 a door slams across the hall | 61.3 he survived (the troll face).
// Anti-ghosting: render --samples 1, every on/off keyed on the frame's own time, no crossfades. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov ?noui=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { house937, YD, HT, DZ0, DZ1, CHAIR, TV, hash } from '../engine/house937.js';

let ctx, H;
const W = {}, PI = Math.PI;
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const AV = { you: Q.get('you') || 'farm_jake', mom: Q.get('mom') || 'farm_charlotte' };
// night, warm: lamps and the TV are the keys, a warm rim, the sky dark blue through the window
const BASE = { ...DAY, ...P({ top: '#0e1440', horizon: '#3a2c58', haze: '#2a2040', sunColor: '#ffcf9a', hemiSky: '#efe2d6', hemiGround: '#8a6e5a' }),
  sunDir: v3(-0.35, 0.62, 0.7), sunI: qn('sun', 1.1), sunDisc: 0, hemiI: qn('hem', 0.7), amb: 0.1, envI: qn('envi', 0.3), exposure: qn('ex', 0.95), bloom: 0, vig: 0,
  saturation: qn('sat', 1.06), contrast: qn('con', 1.1), clarity: qn('cla', 0.15), bounce: 0.35, fogNear: 1e6, fogFar: 2e6, stars: 1, moon: 0, win: 0, lamp: 0 };
const REV = { ...BASE, sunDir: v3(-0.4, 0.6, -0.7) };
const DARK = { ...BASE, sunI: 0.45, hemiI: 0.35, envI: 0.18 };

// ---- helpers (ep973's)
const _m4 = new THREE.Matrix4();
const inT = (t, a, b) => t >= a && t < b;
const ph = (t, a, b) => clamp((t - a) / (b - a));
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw));
function face(c, name, t, p = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, p) }); }
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q); const d = p.clone().sub(n), fx = d.dot(f), ux = d.dot(up), sx = d.dot(v3().crossVectors(up, f)); c.neck.rotation.y = clamp(Math.atan2(sx, fx), -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(ux - 0.5, Math.hypot(fx, sx)) * 0.7, -0.6, 0.6) * k; }
function reach(c, sd, T, pole0 = v3(0, -1, 0.1), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole0.clone().addScaledVector(dir, -pole0.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
function legIK(c, s, T) {
  c.root.updateMatrixWorld(true);
  const hip = c.legs[s].getWorldPosition(v3()), q = c.legs[s].parent.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q), d = T.clone().sub(hip);
  const dz = d.dot(f), dy = d.dot(up), L1 = c.J.thigh * c.q, L2 = c.J.shin * c.q, dist = clamp(Math.hypot(dz, dy), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.002);
  const bend = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1)), al = Math.acos(clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1)), phi = Math.atan2(dz, -dy);
  c.legs[s].rotation.x = -(phi + al); c.knee[s].rotation.x = bend;
}
const handOf = (c, sd, k = 0.95) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * k, 0)); };
const Rt = (c) => (c.sx[0] < 0 ? 0 : 1), Lt = (c) => 1 - Rt(c);          // facing +z, a character's right is -x
const Hd = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.6 * c.q, 0)); };
function base(c, x, y, z, yaw) { rs(c); c.root.visible = true; c.root.position.set(x, y, z); c.root.rotation.set(0, yaw, 0, 'YXZ'); c.hips.position.y = c.hipY; for (const s of [0, 1]) { c.arms[s].rotation.set(0.04, 0, 0.1 * c.sx[s]); c.elbow[s].rotation.x = -0.2; } }
function grounded(c, y = 0) { const lo = W.lowest(c); c.root.position.y += y - lo; c.root.updateMatrixWorld(true); }
function walk(c, t, sp = 9, amp = 0.55) { const p = Math.sin(t * sp), q = Math.cos(t * sp); for (const s of [0, 1]) { const g = s ? -1 : 1; c.legs[s].rotation.x = -g * p * amp; c.knee[s].rotation.x = 0.1 + Math.max(0, g * q) * amp * 1.5; c.arms[s].quaternion.identity(); c.arms[s].rotation.set(g * p * amp * 0.9, 0, 0.08 * c.sx[s]); c.elbow[s].rotation.x = -0.3 - amp * 0.6; } }
function squat(c, k) { const a = 1.25 * k; for (const s of [0, 1]) { c.legs[s].rotation.x = -a; c.knee[s].rotation.x = a * 1.75; } c.torso.rotation.x = 0.35 * k; }
// in world: local offset (right, up, forward) of a character standing at p with yaw
const at = (p, yaw, r, u, f) => p.clone().add(v3(-Math.cos(yaw) * r + Math.sin(yaw) * f, u, Math.sin(yaw) * r + Math.cos(yaw) * f));
function sit(c, seat, yaw, floor = 0) { base(c, seat.x, 0, seat.z, yaw); c.root.position.y = seat.y + 0.42 * c.q - c.hipY * c.q; for (const s of [0, 1]) { c.legs[s].rotation.x = -1.52; c.knee[s].rotation.x = 1.35; } c.root.updateMatrixWorld(true); void floor; }
function hold(o, p, yaw, rx = 0, rz = 0) { o.visible = true; o.position.copy(p); o.rotation.set(rx, yaw, rz, 'YXZ'); }


// ---- the beats (the reference's cards, faster-whisper word times)
const C = { open: 0, call: 1.44, pay: 3.56, ident: 4.38, family: 6.7, mimic: 7.6, first: 9.0, clock: 9.44, kitchen: 10.52, normal: 13.18, empty: 15.18,
  alone: 17.94, dont: 19.86, second: 21.26, cool: 21.52, human: 24.56, louder: 27.14, entity: 29.12, loop: 32.38, nochange: 33.66, silent: 35.26,
  third: 36.4, nolook: 37.1, eye: 38.68, phys: 41.76, screen: 43.7, vol: 45.18, phones: 46.56, leave: 49.82, off: 50.94, finally: 52.46,
  behind: 53.4, turn: 56.0, still: 57.24, wait: 58.6, door: 60.12, relief: 61.3, end: 62.22 };
const CARDS = [[C.first, C.clock, 'FIRST'], [C.second, C.cool, 'SECOND'], [C.third, C.nolook, 'THIRD'], [C.finally, C.behind, 'AND FINALLY']];
const GLITCH = [C.call, C.mimic, C.empty, C.dont, C.entity, C.phys, C.behind, C.door];
const STEP_IN = 42.12;                          // the entity's foot crosses the threshold: the impact frame
const PULSE = 0.8;                              // its call: rings at exactly this period
const DOOR_OPEN = 1.3;
const SEAT = () => v3(CHAIR.x, 1.42, CHAIR.z - 0.05);
const DOORP = v3(-0.5, 4.6, -13.8);
const KIT = { stove: v3(-24, YD, -22.2), mom: v3(-24, YD, -19.4), clock: v3(-30.5, YD + 7.6, -23.75) };
const E_HALL = v3(-11.4, 0, -11.6), E_DOOR = v3(-3.4, 0, -13.4), E_IN = v3(4.2, 0, -13.2), E_BEHIND = v3(18, 0, -8.4);

// ---- the entity: a tall red featureless figure (procedural; origin at its feet, faces +z)
function makeEntity() {
  const g = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: '#a3141b', emissive: '#300004', emissiveIntensity: 1, roughness: 0.48, metalness: 0.05 });
  const eyeM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.5, 1.35), toneMapped: false });
  const cap = (r, len, y, par, sx = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), skin); m.position.y = y; m.scale.set(sx, 1, sz); m.castShadow = true; m.receiveShadow = true; par.add(m); return m; };
  const hips = new THREE.Group(); hips.position.y = 4.3; g.add(hips); cap(0.5, 0.3, 0.05, hips, 1.25, 0.8);
  const torso = new THREE.Group(); hips.add(torso); cap(0.55, 1.6, 1.25, torso, 1.05, 0.62); cap(0.5, 0.5, 2.05, torso, 1.55, 0.7);
  const neck = new THREE.Group(); neck.position.y = 2.55; torso.add(neck); cap(0.16, 0.35, 0.2, neck);
  const head = new THREE.Group(); head.position.y = 0.45; neck.add(head); { const m = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), skin); m.scale.set(0.82, 1.18, 0.9); m.position.y = 0.45; m.castShadow = true; head.add(m); }
  const eyes = [-1, 1].map((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8), eyeM); e.position.set(s * 0.17, 0.55, 0.47); e.scale.set(1, 0.6, 0.5); head.add(e); return e; });
  { const m = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.035, 0.05), new THREE.MeshBasicMaterial({ color: '#1a0204' })); m.position.set(0, 0.16, 0.48); head.add(m); }
  const arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set(s * 0.82, 2.15, 0); torso.add(a); cap(0.19, 1.55, -0.95, a); const el = new THREE.Group(); el.position.y = -1.9; a.add(el); cap(0.16, 1.7, -1.0, el); const hd = cap(0.13, 0.55, -2.15, el, 1.25, 0.7); a.el = el; a.hand = hd; return a; });
  const legs = [-1, 1].map((s) => { const l = new THREE.Group(); l.position.set(s * 0.42, 0, 0); hips.add(l); cap(0.29, 1.5, -1.05, l); const kn = new THREE.Group(); kn.position.y = -2.1; l.add(kn); cap(0.23, 1.6, -1.0, kn); const f = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.95), skin); f.position.set(0, -2.1, 0.2); f.castShadow = true; kn.add(f); l.kn = kn; return l; });
  Object.assign(g, { hips, torso, neck, head, eyes, arms, legs });
  g.rest = () => { hips.position.y = 4.3; hips.rotation.set(0, 0, 0); torso.rotation.set(0, 0, 0); neck.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); arms.forEach((a, i) => { a.rotation.set(0.05, 0, (i ? -1 : 1) * 0.08); a.el.rotation.set(-0.12, 0, 0); }); legs.forEach((l) => { l.rotation.set(0, 0, 0); l.kn.rotation.set(0, 0, 0); }); eyes.forEach((e) => e.scale.set(1, 0.6, 0.5)); };
  g.walk = (t, sp = 5, amp = 0.42) => { const p = Math.sin(t * sp), q = Math.cos(t * sp); legs.forEach((l, i) => { const s = i ? -1 : 1; l.rotation.x = s * p * amp; l.kn.rotation.x = Math.max(0, -s * q) * amp * 1.4; }); arms.forEach((a, i) => { a.rotation.x = -(i ? -1 : 1) * p * amp * 0.5; }); hips.position.y = 4.3 - 0.12 * Math.abs(q) * amp; };
  return g;
}

function placeE(t, tq) {
  const E = W.ent; E.rest(); let on = false, p = null, yaw = 0;
  if (inT(tq, C.mimic, C.clock)) { on = true; p = E_HALL; yaw = 0.25; E.neck.rotation.z = 0.35; E.arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * 0.12; }); }
  else if (inT(tq, C.entity, C.phys)) { on = true; p = E_DOOR; yaw = PI / 2; const k = (t - C.entity) % PULSE; E.neck.rotation.z = 0.28 * (k < 0.18 ? Math.sin(k / 0.18 * PI) : 0); E.head.rotation.x = -0.05; if (t > C.eye + 0.8) { const s = 1 + 0.5 * smooth(C.eye + 0.8, C.eye + 1.4, t); E.eyes.forEach((e) => e.scale.set(s, 0.6 * s, 0.5)); } }
  else if (inT(tq, C.phys, C.screen)) { on = true; const k = ph(t, C.phys + 0.15, C.phys + 1.4); p = E_DOOR.clone().lerp(E_IN, easeInOut(k)); yaw = PI / 2; if (k > 0 && k < 1) E.walk(t, 6, 0.45); E.eyes.forEach((e) => e.scale.set(1.5, 0.9, 0.5)); E.torso.rotation.x = 0.12; }
  else if (inT(tq, C.behind, C.door)) {
    on = true; yaw = PI; const lean = t < C.still ? lerp(0.35, 0.62, smooth(C.behind, C.behind + 1.5, t)) : t < C.wait ? lerp(0.62, 0.95, smooth(C.still, C.still + 0.8, t)) : 0.95 * (1 - smooth(C.wait, C.wait + 0.4, t));
    if (t < C.wait + 0.35) { p = E_BEHIND.clone(); E.torso.rotation.x = lean; E.neck.rotation.x = -lean * 0.55; E.arms.forEach((a, i) => { a.rotation.x = -0.25 - lean * 0.6; a.rotation.z = (i ? -1 : 1) * 0.28; a.el.rotation.x = -0.35; }); E.neck.rotation.z = inT(t, C.behind, C.turn) ? 0.22 * Math.sin(((t - C.behind) % PULSE) / PULSE * PI) : 0; }
    else { const k = ph(t, C.wait + 0.35, C.door - 0.05), a = E_BEHIND, b = v3(5.5, 0, -12.8), d = v3(-3.6, 0, -13.8); p = k < 0.55 ? a.clone().lerp(b, k / 0.55) : b.clone().lerp(d, (k - 0.55) / 0.45); yaw = k < 0.55 ? yawTo(a, b) : yawTo(b, d); E.walk(t, 6, 0.42); }
  }
  E.visible = on; if (!on) return;
  E.position.copy(p); E.rotation.set(0, yaw, 0);
}

// ---- the kitchen, the clock, the headphones (built here; the house is ep937's)
function kitchen(scene) {
  const g = new THREE.Group(); scene.add(g); const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o });
  const bx = (w, h, d, m, x, y, z, par = g) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; par.add(b); return b; };
  const CAB = std('#f2e6d2', { roughness: 0.45 }), TOP = std('#3a3236', { roughness: 0.3 }), STEEL = std('#c8ccd2', { roughness: 0.25, metalness: 0.7 }), WOODK = std('#b77a4a', { roughness: 0.5 }), Y = YD + 0.3;
  bx(22, 3.3, 2.6, CAB, -27, Y + 1.65, -22.6); bx(22.4, 0.3, 2.9, TOP, -27, Y + 3.45, -22.5);
  for (let i = 0; i < 7; i++) { bx(0.06, 2.6, 0.05, std('#d8c8b0'), -37.6 + i * 3.1, Y + 1.6, -21.28); bx(0.9, 0.12, 0.12, STEEL, -36.1 + i * 3.1, Y + 2.7, -21.2); }
  bx(22, 3.0, 1.6, CAB, -27, Y + 9.2, -23.3); for (let i = 0; i < 7; i++) bx(0.06, 2.8, 0.05, std('#d8c8b0'), -37.6 + i * 3.1, Y + 9.2, -22.48);
  // the stove + the pot
  bx(3.4, 0.12, 2.4, std('#1c1a1e', { roughness: 0.3 }), KIT.stove.x, Y + 3.66, -22.5); for (const [dx, dz] of [[-0.8, -0.5], [0.8, -0.5], [-0.8, 0.5], [0.8, 0.5]]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 8, 24), std('#2a2a2e')); r.rotation.x = PI / 2; r.position.set(KIT.stove.x + dx, Y + 3.74, -22.5 + dz); g.add(r); }
  W.burner = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 0.7, 0.2), toneMapped: false })); W.burner.rotation.x = PI / 2; W.burner.position.set(KIT.stove.x - 0.8, Y + 3.75, -22.0); g.add(W.burner);
  { const pot = new THREE.Group(); pot.position.set(KIT.stove.x - 0.8, Y + 3.72, -22.0); g.add(pot); const m = std('#d23a2a', { roughness: 0.35 }); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.75, 1.1, 28, 1, true), m); b.position.y = 0.55; b.material.side = THREE.DoubleSide; pot.add(b); const bt = new THREE.Mesh(new THREE.CircleGeometry(0.75, 24), m); bt.rotation.x = -PI / 2; bt.position.y = 0.02; pot.add(bt); const soup = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24), std('#e8a040', { roughness: 0.2 })); soup.rotation.x = -PI / 2; soup.position.y = 0.85; pot.add(soup); for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.06, 6, 12, PI), STEEL); h.position.set(s * 0.9, 0.9, 0); h.rotation.set(0, s > 0 ? 0 : PI, PI / 2); pot.add(h); } W.pot = pot;
    W.spoon = new THREE.Group(); g.add(W.spoon); bx(0.12, 2.0, 0.12, WOODK, 0, 0.8, 0, W.spoon); bx(0.35, 0.12, 0.5, WOODK, 0, -0.2, 0, W.spoon); }
  // the fridge, a table with plates (dinner), a pendant lamp
  bx(3.4, 8.6, 3.0, std('#e8ecf0', { roughness: 0.3 }), -39.0, Y + 4.3, -21.8); bx(0.12, 2.6, 0.2, STEEL, -37.6, Y + 6.2, -20.25); bx(0.12, 1.6, 0.2, STEEL, -37.6, Y + 2.5, -20.25);
  { const tb = new THREE.Group(); tb.position.set(-26, Y, -12); g.add(tb); bx(9, 0.35, 4.6, WOODK, 0, 3.0, 0, tb); for (const [x, z] of [[-4, -2], [4, -2], [-4, 2], [4, 2]]) bx(0.35, 3.0, 0.35, WOODK, x, 1.5, z, tb); for (const x of [-2.6, 0, 2.6]) { const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.6, 0.1, 24), std('#ffffff', { roughness: 0.25 })); pl.position.set(x, 3.24, 0.9); tb.add(pl); } for (const x of [-2.6, 2.6]) { const s = new THREE.Group(); s.position.set(x, 0, 3.3); tb.add(s); bx(2, 0.3, 2, WOODK, 0, 1.9, 0, s); bx(2, 2.8, 0.25, WOODK, 0, 3.1, 0.9, s); for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) bx(0.2, 1.9, 0.2, WOODK, a, 0.95, b, s); } }
  { const lp = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.0, 24, 1, true), std('#2a2a30', { side: THREE.DoubleSide })); lp.position.set(-26, -1.6, -12); g.add(lp); const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.6, 0.9), toneMapped: false })); bulb.position.set(-26, -2.05, -12); g.add(bulb); bx(0.05, 1.2, 0.05, std('#222'), -26, -0.7, -12); }
  // the clock (hands move)
  { const ck = new THREE.Group(); ck.position.copy(KIT.clock); g.add(ck); const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.3, 40), std('#2a2a2e')); rim.rotation.x = PI / 2; ck.add(rim);
    const fc = document.createElement('canvas'); fc.width = fc.height = 256; const x = fc.getContext('2d'); x.fillStyle = '#fbf3e2'; x.beginPath(); x.arc(128, 128, 128, 0, 7); x.fill(); x.fillStyle = '#2a2a2e'; x.font = '900 34px ITTInter, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 1; i <= 12; i++) { const a = i / 12 * 2 * PI; x.fillText(String(i), 128 + 96 * Math.sin(a), 128 - 96 * Math.cos(a)); }
    const tx = new THREE.CanvasTexture(fc); tx.colorSpace = THREE.SRGBColorSpace; const face = new THREE.Mesh(new THREE.CircleGeometry(1.32, 40), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 })); face.position.z = 0.16; ck.add(face);
    const hand = (len, w, c) => { const p = new THREE.Group(); p.position.z = 0.2; ck.add(p); const m = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.05), std(c)); m.position.y = len / 2 - 0.1; p.add(m); return p; };
    W.hh = hand(0.75, 0.13, '#2a2a2e'); W.mh = hand(1.1, 0.08, '#2a2a2e'); W.sh = hand(1.15, 0.035, '#d8321e'); }
  return g;
}
function headphones(c) {
  const g = new THREE.Group(), BLK = new THREE.MeshStandardMaterial({ color: '#1e1c24', roughness: 0.35 }), PAD = new THREE.MeshStandardMaterial({ color: '#ff5a2a', roughness: 0.6, emissive: '#3a0a00' });
  base(c, 0, 0, 0, 0); c.root.updateMatrixWorld(true);
  const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && !o.material.transparent) hb.expandByObject(o); });
  const ctr = hb.getCenter(v3()), hw = (hb.max.x - hb.min.x) / 2, top = hb.max.y;
  W.hpInfo = { ctr: ctr.toArray().map((q) => +q.toFixed(2)), hw: +hw.toFixed(2), top: +top.toFixed(2) };
  const R = Math.max(hw + 0.12, (top - ctr.y) + 0.1);
  const band = new THREE.Mesh(new THREE.TorusGeometry(R, 0.11, 8, 36, PI), BLK); band.position.set(0, 0, 0); g.add(band);
  for (const s of [-1, 1]) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.32, 24), BLK); cup.rotation.z = PI / 2; cup.position.set(s * (hw + 0.17), 0, 0); g.add(cup); const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.06, 24), PAD); pad.rotation.z = PI / 2; pad.position.set(s * (hw + 0.36), 0, 0); g.add(pad); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  g.position.copy(c.head.worldToLocal(ctr.clone().add(v3(0, qn('hpy', -0.05), qn('hpz', 0))))); c.head.add(g); g.cups = [-1, 1].map((s) => v3(s * (hw + 0.4), 0, 0)); return g;
}

// ---- the TV: a Roblox obby, then the warnings (canvas)
function drawTV(t, mode) {
  const g = H.tvC.getContext('2d'), Wd = 768, Hh = 432; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  if (mode === 'off' || mode === 'offing') {
    g.fillStyle = '#050407'; g.fillRect(0, 0, Wd, Hh);
    if (mode === 'offing') { const k = ph(t, C.off + 0.25, C.off + 0.45); g.fillStyle = '#fffbe8'; const h = Math.max(3, Hh * (1 - easeIn(k * 1.6 > 1 ? 1 : k * 1.6))), w = Wd * (1 - Math.max(0, k * 1.6 - 1) / 0.6); g.fillRect((Wd - w) / 2, (Hh - h) / 2, w, h); }
    H.tvT.needsUpdate = true; return;
  }
  const sky = g.createLinearGradient(0, 0, 0, Hh); sky.addColorStop(0, '#4ab0ff'); sky.addColorStop(1, '#bfe6ff'); g.fillStyle = sky; g.fillRect(0, 0, Wd, Hh);
  g.fillStyle = 'rgba(255,255,255,.9)'; for (let i = 0; i < 5; i++) { const x = ((i * 190 - t * 22) % 960 + 960) % 960 - 100; g.beginPath(); g.ellipse(x, 60 + 30 * (i % 2), 60, 20, 0, 0, 7); g.ellipse(x + 40, 50 + 30 * (i % 2), 40, 22, 0, 0, 7); g.fill(); }
  // lava, the obby, the runner
  g.fillStyle = '#ff5a1e'; g.fillRect(0, 360, Wd, 72); g.fillStyle = '#ffb02e'; for (let i = 0; i < 16; i++) g.fillRect(((i * 61 + t * 40) % 800) - 30, 362 + (i % 3) * 18, 26, 6);
  const scroll = t * 120, cols = ['#2fbf4a', '#ffd23a', '#2f86ff', '#ff3a8a', '#9a4aff'];
  for (let i = 0; i < 14; i++) { const x = i * 130 - (scroll % 130) - 60, y = 250 + 50 * Math.sin((i + Math.floor(scroll / 130)) * 1.7); g.fillStyle = cols[(i + Math.floor(scroll / 130)) % 5]; g.fillRect(x, y, 90, 26); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + 20, 90, 6); }
  { const jy = 200 - 60 * Math.abs(Math.sin(t * 4.2)), x0 = 300; g.fillStyle = '#ffd23a'; g.fillRect(x0 + 8, jy - 48, 28, 28); g.fillStyle = '#1e7a3a'; g.fillRect(x0 + 4, jy - 20, 36, 34); g.fillStyle = '#2a3a8a'; g.fillRect(x0 + 6, jy + 14, 14, 26); g.fillRect(x0 + 24, jy + 14, 14, 26); g.fillStyle = '#ffd23a'; g.fillRect(x0 - 8, jy - 18, 12, 30); g.fillRect(x0 + 40, jy - 18, 12, 30); g.fillStyle = '#111'; g.fillRect(x0 + 15, jy - 40, 4, 5); g.fillRect(x0 + 26, jy - 40, 4, 5); }
  g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(14, 12, 170, 40, 10); g.fill(); g.fillStyle = '#fff'; g.font = '900 24px ITTInter, Arial'; g.textAlign = 'left'; g.fillText('Stage 27', 30, 41);
  const F = (n) => `900 ${n}px ITTInter, Arial Black`; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (mode === 'warn') { g.fillStyle = 'rgba(20,0,0,.55)'; g.fillRect(0, 0, Wd, Hh); const on = Math.floor((t - C.pay) * 6) % 2 === 0, s = 1 + 0.08 * Math.sin(t * 20); g.save(); g.translate(384, 216); g.scale(s, s); g.fillStyle = on ? '#ff2a1a' : '#c01a10'; g.beginPath(); g.moveTo(0, -150); g.lineTo(165, 130); g.lineTo(-165, 130); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = '#fff'; g.stroke(); g.fill(); g.fillStyle = '#fff'; g.fillRect(-14, -70, 28, 120); g.beginPath(); g.arc(0, 90, 17, 0, 7); g.fill(); g.restore(); }
  if (mode === 'vol' || mode === 'muted') {
    const k = mode === 'muted' ? 1 : easeInOut(ph(t, C.vol + 0.2, C.phones - 0.15)), lv = Math.round(10 * (1 - k));
    g.fillStyle = 'rgba(10,10,20,.72)'; g.beginPath(); g.roundRect(184, 300, 400, 96, 20); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(214, 334); g.lineTo(236, 334); g.lineTo(262, 312); g.lineTo(262, 384); g.lineTo(236, 362); g.lineTo(214, 362); g.fill();
    if (lv === 0) { g.strokeStyle = '#ff3a2a'; g.lineWidth = 8; g.beginPath(); g.moveTo(276, 326); g.lineTo(306, 370); g.moveTo(306, 326); g.lineTo(276, 370); g.stroke(); }
    for (let i = 0; i < 10; i++) { g.fillStyle = i < lv ? '#fff' : 'rgba(255,255,255,.22)'; g.fillRect(330 + i * 24, 336, 16, 26); }
  }
  if (mode === 'leave') {
    g.fillStyle = 'rgba(10,6,14,.7)'; g.fillRect(0, 0, Wd, Hh); g.fillStyle = '#26262c'; g.beginPath(); g.roundRect(134, 58, 500, 316, 22); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#fff'; g.font = F(40); g.fillText('Leave game?', 384, 112); const k = ph(t, C.leave + 0.15, C.leave + 0.35), pr = t > C.leave + 0.55;
    const key = (x, w, label, d) => { const dy = pr ? 6 : 0; g.fillStyle = '#9a9aa6'; g.beginPath(); g.roundRect(x, 196 + 6, w, 90, 14); g.fill(); g.fillStyle = '#f4f4f8'; g.beginPath(); g.roundRect(x, 196 + dy, w, 84, 14); g.fill(); g.fillStyle = '#1e1e26'; g.font = F(46); g.fillText(label, x + w / 2, 240 + dy); void d; };
    if (k > 0) { key(184, 170, 'Alt', 0); g.fillStyle = '#fff'; g.font = F(56); g.fillText('+', 384, 240); key(414, 170, 'F4', 0); }
    g.fillStyle = '#ff3a2a'; g.beginPath(); g.roundRect(274, 308, 220, 48, 12); g.fill(); g.fillStyle = '#fff'; g.font = F(28); g.fillText('LEAVE', 384, 333);
  }
  if (Math.floor(t * 60) % 2 === 0) { g.fillStyle = 'rgba(0,0,0,.05)'; for (let y = 0; y < Hh; y += 4) g.fillRect(0, y, Wd, 1); }
  H.tvT.needsUpdate = true;
}
function tvMode(t) {
  if (t >= C.off + 0.45) return 'off';
  if (t >= C.off + 0.25) return 'offing';
  if (inT(t, C.pay, C.ident)) return 'warn';
  if (inT(t, C.vol, C.phones)) return 'vol';
  if (inT(t, C.phones, C.leave)) return 'muted';
  if (inT(t, C.leave, C.off + 0.25)) return 'leave';
  return 'game';
}

// ---- the kid
function poseYou(t) {
  const c = W.you; let fc = 'happy', o = {}, look = null; c.root.visible = true; H.pad.visible = false;
  const yaw = PI;
  const playing = (exp = 'happy', k = 1) => {
    const bob = Math.sin(t * 7) * 0.05 * k, lean = Math.sin(t * 3.1) * 0.12 * k;
    sit(c, SEAT(), yaw); c.torso.rotation.set(0.12 + bob, 0, lean); c.root.updateMatrixWorld(true);
    const p = at(c.root.position.clone().setY(1.42), yaw, lean * 1.2, 1.75 + bob, 1.55); for (const s of [0, 1]) reach(c, s, at(p, yaw, s === Rt(c) ? 0.45 : -0.45, 0, 0), v3(s === Rt(c) ? 0.5 : -0.5, -1, 0)); hold(H.pad, p.add(v3(0, 0.05, -0.1)), yaw, -0.5, -lean); fc = exp;
  };
  const padDown = () => { hold(H.pad, at(c.root.position.clone().setY(1.42), yaw, 0, 1.55, 1.2), yaw, -0.2, 0); };
  const mouth = (k = 1) => { sit(c, SEAT(), yaw); c.torso.rotation.x = 0.05; c.root.updateMatrixWorld(true); const h = Hd(c); for (const s of [0, 1]) { const r = s === Rt(c) ? 1 : -1; reach(c, s, at(h, yaw, r * 0.16, -0.42, 0.72), at(v3(), yaw, r, -0.6, 0.2), k); } padDown(); };
  const crossed = () => { sit(c, SEAT(), yaw); c.torso.rotation.x = -0.06; c.root.updateMatrixWorld(true); const ch = Hd(c).add(v3(0, -1.85 * c.q, 0)); for (const s of [0, 1]) { const r = s === Rt(c) ? 1 : -1; reach(c, s, at(ch, yaw, -r * 0.62, r * 0.08, 0.62), at(v3(), yaw, r, -0.4, 0.3)); } padDown(); };
  const toCups = () => { sit(c, SEAT(), yaw); c.torso.rotation.x = 0.1; c.root.updateMatrixWorld(true); for (const s of [0, 1]) { const r = s === Rt(c) ? 1 : -1, cp = W.hp.localToWorld(W.hp.cups[r > 0 ? (c.sx[s] > 0 ? 1 : 0) : (c.sx[s] > 0 ? 1 : 0)].clone()); reach(c, s, cp.add(at(v3(), yaw, 0, -0.1, 0)), at(v3(), yaw, r, -0.6, -0.2)); } padDown(); };
  if (t < C.call) playing('happy');
  else if (t < C.pay) { playing(t < 2.0 ? 'surprised' : 'skeptic', 0.15); if (t > 1.85) look = DOORP; }
  else if (t < C.ident) playing('shocked', 0.1);
  else if (t < C.normal) { playing('suspicious', 0.05); look = DOORP; fc = t < C.family ? 'suspicious' : 'nervous'; }
  else if (t < C.empty) { sit(c, SEAT(), yaw); c.torso.rotation.x = -0.12; c.root.updateMatrixWorld(true); const up = smooth(C.normal + 0.2, C.normal + 0.6, t); for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-2.6 * up, 0, (0.3 + 0.2 * up) * c.sx[s]); c.elbow[s].rotation.x = -0.6 * up - 0.2; } padDown(); fc = t < C.normal + 0.4 ? 'happy' : 'grin'; look = W.camPos; }
  else if (t < C.dont) { playing('happy', 0.7); }
  else if (t < C.second) { mouth(smooth(C.dont, C.dont + 0.18, t)); fc = 'scared'; o.noBlink = true; }
  else if (t < C.human) { if (t < C.cool) { mouth(1); fc = 'scared'; } else { crossed(); fc = 'cool'; look = W.camPos; } }
  else if (t < C.entity) { playing('nervous', 0.25); }
  else if (t < C.silent) { playing(t < C.nochange ? 'scared' : 'nervous', 0.05); o.noBlink = t > C.nochange; }
  else if (t < C.nolook) { mouth(smooth(C.silent, C.silent + 0.18, t)); fc = 'scared'; o.noBlink = true; }
  else if (t < C.phys) { playing('nervous', 0.04); const k = smooth(C.eye + 0.4, C.eye + 1.6, t); if (k > 0) look = W.ent.head.getWorldPosition(v3()).lerp(v3(18, 5, -23), 1 - k); fc = t < C.eye + 1.2 ? 'nervous' : 'terrified'; o.noBlink = t > C.eye + 1.2; }
  else if (t < C.screen) { playing('terrified', 0); look = W.ent.head.getWorldPosition(v3()); o.noBlink = true; }
  else if (t < C.phones) { playing(t < C.vol ? 'scared' : 'nervous', 0.2); }
  else if (t < C.leave) { toCups(); fc = 'terrified'; o.noBlink = true; }
  else if (t < C.finally) { playing('shocked', t < C.off ? 0.6 : 0); }
  else if (t < C.relief) {
    sit(c, SEAT(), yaw); c.torso.rotation.x = 0.02; const sh = 0.025 * Math.sin(t * 55) * (inT(t, C.behind, C.wait) ? 1 : 0.4); c.root.position.x += sh; c.root.updateMatrixWorld(true);
    for (const s of [0, 1]) { const r = s === Rt(c) ? 1 : -1; reach(c, s, v3(CHAIR.x + r * 1.3, 2.4, CHAIR.z - 0.9), v3(r, 0.2, 0.5)); } padDown();
    fc = inT(t, C.turn, C.still) ? 'scared' : t < C.door ? 'terrified' : 'nervous'; o.closed = inT(t, C.turn, C.still); o.noBlink = !o.closed;
  } else { playing('trolle', 0); fc = 'trolle'; look = W.camPos; }
  c.root.updateMatrixWorld(true); if (look) lookAtP(c, look, 0.85, 1.2); face(c, fc, t, 0.25, o);
}

// ---- mom
function poseMom(t) {
  const c = W.mom; let fc = 'happy', o = {}, look = null; c.root.visible = true; W.spoon.visible = false;
  const cupped = (yaw, k = 1) => { c.root.updateMatrixWorld(true); const h = Hd(c); for (const s of [0, 1]) { const r = s === Rt(c) ? 1 : -1; reach(c, s, at(h, yaw, r * 0.5, -0.72, 0.42), at(v3(), yaw, r, -0.5, -0.3), k); } };
  if (inT(t, C.family, C.clock)) { const yaw = 0.15; base(c, -7.4, 0, -13.2, yaw); grounded(c); c.root.updateMatrixWorld(true); const h = Hd(c); reach(c, Rt(c), at(h, yaw, 1.05 + 0.3 * Math.sin(t * 9), 0.9, 0.2), at(v3(), yaw, 1, 0, -0.4)); fc = t < C.mimic ? 'happy' : 'neutral'; look = W.camPos; o.noBlink = t >= C.mimic; }
  else if (inT(t, C.clock, C.normal)) {
    const turn = smooth(C.kitchen + 0.5, C.kitchen + 0.85, t), yaw = lerp(PI, 0.35, turn); base(c, KIT.mom.x, YD, KIT.mom.z, yaw); grounded(c, YD + 0.3);
    if (turn < 0.5) { const sp = W.pot.getWorldPosition(v3()).add(v3(0.25 * Math.sin(t * 6), 1.3, 0.25 * Math.cos(t * 6))); reach(c, Rt(c), sp.clone().add(v3(0, 1.2, 0)), v3(0.4, -1, 0.3)); W.spoon.visible = true; W.spoon.position.copy(sp); W.spoon.rotation.set(0.2 * Math.cos(t * 6), 0, 0.2 * Math.sin(t * 6)); fc = 'happy'; }
    else { cupped(yaw, smooth(C.kitchen + 0.75, C.kitchen + 1.0, t)); fc = 'happy'; look = v3(-10, YD + 18, -10); }
  } else if (inT(t, C.human, C.entity)) {
    const yaw = PI / 2 - 0.25, loud = t >= C.louder; base(c, -4.4, 0, -12.6, yaw); grounded(c); cupped(yaw); if (loud) { c.torso.rotation.x = -0.1; c.root.position.x += 0.04 * Math.sin(t * 40); }
    fc = loud ? 'fury' : t < 25.6 ? 'happy' : 'skeptic'; look = v3(18, 5, -13);
  } else c.root.visible = false;
  if (c.root.visible) { c.root.updateMatrixWorld(true); if (look) lookAtP(c, look, 0.7, 1.0); face(c, fc, t, 0.55, o); }
}

function setState(t, tq) {
  for (const n of ['mat', 'ward', 'black', 'phone', 'slip', 'drill', 'stapler', 'snips', 'driver']) if (H[n]) H[n].visible = false;
  for (const n of ['hooks', 'straps', 'pads', 'foam', 'hinges']) (H[n] || []).forEach((o) => { o.visible = false; });
  for (const n of ['cabA', 'cabB']) if (H[n]) H[n].visible = true; for (const n of ['cabA2', 'cabB2']) if (H[n]) H[n].visible = false;
  if (H.vent2) H.vent2.visible = true; H.grille.visible = true; H.ductIn.visible = false; H.night.visible = true; H.glass.visible = false;
  H.door.visible = true; H.door.rotation.set(0, DOOR_OPEN, 0);
  // the parents' door: open, then slammed shut "elsewhere in the house"
  const D = H.dadDoor; D.visible = true; D.position.set(-15.5, 0, -14.5); D.scale.set(1, 1, 5 / 4.4); const sl = easeIn(ph(t, C.door + 0.45, C.door + 0.68)); D.rotation.set(0, 1.0 * (1 - sl) - (sl >= 1 ? 0.05 * Math.sin((t - C.door - 0.68) * 30) * Math.exp(-(t - C.door - 0.68) * 8) : 0), 0);
  H.front.visible = W.rev; H.ext.visible = true;
  const mode = tvMode(t); W.tvMode = mode; drawTV(t, mode);
  // the clock: spins to six in "check the timing", then ticks
  { const m = inT(t, C.clock, C.kitchen) ? lerp(3.25, 6.0, easeInOut(ph(t, C.clock + 0.1, C.kitchen - 0.15))) : t < C.clock ? 3.25 : 6.0 + (t - C.kitchen) / 3600 * 60; W.hh.rotation.z = -(m / 12) * 2 * PI; W.mh.rotation.z = -(m % 1) * 2 * PI; W.sh.rotation.z = -Math.floor(tq) / 60 * 2 * PI * (inT(t, C.clock, C.kitchen) ? 7 : 1); }
  // lights
  const fl = inT(t, C.phys, C.screen) ? (hash(Math.floor(tq * 60 / 3)) > 0.45 ? 1 : 0.18) : 1, alone = inT(t, C.alone, C.dont);
  const tvOn = mode !== 'off'; W.L.tv.intensity = tvOn ? qn('tvi', 38) * (mode === 'warn' ? 1.5 : 1) * (0.92 + 0.08 * Math.sin(t * 17)) : 0; W.L.tv.color.set(mode === 'warn' ? '#ff6a4a' : '#ffc896');
  W.L.room.intensity = qn('li', 1) * (t >= C.off + 0.45 ? 32 : 44) * fl * (alone ? 0.25 : 1);
  W.L.lamp.intensity = (t >= C.off + 0.45 ? 26 : 14) * fl;
  W.L.hall.intensity = alone ? 0 : (inT(t, C.family, C.clock) || inT(t, C.human, C.entity) ? 40 : 22) * fl;
  W.L.par.intensity = alone ? 0 : inT(t, C.empty, C.alone) ? 14 : 30; W.L.down.intensity = alone ? 0 : 50; W.L.kit.intensity = alone ? 0 : 60;
  W.L.red.intensity = W.ent.visible ? 6 : 0; if (W.ent.visible) W.L.red.position.copy(W.ent.position).add(v3(0, 6, 1.5).applyAxisAngle(v3(0, 1, 0), W.ent.rotation.y));
  W.burner.visible = inT(t, C.clock, C.normal);
}

function shots() {
  const S = [], add = (name, t0, f) => S.push({ name, t0: () => t0, t1: () => 0, f });
  const mv = (a, al, b, bl, fov, o = {}) => (u) => { const k = easeInOut(u); return { pos: v3(...a).lerp(v3(...b), k), look: v3(...al).lerp(v3(...bl), k), fov, ...o }; };
  const SIDE = (k = 0) => mv([28.5 - k, 5.6, -4.6 - k * 0.4], [11, 4.2, -14.6], [27.4 - k, 5.5, -5.4 - k * 0.4], [10.2, 4.2, -14.6], 58);
  add('open', C.open, mv([19.8, 6.0, -3.4], [18, 4.0, -23], [19.2, 5.8, -6.0], [18, 4.0, -23], 54));
  add('call', C.call, SIDE());
  add('pay', C.pay, mv([18, 8.4, -5.4], [18, 5.0, -23.4], [18, 8.2, -7.0], [18, 5.0, -23.4], 50));
  add('ident', C.ident, mv([21.5, 6.2, -9.0], [-1, 4.0, -13.8], [17.4, 5.9, -10.6], [-1, 4.0, -13.8], 44));
  add('family', C.family, mv([-8.6, 4.9, 10.5], [-8.8, 3.7, -12], [-8.6, 4.8, 8.2], [-8.8, 3.7, -12], 44));
  add('mimic', C.mimic, mv([-9.4, 5.0, 11.4], [-9.4, 4.0, -12], [-9.4, 4.9, 9.4], [-9.4, 4.0, -12], 46));
  add('first', C.first, mv([-9.4, 4.9, 9.4], [-9.4, 4.0, -12], [-9.4, 4.9, 9.0], [-9.4, 4.0, -12], 46));
  add('clock', C.clock, mv([-30.5, YD + 7.5, -16.0], [-30.5, YD + 7.6, -23.7], [-29.6, YD + 7.2, -13.0], [-30.0, YD + 6.6, -23.7], 40));
  add('kitchen', C.kitchen, mv([-21.0, YD + 6.0, 9.0], [-24.5, YD + 3.6, -18.5], [-21.8, YD + 5.6, 6.0], [-24.5, YD + 3.6, -18.5], 48));
  add('normal', C.normal, mv([15.4, 5.6, -21.6], [18, 4.6, -12], [16.4, 5.5, -21.0], [18, 4.6, -12], 56, { rev: 1 }));
  add('empty', C.empty, mv([-26.0, 6.0, 12.0], [-24.0, 3.4, -14], [-25.0, 5.6, 9.0], [-23.5, 3.4, -14], 52));
  add('alone', C.alone, mv([-2, 3.0, 84], [-3, -2.2, -12], [-2, 2.6, 78], [-3, -2.2, -12], 52));
  add('dont', C.dont, mv([18, 5.6, -22.4], [18, 4.6, -12], [18, 5.5, -21.6], [18, 4.6, -12], 58, { rev: 1 }));
  add('second', C.second, mv([18, 5.5, -21.6], [18, 4.6, -12], [18, 5.5, -21.5], [18, 4.6, -12], 58, { rev: 1 }));
  add('cool', C.cool, mv([16.4, 5.2, -22.2], [18, 4.3, -12], [19.2, 5.3, -21.4], [18, 4.4, -12], 54, { rev: 1 }));
  add('human', C.human, mv([-8.4, 5.0, 10.5], [-4.2, 3.8, -13], [-8.0, 4.9, 8.4], [-4.2, 3.8, -13], 46));
  add('louder', C.louder, mv([5.0, 5.2, -10.6], [-4.4, 4.4, -12.8], [4.0, 5.0, -11.0], [-4.4, 4.5, -12.8], 46));
  add('entity', C.entity, mv([10.5, 5.2, -7.0], [-2.8, 4.6, -13.8], [8.4, 5.0, -8.0], [-2.8, 4.8, -13.8], 50));
  add('loop', C.loop, mv([3.6, 7.1, -11.0], [-3.2, 7.0, -13.8], [3.0, 7.0, -11.3], [-3.2, 7.1, -13.8], 42));
  add('nochange', C.nochange, SIDE(0.6));
  add('silent', C.silent, mv([18, 5.5, -22.0], [18, 4.8, -12], [18, 5.5, -21.2], [18, 4.8, -12], 50, { rev: 1 }));
  add('third', C.third, SIDE(0.8));
  add('nolook', C.nolook, SIDE(1.2));
  add('eye', C.eye, mv([28.2, 6.0, -3.6], [13.0, 4.6, -14.0], [27.0, 5.8, -4.6], [12.4, 4.7, -14.0], 58));
  add('phys', C.phys, mv([15.5, 5.4, -3.4], [2.2, 4.6, -13.8], [14.6, 5.2, -4.4], [3.0, 4.6, -13.8], 56));
  add('screen', C.screen, mv([19.6, 6.4, -4.8], [18, 4.6, -23], [19.0, 6.2, -6.8], [18, 4.6, -23], 52));
  add('vol', C.vol, mv([18.4, 8.4, -5.6], [18, 5.0, -23.4], [18.2, 8.2, -7.0], [18, 5.0, -23.4], 50));
  add('phones', C.phones, mv([23.2, 5.5, -18.2], [18.0, 4.4, -12.6], [22.4, 5.4, -17.4], [18.0, 4.4, -12.6], 46, { rev: 1 }));
  add('leave', C.leave, mv([17.6, 8.4, -5.6], [18, 5.0, -23.4], [17.8, 8.2, -7.0], [18, 5.0, -23.4], 50));
  add('off', C.off, mv([19.6, 6.6, -4.0], [18, 4.6, -23], [19.2, 6.4, -5.6], [18, 4.6, -23], 52));
  add('finally', C.finally, mv([19.2, 6.4, -5.6], [18, 4.6, -23], [19.2, 6.4, -5.8], [18, 4.6, -23], 52));
  add('behind', C.behind, mv([18, 5.6, -22.6], [18, 5.8, -11], [18, 5.6, -21.6], [18, 5.6, -11], 58, { rev: 1 }));
  add('turn', C.turn, mv([18, 5.4, -20.6], [18, 5.0, -12], [18, 5.4, -19.8], [18, 5.0, -12], 46, { rev: 1 }));
  add('still', C.still, mv([26.6, 5.8, -14.8], [18, 5.0, -11.6], [25.8, 5.7, -14.4], [18, 5.0, -11.6], 48));
  add('wait', C.wait, mv([24.6, 6.4, -1.8], [10, 4.4, -12.6], [23.6, 6.2, -2.8], [8, 4.4, -13], 56));
  add('door', C.door, mv([-5.4, 5.4, -3.4], [-15.3, 3.6, -12.6], [-6.2, 5.3, -4.2], [-15.3, 3.6, -12.4], 50));
  add('relief', C.relief, mv([18, 5.5, -21.6], [18, 4.7, -12], [18, 5.5, -20.8], [18, 4.7, -12], 52, { rev: 1 }));
  S.sort((a, b) => a.t0() - b.t0()); S.forEach((x, i) => { const n = S[i + 1] ? S[i + 1].t0() : ctx.dur + 1; x.t1 = () => n; }); return S;
}

// ---- 3D effects (pure in t)
function fx(t) {
  const sl = [];
  if (inT(t, C.clock, C.normal)) { const p = W.pot.getWorldPosition(v3()).add(v3(0, 1, 0)); for (let j = 0; j < 14; j++) { const t0 = Math.floor(t * 4) / 4 - (j % 6) * 0.25; sl.push({ t0, pos: p.clone().add(v3((hash(j) - 0.5) * 1.0, 0, (hash(j + 3) - 0.5) * 0.8)), vel: v3((hash(j + 5) - 0.5) * 0.4, 1.6 + hash(j) * 0.8, 0), size: 0.9 + hash(j * 2) * 0.6, dur: 1.6, color: '#f6ece0', alpha: 0.22 }); } }
  if (inT(t, C.door + 0.68, C.door + 1.6)) { const p = v3(-14.5, 0.3, -12); for (let j = 0; j < 16; j++) { const a = j / 16 * 6.283; sl.push({ t0: C.door + 0.68, pos: p.clone().add(v3(0, hash(j) * 6, (hash(j + 2) - 0.5) * 4)), vel: v3(1.2 + hash(j) * 2, Math.sin(a) * 1.2, Math.cos(a) * 1.5), size: 1.2, dur: 0.9, color: '#e8d4b4', alpha: 0.35 }); } }
  W.smoke.set(t, sl);
  W.moteU.value = t;
}
function post(t, tq) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t; im.uChroma.value = 0;
  if (Math.round(tq * 60) === Math.round(STEP_IN * 60)) { im.uImpactMode.value = 1; im.uImpactFrame.value = 1; im.uWashColorA.value.setRGB(0.9, 0.08, 0.06); im.uWashColorB.value.setRGB(1.0, 0.8, 0.55); K.setImpactTargetWorldPos(W.impact, W.ent.head.getWorldPosition(v3()), ctx.camera); }
  const a = { focus: 0, streak: 0, impact: 0 }, fl = (focus, cx, cy, inner, col = 'rgba(255,236,200,0.34)') => Object.assign(a, { focus, color: col, cx, cy, inner });
  if (inT(t, C.pay, C.ident)) fl(0.5, 0.5, 0.45, 0.62, 'rgba(255,90,70,0.35)');
  if (inT(t, STEP_IN + 1 / 60, STEP_IN + 0.7)) fl(0.7 * (1 - ph(t, STEP_IN, STEP_IN + 0.7)), 0.5, 0.42, 0.55, 'rgba(255,200,190,0.4)');
  if (inT(t, C.behind, C.behind + 0.6)) fl(0.5, 0.5, 0.4, 0.6, 'rgba(255,210,190,0.35)');
  if (inT(t, C.door + 0.68, C.door + 1.1)) fl(0.45, 0.5, 0.5, 0.65);
  W.afx.set(t, a);
  W.cm.set(inT(t, C.mimic, C.first) || inT(t, C.phys, C.screen) ? { mono: 1, contrast: 1.2, only: [W.ent], keepSat: 1.3 } : { mono: 0 });
}

// ---- the 2D layer: rings, marks, the red X, the cards, the captions, the VHS bands
const INK = '#0a0606';
function ui(t, tq) {
  const x = W.ui, cam = ctx.camera; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, 1080, 1920); if (Q.get('noui')) return;
  const F = (s) => `900 ${s}px ITTInter, sans-serif`, pr = (p) => { const q = p.clone().project(cam); return [(q.x * 0.5 + 0.5) * 1080, (0.5 - q.y * 0.5) * 1920]; };
  const stroke2 = (fn, w, col) => { x.lineWidth = w + 10; x.strokeStyle = INK; fn(); x.stroke(); x.lineWidth = w; x.strokeStyle = col; fn(); x.stroke(); };
  // sound rings: arcs that grow from a source toward a direction (screen angle), n at a time
  const rings = (p, ang, col, period, t0, big = 1) => { const [px, py] = pr(p); x.lineCap = 'round'; for (let k = 0; k < 3; k++) { const u = (((t - t0) / period + k / 3) % 1 + 1) % 1, r = (40 + 150 * u) * big; if (u > 0.92) continue; stroke2(() => { x.beginPath(); x.arc(px, py, r, ang - 0.55, ang + 0.55); }, 9 * big * (1 - 0.5 * u), col); } };
  const pulse = (p, ang, col, t0, big = 1) => { const [px, py] = pr(p); const u = ((t - t0) % PULSE) / PULSE; x.lineCap = 'round'; for (let k = 0; k < 3; k++) { const v = u * 2.2 - k * 0.35; if (v < 0 || v > 1) continue; stroke2(() => { x.beginPath(); x.arc(px, py, (40 + 110 * v) * big, ang - 0.5, ang + 0.5); }, 10 * big, col); } };
  const toward = (a, b) => { const [ax, ay] = pr(a), [bx, by] = pr(b); return Math.atan2(by - ay, bx - ax); };
  const kidH = () => Hd(W.you);
  if (inT(t, C.call + 0.1, C.pay)) rings(DOORP, toward(DOORP, kidH()), '#ffb02e', 0.9, C.call);
  if (inT(t, C.empty, C.alone)) rings(v3(-28, 5, -16), -PI / 2 + 0.3, '#ff5a2a', 0.8, C.empty, 1.2);
  if (inT(t, C.human + 0.1, C.entity)) { const lo = t >= C.louder, m = Hd(W.mom).add(v3(0.6, -0.4, 0)); rings(m, 0, lo ? '#ff6a2a' : '#ffd23a', lo ? 0.5 : 0.9, C.human, lo ? 1.6 : 1); }
  if (inT(t, C.entity, C.loop) || inT(t, C.nochange, C.silent)) pulse(W.ent.head.getWorldPosition(v3()).add(v3(0.6, 0.3, 0)), toward(W.ent.head.getWorldPosition(v3()), kidH()), '#ff2a1a', C.entity);
  if (inT(t, C.behind, C.turn)) pulse(W.ent.head.getWorldPosition(v3()).add(v3(0, 0.2, 0.4)), -PI / 2, '#ff2a1a', C.behind, 1.2);
  if (inT(t, C.phones + 0.15, C.leave)) for (const cp of W.hp.cups) { const p = W.hp.localToWorld(cp.clone()), [hx] = pr(Hd(W.you)), [px] = pr(p); pulse(p, px < hx ? PI : 0, '#ff2a1a', C.phones, 0.8); }
  // "?" over the kid
  if (inT(t, 2.0, C.pay)) { const [px, py] = pr(kidH().add(v3(0, 2.6, 0))), s = 1 + 0.12 * Math.exp(-(t - 2.0) * 12); x.save(); x.translate(px, py); x.scale(s, s); x.font = F(150); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 24; x.strokeStyle = INK; x.strokeText('?', 0, 0); x.fillStyle = '#fff'; x.fillText('?', 0, 0); x.restore(); }
  // mom's call: a speech bubble
  if (inT(t, C.kitchen + 0.85, C.normal)) { const [px, py] = pr(Hd(W.mom).add(v3(0, 2.6, 0))); const s = Math.min(1, 0.6 + (t - C.kitchen - 0.85) * 6); x.save(); x.translate(px, py - 30); x.scale(s, s); x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 8; x.beginPath(); x.roundRect(-250, -80, 500, 130, 40); x.moveTo(-40, 48); x.lineTo(-10, 110); x.lineTo(30, 48); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.fillRect(-36, 40, 62, 14); x.fillStyle = INK; x.font = F(54); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText("DINNER'S READY!", 0, -14); x.restore(); }
  // loop arrows round its head
  if (inT(t, C.loop, C.nochange)) { const [px, py] = pr(W.ent.head.getWorldPosition(v3()).add(v3(0, 0.45, 0))); const R = 230, a0 = (t - C.loop) * 2.6; x.lineCap = 'round'; for (let k = 0; k < 3; k++) { const a = a0 + k * 2 * PI / 3; stroke2(() => { x.beginPath(); x.arc(px, py, R, a, a + 1.5); }, 16, '#ffffff'); const ex = px + R * Math.cos(a + 1.5), ey = py + R * Math.sin(a + 1.5), d = a + 1.5 + PI / 2; x.fillStyle = INK; x.beginPath(); x.moveTo(ex + 40 * Math.cos(d), ey + 40 * Math.sin(d)); x.lineTo(ex + 30 * Math.cos(d + 2.2), ey + 30 * Math.sin(d + 2.2)); x.lineTo(ex + 30 * Math.cos(d - 2.2), ey + 30 * Math.sin(d - 2.2)); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(ex + 30 * Math.cos(d), ey + 30 * Math.sin(d)); x.lineTo(ex + 22 * Math.cos(d + 2.2), ey + 22 * Math.sin(d + 2.2)); x.lineTo(ex + 22 * Math.cos(d - 2.2), ey + 22 * Math.sin(d - 2.2)); x.fill(); } }
  // muted speaker
  if (inT(t, C.silent, C.third)) { x.save(); x.translate(540, 470); const s = 1 + 0.1 * Math.exp(-(t - C.silent) * 10); x.scale(s, s); const sp = () => { x.beginPath(); x.moveTo(-120, -40); x.lineTo(-70, -40); x.lineTo(-10, -95); x.lineTo(-10, 95); x.lineTo(-70, 40); x.lineTo(-120, 40); x.closePath(); }; x.lineJoin = 'round'; x.lineWidth = 22; x.strokeStyle = INK; sp(); x.stroke(); x.fillStyle = '#fff'; sp(); x.fill(); x.lineCap = 'round'; stroke2(() => { x.beginPath(); x.moveTo(30, -50); x.lineTo(120, 50); x.moveTo(120, -50); x.lineTo(30, 50); }, 18, '#ff2a1a'); x.restore(); }
  // eye contact: a dashed line, eye to eye
  if (inT(t, C.eye + 1.0, C.phys)) { const [ax, ay] = pr(kidH().add(v3(0, -0.4, 0))), [bx, by] = pr(W.ent.head.getWorldPosition(v3()).add(v3(0, 0.55, 0))); x.setLineDash([26, 20]); x.lineDashOffset = -(tq * 120); stroke2(() => { x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); }, 8, '#ffffff'); x.setLineDash([]); for (const [px, py, qx, qy] of [[ax, ay, bx, by], [bx, by, ax, ay]]) { const d = Math.atan2(py - qy, px - qx); x.fillStyle = '#fff'; x.strokeStyle = INK; x.lineWidth = 6; x.beginPath(); x.moveTo(px, py); x.lineTo(px - 38 * Math.cos(d - 0.45), py - 38 * Math.sin(d - 0.45)); x.lineTo(px - 38 * Math.cos(d + 0.45), py - 38 * Math.sin(d + 0.45)); x.closePath(); x.stroke(); x.fill(); } }
  // the red X
  const redX = (cx, cy, R, t0) => { const s = Math.min(1, 0.5 + (t - t0) * 7) * (1 + 0.1 * Math.exp(-(t - t0) * 10)); x.save(); x.translate(cx, cy); x.scale(s, s); x.lineCap = 'butt'; stroke2(() => { x.beginPath(); x.moveTo(-R, -R); x.lineTo(R, R); x.moveTo(R, -R); x.lineTo(-R, R); }, 64, '#e8101a'); x.restore(); };
  if (inT(t, C.dont + 0.1, C.second)) redX(540, 900, 330, C.dont + 0.1);
  if (inT(t, C.nolook + 0.15, C.eye)) { const [px, py] = pr(DOORP); redX(px, py, 170, C.nolook + 0.15); }
  if (inT(t, C.turn + 0.1, C.still)) redX(540, 900, 300, C.turn + 0.1);
  // the cards
  const card = CARDS.find((q) => inT(t, q[0], q[1]));
  if (card) { x.fillStyle = 'rgba(0,0,0,0.88)'; x.fillRect(0, 0, 1080, 1920); x.font = F(card[2].length > 6 ? 104 : 130); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 14; x.strokeStyle = INK; x.strokeText(card[2], 540, 900); x.fillStyle = '#fff'; x.fillText(card[2], 540, 900); }
  // captions: the reference's white capitals
  const c = ctx.TL.chunks.find((q) => t >= q.start && t < q.end);
  if (c && !c.big) {
    let size = 62; x.font = F(size); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    const words = c.text.split(' '), lines = []; let cur = ''; for (const w of words) { const n = cur ? cur + ' ' + w : w; if (x.measureText(n).width > 880 && cur) { lines.push(cur); cur = w; } else cur = n; } lines.push(cur);
    const y0 = 1360 - (lines.length - 1) * size * 0.55; lines.forEach((ln, i) => { const y = y0 + i * size * 1.12; x.lineWidth = 14; x.strokeStyle = INK; x.strokeText(ln, 540, y + 4); x.strokeText(ln, 540, y); x.fillStyle = '#ffffff'; x.fillText(ln, 540, y); });
  }
  // VHS bands for two frames at the cuts
  const g = GLITCH.find((q) => tq >= q - 1e-4 && tq < q + 2 / 60 - 1e-4);
  if (g != null) { const f = Math.round(tq * 60); for (let i = 0; i < 9; i++) { const y = hash(f * 7 + i) * 1920, h = 6 + hash(f + i * 3) * 34; x.fillStyle = `rgba(${200 + 55 * hash(i + f)},${200 + 55 * hash(i * 2 + f)},${200 + 55 * hash(i * 5 + f)},0.55)`; x.fillRect(0, y, 1080, h); x.fillStyle = 'rgba(0,0,0,0.6)'; x.fillRect(hash(i + f * 3) * 900, y + h, 300, 4); } }
}

function renderAt(t) {
  t = Math.min(t, ctx.dur - 0.001); const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t); W.camPos = sh.pos.clone(); W.rev = !!sh.rev;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; W.camPos = sh.pos.clone(); } }
  placeE(t, tq); setState(t, tq); H.G.updateMatrixWorld(true); poseMom(t); poseYou(t); W.scene.updateMatrixWorld(true);
  applyEnv(ctx, inT(t, C.alone, C.dont) ? DARK : W.rev ? REV : BASE);
  if (ctx.sky.mesh) ctx.sky.mesh.position.copy(sh.pos);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  fx(t); post(t, tq);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(STEP_IN, 0.35, 0.7), sk(C.door + 0.68, 0.3, 0.6), inT(t, C.louder, C.entity) ? 0.12 : 0);
  frame(ctx, t, sh, { steady: true, shake, flash: 0, shadowSpan: inT(t, C.alone, C.dont) ? 80 : 30 });
  ui(t, tq);
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep1027', { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.15; camera.updateProjectionMatrix();
  ctx.cap.style.display = 'none';
  await loadAlti(['neutral', 'happy', 'grin', 'smug', 'nervous', 'scared', 'terrified', 'shocked', 'surprised', 'focused', 'blink', 'angry', 'fury', 'suspicious', 'skeptic', 'cool', 'trolle']);
  H = await house937(scene); U.skinGlow = 0.1;
  W.lowest = (c) => { c.root.updateMatrixWorld(true); let lo = 1e9; const v = v3(); c.root.traverseVisible((m) => { if (!m.isMesh || m.material.transparent) return; const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 2) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); lo = Math.min(lo, v.y); } }); return lo; };
  const mk = (av, skin, q) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); return c; };
  W.you = mk(AV.you, '#f0c49a', 0.88); W.mom = mk(AV.mom, '#f2c8a4', 1); blond(W.mom);
  dress(W.you, { UpperTorso: '#12b8a6', LowerTorso: '#3f5f8c', UpperArm: '#12b8a6', LowerArm: '#12b8a6', Hand: '#f0c49a', UpperLeg: '#3f5f8c', LowerLeg: '#3f5f8c', Foot: '#e8e4dc' });
  dress(W.mom, { UpperTorso: '#ff5fa0', LowerTorso: '#34527e', UpperArm: '#ff5fa0', LowerArm: '#f2c8a4', Hand: '#f2c8a4', UpperLeg: '#34527e', LowerLeg: '#34527e', Foot: '#2a2430' });
  W.hp = headphones(W.you);
  W.ent = makeEntity(); scene.add(W.ent);
  kitchen(scene);
  W.smoke = smoke(scene, 80);
  { const n = 220, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = -38 + hash(i) * 68; p[i * 3 + 1] = 0.4 + hash(i + 7) * 9.6; p[i * 3 + 2] = -23 + hash(i + 13) * 22; } for (let i = 160; i < n; i++) p[i * 3 + 1] = YD + 0.6 + hash(i + 7) * 11; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); W.moteU = { value: 0 };
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: W.moteU }, vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x*0.37+p.z*0.71; p.x += sin(uT*0.3+s)*0.8; p.y += sin(uT*0.5+s*1.3)*0.5; vec4 mv = modelViewMatrix*vec4(p,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = clamp(70.0/-mv.z,1.5,6.0); vA = smoothstep(1.5,5.0,-mv.z); }', fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord-0.5); gl_FragColor = vec4(1.0,0.86,0.62, smoothstep(0.5,0.0,d)*0.32*vA); }' }));
    m.frustumCulled = false; m.userData.noAO = true; scene.add(m); }
  const pl = (c, i, d, x, y, z, k = 1.2) => { const l = new THREE.PointLight(c, i, d, k); l.position.set(x, y, z); scene.add(l); return l; };
  W.L = { room: pl('#ffdcb4', 44, 34, 14, 7.0, -9), lamp: pl('#ffb46a', 14, 16, 27, 4.5, -21), hall: pl('#ffc88a', 22, 24, -8, 8.4, -10), par: pl('#ffcc90', 30, 26, -27, 6.5, -14), tv: pl('#ffc896', 38, 20, TV.x, 5, -20.5), down: pl('#ffd6a2', 50, 36, 4, YD + 9, -7), kit: pl('#ffc27a', 60, 34, -26, YD + 9, -14), red: pl('#ff3a2a', 0, 10) };
  { const rim = new THREE.DirectionalLight('#ffb27a', qn('rim', 0.55)); rim.position.set(30, 22, -30); scene.add(rim, rim.target); }
  { const cvs = document.createElement('canvas'); cvs.width = 1080; cvs.height = 1920; Object.assign(cvs.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px', pointerEvents: 'none' }); document.getElementById('stage').insertBefore(cvs, document.getElementById('cap')); W.ui = cvs.getContext('2d'); }
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro) ctx.pro.shutter = 0;
  W.cm = installColorMono(ctx); W.cm.keep(W.ent);
  W.afx = installActionFX(ctx);
  console.warn('ep1027 headphones', JSON.stringify(W.hpInfo));
  window.__ep1027 = { W, H, THREE, ctx, C, renderAt };
  return expose(ctx, (t) => renderAt(t), 38.5, C);
}

// the mom's hair: dark brown to honey blonde, its shading kept
function blond(c) { c.root.traverse((o) => { const im = o.isMesh && o.material.map && o.material.map.image; if (!im || !/acc/i.test(im.currentSrc || im.src || '')) return; const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data; let s = 0, n = 0; for (let i = 0; i < p.length; i += 16) { s += p[i] + p[i + 1] + p[i + 2]; n++; } const mean = Math.max(20, s / n / 3); for (let i = 0; i < p.length; i += 4) { const l = clamp((p[i] + p[i + 1] + p[i + 2]) / 3 / mean, 0.4, 1.5); p[i] = Math.min(255, 218 * l ** 0.5); p[i + 1] = Math.min(255, 156 * l ** 0.7); p[i + 2] = Math.min(255, 70 * l); } x.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; o.material = o.material.clone(); o.material.map = tx; o.material.color.set('#fff'); }); }
// flat recolour of an avatar's parts by texture name, a little of the fabric shading kept
function dress(c, map) {
  const cache = new Map();
  c.root.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return; const im = o.material.map && o.material.map.image, nm = ((im && (im.currentSrc || im.src)) || o.material.name || '').split('/').pop().replace(/\.(jpg|png)$/i, ''), key = Object.keys(map).find((k) => nm.endsWith(k)); if (!key) return;
    const id = o.material.uuid + key;
    if (!cache.has(id)) {
      const m = o.material.clone();
      if (im && im.width) {
        const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data, rgb = [1, 3, 5].map((i) => parseInt(map[key].slice(i, i + 2), 16)); let s = 0, n = 0; for (let i = 0; i < p.length; i += 16) { s += p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11; n++; }
        const mean = Math.max(25, s / n); for (let i = 0; i < p.length; i += 4) { const l = (p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11) / mean, f = clamp(0.92 + 0.08 * l, 0.85, 1.06); for (let j = 0; j < 3; j++) p[i + j] = clamp(rgb[j] * f, 0, 255); }
        x.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; m.map = tx; m.color.set('#ffffff');
      } else { m.map = null; m.color.set(map[key]); }
      m.emissiveMap = null; m.emissive = new THREE.Color(0); cache.set(id, m);
    }
    o.material = cache.get(id);
  });
}
