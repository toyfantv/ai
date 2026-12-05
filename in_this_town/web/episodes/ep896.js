// Remake of Marcos3DFilms' "Without Your Buddy, There Would Be No Water Tap" (YouTube Short yrL5xXQsqFM), on the reference's own English
// audio (66.05 s, 9:16), shot for shot: you drink from the creek while your buddy pees in it upstream; you kneel above him, he strolls past
// and pees higher; a bucket from the spring leaks empty; a channel of split logs (he lies in it like a bathtub); hollow logs plugged into
// a pipe (he pulls it apart and pees in your water line); iron rings on every joint, a barrel under the spring, lid on with only the air
// hole, a brass tap below ("not a damn soul gets in there now"); he flips out, dams the creek to wash you away; you kick out the prop, the
// flood drags him down the gorge until he eats gravel; you drink in peace, a little fruity; he's on a stump at the barrel's air hole:
// "Congratulations, you invented the water tap. And your buddy just invented apple juice."
// Set: engine/creek896.js. Warm golden-morning light (the user's warm-light rule: an amber ~3300 K sun, a cool dim sky fill, cream
// highlights), vivid and clear: no Ponlai, no fog, no haze. Anti-ghosting: render --samples 1; everything pure in t; hard cuts.
//   ?dbgcam=x,y,z,lx,ly,lz,fov
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { splashes } from '../engine/castle781.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { puffs } from '../engine/beach873.js';
import { loadSet896, world, pf, mats, logMesh, splitLog, trestle, ringMesh, barrel, tap, bucket, mug, auger, stream, dam,
  ground, xc, CW, waterY, SPR, TAP, LINE, lineY, JOINTS, BARREL, DAM, POOL, R1 } from '../engine/creek896.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const QS = qn('qs', 0.95);
const AV = { you: 'farm_ep31_teen', bud: 'farm_ep32_rowan' };
// warm golden morning (the ep850 recipe outdoors): amber key from +z (behind the camera, a little left), cool dim sky fill, exposure < 1
const ENV = { ...DAY, ...P({ top: '#2f6cc0', horizon: '#6f9ec6', haze: '#7ca2c2', sunColor: '#ffcf96', hemiSky: '#bccbe6', hemiGround: '#6a5a40' }),
  sunDir: v3(-0.42, 0.55, 0.72), sunI: qn('sun', 3.0), sunDisc: 0, hemiI: qn('hem', 0.8), amb: 0.06, envI: 0.42, exposure: qn('ex', 1.3), bloom: 0, vig: 0,
  saturation: qn('sat', 1.22), contrast: qn('con', 1.1), clarity: qn('cla', 0.35), bounce: 0.3, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep873) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3) { c.setFace(name, { blink: blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, sd, T, pole0 = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[sd], a = c.J.ua * c.q, b = c.J.fa * c.q, S0 = arm.getWorldPosition(v3());
  const to = T.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole0.clone().addScaledVector(dir, -pole0.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[sd].rotation.x = lerp(c.elbow[sd].rotation.x, -phi, k);
}
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * c.q, thigh: c.J.thigh * c.q, shin: c.J.shin * c.q, foot: c.hipY * c.q - (c.J.thigh + c.J.shin) * c.q }; }
function legs(c, ph, amp, crouch = 0) {
  const m = c.m, s = Math.sin(ph), a0 = -1.15 * crouch, k0 = 2.0 * crouch;
  c.legs[0].rotation.x = a0 + s * amp; c.legs[1].rotation.x = a0 - s * amp;
  c.knee[0].rotation.x = k0 + Math.max(0, -Math.cos(ph)) * amp * 1.1; c.knee[1].rotation.x = k0 + Math.max(0, Math.cos(ph)) * amp * 1.1;
  c.hips.position.y = (m.foot + m.thigh * Math.cos(Math.abs(a0)) + m.shin * Math.cos(k0 - Math.abs(a0)) + Math.abs(Math.cos(ph)) * amp * 0.12) / c.q;
}
// kneeling (knees on the ground, shins flat behind): thighs at angle th (0 = upright, + = hips back for all fours)
function kneel(c, th = 0) { const m = c.m; for (const i of [0, 1]) { c.legs[i].rotation.x = th; c.knee[i].rotation.x = Math.PI / 2 - th; } c.hips.position.y = (m.thigh * Math.cos(th) + 0.32 * c.q) / c.q; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));
const G = (x, z) => ground(x, z);
const at = (x, z, dy = 0) => v3(x, G(x, z) + dy, z);

// ---- the timeline (the reference's cuts and word times) ----
const T = {
  drink: 0, pee1: 0.9, protest: 2.03, kneel: 3.57, stroll: 5.4, walk: [5.55, 7.55], pee2: 7.85, spring: 9.4, fill: [9.6, 11.9],
  leak: 12.27, empty: 14.3, lay: 16.3, logs: [16.55, 17.15, 17.75], flow: 18.63, wfront: [18.75, 19.5], sip: 19.75, open: 20.83,
  tub: 22.73, drill: 24.9, plug: 26.73, plugged: 27.5, pull: 28.43, apart: 29.62, pee3: 30.47, yellow: 31.63, rage: 32.33,
  hammer: 33.0, rings: [33.9, 34.62], barrel: 35.43, set: 36.25, lid: 37.6, top: 38.13, tap: 39.97, screw: [40.55, 41.45],
  proud: 41.9, flip: 44.17, out: 45.25, dam: 46.1, tapall: 48.35, kick: 49.13, kickHit: 49.85, flood: 52.2, burst: 52.3, gorge: 53.47,
  gravel: 54.75, fillMug: 56.13, open2: 56.35, drinkM: 57.2, fruity: 58.43, congrats: 60.17, juice: 63.0, end: 64.37, dur: 66.05,
};
const IMPACT = [{ f: Math.round(T.kickHit * 60), mode: 1, n: 2 }];
// places
const xR = (z, o = 1.4) => xc(z) + CW + o;    // the right bank, o studs out from the water's edge
const xL = (z, o = 1.4) => xc(z) - CW - o;
const P_DRINK = at(xR(8), 8);                  // where you drink (the first shots)
const P_B1 = at(xL(-16, 1.0), -16);            // where he pees first
const P_UP = at(xR(-23), -23);                 // you, kneeling above him
const P_B2 = at(xR(-13, 1.0), -13);            // him, below you (the kneel shot)
const P_B3 = at(xR(-29.5, 0.6), -29.5);        // the stroll's end: higher up, by the pool
const STAND = (z, dx = -2.6) => at(SPR.x + dx, z);   // beside the water line (its -x side)
const LOGL = (LINE.z1 - LINE.z0) / LINE.n;
const logZ = (i) => LINE.z0 + LOGL * (i + 0.5);
const flood = (t) => (t < T.burst ? null : { z: DAM.z + (t - T.burst) * 26 + 10 * (t - T.burst) ** 2, h: 2.6, len: 26 });

