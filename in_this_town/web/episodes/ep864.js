// ep864 "Zombies at the Door and You're Stuck in the Elevator": a remake of YouTube cdon77EG4Wk (Marcos3DFilms), scene for
// scene on its ORIGINAL soundtrack (build/ep864/mix.wav = the original audio; tools/ep864/mktl.py makes the timeline from its
// words). ~59 s, 9:16. One cut-away apartment tower (engine/zomb864.js) holds every set, so the last shot can pull back and
// show all of it: the lobby (zombies chase you into the lift), the shaft (you ride up and stop between floors; zombies fall
// onto your roof; you wedge the handrail under the hatch; it bends; you ride to the top and squash them flat on the ceiling),
// the power cut, the pried door, the pile filling the shaft, the cable you chop on the roof (the car stomps the pile into the
// basement), the stairwell (the piano you shove down: it corks the stairs), the penthouse (the last zombie on the treadmill
// chasing a steak lights the place) and the roof at night (grill, deck chairs, the neighbour who doesn't bite).
// Every state is a pure function of t (any frame renders on its own). Debug: ?dbgcam=x,y,z,lx,ly,lz,fov (metres)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import * as K from '../engine/vfxkit/index.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { installActionFX } from '../engine/actionfx.js';
import * as T7 from '../engine/toaster769.js';
import * as TB from '../engine/toast847.js';
import * as B from '../engine/bus852.js';
import * as Zm from '../engine/zomb864.js';

const { S, M, hash } = T7;
const { FH, ROOF, BASE, CAB, STAIR, flight } = Zm;
let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const EPID = 'ep864';
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93, LSC = 1.0;
const G = 9.8;
const AV = { you: 'farm_beanie_guy' };
const ZAV = ['farm_city_man', 'farm_claire', 'farm_casey', 'farm_marcus_hardhat', 'farm_city_woman', 'farm_daniel', 'farm_old_man', 'farm_ep39_worker_b', 'farm_chloe', 'farm_john'];
const NZ = 32, NB = 70;
const ZSKIN = '#86b46a';

// ---- light: the warm recipe (ep850 flag, itt-renderer 27b1bbb): a ~3200-3500 K amber key, a cool dim fill, cream whites,
// vivid and clear (no Ponlai, no haze, no bloom)
const WK = '#ffd29e';
const BASEE = { ...DAY, ...P({ top: '#4a86d0', horizon: '#ffd2a0', haze: '#e8c8a8', sunColor: WK, hemiSky: '#c4d2ec', hemiGround: '#6a5040' }),
  sunDisc: 0, bloom: 0, vig: 0, saturation: qn('sat', 1.3), contrast: qn('con', 1.12), clarity: qn('cla', 0.4), fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const DAYE = { ...BASEE, sunDir: v3(-0.42, 0.62, 0.66), sunI: qn('dsun', 2.0), hemiI: 0.42, amb: 0.05, envI: 0.38, bounce: 0.3, exposure: qn('dx', 1.3) };
const NIGHTE = { ...BASEE, ...P({ top: '#0a1430', horizon: '#2a3866', haze: '#1a2244', sunColor: '#ffc88a', hemiSky: '#8ea0d0', hemiGround: '#40342a' }),
  sunDir: v3(-0.5, 0.7, 0.55), sunI: qn('nsun', 1.5), hemiI: 0.75, amb: 0.06, envI: 0.3, bounce: 0.3, exposure: qn('nx', 1.75), stars: 1, moon: 1 };

// ---- helpers (ep855's)
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], sc = c.root.scale.x, a = c.J.ua * QS * sc, b = c.J.fa * QS * sc, S0 = arm.getWorldPosition(v3());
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
function armsDown(c) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, c.sx[i] * 0.06); }); c.elbow?.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
function stand(c, p, yaw = 0, sc = LSC) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; c.root.scale.setScalar(sc); armsDown(c); c.root.updateMatrixWorld(true); }
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x * S / c.root.scale.x, y * S / c.root.scale.x, z * S / c.root.scale.x)); };
function face(c, name, t, ph = 0.3, o = {}) { if (c.alti) c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = Math.atan2(Math.sin(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z)), Math.cos(Math.atan2(p.x - n.x, p.z - n.z) - Math.atan2(f.x, f.z))); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.15 * S, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function sitPose(c, k = 1, shin = 1) { c.legs.forEach((l) => { l.rotation.x = -1.5 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k * shin; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
function armsUp(c, k = 1) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0, 0, c.sx[s] * 2.6 * k); if (c.elbow) c.elbow[s].rotation.x = -0.3 * k; } }
function walkPose(c, t, sp = 8, amp = 0.5, lean = 0.05) {
  const p = Math.sin(t * sp), q = Math.cos(t * sp);
  c.legs[0].rotation.x = -p * 0.8 * amp; c.legs[1].rotation.x = p * 0.8 * amp;
  if (c.knee) { c.knee[0].rotation.x = (0.15 + Math.max(0, q) * 1.0) * amp; c.knee[1].rotation.x = (0.15 + Math.max(0, -q) * 1.0) * amp; }
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set((s ? -p : p) * 0.7 * amp, 0, c.sx[s] * 0.08); if (c.elbow) c.elbow[s].rotation.x = -0.4 * amp; }
  c.hips.position.y = (c.hipY ?? 2) + Math.abs(q) * 0.08 * amp; c.torso.rotation.x = lean;
}
function runPose(c, t, sp = 12, amp = 1, lean = 0.25) {
  const p = Math.sin(t * sp), q = Math.cos(t * sp);
  c.legs[0].rotation.x = -p * 0.95 * amp; c.legs[1].rotation.x = p * 0.95 * amp;
  c.knee[0].rotation.x = (0.25 + Math.max(0, q) * 1.3) * amp; c.knee[1].rotation.x = (0.25 + Math.max(0, -q) * 1.3) * amp;
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set((s ? -p : p) * 1.0 * amp, 0, c.sx[s] * 0.12); c.elbow[s].rotation.x = -1.3 * amp; }
  c.hips.position.y = (c.hipY ?? 2) + Math.abs(q) * 0.18 * amp; c.torso.rotation.x = lean;
}
function ragPose(c, cen, rx, ry, rz, t, flail = 1, sc = LSC) {
  c.root.visible = true; rs(c); c.root.scale.setScalar(sc); c.root.rotation.set(rx, ry, rz, 'YXZ'); c.root.updateMatrixWorld(true);
  const mid = (c.hipY ?? 2) * 1.05 * QS * sc;
  const off = v3(0, mid, 0).applyEuler(c.root.rotation); c.root.position.copy(cen).sub(off);
  const f = flail;
  c.legs[0].rotation.x = (-0.6 + 0.9 * Math.sin(t * 17)) * f; c.legs[1].rotation.x = (0.4 - 0.9 * Math.sin(t * 15 + 1)) * f; c.legs[0].rotation.z = 0.35 * f; c.legs[1].rotation.z = -0.35 * f;
  c.knee[0].rotation.x = (0.6 + 0.5 * Math.sin(t * 13)) * f; c.knee[1].rotation.x = (0.8 + 0.5 * Math.sin(t * 11 + 2)) * f;
  for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set((s ? 1 : -1) * 1.2 * Math.sin(t * 19 + s) * f, 0, c.sx[s] * (1.4 + 0.9 * Math.sin(t * 21 + s * 2)) * f); c.elbow[s].rotation.x = -0.8 * f; }
  c.neck.rotation.x = 0.3 * Math.sin(t * 23) * f; c.root.updateMatrixWorld(true);
}
function groundTo(c, y) { c.root.updateMatrixWorld(true); const bb = new THREE.Box3(); c.root.traverse((o) => { if (o.isMesh && o.visible) bb.expandByObject(o); }); c.root.position.y += M(0, y, 0).y - bb.min.y; c.root.updateMatrixWorld(true); }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
// zombie poses
function zArms(c, t, ph, k = 1) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-1.35 * k + 0.12 * Math.sin(t * 3 + ph + s * 1.7), 0, c.sx[s] * 0.12); if (c.elbow) c.elbow[s].rotation.x = -0.15; } c.neck.rotation.z = 0.25 * Math.sin(ph * 3); c.neck.rotation.x = 0.15; }
function zWalk(c, t, ph, amp = 0.55) { walkPose(c, t + ph, 5.2, amp, 0.12); c.root.rotation.z = 0.06 * Math.sin((t + ph) * 2.6); zArms(c, t, ph); }
function kneel(c, k = 1) { c.legs.forEach((l) => { l.rotation.x = -0.15 * k; }); c.knee.forEach((n) => { n.rotation.x = 1.65 * k; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.shin ?? 1) * 0.95 * k; c.torso.rotation.x = 0.45 * k; }
function zTint(c) { c.root.traverse((o) => { if (o.isMesh && /(head|hand)$/i.test(o.material.name || '')) { o.material = o.material.clone(); o.material.color.multiply(new THREE.Color(ZSKIN)); if (o.material.emissiveMap) o.material.emissive.set('#9fd08a'); } }); }

// ---- the timeline (the original's word times)
let T = {};
function timeline() {
  const WD = ctx.TL.words;
  const w = (i, word, n = 1) => { let k = 0; for (const x of WD) if (x.line === i && x.w === word && ++k === n) return x.s; throw new Error('no ' + word + ' in line ' + i); };
  T = { end: ctx.dur };
  ctx.TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, {
    hiding: w(0, 'hiding'), zombies: w(0, 'zombies'), elev: w(0, 'elevator'),
    door: w(1, 'door'), shuts: w(1, 'shuts'), stuckA: w(1, 'stuck'), tin: w(1, 'tin'), can: w(1, 'can'),
    claw: w(2, 'claw'), gap: w(2, 'gap'), drag: w(2, 'drag'), openA: w(2, 'open'),
    rideA: w(3, 'ride'), stop: w(3, 'stop'), floors: w(3, 'floors'),
    facing: w(4, 'facing'), concrete: w(4, 'concrete'),
    floorUp: w(5, 'floor'), stumble: w(5, 'stumble'), shaft: w(5, 'shaft'), land: w(5, 'land'), roof: w(5, 'roof'),
    rip: w(6, 'rip'), handrail: w(6, 'handrail'), wedge: w(6, 'wedge'), hatch: w(6, 'hatch'),
    more: w(7, 'more'), piling: w(7, 'piling'), bar: w(7, 'bar'), bend: w(7, 'bend'),
    rideB: w(8, 'ride'), top: w(8, 'top'), squash: w(8, 'squash'), flat: w(8, 'flat'), ceiling: w(8, 'ceiling'),
    power: w(9, "power's"), stuckB: w(9, 'stuck'),
    pry: w(10, 'pry'), doorB: w(10, 'door'), barB: w(10, 'bar'), climb: w(10, 'climb'), topFloor: w(10, 'top'),
    below: w(11, 'below'), falling: w(11, 'falling'), pile: w(11, 'pile'), grows: w(11, 'grows'), upTo: w(11, 'you'),
    chop: w(12, 'chop'), cable: w(12, 'cable'), fire: w(12, 'fire'), axe: w(12, 'axe'), elevB: w(12, 'elevator'), stomps: w(12, 'stomps'), basement: w(12, 'basement'),
    rest: w(13, 'rest'), coming: w(13, 'coming'), stairs: w(13, 'stairs'),
    shove: w(14, 'shove'), piano: w(14, 'piano'), down: w(14, 'down'), stairsB: w(14, 'stairs'),
    takes: w(15, 'takes'), out: w(15, 'out'), plugs: w(15, 'plugs'), cork: w(15, 'cork'),
    still: w(16, 'still'), powerB: w(16, 'power'),
    lure: w(17, 'lure'), last: w(17, 'last'), treadmill: w(17, 'treadmill'), dangle: w(17, 'dangle'), steak: w(17, 'steak'), front: w(17, 'front'),
    runs: w(18, 'runs'), lights: w(18, 'lights'), come: w(18, 'come'),
    grill: w(19, 'grill'), deck: w(19, 'deck'), chair: w(19, 'chair'), neighbor: w(19, 'neighbor'), bite: w(19, 'bite'),
    congrats: w(20, 'congratulations'), penthouse: w(20, 'penthouse'), rent: w(20, 'rent'),
  });
  // derived beats
  T.inCab = T.elev + 0.45;                 // you're inside the car
  T.close0 = T.shuts - 0.05; T.close1 = T.shuts + 0.4;   // the doors shut
  T.sit = T.stuckA - 0.1;                    // you slide down the back wall
  T.dragA = T.drag - 0.05; T.dragB = T.openA + 0.15;     // they drag the doors open
  T.button = T.rideA - 0.1;                  // you hit the button
  T.up0 = T.rideA + 0.2; T.up1 = T.stop + 0.35;          // the ride up and the stop between floors
  T.cdo = T.facing - 0.15;                   // the car door opens on concrete
  T.fallA = [T.stumble + 0.55, T.shaft + 0.2, T.land + 0.05];   // three fall onto the roof (step-off times)
  T.fallB = [T.more + 0.05, T.piling + 0.0, T.piling + 0.45];  // three more
  T.ripT = T.rip + 0.05;                     // the rail comes off the wall
  T.wedgeT = T.wedge + 0.35;                 // ... wedged under the hatch
  T.bend0 = T.bar - 0.1; T.bend1 = T.e7 + 0.1;           // the bar bends
  T.ride0 = T.rideB + 0.2; T.ride1 = T.flat + 0.02;      // the ride to the very top (the squash on 'flat')
  T.out0 = T.power + 0.05;                   // the power goes out
  T.pull = T.pry - 0.1; T.pry0 = T.pry + 0.35; T.pry1 = T.barB + 0.35;   // you take the bar, pry the doors apart
  T.exit0 = T.climb - 0.05; T.exit1 = T.topFloor + 0.2;  // ... and climb out
  T.pile0 = T.e10 - 0.1; T.pile1 = T.upTo + 0.1;          // the pile grows
  T.swing1 = T.cable - 0.25; T.swing2 = T.fire - 0.05; T.snap = T.axe + 0.12;   // two axe swings; the cable snaps
  T.drop = T.elevB + 0.05; T.thud = T.stomps + 0.1; T.bottom = T.basement + 0.2;   // the car drops, hits the pile, reaches the basement
  T.push0 = T.shove - 0.1; T.edge = T.down - 0.05; T.tip = T.down + 0.25;   // the piano pushed to the edge, tipping over
  T.slide1 = T.out + 0.1; T.lodge = T.plugs + 0.2;        // down the flight; it lodges
  T.flick = T.powerB - 0.25;                 // the light switch (nothing happens)
  T.walk0 = T.lure - 0.05; T.onTM = T.treadmill + 0.3;    // the lure: the zombie steps onto the treadmill
  T.run0 = T.runs - 0.05; T.on = T.lights + 0.12;         // he runs; the lights come on
  T.night = T.l19 - 0.04;                    // the roof at night
  T.pGrill = T.grill - 0.1; T.pChair = T.deck - 0.05; T.pNb = T.neighbor - 0.1; T.sitR = T.bite - 0.35;
  T.pull0 = T.l20 - 0.2;
}

