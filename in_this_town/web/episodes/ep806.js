// ep806 UNH-017 "A Pigeon Owes Me Twelve Dollars" (video-farm stories/scripts/UNH-017_a_pigeon_owes_me_twelve_dollars.md),
// ~37 s, 9:16 (+ a 16:9 fill), 60 fps, no music. A furious first-person rant by the man in the cheap suit (Brady J, ElevenLabs).
// Nose to beak at a mailbox outside the bank: the pigeon in a tie, the IOU ($12); TWELVE (a smash zoom). The flashback (sepia):
// he counts twelve notes into its wing; it salutes and flies off. He chases it down the street (it carries a briefcase) to a
// glass tower on a stone island in the sea whose top storeys are inside a cloud: PIGEON & SONS. The goose secretary (glasses on a
// chain) taps 3:00 in the diary; HE'S A PIGEON blows her papers away. He kicks the boardroom doors in (impact frame); the pigeon
// at the head of the table draws a sword. One moving shot: chair against sword down the table (sparks, paper, feathers, trails),
// through the window (impact frame, glass), running down the face of the tower, onto a passing whale. Do NOT ask (the whale's eye
// slides to the lens). The pigeon pinned under a shoe, a white flag; twelve breadcrumbs counted into his palm; he eats them,
// staring at us, a tear; the pigeon pats his knee.
// Models: Sketchfab CC BY (the pigeon, the goose, the humpback whale), Polyfork CC BY (the city street and its buildings,
// the bank, the mailbox, the task chair, the front desk, the briefcase, the cloud bank); the rest in code (engine/pigeon806.js).
// Timings from build/ep806/timeline.json (word starts). Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1  ?pig=1 (bone dump)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { clamp, lerp, smooth, easeInOut, easeOut, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt, visemeAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { installPonlai, heightFog } from '../engine/ponlook.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX, weaponTrail } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { loadModel, fitModel, seaWater, waveAt, makeSpray } from '../engine/unh770.js';
import { street, facades, placeBuilding, PF801, loadPF } from '../engine/fight801.js';
import { pf, pfBox } from '../engine/shadowtown.js';
import { splinters } from '../engine/tree805.js';
import * as X from '../engine/pigeon806.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => (Q.get(k) != null ? parseFloat(Q.get(k)) : d);
const QS = 0.93, S = 3.4;
const MAN = 'farm_bacon_dad_suit';
const PFIDS = ['mailbox-8e36e8', 'task-chair-ccd944', 'grand-front-desk-run-84d70a', 'briefcase-fbb052', 'summit-cloud-bank-c93c6b', 'floor-lamp-f0ba3f'];
const R = X.R;
const PG_H = qn('pgh', 2.2);     // the pigeon's height (studs): a big city pigeon, so it reads next to a 5-stud man

// ---- places ----
const MB = v3(-27, 0.5, 36);            // the mailbox outside the bank (sidewalk top 0.5)
const MB_H = 3.45;                       // its height: the pigeon's beak at the man's eyes
const TW = v3(0, 0, -9000);             // the tower (a stone island in the sea)
const BASE = 6, FH = 12, FLOORS = 40;
const LB = TW.clone().add(v3(0, BASE, 0));                         // the lobby floor centre
const BR = TW.clone().add(v3(0, BASE + (FLOORS - 1) * FH, 0));     // the boardroom floor centre (top floor)
const FACE_X = TW.x + 32;                                           // the tower's +x face (the boardroom's windows)
const WH_X = TW.x + 104;                                            // the whale's lane

let T = {};

// ---- helpers (as ep805) ----
const _m4 = new THREE.Matrix4();
const lp3 = (a, b, u) => a.clone().lerp(b, u);
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => a.quaternion.identity()); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.35, 0.1) * k; }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], a = c.J.ua * QS * c.root.scale.x, b = c.J.fa * QS * c.root.scale.x, S0 = arm.getWorldPosition(v3());
  const to = T0.clone().sub(S0), dir = to.clone().normalize(), d = clamp(to.length(), Math.abs(a - b) + 0.02, a + b - 0.004);
  const al = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)), phi = Math.PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1));
  const e = pole.clone().addScaledVector(dir, -pole.dot(dir)); if (e.lengthSq() < 1e-6) e.set(0.3, -1, 0.2).addScaledVector(dir, -v3(0.3, -1, 0.2).dot(dir)); e.normalize();
  const u = dir.clone().multiplyScalar(Math.cos(al)).addScaledVector(e, Math.sin(al));
  const zl = dir.clone().addScaledVector(u, -dir.dot(u)); if (zl.lengthSq() < 1e-8) zl.copy(e).negate(); zl.normalize();
  const yl = u.clone().negate(), xl = new THREE.Vector3().crossVectors(yl, zl);
  const qw = new THREE.Quaternion().setFromRotationMatrix(_m4.makeBasis(xl, yl, zl)), ql = arm.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw);
  if (k >= 1) arm.quaternion.copy(ql); else arm.quaternion.slerp(ql, k);
  c.elbow[side].rotation.x = lerp(c.elbow[side].rotation.x, -phi, k);
}
function place(c, p, yaw) { c.root.position.copy(p); c.root.rotation.y = yaw; }
const side = (c, s, x, y, z) => c.root.localToWorld(v3(x * c.sx[s], y, z));
const handOf = (c, s) => { c.root.updateMatrixWorld(true); return c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0)); };
function sitPose(c, k = 1, shin = 1) { c.legs.forEach((l) => { l.rotation.x = -1.5 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k * shin; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
function armsDown(c) { c.arms.forEach((a, i) => { a.quaternion.identity(); a.rotation.set(0, 0, 0.07 * c.sx[i]); }); c.elbow.forEach((e) => e.rotation.set(-0.12, 0, 0)); }
function walkPose(c, ph, a = 1, run = 0) {
  const A = a * (1 + run * 0.7);
  c.legs[0].rotation.x = 0.5 * A * Math.sin(ph); c.legs[1].rotation.x = -0.5 * A * Math.sin(ph);
  c.knee[0].rotation.x = (0.55 + run * 0.6) * a * Math.max(0, Math.sin(ph - 1.3)); c.knee[1].rotation.x = (0.55 + run * 0.6) * a * Math.max(0, -Math.sin(ph - 1.3));
  c.arms.forEach((ar, i) => { ar.quaternion.identity(); ar.rotation.set((i ? 1 : -1) * 0.42 * A * Math.sin(ph), 0, 0.08 * c.sx[i]); });
  c.elbow.forEach((e) => e.rotation.set(-0.25 * a - 0.1 - run * 0.9, 0, 0));
  c.hips.position.y = (c.hipY ?? 2) + 0.06 * a * Math.abs(Math.cos(ph)) * (1 + run);
  c.torso.rotation.x = 0.05 + run * 0.22;
}
function face(c, name, t, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, 0.3), viseme: o.viseme }); }
// he talks (lip sync) through the lines he shouts on screen
function talkV(i, t) { const L = ctx.TL.lines[i]; return L && t > L.start && t < L.end ? visemeAt(L.text, L.start, L.end, t) : undefined; }

// ================================================================== the pigeon
// kenchoo's rock pigeon (a chicken-style rig: legs, tail, chest, neck, head; its wings are modelled folded on the body). Spread
// wings (flight, the salute, the sword arm) are built in code and shown only when out; the folded ones are the model's own.
// The neck and head bones turn it to look at things, from the rest pose every frame: pure in t.
const PG = {};
const _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
function aimBone(bone, child, dirW, k = 1, via = null) {
  if (via) aimBone(bone, child, via, 1);
  bone.updateMatrixWorld(true); const a = bone.getWorldPosition(v3()), b = child.getWorldPosition(v3()), cur = b.sub(a);
  if (cur.lengthSq() < 1e-12) return; cur.normalize();
  const d = dirW.clone().normalize(), q = new THREE.Quaternion().setFromUnitVectors(cur, d);
  const wq = bone.getWorldQuaternion(_q1), nw = q.multiply(wq.clone()), pq = bone.parent.getWorldQuaternion(_q2).invert();
  const lq = pq.multiply(nw); if (k >= 1) bone.quaternion.copy(lq); else bone.quaternion.slerp(lq, k); bone.updateMatrixWorld(true);
}
// pigeon-local direction (+z forward, +y up) -> world
const pd = (x, y, z) => v3(x, y, z).applyQuaternion(PG.root.getWorldQuaternion(new THREE.Quaternion()));
function pgReset() { PG.bones.forEach((b, i) => b.quaternion.copy(PG.rest[i])); PG.wings.forEach((w) => { w.visible = false; w.quaternion.identity(); }); PG.root.updateMatrixWorld(true); }
// a wing s (0 = its +x side, 1 = -x): 'fold' (hidden: the model's own) | 'spread' {flap -1..1} | a world point the tip reaches for
function pgWing(s, mode, o = {}) {
  const w = PG.wings[s], sg = s ? -1 : 1;
  if (mode === 'fold') { w.visible = false; return; }
  w.visible = true;
  if (mode === 'spread') { const f = o.flap ?? 0; w.quaternion.setFromEuler(new THREE.Euler(0, sg * (o.sweep ?? 0.15), sg * f * 0.85, 'YXZ')); w.updateMatrixWorld(true); return; }
  // a target: the wing's span axis points at it (in the pigeon's frame), the tip holds what the wing holds
  PG.root.updateMatrixWorld(true); const sh = w.getWorldPosition(v3()), dW = mode.clone().sub(sh).normalize();
  const dL = dW.applyQuaternion(PG.root.getWorldQuaternion(new THREE.Quaternion()).invert());
  w.quaternion.setFromUnitVectors(v3(sg, 0, 0), dL); w.updateMatrixWorld(true);
}
function pgPlace(p, yaw, o = {}) {
  PG.root.position.copy(p); PG.root.rotation.set(o.pitch || 0, yaw, o.roll || 0, 'YXZ'); PG.root.scale.setScalar(o.scale || 1); PG.root.visible = true; pgReset();
}
function pgHead(lookW, k = 1) {
  if (!lookW || Q.get('pgrest')) return;
  const d = lookW.clone().sub(PG.head.getWorldPosition(v3())); d.normalize();
  const f = pd(0, 0, 1), up = pd(0, 1, 0); const dh = d.clone().addScaledVector(up, -d.dot(up)); if (dh.lengthSq() < 1e-6) return; dh.normalize();
  const yaw = clamp(Math.atan2(dh.clone().cross(f).dot(up) * -1, dh.dot(f)), -1.9, 1.9), pit = clamp(Math.asin(clamp(d.dot(up), -1, 1)), -0.6, 0.6);
  // turn the neck (a third) and the head (the rest) about the body's up axis, then pitch the head
  const rot = (bone, ang, ax) => { const qw = new THREE.Quaternion().setFromAxisAngle(ax, ang); const wq = bone.getWorldQuaternion(new THREE.Quaternion()); const pq = bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert(); bone.quaternion.copy(pq.multiply(qw.multiply(wq))); bone.updateMatrixWorld(true); };
  rot(PG.neck, yaw * 0.35 * k, up); rot(PG.head, yaw * 0.65 * k, up);
  const side = new THREE.Vector3().crossVectors(up, dh).normalize(); rot(PG.head, -pit * 0.8 * k, side);
}
function pgBeak() {}
const pgHand = (s) => { const w = PG.wings[s]; w.updateMatrixWorld(true); return w.localToWorld(v3((s ? -1 : 1) * PG.wingL * 0.86, 0, -PG.wingL * 0.06)); };

