// ep1016 "Sonic's 100 Billion Dollar Suit": a beat-for-beat parody remake of YouTube Short CSIzvE60cBQ (ClutchX, 23.6 s, 9:16) on its ORIGINAL
// Portuguese audio, unchanged (tools/ep1016/mkep.py; word captions in Portuguese as the Short has them). The Short is a split screen, and so is this:
//  TOP (1080x960): a palace terrace at golden hour. A blue hedgehog in a black suit lounges on a tufted throne beside his cash; a mud-caked pink
//    hedgehog: "Sonic, eu te amo!" | 2.44 "Eca, quem é você?" | 4.4 "Venha cá, Sonic!" she hugs him: mud on the suit | 5.94 "Você estragou o meu
//    terno de 100 bilhões de dólares!" | 9.12 he stands, SHOVES her (impact frame 9.9) "Sai de perto de mim, garota suja!" | 11.44 "Ai, isso doeu?"
//    | 13.16 she holds up a like button: "Por favor, curta-me e se inscreva!" -> a golden glow, she's clean, in ivory, with roses | 15.62 "Você é
//    linda! Quer namorar comigo?" he kneels | 18.08 "Você lembra de mim? Nem pensar!" (the troll face) | 20.4 "Você me chamou de suja!" |
//    22.08 "Me desculpa, Amy."
//  BOTTOM (1080x960): the same story as a mobile runner game: a girl runs a sky track (a water wash, a bully, a mud pit, spray pickups) to a
//    date on a round platform; run 1 she arrives muddy and the suit waves her off; run 2 she leaps the bully (he eats the mud), arrives clean,
//    the suit kneels with a rose, and she turns him down.
// Each half has its own camera; the two renders are stacked on a 2D canvas over the WebGL one. Debug: ?dbgcam=top|bot,x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/gugu1016.js';

const { S, hash } = K, PI = Math.PI;
const M = (x, y, z) => v3(x * S, y * S, z * S);
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1016', qn = (k, d) => +(Q.get(k) ?? d);
const BASE = { ...DAY, ...P({ top: '#3f8fe8', horizon: '#ffe0b8', haze: '#9fcbf0', sunColor: '#ffc184', hemiSky: '#ffe1bd', hemiGround: '#a86a3c' }),
  sunDir: v3(0.55, 0.55, 0.62), sunI: qn('sun', 2.3), hemiI: qn('hemi', 0.8), amb: 0.12, envI: 0.45, bounce: 0.35, exposure: qn('ex', 0.86),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.12), contrast: qn('con', 1.06), clarity: qn('cla', 0.22), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- the words (faster-whisper on the Short, assets/youtube/CSIzvE60cBQ/analysis/words.json in video-farm)
const WORDS = [['Sonic,', 0.55, 1.04], ['eu', 1.18, 1.28], ['te', 1.28, 1.56], ['amo!', 1.56, 2.02], ['Eca,', 2.44, 2.96], ['quem', 3.26, 3.44], ['é', 3.44, 3.58], ['você?', 3.58, 3.9],
  ['Venha', 4.4, 4.68], ['cá,', 4.68, 4.96], ['Sonic!', 5.12, 5.6], ['Você', 5.94, 6.26], ['estragou', 6.26, 6.78], ['o', 6.78, 6.86], ['meu', 6.86, 6.9], ['terno', 6.9, 7.36], ['de', 7.36, 7.46], ['100', 7.46, 7.7],
  ['bilhões', 7.7, 8.1], ['de', 8.1, 8.22], ['dólares!', 8.22, 8.72], ['Sai', 9.12, 9.28], ['de', 9.28, 9.42], ['perto', 9.42, 9.68], ['de', 9.68, 9.92], ['mim,', 9.92, 10.06], ['garota', 10.2, 10.52], ['suja!', 10.52, 10.98],
  ['Ai,', 11.44, 11.78], ['isso', 12.04, 12.26], ['doeu?', 12.26, 12.74], ['Por', 13.16, 13.4], ['favor,', 13.4, 13.74], ['curta', 14.12, 14.46], ['-me', 14.46, 14.6], ['e', 14.6, 14.68], ['se', 14.68, 14.72], ['inscreva!', 14.72, 15.32],
  ['Você', 15.62, 15.94], ['é', 15.94, 16.08], ['linda!', 16.08, 16.44], ['Quer', 16.92, 17.04], ['namorar', 17.04, 17.42], ['comigo?', 17.42, 17.7], ['Você', 18.08, 18.3], ['lembra', 18.3, 18.6], ['de', 18.6, 18.78], ['mim?', 18.78, 18.92],
  ['Nem', 19.22, 19.42], ['pensar!', 19.42, 19.96], ['Você', 20.4, 20.64], ['me', 20.64, 20.78], ['chamou', 20.78, 21.1], ['de', 21.1, 21.22], ['suja!', 21.22, 21.76], ['Me', 22.08, 22.28], ['desculpa,', 22.28, 22.88], ['Amy.', 23.0, 23.16]];
const HIM = [[2.4, 4.0], [5.9, 11.0], [15.6, 17.8], [22.0, 23.3]];
const isHim = (t) => HIM.some(([a, b]) => t >= a && t < b);
const HERW = WORDS.filter(([, a]) => !isHim(a)), HISW = WORDS.filter(([, a]) => isHim(a));
const TROLL = [19.15, 20.36];

