// ep1019 "Ranked Pun Lobby": a beat-for-beat remake of YouTube Short goNZ_TCWSz8 (BrochachoYT, 29.0 s, 9:16) on its ORIGINAL audio, unchanged
// (tools/ep1019/mkep.py). Two rival lawyers, one in a blue suit and one in a maroon suit, trade ocean puns as text messages; each line shows as a
// chat bubble (grey left: the maroon suit, blue right: the blue suit) under the Short's "RANKED LOBBY" header, and every cut swaps the sea behind
// the speaker, as the Short's backdrops do. Recast as Roblox avatars on a golden-hour beach.
//   0 the sunset beach: "What did the ocean say to the other ocean?" | 2.8 blue: "Sea you later" (a wave goodbye) | 4.5 maroon, hand at his temple:
//   "Nothing." | 5.7 a giant wave behind him: "They just waved. Did you sea what I did there?" | 8.68 blue, the wave: "Shore." | 9.48 blue at the
//   waterline: "Sea what I did there??" (the troll face) | 12.31 maroon leans in, fists down: "Stop being a beach and stealing my jokes." |
//   15.55 blue laughs: "I'm not." | 17.05 the wave: "Don't get tide up in your emotions." | 18.55 maroon, facepalm | 19.0 the ocean-currents chart:
//   "Current-ly, you're not making much sense" | 22.36 the coral reef: "and no corallation" | 23.29 a giant glass filling, blue, hand on chin:
//   "Water you saying?" | 25.0 maroon stands in the glass, arms crossed (poker face) | 26.5 "WHO WON?"
// Set kit: engine/pun1019.js. Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (metres)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import * as K from '../engine/pun1019.js';

const { S, M, G0, hash } = K, PI = Math.PI;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1019', qn = (k, d) => +(Q.get(k) ?? d);
const SUNV = v3(0.25, 0.09, -1).normalize();   // toward the low sun (behind the cast, over the sea)
const BASE = { ...DAY, ...P({ top: '#2f5fb8', horizon: '#ffc58e', haze: '#f4c39a', sunColor: '#ffd0a2', hemiSky: '#ffe6cc', hemiGround: '#9a8a74' }),
  sunDir: v3(0.42, 0.62, 0.66), sunI: qn('sun', 2.1), hemiI: qn('hemi', 0.8), amb: 0.12, envI: 0.45, bounce: 0.35, exposure: qn('ex', 0.92),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.1), contrast: qn('con', 1.06), clarity: qn('cla', 0.2), fogNear: 260 * S, fogFar: 900 * S, stars: 0, moon: 0, win: 0, lamp: 0 };
const REEF = { ...BASE, ...P({ top: '#3f9a9a', horizon: '#56b0a6', haze: '#4fa39c', sunColor: '#ffd29a', hemiSky: '#b8ece0', hemiGround: '#c99a68' }),
  sunDir: v3(0.25, 0.9, 0.35), sunI: qn('rsun', 2.3), hemiI: 0.85, exposure: qn('rex', 0.95), fogNear: 3 * S, fogFar: 26 * S };

// ---- the words (faster-whisper on the Short, video-farm assets/youtube/goNZ_TCWSz8/analysis/words.json) and who says them
const WORDS = [['What', 0.0, 0.26], ['did', 0.26, 0.42], ['the', 0.42, 0.54], ['ocean', 0.54, 0.98], ['say', 0.98, 1.34], ['to', 1.34, 1.5], ['the', 1.5, 1.7], ['other', 1.7, 1.88], ['ocean', 1.88, 2.28],
  ['See', 2.96, 3.42], ['ya', 3.42, 3.64], ['later', 3.64, 3.96], ['Nothing', 4.62, 5.1], ['They', 5.44, 5.52], ['just', 5.52, 5.7], ['waved', 5.7, 6.02], ['Did', 6.6, 6.8], ['you', 6.8, 6.98], ['see', 6.98, 7.38],
  ['what', 7.38, 7.8], ['I', 7.8, 7.92], ['did', 7.92, 8.06], ['there', 8.06, 8.26], ['Sure', 8.8, 9.34], ['See', 10.18, 10.8], ['what', 10.8, 11.04], ['I', 11.04, 11.16], ['did', 11.16, 11.3], ['there', 11.3, 11.56],
  ['Stop', 12.18, 12.78], ['being', 12.78, 13.06], ['a', 13.06, 13.2], ['beach', 13.2, 13.58], ['and', 13.58, 14.22], ['stealing', 14.22, 14.52], ['my', 14.52, 14.76], ['jokes', 14.76, 15.18],
  ["Im", 15.74, 15.96], ['not', 15.96, 16.2], ['Dont', 16.6, 16.84], ['get', 16.84, 16.94], ['tied', 16.94, 17.32], ['up', 17.32, 17.54], ['in', 17.54, 17.66], ['your', 17.66, 17.76], ['emotions', 17.76, 18.16],
  ['Currently', 18.84, 19.32], ['youre', 19.9, 20.06], ['not', 20.06, 20.18], ['making', 20.18, 20.44], ['much', 20.44, 20.72], ['sense', 20.72, 21.14], ['and', 21.14, 21.6], ['no', 21.6, 21.9], ['correlation', 21.9, 22.54],
  ['What', 23.32, 23.76], ['are', 23.76, 23.88], ['you', 23.88, 24.04], ['saying', 24.04, 24.36]];