// ================================================================== timeline
function timeline() {
  const TL = ctx.TL, Ln = (i) => TL.lines[i];
  const inLine = (i, w, n = 1) => { const ln = Ln(i); let k = 0; for (const c of TL.captions) if (c.start >= ln.start - 0.01 && c.start < ln.end + 0.01 && c.text.replace(/[^\w']/g, '').toLowerCase() === w && ++k === n) return c.start; throw new Error('no ' + w + ' in line ' + i); };
  T = { end: ctx.dur };
  TL.lines.forEach((ln, i) => { T['l' + i] = ln.start; T['e' + i] = ln.end; });
  Object.assign(T, { twelve0: inLine(0, 'twelve'), bank: inLine(2, 'bank'), idiot: inLine(2, 'idiot'), followed: inLine(3, 'followed'), office3: inLine(3, 'office'),
    office4: inLine(4, 'office'), cloud: inLine(5, 'cloud'), goose: inLine(6, 'goose'), squeeze: inLine(7, 'squeeze'), three: inLine(7, 'three'),
    pigeon8: inLine(8, 'pigeon'), kicked: inLine(9, 'kicked'), door: inLine(9, 'door'), pulled: inLine(9, 'pulled'), sword9: inLine(9, 'sword'),
    sword10: inLine(10, 'sword'), fought: inLine(11, 'fought'), boardroom: inLine(11, 'boardroom'), out: inLine(11, 'out'), window: inLine(11, 'window'),
    down: inLine(11, 'down'), building: inLine(11, 'building'), onto: inLine(11, 'onto'), passing11: inLine(11, 'passing'), whale11: inLine(11, 'whale'),
    not: inLine(12, 'not'), passing12: inLine(12, 'passing'), won: inLine(13, 'won'), paid: inLine(13, 'paid'), crumbs: inLine(13, 'breadcrumbs'),
    twelve13: inLine(13, 'twelve'), ate: inLine(14, 'ate'), because: inLine(14, 'because'), fck: inLine(14, 'fcking') });
  // derived beats
  T.kick = T.door - 0.12;                       // the doors burst
  T.glass = T.window + 0.05;                    // through the window
  T.leap = T.onto - 0.05;                       // off the tower's face
  T.land = T.whale11 + 0.12;                    // onto the whale
  T.fightEnd = T.l12;
  T.clashes = []; for (let a = T.l10 + 0.55; a < T.window - 0.25; a += 0.31) T.clashes.push(a);
  T.wallClash = []; for (let a = T.down + 0.2; a < T.onto - 0.2; a += 0.34) T.wallClash.push(a);
  T.crumbT = []; for (let k = 0; k < 12; k++) T.crumbT.push(lerp(T.paid + 0.25, T.twelve13 + 0.35, k / 11));
  T.bites = [T.ate + 0.1, T.because + 0.1, T.fck + 0.05];
}

// ================================================================== the man
function poseMan(t) {
  const c = W.man; rs(c); c.root.visible = true; const ft = W.ft;
  let fc = 'angry', look = null, vis = undefined;
  const camS = W.camS;   // his arm on the camera's side
  if (ft < T.l2) {                                           // the hook: nose to beak, the IOU up
    place(c, MB.clone().add(v3(0.3, 0, -1.8)), 0.5); armsDown(c);
    for (const s of [0, 1]) reach(c, s, side(c, s, 0.95, 2.75, 0.1), v3(0, 0, -1));   // hands on hips
    if (ft >= T.l1) { const sh = Math.sin(t * 30) * 0.06; reach(c, 1 - camS, side(c, 1 - camS, 0.8, 5.9 + sh, 0.9), v3(0, 0, -1)); }   // a fist up
    c.torso.rotation.x = -0.04; fc = ft < T.l1 ? 'angry' : 'scream'; look = W.pgHeadP; vis = talkV(ft < T.l1 ? 0 : 1, t);
  } else if (ft < T.l3) {                                    // the flashback: counting notes into the wing
    place(c, MB.clone().add(v3(-0.4, 0, -2.6)), 0.08); armsDown(c);
    const k = clamp((t - T.bank + 0.6) / 2.0); const n = Math.min(12, Math.floor(k * 12.999));
    const tw = W.pgHandP ? W.pgHandP.clone().add(v3(0, 0.25 + Math.sin(t * 18) * 0.05 * (k < 1 ? 1 : 0), -0.2)) : side(c, 0, 0.4, 3.6, 1.4);
    if (ft < T.idiot + 0.35) reach(c, camS, tw, v3(0, -1, 0)); else { const wv = Math.sin((t - T.idiot) * 12); reach(c, camS, side(c, camS, 1.3, 6.2 + wv * 0.15, 0.6 + wv * 0.4), v3(0, 0, -1)); }
    reach(c, 1 - camS, side(c, 1 - camS, 0.7, 3.4, 0.9), v3(0, -1, 0.3));
    fc = ft < T.idiot + 0.35 ? 'happy' : 'grin'; look = ft < T.idiot + 0.4 ? W.pgHeadP : W.pgHeadP;
    W.stackHand = handOf(c, 1 - camS); W.notesN = 12 - n; W.notesGiven = n;
  } else if (ft < T.office3) {                               // the chase: sprinting down the street
    const p = W.chaseMan(t); place(c, p, Math.PI); walkPose(c, t * 15, 1.15, 1); fc = 'fury'; look = W.chasePg(t);
  } else if (ft < T.l6) {                                    // the plaque; then turning to us, pointing; then tiny at the base
    const p = TW.clone().add(v3(-12.6, BASE, 38.6)); const tn = smooth(T.l4 - 0.1, T.l4 + 0.3, t);
    place(c, p, lerp(Math.PI * 1.25, 0.25, tn)); armsDown(c);
    if (ft >= T.l4) { reach(c, 1 - camS, W.plaqueP.clone().add(v3(1.5, 0.3, 1.2)), v3(0, -1, 0)); fc = 'scream'; look = W.camPos; vis = talkV(4, t); c.torso.rotation.x = -0.06; }
    else { const br = Math.sin(t * 9) * 0.06; c.torso.rotation.x = 0.35 + br; c.hips.position.y -= 0.15; fc = 'angry'; look = W.plaqueP; reach(c, 0, side(c, 0, 0.9, 1.6, 0.9), v3(0, -1, 0.3)); reach(c, 1, side(c, 1, 0.9, 1.6, 0.9), v3(0, -1, 0.3)); }
    if (ft >= T.l5) { place(c, p, 0.5); armsDown(c); fc = 'angry'; look = W.camPos; }
  } else if (ft < T.l9) {                                    // the lobby: at the desk
    const p = LB.clone().add(v3(-1.2, 0, -7.6)); place(c, p, Math.PI); armsDown(c); look = W.gooseHead;
    if (ft >= T.l8) {                                        // HE'S A PIGEON: over the desk, both hands on it
      const k = smooth(T.l8 - 0.08, T.l8 + 0.08, t); c.torso.rotation.x = 0.42 * k; c.hips.position.z = -0.4 * k;
      reach(c, 0, side(c, 0, 1.0, 3.75, 1.6), v3(0, 1, 0)); reach(c, 1, side(c, 1, 1.0, 3.75, 1.6), v3(0, 1, 0)); fc = 'scream'; vis = talkV(8, t);
    } else { fc = ft < T.l7 ? 'skeptic' : 'angry'; reach(c, 1 - camS, side(c, 1 - camS, 1.15, 2.6, 0.2), v3(0, -1, 0)); reach(c, camS, side(c, camS, 1.15, 2.6, 0.2), v3(0, -1, 0)); }
  } else if (ft < T.l11) {                                   // the boardroom: the kick, then the stare-down
    if (ft < T.pulled) {
      const k = smooth(T.kick - 0.35, T.kick, t) * (1 - smooth(T.kick + 0.25, T.kick + 0.6, t));
      place(c, BR.clone().add(v3(-33.5 + smooth(T.kick, T.kick + 0.6, t) * 4, 0, 0)), Math.PI / 2);
      c.legs[W.kickLeg].rotation.x = -1.55 * k; c.knee[W.kickLeg].rotation.x = 0.9 * (1 - k) * k * 2; c.torso.rotation.x = -0.22 * k;
      armsDown(c); c.arms.forEach((a, i) => a.rotation.set(-0.6 * k, 0, 0.5 * c.sx[i] * k)); fc = 'fury';
    } else {
      const k = smooth(T.pulled - 0.1, T.l10 + 0.2, t);
      place(c, BR.clone().add(v3(lerp(-25, -15, k), 0, 6.4)), Math.PI / 2 - 0.25); if (k < 1) walkPose(c, t * 10, 0.9 * (1 - k)); else armsDown(c);
      fc = ft >= T.l10 ? 'scream' : 'angry'; vis = talkV(10, t); look = W.pgHeadP;
      if (ft >= T.l10) { reach(c, W.camSB, side(c, W.camSB, 1.0, 5.6, 1.6), v3(0, 0, -1)); }
    }
  } else if (ft < T.land) { fightMan(t); return; }
  else if (ft < T.l12) {                                      // landed on the whale: crouched
    const p = W.whaleSpot(0); const k = smooth(T.land, T.land + 0.25, t);
    place(c, p, W.whaleYaw(t) + 0.9); armsDown(c); c.root.position.y += (1 - k) * 2;
    c.hips.position.y -= 0.6 * (1 - smooth(T.land + 0.2, T.land + 0.7, t)); c.legs.forEach((l) => { l.rotation.x = -0.6 * (1 - smooth(T.land + 0.2, T.land + 0.7, t)); }); c.knee.forEach((n) => { n.rotation.x = 1.0 * (1 - smooth(T.land + 0.2, T.land + 0.7, t)); });
    fc = 'shocked';
  } else if (ft < T.l13) {                                    // Do NOT ask: pointing at the lens
    const p = W.whaleSpot(0); place(c, p, yawTo(p, W.camPos)); armsDown(c);
    const cp = W.camPos.clone(); const sh = c.root.position.clone().add(v3(0, 4.6, 0)); const tip = sh.clone().add(cp.sub(sh).normalize().multiplyScalar(2.3));
    if (ft < T.passing12) reach(c, W.manPointS, tip.add(v3(0, 0.25 + Math.sin(t * 22) * 0.05, 0)), v3(0, -1, 0)); fc = 'fury'; look = W.camPos; vis = talkV(12, t);
    c.torso.rotation.x = 0.1;
  } else if (ft < T.paid) {                                   // I won: a shoe on the pigeon
    const p = W.whaleSpot(0); place(c, p, W.whaleYaw(t) + 0.3); armsDown(c);
    c.legs[W.kickLeg].rotation.x = -0.5; c.knee[W.kickLeg].rotation.x = 0.25;
    c.arms.forEach((a, i) => a.rotation.set(0, 0, 0.55 * c.sx[i])); c.elbow.forEach((e) => e.rotation.set(-1.9, 0, 0));
    fc = 'smug'; look = W.camPos;
    c.root.updateMatrixWorld(true); const F = c.legs[W.kickLeg].localToWorld(v3(0, -(c.hipY ?? 2) * 0.98, 0.25)); const bk = W.backAt(W.whale.worldToLocal(F.clone()).x, W.whale.worldToLocal(F.clone()).z);
    W.footP = v3(F.x, bk.y, F.z); c.root.position.y += Math.max(-0.2, bk.y + 0.62 - F.y);
  } else if (ft < T.l14) {                                    // the crumbs counted into his palm (kneeling)
    const p = W.whaleSpot(0); place(c, p, W.whaleYaw(t) + 0.3); armsDown(c);
    c.legs[0].rotation.x = -1.3; c.knee[0].rotation.x = 1.4; c.legs[1].rotation.x = 0.05; c.knee[1].rotation.x = 1.6; c.hips.position.y -= 1.35;
    W.palm = side(c, W.camS2, 0.55, 2.55, 1.55); reach(c, W.camS2, W.palm, v3(0, -1, 0.2)); fc = 'skeptic'; look = W.palm;
    W.palmH = handOf(c, W.camS2);
  } else {                                                    // eating them, staring at us, a tear
    const p = W.whaleSpot(0.6); place(c, p, W.whaleYaw(t) + 0.3); sitPose(c, 1, 0.9); c.root.position.y -= 0.2;
    const bite = T.bites.reduce((m, b) => Math.max(m, 1 - Math.min(1, Math.abs(t - b - 0.15) / 0.3)), 0);
    W.palm = side(c, W.camS2, 0.55, 2.1, 1.7); reach(c, W.camS2, lp3(W.palm, side(c, W.camS2, 0.25, 4.25, 0.75), smooth(0, 1, bite)), v3(0, -1, 0.2));
    reach(c, 1 - W.camS2, side(c, 1 - W.camS2, 0.9, 1.6, 1.4), v3(0, -1, 0));
    W.palmH = handOf(c, W.camS2); fc = 'sad'; look = W.camPos; vis = bite > 0.4 && Math.sin(t * 26) > 0 ? 'O' : undefined;
  }
  if (look) lookAtP(c, look, 1, 1.2);
  face(c, fc, t, { viseme: vis });
}

// ================================================================== the fight (one moving shot)
// the pair's progress along the table, then out of the window, down the face, onto the whale
function fightPath(t) {
  const a = clamp((t - T.l10 - 0.4) / (T.window - 0.1 - T.l10 - 0.4));
  const x = lerp(-10, 14, easeInOut(a));
  return x;
}
function chairPose(c, t) {      // the chair held out like a lion tamer's, swung on the clash beats
  const cl = T.clashes.concat(T.wallClash); let sw = 0; for (const b of cl) { const q = (t - b + 0.18) / 0.36; if (q > 0 && q < 1) sw = Math.sin(q * Math.PI * 2) * (cl.indexOf(b) % 2 ? 1 : -1); }
  c.root.updateMatrixWorld(true);
  const p = c.root.localToWorld(v3(sw * 0.8, 3.7 + Math.abs(sw) * 0.3, 1.9 + Math.abs(sw) * 0.5));
  const fw = c.root.localToWorld(v3(sw * 1.2, 3.7, 6)).sub(p).normalize(), up = c.root.localToWorld(v3(0, 1, 0)).sub(c.root.getWorldPosition(v3())).normalize();
  const m = new THREE.Matrix4().lookAt(v3(), fw, up); const q = new THREE.Quaternion().setFromRotationMatrix(m);
  q.multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), -Math.PI / 2));   // the chair's legs point at the pigeon
  W.chair.position.copy(p); W.chair.quaternion.copy(q); W.chair.visible = true; W.chair.updateMatrixWorld(true);
  return sw;
}
function fightMan(t) {
  const c = W.man; const ft = W.ft;
  if (ft < T.glass) {                                       // along the table, chair up
    const x = fightPath(t); const lunge = smooth(T.window - 0.45, T.glass, t);
    place(c, BR.clone().add(v3(x - 3.2 + lunge * 21, 0, 5.4 - lunge * 4.4)), Math.PI / 2 - 0.55 * (1 - lunge)); walkPose(c, t * 13, 0.7 + lunge * 0.5, lunge);
    const sw = chairPose(c, t); c.torso.rotation.y = -sw * 0.25;
    reach(c, 0, W.chair.localToWorld(W.chairGrip[0].clone()), v3(0, -1, 0)); reach(c, 1, W.chair.localToWorld(W.chairGrip[1].clone()), v3(0, -1, 0));
    face(c, 'fury', t); lookAtP(c, W.pgHeadP || c.root.position, 1, 1);
  } else if (ft < T.leap) {                                 // through the glass, then running down the tower's face
    const p = W.wallMan(t); c.root.position.copy(p); c.root.quaternion.setFromRotationMatrix(_m4.makeBasis(v3(0, 0, -1), v3(1, 0, 0), v3(0, -1, 0)));
    if (ft < T.down) { const k = smooth(T.glass, T.down, t); c.root.quaternion.slerp(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)), 1 - k); }
    walkPose(c, t * 16, 1.2, 1); const sw = chairPose(c, t);
    reach(c, 0, W.chair.localToWorld(W.chairGrip[0].clone()), v3(0, -1, 0)); reach(c, 1, W.chair.localToWorld(W.chairGrip[1].clone()), v3(0, -1, 0));
    face(c, 'scream', t);
  } else {                                                   // the leap: an arc onto the whale
    const p = W.leapMan(t); place(c, p, Math.PI / 2); const k = clamp((t - T.leap) / (T.land - T.leap));
    c.root.rotation.x = lerp(-1.2, 0.2, k); c.legs.forEach((l, i) => { l.rotation.x = (i ? 0.6 : -0.8) * Math.sin(t * 9); }); c.arms.forEach((a, i) => a.rotation.set(-2.6, 0, 0.5 * c.sx[i]));
    W.chair.visible = true; W.chair.position.copy(p.clone().add(v3(4 - k * 2, 6 + k * 3, -3))); W.chair.rotation.set(t * 7, t * 4, 0);
    face(c, 'scream', t);
  }
}

