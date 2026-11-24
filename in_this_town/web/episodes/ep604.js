// Ghost Stories Around the World 04: "The Passenger in White" (Philippines; a fictional adaptation of the White Lady of
// Balete Drive). ~27 s, 9:16. Script and brief: video-farm stories/ghost_stories_world/PROMPT.md (video 4), 04_script.md.
// A taxi driver's rearview mirror shows a woman in white on his back seat; the seat is empty. He had stopped for her under a
// balete tree and she vanished before he could unlock the door. The mirror fogs, she asks him to keep driving, she leans in;
// he turns, and she is sitting beside him, perfectly still: "You missed my stop."
// The mirror is a real mirror pass (engine/nightglass.js, used as it is): the cabin is posed once as the reflection sees it
// (her on the back seat) and once as it is (the seat empty). The car is fixed at the origin; the road scrolls past.
// The whole set (car + road) sits in `root`, turned so the mirror's glass faces world +z, which is how nightGlass is built.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, NIGHT } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { model } from '../engine/library.js';
import { taxi, baleteRoad, fogPane, CAR, ROAD } from '../engine/taxi604.js';
import { nightGlass, seaSky, loadPlate } from '../engine/nightglass.js';
import { installPonlai } from '../engine/ponlook.js';

let ctx, L, EV;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const QS = 0.93;
const DRV = Q.get('drv') || 'farm_jake_blue', LADY = Q.get('lady') || 'farm_charlotte';
const KEYI = parseFloat(Q.get('key') || '1'), LAMPI = parseFloat(Q.get('lampi') || '1');
const ENV = { ...NIGHT, ...P({ top: '#05070d', horizon: '#0b1015', haze: '#080b10', sunColor: '#a7b9e8', hemiSky: '#2c3b5a', hemiGround: '#141812' }),
  sunDir: v3(0.25, 0.9, -0.35), sunI: 0.9, sunDisc: 0, hemiI: 0.55, amb: 0.2, envI: 0.18, exposure: 1.05, bloom: 0.0, vig: 0, saturation: 1.08, contrast: 1.0,
  clarity: 0.25, bounce: 0, fogNear: 90, fogFar: 520, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (from Episodes 401 / 501) ----
const _DOWN = new THREE.Vector3(0, -1, 0), _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * QS, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme }); }
const talk = (i, t) => (t > L(i).start && t < L(i).end ? visemeAt(L(i).text, L(i).start, L(i).end, t) : undefined);
// look at a WORLD point
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
// two-bone arm: the end of the forearm to the WORLD point T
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
const LW = (v) => W.root.localToWorld(v.clone());   // the set's frame -> world
const CW = (v) => W.car.localToWorld(v.clone());    // the car's frame -> world

// the library balete stands on its side (its file is z-up): stand it up, trunk on the origin, base on the ground
function balete() {
  const m = model('ph_balete'), g = new THREE.Group(); m.rotation.x = -Math.PI / 2; g.add(m); g.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(m); m.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2);
  return g;
}
// ---- the timeline ----
const V0 = 40;   // cruising speed, studs a second
function events() {
  const s = (i) => L(i).start, e = (i) => L(i).end;
  const brake = s(2) + 0.55, stop = s(3) - 0.35;           // he sees her, brakes, stops beside her
  const lockT = e(3) + 0.35;                                // his hand goes to the lock
  const vanish = s(4) + 0.75;                               // a lamp blinks and she is gone
  const go = s(5) - 0.9, cruise = go + 2.6;                 // pulling away again
  const fog0 = s(5) - 0.7, fog1 = e(5) + 1.2;               // the mirror fogs
  const check = s(6) - 0.35, checkBack = e(6) + 0.45;       // he twists round to the back seat
  const lean0 = e(6) + 0.55, lean1 = s(7) + 1.2;            // in the glass she leans in between the seats
  const turn0 = e(7) + 0.45, turn1 = s(8) - 0.25;           // he turns, slowly, to the seat beside him
  const end = e(8) + 0.45;
  return { brake, stop, lockT, vanish, go, cruise, fog0, fog1, check, checkBack, lean0, lean1, turn0, turn1, end };
}
// the road under the car: cruise, brake to a stop, wait, pull away (pure function of t)
function scrollAt(t) {
  const E = EV, Tb = E.stop - E.brake, Ta = E.cruise - E.go;
  if (t < E.brake) return V0 * t;
  const sb = V0 * E.brake;
  if (t < E.stop) { const u = t - E.brake; return sb + V0 * u - V0 * u * u / (2 * Tb); }
  const ss = sb + V0 * Tb / 2;
  if (t < E.go) return ss;
  if (t < E.cruise) { const u = t - E.go; return ss + V0 * u * u / (2 * Ta); }
  return ss + V0 * Ta / 2 + V0 * (t - E.cruise);
}
const speedAt = (t) => (scrollAt(t + 0.01) - scrollAt(t - 0.01)) / 0.02;

