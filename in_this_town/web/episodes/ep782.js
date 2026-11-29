// OddTilt remake: "How you invented the piping bag!" (YouTube Short brZMFYEs4yA), 31.7 s, 9:16, on the reference's own audio.
// A pastel bakery. You fill your friend's donut holes with your fingers: cream everywhere. A cloth cone: it fills one. It keeps
// missing, so a metal tip. He wants swirls on his buns: ridges round the tip: a swirl ("Genius!"). You squeeze too hard: the
// bag bursts, cream all over him. A stronger blue fabric; he wants different shapes: a screw-on coupler, a gold tip; buns all day.
// Animal Crossing furniture (engine/acnh.js props: the kitchen unit, counters, mixer, cakes, cupcakes, bread, the hanging shelf)
// and Bob in the back; Ponlai sky plates through the window + the ponlook finish; AAA VFX (engine/vfxkit): the impact frame
// and shockwave of the burst, a power-up vortex round the stronger bag, a spinning vortex as the coupler screws on, sigil
// sparkles on "Clever!" / "Genius!"; colour vs monochrome (engine/colormono.js): a grey freeze on "Clever!" with only the bag in
// colour, colour bursting out of the swirl on "Genius!". Set + rig: engine/piping782.js. Timings: tools/ep782/prep.py.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { installColorMono } from '../engine/colormono.js';
import { makeVillager, blinkEyes } from '../engine/acnh.js';
import * as K from '../engine/vfxkit/index.js';
import { loadBakery, bakery, trays, bag, cream, CT, UNIT, WALL, DONUT } from '../engine/piping782.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const YOU = 'farm_grayson', PAL = 'farm_lt_teddy';
const ENV = { ...DAY, ...P({ top: '#7fb6ee', horizon: '#e9f2f8', haze: '#efe6da', sunColor: '#fff0d8', hemiSky: '#fff6ea', hemiGround: '#d8c6b0' }),
  sunDir: v3(-0.42, 0.78, 0.46), sunI: 2.6, sunDisc: 0, hemiI: 0.9, amb: 0.2, envI: 0.45, exposure: 1.0, bloom: 0.02, vig: 0, saturation: 1.12, contrast: 1.04,
  clarity: 0.3, bounce: 0.4, fogNear: 400, fogFar: 1500, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep721) ----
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
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS, foot: c.hipY * QS - (c.J.thigh + c.J.shin) * QS }; }
function legs(c, ph, amp) {
  const m = c.m, s = Math.sin(ph);
  c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp;
  c.knee[0].rotation.x = Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = Math.max(0, Math.cos(ph)) * amp * 1.1;
  c.hips.position.y = (m.foot + m.thigh + m.shin + Math.abs(Math.cos(ph)) * amp * 0.12) / QS;
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const handPt = (c, s) => c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0));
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
  jab: [0.25, 1.5], flick: 2.55, fingers: [3.4, 4.5],
  bagIn: 4.62, stuff: [4.95, 5.35], twist: [5.85, 6.25], sq1: [6.5, 7.35],
  clever: [7.68, 8.43], freezeT: 7.66,
  miss: [8.9, 10.3], metalIn: [11.12, 11.5], sq2: [11.9, 12.75],
  move: [13.15, 14.15], sq3: [14.45, 15.55], metalOff: [16.05, 16.4], starIn: [16.48, 16.85],
  sq4: [17.55, 18.72], genius: 18.82, sq5: [20.1, 21.2], burst: 21.22,
  blueIn: [23.7, 24.0], demand: [24.8, 26.9], coupIn: [27.55, 27.95], coupSpin: [27.9, 28.35], starOff: [28.45, 28.72], goldIn: [28.76, 29.05],
  sq6: [29.85, 30.75], end: 31.7,
};
const YP1 = v3(-1.55, 0, 2.95), YP2 = v3(3.15, 0, 2.95), PP = v3(0.4, 0, -3.4), BOB = v3(5.6, 0, WALL + 4.1);

