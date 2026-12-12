// ep1028 "Don't Give Your Alien Cat Food": a beat-for-beat remake of YouTube Short 44jEbNYP4y0 (codebruh, 101.47 s, 9:16) on its ORIGINAL
// audio, unchanged (tools/ep1028/mkep.py: one or two white lowercase words at a time, as the Short has them).
// 0 a saucer streaks down and smashes through the back fence (1.45 impact frame) | 2.44 the little alien climbs out | 3.64 wheezing, turning
// blue | 6.2 you crouch to him | 7.76 a hose from his ship | 9.66 a plastic dome inflates | 10.92 glove sleeves; you hold him | 13.0 "the
// bubble" | 13.92 he jumps like back home and splats flat (16.34 impact frame) | 18.52 "6×" | 20.8 you dig a pond; he floats | 22.86 the stomach
// growls | 24.34 cat food (no) | 26.76 a pizza slice, then the box | 31.02 3 a.m.: the baby monitor becomes a phone | 35.84 40 pizzas on the
// porch (×17, ×40) | 38.72 you take the phone | 41.42 the fishbowl helmet, he unzips the dome, sneaks in | 46.34 eats the fridge's food, then
// the fridge (it sinks as he eats its base) | 50.06 a steel hatch | 53.62 he eats it | 55.16 Friday: a flat empty skin | 63.18 the real (big)
// one is behind you | 65.2 he walks out | 67.74 the neighbour films | 70.1 a black SUV, two men in suits | 74.22 a party hat: "a bounce
// house" (your troll face) | 77.16 one takes off his shoes and jumps in | 81.62 the growl | 83.26 the men run | 84.6 he eats the SUV | 86.24
// night, the sky | 88.88 a light | 90.6 a mothership | 91.92 the beam takes him, and you | 95.36 he builds you a home: a backyard in a glass
// tank | 99.8 a bowl of cat food.  Sets: engine/alien1028.js (metres; M() = 3.4 units a metre). Pure function of t. Debug: ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import { softTex } from '../engine/toaster769.js';
import { saucer } from '../engine/nurse855.js';
import * as K from '../engine/alien1028.js';

const { DOME, FENCE, GATE, SHIP, HOUSE_Z, DOOR_X, PORCH, KIT, ROOM, TANK, FR } = K;
const S = 3.4, M = (x, y, z) => v3(x * S, y * S, z * S), PI = Math.PI;
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
let ctx; const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep1028', qn = (k, d) => +(Q.get(k) ?? d);
// warm light (memory threejs-no-ghosting-vivid): an amber sun key, warm bounce, cream whites; night stays warm (lamps, windows, fireflies)
const BASE = { ...DAY, ...P({ top: '#3c8ae0', horizon: '#ffe2bc', haze: '#d8e6f2', sunColor: '#ffc283', hemiSky: '#ffe4c4', hemiGround: '#8a7a48' }),
  sunDir: v3(0.42, 0.66, 0.62), sunI: qn('sun', 2.5), hemiI: qn('hemi', 0.8), amb: 0.12, envI: 0.45, bounce: 0.35, exposure: qn('ex', 0.92),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.16), contrast: qn('con', 1.06), clarity: qn('cla', 0.22), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const NIGHTE = { ...BASE, ...P({ top: '#0d1338', horizon: '#3a3466', haze: '#2a2850', sunColor: '#c8c0ff', hemiSky: '#6a5a8a', hemiGround: '#3a2a20' }),
  sunDir: v3(-0.3, 0.7, -0.5), sunI: qn('nsun', 0.55), hemiI: 0.42, amb: 0.08, envI: 0.25, bounce: 0.2, exposure: qn('nex', 1.05), stars: 1, saturation: 1.1 };
const INSIDE = { ...BASE, sunI: 0.9, hemiI: 0.5, amb: 0.1, exposure: qn('iex', 1.0) };

// ---------------- rig helpers (the ep1021 set) ----------------
const _m4 = new THREE.Matrix4();
const ease = (a, b, t) => easeInOut(smooth(a, b, t));
const pulse = (a, b, c, d, t) => ease(a, b, t) * (1 - ease(c, d, t));
function rs(c) { c.reset(); c.knee.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.setScalar(c.K); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.quaternion.identity()); c.hips.position.y = c.hipY; c.hips.position.z = 0; c.hips.rotation.set(0, 0, 0); c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.neck.rotation.order = 'YXZ'; c.root.visible = false; if (c.extra) c.extra.forEach((o) => { o.visible = true; }); }
function ik(c, pivot, joint, a, b, T0, pole, k = 1) {
  c.root.updateMatrixWorld(true);
  const sc = c.root.scale.x, A0 = a * sc, B = b * sc, S0 = pivot.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(A0 - B) + 0.02 * sc, A0 + B - 0.004 * sc);
  const al = Math.acos(clamp((A0 * A0 + d * d - B * B) / (2 * A0 * d), -1, 1)), phi = PI - Math.acos(clamp((A0 * A0 + B * B - d * d) / (2 * A0 * B), -1, 1));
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
const leg = (c, sd, T0, pole, k = 1) => ik(c, c.legs[sd], c.knee[sd], c.J.thigh, c.J.shin, T0, pole, k);
const R_ = (c) => c.rightSide, L_ = (c) => c.leftSide;
function place(c, x, y, z, yaw = 0) { c.root.visible = true; c.root.position.copy(M(x, y, z)); c.root.rotation.y = yaw; c.root.updateMatrixWorld(true); }
const bpm = (c, r, u, f) => { const y = c.root.rotation.y; return c.root.position.clone().addScaledVector(rgt(y), r * S).addScaledVector(fwd(y), f * S).add(v3(0, u * S, 0)); };
function walk(c, t, sp = 8, amp = 0.55) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp * 1.2; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp * 1.2; c.arms[0].rotation.x = -p * amp * 0.8; c.arms[1].rotation.x = p * amp * 0.8; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * c.J.thigh * 0.9; }
function run(c, t, sp = 15, amp = 0.95) { const p = Math.sin(t * sp); c.legs[0].rotation.x = p * amp; c.legs[1].rotation.x = -p * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp * 1.4; c.knee[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp * 1.4; c.arms[0].rotation.x = -p * amp * 0.9; c.arms[1].rotation.x = p * amp * 0.9; c.elbow[0].rotation.x = c.elbow[1].rotation.x = -1.1 * amp; c.torso.rotation.x = 0.18 * amp; c.hips.position.y = c.hipY - (1 - Math.cos(amp * Math.abs(p))) * c.J.thigh * 0.5 + Math.abs(Math.cos(t * sp)) * 0.05 * c.J.thigh; }
function idle(c, t, ph = 0) { const s = Math.sin(t * 2.2 + ph) * 0.03; c.arms[0].rotation.z = 0.07 + s; c.arms[1].rotation.z = -0.07 - s; c.torso.rotation.x = 0.01 + 0.4 * s; }
// crouch: the feet stay planted, the hips drop `drop` metres, knees forward (leg IK to the standing ankles)
function crouch(c, drop, lean = 0.3) {
  c.root.updateMatrixWorld(true); const ank = [0, 1].map((sd) => c.knee[sd].localToWorld(v3(0, -c.J.shin, 0)));
  c.hips.position.y = c.hipY - drop * S / c.K; c.hips.position.z = -drop * 0.35 * S / c.K; c.torso.rotation.x = lean; c.root.updateMatrixWorld(true);
  const f = fwd(c.root.rotation.y); for (const sd of [0, 1]) leg(c, sd, ank[sd], f);
}
function sitGround(c, x, z, yaw, t, ph = 0) {   // sitting on the lawn, knees up, hands back on the grass
  place(c, x, 0, z, yaw); const k = c.K;
  for (const i of [0, 1]) { c.legs[i].rotation.x = -1.2; c.knee[i].rotation.x = 1.9; c.legs[i].rotation.z = (i === c.rightSide ? -1 : 1) * 0.12; }
  c.root.position.y = 0.02 * S - (c.hipY * k - c.J.thigh * k * 0.0) + 0.0; c.root.position.y = -c.hipY * k + 0.12 * S; c.root.updateMatrixWorld(true);
  c.torso.rotation.x = -0.25; idle(c, t, ph);
  arm(c, R_(c), bpm(c, 0.28, 0.06, -0.32), v3(0.3, 0, -1)); arm(c, L_(c), bpm(c, -0.28, 0.06, -0.32), v3(-0.3, 0, -1));
}
function face(c, name, t, o = {}) { if (!c.alti) return; c.setFace(name, { blink: o.closed ? true : blinkAt(t, o.ph ?? 0.3) }); }
const handP = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 0.92, 0)); };

// ---------------- the human cast ----------------
const CAST = [
  { k: 'hero', av: 'farm_ep30_boy', h: 1.78, shirt: '#2f6fc0', pants: '#3a404c', alti: true },
  { k: 'nb', av: 'farm_classic_mom', h: 1.66, shirt: '#ff5aa8', pants: '#5a3c8a' },
  { k: 'a1', av: 'farm_suit_candidate', h: 1.86, shirt: '#16181e', pants: '#14161b' },
  { k: 'a2', av: 'farm_bacon_dad_suit', h: 1.84, shirt: '#16181e', pants: '#14161b' },
];
function repaint(c, re, fn) {
  c.root.traverse((o) => { if (!o.isMesh || !o.material?.map?.image) return; if (!re.test(o.material.name || '')) return; const im = o.material.map.image, cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data; for (let i = 0; i < a.length; i += 4) { const q = fn(a[i], a[i + 1], a[i + 2]); if (q) { a[i] = q[0]; a[i + 1] = q[1]; a[i + 2] = q[2]; } } g.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = o.material.map.flipY; tx.wrapS = o.material.map.wrapS; tx.wrapT = o.material.map.wrapT; tx.anisotropy = 8; o.material = o.material.clone(); o.material.map = tx; o.material.color?.set('#ffffff'); o.material.needsUpdate = true; });
}
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const tint = (h, lo = 0.62, hi = 0.55) => { const c = hex(h); return (r, g, b) => { const l = (0.3 * r + 0.59 * g + 0.11 * b) / 255, k = lo + hi * l; return c.map((x) => Math.min(255, x * k)); }; };
function makeOne(sp, scene) {
  const c = makeCharacter({ avatar: sp.av, alti: !!sp.alti, caustic: false, scale: 1 }); scene.add(c.root); c.K = 1; c.alti = !!sp.alti;
  c.root.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  repaint(c, /UpperTorso|UpperArm|LowerArm/i, tint(sp.shirt, 0.6, 0.5)); repaint(c, /LowerTorso|UpperLeg|LowerLeg/i, tint(sp.pants, 0.6, 0.5));
  jointify(c); rs(c); c.root.position.set(0, 0, 0); c.root.scale.setScalar(1); c.root.updateMatrixWorld(true);
  const sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x)); c.leftSide = sx[0] > 0 ? 0 : 1; c.rightSide = 1 - c.leftSide;
  c.knee.forEach((j) => { j.sgn = 1; }); c.elbow.forEach((j) => { j.sgn = -1; });
  const bb = new THREE.Box3().setFromObject(c.root); const hgt = (bb.max.y - bb.min.y) / S; c.K = sp.h / hgt; c.foot = bb.min.y;
  c.root.visible = false; c.sp = sp; return c;
}
// a prop riding on a character's head: offsets in head-local units measured once (the head's top / front), metres
function onHead(c, o, up = 0, fwdM = 0, s = 1) {
  c.root.updateMatrixWorld(true); const hp = c.head.getWorldPosition(v3()), q = c.head.getWorldQuaternion(new THREE.Quaternion());
  const bb = c.headTop ?? (c.headTop = (() => { const b = new THREE.Box3().setFromObject(c.head); return { top: (b.max.y - hp.y) / (c.K * S), front: 0 }; })());
  o.visible = true; o.position.copy(hp).add(v3(0, (bb.top * c.K + up) * S, 0).applyQuaternion(q)).add(v3(0, 0, fwdM * S).applyQuaternion(q));
  o.quaternion.copy(q); o.scale.setScalar(S * s);
}

// ---------------- the alien rig in the world ----------------
const AH = 1.05;   // the rig's own height
function aPlace(A, x, y, z, yaw, h) { A.root.visible = true; A.root.scale.setScalar(S * h / AH); A.root.position.copy(M(x, y, z)); A.root.rotation.y = yaw; A.root.updateMatrixWorld(true); }
const aIK = (A, sd, T0, pole = v3(0, -1, 0.4), k = 1) => ik(A, A.sh[sd], A.el[sd], 0.16, 0.18, T0, pole, k);
const aLeg = (A, sd, T0, pole, k = 1) => ik(A, A.hip[sd], A.kn[sd], 0.17, 0.175, T0, pole, k);
const aBpm = (A, r, u, f) => { const y = A.root.rotation.y, h = A.root.scale.x / S; return A.root.position.clone().addScaledVector(rgt(y), r * S * h).addScaledVector(fwd(y), f * S * h).add(v3(0, u * S * h, 0)); };   // in rig units (×height)
function aWalk(A, t, sp = 10, amp = 0.55) { const p = Math.sin(t * sp); A.hip[0].rotation.x = p * amp; A.hip[1].rotation.x = -p * amp; A.kn[0].rotation.x = Math.max(0, -Math.cos(t * sp)) * amp * 1.3; A.kn[1].rotation.x = Math.max(0, Math.cos(t * sp)) * amp * 1.3; A.sh[0].rotation.x = -p * amp * 0.9; A.sh[1].rotation.x = p * amp * 0.9; A.hips.position.y = 0.382 - (1 - Math.cos(amp * Math.abs(p))) * 0.17 * 0.9; A.spine.rotation.z = 0.06 * p; }
function aIdle(A, t, ph = 0) { const s = Math.sin(t * 2.4 + ph); A.spine.rotation.x = 0.02 * s; A.head.rotation.z = 0.04 * Math.sin(t * 1.3 + ph); A.sh[0].rotation.z = -0.14 - 0.03 * s; A.sh[1].rotation.z = 0.14 + 0.03 * s; A.belly.scale.set(1 + 0.02 * s, 0.95, 0.9); }
function aCrouch(A, drop) {   // feet planted, hips drop (rig units)
  A.root.updateMatrixWorld(true); const ank = [0, 1].map((sd) => A.kn[sd].localToWorld(v3(0, -0.16, 0)));
  A.hips.position.y = 0.382 - drop; A.root.updateMatrixWorld(true); const f = fwd(A.root.rotation.y); for (const sd of [0, 1]) aLeg(A, sd, ank[sd], f);
}
const chomp = (A, t, on = 1, sp = 16) => { A.mouth.scale.y = 0.18 + on * 0.9 * Math.max(0, Math.sin(t * sp)); A.mouth.scale.x = 1.3 + on * 0.5 * Math.max(0, Math.sin(t * sp)); A.head.rotation.x = -0.12 * on * Math.max(0, Math.sin(t * sp)); };
const growl = (A, t, k) => { const w = k * (0.12 * Math.sin(t * 55) + 0.08 * Math.sin(t * 31)); A.belly.scale.set(1 + w, 0.95 - w * 0.5, 0.9 + w); };
const gaze = (A, dx) => A.eyes.forEach((e) => { e.userData.hl.position.x = (e.position.x < 0 ? 1 : -1) * 0.025 + dx; });
// sitting on the ground, legs out in a V (the bounce house)
function aSitV(A, x, z, yaw, h, t) {
  aPlace(A, x, 0, z, yaw, h); A.hips.position.y = 0.075; A.root.updateMatrixWorld(true);
  for (const sd of [0, 1]) { A.hip[sd].rotation.set(-1.45, 0, (sd ? 1 : -1) * 0.55); A.kn[sd].rotation.x = 0.25; A.ft[sd].rotation.x = 0.9; }
  A.spine.rotation.x = -0.08; aIdle(A, t);
  A.sh[0].rotation.set(0.1, 0, -0.75); A.sh[1].rotation.set(0.1, 0, 0.75); A.el[0].rotation.x = -0.3; A.el[1].rotation.x = -0.3;
}