// ---- the cast ----
const G = {};
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const bx = new THREE.Box3(); c.arms[0].traverse((o) => { if (o.isMesh) bx.expandByObject(o); });
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  return { armT: (bx.max.x - bx.min.x) / 2, legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS, thigh: c.J.thigh * QS, shin: c.J.shin * QS };
}
// seated in the car (car frame: seat = the cushion's hip point); facing the car's front (-z)
function sit(c, seat, t, o = {}) {
  const m = c.m;
  rs(c); c.root.visible = true; c.root.position.set(seat.x, 0, seat.z + (o.dz || 0)); c.root.rotation.y = Math.PI;
  c.hips.position.y = (seat.y + m.legT) / QS;
  const th = -1.38, kn = o.knee ?? 1.05;
  c.legs.forEach((l) => { l.rotation.x = th; }); c.knee.forEach((k) => { k.rotation.x = kn; });
  c.torso.rotation.x = (o.lean ?? -0.12) + (o.breathe === false ? 0 : Math.sin(t * 1.7) * 0.008);
}
// retexture baked avatar maps: rule(src) -> fn(r, g, b) => [r, g, b] | null
async function retex(c, rule) {
  const seen = new Set(), jobs = [];
  c.root.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (seen.has(m) || !m.map) continue; seen.add(m);
    jobs.push((async () => {
      for (let i = 0; i < 400 && !(m.map.image && m.map.image.complete && m.map.image.naturalWidth); i++) await new Promise((r) => setTimeout(r, 15));
      const im = m.map.image, src = im.currentSrc || im.src || ''; const fn = rule(src); if (!fn) return;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
      for (let i = 0; i < a.length; i += 4) { const r = fn(a[i], a[i + 1], a[i + 2]); if (r) { a[i] = r[0]; a[i + 1] = r[1]; a[i + 2] = r[2]; } }
      g.putImageData(d, 0, 0);
      const t2 = new THREE.CanvasTexture(cv); t2.colorSpace = m.map.colorSpace; t2.flipY = m.map.flipY; t2.wrapS = m.map.wrapS; t2.wrapT = m.map.wrapT; t2.anisotropy = 8; m.map = t2; m.needsUpdate = true;
    })()); } });
  await Promise.all(jobs);
}
const lum = (r, g, b) => (0.3 * r + 0.59 * g + 0.11 * b) / 255;
const isSkin = (r, g, b) => r > 120 && r > g * 1.08 && g > b * 1.02 && r - b > 30;
// the white dress: a long skirt for standing, a lap and a fall for sitting (on the hips, in the avatar's own units)
function dress(c) {
  const cloth = new THREE.MeshStandardMaterial({ color: '#f2f4f6', roughness: 0.85, emissive: '#dfe6ee', emissiveIntensity: 0.2 });
  const hw = 1.12;
  const stand = new THREE.Group();
  { const g = new THREE.CylinderGeometry(hw * 1.02, hw * 1.42, 2.15, 28, 6, true); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)); const k = (1.075 - y) / 2.15; p.setX(i, p.getX(i) * (1 + 0.05 * Math.sin(a * 7) * k)); p.setZ(i, p.getZ(i) * 0.82 * (1 + 0.05 * Math.sin(a * 7) * k)); }
    g.computeVertexNormals(); const m = new THREE.Mesh(g, cloth); m.material.side = THREE.DoubleSide; m.position.y = -0.9; stand.add(m); }
  const sitG = new THREE.Group();
  { const lap = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.1, 1.12, 2.05), cloth); lap.position.set(0, 0.0, 0.92); sitG.add(lap);
    const fall = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.12, 1.85, 1.0), cloth); fall.position.set(0, -0.86, 1.62); fall.rotation.x = -0.08; sitG.add(fall);
    const back = new THREE.Mesh(new THREE.BoxGeometry(hw * 2 + 0.08, 0.7, 1.15), cloth); back.position.set(0, 0.05, -0.05); sitG.add(back); }
  for (const g of [stand, sitG]) g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.layers.enable(1); } });
  c.hips.add(stand); c.hips.add(sitG);
  c.dress = { stand, sit: sitG, set(mode) { stand.visible = mode === 'stand'; sitG.visible = mode === 'sit'; } };
}

