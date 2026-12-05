// ep851 INV-051 "Silent High School Finals" (video-farm stories/oddtilt-originals/INV-051_silent_high_school_finals.md), ~29 s,
// 9:16, narrated by Brady J (ElevenLabs eleven-v4, fast-paced tags + atempo; the [angry] line shouted). The exam hall in dead
// silence; your pencil lead snaps on bubble C (an impact frame); every head whips round; the teacher charges, suplexes your desk
// with you in it, and you ragdoll spine-first into the chalkboard (an impact frame, cracks, chalk dust), peel off and face-plant.
// In your garage, bandaged, you snap a cheap pencil in your fist and shout. You drill out the barrel in the vise, slide in a
// titanium rod, flick away the tiny spring and knock the torsion coil off the garage door (the door slams shut), cram it in: the
// chunky pencil. Back at finals: one click of the eraser, the recoil tips you over backwards, the Number Two dart punches into
// the ceiling (an impact frame), one chain of the fluorescent light rig lets go, then the other, and the rig drops onto the
// teacher (an impact frame, tubes bursting, sparks). Classmates cheer; you blow on the pencil tip.
// Cast: You = farm_trend_emo_boy, the teacher = farm_tv_coach (Alti faces); classmates: anime avatars (farm_gojo, farm_sukuna,
// farm_yuji, farm_luffy, farm_zoro, farm_goku), farm_toy_fan_tv and Animal Crossing villagers (acnh.js: never in git).
// Everything is built in code (engine/finals851.js). Vivid and clear (no Ponlai), no sub-frame accumulation (render samples 1).
// Debug: ?dbgcam=x,y,z,lx,ly,lz,fov  ?nocm=1  ?noacnh=1
import * as THREE from 'three';
import { clamp, lerp, smooth, easeInOut, easeOut, easeIn, v3, U } from '../engine/core.js';
import { makeCharacter } from '../engine/character.js';
import { loadAlti, blinkAt } from '../engine/altiface.js';
import { initStage, applyEnv, shotAt, frame, expose, P, DAY } from '../engine/stage.js';
import { jointify } from '../engine/infinitetower.js';
import { smoke } from '../engine/inventcar.js';
import { installColorMono } from '../engine/colormono.js';
import { installActionFX } from '../engine/actionfx.js';
import * as K from '../engine/vfxkit/index.js';
import { splinters } from '../engine/tree805.js';
import { loadVillagers, makeVillager, blinkEyes, sitAt } from '../engine/acnh.js';
import * as X from '../engine/finals851.js';

let ctx;
const W = {};
const Q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : new URLSearchParams();
const qn = (k, d) => +(Q.get(k) ?? d);
const WARM = +(Q.get('warm') ?? 1);
const QS = 0.93;
const YOU = 'farm_trend_emo_boy', TEACH = 'farm_tv_coach', TOY = 'farm_toy_fan_tv';
const ANIME = ['farm_gojo', 'farm_sukuna', 'farm_yuji', 'farm_luffy', 'farm_zoro', 'farm_goku'];
const VILL = ['bob', 'rosie', 'punchy', 'apollo', 'ankha', 'raymond', 'marshal', 'lolly'];
const R = X.R, D = X.DESK, RM = X.ROOM;
const G0 = v3(0, 0, 700);                         // the garage
const DESKP = v3(0, 0, RM.ROW[0]);                // your desk (col 2, row 0)
const RIGP = v3(0, 12.9, -19);                    // the light rig's centre (it hangs over the teacher's spot)
const TSPOT = v3(0, 0, -19);                      // where the teacher stands in the payoff
const BOARDZ = RM.front + 0.28;                   // the chalkboard's surface

// ---- the timeline (narration word times, build/ep851/timeline.json) ----
const T = {
  death: 2.84, silent: 4.14, bubble: 5.74, crack: 6.5, whip: 7.0, dash: 7.4, grab: 8.05, lift: 8.25, release: 8.9, hit: 9.62,
  peel: 10.02, flop: 10.5, garage: 11.05, snap: 12.15, drill: 13.62, load: 15.06, ti: 15.84, rodIn: 16.3, swap: 16.95, tiny: 17.84,
  flick: 18.5, coilShot: 18.7, whack: 19.1, slam: 19.3, cram: 19.78, click: 20.45, clk: 20.82, fire: 21.75, ceil: 21.88,
  ceilShot: 22.95, dropShot: 24.35, chain1: 24.5, chain2: 26.42, smash: 27.02, end: 28.82,
};

// ---- helpers (as ep845) ----
const _m4 = new THREE.Matrix4();
function rs(c) { c.reset(); c.knee?.forEach((k) => k.rotation.set(0, 0, 0)); c.elbow?.forEach((k) => k.rotation.set(0, 0, 0)); c.root.rotation.set(0, 0, 0); c.root.rotation.order = 'YXZ'; c.root.scale.set(1, 1, 1); c.head.rotation.set(0, 0, 0); c.arms.forEach((a) => { a.quaternion.identity(); a.position.copy(a.userData.p0); a.visible = true; a.scale.set(1, 1, 1); }); c.legs.forEach((l) => l.rotation.set(0, 0, 0)); c.hips.position.y = c.hipY ?? 2; c.torso.rotation.set(0, 0, 0); c.neck.rotation.set(0, 0, 0); c.root.position.y = 0; c.root.quaternion.setFromEuler(c.root.rotation); }
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
function face(c, name, t, ph = 0.3, o = {}) { c.setFace(name, { blink: o.closed ? true : o.noBlink ? false : blinkAt(t, ph) }); }
function lookAtP(c, p, k = 1, lim = 1.3) { c.root.updateMatrixWorld(true); const n = c.neck.getWorldPosition(v3()), q = c.torso.getWorldQuaternion(new THREE.Quaternion()), f = v3(0, 0, 1).applyQuaternion(q), a = wrap(yawTo(n, p) - Math.atan2(f.x, f.z)); c.neck.rotation.y = clamp(a, -lim, lim) * k; c.neck.rotation.x = clamp(-Math.atan2(p.y - n.y - 0.55, Math.hypot(p.x - n.x, p.z - n.z)) * 0.7 - c.torso.rotation.x * 0.8, -0.6, 0.6) * k; }
function reach(c, side, T0, pole = v3(0, -1, 0.4), k = 1) {
  c.root.updateMatrixWorld(true);
  const arm = c.arms[side], s = c.root.getWorldScale(v3()).x, a = c.J.ua * QS * s, b = c.J.fa * QS * s, S0 = arm.getWorldPosition(v3());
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
const relax = (c, s, z = 0.08) => { c.arms[s].rotation.z = z * c.sx[s]; };
const handOf = (c, s = 0) => c.elbow[s].localToWorld(v3(0, -c.J.fa * 0.93, 0));
function sitPose(c, k = 1, shin = 1) { c.legs.forEach((l) => { l.rotation.x = -1.5 * k; }); c.knee?.forEach((n) => { n.rotation.x = 1.5 * k * shin; }); c.hips.position.y = (c.hipY ?? 2) - (c.J.thigh ?? 1) * 0.9 * k; }
function runCycle(c, ph, amp = 0.9) { const s = Math.sin(ph); c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp; c.knee?.forEach((k, i) => { k.rotation.x = Math.max(0, (i ? -s : s)) * amp; }); c.arms[0].rotation.x = -s * amp * 0.8; c.arms[1].rotation.x = s * amp * 0.8; c.root.position.y += Math.abs(Math.cos(ph)) * 0.25; }
// the body stays above the floor (a posed character or a prop): lift its root so the lowest point sits at y = floor
function floorIt(o, floor = 0) { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); if (isFinite(b.min.y)) { o.position.y += floor - b.min.y; o.updateMatrixWorld(true); } }
// a seated character in a desk unit (desk group local: seat top at D.seatY, facing -z)
function seatIn(c, desk, o = {}) {
  sitPose(c, 1, 1.05);
  desk.updateMatrixWorld(true);
  const q = desk.getWorldQuaternion(new THREE.Quaternion()).multiply(new THREE.Quaternion().setFromAxisAngle(v3(0, 1, 0), Math.PI));
  c.root.quaternion.copy(q); c.root.rotation.setFromQuaternion(q, 'YXZ');
  c.root.position.copy(desk.localToWorld(v3(0, c.sitDY ?? W.sitDY, 0.55 + (o.dz || 0))));
  c.torso.rotation.x = o.lean ?? 0.12;
}

// ---- the desk units, the cast in them ----
function deskAt(col, row) { return v3(RM.COL[col], 0, RM.ROW[row]); }

// your desk over time: at rest, the suplex arc, the landing; the payoff: the recoil tip-over
const PIV = () => W.tch0.clone().add(v3(0, 4.3, 0.7));
function yourDesk(t) {
  const d = W.desk; const ft = W.ft;
  d.rotation.set(0, 0, 0); d.position.copy(DESKP);
  if (ft >= T.lift && ft < T.garage) {
    const u = clamp((t - T.lift) / (T.release + 0.5 - T.lift)), th = -Math.PI * 1.05 * easeInOut(u) - (ft > T.release + 0.5 ? 0 : 0);
    const lift = smooth(T.grab, T.lift + 0.12, t) * 1.2;
    const pv = PIV(), rel = DESKP.clone().add(v3(0, lift, 0)).sub(pv), q = new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), th);
    if (ft < T.release + 0.5) { d.position.copy(pv).add(rel.applyQuaternion(q)); d.quaternion.copy(q); d.position.x += 2.6 * easeIn(u); }
    else { // tumbling down behind the teacher to land on its side
      const a = clamp((t - T.release - 0.5) / 0.35); const p1 = W.deskLand; const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI * 1.05, 0, 1.45));
      const p0 = pv.clone().add(rel.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), -Math.PI * 1.05))).add(v3(2.6, 0, 0));
      d.position.copy(p0).lerp(p1, easeIn(a)); d.quaternion.copy(q).slerp(q1, easeOut(a)); d.updateMatrixWorld(true);
      if (a >= 1) floorIt(d); else { const b = new THREE.Box3().setFromObject(d); if (b.min.y < 0) floorIt(d); }
      if (t > T.release + 0.85 && t < T.release + 1.05) d.position.y += Math.sin((t - T.release - 0.85) / 0.2 * Math.PI) * 0.35;
    }
  } else if (ft >= T.fire) {      // the recoil: tips over backwards about its rear feet, lands on its back
    const k = smooth(T.fire, T.fire + 0.42, t), bounce = t > T.fire + 0.42 && t < T.fire + 0.62 ? Math.sin((t - T.fire - 0.42) / 0.2 * Math.PI) * 0.12 : 0;
    const ang = 1.62 * easeIn(k) - bounce;
    const pv = DESKP.clone().add(v3(0, 0, 1.15));
    const q = new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), ang);
    d.position.copy(DESKP.clone().sub(pv).applyQuaternion(q).add(pv)); d.quaternion.copy(q); d.position.z += 0.9 * k;
    d.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(d); if (b.min.y < 0) floorIt(d);
  }
  d.updateMatrixWorld(true);
}

