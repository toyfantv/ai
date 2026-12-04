// OddTilt remake: "How you invented the massage gun!" (YouTube Short TYlpPGNZWyY), 32.53 s on the reference's own audio, 9:16.
// A backyard (a plank fence, the white clapboard side of a house, cooling towers steaming beyond the fence). You sit on a
// tufted black leather ottoman; your friend kneads your shoulders, then gets tired (yawns, rubs his back) and wanders off.
// A softball on a stick: you rub your thigh ("Clever!": the world grey, the stick in colour), but your arm tires. The stick
// goes on an off-centre pin on a red wheel on a board: crank it and the ball pumps up and down ("Genius!": the rig in colour,
// sparkles). Your arm tires of cranking; a little electric motor slides onto the axle and whirs (one impact frame, the
// clockwork dial; focus lines). The ball is too big for the tight spot by your neck (it bonks off), so you swap heads: a fork,
// a flat disc, a bullet: the bullet reaches the spot. "Now you get rubbed all day!": eyes rolled back, mouth open.
// Meanwhile the friend clowns about in the background: stretches, a handstand, a huge jump, another one at the end.
// Set + props: engine/massage877.js (code-built yard, ottoman, rig); Polyfork shed / firs / flower beds / wheelie bin (CC BY,
// web/assets/polyfork/LICENCE.md); Animal Crossing yard furniture (local/acnh, the user's non-commercial clearance).
// Vivid and clear (no Ponlai), rendered with --samples 1; every on/off keyed on the frame's own time tq; no crossfades.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U, noise1 } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadProp } from '../engine/acnh.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import { motes } from '../engine/shred797.js';
import * as K from '../engine/vfxkit/index.js';
import { backyard, ottoman, rig877, slider, RIG, OTT, FENCE_Z, HOUSE_X } from '../engine/massage877.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const QS = 0.95, QF = 1.06;
const YOU = 'farm_jake', FR = 'farm_hc_theo', TOY = 'farm_toy_fan_tv';
const ENV = { ...DAY, ...P({ top: '#2f7fe0', horizon: '#bfe0f8', haze: '#cfe4f2', sunColor: '#fff1dc', hemiSky: '#e6f1ff', hemiGround: '#5f7a45' }),
  sunDir: v3(-0.42, 0.72, 0.62), sunI: qn('sun', 2.7), sunDisc: 0, hemiI: qn('hem', 0.62), amb: 0.08, envI: 0.45, exposure: qn('ex', 1.0), bloom: 0, vig: 0,
  saturation: qn('sat', 1.26), contrast: qn('con', 1.1), clarity: qn('cla', 0.3), bounce: 0.35, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep820 / ep825) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q);
  const d = p.clone().sub(n); const fx = d.dot(f), ux = d.dot(up), sx = d.dot(v3().crossVectors(up, f));
  c.neck.rotation.y = clamp(Math.atan2(sx, fx), -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(ux - 0.5, Math.hypot(fx, sx)) * 0.7, -0.6, 0.6) * k; }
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
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));
const bump = (t, a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);
const Hd = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * c.q, 0)); };
const handAt = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa, 0)); };

// ---- the timeline (the reference's word times) ----
const T = {
  knead: [0.0, 2.1], tired: [2.1, 3.35], leave: [3.4, 4.9], grab: [3.85, 4.4], attach: 5.05, rub: [5.5, 10.9], clever: [6.96, 7.48],
  board: [11.3, 12.1], pin: 12.55, crank: [13.9, 22.25], genius: [18.5, 19.35], slow: [19.5, 22.25],
  motorIn: [22.5, 23.95], motorClick: 23.95, motorOn: 24.3, lift: [25.55, 26.15], bonk: [26.25, 27.75], down: [27.75, 28.25],
  heads: [28.35, 28.95, 29.55], bullet: 30.1, liftB: [30.35, 30.85], bliss: 30.9, end: 32.53,
  frHand: [12.3, 22.4], frJump: [25.4, 27.4], frJump2: [30.8, 32.4],
};
const IMPACT = [{ f: Math.round(T.motorOn * 60), mode: 0, n: 1 }];
const SC = 1.25;                               // the rig's scale (the blocky hands are big)
const SEAT = v3(0, 0, 0);                      // the ottoman's centre on the lawn
const FR_BACK = v3(0, 0, -2.75);               // the friend behind you
const FR_BG = v3(-5.2, 0, -10.8);              // where he clowns about (screen right of you, by the house)

// ---- the rig's state at t ----
// theta: the pin's angle; the crank by hand (speeding up, then flagging), still while the motor goes on, then the motor's whirr
function crankTheta(t) {
  const a = (x) => { // the integral of the hand-crank's speed (rev/s) from T.crank[0]
    const s = (u) => (u < 14.4 ? 0.9 * (u - 13.9) ** 2 / 0.5 : 0.225 + 1.8 * (u - 14.4));
    const x1 = Math.min(x, 19.5), base = s(Math.max(13.9, x1));
    if (x <= 19.5) return base;
    // flagging: 1.8 rev/s down to 0 over 19.5..22.25 (with a hitch each turn)
    const u = Math.min(x, 22.25) - 19.5, D = 2.75; return base + 1.8 * (u - u * u / (2 * D));
  };
  const rev = t < T.crank[0] ? 0 : a(t);
  let th = -Math.PI / 2 + rev * Math.PI * 2;
  if (t > T.motorOn) { const u = t - T.motorOn, sp = 6.2; th += Math.PI * 2 * sp * (u - 0.12 * (1 - Math.exp(-u / 0.12))); }
  return th;
}
// the head on the stick at t
const headAt = (t) => (t < T.heads[0] ? 'ball' : t < T.heads[1] ? 'fork' : t < T.heads[2] ? 'disc' : t < T.bullet ? 'disc' : 'bullet');