// ---- state functions (metres)
const LEVY = (L) => L * FH;
function cabY(t) {
  if (t < T.up0) return 0;
  if (t < T.up1) return 1.7 * easeInOut(smooth(T.up0, T.up1, t));
  if (t < T.ride0) return 1.7;
  if (t < T.ride1) { const u = smooth(T.ride0, T.ride1, t); return 1.7 + (FH * 4 - 1.7) * (u < 0.85 ? easeInOut(u / 0.85) * 0.985 : 0.985 + 0.015 * (u - 0.85) / 0.15); }
  if (t < T.drop) return FH * 4;
  if (t < T.thud) { const a = t - T.drop; return Math.max(FH * 4 - 0.5 * G * a * a, pileTop(t) + 0.12); }
  const u = smooth(T.thud, T.bottom, t), yH = pileTop(T.thud - 0.001) + 0.12; return lerp(yH, BASE + 0.95, 1 - (1 - u) * (1 - u));
}
const PILE_H = 12.4;
function pileH(t) { if (t < T.pile0) return BASE; const u = smooth(T.pile0, T.pile1, t); return BASE + 0.4 + (PILE_H - BASE - 0.4) * Math.pow(u, 0.85); }
function pileComp(t) { // the factor the car's stomp squeezes the pile by
  if (t < T.thud) return 1; const cb = cabY(t) - CAB.fl; return clamp((cb - BASE) / (PILE_H - BASE), 0.05, 1);
}
const pileTop = (t) => BASE + (pileH(t) - BASE) * pileComp(t);
function ldOpen(L, t) {
  if (L === 0) { if (t < T.close0) return 1; if (t < T.close1) return 1 - smooth(T.close0, T.close1, t); if (t < T.dragA) return 0; return easeOut(smooth(T.dragA, T.dragB, t)) * 0.95; }
  if (L === 2) return smooth(T.floorUp - 0.4, T.floorUp, t);
  if (L === 1 || L === 3) return smooth(T.pile0 - 0.4, T.pile0 + 0.1, t);
  if (L === 4) return 0.8 * easeOut(smooth(T.pry0, T.pry1, t));
  return 0;
}
function cabDoor(t) {
  if (t < T.button) return ldOpen(0, t);
  if (t < T.button + 0.3) return ldOpen(0, T.button) * (1 - smooth(T.button, T.button + 0.3, t));
  if (t < T.cdo) return 0;
  if (t < T.l5) return smooth(T.cdo, T.cdo + 0.4, t);
  if (t < T.l5 + 0.4) return 1 - smooth(T.l5, T.l5 + 0.4, t);
  if (t < T.pry0) return 0;
  return ldOpen(4, t);
}
const cabPos = (t) => M(0, cabY(t), 0);
const roofTop = (t) => cabY(t) + CAB.h + CAB.roof;

// the six zombies on the roof: where they land (metres, on the roof), their step-off level and time
const ROOFP = [[-0.65, -0.6], [0.55, -0.72], [0.15, 0.62], [-0.72, 0.45], [0.7, 0.3], [-0.05, -0.15]];
function roofZ(i, t) {   // Z4..Z9
  const tf = i < 3 ? T.fallA[i] : T.fallB[i - 3], L = 2, x0 = -4.8 + 0.5 * (i % 3), zd = -0.9 + 0.6 * (i % 3);
  const walkT0 = tf - 2.2 - 0.3 * (i % 3);
  const [rx, rz] = ROOFP[i];
  if (t < tf) { const u = clamp((t - walkT0) / (tf - walkT0)); return { mode: 'walk', p: v3(lerp(x0, X0D, u), LEVY(L), lerp(zd, 0, u)), yaw: Math.PI / 2 }; }
  const yTop = roofTop(Math.min(t, tf + 1)); const dy = LEVY(L) - yTop, tl = Math.sqrt(2 * Math.max(0.2, dy) / G);
  if (t < tf + tl) { const u = (t - tf) / tl; return { mode: 'fall', p: v3(lerp(X0D, rx, u), LEVY(L) - 0.5 * G * (t - tf) ** 2, lerp(0, rz, u)), u, tl }; }
  return { mode: 'roof', p: v3(rx, roofTop(t), rz), tl: tf + tl, i };
}
const X0D = -1.75;   // just outside a landing door
function squashK(t) { // the roof zombies' height factor as the car rises into the ceiling
  const gap = (ROOF - 0.3) - roofTop(t); return clamp(gap / 1.15, 0.16, 1);
}

// the piano: pushed to the edge, tipping, sliding down flight 3, lodging across the landing
const PIANO = { L: 0.75, H: 1.2, W: 1.5 };
function pianoAt(t) {
  const f = flight(3), z = f.zc;
  const xEdge = STAIR.r0 + PIANO.L / 2;
  if (t < T.push0) return { p: v3(7.55, LEVY(4), z), rz: 0, ry: 0 };
  if (t < T.edge) { const u = easeInOut(smooth(T.push0, T.edge, t)); return { p: v3(lerp(7.55, xEdge, u), LEVY(4), z), rz: 0, ry: 0 }; }
  if (t < T.tip) { const u = smooth(T.edge, T.tip, t); return { p: v3(xEdge - 0.25 * u, LEVY(4) - 0.15 * u, z), rz: f.slope * u * u, ry: 0 }; }
  if (t < T.slide1 + 0.9) { const a = t - T.tip, D = T.slide1 + 0.9 - T.tip, u = clamp((a / D) ** 1.6); const fu = 1 - u;
    const bump = 0.08 * Math.abs(Math.sin(a * 22)) * (1 - u * 0.5);
    return { p: v3(f.x(fu) + 0.0, f.y(fu) + 0.08 + bump, z), rz: f.slope + 0.15 * Math.sin(a * 9) * (1 - u), ry: 0.25 * Math.sin(a * 3) * u, u: fu }; }
  // lodged: across the landing, jammed against the flight above (the cork)
  const k = easeOut(smooth(T.slide1 + 0.9, T.lodge + 0.2, t));
  return { p: v3(lerp(f.x(0) + 0.1, 2.12, k), LEVY(3) + lerp(0.08, 0.02, k), lerp(z, -1.1, k)), rz: lerp(f.slope, 0.42, k), ry: 0, u: 0, lodged: k };
}
// the stair zombies: 4 on flight 3 (hit by the piano), 4 on flight 2 (stuck under the cork)
function stairZ(i, t) {
  const L = i < 4 ? 3 : 2, f = flight(L), j = i % 4;
  const u0 = 0.08 + 0.17 * j, u = clamp(u0 + 0.06 * Math.max(0, t - T.l13 + 0.4));
  if (L === 3) {
    const pu = (tt) => { const p = pianoAt(tt); return p.u ?? 1; };
    let th = null; for (let tt = T.tip; tt < T.slide1 + 0.95; tt += 1 / 120) { if (pu(tt) <= clamp(u0 + 0.06 * Math.max(0, tt - T.l13 + 0.4)) + 0.1) { th = tt; break; } }
    if (th == null || t < th) return { mode: 'climb', p: v3(f.x(u), f.y(u), f.zc + (j % 2 ? 0.3 : -0.3)), yaw: f.dir > 0 ? Math.PI / 2 : -Math.PI / 2, u };
    const a = t - th, uh = clamp(u0 + 0.06 * Math.max(0, th - T.l13 + 0.4)), p0 = v3(f.x(uh), f.y(uh) + 1.0, f.zc), rest = v3(1.95 + 0.15 * j, LEVY(3) + 0.25, 0.6 + 0.45 * j);
    const D = 0.75; if (a < D) { const k = a / D; return { mode: 'fly', p: lp3(p0, rest, k).add(v3(0, 1.6 * Math.sin(Math.PI * k), 0)), r: v3(a * 9, a * 4 + j, a * 7), th }; }
    return { mode: 'down', p: rest, j };
  }
  const ust = clamp(0.62 + 0.09 * j);   // stuck near the top of flight 2, under the piano
  const uu = Math.min(u + 0.25, ust);
  return { mode: t > T.lodge ? 'stuck' : 'climb', p: v3(f.x(uu), f.y(uu), f.zc + (j % 2 ? 0.3 : -0.3)), yaw: f.dir > 0 ? Math.PI / 2 : -Math.PI / 2, u: uu };
}