// ---- You ----
function poseYou(t) {
  const c = W.you; rs(c); c.root.visible = true; const ft = W.ft;
  let hr = null, hl = null, fc = 'nervous', look = null, noArms = false;
  W.pencil.visible = false; W.mod.visible = false; W.drillP.visible = false; W.bar.visible = false; W.halves.forEach((h) => { h.visible = false; });
  W.band.visible = ft >= T.garage;
  if (ft < T.release) {                                        // at the desk: writing, the snap, then the suplex ride
    seatIn(c, W.desk, { lean: ft < T.crack ? 0.3 : 0.15 });
    const tip = W.desk.localToWorld(W.bubbleC.clone().add(v3(0, 0.02 + (ft < T.bubble ? 0.05 + Math.max(0, Math.sin(t * 9)) * 0.04 : 0), 0)));
    const lifted = ft >= T.grab;
    if (!lifted) {
      W.pencil.visible = true;
      const dir = W.desk.localToWorld(v3(0.55, 1.0, 0.75)).sub(W.desk.localToWorld(v3(0, 0, 0))).normalize();   // the pencil leans back to the hand
      const grip = tip.clone().addScaledVector(dir, W.pencil.tipZ + 0.12 + 0.55);
      W.pencil.position.copy(tip).addScaledVector(dir, W.pencil.tipZ + 0.12); W.pencil.lookAt(tip.clone().addScaledVector(dir, -5));
      if (ft >= T.crack) { W.pencil.position.addScaledVector(dir, 0.25 * smooth(T.crack, T.crack + 0.1, t)); }
      hr = grip; hl = W.desk.localToWorld(v3(-0.75, D.topY + 0.2, D.topZ + 0.2));
      fc = ft < T.death ? 'nervous' : ft < T.crack ? 'focused' : ft < T.crack + 0.35 ? 'shocked' : 'terrified';
      look = ft < T.crack + 0.3 ? tip : W.teach.root.position.clone().add(v3(0, 5, 0));
    } else { fc = 'terrified'; hr = W.desk.localToWorld(v3(1.2, D.topY + 0.3, D.topZ)); hl = W.desk.localToWorld(v3(-1.2, D.topY + 0.3, D.topZ)); look = null; }
    if (ft < T.crack) { c.head.rotation.z = Math.sin(t * 1.3) * 0.03; }
  } else if (ft < T.garage) {                                   // the flight, the board, the peel, the face-plant
    noArms = true; fc = ft < T.hit ? 'AUUUUGH' : ft < T.flop ? 'pain' : 'dizzy';
    const u = clamp((t - T.release) / (T.hit - T.release));
    const p0 = W.relP, p1 = W.hitP;
    if (ft < T.hit) {
      const p = p0.clone().lerp(p1, u); p.y += Math.sin(u * Math.PI) * 1.6;
      c.root.position.copy(p);
      const q = W.relQ.clone().slerp(W.hitQ, easeOut(u)); const tumble = new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), Math.sin(u * Math.PI) * 0.9);
      c.root.quaternion.copy(q.multiply(tumble)); c.root.rotation.setFromQuaternion(c.root.quaternion, 'YXZ');
      // flailing
      c.arms.forEach((a, s) => { a.rotation.set(-1.6 + Math.sin(t * 31 + s * 2) * 0.9, 0, c.sx[s] * (0.9 + Math.sin(t * 27 + s) * 0.5)); });
      c.legs.forEach((l, s) => { l.rotation.set(Math.sin(t * 29 + s * 2.5) * 0.9, 0, (s ? -1 : 1) * 0.3); });
      c.knee.forEach((k, s) => { k.rotation.x = 0.4 + Math.sin(t * 25 + s) * 0.4; });
    } else if (ft < T.peel) {                                    // pinned: spread-eagle, the spine arched into the board
      const a = t - T.hit, sq = a < 0.1 ? 1 - 0.22 * Math.sin(a / 0.1 * Math.PI) : 1;
      c.root.position.copy(p1); c.root.quaternion.copy(W.hitQ); c.root.rotation.setFromQuaternion(W.hitQ, 'YXZ');
      c.root.scale.set(1 + (1 - sq) * 0.4, 1, sq);
      c.arms.forEach((a2, s) => { a2.rotation.set(0, 0, c.sx[s] * 2.2); });
      c.legs.forEach((l, s) => { l.rotation.set(0, 0, (s ? -1 : 1) * 0.42); });
      c.torso.rotation.x = -0.18; c.head.rotation.x = -0.25 + Math.min(1, a * 6) * 0.35;
      c.root.position.y -= smooth(T.hit + 0.15, T.peel, t) * 0.6;
    } else {                                                   // peels off the board and face-plants
      const a = clamp((t - T.peel) / (T.flop - T.peel));
      const fall = easeIn(a), rot = fall * Math.PI / 2;
      const q = W.hitQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v3(1, 0, 0), rot));
      c.root.quaternion.copy(q); c.root.rotation.setFromQuaternion(q, 'YXZ');
      c.root.position.copy(p1).add(v3(0, -0.6 - (p1.y - 0.6) * fall, 0.3 + 0.8 * fall));
      c.arms.forEach((a2, s) => { a2.rotation.set(-2.6 * fall, 0, c.sx[s] * lerp(2.2, 0.5, fall)); });
      c.legs.forEach((l, s) => { l.rotation.set(0.2 * fall, 0, (s ? -1 : 1) * lerp(0.42, 0.15, fall)); });
      if (a >= 1) {                                            // a little bounce, then twitching
        const b = t - T.flop; c.root.updateMatrixWorld(true); floorIt(c.root);
        if (b < 0.18) c.root.position.y += Math.sin(b / 0.18 * Math.PI) * 0.35;
        c.legs[0].rotation.x = 0.25 + Math.max(0, Math.sin(b * 14)) * 0.25 * Math.exp(-b * 1.5);
      } else { c.root.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(c.root); if (bb.min.y < 0) floorIt(c.root); }
    }
  } else if (ft < T.drill) {                                    // the garage: the angry shout, a cheap pencil snapped in both fists
    place(c, G0.clone().add(v3(0, 0, -1.4)), 0);
    fc = ft < T.snap - 0.1 ? 'angry' : 'AUUUUGH';
    const sn = smooth(T.snap - 0.06, T.snap + 0.04, t);
    const mid = side(c, 0, 0, 3.5, 1.7).lerp(side(c, 1, 0, 3.5, 1.7), 0.5);
    hr = mid.clone().add(v3(0.42 + sn * 0.5, sn * 0.25, 0)); hl = mid.clone().add(v3(-0.42 - sn * 0.5, sn * 0.25, 0));
    if (ft < T.snap) { W.pencil.visible = true; W.pencil.position.copy(mid); W.pencil.rotation.set(0, Math.PI / 2, 0); W.pencil.scale.setScalar(1); }
    else W.halves.forEach((h, i) => { h.visible = true; const a = t - T.snap; const s = i ? -1 : 1;
      h.position.copy(mid).add(v3(s * (0.4 + a * 4), a * 5 - 0.5 * 30 * a * a, a * 2)); h.position.y = Math.max(h.position.y, G0.y + 0.08); h.rotation.set(a * 9 * s, Math.PI / 2, a * 13); });
    c.torso.rotation.x = 0.1 + 0.08 * Math.sin(t * 20) * smooth(T.snap, T.snap + 0.1, t);
    look = W.camPos.clone();
  } else if (ft < T.coilShot) {                                 // behind the bench: the drill, the rod, the tiny spring
    place(c, G0.clone().add(v3(-1.4, 0, -7.6)), 0);
    const vise = W.viseTip();
    if (ft < T.load) { W.drillP.visible = true; const p = W.cheapAt().clone(); const back = p.clone().add(v3(-W.pencilBench.L * 0.42 - 0.08 - 1.75 + 0.4 * smooth(T.drill + 0.2, T.load - 0.2, t), 0, 0));
      W.drillP.position.copy(back).add(v3(0, -0.15, 0)); W.drillP.rotation.set(0, Math.PI / 2, 0); W.drillP.position.x += Math.sin(t * 60) * 0.015;
      W.drillP.bit.rotation.z = t * 40; hr = W.drillP.localToWorld(v3(0, -0.6, -0.25)); hl = W.drillP.localToWorld(v3(0, 0.45, 0.2)); fc = 'focused'; look = p; }
    else if (ft < T.swap) { W.rod.visible = true; hr = W.rodGrip(); hl = vise.clone().add(v3(0.2, 0.4, 0.4)); fc = ft < T.ti ? 'focused' : 'grin'; look = W.cheapAt(); }
    else { const sp = W.spring.getWorldPosition(v3()); hr = ft < T.flick + 0.05 ? sp.clone().add(v3(0.08, -0.05, 0)) : side(c, 0, 1.1, 5.2, 1.4); hl = vise.clone().add(v3(-0.3, 0.4, 0.3)); fc = ft < T.tiny ? 'skeptic' : ft < T.flick ? 'smug' : 'grin'; look = ft < T.flick ? sp : W.camPos.clone(); }
  } else if (ft < T.click) {                                    // by the door: whacks the torsion coil off with a long bar
    const p = G0.clone().add(v3(-1.6, 0, -10.6)); place(c, p, Math.PI);
    const sw = smooth(T.whack - 0.3, T.whack, t), back = smooth(T.whack + 0.05, T.whack + 0.5, t);
    W.bar.visible = ft < T.cram;
    const hand = side(c, 0, 0.5, lerp(6.6, 7.5, sw) - back * 1.4, lerp(0.2, 0.9, sw));
    hr = hand; hl = hand.clone().add(v3(-0.5, -0.4, 0));
    W.bar.position.copy(hand); W.bar.rotation.set(lerp(-1.25, -0.55, sw) + back * 0.9, Math.PI, 0); W.bar.updateMatrixWorld(true);
    fc = ft < T.whack ? 'angry' : ft < T.slam + 0.2 ? 'shocked' : 'grin'; look = W.coilP.clone();
    if (ft >= T.cram) { c.root.visible = false; return; }
  } else {                                                     // finals again: the chunky pencil, the click, the recoil
    seatIn(c, W.desk, { lean: 0.02 });
    W.mod.visible = true;
    const up = W.desk.localToWorld(v3(0, 0, 0)), aim = W.dartT.clone();
    const base = W.desk.localToWorld(v3(0.15, D.topY + 1.25, D.topZ + 0.55));
    const dir = aim.clone().sub(base).normalize();
    const shake = ft >= T.clk && ft < T.fire ? 0.02 + 0.03 * smooth(T.clk, T.fire, t) : 0;
    W.mod.position.copy(base).add(v3(Math.sin(t * 87) * shake, Math.sin(t * 73) * shake, 0)); W.mod.lookAt(base.clone().add(dir));
    void up;
    W.mod.updateMatrixWorld(true);
    hr = W.mod.localToWorld(v3(0, -0.12, -0.1)); hl = W.mod.localToWorld(v3(0, -0.12, 0.45));
    if (ft < T.clk + 0.05 && ft >= T.clk - 0.25) hl = W.mod.localToWorld(v3(0, 0, W.mod.eraserZ - 0.12));
    fc = ft < T.clk ? 'smug' : ft < T.fire ? 'grin' : ft < T.fire + 0.6 ? 'shocked' : ft < T.smash ? 'dizzy' : 'smug';
    look = ft < T.fire ? W.teach.root.position.clone().add(v3(0, 5, 0)) : null;
    if (ft >= T.smash + 0.3) { hr = W.mod.localToWorld(v3(0, -0.12, -0.1)); }
  }
  c.root.updateMatrixWorld(true);
  if (!noArms) for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.2, { noBlink: ['AUUUUGH', 'terrified', 'dizzy', 'scream'].includes(fc) });
  c.root.updateMatrixWorld(true);
  // the bandage around the head (garage on)
  if (W.band.visible) { c.head.updateMatrixWorld(true); }
}