// ---- you ----
function sitYou(c) {
  for (const s of [0, 1]) { c.legs[s].rotation.set(-1.42, 0, 0.1 * c.sx[s] * -1); c.knee[s].rotation.x = 1.28; }
  c.hips.position.y = c.hipY;
  c.root.position.set(SEAT.x, W.sitY, SEAT.z - 0.35);
}
// the rig's world frame at t (on your right thigh; lifted to your neck for the "too big" and the bullet)
function rigFrame(t) {
  const lap = new THREE.Matrix4().compose(W.D, new THREE.Quaternion(), v3(SC, SC, SC));
  const neck = t > T.liftB[0] ? W.neckBullet : W.neckBall;
  let k = 0;
  if (t > T.lift[0] && t < T.down[1]) k = easeInOut(arc(t, T.lift[0], T.lift[1])) * (1 - easeInOut(arc(t, T.down[0], T.down[1])));
  if (t > T.liftB[0]) k = easeInOut(arc(t, T.liftB[0], T.liftB[1]));
  const pa = v3(), qa = new THREE.Quaternion(), sa = v3(), pb = v3(), qb = new THREE.Quaternion(), sb = v3();
  lap.decompose(pa, qa, sa); neck.decompose(pb, qb, sb);
  // the bonk: you shove it at the spot; the ball stops against your head and shoulder and bounces back (the motor pumps it too)
  if (t > T.bonk[0] && t < T.bonk[1]) { const u = (t - T.bonk[0]) / 0.5, ph = u - Math.floor(u); pb.addScaledVector(W.neckIn, -0.35 * Math.sin(Math.PI * ph) ** 2); }
  return new THREE.Matrix4().compose(pa.lerp(pb, k), qa.slerp(qb, k), v3(SC, SC, SC));
}
function poseRig(t, tq) {
  const R = W.rig, M = rigFrame(t);
  R.root.matrixAutoUpdate = false; R.root.matrix.copy(M); R.root.updateMatrixWorld(true);
  const boardOn = tq >= T.board[0];
  R.board.visible = boardOn;
  // the board: slides in from your left hand side, then sits on the thigh
  if (boardOn && t < T.board[1]) { const u = easeOut(arc(t, T.board[0], T.board[1])); R.board.position.set(lerp(-2.4 * W.RX, 0, u), lerp(1.6, 0, u), lerp(-0.6, 0, u)); R.board.rotation.set(0, lerp(-0.9, 0, u), lerp(0.5, 0, u)); }
  else { R.board.position.set(0, 0, 0); R.board.rotation.set(0, 0, 0); }
  const th = crankTheta(t);
  R.wheel.rotation.z = th; R.crank.rotation.z = th;
  // the motor: slides onto the back of the axle (the crank stays under it)
  const mOn = tq >= T.motorIn[0];
  R.motor.visible = mOn;
  if (mOn) { const u = easeInOut(arc(t, T.motorIn[0] + 0.35, T.motorClick)); R.motor.position.set(lerp(0.9, 0, u), RIG.AX + lerp(-0.5, 0, u), lerp(-1.1, -RIG.BT / 2 - 0.04, u)); R.motor.rotation.set(0, 0, 0); R.motorFan.rotation.z = t > T.motorOn ? th * 1.0 : 0; }
  R.crank.visible = !(tq >= T.motorClick);
  // the stick: in your hand alone, then on the pin
  const S = R.stick; let len, d, top;
  for (const k of Object.keys(R.heads)) R.heads[k].visible = false;
  const hd = headAt(tq); const head = R.heads[hd];
  if (tq < T.board[0] + 0.45) {
    // the long stick (D frame): the ball rolls along the thigh; the top tilts back toward your hand
    const rub = t > T.rub[0] ? rubAt(t) : 0;
    const ball = v3(0, RIG.BR, 0.15 + rub);
    d = v3(0.4 * W.RX, -0.6, -0.7).normalize(); len = RIG.STICK;
    top = ball.clone().addScaledVector(d, -(len + RIG.BR));
    if (t < T.rub[0]) {   // grabbed, the ball pushed on, lowered onto the thigh
      const hand = W.youHandL(t);   // world, the stick goes where your hands are
      const inv = R.root.matrixWorld.clone().invert(); const hl = hand.clone().applyMatrix4(inv);
      const hr = W.youHandR(t).applyMatrix4(inv);
      top = hr; d = hl.clone().sub(hr).normalize(); len = RIG.STICK;
      if (t < T.grab[0]) d = v3(0.15, -1, 0.1).normalize();
    }
    if (t > T.board[0]) { const u = easeInOut(arc(t, T.board[0], T.board[0] + 0.45)); const sl = slider(th); top.lerp(sl.P, u); d.lerp(sl.d, u).normalize(); len = lerp(len, RIG.L, u); }
  } else { const sl = slider(th); top = sl.P; d = sl.d; len = RIG.L; }
  // the head pressed: the ball squashes a little against the thigh at the bottom of its stroke
  S.position.copy(top); S.quaternion.setFromUnitVectors(v3(0, -1, 0), d);
  R.stickMesh.scale.y = len; R.stickMesh.position.y = -len / 2; R.ferrule.position.y = -len;
  head.visible = true;
  head.position.set(0, -len - (hd === 'ball' ? RIG.BR - 0.02 : 0.02), 0);
  if (tq < T.attach) { S.updateMatrixWorld(true); head.position.copy(S.worldToLocal(W.youHandL(t).add(v3(0, 0.12, 0.1)))); }   // the ball in your left hand until it goes on
  // the swap: each new head pops on
  const ps = [T.heads[0], T.heads[1], T.heads[2], T.bullet].reduce((p, h) => (t >= h ? h : p), -9);
  const sc = ps > 0 ? Math.max(0.05, pop(t - ps, 0.12, 1.25)) : 1; head.scale.setScalar(sc);
  if (hd === 'ball' && t > T.rub[0]) { const sq = clamp((RIG.BR * SC + 0.04 - W.ballYAbove(t)) / 0.08, 0, 1) * 0.12; head.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5); }
  // the tray of heads on the ottoman (left of you) from the attachments on
  R.tray.visible = tq >= T.down[0];
}
const rubAt = (t) => { const amp = t < 7.5 ? 0.3 : lerp(0.3, 0.1, arc(t, 7.5, 10.6)), f = t < 7.5 ? 1.5 : lerp(1.5, 0.55, arc(t, 7.5, 10.6)); return amp * Math.sin((t - T.rub[0]) * Math.PI * 2 * f) * (1 - smooth(10.6, 11.2, t)); };