const BLUE_T = [[2.9, 4.2], [8.7, 9.5], [10.1, 11.7], [15.6, 18.3], [23.2, 24.5]];
const isBlue = (a) => BLUE_T.some(([x, y]) => a >= x && a < y);
const BW = WORDS.filter(([, a]) => isBlue(a)), RW = WORDS.filter(([, a]) => !isBlue(a));
// the chat: turns (a new turn clears the bubbles), each bubble at its first word, with the Short's own spelling
const TURNS = [
  { who: 'r', t: 0.0, b: [[0.05, 'What did the ocean say to the other ocean']] },
  { who: 'b', t: 2.96, b: [[2.96, 'sea u later']] },
  { who: 'r', t: 4.62, b: [[4.62, 'Nothing they just waved'], [6.6, 'Did you sea what I did there']] },
  { who: 'b', t: 8.8, b: [[8.8, 'shore'], [10.18, 'sea what I did there??']] },
  { who: 'r', t: 12.18, b: [[12.18, 'Stop being a beach and stealing my jokes']] },
  { who: 'b', t: 15.74, b: [[15.74, "i'm not"], [16.6, "don't get tide up in your emotions"]] },
  { who: 'r', t: 18.84, b: [[18.84, "Current-ly, you're not making much sense"], [21.14, 'And no corallation']] },
  { who: 'b', t: 23.32, b: [[23.32, 'water you saying?']] },
];
const WHO_WON = 26.5;

// ---- the shots (cuts as the Short's)
const SHOTS = [['open', 0, 2.8], ['b_sun', 2.8, 4.5], ['r_sun', 4.5, 5.7], ['r_wave', 5.7, 8.68], ['b_wave', 8.68, 9.48], ['b_shore', 9.48, 12.31], ['r_shore', 12.31, 15.55],
  ['b_laugh', 15.55, 17.05], ['b_wave2', 17.05, 18.55], ['r_palm', 18.55, 19.0], ['r_chart', 19.0, 22.36], ['r_reef', 22.36, 23.29], ['b_glass', 23.29, 25.0], ['glass', 25.0, 99]];
const shotOf = (t) => SHOTS.find(([, a, b]) => t >= a && t < b) || SHOTS[SHOTS.length - 1];

// ---- rig helpers (the ep947 / ep1016 ones)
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
const arm = (c, sd, T0, pole = v3(0, -1, 0), k = 1) => { if (k > 0.001) ik(c, c.arms[sd], c.elbow[sd], c.J.ua, c.J.fa, T0, pole, k); };
const R_ = (c) => c.rightSide, L_ = (c) => c.leftSide;
const sideOf = (c, i) => (i === c.rightSide ? 1 : -1);
// a point in the body's frame, in real metres: r to its right, u up from the soles, f forward
const bm = (c, r, u, f) => { const y = c.root.rotation.y; return c.root.position.clone().addScaledVector(rgt(y), r * S).addScaledVector(fwd(y), f * S).add(v3(0, u * S, 0)); };
function place(c, p, yaw = 0, y = G0) { c.root.visible = true; c.root.position.copy(M(p.x, y, p.z)).add(p.O || v3()); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); }
function idle(c, t, ph = 0) { const s = Math.sin(t * 2.2 + ph) * 0.03; c.arms[0].rotation.z = 0.06 + s; c.arms[1].rotation.z = -0.06 - s; c.torso.rotation.x = 0.01 + 0.4 * s; c.neck.rotation.y = 0.04 * Math.sin(t * 0.9 + ph); }
function talkFace(c, name, words, t, o = {}) { const vis = o.talk === false ? null : words.map(([w, a, b]) => visemeAt(w.replace(/[^\p{L}]/gu, ''), a, b, t)).find((v) => v); c.setFace(name, { blink: o.closed ? true : blinkAt(t, o.ph ?? 0.3), viseme: vis || undefined, gaze: o.gaze }); }
function repaint(c, re, fn) {
  c.root.traverse((o) => { if (!o.isMesh || !o.material?.map?.image) return; if (!re.test(o.material.name || '')) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = fn(a[i], a[i + 1], a[i + 2]); if (q) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } } g.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; tx.wrapS = o.material.map.wrapS; tx.wrapT = o.material.map.wrapT; tx.anisotropy = 8; o.material = o.material.clone(); o.material.map = tx; o.material.color?.set('#ffffff'); o.material.needsUpdate = true; });
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// the suit: everything dark/brown becomes the suit colour (shaded by its own luminance), pale pixels become a white shirt, black stays black
const suit = (h, shirt = '#f2efe8') => { const c = hex(h), w = hex(shirt); return (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255; if (r + g + b < 30) return null; if (l > 0.62 && Math.abs(r - b) < 90) return w.map((x) => x * (0.86 + 0.16 * l)); const k = 0.55 + 0.75 * l; return c.map((x) => Math.min(255, x * k)); }; };

// ---- where the two stand (metres) and their yaw (toward each other a little)
const BP = { x: 1.25, z: 6.0 }, RP = { x: -1.25, z: 6.0 };
const BY = -0.32, RY = 0.32;
const GLX = { x: -0.62, z: 6.1 }, BGL = { x: 0.66, z: 6.25 };   // the glass shots: the glass (maroon inside it) and blue beside it