// ---- you ----
function poseYou(t, tq) {
  const c = W.you; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, ar = [null, null], pole = [v3(0, -1, 0.4), v3(0, -1, 0.4)], walk = 0, ph = 0, crouch = 0;
  W.carry = null; W.holdMug = null; W.holdAuger = null; W.holdHammer = null; W.holdTap = null;
  const allFours = (p, yaw, dip = 0) => { c.root.position.copy(p); c.root.rotation.y = yaw; kneel(c, 0.15); c.torso.rotation.x = 1.25 + dip;
    const fw = v3(Math.sin(yaw), 0, Math.cos(yaw)), lt = v3(Math.cos(yaw), 0, -Math.sin(yaw));
    for (const s of [0, 1]) { const hp = p.clone().addScaledVector(fw, 2.6).addScaledVector(lt, (s ? -1 : 1) * c.sx[s] * 0.9); hp.y = Math.max(G(hp.x, hp.z), waterY(hp.z) - 0.1) + 0.15; ar[s] = hp; } };
  if (tq < T.protest) {                                     // drinking at the creek (all fours, facing the water, -x)
    allFours(P_DRINK, -Math.PI / 2, 0.08 * Math.sin(t * 5)); fc = t < T.pee1 + 0.6 ? 'happy' : 'neutral'; look = v3(xc(8), waterY(8), 8);
  } else if (tq < T.kneel) {                                // kneeling up, arms up: "hey!"
    c.root.position.copy(P_DRINK); c.root.rotation.y = yawTo(P_DRINK, P_B1); kneel(c, 0);
    for (const s of [0, 1]) ar[s] = side(c, s, 1.3, 5.8 + 0.35 * Math.sin(t * 9 + s * 2), 0.9); fc = 'angry'; look = P_B1.clone().add(v3(0, 4, 0));
  } else if (tq < T.stroll) {                               // kneeling above him, drinking again
    allFours(P_UP, -Math.PI / 2 + 0.2); fc = t < T.kneel + 0.5 ? 'smug' : 'happy'; look = v3(xc(-23), waterY(-23), -23);
  } else if (tq < T.spring) {                               // drinking; then the yellow reaches you: up on your knees
    const up = t > 8.85; if (!up) { allFours(P_UP, -Math.PI / 2 + 0.2, 0.06 * Math.sin(t * 5)); look = v3(xc(-23), waterY(-23), -23); fc = 'happy'; }
    else { c.root.position.copy(P_UP); c.root.rotation.y = yawTo(P_UP, P_B3); kneel(c, 0); for (const s of [0, 1]) ar[s] = side(c, s, 1.0, 4.6 + 0.3 * Math.sin(t * 8 + s), 1.2); fc = 'shocked'; look = P_B3.clone().add(v3(0, 4, 0)); }
  } else if (tq < T.leak) {                                 // the bucket under the spring
    const p = at(SPR.x + 0.3, -26.3); c.root.position.copy(p); c.root.rotation.y = Math.PI; c.torso.rotation.x = 0.12;
    W.carry = { pos: v3(SPR.x, p.y + 1.7, -28.9), level: easeInOut(arc(t, T.fill[0], T.fill[1])) * 0.95, two: true };
    fc = t < T.fill[0] + 0.6 ? 'focused' : 'happy'; look = v3(SPR.x, p.y + 4, -29);
  } else if (tq < T.empty) {                                // walking down with it, four leaks spraying
    const u = arc(t, T.leak, T.empty), z = lerp(-25.5, -16.5, u), p = at(SPR.x - 4.2, z); c.root.position.copy(p); c.root.rotation.y = 0.05; walk = 0.55; ph = t * 9;
    W.carry = { hand: 1, level: lerp(0.95, 0.15, u), leaks: true }; ar[0] = side(c, 0, 0.9, 2.5, 0.2 + 0.3 * Math.sin(ph)); fc = u < 0.55 ? 'happy' : 'surprised'; look = v3(SPR.x - 4.2, p.y + 2.4, z + 1.6);
  } else if (tq < T.lay) {                                  // "...is empty": the bucket at your chest, fuming
    const p = at(SPR.x - 4.2, -15.2); c.root.position.copy(p); c.root.rotation.y = 0.15;
    W.carry = { two: true, front: true, level: 0, drip: true }; fc = t < 15.3 ? 'surprised' : 'angry'; look = W.cam.position.clone();
  } else if (tq < T.flow) {                                 // laying the channel (back to the camera)
    const p = at(SPR.x - 2.8, 9.2); c.root.position.copy(p); c.root.rotation.y = Math.PI + 0.15;
    const i = T.logs.findLastIndex((x) => t >= x - 0.2), wave = i >= 0 ? Math.sin(Math.PI * clamp((t - T.logs[Math.max(0, i)] + 0.2) / 0.55)) : 0;
    ar[0] = side(c, 0, 1.1, 3.0 + 2.2 * wave, 1.2 + 0.5 * wave); ar[1] = side(c, 1, 1.0, 2.7, 0.4); fc = 'focused'; look = v3(SPR.x, 4, -10);
  } else if (tq < T.open) {                                 // the water runs down to you: you bend to the end and drink
    const p = at(TAP.x, TAP.z + 2.0); c.root.position.copy(p); c.root.rotation.y = Math.PI;
    const b = smooth(T.sip - 0.4, T.sip, t); c.torso.rotation.x = 0.75 * b; crouch = 0.25 * b;
    const end = v3(TAP.x, LINE.y1 - 1.3, TAP.z + 0.9); for (const s of [0, 1]) ar[s] = b > 0.5 ? end.clone().add(v3((s ? -1 : 1) * c.sx[s] * 0.25, 0, 0)) : side(c, s, 0.9, 2.6, 0.3);
    fc = t < T.sip ? 'happy' : 'happy'; look = b > 0.5 ? end : v3(TAP.x, LINE.y1, -10);
  } else if (tq < T.tub) {                                  // beside the open channel: "it's open on top"
    const p = STAND(logZ(2) + 2.5); c.root.position.copy(p); c.root.rotation.y = yawTo(p, W.cam.position) - 0.2;
    ar[1] = v3(SPR.x - 0.4, lineY(logZ(2) + 2.5) + 1.6 + 0.15 * Math.sin(t * 6), logZ(2) + 2.5); pole[1] = v3(0, -1, -0.5); fc = t < 21.6 ? 'neutral' : 'skeptic'; look = t < 21.6 ? v3(SPR.x, lineY(logZ(2)), logZ(2) + 1) : W.cam.position.clone();
  } else if (tq < T.drill) { c.root.visible = false; return;
  } else if (tq < T.plug) {                                 // drilling the log hollow (the auger in both hands, turning)
    const z = LINE.z1 + 3.6, p = at(TAP.x - 0.4, z); c.root.position.copy(p); c.root.rotation.y = Math.PI + 1.1; c.torso.rotation.x = 0.12;
    const ang = (t - T.drill) * 7, hc = v3(TAP.x, LINE.y1 + 0.1, LINE.z1 + 1.7); W.holdAuger = { c: hc, ang };
    for (const s of [0, 1]) { const o = (s ? -1 : 1) * c.sx[s]; ar[s] = hc.clone().add(v3(Math.cos(ang + (o > 0 ? 0 : Math.PI)) * 0.75, Math.sin(ang + (o > 0 ? 0 : Math.PI)) * 0.75, 0)); }
    fc = 'focused'; look = v3(TAP.x, LINE.y1, LINE.z1);
  } else if (tq < T.pull) {                                 // plugging them together: pushing the lowest log up into the joint
    const pz = W.plugZ(t), z = LINE.z1 + 2.2 + pz, p = at(TAP.x - 0.4, z); c.root.position.copy(p); c.root.rotation.y = Math.PI + 1.1; c.torso.rotation.x = 0.45; crouch = 0.2;
    for (const s of [0, 1]) ar[s] = v3(TAP.x + (s ? -1 : 1) * c.sx[s] * 0.75, lineY(LINE.z1) + 0.4, LINE.z1 + 0.15 + pz); fc = 'focused'; look = v3(TAP.x, LINE.y1, JOINTS[1]);
    if (t > T.plugged + 0.2) { c.torso.rotation.x = 0.1; crouch = 0; fc = 'happy'; for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.6, 0.3); look = W.cam.position.clone(); }
  } else if (tq < T.yellow) { c.root.visible = false; return;
  } else if (tq < T.rage) {                                 // the cup under the pipe's end: yellow pours in
    const p = at(TAP.x - 0.3, TAP.z + 2.2); c.root.position.copy(p); c.root.rotation.y = Math.PI + 1.1; c.torso.rotation.x = 0.2;
    W.holdMug = { pos: v3(TAP.x, LINE.y1 - 1.7, TAP.z + 0.9), hand: 1 }; ar[0] = side(c, 0, 0.9, 2.6, 0.3); fc = 'shocked'; look = W.holdMug.pos.clone();
  } else if (tq < T.hammer) {                               // rage: a close-up, fist shaking
    const p = at(TAP.x, TAP.z + 2.2); c.root.position.copy(p); c.root.rotation.y = yawTo(p, W.cam.position);
    ar[1] = side(c, 1, 0.9, 4.6 + 0.25 * Math.sin(t * 22), 1.6); fc = 'angry'; look = W.cam.position.clone();
  } else if (tq < T.barrel) {                               // hammering the iron rings on (the lower joint)
    const z = JOINTS[1] + 1.8, p = STAND(z, -2.4); c.root.position.copy(p); c.root.rotation.y = Math.PI / 2 - 0.35; c.torso.rotation.x = 0.35; crouch = 0.12;
    const sw = (t * 3.2) % 1, up = sw < 0.6 ? easeOut(sw / 0.6) : 1 - easeInOut((sw - 0.6) / 0.4), ring = v3(SPR.x, lineY(JOINTS[1]) + LINE.r + 0.1, JOINTS[1]);
    W.holdHammer = { hand: 1, head: ring.clone().add(v3(-0.4 - up * 1.2, up * 2.2, 0.3)), ring };
    ar[1] = W.holdHammer.head.clone().add(v3(-0.9, -0.2, 0.5)); ar[0] = v3(SPR.x - 0.7, lineY(z - 1.2) + 0.9, z - 1.4); fc = 'focused'; look = ring;
  } else if (tq < T.top) {                                  // the barrel under the spring; the lid on
    const p = at(BARREL.x - 2.9, BARREL.z + 0.9); c.root.position.copy(p); c.root.rotation.y = yawTo(p, v3(BARREL.x, 0, BARREL.z));
    if (t < T.set) { const u = arc(t, T.barrel, T.set); W.barrelHeld = v3(BARREL.x, BARREL.y + 1.2 * (1 - easeInOut(u)), BARREL.z); for (const s of [0, 1]) ar[s] = W.barrelHeld.clone().add(v3((s ? 1 : -1) * c.sx[s] * 1.0 - 0.7, 1.9, 0.6)); c.torso.rotation.x = 0.4; fc = 'focused'; }
    else if (t < T.lid + 0.2) { const lt = W.lidPos(t); ar[1] = lt.clone().add(v3(-0.4, 0.3, 0.6)); ar[0] = lt.clone().add(v3(0.6, 0.3, 0.6)); c.torso.rotation.x = 0.25; fc = 'focused'; }
    else { ar[1] = v3(BARREL.x - 0.3, BARREL.y + BARREL.h + 0.3, BARREL.z + 0.6); fc = 'smug'; }
    look = v3(BARREL.x, BARREL.y + BARREL.h, BARREL.z);
  } else if (tq < T.tap) {                                  // the lid close-up: your hand pats it down
    const p = at(BARREL.x - 2.9, BARREL.z + 0.9); c.root.position.copy(p); c.root.rotation.y = yawTo(p, v3(BARREL.x, 0, BARREL.z)); c.torso.rotation.x = 0.2;
    ar[1] = v3(BARREL.x - 0.5, BARREL.y + BARREL.h + 0.3 + 0.35 * Math.abs(Math.sin(t * 7)) * (t < 38.9 ? 1 : 0), BARREL.z + 0.3); fc = 'focused'; look = ar[1].clone();
  } else if (tq < T.proud) {                                // screwing the brass tap on, down below
    const p = at(TAP.x - 0.3, TAP.z + 2.3); c.root.position.copy(p); c.root.rotation.y = Math.PI + 1.1; c.torso.rotation.x = 0.3; crouch = 0.15;
    W.holdTap = { ang: t < T.screw[0] ? 0 : (t - T.screw[0]) * 7 * (t < T.screw[1] ? 1 : 0) + (t >= T.screw[1] ? (T.screw[1] - T.screw[0]) * 7 : 0), on: t >= T.screw[0] - 0.05 };
    const tp = v3(TAP.x, LINE.y1, TAP.z + 1.2); ar[1] = tp.clone().add(v3(0.45 * Math.cos(t * 7), 0.45 + 0.2 * Math.sin(t * 7), 0.4)); ar[0] = tp.clone().add(v3(-0.6, -0.4, 0.3)); fc = 'focused'; look = tp;
    if (t > T.screw[1] + 0.1) { c.torso.rotation.x = 0.1; crouch = 0; fc = 'happy'; ar[1] = side(c, 1, 0.9, 2.6, 0.3); ar[0] = side(c, 0, 0.9, 2.6, 0.3); look = W.cam.position.clone(); }
  } else if (tq < T.flip) {                                 // proud: hands on hips
    const p = at(SPR.x - 4.5, TAP.z - 2); c.root.position.copy(p); c.root.rotation.y = yawTo(p, W.cam.position);
    ar[0] = side(c, 0, 1.05, 2.05, 0.05); ar[1] = side(c, 1, 1.05, 2.05, 0.05); pole = [v3(0, 0, -1), v3(0, 0, -1)]; fc = 'smug'; look = W.cam.position.clone();
  } else if (tq < T.kick) { c.root.visible = false; return;
  } else if (tq < T.flood) {                                // the kick: run in, kick the prop out, step back
    const pb = W.dam.propBase, from = pb.clone().add(v3(9, 0, 3)), to = pb.clone().add(v3(1.6, 0, 0.6)), u = arc(t, T.kick + 0.05, T.kickHit - 0.15), p = lp3(from, to, easeOut(u)); p.y = G(p.x, p.z);
    if (t > T.kickHit + 0.5) { const b = arc(t, T.kickHit + 0.5, T.kickHit + 1.2); p.copy(lp3(to, to.clone().add(v3(3, 0, 2)), easeInOut(b))); p.y = G(p.x, p.z); }
    c.root.position.copy(p); c.root.rotation.y = yawTo(p, pb) ;
    if (u < 1) { walk = 1.0; ph = t * 15; c.torso.rotation.x = 0.25; for (const s of [0, 1]) ar[s] = side(c, s, 1.1, 2.4 + 0.6 * Math.sin(ph + s * Math.PI), 0.6 * Math.sin(ph + s * Math.PI)); fc = 'focused'; }
    else { const k = Math.sin(Math.PI * clamp((t - T.kickHit + 0.15) / 0.5)); c.legs[1].rotation.x = -1.5 * k; c.knee[1].rotation.x = 0.4 * (1 - k); c.legs[0].rotation.x = 0.15 * k; c.torso.rotation.x = -0.35 * k;
      for (const s of [0, 1]) ar[s] = side(c, s, 1.6, 3.6, -0.4); fc = t < T.kickHit + 0.6 ? 'angry' : 'smug'; }
    look = t < T.kickHit + 0.6 ? pb.clone().add(v3(0, 1, 0)) : W.bud.root.position.clone().add(v3(0, 4, 0));
  } else if (tq < T.fillMug) { c.root.visible = false; return;
  } else if (tq < T.fruity) {                               // fill the mug at the tap; drink
    const p = at(TAP.x - 0.3, TAP.z + 2.3); c.root.position.copy(p); c.root.rotation.y = Math.PI + 1.1;
    if (t < T.drinkM) { W.holdMug = { pos: v3(TAP.x, LINE.y1 - 1.9, TAP.z + 1.45), hand: 1 }; ar[0] = v3(TAP.x + 0.1, LINE.y1 + 0.9, TAP.z + 1.5); c.torso.rotation.x = 0.3; fc = 'happy'; look = W.holdMug.pos; }
    else { const u = smooth(T.drinkM, T.drinkM + 0.35, t); c.root.rotation.y = yawTo(p, W.cam.position); W.holdMug = { hand: 1, drink: u }; ar[0] = side(c, 0, 0.9, 2.6, 0.3); fc = 'happy'; c.neck.rotation.x = -0.35 * u; }
  } else if (tq < T.congrats) {                             // drinking (close); the taste: puzzled
    const p = at(TAP.x, TAP.z + 2.3); c.root.position.copy(p); c.root.rotation.y = yawTo(p, W.cam.position) + 0.2;
    const d = t < 59.0 ? 1 : 1 - smooth(59.0, 59.35, t); W.holdMug = { hand: 1, drink: d }; ar[0] = side(c, 0, 0.9, 2.6, 0.3);
    fc = t < 59.2 ? 'happy' : 'skeptic'; if (d > 0.5) c.neck.rotation.x = -0.35; else look = W.cam.position.clone().add(v3(0, 1.5, 0));
  } else if (tq < T.juice) {                                // "Congratulations": mug raised, the water line behind
    const p = at(TAP.x - 1.2, TAP.z + 4.5); c.root.position.copy(p); c.root.rotation.y = yawTo(p, W.cam.position);
    W.holdMug = { hand: 1, raise: smooth(60.3, 60.7, t) }; ar[0] = side(c, 0, 1.05, 2.05, 0.05); pole[0] = v3(0, 0, -1); fc = 'smug'; look = W.cam.position.clone();
  } else {                                                  // the end: you in the distance at the tap, sipping
    const p = at(TAP.x - 1.2, TAP.z + 4.5); c.root.position.copy(p); c.root.rotation.y = Math.PI * 0.85; W.holdMug = { hand: 1, drink: 0.5 + 0.5 * Math.sin(t * 2) }; ar[0] = side(c, 0, 0.9, 2.6, 0.3); fc = 'happy';
  }
  if (walk || crouch) legs(c, ph, walk, crouch);
  // what's in hand: the bucket, the mug, the hammer
  c.root.updateMatrixWorld(true);
  if (W.carry && W.carry.hand != null) { const sh = c.arms[W.carry.hand].getWorldPosition(v3()); ar[W.carry.hand] = sh.clone().add(v3(0, -2.2, 0.15)).add(v3(Math.sin(c.root.rotation.y), 0, Math.cos(c.root.rotation.y)).multiplyScalar(0.35)); }
  if (W.carry && W.carry.two) { const bp = W.carry.front ? c.root.localToWorld(v3(0, 1.55, 1.65)) : W.carry.pos; W.carry.at = bp; for (const s of [0, 1]) ar[s] = bp.clone().add(v3(0, 1.0, 0)).add(c.root.localToWorld(v3(c.sx[s] * 0.95, 0, 0)).sub(c.root.position)); }
  if (W.holdMug && W.holdMug.drink != null) { const u = W.holdMug.drink, mouth = c.root.localToWorld(v3(0.2 * c.sx[1], 4.25, 0.9)), low = c.root.localToWorld(v3(0.9 * c.sx[1], 2.9, 1.3)); W.holdMug.pos = lp3(low, mouth, u).add(v3(0, -0.45, 0)); W.holdMug.tilt = u * 1.1; }
  if (W.holdMug && W.holdMug.raise != null) { const u = W.holdMug.raise; W.holdMug.pos = c.root.localToWorld(v3(1.0 * c.sx[1], lerp(2.9, 5.6, u), lerp(1.2, 0.9, u))); }
  if (W.holdMug) ar[1] = W.holdMug.pos.clone().add(v3(0, 0.4, 0)).add(c.root.localToWorld(v3(c.sx[1] * 0.35, 0, -0.1)).sub(c.root.position));
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (W.holdAuger) { const { c: hc } = W.holdAuger; for (const s of [0, 1]) reach(c, s, ar[s], v3(0, -1, 0.3)); void hc; }
  if (look && ((tq >= T.drill && tq < T.pull) || (tq >= T.yellow && tq < T.rage) || (tq >= T.tap && tq < T.proud))) look = look.clone().lerp(W.cam.position, 0.6);
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.2);
}