function poseYou(t, tq) {
  const c = W.you; rs(c); sitYou(c);
  let fc = 'neutral', closed = false, look = null;
  c.torso.rotation.x = 0.06;
  const RS = W.rs, LS = 1 - RS;   // your right / left arm
  // A: the massage (shoulders hunched up, head lolling a little)
  if (t < T.leave[0]) {
    const k = 1 - smooth(T.tired[0], T.tired[0] + 0.4, t);
    c.neck.rotation.x = -0.18 * k + 0.05 * Math.sin(t * 3.1) * k; c.neck.rotation.z = 0.12 * Math.sin(t * 1.7) * k;
    for (const s of [0, 1]) { c.arms[s].rotation.set(0.05, 0, 0.06 * c.sx[s]); c.elbow[s].rotation.x = -0.35; }
    fc = t < T.tired[0] ? 'sleepy' : 'skeptic'; closed = t < T.tired[0];
    look = t > T.tired[0] + 0.3 ? Hd(W.fr) : null;
  }
  // hands rest on the thighs unless busy
  const restHand = (s) => { const kp = c.knee[s].getWorldPosition(v3()), hp = c.legs[s].getWorldPosition(v3()); return lp3(hp, kp, 0.72).add(v3(0, 0.55, 0.1)); };
  c.root.updateMatrixWorld(true);
  if (t >= T.leave[0]) {
    // B: grab the stick (right) and the ball (left), push it on, rub
    const rh = t < T.board[0] + 0.45 ? W.stickTop(t) : null;
    if (t < T.rub[0]) {
      reach(c, RS, W.youHandR(t), v3(0.4, -1, 0.3)); reach(c, LS, W.youHandL(t), v3(-0.4, -1, 0.3));
      fc = t < T.attach ? 'focused' : 'happy';
      look = W.youHandL(t);
    } else if (t < T.board[0]) {
      reach(c, RS, rh, v3(0.5, -0.6, 0.2)); reach(c, LS, restHand(LS), v3(-0.3, -1, 0.3), 1);
      fc = t < T.clever[0] - 0.15 ? 'happy' : t < T.clever[1] + 0.3 ? 'smug' : t < 9.6 ? 'neutral' : 'sleepy';
      closed = t > 5.8 && t < 6.7;
      look = t > T.clever[0] - 0.2 && t < T.clever[1] + 0.2 ? W.camPos : W.ballW();
      if (t > 9.0) { c.torso.rotation.x = 0.06 + 0.1 * smooth(9.0, 10.0, t); }
    } else {
      // C: the board (left hand brings it, then steadies its top); the right hand on the crank / the stick / the motor
      const bt = W.rigPt(v3(-W.RX * (RIG.BW / 2 + 0.06), 0.42, 0.0));
      const brought = t < T.board[1] ? lp3(restHand(LS).add(v3(0, 0.4, 0)), bt, easeOut(arc(t, T.board[0] - 0.2, T.board[1]))) : bt;
      // the left hand: the board's left edge; for the lift both hands on the board's sides
      let lh = brought, rh2;
      if (t < T.pin + 0.25) { const pp = slider(crankTheta(t)).P; rh2 = W.rigPt(v3(pp.x + W.RX * lerp(0.75, 0.3, smooth(T.pin - 0.4, T.pin, t)), pp.y - 0.15, RIG.SZ + 0.12)); }
      else if (t < T.slow[1] + 0.1) { R2.setFromMatrixPosition(W.rig.knob.matrixWorld); rh2 = R2.clone(); }
      else if (t < T.motorIn[0] + 0.35) rh2 = restHand(RS);
      else if (t < T.motorClick + 0.25) { W.rig.motor.updateMatrixWorld(true); rh2 = W.rig.motor.localToWorld(v3(0, -0.24, -0.4)); }
      else rh2 = W.rigPt(v3(W.RX * (RIG.BW / 2 + 0.03), RIG.BH * 0.45, 0));
      // the swap: the left hand fetches each head from the tray and pushes it on
      if (t > T.down[1] && t < T.bullet + 0.2) {
        const hs = [T.heads[0], T.heads[1], T.heads[2], T.bullet]; let i = hs.findIndex((h) => t < h); if (i < 0) i = 3;
        const h0 = i ? hs[i - 1] : T.down[1], h1 = hs[i], u = arc(t, h0, h1);
        const tray = W.trayPt(i), tip = W.headW();
        lh = u < 0.5 ? lp3(tip, tray, easeInOut(u * 2)) : lp3(tray, tip, easeInOut((u - 0.5) * 2));
      }
      if (t > T.lift[0] && t < T.down[1] || t > T.liftB[0]) lh = W.rigPt(v3(-W.RX * (RIG.BW / 2 + 0.03), RIG.BH * 0.5, 0));
      reach(c, LS, lh, v3(-0.6, -0.6, -0.2)); reach(c, RS, rh2, v3(0.6, -0.7, -0.1));
      fc = t < T.pin + 0.3 ? 'focused' : t < 15.2 ? 'happy' : t < T.genius[0] - 0.4 ? 'happy' : t < T.genius[1] + 0.2 ? 'gasp' : t < T.slow[0] + 0.6 ? 'happy' : t < T.slow[1] ? 'sleepy' : t < T.motorOn ? 'focused' : t < T.lift[0] ? 'grin' : t < T.down[1] ? 'angry' : t < T.bullet + 0.4 ? 'focused' : t < T.bliss ? 'happy' : 'gasp';
      closed = t > T.bliss + 0.2;
      look = t < T.pin + 0.4 ? W.rigPt(v3(0, RIG.AX, RIG.SZ)) : t < T.genius[0] - 0.4 ? W.ballW() : t < T.genius[1] + 0.2 ? W.camPos : t < T.slow[1] ? W.ballW() : t < T.lift[0] ? W.rigPt(v3(0, RIG.AX, -0.3)) : t < T.down[1] ? W.rigPt(v3(0, 0.4, RIG.SZ)) : t < T.bliss ? W.headW() : null;
      if (t > T.slow[0]) c.torso.rotation.x = 0.06 + 0.12 * bump(t, T.slow[0], T.slow[1] + 0.3);
      if (t > T.bliss) { const k = smooth(T.bliss, T.bliss + 0.5, t); c.neck.rotation.x = -0.35 * k; c.neck.rotation.z = 0.18 * k; c.torso.rotation.x = 0.06 - 0.1 * k; }
    }
  }
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.85, 1.1);
  if (t > T.bliss) { const k = smooth(T.bliss, T.bliss + 0.5, t); c.neck.rotation.x = -0.35 * k + 0.03 * Math.sin(t * 40) * k; c.neck.rotation.y = 0; }
  // the head shakes with the motor while the bullet works
  face(c, fc, t, 0.25, { closed });
  // the colour-mono kept objects
}
const R2 = v3();

// ---- the friend ----
function poseFr(t) {
  const c = W.fr; rs(c); c.root.visible = true;
  let fc = 'happy', closed = false, look = null;
  const at = (p, yaw) => { c.root.position.set(p.x, p.y || 0, p.z); c.root.rotation.y = yaw; };
  if (t < T.leave[0]) {
    at(FR_BACK, 0); c.hips.position.y = c.hipY;
    const k = 1 - smooth(T.tired[0], T.tired[0] + 0.35, t);
    // kneading: both hands on your shoulders
    for (const s of [0, 1]) {
      const sh = W.yourShoulder(s);
      const kn = v3(0, 0.12 * Math.max(0, Math.sin(t * 7.5 + s * Math.PI)), 0.05 * Math.sin(t * 7.5 + s * Math.PI));
      if (k > 0.01) reach(c, s, sh.add(kn), v3(0.4 * c.sx[s], -0.8, -0.6), k);
    }
    c.torso.rotation.x = 0.22 * k;
    // tired: he stretches his back, a big yawn, a hand to his forehead
    const st = bump(t, T.tired[0] + 0.2, T.tired[1] + 0.2);
    if (t > T.tired[0]) { c.torso.rotation.x = 0.22 * k - 0.28 * st; for (const s of [0, 1]) { c.arms[s].rotation.set(-2.6 * st, 0, (0.3 + 0.2 * st) * c.sx[s]); c.elbow[s].rotation.x = -0.9 * st; } }
    if (t > 2.75) { const h = Hd(c); reach(c, W.frRS, h.add(v3(0.0, 0.05, 0.55)), v3(1, 0.2, 0), smooth(2.75, 3.0, t)); }
    fc = t < T.tired[0] ? 'happy' : t < 2.7 ? 'pain' : 'sleepy'; closed = t > 2.4 && t < 2.75;
    look = t < T.tired[0] ? Hd(W.you) : null;
  } else if (t < T.frHand[0]) {
    // walks off to the house side, turns, stretches and bends (side bends, arms up)
    const u = arc(t, T.leave[0], T.leave[1]), p = lp3(FR_BACK, FR_BG, easeInOut(u));
    const yaw = u < 1 ? yawTo(FR_BACK, FR_BG) * (1 - smooth(0.85, 1, u)) + 0.25 * smooth(0.85, 1, u) : 0.25;
    at(p, yaw);
    legs(c, (t - T.leave[0]) * 9, u > 0 && u < 1 ? 0.5 : 0);
    if (u > 0 && u < 1) for (const s of [0, 1]) c.arms[s].rotation.set(Math.sin((t - T.leave[0]) * 9 + s * Math.PI) * 0.45, 0, 0.1 * c.sx[s]);
    if (t > T.leave[1]) {   // stretching: arms up, side bends; then hands on hips, lunges
      const a = t - T.leave[1];
      if (t < 9.4) { for (const s of [0, 1]) { c.arms[s].rotation.set(-2.9, 0, 0.15 * c.sx[s]); c.elbow[s].rotation.x = -0.2; } c.torso.rotation.z = 0.38 * Math.sin(a * 2.4); }
      else { const ph = (t - 9.4) * 2.2; c.torso.rotation.x = 0.45 * Math.max(0, Math.sin(ph)); for (const s of [0, 1]) { c.arms[s].rotation.set(-1.5 * Math.max(0, Math.sin(ph)), 0, 0.2 * c.sx[s]); } }
    }
    fc = t < T.leave[1] ? 'sleepy' : 'happy'; look = u >= 1 ? Hd(W.you) : null;
  } else if (t < T.frJump[0]) {
    // the handstand: he kicks up (12.3-12.9), walks on his hands, comes down (22.4)
    at(FR_BG, 0.25);
    const up = smooth(T.frHand[0], T.frHand[0] + 0.55, t) * (1 - smooth(T.frHand[1], T.frHand[1] + 0.5, t));
    const hy = c.hipY * c.q;
    // flip about the hands: the body rotates by pi around x through a point at shoulder height (the hands on the lawn)
    const ang = Math.PI * up;
    const sh = (c.hipY + 2.0) * c.q;     // shoulder height above the feet, roughly
    c.root.rotation.x = ang;
    const lift = up > 0.5 ? (sh + 0.05) * (1 - Math.cos(ang)) / 2 + c.J.ua * c.q * 1.2 * smooth(0.5, 1, up) : (sh) * (1 - Math.cos(ang)) / 2;
    c.root.position.y = lift; c.root.position.z = FR_BG.z - Math.sin(ang) * sh * 0.5;
    const walk = Math.sin((t - T.frHand[0]) * 4) * up;
    for (const s of [0, 1]) { c.arms[s].rotation.set(-3.0 * up + 0.25 * walk * (s ? 1 : -1), 0, 0.12 * c.sx[s]); c.legs[s].rotation.x = 0.2 * Math.sin((t - T.frHand[0]) * 3 + s) * up; c.knee[s].rotation.x = 0.4 * up * (s ? 1 : 0.2); }
    c.root.position.x = FR_BG.x + 0.6 * Math.sin((t - T.frHand[0]) * 0.8) * up;
    fc = up > 0.3 ? 'grin' : 'happy'; void hy;
  } else if (t < T.frJump2[0]) {
    // the huge jump: a crouch, launch, arms out, land
    at(FR_BG, 0.25);
    const u = arc(t, T.frJump[0] + 0.25, T.frJump[1]);
    const crouch = bump(t, T.frJump[0], T.frJump[0] + 0.3) + bump(t, T.frJump[1], T.frJump[1] + 0.3);
    legs(c, 0, 0, 0.6 * crouch);
    c.root.position.y = 13 * Math.sin(Math.PI * u) * (u > 0 && u < 1 ? 1 : 0);
    if (u > 0 && u < 1) for (const s of [0, 1]) { c.arms[s].rotation.set(-0.2, 0, 1.45 * c.sx[s]); c.legs[s].rotation.x = -0.4 * (s ? 1 : -0.3); c.knee[s].rotation.x = 0.6 * (s ? 1 : 0.3); }
    else if (t > T.frJump[1] + 0.3) for (const s of [0, 1]) c.arms[s].rotation.set(0, 0, 1.4 * c.sx[s]);   // a T pose, admiring himself
    fc = u > 0 && u < 1 ? 'laugh' : 'smug';
  } else {
    at(FR_BG, 0.25);
    const u = arc(t, T.frJump2[0] + 0.2, T.frJump2[1] + 0.6);
    legs(c, 0, 0, 0.6 * bump(t, T.frJump2[0], T.frJump2[0] + 0.25));
    c.root.position.y = 16 * Math.sin(Math.PI * u) * (u > 0 && u < 1 ? 1 : 0);
    if (u > 0) for (const s of [0, 1]) { c.arms[s].rotation.set(-2.9, 0, 0.35 * c.sx[s]); c.legs[s].rotation.x = 0.15; }
    fc = 'laugh';
  }
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.55, { closed });
}

