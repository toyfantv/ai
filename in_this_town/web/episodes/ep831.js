// ep831: remake of the YouTube Short qY-PKN5g3aM, "How Electrical Outlets Work" (a ZackD-style 3D short), 24.0 s on the
// reference's own audio (music and effects, no words: no captions, as in the reference), 9:16, one moving take like the original.
// A hand pushes a phone charger into the wall outlet. The camera slides along the wall into its cross-section: a little blue-tiled
// power room inside the wall. A cowboy kid in a hi-vis vest dozes in an armchair; a hamster sleeps on the round rug. The kid wakes,
// stands, takes up his whip and cracks it over the hamster (one impact frame); the hamster leaps up, scurries across the tiles and into
// the big steel wheel, and runs. The belt turns the dynamo, its coils glow; the charge reaches the generator (colour on a grey world for
// a beat), lightning crawls over it, and the glowing glass pipes carry it up the wall, across the ceiling and down into the back of the
// socket (a whip pan with speed lines). Back in the living room the charge runs along the white cable across the floor, past the red
// sneakers, up into the phone in the guy's hands (one impact frame); the screen lights: the charging ring, 25%.
// Sets: engine/outlet831.js. Light: a warm front key through the cut, warm wall lanterns, a cool rim, the generator's blue.
// Anti-ghosting: render --samples 1 (no sub-frame accumulation), no shutter, no crossfades; every on/off keyed on t.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)   ?t0=<s> (debug: hold the take's camera at another time)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import * as O from '../engine/outlet831.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => +(Q.get(k) ?? d);
const QS = 0.93;
const KID = 'farm_cowboy', GUY = new URLSearchParams(globalThis.location?.search || '').get('guyk') || 'farm_toy_fan_tv';
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const bump = (t, a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);
const lp3 = (a, b, u) => a.clone().lerp(b, u);

// ---- light ----
const ROOM = { ...DAY, ...P({ top: '#3f86da', horizon: '#cfe6f6', haze: '#10243a', sunColor: '#ffe6c4', hemiSky: '#cfe2ff', hemiGround: '#40607a' }),
  sunDir: v3(-0.35, 0.62, 0.7), sunI: qn('rsun', 2.1), sunDisc: 0, hemiI: qn('rhem', 0.55), amb: 0.06, envI: 0.4, bounce: 0.3, exposure: qn('rx', 1.0), bloom: 0.02, vig: 0,
  saturation: qn('sat', 1.25), contrast: qn('con', 1.1), clarity: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };
const OUTE = { ...ROOM, ...P({ haze: '#1a2c52', sunColor: '#fff0dc', hemiSky: '#d6e2ff', hemiGround: '#5a3a28' }), sunDir: v3(-0.45, 0.7, 0.55), sunI: qn('osun', 2.2), hemiI: 0.6, exposure: qn('ox', 1.0) };

// ---- the timeline (from the reference's sound: the plug's click 0.30, the yawn 2.2-2.8, the thud 3.3, the swish 4.45, the crack 5.30,
// the scurry 5.6-8.1, into the wheel 8.2, the wheel's whirr 10.45, the hum from 11, the whoosh 17.6, the cable 19.2, the port 21.2, the chime 22.0)
const T = {
  plug: [0.05, 0.3], wake: [2.15, 2.85], rub: [2.85, 3.15], stand: [3.15, 3.42], step: [3.5, 4.25], wind: [4.3, 4.62], lash: [4.95, 5.3], crack: 5.3,
  jump: [5.34, 5.78], turn: [5.85, 6.2], run: [6.2, 8.05], hop: [8.05, 8.3], spinUp: [10.45, 11.4], dyn: 12.7, genOn: 14.0, arcs: [14.0, 16.4],
  pipe: [15.9, 18.3], whip: [17.45, 18.05], out: [18.3, 18.95], cable: [18.95, 21.2], port: 21.2, screen: 21.95, end: 24.0,
};
const IMPACT = [{ t: T.crack, mode: 1 }, { t: T.port, mode: 2 }];

// ---- the one take: camera keys [t, pos, look, fov] (room studs; the outer room is the same space at G x scale) ----
const FL = O.FLOOR;
const KEYS = [
  [0.0, v3(-43, 4.5, 22), v3(-34, 2.2, 0), 46],
  [0.45, v3(-37, 5.5, 26), v3(-28, 3, 0), 48],
  [1.3, v3(-16, 9, 44), v3(-6, 5.5, -6), 54],
  [2.0, v3(-8.4, 6.8, 0.5), v3(-8, 3.9, -11), 52],
  [3.0, v3(-7.4, 6.4, -0.8), v3(-7.2, 3.7, -10), 52],
  [3.8, v3(-6.6, 6.1, 3.4), v3(-6.4, 3.4, -8), 56],
  [4.8, v3(-1.6, 6, 6), v3(-1.3, 2.7, -6.5), 58],
  [5.22, v3(-1.7, 5.5, 6.2), v3(-1.4, 2.7, -6.4), 60],
  [5.6, v3(0.4, 4.1, 1.2), v3(1.5, 1.7, -6.3), 52],
  [6.5, v3(1.5, 3.8, 2.5), v3(4, 1.2, -5), 56],
  [7.4, v3(5, 4.2, 3.5), v3(9.5, 1.3, -5.5), 58],
  [8.3, v3(10.4, 5, 1.8), v3(13, 3.9, -9.5), 56],
  [9.6, v3(9, 7.2, 7), v3(13, 6.5, -10), 56],
  [12.0, v3(6, 9, 21), v3(14, 7.2, -10), 58],
  [13.2, v3(17, 6.5, 10), v3(24, 2.8, -11), 58],
  [14.3, v3(27, 8, 15), v3(34.5, 4.6, -10), 58],
  [16.0, v3(36, 8, 7), v3(43.5, 9, -18), 58],
  [16.8, v3(39.5, 6, 2), v3(43.5, 14, -15), 62],
  [17.4, v3(34, 9, 0), v3(28, 14.4, -6), 64],
  [17.95, v3(-10, 10, 0), v3(-18.6, 13, -14), 64],
  [18.45, v3(-26, 10, 30), v3(-26, 6, -8), 60],
  [18.95, v3(-75, 30, 110), v3(-40, -6, 0), 56],
  [19.6, v3(-60, FL + 14, 120), v3(-140, FL + 40, 230), 60],
  [20.3, v3(-70, FL + 16, 70), v3(-140, FL + 60, 210), 62],
  [21.05, v3(-136, FL + 30, 166), v3(-150, FL + 48, 184), 52],
  [21.6, v3(-150, FL + 116, 146), v3(-150, FL + 112, 200), 44],
  [24.1, v3(-150, FL + 116, 152), v3(-150, FL + 112, 200), 42],
];
function camAt(t) {
  let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1][0]) i++;
  const k0 = KEYS[Math.max(0, i - 1)], k1 = KEYS[i], k2 = KEYS[i + 1], k3 = KEYS[Math.min(KEYS.length - 1, i + 2)];
  const u = clamp((t - k1[0]) / (k2[0] - k1[0]));
  const cr = (a, b, c, d) => { const u2 = u * u, u3 = u2 * u; return b.clone().multiplyScalar(2).add(c.clone().sub(a).multiplyScalar(u)).add(a.clone().multiplyScalar(2).sub(b.clone().multiplyScalar(5)).add(c.clone().multiplyScalar(4)).sub(d).multiplyScalar(u2)).add(b.clone().multiplyScalar(3).sub(a).sub(c.clone().multiplyScalar(3)).add(d).multiplyScalar(u3)).multiplyScalar(0.5); };
  // the whip pan and the pull-out run on an ease (fast through the middle)
  return { pos: cr(k0[1], k1[1], k2[1], k3[1]), look: cr(k0[2], k1[2], k2[2], k3[2]), fov: lerp(k1[3], k2[3], u) };
}

