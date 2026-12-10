// ep1003 "What Would You Say To The Next Person?!": a remake of YouTube Short Y12g6uaIchY (Roblox Captain, 25.3 s, 9:16), beat for
// beat on its ORIGINAL soundtrack (build/ep1003/mix.wav, untouched; tools/ep1003/mktl.py times the word captions and chat bubbles
// off the original's frames). A Roblox reporter in a yellow raincoat and bucket hat walks a pet game's pens with a microphone and
// plays telephone: "What do you wanna say to the next person?" chicken "I Love You" -> goose "I Don't" -> scorpion "you don't
// what?" -> tiger "I don't shower" -> yeti "EWW" -> three-headed hydra "How dare you!!" -> T-rex "What?!" (a ??? meme panel) ->
// crowned dark knight "Nothing!" -> spirit tiger "Bruh You Suck!" -> the whale -> "Wait no I didnt actually mean that!" and the
// like heart over the whale goes 0 -> 1 (the reporter's troll face). Every pen code-built in brick (engine/next1003.js), studded
// floors and checker walls as in the game; the reporter is the procedural blocky body (limbs baked before jointify, soles planted)
// with Alti Wyre faces. Warm light everywhere (amber key, warm bounce, gentle rims), vivid and clear, render samples 1.
// Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, attachAlti, blinkAt, visemeAt, altiCanvas } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installActionFX } from '../engine/actionfx.js';
import * as N from '../engine/next1003.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93, PI = Math.PI;
const R = N.hash01;
const ax = (i) => v3(i * 400, 0, 0);   // each pen far from the others

// ---- the original's chat bubbles (speaker, text), read off its frames ----
const BUB = [[0, 2.1, 'int', 'What Do You Wanna Say To The Next Person?'], [2.15, 3.3, 'chicken', 'I Love You'], [3.3, 4.1, 'int', 'I Love You'],
  [4.12, 5.0, 'goose', "I Don't"], [5.0, 5.95, 'int', "I Don't"], [5.97, 7.55, 'scorp', "you don't what?"], [7.55, 8.15, 'int', "you don't what?"],
  [8.15, 9.1, 'tiger', "I don't shower"], [9.1, 10.25, 'int', "I don't shower"], [10.3, 11.45, 'yeti', 'EWW'], [11.45, 12.1, 'int', 'EWW'],
  [12.15, 13.15, 'hydra', 'How dare you!!'], [13.15, 14.45, 'int', 'How dare you!!'], [14.47, 15.0, 'trex', 'What?!'], [15.0, 15.6, 'int', 'What?!'],
  [15.67, 16.35, 'knight', 'Nothing!'], [16.35, 17.0, 'int', 'Nothing!'], [17.05, 18.4, 'stiger', 'Bruh You Suck!'], [18.4, 20.0, 'int', 'Bruh You Suck!'],
  [20.0, 20.8, 'whale', 'Mmmmm~'], [20.8, 22.45, 'int', 'Wait no I didnt actually mean that!']];
const bubAt = (t) => BUB.find((b) => t >= b[0] && t < b[1]);
const HEART = 22.95;   // the like heart fills: 0 -> 1

// ---- the pens: floor, wall, sky (warm light on every one) ----
const PEN = {
  a: { i: 0, floor: ['#3cc63a', '#48d246'], wall: ['#e8863a', '#f39a4c'], sky: ['#55a8ff', '#cfe9ff'] },
  b: { i: 1, floor: ['#f3d88a', '#f7e4a6'], wall: ['#e6b636', '#f0c64e'], sky: ['#55a8ff', '#cfe9ff'] },
  c: { i: 2, floor: ['#3cc63a', '#48d246'], wall: ['#8a4a28', '#9a5832'], sky: ['#55a8ff', '#cfe9ff'] },
  d: { i: 3, floor: ['#eef1f6', '#e2e7ef'], wall: ['#e8863a', '#f39a4c'], sky: ['#55a8ff', '#cfe9ff'] },
  e: { i: 4, floor: ['#3a3c46', '#454752'], wall: ['#1c1c22', '#24242c'], sky: ['#2a7ae8', '#9fd2ff'] },
  f: { i: 5, floor: ['#f2c21c', '#f6d040'], wall: ['#7a4a2a', '#8a5634'], sky: ['#1a1440', '#5a3a8a'], night: true },
  g: { i: 6, floor: ['#1c2442', '#222c4e'], wall: null, sky: ['#05060e', '#141a34'], night: true },
  h: { i: 7, floor: ['#3cc63a', '#48d246'], wall: ['#6a74a8', '#7682b6'], sky: ['#55a8ff', '#cfe9ff'] },
  i: { i: 8, floor: ['#1c48cc', '#2254dc'], wall: ['#2a5ab8', '#3264c4'], sky: ['#4a9cf0', '#dff0ff'] },
};
const at = (k, x, y, z) => ax(PEN[k].i).add(v3(x, y, z));
// where everyone stands (pen-local)
const SPOT = { chicken: ['a', 1.2, 0, -1.0, -0.5], goose: ['a', 15, 0, -4, -0.7], scorp: ['b', 0.5, 0, -1.5, -0.55], tiger: ['c', 0.5, 0, -1.5, -0.6], yeti: ['d', 0, 0, -1.2, 0.1],
  hydra: ['e', 0, 0, -3.5, 0], trex: ['f', 0.8, 0, -2.0, 0.2], knight: ['g', 0, 0, -4, 0], stiger: ['h', 0.6, 0, -2.5, 0.25], whale: ['i', -2, 0, -6, 0.75] };

