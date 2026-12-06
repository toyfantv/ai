// OddTilt remake: "How you invented the massage chair!" (YouTube Short SUNMSpg2gf4), 30.40 s on the reference's own audio, 9:16.
// An asphalt yard by the plank fence (the cooling towers steaming beyond, the white clapboard house side). You kneel and beg your
// friend to crack your back; he shrugs. You lie face down and he stomps your back twice; then he jumps high and lands on it (one
// impact frame, a burst): your spine snaps you into a V while he balances on you. A teal padded wheelchair: he kneads your
// shoulders over the headrest ("Clever!": the world grey, the chair in colour). His hands are tired (he stares at them, limp). The
// back cover swings off, a bar of knobbly brass rollers pops into the frame and spins; side on, they barely press (deadpan). A blue
// motor with a lead screw pops onto the bottom rail, a red cable to the house: the rollers ride up and down your spine ("Genius!":
// bliss, the chair in colour). Now they dig into one spot (one impact frame): you scream and point at your back. A control box
// pops onto the armrest: you press green, slide blue; the bar moves to a new spot, gentler. You cheer, one arm up; he cheers
// behind you, both fists up.
// Set + props: engine/chair921.js (ep877's backyard from massage877.js with an asphalt lot over the lawn; the code-built chair and
// rig); Polyfork shed / oaks / flower beds / wheelie bin (CC BY, web/assets/polyfork/LICENCE.md); Animal Crossing yard furniture
// (local/acnh, the user's non-commercial clearance). Vivid and clear (no Ponlai), warm amber key, rendered with --samples 1;
// every on/off keyed on the frame's own time tq; no crossfades, no motion blur.
//   ?dbgcam=x,y,z,lx,ly,lz,fov   ?nocm=1 (no colour pass)
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import { loadProp } from '../engine/acnh.js';
import { loadPF, pf } from '../engine/shadowtown.js';
import * as K from '../engine/vfxkit/index.js';
import { yard921, chair921, CH, HOUSE_X } from '../engine/chair921.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? Number(Q.get(k)) : d);
const QS = 0.95, QF = 1.15;
const YOU = 'farm_jake', FR = 'farm_hc_theo';
// warm amber key (the sun, low-ish front-left), cool sky fill; luma ~118 (memory threejs-no-ghosting-vivid)
const ENV = { ...DAY, ...P({ top: '#2f7fe0', horizon: '#bfe0f8', haze: '#cfe4f2', sunColor: '#ffe2b8', hemiSky: '#e3efff', hemiGround: '#6f6a60' }),
  sunDir: v3(-0.45, 0.66, 0.6), sunI: qn('sun', 2.8), sunDisc: 0, hemiI: qn('hem', 0.6), amb: 0.08, envI: 0.45, exposure: qn('ex', 1.0), bloom: 0, vig: 0,
  saturation: qn('sat', 1.26), contrast: qn('con', 1.1), clarity: qn('cla', 0.3), bounce: 0.35, fogNear: 1e6, fogFar: 2e6, stars: 0, moon: 0, win: 0, lamp: 0 };

// ---- helpers (as ep877) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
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
// two-bone leg IK in the body's sagittal plane: the ankle to T (the knee bends forward)
function legIK(c, s, T) {
  c.root.updateMatrixWorld(true);
  const hip = c.legs[s].getWorldPosition(v3()), q = c.root.getWorldQuaternion(new THREE.Quaternion());
  const f = v3(0, 0, 1).applyQuaternion(q), up = v3(0, 1, 0).applyQuaternion(q), d = T.clone().sub(hip);
  const dz = d.dot(f), dy = d.dot(up), L1 = c.J.thigh * c.q, L2 = c.J.shin * c.q;
  const dist = clamp(Math.hypot(dz, dy), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.002);
  const bend = Math.PI - Math.acos(clamp((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1));
  const al = Math.acos(clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1)), phi = Math.atan2(dz, -dy);
  c.legs[s].rotation.x = -(phi + al); c.knee[s].rotation.x = bend;
}
function measure(c) { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); return { hip: c.hipY * c.q, thigh: c.J.thigh * c.q, shin: c.J.shin * c.q, foot: c.hipY * c.q - (c.J.thigh + c.J.shin) * c.q }; }
const arc = (t, t0, t1) => clamp((t - t0) / (t1 - t0));
const R1 = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
const pop = (a, d = 0.16, o = 1.22) => (a < 0 ? 0 : a < d ? easeOut(a / d) * o : 1 + (o - 1) * Math.exp(-(a - d) * 14) * Math.cos((a - d) * 30));
const bump = (t, a, b) => (t > a && t < b ? Math.sin(Math.PI * (t - a) / (b - a)) : 0);
const Hd = (c) => { c.root.updateMatrixWorld(true); return c.neck.getWorldPosition(v3()).add(v3(0, 0.8 * c.q, 0)); };
const meshesOf = (o, skip) => { const L = []; o.traverseVisible((m) => { if (m.isMesh && !(skip && skip.has(m))) L.push(m); }); return L; };

// ---- the timeline (the reference's word times) ----
const T = {
  plead: [0, 0.96], shrug: [0.96, 1.62], floor: 1.62, stomp: [[2.95, 3.3], [3.45, 3.72]], crouch: [4.2, 4.6], launch: 4.6, land: 5.2,
  snap: [5.34, 5.8], hop: [5.25, 5.48], chair: 6.56, rub: [8.45, 10.45], clever: [9.6, 10.42], tired: [10.45, 12.3],
  coverOpen: [12.62, 12.98], rollersIn: 13.28, barely: [15.6, 17.6], motorIn: 18.74, push: 19.36, genius: [21.62, 22.46],
  dig: [22.46, 25.5], digHit: 23.42, shit: 24.84, ctrlIn: 26.18, btnG: 26.62, slide: [26.95, 27.4], move: [27.3, 27.9], cheer: 28.0, end: 30.4,
};
const IMPACT = [{ f: Math.round(T.land * 60), mode: 0, n: 1 }, { f: Math.round(T.digHit * 60), mode: 1, n: 1 }];
const BODY_Z = 0;                    // the prone body's line (along x, head toward -x)
const FA = v3(-2.8, 0, 4.4);          // the friend, facing you as you beg

// ---- the rig's state at t ----
const MID = 1.4;                     // the rollers' rest height (back frame, local y)
function rollY(t) {
  if (t < T.push) return MID;
  if (t < T.dig[0]) { const k = smooth(T.push, T.push + 0.3, t); return MID + 0.72 * Math.sin(2 * Math.PI * 0.85 * (t - T.push)) * k; }
  const spot = 1.05;
  if (t < T.move[0]) { const u = smooth(T.dig[0], T.dig[0] + 0.35, t); const y0 = MID + 0.72 * Math.sin(2 * Math.PI * 0.85 * (T.dig[0] - T.push)); return lerp(y0, spot, u) + 0.035 * Math.sin(t * 55) * u; }
  const y1 = 1.75; const u = easeInOut(arc(t, T.move[0], T.move[1]));
  if (t < T.cheer) return lerp(spot, y1, u);
  return y1 + 0.45 * Math.sin(2 * Math.PI * 0.5 * (t - T.cheer)) * smooth(T.cheer, T.cheer + 0.4, t);
}
// how far the rollers stand forward (back frame z): barely touching, then pressing, digging, then the gentle setting
function pressAt(t) { if (t < T.push) return -0.05; if (t < T.dig[0]) return -0.02; if (t < T.move[0]) return -0.005 * smooth(T.dig[0], T.dig[0] + 0.2, t); return -0.03; }
function spinAt(t) { if (t < T.rollersIn) return 0; const a = t - T.rollersIn; return -(a * 7 + (t > T.dig[0] ? (t - T.dig[0]) * 9 : 0)); }