// ---------------- word times (faster-whisper, video-farm assets/youtube/44jEbNYP4y0/analysis/words.json) ----------------
const T = { hit: 1.45, home: 2.44, wheeze: 3.64, blue: 4.84, cant: 6.2, hose: 7.76, dome: 9.66, gloves: 10.92, bubble: 13.0, jump: 13.92, splat: 16.34, six: 18.52,
  dig: 20.8, pond: 21.5, growl: 22.86, cat: 24.34, wont: 25.6, pizza: 26.76, eat: 28.56, box: 29.84, night: 31.02, phone: 32.7, call: 34.3, morning: 35.84,
  take: 38.72, nomore: 40.12, night2: 41.42, unzip: 43.72, sneak: 44.7, kitchen: 46.34, fridge: 48.3, hatch: 50.06, eatHatch: 53.62, friday: 55.16, flat: 56.5,
  empty: 57.44, broke: 58.98, shed: 60.56, behind: 63.18, out: 65.2, neighbor: 67.74, suv: 70.1, men: 71.84, hat: 74.22, bounce: 75.96, shoes: 77.16,
  jumpIn: 78.58, still: 79.6, growl2: 81.62, menOut: 83.26, suvEat: 84.6, sky: 86.24, light: 88.88, moon: 90.6, beam: 91.92, you: 93.64, build: 95.36,
  tank: 97.04, bowl: 99.8 };
const nightAt = (t) => (t >= T.night && t < T.morning) || (t >= T.night2 && t < T.hatch) || (t >= T.sky && t < T.build);

// dome-local point -> world metres
const DW = (x, y, z) => v3(DOME.x + x, y, DOME.z + z);
const HERO_GLOVE = { x: 0, z: 0 };   // set in setup: where you stand to use the gloves (metres)
// in-dome spots (dome-local x, z): the jump / splat, the pond, the gloves' lift, the hungry scene, the monitor, the fishbowl, Friday
const LP = { jump: [0.35, -0.55], pond: [-1.1, -0.7], lift: [0, 1.55], hungry: [0.15, 0.85], bowl: [0.05, 1.5], can: [-0.4, 1.55], box: [0.75, 1.05], mon: [0.1, -0.3], take: [0.15, 1.25], fish: [0.3, 0.5], skin: [0.25, -1.0], heroF: [0.0, 0.4], big: [-0.1, 1.45] };
const dw = (x, y, z) => [DOME.x + x, y, DOME.z + z];