// ---- shots
const SH = [];
function shots() {
  const add = (name, t0, cam) => SH.push({ name, t0: () => t0(), t1: () => 0, f: cam });
  const C = (px, py, pz, lx, ly, lz, fov) => ({ pos: M(px, py, pz), look: M(lx, ly, lz), fov });
  add('lobby', () => 0, (u) => C(-3.5 + 0.9 * u, 1.55, 6.9 - 0.5 * u, -3.35 + 1.0 * u, 1.05, 0, qn('f1', 56)));
  add('shut', () => T.door - 0.12, (u) => C(0.15, 1.45, 5.0 - 0.3 * u, -0.1, 1.05, -0.2, qn('f2', 54)));
  add('claw', () => T.claw - 0.2, (u) => C(-5.4 + 0.3 * u, 1.6, 4.3, -1.95, 1.1, -0.1, qn('f3', 52)));
  add('rideup', () => T.rideA - 0.12, (u, t) => { const y = cabY(t); return C(0.6, 2.1 + 0.4 * u, 9.6, -0.6, 1.6 + y * 0.5, 0, qn('f4', 54)); });
  add('concrete', () => T.facing - 0.25, (u) => C(0.95 - 0.1 * u, 1.7 + 1.55, 4.2, -0.85, 1.7 + 1.15, -0.1, qn('f5', 56)));
  add('floorup', () => T.floorUp - 0.15, (u) => C(-3.4 + 0.4 * u, LEVY(2) + 1.6, 6.6, -2.7, LEVY(2) + 1.05, -0.2, qn('f6', 56)));
  add('fall', () => T.stumble + 0.45, (u) => C(0.0, 4.9, 8.6 - 0.4 * u, -0.45, 4.6, 0, qn('f7', 56)));
  add('rail', () => T.rip - 0.2, (u) => C(0.25, 1.7 + 1.75, 5.0 - 0.3 * u, -0.05, 1.7 + 1.55, -0.3, qn('f8', 60)));
  add('pile', () => T.more - 0.15, (u) => C(0.5, 1.7 + 2.1, 5.9 - 0.4 * u, 0.0, 1.7 + 1.9, -0.2, qn('f9', 62)));
  add('ride', () => T.rideB - 0.1, (u, t) => { const y = cabY(t); return C(1.4, y + 1.9, 7.6, -0.2, y + 1.7, 0, qn('f10', 58)); });
  add('squash', () => T.squash - 0.3, (u, t) => { const y = Math.min(cabY(t), FH * 4); return C(1.0, Math.min(y + 2.3, 14.7), 5.4, -0.1, Math.min(y + 2.5, 14.95), 0, qn('f11', 58)); });
  add('dark', () => T.l9 - 0.1, (u) => C(0.55, 12.8 + 1.5, 4.7 - 0.2 * u, -0.25, 12.8 + 1.2, -0.1, qn('f12', 56)));
  add('pry', () => T.pry - 0.12, (u) => C(-1.4 - 0.4 * u, 12.8 + 1.6, 6.4, -1.5 - 0.4 * u, 12.8 + 1.1, 0, qn('f13', 56)));
  add('below', () => T.below - 0.06, (u) => C(0.6, 5.0 + 1.5 * u, 17.5, -0.3, 4.6 + 1.6 * u, 0, qn('f14', 60)));
  add('axe', () => T.chop - 0.12, (u) => C(-0.1 + 0.15 * u, 17.3, 4.6 - 0.2 * u, -0.2, 17.2, -0.2, qn('f15', 56)));
  add('stomp', () => T.drop - 0.15, (u, t) => { const ly = clamp(cabY(t) + 0.5, BASE + 2.4, 12.0); return C(0.7, ly + 1.0, 11.5, -0.3, ly, 0, qn('f16', 58)); });
  add('stairs', () => T.rest - 0.15, (u) => C(5.0 - 0.3 * u, 10.2, 15.5, 4.9, 9.4 + 0.3 * u, 0, qn('f17', 50)));
  add('piano', () => T.shove - 0.12, (u) => C(5.3 - 0.2 * u, 14.0, 6.9, 7.3, 13.5, 0.9, qn('f18', 52)));
  add('cork', () => T.tip - 0.02, (u) => C(4.6, 11.6, 13.0, 4.5, 10.6 - 0.4 * u, 0, qn('f19', 50)));
  add('nopower', () => T.l16 - 0.15, (u) => C(-2.8, 12.8 + 1.55, 5.5 - 0.2 * u, -2.9, 12.8 + 1.2, -1.2, qn('f20', 56)));
  add('treadmill', () => T.lure - 0.12, (u) => C(-3.7 - 0.6 * u, 12.8 + 1.55, 7.0 - 0.4 * u, -3.8 - 0.8 * u, 12.8 + 1.05, -0.6, qn('f21', 58)));
  add('lights', () => T.runs - 0.1, (u) => C(-4.3, 12.8 + 1.55, 5.9 - 0.4 * u, -4.7, 12.8 + 1.15, -0.8, qn('f22', 56)));
  add('roof', () => T.night, (u) => C(-3.7, ROOF + 1.55, 6.5 - 0.3 * u, -3.9, ROOF + 0.95, -0.7, qn('f23', 56)));
  add('pull', () => T.pull0, (u) => { const k = easeInOut(clamp(u * 1.08)); return { pos: lp3(M(-3.7, ROOF + 1.55, 6.2), M(1.0, 7.4, 36), k), look: lp3(M(-3.9, ROOF + 0.95, -0.7), M(1.0, 6.4, 0), k), fov: lerp(56, 50, k) }; });
  SH.sort((a, b) => a.t0() - b.t0());
  SH.forEach((x, i) => { if (SH[i + 1]) { const nx = SH[i + 1]; x.t1 = () => nx.t0(); } }); SH[SH.length - 1].t1 = () => ctx.dur + 1;
  return SH;
}

