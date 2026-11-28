// Remake of RelatableDZack's Short WougJ0JXP4U, "What to do if your washing machine stole your car" (~23 s, 9:16),
// re-voiced by the In This Town narrator. Jake's washing machine drives off in his convertible; most people lay cheese on
// the roof (a mistake); instead wrap Santa in tin foil, hug the Statue of Liberty until it takes you on a roller coaster,
// read a bedtime story to your neighbour asleep on a bed on a parking meter, and you're driving to work in the washing machine.
// Colour vs monochrome (engine/colormono.js), the four strong moments:
//   A  the opening: a black-and-white street, only the getaway car and the washing machine in colour
//   C  "roof.": a monochrome freeze-frame, the cheese the only colour
//   F/G  a grey city, the statue in colour; "until": colour bursts out of the hug and the coaster ride is full colour
//   I/J  the bedtime story in a one-tint (moonlight blue) world with the book glowing warm; "And just like that": colour
//        bursts out of the car again
// Timings: the narration's word times (build/ep731/timeline.json, tools/caption_sync.py). Set kit: engine/washcar731.js.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY, NIGHT } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai } from '../engine/ponlook.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { smoke } from '../engine/inventcar.js';
import { installActionFX, weaponTrail } from '../engine/actionfx.js';
import { burst } from '../engine/atmos.js';
import { installColorMono } from '../engine/colormono.js';
import * as K from '../engine/vfxkit/index.js';
import { S, washer, foilSleeve, foilRoll, cheeseSlice, roofSlots, coaster, coasterCar, storybook, nightcap, libertyProps, cyc, bubbles, loadKitPlace } from '../engine/washcar731.js';

let ctx, L;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const JAKE = 'farm_jake', NEIGH = 'farm_finn', STAT = 'farm_maya', CROWD = ['farm_john', 'farm_kai', 'farm_marcus', 'farm_city_man'];
const CAR_PF = 'jackpot-prize-convertible-81bca8', BED_PF = 'bed-6e10e8', METER_PF = 'parking-meter-e9cf71', LADDER_PF = 'rustic-wooden-ladder-a40b5f', PLANT_PF = 'potted-olive-tree-7eee05';
const TREE_PF = 'street-tree-0d33f3';
const TOWERS = ['office-tower-1538cc', 'art-deco-setback-tower-b3a788', 'clock-tower-752081'];
const m = (x, y, z) => v3(x * S, y * S, z * S);   // metres (the kit's plan) -> units
const DAYE = { ...DAY, ...P({ top: '#4f95e6', horizon: '#d2e9f7', haze: '#cfe4f2', sunColor: '#fff1da', hemiSky: '#d9ecff', hemiGround: '#7f9a5e' }),
  sunDir: v3(0.45, 0.7, 0.55), sunI: 3.0, hemiI: 1.0, amb: 0.22, envI: 0.5, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.16, contrast: 1.03,
  clarity: 0.3, bounce: 0.4, fogNear: 300, fogFar: 1600, stars: 0, moon: 0, win: 0, lamp: 0 };
const STUDIOE = { ...DAYE, sunDir: v3(0.35, 0.75, 0.75), sunI: 2.4, hemiI: 1.3, amb: 0.4, envI: 0.7, fogNear: 600, fogFar: 3000 };
const ROOME = { ...DAYE, ...P({ hemiSky: '#ffe6dc', hemiGround: '#c46a5e', sunColor: '#fff0e0' }), sunDir: v3(0.3, 0.85, 0.5), sunI: 2.2, hemiI: 1.4, amb: 0.45, envI: 0.75, fogNear: 600, fogFar: 3000 };
const NIGHTE = { ...NIGHT, ...P({ top: '#0b1640', horizon: '#2a3c78', haze: '#1c2a58', sunColor: '#9fb4ff', hemiSky: '#5c74c0', hemiGround: '#22304a' }),
  sunDir: v3(-0.35, 0.75, 0.5), sunI: 1.1, hemiI: 1.3, amb: 0.4, envI: 0.6, exposure: 1.15, bloom: 0.05, vig: 0, saturation: 1.0, contrast: 1.05, clarity: 0.25, bounce: 0.25,
  fogNear: 200, fogFar: 1200, stars: 1, moon: 1, win: 0, lamp: 0 };

// ---- helpers (Episodes 401 / 501 / 711) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
const xs = (x, y, z) => v3(x * (W.sx ?? 1), y, z);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.root.visible = true; }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS * (c.sc ?? 1), 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, side, T, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const sc = c.sc ?? 1, arm = c.arms[side], a = c.J.ua * QS * sc, b = c.J.fa * QS * sc, S0 = arm.getWorldPosition(v3());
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
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  const sc = c.sc ?? 1;
  return { legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS * sc, thigh: c.J.thigh * QS * sc, shin: c.J.shin * QS * sc, foot: c.hipY * QS * sc - (c.J.thigh + c.J.shin) * QS * sc };
}
function legs(c, ph, amp, crouch = 0) {
  const mm = c.m, s = Math.sin(ph), sc = (c.sc ?? 1) * QS;
  const a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  const a = Math.abs(a0), k = k0;
  const hip = mm.foot + mm.thigh * Math.cos(a) + mm.shin * Math.cos(k - a);
  c.hips.position.y = (hip + Math.abs(Math.cos(ph)) * amp * 0.12 * (c.sc ?? 1)) / sc;
}
// sitting: thighs forward, shins down (seat height from the hip pivot is the caller's)
function sit(c) { c.legs.forEach((l) => { l.rotation.x = -1.5; }); c.knee.forEach((k) => { k.rotation.x = 1.45; }); }
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
async function retex(c, rule) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh) return; for (const mt of [].concat(o.material)) { if (seen.has(mt) || !mt.map) continue; seen.add(mt);
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(mt.map.image && mt.map.image.complete && mt.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = mt.map.image, src = im.currentSrc || im.src || ''; const fn = rule(src); if (!fn) return;
      const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height; if (!iw || !ih) return;
      const cv = document.createElement('canvas'); cv.width = iw; cv.height = ih; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, w = cv.width, h = cv.height;
      for (let i = 0; i < a.length; i += 4) { const p = i / 4, r = fn(a[i], a[i + 1], a[i + 2], p % w, Math.floor(p / w), w, h); if (r) { a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2]; } }
      g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = mt.map.colorSpace; t2.flipY = mt.map.flipY; t2.wrapS = mt.map.wrapS; t2.wrapT = mt.map.wrapT; t2.anisotropy = 8; mt.map = t2; mt.needsUpdate = true;
    })()); } });
  await Promise.all(jobs);
}
const lum = (r, g, b) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;