// ================================================================== the pigeon's poses
function posePigeon(t) {
  const ft = W.ft; PG.root.visible = true; let head = null; PG.tie.visible = true; PG.sword.visible = false; PG.case.visible = false; PG.flag.visible = false;
  const fold = () => { pgWing(0, 'fold'); pgWing(1, 'fold'); };
  if (ft < T.l2) {                                           // on the mailbox, nose to beak; it bobs, smug
    pgPlace(W.mbTop, Math.PI + 0.95); fold(); head = W.manFace; pgBeak(ft < T.l1 ? 0.2 * Math.max(0, Math.sin(t * 9)) : 0);
    PG.root.position.y += Math.abs(Math.sin(t * 2.2)) * 0.04;
  } else if (ft < T.l3) {                                    // flashback: a wing out for the notes; the salute; the take-off
    if (ft < T.idiot + 0.35) {
      pgPlace(W.mbTop, Math.PI - 0.05); pgWing(1 - PG.camW, 'fold');
      if (ft < T.idiot - 0.1) pgWing(PG.camW, PG.root.localToWorld(v3(PG.sgn[PG.camW] * 0.55 * PG_H, 0.65 * PG_H, 0.75 * PG_H)), { dir2: pd(0, 0.2, 1) });
      else pgWing(PG.camW, PG.head.getWorldPosition(v3()).add(pd(0.35 * PG.sgn[PG.camW], 0.25, 0.15)));        // the salute
      head = W.manFace;
    } else {
      const a = t - T.idiot - 0.35, p = W.mbTop.clone().add(v3(0.6 * a * 8, a * 5 + a * a * 6, -a * 16));
      pgPlace(p, Math.PI + 0.6, { pitch: -0.35 }); const f = Math.sin(t * 26); pgWing(0, 'spread', { flap: f }); pgWing(1, 'spread', { flap: f });
    }
    W.pgHandP = pgHand(PG.camW);
  } else if (ft < T.office3) {                               // carrying the briefcase down the street
    const p = W.chasePg(t); pgPlace(p, Math.PI, { pitch: 0.25 }); const f = Math.sin(t * 24); pgWing(0, 'spread', { flap: f }); pgWing(1, 'spread', { flap: f });
    PG.case.visible = true; PG.case.position.copy(p).add(v3(0, -0.9, 0.2)); PG.case.rotation.set(0, Math.PI / 2, Math.sin(t * 6) * 0.15);
  } else if (ft < T.l9) { PG.root.visible = false; PG.tie.visible = false; return; }
  else if (ft < T.l11) {                                     // the boardroom: at the table's head; the sword drawn
    const p = BR.clone().add(v3(14, W.board.tableH, 0)); const dr = smooth(T.pulled, T.pulled + 0.55, t);
    const hop = ft >= T.l10 ? clamp((t - T.l10 - 0.3) / 0.6) : 0;
    pgPlace(p.clone().add(v3(-hop * 6, Math.sin(hop * Math.PI) * 1.2, 0)), -Math.PI / 2); pgWing(1 - PG.swW, 'fold');
    const low = PG.root.localToWorld(v3(PG.sgn[PG.swW] * 0.6 * PG_H, -0.4 * PG_H, 0.4 * PG_H)), high = PG.root.localToWorld(v3(PG.sgn[PG.swW] * 0.5 * PG_H, 1.35 * PG_H, 0.2 * PG_H));
    pgWing(PG.swW, lp3(low, high, easeOut(dr))); swordInHand(pd(PG.sgn[PG.swW] * 0.1, 1, 0.25 * dr));
    PG.sword.visible = ft >= T.pulled; head = ft >= T.pulled ? W.man.head.getWorldPosition(v3()) : W.doorP;
  } else if (ft < T.land) { fightPigeon(t); return; }
  else if (ft < T.l12) {                                      // flopped on the whale, dazed
    const p = W.whaleSpot(-0.8); pgPlace(p, W.whaleYaw(t) + 2, { roll: 1.3 * smooth(T.land, T.land + 0.3, t) }); pgWing(0, 'spread', { flap: -0.3 }); pgWing(1, 'spread', { flap: -0.3 });
  } else if (ft < T.l13) {
    const p = W.whaleSpot(-0.9); pgPlace(p, W.whaleYaw(t) - 0.7, { roll: 1.4 }); pgWing(0, 'spread', { flap: -0.4 }); pgWing(1, 'spread', { flap: -0.4 });
  } else if (ft < T.paid) {                                   // pinned under the shoe, waving the white flag
    const fp = W.footP || W.whaleSpot(0); pgPlace(fp.clone().add(pd(0, 0, 0).multiplyScalar(0)).add(v3(0, 0.02, 0)), W.whaleYaw(t) + 1.6, { roll: 1.4, scale: 0.95 });
    pgWing(1 - PG.camW, 'spread', { flap: -0.5 }); pgWing(PG.camW, PG.root.localToWorld(v3(PG.sgn[PG.camW] * 0.9 * PG_H, 1.2 * PG_H, 0.2 * PG_H)), { dir2: pd(PG.sgn[PG.camW] * 0.3, 1, 0) });
    PG.flag.visible = true; const h = pgHand(PG.camW); PG.flag.position.copy(h).add(v3(0, -0.35, 0)); PG.flag.rotation.set(0, W.camYaw + Math.PI / 2, Math.sin(t * 11) * 0.35); PG.flag.wave(t);
    pgBeak(0.3);
  } else if (ft < T.l14) {                                    // counting the crumbs into his palm
    const pm = W.palm || W.whaleSpot(0); const p = W.whaleSpot(1.15); pgPlace(p, yawTo(p, pm), {}); pgWing(1 - PG.camW, 'fold');
    const ci = T.crumbT.findIndex((x) => x > t); const ph = ci < 0 ? 1 : clamp(1 - (T.crumbT[ci] - t) / 0.2);
    pgWing(PG.camW, (W.palmH || pm).clone().add(v3(0, 0.55 + 0.35 * Math.sin(ph * Math.PI), 0)), { dir2: pd(0, -0.6, 1) }); head = W.palmH || pm; pgBeak(0.15 * Math.sin(t * 20));
  } else {                                                    // patting his knee
    const p = W.whaleSpot(1.3); const kn = W.kneeP || p; pgPlace(p, yawTo(p, kn), {}); pgWing(1 - PG.camW, 'fold');
    const pat = Math.abs(Math.sin(t * 6.5)); pgWing(PG.camW, kn.clone().add(v3(0, 0.35 + pat * 0.5, 0)), { dir2: pd(0, -0.3, 1) }); head = W.man.head.getWorldPosition(v3());
  }
  pgHead(head);
  W.pgHeadP = PG.head.getWorldPosition(v3());
}
function swordInHand(dirW) {
  const s = PG.swW, w = PG.wings[s]; const a = pgHand(s); w.updateMatrixWorld(true);
  const d = dirW ? dirW.clone().normalize() : w.localToWorld(v3((s ? -1 : 1) * PG.wingL * 2, 0, 0)).sub(w.getWorldPosition(v3())).normalize();
  PG.sword.position.copy(a).addScaledVector(d, -0.3); PG.sword.quaternion.setFromUnitVectors(v3(0, 1, 0), d); PG.sword.visible = true; PG.sword.updateMatrixWorld(true);
}
function fightPigeon(t) {
  const ft = W.ft; let p, yaw;
  const cl = T.clashes.concat(T.wallClash); let ph = 0, idx = 0; for (let i = 0; i < cl.length; i++) { const q = (t - cl[i] + 0.2) / 0.32; if (q > 0 && q < 1) { ph = q; idx = i; } }
  const slash = ph > 0 ? Math.sin(ph * Math.PI) : 0, dirS = idx % 2 ? 1 : -1;
  if (ft < T.glass) {
    const x = fightPath(t), lunge = smooth(T.window - 0.45, T.glass, t);
    p = BR.clone().add(v3(x + 2 + lunge * 18, W.board.tableH + Math.abs(Math.sin(t * 7)) * 1.2 * (1 - lunge) + lunge * 4, -0.6 + lunge * 0.4)); yaw = -Math.PI / 2 + 0.5;
    pgPlace(p, yaw); const f = Math.sin(t * 22); pgWing(1 - PG.swW, 'spread', { flap: f * 0.8 });
  } else if (ft < T.leap) {
    const m = W.wallMan(t); p = m.clone().add(v3(3.2, 2.8 + Math.sin(t * 5) * 0.6, 1.5)); pgPlace(p, Math.PI / 2, { pitch: 1.2 }); const f = Math.sin(t * 22); pgWing(1 - PG.swW, 'spread', { flap: f });
  } else { p = W.leapMan(t).add(v3(2.5, 3, 2)); pgPlace(p, Math.PI / 2, { pitch: 0.6, roll: t * 9 }); pgWing(0, 'spread', { flap: Math.sin(t * 30) }); pgWing(1, 'spread', { flap: Math.sin(t * 30) }); }
  // the sword wing: wound up, then cut across (alternating sides)
  const sh = PG.wings[PG.swW].getWorldPosition(v3());
  const wind = pd(PG.sgn[PG.swW] * 0.5 * -dirS, 1, -0.3), cut = pd(PG.sgn[PG.swW] * 0.6 * dirS, -0.4, 1);
  const d = wind.clone().lerp(cut, easeInOut(ph)).normalize();
  pgWing(PG.swW, sh.clone().addScaledVector(d, PG_H * 0.6)); swordInHand(d.clone().add(pd(0, 0.5, 0.3)));
  pgHead(W.man.head.getWorldPosition(v3()));
  W.pgHeadP = PG.head.getWorldPosition(v3());
}