// cream on the friend: where each splat sits (part, local point on its front, local normal); filled in setup from the parts' boxes
const SPLAT = [];
function bagState(t) {
  const st = { fabric: 'cloth', tip: 'none', t };
  if (t > T.metalIn[0]) { st.tip = 'metal'; st.tipIn = smooth(T.metalIn[0], T.metalIn[1], t); }
  if (t > T.metalOff[0]) { st.tipIn = 1 - smooth(T.metalOff[0], T.metalOff[1], t); if (t > T.metalOff[1]) st.tip = 'none'; }
  if (t > T.starIn[0]) { st.tip = 'star'; st.tipIn = smooth(T.starIn[0], T.starIn[1], t); }
  const sq = (a) => smooth(a[0] - 0.15, a[0] + 0.1, t) * (1 - smooth(a[1] - 0.05, a[1] + 0.15, t));
  st.squeeze = Math.max(sq(T.sq1), sq(T.sq2), sq(T.sq3), sq(T.sq4), sq(T.sq6), t > T.miss[0] && t < T.miss[1] ? 0.8 : 0);
  if (t > T.miss[0] && t < T.miss[1] + 0.2) st.wobble = 1;
  if (t > T.sq5[0] && t < T.burst) { const k = smooth(T.sq5[0], T.burst, t); st.squeeze = 1; st.bulge = k ** 1.6; st.wobble = 0.6 + k; }
  if (t >= T.burst && t < T.blueIn[0]) { st.torn = true; st.tornOpen = easeOut(clamp((t - T.burst) / 0.12)); }
  if (t >= T.blueIn[0]) { st.fabric = 'blue'; st.tip = 'star'; st.tipIn = smooth(T.blueIn[0] + 0.05, T.blueIn[1], t); }
  if (t > T.coupIn[0]) { st.coupler = true; st.couplerIn = smooth(T.coupIn[0], T.coupIn[1], t); st.couplerSpin = 9 * smooth(T.coupSpin[0], T.coupSpin[1], t); }
  if (t > T.starOff[0]) { st.tipIn = 1 - smooth(T.starOff[0], T.starOff[1], t); if (t > T.starOff[1]) { st.tip = 'gold'; st.tipIn = smooth(T.goldIn[0], T.goldIn[1], t); st.spin = 3 * smooth(T.goldIn[0], T.goldIn[1], t); } }
  return st;
}
// where the bag's opening aims at t (null before the bag)
function aimAt(t) {
  const h = W.tr.holes, b = W.tr.buns, top = W.tr.donutTop;
  const over = (p, y = 0.35) => v3(p.x, top + y, p.z);
  if (t < T.bagIn) return null;
  if (t < T.stuff[1] + 0.2) return over(h[1], 0.9);
  if (t < T.clever[1]) return over(h[1], 0.32 + 0.25 * smooth(T.sq1[1], T.sq1[1] + 0.4, t));
  if (t < T.metalIn[0] - 0.3) { const w = t > T.miss[0] ? 1 : smooth(T.clever[1], T.miss[0], t); return over(h[2], 0.45).add(v3(0.55 * Math.sin(t * 7.3) * w, 0, 0.4 * Math.sin(t * 5.1 + 1) * w)); }
  if (t < T.move[0]) return over(h[2], t < T.sq2[0] ? 0.6 : 0.3 + 0.2 * smooth(T.sq2[0], T.sq2[1], t));
  if (t < T.move[1]) return lp3(over(h[2], 0.7), v3(b[0].x, b[0].y + 0.9, b[0].z), smooth(T.move[0], T.move[1], t));
  const ab = (p, y) => v3(p.x, p.y + y, p.z);
  const onSw = (i, a) => (t > a[0] - 0.1 && t < a[1] + 0.25 ? W.cr.swirlEnd({ ...SW(i, t), k: Math.max(0.02, SW(i, t).k) }).add(v3(0, 0.16 + 0.25 * smooth(a[1], a[1] + 0.25, t), 0)) : null);
  for (const [i, a] of [[0, T.sq3], [1, T.sq4], [2, T.sq6]]) { const p = onSw(i, a); if (p) return p; }
  if (t < T.sq3[1] + 0.3) return ab(b[0], t < T.sq3[0] ? 0.8 : 0.55 + 0.25 * smooth(T.sq3[0], T.sq3[1], t));
  if (t < T.sq4[0] - 0.3) return lp3(ab(b[0], 0.85), ab(b[1], 0.9), smooth(T.sq3[1] + 0.3, T.sq3[1] + 0.9, t));
  if (t < T.sq4[1] + 0.3) return ab(b[1], t < T.sq4[0] ? 0.9 : 0.56 + 0.3 * smooth(T.sq4[0], T.sq4[1], t));
  if (t < T.sq5[0]) return lp3(ab(b[1], 0.95), ab(b[2], 0.8), smooth(T.sq4[1] + 0.3, T.sq4[1] + 0.9, t));
  if (t < T.burst + 0.6) return ab(b[2], 0.8);
  if (t < T.sq6[0] - 0.2) return ab(b[2], 1.05);
  return ab(b[2], 0.58 + 0.32 * smooth(T.sq6[0], T.sq6[1], t));
}
const SW = (i, t) => {   // the swirls on the buns (index: bun)
  const b = W.tr.buns;
  return [
    { at: b[0], k: smooth(T.sq3[0], T.sq3[1], t), ridged: false, turns: 1.4, h: 0.36, r: 0.36, seed: 0.3 },
    { at: b[1], k: smooth(T.sq4[0], T.sq4[1], t), ridged: true, turns: 2.5, h: 0.95, r: 0.4, seed: 1.1 },
    { at: b[2], k: smooth(T.sq6[0], T.sq6[1], t), ridged: true, turns: 2.5, h: 1.0, r: 0.42, seed: 2.0 },
  ][i];
};