function castBlue(t, sh) {
  const c = W.blue; rs(c); idle(c, t, 1.1);
  const s = sh[0]; const R = R_(c), L = L_(c), sR = sideOf(c, R), sL = sideOf(c, L);
  let face = 'grin', fo = {};
  if (s === 'open') { place(c, BP, BY - 0.35); face = 'smirk'; c.neck.rotation.y = -0.2; }
  else if (s === 'b_glass' || s === 'glass') {
    place(c, BGL, -0.38);
    // thinking: the right hand under the chin, the left arm across the waist holding the right elbow
    arm(c, R, bm(c, 0.04 * sR, 1.5, 0.2), v3(sR * 0.6, -1, 0.2)); arm(c, L, bm(c, 0.16 * sR, 1.16, 0.2), v3(sL * 0.3, -1, 0.4));
    c.neck.rotation.x = 0.06; c.neck.rotation.z = 0.05; face = t < 25.0 ? 'skeptic' : t < WHO_WON ? 'suspicious' : 'smirk'; 
    if (t >= 25.0) c.neck.rotation.y = 0.35 * ease(25.1, 25.5, t);
  } else {
    place(c, BP, BY);
    if (s === 'b_sun') {   // "Sea you later": a wave goodbye with the right hand
      const k = pulse(2.95, 3.15, 4.15, 4.4, t); arm(c, R, bm(c, (0.36 + 0.07 * Math.sin((t - 3) * 15)) * sR, 1.6, 0.14), v3(sR, -0.5, 0), k);
      face = 'grin'; c.neck.rotation.z = -0.06 * Math.sin((t - 3) * 7) * k;
    } else if (s === 'b_wave') { face = 'smirk'; c.neck.rotation.x = 0.1 * Math.sin(PI * smooth(8.8, 9.2, t)); }   // "Shore." a nod
    else if (s === 'b_shore') {   // "Sea what I did there??": point at the viewer, the troll face
      const k = pulse(10.0, 10.2, 11.9, 12.2, t); arm(c, R, bm(c, 0.12 * sR, 1.42, 0.55), v3(sR, -0.6, 0), k);
      face = t >= 10.15 && t < 11.75 ? 'trolle' : 'grin'; fo.talk = !(t >= 10.15 && t < 11.75); c.torso.rotation.x = -0.05 * k;
    } else if (s === 'b_laugh') {   // laughing: head back, hands on the belly
      const k = ease(15.55, 15.7, t); for (const i of [0, 1]) arm(c, i, bm(c, 0.13 * sideOf(c, i), 1.08, 0.2), v3(sideOf(c, i), -0.6, 0.2), k);
      c.torso.rotation.x = -0.1 * k + 0.03 * Math.sin(t * 22) * (t < 15.75 || t > 16.2 ? 1 : 0); c.neck.rotation.x = -0.18 * k; face = t < 16.55 ? 'laugh' : 'smug';
      if (t > 16.55) { c.torso.rotation.x = 0; c.neck.rotation.x = 0; for (const i of [0, 1]) arm(c, i, bm(c, 0.4 * sideOf(c, i), 1.18, 0.28), v3(sideOf(c, i), -1, 0), ease(16.55, 16.75, t)); }
    } else if (s === 'b_wave2') {   // "Don't get tide up in your emotions": eyes closed, smug, palms up
      for (const i of [0, 1]) arm(c, i, bm(c, 0.4 * sideOf(c, i), 1.18 + 0.02 * Math.sin(t * 3), 0.28), v3(sideOf(c, i), -1, 0));
      face = 'smug'; fo.closed = t > 17.2 && t < 18.3; c.neck.rotation.z = 0.08;
    }
  }
  talkFace(c, face, BW, t, fo);
}

function castRed(t, sh) {
  const c = W.red; rs(c); idle(c, t, 0.3);
  const s = sh[0]; const R = R_(c), L = L_(c), sR = sideOf(c, R), sL = sideOf(c, L);
  let face = 'smirk', fo = {};
  c.root.visible = true;
  if (s === 'open') { place(c, RP, RY + 0.35); c.neck.rotation.y = 0.2; face = 'smirk'; }
  else if (s === 'r_reef') {
    place(c, { x: 0, z: 0, O: W.RO }, 0.15, 0.02);
    for (const i of [0, 1]) arm(c, i, bm(c, 0.42 * sideOf(c, i), 1.2, 0.26), v3(sideOf(c, i), -1, 0), ease(22.5, 22.7, t));
    face = 'smug';
  } else if (s === 'glass') {   // standing in the glass, water to the waist, arms crossed: the poker face
    place(c, GLX, 0.12, G0 + K.GL.base);
    arm(c, R, bm(c, -0.15 * sR, 1.25, 0.26), v3(sR * 0.8, -0.6, 0.3)); arm(c, L, bm(c, -0.15 * sL, 1.31, 0.31), v3(sL * 0.8, -0.6, 0.3));
    face = 'pokerface'; fo.talk = false; c.neck.rotation.y = -0.15 * ease(25.6, 26.0, t);
  } else if (s === 'b_glass') { c.root.visible = false; }
  else {
    place(c, RP, RY);
    if (s === 'r_sun') {   // "Nothing.": a finger at his temple
      arm(c, R, bm(c, 0.06 * sR, 1.4, 0.22), v3(sR, -0.8, 0), ease(4.5, 4.62, t)); face = 'smirk'; c.neck.rotation.z = 0.08;
    } else if (s === 'r_wave') {   // the finger at the temple, then a palm out: "Did you sea what I did there"
      const k = ease(6.45, 6.7, t); arm(c, R, bm(c, 0.06 * sR, 1.4, 0.22), v3(sR, -0.8, 0), 1 - k);
      arm(c, R, bm(c, 0.44 * sR, 1.22, 0.32), v3(sR, -1, 0), k); face = t < 6.5 ? 'smirk' : 'smug'; c.neck.rotation.z = 0.08 * (1 - k);
    } else if (s === 'r_shore') {   // leans in, both fists down: "Stop being a beach..."
      const k = ease(12.31, 12.5, t); c.torso.rotation.x = 0.42 * k; c.neck.rotation.x = -0.32 * k;
      for (const i of [0, 1]) arm(c, i, bm(c, 0.26 * sideOf(c, i), 0.98, 0.55), v3(sideOf(c, i), -0.4, 0), k);
      face = t < 13.2 ? 'angry' : 'fury';
    } else if (s === 'r_palm') {   // a facepalm, laughing to himself
      arm(c, R, bm(c, 0.0, 1.64, 0.24), v3(sR, -0.7, 0.1), ease(18.55, 18.68, t)); c.neck.rotation.x = 0.12; face = 'laugh'; fo.talk = false;
    } else if (s === 'r_chart') {   // the facepalm eases into a professorial hand at the chart: "Current-ly..."
      const k = ease(19.5, 19.9, t); arm(c, R, bm(c, 0.0, 1.64, 0.24), v3(sR, -0.7, 0.1), 1 - k);
      arm(c, R, bm(c, 0.5 * sR, 1.38, 0.05), v3(sR, -1, -0.2), k); c.neck.rotation.x = 0.12 * (1 - k); c.neck.rotation.y = -0.25 * pulse(20.0, 20.3, 20.9, 21.2, t);
      face = t < 19.6 ? 'laugh' : 'smug';
    }
  }
  talkFace(c, face, RW, t, fo);
}