function poseChair(t, tq) {
  const C = W.ch;
  C.root.visible = tq >= T.chair;   // the chair arrives on the cut
  // the back cover swings open on its right-hand hinge, then pops off (a puff) as the rollers pop in
  C.coverHinge.rotation.y = -1.85 * easeOut(arc(t, T.coverOpen[0], T.coverOpen[1])) + 0.12 * Math.sin(Math.max(0, t - T.coverOpen[1]) * 18) * Math.exp(-Math.max(0, t - T.coverOpen[1]) * 6) * (t > T.coverOpen[1] ? 1 : 0);
  C.coverHinge.visible = tq < T.rollersIn;
  C.centerPad.visible = tq < T.rollersIn;
  const rOn = tq >= T.rollersIn; C.rollers.visible = rOn;
  C.rollers.position.set(0, rollY(t), C.padFrontZ - CH.RB - 0.02 + pressAt(t));
  C.rollers.scale.setScalar(rOn ? Math.max(0.05, pop(t - T.rollersIn, 0.14, 1.12)) : 1);
  for (const w of C.wheels) w.rotation.x = spinAt(t);
  C.gear.rotation.y = spinAt(t);
  const mOn = tq >= T.motorIn; C.motor.visible = mOn; C.cableRun.visible = mOn;
  C.motor.scale.setScalar(mOn ? Math.max(0.05, pop(t - T.motorIn, 0.14, 1.2)) : 1);
  C.screwTex.offset.y = -rollY(t) * 2.4 + (t > T.push ? (t - T.push) * 3 : 0);
  // the control box pops onto the armrest; the green button presses; the slider slides
  const cOn = tq >= T.ctrlIn; C.ctrl.visible = cOn; C.ctrl.scale.setScalar(cOn ? Math.max(0.05, pop(t - T.ctrlIn, 0.14, 1.2)) : 1);
  C.btnG.position.y = 0.18 - 0.035 * bump(t, T.btnG, T.btnG + 0.25);
  C.slider.position.z = lerp(-0.14, 0.14, easeInOut(arc(t, T.slide[0], T.slide[1])));
  C.root.updateMatrixWorld(true);
}

// ---- you ----
function poseYou(t, tq) {
  const c = W.you; rs(c);
  let fc = 'neutral', closed = false, look = null;
  if (t < T.floor) {
    // kneeling, hands clasped at the chest, begging up at your friend
    c.root.position.set(0, W.kneelY, 0); c.root.rotation.y = 0.25;
    for (const s of [0, 1]) { c.legs[s].rotation.set(0.05, 0, 0.06 * c.sx[s]); c.knee[s].rotation.x = Math.PI / 2 + 0.05; }
    c.hips.position.y = W.kneelHip;
    c.torso.rotation.x = -0.12 + 0.04 * Math.sin(t * 9);
    c.root.updateMatrixWorld(true);
    const ch = c.torso.localToWorld(v3(0, 1.1, 0.95)).add(v3(0, 0.05 * Math.sin(t * 11), 0));
    reach(c, 0, ch.clone().add(v3(0.04 * c.sx[0], 0, 0)), v3(0.6 * c.sx[0], -1, -0.3)); reach(c, 1, ch.clone().add(v3(0.04 * c.sx[1], 0, 0)), v3(0.6 * c.sx[1], -1, -0.3));
    fc = 'gasp'; look = Hd(W.fr);
  } else if (t < T.chair) {
    // face down on the asphalt, head toward -x; stomped (a flinch each time), then snapped into a V
    c.root.rotation.set(Math.PI / 2, -Math.PI / 2, 0);
    c.root.position.set(W.proneX, W.proneY, BODY_Z);
    for (const s of [0, 1]) { c.arms[s].rotation.set(-2.75, 0, 0.15 * c.sx[s]); c.elbow[s].rotation.x = -0.5; }
    const fl = T.stomp.reduce((a, [, d]) => a + bump(t, d, d + 0.22), 0);
    c.torso.rotation.x = -0.12 * fl; c.neck.rotation.x = -0.35 * fl - 0.15;
    for (const s of [0, 1]) { c.knee[s].rotation.x = 0.35 * fl + 0.05; }
    fc = t < T.stomp[0][1] ? 'neutral' : 'pain'; closed = fl > 0.3;
    if (t > T.crouch[0]) { fc = 'skeptic'; }
    if (t > T.land) {   // the snap: the chest and the legs fly up (the friend's weight on your lower back), arms flung out, a tremble
      const k = easeOut(arc(t, T.snap[0], T.snap[1])), tr = 0.05 * Math.sin(t * 47) * k;
      c.torso.rotation.x = -0.75 * k + tr; c.neck.rotation.x = -0.15 - 0.25 * k;
      for (const s of [0, 1]) { c.legs[s].rotation.x = 0.85 * k + tr; c.knee[s].rotation.x = 0.05 + 0.5 * k; c.arms[s].rotation.set(-2.75 + 1.2 * k, 0, (0.15 + 0.3 * k) * c.sx[s]); c.elbow[s].rotation.x = -0.5 + 0.25 * k; }
      fc = 'pain'; closed = false;
    }
    // keep every part on or above the asphalt (the arch would push the thighs / chest into it)
    const lo = W.lowest(c); if (lo < 0.015) { c.root.position.y += 0.015 - lo; }
  } else {
    sitYou(c);
    // hands rest on the armrests unless busy
    const armTop = (s) => { const a = W.ch.arms[W.armOf[s]]; a.updateMatrixWorld(true); return a.localToWorld(v3(0, 0.12 + 0.18, 0.35)); };
    let lh = armTop(0), rh = armTop(1);
    fc = 'happy';
    if (t < T.rub[0]) { fc = 'happy'; look = W.camPos; }
    else if (t < T.tired[0]) { fc = t < T.clever[0] ? 'sleepy' : 'gasp'; closed = t < T.clever[0]; c.neck.rotation.x = 0.05; c.neck.rotation.z = 0.08 * Math.sin(t * 2.3); }
    else if (t < T.barely[0]) { fc = 'neutral'; look = null; }
    else if (t < T.push) { fc = 'skeptic'; look = W.camPos; }
    else if (t < T.genius[0]) { fc = 'happy'; closed = true; c.neck.rotation.x = 0.0; }
    else if (t < T.dig[0]) { fc = 'gasp'; closed = false; c.neck.rotation.x = -0.06; }
    else if (t < T.ctrlIn) {
      // dig: a jolt each time it bites; the scream on "sh*t"; the right thumb jabbed back over the shoulder
      fc = t < T.digHit ? 'focused' : 'pain'; closed = t > T.digHit && t < T.shit - 0.1;
      const jab = smooth(23.95, 24.25, t);
      c.torso.rotation.x = -0.06 + 0.1 * smooth(T.digHit, T.digHit + 0.15, t) + 0.025 * Math.sin(t * 50) * (t > T.digHit ? 1 : 0);
      if (t > T.shit - 0.2) { fc = 'angry'; c.neck.rotation.x = -0.08; }
      if (t > 23.85) { c.root.updateMatrixWorld(true); const sh = c.arms[W.rs].getWorldPosition(v3()); const mid = sh.clone().add(v3(0.35 * W.RX, 0.3, 1.1)), end = sh.clone().add(v3(0.12 * W.RX, 0.85, -0.05)); const a1 = smooth(23.85, 24.05, t), a2 = smooth(24.0, 24.25, t); rh = lp3(lp3(rh, mid, a1), end, a2); }
    } else if (t < T.cheer) {
      fc = 'focused'; look = W.ch.ctrl.localToWorld(v3(0, 0.2, 0));
      W.ch.ctrl.updateMatrixWorld(true);
      const bG = W.ch.btnG.getWorldPosition(v3()).add(v3(0, 0.12, 0)), bS = W.ch.slider.getWorldPosition(v3()).add(v3(0, 0.1, 0));
      const hover = (p) => p.clone().add(v3(0, 0.55, 0)); bG.y += 0.38; bS.y += 0.4;
      if (t < T.btnG) { const u = arc(t, T.ctrlIn + 0.15, T.btnG - 0.05); rh = lp3(rh, hover(bG), easeInOut(u)); rh.y += 0.45 * Math.sin(Math.PI * u); }
      else if (t < T.slide[0]) rh = lp3(hover(bG), bG, bump(t, T.btnG - 0.05, T.btnG + 0.3));
      else rh = lp3(hover(bS), bS, smooth(T.slide[0] - 0.1, T.slide[0], t));
      if (t > T.move[0]) { fc = 'happy'; }
    } else {
      fc = 'laugh';
      const up = easeOut(arc(t, T.cheer + 0.1, T.cheer + 0.45));
      c.root.updateMatrixWorld(true);
      const sh = c.arms[W.rs].getWorldPosition(v3());
      rh = lp3(rh, sh.add(v3(0.35 * W.RX, 2.2 + 0.12 * Math.sin(t * 9), 0.3)), up);
      look = W.camPos;
    }
    c.root.updateMatrixWorld(true);
    reach(c, 1 - W.rs, lh, v3(-0.7 * W.RX, -0.6, -0.3)); reach(c, W.rs, rh, t > T.ctrlIn && t < T.cheer ? v3(0.8 * W.RX, 0.1, -0.3) : v3(0.7 * W.RX, -0.6, -0.3));
  }
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.85, 1.1);
  face(c, fc, t, 0.25, { closed });
}
function sitYou(c) {
  for (const s of [0, 1]) { c.legs[s].rotation.set(-1.5, 0, 0.06 * c.sx[s] * -1); c.knee[s].rotation.x = 1.5; }
  c.hips.position.y = c.hipY;
  c.torso.rotation.x = 0;
  c.root.position.set(0, W.sitY, W.sitZ);
}