// ---- the buddy ----
function poseBud(t, tq) {
  const c = W.bud; rs(c); c.root.visible = true;
  let fc = 'neutral', look = null, ar = [null, null], pole = [v3(0, -1, 0.4), v3(0, -1, 0.4)], walk = 0, ph = 0, crouch = 0;
  W.pee = null;
  const pees = (p, yaw, t0, aimFn) => { c.root.position.copy(p); c.root.rotation.y = yaw; c.torso.rotation.x = -0.08; c.neck.rotation.x = 0.3;
    for (const s of [0, 1]) ar[s] = side(c, s, 0.25, 2.15, 0.75); pole = [v3(0, -1, 0.6), v3(0, -1, 0.6)]; if (t > t0) W.pee = aimFn ? aimFn() : { from: c.root.localToWorld(v3(0, 2.05, 0.75)), vel: v3(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(7).add(v3(0, 3.5, 0)) }; fc = 'smug'; };
  if (tq < T.kneel) { pees(P_B1, Math.PI / 2 + 0.35, T.pee1); look = v3(xc(-14), waterY(-14), -14); if (tq >= T.protest) { fc = 'smug'; look = P_DRINK.clone().add(v3(0, 3, 0)); } }
  else if (tq < T.stroll) { c.root.position.copy(P_B2); c.root.rotation.y = yawTo(P_B2, P_UP) ; for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.6, 0.3); fc = 'skeptic'; look = P_UP.clone().add(v3(0, 2, 0)); }
  else if (tq < T.spring) {
    const a = P_B2.clone(), b = at(xR(-23, 4.2), -23), cc = P_B3; const u = arc(t, T.walk[0], T.walk[1]), p = u < 0.5 ? lp3(a, b, u * 2) : lp3(b, cc, u * 2 - 1); p.y = G(p.x, p.z);
    if (t < T.walk[1] + 0.25) { c.root.position.copy(p); c.root.rotation.y = yawTo(a, cc) + 0.1; walk = t > T.walk[0] ? 0.6 : 0; ph = t * 9; for (const s of [0, 1]) ar[s] = side(c, s, 0.95, 2.5, 0.45 * Math.sin(ph + s * Math.PI) * (walk ? 1 : 0)); fc = 'smug'; look = P_UP.clone().add(v3(0, 1, 0)); }
    else { pees(P_B3, -Math.PI / 2 - 0.5, T.pee2); look = v3(xc(-29), waterY(-29), -28); }
  } else if (tq < T.lay) {                                  // in the background (the spring / bucket shots)
    const p = at(SPR.x - 10, -24); c.root.position.copy(p); c.root.rotation.y = yawTo(p, at(SPR.x - 4, -18)); for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.6, 0.3); fc = 'smug'; look = W.you.root.position.clone().add(v3(0, 4, 0));
  } else if (tq < T.flow) {                                 // at the top by the spring, watching the channel go in
    const p = at(SPR.x - 3.4, -27); c.root.position.copy(p); c.root.rotation.y = 0.2; for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.6, 0.3); fc = 'skeptic'; look = W.you.root.position.clone().add(v3(0, 4, 0));
  } else if (tq < T.tub) { c.root.visible = false; return;
  } else if (tq < T.drill) {                                // lying in the channel like a bathtub
    const z = logZ(1) - 1.6, y = lineY(z) - LINE.r * 0.55; c.root.position.set(SPR.x, y, z); c.root.rotation.set(-1.05, 0, 0, 'YXZ');
    for (const i of [0, 1]) { c.legs[i].rotation.x = -0.55; c.knee[i].rotation.x = 0.25; } c.hips.position.y = 0.6;
    for (const s of [0, 1]) ar[s] = c.root.localToWorld(v3(c.sx[s] * 1.6, 2.6, -0.6)); fc = 'happy'; look = W.cam.position.clone();
  } else if (tq < T.pull) { c.root.visible = false; return;
  } else if (tq < T.pee3) {                                 // pulling the pipe apart at the upper joint
    const z = JOINTS[0] + 0.4, p = STAND(z, -2.5); c.root.position.copy(p); c.root.rotation.y = Math.PI / 2; c.torso.rotation.x = 0.4; crouch = 0.25;
    const pz = W.pullZ(t); for (const s of [0, 1]) ar[s] = v3(SPR.x - 0.6, lineY(JOINTS[0] + 1.2) + 0.5, JOINTS[0] + 1.2 + pz + (s ? 0.4 : -0.4) * c.sx[s]);
    fc = t < T.apart ? 'focused' : 'grin'; look = v3(SPR.x, lineY(JOINTS[0]), JOINTS[0] + pz);
  } else if (tq < T.yellow) {                               // peeing into the open pipe end
    const z = JOINTS[0] + 1.3 + W.pullZ(t), p = at(SPR.x - 1.9, z + 0.4); const yaw = yawTo(p, v3(SPR.x, 0, JOINTS[0] + 0.3));
    pees(p, yaw, T.pee3 + 0.1, () => { const end = v3(SPR.x, lineY(JOINTS[0] + 0.8 + W.pullZ(t)), JOINTS[0] + 0.8 + W.pullZ(t)), from = c.root.localToWorld(v3(0, 2.05, 0.75)); const d = end.clone().sub(from), tt = 0.3; return { from, vel: v3(d.x / tt, (d.y + 0.5 * 40 * tt * tt) / tt, d.z / tt), dur: tt + 0.02 }; });
    look = v3(SPR.x, lineY(JOINTS[0]), JOINTS[0] + 1); fc = 'smug';
  } else if (tq < T.flip) {                                 // far, in the background of the proud shot
    if (tq < T.proud) { c.root.visible = false; return; }
    const p = at(SPR.x - 9, -20); c.root.position.copy(p); c.root.rotation.y = yawTo(p, W.you.root.position); for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.6, 0.3); fc = 'angry'; look = W.you.root.position.clone().add(v3(0, 4, 0));
  } else if (tq < T.dam) {                                  // tugging at the ringed joint; then he flips out
    const z = JOINTS[0] + 0.2, p = STAND(z, -2.4); c.root.position.copy(p); c.root.rotation.y = Math.PI / 2 - 0.25;
    if (t < T.out) { const j = 0.12 * Math.sin(t * 26); c.torso.rotation.x = 0.4 + j; crouch = 0.2; for (const s of [0, 1]) ar[s] = v3(SPR.x - 0.8, lineY(z) + 0.55, z + (s ? 0.7 : -0.7) * c.sx[s] + j); fc = 'angry'; look = v3(SPR.x, lineY(z), z); }
    else { c.root.rotation.y = yawTo(p, W.cam.position); for (const s of [0, 1]) ar[s] = c.root.localToWorld(v3(c.sx[s] * 0.85, 4.35 + 0.15 * Math.sin(t * 20 + s), 0.25)); c.torso.rotation.z = 0.12 * Math.sin(t * 14); fc = 'angry'; look = W.cam.position.clone(); }
  } else if (tq < T.burst + 0.15) {                         // in front of his dam, the lake rising; arms wide: "tap and all!"
    const p = at(xc(DAM.z + 3.2) - 0.6, DAM.z + 3.2, 0); p.y = Math.max(p.y, G(xc(DAM.z + 3.2), DAM.z + 3.2)); c.root.position.copy(p); c.root.rotation.y = 0.15;
    const wide = smooth(T.tapall - 0.25, T.tapall + 0.1, t);
    for (const s of [0, 1]) ar[s] = lp3(side(c, s, 0.9, 2.6, 0.3), side(c, s, 2.2, 5.4 + 0.2 * Math.sin(t * 7 + s), 0.6), wide);
    fc = wide > 0.5 ? 'laugh' : 'smug'; look = W.cam.position.clone();
    if (tq >= T.kick) { fc = t < T.kickHit + 0.3 ? 'smug' : t < 51.6 ? 'surprised' : 'scared'; look = t < T.kickHit + 0.4 ? W.cam.position.clone() : W.dam.propBase.clone(); if (t > 51.6) look = v3(xc(DAM.z), 4, DAM.z); }
  } else if (tq < T.gravel) {                               // carried off on the flood, tumbling
    const f = flood(t), z = Math.min(f.z - 3, 150), x = xc(z), y = waterY(z) + f.h * 0.8 + 0.8; c.root.position.set(x + 1.2 * Math.sin(t * 3), y, z);
    const a = t - T.burst; c.root.rotation.set(-a * 4.2, 0.6 * Math.sin(a * 2), a * 2.1, 'YXZ');
    for (const s of [0, 1]) ar[s] = side(c, s, 1.6, 5.4 + 0.5 * Math.sin(t * 13 + s * 2), 0.4); c.legs[0].rotation.x = 0.7 * Math.sin(t * 11); c.legs[1].rotation.x = -0.7 * Math.sin(t * 11); fc = 'terrified';
  } else if (tq < T.fillMug) {                              // face-down in the gravel
    const z = 152, x = xc(z) + CW - 0.6, p = at(x, z); c.root.position.set(x, p.y + 0.7, z); c.root.rotation.set(Math.PI / 2 - 0.08, 0.4, 0, 'YXZ');
    c.legs[0].rotation.x = 0.25; c.legs[1].rotation.x = -0.1; c.knee[0].rotation.x = 0.5 + 0.3 * Math.max(0, Math.sin((t - 55) * 3)); for (const s of [0, 1]) ar[s] = side(c, s, 1.8, 2.8, 1.6); fc = 'pain';
  } else if (tq < T.juice) {                                // the background of the congrats shot: by the barrel, climbing on the stump
    if (tq < T.congrats) { c.root.visible = false; return; }
    const st = W.stumpP, p = at(st.x - 1.5, st.z + 2.4); c.root.position.copy(p); c.root.rotation.y = yawTo(p, st); walk = 0; for (const s of [0, 1]) ar[s] = side(c, s, 0.9, 2.6, 0.3); fc = 'smug';
  } else {                                                  // on the stump, at the air hole: apple juice
    const st = W.stumpP, p = v3(st.x, st.y, st.z); c.root.position.copy(p); const hole = W.holeW; const yaw = yawTo(p, hole) ;
    pees(p, yaw, T.juice + 0.15, () => { const from = c.root.localToWorld(v3(0, 2.05, 0.75)), d = hole.clone().sub(from), tt = 0.28; return { from, vel: v3(d.x / tt, (d.y + 0.5 * 40 * tt * tt) / tt, d.z / tt), dur: tt + 0.02 }; });
    look = hole.clone(); fc = 'smug'; if (tq >= T.end) { fc = 'grin'; look = W.cam.position.clone(); }
  }
  if (walk || crouch) legs(c, ph, walk, crouch);
  for (const s of [0, 1]) { if (ar[s]) reach(c, s, ar[s], pole[s]); else c.arms[s].rotation.z = 0.12 * c.sx[s]; }
  if (look) lookAtP(c, look, 0.85);
  face(c, fc, t, 0.55);
}