// ---------------- the cast per beat ----------------
function cast(t) {
  const H = W.c.hero, NB = W.c.nb, A1 = W.c.a1, A2 = W.c.a2, Al = W.al, Big = W.big, Sk = W.skin;
  W.cast.forEach(rs); [Al, Big, Sk].forEach((a) => a.reset());
  W.props.forEach((o) => { o.visible = false; });
  const D = W.D; D.rest(0, t); D.rest(1, t); D.sleeves.forEach((sl) => { const k = ease(T.gloves - 0.05, T.gloves + 0.25, t); sl.s.visible = k > 0.01; sl.s.scale.setScalar(Math.max(0.01, k)); });
  const gloveUse = (tgtL, tgtR, kk = 1) => {   // you stand at the gloves, hands on the flanges; the sleeves reach to the targets (world metres)
    place(H, HERO_GLOVE.x, 0, HERO_GLOVE.z, PI); idle(H, t);
    const fl = D.sleeves.map((s) => s.fl.getWorldPosition(v3()));
    arm(H, R_(H), fl[0].clone().add(v3(0, -0.02 * S, 0.05 * S)), v3(-1, -1, 0), kk); arm(H, L_(H), fl[1].clone().add(v3(0, -0.02 * S, 0.05 * S)), v3(1, -1, 0), kk);
    if (tgtL) D.reach(0, tgtL.clone().sub(DW(0, 0, 0))); if (tgtR) D.reach(1, tgtR.clone().sub(DW(0, 0, 0)));
  };
  const sleeveHand = (i) => D.sleeves[i].hand.getWorldPosition(v3());
  const gloveCtr = () => sleeveHand(0).add(sleeveHand(1)).multiplyScalar(0.5);
  const ah = 0.85;   // the little one's height
  // ======== the crash and the first minutes ========
  if (t < T.hose) {
    if (t < T.home + 0.5) { place(H, 2.6, 0, 4.2, PI + 0.6); idle(H, t); face(H, t < T.hit ? 'surprised' : 'shocked', t); H.neck.rotation.x = t < T.hit ? -0.35 : -0.05;
      if (t > T.hit) { const k = pulse(T.hit, T.hit + 0.15, 2.2, 2.6, t); arm(H, R_(H), bpm(H, -0.2, 1.55, 0.3), v3(-1, 0, 0), k); arm(H, L_(H), bpm(H, 0.2, 1.55, 0.3), v3(1, 0, 0), k); } }
    if (t >= T.home - 0.1 && t < T.wheeze + 0.4) {   // he climbs out over the hull and steps down, then walks to the middle of the lawn
      const k1 = ease(T.home, 3.05, t), k2 = ease(3.1, 4.05, t);
      const p0 = v3(-6.2, 0.62, -4.55), p1 = v3(-5.1, 0, -3.9), p2 = v3(-1.4, 0, -2.4);
      const p = k2 > 0 ? p1.clone().lerp(p2, k2) : p0.clone().lerp(p1, k1); const hop = k2 > 0 ? 0 : Math.sin(k1 * PI) * 0.35;
      aPlace(Al, p.x, p.y + hop, p.z, Math.atan2(p2.x - p1.x, p2.z - p1.z), ah); if ((k2 > 0 && k2 < 1) || (k1 > 0 && k1 < 1)) aWalk(Al, t, 12, 0.5); else aIdle(Al, t);
      if (t > 3.5) { const w = ease(3.5, T.wheeze + 0.4, t); aPlace(Al, p2.x, 0, p2.z, lerp(Al.root.rotation.y, 0.4, w), ah); aIdle(Al, t); }
    }
    if (t >= T.home + 0.5 && t < T.hose) {   // you walk over; at "can't breathe" you crouch, hands out
      const k = ease(T.home + 0.5, 4.6, t); const hx = lerp(2.6, -0.55, k), hz = lerp(4.2, -0.95, k);
      place(H, hx, 0, hz, Math.atan2(-1.4 - hx, -2.4 - hz)); if (k > 0 && k < 1) walk(H, t, 8, 0.5); else idle(H, t);
      if (t > T.cant - 0.2) { const c = ease(T.cant - 0.2, T.cant + 0.35, t); crouch(H, 0.48 * c, 0.35 * c); const ha = bpm(H, 0, 0.75, 0.55); arm(H, R_(H), ha.clone().add(bpm(H, -0.12, 0, 0).sub(H.root.position)), v3(-1, -1, 0), c); arm(H, L_(H), ha.clone().add(bpm(H, 0.12, 0, 0).sub(H.root.position)), v3(1, -1, 0), c); }
      face(H, t > T.blue ? 'shocked' : 'surprised', t);
    }
    if (t >= T.wheeze) {   // wheezing, hands at the throat, swaying, turning blue
      aPlace(Al, -1.4, 0, -2.4, 0.4, ah); aIdle(Al, t); const wz = ease(T.wheeze, T.wheeze + 0.3, t), sw = Math.sin(t * 7);
      aIK(Al, 0, aBpm(Al, -0.035, 0.6, 0.06), v3(-1, -0.3, 0.5), wz); aIK(Al, 1, aBpm(Al, 0.035, 0.6, 0.06), v3(1, -0.3, 0.5), wz);
      Al.spine.rotation.x = 0.12 * wz + 0.05 * sw * wz; Al.head.rotation.x = -0.2 * wz + 0.1 * Math.max(0, sw); Al.mouth.scale.y = 0.18 + 0.7 * wz * (0.5 + 0.5 * Math.sin(t * 11));
      Al.tint(ease(T.blue, 5.7, t)); Al.root.rotation.z = 0.05 * sw * wz;
    }
    return;
  }
  if (t < T.gloves) {   // ---- the hose, the dome
    aPlace(Al, -1.2, 0, -2.4, 0.5, ah); aIdle(Al, t); const sw = Math.sin(t * 7), rec = ease(T.dome + 0.5, T.gloves, t);
    aIK(Al, 0, aBpm(Al, -0.035, 0.6, 0.06), v3(-1, -0.3, 0.5), 1 - rec); aIK(Al, 1, aBpm(Al, 0.035, 0.6, 0.06), v3(1, -0.3, 0.5), 1 - rec);
    Al.spine.rotation.x = 0.12 * (1 - rec) + 0.05 * sw * (1 - rec); Al.tint(1 - rec); Al.mouth.scale.y = 0.18 + 0.6 * (1 - rec) * (0.5 + 0.5 * Math.sin(t * 11));
    if (rec > 0.6) { Al.spine.rotation.x = -0.12 * (rec - 0.6) / 0.4; Al.sh[0].rotation.z = -0.5 * pulse(10.3, 10.5, 10.7, 10.92, t) - 0.14; Al.sh[1].rotation.z = 0.5 * pulse(10.3, 10.5, 10.7, 10.92, t) + 0.14; }
    // you: from the ship's side, dragging the hose's end along to the dome's ring, then stepping back
    const k = ease(8.2, 9.4, t), cv = W.hose.userData.curve, end = cv.getPointAt(Math.max(0.02, k));
    if (t < 8.2) { const w = ease(T.hose, 8.15, t); const p = v3(-0.55, 0, -0.95).lerp(v3(-5.4, 0, -3.9), w); place(H, p.x, 0, p.z, Math.atan2(-5.6 - p.x, -4.5 - p.z)); if (w > 0 && w < 1) run(H, t, 13, 0.8); else idle(H, t); }
    else if (t < 9.5) { const tg = cv.getPointAt(Math.min(1, k + 0.06)); place(H, end.x + 0.25, 0, end.z + 0.45, Math.atan2(tg.x - end.x, tg.z - end.z)); if (k < 1) walk(H, t, 9, 0.45); else idle(H, t);
      const hp = M(end.x, 0.55 + 0.25 * (1 - ease(9.2, 9.5, t)), end.z); arm(H, R_(H), hp, v3(0, -1, 0)); arm(H, L_(H), hp.clone().add(M(0.05, 0.05, 0.08)), v3(0, -1, 0)); H.torso.rotation.x = 0.35; }
    else { const b = ease(9.5, 9.95, t); place(H, lerp(-2.7, -3.9, b), 0, lerp(-2.95, -2.0, b), 0.9); idle(H, t); H.neck.rotation.x = -0.3 * ease(9.7, 10.2, t); }
    face(H, t > T.dome ? 'surprised' : 'focused', t);
    return;
  }
  if (t < T.jump) {   // ---- the gloves: hands in, the sleeves reach in, you lift him up, set him down
    const hold = ease(12.0, 12.6, t) * (1 - ease(T.bubble + 0.05, T.bubble + 0.5, t)), lift = hold;
    const ap = DW(LP.lift[0], 0, LP.lift[1]); aPlace(Al, ap.x, 0.55 * lift, ap.z, 0, ah); aIdle(Al, t);
    if (lift > 0.02) { for (const sd of [0, 1]) { Al.hip[sd].rotation.x = -0.2 * lift; Al.kn[sd].rotation.x = 0.4 * lift; } Al.sh[0].rotation.z = -0.6 * lift; Al.sh[1].rotation.z = 0.6 * lift; Al.spine.rotation.x = -0.1 * lift; }
    const into = ease(11.0, 11.6, t), wig = 0.06 * Math.sin(t * 6) * (1 - hold);
    const sideL = aBpm(Al, 0.11, 0.46, 0.0), sideR = aBpm(Al, -0.11, 0.46, 0.0);   // under his arms
    const idleL = DW(-0.34, 1.0 + wig, 1.6), idleR = DW(0.34, 1.0 - wig, 1.6);
    const tL = idleL.clone().lerp(sideR.clone().divideScalar(S), ease(11.6, 12.05, t)), tR = idleR.clone().lerp(sideL.clone().divideScalar(S), ease(11.6, 12.05, t));
    if (t < T.bubble + 0.3) { gloveUse(into > 0 ? tL : null, into > 0 ? tR : null, into); if (into <= 0) { D.rest(0, t); D.rest(1, t); } face(H, hold > 0.5 ? 'happy' : 'focused', t); }
    else { const b = ease(T.bubble + 0.3, T.bubble + 0.8, t); place(H, HERO_GLOVE.x + 0.9 * b, 0, HERO_GLOVE.z + 0.6 * b, PI + 0.4 * b); idle(H, t); face(H, 'happy', t); }
    return;
  }
  if (t < T.dig) {   // ---- jumping, the splat, "6×"
    const ap = DW(LP.jump[0], 0, LP.jump[1]); aPlace(Al, ap.x, 0, ap.z, 0.2, ah); aIdle(Al, t);
    const c1 = pulse(14.25, 14.5, 14.58, 14.65, t), j1 = Math.max(0, Math.sin(clamp((t - 14.58) / 0.42) * PI)) * 0.28;
    const c2 = pulse(15.55, 15.95, 16.02, 16.08, t), j2 = Math.max(0, Math.sin(clamp((t - 16.02) / 0.32) * PI)) * 0.2 * (t < 16.18 ? 1 : 0);
    const fall = t > 16.18 && t < T.splat ? 0.2 * (1 - clamp((t - 16.18) / 0.16)) : 0;
    if (t < T.splat) { if (c1 > 0 || c2 > 0) aCrouch(Al, 0.12 * Math.max(c1, c2)); Al.root.position.y = (j1 + j2 + fall) * S;
      const arms = Math.max(c1, c2, (j1 + j2) > 0.01 ? 1 : 0); Al.sh[0].rotation.set(-2.4 * arms * (j1 + j2 > 0.01 ? 1 : 0.3), 0, -0.3 * arms - 0.14); Al.sh[1].rotation.set(-2.4 * arms * (j1 + j2 > 0.01 ? 1 : 0.3), 0, 0.3 * arms + 0.14);
      if (t > 15.0 && t < 15.5) { const w = pulse(15.0, 15.05, 15.2, 15.5, t); Al.root.scale.y = Al.root.scale.x * (1 - 0.18 * w); }
      Al.mouth.scale.y = 0.18 + 0.5 * (j1 + j2 > 0.02 ? 1 : 0); }
    else {   // flat like jell-o: squashed to a puddle with a decaying wobble, limbs splayed; slowly re-forms after 20.3
      const age = t - T.splat, wob = Math.exp(-age * 3.2) * Math.sin(age * 22), re = ease(20.3, 20.8, t);
      const fl = lerp(0.16 + 0.05 * wob, 1, re); Al.root.scale.y = Al.root.scale.x * fl; Al.root.scale.x *= lerp(1.7 - 0.25 * wob, 1, re); Al.root.scale.z *= lerp(1.7 - 0.25 * wob, 1, re);
      for (const sd of [0, 1]) { Al.sh[sd].rotation.set(-0.6 * (1 - re), 0, (sd ? 1 : -1) * 1.4 * (1 - re) + (sd ? 0.14 : -0.14)); Al.hip[sd].rotation.set(-0.2 * (1 - re), 0, (sd ? 1 : -1) * 0.7 * (1 - re)); }
      Al.mouth.scale.y = 0.5 * (1 - re) + 0.18; }
    // you outside, watching (wincing at the splat)
    place(H, 1.4, 0, 1.25, PI - 0.25); idle(H, t); face(H, t > T.splat ? (t > T.six ? 'skeptic' : 'shocked') : 'happy', t);
    if (t > T.splat && t < T.six) { const k = pulse(T.splat, T.splat + 0.15, 17.6, 18.0, t); arm(H, R_(H), bpm(H, -0.06, 1.58, 0.16), v3(-1, 0, 0), k); arm(H, L_(H), bpm(H, 0.06, 1.58, 0.16), v3(1, 0, 0), k); }
    return;
  }
  if (t < T.growl) {   // ---- the pond: you dig, he floats
    const pp = DW(LP.pond[0], 0, LP.pond[1]);
    if (t < T.pond) { place(H, pp.x + 0.55, 0, pp.z + 0.75, PI + 0.6); const s = Math.sin((t - T.dig) * 9); crouch(H, 0.12 + 0.08 * Math.max(0, s), 0.4 + 0.2 * Math.max(0, s));
      const sh = W.shovel; sh.visible = true; const gp = bpm(H, 0.0, 0.85 + 0.1 * s, 0.45); arm(H, R_(H), gp, v3(-1, 0, 0)); arm(H, L_(H), gp.clone().add(v3(0, 0.3 * S, 0)), v3(1, 0, 0));
      sh.position.copy(gp).add(v3(0, -0.55 * S, 0)); sh.scale.setScalar(S); sh.rotation.set(0.35 + 0.25 * s, H.root.rotation.y, 0); face(H, 'focused', t);
      const ap = DW(LP.jump[0], 0, LP.jump[1]); aPlace(Al, ap.x, 0, ap.z, -0.6, ah); aIdle(Al, t); }
    else { const bob = 0.03 * Math.sin(t * 3); aPlace(Al, pp.x, -0.36 + bob, pp.z, 0.3, ah); aIdle(Al, t);   // floating: the water disc hides him below the chest
      Al.sh[0].rotation.set(0.0, 0, -1.25 + 0.15 * Math.sin(t * 2)); Al.sh[1].rotation.set(0.0, 0, 1.25 - 0.15 * Math.sin(t * 2)); Al.spine.rotation.x = -0.25; Al.head.rotation.x = -0.15; Al.mouth.scale.set(1.8, 0.45, 0.35);
      place(H, 1.4, 0, 1.25, PI - 0.25); idle(H, t); face(H, 'happy', t); }
    return;
  }
  if (t < T.night) {   // ---- hungry: the growl, cat food (no), the pizza slice, then the box
    const ap = DW(LP.hungry[0], 0, LP.hungry[1]);
    aPlace(Al, ap.x, 0, ap.z, 0, ah); aIdle(Al, t);
    W.catCan.visible = W.catBowl.visible = t >= T.cat;
    if (t < T.cat) { const g = ease(T.growl + 0.3, T.growl + 0.5, t); aIK(Al, 0, aBpm(Al, -0.04, 0.44, 0.12), v3(-1, -0.4, 0.3), g); aIK(Al, 1, aBpm(Al, 0.04, 0.43, 0.12), v3(1, -0.4, 0.3), g); growl(Al, t, pulse(T.growl + 0.5, T.growl + 0.6, 23.6, 23.9, t)); Al.head.rotation.x = 0.3 * g; }
    if (t >= T.cat && t < T.pizza) {   // he looks at the bowl, folds his arms, turns his head away
      const no = ease(T.wont, T.wont + 0.35, t); Al.head.rotation.y = 0.9 * no; Al.head.rotation.x = 0.35 * (1 - no) - 0.1 * no;
      aIK(Al, 0, aBpm(Al, 0.05, 0.52, 0.1), v3(-1, 0, 0.5), no); aIK(Al, 1, aBpm(Al, -0.05, 0.5, 0.11), v3(1, 0, 0.5), no); }
    // the gloves: put the bowl down (cat), then the slice
    const bowlP = DW(LP.bowl[0], 0.0, LP.bowl[1]);
    if (t < T.cat) { place(H, HERO_GLOVE.x + 0.9, 0, HERO_GLOVE.z + 0.55, PI + 0.35); idle(H, t); face(H, 'skeptic', t); }
    else if (t < T.pizza) { const k = ease(T.cat, T.cat + 0.5, t), back = ease(25.2, 25.6, t); gloveUse(bowlP.clone().add(v3(-0.12, 0.12 + 0.2 * back, 0.05 + 0.25 * back)), bowlP.clone().add(v3(0.12, 0.12 + 0.2 * back, 0.05 + 0.25 * back)), k); face(H, t > T.wont + 0.3 ? 'sad' : 'happy', t); }
    else { const give = ease(T.pizza, 27.6, t), taken = t > 27.9; const sp = DW(LP.hungry[0], 0.72, LP.hungry[1] + 0.42);
      const tl = sp.clone().add(v3(-0.06, -0.02, 0.18 * (1 - give))), tr = sp.clone().add(v3(0.06, -0.02, 0.18 * (1 - give)));
      gloveUse(taken ? DW(-0.34, 1.0, 1.6).lerp(DW(-0.25, 0.9, 1.3), 0.5) : tl, taken ? DW(0.34, 1.0, 1.6).lerp(DW(0.25, 0.9, 1.3), 0.5) : tr, 1);
      face(H, t > T.box ? 'shocked' : 'happy', t);
      const sl = W.slice; if (!taken) { sl.visible = true; sl.position.copy(gloveCtr()); sl.scale.setScalar(S); sl.rotation.set(0, PI, 0); }
      else if (t < T.box) {   // he holds it to his mouth and chomps it away
        aIK(Al, 0, aBpm(Al, -0.05, 0.75, 0.16), v3(-1, -0.5, 0)); aIK(Al, 1, aBpm(Al, 0.05, 0.75, 0.16), v3(1, -0.5, 0)); const hp = Al.hand[0].getWorldPosition(v3()).add(Al.hand[1].getWorldPosition(v3())).multiplyScalar(0.5);
        sl.visible = true; sl.position.copy(hp).add(v3(0, 0.01 * S, 0)); sl.rotation.set(-1.1, 0, 0); sl.scale.setScalar(S); sl.bite(ease(T.eat, 29.4, t)); chomp(Al, t, t > T.eat - 0.1 && t < 29.5 ? 1 : 0); }
      // the box: on the floor beside him; he lifts it, it vanishes chomp by chomp
      const bx = W.pbox; bx.visible = true; const bp = DW(LP.box[0], 0, LP.box[1]);
      if (t < T.box) { bx.position.copy(M(bp.x, 0, bp.z)); bx.rotation.set(0, -0.4, 0); bx.scale.setScalar(S); bx.userData.lid.rotation.x = -1.9; bx.userData.pizza.visible = false; }
      else { aIK(Al, 0, aBpm(Al, -0.12, 0.74, 0.18), v3(-1, -0.5, 0)); aIK(Al, 1, aBpm(Al, 0.12, 0.74, 0.18), v3(1, -0.5, 0)); const hp = Al.hand[0].getWorldPosition(v3()).add(Al.hand[1].getWorldPosition(v3())).multiplyScalar(0.5);
        const e = ease(T.box + 0.25, 30.95, t); bx.position.copy(hp).add(v3(0, -0.02 * S, 0)); bx.rotation.set(-1.25, 0, 0); bx.scale.set(S * (1 - 0.95 * e), S, S * (1 - 0.95 * e)); bx.visible = e < 0.97; bx.userData.lid.rotation.x = -0.6; chomp(Al, t, t > T.box + 0.15 ? 1 : 0, 18); Al.eyes.forEach((ey) => ey.scale.setScalar(1 + 0.1 * Math.sin(t * 3))); }
    }
    return;
  }
  if (t < T.morning) {   // ---- 3 a.m.: the monitor becomes a phone; "calling home"
    const ap = DW(LP.mon[0], 0, LP.mon[1]); aPlace(Al, ap.x, 0, ap.z, 0.15, ah); Al.hips.position.y = 0.09; for (const sd of [0, 1]) { Al.hip[sd].rotation.set(-1.45, 0, (sd ? 1 : -1) * 0.3); Al.kn[sd].rotation.x = 1.2; } aIdle(Al, t);
    const mo = W.mon; mo.visible = true; const mp = aBpm(Al, 0, 0, 0.32); mo.position.copy(mp); mo.rotation.set(0, Al.root.rotation.y, 0); mo.scale.setScalar(S * 1.6); mo.phone(ease(32.75, 33.5, t)); mo.blink(t);
    if (t < T.call) { const tk = Math.sin(t * 13); aIK(Al, 0, aBpm(Al, -0.06, 0.2 + 0.03 * tk, 0.32), v3(-1, -0.4, 0)); aIK(Al, 1, aBpm(Al, 0.07, 0.24 - 0.03 * tk, 0.3), v3(1, -0.4, 0)); Al.head.rotation.x = 0.4; mo.userData.handset.visible = true; }
    else { aIK(Al, 1, aBpm(Al, 0.12, 0.8, 0.02), v3(1, -0.4, 0.2)); Al.head.rotation.z = 0.25; const hs = mo.userData.handset; hs.visible = false; const hh = W.handset; hh.visible = true; hh.position.copy(Al.hand[1].getWorldPosition(v3())); hh.quaternion.copy(Al.head.getWorldQuaternion(new THREE.Quaternion())); hh.rotateZ(-PI / 2); hh.scale.setScalar(S * 1.6); chomp(Al, t, 0.4, 9); }
    return;
  }
  if (t < T.take) {   // ---- the porch: 40 pizzas, you in the doorway
    const op = ease(36.0, 36.5, t);
    place(H, DOOR_X, PORCH.h, HOUSE_Z - 0.55 + 0.0 * op, PI); idle(H, t); face(H, t > 37.3 ? 'shocked' : 'surprised', t); H.neck.rotation.x = 0.3 * ease(36.3, 36.8, t);
    if (t > 37.3) { const k = ease(37.3, 37.5, t); arm(H, R_(H), bpm(H, -0.15, 1.62, 0.12), v3(-1, 0, 0), k); arm(H, L_(H), bpm(H, 0.15, 1.62, 0.12), v3(1, 0, 0), k); }
    return;
  }
  if (t < T.night2) {   // ---- you take the phone away; "no more pizza"
    const ap = DW(LP.take[0], 0, LP.take[1]); aPlace(Al, ap.x, 0, ap.z, 0, ah); aIdle(Al, t);
    const pull = ease(39.0, 39.6, t), mo = W.mon; mo.visible = true; mo.phone(1); mo.blink(t); mo.scale.setScalar(S * 1.6);
    const reach = ease(T.take, 39.0, t), held = DW(LP.take[0], 0.55, LP.take[1] + 0.35).lerp(DW(0.0, 1.35, 2.2), pull);
    if (pull < 0.05) { aIK(Al, 0, aBpm(Al, -0.06, 0.5, 0.22), v3(-1, -0.4, 0)); aIK(Al, 1, aBpm(Al, 0.06, 0.5, 0.22), v3(1, -0.4, 0)); }
    else { Al.sh[0].rotation.x = -1.2 * (1 - pull); Al.sh[1].rotation.x = -1.2 * (1 - pull); }
    gloveUse(held.clone().add(v3(-0.08, 0.02, 0.06 * (1 - reach))), held.clone().add(v3(0.08, 0.02, 0.06 * (1 - reach))), 1);
    mo.position.copy(gloveCtr()).add(v3(0, -0.12 * S, 0)); mo.rotation.set(0, 0, 0);
    const sad = ease(T.nomore, T.nomore + 0.4, t); Al.head.rotation.x = 0.35 * sad; Al.spine.rotation.x = 0.15 * sad; Al.sh[0].rotation.z = -0.1; Al.sh[1].rotation.z = 0.1; Al.eyes.forEach((e) => e.scale.set(1, 1 - 0.25 * sad, 1));
    face(H, t > T.nomore ? 'smug' : 'angry', t);
    return;
  }
  if (t < T.kitchen) {   // ---- the fishbowl, the zipper, the sneak
    const fb = W.fbowl; const zp = W.D.zipTop;
    if (t < T.unzip) { const ap = DW(LP.fish[0], 0, LP.fish[1]); aPlace(Al, ap.x, 0, ap.z, -0.2, ah); aIdle(Al, t);
      const up = ease(42.3, 42.9, t), on = ease(42.9, 43.3, t);
      if (on < 1) { aIK(Al, 0, aBpm(Al, -0.1, lerp(0.3, 1.12, up) - 0.25 * on, 0.18 * (1 - on)), v3(-1, 0, 0.4)); aIK(Al, 1, aBpm(Al, 0.1, lerp(0.3, 1.12, up) - 0.25 * on, 0.18 * (1 - on)), v3(1, 0, 0.4)); }
      fb.visible = true; const hd = Al.head.getWorldPosition(v3()); const hs = Al.root.scale.x / S; const carry = v3(0, (lerp(0.32, 1.22, up)) * S * hs, 0.2 * S * hs * (1 - on));
      fb.position.copy(on > 0 ? hd.clone().add(v3(0, 0.2 * S * hs, 0)).lerp(Al.root.position.clone().add(carry), 1 - on) : Al.root.position.clone().add(carry)); fb.scale.setScalar(S * hs * 1.0); fb.rotation.set(0, 0, 0); }
    else if (t < T.sneak) {   // at the zipper (inside), reaching up to the tab, pulling it down; the flap swings out
      const zd = DW(0, 0, 0).add(v3(zp.x, 0, zp.z)); const inw = v3(-zp.x, 0, -zp.z).normalize();
      const ap = zd.clone().addScaledVector(inw, 0.45); aPlace(Al, ap.x, 0, ap.z, Math.atan2(-inw.x, -inw.z), ah); aIdle(Al, t);
      const k = ease(43.85, 44.45, t), tab = W.D.tab.getWorldPosition(v3()); aIK(Al, 1, tab, v3(1, 0, 0.3)); aIK(Al, 0, aBpm(Al, -0.08, 0.6, 0.1), v3(-1, -0.4, 0)); if (k > 0.7) { Al.spine.rotation.x = 0.2; }
      fb.visible = true; fb.position.copy(Al.head.getWorldPosition(v3())).add(v3(0, 0.2 * S * Al.root.scale.x / S, 0)); fb.scale.setScalar(Al.root.scale.x * 1.0); void k; }
    else {   // tiptoe out of the flap, across the yard to the back door
      const zd = DW(0, 0, 0).add(v3(zp.x, 0, zp.z)); const out = v3(zp.x, 0, zp.z).normalize(); const p0 = zd.clone().addScaledVector(out, -0.2), p1 = zd.clone().addScaledVector(out, 1.0), p2 = v3(DOOR_X - 0.2, 0, PORCH.z0 - 0.5);
      const k = ease(T.sneak, 46.2, t); const p = k < 0.25 ? p0.clone().lerp(p1, k / 0.25) : p1.clone().lerp(p2, (k - 0.25) / 0.75); const nx = k < 0.25 ? p1.clone().sub(p0) : p2.clone().sub(p1);
      aPlace(Al, p.x, 0, p.z, Math.atan2(nx.x, nx.z), ah); aWalk(Al, t, 13, 0.42); Al.spine.rotation.x = 0.25; Al.sh[0].rotation.set(-0.5, 0, -0.5); Al.sh[1].rotation.set(-0.5, 0, 0.5); Al.el[0].rotation.x = -1.4; Al.el[1].rotation.x = -1.4; Al.hips.position.y -= 0.02;
      fb.visible = true; fb.position.copy(Al.head.getWorldPosition(v3())).add(v3(0, 0.2 * S * Al.root.scale.x / S, 0)); fb.scale.setScalar(Al.root.scale.x * 1.0); }
    return;
  }
  if (t < T.hatch) {   // ---- the kitchen: the food, then the fridge (its base eaten, the rest sinks down)
    const Kt = W.Kt, fp = v3(KIT.x - 1.35, 0, KIT.z - 2.18);
    const ap = v3(fp.x + 0.2, 0, fp.z + FR.d / 2 + 0.42); aPlace(Al, ap.x, 0, ap.z, PI + 0.15, ah); aIdle(Al, t);
    const fb = W.fbowl; fb.visible = t < 47.0; fb.position.copy(Al.head.getWorldPosition(v3())).add(v3(0, 0.2 * Al.root.scale.x, 0)); fb.scale.setScalar(Al.root.scale.x); if (t > 46.6 && t < 47.0) { fb.position.y += (t - 46.6) * 2 * S * 0; }
    if (t >= 46.6 && t < 47.0) { fb.visible = true; const k = ease(46.6, 47.0, t); fb.position.copy(Al.head.getWorldPosition(v3())).add(v3(0.5 * S * 0.85 * k, (0.2 - 0.2 * k) * Al.root.scale.x / S * S, 0.3 * k * S)); fb.position.y = lerp(fb.position.y, 0.17 * S, k); }
    if (t >= 47.0) { fb.visible = true; fb.position.copy(M(fp.x + 0.75, 0.17, fp.z + 0.95)); fb.scale.setScalar(Al.root.scale.x); }
    if (t < T.fridge) {   // grab and gobble: hands into the fridge and back to the mouth, the food vanishing
      const ph = (t * 3.2) % 1; const into = ph < 0.5; const tgt = into ? M(fp.x + 0.15 * Math.sin(t * 5), 0.55 + 0.25 * Math.sin(t * 2.3), fp.z + 0.1) : aBpm(Al, 0, 0.68, 0.15);
      aIK(Al, 0, tgt, v3(-1, -0.3, 0.3)); aIK(Al, 1, into ? aBpm(Al, 0.06, 0.68, 0.15) : M(fp.x - 0.1, 0.35, fp.z + 0.1), v3(1, -0.3, 0.3)); chomp(Al, t, 1, 20); Al.spine.rotation.x = 0.1;
    } else {   // he bites the fridge's base, crouched
      aCrouch(Al, 0.1); Al.spine.rotation.x = 0.35; aIK(Al, 0, aBpm(Al, -0.15, 0.4, 0.32), v3(-1, -0.3, 0.3)); aIK(Al, 1, aBpm(Al, 0.15, 0.4, 0.32), v3(1, -0.3, 0.3)); chomp(Al, t, 1, 18); }
    return;
  }
  if (t < T.friday) {   // ---- the steel hatch; he eats it
    const hw = W.D.hatch.userData.pw.clone(), out = hw.clone().sub(M(DOME.x, hw.y / S, DOME.z)).setY(0).normalize();
    const sp = hw.clone().addScaledVector(out, (0.55 + 1.1 * ease(53.0, 53.7, t)) * S); place(H, sp.x / S + rgt(Math.atan2(-out.x, -out.z)).x * 0.25, 0, sp.z / S + rgt(Math.atan2(-out.x, -out.z)).z * 0.25, Math.atan2(-out.x, -out.z)); idle(H, t);
    if (t < T.eatHatch) {
      const fit = ease(50.3, 50.95, t);
      if (t < 50.95) { const hh = W.D.hatch; hh.visible = true; const p0 = W.D.hatch.userData.p0; hh.position.copy(p0).add(v3(out.x, 0, out.z).multiplyScalar(0.7 * (1 - fit))); hh.position.y = p0.y + 0.1 * (1 - fit);
        const hp = hw.clone(); arm(H, R_(H), hp.clone().add(v3(0, 0.45 * S, 0)).addScaledVector(out, 0.05 * S), v3(-1, -1, 0)); arm(H, L_(H), hp.clone().add(v3(0, -0.45 * S, 0)).addScaledVector(out, 0.05 * S), v3(1, -1, 0)); }
      else { const wh = W.D.wheel.getWorldPosition(v3()), a = t > 51.3 ? -(Math.min(t, 52.8) - 51.3) * 5 : 0; const r = 0.2 * S; const q = W.D.hatch.getWorldQuaternion(new THREE.Quaternion());
        const p1 = v3(Math.cos(a) * r, Math.sin(a) * r, 0.06 * S).applyQuaternion(q).add(wh), p2 = v3(Math.cos(a + PI) * r, Math.sin(a + PI) * r, 0.06 * S).applyQuaternion(q).add(wh);
        arm(H, R_(H), p1, v3(-1, -1, 0)); arm(H, L_(H), p2, v3(1, -1, 0)); }
      face(H, t > 52.8 ? 'smug' : 'focused', t);
      const ap = DW(0.2, 0, -1.3); aPlace(Al, ap.x, 0, ap.z, 0.7, ah); aIdle(Al, t); Al.head.rotation.y = 0.3; gaze(Al, 0.01);
    } else {   // inside, at the hatch: gnawing wedge by wedge
      const inw = out.clone().negate(); const ap = hw.clone().divideScalar(S).addScaledVector(inw, 0.4); aPlace(Al, ap.x, 0, ap.z, Math.atan2(-inw.x, -inw.z), ah); aIdle(Al, t);
      aIK(Al, 0, hw.clone().add(v3(0, -0.1 * S, 0)).addScaledVector(inw, 0.12 * S).add(rgt(Al.root.rotation.y).multiplyScalar(-0.2 * S)), v3(-1, 0, 0)); aIK(Al, 1, hw.clone().add(v3(0, -0.1 * S, 0)).addScaledVector(inw, 0.12 * S).add(rgt(Al.root.rotation.y).multiplyScalar(0.2 * S)), v3(1, 0, 0));
      Al.root.position.y = 0.06 * S; chomp(Al, t, 1, 20);
      face(H, t > 54.2 ? 'shocked' : 'skeptic', t); H.torso.rotation.x = -0.1; arm(H, R_(H), bpm(H, 0.12, 1.12, 0.22), v3(-1, -1, 0)); arm(H, L_(H), bpm(H, -0.12, 1.1, 0.24), v3(1, -1, 0));
    }
    return;
  }
  if (t < T.out) {   // ---- Friday: the empty skin; the real one behind you
    const skp = DW(LP.skin[0], 0, LP.skin[1]); Sk.root.visible = true; aPlace(Sk, skp.x, 0.025, skp.z, 0.4, ah * 1.08); Sk.root.rotation.x = -PI / 2; Sk.root.position.y = 0.03 * S; Sk.root.scale.z = Sk.root.scale.x * 0.12; Sk.root.position.add(v3(0, 0, 0));
    for (const sd of [0, 1]) { Sk.sh[sd].rotation.set(0, 0, (sd ? 1 : -1) * 1.2); Sk.hip[sd].rotation.set(0, 0, (sd ? 1 : -1) * 0.35); } Sk.mouth.scale.set(1.4, 0.5, 0.35); Sk.eyes.forEach((e) => e.scale.set(1, 0.4, 1));
    const hp = DW(LP.heroF[0], 0, LP.heroF[1]);
    if (t < T.broke) { const k = ease(T.friday, 56.4, t); const hw0 = W.D.hatch.userData.pw.clone().divideScalar(S); const p = v3(hw0.x, 0, hw0.z).lerp(hp, k); place(H, p.x, 0, p.z, Math.atan2(skp.x - p.x, skp.z - p.z)); if (k > 0 && k < 1) walk(H, t, 8, 0.45); else idle(H, t); face(H, t > T.empty ? 'shocked' : 'surprised', t); H.neck.rotation.x = 0.4 * ease(56.3, 56.8, t); }
    else { place(H, hp.x, 0, hp.z, Math.atan2(skp.x - hp.x, skp.z - hp.z)); const c = ease(T.broke, T.broke + 0.4, t); crouch(H, 0.62 * c, 0.3 * c);
      const hh = t < T.shed + 0.5 ? 1 : 1 - ease(T.shed + 0.5, T.shed + 0.9, t);
      arm(H, R_(H), bpm(H, -0.11, 1.62 - 0.6 * c * 0 - 0.62 * c + 0.0, 0.05), v3(-1, 0.4, 0), c * hh); arm(H, L_(H), bpm(H, 0.11, 1.0 * 1.62 - 0.62 * c, 0.05), v3(1, 0.4, 0), c * hh);
      if (hh < 1) { arm(H, R_(H), bpm(H, -0.15, 0.62, 0.32), v3(-1, -1, 0), 1 - hh); arm(H, L_(H), bpm(H, 0.15, 0.6, 0.3), v3(1, -1, 0), 1 - hh); }
      face(H, t > T.behind + 0.6 ? 'scared' : t > T.shed ? 'skeptic' : 'scream', t); if (t > T.behind + 0.5) H.neck.rotation.y = 0.5 * ease(T.behind + 0.5, T.behind + 0.9, t); }
    if (t >= T.behind - 0.05) { const bp = DW(LP.big[0], 0, LP.big[1]); const r = ease(T.behind - 0.05, T.behind + 0.45, t); aPlace(Big, bp.x, 0, bp.z, PI + 0.1, 2.75); aIdle(Big, t, 1); aCrouch(Big, 0.18 * (1 - r)); Big.spine.rotation.x = 0.22; Big.head.rotation.x = 0.35; gaze(Big, 0.012); Big.mouth.scale.set(1.5, 0.3, 0.35); }
    return;
  }
  // ======== the big one ========
  if (t < T.neighbor) {   // walks right out of the bubble: stooped through the hatch hole, then up and away
    const hpos = W.D.hatch.userData.pw.clone().divideScalar(S); const out = v3(hpos.x - DOME.x, 0, hpos.z - DOME.z).normalize();
    const k = ease(T.out, 66.6, t), p0 = v3(DOME.x, 0, DOME.z).addScaledVector(out, 1.5), p1 = v3(DOME.x, 0, DOME.z).addScaledVector(out, 4.6);
    const p = p0.clone().lerp(p1, k); aPlace(Big, p.x, 0, p.z, Math.atan2(out.x, out.z), 2.75); aWalk(Big, t, 6, 0.4 * (k > 0 && k < 1 ? 1 : 0)); if (k >= 1) aIdle(Big, t, 1);
    const stoop = 1 - ease(65.75, 66.5, t); Big.spine.rotation.x = 1.0 * stoop; Big.neck.rotation.x = -0.5 * stoop; Big.hips.position.y -= 0.08 * stoop; aCrouch(Big, 0.1 * stoop); if (k > 0 && k < 1) aWalk(Big, t, 6, 0.35);
    Big.spine.rotation.x = 1.0 * stoop; Big.mouth.scale.set(1.6, 0.25, 0.35);
    const hp = DW(LP.heroF[0], 0, LP.heroF[1]); place(H, hp.x, 0, hp.z, Math.atan2(out.x, out.z)); idle(H, t); face(H, 'shocked', t);
    return;
  }
  if (t < T.suv) {   // the neighbour films over the left fence (on a step behind it)
    place(NB, FENCE.xl - 0.55, 0.8, 0.6, PI / 2 - 0.15); idle(NB, t);
    const ph = W.phone; arm(NB, R_(NB), bpm(NB, 0.12, 1.55, 0.42), v3(-1, -1, 0)); arm(NB, L_(NB), bpm(NB, 0.0, 1.5, 0.42), v3(1, -1, 0)); NB.neck.rotation.x = 0.05;
    ph.visible = true; ph.position.copy(handP(NB, R_(NB)).add(handP(NB, L_(NB))).multiplyScalar(0.5)).add(v3(0, 0.07 * S, 0)); ph.rotation.set(0, NB.root.rotation.y + PI, 0); ph.scale.setScalar(S);
    onHead(NB, W.curl, -0.09, -0.02, 1.0);
    aPlace(Big, 1.8, 0, 3.5, -2.2, 2.75); aIdle(Big, t, 1); Big.head.rotation.y = -0.3;
    return;
  }
  const agentsGlasses = () => { onHead(A1, W.sg1, -0.115, 0.115, 1.0); onHead(A2, W.sg2, -0.115, 0.115, 1.0); };
  if (t < T.hat) {   // the SUV pulls in; two men in suits walk to the gate
    const gx = FENCE.xr + 0.55;
    if (t > T.men - 0.6) { const k = ease(T.men - 0.6, 73.0, t); place(A1, lerp(17.2, gx, k), 0, lerp(1.0, 3.45, k), Math.atan2(gx - 17.2, 3.45 - 1.0)); place(A2, lerp(17.8, gx + 0.35, k), 0, lerp(2.2, 4.35, k), Math.atan2(gx - 17.8, 4.35 - 2.2));
      for (const c of [A1, A2]) { if (k > 0 && k < 1) walk(c, t + (c === A2 ? 0.3 : 0), 8, 0.5); else { idle(c, t); c.root.rotation.y = -PI / 2; } } agentsGlasses(); }
    aPlace(Big, 4.2, 0, 2.8, 0.8, 2.75); aIdle(Big, t, 1);
    place(H, 9.6, 0, 3.9, PI / 2); idle(H, t); face(H, 'nervous', t); H.neck.rotation.y = 0.4;
    return;
  }
  // the bounce house: he sits in the yard, a party hat; you sell it to the men at the open gate
  const alp = v3(6.0, 0, 2.6); aSitV(Big, alp.x, alp.z, 0.75, 2.75, t);
  const hat = W.hat;
  { Big.root.updateMatrixWorld(true); const hd = Big.head.localToWorld(v3(0, 0.37, -0.01)); hat.visible = t >= 74.85 && t < T.sky; const pop = ease(74.85, 75.05, t); hat.position.copy(hd); hat.quaternion.copy(Big.head.getWorldQuaternion(new THREE.Quaternion())); hat.scale.setScalar(Big.root.scale.x * (0.95 + 0.2 * pulse(74.85, 74.95, 75.0, 75.15, t)) * pop); }
  if (t < T.sky) {
    const gx = FENCE.xr + 0.55;
    // you, by the open gate, troll-faced
    place(H, 11.4, 0, 5.5, 2.2); idle(H, t);
    if (t < T.shoes) { const pr = pulse(75.7, 76.0, 76.6, 77.0, t); arm(H, L_(H), bpm(H, 0.55, 1.15, 0.3), v3(1, 0, 0), pr); face(H, t > 75.6 ? 'trolle' : 'smug', t); H.neck.rotation.y = -0.6 * pr; }
    else face(H, t > T.growl2 ? 'nervous' : 'trolle', t);
    // agent 1 (the jumper): at the gate, shoes off, runs in and bounces on the big one's lap; agent 2 stays at the gate
    const lap = v3(alp.x + 0.2, 0.0, alp.z + 0.3);
    place(A2, gx + 0.35, 0, 4.35, -PI / 2 - 0.2); idle(A2, t);
    if (t < T.jumpIn) { place(A1, gx - 0.7, 0, 3.6, -PI / 2 - 0.3); idle(A1, t); const b = pulse(77.4, 77.65, 78.2, 78.45, t); crouch(A1, 0.4 * b, 0.9 * b); if (b > 0.1) { arm(A1, R_(A1), bpm(A1, -0.1, 0.12, 0.35), v3(0, -1, 0), b); arm(A1, L_(A1), bpm(A1, 0.1, 0.12, 0.35), v3(0, -1, 0), b); }
      W.shoeA.visible = W.shoeB.visible = true; const sd = ease(77.6, 78.2, t); W.shoeA.position.copy(t < 77.6 ? M(gx - 0.82, 0, 3.55) : M(gx - 0.95, 0, 3.4)); W.shoeB.position.copy(M(gx - 0.95, 0, 3.75)); [W.shoeA, W.shoeB].forEach((s) => { s.scale.setScalar(S); s.rotation.set(0, -PI / 2 + 0.3, 0); }); W.shoeA.visible = sd > 0.02 || t < 77.6; W.shoeB.visible = sd > 0.5; }
    else { W.shoeA.visible = W.shoeB.visible = true; W.shoeA.position.copy(M(gx - 0.95, 0, 3.4)); W.shoeB.position.copy(M(gx - 0.95, 0, 3.75)); [W.shoeA, W.shoeB].forEach((s) => { s.scale.setScalar(S); s.rotation.set(0, -PI / 2 + 0.3, 0); });
      if (t < T.menOut) {
        const k = ease(T.jumpIn, 79.3, t); const from = v3(gx - 0.7, 0, 3.6); const lapTop = 0.62;
        const p = from.clone().lerp(lap, k); const hop = Math.sin(k * PI) * 0.8 + lapTop * easeIn(k);
        const bounce = t > 79.3 ? Math.abs(Math.sin((t - 79.3) * 5.2)) * 0.55 * (t > T.growl2 + 0.3 ? 0.3 : 1) : 0;
        place(A1, p.x, (t > 79.3 ? lapTop : hop) + bounce, p.z, Math.atan2(lap.x - from.x, lap.z - from.z)); if (k < 1) run(A1, t, 13, 0.8); else { idle(A1, t); const a = bounce > 0.15 ? 1 : 0.3; A1.arms[0].rotation.z = 1.2 * a * (A1.leftSide === 0 ? 1 : -1); A1.arms[1].rotation.z = -1.2 * a * (A1.leftSide === 0 ? 1 : -1); for (const sd of [0, 1]) { A1.legs[sd].rotation.x = -0.25 * (1 - bounce); A1.knee[sd].rotation.x = 0.5 * (1 - bounce); } }
      } else {   // the growl: they run for it
        const k = ease(T.menOut, 84.4, t); const p = lap.clone().lerp(v3(gx + 1.6, 0, 3.4), k); place(A1, p.x, 0.62 * (1 - ease(T.menOut, T.menOut + 0.35, t)), p.z, PI / 2 - 0.2); run(A1, t, 15, 0.95);
        const k2 = ease(T.menOut + 0.15, 84.4, t); place(A2, gx + 0.35 + 3.2 * k2, 0, 4.35 - 1.0 * k2, PI / 2); run(A2, t + 0.4, 15, 0.95); }
    }
    agentsGlasses();
    if (t > T.still) { gaze(Big, 0.018 * ease(80.2, 80.6, t)); growl(Big, t, pulse(T.growl2, T.growl2 + 0.1, 82.6, 82.9, t)); Big.head.rotation.x = 0.3 * ease(82.0, 82.5, t); Big.head.rotation.y = 0.2 * ease(82.0, 82.5, t); Big.mouth.scale.y = 0.18 + 0.5 * ease(82.3, 82.6, t); }
    if (t >= T.suvEat) {   // he stands at the right fence, lifts the SUV and bites
      Big.reset(); aPlace(Big, 11.6, 0, 1.4, PI / 2, 2.75); aIdle(Big, t, 1);
      const S2 = W.suv, k = ease(T.suvEat, 85.2, t);
      aIK(Big, 0, aBpm(Big, -0.13, 1.0, 0.22), v3(-1, -0.5, 0)); aIK(Big, 1, aBpm(Big, 0.13, 1.0, 0.22), v3(1, -0.5, 0)); Big.head.rotation.x = -0.15; chomp(Big, t, t > 85.0 ? 1 : 0, 10);
      const hp = Big.hand[0].getWorldPosition(v3()).add(Big.hand[1].getWorldPosition(v3())).multiplyScalar(0.5);
      S2.position.copy(W.suvPark.clone().lerp(hp.clone().add(v3(0, 0.15 * S, 0)), k)); S2.rotation.set(0, W.suvYaw + 0.0 * k, 0.6 * k);
      const bite = ease(85.15, 85.7, t); S2.scale.set(W.suvS, W.suvS, W.suvS * (1 - 0.55 * bite)); hat.visible = true;
    }
    return;
  }
  // ======== night: the sky, the light, the mothership ========
  if (t < T.build) {
    const hx = 2.6, hz = 3.4, up = ease(T.beam + 0.25, T.you, t), upH = ease(T.you, 95.3, t);
    if (t < T.beam + 0.3) { sitGround(H, hx, hz, 0.15, t); H.neck.rotation.x = -0.45 - 0.2 * ease(T.light, 89.6, t); face(H, t > T.moon ? 'surprised' : 'happy', t); aSitV(Big, hx + 1.6, hz + 0.35, 0.05, 2.75, t); Big.head.rotation.x = -0.3; Big.sh[1].rotation.z = 0.75; }
    else {
      // the beam lifts him, then you
      const bp = v3(hx + 1.6, 0, hz + 0.35); aPlace(Big, bp.x, 7 * easeIn(up) + 0.1 * Math.sin(t * 3) * up, bp.z, 0.05 + t * 0.6 * up, 2.75); aIdle(Big, t, 1);
      for (const sd of [0, 1]) { Big.sh[sd].rotation.set(-0.4, 0, (sd ? 1 : -1) * 0.9); Big.hip[sd].rotation.x = -0.15; Big.kn[sd].rotation.x = 0.25; Big.ft[sd].rotation.x = 0.6; }
      if (t < T.you) { sitGround(H, hx, hz, 0.15 + 0.3 * ease(T.beam, T.beam + 0.6, t), t); H.neck.rotation.x = -0.6; face(H, 'shocked', t); }
      else { place(H, hx, 0.05 + 5.5 * easeIn(upH), hz, 0.15 + 0.8 * upH); H.arms[0].rotation.z = 1.3 * (H.leftSide === 0 ? 1 : -1); H.arms[1].rotation.z = -1.3 * (H.leftSide === 0 ? 1 : -1); for (const sd of [0, 1]) { H.legs[sd].rotation.x = -0.3 + 0.3 * Math.sin(t * 9 + sd * PI); H.knee[sd].rotation.x = 0.6; } face(H, 'scream', t); }
    }
    return;
  }
  // ======== the alien's room: the tank ========
  const mini = W.Rm.mini; mini.updateMatrixWorld(true);
  const tinyAt = (x, z) => mini.localToWorld(v3(x, 0, z));
  const hk = TANK.k;
  { const hp = tinyAt(1.0, 4.0); const drop = 1 - ease(95.5, 96.5, t); H.root.visible = true; H.root.position.copy(hp).add(v3(0, 0.6 * S * drop, 0)); H.root.rotation.y = PI + 0.4; H.root.scale.setScalar(H.K * hk); H.root.updateMatrixWorld(true);
    if (drop > 0.01) { H.arms[0].rotation.z = 1.2 * (H.leftSide === 0 ? 1 : -1); H.arms[1].rotation.z = -1.2 * (H.leftSide === 0 ? 1 : -1); H.legs[0].rotation.x = 0.3 * Math.sin(t * 10); H.legs[1].rotation.x = -0.3 * Math.sin(t * 10); face(H, 'scared', t); }
    else { idle(H, t); H.neck.rotation.x = -0.4; face(H, t > T.bowl + 0.6 ? 'happy' : 'sad', t); } }
  // the big one beside the tank: places you (hand down into the tank), then stands proud, then drops the bowl in
  const ap = v3(ROOM.x + 2.15, 0, ROOM.z + 0.35); aPlace(Big, ap.x, 0, ap.z, -PI / 2 + 0.25, 2.75); aIdle(Big, t, 1);
  if (t < 96.8) { const hp = H.root.position.clone().add(v3(0, (0.16 * S * hk / hk) * 0.0 + 0.18 * S, 0)); aIK(Big, 0, hp, v3(0, 1, 0.3), 1 - ease(96.4, 96.8, t)); Big.spine.rotation.x = 0.35 * (1 - ease(96.4, 96.8, t)); Big.head.rotation.x = 0.4; }
  else if (t < T.bowl - 0.3) { Big.head.rotation.x = 0.25; Big.mouth.scale.set(1.8, 0.35, 0.35); gaze(Big, -0.01); }
  else { const k = ease(T.bowl - 0.3, 100.5, t), bw = W.bigBowl; bw.visible = true; const tgt = tinyAt(-2.5, 4.4).add(v3(0, 0.0, 0)); const held = aBpm(Big, 0, 0.75, 0.3);
    const bp = held.clone().lerp(tgt, k); aIK(Big, 0, bp.clone().add(v3(0, 0.05 * S, 0)), v3(0, 1, 0.3), 1 - ease(100.6, 101.2, t)); Big.spine.rotation.x = 0.3 * k * (1 - ease(100.6, 101.2, t)); Big.head.rotation.x = 0.35;
    bw.position.copy(bp); bw.scale.setScalar(S * 1.0); bw.rotation.set(0, 0, 0); }
}