// ---- poses ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true;
  const mv = smooth(T.move[0], T.move[1], t);
  const p = lp3(YP1, YP2, mv);
  place(c, p, Math.PI);
  legs(c, mv > 0 && mv < 1 ? (t - T.move[0]) * 10 : 0, mv > 0 && mv < 1 ? 0.5 : 0);
  c.torso.rotation.x = 0.06;
  let fc = 'focused', look = null, k1 = 1;
  const aim = aimAt(t);
  const bs = 1;   // the bag arm: arms[1]
  if (!aim) {
    // A-C: cream on the fingers: jabs at hole 0, a flick, then the fingers held up to look at
    const h0 = W.tr.holes[0], top = W.tr.donutTop;
    let tg;
    if (t < T.flick - 0.25) { const j = Math.max(0, Math.sin((t - T.jab[0]) * 11)) * smooth(T.jab[0], T.jab[0] + 0.2, t); tg = v3(h0.x + 0.1, top + 0.55 + 0.25 * (1 - j), h0.z + 0.2); }
    else if (t < T.fingers[0] - 0.1) { const f = smooth(T.flick - 0.25, T.flick, t) - smooth(T.flick, T.flick + 0.3, t); tg = v3(h0.x + 0.3 + 0.9 * f, top + 0.9 + 1.0 * f, h0.z + 0.3 - 0.4 * f); }
    else { const u = smooth(T.fingers[0] - 0.1, T.fingers[0] + 0.3, t) * (1 - smooth(T.fingers[1], T.fingers[1] + 0.25, t)); tg = lp3(v3(h0.x + 0.4, top + 0.9, h0.z + 0.4), side(c, bs, 0.35, 4.55, 1.35), u); }
    reach(c, bs, tg, v3(c.sx[bs] * 0.6, -1, 0.2));
    fc = t < T.flick ? 'focused' : t < T.fingers[0] ? 'shocked' : 'confused';
    look = t < T.fingers[0] ? v3(h0.x, top, h0.z) : handPt(c, bs);
    W.bagG.visible = false;
  } else {
    // the bag: its opening at the aim, tilted up toward you; the hand at the grip
    const st = bagState(t);
    W.bagG.set(st);
    const L = (-W.bagG.END + (st.tip === 'none' ? 0 : 0.3) + (st.coupler ? 0.12 : 0)) * BAGS;
    let tilt = v3(0.3 * c.sx[bs] * -1, 1, 0.38).normalize();
    if (t > T.clever[0] - 0.4 && t < T.clever[1]) { const u = smooth(T.clever[0] - 0.4, T.clever[0] - 0.1, t); aim.lerp(side(c, bs, 1.45, 3.95, 1.55), u); tilt.lerp(v3(0, 1, 0), u).normalize(); }
    let grip = aim.clone().addScaledVector(tilt, L);
    if (t >= T.bagIn && t < T.bagIn + 0.25) grip.y -= 0.5 * (1 - smooth(T.bagIn, T.bagIn + 0.25, t));
    const shake = (st.wobble || 0) * 0.05;
    grip.add(v3(Math.sin(t * 41) * shake, Math.sin(t * 37) * shake * 0.6, 0));
    reach(c, bs, grip.clone().add(v3(0, 0.0, 0.18)), v3(c.sx[bs] * 0.6, -1, 0.2));
    c.root.updateMatrixWorld(true);
    const hp = handPt(c, bs);
    W.bagG.position.copy(hp).add(v3(0, -0.05, -0.18));
    W.bagG.quaternion.setFromUnitVectors(v3(0, 1, 0), aim.clone().sub(W.bagG.position).negate().normalize());
    if (t > T.twist[0] && t < T.twist[1] + 0.1) W.bagG.rotateY(6 * smooth(T.twist[0], T.twist[1], t));
    // the other hand: steadies the bag's top (pinched round the twist), or rests on the island edge
    const steady = ((t > T.stuff[1] && t < T.burst) || t > T.blueIn[1]) && !(t > T.clever[0] - 0.45 && t < T.clever[1]);
    const top = W.bagG.localToWorld(v3(0, 0.75, 0));
    const rest = v3(p.x + 1.1 * c.sx[0] * -1, CT + 0.45, ISLZ1 + 0.1);
    if (steady && t > T.coupIn[0] - 0.4 && t < T.goldIn[1] + 0.2) reach(c, 0, W.bagG.localToWorld(v3(0, -1.3, 0.25)), v3(-c.sx[0] * 0.5, -1, 0.3));
    else if (steady) reach(c, 0, top.clone().add(v3(0, 0.05, 0.12)), v3(-c.sx[0] * 0.5, -1, 0.3));
    else reach(c, 0, rest, v3(-c.sx[0] * 0.5, -1, 0.4));
    fc = t < T.clever[0] - 0.4 ? 'focused' : t < T.clever[1] ? 'grin' : t < T.metalIn[0] ? 'nervous' : t < T.move[0] ? 'happy' : t < T.sq4[1] ? 'focused'
      : t < T.sq5[0] ? 'grin' : t < T.burst ? 'nervous' : t < T.blueIn[0] ? 'shocked' : t < T.coupIn[0] ? 'smug' : t < T.sq6[0] ? 'focused' : 'happy';
    look = t > T.burst && t < T.blueIn[0] - 0.2 ? H(W.pal) : t > T.demand[0] && t < T.demand[1] ? H(W.pal) : t > T.clever[0] - 0.4 && t < T.clever[1] ? W.camPos.clone() : aim;
    W.lookK = look === aim ? 0.45 : 0.85;
    W.bagG.visible = true;
  }
  void k1;
  if (look) lookAtP(c, look, W.lookK ?? 0.85); W.lookK = null;
  face(c, fc, t, 0.2);
}
const ISLZ1 = 1.55, BAGS = 0.8;
function posePal(t) {
  const c = W.pal; rs(c); c.root.visible = true;
  place(c, PP.clone(), 0); legs(c, 0, 0);
  let fc = 'neutral', look = H(W.you), a0 = null, a1 = null;
  if (t < T.flick) fc = 'bored';
  else if (t < T.bagIn) fc = 'skeptic';
  else if (t < T.clever[1]) fc = t < T.clever[0] ? 'neutral' : 'surprised';
  else if (t < T.move[0]) fc = t < T.sq2[0] ? 'skeptic' : 'happy';
  else if (t < T.sq3[0]) {   // "wants pretty little swirls": twirls a finger
    const u = smooth(T.move[0], T.move[0] + 0.3, t) * (1 - smooth(14.25, 14.45, t));
    a1 = side(c, 1, 1.75 + 0.22 * Math.cos(t * 13), 5.3 + 0.22 * Math.sin(t * 13), 0.9); if (u < 1) a1 = lp3(side(c, 1, 1.4, 2.6, 0.3), a1, u);
    fc = 'smug'; look = W.tr.buns[1].clone();
  } else if (t < T.genius) fc = t < T.sq4[0] ? 'skeptic' : 'curious';
  else if (t < T.sq5[0]) fc = 'grin';
  else if (t < T.burst) fc = 'nervous';
  else if (t < T.demand[0]) {
    const u = smooth(T.burst + 0.05, T.burst + 0.3, t);
    a0 = lp3(side(c, 0, 1.4, 2.6, 0.3), side(c, 0, 1.9, 3.6, 0.9), u); a1 = lp3(side(c, 1, 1.4, 2.6, 0.3), side(c, 1, 1.9, 3.6, 0.9), u);
    c.torso.rotation.x = -0.12 * u; fc = t < T.burst + 1.2 ? 'shocked' : 'angry';
  } else if (t < T.sq6[0] - 0.3) {   // demanding different shapes: points at the buns, then hands out
    const ph = (t - T.demand[0]) / (T.demand[1] - T.demand[0]);
    a1 = ph < 0.5 ? side(c, 1, 0.9, 4.0, 2.3) : side(c, 1, 1.9, 3.7, 1.2);
    a0 = ph < 0.5 ? side(c, 0, 1.4, 2.6, 0.3) : side(c, 0, 1.9, 3.7 + 0.2 * Math.sin(t * 9), 1.2);
    fc = 'angry'; look = ph < 0.5 ? W.tr.buns[1].clone() : H(W.you);
  } else { fc = t < T.sq6[1] ? 'happy' : 'laugh'; const u = smooth(T.sq6[1], T.sq6[1] + 0.3, t); if (u > 0) a1 = lp3(side(c, 1, 1.4, 2.6, 0.3), side(c, 1, 1.2, 5.6, 0.8), u); }
  for (const s of [0, 1]) { const tg = s ? a1 : a0; if (tg) reach(c, s, tg, v3(0, -1, 0.6)); else c.arms[s].rotation.z = 0.1 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.6);
}
function poseBob(t) {
  const v = W.bob; v.root.position.copy(BOB); v.root.rotation.y = -0.25;
  if (t > T.burst && t < T.burst + 1.6) v.body('shock', t - T.burst, { loop: false });
  else if (t > T.sq6[1]) v.body('clap', t - T.sq6[1]);
  else v.body('idle', t);
  v.face({ eyes: t > T.burst && t < T.burst + 1.6 ? 'wide' : blinkEyes(t, 3) });
}