// ---- the teacher ----
function poseTeach(t) {
  const c = W.teach; rs(c); c.root.visible = true; const ft = W.ft;
  let hr = null, hl = null, fc = 'neutral', look = null, noArms = false;
  if (ft < T.dash) {                                           // at the board, writing; turns round at "death"
    const k = smooth(T.death - 0.25, T.death + 0.3, t);
    place(c, W.tchBoard, lerp(Math.PI, 0.15, k));
    if (k < 0.5) { hr = W.tchBoard.clone().add(v3(0.8 + Math.sin(t * 5) * 0.4, 6.1 + Math.sin(t * 7) * 0.2, -0.9)); W.chalk.visible = true; }
    fc = ft < T.death ? 'neutral' : ft < T.crack ? 'skeptic' : 'angry'; look = W.you.root.position.clone().add(v3(0, 4, 0));
    if (k >= 0.5) { hl = side(c, 1, 0.9, 3.5, 0.3); hr = side(c, 0, 0.9, 3.5, 0.3); }
    if (ft >= T.crack) { const a = smooth(T.crack + 0.1, T.crack + 0.3, t); c.torso.rotation.x = 0.25 * a; fc = 'angry'; }
  } else if (ft < T.grab) {                                     // the charge
    const u = clamp((t - T.dash) / (T.grab - T.dash)); const p = W.tchBoard.clone().lerp(W.tch0, easeInOut(u));
    place(c, p, yawTo(W.tchBoard, W.tch0)); runCycle(c, t * 26, 1.0); c.torso.rotation.x = 0.45; fc = 'angry';
    c.root.rotation.y = lerp(yawTo(W.tchBoard, W.tch0), 0, smooth(0.75, 1, u)); noArms = true;
  } else if (ft < T.garage) {                                   // the suplex: hugs the desk, bridges backwards, then stands
    place(c, W.tch0, 0);
    const u = clamp((t - T.lift) / (T.release + 0.5 - T.lift)), br = ft < T.release + 0.5 ? easeInOut(u) : 1 - smooth(T.release + 0.6, T.release + 1.2, t);
    c.torso.rotation.x = -1.25 * br + 0.2 * (1 - smooth(T.grab, T.lift, t));
    c.legs.forEach((l) => { l.rotation.x = -0.55 * br; }); c.knee.forEach((k) => { k.rotation.x = 1.0 * br; }); c.hips.position.y -= 0.6 * br;
    if (ft < T.release + 0.5) { W.desk.updateMatrixWorld(true); hr = W.desk.localToWorld(v3(1.05, D.topY, D.topZ - 0.6)); hl = W.desk.localToWorld(v3(-1.05, D.topY, D.topZ - 0.6)); }
    else { const dust = Math.sin(t * 18) * 0.25; hr = side(c, 0, 0.3 + dust, 3.8, 1.2); hl = side(c, 1, 0.3 - dust, 3.8, 1.2); }
    fc = ft < T.release ? 'angry' : ft < T.release + 0.7 ? 'grin' : 'smug'; look = ft > T.release + 0.5 ? W.camPos.clone() : null;
  } else if (ft < T.click) { c.root.visible = false; return;
  } else {                                                      // the payoff: arms crossed under the rig, glaring, then crushed
    place(c, TSPOT, 0.1);
    if (ft < T.smash - 0.06) {
      const up = smooth(T.chain1 + 0.15, T.chain1 + 0.45, t);
      fc = ft < T.chain1 + 0.15 ? 'angry' : ft < T.chain2 ? 'surprised' : 'terrified';
      if (ft < T.chain1 + 0.2) { hr = side(c, 0, -0.45, 3.9, 1.0); hl = side(c, 1, -0.45, 3.65, 1.05); look = W.you.root.position.clone().add(v3(0, 3, 0)); }
      else { look = RIGP.clone(); c.neck.rotation.x = -0.6 * up; if (ft >= T.chain2) { hr = side(c, 0, 0.6, 7.3, 0.4); hl = side(c, 1, 0.6, 7.3, 0.4); } }
      if (ft >= T.chain2 && ft < T.smash) { const k = smooth(T.chain2, T.smash, t); c.legs.forEach((l, s) => { l.rotation.z = (s ? -1 : 1) * 0.15 * k; }); }
    } else {                                                    // flattened under the rig: prone, squashed, twitching, dizzy
      const a = t - (T.smash - 0.06), k = clamp(a / 0.12);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 * easeIn(k), 0.1, 0, 'YXZ'));
      c.root.quaternion.copy(q); c.root.rotation.setFromQuaternion(q, 'YXZ');
      c.root.position.copy(TSPOT).add(v3(0, 0, 0.6 * k));
      const sq = a < 0.25 ? 1 - 0.35 * Math.sin(clamp(a / 0.25) * Math.PI) : 1;
      c.root.scale.set(1 + (1 - sq) * 0.5, 1, sq * 0.9 + 0.1 * k * 0 + (1 - k) * 0.1);
      c.arms.forEach((ar, s) => { ar.rotation.set(-2.8 * k, 0, c.sx[s] * 0.5 * k); });
      c.legs.forEach((l, s) => { l.rotation.set(0.15 + (s ? Math.max(0, Math.sin(a * 13)) * 0.35 * Math.exp(-a * 0.8) : 0), 0, (s ? -1 : 1) * 0.12); });
      c.root.updateMatrixWorld(true); floorIt(c.root); noArms = true; fc = 'dizzy';
    }
  }
  c.root.updateMatrixWorld(true);
  if (!noArms) for (const [s, h] of [[0, hr], [1, hl]]) { if (h) reach(c, s, h, v3(c.sx[s] * 0.7, -1, -0.2)); else relax(c, s); }
  if (look) lookAtP(c, look, 0.8);
  face(c, fc, t, 0.45, { noBlink: ['dizzy', 'terrified'].includes(fc) });
  c.root.updateMatrixWorld(true);
  if (W.chalk.visible) { W.chalk.position.copy(handOf(c, 0)); }
}