// ---- the cast helpers (ep949's) ----
const _m4 = new THREE.Matrix4();
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function rs(c) {
  c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ';
  c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => { a.quaternion.identity(); a.visible = true; }); c.legs.forEach((l) => { l.rotation.set(0, 0, 0); l.visible = true; });
  c.hips.position.y = 2; c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.root.position.y = 0;
}
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y += clamp(a, -lim, lim) * k; c.neck.rotation.x += clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7, -0.5, 0.5) * k; }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], s = c.root.getWorldScale(v3()).x * QS, a = c.J.ua * s, b = c.J.fa * s, S0 = arm.getWorldPosition(v3());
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
const side = (c, s, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * c.sx[s], y, z)); };
const handOf = (c, s = 0) => c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0));
const headP = (c) => { c.root.updateMatrixWorld(true); return c.neck.localToWorld(v3(0, 0.7, 0)); };
function bakeLimbs(c) {
  const bake = (m) => { m.updateMatrix(); m.geometry = m.geometry.clone().applyMatrix4(m.matrix); m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.updateMatrix(); };
  [...c.legs, ...c.arms].forEach((g) => g.children.filter((m) => m.isMesh).forEach(bake));
  c.arms.forEach((g) => {
    const m = g.children.filter((x) => x.isMesh)[0]; m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
    const piece = (y1, y0, k) => m.geometry.clone().translate(0, -(b.min.y + b.max.y) / 2, 0).scale(k, (y1 - y0) / (b.max.y - b.min.y), k).translate(0, (y0 + y1) / 2, 0);
    const lo = m.clone(); lo.geometry = piece(-0.65, -1.37, 0.985); m.geometry = piece(0.13, -0.95, 1); g.add(lo);
  });
}
const _bc = new THREE.Vector3();
function lowY(list) {
  let lo = 1e9;
  for (const m of list) { m.updateMatrixWorld(true); if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) lo = Math.min(lo, _bc.set(x, y, z).applyMatrix4(m.matrixWorld).y); }
  return lo;
}
function soleY(c) { c.root.updateMatrixWorld(true); const list = []; c.legs.forEach((l) => l.traverse((m) => { if (m.isMesh) list.push(m); })); return lowY(list); }
function plant(c, floor = 0) { const d = soleY(c) - floor; c.root.position.y -= d; c.root.updateMatrixWorld(true); }