// ================================================================== the goose
function poseGoose(t) {
  const ft = W.ft, g = W.goose; g.visible = ft >= T.l6 && ft < T.l9;
  if (!g.visible) return;
  g.position.copy(LB).add(v3(qn('gx', 0.2), 0, qn('gz', -16.4))); g.rotation.set(0, 0.05, 0);
  let tilt = Math.sin(t * 1.7) * 0.03;
  if (ft >= T.squeeze - 0.2 && ft < T.l8) { const tp = Math.max(0, Math.sin((t - T.three + 0.6) * 9)); tilt = 0.32 + 0.1 * tp * (ft > T.three - 0.6 ? 1 : 0); }
  if (ft >= T.l8) tilt = -0.32 * smooth(T.l8, T.l8 + 0.15, t) + Math.sin(t * 40) * 0.04 * (1 - smooth(T.l8 + 0.2, T.l9, t));
  g.rotation.x = tilt; g.updateMatrixWorld(true);
  W.gooseHead = g.localToWorld(W.gooseHeadL.clone());
  if (Q.get('gdbg')) { const bb = new THREE.Box3().setFromObject(g); let n = 0, vis = 0; g.traverse((m) => { if (m.isMesh) { n++; if (m.visible) vis++; } }); console.warn('goose at ' + JSON.stringify([bb.min.toArray(), bb.max.toArray()]) + ' meshes ' + n + ' vis ' + vis + ' ' + g.visible + ' ' + g.parent?.type); }
}