// ---- classmates: anime avatars and villagers at their desks; heads whip round at the crack, cheer at the payoff ----
function poseExtras(t) {
  const ft = W.ft, inRoom = ft < T.garage || ft >= T.click;
  for (const e of W.extras) {
    e.root.visible = inRoom; if (!inRoom) continue;
    const whip = smooth(T.crack + 0.25 + e.ph * 0.15, T.crack + 0.4 + e.ph * 0.15, t) * (1 - smooth(T.garage - 0.2, T.garage, t));
    const tipT = ft >= T.click ? smooth(T.fire + 0.05 + e.ph * 0.2, T.fire + 0.25 + e.ph * 0.2, t) : 0;
    const cheer = ft >= T.click ? smooth(T.smash + 0.15 + e.ph * 0.25, T.smash + 0.35 + e.ph * 0.25, t) : 0;
    const tgt = ft >= T.click ? (ft < T.chain1 ? W.you.root.position : RIGP) : W.you.root.position;
    if (e.kind === 'av') { const c = e.c; rs(c); seatIn(c, e.desk, { lean: 0.28 * (1 - Math.max(whip, tipT)) });
      const pen = e.desk.localToWorld(v3(0.2 + Math.sin(t * 3 + e.ph * 9) * 0.15, D.topY + 0.25, D.topZ + 0.25));
      c.root.updateMatrixWorld(true);
      if (cheer > 0) { reach(c, 0, side(c, 0, 0.8, 7.2 + Math.sin(t * 9 + e.ph) * 0.3, 0.4), v3(c.sx[0], 0, 0), cheer); reach(c, 1, side(c, 1, 0.8, 7.2 + Math.cos(t * 9 + e.ph) * 0.3, 0.4), v3(c.sx[1], 0, 0), cheer); }
      else { reach(c, 0, pen, v3(c.sx[0] * 0.7, -1, -0.2)); relax(c, 1); }
      if (whip > 0 || tipT > 0 || cheer > 0) lookAtP(c, tgt.clone().add(v3(0, 3.5, 0)), Math.max(whip, tipT, cheer)); else c.neck.rotation.x = 0.4;
      face(c, cheer > 0.5 ? 'laugh' : (whip > 0.5 || tipT > 0.5) ? 'shocked' : 'focused', t, e.ph, {}); c.root.updateMatrixWorld(true); }
    else { const v = e.v; e.desk.updateMatrixWorld(true);
      v.root.position.copy(e.desk.localToWorld(v3(0, 0, 0.45))); v.root.position.y = sitAt(v, D.seatY + 0.12); v.root.rotation.y = Math.PI;
      v.body(cheer > 0.5 ? 'cheer' : 'sit', t + e.ph * 3);
      if (cheer > 0.5) v.root.position.y = 0;
      const turn = Math.max(whip, tipT) * clamp(wrap(yawTo(v.root.position, tgt) - Math.PI), -1.1, 1.1);
      v.fx({ turn, hop: (whip > 0 && whip < 1) ? (t - T.crack - 0.3 - e.ph * 0.15) / 0.35 : null, hopHeight: 0.15, lean: 0.12 * (1 - whip) });
      v.face({ eyes: cheer > 0.5 ? 'happy' : (whip > 0.3 || tipT > 0.3) ? 'wide' : blinkEyes(t, e.ph * 9 + 1, 'open'), talk: 0 }); }
  }
}

// ---- props over time ----
function propsAt(t) {
  const ft = W.ft;
  const inRoom = ft < T.garage || ft >= T.click;
  W.room.visible = inRoom; W.gar.visible = !inRoom;
  X.setClock(W.room, 31 + (ft < T.garage ? t : t + 600));
  W.chalk.visible = false;
  // the crack in the board, the dart hole
  W.room.crack.visible = ft >= T.hit && ft < T.garage; if (W.room.crack.visible) W.room.crack.scale.setScalar(0.3 + 0.7 * easeOut(clamp((t - T.hit) / 0.08)));
  W.room.hole.visible = ft >= T.ceil; W.room.hole.position.copy(W.dartT).add(v3(0, -0.04, 0));
  // the snapped lead chip
  W.chip.visible = ft >= T.crack && ft < T.crack + 0.8;
  if (W.chip.visible) { const a = t - T.crack; W.chip.position.copy(W.desk.localToWorld(W.bubbleC.clone().add(v3(0, 0.05, 0)))).add(v3(a * 3.5, a * 6 - 0.5 * 30 * a * a, -a * 1.5)); W.chip.position.y = Math.max(W.chip.position.y, D.topY + 0.1); W.chip.rotation.set(a * 30, a * 21, 0); }
  // the other desks
  W.deskList.forEach((d) => { d.visible = inRoom; });
  yourDesk(t);
  // the garage: the door, the coil, the bench pencil, the rod, the spring
  if (!inRoom) {
    W.gar.doorK(ft < T.slam ? 0 : easeIn(clamp((t - T.slam) / 0.22)));
    const cl = W.gar.coil;
    if (ft < T.whack) { cl.position.copy(W.gar.coilHome); cl.rotation.copy(W.gar.coilRot); cl.scale.setScalar(1); }
    else if (ft < T.cram) { const a = clamp((t - T.whack) / 0.6); const p0 = W.gar.coilHome, p1 = v3(0.6, 3.9, -4.4); cl.position.copy(p0).lerp(p1, easeInOut(a)); cl.position.y += Math.sin(a * Math.PI) * 2.5; cl.rotation.set(a * 7, a * 3, -Math.PI / 2 + a * 1.5); cl.scale.set(1, 1 + 0.25 * Math.sin(a * Math.PI * 4) * (1 - a), 1); }
    else { const a = clamp((t - T.cram) / 0.2); cl.position.copy(W.cheapLocal()).lerp(W.cheapLocal(), 1); cl.scale.set(1 - 0.94 * a, 1 - 0.85 * a, 1 - 0.94 * a); cl.rotation.set(0, 0, -Math.PI / 2); cl.visible = a < 1; }
    if (ft < T.cram) cl.visible = true;
    W.coilP = W.gar.localToWorld(cl.position.clone());
    W.pencilBench.visible = ft < T.cram + 0.2; W.modBench.visible = ft >= T.cram + 0.2;
    // the rod: slides in through the tip from +x
    W.rod.visible = ft >= T.load && ft < T.swap;
    if (W.rod.visible) { const k = smooth(T.load + 0.35, T.rodIn, t); const tip = W.cheapAt().clone().add(v3(W.pencilBench.tipZ, 0, 0)); W.rod.position.copy(tip).add(v3(W.rod.L / 2 + 0.05 - k * (W.rod.L - 0.15), 0, 0)); W.rod.rotation.set(0, Math.PI / 2, 0); }
    // the tiny spring: pulled out of the back end, flicked away
    W.spring.visible = ft >= T.swap && ft < T.flick + 0.9;
    if (W.spring.visible) { const back = W.cheapAt().clone().add(v3(W.pencilBench.eraserZ - 0.1, 0, 0));
      const out = smooth(T.swap + 0.2, T.tiny, t); const hold = back.clone().add(v3(-0.5 * out, 0.9 * out, 0.6 * out));
      if (ft < T.flick) { W.spring.position.copy(hold); W.spring.rotation.set(0, 0, Math.PI / 2); }
      else { const a = t - T.flick; W.spring.position.copy(hold).add(v3(-a * 9, a * 7 - 0.5 * 25 * a * a, a * 3)); W.spring.rotation.set(a * 25, a * 17, Math.PI / 2); } }
  }
  // the modded pencil's eraser click, its coil glow; the dart
  if (W.mod.visible || ft >= T.click) {
    const cl = clamp((t - T.clk + 0.06) / 0.06) * (1 - clamp((t - T.clk - 0.08) / 0.08));
    W.mod.eraser.position.z = W.mod.eraserZ + 0.12 * cl;
    W.mod.lead.visible = ft < T.fire;
  }
  W.dart.visible = ft >= T.fire && ft < T.garage + 100 && inRoom && ft >= T.click;
  if (W.dart.visible) { const a = clamp((t - T.fire) / (T.ceil - T.fire)); W.dart.position.copy(W.dart0).lerp(W.dartT, a); W.dart.lookAt(W.dartT.clone().add(W.dartT.clone().sub(W.dart0))); if (a >= 1) W.dart.position.copy(W.dartT).add(W.dartT.clone().sub(W.dart0).normalize().multiplyScalar(-0.35)); }
  // the light rig: hanging; chain 1 (the -x end) lets go and it swings from the +x chain; chain 2 lets go and it drops
  rigAt(t);
}
function rigAt(t) {
  const ft = W.ft, g = W.rig, L = g.L, ax = L * 0.35;
  g.position.copy(RIGP); g.rotation.set(0, 0, 0); g.chains.forEach((c) => { c.visible = true; c.rotation.set(0, 0, 0); }); g.anchors.forEach((a) => { a.visible = true; });
  g.body.position.set(0, 0, 0); g.body.rotation.set(0, 0, 0); g.body.visible = true; g.chainLen(16 - RIGP.y - 0.5);
  g.body.tubes.forEach((tb) => { tb.visible = !(ft >= T.smash && ft >= T.click); });
  { const ti = WARM ? 1.4 : 2.4; g.body.tubeM.emissiveIntensity = ft >= T.click && ft >= T.chain1 ? ti * (Math.sin(t * 47) > -0.3 ? 1 : 0.2) : ti; }
  if (!(ft >= T.click)) return;
  if (ft >= T.chain1 && ft < T.chain2) {
    // swing about the +x chain's foot
    const a = t - T.chain1, ang = 0.55 * (1 - Math.exp(-a * 9)) + 0.12 * Math.sin(a * 6.5) * Math.exp(-a * 1.2);
    const pv = v3(ax, 0.45, 0);
    g.body.position.copy(pv).add(v3(-ax, -0.45, 0).applyAxisAngle(v3(0, 0, 1), ang)); g.body.rotation.z = ang;
    g.chains[0].visible = false; g.anchors[0].visible = a < 0.05;
  } else if (ft >= T.chain2) {
    const a = t - T.chain2, fall = Math.min(a, T.smash - T.chain2), y = -0.5 * 34 * fall * fall;
    const land = W.rigRest;
    const ang0 = 0.55 + 0.12 * Math.sin((T.chain2 - T.chain1) * 6.5) * Math.exp(-(T.chain2 - T.chain1) * 1.2);
    const pv = v3(ax, 0.45, 0);
    const p0 = pv.clone().add(v3(-ax, -0.45, 0).applyAxisAngle(v3(0, 0, 1), ang0));
    g.chains.forEach((c) => { c.visible = false; }); g.anchors.forEach((an) => { an.visible = false; });
    if (ft < T.smash) { const k = fall / (T.smash - T.chain2); g.body.position.copy(p0).add(v3(0, y, 0)).lerp(land.p, Math.pow(k, 4) * 0); g.body.rotation.z = lerp(ang0, land.rz, easeIn(k)); g.body.position.x = lerp(p0.x, land.p.x, k); g.body.position.y = Math.max(g.body.position.y, land.p.y); }
    else { const b = t - T.smash; g.body.position.copy(land.p); g.body.rotation.z = land.rz; if (b < 0.2) g.body.position.y += Math.sin(b / 0.2 * Math.PI) * 0.4; }
    // never through the teacher: rest on whatever of him is highest (raised hands, then the collapsing body)
    if (W.teach.root.visible && ft < T.smash + 0.3) { const tb = new THREE.Box3().setFromObject(W.teach.root); g.body.position.y = Math.max(g.body.position.y, tb.max.y + 0.05 - RIGP.y); }
  }
}