// ---- helpers (the ep947 rig helpers for the avatars)
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
const pulse = (a, b, c, d, t) => ease(a, b, t) * (1 - ease(c, d, t));
const _m4 = new THREE.Matrix4();
function rs(c) { c.reset(); c.knee.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(c.K); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY; c.hips.position.z = 0; c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.neck.rotation.order = 'YXZ'; }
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
  joint.rotation.x = lerp(joint.rotation.x, (joint.sgn ?? -1) * phi, k);
}
const fwd = (yaw) => v3(Math.sin(yaw), 0, Math.cos(yaw)), rgt = (yaw) => v3(-Math.cos(yaw), 0, Math.sin(yaw));
const arm = (c, sd, T0, pole = v3(0, -1, 0), k = 1) => ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, T0, pole, k);
const R_ = (c) => c.rightSide, L_ = (c) => c.leftSide;
function place(c, x, y, z, yaw = 0) { c.root.visible = true; c.root.position.copy(W.OB).add(M(x, y, z)); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); }
const bp = (c, r, u, f) => { const y = c.root.rotation.y, k = c.K * S; return c.root.position.clone().addScaledVector(rgt(y), r * k).addScaledVector(fwd(y), f * k).add(v3(0, u * k, 0)); };
function run(c, t, sp = 15, amp = 0.95) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = (c.knee[0].sgn ?? 1) * Math.max(0, -Math.cos(t * sp)) * amp * 1.3; c.knee[1].rotation.x = (c.knee[1].sgn ?? 1) * Math.max(0, Math.cos(t * sp)) * amp * 1.3; c.arms[0].rotation.x = -p * amp * 0.9; c.arms[1].rotation.x = p * amp * 0.9; c.elbow[0].rotation.x = c.elbow[1].rotation.x = (c.elbow[0].sgn ?? -1) * 1.1 * amp; c.torso.rotation.x = 0.16 * amp; c.hips.position.y = c.hipY + Math.abs(Math.cos(t * sp)) * 0.08 * c.J.thigh; }
function walk(c, t, sp = 8, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = (c.knee[0].sgn ?? 1) * Math.max(0, -Math.cos(t * sp)) * amp; c.knee[1].rotation.x = (c.knee[1].sgn ?? 1) * Math.max(0, Math.cos(t * sp)) * amp; c.arms[0].rotation.x = -p * amp; c.arms[1].rotation.x = p * amp; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * (c.J.thigh + c.J.shin) * 0.8; }
function idle(c, t, ph = 0) { const s = Math.sin(t * 2.2 + ph) * 0.03; c.arms[0].rotation.z = 0.06 + s; c.arms[1].rotation.z = -0.06 - s; c.torso.rotation.x = 0.01 + 0.4 * s; }
function sitChair(c, t) { const hu = c.hipY / S; for (const i of [0, 1]) { const s = i === c.rightSide ? 1 : -1; c.legs[i].rotation.x = -1.45; c.knee[i].rotation.x = (c.knee[i].sgn ?? 1) * 1.45; void s; } c.root.position.y -= (c.J.thigh) * c.K * 0.98; void hu; idle(c, t); }
function talkFace(c, name, words, t, o = {}) { const vis = o.talk === false ? null : words.map(([w, a, b]) => visemeAt(w.replace(/[^\p{L}]/gu, ''), a, b, t)).find((v) => v); c.setFace(name, { blink: o.closed ? true : blinkAt(t, o.ph ?? 0.3), viseme: vis || undefined }); }
// mud on an avatar: pull the textures' tint to brown (re: which parts)
const MUDC = new THREE.Color('#4a2e14');
function avMud(c, k, re = /./) { c.root.traverse((o) => { if (!o.isMesh || !o.material || !o.material.color) return; const n = o.material.name || o.name || ''; if (!o.userData.c0) o.userData.c0 = o.material.color.clone(); if (!re.test(n)) return; o.material.color.copy(o.userData.c0).lerp(MUDC, k * 0.92); }); }
function repaint(c, re, fn) {
  c.root.traverse((o) => { if (!o.isMesh || !o.material?.map?.image) return; if (!re.test(o.material.name || '')) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = fn(a[i], a[i + 1], a[i + 2]); if (q) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } } g.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; tx.wrapS = o.material.map.wrapS; tx.wrapT = o.material.map.wrapT; tx.anisotropy = 8; o.material = o.material.clone(); o.material.map = tx; o.material.color?.set('#ffffff'); o.material.needsUpdate = true; });
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tint = (h, lo = 0.62, hi = 0.55) => { const c = hex(h); return (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, k = lo + hi * l; return c.map((x) => Math.min(255, x * k)); }; };