// ---- cream ----
function creamAt(t, cam) {
  const h = W.tr.holes, top = W.tr.donutTop, R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
  const fill = [
    { at: h[0], k: 0.55 * smooth(T.jab[0] + 0.3, T.jab[1], t), h: 0.4 },
    { at: h[1], k: 1.15 * smooth(T.sq1[0] + 0.15, T.sq1[1], t), h: 0.46 },
    { at: h[2], k: 1.1 * smooth(T.sq2[0] + 0.1, T.sq2[1], t), h: 0.46 },
  ];
  const blob = [];
  // A-B: smears off the fingers, then the flick sends cream everywhere
  const fingersAt = (tt) => { poseYou(tt); W.you.root.updateMatrixWorld(true); return handPt(W.you, 1); };
  for (let k = 0; k < 4; k++) { const t0 = T.jab[0] + 0.25 + k * 0.28; const tg = h[0].clone().add(v3(Math.cos(k * 2.1) * 0.5, 0, Math.sin(k * 2.1) * 0.5)); tg.y = top - 0.02; blob.push({ t0, from: fingersAt(t0), to: tg, dur: 0.12, size: 0.13, up: 0.05, spin: k }); }
  for (let k = 0; k < 14; k++) {
    const t0 = T.flick + k * 0.012, a = R(k) * Math.PI * 2, d = 0.6 + R(k + 7) * 2.2;
    const tg = h[0].clone().add(v3(Math.cos(a) * d + 0.8, 0, Math.sin(a) * d * 0.7));
    let n = v3(0, 1, 0);
    tg.y = W.tr.topY + 0.01;
    for (const q of h) { const r = Math.hypot(tg.x - q.x, tg.z - q.z); if (Math.abs(r - DONUT.R) < DONUT.r * 0.9) tg.y = top - 0.03; }
    if (Math.abs(tg.x - W.tr.DT.x) > 2.1 || Math.abs(tg.z - W.tr.DT.z) > 1.4) tg.y = CT + 0.005;
    blob.push({ t0, from: fingersAt(t0), to: tg, dur: 0.28 + R(k + 3) * 0.12, size: 0.1 + R(k + 5) * 0.08, up: 0.5 + R(k + 9) * 0.6, n, spin: k });
  }
  // D: the cream stuffed into the cone (from the bowl)
  { const t0 = T.stuff[0]; blob.push({ t0, from: W.tr.bowl.clone(), to: null, dur: T.stuff[1] - t0, size: 0.24, up: 1.2, intoBag: true }); }
  // F: misses: blobs out of the open cloth end land beside the holes
  for (let k = 0; k < 6; k++) { const t0 = T.miss[0] + k * 0.23; poseYou(t0); W.bagG.updateMatrixWorld(true); const from = W.bagG.nozzle();
    const q = h[[2, 2, 5, 1, 4, 2][k]], a = 0.6 + k * 1.7, tg = v3(q.x + Math.cos(a) * 0.52, top - 0.03, q.z + Math.sin(a) * 0.5);
    blob.push({ t0, from, to: tg, dur: 0.16, size: 0.15, up: 0.05, spin: k * 2 }); }
  // the burst: cream all over him (splats ride his parts) and over the island
  const burstFrom = (() => { poseYou(T.burst); W.bagG.updateMatrixWorld(true); return W.bagG.localToWorld(v3(0, -0.6, 0)); })();
  if (t >= T.burst) {
    W.pal.root.updateMatrixWorld(true);
    SPLAT.forEach((s, k) => { const to = s.part.localToWorld(s.p.clone()), n = s.n.clone().transformDirection(s.part.matrixWorld);
      blob.push({ t0: T.burst + k * 0.008, from: burstFrom, to, n, dur: 0.22 + (k % 5) * 0.03, size: s.size, up: 0.25, spin: k }); });
    for (let k = 0; k < 10; k++) { const a = R(k + 40) * Math.PI * 2, d = 0.5 + R(k + 41) * 2.2; blob.push({ t0: T.burst + k * 0.01, from: burstFrom, to: v3(burstFrom.x + Math.cos(a) * d, CT + 0.005, clamp(burstFrom.z + Math.sin(a) * d, -1.4, 1.4)), dur: 0.2 + R(k + 42) * 0.1, size: 0.12 + R(k + 43) * 0.08, up: 0.4, spin: k }); }
  }
  poseYou(t); W.you.root.updateMatrixWorld(true); W.bagG.updateMatrixWorld(true);
  // the stuffed glob ends inside the bag's top (hidden once in)
  for (const b of blob) if (b.intoBag) { b.to = W.bagG.localToWorld(v3(0, 0.3, 0)); if (t > b.t0 + b.dur) b.t0 = 1e9; }
  // the stream: from the opening to whatever it fills
  let str = null;
  const nz = W.bagG.visible ? W.bagG.nozzle() : null, sqn = (a) => t > a[0] && t < a[1];
  if (nz) {
    if (sqn(T.sq1)) str = { from: nz, to: v3(h[1].x, W.tr.topY + 0.04 + 0.46 * 1.15 * smooth(T.sq1[0] + 0.15, T.sq1[1], t), h[1].z), r: 0.11 };
    if (sqn(T.sq2)) str = { from: nz, to: v3(h[2].x, W.tr.topY + 0.04 + 0.46 * 1.1 * smooth(T.sq2[0] + 0.1, T.sq2[1], t), h[2].z), r: 0.06 };
    for (const [i, a] of [[0, T.sq3], [1, T.sq4], [2, T.sq6]]) if (sqn(a)) { const s = SW(i, t); str = { from: nz, to: W.cr.swirlEnd(s), r: s.ridged ? 0.11 : 0.09, ridged: s.ridged }; }
    if (str && str.from.distanceTo(str.to) < 0.02) str = null;
  }
  // the fingers' cream (A-C)
  const fc = W.fingerCream; fc.visible = t < T.bagIn && t > T.jab[0];
  if (fc.visible) { const hp = handPt(W.you, 1); fc.position.copy(hp).add(v3(0, -0.35, -0.1)); fc.scale.setScalar(t < T.flick ? 1 : 0.7); }
  W.cr.set(t, { fill, blob, str, swirl: [SW(0, t), SW(1, t), SW(2, t)] });
  void cam;
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const B = () => W.bagG.position.clone(), N = () => W.bagG.nozzle(), F = () => H(W.you);
  const ins = (u, dx, dz, fov) => { const n = N(); return { pos: n.clone().add(v3(dx - u * 0.3, 0.55, dz + u * 0.3)), look: lp3(n, F(), 0.5), fov }; };
  const h = W.tr.holes, b = W.tr.buns;
  // A: you at the island, fingers in his holes (from across the island)
  add('fingers', 0, (u) => ({ pos: v3(-3.9 + u * 0.4, 6.4, -4.6 + u * 0.4), look: v3(-1.6, 3.9, 1.2), fov: 54 }));
  // B: top-down on the tray: cream everywhere
  add('everywhere', 1.47, (u) => ({ pos: v3(-1.45, 10.6 - u * 0.6, 1.1), look: v3(-1.55, CT, -0.25), fov: 46 }));
  // C: two-shot from your side: you look at the creamy fingers, he looks on
  add('twoshot', 3.33, (u) => ({ pos: v3(-8.6 + u * 0.4, 6.3, 8.4 - u * 0.4), look: v3(-0.4, 4.2, -1.2), fov: 46 }));
  // D: insert: the cloth cone, stuffed, squeezed into a hole
  add('cone', 4.6, (u) => ins(u, 2.4, -3.0, 46));
  // E: "Clever!" (a grey freeze, the bag in colour), you from across the island
  add('clever', T.clever[0], (u) => ({ pos: v3(-0.9, 6.3, -2.4 + u * 0.3), look: v3(-2.7, 5.0, 2.9), fov: 60 }));
  // F: over your shoulder: it keeps missing
  add('miss', 8.43, (u) => ({ pos: v3(-0.2, 8.4, 6.6 - u * 0.5), look: v3(-0.9, CT + 0.4, 0.2), fov: 46 }));
  // G: insert: the metal tip, a clean fill
  add('metal', 10.53, (u) => ins(u, 2.5, -2.9, 44));
  // H: him: "wants pretty little swirls" (you cross to the buns behind the camera's left)
  add('swirls', 13.03, (u) => ({ pos: v3(5.2, 6.0, 7.6 - u * 0.4), look: v3(PP.x + 0.4, 4.6, PP.z), fov: 40 }));
  // I: the plain tip on a bun: a plain dollop
  add('dollop', 14.33, (u) => ({ pos: v3(b[0].x + 0.7, b[0].y + 1.7 - u * 0.2, b[0].z - 2.9), look: v3(b[0].x, b[0].y + 0.4, b[0].z), fov: 42 }));
  // J: insert: the ridged star tip
  add('star', 15.93, (u) => ins(u, 2.3, -2.9, 44));
  // K: low on the bun: the swirl grows; "Genius!"
  add('swirl', 17.3, (u) => ({ pos: v3(b[1].x + 1.3 - u * 0.2, b[1].y + 1.1, b[1].z - 2.7 + u * 0.3), look: v3(b[1].x, b[1].y + 0.9, b[1].z + 0.6), fov: 46 }));
  // L: the bag, too hard: it bulges
  add('hard', 19.9, (u) => ins(-u, 2.6, -3.4, 48));
  // M: him, cream all over him
  add('creamed', 21.37, (u) => ({ pos: v3(PP.x + 0.1, 5.5, 4.1 - u * 0.4), look: v3(PP.x, 4.3, PP.z), fov: 46 }));
  // N: insert: the stronger blue fabric (a power-up vortex)
  add('blue', 23.0, (u) => ins(u, 2.6, -3.4, 48));
  // O: two-shot from his side of the room: he demands shapes, Bob in the back
  add('demand', 24.77, (u) => ({ pos: v3(10.5 - u * 0.4, 6.4, 7.5 - u * 0.3), look: v3(1.6, 4.3, -0.6), fov: 48 }));
  // P: insert: the coupler screws on, the tips swap
  add('coupler', 27.0, (u) => { const n = N(); return { pos: n.clone().add(v3(2.4 - u * 0.3, 1.7, 1.2)), look: n.clone().add(v3(0, 0.25, 0.1)), fov: 32 }; });
  // Q: two-shot: a gold-tip swirl, he cheers
  add('allday', 29.7, (u) => ({ pos: v3(8.8 - u * 0.4, 6.1, 6.0 - u * 0.3), look: v3(1.9, 4.3, -0.9), fov: 46 }));
  // R: the finished swirl
  add('final', 30.8, (u) => ({ pos: v3(b[2].x + 2.6 + u * 0.3, b[2].y + 1.4 + u * 0.2, b[2].z + 1.6), look: v3(b[2].x, b[2].y + 0.6, b[2].z), fov: 42 }));
  Sx.sort((a, c) => a.t0() - c.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
  void h;
}

// ---- colour vs monochrome ----
function colourAt(t) {
  const cm = W.cm;
  if (t >= T.clever[0] && t < T.clever[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.bagG, W.cr.group, W.you.root], keepSat: 1.3 });
  if (t >= T.genius - 0.1 && t < T.genius + 0.55) {
    const b = t >= T.genius ? { at: W.cr.swirlEnd(SW(1, t)), r: 1.6 * easeOut(clamp((t - T.genius) / 0.45)), soft: 0.12, ring: 0.4, ringColour: '#ffe0a0' } : undefined;
    return cm.set({ mono: 1, contrast: 1.2, only: [W.cr.group], keepSat: 1.3, burst: b });
  }
  return cm.set({ mono: 0 });
}