// ---- the set at t ----
function setAt(t, tq) {
  // the creek: pee fronts, the dam's lake, the flood
  const pee = [];
  if (tq >= T.pee1 && tq < T.kneel) pee.push({ z: -16, t0: T.pee1 + 0.15, v: 16, k: 0.9 });
  if (tq >= T.pee2 && tq < T.spring) pee.push({ z: -29.5, t0: T.pee2 + 0.2, v: 7, k: 0.9 });
  const lake = tq >= T.dam ? 1.2 * smooth(T.dam, T.tapall + 1, t) + (tq > T.kick ? 0.8 * smooth(T.kick, T.burst, t) : 0) : 0;
  const fl = tq >= T.burst && tq < T.gravel ? flood(t) : null;
  W.wd.set(t, { pee, lake: tq < T.burst ? lake : Math.max(0, lake * (1 - smooth(T.burst, T.burst + 0.8, t))), dry: (tq >= T.dam && tq < T.burst) || (tq >= T.gravel && tq < T.fillMug), flood: fl });
  // the dam
  W.dam.visible = tq >= T.dam && tq < T.fillMug;
  if (W.dam.visible) { const b = tq >= T.burst ? t - T.burst : -1;
    W.dam.boards.forEach((bd, i) => { const p0 = bd.userData.p0; bd.position.copy(p0); bd.rotation.set(0, 0, 0);
      if (tq > 51.6 && b < 0) bd.rotation.x = 0.05 * smooth(51.6, T.burst, t) * (1 + (i % 3) * 0.3);
      if (b >= 0) { const v = 18 + R1(i) * 10; bd.position.z += v * b; bd.position.y += (6 + R1(i + 3) * 6) * b - 20 * b * b; bd.position.y = Math.max(bd.position.y, waterY(bd.position.z) + 0.6); bd.position.x += (R1(i + 7) - 0.5) * 8 * b; bd.rotation.set(b * (3 + R1(i) * 3), b * (R1(i + 2) - 0.5) * 4, b * (R1(i + 5) - 0.5) * 3); } });
    W.dam.rail.position.copy(W.dam.rail.userData.p0); W.dam.rail.rotation.set(0, 0, Math.PI / 2); if (b >= 0) { W.dam.rail.position.z += 16 * b; W.dam.rail.position.y = Math.max(waterY(W.dam.rail.position.z) + 0.5, W.dam.rail.userData.p0.y + 5 * b - 20 * b * b); W.dam.rail.rotation.x = b * 2; }
    // the prop: braced, then kicked out (it flies and tumbles off to the side)
    if (tq < T.kickHit) W.dam.setProp(W.dam.propBase, W.dam.propTop);
    else { const a = Math.min(t - T.kickHit, 1.4), base = W.dam.propBase.clone().add(v3(-8 * a, 3.5 * a - 9 * a * a * (a < 0.6 ? 1 : 0.4), 3 * a)), top = W.dam.propTop.clone().add(v3(-4 * a, -2.5 * a, 4 * a));
      base.y = Math.max(base.y, G(base.x, base.z) + 0.4); top.y = Math.max(top.y, G(top.x, top.z) + 0.4); W.dam.setProp(base, top); } }
  // the water line: the channel (split logs) in its phases, then the pipe (hollow logs), the rings, the barrel, the tap
  const chan = tq >= T.lay && tq < T.drill, pipe = tq >= T.drill;
  W.chan.forEach((g, i) => { g.visible = chan && tq >= T.logs[i]; const s = pop(t - T.logs[i], 0.16, 1.08); g.scale.set(1, 1, Math.max(1e-3, Math.min(1.08, s)));
    // the water in it: runs down from the top end (the flow shot); full afterwards; spilling round the buddy in the tub
    const wf = tq < T.flow ? 0 : clamp((lerp(LINE.z0, LINE.z1 + 1, arc(t, T.wfront[0], T.wfront[1])) - (logZ(i) - LOGL / 2)) / LOGL); g.fill(wf); });
  W.trest.forEach((tr, i) => { tr.visible = (chan && tq >= T.logs[Math.min(i, 2)]) || pipe; });
  W.pipe.forEach((g, i) => { g.visible = pipe; g.position.set(SPR.x, lineY(logZ(i)), logZ(i)); });
  if (pipe) { if (tq >= T.plug && tq < T.pull) W.pipe[2].position.z += W.plugZ(t); else if (tq >= T.drill && tq < T.plug) W.pipe[2].position.z += W.plugZ(T.plug);
    if (tq >= T.pull && tq < T.hammer) { const pz = W.pullZ(t); W.pipe[1].position.z += pz; W.pipe[2].position.z += pz; } }
  W.rings.forEach((r, i) => { const t0 = i < 2 ? T.rings[1 - i] : T.rings[0] + 0.3; r.visible = tq >= t0; r.position.set(SPR.x, lineY(JOINTS[i % 2]), JOINTS[i % 2] + (i >= 2 ? 0.0 : 0)); r.scale.setScalar(Math.max(1e-3, pop(t - t0, 0.12, 1.15))); });
  { const b = W.barrel; b.visible = tq >= T.barrel; W.plinth.visible = tq >= T.barrel - 0.0 || false; W.plinth.visible = tq >= T.barrel;
    b.position.set(BARREL.x, BARREL.y, BARREL.z); if (tq >= T.barrel && tq < T.set) b.position.y = W.barrelHeld ? W.barrelHeld.y : BARREL.y + 1.2;
    b.lid.visible = tq >= T.lid - 0.4; if (b.lid.visible) { const lp = W.lidPos(t); b.lid.position.copy(lp).sub(b.position); } }
  W.tapM.visible = tq >= T.screw[0] - 0.05; if (W.tapM.visible) { W.tapM.position.set(TAP.x, LINE.y1, LINE.z1 + 0.02 + (tq < T.screw[1] ? 0.35 * (1 - arc(t, T.screw[0], T.screw[1])) : 0)); W.tapM.rotation.set(0, 0, tq < T.screw[1] ? (t - T.screw[0]) * 7 : 0);
    W.tapM.lever.rotation.z = tq >= T.open2 && tq < T.drinkM - 0.25 ? 1.2 : 0; }
  // the spring's length: onto the bucket / the channel's top / the barrel's lid
  { let endY = G(SPR.x, -29.3) + 0.9; if (tq >= T.spring && tq < T.leak) endY = W.bucketTop ?? endY; else if (chan) endY = LINE.y0 + 0.2; else if (pipe && tq >= T.barrel) endY = BARREL.y + BARREL.h + 0.1; else if (pipe) endY = LINE.y0 + 0.6; W.wd.spring.endAt(endY); }
  // the stump by the barrel (the end)
  W.stump.visible = tq >= T.congrats;
}
W.plugZ = (t) => 0.9 * (1 - easeInOut(arc(t, T.plug + 0.3, T.plugged)));      // the lowest log, pushed up into its joint
W.pullZ = (t) => 1.3 * easeOut(arc(t, T.apart - 0.2, T.apart + 0.15));          // the middle + lower logs, pulled down at the upper joint
W.lidPos = (t) => { const top = v3(BARREL.x, BARREL.y + BARREL.h - 0.32, BARREL.z); if (t >= T.lid) return top; const u = arc(t, T.lid - 0.4, T.lid); return top.clone().add(v3(-1.0 * (1 - u), 1.4 * (1 - easeInOut(u)), 0.4 * (1 - u))); };