// ================================================================ TOP: the throne room
const THR = { x: -0.42, z: -0.88 }, DY = 0.2;
const AMY0 = { x: 0.74, z: -0.22 }, AMYF = { x: 1.02, z: 0.02 };
// hedgehog poses
const PZ = {
  sit: { thighL: [-1.2, 0.08, 0], thighR: [-1.2, -0.08, 0], kneeL: [1.15, 0, 0], kneeR: [1.15, 0, 0], armL: [-0.35, 0, 0.62], armR: [-0.35, 0, -0.62], elbowL: [-0.75, 0, 0], elbowR: [-0.75, 0, 0], torso: [-0.06, 0, 0] },
  sitLegCross: { thighL: [-1.25, 0.1, 0], thighR: [-1.55, -0.25, 0.25], kneeL: [1.2, 0, 0], kneeR: [1.05, 0, 0] },
  ew: { torso: [-0.2, 0.15, 0], neck: [-0.15, 0.25, 0.12], armR: [-1.7, 0, -0.5], elbowR: [-1.2, 0, 0], handR: [0.4, 0, 0] },
  shock: { armL: [-0.4, 0, 1.4], armR: [-0.4, 0, -1.4], elbowL: [-0.9, 0, 0], elbowR: [-0.9, 0, 0], torso: [-0.15, 0, 0], neck: [-0.15, 0, 0] },
  lookDown: { neck: [0.55, 0, 0], head: [0.15, 0, 0], armL: [-0.6, 0, 0.55], armR: [-0.6, 0, -0.55], elbowL: [-1.1, 0, 0], elbowR: [-1.1, 0, 0] },
  spread: { armL: [-0.7, 0, 1.25], armR: [-0.7, 0, -1.25], elbowL: [-0.5, 0, 0], elbowR: [-0.5, 0, 0], torso: [-0.05, 0, 0], neck: [-0.1, 0, 0] },
  stand: { armL: [0, 0, 0.18], armR: [0, 0, -0.18] },
  shove: { armL: [-1.45, 0, 0.12], armR: [-1.45, 0, -0.12], elbowL: [-0.1, 0, 0], elbowR: [-0.1, 0, 0], torso: [0.25, 0, 0], thighL: [-0.5, 0, 0], kneeL: [0.4, 0, 0], thighR: [0.35, 0, 0] },
  point: { armR: [-1.55, 0.2, -0.3], elbowR: [-0.1, 0, 0], armL: [0.1, 0, 0.6], elbowL: [-1.8, 0, 0], torso: [-0.05, 0, 0] },
  cross: { armL: [-1.25, 0, 0.25], armR: [-1.25, 0, -0.25], elbowL: [-1.75, 0.9, 0], elbowR: [-1.75, -0.9, 0], neck: [-0.15, 0, 0] },
  kneel: { thighL: [-1.45, 0.1, 0], kneeL: [1.5, 0, 0], footL: [0, 0, 0], thighR: [0.2, -0.05, 0], kneeR: [1.55, 0, 0], footR: [-1.0, 0, 0], torso: [0.12, 0, 0] },
  plead: { armL: [-1.2, 0.3, 0.1], armR: [-1.2, -0.3, -0.1], elbowL: [-0.9, 0.8, 0], elbowR: [-0.9, -0.8, 0], neck: [-0.3, 0, 0] },
  heart: { armL: [-1.0, 0.2, 0.2], armR: [-1.0, -0.2, -0.2], elbowL: [-1.4, 0.5, 0], elbowR: [-1.4, -0.5, 0], neck: [-0.12, 0, 0.12] },
  // Amy
  love: { armL: [-0.6, 0.4, 0.2], armR: [-0.6, -0.4, -0.2], elbowL: [-1.9, 0.6, 0], elbowR: [-1.9, -0.6, 0], neck: [-0.08, 0, -0.15], torso: [0.05, 0, 0] },
  reach: { armL: [-1.6, 0, 0.4], armR: [-1.6, 0, -0.4], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0], torso: [0.12, 0, 0] },
  hug: { armL: [-1.85, 0.6, 0.25], armR: [-1.85, -0.6, -0.25], elbowL: [-1.2, 0.9, 0], elbowR: [-1.2, -0.9, 0], torso: [0.55, 0, 0], neck: [-0.3, 0, 0], thighL: [0.3, 0, 0], thighR: [-0.45, 0, 0], kneeL: [0.35, 0, 0] },
  fallen: { thighL: [-1.45, 0.25, 0.1], thighR: [-1.35, -0.3, -0.1], kneeL: [0.25, 0, 0], kneeR: [0.6, 0, 0], torso: [-0.2, 0, 0], armL: [0.35, 0, 0.55], armR: [0.35, 0, -0.55], elbowL: [-0.3, 0, 0], elbowR: [-0.3, 0, 0] },
  rub: { armR: [-2.6, 0, -0.5], elbowR: [-1.6, 0, 0], neck: [0.12, 0, 0.1] },
  cryHands: { armL: [-2.0, 0.3, 0.2], armR: [-2.0, -0.3, -0.2], elbowL: [-2.0, 0.5, 0], elbowR: [-2.0, -0.5, 0], neck: [0.25, 0, 0] },
  holdLike: { armL: [-1.35, 0.4, 0.15], armR: [-1.35, -0.4, -0.15], elbowL: [-0.7, 0.4, 0], elbowR: [-0.7, -0.4, 0], neck: [-0.12, 0, 0] },
  roses: { armL: [-0.9, 0.5, 0.2], armR: [-0.9, -0.5, -0.2], elbowL: [-1.3, 0.6, 0], elbowR: [-1.3, -0.6, 0] },
  snub: { neck: [-0.3, 0.9, 0], torso: [-0.05, 0.3, 0] },
  hipsHands: { armL: [-0.3, 0, 0.8], armR: [0.3, 0, -0.5], elbowL: [-1.7, 0, 0], elbowR: [-0.5, 0, 0] },
};
function topCast(t) {
  const so = W.sonic, am = W.amy, sJ = so.root, aJ = am.root;
  const seat = DY + 0.4, sHip = 0.56;
  // ---- Sonic
  let sx = THR.x, sy = seat + 0.05 - sHip + 0.04, sz = THR.z + 0.12, syaw = 0.12;
  const up = ease(9.0, 9.45, t);   // stands up
  let L = [];
  if (t < 9.0) {
    L = [[PZ.sit, 1], [PZ.sitLegCross, 1 - ease(2.3, 2.6, t)], [PZ.ew, pulse(2.45, 2.7, 3.95, 4.3, t)], [PZ.shock, pulse(4.55, 4.75, 5.55, 5.8, t)],
      [PZ.lookDown, pulse(5.85, 6.05, 6.6, 6.85, t)], [PZ.spread, ease(6.7, 6.95, t)]];
    syaw = lerp(0.12, 0.45, ease(2.3, 2.6, t)) - 0.25 * pulse(2.45, 2.7, 3.9, 4.2, t);
  } else if (t < 15.4) {
    const st = ease(9.0, 9.45, t), step = ease(9.5, 9.85, t);
    sy = lerp(sy, DY, st); sz = lerp(sz, THR.z + 0.62, st) + 0.25 * step; sx = THR.x + 0.25 * st + 0.35 * step;
    syaw = lerp(0.45, 0.95, st);
    const shv = pulse(9.62, 9.86, 10.15, 10.5, t), back = ease(10.4, 10.9, t);
    L = [[PZ.sit, 1 - st], [PZ.stand, st], [PZ.spread, (1 - st) * 1], [PZ.shove, shv], [PZ.point, pulse(10.2, 10.4, 10.95, 11.25, t)], [PZ.cross, ease(11.1, 11.45, t)]];
    syaw = lerp(syaw, 0.25, back);
    sJ.position.y = 0;
  } else {
    // he turns to her (smitten), walks over, kneels
    const tw = ease(15.45, 15.8, t), wk = ease(16.25, 16.9, t), kn = ease(16.85, 17.25, t);
    sx = THR.x + 0.6 + 0.08 * wk; sz = THR.z + 0.87 + 0.05 * wk; sy = DY - 0.242 * kn;
    syaw = lerp(0.25, 0.9, tw);
    L = [[PZ.stand, 1], [PZ.cross, 1 - ease(15.4, 15.6, t)], [PZ.heart, ease(15.6, 15.85, t) * (1 - kn)], [PZ.kneel, kn], [PZ.plead, kn]];
    if (wk > 0 && wk < 1) { const p = Math.sin(t * 14); L.push([{ thighL: [p * 0.5, 0, 0], thighR: [-p * 0.5, 0, 0], kneeL: [Math.max(0, -p) * 0.6, 0, 0], kneeR: [Math.max(0, p) * 0.6, 0, 0] }, 1]); }
  }
  sJ.position.copy(M(sx, sy, sz)); sJ.rotation.set(0, syaw, 0);
  K.pose(so, ...L);
  // his face
  const sl = K.lipAt(HISW, t);
  let f = { lid: 0.12, brow: 0, browTilt: 0, mouth: sl, smirk: 0.5, gaze: [0.4, 0] };
  if (t < 2.4) f = { lid: 0.45, brow: -0.1, browTilt: 0.1, mouth: 0, smirk: 0.6, gaze: [0.6, 0] };
  else if (t < 4.3) f = { lid: 0.5, brow: 0.6, browTilt: -0.5, mouth: Math.max(sl, 0.15), smile: -1, smirk: -0.5, gaze: [0.7, 0] };
  else if (t < 5.85) f = { lid: 0, brow: 1, browTilt: -0.6, mouth: 0.55 + sl * 0.3, gaze: [0.5, 0.3] };
  else if (t < 6.75) f = { lid: 0.1, brow: 0.6, browTilt: -0.4, mouth: Math.max(sl, 0.2), gaze: [0, -1] };
  else if (t < 11.5) f = { lid: 0.25, brow: -0.4, browTilt: 1, mouth: Math.max(sl, 0.1), smile: -0.6, gaze: [0.6, -0.1] };
  else if (t < 15.4) f = { lid: 0.5, brow: -0.2, browTilt: 0.6, mouth: 0, smirk: -0.6, gaze: [-0.4, 0] };
  else if (t < 17.8) f = { lid: 0, brow: 1, browTilt: -0.3, mouth: Math.max(sl, 0.12), smile: 1, gaze: [0.6, 0.2] };
  else f = { lid: 0.15, brow: 0.7, browTilt: -0.9, mouth: sl, smile: -0.4, gaze: [0.5, 0.4] };
  if (blinkAt(t, 0.7)) f.lid = 1;
  K.setFace(so, f);
  so.setMud(ease(4.85, 5.5, t) * 0.75, so.mat.suit);

  // ---- Amy
  let ax = AMY0.x, az = AMY0.z, ayaw = -0.95, ay = DY, AL = [];
  const clean = t >= 15.28;
  if (t < 9.6) {
    const go = ease(4.45, 4.85, t), back = ease(5.75, 6.15, t);
    ax = lerp(AMY0.x, THR.x + 0.66, go * (1 - back)); az = lerp(AMY0.z, THR.z + 1.02, go * (1 - back));
    ayaw = lerp(-0.95, -2.0, go * (1 - back));
    AL = [[PZ.love, (1 - ease(2.0, 2.3, t)) + pulse(7.0, 7.3, 9.3, 9.6, t) * 0.0], [PZ.reach, pulse(4.3, 4.5, 4.6, 4.75, t)], [PZ.hug, pulse(4.55, 4.8, 5.7, 5.95, t)], [PZ.hipsHands, pulse(6.3, 6.6, 9.2, 9.5, t)]];
    if (t > 2.3 && t < 4.4) AL.push([PZ.hipsHands, pulse(2.6, 2.9, 4.0, 4.3, t) * 0.0]);
  } else if (t < 15.28) {
    const fly = ease(9.88, 10.25, t), land = smooth(10.1, 10.32, t);
    ax = lerp(AMY0.x, AMYF.x, fly); az = lerp(AMY0.z, AMYF.z, fly); ayaw = -1.35 + 0.35 * fly;
    ay = DY + 0.18 * Math.sin(PI * clamp((t - 9.88) / 0.32)) * (t < 10.2 ? 1 : 0) - 0.34 * land;
    AL = [[PZ.hipsHands, 1 - ease(9.5, 9.7, t)], [PZ.fallen, land], [PZ.rub, pulse(11.5, 11.7, 12.6, 12.85, t)], [PZ.cryHands, pulse(12.7, 12.9, 13.05, 13.2, t)], [PZ.holdLike, ease(13.15, 13.4, t)]];
    if (t > 9.86 && t < 10.15) AL.push([{ armL: [-0.4, 0, 1.6], armR: [-0.4, 0, -1.6], torso: [-0.45, 0, 0], neck: [-0.3, 0, 0] }, 1]);
    // the glow lifts her as it builds
    const rise = ease(14.7, 15.25, t); ay = lerp(ay, DY + 0.08, rise);
  } else {
    ax = AMYF.x - 0.05; az = AMYF.z + 0.12; ayaw = lerp(-1.6, -1.15, ease(15.4, 15.8, t));
    const snub = ease(19.1, 19.4, t) * (1 - ease(23.2, 23.5, t));
    AL = [[PZ.roses, 1], [PZ.snub, snub], [PZ.hipsHands, pulse(20.35, 20.6, 21.8, 22.05, t)]];
    if (t > 20.3 && t < 22) { const s = pulse(20.35, 20.6, 21.8, 22.05, t); AL.push([{ neck: [0.1, 0.2, 0.15], armR: [-1.2, -0.4, -0.15] }, s]); }
  }
  aJ.position.copy(M(ax, ay, az)); aJ.rotation.set(0, ayaw, 0);
  K.pose(am, ...AL);
  am.setMud(clean ? 0 : 1);
  W.amyDress(clean);
  const al = K.lipAt(HERW, t);
  let g = { lid: 0, brow: 0.5, browTilt: -0.3, mouth: al, smile: 0.8, gaze: [-0.4, 0.1] };
  if (t < 2.3) g = { lid: 0.25, brow: 0.6, browTilt: -0.5, mouth: al, smile: 1, gaze: [-0.6, 0.1] };
  else if (t < 4.3) g = { lid: 0, brow: 0.9, browTilt: -0.8, mouth: 0.15, smile: -0.4, gaze: [-0.6, 0.1] };
  else if (t < 6.2) g = { lid: 0.55, brow: 0.3, browTilt: -0.2, mouth: Math.max(al, 0.1), smile: 1, gaze: [-0.3, 0] };
  else if (t < 9.8) g = { lid: 0.05, brow: 0.8, browTilt: -0.8, mouth: 0.08, smile: -0.6, gaze: [-0.6, 0.1] };
  else if (t < 10.4) g = { lid: 0, brow: 1, browTilt: -0.6, mouth: 0.8, gaze: [0, 0.3] };
  else if (t < 15.28) g = { lid: 0.35, brow: 0.5, browTilt: -1, mouth: Math.max(al, 0.05), smile: -1, gaze: [0, 0.2] };
  else if (t < 18.0) g = { lid: 0.3, brow: 0.2, browTilt: 0.2, mouth: 0, smirk: 0.6, gaze: [-0.6, 0] };
  else g = { lid: 0.3, brow: -0.2, browTilt: 0.6, mouth: al, smirk: 0.5, gaze: [-0.7, 0] };
  if (blinkAt(t, 0.2)) g.lid = 1;
  g.hide = t >= TROLL[0] && t < TROLL[1];
  K.setFace(am, g);
  // tears while she sits
  { const tr = W.tears; tr.visible = t > 11.4 && t < 13.2; if (tr.visible) { am.root.updateMatrixWorld(true); const hp = am.J.head.getWorldPosition(v3()); const q = new THREE.Quaternion(), m4 = new THREE.Matrix4(); for (let i = 0; i < tr.count; i++) { const s = i % 2 ? 1 : -1, ph = ((t * 1.6 + hash(i)) % 1); const yw = ayaw; const off = v3(s * 0.11, 0.0 - 0.35 * ph * ph, 0.2 + 0.08 * ph).applyAxisAngle(v3(0, 1, 0), yw).multiplyScalar(S); m4.compose(hp.clone().add(off), q, v3(0.018, 0.026, 0.018).multiplyScalar(S)); tr.setMatrixAt(i, m4); } tr.instanceMatrix.needsUpdate = true; } }
  // the like button in her hands, then the glow
  { const lb = W.like; const hold = t > 13.15 && t < 15.3; lb.visible = hold; if (hold) { am.root.updateMatrixWorld(true); const a = am.J.handL.getWorldPosition(v3()), b = am.J.handR.getWorldPosition(v3()); lb.position.copy(a).add(b).multiplyScalar(0.5).add(v3(0, 0.1 * S, 0)); lb.rotation.set(0, ayaw + 0.9, 0); const pop = easeOut(clamp((t - 13.15) / 0.2)); lb.scale.setScalar(0.4 + 0.6 * pop + 0.06 * Math.sin(t * 9)); } }
  { const bq = W.bouquet; bq.visible = clean; if (clean) { am.root.updateMatrixWorld(true); const a = am.J.handL.getWorldPosition(v3()), b = am.J.handR.getWorldPosition(v3()); bq.position.copy(a).add(b).multiplyScalar(0.5).add(v3(0, -0.02 * S, 0)); bq.rotation.set(0.35, ayaw, 0, 'YXZ'); } }
  // the transformation glow: a golden halo that swells, a white-out at the swap, sparkles that drift off
  { const k = smooth(14.55, 15.22, t) * (1 - smooth(15.3, 15.9, t)), flash = Math.exp(-Math.pow((t - 15.27) / 0.09, 2));
    const c = M(ax, ay + 0.6, az); W.glow.position.copy(c); W.glow.scale.setScalar((0.9 + 1.6 * k + 2.2 * flash) * S); W.glow.material.opacity = 0.75 * k + 0.95 * flash; W.glow.visible = k + flash > 0.01;
    W.glowL.position.copy(c).add(v3(0, 0, 0.6 * S)); W.glowL.intensity = 40 * k + 90 * flash;
    const sp = W.spark, q = new THREE.Quaternion(), m4 = new THREE.Matrix4(); const on = t > 14.5 && t < 16.6; sp.visible = on;
    if (on) { for (let i = 0; i < sp.count; i++) { const a = hash(i) * PI * 2, h0 = hash(i * 3), ph = (t - 14.5) * (0.6 + 0.6 * hash(i * 5)); const r = 0.25 + 0.5 * ph, y = h0 * 1.4 + 0.3 * ph; const tw = 0.5 + 0.5 * Math.sin(t * 20 + i); const s = (0.012 + 0.02 * hash(i * 7)) * tw * clamp(1.6 - ph * 0.6); m4.compose(M(ax + Math.cos(a + ph) * r, ay + y, az + Math.sin(a + ph) * r), q, v3(s, s, s).multiplyScalar(S)); sp.setMatrixAt(i, m4); } sp.instanceMatrix.needsUpdate = true; } }
  // mud flecks dropping off her while she's muddy; a splat burst at the hug and the fall
  W.drip.burst(t, Math.floor(t / 0.7) * 0.7, { x: ax, y: ay + 0.7, z: az }, { up: 0.3, spread: 0.25, size: 0.03, life: 0.7 });
  if (clean) W.drip.clear();
  if (t > 4.6 && t < 5.6) W.splat.burst(t, 4.7, { x: THR.x + 0.3, y: DY + 1.0, z: THR.z + 0.4 }, { up: 1.5, spread: 1.2, size: 0.04, life: 0.8 });
  else if (t > 10.1 && t < 11.0) W.splat.burst(t, 10.25, { x: AMYF.x, y: DY + 0.1, z: AMYF.z }, { up: 1.8, spread: 1.4, size: 0.04, life: 0.8 });
  else W.splat.clear();
  // the dog watches
  { const d = W.dog; d.userData.head.rotation.y = 0.6 * Math.sin(t * 0.8) * 0.3 + (t > 9.6 && t < 11 ? 0.6 : 0.2); d.userData.head.rotation.z = 0.25 * pulse(10.0, 10.2, 11.0, 11.4, t); }
}