function vfx(t, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  // the burst: one impact frame (held for the whole frame: 2 frames at 60 fps), a shockwave, chroma
  const bAt = W.bagG.localToWorld(v3(0, -0.6, 0));
  if (t >= T.burst && t < T.burst + 0.034) { im.uImpactMode.value = 1; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, bAt, cam); }
  const sw = (t0, d, s, at) => { const p = K.remap(t, t0, t0 + d); if (p > 0 && p < 1) { im.uShockwaveProgress.value = p; im.uShockwaveStrength.value = s * (1 - p); K.setImpactTargetWorldPos(W.impact, at, cam); } };
  sw(T.burst, 0.45, 0.03, bAt);
  im.uChroma.value = 0;   // no RGB split: it reads as a doubled (ghosted) image
  // the power-up vortex round the blue bag (rises up it), the coupler's spinning ring
  const vo = W.vortex, vu = vo.material.uniforms;
  const up = clamp((t - T.blueIn[0] + 0.25) / 0.9), cp = clamp((t - T.coupIn[0]) / 0.95);
  vo.visible = (up > 0 && up < 1) || (cp > 0 && cp < 1);
  if (vo.visible) {
    const blue = up > 0 && up < 1, u = blue ? up : cp;
    const at = blue ? W.bagG.localToWorld(v3(0, lerp(-1.6, 0.4, easeOut(u)), 0)) : W.bagG.localToWorld(v3(0, W.bagG.END + 0.06, 0));
    vo.position.copy(at); vo.quaternion.copy(W.bagG.quaternion);
    vo.scale.setScalar(blue ? lerp(0.22, 0.42, u) : lerp(0.16, 0.11, u));
    vu.uTime.value = t * (blue ? 1 : 3); vu.uOpacity.value = K.pulseEnvelope(u, 0, 0.15, 0.6, 1.0); vu.uDissolve.value = smooth(0.6, 1, u) * 0.9;
  }
  // sigil sparkles: "Clever!" by the bag, "Genius!" over the swirl
  const sg = W.sigil, su = sg.material.uniforms;
  const cl = t > T.clever[0] && t < T.clever[1], ge = t > T.genius && t < T.genius + 0.9;
  sg.visible = cl || ge;
  if (sg.visible) {
    const u = cl ? (t - T.clever[0]) / (T.clever[1] - T.clever[0]) : (t - T.genius) / 0.9;
    const at = cl ? W.bagG.localToWorld(v3(0, -0.4, 0)) : W.cr.swirlEnd(SW(1, t)).add(v3(0, 0.35, 0));
    sg.position.copy(at).addScaledVector(cam.position.clone().sub(at).normalize(), 0.6); sg.quaternion.copy(cam.quaternion);
    sg.scale.setScalar((cl ? 1.6 : 1.2) * (0.6 + 0.4 * easeOut(clamp(u * 3))));
    su.uTime.value = t; su.uIntensity.value = K.pulseEnvelope(u, 0, 0.12, 0.7, 1.0) * 1.1;
    if (su.uOpacity) su.uOpacity.value = su.uIntensity.value;
  }
}