// ================================================================== props / particles
function propsAt(t) {
  const ft = W.ft;
  W.iou.visible = ft < T.l2; if (W.iou.visible) { W.iou.position.set(W.mbBox.max.x + 0.04, W.mbBox.min.y + MB_H * 0.6, MB.z); W.iou.rotation.set(0, Math.PI / 2, 0.06); }
  // notes: the stack in his hand, the pile in the wing
  const fl = ft >= T.l2 && ft < T.l3; W.notes.forEach((n, i) => { n.visible = false; });
  if (fl) { const given = W.notesGiven || 0;
    W.notes.forEach((n, i) => { n.visible = true; if (i < given && W.pgHandP && ft < T.idiot + 0.35) { n.position.copy(W.pgHandP).add(v3(0, 0.12 + i * 0.018, 0)); n.rotation.set(-Math.PI / 2, 0, i * 0.2); }
      else if (i < given) { const a = t - T.idiot - 0.35; n.position.copy(W.pgHandP || W.mbTop).add(v3(0, -0.3, 0)); n.rotation.set(-Math.PI / 2 + a, 0, i); }
      else if (W.stackHand) { n.position.copy(W.stackHand).add(v3(0, 0.05 + i * 0.012, 0)); n.rotation.set(-Math.PI / 2, 0, 0.4); } }); }
  W.city.visible = ft < T.office3;
  const inT = ft >= T.office3; W.towerG.visible = inT; W.sea.visible = inT; W.clouds.visible = inT;
  W.lobby.visible = ft >= T.l6 && ft < T.l9; W.board.visible = ft >= T.l9 && ft < T.land;
  W.tower.shell.visible = !(ft >= T.l6 && ft < T.glass);
  W.tower.boardFace.visible = ft < T.l9;
  W.chair.visible = false;
  // the doors
  W.board.leaves.forEach((pv, i) => { const a = t - T.kick; pv.position.set(-W.board.W / 2, 0, pv.leaf.userData.s * 3); pv.rotation.set(0, 0, 0);
    if (a > 0) { const s = pv.leaf.userData.s; pv.position.add(v3(a * 26, Math.max(-4.5 + 0.25, 2.5 * a - 9 * a * a), s * a * 6)); pv.rotation.set(s * a * 3, -s * Math.min(1.5, a * 6), s * a * 2.4); } });
  // the window panes: the one they go through disappears at the glass
  W.board.panes.forEach((p) => { p.visible = !(ft >= T.glass && Math.abs(p.userData.z - 5.5) < 6); });
  // the whale
  const wp = W.whalePos(t); W.whale.position.copy(wp); W.whale.rotation.set(0, W.whaleYaw(t), 0);
  const bob = waveAt(wp.x, wp.z, t, 0.6); W.whale.position.y += bob.h * 0.5 - (ft > T.land && ft < T.land + 0.6 ? Math.sin((t - T.land) / 0.6 * Math.PI) * 1.4 : 0);
  W.whale.updateMatrixWorld(true);
  // the whale's eye slides to the lens
  { const k = smooth(T.passing12 + 0.05, T.passing12 + 0.55, t); W.pupil.position.copy(W.pupil0).add(v3(W.eyeSlide * k * 0.55, 0.05 * k, 0)); }
  // the plaque position (world)
  W.plaqueP = W.tower.plaque.getWorldPosition(v3());
  // crumbs: in the wing, then in the palm; then eaten
  W.crumbs.forEach((cr, i) => { cr.visible = false; if (ft < T.paid || !W.palmH) return; const t0 = T.crumbT[i];
    if (ft < T.l14) { if (t < t0 - 0.2) return; const k = smooth(t0 - 0.2, t0, t); cr.visible = true; const from = pgHand(PG.camW), to = W.palmH.clone().add(v3((R(i) - 0.5) * 0.35, 0.12 + (i % 4) * 0.03, (R(i + 3) - 0.5) * 0.3)); cr.position.copy(lp3(from, to, k)).add(v3(0, Math.sin(k * Math.PI) * 0.25, 0)); }
    else { const eaten = T.bites.filter((b) => t > b + 0.2).length * 4; if (i < eaten) return; cr.visible = true; cr.position.copy(W.palmH).add(v3((R(i) - 0.5) * 0.35, 0.12 + (i % 4) * 0.03, (R(i + 3) - 0.5) * 0.3)); } });
  // the count on screen
  W.count.visible = ft >= T.paid && ft < T.l14 && !!W.palmH && t >= T.crumbT[0];
  if (W.count.visible) { const n = T.crumbT.filter((x) => t >= x).length; W.countSet(n); W.count.position.copy(W.palmH).add(v3(0, 1.9, 0)); const k = n ? clamp((t - T.crumbT[n - 1]) / 0.12) : 0; W.count.scale.set(1.6 * (1.25 - 0.25 * k), 1.6 * (1.25 - 0.25 * k), 1); }
  // a tear
  W.tear.visible = ft >= T.l14; if (W.tear.visible) { const k = ((t - T.l14) % 1.6) / 1.6; W.man.root.updateMatrixWorld(true); W.tear.position.copy(W.man.head.localToWorld(v3(W.tearX, 0.95 - k * 0.6, 0.68))); W.tear.scale.setScalar(0.11 + 0.03 * Math.sin(k * 3)); }
}
function particles(t) {
  const ft = W.ft, sp = [], sl = [], dl = [], pp = [];
  // the shout blows the desk's papers away
  if (ft >= T.l8 && ft < T.l9) for (let i = 0; i < 26; i++) pp.push({ t0: T.l8 + 0.08 + R(i) * 0.15, pos: LB.clone().add(v3((R(i + 1) - 0.5) * 5, 3.9, -12 + (R(i + 2) - 0.5) * 1.5)), vel: v3((R(i + 3) - 0.5) * 10, 5 + R(i + 4) * 6, -9 - R(i + 5) * 7), dur: 2.0, g: 2, spin: 6 });
  // the doors: splinters, dust
  if (ft >= T.kick - 0.02 && ft < T.l11) {
    const d0 = BR.clone().add(v3(-32, 4.5, 0));
    for (let j = 0; j < 90; j++) sl.push({ t0: T.kick + R(j) * 0.08, pos: d0.clone().add(v3(0, (R(j + 1) - 0.5) * 8, (R(j + 2) - 0.5) * 6)), vel: v3(14 + R(j + 3) * 20, (R(j + 4) - 0.3) * 12, (R(j + 5) - 0.5) * 18), dur: 1.6, size: 0.25 + R(j + 6) * 0.35, len: 1 + R(j + 7) * 3, color: j % 3 ? '#8a5a38' : '#5a3420', g: 30, floor: BR.y + 0.1, spin: 12 });
    for (let j = 0; j < 22; j++) dl.push({ t0: T.kick + j * 0.012, pos: d0.clone().add(v3(1, (R(j) - 0.5) * 6, (R(j + 9) - 0.5) * 6)), vel: v3(6 + R(j + 2) * 8, R(j + 3) * 2, (R(j + 4) - 0.5) * 8), size: 4, grow: 2.4, dur: 1.8, color: '#d8cbb5', alpha: 0.6, rise: 0.6 });
  }
  // the clashes: sparks at the blade, papers and feathers off the table
  if (ft >= T.l10 && ft < T.land) {
    const cl = T.clashes.concat(T.wallClash);
    cl.forEach((b, i) => { if (t < b - 0.01 || t > b + 0.7) return; const at = W.clashAt(b); for (let j = 0; j < 22; j++) { const d = v3(R(i * 40 + j) - 0.5, R(i * 40 + j + 1) - 0.2, R(i * 40 + j + 2) - 0.5).normalize(); sp.push({ t0: b, pos: at, vel: d.multiplyScalar(14 + R(i + j) * 20), dur: 0.35 + R(j) * 0.2, size: 1.2, len: 0.025, color: j % 3 ? '#ffd27a' : '#fff3c4', g: 26 }); } });
    if (ft < T.glass) for (let i = 0; i < 40; i++) { const t0 = T.l11 + R(i) * (T.window - T.l11); pp.push({ t0, pos: BR.clone().add(v3(fightPath(t0) + (R(i + 1) - 0.5) * 6, W.board.tableH + 0.3, (R(i + 2) - 0.5) * 6)), vel: v3((R(i + 3) - 0.5) * 8, 4 + R(i + 4) * 5, (R(i + 5) - 0.5) * 8), dur: 1.6, g: 3, floor: BR.y + 0.05 }); }
    for (let i = 0; i < 50; i++) { const t0 = T.l10 + 0.5 + R(i + 70) * (T.land - T.l10 - 0.5); const at = W.pgAt(t0); sl.push({ t0, pos: at, vel: v3((R(i + 71) - 0.5) * 4, (R(i + 72) - 0.5) * 3, (R(i + 73) - 0.5) * 4), dur: 1.4, size: 0.3, len: 0.9, color: i % 2 ? '#9aa1a8' : '#e9ecef', g: 2, spin: 5 }); }
  }
  // the glass: shards out of the window (they fall with the fighters)
  if (ft >= T.glass && ft < T.land + 0.5) for (let j = 0; j < 140; j++) { const p0 = v3(FACE_X, BR.y + 1 + R(j) * 10, BR.z + 5.5 + (R(j + 1) - 0.5) * 10);
    sl.push({ t0: T.glass + R(j + 2) * 0.05, pos: p0, vel: v3(8 + R(j + 3) * 14, (R(j + 4) - 0.3) * 8, (R(j + 5) - 0.5) * 12), dur: 3.5, size: 0.35 + R(j + 6) * 0.5, len: 0.12, color: j % 2 ? '#cfe8f6' : '#9cc6dd', g: 22, spin: 9 }); }
  // the landing: spray (smoke sprites, white) round the whale
  if (ft >= T.land - 0.05 && ft < T.l13) { const w = W.whale.position; for (let j = 0; j < 36; j++) { const a = j / 36 * 6.283; dl.push({ t0: T.land + R(j) * 0.08, pos: w.clone().add(v3(Math.cos(a) * 9, 1, Math.sin(a) * 26)), vel: v3(Math.cos(a) * 6, 14 + R(j + 1) * 10, Math.sin(a) * 9), size: 5, grow: 2.2, dur: 1.8, color: '#f4fbff', alpha: 0.8, rise: -6 }); } }
  W.sparks.set(t, sp); W.spl.set(t, sl); W.smoke.set(t, dl); W.paper.set(t, pp);
}