// ---- the timeline: the narration's word times ----
let T = {};
function wordT(word, after = 0) { const c = ctx.TL.captions.find((x) => x.text.replace(/[^\w]/g, '').toLowerCase() === word.toLowerCase() && x.start >= after); return c ? c.start : null; }
function buildT() {
  const w = (s, a) => wordT(s, a);
  T = {
    stole: w('stole'), car: w('car'), most: w('most'), lay: w('lay'), cheese: w('cheese'), roof: w('roof'), thisW: w('This'), mistake: w('mistake'),
    instead: w('Instead'), wrap: w('wrap'), foil: w('foil'), and1: w('and', 9), hug: w('hug'), statue: w('Statue'), see: w('see'), until: w('until'),
    takes: w('takes'), roller: w('roller'), coaster: w('coaster'), you2: w('You', 14), bedtime: w('bedtime'), to2: w('to', 16), neighbour: w('neighbour'),
    meter: w('meter'), and2: w('And', 18), driving: w('driving'), work: w('work'), washing2: w('washing', 21), machine2: w('machine', 21), end: ctx.dur,
  };
  T.freeze = T.roof + 0.24;
}

// ---- where things are ----
const HOUSE = m(-6, 0, -18.5), COTT = m(-22, 0, -18.5);
const CAR0 = m(-4, 0, 0.6), CAR_A = 3.6 * S;           // A: the car pulls away along -x at CAR_A units/s^2
const CROWDP = m(10, 0, -1.6);                          // B: the line-up on the north sidewalk
const STUDIO = v3(1500, 0, 0), ROOM = v3(2100, 0, 0), PLAZA = v3(-1600, 0, 0), RIDE = v3(-1600, 0, -700);
const BEDP = m(14, 0, -1.7);                            // I: the bed on the parking meter
const DRIVE0 = m(-40, 0, 3.6), DRIVE_V = 8.5 * S;       // J: the car drives along +x in the south lane

function carAt(t) {
  if (t < T.most) { const u = Math.max(0, t - 0.05); return { p: v3(CAR0.x - 0.5 * CAR_A * u * u, 0, CAR0.z), yaw: -Math.PI / 2, spin: -(0.5 * CAR_A * u * u) / (0.33 * S) }; }
  const u = t - T.and2 + 1.2; return { p: v3(DRIVE0.x + DRIVE_V * u, 0, DRIVE0.z), yaw: Math.PI / 2, spin: (DRIVE_V * u) / (0.33 * S) };
}

