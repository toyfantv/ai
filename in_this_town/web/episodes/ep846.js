// ep846 INV-046 "How You Invented the Car Airbag" (crash-sandbox stories/oddtilt-originals/INV-046_car_airbag.md; the INV-042..047
// script pack, 2026-12-02: Brady J narrates, blocky trend avatars with Alti Wyre faces for You and Bro, anime + Animal Crossing extras,
// no music, 9:16 only). A test track: the coupe skids at the foam barrier and Bro's forehead bonks the horn; you tape a pillow on
// the wheel (it flattens), then a compressed-air tank inflates the bag three seconds late. The x-ray cutaway: the ball-in-tube sensor,
// the igniter, nitrogen in 30 ms. Vent holes: a slow-motion catch, the gas puffing out of the back. The drive-thru: Bro says the bag
// looks tiny, you pour forty pounds of quarry propellant into the hub; a shopping cart taps the bumper: an impact frame, a cyan
// shockwave, a six-metre nylon ball blows both doors off and bounces the coupe onto the restaurant roof, next to the TOY FAN TV
// billboard, where it sits wedged in the deflating bag while Bro's hand pokes out holding his unspilled soda.
// Each picture is cut on its word (tools/ep846/narr.py's narration). Models: Sketchfab "Nissan 350Z" (Blue3D, CC BY), Polyfork
// (diner, billboard, cones, tyres, oxygen tank, vending machine; CC BY), farm trend avatars, farm anime avatars, ACNH villagers (local).
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf, pfBox } from '../engine/shadowtown.js';
import { loadPlate } from '../engine/nightglass.js';
import { skyRing } from '../engine/homework761.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadVillagers, makeVillager, walkBetween, blinkEyes } from '../engine/acnh.js';
import * as T7 from '../engine/toaster769.js';
import * as E from '../engine/egg807.js';
import * as A from '../engine/airbag846.js';

const { S, M, hash } = T7;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep846';
const qn = (k, d) => +(Q.get(k) ?? d);
const AV = { you: Q.get('you') || 'farm_trend_tech_boy', bro: Q.get('bro') || 'farm_trend_street_boy', ex1: 'farm_gojo', ex2: 'farm_sukuna', ex3: 'farm_luffy', ex4: 'farm_zoro' };
const QS = 0.93;
const YSC = qn('ysc', 1.12), BSC = qn('bsc', 1.0), XSC = 1.1;   // You, Bro (fits the cabin), the anime extras

// ---- light
const BASE = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#d6e8f2', sunColor: '#fff0d8', hemiSky: '#e9f2ff', hemiGround: '#5a5040' }),
  sunDisc: 0, bloom: 0.02, vig: 0, saturation: 1.12, contrast: 1.06, clarity: 0.12, fogNear: 600, fogFar: 4200, stars: 0, moon: 0, win: 0, lamp: 0,
  sunDir: v3(0.45, 0.72, 0.55), sunI: qn('sun', 2.6), hemiI: qn('hem', 0.55), amb: 0.05, envI: 0.5, bounce: 0.32, exposure: qn('ex', 0.95) };
const XRAY = { ...BASE, sunI: 0.0, hemiI: 0.25, envI: 0.2, bounce: 0, exposure: 1.0 };
const ENVS = { track: BASE, drive: BASE, xray: XRAY };
const KEYS = { track: 0.18, drive: 0.18, xray: 0.16 };
const RIM = { pink: '#ff3399', cyan: '#1ab2ff' };

// ---- sets (metres), far apart; only the shot's set is shown
const ORG = { track: [0, 0], drive: [400, 0], xray: [-400, 0] };
const L = (set, x, y, z) => M(ORG[set][0] + x, y, ORG[set][1] + z);
const Lt = (x, y, z) => L('track', x, y, z), Ld = (x, y, z) => L('drive', x, y, z), Lx = (x, y, z) => L('xray', x, y, z);

// ---- helpers (ep807's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], sc = c.root.getWorldScale(v3()).x, a = c.J.ua * QS * sc, b = c.J.fa * QS * sc, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02 * sc, a + b - 0.004 * sc);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
const handOf = (c, side) => { c.root.updateMatrixWorld(true); return c.elbow[side].localToWorld(v3(0, -c.J.fa * 1.0, 0)); };
function measure(c) {
  rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
  const lb = new THREE.Box3(); c.legs[0].traverse((o) => { if (o.isMesh) lb.expandByObject(o); });
  const all = new THREE.Box3().setFromObject(c.root), hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh && o.visible) hb.expandByObject(o); });
  const tb = new THREE.Box3(); c.torso.traverse((o) => { if (o.isMesh && o.visible && !c.head.getObjectById(o.id) && !c.arms.some((a) => a.getObjectById(o.id))) tb.expandByObject(o); });
  // the head's front-centre point and its top, in head-local coordinates
  c.head.updateMatrixWorld(true);
  const hc = hb.getCenter(v3()); const front = c.head.worldToLocal(v3(hc.x, hc.y + (hb.max.y - hb.min.y) * 0.12, hb.max.z)); const top = c.head.worldToLocal(v3(hc.x, hb.max.y, hc.z));
  const ctr = c.head.worldToLocal(hc.clone());
  return { legT: (lb.max.z - lb.min.z) / 2, hip: c.hipY * QS, h: all.max.y, head: hb, neckY: c.neck.getWorldPosition(v3()).y, torso: tb, hFront: front, hTop: top, hCtr: ctr, hHalf: (hb.max.y - hb.min.y) / 2 };
}
function armsDown(c, sway = 0) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(sway * (i ? 1 : -1), 0, (i ? -1 : 1) * 0.06 * W.sx); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
const setParent = (o, p) => { if (o.parent !== p) p.add(o); };
function walkPose(c, ph, a = 1) {
  c.legs[0].rotation.x = 0.5 * a * Math.sin(ph); c.legs[1].rotation.x = -0.5 * a * Math.sin(ph);
  c.knee[0].rotation.x = 0.55 * a * Math.max(0, Math.sin(ph - 1.3)); c.knee[1].rotation.x = 0.55 * a * Math.max(0, -Math.sin(ph - 1.3));
  c.arms.forEach((ar, i) => { ar.quaternion.identity(); ar.rotation.set((i ? 1 : -1) * 0.42 * a * Math.sin(ph), 0, (i ? -1 : 1) * 0.06 * W.sx); });
  c.elbow.forEach((e) => e.rotation.set(-0.25 * a - 0.1, 0, 0));
  c.hips.position.y = c.hipY + 0.05 * a * Math.abs(Math.cos(ph));
}
function stand(c, p, yaw = 0, sc = c.sc) { c.root.visible = true; setParent(c.root, W.scene); rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); armsDown(c); c.root.updateMatrixWorld(true); }
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S, y * S, z * S)); };
const SD = (c, s) => (s === W.leftSide ? 1 : -1);
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme ?? null }); }
function sitPose(c, k = 1) { c.legs.forEach((l) => { l.rotation.x = -1.45 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.35 * k; }); }

// ---- the timeline: word times from the narration
let T = {};
function timeline() {
  const Ln = (i) => ctx.TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of ctx.TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01 && c.text.replace(/[^\w']/g, '').toLowerCase() === w && ++k === n) return c.start; throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, { brakes: inLine(0, 'brakes'), steering: inLine(0, 'steering'), forehead: inLine(0, 'forehead'), magnet: inLine(0, 'magnet'),
    pillow: inLine(1, 'pillow'), flattens: inLine(1, 'flattens'), compressed: inLine(2, 'compressed'), three: inLine(2, 'three'), seconds: inLine(2, 'seconds'), nose: inLine(2, 'nose'), broken: inLine(2, 'broken'),
    ball: inLine(3, 'ballintube'), rocket: inLine(3, 'rocket'), igniter: inLine(3, 'igniter'), nitrogen: inLine(3, 'nitrogen'), thirty: inLine(3, 'thirty'),
    punch: inLine(4, 'punch'), vent: inLine(4, 'vent'), back: inLine(4, 'back'), deflates: inLine(4, 'deflates'), softly: inLine(4, 'softly'), neck: inLine(4, 'neck'),
    complains: inLine(5, 'complains'), tiny: inLine(5, 'tiny'), pack: inLine(5, 'pack'), forty: inLine(5, 'forty'), hub: inLine(5, 'hub'),
    shopping: inLine(6, 'shopping'), taps: inLine(6, 'taps'), bumper: inLine(6, 'bumper'), inflates: inLine(6, 'inflates'), balloon: inLine(6, 'balloon'), launches: inLine(6, 'launches'), roof: inLine(6, 'roof'),
    five: inLine(7, 'fivestar'), zero: inLine(7, 'zero'), soda: inLine(7, 'soda') });
  T.stop = T.brakes + 0.55;                // the coupe stops dead at the barrier
  T.bonk = T.steering - 0.05;              // the forehead meets the horn
  T.hit2 = T.flattens - 0.08;              // the pillow
  T.hit3 = T.compressed + 0.25;            // the face on the wheel; the bag starts late
  T.bag3 = T.seconds + 0.1;                // the slow bag
  T.fire = T.igniter + 0.1;                // the igniter
  T.gas = T.nitrogen;                      // the bag fills
  T.slow = T.back - 0.05;                  // the slow-motion catch
  T.tap = T.taps + 0.05;                   // the cart tink
  T.boom = Math.round(Math.min(T.tap + 0.45, T.inflates + 0.05) * 60) / 60;   // the impact frame, on a frame boundary (it holds whole frames under sub-frame blur)
  T.land = T.roof + 0.05;                  // on the roof
}