// ---- poses ----
// the driver at the wheel; o: { look (world), lookK, fc, say, turnBack (0..1 twisting to the back seat), lean, side (0..1 leaning to the right window), hand (0..1 right hand to the lock) }
function poseDriver(c, t, o = {}) {
  const car = W.car;
  sit(c, car.seat.driver, t, { lean: -0.1 + (o.lean || 0) });
  const tb = o.turnBack || 0, sd = o.side || 0;
  c.torso.rotation.y = -0.75 * tb - 0.18 * sd; c.torso.rotation.z = -0.12 * sd; c.torso.rotation.x += 0.12 * sd;
  car.updateMatrixWorld(true);
  // hands at ten to two on the rim (local to the wheel), unless turned or reaching
  const rimL = CW(v3(-1.95, 4.05, -1.95).add(v3(-0.82, 0.42, 0).applyEuler(car.wheel.rotation)));
  const rimR = CW(v3(-1.95, 4.05, -1.95).add(v3(0.82, 0.42, 0).applyEuler(car.wheel.rotation)));
  let R = rimR, Lh = rimL;
  if (o.side) R = lp3(R, CW(v3(-0.5, 3.1, -0.9)), clamp(o.side * 1.6));
  if (tb > 0) R = rimR;                      // his right hand on the seat back beside him as he twists
  if (o.hand) R = lp3(R, CW(v3(-0.55, 3.0, -1.6)), o.hand);                   // the door's lock button (his door panel)
  reach(c, 0, R, CW(v3(0.5, -1, 0.6)).sub(CW(v3(0, 0, 0))));
  reach(c, 1, Lh, CW(v3(-0.5, -1, 0.6)).sub(CW(v3(0, 0, 0))));
  if (o.look) lookAtP(c, o.look, o.lookK ?? 1, 1.45);
  face(c, o.fc || 'neutral', t, 0.4, { viseme: o.say, noBlink: o.noBlink });
}
// her, seated (car frame seat), perfectly still unless leaning
function poseLady(c, seat, t, o = {}) {
  sit(c, seat, t, { lean: o.lean ?? -0.06, breathe: false, knee: 1.1, dz: o.dz || 0 });
  c.dress.set('sit');
  W.car.updateMatrixWorld(true);
  const lap = CW(v3(seat.x, seat.y + 0.75, seat.z - 1.45));
  reach(c, 0, lap.clone().add(CW(v3(0.35, 0, 0)).sub(CW(v3(0, 0, 0)))), CW(v3(0.4, -1, 0.2)).sub(CW(v3(0, 0, 0))));
  reach(c, 1, lap.clone().add(CW(v3(-0.35, 0, 0)).sub(CW(v3(0, 0, 0)))), CW(v3(-0.4, -1, 0.2)).sub(CW(v3(0, 0, 0))));
  if (o.look) lookAtP(c, o.look, 1, 1.0); else { c.neck.rotation.set(o.headX || 0, o.headY || 0, 0); }
  face(c, 'neutral', t, 0, { noBlink: true });
}
// her, standing under the tree at the roadside, one hand up; in the road segment's frame
function poseRoadside(c, t, raise) {
  rs(c); c.root.visible = true; c.dress.set('stand');
  c.root.position.copy(W.ladySpot); c.root.rotation.y = -Math.PI / 2;    // facing the road (-x)
  c.root.updateMatrixWorld(true);
  // her left hand (on the side the taxi comes from) goes up, clear of her face
  const sh = c.arms[1].getWorldPosition(v3());
  const up = sh.clone().add(LW(v3(-0.7, 1.5, 0.9)).sub(LW(v3(0, 0, 0))));
  if (raise > 0) reach(c, 1, lp3(sh.clone().add(LW(v3(0, -1.6, 0.1)).sub(LW(v3(0, 0, 0)))), up, raise), LW(v3(-0.3, -0.4, 1)).sub(LW(v3(0, 0, 0))));
  face(c, 'neutral', t, 0, { noBlink: true });
}