// ================================================================ BOTTOM: the runner game
// the girl's path: [t, z, x]; y follows the track (in the water she wades)
const RUN1 = [[0.0, 0.6, 0.15], [1.25, 6.1, 0.1], [1.92, 9.25, 0.25]];
const RUN2 = [[11.45, 0.6, 0.0], [12.6, 6.1, 0.0], [13.25, 9.0, 0.1]];
function pathAt(K0, t) { let i = 0; while (i < K0.length - 2 && t >= K0[i + 1][0]) i++; const a = K0[i], b = K0[i + 1], k = clamp((t - a[0]) / (b[0] - a[0])); return { z: lerp(a[1], b[1], k), x: lerp(a[2], b[2], k) }; }
const groundY = (z) => (z > K.TRACK.water[0] && z < K.TRACK.water[1] ? -0.34 * smooth(0.0, 0.5, z) * (1 - smooth(5.4, 6.0, z)) : K.trackY(z));
const SPOT = { x: 1.5, z: K.TRACK.plat.z - 0.1 };   // where she stands at the table
let girlState = {};
function botCast(t) {
  const G = W.girl, T = W.bully, B = W.boss;
  rs(G); rs(T); rs(B);
  const run2 = t >= 11.45;
  let gx = 0, gz = 0, gy = 0, gyaw = 0, mud = 0, legMud = 0, gface = 'happy', gwords = HERW;
  // ---------------- the girl
  if (!run2) {
    if (t < 1.92) { const p = pathAt(RUN1, t); gx = p.x; gz = p.z; gy = groundY(gz); run(G, t, 15, 0.95); mud = 1 - smooth(0.25, 1.15, t); gface = 'focused'; }
    else if (t < 3.15) {   // tripped by the bully: a dive into the mud pit, face down
      const k = clamp((t - 1.92) / 0.5), e = easeOut(k); gz = lerp(9.25, 11.9, e); gx = lerp(0.25, 0.8, e); gy = 0.5 * Math.sin(PI * k) - 0.12 * smooth(0.6, 1, k);
      G.root.rotation.x = lerp(0, 1.45, easeOut(clamp((t - 1.92) / 0.35))); G.arms.forEach((a, i) => { a.rotation.x = -2.6; a.rotation.z = (i ? -1 : 1) * 0.3; }); G.legs.forEach((l, i) => { l.rotation.x = 0.3 + 0.2 * i; });
      mud = smooth(2.3, 2.55, t); legMud = mud; gface = t < 2.4 ? 'shocked' : 'pain';
      if (t > 2.75) { const u = ease(2.75, 3.15, t); G.root.rotation.x = lerp(1.45, 0.25, u); gy = lerp(gy, 0.0, u); G.arms.forEach((a) => { a.rotation.x = lerp(-2.6, -0.5, u); }); }
    } else if (t < 6.35) {   // up and running again, muddy, through the sprays and up the ramp
      const k = ease(3.15, 6.35, t); gz = lerp(11.9, 23.9, (t - 3.15) / 3.2); gx = lerp(0.8, 0.9, k) + 0.25 * Math.sin((t - 3.15) * 2.2); gy = K.trackY(gz) - (gz < 14 ? 0.12 * (1 - smooth(13.2, 14, gz)) : 0);
      run(G, t, 14, 0.9); mud = 0.85; legMud = 1; gface = 'sad';
    } else if (t < 7.75) {   // onto the platform, slowing to her spot
      const k = ease(6.35, 7.75, t); gz = lerp(23.9, SPOT.z, k); gx = lerp(0.9, SPOT.x, k); gy = K.TRACK.rampH; gyaw = lerp(0, -1.2, ease(7.2, 7.75, t)); walk(G, t, 10, 0.55 * (1 - k) + 0.05); mud = 0.85; legMud = 1; gface = 'happy';
    } else {   // at the table: hopeful, then dismissed
      gz = SPOT.z; gx = SPOT.x; gy = K.TRACK.rampH; gyaw = -1.25; idle(G, t); mud = 0.85; legMud = 1; gface = t < 9.4 ? 'cute' : 'sad';
      const w = pulse(7.9, 8.1, 9.0, 9.2, t); arm(G, R_(G), bp(G, 0.32 + 0.06 * Math.sin(t * 14), 1.05, 0.12), v3(1, -0.6, 0), w);
      if (t > 10.4) { G.neck.rotation.x = 0.25 * ease(10.4, 10.7, t); }
    }
  } else {
    if (t < 13.25) { const p = pathAt(RUN2, t); gx = p.x; gz = p.z; gy = groundY(gz); run(G, t, 15, 0.95); gface = 'focused'; }
    else if (t < 14.05) {   // the leap over the bully, the block and the pit
      const k = clamp((t - 13.25) / 0.8); gz = lerp(9.0, 14.7, k); gx = lerp(0.1, 0.4, k); gy = 1.5 * Math.sin(PI * k);
      G.legs[0].rotation.x = -1.3; G.legs[1].rotation.x = 0.6; G.knee[0].rotation.x = (G.knee[0].sgn ?? 1) * 0.4; G.knee[1].rotation.x = (G.knee[1].sgn ?? 1) * 1.2; G.arms[0].rotation.x = -2.6; G.arms[1].rotation.x = 0.8; G.torso.rotation.x = 0.25; gface = 'happy';
    } else if (t < 15.6) { gz = lerp(14.7, 20.0, (t - 14.05) / 1.55); gx = 0.4 + 0.3 * Math.sin((t - 14.05) * 2); gy = K.trackY(gz); run(G, t, 15, 0.95); gface = 'happy'; }
    else if (t < 16.5) { const k = (t - 15.6) / 0.9; gz = lerp(20.0, 23.9, k); gx = lerp(0.5, 0.9, k); gy = K.trackY(gz); run(G, t, 14, 0.85); gface = 'happy'; }
    else if (t < 17.7) { const k = ease(16.5, 17.7, t); gz = lerp(23.9, SPOT.z, k); gx = lerp(0.9, SPOT.x, k); gy = K.TRACK.rampH; gyaw = lerp(0, -1.2, ease(17.2, 17.7, t)); walk(G, t, 10, 0.55 * (1 - k) + 0.05); gface = 'smug'; }
    else {   // the kneeling suit; "No way!" with a fist up; she turns her back
      gz = SPOT.z; gx = SPOT.x; gy = K.TRACK.rampH; idle(G, t);
      const turn = ease(21.8, 22.25, t); gyaw = lerp(-1.25, 1.2, turn);
      arm(G, R_(G), bp(G, 0.28, 1.55, 0.05), v3(1, 0, 0), pulse(19.25, 19.4, 20.2, 20.4, t));
      arm(G, L_(G), bp(G, -0.22, 0.55, 0.12), v3(-1, -0.3, 0), pulse(20.4, 20.6, 21.7, 21.9, t));
      if (t > 20.4 && t < 21.8) arm(G, R_(G), bp(G, 0.22, 0.55, 0.12), v3(1, -0.3, 0), pulse(20.4, 20.6, 21.7, 21.9, t));
      G.neck.rotation.x = -0.15; gface = t < 19.15 ? 'smug' : t < 20.36 ? 'trolle' : t < 21.8 ? 'angry' : 'smug';
    }
  }
  place(G, gx, gy, gz, gyaw);
  avMud(G, mud); if (legMud > mud) avMud(G, legMud, /Leg|Foot/);
  talkFace(G, gface, gwords, t, { talk: gface !== 'trolle' });
  girlState = { x: gx, y: gy, z: gz };

  // ---------------- the bully (a guy in a blue tracksuit)
  let bx = 0.0, bz = 9.6, byaw = PI, bmud = 0;
  if (!run2) {
    if (t < 1.92) { bz = 10.2 - 0.7 * ease(1.0, 1.85, t); place(T, bx, 0, bz, byaw); walk(T, t, 10, 0.4 * ease(1.0, 1.2, t)); }
    else if (t < 3.6) {   // knocked back over the block, legs up behind it
      const k = clamp((t - 1.92) / 0.55), e = easeOut(k); bz = lerp(9.5, 12.0, e); bx = lerp(0, -0.45, e); const y = 0.9 * Math.sin(PI * k) - 0.12 * smooth(0.6, 1, k);
      place(T, bx, y, bz, byaw); T.root.rotation.x = lerp(0, -1.7, easeOut(k)); T.legs.forEach((l, i) => { l.rotation.x = -1.6 + 0.3 * Math.sin(t * 18 + i * 2); }); T.arms.forEach((a, i) => { a.rotation.x = -2.8; a.rotation.z = (i ? -1 : 1) * 0.6 + 0.2 * Math.sin(t * 12 + i); });
      bmud = smooth(2.3, 2.5, t);
    } else { place(T, -0.45, -0.12, 12.0, byaw); T.root.rotation.x = -1.7; T.legs.forEach((l, i) => { l.rotation.x = -1.4 + 0.25 * Math.sin(t * 10 + i * 2); }); T.arms.forEach((a, i) => { a.rotation.x = -2.6; a.rotation.z = (i ? -1 : 1) * 0.5; }); bmud = 1; }
  } else {
    if (t < 13.25) { bz = 9.8; place(T, 0.1, 0, bz, byaw); idle(T, t); T.arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * 0.35 * ease(12.6, 12.9, t); }); }
    else if (t < 13.8) {   // he dives for her and misses
      const k = clamp((t - 13.25) / 0.55); bz = lerp(9.8, 11.7, k); const y = 0.55 * Math.sin(PI * k); place(T, 0.3, y - 0.12 * k, bz, 0.1);
      T.root.rotation.x = lerp(0, 1.5, easeOut(k)); T.arms.forEach((a) => { a.rotation.x = -2.9; }); T.legs.forEach((l) => { l.rotation.x = 0.3; }); bmud = smooth(13.6, 13.8, t);
    } else { place(T, 0.3, -0.14, 11.7, 0.1); T.root.rotation.x = 1.5; T.arms.forEach((a, i) => { a.rotation.x = -2.7 + 0.3 * Math.sin(t * 9 + i); }); T.legs.forEach((l, i) => { l.rotation.x = 0.4 + 0.5 * Math.sin(t * 12 + i * 3); }); bmud = 1; }
  }
  avMud(T, bmud);
  T.setFace(bmud > 0.5 ? 'pain' : t < 1.92 || (run2 && t < 13.3) ? 'smug' : 'shocked', { blink: blinkAt(t, 0.5) });

  // ---------------- the suit at the table (sits on the -x chair, facing +x)
  const chairX = 0.4 - 0.85, chairZ = K.TRACK.plat.z + 0.6, by = K.TRACK.rampH;
  if (t < 9.95 || (run2 && t < 15.7)) {
    place(B, chairX + 0.02, by, chairZ, PI / 2); sitChair(B, t);
    if (!run2 && t > 6.0) { B.neck.rotation.y = 0.0; B.neck.rotation.x = -0.05; arm(B, L_(B), bp(B, -0.45, 0.95, 0.35), v3(-1, -0.6, 0), pulse(7.0, 7.2, 8.6, 8.8, t)); }
  } else if (!run2) {   // stands, steps back, hand up: "Sai de perto de mim, garota suja!"
    const st = ease(9.95, 10.3, t); place(B, chairX + 0.02 - 0.25 * st, by, chairZ - 0.45 * st, PI / 2 - 0.3 * st); if (st < 1) { B.legs.forEach((l) => { l.rotation.x = -1.45 * (1 - st); }); B.knee.forEach((k) => { k.rotation.x = (k.sgn ?? 1) * 1.45 * (1 - st); }); B.root.position.y -= B.J.thigh * B.K * 0.98 * (1 - st); }
    arm(B, R_(B), bp(B, 0.18, 1.2, 0.55), v3(1, -0.5, 0), ease(10.15, 10.35, t)); B.neck.rotation.y = -0.5 * ease(10.2, 10.5, t); B.torso.rotation.x = -0.12 * st;
  } else {   // run 2: he stands, rounds the table, kneels with a rose
    const st = ease(15.7, 16.05, t), wk = ease(16.1, 17.1, t), kn = ease(17.1, 17.45, t);
    const x = lerp(chairX + 0.02, SPOT.x - 0.68, wk), z = lerp(chairZ, SPOT.z - 0.2, wk) - 0.6 * Math.sin(PI * wk);
    place(B, x, by, z, PI / 2);
    if (st < 1) { B.legs.forEach((l) => { l.rotation.x = -1.45 * (1 - st); }); B.knee.forEach((k) => { k.rotation.x = (k.sgn ?? 1) * 1.45 * (1 - st); }); B.root.position.y -= B.J.thigh * B.K * 0.98 * (1 - st); }
    else if (wk > 0 && wk < 1) walk(B, t, 10, 0.5);
    if (kn > 0) {   // down on one knee
      const L0 = B.legs[0], L1 = B.legs[1]; L0.rotation.x = -1.5 * kn; B.knee[0].rotation.x = (B.knee[0].sgn ?? 1) * 1.5 * kn; L1.rotation.x = 0.1 * kn; B.knee[1].rotation.x = (B.knee[1].sgn ?? 1) * 1.6 * kn;
      B.root.position.y -= B.J.shin * B.K * 0.95 * kn;
    }
    arm(B, R_(B), bp(B, 0.15, 0.95 + 0.25 * kn, 0.5), v3(1, -0.5, 0), ease(16.9, 17.3, t));
    B.neck.rotation.x = -0.2 * kn;
  }
  { const rr = W.rose; rr.visible = run2 && t > 16.9; if (rr.visible) { B.root.updateMatrixWorld(true); const h = B.hand ? B.hand[R_(B)] : null; const hp = h ? h.getWorldPosition(v3()) : bp(B, 0.15, 1.2, 0.5); rr.position.copy(hp).add(v3(0, 0.12 * S, 0)); rr.rotation.set(0, 0, 0.4); } }
  const bwords = HISW, bface = !run2 ? (t < 9.9 ? (t > 5.9 ? 'skeptic' : 'neutral') : 'angry') : (t < 15.6 ? 'bored' : t < 18 ? 'flirty' : t < 22 ? 'nervous' : 'sad');
  talkFace(B, bface, bwords, t, { ph: 0.8 });

  // ---------------- the track's moving bits
  W.T.userData.wt.offset.y = -t * 0.35;
  // sprays: knocked flying when she passes
  W.T.userData.sprays.forEach((s, i) => { const z0 = s.userData.z0 ?? (s.userData.z0 = s.position.z), x0 = s.userData.x0 ?? (s.userData.x0 = s.position.x); const tp = (run2 ? 14.05 : 3.15) + (z0 - (run2 ? 14.7 : 11.9)) / (run2 ? 3.4 : 3.75); const dt = t - tp; if (dt > 0 && dt < 1.2) { const sd = x0 > girlState.x ? 1 : -1; s.position.set(x0 + sd * 2.2 * dt, Math.max(0, 3 * dt - 4.9 * dt * dt), z0 + 1.2 * dt); s.rotation.set(dt * 9, 0, sd * dt * 7); s.visible = true; } else { s.position.set(x0, 0, z0); s.rotation.set(0, 0, 0); s.visible = !(dt >= 1.2 && dt < 99); } });
  // splashes: water at her feet, mud at the falls
  const inWater = girlState.z > 0.3 && girlState.z < 6 && (t < 1.3 || (t > 11.45 && t < 12.65));
  if (inWater) W.wsplash.burst(t, Math.floor(t / 0.12) * 0.12, { x: girlState.x, y: -0.05, z: girlState.z }, { up: 2.2, spread: 1.2, size: 0.04, life: 0.35 }); else W.wsplash.clear();
  const mb = !run2 ? (t > 2.25 && t < 3.4 ? 2.3 : null) : (t > 13.6 && t < 14.8 ? 13.68 : null);
  if (mb) W.msplash.burst(t, mb, { x: !run2 ? 0.6 : 0.3, y: 0.0, z: !run2 ? 11.8 : 11.9 }, { up: 3.5, spread: 1.8, size: 0.07, life: 1.1 }); else W.msplash.clear();
}