// ---- particles ----
function particles(t) {
  const ft = W.ft, sl = [], dl = [];
  const inRoom = ft < T.garage || ft >= T.click;
  // the lead snap: graphite flecks
  if (ft >= T.crack && ft < T.crack + 0.8) { const p = W.desk.localToWorld(W.bubbleC.clone()); for (let j = 0; j < 10; j++) sl.push({ t0: T.crack, pos: p, vel: v3((R(j) - 0.5) * 4, 2 + R(j + 1) * 3, (R(j + 2) - 0.5) * 4), dur: 0.6, size: 0.05, len: 0.8, color: '#2a2a2e', g: 30, floor: D.topY + 0.1 }); }
  // the board hit: chalk dust burst + board chips
  if (ft >= T.hit && ft < T.garage) {
    const p = v3(W.hitP.x, W.hitP.y + 3.2, BOARDZ + 0.2);
    for (let j = 0; j < 26; j++) dl.push({ t0: T.hit + j * 0.008, pos: p.clone().add(v3((R(j) - 0.5) * 3, (R(j + 1) - 0.5) * 4, 0)), vel: v3((R(j + 2) - 0.5) * 9, (R(j + 3) - 0.3) * 6, 2 + R(j + 4) * 4), size: 2.0, grow: 2.4, dur: 1.6, color: j % 3 ? '#f2f0e6' : '#cfe0d6', alpha: 0.6, rise: 0.3 });
    for (let j = 0; j < 30; j++) sl.push({ t0: T.hit, pos: p.clone().add(v3((R(j + 9) - 0.5) * 2.4, (R(j + 10) - 0.5) * 3, 0)), vel: v3((R(j + 11) - 0.5) * 12, (R(j + 12) - 0.2) * 8, 3 + R(j + 13) * 6), dur: 1.2, size: 0.18, len: 0.8, color: j % 2 ? '#23523e' : '#f6f3e4', g: 30, floor: 0.05 });
    if (ft >= T.flop) for (let j = 0; j < 10; j++) dl.push({ t0: T.flop + j * 0.01, pos: W.you.root.position.clone().add(v3((R(j + 40) - 0.5) * 3, 0.3, (R(j + 41)) * 3)), vel: v3((R(j + 42) - 0.5) * 5, 1, (R(j + 43) - 0.5) * 5), size: 1.6, grow: 2, dur: 1.1, color: '#e8e2d4', alpha: 0.45, rise: 0.4 });
  }
  // the desk landing
  if (ft >= T.release + 0.85 && ft < T.garage) for (let j = 0; j < 10; j++) dl.push({ t0: T.release + 0.85 + j * 0.01, pos: W.deskLand.clone().add(v3((R(j + 60) - 0.5) * 3, 0.3, (R(j + 61) - 0.5) * 3)), vel: v3((R(j + 62) - 0.5) * 5, 1, (R(j + 63) - 0.5) * 5), size: 1.6, grow: 2, dur: 1.0, color: '#e8e2d4', alpha: 0.4, rise: 0.4 });
  // the garage: drill shavings and sparks, the snapped pencil's splinters, the rod glint, the door's dust
  if (!inRoom) {
    if (ft >= T.snap && ft < T.snap + 0.9) { const p = W.you.root.localToWorld(v3(0, 4.6, 1.6)); for (let j = 0; j < 16; j++) sl.push({ t0: T.snap, pos: p, vel: v3((R(j) - 0.5) * 8, 2 + R(j + 1) * 5, 2 + R(j + 2) * 4), dur: 0.8, size: 0.07, len: 1.2, color: j % 2 ? '#f5c227' : '#f2d8a8', g: 30 }); }
    if (ft >= T.drill + 0.15 && ft < T.load - 0.1) { const tipW = W.cheapAt().clone().add(v3(-W.pencilBench.L * 0.42, 0, 0)); const k0 = Math.floor(t * 30);
      for (let j = 0; j < 9; j++) { const s = k0 * 13 + j; sl.push({ t0: k0 / 30 - (j % 3) * 0.05, pos: tipW, vel: v3(-1 - R(s) * 4, 1.5 + R(s + 1) * 4, (R(s + 2) - 0.5) * 5), dur: 0.45, size: j % 3 ? 0.05 : 0.09, len: j % 3 ? 1.3 : 0.6, color: j % 3 ? '#ffd66b' : '#f5c227', g: 26, spin: j % 3 ? 0 : 12 }); } }
    if (ft >= T.slam + 0.2 && ft < T.slam + 1.4) for (let j = 0; j < 16; j++) dl.push({ t0: T.slam + 0.2 + j * 0.01, pos: G0.clone().add(v3(-8 + j, 0.4, -13.2)), vel: v3((R(j) - 0.5) * 3, 1.2, 2 + R(j + 1) * 3), size: 2.2, grow: 2.2, dur: 1.2, color: '#d8d2c6', alpha: 0.45, rise: 0.5 });
    if (ft >= T.cram && ft < T.cram + 0.8) { const p = W.cheapAt(); for (let j = 0; j < 10; j++) dl.push({ t0: T.cram + 0.15 + j * 0.01, pos: p.clone(), vel: v3((R(j + 20) - 0.5) * 4, 1 + R(j + 21) * 2, (R(j + 22) - 0.5) * 4), size: 1.2, grow: 2.2, dur: 0.9, color: '#ffffff', alpha: 0.7, rise: 0.4 });
      for (let j = 0; j < 14; j++) sl.push({ t0: T.cram + 0.15, pos: p, vel: v3((R(j + 30) - 0.5) * 7, 1 + R(j + 31) * 5, (R(j + 32) - 0.5) * 7), dur: 0.5, size: 0.05, len: 1.0, color: '#9fe8ff', g: 10, spin: 0 }); }
  }
  // the payoff: muzzle smoke, ceiling debris, the rig's crash (glass, sparks, dust), the tip-over dust, the pencil smoke
  if (inRoom && ft >= T.click) {
    if (ft >= T.fire) { for (let j = 0; j < 8; j++) dl.push({ t0: T.fire + j * 0.01, pos: W.dart0.clone(), vel: v3((R(j + 70) - 0.5) * 3, 2 + R(j + 71) * 2, (R(j + 72) - 0.5) * 3), size: 1.0, grow: 2.4, dur: 1.0, color: '#e9eef4', alpha: 0.6, rise: 0.6 });
      for (let j = 0; j < 30; j++) sl.push({ t0: T.ceil + R(j) * 0.05, pos: W.dartT.clone().add(v3((R(j + 1) - 0.5) * 1.2, -0.2, (R(j + 2) - 0.5) * 1.2)), vel: v3((R(j + 3) - 0.5) * 7, -1 - R(j + 4) * 4, (R(j + 5) - 0.5) * 7), dur: 2.2, size: j % 4 ? 0.22 : 0.6, len: j % 4 ? 0.9 : 0.25, color: j % 3 ? '#ecebe5' : '#b9b8b0', g: 30, floor: 0.08, spin: 9 });
      for (let j = 0; j < 14; j++) dl.push({ t0: T.ceil + j * 0.02, pos: W.dartT.clone().add(v3((R(j + 6) - 0.5) * 2, -0.5, (R(j + 7) - 0.5) * 2)), vel: v3((R(j + 8) - 0.5) * 3, -1.5, (R(j + 9) - 0.5) * 3), size: 1.8, grow: 2.4, dur: 1.8, color: '#efece4', alpha: 0.5, rise: -0.5 });
      if (ft >= T.fire + 0.4) for (let j = 0; j < 8; j++) dl.push({ t0: T.fire + 0.42 + j * 0.01, pos: DESKP.clone().add(v3((R(j + 80) - 0.5) * 3, 0.3, 2 + R(j + 81) * 2)), vel: v3((R(j + 82) - 0.5) * 4, 0.8, (R(j + 83) - 0.5) * 4), size: 1.5, grow: 2, dur: 1.0, color: '#e8e2d4', alpha: 0.4, rise: 0.3 }); }
    if (ft >= T.chain1 && ft < T.chain1 + 0.6) for (let j = 0; j < 8; j++) sl.push({ t0: T.chain1, pos: RIGP.clone().add(v3(-W.rig.L * 0.35, 3, 0)), vel: v3((R(j + 90) - 0.5) * 5, (R(j + 91)) * 3, (R(j + 92) - 0.5) * 5), dur: 0.5, size: 0.06, len: 1.2, color: '#fff2a0', g: 20, spin: 0 });
    if (ft >= T.chain2 && ft < T.chain2 + 0.6) for (let j = 0; j < 8; j++) sl.push({ t0: T.chain2, pos: RIGP.clone().add(v3(W.rig.L * 0.35, 3, 0)), vel: v3((R(j + 93) - 0.5) * 5, (R(j + 94)) * 3, (R(j + 95) - 0.5) * 5), dur: 0.5, size: 0.06, len: 1.2, color: '#fff2a0', g: 20, spin: 0 });
    if (ft >= T.smash) { const p = TSPOT.clone().add(v3(0, 1.2, 0.6));
      for (let j = 0; j < 60; j++) sl.push({ t0: T.smash + R(j) * 0.04, pos: p.clone().add(v3((R(j + 1) - 0.5) * 9, 0.3, (R(j + 2) - 0.5) * 2)), vel: v3((R(j + 3) - 0.5) * 12, 2 + R(j + 4) * 7, (R(j + 5) - 0.5) * 10), dur: 1.4, size: 0.12, len: 1.0, color: j % 3 ? '#e6f6ff' : '#bfe8ff', g: 30, floor: 0.05, spin: 14 });
      const k0 = Math.floor(t * 20); if (ft < T.end) for (let j = 0; j < 6; j++) { const s = k0 * 7 + j; if (R(s) > 0.55 || t - T.smash < 0.6) sl.push({ t0: k0 / 20, pos: p.clone().add(v3((R(s + 1) - 0.5) * 8, 0.3, 0)), vel: v3((R(s + 2) - 0.5) * 6, 2 + R(s + 3) * 5, (R(s + 4) - 0.5) * 5), dur: 0.4, size: 0.05, len: 1.4, color: j % 2 ? '#fff6c0' : '#ffb24a', g: 30, spin: 0 }); }
      for (let j = 0; j < 22; j++) dl.push({ t0: T.smash + j * 0.01, pos: p.clone().add(v3((R(j + 50) - 0.5) * 10, -0.6, (R(j + 51) - 0.5) * 3)), vel: v3((R(j + 52) - 0.5) * 8, 1.5, (R(j + 53) - 0.5) * 6), size: 2.6, grow: 2.4, dur: 1.8, color: '#e8e2d4', alpha: 0.5, rise: 0.5 }); }
    if (ft >= T.smash + 0.5) { const tip = W.mod.localToWorld(v3(0, 0, W.mod.tipZ + 0.1)); for (let k = Math.ceil((t - 1.2) * 8); k <= Math.floor(t * 8); k++) { const tt = k / 8; if (tt < T.smash + 0.5) continue; dl.push({ t0: tt, pos: tip.clone(), vel: v3(0.2, 0.9, 0.1), size: 0.35, grow: 2.6, dur: 1.2, color: '#f2f4f8', alpha: 0.45, rise: 0.8 }); } }
  }
  W.spl.set(t, sl); W.smoke.set(t, dl);
}