// ---- character helpers (ep825's) ----
const _m4 = new THREE.Matrix4();
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.2) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q);
  const d = p.clone().sub(n); const fx = d.dot(f), ux = d.dot(up), sx = d.dot(v3().crossVectors(up, f));
  c.neck.rotation.y = clamp(Math.atan2(sx, fx), -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(ux, Math.hypot(fx, sx)) * 0.7, -0.6, 0.6) * k; }
function reach(c, sd, Tg, pole0 = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], sc = c.root.getWorldScale(v3()).x, a = c.J.ua * c.q * sc / c.q0, b = c.J.fa * c.q * sc / c.q0, S0 = arm.getWorldPosition(v3());
  const to = Tg.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02 * sc, a + b - 0.004 * sc);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole0.clone().addScaledVector(dir, -pole0.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
const handOf = (c, sd) => { c.root.updateMatrixWorld(true); return c.elbow[sd].localToWorld(v3(0, -c.J.fa * 1.0, 0)); };
const L2W = (c, x, y, z) => { c.root.updateMatrixWorld(true); return c.root.localToWorld(v3(x, y, z)); };
function armsDown(c) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, c.sx[i] * 0.08); }); c.elbow.forEach((e) => e.rotation.set(-0.15, 0, 0)); }
function legsWalk(c, ph, amp) { const s = Math.sin(ph); c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp; c.knee[0].rotation.x = Math.max(0, -Math.cos(ph)) * amp * 1.2; c.knee[1].rotation.x = Math.max(0, Math.cos(ph)) * amp * 1.2; }