// ---------------------------------------------------------------- shots: [name, start, set, camera(u, t), pose(t, u)]
function shots() {
  const Sx = [];
  const add = (name, t0, set, cam, pose) => Sx.push({ name, t0: () => t0(), t1: () => 0, set, f: cam, pose });
  add('skid', () => 0, 'track', (u, t) => { const c = W.carT(t); return { pos: Lt(qn('skx', 3.4), qn('sky', 0.85), Math.min(c.z / S + qn('skz', 6.2), 1.8)), look: c.clone().add(M(0, 0.6, 0.4)), fov: qn('skf', 66) }; }, poseSkid);
  add('bonk', () => T.bonk - 0.32, 'track', (u) => cabinCam(u, 'bonk'), poseBonk);
  add('flat', () => T.l1 - 0.03, 'track', (u) => cabinCam(u, 'flat'), poseFlat);
  add('air', () => T.l2 - 0.03, 'track', (u) => cabinCam(u, 'air'), poseAir);
  add('xray', () => T.l3 - 0.03, 'xray', (u, t) => { const a = lerp(-0.75, 0.55, easeInOut(u)), r = lerp(2.1, 1.75, u), c = Lx(0, 1.4, 0);
    return { pos: c.clone().add(M(Math.sin(a) * r, 0.25 + 0.1 * u, Math.cos(a) * r)), look: c.clone().add(M(0, -0.12, -0.2)), fov: 58 }; }, poseXray);
  add('punch', () => T.l4 - 0.03, 'xray', (u) => { const a = lerp(qn('pa0', -2.1), qn('pa1', -2.35), easeInOut(u)), r = qn('pcr', 2.6), c = Lx(0.3, 1.3, 0.0); return { pos: c.clone().add(M(Math.sin(a) * r, qn('pcy', 0.55), Math.cos(a) * r)), look: c, fov: qn('pcf', 55) }; }, posePunch);
  add('slow', () => T.slow, 'track', (u) => cabinCam(u, 'slow'), poseSlow);
  add('drive', () => T.l5 - 0.03, 'drive', (u) => carCam([qn('dvx', 1.25) + 0.15 * u, qn('dvy', 2.15), qn('dvz', 2.5) - 0.15 * u], [0.05, qn('dvly', 0.85), 0.3], qn('dvf', 56)), poseDrive);
  add('pack', () => T.pack - 0.08, 'drive', (u) => carCam([qn('pkx', 0.95), qn('pky', 2.0) - 0.1 * u, qn('pkz', 1.9) - 0.1 * u], [0.05, qn('pkly', 0.85), 0.4], qn('pkf', 52)), posePack);
  add('cart', () => T.shopping - 0.05, 'drive', (u, t) => { const b = smooth(T.boom, T.boom + 0.5, t); return { pos: laneL(qn('cax', -5.4) - 2 * b, qn('cay', 1.9) + 1.2 * b, qn('caz', -6.6) - 2.5 * b), look: laneL(qn('clx', -1.3), 0.8 + 2.0 * b, qn('clzz', -2.2) + 1.5 * b), fov: qn('caf', 60) }; }, poseBoom);
  add('flight', () => T.launches - 0.03, 'drive', (u, t) => { const cp = W.laneP; return { pos: cp.clone().add(M(qn('flx', -9), qn('fly', 2.2), qn('flz', 9.5))), look: lp3(W.carD(t).clone().add(M(0, 1.2, 0)), W.roofP.clone().add(M(0, 1.5, 0)), 0.4), fov: qn('flf', 72) }; }, poseBoom);
  add('roof', () => T.l7 - 0.05, 'drive', (u) => { const r = W.roofP; return { pos: r.clone().add(M(qn('rfx', -3.2), qn('rfy', 3.2) + 0.4 * u, qn('rfz', 8.5) - 1.0 * u)), look: r.clone().add(M(qn('rlx', 0.3), qn('rly', 4.2) + 0.3 * easeInOut(u), 0)), fov: qn('rff', 66) }; }, poseRoof);
  Sx.sort((a, b2) => a.t0() - b2.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const nx = Sx[i + 1]; x.t1 = () => nx.t0(); } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}
// in-cabin: from the passenger seat, looking across at the driver's profile, the wheel between
function cabinCam(u, which) {
  const car = W.car; car.root.updateMatrixWorld(true);
  // through the open door frame (the rig has no driver door): Bro in profile, the wheel and the bag in front of him
  const o = { bonk: [2.4, 1.1, 0.75, 50], flat: [2.3, 1.05, 0.8, 48], air: [2.5, 1.15, 0.75, 52], slow: [2.2, 1.05, 0.85, 46] }[which];
  const pos = car.root.localToWorld(v3((car.dx + qn('ccx', o[0]) - 0.15 * u) * S, qn('ccy', o[1]) * S, (car.seatZ + qn('ccz', o[2]) + 0.06 * u) * S));
  const look = car.root.localToWorld(v3((car.dx - 0.05) * S, qn('cly', 0.95) * S, (car.seatZ + qn('clz', 0.45)) * S));
  return { pos, look, fov: qn('cfov', o[3]) };
}
// a camera in car-local metres from the driver's seat (x out of the driver's side, y up, z forward)
function carCam(p, l, fov) { const car = W.car; car.root.updateMatrixWorld(true); const cl = (x, y, z) => car.root.localToWorld(v3((car.dx + x) * S, y * S, (car.seatZ + z) * S)); return { pos: cl(...p), look: cl(...l), fov }; }
// outside the open driver door: You at the wheel, Bro in the seat
function doorCam(u, swing) {
  const car = W.car; car.root.updateMatrixWorld(true);
  const pos = car.root.localToWorld(v3((car.dx + qn('ddx', 1.8)) * S, qn('ddy', 1.35) * S, (car.seatZ + qn('ddz', 2.5) - 0.1 * u) * S));
  const look = car.root.localToWorld(v3((car.dx + 0.45) * S, 1.0 * S, (car.seatZ + 0.45) * S));
  return { pos, look, fov: qn('dfov', 64) };
}