// ---- shots (9:16; action wide: full bodies; medium singles) ----
function shots() {
  const Sx = [], add = (name, t0, f) => Sx.push({ name, t0: () => t0, f, t1: () => 0 });
  add('hook', 0, (u) => ({ pos: v3(lerp(5.2, 4.2, u), lerp(7.6, 7.0, u), lerp(1.8, -0.4, u)), look: v3(lerp(0.4, 0.8, u), 3.4, -14.5), fov: 60 }));
  add('silent', T.silent - 0.02, (u) => ({ pos: v3(lerp(-11, -9.5, u), lerp(13.5, 12.8, u), lerp(21, 18.5, u)), look: v3(0.5, 2.6, -11), fov: 60 }));
  add('crack', T.bubble - 0.1, (u) => { const b = W.desk.localToWorld(W.bubbleC.clone()); return { pos: b.clone().add(v3(-1.1 + u * 0.12, 1.05 - u * 0.1, 0.75)), look: b.clone().add(v3(0, 0.12, 0)), fov: 46 }; });
  add('suplex', T.whip, (u) => ({ pos: v3(lerp(-5.5, -4.5, u), lerp(6.0, 6.8, u), -24.4), look: v3(lerp(0.8, 0.4, u), lerp(4.4, 5.4, u), -11), fov: 70 }));
  add('board', T.hit - 0.1, (u) => ({ pos: v3(lerp(-6.5, -5.8, u), lerp(7.2, 5.2, smooth(0.2, 0.7, u)), -11.8 + u * 0.6), look: v3(0.3, lerp(6.2, 1.6, smooth(0.2, 0.7, u)), -23), fov: 62 }));
  add('angry', T.garage, (u) => ({ pos: G0.clone().add(v3(0.6 - u * 0.2, 5.9, 7.6 - u * 0.8)), look: G0.clone().add(v3(0, 4.2, -1.4)), fov: 58 }));
  add('drill', T.drill - 0.02, (u) => { const p = W.cheapAt(); return { pos: p.clone().add(v3(1.2 - u * 0.3, 1.9, 4.2)), look: p.clone().add(v3(-0.9, 0.5, 0)), fov: 50 }; });
  add('rod', T.load - 0.02, (u) => { const p = W.cheapAt(); return { pos: p.clone().add(v3(3.4 - u * 0.4, 1.3, 2.6)), look: p.clone().add(v3(0.7, 0.3, 0)), fov: 48 }; });
  add('spring', T.swap - 0.02, (u) => ({ pos: G0.clone().add(v3(-0.4, 6.2, -1.2 - u * 0.4)), look: G0.clone().add(v3(-1.6, 4.6, -6.6)), fov: 56 }));
  add('coil', T.coilShot - 0.02, (u) => ({ pos: G0.clone().add(v3(3.4, 5.6, -2.9)), look: G0.clone().add(v3(-1.4, 6.0, -11)), fov: 72 }));
  add('cram', T.cram, (u) => { const p = W.cheapAt(); return { pos: p.clone().add(v3(0.5, 1.5, 2.9 - u * 0.3)), look: p.clone().add(v3(0, 0.2, 0)), fov: 48 }; });
  add('click', T.click, (u) => { const m = W.mod.getWorldPosition(v3()); return { pos: m.clone().add(v3(2.4 - u * 0.3, 0.5, -3.7)), look: m.clone().add(v3(-0.3, 0.1, 1.0)), fov: 56 }; });
  add('fire', T.fire - 0.12, (u) => ({ pos: v3(lerp(6.5, 6.0, u), 4.2, -15.5), look: v3(0.3, lerp(6.4, 5.6, u), -9.6), fov: 72 }));
  add('ceiling', T.ceilShot, (u) => ({ pos: v3(-3.5, 6.5, -9.5 + u * 0.5), look: v3(W.dartT.x - 1.5, 13.5, W.dartT.z + 1), fov: 62 }));
  add('drop', T.dropShot, (u) => ({ pos: v3(lerp(-5.0, -5.6, u), lerp(4.6, 4.3, u), lerp(-10.8, -10.4, u)), look: v3(0.2, lerp(6.2, 3.4, smooth(0.75, 0.9, u)), -19), fov: 72 }));
  add('payoff', T.smash + 0.6, (u) => ({ pos: v3(3, lerp(10.5, 11.5, u), lerp(0.5, 2.5, u)), look: v3(-0.5, 2.4, -15), fov: 62 }));
  Sx.sort((a, b) => a.t0() - b.t0());
  Sx.forEach((x, i) => { if (Sx[i + 1]) { const v = Sx[i + 1].t0(); x.t1 = () => v; } }); Sx[Sx.length - 1].t1 = () => ctx.dur + 1; return Sx;
}

const IMPACTS = () => [T.crack, T.hit, T.ceil, T.smash];
function colourAt(t) {
  const cm = W.cm, ft = W.realFt;
  if (Q.get('nocm')) return cm.set({ mono: 0 });
  if (ft >= T.crack && ft < T.crack + 2 / 60) return cm.set({ mono: 1, contrast: 1.6, only: [W.pencil, W.chip], keepSat: 1.4 });
  if (ft >= T.hit && ft < T.hit + 2 / 60) return cm.set({ mono: 1, contrast: 1.6, only: [W.you.root], keepSat: 1.4 });
  if (ft >= T.smash && ft < T.smash + 2 / 60) return cm.set({ mono: 1, contrast: 1.6, only: [W.rig, W.teach.root], keepSat: 1.4 });
  return cm.set({ mono: 0 });
}

function vfx(t, cam) {
  const im = W.impact.uniforms, ft = W.realFt; K.resetImpactPostUniforms(W.impact); if (im.uTime) im.uTime.value = t;
  const at = (p) => K.setImpactTargetWorldPos(W.impact, p, cam);
  const pts = { [T.crack]: () => W.desk.localToWorld(W.bubbleC.clone()), [T.hit]: () => W.hitP.clone().add(v3(0, 3.2, 0)), [T.ceil]: () => W.dartT.clone(), [T.smash]: () => TSPOT.clone().add(v3(0, 1.4, 0)) };
  const modes = { [T.crack]: 3, [T.hit]: 3, [T.ceil]: 1, [T.smash]: 3 };
  for (const a of IMPACTS()) if (ft >= a && ft < a + 2 / 60) { im.uImpactMode.value = modes[a]; im.uImpactFrame.value = 1; at(pts[a]()); }
  const sw = (t0, d, s, p) => { const q = K.remap(t, t0, t0 + d); if (q > 0 && q < 1) { im.uShockwaveProgress.value = q; im.uShockwaveStrength.value = s * (1 - q); at(p); } };
  sw(T.hit, 0.45, 0.04, W.hitP.clone().add(v3(0, 3.2, 0))); sw(T.ceil + 0.01, 0.4, 0.035, W.dartT); sw(T.smash + 0.02, 0.5, 0.045, TSPOT.clone().add(v3(0, 1.4, 0)));
  if (im.uChroma) im.uChroma.value = 0;
  // the dart's trail streak (kit ribbon is overkill: a thin stretched streak via the dart's own scale)
  const sh = W.shotName, f = (a, d, s) => (ft > a && ft < a + d ? s * (1 - (ft - a) / d) : 0);
  W.afx.set(ft, { streak: (sh === 'suplex' && ft > T.dash && ft < T.hit + 0.1) ? 0.55 : (sh === 'fire' && ft > T.fire && ft < T.fire + 0.4) ? 0.6 : (sh === 'drop' && ft > T.chain2 && ft < T.smash + 0.2) ? 0.5 : 0, angle: sh === 'fire' ? 1.2 : 0.1,
    focus: Math.max(f(T.crack, 0.45, 0.85), f(T.hit, 0.5, 0.95), f(T.snap, 0.35, 0.6), f(T.ceil, 0.4, 0.8), f(T.smash, 0.55, 0.95), f(T.slam, 0.35, 0.5), f(T.cram + 0.15, 0.3, 0.5)), cx: 0.5, cy: 0.45 });
}

