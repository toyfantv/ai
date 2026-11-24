// Ghost Stories Around the World 03, "The Woman Who Warned Us" (Ireland; the Banshee). Brief: video-farm
// stories/ghost_stories_world/PROMPT.md, VIDEO 3. A fictional take on the legend: she isn't the death, she is the warning.
// Finn (16) sees the banshee keening at the window; his father, Dad, says it's the wind and goes out to drive. She follows him
// to the car and points down the lane. Finn runs out and stands in the headlights. Beyond the hill the old oak comes down
// across the road where they would have been. She lowers her head and fades into the rain. Then she cries again, at the next
// house across the fields. Nobody is hurt.
// The sets are banshee603.js (the lane, the walls, the cottage, the car, the oak, the front room). The sky is Ponlai plates at
// infinity (tools/ponlai.py, midnight + overcast). Everything is a function of t.
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, v3, noise1, U, rng } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, NIGHT } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { loadPF } from '../engine/shadowtown.js';
import { seaSky, loadPlate } from '../engine/nightglass.js';
import { installPonlai } from '../engine/ponlook.js';
import { rain as rainFX, bolt, flashAt } from '../engine/ruins.js';
import { cloak, driftParticles } from '../engine/arena.js';
import { leafTime } from '../engine/forest.js';
import { PF603, LANE, CAR, HOME, OAK, FAR, ROOM, RM, country, car as makeCar, frontRoom, ghostify, recolour, groundH, laneH } from '../engine/banshee603.js';

let ctx, L, EV;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const AV = { finn: ['farm_daniel', 0.95, '#f1c9a5'], dad: ['farm_jake', 1.0, '#e8b78f'], ban: ['farm_charlotte', 1.0, '#e9e4ee'] };
const OUT = { ...NIGHT, ...P({ top: '#0c1426', horizon: '#26344c', haze: '#1c2638', sunColor: '#b9c8ec', hemiSky: '#5a6c90', hemiGround: '#1d2418' }),
  sunDir: v3(0.15, 0.62, -0.77), sunI: 1.5, sunDisc: 0, hemiI: 1.05, amb: 0.34, envI: 0.42, exposure: 1.15, bloom: 0.0, vig: 0, saturation: 1.08, contrast: 1.0,
  clarity: 0.3, bounce: 0.1, fogNear: 90, fogFar: 700, stars: 0, moon: 0, win: 0, lamp: 0 };
const IN = { ...OUT, hemiI: 0.42, amb: 0.16, envI: 0.18, sunI: 0.9, fogNear: 400, fogFar: 2000 };
// Ponlai stills at infinity: [file, yaw, pitch, vertical fov]
const PLATES = [['ghost603_o0', 0, 18, 54], ['ghost603_o1', -75, 18, 54], ['ghost603_o2', 75, 18, 54], ['ghost603_o1', -150, 18, 54], ['ghost603_o2', 150, 18, 54]];