// ================================================================ cameras
function topCam(t) {
  let pos, look, fov, name;
  if (t < 9.0) { name = 'wide'; const k = ease(0, 9, t); pos = [0.18 + 0.05 * k, 1.25, 5.1 - 0.45 * k]; look = [0.12, 0.98, -0.55]; fov = 27; }
  else if (t < 11.42) { name = 'shove'; const k = ease(9.0, 9.9, t), w = ease(9.86, 10.15, t); pos = [lerp(0.4, 0.8, k), 1.1, lerp(4.2, 3.9, k)]; look = [lerp(0.0, 0.5, k) + 0.2 * w, 0.88, -0.35]; fov = lerp(27, 30, w); }
  else if (t < 15.28) { name = 'amy'; const k = ease(11.42, 15.2, t); pos = [lerp(0.8, 0.95, k), lerp(1.05, 0.95, k), lerp(4.0, 3.5, k)]; look = [lerp(0.4, 0.75, k), lerp(0.85, 0.75, k), -0.3]; fov = 27; }
  else { name = 'wide2'; const k = ease(15.28, 23.6, t); pos = [0.45 - 0.1 * k, 1.15, 4.3 - 0.35 * k]; look = [0.45, 0.85, -0.25]; fov = 26; }
  return { name, pos, look, fov };
}
function botCam(t) {
  const g = girlState; let pos, look, fov = 46, name;
  const run2 = t >= 11.45;
  const onPlat = (!run2 && t > 7.05) || (run2 && t > 17.05);
  if (!onPlat) {
    name = run2 ? 'run2' : 'run1';
    const zc = Math.min(g.z, 23.5), yc = K.trackY(Math.max(0, zc));
    pos = [0.35 + 0.25 * (g.x - 0.4), yc + 3.0, zc - 4.6]; look = [0.2 + 0.4 * (g.x - 0.4), yc + 0.2, zc + 3.4];
    if (!run2 && t > 1.85 && t < 3.3) { look[2] = lerp(look[2], 11.5 + 2.5, 0.4); }
    if (run2 && t > 13.2 && t < 14.1) { pos[1] += 0.4 * Math.sin(PI * (t - 13.2) / 0.9); }
  } else {
    name = 'date'; const k = run2 ? ease(17.05, 23.6, t) : ease(7.05, 11.45, t);
    pos = [lerp(0.9, 0.7, k), K.TRACK.rampH + 1.75, K.TRACK.plat.z - 3.9 + 0.3 * k]; look = [0.5, K.TRACK.rampH + 0.8, K.TRACK.plat.z + 0.5]; fov = 44;
  }
  return { name, pos, look, fov };
}