// ---- poses ----
function poseJake(t, sh) {
  const c = W.jake; rs(c); W.roll.visible = false; W.cap.visible = false; W.book.visible = false;
  let fc = 'neutral', look = null, o = {};
  if (sh === 'getaway') {                                 // A: runs out to the street, hands to his head
    const u = smooth(0.0, 1.25, t), p = lp3(m(-6, 0, -11.5), m(-6.6, 0, -3.6), easeOut(u));
    place(c, p, -0.2 - 0.9 * smooth(1.2, 1.7, t));
    const run = t < 1.25; legs(c, t * 13, run ? 0.75 * (1 - smooth(1.0, 1.25, t)) : 0, 0.04); c.torso.rotation.x = run ? 0.18 : 0.02;
    const hd = smooth(1.15, 1.45, t);
    if (hd > 0) { const hh = H(c); for (const s of [0, 1]) reach(c, s, hh.clone().add(v3(0, 0.35, 0)).add(c.root.localToWorld(xs((s ? -1 : 1) * 1.05, 0, -0.1)).sub(c.root.position)), v3(s ? -1 : 1, 0.4, -0.3), hd); }
    fc = t < 0.6 ? 'surprised' : 'shocked'; look = carAt(t).p.clone().setY(3);
  } else if (sh === 'roof') {                             // C: up the ladder, slapping cheese onto the roof
    const lad = W.ladTop, base = W.ladBase, up = 0.42;
    const p = lp3(base, lad, up); p.y = (lad.y - base.y) * up - 0.2;
    place(c, v3(p.x + 1.25, p.y, p.z), -Math.PI / 2); legs(c, 0, 0, 0.12); c.legs[0].rotation.x -= 0.35; c.knee[0].rotation.x += 0.6;
    c.torso.rotation.x = 0.16;
    const st = Math.min(t, T.freeze), thr = W.throwT.slice(0, 6).findLast((x) => x <= st + 0.12) ?? W.throwT[0];
    const sw = clamp((st - thr + 0.12) / 0.3);
    const tgt = W.slots[W.throwT.indexOf(thr)]?.p ?? lad;
    reach(c, 1, lp3(c.root.localToWorld(xs(-1.0, 6.0, 0.4)), tgt.clone().add(v3(0, 1.2, 0)), Math.sin(sw * Math.PI) * 0.8 + 0.2), v3(-0.5, -1, 0.3));
    reach(c, 0, W.ladTop.clone().add(v3(0.6, -1.8, 1.0)), v3(1, -1, 0));
    fc = 'focused'; look = tgt;
  } else if (sh === 'mistake') {                          // D: the studio, palms out
    place(c, STUDIO.clone(), 0); legs(c, 0, 0, 0);
    const k = smooth(T.thisW - 0.05, T.thisW + 0.25, t), shake = t > T.mistake - 0.05 ? Math.sin((t - T.mistake) * 22) * 0.28 * (1 - smooth(T.mistake + 0.5, T.mistake + 0.8, t)) : 0;
    for (const s of [0, 1]) reach(c, s, c.root.localToWorld(xs((s ? -1 : 1) * 1.45, 4.1, 2.0)), v3(s ? -1 : 1, -1, -0.2), k);
    c.neck.rotation.y = shake; c.torso.rotation.x = -0.04;
    fc = t < T.mistake ? 'skeptic' : 'angry'; look = null; o.noLook = true;
  } else if (sh === 'foil') {                             // E: circles Santa with the foil roll
    const ang = lerp(-0.9, 2.4 * Math.PI - 0.9, smooth(T.wrap - 0.2, T.foil + 0.5, t)), R = 4.3;
    const p = ROOM.clone().add(v3(Math.sin(ang) * R, 0, Math.cos(ang) * R));
    place(c, p, ang + Math.PI / 2 + 0.35);
    const walk = t > T.wrap - 0.2 && t < T.foil + 0.5; legs(c, t * 11, walk ? 0.5 : 0, 0.05);
    const hold = c.root.localToWorld(xs(0, 3.4, 1.9));
    reach(c, 0, hold.clone().add(c.root.localToWorld(xs(0.8, 0, 0)).sub(c.root.position)), v3(1, -1, 0)); reach(c, 1, hold.clone().add(c.root.localToWorld(xs(-0.8, 0, 0)).sub(c.root.position)), v3(-1, -1, 0));
    W.roll.visible = t > T.instead + 0.2; W.roll.position.copy(hold); W.roll.rotation.set(0, c.root.rotation.y, 0); W.roll.children[0].rotation.x = t * 14;
    fc = 'happy'; look = ROOM.clone().setY(4.6);
  } else if (sh === 'hug' || sh === 'burst') {            // F/G: runs to the statue, hugs it
    const hp = W.hugP, run0 = T.and1 - 0.1, run1 = T.hug + 0.25, u = smooth(run0, run1, t);
    const p = lp3(hp.clone().add(v3(11, 0, 3)), hp, easeOut(u));
    place(c, p, lerp(-2.2, Math.PI, smooth(run1 - 0.3, run1, t)));
    legs(c, t * 13, u < 1 ? 0.7 * (1 - smooth(run1 - 0.25, run1, t)) : 0, 0.05); c.torso.rotation.x = u < 1 ? 0.15 : 0.12;
    const hug = smooth(run1 - 0.2, run1 + 0.1, t), sq = 1 + 0.04 * Math.sin(t * 9);
    for (const s of [0, 1]) reach(c, s, W.statueC.clone().add(v3((s ? 1 : -1) * 1.35 * sq, 2.7, -0.9)), v3(s ? 1 : -1, -0.6, 0.6), hug);
    fc = t < run1 ? 'happy' : t < T.until ? 'laugh' : 'surprised'; look = W.statueC.clone().setY(9);
  } else if (sh === 'ride' || sh === 'loop') {            // H: in the coaster car, arms up
    const car = W.ccar; car.updateMatrixWorld(true);
    const seat = car.localToWorld(car.seats[0].clone());
    c.root.position.copy(seat).add(v3(0, -c.m.hip * 0.98, 0).applyQuaternion(car.quaternion)); c.root.quaternion.copy(car.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI / 2));
    sit(c);
    const w = Math.sin(t * 13) * 0.25;
    reach(c, 0, c.root.localToWorld(xs(1.3 + w, 7.4, 0.6)), v3(1, 0, 0)); reach(c, 1, c.root.localToWorld(xs(-1.3 - w, 7.4, 0.6)), v3(-1, 0, 0));
    fc = 'scream'; look = null; o.noLook = true; o.noBlink = true;
  } else if (sh === 'story' || sh === 'reveal') {         // I: in a nightcap, reading
    const p = BEDP.clone().add(m(-1.9, 0, 0.9)); place(c, p, Math.PI / 2 - 0.35); legs(c, 0, 0, 0); c.torso.rotation.x = 0.1;
    const bk = c.root.localToWorld(xs(0, 3.6, 1.7));
    W.book.visible = true; W.book.position.copy(bk); W.book.quaternion.copy(c.root.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.75, 0, 0)));
    reach(c, 0, bk.clone().add(c.root.localToWorld(xs(1.15, -0.2, 0)).sub(c.root.position)), v3(1, -1, 0)); reach(c, 1, bk.clone().add(c.root.localToWorld(xs(-1.15, -0.2, 0)).sub(c.root.position)), v3(-1, -1, 0));
    c.neck.rotation.x = 0.4 + 0.05 * Math.sin(t * 3); c.neck.rotation.y = sh === 'reveal' && t > T.neighbour ? -0.7 * smooth(T.neighbour, T.neighbour + 0.3, t) * (1 - smooth(T.meter + 0.2, T.meter + 0.5, t)) : 0;
    W.cap.visible = true;
    fc = 'happy'; o.noLook = true;
  } else { c.root.visible = false; }
  if (W.cap.visible) { c.root.updateMatrixWorld(true); W.cap.position.copy(c.neck.localToWorld(v3(0, 1.35, 0))); W.cap.quaternion.copy(c.neck.getWorldQuaternion(new THREE.Quaternion())); W.cap.scale.setScalar(QS * 1.08); }
  if (c.root.visible) { if (look && !o.noLook) lookAtP(c, look, 0.9); face(c, fc, t, 0.2, o); }
}
// Jake again, small, inside the drum (J)
function poseMini(t, sh) {
  const c = W.mini; rs(c); c.root.visible = sh === 'drive' || sh === 'door';
  if (!c.root.visible) return;
  W.wash.updateMatrixWorld(true); const d = W.wash.dims;
  c.root.position.copy(W.wash.localToWorld(v3(0, d.DY - 0.8, 0.3))); c.root.quaternion.copy(W.wash.getWorldQuaternion(new THREE.Quaternion()));
  sit(c); c.hips.position.y = c.hipY;
  const wv = Math.sin(t * 11);
  reach(c, 1, c.root.localToWorld(xs(-0.55 - 0.18 * wv, 2.1, 0.45)), v3(-1, 0, 0));
  reach(c, 0, c.root.localToWorld(xs(0.6, 1.0, 0.5)), v3(1, -1, 0));
  face(c, t > T.work ? 'laugh' : 'happy', t, 0.4);
  if (Q.get('dbgmini')) console.warn('mini', c.root.visible, c.root.position.toArray().map((x) => x.toFixed(1)).join(','), W.wash.localToWorld(v3(0, d.DY, d.D / 2)).toArray().map((x) => x.toFixed(1)).join(','), c.root.scale.x.toFixed(2), JSON.stringify(c.m));
}
function poseCrowd(t, sh) {
  W.crowd.forEach((c, i) => {
    rs(c); c.root.visible = sh === 'people';
    if (!c.root.visible) { W.slices[i].visible = false; return; }
    place(c, CROWDP.clone().add(m((i - 1.5) * 1.15, 0, (i % 2) * 0.35)), 0.15 - 0.1 * i); legs(c, 0, 0, 0);
    const up = smooth(T.most - 0.1 + i * 0.07, T.most + 0.2 + i * 0.07, t);
    const hp = c.root.localToWorld(xs(-1.25, 4.6 + 0.6 * up, 1.0));
    reach(c, 1, hp, v3(-1, -1, 0), up);
    W.slices[i].visible = true; W.slices[i].position.copy(hp.clone().add(v3(0, 0.75, 0.2))); W.slices[i].rotation.set(Math.PI / 2 - 0.15, c.root.rotation.y, 0);
    c.neck.rotation.x = 0.22 * Math.max(0, Math.sin((t - T.most) * 7 + i * 0.4)) * smooth(T.most + 0.3, T.most + 0.5, t);
    face(c, i % 2 ? 'smug' : 'happy', t, 0.1 * i);
  });
}
function poseStatue(t, sh) {
  const c = W.stat; rs(c); c.root.visible = ['hug', 'burst', 'ride', 'loop'].includes(sh);
  W.lib.crown.visible = W.lib.torch.visible = W.lib.tablet.visible = c.root.visible;
  if (!c.root.visible) return;
  const ride = sh === 'ride' || sh === 'loop';
  if (!ride) { place(c, W.statueC.clone(), 0); legs(c, 0, 0, 0); }
  else {
    const car = W.ccar; car.updateMatrixWorld(true); const seat = car.localToWorld(car.seats[1].clone());
    c.root.position.copy(seat).add(v3(0, -c.m.hip * 0.98, 0).applyQuaternion(car.quaternion)); c.root.quaternion.copy(car.quaternion).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI / 2));
    sit(c);
  }
  c.root.updateMatrixWorld(true);
  reach(c, 1, c.root.localToWorld(xs(-1.2, 7.6 * 1.0, 0.3)), v3(-1, 0, 0));                 // the torch, up
  if (sh === 'burst' || (!ride && t > T.until - 0.1)) reach(c, 0, c.root.localToWorld(xs(0.4, 3.6, 1.8)), v3(1, -1, 0)); // the tablet arm comes down to pat him
  else reach(c, 0, c.root.localToWorld(xs(0.9, 3.9, 0.9)), v3(1, -1, 0));
  if (!ride && t > T.see) c.neck.rotation.x = 0.45 * smooth(T.see, T.see + 0.3, t);
  face(c, ride ? 'laugh' : t > T.see ? 'smirk' : 'neutral', t, 0.5, { noBlink: !ride && t < T.see });
  // props in its hands / on its head
  c.root.updateMatrixWorld(true);
  const hR = c.elbow[1].localToWorld(v3(0, -c.J.fa * 0.92, 0)), hL = c.elbow[0].localToWorld(v3(0, -c.J.fa * 0.9, 0));
  W.lib.torch.position.copy(hR).add(v3(0, -0.6, 0)); W.lib.torch.scale.setScalar(1.25);
  W.lib.torch.userData.flame.scale.set(1 + 0.12 * Math.sin(t * 17), 1 + 0.2 * Math.sin(t * 13), 1);
  W.lib.tablet.position.copy(hL); W.lib.tablet.quaternion.copy(c.root.quaternion); W.lib.tablet.scale.setScalar(1.5);
  W.lib.crown.position.copy(c.neck.localToWorld(v3(0, 1.45, 0))); W.lib.crown.quaternion.copy(c.neck.getWorldQuaternion(new THREE.Quaternion())); W.lib.crown.scale.setScalar(1.45);
}
function poseNeighbour(t, sh) {
  const c = W.nb; rs(c); c.root.visible = sh === 'reveal' || sh === 'story';
  if (!c.root.visible) return;
  c.root.position.copy(W.bedTop).add(v3(-2.6, 0.6, 0)); c.root.rotation.order = 'YXZ'; c.root.rotation.set(-Math.PI / 2, -Math.PI / 2, 0);
  c.neck.rotation.x = -0.25; c.arms[0].rotation.z = 0.15; c.arms[1].rotation.z = -0.15;
  c.root.position.y += 0.05 * Math.sin(t * 2.2);   // breathing
  face(c, 'sleepy', t, 0, { closed: true });
}
function poseSanta(t, sh) {
  const s = W.santa; s.visible = sh === 'foil'; if (!s.visible) return;
  const up = smooth(T.instead, T.instead + 0.35, t), B = W.sb;
  if (B.LeftArm) { B.LeftArm.rotation.z = W.sb0.LeftArm.z + 1.2 * up; B.RightArm.rotation.z = W.sb0.RightArm.z - 1.2 * up; }
  if (B.Head) B.Head.rotation.y = 0.35 * Math.sin(t * 2.3) * up;
  W.foil.set(smooth(T.wrap, T.foil + 0.45, t) * 0.999);
}