function roadAt(t) {
  const E = EV;
  W.road.set(scrollAt(t));
  W.road.position.x = -3.2 * smooth(E.brake, E.stop, t) * (1 - smooth(E.go, E.cruise, t));   // pulled over to the kerb
}
// ---- one pass of the world: 'real' (as it is) or 'refl' (as the mirror has it) ----
function stage(t, who, shot) {
  const E = EV, c = W.drv, g = W.lady, refl = who === 'refl';
  // the road
  roadAt(t);
  const v = speedAt(t);
  W.car.update(t, { spin: scrollAt(t) / CAR.wheelR, steer: 0.06 * Math.sin(t * 0.37) + (-0.25 * (smooth(E.brake, E.brake + 0.6, t) - smooth(E.stop - 0.5, E.stop, t))), brake: clamp(1 - v / V0) * (t > E.brake && t < E.go + 0.3 ? 1 : 0) });
  // the driver
  const at = (k) => k;   // (readability)
  let dv = { fc: 'neutral', look: CW(v3(-1.95, 5.0, -30)), lookK: 0.9 };
  if (t > E.brake - 0.6 && t < E.lockT + 1.6) { dv.look = W.ladyHead(); dv.lookK = 1; dv.fc = t < E.stop ? 'curious' : 'neutral'; }
  if (t > L(3).start - 0.3 && t < L(3).end + 0.2) { dv.side = 0.6 * smooth(L(3).start - 0.4, L(3).start, t); dv.say = talk(3, t); dv.fc = 'neutral'; }
  if (t > E.lockT - 0.2 && t < E.vanish + 1.0) { dv.hand = smooth(E.lockT, E.lockT + 0.4, t) * (1 - smooth(E.vanish + 0.4, E.vanish + 0.9, t)); dv.side = 0.4 * (1 - smooth(E.vanish + 0.3, E.vanish + 0.9, t)); }
  if (t > E.vanish) { dv.fc = 'surprised'; dv.noBlink = t < E.vanish + 1.2; }
  if (t > E.go - 0.2) { dv.look = CW(v3(-1.95, 5.0, -30)); dv.fc = 'nervous'; }
  if (t > E.fog0 + 0.4 && t < E.check) { dv.look = CW(v3(W.car.mirror.c.x, W.car.mirror.c.y, W.car.mirror.c.z)); dv.lookK = 0.8; dv.fc = t > L(5).start + 0.3 ? 'scared' : 'nervous'; }
  if (t > E.check - 0.1 && t < E.checkBack + 0.6) { const k = smooth(E.check, E.check + 0.45, t) * (1 - smooth(E.checkBack, E.checkBack + 0.5, t)); dv.turnBack = k; dv.look = lp3(CW(v3(-1.95, 5.0, -30)), CW(v3(1.5, 4.0, 5.5)), k); dv.fc = 'scared'; dv.say = talk(6, t); }
  if (t > E.checkBack + 0.4) { dv.look = CW(W.car.mirror.c); dv.lookK = 0.85; dv.fc = 'scared'; }
  if (t > E.turn0) { const k = easeInOut(clamp((t - E.turn0) / (E.turn1 - E.turn0))); dv.look = lp3(CW(W.car.mirror.c), W.passHead, k); dv.lookK = 1; dv.fc = t > E.turn1 - 0.2 ? 'scared' : 'nervous'; dv.noBlink = t > E.turn1 - 0.3; }
  poseDriver(c, t, dv);
  // her
  const inCar = t > E.go - 0.3;
  g.root.visible = false;
  if (refl && shot === 'open') {
    poseLady(g, W.reflSeatAt(0), t, { lean: -0.06 });      // the cold open: she is already in the glass
  } else if (!inCar) {
    if (t < E.vanish) { poseRoadside(g, t, smooth(E.brake - 1.6, E.brake - 0.8, t) * (1 - smooth(E.stop + 0.8, E.stop + 1.5, t))); }
  } else if (refl) {
    // in the glass she is on the back seat; then she leans in between the front seats; then the seat is empty
    if (t < E.turn0 + 0.3) {
      const k = smooth(E.lean0, E.lean1, t);
      const seat = W.reflSeatAt(k);
      poseLady(g, seat, t, { lean: lerp(-0.06, 0.4, k), dz: -1.0 * k, headX: -0.3 * k, headY: 0 });
    }
  } else if (t > E.turn1 - 1.0 && shot === 'reveal') {
    poseLady(g, W.car.seat.pass, t, { lean: -0.06, headX: 0, headY: 0 });   // beside him, staring ahead, perfectly still
  }
  W.scene.updateMatrixWorld(true);
}