// ---------------------------------------------------------------- the poses (everything, every frame)
function poseYou(t) {
  const c = W.you, R = W.rightSide, Lf = W.leftSide, cy = cabY(t);
  W.rod.g.visible = false; W.axe.visible = false; W.barHeld = false;
  if (t < T.inCab) {   // backing from the lobby into the car, eyes on the zombies
    const u = smooth(0, T.inCab, t), p = lp3(v3(-3.6, 0, 0.3), v3(0.1, 0, 0.0), u);
    stand(c, M(p.x, p.y, p.z), -Math.PI / 2); walkPose(c, t, 9, 0.55, -0.08); c.root.rotation.y = -Math.PI / 2 + 0.2; for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-0.9, 0, c.sx[s] * 0.3); }
    face(c, 'scream', t, 0.4, { noBlink: true }); lookAtP(c, W.Z[0].root.position, 0.8); return;
  }
  if (t < T.button) {   // inside: catches breath, slides down the back wall, then up and back as they claw in
    const sit = smooth(T.sit, T.sit + 0.5, t) * (1 - smooth(T.gap - 0.2, T.gap + 0.3, t));
    const back = smooth(T.gap - 0.2, T.gap + 0.4, t);
    stand(c, M(lerp(0.1, 0.55, back), cy, lerp(0.0, -0.75, smooth(T.close1, T.sit, t)) + 0.05 * back), -Math.PI / 2 + 0.3 + 0.9 * smooth(T.close1, T.sit + 0.2, t) * (1 - back) - 0.2 * back);
    if (sit > 0) { c.legs.forEach((l) => { l.rotation.x = -1.95 * sit; }); c.knee.forEach((n) => { n.rotation.x = 2.3 * sit; }); c.torso.rotation.x = 0.1 * sit; groundTo(c, cy); }
    if (sit > 0.2) { for (const s of [0, 1]) reach(c, s, L2W(c, 0.18 * W.sd(s), 0.75, 0.42), v3(0.4 * W.sd(s), -1, 0)); c.torso.rotation.x = 0.25 * sit; c.neck.rotation.x = 0.35 * sit; face(c, 'sad', t, 0.5); }
    else if (t > T.gap - 0.2) { for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-0.7, 0, c.sx[s] * 0.35); } face(c, 'shocked', t, 0.4, { noBlink: true }); lookAtP(c, M(-1.3, cy + 1.2, 0), 0.9); }
    else { face(c, 'nervous', t, 0.4); lookAtP(c, M(-1.3, cy + 1.4, 0), 0.6); }
    return;
  }
  if (t < T.l5) {   // hits the button; the ride up; faces the concrete, touches it
    const turn = smooth(T.up1 - 0.2, T.cdo, t);
    stand(c, M(lerp(0.75, -0.45, smooth(T.cdo, T.cdo + 0.6, t)), cy, -0.2), lerp(Math.PI / 2 - 0.3, -Math.PI / 2, turn));
    if (t < T.up0 + 0.3) { reach(c, R, M(CAB.x1 - 0.05, cy + 1.12, -0.2), v3(0, -1, 0.3), smooth(T.button - 0.2, T.button, t)); face(c, 'fury', t, 0.4, { noBlink: true }); }
    else if (t > T.concrete - 0.2) { reach(c, R, M(CAB.x0 - 0.22, cy + 1.45, -0.05), v3(0, -1, 0.4), smooth(T.concrete - 0.2, T.concrete + 0.2, t)); face(c, 'sad', t, 0.4); lookAtP(c, M(-1.6, cy + 1.5, 0), 0.8); }
    else { face(c, turn > 0.5 ? 'shocked' : 'nervous', t, 0.4); }
    return;
  }
  if (t < T.ripT - 0.25) {   // thuds above: looks up
    stand(c, M(-0.2, cy, 0.05), Math.PI * 0.15); c.neck.rotation.x = -0.55 * smooth(T.fallA[0] + 0.5, T.fallA[0] + 0.8, t); armsDown(c);
    const flinch = W.thuds.some((x) => t > x && t < x + 0.25); if (flinch) { c.torso.rotation.x = 0.12; for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0, 0, c.sx[s] * 2.1); c.elbow[s].rotation.x = -1.8; } }
    face(c, flinch ? 'scream' : 'shocked', t, 0.4, { noBlink: true }); return;
  }
  if (t < T.ride0) {   // the rail: rips it off the back wall, carries it, wedges it under the hatch; holds it while it bends
    const bp = W.barPts(t);
    if (t < T.wedgeT - 0.45) { const toWall = smooth(T.ripT - 0.25, T.ripT - 0.05, t);
      stand(c, M(0.05, cy, lerp(0.05, -0.5, toWall)), Math.PI + 0.0); const rip = smooth(T.ripT - 0.05, T.ripT + 0.2, t); c.torso.rotation.x = -0.15 * rip;
      reach(c, R, bp.a.clone().lerp(bp.b, 0.3), v3(0.3 * W.sd(R), -1, 0)); reach(c, Lf, bp.a.clone().lerp(bp.b, 0.7), v3(0.3 * W.sd(Lf), -1, 0)); face(c, 'fury', t, 0.4, { noBlink: rip > 0 && rip < 1 }); W.barHeld = true; return; }
    const pushUp = smooth(T.wedgeT - 0.45, T.wedgeT, t), hold = t > T.bend0;
    stand(c, M(0.62, cy, 0.62), Math.PI + 0.75); c.legs[0].rotation.x = -0.3; c.legs[1].rotation.x = 0.25;
    reach(c, R, bp.at(0.55), v3(0.4 * W.sd(R), -1, 0)); reach(c, Lf, bp.at(hold ? 0.72 : 0.4), v3(0.4 * W.sd(Lf), -1, 0)); c.torso.rotation.x = -0.12 * pushUp;
    face(c, hold ? (t > T.bend - 0.2 ? 'scream' : 'fury') : 'focused', t, 0.4, { noBlink: hold }); lookAtP(c, M(0, cy + 2.4, -0.1), 0.6); W.barHeld = true; return;
  }
  if (t < T.l9 - 0.1) {   // slams the button; the ride; braced
    stand(c, M(0.65, cy, -0.25), Math.PI / 2 - 0.1); reach(c, R, M(CAB.x1 - 0.05, cy + 1.27, -0.2), v3(0, -1, 0.3), 1 - smooth(T.ride0 + 0.3, T.ride0 + 0.7, t));
    if (t > T.squash - 0.2) { lookAtP(c, M(0, cy + 2.6, 0), 0.9); c.neck.rotation.x = -0.6; } face(c, t > T.squash ? 'grin' : 'fury', t, 0.4); return;
  }
  if (t < T.pull) {   // the power cut: in the red light, jabs the buttons
    stand(c, M(0.55, cy, -0.15), Math.PI / 2 - 0.2); const jab = 0.04 * Math.max(0, Math.sin(t * 14)); reach(c, R, M(CAB.x1 - 0.05 - jab, cy + 1.1 + 0.15 * Math.sin(t * 5), -0.2), v3(0, -1, 0.3));
    face(c, t < T.stuckB ? 'shocked' : 'angry', t, 0.4); lookAtP(c, M(0, cy + 2.0, 0.5), 0.5 * smooth(T.power, T.power + 0.4, t)); return;
  }
  if (t < T.exit0) {   // takes the bar, jams it in the door gap, pries
    const bp = W.barPts(t), atDoor = smooth(T.pull, T.pry0, t);
    stand(c, M(lerp(0.3, 0.05, atDoor), cy, lerp(0.4, 0.62, atDoor)), -Math.PI / 2 - 0.35); const heave = smooth(T.pry0, T.pry1, t);
    c.torso.rotation.x = 0.3 - 0.2 * heave; c.root.rotation.y += 0.45 * heave; c.legs[0].rotation.x = -0.35; c.legs[1].rotation.x = 0.3;
    reach(c, R, bp.at(0.55), v3(0.4 * W.sd(R), -1, 0)); reach(c, Lf, bp.at(0.8), v3(0.4 * W.sd(Lf), -1, 0)); face(c, 'fury', t, 0.4, { noBlink: heave > 0 && heave < 1 }); W.barHeld = true; return;
  }
  if (t < T.e10 + 0.2) {   // climbs out onto the top floor
    const u = smooth(T.exit0, T.exit1, t), p = lp3(v3(-0.6, 0, 0.2), v3(-2.7, 0, 0.6), u);
    stand(c, M(p.x, LEVY(4) + (u < 0.3 ? 0.05 * Math.sin(u / 0.3 * Math.PI) : 0), p.z), -Math.PI / 2 + 0.15); if (u < 1) walkPose(c, t, 8, 0.5, 0.08); face(c, 'nervous', t, 0.4); return;
  }
  if (t < T.l12 - 0.1) {   // at the open landing door, looking down the shaft
    stand(c, M(-2.05, LEVY(4), 0.15), Math.PI / 2 + 0.25); c.torso.rotation.x = 0.35; c.neck.rotation.x = 0.4; for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-0.5, 0, c.sx[s] * 0.25); }
    face(c, t > T.grows ? 'scream' : 'shocked', t, 0.4, { noBlink: true }); return;
  }
  if (t < T.l13 - 0.1) {   // the machine room: two swings of the fire axe at the cable
    const p = M(-0.75, ROOF, 0.35); stand(c, p, Math.PI / 2 - 0.85); W.axe.visible = true;
    const sw = (a) => { const k = smooth(a - 0.35, a - 0.12, t), d = smooth(a - 0.12, a, t), r = smooth(a + 0.05, a + 0.35, t); return { up: k * (1 - d), hit: d * (1 - r) }; };
    const s1 = sw(T.swing1), s2 = sw(T.swing2), s3 = sw(T.snap - 0.05), up = Math.max(s1.up, s2.up, s3.up), hit = Math.max(s1.hit, s2.hit, s3.hit);
    const grip = L2W(c, 0, lerp(lerp(1.0, 1.95, up), 1.05, hit), lerp(lerp(0.3, -0.1, up), 0.55, hit));
    reach(c, R, grip, v3(0.4 * W.sd(R), -1, 0)); reach(c, Lf, grip.clone().add(v3(0, -0.08 * S, 0)), v3(0.4 * W.sd(Lf), -1, 0)); c.torso.rotation.x = 0.35 * hit - 0.15 * up;
    const dUp = L2W(c, 0, 2.6, -0.6).sub(grip).normalize(), dRest = L2W(c, 0.15, 1.9, 0.3).sub(grip).normalize(), dHit = M(0, ROOF + 0.95, 0.05).sub(grip).normalize();
    const dir = lp3(lp3(dRest, dUp, up), dHit, hit).normalize(); W.axe.position.copy(grip); W.axe.quaternion.setFromUnitVectors(v3(0, 1, 0), dir); W.axe.translateY(-0.12 * S);
    face(c, t > T.snap ? 'grin' : 'fury', t, 0.4, { noBlink: hit > 0.2 }); lookAtP(c, M(0, ROOF + 1.0, 0), 0.7); return;
  }
  if (t < T.l16 - 0.15) {   // the stair landing: shoves the piano
    const pa = pianoAt(Math.min(t, T.edge)), push = smooth(T.push0 - 0.2, T.push0 + 0.1, t);
    const p = v3(pa.p.x + PIANO.L / 2 + 0.42, LEVY(4), STAIR.front[0] + 0.85 - 0.0);
    stand(c, M(p.x + (t > T.tip ? 0.0 : 0), p.y, p.z), -Math.PI / 2); walkPose(c, t, 6, 0.35 * push * (t < T.edge ? 1 : 0), 0.0); c.torso.rotation.x = 0.4 * push; c.legs[1].rotation.x = 0.55 * push; c.legs[0].rotation.x = -0.25 * push;
    const pz = W.piano.position; const hz = M(pa.p.x + PIANO.L / 2, LEVY(4) + 1.05, 0).x;
    if (t < T.tip + 0.2) for (const s of [0, 1]) reach(c, s, v3(hz, M(0, LEVY(4) + 1.05, 0).y, pz.z + (s === Lf ? 0.25 : -0.25) * S), v3(0.4 * W.sd(s), -1, 0));
    else { armsDown(c); for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-0.6, 0, c.sx[s] * 0.3); } c.torso.rotation.x = 0.2; }
    face(c, t > T.slide1 ? 'grin' : 'fury', t, 0.4); lookAtP(c, M(4, LEVY(3) + 0.5, 1.2), t > T.tip ? 0.9 : 0.3); return;
  }
  if (t < T.walk0) {   // the dark penthouse: flicks the switch
    stand(c, M(-2.25, LEVY(4), -1.72), Math.PI); const fl = smooth(T.flick - 0.2, T.flick, t) * (1 - smooth(T.flick + 0.25, T.flick + 0.5, t));
    reach(c, R, M(-2.25, LEVY(4) + 1.25 + 0.06 * fl, Zm.Z.b + 0.08), v3(0.3 * W.sd(R), -1, 0), smooth(T.l16 - 0.1, T.flick - 0.2, t)); if (t > T.flick + 0.6) { c.root.rotation.y = Math.PI - 0.9 * smooth(T.flick + 0.6, T.flick + 1.0, t); armsDown(c); }
    face(c, t > T.flick + 0.3 ? 'angry' : 'neutral', t, 0.4); return;
  }
  if (t < T.night) {   // the lure: backs up holding the rod, dangles the steak in front of the zombie on the treadmill
    const u = smooth(T.walk0, T.onTM + 0.2, t), p = u < 0.8 ? lp3(v3(-3.2, 0, 0.5), v3(-5.75, 0, 0.45), u / 0.8) : lp3(v3(-5.75, 0, 0.45), v3(-6.0, 0, -0.35), (u - 0.8) / 0.2);
    stand(c, M(p.x, LEVY(4), p.z), Math.PI / 2); if (u > 0 && u < 1) walkPose(c, t, 7, 0.45, -0.05);
    W.rod.g.visible = true; const grip = L2W(c, 0.2 * W.sd(R), 1.15, 0.35); W.rod.g.position.copy(grip); W.rod.g.rotation.set(0, 0, 0.42 + 0.04 * Math.sin(t * 2.2));
    reach(c, R, grip, v3(0.4 * W.sd(R), -1, 0)); reach(c, Lf, grip.clone().add(M(0.25, 0.1, 0)), v3(0.4 * W.sd(Lf), -1, 0));
    // the steak swings on its string
    W.rod.steak.rotation.y = t * 1.3; W.rod.tip.rotation.z = -0.42 + 0.12 * Math.sin(t * 3.1);
    face(c, t > T.on ? 'happy' : t > T.dangle ? 'smug' : 'focused', t, 0.4); lookAtP(c, W.Z[30].head.getWorldPosition(v3()), 0.6); return;
  }
  // the roof: stands by the grill as things appear, sits in the deck chair by the neighbour
  const sit = smooth(T.sitR - 0.3, T.sitR + 0.2, t);
  if (sit <= 0) { stand(c, M(-3.6, ROOF, 0.55), 0.25); armsDown(c); for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-0.1, 0, c.sx[s] * 0.25); } face(c, 'happy', t, 0.4); lookAtP(c, M(-2.6, ROOF + 1.0, -1.0), 0.6 * smooth(T.pGrill, T.pGrill + 0.3, t)); }
  else { stand(c, M(lerp(-3.6, -5.15, sit), ROOF + 0.12 * sit, lerp(0.55, -0.35, sit)), 0.1); sitPose(c, sit, 1); c.root.position.y = M(0, ROOF, 0).y + lerp(0, W.seatRoot(0.36) - M(0, 0, 0).y, sit); c.torso.rotation.x = -0.35 * sit;
    for (const s of [0, 1]) reach(c, s, L2W(c, 0.22 * W.sd(s), 1.02, -0.3), v3(0.5 * W.sd(s), 0.2, -1), sit);   // hands behind the head
    face(c, 'happy', t, 0.4); }
}
const ZEXPR = (c) => c;   // the zombies keep their own (green-tinted) faces
function poseZombies(t) {
  const Z = W.Z; for (const z of Z) z.root.visible = false;
  // the lobby four (Z0..Z3): shamble after you, claw the doors open, reach into the shaft
  if (t < T.l5) for (let i = 0; i < 4; i++) {
    const c = Z[i], ph = i * 1.7, start = [v3(-5.6, 0, 0.1), v3(-6.0, 0, 1.0), v3(-5.0, 0, 1.6), v3(-6.1, 0, 2.0)][i], door = v3(-2.08, 0, (i % 2 ? 0.25 : -0.22));
    const goal = i < 2 ? door : v3(-2.65 - 0.45 * (i - 2), 0, 0.35 + 0.75 * (i - 2));
    const arr = T.claw - 0.2 + 0.3 * i, u = clamp(t / arr), p = lp3(start, goal, easeOut(u) * 0.3 + u * 0.7);
    stand(c, M(p.x, 0, p.z), Math.PI / 2 + (i % 2 ? -0.1 : 0.1));
    if (u < 1) zWalk(c, t, ph); else { zArms(c, t, ph, 1);
      if (i < 2 && t < T.up0 + 0.5) { // fingers in the gap, then dragging the panels apart
        const op = ldOpen(0, t), zg = (i ? 1 : -1) * (0.05 + 0.5 * op); for (const s of [0, 1]) reach(c, s, M(-1.95, 1.05 + 0.25 * s, zg + 0.04 * s), v3(0, -1, 0.3)); c.torso.rotation.x = 0.1 - 0.25 * smooth(T.dragA, T.dragB, t) * Math.abs(Math.sin(t * 6)); }
      else if (t > T.up0) { c.torso.rotation.x = 0.25; for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(-2.2 + 0.2 * Math.sin(t * 5 + ph + s), 0, c.sx[s] * 0.15); } } }
    c.root.updateMatrixWorld(true);
  }
  // the roof six (Z4..Z9): from floor 2, into the shaft, onto the car; squashed on the ceiling at the top; stuck there after
  for (let i = 0; i < 6; i++) {
    const c = Z[4 + i], s = roofZ(i, t); if (t < (i < 3 ? T.l5 - 0.2 : T.fallB[0] - 2.8)) continue;
    if (s.mode === 'walk') { stand(c, M(s.p.x, s.p.y, s.p.z), s.yaw); zWalk(c, t, i); continue; }
    if (s.mode === 'fall') { ragPose(c, M(s.p.x, s.p.y + 0.9, s.p.z), 0.4 + 1.6 * s.u, Math.PI / 2 + i, 0.3 * Math.sin(t * 5), t, 0.8); continue; }
    // on the roof: kneeling, banging; squashed as the car rises into the ceiling
    const sq = t < T.drop ? squashK(t) : squashK(T.drop - 0.01), yb = t < T.drop ? roofTop(t) : (ROOF - 0.3) - 1.15 * sq;
    stand(c, M(s.p.x, yb, s.p.z), i * 1.3); kneel(c, 1); const bang = Math.max(0, Math.sin(t * 9 + i * 1.3));
    for (const sd of [0, 1]) { c.arms[sd].quaternion.identity(); c.arms[sd].rotation.set(-1.0 - 0.9 * bang * (sd ? 1 : 0.6), 0, c.sx[sd] * 0.2); }
    if (t > T.ride0) { c.arms.forEach((a) => a.rotation.set(-0.2, 0, 0)); }
    const fl = sq < 0.999 ? 1 + (1 - sq) * 0.9 : 1; c.root.scale.set(LSC * fl, LSC * sq, LSC * fl); c.root.updateMatrixWorld(true);
    if (sq < 0.5) { c.root.rotation.x = 0; c.torso.rotation.x = 1.1; }
  }
  // the falling four (Z10..Z13): walk to an open door (floors 1-3), drop onto the growing pile
  const FALLS = [[2, 0.35], [1, 1.0], [3, 1.6], [2, 2.3]];
  for (let i = 0; i < 4; i++) {
    const c = Z[10 + i], [L, dt] = FALLS[i], tf = T.pile0 + dt, w0 = tf - 1.4; if (t < w0 || t > tf + 1.6) continue;
    if (t < tf) { const u = (t - w0) / 1.4; stand(c, M(lerp(-3.6, X0D, u), LEVY(L), lerp(-0.4, 0, u)), Math.PI / 2); zWalk(c, t, i); continue; }
    const a = t - tf, y = LEVY(L) - 0.5 * G * a * a, ytop = pileTop(t) + 0.3; if (y < ytop - 0.3) continue;
    ragPose(c, M(lerp(X0D, -0.3 + 0.4 * (i % 2), clamp(a / 0.6)), Math.max(y, ytop) + 0.6, 0.2 * i), 0.6 + 3 * a, i, 2 * a, t, 1);
  }
  // the pile's live top (Z14..Z19): arms up, reaching for the car
  if (t > T.pile0 + 0.6) for (let i = 0; i < 6; i++) {
    const c = Z[14 + i], px = -0.8 + 0.32 * i, pz = (i % 2 ? 0.45 : -0.5) + 0.1 * Math.sin(i), top = pileTop(t);
    if (t > T.thud + 0.05) { ragPose(c, M(px, top - 0.2, pz), Math.PI / 2, i * 1.1, 0, t, 0.05, LSC); c.root.scale.set(LSC * 1.2, LSC * 0.45, LSC * 1.2); continue; }
    stand(c, M(px, top - 0.55, pz), i * 0.9 + (i % 2 ? Math.PI : 0)); kneel(c, 0.4); c.torso.rotation.x = -0.1;
    for (const sd of [0, 1]) { c.arms[sd].quaternion.identity(); c.arms[sd].rotation.set(-2.6 + 0.35 * Math.sin(t * 6 + i + sd * 2), 0, c.sx[sd] * 0.25); }
    c.neck.rotation.x = -0.5;
  }
  // the stair eight (Z20..Z27)
  if (t > T.l13 - 0.4) for (let i = 0; i < 8; i++) {
    const c = Z[20 + i], s = stairZ(i, t);
    if (s.mode === 'climb' || s.mode === 'stuck') { stand(c, M(s.p.x, s.p.y, s.p.z), s.yaw); if (s.mode === 'climb') { zWalk(c, t, i * 0.8, 0.7); c.legs[0].rotation.x -= 0.35; c.legs[1].rotation.x -= 0.35; }
      else { zArms(c, t, i, 1); for (const sd of [0, 1]) { c.arms[sd].quaternion.identity(); c.arms[sd].rotation.set(-2.5 + 0.4 * Math.sin(t * 7 + i + sd), 0, c.sx[sd] * 0.2); } c.neck.rotation.x = -0.4; }
      continue; }
    if (s.mode === 'fly') { ragPose(c, M(s.p.x, s.p.y, s.p.z), s.r.x, s.r.y, s.r.z, t, 1); continue; }
    ragPose(c, M(s.p.x, s.p.y + 0.0, s.p.z), Math.PI / 2, 0.7 * s.j, 0.1, t, 0.15);
  }
  // the treadmill zombie (Z30): out of the shaft door, after the steak, onto the treadmill; walking; running
  if (t > T.walk0 - 0.2 && t < T.night || t > T.pull0) {
    const c = Z[30], tm = W.tmPos, run = t > T.run0;
    const u = smooth(T.walk0 + 0.2, T.onTM, t), p = t > T.pull0 ? tm.clone() : lp3(v3(-2.2, 0, tm.z), tm, u);
    stand(c, M(p.x, LEVY(4) + 0.165 * (t > T.pull0 ? 1 : smooth(0.55, 0.68, u)), p.z), -Math.PI / 2);
    if (run) { runPose(c, t, 13, 1, 0.3); zArms(c, t, 3, 1.05); c.arms.forEach((a, s) => { a.rotation.x = -1.5 + 0.25 * Math.sin(t * 13 + s * Math.PI); }); }
    else zWalk(c, t, 2, u < 1 ? 0.55 : 0.4);
    c.neck.rotation.x = -0.1; c.root.updateMatrixWorld(true);
  }
  // the neighbour (Z31): relaxing in the other deck chair, sunglasses on
  if (t > T.pNb) {
    const c = Z[31], k = easeOut(smooth(T.pNb, T.pNb + 0.35, t)); stand(c, M(-4.0, ROOF, -0.35), 0.0); sitPose(c, 1, 1); c.root.position.y = M(0, ROOF, 0).y + W.seatRoot(0.36); c.torso.rotation.x = -0.35;
    c.root.scale.setScalar(LSC * (0.6 + 0.4 * k)); for (const s of [0, 1]) reach(c, s, L2W(c, 0.22 * W.sd(s), 1.02, -0.3), v3(0.5 * W.sd(s), 0.2, -1));
    c.neck.rotation.y = -0.35 + 0.15 * Math.sin(t * 0.8); c.root.updateMatrixWorld(true);
    const hb = new THREE.Box3().setFromObject(c.head); W.shades.visible = true; W.shades.position.set((hb.min.x + hb.max.x) / 2, hb.min.y + (hb.max.y - hb.min.y) * 0.55, hb.max.z - 0.02 * S); W.shades.quaternion.copy(c.head.getWorldQuaternion(new THREE.Quaternion()));
  } else W.shades.visible = false;
}
function posePile(t) {   // the blocky bodies of the pile: dropped in as it grows, squeezed by the car
  const h = pileH(t), k = pileComp(t);
  W.B.forEach((b, i) => {
    const y0 = W.pileY[i], ta = W.pileT[i];
    if (t < ta - 0.35 || y0 > PILE_H) { b.root.visible = false; return; }
    b.root.visible = true; const drop = t < ta ? (ta - t) / 0.35 : 0;
    const y = BASE + (y0 - BASE) * k + 3.0 * drop * drop;
    b.root.position.copy(M(W.pileX[i], y, W.pileZ[i])); b.root.rotation.set(W.pileR[i][0], W.pileR[i][1], W.pileR[i][2], 'YXZ');
    b.root.scale.set(1, k < 1 ? clamp(0.4 + k * 2, 0.4, 1) : 1, 1);
    const f = t < ta + 0.4 ? 1 : 0.15; b.legs[0].rotation.x = 0.5 * Math.sin(t * 7 + i) * f; b.legs[1].rotation.x = -0.5 * Math.sin(t * 6 + i) * f;
    b.arms[0].rotation.x = -1.2 + 0.6 * Math.sin(t * 5 + i) * f; b.arms[1].rotation.x = -2.0 + 0.6 * Math.sin(t * 4 + i * 2) * f;
    void h;
  });
}
function poseWorld(t) {
  const cy = cabY(t);
  W.cab.g.position.copy(M(0, cy, 0)); W.cab.setDoor(cabDoor(t));
  W.lds.forEach((d, L) => d.set(ldOpen(L, t)));
  // the cabin light; the red alarm when the power's out
  const out = t > T.out0, flick = t > T.out0 - 0.25 && t < T.out0 ? (Math.sin(t * 80) > 0 ? 1 : 0.2) : 1;
  W.cab.lampM.emissiveIntensity = out ? 0.0 : 1.2 * flick; W.cabL.intensity = out ? 0 : qn('cabL', 9) * flick; W.cabL.position.copy(M(0, cy + 2.1, -0.1));
  const red = out && t < T.exit1 + 1.5 ? 0.5 + 0.5 * Math.sign(Math.sin(t * 6)) : 0; W.redL.intensity = red * qn('redL', 10); W.redL.position.copy(M(0.8, cy + 2.0, -0.6)); W.cab.alarmM.emissiveIntensity = red > 0 ? 3 : 0.3;
  // the bar: the handrail on the back wall, ripped, carried, wedged under the hatch, bent; taken to pry the door
  W.setBar(t);
  // the hatch is pushed down as the bar bends
  W.cab.hatch.position.y = M(0, CAB.h + CAB.roof, 0).y - W.bendK(t) * 0.18 * S;
  // the cables: car roof to the machine room; snapped
  W.setCables(t);
  W.sheave.wheel.rotation.z = -cy * 1.8 + (t > T.snap ? (t - T.snap) * 14 : 0);
  // the piano
  const pa = pianoAt(t); W.piano.position.copy(M(pa.p.x, pa.p.y, pa.p.z)); W.piano.rotation.set(0, pa.ry, pa.rz, 'YXZ');
  // the penthouse lights: on, off at the power cut, back on when he runs
  const pent = t < T.out0 ? 1 : t > T.on ? smooth(T.on, T.on + 0.12, t) * (t < T.on + 0.25 ? (Math.sin(t * 60) > 0 ? 1 : 0.5) : 1) : 0;
  W.pentL.forEach(([l, i]) => { l.intensity = i * pent; }); W.pentLamp.emissiveIntensity = 1.6 * pent;
  W.gen.bulbM.emissiveIntensity = t > T.run0 ? 2.5 * smooth(T.run0, T.on, t) : 0; W.gen.needle.rotation.z = t > T.run0 ? -1.1 * smooth(T.run0, T.on, t) + 0.05 * Math.sin(t * 30) : 0.9;
  W.tm.beltTex.offset.y = t > T.onTM ? (t - T.onTM) * (t > T.run0 ? 3.5 : 1.0) : 0; W.tm.scr.emissiveIntensity = t > T.on ? 1.2 : 0.15;
  // the roof props pop in on their words
  const pop = (o, at, s0) => { const k = smooth(at, at + 0.25, t); o.visible = t > at; const b = k < 1 ? 1 + 0.25 * Math.sin(k * Math.PI) : 1; o.scale.setScalar(s0 * k * b); };
  pop(W.grill, T.pGrill, S); pop(W.chairA, T.pChair, S); pop(W.chairB, T.pNb - 0.15, S);
  W.grillFire.visible = W.grill.visible;
  // night: the string lights + the city windows
  const night = t >= T.night ? 1 : 0; W.strings.bulbM.emissiveIntensity = night ? 2.4 : 0.0; W.roofL.forEach(([l, i]) => { l.intensity = i * night; });
  W.cityMats.forEach((m) => { m.emissiveIntensity = night ? 1.1 : 0.0; });
}