// ---- the props ----
function propsAt(t, sh) {
  // the getaway car (A) / the drive to work (J)
  const carOn = sh === 'getaway' || sh === 'drive' || sh === 'door';
  W.car.visible = carOn;
  if (carOn) {
    const c = carAt(t); W.car.position.copy(c.p); W.car.rotation.set(0, c.yaw, 0);
    W.wheels.forEach((w) => { w.rotation.x = c.spin; });
    W.car.position.y += sh === 'getaway' ? 0.06 * Math.sin(t * 30) * smooth(0.2, 0.5, t) : 0.05 * Math.sin(t * 9);
    W.car.rotation.x = sh === 'getaway' ? -0.035 * smooth(0, 0.4, t) : 0;
    const mood = sh === 'getaway' ? 'smug' : 'happy';
    W.wash.face({ look: sh === 'getaway' ? [0.9, 0.1] : [0.1, -0.1], blink: blinkAt(t, 0.8), mood });
    W.wash.swirl(t, sh === 'getaway' ? 0 : 1, sh === 'getaway' ? 0.4 : 0);   // no paddles while he sits in the drum
  }
  // cheese on the roof (C): each slice flies from his hand to its slot; frozen at T.freeze
  const st = Math.min(t, T.freeze);
  W.roofCheese.visible = sh === 'roof';
  W.slots.forEach((s, i) => {
    const t0 = W.throwT[i], mesh = W.roofCheese.children[i];
    if (sh !== 'roof') return;
    const u = clamp((st - t0) / (i < 6 ? 0.28 : 0.16));
    mesh.visible = st > t0;
    const from = i < 6 && W.jake.root.visible ? W.jake.elbow[1].localToWorld(v3(0, -W.jake.J.fa, 0)) : s.p.clone().addScaledVector(s.n, 3.0);
    const p = lp3(from, s.p, easeOut(u)); p.y += Math.sin(u * Math.PI) * 2.2;
    mesh.position.copy(p).addScaledVector(s.n, 0.06);
    const q = new THREE.Quaternion().setFromUnitVectors(v3(0, 1, 0), s.n), spin = new THREE.Quaternion().setFromAxisAngle(s.n, (i * 0.7) % 1.2 - 0.6 + (1 - u) * 6);
    mesh.quaternion.copy(spin.multiply(q));
  });
  W.ladder.visible = sh === 'roof';
  // the bed on the meter (I)
  W.bedRig.visible = sh === 'story' || sh === 'reveal';
  W.book.glow(sh === 'story' || sh === 'reveal' ? 0.55 + 0.1 * Math.sin(t * 5) : 0);
  W.bookLight.intensity = W.book.visible ? 60 : 0; W.bookLight.position.copy(W.book.position).add(v3(0, 1.2, 0.6));
  W.drumLight.intensity = 0; if (sh === 'door') { W.wash.updateMatrixWorld(true); W.drumLight.position.copy(W.wash.localToWorld(v3(0, W.wash.dims.DY + 0.7, W.wash.dims.D / 2 + 0.9))); W.drumLight.intensity = 3; }
  // the coaster car (H)
  W.ccar.visible = sh === 'ride' || sh === 'loop';
  const cu = W.rideU(t), f = W.track.at(cu);
  W.ccar.position.copy(W.track.localToWorld(f.p.clone())).addScaledVector(f.up, 0.6);
  W.ccar.quaternion.copy(W.track.quaternion).multiply(f.q);
}
// smoke: tyre smoke on the getaway (A); pure in t
function puffs(t, sh) {
  const list = [], R = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
  if (sh === 'getaway') {
    for (let k = Math.ceil(Math.max(0.1, t - 2.0) * 22); k <= Math.floor(t * 22); k++) {
      const t0 = k / 22, c = carAt(t0), back = v3(Math.sin(c.yaw), 0, Math.cos(c.yaw)).multiplyScalar(-1);
      const side = (k % 2 ? 1 : -1) * 2.6, lat = v3(Math.cos(c.yaw), 0, -Math.sin(c.yaw));
      const p = c.p.clone().addScaledVector(back, 6.2).addScaledVector(lat, side).setY(0.6);
      list.push({ t0, pos: p, vel: back.clone().multiplyScalar(3 + R(k) * 3).add(v3((R(k + 1) - 0.5) * 3, 1.4 + R(k + 2), (R(k + 3) - 0.5) * 3)), rise: 1.2, size: 2.6 + R(k + 4) * 1.6, grow: 2.4, dur: 1.6, color: '#e9e6e2', alpha: 0.55 * smooth(0.4, 1.0, t0) });
    }
  }
  W.smoke.set(t, list);
  // soap bubbles from the drive (J): born along the path behind the car, drifting up
  const bl = [];
  if (sh === 'drive' || sh === 'door') {
    for (let k = Math.ceil((t - 3.5) * 30); k <= Math.floor(t * 30); k++) {
      const t0 = k / 30; if (t0 < T.and2 - 0.4) continue;
      const c = carAt(t0), age = t - t0, top = c.p.clone().add(v3(-4.5 + R(k) * 2, 4.5 + R(k + 1) * 1.5, -1.2 + (R(k + 2) - 0.5) * 4));
      bl.push({ p: top.add(v3(-2 - 3 * R(k + 3), 0, 0).multiplyScalar(age)).add(v3(0, 1.6 * age + 0.4 * Math.sin(age * 3 + k), 0)), r: (0.25 + 0.45 * R(k + 5)) * Math.min(1, age * 4) });
    }
  }
  W.bub.set(bl);
}