// ---- cameras (metres): [pos, look, fov]
function camAt(t, sh) {
  const s = sh[0], u = (t - sh[1]) / Math.max(0.01, sh[2] - sh[1]);
  const L = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
  const single = (P0, side, push = 0.2, up = 0) => { const px = P0.x - side * qn('off', 0.2); return [[px + side * 0.12, qn('cy', 1.55) + up, P0.z + qn('cd', 2.75) - push * u], [px, qn('ly', 1.5) - up * 0.6, P0.z], qn('fov', 40)]; };
  switch (s) {
    case 'open': { const k = easeOut(clamp(t / 2.8)); return [L([0.4, 1.9, 17.5], [0.2, 1.65, 13.0], k), [0, 1.35, 3.0], 46]; }
    case 'b_sun': return single(BP, 1, 0.25);
    case 'b_wave': case 'b_wave2': return single(BP, 1, 0.2, -0.25);
    case 'b_laugh': return single(BP, 1, 0.2);
    case 'r_sun': return single(RP, -1, 0.25);
    case 'r_wave': case 'r_palm': return single(RP, -1, 0.2, -0.25);
    case 'b_shore': return [[BP.x - 0.3, 2.2 - 0.08 * u, BP.z + 2.75 - 0.2 * u], [BP.x - 0.25, 1.15, BP.z - 0.4], 44];
    case 'r_shore': return [[RP.x + 0.3, 2.15, RP.z + 2.7 - 0.2 * u], [RP.x + 0.25, 1.15, RP.z - 0.4], 44];
    case 'r_chart': return [[RP.x + 0.45, 1.6, RP.z + 3.2 - 0.25 * u], [RP.x + 0.3, 1.5, RP.z - 0.5], 42];
    case 'r_reef': { const O = W.RO.clone().divideScalar(S); return [[O.x - 0.25, O.y + 1.45, O.z + 3.3 - 0.3 * u], [O.x - 0.05, O.y + 1.2, O.z], 42]; }
    case 'b_glass': case 'glass': return [[-0.08, 1.6, qn('gz', 10.9) - 0.3 * smooth(23.29, 29, t)], [-0.08, qn('gly', 1.0), 6.0], qn('gfov', 46)];
  }
  return [[0, 1.6, 10], [0, 1.2, 6], 45];
}