// ---- the friend ----
function poseFr(t, tq) {
  const c = W.fr; rs(c);
  let fc = 'happy', closed = false, look = null;
  const at = (p, yaw) => { c.root.position.set(p.x, p.y || 0, p.z); c.root.rotation.y = yaw; };
  if (t < T.floor) {
    at(FA, yawTo(FA, v3(0, 0, 0)));
    // the shrug: arms out, palms up, shoulders up
    const k = smooth(T.shrug[0] - 0.05, T.shrug[0] + 0.2, t) * (1 - smooth(T.floor - 0.1, T.floor, t));
    for (const s of [0, 1]) { c.arms[s].rotation.set(-0.35 * k, 0, (0.12 + 0.75 * k) * c.sx[s]); c.elbow[s].rotation.x = -1.1 * k; }
    c.neck.rotation.z = 0.18 * k; fc = t < T.shrug[0] ? 'skeptic' : 'grin'; look = Hd(W.you);
  } else if (t < T.launch) {
    // beside your hips, facing the camera: two stomps on your back, then a crouch
    at(W.FS, 0);
    for (const s of [0, 1]) c.arms[s].rotation.set(0, 0, 0.12 * c.sx[s]);
    const sd = W.stompLeg;
    let lift = 0, down = 0;
    for (const [a, d] of T.stomp) { lift = Math.max(lift, bump(t, a, d + 0.03) * (t < d ? 1 : 0)); if (t >= d && t < d + 0.2) down = 1; }
    if (lift > 0 || down) {
      const foot = W.backAt(W.FS.x + W.frLegX[sd]).clone(); foot.y += 0.32; foot.z = BODY_Z - 0.55;
      const hi = foot.clone().add(v3(0, 1.6, -0.25));
      legIK(c, sd, down ? foot : lp3(lp3(W.frStandAnkle(sd), foot, 0.6), hi, lift));
      for (const s of [0, 1]) c.arms[s].rotation.set(-0.25 * lift, 0, (0.12 + 0.6 * lift) * c.sx[s]);
      c.torso.rotation.x = 0.1 * lift;
    }
    fc = t > T.stomp[0][0] ? 'angry' : 'grin'; look = W.backAt(W.FS.x);
    if (t > T.crouch[0]) {   // the wind-up crouch
      const k = smooth(T.crouch[0], T.crouch[1], t);
      const m = c.m, a0 = 0.45 * k;   // shins kept vertical (no toe dip), the knees just forward
      c.root.position.z = W.FS.z - 0.4 * k;   // a half step back, so the knees clear your legs
      for (const s of [0, 1]) { c.legs[s].rotation.set(-a0, 0, 0); c.knee[s].rotation.x = a0; }
      c.hips.position.y = (m.foot + m.thigh * Math.cos(a0) + m.shin) / c.q;
      for (const s of [0, 1]) { c.arms[s].rotation.set(0.6 * k, 0, 0.2 * c.sx[s]); c.elbow[s].rotation.x = -0.6 * k; }
      c.torso.rotation.x = 0.3 * k; fc = 'grin'; look = null;
    }
  } else if (t < T.land) {
    // the jump: up and over onto your lower back, arms up
    const u = arc(t, T.launch, T.land), p = lp3(W.FS.clone().add(v3(0, 0, -0.4)), W.FL, easeInOut(u)); p.y = lerp(0, W.FL.y + 0.1, u) + 7.5 * Math.sin(Math.PI * u);
    at(p, 0);
    const tuck = Math.sin(Math.PI * u);
    for (const s of [0, 1]) { c.legs[s].rotation.x = -0.7 * tuck; c.knee[s].rotation.x = 1.2 * tuck; c.legs[s].rotation.z = Math.atan2(Math.sign(W.frLegX[s]) * 0.16 - W.frLegX[s], c.hipY * c.q) * smooth(0.6, 1, u); c.arms[s].rotation.set(-2.8, 0, 0.35 * c.sx[s]); c.elbow[s].rotation.x = -0.2; }
    fc = 'laugh';
  } else if (t < T.chair) {
    // standing on your back, arms out, wobbling for balance (knees giving a little on the landing)
    const give = bump(t, T.hop[1], T.hop[1] + 0.3);   // (no give on your back: it tips this rig's feet into you)
    const BEH = v3(W.FL.x + 0.5, 0, BODY_Z - 3.4);
    for (const s of [0, 1]) { const hx = W.frLegX[s], fx = Math.sign(hx) * 0.16; c.legs[s].rotation.z = Math.atan2(fx - hx, c.hipY * c.q) * (1 - smooth(T.hop[0], T.hop[1], t)); }
    if (t < T.hop[0]) { at(v3(W.FL.x, W.FL.y + 0.005, BODY_Z), 0); const lo = W.lowest(c); if (lo < W.FL.y + 0.005) c.root.position.y += W.FL.y + 0.005 - lo; }
    else { const u = arc(t, T.hop[0], T.hop[1]); const p = lp3(v3(W.FL.x, W.FL.y + 0.005, BODY_Z), BEH, easeInOut(u)); p.y += 1.8 * Math.sin(Math.PI * u) + 0.091 * (1 - easeInOut(u)); at(p, 0);
      if (u < 1) for (const s of [0, 1]) { c.legs[s].rotation.x = -0.5 * Math.sin(Math.PI * u); c.knee[s].rotation.x = 0.9 * Math.sin(Math.PI * u); } }
    c.torso.rotation.x = 0.25 * give;
    const wb = Math.sin((t - T.land) * 7);
    for (const s of [0, 1]) { c.arms[s].rotation.set(-0.2, 0, (1.35 + 0.25 * wb * (s ? 1 : -1)) * c.sx[s]); c.elbow[s].rotation.x = -0.15; }
    c.torso.rotation.z = 0.08 * wb; fc = t < T.land + 0.25 ? 'gasp' : 'grin';
  } else if (t < T.tired[0]) {
    // behind the chair, kneading your shoulders over the headrest
    at(W.FB, 0); c.hips.position.y = c.hipY;
    c.torso.rotation.x = 0.22; c.root.updateMatrixWorld(true);
    for (const s of [0, 1]) {
      const sh = W.yourShoulder(s === W.frRS ? W.rs : 1 - W.rs);
      const kn = v3(0, 0.1 * Math.max(0, Math.sin(t * 7.5 + s * Math.PI)), 0.05 * Math.sin(t * 7.5 + s * Math.PI));
      reach(c, s, sh.add(kn).add(v3(0, 0.3, -0.15)), v3(1.0 * c.sx[s], 0.3, 0), smooth(T.chair, T.chair + 0.3, t));
    }
    c.torso.rotation.x = 0.22;
    fc = t < T.rub[0] ? 'happy' : 'focused'; look = Hd(W.you);
  } else {
    // at the chair's side: stares at his limp hands; stays to watch; cheers at the end
    at(W.FT, -0.3);
    if (t < T.tired[1] + 0.3) {
      const k = smooth(T.tired[0], T.tired[0] + 0.3, t), tr = 0.05 * Math.sin(t * 31);
      for (const s of [0, 1]) { c.arms[s].rotation.set((-1.05 + tr) * k, 0, (0.12 - 0.1 * k) * c.sx[s]); c.elbow[s].rotation.x = -0.35 * k; }
      c.neck.rotation.x = 0.4 * k; c.torso.rotation.x = 0.08 * k; fc = 'sleepy'; closed = false;
    } else if (t < T.cheer) {
      for (const s of [0, 1]) { c.arms[s].rotation.set(0.05, 0, 0.12 * c.sx[s]); }
      fc = t > T.dig[0] && t < T.ctrlIn ? 'gasp' : t > T.genius[0] && t < T.genius[1] ? 'happy' : 'neutral'; look = Hd(W.you);
    } else {
      const up = easeOut(arc(t, T.cheer, T.cheer + 0.3)), pm = 0.15 * Math.sin((t - T.cheer) * 9);
      for (const s of [0, 1]) { c.arms[s].rotation.set((-2.9 + pm * (s ? 1 : -1)) * up, 0, 0.3 * c.sx[s] * up); c.elbow[s].rotation.x = -0.5 * up; }
      fc = 'laugh'; look = W.camPos;
    }
  }
  c.root.updateMatrixWorld(true);
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.55, { closed });
}