// ---------------------------------------------------------------- the coupe on the track
const BAGZ = 0.78;   // the small bag a little flatter front-to-back
const BMR = qn('bmr', 2.3);   // the weather-balloon bag's radius (m)
const bagLift = (car, lift) => car.root.localToWorld(v3(0, (BMR * 0.92 * 0.97 - lift) * S, 0));   // its bottom on the ground under the car
const CARK = qn('cark', 1.2);   // the coupe a touch over real size so the blocky avatars fit the cabin
const TRACK0 = -26, TRACK1 = 0;   // the car's centre z along the track (it stops at TRACK1, the barrier at z = 3.4)
function carTrackZ(t, stopT) { // decelerating to a stop at stopT from 22 m/s
  const v0 = 22, d = Math.max(0, stopT - t); return TRACK1 - v0 * d * d / (2 * Math.max(0.6, 0.6));   // constant decel over the last 0.6 s scaled
}
function placeCar(car, p, yaw = 0, pitch = 0) { setParent(car.root, W.scene); car.root.visible = true; car.root.position.copy(p); car.root.rotation.set(pitch, yaw, 0); car.root.updateMatrixWorld(true); }
// Bro in the driver's seat: lean (0 upright, 1 forehead on the wheel plane), plus where the contact plane is pushed back (m)
function broSeated(t, lean = 0, o = {}) {
  const c = W.bro, car = W.car; setParent(c.root, car.root); rs(c); c.root.visible = true; c.root.scale.setScalar(BSC); c.root.rotation.set(0, 0, 0);
  sitPose(c); c.root.position.copy(W.seatLocal);
  const lk = W.leanFor(o.plane ?? 0); c.torso.rotation.x = lerp(-0.1, lk, lean); c.neck.rotation.x = o.neck ?? 0;
  // hands on the wheel at ten and two, unless told otherwise
  if (o.hands !== false) { const ring = (a) => car.rimW(a); reach(c, W.leftSide, ring(Math.PI * 0.8), v3(0.6 * SD(c, W.leftSide), -1, 0), 1 - lean * 0.6); reach(c, W.rightSide, ring(Math.PI * 0.2), v3(0.6 * SD(c, W.rightSide), -1, 0), 1 - lean * 0.6); }
  W.helmet.visible = true;
  return c;
}
const bump = (t, t0, d = 0.35) => { const r = t - t0; return r < 0 ? 0 : r < d ? Math.sin(Math.PI * r / d) : 0; };
function poseSkid(t) {
  const car = W.car, z = carTrackZ(t, T.stop); placeCar(car, Lt(0, 0, z), 0, -0.035 * smooth(T.brakes - 0.1, T.brakes + 0.1, t) * (1 - smooth(T.stop, T.stop + 0.3, t)));
  car.wheelsSpin(t * 18 * (1 - smooth(T.brakes, T.stop, t)));
  broSeated(t, 0.25 * smooth(T.brakes, T.stop, t)); face(W.bro, t > T.brakes ? 'scared' : 'happy', t, 0.2);
  W.you.root.visible = false; youTrackside(t);
  W.smokeOn = { t0: T.brakes, t1: T.stop + 0.2 };
}
function youTrackside(t) {   // You at the side of the track with the clipboard
  const c = W.you; stand(c, Lt(qn('ytx', -3.4), 0, qn('ytz', 2.4)), qn('yty', 2.3)); clipIn(c, t); face(c, 'focused', t, 0.6); W.goggles.visible = true;
}
function clipIn(c, t) { const p = L2W(c, 0.18 * W.sx, 1.02, 0.32); reach(c, W.leftSide, p, v3(0.5 * SD(c, W.leftSide), -1, 0), 1); W.clip.visible = true; W.clip.position.copy(handOf(c, W.leftSide)).add(M(0, 0.05, 0.02)); W.clip.rotation.set(-0.9, c.root.rotation.y, 0); }
function poseBonk(t) {
  const car = W.car; placeCar(car, Lt(0, 0, TRACK1), 0, -0.03 * (1 - smooth(T.stop, T.stop + 0.25, t)));
  const hit = smooth(T.bonk - 0.22, T.bonk, t), rb = t > T.bonk ? 0.06 * Math.exp(-(t - T.bonk) * 5) * Math.sin((t - T.bonk) * 26) : 0;
  const stuck = t > T.bonk ? 1 - smooth(T.l1 - 0.25, T.l1, t) * 0 : 0;
  broSeated(t, Math.max(hit, stuck) - Math.abs(rb), { hands: t < T.bonk });
  if (t >= T.bonk) armsFloppy(W.bro, t);
  face(W.bro, t < T.bonk ? 'scared' : 'dizzy', t, 0.2, { noBlink: t > T.bonk });
}
function armsFloppy(c, t) { const ln = c.torso.rotation.x; c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(-0.15 - 0.85 * Math.max(0, ln) + 0.05 * Math.sin(t * 3 + i), 0, (i ? -1 : 1) * -0.12 * W.sx); }); c.elbow.forEach((e) => e.rotation.set(-0.5, 0, 0)); }
// You leaning in at the open driver door; the door swung open
function youAtDoor(t, k = 1) {
  const car = W.car, c = W.you; car.doors[0].hinge.rotation.y = 1.15 * k;
  const p = car.root.localToWorld(v3((car.dx + qn('ydx', 0.95)) * S, 0, (car.seatZ + qn('ydz', 0.55)) * S));
  stand(c, p, -Math.PI / 2 + qn('ydy', 0.35)); c.torso.rotation.x = 0.28; W.goggles.visible = true;
  return c;
}
function posePillow(t) {
  const car = W.car; placeCar(car, Lt(0, 0, TRACK1), 0);
  broSeated(t, 0.0, { hands: false }); armsFloppy(W.bro, t); face(W.bro, 'dizzy', t, 0.3);
  const c = youAtDoor(t); const hub = car.hubW();
  const k = smooth(T.l1, T.pillow + 0.15, t);   // the pillow comes in and sits on the wheel
  W.pillow.visible = true; placePillowOnWheel(lp3(hub.clone().add(M(0.35, 0.2, 0.3)), hub, k), 0);
  reach(c, W.rightSide, W.pillow.position.clone().add(M(0.0, 0.08, 0.08)), v3(-0.3, -1, 0.3), 1);
  const tp = W.pillow.position.clone().add(M(0.15 * Math.sin(t * 9), 0.06, 0.05)); reach(c, W.leftSide, tp, v3(0.4, -1, 0.3), 1);
  W.tape.visible = true; W.tape.position.copy(handOf(c, W.leftSide)); W.tape.rotation.set(t * 4, 0.6, 0);
  face(c, 'focused', t, 0.4);
}
function placePillowOnWheel(p, squash) { const car = W.car; car.root.updateMatrixWorld(true); W.pillow.position.copy(p); W.pillow.quaternion.copy(car.wheel.getWorldQuaternion(new THREE.Quaternion())); W.pillow.squash(squash); }
function poseFlat(t) {
  const car = W.car; const z = carTrackZ(t, T.hit2 - 0.05); placeCar(car, Lt(0, 0, Math.min(TRACK1, z)), 0, -0.03 * smooth(T.hit2 - 0.3, T.hit2 - 0.1, t) * (1 - smooth(T.hit2, T.hit2 + 0.3, t)));
  const hub = car.hubW(); const sq = smooth(T.hit2 - 0.03, T.hit2 + 0.03, t);
  W.pillow.visible = true; placePillowOnWheel(hub.clone(), sq);
  const plane = lerp(0.1, 0.02, sq);   // the pillow's face is 10 cm out; flattened, 2 cm
  const hit = smooth(T.hit2 - 0.2, T.hit2, t), rb = t > T.hit2 ? 0.05 * Math.exp(-(t - T.hit2) * 6) * Math.sin((t - T.hit2) * 24) : 0;
  broSeated(t, hit - Math.abs(rb), { plane, hands: t < T.hit2 - 0.1 }); if (t >= T.hit2 - 0.1) armsFloppy(W.bro, t);
  face(W.bro, t < T.hit2 ? 'scared' : 'pain', t, 0.2, { noBlink: true });
  W.feathers = { t0: T.hit2, p: hub.clone() };
}
function poseAir(t) {
  const car = W.car; const z = carTrackZ(t, T.hit3 - 0.05); placeCar(car, Lt(0, 0, Math.min(TRACK1, z)), 0, -0.03 * smooth(T.hit3 - 0.3, T.hit3 - 0.1, t) * (1 - smooth(T.hit3, T.hit3 + 0.3, t)));
  const hit = smooth(T.hit3 - 0.2, T.hit3, t), k = smooth(T.bag3, T.broken + 0.1, t);
  // the slow bag: grows between the face and the wheel, pushing the head back up
  const bagR = W.bagS.userData.r, front = lerp(0, 2 * bagR * BAGZ * 0.9, k);
  broSeated(t, hit * (1 - 0.0), { plane: front * 0.92, hands: t < T.hit3 - 0.1 }); if (t >= T.hit3 - 0.1) armsFloppy(W.bro, t);
  face(W.bro, t < T.hit3 ? 'scared' : t < T.broken ? 'pain' : 'cry', t, 0.2, { noBlink: true });
  bagOnWheel(W.bagS, k, 0);
  W.tank.visible = true; car.root.updateMatrixWorld(true); W.tank.position.copy(car.root.localToWorld(v3(-car.dx * S, (car.floorY + 0.36) * S, (car.seatZ + 0.05) * S))); W.tank.rotation.set(0.25, 0, 0);
  W.hose.visible = true; W.hose.set(W.tank.position.clone().add(M(0, 0.48, 0)), car.hubW());
  W.timer = { t0: T.hit3, on: t > T.hit3 + 0.1 && t < T.l3, start: T.hit3 };
  W.bandage = t > T.broken;
}
function bagOnWheel(bag, k, sag, dent = null) {
  const car = W.car; car.root.updateMatrixWorld(true); bag.visible = k > 0.002;
  const q = car.wheel.getWorldQuaternion(new THREE.Quaternion()); bag.quaternion.copy(q).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI));   // local +z toward the driver
  const r = bag.userData.r; bag.set(k, sag, dent, 2);
  const zf = (0.12 + 0.88 * k) * r * (1 - 0.25 * sag) * bag.scale.z;   // half-depth (m)
  bag.position.copy(car.wheel.localToWorld(v3(0, 0.0, -(0.05 + zf) * S)));
}
function poseXray(t) {
  const x = W.xr; x.visible = true; const bt = smooth(T.ball - 0.05, T.rocket - 0.1, t);
  x.set({ ball: bt < 1 ? easeInOut(bt) : 1, fire: t - T.fire, k: smooth(T.gas, T.gas + 0.22, t), t });
  W.labels = [['BALL-IN-TUBE SENSOR', T.ball, x.ballObj], ['SOLID ROCKET IGNITER', T.rocket, null], ['NITROGEN', T.nitrogen, null]];
  W.ms = t > T.gas - 0.02 ? Math.min(30, (t - T.gas) / 0.22 * 30) : 0;
}
function posePunch(t) {
  // the blueprint room: the real nylon bag on the glowing column; You punches the vent holes into its back
  const x = W.xr; x.visible = true; x.set({ ball: 1, fire: 9, k: 1, t }); x.bag.showVents(t > T.vent);
  const c = W.you; stand(c, Lx(qn('ppx', 0.95), 0, qn('ppz', -0.05)), -Math.PI / 2 + 0.25); face(c, 'determined', t, 0.4);
  W.punch.visible = true; x.bag.updateMatrixWorld(true);
  const jab = (t > T.punch && t < T.back + 0.3) ? Math.max(0, Math.sin((t - T.punch) * 12)) : 0, side = 1;
  const back = x.bag.localToWorld(v3(0.16 * S * side, 0.06 * S, -0.16 * S));
  const hp = back.clone().add(M(0.16 - 0.07 * jab, 0.0, 0.02)); reach(c, W.rightSide, hp, v3(-0.4, -1, 0.3), 1); W.punch.position.copy(handOf(c, W.rightSide)); W.punch.rotation.set(0, c.root.rotation.y, 0);
  reach(c, W.leftSide, x.bag.localToWorld(v3(0.1 * S, 0.3 * S, 0.1 * S)), v3(0.4, -1, 0), 1);   // the other hand steadies the bag
  W.labels = [];
}
function poseSlow(t) {
  // slow motion: scene time runs at 0.3x from T.slow
  const st = T.slow + (t - T.slow) * 0.3, car = W.car; placeCar(car, Lt(0, 0, TRACK1), 0, -0.02 * bump(st, T.slow, 0.4));
  const hit = smooth(T.slow, T.slow + 0.35, st), sink = smooth(T.slow + 0.25, T.slow + 0.9, st);
  const sag = smooth(T.slow + 0.35, T.slow + 1.2, st) * 0.75;
  const r = W.bagS.userData.r, depth = 0.45 * sink;
  bagOnWheel(W.bagS, 1, sag, { dir: v3(0, 0.15, 1).normalize(), depth, rad: 0.55 }); W.bagS.showVents(true);
  const zf = ((1 * r * (1 - 0.25 * sag)) * 2 - depth * r) * BAGZ;
  broSeated(t, hit, { plane: zf * 0.98, hands: false }); armsFloppy(W.bro, t); W.bandage = true;
  face(W.bro, sink > 0.5 ? 'happy' : 'scared', t, 0.3, { closed: sink > 0.5 });
  W.ventPuffs = { t0: T.slow + 0.4, st };
  W.slowmo = true;
}
// ---------------------------------------------------------------- the drive-thru
function poseDrive(t) {
  const car = W.car; placeCar(car, W.laneP, W.laneYaw); car.wheelsSpin(0);
  const c = broSeated(t, 0, { hands: false }); W.bandage = true;
  // Bro complains: points at the little bag hanging off the wheel, mouths it
  const pt = smooth(T.complains - 0.1, T.complains + 0.2, t) * (1 - smooth(T.pack - 0.2, T.pack, t));
  reach(c, W.rightSide, car.hubW().add(M(0.05, 0.1, 0.0)), v3(-0.3, -1, 0.2), pt); if (pt < 0.5) armsFloppy(c, t);
  reach(c, W.leftSide, L2W(c, 0.25 * W.sx, 0.92, 0.32), v3(0.4, -1, 0), 1);
  W.cupHeld = 'bro';
  face(c, 'skeptic', t, 0.3, { viseme: visemeAt('this airbag is way too tiny bro', T.complains, T.tiny + 0.3, t) });
  bagOnWheel(W.bagS, 0.95, 0.85); W.bagS.showVents(true);
  const y = youAtDoor(t, 1); face(y, t < T.tiny + 0.2 ? 'skeptic' : 'smug', t, 0.4); clipIn(y, t);
  driveExtras(t);
}
function posePack(t) {
  const car = W.car; placeCar(car, W.laneP, W.laneYaw);
  const c = broSeated(t, 0, { hands: false }); armsFloppy(c, t); face(c, 'nervous', t, 0.3); W.cupHeld = 'bro'; W.bandage = true;
  const y = youAtDoor(t, 1); face(y, 'smug', t, 0.4);
  const hub = car.hubW(), pour = smooth(T.pack, T.forty, t);
  W.sack.visible = true; const sp = hub.clone().add(M(0.3, 0.35, 0.15)); W.sack.position.copy(sp); W.sack.rotation.set(0, W.laneYaw - 1.4, -1.2 * pour - 0.2);
  reach(y, W.rightSide, sp.clone().add(M(0.05, 0.18, 0)), v3(-0.3, -1, 0.3), 1); reach(y, W.leftSide, sp.clone().add(M(-0.05, -0.15, 0.05)), v3(0.4, -1, 0.3), 1);
  W.pour = { on: pour > 0.15, a: sp.clone().add(M(-0.12, -0.18, -0.05)), b: hub.clone(), t };
  W.hubGlow = smooth(T.forty, T.hub, t);
}
function poseBoom(t) {
  const car = W.car, b = t - T.boom;
  const p = W.carD(t); const spin = b > 0 ? smooth(0, 1.2, b) : 0;
  placeCar(car, p, W.laneYaw + 0.5 * spin * (W.landed(t) ? 0 : 1) + (W.landed(t) ? 0.5 : 0), b > 0 && !W.landed(t) ? -0.25 * Math.sin(Math.PI * clamp(b / 1.6)) : 0);
  if (b < 0) { const c = broSeated(t, 0, { hands: false }); armsFloppy(c, t); face(c, 'happy', t, 0.3); W.cupHeld = 'bro'; W.bandage = true; bagOnWheel(W.bagS, 0.95, 0.85); W.bagS.showVents(true); }
  else { W.bro.root.visible = false; }   // inside the mega-bag
  // You: backed off to the kerb with the clipboard, goggles down
  const y = W.you; stand(y, laneL(qn('ybx', 2.4), 0, qn('ybz', -1.2)), W.laneYaw - Math.PI / 2 - 0.5); clipIn(y, t); face(y, b > 0 ? 'shocked' : 'smug', t, 0.4, { noBlink: b > 0 });
  if (b > 0) { const k = smooth(0, 0.25, b); y.torso.rotation.x = -0.25 * k; y.root.position.add(M(0.6 * easeOut(clamp(b / 0.4)), 0, 0.5 * easeOut(clamp(b / 0.4)))); }
  // the cart: rolling in, tink
  cartAt(t);
  // the mega-bag around the coupe
  if (b > 0) { const k = smooth(0, 0.22, b), r = W.bagM.userData.r; W.bagM.visible = true; W.bagM.set(Math.max(0.05, k), 0, null, 5);
    W.bagM.position.copy(bagLift(car, W.landed(t) ? qn('rcy', 0.9) : 0)); W.bagM.quaternion.copy(car.root.quaternion); W.bagM.scale.set(1, 0.92, 1.12);
    const sq = W.landed(t) ? 1 - 0.12 * Math.exp(-(t - T.land) * 6) * Math.cos((t - T.land) * 22) : 1; W.bagM.scale.y *= sq; void r; }
  // doors: off at the blast
  doorsAt(t);
  driveExtras(t);
}
// a point in car-local metres for the car parked in the lane (fixed, whatever the car does later)
const laneL = (x, y, z) => W.laneP.clone().add(v3(x * S, y * S, z * S).applyAxisAngle(v3(0, 1, 0), W.laneYaw));
function cartAt(t) {
  // the cart rolls in from behind on the passenger side and taps the rear bumper
  const cart = W.cart; cart.visible = true; const rz = -(W.car.L / 2 + 0.05);
  const stopAt = laneL(-0.35, 0, rz - W.cartLen), from = laneL(-2.6, 0, rz - 4.2), dir = stopAt.clone().sub(from).setY(0).normalize();
  const roll = clamp((t - (T.tap - 1.6)) / 1.6), pos = lp3(from, stopAt, easeOut(roll));
  if (t > T.boom) { const b = t - T.boom; pos.addScaledVector(dir, -6 * S * easeOut(clamp(b / 0.8))); pos.y = 0; }
  cart.position.copy(pos); cart.rotation.set(0, Math.atan2(dir.x, dir.z) + (t > T.boom ? 3 * (t - T.boom) : 0), 0);
  // the villager who let it go
  const v = W.vill.rolf; v.root.visible = true; const hp = lp3(from.clone().addScaledVector(dir, -1.2 * S), from.clone().addScaledVector(dir, 0.6 * S), clamp((t - (T.tap - 2.2)) / 1.4));
  v.root.position.copy(hp); v.root.rotation.y = Math.atan2(dir.x, dir.z);
  if (t < T.tap - 0.85) v.body('walk', t); else if (t < T.boom) v.body('idle', t); else v.body('shock', t - T.boom);
  v.face({ eyes: t > T.boom ? 'wide' : blinkEyes(t, 3) });
}
function doorsAt(t) {
  const car = W.car; car.resetDoors(); if (t < T.boom) return;
  const b = t - T.boom; car.root.updateMatrixWorld(true);
  for (const d of car.doors) { const home = d.home.clone(); const w0 = car.root.localToWorld(home.clone());
    const out = v3(d.sign, 0, 0).applyQuaternion(car.root.quaternion);
    const v = out.multiplyScalar(qn('dvs', 7) * S).add(M(0, qn('dvu', 7), 0)), g = 9.8 * S; const p = w0.clone().addScaledVector(v, b); p.y -= 0.5 * g * b * b;
    const gy = W.laneP.y + 0.05 * S; let q = new THREE.Quaternion().setFromEuler(new THREE.Euler(b * 7 * d.sign, car.root.rotation.y + b * 4, b * 5 * d.sign));
    if (p.y < gy) { p.y = gy; q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, car.root.rotation.y + d.sign, 0)); }
    setParent(d.hinge, W.scene); d.hinge.position.copy(p); d.hinge.quaternion.copy(q); }
}
function driveExtras(t) {
  // the cyan TOY FAN TV coupe at the window, Timmy at the window, the anime pair at the picnic table
  W.car2.root.visible = true; W.car2.root.position.copy(W.car2P); W.car2.root.rotation.set(0, W.laneYaw, 0);
  const tm = W.vill.timmy_tommy_nook; tm.root.visible = true; tm.root.position.copy(W.winP); tm.root.rotation.y = W.laneYaw + Math.PI / 2 * W.winSide;
  if (t > T.boom) tm.body('shock', t - T.boom); else tm.body('talk', t); tm.face({ eyes: t > T.boom ? 'wide' : blinkEyes(t, 5) });
  for (const [c, p, yaw, ph, sit] of [[W.ex1, W.benchP[0], W.benchYaw, 0.2, 1], [W.ex2, W.benchP[1], W.benchYaw + Math.PI, 0.7, 1], [W.ex3, Ld(qn('lfx', -2.6), 0, qn('lfz', 2.2)), Math.PI / 2 + 0.3, 0.4, 0], [W.ex4, Ld(qn('zrx', -3.0), 0, qn('zrz', 0.2)), Math.PI / 2 + 0.6, 0.9, 0]]) {
    void ph; c.root.visible = true; setParent(c.root, W.scene); rs(c); c.root.scale.setScalar(XSC); if (sit) sitPose(c); c.root.position.copy(p); c.root.rotation.y = yaw;
    if (t > T.boom) { const k = smooth(T.boom, T.boom + 0.25, t); c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(-2.6 * k, 0, (i ? -1 : 1) * 0.3 * W.sx); }); c.torso.rotation.x = -0.2 * k; c.root.position.y += 0.15 * S * Math.max(0, Math.sin(Math.PI * clamp((t - T.boom) / 0.4))); }
    else armsDown(c);
    c.root.updateMatrixWorld(true); }
}
function poseRoof(t) {
  const car = W.car; placeCar(car, W.roofCarP, W.laneYaw + 0.5, 0.08);
  car.doors.forEach((d) => { d.hinge.visible = false; });
  const r = t - T.l7, sag = 0.15 + 0.55 * smooth(0, 2.4, r);
  W.bagM.visible = true; W.bagM.set(1, sag, null, 5); W.bagM.position.copy(bagLift(car, qn('rcy', 0.9))); W.bagM.quaternion.copy(car.root.quaternion); W.bagM.scale.set(1, 0.92, 1.12);
  // Bro climbed out: he sits on top of the sagging bag, sipping the soda (not a drop spilled)
  const c = W.bro; setParent(c.root, W.scene); rs(c); c.root.visible = true; c.root.scale.setScalar(BSC); sitPose(c, 0.8);
  W.bagM.updateMatrixWorld(true); const top = W.bagM.position.clone().add(v3(0, BMR * S * 0.92 * (1 - 0.45 * sag) * qn('btk', 0.97), 0));
  const hipOff = W.m.get(c).hip * BSC; c.root.position.copy(top).add(v3(0, qn('bsy', 0.02) * S - (c.hipY * BSC - hipOff), 0)); c.root.rotation.y = W.laneYaw + qn('bry', 2.6);
  c.root.updateMatrixWorld(true); const hp = c.hips.getWorldPosition(v3()); c.root.position.y += top.y - hp.y + qn('bsy2', 0.04) * S;
  const sip = 0.5 + 0.5 * Math.sin(r * 2.2); armsDown(c); reach(c, W.leftSide, L2W(c, 0.12 * W.sx, 1.15 + 0.1 * sip, 0.3), v3(0.5, -1, 0), 1);
  W.cupHeld = 'broL'; W.bandage = true; face(c, 'happy', t, 0.3, { closed: sip > 0.6 });
  W.slurp = r;
}