// ---- the kid ----
const CHAIR = v3(-8, 0, -11);
const KSTAND = v3(-4.6, 0, -6.4);   // where he cracks the whip from
function poseKid(t) {
  const c = W.kid; rs(c); c.root.visible = true; c.root.scale.setScalar(1);
  const sitP = CHAIR.clone().add(v3(0, qn('kseat', 0.5), qn('kseatz', 0.55)));
  let fc = 'sleepy', closed = true, look = null;
  const hR = W.kR, hL = 1 - W.kR;
  if (t < T.stand[0]) {                                        // asleep in the chair; wakes, stretches, rubs an eye
    c.root.position.copy(sitP); c.root.rotation.y = 0;
    c.legs.forEach((l) => { l.rotation.x = -1.45; }); c.knee.forEach((n) => { n.rotation.x = 1.4; }); c.hips.position.y = c.hipY - c.J.thigh * 0.0;
    c.torso.rotation.x = -0.18 * (1 - smooth(T.wake[0], T.wake[0] + 0.3, t));
    const nod = t < T.wake[0] ? 0.35 + 0.04 * Math.sin(t * 2.2) : 0.35 * (1 - smooth(T.wake[0], T.wake[0] + 0.3, t));
    c.neck.rotation.x = nod; c.neck.rotation.z = t < T.wake[0] ? 0.25 : 0.25 * (1 - smooth(T.wake[0], T.wake[0] + 0.3, t));
    armsDown(c);
    const st = bump(t, T.wake[0], T.wake[1]);                     // the stretch: both arms up
    if (st > 0) for (const s of [0, 1]) { c.arms[s].quaternion.identity(); c.arms[s].rotation.set(0, 0, c.sx[s] * 2.7 * st); c.elbow[s].rotation.x = -0.3 * st; }
    else for (const s of [0, 1]) { c.arms[s].rotation.set(-0.5, 0, c.sx[s] * 0.12); c.elbow[s].rotation.x = -0.9; }   // hands on the lap
    if (t > T.rub[0]) { const k = bump(t, T.rub[0] - 0.05, T.stand[0] + 0.05); reach(c, hR, L2W(c, 0.25 * c.sx[hR], 4.3 + 0.08 * Math.sin(t * 40), 0.75), v3(0.4 * c.sx[hR], -1, 0.3), k); }
    closed = t < T.wake[0] + 0.15 || (t > T.wake[0] + 0.3 && t < T.wake[1] - 0.05);
    fc = t < T.wake[0] ? 'sleepy' : t < T.wake[1] ? 'sleepy' : 'skeptic';
  } else {
    // stands (the thud), steps toward the rug, the whip: wind back, lash, the crack, the follow-through
    const up = easeOut(arc(t, T.stand[0], T.stand[1])), wk = easeInOut(arc(t, T.step[0], T.step[1]));
    const standP = CHAIR.clone().add(v3(0, 0, 2.4));
    const p = lp3(lp3(sitP, standP, up), KSTAND, wk); p.y = lerp(sitP.y, 0, up);
    c.root.position.copy(p); c.root.rotation.y = lerp(0, Math.atan2(O.RX1, 0) * 0 + 1.05, smooth(T.step[0] - 0.1, T.step[0] + 0.3, t));
    if (up < 1) { c.legs.forEach((l) => { l.rotation.x = -1.45 * (1 - up); }); c.knee.forEach((n) => { n.rotation.x = 1.4 * (1 - up); }); c.torso.rotation.x = 0.35 * bump(t, T.stand[0], T.stand[1] + 0.15); }
    if (wk > 0 && wk < 1) legsWalk(c, (t - T.step[0]) * 11, 0.5);
    armsDown(c);
    // the whip hand
    const wind = smooth(T.wind[0], T.wind[1], t), lash = smooth(T.lash[0], T.lash[1], t), after = smooth(T.crack, T.crack + 0.5, t);
    const hand0 = L2W(c, 0.5 * c.sx[hR], 2.4, 0.6), handUp = L2W(c, 0.55 * c.sx[hR], 5.6, -0.6), handFwd = L2W(c, 0.4 * c.sx[hR], 3.5, 1.7), handRest = L2W(c, 0.5 * c.sx[hR], 2.7, 1.0);
    let hp = hand0; if (t > T.step[1] - 0.2) hp = lp3(lp3(lp3(hand0, handUp, wind), handFwd, lash), handRest, after);
    reach(c, hR, hp, v3(0.6 * c.sx[hR], -1, -0.2));
    reach(c, hL, L2W(c, 0.55 * c.sx[hL], 2.6, 0.2), v3(0.6 * c.sx[hL], -1, 0));
    c.torso.rotation.x += -0.12 * wind * (1 - lash) + 0.18 * lash * (1 - after * 0.6);
    fc = t < T.step[0] ? 'skeptic' : t < T.wind[0] ? 'focused' : t < T.crack + 0.4 ? 'angry' : 'smug';
    closed = false; look = t > T.step[0] ? W.hamHead : null;
  }
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.3, { closed, noBlink: !closed });
}
// the whip: a handle in his hand and a lash; the lash's tip follows its own path (trailing, unrolling, the crack, falling)
function whipAt(t) {
  const c = W.kid; if (t < T.step[0] - 0.4) { W.whip.visible = false; W.handle.visible = false; return; }
  W.whip.visible = true; W.handle.visible = true;
  const h = handOf(c, W.kR);
  const fwd = v3(Math.sin(c.root.rotation.y), 0, Math.cos(c.root.rotation.y)), side = v3(fwd.z, 0, -fwd.x);
  const wind = smooth(T.wind[0], T.wind[1], t), lash = smooth(T.lash[0], T.lash[1] - 0.04, t), after = smooth(T.crack + 0.02, T.crack + 0.7, t);
  const butt = h.clone().addScaledVector(fwd, -0.25).add(v3(0, -0.35, 0)), top = h.clone().addScaledVector(fwd, 0.45).add(v3(0, 0.55 + 0.6 * wind * (1 - lash), 0));
  W.handle.position.copy(butt.clone().lerp(top, 0.5)); W.handle.quaternion.setFromUnitVectors(v3(0, 1, 0), top.clone().sub(butt).normalize());
  // the tip: dragging on the floor behind; swung up and back; whipped forward over the hamster (the crack); dropped on the floor
  const ham = W.hamRest.clone();
  const tipDrag = h.clone().addScaledVector(fwd, -1.5).addScaledVector(side, 1.2).setY(0.08);
  const tipBack = h.clone().addScaledVector(fwd, -3.6).add(v3(0, 4.2, 0));
  const tipCrack = ham.clone().add(v3(0, 1.9, 0.0)).addScaledVector(fwd, 0.6);
  const tipDown = ham.clone().addScaledVector(fwd, -1.4).setY(0.08);
  let tip = lp3(tipDrag, tipBack, wind); tip = lp3(tip, tipCrack, lash); tip = lp3(tip, tipDown, after);
  // the bend: a mid point that trails the motion (a loop rolling out on the lash)
  const len = 8.5, mid = top.clone().lerp(tip, 0.5);
  const sag = v3(0, -1.6 * (1 - lash) * (1 - wind * 0.4) - 1.2 * after, 0);
  const roll = bump(t, T.lash[0] - 0.1, T.crack + 0.05);
  mid.add(sag).addScaledVector(fwd, -2.2 * roll).add(v3(0, 2.4 * roll, 0));
  const d = top.distanceTo(tip); if (d > len) tip.copy(top).addScaledVector(tip.clone().sub(top).normalize(), len);
  const curve = new THREE.CatmullRomCurve3([top, top.clone().lerp(mid, 0.5).add(v3(0, 0.3 * roll, 0)), mid, mid.clone().lerp(tip, 0.6), tip]);
  W.whip.geometry.dispose(); W.whip.geometry = new THREE.TubeGeometry(curve, 48, 0.07, 6, false);
  // taper: scale the radius along the tube (vertex-wise)
  const pa = W.whip.geometry.attributes.position, n = 48, ring = 7;
  for (let i = 0; i <= n; i++) { const k = lerp(1, 0.35, i / n), cp = curve.getPointAt(i / n); for (let j = 0; j < ring; j++) { const idx = i * ring + j; if (idx >= pa.count) break; const vx = pa.getX(idx) - cp.x, vy = pa.getY(idx) - cp.y, vz = pa.getZ(idx) - cp.z; pa.setXYZ(idx, cp.x + vx * k, cp.y + vy * k, cp.z + vz * k); } }
  pa.needsUpdate = true;
  W.whipTip = tip;
}