// ---- shots (positions in the set's frame: x across, z along the road, car at the origin facing -z) ----
function shots() {
  const s = (i) => L(i).start, e = (i) => L(i).end, E = EV, Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const C = (x, y, z) => W.car.position.clone().add(v3(x, y, z).applyAxisAngle(v3(0, 1, 0), W.car.rotation.y));   // car frame -> set frame
  const M = W.car.mirror.c;
  // 1: from the parcel shelf: the mirror at the top (her face in it), the empty back seat at the bottom
  add('open', 0, (u) => ({ pos: lp3(C(0.75, 5.7, 1.6), C(0.7, 5.68, 1.25), u), look: C(M.x - 0.05, M.y - 0.05, M.z), fov: 26 }));
  // 1b: from outside her window: the seat she sits on in the glass is empty
  add('empty', s(0) + 1.22, (u) => ({ pos: lp3(C(2.2, 5.0, 4.3), C(2.0, 4.95, 4.4), u), look: C(-1.9, 3.4, 5.1), fov: 60 }));
  // 2: the road: high behind the taxi, under the balete canopy
  add('road', s(1) - 0.12, (u) => ({ pos: lp3(C(-3, 9, 32), C(-2, 8.5, 26), u), look: C(0, 6.5, -40), fov: 54 }));
  // 3: through the windscreen: her under the tree ahead, one hand up
  add('ahead', s(2) - 0.1, (u) => { const p = W.ladySpotSet(); return { pos: lp3(p.clone().add(v3(-3.0, 3.5, -22)), p.clone().add(v3(-3.0, 3.6, -20)), u), look: p.clone().add(v3(0, 4.5, 6)), fov: 34 }; });
  // 4: her, at the roadside, as the taxi pulls up
  add('her', E.brake + 0.85, (u) => { const p = W.ladySpotSet(); return { pos: lp3(p.clone().add(v3(-6.5, 4.4, -6.5)), p.clone().add(v3(-6.0, 4.4, -5.8)), u), look: p.clone().add(v3(0, 4.0, 1.5)), fov: 42 }; });
  // 5: he leans over and calls out of the passenger window
  add('call', s(3) - 0.3, (u) => ({ pos: lp3(C(6.4, 5.3, -0.2), C(6.1, 5.25, -0.1), u), look: C(-1.8, 4.9, 0.4), fov: 40 }));
  // 6: past his shoulder to the rear window on her side: she stands by the closed door; the lock; then she is gone
  add('door', e(3) + 0.2, (u) => { const p = W.ladySpotSet(); return { pos: lp3(p.clone().add(v3(3.5, 5.0, 17)), p.clone().add(v3(3.2, 5.0, 15.5)), u), look: p.clone().add(v3(-3.5, 3.6, -2)), fov: 46 }; });
  // 7: moving again: the mirror, close, from his eyes; it fogs
  add('mirror', E.go + 0.3, (u) => ({ pos: lp3(C(0.4, 5.3, 1.8), C(0.35, 5.32, 1.5), u), look: C(M.x, M.y - 0.32, M.z), fov: 44 }));
  // 8: he twists round: from the back seat, him and the empty seat
  add('check', E.check - 0.2, (u) => ({ pos: lp3(C(2.3, 5.1, 4.0), C(2.15, 5.05, 4.2), u), look: C(-1.6, 3.6, 4.4), fov: 62 }));
  // 9: the mirror again: she leans in
  add('lean', E.lean0 - 0.15, (u) => ({ pos: lp3(C(0.4, 5.3, 1.6), C(0.32, 5.33, 1.2), u), look: C(M.x, M.y - 0.3, M.z), fov: 40 }));
  // 10: his face as he turns to the seat beside him
  add('turn', E.turn0 - 0.1, (u) => ({ pos: lp3(C(-1.2, 5.3, -6.8), C(-1.25, 5.3, -6.4), u), look: C(-1.95, 5.1, 0.7), fov: 34 }));
  // 11: through the windscreen: both of them; she stares straight ahead, perfectly still
  add('reveal', E.turn1 - 0.05, (u) => ({ pos: lp3(C(0.9, 5.9, -10.6), C(0.9, 5.9, -9.8), u), look: C(0.7, 5.25, 0.7), fov: 48 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}
const INSIDE = new Set(['open', 'empty', 'ahead', 'call', 'door', 'mirror', 'check', 'lean', 'turn']);

// the street lamps near the car get the moving lights (the rest are just lit heads)
function lampLights(t) {
  const near = W.road.lamps.map((l) => ({ l, z: W.road.lampZ(l) })).filter((x) => x.z > -160 && x.z < 120).sort((a, b) => Math.abs(a.z) - Math.abs(b.z));
  W.lampL.forEach((p, i) => { const n = near[i]; if (!n) { p.intensity = 0; return; } p.position.set(n.l.x + W.road.position.x, n.l.y, n.z); p.intensity = p.userData.I * LAMPI; });
}

function renderAt(t) {
  const E = EV;
  roadAt(t);                                  // the shots aim at her spot on the road: place the road first
  let sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  if (ctx.thumbMode) sh = shotAt(W.shots, 0.5);
  const name = sh.name;
  sh = { ...sh, pos: LW(sh.pos), look: LW(sh.look) };
  applyEnv(ctx, ENV);
  lampLights(t);
  // the lamp over her blinks once when she goes
  const blink = t > E.vanish - 0.08 && t < E.vanish + 0.12;
  W.treeLamp.intensity = blink ? 0 : W.treeLamp.userData.I;
  W.key.intensity = W.key.userData.I * KEYI * (INSIDE.has(name) ? 1 : 0.4);
  W.ghostKey.intensity = name === 'reveal' || name === 'turn' ? W.ghostKey.userData.I : 0;
  // the mirror: fog, and the pass that fills it
  const fk = smooth(E.fog0, E.fog1, t) * (1 - 0.85 * smooth(E.lean0 - 0.4, E.lean0 + 0.3, t));
  W.fog.set(fk * 0.72, t);
  W.camNow = sh.pos;
  const seen = W.glass.inView(sh.pos, sh.look, sh.fov);
  if (seen) {
    stage(t, 'refl', name);
    ctx.renderer.clippingPlanes = [W.clip];
    W.glass.capture(sh.pos, sh.look, sh.fov, [W.fog, ...W.car.glassMeshes], 0.0);
    ctx.renderer.clippingPlanes = [];
  } else W.glass.capture(sh.pos, sh.look, sh.fov);
  stage(t, 'real', name);
  W.fog.visible = W.glass.mesh.visible;
  ctx.scene.updateMatrixWorld(true);
  frame(ctx, t, sh, { steady: true, shake: 0, shadowSpan: INSIDE.has(name) ? 40 : 120, shadows: true, captionsOff: E.end });
  return name;
}

export async function setup() {
  ctx = await initStage('ep604', { look: 'pro', avatars: [DRV, LADY], models: ['ph_balete'] }); L = ctx.L;
  EV = events();
  const { scene, camera } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.08; camera.updateProjectionMatrix();
  ctx.renderer.localClippingEnabled = false;
  for (const c of ctx.TL.captions) { const ln = ctx.TL.lines.find((l) => c.start >= l.start - 0.02 && c.start < l.end); if (ln) c.end = Math.min(c.end, ln.end + 0.25); }
  await loadAlti(['neutral', 'nervous', 'scared', 'surprised', 'curious', 'shocked', 'blink']);
  // the set: car + road in one frame, turned so the mirror faces world +z
  W.root = new THREE.Group(); scene.add(W.root);
  W.car = taxi(); W.car.position.set(ROAD.W / 4 - 2, 0, 0); W.root.add(W.car);
  W.road = baleteRoad({ tree: balete }); W.root.add(W.road);
  // her tree: a balete right at the kerb where she waits, and a lamp over it
  // (she stands in the road segment's frame, so she slides past with it; the stop puts her beside the rear door)
  // cast
  U.skinGlow = 0.12;
  const c = makeCharacter({ avatar: DRV, alti: true, skin: '#c98e62', caustic: false, scale: QS });
  W.car.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.layers.enable(1); } }); jointify(c); c.ud = {}; W.drv = c; c.m = measure(c);
  U.skinGlow = 0.32;
  const g = makeCharacter({ avatar: LADY, alti: true, skin: '#e6e1da', caustic: false, scale: QS });
  W.car.add(g.root); g.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.layers.enable(1); } }); jointify(g); g.ud = {}; W.lady = g; g.m = measure(g);
  U.skinGlow = 0.1;
  dress(g);
  await retex(g, (src) => /Hair/i.test(src) ? (r, gg, b) => { const v = lum(r, gg, b); return [18 + 60 * v, 16 + 52 * v, 16 + 48 * v]; }
    : /Torso|UpperArm|LowerArm|UpperLeg|LowerLeg|Foot/.test(src) ? (r, gg, b) => isSkin(r, gg, b) ? null : (() => { const v = clamp(lum(r, gg, b) * 1.4 + 0.62, 0, 1); return [232 * v, 230 * v, 226 * v]; })() : null);
  await retex(c, (src) => /Hair/i.test(src) ? (r, gg, b) => { const v = lum(r, gg, b); return [14 + 50 * v, 13 + 45 * v, 14 + 44 * v]; } : null);
  // her spot at the roadside: in the road segment, at the stop she is beside the rear door
  {
    const Tb = EV.stop - EV.brake, ss = V0 * EV.brake + V0 * Tb / 2;
    const zRel = W.car.position.z + 5.6;                     // beside the rear door
    const zSeg = zRel - (((ss % ROAD.LEN) + ROAD.LEN) % ROAD.LEN);
    const xSeg = ROAD.W / 2 + 4.4;
    W.ladySpotSeg = v3(xSeg, 0.45, zSeg);
    const anchor = new THREE.Object3D(); anchor.position.copy(W.ladySpotSeg); W.road.seg.add(anchor);
    // a balete over her and a lamp on it
    const t0 = balete(); const bb = new THREE.Box3().setFromObject(t0); t0.scale.multiplyScalar(88 / (bb.max.y - bb.min.y)); t0.rotation.y = 2.1; t0.position.set(xSeg + 9, 0, zSeg - 4); W.road.seg.add(t0);
    W.treeLamp = new THREE.PointLight('#ffb867', 520, 60, 1.6); W.treeLamp.userData.I = 520; W.treeLamp.position.set(xSeg - 3, 15, zSeg + 3); W.road.seg.add(W.treeLamp);
    W.ladyAnchor = anchor;
  }
  // she is parented to the car for the seated passes; for the roadside she follows the anchor (set each frame)
  W.ladySpot = v3();
  Object.defineProperty(W, 'ladySpot', { get: () => { W.scene.updateMatrixWorld(true); const p = W.ladyAnchor.getWorldPosition(v3()); return W.car.worldToLocal(p); } });
  W.ladySpotSet = () => { W.scene.updateMatrixWorld(true); return W.root.worldToLocal(W.ladyAnchor.getWorldPosition(v3())); };
  W.ladyHead = () => { W.scene.updateMatrixWorld(true); return W.ladyAnchor.getWorldPosition(v3()).add(LW(v3(0, 5.2, 0)).sub(LW(v3(0, 0, 0)))); };
  // the mirror: the set is turned so its glass faces world +z; it aims halfway between his eyes and the back seat
  {
    sit(c, W.car.seat.driver, 0); W.car.updateMatrixWorld(true);
    const eyeL = W.car.worldToLocal(H(c)), M = W.car.mirror.c, back = v3(W.car.seat.backR.x - 0.4, 5.3, W.car.seat.backR.z);
    const n = eyeL.clone().sub(M).setY(0).normalize().add(back.clone().sub(M).setY(0).normalize()).normalize();
    const phi = Q.get('phi') ? parseFloat(Q.get('phi')) * Math.PI / 180 : 0;   // the glass faces straight back: from the middle of the back seat, you meet her eyes
    W.root.rotation.y = -phi; W.car.mirrorHousing.rotation.y = phi;
    scene.updateMatrixWorld(true);
    const Mw = W.car.localToWorld(M.clone()), mw = W.car.mirror.w, mh = W.car.mirror.h;
    W.glass = nightGlass(ctx, { x0: Mw.x - mw / 2, x1: Mw.x + mw / 2, y0: Mw.y - mh / 2, y1: Mw.y + mh / 2, z: Mw.z, gain: 0.92, through: 0.0, tint: '#f2f4f6' });
    W.glass.U.sheen.value = 0.004;
    W.fog = fogPane(mw, mh); W.fog.position.set(Mw.x, Mw.y, Mw.z + 0.012); scene.add(W.fog);
    W.clip = new THREE.Plane(v3(0, 0, 1), -(Mw.z + 0.002));
    W.mirrorW = Mw;
    console.warn('mirror', JSON.stringify({ phi: +(phi * 180 / Math.PI).toFixed(1), Mw: Mw.toArray().map((x) => +x.toFixed(2)), eye: eyeL.toArray().map((x) => +x.toFixed(2)) }));
  }
  // where she sits in the glass, per shot (the mirror sees a different part of the seat from each camera)
  W.reflSeat = { open: v3(-1.4, CAR.cush, W.car.seat.backL.z), mirror: W.car.seat.backR, lean: v3(0.9, CAR.cush, W.car.seat.backR.z), check: W.car.seat.backR };
  W.passHead = CW(v3(1.95, 5.0, 0.6));
  // where she sits in the glass: on the back seat, on the line the mirror's centre sees from this camera (set per frame)
  W.reflSeatAt = (k) => {
    const cam = W.camNow, Mw = W.mirrorW; if (!cam) return W.car.seat.backR;
    const pr = v3(cam.x, cam.y, 2 * Mw.z - cam.z), dir = Mw.clone().sub(pr).normalize();
    const zh = CW(v3(0, 5.2, W.car.seat.backR.z - 1.3 * k)).z, sN = (zh - Mw.z) / dir.z, hit = W.car.worldToLocal(Mw.clone().addScaledVector(dir, sN));
    return v3(clamp(hit.x, -2.3, 2.3), CAR.cush, W.car.seat.backR.z);
  };
  // light: the moon (the stage's sun), the sodium lamps (moving), a soft cool key inside, the ghost's own pale key for the end
  W.lampL = [0, 1, 2, 3].map(() => { const p = new THREE.PointLight('#ffb064', 0, 90, 1.5); p.userData.I = 170; W.root.add(p); return p; });
  W.key = new THREE.SpotLight('#b9c8e6', 26, 30, 0.9, 0.9, 1.2); W.key.userData.I = 26; W.key.position.copy(v3(0.5, 12, -9)); W.car.add(W.key);
  { const tg = new THREE.Object3D(); tg.position.set(0, 4.5, 1.5); W.car.add(tg); W.key.target = tg; }
  W.backFill = new THREE.PointLight('#9fb4d6', 16, 8, 1.4); W.backFill.position.set(-0.8, 4.6, 3.3); W.car.add(W.backFill);
  W.ghostKey = new THREE.SpotLight('#d6e2f0', 18, 16, 0.5, 0.8, 1.3); W.ghostKey.userData.I = 18; W.ghostKey.position.set(1.5, 6.0, -3.0); W.car.add(W.ghostKey);
  { const tg = new THREE.Object3D(); tg.position.set(1.95, 5.0, 0.7); W.car.add(tg); W.ghostKey.target = tg; }
  // the sky behind the canopy: a Ponlai night plate if one is there
  try { const tex = await loadPlate('/web/assets/ponlai/ghost04_sky.jpg'); W.sky = seaSky(scene, [{ tex, yaw: 0, pitch: 28, fov: 80, aspect: 16 / 9, gain: 1 }], { gain: 0.5, sea: '#07090c', sky: '#0c1018' }); ctx.sky.mesh.visible = false; } catch { /* the stage sky */ }
  W.shots = shots();
  W.pl = installPonlai(ctx, { key: parseFloat(Q.get('pkey') || '0.06'), strength: 0.4, maxEV: 0.6, highlight: 6,
    localTone: { hinge: 0.12, high: 0.1, low: 0.07, width: 100 }, shadowContrast: { pivot: 0.03, slope: 0.08 },
    lut: { white: [1.0, 0.995, 0.99], shadows: { tint: [-0.004, 0.004, 0.014], sat: 1.05 }, mids: { tint: [0.002, 0.002, -0.002], sat: 1.05 }, highs: { tint: [0.012, 0.006, -0.008], sat: 0.98 },
      contrast: 0.12, bands: [{ hue: 32, width: 26, chroma: 0.12, bright: 0.02 }, { hue: 150, width: 50, chroma: 0.08 }] } });
  { const tr = W.road.trees[0]; const bb = tr ? new THREE.Box3().setFromObject(tr) : null; console.warn('dbg', JSON.stringify({ trees: W.road.trees.length, bb: bb ? [bb.min.toArray().map(Math.round), bb.max.toArray().map(Math.round)] : null, lady: W.ladySpotSet().toArray().map((x) => +x.toFixed(1)), car: W.car.position.toArray() })); }
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__ep604 = { W, THREE, ctx, L, EV, G };
  return expose(ctx, renderAt, 0.5, EV);
}