// ---- toy_fan_tv: a cameo over the fence (peeks up, waves, ducks) ----
function poseToy(t) {
  const c = W.toy; rs(c);
  const on = t > 19.3 && t < 22.6; c.root.visible = on; if (!on) return;
  const up = smooth(19.3, 19.7, t) * (1 - smooth(22.1, 22.55, t));
  c.root.position.set(2.9, -1.2 + 4.2 * up, FENCE_Z - 0.9);   // on a ladder behind the fence (6.4 tall): head and waving arm over it c.root.rotation.y = -0.15;
  c.arms[W.toyRS].rotation.set(-2.7, 0, (0.4 + 0.35 * Math.sin(t * 9)) * c.sx[W.toyRS]);
  face(c, 'grin', t, 0.4);
}

// ---- effects (pure in t) ----
function fx(t, tq) {
  const sl = [];
  const emit = (t0, t1, rate, fn, life = 4) => { const a = Math.max(t0, t - life), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) sl.push(s); } };
  // steam off the cooling towers (always)
  W.towers.forEach((tp, j) => emit(-14, T.end, 2.0, (t0, k) => ({ t0, pos: tp.clone().add(v3((R1(k + j * 50) - 0.5) * 26, 0, (R1(k + 7 + j * 50) - 0.5) * 26)), vel: v3(5, 16, 1), rise: 4, size: 38 + R1(k + 3) * 18, grow: 2.2, dur: 10, color: '#f6f5f2', alpha: 0.8 }), 10.5));
  // a puff of lawn dust where the friend lands (the handstand kick, the jumps)
  for (const [tt, n] of [[T.frHand[0] + 0.5, 10], [T.frJump[1], 16], [T.frJump[0] + 0.25, 8], [T.frHand[1] + 0.5, 8]]) for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2; sl.push({ t0: tt, pos: FR_BG.clone().add(v3(Math.cos(a) * 0.8, 0.3, Math.sin(a) * 0.8)), vel: v3(Math.cos(a) * 3, 0.9, Math.sin(a) * 3), size: 0.9, grow: 2.2, dur: 0.8, color: '#a8b98a', alpha: 0.4 }); }
  // the motor's first spin: a little puff of dust off the board
  for (let j = 0; j < 10; j++) { const a = j / 10 * Math.PI * 2; sl.push({ t0: T.motorOn, pos: W.rigPt(v3(0, RIG.AX, -0.4)).add(v3(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0)), vel: v3(Math.cos(a) * 1.6, Math.sin(a) * 1.6 + 0.4, -0.5), size: 0.35, grow: 2.4, dur: 0.6, color: '#d9d4c8', alpha: 0.4 }); }
  W.smoke.set(t, sl);
  void tq;
}