// ---------------- sets per beat ----------------
const PZ_STACKS = [];   // the 40 boxes on the porch, [x, z, level]
for (let i = 0; i < 40; i++) { const s = i % 5, lv = Math.floor(i / 5); PZ_STACKS.push([DOOR_X - 1.9 + s * 0.48 + (s > 2 ? 0.9 : 0), PORCH.z0 + 0.6 + (s % 2) * 0.12, lv]); }
function sets(t) {
  const D = W.D, Y = W.Y;
  // the saucer: streaks in on fire, smashes through the back fence, settles tilted in its crater
  { const sc = W.ship, k = clamp(t / T.hit); const p0 = v3(-30, 34, -62), p1 = v3(SHIP.x, 0.55, SHIP.z);
    const p = t < T.hit ? p0.clone().lerp(p1, easeIn(k) * 0.35 + k * 0.65) : p1; sc.position.copy(M(p.x, p.y, p.z)); sc.rotation.set(t < T.hit ? 0.3 : 0.32, t * (t < T.hit ? 6 : 0), t < T.hit ? -0.4 : 0.18); sc.visible = t < T.build; sc.spin(t); }
  W.crater.visible = t >= T.hit && t < T.build;
  for (const [i, b] of Y.crash.entries()) {   // the boards burst away from the impact and land flat
    const dt = Math.max(0, t - T.hit - hash(i) * 0.03), p0 = b.userData.p0; if (dt <= 0) { b.position.copy(p0); b.rotation.set(0, PI / 2, 0); continue; }
    const vx = (p0.x - SHIP.x) * 1.6 + (hash(i * 3) - 0.5) * 2.5, vz = 0.6 + 1.6 * hash(i * 5), vy = 2 + 3 * hash(i * 7), land = (vy + Math.sqrt(vy * vy + 2 * 9.8 * 1.0)) / 9.8, tt = Math.min(dt, land);
    b.position.set(p0.x + vx * tt, dt > land ? 0.03 : p0.y + vy * tt - 4.9 * tt * tt, p0.z + vz * tt); b.rotation.set(dt > land ? PI / 2 : 6 * tt * (hash(i) - 0.5), PI / 2 + (hash(i * 2) - 0.5) * 2 * Math.min(1, dt * 2), dt > land ? 0 : -5 * tt * hash(i * 9));
  }
  // the hose and the dome
  W.hose.show(t < T.hose ? 0 : t < T.build ? (t < 9.4 ? ease(8.2, 9.4, t) : 1) : 0);
  const domeOn = t >= T.dome && t < T.neighbor; D.g.visible = domeOn || (t >= T.neighbor && t < T.sky);
  { const k = clamp((t - T.dome) / 0.6); const el = k < 1 ? 1 - Math.pow(1 - k, 3) + 0.12 * Math.sin(k * PI * 2.5) * (1 - k) : 1; D.g.scale.set(1, Math.max(0.02, el), 1); }
  D.patch.visible = t < T.hatch; D.flap.rotation.y = t < T.hatch ? -1.25 * ease(44.3, 44.85, t) : 0; D.tabAt(ease(43.85, 44.45, t) * (t < T.hatch ? 1 : 0));
  D.teeth.forEach((m) => { m.visible = t < T.hatch; }); D.tab.visible = t < T.hatch;
  D.hatch.position.copy(D.hatch.userData.p0); D.hatch.visible = t >= 50.3 && t < T.friday + 0.0; D.wheel.rotation.z = t > 51.3 ? -Math.min(52.8, t) * 5 + 51.3 * 5 : 0;
  D.wedges.forEach((w, i) => { w.visible = !(t > 53.85 + i * 0.12); }); if (t >= T.eatHatch + 0.9) D.hatch.visible = false;
  // the props in the dome
  W.mattress.visible = t >= T.jump && t < T.out; W.pond.visible = t >= T.pond && t < T.out; W.dirt.visible = t >= T.dig && t < T.pond; if (W.dirt.visible) W.dirt.scale.setScalar(S * (0.3 + 0.7 * ease(T.dig, T.pond, t)));
  W.catCan.visible = W.catBowl.visible = t >= T.cat && t < T.out && !(t >= T.night && t < T.morning) && t < T.take; W.catCan.visible = W.catCan.visible || (t >= T.take && t < T.out); W.catBowl.visible = W.catCan.visible;
  // the porch's pizzas: they pile up (×17 then ×40)
  { const n = t < T.morning ? 0 : t >= T.out ? 0 : Math.min(40, Math.floor(clamp((t - 36.15) / 1.25) * 40)); W.pz.forEach((b, i) => { b.visible = i < n || (t >= T.take && t < T.night2); }); }
  // the night windows and lamps
  K.GLASS_SPEC.value = nightAt(t) ? 0.0 : 0.2;
  const nt = nightAt(t); Y.house.userData.winMat.emissiveIntensity = nt ? 1.4 : 0; Y.house.userData.lampMat.emissiveIntensity = nt ? 3 : 0.3;
  Y.house.userData.door.rotation.y = t >= T.morning && t < T.take ? -1.3 * ease(36.0, 36.5, t) : t >= 45.6 && t < T.kitchen ? -1.2 * ease(45.6, 46.0, t) : 0;
  // the kitchen
  const Kt = W.Kt; Kt.g.visible = t >= T.kitchen && t < T.hatch;
  if (Kt.g.visible) { Kt.door.rotation.y = -1.9 * ease(46.2, 46.5, t); Kt.inLight.intensity = 6 * ease(46.2, 46.5, t);
    Kt.food.forEach((f, i) => { f.visible = t < 46.6 + i * 0.13; });
    // the fridge: slabs eaten from the bottom (48.4 on), the rest sinks to the floor
    const n = FR.n, sh = FR.h / n, eaten = clamp((t - 48.45) / 1.0) * n;
    Kt.slabs.forEach((s, i) => { s.visible = i >= Math.floor(eaten); s.position.y = -Math.min(eaten, i) * sh; }); Kt.doorSlabs.forEach((s, i) => { s.visible = i >= Math.floor(eaten); s.position.y = -Math.min(eaten, i) * sh; });
    if (t > 48.45) Kt.door.rotation.y = -1.9; }
  // the street: the SUV pulls in (70.1-71.4) and parks; eaten later
  { const S2 = W.suv; S2.visible = t >= T.suv && t < T.sky; if (t < T.suvEat) { const k = ease(T.suv, 71.5, t); const z = lerp(-36, 1.2, Math.min(1, k * 1.15)); const turn = ease(71.0, 71.5, t);
      S2.position.copy(M(lerp(24.2, 18.2, turn), 0, z)); S2.rotation.set(0, W.suvYaw0 + (W.suvYaw - W.suvYaw0) * turn, 0); S2.scale.setScalar(W.suvS); } }
  Y.gate.rotation.y = t > 71.5 && t < T.sky ? 1.5 * ease(71.5, 72.2, t) : 0;
  // the bounce house dressing
  W.sign.visible = W.bal.visible = t >= 75.8 && t < T.sky; if (W.sign.visible) { const pop = ease(75.8, 76.05, t); W.sign.scale.setScalar(S * pop); W.bal.scale.setScalar(S * pop); W.bal.userData.b.forEach((b, i) => { b.position.x += 0; b.rotation.z = 0.05 * Math.sin(t * 1.5 + i); }); }
  // the light, the mothership and its beam
  { const L = W.glow; L.visible = t >= T.light && t < T.beam + 1; const k = ease(T.light, 90.3, t); L.scale.setScalar(S * (1.5 + 6 * k)); L.material.opacity = 0.9 * k;
    const ms = W.mother; ms.visible = t >= T.moon && t < T.build; const d = ease(T.moon, 91.6, t); ms.position.copy(M(4.2, lerp(42, 17, d), lerp(26, 6, d))); ms.rotation.set(0.0, t * 0.15, 0); ms.spin(t);
    const bm = ms.userData.beam; bm.visible = t >= T.beam; bm.scale.y = 17 * ease(T.beam, T.beam + 0.25, t) / (ms.userData.R * 0.0 + 1); W.beamL.intensity = bm.visible ? 30 : 0; }
  // the room
  W.Rm.g.visible = t >= T.build;
  // labels
  W.lBubble.visible = t >= T.bubble + 0.15 && t < T.jump; if (W.lBubble.visible) { const k = ease(T.bubble + 0.15, T.bubble + 0.35, t); W.lBubble.scale.set(4.4 * S * k, 2.2 * S * k, 1); W.lBubble.position.copy(M(DOME.x, DOME.r + 0.9, DOME.z)); }
  W.lSix.visible = t >= T.six + 0.8 && t < T.dig; if (W.lSix.visible) { const k = ease(T.six + 0.8, T.six + 1.0, t); W.lSix.scale.set(1.6 * S * k, 0.8 * S * k, 1); W.lSix.position.copy(M(DOME.x + 0.9, 0.85, DOME.z - 1.6)); }
  W.lPz.visible = t >= 36.6 && t < T.take; if (W.lPz.visible) { W.lPz.setText(t < 37.25 ? '×17' : '×40'); const k = ease(36.6, 36.75, t) * (t < 37.25 ? 1 : 0.85 + 0.15 * ease(37.25, 37.4, t)); W.lPz.scale.set(2.2 * S * k, 1.1 * S * k, 1); W.lPz.position.copy(M(DOOR_X - 0.6, 2.6, PORCH.z0 + 0.6)); }
}

