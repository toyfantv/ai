// OddTilt remake: "How you invented the hair dryer!" (YouTube Short iqYMWndyHQI), 31.2 s, 9:16, on the reference's own audio.
// A sunny pool deck. Your friend is wet; you blow on him and pass out (blue); you fan him; your arm tires; you build a motor
// with blades; the cold air is too slow, so you add a heating coil; the hot air goes everywhere, so you add a shell and a
// nozzle; he puts his hand over the nozzle and it burns off; you add a thermal cut-off; now you don't have to blow him.
// Colour vs monochrome (engine/colormono.js, the shared pass): the world drops to grey around you when you pass out (you
// stay blue), a grey freeze-frame on "Clever!" with only the fan in colour, a cold blue world under the cold air until
// colour bursts out of the heating coil, a grey world around the burning hand, an x-ray grey world around the cut-away
// dryer, then colour bursts back out of the dryer on the payoff.
// AAA VFX (engine/vfxkit): lightning round the motor, an energy beam for the directed airflow, heat haze, shockwaves and
// two impact frames (the fall, the burn). Set kit: engine/dryer721.js (Polyfork pool set + the code-built dryer stages).
// Timings: build/ep721/timeline.json (tools/ep721/prep.py: the reference's word times).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF721, poolSet, device, streaks, drips, flames } from '../engine/dryer721.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const YOU = 'farm_grayson', PAL = 'farm_lt_teddy';
const ENV = { ...DAY, ...P({ top: '#4f95e6', horizon: '#cfe6f7', haze: '#d8e9f2', sunColor: '#fff1da', hemiSky: '#d9ecff', hemiGround: '#cbbba2' }),
  sunDir: v3(0.45, 0.72, 0.52), sunI: 3.0, sunDisc: 0, hemiI: 1.0, amb: 0.22, envI: 0.5, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.14, contrast: 1.03,
  clarity: 0.3, bounce: 0.45, fogNear: 300, fogFar: 1500, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep711) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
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
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  return { hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS, foot: c.hipY * QS - (c.J.thigh + c.J.shin) * QS };
}
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph);
  const a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  const a = Math.abs(a0), k = k0;
  c.hips.position.y = (m.foot + m.thigh * Math.cos(a) + m.shin * Math.cos(k - a) + Math.abs(Math.cos(ph)) * amp * 0.12) / QS;
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
// a local point on the avatar: x toward its arms[s] side (sgn of that arm's local x), y up, z forward
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
async function retex(c, rule) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (seen.has(m) || !m.map) continue; seen.add(m);
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; m.userData.src = src; const fn = rule(src); if (!fn) return;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
      for (let i = 0; i < a.length; i += 4) { const r = fn(a[i], a[i + 1], a[i + 2]); if (r) { a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2]; } }
      g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = m.map.colorSpace; t2.flipY = m.map.flipY; t2.wrapS = m.map.wrapS; t2.wrapT = m.map.wrapT; t2.anisotropy = 8;
      if (m.emissiveMap === m.map) m.emissiveMap = t2; m.map = t2; m.needsUpdate = true;
    })()); } });
  await Promise.all(jobs);
}
const lum = (r, g, b) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
const isSkin = (r, g, b) => r > 120 && r > g * 1.08 && g > b * 1.02 && r - b > 30;

// ---- the timeline (seconds; the reference's word times) ----
const T = {
  walkIn: [0.25, 1.05], lean: [1.16, 1.45], blow: [1.45, 2.1],
  blue: [2.2, 2.5], fall: [2.52, 2.95], land: 2.95,
  fanCut: 3.1, wave: [3.3, 5.0], freeze: [5.02, 5.86], freezeT: 4.63, tired: [5.86, 7.45],
  insert1: 7.48, motorIn: [7.95, 8.32], bladesIn: [8.45, 8.82], zap: [9.42, 9.95], spin0: 9.78, blowAir: 10.08,
  cold: 11.42, coldIn: [11.5, 11.85], insert2: 14.28, coilIn: [14.95, 15.3], heat: [15.35, 15.95], burst: [15.84, 16.32],
  genius: 16.92, every: 17.88, hotOut: [18.2, 19.55], insert3: 19.58, shellIn: [20.15, 20.55], nozzleIn: [20.62, 21.0], direct: 21.26,
  block: 22.7, raise: [23.55, 23.95], handGlow: [24.25, 24.86], burn: 24.86, handOff: 25.3, insert4: 26.08, cutoffIn: [26.6, 26.95],
  overheat: [28.15, 28.9], shut: 28.94, payoff: 29.18, end: 31.2,
};
const Y0 = v3(-3.1, 0, 0), F0 = v3(3.1, 0, 0);   // you face +x, he faces -x
const BALL0 = v3(10.5, 0, 6.5);

// blade angle: still, then spinning up at "motor", slowing on the cut-off
function spinAt(t) {
  const w = 38, r = 0.45, x = Math.min(t, T.shut) - T.spin0;
  if (x <= 0) return 0;
  let a = x < r ? w * x * x / (2 * r) : w * (x - r / 2);
  if (t > T.shut) { const d = 0.9, y = Math.min(t - T.shut, d); a += w * d / 3 * (1 - (1 - y / d) ** 3); }
  return a;
}
// what the dryer is at t
function devState(t) {
  const st = { fan: t < T.insert1 + 0.35, cord: false };
  if (t >= T.insert1 + 0.35) Object.assign(st, { motor: t > T.motorIn[0], blades: t > T.bladesIn[0], motorIn: (t - T.motorIn[0]) / (T.motorIn[1] - T.motorIn[0]), bladesIn: (t - T.bladesIn[0]) / (T.bladesIn[1] - T.bladesIn[0]) });
  st.spin = spinAt(t);
  if (t > T.coilIn[0]) Object.assign(st, { coil: true, coilIn: (t - T.coilIn[0]) / (T.coilIn[1] - T.coilIn[0]) });
  if (t > T.shellIn[0]) Object.assign(st, { shell: true, shellIn: (t - T.shellIn[0]) / (T.shellIn[1] - T.shellIn[0]) });
  if (t > T.nozzleIn[0]) Object.assign(st, { nozzle: true, nozzleIn: (t - T.nozzleIn[0]) / (T.nozzleIn[1] - T.nozzleIn[0]) });
  if (t > T.cutoffIn[0]) Object.assign(st, { cutoff: true, cutoffIn: (t - T.cutoffIn[0]) / (T.cutoffIn[1] - T.cutoffIn[0]) });
  st.cut = t >= T.insert4 && t < T.payoff;
  let heat = t < T.heat[0] ? 0 : smooth(T.heat[0], T.heat[1], t);
  if (t > T.burn && t < T.insert4) heat = 1.25;
  if (t > T.overheat[0]) heat = t < T.shut ? lerp(1, 1.9, smooth(T.overheat[0], T.overheat[1], t)) : t < T.payoff ? 1.9 * Math.exp(-(t - T.shut) * 5) : 0.85;
  st.heat = heat;
  st.led = t < T.overheat[0] + 0.45 ? 'green' : t < T.payoff ? 'red' : 'green';
  return st;
}