// ---------------------------------------------------------------- VFX lists (pure in t)
function vfxLists(t) {
  const fl = [], sm = [], dbr = [], dl = [], sp = [];
  const GREEN = '#6fbf3a';
  // thuds on the roof: dust from the car top
  W.thuds.forEach((th, i) => { if (t < th || t > th + 2) return; const p = M(ROOFP[i][0], roofTop(th) + 0.05, ROOFP[i][1]); for (let j = 0; j < 12; j++) dl.push({ t0: th, pos: p.clone(), vel: M((hash(i * 9 + j) - 0.5) * 2, 0.4 + hash(j + i) * 0.8, (hash(j * 3 + i) - 0.5) * 2), dur: 1.1, size: 0.3 * S, grow: 1.8, alpha: 0.4, color: '#c8bca8' }); });
  // the squash: green splats against the ceiling, dust
  if (t > T.ride1 - 0.08) { const p = M(0, ROOF - 0.32, 0);
    for (let j = 0; j < 70; j++) { const a = hash(j + 1) * 6.283, s2 = 2 + 4 * hash(j + 2); dbr.push({ t0: T.ride1 - 0.05 + hash(j) * 0.08, pos: p.clone().add(M((hash(j + 3) - 0.5) * 2.2, 0, (hash(j + 4) - 0.5) * 2.2)), vel: M(Math.cos(a) * s2, -0.5 - 2 * hash(j + 5), Math.sin(a) * s2), dur: 2.2, size: (0.03 + 0.05 * hash(j + 6)) * S, color: j % 3 ? GREEN : '#4e8a2a', spin: 6, floor: M(0, -20, 0).y }); }
    for (let j = 0; j < 20; j++) dl.push({ t0: T.ride1 + j * 0.01, pos: p.clone().add(M((hash(j + 30) - 0.5) * 2.4, -0.1, (hash(j + 31) - 0.5) * 2.4)), vel: M((hash(j + 32) - 0.5) * 3, -0.4, (hash(j + 33) - 0.5) * 3), dur: 1.4, size: 0.45 * S, grow: 2, alpha: 0.45, color: '#c8bca8' }); }
  // the axe: sparks off the cable on each swing, a burst on the snap
  [T.swing1, T.swing2, T.snap - 0.05].forEach((a, i) => { if (t < a || t > a + 1.2) return; const p = M(0, ROOF + 0.95, 0.05); const n = i === 2 ? 60 : 30;
    for (let j = 0; j < n; j++) { const ang = hash(i * 70 + j) * 6.283; sp.push({ t0: a + (j % 6) * 0.01, pos: p, vel: M(Math.cos(ang) * (2 + 3 * hash(j + 1)), 1.5 + 3 * hash(j + 2), Math.sin(ang) * (2 + 3 * hash(j + 3)) + 1.5), dur: 0.6, size: 0.008 * S, color: j % 3 ? '#fff0b0' : '#ffb040', streak: 0.03 }); } });
  // the stomp: the car hits the pile, a burst of dust and green, the basement thump
  if (t > T.thud) { const p = M(0, pileTop(T.thud) + 0.1, 0);
    for (let j = 0; j < 40; j++) dl.push({ t0: T.thud + hash(j) * 0.08, pos: p.clone().add(M((hash(j + 1) - 0.5) * 2.4, 0, (hash(j + 2) - 0.5) * 2.4)), vel: M((hash(j + 3) - 0.5) * 3, 1 + 2 * hash(j + 4), (hash(j + 5) - 0.5) * 2 + 1), dur: 1.6, size: 0.5 * S, grow: 2, alpha: 0.5, color: '#bfb3a0' });
    for (let j = 0; j < 50; j++) dbr.push({ t0: T.thud + hash(j + 9) * 0.1, pos: p.clone(), vel: M((hash(j + 6) - 0.5) * 6, 2 + 4 * hash(j + 7), (hash(j + 8) - 0.5) * 3 + 1.5), dur: 2.2, size: (0.03 + 0.05 * hash(j + 10)) * S, color: j % 2 ? GREEN : '#8a8070', spin: 7, floor: M(0, BASE + 0.05, 0).y });
    if (t > T.bottom - 0.05) { const q = M(0, BASE + 0.9, 0); for (let j = 0; j < 40; j++) dl.push({ t0: T.bottom + hash(j + 40) * 0.1, pos: q.clone().add(M((hash(j + 41) - 0.5) * 2.6, 0, (hash(j + 42) - 0.5) * 2.6)), vel: M((hash(j + 43) - 0.5) * 4, 0.5 + 2.5 * hash(j + 44), (hash(j + 45) - 0.5) * 3 + 1), dur: 2.0, size: 0.55 * S, grow: 2.2, alpha: 0.55, color: '#bfb3a0' }); } }
  // the piano: dust on each step bump, a crash where it lodges
  if (t > T.tip && t < T.lodge + 2) { for (let j = 0; j < 30; j++) { const t0 = T.tip + j * 0.06; if (t0 > Math.min(t, T.slide1 + 0.9)) break; const pa = pianoAt(t0); dl.push({ t0, pos: M(pa.p.x, pa.p.y - 0.4, pa.p.z), vel: M(0.4, 0.5, 0.6), dur: 1.0, size: 0.3 * S, grow: 1.8, alpha: 0.35, color: '#c8bca8' }); }
    if (t > T.slide1 + 0.9) { const p = M(2.1, LEVY(3) + 0.5, -1.1); for (let j = 0; j < 30; j++) dl.push({ t0: T.slide1 + 0.9 + hash(j) * 0.06, pos: p.clone(), vel: M((hash(j + 1) - 0.5) * 3, 0.8 + 1.5 * hash(j + 2), (hash(j + 3) - 0.5) * 2 + 1.0), dur: 1.5, size: 0.45 * S, grow: 2, alpha: 0.5, color: '#c8bca8' });
      for (let j = 0; j < 24; j++) dbr.push({ t0: T.slide1 + 0.9, pos: p.clone(), vel: M((hash(j + 5) - 0.5) * 4, 2 + 3 * hash(j + 6), (hash(j + 7) - 0.5) * 3 + 1), dur: 1.8, size: (0.03 + 0.05 * hash(j + 8)) * S, color: j % 2 ? '#1a1a1a' : '#f2efe6', spin: 8, floor: M(0, LEVY(3) + 0.02, 0).y }); } }
  // the grill's flames and smoke at night
  if (W.grill.visible) { const gp = W.grill.position.clone().add(M(0, 1.0, 0)); for (let j = 0; j < 8; j++) { const per = 0.5, t0 = t - ((t + j * per / 8) % per); fl.push({ t0, pos: gp.clone().add(M((hash(j) - 0.5) * 0.5, 0, (hash(j + 1) - 0.5) * 0.25)), vel: M(0, 0.6, 0), dur: per, size: 0.18 * S, grow: 0.6, gain: 0.6, rot: j }); }
    for (let j = 0; j < 6; j++) { const per = 2.2, t0 = t - ((t + j * per / 6) % per); sm.push({ t0, pos: gp.clone(), vel: M(0.15, 0.6, 0), dur: per, size: 0.3 * S, grow: 2.2, alpha: 0.25, color: '#9a948c' }); } }
  W.fire.set(t, fl); W.smoke.set(t, sm); W.debris.set(t, dbr); W.dust.set(t, dl); W.sparks.set(t, sp);
}