// ---- the reporter: where he is and what he does, per beat ----
// [t0, t1, pen, from(x,z), to(x,z), faceTarget, mic: 'out' (to the creature) | 'self']
const WALK = [
  [-1, 0.45, 'a', [-4.6, 3.2], [-3.4, 2.0], 'chicken', 'self'], [0.45, 3.3, 'a', [-3.4, 2.0], [-3.4, 2.0], 'chicken', 'out'],
  [3.3, 4.12, 'a', [-3.4, 2.0], [10.8, -1.4], 'goose', 'self'], [4.12, 5.0, 'a', [10.8, -1.4], [10.8, -1.4], 'goose', 'out'],
  [5.0, 5.97, 'b', [-8.5, 9.5], [-4.0, 2.6], 'scorp', 'self'], [5.97, 7.55, 'b', [-4.0, 2.6], [-4.0, 2.6], 'scorp', 'out'],
  [7.55, 8.15, 'c', [-7.5, 7.5], [-4.2, 2.8], 'tiger', 'self'], [8.15, 9.1, 'c', [-4.2, 2.8], [-4.2, 2.8], 'tiger', 'out'],
  [9.1, 10.3, 'd', [-2.0, 9.0], [-2.6, 5.4], 'yeti', 'self'], [10.3, 11.45, 'd', [-2.6, 5.4], [-2.6, 5.4], 'yeti', 'out'],
  [11.45, 12.15, 'e', [-1.8, 14.5], [-2.2, 11.5], 'hydra', 'self'], [12.15, 13.15, 'e', [-2.2, 11.5], [-2.2, 11.5], 'hydra', 'out'],
  [13.15, 14.47, 'f', [-1.5, 14.0], [-1.0, 7.4], 'trex', 'self'], [14.47, 15.0, 'f', [-1.0, 7.4], [-1.0, 7.4], 'trex', 'out'],
  [15.0, 15.67, 'g', [-2.4, 6.0], [-2.4, 6.0], 'knight', 'self'], [15.67, 16.35, 'g', [-2.4, 6.0], [-2.4, 6.0], 'knight', 'out'],
  [16.35, 17.05, 'h', [-0.6, 10.5], [-0.8, 6.8], 'stiger', 'self'], [17.05, 18.4, 'h', [-0.8, 6.8], [-0.8, 6.8], 'stiger', 'out'],
  [18.4, 20.0, 'i', [0.6, 30.0], [-0.6, 21.0], 'whale', 'self'], [20.0, 20.8, 'i', [-0.6, 21.0], [-0.6, 21.0], 'whale', 'out'],
  [20.8, 22.5, 'i', [-0.6, 21.0], [-0.6, 21.0], 'cam', 'self'], [22.5, 40, 'i', [7.5, 24.0], [7.5, 24.0], 'cam', 'self'],
];
const beatAt = (t) => WALK.find((w) => t >= w[0] && t < w[1]) || WALK[WALK.length - 1];
function creaturePos(k) { const s = SPOT[k]; return at(s[0], s[1], s[2], s[3]); }
function poseInt(t) {
  const c = W.rep; rs(c);
  const b = beatAt(t), [t0, t1, pen, A, B] = b, moving = A[0] !== B[0] || A[1] !== B[1];
  const dur = moving ? Math.min(t1 - t0, Math.hypot(B[0] - A[0], B[1] - A[1]) / 9.5) : 1;   // walks at ~9.5 studs/s, then stands
  const k = moving ? clamp((t - t0) / dur) : 1, p = at(pen, lerp(A[0], B[0], k), 0, lerp(A[1], B[1], k));
  c.root.position.copy(p);
  const tgt = b[5] === 'cam' ? ctx.camera.position.clone() : creaturePos(b[5]).add(v3(0, 2.5, 0));
  const walkYaw = moving ? Math.atan2(B[0] - A[0], B[1] - A[1]) : null, faceYaw = yawTo(p, tgt);
  const turnK = moving ? smooth(dur - 0.25, dur, t - t0) : 1;
  c.root.rotation.y = walkYaw === null ? faceYaw : walkYaw + wrap(faceYaw - walkYaw) * turnK;
  const walking = moving && k < 1, ph = (t - t0) * 11;
  if (walking) {
    c.legs.forEach((l, i) => { l.rotation.x = 0.55 * Math.sin(ph + i * PI); }); c.knee.forEach((j, i) => { j.rotation.x = 0.5 * Math.max(0, Math.sin(ph + i * PI + 1.2)); });
    c.hips.position.y = 2 + 0.07 * Math.abs(Math.cos(ph)); c.torso.rotation.x = 0.06;
  } else { c.torso.rotation.z = 0.02 * Math.sin(t * 1.7); c.hips.position.y = 2 + 0.02 * Math.sin(t * 2.2); }
  // the left arm swings / hangs; the right holds the mic: to his mouth when he speaks, out to the creature when it answers
  if (walking) c.arms[1].rotation.x = -0.5 * Math.sin(ph); else reach(c, 1, side(c, 1, 1.55, 1.0 + 0.04 * Math.sin(t * 2), 0.15), v3(c.sx[1], -0.3, -1));
  c.root.updateMatrixWorld(true);
  const mouth = headP(c).add(v3(0, -0.55, 0)), fwd = v3(Math.sin(c.root.rotation.y), 0, Math.cos(c.root.rotation.y));
  const self = mouth.clone().addScaledVector(fwd, 1.15).add(v3(0, -0.35, 0)).addScaledVector(v3(fwd.z, 0, -fwd.x), -0.35 * c.sx[0]);
  const ch = b[5] !== 'cam' ? W.cr[b[5]] : null;
  let out = self;
  if (ch) { const hp = ch.head.getWorldPosition(v3()); const sh = c.arms[0].getWorldPosition(v3()), d = hp.clone().sub(sh); d.y = clamp(d.y, -1, 2.2); out = sh.clone().addScaledVector(d.normalize(), 3.1); }
  const outK = b[6] === 'out' ? smooth(t0, t0 + 0.22, t) : (ch && b[6] === 'self' ? 0 : 0);
  reach(c, 0, self.clone().lerp(out, outK), v3(c.sx[0] * 0.8, -1, -0.2));
  plant(c, 0);
  // he looks at whoever is talking (at us when he turns to the camera)
  if (b[5] === 'cam') lookAtP(c, ctx.camera.position, 0.8); else lookAtP(c, tgt, 0.85);
  // the face: talking through his bubble, meme faces on the beats that suit one
  const bb = bubAt(t); let viseme;
  if (bb && bb[2] === 'int') viseme = visemeAt(bb[3], bb[0] + 0.05, Math.min(bb[1], bb[0] + 0.25 + bb[3].length * 0.045), t);
  let fc = 'happy';
  if (t >= 11.45 && t < 12.15) fc = 'flabbergasted';   // "EWW" in front of the hydra
  else if (t >= 15.67 && t < 16.35) fc = 'suspicious';
  else if (t >= 20.8 && t < 22.5) fc = 'nervous';
  else if (t >= 22.5) fc = t >= HEART - 0.05 ? 'trolle' : 'smirk';   // the like heart fills: the troll face
  const whole = ['flabbergasted', 'trolle'].includes(fc);
  c.setFace(fc, { blink: whole ? false : blinkAt(t, 0.4), viseme: whole ? undefined : viseme || undefined });
  // the mic follows the right hand, pointing where the hand points
  c.root.updateMatrixWorld(true);
  const hand = handOf(c, 0), el = c.elbow[0].getWorldPosition(v3()), dir = hand.clone().sub(el).normalize();
  W.mic.position.copy(hand); W.mic.quaternion.setFromUnitVectors(v3(0, 1, 0), dir.clone().lerp(v3(0, 1, 0), 0.3).normalize());
  W.mic.position.addScaledVector(W.mic.up.clone().applyQuaternion(W.mic.quaternion), 0.15);
}

// ---- creatures ----
function poseCreatures(t) {
  const bb = bubAt(t);
  for (const [k, cr] of Object.entries(W.cr)) {
    const s = SPOT[k], talking = bb && bb[2] === k ? smooth(bb[0], bb[0] + 0.1, t) * (1 - smooth(bb[1] - 0.12, bb[1], t)) : 0;
    let walkK = 0;
    cr.g.position.copy(creaturePos(k)); cr.g.rotation.y = s[4];
    if (k === 'knight') {   // walks up to the reporter, then stops
      const kk = smooth(14.9, 15.65, t); cr.g.position.z += lerp(-7.5, 0, kk); walkK = t > 14.9 && t < 15.65 ? 1 : 0;
    }
    if (k === 'yeti' && talking) cr.g.position.z += 0.8 * talking;   // leans in for EWW
    cr.update(t, talking, walkK);
  }
}