// ---- liquids, splashes, dust (pure in t) ----
function fx(t, tq) {
  const sp = [], sl = [], dirt = [];
  // the pee arcs
  { const p = W.pee; W.peeM.visible = false; if (p) { const end = W.peeM.set(p.from, p.vel, p.dur ?? 0.55, -1e9, t); if (end && !p.dur) sp.push({ t0: Math.floor(t * 8) / 8, at: end, n: 3, speed: 1.5, up: 2, size: 0.25, ring: false }); } }
  // the leaking bucket: four jets out of its sides
  W.leaks.forEach((m) => { m.visible = false; });
  if (W.carry && W.carry.leaks && W.bucketAt) { const b = W.bucketAt; W.leaks.forEach((m, i) => { const a = i * Math.PI / 2 + 0.5, d = v3(Math.cos(a), 0, Math.sin(a)); m.set(b.clone().add(v3(0, 0.45, 0)).addScaledVector(d, 0.72), d.multiplyScalar(3.2).add(v3(0, 0.8, 0)), 0.5, G(b.x, b.z) + 0.05, t); }); }
  // the spring splashing on whatever is under it
  { const y = W.wd.spring.position.y - W.wd.spring.userData.L * W.wd.spring.scale.y; sp.push({ t0: Math.floor(t * 10) / 10, at: v3(SPR.x, y, -29.0), n: 10, speed: 2.5, up: 4, size: 0.4, ring: false }); }
  // the waterfall's pool: spray
  sp.push({ t0: Math.floor(t * 8) / 8, at: v3(POOL.x, waterY(POOL.z), -31), n: 20, speed: 5, up: 7, size: 0.7, ring: 2.5 });
  // the channel's end: a trickle (the flow shot), the tub spilling over
  W.endM.visible = false;
  if ((tq >= T.wfront[1] && tq < T.drill) || (tq >= T.pull && tq < T.rage) || (tq >= T.open2 && tq < T.drinkM - 0.25)) {
    const yellow = tq >= T.yellow && tq < T.rage, tapOn = tq >= T.open2; W.endM.material.color.set(yellow ? '#f0cf3a' : '#d6f1f8'); W.endM.material.emissive.set(yellow ? '#6a4a00' : '#1d5f7a');
    const from = tapOn ? v3(TAP.x, LINE.y1 - 0.9, LINE.z1 + 1.47) : v3(TAP.x, LINE.y1 - (tq >= T.drill ? 0.1 : 0.35), LINE.z1 + 0.05), vel = tapOn ? v3(0, -0.5, 0) : v3(0, 0, tq >= T.drill ? 2.2 : 1.6);
    W.endM.set(from, vel, 0.45, W.holdMug && W.holdMug.pos ? W.holdMug.pos.y + 0.55 : G(TAP.x, TAP.z + 1.5) + 0.05, t); }
  W.spill.forEach((m) => { m.visible = false; });
  if (tq >= T.tub && tq < T.drill) W.spill.forEach((m, i) => { const z = logZ(1) - 3 + i * 1.6, s = i % 2 ? 1 : -1; m.set(v3(SPR.x + s * LINE.r, lineY(z) + 0.1, z), v3(s * 1.4, 0, 0.2), 0.55, G(SPR.x + s * 2, z) + 0.05, t); });
  // the pulled-apart joint gushing
  W.gush.visible = false; if (tq >= T.apart && tq < T.hammer) { const z = JOINTS[0] + 0.1; W.gush.set(v3(SPR.x, lineY(z) - 0.2, z), v3(0, -0.5, 0.9), 0.5, G(SPR.x, z + 0.4) + 0.05, t); sp.push({ t0: Math.floor(t * 9) / 9, at: v3(SPR.x, G(SPR.x, z + 0.4), z + 0.4), n: 6, speed: 2, up: 3, size: 0.35, ring: false }); }
  // the bucket's drips (empty)
  if (W.carry && W.carry.drip && W.bucketAt) sp.push({ t0: Math.floor(t * 3) / 3, at: W.bucketAt.clone().setY(G(W.bucketAt.x, W.bucketAt.z)), n: 4, speed: 1, up: 1.5, size: 0.3, ring: false });
  // hammer strikes: sparks, a ring of dust
  if (tq >= T.hammer && tq < T.barrel) for (let k = Math.ceil((t - 1) * 3.2); k <= Math.floor(t * 3.2); k++) { const t0 = (k + 0.62) / 3.2; if (t0 > T.hammer && t0 <= t) dirt.push({ t0, at: v3(SPR.x, lineY(JOINTS[1]) + LINE.r + 0.1, JOINTS[1]), n: 8, speed: 3, up: 4, size: 0.18, ring: false }); }
  // the barrel set down; the lid on: puffs
  for (const [t0, y] of [[T.set, BARREL.y], [T.lid, BARREL.y + BARREL.h]]) for (let j = 0; j < 6; j++) sl.push({ t0, pos: v3(BARREL.x + (R1(j) - 0.5) * 3, y + 0.2, BARREL.z + (R1(j + 2) - 0.5) * 3), vel: v3((R1(j + 1) - 0.5) * 3, 1, (R1(j + 3) - 0.5) * 3), size: 1.0, grow: 2, dur: 0.7, color: '#d9cdb5' });
  // the kick: the prop's base kicks up dirt; the burst: spray all along the dam; the flood's front foams
  for (let j = 0; j < 10; j++) sl.push({ t0: T.kickHit, pos: W.dam.propBase.clone().add(v3((R1(j) - 0.5) * 1.5, 0.4, (R1(j + 1) - 0.5) * 1.5)), vel: v3(-3 + (R1(j + 2) - 0.5) * 3, 2.5, (R1(j + 3) - 0.5) * 3), size: 1.4, grow: 2.2, dur: 0.9, color: '#b9a888' });
  if (tq >= T.burst - 0.05) for (let j = 0; j < 8; j++) sp.push({ t0: T.burst + j * 0.03, at: v3(xc(DAM.z) + (j - 3.5) * 1.6, waterY(DAM.z) + 1, DAM.z + 1), n: 40, speed: 8, up: 12, size: 0.9, ring: 2 });
  const f = tq >= T.burst && tq < T.fillMug ? flood(t) : null;
  if (f) for (let k = Math.ceil((t - 1.5) * 12); k <= Math.floor(t * 12); k++) { const t0 = k / 12; if (t0 < T.burst) continue; const ff = flood(t0), z = ff.z; sp.push({ t0, at: v3(xc(z) + (R1(k) - 0.5) * CW * 1.6, waterY(z) + ff.h * 0.7, z), n: 14, speed: 5, up: 9, size: 0.8, ring: false }); }
  if (tq >= T.gravel && tq < T.fillMug) sp.push({ t0: Math.floor(t * 4) / 4, at: v3(xc(150), waterY(150), 150), n: 6, speed: 2, up: 3, size: 0.4, ring: false });
  // the buddy landing face-first in the gravel: dust
  for (let j = 0; j < 8; j++) dirt.push({ t0: T.gravel, at: at(xc(152) + CW - 0.6, 152, 0.2), n: 10, speed: 3, up: 4, size: 0.5, ring: false });
  W.splash.set(t, sp); W.smoke.set(t, sl); W.dirt.set(t, dirt, 40);
}

