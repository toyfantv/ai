// ep931 "How a Chimney Becomes a Secret Hideout Room": a shot-for-shot remake of YouTube Short sMmlL0QxFRw (The Gmod Player, 62 s, 9:16)
// on its ORIGINAL soundtrack (tools/ep931/mkep.py: word times + the source's own mix; no TTS).
// The story: you hide your ex in the chimney; your girlfriend comes in, is cold and lights the fire; soot; smash the back out and build a
// brick room; she can see through the fire: the fireplace turns; no air: a pipe and a fan; too loud: foam pads; a painting with cut eyes;
// one-way glass; then your girlfriend walks straight to the fireplace and spins it: they're best friends, it was all for their channel.
// Set kit: engine/chimney931.js (metres; M() = 3.4 units a metre). Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?noov=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf, pfMany } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as TR from '../engine/tree927.js';
import * as FX from '../engine/fridge993.js';
import * as K from '../engine/chimney931.js';

const { S, M, hash } = T7, { CX, CZ, HH, PT } = K, PI = Math.PI;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep931', qn = (k, d) => +(Q.get(k) ?? d);
const AVS = qn('avs', 1.04), AV = { you: 'farm_jake_blue', gf: 'farm_charlotte', ex: Q.get('exa') || 'farm_lily' };
// ---- light: a warm amber key, a dim cooler fill; vivid and clear, not too bright
const BASE = { ...DAY, ...P({ top: '#2c84e6', horizon: '#cfe4ee', haze: '#e6e2cc', sunColor: '#ffdcb0', hemiSky: '#d8d4dc', hemiGround: '#8a6038' }),
  sunDir: v3(-0.42, 0.62, 0.72), sunI: qn('sun', 2.0), hemiI: qn('hemi', 0.75), amb: 0.1, envI: 0.4, bounce: 0.25, exposure: qn('ex', 0.96),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.0), contrast: qn('con', 1.02), clarity: qn('cla', 0.25), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const OUT = { ...BASE, sunI: qn('osun', 2.5), hemiI: 0.75, sunDir: v3(0.5, 0.7, 0.55) };
const HID = { ...BASE, sunI: qn('hsun', 1.35), hemiI: 0.5, sunDir: v3(0.12, 0.55, 0.85) };

// ---- helpers
const _m4 = new THREE.Matrix4();
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
function rs(c) { c.reset(); c.knee.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(AVS); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY; c.hips.position.z = 0; }
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  c.root.updateMatrixWorld(true);
  const sc = c.root.scale.x, A = a * sc, B = b * sc, S0 = pivot.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A - B) + 0.02 * sc, A + B - 0.004 * sc);
  const al = Math.acos(clamp((A * A + d * d - B * B) / (2 * A * d), -1, 1)), phi = PI - Math.acos(clamp((A * A + B * B - d * d) / (2 * A * B), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = pivot.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) pivot.quaternion.copy(ql); else pivot.quaternion.slerp(ql, k);
  joint.rotation.x = lerp(joint.rotation.x, -phi, k);
}
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw)), rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));
const yawTo = (x, z, X, Z) => Math.atan2(X - x, Z - z);
// stand at (x, y, z) metres facing yaw
function st(c, x, z, yaw = 0, y = 0) { c.root.visible = true; c.root.position.copy(M(x, y, z)); c.root.rotation.y = yaw; c.yaw = yaw; c.at = v3(x, y, z); c.root.updateMatrixWorld(true); return c; }
// hands: 'R' / 'L' to [right+, up, forward] metres in the body's own frame, or a world metre point (hw)
const loc = (c, x, y, z) => c.at.clone().addScaledVector(rgt(c.yaw), x).addScaledVector(fwd(c.yaw), z).add(v3(0, y, 0)).multiplyScalar(S);
function hw(c, s, p, k = 1, pole) { const i = s === 'R' ? c.rightSide : c.leftSide, sg = s === 'R' ? 1 : -1; ik(c, c.arms[i], c.elbow[i], c.J.ua, c.J.fa, p, pole || rgt(c.yaw).multiplyScalar(sg * 0.5).add(v3(0, -1, 0)).addScaledVector(fwd(c.yaw), -0.2), k); }
const hl = (c, s, x, y, z, k = 1, pole) => hw(c, s, loc(c, s === 'R' ? x : -x, y, z), k, pole);
const both = (c, x, y, z, k = 1) => { hl(c, 'R', x, y, z, k); hl(c, 'L', x, y, z, k); };
const handOf = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s === 'R' ? c.rightSide : c.leftSide].localToWorld(v3(0, -c.J.fa * 0.95, 0)); };
function foot(c, s, p, pole) { const i = s === 'R' ? c.rightSide : c.leftSide; ik(c, c.legs[i], c.knee[i], c.J.thigh, c.J.shin, p, pole || fwd(c.yaw)); }
function walk(c, t, sp = 8.5, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp; c.arms[0].rotation.x = -p * amp * 0.9; c.arms[1].rotation.x = p * amp * 0.9; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -0.35; c.hips.position.y = c.hipY - (1 - Math.cos(p * amp)) * (c.J.thigh + c.J.shin); }
// bend the hips down by d metres, feet staying put
function crouch(c, d, lean = 0.3) { c.hips.position.y = c.hipY - d * S / AVS; c.hips.position.z = -d * 0.35 * S; c.torso.rotation.x = lean; c.root.updateMatrixWorld(true); for (const s of ['R', 'L']) foot(c, s, loc(c, (s === 'R' ? 1 : -1) * 0.2, c.ankle, 0.02), fwd(c.yaw).add(rgt(c.yaw).multiplyScalar(s === 'R' ? 0.3 : -0.3))); }
// kneel on both knees
function sit(c, lean = 0.3) { c.hips.position.y = 0.17 * S; c.torso.rotation.x = lean; c.root.updateMatrixWorld(true); for (const s of ['R', 'L']) foot(c, s, loc(c, (s === 'R' ? 1 : -1) * 0.22, c.ankle, 0.3), v3(0, 1, 0)); }
function kneel(c, lean = 0.1) { const h = c.J.thigh * 0.95 + 0.14 * S; c.hips.position.y = h; for (const i of [0, 1]) { c.legs[i].rotation.x = -0.12; c.knee[i].rotation.x = PI / 2 + 0.1; } c.torso.rotation.x = lean; c.root.updateMatrixWorld(true); }
const face = (c, n, t, o = {}) => c.setFace(n, { blink: o.noBlink ? false : blinkAt(t, c.ph), gaze: o.gaze });
const head = (c, y = 0, x = 0, z = 0) => { c.neck.rotation.set(x, y, z); };
const headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(c.eyeL.clone()); };
const soot = (c, k) => { if (c.sootK === k) return; c.sootK = k; for (const m of c.mats) m.m.color.copy(m.c).multiplyScalar(1 - 0.72 * k); };
// up the ladder in the flue
function climb(c, y, t, sp = 9) { st(c, -0.66, CZ + 0.42, PI / 2, y); const p = Math.sin(t * sp); for (const s of ['R', 'L']) { const g = s === 'R' ? 1 : -1; hw(c, s, M(-0.2, y + 1.28 + 0.13 * g * p, CZ + 0.42 + 0.2 * g)); foot(c, s, M(-0.36, y + 0.2 - 0.14 * g * p, CZ + 0.42 + 0.17 * g), v3(1, 0.2, g * 0.3)); } }