// ---- shots: the original's cuts, kept inside the 9:16 ----
function shots() {
  const S0 = [], add = (name, t0, f) => S0.push({ name, t0: () => t0, f, t1: () => 0 });
  const rp = () => W.rep.root.position.clone();
  const cp = (k) => creaturePos(k);
  // a two-shot: the reporter left, the creature right, both whole in the 9:16 (d: distance, h: camera height, sx: sideways)
  const two = (k, u, d = 16, h = 4.6, sx = -3, ly = 2.6) => { const r = rp(), c = W.cr[k].g.position.clone(), m = r.clone().lerp(c, 0.5); const ln = c.clone().sub(r).setY(0).normalize(), perp = v3(-ln.z, 0, ln.x); if (perp.z < 0) perp.negate();
    const dir = perp.multiplyScalar(0.8).addScaledVector(ln, -0.6).normalize();   /* 3/4, from behind the reporter's shoulder */ const pos = m.clone().addScaledVector(dir, d - 0.8 * u).add(v3(0, h, 0)).addScaledVector(v3(dir.z, 0, -dir.x), sx * 0.3); return { pos, look: m.clone().add(v3(0, ly, 0)), fov: 50 }; };
  const follow = (u, d = 14, h = 5.0, lx = 1.2, ly = 3.0) => { const r = rp(); return { pos: r.clone().add(v3(lx + 1.0, h, d)), look: r.clone().add(v3(lx, ly, -4)), fov: 52 }; };
  add('a1', 0, (u) => { const a = at('a', 0, 0, 0); return { pos: a.clone().add(v3(lerp(-2.6, -1.8, u), lerp(5.6, 4.6, u), lerp(21, 17, Math.min(1, u * 3)))), look: a.clone().add(v3(-1.4, 3.0, 0.5)), fov: 52 }; });
  add('a2', 2.12, (u) => two('chicken', u, 15, 4.4, -2, 2.2));
  add('a3', 3.3, (u) => follow(u, 13, 4.8, 1.5));
  add('a4', 4.12, (u) => two('goose', u, 16, 4.6, -2, 2.8));
  add('b1', 5.0, (u) => follow(u, 13, 4.8, 2.0));
  add('b2', 5.97, (u) => two('scorp', u, 17, 5.0, -2, 2.4));
  add('c1', 7.55, (u) => follow(u, 13, 4.8, 2.0));
  add('c2', 8.15, (u) => two('tiger', u, 17, 4.8, -2, 3.0));
  add('d1', 9.1, (u) => { const y = cp('yeti'); return { pos: y.clone().add(v3(1.2, lerp(5.0, 5.4, u), lerp(24, 22, u))), look: y.clone().add(v3(0.2, 5.2, 2)), fov: 55 }; });
  add('d2', 10.3, (u) => { const o = two('yeti', u, 22, 5.2, -2, 4.8); o.fov = 54; return o; });
  add('e1', 11.45, (u) => { const h = cp('hydra'); return { pos: h.clone().add(v3(1.0, 2.6, lerp(31, 29.5, u))), look: h.clone().add(v3(-0.6, 9.0, 3)), fov: 62 }; });
  add('e2', 12.15, (u) => { const h = cp('hydra'); return { pos: h.clone().add(v3(lerp(-9.5, -8.5, u), 2.0, lerp(22, 20.5, u))), look: h.clone().add(v3(0.5, 11.5, 4)), fov: 64 }; });
  add('f1', 13.15, (u) => follow(u, 15, 5.0, 0.8, 4.4));
  add('f2', 14.47, (u) => { const o = two('trex', u, 21, 6.0, -2, 5.6); o.fov = 54; return o; });
  add('g1', 15.0, (u) => follow(u, 15, 4.8, -0.2, 4.4));
  add('g2', 15.67, (u) => { const o = two('knight', u, 20, 5.4, -2, 4.6); o.fov = 52; return o; });
  add('h1', 16.35, (u) => follow(u, 14, 4.8, 0.6, 3.6));
  add('h2', 17.05, (u) => { const o = two('stiger', u, 17, 3.8, -2, 3.4); o.fov = 54; return o; });
  add('i1', 18.4, (u) => follow(u, 14, 4.8, 0.4, 4.6));
  add('i2', 20.0, (u) => { const s = cp('whale'); return { pos: s.clone().add(v3(lerp(-20, -19, u), 6.0, lerp(24, 23, u))), look: s.clone().add(v3(0, 5.5, 6)), fov: 52 }; });
  add('i3', 20.8, (u) => { const r = at('i', -0.6, 0, 21); return { pos: r.clone().add(v3(lerp(1.4, 1.1, u), 4.4, lerp(10.5, 9.6, u))), look: r.clone().add(v3(0, 3.4, 0)), fov: 52 }; });
  // the whip pan: a fast swing to the wide (no blur, no blend: single sharp frames)
  add('i4', 22.45, (u, t) => { const w = at('i', 0, 0, 0), k = smooth(22.45, 22.62, t); const end = { pos: w.clone().add(v3(12, 6.5, 41)), look: w.clone().add(v3(2.5, 8.0, 8)) };
    const st = { pos: at('i', -0.6, 0, 21).add(v3(1.1, 4.4, 9.6)), look: at('i', -0.6, 0, 21).add(v3(0, 3.4, 0)) };
    if (t >= 22.62) return { ...end, pos: end.pos.clone().add(v3(lerp(0, -1.5, smooth(22.62, 25.3, t)), 0, lerp(0, -2.5, smooth(22.62, 25.3, t)))), fov: 54 };
    return { pos: st.pos.clone().lerp(end.pos, k), look: st.look.clone().lerp(end.look, k), fov: lerp(52, 54, k) }; });
  S0.sort((a, b) => a.t0() - b.t0());
  S0.forEach((x, i) => { if (S0[i + 1]) { const v = S0[i + 1].t0(); x.t1 = () => v; } }); S0[S0.length - 1].t1 = () => ctx.dur + 1; return S0;
}
const penOf = (name) => ({ a: 'a', b: 'b', c: 'c', d: 'd', e: 'e', f: 'f', g: 'g', h: 'h', i: 'i' })[name[0]];