// ---------------- effects (pure in t) ----------------
function effects(t) {
  const puffs = [];
  // the falling saucer's fire trail, then the crash's dust and the wreck's smoke and flames
  if (t < T.hit) { const k = clamp(t / T.hit); for (let j = 0; j < 46; j++) { const tt = t - j * 0.022; if (tt < 0) break; const kk = clamp(tt / T.hit); const p0 = v3(-30, 34, -62), p1 = v3(SHIP.x, 0.55, SHIP.z); const p = p0.clone().lerp(p1, easeIn(kk) * 0.35 + kk * 0.65); const age = j * 0.022;
    puffs.push({ p: M(p.x, p.y + 0.3, p.z), r: 0.6 + 2.2 * age * 3, a: 0.9 * (1 - j / 46), c: j < 8 ? '#ffd860' : j < 18 ? '#ff8a2a' : '#5a4a44' }); } void k; }
  if (t >= T.hit && t < 10.5) { const age = t - T.hit;
    for (let i = 0; i < 26; i++) { const a = hash(i) * 2 * PI, v = 2 + 5 * hash(i * 3), tt = Math.min(age, 1.6); const dd = (1 - Math.exp(-tt * 2.5)) * v; puffs.push({ p: M(SHIP.x + Math.cos(a) * dd * 0.6, 0.3 + dd * 0.35 * hash(i * 5), SHIP.z + Math.sin(a) * dd * 0.5 + dd * 0.4), r: 0.6 + 1.2 * tt, a: 0.75 * (1 - clamp(age / 2.2)), c: '#b8a488' }); }
    for (let i = 0; i < 14; i++) { const ph = ((t * 0.45 + hash(i)) % 1); puffs.push({ p: M(SHIP.x + 0.3 + (hash(i * 3) - 0.5) * 0.6 + ph * 0.8, 0.8 + ph * 5, SHIP.z + (hash(i * 7) - 0.5) * 0.6), r: 0.4 + 1.6 * ph, a: 0.5 * (1 - ph) * (1 - clamp((t - 9) / 1.5)), c: '#4a4440' }); }
    for (let i = 0; i < 8; i++) { const ph = ((t * 2.2 + hash(i * 5)) % 1); puffs.push({ p: M(SHIP.x + 0.6 + (hash(i) - 0.5) * 0.8, 0.5 + ph * 0.8, SHIP.z + 0.4 + (hash(i * 2) - 0.5) * 0.5), r: 0.25 * (1 - ph) + 0.05, a: 0.95 * (1 - ph) * (1 - clamp((t - 8) / 2)), c: ph < 0.4 ? '#ffd860' : '#ff7a2a' }); } }
  // the splat: a little slime-dust ring
  if (t > T.splat && t < T.splat + 0.8) { const age = t - T.splat, c = DW(LP.jump[0], 0, LP.jump[1]); for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI; const d = 0.3 + 1.4 * (1 - Math.exp(-age * 5)); puffs.push({ p: M(c.x + Math.cos(a) * d, 0.08 + 0.15 * age, c.z + Math.sin(a) * d), r: 0.12 + 0.3 * age, a: 0.5 * (1 - age / 0.8), c: '#d8d0b0' }); } }
  // the dig: dirt flicks
  if (t > T.dig && t < T.pond) { const c = DW(LP.pond[0], 0, LP.pond[1]); for (let i = 0; i < 10; i++) { const ph = ((t * 2.4 + hash(i)) % 1); puffs.push({ p: M(c.x + (hash(i * 3) - 0.5) * 0.6, 0.1 + 1.2 * ph - 1.6 * ph * ph, c.z + 0.4 * ph), r: 0.06, a: 0.95 * (1 - ph), c: '#6a4428' }); } }
  // eating crumbs (the box, the fridge, the hatch, the SUV): a spray from his mouth
  const crumbs = (mouth, col, n = 10, spread = 0.3) => { for (let i = 0; i < n; i++) { const ph = ((t * 3.1 + hash(i)) % 1); puffs.push({ p: mouth.clone().add(M((hash(i * 3) - 0.5) * spread, -0.6 * ph * ph + 0.15 * ph, 0.25 * ph * (hash(i * 5) + 0.3))), r: 0.025 + 0.02 * hash(i), a: 0.95 * (1 - ph), c: col }); } };
  const mouthOf = (A) => A.mouth.getWorldPosition(v3());
  if (t > T.box + 0.2 && t < 31.0) crumbs(mouthOf(W.al), '#c89a5a');
  if (t > 46.5 && t < 49.6 && W.al.root.visible) crumbs(mouthOf(W.al), t < T.fridge ? '#ffd23a' : '#f2f4f6', 12);
  if (t > 53.8 && t < 54.6) crumbs(mouthOf(W.al), '#aab4be', 12, 0.2);
  if (t > 85.1 && t < 86.0) crumbs(mouthOf(W.big), '#1a1c22', 16, 0.6);
  // sparks from the monitor's conversion
  if (t > 32.7 && t < 33.7) { const mp = W.mon.getWorldPosition(v3()); for (let i = 0; i < 14; i++) { const ph = ((t * 4 + hash(i)) % 1); puffs.push({ p: mp.clone().add(M((hash(i * 3) - 0.5) * 0.5 * ph, 0.2 + 0.4 * ph - 0.6 * ph * ph, (hash(i * 5) - 0.5) * 0.5 * ph)), r: 0.03, a: 1 - ph, c: '#ffe080' }); } }
  // "calling home": rings rising off the phone
  if (t > T.call && t < T.morning) for (let i = 0; i < 5; i++) { const ph = ((t * 0.8 + i * 0.2) % 1); const mp = W.mon.getWorldPosition(v3()); puffs.push({ p: mp.clone().add(M(0, 0.6 + 3 * ph, 0)), r: 0.2 + 1.2 * ph, a: 0.35 * (1 - ph), c: '#7affb8' }); }
  // the big one's breath? no: fireflies on the warm nights, pollen motes in the day (ambient)
  W.puffs.forEach((sp, i) => { const p = puffs[i]; if (!p) { sp.visible = false; return; } sp.visible = true; sp.position.copy(p.p); sp.scale.setScalar(p.r * S); sp.material.opacity = p.a; sp.material.color.set(p.c); });
  { const tm = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = v3(), d = W.motes, nt = nightAt(t), out = t < T.build && !(t >= T.kitchen && t < T.hatch);
    d.material.color.set(nt ? '#ffc860' : '#fff2c8'); d.material.opacity = nt ? 0.95 : 0.4;
    for (let i = 0; i < d.count; i++) { if (!out) { tm.makeScale(0, 0, 0); d.setMatrixAt(i, tm); continue; } const x = -12 + 24 * hash(i * 1.3) + 0.5 * Math.sin(t * 0.4 + i), y = 0.3 + 3.2 * hash(i * 2.1) + 0.3 * Math.sin(t * 0.7 + i * 2), z = -6 + 16 * hash(i * 3.7) + 0.5 * Math.cos(t * 0.35 + i);
      const s = (nt ? 0.022 : 0.012) * (nt ? 0.6 + 0.4 * Math.max(0, Math.sin(t * 3 + i)) : 1); tm.compose(M(x, y, z), q, s3.set(s, s, s).multiplyScalar(S)); d.setMatrixAt(i, tm); }
    d.instanceMatrix.needsUpdate = true; }
}