// ---- the VFX layer: one impact frame pair (the kick), focus lines on the gags ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, W.dam.propBase.clone().add(v3(0, 1, 0)), cam); }
  im.uChroma.value = 0;
  const afx = { focus: 0, streak: 0, impact: 0 };
  const fl = (a, d, s, cx, cy) => { if (t > a && t < a + d) Object.assign(afx, { focus: s * (1 - (t - a) / d), color: 'rgba(255,255,255,0.45)', cx, cy, inner: 0.6 }); };
  fl(T.rage, 0.45, 0.6, 0.5, 0.4); fl(T.kickHit + 0.03, 0.4, 0.7, 0.5, 0.55); fl(T.burst, 0.5, 0.6, 0.5, 0.5); fl(15.3, 0.4, 0.45, 0.5, 0.42); fl(T.top + 0.1, 0.5, 0.35, 0.62, 0.5);
  if (tq > T.gorge && tq < T.gravel) Object.assign(afx, { streak: 0.35, color: 'rgba(255,255,255,0.35)' });
  W.afx.set(t, afx);
}

// ---- shots (the reference's cuts) ----
function shots() {
  const Sx = [], add = (name, t0, f) => { const x = { name, t0: () => t0, t1: () => 0 }; x.f = (u) => f(u, t0 + u * (x.t1() - t0)); Sx.push(x); };
  const fr = (tg, d, yaw, pitch, fov = 60) => ({ pos: tg.clone().add(v3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d)), look: tg, fov });
  const lift = (p, y) => p.clone().add(v3(0, y, 0));
  add('drink', 0, (u) => ({ pos: lift(P_DRINK, 5.4).add(v3(3.2, 0, 5.8 - u * 0.6)), look: v3(xc(-8), G(xc(-8), -8) + 1.5, -8), fov: 58 }));
  add('protest', T.protest, (u) => ({ pos: lift(P_B1, 3.4).add(v3(-2.2, 0, -6.5)), look: lp3(P_B1, P_DRINK, 0.55).add(v3(0, 2.4, 0)), fov: 54 }));
  add('kneel', T.kneel, (u) => ({ pos: lift(P_UP, 6.4).add(v3(1.8, 0, -6.8 + u * 0.4)), look: lift(P_B2, -0.6), fov: 60 }));
  add('stroll', T.stroll, (u) => ({ pos: at(xR(-5, 3.5), -5, 4.4).add(v3(u * 0.6, 0, 0)), look: at(xR(-26, 0), -26, 2.2), fov: 58 }));
  add('spring', T.spring, (u) => fr(at(SPR.x, -27.6, 3.4), 11 - u * 0.8, -2.25, 0.2, 58));
  add('leak', T.leak, (u, t) => { const z = lerp(-25.5, -16.5, arc(t, T.leak, T.empty)); return fr(at(SPR.x - 4.2, z, 2.6), 12.5, 0.4, 0.12, 58); });
  add('empty', T.empty, (u) => fr(at(SPR.x - 4.2, -15.2, 3.6), 10.5 - u * 0.7, 0.12, 0.06, 56));
  add('lay', T.lay, (u) => ({ pos: at(SPR.x - 5.0, 17.5, 6.4), look: at(SPR.x - 0.4, -16, 3.0), fov: 58 }));
  add('flow', T.flow, (u) => ({ pos: at(SPR.x - 3.2, TAP.z + 7, 12.5 + u), look: at(SPR.x, TAP.z - 5, 2.0), fov: 60 }));
  add('open', T.open, (u) => fr(at(SPR.x - 1.4, logZ(2) + 2.5, 3.4), 10.5, -0.75, 0.12, 58));
  add('tub', T.tub, (u) => fr(v3(SPR.x, lineY(logZ(1)) + 0.6, logZ(1) - 1.2), 11.5 - u * 0.6, -1.0, 0.32, 58));
  add('drill', T.drill, (u) => fr(at(TAP.x - 0.3, LINE.z1 + 2.4, 3.0), 10.5, -1.62, 0.12, 58));
  add('plug', T.plug, (u) => fr(at(TAP.x - 0.3, LINE.z1 + 1.8, 3.0), 11, -1.7, 0.14, 58));
  add('pull', T.pull, (u) => fr(at(SPR.x - 1.4, JOINTS[0] + 0.8, 3.0), 11, 1.95, 0.45, 58));
  add('pee', T.pee3, (u) => fr(at(SPR.x - 0.9, JOINTS[0] + 1.4, 2.8), 9, 2.1, 0.3, 56));
  add('yellow', T.yellow, (u) => fr(at(TAP.x - 0.3, TAP.z + 1.8, 2.8), 9.5, -1.62, 0.1, 56));
  add('rage', T.rage, (u) => fr(at(TAP.x, TAP.z + 2.2, 4.2), 6.2 - u * 0.8, 0.2, 0.04, 54));
  add('hammer', T.hammer, (u) => fr(at(SPR.x - 1.6, JOINTS[1] + 1.2, 3.0), 11, 1.75, 0.3, 58));
  add('barrel', T.barrel, (u) => fr(v3(BARREL.x - 1.4, BARREL.y + 0.6, BARREL.z + 0.6), 12.5, -0.3, 0.42, 58));
  add('lid', T.top, (u) => ({ pos: v3(BARREL.x - 3.4, BARREL.y + BARREL.h + 3.0 - u * 0.2, BARREL.z - 1.0), look: v3(BARREL.x - 0.3, BARREL.y + BARREL.h - 0.3, BARREL.z + 0.2), fov: 50 }));
  add('tap', T.tap, (u) => fr(at(TAP.x - 0.3, TAP.z + 1.9, 2.8), 9.5, -1.62, 0.1, 56));
  add('proud', T.proud, (u) => ({ pos: at(SPR.x - 4.5, TAP.z + 9.5, 4.2), look: at(SPR.x - 4.8, TAP.z - 5, 3.4), fov: 60 }));
  add('flip', T.flip, (u) => fr(at(SPR.x - 1.6, JOINTS[0] + 0.2, 3.2), 11, 1.45, 0.26, 58));
  add('dam', T.dam, (u) => ({ pos: at(xc(DAM.z + 14), DAM.z + 14, 4.0).add(v3(1.5, 0, 0)), look: at(xc(DAM.z + 2), DAM.z + 2, 4.0), fov: 60 }));
  add('kick', T.kick, (u) => ({ pos: at(xc(DAM.z + 17) - 1, DAM.z + 17, 7.0), look: at(xc(DAM.z + 4) + 2.6, DAM.z + 4, 2.4), fov: 62 }));
  add('flood', T.flood, (u, t) => { const f = flood(Math.max(t, T.burst)); return { pos: at(xL(DAM.z + 16, 6), DAM.z + 16, 6.5), look: v3(xc(f.z), waterY(f.z) + 2.5, Math.min(f.z, DAM.z + 12)), fov: 62 }; });
  add('gorge', T.gorge, (u, t) => { const f = flood(t), z = Math.min(f.z - 3, 150); return { pos: v3(xc(z + 16) + 6, waterY(z) + 12, z + 18), look: v3(xc(z), waterY(z) + 2, z), fov: 62 }; });
  add('gravel', T.gravel, (u) => ({ pos: at(xc(143) + CW + 0.6, 143, 4.8 - u * 0.4), look: at(xc(152) + CW - 0.6, 152, 0.8), fov: 56 }));
  add('fill', T.fillMug, (u) => fr(at(TAP.x - 0.3, TAP.z + 2.0, 3.0), 9.5, -2.1, 0.12, 56));
  add('fruity', T.fruity, (u) => fr(at(TAP.x, TAP.z + 2.3, 4.4), 6.0, 0.35, 0.02, 52));
  add('congrats', T.congrats, (u) => ({ pos: at(TAP.x - 1.5, TAP.z + 13 + u * 1.5, 4.4), look: at(TAP.x - 1.6, TAP.z - 2, 4.2), fov: 60 }));
  add('juice', T.juice, (u) => ({ pos: W.stumpP.clone().add(v3(0.6, 3.0, 7.5)), look: lp3(W.stumpP, W.holeW, 0.5).add(v3(0, 1.4, 0)), fov: 56 }));
  add('end', T.end, (u) => ({ pos: W.stumpP.clone().add(v3(-5 - u * 3, 5 + u * 9, -3 - u * 3)), look: at(SPR.x, -12 + u * 10, 1.5), fov: 62 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.cam.position.copy(sh.pos);
  W.barrelHeld = null;
  // the buddy first (the kick looks at him), then you
  poseBud(t, tq);
  setAt(t, tq);
  poseYou(t, tq);
  // what you hold: the bucket, the mug, the auger, the hammer, the tap
  { const c = W.you; c.root.updateMatrixWorld(true); const hand = (s) => c.elbow[s].localToWorld(v3(0, -c.J.fa * 1.0, 0));
    W.bucket.visible = !!W.carry; W.bucketAt = null; W.bucketTop = null;
    if (W.carry) { let p; if (W.carry.hand != null) p = hand(W.carry.hand).add(v3(0, -W.bucket.h - 0.2, 0)); else p = (W.carry.at || W.carry.pos).clone().add(v3(0, -0.1, 0)); W.bucket.position.copy(p); W.bucket.rotation.set(0, c.root.rotation.y, 0); W.bucket.level(W.carry.level); W.bucketAt = p.clone(); W.bucketTop = p.y + W.bucket.h * 0.8; }
    W.mugM.visible = !!W.holdMug && c.root.visible || (tq >= T.yellow && tq < T.rage);
    if (W.holdMug && W.holdMug.pos) { W.mugM.position.copy(W.holdMug.pos); W.mugM.rotation.set(0, c.root.rotation.y, 0); if (W.holdMug.tilt) W.mugM.rotateX(-W.holdMug.tilt); }
    W.mugM.juice.visible = tq >= T.yellow && tq < T.rage ? t > T.yellow + 0.3 : tq >= T.fillMug ? t > T.fillMug + 0.6 : false;
    W.augerM.visible = !!W.holdAuger; if (W.holdAuger) { W.augerM.position.copy(W.holdAuger.c); W.augerM.quaternion.setFromAxisAngle(v3(0, 0, 1), W.holdAuger.ang).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI / 2)); }
    W.hammerM.visible = !!W.holdHammer; if (W.holdHammer) { const h = hand(1); W.hammerM.position.copy(h); W.hammerM.lookAt(W.holdHammer.head); W.hammerM.rotateX(Math.PI / 2); }
    W.handTap.visible = !!(W.holdTap && !W.holdTap.on); }
  W.scene.updateMatrixWorld(true);
  fx(t, tq);
  sh = shotAt(W.shots, t);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.kickHit, 0.3, 0.35), sk(T.burst, 0.6, 0.6), tq > T.gorge && tq < T.gravel ? 0.18 : 0, sk(T.gravel + 0.05, 0.25, 0.3));
  if (shake > 0) { const Lk = sh.look.clone(), d = sh.pos.distanceTo(Lk) * 0.012 * shake; Lk.x += noise1(tq * 23) * d; Lk.y += noise1(tq * 19 + 5) * d; Lk.z += noise1(tq * 21 + 9) * d * 0.5; sh = { ...sh, look: Lk }; }
  const wide = ['drink', 'stroll', 'kneel', 'lay', 'flow', 'proud', 'dam', 'kick', 'flood', 'gorge', 'congrats', 'end'].includes(sh.name);
  frame(ctx, t, sh, { steady: false, shake: 0, flash: 0, shadowSpan: wide ? 70 : 30, capT: t });
  return sh.name;
}