// ================================================================== shots (9:16)
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  const mp = () => W.man.root.position;
  add('hook', 0, (u) => ({ pos: MB.clone().add(v3(qn('hx', 7.4) - u * 0.6, 4.3, qn('hz', 3.0) - u * 0.2)), look: MB.clone().add(v3(0, 3.5, -0.9)), fov: 52 }));
  add('twelve', T.l1, (u, t) => { const k = easeOut(clamp((t - T.l1) / 0.12)); return { pos: MB.clone().add(v3(lerp(7.2, 2.3, k), lerp(4.3, 5.0, k), lerp(2.9, 2.2, k))), look: MB.clone().add(v3(lerp(0, -0.2, k), lerp(3.5, 4.45, k), lerp(-0.9, -1.4, k))), fov: lerp(52, 50, k) }; });
  add('lent', T.l2, (u) => ({ pos: MB.clone().add(v3(7.6 - u * 0.8, 4.9, 3.6 - u * 0.4)), look: MB.clone().add(v3(-0.4, 3.9 + u * 0.4, -1.4)), fov: 52 }));
  add('chase', T.l3, (u, t) => { const m = W.chaseMan(t); return { pos: m.clone().add(v3(5.5, 4.2, -15)), look: m.clone().add(v3(0.5, 4.6, -4)), fov: 54 }; });
  add('plaque', T.office3, (u) => ({ pos: TW.clone().add(v3(-8.5 - u * 0.6, BASE + 4.8, 53 - u * 1.5)), look: TW.clone().add(v3(-15.5, BASE + 4.6, 35)), fov: 56 }));
  add('tilt', T.l5, (u) => { const e = easeInOut(u); return { pos: TW.clone().add(v3(60, BASE + 14 + e * 160, 175 - e * 20)), look: TW.clone().add(v3(0, BASE + lerp(25, 520, e), 20)), fov: 58 }; });
  add('goose', T.l6, (u) => ({ pos: LB.clone().add(v3(4.4 - u * 0.5, 6.6, -3.0 - u * 1.0)), look: LB.clone().add(v3(-0.2, 5.6, -15)), fov: 50 }));
  add('diary', T.three - 0.55, (u) => ({ pos: LB.clone().add(v3(2.6, 7.0, -8.6 - u * 0.4)), look: LB.clone().add(v3(0.9, 3.9, -12.3)), fov: 44 }));
  add('shout', T.l8 - 0.05, (u) => ({ pos: LB.clone().add(v3(9.5 - u, 7.2, -2.5)), look: LB.clone().add(v3(-0.8, 5.6, -12.4)), fov: 56 }));
  add('door', T.l9, (u) => ({ pos: BR.clone().add(v3(-15.5 + u * 0.5, 4.8, 7.5)), look: BR.clone().add(v3(-31, 4.3, 0)), fov: 56 }));
  add('draw', T.pulled - 0.06, (u) => ({ pos: BR.clone().add(v3(4.5 + u * 1.2, 5.0, 6.2)), look: BR.clone().add(v3(14, 4.0, 0)), fov: 50 }));
  add('sword', T.l10, (u) => ({ pos: BR.clone().add(v3(17.5 - u, 5.0, 0.6)), look: BR.clone().add(v3(-13, 2.6, 3.2)), fov: 40 }));
  // THE FIGHT: an orbit down the table (it follows the pair), a push-in, out through the window with them, falling down the face
  add('fight', T.l11, (u, t) => {
    if (t < T.glass) { const x = fightPath(t), c = BR.clone().add(v3(x - 0.6, 3.4, 2.4)); const a = lerp(2.0, 0.55, smooth(T.l11, T.window, t)), r = lerp(12.5, 11, smooth(T.out - 0.2, T.glass, t));
      const lk = lp3(c, BR.clone().add(v3(28, 5, 3)), smooth(T.window - 0.4, T.glass, t)); return { pos: c.clone().add(v3(-Math.cos(a) * r * 0.6, 3.2, Math.sin(a) * r)), look: lk, fov: 56 }; }
    const m = W.wallMan(Math.min(t, T.leap)); const k = smooth(T.glass, T.down + 0.2, t);
    const off = lp3(v3(5, 4, 12), v3(10, 5, 11), k); return { pos: m.clone().add(off), look: m.clone().add(v3(lerp(2, -1, k), lerp(2, -4, k), 0)), fov: 58 };
  });
  add('landing', T.onto - 0.02, (u, t) => { const w = W.whalePos(t), m = W.man.root.position; const k = smooth(T.leap, T.land + 0.3, t); return { pos: lp3(m.clone().add(v3(13, 3, 12)), w.clone().add(v3(30, 12, 26)), k), look: lp3(m.clone().add(v3(0, 2, 0)), lp3(m, w, 0.4).add(v3(0, 3, 0)), k), fov: 56 }; });
  add('point', T.l12, (u) => { const m = W.whaleSpot(0); return { pos: W.whaleFront(m, 11.5 - u * 1.2, 5.6), look: m.clone().add(v3(0, 4.0, 0)), fov: 54 }; });
  add('eye', T.passing12 - 0.08, (u) => ({ pos: W.eyeW().add(W.eyeOut.clone().multiplyScalar(7.5 - u)), look: W.eyeW(), fov: 44 }));
  add('won', T.won - 0.05, (u) => { const f = W.footP || W.whaleSpot(0); return { pos: W.frontOf(qn('wa', 0.75), 7.5 - u * 0.5, 2.0), look: f.clone().add(v3(0, 1.6, 0)), fov: 52 }; });
  add('crumbs', T.paid - 0.05, (u) => { const m = W.man.root.position; return { pos: W.frontOf(qn('ca', 0.55), 7.6 - u * 0.8, 3.9), look: m.clone().add(v3(0, 2.4, 0)), fov: 52 }; });
  add('eat', T.l14, (u) => { const m = W.man.root.position; return { pos: W.frontOf(qn('ea', 0.45), 8.2 - u * 1.2, 3.6), look: m.clone().add(v3(0, 2.6, 0)), fov: 52 }; });
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

function colourAt(t) {
  const cm = W.cm, ft = W.ft;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (ft >= T.l2 && ft < T.l3) return cm.set({ mono: 1, tint: '#d9b27a', tintAmt: 0.55, contrast: 1.08 });   // the flashback: sepia
  return cm.set({ mono: 0 });
}
function vfx(t, cam) {
  const im = W.impact.uniforms, ft = W.ft; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  const at = (p) => K.setImpactTargetWorldPos(W.impact, p, cam);
  if (ft >= T.kick && ft < T.kick + 2 / 60) { im.uImpactMode.value = 3; im.uImpactFrame.value = 1; at(BR.clone().add(v3(-31, 4.5, 0))); }
  if (ft >= T.glass && ft < T.glass + 2 / 60) { im.uImpactMode.value = 1; im.uImpactFrame.value = 1; at(v3(FACE_X, BR.y + 5, BR.z + 5)); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); at(p); } };
  sw(T.kick, 0.45, 0.03, BR.clone().add(v3(-31, 4.5, 0))); sw(T.glass + 0.03, 0.5, 0.035, v3(FACE_X, BR.y + 5, BR.z + 5)); sw(T.land, 0.5, 0.025, W.whale.position.clone().add(v3(0, 6, 0)));
  if (im.uChroma) im.uChroma.value = 0;
  const sh = W.shotName, f = (a, d, s) => (ft > a && ft < a + d ? s * (1 - (ft - a) / d) : 0);
  const fall = ft >= T.down && ft < T.leap;
  W.afx.set(ft, { streak: sh === 'chase' ? 0.5 : fall ? 0.7 : (sh === 'fight' && ft >= T.out) ? 0.45 : 0, angle: fall ? 1.5708 : sh === 'chase' ? 0.1 : 0.2,
    focus: Math.max(f(T.l1, 0.5, 0.8), f(T.l4, 0.45, 0.6), f(T.l8, 0.6, 0.85), f(T.kick, 0.45, 0.9), f(T.l10, 0.45, 0.7), f(T.land, 0.45, 0.8), f(T.not - 0.05, 0.4, 0.6), sh === 'fight' && ft < T.out ? 0.25 : 0), cx: 0.5, cy: 0.45 });
  // the sword's trail: the blade at earlier times (the pigeon re-posed; it is pure in t)
  if (PG.sword.visible && ft >= T.l10 && ft < T.land) {
    const samples = []; const keep = W.pgSnapshot();
    for (let i = 0; i < 9; i++) { const tt = t - i / 120; W.ft = ft - i / 120; posePigeon(tt); PG.sword.updateMatrixWorld(true); samples.push({ base: PG.sword.localToWorld(v3(0, 0.45, 0)), tip: PG.sword.localToWorld(v3(0, W.bladeL, 0)) }); }
    W.ft = ft; keep(); posePigeon(t); W.trail.visible = true; W.trail.set(samples);
  } else W.trail.visible = false;
}
function envAt() { const ft = W.ft, nm = shotAt(W.shots, ft).name; if (nm === 'diary') return W.DIARY; if (nm === 'door' || nm === 'sword') return W.DOOR; if (ft >= T.l6 && ft < T.l9) return W.LOBBY; if (ft >= T.l9 && ft < T.glass) return W.BOARD; return W.ENV; }

function renderAt(t) {
  const ft = ctx.sub && ctx.pro ? t + ctx.pro.shutter * ctx.sub.i / ctx.sub.N : t;   // the frame's own time (cuts, switches)
  W.ft = ft;
  const env = envAt(); applyEnv(ctx, env);
  let sh = shotAt(W.shots, ft); W.shotName = sh.name; W.camPos = sh.pos.clone(); W.camYaw = Math.atan2(sh.pos.x - sh.look.x, sh.pos.z - sh.look.z);
  for (let pass = 0; pass < 2; pass++) { propsAt(t); poseGoose(t); poseMan(t); W.man.root.updateMatrixWorld(true); W.manFace = W.man.head.localToWorld(v3(0, 0.75, 0.7)); posePigeon(t); W.scene.updateMatrixWorld(true); }
  W.kneeP = W.man.knee ? W.man.knee[W.camS2].getWorldPosition(v3()) : null;
  sh = shotAt(W.shots, ft); W.shotName = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const sk = (a, d, s) => (ft > a && ft < a + d ? s * (1 - (ft - a) / d) : 0);
  const shake = Math.max(sk(T.kick, 0.4, 1.1), sk(T.glass, 0.35, 0.9), sk(T.land, 0.5, 1.2), sk(T.l1, 0.25, 0.5), sk(T.l8, 0.4, 0.5), ...T.clashes.map((b) => sk(b, 0.12, 0.35)));
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(ft * 61) * d, Math.sin(ft * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  vfx(t, cam);
  particles(t); W.sea.update(t, W.ENV.sunDir); W.scene.updateMatrixWorld(true);
  colourAt(t);
  const flash = (ft > T.glass && ft < T.glass + 0.08 ? 0.35 : 0) + (ft > T.kick && ft < T.kick + 0.06 ? 0.25 : 0);
  const steady = ['hook', 'twelve', 'diary', 'eye', 'won', 'plaque'].includes(sh.name);
  const span = ['tilt', 'landing'].includes(sh.name) ? 400 : ['fight', 'chase'].includes(sh.name) ? 80 : 40;
  frame(ctx, t, sh, { steady, shake: 0, flash, flashColor: '#ffffff', shadowSpan: span, capT: ft });
  return sh.name;
}

// ================================================================== setup
async function pfModel(id) { const g = await new GLTFLoader().loadAsync(`/web/assets/polyfork/${id}.glb`); g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); return g.scene; }
const sized = (o, studs, axis = 'y') => { const b = new THREE.Box3().setFromObject(o), s = b.getSize(v3()); const g = new THREE.Group(); g.add(o); o.position.set(-(b.min.x + b.max.x) / 2, -b.min.y, -(b.min.z + b.max.z) / 2); g.scale.setScalar(studs / s[axis]); return g; };