// ---- the hamster ----
function poseHam(t) {
  const h = W.ham; h.visible = true;
  const rest = W.hamRest, sc = 1;
  let p = rest.clone(), yaw = -Math.PI / 2 + 0.4, speed = 0, freeze = 0.2, squash = 1, pitch = 0, clip = 'Idle';
  if (t < T.crack) {                                       // asleep: curled low, breathing
    squash = 0.8 + 0.03 * Math.sin(t * 3.2); freeze = 0.05; p.y -= qn('hsink', 0.45);
  } else if (t < T.jump[1]) {                               // the startle: straight up, legs out
    const u = arc(t, T.jump[0], T.jump[1]); p.y += 2.6 * Math.sin(Math.PI * u); squash = t < T.jump[0] ? 0.7 : 1 + 0.25 * Math.sin(Math.PI * u); freeze = 0.4;
    yaw += 0.3 * u;
  } else if (t < T.run[0]) {                                // lands, turns to the wheel
    const u = smooth(T.turn[0], T.turn[1], t); yaw = lerp(-Math.PI / 2 + 0.7, Math.PI / 2 - 0.25, u); squash = 1 - 0.15 * Math.exp(-(t - T.jump[1]) * 12); speed = u > 0 && u < 1 ? 2 : 0; freeze = speed ? null : 0.2; clip = speed ? 'Walk' : 'Idle';
  } else if (t < T.hop[1]) {                                // the scurry along a curve to the wheel's mouth, the hop in
    const u = arc(t, T.run[0], T.run[1]), path = W.hamPath;
    p = path.getPointAt(Math.min(1, easeInOut(u) * 0.85 + u * 0.15)); const tg = path.getTangentAt(Math.min(0.999, u)); yaw = Math.atan2(tg.x, tg.z);
    speed = 1.6; freeze = null; clip = 'Run';
    if (t > T.hop[0]) { const hu = arc(t, T.hop[0], T.hop[1]); p = lp3(path.getPointAt(1), W.wheelIn, hu); p.y += qn('hoph', 2.3) * Math.sin(Math.PI * hu); yaw = Math.PI / 2; }
  } else {                                                  // running in the wheel (at the bottom, the wheel turns under it)
    p = W.wheelIn.clone(); yaw = Math.PI / 2; speed = 1.5 + 0.9 * smooth(T.spinUp[0], T.spinUp[1], t); freeze = null; clip = 'Run';
    p.y += 0.06 * Math.abs(Math.sin(t * speed * 3));
  }
  h.position.copy(p); h.rotation.set(0, yaw, 0); h.inner.rotation.x = pitch; h.inner.scale.set(sc, sc * squash, sc * (2 - squash) * 0.5 + 0.5);
  h.pose(t, { clip, speed, freeze });
  h.updateMatrixWorld(true);
  // the eyes: beads beside the head bone, in the hamster group's frame (the group's local space is in studs)
  const hw = h.worldToLocal(h.head.getWorldPosition(v3()));
  h.eyes.forEach((e, i) => { e.position.set(hw.x + (i ? 1 : -1) * qn('ex', 0.36), hw.y + qn('ey', 0.2), hw.z + qn('ez', 0.42)); e.scale.setScalar(qn('er', 0.13)); });
  W.hamHead = h.localToWorld(hw.clone().add(v3(0, 0.3, 0.4)));
}
// the wheel's angle: still until the hamster is in; spins up as it runs
function wheelAngle(t) {
  if (t < T.hop[1]) return 0;
  const a = t - T.hop[1], w0 = 1.6, w1 = 4.4, ramp = T.spinUp[1] - T.hop[1];
  const ang = a < ramp ? w0 * a + (w1 - w0) * a * a / (2 * ramp) * smooth(T.spinUp[0] - T.hop[1], ramp, a) : w0 * ramp + (w1 - w0) * ramp / 2 + w1 * (a - ramp);
  return ang;
}

// ---- the guy (outer room): kneels by the outlet, plugs in, holds the phone ----
const GUYP = v3(-150, FL, 232);
function poseGuy(t) {
  const c = W.guy; rs(c); c.root.visible = true;
  c.root.position.copy(GUYP); c.root.rotation.y = Math.PI;      // faces the wall (-z)
  const kk = c.J.thigh, sh = c.J.shin;
  // one knee down: the right thigh down and the shin back on the floor, the left foot planted ahead
  c.legs[0].rotation.x = -1.45; c.knee[0].rotation.x = 1.45; c.legs[1].rotation.x = -0.15; c.knee[1].rotation.x = 1.7;
  c.hips.position.y = c.hipY - (kk + sh) * qn('kneel', 0.48);
  c.torso.rotation.x = 0.12;
  armsDown(c);
  const pc = W.phoneAt(t);
  if (t < 1.2) {   // the plug: his far hand on the charger (off frame but the arm reads) - hand at the charger
    reach(c, W.gR, W.chargerP(t).clone().add(v3(-3.5, 0, 3.5)), v3(0.6 * c.sx[W.gR], -1, 0.2));
  }
  // both hands on the phone (the phone's sides)
  const hx = W.phoneSize.x / 2 + qn('hx', 1.5), hy = -W.phoneSize.y * qn('hy', 0.18), hz = qn('hz', -5);
  reach(c, 1 - W.gR, pc.clone().add(v3(-hx, hy, hz)), v3(-0.6, -1, 0.3));
  if (t >= 1.2) reach(c, W.gR, pc.clone().add(v3(hx, hy, hz)), v3(0.6, -1, 0.3));
  lookAtP(c, pc, 0.9);
  face(c, t > T.screen ? 'happy' : 'neutral', t, 0.4);
}