// ---- effects (pure in t) ----
function fx(t, tq) {
  const sl = [];
  const emit = (t0, t1, rate, fn, life = 4) => { const a = Math.max(t0, t - life), b = Math.min(t1, t); for (let k = Math.ceil(a * rate); k <= Math.floor(b * rate); k++) { const s = fn(k / rate, k); if (s) sl.push(s); } };
  // steam off the cooling towers (always)
  W.towers.forEach((tp, j) => emit(-14, T.end, 2.0, (t0, k) => ({ t0, pos: tp.clone().add(v3((R1(k + j * 50) - 0.5) * 26, 0, (R1(k + 7 + j * 50) - 0.5) * 26)), vel: v3(5, 16, 1), rise: 4, size: 38 + R1(k + 3) * 18, grow: 2.2, dur: 10, color: '#f6f5f2', alpha: 0.8 }), 10.5));
  const ring = (tt, p, n, sp, size, col, a, dur = 0.8) => { for (let j = 0; j < n; j++) { const an = j / n * Math.PI * 2; sl.push({ t0: tt, pos: p.clone().add(v3(Math.cos(an) * 0.6, 0.2, Math.sin(an) * 0.6)), vel: v3(Math.cos(an) * sp, 0.8, Math.sin(an) * sp), size, grow: 2.2, dur, color: col, alpha: a }); } };
  // dust off the asphalt: each stomp, the launch, the landing (big)
  for (const [, d] of T.stomp) ring(d, W.backAt(W.FS.x).setY(0.2), 10, 2.2, 0.7, '#b9b4aa', 0.45);
  ring(T.launch, W.FS.clone().add(v3(0, 0, -0.4)), 10, 2.5, 0.8, '#b9b4aa', 0.4);
  ring(T.land, W.FL.clone().setY(0.25), 22, 5.5, 1.1, '#c4bfb4', 0.55, 1.0);
  // the cover popping off, the rollers popping in, the motor, the control box: little puffs
  // (no puff rings for the rollers / motor: seen through the open back they read as faded copies of the parts)
  if (W.ctrlW) ring(T.ctrlIn, W.ctrlW.clone(), 8, 1.2, 0.3, '#f2efe8', 0.4, 0.45);
  W.smoke.set(t, sl);
  void tq;
}