// ---- the shots
const CUTS = [['a', 0], ['b', 0.733], ['c', 1.633], ['d', 3.167], ['e', 4.833], ['f', 7.467], ['g', 8.767], ['h', 9.767], ['i', 10.7], ['j', 11.567], ['k', 13.6], ['l', 17.267], ['m', 19.133], ['n', 21.167], ['o', 24.4], ['p', 26], ['q', 26.833], ['r', 28.467], ['s', 29.8], ['t', 32.233], ['u', 35.967], ['v', 39.033], ['w', 40.5], ['x', 41.4], ['y', 43.567], ['z', 45.733], ['A', 48.067], ['B', 49.033], ['C', 50.533], ['D', 54.667], ['E', 57.1], ['F', 58.25], ['G', 58.767]];
const T0 = Object.fromEntries(CUTS);
const CAM = {
  a: (u) => ({ pos: [-2.95 + 0.1 * u, 2.6, 2.7 - 0.4 * u], look: [-1.45, 1.5, -2.9], fov: 56 }),
  b: (u) => ({ pos: [-1.75, 3.0, 0.9 - 0.4 * u], look: [-0.75, 2.15, -3.0], fov: 50 }),
  c: (u) => ({ pos: [-2.3 + 0.2 * u, 1.55, 0.4], look: [lerp(-5.6, -5.0, u), 1.15, -2.9], fov: 54 }),
  d: (u) => ({ pos: [-2.45 + 0.1 * u, 2.4, 2.9 - 0.3 * u], look: [-1.5, 1.5, -2.9], fov: 54 }),
  e: (u, t) => { const k = ease(5.9, 6.5, t); return { pos: [-3.3, 1.75, lerp(2.0, 1.7, k)], look: [-2.3, 1.1, -2.9], fov: 54 }; },
  f: (u, t) => { const k = easeIn(smooth(8.1, 8.6, t)); return { pos: [-1.75, 3.0 - 0.3 * k, 0.8], look: [-0.75, lerp(2.2, 1.5, k), -3.0], fov: 52 }; },
  g: (u) => ({ pos: [-4.2 + 0.2 * u, 1.6, -0.5], look: [-1.5, 1.0, -3.35], fov: 56 }),
  h: (u) => ({ pos: [3.3, 1.7, 0.9 - 0.2 * u], look: [0.75, 1.1, -2.9], fov: 52 }),
  i: (u) => ({ pos: [-3.4, 1.95, 1.3 - 0.2 * u], look: [-1.75, 0.95, -3.2], fov: 52 }),
  j: (u) => ({ pos: [lerp(4.6, 4.0, u), lerp(2.3, 2.6, u), lerp(4.6, 5.4, u)], look: [1.7, 1.45, -2.2], fov: 52 }),
  k: (u) => ({ pos: [lerp(-5.2, -4.9, u), 0.85, -3.1], look: [-1.4, 1.2, -3.6], fov: 58 }),
  l: (u) => ({ pos: [-1.1, 1.8, 1.3 - 0.2 * u], look: [-2.25, 0.6, -2.3], fov: 48 }),
  m: (u) => ({ pos: [-4.5, 2.6, -0.4], look: [-0.9, 1.0, -3.15], fov: 50 }),
  n: (u) => ({ pos: [1.95, 1.6, lerp(3.2, 2.5, u)], look: [2.0, 1.2, -3], fov: 54 }),
  o: (u) => ({ pos: [2.9, 5.0, 0.4 - 0.2 * u], look: [0.35, 3.85, -2.9], fov: 52 }),
  p: (u) => ({ pos: [2.6, 5.0, -0.2], look: [0.25, 4.05, -3.0], fov: 52 }),
  q: (u) => ({ pos: [1.8, 1.5, lerp(2.4, 2.0, u)], look: [1.6, 1.4, -3], fov: 54 }),
  r: (u) => ({ pos: [0.75 - 0.15 * u, 5.35, -1.0], look: [-0.5, 4.6, -3.2], fov: 48 }),
  s: (u) => ({ pos: [lerp(-3.3, -3.0, u), 1.7, 0.6], look: [-1.0, 1.4, -1.4], fov: 46 }),
  t: (u) => ({ pos: [2.0, 1.75, lerp(3.5, 3.9, u)], look: [2.05, 1.25, -2.6], fov: 54 }),
  u: (u) => ({ pos: [0.07, 1.8, lerp(6.9, 6.4, u)], look: [0.07, 1.6, -1], fov: 46 }),
  v: (u) => ({ pos: [-2.3 + 0.1 * u, 1.9, 1.75], look: [-0.5, 1.45, -1.1], fov: 48 }),
  w: (u) => ({ pos: [-1.6, 1.85, -1.7 + 0.1 * u], look: [-0.03, 1.6, -0.92], fov: 46 }),
  x: (u) => ({ pos: [lerp(-2.0, -1.75, u), 1.7, -0.98], look: [0, 1.68, -0.98], fov: 40 }),
  y: (u) => ({ pos: [-2.35 + 0.15 * u, 1.9, 1.75], look: [-0.5, 1.48, -1.1], fov: 48 }),
  z: (u) => ({ pos: [-2.2, 1.9, 1.6 - 0.1 * u], look: [-0.5, 1.48, -1.1], fov: 47 }),
  A: (u) => ({ pos: [0.6, 1.5, 0.75 - 0.2 * u], look: [0.72, 1.42, -1], fov: 46 }),
  B: (u) => ({ pos: [-2.0, 1.85, 1.35 - 0.1 * u], look: [-0.45, 1.5, -1.1], fov: 46 }),
  C: (u, t) => { const k = ease(51.1, 52.6, t); return { pos: [-5.6, 2.1, -0.2], look: [lerp(-1.6, -2.0, k), 1.25, lerp(-1.9, -2.5, k)], fov: 64 }; },
  D: (u) => ({ pos: [-3.7, 1.7, 1.9 - 0.3 * u], look: [-2.75, 1.2, -2.2], fov: 50 }),
  E: (u) => ({ pos: [lerp(-5.5, -5.2, u), 1.6, -3.2], look: [-1.4, 1.45, -3.2], fov: 52 }),
  F: (u) => ({ pos: [lerp(-3.4, -3.0, u), 2.1, -3.1], look: [-1.3, 2.1, -3.2], fov: 48 }),
  G: (u) => ({ pos: [-2.45, 1.8, lerp(2.8, 2.3, u)], look: [-2.4, 1.2, -3], fov: 54 }),
};
const EXT = 'hjopr', HIDE = 'nqtA';
const FACES = ['neutral', 'shocked', 'scared', 'terrified', 'nervous', 'focused', 'happy', 'sad', 'smug', 'blink', 'grin', 'laugh', 'skeptic', 'suspicious', 'gasp', 'cry', 'dizzy', 'pain', 'smirk', 'surprised', 'cute', 'flirty', 'hysterical', 'NOOO', 'mindblown', 'flabbergasted'];