// ---- effects ----
function fx(t, cam) {
  const R = W.room;
  // the wheel, the belt, the dynamo
  const wa = wheelAngle(t); R.spin.rotation.z = -wa;
  R.beltT.offset.x = -wa * O.WHEEL.r * 0.52 / 8;
  R.dspin.rotation.z = -wa * (O.WHEEL.r * 0.52 / 1.3);
  const dynK = smooth(T.dyn - 0.6, T.dyn + 0.6, t);
  R.coilM.emissiveIntensity = 2.6 * dynK * (0.8 + 0.2 * Math.sin(t * 37));
  const gk = smooth(T.genOn - 0.15, T.genOn + 0.1, t);
  R.genCore.emissiveIntensity = 3.2 * gk * (0.85 + 0.15 * Math.sin(t * 53) * Math.sin(t * 17));
  R.gen.userData.bulb.emissiveIntensity = 0.4 + 5 * gk * (Math.sin(t * 9) > 0 ? 1 : 0.35);
  R.gen.userData.needle.rotation.z = lerp(0.9, -0.8, gk) + 0.06 * Math.sin(t * 31) * gk;
  W.genLight.intensity = qn('genl', 60) * gk * (0.8 + 0.2 * noise1(t * 13));
  W.dynLight.intensity = qn('dynl', 18) * dynK;
  // the charge in the pipes: its front runs from the generator to the socket box
  const pu = arc(t, T.pipe[0], T.pipe[1]); R.coreM.uniforms.uFront.value = t < T.pipe[0] ? -2 : lerp(0, R.pipeLen + 2, pu < 1 ? easeInOut(pu) * 0.6 + pu * 0.4 : 1);
  R.coreM.uniforms.uOn.value = t >= T.pipe[0] ? 1 : 0; R.coreM.uniforms.uT.value = t;
  const front = R.along(R.coreM.uniforms.uFront.value);
  W.pipeLight.position.copy(front); W.pipeLight.intensity = t > T.pipe[0] ? qn('pipel', 25) : 0;
  W.sockLight.intensity = qn('sockl', 30) * smooth(T.pipe[1] - 0.1, T.pipe[1] + 0.1, t) * (0.8 + 0.2 * Math.sin(t * 41));
  // lightning: the pool
  let k = 0; const seedT = Math.floor(t * 24);
  const bolt = (a, b, w = 0.12, wE = 0.03, seed = 1) => { if (k >= W.bolts.length) return; const B = W.bolts[k++]; B.mesh.visible = true; B.update(a, b, { cameraPos: cam.position, seed: seedT * 13 + seed, widthStart: w, widthEnd: wE, jitter: 0.6 }); };
  W.bolts.forEach((B) => { B.mesh.visible = false; });
  // the dynamo's sparks round the coils
  if (t > T.dyn && t < T.genOn + 0.4) for (let i = 0; i < 2; i++) { const a = R1(seedT + i * 7) * 6.28, b = a + 1.4; const c0 = v3(O.DYN.x, O.DYN.y, O.DYN.z); bolt(c0.clone().add(v3(Math.cos(a) * 1.9, Math.sin(a) * 1.9, (R1(seedT + i) - 0.5) * 5)), c0.clone().add(v3(Math.cos(b) * 1.9, Math.sin(b) * 1.9, (R1(seedT + i + 3) - 0.5) * 5)), 0.08, 0.02, i); }
  // the wire from the dynamo to the generator crackles as the charge goes over
  if (t > T.genOn - 0.6 && t < T.genOn + 0.2) bolt(v3(O.DYN.x + 3.3, O.DYN.y, O.DYN.z), lp3(v3(O.DYN.x + 3.3, O.DYN.y, O.DYN.z), v3(O.GEN.x - 3.5, 4.2, O.GEN.z), smooth(T.genOn - 0.6, T.genOn, t)), 0.16, 0.06, 9);
  // the generator: arcs crawling over the casing and leaping to the boxes
  if (t > T.arcs[0] && t < T.arcs[1] + 2.5) {
    const n = t < T.arcs[1] ? 7 : 3;
    for (let i = 0; i < n; i++) { const s = seedT * 3 + i * 11, ga = v3(O.GEN.x + (R1(s) - 0.5) * 6, 4.2 + (R1(s + 1) - 0.5) * 5, O.GEN.z + 2.4 + R1(s + 2) * 1.2);   // on the casing's camera side
      const gb = i === 0 && t < T.arcs[1] ? v3(O.GEN.x - 3.3 + 3.9 * (R1(s + 4) > 0.5 ? 1 : 0), 9.2, O.RZ0 + 1.5) : v3(O.GEN.x + (R1(s + 5) - 0.5) * 10, 0.6 + R1(s + 6) * 8, O.GEN.z + 2.2 + R1(s + 7) * 3.5);
      bolt(ga, gb, i === 0 ? 0.34 : 0.24, 0.05, i + 20); }
  }
  // the pipe's front: a short arc ahead of it
  if (t > T.pipe[0] && t < T.pipe[1] + 0.1) { const f = R.coreM.uniforms.uFront.value; bolt(R.along(f - 2.5), R.along(f + 0.6).add(v3(0, 0.3, 0.6)), 0.16, 0.04, 31); bolt(R.along(f - 4), R.along(f).add(v3(0.4, -0.5, 0.5)), 0.1, 0.03, 33); }
  // the socket box spits sparks as the charge arrives; then the outlet / charger outside
  if (t > T.pipe[1] - 0.05 && t < T.out[1]) for (let i = 0; i < 2; i++) { const s = seedT + i * 5; bolt(O.SOCK.clone().add(v3(0, 0, 1.2)), O.SOCK.clone().add(v3((R1(s) - 0.5) * 6, (R1(s + 1) - 0.3) * 5, 1.5 + R1(s + 2) * 3)), 0.12, 0.03, 40 + i); }
  // the cable: the charge's front from the charger to the phone
  const cu = arc(t, T.cable[0], T.cable[1]), cf = W.cableLen * (cu < 1 ? (easeInOut(cu) * 0.5 + cu * 0.5) : 1);
  W.cableM.uniforms.uFront.value = t < T.cable[0] - 0.4 ? -50 : t < T.cable[0] ? -40 + 40 * arc(t, T.cable[0] - 0.4, T.cable[0]) : cf; W.cableM.uniforms.uT.value = t; W.cableM.uniforms.uOn.value = t > T.out[0] ? 1 : 0;
  if (t > T.out[0] && t < T.port + 0.6) {
    const at = (s) => W.cableCurve.getPointAt(clamp(s / W.cableLen, 0, 1));
    const f = Math.max(0, W.cableM.uniforms.uFront.value);
    for (let i = 0; i < 3; i++) bolt(at(f - 14 - i * 9).add(v3((R1(seedT + i) - 0.5) * 6, 2 + R1(seedT + i + 1) * 6, (R1(seedT + i + 2) - 0.5) * 6)), at(f - i * 6 + 2).add(v3(0, 1, 0)), 0.9, 0.2, 50 + i);
    if (t < T.cable[0] + 0.3) for (let i = 0; i < 2; i++) bolt(W.chargerPort.clone(), W.chargerPort.clone().add(v3((R1(seedT + i * 3) - 0.5) * 14, -6 - R1(seedT + i) * 8, 4 + R1(seedT + i + 9) * 8)), 0.8, 0.2, 60 + i);
  }
  // the port: a burst into the phone, then a fading crackle
  if (t > T.port - 0.05 && t < T.port + 0.5) { const pp = W.phonePort; for (let i = 0; i < 4; i++) { const a = R1(seedT + i * 7) * 6.28; bolt(pp.clone(), pp.clone().add(v3(Math.cos(a) * 10, -3 + Math.sin(a) * 9, 4 + R1(seedT + i) * 6)), 0.7, 0.15, 70 + i); } }
  W.cableLight.position.copy(W.cableCurve.getPointAt(clamp(Math.max(0, W.cableM.uniforms.uFront.value) / W.cableLen, 0, 1))).add(v3(0, 8, 0));
  W.cableLight.intensity = t > T.cable[0] - 0.2 && t < T.port + 0.6 ? qn('cabl', 9000) : 0;
  W.portLight.intensity = qn('portl', 14000) * (t > T.port ? Math.exp(-(t - T.port) * 3) : 0) + qn('scrl', 2500) * smooth(T.screen - 0.1, T.screen + 0.2, t);
  // the phone's screen
  const sk = smooth(T.screen - 0.08, T.screen + 0.12, t);
  W.screen.draw(25, sk, 0.6 + 0.4 * Math.sin(t * 7));
  // dust motes in the room's lantern light, sparks off the generator
  W.motes.material.uniforms.uT.value = t;
  sparks(t);
}
// sparks: short ballistic streaks from the generator arcs and the socket (pure in t)
function sparks(t) {
  const pa = W.sparks.geometry.attributes.position, n = pa.count; let k = 0;
  const emit = (t0, t1, rate, at, spread, up) => { for (let e = Math.ceil(Math.max(t0, t - 0.8) * rate); e <= Math.floor(Math.min(t1, t) * rate) && k < n - 1; e++) { const te = e / rate, a = t - te; if (a < 0 || a > 0.8) continue;
    const s = e * 1.37, v = v3((R1(s) - 0.5) * spread, up * (0.5 + R1(s + 1)), (R1(s + 2) - 0.5) * spread + spread * 0.25);
    const p0 = at(s).clone(), p = p0.clone().addScaledVector(v, a).add(v3(0, -0.5 * 40 * a * a, 0)); if (p.y < 0.05) p.y = 0.05;
    const p1 = p0.clone().addScaledVector(v, Math.max(0, a - 0.025)).add(v3(0, -0.5 * 40 * Math.max(0, a - 0.025) ** 2, 0)); if (p1.y < 0.05) p1.y = 0.05;
    pa.setXYZ(k++, p.x, p.y, p.z); pa.setXYZ(k++, p1.x, p1.y, p1.z); } };
  emit(T.arcs[0], T.arcs[1] + 1.5, 26, (s) => v3(O.GEN.x + (R1(s + 5) - 0.5) * 7, 4 + R1(s + 6) * 4, O.GEN.z + 3), 9, 9);
  emit(T.pipe[1], T.out[1], 30, () => O.SOCK.clone().add(v3(0, 0, 1.3)), 10, 6);
  emit(T.dyn, T.genOn, 10, (s) => v3(O.DYN.x + (R1(s) - 0.5) * 4, O.DYN.y + 1.5, O.DYN.z + 2), 5, 5);
  for (; k < n; k++) pa.setXYZ(k, 0, -999, 0);
  pa.needsUpdate = true;
}