// ---- the overlay: the header, the chat bubbles, the closing banner
function wrap(g, text, maxW) { const words = text.split(' '), lines = []; let cur = ''; for (const w of words) { const tr = cur ? cur + ' ' + w : w; if (g.measureText(tr).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tr; } if (cur) lines.push(cur); return lines; }
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function overlay(t) {
  const ov = W.ov, g = W.og, sc = ov.width / 1080; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, ov.width, ov.height); g.setTransform(sc, 0, 0, sc, 0, 0);
  // the header: a white bar, "RANKED LOBBY"
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1080, 178); g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 178, 1080, 4);
  g.fillStyle = '#111111'; g.font = "900 76px 'ITTInter', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RANKED LOBBY', 540, 96);
  // the bubbles of the turn in progress
  const turn = [...TURNS].reverse().find((tr) => t >= tr.t - 0.05);
  if (turn && t < WHO_WON) {
    const blue = turn.who === 'b'; let y = 1250;
    g.font = "500 46px 'Helvetica Neue', Helvetica, Arial, sans-serif"; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    for (const [t0, text] of turn.b) {
      if (t < t0) break;
      const a = clamp((t - t0) / 0.12), pop = 0.88 + 0.12 * easeOut(a) + 0.04 * Math.sin(PI * a);
      const lines = wrap(g, text, 640), lh = 56, tw = Math.max(...lines.map((l) => g.measureText(l).width)), bw = tw + 64, bh = lines.length * lh + 34;
      const x = blue ? 1080 - 54 - bw : 54;
      g.save(); g.globalAlpha = a; const ax = blue ? x + bw : x, ay = y + bh; g.translate(ax, ay); g.scale(pop, pop); g.translate(-ax, -ay);
      g.shadowColor = 'rgba(0,0,0,0.25)'; g.shadowBlur = 18; g.shadowOffsetY = 5;
      g.fillStyle = blue ? '#1f8bff' : '#e9e9ee'; rrect(g, x, y, bw, bh, 40); g.fill();
      // the tail
      g.beginPath(); if (blue) { g.moveTo(x + bw - 30, y + bh - 30); g.quadraticCurveTo(x + bw + 2, y + bh - 4, x + bw + 16, y + bh + 2); g.quadraticCurveTo(x + bw - 18, y + bh + 4, x + bw - 46, y + bh - 8); } else { g.moveTo(x + 30, y + bh - 30); g.quadraticCurveTo(x - 2, y + bh - 4, x - 16, y + bh + 2); g.quadraticCurveTo(x + 18, y + bh + 4, x + 46, y + bh - 8); } g.closePath(); g.fill();
      g.shadowColor = 'transparent'; g.fillStyle = blue ? '#ffffff' : '#111111';
      lines.forEach((l, i) => g.fillText(l, x + 32, y + 17 + lh * (i + 1) - 12));
      g.restore(); y += bh + 22;
    }
  }
  if (t >= WHO_WON) {   // "WHO WON?" on a teal band
    const a = clamp((t - WHO_WON) / 0.15), y = 1380;
    g.save(); g.globalAlpha = a; g.fillStyle = '#2a7f8c'; g.fillRect(0, y, 1080, 170); g.fillStyle = '#ffffff'; g.font = "900 104px 'ITTInter', sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(540, y + 88); const p = 0.9 + 0.1 * easeOut(clamp((t - WHO_WON) / 0.2)); g.scale(p, p); g.fillText('W H O   W O N ?', 0, 0); g.restore(); g.restore();
  }
}

// ---- per frame
function setWorld(t, sh) {
  const s = sh[0];
  const wave = s === 'r_wave' || s === 'b_wave' || s === 'b_wave2' || s === 'r_palm';
  W.wave.visible = wave; if (wave) { W.wave.position.copy(M(0, -0.3, qn('wz', -34) + 1.0 * (t - sh[1]))); W.wave.scale.set(1, qn('wsy', 1.5), 1); W.wave.rotation.y = qn('wry', -0.45); W.wave.position.x = qn('wx', -14) * S; W.wave.userData.setSpray(t); }
  W.chart.visible = s === 'r_chart';
  W.glass.visible = s === 'b_glass' || s === 'glass';
  if (W.glass.visible) { const lev = s === 'glass' ? 0.74 + 0.03 * smooth(25, 29, t) : lerp(0.08, 0.62, smooth(23.29, 25.0, t)); W.glass.userData.set(t, lev, s === 'glass' ? 0 : 1); }
  const reef = s === 'r_reef'; W.reef.visible = reef; W.sea.visible = !reef; W.sand.visible = !reef; W.beach.visible = !reef; W.sunG.visible = !reef;
  W.reef.userData.setSway(t);
  const su = W.sea.material.uniforms; su.uTime.value = t; su.uSwash.value = 0.06 * Math.sin(t * 0.8);
  // the fish: lazy loops around the reef
  W.fish.forEach((f, i) => { const r = 2.2 + (i % 5) * 0.9, w = (0.25 + 0.06 * (i % 3)) * (i % 2 ? 1 : -1), a = w * t + i * 1.7, y = 0.5 + (i % 4) * 0.45 + 0.1 * Math.sin(t * 1.3 + i);
    f.position.copy(W.RO).add(M(Math.cos(a) * r, y, -1.5 + Math.sin(a) * r * 0.8)); f.rotation.y = -a + (w > 0 ? 0 : PI) + f.userData.ry; });
  // gulls over the sea
  W.gulls.forEach((b, i) => { const a = t * 0.12 + i * 1.3; b.position.copy(M(-30 + i * 14 + 10 * Math.sin(a), 18 + 3 * Math.sin(a * 1.7 + i), -60 - i * 9)); const f = Math.sin(t * 6 + i) * 0.5; b.children[0].rotation.z = f; b.children[1].rotation.z = -f; });
  // dust motes / plankton drifting in the light
  { const n = W.motes.count, O = reef ? W.RO : v3(); const dm = W._d || (W._d = new THREE.Object3D()); for (let i = 0; i < n; i++) { const ph = (t * (0.05 + 0.04 * hash(i)) + hash(i + 1)) % 1; dm.position.copy(O).add(M((hash(i + 2) - 0.5) * 6 + 0.4 * Math.sin(t * 0.5 + i), 0.3 + 2.6 * ((hash(i + 3) + (reef ? ph : 0.1 * Math.sin(t * 0.3 + i))) % 1), (reef ? 0 : 6) + (hash(i + 4) - 0.2) * 4)); dm.scale.setScalar((reef ? 0.012 : 0.008) * S * (0.6 + hash(i + 5))); dm.updateMatrix(); W.motes.setMatrixAt(i, dm.matrix); } W.motes.instanceMatrix.needsUpdate = true; W.motes.material.color.set(reef ? '#eafff6' : '#ffe2b8'); }
  // the bubbles from the speaker's mouth underwater
  W.rbub.visible = reef;
  if (reef) { const dm = W._d; for (let i = 0; i < W.rbub.count; i++) { const life = 1.4, ph = ((t + hash(i) * life) % life) / life; dm.position.copy(W.RO).add(M(0.06 + 0.08 * Math.sin(ph * 9 + i), 1.62 + ph * 1.6, 0.18 + 0.05 * hash(i + 1))); dm.scale.setScalar((0.01 + 0.015 * hash(i + 2)) * S * (0.5 + ph)); dm.updateMatrix(); W.rbub.setMatrixAt(i, dm.matrix); } W.rbub.instanceMatrix.needsUpdate = true; }
  W.shafts.visible = reef; if (reef) W.shafts.children.forEach((m, i) => { m.material.opacity = 0.09 + 0.05 * Math.sin(t * 0.7 + i * 1.9); });
}