// ---- the VFX layer: the impact frame (the motor kicks in), focus lines, sparkles, the whirr ring ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60), at = W.rigPt(v3(0, RIG.AX, 0.1));
  for (const e of IMPACT) if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, at, cam); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); K.setImpactTargetWorldPos(W.impact, p, cam); } };
  sw(T.motorOn + 1 / 60, 0.4, 0.025, at);
  im.uChroma.value = 0;
  const afx = { focus: 0, streak: 0, impact: 0 };
  if (t > T.motorOn && t < T.motorOn + 0.6) Object.assign(afx, { focus: 0.7 * (1 - (t - T.motorOn) / 0.6), color: 'rgba(255,255,255,0.45)', cx: 0.5, cy: 0.5, inner: 0.6 });
  if (t > T.genius[0] && t < T.genius[1]) Object.assign(afx, { focus: 0.45, color: 'rgba(255,255,255,0.38)', cx: 0.5, cy: 0.55, inner: 0.64 });
  if (t > T.bliss + 0.2) Object.assign(afx, { focus: 0.3 + 0.08 * Math.sin(t * 30), color: 'rgba(255,236,250,0.32)', cx: 0.5, cy: 0.52, inner: 0.7 });
  if (t > T.frJump[0] + 0.25 && t < T.frJump[0] + 0.7) Object.assign(afx, { streak: 0.3, angle: Math.PI / 2, streakColor: 'rgba(255,255,255,0.22)' });
  W.afx.set(t, afx);
  // sparkles: the "Clever!" and "Genius!" glints around the rig (starGlint sprites, pure in t)
  const gl = W.glints; gl.forEach((s) => { s.visible = false; });
  const spark = (t0, t1, centre, n, rad) => { if (t < t0 || t > t1) return; for (let i = 0; i < n; i++) { const s = gl[(i + Math.round(t0 * 7)) % gl.length]; const ph = (t - t0) * (1.6 + R1(i) * 1.2) + R1(i + 9); const life = ph - Math.floor(ph); const a = R1(i + 3) * 6.28 + (t - t0) * 0.8;
    s.visible = true; s.position.copy(centre).add(v3(Math.cos(a) * rad * (0.5 + R1(i + 5)), (R1(i + 7) - 0.3) * rad * 1.4 + life * 0.4, Math.sin(a) * rad * 0.5)); const sz = 0.38 * Math.sin(Math.PI * life) * (0.7 + R1(i + 1) * 0.6); s.scale.set(sz, sz, 1); s.material.rotation = a * 2; } };
  spark(T.clever[0], T.clever[1] + 0.35, W.ballW().add(v3(0, 0.6, 0)), 6, 0.9);
  spark(T.genius[0], T.genius[1] + 0.35, W.rigPt(v3(0, RIG.AX * 0.8, 0.2)), 10, 1.3);
  // the whirr ring: a vortex disc on the wheel's face for the motor's first second (additive, it fades with uOpacity)
  const wr = W.whirr; const wa = t - T.motorOn; wr.visible = wa > 0 && wa < 1.1;
  if (wr.visible) { W.rig.wheel.updateMatrixWorld(true); wr.position.copy(W.rig.wheel.localToWorld(v3(0, 0, 0.09))); wr.quaternion.copy(W.rig.wheel.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.PI / 2)); wr.material.uniforms.uTime.value = t * 3; wr.material.uniforms.uOpacity.value = 0.85 * K.pulseEnvelope(clamp(wa / 1.1), 0.08, 0.5); wr.scale.setScalar(0.17 + 0.04 * wa); }
  W.motes.position.set(0, 0, 0);
  W.moteT(t);
}

// ---- shots (9:16; the vertical first: medium framings, the action inside the frame) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const C = () => W.chest, HD = () => W.headPos, DV = () => W.D;
  // 0-3.4: the massage: a medium two-shot from front-left, easing in
  add('massage', 0, (u) => ({ pos: C().clone().add(v3(3.6 - u * 0.8, 3.4 - u * 0.3, 11.5 - u * 1.4)), look: C().clone().add(v3(0, 1.6, -1.3)), fov: 54 }));
  // 3.4-4.75: he wanders off, you grab the stick and the ball
  add('grab', T.leave[0], (u) => ({ pos: C().clone().add(v3(-2.8 + u * 0.6, 0.6, 9.4 - u * 0.4)), look: C().clone().add(v3(-0.6, -0.4, -1.0)), fov: 54 }));
  // 4.75-5.5: the ball on the stick (a close insert)
  add('attach', 4.75, (u) => ({ pos: W.handMid.clone().add(v3(1.7 - u * 0.3, 1.1, 5.4 - u * 0.4)), look: W.handMid.clone().add(v3(0, 0.5, 0)), fov: 48 }));
  // 5.5-6.9: rubbing the thigh (medium, low)
  add('rub', 5.5, (u) => ({ pos: C().clone().add(v3(2.6 - u * 0.5, -0.9, 8.6)), look: C().clone().add(v3(-0.4, -0.9, 0)), fov: 54 }));
  // 6.9-7.5: "Clever!" (chest up, the stick in frame)
  add('clever', T.clever[0] - 0.06, (u) => ({ pos: HD().clone().add(v3(1.2, -0.3, 6.6 - u * 0.4)), look: HD().clone().add(v3(-0.2, -1.2, 0)), fov: 50 }));
  // 7.5-11.3: rubbing slows, tired; the friend stretching beyond (wide, full body)
  add('tired', 7.48, (u) => ({ pos: C().clone().add(v3(-1.0 + u * 1.4, 0.6, 12.5 - u * 1.2)), look: C().clone().add(v3(-1.4, -0.4, -2)), fov: 54 }));
  // 11.3-13.9: the board comes, the pin: a side three-quarter close
  add('board', T.board[0] - 0.1, (u) => ({ pos: DV().clone().add(v3(W.RX * (1.6 - u * 0.4), 3.0, 5.4 - u * 0.4)), look: DV().clone().add(v3(0, 0.9, 0)), fov: 50 }));
  // 13.9-15.3: cranking (medium, the friend kicks up into a handstand beyond)
  add('crank', T.crank[0], (u) => ({ pos: C().clone().add(v3(2.2 - u * 0.6, 0.2, 10.5)), look: C().clone().add(v3(-0.9, -0.6, -1.2)), fov: 54 }));
  // 15.3-18.4: pushes and pulls: low front on the rig
  add('pump', 15.3, (u) => ({ pos: DV().clone().add(v3(0.9 - u * 0.4, 0.5, 5.4 - u * 0.5)), look: DV().clone().add(v3(0.4, 1.4, 0)), fov: 52 }));
  // 18.4-19.5: "Genius!"
  add('genius', T.genius[0] - 0.1, (u) => ({ pos: HD().clone().add(v3(1.4, -0.8, 6.2 - u * 0.5)), look: HD().clone().add(v3(-0.4, -1.4, 0)), fov: 50 }));
  // 19.5-22.3: the arm tires (medium; the friend on his hands, toy_fan_tv over the fence)
  add('slow', T.slow[0], (u) => ({ pos: C().clone().add(v3(1.8 - u * 0.8, 0.9, 12.0 - u * 0.6)), look: C().clone().add(v3(-1.2, 0.3, -2)), fov: 56 }));
  // 22.3-25.5: the motor slides on (close, from behind your right side), it whirs
  add('motor', T.slow[1], (u) => ({ pos: DV().clone().add(v3(W.RX * (2.6 - u * 0.3), 1.9, 4.4 - u * 0.3)), look: DV().clone().add(v3(0, 1.1, -0.6)), fov: 50 }));
  add('whirr', 25.0, (u) => ({ pos: C().clone().add(v3(0.6, 0.4, 10.0 - u * 0.4)), look: C().clone().add(v3(-0.5, -0.3, -1)), fov: 54 }));
  // 25.5-27.8: too big for the tight spot (chest up; the friend's jump beyond)
  add('toobig', T.lift[0], (u) => ({ pos: C().clone().add(v3(W.RX * (2.6 - u * 0.4), 2.6, 7.0 - u * 0.6)), look: C().clone().add(v3(W.RX * 0.2, -0.6, 0)), fov: 52 }));
  // 27.8-30.4: the heads (medium on the lap and the tray)
  add('heads', T.down[0], (u) => ({ pos: C().clone().add(v3(1.6 - u * 0.4, 0.6, 8.6 - u * 0.5)), look: C().clone().add(v3(-0.4, -1.0, 0)), fov: 52 }));
  // 30.4-31.3: the bullet goes in (low close)
  add('bullet', T.liftB[0] + 0.05, (u) => ({ pos: C().clone().add(v3(W.RX * (2.2 - u * 0.3), 2.3, 6.4 - u * 0.5)), look: C().clone().add(v3(W.RX * 0.1, -0.8, 0)), fov: 52 }));
  // 31.3-end: "rubbed all day!" (the face, close)
  add('bliss', 31.3, (u) => ({ pos: HD().clone().add(v3(-W.RX * (1.4 + u * 0.15), 0.5, 4.4 - u * 0.5)), look: HD().clone().add(v3(0, -0.7, 0)), fov: 50 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.clever[0] && t < T.clever[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.rig.stick], keepSat: 1.35 });
  if (t >= T.genius[0] && t < T.genius[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.rig.root], keepSat: 1.35 });
  return cm.set({ mono: 0 });
}