// ---- the VFX layer: impact frames, shockwaves, focus / speed lines ----
function vfx(t, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(t * 60);
  for (const e of IMPACT) if (fq === Math.round(e.t * 60)) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, e.t === T.crack ? W.whipTip || W.hamRest : W.phonePort, cam); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); K.setImpactTargetWorldPos(W.impact, p, cam); } };
  sw(T.crack + 1 / 60, 0.35, 0.03, W.hamRest.clone().add(v3(0, 1.9, 0))); sw(T.genOn, 0.4, 0.02, v3(O.GEN.x, 4.2, O.GEN.z)); sw(T.port + 1 / 60, 0.4, 0.03, W.phonePort);
  if (t > T.arcs[0] && t < T.arcs[1]) im.uHeatHaze.value = 0.25;
  const afx = { focus: 0, streak: 0, impact: 0 };
  if (t > T.crack && t < T.crack + 0.4) Object.assign(afx, { focus: 0.55 * (1 - (t - T.crack) / 0.4), color: 'rgba(255,255,255,0.45)', cx: 0.5, cy: 0.55, inner: 0.55 });
  if (t > T.whip[0] && t < T.whip[1]) Object.assign(afx, { streak: 0.6 * bump(t, T.whip[0], T.whip[1]), angle: 0.05, streakColor: 'rgba(190,230,255,0.4)' });
  if (t > T.port && t < T.port + 0.45) Object.assign(afx, { focus: 0.6 * (1 - (t - T.port) / 0.45), color: 'rgba(230,200,255,0.5)', cx: 0.5, cy: 0.55, inner: 0.55 });
  W.afx.set(t, afx);
}
// ---- colour vs monochrome: the generator lighting up; the phone taking the charge ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.genOn && t < T.genOn + 0.38) return cm.set({ mono: 1, contrast: 1.25, only: [W.room.gen, W.room.dyn], keepSat: 1.35 });
  if (t >= T.port && t < T.port + 0.4) return cm.set({ mono: 1, contrast: 1.25, only: [W.phone, W.cable], keepSat: 1.35 });
  return cm.set({ mono: 0 });
}

function renderAt(t) {
  const cam = ctx.camera;
  let sh = { name: t < 18.7 ? 'wall' : 'room', ...camAt(Q.get('t0') ? +Q.get('t0') : t) };
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const outer = sh.pos.y < -2 || sh.pos.z > 60 || sh.name === 'room';
  cam.near = outer ? 0.5 : 0.04; cam.far = outer ? 12000 : 2500;
  // the world at t
  const pl = smooth(T.plug[0], T.plug[1], t); W.charger.position.copy(W.chargerP(t)); void pl;
  poseHam(t); poseKid(t); whipAt(t);
  W.phone.position.copy(W.phoneAt(t)); W.phone.updateMatrixWorld(true); W.phonePort = W.phone.localToWorld(W.portLocal.clone());
  poseGuy(t);
  // the scurry: the camera follows the hamster (a low chase from behind-left), blended in and out of the keyed moves
  { const w = smooth(T.turn[0], T.run[0] + 0.3, t) * (1 - smooth(T.run[1] - 0.25, T.hop[1] + 0.35, t));
    if (w > 0 && !Q.get('dbgcam')) { const hp = W.ham.position.clone(); const cp = hp.clone().add(v3(qn('chx', -3.2), qn('chy', 3.4), qn('chz', 7.5))), lk = hp.clone().add(v3(1.2, 0.9, -1.5));
      sh = { ...sh, pos: sh.pos.clone().lerp(cp, w), look: sh.look.clone().lerp(lk, w), fov: lerp(sh.fov, 54, w) }; } }
  // the last shot: his view of the phone (after the port's impact frame), his head hidden
  const pov = t >= T.port + 1.5 / 60 && !Q.get('dbgcam');
  W.guy.head.visible = !pov;
  if (pov) { W.guy.root.updateMatrixWorld(true); const hp = W.guy.head.getWorldPosition(v3()), pc = W.phoneAt(t).add(v3(0, W.phoneSize.y * 0.04, 0)), u = smooth(T.port, T.screen + 0.4, t);
    sh = { ...sh, pos: hp.clone().add(v3(0, qn('povy', 13), qn('povz', -5))).lerp(pc, qn('povk', 0.0) + 0.1 * (1 - u)), look: pc, fov: qn('povf', 44) }; }
  if (Q.get('povlog')) console.warn('ep831 pov', pov, t, JSON.stringify(W.guy.head.getWorldPosition(v3())), JSON.stringify(W.phoneAt(t)), JSON.stringify(sh.pos), JSON.stringify(W.phoneSize));
  if (W.cableT !== Math.round(t * 60)) updateCable(t);
  applyEnv(ctx, outer ? OUTE : ROOM);
  cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  fx(t, cam);
  W.scene.updateMatrixWorld(true);
  vfx(t, cam);
  colourAt(t);
  if (Q.get('hide')) for (const k of Q.get('hide').split(',')) { const o = k === 'pipes' ? W.room.pipes : k === 'bolts' ? null : k === 'room' ? W.room.group : k === 'outer' ? W.outer.group : W[k]; if (k === 'bolts') W.bolts.forEach((B) => { B.mesh.visible = false; }); else if (o) (o.root || o).visible = false; }
  if (Q.get('nancheck')) { const bad = []; W.scene.traverse((o) => { if (o.matrixWorld.elements.some((x) => !Number.isFinite(x))) bad.push(o.name || o.type); if (o.isLight && !Number.isFinite(o.intensity)) bad.push('light ' + o.type); if (o.isMesh && o.geometry.attributes.position && Array.prototype.some.call(o.geometry.attributes.position.array, (x) => !Number.isFinite(x))) bad.push('geo ' + (o.name || o.type)); }); console.warn('nancheck ' + t + ' ' + bad.slice(0, 12).join(',') + ' cam ' + cam.position.toArray().join(',')); }
  const flash = (t >= T.crack && t < T.crack + 2 / 60 ? 0.12 : 0) + (t >= T.port && t < T.port + 2 / 60 ? 0.15 : 0);
  frame(ctx, t, sh, { steady: t < 2.0, shake: (t > T.genOn && t < T.genOn + 0.3 ? 0.35 : 0) + (t > T.port && t < T.port + 0.25 ? 0.4 : 0), flash, flashColor: '#f4f0ff', shadowSpan: outer ? 420 : 34 });
  return sh.name;
}