// ---------------- the shots (metres, world) ----------------
const L3 = (a, b, k) => a.map((x, i) => lerp(x, b[i], k));
const toM = (p) => [p.x / S, p.y / S, p.z / S];
const DZ = DOME.z;
const RX = ROOM.x, RZ = ROOM.z, KX = KIT.x, KZ = KIT.z;
const SHOTS = [
  ['crash', 0, T.hit, (u) => ({ pos: L3([3.4, 1.55, 9.6], [3.0, 1.6, 8.8], u), look: L3([-2.0, 4.0, -8], [-4.4, 1.6, -6], easeIn(u)), fov: 58 })],
  ['impact', T.hit, T.home, (u) => ({ pos: L3([-2.4, 2.1, 1.6], [-2.6, 2.0, 1.0], u), look: [-6.0, 0.7, -4.6], fov: 54 })],
  ['home', T.home, T.wheeze, (u) => ({ pos: L3([-1.2, 1.45, 1.2], [-0.6, 1.4, 1.6], u), look: L3([-4.6, 0.6, -3.8], [-2.2, 0.55, -2.6], ease(3.1, 3.64, T.home + u * (T.wheeze - T.home))), fov: 54 })],
  ['wheeze', T.wheeze, T.cant, (u) => ({ pos: L3([-2.9, 1.0, -0.9], [-2.75, 0.98, -1.05], u), look: [-1.3, 0.5, -2.45], fov: 48 })],
  ['cant', T.cant, T.hose, (u) => ({ pos: L3([-4.6, 1.3, -0.9], [-4.3, 1.25, -1.0], u), look: [-0.98, 0.55, -1.68], fov: 60 })],
  ['hose', T.hose, T.dome, (u) => ({ pos: L3([0.4, 2.1, 2.6], [-0.2, 2.0, 2.0], u), look: L3([-4.6, 0.6, -3.9], [-2.8, 0.6, -3.2], u), fov: 56 })],
  ['domeUp', T.dome, T.gloves, (u) => ({ pos: L3([2.2, 2.6, 6.8], [1.8, 2.5, 6.2], u), look: [-0.5, 1.2, DZ], fov: 56 })],
  ['gloves', T.gloves, T.bubble, (u) => ({ pos: L3([-2.5, 1.45, 1.9], [-2.3, 1.42, 1.7], u), look: dw(0.0, 0.95, 1.75), fov: 54 })],
  ['bubble', T.bubble, T.jump, (u) => ({ pos: L3([0.3, 3.0, 9.8], [0.3, 3.1, 10.4], u), look: [0, 1.6, DZ], fov: 54 })],
  ['jump', T.jump, T.splat, (u) => ({ pos: L3(dw(1.55, 0.95, 0.75), dw(1.4, 0.9, 0.6), u), look: dw(0.35, 0.6, -0.55), fov: 50 })],
  ['splat', T.splat, T.six, (u) => ({ pos: L3(dw(1.2, 1.7, 0.7), dw(1.1, 1.6, 0.55), u), look: dw(0.35, 0.05, -0.55), fov: 50 })],
  ['six', T.six, T.dig, (u) => ({ pos: L3([-2.6, 1.6, 2.6], [-2.4, 1.6, 2.3], u), look: dw(0.5, 0.6, -0.3), fov: 54 })],
  ['dig', T.dig, T.pond, (u) => ({ pos: L3([-1.95, 1.25, -4.35], [-1.85, 1.2, -4.25], u), look: [-0.8, 0.6, -2.5], fov: 60 })],
  ['pond', T.pond, T.growl, (u) => ({ pos: L3(dw(0.1, 1.25, 1.15), dw(0.0, 1.2, 1.0), u), look: dw(-1.1, 0.12, -0.7), fov: 46 })],
  ['growl', T.growl, T.cat, (u) => ({ pos: L3(dw(1.15, 0.95, 2.3), dw(1.05, 0.92, 2.15), u), look: dw(0.15, 0.55, 0.85), fov: 46 })],
  ['cat', T.cat, T.pizza, (u) => ({ pos: L3(dw(1.6, 0.95, 2.0), dw(1.5, 0.92, 1.9), u), look: dw(0.1, 0.5, 1.1), fov: 54 })],
  ['pizza', T.pizza, T.eat, (u) => ({ pos: L3(dw(-1.5, 1.0, 1.9), dw(-1.4, 0.98, 1.8), u), look: dw(0.15, 0.7, 1.0), fov: 54 })],
  ['eat', T.eat, T.night, (u) => ({ pos: L3(dw(1.0, 0.92, 2.05), dw(0.9, 0.9, 1.95), u), look: dw(0.3, 0.68, 0.85), fov: 46 })],
  ['monitor', T.night, T.call, (u) => ({ pos: L3(dw(0.85, 0.75, 0.75), dw(0.75, 0.72, 0.6), u), look: dw(0.1, 0.32, -0.2), fov: 46 })],
  ['call', T.call, T.morning, (u) => ({ pos: L3([3.0, 2.0, 5.4], [3.2, 2.4, 6.0], u), look: [0.1, 1.5, DZ], fov: 52 })],
  ['porch', T.morning, T.take, (u) => ({ pos: L3([4.4, 1.5, 5.2], [4.6, 1.5, 5.8], u), look: [DOOR_X - 0.2, 1.2, HOUSE_Z - 0.6], fov: 54 })],
  ['take', T.take, T.night2, (u) => ({ pos: L3(dw(-1.6, 1.1, 1.9), dw(-1.5, 1.08, 1.8), u), look: dw(0.05, 0.9, 1.3), fov: 56 })],
  ['bowl', T.night2, T.unzip, (u) => ({ pos: L3(dw(1.35, 1.05, 2.1), dw(1.25, 1.02, 2.0), u), look: dw(0.3, 0.75, 0.5), fov: 54 })],
  ['unzip', T.unzip, T.sneak, () => { const z = W.D.zipTop, o = v3(z.x, 0, z.z).normalize(); const c = DW(z.x, 0, z.z); return { pos: [c.x + o.x * 2.2 + 0.4, 1.25, c.z + o.z * 2.2], look: [c.x - o.x * 0.4, 0.75, c.z - o.z * 0.4], fov: 50 }; }],
  ['sneak', T.sneak, T.kitchen, (u) => ({ pos: L3([-1.4, 1.7, -0.2], [-1.0, 1.6, 0.6], u), look: L3([2.6, 0.5, 2.0], [5.2, 0.6, 8.6], u), fov: 56 })],
  ['kitchen', T.kitchen, T.fridge, (u) => ({ pos: L3([KX + 0.4, 1.05, KZ + 0.9], [KX + 0.3, 1.0, KZ + 0.75], u), look: [KX - 1.3, 0.75, KZ - 1.9], fov: 52 })],
  ['fridge', T.fridge, T.hatch, (u) => ({ pos: L3([KX + 0.9, 1.3, KZ + 2.2], [KX + 0.8, 1.25, KZ + 2.0], u), look: [KX - 1.25, 0.8, KZ - 2.0], fov: 54 })],
  ['hatch', T.hatch, T.eatHatch, (u) => { const h = toM(W.D.hatch.userData.pw); return { pos: L3([h[0] + 2.1, 1.45, h[2] - 2.6], [h[0] + 2.0, 1.42, h[2] - 2.45], u), look: [h[0] + 0.3, 0.95, h[2] + 0.1], fov: 60 }; }],
  ['eatHatch', T.eatHatch, T.friday, (u) => { const h = toM(W.D.hatch.userData.pw); return { pos: L3([h[0] + 0.85, 1.0, h[2] - 1.95], [h[0] + 0.8, 0.98, h[2] - 1.88], u), look: [h[0] - 0.1, 0.7, h[2] - 0.15], fov: 54 }; }],
  ['friday', T.friday, T.flat, (u) => ({ pos: L3([-1.6, 1.6, 2.2], [-1.4, 1.55, 1.9], u), look: dw(0.2, 0.45, -0.2), fov: 54 })],
  ['flat', T.flat, T.empty, (u) => ({ pos: L3(dw(1.35, 1.55, -0.15), dw(1.25, 1.45, -0.25), u), look: dw(0.25, 0.0, -1.0), fov: 52 })],
  ['empty', T.empty, T.broke, (u) => ({ pos: L3(dw(0.65, 0.7, -0.2), dw(0.6, 0.62, -0.3), u), look: dw(0.25, 0.04, -1.0), fov: 46 })],
  ['broke', T.broke, T.behind, (u) => ({ pos: L3(dw(0.5, 0.95, -2.35), dw(0.45, 0.95, -2.2), u), look: dw(0.0, 0.6, 0.4), fov: 52 })],
  ['behind', T.behind, T.out, (u) => ({ pos: L3(dw(0.55, 1.0, -2.45), dw(0.55, 1.05, -2.55), u), look: L3(dw(-0.05, 0.9, 0.6), dw(-0.1, 1.7, 1.0), ease(T.behind, T.behind + 0.6, T.behind + u * 2)), fov: 62 })],
  ['out', T.out, T.neighbor, (u) => ({ pos: L3([4.6, 2.0, 6.4], [5.0, 2.2, 7.2], u), look: L3([1.4, 1.6, -0.4], [2.8, 2.2, 1.2], u), fov: 58 })],
  ['neighbor', T.neighbor, T.suv, (u) => ({ pos: L3([-10.6, 2.0, -1.1], [-10.9, 2.0, -1.3], u), look: [FENCE.xl - 0.5, 2.25, 0.6], fov: 50 })],
  ['suvIn', T.suv, T.men, (u) => ({ pos: L3([18.0, 1.1, 9.5], [18.1, 1.15, 9.3], u), look: L3([23.8, 1.0, -22], [18.5, 1.0, 1.2], ease(T.suv, 71.6, T.suv + u * (T.men - T.suv))), fov: 54 })],
  ['men', T.men, T.hat, (u) => ({ pos: L3([9.5, 1.6, 6.0], [9.8, 1.6, 5.8], u), look: [13.8, 1.45, 3.8], fov: 52 })],
  ['hat', T.hat, T.shoes, (u) => ({ pos: L3([7.8, 2.2, 11.5], [7.6, 2.1, 11.0], u), look: [6.4, 1.4, 3.4], fov: 62 })],
  ['shoes', T.shoes, T.still, (u) => ({ pos: L3([10.8, 1.3, 1.6], [10.6, 1.35, 1.7], u), look: L3([12.8, 0.6, 3.6], [7.4, 1.1, 3.0], ease(78.4, 79.3, T.shoes + u * (T.still - T.shoes))), fov: 58 })],
  ['still', T.still, T.menOut, (u) => ({ pos: L3([6.9, 2.4, 7.4], [6.8, 2.35, 7.0], u), look: [6.2, 1.9, 2.8], fov: 54 })],
  ['menOut', T.menOut, T.suvEat, (u) => ({ pos: L3([10.0, 1.6, -2.5], [10.2, 1.6, -2.6], u), look: L3([7.2, 0.9, 3.0], [13.5, 0.9, 3.4], u), fov: 60 })],
  ['suvEat', T.suvEat, T.sky, (u) => ({ pos: L3([14.6, 3.0, 7.4], [14.4, 3.0, 7.2], u), look: [12.4, 2.3, 1.4], fov: 58 })],
  ['sky', T.sky, T.light, (u) => ({ pos: L3([3.6, 1.3, -1.2], [3.6, 1.35, -1.0], u), look: [4.0, 4.5, 14], fov: 58 })],
  ['light', T.light, T.moon, (u) => ({ pos: L3([3.4, 1.2, -1.0], [3.4, 1.2, -0.7], u), look: [4.2, 7.0, 15], fov: 54 })],
  ['moon', T.moon, T.beam, (u) => ({ pos: L3([3.2, 1.0, -1.4], [3.2, 0.9, -1.6], u), look: [4.2, 12, 9], fov: 64 })],
  ['beam', T.beam, T.you, (u) => ({ pos: L3([-3.5, 2.0, -2.2], [-3.9, 2.2, -2.6], u), look: L3([4.0, 2.6, 3.8], [4.0, 5.4, 3.8], u), fov: 60 })],
  ['you', T.you, T.build, (u) => ({ pos: L3([-0.6, 1.4, -0.6], [-0.8, 1.3, -0.9], u), look: L3([2.6, 1.5, 3.4], [2.6, 5.2, 3.4], u), fov: 58 })],
  ['build', T.build, T.tank, (u) => ({ pos: L3([RX + 1.3, 2.6, RZ + 2.8], [RX + 1.1, 2.5, RZ + 2.5], u), look: [RX + 0.2, 1.3, RZ], fov: 52 })],
  ['tank', T.tank, T.bowl, (u) => ({ pos: L3([RX + 0.35, 1.75, RZ + 1.5], [RX + 0.5, 2.3, RZ + 6.8], easeInOut(u)), look: L3([RX + 0.1, 1.2, RZ], [RX + 0.6, 1.85, RZ], easeInOut(u)), fov: 50 })],
  ['bowlIn', T.bowl, 999, (u) => ({ pos: L3([RX + 0.4, 2.3, RZ + 4.6], [RX + 0.35, 2.2, RZ + 4.2], u), look: [RX + 0.3, 1.45, RZ], fov: 50 })],
];
const SPAN = { crash: 60, impact: 30, hat: 30, out: 30, suvIn: 50, men: 30, sky: 40, light: 60, moon: 80, beam: 60, you: 40, bubble: 30, domeUp: 30, call: 30, sneak: 40, porch: 30 };