function renderAt(t) {
  const real = t;
  W.realFt = real; W.ft = real;
  const inRoom = real < T.garage || real >= T.click;
  applyEnv(ctx, inRoom ? W.ROOMENV : W.GARENV);
  W.rims.forEach((l) => { l.visible = true; });
  let sh = shotAt(W.shots, t); W.shotName = sh.name; W.camPos = sh.pos.clone();
  for (let pass = 0; pass < 2; pass++) { propsAt(real); poseTeach(real); poseYou(real); poseExtras(real); bandageAt(); W.scene.updateMatrixWorld(true); }
  sh = shotAt(W.shots, t); W.shotName = sh.name;
  { const cq = Q.get('dbgcam'); if (cq) { const o = cq.split(',').map(Number); sh = { ...sh, pos: v3(o[0], o[1], o[2]), look: v3(o[3], o[4], o[5]), fov: o[6] || 50 }; } }
  const sk = (a, d, s) => (t > a && t < a + d ? s * (1 - (t - a) / d) : 0);
  const shake = Math.max(sk(T.crack, 0.3, 0.5), sk(T.hit, 0.5, 1.2), sk(T.snap, 0.25, 0.5), sk(T.slam + 0.2, 0.4, 0.8), sk(T.fire, 0.4, 0.9), sk(T.ceil, 0.35, 0.8), sk(T.smash, 0.6, 1.3), sk(T.flop, 0.25, 0.4));
  if (shake > 0) { const d = sh.pos.distanceTo(sh.look) * 0.012 * shake; sh = { ...sh, look: sh.look.clone().add(v3(Math.sin(t * 61) * d, Math.sin(t * 53 + 1) * d, 0)) }; }
  const cam = ctx.camera; cam.position.copy(sh.pos); cam.fov = sh.fov; cam.updateProjectionMatrix(); cam.lookAt(sh.look); cam.updateMatrixWorld();
  { const f = sh.look.clone().sub(sh.pos).setY(0).normalize(), r = v3(f.z, 0, -f.x); W.rims[0].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, -18).add(v3(0, 14, 0)); W.rims[0].target.position.copy(sh.look);
    W.rims[1].position.copy(sh.look).addScaledVector(f, 30).addScaledVector(r, 18).add(v3(0, 12, 0)); W.rims[1].target.position.copy(sh.look); }
  vfx(real, cam);
  particles(real); W.scene.updateMatrixWorld(true);
  colourAt(t);
  const flash = (real > T.fire && real < T.fire + 0.06 ? 0.3 : 0) + (real > T.smash && real < T.smash + 0.06 ? 0.25 : 0);
  const steady = ['hook', 'silent', 'crack', 'angry', 'drill', 'rod', 'spring', 'cram', 'click', 'ceiling'].includes(sh.name);
  frame(ctx, real, sh, { steady, shake: 0, flash, flashColor: '#f2fbff', shadowSpan: inRoom ? 34 : 24, capT: t, captionsOff: T.end + 5 });
  ctx.cap.style.opacity = '1';
  return sh.name;
}
function bandageAt() {
  const b = W.band; if (!b.visible) return;
  const c = W.you; c.head.updateMatrixWorld(true);
  b.position.copy(W.headCL); b.quaternion.identity(); b.scale.set(W.headS.x * 0.53, 1, W.headS.z * 0.53); b.position.y += W.headS.y * 0.13;
}