// ---------------------------------------------------------------- render
function renderAt(t) {
  let sh = (() => { const s = SH.find((x) => t >= x.t0() && t < x.t1()) || SH[SH.length - 1]; const u = clamp((t - s.t0()) / Math.max(1e-6, Math.min(s.t1(), ctx.dur) - s.t0())); return { name: s.name, ...s.f(u, t) }; })();
  W.shName = sh.name;
  { const e = { ...(t >= T.night ? NIGHTE : DAYE) }; if ((W.shName === 'nopower' || W.shName === 'treadmill' || W.shName === 'lights') && t < T.on + 0.15) { const k = t < T.on ? 1 : 1 - smooth(T.on, T.on + 0.15, t); e.exposure *= 1 - 0.32 * k; e.sunI *= 1 - 0.35 * k; } applyEnv(ctx, e); }
  poseWorld(t); poseZombies(t); poseYou(t); posePile(t);
  W.scene.updateMatrixWorld(true);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: M(o[0], o[1], o[2]), look: M(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const ex = (a, k, d = 5) => (t > a ? k * Math.exp(-(t - a) * d) : 0);
  let shake = 0;
  if (W.shName === 'fall' || W.shName === 'rail' || W.shName === 'pile') shake = W.thuds.reduce((m0, x) => m0 + ex(x, 0.45, 7), 0);
  if (W.shName === 'squash') shake = ex(T.ride1, 1.0, 4);
  if (W.shName === 'stomp') shake = ex(T.thud, 0.9, 4) + ex(T.bottom, 1.1, 3);
  if (W.shName === 'axe') shake = ex(T.snap, 0.6, 5);
  if (W.shName === 'cork') shake = ex(T.slide1 + 0.9, 0.8, 4);
  if (W.shName === 'ride') shake = 0.06;
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov || 60; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(sh.look); cam.updateMatrixWorld(true);
  // the pink / cyan rims (behind the subject)
  { const fw = sh.look.clone().sub(sh.pos).setY(0).normalize(), rt = v3(-fw.z, 0, fw.x), dist = Math.max(1.5 * S, sh.pos.distanceTo(sh.look));
    W.rimP.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, -dist * 0.9).add(v3(0, dist * 0.7, 0)); W.rimP.target.position.copy(sh.look);
    W.rimC.position.copy(sh.look).addScaledVector(fw, dist * 1.2).addScaledVector(rt, dist * 0.9).add(v3(0, dist * 0.5, 0)); W.rimC.target.position.copy(sh.look);
    W.rimP.intensity = qn('rimp', 0.5); W.rimC.intensity = qn('rimc', 0.5); W.rimP.target.updateMatrixWorld(); W.rimC.target.updateMatrixWorld(); }
  const im = W.impact, iu = im.uniforms; K.resetImpactPostUniforms(im); iu.uTime.value = t;
  const shock = (a, at, s = 0.05, d = 0.5) => { const kk = K.remap(t, a, a + d); if (kk > 0 && kk < 1) { K.setImpactTargetWorldPos(im, at, cam); iu.uShockwaveProgress.value = kk; iu.uShockwaveStrength.value = s * (1 - kk); } };
  let afx = {}, flash = 0;
  const imp = (a, n = 2) => t >= a && t < a + n / 60;
  if (W.shName === 'squash') { if (imp(T.ride1, 2)) afx = { impact: 1, cx: 0.5, cy: 0.42 }; else if (imp(T.ride1 + 2 / 60, 1)) afx = { impact: 2, cx: 0.5, cy: 0.42 }; else if (t > T.ride1) afx = { focus: 0.5 * Math.exp(-(t - T.ride1) * 2), cx: 0.5, cy: 0.42 }; else afx = { streak: 0.35, angle: Math.PI / 2 };
    shock(T.ride1 + 0.02, M(0, ROOF - 0.4, 0), 0.06, 0.5); }
  if (W.shName === 'ride') afx = { streak: 0.3 * smooth(T.ride0, T.ride0 + 0.4, t), angle: Math.PI / 2 };
  if (W.shName === 'axe') { if (imp(T.snap, 2)) afx = { impact: 1, cx: 0.5, cy: 0.45 }; else if (t > T.swing1 - 0.3) afx = { focus: 0.4, cx: 0.5, cy: 0.45 }; flash = [T.swing1, T.swing2, T.snap].some((x) => t >= x && t < x + 2 / 60) ? 0.25 : 0; }
  if (W.shName === 'stomp') { if (t < T.thud) afx = { streak: 0.5, angle: Math.PI / 2 }; else if (imp(T.thud, 2)) afx = { impact: 1, cx: 0.5, cy: 0.5 }; else afx = { focus: 0.5 * Math.exp(-(t - T.thud) * 1.5), cx: 0.5, cy: 0.5 }; shock(T.thud + 0.02, M(0, pileTop(T.thud), 0), 0.06, 0.6); }
  if (W.shName === 'cork') { const L = T.slide1 + 0.9; if (t < L) afx = { streak: 0.35, angle: -0.6 }; else if (imp(L, 2)) afx = { impact: 1, cx: 0.35, cy: 0.52 }; else afx = { focus: 0.4 * Math.exp(-(t - L) * 1.5), cx: 0.35, cy: 0.52 }; shock(L + 0.02, M(2.1, LEVY(3) + 0.6, -1.1), 0.05, 0.5); }
  if (W.shName === 'claw') afx = { focus: 0.3 * smooth(T.dragA, T.dragB, t), cx: 0.6, cy: 0.45 };
  if (W.shName === 'lights' && t > T.run0) afx = { streak: 0.25, angle: 0 };
  vfxLists(t);
  W.fxA.set(t, afx);
  frame(ctx, t, sh, { steady: true, shake: 0, flash, flashColor: '#fff2e0', shadowSpan: W.shName === 'pull' ? 90 : W.shName === 'below' || W.shName === 'stairs' || W.shName === 'cork' || W.shName === 'stomp' ? 45 : 22, captionsOff: T.end - 0.05 });
  return sh.name;
}