function renderAt(t) {
  const frozen = t >= T.clever[0] && t < T.clever[1];
  const ts = frozen ? T.freezeT : t;
  applyEnv(ctx, ENV);
  W.camPos = W.camPos || v3(0, 5, -8); posePal(ts); poseYou(ts); W.scene.updateMatrixWorld(true);
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  W.camPos = sh.pos.clone();
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  creamAt(ts, cam);
  posePal(ts); poseYou(ts); poseBob(ts); W.scene.updateMatrixWorld(true);
  vfx(ts, cam);
  colourAt(t);
  W.skyP.U.time.value = t;
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const insert = ['cone', 'metal', 'star', 'coupler', 'clever', 'blue', 'hard'].includes(sh.name);
  frame(ctx, ts, sh, { steady: insert, shake: sk(T.burst, 0.4, 1.2), flash: t > T.burst && t < T.burst + 0.1 ? 0.25 * (1 - (t - T.burst) / 0.1) : 0, flashColor: '#fff6e8', shadowSpan: 30, capT: t, captionsOff: T.end - 0.05 });
  return sh.name;
}

// a part's own meshes' box in its local frame (child joints left out)
function partBox(part, skip) {
  const b = new THREE.Box3(), inv = part.matrixWorld.clone().invert();
  part.traverse((o) => { if (!o.isMesh) return; let n = o; while (n && n !== part) { if (skip.includes(n)) return; n = n.parent; }
    o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv); b.union(bb); });
  return b;
}