export async function setup() {
  ctx = await initStage('ep806', { look: 'pro', avatars: [MAN] });
  timeline();
  const { scene, camera } = ctx; W.scene = scene; camera.far = 40000; camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '86px', top: '1330px', webkitTextStroke: '16px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  await loadAlti(['neutral', 'happy', 'smug', 'skeptic', 'angry', 'fury', 'scream', 'grin', 'sad', 'shocked']);
  W.ENV = { ...DAY, ...P({ top: '#3a86e2', horizon: '#cfe6f7', haze: '#d4e6f2', sunColor: '#fff0d6', hemiSky: '#d9ecff', hemiGround: '#8a8f86' }),
    sunDir: v3(0.62, 0.6, 0.5), sunI: 3.1, sunDisc: 0, hemiI: 0.9, amb: 0.16, envI: 0.45, exposure: 1.0, bloom: 0.03, vig: 0, saturation: 1.15, contrast: 1.05,
    clarity: 0.3, bounce: 0.4, fogNear: 1400, fogFar: 9000, stars: 0, moon: 0, win: 0, lamp: 0 };
  W.LOBBY = { ...W.ENV, hemiI: 1.25, amb: 0.3, sunI: 2.2, exposure: 1.05 };
  W.BOARD = { ...W.ENV, sunDir: v3(0.8, 0.42, 0.35), hemiI: 1.0, amb: 0.24, exposure: 0.86 };
  W.DIARY = { ...W.LOBBY, exposure: 0.64, hemiI: 0.9 };
  W.DOOR = { ...W.BOARD, exposure: 0.72 };
  await loadPF(PF801); await loadPF(PFIDS);
  // ---- the city street, the bank ----
  W.city = new THREE.Group(); scene.add(W.city);
  street(W.city);
  W.bank = placeBuilding(W.city, 'classical-bank-04954e', -1, 60);
  facades(W.city, { zFrom: 230, zTo: -400, reserve: [{ side: -1, z0: 18, z1: 62 }], seed: 8 });
  { const mb = pf('mailbox-8e36e8', { parent: W.city }); const b = new THREE.Box3().setFromObject(mb), h = b.max.y - b.min.y; mb.scale.multiplyScalar(MB_H / h); mb.position.set(MB.x, MB.y, MB.z); mb.rotation.y = Math.PI / 2;
    mb.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(mb); W.mbTop = v3(MB.x, b2.max.y, MB.z); W.mbBox = b2; }
  W.chaseMan = (t) => v3(-3, 0, -10 - (t - T.followed + 0.2) * 30);
  W.chasePg = (t) => W.chaseMan(t).add(v3(1.5, 6.5 + Math.sin(t * 6) * 0.5, -10));
  // ---- the tower in the sea ----
  W.towerG = new THREE.Group(); W.towerG.position.copy(TW); scene.add(W.towerG);
  W.tower = X.tower({ floors: FLOORS, fh: FH, plinthH: BASE }); W.towerG.add(W.tower);
  W.clouds = new THREE.Group(); W.clouds.position.copy(TW); scene.add(W.clouds);
  W.clouds.add(X.cloudMass({ y0: 330, y1: 432, r0: 58, r1: 270, n: 300, seed: 3 }));
  { const cb = W['pf_cloud'] = await pfModel('summit-cloud-bank-c93c6b'); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.3, c = sized(cb.clone(true), 70 + R(i) * 50, 'x'); c.position.set(Math.cos(a) * (55 + R(i + 2) * 40), 335 + R(i + 1) * 70, Math.sin(a) * (55 + R(i + 2) * 40)); c.rotation.y = a; c.scale.y *= 1.6; c.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.material = o.material.clone(); o.material.color.set('#f4f7fb'); } }); W.clouds.add(c); } }
  W.sea = seaWater({ swell: 0.7, near: 260 }); W.sea.position.set(TW.x, 0, TW.z); scene.add(W.sea);
  // ---- the lobby ----
  W.lobby = X.lobby(62, 19); W.lobby.position.copy(LB); scene.add(W.lobby);
  { const d = sized(await pfModel('grand-front-desk-run-84d70a'), 9.5, 'x'); d.position.set(0, 0, -12.2); W.lobby.add(d); const b = new THREE.Box3().setFromObject(d); W.deskTop = b.max.y; }
  for (const x of [-22, 22]) { const l = sized(await pfModel('floor-lamp-f0ba3f'), 6.5); l.position.set(x, 0, -24); W.lobby.add(l); }
  { const pl = new THREE.PointLight('#ffe8c8', 900, 60, 2); pl.position.set(0, 15, -4); W.lobby.add(pl); }
  W.diary = X.diary(2.2); W.diary.position.set(1.1, W.deskTop + 0.07, -12.4); W.lobby.add(W.diary);
  { const o = SkeletonUtils.clone((await new GLTFLoader().loadAsync('/web/assets/models/sf806_goose/model.glb')).scene); o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; } }); W.gooseM = fitModel(o, { size: 7.4 / S, hide: ['Icosphere'] }); W.goose = new THREE.Group(); W.goose.add(W.gooseM); scene.add(W.goose);
    W.goose.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(W.goose, true); W.gooseM.position.y -= b.min.y; b.translate(v3(0, -b.min.y, 0)); W.gooseBox = b;
    // the head: the top of the model, at its front (+z)
    W.gooseHeadL = v3((b.min.x + b.max.x) / 2, b.max.y - 0.55, b.max.z - 0.4);
    W.glasses = X.glassesChain(0.75); W.glasses.position.copy(W.gooseHeadL).add(v3(0, 0.05, 0.42)); W.goose.add(W.glasses); }
  // ---- the boardroom ----
  W.board = X.boardroom({ W: 64, D: 44, H: FH, tableL: 30, tableW: 8, tableH: 2.7 }); W.board.position.copy(BR); scene.add(W.board);
  { const pl = new THREE.PointLight('#fff1dc', 700, 70, 2); pl.position.set(-6, FH - 1.5, 0); W.board.add(pl); }
  W.chairs = []; { const cs = await pfModel('task-chair-ccd944'); for (let i = 0; i < 8; i++) { const c = sized(cs.clone(true), 3.6); const x = -11 + (i >> 1) * 7.2, s = i % 2 ? 1 : -1; c.position.set(x, 0, s * 6.3); c.rotation.y = s > 0 ? Math.PI : 0; W.board.add(c); W.chairs.push(c); }
    W.chair = sized(cs.clone(true), 3.6); scene.add(W.chair); W.chairGrip = [v3(-0.25, 0.9, -0.12), v3(0.25, 0.9, -0.12)].map((p) => p);   // in the chair's own (pre-scale) units: fixed below
    const b = new THREE.Box3().setFromObject(W.chair); const sz = b.getSize(v3()); const sc = W.chair.scale.x; W.chairGrip = [v3(-sz.x * 0.42 / sc, sz.y * 0.88 / sc, -sz.z * 0.4 / sc), v3(sz.x * 0.42 / sc, sz.y * 0.88 / sc, -sz.z * 0.4 / sc)]; }
  W.doorP = BR.clone().add(v3(-31, 4.5, 0));
  // ---- the whale ----
  { const o = await loadModel('sf806_whale'); const g = fitModel(o, { size: 72 / S, axis: 'z', centre: true }); W.whaleM = g; W.whale = new THREE.Group(); W.whale.add(g); scene.add(W.whale);
    const b = new THREE.Box3().setFromObject(g); W.whaleBox = b; g.position.y = -b.max.y * 0.62; g.rotation.y = qn('whaleflip', 0) ? Math.PI : 0;
    g.traverse((m) => { if (m.isMesh) { m.material.color?.multiplyScalar(1.25); } }); }
  const WV = 7.5;                         // studs a second (it passes)
  W.whaleYaw = () => 0;                   // swims towards +z
  W.whalePos = (t) => v3(WH_X, 0, TW.z - 30 + (t - T.land) * WV);
  // a point on the whale's back: s along its length (studs/10 from the middle), the back's height by a ray
  const ray = new THREE.Raycaster();
  W.backAt = (lx, lz) => { W.whale.updateMatrixWorld(true); const o = W.whale.localToWorld(v3(lx, 60, lz)); ray.set(o, v3(0, -1, 0)); const h = ray.intersectObject(W.whaleM, true)[0]; return h ? h.point : W.whale.localToWorld(v3(lx, 4, lz)); };
  W.whaleSpot = (s) => W.backAt(s * 2.2, 4 + s * 0.4);
  W.whaleFront = (m, d, h, a = 0) => { const yaw = W.whaleYaw() + Math.PI / 2 + 0.55 + a; return m.clone().add(v3(Math.sin(yaw) * d, h, Math.cos(yaw) * d)); };
  // the eye: a code eye on the whale's head (its +x side), the pupil slides to the lens
  { const b = W.whaleBox; const hz = qn('whaleflip', 0) ? b.min.z + (b.max.z - b.min.z) * 0.14 : b.max.z - (b.max.z - b.min.z) * 0.14;
    const ex = b.max.x * 0.42, ey = (b.max.y - b.min.y) * 0.08 + g0(b);
    function g0(bb) { return bb.min.y + (bb.max.y - bb.min.y) * 0.32 - (bb.max.y * 0.62); }
    const eye = new THREE.Group(); eye.position.set(ex, ey, hz); W.whale.add(eye); W.eye = eye;
    const sc = new THREE.Mesh(new THREE.SphereGeometry(0.85, 24, 16), X.std('#f2efe6', { roughness: 0.3 })); sc.scale.set(0.6, 1, 1.15); eye.add(sc);
    W.pupil = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), X.std('#111111', { roughness: 0.15 })); W.pupil0 = v3(0.33, 0, -0.1); W.pupil.position.copy(W.pupil0); eye.add(W.pupil);
    const lid = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.16, 8, 24), X.std('#2e3a46', { roughness: 0.6 })); lid.rotation.y = Math.PI / 2; lid.scale.set(1, 1.0, 1.15); eye.add(lid);
    W.eyeSlide = 0; W.eyeOut = v3(1, 0.1, 0.25).normalize();
    W.eyeW = () => { W.eye.updateMatrixWorld(true); return W.eye.getWorldPosition(v3()); }; }
  // a camera point in front of the man (a = an angle off his facing, + to the camera's side), d studs out, h up
  W.frontOf = (a, d, h) => { const c = W.man.root; const yaw = c.rotation.y + a; return c.position.clone().add(v3(Math.sin(yaw) * d, h, Math.cos(yaw) * d)); };
  W.legTip = (c, s) => { c.root.updateMatrixWorld(true); const k = c.knee ? c.knee[s] : c.legs[s]; return k.localToWorld(v3(0, -(c.J.shin ?? 1.6) * QS, 0.35)); };
  // the fight's tracks
  W.wallMan = (t) => { if (t < T.down) { const k = smooth(T.glass - 0.05, T.down, t); return v3(lerp(BR.x + 24, FACE_X + 0.8, k), lerp(BR.y, BR.y - 3, k * k), BR.z + 5.5); }
    const k = (t - T.down) / (T.leap - T.down); return v3(FACE_X + 0.8, lerp(BR.y - 3, BASE + 70, k * (0.8 + 0.2 * k)), BR.z + 5.5 + Math.sin(k * 4) * 3); };
  W.leapMan = (t) => { const k = clamp((t - T.leap) / (T.land - T.leap)), a = W.wallMan(T.leap), b = W.whaleSpot(0); return lp3(a, b, k).add(v3(0, Math.sin(k * Math.PI) * 18, 0)); };
  W.pgAt = (t) => { const ft0 = W.ft; return t < T.glass ? BR.clone().add(v3(fightPath(t) + 2, W.board.tableH + 1.4, 0)) : W.wallMan(Math.min(t, T.leap)).add(v3(3, 3, 1.5)); };
  W.clashAt = (b) => { const m = b < T.glass ? BR.clone().add(v3(fightPath(b) - 0.2, 3.9, 2.0)) : W.wallMan(Math.min(b, T.leap)).add(v3(2.6, 2.4, 0.8)); return m; };
  // ---- the cast ----
  U.skinGlow = 0.12;
  W.man = makeCharacter({ avatar: MAN, alti: true, skin: '#f2c79a', caustic: false, scale: QS }); scene.add(W.man.root); W.man.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(W.man);
  U.skinGlow = 0.1;
  { const c = W.man; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  W.camS = W.man.sx[0] > 0 ? 0 : 1;      // facing +z, the camera at +x sees his +x arm
  W.camSB = W.man.sx[0] < 0 ? 0 : 1; W.camS2 = W.camS; W.manPointS = W.camS; W.kickLeg = 0;
  { const hb = new THREE.Box3(); W.man.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); }); W.tearX = W.man.head.worldToLocal(hb.getCenter(v3())).x + (hb.max.x - hb.min.x) * 0.18; }
  // ---- the pigeon ----
  { const g = await new GLTFLoader().loadAsync('/web/assets/models/sf806_pigeon2/model.glb'); const o = SkeletonUtils.clone(g.scene);
    o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.material = m.material.clone(); m.material.color?.multiplyScalar(qn('pgbright', 1.0)); m.material.roughness = 0.8; m.material.metalness = 0; } });
    PG.root = new THREE.Group(); PG.inner = new THREE.Group(); PG.root.add(PG.inner); PG.inner.add(o); scene.add(PG.root);
    const bones = {}; PG.bones = []; o.traverse((b) => { if (b.isBone) { PG.bones.push(b); bones[b.name.replace(/^Chicken_/, '').replace(/SHJnt.*$/, '')] = b; } });
    o.updateMatrixWorld(true);
    // forward: tail -> head on the ground plane, turned to +z; scaled to PG_H, feet on y = 0
    const tp = bones.Tail_01_01.getWorldPosition(v3()), hd = bones.Head_Jaw.getWorldPosition(v3()); const fyaw = Math.atan2(hd.x - tp.x, hd.z - tp.z);
    PG.inner.rotation.y = -fyaw; PG.inner.updateMatrixWorld(true);
    const b2 = new THREE.Box3().setFromObject(o); const k = PG_H / (b2.max.y - b2.min.y); PG.inner.scale.multiplyScalar(k); PG.inner.updateMatrixWorld(true);
    const b3 = new THREE.Box3().setFromObject(o); PG.inner.position.set(-(b3.min.x + b3.max.x) / 2, -b3.min.y, -(b3.min.z + b3.max.z) / 2);
    PG.root.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(o); PG.box = bx;
    PG.rest = PG.bones.map((b) => b.quaternion.clone());
    PG.neck = bones.Neck_01_02; PG.head = bones.Head_Jaw; PG.chest = bones.Chest_01_03;
    const loc = (b) => PG.root.worldToLocal(b.getWorldPosition(v3()));
    PG.headL = loc(PG.head); PG.chestL = loc(PG.chest);
    if (Q.get('pig')) { const out = {}; for (const n in bones) out[n] = loc(bones[n]).toArray().map((x) => +x.toFixed(2)); console.warn('pigeon pos ' + JSON.stringify(out) + ' box ' + JSON.stringify([bx.min.toArray(), bx.max.toArray()])); }
    // the code wings: a feather fan (grey coverts, two black bars, dark primaries), pivoting at the shoulder
    PG.wingL = PG_H * 0.95; const ch = PG_H * 0.42;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const x = cv.getContext('2d');
    const gr = x.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#9aa1aa'); gr.addColorStop(0.55, '#a9b0b8'); gr.addColorStop(0.72, '#59606a'); gr.addColorStop(1, '#2c3036'); x.fillStyle = gr; x.fillRect(0, 0, 512, 256);
    x.fillStyle = '#25282d'; x.fillRect(150, 40, 26, 216); x.fillRect(240, 40, 26, 216);
    x.strokeStyle = 'rgba(30,32,36,0.55)'; x.lineWidth = 3; for (let i = 0; i < 14; i++) { x.beginPath(); x.moveTo(300 + i * 15, 256); x.lineTo(290 + i * 16, 60); x.stroke(); }
    x.strokeStyle = 'rgba(255,255,255,0.18)'; x.lineWidth = 2; for (let i = 0; i < 18; i++) { x.beginPath(); x.moveTo(i * 16, 256); x.lineTo(i * 16 + 6, 120); x.stroke(); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    const sh = new THREE.Shape(); const L = PG.wingL;
    sh.moveTo(0, ch * 0.15); sh.quadraticCurveTo(L * 0.45, ch * 0.32, L * 0.8, ch * 0.12); sh.quadraticCurveTo(L * 1.02, 0, L, -ch * 0.18);
    for (let i = 0; i < 6; i++) { const xx = L * (0.98 - i * 0.075); sh.lineTo(xx - L * 0.02, -ch * (0.62 + 0.06 * i)); sh.lineTo(xx - L * 0.06, -ch * (0.4 + 0.07 * i)); }
    sh.quadraticCurveTo(L * 0.3, -ch * 1.05, 0, -ch * 0.75); sh.lineTo(0, ch * 0.15);
    const geo = new THREE.ShapeGeometry(sh, 10); const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) { uv.setXY(i, pos.getX(i) / L, (pos.getY(i) + ch * 1.05) / (ch * 1.4)); const yy = pos.getY(i); pos.setXYZ(i, pos.getX(i), Math.sin(pos.getX(i) / L * 2.2) * ch * 0.08, -yy); }
    geo.computeVertexNormals();
    const wm = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.85, side: THREE.DoubleSide });
    PG.wings = [1, -1].map((sg) => { const pv = new THREE.Group(); const m = new THREE.Mesh(geo, wm); m.scale.x = sg; m.castShadow = true; pv.add(m);
      pv.position.set(sg * (bx.max.x - bx.min.x) * 0.28, PG.chestL.y + PG_H * 0.04, PG.chestL.z - PG_H * 0.1); PG.root.add(pv); pv.visible = false; return pv; });
    PG.sgn = [1, -1];
    PG.camW = 0; PG.swW = 0;
    // the tie: on the chest, under the beak
    PG.tie = X.tie(PG_H * 0.48); PG.root.add(PG.tie);
    PG.tieAt = () => { const zf = PG.box.max.z; PG.tie.position.set(0, PG.chestL.y + PG_H * 0.1, zf - PG_H * 0.12); PG.tie.rotation.set(-0.35, 0, 0); };
    PG.tieAt();
    PG.headTop = v3();
    // the sword (built: a long steel blade, gold guard, black grip), along +y from the grip
    const sw = new THREE.Group(); const bl = PG_H * 1.05; W.bladeL = bl + 0.5;
    const bsh = new THREE.Shape(); bsh.moveTo(-0.06, 0); bsh.lineTo(0.06, 0); bsh.quadraticCurveTo(0.09, bl * 0.6, 0.0, bl); bsh.quadraticCurveTo(-0.05, bl * 0.6, -0.06, 0);
    const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(bsh, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 }), new THREE.MeshStandardMaterial({ color: '#e9eef3', metalness: 0.95, roughness: 0.12, envMapIntensity: 1.6 })); blade.position.set(0, 0.5, -0.012); sw.add(blade);
    X.box(0.42, 0.06, 0.12, X.std('#d4ad4a', { metalness: 0.9, roughness: 0.25 }), 0, 0.47, 0, sw); X.box(0.07, 0.45, 0.07, X.std('#161616', { roughness: 0.6 }), 0, 0.22, 0, sw);
    sw.traverse((m) => { if (m.isMesh) m.castShadow = true; }); PG.sword = sw; scene.add(sw);
    PG.case = sized(await pfModel('briefcase-fbb052'), 1.1, 'x'); scene.add(PG.case);
    PG.flag = X.whiteFlag(0.9); scene.add(PG.flag);
  }
  W.pgSnapshot = () => () => {};
  const _pose = posePigeon;
  // ---- small props ----
  W.iou = X.iou(1.25); scene.add(W.iou);
  W.notes = Array.from({ length: 12 }, () => { const n = X.note(0.9); scene.add(n); return n; });
  W.crumbs = Array.from({ length: 12 }, (_, i) => { const c = X.crumb(0.13, i); scene.add(c); return c; });
  { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 160; const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
    W.count = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthTest: false, toneMapped: false })); W.count.renderOrder = 20; scene.add(W.count); let last = -1;
    W.countSet = (n) => { if (n === last) return; last = n; const x = cv.getContext('2d'); x.clearRect(0, 0, 256, 160); x.font = '900 120px ITTInter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 16; x.strokeStyle = '#000'; x.strokeText(String(n), 128, 84); x.fillStyle = n === 12 ? '#ffd23a' : '#ffffff'; x.fillText(String(n), 128, 84); tx.needsUpdate = true; }; }
  W.tear = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), new THREE.MeshStandardMaterial({ color: '#9fd8ff', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 })); W.tear.scale.set(0.11, 0.15, 0.11); scene.add(W.tear);
  // effects
  W.spl = splinters(scene, 700); W.smoke = smoke(scene, 160); W.sparks = X.sparks(scene, 500); W.paper = X.papers(scene, 120);
  W.trail = weaponTrail({ color: '#cfe0ff', n: 8 }); scene.add(W.trail);
  W.afx = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  W.ft = 0; W.camPos = v3(); W.camYaw = 0;
  W.shots = shots();
  W.pl = installPonlai(ctx, { key: 0.2, strength: 0.45, minEx: 0.8, maxEx: 1.4, local: 0.22 });
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  if (ctx.pro && ctx.pro.accumulate) { const acc0 = ctx.pro.accumulate, sh0 = ctx.pro.shutter;
    ctx.pro.accumulate = (r, t) => { ctx.pro.shutter = (t > T.l11 && t < T.land + 0.3) || (t > T.kick - 0.1 && t < T.kick + 0.5) || (t > T.l1 - 0.05 && t < T.l1 + 0.2) ? sh0 * 0.35 : sh0; return acc0(r, t); }; }
  W.cm = installColorMono(ctx);
  // the tie rides on the pigeon: wrap posePigeon's callers (renderAt) by updating after each pose
  const rp = renderAt;
  window.__ep806 = { W, PG, THREE, ctx, T };
  console.warn('ep806 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' '));
  return expose(ctx, (t) => { const r = rp(t); return r; }, 1.0, T);
}