function renderAt(t) {
  const sh0 = SHOTS.find((s) => t >= s[1] && t < s[2]) || SHOTS[SHOTS.length - 1], u = clamp((t - sh0[1]) / (Math.min(sh0[2], ctx.dur) - sh0[1]));
  const nt = nightAt(t), indoor = (t >= T.kitchen && t < T.hatch) || t >= T.build;
  applyEnv(ctx, indoor ? INSIDE : nt ? NIGHTE : BASE);
  sets(t); cast(t);
  W.nightLights.forEach((l) => { l.visible = nt; }); W.kitLights.forEach((l) => { l.visible = t >= T.kitchen && t < T.hatch; }); W.roomLights.forEach((l) => { l.visible = t >= T.build; });
  W.scene.updateMatrixWorld(true);
  const c = sh0[3](u, t); let pos = c.pos.slice(), look = c.look.slice(), fov = c.fov;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); pos = o.slice(0, 3); look = o.slice(3, 6); fov = o[6] || 50; } }
  const sh = { name: sh0[0], pos: M(...pos), look: M(...look), fov };
  effects(t);
  // the rim light follows the shot: behind and above the subject, opposite the camera (warm)
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dd = 6 * S; W.rimP.position.copy(sh.look).addScaledVector(fw, dd).addScaledVector(rt, -dd * 0.6).add(v3(0, dd * 0.8, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld(); W.rimP.intensity = nt ? 0.9 : 0.7; W.rimP.color.set(nt ? '#ffc890' : '#ffd6a8'); }
  // action FX: one clean impact frame each on the crash and the splat; focus lines on the reveals
  let afx = {};
  if ((t >= T.hit && t < T.hit + 1 / 60) || (t >= T.splat && t < T.splat + 1 / 60)) afx = { impact: 1, focus: 1, cx: 0.5, cy: 0.55 };
  else if (t > T.hit && t < T.hit + 0.35) afx = { focus: 0.7 * (1 - smooth(T.hit + 0.15, T.hit + 0.35, t)), cx: 0.5, cy: 0.55 };
  else if (t > T.behind + 0.05 && t < T.behind + 0.6) afx = { focus: 0.55 * (1 - smooth(T.behind + 0.4, T.behind + 0.6, t)), cx: 0.5, cy: 0.35 };
  else if (t > T.suv && t < 71.2) afx = { streak: 0.3, angle: 0.0 };
  else if (t > T.menOut + 0.1 && t < 84.4) afx = { streak: 0.3, angle: 0.05 };
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shadowSpan: SPAN[sh.name] ?? 18, shake: (t > T.hit && t < T.hit + 0.45 ? 1.3 : 0) + (t > T.splat && t < T.splat + 0.2 ? 0.6 : 0) + (t > 85.1 && t < 85.5 ? 0.5 : 0) });
  return sh.name;
}