function dressAvatar(c, look) {
  // repaint only what the reference's cast needs: the buddy's red track jacket (white stripes on the sleeves) and black track pants
  if (look !== 'bud') return;
  const jacket = new THREE.MeshStandardMaterial({ color: '#b3202a', roughness: 0.6 }), pants = new THREE.MeshStandardMaterial({ color: '#1d1d22', roughness: 0.7 });
  const ranked = (grp) => { const r = []; grp.traverse((o) => { if (o.isMesh) { const bb = new THREE.Box3().setFromObject(o); r.push([o, (bb.min.y + bb.max.y) / 2]); } }); return r.sort((x, y) => y[1] - x[1]).map((x) => x[0]); };
  const hip = c.hipY * c.q;
  c.torso.traverse((o) => { if (o.isMesh && !c.head.getObjectById(o.id) && !c.arms.some((a) => a.getObjectById(o.id))) { const b = new THREE.Box3().setFromObject(o); if (b.max.y < hip + 3.0 * c.q) o.material = jacket; } });
  c.arms.forEach((a) => { const r = ranked(a); r.forEach((o, i) => { if (i < r.length - 1) o.material = jacket; }); const st = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.6, 0.25), new THREE.MeshStandardMaterial({ color: '#f1ece2', roughness: 0.6 })); r[0].parent.add(st); st.position.copy(r[0].position).add(v3(0, -0.2, 0)); st.position.x += 0.5 * Math.sign(r[0].position.x || 1); });
  c.legs.forEach((l) => { const r = ranked(l); r.forEach((o, i) => { if (i < r.length - 1) o.material = pants; }); });
}