function renderAt(t) {
  const sh = shotOf(t), reef = sh[0] === 'r_reef';
  applyEnv(ctx, reef ? REEF : BASE);
  castBlue(t, sh); castRed(t, sh);
  setWorld(t, sh);
  let [pos, look, fov] = camAt(t, sh);
  const dbg = (Q.get('dbgcam') || '').split(',').filter(Boolean).map(Number); if (dbg.length >= 6) { pos = dbg.slice(0, 3); look = dbg.slice(3, 6); fov = dbg[6] || fov; }
  const shot = { name: sh[0], pos: M(...pos), look: M(...look), fov };
  // the rim: from behind the subject, on the sun's side
  { const fw = shot.look.clone().sub(shot.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 4 * S; W.rim.position.copy(shot.look).addScaledVector(fw, dd).addScaledVector(rt, dd * 0.5).add(v3(0, dd * 0.6, 0)); W.rim.target.position.copy(shot.look); W.rim.target.updateMatrixWorld(); W.rim.intensity = reef ? 0.5 : qn('rim', 1.5); }
  W.sunG.position.copy(shot.pos).addScaledVector(SUNV, 1500 * S * 0.5);
  ctx.scene.updateMatrixWorld(true);
  frame(ctx, t, shot, { steady: true, shadowSpan: 9, shake: t > 12.31 && t < 12.5 ? 0.35 : 0 });
  overlay(t);
  return sh[0];
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: ['farm_city_man'] });
  const { scene, camera } = ctx; camera.near = 0.05 * S; camera.far = 2600 * S; camera.updateProjectionMatrix();
  ctx.cap.style.display = 'none';
  try { const ff = new FontFace('ITTInter', "url('/web/fonts/Inter-Black.otf')", { weight: '900' }); await ff.load(); document.fonts.add(ff); } catch (e) { console.warn('font', e.message); }
  await loadAlti(['neutral', 'grin', 'smirk', 'smug', 'laugh', 'angry', 'fury', 'skeptic', 'suspicious', 'trolle', 'pokerface', 'blink']);
  const PFS = ['palm-tree-a307da', 'date-palm-657fdb', 'beach-parasol-fd4530', 'beach-ball-4b2a9b', 'beach-bucket-dc52dd', 'starfish-772749', 'lifebuoy-on-a-post-57421b', 'small-fishing-boat-4ac0e3', 'caique-fishing-boat-262c24',
    'reef-fish-base', 'clownfish-base', 'flame-angelfish-ce502b', 'reef-crab-base', 'sunken-fishing-boat-061c70', 'medium-rock-e08405', 'rock-outcrop-158ac3', 'beach-flag-pole-2bf334'];
  await loadPF(PFS);
  U.skinGlow = 0.1;
  { const glc = ctx.renderer.domElement, ov = document.createElement('canvas'); ov.width = glc.width; ov.height = glc.height; Object.assign(ov.style, { position: 'absolute', left: '0', top: '0', width: '1080px', height: '1920px' }); glc.after(ov); W.ov = ov; W.og = ov.getContext('2d'); }
  // ---- the set
  W.sea = K.sea(); scene.add(W.sea);
  { const u = W.sea.material.uniforms; u.uSun.value.copy(SUNV); u.uFogC.value.set('#f6ae7c'); u.uFogN.value = 260 * S; u.uFogF.value = 900 * S; }
  W.sand = K.sand(); scene.add(W.sand);
  W.wave = K.bigWave(); scene.add(W.wave);
  W.chart = K.chart(); W.chart.position.copy(M(RP.x + 0.6, G0, RP.z - 2.4)); W.chart.rotation.y = 0.12; scene.add(W.chart);
  W.glass = K.glass(); W.glass.position.copy(M(GLX.x, G0, GLX.z)); scene.add(W.glass);
  // the sun: a hot disc and a warm glow, low over the sea
  { const g = new THREE.Group(); const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.softTex, color: '#ffb060', transparent: true, depthWrite: false, fog: false, toneMapped: false, opacity: 0.85 })); glow.scale.setScalar(260 * S); g.add(glow);
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: K.softTex, color: '#fff0c8', transparent: true, depthWrite: false, fog: false, toneMapped: false })); disc.scale.setScalar(70 * S); g.add(disc); g.userData.noAO = true; scene.add(g); W.sunG = g; }
  // the beach dressing: palms, parasols, a lifebuoy post, a flag, toys, starfish; boats out at sea
  const B = W.beach = new THREE.Group(); scene.add(B);
  const at = (id, x, z, ry = 0, s = 1, y) => { const m = pf(id, { x: x * S, y: (y ?? K.sandH(z)) * S, z: z * S, ry, s }); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); B.add(m); return m; };
  for (const [x, z, r, s, id] of [[-7, 9.5, 0.3, 1.1, 'palm-tree-a307da'], [6.5, 10.5, 1.2, 1.25, 'palm-tree-a307da'], [-11, 14, 2, 1.0, 'date-palm-657fdb'], [11, 15, 0.7, 1.1, 'date-palm-657fdb'], [-3.6, 16, 2.4, 1.2, 'palm-tree-a307da'], [3.5, 18, 0.2, 1.0, 'palm-tree-a307da'], [-16, 8, 1, 1.1, 'palm-tree-a307da'], [17, 9, 2.2, 1.15, 'palm-tree-a307da']]) at(id, x, z, r, s);
  at('beach-parasol-fd4530', -4.2, 7.6, 0.4); at('beach-parasol-fd4530', 4.4, 8.2, 1.9); at('beach-parasol-fd4530', 9, 5.5, 0.9);
  at('lifebuoy-on-a-post-57421b', 3.6, 3.2, -0.4); at('beach-flag-pole-2bf334', -5.2, 3.0, 0.5);
  at('beach-ball-4b2a9b', 2.6, 4.4, 0.0); at('beach-bucket-dc52dd', -2.9, 4.8, 0.6); at('starfish-772749', 0.4, 4.2, 0.8); at('starfish-772749', -2.0, 3.1, 2.1, 0.8); at('starfish-772749', 2.2, 2.4, 1.1, 1.1);
  at('small-fishing-boat-4ac0e3', -22, -70, 0.6, 1.4, 0); at('caique-fishing-boat-262c24', 30, -120, -0.4, 1.4, 0); at('small-fishing-boat-4ac0e3', 60, -200, 1.2, 1.6, 0);
  // gulls: two flapping wings each
  W.gulls = []; { const wm = new THREE.MeshStandardMaterial({ color: '#f6f1ea', roughness: 0.6, side: THREE.DoubleSide }); for (let i = 0; i < 6; i++) { const b = new THREE.Group(); for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(0.55 * S, 0.14 * S), wm); w.geometry.translate(sd * 0.27 * S, 0, 0); const p = new THREE.Group(); p.add(w); b.add(p); } b.scale.setScalar(1.6); B.add(b); W.gulls.push(b); } }
  // ---- the reef (far off, deep)
  W.RO = M(800, -60, 0);
  W.reef = K.reef(); W.reef.position.copy(W.RO); scene.add(W.reef);
  { const rat = (id, x, z, ry = 0, s = 1, y = 0) => { const m = pf(id, { x: x * S, y: y * S, z: z * S, ry, s }); m.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); W.reef.add(m); return m; };
    rat('sunken-fishing-boat-061c70', 5, -14, 0.8, 1.6); rat('rock-outcrop-158ac3', -5, -8, 0.4, 1.4); rat('medium-rock-e08405', 3.4, -5, 1.2, 1.5); rat('medium-rock-e08405', -2.6, -3.5, 2.2, 1.1);
    rat('reef-crab-base', 1.1, 0.9, -0.6, 1.0); rat('starfish-772749', -0.9, 1.2, 0.5, 1.2); }
  W.fish = []; { const ids = ['reef-fish-base', 'clownfish-base', 'flame-angelfish-ce502b']; for (let i = 0; i < 14; i++) { const f = pf(ids[i % 3], { s: 1.2 + 0.5 * hash(i) }); f.userData.ry = 0; scene.add(f); W.fish.push(f); } }
  // light shafts underwater: tall additive planes
  W.shafts = new THREE.Group(); scene.add(W.shafts);
  { const tx = K.ctex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); const g2 = g.createLinearGradient(0, 0, 0, h); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = g2; g.fillRect(0, 0, w, h); });
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2 * S, 18 * S), new THREE.MeshBasicMaterial({ map: tx, color: '#ffe0a8', transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide })); m.position.copy(W.RO).add(M(-4 + i * 1.4, 8, -3 - (i % 3) * 2.5)); m.rotation.set(0, 0.3 * (i % 2 ? 1 : -1), 0.28); m.userData.noAO = true; W.shafts.add(m); } }
  W.rbub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.1, transparent: true, opacity: 0.55 }), 18); W.rbub.frustumCulled = false; scene.add(W.rbub);
  W.motes = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#ffe2b8', transparent: true, opacity: 0.35, toneMapped: false }), 120); W.motes.frustumCulled = false; W.motes.castShadow = false; W.motes.userData.noAO = true; scene.add(W.motes);
  // ---- the two lawyers: farm_city_man twice, one in a blue suit with a red tie and spiky black hair, one in a maroon suit with a white cravat and silver hair
  const mk = (suitC, hairC) => {
    const c = makeCharacter({ avatar: 'farm_city_man', alti: true, skin: '#f2c8a0', caustic: false, scale: 1 }); scene.add(c.root); c.K = 1;
    c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
    repaint(c, /Torso|UpperArm|LowerArm|UpperLeg|LowerLeg/i, suit(suitC)); repaint(c, /Foot/i, () => hex('#1e1714')); repaint(c, /Hand/i, (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255; return hex('#f2c8a0').map((x) => Math.min(255, x * (0.7 + 0.4 * l))); });
    repaint(c, /hair|acc/i, (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, h = hex(hairC); return h.map((x) => Math.min(255, x * (0.55 + 0.8 * l))); });
    jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide; c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
    const bb = new THREE.Box3().setFromObject(c.root); const hgt = (bb.max.y - bb.min.y) / S; c.K = qn('ch', 1.8) / hgt; console.warn('lawyer native height', hgt.toFixed(3), 'K', c.K.toFixed(3));
    return c;
  };
  W.blue = mk('#24418f', '#17161c'); W.red = mk('#8e1f2c', '#b9bcc6');
  // props on the chest (in the torso's frame, from the rest pose's torso box): blue's red tie; maroon's white cravat. Blue's spiky hair on the head.
  for (const c of [W.blue, W.red]) {
    rs(c); c.root.position.set(0, 0, 0); c.root.rotation.y = 0; c.root.updateMatrixWorld(true);
    const tb = new THREE.Box3(); c.torso.traverse((o) => { if (o.isMesh && /UpperTorso/i.test(o.material?.name || '')) tb.expandByObject(o); });
    if (tb.isEmpty()) c.torso.traverse((o) => { if (o.isMesh) tb.expandByObject(o); });
    const top = tb.max.y, front = tb.max.z, cx = (tb.min.x + tb.max.x) / 2, sz = tb.getSize(v3()); console.warn('torso box', JSON.stringify(sz.clone().divideScalar(S)));
    const holder = new THREE.Group(); holder.position.copy(c.torso.worldToLocal(v3(cx, top, front))); const ws = c.torso.getWorldScale(v3()).x; holder.scale.setScalar(1 / ws); c.torso.add(holder);
    if (c === W.blue) {
      const tm = new THREE.MeshStandardMaterial({ color: '#c8202a', roughness: 0.45 });
      const knot = new THREE.Mesh(new THREE.BoxGeometry(0.06 * S, 0.055 * S, 0.03 * S), tm); knot.position.set(0, -0.06 * S, 0.012 * S);
      const shp = new THREE.Shape(); shp.moveTo(-0.028, 0); shp.lineTo(0.028, 0); shp.lineTo(0.045, -0.34); shp.lineTo(0, -0.39); shp.lineTo(-0.045, -0.34); shp.closePath();
      const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(shp, { depth: 0.012, bevelEnabled: false }), tm); blade.scale.setScalar(S); blade.position.set(0, -0.085 * S, 0.004 * S); blade.rotation.x = -0.06;
      const shirtM = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.6 }); const vee = new THREE.Mesh(new THREE.CircleGeometry(0.085 * S, 3), shirtM); vee.rotation.z = -PI / 2; vee.position.set(0, -0.07 * S, 0.002 * S); vee.scale.set(1, 0.8, 1);
      for (const m of [knot, blade, vee]) { m.castShadow = true; holder.add(m); } W.blueTie = holder;
    } else {
      const cm = new THREE.MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.55 });
      const jab = (w, h) => { const sp = new THREE.Shape(); sp.moveTo(-0.03, 0); sp.lineTo(0.03, 0); sp.quadraticCurveTo(w * 0.6, -h * 0.5, w / 2, -h); for (let k = 0; k < 5; k++) { const x0 = w / 2 - (k + 1) * w / 5; sp.quadraticCurveTo(x0 + w / 10, -h - 0.035, x0, -h); } sp.quadraticCurveTo(-w * 0.6, -h * 0.5, -0.03, 0); const g = new THREE.ExtrudeGeometry(sp, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 }); return g; };
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045 * S, 16, 10), cm); knot.scale.set(1.2, 0.8, 0.7); knot.position.set(0, -0.05 * S, 0.03 * S); holder.add(knot);
      for (const [w, h, y, z, rx] of [[0.17, 0.2, -0.07, 0.02, -0.12], [0.13, 0.16, -0.09, 0.04, -0.2]]) { const m = new THREE.Mesh(jab(w, h), cm); m.scale.setScalar(S); m.position.set(0, y * S, z * S); m.rotation.x = rx; m.castShadow = true; holder.add(m); }
      W.redCravat = holder;
    }
    // the head: blue's spikes (swept back cones) on the head bone
    if (c === W.blue) {
      const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && o.visible) hb.expandByObject(o); });
      const hc = c.head.worldToLocal(hb.getCenter(v3())), hs = hb.getSize(v3()), sc = 1 / c.head.getWorldScale(v3()).x;
      const hm = new THREE.MeshStandardMaterial({ color: '#17161c', roughness: 0.5 }); const hg = new THREE.Group(); hg.position.copy(hc); c.head.add(hg);
      const R0 = hs.x * sc * 0.5;
      for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.3, sp = new THREE.Mesh(new THREE.ConeGeometry(R0 * 0.36, R0 * 1.7, 8), hm); sp.position.set(Math.sin(a) * R0 * 0.6, hs.y * sc * 0.42, -R0 * 0.25 - Math.cos(a) * R0 * 0.1); sp.rotation.set(-1.05, 0, -a * 0.6); sp.castShadow = true; hg.add(sp); }
      W.blueHair = hg;
    }
  }
  W.rim = new THREE.DirectionalLight('#ffb878', 1.5); scene.add(W.rim, W.rim.target);
  // a warm fill near the cast (the low sun's bounce off the sand)
  { const l = new THREE.PointLight('#ffc38a', qn('fill', 14), 9 * S, 1.6); l.position.copy(M(0, 0.6, 9)); scene.add(l); }
  { const l = new THREE.PointLight('#ffd09a', 30, 9 * S, 1.4); l.position.copy(W.RO).add(M(0.5, 4, 3)); scene.add(l); }
  window.__ep1019 = { W, THREE, ctx };
  return expose(ctx, renderAt, 10.6, {});
}