// ---- helpers (ep401) ----
const _DOWN = new THREE.Vector3(0, -1, 0), _m4 = new THREE.Matrix4();
function aimArm(c, side, world, k = 1) { c.root.updateMatrixWorld(true); const a = c.arms[side], pw = a.parent.matrixWorld, sh = a.position.clone().applyMatrix4(pw); const q = new THREE.Quaternion(); pw.decompose(v3(), q, v3()); const d = world.clone().sub(sh).applyQuaternion(q.invert()).normalize(); a.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(_DOWN, d), k); }
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function place(c, p, yaw) { c.root.visible = true; rs(c); c.root.position.copy(p); c.root.rotation.y = yaw; }
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const H = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * c.sc, 0)); };
function face(c, name, t, ph = 0.3, o = {}) { if (Q.get('dbgface')) name = Q.get('dbgface').split(',')[Math.floor(t) % Q.get('dbgface').split(',').length]; c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph), viseme: o.viseme }); }
const talk = (i, t) => (t > L(i).start && t < L(i).end ? visemeAt(L(i).text, L(i).start, L(i).end, t) : undefined);
function lookAtP(c, p, k = 1, lim = 1.15) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function walk(c, dist, k = 1, amp = 0.5) {
  const hy = (c.hipY ?? 2) * c.sc, stride = 2 * hy * Math.sin(amp) * 0.95, ph = Math.PI * dist / stride, sn = Math.sin(ph), cs = Math.cos(ph), a = amp * k;
  c.legs[0].rotation.x = -sn * a; c.legs[1].rotation.x = sn * a;
  if (c.knee) { c.knee[0].rotation.x = Math.max(0, cs) * a * 0.9; c.knee[1].rotation.x = Math.max(0, -cs) * a * 0.9; }
  c.arms[0].rotation.x = sn * a * 0.8; c.arms[1].rotation.x = -sn * a * 0.8;
  c.hips.position.y = (c.hipY ?? 2) - (1 - Math.abs(cs)) * 0.06 * k;
  return ph;
}
const ends = (d, D, r = 0.7) => clamp(Math.min(d, D - d) / r);
function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1].clone();
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) return lp3(ks[i - 1][1], ks[i][1], smooth(ks[i - 1][0], ks[i][0], t));
  return ks[ks.length - 1][1].clone();
}
function reach(c, side, T, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * c.sc, b = c.J.fa * c.sc, S0 = arm.getWorldPosition(v3());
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
const handAt = (c, side) => { c.root.updateMatrixWorld(true); return v3(0, -c.J.fa, 0).applyMatrix4(c.elbow[side].matrixWorld); };
const G = (x, z, dy = 0) => v3(x, groundH(x, z) + dy, z);

// ---- where people go ----
const P0 = {
  door: v3(HOME.x + 2.3, 0, HOME.z + 7.4),                 // just outside the cottage door
  gate: v3(2.0, 0, LANE.wallS + 0.4),
  drv: v3(CAR.x + 2.2, 0, CAR.z + 5.2),                    // beside the driver's door (right-hand drive: the +z side)
  block: v3(CAR.x + 12.6, 0, CAR.z),                       // in front of the car, in the beams
  banCar: v3(CAR.x - 9.8, 0, CAR.z - 3.4),                 // the banshee, at the car's back corner by the gate
  banWin: v3(0.6, ROOM.y, RM.z1 + 8.5),                    // outside the front-room window
  stare: v3(CAR.x + 10.2, 0, CAR.z + 4.2),
  banEnd: v3(CAR.x + 9.6, 0, -6.8),                         // after the fall: on the lane behind Finn's left shoulder                 // Dad, after: past the bonnet, looking down the lane
};

// ---- the timeline ----
function events() {
  const s = (i) => L(i).start, e = (i) => L(i).end;
  const flash0 = 0.95;                                     // the first lightning, as she keens
  const curtain = s(1) + 0.45;                             // he draws the curtains
  const tug = s(2) - 0.35, keys = s(2) + 0.85;             // Dad shrugs his jacket on, takes the keys
  const out = s(3) - 0.2, inCar = e(4) - 0.1, ign = e(4) + 0.32;   // Dad walks out to the car; the engine; the lights
  const point = e(4) + 1.45;                               // she points down the lane
  const run0 = s(5) - 2.6, run1 = s(5) + 0.15;            // Finn runs out and stands in the beams
  const dadOut = e(5) + 0.05;                              // Dad is out of the car
  const flash1 = s(7) + 1.05, creak = s(7) + 1.5;          // lightning over the crest; the oak starts to lean
  const crack = e(7) + 0.02, fall0 = crack + 0.4;          // the crack; it goes
  const stare0 = s(8) - 0.9;                               // Dad walks forward to look
  const turn = s(9) - 0.1, bow = s(9) + 0.95;              // Finn turns to her; she lowers her head
  const fade0 = s(10) + 0.05, fade1 = e(10) + 0.35;        // she fades into the rain
  const hug = e(10) + 0.05;                                // Dad holds him
  const cry2 = s(11) - 0.45;                               // the next house
  return { flash0, curtain, tug, keys, out, inCar, ign, point, run0, run1, dadOut, flash1, creak, crack, fall0, stare0, turn, bow, fade0, fade1, hug, cry2, end: ctx.dur };
}
// the oak: a creak, then it goes (theta'' = k sin theta, integrated once at setup), a bounce, and it settles
const OAKF = { th0: 0.07, end: 1.5, tab: [] };
function oakTable() {
  let th = OAKF.th0, w = 0.05, t = 0; const dt = 1 / 600, k = 4.4;
  OAKF.tab = [[0, th]];
  while (th < OAKF.end && t < 5) { w += k * Math.sin(th) * dt; th += w * dt; t += dt; OAKF.tab.push([t, th]); }
  OAKF.dur = t;
}
function oakAngle(t) {
  const E = EV;
  if (t < E.creak) return 0;
  if (t < E.fall0) { const u = (t - E.creak) / (E.fall0 - E.creak); return OAKF.th0 * smooth(0, 1, u) + 0.012 * Math.sin(u * 19) * u; }   // the lean, in jerks
  const u = t - E.fall0;
  if (u < OAKF.dur) { const i = Math.min(OAKF.tab.length - 1, Math.floor(u * 600)); return OAKF.tab[i][1]; }
  const v = u - OAKF.dur;                                  // the crown bounces once and settles
  return OAKF.end - 0.07 * Math.exp(-v * 5.5) * Math.abs(Math.sin(v * 9.5));
}
const impactT = () => EV.fall0 + OAKF.dur;

// ---- the people ----
function poseFinn(c, t, sh) {
  const E = EV, s = (i) => L(i).start;
  if (sh.room) {                                           // in the front room, at the window
    const p = v3(0.9, ROOM.y, RM.z1 - 2.6);
    place(c, p, 0);
    const look = W.ban.root.visible ? H(W.ban) : v3(0.6, ROOM.y + 5.5, RM.z1 + 9);
    // he reaches for the curtains and draws them, his arms out to either side
    const k = smooth(E.curtain - 0.45, E.curtain, t), d = smooth(E.curtain, E.curtain + 1.25, t), back = smooth(E.curtain + 1.4, E.curtain + 1.9, t);
    if (k > 0) {
      const cl = W.room.cl, cr = W.room.cr;
      const hl = v3(lerp(RM.win.x0 - 1.6, -0.35, d), ROOM.y + RM.win.y1 - 0.1, RM.z1 - 0.65), hr = v3(lerp(RM.win.x1 + 1.6, 0.35, d) + 0.9, ROOM.y + RM.win.y1 - 0.1, RM.z1 - 0.65);
      reach(c, 1, lp3(handAt(c, 1), hl, k * (1 - back)), v3(-1, -0.6, -0.2), k * (1 - back)); reach(c, 0, lp3(handAt(c, 0), hr, k * (1 - back)), v3(1, -0.6, -0.2), k * (1 - back));
      void cl; void cr;
    }
    c.torso.rotation.x = 0.04 + 0.03 * Math.sin(t * 2.1);
    lookAtP(c, look, 0.9);
    face(c, t < E.curtain + 1.3 ? 'scared' : 'nervous', t, 0.4, { noBlink: t < 2.5 });
    return;
  }
  // outside: the run, the beams, the turn, the hug
  if (t < E.run0) { c.root.visible = false; return; }
  const path = [P0.door, P0.gate.clone().add(v3(1.5, 0, 3.0)), P0.block];
  const blockYaw = -Math.PI / 2;                           // facing the car (-x)
  if (t < E.run1) {
    const u = smooth(E.run0, E.run1, t) * 0.92 + 0.08 * clamp((t - E.run0) / (E.run1 - E.run0));
    const a = path[0].distanceTo(path[1]), b = path[1].distanceTo(path[2]), d = u * (a + b);
    const p = d < a ? lp3(path[0], path[1], d / a) : lp3(path[1], path[2], (d - a) / b), q = d < a ? path[1] : path[2];
    place(c, G(p.x, p.z), yawTo(p, q)); c.torso.rotation.x = 0.22; walk(c, d, ends(d, a + b, 0.6), 0.85);
    c.arms[0].rotation.x *= 1.4; c.arms[1].rotation.x *= 1.4; c.elbow.forEach((e) => { e.rotation.x = -1.1; });
    lookAtP(c, W.car.position.clone().add(v3(0, 3, 0)), 0.6); face(c, 'scared', t, 0.3, { noBlink: true });
    return;
  }
  let p = P0.block.clone(), yaw = lerp(blockYaw, Math.PI / 2, smooth(E.creak - 0.8, E.creak + 0.3, t));   // he turns to the hill
  const hugK = smooth(E.hug, E.hug + 0.7, t);
  if (hugK > 0) { p = lp3(P0.block, W.hugF, hugK); yaw = lerp(yaw, W.hugYawF, hugK); }
  place(c, G(p.x, p.z), yaw);
  // arms out in the beams, pleading; they come down when Dad gets out
  const arms = smooth(E.run1 - 0.1, E.run1 + 0.35, t) * (1 - smooth(E.dadOut + 0.6, E.dadOut + 1.2, t));
  if (arms > 0) { c.arms[0].rotation.set(-0.35 * arms, 0, -0.95 * arms); c.arms[1].rotation.set(-0.35 * arms, 0, 0.95 * arms); c.elbow.forEach((e) => { e.rotation.x = -0.3 * arms; }); }
  c.torso.rotation.x = 0.05 + 0.04 * Math.sin(t * 5.2) * (1 - smooth(E.dadOut, E.dadOut + 1, t));   // out of breath
  let look = W.car.position.clone().add(v3(2, 4.6, 3)), fc = 'scared', lk = 0.9;
  if (t > E.dadOut - 0.2) { look = H(W.dad); fc = 'sad'; }
  if (t > E.creak - 0.6) { look = v3(OAK.x, laneH(OAK.x) + 10, 0); fc = 'nervous'; lk = 1; }
  if (t > E.crack) fc = 'shocked';
  if (t > E.turn) {                                        // he turns: she is there, behind them
    const k = smooth(E.turn, E.turn + 0.55, t); c.torso.rotation.y = 0.55 * k;
    look = lp3(look, H(W.ban), k); fc = t > E.turn + 0.3 ? 'sad' : 'surprised'; lk = 1;
    if (t > E.fade1 - 0.5) { look = lp3(H(W.ban), v3(P0.banEnd.x, 6, P0.banEnd.z), smooth(E.fade1 - 0.5, E.fade1, t)); }
  }
  if (hugK > 0) {                                          // and Dad's arms round him: he holds on, his face on Dad's shoulder
    c.torso.rotation.y = lerp(c.torso.rotation.y, 0, hugK);
    const d = W.dad, back = H(d).add(v3(0, -1.9, 0)).addScaledVector(v3(Math.sin(W.hugYawF), 0, Math.cos(W.hugYawF)), 2.2);
    reach(c, 0, lp3(handAt(c, 0), back.clone().add(v3(Math.cos(W.hugYawF) * -0.7, 0, -Math.sin(W.hugYawF) * -0.7)), hugK), v3(1, -0.3, 0), hugK);
    reach(c, 1, lp3(handAt(c, 1), back.clone().add(v3(Math.cos(W.hugYawF) * 0.7, 0.3, -Math.sin(W.hugYawF) * 0.7)), hugK), v3(-1, -0.3, 0), hugK);
    look = H(d).add(v3(0, -0.6, 0)); lk = 0.5; fc = 'sad'; c.torso.rotation.x = 0.1 * hugK;
  }
  if (t > E.cry2 + 0.2) { look = lp3(look, FAR.clone().add(v3(0, 10, 0)), smooth(E.cry2 + 0.2, E.cry2 + 0.9, t)); lk = 1; fc = 'scared'; }
  lookAtP(c, look, lk);
  face(c, fc, t, 0.37, { viseme: talk(5, t), noBlink: t > E.crack && t < E.crack + 2 });
}

function poseDad(c, t, sh) {
  const E = EV, s = (i) => L(i).start;
  if (sh.room) {                                           // by the door: his jacket on, the keys off the hook
    const p = v3(RM.x0 + 3.4, ROOM.y, RM.door.z0 - 0.4);
    place(c, p, 0.95);
    const tg = smooth(E.tug - 0.25, E.tug + 0.2, t) * (1 - smooth(E.tug + 0.75, E.tug + 1.1, t));   // both hands at the collar: the shrug
    if (tg > 0) { const hp = H(c); reach(c, 0, lp3(handAt(c, 0), hp.clone().add(v3(0.9, -1.9, 0.4)), tg), v3(1, -0.4, 0.3), tg); reach(c, 1, lp3(handAt(c, 1), hp.clone().add(v3(-0.9, -1.9, 0.4)), tg), v3(-1, -0.4, 0.3), tg); c.torso.rotation.x = -0.08 * tg; }
    const kk = smooth(E.keys - 0.35, E.keys, t) * (1 - smooth(E.keys + 0.35, E.keys + 0.8, t));
    if (kk > 0) reach(c, 1, lp3(handAt(c, 1), W.room.keyHook, kk), v3(0, -1, 0.3), kk);
    const up = smooth(E.keys + 0.5, E.keys + 0.9, t);
    if (up > 0 && kk < 0.5) reach(c, 1, H(c).add(v3(-1.2, -2.4, 1.8)), v3(-0.6, -1, 0), up);
    W.keys.visible = t > E.keys; if (W.keys.visible) { const h = handAt(c, 1); W.keys.position.copy(h).add(v3(0, -0.35, 0)); W.keys.rotation.set(0.3, t * 0.6, 0.2 * Math.sin(t * 7)); }
    lookAtP(c, t < E.keys - 0.4 || t > E.keys + 0.3 ? v3(0.9, ROOM.y + 5.6, RM.z1 - 2.6) : W.room.keyHook, 0.85);
    face(c, t > s(2) - 0.1 ? 'bored' : 'neutral', t, 0.6, { viseme: talk(2, t) });
    return;
  }
  W.keys.visible = false;
  if (t < E.out) { c.root.visible = false; return; }
  if (t < E.inCar) {                                       // out of the door, down the path, through the gate, round to his door: hunched in the rain
    const path = [P0.door, P0.gate, P0.gate.clone().add(v3(1.2, 0, 4.0)), P0.drv];
    const segs = path.slice(1).map((q, i) => path[i].distanceTo(q)), D = segs.reduce((a, b) => a + b, 0);
    const d = D * smooth(E.out, E.inCar + 0.15, t) * 0.96 + D * 0.04 * clamp((t - E.out) / (E.inCar - E.out));
    let r = d, i = 0; while (i < segs.length - 1 && r > segs[i]) { r -= segs[i]; i++; }
    const p = lp3(path[i], path[i + 1], Math.min(1, r / segs[i]));
    place(c, G(p.x, p.z), yawTo(path[i], path[i + 1])); walk(c, d, ends(d, D, 0.6), 0.52);
    c.torso.rotation.x = 0.16; c.neck.rotation.x = 0.25; c.arms[0].rotation.x = -0.3; c.elbow[0].rotation.x = -1.2;   // the keys in his hand, his collar up
    face(c, 'bored', t, 0.6, {});
    return;
  }
  if (t < E.dadOut) { c.root.visible = false; return; }   // in the car
  // out of the car, by his door: frustrated, arms out; then he walks up past the bonnet and stares
  let p = P0.drv.clone(), yaw = yawTo(P0.drv, P0.block) - 0.25;
  const sk = smooth(E.stare0, E.stare0 + 1.6, t);
  if (sk > 0) { p = lp3(P0.drv, P0.stare, sk); yaw = lerp(yaw, Math.PI / 2 + 0.12, smooth(E.stare0 + 1.0, E.stare0 + 1.8, t)); }
  const hugK = smooth(E.hug, E.hug + 0.7, t);
  if (hugK > 0) { p = lp3(P0.stare, W.hugD, hugK); yaw = lerp(Math.PI / 2 + 0.12, W.hugYawD, hugK); }
  place(c, G(p.x, p.z), yaw);
  if (sk > 0 && sk < 1) walk(c, P0.drv.distanceTo(P0.stare) * sk, ends(sk, 1, 0.2), 0.42);
  if (hugK > 0 && hugK < 1) walk(c, W.hugD.distanceTo(P0.stare) * hugK, ends(hugK, 1, 0.25), 0.36);
  const fr = smooth(E.dadOut + 0.1, E.dadOut + 0.5, t) * (1 - smooth(L(6).end + 0.1, L(6).end + 0.6, t));
  if (fr > 0) { c.arms[0].rotation.set(-0.7 * fr, 0, -0.55 * fr); c.arms[1].rotation.set(-0.7 * fr, 0, 0.55 * fr); c.elbow.forEach((e) => { e.rotation.x = -0.9 * fr; }); c.torso.rotation.x = -0.05 * fr; }
  let look = H(W.finn), fc = 'angry';
  if (t > L(6).end + 0.2) fc = 'skeptic';
  if (t > E.creak - 0.4) { look = v3(OAK.x, laneH(OAK.x) + 10, 0); fc = 'suspicious'; }
  if (t > E.crack) fc = 'shocked';
  if (t > s(8) - 0.2) fc = 'scared';
  if (t > E.turn + 0.4) { look = lp3(look, H(W.finn), smooth(E.turn + 0.4, E.turn + 1.0, t)); fc = 'sad'; }
  if (hugK > 0) {
    const f = W.finn, back = H(f).add(v3(0, -2.0, 0)).addScaledVector(v3(Math.sin(W.hugYawD), 0, Math.cos(W.hugYawD)), 2.0);
    reach(c, 0, lp3(handAt(c, 0), back.clone().add(v3(Math.cos(W.hugYawD) * -0.6, 0.2, -Math.sin(W.hugYawD) * -0.6)), hugK), v3(1, -0.2, 0), hugK);
    reach(c, 1, lp3(handAt(c, 1), back.clone().add(v3(Math.cos(W.hugYawD) * 0.6, 0.6, -Math.sin(W.hugYawD) * 0.6)), hugK), v3(-1, -0.2, 0), hugK);
    look = H(f).add(v3(0, -0.4, 0)); fc = 'sad'; c.torso.rotation.x = 0.06 * hugK;
  }
  if (t > E.cry2 + 0.35) { look = lp3(look, FAR.clone().add(v3(0, 10, 0)), smooth(E.cry2 + 0.35, E.cry2 + 1.0, t)); fc = 'scared'; }
  lookAtP(c, look, 0.95);
  face(c, fc, t, 0.61, { viseme: talk(6, t) });
}

// the banshee: at the window, at the car, pointing; her head bowed; gone; at the next house
function poseBan(c, t, sh) {
  const E = EV, s = (i) => L(i).start;
  let p, yaw, fc = 'sad', mouth = 'gasp', look = null, keen = 0;
  if (sh.room) { p = P0.banWin.clone(); yaw = Math.PI; keen = t < s(1) + 0.4 ? 1 : 0.6; look = v3(0.9, ROOM.y + 6, RM.z1 - 2.6); }
  else if (sh.name === 'next' || sh.name === 'nextc') { p = W.farSpot.clone(); yaw = W.farYaw; keen = smooth(E.cry2 - 0.2, E.cry2 + 0.3, t); look = W.farSpot.clone().add(v3(Math.sin(yaw) * 10, 5, Math.cos(yaw) * 10)); }
  else { p = G(P0.banCar.x, P0.banCar.z); yaw = yawTo(P0.banCar, W.dad.root.visible ? W.dad.root.position : P0.drv); look = W.dad.root.visible ? H(W.dad) : W.car.position.clone().add(v3(1, 4, 0)); keen = 0.25;
    if (t > E.point - 0.6) { yaw = lerp(yaw, Math.PI / 2 - 0.08, smooth(E.point - 0.6, E.point, t)); look = v3(OAK.x, 14, 0); keen = 1; }
    if (t > E.run1) { yaw = yawTo(P0.banCar, P0.block); look = H(W.finn); keen = 0.15; }
    if (t > E.crack) { p = G(P0.banEnd.x, P0.banEnd.z); yaw = yawTo(P0.banEnd, P0.block); look = H(W.finn); keen = 0; } }
  place(c, p, yaw);
  // she drifts: a slow float, the hem off the ground
  c.root.position.y += 0.35 + 0.12 * Math.sin(t * 1.3);
  c.torso.rotation.x = 0.04 + 0.03 * Math.sin(t * 0.9);
  if (!sh.room && sh.name !== 'next' && sh.name !== 'nextc') {
    const pk = smooth(E.point - 0.15, E.point + 0.45, t) * (1 - smooth(E.run1 + 0.6, E.run1 + 1.3, t));
    if (pk > 0) { reach(c, 0, lp3(handAt(c, 0), H(c).add(v3(5, -0.6, 0.4)), pk), v3(0, -1, 0.2), pk); }
    const bw = smooth(E.bow, E.bow + 1.1, t);
    if (bw > 0) { c.neck.userData.bow = 0.42 * bw; c.torso.rotation.x += 0.1 * bw; }
  }
  if (sh.room || sh.name === 'next' || sh.name === 'nextc') { c.arms[0].rotation.set(-0.15, 0, -0.12); c.arms[1].rotation.set(-0.15, 0, 0.12); }
  if (look) lookAtP(c, look, 0.8, 0.9);
  c.neck.rotation.x += c.neck.userData.bow || 0; c.neck.userData.bow = 0;
  // her face: sorrow; when she keens, the mouth opens in a long vowel
  const vow = keen > 0.5 ? 'O' : undefined;
  face(c, keen > 0.5 ? 'cry' : 'sad', t, 0.8, { viseme: vow, noBlink: keen > 0.5 });
  // the cloak and hair move in the wind
  if (W.cloakU) W.cloak.update(0.5);
  W.banLight.position.copy(H(c)).add(v3(0, -1.5, 0.8));
}

// ---- shots ----
function shots() {
  const s = (i) => L(i).start, e = (i) => L(i).end, E = EV, Sx = [], add = (name, t0, f, o = {}) => Sx.push({ name, t0: () => t0, f, t1: () => 0, ...o });
  const R = ROOM, wz = RM.z1;
  // the front room: the window over his shoulder, her outside it
  add('hook', 0, (u) => ({ pos: lp3(v3(2.6, R.y + 7.0, wz - 9.4), v3(2.0, R.y + 6.8, wz - 7.6), u), look: v3(0.2, R.y + 5.8, wz + 6), fov: 46 }), { room: true });
  add('curtain', s(1) - 0.1, (u) => ({ pos: lp3(v3(-8.2, R.y + 6.6, wz - 6.8), v3(-7.6, R.y + 6.4, wz - 6.3), u), look: v3(0.6, R.y + 5.4, wz - 0.6), fov: 52 }), { room: true });
  add('dad', s(2) - 0.12, (u) => ({ pos: lp3(v3(RM.x0 + 11.5, R.y + 6.3, RM.door.z0 + 6.8), v3(RM.x0 + 11.0, R.y + 6.2, RM.door.z0 + 6.2), u), look: v3(RM.x0 + 3.0, R.y + 4.6, RM.door.z0 - 1.0), fov: 54 }), { room: true });
  // outside: the yard, the car, her at its back
  add('yard', s(3) - 0.12, (u) => ({ pos: lp3(v3(21, 9, 15), v3(18.5, 8.5, 12.5), u), look: v3(2, 4.2, -14), fov: 50 }));
  add('follow', s(4) - 0.1, (u) => ({ pos: lp3(v3(-16, 6.6, 9), v3(-14.5, 6.4, 8), u), look: v3(1, 4.2, -6), fov: 50 }));
  add('lights', E.inCar + 0.12, (u) => ({ pos: lp3(v3(CAR.x + 15.5, 3.2, CAR.z + 7.5), v3(CAR.x + 14.5, 3.1, CAR.z + 6.8), u), look: v3(CAR.x + 5, 2.3, CAR.z), fov: 44 }));
  add('point', E.point - 0.6, (u) => ({ pos: lp3(v3(P0.banCar.x + 6.5, 6.0, P0.banCar.z - 8.5), v3(P0.banCar.x + 6.0, 5.9, P0.banCar.z - 7.8), u), look: v3(P0.banCar.x + 0.6, 5.0, P0.banCar.z + 0.3), fov: 50 }));
  add('run', E.point + 0.75, (u) => ({ pos: lp3(v3(CAR.x + 26, 5.2, 5), v3(CAR.x + 25, 5.0, 4.5), u), look: v3(CAR.x + 12, 3.8, -2), fov: 50 }));
  add('block', E.run1 + 0.25, (u) => ({ pos: lp3(v3(CAR.x + 7.4, 3.6, CAR.z + 4.6), v3(CAR.x + 7.9, 3.7, CAR.z + 4.0), u), look: v3(P0.block.x, 4.2, P0.block.z), fov: 50 }));
  add('dadout', E.dadOut - 0.05, (u) => ({ pos: lp3(v3(P0.block.x + 4, 6.3, P0.block.z - 3), v3(P0.block.x + 3.5, 6.2, P0.block.z - 2.6), u), look: v3(P0.drv.x, 5.0, P0.drv.z), fov: 50 }));
  add('road', L(6).end + 0.25, (u) => ({ pos: lp3(v3(CAR.x - 12, 6.0, CAR.z + 5.5), v3(CAR.x - 9, 6.1, CAR.z + 5.2), u), look: v3(OAK.x, laneH(OAK.x) + 8, 2), fov: 40 }));
  add('fall', E.crack - 0.15, (u) => ({ pos: lp3(v3(OAK.x - 82, laneH(OAK.x - 82) + 10, -3), v3(OAK.x - 79, laneH(OAK.x - 79) + 10.2, -3.5), u), look: v3(OAK.x - 2, laneH(OAK.x) + 13, -6), fov: 50 }));
  add('stare', s(8) - 0.25, (u) => ({ pos: lp3(v3(P0.stare.x - 6.5, 7.2, P0.stare.z + 5.5), v3(P0.stare.x - 6.0, 7.0, P0.stare.z + 5.0), u), look: v3(OAK.x - 10, laneH(OAK.x) + 3, -3), fov: 42 }));
  add('turn', E.turn - 0.15, (u) => ({ pos: lp3(v3(P0.block.x + 6, 5.8, P0.block.z + 2.2), v3(P0.block.x + 5.5, 5.7, P0.block.z + 1.9), u), look: v3(P0.block.x - 1.2, 5.0, P0.block.z - 2.4), fov: 50 }));
  add('bow', E.bow - 0.25, (u) => ({ pos: lp3(v3(P0.block.x + 2.6, 6.3, P0.block.z + 2.2), v3(P0.block.x + 2.2, 6.2, P0.block.z + 1.8), u), look: v3(P0.banEnd.x, 5.2, P0.banEnd.z), fov: 36 }));
  add('fade', E.fade0 - 0.2, (u) => ({ pos: lp3(v3(P0.block.x + 5, 5.8, P0.block.z + 5), v3(P0.block.x + 5.6, 5.9, P0.block.z + 5.6), u), look: v3(P0.banEnd.x + 1, 4.4, P0.banEnd.z), fov: 50 }));
  add('hug', E.hug + 0.1, (u) => ({ pos: lp3(v3(W.hugC.x + 3.5, 5.8, W.hugC.z + 11.5), v3(W.hugC.x + 3.0, 5.6, W.hugC.z + 10.5), u), look: v3(W.hugC.x, 4.4, W.hugC.z), fov: 50 }));
  add('next', E.cry2 - 0.1, (u) => ({ pos: lp3(v3(W.hugC.x - 6, 12, W.hugC.z + 13), v3(W.hugC.x - 5.5, 11.8, W.hugC.z + 12), u), look: W.farSpot.clone().add(v3(0, 4, 0)), fov: 32 }));
  add('nextc', s(11) + 1.05, (u) => { const f = W.farSpot, d = v3(f.x - W.hugC.x, 0, f.z - W.hugC.z).normalize(); const c = f.clone().addScaledVector(d, -lerp(70, 58, u)); c.y = groundH(c.x, c.z) + 9; return { pos: c, look: f.clone().add(v3(0, 5.2, 0)), fov: 26 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- impact debris: leaves, twigs, spray, all pure functions of the time since the crown hit ----
function debris(scene) {
  const n = 420, r = rng(603), geo = new THREE.PlaneGeometry(0.45, 0.3), m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), n);
  const it = [], col = new THREE.Color(); const cols = ['#20431f', '#2f5a2a', '#3d6a31', '#4a3a26'];
  for (let i = 0; i < n; i++) { const a = r() * 6.28, sp = 4 + r() * 16; it.push({ off: v3((r() - 0.5) * 30, r() * 6, (r() - 0.5) * 22), v: v3(Math.cos(a) * sp * 0.6, 6 + r() * 14, Math.sin(a) * sp * 0.6), spin: v3(r() * 9, r() * 9, r() * 9), drag: 0.6 + r() * 1.2 }); m.setColorAt(i, col.set(cols[i % 4])); }
  m.instanceColor.needsUpdate = true; m.frustumCulled = false; m.userData.noAO = true; m.castShadow = false; scene.add(m);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = v3(1, 1, 1), p = v3();
  // the spray off the wet road: pale points
  const sn = 600, sp = new Float32Array(sn * 3), sd = []; for (let i = 0; i < sn; i++) { const a = r() * 6.28, v = 6 + r() * 18; sd.push([(r() - 0.5) * 34, (r() - 0.5) * 6, Math.cos(a) * v * 0.5, 3 + r() * 9, Math.sin(a) * v * 0.5]); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const spray = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#c9d4e2', size: 0.22, transparent: true, opacity: 0.7, depthWrite: false })); spray.frustumCulled = false; spray.userData.noAO = true; scene.add(spray);
  return {
    set(age, at) {
      m.visible = spray.visible = age > 0 && age < 4.5;
      if (!m.visible) return;
      it.forEach((a, i) => { const k = (1 - Math.exp(-a.drag * age)) / a.drag;
        p.set(at.x + a.off.x + a.v.x * k, at.y + a.off.y + a.v.y * k - 4.9 * age * age / (1 + a.drag * age * 0.8), at.z + a.off.z + a.v.z * k);
        p.y = Math.max(p.y, groundH(p.x, p.z) + 0.05);
        q.setFromEuler(e.set(a.spin.x * age, a.spin.y * age, a.spin.z * age)); M.compose(p, q, sc); m.setMatrixAt(i, M); });
      m.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < sn; i++) { const d = sd[i], tt = age; const y = at.y - 6 + d[3] * tt - 9.8 * tt * tt; sp[i * 3] = at.x + d[0] + d[2] * tt; sp[i * 3 + 1] = Math.max(-50, y); sp[i * 3 + 2] = at.z + d[1] + d[4] * tt; }
      sg.attributes.position.needsUpdate = true; spray.material.opacity = 0.7 * clamp(1 - age / 1.4);
    },
  };
}

function renderAt(t) {
  const E = EV;
  let sh = shotAt(W.shots, t);
  const def = W.shots.find((x) => x.name === sh.name); sh.room = !!def.room;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(';')[Math.round(t * 100) % cq.split(';').length].split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  if (ctx.thumbMode) sh = { ...W.shots.find((x) => x.name === 'turn').f(0.5, t), name: 'turn', room: false };
  // lightning
  const fl = flashAt([[E.flash0, 1], [E.flash0 + 2.3, 0.35], [E.flash1, 0.9], [E.crack + 0.05, 0.7], [E.fade0 + 1.2, 0.25]], t);
  const env = sh.room ? IN : OUT;
  applyEnv(ctx, { ...env, hemiI: env.hemiI + fl * 1.6, amb: env.amb + fl * 0.5, sunI: env.sunI + fl * 2.5 });
  W.bolt.set(fl > 0.3 && !sh.room ? fl : 0);
  // the sky
  W.sky.U.gain.value = (sh.room ? 0.55 : 0.95) * (1 + fl * 1.4); W.sky.U.time.value = t;
  // rain round the camera
  { const d = sh.look.clone().sub(sh.pos).normalize(); W.rain.centre.copy(sh.pos).addScaledVector(d, 14 * Math.max(1, 50 / (sh.fov || 50))); W.rain.update(t); W.rain.visible = !sh.room; }
  leafTime(t, 0.25 + 0.2 * Math.sin(t * 0.7));
  // the cottages' windows
  W.C.home.win(1.0); W.C.far.win(sh.name === 'next' || sh.name === 'nextc' ? 1.3 : 1.0);
  // the car: dark until he turns the key, then the lights (a flicker as the engine catches)
  const ign = t < E.ign ? 0 : t < E.ign + 0.12 ? 0.6 : t < E.ign + 0.2 ? 0.15 : 1;
  W.car.set(ign, { tail: ign, spot: sh.name === 'block' ? 0.12 : 1, beam: sh.name === 'run' || sh.name === 'block' ? 0 : sh.name === 'lights' || sh.name === 'block' || sh.name === 'road' || sh.name === 'point' || sh.name === 'stare' ? 1 : 0.7 });
  W.exh.set(ign > 0 ? (t - E.ign) % 2.4 : -1);
  // the oak
  const a = oakAngle(t); W.C.oak.pose(a, t > E.creak - 3 ? 1 + 2 * smooth(E.creak - 1, E.creak, t) : 0.4, t);
  W.deb.set(t - impactT(), W.C.oak.point(0.75));
  // the room
  W.room.pane.U.t.value = t; W.room.cl.set(smooth(E.curtain, E.curtain + 1.25, t), t, 0.2); W.room.cr.set(smooth(E.curtain + 0.05, E.curtain + 1.3, t), t, 0.2);
  W.roomL.intensity = sh.room ? 60 * (0.95 + 0.05 * Math.sin(t * 13)) : 0; W.fireL.intensity = sh.room ? 30 * (0.8 + 0.2 * noise1(t * 6)) : 0;
  W.homeL.intensity = sh.room ? 0 : 70;
  // the people
  poseFinn(W.finn, t, sh); poseDad(W.dad, t, sh); poseBan(W.ban, t, sh);
  if (sh.room) W.dad.root.visible = sh.name === 'dad';
  if (sh.room && sh.name === 'dad') W.finn.root.visible = false;
  // the banshee: translucent, and gone after the fade (until the next house)
  { let op = 0.82, fade = 0; if (!sh.room && sh.name !== 'next' && sh.name !== 'nextc') { fade = smooth(E.fade0, E.fade1, t); }
    if (sh.name === 'next' || sh.name === 'nextc') { op = 0.86; fade = 1 - smooth(E.cry2 - 0.6, E.cry2 - 0.1, t); }
    if (sh.room && sh.name === 'curtain') op = 0.82 * (1 - smooth(E.curtain + 0.9, E.curtain + 1.3, t) * 0.0);
    W.banU.op.value = op; W.banU.fade.value = fade; W.ban.root.visible = fade < 0.995;
    W.banLight.intensity = W.ban.root.visible ? 26 * (1 - fade) : 0;
    W.motes.set(t - E.fade0 + 0.2); if (sh.room || sh.name === 'next' || sh.name === 'nextc') W.motes.visible = false; }
  // impact shake
  const ia = t - impactT(); const shake = ia > 0 && ia < 0.9 && (sh.name === 'fall' || sh.name === 'stare') ? 2.2 * Math.exp(-ia * 4) : 0;
  ctx.scene.updateMatrixWorld(true);
  { const dq = Q.get('dbgchar'); if (dq) { const o = dq.split(';')[Math.round(t * 100) % dq.split(';').length].split(','), c = W[o[0]], hp = H(c).add(v3(0, -0.2 + (+o[3] || 0), 0)), f = c.root.rotation.y + (+o[1]) * Math.PI / 180, dist = +o[2] || 4.2; sh = { ...sh, pos: hp.clone().add(v3(Math.sin(f) * dist, 0, Math.cos(f) * dist)), look: hp, fov: 40 }; } }
  frame(ctx, t, sh, { steady: t < 3.6, shake, shadowSpan: sh.room ? 30 : sh.name === 'fall' || sh.name === 'road' ? 90 : 50, shadows: true });
  return sh.name;
}

// a puff of exhaust in the cold: a few soft sprites rising from the pipe
function exhaust(scene, from) {
  const n = 14, cv = document.createElement('canvas'); cv.width = cv.height = 64; const x = cv.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(220,225,235,0.5)'); g.addColorStop(1, 'rgba(220,225,235,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(cv), sp = []; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 })); s.userData.noAO = true; scene.add(s); sp.push(s); }
  return { set(age) { sp.forEach((s, i) => { const a = age - i * 0.17; s.visible = age >= 0 && a > 0 && a < 2.2; if (!s.visible) return; s.position.copy(from()).add(v3(-a * 1.6, a * 1.1 + 0.2, Math.sin(i * 2.1) * a * 0.4)); s.scale.setScalar(0.6 + a * 1.6); s.material.opacity = 0.35 * (1 - a / 2.2); }); } };
}