// ---- the VFX layer: impact frames, shockwaves, focus / speed lines, sparkles, the landing burst ----
function vfx(t, tq, cam) {
  const im = W.impact.uniforms; K.resetImpactPostUniforms(W.impact); im.uTime.value = t;
  const fq = Math.round(tq * 60);
  const hitAt = [W.FL.clone().setY(W.FL.y + 0.3), W.rollW ? W.rollW.clone() : v3()];
  IMPACT.forEach((e, i) => { if (fq >= e.f && fq < e.f + e.n) { im.uImpactMode.value = e.mode; im.uImpactFrame.value = 1; K.setImpactTargetWorldPos(W.impact, hitAt[i], cam); } });
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); K.setImpactTargetWorldPos(W.impact, p, cam); } };
  sw(T.land + 1 / 60, 0.45, 0.035, hitAt[0]);
  sw(T.digHit + 1 / 60, 0.35, 0.02, hitAt[1]);
  im.uChroma.value = 0;
  const afx = { focus: 0, streak: 0, impact: 0 };
  if (t > T.launch && t < T.land) Object.assign(afx, { streak: 0.35, angle: Math.PI / 2, streakColor: 'rgba(255,255,255,0.24)' });
  if (t > T.land && t < T.land + 0.55) Object.assign(afx, { focus: 0.75 * (1 - (t - T.land) / 0.55), color: 'rgba(255,255,255,0.45)', cx: 0.5, cy: 0.6, inner: 0.55 });
  if (t > T.genius[0] && t < T.genius[1]) Object.assign(afx, { focus: 0.45, color: 'rgba(255,255,255,0.38)', cx: 0.5, cy: 0.45, inner: 0.64 });
  if (t > T.shit - 0.1 && t < T.dig[1]) Object.assign(afx, { focus: 0.55 + 0.1 * Math.sin(t * 40), color: 'rgba(255,230,220,0.4)', cx: 0.5, cy: 0.42, inner: 0.58 });
  if (t > T.cheer + 0.2) Object.assign(afx, { focus: 0.22, color: 'rgba(255,245,220,0.3)', cx: 0.5, cy: 0.5, inner: 0.72 });
  W.afx.set(t, afx);
  // sparkles (starGlint sprites, pure in t): "Clever!", "Genius!", the landing star burst
  const gl = W.glints; gl.forEach((s) => { s.visible = false; });
  const spark = (t0, t1, centre, n, rad, base = 0.38) => { if (t < t0 || t > t1) return; for (let i = 0; i < n; i++) { const s = gl[(i + Math.round(t0 * 7)) % gl.length]; const ph = (t - t0) * (1.6 + R1(i) * 1.2) + R1(i + 9); const life = ph - Math.floor(ph); const a = R1(i + 3) * 6.28 + (t - t0) * 0.8;
    s.visible = true; s.position.copy(centre).add(v3(Math.cos(a) * rad * (0.5 + R1(i + 5)), (R1(i + 7) - 0.3) * rad * 1.4 + life * 0.4, Math.sin(a) * rad * 0.5)); const sz = base * Math.sin(Math.PI * life) * (0.7 + R1(i + 1) * 0.6); s.scale.set(sz, sz, 1); s.material.rotation = a * 2; } };
  spark(T.clever[0], T.clever[1] + 0.3, W.headPos.clone().add(v3(0, 0.6, 0)), 8, 1.4);
  spark(T.genius[0], T.genius[1] + 0.3, W.headPos.clone().add(v3(0, 0.4, 0)), 10, 1.6);
  // the landing: a yellow star burst at the feet (one big glint, 0.3 s)
  { const a = t - T.land; const s = W.star; s.visible = a >= 0 && a < 0.3; if (s.visible) { s.position.copy(W.FL).add(v3(0, 0.5, 0.9)); const sz = 2.6 * Math.sin(Math.PI * Math.min(1, a / 0.3)) + 0.6; s.scale.set(sz, sz, 1); s.material.rotation = a * 3; } }
  W.motes.position.set(0, 0, 0); W.moteT(t);
}

// ---- shots (9:16; the vertical first: medium framings, the action inside the frame) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const C = () => W.chest, HD = () => W.headPos, BC = () => W.backC;
  // 0-0.96 begging: low front, medium on you, a slow push
  add('plead', 0, (u) => ({ pos: W.kneelHead.clone().add(v3(1.6, -0.7, 6.8 - u * 0.5)), look: W.kneelHead.clone().add(v3(0.1, -1.3, 0)), fov: 54 }));
  // 0.96-1.62 the friend shrugs (over your shoulder)
  add('shrug', T.shrug[0], (u) => ({ pos: W.kneelHead.clone().add(v3(1.9 + u * 0.2, 0.5, -3.2)), look: Hd(W.fr).add(v3(0, -1.7, 0)), fov: 52 }));
  // 1.62-4.2 on the floor, the stomps: low front, wide enough for the whole body and him
  add('floor', T.floor, (u) => ({ pos: v3(W.FS.x + 0.5 - u * 0.4, 3.6, 12.6 - u * 0.6), look: v3(W.FS.x - 0.5, 2.2, -0.5), fov: 56 }));
  // 4.2-5.2 the crouch and the jump: low, looking up past your body
  add('jump', T.crouch[0], (u) => ({ pos: v3(W.FS.x + 2.6, 0.9, 7.8), look: v3(W.FS.x + 0.2, 4.0 + 1.6 * u, -0.6), fov: 60 }));
  // 5.2-6.56 the landing and the snap: low front wide
  add('snap', T.land, (u) => ({ pos: v3(W.FL.x + 0.4, 2.8, 12.4 - u * 0.5), look: v3(W.FL.x - 0.4, 2.8, 0), fov: 56 }));
  // 6.56-8.45 the chair: wide front, pushing in (he's behind it)
  add('chair', T.chair, (u) => ({ pos: C().clone().add(v3(2.4 - u * 1.0, 1.4, 14.5 - u * 2.5)), look: C().clone().add(v3(0, 0.6, -1.2)), fov: 54 }));
  // 8.45-10.45 the rub, "Clever!": chest up, his face behind yours
  add('rub', T.rub[0], (u) => ({ pos: HD().clone().add(v3(0.8 - u * 0.2, -0.4, 9.0 - u * 0.6)), look: HD().clone().add(v3(0, -0.9, -0.8)), fov: 54 }));
  // 10.45-12.3 his tired hands
  add('tired', T.tired[0], (u) => ({ pos: W.FT.clone().add(v3(-3.4 + u * 0.3, 4.6, 9.8 - u * 0.5)), look: W.FT.clone().add(v3(-0.7, 3.5, 0.4)), fov: 58 }));
  // 12.3-15.6 the back: the cover swings off, the rollers pop in (behind, three-quarter, pushing in)
  add('open', 12.3, (u) => ({ pos: BC().clone().add(v3(-2.2 + 0.9 * u, 0.9 - 0.2 * u, -8.2 + 2.6 * u)), look: BC().clone().add(v3(0, -0.3, 0)), fov: 54 }));
  // 15.6-17.6 side on: they barely press (deadpan)
  add('barely', T.barely[0], (u) => ({ pos: HD().clone().add(v3(-W.RX * (6.2 - u * 0.4), -0.9, 1.8)), look: HD().clone().add(v3(0, -1.2, -0.7)), fov: 52 }));
  // 17.6-19.36 the motor pops on (low behind)
  add('motor', 17.6, (u) => ({ pos: BC().clone().add(v3(1.0 - u * 0.3, -1.4, -4.8 + u * 0.4)), look: BC().clone().add(v3(0, -0.8, 0)), fov: 52 }));
  // 19.36-21.62 up and down your spine (behind, wider)
  add('updown', T.push, (u) => ({ pos: BC().clone().add(v3(-1.6 + u * 0.6, 0.5, -6.2 + u * 0.4)), look: BC().clone().add(v3(0, -0.1, 0)), fov: 54 }));
  // 21.62-22.46 "Genius!"
  add('genius', T.genius[0], (u) => ({ pos: HD().clone().add(v3(0.6, -0.6, 7.0 - u * 0.3)), look: HD().clone().add(v3(0, -1.0, 0)), fov: 52 }));
  // 22.46-24.0 the rollers dig into one spot (close behind)
  add('dig', T.dig[0], (u) => ({ pos: W.rollW.clone().add(v3(1.0 - u * 0.3, 0.5, -3.1 + u * 0.3)), look: W.rollW.clone().add(v3(0, 0.1, 0)), fov: 50 }));
  // 24.0-25.5 the scream (front, medium)
  add('hurt', 24.0, (u) => ({ pos: C().clone().add(v3(0.5, 0.4, 9.2 - u * 0.5)), look: C().clone().add(v3(0, -0.2, 0)), fov: 54 }));
  // 25.5-27.25 the controls on the armrest (close, above)
  add('ctrl', 25.52, (u) => ({ pos: W.ctrlW.clone().add(v3(W.RX * 3.3, 3.0 - u * 0.15, 3.6 - u * 0.25)), look: W.ctrlW.clone().add(v3(-W.RX * 0.7, 0.85, -0.6)), fov: 54 }));
  // 27.25-28.0 pressure and position (behind)
  add('adjust', 27.26, (u) => ({ pos: BC().clone().add(v3(1.4 - u * 0.3, 0.6, -5.6)), look: BC().clone().add(v3(0, 0, 0)), fov: 54 }));
  // 28.0-end both cheer (wide front, the towers beyond)
  add('cheer', T.cheer, (u) => ({ pos: C().clone().add(v3(0.9, 1.6, 15.5 - u * 1.0)), look: C().clone().add(v3(1.1, 1.0, -1.5)), fov: 56 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

// ---- colour vs monochrome ----
function colourAt(t) {
  const cm = W.cm;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (t >= T.clever[0] && t < T.clever[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.ch.root], keepSat: 1.35 });
  if (t >= T.genius[0] && t < T.genius[1]) return cm.set({ mono: 1, contrast: 1.25, only: [W.ch.root], keepSat: 1.35 });
  return cm.set({ mono: 0 });
}

function poseAll(t, tq) {
  poseChair(t, tq);
  poseYou(t, tq);
  poseFr(t, tq);
  if (Q.get('nofr')) W.fr.root.visible = false;
  W.scene.updateMatrixWorld(true);
  W.rollW = W.ch.rollers.getWorldPosition(v3());
}
function renderAt(t) {
  const tq = Math.ceil(t * 60 - 1e-3) / 60;
  let sh = shotAt(W.shots, t);
  W.camPos = sh.pos.clone();
  poseAll(t, tq);
  sh = shotAt(W.shots, t);
  fx(t, tq);
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  applyEnv(ctx, ENV);
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, tq, cam);
  colourAt(t);
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.land, 0.4, 0.6), sk(T.digHit, 0.3, 0.3), sk(T.shit, 0.35, 0.3), t > T.push && t < T.cheer ? 0.025 : 0);
  frame(ctx, t, sh, { steady: false, shake, flash: 0, shadowSpan: ['floor', 'jump', 'snap', 'chair', 'cheer', 'hurt'].includes(sh.name) ? 26 : 16, capT: t });
  return sh.name;
}