// ---- poses ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true;
  let fc = 'neutral', look = H(W.pal) || null, k1 = 0, aim = null, hold = null;
  const fH = () => H(W.pal);
  if (t < T.fanCut) {                                   // A-C: walks in, leans in, blows; goes blue; falls back stiff
    const wi = smooth(T.walkIn[0], T.walkIn[1], t), lean = smooth(T.lean[0], T.lean[1], t) * (1 - smooth(T.blue[0], T.blue[1], t));
    const x = lerp(-10, Y0.x, wi) + 1.1 * lean;
    place(c, v3(x, 0, 0), Math.PI / 2);
    legs(c, wi < 1 ? (t - T.walkIn[0]) * 9 : 0, wi > 0 && wi < 1 ? 0.55 : 0, 0);
    c.torso.rotation.x = 0.32 * lean;
    const puff = t > T.blow[0] && t < T.blow[1];
    fc = t < T.lean[0] ? 'neutral' : puff ? 'focused' : t < T.blue[0] ? 'focused' : 'sleepy';
    // passing out: stiff, back, onto the deck (root tips about the heels)
    const f = easeInOut(clamp((t - T.fall[0]) / (T.fall[1] - T.fall[0])));
    const bounce = t > T.land ? Math.exp(-(t - T.land) * 9) * Math.abs(Math.sin((t - T.land) * 18)) * 0.12 : 0;
    if (t > T.fall[0]) { c.root.rotation.x = -(Math.PI / 2 - 0.04) * (f ** 1.6) + bounce; c.root.position.y = 0.42 * f; c.root.position.x -= 0.4 * f; }
    for (const s of [0, 1]) { const out = smooth(T.blue[0], T.blue[1], t); c.arms[s].rotation.z = (0.12 + 0.35 * out) * c.sx[s]; }
    look = t < T.walkIn[1] ? v3(10, 4.5, 0) : fH();
    if (t > T.blue[0]) look = null;
  } else if (t < T.insert1) {                           // D-F: fanning him, then tired
    place(c, Y0.clone(), Math.PI / 2 - 0.12); legs(c, 0, 0, 0);
    const tired = smooth(T.tired[0], T.tired[1] - 0.4, t);
    const amp = lerp(1, 0.35, tired), sp = lerp(13, 6, tired);
    const w = Math.sin((t - T.wave[0]) * sp) * amp * smooth(T.wave[0] - 0.15, T.wave[0] + 0.1, t);
    hold = side(c, 1, 0.45 + 0.38 * w, lerp(4.0, 2.9, tired), lerp(2.1, 1.7, tired));
    reach(c, 1, hold, v3(c.sx[1] * 0.5, -1, 0)); k1 = 1;
    c.arms[0].rotation.z = 0.12 * c.sx[0];
    c.torso.rotation.x = 0.05 + 0.16 * tired; c.torso.rotation.z = 0.05 * w;
    aim = fH().add(v3(0, -0.2, 0)); W.fanWave = w;
    fc = t < T.tired[0] ? 'happy' : t < T.tired[0] + 0.5 ? 'focused' : 'sleepy';
  } else {                                               // G-O: holds the invention out at him
    place(c, Y0.clone(), Math.PI / 2 - 0.1); legs(c, 0, 0, 0);
    let swing = 0;
    if (t > T.hotOut[0] && t < T.insert3) swing = Math.sin((t - T.hotOut[0]) * 7.5) * 0.9 * smooth(T.hotOut[0], T.hotOut[0] + 0.3, t) * (1 - smooth(19.3, 19.55, t));
    hold = side(c, 1, 0.55, 3.75 + 0.35 * Math.sin(swing * 2), 2.15);
    reach(c, 1, hold, v3(c.sx[1] * 0.5, -1, 0)); k1 = 1;
    c.arms[0].rotation.z = 0.12 * c.sx[0];
    aim = fH().add(v3(0, -0.25, 0));
    if (t > T.direct - 0.3 && t < T.block) aim = fH().add(v3(0, 0.1, 0));
    if (swing) aim.add(v3(0, 3.0 * Math.sin(swing * 1.7), 6 * Math.sin(swing)));
    if (t > T.block && t < T.insert4) aim = fH().add(v3(0, -0.4, 0));
    fc = t < T.zap[0] ? 'focused' : t < T.cold ? 'happy' : t < T.insert2 ? 'nervous' : t < T.genius ? 'focused' : t < T.every ? 'smug' : t < T.insert3 ? 'shocked'
      : t < T.block ? 'smug' : t < T.burn ? 'neutral' : t < T.insert4 ? 'shocked' : t < T.payoff ? 'focused' : 'smug';
  }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.2, { closed: fc === 'sleepy' && t > T.blue[0] && t < T.fanCut });
  // the dryer in the right hand
  const dv = W.dev;
  dv.visible = t > T.fanCut;
  if (dv.visible && k1) {
    c.root.updateMatrixWorld(true);
    const hp = c.elbow[1].localToWorld(v3(0, -c.J.fa * 0.93, 0));
    dv.position.copy(hp).add(v3(0, 0.42, 0));
    dv.lookAt(aim.clone().setY(lerp(dv.position.y, aim.y, 0.5)));
    if (t < T.insert1) dv.rotateY(0.55 * (W.fanWave || 0));
    dv.set(devState(t));
  }
}
function posePal(t) {
  const c = W.pal; rs(c); c.root.visible = true;
  const hand = W.palHand;
  let fc = 'neutral', look = H(W.you), x = F0.x, shiver = 0;
  place(c, F0.clone(), -Math.PI / 2);
  legs(c, 0, 0, 0);
  // arms: down by default, a little out (wet)
  let a0 = null, a1 = null;
  if (t < T.blow[0]) fc = 'bored';
  else if (t < T.fanCut) fc = t < T.blue[0] ? 'skeptic' : 'surprised';
  else if (t < T.insert1) fc = t < T.freeze[0] ? 'smirk' : 'neutral';
  else if (t < T.cold) fc = t < T.blowAir ? 'neutral' : 'happy';
  else if (t < T.genius) {                               // cold: hugs himself, shivers
    shiver = smooth(T.coldIn[0], T.coldIn[1], t) * (1 - smooth(T.burst[0], T.burst[1], t));
    if (shiver > 0.02) { a0 = side(c, 1, lerp(-1.6, 0.55, shiver), lerp(2.6, 4.0, shiver), lerp(0.2, 0.75, shiver)); a1 = side(c, 0, lerp(-1.6, 0.55, shiver), lerp(2.6, 4.0, shiver), lerp(0.2, 0.75, shiver)); }
    fc = shiver > 0.3 ? 'nervous' : 'neutral';
  } else if (t < T.every) fc = 'grin';
  else if (t < T.direct) { fc = t < T.insert3 ? 'shocked' : 'nervous'; if (t < T.insert3) { const duck = smooth(T.hotOut[0], T.hotOut[0] + 0.3, t) * (1 - smooth(19.2, 19.55, t)); c.torso.rotation.x = 0.35 * duck; legs(c, 0, 0, 0.25 * duck); a0 = side(c, 0, 0.9, 5.2, 0.9); a1 = side(c, 1, 0.9, 5.2, 0.9); } }
  else if (t < T.block) fc = 'happy';
  else if (t < T.insert4) {                              // blocks the nozzle with his hand; it burns; it comes off
    const step = smooth(23.15, 23.5, t); c.root.position.x -= 0.85 * step; legs(c, (t - 23.15) * 9, step > 0 && step < 1 ? 0.4 : 0, 0);
    const r = smooth(T.raise[0], T.raise[1], t), off = t > T.handOff;
    const tip = W.dev.tip();
    const pull = smooth(T.handOff - 0.05, T.handOff + 0.3, t);
    const tgt = lp3(side(c, W.hs, 1.4, 2.6, 0.3), tip.clone().add(v3(0.3, -0.2, 0)), r * (1 - pull));
    if (r > 0.01 || pull > 0) { if (W.hs) a1 = tgt; else a0 = tgt; }
    if (pull > 0) { const up = side(c, W.hs, 1.0, 4.3, 1.4); if (W.hs) a1 = lp3(a1, up, pull); else a0 = lp3(a0, up, pull); }
    fc = t < T.raise[0] ? 'happy' : t < T.handGlow[0] ? 'smug' : t < T.burn ? 'nervous' : 'scream';
    look = t < T.burn ? tip : off ? W.handFall.position.clone() : tip;
    void off;
  } else {
    // the payoff: dry and happy, the stump held up, the other fist up
    const up = smooth(T.payoff + 0.3, T.payoff + 0.7, t);
    const stump = side(c, W.hs, 1.3, 3.2, 1.0), fist = side(c, 1 - W.hs, 1.2, 5.6, 0.8);
    const low = side(c, 1 - W.hs, 1.4, 2.6, 0.3);
    if (W.hs) { a1 = stump; a0 = lp3(low, fist, up); } else { a0 = stump; a1 = lp3(low, fist, up); }
    fc = t < 30.4 ? 'happy' : 'laugh';
  }
  for (const s of [0, 1]) { const tg = s ? a1 : a0; if (tg) reach(c, s, tg, v3(0, -1, 0.6)); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (shiver > 0) { c.root.position.x += 0.035 * shiver * Math.sin(t * 70); c.torso.rotation.z = 0.03 * shiver * Math.sin(t * 53); }
  void x;
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.6);
  // the hand: glowing, then gone (the stump), the fallen one burns on the deck
  const glow = smooth(T.handGlow[0], T.burn, t);
  if (hand.mat) { hand.mat.emissive.copy(W.handEm0).lerp(new THREE.Color('#ff3a10'), t < T.insert4 ? glow : 0); hand.mat.emissiveIntensity = lerp(W.handEi0, 2.2, t < T.insert4 ? glow : 0); }
  hand.mesh.visible = t < T.handOff;
}