function poseAll(t, nm, u) {
  const { you, gf, ex } = W; for (const c of [you, gf, ex]) { rs(c); c.root.visible = false; } for (const h of Object.values(W.hold)) h.visible = false;
  soot(ex, nm === 'g' || nm === 'i' ? 1 : nm === 'f' ? 0.55 * smooth(7.5, 8.4, t) : 0);
  const b = Math.sin(t * 3.2), nerv = Math.sin(t * 21), idle = (c, k = 1) => { c.torso.rotation.x = 0.02 * Math.sin(t * 2.4 + c.ph * 9) * k; both(c, 0.5, 0.62, 0.08); };
  switch (nm) {
    case 'a': st(you, -2.75, -1.1, yawTo(-2.75, -1.1, -0.6, -3.2)); idle(you); head(you, 0.1, -0.2); face(you, 'nervous', t); climb(ex, lerp(0.5, 0.85, u), t); face(ex, 'neutral', t); break;
    case 'b': climb(ex, lerp(0.85, 1.35, u), t); head(ex, -0.5 * smooth(0.4, 0.8, u)); face(ex, 'smirk', t); break;
    case 'c': { const k = clamp((t - 1.75) / 1.35); st(gf, lerp(-7.2, -4.35, k), -2.35, PI / 2); walk(gf, t, 9.5, 0.5); head(gf, -0.5 * smooth(0.6, 1, k)); face(gf, 'cute', t); break; }
    case 'd': st(you, -2.2, -0.9, 0.15); hl(you, 'R', 0.34, 1.42, -0.1, 1, v3(-1, 0.4, 0)); hl(you, 'L', 0.34, 1.42, -0.1, 1, v3(1, 0.4, 0)); you.torso.rotation.z = 0.04 * b; head(you, 0.35 * Math.sin(t * 2.2)); face(you, 'grin', t);
      st(gf, -3.0, -4.4, 0.35); idle(gf); hl(gf, 'R', 0.5, 0.75, 0.1); face(gf, 'neutral', t); climb(ex, 1.28 + 0.02 * b, 3.3, 9); head(ex, -0.3); face(ex, 'nervous', t); break;
    case 'e': { const bend = ease(5.5, 5.95, t); st(you, -3.35, -2.4, PI / 2 + 0.3); st(gf, -2.15, -3.1, PI / 2);
      if (t < 5.5) { hl(gf, 'R', -0.12, 1.0, 0.3); hl(gf, 'L', -0.12, 0.92, 0.3); gf.root.position.x += 0.012 * S * nerv; face(gf, 'sad', t); head(gf, -0.35); } else { crouch(gf, 0.12 * bend, 0.8 * bend); both(gf, 0.22, 0.45 + 0.04 * Math.sin(t * 12), 0.66); face(gf, t > 6.1 ? 'happy' : 'focused', t); head(gf, -0.3); }
      if (t < 6.0) { idle(you); head(you, 0.1); face(you, 'neutral', t); } else { const k = ease(6.0, 6.2, t); both(you, 0.36, lerp(0.62, 1.42, k), lerp(0.08, 0.12, k)); you.torso.rotation.x = -0.12 * k; you.root.position.x += 0.008 * S * nerv; head(you, -0.6); face(you, 'terrified', t, { noBlink: 1 }); } break; }
    case 'f': { const k = easeIn(smooth(8.1, 8.6, t)); climb(ex, lerp(1.3, 0.12, k), t < 8.1 ? 3.3 : t, 14); if (t < 8.1) { hl(ex, 'L', 0.04, 1.3 + 0.03 * nerv, 0.34); ex.torso.rotation.x = 0.12 * Math.max(0, Math.sin(t * 13)); } else both(ex, 0.4, 1.7, 0.1); head(ex, -0.75); face(ex, t > 8 ? 'scream' : 'pain', t, { noBlink: 1 }); break; }
    case 'g': st(ex, -0.8, CZ, -PI / 2, 0.09); sit(ex); both(ex, 0.3, 0.4, 0.42); head(ex, 0.25 * b); face(ex, 'dizzy', t, { noBlink: 1 }); st(you, -2.2, -4.35, yawTo(-2.2, -4.35, -0.9, -3.2)); crouch(you, 0.12, 0.45); both(you, 0.3, 0.75 + 0.03 * nerv, 0.5); head(you, 0.5); face(you, 'shocked', t, { noBlink: 1 }); break;
    case 'h': { st(you, 1.2, -2.9, -PI / 2); const p = ((t - 9.767) / 0.31) % 1, sw = p < 0.55 ? easeOut(p / 0.55) : 1 - easeIn((p - 0.55) / 0.45); you.torso.rotation.x = 0.25 - 0.45 * sw; const y = lerp(0.95, 1.7, sw), z = lerp(0.52, 0.12, sw); hl(you, 'R', 0.12, y, z); hl(you, 'L', 0.02, y - 0.16, z); const s = W.hold.sledge; s.visible = true; const h = handOf(you, 'R'); s.position.copy(h); s.rotation.set(0, 0, lerp(1.25, -0.35, sw)); face(you, 'focused', t); head(you, -0.35); break; }
    case 'i': st(ex, -2.75, -1.9, yawTo(-2.75, -1.9, -0.8, -3.2)); kneel(ex, 0.05); { const k = ease(10.95, 11.1, t); both(ex, 0.4, lerp(0.5, 1.25, k), lerp(0.2, 0.25, k)); ex.torso.rotation.x = -0.2 * k; } face(ex, 'shocked', t, { noBlink: 1 }); st(gf, -1.9, -6.05, PI); both(gf, 0.3, 0.9, 0.35); face(gf, 'neutral', t); break;
    case 'j': { const a = (t - 11.567) * 2.4, hop = Math.abs(Math.sin(t * 11)); st(you, 3.3 + 0.5 * Math.sin(a * 2), -0.2 + 0.4 * Math.cos(a), yawTo(3.2, 0, 1.6, -2.5), 0.06 * hop); both(you, 0.3, 1.0 + 0.35 * Math.sin(t * 22), 0.42); face(you, 'focused', t); break; }
    case 'k': { const k = 1 - ease(14.2, 14.6, t); st(gf, -2.4, -4.15, yawTo(-2.4, -4.15, -0.9, -3.2)); if (k > 0.01) { crouch(gf, 0.12 * k, 0.5 * k); both(gf, 0.25, lerp(0.7, 0.55, k), lerp(0.1, 0.5, k)); } else { hl(gf, 'R', 0.1, 1.15, 0.35); hl(gf, 'L', -0.05, 0.85, 0.3); gf.torso.rotation.x = 0.25 * ease(15.6, 16.0, t); } head(gf, -0.15, 0, 0.12 * ease(14.8, 15.1, t)); face(gf, 'suspicious', t);
      st(ex, 2.9, CZ + 0.35, -PI / 2 + 0.2 * b); walk(ex, t, 5, 0.18); face(ex, 'happy', t); break; }
    case 'l': st(you, -2.55, -1.75, yawTo(-2.55, -1.75, -1.2, -2.9)); kneel(you, 0.5); { const p = M(-2.06, 0.42 + 0.012 * nerv, -2.26); hw(you, 'R', p); hl(you, 'L', -0.02, 0.4, 0.45); const d = W.hold.drill; d.visible = true; d.position.copy(handOf(you, 'R')).add(M(0.05, 0.02, -0.04)); d.rotation.set(0.9, you.yaw, 0, 'YXZ'); } head(you, 0, 0.35); face(you, 'focused', t); break;
    case 'm': { const r = W.spin; st(ex, CX, CZ, -PI / 2 + r, 0.09); sit(ex); both(ex, 0.35, 0.4, 0.4); face(ex, 'surprised', t, { noBlink: 1 }); break; }
    case 'n': { st(ex, 1.85, -1.5, 0.1 * b); const g = ease(22.35, 22.7, t); if (g < 0.5) { const p = Math.sin(t * 8); ex.root.position.y += 0.03 * S * Math.abs(p); hl(ex, 'R', 0.62, 1.15 + 0.3 * p, 0.2); hl(ex, 'L', 0.62, 1.15 - 0.3 * p, 0.2); ex.torso.rotation.z = 0.1 * p; face(ex, 'happy', t); }
      else { const p = Math.sin(t * 9); ex.torso.rotation.x = 0.2 + 0.05 * p; hl(ex, 'R', 0.07, 1.14, 0.2); hl(ex, 'L', 0.07, 1.1, 0.2); head(ex, 0.35 * Math.sin(t * 2.6), -0.25); face(ex, t > 23.2 ? 'pain' : 'gasp', t, { noBlink: 1 }); } break; }
    case 'o': st(you, 1.15, -3.2, -PI / 2 + 0.25, HH + 0.1); both(you, 0.25, 1.2 + 0.1 * Math.sin(t * 9), 0.5); you.torso.rotation.x = 0.15; head(you, 0.35, 0.1); face(you, 'focused', t); break;
    case 'p': { st(you, 0.95, -3.1, -PI / 2 + 0.2, HH + 0.1); const k = ease(26.12, 26.3, t); if (k < 0.5) both(you, 0.3, 1.5, 0.5); else { both(you, 0.45, 1.75, 0.1); you.torso.rotation.x = -0.25 * k; } head(you, 0.3, -0.1); face(you, k > 0.5 ? 'grin' : 'focused', t); break; }
    case 'q': { st(ex, 1.35, -1.75, 0.25); const p = 0.06 * Math.sin(t * 6); hl(ex, 'R', 0.5, 1.75 + p, 0.12); hl(ex, 'L', 0.42, 1.8 - p, 0.1); ex.torso.rotation.x = -0.12; head(ex, 0.2, -0.25); face(ex, 'happy', t); break; }
    case 's': { const k = ease(30.2, 30.6, t); st(gf, -0.85, -1.12, lerp(-0.75, -1.35, k)); hl(gf, 'L', 0.5, 0.62, 0.05); hl(gf, 'R', lerp(0.5, 0.34, k), lerp(0.62, 1.42, k), lerp(0.05, 0.16, k)); gf.torso.rotation.z = 0.06 * k; head(gf, 0, 0, 0.14 * k); face(gf, t > 30.6 ? 'surprised' : 'skeptic', t); break; }
    case 't': { st(ex, 1.3, -1.7, 0.75); both(ex, 0.4, 0.75, 0.2); head(ex, 0.25); face(ex, t > 34.9 ? 'happy' : 'surprised', t); st(you, 2.95, -1.9, PI / 2 - 0.15); const k = smooth(32.7, 32.95, t) * (1 - smooth(34.4, 34.7, t)); hl(you, 'R', 0.2, lerp(0.65, 1.25, k), lerp(0.1, 0.55, k)); hl(you, 'L', 0.2, lerp(0.65, 1.15, k), lerp(0.1, 0.55, k)); head(you, t > 34.6 ? 1.1 : 0.2); face(you, t > 34.6 ? 'smug' : 'focused', t); break; }
    case 'u': { st(gf, -1.1, -0.9, 0.25); hl(gf, 'R', 0.05, 1.12, 0.36); hl(gf, 'L', 0.0, 0.85, 0.25); const ph = W.hold.phone; ph.visible = true; ph.position.copy(handOf(gf, 'R')).add(M(0, 0.1, 0.06)); ph.rotation.set(-0.5, PI + 0.25, 0, 'YXZ'); head(gf, 0, 0.25); face(gf, 'neutral', t); st(ex, 1.2, -0.9, -0.15); const p = Math.sin(t * 13); ex.root.position.y += 0.04 * S * Math.abs(p); hl(ex, 'R', 0.55, 1.5 + 0.18 * p, 0.2); hl(ex, 'L', 0.55, 1.5 - 0.18 * p, 0.2); face(ex, 'laugh', t, { noBlink: 1 }); break; }
    case 'v': { st(you, -0.78, -1.15, PI / 2 - 0.12); const k = ease(39.1, 39.75, t); const w = W.paint.position; if (t < 40.0) { hw(you, 'R', M(w.x - 0.1, w.y - 0.25, w.z + 0.42)); hw(you, 'L', M(w.x - 0.1, w.y - 0.25, w.z - 0.42)); } else { hl(you, 'R', 0.5, 0.65, 0.05); hl(you, 'L', 0.5, 0.65, 0.05); } head(you, 0, -0.15 * k); face(you, t > 40 ? 'smug' : 'focused', t); break; }
    case 'w': { st(you, -0.55, -0.38, PI / 2); const i = t < 40.95 ? 1 : 0, e = K.EYES[i], a = t * 13, p = M(PT.x - 0.12, PT.y + e[1] + 0.035 * Math.sin(a), PT.z + e[0] + 0.05 * Math.cos(a) + 0.05); hw(you, 'L', p, 1, v3(-0.6, -1, 0.5)); hl(you, 'R', 0.45, 0.65, 0.05); const n = W.hold.knife; n.visible = true; n.position.copy(handOf(you, 'L')); n.lookAt(M(PT.x, PT.y + e[1], PT.z + e[0])); face(you, 'focused', t); break; }
    case 'y': { const k = ease(43.7, 44.4, t); st(gf, lerp(-1.55, -1.0, k), lerp(-0.7, -1.15, k), PI / 2 - 0.15); if (k < 1) walk(gf, t, 9, 0.35); else { idle(gf); gf.torso.rotation.x = 0.15; } head(gf, 0, -0.1, 0.12 * Math.sin(t * 1.8)); face(gf, 'suspicious', t); break; }
    case 'z': { st(you, -0.8, -1.18, PI / 2 - 0.12); const k = smooth(46.2, 46.45, t) * (1 - smooth(47.3, 47.6, t)); hl(you, 'L', 0.5, 0.65, 0.05); if (k > 0.01) { const i = t < 46.85 ? 0 : 1, e = K.EYES[i]; hw(you, 'R', M(PT.x - 0.1, PT.y + e[1] - 0.1, PT.z + e[0] + 0.05), k); } else hl(you, 'R', 0.5, 0.65, 0.05); head(you, 0, -0.15); face(you, t > 47.4 ? 'smug' : 'focused', t); break; }
    case 'A': st(ex, 1.0, -0.98, -PI / 2 + 0.12); both(ex, 0.5, 0.65, 0.08); ex.torso.rotation.x = 0.08; head(ex, 0.3); face(ex, 'smirk', t); break;
    case 'B': st(gf, -0.95 + 0.06 * Math.sin(t * 2.2), -1.2, PI / 2 - 0.12); idle(gf); hl(gf, 'R', 0.46, 0.75, 0.15); gf.torso.rotation.x = 0.16; head(gf, 0, -0.1, 0.16 * Math.sin(t * 3)); face(gf, 'skeptic', t); break;
    case 'C': { st(you, -2.85, -3.3, yawTo(-2.85, -3.3, -1.6, -1.8)); const k = clamp((t - 51.1) / 1.45), x = lerp(-1.1, -2.0, k), z = lerp(-1.0, -1.75, k); const ya = t < 51.1 ? -0.5 : k < 1 ? yawTo(-1.1, -1.0, -2.0, -1.75) : yawTo(-2.0, -1.75, -1.42, -2.35); st(gf, x, z, ya); if (k > 0 && k < 1) walk(gf, t, 10, 0.5); else if (t < 51.1) { idle(gf); hl(gf, 'R', 0.5, 0.75, 0.12); }
      if (k >= 1) { const p = ease(52.6, 52.95, t) * (1 - ease(53.5, 53.8, t)); hl(gf, 'L', 0.5, 0.65, 0.1); hl(gf, 'R', 0.3, 0.65, 0.1); if (p > 0.01) hw(gf, 'R', M(-1.45, 1.93, -2.3), p); } face(gf, t < 51 ? 'smirk' : 'smug', t);
      const q = ease(53.2, 53.5, t); both(you, lerp(0.42, 0.36, q), lerp(0.8, 1.42, q), lerp(0.2, 0.1, q)); you.torso.rotation.x = -0.15 * q; face(you, t > 53.2 ? 'terrified' : 'nervous', t, { noBlink: t > 53.2 }); head(you, t < 52.5 ? -0.35 : 0);
      if (W.spin > PI * 0.9) { st(ex, CX - 0.1, CZ, -PI / 2 + W.spin, 0.09); sit(ex); hl(ex, 'L', 0.35, 0.4, 0.4); hl(ex, 'R', 0.42, 0.85 + 0.08 * Math.sin(t * 16), 0.4); face(ex, 'grin', t); } break; }
    case 'D': { st(you, -3.35, -1.7, 0.75); hl(you, 'R', 0.26, 1.5, 0.0, 1, v3(-1, 0.4, 0)); hl(you, 'L', 0.26, 1.5, 0.0, 1, v3(1, 0.4, 0)); you.torso.rotation.z = 0.03 * nerv; head(you, t < 55.6 ? 0.2 : 0.5 * Math.sin(t * 3)); face(you, t > 55.6 ? 'mindblown' : 'shocked', t, { noBlink: 1 }); st(gf, -2.2, -1.9, -0.5); hl(gf, 'R', 0.1, 0.95, 0.32); hl(gf, 'L', -0.02, 0.88, 0.3); gf.torso.rotation.z = 0.04 * b; head(gf, -0.15, 0, 0.1); face(gf, 'smug', t); break; }
    case 'E': { const h = ease(57.25, 57.45, t), clap = 1 - ease(57.75, 57.95, t); st(ex, -2.2, -3.75, 0); st(gf, -2.2, -2.65, PI); for (const [c, s] of [[ex, 'R'], [gf, 'L']]) { const k = h * clap; hl(c, s === 'R' ? 'L' : 'R', 0.46, 0.65, 0.08); hl(c, s, lerp(0.45, 0.2, k), lerp(0.65, 1.46, k), lerp(0.1, 0.5, k)); c.root.position.y += 0.05 * S * Math.abs(Math.sin(t * 9)) * h; head(c, c === ex ? -0.55 : 0.55); face(c, 'laugh', t, { noBlink: 1 }); } break; }
    case 'G': { st(you, -3.0, -0.95, 0.5); const k = ease(60.0, 60.3, t); both(you, lerp(0.5, 0.26, k), lerp(0.65, 1.5, k), lerp(0.1, 0, k)); head(you, t < 59.8 ? 1.0 : 0.1 * nerv * 0.3); face(you, t > 60 ? 'flabbergasted' : 'shocked', t, { noBlink: 1 });
      const p = Math.abs(Math.sin(t * 7)); st(ex, -2.55, -3.2, -0.2, 0.05 * p); hl(ex, 'R', 0.3, 0.9, 0.35); hl(ex, 'L', 0.62, 1.0 + 0.1 * p, 0.35); ex.torso.rotation.x = -0.1 * p; face(ex, 'laugh', t, { noBlink: 1 });
      st(gf, -1.65, -1.75, yawTo(-1.65, -1.75, -3.15, -0.95)); hl(gf, 'R', 0.12, 1.28, 0.5); hl(gf, 'L', 0.2, 0.75, 0.2); gf.root.position.y += 0.03 * S * Math.abs(Math.sin(t * 6.3)); const ph = W.hold.phone; ph.visible = true; ph.position.copy(handOf(gf, 'R')).add(M(-0.05, 0.1, 0.02)); ph.rotation.set(0, gf.yaw + PI, 0, 'YXZ'); face(gf, 'grin', t); break; }
  }
}