export async function setup() {
  let avIdx = {}; try { avIdx = await (await fetch('/web/assets/avatars/index.json')).json(); } catch (e) { avIdx = {}; }
  W.anime = ANIME.filter((a) => avIdx[a]);
  ctx = await initStage('ep851', { look: 'pro', avatars: [YOU, TEACH, TOY, ...W.anime] });
  ctx.capFade = false;
  const { scene, camera, renderer } = ctx; W.scene = scene; camera.far = 3000; camera.near = 0.05; camera.updateProjectionMatrix();
  Object.assign(ctx.cap.style, { fontSize: '88px', top: '1330px', webkitTextStroke: '17px #000', textShadow: '0 7px 0 rgba(0,0,0,0.5)', letterSpacing: '-0.5px' });
  { const st = document.createElement('style'); st.textContent = '#cap .green{color:#5dff6a}#cap .orange{color:#ffa63a}#cap .pink{color:#ff6ad5}'; document.head.appendChild(st); }
  await loadAlti(['neutral', 'happy', 'smug', 'focused', 'surprised', 'shocked', 'skeptic', 'nervous', 'scream', 'grin', 'laugh', 'sad', 'angry', 'terrified', 'scared', 'bored', 'pain', 'cry', 'dizzy', 'AUUUUGH', 'blink']);
  // light: one shadow-casting key per set (the sun through the windows / the garage door), pink and cyan rims, little flat fill
  W.ROOMENV = { ...DAY, ...P({ top: '#cfe6ff', horizon: '#eef5fb', haze: '#e8eef3', sunColor: '#fff1dc', hemiSky: '#f2f6ff', hemiGround: '#c3b8a6' }),
    sunDir: v3(0.75, 0.62, 0.22), sunI: 2.8, sunDisc: 0, hemiI: 1.0, amb: 0.2, envI: 0.5, exposure: 1.05, bloom: 0, vig: 0, saturation: 1.32, contrast: 1.13,
    clarity: 0.42, bounce: 0.45, fogNear: 3000, fogFar: 9000, stars: 0, moon: 0, win: 0, lamp: 0 };
  W.GARENV = { ...DAY, ...P({ top: '#3f86e0', horizon: '#cfe6f7', haze: '#d4e6f2', sunColor: '#ffe9c8', hemiSky: '#e6f0ff', hemiGround: '#8d8a80' }),
    sunDir: v3(-0.25, 0.55, -0.8), sunI: 2.7, sunDisc: 0, hemiI: 0.95, amb: 0.2, envI: 0.45, exposure: 1.05, bloom: 0, vig: 0, saturation: 1.32, contrast: 1.13,
    clarity: 0.42, bounce: 0.4, fogNear: 3000, fogFar: 9000, stars: 0, moon: 0, win: 0, lamp: 0 };
  // ---- WARM (default since 2026-12-04, the user: "too bright, can you try using a warm light?" -> "all five warm"; ?warm=0 = the old
  // bright look): the ep850 recipe: a ~3200 K amber key, a cooler dimmer sky / fill, exposure 0.9, near-white surfaces toned to cream.
  if (WARM) {
    Object.assign(W.ROOMENV, P({ sunColor: '#ffcf96', hemiSky: '#c4d2ec', hemiGround: '#6a5a48' }), { sunI: qn('sun', 2.3), hemiI: qn('hem', 0.82), amb: 0.12, envI: 0.4, bounce: 0.35, exposure: qn('ex', 1.08) });
    Object.assign(W.GARENV, P({ top: '#4a7fc8', horizon: '#f0c89a', haze: '#e8c8a0', sunColor: '#ffc684', hemiSky: '#c0cde6', hemiGround: '#6a5a48' }), { sunI: qn('gsun', 2.3), hemiI: qn('ghem', 0.8), amb: 0.12, envI: 0.38, bounce: 0.32, exposure: qn('gex', 1.04) });
  }
  applyEnv(ctx, W.GARENV); applyEnv(ctx, W.ROOMENV);
  W.warmify = (root) => { if (!WARM) return; const cream = new THREE.Color('#e6d3b2'), c = new THREE.Color(), hsl = {};
    root.traverse((o) => { if (!o.isMesh) return; for (const m of [].concat(o.material)) { if (!m || m.userData.warm) continue; m.userData.warm = 1;
      if (m.isMeshBasicMaterial) { if (m.map) m.color.set('#ffcf9c'); continue; }                                   // the sky through windows / the door: golden hour
      if (m.emissive && m.emissiveIntensity > 0 && m.emissive.getHex() !== 0) { if (m.emissiveIntensity < 2) { m.emissive.set('#ffd8a4'); m.emissiveIntensity *= 0.8; } else m.emissiveIntensity *= 0.6; continue; }   // ceiling panels warm; the rig's tubes dimmer
      m.color.getHSL(hsl); if (m.map ? hsl.l > 0.9 : (hsl.l > 0.8 && hsl.s < 0.35)) m.color.copy(c.copy(m.color).multiply(cream)); } }); };
  W.rims = [new THREE.DirectionalLight('#ff3399', 1.05), new THREE.DirectionalLight('#1ab2ff', 1.15)];
  W.rims.forEach((l) => { scene.add(l); scene.add(l.target); });
  // ---- the exam room ----
  W.room = X.examRoom(); scene.add(W.room);
  W.rig = X.lightRig(11, 2.6); W.room.add(W.rig);
  W.desk = X.deskUnit(1); W.room.add(W.desk); W.desk.position.copy(DESKP);
  W.sheet = X.bubbleSheet(6, 3); W.sheet.position.set(0.05, D.topY + 0.09, D.topZ + 0.05); W.desk.add(W.sheet);
  W.bubbleC = W.sheet.position.clone().add(v3(W.sheet.userData.bubbleC.x, 0, -W.sheet.userData.bubbleC.y));
  W.deskList = []; W.deskAt = {};
  for (let ci = 0; ci < 5; ci++) for (let ri = 0; ri < 4; ri++) { if (ci === 2 && ri <= 1) continue; const d = X.deskUnit(ci + ri * 5); d.position.copy(deskAt(ci, ri)); W.room.add(d); W.deskList.push(d); W.deskAt[`${ci},${ri}`] = d;
    const s = X.bubbleSheet(3 + ((ci + ri) % 7), ci * 4 + ri); s.position.set(0.05, D.topY + 0.09, D.topZ + 0.05); d.add(s); }
  W.chip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6), X.std('#333338')); scene.add(W.chip);
  W.chalk = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.45), X.std('#ffffff')); scene.add(W.chalk);
  // ---- the garage ----
  W.gar = X.garage(G0); scene.add(W.gar);
  W.warmify(W.room); W.warmify(W.gar);
  W.pencilBench = X.mechPencil(); W.gar.add(W.pencilBench); W.modBench = X.mechPencil({ mod: true }); W.gar.add(W.modBench);
  const viseL = () => W.gar.vise.localToWorld(W.gar.viseJaw.clone());
  W.viseTip = () => { W.gar.updateMatrixWorld(true); return viseL(); };
  W.cheapAt = () => W.viseTip();
  W.cheapLocal = () => W.gar.worldToLocal(W.viseTip());
  { W.gar.updateMatrixWorld(true); const p = W.gar.worldToLocal(viseL()); for (const pc of [W.pencilBench, W.modBench]) { pc.position.copy(p); pc.rotation.set(0, Math.PI / 2, 0); } }
  W.rod = X.rod(1.6); scene.add(W.rod);
  W.rodGrip = () => W.rod.localToWorld(v3(0, 0, -W.rod.L / 2 - 0.05)).add(v3(0, -0.05, 0));
  W.spring = X.coil(0.5, 0.1, 7, 0.022, '#c9ced4'); scene.add(W.spring);
  W.drillP = X.drill(); scene.add(W.drillP);
  W.bar = X.wrench(); scene.add(W.bar);
  W.halves = [0, 1].map(() => { const h = new THREE.Group(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.7, 12), X.std('#f5c227', { roughness: 0.35 })); m.rotation.x = Math.PI / 2; h.add(m); scene.add(h); return h; });
  // a TOY FAN TV pennant on the garage wall + the song covers
  { const tx = X.canvasTex(512, 200, (x, w, h) => { x.fillStyle = '#e2483d'; x.beginPath(); x.moveTo(0, 0); x.lineTo(w, h / 2); x.lineTo(0, h); x.fill(); x.fillStyle = '#fff'; x.font = '900 54px Arial'; x.fillText('TOY FAN TV', 24, 118); });
    const pn = new THREE.Mesh(new THREE.PlaneGeometry(6, 2.3), new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.7, side: THREE.DoubleSide })); pn.position.set(10, 9.5, -13.6); W.gar.add(pn); }
  { const tl = new THREE.TextureLoader(); const ld = (u) => new Promise((res) => tl.load(u, (t) => { t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, () => res(null)));
    const [ll, so] = await Promise.all([ld('/web/assets/eggs/llamacorn.jpg'), ld('/web/assets/eggs/roblox_song.jpg')]);
    const poster = (tex, parent, p, ry, sz = 3.4) => { if (!tex) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 })); const fr = new THREE.Mesh(new THREE.BoxGeometry(sz + 0.3, sz + 0.3, 0.12), X.std('#1b1b1f')); fr.position.z = -0.08; m.add(fr); m.position.copy(p); m.rotation.y = ry; parent.add(m); };
    poster(ll, W.room, v3(-RM.W / 2 + 0.12, 8.6, 9), Math.PI / 2); poster(so, W.room, v3(-10, 8.6, RM.back - 0.12), Math.PI); poster(ll, W.gar, v3(-17.7, 10.5, 7), Math.PI / 2, 3); poster(so, W.gar, v3(17.7, 10.6, 9.5), -Math.PI / 2, 3); }
  // ---- the cast ----
  U.skinGlow = 0.12;
  const mk = (av, skin, s = QS) => { const c = makeCharacter({ avatar: av, alti: true, skin, caustic: false, scale: s }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.arms.forEach((a) => { a.userData.p0 = a.position.clone(); }); return c; };
  W.you = mk(YOU, '#e2bea0'); W.teach = mk(TEACH, '#b07a55', QS * 1.12);
  for (const ch of [W.you, W.teach]) { rs(ch); ch.root.position.set(0, 0, 0); ch.root.rotation.set(0, 0, 0); ch.root.updateMatrixWorld(true); ch.sx = [0, 1].map((s) => Math.sign(ch.root.worldToLocal(ch.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); }
  // the seat height: the underside of the thighs (the hip joint less half a leg's depth) on the seat top
  W.sitDYof = (c) => { rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const lb = new THREE.Box3().setFromObject(c.legs[0]); const half = (lb.max.z - lb.min.z) / 2;
    sitPose(c, 1, 1.05); c.root.updateMatrixWorld(true); const hy = c.legs[0].getWorldPosition(v3()).y; return D.seatY + 0.13 - (hy - half); };
  W.sitDY = W.sitDYof(W.you); W.you.sitDY = W.sitDY;
  // the bandage: measured on the head
  { const c = W.you; rs(c); c.root.position.set(0, 0, 0); c.root.updateMatrixWorld(true); const hb = new THREE.Box3(); c.head.traverse((o) => { if (o.isMesh) hb.expandByObject(o); }); W.headS = hb.getSize(v3()); W.headCL = c.head.worldToLocal(hb.getCenter(v3()));
    W.band = X.bandage(); c.head.add(W.band); W.band.position.copy(W.headCL).add(v3(0, W.headS.y * 0.18, 0)); W.band.scale.set(W.headS.x * 0.56, 1, W.headS.z * 0.56); W.headC = W.band.position.clone(); }
  // the props in hands
  W.pencil = X.mechPencil(); scene.add(W.pencil);
  W.mod = X.mechPencil({ mod: true }); scene.add(W.mod);
  W.dart = new THREE.Group(); { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.7, 8), X.std('#e8edf2', { metalness: 1, roughness: 0.15 })); r.rotation.x = Math.PI / 2; W.dart.add(r);
    const tr = new THREE.Mesh(new THREE.ConeGeometry(0.08, 3.2, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe8ff').multiplyScalar(1.6), transparent: true, opacity: 0.55, depthWrite: false })); tr.rotation.x = -Math.PI / 2; tr.position.z = -1.9; W.dart.add(tr); W.dart.trail = tr; } scene.add(W.dart);
  // the teacher's spots, your flight
  W.tchBoard = v3(3.0, 0, -21.6); W.tch0 = DESKP.clone().add(v3(0, 0, -3.25));
  W.deskLand = W.tch0.clone().add(v3(3.6, 0.5, -4.2));
  // the dart: from the pencil tip to the ceiling over the rig's -x chain
  W.dartT = v3(RIGP.x - 11 * 0.35, RM.H - 0.05, RIGP.z);
  W.rigRest = { p: v3(0, 0, 0), rz: 0.08 };
  // ---- classmates ----
  W.extras = [];
  const mkPlain = (av) => { const c = makeCharacter({ avatar: av, alti: true, caustic: false, scale: QS }); scene.add(c.root); c.root.traverse((o) => { if (o.isMesh) o.castShadow = true; }); jointify(c); c.arms.forEach((a) => { a.userData.p0 = a.position.clone(); }); rs(c); c.root.updateMatrixWorld(true); c.sx = [0, 1].map((s) => Math.sign(c.root.worldToLocal(c.arms[s].getWorldPosition(v3())).x) || (s ? -1 : 1)); c.sitDY = W.sitDYof(c); return c; };
  const seatsAv = [['farm_gojo', 1, 0], ['farm_sukuna', 3, 0], ['farm_yuji', 0, 1], ['farm_luffy', 3, 1], ['farm_zoro', 1, 2], ['farm_goku', 4, 2], [TOY, 0, 3]];
  seatsAv.forEach(([n, ci, ri], i) => { if (!avIdx[n]) return; const c = mkPlain(n); W.extras.push({ kind: 'av', c, root: c.root, desk: W.deskAt[`${ci},${ri}`], ph: R(i + 3) }); });
  if (Q.get('noacnh') !== '1') {
    try {
      await loadVillagers(VILL);
      const seatsV = [['bob', 0, 0], ['rosie', 4, 0], ['punchy', 1, 1], ['apollo', 4, 1], ['ankha', 2, 2], ['raymond', 0, 2], ['marshal', 3, 2], ['lolly', 2, 3]];
      seatsV.forEach(([id, ci, ri], i) => { const v = makeVillager(id, { unit: 4.4 }); scene.add(v.root); W.extras.push({ kind: 'v', v, root: v.root, desk: W.deskAt[`${ci},${ri}`], ph: R(i + 20) }); });
    } catch (e) { console.warn('acnh skipped: ' + e.message); }
  }
  // effects
  W.spl = splinters(scene, 900, new THREE.BoxGeometry(0.12, 0.12, 1)); W.smoke = smoke(scene, 260);
  W.afx = installActionFX(ctx);
  scene.traverse((o) => { if (o.isSprite) { o.material.fog = false; o.material.needsUpdate = true; } });
  W.ft = 0; W.realFt = 0; W.camPos = v3();
  // your flight: the release pose (from the desk at the release moment) and the pinned pose on the board
  { W.ft = T.release - 1e-3; propsAt(T.release - 1e-3); poseTeach(T.release - 1e-3); poseYou(T.release - 1e-3); W.relP = W.you.root.position.clone(); W.relQ = W.you.root.quaternion.clone();
    W.hitQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.05, 0.12, 'YXZ'));
    const c = W.you; rs(c); c.root.quaternion.copy(W.hitQ); c.root.position.set(0, 0, 0); c.arms.forEach((a2, s) => { a2.rotation.set(0, 0, c.sx[s] * 2.2); }); c.root.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(c.root); W.hitP = v3(0.4, 4.3, BOARDZ - b.min.z - 0.02); }
  { W.ft = T.fire - 1e-3; propsAt(T.fire - 1e-3); poseYou(T.fire - 1e-3); W.mod.updateMatrixWorld(true); W.dart0 = W.mod.localToWorld(v3(0, 0, W.mod.tipZ + 0.3)); }
  // where the rig comes to rest: on the flattened teacher
  { W.ft = T.smash + 0.5; poseTeach(T.smash + 0.5); W.teach.root.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(W.teach.root); W.rigRest = { p: v3(TSPOT.x - RIGP.x, b.max.y + 0.05 - RIGP.y, 0.6), rz: 0.06 }; }
  W.shots = shots();
  W.impact = K.createImpactPostPass(1080 / 1920); ctx.composer.addPass(W.impact);
  W.cm = installColorMono(ctx);
  W.cm.keep(W.rig);
  { const rv = W.room.visible, gv = W.gar.visible; W.room.visible = W.gar.visible = true; renderer.compile(scene, camera); W.room.visible = rv; W.gar.visible = gv; }   // compile both sets up front (no white frame at a cut)
  window.__ep851 = { W, THREE, ctx, T };
  console.warn('ep851 shots ' + W.shots.map((x) => `${x.name}:${x.t0().toFixed(2)}`).join(' ') + ' anime ' + W.anime.join(','));
  return expose(ctx, (t) => renderAt(t), 9.7, T);
}