export async function setup() {
  ctx = await initStage('ep782', { look: 'pro', avatars: [YOU, PAL] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '78px', top: '1400px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'bored', 'grin', 'nervous', 'laugh', 'angry', 'confused', 'curious', 'blink']);
  await loadBakery();
  W.set = await bakery(scene);
  W.tr = trays(scene);
  W.cr = cream(scene);
  W.bagG = bag(); W.bagG.scale.setScalar(BAGS); scene.add(W.bagG);
  W.fingerCream = new THREE.Group(); scene.add(W.fingerCream);
  { const cm = W.cr.group.children.find((m) => m.isMesh)?.material; for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.13 + k * 0.02, 14, 10), cm); s.position.set((k - 1.5) * 0.17, Math.sin(k) * 0.05, 0); s.scale.set(1, 0.8, 1); s.castShadow = true; W.fingerCream.add(s); } }
  // sky: Ponlai clear-day plates through the window
  const plates = [];
  for (let i = 0; i < 6; i++) { try { plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: 1 }); } catch { /* not made */ } }
  W.skyP = seaSky(scene, plates, { gain: 1.0, sea: '#4d6f86', sky: '#7aa6d6' });
  // a warm rim from behind-right, the pendant's glow over the island
  const rim = new THREE.SpotLight('#ffd7a8', 260, 60, 0.6, 0.6, 1.6); rim.position.set(10, 13, -8); rim.target.position.set(1, 3.5, 0); scene.add(rim); scene.add(rim.target);
  const pend = new THREE.PointLight('#ffe2b0', 22, 22, 1.8); pend.position.set(0.6, 11.2, 0); scene.add(pend);
  // the cast
  U.skinGlow = 0.1;
  const c = makeCharacter({ avatar: YOU, alti: true, skin: '#6e4430', caustic: false, scale: QS });
  scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); W.you = c; c.m = measure(c);
  const g = makeCharacter({ avatar: PAL, alti: true, skin: '#f2c79a', caustic: false, scale: QS });
  scene.add(g.root); g.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(g); W.pal = g; g.m = measure(g);
  for (const ch of [c, g]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  // your skin a deep brown (the reference's lead)
  await retex(c, (src) => /Arm|Leg|Hand/i.test(src) ? (r, gg, b) => (isSkin(r, gg, b) ? (() => { const v = clamp(0.45 + lum(r, gg, b) * 0.75, 0.5, 1.05); return [104 * v, 66 * v, 44 * v]; })() : null) : null);
  c.root.traverse((o) => { if (o.isMesh && /t_(LeftHand|RightHand)/.test(o.material.userData.src || '')) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color('#8a5a40')); o.material.emissive?.multiply(new THREE.Color('#8a5a40')); } });
  await retex(g, () => null);
  // Bob (Animal Crossing) in the back, by the counters
  W.bob = makeVillager('bob', { unit: UNIT * 0.95 }); scene.add(W.bob.root);
  // the friend's splat spots: torso front, head, arms (in each part's frame, on its front face)
  { place(g, PP.clone(), 0); g.root.updateMatrixWorld(true);
    const tb = partBox(g.torso, [g.neck, ...g.arms]), hb = partBox(g.neck, []), R = (i) => { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); };
    for (let k = 0; k < 9; k++) SPLAT.push({ part: g.torso, p: v3(lerp(tb.min.x + 0.2, tb.max.x - 0.2, R(k)), lerp(tb.min.y + 0.3, tb.max.y - 0.15, R(k + 20)), tb.max.z - 0.03), n: v3(0, 0, 1), size: 0.16 + R(k + 40) * 0.12 });
    for (let k = 0; k < 4; k++) SPLAT.push({ part: g.neck, p: v3(lerp(hb.min.x + 0.25, hb.max.x - 0.25, R(k + 60)), lerp(hb.min.y + 0.35, hb.max.y - 0.1, R(k + 70)), hb.max.z - 0.02), n: v3(0, 0, 1), size: 0.12 + R(k + 80) * 0.08 });
    SPLAT.push({ part: g.neck, p: v3((hb.min.x + hb.max.x) / 2 + 0.1, hb.max.y - 0.03, (hb.min.z + hb.max.z) / 2), n: v3(0, 1, 0), size: 0.26 });
    for (const s of [0, 1]) { const ab = partBox(g.arms[s], [g.elbow[s]]); for (let k = 0; k < 2; k++) SPLAT.push({ part: g.arms[s], p: v3((ab.min.x + ab.max.x) / 2 + (R(k + 90 + s) - 0.5) * 0.3, lerp(ab.min.y + 0.2, ab.max.y - 0.2, R(k + 95 + s * 3)), ab.max.z - 0.03), n: v3(0, 0, 1), size: 0.14 }); }
    console.warn('ep782 torso box ' + JSON.stringify(tb) + ' head ' + JSON.stringify(hb)); }
  // effects
  const tex = K.createVfxTextureAtlas(false);
  W.vortex = new THREE.Mesh(K.createPolarRingGeometry(0.5, 2.2, 96, 12, 0.25), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#0b2f6e', colorMid: '#2e8cff', colorInner: '#9fd8ff', colorHot: '#f2fbff', additive: true }));
  W.vortex.frustumCulled = false; W.vortex.visible = false; scene.add(W.vortex);
  W.sigil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), K.createSdfSigilMaterial({ style: 2, coreColor: '#fffbe8', primaryColor: '#ffd36a', secondaryColor: '#ff9ad0' }));
  W.sigil.frustumCulled = false; W.sigil.visible = false; scene.add(W.sigil);
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0012, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  for (const o of [W.bagG, W.cr.group, W.you.root]) W.cm.keep(o);
  window.__ep782 = { W, THREE, ctx, T };
  console.warn('ep782 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ you: c.m, sx: c.sx, J: c.J }));
  return expose(ctx, renderAt, 18.9, T);
}
void easeInOut;