export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [...new Set(CAST.map((c) => c.av))] });
  const { scene, camera } = ctx; W.scene = scene; camera.near = 0.05; camera.far = 12000; camera.updateProjectionMatrix();
  // captions: white lowercase words, low-middle, a dark outline (the Short's style)
  Object.assign(ctx.cap.style, { top: '1270px', fontSize: '76px', webkitTextStroke: '14px #1a1a1a', letterSpacing: '0px', textTransform: 'none' });
  await loadAlti(['neutral', 'skeptic', 'angry', 'trolle', 'surprised', 'focused', 'smirk', 'shocked', 'smug', 'scared', 'nervous', 'happy', 'sad', 'terrified', 'scream']);
  const PFS = ['oak-tree-50ee7c', 'broadleaf-oak-997c22', 'front-yard-fir-tree-0a278d', 'grass-tuft-62e90c', 'berry-bush-ee4812', 'lamp-post-c9e409', 'small-detached-house-36b4fa', 'two-storey-family-house-c63c4a',
    'single-storey-ranch-house-3880ea', 'split-level-house-40fe1a', 'driveway-basketball-hoop-40deb7', 'roll-out-wheelie-bin-3b540e', 'mailbox-8e36e8', 'family-crossover-suv-42027f'];
  await loadPF(PFS);
  // the sets (metres inside R, scaled S)
  const R = W.R = new THREE.Group(); R.scale.setScalar(S); scene.add(R);
  W.Y = K.yard(R); W.D = K.dome(); R.add(W.D.g); W.Kt = K.kitchen(); R.add(W.Kt.g); W.Rm = K.room(); R.add(W.Rm.g);
  K.yard(W.Rm.mini, { mini: true });
  W.D.hatch.userData.p0 = W.D.hatch.position.clone(); W.D.hatch.userData.pw = W.D.hatch.getWorldPosition(v3());
  { R.updateMatrixWorld(true); W.D.hatch.userData.pw = W.D.hatch.getWorldPosition(v3()); }
  // where you stand to use the gloves: just outside the flanges
  { const f = W.D.sleeves[0].base; HERO_GLOVE.x = DOME.x; HERO_GLOVE.z = DOME.z + f.z + 0.42; }
  // the saucer (nurse855's, 1.25 m) and its crater: a dirt ring, clods
  W.ship = saucer(SHIP.R); scene.add(W.ship);
  { const g = new THREE.Group(); R.add(g); W.crater = g; const d = K.mesh(new THREE.CircleGeometry(2.2, 32), K.std('#6a4a30', { roughness: 1 }), SHIP.x, 0.012, SHIP.z, g); d.rotation.x = -PI / 2; d.castShadow = false;
    for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; K.sph(0.3 + 0.15 * hash(i), K.std('#7a5236', { roughness: 0.95 }), SHIP.x + Math.cos(a) * 2.0, 0.05, SHIP.z + Math.sin(a) * 1.8, g, 1.4, 0.5, 1); } }
  // the hose from the ship to the dome's ring
  { const ring = v3(-6.6 - DOME.x, 0, -5.0 - DOME.z).normalize().multiplyScalar(DOME.r + 0.15).add(v3(DOME.x, 0, DOME.z));
    W.hose = K.hose([v3(-5.75, 0.45, -4.55), v3(-5.3, 0.07, -4.2), v3(-4.4, 0.07, -3.8), v3(-3.6, 0.07, -3.55), v3(ring.x, 0.25, ring.z)]); R.add(W.hose); }
  // props in the dome
  W.mattress = K.mattress(); W.mattress.position.set(DOME.x + 1.55, 0, DZ - 0.95); W.mattress.rotation.y = -0.3; R.add(W.mattress);
  W.pond = K.pond(0.85); W.pond.position.set(DOME.x + LP.pond[0], 0, DZ + LP.pond[1]); R.add(W.pond);
  W.dirt = K.dirtMound(0.5); W.dirt.position.copy(M(DOME.x + LP.pond[0] + 0.75, 0, DZ + LP.pond[1] + 0.3)); scene.add(W.dirt);
  W.catCan = K.catFood(); W.catCan.position.set(DOME.x + LP.can[0], 0, DZ + LP.can[1]); W.catCan.scale.setScalar(1.6); R.add(W.catCan);
  W.catBowl = K.bowl(); W.catBowl.position.set(DOME.x + LP.bowl[0], 0, DZ + LP.bowl[1]); R.add(W.catBowl);
  W.slice = K.slice(); scene.add(W.slice); W.pbox = K.pizzaBox(true, true); scene.add(W.pbox);
  W.mon = K.monitor(); scene.add(W.mon); W.handset = new THREE.Group(); { const red = K.std('#d8402e', { roughness: 0.4 }); K.box(0.15, 0.022, 0.035, red, 0, 0, 0, W.handset); K.box(0.035, 0.03, 0.04, red, -0.065, -0.012, 0, W.handset); K.box(0.035, 0.03, 0.04, red, 0.065, -0.012, 0, W.handset); } scene.add(W.handset);
  W.fbowl = K.fishbowl(0.24); scene.add(W.fbowl);
  W.shovel = K.shovel(); scene.add(W.shovel);
  // the 40 pizza boxes on the porch
  W.pz = PZ_STACKS.map(([x, z, lv], i) => { const b = K.pizzaBox(false, false); b.position.set(x + 0.03 * (hash(i) - 0.5), PORCH.h + lv * (K.PZB.h + 0.008), z + 0.03 * (hash(i * 3) - 0.5)); b.rotation.y = 0.08 * (hash(i * 5) - 0.5); R.add(b); return b; });
  // the bounce house dressing, the shoes, the phone, curlers, sunglasses, the party hat
  W.sign = K.bounceSign(); W.sign.position.copy(M(4.6, 0, 4.2)); W.sign.rotation.y = 0.35; scene.add(W.sign);
  W.bal = K.balloons(); W.bal.position.copy(M(4.05, 0, 3.95)); scene.add(W.bal);
  W.shoeA = K.shoe(); W.shoeB = K.shoe(); scene.add(W.shoeA, W.shoeB);
  W.phone = K.phoneH(); scene.add(W.phone); W.curl = K.curlers(); scene.add(W.curl); W.sg1 = K.sunglasses(); W.sg2 = K.sunglasses(); scene.add(W.sg1, W.sg2);
  W.hat = K.partyHat(); scene.add(W.hat);
  W.bigBowl = K.bowl('#8a4a22', 0.13); scene.add(W.bigBowl);
  W.props = [W.slice, W.pbox, W.mon, W.handset, W.fbowl, W.shovel, W.shoeA, W.shoeB, W.phone, W.curl, W.sg1, W.sg2, W.hat, W.bigBowl];
  // the SUV: Polyfork's crossover repainted black (glossy), its nose along +z found from its box
  { const s = pf('family-crossover-suv-42027f', { s: 1 }); const bb = new THREE.Box3().setFromObject(s); const sz = bb.getSize(v3()); W.suvLong = sz.z > sz.x ? 'z' : 'x';
    s.traverse((o) => { if (o.isMesh) { const ms = Array.isArray(o.material) ? o.material : [o.material]; const nm = ms.map((m) => { const c = m.color ? m.color.clone() : new THREE.Color(1, 1, 1); const hsl = {}; c.getHSL(hsl); const n = m.clone();
      if (/glass|window|wind/i.test(m.name) || (hsl.l < 0.25)) return n; if (/light|lamp/i.test(m.name)) return n; if (hsl.s > 0.25 || hsl.l > 0.45) { n.color = new THREE.Color('#15171c'); n.metalness = 0.55; n.roughness = 0.22; } return n; }); o.material = Array.isArray(o.material) ? nm : nm[0]; } });
    const g = new THREE.Group(); g.add(s); s.position.set(0, 0, 0); if (W.suvLong === 'x') s.rotation.y = PI / 2; scene.add(g); W.suv = g; W.suvS = 1; g.scale.setScalar(1);
    W.suvYaw0 = PI; W.suvYaw = -PI / 2; W.suvPark = M(18.2, 0, 1.2); }
  // the mothership and its beam light; the light over the house (a glow sprite)
  W.mother = saucer(14); scene.add(W.mother);
  W.beamL = new THREE.PointLight('#8affb0', 0, 30 * S, 1.2); W.beamL.position.copy(M(4.2, 4, 3.8)); scene.add(W.beamL);
  W.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, color: '#fff2d0', transparent: true, depthWrite: false, toneMapped: false, opacity: 0 })); W.glow.position.copy(M(4.2, 13, 22)); W.glow.userData.noAO = true; scene.add(W.glow);
  // the aliens: the little one, the big real one, the shed skin (pale, translucent)
  W.al = K.alien('#7ed34e'); scene.add(W.al.root); W.big = K.alien('#74cc46'); scene.add(W.big.root);
  W.skin = K.alien('#dcebc8', { matOpts: { transparent: true, opacity: 0.82, roughness: 0.35 }, eyeOpts: { color: '#c8d8b8' } }); scene.add(W.skin.root);
  // the labels
  W.lBubble = K.label('Bubble', { color: '#6fe0ff', stroke: '#173a6a', px: 150 }); scene.add(W.lBubble);
  W.lSix = K.label('6×', { color: '#ff5a3a', stroke: '#2a0e08', px: 170 }); scene.add(W.lSix);
  W.lPz = K.label('×17', { color: '#ffd23a', stroke: '#2a1a08', px: 170 }); scene.add(W.lPz);
  // effects
  W.puffs = []; for (let i = 0; i < 200; i++) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex, transparent: true, depthWrite: false, opacity: 0.5 })); m.visible = false; m.userData.noAO = true; scene.add(m); W.puffs.push(m); }
  { const n = 160, d = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#fff2c8', transparent: true, opacity: 0.4, toneMapped: false }), n); d.frustumCulled = false; d.castShadow = false; d.userData.noAO = true; scene.add(d); W.motes = d; }
  // lights: warm night lamps (the porch, the windows' spill, a yard lamp, the dome's glow), the kitchen's pendant, the room's lamps, a following rim
  W.nightLights = [];
  { const y = W.Y.house.userData.lampPos; const l = new THREE.PointLight('#ffb050', qn('pl', 26), 14 * S, 1.3); l.position.copy(M(y.x, y.y, y.z)); scene.add(l); W.nightLights.push(l); }
  for (const [x, z, i] of [[-4.5, HOUSE_Z - 1.2, 14], [1.0, HOUSE_Z - 1.2, 14], [9.6, HOUSE_Z - 1.2, 12]]) { const l = new THREE.PointLight('#ffb868', i, 10 * S, 1.4); l.position.copy(M(x, 1.9, z)); scene.add(l); W.nightLights.push(l); }
  { const l = new THREE.PointLight('#ffc070', qn('yl', 22), 12 * S, 1.3); l.position.copy(M(10.5, 3.2, -5.6)); scene.add(l); W.nightLights.push(l); }
  { const l = new THREE.PointLight('#ffcf8a', qn('dl', 9), 6 * S, 1.5); l.position.copy(M(0.6, 2.2, DZ + 0.4)); scene.add(l); W.nightLights.push(l); }
  W.kitLights = []; { const l = new THREE.PointLight('#ffc07a', qn('kl', 18), 9 * S, 1.3); l.position.copy(M(KX + 0.2, 2.7, KZ - 0.6)); scene.add(l); W.kitLights.push(l); const l2 = new THREE.PointLight('#ffb060', 8, 8 * S, 1.4); l2.position.copy(M(KX + 2.5, 2.0, KZ + 2.0)); scene.add(l2); W.kitLights.push(l2); }
  W.roomLights = []; for (const [x, y, z, i] of [[0.3, 5.5, 2.4, 30], [-3.5, 4.0, 2.0, 14], [3.6, 3.2, 3.0, 12]]) { const l = new THREE.PointLight('#ffbe78', i, 14 * S, 1.3); l.position.copy(M(RX + x, y, RZ + z)); scene.add(l); W.roomLights.push(l); }
  W.rimP = new THREE.DirectionalLight('#ffd6a8', 0.7); scene.add(W.rimP, W.rimP.target);
  // the cast
  W.cast = CAST.map((sp) => makeOne(sp, scene)); W.c = Object.fromEntries(W.cast.map((c) => [c.sp.k, c]));
  W.fxA = installActionFX(ctx);
  window.__ep1028 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, 76.3, {});
}