// ---------------------------------------------------------------- setup
export async function setup() {
  ctx = await initStage(EPID, { look: 'pro', avatars: [AV.you, ...ZAV] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 9000; camera.near = 0.05; camera.updateProjectionMatrix();
  timeline();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1300px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green { color: #7dff6a; } #cap .orange { color: #ffa23a; } #cap .pink { color: #ff7ad1; }'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'shocked', 'nervous', 'scream', 'grin', 'sad', 'angry', 'fury', 'blink']);
  await loadPF(['upright-piano-c0b0ef', 'backyard-barbecue-grill-84d4ef', 'striped-deck-chair-70b506', 'lounge-sofa-c34b3e', 'floor-houseplant-8fad17']);
  Zm.makeTextures();
  // ---- the cast
  U.skinGlow = 0.12;
  const mk = (av, alti, skin, scale = QS) => { const c = makeCharacter({ avatar: av, alti, skin, caustic: false, scale }); c.alti = !!alti; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.you = mk(AV.you, true, '#eec39c');
  W.you.root.traverse((o) => { if (o.isMesh && /hand$/i.test(o.material.name || '')) { o.material = o.material.clone(); o.material.map = null; o.material.emissiveMap = null; o.material.color.set('#e8b890'); o.material.emissive.set('#e8b890'); } });
  U.skinGlow = 0.08;
  W.Z = []; for (let i = 0; i < NZ; i++) { const c = mk(ZAV[i % ZAV.length], false, null, QS * (0.97 + 0.06 * hash(i + 3))); zTint(c); W.Z.push(c); }
  for (const c of [W.you, ...W.Z]) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  { const c = W.you; rs(c); c.root.scale.setScalar(LSC); c.root.position.set(0, 0, 0); sitPose(c, 1, 1); c.root.updateMatrixWorld(true); const thighBottom = c.legs[0].getWorldPosition(v3()).y - 0.08 * S; W.seatRoot = (h) => h * S - thighBottom; }
  W.leftSide = W.you.sx[0] > 0 ? 0 : 1; W.rightSide = 1 - W.leftSide; W.sd = (s) => (s === W.leftSide ? 1 : -1);
  // the pile's blocky bodies (procedural, green skin, random clothes)
  const SHIRTS = ['#b83a32', '#3a5a9a', '#e8e0d0', '#d86aa0', '#e07a20', '#4a6a3a', '#6a4a8a', '#c8b060', '#2a2a2e', '#8a6a4a'], PANTS = ['#2d3b55', '#3a3a40', '#5a4a3a', '#6a7a9a', '#1f2a40'];
  W.B = []; W.pileY = []; W.pileX = []; W.pileZ = []; W.pileR = []; W.pileT = [];
  for (let i = 0; i < NB; i++) {
    const b = makeCharacter({ skin: ZSKIN, shirt: SHIRTS[i % SHIRTS.length], pants: PANTS[(i * 3) % PANTS.length], hair: ['#2a1d14', '#5a3a20', '#1a1a1a', '#8a6a40'][i % 4], scale: 1.05, caustic: false });
    b.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(b.root); b.root.visible = false; W.B.push(b);
    const y = BASE + 0.15 + i * 0.218; W.pileY.push(y); W.pileX.push((hash(i * 3 + 1) - 0.5) * 1.5); W.pileZ.push((hash(i * 5 + 2) - 0.5) * 1.4);
    W.pileR.push([Math.PI / 2 * (hash(i + 7) > 0.5 ? 1 : -1) + (hash(i + 9) - 0.5) * 0.6, hash(i + 11) * 6.28, (hash(i + 13) - 0.5) * 0.8]);
  }
  timelinePile();
  // ---- the world
  const g = new THREE.Group(); scene.add(g); W.world = g;
  Zm.tower(g);
  dressRooms(g);
  W.cab = Zm.cabin(); g.add(W.cab.g);
  W.lds = [0, 1, 2, 3, 4].map((L) => { const d = Zm.landingDoor(L); g.add(d.g); return d; });
  W.cabL = new THREE.PointLight('#ffe8c8', 0, 6 * S, 1.6); W.cabL.castShadow = false; scene.add(W.cabL);
  W.redL = new THREE.PointLight('#ff2a1a', 0, 6 * S, 1.6); scene.add(W.redL);
  // the handrail -> bar (8 segments along a curve)
  { const m = new THREE.MeshStandardMaterial({ color: '#e9a92a', metalness: 0.6, roughness: 0.3 }); W.barSeg = []; for (let i = 0; i < 10; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * S, 0.025 * S, 1, 10), m); s.castShadow = true; scene.add(s); W.barSeg.push(s); }
    const brM = new THREE.MeshStandardMaterial({ color: '#b8bcc0', metalness: 0.8, roughness: 0.3 }); W.brk = [0, 1].map(() => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.05 * S, 0.06 * S, 0.08 * S), brM); scene.add(b); return b; }); }
  W.barPts = barPts; W.bendK = bendK; W.setBar = setBar;
  // the cables
  { const m = new THREE.MeshStandardMaterial({ color: '#2a2a2c', metalness: 0.7, roughness: 0.4 }); W.cables = [0, 1, 2, 3, 4, 5].map(() => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.014 * S, 0.014 * S, 1, 6), m); scene.add(c); return c; }); }
  W.setCables = setCables;
  // the machine room on the roof (over the shaft): brick walls, the sheave
  { const brick = new THREE.MeshStandardMaterial({ color: '#ffffff', map: Zm.TEX.brick, roughness: 0.9 }); Zm.bx(g, brick, -1.9, 1.9, ROOF, ROOF + 2.9, Zm.Z.b - 0.3, Zm.Z.b + 0.4 - 0.3 + 0.3); Zm.bx(g, brick, -1.9, -1.6, ROOF, ROOF + 2.9, -2.4, 1.9); Zm.bx(g, brick, 1.6, 1.9, ROOF, ROOF + 2.9, -2.4, 1.9);
    Zm.bx(g, new THREE.MeshStandardMaterial({ color: '#7a756c', roughness: 0.9 }), -1.95, 1.95, ROOF + 2.9, ROOF + 3.1, -2.7, 1.95);
    W.sheave = Zm.sheave(); W.sheave.g.position.copy(M(0.55, ROOF + 1.75, -0.4)); g.add(W.sheave.g);
    const ml = new THREE.PointLight('#ffcf94', qn('mrL', 12), 6 * S, 1.6); ml.position.copy(M(-0.5, ROOF + 2.6, 1.0)); scene.add(ml); }
  W.axe = Zm.fireAxe(); scene.add(W.axe);
  // the piano (the Polyfork upright, ebonised), centred on its footprint; its long side along z
  { const p = pf('upright-piano-c0b0ef'); p.traverse((o) => { if (o.isMesh) { o.geometry = o.geometry.clone(); const ca = o.geometry.getAttribute('color'); if (ca) for (let i = 0; i < ca.count; i++) { const r = ca.getX(i), g2 = ca.getY(i), b2 = ca.getZ(i), l = 0.3 * r + 0.59 * g2 + 0.11 * b2; if (l < 0.6 && !(r > g2 * 1.6 && r > 0.5)) ca.setXYZ(i, 0.035 + r * 0.04, 0.035 + g2 * 0.04, 0.04 + b2 * 0.04); } if (ca) ca.needsUpdate = true; o.material = o.material.clone(); o.material.roughness = 0.3; } });
    const bb = new THREE.Box3().setFromObject(p); const inner = new THREE.Group(); p.position.set(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); inner.add(p);
    inner.rotation.y = -Math.PI / 2; W.piano = new THREE.Group(); W.piano.add(inner); g.add(W.piano); }
  // the penthouse (L4 left wing): treadmill, generator, sofa, plant, TV, lamps; the light switch
  { const y4 = LEVY(4);
    W.tm = Zm.treadmill(); W.tm.g.position.copy(M(-4.5, y4, -0.75)); g.add(W.tm.g); W.tmPos = v3(-4.25, 0, -0.75);
    W.rod = Zm.rodWithSteak(); scene.add(W.rod.g);
    W.gen = Zm.generator(); W.gen.g.position.copy(M(-6.0, y4, -1.85)); g.add(W.gen.g);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * S, 0.012 * S, 1.6 * S, 6), new THREE.MeshStandardMaterial({ color: '#1a1a1a' })); cord.rotation.z = Math.PI / 2 - 0.05; cord.position.copy(M(-5.1, y4 + 0.03, -1.6)); g.add(cord);
    const sofa = pf('lounge-sofa-c34b3e'); sofa.position.copy(M(-3.75, y4, -1.95)); g.add(sofa);
    const plant = pf('floor-houseplant-8fad17'); plant.position.copy(M(-6.0, y4, 1.6)); g.add(plant);
    const tv = new THREE.Group(); Zm.bx(tv, new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.3 }), -0.6, 0.6, 1.1, 1.8, -0.02, 0.02); tv.position.copy(M(-3.75, y4, Zm.Z.b + 0.04)); g.add(tv);
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.08 * S, 0.12 * S, 0.02 * S), new THREE.MeshStandardMaterial({ color: '#f4efe4' })); sw.position.copy(M(-2.25, y4 + 1.25, Zm.Z.b + 0.01)); g.add(sw);
    W.pentLamp = new THREE.MeshStandardMaterial({ color: '#fff4e0', emissive: '#ffd8a0', emissiveIntensity: 1.6 });
    W.pentL = [[-5.0, -0.5], [-3.0, -0.5]].map(([x, z]) => { Zm.bx(g, W.pentLamp, x - 0.3, x + 0.3, y4 + 2.82, y4 + 2.88, z - 0.3, z + 0.3); const l = new THREE.PointLight('#ffcf94', 0, 8 * S, 1.6); l.position.copy(M(x, y4 + 2.6, z + 0.4)); scene.add(l); return [l, qn('pentL', 22)]; });
    W.pentL[0][0].castShadow = true; W.pentL[0][0].shadow.mapSize.set(1024, 1024); W.pentL[0][0].shadow.bias = -0.002; }
  // the roof: deck, parapet, string lights, the grill, two deck chairs, plants; the neighbour's sunglasses
  { const deck = new THREE.MeshStandardMaterial({ color: '#ffffff', map: Zm.TEX.wood, roughness: 0.8 }); Zm.bx(g, deck, -6.4, -1.95, ROOF, ROOF + 0.06, -2.4, 2.4);
    const par = new THREE.MeshStandardMaterial({ color: '#c9c0b2', roughness: 0.9 }); Zm.bx(g, par, -6.6, -6.4, ROOF, ROOF + 1.0, -2.6, 2.4); Zm.bx(g, par, -6.6, 8.6, ROOF, ROOF + 1.0, -2.7, -2.4);
    const glass = new THREE.MeshStandardMaterial({ color: '#cfe6f0', transparent: true, opacity: 0.25, roughness: 0.1 }); Zm.bx(g, glass, -6.4, 8.4, ROOF, ROOF + 0.9, 2.38, 2.42);
    Zm.bx(g, new THREE.MeshStandardMaterial({ color: '#9a9a9a', metalness: 0.7, roughness: 0.3 }), -6.4, 8.4, ROOF + 0.9, ROOF + 0.95, 2.36, 2.44);
    const poleM = new THREE.MeshStandardMaterial({ color: '#2a2a2a' }); const poles = [v3(-6.3, ROOF, -2.3), v3(-6.3, ROOF, 2.2), v3(-1.95, ROOF, 2.2), v3(-1.95, ROOF, -2.3)];
    poles.forEach((p) => Zm.bx(g, poleM, p.x - 0.03, p.x + 0.03, ROOF, ROOF + 2.6, p.z - 0.03, p.z + 0.03));
    W.strings = Zm.stringLights([v3(-6.3, ROOF + 2.55, -2.3), v3(-1.95, ROOF + 2.55, 2.2), v3(-6.3, ROOF + 2.55, 2.2), v3(-1.95, ROOF + 2.55, -2.3), v3(-6.3, ROOF + 2.55, -2.3)], 10, 0.4); g.add(W.strings.g);
    W.roofL = [[-5.2, -0.6], [-3.0, 0.8], [-4.2, 1.8]].map(([x, z]) => { const l = new THREE.PointLight('#ffc27a', 0, 7 * S, 1.6); l.position.copy(M(x, ROOF + 2.3, z)); scene.add(l); return [l, qn('roofL', 16)]; });
    W.grill = pf('backyard-barbecue-grill-84d4ef'); W.grill.position.copy(M(-2.55, ROOF + 0.06, -1.1)); W.grill.rotation.y = -0.5; g.add(W.grill); W.grillFire = W.grill;
    W.chairA = pf('striped-deck-chair-70b506'); W.chairA.position.copy(M(-5.15, ROOF + 0.06, -0.45)); W.chairA.rotation.y = Math.PI; g.add(W.chairA);
    W.chairB = pf('striped-deck-chair-70b506'); W.chairB.position.copy(M(-4.0, ROOF + 0.06, -0.45)); W.chairB.rotation.y = Math.PI; g.add(W.chairB);
    [[-6.1, -2.1], [-2.3, 1.9], [-6.1, 1.9]].forEach(([x, z]) => { const p = pf('floor-houseplant-8fad17'); p.position.copy(M(x, ROOF + 0.06, z)); g.add(p); });
    W.shades = T7.sunglasses(); scene.add(W.shades); W.shades.visible = false; }
  // the city, the ground around the plot
  W.cityMats = Zm.skyline(g);
  { const gm = new THREE.MeshStandardMaterial({ color: '#4a4a4e', roughness: 0.95 }); Zm.bx(g, gm, -80, -6.75, -4, 0, -60, 2.4); Zm.bx(g, gm, 8.75, 80, -4, 0, -60, 2.4); Zm.bx(g, gm, -6.75, 8.75, -4, 0, -60, -2.7);
    const soil = new THREE.MeshStandardMaterial({ color: '#5a4636', roughness: 1 }); Zm.bx(g, soil, -80, 80, -9, -4, -60, 2.4); Zm.bx(g, soil, -6.75, 8.75, -9, BASE - 0.35, -2.7, 2.4); }
  // the pile's live top etc. use W.Z; the rims
  W.rimP = new THREE.DirectionalLight('#ff3399', 0); W.rimC = new THREE.DirectionalLight('#1ab2ff', 0); scene.add(W.rimP, W.rimP.target, W.rimC, W.rimC.target);
  // warm practicals: the lobby, the corridors, the stairs (always on: the emergency circuit)
  [[-4.0, 0], [-4.0, 1], [-4.0, 2], [-4.0, 3], [4.8, 1.0], [4.8, 2.0], [4.8, 3.0], [4.8, 4.0], [-4.0, -1]].forEach(([x, L]) => { const l = new THREE.PointLight('#ffcf94', qn('roomL', 14), 8 * S, 1.6); l.position.copy(M(x, LEVY(L) + 2.6, 0.6)); scene.add(l); });
  // ---- effects
  W.sparks = TB.sparks(scene, 400); W.dust = TB.dustSprites(scene, 300); W.debris = TB.debris(scene, 500);
  W.fire = B.fireSprites(scene, 200); W.smoke = B.smokeSprites(scene, 120);
  W.fxA = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  ctx.capFade = false;
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.thuds = [...T.fallA, ...T.fallB].map((tf, i) => roofZ(i, tf + 5).tl);
  shots();
  // compile everything up front
  { W.B.forEach((b) => { b.root.visible = true; }); W.Z.forEach((c) => { c.root.visible = true; }); ctx.renderer.compile(scene, camera); W.B.forEach((b) => { b.root.visible = false; }); }
  window.__ep864 = { W, THREE, ctx, T };
  console.warn('T ' + JSON.stringify(Object.fromEntries(Object.entries(T).filter(([, x]) => typeof x === 'number').map(([k, x]) => [k, +(+x).toFixed(2)]))));
  console.warn('shots ' + SH.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  window.__mids = SH.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('mids ' + window.__mids.join(' '));
  return expose(ctx, renderAt, T.squash, T);
}
function timelinePile() {   // when each body joins the pile (the time the growing top passes its height)
  W.pileT = W.pileY.map((y) => { let lo = T.pile0, hi = T.pile1 + 0.01; if (pileH(hi) < y) return 1e9; for (let k = 0; k < 30; k++) { const m = (lo + hi) / 2; if (pileH(m) < y) lo = m; else hi = m; } return hi; });
}
// ---- the bar: rail on the back wall -> in your hands -> wedged (bending) -> pulled -> prying the door
function bendK(t) { return t < T.bend0 ? 0 : easeOut(smooth(T.bend0, T.bend1, t)); }
function barPts(t) {
  const cy = cabY(t), wy = cy + 0.95, zw = CAB.z0 + 0.05;
  const rail = { a: M(-1.17, wy, zw), b: M(1.17, wy, zw), bend: 0 };
  const held = (cx, cz, yaw, y = 1.05) => ({ a: M(cx - Math.cos(yaw) * 1.17, cy + y, cz + Math.sin(yaw) * 1.17), b: M(cx + Math.cos(yaw) * 1.17, cy + y, cz - Math.sin(yaw) * 1.17), bend: 0 });
  const wedge = () => { const bk = bendK(t); return { a: M(0.32, cy + 0.02, 0.05), b: M(0.0, cy + CAB.h - 0.02 - 0.18 * bk, -0.1), bend: 0.32 * bk }; };
  const lerpB = (A, Bb, u) => ({ a: lp3(A.a, Bb.a, u), b: lp3(A.b, Bb.b, u), bend: lerp(A.bend, Bb.bend, u) });
  let r;
  if (t < T.ripT) r = rail;
  else if (t < T.wedgeT - 0.45) { const u = smooth(T.ripT, T.ripT + 0.35, t); r = lerpB(rail, held(0.05, -0.35, 0, 1.15), u); r.a.y += 0.12 * S * Math.sin(u * Math.PI); r.b.y += 0.12 * S * Math.sin(u * Math.PI); }
  else if (t < T.wedgeT) { const u = smooth(T.wedgeT - 0.45, T.wedgeT, t); const up = { a: M(0.6, cy + 0.6, 0.55), b: M(0.0, cy + 2.2, -0.1), bend: 0 }; r = u < 0.5 ? lerpB(held(0.05, -0.35, 0, 1.15), up, u * 2) : lerpB(up, wedge(), u * 2 - 1); }
  else if (t < T.pull) r = wedge();
  else if (t < T.exit0) { const bent = { a: M(0.32, cy + 0.02, 0.05), b: M(0.0, cy + CAB.h - 0.2, -0.1), bend: 0.32 }; const k = smooth(T.pry0, T.pry1, t), pr = { a: M(CAB.x0 - 0.14, cy + 1.0, 0.0), b: M(-0.05 - 0.25 * k, cy + 1.05, 0.15 + 0.75 * k), bend: 0.32 };
    r = lerpB(bent, pr, easeInOut(smooth(T.pull, T.pry0, t))); }
  else r = { a: M(-0.9, cy + 0.02, 0.85), b: M(0.9, cy + 0.05, 0.95), bend: 0.32 };   // dropped on the car floor
  // a point along the (bent) bar: a quadratic curve bowed sideways (+x +z)
  const side = v3(0.7, 0, 0.7).normalize();
  r.at = (u) => { const p = lp3(r.a, r.b, u); return p.addScaledVector(side, r.bend * S * 4 * u * (1 - u)); };
  return r;
}
function setBar(t) {
  const r = barPts(t), n = W.barSeg.length;
  for (let i = 0; i < n; i++) { const a = r.at(i / n), b = r.at((i + 1) / n), s = W.barSeg[i]; s.position.copy(a).add(b).multiplyScalar(0.5); s.scale.set(1, a.distanceTo(b), 1); s.quaternion.setFromUnitVectors(v3(0, 1, 0), b.clone().sub(a).normalize()); }
  // the wall brackets stay on the wall (bent out when ripped)
  const cy = cabY(t), rip = smooth(T.ripT, T.ripT + 0.15, t);
  W.brk.forEach((b, i) => { b.position.copy(M(i ? 1.1 : -1.1, cy + 0.95 - 0.04 * rip, CAB.z0 + 0.04 + 0.03 * rip)); b.rotation.x = 0.6 * rip; });
}
function setCables(t) {
  const top = M(0, ROOF + 1.2, 0).y, cr = M(0, roofTop(t), 0).y, xs = [-0.12, 0, 0.12];
  W.cables.forEach((c, i) => {
    if (i < 3) {   // car -> the sheave (before the snap); the lower ends ride down with the car after it
      let y0 = cr, y1 = top; if (t > T.snap) { const a = t - T.snap; y1 = Math.min(top, cr + Math.max(1.5, (top - cr) - 0.5 * G * S * a * a * 0.3)); }
      c.position.copy(M(xs[i], 0, 0)); c.position.y = (y0 + y1) / 2; c.scale.set(1, Math.max(0.01, y1 - y0), 1); c.rotation.set(0, 0, 0);
    } else {   // the cut ends hanging from the sheave, swinging
      c.visible = t > T.snap; const a = Math.max(0, t - T.snap), len = 0.8 * S;
      c.position.copy(M(xs[i - 3], 0, 0)); c.position.y = top - len / 2; c.scale.set(1, len, 1); c.rotation.set(0, 0, 0.3 * Math.sin(a * 6) * Math.exp(-a * 0.8));
    }
  });
}
// ---- dressing per floor (left wing): the lobby, corridors, the penthouse walls; floor numbers, exit signs
function dressRooms(g) {
  const { bx, TEX, Z: ZZ, X: XX } = Zm;
  const tiles = new THREE.MeshStandardMaterial({ color: '#ffffff', map: TEX.tiles, roughness: 0.4 }), carpet = new THREE.MeshStandardMaterial({ color: '#ffffff', map: TEX.carpet, roughness: 0.95 });
  const warmW = new THREE.MeshStandardMaterial({ color: '#e4c7a2', roughness: 0.9 }), roseW = new THREE.MeshStandardMaterial({ color: '#b86e56', roughness: 0.9 }), creamW = new THREE.MeshStandardMaterial({ color: '#efe4cf', roughness: 0.9 });
  const woodF = new THREE.MeshStandardMaterial({ color: '#ffffff', map: TEX.wood, roughness: 0.6 });
  for (let L = 0; L <= 4; L++) {
    const y = LEVY(L);
    // floor finish
    bx(g, L === 0 ? tiles : L === 4 ? woodF : carpet, XX.wl, XX.s0 - 0.12, y, y + 0.02, ZZ.b, ZZ.f);
    // back-wall finish (a skirting and a dado line)
    bx(g, L === 0 ? creamW : L === 4 ? creamW : L % 2 ? roseW : warmW, XX.wl, XX.s0 - 0.12, y, y + 2.9, ZZ.b, ZZ.b + 0.03);
    bx(g, new THREE.MeshStandardMaterial({ color: '#5a3a28', roughness: 0.7 }), XX.wl, XX.s0 - 0.12, y, y + 0.12, ZZ.b + 0.03, ZZ.b + 0.05);
    // windows on the back wall (daylight / night)
    const winM = new THREE.MeshStandardMaterial({ color: '#cfe2f2', emissive: '#ffe2b8', emissiveIntensity: 0.6, roughness: 0.2 });
    for (const wx of L === 4 ? [-5.6] : [-5.4, -3.4]) { bx(g, winM, wx - 0.55, wx + 0.55, y + 0.9, y + 2.3, ZZ.b + 0.05, ZZ.b + 0.07); bx(g, new THREE.MeshStandardMaterial({ color: '#f4f0e8' }), wx - 0.6, wx + 0.6, y + 0.85, y + 0.9, ZZ.b + 0.05, ZZ.b + 0.12); }
    // corridor apartment doors (floors 1-3)
    if (L >= 1 && L <= 3) for (const dx of [-4.4]) { bx(g, new THREE.MeshStandardMaterial({ color: '#6a3a22', roughness: 0.6 }), dx - 0.5, dx + 0.5, y, y + 2.1, ZZ.b + 0.05, ZZ.b + 0.1); }
    // a wall picture
    if (L === 4) { const art = T7.canvasTex(256, 256, (c, w, h) => { c.fillStyle = '#f4efe6'; c.fillRect(0, 0, w, h); c.fillStyle = '#e8a040'; c.beginPath(); c.arc(90, 110, 60, 0, 7); c.fill(); c.fillStyle = '#3a7ab0'; c.fillRect(120, 120, 100, 100); c.fillStyle = '#d8504a'; c.beginPath(); c.moveTo(40, 230); c.lineTo(140, 150); c.lineTo(200, 230); c.fill(); });
      bx(g, new THREE.MeshStandardMaterial({ map: art, roughness: 0.7 }), -4.4, -3.4, y + 1.95, y + 2.65, ZZ.b + 0.05, ZZ.b + 0.08); }
  }
  // the lobby: reception desk, plants
  bx(g, new THREE.MeshStandardMaterial({ color: '#c48a52', roughness: 0.5 }), -6.2, -5.0, 0, 1.05, -1.8, -0.4);
  bx(g, new THREE.MeshStandardMaterial({ color: '#efe4cf', roughness: 0.5 }), -6.25, -4.95, 1.05, 1.12, -1.85, -0.35);
  { const p = pf('floor-houseplant-8fad17'); p.position.copy(M(-2.3, 0.02, -1.9)); g.add(p); }
  // stair core: floor number discs + exit signs on the back wall at each landing
  for (let L = 0; L <= 4; L++) {
    const right = L % 2 === 0, x = right ? 7.7 : 2.1, y = LEVY(L);
    const num = T7.canvasTex(128, 128, (c) => { c.fillStyle = '#d8383a'; c.beginPath(); c.arc(64, 64, 60, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = '900 84px ITTInter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(L), 64, 68); });
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.22 * S, 32), new THREE.MeshStandardMaterial({ map: num, roughness: 0.6 })); d.position.copy(M(x, y + 1.9, ZZ.b + 0.02)); g.add(d);
    const ex = T7.canvasTex(256, 128, (c) => { c.fillStyle = '#1aa05a'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#fff'; c.font = '900 64px ITTInter, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EXIT', 128, 66); });
    const e = new THREE.Mesh(new THREE.PlaneGeometry(0.45 * S, 0.22 * S), new THREE.MeshStandardMaterial({ map: ex, emissive: '#ffffff', emissiveMap: ex, emissiveIntensity: 0.5 })); e.position.copy(M(x, y + 2.55, ZZ.b + 0.02)); g.add(e);
  }
}