// ================================================================ the frame: two renders stacked
function renderAt(t) {
  applyEnv(ctx, BASE);
  const { renderer, camera } = ctx, gl = renderer.domElement, ov = W.ov, g = W.og, Wp = gl.width, Hp = gl.height;
  camera.aspect = 1080 / 960;
  const dbg = (Q.get('dbgcam') || '').split(',');
  const half = (which) => {
    const top = which === 'top';
    W.TOPG.visible = top; W.BOTG.visible = !top;
    const c = top ? topCam(t) : botCam(t); let pos = c.pos.slice(), look = c.look.slice(), fov = c.fov;
    if (dbg[0] === which) { const o = dbg.slice(1).map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); fov = o[6] || fov; }
    const O = top ? v3(0, 0, 0) : W.OB;
    camera.setViewOffset(1080, 960, 0, top ? 0 : -960, 1080, 1920);
    const sh = { name: c.name, pos: M(...pos).add(O), look: M(...look).add(O), fov };
    { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 3 * S; W.rim.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, -dd * 0.9).add(v3(0, dd * 0.9, 0)); W.rim.target.position.copy(sh.look); W.rim.target.updateMatrixWorld(); }
    ctx.scene.updateMatrixWorld(true);
    frame(ctx, t, sh, { steady: !top && c.name !== 'date', shadowSpan: top ? 14 : 26, captionsOff: ctx.dur - 0.05, shake: top && t > 9.88 && t < 10.05 ? 0.5 : !top && ((t > 2.28 && t < 2.42) || (t > 13.66 && t < 13.8)) ? 0.5 : 0 });
    // impact frames: two-tone, one frame each on the shove and the bully's mud-dive
    const imp = top ? (t >= 9.9 && t < 9.933) : ((t >= 2.3 && t < 2.335) || (t >= 13.68 && t < 13.715));
    g.save(); g.filter = imp ? 'grayscale(1) contrast(5) brightness(1.15)' : 'none';
    if (top) g.drawImage(gl, 0, 0, Wp, Hp / 2, 0, 0, Wp, Hp / 2); else g.drawImage(gl, 0, Hp / 2, Wp, Hp / 2, 0, Hp / 2, Wp, Hp / 2);
    g.restore();
  };
  if (ov.width !== Wp) { ov.width = Wp; ov.height = Hp; }
  topCast(t); half('top');
  botCast(t); half('bot');
  camera.clearViewOffset();
  // the seam: a thin warm line between the halves
  g.fillStyle = '#ffe6c4'; g.fillRect(0, Hp / 2 - Math.round(Hp / 1920 * 3), Wp, Math.round(Hp / 1920 * 6));
  return 'split';
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: ['farm_city_woman', 'farm_city_man', 'farm_ep29_runner'] });
  const { scene, camera } = ctx; camera.near = 0.05; camera.far = 3000; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { top: '1690px', fontSize: '86px' });
  await loadAlti(['neutral', 'happy', 'focused', 'shocked', 'pain', 'sad', 'cute', 'smug', 'angry', 'skeptic', 'bored', 'flirty', 'nervous', 'trolle', 'blink']);
  U.skinGlow = 0.1;
  // the overlay the two halves are stacked on
  { const glc = ctx.renderer.domElement, ov = document.createElement('canvas'); ov.width = glc.width; ov.height = glc.height; Object.assign(ov.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px' }); glc.after(ov); W.ov = ov; W.og = ov.getContext('2d'); }
  // ---- TOP
  const TOPG = W.TOPG = new THREE.Group(); scene.add(TOPG);
  TOPG.add(K.palace());
  const th = K.throne(); th.position.copy(M(THR.x, DY, THR.z)); TOPG.add(th);
  W.sonic = K.hedgehog({ kind: 'blue' }); TOPG.add(W.sonic.root);
  W.amy = K.hedgehog({ kind: 'pink' }); TOPG.add(W.amy.root);
  { const tex = await new THREE.TextureLoader().loadAsync('/web/assets/faces/alti/10150887492.png'); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; W.amy.setDecal(tex); }
  // Amy's two outfits: the red dress (mud-caked) and, after the glow, ivory with gold
  W.amyDress = (clean) => { const m = W.amy.mat.suit; if (clean) { m.userData.clean.set('#f3e7cf'); } else m.userData.clean.set('#e3263d'); if (clean) { m.color.copy(m.userData.clean); } };
  W.dog = K.dog(); W.dog.position.copy(M(-1.12, DY, -0.32)); W.dog.rotation.y = 0.4; TOPG.add(W.dog);
  W.like = K.likeButton(); TOPG.add(W.like); W.bouquet = K.bouquet(); TOPG.add(W.bouquet);
  W.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.softTex, color: '#ffd27a', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); W.glow.userData.noAO = true; TOPG.add(W.glow);
  W.glowL = new THREE.PointLight('#ffc670', 0, 4 * S, 1.6); TOPG.add(W.glowL);
  { const n = 90, sp = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: '#fff1b8', toneMapped: false }), n); sp.frustumCulled = false; sp.userData.noAO = true; sp.castShadow = false; TOPG.add(sp); W.spark = sp; }
  { const n = 8, tr = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({ color: '#bfe6ff', roughness: 0.05, transmission: 0.6, transparent: true, opacity: 0.85 }), n); tr.frustumCulled = false; TOPG.add(tr); W.tears = tr; }
  W.drip = K.splash(10, '#4e321a'); TOPG.add(W.drip); W.splat = K.splash(40, '#5a3a1c'); TOPG.add(W.splat);
  // warm practicals: two gold sconce lamps on the columns
  for (const x of [-1.3, 1.3]) { const l = new THREE.PointLight('#ffb36a', 18, 5 * S, 1.5); l.position.copy(M(x, 2.2, -2.3)); TOPG.add(l); const b = K.ball(0.07, new THREE.MeshBasicMaterial({ color: '#ffe0a8' }), x, 2.2, -2.36); b.scale.setScalar(S); b.position.multiplyScalar(S); TOPG.add(b); }
  // ---- BOTTOM
  W.OB = M(160, 0, 0);
  const BOTG = W.BOTG = new THREE.Group(); scene.add(BOTG);
  W.T = K.runnerSet(); W.T.position.copy(W.OB); BOTG.add(W.T);
  const mk = (av, sk) => { const c = makeCharacter({ avatar: av, alti: true, skin: sk, caustic: false, scale: 1 }); BOTG.add(c.root); c.K = 1; c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); return c; };
  const G = W.girl = mk('farm_city_woman', '#f4cfae'), Tb = W.bully = mk('farm_ep29_runner', '#e9c39a'), B = W.boss = mk('farm_city_man', '#f0c8a0');
  repaint(G, /UpperTorso|LowerTorso|UpperLeg|UpperArm/i, tint('#e0202c', 0.7, 0.45)); repaint(G, /hair|acc/i, tint('#6a3a1e', 0.55, 0.7)); repaint(G, /LowerLeg|LowerArm|Hand/i, () => hex('#f4cfae')); repaint(G, /Foot/i, tint('#3a2414', 0.8, 0.5));
  repaint(Tb, /UpperTorso|LowerTorso|UpperLeg|LowerLeg|UpperArm|LowerArm/i, tint('#2a58d8', 0.6, 0.55));
  repaint(B, /UpperTorso|LowerTorso|UpperLeg|LowerLeg|UpperArm|LowerArm/i, tint('#26305e', 0.7, 0.5));
  for (const c of [G, Tb, B]) {
    jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
    const bb = new THREE.Box3().setFromObject(c.root); const hgt = (bb.max.y - bb.min.y) / S; c.K = (c === G ? 1.62 : c === B ? 1.8 : 1.76) / hgt;
  }
  W.rose = K.rose(); BOTG.add(W.rose);
  W.wsplash = K.splash(36, '#bfe8ff', { opacity: 0.8, rough: 0.05 }); W.wsplash.position.copy(W.OB); BOTG.add(W.wsplash);
  W.msplash = K.splash(60, '#5a3a1c', { map: undefined }); W.msplash.position.copy(W.OB); BOTG.add(W.msplash);
  W.rim = new THREE.DirectionalLight('#ffcf98', 0.9); scene.add(W.rim, W.rim.target);
  window.__ep1016 = { W, THREE, ctx };
  return expose(ctx, renderAt, 16.0, {});
}