// ---- the dropped hand, the ball, the parasol, the drips ----
function propsAt(t) {
  // the fallen hand: leaves the wrist at handOff, drops to the deck, keeps burning (from the same arm's pose at handOff)
  const hf = W.handFall;
  hf.visible = t >= T.handOff && t < T.payoff;
  if (hf.visible) {
    const a = t - T.handOff, p0 = W.handOffPos, land = Math.sqrt(2 * (p0.y - 0.25) / 32);
    const ta = Math.min(a, land);
    hf.position.set(p0.x + 1.6 * ta, Math.max(0.25, p0.y + 2.0 * ta - 16 * ta * ta), p0.z + 0.8 * ta);
    hf.quaternion.copy(W.handOffQ); hf.rotateX(Math.min(a, land) * 9);
    if (a > land) hf.position.y = 0.25 + Math.exp(-(a - land) * 10) * Math.abs(Math.sin((a - land) * 16)) * 0.25;
  }
  // the beach ball: blown off into the pool by the hot air
  const b = W.set.ball, bu = smooth(T.hotOut[0] + 0.15, T.hotOut[1] - 0.2, t), r = 1.05;
  const bp = lp3(BALL0, v3(14, 0, -16), bu); bp.y = r + Math.sin(bu * Math.PI * 3) ** 2 * 1.4 * (1 - bu) - (bu > 0.85 ? (bu - 0.85) / 0.15 * 1.3 : 0);
  b.position.copy(bp); b.rotation.set(-bu * 14, 0, bu * 6);
  // the near parasol rocks in the hot gusts
  const g = smooth(T.hotOut[0], T.hotOut[0] + 0.2, t) * (1 - smooth(T.hotOut[1] - 0.2, T.hotOut[1] + 0.3, t));
  W.set.nearPar.rotation.set(0.25 * g * Math.sin(t * 9), 0, -0.3 * g * (0.6 + 0.4 * Math.sin(t * 6)));
  W.set.flamingo.position.y = W.set.waterY - 0.3 + 0.08 * Math.sin(t * 1.6); W.set.flamingo.rotation.y = 0.6 + 0.1 * Math.sin(t * 0.5);
  W.set.ring.position.y = W.set.waterY + 0.06 * Math.sin(t * 1.9 + 1);
  W.puddle.scale.setScalar(lerp(1, 0.25, smooth(T.genius, T.direct + 1.0, t)));
  W.puddle.material.opacity = 0.32 * (1 - smooth(T.direct, T.block, t));
}
// drips off the wet friend (until the hot air dries him), steam as he dries, smoke from the burn
function particles(t) {
  const R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
  const dl = [], c = W.pal;
  const spots = [[1.35, 2.7, 0.1], [-1.35, 2.7, 0.1], [0.9, 4.9, 0.4], [-0.9, 4.9, 0.4], [0.6, 2.3, 0.4], [-0.6, 2.3, 0.4], [0.2, 6.6, 0.6], [0, 4.0, 0.75]];
  const dryAt = T.genius + 0.6;
  for (let k = Math.ceil(Math.max(0, t - 0.8) * 12); k <= Math.floor(Math.min(t, dryAt) * 12); k++) {
    const t0 = k / 12, sp = spots[k % spots.length];
    const p = c.root.localToWorld(v3(sp[0] * c.sx[0], sp[1], sp[2])).add(v3((R(k) - 0.5) * 0.3, 0, (R(k + 3) - 0.5) * 0.3));
    dl.push({ t0, pos: p, vel: v3((R(k + 1) - 0.5) * 0.4, 0, (R(k + 2) - 0.5) * 0.4), dur: 0.8 });
  }
  W.drips.set(t, dl);
  const sl = [];
  const emit = (t0, t1, rate, fn) => { const a = Math.max(t0, t - 3.0), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) sl.push(fn(k / rate, k)); };
  // the fall: dust
  for (let j = 0; j < 9; j++) sl.push({ t0: T.land, pos: v3(Y0.x - 3.5 + j * 0.25, 0.3, (j % 3 - 1) * 1.3), vel: v3(Math.cos(j * 0.7) * 5, 1.2, Math.sin(j * 0.7) * 5), size: 1.6, dur: 1.0, color: '#efe6d8', alpha: 0.55 });
  // steam off him in the hot air
  emit(T.genius, T.block, 9, (t0, k) => ({ t0, pos: H(c).add(v3((R(k) - 0.5) * 1.4, -0.3 - R(k + 1) * 2.4, (R(k + 2) - 0.5) * 1.2)), vel: v3((R(k + 3) - 0.5), 1.0, (R(k + 4) - 0.5)), rise: 2.0, size: 0.9, grow: 1.8, dur: 1.4, color: '#ffffff', alpha: 0.35 }));
  // the burn: smoke off the hand, then off the stump and the fallen hand
  emit(T.burn - 0.3, T.payoff, 14, (t0, k) => { const onHand = t0 < T.handOff; const p = onHand ? W.palHandPos(t0) : (k % 2 ? W.handFallAt(t0) : W.stumpAt(t0)); return { t0, pos: p.clone().add(v3((R(k) - 0.5) * 0.3, 0.3, (R(k + 1) - 0.5) * 0.3)), vel: v3((R(k + 2) - 0.5) * 0.8, 1.6, (R(k + 3) - 0.5) * 0.8), rise: 1.6, size: 0.8, grow: 2.4, dur: 1.6, color: '#3d3936', alpha: 0.55 }; });
  W.smoke.set(t, sl);
}
// streaks: the air at each stage
function air(t, cam) {
  const R = (i) => { const s = Math.sin(i * 57.3 + 1.7) * 23421.6; return s - Math.floor(s); };
  const list = [], dv = W.dev;
  const emit = (t0, t1, rate, fn) => { const a = Math.max(t0, t - 1.2), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) list.push(s); } };
  const toward = (a, b) => b.clone().sub(a).normalize();
  const fH = H(W.pal);
  // B: your breath
  emit(T.blow[0], T.blow[1], 22, (t0, k) => { const m = H(W.you).add(v3(0.75, -0.25, 0)); const d = toward(m, fH.clone().add(v3(0, (R(k) - 0.5) * 1.2, (R(k + 1) - 0.5) * 1.2))); return { t0, from: m.clone().add(v3(0, (R(k + 2) - 0.5) * 0.3, (R(k + 3) - 0.5) * 0.3)), dir: d, speed: 9, len: 1.4, width: 0.09, dur: 0.55, color: '#ffffff', alpha: 0.85 }; });
  // D: the fan's gusts (a pulse each stroke)
  emit(T.wave[0], T.tired[1], 16, (t0, k) => { if (t0 > T.freeze[0] && t0 < T.freeze[1]) return null; const tired = smooth(T.tired[0], T.tired[1] - 0.4, t0); if (R(k + 9) < tired * 0.75) return null; const o = W.devAt(t0, 1.0); return { t0, from: o.clone().add(v3(0, (R(k) - 0.3) * 1.4, (R(k + 1) - 0.5) * 1.4)), dir: toward(o, fH).add(v3(0, (R(k + 2) - 0.5) * 0.15, (R(k + 3) - 0.5) * 0.2)).normalize(), speed: 10, len: 1.8, width: 0.1, dur: 0.5, color: '#ffffff', alpha: 0.8 }; });
  // G-H: cold air (white, then icy blue)
  emit(T.blowAir, T.burst[0], 26, (t0, k) => { const o = W.devAt(t0, 0.9), cold = t0 > T.cold; return { t0, from: o.clone().add(v3(0, (R(k) - 0.5) * 0.7, (R(k + 1) - 0.5) * 0.7)), dir: toward(o, fH.clone().add(v3(0, (R(k + 2) - 0.6) * 2.2, (R(k + 3) - 0.5) * 2.2))), speed: 13, len: 2.2, width: 0.1, dur: 0.55, color: cold ? '#bfe6ff' : '#ffffff', alpha: cold ? 1.0 : 0.85 }; });
  // I-J: hot air (orange)
  emit(T.burst[0], T.every, 26, (t0, k) => { const o = W.devAt(t0, 1.45); return { t0, from: o.clone().add(v3(0, (R(k) - 0.5) * 0.7, (R(k + 1) - 0.5) * 0.7)), dir: toward(o, fH.clone().add(v3(0, (R(k + 2) - 0.6) * 2.0, (R(k + 3) - 0.5) * 2.0))), speed: 13, len: 2.4, width: 0.12, dur: 0.55, color: k % 3 ? '#ff9a3a' : '#ffd070', alpha: 1.0, wob: 0.15 }; });
  // K: everywhere
  emit(T.every, T.insert3, 70, (t0, k) => { const o = W.devAt(t0, 1.45); const a = R(k) * Math.PI * 2, e = (R(k + 1) - 0.4) * 1.4; return { t0, from: o, dir: v3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)), speed: 18, len: 5.0, width: 0.3, dur: 0.8, color: k % 3 ? '#ff8a2a' : '#ffd070', alpha: 1.0, wob: 0.3 }; });
  // L-M: the directed jet (narrow), then into his hand
  emit(T.nozzleIn[1], T.burn, 22, (t0, k) => { const o = W.devAt(t0, 2.8); const tgt = t0 < T.raise[1] ? fH : o.clone().add(dv.getWorldDirection(v3()).multiplyScalar(0.6)); return { t0, from: o.clone().add(v3(0, (R(k) - 0.5) * 0.2, (R(k + 1) - 0.5) * 0.2)), dir: toward(o, tgt), speed: 14, len: 1.8, width: 0.09, dur: t0 < T.raise[1] ? 0.45 : 0.12, color: k % 2 ? '#ffb050' : '#ffe0a0', alpha: 1.0 }; });
  // O: gentle warm air
  emit(T.payoff + 0.3, T.end, 14, (t0, k) => { const o = W.devAt(t0, 2.8); return { t0, from: o.clone().add(v3(0, (R(k) - 0.5) * 0.3, (R(k + 1) - 0.5) * 0.3)), dir: toward(o, fH.clone().add(v3(0, (R(k + 2) - 0.5) * 1.2, (R(k + 3) - 0.5) * 1.2))), speed: 10, len: 1.6, width: 0.09, dur: 0.6, color: '#ffc070', alpha: 0.8 }; });
  W.air.set(t, list, cam);
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const D = () => W.dev.position.clone();
  const F = F0, Y = Y0;
  // A: him, wet, a slow push in; you walk in on the left
  add('wet', 0, (u) => ({ pos: v3(F.x - 8.5 + u * 0.8, 4.7, 8.5 - u * 1.0), look: v3(F.x - 1.0, 3.5, 0), fov: 54 }));
  // B: side two-shot, you blow on him
  add('blow', 1.12, (u) => ({ pos: v3(0.6, 4.3, 15.5 - u * 0.6), look: v3(0.6, 3.6, 0), fov: 52 }));
  // C: wider, lower: you go blue and fall flat (world grey, you blue)
  add('pass', 2.12, (u) => ({ pos: v3(-1.2, 3.2, 17.5 - u * 0.8), look: v3(-2.0, 2.6, 0), fov: 56 }));
  // D: over your shoulder, the fan
  add('fan', 3.1, (u) => ({ pos: v3(Y.x - 3.6 + u * 0.4, 5.6, 5.4), look: v3(F.x - 0.6, 3.9, 0), fov: 50 }));
  // E: "Clever!": a grey freeze, only the fan in colour, a push in
  add('clever', T.freeze[0], (u) => ({ pos: v3(0.5, 4.9, 13.5 - u * 1.8), look: v3(0.5, 4.0, 0), fov: 52 }));
  // F: you, tired arm (front three-quarter)
  add('tired', T.tired[0], (u) => ({ pos: v3(Y.x + 7.5, 4.6, 6.5 - u * 0.6), look: v3(Y.x + 0.4, 3.6, 0), fov: 50 }));
  // G1: the insert: the motor, the blades, the spark
  add('motor', T.insert1, (u) => { const d = D(); return { pos: d.clone().add(v3(3.2 + u * 0.4, 1.6, 9.6 - u * 0.8)), look: d.clone().add(v3(0.7, 0.5, 0)), fov: 34 }; });
  // G2: wide two-shot: it blows on him
  add('blowair', T.blowAir, (u) => ({ pos: v3(0.2, 4.5, 16.5 - u * 0.5), look: v3(0.2, 3.6, 0), fov: 52 }));
  // H: him, cold, shivering (a blue world)
  add('cold', T.cold, (u) => ({ pos: v3(F.x - 6.4 + u * 0.8, 4.6, 6.2 - u * 0.5), look: v3(F.x, 3.9, 0), fov: 48 }));
  // I: the insert: the heating coil (colour bursts out of it)
  add('heat', T.insert2, (u) => { const d = D(); return { pos: d.clone().add(v3(4.2 - u * 0.4, 1.5, 9.0 - u * 0.6)), look: d.clone().add(v3(0.9, 0.55, 0)), fov: 34 }; });
  // J: him, warm: "Genius!"
  add('genius', T.genius, (u) => ({ pos: v3(F.x - 5.8 + u * 0.4, 4.7, 5.4), look: v3(F.x, 4.0, 0), fov: 46 }));
  // K: high and wide: hot air everywhere
  add('every', T.every, (u) => ({ pos: v3(2.5, 10.5 - u * 0.8, 25 - u * 1.5), look: v3(1.5, 3.0, -2), fov: 54 }));
  // L1: the insert: the shell and the nozzle
  add('nozzle', T.insert3, (u) => { const d = D(); return { pos: d.clone().add(v3(2.0 + u * 0.6, 1.8, 10.6 - u * 0.6)), look: d.clone().add(v3(1.1, 0.5, 0)), fov: 34 }; });
  // L2: side: the jet straight to his head
  add('direct', T.direct, (u) => ({ pos: v3(0.6, 4.7, 12.5 - u * 0.6), look: v3(0.6, 4.1, 0), fov: 46 }));
  // M: his hand over the nozzle, the burn
  add('block', T.block, (u, t) => { const k = smooth(T.burn - 0.1, T.burn + 0.3, t); return { pos: v3(F.x - 1.0, 4.9, 11.0 - u * 0.8 + k * 1.4), look: v3(F.x - 1.3, 3.8, 0), fov: 46 + 4 * k }; });
  // N: the insert: x-ray, the thermal cut-off (a grey world, the dryer in colour)
  add('xray', T.insert4, (u) => { const d = D(); return { pos: d.clone().add(v3(1.8 + u * 0.3, 1.8, 10.0 - u * 0.8)), look: d.clone().add(v3(1.0, 0.5, 0)), fov: 34 }; });
  // O: the payoff: colour bursts back out of the dryer, two-shot, a slow pull back
  add('payoff', T.payoff, (u) => ({ pos: v3(0.3, 4.6 + u * 0.4, 14.0 + u * 2.0), look: v3(0.3, 3.8, 0), fov: 52 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome, per moment ----
function colourAt(t) {
  const cm = W.cm;
  // C: you pass out: the world goes grey, you stay in colour (blue)
  if (t >= 2.36 && t < T.fanCut) return cm.set({ mono: smooth(2.36, 2.5, t), contrast: 1.25, only: [W.you.root], keepSat: 1.25 });
  // E: "Clever!": a grey freeze-frame, the fan in colour
  if (t >= T.freeze[0] && t < T.freeze[1]) return cm.set({ mono: 1, contrast: 1.3, only: [W.dev], keepSat: 1.35 });
  // H-I: the cold air: a cold blue world; colour bursts out of the heating coil
  if (t >= T.coldIn[0] && t < T.burst[1]) {
    const b = t >= T.burst[0] ? { at: W.dev.coilWorld(), r: 1.45 * easeOut(clamp((t - T.burst[0]) / (T.burst[1] - T.burst[0]))), soft: 0.12, ring: 0.45, ringColour: '#ffb060' } : undefined;
    return cm.set({ mono: smooth(T.coldIn[0], T.coldIn[1], t), tint: '#7fb6ff', tintAmt: 0.85, contrast: 1.15, keepAmt: t >= T.insert2 ? 1 : 0, only: t >= T.insert2 ? [W.dev] : [], burst: b });
  }
  // M: the burn: grey, the fire and the hand in colour
  if (t >= T.burn && t < T.insert4) return cm.set({ mono: smooth(T.burn, T.burn + 0.06, t), contrast: 1.3, only: [W.fire, W.fire2, W.handFall, W.palHandMesh, W.dev], keepSat: 1.3 });
  // N-O: the x-ray: grey, the dryer in colour; then colour bursts back from the dryer on the payoff
  if (t >= T.insert4 + 0.05 && t < T.payoff + 0.6) {
    const b = t >= T.payoff ? { at: W.dev.tip(), r: 1.6 * easeOut(clamp((t - T.payoff) / 0.5)), soft: 0.12, ring: 0.35, ringColour: '#ffd890' } : undefined;
    return cm.set({ mono: smooth(T.insert4 + 0.05, T.insert4 + 0.25, t), contrast: 1.2, only: [W.dev], keepSat: 1.3, burst: b });
  }
  return cm.set({ mono: 0 });
}

function vfx(t, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  // impact frames: the fall (2 frames at 60 fps), the burn (3 frames)
  if (t >= T.land && t < T.land + 0.034) { im.uImpactMode.value = 1; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, v3(Y0.x - 3, 1, 0), cam); }
  if (t >= T.burn && t < T.burn + 0.034) { im.uImpactMode.value = 3; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, W.dev.tip(), cam); }
  // shockwaves
  const sw = (t0, d, s, at) => { const p = K.remap(t, t0, t0 + d); if (p > 0 && p < 1) { im.uShockwaveProgress.value = p; im.uShockwaveStrength.value = s * (1 - p); K.setImpactTargetWorldPos(W.impact, at, cam); } };
  sw(T.land, 0.5, 0.05, v3(Y0.x - 3, 0.5, 0)); sw(T.burn, 0.6, 0.07, W.dev.tip()); sw(T.payoff, 0.55, 0.04, W.dev.tip());
  // heat haze while the hot air runs
  im.uHeatHaze.value = (t > T.burst[0] && t < T.insert4) ? 0.55 * smooth(T.burst[0], T.burst[1], t) * (t > T.every && t < T.insert3 ? 1.5 : 1) : 0;
  im.uChroma.value = t > T.burn && t < T.burn + 0.25 ? 0.6 * (1 - (t - T.burn) / 0.25) : 0;
  // the motor's lightning (stepped, 24 a second)
  const zap = t > T.zap[0] && t < T.zap[1];
  W.bolts.forEach((b, i) => {
    b.mesh.visible = zap && Math.floor(t * 24 + i) % 3 !== 0;
    if (b.mesh.visible) { const s = Math.floor(t * 24) * 7 + i * 13, a = (s % 17) / 17 * 6.28; b.update(W.dev.localToWorld(v3(Math.cos(a) * 0.45, 0.62 + Math.sin(a) * 0.45, -0.5)), W.dev.localToWorld(v3(Math.cos(a + 2) * 0.5, 0.62 + Math.sin(a + 2) * 0.5, 0.35)), { cameraPos: cam.position, seed: s + 1, widthStart: 0.07, widthEnd: 0.02 }); }
  });
  // the directed jet: an energy beam from the nozzle to his face
  const jet = t > T.nozzleIn[1] + 0.25 && t < T.burn + 0.1, bm = W.beam;
  bm.visible = jet;
  if (jet) {
    const a = W.dev.tip(), b = t < T.raise[1] ? H(W.pal).add(v3(0, -0.1, 0)) : a.clone().add(W.dev.getWorldDirection(v3()).multiplyScalar(0.7));
    bm.position.copy(a); bm.lookAt(b); bm.scale.set(1, 1, a.distanceTo(b));
    bm.material.uniforms.uTime.value = t; bm.material.uniforms.uOpacity.value = 0.8 * smooth(T.nozzleIn[1] + 0.25, T.nozzleIn[1] + 0.5, t);
  }
  // fire: on the hand at the burn, then the fallen hand + the stump smoulder
  W.fire.set(t, t > T.burn - 0.05 && t < T.handOff ? 1 : t >= T.handOff && t < T.payoff ? 0.8 : 0, t < T.handOff ? W.palHandPos(t) : W.handFall.position.clone().add(v3(0, 0.1, 0)), t < T.handOff ? 1.7 : 1.2);
  W.fire2.set(t + 3.1, t > T.handOff && t < T.payoff ? 0.45 * (1 - smooth(T.handOff + 1.4, T.handOff + 2.4, t)) : 0, W.stumpAt(t), 0.8);
}

function renderAt(t) {
  const frozen = t >= T.freeze[0] && t < T.freeze[1];
  const ts = frozen ? T.freezeT : t;                 // the scene's time (the freeze holds it)
  let sh = shotAt(W.shots, t);
  applyEnv(ctx, ENV);
  propsAt(ts);
  // particles / air sample the cast and the dryer at earlier times (they re-pose them): run them first, pose at ts after
  posePal(ts); poseYou(ts); W.scene.updateMatrixWorld(true);
  particles(ts); propsAt(ts);
  const ex = W.cam0 || (W.cam0 = v3());
  posePal(ts); poseYou(ts); posePal(ts); W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);    // inserts follow the dryer: shots read its pose after poseYou
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  air(ts, ex.copy(cam.position));
  posePal(ts); poseYou(ts); posePal(ts); W.scene.updateMatrixWorld(true);
  vfx(ts, cam);
  posePal(ts); poseYou(ts); W.scene.updateMatrixWorld(true);
  colourAt(t);
  W.skyP.U.time.value = t;
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.land, 0.35, 1.0), sk(T.burn, 0.45, 1.3));
  const flash = t > T.burn && t < T.burn + 0.12 ? 0.25 * (1 - (t - T.burn) / 0.12) : 0;
  const insert = ['motor', 'heat', 'nozzle', 'xray', 'clever'].includes(sh.name);
  frame(ctx, ts, sh, { steady: insert, shake, flash, flashColor: '#ffd9a0', shadowSpan: sh.name === 'every' ? 90 : 45, capT: t, captionsOff: T.end - 0.05 });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep721', { look: 'pro', avatars: [YOU, PAL] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.1; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1400px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'sleepy', 'bored', 'smirk', 'laugh', 'grin', 'nervous', 'scream', 'blink']);
  await loadPF721();
  W.set = poolSet(scene);
  // sky: Ponlai clear-day plates (the FIGHT-001 set, six turns 60 degrees apart)
  const plates = [];
  for (let i = 0; i < 6; i++) { try { plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: 1 }); } catch { /* not made */ } }
  W.skyP = seaSky(scene, plates, { gain: 1.0, sea: '#4d6f86', sky: '#7aa6d6' });
  // the cast
  U.skinGlow = 0.12;
  const c = makeCharacter({ avatar: YOU, alti: true, skin: '#f2c79a', caustic: false, scale: QS });
  scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); W.you = c; c.m = measure(c);
  const g = makeCharacter({ avatar: PAL, alti: true, skin: '#7a4b33', caustic: false, scale: QS });
  scene.add(g.root); g.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(g); W.pal = g; g.m = measure(g);
  U.skinGlow = 0.1;
  for (const ch of [c, g]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  // his skin a deep brown (the reference's friend), the shorts stay
  await retex(g, (src) => /Arm|Leg/i.test(src) ? (r, gg, b) => (isSkin(r, gg, b) ? (() => { const v = clamp(0.45 + lum(r, gg, b) * 0.75, 0.5, 1.05); return [104 * v, 66 * v, 44 * v]; })() : null) : null);
  g.root.traverse((o) => { if (o.isMesh && /t_(LeftHand|RightHand)/.test(o.material.userData.src || '')) { o.material.color.multiply(new THREE.Color('#8a5a40')); o.material.emissive.multiply(new THREE.Color('#8a5a40')); } });
  // which of his hands is on your side (+z when he faces -x): that one blocks the nozzle
  { place(g, F0.clone(), -Math.PI / 2); g.root.updateMatrixWorld(true); const z = [0, 1].map((s) => g.arms[s].getWorldPosition(v3()).z); W.hs = z[1] > z[0] ? 1 : 0; }
  // his hand mesh on that side (the lowest mesh under the elbow)
  { const kids = g.elbow[W.hs].children.filter((m) => m.isMesh); kids.forEach((m) => m.geometry.computeBoundingBox()); const hm = kids.reduce((a, b) => (b.geometry.boundingBox.max.y < a.geometry.boundingBox.max.y ? b : a));
    hm.material = hm.material.clone(); W.palHand = { mesh: hm, mat: hm.material }; W.palHandMesh = hm; W.handEm0 = hm.material.emissive.clone(); W.handEi0 = hm.material.emissiveIntensity;
    W.handFall = hm.clone(); W.handFall.material = hm.material.clone(); W.handFall.material.emissive.set('#5a1a08'); W.handFall.material.emissiveIntensity = 1.2; W.handFall.material.color.set('#4a2a1c');
    W.handFall.scale.setScalar(QS); scene.add(W.handFall); W.handFall.visible = false; }
  W.palHandPos = (tt) => { posePal(tt); W.pal.root.updateMatrixWorld(true); return W.palHand.mesh.localToWorld(W.palHand.mesh.geometry.boundingBox.getCenter(v3())); };
  W.handFallAt = (tt) => { propsAt(tt); return W.handFall.position.clone(); };
  W.stumpAt = (tt) => { posePal(tt); W.pal.root.updateMatrixWorld(true); return W.pal.elbow[W.hs].localToWorld(v3(0, -W.pal.J.fa * 0.78, 0)); };
  // your skin goes blue when you pass out: the head + hand materials
  W.blueMats = [];
  // the invention
  W.dev = device(); scene.add(W.dev); W.dev.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  W.devAt = (tt, z) => { poseYou(tt); W.dev.updateMatrixWorld(true); return W.dev.localToWorld(v3(0, z > 0.5 ? 0.62 : 0.5, z)); };
  // the hand that falls: its pose at handOff (rendered once)
  { posePal(T.handOff); g.root.updateMatrixWorld(true); const hm = W.palHand.mesh; W.handOffPos = hm.localToWorld(hm.geometry.boundingBox.getCenter(v3())); W.handOffQ = hm.getWorldQuaternion(new THREE.Quaternion());
    W.handFall.geometry = hm.geometry.clone(); W.handFall.geometry.translate(...hm.geometry.boundingBox.getCenter(v3()).negate().toArray()); }
  // the wet puddle under him
  W.puddle = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), new THREE.MeshStandardMaterial({ color: '#7d8a92', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.32, depthWrite: false }));
  W.puddle.rotation.x = -Math.PI / 2; W.puddle.position.set(F0.x + 0.2, 0.02, 0.3); scene.add(W.puddle);
  // effects
  W.air = streaks(scene, 200); W.drips = drips(scene, 120); W.smoke = smoke(scene, 160);
  W.fire = flames(scene, { seed: 5 }); W.fire2 = flames(scene, { seed: 9 });
  const tex = K.createVfxTextureAtlas(false);
  const boltMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.8, 4.2), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  W.bolts = [0, 1, 2].map(() => { const b = K.createLightningStrip(16, boltMat); scene.add(b.mesh); b.mesh.frustumCulled = false; return b; });
  const bgeo = K.createBeamGeometry(1, 0.16, 0.42); bgeo.rotateX(Math.PI / 2); bgeo.translate(0, 0, 0.5);   // along +z, 0..1
  W.beam = new THREE.Mesh(bgeo, K.createEnergyRibbonMaterial(tex.noise, { colorOuter: '#7a2a06', colorMid: '#ff8a2a', colorHot: '#fff0c0', scrollSpeed: 3.2, hdrBoost: 1.2 }));
  W.beam.frustumCulled = false; scene.add(W.beam);
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0016, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  for (const o of [W.you.root, W.dev, W.fire, W.fire2, W.handFall]) W.cm.keep(o);
  // blue skin: find your head / hand materials by their texture
  await retex(c, () => null);
  c.root.traverse((o) => { if (o.isMesh && o.material.userData.src && /t_(Head|LeftHand|RightHand)/.test(o.material.userData.src) && !W.blueMats.includes(o.material)) W.blueMats.push(o.material); });
  c.head.traverse((o) => { if (o.isMesh && !o.material.map && o.material.color.getHexString() === new THREE.Color('#f2c79a').getHexString() && !W.blueMats.includes(o.material)) W.blueMats.push(o.material); });
  W.blue0 = W.blueMats.map((m) => ({ c: m.color.clone(), e: m.emissive.clone() }));
  const poseYou0 = poseYou;
  W.poseYouBlue = (tt) => { const k = tt < T.fanCut ? smooth(T.blue[0], T.blue[1], tt) : 0; W.blueMats.forEach((m, i) => { m.color.copy(W.blue0[i].c).lerp(new THREE.Color('#5d7dff'), k * 0.85); m.emissive.copy(W.blue0[i].e).lerp(new THREE.Color('#2a46ff'), k * 0.6); }); };
  void poseYou0;
  window.__ep721 = { W, THREE, ctx, T };
  if (Q.get('probe2')) { renderAt(24.2); const tip = W.dev.tip(), sh = W.pal.arms[W.hs].getWorldPosition(v3()); const hp = W.palHandPos(24.2); console.warn('PROBE2 tip ' + tip.toArray().map((x) => x.toFixed(2)) + ' shoulder ' + sh.toArray().map((x) => x.toFixed(2)) + ' hand ' + hp.toArray().map((x) => x.toFixed(2)) + ' arm ' + ((W.pal.J.ua + W.pal.J.fa) * QS).toFixed(2) + ' dev ' + W.dev.position.toArray().map((x) => x.toFixed(2))); }
  if (Q.get('probe')) { renderAt(0.5); const out = []; scene.traverse((o) => { if (!o.isMesh || !o.visible) return; const b = new THREE.Box3().setFromObject(o); if (b.isEmpty()) return; const c = b.getCenter(v3()); if (b.max.y < 2 && Math.abs(c.z) < 8 && Math.abs(c.x) < 12) { let n = o, path = []; while (n && n !== scene) { path.push(n.name || n.type); n = n.parent; } out.push(path.join('<') + ' ' + c.toArray().map((x) => x.toFixed(1)).join(',')); } }); console.warn('PROBE ' + out.join(' | ')); const pb = new THREE.Box3().setFromObject(W.set.group.children[1]); console.warn('POOLBB ' + JSON.stringify(pb)); }
  console.warn('ep721 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ you: c.m, pal: g.m, sxY: c.sx, sxP: g.sx, hs: W.hs, blue: W.blueMats.length, J: c.J }));
  return expose(ctx, (t) => { W.poseYouBlue(t >= T.freeze[0] && t < T.freeze[1] ? T.freezeT : t); return renderAt(t); }, 24.95, T);
}
void noise1;