export async function setup() {
  ctx = await initStage('ep921', { look: 'pro', avatars: [YOU, FR] });
  const { scene, camera } = ctx; W.scene = scene; camera.far = 4000; camera.near = 0.05; camera.updateProjectionMatrix();
  // the reference's captions: sentence case, white, a black outline, a little below the middle
  Object.assign(ctx.cap.style, { fontSize: '76px', top: '1120px', webkitTextStroke: '10px #000', paintOrder: 'stroke fill', textShadow: '0 5px 0 rgba(0,0,0,0.45)', letterSpacing: '-0.5px', fontWeight: '900' });
  ctx.capFade = false;
  await loadAlti(['neutral', 'happy', 'smug', 'sleepy', 'pain', 'grin', 'gasp', 'focused', 'skeptic', 'angry', 'laugh', 'blink']);
  // the yard
  const yd = yard921(scene); W.towers = yd.towers;
  await loadPF(['backyard-garden-shed-38d79f', 'broadleaf-oak-997c22', 'flower-bed-708e73', 'roll-out-wheelie-bin-3b540e', 'potted-shrub-43bd21']).catch((e) => console.warn('ep921 pf', String(e)));
  const put = async (id, h, x, y, z, ry = 0) => { try { const o = await loadProp(id, { height: h }); o.rotation.y = ry; o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); o.position.set(x - (b.min.x + b.max.x) / 2, y - b.min.y, z - (b.min.z + b.max.z) / 2); scene.add(o); return o; } catch (e) { console.warn('ep921 prop', id, String(e)); return null; } };
  await put('ftr_barbecuegrill', 3.6, 11.5, 0, -13.0, -0.5);
  await put('ftr_clothesline', 6.5, -6, 0, -14.8, 0);
  await put('ftr_bucket', 1.1, -5.5, 0, 4.5, 0.6);
  await put('ftr_firewood', 2.0, -10.6, 0, -14.6, 0.2);
  await put('ftr_handcart', 2.6, 18, 0, -12, -0.8);
  await put('ftr_ball', 0.9, 9.0, 0, -7.5, 0);
  const tryPf = (id, o) => { try { const m = pf(id, o); scene.add(m); return m; } catch { return null; } };
  tryPf('backyard-garden-shed-38d79f', { x: 24, z: -11, ry: -Math.PI / 2 + 0.2, s: 1.0 });
  for (const [x, z, s] of [[-24, -24, 1.0], [30, -26, 1.2], [12, -30, 1.0], [-4, -32, 1.1], [4, -24, 0.9]]) tryPf('broadleaf-oak-997c22', { x, z, s, ry: x });
  for (const [x, z] of [[-9, -15.2], [1.5, -15.4]]) tryPf('flower-bed-708e73', { x, z, s: 1.0, ry: 0 });
  tryPf('roll-out-wheelie-bin-3b540e', { x: HOUSE_X + 1.6, z: -9, ry: Math.PI / 2, s: 1.0 });
  tryPf('potted-shrub-43bd21', { x: HOUSE_X + 1.4, z: 5.5, s: 1.1 });
  // easter eggs on the house wall: the two song-cover posters and a TOY FAN TV card (small, background)
  { const tl = new THREE.TextureLoader();
    const poster = (src, w, h, x, y, z) => { const tx = tl.load(src); tx.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.55 })); m.position.set(x, y, z); m.rotation.y = Math.PI / 2; m.receiveShadow = true; scene.add(m); return m; };
    poster('/web/assets/eggs/llamacorn.jpg', 1.6, 1.6, HOUSE_X + 0.04, 4.0, -6.5);
    poster('/web/assets/eggs/roblox_song.jpg', 1.6, 1.6, HOUSE_X + 0.04, 4.0, -4.4);
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#ff3b5c'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#fff'; x.font = '900 92px sans-serif'; x.textAlign = 'center'; x.fillText('TOY FAN', 256, 118); x.fillText('TV', 256, 222);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; const card = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.7), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 })); card.position.set(HOUSE_X + 0.04, 2.4, -5.5); card.rotation.y = Math.PI / 2; scene.add(card); }
  // the cast: you in the navy button shirt, him in a white tee
  U.skinGlow = 0.12;
  const mk = (av, skin, q) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: q }); c.q = q; scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); jointify(c); c.m = measure(c); return c; };
  W.you = mk(YOU, '#f0c49a', QS); W.fr = mk(FR, '#8a5a3c', QF);
  U.skinGlow = 0.1;
  for (const ch of [W.you, W.fr]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  const rightArm = (c) => (c.sx[0] < 0 ? 0 : 1);
  W.rs = rightArm(W.you); W.frRS = rightArm(W.fr); W.frLS = 1 - W.frRS;
  recolour(W.you, { shirt: '#3b4d78', forearm: '#3b4d78' });
  recolour(W.fr, { shirt: '#f3f3ef', forearm: '#8a5a3c' });
  const lowest = W.lowest = (c, skip) => { c.root.updateMatrixWorld(true); let lo = 1e9; const v = v3(); for (const m of meshesOf(c.root, skip)) { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 2) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); lo = Math.min(lo, v.y); } } return lo; };
  // kneeling: the shins flat on the asphalt
  { const c = W.you; rs(c); for (const s of [0, 1]) { c.legs[s].rotation.set(0.05, 0, 0); c.knee[s].rotation.x = Math.PI / 2 + 0.05; } c.hips.position.y = c.hipY; c.root.position.set(0, 0, 0);
    const lo = lowest(c); W.kneelHip = c.hipY - (lo - 0.015) / c.q; W.kneelY = 0; c.hips.position.y = W.kneelHip; W.kneelHead = Hd(c); }
  // prone: face down along x, head toward -x
  { const c = W.you; rs(c); c.root.rotation.set(Math.PI / 2, -Math.PI / 2, 0); c.root.position.set(0, 0, 0);
    for (const s of [0, 1]) { c.arms[s].rotation.set(-2.75, 0, 0.15 * c.sx[s]); c.elbow[s].rotation.x = -0.5; c.knee[s].rotation.x = 0.05; } c.neck.rotation.x = -0.15;
    const lo = lowest(c); W.proneY = -lo + 0.015; c.root.position.y = W.proneY;
    // the body spans x from the feet (root) to the head: centre it on x = 0.6 (the friend at its hips)
    c.root.updateMatrixWorld(true); const hp = c.hips.getWorldPosition(v3()); W.proneX = 0.9 - hp.x; c.root.position.x = W.proneX; c.root.updateMatrixWorld(true);
    W.hipsW = c.hips.getWorldPosition(v3());
    // the back's top at x (a ray down onto the body)
    const ms = meshesOf(c.root); const rc = new THREE.Raycaster(); const tops = new Map();
    W.backAt = (x) => { const k = Math.round(x * 20); if (!tops.has(k)) { let best = 0.6; for (const dz of [-0.25, 0, 0.25]) { rc.set(v3(x, 9, BODY_Z + dz), v3(0, -1, 0)); const h = rc.intersectObjects(ms, false)[0]; if (h) best = Math.max(best, h.point.y); } tops.set(k, best); } return v3(x, tops.get(k), BODY_Z); };
    W.FS = v3(W.hipsW.x + 0.1, 0, BODY_Z - 2.4);
    { const f = W.fr; rs(f); f.root.position.set(0, 0, 0); f.root.updateMatrixWorld(true); W.frLegX = [0, 1].map((s) => f.legs[s].getWorldPosition(v3()).x); }
    const fx0 = W.hipsW.x + 0.12; W.FS.x = W.hipsW.x + 0.55; W.stompLeg = W.frLegX[0] < W.frLegX[1] ? 0 : 1;
    const backY = Math.max(W.backAt(fx0 + W.frLegX[0]).y, W.backAt(fx0 + W.frLegX[1]).y, W.backAt(fx0).y);
    W.FL = v3(fx0, backY, BODY_Z);
    // the top of your body under x (rays against your meshes only, this frame's pose)
    W.topUnder = (x) => { const L = meshesOf(W.you.root); W.you.root.updateMatrixWorld(true); let best = 0; for (const dz of [-0.6, -0.3, 0, 0.3, 0.6, 0.9]) for (const dx of [-0.3, -0.15, 0, 0.15, 0.3]) { rc.set(v3(x + dx, 9, BODY_Z + dz), v3(0, -1, 0)); const h = rc.intersectObjects(L, false)[0]; if (h) best = Math.max(best, h.point.y); } return best; };
    W.FL.y = Math.max(W.topUnder(fx0 - 0.45), W.topUnder(fx0 - 0.16), W.topUnder(fx0 + 0.16), W.topUnder(fx0 + 0.45)) + 0.02;
    console.warn('ep921 prone', JSON.stringify({ proneY: +W.proneY.toFixed(2), hips: W.hipsW.toArray().map((x) => +x.toFixed(2)), backY: +backY.toFixed(2) })); }
  // the friend's ankle height (standing) and where his ankles are when he stands at FS
  { const c = W.fr; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); W.ankleH = c.knee[0].localToWorld(v3(0, -c.J.shin, 0)).y; }
  W.frStandAnkle = (s) => W.FS.clone().add(v3(W.frLegX[s], W.ankleH, 0));
  // sitting: thighs level, shins down; the seat height from the body (the feet on the footplate)
  { const c = W.you; rs(c); for (const s of [0, 1]) { c.legs[s].rotation.set(-1.5, 0, 0); c.knee[s].rotation.x = 1.5; } c.torso.rotation.x = 0; c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true);
    const skip = new Set(); c.knee.forEach((k) => k.traverse((o) => skip.add(o))); c.arms.forEach((a) => a.traverse((o) => skip.add(o)));
    const seatLo = lowest(c, skip), footLo = lowest(c);
    const seatH = (seatLo - footLo) + 0.39 + 0.03;   // the feet just above the footplate's tread
    W.sitY = seatH - seatLo + 0.01;
    W.ch = chair921({ seatH }); scene.add(W.ch.root);
    // the back against the pads: the torso / head vertices' distance in front of the pad plane, set to 3 cm
    c.root.position.set(0, W.sitY, 0); c.root.updateMatrixWorld(true); W.ch.root.updateMatrixWorld(true);
    const inv = W.ch.back.matrixWorld.clone().invert(); let mn = 1e9; const v = v3();
    const body = []; c.torso.traverse((o) => { if (o.isMesh && !skip.has(o)) body.push(o); });
    for (const m of body) { const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += 2) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld).applyMatrix4(inv); if (v.y > 0.3 && v.y < CH.BH - 0.3 && Math.abs(v.x) < 1.0) mn = Math.min(mn, v.z - W.ch.padFrontZ); } }
    W.sitZ = 0.035 - mn;
    c.root.position.z = W.sitZ; c.root.updateMatrixWorld(true); { const k = c.knee[0].getWorldPosition(v3()); W.ch.footG.position.z = k.z + 0.25 - 1.95;
      const z0 = -0.05 - CH.SD / 2, z1 = k.z - 0.62; for (const m of [W.ch.seat, W.ch.pan]) { m.scale.z = (z1 - z0) / CH.SD; m.position.z = (z0 + z1) / 2; } W.seatFront = z1; }
    console.warn('ep921 seat', JSON.stringify({ seatH: +seatH.toFixed(2), sitY: +W.sitY.toFixed(2), sitZ: +W.sitZ.toFixed(2) })); }
  // which armrest is on your right / left (index into ch.arms by your arm index)
  { const c = W.you; rs(c); sitYou(c); c.root.updateMatrixWorld(true); const xr = c.arms[W.rs].getWorldPosition(v3()).x; W.RX = Math.sign(xr) || -1;
    const ai = (x) => (x < 0 ? 0 : 1); W.armOf = []; W.armOf[W.rs] = ai(W.RX); W.armOf[1 - W.rs] = ai(-W.RX);
    W.ch.arms[ai(W.RX)].add(W.ch.ctrl); W.ch.ctrl.position.set(W.RX * 0.04, 0.12, 0.72);
    W.chest = c.torso.getWorldPosition(v3()).add(v3(0, 0.9 * c.q, 0)); W.headPos = Hd(c); }
  W.yourShoulder = (s) => { const c = W.you; c.root.updateMatrixWorld(true); return c.arms[s].getWorldPosition(v3()).add(v3(0, 0.36 * c.q, -0.1)); };
  W.ch.root.updateMatrixWorld(true);
  W.backC = W.ch.backPt(v3(0, MID + 0.2, 0));
  W.motorW = W.ch.backPt(v3(0, 0.6, 0));
  W.ctrlW = W.ch.ctrl.getWorldPosition(v3());
  W.rollW = W.ch.backPt(v3(0, MID, W.ch.padFrontZ - CH.RB));
  // the friend's spots at the chair: behind (kneading over the headrest), at its side (screen right from the front)
  W.FB = v3(0, 0, CH.BZ - CH.BD - 0.9);
  W.FT = v3(4.7, 0, -1.0);
  // effects
  const tex = K.createVfxTextureAtlas(false); W.tex = tex;
  W.glints = Array.from({ length: 16 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.starGlint, color: new THREE.Color(2.4, 2.6, 1.6), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); s.visible = false; s.userData.noAO = true; scene.add(s); return s; });
  W.star = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex.starGlint, color: new THREE.Color(3.0, 2.4, 0.8), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, toneMapped: false })); W.star.visible = false; W.star.userData.noAO = true; scene.add(W.star);
  W.smoke = smoke(scene, 520);
  { const n = 380, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { pos[i * 3] = (R1(i) - 0.5) * 30; pos[i * 3 + 1] = 0.5 + R1(i + 7) * 9; pos[i * 3 + 2] = -14 + R1(i + 13) * 26; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 } },
      vertexShader: 'uniform float uT; varying float vA; void main(){ vec3 p = position; float s = p.x * 0.37 + p.z * 0.71; p.x += sin(uT * 0.3 + s) * 0.8 + uT * 0.12; p.y += sin(uT * 0.5 + s * 1.3) * 0.5; p.z += cos(uT * 0.35 + s) * 0.6; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(150.0 / -mv.z, 1.0, 5.0); vA = 0.55 + 0.45 * sin(uT * 1.7 + s * 5.0); }',
      fragmentShader: 'varying float vA; void main(){ vec2 d = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(d)); gl_FragColor = vec4(vec3(1.0, 0.95, 0.8) * 1.3, a * 0.32 * vA); }' });
    W.motes = new THREE.Points(g, m); W.motes.frustumCulled = false; W.motes.userData.noAO = true; scene.add(W.motes); W.moteT = (t) => { m.uniforms.uT.value = t; }; }
  // lights: the sun is the warm key (front-left, shadowed); a cool rim from behind right; a soft warm bounce
  { const rim = new THREE.DirectionalLight('#d6e6ff', qn('rim', 1.25)); rim.position.set(-30, 35, -60); scene.add(rim, rim.target);
    const rim2 = new THREE.DirectionalLight('#ffe6c4', 0.5); rim2.position.set(40, 20, -40); scene.add(rim2, rim2.target);
    const fill = new THREE.DirectionalLight('#ffe2c0', 0.22); fill.position.set(10, 6, 50); scene.add(fill, fill.target); }
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx); W.cm.keep(W.ch.root);
  W.afx = installActionFX(ctx);
  window.__ep921 = { W, THREE, ctx, T };
  // the clipping probe (tools/ep921/clipcheck.js): poses frame t and measures (1) bodies below the ground (2) you vs the chair's
  // seat / back pads / rollers (3) the friend's body vs yours (his soles vs your back when he stands on it) (4) hands vs the chair
  window.__clip921 = (t) => {
    const tq = Math.ceil(t * 60 - 1e-3) / 60; W.camPos = shotAt(W.shots, t).pos.clone();
    poseAll(t, tq);
    const res = { t: +t.toFixed(3), shot: shotAt(W.shots, t).name };
    res.youLow = +lowest(W.you).toFixed(3); res.frLow = +lowest(W.fr).toFixed(3);
    // vertex-in-mesh tests by ray parity are costly; use vertex vs part boxes shrunk 4 cm (a part box containing a vertex of the other)
    // oriented boxes: each part's own geometry box in its local frame, shrunk by `shrink` (world units); a vertex of the other body inside one
    const nm = (m) => { const mp = m.material && m.material.map && m.material.map.image; const s = (mp && (mp.currentSrc || mp.src) || '').split('/').pop().replace(/\.(png|jpg)$/i, ''); return m.name || s || m.material?.name || m.geometry.type; };
    const boxes = (o, shrink = 0.04) => meshesOf(o).filter((m) => !m.userData.noAO && m.material && !m.material.transparent).map((m) => { m.geometry.boundingBox || m.geometry.computeBoundingBox(); const sc = new THREE.Vector3().setFromMatrixScale(m.matrixWorld); const b = m.geometry.boundingBox.clone(); b.min.add(v3(shrink / sc.x, shrink / sc.y, shrink / sc.z)); b.max.sub(v3(shrink / sc.x, shrink / sc.y, shrink / sc.z)); return [m, b, m.matrixWorld.clone().invert()]; }).filter(([, b]) => !b.isEmpty());
    const inside = (A, Bb, step = 3) => { let n = 0; const who = new Set(); const v = v3(), w = v3(); for (const m of meshesOf(A)) { if (m.material && m.material.transparent) continue; const pa = m.geometry.attributes.position; for (let i = 0; i < pa.count; i += step) { m.getVertexPosition(i, v); v.applyMatrix4(m.matrixWorld); for (const [bm, b, inv] of Bb) { w.copy(v).applyMatrix4(inv); if (b.containsPoint(w)) { n++; if (who.size < 4) who.add(nm(m) + '>' + nm(bm)); } } } } return [n, [...who].join(' ')]; };
    // the chair's solid parts (pads, rails, rollers, armrests) vs you, while you're in it
    if (t >= T.chair) { const cb = boxes(W.ch.root, 0.03).filter(([m]) => m.geometry.type !== 'TubeGeometry'); [res.youInChair, res.youInChairWho] = inside(W.you.root, cb); }
    [res.frInYou, res.frInYouWho] = inside(W.fr.root, boxes(W.you.root, 0.05), 4);
    if (t >= T.chair) [res.frInChair, res.frInChairWho] = inside(W.fr.root, boxes(W.ch.root, 0.03).filter(([m]) => m.geometry.type !== 'TubeGeometry'), 4);
    return res;
  };
  console.warn('ep921 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  return expose(ctx, (t) => renderAt(t), 30.4, T);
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
      let sum = 0, n = 0; for (let i = 0; i < p.length; i += 16) { if (p[i + 3] > 10) { sum += 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; n++; } } const mean = Math.max(20, sum / Math.max(1, n));
      for (let i = 0; i < p.length; i += 4) { const l = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / mean, f = clamp(1 - keep + keep * l, 0.6, 1.15); p[i] = clamp(r * f, 0, 255); p[i + 1] = clamp(g * f, 0, 255); p[i + 2] = clamp(b * f, 0, 255); }
      x.putImageData(d, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.flipY = mat.map.flipY; tx.anisotropy = 4; m.map = tx;
    } else { m.map = null; m.color.copy(col); }
    m.emissiveMap = null; m.emissiveIntensity = 0; if (skin) { m.emissive = col.clone(); m.emissiveMap = m.map; m.emissiveIntensity = 0.12; }
    cache.set(k, m); return m;
  };
  c.root.traverse((o) => {
    if (!o.isMesh) return; const nm = ((o.material.map && o.material.map.image && (o.material.map.image.currentSrc || o.material.map.image.src)) || o.material.name || '').replace(/\.(jpg|png)$/i, '').split('/').pop();
    if (/(UpperTorso|LowerTorso|Torso)$/i.test(nm)) o.material = tint(o.material, sc, 0.03);
    else if (/UpperArm$/i.test(nm)) o.material = tint(o.material, sc, 0.03);
    else if (/LowerArm$/i.test(nm)) o.material = tint(o.material, fc, forearm === shirt ? 0.12 : 0.04, forearm !== shirt);
  });
}
void P; void yawTo;