// ---------------------------------------------------------------- overlays: the stopwatch and the x-ray labels
const _ov = {};
function overlays(t) {
  const tm = W.timer; const el = _ov.timer;
  if (tm && tm.on && W.shName === 'air') { el.style.opacity = '1'; el.textContent = '+' + Math.min(3, Math.max(0, (t - tm.start) * 3 / Math.max(0.5, T.broken - tm.start))).toFixed(1) + ' s'; } else el.style.opacity = '0';
  const lb = _ov.labels; if (W.shName === 'xray') { lb.style.opacity = '1'; lb.innerHTML = W.labels.filter(([, t0]) => t > t0 - 0.05).map(([s, t0]) => `<div class="lab" style="opacity:${clamp((t - t0 + 0.05) / 0.12)}">${s}</div>`).join('') + (W.ms > 0 ? `<div class="ms">${W.ms.toFixed(0)} ms</div>` : ''); } else lb.style.opacity = '0';
  _ov.slow.style.opacity = W.shName === 'slow' ? '1' : '0';
}

// ---------------------------------------------------------------- the frame
function renderAt(t) {
  let sh = shotAt(W.shots, t);
  const s0 = W.shots.find((s) => s.name === sh.name);
  W.shName = sh.name; W.set = s0.set;
  const env = ENVS[W.set] || BASE;
  applyEnv(ctx, env); ctx.sky.mesh.visible = false; W.pl.set({ key: KEYS[W.set] ?? 0.18 });
  for (const [k, g] of Object.entries(W.sets)) g.visible = k === W.set;
  W.skies.day.visible = W.set !== 'xray';
  for (const c of W.cast) { c.root.visible = false; }
  for (const o of W.props) o.visible = false;
  for (const v of Object.values(W.vill)) v.root.visible = false;
  for (const l of W.roomLights) l.intensity = 0;
  for (const [k, ls] of Object.entries(W.lightsBy)) for (const [l, i] of ls) if (k === W.set) l.intensity = i;
  W.car.root.visible = false; W.car2.root.visible = false; W.car.resetDoors(); W.car.doors.forEach((d) => { d.hinge.rotation.set(0, 0, 0); });
  W.timer = null; W.smokeOn = null; W.feathers = null; W.ventPuffs = null; W.pour = null; W.hubGlow = 0; W.cupHeld = null; W.bandage = false; W.slurp = -1; W.slowmo = false; W.ms = 0;
  const u = clamp((t - s0.t0()) / Math.max(1e-6, s0.t1() - s0.t0()));
  s0.pose(t, u);
  // the helmet on Bro (crooked), the goggles on You, the cup, the bandage
  if (W.bro.root.visible) { W.helmet.visible = true; } if (W.you.root.visible) W.goggles.visible = true;
  W.band.visible = W.bandage && W.bro.root.visible;
  if (W.cupHeld && W.bro.root.visible) { const side = W.cupHeld === 'broL' ? W.leftSide : W.rightSide; W.cup.visible = true; W.cup.position.copy(handOf(W.bro, side)).add(M(0, -0.06, 0)); W.cup.rotation.set(0, 0, 0); }
  W.hubLight.intensity = 7 * W.hubGlow; if (W.hubGlow > 0) W.hubLight.position.copy(W.car.hubW());
  if (W.set === 'track') W.car.doors[0].hinge.visible = false;   // the test rig runs without its driver door (the camera side)
  if (Q.get('dopen')) W.car.doors[0].hinge.rotation.y = +Q.get('dopen');
  if (Q.get('xcar')) { W.car.root.children[0].visible = false; W.car.doors.forEach((d) => { d.hinge.visible = false; }); }
  W.scene.updateMatrixWorld(true);
  sh = shotAt(W.shots, t);
  { const cc = Q.get('ccam'); if (cc) { const o = cc.split(',').map(Number), car = W.car; car.root.updateMatrixWorld(true); const cl = (x, y, z) => car.root.localToWorld(v3((car.dx + x) * S, y * S, (car.seatZ + z) * S)); sh = { ...sh, pos: cl(o[0], o[1], o[2]), look: cl(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: L(W.set, o[0], o[1], o[2]), look: L(W.set, o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the pink / cyan rims: behind the subject, either side
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), side = v3(fw.z, 0, -fw.x), dist = Math.max(2 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist).addScaledVector(side, dist * 0.8).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look); W.rimP.target.updateMatrixWorld();
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist).addScaledVector(side, -dist * 0.8).add(v3(0, dist * 0.7, 0)); W.rimC.target.position.copy(sh.look); W.rimC.target.updateMatrixWorld();
    const ri = W.set === 'xray' ? 0 : qn('rim', 1.3); W.rimP.intensity = ri; W.rimC.intensity = ri; }
  // ---- VFX (pure functions of t), set before frame() renders
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  for (const f of W.fx) f.visible = false;
  let afx = {}; const bursts = [];
  const shock = (a, at, s = 0.05, d = 0.5) => { const k = K.remap(t, a, a + d); if (k > 0 && k < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = k; iu.uShockwaveStrength.value = s * (1 - k); } };
  if (W.smokeOn && t > W.smokeOn.t0) { for (let i = 0; i < 10; i++) { const tt = W.smokeOn.t0 + i * 0.07; if (tt > Math.min(t, W.smokeOn.t1)) break; const car = W.car; car.root.updateMatrixWorld(true);
      for (const s of [1, -1]) bursts.push({ t: tt, p: car.root.localToWorld(v3(s * 0.75 * S, 0.1 * S, -1.25 * S)), r: 0.4, col: '#d8d8d8', n: 3, op: 0.55, rise: 0.4 }); }
    afx = { streak: 0.35 * (1 - smooth(W.smokeOn.t1 - 0.3, W.smokeOn.t1, t)), angle: Math.PI / 2 }; }
  if (W.shName === 'bonk' && t > T.bonk) { const hp = W.car.hubW(); bursts.push({ t: T.bonk, p: hp, r: 0.08, col: '#fff6c8', n: 6, op: 0.9, rise: 0.6 }); afx = { focus: 0.5 * (1 - smooth(T.bonk + 0.1, T.bonk + 0.5, t)), cx: 0.5, cy: 0.42 };
    W.stars.visible = true; W.bro.root.updateMatrixWorld(true); W.stars.position.copy(W.bro.head.localToWorld(W.m.get(W.bro).hTop.clone())).add(M(0, 0.12, 0)); W.stars.rotation.y = t * 5; }
  if (W.feathers && t > W.feathers.t0) bursts.push({ t: W.feathers.t0, p: W.feathers.p, r: 0.25, col: '#ffe8f1', n: 18, op: 0.9, rise: 0.8 });
  if (W.shName === 'xray') { const x = W.xr; if (t > T.fire + 0.15) { const ip = x.inflPos(); bursts.push({ t: T.fire + 0.15, p: ip, r: 0.18, col: '#ffd890', n: 10, op: 0.9 }); shock(T.gas, ip, 0.06, 0.4); afx = { focus: 0.6 * (1 - smooth(T.gas + 0.1, T.gas + 0.6, t)), cx: 0.5, cy: 0.45 }; } }
  if (W.ventPuffs) { const v = W.ventPuffs, bag = W.bagS; bag.updateMatrixWorld(true);
    for (let i = 0; i < 9; i++) { const tt = v.t0 + i * 0.1; if (tt > v.st) break; for (const s of [1, -1]) bursts.push({ t: (tt - T.slow) / 0.3 + T.slow, p: bag.localToWorld(v3(s * 0.05 * S, 0.03 * S, -0.34 * S)), r: 0.12, col: '#f2f6ff', n: 2, op: 0.55, rise: 0.5 }); } }
  if (W.pour && W.pour.on) { for (let i = 0; i < 14; i++) { const tt = T.pack + 0.15 + i * 0.07; if (tt > t) break; bursts.push({ t: tt, p: lp3(W.pour.a, W.pour.b, 0.5), r: 0.05, col: '#6a5a4a', n: 2, op: 0.8, rise: -0.4 }); } }
  if (W.shName === 'cart' || W.shName === 'flight') {
    if (t > T.tap) bursts.push({ t: T.tap, p: laneL(-0.35, 0.4, -W.car.L / 2), r: 0.05, col: '#ffffff', n: 4, op: 0.9 });
    if (t >= T.boom) { const at = W.car.root.localToWorld(v3(0, 0.8 * S, 0)); const b = t - T.boom;
      const fi = Math.floor(t * 60 + 1e-4) - Math.round(T.boom * 60);
      if (fi === 0) afx = { impact: 1 }; else if (fi === 1) afx = { impact: 2 }; else afx = { focus: 0.6 * (1 - smooth(0.1, 0.9, b)), cx: 0.5, cy: 0.55 };
      shock(T.boom, at, 0.09, 0.7);
      W.ring.visible = true; const rk = smooth(0, 0.6, b); W.ring.position.copy(W.laneP).add(M(0, 0.05, 0)); W.ring.scale.setScalar(0.5 + 22 * rk); W.ring.material.opacity = 0.9 * (1 - rk);
      for (let i = 0; i < 8; i++) bursts.push({ t: T.boom + 0.02 * i, p: W.laneP.clone().add(M(Math.cos(i * 0.8) * 3, 0.2, Math.sin(i * 0.8) * 3)), r: 1.2, col: '#e8eef2', n: 3, op: 0.6, rise: 0.4 });
      if (W.landed(t)) bursts.push({ t: T.land, p: W.roofP.clone(), r: 2.0, col: '#ece8e2', n: 10, op: 0.55, rise: 0.3 }); } }
  if (W.shName === 'roof' && W.slurp > 2.0) { /* the slurp is a sound */ }
  if (bursts.length) { W.smoke.visible = true; W.smoke.update(t, bursts, W.shName === 'slow' ? 2.4 : 1.3); }
  W.fxA.set(t, afx);
  overlays(t);
  const shake = W.shName === 'cart' && t > T.boom ? 1.4 * Math.exp(-(t - T.boom) * 3) : W.shName === 'bonk' && t > T.bonk ? 0.5 * Math.exp(-(t - T.bonk) * 8) : W.shName === 'flight' && t > T.land - 0.05 ? 0.8 * Math.exp(-(t - T.land) * 5) : 0;
  frame(ctx, t, sh, { steady: true, shake, flash: W.shName === 'cart' && t > T.boom ? 0.5 * Math.exp(-(t - T.boom) * 10) * (t - T.boom > 2 / 60 ? 1 : 0) : 0, flashColor: '#bfefff', shadowSpan: W.set === 'drive' ? 30 : 14, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: Object.values(AV) });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.02; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = `#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }
    .tmr { position: absolute; left: 540px; top: 300px; transform: translateX(-50%); padding: 8px 34px 12px; background: #111; border: 8px solid #ff3399; border-radius: 20px; font-family: 'ITTInter', sans-serif; font-weight: 900; font-size: 96px; color: #fff; opacity: 0; font-variant-numeric: tabular-nums; }
    .labs { position: absolute; left: 70px; top: 250px; width: 800px; font-family: 'ITTInter', sans-serif; font-weight: 900; opacity: 0; }
    .labs .lab { display: inline-block; margin: 0 0 18px; padding: 6px 22px 10px; font-size: 50px; color: #061630; background: #7fd8ff; border-radius: 12px; box-shadow: 0 8px 0 rgba(0,0,0,0.4); display: block; width: max-content; }
    .labs .ms { margin-top: 26px; font-size: 130px; color: #ffd21f; -webkit-text-stroke: 10px #061630; paint-order: stroke; }
    .slw { position: absolute; left: 80px; top: 260px; font-family: 'ITTInter', sans-serif; font-weight: 900; font-size: 70px; color: #fff; background: #ff3399; padding: 4px 24px 10px; border-radius: 14px; opacity: 0; letter-spacing: 3px; }`;
    document.head.appendChild(st); const stage = document.getElementById('stage');
    _ov.timer = document.createElement('div'); _ov.timer.className = 'tmr'; stage.appendChild(_ov.timer);
    _ov.labels = document.createElement('div'); _ov.labels.className = 'labs'; stage.appendChild(_ov.labels);
    _ov.slow = document.createElement('div'); _ov.slow.className = 'slw'; _ov.slow.textContent = 'SLOW-MO'; stage.appendChild(_ov.slow); }
  await loadAlti(['neutral', 'happy', 'scared', 'dizzy', 'pain', 'cry', 'sad', 'focused', 'determined', 'skeptic', 'smug', 'nervous', 'shocked']);
  await loadPF(['street-diner-40fc87', 'rooftop-billboard-48a23e', 'tyre-stack-ad4692', 'traffic-cone-247748', 'oxygen-tank-223f7f', 'soda-vending-machine-4a5347']);
  await loadVillagers(['rolf', 'timmy_tommy_nook']);
  await A.loadCoupeSrc();
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, sc) => { const c = makeCharacter({ avatar: av, alti, caustic: false, scale: QS }); c.alti = !!alti; c.sc = sc; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, YSC); W.bro = mk(AV.bro, true, BSC); W.ex1 = mk(AV.ex1, false, XSC); W.ex2 = mk(AV.ex2, false, XSC); W.ex3 = mk(AV.ex3, false, XSC); W.ex4 = mk(AV.ex4, false, XSC);
  W.cast = [W.you, W.bro, W.ex1, W.ex2, W.ex3, W.ex4];
  W.m = new Map(W.cast.map((c) => [c, measure(c)]));
  { rs(W.you); W.you.root.position.set(0, 0, 0); W.you.root.updateMatrixWorld(true); W.sx = Math.sign(W.you.arms[0].getWorldPosition(v3()).x) || 1; }
  W.leftSide = W.sx > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide;
  for (const c of W.cast) c.sx = W.sx;
  W.props = []; W.fx = []; W.roomLights = []; W.lightsBy = {};
  const prop = (o) => { scene.add(o); W.props.push(o); o.visible = false; return o; };
  const fx = (o) => { scene.add(o); W.fx.push(o); o.visible = false; return o; };
  W.sets = {};
  const setG = (k) => { const g = new THREE.Group(); g.name = k; scene.add(g); W.sets[k] = g; W.lightsBy[k] = []; return g; };
  const pfAt = (id, k, x, y, z, o = {}) => { const m = pf(id, { ...o }); m.position.copy(L(k, x, y, z)); W.sets[k].add(m); return m; };
  W.rimP = new THREE.DirectionalLight(RIM.pink, 0); W.rimC = new THREE.DirectionalLight(RIM.cyan, 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  // ground textures
  const asphalt = (lines) => { const t = T7.canvasTex(1024, 1024, (c, w, h) => { c.fillStyle = '#3d3f44'; c.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const g = 50 + 40 * hash(i); c.fillStyle = `rgba(${g},${g},${g + 4},0.35)`; c.fillRect(hash(i * 2) * w, hash(i * 3) * h, 2, 2); }
      for (let i = 0; i < 18; i++) { c.strokeStyle = 'rgba(20,20,22,0.25)'; c.lineWidth = 2; c.beginPath(); c.moveTo(hash(i + 50) * w, hash(i + 60) * h); c.bezierCurveTo(hash(i + 70) * w, hash(i + 80) * h, hash(i + 90) * w, hash(i + 95) * h, hash(i + 99) * w, hash(i + 40) * h); c.stroke(); }
      if (lines) lines(c, w, h); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const plane = (k, mat, w, d, x, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w * S, d * S), mat); p.rotation.x = -Math.PI / 2; p.position.copy(L(k, x, y, z)); p.receiveShadow = true; W.sets[k].add(p); return p; };
  const grass = new THREE.MeshStandardMaterial({ color: '#5f9a3c', roughness: 0.95, map: T7.canvasTex(512, 512, (c, w, h) => { c.fillStyle = '#5f9a3c'; c.fillRect(0, 0, w, h); for (let i = 0; i < 6000; i++) { c.fillStyle = hash(i) > 0.5 ? 'rgba(40,90,30,0.5)' : 'rgba(140,190,80,0.4)'; c.fillRect(hash(i * 2) * w, hash(i * 3) * h, 2, 4); } }) });
  grass.map.wrapS = grass.map.wrapT = THREE.RepeatWrapping; grass.map.repeat.set(40, 40);
  // ---- the TEST TRACK: an asphalt strip with lane marks running +z to the foam barrier
  { const k = 'track'; setG(k);
    plane(k, grass, 300, 300, 0, -0.02, 0);
    const tr = asphalt((c, w, h) => { c.fillStyle = '#f2f2ea'; for (let y = 0; y < h; y += 128) c.fillRect(w / 2 - 6, y, 12, 64); c.fillRect(30, 0, 14, h); c.fillRect(w - 44, 0, 14, h); }); tr.repeat.set(1, 8);
    plane(k, new THREE.MeshStandardMaterial({ map: tr, roughness: 0.85 }), 8, 90, 0, 0.0, -30);
    const bar = A.foamBarrier(4.2); bar.position.copy(Lt(0, 0, 3.4)); W.sets[k].add(bar);
    const chev = T7.canvasTex(512, 256, (c, w, h) => { c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h); c.fillStyle = '#1b1b1b'; c.font = '900 120px sans-serif'; c.textAlign = 'center'; c.fillText('CRASH', w / 2, 120); c.font = '900 80px sans-serif'; c.fillText('TEST ZONE', w / 2, 220); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.4 * S, 1.2 * S), new THREE.MeshStandardMaterial({ map: chev, roughness: 0.6 })); sg.position.copy(Lt(0, 2.15, 3.9)); sg.rotation.y = Math.PI; W.sets[k].add(sg);
    for (const s of [1, -1]) { const post = new THREE.Mesh(new THREE.BoxGeometry(0.08 * S, 2.2 * S, 0.08 * S), new THREE.MeshStandardMaterial({ color: '#888' })); post.position.copy(Lt(s * 1.1, 1.1, 3.95)); post.castShadow = true; W.sets[k].add(post); }
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) pfAt('traffic-cone-247748', k, s * 4.4, 0, -2 - i * 4);
    for (const [x, z] of [[-3.2, 3.3], [3.4, 4.6], [-4.2, 2.6], [5.6, 4.5], [5.5, -6], [-5.5, -9]]) pfAt('tyre-stack-ad4692', k, x, 0, z);
    // a far line of trees / grandstand blocks for depth
    for (let i = 0; i < 14; i++) { const tr2 = new THREE.Mesh(new THREE.ConeGeometry((1.5 + hash(i) * 1.2) * S, (4 + hash(i + 2) * 3) * S, 8), new THREE.MeshStandardMaterial({ color: hash(i + 4) > 0.5 ? '#3f7a34' : '#4f8a3a', roughness: 0.9 })); tr2.position.copy(Lt(-40 + i * 6.5, 2.5, 26 + hash(i + 9) * 8)); tr2.castShadow = true; W.sets[k].add(tr2); }
    const stand2 = new THREE.Mesh(new THREE.BoxGeometry(18 * S, 4 * S, 4 * S), new THREE.MeshStandardMaterial({ color: '#cfd6de', roughness: 0.7 })); stand2.position.copy(Lt(-16, 2, -18)); stand2.rotation.y = 0.2; W.sets[k].add(stand2);
  }
  // ---- the DRIVE-THRU: the diner, a lane down its right side to the window, the menu board, a picnic table, the rooftop billboard
  { const k = 'drive'; setG(k);
    plane(k, grass, 300, 300, 0, -0.02, 0);
    const lot = asphalt((c, w, h) => { c.fillStyle = '#f2f2ea'; for (let i = 0; i < 6; i++) c.fillRect(i * 170 + 20, 40, 10, 300); c.fillStyle = '#ffd21f'; c.fillRect(0, h * 0.62, w, 10); }); lot.repeat.set(3, 3);
    plane(k, new THREE.MeshStandardMaterial({ map: lot, roughness: 0.85 }), 40, 40, 0, 0.0, 0);
    const db = pfBox('street-diner-40fc87'); console.warn('diner box', db.min.toArray().map((x) => x.toFixed(2)), db.max.toArray().map((x) => x.toFixed(2)));
    W.diner = pfAt('street-diner-40fc87', k, 0, 0, -4, { ry: Math.PI / 2 });   // its long side along z, the front facing +x
    W.dinerTop = db.max.y; W.roofY = qn('roofy', db.max.y * 0.78);
    // the lane: east of the diner, the car facing -z toward the window
    W.laneYaw = Math.PI; W.laneP = Ld(qn('lnx', 4.4), 0, qn('lnz', 3.5)); W.winSide = -1;
    W.winP = Ld(qn('wnx', 2.35), 0.55, qn('wnz', -1.6)); W.car2P = Ld(qn('lnx', 4.4), 0, qn('c2z', -2.2));
    // the drive-thru window booth on the diner's east wall
    const booth = new THREE.Group(); booth.position.copy(Ld(2.15, 0, -1.6)); W.sets[k].add(booth);
    { const bm = new THREE.MeshStandardMaterial({ color: '#e0242f', roughness: 0.5 }); const bx = new THREE.Mesh(new THREE.BoxGeometry(0.8 * S, 2.6 * S, 2.2 * S), bm); bx.position.y = 1.3 * S; bx.castShadow = true; bx.receiveShadow = true; booth.add(bx);
      const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2 * S, 0.8 * S), new THREE.MeshStandardMaterial({ color: '#202830', roughness: 0.1 })); win.position.set(0.405 * S, 1.45 * S, 0); win.rotation.y = Math.PI / 2; booth.add(win);
      const aw = new THREE.Mesh(new THREE.BoxGeometry(0.7 * S, 0.06 * S, 1.6 * S), new THREE.MeshStandardMaterial({ color: '#ffd21f' })); aw.position.set(0.7 * S, 2.05 * S, 0); aw.rotation.z = -0.25; aw.castShadow = true; booth.add(aw);
      const sgn = A.signPlane(1.6, 0.45, 512, (c, w, h) => { c.fillStyle = '#ffd21f'; c.fillRect(0, 0, w, h); c.fillStyle = '#e0242f'; c.font = '900 92px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('PICK UP', w / 2, h / 2 + 4); }); sgn.position.set(0.41 * S, 2.3 * S, 0); sgn.rotation.y = Math.PI / 2; booth.add(sgn); }
    // Timmy stands in the window opening (his lower half hidden by the booth): the window is cut by placing him inside the box front
    // the menu board on two posts beside the lane, before the window
    { const mb = A.signPlane(2.2, 1.5, 768, (c, w, h) => { c.fillStyle = '#1b1b1b'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd21f'; c.font = '900 64px sans-serif'; c.fillText('MENU', 30, 76);
        const items = [['BURGER', '4.99', '#e0242f'], ['FRIES', '2.49', '#ffd21f'], ['SODA XL', '1.99', '#1ab2ff'], ['NUGGETS', '3.99', '#ff7a1a'], ['SHAKE', '2.99', '#ff3399']];
        items.forEach(([n, p, col], i) => { c.fillStyle = col; c.beginPath(); c.arc(60, 150 + i * 92, 28, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '800 52px sans-serif'; c.fillText(n, 110, 168 + i * 92); c.fillText('$' + p, w - 210, 168 + i * 92); }); }, { glow: 0.35 });
      mb.position.copy(Ld(6.3, 1.65, 6.5)); mb.rotation.y = -Math.PI / 2 + 0.35; W.sets[k].add(mb);
      for (const s of [1, -1]) { const po = new THREE.Mesh(new THREE.BoxGeometry(0.1 * S, 1.0 * S, 0.1 * S), new THREE.MeshStandardMaterial({ color: '#333' })); po.position.copy(Ld(6.3 + 0.35 * s * Math.sin(0.35), 0.5, 6.5 + s * 0.9)); W.sets[k].add(po); } }
    // kerbs along the lane
    for (const x of [3.1, 5.9]) { const kb = new THREE.Mesh(new THREE.BoxGeometry(0.25 * S, 0.15 * S, 16 * S), new THREE.MeshStandardMaterial({ color: '#d8d6cf', roughness: 0.8 })); kb.position.copy(Ld(x, 0.075, 4)); kb.castShadow = true; kb.receiveShadow = true; W.sets[k].add(kb); }
    // the picnic table (anime extras) west-south of the lane
    { const tm = new THREE.MeshStandardMaterial({ color: '#b5651d', roughness: 0.8 }); const tg = new THREE.Group(); tg.position.copy(Ld(qn('ptx', -1.0), 0, qn('ptz', 4.6))); W.sets[k].add(tg);
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.8 * S, 0.06 * S, 0.8 * S), tm); top.position.y = 0.75 * S; top.castShadow = true; tg.add(top);
      for (const s of [1, -1]) { const bn = new THREE.Mesh(new THREE.BoxGeometry(1.8 * S, 0.05 * S, 0.3 * S), tm); bn.position.set(0, qn('bny', 0.45) * S, s * 0.6 * S); bn.castShadow = true; tg.add(bn);
        for (const s2 of [1, -1]) { const lg = new THREE.Mesh(new THREE.BoxGeometry(0.06 * S, 0.75 * S, 1.4 * S), tm); lg.position.set(s2 * 0.75 * S, 0.37 * S, 0); lg.rotation.x = 0; tg.add(lg); } }
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.3 * S, 0.5 * S, 12, 1, true), new THREE.MeshStandardMaterial({ color: '#e0242f', side: THREE.DoubleSide })); umb.position.y = 2.3 * S; tg.add(umb);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * S, 0.025 * S, 2.3 * S, 8), new THREE.MeshStandardMaterial({ color: '#ddd' })); pole.position.y = 1.15 * S; tg.add(pole);
      W.benchP = [Ld(qn('ptx', -1.0) - 0.4, qn('sty', 0.47), qn('ptz', 4.6) + 0.6), Ld(qn('ptx', -1.0) + 0.4, qn('sty', 0.47), qn('ptz', 4.6) - 0.6)]; W.benchYaw = Math.PI; }
    pfAt('soda-vending-machine-4a5347', k, -3.6, 0, 1.2, { ry: 0.3 });
    // the rooftop billboard: TOY FAN TV
    { const bb = pfAt('rooftop-billboard-48a23e', k, qn('bbx', -0.5), W.roofY, qn('bbz', -6.2), { ry: qn('bbr', 0.3) });
      const bbb = pfBox('rooftop-billboard-48a23e'); console.warn('billboard box', bbb.min.toArray().map((x) => x.toFixed(2)), bbb.max.toArray().map((x) => x.toFixed(2)));
      const face2 = A.signPlane(6.6, 3.2, 1024, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#ff3399'); g.addColorStop(1, '#1ab2ff'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = '#ffffff'; c.font = '900 210px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeStyle = '#1b1b1b'; c.lineWidth = 18; c.strokeText('TOY FAN TV', w / 2, h * 0.45); c.fillText('TOY FAN TV', w / 2, h * 0.45);
        c.font = '800 70px sans-serif'; c.fillText('new videos every week', w / 2, h * 0.8); }, { glow: 0.25 });
      face2.position.set(0, qn('bfy', 3.95) * S, qn('bfz', 0.12) * S); bb.add(face2); face2.scale.setScalar(1 / S); }
    W.roofP = Ld(qn('rfpx', 0.0), W.roofY, qn('rfpz', -3.2));
    W.roofCarP = W.roofP.clone().add(M(0, qn('rcy', 0.9), 0));
    // more of the street: a few blocks behind for depth
    for (let i = 0; i < 6; i++) { const b2 = new THREE.Mesh(new THREE.BoxGeometry((5 + 3 * hash(i)) * S, (6 + 8 * hash(i + 1)) * S, 6 * S), new THREE.MeshStandardMaterial({ color: ['#e9d8c4', '#cfd8e6', '#f2e0e8', '#d9e6cf'][i % 4], roughness: 0.8 })); b2.position.copy(Ld(-24 + i * 9, (3 + 4 * hash(i + 1)), -22)); b2.castShadow = true; W.sets[k].add(b2); }
  }
  // ---- the X-RAY cutaway: a blueprint wall, the glowing column
  { const k = 'xray'; setG(k);
    const bp = A.blueprint(10, 16); bp.position.copy(Lx(0, 2, -3)); W.sets[k].add(bp);
    const bp2 = A.blueprint(10, 16); bp2.position.copy(Lx(0, 2, 3)); bp2.rotation.y = Math.PI; W.sets[k].add(bp2);
    const bp3 = A.blueprint(10, 16); bp3.position.copy(Lx(-3, 2, 0)); bp3.rotation.y = Math.PI / 2; W.sets[k].add(bp3);
    const bp4 = A.blueprint(10, 16); bp4.position.copy(Lx(3, 2, 0)); bp4.rotation.y = -Math.PI / 2; W.sets[k].add(bp4);
    const fl = A.blueprint(10, 10); fl.position.copy(Lx(0, -0.5, 0)); fl.rotation.x = -Math.PI / 2; W.sets[k].add(fl);
    W.xr = A.xray(); W.xr.position.copy(Lx(0, 1.4, 0)); W.xr.rotation.y = 0.0; W.sets[k].add(W.xr);
    const pl = new THREE.PointLight('#bfe8ff', 0, 8 * S, 1.6); pl.position.copy(Lx(1.2, 2.4, 1.6)); scene.add(pl); W.roomLights.push(pl); W.lightsBy[k].push([pl, 40]);
    const pl2 = new THREE.PointLight('#ff3399', 0, 8 * S, 1.6); pl2.position.copy(Lx(-1.4, 1.0, -0.8)); scene.add(pl2); W.roomLights.push(pl2); W.lightsBy[k].push([pl2, 25]); }
  // ---- the coupes
  W.car = A.coupe('#d8261e', { scale: CARK }); scene.add(W.car.root);
  W.car2 = A.coupe('#19b7e6', { sticker: 'TOY FAN TV', scale: CARK }); scene.add(W.car2.root);
  for (const car of [W.car, W.car2]) { const wh = []; car.root.traverse((o) => { if (/^Cube\.00[1-4]/.test(o.name)) wh.push(o); }); car.wheelsSpin = (a) => { void a; }; }
  console.warn('coupe', W.car.L.toFixed(2), W.car.W.toFixed(2), W.car.H.toFixed(2), 'seatZ', W.car.seatZ.toFixed(2), 'dashZ', W.car.dashZ.toFixed(2));
  // Bro's seat: hips onto the driver's cushion (car-local units)
  { const c = W.bro, car = W.car; car.root.position.set(0, 0, 0); car.root.rotation.set(0, 0, 0); car.root.updateMatrixWorld(true);
    setParent(c.root, car.root); rs(c); c.root.scale.setScalar(BSC); sitPose(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const hipW = c.hips.getWorldPosition(v3()), seat = car.seatW(1), thigh = W.m.get(c).legT * BSC;
    W.seatLocal = v3(seat.x - hipW.x, seat.y + thigh * qn('thk', 1.0) - hipW.y + qn('sdy', 0.0) * S, seat.z - hipW.z + qn('sdz', 0.04) * S);
    // the lean that puts the forehead on the wheel plane (plus a pushed-out plane in metres)
    const wheelC = car.wheel.getWorldPosition(v3()), n = v3(0, 0, -1).applyQuaternion(car.wheel.getWorldQuaternion(new THREE.Quaternion()));   // toward the driver (the wheel's -z)
    const m = W.m.get(c);
    W.leanFor = (plane = 0) => { const key = plane.toFixed(3); W._lc = W._lc || {}; if (W._lc[key] != null) return W._lc[key];
      // keep the root where it is; search the torso lean where the head front reaches the plane
      const save = c.root.position.clone(); c.root.position.copy(W.seatLocal); let lo = 0, hi = 1.4;
      // the forehead aims at the hub, pushed back along the wheel's axis by the plane (pillow / bag): the lean that comes closest
      const hubC = car.hubW(), tgt = hubC.clone().addScaledVector(n, (plane + 0.03) * S); let best = 0, bd = 1e9;
      for (let i = 0; i <= 140; i++) { const mid = hi * i / 140; c.torso.rotation.x = mid; c.root.updateMatrixWorld(true);
        const hf = c.head.localToWorld(m.hFront.clone()); const d = hf.distanceTo(tgt); if (d < bd) { bd = d; best = mid; } }
      lo = best; void wheelC;
      c.torso.rotation.x = 0; c.root.position.copy(save); return (W._lc[key] = lo); };
    console.warn('seat', W.seatLocal.toArray().map((x) => (x / S).toFixed(2)), 'lean0', W.leanFor(0).toFixed(2)); }
  // the car on the drive-thru: lane position and the flight onto the roof
  W.carD = (t) => { if (t < T.boom) return W.laneP.clone(); const b = t - T.boom, d = T.land - T.boom; if (b >= d) return W.roofCarP.clone();
    const u = b / d, p = lp3(W.laneP, W.roofCarP, u); p.y += Math.sin(Math.PI * u) * qn('arc', 7) * S + (W.roofCarP.y - W.laneP.y) * 0; return p; };
  W.landed = (t) => t >= T.land;
  W.carT = (t) => Lt(0, 0, carTrackZ(t, T.stop));
  // ---- props
  W.helmet = prop(A.helmet(0.17)); W.goggles = prop(A.goggles(0.27)); W.clip = prop(A.clipboard()); W.tape = prop(A.tapeRoll());
  W.pillow = prop(A.pillow(0.36, 0.2, 0.3)); W.sack = prop(A.sack()); W.cup = prop(A.cup(0.2)); W.punch = prop(new THREE.Mesh(new THREE.CylinderGeometry(0.02 * S, 0.006 * S, 0.12 * S, 10), new THREE.MeshStandardMaterial({ color: '#c8ccd2', metalness: 0.9, roughness: 0.3 }))); W.punch.geometry.rotateX(Math.PI / 2);
  W.cart = prop(A.cart(1)); W.cartLen = 0.45;
  W.tank = prop(pf('oxygen-tank-223f7f', { s: 0.7 }));
  W.hose = prop(new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#1d1d22', roughness: 0.5 }))); W.hose.set = (a, b) => { const mid = lp3(a, b, 0.5).add(M(0, -0.25, 0)); const cv = new THREE.QuadraticBezierCurve3(a, mid, b); W.hose.geometry.dispose(); W.hose.geometry = new THREE.TubeGeometry(cv, 24, 0.012 * S, 6); W.hose.position.set(0, 0, 0); };
  W.bagS = prop(A.airbag(qn('bagr', 0.25))); W.bagS.scale.z = BAGZ; W.bagM = prop(A.airbag(BMR));
  W.band = prop(new THREE.Mesh(new THREE.BoxGeometry(0.12 * S, 0.035 * S, 0.02 * S), new THREE.MeshStandardMaterial({ color: '#f2d2b0', roughness: 0.8 })));
  W.stars = prop(new THREE.Group()); for (let i = 0; i < 5; i++) { const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.035 * S), new THREE.MeshBasicMaterial({ color: '#ffd21f' })); st.position.set(Math.cos(i * 1.256) * 0.18 * S, 0, Math.sin(i * 1.256) * 0.18 * S); W.stars.add(st); }
  // attach: the helmet on Bro's head (crooked), the goggles on You's forehead, the bandage across Bro's nose
  { const c = W.bro, m = W.m.get(c); W.props.splice(W.props.indexOf(W.helmet), 1); c.head.add(W.helmet); W.helmet.position.copy(m.hTop).add(v3(0, -0.06 * S, 0)); W.helmet.rotation.set(-0.15, 0, qn('hcr', 0.32)); W.helmet.scale.setScalar(qn('hk', 1.0)); W.props.push(W.helmet);
    W.props.splice(W.props.indexOf(W.band), 1); c.head.add(W.band); W.band.position.copy(m.hFront).add(v3(0, -0.09 * S, 0.012 * S)); W.band.rotation.z = 0.2; W.props.push(W.band); }
  { const c = W.you, m = W.m.get(c); W.props.splice(W.props.indexOf(W.goggles), 1); c.head.add(W.goggles); W.goggles.position.copy(m.hCtr).add(v3(0, m.hHalf * 0.72, 0)); W.goggles.rotation.x = -0.12; W.props.push(W.goggles); }
  // the hub glow (propellant)
  W.hubLight = new THREE.PointLight('#ff7a1a', 0, 2 * S, 1.6); scene.add(W.hubLight);
  // ---- villagers
  W.vill = {}; const VH = 0.8 * 1.53 * S;
  for (const id of ['rolf', 'timmy_tommy_nook']) { const v = makeVillager(id, { unit: VH }); scene.add(v.root); v.root.visible = false; W.vill[id] = v; }
  // ---- effects
  W.smoke = fx(E.puffs(220)); W.fxA = installActionFX(ctx);
  W.ring = fx(new THREE.Mesh(new THREE.RingGeometry(0.9 * S, 1.0 * S, 96), new THREE.MeshBasicMaterial({ color: '#1ab2ff', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))); W.ring.geometry.rotateX(-Math.PI / 2);
  // ---- the sky: Ponlai day plates
  W.skies = {};
  { const plates = [], GAIN = [1.07, 0.99, 0.99, 0.95, 2.6, 2.53]; for (let i = 0; i < 6; i++) plates.push({ tex: await loadPlate(`/web/assets/ponlai/fight_sky${i}.jpg`), yaw: -i * 60, pitch: 10, fov: 54, aspect: 16 / 9, gain: GAIN[i] });
    W.skies.day = skyRing(scene, plates, { gain: 1.0, sea: '#8aa070', low: '#9cc0e0', top: '#4a86d2', fadeTop: 0.35 }); }
  // ---- the finish
  ctx.sky.visible = false;
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  heightFog(scene, { colour: '#d6e4ec', density: 0.0002, top: 6, falloff: 0.03, far: 3000 });
  W.pl = installPonlai(ctx, { key: 0.18, strength: 0.4, minEx: 0.55, maxEx: 1.25,
    localTone: { hinge: 0.18, high: 0.24, low: 0.16, width: 90 },
    lut: { shadows: { tint: [-0.012, 0.0, 0.016], sat: 1.0 }, mids: { tint: [0.006, 0.002, -0.006], sat: 1.08 }, highs: { tint: [0.014, 0.007, -0.01], sat: 0.97 }, contrast: 0.06 }, lutIntensity: 1 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.shots = shots();
  window.__ep846 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, +(+v).toFixed(2)]))));
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  T.cuts = Object.fromEntries(W.shots.map((x) => [x.name, +x.t0().toFixed(3)]));
  T.fx = { stop: T.stop, bonk: T.bonk, hit2: T.hit2, hit3: T.hit3, bag3: T.bag3, fire: T.fire, gas: T.gas, slow: T.slow, tap: T.tap, boom: T.boom, land: T.land };
  return expose(ctx, renderAt, 1.0, T);
}