// ---- the frame ----
function renderAt(t) {
  let sh = shotAt(W.shots, t); const pen = penOf(sh.name);
  applyEnv(ctx, W.ENV[pen]);
  W.penLights.forEach((l, i) => { l.visible = l.userData.pen === pen; });
  poseCreatures(t);
  poseInt(t);   // first pass: where he stands (the shot follows him); the second, with this frame's camera (he may look at it)
  sh = shotAt(W.shots, t); ctx.camera.position.copy(sh.pos);
  poseInt(t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  ctx.camera.position.copy(sh.pos); ctx.camera.fov = sh.fov; ctx.camera.updateProjectionMatrix(); ctx.camera.lookAt(sh.look);
  // rims follow the camera (warm-pink and cool-blue, gentle)
  { const f = sh.look.clone().sub(sh.pos).setY(0).normalize(), r = v3(f.z, 0, -f.x);
    W.rims[0].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, -18).add(v3(0, 14, 0)); W.rims[0].target.position.copy(sh.look);
    W.rims[1].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, 18).add(v3(0, 12, 0)); W.rims[1].target.position.copy(sh.look); }
  // the chat bubble over whoever is speaking (Roblox's pop-in)
  const bb = bubAt(t);
  if (bb && pen) {
    const who = bb[2] === 'int' ? W.rep : null; let p;
    if (who) p = headP(who).add(v3(0, 2.0, 0)); else { const cr = W.cr[bb[2]]; cr.g.updateMatrixWorld(true); p = cr.head.getWorldPosition(v3()).add(v3(0, bb[2] === 'whale' ? 9.5 : bb[2] === 'hydra' ? 4.5 : 2.6, 0)); }
    const pop = 0.55 + 0.45 * smooth(bb[0], bb[0] + 0.12, t);
    W.bub.show(bb[3], p, ctx.camera, pop, sh.name === 'a1' ? 0.95 : 1.0);
  } else W.bub.show(null);
  // the like heart over the whale
  W.heart.visible = t >= 22.45; if (W.heart.visible) { const k = t >= HEART ? 1 + 0.35 * (1 - smooth(HEART, HEART + 0.22, t)) : 1; W.heart.position.copy(at('i', 0.5, 15.0, 0)); W.heart.set(t >= HEART, 8.5 * k); }
  // the ??? meme panel on the T-rex beat (the original's reaction-image inset)
  W.panel.style.opacity = t >= 14.47 && t < 15.0 ? '1' : '0';
  W.panel.style.transform = `scale(${(0.8 + 0.2 * smooth(14.47, 14.57, t)).toFixed(3)}) rotate(2deg)`;
  glow(t, pen);
  vfx(t, sh);
  frame(ctx, t, sh, { steady: true, shadowSpan: pen === 'i' ? 70 : 45, capT: t });
  return sh.name;
}
// flames on the hydra, the spirit tiger's pink aura, the yeti's frost, the knight's sparkle, dust motes in the warm light
function glow(t, pen) {
  const L = [], F = [];
  const add = (pos, size, color, alpha) => L.push({ pos, size, color, alpha });
  if (pen === 'e') { const hy = W.cr.hydra; hy.g.updateMatrixWorld(true);
    hy.heads.forEach((h, hi) => { for (let j = 0; j < 34; j++) { const ph = (t * 1.8 + R(j + hi * 40)) % 1, base = h.h.localToWorld(v3((R(j + 7 + hi * 40) - 0.5) * 1.8, 1.0 + ph * 3.2, -0.8 + R(j + 9 + hi * 40) * 2.2));
      F.push({ pos: base, size: (1.25 - ph) * 1.9, color: ph < 0.3 ? '#ffd04a' : ph < 0.65 ? '#ff7a18' : '#d83a0a', alpha: 0.9 * (1 - ph * 0.8) }); } }); }
  if (pen === 'h') { const st = W.cr.stiger, c0 = st.g.position.clone().add(v3(0, 3.2, 0)); const hot = t > 17.05 && t < 18.4 ? 1.5 : 1;
    for (let j = 0; j < 70; j++) { const ph = (t * 0.7 + R(j + 300)) % 1, a = R(j + 301) * PI * 2, r = 2.4 + R(j + 302) * 2.2; add(c0.clone().add(v3(Math.cos(a) * r, -2.6 + ph * 7.5, Math.sin(a) * r * 1.4)), (0.6 + R(j + 303) * 1.1) * (1 - ph * 0.5) * hot, R(j) > 0.5 ? '#ff5ab0' : '#ff9ad8', 0.55 * (1 - ph)); } }
  if (pen === 'd') { const y = W.cr.yeti.g.position; for (let j = 0; j < 24; j++) { const ph = (t * 0.35 + R(j + 500)) % 1; add(y.clone().add(v3((R(j + 501) - 0.5) * 7, 6 + ph * 5, (R(j + 502) - 0.5) * 4)), 0.35, '#9ff2ff', 0.5 * (1 - ph)); } }
  if (pen === 'g') { const kn = W.cr.knight; kn.g.updateMatrixWorld(true);
    for (const s of [0, 1]) { const p = kn.arms[s].localToWorld(v3(0, 0.3, 0)); add(p, 3.2, '#cfe4ff', 0.35); }
    if (t > 15.67 && t < 16.3) { const k = smooth(15.67, 15.8, t) * (1 - smooth(16.1, 16.3, t)); const p = kn.head.localToWorld(v3(-2.6, 2.6, 0)); add(p, 3.4 * k, '#ffffff', 0.95 * k); add(p, 1.2 * k, '#ffffff', 1); } }
  if (pen === 'f') for (let j = 0; j < 30; j++) { const p = at('f', (R(j + 700) - 0.5) * 120, 30 + R(j + 701) * 40, -60 - R(j + 702) * 20); add(p, 0.5 + R(j + 703) * 0.6, '#fff6d8', 0.6 + 0.4 * Math.sin(t * 3 + j)); }
  if (pen === 'g') for (let j = 0; j < 40; j++) { const p = at('g', (R(j + 800) - 0.5) * 140, 8 + R(j + 801) * 50, -40 - R(j + 802) * 40); add(p, 0.4 + R(j + 803) * 0.5, '#e8f0ff', 0.5 + 0.4 * Math.sin(t * 2 + j)); }
  if (pen && !['e', 'g'].includes(pen)) { const c = W.rep.root.position; for (let j = 0; j < 18; j++) { const ph = (t * 0.12 + R(j + 900)) % 1; add(c.clone().add(v3((R(j + 901) - 0.5) * 16, 1 + ph * 9, (R(j + 902) - 0.5) * 10)), 0.12, '#ffe2a8', 0.45 * Math.sin(ph * PI)); } }
  W.glow.set(L); W.fire.set(F);
}
function vfx(t, sh) {
  // speed / focus lines on the big reactions (the hydra's roar, the spirit tiger's, the whip)
  const f = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const focus = Math.max(f(12.15, 0.45, 0.55), f(17.05, 0.45, 0.5), f(14.47, 0.3, 0.35), f(10.3, 0.3, 0.3));
  W.afx.set(t, { focus, streak: 0, angle: 0, cx: 0.5, cy: 0.4, impact: 0 });
}