function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.camPos = sh.pos.clone();
  // you first (the rig rides your thigh), then the rig, then your hands on it, then the friend (his hands on your shoulders)
  poseYou0(t);
  poseRig(t, tq);
  poseYou(t, tq);
  poseRig(t, tq);
  poseFr(t); poseToy(t);
  W.scene.updateMatrixWorld(true);
  W.handMid = lp3(handAt(W.you, 0), handAt(W.you, 1), 0.5);
  sh = shotAt(W.shots, t);
  fx(t, tq);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam);
  colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const buzz = t > T.motorOn ? 0.05 : 0;
  const shake = Math.max(sk(T.motorOn, 0.35, 0.45), buzz);
  frame(ctx, t, sh, { steady: false, shake, flash: 0, shadowSpan: ['tired', 'slow', 'whirr', 'toobig', 'crank', 'massage'].includes(sh.name) ? 26 : 16, capT: t });
  return sh.name;
}
// the seated body only (no arms), so the rig frame and the shoulder points are known before the arms reach
function poseYou0(t) { const c = W.you; rs(c); sitYou(c); c.torso.rotation.x = 0.06; c.root.updateMatrixWorld(true); void t; }

export async function setup() {
  ctx = await initStage('ep877', { look: 'pro', avatars: [YOU, FR, TOY] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.05; camera.updateProjectionMatrix();
  // the reference's captions: sentence case, white, a black outline, a little below the middle
  Object.assign(ctx.cap.style, { fontSize: '76px', top: '1120px', webkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.45)', letterSpacing: '-0.5px', fontWeight: '900' });
  ctx.capFade = false;   // captions pop word to word, no opacity ramp
  await loadAlti(['neutral', 'happy', 'smug', 'sleepy', 'pain', 'grin', 'gasp', 'focused', 'skeptic', 'angry', 'laugh', 'blink']);
  // the yard
  const yd = backyard(scene); W.towers = yd.towers;
  await loadPF(['backyard-garden-shed-38d79f', 'broadleaf-oak-997c22', 'flower-bed-708e73', 'roll-out-wheelie-bin-3b540e', 'potted-shrub-43bd21', 'grass-tuft-62e90c'].map((id) => id)).catch((e) => console.warn('ep877 pf', String(e)));
  W.ott = ottoman(); W.ott.position.copy(SEAT).add(v3(0, 0, -0.74)); scene.add(W.ott); if (Q.get('noott')) W.ott.visible = false;   // your knees just past its front edge, the shins hang free
  // Animal Crossing yard furniture (the BBQ, a bucket, a kiddie pool, the clothesline, firewood, a hand cart)
  const put = async (id, h, x, y, z, ry = 0) => { try { const o = await loadProp(id, { height: h }); o.rotation.y = ry; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); o.position.set(x - (b.min.x + b.max.x) / 2, y - b.min.y, z - (b.min.z + b.max.z) / 2); scene.add(o); return o; } catch (e) { console.warn('ep877 prop', id, String(e)); return null; } };
  await put('ftr_barbecuegrill', 3.6, 9.5, 0, -12.5, -0.5);
  await put('ftr_gardenpool', 1.2, 14, 0, -4, 0.3);
  await put('ftr_clothesline', 6.5, 4, 0, -14.5, 0);
  await put('ftr_bucket', 1.1, -3.8, 0, 2.8, 0.6);
  await put('ftr_firewood', 2.0, -10.6, 0, -14.6, 0.2);
  await put('ftr_handcart', 2.6, 18, 0, -12, -0.8);
  await put('ftr_ball', 0.9, 7.2, 0, -6.5, 0);
  // the Polyfork garden bits (placed if they loaded)
  const tryPf = (id, o) => { try { const m = pf(id, o); scene.add(m); return m; } catch { return null; } };
  tryPf('backyard-garden-shed-38d79f', { x: 22, z: -11, ry: -Math.PI / 2 + 0.2, s: 1.0 });
  for (const [x, z, s] of [[-24, -24, 1.0], [30, -26, 1.2], [12, -30, 1.0], [-4, -32, 1.1]]) tryPf('broadleaf-oak-997c22', { x, z, s, ry: x });
  for (const [x, z] of [[-9, -15.2], [1.5, -15.4], [-5, -15.3]]) tryPf('flower-bed-708e73', { x, z, s: 1.0, ry: 0 });
  tryPf('roll-out-wheelie-bin-3b540e', { x: HOUSE_X + 1.6, z: -9, ry: Math.PI / 2, s: 1.0 });
  tryPf('potted-shrub-43bd21', { x: HOUSE_X + 1.4, z: 5.5, s: 1.1 });
  // easter eggs on the house wall: the two song-cover posters and a TOY FAN TV card (small, background)
  { const tl = new THREE.TextureLoader();
    const poster = (src, w, h, x, y, z) => { const tx = tl.load(src); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.55 })); m.position.set(x, y, z); m.rotation.y = Math.PI / 2; m.castShadow = false; m.receiveShadow = true; scene.add(m); return m; };
    poster('/web/assets/eggs/llamacorn.jpg', 1.6, 1.6, HOUSE_X + 0.04, 4.0, -6.5);
    poster('/web/assets/eggs/roblox_song.jpg', 1.6, 1.6, HOUSE_X + 0.04, 4.0, -4.4);
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#ff3b5c'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fff'; x.font = '900 92px sans-serif'; x.textAlign = 'center'; x.fillText('TOY FAN', 256, 118); x.fillText('TV', 256, 222);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const card = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 })); card.position.set(HOUSE_X + 0.04, 2.4, -5.5); card.rotation.y = Math.PI / 2; scene.add(card); }
  // the cast
  U.skinGlow = 0.12;
  const mk = (av, skin, q) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); c.m = measure(c); return c; };
  W.you = mk(YOU, '#f0c49a', QS); W.fr = mk(FR, '#e8b892', QF); W.toy = mk(TOY, '#f0c49a', QS);
  U.skinGlow = 0.1;
  for (const ch of [W.you, W.fr, W.toy]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  const rightArm = (c) => (c.sx[0] < 0 ? 0 : 1);
  W.rs = rightArm(W.you); W.frRS = rightArm(W.fr); W.toyRS = rightArm(W.toy);
  // recolour: you in a white tee (short sleeves, bare forearms); the friend in a navy button shirt
  recolour(W.you, { shirt: '#f3f3ef', forearm: '#f2c9a2' });
  recolour(W.fr, { shirt: '#26355c', forearm: '#26355c' });
  // sitting: the seat of the hips on the ottoman's top
  { const c = W.you; rs(c); for (const s of [0, 1]) { c.legs[s].rotation.set(-1.42, 0, 0); c.knee[s].rotation.x = 1.28; } c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    // the lowest point of the torso / thighs (not the shins / feet)
    const b = new THREE.Box3(); c.torso.updateMatrixWorld(true); const skip = new Set(); c.knee.forEach((k) => k.traverse((o) => skip.add(o))); c.arms.forEach((a) => a.traverse((o) => skip.add(o)));
    c.root.traverse((o) => { if (o.isMesh && !skip.has(o)) b.expandByObject(o, true); });
    W.sitY = W.ott.userData.top - b.min.y - 0.012; }
  // the thigh's top under the rig (a ray down onto your right thigh at its middle)
  poseYou0(0);
  { const c = W.you, rl = 1 - W.rs === 0 ? 0 : 1; void rl;
    const lx = (o) => c.root.worldToLocal(o.getWorldPosition(v3())).x, ax = Math.sign(lx(c.arms[W.rs]));
    const leg = Math.sign(lx(c.legs[0])) === ax ? 0 : 1;   // your right leg: on your right arm's side
    W.RX = Math.sign(c.legs[leg].getWorldPosition(v3()).x - c.root.position.x) || 1;   // world x of your right
    W.rl = leg;
    const hp = c.legs[leg].getWorldPosition(v3()), kp = c.knee[leg].getWorldPosition(v3());
    const mid = lp3(hp, kp, 0.7); const rc = new THREE.Raycaster(mid.clone().add(v3(0, 5, 0)), v3(0, -1, 0)); const ms = []; c.legs[leg].traverse((o) => { if (o.isMesh) ms.push(o); });
    const hit = rc.intersectObjects(ms, false)[0]; W.D = hit ? hit.point.clone() : mid.clone().add(v3(0, 0.5, 0));
    W.thighDir = kp.clone().sub(hp).setY(0).normalize();
    console.warn('ep877 thigh', JSON.stringify({ D: W.D.toArray().map((x) => +x.toFixed(2)), hip: hp.toArray().map((x) => +x.toFixed(2)), knee: kp.toArray().map((x) => +x.toFixed(2)), sitY: +W.sitY.toFixed(2), legX: c.legs.map((l) => +l.getWorldPosition(v3()).x.toFixed(2)), rs: W.rs, sx: c.sx })); }
  // the neck frames: the rig tilted forward (the board in front of your chest), its stick aimed down and back at the tight spot
  // between your head and your left shoulder. The ball (at full stroke) stops short against head and shoulder; the bullet's tip
  // reaches the spot itself.
  { const c = W.you; poseYou0(0); c.root.updateMatrixWorld(true); const ls = 1 - W.rs;
    const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o, true); });
    const tb = new THREE.Box3(); c.torso.children.forEach((o) => { if (o.isMesh) tb.expandByObject(o, true); });
    const sx = Math.sign(c.arms[ls].getWorldPosition(v3()).x - c.root.position.x);
    const hx = sx > 0 ? hb.max.x : hb.min.x;
    // as in the reference: the rig held up in front of your chest, leaning back toward you, its stick aimed down at the tight
    // spot between your thighs; the ball is too big for it and bonks off, the bullet slips in.
    const C = W.D.clone().add(v3(-W.RX * 0.22, 0.05, 0.35));
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.18, 0, -W.RX * 0.6));
    const dIn = v3(0, -1, 0).applyQuaternion(q);
    W.neckIn = dIn; W.neckSpot = C;
    const sl = slider(-Math.PI / 2), ballL = sl.end.clone().addScaledVector(sl.d, RIG.BR - 0.02), tipL = sl.end.clone().addScaledVector(sl.d, 0.32);
    const frameAt = (local, target) => { const p = target.clone().sub(local.clone().multiplyScalar(SC).applyQuaternion(q)); return new THREE.Matrix4().compose(p, q, v3(SC, SC, SC)); };
    W.neckBall = frameAt(ballL, C.clone().addScaledVector(dIn, -(RIG.BR * SC + 0.08)));
    W.neckBullet = frameAt(tipL, C.clone().addScaledVector(dIn, -0.05));
    console.warn('ep877 neck', JSON.stringify({ C: C.toArray().map((x) => +x.toFixed(2)), head: [hb.min.x, hb.max.x].map((x) => +x.toFixed(2)), torsoTop: +tb.max.y.toFixed(2) })); }
  // world helpers
  W.rigPt = (p) => { W.rig.board.updateMatrixWorld(true); return W.rig.board.localToWorld(p.clone()); };
  W.headW = () => { const h = W.rig.heads[headAt(W.tq ?? 0)] || W.rig.heads.ball; h.updateMatrixWorld(true); return h.getWorldPosition(v3()); };
  W.ballW = () => { W.rig.heads.ball.updateMatrixWorld(true); return W.rig.heads.ball.getWorldPosition(v3()); };
  W.ballYAbove = (t) => { const b = W.ballW(); return b.y - W.D.y; };
  W.stickTop = () => { W.rig.stick.updateMatrixWorld(true); return W.rig.stick.getWorldPosition(v3()); };
  W.yourShoulder = (s) => { const c = W.you; c.root.updateMatrixWorld(true); return c.arms[s].getWorldPosition(v3()).add(v3(-0.25 * c.sx[s] * 0, 0.38 * c.q, -0.12)); };
  W.trayPt = (i) => { W.rig.tray.updateMatrixWorld(true); return W.rig.tray.localToWorld(v3(-0.36 + i * 0.24, 0.35, 0)); };
  // the grab: the stick lies by the ottoman (right hand), the ball in the grass (left hand); both come up to your lap
  W.youHandR = (t) => { const a = W.D.clone().add(v3(1.4 * W.RX, -W.D.y + 0.5, 0.6)), b = W.D.clone().add(v3(0.25 * W.RX, 1.4, -0.35)); return lp3(a, b, easeInOut(arc(t, T.grab[0], T.grab[1]))); };
  W.youHandL = (t) => { const a = W.D.clone().add(v3(-2.6 * W.RX, -W.D.y + 0.5, 0.9)), b = W.D.clone().add(v3(-0.1 * W.RX, 0.5, 0.7)); const u = easeInOut(arc(t, T.grab[0] + 0.15, T.grab[1] + 0.3)); const p = lp3(a, b, u);
    if (t > T.grab[1] + 0.3) { const k = easeInOut(arc(t, T.attach - 0.35, T.attach)); p.lerp(W.D.clone().add(v3(-0.1 * W.RX, 0.55, 0.15)), k); } return p; };
  // the rig
  W.rig = rig877(); scene.add(W.rig.root);
  W.rig.tray.position.set(SEAT.x - 0.95 * W.RX, W.ott.userData.top + 0.02, SEAT.z - 0.3); W.rig.tray.rotation.y = 0.3; scene.add(W.rig.tray);
  { const spare = ['fork', 'disc', 'bullet', 'ball'].map((k) => { const src = W.rig.heads[k]; const m = src.clone(true); m.visible = true; m.scale.setScalar(0.8); return m; });
    spare.forEach((m, i) => { m.position.set(-0.36 + i * 0.24, 0.26, 0); W.rig.tray.add(m); }); W.spare = spare; }
  W.chest = v3(); W.headPos = v3();
  { const c = W.you; poseYou0(0); W.chest = c.torso.getWorldPosition(v3()).add(v3(0, 0.9 * c.q, 0)); W.headPos = Hd(c); }
  // effects
  const tex = K.createVfxTextureAtlas(false); W.tex = tex;
  W.glints = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.starGlint, color: new THREE.Color(2.4, 2.6, 1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; s.userData.noAO = true; scene.add(s); return s; });
  W.whirr = new THREE.Mesh(K.createPolarRingGeometry(0.4, 2.6, 96, 8, 0.15), K.createGroundVortexMaterial(tex.noise, { flowTex: tex.flowmap, colorOuter: '#5a3a10', colorMid: '#ffb347', colorInner: '#fff1c2', colorHot: '#ffffff', additive: true, hdrBoost: 1.1 })); W.whirr.visible = false; W.whirr.userData.noAO = true; scene.add(W.whirr);
  W.smoke = smoke(scene, 520);
  // pollen / dust motes drifting in the sun over the lawn (pure in t)
  { const n = 420, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (R1(i) - 0.5) * 30; pos[i * 3 + 1] = 0.5 + R1(i + 7) * 9; pos[i * 3 + 2] = -14 + R1(i + 13) * 26; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.3 + s) * 0.8 + uT * 0.12; p.y += sin(uT * 0.5 + s * 1.3) * 0.5; p.z += cos(uT * 0.35 + s) * 0.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(150.0 / -mv.z, 1.0, 5.0); vA = 0.55 + 0.45 * sin(uT * 1.7 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.95, 0.8) * 1.3, a * 0.36 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); W.moteT = (t) => { m.uniforms.uT.value = t; }; }
  void motes;
  // lights: the sun is the key (front-left, shadowed); a cool rim from behind right; a soft warm bounce
  { const rim = new THREE.DirectionalLight('#d6e6ff', qn('rim', 1.25)); rim.position.set(-30, 35, -60); scene.add(rim, rim.target);
    const rim2 = new THREE.DirectionalLight('#fff0d8', 0.5); rim2.position.set(40, 20, -40); scene.add(rim2, rim2.target);
    const fill = new THREE.DirectionalLight('#ffe8cc', 0.22); fill.position.set(10, 6, 50); scene.add(fill, fill.target); }
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx); W.cm.keep(W.rig.root); W.cm.keep(W.rig.stick);
  W.afx = installActionFX(ctx);
  window.__ep877 = { W, THREE, ctx, T };
  // the clipping probe (tools/ep877/clipcheck.js): poses frame t and measures (1) your body below the ottoman's top (2) the rig's
  // head against your thigh / shoulder (3) hands vs the board (4) the friend's body vs yours
  window.__clip877 = (t) => {
    const tq = Math.ceil(t * 60 - 1e-3) / 60; W.tq = tq; W.camPos = shotAt(W.shots, t).pos.clone();
    poseYou0(t); poseRig(t, tq); poseYou(t, tq); poseRig(t, tq); poseFr(t); poseToy(t); W.scene.updateMatrixWorld(true);
    const v = v3(), res = { t: +t.toFixed(3), shot: shotAt(W.shots, t).name };
    // the head vs your body: the head's lowest point vs the ray-cast surface below it
    const hd = W.rig.heads[headAt(tq)]; const hb = new THREE.Box3().setFromObject(hd); res.headLow = +hb.min.y.toFixed(3);
    const meshes = (c) => { const L = []; c.root.traverse((o) => { if (o.isMesh && o.visible) L.push(o); }); return L; };
    // body meshes of the friend vs yours (bounding boxes per part)
    let hit = 0; const yb = meshes(W.you).map((m) => new THREE.Box3().setFromObject(m)); for (const m of meshes(W.fr)) { const b = new THREE.Box3().setFromObject(m); if (yb.some((x) => x.intersectsBox(b))) hit++; }
    res.frHit = hit;
    // the rig's board vs your body
    const bb = new THREE.Box3().setFromObject(W.rig.board.children[0]); res.boardHit = W.rig.board.visible ? yb.filter((x) => x.intersectsBox(bb)).length : 0;
    // your lowest torso / thigh point vs the ottoman top
    let low = 1e9; for (const m of meshes(W.you)) { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 3) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); if (Math.abs(v.x) < OTT.w / 2 - 0.2 && Math.abs(v.z - W.ott.position.z) < OTT.d / 2 - 0.1 && v.y < low) { low = v.y; res.lowWho = ((o) => { const n = []; for (let q = o; q && n.length < 6; q = q.parent) n.push(q.name || (q === W.you.legs[0] ? 'LEG0' : q === W.you.legs[1] ? 'LEG1' : q === W.you.arms[0] ? 'ARM0' : q === W.you.arms[1] ? 'ARM1' : q === W.you.torso ? 'TORSO' : '_')); return n.join('<'); })(m) + '@' + [v.x, v.y, v.z].map((x) => x.toFixed(2)).join(','); } } }
    res.seatGap = +(low - W.ott.userData.top).toFixed(3);
    if (Q.get('legdump')) res.legs = [0, 1].map((k) => { const L = []; W.you.legs[k].traverse((o) => { if (o.isMesh) { const b = new THREE.Box3().setFromObject(o); L.push([o.name, o.parent === W.you.legs[k] ? 'direct' : o.parent === W.you.knee[k] ? 'knee' : 'deep', b.min.toArray().map((x) => +x.toFixed(2)), b.max.toArray().map((x) => +x.toFixed(2))]); } }); return L; });
    return res;
  };
  console.warn('ep877 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  return expose(ctx, (t) => { W.tq = Math.ceil(t * 60 - 1e-3) / 60; return renderAt(t); }, 30.0, T);
}