export async function setup() {
  ctx = await initStage('ep603', { look: 'pro', avatars: Object.values(AV).map((a) => a[0]), models: [] }); L = ctx.L;
  EV = events(); oakTable();
  await loadAlti(['neutral', 'nervous', 'scared', 'surprised', 'suspicious', 'skeptic', 'sad', 'cry', 'shocked', 'bored', 'angry', 'gasp', 'blink', ...(Q.get('dbgface') ? Q.get('dbgface').split(',') : [])]);
  await loadPF(PF603);
  const { scene, camera } = ctx; camera.far = 6000; camera.near = 0.2; camera.updateProjectionMatrix();
  ctx.sky.mesh.visible = false;
  // the land
  W.C = country(scene);
  W.car = makeCar(); W.car.position.set(CAR.x, laneH(CAR.x) + 0.02, CAR.z); scene.add(W.car);
  W.room = frontRoom(scene);
  // the people
  U.skinGlow = 0.12;
  const mk = (k) => { const [avatar, sc, skin] = AV[k]; const c = makeCharacter({ avatar, alti: true, skin, caustic: false, scale: sc }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.sc = sc; c.ud = {}; rs(c); return c; };
  W.finn = mk('finn'); W.dad = mk('dad'); W.ban = mk('ban');
  // Finn's hair goes red; Dad's blue flannel goes brown; her hair goes silver
  await recolour(W.finn, /acc_Accessory_8/, (r, g, b) => { if (r + g + b < 40) return null; const v = clamp((0.3 * r + 0.59 * g + 0.11 * b) / 255 * 2.2 + 0.1, 0, 1.3); return [Math.min(255, 196 * v + 20), Math.min(255, 84 * v + 8), Math.min(255, 34 * v + 4)]; });
  await recolour(W.finn, /UpperTorso|LowerTorso|UpperArm|LowerArm/, (r, g, b) => (g > r * 1.25 && g > b * 1.25 && g > 60 ? [r * 0.3, g * 0.36, b * 0.3] : null));
  await recolour(W.dad, /UpperTorso|LowerTorso|UpperArm|LowerArm/, (r, g, b) => { const lum = (0.3 * r + 0.59 * g + 0.11 * b) / 255;
    if (b > r * 1.25 && b > 40 && g < b * 0.85) { const v = clamp(lum * 2.4 + 0.15, 0, 1.2); return [Math.min(255, 120 * v + 14), Math.min(255, 76 * v + 8), Math.min(255, 44 * v + 4)]; }   // blue plaid -> brown
    if (b > 120 && g > 120 && r < 90) return [196, 188, 170];                                                                                                     // the cyan tee -> oatmeal
    return null; });
  await recolour(W.ban, /Hair/, (r, g, b) => { if (r + g + b < 30) return null; const v = clamp((0.3 * r + 0.59 * g + 0.11 * b) / 255 * 1.7 + 0.35, 0, 1.1); return [Math.min(255, 214 * v), Math.min(255, 220 * v), Math.min(255, 232 * v)]; });
  // Dad's short beard: a jaw band below his mouth (the Alti mouth stays clear for the lip sync)
  { const d = W.dad, hb = new THREE.Box3(); (d.headParts || []).forEach((m) => { m.geometry.computeBoundingBox(); hb.union(m.geometry.boundingBox); });
    const hw = (hb.max.x - hb.min.x) / 2, hh = hb.max.y - hb.min.y, cz = (hb.min.z + hb.max.z) / 2, hd = (hb.max.z - hb.min.z) / 2;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), rr = rng(5); x.fillStyle = '#3b2a1e'; x.fillRect(0, 0, 128, 128); for (let i = 0; i < 900; i++) { x.fillStyle = rr() < 0.5 ? 'rgba(20,12,8,0.6)' : 'rgba(90,62,40,0.5)'; x.fillRect(rr() * 128, rr() * 128, 1, 2 + rr() * 3); }
    const bm = new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cv), roughness: 1 });
    const beard = new THREE.Group(), y0 = hb.min.y + hh * 0.03, h0 = hh * 0.2;
    const chin = new THREE.Mesh(new THREE.BoxGeometry(hw * 1.5, h0, 0.12), bm); chin.position.set(0, y0 + h0 / 2, hb.max.z + 0.03); beard.add(chin);
    for (const sx of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.1, hh * 0.42, hd * 0.95), bm); side.position.set(sx * (hw + 0.035), y0 + hh * 0.2, cz + hd * 0.08); beard.add(side);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.32, h0 * 1.4, 0.12), bm); jaw.position.set(sx * hw * 0.84, y0 + h0 * 0.7, hb.max.z + 0.02); beard.add(jaw); }
    beard.traverse((o) => { if (o.isMesh) o.castShadow = true; }); (d.headParts?.[0]?.parent || d.head).add(beard); W.beard = beard; }
  // the banshee: the long grey cloak without its hood (her silver hair stays out), then the ghost material over all of her
  W.cloak = cloak(W.ban, { cloth: '#cfd3da', trim: '#a9b0bb', edge: '#e6eeff', slit: 0.2 });
  W.cloak.hidden.forEach((m) => { if (W.ban.head && (m.parent === W.ban.head || W.ban.head.children.includes(m))) m.visible = true; });
  if (W.ban.faceSheet) W.ban.faceSheet.visible = true;
  W.cloak.meshes.forEach((m) => { if (m.parent === W.ban.head) m.visible = false; });
  W.cloakU = true;
  W.banU = ghostify(W.ban, { opacity: 0.82, glow: '#c4d6ff', gk: 0.28, rim: 1.1 });
  W.banLight = new THREE.PointLight('#bcd0ff', 26, 22, 1.6); scene.add(W.banLight);
  W.motes = driftParticles(new Float32Array(Array.from({ length: 900 }, (_, i) => 0)), { dur: 2.6, c1: '#e8f0ff', c2: '#9fb6ff', size: 0.09, wind: v3(1.2, 0.2, 0.3) });
  scene.add(W.motes);
  // keys
  W.keys = new THREE.Group(); { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 20), new THREE.MeshStandardMaterial({ color: '#c9c9c9', metalness: 0.9, roughness: 0.3 })); W.keys.add(ring);
    for (const a of [0.3, -0.5]) { const k = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.03), ring.material); k.position.set(Math.sin(a) * 0.3, -0.3, 0); k.rotation.z = a; W.keys.add(k); } } scene.add(W.keys);
  // where the hug and the last shot are
  W.hugC = v3(P0.block.x - 2.2, 0, P0.block.z + 2.2);
  { const d = v3(1, 0, -0.35).normalize(); W.hugF = W.hugC.clone().addScaledVector(d, 1.4); W.hugD = W.hugC.clone().addScaledVector(d, -1.4); W.hugYawF = Math.atan2(-d.x, -d.z); W.hugYawD = Math.atan2(d.x, d.z); }
  { const f = W.C.far, fy = f.rotation.y, fwd = v3(Math.sin(fy), 0, Math.cos(fy)), side = v3(Math.cos(fy), 0, -Math.sin(fy)); W.farSpot = FAR.clone().addScaledVector(fwd, 12).addScaledVector(side, -6); W.farSpot.y = groundH(W.farSpot.x, W.farSpot.z); W.farYaw = yawTo(W.farSpot, FAR) + 0.4; }
  // lights: the moon is the stage's sun; the room has its lamp and its fire; the cottage throws warm light on the yard
  W.roomL = new THREE.PointLight('#ffc27a', 60, 0, 2); W.roomL.position.copy(W.room.lamp).add(v3(0, 0.6, -0.4)); W.roomL.castShadow = true; W.roomL.shadow.mapSize.set(1024, 1024); W.roomL.shadow.bias = -0.003; W.roomL.shadow.camera.far = 60; scene.add(W.roomL);
  W.fireL = new THREE.PointLight('#ff8a3a', 30, 30, 1.6); W.fireL.position.copy(W.room.fire).add(v3(-1.5, 1.0, 0)); scene.add(W.fireL);
  W.homeL = new THREE.PointLight('#ffb468', 70, 46, 1.4); W.homeL.position.set(HOME.x, 5, HOME.z + 12); scene.add(W.homeL);
  { const fl = new THREE.PointLight('#ffb468', 60, 60, 1.3); fl.position.copy(FAR).add(v3(Math.sin(W.C.far.rotation.y) * 12, 5, Math.cos(W.C.far.rotation.y) * 12)); scene.add(fl); }
  W.rain = rainFX(scene, { count: 7000, size: 64, height: 46, opacity: 0.34, color: '#b4c2d6' });
  W.bolt = bolt({ h: 220, seed: 7 }); W.bolt.position.set(260, -20, -420); scene.add(W.bolt);
  W.deb = debris(scene);
  W.exh = exhaust(scene, () => W.car.localToWorld(W.car.exhaust.clone()));
  // the sky: Ponlai plates at infinity
  const plates = [];
  for (const [name, yaw, pitch, fov] of PLATES) { try { plates.push({ tex: await loadPlate(`/web/assets/ponlai/${name}.jpg`), yaw, pitch, fov, aspect: 16 / 9, gain: 1 }); } catch { /* no plate: the far colour */ } }
  W.sky = seaSky(scene, plates, { gain: 0.95, twinkle: 0, sea: '#141c29', sky: '#1a2536' });
  plates.forEach((p, i) => W.sky.setPlate(i, p));
  W.shots = shots();
  // the motes for her fade: her cloak's surface at the start of the fade
  { const save = W.motes; poseBan(W.ban, EV.fade0, { name: 'fade', room: false }); W.ban.root.updateMatrixWorld(true); const pts = W.cloak.surfacePoints(900, 8); save.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts), 3)); }
  W.pl = installPonlai(ctx, { key: parseFloat(Q.get('key') || '0.1'), strength: 0.45, maxEV: 0.9, highlight: 6,
    localTone: { hinge: 0.12, high: 0.14, low: 0.1, width: 100 }, shadowContrast: { pivot: 0.03, slope: 0.08 },
    lut: { white: [0.99, 1.0, 1.02], shadows: { tint: [-0.006, 0.002, 0.016], sat: 1.05 }, mids: { tint: [0.0, 0.002, 0.004], sat: 1.04 }, highs: { tint: [0.012, 0.006, -0.01], sat: 0.96 },
      contrast: 0.12, bands: [{ hue: 32, width: 26, chroma: 0.14, bright: 0.02 }, { hue: 220, width: 40, chroma: 0.1 }] } });
  console.warn('shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  console.warn('events ' + JSON.stringify(Object.fromEntries(Object.entries(EV).map(([k, v]) => [k, +v.toFixed(3)]))) + ' impact ' + impactT().toFixed(3));
  window.__ep603 = { W, THREE, ctx, L, EV };
  return expose(ctx, renderAt, EV.turn + 0.8, { ...EV, impact: impactT() });
}