// ---- the sets ----
function buildPen(scene, key) {
  const pz = PEN[key], o = ax(pz.i), g = new THREE.Group(); g.position.copy(o); scene.add(g);
  const fl = N.stud(pz.floor[0], { check: 6, color2: pz.floor[1], size: 1, depth: 0.12 });
  N.box(220, 2, 220, fl, 0, -1, 0, g).castShadow = false;
  if (pz.wall) { const wm = N.stud(pz.wall[0], { check: 4, color2: pz.wall[1], size: 1, depth: 0.14 });
    N.box(120, 16, 2, wm, 0, 8, -26, g); N.box(2, 16, 60, wm, -40, 8, 4, g); N.box(2, 16, 60, wm, 40, 8, 4, g);
    N.box(120.4, 1.0, 2.6, N.stud(pz.wall[1], { size: 1 }), 0, 16.4, -26, g); }
  return g;
}
function buildSets(scene) {
  const G = {}; for (const k of Object.keys(PEN)) G[k] = buildPen(scene, k);
  // nests (the game's spawn rings) on most floors
  for (const [k, n] of [['a', 7], ['b', 6], ['c', 5], ['d', 4], ['e', 3], ['f', 5], ['g', 5], ['i', 5]]) for (let j = 0; j < n; j++) N.nest(G[k], -18 + R(j + k.charCodeAt(0)) * 36, -16 + R(j * 3 + k.charCodeAt(0)) * 26, 1.3 + R(j * 7) * 0.8, j * 11);
  // A: a hay bale and a fence; B: cactus and bones; C: a pond and block trees; F: logs, a rainbow; H: lanterns; I: a beach strip, clouds
  const hay = N.stud('#e2c25a', { size: 0.5 }); N.box(3, 2.2, 4, hay, -14, 1.1, -14, G.a); N.box(3, 2.2, 4, hay, -10.5, 1.1, -15, G.a); N.box(3, 2.2, 4, hay, -12.2, 3.3, -14.5, G.a);
  for (let j = 0; j < 9; j++) N.box(0.5, 3, 0.5, N.stud('#9a6a3a'), 22 + j * 2.5, 1.5, -12, G.a); N.box(22, 0.4, 0.3, N.stud('#b07a44'), 32, 2.4, -12, G.a); N.box(22, 0.4, 0.3, N.stud('#b07a44'), 32, 1.2, -12, G.a);
  const cac = N.stud('#3e9a3a', { size: 0.5 }); for (const [x, z] of [[12, -14], [-16, -10], [22, -4]]) { N.box(1.6, 6, 1.6, cac, x, 3, z, G.b); N.box(2.4, 1, 1, cac, x + 1.6, 3.2, z, G.b); N.box(1, 2.4, 1, cac, x + 2.4, 4.2, z, G.b); }
  const bone = N.stud('#efe4cc', { size: 0.35 }); for (let j = 0; j < 4; j++) N.box(3, 0.4, 0.4, bone, -6 + j * 4.5, 0.2, 7 + R(j + 40) * 4, G.b, 0, R(j) * 3, 0);
  const water = new THREE.MeshStandardMaterial({ color: '#2a8ef0', roughness: 0.08, metalness: 0.1, emissive: '#0a3a7a', emissiveIntensity: 0.25 });
  { const m = new THREE.Mesh(new THREE.BoxGeometry(22, 0.3, 9), water); m.position.set(-12, 0.05, -12); m.receiveShadow = true; G.c.add(m); N.box(23, 0.5, 0.8, N.stud('#8a8a90'), -12, 0.2, -7.4, G.c); }
  for (let j = 0; j < 4; j++) { const lp = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.08, 12), N.flat('#3aa84a')); lp.position.set(-18 + j * 4, 0.25, -12 + (j % 2) * 2); G.c.add(lp); }
  N.treeBlock(G.c, 14, -16, 12); N.treeBlock(G.c, 24, -8, 10, 0.9); N.treeBlock(G.c, -26, -2, 13); N.treeBlock(G.a, -30, -18, 11, 0.9); N.treeBlock(G.h, 26, -16, 12);
  const snow = N.stud('#ffffff', { size: 0.5 }); for (let j = 0; j < 5; j++) N.box(3 + R(j) * 3, 1 + R(j + 1) * 2, 3, snow, -20 + j * 9, 0.8, -18 + R(j + 2) * 5, G.d);
  const ice = N.flat('#bff3ff', { emissive: '#5fd8ff', emissiveIntensity: 0.5, transparent: true, opacity: 0.85 }); for (let j = 0; j < 4; j++) N.box(1.2, 3 + R(j + 9) * 3, 1.2, ice, 14 + j * 2.6, 2, -16, G.d, 0, R(j) * 2, 0.15);
  const rock = N.stud('#5a5c66', { size: 0.5 }); for (let j = 0; j < 4; j++) N.box(4, 3 + R(j + 3) * 3, 4, rock, -18 + j * 12, 2, -18, G.e, 0, R(j) * 2, 0);
  const lav = N.flat('#ff6a1c', { emissive: '#ff4a10', emissiveIntensity: 2.0 }); N.box(30, 0.12, 1.2, lav, 4, 0.03, -14, G.e); N.box(1.2, 0.12, 16, lav, -14, 0.03, -6, G.e);
  const log = N.stud('#8a5232', { size: 0.5 }); for (let j = 0; j < 6; j++) N.box(1.4, 1.4, 9, log, 14 + (j % 3) * 1.5, 0.7 + Math.floor(j / 3) * 1.4, -10, G.f); N.box(1.2, 1.2, 7, log, -12, 0.6, 8, G.f, 0, 0.8, 0);
  { const rb = ['#ff3b3b', '#ff9a2a', '#ffe23a', '#3fd84a', '#3a8cff', '#9a4cff']; rb.forEach((c, i) => { const m = new THREE.Mesh(new THREE.TorusGeometry(40 - i * 2, 1.0, 8, 48, PI), N.flat(c, { emissive: c, emissiveIntensity: 0.6 })); m.position.set(30, 0, -70); G.f.add(m); }); }
  for (let j = 0; j < 5; j++) { const lx = -30 + j * 15; N.box(1.0, 1.4, 1.0, N.flat('#ffcf7a', { emissive: '#ffb04a', emissiveIntensity: 2.2 }), lx, 11, -24.6, G.h); N.box(0.3, 1.6, 0.3, N.flat('#3a2a20'), lx, 12.4, -25, G.h); }
  { const sand = N.stud('#f0d89a', { size: 1, check: 6, color2: '#f4e2ae' }); N.box(200, 1.2, 30, sand, 0, -0.5, -45, G.i); }
  for (let j = 0; j < 8; j++) { const cl = N.flat('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.25 }); const cg = new THREE.Group(); cg.position.set(-90 + j * 26, 40 + R(j) * 14, -120 - R(j + 1) * 30); G.i.add(cg); for (let k = 0; k < 4; k++) N.box(8 + R(j + k) * 8, 3 + R(j * 2 + k) * 3, 6, cl, k * 6 - 9, R(k + j) * 2, 0, cg).castShadow = false; }
  // the easter eggs: the TOY FAN TV card and the two song covers, on the first and the T-rex pens' walls
  const card = N.canvasTex(512, 256, (x, w, h) => { x.fillStyle = '#e2483d'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = '900 92px ITTInter, Arial'; x.textAlign = 'center'; x.fillText('TOY FAN TV', w / 2, 150); x.font = '700 34px Arial'; x.fillText('NEW VIDEOS EVERY DAY', w / 2, 210); });
  const poster = (tex, p, x, y, z, w, h) => { N.box(w + 0.5, h + 0.5, 0.3, N.flat('#fbfbf6'), x, y, z, p); const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })); m.position.set(x, y, z + 0.17); p.add(m); };
  poster(card, G.a, 8, 9, -24.8, 9, 4.5);
  W.posters = [[G.a, -8, 9, -24.8], [G.f, -10, 9, -24.8]]; W.card = card;
  return G;
}