// the cable: from the charger's foot down to the floor, across it, up to the phone's port (rebuilt each frame from the phone's pose)
function updateCable(t) {
  W.cableT = Math.round(t * 60);
  const a = W.chargerPort.clone(), b = W.phonePort.clone();
  const pts = [a, a.clone().add(v3(0, -5, 3)), v3(a.x - 6, FL + 1.2, 22), v3(-70, FL + 1.2, 70), v3(-105, FL + 1.2, 140), v3(-128, FL + 1.2, 192), v3(b.x + 6, FL + 1.2, b.z + 4),
    v3(b.x + 3, b.y - 30, b.z + 2), b.clone().add(v3(0, -6, 0)), b];
  W.cableCurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.4);
  W.cableLen = W.cableCurve.getLength();
  const g = new THREE.TubeGeometry(W.cableCurve, 260, 0.7, 10, false), pa = g.attributes.position, aS = new Float32Array(pa.count);
  for (let i = 0; i <= 260; i++) for (let j = 0; j <= 10; j++) aS[i * 11 + j] = (i / 260) * W.cableLen;
  g.setAttribute('aS', new THREE.BufferAttribute(aS, 1));
  W.cable.geometry.dispose(); W.cable.geometry = g;
}

export async function setup() {
  ctx = await initStage('ep831', { look: 'pro', avatars: [KID, GUY] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 12000; camera.near = 0.04; camera.updateProjectionMatrix();
  ctx.capFade = false;
  await loadAlti(['neutral', 'happy', 'smug', 'sleepy', 'grin', 'surprised', 'skeptic', 'angry', 'focused', 'shocked']);
  await O.loadSet831();
  W.room = O.room(scene); W.outer = O.outer(scene);
  // the cast
  U.skinGlow = 0.12;
  const mk = (av, q, skin) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; c.q0 = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); return c; };
  W.kid = mk(KID, QS, '#f0c29a');
  W.guy = mk(GUY, QS * O.G, '#c98d62'); W.guy.q0 = QS * O.G;
  W.guy.root.traverse((o) => { if (o.isMesh && /Foot/i.test(o.material?.name || '')) { o.material = o.material.clone(); o.material.color = new THREE.Color('#e0383a'); } });   // the reference's red sneakers
  for (const ch of [W.kid, W.guy]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.kR = W.kid.sx[0] < 0 ? 0 : 1;   // his right hand (on -x in his own frame)
  W.gR = W.guy.sx[0] < 0 ? 0 : 1;
  // the whip: a braided brown lash and a dark handle
  const lashM = new THREE.MeshStandardMaterial({ color: '#5a3520', roughness: 0.6 });
  W.whip = new THREE.Mesh(new THREE.BufferGeometry(), lashM); W.whip.castShadow = true; W.whip.frustumCulled = false; scene.add(W.whip);
  W.handle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 1.6, 10), new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 0.5 })); W.handle.castShadow = true; scene.add(W.handle);
  // the hamster: on the rug; its path to the wheel; inside the wheel
  W.ham = O.hamster(); scene.add(W.ham);
  { const fit = O.fit(W.ham.model, qn('hlen', 2.9)); W.hamSize = fit.size; }
  console.warn('ep831 hamster clips', JSON.stringify(W.ham.clipNames), W.ham.dur, JSON.stringify(W.hamSize));
  W.hamRest = v3(1.5, 0.12, -6.3);
  W.wheelIn = v3(O.WHEEL.x, O.WHEEL.y - O.WHEEL.r + 0.12, O.WHEEL.z + 0.2);
  W.hamPath = new THREE.CatmullRomCurve3([W.hamRest.clone(), v3(4.5, 0, -4.2), v3(8.5, 0, -4.6), v3(11.5, 0, -6.4), v3(O.WHEEL.x - 0.6, 0, O.WHEEL.z + O.WHEEL.d / 2 + 2.8)]);
  W.hamHead = W.hamRest.clone().add(v3(0, 1, 0));
  // the charger (it slides into the lower socket), the phone with its screen, the cable
  W.charger = W.outer.charger;
  const sockP = O.OUTLET.clone().add(v3(0, -3, 0.95));
  W.chargerP = (t) => sockP.clone().add(v3(0, 0, 3.2 * (1 - easeOut(arc(t, T.plug[0], T.plug[1])))));
  W.chargerPort = sockP.clone().add(v3(0, -3.1, 2.6));
  W.screen = O.screenCanvas();
  W.phone = new THREE.Group(); scene.add(W.phone);
  const ph = O.phone(W.screen.tex); W.phone.add(ph);
  { // stand it up: length along +y, screen toward -z (the camera); 15 studs long in the outer scale
    ph.updateMatrixWorld(true);   // the Sketchfab root already stands it up (length along y)
    let scr = null; ph.traverse((o) => { if (o.userData.screen) scr = o; });
    const bb = new THREE.Box3().setFromObject(ph), sz = bb.getSize(v3()), k = qn('phl', 32) / Math.max(sz.x, sz.y, sz.z); ph.scale.multiplyScalar(k); ph.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(ph), c2 = b2.getCenter(v3()); ph.position.sub(c2);
    if (scr) { ph.updateMatrixWorld(true); const sc = new THREE.Box3().setFromObject(scr).getCenter(v3()); void sc; ph.rotation.y = qn('phry', Math.PI); }   // the screen toward the guy (+z): the last shot is his view
    ph.updateMatrixWorld(true); const b3 = new THREE.Box3().setFromObject(ph); W.portLocal = v3(0, b3.min.y - 0.2, 0); W.phoneSize = b3.getSize(v3());
  }
  W.phoneAt = (t) => v3(-150 + 0.6 * Math.sin(t * 0.7), FL + qn('phy', 62) + 0.8 * Math.sin(t * 0.9 + 1), qn('phz', 184) - 0.5 * Math.sin(t * 0.6));
  W.phonePort = W.phoneAt(0).add(W.portLocal);
  W.cableM = new THREE.ShaderMaterial({ uniforms: { uFront: { value: -50 }, uT: { value: 0 }, uOn: { value: 0 } }, toneMapped: false,
    vertexShader: 'attribute float aS; varying float vS; varying vec3 vN; varying vec3 vV; varying vec3 vW; void main(){ vS = aS; vN = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position,1.0); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: `uniform float uFront; uniform float uT; uniform float uOn; varying float vS; varying vec3 vN; varying vec3 vV;
      void main(){ float ndl = max(0.0, dot(vN, normalize(vec3(-0.3, 0.8, 0.5)))) * 0.6 + 0.45; vec3 white = vec3(0.86, 0.87, 0.9) * ndl;
        float lit = (1.0 - smoothstep(uFront - 10.0, uFront + 3.0, vS)) * uOn; float fl = 0.7 + 0.3 * sin(vS * 0.4 - uT * 50.0) * sin(vS * 0.13 + uT * 19.0);
        float hd = (vS - uFront) * 0.12; float head = exp(-hd * hd) * uOn;
        vec3 hot = mix(vec3(0.5, 0.85, 1.8), vec3(2.4, 2.8, 3.4), fl) + vec3(2.5) * head;
        gl_FragColor = vec4(mix(white, hot, lit), 1.0); }` });
  W.cable = new THREE.Mesh(new THREE.BufferGeometry(), W.cableM); W.cable.frustumCulled = false; W.cable.castShadow = true; scene.add(W.cable);
  // lights: the lanterns (warm), the generator (blue), the pipe's front, the socket, the cable's front, the port
  W.room.lamps.forEach((l) => { const p = new THREE.PointLight('#ffb866', qn('laml', 26), 22, 1.6); p.position.copy(l.position).add(v3(0, 1.0, 1.4)); scene.add(p); });
  W.genLight = new THREE.PointLight('#5cc4ff', 0, 30, 1.6); W.genLight.position.set(O.GEN.x, 6, O.GEN.z + 5); scene.add(W.genLight);
  W.dynLight = new THREE.PointLight('#5cc4ff', 0, 14, 1.6); W.dynLight.position.set(O.DYN.x, O.DYN.y + 2, O.DYN.z + 3); scene.add(W.dynLight);
  W.pipeLight = new THREE.PointLight('#8fd8ff', 0, 14, 1.6); scene.add(W.pipeLight);
  W.sockLight = new THREE.PointLight('#8fd8ff', 0, 18, 1.6); W.sockLight.position.copy(O.SOCK).add(v3(0, 0, 3)); scene.add(W.sockLight);
  W.cableLight = new THREE.PointLight('#8fd8ff', 0, 160, 1.6); scene.add(W.cableLight);
  W.portLight = new THREE.PointLight('#e2a8ff', 0, 140, 1.6); W.portLight.position.copy(W.phoneAt(0)).add(v3(0, 0, -20)); scene.add(W.portLight);
  { const rim = new THREE.DirectionalLight('#bfe0ff', qn('rim', 0.7)); rim.position.set(30, 40, -30); scene.add(rim, rim.target);
    const rim2 = new THREE.DirectionalLight('#ffd6b0', 0.35); rim2.position.set(-40, 20, 10); scene.add(rim2, rim2.target); }
  // lightning pool (vfxkit stepped lightning, additive cores)
  const boltM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 2.3, 4.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false });
  W.bolts = []; for (let i = 0; i < 18; i++) { const B = K.createLightningStrip(22, boltM); B.mesh.frustumCulled = false; B.mesh.userData.noAO = true; scene.add(B.mesh); W.bolts.push(B); }
  // sparks (line streaks) and dust motes
  { const n = 400, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    W.sparks = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: new THREE.Color(3, 3.2, 3.6), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); W.sparks.frustumCulled = false; W.sparks.userData.noAO = true; scene.add(W.sparks); }
  { const n = 700, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = O.RX0 + R1(i) * (O.RX1 - O.RX0); pos[i * 3 + 1] = 0.5 + R1(i + 7) * 14; pos[i * 3 + 2] = O.RZ0 + R1(i + 13) * 22; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.3 + s) * 0.5; p.y += sin(uT * 0.5 + s * 1.3) * 0.4; p.z += cos(uT * 0.35 + s) * 0.4; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(40.0 / -mv.z, 1.0, 3.5); vA = 0.55 + 0.45 * sin(uT * 1.7 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.9, 0.75) * 1.2, a * 0.3 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); }
  // post: the vfxkit impact pass, the colour pass (last), the 2D action lines
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro) ctx.pro.shutter = 0;
  W.cm = installColorMono(ctx);
  W.cm.keep(W.room.gen); W.cm.keep(W.room.dyn); W.cm.keep(W.phone); W.cm.keep(W.cable);
  W.afx = installActionFX(ctx);
  window.__ep831 = { W, THREE, ctx, T, O };
  updateCable(0);
  return expose(ctx, renderAt, 22.5, T);
}