// recolour an avatar's shirt: the torso and upper-arm textures become the shirt colour (the folds kept from the luminance);
// the forearms the given colour (bare arms for a tee)
function recolour(c, { shirt, forearm }) {
  const sc = new THREE.Color(shirt), fc = new THREE.Color(forearm), cache = new Map();
  const tint = (mat, col, keep = 0.12, skin = false) => {
    const k = mat.uuid + col.getHexString(); if (cache.has(k)) return cache.get(k);
    const m = mat.clone();
    const img = mat.map && mat.map.image;
    if (img && img.width) {
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const x = cv.getContext('2d'); x.drawImage(img, 0, 0);
      const d = x.getImageData(0, 0, cv.width, cv.height), p = d.data, r = col.r * 255, g = col.g * 255, b = col.b * 255;
      // the mean luminance first, so the cloth keeps relative folds around the target colour
      let sum = 0, n = 0; for (let i = 0; i < p.length; i += 16) { if (p[i + 3] > 10) { sum += 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; n++; } } const mean = Math.max(20, sum / Math.max(1, n));
      for (let i = 0; i < p.length; i += 4) { const l = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / mean, f = clamp(1 - keep + keep * l, 0.6, 1.15); p[i] = clamp(r * f, 0, 255); p[i + 1] = clamp(g * f, 0, 255); p[i + 2] = clamp(b * f, 0, 255); }
      x.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = mat.map.flipY; tx.anisotropy = 4; m.map = tx;
    } else { m.map = null; m.color.copy(col); }
    m.emissiveMap = null; m.emissiveIntensity = 0; if (skin) { m.emissive = col.clone(); m.emissiveMap = m.map; m.emissiveIntensity = 0.12; }
    cache.set(k, m); return m;
  };
  const names = [];
  c.root.traverse((o) => {
    if (!o.isMesh) return; const nm = ((o.material.map && o.material.map.image && (o.material.map.image.currentSrc || o.material.map.image.src)) || o.material.name || '').replace(/\.(jpg|png)$/i, '').split('/').pop(); names.push(nm);
    if (/(UpperTorso|LowerTorso|Torso)$/i.test(nm)) o.material = tint(o.material, sc, 0.03);
    else if (/UpperArm$/i.test(nm)) o.material = tint(o.material, sc, 0.03);
    else if (/LowerArm$/i.test(nm)) o.material = tint(o.material, fc, forearm === shirt ? 0.12 : 0.04, forearm !== shirt);
  });
  console.warn('ep877 recolour ' + c.avatar + ' ' + JSON.stringify([...new Set(names)]));
}
void noise1; void wrap; void FENCE_Z; void P;