export async function setup() {
  ctx = await initStage('ep1003', { look: 'pro' });
  ctx.capFade = false;
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.1; camera.updateProjectionMatrix();
  // the original's word captions: a heavy white serif with a black outline, low-middle
  const ff = new FontFace('NPSerif', 'url(/web/fonts/PTSerif-Bold.ttf)'); await ff.load(); document.fonts.add(ff);
  Object.assign(ctx.cap.style, { fontFamily: 'NPSerif, serif', fontWeight: '700', fontSize: '92px', top: '1290px', webkitTextStroke: '15px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.5)', letterSpacing: '0px', color: '#ffffff' });
  await loadAlti(['neutral', 'happy', 'nervous', 'suspicious', 'smirk', 'flabbergasted', 'trolle', 'puzzled', 'blink']);
  // ---- light: the warm recipe (ep850 flag): amber key, warm bounce, gentle rims; vivid and clear (no haze, no bloom) ----
  const base = { ...DAY, sunDisc: 0, amb: 0.06, envI: 0.38, bounce: 0.3, bloom: 0, vig: 0, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0,
    sunDir: v3(qn('sx', 0.5), 0.66, qn('sz', 0.62)), sunI: qn('sun', 2.2), hemiI: qn('hem', 0.6), exposure: qn('ex', 1.15), saturation: qn('sat', 1.28), contrast: qn('con', 1.1), clarity: qn('cla', 0.4) };
  W.ENV = {};
  for (const [k, pz] of Object.entries(PEN)) {
    W.ENV[k] = { ...base, ...P({ top: pz.sky[0], horizon: pz.sky[1], haze: pz.sky[1], sunColor: '#ffcf96', hemiSky: pz.night ? '#7a6a9a' : '#c8d6ee', hemiGround: '#7a5a3c' }) };
    if (pz.night) Object.assign(W.ENV[k], { sunI: 1.7, hemiI: 0.42, exposure: 1.2, stars: 1 });
  }
  W.ENV.undefined = W.ENV.a;
  W.rims = [new THREE.DirectionalLight('#ff8a5c', 0.7), new THREE.DirectionalLight('#7fb6ff', 0.5)]; W.rims.forEach((l) => { scene.add(l); scene.add(l.target); });
  // warm practicals in the night pens (lamplight on the faces)
  W.penLights = [];
  for (const [k, p, c, i] of [['g', v3(-6, 9, 14), '#ffb870', 260], ['f', v3(-8, 10, 16), '#ffc080', 160], ['e', v3(8, 10, 18), '#ff9a50', 200], ['h', v3(-8, 9, 16), '#ffc890', 90]]) {
    const l = new THREE.PointLight(c, i, 60, 1.6); l.position.copy(at(k, p.x, p.y, p.z)); l.userData.pen = k; scene.add(l); W.penLights.push(l); }
  // ---- the pens and the creatures ----
  W.G = buildSets(scene);
  { const tl = new THREE.TextureLoader(); const ld = (u) => new Promise((res) => tl.load(u, (x) => { x.colorSpace = THREE.SRGBColorSpace; res(x); }, undefined, () => res(null)));
    const [ll, so] = await Promise.all([ld('/web/assets/eggs/llamacorn.jpg'), ld('/web/assets/eggs/roblox_song.jpg')]);
    [[ll, ...W.posters[0]], [so, ...W.posters[1]]].forEach(([tex, p, x, y, z]) => { if (!tex) return; N.box(5.5, 5.5, 0.3, N.flat('#fbfbf6'), x, y, z, p); const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 5), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 })); m.position.set(x, y, z + 0.17); p.add(m); });
    const c2 = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.5), new THREE.MeshStandardMaterial({ map: W.card, roughness: 0.55 })); N.box(9.5, 5, 0.3, N.flat('#fbfbf6'), 8, 9, -24.8, W.G.f); c2.position.set(8, 9, -24.63); W.G.f.add(c2); }
  W.cr = { chicken: N.chicken(), goose: N.goose(), scorp: N.scorpion(), tiger: N.tiger(), yeti: N.yeti(), hydra: N.hydra(), trex: N.trex(), knight: N.knight(), stiger: N.spiritTiger(), whale: N.whale() };
  for (const cr of Object.values(W.cr)) scene.add(cr.g);
  W.cr.whale.g.scale.setScalar(1.0); W.cr.hydra.g.scale.setScalar(1.35); W.cr.yeti.g.scale.setScalar(1.1);
  // ---- the reporter: yellow raincoat, yellow bucket hat, a black microphone ----
  U.skinGlow = 0.1;
  const cache = {};
  const c = makeCharacter({ caustic: false, scale: QS, skin: '#f3d7b0', shirt: '#f6d21c', sleeves: '#f6d21c', pants: '#f6d21c', shoes: '#f4f2ec', hood: false });
  c.neck.children.filter((m) => m.isMesh && m.geometry.type === 'PlaneGeometry').forEach((m) => { m.visible = false; m.userData.off = true; });
  c.neck.children.filter((m) => m.isMesh && m !== c.head && m.geometry.type !== 'PlaneGeometry').forEach((m) => { m.visible = false; });   // no hair under the hat
  c.lid = null;
  attachAlti(c, [c.head], { alti: true }, cache);
  // raincoat details: toggles and a collar
  const tg = N.flat('#3a2a1a'); for (let j = 0; j < 3; j++) N.box(0.14, 0.32, 0.06, tg, 0.0, 0.5 + j * 0.45, 0.53, c.torso); N.box(1.9, 0.28, 1.1, N.flat('#e8c214'), 0, 1.92, 0, c.torso);
  c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  bakeLimbs(c); jointify(c);
  scene.add(c.root); rs(c); c.root.updateMatrixWorld(true);
  c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
  W.rep = c;
  W.hat = N.bucketHat('#f6d21c'); W.hat.position.set(0, 1.08, 0); c.neck.add(W.hat);
  W.mic = N.mic(); scene.add(W.mic);
  // ---- overlays ----
  W.bub = N.bubble(scene);
  W.heart = N.likeSign(scene);
  W.glow = N.glowPool(scene, 260); W.fire = N.glowPool(scene, 140, false);
  W.afx = installActionFX(ctx);
  { const cv = document.createElement('canvas'); cv.width = 380; cv.height = 300; const x = cv.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 380, 300); x.fillStyle = '#f4cf3a'; x.fillRect(10, 10, 360, 280);
    const fc = altiCanvas('puzzled'); x.drawImage(fc, 40, 0, 300, 300);
    x.fillStyle = '#111'; x.font = '900 46px ITTInter, Arial'; x.fillText('???', 18, 70); x.fillText('???', 262, 72); x.fillText('???', 24, 250);
    Object.assign(cv.style, { position: 'absolute', left: '660px', top: '190px', width: '380px', height: '300px', boxShadow: '0 8px 20px rgba(0,0,0,0.35)', opacity: '0', transformOrigin: '50% 50%', pointerEvents: 'none' });
    document.getElementById('stage').insertBefore(cv, document.getElementById('flash')); W.panel = cv; }
  W.shots = shots();
  // checks: soles on the floor, the hat on the head
  for (const t of [1.0, 3.6, 5.4, 9.5, 19.0, 23.5]) { poseCreatures(t); poseInt(t); console.warn(`soles over the floor t=${t}: ${soleY(W.rep).toFixed(3)}`); }
  renderer.compile(scene, camera);
  window.__ep1003 = { W, THREE, ctx };
  console.warn('ep1003 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  return expose(ctx, (t) => renderAt(t), 23.5, {});
}