function renderAt(t) {
  let sh = shotAt(W.shots, t); const nm = sh.name; W.shName = nm; const u = sh.u;
  const ext = EXT.includes(nm), hid = HIDE.includes(nm), built = t >= 11.567 && nm !== 'h';
  applyEnv(ctx, ext ? OUT : hid ? HID : BASE);
  const H = W.house, F = W.fp;
  // ---- what is shown
  H.ext.visible = ext; H.roof.visible = ext || nm === 'u'; H.stack.visible = ext || hid || nm === 'u'; H.apron.visible = !ext && nm !== 'u' && !hid; H.living.visible = !'opr'.includes(nm); W.propsIn.visible = !ext && !hid; W.outside.visible = true;
  W.hide.g.visible = built || hid; W.hideDress.visible = W.hide.dress.visible = built && nm !== 'j' || nm === 'j' && t > 13.0;
  const cut = 'abdf'.includes(nm); F.S.visible = !cut; F.inner.visible = cut; F.lid.visible = !cut; F.N.visible = true;
  F.back.visible = t < 10.95 || t >= 17.267; F.table.visible = t >= 17.267;
  H.door.rotation.y = nm === 'c' ? -1.75 * easeOut(smooth(1.63, 2.0, t)) : 0;
  // the fireplace turns
  W.spin = nm === 'm' ? PI * ease(19.3, 20.15, t) + PI * ease(20.25, 21.1, t) : nm === 'C' ? 2 * PI * ease(53.05, 54.35, t) : 0; F.unit.rotation.y = W.spin; F.disc.rotation.y = W.spin;
  const fire = nm === 'e' ? easeOut(smooth(6.0, 6.25, t)) : nm === 'f' ? 1 : nm === 'k' ? 1 : 0; F.logs.visible = t < 8.7 || nm === 'k'; W.fire.visible = fire > 0;
  W.fireL.intensity = fire * (qn('fl', 16) + 2 * Math.sin(t * 17) + 1.5 * Math.sin(t * 29)); W.roomL.intensity = ext || hid ? 0 : 'vwxyzBs'.includes(nm) ? 26 : qn('rl', 13); W.hidL.intensity = built && !'opr'.includes(nm) && (hid || nm === 'u' || nm === 'k') ? qn('hl', 15) : 0;
  // the wall's brick back, from outside (smashed)
  W.backW.visible = nm === 'h'; if (nm === 'h') W.backW.position.x = 0.012 * Math.max(0, Math.sin((t - 9.767) / 0.31 * 2 * PI));
  // ---- building the room (shot j)
  const bt = nm === 'j' ? (t - 11.567) / 1.95 : 9; W.hide.rows.forEach((r, i) => { const k = clamp((bt * 1.25 - 0.06 - i * 0.07) / 0.1); r.m.forEach((m, j) => { m.visible = k > 0; m.position.y = r.y + 1.5 * (1 - easeOut(k)); }); });
  W.hide.floor.visible = built; W.hide.boards.forEach((b, i) => { const k = clamp((bt - 0.8 - i * 0.015) / 0.1); b.visible = k > 0; b.position.y = HH + 0.05 + 2 * (1 - easeOut(k)); }); W.hide.beams.forEach((b) => { b.visible = bt > 0.78; });
  W.bricks.hide(); if (nm === 'j') for (let i = 0; i < 60; i++) { const p = ((t - 11.567) * 1.4 + hash(i)) % 1, a = v3(4.9 + hash(i * 3), 0.2, 1.2 + hash(i * 5)), b = hash(i * 7) < 0.5 ? v3(0.5 + 3.6 * hash(i * 9), 2.5 * clamp(bt), -5) : v3(4.3, 2.5 * clamp(bt), -4.8 * hash(i * 9)); if (bt > 0.85) continue; const q = a.lerp(b, p); q.y += 2.6 * p * (1 - p); W.bricks.put(i, q, p * 9 + i, 1); }
  if (nm === 'h') for (let i = 0; i < 34; i++) { const n = Math.floor(i / 12), t0 = 9.767 + 0.31 * (n + 0.95), d = t - t0; if (d < 0 || d > 0.8) continue; const sp = v3(1 + 2.2 * hash(i), 1.4 + 2 * hash(i * 3), (hash(i * 5) - 0.5) * 2.4); W.bricks.put(i, v3(0.25 + sp.x * d, Math.max(0.05, 0.95 + sp.y * d - 5 * d * d), CZ + 0.3 + sp.z * d), d * 8 + i, 0.4 + 0.5 * hash(i * 9)); }
  if (nm === 'i' && t > 10.95) for (let i = 0; i < 48; i++) { const d = t - 10.95 - 0.12 * hash(i * 11), sp = v3(-1.2 - 2.4 * hash(i), 0.8 + 2.4 * hash(i * 3), (hash(i * 5) - 0.5) * 1.8); if (d < 0) continue; const land = 0.06 + 0.1 * Math.floor(hash(i * 13) * 3), y = 0.3 + 0.8 * hash(i * 7) + sp.y * d - 6 * d * d, dd = y < land ? Math.min(d, 0.62) : d; W.bricks.put(i, v3(-0.35 + sp.x * Math.min(dd, 0.6), Math.max(land, y), CZ + (hash(i * 9) - 0.5) * 1.3 + sp.z * Math.min(dd, 0.6)), Math.min(dd, 0.6) * 9 + i, 1); }
  W.bricks.done();
  W.pile.visible = nm === 'j';
  // ---- soot, smoke, dust
  W.smoke.reset(); let si = 0; const puff = (x, y, z, s) => W.smoke.put(si++, x, y, z, s, t * 0.8 + si);
  if (nm === 'e' && t > 6.3) for (let i = 0; i < 8; i++) { const p = ((t - 6.3) * 0.9 + i / 8) % 1; puff(CX + 0.1 * Math.sin(i * 3 + t * 2), 0.9 + 0.45 * p, CZ + 0.2 * Math.sin(i * 5), 0.1 + 0.08 * p); }
  if (nm === 'f') for (let i = 0; i < 26; i++) { const p = ((t - 7.0) * 0.8 + i / 26) % 1; puff(-0.6 + 0.28 * Math.sin(i * 2.4 + t), 1.5 + 2.2 * p, CZ - 0.35 + 0.5 * Math.sin(i * 1.7), (0.1 + 0.17 * p) * smooth(0, 0.1, p)); }
  if (nm === 'g') { const d = t - 8.767; for (let i = 0; i < 46; i++) { const a = hash(i) * 2.4 - 1.2, r = (0.4 + 1.5 * hash(i * 3)) * (1 - Math.exp(-d * 4)), s = (0.1 + 0.14 * hash(i * 5)) * (1 - smooth(0.15, 0.5 + 0.2 * hash(i * 9), d)); if (s > 0.01) puff(-0.9 - Math.cos(a) * r, 0.35 + 0.9 * hash(i * 7) + 0.3 * d, CZ + Math.sin(a) * r, s); } }
  if (nm === 'i' && t > 10.95) { const d = t - 10.95; for (let i = 0; i < 24; i++) { const a = hash(i) * 2.6 - 1.3, r = 1.6 * hash(i * 3) * (1 - Math.exp(-d * 4)); puff(-0.6 - Math.cos(a) * r, 0.3 + 0.7 * hash(i * 7), CZ + Math.sin(a) * r, 0.13 * hash(i * 5) * (1 - smooth(0.12, 0.4, d))); } }
  W.smoke.done();
  // ---- pipe, fan
  { const k = nm === 'o' ? ease(24.55, 25.9, t) : t > 26 ? 1 : 0; W.pipe.set(k); W.outlet.visible = t >= 26 && hid; const fo = t >= 26; W.fan.visible = fo && (ext || hid || nm === 'u'); const d = nm === 'p' ? easeIn(smooth(26.0, 26.16, t)) : 1; W.fan.position.set(-0.55, 4.37 + 1.4 * (1 - d), CZ); W.fan.blades.rotation.y = t * 17; if (nm === 'r') { W.fan.position.x += 0.012 * Math.sin(t * 61); W.fan.position.z += 0.012 * Math.sin(t * 73); } }
  // ---- the pads
  W.hide.pads.forEach((p, i) => { const s = 32.75 + 1.9 * (i / W.hide.pads.length), k = nm === 't' ? easeOut(clamp((t - s) / 0.28)) : t > 35 ? 1 : 0; p.g.visible = k > 0; p.g.position.copy(p.to).add(v3((1.6 - p.to.x) * 0.6, 0.6, 1.2).multiplyScalar(1 - k)); p.g.rotation.z = 2.4 * (1 - k); p.g.scale.setScalar(0.3 + 0.7 * k); }); W.hide.dress.visible = W.hide.dress.visible;
  // ---- the painting
  { const pa = W.paint; pa.visible = t >= 39.033; const k = nm === 'v' ? ease(39.1, 39.75, t) : 1; pa.position.set(lerp(-0.5, PT.x, k), lerp(1.3, PT.y, k), PT.z); pa.rotation.z = nm === 'v' ? 0.1 * (1 - k) + 0.05 * Math.exp(-(t - 39.75) * 5) * Math.sin((t - 39.75) * 20) * (t > 39.75 ? 1 : 0) : 0;
    const holes = t >= 41.4; pa.cut(holes || nm === 'w'); pa.chips.forEach((c, i) => { const t0 = i === 1 ? 40.92 : 41.28, d = t - t0; c.visible = nm === 'w'; c.position.copy(c.home); c.rotation.set(0, 0, 0); if (d > 0) { c.position.y -= 4 * d * d; c.position.z += 0.4 * d; c.rotation.set(d * 7, 0, d * 5); } });
    const px = nm === 'x' ? (t < 41.9 ? -0.9 : t < 42.5 ? 0.9 : 0) : nm === 'A' ? 0 : 0.5 * Math.sin(t * 2); const bl = nm === 'x' && ((t > 43.0 && t < 43.14) || (t > 43.28 && t < 43.42)); pa.peep(nm === 'x', px * Math.min(1, 1), bl); pa.glass.forEach((g, i) => { g.visible = t > (i ? 47.0 : 46.5); }); }
  W.photo.visible = t >= 57.1; W.peepL.visible = nm === 'A';
  // the candlestick lever
  F.candles.rotation.z = nm === 'C' ? 0.5 * ease(52.95, 53.15, t) * (1 - ease(53.6, 53.9, t)) : 0;

  poseAll(t, nm, u);
  W.scene.updateMatrixWorld(true); W.cloudsM.u.uT.value = t;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  W.fire.set(t, fire, sh.pos);
  ctx.sky.mesh.position.copy(sh.pos); W.cloudsM.position.copy(sh.pos);
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), d = 6 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, d * 1.2).addScaledVector(rt, d * 0.9).add(v3(0, d * 0.7, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); W.rimP.intensity = 0.7; }
  let shake = 0, afx = {}; const F60 = 1 / 60, warm = 'rgba(255,240,214,0.55)';
  if (nm === 'h') shake = 0.5 * Math.exp(-((((t - 9.767) / 0.31 + 0.05) % 1) * 6)); if (nm === 'i' && t > 10.95) shake = 0.8 * Math.exp(-(t - 10.95) * 5); if (nm === 'r') shake = 0.35; if (nm === 'g') shake = 0.6 * Math.exp(-(t - 8.767) * 6); if (nm === 'p' && t > 26.16) shake = 0.6 * Math.exp(-(t - 26.16) * 8);
  if (t >= 10.95 && t < 10.95 + F60) afx = { impact: 1, cx: 0.6, cy: 0.55 }; if (nm === 'f' && t > 8.15) afx = { streak: 0.5, angle: PI / 2, streakColor: warm }; if (nm === 'e' && t > 6.1 && t < 6.7) afx = { focus: 0.45, cx: 0.25, cy: 0.36 }; if (nm === 'D' && t > 54.7 && t < 55.2) afx = { focus: 0.6, cx: 0.4, cy: 0.4 };
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake, shadowSpan: nm === 'u' || nm === 'j' ? 30 : 22, captionsOff: ctx.dur - 0.02 });

  // ---- the 2D layer
  const ov = W.ov, g = ov.g; ov.clear(); if (Q.get('noov')) return nm;
  const prw = (p) => { const q = p.clone().project(ctx.camera); return [(q.x * 0.5 + 0.5) * 1080, (-q.y * 0.5 + 0.5) * 1920]; }, pr = (x, y, z) => prw(M(x, y, z));
  const over = (c, dy = 0.5) => prw(headP(c).add(M(0, dy, 0)));
  const pop = (a, d = 0.14) => (t < a ? 0 : easeOut(clamp((t - a) / d)) * (1 + 0.18 * Math.sin(clamp((t - a) / 0.3) * PI)));
  const eyes = (x, y, s, gx = 0) => { if (s <= 0) return; for (const q of [-1, 1]) { g.lineWidth = 6; g.strokeStyle = '#1a0d04'; g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(x + q * 30 * s, y, 27 * s, 38 * s, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#1a0d04'; g.beginPath(); g.ellipse(x + q * 30 * s + gx * 12 * s, y + 6 * s, 13 * s, 18 * s, 0, 0, 7); g.fill(); } };
  const arcs = (x, y, dir, r0, n = 3, sp = 2.4) => { g.lineCap = 'round'; for (let i = 0; i < n; i++) { const p = (t * sp + i / n) % 1, r = r0 + 120 * p; g.strokeStyle = `rgba(255,226,150,${1 - p})`; g.lineWidth = 9; g.beginPath(); g.arc(x, y, r, dir - 0.6, dir + 0.6); g.stroke(); } };
  const bang = (s, x, y, k, col = '#ffd23c') => { if (k > 0.01) ov.text(s, x, y, 130 * k, col, '#1a0d04', 20); };
  const heart = (x, y, s) => { g.fillStyle = '#ff3a5e'; g.strokeStyle = '#fff6ea'; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y + 30 * s); g.bezierCurveTo(x - 62 * s, y - 14 * s, x - 34 * s, y - 60 * s, x, y - 24 * s); g.bezierCurveTo(x + 34 * s, y - 60 * s, x + 62 * s, y - 14 * s, x, y + 30 * s); g.stroke(); g.fill(); };
  if (nm === 'a') { const [x, y] = over(W.you); eyes(x, y, 1.1 * pop(0.1), 0.8); }
  if (nm === 'e') { const [x, y] = over(W.gf); if (t > 5.0 && t < 5.5) for (const q of [-1, 1]) { g.strokeStyle = '#bfe6ff'; g.lineWidth = 8; g.lineCap = 'round'; for (let j = 0; j < 3; j++) { const X = x + q * (130 + 14 * Math.sin(t * 40)), Y = y + 170 + j * 60; g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + q * 24, Y + 14, X, Y + 34); g.stroke(); } } const [X, Y] = over(W.you); bang('!', X, Y, pop(6.1)); }
  if (nm === 'k') { const [x, y] = over(W.gf); bang('?', x, y, pop(14.9)); if (t > 15.3 && t < 17) { const [X, Y] = over(W.ex, -0.15); ov.circle(X, Y, 110, smooth(15.4, 15.7, t)); } }
  if (nm === 'm') { const [x, y] = pr(CX, 0.05, CZ); const k = W.spin % PI; if (k > 0.15) { g.lineCap = 'round'; for (const [c, w] of [['rgba(60,24,0,.5)', 24], ['#fff6e0', 13]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.ellipse(x, y + 20, 400, 190, 0, 0.5, 0.5 + 1.9 * Math.min(1, k)); g.stroke(); } } }
  if (nm === 'n' && t > 22.6) { const [x, y] = over(W.ex); for (let i = 0; i < 3; i++) { const p = (t * 1.3 + i / 3) % 1; g.globalAlpha = 1 - p; g.fillStyle = '#8fd4ff'; g.strokeStyle = '#1a3a5a'; g.lineWidth = 5; const X = x + (i - 1) * 130, Y = y + 60 - 90 * p; g.beginPath(); g.moveTo(X, Y - 34); g.quadraticCurveTo(X + 30, Y + 12, X, Y + 22); g.quadraticCurveTo(X - 30, Y + 12, X, Y - 34); g.fill(); g.stroke(); g.globalAlpha = 1; } ov.o2(905, 620, smooth(22.6, 22.8, t), lerp(0.9, 0.05, smooth(22.7, 24.2, t))); }
  if (nm === 'q') for (let i = 0; i < 4; i++) { const [x, y0] = pr(0.75 + 0.16 * (i % 2), 2.15, -1.9), [, y1] = pr(0.75, 1.15, -1.9), p = ((t * 1.5 + i / 4) % 1); g.globalAlpha = Math.sin(p * PI); ov.arrow(x + (i - 1.5) * 56, y0 + (y1 - y0) * p * 0.6, x + (i - 1.5) * 64, y0 + (y1 - y0) * (p * 0.6 + 0.4), 1, '#bfeaff'); g.globalAlpha = 1; }
  if (nm === 'r') { const [x, y] = pr(-0.55, 4.7, CZ); arcs(x, y, 0, 360); arcs(x, y, PI, 360); arcs(x, y, -PI / 2, 300); }
  if (nm === 's') { const [x, y] = over(W.gf, 0.45); arcs(x + 130, y + 190, 0, 40); bang('?!', x, y - 30, pop(30.75)); }
  if (nm === 't' && t > 34.8) { const [x, y] = over(W.ex); const k = pop(34.8); g.save(); g.translate(x, y); g.scale(k, k); g.fillStyle = '#ffd23c'; g.strokeStyle = '#1a0d04'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 62, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#1a0d04'; for (const q of [-22, 22]) { g.beginPath(); g.arc(q, -16, 9, 0, 7); g.fill(); } g.lineWidth = 8; g.beginPath(); g.moveTo(-34, 22); for (let i = 0; i <= 8; i++) g.lineTo(-34 + i * 8.5, 22 + (i % 2 ? -10 : 10)); g.stroke(); g.restore(); }
  if (nm === 'u') { const [x, y] = over(W.ex, 0.1); arcs(x - 60, y, PI, 40, 2, 2); const [X, Y] = pr(0.07, 1.5, 0); ov.no(X + 2, Y, 78, smooth(37.0, 37.25, t)); }
  if (nm === 'v' && t > 39.75 && t < 40.1) { const [x, y] = pr(PT.x, PT.y + 0.75, PT.z); g.strokeStyle = '#fff6e0'; g.lineWidth = 10; g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = -PI * (0.1 + 0.8 * i / 6); g.beginPath(); g.moveTo(x + Math.cos(a) * 50, y + Math.sin(a) * 50); g.lineTo(x + Math.cos(a) * 110, y + Math.sin(a) * 110); g.stroke(); } }
  if (nm === 'y') { const [x, y] = over(W.gf, 0.45); eyes(x, y, 1.2 * pop(44.5), 0.8); }
  if (nm === 'z') for (const [i, t0] of [[0, 46.5], [1, 47.0]]) if (t > t0 && t < t0 + 0.4) { const [x, y] = pr(PT.x, PT.y + K.EYES[i][1], PT.z + K.EYES[i][0]), k = Math.sin((t - t0) / 0.4 * PI) * 60; g.fillStyle = '#fff'; g.beginPath(); for (let j = 0; j < 8; j++) { const a = j * PI / 4, r = j % 2 ? k * 0.22 : k; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.fill(); }
  if (nm === 'C') { const [x, y] = over(W.you); bang('!', x, y, pop(53.3), '#ff4a2a'); if (t > 52.95 && t < 53.25) { const [X, Y] = pr(-1.42, 2.1, -2.3); g.strokeStyle = '#fff6e0'; g.lineWidth = 9; for (let i = 0; i < 6; i++) { const a = -PI * (0.1 + 0.8 * i / 5); g.beginPath(); g.moveTo(X + Math.cos(a) * 30, Y + Math.sin(a) * 30); g.lineTo(X + Math.cos(a) * 74, Y + Math.sin(a) * 74); g.stroke(); } } }
  if (nm === 'D') { const [x, y] = over(W.you); bang('?', x, y, pop(55.3)); }
  if (nm === 'E') { const [x, y] = pr(-2.2, 2.0, -3.2); if (t > 57.45 && t < 57.75) { g.strokeStyle = '#fff6e0'; g.lineWidth = 11; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, [X, Y] = pr(-2.2, 1.45, -3.2); g.beginPath(); g.moveTo(X + Math.cos(a) * 70, Y + Math.sin(a) * 70); g.lineTo(X + Math.cos(a) * 140, Y + Math.sin(a) * 140); g.stroke(); } } for (let i = 0; i < 4; i++) { const p = t - 57.5 - i * 0.13; if (p > 0) heart(x + (i - 1.5) * 110, y - 160 * p, 1.2 * pop(57.5 + i * 0.13)); } }
  if (nm === 'G') { const [x, y] = over(W.you); bang('!?', x, y, pop(60.1), '#ff4a2a'); for (const c of [W.ex, W.gf]) { const [X, Y] = over(c, 0.42); if (c === W.ex) ov.text('HA HA', X + 10, Y + 6 * Math.sin(t * 20), 46, '#ffd23c', '#1a0d04', 12); }
    const [X, Y] = prw(W.hold.phone.position); g.fillStyle = Math.sin(t * 10) > 0 ? '#ff2a1e' : '#8a1a10'; g.beginPath(); g.arc(X - 46, Y - 96, 15, 0, 7); g.fill(); ov.text('REC', X + 22, Y - 95, 40, '#fff6ea', '#1a0d04', 10); }
  return nm;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.25; camera.updateProjectionMatrix();
  { const s = document.createElement('style'); s.textContent = '#cap .green{color:#7dff4a} #cap .pink{color:#ff7ad8} #cap .yellow{color:#ffd83a}'; document.head.appendChild(s); }
  Object.assign(ctx.cap.style, { fontSize: '84px', top: '1290px', webkitTextStroke: '15px #000', textShadow: '0 6px 0 rgba(0,0,0,0.5)' }); ctx.capFade = false;
  await loadAlti([...FACES, 'scream']);
  const IDS = ['lounge-sofa-c34b3e', 'armchair-980c7c', 'floor-houseplant-8fad17', 'fridge-freezer-fb9b5a', 'base-cabinet-run-71d050', 'bed-6e10e8', 'floor-lamp-f0ba3f', 'table-lamp-e25998', 'lounge-drum-table-13d029', 'potted-shrub-43bd21', 'open-kitchen-shelf-f751de', 'oak-tree-50ee7c', 'broadleaf-oak-997c22', 'wooden-fence-section-d72055', 'flower-bed-708e73', 'berry-bush-ee4812', 'grass-tuft-62e90c', 'wildflower-68d3a1', 'basil-pot-125949', 'microwave-oven-7f60d4', 'field-radio-set-b6f3fd', 'wooden-crate-e46521', 'woven-storage-basket-983d80', 'alcove-bookcase-83894d', 'apple-tree-ef0ba0', 'two-storey-family-house-c63c4a'];
  await loadPF(IDS);
  U.skinGlow = 0.1;
  const mk = (id, skin, ph, tint) => { const c = makeCharacter({ avatar: id, alti: true, skin, caustic: false, scale: 1 }); scene.add(c.root); c.ph = ph; c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide;
    if (Q.get('dump')) for (const [n, g] of [['torso', c.torso], ['a0', c.arms[0]], ['el0', c.elbow[0]]]) g.children.forEach((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; console.warn('D', id, n, m.name, b.min.toArray().map((x) => x.toFixed(2)).join(), b.max.toArray().map((x) => x.toFixed(2)).join(), !!m.material.map, m.material.color.getHexString(), m.geometry.attributes.position.count); } });
    const bb = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); (c.headParts || [c.head]).forEach((m) => hb.expandByObject(m)); c.eyeL = c.neck.worldToLocal(hb.getCenter(v3())); c.ankle = (c.hipY - c.J.thigh - c.J.shin) * AVS / S + 0.02;
    c.mats = []; const seen = new Map(); c.root.traverse((o) => { if (!o.isMesh || o === c.faceSheet) return; if (!seen.has(o.material)) { const m = o.material.clone(); seen.set(o.material, m); c.mats.push({ m, c: m.color.clone(), o }); } o.material = seen.get(o.material); });
    if (tint) for (const part of [c.torso, ...c.arms]) part.traverse((o) => { if (!o.isMesh) return; let q = o; while (q) { if (q === c.neck) return; q = q.parent; } const m = o.material = o.material.clone(); c.mats.push({ m, c: m.color.clone(), o }); if (!m.map?.image) { console.warn('nomap', m.color.getHexString()); return; } const im = m.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) if (a[i + 2] > a[i] + 6) { const R = a[i], G = a[i + 1], B = a[i + 2]; a[i] = Math.min(255, 70 + B * 1.7); a[i + 1] = G * 0.55; a[i + 2] = R * 0.6; } x.putImageData(d, 0, 0); const t2 = m.map.clone(); t2.image = cv; t2.needsUpdate = true; m.map = t2; });
    console.warn('char', id, ['x', 'y', 'z'].map((k) => (bb.min[k] / S).toFixed(2) + '..' + (bb.max[k] / S).toFixed(2)).join(' '), 'hip', (c.hipY / S).toFixed(2), JSON.stringify(Object.fromEntries(Object.entries(c.J).map(([k, x]) => [k, +(x / S).toFixed(2)])))); return c; };
  W.you = mk(AV.you, '#f0c8a0', 0.3); W.gf = mk(AV.gf, '#f0c8a0', 0.6); W.ex = mk(AV.ex, '#f4cda8', 0.1, Q.get('exc') || '#e0382c');
  // ---- the set (metres)
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R);
  W.house = K.house(R); W.fp = K.fireplace(R); W.hide = K.hideout(R); W.fan = K.fan(R); W.paint = K.portrait(R); W.photo = K.photo(R); W.photo.position.set(-1.32, 2.12, -3.2); W.photo.rotation.y = -PI / 2;
  W.fire = K.flames(W.fp.unit, 3, 0.95, 0.95); W.fire.position.set(-0.1, 0.16, 0);
  W.backW = new THREE.Group(); R.add(W.backW); K.mbox(0.14, 1.65, 2.6, K.brickMat(), 0.12, 0.825, CZ, W.backW);
  // ---- props
  const pin = W.propsIn = new THREE.Group(); scene.add(pin); const pl = (id, x, y, z, ry = 0, s = 1, par = pin) => { const o = pf(id, { ry, s }); o.position.copy(M(x, y, z)); par.add(o); return o; };
  const recol = (o, f) => o.traverse((m) => { if (m.isMesh) { const ms = Array.isArray(m.material) ? m.material : [m.material]; const out = ms.map((q) => { const n = q.clone(); f(n, m); return n; }); m.material = Array.isArray(m.material) ? out : out[0]; } });
  const teal = new THREE.Color('#1fa08c');
  const sofa = pl('lounge-sofa-c34b3e', -5.45, 0, -4.9, PI / 2, 1.1); recol(sofa, (n) => { const h = {}; n.color.getHSL(h); if (!n.vertexColors && h.l > 0.12) n.color.copy(teal); else if (n.vertexColors) n.color.set('#57c8b4'); });
  for (const [z, c] of [[-4.25, '#f2a23c'], [-5.5, '#ff7a9a']]) { const p = FX.rbox(0.16, 0.42, 0.42, 0.08, FX.std(c, { roughness: 0.9 }), -5.5, 0.72, z, R); p.rotation.z = 0.3; W.cush = [...(W.cush || []), p]; }
  pl('floor-houseplant-8fad17', -5.75, 0, -6.5); pl('potted-shrub-43bd21', -5.8, 0, -3.45, 0, 0.75); pl('floor-lamp-f0ba3f', -4.5, 0, -6.6); pl('lounge-drum-table-13d029', -4.35, 0, -4.4); pl('basil-pot-125949', -4.35, 0.55, -4.4, 0, 0.8);
  const c1 = pl('base-cabinet-run-71d050', -1.85, 0, -6.66), c2 = pl('base-cabinet-run-71d050', -1.35, 0, -6.661); for (const o of [c1, c2]) recol(o, (n) => { const h = {}; n.color.getHSL(h); if (!n.vertexColors) { if (h.l > 0.3) n.color.set('#4fc0a8'); } else n.color.set('#7fe0c8'); });
  pl('fridge-freezer-fb9b5a', -0.6, 0, -6.6); pl('microwave-oven-7f60d4', -1.9, 0.87, -6.66); pl('open-kitchen-shelf-f751de', -1.6, 0.25, -6.98); pl('basil-pot-125949', -1.2, 0.87, -6.6); pl('woven-storage-basket-983d80', -2.0, 0, -4.95, 0, 1.0); pl('alcove-bookcase-83894d', -0.35, 0, -5.4, -PI / 2, 0.9);
  FX.rbox(2.2, 0.03, 2.6, 0.01, FX.std('#f2e0bc', { roughness: 1 }), -4.7, 0.015, -1.9, R); FX.rbox(1.9, 0.032, 2.3, 0.01, FX.std('#d8663c', { roughness: 1 }), -4.7, 0.016, -1.9, R); FX.rbox(1.6, 0.034, 2.0, 0.01, FX.std('#f2e0bc', { roughness: 1 }), -4.7, 0.017, -1.9, R);
  // pictures + the easter eggs (two song covers, the TOY FAN TV card)
  { const tl = new THREE.TextureLoader(), wf = FX.std('#7a4a24', { roughness: 0.5 }); const pic = async (src, w, h, x, y, z, ry, par = R) => { let map; if (src) { map = await tl.loadAsync(src); map.colorSpace = THREE.SRGBColorSpace; } const gp = new THREE.Group(); gp.position.set(x, y, z); gp.rotation.y = ry; par.add(gp); FX.rbox(w + 0.09, h + 0.09, 0.04, 0.012, wf, 0, 0, 0, gp); const m = FX.mesh(new THREE.PlaneGeometry(w, h), FX.std('#fff', { map, roughness: 0.6 }), 0, 0, 0.025, gp); m.castShadow = false; return m; };
    await pic('/web/assets/eggs/llamacorn.jpg', 0.55, 0.55, -5.3, 1.85, -6.96, 0); await pic('/web/assets/eggs/roblox_song.jpg', 0.5, 0.5, -6.18, 1.8, -3.6, PI / 2);
    const card = await pic(null, 0.5, 0.24, -4.55, 1.75, -6.96, 0); card.material.map = FX.ctex(500, 240, (c, w, h) => { c.fillStyle = '#ffcf3a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c8321e'; c.font = '900 84px ITTInter, sans-serif'; c.textAlign = 'center'; c.fillText('TOY FAN', w / 2, 108); c.fillText('TV', w / 2, 200); });
    const hp = await pic(null, 0.7, 0.5, 2.6, 1.55, K.HZ + 0.06, 0, W.hide.dress); hp.material.map = FX.ctex(700, 500, (c, w, h) => { const s = c.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#ff8a4a'); s.addColorStop(1, '#ffd88a'); c.fillStyle = s; c.fillRect(0, 0, w, h); c.fillStyle = '#fff2c0'; c.beginPath(); c.arc(350, 300, 110, 0, 7); c.fill(); c.fillStyle = '#7a3a5a'; c.beginPath(); c.moveTo(0, 500); c.lineTo(0, 330); c.lineTo(200, 230); c.lineTo(400, 400); c.lineTo(560, 290); c.lineTo(700, 380); c.lineTo(700, 500); c.fill(); }); }
  // the hideout's things
  const hd = W.hideDress = new THREE.Group(); scene.add(hd); pl('bed-6e10e8', 3.25, 0, -3.75, 0, 0.95, hd); pl('wooden-crate-e46521', 0.6, 0, -4.6, 0, 0.9, hd); pl('table-lamp-e25998', 0.6, 0.54, -4.6, 0, 1.1, hd); pl('field-radio-set-b6f3fd', 3.6, 0, -0.75, -0.5, 0.6, hd); pl('basil-pot-125949', 1.15, 0, -4.65, 0, 1.4, hd);
  W.outlet = new THREE.Group(); R.add(W.outlet); { const m = new THREE.MeshStandardMaterial({ color: '#d8dee0', metalness: 0.85, roughness: 0.28, side: THREE.DoubleSide }); FX.mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.34, 28, 1, true), m, 0.75, HH - 0.17, -1.9, W.outlet); FX.mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.08, 28, 1, true), m, 0.75, HH - 0.37, -1.9, W.outlet); }
  W.peepL = new THREE.Group(); R.add(W.peepL); { const m = new THREE.MeshBasicMaterial({ color: '#ffe6a8' }); for (const [x, y] of K.EYES) { const c = FX.mesh(new THREE.CircleGeometry(0.06, 24), m, 0.156, PT.y + y, PT.z + x, W.peepL); c.rotation.y = PI / 2; c.castShadow = false; } }
  // the vent pipe on the roof
  { const pts = [v3(-0.2, 4.45, -2.95), v3(0.15, 4.75, -2.6), v3(0.5, 4.75, -2.3), v3(0.75, 4.4, -2.0), v3(0.75, 3.4, -1.9), v3(0.75, 2.6, -1.9)], cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), m = new THREE.MeshStandardMaterial({ color: '#dfe5e8', metalness: 0.85, roughness: 0.28, envMapIntensity: 1.3 }), tube = FX.mesh(new THREE.TubeGeometry(cv, 120, 0.13, 22), m, 0, 0, 0, R), rings = []; for (let i = 0; i <= 12; i++) { const r = FX.mesh(new THREE.TorusGeometry(0.135, 0.02, 8, 28), m, 0, 0, 0, R); r.position.copy(cv.getPointAt(i / 12)); r.lookAt(0, 0, 0); r.quaternion.setFromUnitVectors(v3(0, 0, 1), cv.getTangentAt(i / 12)); rings.push(r); }
    W.pipe = { set(k) { const on = k > 0 && 'oprtu'.includes(W.shName); tube.visible = on; const n = tube.geometry.index.count; tube.geometry.setDrawRange(0, Math.floor(n * k / 132) * 132); rings.forEach((r, i) => { r.visible = on && i / 12 <= k; }); } }; }
  // ---- particles
  { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 0.11, 0.14), FX.std('#ffffff', { roughness: 0.85 }), 64), col = new THREE.Color(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; R.add(im); for (let i = 0; i < 64; i++) im.setColorAt(i, col.set(['#c9502c', '#d65e34', '#b94426', '#a93c22'][i % 4]));
    W.bricks = { hide() { m.makeScale(0, 0, 0); for (let i = 0; i < 64; i++) im.setMatrixAt(i, m); }, put(i, p, r, s) { m.compose(p, q.setFromEuler(e.set(r, r * 0.7 + i, r * 1.3)), v3(s, s, s)); im.setMatrixAt(i, m); }, done() { im.instanceMatrix.needsUpdate = true; } }; }
  { const L = FX.lumps(50, { color: '#4a4440', crack: 0, seed: 3, scale: 0.4, det: 4 }); R.add(L); L.castShadow = false; W.smoke = { reset() { for (let i = 0; i < 50; i++) L.put(i, 0, -9, 0, 0.0001); }, put: (i, ...a) => { if (i < 50) L.put(i, ...a); }, done() { L.instanceMatrix.needsUpdate = true; } }; }
  W.pile = new THREE.Group(); R.add(W.pile); for (let i = 0; i < 40; i++) { const b = FX.rbox(0.28, 0.1, 0.14, 0.012, FX.std(['#c9502c', '#d65e34', '#b94426'][i % 3], { roughness: 0.85 }), 4.95 + 0.3 * (i % 4), 0.05 + 0.105 * Math.floor(i / 8), 0.9 + 0.17 * (Math.floor(i / 4) % 2), W.pile); b.rotation.y = 0.08 * (hash(i) - 0.5); }
  // ---- outside
  const ou = W.outside = new THREE.Group(); scene.add(ou); { const gt = TR.grassTex(7); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(120, 120); const g = new THREE.Mesh(new THREE.PlaneGeometry(300 * S, 300 * S), new THREE.MeshStandardMaterial({ map: gt, color: '#dcd8a4', roughness: 0.95 })); g.rotation.x = -PI / 2; g.position.y = -0.03 * S; g.receiveShadow = true; ou.add(g); }
  { const ok = (x, z) => !(x > -7 && x < 5 && z > -8 && z < 9); const spread = (n, sd, r0, r1, s0, s1) => Array.from({ length: n }, (_, i) => { const a = hash(i * 1.7 + sd) * 6.283, r = r0 + (r1 - r0) * hash(i * 2.9 + sd), x = -1 + Math.cos(a) * r, z = -3.5 + Math.sin(a) * r; return ok(x, z) ? { x: x * S, z: z * S, ry: hash(i) * 6, s: s0 + (s1 - s0) * hash(i * 5) } : null; }).filter(Boolean);
    pfMany('broadleaf-oak-997c22', spread(50, 2, 16, 55, 0.6, 1.0), ou); pfMany('oak-tree-50ee7c', spread(50, 8, 15, 50, 0.6, 0.95), ou); pfMany('apple-tree-ef0ba0', spread(16, 5, 9, 16, 0.8, 1.05), ou); pfMany('berry-bush-ee4812', spread(40, 11, 8.5, 18, 0.9, 1.5), ou); pfMany('wildflower-68d3a1', spread(260, 21, 6, 15, 0.8, 1.2), ou); const tg = pfMany('grass-tuft-62e90c', [...spread(1500, 31, 6.5, 18, 0.4, 0.8), ...Array.from({ length: 500 }, (_, i) => ({ x: (4.6 + 5 * hash(i)) * S, z: (-7 + 7.4 * hash(i * 3)) * S, ry: i, s: 0.35 + 0.4 * hash(i * 7) }))], ou); const tm = FX.std('#6fa02c', { roughness: 0.85 }); tg.traverse((o) => { if (o.isInstancedMesh) o.material = tm; });
    pfMany('wooden-fence-section-d72055', Array.from({ length: 26 }, (_, i) => ({ x: (-26 + i * 2) * S, z: -13 * S, s: 1 })), ou); pfMany('wooden-fence-section-d72055', Array.from({ length: 14 }, (_, i) => ({ x: 12 * S, z: (-13 + i * 2) * S, ry: PI / 2, s: 1 })), ou); pfMany('wooden-fence-section-d72055', Array.from({ length: 14 }, (_, i) => ({ x: -14 * S, z: (-13 + i * 2) * S, ry: PI / 2, s: 1 })), ou);
    for (const [x, z, r] of [[-12, -34, 0], [10, -36, 0.2], [32, -24, -0.8], [-40, -10, 1.2]]) pl('two-storey-family-house-c63c4a', x, 0, z, r, 1, ou); pfMany('flower-bed-708e73', [[-4.9, -7.8], [-1.6, -7.8], [-7.2, -4.4], [-7.2, -5.6]].map(([x, z]) => ({ x: x * S, z: z * S })), ou); }
  W.cloudsM = FX.clouds(scene);
  // ---- lights
  W.roomL = new THREE.PointLight('#ffdcb4', 0, 11 * S, 1.0); W.roomL.position.copy(M(-3.4, 2.75, -2.6)); W.fireL = new THREE.PointLight('#ff8a30', 0, 5.5 * S, 1.1); W.fireL.position.copy(M(CX - 0.75, 0.7, CZ)); W.hidL = new THREE.PointLight('#ffcf98', 0, 8 * S, 1.0); W.hidL.position.copy(M(2.0, 2.2, -1.8)); scene.add(W.roomL, W.fireL, W.hidL);
  W.rimP = new THREE.DirectionalLight('#ffc98e', 0); scene.add(W.rimP, W.rimP.target);
  W.hold = { sledge: K.sledge(scene), drill: K.drill(scene), knife: K.knife(scene), phone: K.phone(scene) }; for (const h of Object.values(W.hold)) h.scale.setScalar(S * 1.1);
  W.ov = FX.overlay(); W.fxA = installActionFX(ctx);
  W.shots = CUTS.map(([n, t0], i) => ({ name: n, t0: () => t0, t1: () => CUTS[i + 1]?.[1] ?? ctx.dur + 1, f: (u, t) => { const o = CAM[n](u, t); return { ...o, pos: M(...o.pos), look: M(...o.look), u }; } }));
  window.__ep931 = { W, THREE, ctx };
  return expose(ctx, renderAt, 14.9, T0);
}