// ---- shots ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  // A: low and wide in front of the house, the car coming at us; Jake runs down the path behind
  add('getaway', 0, (u, t) => { const c = carAt(t); return { pos: m(-21.5, 1.25, 3.3), look: lp3(m(-6, 1.3, -1.8), c.p.clone().setY(1.2 * S).lerp(m(-6.4, 1.3, -3.2), 0.4), smooth(0, 1.6, t)), fov: 50 }; });
  // B: the line-up with their cheese, frontal and medium-wide
  add('people', T.most - 0.02, (u) => ({ pos: CROWDP.clone().add(m(0.2, 1.55, 8.6 - u * 0.6)), look: CROWDP.clone().add(m(0, 1.2, 0)), fov: 48 }));
  // C: the cottage roof, three-quarter from the front left, looking up
  add('roof', T.lay - 0.1, (u, t) => { const k = Math.min(t, T.freeze); const uu = (k - T.lay + 0.1) / 1.5; return { pos: W.ladBase.clone().add(m(7.5 - 0.8 * uu, 2.6, 8.0 - 0.8 * uu)), look: W.ladTop.clone().add(m(-1.6, 0.6, -0.8)), fov: 54 }; });
  // D: the studio, Jake mid-thigh up, a slow push
  add('mistake', T.thisW - 0.03, (u) => ({ pos: STUDIO.clone().add(v3(0.3, 4.0, 13.5 - u * 1.8)), look: STUDIO.clone().add(v3(0, 3.6, 0)), fov: 50 }));
  // E: the pink room, Santa centre, Jake circling, wide
  add('foil', T.instead - 0.03, (u) => ({ pos: ROOM.clone().add(v3(3.5 - u * 2.0, 5.6, 21 - u * 1.5)), look: ROOM.clone().add(v3(0, 3.6, 0)), fov: 52 }));
  // F: the grey city, the statue, Jake runs in
  add('hug', T.and1 - 0.03, (u) => ({ pos: W.statueC.clone().add(v3(15 - u * 3, 5.0, 19 - u * 2)), look: W.statueC.clone().add(v3(1.5, 5.6, 0)), fov: 52 }));
  // G: the burst, a closer angle (low, looking up at both)
  add('burst', T.until - 0.04, (u) => ({ pos: W.statueC.clone().add(v3(-6.5 + u * 1.0, 2.6, 15.5)), look: W.statueC.clone().add(v3(0.6, 6.4, 0)), fov: 54 }));
  // H1: riding: beside the car on the drop, matching its speed
  add('ride', T.it2 ?? T.takes - 0.18, (u, t) => { W.track.updateMatrixWorld(true); const f = W.track.at(W.rideU(t)), p = W.track.localToWorld(f.p.clone()); return { pos: p.clone().addScaledVector(f.lat, -17).add(v3(0, 4.5, 0)).addScaledVector(f.tg, 4), look: p.clone().add(v3(0, 3.5, 0)), fov: 54 }; });
  // H2: the loop, wide
  add('loop', T.roller + 0.1, (u) => { const c = W.track.localToWorld(v3(24 * 1.6, 15.5 * 1.6, 3.4 * 1.6)); return { pos: c.clone().add(v3(-18 + u * 6, -4, -88)), look: c.clone().add(v3(0, -2, 0)), fov: 56 }; });
  // I1: night, Jake reading (medium, from the bed's side)
  add('story', T.you2 - 0.03, (u) => { const p = BEDP.clone().add(m(-1.9, 0, 0.9)); return { pos: p.clone().add(v3(9.0 - u * 1.5, 4.6, 9.5 - u * 1.0)), look: p.clone().add(v3(0.8, 3.9, 0)), fov: 46 }; });
  // I2: the reveal: the bed on the meter, the neighbour asleep, Jake reading
  add('reveal', T.to2 - 0.05, (u) => ({ pos: BEDP.clone().add(v3(6 - u * 2.0, 4.6, 23 - u * 2)), look: BEDP.clone().add(v3(-1.5, 5.2, 1.0)), fov: 54 }));
  // J1: the drive to work, a tracking shot ahead of the car
  add('drive', T.and2 - 0.03, (u, t) => { const c = carAt(t).p; return { pos: c.clone().add(v3(17, 4.2, -13)), look: c.clone().add(v3(0, 3.4, 0)), fov: 52 }; });
  // J2: close on the washer's door: Jake inside, waving
  add('door', T.washing2 - 0.45, (u, t) => { const cc = carAt(t); W.car.position.copy(cc.p); W.car.rotation.set(0, cc.yaw, 0); W.car.updateMatrixWorld(true); const d = W.wash.localToWorld(v3(0, W.wash.dims.DY, W.wash.dims.D / 2)); const fw = v3(0, 0, 1).applyQuaternion(W.wash.getWorldQuaternion(new THREE.Quaternion())); return { pos: d.clone().addScaledVector(fw, 5.2 - u * 1.0).add(v3(0, 0.35 - u * 0.15, 0.5 - u * 0.5)), look: d.clone().add(v3(0, 0.55, 0)), fov: 50 }; void t; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome, per shot (set before frame) ----
function colourAt(t, sh) {
  const cm = W.cm;
  if (sh === 'getaway') return cm.set({ mono: 1, contrast: 1.25, only: [W.car], keepSat: 1.2 });
  if (sh === 'roof') { const k = smooth(T.freeze, T.freeze + 0.06, t); return cm.set({ mono: k, contrast: 1.3, only: [W.roofCheese], keepSat: 1.25 }); }
  if (sh === 'hug') return cm.set({ mono: 1, contrast: 1.15, tint: '#cfd6dc', tintAmt: 0.25, only: [W.statRig], keepSat: 1.2 });
  if (sh === 'burst') {
    const r = t < T.until ? -1 : 1.6 * easeOut((t - T.until) / 0.42);
    return cm.set({ mono: t < T.until + 0.42 ? 1 : 0, contrast: 1.15, tint: '#cfd6dc', tintAmt: 0.25, only: [W.statRig], keepSat: 1.2, burst: { at: W.statueC.clone().add(v3(0, 3.2, 1)), r: Math.max(0, r), soft: 0.07, ring: 0.9, ringColour: '#ffe9a8' } });
  }
  if (sh === 'story' || sh === 'reveal') return cm.set({ mono: 1, tint: '#7f9fe6', tintAmt: 0.85, contrast: 1.1, only: [W.book], keepSat: 1.2 });
  if (sh === 'drive') {
    const r = 1.6 * easeOut((t - T.and2) / 0.45);
    return cm.set({ mono: t < T.and2 + 0.45 ? 1 : 0, contrast: 1.2, only: [W.car], keepSat: 1.2, burst: { at: W.car.position.clone().add(v3(0, 3, 0)), r: Math.max(0, r), soft: 0.08, ring: 0.9, ringColour: '#bfefff' } });
  }
  return cm.set({ mono: 0 });
}
function envAt(sh) {
  if (sh === 'mistake') return STUDIOE;
  if (sh === 'foil') return ROOME;
  if (sh === 'story' || sh === 'reveal') return NIGHTE;
  return DAYE;
}

function renderAt(t0) {
  // C: the freeze-frame holds the scene's time from "roof." until the cut
  let sh = shotAt(W.shots, t0);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const t = sh.name === 'roof' ? Math.min(t0, T.freeze) : t0;
  applyEnv(ctx, envAt(sh.name));
  W.suburb.visible = ['getaway', 'people', 'roof', 'story', 'reveal', 'drive', 'door'].includes(sh.name);
  W.studio.visible = sh.name === 'mistake'; W.room.visible = sh.name === 'foil'; W.plaza.visible = ['hug', 'burst'].includes(sh.name);
  W.rideSet.visible = ['ride', 'loop'].includes(sh.name);
  W.lamps.forEach((l) => { l.intensity = sh.name === 'story' || sh.name === 'reveal' ? 900 : 0; });
  propsAt(t, sh.name);
  poseJake(t, sh.name); poseMini(t, sh.name); poseCrowd(t, sh.name); poseStatue(t, sh.name); poseNeighbour(t, sh.name); poseSanta(t, sh.name);
  W.scene.updateMatrixWorld(true);
  puffs(t, sh.name);
  // camera first (VFX and the mask's burst need it), then every effect value, then frame()
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 50; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  colourAt(t0, sh.name);
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t0;
  let fx = { focus: 0, streak: 0 };
  if (sh.name === 'burst' && t0 >= T.until) {
    K.setImpactTargetWorldPos(W.impact, W.statueC.clone().add(v3(0, 3.2, 1)), cam);
    const sw = clamp((t0 - T.until) / 0.6); im.uShockwaveProgress.value = sw; im.uShockwaveStrength.value = sw < 1 ? 0.07 * (1 - sw) : 0;
    im.uImpactMode.value = 2; im.uImpactFrame.value = t0 < T.until + 2 / 60 ? 1 : 0;
    fx = { focus: 0.8 * (1 - smooth(T.until + 0.1, T.until + 0.4, t0)), cx: 0.5, cy: 0.5 };
  }
  if (sh.name === 'roof' && t0 >= T.freeze) { fx = { focus: 0.55, cx: 0.55, cy: 0.35, color: 'rgba(255,240,180,0.35)' }; if (t0 < T.freeze + 2 / 60) im.uFlash.value = 0.5; }
  if (sh.name === 'ride') fx = { streak: 0.9, angle: -0.25, focus: 0.3, cx: 0.5, cy: 0.5 };
  if (sh.name === 'loop') fx = { streak: 0.35, angle: 0.0 };
  if (sh.name === 'getaway' && t0 > T.car - 0.1) fx = { streak: 0.6 * smooth(T.car - 0.1, T.car + 0.2, t0), angle: -0.12 };
  if (sh.name === 'drive') { const sw = clamp((t0 - T.and2) / 0.55); im.uShockwaveProgress.value = sw; im.uShockwaveStrength.value = sw < 1 ? 0.05 * (1 - sw) : 0; K.setImpactTargetWorldPos(W.impact, W.car.position.clone().add(v3(0, 3, 0)), cam); }
  // the coaster car's trail: its two rear corners sampled back in time
  if (sh.name === 'ride' || sh.name === 'loop') {
    const samples = []; for (let i = 0; i < 10; i++) { const tt = t - i / 60, f = W.track.at(W.rideU(tt)), p = W.track.localToWorld(f.p.clone()); samples.push({ base: p.clone().addScaledVector(f.up, 0.4).addScaledVector(f.tg, -2.6), tip: p.clone().addScaledVector(f.up, 2.0).addScaledVector(f.tg, -2.6) }); }
    W.trail.set(samples);
  } else W.trail.visible = false;
  W.sparks.update(t0);
  const shake = sh.name === 'burst' && t0 > T.until && t0 < T.until + 0.4 ? 0.8 * (1 - (t0 - T.until) / 0.4) : sh.name === 'ride' ? 0.25 : 0;
  frame(ctx, t, sh, { steady: !['ride', 'getaway', 'drive'].includes(sh.name), shake, shadowSpan: ['loop', 'reveal', 'getaway'].includes(sh.name) ? 110 : 60, capT: t0, captionsOff: T.end - 0.05 });
  W.afx.set(t0, fx);
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep731', { look: 'pro', avatars: [JAKE, NEIGH, STAT, ...CROWD] }); L = ctx.L;
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.2; camera.updateProjectionMatrix();
  renderer.localClippingEnabled = true;
  buildT();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'sleepy', 'smirk', 'laugh', 'scream', 'angry', 'blink']);
  await loadPF([CAR_PF, BED_PF, METER_PF, LADDER_PF, PLANT_PF, TREE_PF, ...TOWERS]);

  // ---- the suburb: Polyfork's Neighborhood Pathways kit, composed place ----
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400), new THREE.MeshStandardMaterial({ color: '#77a85e', roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true; scene.add(ground); W.ground = ground;
  const place = await loadKitPlace('/web/assets/pfkits/neighborhood/', { skip: ['neighborhood-child', 'suburban-resident', 'family-crossover-suv', 'kids-bmx-bike', 'skateboard', 'yellow-school-bus', 'timber-utility-pole', 'family-minivan'] });
  W.suburb = place.group; scene.add(place.group); W.place = place;
  // streetlights for the night (I): warm pools under the kit's cobra-heads
  W.lamps = (place.items['cobra-head-street-light'] || []).map((lmp) => { lmp.updateMatrixWorld(true); const p = lmp.getWorldPosition(v3()); const pl = new THREE.PointLight('#ffc98a', 0, 90, 1.6); pl.position.copy(p).add(v3(0, 7.6 * S, 0)); scene.add(pl); pl.intensity = 0; return pl; }).slice(0, 4);

  // the getaway car: Polyfork's prize convertible, no bow; the washer at the wheel
  W.car = new THREE.Group(); scene.add(W.car);
  { const mm = pf(CAR_PF, { parent: W.car }); const bb = new THREE.Box3().setFromObject(mm); mm.position.y -= bb.min.y;
    W.wheels = []; mm.traverse((o) => { if (/^bow/.test(o.name)) o.visible = false; if (/^wheel-/.test(o.name)) W.wheels.push(o); });
    console.warn('car bbox', JSON.stringify(bb.min.toArray().map((x) => +x.toFixed(2))), JSON.stringify(bb.max.toArray().map((x) => +x.toFixed(2))));
  }
  W.wash = washer(); W.car.add(W.wash); W.wash.position.set(0.48 * S, 0.42 * S + 0.55, -0.25 * S); W.wash.scale.setScalar(0.92);

  // the cottage roof (C): slots raycast onto its front slope, the ladder, the cheese
  const cott = (place.items['porch-front-cottage'] || []).find((o) => Math.abs(o.position.x + 22) < 1);
  W.slots = []; W.ladBase = m(-16.7, 0, -18.0); W.ladTop = m(-17.9, 3.0, -18.0);
  if (cott) {
    W.slots = roofSlots(cott, { x0: m(-23, 0, 0).x, x1: m(-17, 0, 0).x, z0: m(0, 0, -23).z, z1: m(0, 0, -14).z, step: 1.5, side: v3(1, 0.5, 0), minDot: 0.2, yMin: 2.4 * S });
    W.slots.sort((a, b) => (b.p.z - a.p.z) || (a.p.x - b.p.x));
    const eave = roofSlots(cott, { x0: m(-18.2, 0, 0).x, x1: m(-17.6, 0, 0).x, z0: m(0, 0, -18.1).z, z1: m(0, 0, -17.9).z, step: 0.25, side: v3(1, 0.5, 0), minDot: 0.1 });
    eave.sort((a, b) => b.p.x - a.p.x); if (eave[0]) W.ladTop = eave[0].p.clone().add(v3(0.3, -0.2, 0));
    console.warn('roof slots', W.slots.length, 'eave', W.ladTop.toArray().map((x) => x.toFixed(1)).join());
  }
  // the cascade: slices land outward from the ladder top, the first few thrown from his hand
  { const o = W.ladTop; W.slots.forEach((s) => { s.d = s.p.distanceTo(o); }); W.slots.sort((a, b) => a.d - b.d); const dm = W.slots.length ? W.slots[W.slots.length - 1].d : 1;
    W.throwT = W.slots.map((s, i) => (i < 6 ? T.lay - 0.1 + i * 0.12 : T.lay + 0.55 + (T.roof - T.lay - 0.4) * Math.pow(s.d / dm, 0.85))); }
  W.roofCheese = new THREE.Group(); scene.add(W.roofCheese); W.slots.forEach(() => W.roofCheese.add(cheeseSlice(1.5)));
  W.ladder = pf(LADDER_PF, { parent: scene }); { const h = W.ladTop.y; W.ladder.scale.multiplyScalar(h / (3 * S) * 1.05); W.ladder.position.copy(W.ladBase).setY(0); W.ladder.rotation.order = 'YXZ'; W.ladder.rotation.set(-Math.atan2(W.ladBase.x - W.ladTop.x, h), -Math.PI / 2, 0); }
  W.slices = CROWD.map(() => { const s = cheeseSlice(1.3); scene.add(s); return s; });

  // the bed on the parking meter (I)
  W.bedRig = new THREE.Group(); scene.add(W.bedRig);
  { const mt = pf(METER_PF, { parent: W.bedRig, x: BEDP.x, z: BEDP.z }); const mb = new THREE.Box3().setFromObject(mt);
    const bed = pf(BED_PF, { parent: W.bedRig, x: BEDP.x, y: mb.max.y - 0.05, z: BEDP.z, ry: Math.PI / 2 + 0.06, rz: 0.05 }); const bb = new THREE.Box3().setFromObject(bed);
    W.bedTop = v3(BEDP.x, bb.max.y - 0.25, BEDP.z); console.warn('bed top', W.bedTop.y.toFixed(2), 'meter', mb.max.y.toFixed(2)); }
  W.book = storybook(); W.book.scale.setScalar(1.1); scene.add(W.book);
  W.bookLight = new THREE.PointLight('#ffcf8a', 0, 18, 2); scene.add(W.bookLight);
  W.drumLight = new THREE.PointLight('#fff4e0', 0, 9, 2); scene.add(W.drumLight);
  W.cap = nightcap(); scene.add(W.cap);

  // ---- the studio (D) ----
  W.studio = new THREE.Group(); scene.add(W.studio);
  { const c = cyc({ color: '#79c3c3', w: 160, d: 70, h: 90, r: 16 }); c.position.copy(STUDIO).add(v3(0, 0, -14)); W.studio.add(c);
    for (const s of [-1, 1]) pf(PLANT_PF, { parent: W.studio, x: STUDIO.x + s * 7.5, z: STUDIO.z - 4, s: 1.1 }); }
  // ---- the pink room (E): walls, a terracotta floor, Open Plan furniture, Santa ----
  W.room = new THREE.Group(); scene.add(W.room);
  { const fl = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshStandardMaterial({ color: '#cf5a4c', roughness: 0.7 })); fl.rotation.x = -Math.PI / 2; fl.position.copy(ROOM); fl.receiveShadow = true; W.room.add(fl);
    const wallM = new THREE.MeshStandardMaterial({ color: '#f2b9b1', roughness: 0.9 });
    const back = new THREE.Mesh(new THREE.BoxGeometry(80, 40, 0.5), wallM); back.position.copy(ROOM).add(v3(0, 20, -11)); back.receiveShadow = true; W.room.add(back);
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.5, 40, 60), wallM); side.position.copy(ROOM).add(v3(-17, 20, 10)); side.receiveShadow = true; W.room.add(side);
    const loader = new GLTFLoader(), op = '/web/assets/pfkits/openplan/';
    const put = async (k, x, z, ry = 0, s = 1) => { try { const g = await loader.loadAsync(op + k + '.glb'); g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); g.scene.scale.setScalar(S * s); g.scene.position.copy(ROOM).add(v3(x, 0, z)); g.scene.rotation.y = ry; W.room.add(g.scene); } catch (e) { console.warn('openplan', k, e.message); } };
    await Promise.all([put('living-sofa', -9, -7.5, 0), put('floor-lamp', -14, -8.5), put('framed-art', 6, -10.6, 0), put('floor-houseplant', 12, -8), put('wool-rug', 0, 0), put('side-table', 9.5, -8)]);
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1)); void sl;
  }
  { const g = await new GLTFLoader().loadAsync('/web/assets/polyfork/santa-base.glb');
    W.santa = g.scene; W.santa.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; } if (/attach-lefthand-mesh/.test(o.name)) o.visible = false; });
    W.santa.scale.setScalar(S); W.santa.position.copy(ROOM); W.santa.rotation.y = 0.25; scene.add(W.santa);
    W.sb = {}; W.sb0 = {}; W.santa.traverse((o) => { if (o.isBone && ['LeftArm', 'RightArm', 'Head'].includes(o.name)) { W.sb[o.name] = o; W.sb0[o.name] = { z: o.rotation.z }; } });
    const bb = new THREE.Box3().setFromObject(W.santa); console.warn('santa', JSON.stringify(bb.min.toArray().map((x) => +x.toFixed(1))), JSON.stringify(bb.max.toArray().map((x) => +x.toFixed(1)))); }
  W.foil = foilSleeve([[0, 1.15], [1.2, 1.2], [2.2, 1.55], [3.1, 1.75], [3.8, 1.6], [4.4, 1.25], [4.9, 1.0], [5.15, 0.9]]);
  W.foil.position.copy(ROOM); scene.add(W.foil);
  W.roll = foilRoll(); scene.add(W.roll);
  W.sparks = burst(scene, { count: 70, color: '#ffffff', spread: 3.2, height: 5, dur: 1.0, bright: 2.6, pos: ROOM.clone(), seed: 7 }); W.sparks.fire(T.foil + 0.3);

  // ---- the grey city plaza (F/G): paving, a pedestal, towers ----
  W.plaza = new THREE.Group(); scene.add(W.plaza);
  { const pav = new THREE.Mesh(new THREE.PlaneGeometry(500, 500), new THREE.MeshStandardMaterial({ color: '#b9b4aa', roughness: 0.85 })); pav.rotation.x = -Math.PI / 2; pav.position.copy(PLAZA).add(v3(0, 0.02, 0)); pav.receiveShadow = true; W.plaza.add(pav);
    const stone = new THREE.MeshStandardMaterial({ color: '#d9d3c6', roughness: 0.8 });
    for (let i = 0; i < 3; i++) { const st = new THREE.Mesh(new THREE.BoxGeometry(11 - i * 2.4, 0.55, 11 - i * 2.4), stone); st.position.copy(PLAZA).add(v3(0, 0.28 + i * 0.55, 0)); st.castShadow = st.receiveShadow = true; W.plaza.add(st); }
    TOWERS.forEach((id, i) => { for (let k = 0; k < 3; k++) pf(id, { parent: W.plaza, x: PLAZA.x - 120 + i * 70 + k * 35, z: PLAZA.z - 150 - (k % 2) * 60, ry: k * 0.6, s: 1.0 }); });
    for (let i = 0; i < 8; i++) pf(TREE_PF, { parent: W.plaza, x: PLAZA.x - 70 + i * 20, z: PLAZA.z - 34 - (i % 2) * 6, s: 1.0 }); }
  W.statueC = PLAZA.clone().add(v3(0, 1.65, 0));
  W.hugP = W.statueC.clone().add(v3(0.6, 0, 2.2));
  W.statRig = new THREE.Group(); scene.add(W.statRig);

  // ---- the roller coaster (H) ----
  W.rideSet = new THREE.Group(); scene.add(W.rideSet);
  { const pav = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: '#8fc06a', roughness: 0.95 })); pav.rotation.x = -Math.PI / 2; pav.position.copy(RIDE).add(v3(0, 0.03, 0)); pav.receiveShadow = true; W.rideSet.add(pav);
    TOWERS.forEach((id, i) => pf(id, { parent: W.rideSet, x: RIDE.x - 60 + i * 90, z: RIDE.z - 260, s: 1.2 })); }
  W.track = coaster({ scale: 1.6 }); W.track.position.copy(RIDE); W.rideSet.add(W.track);
  W.ccar = coasterCar({ color: '#2f7de0' }); scene.add(W.ccar);
  { // ride: from the top of the first hill (u at x ~ -12) through the loop by the cut to I
    const find = (fn) => { let best = 0, bv = 1e9; for (let i = 0; i < 600; i++) { const u = i / 600, p = W.track.curve.getPointAt(u); const v = fn(p); if (v < bv) { bv = v; best = u; } } return best; };
    const uTop = find((p) => Math.hypot(p.x / 1.6 + 12, p.y / 1.6 - 22) + (p.z > 1 ? 99 : 0)), uOut = find((p) => Math.hypot(p.x / 1.6 - 30, p.y / 1.6 - 3, p.z / 1.6 - 6.4));
    const t0 = T.takes - 0.2, t1 = T.you2;
    W.rideU = (t) => { const k = clamp((t - t0) / (t1 - t0)); return uTop + (uOut - uTop) * (0.18 * k + 0.82 * k * k); };
    console.warn('ride u', uTop.toFixed(3), uOut.toFixed(3));
  }
  W.trail = weaponTrail({ color: '#ffe48a', n: 10, fullSpeed: 40, minSpeed: 8 }); scene.add(W.trail);

  // ---- the cast ----
  U.skinGlow = 0.12;
  const mk = (avatar, o = {}) => { const c = makeCharacter({ avatar, alti: true, caustic: false, scale: QS * (o.sc ?? 1) }); c.sc = o.sc ?? 1; scene.add(c.root); c.root.traverse((x) => { if (x.isMesh) x.castShadow = true; }); jointify(c); c.m = measure(c); return c; };
  W.jake = mk(JAKE); W.mini = mk(JAKE, { sc: 0.34 }); W.nb = mk(NEIGH); W.crowd = CROWD.map((a) => mk(a));
  W.stat = mk(STAT, { sc: 1.45 }); W.statRig.add(W.stat.root);
  U.skinGlow = 0.1;
  const VERD = (r, g, b) => { const v = clamp(0.45 + lum(r, g, b) * 1.1, 0.45, 1.25); return [86 * v, 168 * v, 146 * v]; };
  await retex(W.stat, () => VERD);
  W.lib = libertyProps('#58a892'); [W.lib.crown, W.lib.torch, W.lib.tablet].forEach((o) => W.statRig.add(o));
  { rs(W.jake); W.jake.root.position.set(0, 0, 0); W.jake.root.rotation.y = 0; W.jake.root.updateMatrixWorld(true); W.sx = Math.sign(W.jake.arms[0].getWorldPosition(v3()).x) || 1; }

  W.smoke = smoke(scene, 160); W.bub = bubbles(160); scene.add(W.bub);
  W.shots = shots();
  W.pl = installPonlai(ctx, { fog: { density: 0.0016, falloff: 0.02, base: 0 }, key: 0.24, strength: 0.4, minEx: 0.8, maxEx: 1.3, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  W.cm.keep(W.car).keep(W.roofCheese).keep(W.statRig).keep(W.book);
  W.afx = installActionFX(ctx);
  console.warn('T', JSON.stringify(T), 'shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__ep731 = { W, THREE, ctx, T };
  return expose(ctx, renderAt, T.and2 + 1.0, T);
}