export async function setup() {
  ctx = await initStage('ep896', { look: 'pro', avatars: [AV.you, AV.bud] });
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.1; camera.updateProjectionMatrix();
  W.cam = new THREE.Object3D();
  // the reference's captions: two words, upper case, white with the second coloured; just below the middle (clear of the app's UI)
  { const st = document.createElement('style'); st.textContent = '#cap .pink { color: #ff5fc8; } #cap .green { color: #5dff6a; } #cap .yellow { color: #ffe23a; } #cap .red { color: #ff4a4a; } #cap .cyan { color: #4ff0ff; } #cap .purple { color: #c58bff; } #cap .orange { color: #ff9a2a; }'; document.head.appendChild(st); }
  Object.assign(ctx.cap.style, { fontSize: '80px', top: '1080px', webkitTextStroke: '13px #000', paintOrder: 'stroke fill', textShadow: '0 6px 0 rgba(0,0,0,0.5)', letterSpacing: '0px', fontWeight: '900' });
  ctx.capFade = false;
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'laugh', 'nervous', 'sad', 'angry', 'scared', 'terrified', 'pain', 'grin', 'suspicious', 'blink']);
  await loadSet896();
  W.wd = world(scene);
  const M = mats(); W.M = M;
  U.skinGlow = 0.1;
  for (const [k, av] of Object.entries(AV)) { const c = makeCharacter({ avatar: av, alti: true, caustic: false, scale: QS }); c.q = QS; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.m = measure(c);
    c.root.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.transparent && !m.polygonOffset) { m.transparent = false; m.opacity = 1; m.alphaTest = Math.max(m.alphaTest || 0, 0.5); m.depthWrite = true; m.needsUpdate = true; } });
    rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1));
    dressAvatar(c, k); W[k] = c; }
  // the water line: three split logs (the channel), three hollow logs (the pipe), trestles under each log's ends, iron rings, the barrel on its plinth, the tap
  W.chan = [0, 1, 2].map((i) => { const g = splitLog(LOGL + 0.3, LINE.r, M); g.position.set(SPR.x, lineY(logZ(i)), logZ(i)); g.rotation.x = Math.atan2(LINE.y0 - LINE.y1, LINE.z1 - LINE.z0); scene.add(g); return g; });
  W.pipe = [0, 1, 2].map(() => { const g = logMesh(LOGL - 0.05, LINE.r, M, true); g.rotation.x = Math.atan2(LINE.y0 - LINE.y1, LINE.z1 - LINE.z0); scene.add(g); return g; });
  W.trest = [LINE.z0 + 2.2, JOINTS[0] - 1.6, JOINTS[0] + 1.6, JOINTS[1] - 1.6, JOINTS[1] + 1.6, LINE.z1 - 1.6].map((z) => { const h = lineY(z) - LINE.r * 0.9 - G(SPR.x, z); const g = trestle(h, M); g.position.set(SPR.x, G(SPR.x, z), z); g.rotation.y = 0; scene.add(g); return g; });
  W.rings = [0, 1].map(() => { const r = ringMesh(LINE.r, M); const g = new THREE.Group(); g.add(r); g.rotation.x = Math.atan2(LINE.y0 - LINE.y1, LINE.z1 - LINE.z0); scene.add(g); return g; });
  W.barrel = barrel(BARREL.h, BARREL.r, M); scene.add(W.barrel);
  { const inlet = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.3, 14, 1, true), M.iron); inlet.position.set(0, 0.36, 0.7); W.barrel.lid.add(inlet); }
  W.plinth = new THREE.Group(); for (const [dx, dz, s] of [[-0.8, -0.6, 1.4], [0.8, -0.5, 1.3], [0, 0.8, 1.4]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(1.9 * s, BARREL.y - G(BARREL.x, BARREL.z) + 0.3, 1.7 * s), M.stone); b.position.set(BARREL.x + dx * 0.7, (BARREL.y + G(BARREL.x, BARREL.z)) / 2 - 0.15, BARREL.z + dz * 0.7); b.rotation.y = dx * 0.3; b.castShadow = b.receiveShadow = true; W.plinth.add(b); } scene.add(W.plinth);
  W.tapM = tap(M); scene.add(W.tapM); W.tapM.visible = false; W.handTap = new THREE.Group(); scene.add(W.handTap);
  W.barrel.position.set(BARREL.x, BARREL.y, BARREL.z); W.barrel.updateMatrixWorld(true); W.holeW = W.barrel.localToWorld(W.barrel.holeAt.clone().add(v3(0, 0.1, 0)));
  W.stumpP = (() => { const x = BARREL.x - 2.6, z = BARREL.z - 0.2; return v3(x, G(x, z) + 1.8, z); })();
  W.stump = pf('tree-stump-00f3bf', { x: W.stumpP.x, y: G(W.stumpP.x, W.stumpP.z) - 0.2, z: W.stumpP.z, s: 0.75 }); scene.add(W.stump);
  { const b = new THREE.Box3().setFromObject(W.stump); W.stumpP.y = b.max.y - 0.05; }
  W.dam = dam(M); scene.add(W.dam);
  // hand props
  W.bucket = bucket(M); scene.add(W.bucket);
  W.mugM = mug(M); scene.add(W.mugM);
  W.augerM = auger(M); scene.add(W.augerM);
  W.hammerM = pf('hammer-fa3e51', { s: 1.4 }); { const g = new THREE.Group(); g.add(W.hammerM); W.hammerM.rotation.set(0, 0, 0); W.hammerM = g; } scene.add(W.hammerM);
  // liquids
  W.peeM = stream('#f2cf3a', 0.08); scene.add(W.peeM);
  W.leaks = [0, 1, 2, 3].map(() => { const m = stream('#bfe6f2', 0.06, { emissive: '#1d5f7a', ei: 0.3 }); scene.add(m); return m; });
  W.spill = [0, 1, 2, 3].map(() => { const m = stream('#bfe6f2', 0.09, { emissive: '#1d5f7a', ei: 0.3 }); scene.add(m); return m; });
  W.endM = stream('#d6f1f8', 0.12, { emissive: '#1d5f7a', ei: 0.3 }); scene.add(W.endM);
  W.gush = stream('#d6f1f8', 0.22, { emissive: '#1d5f7a', ei: 0.3 }); scene.add(W.gush);
  // effects
  W.splash = splashes(scene, 900, 6);
  W.smoke = puffs(scene, 300);
  W.dirt = splashes(scene, 300, 1, { color: '#cfc1a2', emissive: '#000000', ei: 0, rough: 1, chunks: true });
  // light: a cool rim from behind (the cliff side), a faint warm fill
  { const rim = new THREE.DirectionalLight('#cfe0ff', qn('rim', 0.9)); rim.position.set(40, 60, -120); scene.add(rim, rim.target);
    const fill = new THREE.DirectionalLight('#ffe0bc', 0.25); fill.position.set(60, 10, 40); scene.add(fill, fill.target); }
  scene.traverse((o) => { if (o.isSprite) o.material.fog = false; });
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro) ctx.pro.shutter = 0;
  W.afx = installActionFX(ctx);
  renderer.compile(scene, camera);
  window.__ep896 = { W, THREE, ctx, T };
  window.__mids = W.shots.map((x) => +((x.t0() + Math.min(x.t1(), ctx.dur)) / 2).toFixed(2));
  console.warn('ep896 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '), JSON.stringify({ hipYou: +(W.you.hipY * QS).toFixed(2), m: W.you.m }));
  void easeInOut; void lerp; void POOL;
  return expose(ctx, renderAt, 24, T);
}
